import {randomUUID} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {mkdir,open,readFile,rename,unlink,writeFile} from 'node:fs/promises'

export const approvalFields = {price:'가격',resolution:'해상도',color:'색역'}

async function removeIfPresent(file) {
  try {await unlink(file)} catch(error){if(error.code!=='ENOENT') throw error}
}

export function approvalHistory(approval) {
  if (!approval) return []
  const {history,...latest}=approval
  if (history === undefined) return [structuredClone(latest)]
  if (!Array.isArray(history) || !history.length || history.some(record=>!record || !Object.hasOwn(record,'value')) ||
      !isDeepStrictEqual(history.at(-1),latest)) {
    throw Error('승인 이력과 최신 승인값이 일치하지 않습니다. 기존 파일을 확인하십시오.')
  }
  return structuredClone(history)
}

// Latest values and the complete history are committed together in one JSON replacement.
export function appendApproval(data, {row,proposed,baseValue,checked,approvedAt,method='collected'}) {
  if (!Object.hasOwn(approvalFields,row.field)) throw Error('지원하지 않는 승인 항목입니다.')
  const previous=data[row.name]?.[row.field]
  const history=approvalHistory(previous)
  if (!isDeepStrictEqual(previous?.value ?? baseValue,row.before) ||
      (row.beforeApprovalId !== undefined && row.beforeApprovalId !== (previous?.id ?? null))) {
    throw Error('검토 중 기준값 또는 승인 기록이 변경되었습니다. 다시 수집하십시오.')
  }
  if (isDeepStrictEqual(proposed.value,row.before)) return {changed:false,data}
  if (!row.url || !proposed.excerpt?.trim() || !Number.isFinite(Date.parse(checked)) || !Number.isFinite(Date.parse(approvedAt))) {
    throw Error('출처·원문 근거·확인 날짜·승인 날짜가 필요합니다.')
  }
  const entry={id:randomUUID(),value:structuredClone(proposed.value),before:structuredClone(row.before),
    url:row.url,model:row.model,offer:row.offer,config:row.config,excerpt:proposed.excerpt,
    checked,approvedAt,method,reportId:row.id}
  // Migrate an old single-record approval without inventing missing metadata or dates.
  const next=structuredClone(data)
  next[row.name]??={}
  next[row.name][row.field]={...entry,history:[...history,structuredClone(entry)]}
  return {changed:true,data:next,entry}
}

export async function saveApproval({file,lockFile,...change}) {
  await mkdir(new URL('./',lockFile),{recursive:true})
  let lock
  try {lock=await open(lockFile,'wx')}
  catch(error){if(error.code==='EEXIST') throw Error('다른 승인 작업이 진행 중입니다. 완료 후 다시 시도하십시오.',{cause:error});throw error}
  const temp=new URL('catalog-approved.tmp',file)
  try {
    // Re-read after acquiring the lock; never save the catalog imported when the CLI started.
    const current=JSON.parse(await readFile(file,'utf8'))
    const result=appendApproval(current,change)
    if (!result.changed) return result
    await writeFile(temp,JSON.stringify(result.data,null,2)+'\n','utf8')
    await rename(temp,file)
    return result
  } finally {
    try {await removeIfPresent(temp)}
    finally {try {await lock.close()} finally {await unlink(lockFile)}}
  }
}
