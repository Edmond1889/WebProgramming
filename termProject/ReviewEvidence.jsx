import {approvedExperiences} from './reviews.js'

export default function ReviewEvidence({p,prefs,approvals,full=false}){
  const items=approvedExperiences(p,prefs,approvals)
  if(!items.length)return null
  return <section className="reviewEvidence" aria-label={p.name+' 승인한 실사용 참고'}><h4>승인한 실사용 참고</h4><p className="experienceDisclaimer">개별 작성자의 경험입니다. 추천 순위나 필수 사양을 바꾸는 근거로 사용하지 않습니다.</p>{items.map(item=><article key={item.id}>
    {item.reason && <p>{item.reason}</p>}
    <a href={item.source.url} target="_blank" rel="noreferrer">{item.source.site} · 원문 확인 ↗</a><small>확인 {item.source.checked} · 승인 {item.approvedAt.slice(0,10)}</small>
    <p className="experienceContext">사용 환경: {item.environment.workload} · {item.environment.duration}</p>
    {full && <><dl>{Object.entries(item.environment).map(([key,value])=><div key={key}><dt>{{workload:'작업',software:'프로그램',power:'전원',display:'화면',duration:'기간'}[key]}</dt><dd>{value}</dd></div>)}</dl><p>{item.reviewedConfiguration}</p><p>{item.source.disclosure}</p><ul>{item.limitations.map(text=><li key={text}>{text}</li>)}</ul></>}
  </article>)}</section>
}
