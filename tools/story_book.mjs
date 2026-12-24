// 게임에 들어 있는 사건을 사람이 읽는 문서로 뽑는다.
//   node tools/story_book.mjs            docs/stories/ 아래에 학년별 문서를 새로 쓴다
//   node tools/story_book.mjs --count    개수만 센다
//   node tools/story_book.mjs --to 폴더   docs 를 건드리지 않고 다른 폴더에 뽑아 본다
// 이름은 게임 속 견본 가족(딸 서윤, 엄마가 나)으로 채운다.
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { home } from '../build/web.mjs'
import { engine as e } from '../tests/engine.mjs'

const s = e.startFamily({ girl: true, mom: true, diff: 1, area: 0, name: '서윤' }, 5)
const at = (turn) => Object.assign(structuredClone(s), { turn })
const gradeOf = (turn) => e.grades[Math.floor(turn / 12)]
const span = (v) => {
  const first = (x) => e.turnOf(Array.isArray(x) ? x[0] : x)
  if (v.at) return [].concat(v.at).map((x) => String(x)).join(', ')
  if (v.from) return `${v.from} ~ ${v.to}${v.months ? ' 중 ' + v.months.join('·') + '월' : ''}`
  return v.crisis ? '조건이 되면' : '앞선 일에 이어서'
}
const startTurn = (v) => {
  const x = v.at ? [].concat(v.at)[0] : v.from
  return x ? e.turnOf(x) : 60
}
const safe = (z, f) => {
  try {
    return e.tell(z, typeof f === 'function' ? f(z) : f)
  } catch {
    return '(그때 상황에 따라 글이 달라진다)'
  }
}
const chips = (z, fx) => {
  try {
    return e
      .effectChips(z, typeof fx === 'function' ? fx(z) : fx || '')
      .map((c) => `${c.label} ${c.text || (c.up ? '▲' : '▼').repeat(c.level)}`)
      .join(' · ')
  } catch {
    return ''
  }
}
const title = (id) => {
  const v = e.storyOf(id)
  return v ? safe(at(startTurn(v)), v.title) : id
}
const affairOf = new Map()
for (const [id, a] of Object.entries(e.affairs)) for (const x of [a.open, a.good, a.bad, a.away, ...(a.extra || []), ...a.beats.map((b) => b.id)]) if (x) affairOf.set(x, id)
function page(v) {
  const z = at(startTurn(v))
  z.flags = new Proxy({}, { get: () => undefined })
  z.count = {}
  z.seen = {}
  const out = [`### ${safe(z, v.title)}`, '', `${span(v)} · ${v.topic}${v.big ? ' · 큰일' : ''}${v.photo ? ' · 사진' : ''}`, '']
  // 표가 그달의 살림에 따라 바뀌는 이야기는 대표로 고른 집의 표를 적는다.
  const lines = typeof v.lines === 'function' ? v.lines(at(startTurn(v))) : v.lines
  if (lines) for (const l of lines) out.push('> ' + (Array.isArray(l) ? `**${safe(z, l[0])}** ${typeof l[1] === 'number' ? l[1] + '만 원' : safe(z, l[1])}` : safe(z, l)) + '  ')
  if (lines) out.push('')
  out.push(safe(z, v.text), '')
  for (const p of v.pick) {
    const fx = chips(z, p.fx)
    out.push(`- **${safe(z, p.say)}**${p.need ? ` (${[].concat(p.need).join(', ')})` : ''}${fx ? ' — ' + fx : ''}`)
    if (p.then) out.push(`  - ${safe(z, p.then)}`)
    if (p.miss) out.push(`  - 이 방식을 싫어하는 아이면: ${safe(z, p.miss.then)} (${chips(z, p.miss.fx)})`)
    // 속사정은 집마다 다르게 정해진다. 열쇠 대신 차례로 적는다.
    const kinds = Object.keys(e.affairs[affairOf.get(v.id)]?.truths || {}),
      nth = (k) => `속사정 ${kinds.indexOf(k) + 1}`
    if (p.clue) for (const [k, t] of Object.entries(typeof p.clue === 'object' ? p.clue : { '': p.clue })) out.push(`  - 알게 된 것${k ? `(${nth(k)})` : ''}: ${safe(z, t)}`)
    for (const [k, b] of Object.entries(p.by || {})) {
      const fx = b.fx ? ' (' + chips(z, b.fx) + ')' : ''
      if (b.then) out.push(`  - ${nth(k)}이면: ${safe(z, b.then)}${fx}`)
      if (b.risk) out.push(`  - ${nth(k)}인데 잘 안되면: ${safe(z, b.risk.then)}`)
    }
    const row = e.afterBook[v.id]?.[v.pick.indexOf(p)]
    if (row?.t) out.push(`  - 몇 주 뒤: ${safe(z, row.t)}`)
    if (row?.slip?.t) out.push(`  - 몇 주 뒤(잘 안됐으면): ${safe(z, row.slip.t)}`)
    if (p.heat) out.push(`  - 이 일의 세기 ${p.heat > 0 ? '▲' : '▼'} ${Math.abs(p.heat)}`)
    if (p.risk) out.push(`  - 잘 안되면: ${safe(z, p.risk.then)}${p.risk.fx ? ' (' + chips(z, p.risk.fx) + ')' : ''}`)
    const next = [p.next, p.risk?.next].flat().filter(Boolean)
    for (const n of next) out.push(`  - 이어지는 일: ${title(String(n).split(':')[0])}`)
  }
  return out.concat('').join('\n')
}
// ── 몇 달 가는 큰일과 내리막 ──
// 흐르는 줄 하나. 철이나 형편에 따라 오는 줄은 그렇다고 적는다.
const lineOf = (z, r) => `- ${safe(z, r.t)}${r.if ? ' (맞는 때에만)' : ''}`
const some = (head, rows) => (rows.length ? [`**${head}**`, '', ...rows, ''] : [])
const cardNames = (help) => [...(help?.role || []).map((k) => e.meRoles[k]), ...(help?.dir || []).map((k) => e.childDirs[k])].map((c) => `‘${c.name}’`).join(' ')
const phases = { hot: '한창일 때', mid: '아직 안 끝났을 때', ease: '잦아들 때' }
// 큰일 하나의 처음부터 끝까지. 이야기의 글은 아래에 따로 실린다.
function affairPage([id, a]) {
  const turns = e.affairTurns(at(60), id),
    from = turns[0] ?? 60,
    z = Object.assign(at(from), { lastAffair: id, affair: { id, from: from * 4 - 4, last: from * 4 - 1, heat: 60, peak: 70, step: 1 } }),
    many = (list) => [list || []].flat().map((x) => `- ${safe(z, x)}`),
    when = `${e.stamp({ turn: from })}${turns.length > 1 ? `에서 ${e.stamp({ turn: turns.at(-1) })} 사이 (올 수 있는 달 ${turns.length}개)` : ''}`,
    girl = a.girl == null ? '' : a.girl ? '여자아이 집 · ' : '남자아이 집 · '
  return [
    `### ${safe(z, a.name)}`,
    '',
    `${a.short ? '작은 일' : '큰일'} · ${girl}${{ child: '아이가 겪는 일', me: '내가 겪는 일', couple: '부부가 겪는 일' }[a.who]} · ${when} · 처음 세기 ${a.heat} · 한 주에 ${a.creep}씩 커진다 · 도움이 되는 카드 ${cardNames(a.help)}`,
    '',
    safe(z, a.why),
    '',
    ...some('이야기의 차례', [a.open, ...a.beats.map((b) => b.id)].filter((x, i, all) => all.indexOf(x) === i).map((x) => `- ${title(x)}`).concat(`- 잘 넘기면: ${title(a.good)}`, `- 못 막으면: ${title(a.bad)}`, a.away ? `- 이사해서 전학하면: ${title(a.away)}` : [], ...Object.entries(a.later || {}).map(([how, [x, months]]) => `- ${how === 'good' ? '잘 넘긴' : '못 막은'} 지 ${months}달 뒤: ${title(x)}`))),
    ...some('터지기 전에 보이는 조짐', (a.signs || []).map((r) => lineOf(z, r))),
    ...some('무슨 일 있냐고 물었을 때', a.ask ? [`- 사이가 좋으면: ${safe(z, a.ask.open)}`, `- 사이가 멀면: ${safe(z, a.ask.shut)}`] : []),
    ...Object.entries(phases).flatMap(([k, name]) => [
      ...some(`${name} 흐르는 줄`, (a.lines || []).filter((r) => (r.when || 'mid') === k).map((r) => lineOf(z, r))),
      ...some(`${name} 계절 화면의 첫 글`, many(a.season?.[k])),
      ...some(`${name} 하는 말`, many(a.say?.[k])),
    ]),
    ...some('여름 사진의 한마디', many(a.photo)),
    ...some('가을 무대 신청서가 온 날', many(a.stage)),
    ...Object.entries({ good: '잘 넘긴 뒤', bad: '못 막은 뒤', moved: '전학한 뒤' }).flatMap(([how, name]) => some(`${name} 세 달 동안`, (a.wake?.[how] || []).map((r) => lineOf(z, r)))),
    ...some('못 막은 집에 한 해 동안 남는 자리', a.scar ? [`- **${safe(z, a.scar[0])}** ${safe(z, a.scar[1])}`] : []),
    ...some('졸업하는 날 아이의 편지', ['good', 'bad'].filter((how) => a.letter?.[how]).map((how) => `- ${how === 'good' ? '잘 넘겼으면' : '못 막았으면'}: ${safe(z, a.letter[how])}`)),
  ].join('\n')
}
// 내레이션은 함수일 수도 있다. 형편이 다른 집에 물어서 나오는 글을 다 모은다. 수는 47에서 42로 채운다.
const slideKinds = { start: '시작한 주', held: '벌써 챙기고 있는 집에서 시작한 주', more: '더 내려간 주', deep: '아주 깊어진 주', low: '바닥에 닿은 뒤', apart: '따로 사는 동안', hold: '챙겨서 멈춘 주', over: '선을 넘어 끝난 주' }
function slidePage([id, a]) {
  const z = at(66),
    whys = (kind) => {
      const out = new Set()
      for (let i = 0; i < 96; i++) {
        const now = Object.assign(at(50 + (i % 60)), { [a.key]: [42, 42, 22, 13][i % 4], role: Object.keys(e.meRoles)[(i >> 2) % 4], dir: Object.keys(e.childDirs)[(i >> 1) % 5] })
        now.count = { ['slide/' + id + kind]: 1 + (i % 8), 'h-fight': i % 3, 'h-separate': [0, 0, 1, 2][(i >> 3) % 4] }
        try {
          const node = a[kind + 'Why'],
            raw = typeof node === 'function' ? node(now) : [node].flat()[i % [node].flat().length]
          if (raw) out.add(e.tell(z, raw, { 값: 42, 앞값: 47 }))
        } catch {
          break
        }
      }
      return [...out].map((text) => `- 〔${text}〕`)
    }
  return [
    `### ${safe(z, e.slideTalk[id][0])}`,
    '',
    `${a.key} ${a.edge} 아래로 내려가면 시작하고 ${a.safe} 위로 올라가면 끝난다 · 멈추는 카드 ${cardNames(a)}`,
    '',
    safe(z, e.slideTalk[id][1]),
    '',
    ...Object.entries(slideKinds).flatMap(([kind, name]) => [...some(name, (a[kind] || []).map((r) => lineOf(z, r))), ...some(`${name}의 내레이션`, whys(kind))]),
  ].join('\n')
}
const longPages = () => [
  '# 몇 달 가는 큰일의 줄과 내리막',
  '',
  '큰일 하나하나의 흐르는 줄, 계절 화면의 첫 글, 끝난 뒤의 줄을 모았다. 멈춰서 고르는 이야기는 ‘몇 달 가는 일’ 문서에 있다. 이름은 견본 가족(딸 서윤, 엄마가 나)으로 채우고, 내레이션의 수는 47에서 42로 내려간 것으로 채웠다.',
  '',
  '## 큰일',
  '',
  ...Object.entries(e.affairs).map(affairPage),
  '## 선 아래로 내려간 사이와 의욕',
  '',
  ...Object.entries(e.slides).map(slidePage),
  ...some('일 년 넘게 아이 옆에만 있어 준 집', (typeof e.clingLines === 'undefined' ? [] : e.clingLines).map((r) => lineOf(at(66), r)).concat(e.clingWhy ? `- 〔${safe(at(66), e.clingWhy)}〕` : [])),
  ...some('위험한 선을 처음 넘은 주의 내레이션', e.edgeNotes.map(([, , text]) => `- 〔${safe(at(66), text)}〕`)),
]
const all = [...e.storyBook().all.values()]
const groups = {},
  longOnes = new Set(e.affairStories)
