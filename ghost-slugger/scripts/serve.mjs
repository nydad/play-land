// Serves dist/ on http://localhost:5317 for a quick look at the built game.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const port = +(process.env.PORT || 5317)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.js': 'text/javascript',
  '.webmanifest': 'application/manifest+json',
}
http
  .createServer((req, res) => {
    const f = path.join(DIST, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'))
    if (!f.startsWith(DIST) || !fs.existsSync(f)) return res.writeHead(404).end('not found')
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
    fs.createReadStream(f).pipe(res)
  })
  .listen(port, () => console.log(`http://localhost:${port}/`))
