import assert from 'node:assert/strict'
import {interpret} from './intent.mjs'
import {legacyLaptops,applyCatalogApprovals,evaluate} from './data.js'
const laptops=applyCatalogApprovals(legacyLaptops,{})

const cases=[
 ['문서용으로 윈도우 없어도 됩니다. 최대 150만원.',{windows:false,budget:150}],
 ['문서용으로 윈도우가 없어도 괜찮습니다. 최대 150만원.',{windows:false,budget:150}],
 ['문서용입니다. 100만원 이하가 아니어도 됩니다.',{budget:0,soft:false}],
 ['인강용이고 저장 공간은 안 커도 됩니다. 최대 100만원.',{storage:false,budget:100}],
 ['PPT용입니다. Windows는 필수는 아닙니다. 120만원 이내.',{windows:false,budget:120}],
 ['웹 코딩용이고 윈도우가 꼭 필요하지는 않습니다. 최대 200만원.',{windows:false,budget:200}],
 ['문서용이고 SSD 용량이 많지 않아도 됩니다.',{storage:false}],
 ['PPT용이고 디스크는 넉넉하지 않아도 괜찮습니다.',{storage:false}],
 ['인강용이며 화면은 안 커도 됩니다.',{large:false}],
 ['문서용으로 화면이 안 넓어도 괜찮아요.',{large:false}],
 ['문서용입니다. 90만원 미만은 아니어도 됩니다.',{budget:0}],
 ['문서용이고 예산은 100만원을 넘어도 괜찮습니다.',{budget:0}],
 ['PPT용이고 100만원 이하일 필요는 없어요. 최대 140만원입니다.',{budget:140,soft:false}],
 ['문서용이고 100만원 이하가 아니어도 되고 최대 160만원입니다.',{budget:160,soft:false}],
 ['문서용으로 100만원 이하가 아니어도 됩니다. 130만원 정도면 좋겠습니다.',{budget:130,soft:true}],
 ['웹 코딩용으로 윈도우 없어도 되고 SSD 1TB 이상은 필수입니다.',{windows:false,storage:true,storageMin:1000}],
 ['인강용으로 저장 공간은 안 커도 되고 화면은 14인치 이하만 원합니다.',{storage:false,large:true,screenMax:14}],
 ['문서용으로 윈도우가 없어도 되고 가벼우면 좋겠습니다.',{windows:false,light:true,priorities:{light:'preferred'}}],
 ['문서용입니다. 윈도우가 없으면 안 됩니다. 최대 150만원.',{windows:true,budget:150}],
 ['문서용입니다. Windows가 반드시 필요합니다.',{windows:true}],
 ['문서용입니다. 100만원을 넘으면 안 됩니다.',{budget:100,soft:false}],
 ['문서용입니다. SSD 512GB 이상은 반드시 필요합니다.',{storage:true,storageMin:512}],
 ['문서용입니다. 가볍지 않아도 되지만 화면은 14인치 이상이어야 합니다.',{light:false,large:true,screenMin:14}],
 ['문서용으로 윈도우는 필수는 아니고 SSD 256GB면 충분합니다. 최대 100만원.',{windows:false,storage:true,storageMin:256,budget:100}],
 ['문서용으로 최대 150만원 이하이고 윈도우 없어도 됩니다.',{budget:150,windows:false}],
 ['문서용으로 SSD 512GB 이상은 필수이며 예산은 100만원 이하가 아니어도 됩니다.',{storage:true,storageMin:512,budget:0}],
 ['문서용으로 화면은 14인치 이하이고 100만원 이하가 아니어도 됩니다.',{large:true,screenMax:14,budget:0}],
]
for(const [sentence,expected] of cases){
 const result=interpret(sentence)
 for(const [key,value] of Object.entries(expected)) assert.deepEqual(result[key],value,`${sentence}: ${key}`)
 assert.equal(result.budgetNeedsReview,false,sentence)
 assert.deepEqual(result.conditionReview,[],sentence)
}
const candidates=sentence=>laptops.filter(p=>evaluate(p,interpret(sentence),2026).status==='추천')
assert.equal(candidates(cases[0][0]).length,3,'A neutral OS requirement must not exclude macOS')
assert.equal(candidates(cases[3][0]).length,2,'Neutral storage wording must not add a 512GB requirement')
assert.equal(candidates(cases[2][0]).length,11,'A waived amount must not become a hard cap')
assert.equal(candidates(cases[18][0]).length,2,'Windows being necessary must still exclude macOS')
console.log(`통과: 부정·중립 및 긍정 대조 문장 ${cases.length}개, 실제 후보 수 검증`)
