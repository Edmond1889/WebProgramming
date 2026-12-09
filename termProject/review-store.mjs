import {randomUUID} from 'node:crypto'
import {readFile,writeFile,open,rename,unlink,mkdir} from 'node:fs/promises'
import {laptops} from './data.js'
import {reviewSignature,configurationSignature,latestReviewEvent} from './review-shared.js'

export class ReviewError extends Error {constructor(status,message){super(message);this.status=status}}
const reject=message=>{throw new ReviewError(400,message)}
async function removeIfPresent(file){try{await unlink(file)}catch(error){if(error.code!=='ENOENT')throw error}}
export function createReviewStore({candidatesFile=new URL('./review-candidates.json',import.meta.url),approvalsFile=new URL('./review-approvals.json',import.meta.url),lockFile=new URL('./.collection/review-approval.lock',import.meta.url),products=laptops}={}){
  async function read(){
    const [items,data]=await Promise.all([readFile(candidatesFile,'utf8').then(JSON.parse),readFile(approvalsFile,'utf8').then(JSON.parse)])
    if(!Array.isArray(items) || data.version!==1 || !Array.isArray(data.events))throw new ReviewError(500,'후기 데이터 형식이 올바르지 않습니다. 기존 파일을 확인하십시오.')
    return {items,data}
  }
  async function inspect(){
    const {items,data}=await read()
    return {approvals:data,candidates:items.map(c=>{
      const event=latestReviewEvent(data,c.id),p=products.find(p=>p.name===c.product)
      const current=event?.signature===reviewSignature(c) && event?.configuration===configurationSignature(p||{})
      return {...c,signature:reviewSignature(c),status:!event?'pending':current?event.action:'stale',latestEventId:event?.id??null}
    })}
  }
  async function published(){
    const {items,data}=await read()
    return {version:1,events:items.flatMap(c=>{
      const event=latestReviewEvent(data,c.id),p=products.find(p=>p.name===c.product)
      if(!p || c.match==='different-config' || event?.action!=='approved' || event.signature!==reviewSignature(c) || event.configuration!==configurationSignature(p))return []
      const {id,candidateId,action,signature,configuration,reason,caution,decidedAt}=event
      return [{id,candidateId,action,signature,configuration,reason,caution,decidedAt}]
    })}
  }
  async function decide(id,input){
    if(!input || !['approved','rejected','revoked'].includes(input.action))reject('승인·반려·철회 중 선택하십시오.')
    if(typeof input.note!=='string' || input.note.trim().length<3 || input.note.length>400)reject('검토 이유를 3~400자로 남겨 주십시오.')
    await mkdir(new URL('./',lockFile),{recursive:true})
    let lock
    try{lock=await open(lockFile,'wx')}catch(error){if(error.code==='EEXIST')throw new ReviewError(409,'다른 승인 작업이 진행 중입니다. 잠시 후 새로고침하십시오.');throw error}
    const temp=new URL('./review-approvals.tmp',approvalsFile)
    try{
      const {items,data}=await read(),candidate=items.find(c=>c.id===id)
      if(!candidate)throw new ReviewError(404,'검토 후보를 찾을 수 없습니다.')
      const p=products.find(p=>p.name===candidate.product),previous=latestReviewEvent(data,id)
      if(!p)reject('등록되지 않은 제품입니다.')
      if(input.signature!==reviewSignature(candidate) || input.expectedEventId!==(previous?.id??null))throw new ReviewError(409,'후기 내용 또는 검토 이력이 바뀌었습니다. 새로고침한 뒤 다시 검토하십시오.')
      let reason='',caution=''
      if(input.action==='approved'){
        if(candidate.match==='different-config')reject('판매 구성이 다른 후기는 등록 제품의 추천에 반영할 수 없습니다.')
        if(!['source','configuration','environment','limitations'].every(k=>input.confirmations?.[k]===true))reject('출처·구성·사용 환경·한계를 모두 확인해 주십시오.')
        if(!['reason','caution'].every(k=>typeof input[k]==='string' && input[k].length<=400) || (!input.reason.trim()&&!input.caution.trim()))reject('추천 참고 또는 주의사항을 400자 이내로 입력하십시오.')
        const url=new URL(candidate.source.url)
        if(url.protocol!=='https:' || !candidate.excerpt || !candidate.source.checked)reject('공개 출처·원문 근거·확인일이 필요합니다.')
        reason=input.reason.trim();caution=input.caution.trim()
      }
      if(input.action==='revoked' && previous?.action!=='approved')reject('현재 승인된 후기만 철회할 수 있습니다.')
      const event={id:randomUUID(),candidateId:id,action:input.action,before:previous?.action??'pending',previousEventId:previous?.id??null,
        signature:reviewSignature(candidate),configuration:configurationSignature(p),snapshot:structuredClone(candidate),reason,caution,note:input.note.trim(),
        confirmations:input.action==='approved'?{source:true,configuration:true,environment:true,limitations:true}:null,decidedAt:new Date().toISOString()}
      const next={version:1,events:[...data.events,event]}
      await writeFile(temp,JSON.stringify(next,null,2)+'\n','utf8')
      await rename(temp,approvalsFile)
      return next
    }finally{
      try{await removeIfPresent(temp)}
      finally{try{await lock.close()}finally{await unlink(lockFile)}}
    }
  }
  return {read,inspect,published,decide}
}
