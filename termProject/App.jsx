import Comparison from './Comparison'
import {alternatives} from './recommendations'
import Intake from './Intake'
import {useRef, useState} from 'react'
import {laptops, tasks, evaluate, won} from './data'
import './style.css'

const initial = {task:'web', budget:0, recent:false, light:false, large:false, soft:false, storage:false, windows:false}
const maxBudget = 500
const year = new Date().getFullYear()
const options = [
  ['windows','Windows 기본 설치','별도 설치 없이 사용'], ['storage','파일을 넉넉하게 보관','SSD 512GB 이상'], ['recent','최근 출시 모델', (year-2)+'~'+year+'년 출시'],
  ['light','매일 휴대할 제품','본체 무게 1.5kg 이하'],
  ['large','넓은 화면','화면 크기 15형 이상']
]

function Filters({prefs, change, reset, review=false}) {
  return <aside className={review?'reviewFilters':'purchaseFilters'}><div className="filterTitle"><h2>구매 조건</h2>{reset && <button onClick={reset}>초기화</button>}</div>
    <fieldset><legend>구매 예산</legend><label className="option"><input type="checkbox" checked={prefs.soft} onChange={e=>change('soft',e.target.checked)}/>희망 예산 (초과 후보도 허용)</label>
      <label className="money"><input aria-label="최대 예산 직접 입력 (만원)" type="number" min="1" max={maxBudget} step="1"
        placeholder="제한 없음" value={prefs.budget || ''} onChange={e=>change('budget',
          Math.min(maxBudget, Math.max(0, Math.floor(Number(e.target.value) || 0))))}/>만원</label>
      <input aria-label="최대 예산 슬라이더" type="range" min="1" max={maxBudget+1}
        value={prefs.budget || maxBudget+1} aria-valuetext={prefs.budget ? prefs.budget+'만원' : '제한 없음'}
        onChange={e=>change('budget',Number(e.target.value)===maxBudget+1 ? 0 : Number(e.target.value))}/>
      <div className="scale"><span>1만원</span><span>제한 없음</span></div>
    </fieldset>
    <fieldset><legend>필수 조건</legend>{options.map(([key,label,hint])=>
      <div key={key}><label className="option"><input type="checkbox" checked={prefs[key]} onChange={e=>change(key,e.target.checked)}/>
        <span>{label}<small>{key==='light'?'허용할 본체 무게를 선택합니다.':key==='large'?'최소 화면 크기를 선택합니다.':hint}</small></span></label>
        {key==='light' && prefs.light && <label>최대 무게 <select value={prefs.weightLimit??1.5} onChange={e=>change('weightLimit',Number(e.target.value))}>
          {[...new Set([1.3,1.5,1.8,2,prefs.weightLimit??1.5])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}kg</option>)}</select></label>}
        {key==='large' && prefs.large && <label>최소 화면 <select value={prefs.screenMin??15} onChange={e=>change('screenMin',Number(e.target.value))}>
          {[...new Set([14,15,16,prefs.screenMin??15])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}형</option>)}</select></label>}
      </div>)}</fieldset>  </aside>
}

