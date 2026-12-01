import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'

let dir, server, base
before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'week14-test-'))
  server = fork(new URL('./server.mjs', import.meta.url), [], { cwd: dir, env: { ...process.env, NODE_ENV: 'production' } })
  const [port] = await once(server, 'message', { signal: AbortSignal.timeout(30000) })
  base = 'http://127.0.0.1:' + port
})
after(async () => {
  if (server && server.exitCode === null && server.signalCode === null) {
    const stopped = once(server, 'exit')
    server.kill()
    await stopped
  }
  if (dir) await rm(dir, { recursive: true, force: true, maxRetries: 3 })
})

const pen = { id: 'pen', name: '검정 젤펜', price: 1500 }
const note = { id: 'notebook', name: '무지 노트', price: 3500 }
const empty = { currency: 'KRW', items: [], totalQuantity: 0, totalAmount: 0 }
const invalid = '상품 ID와 1~99 사이의 정수 수량을 입력하세요.'
const missing = '상품을 찾을 수 없습니다.'
const limit = '한 상품은 최대 99개까지 담을 수 있습니다.'
const get = (path, cookie = '') => fetch(base + path, { headers: { cookie } })
const post = (body, cookie = '') => fetch(base + '/api/cart', {
  method: 'POST', headers: { 'Content-Type': 'application/json', cookie },
  body: typeof body === 'string' ? body : JSON.stringify(body),
})
async function json(response, status) {
  assert.equal(response.status, status)
  assert.match(response.headers.get('content-type'), /application\/json/)
  return response.json()
}

test('상품 목록과 개별 상품의 응답 구조', async () => {
  const catalog = await json(await get('/api/products'), 200)
  const expected = [note, pen, { id: 'pouch', name: '캔버스 필통', price: 8000 }, { id: 'tumbler', name: '스텐 텀블러', price: 18000 }]
  assert.equal(catalog.currency, 'KRW')
  assert.deepEqual(new Set(catalog.products.map(p => p.id)), new Set(expected.map(p => p.id)))
  for (const product of expected) {
    assert.deepEqual(catalog.products.find(p => p.id === product.id), product)
    assert.deepEqual(await json(await get('/api/products/' + product.id), 200), { currency: 'KRW', product })
  }
})

test('빈 장바구니, 쿠키 발급, 수량 누적, 품목별 소계와 합계', async () => {
  assert.deepEqual(await json(await get('/api/cart'), 200), empty)
  const first = await post({ productId: 'pen', quantity: 2 })
  const header = first.headers.get('set-cookie')
  assert.match(header, /week14-cart=[0-9a-f-]{36}/)
  for (const attribute of ['HttpOnly', 'Path=/api/cart', 'Max-Age=2592000', 'SameSite=lax']) {
    assert.ok(header.toLowerCase().includes(attribute.toLowerCase()))
  }
  const cookie = header.split(';')[0]
  assert.deepEqual(await json(first, 200), { currency: 'KRW', items: [{ ...pen, quantity: 2, subtotal: 3000 }], totalQuantity: 2, totalAmount: 3000 })
  await json(await post({ productId: 'pen', quantity: 1 }, cookie), 200)
  const cart = await json(await post({ productId: 'notebook', quantity: 1 }, cookie), 200)
  assert.equal(cart.totalQuantity, 4)
  assert.equal(cart.totalAmount, 8000)
  assert.deepEqual(cart.items.find(i => i.id === 'pen'), { ...pen, quantity: 3, subtotal: 4500 })
  assert.deepEqual(cart.items.find(i => i.id === 'notebook'), { ...note, quantity: 1, subtotal: 3500 })
  assert.deepEqual(await json(await get('/api/cart', cookie), 200), cart)
  assert.deepEqual(await json(await get('/api/cart'), 200), empty)
  assert.ok((await stat(join(dir, 'data/shop.sqlite'))).isFile())
})

