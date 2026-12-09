import assert from 'node:assert/strict'
import {once} from 'node:events'
import {extractIntent,defaultModel} from './gemini-server.mjs'
import {normalizeGeminiIntent} from './gemini-contract.mjs'
import {createAppServer} from './server.mjs'
import {createServer as createViteServer,preview} from 'vite'

const sample={task:'web',budget:150,soft:false,budgetExclusive:false,light:false,weightLimit:null,weightExclusive:false,large:false,screenMin:null,screenMax:null,screenExclusive:false,storage:false,storageMin:null,windows:false,recent:false,
 priorities:{light:'required',large:'required',storage:'required',windows:'required',recent:'required'},notes:['희망 예산은 100만원이며 필수 상한 150만원을 적용했습니다.'],unsupported:[]}
const reply=value=>new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(value)}]}}]}),{status:200,headers:{'Content-Type':'application/json'}})
let calls=0
const fakeFetch=async(url,options)=>{
 calls++
 assert.equal(url,`https://generativelanguage.googleapis.com/v1beta/models/${defaultModel}:generateContent`)
 assert.equal(options.headers['x-goog-api-key'],'server-only-test-key')
 assert.ok(!url.includes('server-only-test-key'))
 const payload=JSON.parse(options.body)
 assert.equal(payload.generationConfig.responseMimeType,'application/json')
 assert.ok(payload.generationConfig.responseJsonSchema)
 assert.ok(!payload.tools,'No search or paid tools')
 return reply(sample)
}
const config={apiKey:'server-only-test-key',fetchImpl:fakeFetch}
const result=await extractIntent('웹 개발용, 윈도우는 안 깔려 있어도 됩니다. 희망 100만원, 최대 150만원.',config)
assert.equal(result.draft.windows,false)
assert.equal(result.draft.budget,150)
assert.equal(result.draft.soft,false)
assert.ok(!JSON.stringify(result).includes(config.apiKey))
const guarded=await extractIntent('웹 개발용, 램 32GB 이상, 2025년 이후 출시 필수입니다.',config)
assert.ok(guarded.draft.conditionReview.some(s=>s.includes('RAM')))
assert.ok(guarded.draft.conditionReview.some(s=>s.includes('출시 연도')))
assert.equal(guarded.draft.recent,false)
assert.throws(()=>normalizeGeminiIntent({...sample,budget:700}))
assert.throws(()=>normalizeGeminiIntent({...sample,windows:'false'}))
assert.throws(()=>normalizeGeminiIntent({...sample,storage:true}))
assert.throws(()=>normalizeGeminiIntent({...sample,task:'anything'}))
const range=normalizeGeminiIntent({...sample,large:true,screenMin:14,screenMax:16})
assert.equal(range.large,false);assert.ok(range.conditionReview.length)
await assert.rejects(()=>extractIntent('문서용',{}),e=>e.status===503)
await assert.rejects(()=>extractIntent('문서용',{...config,model:'paid-model'}),e=>e.status===503)
for(const status of [400,401,403,404,429,500]){
 const before=calls
 await assert.rejects(()=>extractIntent('문서용',{...config,fetchImpl:async()=>{calls++;return new Response('secret-key-and-raw-error',{status})}}),e=>e.status===(status===429?429:502) && !e.message.includes('secret'))
 assert.equal(calls,before+1,'Never automatically retry requests')
}
await assert.rejects(()=>extractIntent('문서용',{...config,fetchImpl:async()=>{throw new DOMException('timeout','TimeoutError')}}),e=>e.status===504)
for(const data of [{candidates:[]},{candidates:[{finishReason:'MAX_TOKENS'}]},{candidates:[{finishReason:'STOP',content:{parts:[{text:'not json'}]}}]}]){
 await assert.rejects(()=>extractIntent('문서용',{...config,fetchImpl:async()=>Response.json(data)}),e=>e.status===502)
}
const server=createAppServer(config)
server.listen(0,'127.0.0.1');await once(server,'listening')
const base=`http://127.0.0.1:${server.address().port}`
const post=(value,headers={})=>fetch(base+'/api/interpret',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(value)})
try {
 assert.equal((await fetch(base+'/api/interpret')).status,405)
 assert.equal((await post({text:'문서용'},{Origin:'https://other.example'})).status,403)
 assert.equal((await post({text:''})).status,400)
 assert.equal((await post(null)).status,400)
 assert.equal((await post({text:'가'.repeat(501)})).status,400)
 const ok=await post({text:'웹 개발용 최대 150만원'})
 assert.equal(ok.status,200);assert.equal((await ok.json()).draft.budget,150)
 assert.equal(ok.headers.get('cache-control'),'no-store')
 assert.equal((await fetch(base+'/.env')).status,404)
 assert.equal((await fetch(base+'/gemini-server.mjs')).status,404)
 assert.equal((await fetch(base+'/')).status,200)
 for(let i=0;i<5;i++)assert.equal((await post({text:'문서용'})).status,200)
 assert.equal((await post({text:'문서용'})).status,429)
}finally{await new Promise(resolve=>server.close(resolve))}
// Verify both Vite hooks without ever submitting a billable prompt.
const dev=await createViteServer({server:{port:0,host:'127.0.0.1'}})
let built
try {
 await dev.listen()
 built=await preview({preview:{port:0,host:'127.0.0.1'}})
 for(const app of [dev,built]){
  const response=await fetch(app.resolvedUrls.local[0]+'api/interpret',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:''})})
  assert.equal(response.status,400,'Vite must invoke the API middleware, not serve index.html')
  assert.match((await response.json()).error,/1~500/)
 }
}finally{await dev.close();if(built)await new Promise(resolve=>built.httpServer.close(resolve))}
console.log('통과: Gemini 요청 계약·서버 키 보호·응답 검증·미지원 조건 안내·오류/시간 초과/불완전 응답·동일 출처·입력 제한·호출 제한·정적 파일 차단 (외부 API 호출 없음)')
