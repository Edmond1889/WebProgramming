import react from '@vitejs/plugin-react'
import {defineConfig,loadEnv} from 'vite'
import {createIntentHandler} from './gemini-server.mjs'
import {createReviewHandler} from './review-api.mjs'

export default defineConfig(({mode})=>{
  const env=loadEnv(mode,import.meta.dirname,'GEMINI_')
  const attach=server=>{server.middlewares.use(createIntentHandler({apiKey:env.GEMINI_API_KEY,model:env.GEMINI_MODEL||undefined}));server.middlewares.use(createReviewHandler())}
  return {plugins:[react(),{name:'notefit-gemini',configureServer:attach,configurePreviewServer:attach}],base:'./'}
})
