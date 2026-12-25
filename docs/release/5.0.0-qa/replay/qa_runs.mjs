// 재현: 저장소 루트에서 node "$QA/qa_runs.mjs" 24 > runs.ndjson
// 화면을 누르는 사람을 모형화한 것이 아니다. 같은 초기 난수와 부모/아이 조합을 내장 자동 플레이 6종과 형편 3종으로 교차한다.
// 광고 수는 수동이라면 가족 상태상 가능한 학년 말 수의 상한이다. 실제로는 자동 플레이 중 광고가 없다.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runInThisContext } from 'node:vm'
const { engine: e } = await import(pathToFileURL(resolve('tests/engine.mjs')))
const shop = readFileSync('game/screen/shop.js', 'utf8')
const calm = runInThisContext('(' + shop.slice(shop.indexOf('function calm('), shop.indexOf('const web =')).trim() + ')')
const n = Number(process.argv[2] ?? 1)
const start = Number(process.argv[3] ?? 0)
const add = (row, k) => {
  row[k] = (row[k] || 0) + 1
}
function run(i, diff, key) {
  const opt = { girl: i % 2, mom: (i >> 1) % 2, diff, name: '지우' }
  const seed = 510007 + i * 7919,
    s = e.startFamily(opt, seed)
  const res = {
    i,
    seed,
    ...opt,
    key,
    stops: {},
    kinds: {},
    skips: {},
    stories: [],
    ad: [],
    years: [],
    monthly: [],
    style: {},
    observation: [],
  }
  const policy = e.autoPolicy(key)
  for (let turn = 0; !s.end; turn++) {
    if (turn > 7000) throw Error('끝나지 않는다 ' + JSON.stringify([i, diff, key, s.turn, s.queue[0]]))
    let m = res.monthly.at(-1)
    if (!m || m.turn !== s.turn) {
      m = {
        turn: s.turn,
        k: 0,
        stops: 0,
        story: 0,
        week: 0,
        lines: 0,
        cash: Math.round(s.현금),
        trust: Math.round(s.신뢰),
        drive: Math.round(s.열정),
        stress: Math.round(s.스트레스),
        spouse: Math.round(s.부부),
      }
      res.monthly.push(m)
    }
    const q = e.current(s)
    if (!q) {
      const beat = e.weekTick(s)
      m.week++
      m.lines += beat.lines.length
      continue
    }
    const k = q.kind
    const skip = e.passOf(s, q)
    add(res.kinds, k)
    m.k++
    if (skip) add(res.skips, k)
    else {
      add(res.stops, k)
      m.stops++
    }
    if (k === 'yearend') {
      if (calm(s)) res.ad.push(e.year(s))
      res.years.push([
        e.year(s),
        s.turn,
        Math.round(s.신뢰),
        Math.round(s.부부),
        Math.round(s.현금),
        Math.round(s.스트레스),
        Math.round(s.열정),
        Math.round(s.피로),
        Number(e.gradeNow(s).toFixed(2)),
        Buffer.byteLength(JSON.stringify(s)),
      ])
    }
    if (k === 'story') {
      res.stories.push([s.turn, q.id, Number(!!e.storyOf(q.id)?.crisis), Number(!!skip)])
      m.story++
    }
    if (s.turn < 27) res.observation.push([s.turn, s.week, k, q.id || '', Number(!!skip)])
    e.autoItem(s, q, policy)
    if (k === 'season') add(res.style, s.dir)
  }
  const end = s.end
  return Object.assign(res, {
    turn: s.turn,
    route: s.registered != null ? '대학' : s.junior ? '전문대' : '다른 길',
    college: s.registered,
    school: e.highKind(s),
    grade: Number(e.gradeNow(s).toFixed(2)),
    trust: Math.round(s.신뢰),
    spouse: Math.round(s.부부),
    drive: Math.round(s.열정),
    stress: Math.round(s.스트레스),
    fatigue: Math.round(s.피로),
    cash: Math.round(s.현금),
    debt: Math.round(end.money.debt),
    lessons: Math.round(end.money.lessons),
    offers: s.offers.length,
    title: end.title,
    head: end.headline,
    tie: end.tie,
    metrics: end.metrics,
    lover: !!end.love,
    apart: end.apart,
    bytes: Buffer.byteLength(JSON.stringify(s)),
  })
}
for (let i = start; i < start + n; i++)
  for (let diff = 0; diff < 3; diff++)
    for (const { key } of e.autoWays) {
      const out = run(i, diff, key)
      console.log(JSON.stringify(out))
      if (process.argv.includes('--one')) process.exit(0)
    }
