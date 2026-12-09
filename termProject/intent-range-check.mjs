import assert from 'node:assert/strict'
import {interpret} from './intent.mjs'
import {legacyLaptops,applyCatalogApprovals,evaluate} from './data.js'
import {alternatives,explainRecommendation} from './recommendations.js'
import {weightLimitLabel,screenLimitLabel,storageLimitLabel} from './purchase-conditions.js'
const laptops=applyCatalogApprovals(legacyLaptops,{})

// Expectations are written independently of the parser, including neutral wording and boundaries.
const cases=[
  ['문서용이고 가볍지 않아도 됩니다. 최대 100만원.',{light:false}],
  ['문서용이고 SSD 256GB면 충분합니다. 최대 100만원.',{storage:true,storageMin:256}],
  ['문서용이고 14인치 이하만 원합니다. 최대 150만원.',{large:true,screenMax:14,screenExclusive:false}],
  ['문서용이고 1.4kg 미만이어야 합니다. 최대 150만원.',{light:true,weightLimit:1.4,weightExclusive:true}],
  ['인강만 듣고 집에서 둘 거라 안 가벼워도 괜찮습니다. 90만원 이하.',{task:'office',light:false,budget:90}],
  ['PPT용이며 가벼울 필요는 없어요. SSD는 256GB면 충분해요.',{light:false,storage:true,storageMin:256}],
  ['문서 작업용으로 가볍지 않아도 되고 SSD 256GB 이상은 필요합니다.',{light:false,storage:true,storageMin:256}],
  ['코딩용입니다. 휴대는 하지 않고 화면은 16인치 이상이 좋겠습니다.',{light:false,large:true,screenMin:16,priorities:{large:'preferred'}}],
  ['웹 개발용입니다. 무게는 상관없고 SSD 1TB 이상이 필수입니다.',{light:false,storage:true,storageMin:1000}],
  ['강의용입니다. 화면 크기는 무관하고 SSD 512GB는 필요 없어요.',{large:false,storage:false}],
  ['문서용으로 화면은 13.3인치 이하만 보겠습니다.',{large:true,screenMax:13.3,screenExclusive:false}],
  ['웹 코딩용이며 14형 미만을 원합니다.',{large:true,screenMax:14,screenExclusive:true}],
  ['문서 작업에는 화면이 14형 이상이어야 합니다.',{large:true,screenMin:14,screenExclusive:false}],
  ['코딩할 거고 화면은 14인치 초과여야 합니다.',{large:true,screenMin:14,screenExclusive:true}],
  ['사무용으로 14인치 이내만 보여 주세요.',{large:true,screenMax:14}],
  ['문서용으로 1.23kg 이하까지 허용합니다.',{light:true,weightLimit:1.23,weightExclusive:false}],
  ['PPT용이며 1.23kg 미만이어야 해요.',{light:true,weightLimit:1.23,weightExclusive:true}],
  ['웹 개발용이고 1.5kg 미만이면 좋겠습니다.',{light:true,weightLimit:1.5,weightExclusive:true,priorities:{light:'preferred'}}],
  ['문서 작업을 하며 SSD 128GB 이상이면 됩니다.',{storage:true,storageMin:128}],
  ['웹 개발용으로 저장 공간은 2TB부터 필요합니다.',{storage:true,storageMin:2000}],
  ['사진 편집용인데 SSD 256GB면 충분할 것 같아요.',{task:'design',storage:true,storageMin:256}],
  ['문서용, 예산은 100만원 미만입니다.',{budget:100,budgetExclusive:true}],
  ['문서용, 예산은 100만원 이하입니다.',{budget:100,budgetExclusive:false}],
  ['PPT용으로 90만원이면 좋고 최대 120만원입니다. 14인치 이하가 필수입니다.',{task:'office',budget:120,soft:false,screenMax:14}],
  ['코딩용으로 150만원을 희망하나 한도는 210만원입니다. 무게는 1.5kg 미만입니다.',{budget:210,soft:false,weightExclusive:true,weightLimit:1.5}],
  ['문서용으로 14인치 정도를 생각합니다.',{large:false,review:true}],
  ['문서용이고 9인치 이하만 원합니다.',{large:false,review:true}],
  ['문서용으로 화면은 13인치 이상이면서 15인치 이하입니다.',{large:false,review:true}],
  ['문서용이며 SSD 256GB 이하만 원합니다.',{storage:false,review:true}],
  ['문서용으로 무게 2kg 이상이 필요합니다.',{light:false,review:true}],
  ['PPT용으로 SSD 256GB 또는 SSD 512GB 중 고민입니다.',{storage:false,review:true}],
  ['문서용으로 무게 7kg 이하여도 됩니다.',{light:false,review:true}],
  ['문서용입니다. 가볍지 않아도 되지만 화면은 14인치 이하였으면 합니다. SSD 256GB면 충분해요.',{light:false,screenMax:14,storageMin:256}],
  ['코딩용으로 14인치 미만은 아니어도 됩니다.',{large:false}],
  ['문서용으로 SSD 256GB 이상은 필요 없고 가벼우면 좋겠습니다.',{storage:false,light:true,priorities:{light:'preferred'}}],
  ['PPT용으로 무게가 1.5kg 이하가 아니어도 됩니다.',{light:false}],
  ['문서용입니다. 14인치 이하와 SSD 256GB 이상이 필요합니다.',{screenMax:14,storageMin:256}],
  ['웹서핑용으로 1.4kg 미만, 화면 14인치 이하, SSD 256GB 이상, 최대 150만원.',{task:'office',weightLimit:1.4,weightExclusive:true,screenMax:14,storageMin:256,budget:150}],
]
for(const [sentence,expected] of cases){
  const actual=interpret(sentence)
  for(const [key,value] of Object.entries(expected)){
    if(key==='review') assert.equal(actual.conditionReview.length>0,value,sentence)
    else assert.deepEqual(actual[key],value,`${sentence} (${key})`)
  }
  if(!expected.review) assert.deepEqual(actual.conditionReview,[],sentence)
}