function Product({entry, selected, toggle, prefs}) {
  const {p,checks,status}=entry
  const failed=checks.filter(c=>!c.optional && c.ok===false)
  const pending=checks.filter(c=>c.ok===null)
  const priceGap=prefs.budget*10000-p.price
  const modelCode=p.name.match(/(?:NT[0-9A-Z-]+|16Z[0-9A-Z-]+|BB[0-9A-Z-]+|82[0-9A-Z]+|V3607[0-9A-Z-]+|DC[0-9]+|AC[0-9]+)$/)?.[0]
  const title=modelCode?p.name.slice(0,-modelCode.length).trim():p.name
  const specifications=[
    ['운영체제',p.os],['프로세서',p.chip],['그래픽',p.graphics],
    ['해상도',p.display.width+' × '+p.display.height],['색역',p.display.gamut],['출시 연도',p.year?p.year+'년':'미확인']
  ]
  return <article className="productCard">
    <div className="productTitle"><div><small className={status==='추천'?'fit':'other'}>{status==='추천'?'필수 조건 충족':status}</small><h3>{title}</h3>{modelCode && <p className="modelCode">{modelCode}</p>}</div>
      <div className="priceBlock"><strong>{won(p.price)}</strong>{prefs.budget>0 && <span className={priceGap>=0?'fit':'other'}>{priceGap===0?'예산과 동일':priceGap>0?won(priceGap)+' 여유':won(-priceGap)+' 초과'}</span>}</div></div>
    <div className="keySpecs" aria-label="주요 사양">
      {[['메모리',p.ram+'GB'],['저장 공간',p.ssd],['화면',p.screen+'형'],['무게',(p.maxWeight?'최대 ':'')+p.weight+'kg']].map(([label,value])=>
        <div key={label}><span>{label}</span><b>{value}</b></div>)}
    </div>
    <div className="decisionSummary">
      <p><b>{failed.length?'확인할 조건 '+failed.length+'개':pending.length?'추가 확인이 필요합니다.':tasks[prefs.task].label+' 기준 충족'}</b>
        {failed.length>0 && <span>{failed.map(c=>c.label).join(' · ')}</span>}
        {pending.length>0 && <span>추가 확인 · {pending.map(c=>c.label).join(' · ')}</span>}</p>
      {p.os==='미포함' && <p className="purchaseNote">운영체제 별도 설치가 필요합니다. 설치 비용을 총예산에 함께 고려하십시오.</p>}
    </div>
    <div className="information"><section><h4>이 제품을 판단한 근거</h4><ul>{checks.map(c=>
      <li key={c.label}><div><b>{c.label}</b><span className={c.ok?'fit':'other'}>{c.ok===null?'미확인':c.ok?'충족':c.optional?'희망 금액 초과':'미충족'}</span></div><p>{c.reason}</p></li>)}</ul></section>
      <section><h4>상세 사양</h4><dl>{specifications.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl><a className="displaySource" href={p.display.url} target="_blank" rel="noreferrer">기준 화면 사양 ↗</a>{['resolution','color'].map(key=>p.updates[key] && <a key={key} className="displaySource" href={p.updates[key].url} target="_blank" rel="noreferrer">{key==='resolution'?'승인 해상도':'승인 색역'} · {p.updates[key].checked.slice(0,10)} ↗</a>)}</section></div>
    <div className="productFoot"><a href={p.url} target="_blank" rel="noreferrer">{p.source || '공식 판매 페이지'} ↗</a>{p.updates.price && <a href={p.updates.price.url} target="_blank" rel="noreferrer">승인 가격 · {p.updates.price.checked.slice(0,10)} ↗</a>}
    <button aria-pressed={selected} onClick={()=>toggle(p.name)}>{selected?'비교에서 제외':'＋ 비교에 추가'}</button></div>
  </article>
}

export default function App() {
  const [prefs,setPrefs]=useState(initial)
  const [query,setQuery]=useState('')
  const [saved,setSaved]=useState([])
  const [compare,setCompare]=useState(false)
  const [includeOthers,setIncludeOthers]=useState(false)
  const [notice,setNotice]=useState('')
  const [sort,setSort]=useState('price')
  const resultsHeading=useRef(null)
  function focusResults() {
    requestAnimationFrame(()=>{
      resultsHeading.current?.focus({preventScroll:true})
      resultsHeading.current?.scrollIntoView({block:'start'})
    })
  }
  function changeView(next) {
    setCompare(next)
    setNotice('')
    focusResults()
  }
  function reset() {setPrefs(initial);setQuery('');setIncludeOthers(false);setNotice('');setSort('price')}
  function toggle(name) {
    if(!saved.includes(name) && saved.length===3) {
      setNotice('최대 3개까지 비교할 수 있습니다. 다른 제품을 먼저 제외해 주십시오.')
      return
    }
    setNotice('')
    setSaved(saved.includes(name)?saved.filter(x=>x!==name):[...saved,name])
  }
  const entries=laptops.filter(p=>compare?saved.includes(p.name):p.name.toLowerCase().includes(query.trim().toLowerCase()))
    .map(p=>({p,...evaluate(p,prefs)})).sort((a,b)=>{
      if(sort==='weight') return a.p.weight-b.p.weight || a.p.price-b.p.price
      if(sort==='year') return (b.p.year??0)-(a.p.year??0) || a.p.price-b.p.price
      return a.p.price-b.p.price
    })
  const matches=entries.filter(e=>e.status==='추천')
  const others=entries.filter(e=>e.status!=='추천')
  const shown=includeOthers?[...matches,...others]:matches
  const suggestions=!compare && !matches.length ? alternatives(entries.map(e=>e.p),prefs) : []
  const active = [
    ...(prefs.budget ? [{label:(prefs.soft?'희망 ':'최대 ')+prefs.budget+'만원',key:'budget',value:0}] : []),
    ...options.filter(([key])=>prefs[key]).map(([key,label])=>({
      label:key==='light'?'무게 '+(prefs.weightLimit??1.5)+'kg 이하':key==='large'?'화면 '+(prefs.screenMin??15)+'형 이상':label,key,value:false
    }))
  ]
  return <><header><div className="bar"><b className="brand"><i aria-hidden="true"/>노트핏</b><nav>{['조건 검색','후보 비교'].map((label,i)=>
    <button key={label} aria-pressed={compare===Boolean(i)} onClick={()=>changeView(Boolean(i))}>
      {label}{i?' ('+saved.length+')':''}</button>)}</nav></div></header>
    <main><div className="heading"><div><h1>{compare?'구매 후보 비교':'내 작업에 맞는 노트북'}</h1>
    <p>{compare?'선택한 제품의 사양과 구매 조건을 같은 기준으로 비교합니다.':'사용 목적을 선택하면 실제 판매 모델 11종을 용도별 기준으로 비교합니다.'}</p></div>
    {!compare && <input className="search" type="search" aria-label="제품명 또는 모델명 검색" placeholder="제품명 또는 모델명 검색" value={query} onChange={e=>setQuery(e.target.value)}/>}</div>
    {!compare && <Intake apply={next=>{setPrefs(next);setQuery('');setIncludeOthers(false);focusResults()}} filters={(draft,change)=><Filters prefs={draft} change={change} review/>}/>}
    <div className="taskSelector" role="group" aria-label="사용 목적">
      {Object.entries(tasks).map(([id,task])=><button key={id} aria-pressed={prefs.task===id}
        onClick={()=>setPrefs({...prefs,task:id})}><span aria-hidden="true">{task.icon}</span>{task.label}</button>)}
    </div>
    <div className="criteria"><div><h2>{tasks[prefs.task].label} 선정 기준</h2><p>{tasks[prefs.task].summary}</p></div>
      <div className="criteriaTags"><b>메모리 {tasks[prefs.task].ram}GB 이상</b>
        {tasks[prefs.task].minStorage && <b>SSD {tasks[prefs.task].minStorage}GB 이상</b>}
        {prefs.task==='design' && <><b>FHD 이상</b><b>sRGB 또는 넓은 P3 색역</b></>}
        {tasks[prefs.task].graphics && <b>외장 그래픽</b>}
      </div>
    </div>
    <div className="layout"><Filters prefs={prefs} change={(key,value)=>setPrefs({...prefs,[key]:value})} reset={reset}/>
    <section className="results"><div className="toolbar"><h2 ref={resultsHeading} tabIndex={-1} aria-live="polite">{compare?'비교 제품':'조건에 맞는 노트북'} <em>{compare?entries.length:matches.length}개</em></h2>
    {compare && <button onClick={()=>changeView(false)}>검색 결과로 돌아가기</button>}
    {!compare && <label><input type="checkbox" checked={includeOthers} onChange={e=>setIncludeOthers(e.target.checked)}/>미충족·미확인 포함</label>}</div>
        {!compare && <div className="resultControls"><p className="order">조건 충족 {matches.length}개 · 추가 확인 {others.filter(e=>e.status==='추가 확인').length}개 · 조건 불일치 {others.filter(e=>e.status==='조건 불일치').length}개</p>
      <label>정렬 <select value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="price">낮은 가격순</option><option value="weight">가벼운 무게순</option><option value="year">최근 출시순 (연도 미확인 후순위)</option>
      </select></label></div>}
    <div className="activeConditions" aria-label="적용한 구매 조건">{active.map(item=>
      <button key={item.key} aria-label={item.label+' 해제'} onClick={()=>setPrefs({...prefs,[item.key]:item.value})}>{item.label} ×</button>)}</div>
    <div role="status">{notice}</div>
    {compare ? <Comparison entries={entries} remove={toggle}/> : <>
      {!matches.length && <section className="recovery"><h3>{entries.length?'모든 조건을 충족하는 제품이 없습니다.':'검색한 제품이 없습니다.'}</h3>
        <p>{entries.length?'용도 기준을 유지하면서 한 가지 구매 조건을 조정할 수 있습니다.':'모델명을 지우거나 다른 이름으로 검색하십시오.'}</p>
        {suggestions.map(s=><div className="suggestion" key={s.label}>
          <div><b>{s.label}</b><p>{s.products.map(p=>p.name).join(', ')} · {s.products.length}개 제품</p></div>
          <button onClick={()=>{setPrefs({...prefs,...s.patch});setNotice(s.label+' 조건을 적용했습니다.')}}>이 조건 적용</button>
        </div>)}
        {query && <button onClick={()=>setQuery('')}>모델명 검색 해제</button>}
      </section>}
      <div className="cards">{shown.map(e=><Product key={e.p.name} entry={e} selected={saved.includes(e.p.name)} toggle={toggle} prefs={prefs}/>)}</div>
    </>}
    </section></div>
    {saved.length>0 && !compare && <div className="compareTray"><span><b>{saved.length}개 제품 선택</b><small>{notice || '최대 3개까지 나란히 비교할 수 있습니다.'}</small></span><button onClick={()=>changeView(true)}>선택한 제품 비교 →</button><button onClick={()=>{setSaved([]);setNotice('')}}>선택 해제</button></div>}
    <footer>기준 화면 사양 확인일 2026.11.26 · 색역은 표현 가능한 색 범위이며 색 정확도를 측정한 값은 아닙니다. 기준 가격 확인일 2026.11.24 · 용도별 기준은 노트핏의 간이 판단 기준입니다. 실제 사용 환경과 판매 조건에 따라 달라질 수 있습니다.</footer></main></>
}
