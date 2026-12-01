export const products = [
  { id: "notebook", name: "무지 노트", price: 3500 },
  { id: "pen", name: "검정 젤펜", price: 1500 },
  { id: "pouch", name: "캔버스 필통", price: 8000 },
  { id: "tumbler", name: "스텐 텀블러", price: 18000 },
]

export function findProduct(id: string) {
  return products.find(product => product.id === id)
}
