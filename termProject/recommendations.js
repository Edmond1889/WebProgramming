import {evaluate} from './data.js'

// Suggest only one editable purchase condition at a time. Purpose criteria remain in force.
export function alternatives(products, prefs) {
  const adjustments = []
  if (prefs.budget && !prefs.soft) {
    const eligible = products.filter(p => evaluate(p, {...prefs,budget:0}).status === '추천')
    const price = Math.min(...eligible.map(p => p.price))
    if (Number.isFinite(price) && price > prefs.budget * 10000 && price <= 5000000) {
      const budget = Math.ceil(price / 10000)
      adjustments.push({label:'예산을 '+budget+'만원으로 조정', patch:{budget}})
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
  if (prefs.large && (prefs.screenMin ?? 15)>14) {
    adjustments.push({label:'화면 기준을 14형으로 조정',patch:{screenMin:14}})
  }
  for (const [key,label] of [['recent','출시 연도 제한 해제'],['storage','추가 저장 공간 조건 해제'],['windows','Windows 설치 조건 해제']]) {
    if (prefs[key]) adjustments.push({label,patch:{[key]:false}})
  }
  return adjustments.map(change => ({
    ...change, products:products.filter(p=>evaluate(p,{...prefs,...change.patch}).status==='추천')
  })).filter(change=>change.products.length).slice(0,3)
}
