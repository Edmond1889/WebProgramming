const taskWords = /웹\s*개발|웹\s*코딩|프론트엔드|코드\s*편집기|프로그래밍|코딩|웹\s*서핑|브라우징|문서(?:\s*작업)?|사무|PPT|파워포인트|발표\s*자료|수업\s*자료|온라인\s*강의|인강|강의|사진\s*(?:편집|보정)|포스터(?:\s*편집)?|포토샵|(?:3D\s*)?게임/gi
const negated = /^(?:(?:은|는|을|를|도|이|가|용|하지는?|전혀|굳이|따로|거의)\s*)*(?:말고|빼고|제외|없이|아니|안\s*(?:하|할|해|합|씀|쓰)|못\s*(?:돌|하|해|쓰)|않|하지\s*않|필요\s*(?:없|하지\s*않)|관심\s*없|(?:할|쓸)\s*일(?:이|은)?\s*없|(?:노트북(?:은|이|을)?\s*)?원하지\s*않|주\s*용도(?:가|는)?\s*아니)/
const joinedTasks = /^(?:이랑|랑|이나|나|과|와|또는|및)$/
const negativeLead = /(?:안\s*하는\s*건|제외할\s*(?:건|것은))\s*$/
const boundary = /[,;!?\n]|\.(?!\d)|(?:하지만|그런데|않을\s*건데)/
const priority = /(?:주로|주\s*용도(?:는|가)?|위주로|메인은)\s*$/

function classify(word) {
  if (/개발|코딩|프론트엔드|편집기|프로그래밍/.test(word)) return 'web'
  if (/사진|포스터|포토샵/.test(word)) return 'design'
  if (/게임/.test(word)) return 'gaming'
  return 'office'
}

function taskFromText(text, fallback) {
  const hits = [...text.matchAll(taskWords)]
  if (!hits.length) return /^(?:노트북|랩톱)(?:을|이|은)?\s*(?:찾|구매|사|추천)[^.?!]*(?:[.?!]\s*(?:제\s*)?예산[^.?!]*)?[.?!]*$/.test(text.trim()) ? 'unknown' : fallback
  const positive = new Set()
  const main = new Set()
  const tails = hits.map((hit,index) => text.slice(hit.index + hit[0].length, hits[index+1]?.index).trim())
  const excluded = new Set()
  for (let index = tails.length - 1; index >= 0; index--) {
    const pairedParticle = tails[index] === '도' && tails[index+1]?.startsWith('도')
    const sharesNegation = excluded.has(index+1) && (joinedTasks.test(tails[index]) || pairedParticle)
    if (negated.test(tails[index]) || sharesNegation) excluded.add(index)
  }
  // "A하고 B는 안 합니다" can negate B alone or both A and B.
  if (tails.some((tail,index)=>tail==='하고' && !excluded.has(index) && excluded.has(index+1))) return 'unknown'
  for (const [index, hit] of hits.entries()) {
    const start = hit.index
    const tail = tails[index]
    const lead = text.slice(0, start).split(boundary).at(-1).trim()
    if (excluded.has(index) || negativeLead.test(lead)) continue
    const task = classify(hit[0])
    positive.add(task)
    if (priority.test(lead) || /^(?:이|가|을|를)?\s*(?:주\s*용도|위주)/.test(tail)) main.add(task)
  }
  if (main.size === 1) return [...main][0]
  return positive.size === 1 ? [...positive][0] : 'unknown'
}

const currency = /(\d+(?:\.\d+)?)\s*(백\s*만|만)(?:\s*(\d+)\s*천)?\s*원|(\d+)\s*원/g
const strictAfter = /^(?:(?:은|는|이|가|을|를)\s*)?(?:(?:절대|꼭)\s*)?(?:(?:이하|이내|안으로|안쪽|까지|상한)|(?:초과|넘[으기어는]).{0,20}(?:안\s*되|안\s*돼|안\s*됩|않|금지|불가|빼|제외))/
const explicitLimit = /까지만|이하만|한도|상한|절대|(?:초과|넘[으기어는]).{0,20}(?:불가|금지|빼|제외|안\s*되|안\s*돼|안\s*됩|않)/
const budgetBoundary = /[,;!?\n]|\.(?!\d)|하지만|다만|그런데|좋지만|좋아도|아무리\s*비싸도|가능하고/
const strictBefore = /(?:최대|상한(?:은|이|을)?|한도(?:는|가|를)?)\s*$/
const softNear = /정도|쯤|가량|희망|가능하면|되도록|언저리|전후|목표|좋겠|좋으|좋아|선호|바라/
const lowerAfter = /^(?:(?:은|는|이|가|을|를)\s*)?(?:이상|부터|넘게|초과해서)/
const correction = /(?:정정|아니[, ]|바꿨|올렸|낮췄|최종)/

