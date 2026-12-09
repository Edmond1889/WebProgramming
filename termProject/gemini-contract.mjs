const number = (min,max,nullable=false) => ({type:nullable?['number','null']:'number',minimum:min,maximum:max})
const boolean = {type:'boolean'}
const priority = {type:'string',enum:['required','preferred']}
export const intentSchema = {
  type:'object',additionalProperties:false,
  properties:{
    task:{type:'string',enum:['office','web','design','gaming','unknown']},
    budget:number(0,500),soft:boolean,budgetExclusive:boolean,
    light:boolean,weightLimit:number(0.5,5,true),weightExclusive:boolean,
    large:boolean,screenMin:number(10,20,true),screenMax:number(10,20,true),screenExclusive:boolean,
    storage:boolean,storageMin:number(64,8000,true),windows:boolean,recent:boolean,
    priorities:{type:'object',additionalProperties:false,properties:Object.fromEntries(['light','large','storage','windows','recent'].map(k=>[k,priority])),required:['light','large','storage','windows','recent']},
    notes:{type:'array',maxItems:5,items:{type:'string',maxLength:200}},
    unsupported:{type:'array',maxItems:5,items:{type:'string',maxLength:200}}
  }
}
intentSchema.required=Object.keys(intentSchema.properties)

// Treat model output as untrusted data, even when a JSON schema was requested.
export function normalizeGeminiIntent(value) {
  const fail=()=>{throw new Error('INVALID_AI_RESPONSE')}
  if(!value || typeof value!=='object' || Array.isArray(value))fail()
  for(const [key,schema] of Object.entries(intentSchema.properties)) {
    const input=value[key]
    if(input===null && Array.isArray(schema.type) && schema.type.includes('null'))continue
    if(schema.type==='boolean' && typeof input!=='boolean')fail()
    if(schema.enum && !schema.enum.includes(input))fail()
    if(schema.minimum!=null && (!Number.isFinite(input) || input<schema.minimum || input>schema.maximum))fail()
    if(schema.type==='array' && (!Array.isArray(input) || input.length>5 || input.some(s=>typeof s!=='string'||s.length>200)))fail()
  }
  if(!value.priorities || Object.keys(intentSchema.properties.priorities.properties).some(k=>!['required','preferred'].includes(value.priorities[k])))fail()
  if(value.budget>0 && value.budget<1)fail()
  if((value.light && value.weightLimit===null) || (value.storage && value.storageMin===null) || (value.large && value.screenMin===null && value.screenMax===null))fail()
  const prefs={task:value.task,budget:Math.floor(value.budget),soft:value.budget>0 && value.soft,budgetExclusive:value.budget>0 && value.budgetExclusive,
    light:value.light,large:value.large,storage:value.storage,windows:value.windows,recent:value.recent,
    weightExclusive:value.weightExclusive,screenExclusive:value.screenExclusive,priorities:{},budgetNeedsReview:false,
    conditionReview:[...value.unsupported],notes:[...value.notes]}
  for(const k of ['light','large','storage','windows','recent'])if(prefs[k] && value.priorities[k]==='preferred')prefs.priorities[k]='preferred'
  if(value.light)prefs.weightLimit=value.weightLimit
  if(value.storage)prefs.storageMin=value.storageMin
  if(value.large){
    if(value.screenMax!==null && value.screenMin!==null){
      prefs.large=false;prefs.conditionReview.push('화면 상한과 하한을 동시에 적용할 수 없습니다. 한 방향을 선택하거나 해당 조건을 제외하십시오.')
    }else if(value.screenMax!==null)prefs.screenMax=value.screenMax
    else prefs.screenMin=value.screenMin
  }
  return prefs
}
