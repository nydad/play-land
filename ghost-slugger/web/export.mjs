// Produce a static web edition from the verified single-file game.
// Run with node web/export.mjs from the project root. No asset transcoding.
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const dir = 'sites/ghost-slugger/dist'
const original = await fs.readFile('release/GhostSlugger.html', 'utf8')
const marker = '<script>const ART='
const start = original.indexOf(marker)
const end = original.indexOf('};', start)
const close = original.lastIndexOf('</script>')
assert(start > 0 && end > start && close > end)
const pictures = JSON.parse(original.slice(start + marker.length, end + 1))
const files = new Map()
function add(name, extension, contents) {
  const buf = Buffer.isBuffer(contents) ? contents : Buffer.from(contents)
  const hash = createHash('sha256').update(buf).digest('hex').slice(0, 12)
  const file = 'assets/' + name + '-' + hash + '.' + extension
  files.set(file, buf)
  return './' + file
}
for (const [key, uri] of Object.entries(pictures)) {
  assert.match(uri, /^data:image\/webp;base64,/)
  pictures[key] = add(key, 'webp', Buffer.from(uri.split(',')[1], 'base64'))
}
let frame = original.slice(0, start)
frame = frame.replace(/data:font\/(ttf|woff2);base64,([A-Za-z0-9+/=]+)/g, (_, ext, source) =>
  add(ext === 'ttf' ? 'black-han' : 'galmuri', ext, Buffer.from(source, 'base64'))
)
const game = 'const ART=' + JSON.stringify(pictures) + original.slice(end + 1, close)
const js = add('game', 'js', game)
const loading = await fs.readFile('web/loading.html', 'utf8')
const markup = loading
  .replaceAll('@@POSTER@@', pictures.poster)
  .replaceAll('@@COUNT@@', String(Object.keys(pictures).length))
const html =
  frame
    .replace(
      '<head>',
      `<head>
<meta name="description" content="심야의 서울에서 사라진 언니를 쫓는 단비의 한국 설화 액션 로그라이트. 아케이드와 오늘의 도전을 즐기는 솔로 게임.">
<link rel="preload" as="image" fetchpriority="high" href="${pictures.poster}">`
    )
    .replace(/<div id="boot">[^<]*<\/div>/, () => markup) +
  `<script src="${js}"></script>` +
  original.slice(close + 9)
assert.ok(!html.includes('@@') && !html.includes('data:font') && html.includes('id="web-progress"'))
files.set('index.html', Buffer.from(html))
await fs.mkdir(path.join(dir, 'assets'), { recursive: true })
for (const [name, data] of files) await fs.writeFile(path.join(dir, name), data)
for (const name of await fs.readdir(path.join(dir, 'assets'))) {
  if (!files.has('assets/' + name) && /^[a-z0-9-]+-[0-9a-f]{12}\.(webp|woff2|ttf|js)$/.test(name))
    await fs.unlink(path.join(dir, 'assets', name))
}
const bytes = [...files.values()].map((b) => b.length)
console.log(
  files.size,
  'files. Web total',
  bytes.reduce((n, v) => n + v, 0),
  'bytes. Entry',
  Buffer.byteLength(html),
  'largest',
  Math.max(...bytes)
)
