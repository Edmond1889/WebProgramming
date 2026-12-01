// Call with a temporary working directory so the API opens a separate SQLite DB.
import http from 'node:http'
import next from 'next'
import { fileURLToPath } from 'node:url'

const app = next({ dev: false, dir: fileURLToPath(new URL('../', import.meta.url)) })
await app.prepare()
const server = http.createServer(app.getRequestHandler())
server.listen(0, '127.0.0.1', () => process.send(server.address().port))
