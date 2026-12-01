'use client'

import QuantityForm from './quantity-form'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'

type Product = { id: string; name: string; price: number }
type Catalog = { currency: 'KRW'; products: Product[] }
type Detail = { currency: 'KRW'; product: Product }
type Cart = {
  currency: 'KRW'
  items: (Product & { quantity: number; subtotal: number })[]
  totalQuantity: number
  totalAmount: number
}

const symbols: Record<string, string> = { notebook: '📓', pen: '🖊️', pouch: '👝', tumbler: '🥤' }
const won = (value: number) => value.toLocaleString('ko-KR') + '원'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: 'no-store', ...options })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.error ?? '요청에 실패했어요. 다시 시도해 주세요.')
  }
  return response.json()
}

export default function Shop({ id }: { id?: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [cartError, setCartError] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [cart, setCart] = useState<Cart | null>(null)
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<string[]>([])
  const pendingKeys = useRef(new Set<string>())
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    const load = id
      ? request<Detail>('/api/products/' + encodeURIComponent(id), options).then(data => setProduct(data.product))
      : request<Catalog>('/api/products', options).then(data => setProducts(data.products))
    load.catch(cause => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : '상품 조회에 실패했어요.')
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false)
    })
    request<Cart>('/api/cart', options).then(setCart).catch(() => {
      if (!controller.signal.aborted) setCartError('장바구니 조회에 실패했어요.')
    })
    return () => controller.abort()
  }, [id])

  function run(key: string, action: () => Promise<void>) {
    if (pendingKeys.current.has(key)) return
    pendingKeys.current.add(key)
    setPending([...pendingKeys.current])
    queue.current = queue.current.then(async () => {
      setError('')
      setNotice('')
      try { await action() }
      catch (cause) { setError(cause instanceof Error ? cause.message : '다시 시도해 주세요.') }
      finally {
        pendingKeys.current.delete(key)
        setPending([...pendingKeys.current])
      }
    })
  }

  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const field = event.currentTarget.elements.namedItem('productId') as HTMLInputElement
    const value = field.value.trim()
    if (!value || value === '.' || value === '..') {
      field.setCustomValidity('조회할 상품 ID를 입력해 주세요.')
      field.reportValidity()
      return
    }
    router.push('/products/' + encodeURIComponent(value))
  }

  function add(item: Product, count: number) {
    run('add:' + item.id, async () => {
      const updated = await request<Cart>('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: item.id, quantity: count }),
      })
      setCartError('')
      setCart(updated)
      setNotice(item.name + ' ' + count + '개를 담았어요.')
    })
  }

  function feedback(message: string) {
    setNotice('')
    setError(message)
  }

  function addForm(item: Product) {
    return <QuantityForm name={item.name + ' 담기'} busy={pending.includes('add:' + item.id) || (!cart && !cartError)}
      button={id ? '장바구니에 담기' : '담기'} onSave={count => add(item, count)} onError={feedback} />
  }

  function changeCart(key: string, path: string, message: string, quantity?: number) {
    run(key, async () => {
      const options = quantity === undefined ? { method: 'DELETE' } : {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quantity }),
      }
      setCart(await request<Cart>(path, options))
      setCartError('')
      setNotice(message)
    })
  }

  return <>
    {!id && <a className="cart-overview" href="#cart">
      <div>
        <span>장바구니 합계</span>
        <strong>{cart ? won(cart.totalAmount) : '—'}</strong>
      </div>
      <span className="cart-overview-action">장바구니 보기 <span aria-hidden="true">›</span></span>
    </a>}
    {error && <p role="alert">{error}</p>}
    {loading && <p role="status">상품을 불러오는 중이에요.</p>}
    <div className="shop">
      <section id="catalog" aria-label={id ? '상품 정보' : '상품 목록'}>
        {!id && <>
          <form onSubmit={lookup} className="lookup">
            <label htmlFor="product-id">상품 ID로 상세 조회</label>
            <div className="controls"><input id="product-id" name="productId" required placeholder="예: pen"
              onInput={event => event.currentTarget.setCustomValidity('')} /><button>조회</button></div>
          </form>
          <div className="catalog">
            {products.map(item => <article className="item" key={item.id}>
              <div className="product-symbol" aria-hidden="true">{symbols[item.id] ?? "📦"}</div>
              <small>{item.id}</small>
              <Link href={'/products/' + encodeURIComponent(item.id)} aria-label={item.name + ' 상세 보기'}>{item.name}</Link>
              <span>{won(item.price)}</span>
              {addForm(item)}
            </article>)}
          </div>
          {!loading && !error && !products.length && <p>등록된 상품이 없어요.</p>}
        </>}
        {product && <article className="detail"><div className="product-symbol" aria-hidden="true">{symbols[product.id] ?? "📦"}</div><small>상품 ID · {product.id}</small><h2>{product.name}</h2><p>개당 {won(product.price)}</p>{addForm(product)}</article>}
        <p role="status">{notice}</p>
      </section>
      <aside id="cart" aria-labelledby="cart-title">
        <div className="cart-heading">
          <h2 id="cart-title">장바구니</h2>
          {cart && cart.items.length > 0 && <button className="quiet-action" disabled={pending.includes('clear')} onClick={() => {
            if (window.confirm('장바구니의 모든 상품을 삭제할까요?')) changeCart('clear', '/api/cart', '장바구니를 비웠어요.')
          }}>전체 비우기</button>}
        </div>
        {cartError && <p role="alert">{cartError}</p>}
        {!cart && !cartError && <p>장바구니를 불러오는 중이에요.</p>}
        {cart && <>
          {cart.items.length === 0 && <p>아직 담은 상품이 없어요.</p>}
          <ul>{cart.items.map(item => <li key={item.id}>
            <div><strong>{item.name}</strong><small>{won(item.price)} × {item.quantity}개</small></div>
            <span>{won(item.subtotal)}</span>
            <QuantityForm name={item.name + ' 수량 변경'} saved={item.quantity}
              busy={pending.includes('quantity:' + item.id) || pending.includes('add:' + item.id)
                || pending.includes('remove:' + item.id) || pending.includes('clear')} button="수량 적용"
              onError={feedback} onSave={count => changeCart('quantity:' + item.id, '/api/cart/items/' + encodeURIComponent(item.id),
                item.name + ' 수량을 변경했어요.', count)} />
            <button className="quiet-action remove" disabled={pending.includes('remove:' + item.id)} aria-label={item.name + ' 삭제'} onClick={() =>
              changeCart('remove:' + item.id, '/api/cart/items/' + encodeURIComponent(item.id), item.name + ' 삭제를 완료했어요.')}>삭제</button>
          </li>)}</ul>
          <div className="total"><div><small>합계</small><span>총 {cart.totalQuantity}개</span></div><strong>{won(cart.totalAmount)}</strong></div>
        </>}
      </aside>
    </div>
  </>
}
