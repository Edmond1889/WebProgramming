export const journeys = [
  {id:'study',title:'과제와 온라인 강의',tag:'100만원 이내',description:'문서와 강의를 함께, Windows가 포함된 구성',sentence:'웹서핑과 PPT용입니다. 최대 100만원이고 윈도우가 필요합니다.',prefs:{task:'office',budget:100,windows:true},image:'products/basicbook-14.jpg'},
  {id:'coding',title:'이동하며 웹 개발',tag:'150만원 이내',description:'메모리 16GB 이상, 가벼운 본체를 선호',sentence:'웹 코딩용으로 최대 150만원, 가벼우면 좋겠습니다.',prefs:{task:'web',budget:150,light:true,weightLimit:1.5,priorities:{light:'preferred'}},image:'products/ideapad-slim3-15abr8.jpg'},
  {id:'creative',title:'사진과 포스터 편집',tag:'200만원 이내',description:'작업 공간과 색역까지 확인하는 편집용 후보',sentence:'사진 편집용으로 최대 200만원, SSD 1TB면 더 좋겠습니다.',prefs:{task:'design',budget:200,storage:true,storageMin:1000,priorities:{storage:'preferred'}},image:'products/macbook-air-13-m5.jpg'},
  {id:'gaming',title:'3D 게임과 여가',tag:'200만원 이내',description:'외장 그래픽과 OS 설치 비용을 함께 확인',sentence:'게임용입니다. 최대 200만원이며 윈도우는 없어도 됩니다.',prefs:{task:'gaming',budget:200},image:'products/asus-v16-v3607vu.jpg'}
]

const sorts=new Set(['preference','price','weight','room','year'])
const numberFields={budget:[0,500],weightLimit:[0.5,5],screenMin:[10,20],screenMax:[10,20],storageMin:[64,8000]}
const booleanFields=['recent','light','large','soft','storage','windows','budgetExclusive','weightExclusive','screenExclusive']
export const sessionKey='notefit.session.v1'

export function cleanSession(value,products){
  if(!value || value.version!==1 || !value.prefs || !['','office','web','design','gaming'].includes(value.prefs.task)) return null
  const input=value.prefs,prefs={task:input.task,budget:0,program:'',priorities:{}}
  for(const key of booleanFields)prefs[key]=input[key]===true
  for(const [key,[min,max]] of Object.entries(numberFields))if(Number.isFinite(input[key]) && input[key]>=min && input[key]<=max)prefs[key]=input[key]
  if(prefs.budget && !Number.isInteger(prefs.budget))prefs.budget=Math.floor(prefs.budget)
  const programByTask={office:'office2024',web:'vscode',design:'photoshop',gaming:'valorant'}
  if(programByTask[prefs.task] && input.program===programByTask[prefs.task])prefs.program=input.program
  for(const key of ['light','large','storage','recent','windows'])if(input.priorities?.[key]==='preferred')prefs.priorities[key]='preferred'
  const names=new Set(products.map(p=>p.name))
  const saved=Array.isArray(value.saved)?[...new Set(value.saved.filter(name=>names.has(name)))].slice(0,3):[]
  if(!prefs.task && !(typeof value.query==='string' && value.query.trim()) && !saved.length)return null
  return {prefs,saved,query:typeof value.query==='string'?value.query.slice(0,100):'',sort:sorts.has(value.sort)?value.sort:'preference',compare:value.compare===true && saved.length>0,includeOthers:value.includeOthers===true}
}

export function readSession(products){
  try{return cleanSession(JSON.parse(localStorage.getItem(sessionKey)),products)}catch{return null}
}

export function writeSession(value){
  try{if(value.prefs.task || value.query?.trim() || value.saved?.length)localStorage.setItem(sessionKey,JSON.stringify({version:1,...value}));else localStorage.removeItem(sessionKey)}catch{/* Browsing remains available when local storage is blocked. */}
}
