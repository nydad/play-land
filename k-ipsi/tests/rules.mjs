import assert from 'node:assert/strict'
import { loadEngine } from './engine.mjs'
const e = loadEngine()
let n = 0
const test = (name, fn) => {
  fn()
  console.log('✓', name)
  n++
}
const fresh = (seed = 0, opts = {}) => {
  const s = e.makeFamily(opts, seed)
  e.clearMonth(s)
  return s
}
const exam = (...numbers) => ({ scores: numbers.map((grade) => ({ grade, raw: 0, point: 0 })) })
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b))
function graduate(seed = 12) {
  const s = fresh(seed)
  for (const k of e.skills) s[k] = 92
  s.집중 = 86
  s.자율 = 83
  s.성실 = 80
  s.portfolio = 4
  s.subjects = [2, 6]
  s.recommendations = ['고람대']
  for (const t of [88, 93, 100, 105, 112, 117]) {
    s.turn = t
    e.recordTerm(s)
  }
  s.turn = 119
  s.sat = e.csat(s)
  return s
}
test('가족 네 조합의 출발과 승급', () => {
  const ref = fresh(81)
  for (const mom of [0, 1])
    for (const girl of [0, 1]) {
      const s = fresh(81, { mom, girl })
      same(s.salary, ref.salary)
      same(s.temper, ref.temper)
      assert.equal(s.aptitude, ref.aptitude)
      assert.equal(e.parents(s)[0], mom ? '엄마' : '아빠')
      assert.equal(e.familyName(s), girl ? '딸' : '아들')
      s.turn = 11
      assert.equal(e.stamp(s), '초3 2월')
      s.turn = 12
      assert.equal(e.stamp(s), '초4 3월')
      s.turn = 119
      assert.equal(e.stamp(s), '고3 2월')
      s.turn = 120
      assert.equal(e.stamp(s), '재수 3월')
    }
})
test('숨은 성향 고정과 양면적인 반응', () => {
  const s = fresh(12),
    t = structuredClone(s.temper)
  for (; s.turn < 105; s.turn++) {
    e.clearMonth(s)
    s.plan.hobby = s.wish
    if (!e.safePlan(s)) throw Error('안전한 계획 없음')
    assert(e.settlePlan(s))
  }
  same(t, s.temper)
  const a = fresh(11),
    b = fresh(11)
  a.temper.competitive = true
  b.temper.competitive = false
  for (const z of [a, b])
    e.parentAction(
      z,
      e.actions.find((a) => a.key === 'success'),
    )
  assert(a.열정 > b.열정 && a.신뢰 > b.신뢰)
})
test('각 난이도의 소득 및 무작위 시작의 재현성', () => {
  const starts = [0, 1, 2].map((diff) => fresh(3, { diff }))
  assert(
    e.sum(starts[0].salary) > e.sum(starts[1].salary) &&
      e.sum(starts[1].salary) > e.sum(starts[2].salary),
  )
  same(fresh(93, { random: true }), fresh(93, { random: true }))
  const types = new Set()
  for (let i = 0; i < 512; ++i) {
    const s = fresh(i)
    types.add(e.vibe(s))
    assert(s.aptitude > 0)
  }
  assert.equal(types.size, 16)
})
test('이사비, 보증금, 부채, 다음 달 장면', () => {
  const s = fresh(8)
  s.현금 = 1000
  const initial = s.현금 + s.보증금 - s.debt
  assert.equal(e.relocate(s, 1, false), false)
  const o = e.relocation(s, 1, true)
  assert(o.draw > 0 && o.eligible)
  assert(e.relocate(s, 1, true))
  assert.equal(s.현금 + s.보증금 - s.debt, initial - o.cost)
  assert(!e.relocate(s, 0, false))
  const debit = s.debt
  assert(e.settlePlan(s))
  assert.equal(s.debt, debit - 20)
  s.turn++
  e.issueMonth(s)
  assert(s.queue.some((v) => v.id === 'moved' && v.kind === 'event'))
})
test('부모 세 칸의 시간과 중복 행동, 실제 픽업자', () => {
  const s = fresh()
  for (const key of ['listen', 'meet', 'overtime'])
    assert(
      e.parentAction(
        s,
        e.actions.find((a) => a.key === key),
      ),
    )
  assert(!e.parentAction(s, e.actions[0]))
  assert(!e.parentAction(s, e.actions[3]))
  assert.equal(s.actions.length, 3)
  assert.equal(s.현금, 1850 + 35 - 2)
  assert.equal(e.budget(s).spent, 20)
  s.turn++
  e.clearMonth(s)
  s.plan.lesson = 1
  s.plan.drive = 1
  s.partner.hours = 0
  assert.equal(e.budget(s).blocked, 'partner')
  assert(e.safePlan(s))
  assert(e.settlePlan(s))
  assert.notEqual(s.history.at(-1).driver, 0)
})
test('부부 관계와 미룬 약속의 후속 효과', () => {
  const f = fresh(9),
    g = fresh(9)
  f.부부 = 92
  g.부부 = 31
  assert(e.planPreview(f).tension < e.planPreview(g).tension)
  f.wish = 4
  f.plan.intent = 2
  assert(e.settlePlan(f))
  f.turn++
  e.clearMonth(f)
  assert.equal(f.wish, 4)
  assert(e.planPreview(f).missed)
  assert(e.settlePlan(f))
  assert.equal(f.broken, 1)
})
test('서사 데이터 양쪽 선택과 후속 장면 유효성', () => {
  const valid = new Set(['clinic', 'route', 'talk', 'clash'])
  for (const [source, rows] of [
    ['arc', e.branchRows],
    ['day', e.everyday],
    ['base', e.stories],
    ['tip', e.leads],
  ]) {
    for (const [i, r] of rows.entries()) {
      const item = { kind: 'event', source, id: source === 'arc' ? r[0] : i }
      for (const choice of [0, 1]) {
        const s = fresh(19)
        s.queue.push(item)
        const a = e.article(s, item)
        assert(a.place >= 0 && a.place < 36)
        assert(a.title && a.text && a.options[choice][0])
        for (const tag of a.options[choice][1].trim().split(/\s+/))
          assert(/^[가-힣]+[+-]\d+$/.test(tag), source + ' ' + item.id + ' ' + tag)
        assert(e.chooseArticle(s, item, choice))
        for (const event of s.due) assert(event.id === 'dateResolve' || e.branches[event.id])
        for (const immediate of s.queue.slice(1)) assert(valid.has(immediate.kind))
      }
    }
  }
})
test('세대별 지망 중복 제한과 학교 유지', () => {
  const s = fresh()
  const schools = e.schoolOptions(s),
    pairs = schools.map((names) => names.slice(0, 2))
  assert(!e.assignSchool(s, [pairs[0], [pairs[1][0], pairs[1][0]]]))
  assert(e.assignSchool(s, pairs))
  assert(s.school)
  assert(e.courseChoice(s, 3))
  assert(!e.courseChoice(s, 3))
})
test('192학점, 출석 경계와 선택과목 성취 차이, 학기 중복 정산', () => {
  assert(e.coursePass(true, 32 / 48, 40))
  assert(!e.coursePass(true, 32 / 48, 39))
  assert(e.coursePass(false, 32 / 48, 39))
  assert(!e.coursePass(false, 31 / 48, 99))
  for (const [r, b] of [
    [20, 1],
    [21, 2],
    [68, 2],
    [69, 3],
    [132, 3],
    [133, 4],
    [180, 4],
    [181, 5],
  ])
    assert.equal(e.classBand(r), b)
  const s = graduate()
  assert.equal(s.credits, 192)
  s.turn = 117
  e.recordTerm(s)
  assert.equal(s.credits, 192)
  const f = fresh()
  f.turn = 88
  f.flags.schoolMiss = 20
  e.recordTerm(f)
  assert(f.credits < 32)
  e.extraClass(f)
  e.extraClass(f)
  assert.equal(f.credits, 32)
})
test('학생부의 공동교육과정·예체능·사회 융합선택 석차', () => {
  const s = fresh()
  s.turn = 91
  e.courseChoice(s, 2, true)
  s.turn = 100
  const row = e.recordTerm(s)
  assert.equal(row.rows[4].band, null)
  assert(row.rows[5].art && !row.rows[5].band)
  const t = fresh()
  t.turn = 100
  t.subjects = [0]
  assert(!e.recordTerm(t).rows[3].band)
})
test('지원 6회, 같은 전형 중복, 추천, 같은 군, 수시 합격 후 정시 제한', () => {
  const s = graduate()
  assert(!e.canApply(s, 0))
  assert(e.canApply(s, 5, [0]))
  assert(e.canApply(s, 3, [0, 2, 4, 6, 9, 10]))
  assert(e.canApply(s, 1))
  assert(!e.canApply(s, 6))
  assert(e.validRegular(s, [0, 1, 12]))
  assert(!e.validRegular(s, [1, 2]))
  s.offers = [2]
  s.registered = null
  assert(!e.validRegular(s, [6]))
  e.startRetake(s, 1)
  assert(e.canApply(s, 6))
  assert(!s.sat)
  assert(s.lastExam)
  assert.equal(s.credits, 192)
})
test('3합 4의 수학 필수, 탐구 평균, 상위 1, 한국사 경계', () => {
  assert(e.gate(e.colleges[0], exam(1, 5, 1, 2, 4, 5)))
  assert(!e.gate(e.colleges[0], exam(1, 5, 1, 2, 4, 6)))
  assert(!e.gate(e.colleges[25], exam(1, 5, 1, 1, 1, 1)))
  assert(!e.gate(e.colleges[24], exam(1, 2, 4, 1, 2, 4)))
  assert(e.gate(e.colleges[25], exam(1, 2, 4, 1, 2, 4)))
  assert(e.gate(e.colleges[6], exam(2, 3, 6, 4, 5, 5)))
  assert(!e.gate(e.colleges[6], exam(3, 3, 6, 4, 5, 5)))
  assert(e.gate(e.colleges[4], exam(1, 2, 3, 2, 8, 4)))
  assert(!e.gate(e.colleges[4], exam(1, 2, 4, 2, 8, 4)))
})

