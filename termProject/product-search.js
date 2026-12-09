const compact=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
const brands=[
  [/삼성/i,'Samsung 갤럭시북 Galaxy Book'],[/^LG/i,'엘지 그램 LG gram'],
  [/MacBook/i,'Apple 애플 맥북'],[/MacBook Air/i,'맥북에어'],[/MacBook Neo/i,'맥북네오'],
  [/ASUS/i,'아수스 에이수스'],[/에이서/i,'Acer'],[/레노버|Lenovo/i,'Lenovo 레노버'],
  [/Alienware/i,'Dell 델 에일리언웨어'],[/Dell/i,'델'],[/베이직스/i,'베이직스 Basicbook 베이직북'],
  [/^HP/i,'에이치피'],[/^MSI/i,'엠에스아이']
]

export function matchesProduct(product,query) {
  const needles=String(query??'').normalize('NFKC').trim().split(/\s+/).map(compact).filter(Boolean)
  const aliases=brands.filter(([pattern])=>pattern.test(product.name)).map(([,alias])=>alias)
  const haystack=compact([product.name,product.model,...aliases].join(' '))
  return needles.length?needles.every(needle=>haystack.includes(needle)):!String(query??'').trim()
}
