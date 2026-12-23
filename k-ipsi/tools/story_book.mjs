// 게임에 들어 있는 사건을 사람이 읽는 문서로 뽑는다.
//   node k-ipsi/tools/story_book.mjs            docs/stories/ 아래에 학년별 문서를 새로 쓴다
//   node k-ipsi/tools/story_book.mjs --count    개수만 센다
// 이름은 게임 속 견본 가족(딸 서윤, 엄마가 나)으로 채운다.
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { root } from '../web.mjs'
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
    out.push(`  - ${safe(z, p.then)}`)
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
console.log(order.map((k) => `${k} ${groups[k].length}`).join(', '), '· 모두', all.length)
if (!process.argv.includes('--count')) {
  const dir = resolve(root, 'docs/stories')
  mkdirSync(dir, { recursive: true })
  for (const [file, key] of files) {
    const list = groups[key].sort((a, b) => startTurn(a) - startTurn(b))
    writeFileSync(
      resolve(dir, file),
      `# ${key}\n\n사건 ${list.length}개. 이름은 견본 가족(딸 서윤, 엄마가 나)으로 채웠다. ▲▼ 는 고르기 전에 보이는 표시다.\n\n` +
        list.map(page).join('\n'),
    )
  }
  writeFileSync(
    resolve(dir, 'README.md'),
    `# 사건 모음\n\n게임에 들어 있는 사건을 학년별로 모았다. \`node k-ipsi/tools/story_book.mjs\` 로 다시 뽑는다.\n\n| 묶음 | 개수 |\n| --- | --- |\n${files
      .map(([f, k]) => `| [${k}](${f}) | ${groups[k].length} |`)
      .join('\n')}\n`,
  )
}
