// 선택지 자체의 완전성은 rules.mjs가 검증한다. 여기서는 월별 사건 생성기를 통해 사건까지 갈 수 있는지 따로 본다.
// 일부 미니게임은 선택 완료 결과로 축약한다. 실제 화면 조작은 smoke.py가 담당한다.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { loadEngine } from './engine.mjs'

const e = loadEngine()
const catalog = Object.entries({ base: e.stories, day: e.everyday, arc: e.branchRows, tip: e.leads })
const all = catalog.flatMap(([source, rows]) =>
  rows.map((r, id) => source + '/' + (source === 'arc' ? r[0] : id)),
)
const coverage = new Map(),
  ties = new Set(),
  rain = new Set()
const auditPath = process.argv.find((s) => s.startsWith('--audit='))?.slice(8)
const samples = {},
  runs = []
const attempts = Number(process.argv[2] || 360)
assert(Number.isInteger(attempts) && attempts > 0)
function play(seed) {
  const s = e.makeFamily({ random: true }, seed)
  let previousRepeatDay = 0
  const played = new Set()
  const meter = {
    seed,
    diff: s.family.diff,
    days: 0,
    gap: 0,
    scenes: 0,
    busiest: 0,
    repeated: 0,
    counts: {},
    overflow: 0,
  }
  let quiet = 0
  const integer = (k, n) => Math.floor(e.roll(s, k) * n)
  for (let turn = 0; turn < 132; turn++) {
    if (turn === 119) {
      assert.equal(s.credits, 192)
      s.turn = turn
      e.issueMonth(s)
      assert(['end', 'decisions'].includes(s.queue[0].kind))
      e.startRetake(s, seed % 4)
      continue
    }
    s.turn = turn
    e.issueMonth(s)
    if (turn < 119) {
      const len = s.queue.length
      if (len) meter.days++
      quiet = len ? 0 : quiet + 1
      meter.gap = Math.max(quiet, meter.gap)
      meter.busiest = Math.max(len, meter.busiest)
    }
    const processQueue = () => {
      let safety = 0
      while (s.queue.length) {
        assert(++safety < 32)
        const item = s.queue[0]
        switch (item.kind) {
          case 'event': {
            const k = item.source + '/' + item.id
            const article = e.article(s, item)
            if (item.source === 'day') assert(e.dayFits(s, item.id), k)
            if (item.source === 'tip') assert(e.availableTips(s).includes(item.id), k)
            assert(!played.has(k), '중복 사건 ' + k + ' / ' + s.turn)
            played.add(k)
            if (auditPath) {
              const affordable =
                article.options.every((a) => Number(a[1].match(/현금-(\d+)/)?.[1] || 0) <= s.현금) &&
                (item.id !== 'loan' || s.현금 >= 80)
              if (!samples[k] && affordable) samples[k] = JSON.stringify(s)
              if (turn < 119) {
                meter.scenes++
                if (meter.counts[k]) meter.repeated++
                meter.counts[k] = (meter.counts[k] || 0) + 1
              }
            }
            let index = integer('plan/' + k, 2)
            const cost = (option) => Number(option[1].match(/현금-(\d+)/)?.[1] || 0)
            if (cost(article.options[index]) > s.현금 && cost(article.options[1 - index]) === 0)
              index = 1 - index
            if (item.id === 'loan' && s.현금 < 80) index = 1
            const result = e.chooseArticle(s, item, index)
            assert(result?.body, k)
            if (turn >= 120 && item.source === 'day') {
              assert(turn - previousRepeatDay >= 2)
              const m = e.month(s)
              assert([5, 7, 9].includes(m))
              if (item.id === 72) assert.equal(m, 5)
              if (item.id === 74) assert.notEqual(m, 7)
              previousRepeatDay = turn
            }
            if (!coverage.has(k)) coverage.set(k, { seed, turn })
            break
          }
          case 'care':
            e.chooseCare(s, [integer('care1', 3), integer('care2', 3)]) || e.chooseCare(s, [0, 0])
            break
          case 'talk':
            e.queueKey(s, 'smokeHelp', 1)
            break
          case 'clinic':
            e.queueKey(s, 'mirror', 1)
            break
          case 'route': {
            const p = e.pickupPlan(
              s,
              integer('pickup', 3),
              integer('snack', 3),
              !!(seed % 2),
              !!(seed % 3),
            )
            rain.add(p.raining)
            if (!p.reason) e.applyEffects(s, p.fx)
            break
          }
          case 'holiday': {
            let id = integer('summer', 6)
            if (s.현금 < e.vacationTypes[id].cost) id = 0
            s.현금 -= e.vacationTypes[id].cost
            s.holiday = { turn: turn + 1, kind: id }
            break
          }
          case 'holidayResult':
            e.applyEffects(s, e.vacationTypes[s.holiday.kind].effect)
            break
          case 'keep':
            e.newMagnet(s, e.memoryRows[e.year(s)][2 + integer('magnet', 2)])
            break
          case 'school':
            s.flags.preferences = e.schoolOptions(s).map((v) => v.slice(0, 2))
            break
          case 'placement':
            assert(e.assignSchool(s, s.flags.preferences))
            break
          case 'course':
            assert(e.courseChoice(s, integer('course', 4) + s.subjects.length * 4, !!(seed % 2)))
            break
          case 'experiment':
            s.flags.labReport = e.labComponents(s, integer('lab', 6) + 5)
            break
          case 'term':
            e.recordTerm(s)
            e.extraClass(s)
            break
          case 'mock':
            e.mockTest(s)
            break
          case 'apply': {
            for (const id of [20, 4]) {
              assert(!e.canApply(s, id))
              s.picks.push(id)
            }
            s.현금 -= s.picks.length * 5
            s.scoreFreeze = e.freezeApplication(s)
            break
          }
          case 'rush':
            if (seed % 2 && e.monthInSchool(s) < 10) s.flags.classUntil = s.turn + 2
            break
          case 'exam':
            s.sat = e.csat(s)
            break
          case 'decisions':
            e.captureOffers(s, Boolean(item.regular))
            break
          case 'regular':
            s.admission = '정시'
            break
        }
        s.queue.shift()
      }
    }
    processQueue()
    if (turn === 131) break
    if (turn === 15) e.relocate(s, s.area === 5 ? 0 : 5, true)
    const act = (key) =>
      e.parentAction(
        s,
        e.actions.find((a) => a.key === key),
      )
    // 일부 가정은 주말 일을 연이어 잡는다. 일부는 픽업이 가능한 달마다 동반자가 당번이다.
    if (seed % 6 === 2) e.parentAction(s, e.gigOptions(s)[2])
    if (turn % 7 === seed % 7) act('meet')
    if (turn % 8 === 2 || s.현금 < 340) act('overtime')
    if (seed % 3 === 0 && turn % 6 < 3) act('success')
    if (seed % 3 === 1 && turn % 3 === 0) act('listen')
    if (s.체력 < 50) act('rest')
    const pool = e.availableClasses(s)
    const low = e.skills.slice(0, 5).sort((a, b) => s[a] - s[b])[0]
    Object.assign(s.plan, {
      lesson: turn === 0 ? 2 : pool[integer('lesson', pool.length)],
      subject: e.skills.indexOf(low),
      drive: integer('drive', 3),
      hobby: integer('hobby', 8),
      pace: integer('pace', 3),
      intent: seed % 2 === 1 ? 2 : 0,
    })
    if (seed % 6 === 0 && s.partner.hours >= 18 && pool.includes(1))
      Object.assign(s.plan, { lesson: 1, drive: 1, pace: 0, hobby: 0 })
    if (e.budget(s).blocked) meter.overflow++
    assert(e.safePlan(s), JSON.stringify({ seed, turn, budget: e.budget(s) }))
    if (s.plan.lesson === 2 && !s.seen.tutor) {
      s.seen.tutor = true
      e.queueKey(s, 'tutor')
      processQueue()
      assert(e.safePlan(s))
    }
    if (e.counterOffer(s)) assert(e.respondToOffer(s, Boolean(seed % 2)))
    assert(e.settlePlan(s), '진행 불가 ' + seed + ' · ' + turn)
    for (const key of ['체력', '배우자', '부부', '신뢰', '스트레스', '열정', '피로', '성실'])
      assert(Number.isFinite(s[key]) && s[key] >= 0 && s[key] <= 100)
  }
  if (auditPath) assert.equal(meter.repeated, 0)
  assert.equal(s.history.length, 130)
  assert.equal(s.academic.length, 6)
  assert.equal(s.credits, 192)
  const end = e.epilogue(s, -1)
  ties.add(end.tie)
  if (auditPath) runs.push(meter)
}
for (let n = 0; n < attempts; n++) play(n)
const missing = all.filter((k) => !coverage.has(k))
console.log(
  attempts + '개 가정, 재수 포함 월별 사건 도달 검사',
  coverage.size + '/' + all.length,
  '날씨 ' + rain.size + '종',
  '관계 ' + ties.size + '종',
)
if (missing.length) console.log('아직 확인 안 된 사건', missing)
if (attempts >= 360) assert.deepEqual(missing, [])
if (auditPath) {
  const gaps = all.filter((k) => !samples[k])
  assert.deepEqual(gaps, [])
  writeFileSync(auditPath, JSON.stringify({ runs, samples }, null, 0))
}
if (process.argv.includes('--witness')) console.log(JSON.stringify(Object.fromEntries(coverage)))
