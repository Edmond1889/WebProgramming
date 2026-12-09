import Comparison from './Comparison'
import {alternatives, explainRecommendation} from './recommendations'
import Intake from './Intake'
import Evidence from './Evidence'
import DecisionGuide from './DecisionGuide'
import PurchaseCautions from './PurchaseCautions'
import ReviewEvidence from './ReviewEvidence'
import ReviewManager from './ReviewManager'
import ScenarioGallery from './ScenarioGallery.jsx'
import {readSession,writeSession} from './journeys.js'
import {matchesProduct} from './product-search.js'
import {assessCandidates, compareRoom, memoryMargin, informationDates} from './guidance'
import {selectedProgram} from './criteria'
import {weightLimitLabel,screenLimitLabel,storageLimitLabel,budgetLimitLabel} from './purchase-conditions.js'
import {useEffect,useId, useRef, useState} from 'react'
import {laptops, tasks, evaluate, won, isPreferred, checkLabel} from './data'
import './style.css'
import './theme.css'
import './motion.css'

const initial = {task:'', program:'', budget:0, recent:false, light:false, large:false, soft:false, storage:false, windows:false, priorities:{}}
const maxBudget = 500
const year = new Date().getFullYear()
const options = [
  ['windows','Windows 기본 설치','별도 설치 없이 사용'], ['storage','파일을 넉넉하게 보관','SSD 512GB 이상'], ['recent','최근 출시 모델', (year-2)+'~'+year+'년 출시'],
  ['light','매일 휴대할 제품','본체 무게 1.5kg 이하'],
  ['large','화면 크기 조건','화면 크기와 상한·하한 선택']
]

function Filters({prefs, change, reset, review=false}) {
  return <aside className={review?'reviewFilters':'purchaseFilters'}><div className="filterTitle"><h2>구매 조건</h2>{reset && <button onClick={reset}>초기화</button>}</div>
    <p className="priorityHelp">필수는 반드시 충족해야 하며, 선호는 충족하지 않아도 후보에 포함합니다.</p>
    <fieldset><legend>구매 예산</legend><label className="priorityControl">예산 중요도<select aria-label="예산 중요도" value={prefs.soft?'preferred':'required'} onChange={e=>change('soft',e.target.value==='preferred')}><option value="required">필수 · 초과 제품 제외</option><option value="preferred">선호 · 초과해도 비교</option></select></label>
      <label>예산 경계 <select aria-label="예산 경계" value={prefs.budgetExclusive?'exclusive':'inclusive'} onChange={e=>change('budgetExclusive',e.target.value==='exclusive')}><option value="inclusive">이하 · 같은 금액 포함</option><option value="exclusive">미만 · 같은 금액 제외</option></select></label>
      <label className="money"><input aria-label="최대 예산 직접 입력 (만원)" type="number" min="1" max={maxBudget} step="1"
        placeholder="제한 없음" value={prefs.budget || ''} onChange={e=>change('budget',
          Math.min(maxBudget, Math.max(0, Math.floor(Number(e.target.value) || 0))))}/>만원</label>
      <input aria-label="최대 예산 슬라이더" type="range" min="1" max={maxBudget+1}
        value={prefs.budget || maxBudget+1} aria-valuetext={prefs.budget ? prefs.budget+'만원' : '제한 없음'}
        onChange={e=>change('budget',Number(e.target.value)===maxBudget+1 ? 0 : Number(e.target.value))}/>
      <div className="scale"><span>1만원</span><span>제한 없음</span></div>
    </fieldset>
    <fieldset><legend>필요한 조건과 중요도</legend>{options.map(([key,label,hint])=>
      <div className="conditionOption" key={key}><label className="option"><input type="checkbox" checked={prefs[key]} onChange={e=>change(key,e.target.checked)}/>
        <span>{label}<small>{key==='light'?'허용할 본체 무게를 선택합니다.':key==='large'?'상한 또는 하한과 경계를 선택합니다.':key==='storage'?storageLimitLabel(prefs):hint}</small></span></label>
        {prefs[key] && <label className="priorityControl">중요도<select aria-label={label+' 중요도'} value={isPreferred(prefs,key)?'preferred':'required'} onChange={e=>change('priorities',{...prefs.priorities,[key]:e.target.value})}><option value="required">필수</option><option value="preferred">선호</option></select></label>}
        {key==='storage' && prefs.task==='design' && <small className="purposeRequirement">편집 기본 512GB는 필수입니다. 그 이상의 추가 용량은 선호로 둘 수 있습니다.</small>}
        {key==='storage' && prefs.storage && <label>최소 저장 공간 <select aria-label="최소 저장 공간" value={prefs.storageMin??512} onChange={e=>change('storageMin',Number(e.target.value))}>
          {[...new Set([128,256,512,1000,2000,prefs.storageMin??512])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}GB 이상</option>)}</select></label>}
        {key==='light' && prefs.light && <label>최대 무게 <select value={prefs.weightLimit??1.5} onChange={e=>change('weightLimit',Number(e.target.value))}>
          {[...new Set([1.3,1.5,1.8,2,prefs.weightLimit??1.5])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}kg</option>)}</select></label>}
        {key==='light' && prefs.light && <label>무게 경계 <select aria-label="무게 경계" value={prefs.weightExclusive?'exclusive':'inclusive'} onChange={e=>change('weightExclusive',e.target.value==='exclusive')}><option value="inclusive">이하 · 같은 무게 포함</option><option value="exclusive">미만 · 같은 무게 제외</option></select></label>}
        {key==='large' && prefs.large && <>
          <label>화면 조건 방향 <select aria-label="화면 조건 방향" value={prefs.screenMax!=null?'max':'min'} onChange={e=>{
            const limit=prefs.screenMax??prefs.screenMin??15
            change('conditionPatch',{screenMax:e.target.value==='max'?limit:null,screenMin:limit})
          }}><option value="min">최소 크기</option><option value="max">최대 크기</option></select></label>
          <label>화면 크기 <select aria-label="화면 크기" value={prefs.screenMax??prefs.screenMin??15} onChange={e=>change(prefs.screenMax!=null?'screenMax':'screenMin',Number(e.target.value))}>
            {[...new Set([13,14,15,16,prefs.screenMax??prefs.screenMin??15])].sort((a,b)=>a-b).map(n=><option key={n} value={n}>{n}형</option>)}</select></label>
          <label>화면 경계 <select aria-label="화면 경계" value={prefs.screenExclusive?'exclusive':'inclusive'} onChange={e=>change('screenExclusive',e.target.value==='exclusive')}><option value="inclusive">{prefs.screenMax!=null?'이하':'이상'} · 같은 크기 포함</option><option value="exclusive">{prefs.screenMax!=null?'미만':'초과'} · 같은 크기 제외</option></select></label>
        </>}
      </div>)}</fieldset>  </aside>
}

