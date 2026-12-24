// 빌드 시험. 임시 폴더에 아주 작은 게임을 만들어 합치고, 일부러 망가뜨려 빌드가 제대로 멈추는지 본다.
//   node tests/build.mjs
// 진짜 소스에 고칠 것이 있는지는 node web.mjs --check 가 말해 준다.
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Script } from 'node:vm'
import { gunzipSync } from 'node:zlib'
import { single } from '../build.mjs'
import { build, description, gather, globalNames, root, title } from '../web.mjs'
import { suite } from './kit.mjs'

const { test, finish } = suite('빌드')
const base = mkdtempSync(join(tmpdir(), 'k-ipsi-build-'))
let count = 0
const read = (...at) => readFileSync(join(...at), 'utf8')
const page = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta
      name="description"
      content="소스에만 있는 설명"
    />
    <title>소스 제목</title>
    <link rel="stylesheet" href="one.css" />
    <link rel="stylesheet" href="two.css" />
  </head>
  <body>
    <main id="book"><header><b>학부모 1회차</b></header><section id="paper" tabindex="-1"></section></main>
    <script src="words.js"></script>
    <script src="artlist.js"></script>
    <script src="art.js"></script>
    <script src="game.js"></script>
  </body>
</html>
`
const files = {
  'index.html': page,
  'one.css': "@font-face { font-family: a; src: url('assets/font.woff2') format('woff2'); }\n.a { color: red }\n",
  'two.css': '.a { color: blue; background: url("assets/town.webp") }\n.b { background: url(data:image/png;base64,AA) }\n',
  'words.js': "'use strict'\nconst first = '</script><!-- 글 -->'\nfunction hello() {\n  const inner = 1\n  return inner\n}\n",
  'artlist.js': "'use strict'\nconst extraArt = ['title']\n",
  'art.js': "'use strict'\nconst assets = ['town', 'cheer', ...extraArt]\n",
  'game.js': "'use strict'\nconst answer = () => first + hello() + Object.keys(packedArt).length\n",
  'card.webp': 'card',
  'assets/font.woff2': 'font',
  'assets/town.webp': 'town',
  'assets/cheer.webp': 'cheer',
  'assets/title.webp': 'title',
  'assets/LICENSE.txt': 'free -- font',
}
// 작은 게임 하나. change 에 적은 파일만 바꾸고, null 이면 지운다.
function game(change = {}) {
  const dir = join(base, 'game' + count++)
  mkdirSync(join(dir, 'assets'), { recursive: true })
  for (const [name, body] of Object.entries({ ...files, ...change })) if (body !== null) writeFileSync(join(dir, name), body)
  return { dir, out: join(dir, 'dist') }
}
// 빌드가 하는 말을 화면 대신 모은다.
function quiet(work) {
  const said = [],
    was = { log: console.log, warn: console.warn, error: console.error }
  for (const k of Object.keys(was)) console[k] = (...a) => said.push(a.join(' '))
  let error = null
  try {
    work()
  } catch (e) {
    error = e
  } finally {
    Object.assign(console, was)
  }
  return { error, said: said.join('\n') + (error ? '\n' + error.message : '') }
}
const make = (change, site = false) => {
  const g = game(change)
  return { ...g, ...quiet(() => build({ ...g, site })) }
}
// 멈춰야 하고, 까닭을 말해야 하고, 아무것도 쓰지 않아야 한다.
function refuses(change, ...words) {
  const r = make(change)
  assert(r.error, '멈추지 않았다')
  for (const word of words) assert(r.said.includes(word), `'${word}' 라는 말이 없다:\n${r.said}`)
  assert(!existsSync(r.out), '멈췄는데 파일을 남겼다')
}
const only = (dir, pattern) => {
  const found = readdirSync(dir).filter((f) => pattern.test(f))
  assert.equal(found.length, 1, pattern + ' ' + found)
  return found[0]
}
const times = (text, part) => text.split(part).length - 1

test('스타일 하나, 스크립트 하나로 순서대로 합친다', () => {
  const { dir, out, error } = make()
  assert.ifError(error)
  const css = read(out, only(out, /^game-[a-f0-9]{12}\.css$/)),
    js = read(out, only(out, /^game-[a-f0-9]{12}\.js$/)),
    html = read(out, 'index.html')
  assert(css.indexOf('color: red') < css.indexOf('color: blue'))
  const order = ['packedArt', 'const first', 'const extraArt', 'const assets', 'const answer'].map((w) => js.indexOf(w))
  assert(order.every((at, i) => at >= 0 && (!i || at > order[i - 1])), order.join())
  assert.equal(times(html, '<script'), 1)
  assert.equal(times(html, 'rel="stylesheet"'), 1)
  assert(html.includes(`<title>${title}</title>`) && !html.includes('소스 제목'))
  assert.equal(times(html, 'name="description"'), 1)
  assert(html.includes(description) && !html.includes('소스에만 있는 설명'))
  assert(!html.includes('hubLink') && !js.includes('serviceWorker'), '허브용 부분은 허브 빌드에만')
  assert.equal(read(dir, 'index.html'), page, '소스는 그대로다')
})
test('그림은 art.js 와 artlist.js 두 곳 것을 모두 싣고, 글꼴과 배경 그림의 길도 바꾼다', () => {
  const { out } = make()
  const js = read(out, only(out, /\.js$/)),
    packed = JSON.parse(/packedArt=(\{.*?\})/.exec(js)[1])
  assert.deepEqual(Object.keys(packed).sort(), ['cheer', 'title', 'town'])
  for (const path of Object.values(packed)) assert(existsSync(join(out, path)), path)
  const css = read(out, only(out, /\.css$/))
  for (const [, path] of css.matchAll(/url\((assets\/[^)]+)\)/g)) assert(existsSync(join(out, path)), path)
  assert(/url\(assets\/font-[a-f0-9]{12}\.woff2\)/.test(css) && css.includes('url(data:image/png'))
  // 표지 그림 하나만 미리 받고, 게임이 올 때까지 그것을 보여 준다.
  const html = read(out, 'index.html'),
    early = [...html.matchAll(/rel="preload" href="assets\/(\w+)-/g)].map((m) => m[1])
  assert.deepEqual(early, ['title'])
  assert(html.includes(`<img src="${packed.title}" data-art="title"`) && html.includes('data-view="start"'))
  assert(!read(make({ 'artlist.js': 'const extraArt = []\n' }).out, 'index.html').includes('data-view'))
})
test('허브 빌드에는 돌아가는 링크와 이 게임만의 앱(서비스 워커, 홈 화면 아이콘과 이름)이 있다', () => {
  const { out, error } = make({}, true)
  assert.ifError(error)
  const html = read(out, 'index.html')
  assert.equal(times(html, 'class="hubLink" href="../"'), 1)
  const js = read(out, only(out, /^game-.*\.js$/))
  assert(js.includes("serviceWorker.register('./sw.js')") && !js.includes("register('../sw.js')"))
  // hub/tests/site.mjs 도 이 모양 그대로 찾는다.
  for (const [tag, part] of [
    [/<link\b[^>]*\brel="manifest"[^>]*>/g, 'href="./manifest.webmanifest"'],
    [/<link\b[^>]*\brel="apple-touch-icon"[^>]*>/g, 'href="./icons/apple-touch-icon.png"'],
    [/<meta\b[^>]*\bname="apple-mobile-web-app-title"[^>]*>/g, 'content="학부모 1회차"'],
  ]) {
    const found = html.match(tag) || []
    assert.equal(found.length, 1, String(tag))
    assert(found[0].includes(part), found[0])
  }
  assert(existsSync(join(out, 'card.webp')) && html.includes('og:image'))
  const app = JSON.parse(read(out, 'manifest.webmanifest'))
  assert.deepEqual([app.name, app.start_url, app.scope, app.display, app.orientation], ['학부모 1회차', './?app', './', 'standalone', 'portrait'])
  for (const src of [...app.icons.map((i) => i.src), './icons/apple-touch-icon.png']) assert(existsSync(join(out, src)), src)
  // 서비스 워커가 부르는 파일은 다 있고, 빌드가 만든 해시 파일은 하나도 빠지지 않는다.
  const worker = read(out, 'sw.js'),
    [core, rest] = ['CORE', 'REST'].map((name) => JSON.parse(new RegExp(`^const ${name} = (.*)$`, 'm').exec(worker)[1])),
    made = [...readdirSync(out), ...readdirSync(join(out, 'assets')).map((f) => 'assets/' + f)].filter((f) => /-[a-f0-9]{12}\./.test(f))
  assert.equal(core[0], './')
  assert.deepEqual([...core.slice(1), ...rest].sort(), made.sort())
  assert(core.some((f) => f.includes('title')) && !rest.some((f) => /title|\.(?:js|css|woff2)$/.test(f)))
})
test('다시 빌드하면 예전 파일만 치우고, 남의 폴더에는 쓰지 않는다', () => {
  const g = game()
  quiet(() => build(g))
  const before = readdirSync(g.out)
  writeFileSync(join(g.out, 'memo.txt'), '남겨 둘 것')
  writeFileSync(join(g.dir, 'two.css'), '.a { color: green }\n')
  assert.ifError(quiet(() => build(g)).error)
  const after = readdirSync(g.out)
  assert.equal(after.filter((f) => f.startsWith('game-')).length, 2)
  assert(after.includes('memo.txt'))
  assert.notDeepEqual(after.filter((f) => f.endsWith('.css')), before.filter((f) => f.endsWith('.css')))
  const other = join(g.dir, 'other')
  mkdirSync(other)
  writeFileSync(join(other, 'photo.txt'), '남의 것')
  assert(quiet(() => build({ dir: g.dir, out: other })).error)
  assert.deepEqual(readdirSync(other), ['photo.txt'])
  assert(quiet(() => build({ dir: g.dir, out: g.dir })).error, '소스 폴더 위에 쓰려 했다')
})
test('두 파일이 같은 전역 이름을 만들면 이름과 두 자리를 함께 알려 준다', () => {
  refuses({ 'art.js': files['art.js'] + '\nconst first = 2\n' }, "'first'", 'words.js:2', 'art.js:4')
  // 함수끼리는 브라우저가 조용히 뒤엣것으로 덮어써서 더 위험하다.
  refuses({ 'game.js': files['game.js'] + 'function hello() {}\n' }, "'hello'", 'words.js:3', 'game.js:3')
  refuses({ 'game.js': files['game.js'] + 'const { a: hello, ...rest } = {}\n' }, "'hello'", 'words.js:3')
  refuses({ 'game.js': files['game.js'] + 'let packedArt = 1\n' }, "'packedArt'")
  refuses({ 'game.js': files['game.js'] + 'const top = 1\n' }, "'top'")
  // 함수 안의 이름은 겹쳐도 된다.
  assert.ifError(make({ 'game.js': files['game.js'] + 'const other = () => { const first = 1; return first }\n' }).error)
})
test('전역 이름만 골라낸다', () => {
  const names = globalNames(`'use strict'
    const { a, b: [c, ...d], e: { f = 1 } = {} } = {}, g = () => { const inside = 1 }
    let h; var i; function j(k) { var l } class M { n() {} }
    async function o() {} function* p() {}
    for (let q = 0; q < 1; q++) { let r } if (h) { var s; function t() {} }
    const text = 'const fake = 1', $u = 1, 한글 = 2 // const comment = 1`)
  assert.deepEqual(names.sort(), ['$u', 'M', 'a', 'c', 'd', 'f', 'g', 'h', 'i', 'j', 'o', 'p', 's', 'text', '한글'])
})
test('적어 둔 그림이 없으면 어느 목록의 무엇인지 말하고 멈춘다', () => {
  refuses({ 'artlist.js': "const extraArt = ['title', 'cards']\n" }, 'artlist.js', "'cards'", 'assets/cards.webp')
  refuses({ 'assets/cheer.webp': null }, 'art.js', "'cheer'")
  refuses({ 'artlist.js': "'use strict'\n" }, 'artlist.js', 'extraArt')
})
test('문법 오류와 웹에서 막히는 코드는 자리와 함께 알려 준다', () => {
  refuses({ 'game.js': "'use strict'\nconst ok = 1\nconst bad = (\n" }, 'game.js 4번째 줄')
  refuses({ 'game.js': "const a = '<button onclick=\"x()\">'\n" }, 'game.js 1번째 줄', 'on…=')
  refuses({ 'game.js': 'const cut = /(?<=[.]) /\n' }, 'game.js 1번째 줄', '뒤돌아보는 정규식')
  refuses({ 'two.css': '.a { color: red\n' }, 'two.css', '중괄호')
  refuses({ 'two.css': "@import 'x.css';\n" }, 'two.css', '@import')
  refuses({ 'two.css': '.a { background: url(assets/none.webp) }\n' }, 'two.css', 'assets/none.webp')
  refuses({ 'index.html': page.replace('"art.js"', '"words.js"') }, 'words.js', '두 번')
  refuses({ 'index.html': page.replace('<script src="game.js">', '<script defer src="game.js">') }, 'script')
})
test('빈 자리로 남은 파일은 괜찮고, 아예 없는 파일은 공개용 빌드만 막는다', () => {
  assert.ifError(make({ 'two.css': '', 'art.js': "const assets = ['town']\n", 'game.js': "'use strict'\n" }, true).error)
  const plain = make({ 'game.js': null })
  assert.ifError(plain.error)
  assert(plain.said.includes('game.js'))
  const site = make({ 'game.js': null }, true)
  assert(site.error && site.said.includes('game.js') && !existsSync(site.out))
})
test('한 파일로 만든 게임은 바깥 파일을 하나도 찾지 않는다', () => {
  const g = game(),
    file = join(g.dir, 'one.html')
  assert.ifError(quiet(() => single(file, g.dir)).error)
  const html = read(file)
  assert(!/\bsrc="|<link\b|url\(["']?assets/.test(html))
  // 스타일과 스크립트는 눌러 담겨 있고, 풀면 글 속의 닫는 태그까지 그대로다.
  const [art, unpack] = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]),
    [css, code] = gunzipSync(Buffer.from(/id="packed">([^<]*)</.exec(html)[1], 'base64')).toString().split('\0')
  new Script(unpack)
  assert(css.includes('data:font/woff2') && !/url\(["']?assets/.test(css))
  assert(code.startsWith("'use strict'"))
  assert.equal(new Script(art + '\n;\n' + code + '\n;answer()').runInNewContext(), '</script><!-- 글 -->13')
  assert(quiet(() => single(join(g.dir, 'index.html'), g.dir)).error, '소스 위에 쓰려 했다')
})
test('진짜 게임: 있는 파일을 모두 부르고, 버전과 설명이 갖춰져 있다', () => {
  const source = gather(root),
    pack = JSON.parse(read(root, 'package.json'))
  assert(/^\d+\.\d+\.\d+$/.test(pack.version), pack.version)
  assert(source.sheets.length >= 9 && source.scripts.length >= 33, `${source.sheets.length} / ${source.scripts.length}`)
  // 합친 묶음도 낱개와 같은 전역에서 돌아야 하므로, 모든 파일이 엄격 모드로 시작한다.
  const loose = source.scripts.filter((v) => v.body && !/^(\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*'use strict'/.test(v.body))
  assert.deepEqual(loose.map((v) => v.file), [])
  // 그림 이름이 실제 파일과 하나씩 맞는다.
  const pictures = readdirSync(join(root, 'assets')).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5))
  const idle = pictures.filter((name) => !source.art.includes(name))
  if (idle.length) console.log('    ! assets/ 에 있지만 목록에 없는 그림: ' + idle.join(', '))
})
rmSync(base, { recursive: true, force: true })
finish()
