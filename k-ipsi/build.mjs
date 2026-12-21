import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { Script } from 'node:vm'
const here = dirname(fileURLToPath(import.meta.url))
const text = (file) => readFileSync(resolve(here, file), 'utf8')
const data = (file, type) =>
  'data:' + type + ';base64,' + readFileSync(resolve(here, file)).toString('base64')
const css = text('style.css').replace(
  /url\(\s*["']?(assets\/[\w.-]+\.woff2)["']?\s*\)/g,
  (_, file) => 'url(' + data(file, 'font/woff2') + ')',
)
let html = text('index.html').replace(
  /<link rel="stylesheet" href="style\.css"\s*\/?>/,
  () => '<style>' + css + '</style>',
)
// 소스에 적은 순서대로 포함한다. 잘못된 파일 이름이나 외부 의존성이 남으면 빌드에 실패한다.
const sources = []
html = html.replace(/<script src="([\w-]+\.js)"><\/script>/g, (_, file) => {
  let script = text(file)
  sources.push(script)
  if (file === 'art.js') {
    const names = JSON.parse(
      script
        .match(/const assets\s*=\s*(\[[^\]]+\])/)[1]
        .replaceAll("'", '"')
        .replace(/,\s*\]/, ']'),
    )
    const atlas = Object.fromEntries(names.map((n) => [n, data('assets/' + n + '.webp', 'image/webp')]))
    script = 'const packedArt=' + JSON.stringify(atlas) + ';\n' + script
  }
  return '<script>' + script.replaceAll('</script>', '<\\/script>') + '</script>'
})
if (
  !sources.length ||
  !html.includes('const packedArt=') ||
  !html.includes('data:font/woff2') ||
  /<script\b[^>]*\bsrc=|<link\b[^>]*\bhref=|url\(\s*["']?assets\//.test(html)
)
  throw Error('단일 파일에 포함되지 않은 자산이 있습니다.')
// 스크립트 간에 최상위 식별자가 충돌하는 경우도 확인한다.
new Script(sources.join('\n;\n'))
html = html.replace(
  '</body>',
  () => '<!--\n' + text('assets/LICENSE.txt').replaceAll('--', '==') + '\n-->\n</body>',
)
const destination = resolve(process.argv[2] || 'K-ipsi.html')
if (destination === resolve(here, 'index.html'))
  throw Error('출력 파일에 소스 index.html을 지정할 수 없습니다.')
writeFileSync(destination, html)
console.log('단일 파일 생성 완료', destination, Buffer.byteLength(html), 'bytes')
