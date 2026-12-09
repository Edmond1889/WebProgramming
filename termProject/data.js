import approved from './catalog-approved.json' with { type: 'json' }
import productImages from './product-images.json' with { type: 'json' }
import additionalLaptops from './additional-laptops.json' with { type: 'json' }
import {programChecks} from './criteria.js'
import {withinWeight, withinScreen, weightLimitLabel, screenLimitLabel} from './purchase-conditions.js'
const apple = 'https://www.apple.com/kr/shop/buy-mac/'
const dell = 'https://www.dell.com/ko-kr/shop/laptop-computers/spd/'

export const legacyLaptops = [
  {
    name: '삼성 갤럭시북5 프로 NT940XHA-K51A', os: 'Windows 11', display: { width: 2880, height: 1800, gamut: 'DCI-P3 컬러 볼륨 120%', type: 'volume', url: 'https://news.samsung.com/global/samsung-diversifies-ai-pc-lineup-with-new-galaxy-book5-pro-and-galaxy-book5-360' }, year: 2025, price: 2399000,
    screen: 14, weight: 1.23, chip: 'Core Ultra 5 226V', graphics: 'Intel Arc 130V',
    ram: 16, ssd: '256GB', source: '컴퓨존 판매가',
    url: 'https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1308483'
  },
  {
    name: 'LG 그램 16 16Z90T-GALHL', os: 'Windows 11', display: { width: 2560, height: 1600, gamut: '미확인', type: 'unknown', url: 'https://prod.danawa.com/info/?pcode=107769542' }, year: 2025, price: 1929000,
    screen: 16, weight: 1.199, chip: 'Core Ultra 5 225H', graphics: 'Intel Arc 130T',
    ram: 16, ssd: '512GB', source: '다나와 표시 최저가',
    url: 'https://prod.danawa.com/info/?pcode=107769542'
  },
  { name: 'MacBook Neo 13', os: 'macOS', display: { width: 2408, height: 1506, gamut: 'sRGB (제조사 표기)', type: 'srgb', url: 'https://support.apple.com/ko-kr/126322' }, year: 2026, price: 1190000, weight: 1.23, screen: 13, ram: 8, chip: 'A18 Pro', graphics: '5코어 GPU', ssd: '256GB', url: apple + 'macbook-neo/인디고-256gb' },
  { name: 'MacBook Air 13 M5', os: 'macOS', display: { width: 2560, height: 1664, gamut: '넓은 색영역 P3', type: 'p3', url: 'https://www.apple.com/kr/macbook-air/specs/' }, year: 2026, price: 2190000, weight: 1.23, screen: 13.6, ram: 16, chip: 'M5', graphics: '8코어 GPU', ssd: '512GB', url: apple + 'macbook-air' },
  { name: 'MacBook Air 15 M5', os: 'macOS', display: { width: 2880, height: 1864, gamut: '넓은 색영역 P3', type: 'p3', url: 'https://www.apple.com/kr/macbook-air/specs/' }, year: 2026, price: 2490000, weight: 1.51, screen: 15.3, ram: 16, chip: 'M5', graphics: '10코어 GPU', ssd: '512GB', url: apple + 'macbook-air' },
  { name: 'Dell 14 DC14250', os: 'Windows 11', display: { width: 1920, height: 1200, gamut: 'NTSC 45% (FHD+ 구성)', type: 'limited', url: 'https://www.apltech.ru/spravochniki/dell/dell-laptops/dell-14-dc14250-owners-manual' }, price: 1979252, weight: 1.65, maxWeight: true, screen: 14, ram: 16, chip: 'Core 5 120U', graphics: 'Intel UMA', ssd: '512GB', url: dell + 'dell14laptopdc14250/dc14250_reg_01' },
  { name: 'Dell 16 DC16255', os: 'Windows 11', display: { width: 1920, height: 1200, gamut: 'NTSC 45% (일반값)', type: 'limited', url: 'https://www.dell.com/support/manuals/pt-br/dell-dc16255-laptop/dell-16-dc16255_ss/tela?guid=guid-73e1ca36-2dcd-41d4-b0bd-abbae75a1deb&lang=pt-br' }, price: 2277352, weight: 2.14, maxWeight: true, screen: 16, ram: 16, chip: 'Ryzen 7 250', graphics: 'Radeon Graphics', ssd: '512GB', url: dell + 'dell16laptopdc16255/dc16255_reg_01' },
  { name: 'Alienware 16 Aurora AC16250', os: 'Windows 11', display: { width: 2560, height: 1600, gamut: 'sRGB 100%', type: 'srgb', url: 'https://www.dell.com/ko-kr/shop/gaming-and-games/spd/alienware16auroraac16250' }, price: 4344407, weight: 2.57, maxWeight: true, screen: 16, ram: 16, chip: 'Core 7 240H', graphics: 'GeForce RTX 5050', gpu: true, ssd: '1TB', url: 'https://www.dell.com/ko-kr/shop/gaming-and-games/spd/alienware16auroraac16250' },
  {
    name: '베이직스 베이직북14 BB1422SS-N', os: 'Windows 11', display: { width: 1920, height: 1080, gamut: '미확인', type: 'unknown', url: 'https://basic-s.com/compare.html' }, year: 2025, price: 598000,
    screen: 14, weight: 1.4, chip: 'Intel Processor N95', graphics: 'Intel UHD Graphics',
    ram: 8, ssd: '256GB', source: '베이직스 판매가',
    url: 'https://www.basic-s.com/product/detail.html?product_no=391'
  },
  {
    name: '레노버 아이디어패드 Slim 3 15ABR8 82XM00H9KR', os: 'Windows 11', display: { width: 1920, height: 1080, gamut: 'NTSC 45%', type: 'limited', url: 'https://psref.lenovo.com/syspool/Sys/PDF/IdeaPad/IdeaPad_Slim_3_15ABR8/IdeaPad_Slim_3_15ABR8_Spec.html' }, year: 2024, price: 729000,
    screen: 15.6, weight: 1.7, chip: 'Ryzen 5 7530U', graphics: 'AMD Radeon Graphics',
    ram: 16, ssd: '256GB', source: '컴퓨존 판매가',
    url: 'https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1172022'
  },
  {
    name: 'ASUS Gaming V16 V3607VU-RP305', os: '미포함', display: { width: 1920, height: 1200, gamut: 'NTSC 45%', type: 'limited', url: 'https://www.asus.com/kr/laptops/for-gaming/all-series/asus-v16-v3607/techspec/' }, year: 2025, price: 1899000,
    screen: 16, weight: 1.95, chip: 'Core 5 210H', graphics: 'GeForce RTX 4050',
    gpu: true, ram: 16, ssd: '512GB', source: '컴퓨존 판매가 (운영체제 미포함)',
    url: 'https://www.compuzone.co.kr/product/product_detail.htm?ProductNo=1215274'
  }
]

