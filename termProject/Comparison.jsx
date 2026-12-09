import {won, checkLabel} from './data'
import {memoryMargin, informationDates} from './guidance'
import PurchaseCautions from './PurchaseCautions'
import {selectedProgram} from './criteria'
import {useState} from 'react'
import ReviewEvidence from './ReviewEvidence'
import {approvedExperiences} from './reviews.js'

export default function Comparison({entries,remove,prefs,reviewApprovals}) {
  const [differencesOnly,setDifferencesOnly]=useState(false)
  const showOnlyDifferences=differencesOnly && entries.length>1
  if (!entries.length) return <div className="empty"><h3>아직 비교할 제품이 없습니다.</h3><p>조건 검색에서 제품을 최대 3개까지 추가하십시오.</p></div>
  const program=selectedProgram(prefs)
  const rows = [
    ['가격',p=>won(p.price)],['본체 무게',p=>(p.maxWeight?'최대 ':'')+p.weight+'kg'],['메모리',p=>p.ram+'GB'],['저장 공간',p=>p.ssd],
    ['운영체제',p=>p.os],['프로세서',p=>p.chip],['그래픽',p=>p.graphics],
    ['화면',p=>p.screen+'형'],['해상도',p=>p.display.width+' × '+p.display.height],
    ['색역',p=>p.display.gamut],
    ['출시 연도',p=>p.year?p.year+'년':'미확인']
  ]
  return <><div className="comparisonTools"><div><span className="eyebrow">YOUR SHORTLIST</span><h2>선택한 후보 {entries.length}종을 같은 기준으로</h2><p>현재 조건에서의 차이와 구매 전 확인 사항을 함께 살펴보십시오.</p></div><label><input type="checkbox" disabled={entries.length<2} checked={showOnlyDifferences} onChange={e=>setDifferencesOnly(e.target.checked)}/> 다른 사양만 보기</label></div><div className="comparisonScroll" role="region" aria-label="제품 비교 표" tabIndex={0}>
    <table className="comparisonTable" style={{'--product-count':entries.length}}><caption>선택한 구매 조건에 따른 제품 비교 · 가로로 이동하여 전체 후보를 확인할 수 있습니다.</caption>
    <thead><tr><th scope="col">비교 항목</th>{entries.map(({p,status})=><th scope="col" key={p.name}>
      <img className="comparisonPhoto" src={import.meta.env.BASE_URL+p.image.src} alt={p.name+' 제품 사진'} width="160" height="100"/><small>{status==='추천'?'필수 조건 충족':status}</small><h3>{p.name}</h3>
      <button onClick={()=>remove(p.name)} aria-label={p.name+' 비교에서 제외'}>비교에서 제외</button>
    </th>)}</tr></thead><tbody>
      {rows.map(([label,value])=>{
        const values=entries.map(({p})=>value(p))
        const different=new Set(values).size>1
        if(showOnlyDifferences && !different)return null
        return <tr key={label} className={different?'different':''}><th scope="row">{label}</th>
          {values.map((text,i)=><td key={entries[i].p.name}>{text}</td>)}</tr>
      })}
      <tr><th scope="row">선호 조건</th>{entries.map(({p,preference})=><td key={p.name}>{preference.total?preference.total+'개 중 '+preference.met+'개 충족':'선택 없음'}{preference.unknown>0 && <p>{preference.unknown}개 미확인</p>}</td>)}</tr>
      <tr><th scope="row">현재 후보 안의 강점</th>{entries.map(({p,advantages,candidateCount})=><td key={p.name}>{advantages.join(' · ') || (candidateCount<2?'상대 비교 대상 부족':'다른 후보와 가격·무게·용량을 함께 비교하십시오.')}<p>비교 중 기본 조건 충족 {candidateCount}종 기준</p></td>)}</tr>
      <tr><th scope="row">메모리 여유</th>{entries.map(({p})=><td key={p.name}>{memoryMargin(p,prefs)}<p>CPU·GPU 성능 순위가 아닙니다.</p></td>)}</tr>
      <tr><th scope="row">구매 전 확인</th>{entries.map(({p})=><td key={p.name}><PurchaseCautions p={p} prefs={prefs} reviewApprovals={reviewApprovals} compact/></td>)}</tr>
      {entries.some(({p})=>approvedExperiences(p,prefs,reviewApprovals).length>0) && <tr><th scope="row">실사용 참고</th>{entries.map(({p})=><td key={p.name}>{approvedExperiences(p,prefs,reviewApprovals).length?<ReviewEvidence p={p} prefs={prefs} approvals={reviewApprovals}/>: '이 용도에 승인된 후기 없음'}</td>)}</tr>}
      <tr><th scope="row">정보 확인일</th>{entries.map(({p})=><td key={p.name}>가격 {informationDates(p).price}<p>화면 {informationDates(p).screen}</p><p>실시간 판매가가 아닙니다.</p></td>)}</tr>
      {entries[0].checks.map((check,index)=>showOnlyDifferences && new Set(entries.map(e=>e.checks[index].ok)).size<2?null:<tr key={check.label}><th scope="row">{check.label}<small>{check.kind==='purpose'?'용도 기준':check.kind==='program'?'프로그램 일부':check.optional?'선호':'필수'}</small></th>
        {entries.map(({p,checks})=>{
          const item=checks[index]
          return <td key={p.name}><b className={item.ok?'fit':'other'}>
            {checkLabel(item)}</b><p>{item.reason}</p></td>
        })}</tr>)}
      <tr><th scope="row">근거 및 판매처</th>{entries.map(({p})=><td key={p.name}>
        <a href={p.url} target="_blank" rel="noreferrer">판매 구성 확인 ↗</a><br/>
        <a href={p.display.url} target="_blank" rel="noreferrer">화면 사양 출처 ↗</a>
        {program && <p><a href={program.url} target="_blank" rel="noreferrer">{program.label} 공식 요구 사양 ↗</a></p>}
        {Object.entries(p.updates).map(([key,update])=><p key={key}><a href={update.url} target="_blank" rel="noreferrer">승인된 {key==='price'?'가격':key==='color'?'색역':'해상도'} 근거 ↗</a></p>)}
      </td>)}</tr>
    </tbody></table>
  </div></>
}
