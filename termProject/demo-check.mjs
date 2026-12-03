import assert from 'node:assert/strict'
import {interpret} from './intent.mjs'
const model='JavaScript 조건 해석'

const examples = [
  ['게임하지는 않을 건데, 웹서핑이랑 간단한 PPT 작성은 가능해야 하고 150만원 이내면 좋겠어.', 'office', 150, true],
  ['브라우저와 코드 편집기로 웹 개발을 합니다. 200만원은 절대 넘으면 안 됩니다.', 'web', 200, false],
  ['게임 말고 사진 보정용이에요. 최대 180만 원.', 'design', 180, false],
  ['사진 편집은 안 하고 게임만 할 거예요. 1,500,000원 이하로 부탁합니다.', 'gaming', 150, false],
  ['문서 작업용이에요. 100만 원 정도면 좋고 130만 원을 넘기면 안 됩니다.', 'office', 130, false],
  ['웹 개발용입니다. 1백만 원 정도면 좋겠습니다.', 'web', 100, true],
  ['웹서핑만 합니다. 예산은 아직 안 정했어요.', 'office', 0, false],
  ['게임은 안 하고 사진 편집도 하지 않습니다. 예산은 최대 150만원입니다.', 'unknown', 150, false],
  ['최대 화면 크기는 상관없고, PPT용으로 예산은 120만원 정도면 좋겠어요.', 'office', 120, true],
  ['게임도 할 예정이지만 주로 웹 개발에 씁니다. 140만원 안으로 부탁합니다.', 'web', 140, false],
  ['사무용으로 씁니다. 윈도우는 필요 없고 90만원 이하만 보여 주세요.', 'office', 90, false],
  ['게임용입니다. 100만원 이상은 쓸 수 있고, 최대 160만원입니다.', 'gaming', 160, false],
  ['웹 코딩과 사진 편집을 둘 다 합니다. 150만원 안쪽이면 좋겠어요.', 'unknown', 150, true],
  ['간단한 문서용이고 예산은 120만 5천 원을 넘으면 안 돼요.', 'office', 120, false],
  ['노트북을 찾습니다. 예산은 최대 600만원입니다.', 'unknown', 0, false],
  ['웹 개발 입문용입니다. 친구는 200만원을 추천했지만 제 예산은 최대 130만원입니다.', 'web', 130, false],
  ['사진 편집용입니다. 150만원 이상은 쓸 수 있습니다.', 'design', 0, false],
]

let passed = 0
for (const [sentence, task, budget, soft] of examples) {
  const expected = {task, budget, soft, light:false, recent:false, large:false, storage:false, windows:false}
  try {
    const result = await interpret(sentence)
    const differences = Object.entries(expected).filter(([key, value]) => result[key] !== value)
    const report = differences.map(([key, value]) => key + '=' + String(result[key]) + ' (기대 ' + value + ')')
    console.log((report.length ? '실패' : '통과') + ' | ' + sentence + (report.length ? ' | ' + report.join(', ') : ''))
    if (!report.length) passed++
  } catch (error) {
    console.log('오류 | ' + sentence + ' | ' + error.message)
  }
}
console.log(model + ' | ' + passed + '/' + examples.length + ' 통과')
assert.equal(passed, examples.length)



// Explicit numeric preferences must survive the interpretation draft.
const numeric = interpret('웹 코딩용으로 2kg 이하, 화면은 14인치 이상이면 됩니다. 최대 200만원.')
assert.equal(numeric.weightLimit,2)
assert.equal(numeric.screenMin,14)
const custom = interpret('문서용으로 1.2kg 이하, 화면은 13.3인치 이상')
assert.equal(custom.weightLimit,1.2)
assert.equal(custom.screenMin,13.3)
console.log('명시 무게·화면 크기 2개 회귀 검증 통과')
