// 균형 탐색 전용. 실제 지원자의 분포나 합격 확률을 모사하는 통계 모델이 아니다.
import assert from 'node:assert/strict'
import { loadEngine } from './engine.mjs'
const e = loadEngine()
const {
  makeFamily,
  issueMonth,
  year,
  settlePlan,
  chooseArticle,
  skills,
  recordTerm,
  mockTest,
  roll,
  extraClass,
  schoolOptions,
  assignSchool,
  courseChoice,
  csat,
  earlyScore,
  budget,
  safePlan,
  parentAction,
  actions,
  averageRecords,
  regularScore,
  colleges,
  mean,
  epilogue,
  applyEffects,
  vacationTypes,
  freezeApplication,
} = e
const strategies = ['기본', '고르게', '의약', '예술', '압박', '부업', '무작위']
function plan(s, strat) {
  const p = s.plan
  const turn = s.turn
  const subject = (n) => skills.slice(0, n).reduce((j, v, i) => (s[skills[j]] <= s[v] ? j : i), 0)
  const act = (k) =>
    parentAction(
      s,
      actions.find((a) => a.key === k),
    )
  if (strat === '기본') return
  if (strat === '고르게') {
    p.subject = turn % 6
    p.hobby = turn % 2 ? s.wish : 0
    p.pace = 1
    p.lesson = turn % 3 === 0 && s.현금 > 150 ? 1 : 0
    if (turn % 5 === 0) act('listen')
  }
  if (strat === '예술') {
    p.lesson = 4
    p.hobby = turn % 3 === 0 ? 5 : s.wish
    p.subject = turn % 4 === 0 ? 5 : subject(5)
    p.pace = 1
  }
  if (strat === '의약') {
    p.subject = turn % 4 === 0 && s.과학 < 90 ? 4 : subject(5)
    p.lesson = s.현금 > 140 ? 2 : 0
    p.hobby = s.피로 > 23 ? 0 : s.wish
    p.pace = s.피로 < 25 && s.스트레스 < 40 ? 2 : 1
    if (turn % 3 === 1) act('study')
    if (turn % 3 === 0 || s.스트레스 > 43) act('listen')
    if (s.현금 < 350) act('overtime')
    if (s.체력 < 60) act('rest')
  }
  if (strat === '압박') {
    p.lesson = 1
    p.subject = turn % 3
    p.hobby = 6
    p.pace = 2
    p.drive = 1
    act('success')
    act('caution')
  }
  if (strat === '부업') {
    p.lesson = 1
    p.subject = turn % 5
    p.hobby = turn % 3 === 0 ? s.wish : 0
    p.pace = 1
    p.drive = 0
    act('overtime')
    if (turn % 2 === 0) act('meet')
  }
  if (strat === '무작위') {
    const random = (k, n) => Math.floor(n * roll(s, 'test-' + k))
    p.lesson = [0, 1, 2, 4, 5][random('l', 5)]
    p.subject = random('s', 6)
    p.hobby = random('h', 8)
    p.pace = random('p', 3)
    p.drive = random('d', 3)
    for (let i = 0; i < 3; i++) act(actions[random(i, 10)].key)
  }
}
function run(seed, diff, strategy) {
  const s = makeFamily({ diff }, seed)
  let rooms = 0
  for (; s.turn < 119; s.turn++) {
    issueMonth(s)
    while (s.queue.length) {
      const item = s.queue[0]
      switch (item.kind) {
        case 'event': {
          const options = e.article(s, item).options
          const idx = roll(s, 'choice' + item.id) < 0.5 ? 0 : 1
          const cost = Number(options[idx][1].match(/현금-(\d+)/)?.[1] || 0)
          const prefer = s.현금 < cost && !options[1 - idx][1].includes('현금-') ? 1 - idx : idx
          const selected = item.id === 'loan' && s.현금 < 80 ? 1 : prefer
          assert(chooseArticle(s, item, selected)?.body, '불가능한 선택 ' + item.id)
          break
        }
        case 'care':
          e.chooseCare(s, strategy === '기본' ? [0, 0] : [1, 1]) || e.chooseCare(s, [0, 0])
          break
        case 'clinic':
          applyEffects(s, '현금-4 스트레스-3 신뢰+3')
          e.queueKey(s, 'mirror', 1)
          break
        case 'talk':
          applyEffects(s, '스트레스-2 신뢰+2')
          e.queueKey(s, 'smokeHelp', 1)
          break
        case 'holiday': {
          let i =
            strategy === '의약' ? 2 : strategy === '기본' ? 0 : Math.floor(roll(s, 'holiday-test') * 6)
          if (vacationTypes[i].cost > s.현금) i = 0
          const ideal =
            s.피로 > 50 ? 0 : e.pickOne(s, 'vacation', [1, 2, 3, 4, 5, e.mainTrack(s) === 0 ? 5 : 1])
          s.holiday = { kind: i, turn: s.turn + 1, ideal }
          s.현금 -= vacationTypes[i].cost
          break
        }
        case 'holidayResult':
          applyEffects(s, vacationTypes[s.holiday.kind].effect)
          if (s.holiday.kind === s.holiday.ideal) applyEffects(s, '열정+5 신뢰+3')
          if (s.holiday.kind === 2) applyEffects(s, skills[s.plan.subject] + '+2')
          break
        case 'school':
          s.flags.preferences = schoolOptions(s).map((v) => v.slice(0, 2))
          break
        case 'placement':
          assert(assignSchool(s, s.flags.preferences))
          break
        case 'experiment':
          s.flags.labReport = e.labComponents(s, strategy === '의약' ? 10 : 7)
          s.portfolio += s.flags.labReport.practical * 0.17
          break
        case 'rubric':
          applyEffects(s, '표현+2 성실+2 열정+2')
          s.portfolio += 0.6
          break
        case 'course':
          assert(
            courseChoice(
              s,
              (strategy === '의약' ? 2 : strategy === '예술' ? 3 : seed % 4) + s.subjects.length * 4,
            ),
          )
          break
        case 'term':
          recordTerm(s)
          extraClass(s)
          break
        case 'mock':
          mockTest(s)
          break
        case 'keep':
          e.newMagnet(s, e.memoryRows[year(s)][2 + (seed % 2)])
          break
        case 'recommend':
          if (averageRecords(s) >= 75) s.recommendations = ['영세대']
          break
        case 'apply':
          for (const i of [0, 1, 2, 4, 12, 13, 11]) if (!e.canApply(s, i)) s.picks.push(i)
          assert.equal(s.picks.length, 6)
          s.현금 -= s.picks.length * 5
          s.scoreFreeze = freezeApplication(s)
          break
        case 'clash':
          s.flags.forgone = 4
          break
        case 'pray':
          s.행운 += 8
          break
        case 'exam':
          s.flags.examBonus = strategy === '의약' ? 2 : 1
          s.sat = csat(s)
          break
        case 'interview':
          s.flags.interview = 1
          break
        case 'essay':
          s.flags.essay = 1
          break
        case 'decisions':
          e.captureOffers(s, false)
          break
      }
      s.queue.shift()
    }
    // 회복 검사는 중2~중3에 같은 24개월의 압박을 준 뒤 부모 대화만 다르게 한다.
    //(나머지 준비 원칙은 두 집 모두 순환 과목, 격월 바람 수용, 동일한 수업이다.)
    if (strategy.startsWith('회복/')) {
      const t = s.turn
      const follow = strategy.split('/')[1]
      const pressing = t >= 60 && (t < 84 || follow === '계속')
      if (pressing) {
        for (const key of ['success', 'caution'])
          parentAction(
            s,
            actions.find((a) => a.key === key),
          )
      } else if (t % 3 === 0 && (t < 84 || follow === '경청'))
        parentAction(
          s,
          actions.find((a) => a.key === 'listen'),
        )
      Object.assign(s.plan, {
        subject: t % 6,
        hobby: t % 2 ? s.wish : 0,
        pace: 1,
        lesson: t % 3 === 0 && s.현금 > 150 ? 1 : 0,
      })
    } else plan(s, strategy)
    const b = budget(s)
    if (b.blocked) {
      rooms++
      if (!safePlan(s))
        throw Error(
          '월말 진행 불가 ' +
            JSON.stringify({
              seed,
              diff,
              strategy,
              turn: s.turn,
              b: budget(s),
              extra: s.extra,
              actions: s.actions,
              holiday: s.holiday,
            }),
        )
    }
    if (e.counterOffer(s)) assert(e.respondToOffer(s, strategy !== '압박'))
    assert(settlePlan(s))
  }
  assert.equal(s.credits, 192)
  assert.equal(s.record.length, 119)
  const r = epilogue(s, s.offers[0] ?? -1)
  if (strategy.startsWith('회복/'))
    return { measures: [59, 83, 95, 107, 118].map((i) => s.record[i]), tie: r.tie }
  return {
    내신: averageRecords(s),
    종합: earlyScore(s, colleges[0]),
    정시: regularScore(s, colleges[0]),
    최고: Math.max(...skills.map((k) => s[k])),
    수능: s.sat.mean,
    신뢰: r.metrics.self,
    부부: r.metrics.bond,
    스트레스: r.metrics.stress,
    성실: r.metrics.steady,
    현금: s.현금,
    조정: rooms,
    의대: s.offers.some((i) => colleges[i].major === '의예과') ? 100 : 0,
    약대: s.offers.some((i) => colleges[i].major === '약학과') ? 100 : 0,
    관계: r.tie,
    진로: r.headline,
    열정: r.metrics.spirit,
    피로: r.metrics.tired,
  }
}
const count = Number(process.argv[2] || 30)
if (process.argv.includes('--recovery')) {
  const groups = ['계속', '중단', '경청']
  const summary = []
  for (const diff of [0, 1, 2]) {
    const series = Object.fromEntries(
      groups.map((name) => [
        name,
        Array.from({ length: count }, (_, seed) => run(seed, diff, '회복/' + name)),
      ]),
    )
    for (let seed = 0; seed < count; seed++)
      for (const group of groups.slice(1))
        assert.deepEqual(
          series[group][seed].measures.slice(0, 2),
          series['계속'][seed].measures.slice(0, 2),
        )
    for (const group of groups) {
      const results = series[group]
      const measures = results[0].measures.map((stage, i) =>
        Object.fromEntries(
          Object.keys(stage).map((k) => [
            k,
            Math.round(mean(results.map((r) => r.measures[i][k])) * 10) / 10,
          ]),
        ),
      )
      const improved = results.filter(
        (r, i) =>
          r.measures[4].trust > series['계속'][i].measures[4].trust &&
          r.measures[4].stress < series['계속'][i].measures[4].stress,
      ).length
      summary.push({ diff, group, measures, improved })
    }
  }
  console.log(JSON.stringify({ count, groups, summary }))
  process.exit(0)
}
const output = {}
const hist = { 관계: {}, 진로: {} }
for (const diff of [0, 1, 2])
  for (const strat of strategies) {
    const results = Array.from({ length: count }, (_, i) => run(i, diff, strat))
    for (const r of results) for (const k of Object.keys(hist)) hist[k][r[k]] = (hist[k][r[k]] || 0) + 1
    output[diff + ' ' + strat] = Object.fromEntries(
      Object.keys(results[0])
        .filter((k) => !Object.hasOwn(hist, k))
        .map((k) => [k, Math.round(mean(results.map((r) => r[k])))]),
    )
  }
if (process.argv.includes('--json')) console.log(JSON.stringify({ count, strategies, output, hist }))
else {
  console.table(output)
  console.log(hist)
}