function budgetFromText(text) {
  const source = text.replace(/(?<=\d),(?=\d{3}\b)/g, '')
  const amounts = [...source.matchAll(currency)]
  const options = []
  for (const [index, hit] of amounts.entries()) {
    const previous = amounts[index - 1]
    const lead = source.slice(previous ? previous.index + previous[0].length : 0, hit.index).split(budgetBoundary).at(-1).trim()
    const tail = source.slice(hit.index + hit[0].length, amounts[index + 1]?.index).split(budgetBoundary)[0].trim()
    // A mentioned amount is not an upper limit when the speaker explicitly waives it.
    const amountTail=tail.split(/윈도(?:우)?|windows|저장|SSD|무게|화면|가볍|가벼/i)[0]
    if (noRequirement.test(amountTail) || /넘(?:어|겨)도\s*(?:괜찮|가능|상관\s*없)/.test(amountTail)) continue
    if (lowerAfter.test(tail) || /(?:할인(?:은|이)?|(?:설치|배송|수리)\s*비(?:는|가)?)\s*$/.test(lead)) continue
    const value = hit[4] ? Number(hit[4]) / 10000 :
      Number(hit[1]) * (hit[2].startsWith('백') ? 100 : 1) + Number(hit[3] || 0) / 10
    const soft = !strictBefore.test(lead) && softNear.test(lead + ' ' + tail) &&
      !explicitLimit.test(tail)
    const hard = !soft && (strictBefore.test(lead) || strictAfter.test(tail) || /예산|가격/.test(lead))
    options.push({value, soft, hard, exclusive:/^(?:(?:은|는|이|가|을|를)\s*)?미만/.test(tail), corrected: correction.test(lead)})
  }
  const confirmed = options.filter(option => option.hard)
  const candidates = confirmed.length ? confirmed : options
  const corrected = candidates.filter(option => option.corrected)
  const choice = corrected.at(-1) || (candidates.length === 1 ? candidates[0] : null)
  if (!choice || choice.value < 1 || choice.value > 500) {
    return {budget:0,soft:false,budgetNeedsReview:options.length > 0}
  }
  return {budget:Math.floor(choice.value),soft:choice.soft,budgetNeedsReview:false,
    budgetExclusive:Boolean(choice.exclusive && Number.isInteger(choice.value))}
}

const noRequirement = /상관\s*없|무관|없어도|필요(?:는|가)?\s*없|필요하지(?:는)?\s*않|필수(?:는|가)?\s*(?:아니|아닙|아님)|안\s*(?:가벼워도|커도|넓어도|많아도|높아도|넉넉해도)|(?:가볍|가벼|넓|크|높|많|넉넉)[^,;.!?]{0,12}(?:지\s*않아도|아니어도)|(?:이하|이상|미만|초과)(?:은|는|이|가)?\s*아니어도|(?:휴대|이동|통학)(?:는|가|를|을)?\s*(?:안\s*하|하지\s*않)/
// Keep a neutral weight phrase from cancelling an affirmative storage/screen phrase beside it.
const conditionClauses = text => text.split(boundary).flatMap(clause=>{
  const starts=[0,...[...clause.matchAll(/(?:안\s*)?가볍|(?:안\s*)?가벼|무게|휴대|통학|대화면|화면|디스플레이|SSD|저장|디스크|윈도(?:우)?|Windows|예산|가격|(?:최대\s*)?\d+(?:\.\d+)?\s*(?:백\s*만|만)\s*원/gi)].map(hit=>hit.index).filter(index=>index>0)]
  return starts.map((start,index)=>clause.slice(start,starts[index+1]))
})