const base={...laptops[0],ram:16,ssd:'512GB',weight:1.4,screen:14,price:1000000}
const status=(sentence,p=base)=>evaluate(p,interpret(sentence),2026).status
assert.equal(status('문서용으로 무게 1.4kg 미만'),'조건 불일치')
assert.equal(status('문서용으로 무게 1.4kg 이하'),'추천')
assert.equal(status('문서용으로 14인치 미만'),'조건 불일치')
assert.equal(status('문서용으로 14인치 이하'),'추천')
assert.equal(status('문서용으로 14인치 초과'),'조건 불일치')
assert.equal(status('문서용으로 14인치 이상'),'추천')
assert.equal(status('문서용으로 예산은 100만원 미만'),'조건 불일치')
assert.equal(status('문서용으로 예산은 100만원 이하'),'추천')
assert.equal(status('문서용으로 SSD 256GB면 충분합니다.',{...base,ssd:'256GB'}),'추천')
assert.equal(status('문서용으로 SSD 512GB 이상',{...base,ssd:'256GB'}),'조건 불일치')
assert.equal(status('사진 편집용이고 SSD 256GB면 충분합니다.',{...base,ssd:'256GB',display:{width:1920,height:1080,type:'srgb',gamut:'sRGB'}}),'조건 불일치','Purpose minimum must remain protected')
const candidates=sentence=>laptops.filter(p=>evaluate(p,interpret(sentence),2026).status==='추천')
assert.equal(candidates(cases[0][0]).length,2,'No unwanted weight filter')
assert.equal(candidates(cases[1][0]).length,2,'256GB must not become 512GB')
assert.ok(candidates(cases[2][0]).every(p=>p.screen<=14))
assert.ok(candidates(cases[3][0]).every(p=>p.weight<1.4))
const strict=interpret('문서용으로 1.4kg 미만')
assert.doesNotMatch(explainRecommendation(base,strict,evaluate(base,strict)),/휴대 기준 안/)
assert.equal(weightLimitLabel(strict),'1.4kg 미만')
assert.equal(screenLimitLabel(interpret('문서용으로 14형 미만')),'14형 미만')
assert.equal(storageLimitLabel(interpret('문서용으로 SSD 256GB면 충분해요')),'SSD 256GB 이상')
const budgetAdjustment=alternatives([{...base,price:1500000}],interpret('문서용으로 100만원 미만'))[0]
assert.equal(budgetAdjustment.patch.budget,151)
assert.equal(alternatives([base],interpret('문서용으로 100만원 미만'))[0].patch.budget,101)
console.log(`통과: 새로운 문장 ${cases.length}개, 수치 경계·실제 11종·용도 기준 보호·표시 문구·조정 제안 검증`)
