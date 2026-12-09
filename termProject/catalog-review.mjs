import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {createInterface} from 'node:readline/promises'
import process, {stdin, stdout, argv} from 'node:process'
import {laptops,baseLaptops} from './data.js'
import {approvalFields,approvalHistory,saveApproval} from './catalog-history.mjs'

// The URL identifies a listing. The model and configuration are checked separately.
const sources = {
 '삼성 갤럭시북5 프로 NT940XHA-K51A':['NT940XHA-K51A','컴퓨존 1308483'],
 'LG 그램 16 16Z90T-GALHL':['16Z90T-GALHL','다나와 107769542 · SSD 512GB'],
 'MacBook Neo 13':['MacBook Neo','Apple 인디고 256GB'],
 'MacBook Air 13 M5':['MacBook Air','Apple M5 13형 · 8코어 GPU','https://support.apple.com/ko-kr/126320'],
 'MacBook Air 15 M5':['MacBook Air','Apple M5 15형 · 10코어 GPU','https://support.apple.com/ko-kr/126321'],
 'Dell 14 DC14250':['DC14250','Dell dc14250_reg_01 · FHD+','','dc14250_reg_01'],
 'Dell 16 DC16255':['DC16255','Dell dc16255_reg_01 · FHD+ 비터치','','dc16255_reg_01'],
 'Alienware 16 Aurora AC16250':['AC16250','Dell ac16250_reg_01 · RTX 5050'],
 '베이직스 베이직북14 BB1422SS-N':['BB1422SS-N','베이직스 391 · 8GB / 256GB'],
 '레노버 아이디어패드 Slim 3 15ABR8 82XM00H9KR':['82XM00H9KR','컴퓨존 1172022'],
 'ASUS Gaming V16 V3607VU-RP305':['V3607VU-RP305','컴퓨존 1215274 · 운영체제 미포함']
}
const fields = approvalFields
const approvedFile = new URL('./catalog-approved.json',import.meta.url)
const reportDir = new URL('./.collection/',import.meta.url)
const reportFile = new URL('report.json',reportDir)
const lockFile = new URL('approval.lock',reportDir)
const currentValue = (p, field) => ({
  price:p.price, resolution:{width:p.display.width,height:p.display.height},
  color:{gamut:p.display.gamut,type:p.display.type}
})[field]
const same = (a,b) => JSON.stringify(a)===JSON.stringify(b)

function plain(html) {
  return html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&times;|&#215;/gi,'×')
    .replace(/\s+/g,' ').trim()
}

function matches(text, field, priceSource) {
  const hits = []
  function add(value, source, index, length) {
    hits.push({value, excerpt:source.slice(Math.max(0,index-55),index+length+80)})
  }
  if (field==='price') {
    // Restrict marketplace prices to their named headline, not coupons or accessories.
    const priceArea = priceSource && /compuzone|basic-s|danawa/.test(priceSource)
      ? /(?:판매가|최저가|최저\s*가격)\s*[:：]?\s*(?:[\d,]+\s+)?([\d,]+)\s*원/g
      : /(?:₩\s*([\d,]+)|([\d,]+)\s*원)\s*(?!%)/g
    for (const m of text.matchAll(priceArea)) {
      const context=text.slice(Math.max(0,m.index-65),m.index+m[0].length+35)
      if (/우발적인 손상|본인 부담금|건당|AppleCare\+ 구입|즉시할인|추가할인|쿠폰 적용가/.test(context)) continue
      const value=Number((m[1]||m[2]).replaceAll(',',''))
      if(value>=100000 && value<=10000000) add(value,text,m.index,m[0].length)
    }
  } else if (field==='resolution') {
    for (const m of text.matchAll(/\b(\d{4})\s*[x×✕]\s*(\d{3,4})\b/gi)) {
      const width=Number(m[1]), height=Number(m[2])
      if (width>=1280 && height>=720 && height<=width) add({width,height},text,m.index,m[0].length)
    }
  } else {
    const gamut = /(?:sRGB|DCI[- ]?P3|NTSC)\s*(?:컬러 볼륨\s*)?\d+(?:\.\d+)?\s*%|\d+(?:\.\d+)?\s*%\s*(?:sRGB|DCI[- ]?P3|NTSC)|(?:넓은\s*색영역|wide colou?r)\s*\(P3\)|sRGB\s*색영역/gi
    for (const m of text.matchAll(gamut)) {
      const context=text.slice(Math.max(0,m.index-15),m.index+m[0].length+20)
      const amount=Number(m[0].match(/\d+(?:\.\d+)?(?=\s*%)/)?.[0])
      const type=/volume|볼륨/i.test(context) || (/p3/i.test(m[0]) && amount>100) ? 'volume' :
        /ntsc/i.test(m[0]) ? (amount<=45?'limited':'unknown') :
        /srgb/i.test(m[0]) ? (amount===100||Number.isNaN(amount)?'srgb':'unknown') :
        (Number.isNaN(amount)||amount>=95?'p3':'unknown')
      add({gamut:m[0].trim(),type},text,m.index,m[0].length)
    }
  }
  return hits
}
function gamutKey(value) {
  if(value.type==='unknown') return value.gamut.replace(/\s/g,'').toLowerCase()
  return [value.type,value.gamut.match(/\d+(?:\.\d+)?(?=\s*%)/)?.[0]||''].join('/')
}
export function candidates(text, field, before, url) {
  const unique = new Map()
  for (const hit of matches(text,field,url)) {
    const key=field==='color'?gamutKey(hit.value):JSON.stringify(hit.value)
    if(!unique.has(key)) unique.set(key,hit)
  }
  const hits=[...unique.values()]
  const changed=hits.filter(hit=>field==='color'?gamutKey(hit.value)!==gamutKey(before):!same(hit.value,before))
  // If a multi-option page still lists the baseline, its other values are not evidence of a change.
  if(hits.length>1 && changed.length<hits.length) return {hits:hits.length,changed:[],multiple:true}
  return {hits:hits.length, changed:changed.slice(0,6), multiple:hits.length>1}
}

