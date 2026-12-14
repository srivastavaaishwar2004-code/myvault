import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { start } from './chain.mjs'

const app = await start()
const html = readFileSync(new URL('./index.html',import.meta.url))
const host = '127.0.0.1:4317'
let busy = false
createServer(async (req,res) => {
  res.setHeader('Cache-Control','no-store')
  if (req.headers.host !== host) return res.writeHead(403).end()
  if (req.url === '/' && req.method === 'GET')
    return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html)
  if (req.url !== '/api') return res.writeHead(404).end()
  res.setHeader('Content-Type','application/json')
  if (busy) return res.writeHead(409).end(JSON.stringify({error:'Try again after the current transaction.'}))
  busy = true
  try {
    if (req.method === 'POST') {
      if (req.headers.origin !== 'http://'+host || req.headers['content-type'] !== 'application/json')
        return res.writeHead(403).end()
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 5000) throw Error('Request too large.')
      }
      await app.run(JSON.parse(body))
    } else if (req.method !== 'GET') return res.writeHead(405).end()
    res.end(JSON.stringify(await app.state()))
  } catch (err) {
    res.writeHead(400).end(JSON.stringify({error:err.code ? 'Transaction rejected. Refresh and check the role and task status.' : err.message}))
  } finally { busy = false }
}).listen(4317,'127.0.0.1',()=>console.log('Open http://'+host))
