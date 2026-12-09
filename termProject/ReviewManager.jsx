import {useEffect,useRef,useState} from 'react'

const labels={pending:'검토 대기',approved:'승인',rejected:'반려',revoked:'승인 철회',stale:'변경됨 · 재검토 필요'}
function ReviewItem({candidate:c,events,decide,saving}){
  const lastApproved=c.status==='stale'?null:events.findLast(event=>event.action==='approved')
  const [reason,setReason]=useState(lastApproved?.reason??c.proposed.reason)
  const [caution,setCaution]=useState(lastApproved?.caution??c.proposed.caution)
  const [note,setNote]=useState('')
  const [checks,setChecks]=useState({})
  const blocked=c.match==='different-config'
  const confirmed=['source','configuration','environment','limitations'].every(k=>checks[k])
  const submit=action=>decide(c,{action,reason,caution,note,confirmations:checks,signature:c.signature,expectedEventId:c.latestEventId})
  return <article className="reviewCandidate"><div className="reviewCandidateHeading"><div><small>{labels[c.status]}</small><h3>{c.product}</h3></div><span>{blocked?'다른 구성 · 반영 차단':c.match==='same-config'?'기재 구성 일치':'모델 일치 · 일부 구성 미확인'}</span></div>
    <a href={c.source.url} target="_blank" rel="noreferrer">{c.source.title} · 원문 열기 ↗</a>
    <p className="reviewMeta">{c.source.site} · {c.source.kind}<br/>게시 {c.source.published||'정확한 날짜 미확인'} · 확인 {c.source.checked} · {c.source.access}</p>
    <p>{c.source.disclosure}</p><p><b>후기 제품:</b> {c.reviewedConfiguration}</p><p className={blocked?'reviewBlocked':'reviewMatch'}>{c.matchNote}</p>
    <dl className="reviewEnvironment">{Object.entries(c.environment).map(([key,value])=><div key={key}><dt>{{workload:'작업',software:'프로그램',power:'전원',display:'화면',duration:'기간'}[key]}</dt><dd>{value}</dd></div>)}</dl>
    <blockquote>{c.excerpt}</blockquote><p>{c.summary}</p><ul className="reviewLimitations">{c.limitations.map(item=><li key={item}>{item}</li>)}</ul>
    <div className="reviewEdits"><label>추천 이유에 추가할 참고 설명<textarea maxLength={400} rows={3} value={reason} disabled={saving||blocked} onChange={e=>setReason(e.target.value)}/></label><label>구매 전 주의사항<textarea maxLength={400} rows={3} value={caution} disabled={saving||blocked} onChange={e=>setCaution(e.target.value)}/></label></div>
    {!blocked && <fieldset disabled={saving} className="reviewConfirmations"><legend>승인 전 확인</legend>{[['source','원문을 열어 요약·출처와 공개 이용 범위를 확인했습니다.'],['configuration','등록 모델과 후기 구성의 일치 범위 및 미확인 항목을 확인했습니다.'],['environment','사용 환경과 기간을 확인하고 일반 성능 보장으로 해석하지 않았습니다.'],['limitations','구매 인증·협찬 미확인 및 개별 경험의 한계를 확인했습니다.']].map(([key,text])=><label key={key}><input type="checkbox" checked={Boolean(checks[key])} onChange={e=>setChecks({...checks,[key]:e.target.checked})}/>{text}</label>)}</fieldset>}
    <label className="reviewNote">검토 이유 (3자 이상)<textarea rows={2} maxLength={400} value={note} disabled={saving} onChange={e=>setNote(e.target.value)} placeholder="반영할 범위 또는 반려·철회 이유를 남겨 주십시오."/></label>
    <div className="reviewDecisionActions"><button className="primaryButton" disabled={saving||blocked||!confirmed||note.trim().length<3||(!reason.trim()&&!caution.trim())} onClick={()=>submit('approved')}>검토한 내용 승인</button><button disabled={saving||note.trim().length<3} onClick={()=>submit('rejected')}>반려</button>{c.status==='approved' && <button disabled={saving||note.trim().length<3} onClick={()=>submit('revoked')}>승인 철회</button>}</div>
    {blocked && <p className="reviewBlocked">다른 CPU·패널 구성의 경험은 승인할 수 없습니다. 원문 참고 또는 반려만 가능합니다.</p>}
    {events.length>0 && <section className="reviewHistory"><h4>누적 검토 이력 {events.length}건</h4><ol>{events.map(event=><li key={event.id}><b>{labels[event.before]} → {labels[event.action]}</b><time>{new Date(event.decidedAt).toLocaleString('ko-KR')}</time><p>{event.note}</p>{event.reason && <p>추천 참고: {event.reason}</p>}{event.caution && <p>주의사항: {event.caution}</p>}<a href={event.snapshot.source.url} target="_blank" rel="noreferrer">당시 출처 ↗</a></li>)}</ol></section>}
  </article>
}

