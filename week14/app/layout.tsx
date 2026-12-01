import type { ReactNode } from 'react'
import Link from 'next/link'
import './shop.css'

export const metadata = { title: '문구상점' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="topbar">
          <nav aria-label="주 메뉴">
            <Link className="brand" href="/products"><span aria-hidden="true" />문구상점</Link>
            <a href="#cart">장바구니</a>
          </nav>
        </header>
        <main>{children}</main>
        <nav className="shop-dock" aria-label="빠른 이동">
          <Link href="/products">상품</Link>
          <a href="#cart">장바구니</a>
        </nav>
      </body>
    </html>
  )
}
