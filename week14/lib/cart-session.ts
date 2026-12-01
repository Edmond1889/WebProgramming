import type { NextRequest } from 'next/server'

export const cookieName = 'week14-cart'
export const headers = { 'Cache-Control': 'private, no-store' }

export function getCartId(request: NextRequest) {
  const value = request.cookies.get(cookieName)?.value
  return value && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)
    ? value : undefined
}
