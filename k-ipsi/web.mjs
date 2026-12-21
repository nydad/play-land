// Static assets only. Hub links and registration belong only to the Play Land build.
import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve, basename } from 'node:path'
import { Script } from 'node:vm'
const root = dirname(fileURLToPath(import.meta.url))
const read = (file) => readFileSync(resolve(root, file))
const text = (file) => read(file).toString('utf8')
const arg = process.argv.indexOf('--outDir')
if (arg !== -1 && !process.argv[arg + 1]) throw Error('--outDir requires a folder')
const out = resolve(arg === -1 ? resolve(root, 'dist') : process.argv[arg + 1])
if (out === root || basename(out).startsWith('.')) throw Error('Choose an output folder')
const site = process.env.PLAY_LAND_SITE === '1'
const name = 'K-입시 · Road to Univ'
const description =
  '초3 첫 합창부터 수능과 원서까지. 아이가 원하는 일과 우리 집의 시간, 돈, 마음을 살피는 한 달 한 턴의 가족 육성 게임.'
const output = new Map()
const hashed = (file, body) => {
  const key = createHash('sha256').update(body).digest('hex').slice(0, 12)
  const path = file.replace(/\.(\w+)$/, '-' + key + '.$1')
  output.set(path, body)
  return path
}
const sheet = text('style.css').replace(
  /url\(\s*["']?(assets\/[\w.-]+\.woff2)["']?\s*\)/g,
  (_, path) => 'url(' + hashed(path, read(path)) + ')',
)
const css = hashed('game.css', sheet)
const names = JSON.parse(
  text('art.js')
    .match(/const assets\s*=\s*(\[[^\]]+\])/)[1]
    .replaceAll("'", '"')
    .replace(/,\s*\]/, ']'),
)
const images = Object.fromEntries(
  names.map((name) => {
    const file = 'assets/' + name + '.webp'
    return [name, hashed(file, read(file))]
  }),
)
output.set('assets/LICENSE.txt', read('assets/LICENSE.txt'))
output.set('card.webp', read('card.webp'))
const sources = ["'use strict';\nconst packedArt=" + JSON.stringify(images)]
let page = text('index.html').replace(/ *<script src="([\w-]+\.js)"><\/script>\s*\n/g, (_, file) => {
  sources.push(text(file))
  return ''
})
if (sources.length < 15 || /<script /.test(page)) throw Error('Game scripts are incomplete')
if (site)
  sources.push(`
if (isSecureContext && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load',()=>navigator.serviceWorker.register('../sw.js').catch(()=>{}),{once:true})
}`)
const bundle = sources.join('\n;\n')
new Script(bundle)
const js = hashed('game.js', bundle)
page = page
  .replace('href="style.css"', 'href="' + css + '"')
  .replace('</body>', '  <script src="' + js + '"></script>\n  </body>')
  .replace(
    /<title>.*?<\/title>/,
    `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'" />
    <title>${name}</title>
    <meta name="description" content="${description}" />
    <link rel="preload" href="${images.town}" as="image" />
    <link rel="preload" href="${images.family}" as="image" />
    <link rel="preload" href="${images.cheer}" as="image" />
    <link rel="author" href="./assets/LICENSE.txt" title="글꼴 이용 조건" />`,
  )
if (site) {
  page = page
    .replace(
      '</head>',
      `  <meta property="og:type" content="website" />
    <meta property="og:locale" content="ko_KR" />
    <meta property="og:site_name" content="play land" />
    <meta property="og:title" content="${name}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="https://nydad.github.io/play-land/k-ipsi/" />
    <meta property="og:image" content="https://nydad.github.io/play-land/k-ipsi/card.webp" />
    <meta property="og:image:alt" content="봄 캠퍼스 앞의 두 학생과 K-입시 로고" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="apple-mobile-web-app-title" content="play land" />
    <link rel="icon" href="../icon.svg" type="image/svg+xml" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
  </head>`,
    )
    .replace(
      '<header>',
      '<header>\n        <a class="hubLink" href="../" aria-label="play land 게임 목록">← play land</a>',
    )
}
output.set('index.html', page)
if (existsSync(out) && readdirSync(out).length) {
  const old = resolve(out, 'index.html')
  if (!existsSync(old) || !readFileSync(old, 'utf8').includes('<title>' + name + '</title>'))
    throw Error('Output must be empty or an earlier game build')
  for (const file of readdirSync(out))
    if (/^game-[a-f0-9]{12}\.(css|js)$/.test(file)) rmSync(resolve(out, file))
  if (existsSync(resolve(out, 'assets')))
    for (const file of readdirSync(resolve(out, 'assets')))
      if (/^[\w-]+-[a-f0-9]{12}\.(woff2|webp)$/.test(file)) rmSync(resolve(out, 'assets', file))
}
mkdirSync(resolve(out, 'assets'), { recursive: true })
let bytes = 0
for (const [path, body] of output) {
  writeFileSync(resolve(out, path), body)
  bytes += Buffer.byteLength(body)
}
console.log(`${name} · ${output.size} files · ${(bytes / 1048576).toFixed(2)} MiB · ${out}`)
