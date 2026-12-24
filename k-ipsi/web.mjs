// 웹에 올릴 파일을 만든다.
//   node web.mjs [--outDir 폴더]   폴더(기본 dist/)에 index.html, game-해시.css, game-해시.js, 그림과 글꼴을 쓴다
//   node web.mjs --check           아무것도 쓰지 않고 소스만 검사한다
// 허브로 돌아가는 링크와 오프라인 저장은 play land 빌드(PLAY_LAND_SITE=1)에만 들어간다.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createContext, runInContext, runInNewContext, Script } from 'node:vm'

export const root = dirname(fileURLToPath(import.meta.url))
const { version } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
export const title = '학부모 1회차 · 대학 가는 길 8년'
export const description =
  '초등학교 5학년부터 대학 원서를 쓸 때까지, 한국 학부모가 되어 아이를 키우는 게임. 세 달마다 방향을 정하면 그사이에 여러 일이 생겨요.'

// 홈 화면에 붙이는 이 게임만의 앱. 시작 주소의 ?app 으로 허브 앱 안에서 열린 것과 구별한다(keepsafe.js).
const short = '학부모 1회차'
export const manifest = {
  id: './',
  name: short,
  short_name: short,
  description,
  lang: 'ko',
  start_url: './?app',
  scope: './',
  display: 'standalone',
  orientation: 'portrait',
  theme_color: '#262340',
  background_color: '#262340',
  categories: ['games'],
  icons: ['any', 'maskable'].flatMap((purpose) =>
    [192, 512].map((n) => ({ src: `./icons/${purpose === 'any' ? 'icon' : purpose}-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose })),
  ),
}
// 웹에 올린 판에만 들어가는 조각은 늘 이 폴더의 것을 쓴다.
const own = (file) => readFileSync(resolve(root, file), 'utf8')

// 꼭 한 번 있어야 하는 자리를 바꾼다. 없거나 둘이면 조용히 지나가지 않고 멈춘다.
export function swap(html, pattern, to) {
  const found = html.match(new RegExp(pattern.source, pattern.flags.replace('g', '') + 'g')) || []
  if (found.length !== 1) throw Error(`index.html 에 ${pattern.source} 자리가 ${found.length}곳이다. 한 곳이어야 한다.`)
  return html.replace(pattern, () => to)
}

// 파일 하나가 전역에 만드는 이름을 자바스크립트 엔진에게 직접 물어본다.
// 첫 줄에서 멈추게 한 채 빈 방에 들여놓고, 낱말을 새로 선언해 보아 이미 있다고 하는 것만 모은다.
const reserved = new Set(
  `await break case catch class const continue debugger default delete do else enum export extends false finally
  for function if implements import in instanceof interface let new null package private protected public return
  static super switch this throw true try typeof var void while with yield
  undefined NaN Infinity eval arguments`.split(/\s+/),
)
const strictStart = /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*(['"])use strict\1/
export function globalNames(source) {
  const room = createContext(Object.create(null))
  // 엄격 모드 파일은 엄격 모드로 물어야 블록 안의 함수가 전역으로 잡히지 않는다.
  try {
    runInContext((strictStart.test(source) ? "'use strict';" : '') + 'throw 0;\n' + source, room)
  } catch (e) {
    if (e !== 0) throw e
  }
  const found = new Set(Object.getOwnPropertyNames(room))
  const words = new Set(source.match(/[\p{ID_Start}$_][\p{ID_Continue}$]*/gu) || [])
  let left = [...words].filter((w) => !reserved.has(w) && !found.has(w))
  while (left.length) {
    try {
      runInContext('let ' + left.join() + ';', room)
      break
    } catch (e) {
      const name = /Identifier '(.+)' has already been declared/.exec(e.message)?.[1]
      if (!name) throw e
      found.add(name)
      left = left.filter((w) => w !== name)
    }
  }
  return [...found]
}
// 이름이 몇째 줄에서 생기는지. 못 찾으면 처음 나온 줄을 알려 준다.
function lineOf(source, name) {
  const word = name.replace(/[$]/g, '\\$&'),
    lines = source.split('\n')
  const declared = new RegExp(`^(?:async )?(?:const|let|var|class|function\\*?) +${word}(?![\\p{ID_Continue}$])`, 'u')
  const either = new RegExp(`(?<![\\p{ID_Continue}$.])${word}(?![\\p{ID_Continue}$])`, 'u')
  const at = [declared, either].map((r) => lines.findIndex((l) => r.test(l))).find((i) => i >= 0)
  return (at ?? 0) + 1
}
const joinNames = (list) => list.join(', ')
function checkScripts(scripts) {
  const problems = [],
    owners = new Map([['packedArt', ['빌드가 만드는 그림 묶음']]])
  for (const { file, body } of scripts) {
    try {
      new Script(body, { filename: file })
    } catch (e) {
      const line = new RegExp(file.replace('.', '\\.') + ':(\\d+)').exec(e.stack)?.[1]
      problems.push(`${file} ${line ? line + '번째 줄' : ''} 문법 오류: ${e.message}`)
      continue
    }
    for (const name of globalNames(body)) owners.set(name, [...(owners.get(name) || []), `${file}:${lineOf(body, name)}`])
    // 내용 보안 규칙(CSP) 때문에 태그 안에 적은 onclick 은 올린 뒤에만 조용히 죽는다.
    body.split('\n').forEach((line, i) => {
      if (/[\s"'`]on[a-z]+=\\?["']/.test(line))
        problems.push(`${file} ${i + 1}번째 줄: 태그 안의 on…= 속성은 웹 빌드에서 막힌다. addEventListener 를 쓴다.`)
      // 한 파일로 합치므로, 못 읽는 정규식 하나에 게임이 통째로 안 열린다.
      if (/\(\?<[=!]/.test(line))
        problems.push(`${file} ${i + 1}번째 줄: 뒤돌아보는 정규식 (?<= (?<! 은 iOS 16.3 까지의 사파리가 읽지 못한다.`)
    })
  }
  for (const [name, files] of owners) {
    if (files.length > 1) problems.push(`전역 이름 '${name}' 이 겹친다: ${joinNames(files)}`)
    if (['window', 'document', 'location', 'top'].includes(name))
      problems.push(`전역 이름 '${name}' 은 브라우저가 이미 쓰고 있어 새로 만들 수 없다: ${joinNames(files)}`)
  }
  return problems
}

const urlPattern = /url\(\s*(["']?)([^"')]+)\1\s*\)/g
const outsideUrl = (path) => !/^(data:|#)/.test(path)
function checkSheets(sheets, dir) {
  const problems = []
  for (const { file, body } of sheets) {
    // 괄호 하나가 덜 닫히면 뒤에 붙는 다른 파일의 모양까지 무너진다.
    const plain = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""')
    if (plain.includes('/*')) problems.push(`${file}: 주석이 닫히지 않았다.`)
    const open = plain.split('{').length - 1,
      close = plain.split('}').length - 1
    if (open !== close) problems.push(`${file}: 중괄호가 맞지 않는다. 여는 것 ${open}개, 닫는 것 ${close}개.`)
    if (/@import\b/.test(plain)) problems.push(`${file}: @import 는 합치면 먹지 않는다. index.html 에 적는다.`)
    for (const [, , path] of body.matchAll(urlPattern))
      if (outsideUrl(path) && !(path.startsWith('assets/') && existsSync(resolve(dir, path))))
        problems.push(`${file}: ${path} 파일이 없다. 그림과 글꼴은 assets/ 에 둔다.`)
  }
  return problems
}

// 그림 이름은 art.js 의 assets 와 artlist.js 의 extraArt 두 곳에 적혀 있다.
function listArt(dir, problems) {
  const names = new Map(),
    list = (file, name, room) => {
      const source = existsSync(resolve(dir, file)) ? readFileSync(resolve(dir, file), 'utf8') : ''
      const literal = new RegExp(`const ${name}\\s*=\\s*(\\[[^\\]]*\\])`).exec(source)?.[1]
      try {
        return [...runInNewContext(literal, room)]
      } catch {
        problems.push(`${file}: const ${name} = ['이름', …] 꼴의 그림 목록을 찾지 못했다.`)
        return []
      }
    }
  const extraArt = list('artlist.js', 'extraArt', {})
  for (const name of list('art.js', 'assets', { extraArt })) names.set(name, 'art.js 의 assets')
  for (const name of extraArt) names.set(name, 'artlist.js 의 extraArt')
  for (const [name, where] of names)
    if (!existsSync(resolve(dir, 'assets', name + '.webp')))
      problems.push(`${where} 에 '${name}' 이 적혀 있는데 assets/${name}.webp 파일이 없다.`)
  return [...names.keys()]
}

// 소스를 index.html 에 적힌 순서대로 모으고 검사한다. 고칠 것은 하나씩이 아니라 한꺼번에 알려 준다.
export function gather(dir = root) {
  const page = readFileSync(resolve(dir, 'index.html'), 'utf8'),
    problems = [],
    missing = []
  const load = (pattern) =>
    [...page.matchAll(pattern)].map(([, file]) => {
      if (existsSync(resolve(dir, file))) return { file, body: readFileSync(resolve(dir, file), 'utf8') }
      missing.push(file)
      return { file, body: '' }
    })
  const sheets = load(/<link rel="stylesheet" href="([\w-]+\.css)"\s*\/?>/g),
    scripts = load(/<script src="([\w-]+\.js)"><\/script>/g),
    listed = [...sheets, ...scripts].map((v) => v.file)
  const twice = listed.filter((file, i) => listed.indexOf(file) !== i)
  if (twice.length) problems.push(`index.html 에 두 번 적힌 파일: ${joinNames(twice)}`)
  if (!sheets.length || !scripts.length) problems.push('index.html 에서 스타일시트나 스크립트를 찾지 못했다.')
  problems.push(...checkScripts(scripts), ...checkSheets(sheets, dir))
  const art = listArt(dir, problems)
  // 낱개로는 멀쩡해도 합쳤을 때 깨지는 경우까지 마지막으로 확인한다.
  if (!problems.length) new Script("'use strict';\nconst packedArt={}\n;\n" + scripts.map((v) => v.body).join('\n;\n'))
  const spare = readdirSync(dir).filter((file) => /\.(js|css)$/.test(file) && !listed.includes(file))
  return { page, sheets, scripts, art, problems, missing, spare }
}
// 태그를 걷어 낸 껍데기. 다른 모양으로 적힌 태그가 남으면 빌드가 놓친 파일이 있다는 뜻이다.
export function shell(page) {
  const bare = page
    .replace(/ *<link rel="stylesheet" href="[\w-]+\.css"\s*\/?>\s*?\n/g, '')
    .replace(/ *<script src="[\w-]+\.js"><\/script>\s*?\n/g, '')
  if (/<script\b|rel="stylesheet"/.test(bare)) throw Error('index.html 에 빌드가 읽지 못한 script 나 stylesheet 가 남았다.')
  return swap(bare, / *<meta\s+name="description"[^>]*>\s*?\n/, '')
}
export function report({ problems, missing, spare }) {
  if (missing.length) console.warn('! 아직 없는 파일을 빈 자리로 두었다: ' + joinNames(missing))
  if (spare.length) console.warn('! index.html 이 부르지 않는 파일: ' + joinNames(spare))
  for (const line of problems) console.error('✕ ' + line)
}

export function build({ dir = root, out = resolve(root, 'dist'), site = false } = {}) {
  if (out === dir || basename(out).startsWith('.')) throw Error('결과를 담을 다른 폴더를 정한다.')
  const source = gather(dir)
  // 빈 채로 두기로 한 파일은 괜찮지만, 아예 없는 파일이 있는 게임을 공개해서는 안 된다.
  if (site && source.missing.length) source.problems.push('없는 파일이 있어 공개용 빌드를 만들지 않는다: ' + joinNames(source.missing))
  report(source)
  if (source.problems.length) throw Error(`고칠 것이 ${source.problems.length}가지 있어 빌드를 멈췄다.`)

  const output = new Map(),
    raw = (file) => readFileSync(resolve(dir, file))
  const hashed = (file, body) => {
    const key = createHash('sha256').update(body).digest('hex').slice(0, 12)
    const path = file.replace(/\.(\w+)$/, '-' + key + '.$1')
    output.set(path, body)
    return path
  }
  const css = hashed(
    'game.css',
    source.sheets
      .map(({ file, body }) => `/* ${file} */\n` + body)
      .join('\n')
      .replace(urlPattern, (whole, _, path) => (outsideUrl(path) ? 'url(' + hashed(path, raw(path)) + ')' : whole)),
  )
  const images = Object.fromEntries(
    source.art.map((name) => ['assets/' + name + '.webp', name]).map(([file, name]) => [name, hashed(file, raw(file))]),
  )
  output.set('assets/LICENSE.txt', raw('assets/LICENSE.txt'))
  output.set('card.webp', raw('card.webp'))
  const parts = ["'use strict';\nconst packedArt=" + JSON.stringify(images), ...source.scripts.map((v) => v.body)]
  // 오프라인 저장은 이 게임 폴더만 다룬다. 허브의 다른 게임은 허브에서 연 사람만 받는다.
  if (site) parts.push(own('pwa/open.js'))
  const bundle = parts.join('\n;\n')
  new Script(bundle)
  const js = hashed('game.js', bundle)
  let page = shell(source.page)
  page = swap(page, /<\/body>/, '  <script src="' + js + '"></script>\n  </body>')
  page = swap(
    page,
    /<title>.*?<\/title>/,
    `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'" />
    <meta name="game-version" content="${version}"${site ? ' data-live' : ''} />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="stylesheet" href="${css}" />
    <link rel="author" href="./assets/LICENSE.txt" title="글꼴 이용 조건" />`,
  )
  if (images.title) {
    // 게임이 다 오기 전에 표지부터 보여 준다. 시작 화면(start.css)의 모양을 그대로 써서 뜰 때 이어진다.
    // 이때는 굵은 글꼴만 쓰므로 나머지 글꼴이 게임과 회선을 나눠 갖지 않는다.
    page = swap(
      page,
      /^(?= *<link rel="stylesheet")/m,
      `    <link rel="preload" href="${images.title}" as="image" fetchpriority="high" />
    <style>
      .st-hello:only-child img { animation-play-state: paused }
      .st-dawn + .st-hello { opacity: 1; transition: none }
      .st-wait { position: absolute; left: 24px; bottom: 24px; margin: 0; padding: 6px 14px 8px; background: #2a1b33; color: #fff4d7; font: 700 16px/1.4 Gal, monospace }
      noscript { position: fixed; z-index: 9; inset: 0 0 auto; padding: 12px; background: #fff4d7 }
    </style>
`,
    )
    page = swap(page, /<main id="book">/, '<main id="book" data-view="start">')
    page = swap(
      page,
      /(?<=<section id="paper"[^>]*>)(?=<\/section>)/,
      `<div class="st"><div class="st-world"><div class="st-year st-hello on"><img src="${images.title}" data-art="title" alt="" /></div></div><p class="st-wait">게임을 불러오고 있어요</p></div>`,
    )
  }
  if (site) {
    page = swap(
      page,
      /<\/head>/,
      `  <meta property="og:type" content="website" />
    <meta property="og:locale" content="ko_KR" />
    <meta property="og:site_name" content="play land" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="https://nydad.github.io/play-land/k-ipsi/" />
    <meta property="og:image" content="https://nydad.github.io/play-land/k-ipsi/card.webp" />
    <meta property="og:image:alt" content="벚꽃 핀 학교 가는 길, 아이의 가방 끈을 고쳐 매 주는 부모의 손과 학부모 1회차 로고" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="${short}" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black" />
    <link rel="icon" href="./icons/icon-48.png" type="image/png" sizes="48x48" />
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" />
  </head>`,
    )
    page = swap(
      page,
      /<header>/,
      '<header>\n        <a class="hubLink" href="../" aria-label="play land 게임 목록">← play land</a>',
    )
  }
  output.set('index.html', page)
  if (site) {
    for (const file of readdirSync(resolve(root, 'icons'))) output.set('icons/' + file, readFileSync(resolve(root, 'icons', file)))
    output.set('manifest.webmanifest', JSON.stringify(manifest, null, 2) + '\n')
    // 첫 화면에 꼭 있어야 하는 것과, 게임이 부를 때 담을 그림을 나눠 적어 준다. 글꼴 이용 조건과 표지는 담지 않는다.
    const listed = [...output.keys()].filter((path) => /-[a-f0-9]{12}\.\w+$/.test(path)),
      art = new Set(Object.values(images).filter((path) => path !== images.title)),
      fill = (text, name, list) => swap(text, new RegExp(`^const ${name} = .*$`, 'm'), `const ${name} = ${JSON.stringify(list)}`)
    let worker = fill(own('pwa/sw.js'), 'CORE', ['./', ...listed.filter((path) => !art.has(path))])
    worker = fill(worker, 'REST', [...art])
    new Script(worker)
    output.set('sw.js', `// ${short} ${version} (web.mjs)\n` + worker)
  }

  // 빈 폴더이거나 이 게임의 예전 빌드일 때만 쓴다. 엉뚱한 폴더의 파일은 건드리지 않는다.
  if (existsSync(out) && readdirSync(out).length) {
    const old = resolve(out, 'index.html')
    if (!existsSync(old) || !readFileSync(old, 'utf8').includes('<title>' + title + '</title>'))
      throw Error('결과 폴더는 비어 있거나 이 게임의 예전 빌드여야 한다: ' + out)
    for (const file of readdirSync(out))
      if (/^game-[a-f0-9]{12}\.(css|js)$/.test(file)) rmSync(resolve(out, file))
    if (existsSync(resolve(out, 'assets')))
      for (const file of readdirSync(resolve(out, 'assets')))
        if (/^[\w-]+-[a-f0-9]{12}\.(woff2|webp)$/.test(file)) rmSync(resolve(out, 'assets', file))
  }
  for (const path of new Set([...output.keys()].map(dirname))) mkdirSync(resolve(out, path), { recursive: true })
  let bytes = 0
  for (const [path, body] of output) {
    writeFileSync(resolve(out, path), body)
    bytes += Buffer.byteLength(body)
  }
  console.log(`${title} · ${output.size} files · ${(bytes / 1048576).toFixed(2)} MiB · ${out}`)
  return { out, files: [...output.keys()], bytes }
}

// 다른 파일이 불러 쓸 때는 함수만 내주고, 직접 실행할 때만 빌드한다.
export const direct = (url) => !!process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(url)
export function run(work) {
  try {
    work()
  } catch (e) {
    console.error('✕ ' + e.message)
    process.exitCode = 1
  }
}
if (direct(import.meta.url))
  run(() => {
    if (process.argv.includes('--check')) {
      const source = gather()
      report(source)
      if (source.problems.length) throw Error(`고칠 것이 ${source.problems.length}가지 있다.`)
      return console.log(
        `소스 검사 통과 · 스타일 ${source.sheets.length} · 스크립트 ${source.scripts.length} · 그림 ${source.art.length}`,
      )
    }
    const at = process.argv.indexOf('--outDir')
    if (at !== -1 && !process.argv[at + 1]) throw Error('--outDir 뒤에 폴더를 적는다.')
    build({
      out: at === -1 ? resolve(root, 'dist') : resolve(process.argv[at + 1]),
      site: process.env.PLAY_LAND_SITE === '1',
    })
  })
