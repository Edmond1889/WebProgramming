import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {laptops,legacyLaptops,evaluate} from './data.js'
import {listing} from './catalog-review.mjs'
import {journeys,cleanSession} from './journeys.js'
import {informationDates} from './guidance.js'

assert.equal(legacyLaptops.length,11)
assert.equal(laptops.length,20)
assert.equal(new Set(laptops.map(p=>p.name)).size,20)
const references=JSON.parse(await readFile(new URL('./catalog-references.json',import.meta.url),'utf8'))
assert.equal(references.length,9)
for(const p of laptops){
 assert.ok(Number.isFinite(p.price) && p.price>0)
 assert.ok(Number.isFinite(p.ram) && p.ram>=8)
 assert.ok(p.display.width>=1920 && p.display.height>=1080)
 assert.ok((await stat(new URL('./public/'+p.image.src,import.meta.url))).size>2000,'Product photo must be local and nonempty')
 const source=listing(p)
 assert.ok(source.model && source.offer && source.config && source.urls.price && source.urls.color)
 if(p.verified){
  const evidence=references.find(row=>row.name===p.name)
  assert.equal(evidence.price,p.price)
  assert.equal(evidence.url,p.url)
  assert.ok(evidence.sellingOffers>0)
  assert.equal(informationDates(p).price,'2026-12-10')
  assert.equal(evaluate(p,{task:'office',recent:true},2026).status,'추가 확인','Listing date is not a verified launch year')
 }
}
const expectedCounts={study:3,coding:5,creative:3,gaming:3}
for(const j of journeys){
 const found=laptops.filter(p=>evaluate(p,j.prefs,2026).status==='추천')
 assert.equal(found.length,expectedCounts[j.id],j.id)
 assert.ok(found.every(p=>p.price<=j.prefs.budget*10000))
 if(j.id==='creative')assert.ok(found.every(p=>['p3','srgb'].includes(p.display.type)))
 if(j.id==='gaming')assert.ok(found.every(p=>p.gpu))
}
const seed={version:1,prefs:{task:'design',budget:200,storage:true,storageMin:1000,priorities:{storage:'preferred'}},saved:[laptops[0].name,laptops[0].name,'missing',...laptops.slice(1,5).map(p=>p.name)],query:'x'.repeat(200),sort:'nonsense',compare:true}
const clean=cleanSession(seed,laptops)
assert.equal(clean.saved.length,3)
assert.equal(new Set(clean.saved).size,3)
assert.equal(clean.prefs.priorities.storage,'preferred')
assert.equal(clean.query.length,100)
assert.equal(clean.sort,'preference')
assert.equal(cleanSession({...seed,version:5},laptops),null)
assert.equal(cleanSession({...seed,prefs:{task:'invalid'}},laptops),null)
const corrupt=cleanSession({...seed,prefs:{task:'web',budget:-1,screenMax:100,storageMin:0,light:'true',program:'valorant'}},laptops)
assert.equal(corrupt.prefs.budget,0)
assert.equal(corrupt.prefs.screenMax,undefined)
assert.equal(corrupt.prefs.light,false)
assert.equal(corrupt.prefs.program,'')
const air=laptops.find(p=>p.name==='MacBook Air 13 M5')
assert.equal(evaluate(air,seed.prefs).status,'조건 불일치','Budget remains mandatory')
assert.equal(evaluate(air,{...seed.prefs,budget:0}).status,'추천','Extra SSD preference cannot harden the purpose baseline')
console.log('통과: 20종 구성·사진·출처·확인일·수집 매핑, 4개 시작 예시, 세션 복원 검증, 편집용 기본 조건과 선호 용량 분리')
