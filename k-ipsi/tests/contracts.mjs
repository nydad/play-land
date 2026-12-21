// 인위적인 경계 조건을 넣는 검사. 월별 실도달 검사 paths.mjs, 브라우저 클릭 검사와 구분한다.
import assert from 'node:assert/strict'
import { loadEngine } from './engine.mjs'
const e = loadEngine()
let suites = 0
function probe(label, check) {
  check()
  console.log('✓', label)
  suites++
}
function at(turn, seed = 1, diff = 1) {
  const s = e.makeFamily({ diff }, seed)
  s.turn = turn
  e.clearMonth(s)
  return s
}
const direct = (s, id, i) => e.chooseArticle(s, { kind: 'event', source: 'arc', id }, i)
const act = (s, key, extra = {}) =>
  e.parentAction(s, { ...e.actions.find((a) => a.key === key), ...extra })
probe('224건에서 서로 다른 선택과 후일담. 효과 문자열이 중간에 끊기지 않음', () => {
  const seen = new Set()
  for (const [source, rows] of Object.entries({
    base: e.stories,
    day: e.everyday,
    tip: e.leads,
    arc: e.branchRows,
  })) {
    rows.forEach((r, j) => {
      const id = source === 'arc' ? r[0] : j
      const item = { kind: 'event', source, id }
      const s = at(63)
      const article = e.article(s, item)
      const options = article.options
      assert.equal(options.length, 2)
      assert.notEqual(options[0][0], options[1][0], article.title)
      assert(!seen.has(source + '/' + id))
      seen.add(source + '/' + id)
      const lines = options.map((_, i) => {
        const copy = structuredClone(s)
        copy.flags.checked = 100
        const response = e.chooseArticle(copy, item, i)
        assert(response)
        assert(
          !response.effect.replace(/[가-힣]+[+-]\d+|\s/g, ''),
          source + '/' + id + ' ' + response.effect,
        )
        return response.body
      })
      assert.notEqual(...lines)
    })
  }
  assert.equal(seen.size, 224)
})
probe('달력과 월초 일정 132개월 대조 및 마감의 학년 전환', () => {
  for (let turn = 0; turn < 132; turn++) {
    const s = at(turn)
    const before = JSON.stringify(s)
    const agenda = e.comingUp(s)
    assert.equal(JSON.stringify(s), before)
    if (turn === 119 || turn === 131) {
      assert(!agenda.length)
      continue
    }
    assert(agenda.length > 0 && agenda.length <= 3)
    assert(agenda.every((d) => d.turn > turn && d.entries.every((x) => x?.length === 2)))
    const real = e.scheduledTasks(s)
    e.issueMonth(s)
    if (real.length)
      assert.deepEqual(
        real,
        s.queue.slice(-real.length).map((i) => i.kind),
      )
  }
  for (const [turn, kind] of [
    [1, 'care'],
    [4, 'holiday'],
    [62, 'rubric'],
    [81, 'school'],
    [83, 'placement'],
    [87, 'experiment'],
    [90, 'course'],
    [92, 'rush'],
    [105, 'rush'],
    [110, 'recommend'],
    [113, 'mock'],
    [113, 'rush'],
    [114, 'apply'],
    [115, 'pray'],
    [116, 'exam'],
    [118, 'regular'],
    [126, 'apply'],
    [128, 'exam'],
    [130, 'regular'],
  ]) {
    assert(e.scheduledTasks(at(turn)).includes(kind), turn + ' / ' + kind)
  }
})
probe('학교급이 바뀌면 예전 보건실 연락이 고1 출결에 남지 않음', () => {
  const s = at(43)
  direct(s, 'health', 0)
  assert(!s.flags.schoolMiss)
  s.turn = 88
  const a = e.recordTerm(s).rows
  const b = e.recordTerm(at(88)).rows
  assert.deepEqual(
    a.map((r) => r.attended),
    b.map((r) => r.attended),
  )
  assert(a.every((r) => r.attended === 1))
})
probe('학부모 모임의 학년·계절·새 소식과 소진 시 비용 및 시간 보존', () => {
  const seasons = {
    0: [2, 3, 4, 5],
    8: [5, 6, 7],
    11: [3, 4, 5, 6],
    17: [6, 7, 12, 1],
    20: [4, 5, 6, 7, 8],
    22: [3, 4, 5, 6, 7],
    23: [7, 8, 9, 10],
  }
  for (let turn = 0; turn < 131; turn++) {
    const s = at(turn)
    for (const id of e.availableTips(s)) {
      const row = e.leads[id]
      if (seasons[id]) assert(seasons[id].includes(e.month(s)))
      if (row[7] != null) assert(e.year(s) >= row[7] && e.year(s) <= row[8])
    }
    e.leads.forEach((_, i) => (s.seen['tip' + i] = true))
    assert.equal(e.dynamicArticle(s), null)
    const before = JSON.stringify(s)
    assert(!act(s, 'meet'))
    assert.equal(JSON.stringify(s), before)
  }
})
probe('남의 집 이야기를 끊겠다는 약속을 지킨 집과 어긴 집의 다음 대화가 다름', () => {
  const a = at(71)
  a.flags.comparisons = 4
  a.flags.lastComparison = 70
  a.신뢰 = 40
  assert.equal(e.arcAt(a), 'myStory')
  direct(a, 'myStory', 0)
  assert.equal(a.due.at(-1).turn, 73)
  a.turn = 72
  e.clearMonth(a)
  const b = structuredClone(a)
  assert(act(b, 'success'))
  a.turn = b.turn = 73
  const item = { kind: 'event', source: 'arc', id: 'silence' }
  assert.notEqual(e.article(a, item).text, e.article(b, item).text)
  const x = direct(a, 'silence', 1)
  const y = direct(b, 'silence', 1)
  assert(x.body !== y.body && a.신뢰 > b.신뢰 && a.스트레스 < b.스트레스)
  assert(a.flags.keptDinner && !b.flags.keptDinner)
})
probe('중학 시절의 연애 지속·작별과 이후의 시간 사용', () => {
  const s = at(75)
  direct(s, 'stay', 0)
  s.turn = 91
  assert.equal(e.arcAt(s), 'lateTrain')
  const b = structuredClone(s)
  direct(s, 'lateTrain', 0)
  direct(b, 'lateTrain', 1)
  assert(s.due.some((v) => v.id === 'librarySeat' && v.turn === 93))
  assert(b.due.some((v) => v.id === 'stayFriends' && v.turn === 92))
  s.turn = 93
  b.turn = 92
  direct(s, 'librarySeat', 0)
  direct(b, 'stayFriends', 0)
  s.turn = b.turn = 94
  assert.equal(e.wants(s), 1)
  assert(b.flags.dateUntil < 0)
  b.seen.stay = false
  b.seen.part = true
  b.turn = 91
  assert.notEqual(e.arcAt(b), 'lateTrain')
})
probe('공통원서 연습에서 오답·재선택·중복 클릭은 제출도 과금도 하지 않음', () => {
  for (const turn of [114, 118, 126, 130]) {
    const s = at(turn),
      regular = e.month(s) === 1
    const item = e.submissionPractice(s, regular, [0, 1])
    s.queue = [item]
    const balance = s.현금
    for (let step = 0; step < 4; step++) {
      item.step = step
      item.missed = []
      for (const i of [2, 1, 0]) {
        assert(e.checkRoll(s, item, i))
        assert(!e.checkRoll(s, item, i))
        assert.equal(item.explain.correct, i === 0)
        item.explain = null
        if (i) assert(!e.checkRoll(s, item, i))
      }
    }
    assert.equal(item.mistakes, 8)
    assert.equal(balance, s.현금)
    assert(!s.submissions)
    const r = e.issueReceipts(s, regular, [0, 1], regular ? 4 : 5)
    assert.equal(r.amount, regular ? 8 : 10)
    assert(!e.issueReceipts(s, regular, [1], 5))
    assert.equal(new Set(r.applications.map((a) => a.code)).size, 2)
  }
})
probe('가상 36개 모집단위의 수시와 정시, 자격과 환산, 최초 합격·탈락 양끝', () => {
  assert.equal(e.colleges.length, 36)
  let checked = 0
  for (const c of e.colleges)
    for (const high of [true, false]) {
      const s = at(0, 3)
      const success = high ? 100 : 20
      s.area = s.schoolArea = c.special === '농어촌 6년' ? 5 : c.area
      for (s.turn = 48; s.turn < 120; s.turn++) e.recordLocation(s)
      s.turn = 119
      for (const k of [...e.skills, '자율', '성실', '집중', '열정']) s[k] = success
      s.portfolio = high ? 15 : 0
      s.credits = 192
      s.subjects = [c.field, c.field + 4]
      s.recommendations = [c.school]
      for (const t of [88, 93, 100, 105, 112, 117]) {
        s.turn = t
        e.recordTerm(s)
      }
      s.turn = 119
      s.sat = {
        scores: [0, 1, 2, 3, 4, 5].map(() => ({ grade: high ? 1 : 9, point: success, raw: success })),
      }
      s.flags.winterInterview = success
      assert.equal(e.canApply(s, c.id), '', c.title)
      assert(e.validRegular(s, [c.id]))
      s.picks = [c.id]
      s.regular = [c.id]
      s.scoreFreeze = e.freezeApplication(s)
      s.winterFreeze = e.freezeRegular(s)
      for (const mode of [false, true]) {
        const outcome = e.evaluateOffers(s, mode)[0]
        assert(Number.isFinite(outcome.score))
        assert.equal(outcome.win, high, JSON.stringify({ c, mode, outcome }))
        assert(!outcome.wait)
        checked++
      }
      if (c.special) {
        s.residences.splice(12, 1)
        assert(e.eligibility(s, c))
        assert(!e.validRegular(s, [c.id]))
        assert.equal(e.evaluateOffers(s)[0].result, '자격 미충족')
      }
    }
  assert.equal(checked, 144)
})
probe('12개월 통장 · 이벤트, 부업, 이사, 빚과 수업료를 한 번씩만 반영', () => {
  for (let diff = 0; diff < 3; diff++)
    for (let job = 0; job < 3; job++) {
      const s = at(0, 3, diff)
      const start = s.현금
      assert(e.parentAction(s, e.gigOptions(s)[job]))
      e.applyEffects(s, '현금-3')
      const pay = e.gigs[job].pay
      assert.equal(s.현금, start + pay - 3)
      let net = 0
      for (let t = 0; t < 12; t++) {
        if (t) {
          s.turn = t
          e.clearMonth(s)
        }
        if (t === 3) assert(e.relocate(s, s.area === 5 ? 0 : 5, true))
        Object.assign(s.plan, { lesson: t % 2 ? 0 : 2, hobby: 0 })
        assert(e.safePlan(s))
        const f = e.monthlyCash(s),
          b = e.budget(s)
        const outflow =
          b.fixed + b.rides + b.hobby[1] + b.housing + b.repay + b.interest + b.paid + b.repeat
        assert.equal(f.paid, t === 0 ? pay : 0)
        if (!t) assert.equal(f.other, -3)
        assert.equal(f.change, f.paid + f.other + b.work - outflow)
        const change = e.settlePlan(s)
        assert.equal(change.net, b.work - outflow)
        const history = s.history.at(-1)
        assert.equal(history.change, f.change)
        assert.equal(history.cash, s.현금)
        assert.equal(history.cash, f.end)
        assert.equal(history.tuition, b.paid + b.repeat)
        net += history.change
      }
      assert.equal(s.현금, start + net)
    }
})
probe('재수 기숙사 필수비가 모자라도 부업과 휴식 가능. 같은 이사 장면은 한 번', () => {
  const s = at(12, 22, 0)
  s.현금 = 6300
  assert(e.relocate(s, 0, true))
  s.turn++
  e.issueMonth(s)
  assert.equal(s.queue.filter((r) => r.id === 'moved').length, 1)
  direct(s, 'moved', 0)
  assert(e.relocate(s, 5, false))
  s.turn++
  e.issueMonth(s)
  assert(!s.queue.some((r) => r.id === 'moved'))
  assert(s.notes.some((n) => /체육복|이삿짐/.test(n)))
  const tight = at(119, 31, 2)
  tight.현금 = 4
  e.startRetake(tight, 3)
  e.issueMonth(tight)
  tight.plan.hobby = 7
  assert.equal(e.budget(tight).blocked, 'money')
  assert(e.safePlan(tight))
  assert(e.monthlyCash(tight).end < 0)
  const predicted = e.monthlyCash(tight)
  assert(e.settlePlan(tight))
  tight.turn++
  e.issueMonth(tight)
  assert.equal(tight.현금, predicted.end)
  assert(e.parentAction(tight, e.gigOptions(tight)[1]))
  assert.equal(tight.현금, predicted.end + 15)
  assert(e.safePlan(tight))
})
console.log(suites + '개 연속·경계 검사 통과')