for (const v of all) {
  const t = v.at || v.from ? startTurn(v) : null
  const key = longOnes.has(v) ? '몇 달 가는 일' : v.crisis ? '큰 고비' : t == null ? '이어지는 이야기' : gradeOf(t)
  ;(groups[key] ||= []).push(v)
}
const order = [...e.grades.slice(2), '이어지는 이야기', '큰 고비', '몇 달 가는 일'].filter((k) => groups[k])
const files = order.map((k, i) => [`${String(i + 1).padStart(2, '0')}-${k.replace(/ /g, '-')}.md`, k])
const longFile = `${String(files.length + 1).padStart(2, '0')}-큰일의-줄과-내리막.md`
console.log(order.map((k) => `${k} ${groups[k].length}`).join(', '), '· 모두', all.length)
if (!process.argv.includes('--count')) {
  const to = process.argv.indexOf('--to'),
    dir = to > 0 ? resolve(process.argv[to + 1]) : resolve(home, 'docs/stories')
  mkdirSync(dir, { recursive: true })
  for (const [file, key] of files) {
    const list = groups[key].sort((a, b) => startTurn(a) - startTurn(b))
    writeFileSync(
      resolve(dir, file),
      `# ${key}\n\n사건 ${list.length}개. 이름은 견본 가족(딸 서윤, 엄마가 나)으로 채웠다. ▲▼ 는 고르기 전에 보이는 표시다.\n\n` +
        list.map(page).join('\n'),
    )
  }
  writeFileSync(resolve(dir, longFile), longPages().join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n')
  writeFileSync(
    resolve(dir, 'README.md'),
    `# 사건 모음\n\n게임에 들어 있는 사건을 학년별로 모았다. \`node tools/story_book.mjs\` 로 다시 뽑는다.\n\n| 묶음 | 개수 |\n| --- | --- |\n${files
      .map(([f, k]) => `| [${k}](${f}) | ${groups[k].length} |`)
      .concat(`| [큰일의 줄과 내리막](${longFile}) | ${Object.keys(e.affairs).length + Object.keys(e.slides).length} |`)
      .join('\n')}\n`,
  )
}
