// 파일 하나로 열 수 있는 게임을 만든다. 그림, 글꼴, 스타일, 스크립트를 전부 한 HTML 안에 넣는다.
//   node build/single.mjs [결과.html]   기본은 지금 폴더의 hakbumo.html
// 파일이 25MB 를 넘지 않게, 글로 된 스타일과 스크립트는 눌러 담고 열 때 브라우저가 푼다.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { description, direct, gather, plainUrls, report, root, run, shell, swap, title } from './web.mjs'

const types = { woff2: 'font/woff2', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml' }
// 풀리기 전까지 보이는 화면
const wait = `html{background:#23243f}body{visibility:hidden}noscript{visibility:visible;color:#fff}
html::before{content:'게임을 불러오고 있어요';position:fixed;inset:45% 0 auto;text-align:center;color:#fff;font:16px sans-serif}`
// 눌러 담은 스타일과 스크립트를 풀어 넣는다. 이 코드만 눌리지 않은 채 들어간다.
const unpack = `(async () => {
  const bytes = Uint8Array.from(atob(document.querySelector('#packed').textContent), (c) => c.charCodeAt(0))
  const plain = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const [css, code] = (await new Response(plain).text()).split('\\0')
  const style = document.createElement('style'), script = document.createElement('script')
  style.textContent = css
  script.textContent = code
  document.querySelector('#wait').replaceWith(style)
  document.body.append(script)
})().catch(() => {
  document.querySelector('#wait')?.remove()
  document.body.innerHTML = '<p style="padding:24px;color:#fff">브라우저가 오래되어 열 수 없어요. 새 브라우저로 열어 주세요.</p>'
})`

export function single(destination, dir = root) {
  if (destination === resolve(dir, 'index.html')) throw Error('소스 index.html 위에는 쓸 수 없다.')
  const source = gather(dir)
  const data = (file) =>
    'data:' + types[file.split('.').at(-1)] + ';base64,' + readFileSync(resolve(dir, file)).toString('base64')
  report(source)
  if (source.problems.length) throw Error(`고칠 것이 ${source.problems.length}가지 있어 멈췄다.`)
  const css = source.sheets
    .map(plainUrls)
    .join('\n')
    .replace(/url\(\s*(["']?)(assets\/[^"')]+)\1\s*\)/g, (_, __, file) => 'url(' + data(file) + ')')
  const art = Object.fromEntries(source.art.map((name) => [name, data('assets/' + name + '.webp')]))
  // 그림 묶음이 먼저 있어야 art.js 가 파일을 찾지 않는다. 나머지는 index.html 에 적힌 순서 그대로다.
  const code = "'use strict'\n;\n" + source.scripts.map((v) => v.body).join('\n;\n'),
    packed = gzipSync(css + '\0' + code, { level: 9 })
  const scripts = [
    '<script>const packedArt=' + JSON.stringify(art) + '</script>',
    '<script type="text/plain" id="packed">' + packed.toString('base64') + '</script>',
    '<script>' + unpack + '</script>',
  ]
  let html = swap(
    shell(source.page),
    /<title>.*?<\/title>/,
    `<title>${title}</title>\n    <meta name="description" content="${description}" />\n    <style id="wait">${wait}</style>`,
  )
  html = swap(
    html,
    /<\/body>/,
    scripts.join('\n') +
      '\n<!--\n' +
      readFileSync(resolve(dir, 'assets/LICENSE.txt'), 'utf8').replaceAll('--', '==') +
      '\n-->\n</body>',
  )
  if (!css.includes('data:font/woff2') || /<script\b[^>]*\bsrc=|<link\b[^>]*\bhref=|url\(\s*["']?assets\//.test(css + html))
    throw Error('파일 하나에 담기지 않은 그림이나 글꼴이 있다.')
  writeFileSync(destination, html)
  console.log('한 파일로 만들었다 ·', destination, '·', (Buffer.byteLength(html) / 1048576).toFixed(2), 'MiB')
  return destination
}
if (direct(import.meta.url)) run(() => single(resolve(process.argv[2] || 'hakbumo.html')))
