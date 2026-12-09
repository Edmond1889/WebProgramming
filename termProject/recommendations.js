import {evaluate, won} from './data.js'
import {withinWeight} from './purchase-conditions.js'

export function explainRecommendation(p, prefs, {checks}) {
  if(!prefs.task)return '입력한 제품명 또는 모델명과 일치하는 제품입니다. 주 용도를 선택하기 전에는 사용 적합성을 판단하지 않습니다.'
  const purpose = checks.filter(c=>c.kind==='purpose')
  if (purpose.some(c=>c.ok===false)) return '원하시는 작업에 필요한 기본 기준을 충족하지 못했습니다. 부족한 항목을 먼저 확인하십시오.'
  if (purpose.some(c=>c.ok===null)) return '원하시는 작업에 맞는지 판단하려면 화면 사양 등 아직 확인되지 않은 정보를 확인해야 합니다.'
  if (checks.some(c=>c.kind==='program' && c.ok!==true)) return '용도의 기본 사양은 갖췄지만, 선택한 프로그램의 운영체제 등 설치 조건을 먼저 확인해야 합니다.'
  const reasons = {
    office:'온라인 강의를 들으며 문서나 발표 자료를 작성하는 데 필요한 메모리 기준을 충족합니다.',
    web:'코드 작성 도구와 브라우저를 함께 사용하도록 정한 메모리 기준을 충족합니다.',
    design:'사진과 포스터를 편집하고 파일을 보관하는 기본 조건을 갖췄습니다. 화면의 작업 공간과 표현 가능한 색 범위도 편집용 기준을 충족합니다.',
    gaming:'3D 장면을 처리하는 별도 그래픽 칩과 게임용 메모리 기준을 갖추었습니다. 게임별 실행 성능은 별도 확인이 필요합니다.'
  }
  const details = []
  if (prefs.budget && (prefs.budgetExclusive?p.price<prefs.budget*10000:p.price<=prefs.budget*10000)) details.push('제품 가격은 선택한 예산 이내입니다'+(p.price<prefs.budget*10000?' ('+won(prefs.budget*10000-p.price)+' 여유).':'.'))
  if (prefs.light && withinWeight(p.weight,prefs)) details.push('본체 무게가 선택한 휴대 기준 안에 들어옵니다.')
  if (prefs.windows && p.os==='Windows 11') details.push('Windows가 포함되어 별도로 설치할 필요가 없습니다.')
  return [reasons[prefs.task],...details].filter(Boolean).join(' ')
}

// Suggest only one editable purchase condition at a time. Purpose criteria remain in force.
export function alternatives(products, prefs) {
  const adjustments = []
  if (prefs.budget && !prefs.soft) {
    const eligible = products.filter(p => evaluate(p, {...prefs,budget:0}).status === '추천')
    const price = Math.min(...eligible.map(p => p.price))
    if (Number.isFinite(price) && (prefs.budgetExclusive ? price >= prefs.budget * 10000 : price > prefs.budget * 10000) && price <= 5000000) {
      const budget = prefs.budgetExclusive ? Math.floor(price/10000)+1 : Math.ceil(price / 10000)
      if(budget<=500) adjustments.push({label:'예산을 '+budget+'만원으로 조정', patch:{budget}})
    }
  }
  if (prefs.light) {
    for (const weightLimit of [1.3,1.5,1.8,2]) {
      if (weightLimit <= (prefs.weightLimit ?? 1.5)) continue
      const patch = {weightLimit}
      if (products.some(p => evaluate(p,{...prefs,...patch}).status==='추천')) {
        adjustments.push({label:'무게 상한을 '+weightLimit+'kg으로 조정',patch})
        break
      }
    }
  }
  if (prefs.large && prefs.screenMax == null && (prefs.screenMin ?? 15)>14) {
    adjustments.push({label:'화면 기준을 14형으로 조정',patch:{screenMin:14}})
  }
  for (const [key,label] of [['recent','출시 연도 제한 해제'],['storage','추가 저장 공간 조건 해제'],['windows','Windows 설치 조건 해제']]) {
    if (prefs[key]) adjustments.push({label,patch:{[key]:false}})
  }
  return adjustments.map(change => ({
    ...change, products:products.filter(p=>evaluate(p,{...prefs,...change.patch}).status==='추천')
  })).filter(change=>change.products.length).slice(0,3)
}
