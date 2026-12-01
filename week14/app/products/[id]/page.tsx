import Shop from '../../shop'
import Link from 'next/link'

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <>
    <Link href="/products">전체 상품으로</Link>
    <h1>상품 상세</h1>
    <Shop key={id} id={id} />
  </>
}