export function listing(p) {
  const [model,offer,displayUrl,offerId]=p.collection?[p.collection.model,p.collection.offer]:sources[p.name] || [p.model||p.name,p.name]
  return {model, offer, offerId, config:[p.chip,p.graphics,p.ram+'GB',p.ssd,p.screen+'형',p.os].join(' / '),
    urls:{price:p.updates.price?.url||(offerId?'https://www.dell.com/ko-kr/shop/deals/dc/laptop-deals':p.url),resolution:p.updates.resolution?.url||displayUrl||p.display.url,
      color:p.updates.color?.url||displayUrl||p.display.url}}
}

async function scan() {
  const cache=new Map()
  function page(url){
    if (!cache.has(url)) cache.set(url,(async()=>{
      const response=await fetch(url,{signal:AbortSignal.timeout(15000)})
      if(!response.ok) throw Error('HTTP '+response.status)
      const bytes=await response.arrayBuffer()
      const charset=response.headers.get('content-type')?.match(/charset=([\w-]+)/i)?.[1] ||
        new TextDecoder().decode(bytes.slice(0,4096)).match(/charset=["']?([\w-]+)/i)?.[1] || 'utf-8'
      const html=new TextDecoder(charset).decode(bytes)
      return {html,text:plain(html),url:response.url}
    })())
    return cache.get(url)
  }
  async function inspect(p,index){
    const item=listing(p)
    return Promise.all(Object.keys(fields).map(async field=>{
      const url=item.urls[field]
      const before=currentValue(p,field)
      const row={id:(index+1)+'-'+field,name:p.name,model:item.model,offer:item.offer,config:item.config,
        field,url,before,beforeApprovalId:p.updates[field]?.id ?? null,checked:new Date().toISOString(),options:[]}
      try {
        const source=await page(url)
        row.url=source.url
        let input=source.text
        if(field==='price' && item.offerId) {
          // Dell embeds an offer record with the storefront price for a particular offering ID.
          const record=source.html.match(new RegExp('"offerid"\\s*:\\s*"'+item.offerId+'"[^{}]{0,250}"productData"\\s*:\\s*\\{[^{}]{0,800}"dellPrice"\\s*:\\s*"([0-9]+)"','i'))
          input=record ? item.offerId+' · 판매가 '+record[1]+'원' : ''
        }
        const {hits,changed,multiple}=candidates(input,field,before,url)
        row.options=changed.map((value,i)=>({...value,id:row.id+'-'+(i+1)}))
        const modelFound=source.text.toLowerCase().includes(item.model.toLowerCase())
        row.status=(!modelFound?'모델 표기 원문 대조 필요 · ':'')+
          (multiple?'복수 값 · 옵션 대조 필요':!hits?'자동 추출 불가':changed.length?'변경 후보':'기준값과 일치하는 표기')
      }catch(error){row.status='접근 실패 · '+(error.cause?.code||error.message)}
      return row
    }))
  }
  const rows=[]
  for(let i=0;i<laptops.length;i+=3) rows.push(...(await Promise.all(laptops.slice(i,i+3).map((p,n)=>inspect(p,i+n)))).flat())
  await mkdir(reportDir,{recursive:true})
  await writeFile(reportFile,JSON.stringify(rows,null,2)+'\n')
  const docs=['# 노트핏 제품 정보 검토','자동 추출 값은 검토 후보입니다. 모델, 판매 구성, 패널 옵션이 모두 일치할 때 승인하십시오.','']
  const safe=s=>String(s).replace(/[<>&|\x60]/g,' ').replace(/\r?\n/g,' ')
  for(const row of rows){
    docs.push('## '+safe(row.name)+' · '+fields[row.field], row.id+' · '+safe(row.offer)+' · '+safe(row.config),'',
      '- 출처: '+row.url,'- 수집: '+row.checked,'- 상태: '+safe(row.status),'- 기존: '+safe(JSON.stringify(row.before)))
    for(const item of row.options) docs.push('- '+item.id+' → '+safe(JSON.stringify(item.value))+' · '+safe(item.excerpt))
    docs.push('')
  }
  await writeFile(new URL('report.md',reportDir),docs.join('\n'))
  console.log(laptops.length+'종 × 3개 항목:',rows.length,'/ 변경 후보가 있는 항목:',rows.filter(r=>r.options.length).length)
  console.log('.collection/report.md · 확정 전에는 추천에 반영되지 않습니다.')
}

async function readManual(row,ui) {
  const input=(await ui.question('출처에서 확인한 값 입력 (Enter 취소): ')).trim()
  if(!input) return null
  let value
  if(row.field==='price') {
    const cleaned=input.replaceAll(',','')
    const price=Number(cleaned)
    if(!/^\d+$/.test(cleaned)||price<100000||price>10000000) throw Error('원 단위 제품 가격을 입력하십시오.')
    value=price
  } else if(row.field==='resolution') {
    const match=input.match(/^(\d{4})\s*[x×]\s*(\d{3,4})$/i)
    if(!match || +match[1]<1280 || +match[2]<720 || +match[2]>+match[1]) throw Error('1920x1080 형태로 입력하십시오.')
    value={width:+match[1],height:+match[2]}
  } else {
    const type=(await ui.question('색역 유형 srgb/p3/limited/volume/unknown: ')).trim()
    if(!['srgb','p3','limited','volume','unknown'].includes(type)) throw Error('지원되는 색역 유형을 선택하십시오.')
    value={gamut:input,type}
  }
  const excerpt=(await ui.question('판매 구성과 수치가 적힌 원문 근거 한 줄: ')).trim()
  if(!excerpt) throw Error('원문 근거가 필요합니다.')
  return {value,excerpt}
}

async function review(id) {
  const rows=JSON.parse(await readFile(reportFile,'utf8'))
  const row=rows.find(r=>r.id===id || r.options.some(o=>o.id===id))
  const option=row?.options.find(o=>o.id===id)
  if(!row) throw Error('보고서에 있는 항목 ID 또는 후보 ID를 입력하십시오.')
  const p=laptops.find(p=>p.name===row.name)
  if(!p||!same(row.before,currentValue(p,row.field))) throw Error('기준값이 바뀌었습니다. 다시 수집하십시오.')
  console.log(row.name,'\n판매 구성:',row.offer,'/',row.config,'\n출처:',row.url,'\n확인 시각:',row.checked)
  console.log(fields[row.field], '기존',row.before)
  const ui=createInterface({input:stdin,output:stdout})
  try {
    const proposed=option || await readManual(row,ui)
    if(!proposed || same(proposed.value,row.before)) {
      console.log('변경 내역을 저장하지 않았습니다.')
      return
    }
    console.log('기존',row.before,'→ 후보',proposed.value,'\n원문 일부:',proposed.excerpt)
    if(await ui.question('원문에서 동일한 판매 구성과 패널을 확인했다면 승인 입력: ')!=='승인') {
      console.log('적용하지 않았습니다.')
      return
    }
    const approvedAt=new Date().toISOString()
    const result=await saveApproval({file:approvedFile,lockFile,row,proposed,
      baseValue:currentValue(baseLaptops.find(item=>item.name===row.name),row.field),
      checked:option?row.checked:approvedAt,approvedAt,method:option?'collected':'manual'})
    console.log('승인값과 누적 이력 '+result.data[p.name][row.field].history.length+'건을 저장했습니다. 개발 페이지를 새로고침하거나 다시 빌드하십시오.')
  }finally{ui.close()}
}

async function history(name='',field) {
  if(field && !Object.hasOwn(fields,field)) throw Error('항목은 price / resolution / color 중 선택하십시오.')
  const data=JSON.parse(await readFile(approvedFile,'utf8'))
  let count=0
  for(const [product,updates] of Object.entries(data)) {
    if(!product.toLowerCase().includes(name.toLowerCase())) continue
    for(const [key,label] of Object.entries(fields)) {
      if(field && key!==field) continue
      const records=approvalHistory(updates[key])
      if(!records.length) continue
      console.log('\n'+product+' · '+label+' · '+records.length+'건')
      for(const [index,record] of records.entries()) {
        count++
        console.log((index+1)+'. '+JSON.stringify(record.before)+' → '+JSON.stringify(record.value),
          '\n출처:',record.url || '미기록','\n확인:',record.checked || '미기록','/ 승인:',record.approvedAt || '미기록',
          '\n판매 구성:',record.offer || '미기록','/',record.config || '미기록','\n원문:',record.excerpt || '미기록')
      }
    }
  }
  if(!count) console.log('조건에 해당하는 승인 이력이 없습니다.')
}

if (['scan','review','history'].includes(argv[2])) {
  try {if(argv[2]==='scan') await scan();else if(argv[2]==='review') await review(argv[3]);else await history(argv[3],argv[4])}
  catch(error){console.error(error.message);process.exitCode=1}
}