function numericConditions(text, result) {
  result.conditionReview = []
  const activeClauses = conditionClauses(text).filter(clause=>!noRequirement.test(clause))
  const review = (key, message) => {
    result[key] = false
    result.conditionReview.push(message)
  }
  const weight = activeClauses.flatMap(clause=>[...clause.matchAll(/(\d+(?:\.\d+)?)\s*kg\s*(이하|이내|안쪽|미만|이상|초과)/gi)])
  if (weight.length) {
    const values = new Set(weight.map(m=>m[1]+'/'+m[2]))
    const m=weight[0], amount=Number(m[1])
    if(values.size!==1 || amount<0.5 || amount>5 || /이상|초과/.test(m[2])) review('light','무게 조건의 범위 또는 방향을 직접 확인하십시오.')
    else {result.light=true;result.weightLimit=amount;result.weightExclusive=m[2]==='미만'}
  } else if(result.light && /\d+(?:\.\d+)?\s*kg/i.test(activeClauses.join(' '))) review('light','무게 수치의 상한과 포함 여부를 직접 선택하십시오.')
  const screens = activeClauses.flatMap(clause=>[...clause.matchAll(/(\d+(?:\.\d+)?)\s*(?:인치|형)\s*(이상|부터|초과|이하|이내|미만)/g)])
  if(screens.length) {
    const values=new Set(screens.map(m=>m[1]+'/'+m[2]))
    const m=screens[0],amount=Number(m[1])
    if(values.size!==1 || amount<10 || amount>20) review('large','화면 크기의 범위 또는 방향을 직접 확인하십시오.')
    else {
      result.large=true
      result.screenExclusive=/미만|초과/.test(m[2])
      if(/이하|이내|미만/.test(m[2])) {result.screenMax=amount;delete result.screenMin}
      else {result.screenMin=amount;delete result.screenMax}
    }
  } else if(result.large && /\d+(?:\.\d+)?\s*(?:인치|형)/.test(activeClauses.join(' '))) review('large','화면 수치의 상한 또는 하한을 직접 선택하십시오.')
  const storageClauses=activeClauses.filter(c=>/SSD|저장|디스크/i.test(c))
  const capacities=storageClauses.flatMap(clause=>[...clause.matchAll(/(?:SSD|저장\s*(?:공간|용량)?|디스크)(?:은|는|이|가)?\s*(\d+(?:\.\d+)?)\s*(GB|TB)\s*(이상|부터|이하|미만|초과)?/gi)])
  if(capacities.length) {
    const values=new Set(capacities.map(m=>Number(m[1])*(m[2].toUpperCase()==='TB'?1000:1)+'/'+(m[3]||'이상')))
    const m=capacities[0],amount=Number(m[1])*(m[2].toUpperCase()==='TB'?1000:1)
    if(values.size!==1 || amount<64 || amount>8000 || /이하|미만|초과/.test(m[3]||'')) review('storage','저장 공간의 범위 또는 방향을 직접 확인하십시오.')
    else {result.storage=true;result.storageMin=amount}
  } else if(result.storage && /\d+(?:\.\d+)?\s*(?:GB|TB)/i.test(storageClauses.join(' '))) review('storage','저장 공간 수치를 직접 확인하십시오.')
}

export function refineIntent(text, value) {
  const evidence = {
    light:/가볍|가벼|휴대|통학|들고|이동|무게|kg/i,
    recent:/구형|최근|신형|최신|연식|오래[되된]|20\d\d년/,
    large:/화면|인치|대화면|디스플레이|\d\s*형/,
    storage:/저장|파일|용량|디스크|SSD|[0-9]\s*TB/i,
    windows:/윈도(?:우)?|windows/i
  }
  const result = {...value, task:taskFromText(text,value.task), ...budgetFromText(text)}
  result.priorities = {}
  for (const [key, pattern] of Object.entries(evidence)) {
    const supported = conditionClauses(text).some(clause => {
      const hit = pattern.exec(clause)
      return hit && !negated.test(clause.slice(hit.index + hit[0].length).trim()) &&
        !noRequirement.test(clause)
    })
    result[key] = value[key] && supported
    // Infer preference only from a nearby affirmative expression; the review UI remains editable.
    if (result[key]) {
      const preferred = conditionClauses(text).some(clause=>{
        const hit = pattern.exec(clause)
        if (!hit) return false
        const nearby = clause.slice(Math.max(0,hit.index-6),hit.index+hit[0].length+14)
        return !/필수|반드시|꼭|절대/.test(nearby) && /좋겠|좋으|좋아|선호|가능하면|되도록|가급적/.test(nearby)
      })
      if (preferred) result.priorities[key] = 'preferred'
    }
  }
  numericConditions(text,result)
  return result
}








export function interpret(text) {
  return refineIntent(text, {
    task:'unknown', budget:0, soft:false,
    light:true, recent:true, large:true, storage:true, windows:true
  })
}
