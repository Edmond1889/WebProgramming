import {tasks, won} from './data.js'
import {selectedProgram} from './criteria.js'
import {approvedExperiences} from './reviews.js'

export const storageGB = p => parseFloat(p.ssd)*(p.ssd.endsWith('TB')?1000:1)
export const compareRoom = (a,b) => b.p.ram-a.p.ram || storageGB(b.p)-storageGB(a.p) || a.p.price-b.p.price

export function assessCandidates(entries) {
  const eligible = entries.filter(e=>e.status==='추천')
  const count = eligible.length
  const minPrice = Math.min(...eligible.map(e=>e.p.price))
  const minWeight = Math.min(...eligible.map(e=>e.p.weight))
  const mostRoom = [...eligible].sort(compareRoom)[0]?.p
  return entries.map(entry=>{
    const {p} = entry
    const advantages = []
    if (entry.status==='추천' && count>1) {
      if (p.price===minPrice && eligible.some(e=>e.p.price>minPrice)) advantages.push('가격 부담이 가장 적음')
      if (p.weight===minWeight && eligible.some(e=>e.p.weight>minWeight)) advantages.push('본체가 가장 가벼움')
      if (p.ram===mostRoom.ram && storageGB(p)===storageGB(mostRoom) && eligible.some(e=>e.p.ram<p.ram || (e.p.ram===p.ram && storageGB(e.p)<storageGB(p)))) advantages.push('메모리·보관 여유 우선')
    }
    return {...entry,advantages,candidateCount:count}
  })
}

export function candidateHighlights(entries) {
  const eligible = entries.filter(e=>e.status==='추천')
  if (eligible.length<2) return []
  const axes = [
    {sort:'price',label:'가격 부담을 줄이려면',compare:(a,b)=>a.p.price-b.p.price,equal:(a,b)=>a.p.price===b.p.price,value:p=>won(p.price)},
    {sort:'weight',label:'자주 가지고 다닌다면',compare:(a,b)=>a.p.weight-b.p.weight,equal:(a,b)=>a.p.weight===b.p.weight,value:p=>(p.maxWeight?'최대 ':'')+p.weight+'kg'},
    {sort:'room',label:'메모리·보관 여유를 원한다면',compare:compareRoom,equal:(a,b)=>a.p.ram===b.p.ram && storageGB(a.p)===storageGB(b.p),value:p=>'메모리 '+p.ram+'GB · SSD '+p.ssd}
  ]
  return axes.map(axis=>{
    const first=[...eligible].sort(axis.compare)[0]
    return {...axis,winners:eligible.filter(e=>axis.equal(e,first)).map(e=>e.p),value:axis.value(first.p)}
  })
}

