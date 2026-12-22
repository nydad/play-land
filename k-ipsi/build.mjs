// 파일 하나로 열 수 있는 게임을 만든다. 그림, 글꼴, 스타일, 스크립트를 전부 한 HTML 안에 넣는다.
//   node build.mjs [결과.html]   기본은 지금 폴더의 K-ipsi.html
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { description, direct, gather, report, root, run, shell, swap, title } from './web.mjs'

const types = { woff2: 'font/woff2', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml' }
// 스크립트 안의 글에 닫는 태그나 HTML 주석이 있어도 페이지가 거기서 끊기지 않게 한다.
const inline = (body) => '<script>' + body.replace(/<\/(script)/gi, '<\\/$1').replaceAll('<!--', '<\\!--') + '</script>'

export function single(destination, dir = root) {
  if (destination === resolve(dir, 'index.html')) throw Error('소스 index.html 위에는 쓸 수 없다.')
  const source = gather(dir)
  const data = (file) =>
    'data:' + types[file.split('.').at(-1)] + ';base64,' + readFileSync(resolve(dir, file)).toString('base64')
  report(source)
  if (source.problems.length) throw Error(`고칠 것이 ${source.problems.length}가지 있어 멈췄다.`)
  const css = source.sheets
    .map((v) => v.body)
    .join('\n')
    .replace(/url\(\s*(["']?)(assets\/[^"')]+)\1\s*\)/g, (_, __, file) => 'url(' + data(file) + ')')
  const art = Object.fromEntries(source.art.map((name) => [name, data('assets/' + name + '.webp')]))
  // 그림 묶음이 먼저 있어야 art.js 가 파일을 찾지 않는다. 나머지는 index.html 에 적힌 순서 그대로다.
  const scripts = [{ body: 'const packedArt=' + JSON.stringify(art) }, ...source.scripts].map((v) => inline(v.body))
  let html = swap(
    shell(source.page),
    /<title>.*?<\/title>/,
    `<title>${title}</title>\n    <meta name="description" content="${description}" />\n    <style>${css}</style>`,
  )
  html = swap(
    html,
    /<\/body>/,
    scripts.join('\n') +
      '\n<!--\n' +
      readFileSync(resolve(dir, 'assets/LICENSE.txt'), 'utf8').replaceAll('--', '==') +
      '\n-->\n</body>',
  )
  if (!html.includes('data:font/woff2') || /<script\b[^>]*\bsrc=|<link\b[^>]*\bhref=|url\(\s*["']?assets\//.test(html))
    throw Error('파일 하나에 담기지 않은 그림이나 글꼴이 있다.')
  writeFileSync(destination, html)
  console.log('한 파일로 만들었다 ·', destination, '·', (Buffer.byteLength(html) / 1048576).toFixed(2), 'MiB')
  return destination
}
if (direct(import.meta.url)) run(() => single(resolve(process.argv[2] || 'K-ipsi.html')))