function Product({entry, selected, toggle, prefs,reviewApprovals}) {
  const [imageFailed,setImageFailed]=useState(false)
  const detailDialog=useRef(null)
  const detailTitle=useId()
  const openDetails=()=>detailDialog.current?.showModal()
  function keepDialogFocus(event) {
    if(event.key!=='Tab') return
    const dialog=event.currentTarget
    const controls=[...dialog.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length>0)
    const first=controls[0]
    const last=controls.at(-1)
    const active=dialog.ownerDocument.activeElement
    if((event.shiftKey && active===first) || (!event.shiftKey && active===last)) {
      event.preventDefault()
      const target=event.shiftKey?last:first
      target?.focus()
    }
  }
  const {p,checks,status,preference}=entry
  const failed=checks.filter(c=>!c.optional && c.ok===false)
  const pending=checks.filter(c=>!c.optional && c.ok===null)
  const preferredGaps=checks.filter(c=>c.optional && c.ok!==true)
  const priceGap=prefs.budget*10000-p.price
  const modelCode=p.model || p.name.match(/(?:NT[0-9A-Z-]+|16Z[0-9A-Z-]+|BB[0-9A-Z-]+|82[0-9A-Z]+|V3607[0-9A-Z-]+|DC[0-9]+|AC[0-9]+)$/)?.[0]
  const title=modelCode?p.name.replace(modelCode,'').replace(/\s{2,}/g,' ').trim():p.name
  const brand=p.name.startsWith('삼성')?'SAMSUNG':p.name.startsWith('LG')?'LG gram':/MacBook/.test(p.name)?'Apple':/ASUS/.test(p.name)?'ASUS':/레노버|Lenovo/.test(p.name)?'Lenovo':/Alienware/.test(p.name)?'Alienware':/Dell/.test(p.name)?'Dell':/^HP/.test(p.name)?'HP':/^MSI/.test(p.name)?'MSI':/에이서/.test(p.name)?'Acer':'베이직스'
  const specifications=[
    ['메모리',p.ram+'GB'],['저장 공간',p.ssd],['화면 크기',p.screen+'형'],['본체 무게',(p.maxWeight?'최대 ':'')+p.weight+'kg'],
    ['운영체제',p.os],['프로세서',p.chip],['그래픽',p.graphics],
    ['해상도',p.display.width+' × '+p.display.height],['색역',p.display.gamut],['출시 연도',p.year?p.year+'년':'미확인']
  ]
  return <article className="productCard">
    <div className="productOverview"><figure className="productPhoto"><span className="photoBrand">{brand}</span><div className="photoFrame">{p.image && !imageFailed ? <img src={import.meta.env.BASE_URL+p.image.src} alt={p.name+' 제품 사진'} width="640" height="480" loading="lazy" decoding="async" onError={()=>setImageFailed(true)}/> : <p className="photoUnavailable">제품 사진을 불러오지 못했습니다.</p>}</div>{p.image && <figcaption><a href={p.image.source} target="_blank" rel="noreferrer">사진 출처 · {p.image.credit} ↗</a>{p.image.note && <small>{p.image.note}</small>}</figcaption>}</figure><div className="productMain">
    <div className="productTitle"><div><small className={status==='추천'?'fit':'other'}>{status==='추천'?'필수 조건 충족':status}</small><h3>{title}</h3>{modelCode && <p className="modelCode">{modelCode}</p>}</div>
      <div className="priceBlock"><strong>{won(p.price)}</strong>{prefs.budget>0 && <span className={priceGap>=0?'fit':'other'}>{priceGap===0?'예산과 동일':priceGap>0?won(priceGap)+' 여유':won(-priceGap)+' 초과'}</span>}</div></div>
    {entry.advantages.length>0 && <ul className="fitBadges" aria-label="현재 후보 안의 강점">{entry.advantages.map(label=><li key={label}>{label}</li>)}</ul>}
    <div className="easyReason"><h4>{status==='추천'?'이런 작업에 맞는 후보입니다.':!prefs.task?'주 용도를 선택하여 적합성을 확인하십시오.':'선택 전에 확인하십시오.'}</h4><p>{explainRecommendation(p,prefs,entry)}</p><small>{memoryMargin(p,prefs)} · 처리 속도는 별도 확인</small><ReviewEvidence p={p} prefs={prefs} approvals={reviewApprovals}/></div>
    <div className="keySpecs" aria-label="주요 사양">
      {[['메모리',p.ram+'GB'],['저장 공간',p.ssd],['화면',p.screen+'형'],['무게',(p.maxWeight?'최대 ':'')+p.weight+'kg']].map(([label,value])=>
        <div key={label}><span>{label}</span><b>{value}</b></div>)}
    </div>
    <div className="decisionSummary">
      {preference.total>0 && <div className="preferenceSummary"><b>선호 조건 {preference.total}개 중 {preference.met}개 충족</b>{preferredGaps.length>0 && <span>{preferredGaps.map(c=>c.label+' '+(c.ok===null?'미확인':'미충족')).join(' · ')} — 후보에서 제외하지 않습니다.</span>}</div>}
      {(failed.length>0 || pending.length>0) && <p><b>{failed.length?'확인할 조건 '+failed.length+'개':'추가 확인이 필요합니다.'}</b>
        {failed.length>0 && <span>{failed.map(c=>c.label).join(' · ')}</span>}
        {pending.length>0 && <span>추가 확인 · {pending.map(c=>c.label).join(' · ')}</span>}</p>}
    </div>
    </div></div><PurchaseCautions p={p} prefs={prefs} reviewApprovals={reviewApprovals} summary onDetails={openDetails}/>
    <dialog ref={detailDialog} className="productDetails" aria-labelledby={detailTitle} onKeyDown={keepDialogFocus}><div className="detailHeader"><div><small>판단 근거 · 상세 사양</small><h2 id={detailTitle}>{p.name}</h2></div><button type="button" autoFocus onClick={()=>detailDialog.current?.close()}>닫기</button></div><div className="detailBody"><PurchaseCautions p={p} prefs={prefs} reviewApprovals={reviewApprovals}/><ReviewEvidence p={p} prefs={prefs} approvals={reviewApprovals} full/><div className="information"><section><h4>이 제품을 판단한 근거</h4>{!prefs.task && <p>주 용도를 선택하면 구매 조건과 사용 적합성을 확인할 수 있습니다. 현재는 제품명 검색 결과입니다.</p>}<ul>{checks.map(c=>
      <li key={c.label}><div><b><small className="checkPriority">{c.kind==='purpose'?'용도 기준':c.kind==='program'?'프로그램 일부':c.optional?'선호':'필수'}</small>{c.label}</b><span className={c.ok?'fit':'other'}>{checkLabel(c)}</span></div><p>{c.reason}</p></li>)}</ul></section>
      <section><h4>상세 사양</h4><dl>{specifications.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl><a className="displaySource" href={p.display.url} target="_blank" rel="noreferrer">기준 화면 사양 ↗</a>{['resolution','color'].map(key=>p.updates[key] && <a key={key} className="displaySource" href={p.updates[key].url} target="_blank" rel="noreferrer">{key==='resolution'?'승인 해상도':'승인 색역'} · {p.updates[key].checked.slice(0,10)} ↗</a>)}</section></div><p className="detailSource"><a href={p.url} target="_blank" rel="noreferrer">판매 구성 확인 ↗</a> · 가격 {informationDates(p).price} · 화면 {informationDates(p).screen}</p></div></dialog>
    <div className="productFoot"><div><a href={p.url} target="_blank" rel="noreferrer">{p.source || '공식 판매 페이지'} ↗</a><small>가격 확인 {informationDates(p).price} · 화면 확인 {informationDates(p).screen}</small></div>{p.updates.price && <a href={p.updates.price.url} target="_blank" rel="noreferrer">승인 가격 · {p.updates.price.checked.slice(0,10)} ↗</a>}
    <div className="productActions"><button className="detailsButton" onClick={openDetails}>판단 근거·상세 사양</button><button aria-pressed={selected} onClick={()=>toggle(p.name)}>{selected?'비교에서 제외':'＋ 비교에 추가'}</button></div></div>
  </article>
}

export default function App() {
  const [reviewApprovals,setReviewApprovals]=useState({version:1,events:[]})
  const [reviewOpen,setReviewOpen]=useState(false)
  const reviewTrigger=useRef(null)
  useEffect(()=>{
    const controller=new AbortController()
    void fetch(`${import.meta.env.BASE_URL}api/reviews/approved`,{signal:controller.signal,cache:'no-store'}).then(async response=>{
      if(!response.ok)return
      const value=await response.json()
      if(value?.approvals?.version===1 && Array.isArray(value.approvals.events))setReviewApprovals(value.approvals)
    }).catch(()=>{})
    return()=>controller.abort()
  },[])
  const [session]=useState(()=>readSession(laptops))
  const [prefs,setPrefs]=useState(session?.prefs ?? initial)
  const [query,setQuery]=useState(session?.query ?? '')
  const [saved,setSaved]=useState(session?.saved ?? [])
  const [compare,setCompare]=useState(session?.compare ?? false)
  const [includeOthers,setIncludeOthers]=useState(session?.includeOthers ?? false)
  const [notice,setNotice]=useState('')
  const [sort,setSort]=useState(session?.sort ?? 'preference')
  const [page,setPage]=useState({key:'',limit:6})
  useEffect(()=>writeSession({prefs,query,saved,compare,includeOthers,sort}),[prefs,query,saved,compare,includeOthers,sort])
  const resultsHeading=useRef(null)
  const purposeHeading=useRef(null)
  function focusResults() {
    requestAnimationFrame(()=>{
      const target=resultsHeading.current || purposeHeading.current
      target?.focus({preventScroll:true})
      target?.scrollIntoView({block:'start'})
    })
  }
  function changeView(next) {
    setCompare(next)
    setNotice('')
    focusResults()
  }
  function reset() {setPrefs(initial);setSaved([]);setCompare(false);setQuery('');setIncludeOthers(false);setNotice('');setSort('preference');focusResults()}
  function startJourney(journey){setPrefs({...initial,...journey.prefs});setQuery('');setCompare(false);setIncludeOthers(false);setSort('preference');setNotice('예시 조건을 적용했습니다. 예산과 중요도를 자유롭게 수정하십시오.');focusResults()}
  function toggle(name) {
    if(!saved.includes(name) && saved.length===3) {
      setNotice('최대 3개까지 비교할 수 있습니다. 다른 제품을 먼저 제외해 주십시오.')
      return
    }
    setNotice('')
    setSaved(saved.includes(name)?saved.filter(x=>x!==name):[...saved,name])
  }
  const catalogOnly=!prefs.task && !compare && Boolean(query.trim())
  const entries=assessCandidates((prefs.task || compare || catalogOnly ? laptops : []).filter(p=>compare?saved.includes(p.name):matchesProduct(p,query))
    .map(p=>({p,...evaluate(p,prefs)}))).sort((a,b)=>{
      if(sort==='preference') return b.preference.met-a.preference.met || a.p.price-b.p.price
      if(sort==='weight') return a.p.weight-b.p.weight || a.p.price-b.p.price
      if(sort==='room') return compareRoom(a,b)
      if(sort==='year') return (b.p.year??0)-(a.p.year??0) || a.p.price-b.p.price
      return a.p.price-b.p.price
    })
  const matches=entries.filter(e=>e.status==='추천')
  const others=entries.filter(e=>e.status!=='추천')
  const shown=catalogOnly?entries:includeOthers?[...matches,...others]:matches
  const paginationKey=JSON.stringify({prefs,query,sort,includeOthers})
  const visibleCount=page.key===paginationKey?page.limit:6
  const suggestions=prefs.task && !compare && !matches.length ? alternatives(entries.map(e=>e.p),prefs) : []
  const active = [
    ...(selectedProgram(prefs) ? [{label:'프로그램 · '+selectedProgram(prefs).label,key:'program',value:''}] : []),
    ...(prefs.budget ? [{label:(prefs.soft?'선호':'필수')+' · '+(prefs.soft?'희망 ':'최대 ')+budgetLimitLabel(prefs),key:'budget',value:0}] : []),
    ...options.filter(([key])=>prefs[key]).map(([key,label])=>({
      label:(isPreferred(prefs,key)?'선호':'필수')+' · '+(key==='light'?'무게 '+weightLimitLabel(prefs):key==='large'?'화면 '+screenLimitLabel(prefs):key==='storage'?storageLimitLabel(prefs):label),key,value:false
    }))
  ]
  return <>{reviewOpen && <ReviewManager onApproved={setReviewApprovals} onClose={()=>{setReviewOpen(false);requestAnimationFrame(()=>reviewTrigger.current?.focus())}}/>}<header><div className="utility"><span>NOTE FIT · 노트북 구매 가이드</span><span>문장으로 찾고, 조건으로 비교하십시오.</span></div><div className="bar"><a className="brand" href="#" onClick={e=>{e.preventDefault();setCompare(false);window.scrollTo({top:0,behavior:'smooth'})}}><i aria-hidden="true"/>노트핏<span>NOTE FIT</span></a><form className="headerSearch" role="search" onSubmit={event=>{event.preventDefault();changeView(false)}}><input className="search" type="search" aria-label="제품명 또는 모델명 검색" placeholder="어떤 노트북을 찾고 계십니까? 제품명 · 모델명 검색" value={query} onChange={e=>{setQuery(e.target.value);setCompare(false)}}/><button type="submit" aria-label="검색 결과 보기">검색</button></form><nav aria-label="주요 메뉴">{['조건 검색','후보 비교'].map((label,i)=>
    <button key={label} aria-pressed={compare===Boolean(i)} onClick={()=>changeView(Boolean(i))}>
      {label}{i?' ('+saved.length+')':''}</button>)}<button ref={reviewTrigger} onClick={()=>setReviewOpen(true)}>후기 검토</button></nav></div></header>
    <main><div className="breadcrumb">홈 <span>/</span> 노트북 <span>/</span> {compare?'후보 비교':'맞춤 구매 가이드'}</div><div className={'heading '+(compare?'comparisonHeading':'guideHero')}><div><span className="eyebrow">{compare?'SIDE BY SIDE':'FIND YOUR NEXT NOTEBOOK'}</span><h1>{compare?'구매 후보 비교':<>복잡한 사양 대신,<br/>하고 싶은 일부터.</>}</h1>
    <p>{compare?'선택한 제품의 사양과 구매 조건을 같은 기준으로 비교합니다.':<>사용 목적과 예산에 맞는 노트북을 찾아보십시오.<br/>추천하는 이유까지 알기 쉽게 안내합니다.</>}</p><div className="heroFacts"><span>실제 모델 {laptops.length}종</span><span>용도별 판단 기준</span><span>최대 3개 비교</span></div></div>
    {!compare && <div className="heroGuide"><span className="guideCaption">나에게 맞는 선택의 순서</span><ol><li><b>01</b><div><strong>원하는 작업을 알려주십시오.</strong><span>문장 입력 또는 용도 선택</span></div></li><li><b>02</b><div><strong>꼭 필요한 조건을 확인하십시오.</strong><span>예산 · 휴대성 · 화면 · 운영체제</span></div></li><li><b>03</b><div><strong>이유를 살펴보고 비교하십시오.</strong><span>제품별 판단 근거와 상세 사양</span></div></li></ol></div>}</div>
    {!prefs.task && !compare && !catalogOnly && <ScenarioGallery start={startJourney}/>}
    {!compare && <><div className="sectionIntro"><div><span className="eyebrow">STEP 01 · 사용 목적</span><h2 id="purposeHeading" ref={purposeHeading} tabIndex={-1}>어떤 작업에 사용하십니까?</h2></div><p>{prefs.task?'다른 작업을 선택하면 같은 조건으로 다시 비교합니다.':'직접 조건을 설정하려면 주 용도를 선택하십시오.'}</p></div><div className="taskSelector" role="group" aria-label="사용 목적">
      {Object.entries(tasks).map(([id,task])=><button key={id} aria-pressed={prefs.task===id}
        onClick={()=>setPrefs({...prefs,task:id,program:prefs.task===id?prefs.program:''})}><span aria-hidden="true">{task.icon}</span>{task.label}</button>)}
    </div>
    {!prefs.task && !compare && <section className="startPrompt"><b>하고 싶은 일을 선택하면 구매 조건을 설정할 수 있습니다.</b><p>용도 선택 → 필수·선호 조건 확인 → 이유를 읽고 비교 순서로 진행합니다.</p></section>}
    {prefs.task && !compare && <Intake key={prefs.task} program={selectedProgram(prefs)} apply={next=>{setPrefs({...next,program:next.task===prefs.task?prefs.program:''});setQuery('');setIncludeOthers(false);focusResults()}} filters={(draft,change)=><Filters prefs={draft} change={change} review/>}/>}
    {prefs.task && <Evidence prefs={prefs} change={program=>{setPrefs({...prefs,program});setNotice(program?'프로그램의 메모리와 OS 종류를 대조했습니다. 전체 실행 조건은 구매 전에 추가 확인하십시오.':'프로그램 조건을 해제했습니다. 용도와 구매 조건을 기준으로 비교합니다.')}}/>}</>}
    {(prefs.task || compare || catalogOnly) && <div className={'layout'+(compare || catalogOnly?' comparisonLayout':'')}>{!compare && prefs.task && <Filters prefs={prefs} change={(key,value)=>setPrefs({...prefs,...(key==='conditionPatch'?value:{[key]:value})})} reset={reset}/>}
    <section className="results"><div className="toolbar"><h2 ref={resultsHeading} tabIndex={-1} aria-live="polite">{compare?'비교 제품':catalogOnly?'제품명 검색 결과':'조건에 맞는 노트북'} <em>{compare || catalogOnly?entries.length:matches.length}개</em></h2>
    {compare && <button onClick={()=>changeView(false)}>검색 결과로 돌아가기</button>}
    {!compare && prefs.task && <label><input type="checkbox" checked={includeOthers} onChange={e=>setIncludeOthers(e.target.checked)}/>미충족·미확인 포함</label>}</div>
        {!compare && <div className="resultControls"><p className="order">{catalogOnly?'등록된 20종에서 제품명·모델명으로 검색한 결과입니다.':<>조건 충족 {matches.length}개 · 추가 확인 {others.filter(e=>e.status==='추가 확인').length}개 · 조건 불일치 {others.filter(e=>e.status==='조건 불일치').length}개</>}</p>
      <label>정렬 <select value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="preference">선호 충족순 · 같으면 낮은 가격순</option><option value="price">낮은 가격순</option><option value="weight">가벼운 무게순</option><option value="room">메모리·보관 여유순</option><option value="year">최근 출시순 (연도 미확인 후순위)</option>
      </select></label></div>}
    {!compare && <p className="resultExplanation">{catalogOnly?'아직 사용 적합성을 판단하지 않았습니다. 위에서 주 용도를 선택하면 해당 제품을 같은 구매 조건으로 점검할 수 있습니다.':<>{includeOthers?'미충족·미확인 후보도 함께 표시합니다. 각 제품의 확인할 조건을 살펴보십시오.':'용도 기준과 필수 조건을 충족한 후보를 표시합니다.'} 선호 조건은 충족 개수를 표시하며, 미충족·미확인만으로 제외하지 않습니다.</>}</p>}
    {!compare && query.trim() && <div className="searchSummary"><p>“{query.trim()}” 검색 일치 {entries.length}종{prefs.task?` · 현재 조건 충족 ${matches.length}종`:''}</p>{prefs.task && !matches.length && others.length>0 && !includeOthers && <button onClick={()=>setIncludeOthers(true)}>검색된 미충족·미확인 제품 보기</button>}<button onClick={()=>setQuery('')}>모델명 검색 해제</button></div>}
    <div className="activeConditions" aria-label="적용한 구매 조건">{active.map(item=>
      <button key={item.key} aria-label={item.label+' 해제'} onClick={()=>setPrefs({...prefs,[item.key]:item.value})}>{item.label} ×</button>)}</div>
    <div role="status">{notice}</div>
    {!compare && <DecisionGuide entries={matches} sort={sort} setSort={setSort}/>}
    {!compare && matches.length===1 && <p className="singleCandidate">현재 조건을 충족한 후보가 1종이므로 상대적인 우열을 표시하지 않습니다.</p>}
    {!compare && <p className="catalogFreshness">실시간 가격이 아닙니다. 카드의 확인일과 원문에서 동일한 RAM·SSD·운영체제 판매 구성 및 최종 결제 금액을 확인하십시오.</p>}
    {compare ? <Comparison entries={entries} prefs={prefs} reviewApprovals={reviewApprovals} remove={toggle}/> : <>
      {(catalogOnly?!entries.length:!matches.length) && <section className="recovery"><h3>{entries.length?'모든 조건을 충족하는 제품이 없습니다.':'검색한 제품이 없습니다.'}</h3>
        <p>{entries.length?'용도 기준을 유지하면서 한 가지 구매 조건을 조정할 수 있습니다.':'모델명을 지우거나 다른 이름으로 검색하십시오.'}</p>
        {suggestions.map(s=><div className="suggestion" key={s.label}>
          <div><b>{s.label}</b><p>{s.products.map(p=>p.name).join(', ')} · {s.products.length}개 제품</p></div>
          <button onClick={()=>{setPrefs({...prefs,...s.patch});setNotice(s.label+' 조건을 적용했습니다.')}}>이 조건 적용</button>
        </div>)}
      </section>}
      <div className="cards">{shown.slice(0,visibleCount).map(e=><Product key={e.p.name} entry={e} selected={saved.includes(e.p.name)} toggle={toggle} prefs={prefs} reviewApprovals={reviewApprovals}/>)}</div>
      {shown.length>visibleCount && <div className="loadMore"><p>{shown.length}개 중 {visibleCount}개를 표시합니다.</p><button onClick={()=>setPage({key:paginationKey,limit:visibleCount+6})}>노트북 더 보기 <span>+{Math.min(6,shown.length-visibleCount)}</span></button></div>}
    </>}
    {saved.length>0 && !compare && <div className="compareTray"><div className="compareSelection"><b>{saved.length}개 제품 선택</b><div className="selectedPreviews">{saved.map(name=>{const p=laptops.find(item=>item.name===name);return <span key={name} title={name}><img src={import.meta.env.BASE_URL+p.image.src} alt=""/><button aria-label={name+' 선택 해제'} onClick={()=>toggle(name)}>×</button></span>})}</div><small>{notice || '새로고침해도 조건과 비교 후보가 유지됩니다.'}</small></div><button onClick={()=>changeView(true)}>선택한 제품 비교 →</button><button onClick={()=>{setSaved([]);setNotice('')}}>선택 해제</button></div>}
    </section></div>}
    <footer><div className="footerBrand"><b>노트핏 <span>NOTE FIT</span></b><p>나에게 필요한 사양을 이해하는 구매 가이드</p></div><p>가격·화면 사양의 확인일은 제품별로 표시합니다. 실시간 가격·재고를 보장하지 않습니다.<br/>색역은 표현 가능한 색 범위이며 실제 색 정확도와는 다릅니다. 용도별 간이 기준과 실제 프로그램의 실행 조건을 함께 확인하십시오.</p></footer></main></>
}