export const baseLaptops = [...legacyLaptops,...additionalLaptops]

export function applyCatalogApprovals(products, approvals) {
 return products.map(p => {
  const updates = approvals[p.name] || {}
  return {...p, image:productImages[p.name], price:updates.price?.value ?? p.price, updates,
    display:{...p.display,...updates.resolution?.value,...updates.color?.value}}
 })
}
export const laptops = applyCatalogApprovals(baseLaptops,approved)

export const tasks = {
  office: { label: '문서·온라인 강의', icon: 'Aa', ram: 8, activity: '강의와 필기 앱을 함께 사용', summary: '수업을 들으며 문서를 작성할 때 사용할 메모리를 확인합니다.' },
  web: { label: '웹 코딩', icon: '</>', ram: 16, activity: '편집기·개발 서버·브라우저를 함께 사용', summary: '코드 편집기와 개발 서버를 열어 둔 채 브라우저에서 결과를 확인하는 작업을 기준으로 합니다.' },
  design: { label: '사진·포스터 편집', icon: '◩', ram: 16, minStorage: 512, activity: '여러 편집 레이어를 함께 사용', summary: '본체 화면에서 사진과 포스터를 편집할 때 필요한 작업 공간과 표현 가능한 색 범위를 메모리·저장 공간과 함께 점검합니다.' },
  gaming: { label: '3D 게임', icon: '✥', ram: 16, graphics: true, activity: '3D 게임을 실행', summary: '게임을 실행할 메모리와 3D 장면을 그릴 별도 그래픽 칩을 확인합니다.' }
}

export const won = value => value.toLocaleString('ko-KR') + '원'

export const isPreferred = (prefs, key) => key === 'budget' ? Boolean(prefs.soft) : prefs.priorities?.[key] === 'preferred'
export const checkLabel = check => check.ok === null ? '미확인' : check.ok ? '충족' : check.optional ? '선호 미충족' : '미충족'

