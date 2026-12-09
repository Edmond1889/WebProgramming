import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {resolve,extname,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createIntentHandler} from './gemini-server.mjs'
import {createReviewHandler} from './review-api.mjs'

export function createAppServer(config={}) {
  const root=resolve(import.meta.dirname,'dist')
  const api=createIntentHandler(config)
  const reviews=createReviewHandler(config.reviews)
  return createServer((req,res)=>{
    api(req,res,()=>{void reviews(req,res,()=>{void (async()=>{
      if(req.method!=='GET' && req.method!=='HEAD'){res.writeHead(405);res.end();return}
      let name
      try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);res.end();return}
      if(name.startsWith('/api/')){res.writeHead(404);res.end();return}
      const file=resolve(root,'.'+(name==='/'?'/index.html':name))
      if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return}
      try{
        if(!(await stat(file)).isFile())throw Error('Missing')
        const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'}
        const data=await readFile(file)
        res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'})
        res.end(req.method==='HEAD'?undefined:data)
      }catch{res.writeHead(404);res.end('Not found')}
    })()})})
  })
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const envFile=resolve(import.meta.dirname,'.env')
  if(existsSync(envFile))process.loadEnvFile(envFile)
  const server=createAppServer({apiKey:process.env.GEMINI_API_KEY,model:process.env.GEMINI_MODEL||undefined})
  server.listen(Number(process.env.PORT)||4173,'127.0.0.1',()=>console.log(`노트핏: http://127.0.0.1:${server.address().port} · Gemini 키 ${process.env.GEMINI_API_KEY?'설정됨':'미설정'}`))
}
