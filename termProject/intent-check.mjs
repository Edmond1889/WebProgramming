import assert from 'node:assert/strict'
import {interpret} from './intent.mjs'
const cases=[
  [
    "게임이나 사진 편집은 전혀 안 하고 인강만 들을 거예요. 80만 원쯤이면 좋지만 아무리 비싸도 115만 원까지예요.",
    "office",
    115,
    false
  ],
  [
    "코딩용은 아니고 포토샵으로 사진만 손보려고요. 되도록 160만원, 다만 210만원을 넘는 제품은 빼주세요.",
    "design",
    210,
    false
  ],
  [
    "문서 작업은 할 일이 없어요. 주로 게임합니다. 130만원을 희망하고 한도는 170만원이에요.",
    "gaming",
    170,
    false
  ],
  [
    "웹서핑이 아니라 웹 개발을 할 겁니다. 최대 145만 원. 가능하면 100만 원대 초반으로요.",
    "web",
    145,
    false
  ],
  [
    "게임용 노트북은 원하지 않아요. PPT 발표 자료 만들 용도이고, 95만 원 언저리면 좋겠습니다.",
    "office",
    95,
    true
  ],
  [
    "강의랑 문서 작업은 필요 없고 게임도 하지 않아요. 총 예산은 110만원입니다.",
    "unknown",
    110,
    false
  ],
  [
    "발표 자료만 만들어요. 100만원이 목표이며 135만원 초과는 불가능합니다.",
    "office",
    135,
    false
  ],
  [
    "사진 보정은 주 용도가 아니에요. 코딩 위주입니다. 170만원을 상한으로 잡았습니다.",
    "web",
    170,
    false
  ],
  [
    "웹 개발 입문용. 120만 원 또는 160만 원 중 아직 고민 중입니다.",
    "web",
    0,
    false,
    true
  ],
  [
    "발표 자료용입니다. 2백만 원까지만 가능하고 되도록 160만원 안쪽으로 사고 싶어요.",
    "office",
    200,
    false
  ],
  [
    "게임을 못 돌려도 괜찮습니다. 사무용입니다. 희망가 70만원, 90만원 초과 불가.",
    "office",
    90,
    false
  ],
  [
    "포토샵은 쓸 일 없고 웹서핑이 대부분입니다. 89만 9천 원 아래면 좋겠습니다.",
    "office",
    89,
    true
  ]
]
const holdout = [
  [
    "게임은 굳이 안 해요. 인강 듣고 PPT만 합니다. 75만원 전후를 생각하지만 105만원 초과 불가예요.",
    "office",
    105,
    false
  ],
  [
    "웹 개발과 게임은 필요 없고 사진 보정이 주 용도입니다. 희망 예산은 125만원, 상한은 155만원입니다.",
    "design",
    155,
    false
  ],
  [
    "웹서핑하고 게임은 안 합니다. 115만 원 정도를 원합니다.",
    "unknown",
    115,
    true
  ],
  [
    "포토샵도 게임도 안 쓰고, 강의와 문서가 전부예요. 90만원쯤이면 좋지만 최대 1,250,000원입니다.",
    "office",
    125,
    false
  ],
  [
    "코딩도 할 수 있지만 주로 사무용이에요. 70만원 전후입니다.",
    "office",
    70,
    true
  ]
]
const finalHoldout = [
  [
    "게임도 코딩도 하지 않고 수업 자료만 봅니다. 85만원쯤을 생각하지만 한도는 110만원입니다.",
    "office",
    110,
    false
  ],
  [
    "포토샵은 하지 않습니다. 게임을 할 거예요. 가능하면 100만원, 최대 1,400,000원입니다.",
    "gaming",
    140,
    false
  ],
  [
    "강의도 듣지만 주로 웹 코딩에 씁니다. 95만원 정도면 좋겠고, 120만원 이하만 보고 싶어요.",
    "web",
    120,
    false
  ]
]
cases.push(...holdout,...finalHoldout)
let passed=0
for(const [sentence,task,budget,soft,review=false] of cases){
  try {
    const result=await interpret(sentence)
    const actual=[result.task,result.budget,result.soft,result.budgetNeedsReview]
    const expected=[task,budget,soft,review]
    const ok=actual.every((value,i)=>value===expected[i])
    console.log((ok?'통과':'실패')+' | '+sentence+' | '+JSON.stringify(actual)+(ok?'':' 기대 '+JSON.stringify(expected)))
    if(ok) passed++
  } catch(e){console.log('오류 | '+sentence+' | '+e.message)}
}
console.log(passed+'/'+cases.length+' 통과')
assert.equal(passed,cases.length)