test('400 입력 오류, 404 없는 상품, 409 누적 한도와 실패 후 상태 보존', async () => {
  for (const body of ['{', {}, { quantity: 1 }, { productId: 'pen' }, ...[0, 100, 1.5, '2'].map(quantity => ({ productId: 'pen', quantity }))]) {
    assert.deepEqual(await json(await post(body), 400), { error: invalid })
  }
  assert.deepEqual(await json(await get('/api/products/missing'), 404), { error: missing })
  assert.deepEqual(await json(await post({ productId: 'missing', quantity: 1 }), 404), { error: missing })
  const full = await post({ productId: 'pen', quantity: 99 })
  const cookie = full.headers.get('set-cookie').split(';')[0]
  const before = await json(full, 200)
  assert.deepEqual(await json(await post({ productId: 'pen', quantity: 1 }, cookie), 409), { error: limit })
  assert.deepEqual(await json(await get('/api/cart', cookie), 200), before)
})

test('수량 변경·삭제의 성공/오류 응답과 쿠키별 장바구니 분리', async () => {
  const first = await post({ productId: 'pen', quantity: 2 })
  const cookie = first.headers.get('set-cookie').split(';')[0]
  const path = '/api/cart/items/pen'
  const patch = (quantity, session = cookie) => fetch(base + path, {
    method: 'PATCH', headers: { cookie: session, 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  })
  const remove = (url, session = cookie) => fetch(base + url, { method: 'DELETE', headers: { cookie: session } })
  const initial = await json(first, 200)
  for (const quantity of [0, 100, 1.5, '2', null]) {
    assert.equal(typeof (await json(await patch(quantity), 400)).error, 'string')
  }
  assert.equal(typeof (await json(await patch(1, ''), 404)).error, 'string')
  assert.deepEqual(await json(await get('/api/cart', cookie), 200), initial)
  const updated = { ...empty, items: [{ ...pen, quantity: 3, subtotal: 4500 }], totalQuantity: 3, totalAmount: 4500 }
  assert.deepEqual(await json(await patch(3), 200), updated)
  assert.deepEqual(await json(await remove('/api/cart/items/missing'), 200), updated)
  assert.deepEqual(await json(await remove('/api/cart', ''), 200), empty)
  assert.deepEqual(await json(await get('/api/cart', cookie), 200), updated)
  assert.deepEqual(await json(await remove(path), 200), empty)
  assert.equal(typeof (await json(await patch(1), 404)).error, 'string')
  await json(await post({ productId: 'notebook', quantity: 1 }, cookie), 200)
  assert.deepEqual(await json(await remove('/api/cart'), 200), empty)
  assert.deepEqual(await json(await get('/api/cart', cookie), 200), empty)
})

test('Chrome에서 목록 → 상세 → 담기 → 합계 및 오류 표시', async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(base)
    await page.getByRole('heading', { name: '전체 상품' }).waitFor()
    await page.getByText('아직 담은 상품이 없어요.').waitFor()
    await page.locator('aside').getByText('0원', { exact: true }).waitFor()
    await page.getByRole('link', { name: /검정 젤펜/ }).click()
    await page.getByText('개당 1,500원').waitFor()
    const qty = page.getByLabel('담을 수량')
    const add = page.getByRole('button', { name: '장바구니에 담기' })
    for (const value of ['0', '1.5', '100']) {
      await qty.fill(value)
      await add.click()
      await page.getByRole('alert').filter({ hasText: invalid }).waitFor()
    }
    await qty.fill('2')
    await add.click()
    const cart = page.locator('aside')
    await cart.getByText('1,500원 × 2개').waitFor()
    await cart.locator('.total').getByText('3,000원').waitFor()
    await qty.fill('99')
    await add.click()
    await page.getByRole('alert').filter({ hasText: limit }).waitFor()
    await cart.getByText('총 2개').waitFor()
    await page.getByRole('link', { name: '전체 상품으로' }).click()
    await page.getByLabel('상품 ID로 상세 조회').fill('notebook')
    await page.getByRole('button', { name: '조회', exact: true }).click()
    await add.click()
    await cart.getByText('총 3개').waitFor()
    await page.reload()
    await cart.getByText('총 3개').waitFor()
    await cart.locator('.total').getByText('6,500원').waitFor()
    for (const amount of ['3,000원', '3,500원']) await cart.locator('li').getByText(amount, { exact: true }).waitFor()
    await page.goto(base + '/products')
    const penForm = page.getByRole('form', { name: '검정 젤펜 담기' })
    await penForm.getByLabel('담을 수량').fill('999')
    await penForm.getByRole('button', { name: '초기화' }).click()
    assert.equal(await penForm.getByLabel('담을 수량').inputValue(), '1')
    await penForm.getByLabel('담을 수량').fill('2')
    await penForm.getByRole('button', { name: '담기', exact: true }).click()
    await cart.getByText('총 5개').waitFor()
    await page.getByRole('form', { name: '무지 노트 담기' }).getByRole('button', { name: '담기', exact: true }).click()
    await cart.getByText('총 6개').waitFor()
    await cart.locator('.total').getByText('13,000원').waitFor()
    await page.locator('.cart-overview').getByText('13,000원', { exact: true }).waitFor()
    assert.equal(new URL(page.url()).pathname, '/products')
    await penForm.getByRole('button', { name: '1개 늘리기' }).click()
    assert.equal(await penForm.getByLabel('담을 수량').inputValue(), '3')
    const row = cart.getByRole('form', { name: '검정 젤펜 수량 변경' })
    const savedQuantity = await row.getByLabel('장바구니 수량').inputValue()
    await row.getByLabel('장바구니 수량').fill('999')
    await row.getByRole('button', { name: '초기화' }).click()
    assert.equal(await row.getByLabel('장바구니 수량').inputValue(), savedQuantity)
    for (const width of [390, 1100]) {
      await page.setViewportSize({ width, height: 850 })
      assert.equal(await page.getByRole('navigation', { name: '빠른 이동' }).isVisible(), width === 390)
      const clear = await cart.getByRole('button', { name: '전체 비우기' }).boundingBox()
      const firstRow = await cart.locator('li').first().boundingBox()
      assert.ok(firstRow.y - clear.y - clear.height >= 16, '전체 비우기 아래 16px 여백')
      assert.ok(clear.height >= 44 && clear.width >= 44, '전체 비우기 터치 영역')
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    const unrelatedChanges = await page.locator('.shop').evaluateHandle(shop => {
      const activeForm = shop.querySelector('form[aria-label="검정 젤펜 수량 변경"]')
      const buttons = new Set([...shop.querySelectorAll('button, input')].filter(control => !activeForm.contains(control)))
      let disabledChanges = 0
      const observer = new MutationObserver(records => {
        disabledChanges += records.filter(record => buttons.has(record.target)).length
      })
      observer.observe(shop, { subtree: true, attributes: true, attributeFilter: ['disabled'] })
      return () => { observer.disconnect(); return disabledChanges }
    })
    await row.getByRole('button', { name: '1개 늘리기' }).click()
    await cart.getByText('총 7개').waitFor()
    await row.getByRole('button', { name: '1개 줄이기' }).click()
    await cart.getByText('총 6개').waitFor()
    await row.getByLabel('장바구니 수량').fill('1')
    assert.equal(await unrelatedChanges.evaluate(finish => finish()), 0)
    await row.getByRole('button', { name: '수량 적용' }).click()
    await cart.getByText('총 3개').waitFor()
    await cart.getByRole('button', { name: '검정 젤펜 삭제' }).click()
    await cart.locator('.total').getByText('7,000원').waitFor()
    page.once('dialog', dialog => dialog.accept())
    await cart.getByRole('button', { name: '전체 비우기' }).click()
    await cart.getByText('총 0개').waitFor()
    await page.reload()
    await cart.getByText('0원', { exact: true }).waitFor()
    await page.goto(base + '/products/missing')
    await page.getByRole('alert').filter({ hasText: missing }).waitFor()
    assert.equal(await add.count(), 0)
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
})
