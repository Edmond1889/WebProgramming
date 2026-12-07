import {candidateHighlights} from './guidance'

export default function DecisionGuide({entries,sort,setSort}) {
  const highlights=candidateHighlights(entries)
  if(!highlights.length) return null
  return <section className="decisionGuide" aria-label="후보별 선택 안내"><h3>무엇을 더 중요하게 보십니까?</h3><p>현재 조건을 충족한 {entries.length}종 기준 · 동률은 함께 표시합니다.</p>
    <div className="decisionAxes">{highlights.map(axis=><div key={axis.sort}><h4>{axis.label}</h4><strong>{axis.value}</strong><p title={axis.winners.map(p=>p.name).join(' / ')}>{axis.winners.slice(0,2).map(p=>p.name.replace(/\s(?:NT[0-9A-Z-]+|16Z[0-9A-Z-]+|BB[0-9A-Z-]+|82[0-9A-Z]+|V3607[0-9A-Z-]+|DC[0-9]+|AC[0-9]+)$/,'')).join(' / ')}{axis.winners.length>2?' 외 '+(axis.winners.length-2)+'종':''}</p>{axis.winners.length>1 && <small>공동 {axis.winners.length}종</small>}<button aria-pressed={sort===axis.sort} onClick={()=>setSort(axis.sort)}>{axis.sort==='price'?'가격 부담순 보기':axis.sort==='weight'?'휴대성순 보기':'메모리·보관 여유순 보기'}</button></div>)}</div>
    <p className="decisionMethod">제품 가격 · 본체 무게 · 메모리 → SSD 용량순으로 비교합니다. 처리 속도 순위는 아니며, 같은 값이면 낮은 가격순입니다.</p>
  </section>
}
