import assert from 'node:assert/strict'
import {laptops,evaluate} from './data.js'
import {matchesProduct} from './product-search.js'
import {cleanSession} from './journeys.js'
import {explainRecommendation} from './recommendations.js'
const find=query=>laptops.filter(p=>matchesProduct(p,query))
assert.equal(find('삼성').length,2)
assert.equal(find('Samsung 갤럭시북5').length,1)
assert.equal(find('NT940 XHA K51A').length,1)
assert.equal(find('nt940xha-k51a').length,1)
assert.equal(find('ＮＴ９４０ＸＨＡ－Ｋ５１Ａ').length,1)
assert.equal(find('맥북 에어').length,2)
assert.equal(find('Apple Air').length,2)
assert.equal(find('엘지 그램').length,1)
assert.equal(find('Acer').length,1)
assert.equal(find('없는제품xyz').length,0)
assert.equal(find('---').length,0)
assert.equal(find(' ').length,20)
for(const p of laptops)assert.ok(find(p.name).includes(p),'Full product name must find itself')
const p=find('삼성 갤럭시북5')[0],prefs={task:'',budget:0}
const result=evaluate(p,prefs)
assert.equal(result.status,'용도 선택 필요')
assert.match(explainRecommendation(p,prefs,result),/판단하지 않습니다/)
assert.equal(evaluate(p,{task:'office',budget:100}).status,'조건 불일치','Search must not waive budget')
const session=cleanSession({version:1,prefs,query:'NT940 XHA K51A',saved:[p.name],compare:true},laptops)
assert.equal(session.prefs.task,'')
assert.equal(session.query,'NT940 XHA K51A')
assert.equal(session.compare,true)
assert.equal(cleanSession({version:1,prefs,query:' ',saved:[]},laptops),null)
assert.equal(cleanSession({version:1,prefs:{task:'wrong'},query:'삼성'},laptops),null)
console.log('통과: 20종 이름·모델 검색, 한/영 브랜드·공백·하이픈·대소문자·전각 처리, 미선택 용도·필수 조건 보호, 검색·비교 세션 복원')
