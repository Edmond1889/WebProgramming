import {won} from './data'

export default function Comparison({entries,remove}) {
  if (!entries.length) return <div className="empty"><h3>아직 비교할 제품이 없습니다.</h3><p>조건 검색에서 제품을 최대 3개까지 추가하십시오.</p></div>
  const rows = [
    ['가격',p=>won(p.price)],['운영체제',p=>p.os],['프로세서',p=>p.chip],
    ['메모리',p=>p.ram+'GB'],['저장 공간',p=>p.ssd],['그래픽',p=>p.graphics],
    ['화면',p=>p.screen+'형'],['해상도',p=>p.display.width+' × '+p.display.height],
    ['색역',p=>p.display.gamut],['본체 무게',p=>(p.maxWeight?'최대 ':'')+p.weight+'kg'],
    ['출시 연도',p=>p.year?p.year+'년':'미확인']
  ]
  return <div className="comparisonScroll" role="region" aria-label="제품 비교 표" tabIndex={0}>
    <table className="comparisonTable"><caption>선택한 구매 조건에 따른 제품 비교 · 가로로 이동하여 전체 후보를 확인할 수 있습니다.</caption>
    <thead><tr><th scope="col">비교 항목</th>{entries.map(({p,status})=><th scope="col" key={p.name}>
      <small>{status==='추천'?'필수 조건 충족':status}</small><h3>{p.name}</h3>
      <button onClick={()=>remove(p.name)} aria-label={p.name+' 비교에서 제외'}>비교에서 제외</button>
    </th>)}</tr></thead><tbody>
      {rows.map(([label,value])=>{
        const values=entries.map(({p})=>value(p))
        const different=new Set(values).size>1
        return <tr key={label} className={different?'different':''}><th scope="row">{label}</th>
          {values.map((text,i)=><td key={entries[i].p.name}>{text}</td>)}</tr>
      })}
      {entries[0].checks.map((check,index)=><tr key={check.label}><th scope="row">{check.label}</th>
        {entries.map(({p,checks})=>{
          const item=checks[index]
          return <td key={p.name}><b className={item.ok?'fit':'other'}>
            {item.ok===null?'미확인':item.ok?'충족':item.optional?'희망 금액 초과':'미충족'}</b><p>{item.reason}</p></td>
        })}</tr>)}
      <tr><th scope="row">근거 및 판매처</th>{entries.map(({p})=><td key={p.name}>
        <a href={p.url} target="_blank" rel="noreferrer">판매 구성 확인 ↗</a><br/>
        <a href={p.display.url} target="_blank" rel="noreferrer">화면 사양 출처 ↗</a>
        {Object.entries(p.updates).map(([key,update])=><p key={key}><a href={update.url} target="_blank" rel="noreferrer">승인된 {key==='price'?'가격':key==='color'?'색역':'해상도'} 근거 ↗</a></p>)}
      </td>)}</tr>
    </tbody></table>
  </div>
}