export function purchaseCautions(p, prefs, reviewApprovals) {
  const cautions = []
  const add=(id,title,text,url=p.url)=>cautions.push({id,title,text,url})
  if(p.os==='미포함') add('os','설치·추가 비용','운영체제 설치와 라이선스 준비가 필요합니다. 제품 가격에 추가 비용이 포함되어 있지 않습니다.')
  if(p.os==='macOS') add('mac','프로그램 호환 확인','학교·직장에서 사용할 프로그램과 주변기기의 macOS 지원 여부를 확인하십시오. Windows 전용 프로그램의 실행을 보장하지 않습니다.')
  if(storageGB(p)<=256) add('storage','파일 보관 여유','SSD '+p.ssd+' 구성입니다. 운영체제와 앱 설치 후 실제 빈 공간, 파일 보관량, 저장 장치 증설 가능 여부를 확인하십시오.')
  if(tasks[prefs.task] && p.ram===tasks[prefs.task].ram) add('ram','메모리 기준과 동일','용도별 메모리 기준과 같은 '+p.ram+'GB입니다. 작업량이 늘어날 경우의 여유와 메모리 증설 가능 여부는 별도 확인이 필요합니다.')
  if(prefs.task==='design') {
    if(['unknown','volume'].includes(p.display.type)) add('color','화면 색역 확인','이 판매 구성의 색역 커버리지를 확정하지 못했습니다. 판매처에 해당 패널의 색역과 옵션을 확인하십시오.',p.updates.color?.url || p.display.url)
    else if(p.display.type==='limited') add('color','편집용 색 범위 제한','등록된 패널은 편집용 색역 기준에 미달합니다. 실제 편집 작업에 사용할 화면을 확인하십시오.',p.updates.color?.url || p.display.url)
    else add('calibration','색 정확도는 미측정','색역 지원을 확인했지만 실제 색 정확도·밝기·균일도를 측정한 것은 아닙니다.',p.updates.color?.url || p.display.url)
  }
  if(p.maxWeight || prefs.light) add('weight','휴대 무게 범위','표시값은 '+(p.maxWeight?'최대 ':'')+'본체 무게입니다. 충전기와 주변기기를 포함한 휴대 무게·배터리 지속 시간은 확인하지 못했습니다.')
  const program=selectedProgram(prefs)
  if(program) add('program','프로그램 조건 일부 확인',program.unresolved.join(' · '),program.url)
  else if(prefs.task==='gaming') add('performance','게임 성능 추가 확인','외장 그래픽 유무만으로 게임별 프레임을 보장할 수 없습니다. 목표 게임·해상도·옵션과 노트북 GPU 전력·냉각 조건을 확인하십시오.')
  else if(prefs.task==='web' || prefs.task==='design') add('performance','실제 작업 속도 미확인','CPU·GPU의 실제 처리 속도와 냉각 성능은 측정하지 않았습니다. 사용할 프로그램과 프로젝트 규모의 요구 조건을 확인하십시오.')
  for(const review of approvedExperiences(p,prefs,reviewApprovals))if(review.caution)add('experience-'+review.id,'실사용 참고 · '+review.source.site,review.caution+' 개인 경험이며 사용 환경은 원문과 상세 화면에서 확인하십시오.',review.source.url)
  const summaries = {
    os:'운영체제 설치·라이선스 비용을 별도로 확인하십시오.',
    mac:'사용할 프로그램과 주변기기의 macOS 지원 여부를 확인하십시오.',
    storage:'SSD '+p.ssd+' · 앱 설치 후 빈 공간과 증설 가능 여부를 확인하십시오.',
    ram:'용도 기준과 같은 '+p.ram+'GB · 작업량이 늘 경우의 여유를 확인하십시오.',
    color:p.display.type==='limited'?'편집용 색역 기준에 미달합니다.':'이 판매 구성의 색역 커버리지가 미확인입니다.',
    calibration:'색역 지원과 별개로 실제 색 정확도는 측정하지 않았습니다.',
    weight:'본체 기준입니다. 충전기 포함 무게·배터리는 미확인입니다.',
    program:'메모리·OS 종류 외 CPU·GPU·OS 세부 조건은 추가 확인이 필요합니다.',
    performance:prefs.task==='gaming'?'목표 게임·옵션에서의 프레임은 별도 확인이 필요합니다.':'CPU·GPU의 실제 작업 속도는 측정하지 않았습니다.'
  }
  return cautions.map(c=>({...c,summary:summaries[c.id]||c.text}))
}

export function memoryMargin(p,prefs) {
  const baseline=tasks[prefs.task]?.ram
  if (!baseline) return '용도 선택 필요'
  const difference=p.ram-baseline
  return difference>0?'용도 기준보다 '+difference+'GB 많음':difference<0?'용도 기준보다 '+(-difference)+'GB 부족':'용도 기준과 동일'
}

export function informationDates(p) {
  const resolution=p.updates.resolution?.checked.slice(0,10) || p.verified?.resolution || '2026-11-26'
  const color=p.updates.color?.checked.slice(0,10) || p.verified?.color || '2026-11-26'
  return {price:p.updates.price?.checked.slice(0,10) || p.verified?.price || '2026-11-24',resolution,color,
    screen:resolution===color?resolution:'해상도 '+resolution+' / 색역 '+color}
}
