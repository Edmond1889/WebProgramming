import assert from 'node:assert/strict'
import {mkdtemp,mkdir,readFile,writeFile,access,unlink,copyFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {appendApproval,approvalHistory,saveApproval} from './catalog-history.mjs'
import {baseLaptops,applyCatalogApprovals,evaluate} from './data.js'
import {informationDates} from './guidance.js'

// All values and source URLs below are fixtures, never real catalog approvals.
const product=baseLaptops[0], name=product.name
const fixtureRoot=new URL('./.collection/history-check/',import.meta.url)
await mkdir(fixtureRoot,{recursive:true})
const dir=await mkdtemp(join(fixtureRoot.pathname.replace(/^\/(\w:)/,'$1'),'run-'))
const file=pathToFileURL(join(dir,'catalog-approved.json'))
const lockFile=pathToFileURL(join(dir,'.collection','approval.lock'))
await writeFile(file,'{}\n')
const originalCatalog=await readFile(new URL('./catalog-approved.json',import.meta.url),'utf8')
const base={price:product.price,resolution:{width:product.display.width,height:product.display.height},color:{gamut:product.display.gamut,type:product.display.type}}
let current={}
let sequence=0
function change(field,value) {
 const previous=current[name]?.[field]
 const date=`2026-12-${String(8+sequence++).padStart(2,'0')}T10:00:00.000Z`
 return {row:{id:'fixture-'+sequence,name,model:'NT940XHA-K51A',field,before:previous?.value??base[field],beforeApprovalId:previous?.id??null,
   url:'https://example.invalid/source/'+sequence,offer:'테스트 판매 구성',config:'16GB / 256GB / Windows 11'},
   proposed:{value,excerpt:'검증용 원문 '+sequence},baseValue:base[field],checked:date,approvedAt:date,method:sequence%2?'collected':'manual'}
}
async function approve(input){
 const output=await saveApproval({file,lockFile,...input})
 current=JSON.parse(await readFile(file,'utf8'))
 assert.deepEqual(current,output.data)
 return output
}

const first=change('price',2200000)
await approve(first)
const firstSaved=structuredClone(current[name].price.history[0])
await approve(change('price',1800000))
assert.equal(current[name].price.history.length,2)
assert.deepEqual(current[name].price.history[0],firstSaved)
assert.equal(current[name].price.history[1].before,2200000)
assert.equal(current[name].price.value,1800000)
assert.notEqual(current[name].price.history[0].id,current[name].price.history[1].id)
for(const entry of current[name].price.history){
 assert.ok(entry.url && entry.excerpt && entry.approvedAt && entry.checked && entry.config && entry.model)
}
let merged=applyCatalogApprovals([product],current)[0]
assert.equal(merged.price,1800000)
assert.equal(evaluate(merged,{task:'office',budget:190}).status,'추천')
assert.equal(evaluate(product,{task:'office',budget:190}).status,'조건 불일치')
const priceHistory=structuredClone(current[name].price)
await approve(change('resolution',{width:1920,height:1080}))
await approve(change('resolution',{width:2560,height:1600}))
await approve(change('color',{gamut:'sRGB 100% (테스트)',type:'srgb'}))
await approve(change('color',{gamut:'P3 (테스트)',type:'p3'}))
assert.deepEqual(current[name].price,priceHistory,'Other fields must not rewrite price history')
for(const field of ['resolution','color']){
 const history=approvalHistory(current[name][field])
 assert.equal(history.length,2)
 assert.deepEqual(history[1].before,history[0].value)
 assert.notEqual(history[0].url,history[1].url)
 assert.notEqual(history[0].approvedAt,history[1].approvedAt)
}
merged=applyCatalogApprovals([{...product,ssd:'512GB'}],current)[0]
assert.equal(merged.display.width,2560)
assert.equal(merged.display.type,'p3')
assert.equal(evaluate(merged,{task:'design'}).status,'추천')
assert.equal(informationDates(merged).price,priceHistory.checked.slice(0,10))
assert.equal(informationDates(merged).color,current[name].color.checked.slice(0,10))

const snapshot=await readFile(file,'utf8')
assert.equal((await approve(change('price',1800000))).changed,false,'Identical value is not a new approval')
assert.equal(await readFile(file,'utf8'),snapshot)
await assert.rejects(saveApproval({file,lockFile,...first}),/기준값|승인 기록/)
assert.equal(await readFile(file,'utf8'),snapshot,'A stale report must leave all history intact')
await approve(change('price',base.price))
assert.equal(current[name].price.history.length,3,'Returning to the original value is also recorded')
await assert.rejects(saveApproval({file,lockFile,...first}),/승인 기록/,'Even the same value cannot reuse an old approval version')

const legacy={value:2100000,before:base.price,url:'https://example.invalid/legacy',offer:'기존 판매 구성',config:'16GB / 256GB',excerpt:'기존 원문',checked:'2026-12-01T01:00:00Z',approvedAt:'2026-12-01T02:00:00Z'}
const migration=appendApproval({[name]:{price:legacy}},{...first,row:{...first.row,before:legacy.value,beforeApprovalId:null}})
assert.deepEqual(migration.data[name].price.history[0],legacy)
assert.equal(migration.data[name].price.history.length,2)
assert.equal(migration.data[name].price.value,2200000)
assert.equal(legacy.history,undefined,'Migration must not mutate the original record')
assert.throws(()=>approvalHistory({...current[name].price,value:123}),/일치하지/,'Do not discard an inconsistent history')

await writeFile(lockFile,'test lock')
await assert.rejects(saveApproval({file,lockFile,...change('price',1700000)}),/다른 승인/)
await unlink(lockFile)
const beforeFailure=await readFile(file,'utf8')
await writeFile(file,'{invalid json')
await assert.rejects(saveApproval({file,lockFile,...change('price',1700000)}),SyntaxError)
await assert.rejects(access(lockFile),{code:'ENOENT'})
assert.equal(await readFile(file,'utf8'),'{invalid json')
await writeFile(file,beforeFailure)

// Exercise the real CLI against a fully separate fixture folder, including cancellation.
for(const source of ['catalog-review.mjs','catalog-history.mjs','data.js','criteria.js','purchase-conditions.js','product-images.json','additional-laptops.json'])
 await copyFile(new URL('./'+source,import.meta.url),join(dir,source))
await writeFile(join(dir,'package.json'),JSON.stringify({type:'module'}))
const price=current[name].price
const cliRow={id:'1-price',name,model:'NT940XHA-K51A',field:'price',before:price.value,beforeApprovalId:price.id,
 url:'https://example.invalid/cli',offer:'CLI 검증 구성',config:'16GB / 256GB',checked:'2026-12-20T00:00:00Z',
 options:[{id:'1-price-1',value:1750000,excerpt:'CLI 검증 원문'}]}
await writeFile(join(dir,'.collection','report.json'),JSON.stringify([cliRow]))
async function cli(args,answer){
 return new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[join(dir,'catalog-review.mjs'),...args],{stdio:['pipe','pipe','pipe']})
  let output='',error='',answered=false
  const timer=setTimeout(()=>{child.kill();reject(Error('CLI check timed out'))},10000)
  child.stdout.on('data',chunk=>{output+=chunk.toString();if(answer!==undefined && !answered && output.includes('승인 입력:')){answered=true;child.stdin.end(answer+'\n')}})
  child.stderr.on('data',chunk=>{error+=chunk.toString()})
  child.on('error',reject)
  child.on('close',code=>{clearTimeout(timer);if(code)reject(Error(error));else resolve(output)})
 })
}
const beforeCancel=await readFile(file,'utf8')
assert.match(await cli(['review','1-price-1'],'취소'),/적용하지 않았습니다/)
assert.equal(await readFile(file,'utf8'),beforeCancel)
assert.match(await cli(['review','1-price-1'],'승인'),/누적 이력 4건/)
current=JSON.parse(await readFile(file,'utf8'))
assert.equal(current[name].price.value,1750000)
assert.equal(current[name].price.history.length,4)
assert.equal(current[name].price.history.at(-1).url,cliRow.url)
const listing=await cli(['history',name,'price'])
assert.match(listing,/4건/)
assert.match(listing,/2399000 → 2200000/)
assert.match(listing,/https:\/\/example.invalid\/cli/)
assert.match(listing,/승인:/)
assert.equal(await readFile(new URL('./catalog-approved.json',import.meta.url),'utf8'),originalCatalog,'Never change the real product approvals during tests')
console.log('통과: 가격·해상도·색역 반복 승인, 원복 이력, 이전 형식 보존, 최신 추천·확인일, 중복·오래된 보고서·잠금·실패·취소, 실제 CLI 승인·이력 조회')
