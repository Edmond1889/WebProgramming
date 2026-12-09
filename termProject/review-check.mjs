import assert from 'node:assert/strict'
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises'
import {resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {laptops,evaluate} from './data.js'
import {candidates,approvedExperiences} from './reviews.js'
import {purchaseCautions} from './guidance.js'
import {createReviewStore} from './review-store.mjs'
import {createAppServer} from './server.mjs'

const realFile=new URL('./review-approvals.json',import.meta.url),original=await readFile(realFile,'utf8')
assert.ok(Array.isArray(JSON.parse(original).events),'Existing user decisions must be preserved')
assert.equal(new Set(candidates.map(c=>c.product)).size,4)
for(const c of candidates){assert.ok(laptops.some(p=>p.name===c.product));assert.ok(c.source.url.startsWith('https://'));assert.ok(c.excerpt && c.source.checked && c.environment.workload && c.limitations.length);assert.ok(c.excerpt.split(/\s+/).length<=25)}
const directory=resolve(import.meta.dirname,'.collection');await mkdir(directory,{recursive:true})
const temp=await mkdtemp(resolve(directory,'review-check-'))
const candidateFile=pathToFileURL(resolve(temp,'candidates.json')),approvalFile=pathToFileURL(resolve(temp,'approvals.json')),lock=pathToFileURL(resolve(temp,'lock'))
await writeFile(candidateFile,JSON.stringify(candidates));await writeFile(approvalFile,JSON.stringify({version:1,events:[]}))
const options={candidatesFile:candidateFile,approvalsFile:approvalFile,lockFile:lock}
const store=createReviewStore(options)
let server
const confirmations={source:true,configuration:true,environment:true,limitations:true}
const p=laptops.find(p=>p.name==='MacBook Neo 13'),prefs={task:'office',budget:150}
const before=evaluate(p,prefs)
try{
 let info=await store.inspect(),candidate=info.candidates.find(c=>c.product===p.name)
 const input={action:'approved',signature:candidate.signature,expectedEventId:null,note:'검사용 승인으로 실제 데이터에는 적용하지 않습니다.',confirmations,reason:candidate.proposed.reason,caution:candidate.proposed.caution}
 assert.equal(approvedExperiences(p,prefs,info.approvals).length,0)
 await assert.rejects(()=>store.decide(candidate.id,{...input,confirmations:{}}),e=>e.status===400)
 const different=info.candidates.find(c=>c.match==='different-config')
 await assert.rejects(()=>store.decide(different.id,{...input,signature:different.signature}),e=>e.status===400)
 const approved=await store.decide(candidate.id,input)
 assert.equal(approved.events.length,1)
 assert.equal(approvedExperiences(p,prefs,approved).length,1)
 assert.equal(approvedExperiences(p,{task:'web'},approved).length,0,'Office-only experience must not affect coding')
 assert.deepEqual(evaluate(p,prefs),before,'Approval cannot change filtering or score')
 assert.ok(purchaseCautions(p,prefs,approved).some(c=>c.id.startsWith('experience-')))
 assert.equal(approvedExperiences({...p,price:p.price+100},prefs,approved).length,1,'Price updates do not change experience scope')
 assert.equal(approvedExperiences({...p,ram:16},prefs,approved).length,0,'Configuration changes require new approval')
 assert.equal(approvedExperiences(p,prefs,approved,candidates.map(c=>c.id===candidate.id?{...c,summary:'Edited source'}:c)).length,0)
 await assert.rejects(()=>store.decide(candidate.id,input),e=>e.status===409,'Stale decision cannot overwrite history')
 const revoked=await store.decide(candidate.id,{...input,action:'revoked',expectedEventId:approved.events[0].id,note:'사용 환경을 다시 확인하기 위해 철회합니다.'})
 assert.equal(revoked.events.length,2)
 assert.deepEqual(revoked.events[0],approved.events[0])
 assert.equal(approvedExperiences(p,prefs,revoked).length,0)
 const reapproved=await store.decide(candidate.id,{...input,reason:'검토 후 수정한 사용 참고입니다.',expectedEventId:revoked.events[1].id})
 assert.equal(reapproved.events.length,3)
 assert.equal(reapproved.events[2].before,'revoked')
 const published=await store.published()
 assert.equal(published.events.length,1)
 assert.equal(published.events[0].note,undefined,'Public response excludes private review notes')
 assert.equal(approvedExperiences(p,prefs,published)[0].reason,'검토 후 수정한 사용 참고입니다.')
 const rejected=await store.decide(candidate.id,{...input,action:'rejected',expectedEventId:reapproved.events[2].id,note:'반려 사유를 이력에 남깁니다.'})
 assert.equal(rejected.events.length,4)
 assert.equal((await store.published()).events.length,0)
 assert.equal(approvedExperiences(p,prefs,rejected).length,0)
 server=createAppServer({reviews:options});server.listen(0,'127.0.0.1');await once(server,'listening')
 const base=`http://127.0.0.1:${server.address().port}`
 const listing=await fetch(base+'/api/reviews').then(r=>r.json())
 assert.equal(listing.candidates.length,4)
 const response=await fetch(base+`/api/reviews/${candidate.id}/decision`,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://other.example'},body:JSON.stringify(input)})
 assert.equal(response.status,403)
 assert.equal((await fetch(base+'/api/reviews/approved').then(r=>r.json())).approvals.events.length,0)
 assert.equal((await readFile(realFile,'utf8')),original)
 console.log('통과: 실제 4종 후기 출처·환경·짧은 인용, 미승인 미반영, 구성 차이 차단, 용도 범위, 승인·철회·반려·재승인 누적 이력, 오래된 요청·후기/제품 변경 차단, 추천 판정 유지, 공개 응답 최소화, 실제 승인 파일 불변')
}finally{
 if(server)await new Promise(resolve=>server.close(resolve))
 assert.ok(resolve(temp).startsWith(directory+sep))
 await rm(temp,{recursive:true,force:true})
}
