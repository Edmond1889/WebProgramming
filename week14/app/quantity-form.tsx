'use client'

import { useId, useState } from 'react'

type Props = {
  name: string
  saved?: number
  busy: boolean
  button: string
  onSave: (quantity: number) => void
  onError: (message: string) => void
}

export default function QuantityForm({ name, saved, busy, button, onSave, onError }: Props) {
  const input = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const value = draft ?? String(saved ?? 1)
  const count = Number(value)
  const valid = Number.isInteger(count) && count >= 1 && count <= 99

  function adjust(delta: number) {
    const next = count + delta
    if (!valid || next < 1 || next > 99) return
    onError('')
    if (saved !== undefined) {
      setDraft(null)
      onSave(next)
    } else setDraft(String(next))
  }

  return <form className="add-form" aria-label={name} onSubmit={event => {
    event.preventDefault()
    if (!valid) return
    onSave(count)
    if (saved !== undefined) setDraft(null)
  }}>
    <div className="quantity-heading">
      <label htmlFor={input}>{saved === undefined ? '담을 수량' : '장바구니 수량'}</label>
      {saved === undefined && (
        <button type="button" className="quantity-reset" disabled={busy || value === '1'}
          onClick={() => { setDraft(null); onError('') }}>초기화</button>
      )}
    </div>
    <div className="stepper" aria-busy={busy}>
      <button type="button" data-boundary={!valid || count <= 1} aria-label="1개 줄이기" disabled={busy || !valid || count <= 1} onClick={() => adjust(-1)}>−</button>
      <input id={input} type="number" min="1" max="99" step="1" required disabled={busy} value={value}
        onChange={e => { setDraft(e.target.value); onError('') }}
        onInvalid={() => onError('상품 ID와 1~99 사이의 정수 수량을 입력하세요.')} />
      <button type="button" data-boundary={!valid || count >= 99} aria-label="1개 늘리기" disabled={busy || !valid || count >= 99} onClick={() => adjust(1)}>+</button>
    </div>
    <button className="add" disabled={busy || saved === count}>{button}</button>
  </form>
}
