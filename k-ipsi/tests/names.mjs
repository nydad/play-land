// 여러 사람이 나눠 쓴 파일이 한 전역에 모인다. 어느 파일에도 없는 이름을 부르는 곳을 찾는다.
// 눌러 보기 전에는 드러나지 않는 오류라서, 화면을 띄우지 않고 글만 읽어 미리 잡는다.
//   node tests/names.mjs            없는 함수와 변수, 아무도 만들지 않는 상태 칸
//   node tests/names.mjs --unused   아무도 부르지 않는 전역 이름까지
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { globalNames, root } from '../web.mjs'
import { engine } from './engine.mjs'
import { ledger } from './kit.mjs'

// 따로 설치하지 않으려고 Node 안에 들어 있는 구문 분석기(acorn)를 빌려 쓴다. 깃발이 있어야 열린다.
const inside = '--expose-internals'
if (!process.execArgv.includes(inside)) {
  const again = spawnSync(process.execPath, [inside, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit' })
  process.exit(again.status ?? 1)
}
let parse
try {
  parse = createRequire(import.meta.url)('internal/deps/acorn/acorn/dist/acorn').parse
} catch {
  console.log('! 이 Node 에는 구문 분석기가 들어 있지 않아 건너뛴다.')
  process.exit(0)
}

const browser = new Set(
  `window document location navigator history screen localStorage sessionStorage matchMedia requestAnimationFrame
  cancelAnimationFrame addEventListener removeEventListener dispatchEvent innerWidth innerHeight devicePixelRatio scrollTo
  scrollBy scrollX scrollY getComputedStyle Image Audio AudioContext webkitAudioContext OfflineAudioContext HTMLElement
  HTMLCanvasElement Element Node Event CustomEvent KeyboardEvent PointerEvent MouseEvent MutationObserver ResizeObserver
  IntersectionObserver OffscreenCanvas Path2D ImageData DOMParser DOMMatrix FileReader File visualViewport alert confirm
  prompt print open close focus isSecureContext caches self parent top frames Notification speechSynthesis arguments
  packedArt undefined NaN Infinity`.split(/\s+/),
)
// 전역에 직접 달아 둔 이름. globalThis.setup = {} 같은 것이다.
const hung = new Set()
const known = (name) => browser.has(name) || hung.has(name) || name in globalThis

const page = readFileSync(resolve(root, 'index.html'), 'utf8')
const listed = [...page.matchAll(/<script src="([\w-]+\.js)">/g)].map((m) => m[1])
const files = listed.filter((f) => existsSync(resolve(root, f))),
  absent = listed.filter((f) => !files.includes(f))
const sources = new Map(files.map((f) => [f, readFileSync(resolve(root, f), 'utf8')]))
const owner = new Map()
for (const [file, source] of sources) {
  for (const name of globalNames(source)) owner.set(name, file)
  for (const [, name] of source.matchAll(/\b(?:globalThis|window)\.([\w$]+)\s*=(?!=)/g)) hung.add(name)
}

// 무늬({ a, b: [c] } 같은) 안에서 새로 생기는 이름
function* bound(node) {
  if (!node) return
  if (node.type === 'Identifier') yield node.name
  else if (node.type === 'ObjectPattern') for (const p of node.properties) yield* bound(p.type === 'RestElement' ? p.argument : p.value)
  else if (node.type === 'ArrayPattern') for (const p of node.elements) yield* bound(p)
  else if (node.type === 'AssignmentPattern') yield* bound(node.left)
  else if (node.type === 'RestElement') yield* bound(node.argument)
}
const isFunction = (n) => /Function(Declaration|Expression)$/.test(n.type)
const children = (node) =>
  Object.entries(node).flatMap(([k, v]) => (['type', 'start', 'end', 'loc'].includes(k) ? [] : [v].flat().filter((x) => x && typeof x.type === 'string')))
// 함수 몸통에서 끌어올려지는 이름과, 이 칸에서만 사는 이름
function hoist(node, names, top = true) {
  if (!node) return
  if (node.type === 'VariableDeclaration') {
    if (top || node.kind === 'var') for (const d of node.declarations) for (const n of bound(d.id)) names.add(n)
  } else if (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') {
    if (top) names.add(node.id.name)
    return
  }
  if (isFunction(node) || node.type === 'ClassExpression') return
  for (const child of children(node)) hoist(child, names, false)
}
const scopeOf = (statements, parent) => {
  const names = new Set()
  for (const st of statements) hoist(st, names)
  return { names, parent }
}
const homeOf = (name, scope) => {
  for (let at = scope; at; at = at.parent) if (at.names.has(name)) return at
  return null
}
const inScope = (name, scope) => !!homeOf(name, scope)

const uses = new Map() // 전역 이름 → 부르는 횟수
const faults = ledger(),
  waiting = new Map()
// 상태 s 에서 읽는 칸과 누군가 적어 넣는 칸
const states = { read: new Map(), made: new Set() }
function scan(file, source) {
  const tree = parse(source, { ecmaVersion: 'latest', sourceType: 'script', locations: true })
  const guarded = new Set([...source.matchAll(/typeof\s+([\p{ID_Start}$_][\p{ID_Continue}$]*)/gu)].map((m) => m[1]))
  const at = (node) => `${file}:${node.loc.start.line}`
  const refer = (node, scope) => {
    const name = node.name
    if (inScope(name, scope)) return
    if (owner.has(name)) uses.set(name, (uses.get(name) || 0) + 1)
    else if (!known(name)) {
      if (guarded.has(name)) waiting.set(name, at(node))
      else faults.add(`어디에도 없는 이름 '${name}' 을 쓴다 (${file})`, at(node))
    }
  }
  const visitPattern = (node, scope) => {
    if (!node) return
    if (node.type === 'ObjectPattern')
      for (const p of node.properties) {
        if (p.type === 'Property' && p.computed) visit(p.key, scope)
        visitPattern(p.type === 'RestElement' ? p.argument : p.value, scope)
      }
    else if (node.type === 'ArrayPattern') node.elements.forEach((p) => visitPattern(p, scope))
    else if (node.type === 'AssignmentPattern') {
      visitPattern(node.left, scope)
      visit(node.right, scope)
    } else if (node.type === 'RestElement') visitPattern(node.argument, scope)
  }
  function visit(node, scope) {
    if (!node) return
    if (node.type === 'Identifier') return refer(node, scope)
    if (isFunction(node)) {
      const inner = { names: new Set(['arguments', ...(node.type === 'FunctionExpression' && node.id ? [node.id.name] : [])]), parent: scope }
      for (const p of node.params) for (const n of bound(p)) inner.names.add(n)
      for (const p of node.params) visitPattern(p, inner)
      if (node.body.type === 'BlockStatement') {
        const body = scopeOf(node.body.body, inner)
        for (const st of node.body.body) visit(st, body)
      } else visit(node.body, inner)
      return
    }
    if (node.type === 'BlockStatement') {
      const inner = scopeOf(node.body, scope)
      for (const st of node.body) visit(st, inner)
      return
    }
    if (node.type === 'SwitchStatement') {
      visit(node.discriminant, scope)
      const inner = scopeOf(node.cases.flatMap((c) => c.consequent), scope)
      for (const c of node.cases) {
        visit(c.test, inner)
        for (const st of c.consequent) visit(st, inner)
      }
      return
    }
    if (/^For(In|Of)?Statement$/.test(node.type)) {
      const inner = scopeOf([node.init || node.left].filter((n) => n?.type === 'VariableDeclaration'), scope)
      for (const child of children(node)) visit(child, inner)
      return
    }
    if (node.type === 'CatchClause') {
      const inner = { names: new Set(bound(node.param)), parent: scope }
      return visit(node.body, inner)
    }
    if (node.type === 'VariableDeclarator') {
      // 그림판(canvas)을 s 라고 부르는 자리에서는 s.fillStyle 이 가족의 칸이 아니다.
      if (node.id.name === 's' && node.init?.callee?.property?.name === 'getContext') scope.canvas = true
      visitPattern(node.id, scope)
      return visit(node.init, scope)
    }
    if (node.type === 'UnaryExpression' && node.operator === 'typeof' && node.argument.type === 'Identifier') {
      const name = node.argument.name
      if (owner.has(name) && !inScope(name, scope)) uses.set(name, (uses.get(name) || 0) + 1)
      return
    }
    if (node.type === 'MemberExpression') {
      if (node.object.type === 'Identifier' && node.object.name === 's' && !node.computed && !homeOf('s', scope)?.canvas) {
        const key = node.property.name,
          row = states.read.get(file) || new Map()
        if (!row.has(key)) row.set(key, at(node))
        states.read.set(file, row)
      }
      visit(node.object, scope)
      if (node.computed) visit(node.property, scope)
      return
    }
    if (node.type === 'AssignmentExpression') {
      const to = node.left
      if (to.type === 'MemberExpression' && !to.computed && to.object.type === 'Identifier') states.made.add(to.property.name)
    }
    if (node.type === 'Property' || node.type === 'MethodDefinition' || node.type === 'PropertyDefinition') {
      if (node.computed) visit(node.key, scope)
      return visit(node.value, scope)
    }
    if (node.type === 'LabeledStatement') return visit(node.body, scope)
    if (node.type === 'BreakStatement' || node.type === 'ContinueStatement') return
    if (node.type === 'ClassDeclaration' || node.type === 'ClassExpression') {
      visit(node.superClass, scope)
      return visit(node.body, scope)
    }
    for (const child of children(node)) visit(child, scope)
  }
  // 파일의 맨 바깥 이름은 전역이므로 owner 가 맡는다.
  const outer = { names: new Set(), parent: null }
  for (const st of tree.body) visit(st, outer)
}
for (const [file, source] of sources) scan(file, source)

// 상태 s 의 칸. 처음 만드는 곳에도 없고 누가 새로 적지도 않는 칸을 읽으면 undefined 다.
// s 를 다른 뜻으로 쓰는 파일(소리)은 가족의 칸을 하나도 읽지 않으므로 저절로 빠진다.
const born = new Set(Object.keys(engine.startFamily({}, 1)))
for (const row of states.read.values())
  if ([...row.keys()].some((key) => born.has(key)))
    for (const [key, where] of row)
      if (!born.has(key) && !states.made.has(key)) faults.add(`아무도 만들지 않는 상태 's.${key}' 를 읽는다`, where)

console.log(`파일 ${files.length}개 · 전역 이름 ${owner.size}개를 읽었다.`)
if (absent.length) console.log('! 아직 없는 파일: ' + absent.join(', '))
if (waiting.size)
  console.log(`! typeof 로 감싸 두고 기다리는 이름 ${waiting.size}개: ` + [...waiting].map(([n, w]) => `${n}(${w})`).join(', '))
const unused = [...owner].filter(([name]) => !uses.has(name))
if (process.argv.includes('--unused')) {
  const by = Map.groupBy(unused, ([, file]) => file)
  console.log(`아무도 부르지 않는 전역 이름 ${unused.length}개`)
  for (const [file, list] of by) console.log(`  ${file}: ${list.map(([n]) => n).join(', ')}`)
} else if (unused.length) console.log(`! 아무도 부르지 않는 전역 이름 ${unused.length}개 (--unused 로 본다)`)
if (faults.size) {
  console.log(`\n찾은 문제 ${faults.size}가지`)
  faults.print(80)
  process.exitCode = 1
} else console.log('없는 이름을 부르는 곳이 없다.')