test('비수도권 중학교 이력과 고교 권역, 농어촌 6년 거주', () => {
  const s = fresh()
  for (s.turn = 48; s.turn < 120; s.turn++) {
    s.area = s.turn < 84 ? 4 : 6
    e.recordLocation(s)
  }
  assert(!e.eligibility(s, e.colleges[24]))
  assert(e.eligibility(s, e.colleges[26]))
  assert(e.eligibility(s, e.colleges[29]))
  s.residences[12].area = 0
  assert(e.eligibility(s, e.colleges[24]))
  const f = fresh()
  f.area = 5
  for (f.turn = 48; f.turn < 120; f.turn++) e.recordLocation(f)
  assert(!e.eligibility(f, e.colleges[29]))
  f.area = 0
  e.recordLocation(f)
  assert(!e.eligibility(f, e.colleges[29]))
  f.residences[59].school = 4
  assert(e.eligibility(f, e.colleges[29]))
})
test('수능 난도와 원점수, 영어 및 한국사 절대평가, 새로고침 불변', () => {
  const types = new Set()
  for (let i = 0; i < 80; i++) {
    const s = fresh(i)
    s.turn = 116
    for (const k of e.skills) s[k] = i + 20
    types.add(e.examDifficulty(s))
    same(e.csat(s), e.csat(structuredClone(s)))
    for (const force of [0, 1, 2]) {
      const sc = e.csat(s, 'real', force).scores
      sc.forEach((q, j) => {
        assert(q.raw >= 0 && q.raw <= (j > 2 ? 50 : 100))
        assert(q.grade >= 1 && q.grade <= 9)
      })
      assert.equal(sc[2].grade, Math.max(1, Math.min(9, Math.ceil((100 - sc[2].raw) / 10))))
      assert.equal(sc[5].grade, Math.max(1, Math.min(9, 1 + Math.ceil((40 - sc[5].raw) / 5))))
    }
  }
  assert.equal(types.size, 3)
})
test('지원 때 고정한 기록, 대학별 고사 결시, 예비와 충원 구분', () => {
  const s = graduate()
  s.picks = [0]
  s.scoreFreeze = { 0: 94 }
  s.sat = exam(1, 2, 2, 1, 1, 4)
  e.captureOffers(s, false)
  same(s.offers, [0])
  s.수학 = 10
  assert.equal(e.evaluateOffers(s)[0].score, 94)
  s.flags.forgone = 0
  e.captureOffers(s, false)
  assert(!s.offers.length)
  assert(!s.pending.length)
  s.flags.forgone = null
  s.scoreFreeze[0] = s.outcomes[0].cut - 1
  e.captureOffers(s, false)
  assert(s.outcomes[0].wait && !s.offers.length)
  assert(e.validRegular(s, [0]))
  s.offers.push(0)
  assert(!e.validRegular(s, [0]))
})
test('일반대 정시 등록 유지 시 추가모집 금지', () => {
  const s = graduate()
  s.admission = '수시'
  assert(!e.canJoinExtra(s))
  s.admission = '정시'
  s.registered = 0
  assert(!e.canJoinExtra(s))
  s.registered = null
  assert(e.canJoinExtra(s))
  assert(e.extraResults(s, e.lastVacancies(s)[0]))
})
test('같은 한국대 의예과에서도 가족 관계 일곱 갈래를 독립 재현', () => {
  const cases = [
    [87, 88, 20, 90, 0, 'home'],
    [14, 21, 36, 45, 0, 'distance'],
    [54, 55, 35, 51, 0, 'repair'],
    [85, 88, 67, 85, 0, 'breath'],
    [35, 91, 23, 62, 0, 'uneven'],
    [67, 69, 15, 67, 0, 'separate'],
    [88, 88, 22, 80, 17, 'listener'],
  ]
  for (const [trust, other, stress, bond, rides, want] of cases) {
    const s = graduate()
    s.신뢰 = trust
    s.다른신뢰 = other
    s.스트레스 = stress
    s.부부 = bond
    s.history = Array.from({ length: rides }, () => ({ driver: 0 }))
    s.record = Array.from({ length: 119 }, () => ({
      trust,
      other,
      stress,
      bond,
      drive: 70,
      diligence: 72,
      tired: 19,
    }))
    s.admission = '수시'
    s.offers = [0]
    s.registered = 0
    assert(e.enroll(s, 0))
    assert(!e.enroll(s, 0))
    assert.equal(s.end.tie, want)
    for (const id of [-1, 3, 16, 21]) assert.equal(e.epilogue(s, id).tie, want)
  }
})
test('마지막 한 달로 관계 기록을 덮지 않으며 진학하지 않아도 창작자 경로 가능', () => {
  let creator = false
  for (let seed = 0; seed < 40; seed++) {
    const s = graduate(seed)
    s.신뢰 = 0
    s.다른신뢰 = 0
    s.record = Array.from({ length: 119 }, () => ({
      trust: 95,
      other: 96,
      stress: 15,
      bond: 89,
      drive: 80,
      diligence: 75,
      tired: 19,
    }))
    s.history = Array.from({ length: 21 }, () => ({ hobby: 5 }))
    const ep = e.epilogue(s, -1)
    assert.notEqual(ep.tie, 'distance')
    if (ep.headline === '구독자 십만 번째 밤') creator = true
  }
  assert(creator)
})
test('부족한 잔액, 192학점과 등록 조건, 등록금 한 번만 정산', () => {
  const s = graduate()
  assert(!e.enroll(s, 3))
  s.offers = [3]
  assert(!e.enroll(s, 3))
  s.registered = 3
  s.현금 = 10
  s.credits = 191
  assert(!e.enroll(s, 3))
  s.credits = 192
  assert(e.enroll(s, 3))
  assert.equal(s.end.loan, s.end.cost.total - 10)
  assert.equal(s.현금, 0)
  assert(!e.enroll(s, 3))
})
test('200개 사건의 400개 선택에서 반응과 연결을 확인', () => {
  const sets = {
    arc: Object.keys(e.branches),
    base: e.stories.map((r, i) => i),
    day: e.everyday.map((r, i) => i),
    tip: e.leads.map((r, i) => i),
  }
  assert.equal(Object.values(sets).flat().length, 200)
  assert.equal(e.baseReplies.length, e.stories.length)
  assert.equal(e.dayReplies.length, e.everyday.length)
  for (const [source, keys] of Object.entries(sets))
    for (const id of keys) {
      for (const i of [0, 1]) {
        const s = fresh(861)
        const task = { kind: 'event', source, id }
        s.queue.push(task)
        const article = e.article(s, task)
        assert(article.place >= 0 && article.place < 36)
        const result = e.chooseArticle(s, task, i)
        assert(result.body && result.body.length >= 8, source + ' ' + id + ' ' + i)
        assert(!/undefined|NaN|null|aptitude|아이큐|IQ/.test(JSON.stringify(result)))
        for (const d of s.due) assert(d.id === 'dateResolve' || e.branches[d.id], d.id)
      }
    }
})
test('학교 첫 합창, 해마다 자석 한 개, 봄의 약속과 몇 년 후 회상은 한 번씩', () => {
  for (const good of [false, true]) {
    const s = fresh(123)
    e.chooseArticle(s, { source: 'base', id: 0 }, 1)
    s.turn = 11
    assert(e.newMagnet(s, 'family'))
    assert(!e.newMagnet(s, 'listen'))
    assert.match(s.keepsakes[0].thing, /영상/)
    for (s.turn = 12; s.turn < 15; s.turn++) {
      e.clearMonth(s)
      s.plan.hobby = good && s.turn === 13 ? 7 : 0
      assert(e.settlePlan(s))
      assert(!e.finishPromise(s))
    }
    assert(e.finishPromise(s))
    assert(!e.finishPromise(s))
    assert.equal(s.broken, good ? 0 : 1)
    assert.equal(s.keepsakes[0].resolved, good ? 'kept' : 'missed')
    s.turn = 27
    assert(e.memoryEcho(s))
    assert(!e.memoryEcho(s))
  }
})
test('피로 누적 시 아이가 먼저 제안하고, 수용과 고수는 다른 결과를 한 번만 남긴다', () => {
  const s = fresh(9)
  s.plan.lesson = 2
  s.plan.pace = 2
  s.피로 = 82
  s.스트레스 = 67
  const d = structuredClone(s)
  assert.equal(e.counterOffer(s).offer.lesson, 5)
  assert(e.respondToOffer(s, true))
  assert(e.respondToOffer(d, false))
  assert(!e.respondToOffer(s, true) && !e.respondToOffer(d, false))
  assert(e.settlePlan(s) && e.settlePlan(d))
  assert(s.피로 < d.피로 && s.신뢰 > d.신뢰)
  assert(s.현금 > d.현금)
})
test('주별 라이딩, 집안 교대와 부업은 같은 시간 예산을 쓴다', () => {
  const s = fresh(17, { mom: 1 })
  s.partner.hours = 15
  s.partner.money = 23
  s.partner.busy = 2
  s.plan.lesson = 1
  const mine = e.budget(s)
  s.plan.drive = 3
  s.plan.shift = [0, 1, 1, 2]
  const split = e.budget(s)
  assert(split.transport.rush && split.transport.split)
  assert(mine.spent > split.spent)
  assert(split.shared > 0 && split.transport.wait > 0)
  const old = s.현금
  assert(e.parentAction(s, e.gigOptions(s)[1]))
  assert(!e.parentAction(s, e.gigOptions(s)[0]))
  assert.equal(s.현금, old + 15)
  const hrs = s.partner.hours
  assert(
    e.parentAction(
      s,
      e.actions.find((a) => a.key === 'swap'),
    ),
  )
  assert.equal(s.partner.hours, hrs + 5)
  assert(
    e.parentAction(
      s,
      e.actions.find((a) => a.key === 'listen'),
    ),
  )
  assert(e.actionReason(s, e.actions[0]))
  assert(e.safePlan(s))
  assert(e.settlePlan(s))
})
test('초3 방과후 한도를 학원비와 분리하고 같은 기수에 이중 차감하지 않기', () => {
  const s = fresh(0)
  s.turn = 1
  e.clearMonth(s)
  const bank = s.현금
  const spring = e.chooseCare(s, [2, 2])
  assert.equal(spring.b.total, 50)
  assert.equal(s.현금, bank)
  assert.equal(e.remainingCare(s), 0)
  assert.equal(s.extra.시간, 8)
  assert(!e.chooseCare(s, [2, 2]))
  s.turn = 2
  e.clearMonth(s)
  assert.equal(s.extra.시간, 8)
  s.turn = 4
  e.clearMonth(s)
  assert.equal(s.extra.시간, 0)
  s.turn = 6
  e.clearMonth(s)
  const autumn = e.chooseCare(s, [1, 0])
  assert.equal(autumn.b.cash, 14)
  assert.equal(s.extra.부모시간, 4)
  s.plan.lesson = 1
  assert.equal(e.budget(s).paid, e.lessons[1].cost)
  const other = fresh(223)
  other.turn = 6
  e.clearMonth(other)
  e.chooseArticle(other, { source: 'base', id: 2 }, 0)
  assert.equal(e.remainingCare(other), 43)
  assert.equal(e.chooseCare(other, [2, 2]).b.cash, 7)
  other.turn = 12
  assert.equal(e.remainingCare(other), 0)
})
test('정시 단계형은 수능을 먼저, 서류와 겨울 면접은 통과자에게만', () => {
  const s = graduate()
  const high = { scores: Array.from({ length: 6 }, () => ({ grade: 1, point: 99 })) }
  const low = { scores: Array.from({ length: 6 }, () => ({ grade: 6, point: 61 })) }
  const task = e.colleges[1]
  assert.equal(e.regularType(task), '단계형')
  const a = e.regularParts(s, task, high),
    b = e.regularParts(s, task, low)
  assert(a.invited && !b.invited)
  assert.equal(e.mixRegular(a, 100) - e.mixRegular(a, 60), 2)
  assert.equal(e.regularType(e.colleges[7]), '서류')
  assert.equal(e.regularType(e.colleges[4]), '서류')
  s.regular = [1]
  s.sat = low
  s.winterFreeze = e.freezeRegular(s)
  s.flags.winterInterview = 100
  assert.equal(e.evaluateOffers(s, true)[0].result, '수능 1단계 마감')
  s.sat = high
  s.winterFreeze = e.freezeRegular(s)
  assert(e.evaluateOffers(s, true)[0].win)
})
test('재수 때 고교 기록과 전년도 모평은 남고 올해 모평과 학생부는 섞이지 않는다', () => {
  const s = graduate()
  s.turn = 119
  s.mock = [{ turn: 113, mean: 27 }]
  e.startRetake(s, 0)
  const before = e.earlyScore(s, e.colleges[2]),
    last = e.roadmap(s).학종
  assert.equal(s.lastMock.length, 1)
  assert.equal(s.mock.length, 0)
  assert.equal(e.roadmap(s).ready, false)
  s.성실 = 15
  s.표현 = 100
  s.자율 = 10
  s.portfolio = 9
  s.국어 = 50
  s.수학 = 45
  assert.equal(last, e.roadmap(s).학종)
  assert.equal(e.earlyScore(s, e.colleges[2]), before)
  s.turn = 123
  const now = e.mockTest(s)
  assert.equal(e.roadmap(s).정시, now.mean)
})
test('보고서의 수행평가 계산과 전형별 최저 사례를 그대로 재현', () => {
  const parts = { mid: 88, oral: 9, practical: 8 }
  assert.equal(e.labTotal(parts, 92), 88)
  assert.equal(e.labTotal({ ...parts, practical: 9 }, 92), 90)
  const scores = exam(3, 2, 1, 1, 3, 4)
  assert(!e.gate(e.colleges[24], scores))
  assert(e.gate(e.colleges[25], scores))
  assert(!e.gate(e.colleges[4], scores))
})
test('서류 일괄전형에는 대학별 면접이 없고 정시 충실도와는 별도', () => {
  const s = graduate()
  const records = e.colleges.filter((c) => c.kind === '종합' && !e.hasInterview(c))
  same(
    records.map((v) => v.id),
    [12, 15, 23, 31],
  )
  s.picks = records.map((v) => v.id)
  assert.equal(e.listFinalists(s).length, 0)
  assert(records.every((c) => !e.eligibleForTest(s, c.id) && e.admissionLabel(c) === '종합 · 서류형'))
  for (const i of [24, 25, 30]) assert.equal(e.regularType(e.colleges[i]), '충실도')
  assert.equal(e.regularType(e.colleges[12]), '수능')
})
test('중급 가정의 월 43만 원, 이동 9시간과 부모 당번 18시간', () => {
  const s = fresh(7, { diff: 1 })
  s.turn = 48
  e.clearMonth(s)
  s.partner.money = 0
  const b = e.budget(s, { ...s.plan, lesson: 1, hobby: 1, drive: 0 })
  same(
    [b.fixed, b.housing, b.paid, b.rides, b.net, b.travel, b.transport.mine],
    [352, 92, 33, 7, 43, 9, 18],
  )
})
test('아이가 가져온 원서는 자격을 확인하고 약속은 지원 여부로만 판단', () => {
  assert(e.colleges.every((c) => e.wishLines[c.major].length === 2))
  for (const regular of [true, false])
    for (let i = 0; i < 24; i++) {
      const s = graduate(110 + i)
      s.turn = regular ? 118 : 114
      e.clearMonth(s)
      s.interests[i % 4] = 100
      const pick = e.childCard(s, regular)
      assert(pick && pick.field === i % 4)
      assert(!e.eligibility(s, pick))
      if (!regular) assert(!e.canApply(s, pick.id, []))
      assert(e.discussApplication(s, regular, true))
      assert(!e.discussApplication(s, regular, true))
      assert.equal(s.extra.부모시간, 2)
      const both = structuredClone(s),
        loose = structuredClone(s)
      assert(e.resolveApplicationTalk(both, regular, [pick.id]))
      both.offers = []
      const before = both.신뢰
      assert(!e.resolveApplicationTalk(both, regular, []))
      assert.equal(both.신뢰, before)
      assert(e.resolveApplicationTalk(loose, regular, []))
      assert.equal(both.broken + 1, loose.broken)
      assert(both.신뢰 > loose.신뢰 && both.스트레스 < loose.스트레스)
      assert(e.applicationEcho(both, -1).includes(pick.title))
      assert(e.applicationEcho(both, pick.id).includes('수업표'))
      assert(e.applicationEcho(loose, -1).includes('지원 얘기'))
    }
})
test('11개 생활권의 라이딩 퍼즐과 식사·우회비·시각 계산', () => {
  const skies = new Set()
  for (let seed = 0; seed < 32; seed++)
    for (let area = 0; area < e.towns.length; area++) {
      const s = fresh(seed)
      s.area = area
      for (const meal of [0, 1, 2])
        for (const driver of [0, 1, 2]) {
          const q = e.pickupPlan(s, driver, meal, false, false)
          const bypass = e.pickupPlan(s, driver, meal, false, true)
          const late = e.pickupPlan(s, driver, meal, true, true)
          skies.add(q.raining)
          assert.equal(q.time, q.eating + q.ride + 4)
          assert.equal(q.time - bypass.time, driver === 2 ? 0 : q.raining ? 8 : 4)
          assert.equal(bypass.cost - q.cost, Number(driver !== 2))
          assert.equal(late.margin, bypass.margin + 30)
          assert(late.margin >= 0)
          assert.match(q.fmt, /^17:[0-5][0-9]$/)
          s.partner.hours = 0
          assert(e.pickupPlan(s, 1, meal, false).reason)
        }
    }
  assert.equal(skies.size, 2)
})
test('이사 가견적에 실제 계약과 동일한 월말 수지·이동 시간·등록 유지를 적용', () => {
  const s = fresh(31, { diff: 0 })
  s.turn = 113
  s.현금 = 5400
  s.school = e.towns[s.area][5][1]
  s.schoolArea = s.area
  s.plan.lesson = 3
  s.flags.classUntil = 116
  e.clearMonth(s)
  const original = structuredClone(s)
  for (let i = 0; i < e.towns.length; i++) {
    if (i === s.area) continue
    const proposal = e.relocationPreview(s, i, false)
    const copy = structuredClone(s)
    assert(e.relocate(copy, i, false))
    same(proposal.after, e.budget(copy))
    same(s, original)
  }
  assert.equal(e.relocationPreview(s, s.area, false), null)
  const medical = fresh(0)
  medical.area = 6
  medical.schoolArea = 6
  medical.school = e.towns[6][5][0]
  medical.현금 = 4000
  for (medical.turn = 48; medical.turn < 117; medical.turn++) e.recordLocation(medical)
  medical.registered = 24
  medical.offers = [24]
  assert.equal(e.relocationPreview(medical, 0, false).signUp, null)
  assert.equal(e.relocationPreview(medical, 5, false).signUp, 24)
  assert.equal(medical.registered, 24)
})
test('운동과 휴식의 피로 예상은 상하한을 반영한다', () => {
  const s = fresh(9)
  for (const h of [0, 3, 6])
    for (const f of [2, 40, 95]) {
      s.plan.hobby = h
      s.피로 = f
      const b = e.planPreview(s)
      const expected = Math.min(100, Math.max(0, f + b.fatigue))
      assert.equal(e.estimateTired(s, b), Math.max(0, expected - (h === 3 ? 3 : 0)) - f)
    }
})
test('25개 전공의 두 가지 후일담 모두 도달하고 학교 이름만 바꿔도 동일하다', () => {
  const unique = new Set()
  for (const major of new Set(e.colleges.map((c) => c.major))) {
    const c = e.colleges.find((c) => c.major === major)
    const pages = e.workingLives[major].slice(1)
    assert.equal(pages.length, 2)
    const seen = new Set()
    for (let seed = 0; seed < 140; seed++) {
      const z = fresh(seed)
      z.interests[c.field] = 100
      const record = seed % 2 === 0
      z.성실 = record ? 79 : 50
      z.열정 = record ? 78 : 60
      z.과학 = record ? 81 : 55
      z.표현 = record ? 65 : 75
      const m = e.endingMetrics(z),
        result = e.careerEnding(z, c, m)
      same(result, e.careerEnding(z, { ...c, school: '다른 이름' }, m))
      assert(result[2] >= 0 && result[2] < 36 && result[1].length > 18)
      seen.add(result[0])
      unique.add(result[0])
    }
    assert(
      pages.every((p) => seen.has(p[0])),
      major + '의 후일담 누락',
    )
  }
  assert.equal(unique.size, 50)
})
test('비진학 뒤에도 이어 온 취미와 관계가 각각 남는다', () => {
  const s = graduate()
  s.열정 = 83
  s.성실 = 67
  for (const [hobby, name] of [
    [4, '서점 한쪽의 첫 책'],
    [3, '운동장의 저녁 반'],
    [2, '오늘도 시제품'],
    [0, '첫 월급의 쓰임'],
  ]) {
    s.history = Array.from({ length: 23 }, () => ({ hobby }))
    const a = e.epilogue(s, -1)
    assert.equal(a.headline, name)
    assert.equal(a.tie, e.epilogue(s, 0).tie)
  }
})
test('운동·나들이·귀가 대화를 포함한 월말 상태를 회고록에 기록한다', () => {
  let rides = 0
  for (let seed = 0; seed < 36; seed++) {
    for (const hobby of [3, 7]) {
      const s = fresh(seed)
      Object.assign(s.plan, { lesson: 1, pace: 0, drive: 0, hobby })
      Object.assign(s, { 신뢰: 85, 피로: 32, 부부: 61, 체력: 82 })
      const result = e.settlePlan(s)
      assert(result)
      if (result.message.includes('돌아오는 차')) rides++
      same(s.record.at(-1), {
        turn: s.turn,
        trust: s.신뢰,
        other: s.다른신뢰,
        stress: s.스트레스,
        diligence: s.성실,
        drive: s.열정,
        bond: s.부부,
        tired: s.피로,
      })
    }
  }
  assert(rides > 0)
})
console.log(n + '개 규칙 묶음 통과')
