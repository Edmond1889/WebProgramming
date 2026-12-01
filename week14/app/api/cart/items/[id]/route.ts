import { NextRequest, NextResponse } from 'next/server'
import { readCart, removeItem, setQuantity } from '@/lib/cart'
import { getCartId, headers } from '@/lib/cart-session'

type Context = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, { params }: Context) {
  const { id } = await params
  const body = await request.json().catch(() => null)
  const quantity = body?.quantity
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return NextResponse.json({ error: '수량은 1~99 사이의 정수로 입력하세요.' }, { status: 400 })
  }
  const cartId = getCartId(request)
  if (!cartId || !setQuantity(cartId, id, quantity)) {
    return NextResponse.json({ error: '장바구니에 없는 상품입니다.' }, { status: 404 })
  }
  return NextResponse.json(readCart(cartId), { headers })
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params
  const cartId = getCartId(request)
  if (cartId) removeItem(cartId, id)
  return NextResponse.json(readCart(cartId), { headers })
}
