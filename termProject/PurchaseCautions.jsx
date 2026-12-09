import {purchaseCautions} from './guidance'

export default function PurchaseCautions({p,prefs,reviewApprovals,compact=false,summary=false,onDetails}) {
  const cautions=purchaseCautions(p,prefs,reviewApprovals)
  if(!cautions.length) return null
  const priority=['os','color','program','mac','storage','performance','weight','ram','calibration']
  const rank=id=>id.startsWith('experience-')?5:priority.indexOf(id)
  const displayed=summary?[...cautions].sort((a,b)=>rank(a.id)-rank(b.id)).slice(0,2):cautions
  return <section className={compact?'compactCautions':summary?'cautionSummary':'purchaseCautions'} aria-label={p.name+' 구매 전 확인'}>{!compact && <h4>구매 전 확인</h4>}
    <ul>{displayed.map(c=><li key={c.id}><b>{c.title}</b><p>{summary || compact?c.summary:c.text}</p>{!summary && !compact && <a href={c.url} target="_blank" rel="noreferrer">{c.id==='program'?'공식 요구 사양':c.id.startsWith('experience-')?'후기 원문':'관련 정보 확인'} ↗</a>}</li>)}</ul>
    {summary && <button className="allCautions" onClick={onDetails}>구매 전 확인 {cautions.length}개 모두 보기 →</button>}
  </section>
}
