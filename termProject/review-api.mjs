import {createReviewStore} from './review-store.mjs'

export function createReviewHandler(options={}){
  const store=createReviewStore(options)
  return async(req,res,next=()=>{})=>{
    const path=req.url?.split('?')[0]
    if(!path?.startsWith('/api/reviews'))return next()
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
    try{
      if(req.method==='GET' && path==='/api/reviews/approved'){send(200,{approvals:await store.published()});return}
      const peer=req.socket.remoteAddress
      if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(peer)){send(403,{error:'후기 검토는 이 PC에서 접속한 경우에만 사용할 수 있습니다.'});return}
      if(req.method==='GET' && path==='/api/reviews'){send(200,await store.inspect());return}
      const match=path.match(/^\/api\/reviews\/([a-zA-Z0-9-]+)\/decision$/)
      if(req.method!=='POST' || !match){send(405,{error:'지원하지 않는 후기 요청입니다.'});return}
      if(!req.headers['content-type']?.startsWith('application/json')){send(415,{error:'JSON 요청이 필요합니다.'});return}
      const origin=req.headers.origin
      if(req.headers['sec-fetch-site']==='cross-site' || (origin && origin!==`http://${req.headers.host}` && origin!==`https://${req.headers.host}`)){send(403,{error:'같은 웹사이트에서 검토해 주십시오.'});return}
      let size=0;const chunks=[]
      for await(const chunk of req){size+=chunk.length;if(size>12000){send(413,{error:'검토 내용이 너무 깁니다.'});return}chunks.push(chunk)}
      let input
      try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{send(400,{error:'입력 형식이 올바르지 않습니다.'});return}
      send(200,{approvals:await store.decide(match[1],input)})
    }catch(error){send(error.status||500,{error:error.status?error.message:'후기 파일을 읽거나 저장하지 못했습니다. 기존 기록을 확인하십시오.'})}
  }
}