export function evaluate(p, prefs, year = new Date().getFullYear()) {
  const task = tasks[prefs.task]
  if (!task) return {checks:[], status:'용도 선택 필요', preference:{total:0,met:0,unknown:0}}
  const memoryOK = p.ram >= task.ram
  const checks = [{
    label: task.label + ' · 메모리', kind:'purpose',
    ok: memoryOK,
    reason: task.activity + '하는 용도로 ' + task.ram + 'GB 이상을 기준으로 삼습니다. 이 제품은 ' +
      p.ram + 'GB로 ' + (memoryOK ? '기준을 충족합니다.' : '기준보다 부족합니다.')
  }]
  if (task.minStorage) {
    const capacity=parseFloat(p.ssd)*(p.ssd.endsWith('TB')?1000:1)
    checks.push({label:'편집용 기본 저장 공간',kind:'purpose',ok:capacity>=task.minStorage,
      reason:'편집 용도의 기본 SSD 기준은 '+task.minStorage+'GB이며 이 구성은 '+p.ssd+'입니다.'})
  }
  if (prefs.storage) {
    const minimum = prefs.storageMin ?? 512
    const storageGB = parseFloat(p.ssd) * (p.ssd.endsWith('TB') ? 1000 : 1)
    checks.push({label:'파일 보관 공간', kind:'purchase', optional:isPreferred(prefs,'storage'), ok:storageGB >= minimum,
      reason:'파일 보관에 적용한 내부 SSD 기준은 ' + minimum +
        'GB 이상입니다. 이 구성의 저장 공간은 ' + p.ssd + '입니다.'})
  }
  if (prefs.task === 'design') {
    const {width, height, gamut, type} = p.display
    checks.push({label:'화면 작업 공간', kind:'purpose', ok:width >= 1920 && height >= 1080,
      reason:width + ' × ' + height + ' 픽셀입니다. 캔버스와 편집 도구를 함께 표시하는 기준은 가로 1920, 세로 1080픽셀 이상입니다.'})
    const colorReasons = {
      srgb:'웹 게시용 이미지의 기준 색공간인 sRGB를 지원합니다.',
      p3:'제조사가 넓은 P3 색역 지원을 명시해 편집용 색역 기준을 충족합니다.',
      limited:'일반 색역 패널로, 노트핏의 편집용 색역 기준에 미달합니다.',
      volume:'컬러 볼륨과 색역 커버리지는 다른 지표입니다. 해당 패널의 커버리지를 추가로 확인해야 합니다.',
      unknown:'해당 판매 구성의 색역을 확인할 수 없어 판매처 확인이 필요합니다.'
    }
    const colorOK = type === 'limited' ? false : ['srgb','p3'].includes(type) || null
    checks.push({label:'화면 색역', kind:'purpose', ok:colorOK, reason:gamut + ' · ' + colorReasons[type]})
  }
  if (task.graphics) {
    checks.push({label:'3D 화면 처리', kind:'purpose', ok:Boolean(p.gpu),
      reason:p.graphics + (p.gpu ? ' 외장 그래픽이 3D 장면 처리를 담당합니다.' :
        ' 내장 그래픽 구성으로, 외장 그래픽을 요구하는 노트핏 게임 기준에 미달합니다.')})
  }
  checks.push(...programChecks(p,prefs))
  if (prefs.windows) checks.push({label:'Windows 기본 설치',optional:isPreferred(prefs,'windows'),ok:p.os==='Windows 11',
    reason:p.os==='미포함' ? '판매 구성에 운영체제가 포함되지 않습니다. 별도 설치와 비용을 확인하십시오.' :
      '이 판매 구성의 기본 운영체제는 ' + p.os + '입니다.'})
  if (prefs.budget) {
    const diff = prefs.budget * 10000 - p.price
    checks.push({label:prefs.soft ? '희망 예산 (참고)' : '예산', optional:prefs.soft, ok:prefs.budgetExclusive ? diff > 0 : diff >= 0, reason:diff === 0 ? (prefs.budgetExclusive ? '예산 상한과 같아 미만 조건을 충족하지 않습니다.' : '예산과 가격이 같습니다.') :
      '예산보다 ' + won(Math.abs(diff)) + (diff > 0 ? ' 낮습니다.' : ' 높습니다.')})
  }
  if (prefs.recent) {
    checks.push({label:'출시 연도', optional:isPreferred(prefs,'recent'), ok:p.year ? p.year >= year - 2 && p.year <= year : null,
      reason:p.year ? p.year + '년 출시 모델입니다.' : '이 구성의 출시 연도는 추가 확인이 필요합니다.'})
  }
  if (prefs.light) checks.push({label:'매일 휴대', optional:isPreferred(prefs,'light'), ok:withinWeight(p.weight,prefs), reason:
    '본체가 ' + (p.maxWeight ? '최대 ' : '') + p.weight + 'kg입니다. 선택한 기준은 ' + weightLimitLabel(prefs) + '입니다.'})
  if (prefs.large) checks.push({label:'화면 크기', optional:isPreferred(prefs,'large'), ok:withinScreen(p.screen,prefs), reason:
    p.screen + '형 화면입니다. 선택한 기준은 ' + screenLimitLabel(prefs) + '입니다.'})
  const status = checks.some(c => !c.optional && c.ok === false) ? '조건 불일치' :
    checks.some(c => !c.optional && c.ok === null) ? '추가 확인' : '추천'
  const preferred = checks.filter(c=>c.optional)
  return { checks, status, preference:{total:preferred.length,met:preferred.filter(c=>c.ok===true).length,unknown:preferred.filter(c=>c.ok===null).length} }
}
