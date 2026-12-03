import {useRef, useState} from 'react'
import {tasks} from './data'
import {interpret} from './intent.mjs'

export default function Intake({apply, filters}) {
  const [text, setText] = useState('')
  const [draft, setDraft] = useState(null)
  const [message, setMessage] = useState('')
  const reviewHeading = useRef(null)
  const sentenceInput = useRef(null)

  function focusInput() {
    requestAnimationFrame(() => sentenceInput.current?.focus())
  }

  function submit(event) {
    event.preventDefault()
    if (!text.trim()) return
    setDraft(interpret(text))
    setMessage('')
    requestAnimationFrame(() => {
      reviewHeading.current?.focus({preventScroll:true})
      reviewHeading.current?.scrollIntoView({block:'start'})
    })
  }

  function change(key, value) {
    setDraft(previous => ({
      ...previous,
      [key]:value,
      ...(key === 'budget' ? {budgetNeedsReview:false} : {})
    }))
  }

  const extras = draft ? [
    draft.light && '무게 '+(draft.weightLimit ?? 1.5)+'kg 이하',
    draft.large && '화면 '+(draft.screenMin ?? 15)+'형 이상',
    draft.windows && 'Windows 기본 설치',
    draft.storage && 'SSD 512GB 이상',
    draft.recent && '최근 출시 모델'
  ].filter(Boolean) : []

  return <section className="intake">
    <form onSubmit={submit}>
      <label htmlFor="wish">원하는 노트북을 한 문장으로 설명해 주십시오.</label>
      <div className="sentenceEntry">
        <textarea id="wish" ref={sentenceInput} rows={2} maxLength={500} value={text}
          placeholder="예: 웹 코딩용으로 가볍고, 200만원 이내면 좋겠습니다."
          onKeyDown={event => {
            if (event.key==='Enter' && (event.ctrlKey || event.metaKey)) submit(event)
          }}
          onChange={event => {
            setText(event.target.value)
            setDraft(null)
            setMessage('')
          }}/>
        <button className="primaryButton" disabled={!text.trim()}>조건 해석</button>
      </div>
    </form>
    <div className="inputExamples" aria-label="입력 예문">
      {[
        '게임은 안 하고 웹서핑과 PPT용, 최대 150만원',
        '웹 코딩용으로 가볍고 200만원 이내면 좋겠습니다.',
        '사진 편집용으로 최대 250만원'
      ].map(example => <button key={example} type="button" onClick={() => {
        setText(example)
        setDraft(null)
        setMessage('')
        focusInput()
      }}>{example}</button>)}
    </div>
    <p role="status">{message}</p>
    <small className="inputHelp">입력한 표현으로 조건을 찾습니다. 예산은 1~500만원이며 Ctrl+Enter로 해석할 수 있습니다.</small>

    {draft && <section className="conditionReview" aria-labelledby="reviewHeading">
      <div className="reviewHeader">
        <div><h2 id="reviewHeading" ref={reviewHeading} tabIndex={-1}>해석한 조건 확인</h2>
          <p>맞지 않는 항목을 수정한 뒤 추천에 적용하십시오.</p></div>
        <span className="draftLabel">적용 전</span>
      </div>
      <div className="reviewOverview">
        <div><span>사용 목적</span><strong>{tasks[draft.task]?.label ?? '선택 필요'}</strong></div>
        <div><span>{draft.soft ? '희망 예산' : '최대 예산'}</span>
          <strong>{draft.budgetNeedsReview ? '확인 필요' : draft.budget ? draft.budget+'만원' : '제한 없음'}</strong></div>
        <div><span>추가 조건</span><strong>{extras.length ? extras.length+'개 선택' : '지정 없음'}</strong></div>
      </div>
      {extras.length > 0 && <ul className="reviewTags">{extras.map(label => <li key={label}>{label}</li>)}</ul>}
      <label className="purposeField">주 사용 목적
        <select value={draft.task} onChange={event => change('task',event.target.value)}>
          <option value="unknown">직접 선택하십시오</option>
          {Object.entries(tasks).map(([id,task]) => <option key={id} value={id}>{task.label}</option>)}
        </select>
      </label>
      {draft.task === 'unknown' && <p className="reviewHint">문장만으로 주 용도를 확정하기 어렵습니다. 사용할 일을 선택하십시오.</p>}
      {filters(draft,change)}
      {draft.budgetNeedsReview && <div className="reviewRequired" role="alert">
        <p>예산을 하나로 확정할 수 없거나 500만원을 넘습니다. 금액을 직접 입력하거나 제한 없이 검색할지 선택하십시오.</p>
        <button onClick={() => setDraft({...draft,budget:0,soft:false,budgetNeedsReview:false})}>예산 제한 없이 검색</button>
      </div>}
      <div className="reviewActions">
        <p>추천 결과는 확인 후 갱신됩니다.</p>
        <button onClick={() => {setDraft(null);focusInput()}}>취소</button>
        <button className="primaryButton" disabled={draft.task==='unknown'||draft.budgetNeedsReview}
          onClick={() => {
            apply(draft)
            setDraft(null)
            setMessage('확인한 조건을 추천 결과에 적용했습니다.')
          }}>확인 후 추천받기</button>
      </div>
    </section>}
  </section>
}