export default function ReviewManager({onClose,onApproved}){
  const dialog=useRef(null)
  const [data,setData]=useState(null)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [saving,setSaving]=useState(false)
  async function reload(){
    const response=await fetch(`${import.meta.env.BASE_URL}api/reviews`,{cache:'no-store'})
    const value=await response.json().catch(()=>null)
    if(!response.ok || !Array.isArray(value?.candidates))throw new Error(value?.error||'후기 검토 서버에 연결하지 못했습니다. npm run dev 또는 npm start로 실행하십시오.')
    setData(value)
  }
  useEffect(()=>{dialog.current?.showModal();let active=true;void fetch(`${import.meta.env.BASE_URL}api/reviews`,{cache:'no-store'}).then(async response=>{
    const value=await response.json().catch(()=>null)
    if(!response.ok || !Array.isArray(value?.candidates))throw new Error(value?.error||'후기 검토 서버에 연결하지 못했습니다. npm run dev 또는 npm start로 실행하십시오.')
    if(active)setData(value)
  }).catch(error=>{if(active)setError(error.message)});return()=>{active=false}},[])
  async function decide(candidate,input){
    setSaving(true);setError('');setMessage('')
    try{
      const response=await fetch(`${import.meta.env.BASE_URL}api/reviews/${candidate.id}/decision`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})
      const value=await response.json()
      if(!response.ok)throw new Error(value.error||'검토 결과를 저장하지 못했습니다.')
      onApproved(value.approvals)
      setMessage('검토 결과와 누적 이력을 저장했습니다. 승인된 설명만 현재 용도의 추천에 반영됩니다.')
      await reload()
    }catch(error){setError(error.message)}finally{setSaving(false)}
  }
  return <dialog ref={dialog} className="reviewManager" aria-labelledby="reviewManagerTitle" onCancel={e=>{if(saving)e.preventDefault()}} onClose={onClose} onKeyDown={e=>{
    if(e.key!=='Tab')return
    const controls=[...e.currentTarget.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled])')].filter(el=>el.getClientRects().length)
    const first=controls[0],last=controls.at(-1)
    if((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first)?.focus()}
  }}><div className="reviewManagerHeader"><div><h2 id="reviewManagerTitle">실사용 후기 검토</h2><p>공개 후기 후보를 확인하고 반영할 설명을 직접 승인하십시오.</p></div><button disabled={saving} onClick={()=>dialog.current.close()}>닫기</button></div>
    <div className="reviewManagerBody"><p className="reviewManagerIntro">승인 전에는 추천에 사용하지 않습니다. 가격·사양·추천 순위는 후기 승인으로 바뀌지 않으며, 같은 용도의 설명과 주의사항만 보완합니다. 본문 전체와 작성자 개인정보는 보관하지 않습니다.</p>
    {error && <p role="alert" className="reviewBlocked">{error}</p>}{message && <p role="status">{message}</p>}
    {!data && !error && <p>검토 후보를 불러오고 있습니다.</p>}
    {data && <><p className="reviewCounts">대표 모델 {new Set(data.candidates.map(c=>c.product)).size}종 · 후기 {data.candidates.length}건 · 현재 승인 {data.candidates.filter(c=>c.status==='approved').length}건</p>{data.candidates.map(candidate=><ReviewItem key={candidate.id+candidate.latestEventId} candidate={candidate} events={data.approvals.events.filter(e=>e.candidateId===candidate.id)} decide={decide} saving={saving}/>)}</>}
    </div></dialog>
}
