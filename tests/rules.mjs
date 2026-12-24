// 입시와 살림의 규칙. 값을 손으로 계산할 수 있는 것만 못 박아 둔다. 글귀와 대학 이름에는 기대지 않는다.
//   node tests/rules.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createContext, runInContext, runInThisContext } from 'node:vm'
import { codeOf, gameFiles } from '../build/web.mjs'
import { line, miscounted, readScore, score } from '../tools/sound_check.mjs'
import { engine as e, familyOf, policyOf, sayMissing } from './engine.mjs'
import { suite } from './kit.mjs'

const { test, finish } = suite('규칙')
sayMissing()
const same = (a, b, why) => assert.equal(JSON.stringify(a), JSON.stringify(b), why)
const copy = (s) => structuredClone(s)
const near = (a, b, why) => assert(Math.abs(a - b) < 0.05, `${why || ''} ${a} / ${b}`)
// 그달 첫 주에 서 있는 가족
function at(turn, seed = 1, options = {}) {
  const s = e.makeFamily(options, seed)
  s.turn = turn
  s.board = e.planBoard(s, 'balance')
  e.issueMonth(s)
  return s
}
const terms = [88, 93, 100, 105, 112, 117]
// 공부 잘하는 고3 졸업생
function graduate(seed = 12) {
  const s = e.makeFamily({}, seed)
  for (const k of e.skills) s[k] = 92
  Object.assign(s, { 집중: 86, 자율: 83, 성실: 80, portfolio: 4, subjects: [2, 6], joints: ['local', 'local'] })
  s.recommendations = [e.colleges[6].school]
  for (const t of terms) {
    s.turn = t
    e.recordTerm(s)
  }
  s.turn = 119
  s.sat = e.csat(s)
  return s
}
const exam = (...grades) => ({ scores: grades.map((grade) => ({ grade, raw: 0, point: 0 })) })
const marks = (grade, point) => ({ scores: Array.from({ length: 6 }, () => ({ grade, point, raw: point })) })
// 48(중1 3월)부터 졸업까지 한 달도 빠짐없이 산 기록
function lived(s, areaAt) {
  for (s.turn = 48; s.turn < 120; s.turn++) {
    s.area = s.schoolArea = areaAt(s.turn)
    e.recordLocation(s)
  }
  s.turn = 119
  return s
}

// ── 가족 ──
test('엄마와 아빠, 딸과 아들을 바꿔도 돈과 성격은 그대로다', () => {
  const ref = e.makeFamily({}, 81)
  for (const mom of [0, 1])
    for (const girl of [0, 1]) {
      const s = e.makeFamily({ mom, girl }, 81)
      for (const key of ['salary', 'temper', 'aptitude', 'affinity', 'interests', '현금', '신뢰']) same(s[key], ref[key], key)
      same(e.parents(s), mom ? ['엄마', '아빠'] : ['아빠', '엄마'])
      assert.equal(e.tell(s, '{딸}'), girl ? '딸' : '아들')
    }
})
test('초5 3월에 시작해 고3 2월에 끝나고, 재수는 3월에 다시 시작한다', () => {
  assert.equal(e.START, 24)
  const names = { 24: '초5 3월', 35: '초5 2월', 36: '초6 3월', 48: '중1 3월', 84: '고1 3월', 116: '고3 11월', 119: '고3 2월', 120: '재수 3월', 131: '재수 2월' }
  for (const [turn, name] of Object.entries(names)) assert.equal(e.stamp({ turn: +turn }), name)
  same([24, 48, 84, 120].map((turn) => e.stage({ turn })), [0, 1, 2, 3])
  same([24, 119, 120].map((turn) => e.lastTurn({ turn })), [119, 119, 131])
})
test('성격 조합 128가지가 모두 태어나고, 형편이나 성별과 엮이지 않는다', () => {
  const kinds = new Set()
  for (let seed = 0; seed < 2048; seed++) {
    const s = e.makeFamily({ diff: seed % 3 }, seed)
    kinds.add(JSON.stringify(s.temper))
    assert(s.aptitude >= 0.92 && s.aptitude <= 1.08)
    same(e.makeFamily({ diff: (seed + 1) % 3, girl: 0, mom: 1 }, seed).temper, s.temper)
  }
  assert.equal(kinds.size, 128)
})
test('형편이 어려울수록 월급과 통장이 적고, 뽑기로 시작해도 같은 번호는 같은 집이다', () => {
  const [rich, middle, tight] = [0, 1, 2].map((diff) => e.makeFamily({ diff }, 3))
  for (const f of [(s) => e.sum(s.salary), (s) => s.현금]) assert(f(rich) > f(middle) && f(middle) > f(tight))
  same(e.makeFamily({ random: true }, 93), e.makeFamily({ random: true }, 93))
  assert.equal(new Set(Array.from({ length: 60 }, (_, i) => e.makeFamily({ random: true }, i).area)).size > 5, true)
})
test('이름에는 글자만 남고 여섯 글자에서 끊긴다', () => {
  const name = (text) => e.makeFamily({ name: text }, 1).name
  assert.equal(name(' 서 윤! '), '서윤')
  assert.equal(name('<b>Jay</b>'), 'bJayb')
  assert(name('가나다라마바사아').length <= 6)
  assert(/^[가-힣]{2,}$/.test(name('')) && /^[가-힣]{2,}$/.test(name('123 !?')))
})
test('겪는 동안 성격은 바뀌지 않는다', () => {
  const s = e.startFamily({}, 12),
    before = copy(s.temper)
  e.fastForward(s, 60)
  same(s.temper, before)
})

// ── 저녁과 계절 ──
test('현강은 고등학교부터, 주말에만, 자리가 있어야 들어간다', () => {
  const s = at(60)
  assert(e.slotReason(s, 'live:1', 5))
  s.turn = 90
  assert(e.slotReason(s, 'live:1', 5))
  s.flags.classUntil = 95
  assert(!e.slotReason(s, 'live:1', 5) && !e.slotReason(s, 'live:1', 6) && e.slotReason(s, 'live:1', 2))
})
test('통장이 마이너스면 새 학원은 못 넣고, 다니던 학원은 다닌다', () => {
  const s = at(40)
  s.현금 = -500
  s.board = ['academy:1', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest']
  assert(!e.slotReason(s, 'academy:1', 0))
  assert(e.slotReason(s, 'academy:2', 1))
  assert(!e.slotReason(s, 'self:1', 1))
})
test('현강 자리가 끝나면 그 저녁은 혼자 복습하는 날이 되고, 그렇게 됐다고 알려 준다', () => {
  const s = at(90)
  Object.assign(s.flags, { classUntil: 91, classSubject: 1 })
  s.board = ['rest', 'rest', 'rest', 'rest', 'rest', 'live:1', 'rest']
  s.turn = 91
  e.issueMonth(s)
  assert.equal(s.board[5], 'live:1', '아직 자리가 있다')
  s.turn = 92
  s.papers = []
  e.issueMonth(s)
  assert.equal(s.board[5], 'self:1')
  assert(s.papers.some((p) => p.text.includes('토요일')), '알려 주는 종이가 없다')
})
test('통장이 비면 같은 학원도 다니던 만큼까지만 다닌다', () => {
  const s = at(60)
  s.현금 = -500
  s.board = ['academy:1', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest']
  const next = e.allowed(s, ['academy:1', 'academy:1', 'academy:1', 'self:1', 'rest', 'rest', 'rest'])
  same(next, ['academy:1', 'rest', 'rest', 'self:1', 'rest', 'rest', 'rest'])
})
test('어떤 방향을 골라도 저녁은 일곱 칸이고, 넣을 수 있는 일로만 채운다', () => {
  for (const turn of [24, 45, 60, 87, 111, 123])
    for (let seed = 0; seed < 12; seed++) {
      const s = at(turn, seed, { diff: seed % 3 })
      for (const dir of Object.keys(e.childDirs)) {
        const board = e.planBoard(s, dir)
        assert.equal(board.length, 7)
        board.forEach((k, day) => assert(!e.slotReason(s, k, day), `${dir} ${k}: ${e.slotReason(s, k, day)}`))
      }
    }
})
test('미리 보는 셈은 가족을 건드리지 않는다', () => {
  for (const turn of [24, 60, 99]) {
    const s = at(turn, 7),
      before = JSON.stringify(s)
    for (const dir of Object.keys(e.childDirs)) e.forecast(s, { dir, board: e.planBoard(s, dir) })
    e.monthMoney(s)
    e.comingUp(s)
    e.pressure(s)
    assert.equal(JSON.stringify(s), before)
  }
})
test('아이가 바란 쪽을 고르면 사이가 가까워지고, 계속 안 들으면 더 멀어진다', () => {
  const s = at(27)
  s.wishDir = 'easy'
  const yes = copy(s),
    no = copy(s)
  assert.equal(e.setSeason(yes, { dir: 'easy', role: 'near' }).heard, true)
  assert(yes.신뢰 > s.신뢰 && yes.열정 > s.열정 && yes.unheard === 0)
  const drop = [1, 2, 3].map(() => {
    const before = no.신뢰
    assert.equal(e.setSeason(no, { dir: 'study', role: 'near' }).heard, false)
    return before - no.신뢰
  })
  assert(drop[0] > 0 && drop[2] > drop[0], drop.join())
})
test('계절 중간에 말없이 학원을 늘리면 사이가 멀어지고, 줄이면 숨을 돌린다', () => {
  const s = at(30),
    more = copy(s),
    less = copy(s)
  more.board = Array(7).fill('rest')
  e.changeCourse(more, { board: ['academy:1', 'academy:2', 'rest', 'rest', 'rest', 'rest', 'rest'] })
  assert(more.신뢰 < s.신뢰)
  less.board = ['academy:1', 'academy:2', 'rest', 'rest', 'rest', 'rest', 'rest']
  e.changeCourse(less, { board: Array(7).fill('rest') })
  assert(less.스트레스 < s.스트레스 && less.신뢰 === s.신뢰)
})
test('같은 과목을 겹치거나 혼자 하는 저녁이 길면 덜 늘고, 요일을 바꿔도 배우는 양은 같다', () => {
  const s = at(60),
    learn = (...board) => e.sum(e.nightGains({ ...s, board: [...board, ...Array(7 - board.length).fill('rest')] }))
  assert(learn('academy:1', 'academy:1', 'academy:1') < learn('academy:1', 'academy:2', 'academy:0') * 0.9)
  const alone = (n) => learn(...Array.from({ length: n }, (_, i) => 'self:' + (i % 5)))
  assert(alone(4) > alone(3) && alone(7) < alone(3) * 1.6, `사흘 ${alone(3)}, 이레 ${alone(7)}`)
  for (const dir of Object.keys(e.childDirs)) {
    const week = e.planBoard(s, dir)
    near(learn(...week), learn(...[...week].reverse()), dir)
  }
})
test('보통 실력은 한 해 동안 고르게 오른다. 3월이라고 갑자기 아랫반이 되지 않는다', () => {
  for (let turn = e.START; turn < 119; turn++) {
    const step = e.normOf({ turn: turn + 1 }) - e.normOf({ turn })
    assert(step >= 0 && step < 0.6, `${e.stamp({ turn: turn + 1 })}에 ${step}`)
  }
  for (let y = 2; y < 10; y++) assert.equal(e.normOf({ turn: y * 12 + 6 }), e.gradeNorm[y], '9월에는 표에 적힌 그대로')
})
test('감당할 수 없이 채우면 배우는 힘이 떨어지고 몸과 마음이 먼저 상한다', () => {
  for (let seed = 0; seed < 12; seed++) {
    const full = at(75, seed),
      half = copy(full)
    full.board = ['academy:1', 'academy:2', 'tutor:0', 'academy:1', 'academy:4', 'tutor:1', 'academy:3']
    half.board = ['academy:1', 'rest', 'academy:2', 'hobby:3', 'self:0', 'rest', 'family']
    for (const s of [full, half]) for (let i = 0; i < 24; i++) e.passWeek(s, false)
    assert(full.피로 > half.피로 + 15 && full.스트레스 > half.스트레스 + 10)
    assert(e.learningPower(full) < e.learningPower(half) * 0.8)
    assert(full.신뢰 < half.신뢰)
  }
})

// ── 돈과 이사 ──
test('한 달 통장: 셈한 만큼만, 한 번만 움직인다', () => {
  for (let diff = 0; diff < 3; diff++) {
    const s = at(24, 3, { diff }),
      first = s.현금
    let total = 0
    for (let i = 0; i < 14; i++) {
      e.applyEffects(s, '현금-3')
      const money = e.monthMoney(s)
      assert.equal(money.net, money.income - money.spent)
      assert.equal(e.sum(money.rows.map(([, v]) => v)), money.net, '줄을 더한 값')
      const before = s.현금,
        debt = s.debt
      e.closeMonth(s)
      const row = s.history.at(-1)
      assert.equal(s.현금, before + money.net)
      assert.equal(row.change, money.net - 3)
      assert.equal(row.cash, s.현금)
      assert.equal(s.debt, debt - money.repay)
      total += row.change
    }
    assert.equal(s.현금, first + total)
  }
})
test('달 중간에 시간표를 바꾸면 지나간 주는 지나간 시간표로 낸다', () => {
  const s = at(60)
  s.board = ['tutor:1', 'academy:2', 'rest', 'rest', 'rest', 'rest', 'rest']
  const fee = e.monthMoney(s, true).tuition
  for (let i = 0; i < 3; i++) {
    s.queue = []
    e.weekTick(s)
  }
  // 셋째 주까지 다니고 마지막 주에 다 빼도 공짜가 되지 않는다.
  s.board = Array(7).fill('rest')
  const paid = e.monthMoney(s).tuition
  assert(fee > 0 && Math.abs(paid - (fee * 3) / 4) <= 1, `한 달 ${fee}, 세 주 ${paid}`)
  s.queue = []
  e.weekTick(s)
  assert.equal(e.monthMoney(s).tuition, 0, '다음 달까지 따라오지는 않는다')
})
test('계절 화면이 어림한 통장은 세 달 뒤 통장과 크게 다르지 않다', () => {
  for (const [turn, seed] of [[48, 3], [51, 4], [54, 5], [57, 6]]) {
    const s = at(turn, seed),
      guess = e.forecast(s).net * 3,
      start = s.현금
    s.partner.mode = 'care'
    for (let i = 0; i < 12; i++) {
      s.queue = []
      e.weekTick(s)
    }
    const real = s.현금 - start
    assert(Math.abs(real - guess) < 75, `${e.stamp({ turn })}: 어림 ${guess}, 실제 ${real}`)
  }
})
test('통장이 두둑하면 씀씀이도 커지고, 대학 통장으로 옮긴 돈은 안 샌다', () => {
  const s = at(60),
    loose = () => Math.abs(e.monthMoney(s, true).rows.find(([k]) => k === '통장 믿고 더 쓴 돈')?.[1] || 0)
  Object.assign(s, { 현금: 3000, dir: 'balance' })
  assert.equal(loose(), 0)
  s.현금 = 7000
  assert.equal(loose(), 100)
  s.dir = 'save'
  assert(loose() < 60, '아끼는 철에는 덜 샌다')
  s.현금 = -300
  assert.equal(loose(), 0)
})
test('큰돈 이야기는 넉넉한 집과 맞벌이 집에 한 판에 두세 번 오고, 빠듯한 집에는 안 온다', () => {
  for (const [diff, seed] of [[0, 21], [0, 22], [1, 23], [1, 24], [2, 25]]) {
    const s = e.fastForward(e.startFamily({ diff }, seed), 108),
      turns = e.storiesM.filter((x) => !x.chain && s.seen[x.id] != null).map((x) => s.seen[x.id]).sort((a, b) => a - b)
    if (diff > 1) assert.equal(turns.length, 0)
    else assert(turns.length >= 1 && turns.length <= 4, `형편 ${diff} ${turns}`)
    turns.slice(1).forEach((t, i) => assert(t - turns[i] >= 8, '여덟 달은 띄운다 ' + turns))
  }
})
test('보증금을 더 맡기면 월세가 줄고, 이사하면 그 돈을 돌려받는다', () => {
  const s = at(60)
  Object.assign(s, { 현금: 6000, area: 0, 보증금: e.towns[0][1], debt: 0 })
  const rent = e.monthMoney(s, true).housing,
    item = { kind: 'story', id: 'm-rent', week: 0 }
  s.queue = [item]
  e.choose(s, item, 0)
  same([s.현금, s.보증금], [2000, e.towns[0][1] + 4000])
  assert.equal(e.monthMoney(s, true).housing, rent - 17)
  assert(e.relocate(s, 9, false))
  same([s.현금, s.flags.rentCut], [2000 + e.towns[0][1] + 4000 - e.towns[9][1] - 260, undefined])
  assert.equal(e.monthMoney(s, true).housing, e.towns[9][2])
})
test('마이너스 통장에는 한도가 있고, 끝까지 차면 비싼 수업부터 끊긴다', () => {
  for (const diff of [0, 1, 2]) {
    const s = at(60, 3, { diff }),
      line = -e.overdraft(s)
    s.board = ['tutor:1', 'academy:2', 'rest', 'academy:3', 'self', 'rest', 'hobby:1']
    const dear = [0, 1, 3].sort((a, b) => e.slotCost(s, s.board[b]) - e.slotCost(s, s.board[a]))[0]
    s.현금 = line
    same(e.cutLessons(s), [], '한도까지는 다닌다')
    s.현금 = line - 1
    const cut = e.cutLessons(s)
    assert(cut.length > 0 && s.board[dear] === 'rest', `형편 ${diff}: 가장 비싼 수업이 남았다 ${s.board}`)
    // 다달이 남거나, 더 끊을 수업이 없을 때까지 끊는다.
    assert(e.monthMoney(s, true).net >= 0 || !s.board.some((k) => e.acts[k.split(':')[0]].paid), `형편 ${diff}`)
  }
})
test('이사: 이사비만큼만 줄고, 한 달에 두 번은 못 한다', () => {
  const s = at(40, 8)
  s.현금 = 2000
  const worth = (x) => x.현금 + x.보증금 - x.debt
  assert.equal(e.relocate(s, 1, false), false, '돈이 모자라면 못 간다')
  assert.equal(e.relocate(s, s.area, true), false, '같은 동네')
  const plan = e.relocation(s, 1, true),
    before = worth(s)
  assert(plan.draw > 0 && plan.eligible)
  assert(e.relocate(s, 1, true))
  assert.equal(worth(s), before - plan.cost)
  assert.equal(s.보증금, e.towns[1][1])
  assert.equal(e.relocate(s, 0, false), false, '같은 달에 또')
  const debt = s.debt
  e.closeMonth(s)
  assert.equal(s.debt, debt - 20)
})

// ── 학교 성적 ──
test('형편보다 비싼 동네에서 시작한 집이 이사로 돈을 벌지는 못한다', () => {
  const worth = (x) => x.현금 + x.보증금 - x.debt
  for (const diff of [0, 1, 2]) {
    const home = worth(e.makeFamily({ diff, area: e.presets[diff].area }, 5))
    e.towns.forEach((_, area) => {
      const s = e.makeFamily({ diff, area }, 5)
      assert(worth(s) <= home, `${e.townShort(area)}에서 시작하면 ${worth(s) - home}만 원이 더 많다`)
      const before = worth(s)
      e.towns.forEach((_, to) => {
        const z = copy(s)
        z.현금 += 5000
        if (e.relocate(z, to, false)) assert(worth(z) < before + 5000, `${e.townShort(area)}에서 ${e.townShort(to)}로 가면 돈이 는다`)
      })
    })
  }
})
test('학점은 출석 3분의 2가 먼저다. 공통과목은 40점도 넘어야 한다', () => {
  assert(e.coursePass(true, 32 / 48, 40))
  assert(!e.coursePass(true, 32 / 48, 39))
  assert(e.coursePass(false, 32 / 48, 39))
  assert(!e.coursePass(false, 31 / 48, 99))
})
test('다섯 등급의 경계는 10·34·66·90퍼센트다', () => {
  for (const [rank, band] of [[1, 1], [20, 1], [21, 2], [68, 2], [69, 3], [132, 3], [133, 4], [180, 4], [181, 5], [200, 5]])
    assert.equal(e.classBand(rank), band, rank + '등')
})
test('여섯 학기에 192학점. 같은 달 성적표를 다시 열어도 늘지 않는다', () => {
  const s = graduate()
  assert.equal(s.credits, 192)
  assert.equal(s.academic.length, 6)
  s.turn = 117
  e.recordTerm(s)
  same([s.credits, s.academic.length], [192, 6])
})
test('많이 빠지면 학점이 비고, 보충 수업으로 한 번만 채운다', () => {
  const s = e.makeFamily({}, 0)
  s.turn = 88
  s.flags.schoolMiss = 20
  e.recordTerm(s)
  assert(s.credits < 32)
  e.extraClass(s)
  e.extraClass(s)
  assert.equal(s.credits, 32)
  assert(!s.flags.schoolMiss, '결석은 다음 학기로 넘어가지 않는다')
})
test('예체능, 사회 융합선택, 다른 학교에서 들은 과목에는 등급이 없다', () => {
  const joint = e.makeFamily({}, 0)
  joint.turn = 91
  assert(e.courseChoice(joint, 2, true))
  assert(!e.courseChoice(joint, 2), '같은 과목을 두 번')
  joint.turn = 100
  const { rows } = e.recordTerm(joint)
  assert.equal(rows[4].band, null)
  assert(rows[5].art && rows[5].band == null)
  assert(rows[0].band >= 1 && rows[0].band <= 5)
  const social = e.makeFamily({}, 0)
  Object.assign(social, { turn: 100, subjects: [0], joints: ['local'] })
  assert.equal(e.recordTerm(social).rows[3].band, null)
})
test('수행평가 셈: 중간 30, 기말 30, 발표 20, 실험 20', () => {
  assert.equal(e.labTotal({ mid: 88, oral: 9, practical: 8 }, 92), 88)
  assert.equal(e.labTotal({ mid: 88, oral: 9, practical: 9 }, 92), 90)
  assert.equal(e.labTotal({ mid: 0, oral: 0, practical: 0 }, 0), 0)
  assert.equal(e.labTotal({ mid: 100, oral: 10, practical: 10 }, 100), 100)
})
test('고등학교 배정: 두 지망은 서로 달라야 하고 그 지역 학교여야 한다', () => {
  for (const area of [0, 1, 3, 5, 10]) {
    const s = at(83, 5, { area }),
      lists = e.schoolOptions(s),
      pairs = lists.map((names) => names.slice(0, 2))
    assert(!e.assignSchool(s, lists.map((names) => [names[0], names[0]])))
    assert(!e.assignSchool(s, lists.map(() => ['없는 학교', '또 없는 학교'])))
    assert(!s.school)
    assert(e.assignSchool(s, pairs))
    assert(e.towns.some((t) => t[5].includes(s.school)))
    assert([12, 28, 48].includes(s.commute))
  }
})
test('자사고: 그 학교 이야기가 한 판에 네 개 넘게 오고, 전학하면 등록금이 끊기고 동네 학교 이야기로 바뀐다', () => {
  const plan = policyOf('골고루'),
    stay = { ...plan, pick: (s, v) => (/^g-leave/.test(v.id) ? 1 : plan.pick(s, v)) },
    go = { ...plan, pick: (s, v) => (/^g-leave/.test(v.id) ? 0 : plan.pick(s, v)) }
  for (const [i, policy] of [[3, stay], [4, go]]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed)
    // 학교는 1월 넷째 주에 정해진다. 그 전에 등록한 집으로 만든다.
    e.fastForward(s, 82, policy)
    s.flags.jasago = true
    e.fastForward(s, 85, policy)
    assert.equal(s.school, e.jasaSchool)
    assert(e.monthMoney(s).rows.some(([name]) => name === '고등학교 등록금'))
    e.fastForward(s, 114, policy)
    const met = Object.keys(s.seen).filter((id) => id.startsWith('g-'))
    assert(met.length > 4, '자사고 이야기 ' + met.join(' '))
    for (const id of e.jasaSkips) if (s.seen[id] >= 84) assert(s.flags.leftJasa != null && s.seen[id] >= s.flags.leftJasa, id)
    if (s.seen['g-leave'] == null) continue
    if (policy === stay) assert.equal(s.school, e.jasaSchool)
    else {
      assert(e.towns[s.area][5].includes(s.school) || s.flags.moved > s.flags.leftJasa, s.school)
      assert([12, 28].includes(s.commute) || s.flags.moved > s.flags.leftJasa)
      assert(!e.monthMoney(s).rows.some(([name]) => name === '고등학교 등록금'))
      for (const id of ['g-moms', 'g-friends', 'g-half']) assert(!(s.seen[id] > s.flags.leftJasa), id + ': 전학한 집에 자사고 이야기가 왔다')
    }
  }
})
test('자사고 내신: 같은 실력이면 일반고보다 석차가 뒤다', () => {
  const s = at(88, 7)
  s.school = e.towns[s.area][5][0]
  const near = e.schoolRank(s, 74)
  s.school = e.jasaSchool
  assert(e.schoolRank(s, 74) > near)
})

// ── 수능 ──
test('수능: 점수와 등급이 범위 안이고, 영어와 한국사는 점수로 등급을 준다', () => {
  const kinds = new Set()
  for (let i = 0; i < 80; i++) {
    const s = e.makeFamily({}, i)
    s.turn = 116
    for (const k of e.skills) s[k] = i + 20
    kinds.add(e.examDifficulty(s))
    same(e.csat(s), e.csat(copy(s)), '다시 열어도 같은 점수')
    for (const level of [0, 1, 2]) {
      const { scores } = e.csat(s, 'real', level)
      assert.equal(scores.length, 6)
      scores.forEach((q, k) => {
        assert(q.raw >= 0 && q.raw <= (k > 2 ? 50 : 100), q.name + ' ' + q.raw)
        assert(Number.isInteger(q.grade) && q.grade >= 1 && q.grade <= 9)
      })
      const by = (n) => Math.max(1, Math.min(9, n))
      assert.equal(scores[2].grade, by(Math.ceil((100 - scores[2].raw) / 10)), '영어')
      assert.equal(scores[5].grade, by(1 + Math.ceil((40 - scores[5].raw) / 5)), '한국사')
    }
  }
  assert.equal(kinds.size, 3, '쉬운 해, 보통 해, 어려운 해가 다 나온다')
})
test('실력이 오르면 수능 점수도 오른다', () => {
  for (let i = 0; i < 20; i++) {
    const [low, high] = [55, 75].map((v) => {
      const s = e.makeFamily({}, i)
      s.turn = 116
      for (const k of e.skills) s[k] = v
      return e.csat(s).mean
    })
    assert(high > low + 10)
  }
})
test('최저 기준: 수학 필수, 탐구 평균, 잘 본 과목만, 한국사 경계', () => {
  const yes = (id, ...g) => assert.equal(e.gate(e.colleges[id], exam(...g)), true, `${id}: ${g} 는 되어야 한다`)
  const no = (id, ...g) => assert.equal(e.gate(e.colleges[id], exam(...g)), false, `${id}: ${g} 는 안 되어야 한다`)
  // 셋을 더해 4, 한국사 5등급까지
  yes(0, 1, 5, 1, 2, 4, 5)
  no(0, 1, 5, 1, 2, 4, 6)
  // 수학이 반드시 들어간다. 25는 탐구 하나, 24는 두 과목 평균
  no(25, 1, 5, 1, 1, 1, 1)
  yes(25, 1, 2, 4, 1, 2, 4)
  no(24, 1, 2, 4, 1, 2, 4)
  // 둘을 더해 5
  yes(6, 2, 3, 6, 4, 5, 5)
  no(6, 3, 3, 6, 4, 5, 5)
  // 영어 3등급까지, 국어·수학·탐구를 더해 5
  yes(4, 1, 2, 3, 2, 8, 4)
  no(4, 1, 2, 4, 2, 8, 4)
  for (const [id, ok] of [[24, false], [25, true], [4, false]]) assert.equal(e.gate(e.colleges[id], exam(3, 2, 1, 1, 3, 4)), ok)
  assert.equal(e.gate(e.colleges[0], null), null, '수능 전에는 모른다')
  assert(e.colleges.filter((c) => c.min === '없음').every((c) => e.gate(c, exam(9, 9, 9, 9, 9, 9))))
})

// ── 원서 ──
test('수시는 여섯 장, 같은 학교 같은 전형은 한 장, 추천이 있어야 하는 곳이 있다', () => {
  const s = graduate()
  assert(!e.canApply(s, 0))
  assert(e.canApply(s, 0, [0]), '이미 쓴 곳')
  assert(e.canApply(s, 5, [0]), '같은 학교 같은 전형')
  assert(e.canApply(s, 3, [0, 2, 4, 6, 9, 10]), '일곱 번째')
  assert(e.canApply(s, 1), '추천을 못 받은 곳')
  assert(!e.canApply(s, 6), '추천을 받은 곳')
  assert(e.canApply(s, 999))
})
test('정시는 군마다 한 장, 수시에 붙으면 못 쓴다', () => {
  const s = graduate()
  assert(e.validRegular(s, [0, 1, 12]))
  assert(!e.validRegular(s, [1, 2]), '같은 군')
  same([...new Set([0, 1, 12].map((i) => e.colleges[i].group))].length, 3)
  s.offers = [2]
  assert(!e.validRegular(s, [6]))
})
test('지역인재는 중학교 내내 지방, 고등학교 내내 그 권역이어야 한다', () => {
  const s = lived(e.makeFamily({}, 0), (t) => (t < 84 ? 4 : 6))
  assert(!e.eligibility(s, e.colleges[24]))
  assert(e.eligibility(s, e.colleges[26]), '다른 권역')
  assert(e.eligibility(s, e.colleges[29]), '농어촌이 아니다')
  s.residences[12].area = 0
  assert(e.eligibility(s, e.colleges[24]), '한 달이라도 서울에 살았다')
})
test('농어촌 전형은 여섯 해 내내 그 자리여야 하고, 졸업한 뒤의 이사는 세지 않는다', () => {
  const s = lived(e.makeFamily({}, 0), () => 5)
  assert(!e.eligibility(s, e.colleges[29]))
  s.turn = 121
  s.area = 0
  e.recordLocation(s)
  assert(!e.eligibility(s, e.colleges[29]))
  s.residences[59].school = 4
  assert(e.eligibility(s, e.colleges[29]))
})
test('원서를 낸 날의 점수로 굳고, 시험에 안 가면 떨어지고, 조금 모자라면 예비다', () => {
  const s = graduate()
  s.picks = [0]
  s.scoreFreeze = { 0: 98 }
  s.sat = exam(1, 2, 2, 1, 1, 4)
  e.captureOffers(s, false)
  same(s.offers, [0])
  s.수학 = 10
  assert.equal(e.evaluateOffers(s)[0].score, 98)
  s.flags.forgone = 0
  e.captureOffers(s, false)
  assert(!s.offers.length && !s.pending.length)
  s.flags.forgone = null
  s.scoreFreeze[0] = s.outcomes[0].cut - 1
  e.captureOffers(s, false)
  assert(s.outcomes[0].wait && !s.offers.length)
  assert(e.validRegular(s, [0]), '예비만 있으면 정시를 쓸 수 있다')
})
test('합격선: 등급과 백분위가 실제 입시의 폭 안에 있고, 높은 곳은 겨루는 자리도 높고, 작년 선은 표와 같은 글로 적힌다', () => {
  assert.equal(e.colleges.length, 70)
  for (const c of e.colleges) {
    assert(c.grade >= 1 && c.grade <= 5, `${c.title} ${c.grade}등급`)
    assert(c.pct >= 0 && c.pct <= 100, `${c.title} 백분위 ${c.pct}`)
    // 서울은 백분위 60 아래로 못 간다. 정시에서 실기를 40퍼센트 보는 곳만 조금 낮아도 된다.
    if (e.cityZone(c.area)) assert(c.pct >= (c.regular === '실기' ? 55 : 60), `서울 ${c.title} 백분위 ${c.pct}`)
    // 올해 선이 작년과 똑같으면 글도 똑같다.
    for (const [regular, line, text] of [[false, c.bar, e.gradeText(c.grade)], [true, c.cut, e.pctText(c.pct)]]) {
      assert.equal(e.lineWords(c, regular), text, c.title)
      assert.equal(e.lineWords(c, regular, line), text, c.title + ' 셈에서 되돌린 글')
    }
    // 올해 선이 오르면 등급은 작아지고 백분위는 커진다.
    assert(e.scoreAsGrade(c, c.bar + 6) <= c.grade && e.scoreAsGrade(c, c.bar - 6) > c.grade, c.title)
    assert(e.scoreAsPct(c, c.cut + 6) > c.pct && e.scoreAsPct(c, c.cut - 6) < c.pct, c.title)
  }
  // 합격선이 같으면 자리도 같고, 높은 학과는 자리가 꼭 더 높다. 자리는 소수 첫째까지만 적으니 백분위 0.25 안쪽은 같아져도 된다. 실기와 논술의 bar 는 내신이 아니라 그날 시험의 점수라 여기서 안 견준다.
  const climbs = (list, better, line, what, close = 0) => {
    assert(list.length > 5, what)
    for (const a of list)
      for (const b of list) {
        const up = better(a, b),
          at = line(a) - line(b)
        if (up === 0) assert.equal(at, 0, `${what} ${a.title} / ${b.title}`)
        else if (up > 0) assert(up < close ? at >= 0 : at > 0, `${what} ${a.title} / ${b.title} ${at}`)
      }
  }
  for (const kind of ['교과', '종합'])
    climbs(e.colleges.filter((c) => c.kind === kind), (a, b) => b.grade - a.grade, (c) => c.bar, kind)
  climbs(e.colleges.filter((c) => c.regular !== '실기'), (a, b) => a.pct - b.pct, (c) => c.cut, '정시', 0.25)
})
test('원서에 적힌 안정, 적정, 소신은 정말 붙는 만큼이고, 여섯 장을 섞는 법에 따라 걱정이 갈린다', () => {
  // 같은 점수 차이로 해마다 다시 내 본다. 화면의 어림(earlyOdds)과 정말 붙은 비율이 어긋나면 안 된다.
  for (const [id, regular] of [[14, false], [20, false], [12, true]]) {
    const c = e.colleges[id],
      edges = e.edgesOf(c, regular),
      rates = [edges[0] - 6, (edges[0] + edges[1]) / 2, (edges[1] + edges[2]) / 2, edges[2] + 3].map((delta, level) => {
        assert.equal(e.fitLevel(c, delta, regular), level)
        let won = 0
        const s = graduate()
        for (let i = 0; i < 400; i++) {
          Object.assign(s, { seed: 5000 + i * 15, sat: exam(1, 1, 1, 1, 1, 1), picks: [id], regular: [id], scoreFreeze: { [id]: c.bar + delta } })
          s.winterFreeze = { [id]: { type: '수능', test: c.cut + delta } }
          Object.assign(s.flags, { finalists: [id], interview: 1, forgone: undefined })
          Object.assign(s, { 표현: 60, 집중: 58, 스트레스: 45 })
          const [r] = e.evaluateOffers(s, regular)
          if (r.win || r.call) won++
        }
        const odds = regular ? e.winterOdds(delta) : e.earlyOdds(c, delta)
        assert(Math.abs(won / 400 - odds) < 0.1, `${c.title} ${level} 어림 ${odds} 실제 ${won / 400}`)
        return won / 400
      })
    assert(rates[3] > 0.6 && rates[3] < 1 && rates[2] > 0.2 && rates[2] < 0.62 && rates[1] < 0.27 && rates[0] < 0.07, c.title + ' ' + rates.join())
  }
  // 교과는 예비 번호가 많이 빠지고 논술은 거의 안 빠진다.
  assert(e.waitRoom.교과[0] > e.waitRoom.종합[0] && e.waitRoom.종합[1] > e.waitRoom.논술[1])
  // 다 상향, 골고루, 안정 두 장 차례로 다 떨어질 걱정이 준다.
  const s = graduate(),
    mid = [14, 15, 16, 20, 31, 35].map((i) => e.colleges[i]),
    mix = (levels) => e.riskIn(s, levels.map((n, i) => [mid[i], e.deltaIn(mid[i], n), null])).none
  const [bold, even, safe] = [mix([1, 1, 1, 1, 1, 1]), mix([3, 2, 2, 1, 1, 1]), mix([3, 3, 2, 2, 1, 1])]
  assert(bold > 0.35 && even < bold / 2 && safe < even, [bold, even, safe].join())
})
test('수능 최저가 빠듯하면 안정이라고 하지 않고, 면접은 보러 간 아이만 망친다', () => {
  same([2, 1, 0, -1, -2, null].map(e.floorCap), [3, 3, 2, 1, 0, 3])
  assert([2, 1, 0, -1, -2].map(e.floorOdds).every((p, i, all) => !i || p < all[i - 1]))
  const c = e.colleges[14]
  assert.equal(c.min, '둘칠')
  assert.equal(e.floorRoom(c, exam(3, 4, 5, 5, 5, 4)), 0)
  assert(e.gate(c, exam(3, 4, 5, 5, 5, 4)) && !e.gate(c, exam(4, 4, 5, 5, 5, 4)) && !e.gate(c, exam(1, 1, 1, 1, 1, 6)))
  const talk = e.colleges.find((v) => e.hasInterview(v) && v.min === '없음' && v.bar < 70)
  const s = graduate()
  let slipped = 0
  for (let i = 0; i < 80; i++) {
    Object.assign(s, { seed: 7000 + i, sat: exam(3, 3, 3, 3, 3, 3), picks: [talk.id], scoreFreeze: { [talk.id]: 70 }, 표현: 45, 스트레스: 60 })
    s.flags.finalists = null
    assert.equal(e.evaluateOffers(s)[0].slip, 0, '명단이 나오기 전')
    s.flags.finalists = [talk.id]
    const [r] = e.evaluateOffers(s)
    if (r.slip) slipped++
    near(r.score, 70 + (s.flags.interview || 0) - r.slip)
  }
  assert(slipped > 15 && slipped < 60, '면접을 망친 집 ' + slipped)
})
test('면접이 없는 종합전형은 시험 날이 겹치지 않는다', () => {
  const s = graduate(),
    paper = e.colleges.filter((c) => c.kind === '종합' && !e.hasInterview(c))
  same(paper.map((c) => c.id), [12, 15, 23, 31])
  s.picks = paper.map((c) => c.id)
  same(e.listFinalists(s), [])
  assert(paper.every((c) => !e.eligibleForTest(s, c.id)))
})
test('정시 단계형은 수능으로 먼저 추리고, 남은 아이만 면접 점수가 들어간다', () => {
  const s = graduate(),
    high = marks(1, 99),
    low = marks(6, 61),
    c = e.colleges[1]
  same([1, 4, 7, 24, 25, 30, 12].map((i) => e.regularType(e.colleges[i])), ['단계형', '서류', '서류', '충실도', '충실도', '충실도', '수능'])
  const a = e.regularParts(s, c, high),
    b = e.regularParts(s, c, low)
  assert(a.invited && !b.invited)
  assert.equal(e.mixRegular(a, 100) - e.mixRegular(a, 60), 2)
  s.regular = [1]
  s.flags.winterInterview = 100
  for (const [sat, win] of [[low, false], [high, true]]) {
    s.sat = sat
    s.winterFreeze = e.freezeRegular(s)
    assert.equal(!!e.evaluateOffers(s, true)[0].win, win)
  }
})
test('추가모집은 정시까지 끝나고 등록한 곳이 없을 때만', () => {
  const s = graduate()
  s.admission = '수시'
  assert(!e.canJoinExtra(s))
  s.admission = '정시'
  s.registered = 0
  assert(!e.canJoinExtra(s))
  s.registered = null
  assert(e.canJoinExtra(s))
  assert(e.extraResults(s, e.lastVacancies(s)[0]))
  assert.equal(e.extraResults(s, 0), null, '자리가 안 난 곳')
})
test('일흔 학과: 만점이면 모두 붙고 바닥이면 모두 떨어진다', () => {
  assert.equal(e.colleges.length, 70)
  let checked = 0
  for (const c of e.colleges)
    for (const high of [true, false]) {
      const v = high ? 100 : 20,
        s = lived(e.makeFamily({}, 3), () => (c.special === '농어촌 6년' ? 5 : c.area))
      for (const k of [...e.skills, '자율', '성실', '집중', '열정']) s[k] = v
      Object.assign(s, { portfolio: high ? 15 : 0, subjects: [c.field, c.field + 4], joints: ['local', 'local'], recommendations: [c.school] })
      for (const t of terms) {
        s.turn = t
        e.recordTerm(s)
      }
      Object.assign(s, { turn: 119, credits: 192, sat: marks(high ? 1 : 9, v) })
      s.flags.winterInterview = v
      assert.equal(e.canApply(s, c.id), '', c.title)
      assert(e.validRegular(s, [c.id]), c.title)
      s.picks = [c.id]
      s.regular = [c.id]
      s.scoreFreeze = e.freezeApplication(s)
      s.winterFreeze = e.freezeRegular(s)
      for (const regular of [false, true]) {
        const r = e.evaluateOffers(s, regular)[0]
        assert(Number.isFinite(r.score) && Number.isFinite(r.cut))
        assert.equal(!!r.win, high, `${c.title} ${regular ? '정시' : '수시'} ${r.score}/${r.cut}`)
        assert(!r.wait)
        checked++
      }
      if (c.special) {
        s.residences.splice(12, 1)
        assert(e.eligibility(s, c) && !e.validRegular(s, [c.id]) && !e.evaluateOffers(s)[0].win, '기록이 빠지면 못 쓴다')
      }
    }
  assert.equal(checked, 280)
})
test('아이가 가져온 원서: 약속을 지켰는지는 붙었는지가 아니라 썼는지로 본다', () => {
  assert(e.colleges.every((c) => e.wishLines[c.major]?.length === 2), '학과마다 아이가 하는 말이 두 줄')
  for (const regular of [false, true])
    for (let i = 0; i < 24; i++) {
      const s = graduate(110 + i)
      s.turn = regular ? 118 : 114
      s.interests[i % 4] = 100
      const c = e.childCard(s, regular)
      assert.equal(c.field, i % 4)
      assert(regular ? !e.eligibility(s, c) : !e.canApply(s, c.id, []))
      assert(e.discussApplication(s, regular, true))
      assert(!e.discussApplication(s, regular, true), '한 번만 이야기한다')
      const kept = copy(s),
        broke = copy(s)
      assert(e.resolveApplicationTalk(kept, regular, [c.id]))
      assert(!e.resolveApplicationTalk(kept, regular, []), '한 번만 정산한다')
      assert(e.resolveApplicationTalk(broke, regular, []))
      assert.equal(broke.broken, kept.broken + 1)
      assert(kept.신뢰 > broke.신뢰 && kept.스트레스 < broke.스트레스)
      const words = [e.applicationEcho(kept, -1), e.applicationEcho(kept, c.id), e.applicationEcho(broke, -1)]
      assert.equal(new Set(words).size, 3)
      assert(words.every((w) => w.includes(c.title)))
    }
})
test('마감 날 못 낸 한 장만 봉투에서 빠지고, 접수증은 한 번만 나온다', () => {
  for (const turn of [114, 118, 126, 130]) {
    const s = at(turn),
      regular = e.month(s) === 1,
      key = regular ? 'regular' : 'picks',
      item = e.submissionPractice(s, regular, [0, 1])
    s[key] = [0, 1]
    const bank = s.현금
    assert.deepEqual([...item.ids], [0, 1])
    // 한 군데만 썼어도 견줄 다른 학교가 하나 있어야 이야기가 된다.
    const [one, two] = e.submissionPractice(s, regular, [4]).ids
    assert(one === 4 && e.colleges[two].school !== e.colleges[one].school)
    e.missDeadline(s, item)
    e.missDeadline(s, item)
    assert.deepEqual([...s[key]], [1])
    assert.equal(s.flags.missedMail.id, 0)
    assert.equal(s.현금, bank)
    assert(!s.submissions)
    const r = e.issueReceipts(s, regular, [0, 1], 5)
    assert.equal(r.amount, 10)
    assert(!e.issueReceipts(s, regular, [1], 5))
    assert.equal(new Set(r.applications.map((a) => a.code)).size, 2)
  }
})

// ── 재수 ──
test('재수하면 학교 성적은 굳고, 모의고사와 수능은 새로 센다', () => {
  const s = graduate()
  s.mock = [{ turn: 113, mean: 27 }]
  const sat = s.sat
  e.startRetake(s, 0)
  e.issueMonth(s)
  same([s.credits, s.mock.length, s.lastMock.length, s.sat, s.picks.length], [192, 0, 1, null, 0])
  assert.equal(s.lastExam, sat)
  assert(e.canApply(s, 6), '추천은 고3만')
  const score = e.earlyScore(s, e.colleges[2]),
    record = e.roadmap(s).학종
  Object.assign(s, { 성실: 15, 표현: 100, 자율: 10, portfolio: 9, 국어: 50, 수학: 45 })
  assert.equal(e.roadmap(s).학종, record)
  assert.equal(e.earlyScore(s, e.colleges[2]), score)
  s.turn = 123
  near(e.mockTest(s).mean, e.roadmap(s).정시)
})
test('재수 네 가지: 기숙 학원에서는 밖에 못 나가고, 돈이 모자라도 한 해가 끝까지 간다', () => {
  for (const mode of [0, 1, 2, 3]) {
    const s = graduate(31)
    s.현금 = 4
    e.startRetake(s, mode)
    e.issueMonth(s)
    assert.equal(e.monthMoney(s).repeat, e.repeatOptions[mode].fee)
    if (mode === 3) {
      assert(e.slotReason(s, 'academy:1', 0) && !e.slotReason(s, 'self:1', 0))
      assert.equal(e.monthMoney(s).rides, 0)
    }
    e.fastForward(s, 128, { ...e.plainPolicy, other: () => {} })
    assert.equal(s.turn, 128)
  }
})

// ── 달력 ──
test('정해진 날은 제달에 온다', () => {
  const days = {
    28: ['holiday'], 31: ['stageday'], 35: ['photo', 'yearend'], 43: ['grad'], 47: ['uniform', 'photo', 'yearend'], 81: ['school'], 82: ['placement'], 83: ['placement'],
    88: ['term'], 90: ['course'], 93: ['term'], 100: ['term'], 102: ['course'], 105: ['term'], 110: ['recommend'], 111: ['mock'],
    112: ['term'], 113: ['mock'], 114: ['apply'], 116: ['exam'], 117: ['decisions'], 118: ['regular'], 123: ['mock'], 125: ['mock'], 126: ['apply'], 128: ['exam'], 129: ['decisions'], 130: ['regular'],
  }
  for (const [turn, kinds] of Object.entries(days)) {
    const s = at(+turn)
    for (const kind of kinds) {
      assert(e.scheduledTasks(s).some((t) => t.kind === kind), `${e.stamp(s)} ${kind}`)
      assert(s.queue.some((q) => q.kind === kind), `${e.stamp(s)} ${kind} 이 줄에 없다`)
    }
  }
  // 놀이에서 이야기로 바뀐 날. 형편이 어떻든 그달에 꼭 오고, 달력에는 그날의 이름으로 적힌다.
  for (const [turn, id] of [[87, 'c-socks'], [97, 'd-survey'], [115, 'e-pray'], [127, 'e-pray-again']]) {
    const s = at(turn)
    assert(s.queue.filter((q) => q.kind === 'story' && q.id === id).length === 1, `${e.stamp(s)} ${id} 이 줄에 한 번 없다`)
    assert(e.comingUp(at(turn - 1), 1)[0].names.includes(e.storyOf(id).day), e.stamp(s) + ' 달력에 이름이 없다')
  }
  // 현강 접수는 고1 11월과 고3 8월 두 번이다. 고2 12월에는 잡아 둔 자리가 저절로 이어지고 한 줄로 알린다.
  const asked = (from, to) => Array.from({ length: to - from }, (_, i) => from + i).filter((turn) => e.scheduledTasks({ turn }).some((t) => t.kind === 'rush'))
  same([asked(84, 96).length, asked(96, 108).length, asked(108, 120).length], [1, 0, 1])
  // 밤에 데리러 가는 날은 고2 5월에 한 번. 이야기에서 벌써 다녀온 집에는 안 온다.
  assert(e.scheduledTasks({ turn: 98 }).some((t) => t.kind === 'route'))
  assert(!e.scheduledTasks({ turn: 98, flags: { rode: true } }).some((t) => t.kind === 'route'))
})
test('남긴 놀이: 지킨 사람이 제시간에 오고, 아이 말을 끝까지 듣는 자리는 한 집에 두 번까지다', () => {
  const safe = e.pickupPlan({ minutes: 20 }),
    rough = e.pickupPlan({ minutes: 14, reds: 2, fast: 1 }),
    plain = e.pickupPlan({ plain: true })
  assert(safe.margin > 0 && /신뢰\+/.test(safe.fx) && !/현금/.test(safe.fx))
  assert(/신뢰-/.test(rough.fx) && rough.fine > 0 && !/신뢰\+/.test(rough.fx))
  assert(!/신뢰/.test(plain.fx) && plain.margin > 0)
  const s = at(98)
  for (const [heard, room] of [[undefined, true], [1, true], [2, false]]) {
    s.flags.heard = heard
    same(e.hearing.room(s), room)
  }
  // 고2 12월에 현강 자리가 이어진다. 통장이 많이 빈 집은 자리를 놓친다.
  for (const [cash, news] of [[500, 'kept'], [-300, 'lost']]) {
    const z = Object.assign(at(105), { 현금: cash })
    Object.assign(z.flags, { classSubject: 1, classUntil: 97 })
    delete z.flags.seatNews
    e.keepSeat(z)
    same(z.flags.seatNews, news)
    same(z.flags.classUntil, news === 'kept' ? 110 : 97)
  }
})
test('옛 저장: 줄에 남은 뺀 놀이는 그날의 이야기로 바뀌거나 말없이 빠진다', () => {
  for (const [turn, kind, id] of [[87, 'experiment', 'c-socks'], [97, 'rubric', 'd-survey'], [62, 'rubric', ''], [115, 'pray', 'e-pray'], [116, 'essay', 'e-essay'], [127, 'pray', 'e-pray-again'], [128, 'essay', 'e-essay-again'], [67, 'clinic', ''], [40, 'boxes', '']]) {
    const s = at(turn)
    s.queue = [{ kind, week: 2 }, { kind: 'term', week: 3 }]
    e.renewDays(s)
    same(s.queue, [...(id ? [{ kind: 'story', id, week: 2 }] : []), { kind: 'term', week: 3 }])
  }
})
test('앞으로의 일정은 실제로 벌어질 일과 같고, 모든 일정에 이름이 있다', () => {
  for (let turn = e.START; turn < 132; turn++) {
    const s = at(turn),
      before = JSON.stringify(s),
      plan = e.comingUp(s)
    assert.equal(JSON.stringify(s), before)
    if (turn === 119 || turn === 131) {
      assert.equal(plan.length, 0)
      continue
    }
    assert(plan.length > 0 && plan.every((d) => d.turn > turn && d.turn <= e.lastTurn(s)))
    for (const d of plan) assert(d.names.length && d.names.every((n) => typeof n === 'string' && n), `${d.month} ${d.names}`)
    // 줄은 주 순서대로 서 있다.
    const weeks = s.queue.map((q) => q.week)
    assert(weeks.every((w) => Number.isInteger(w) && w >= 0 && w <= 3))
    same(weeks, [...weeks].sort((a, b) => a - b))
  }
})
test('정기고사는 중1 2학기부터 고3 1학기까지 있다', () => {
  const list = []
  for (let turn = e.START; turn < 132; turn++) if (e.examName({ turn })) list.push(turn)
  same(list, [55, 57, 61, 64, 67, 69, 73, 76, 78, 80, 85, 88, 91, 93, 97, 100, 103, 105, 109, 112])
})

// ── 선택 ──
// 시험용 이야기를 책에 잠깐 끼워 넣는다. 실제 이야기가 바뀌어도 규칙 시험은 흔들리지 않는다.
const book = e.storyBook()
function tale(id, more = {}) {
  const pick = (say, extra) => ({ say, mark: '웃기', fx: '신뢰+3', then: '그랬다.', ...extra })
  const story = { id: 'test-' + id, topic: 'home', place: 'living', who: 'child', title: '시험', text: '시험.', pick: [pick('가'), pick('나')], ...more }
  if (more.pick) story.pick = more.pick.map(([say, extra]) => pick(say, extra))
  book.all.set(story.id, story)
  return story
}
const ask = (s, story) => {
  const item = { kind: 'story', id: story.id, week: 0 }
  s.queue.unshift(item)
  return item
}
test('고르면 적힌 만큼만 움직이고 줄에서 빠진다', () => {
  // 아이가 좋아하는 방식에는 덤이 붙는다(calendar.js 의 likeFx). 방식을 따지지 않는 큰 이야기(level 2)로 본다.
  const s = at(40)
  s.신뢰 = 50
  const story = tale('once', { level: 2, pick: [['가', { fx: '신뢰+3 현금-7' }], ['나']] }),
    item = ask(s, story),
    bank = s.현금,
    trust = s.신뢰
  const r = e.choose(s, item, 0)
  same(r.moved, [['신뢰', 3], ['현금', -7]])
  same([s.현금, s.신뢰], [bank - 7, trust + 3])
  assert(!s.queue.includes(item) && s.seen[story.id] === 40 && s.count[story.id] === 1)
})
test('보기의 차례는 집마다 섞이지만 다시 열어도 그대로고, 고른 보기의 결과가 나온다', () => {
  const story = tale('seat', { pick: ['가', '나', '다'].map((say) => [say, { then: say + '의 결과.' }]) }),
    orders = new Set()
  for (let seed = 1; seed <= 60; seed++) {
    const s = at(40, seed),
      item = ask(s, story),
      order = e.openStory(s, item).picks.map((p) => p.say).join('')
    assert.equal(e.openStory(s, item).picks.map((p) => p.say).join(''), order)
    orders.add(order)
    const first = e.openStory(s, item).picks[0]
    assert.equal(e.choose(s, item, first.i).then, first.say + '의 결과.')
  }
  assert.equal(orders.size, 6)
})
test('모든 이야기에서, 고른 뒤에 보여 주는 변화는 실제로 움직인 값과 같다', () => {
  let tried = 0
  const wrong = []
  for (const story of [...e.storyBook().all.values()].filter((x) => !x.id.startsWith('test-')))
    story.pick.forEach((_, i) => {
      const s = at(story.at ? e.turnOf([story.at].flat()[0]) : 66, 1 + (tried % 9))
      s.현금 = 4000
      s.정보 = 60
      const item = ask(s, story),
        before = e.snapshot(s),
        r = e.choose(s, item, i)
      if (!r) return
      tried++
      const plain = (list) => list.filter(([k]) => k in before).sort().map(([k, d]) => k + d.toFixed(1)).join(' '),
        real = plain(e.movedSince(s, before))
      if (plain(r.moved) !== real) wrong.push(`${story.id} 선택 ${i + 1}: 보여 준 것 ${plain(r.moved)} / 실제 ${real}`)
    })
  assert(tried > 1000, `${tried}번밖에 못 골랐다`)
  same(wrong.slice(0, 8), [], `${wrong.length}가지`)
})
test('겪어 보고 알게 된 방식은 그 몫까지 보기 아래에 적힌다', () => {
  const s = at(40),
    story = tale('known', { pick: [['농담', { mark: '웃기', fx: '현금-5' }], ['나']] }),
    chips = () => e.openStory(s, ask(s, story)).picks.find((p) => p.i === 0).chips.map((c) => c.key).sort()
  s.temper.reason = false
  same(chips(), ['현금'])
  s.known.웃기 = 1
  same(chips(), ['신뢰', '열정', '현금'].sort())
})
test('사이와 의욕은 60을 넘으면 같은 일로는 덜 오르고, 내려갈 때는 그대로 내려간다', () => {
  const s = at(40),
    shift = (key, from, text) => ((s[key] = from), e.applyEffects(s, key + text)[0][1])
  for (const key of ['신뢰', '다른신뢰', '부부', '열정']) {
    same([shift(key, 40, '+6'), shift(key, 60, '+6')], [6, 6], key)
    const rise = [70, 80, 90].map((from) => shift(key, from, '+6'))
    assert(rise[0] < 6 && rise[0] > rise[1] && rise[1] > rise[2] && rise[2] >= 1, `${key} ${rise}`)
    same([shift(key, 90, '-6'), shift(key, 40, '-6')], [-6, -6], key)
  }
  assert.equal(shift('체력', 80, '+6'), 6)
})
test('조건이 모자라면 못 고르고, 모두 막히면 가장 싼 길 하나는 열린다', () => {
  const s = at(40)
  Object.assign(s, { 현금: 0, 정보: 5 })
  const story = tale('need', { pick: [['비싼 길', { fx: '현금-300' }], ['아는 길', { need: '정보>=30' }], ['열린 길']] })
  // 보기는 집마다 차례를 섞어 보여 준다. 이야기에 적힌 차례(i)로 되돌려 견준다.
  const open = (tale) => [...e.openStory(s, ask(s, tale)).picks].sort((a, b) => a.i - b.i).map((p) => !p.why)
  same(open(story), [false, false, true])
  assert.equal(e.choose(s, s.queue[0], 0), null)
  const all = tale('stuck', { pick: [['비싼 길', { fx: '현금-900' }], ['덜 비싼 길', { fx: '현금-400' }], ['아는 길', { need: '정보>=30' }]] })
  same(open(all), [false, true, false])
})
test('기간이 붙은 깃발은 제때 내려가고, 뒷이야기는 약속한 달에 온다', () => {
  const s = at(40),
    later = tale('later'),
    first = tale('first', { pick: [['가', { flag: '시험깃발@3 오래깃발', next: later.id + ':2' }], ['나']] })
  assert(e.choose(s, ask(s, first), 0).later)
  same([40, 41, 42, 43].map((turn) => ((s.turn = turn), !!e.on(s, '시험깃발'))), [true, true, true, false])
  assert(e.on(s, '오래깃발'))
  s.turn = 41
  e.issueMonth(s)
  assert(!s.queue.some((q) => q.id === later.id))
  s.turn = 42
  e.issueMonth(s)
  const item = s.queue.find((q) => q.id === later.id)
  assert(item, '두 달 뒤에 와야 한다')
  assert.equal(e.openStory(s, item).echo.turn, 40)
})
test('어른끼리 있는 자리에서 고른 일로는 아이 마음이 움직이거나 성격을 알게 되지 않는다', () => {
  const s = at(40)
  s.temper.reason = false
  const talk = tale('grown', { who: 'moms', pick: [['농담', { mark: '웃기', fx: '정보+3' }], ['나']] }),
    r = e.choose(s, ask(s, talk), 0)
  assert(!r.learned && !s.known.웃기)
  same(r.moved.map(([k]) => k), ['정보'])
})
test('두 군데에서 부른 뒷이야기도 한 번만 온다', () => {
  const s = at(40),
    later = tale('once'),
    from = { title: '앞', say: '말', turn: 40 },
    count = () => s.queue.filter((q) => q.id === later.id).length
  s.due.push({ turn: 41, id: later.id, from }, { turn: 41, id: later.id, from }, { turn: 42, id: later.id, from })
  s.turn = 41
  e.issueMonth(s)
  assert.equal(count(), 1)
  e.choose(s, s.queue.find((q) => q.id === later.id), 0)
  s.turn = 42
  e.issueMonth(s)
  assert.equal(count(), 0)
})
test('몰아붙이면 고비가 오지만, 수능을 앞둔 몇 주에는 끼어들지 않는다', () => {
  const s = at(110, 4)
  Object.assign(s, { 피로: 96, 스트레스: 96, 신뢰: 10, 체력: 8, 열정: 8 })
  for (const k of Object.keys(s.streak)) s.streak[k] = k === 'good' ? 0 : 9
  const comes = (turn, week) => {
    Object.assign(s, { turn, week, queue: [] })
    return !!e.findCrisis(s)
  }
  assert(comes(112, 1), '몰아붙였는데도 아무 고비가 없다')
  same([[115, 2], [115, 3], [116, 0], [116, 1]].map(([turn, week]) => comes(turn, week)), [false, false, false, false])
})
test('같은 방식도 아이 성격에 따라 다르게 받아들이고, 한 번 겪으면 표가 난다', () => {
  const story = tale('taste', { pick: [['농담', { mark: '웃기', fx: '' }], ['나']] })
  const [warm, cool] = [false, true].map((reason) => {
    const s = at(40)
    s.temper.reason = reason
    const before = s.신뢰,
      r = e.choose(s, ask(s, story), 0)
    assert(r.learned && s.known.웃기)
    assert.equal(e.openStory(s, ask(s, story)).picks.find((p) => p.i === 0).like, s.known.웃기)
    assert(!e.choose(s, s.queue[0], 0).learned, '두 번째부터는 새로 알게 될 것이 없다')
    return s.신뢰 - before
  })
  assert(warm > 0 && cool < 0)
})

// ── 몇 달 가는 큰일 ──
// 큰일이 벌어지는 달까지 살아온 집 여덟을 만들어 두고, 큰일마다 첫 이야기부터 끝까지 한 가지 태도로 겪게 한다.
const at0 = at(60)
// 올 수 있는 달이 여럿이니 집마다 다른 달에 겪게 한다. turn 은 그 가운데 하나다.
const bigOnes = Object.entries(e.affairs).map(([id, def]) => {
  const turns = e.affairTurns(at0, id)
  assert(turns.length, '시작하는 달이 없다: ' + def.name)
  return { id, def, turns, turn: turns[turns.length >> 1], when: (n) => turns[(n * 5) % turns.length] }
})
// 그 일이 여자아이나 남자아이 집에만 오면 집을 거기에 맞추고, 속사정은 집마다 돌아가며 정한다.
const suited = (s, id, n = 0) => {
  const { girl, truths } = e.affairs[id],
    keys = Object.keys(truths || {})
  if (girl != null) s.family.girl = +girl
  s.truths = keys.length ? { [id]: keys[n % keys.length] } : {}
  s.lastAffair = id
  s.omen = null
  s.affairPlan = []
  return s
}
// 처음 쓰는 시험에서 한 번만 만든다. 시험을 몇으로 나눠 돌려도(--part) 안 쓰는 쪽은 만들지 않는다.
const once = (make) => {
  let made
  return () => (made ??= make())
}
const beforeBig = once(() => Array.from({ length: 8 }, (_, n) => {
  const s = e.startFamily({ girl: n % 2, mom: (n >> 1) % 2, diff: n % 3, name: ['지우', '도현', '솔'][n % 3], area: (n * 3) % e.towns.length }, 41000 + n * 77),
    homes = {}
  // 시험하는 일 말고 다른 큰일은 벌써 겪은 집으로 친다.
  for (const { id } of bigOnes) s.affairs[id] = 'gone'
  for (const { id, turn } of bigOnes.map((b) => ({ id: b.id, turn: b.when(n) })).sort((a, b) => a.turn - b.turn)) homes[id] = suited(copy(e.fastForward(s, turn)), id, n)
  return homes
}))
const cardName = (key) => (e.meRoles[key] || e.childDirs[key]).name
const offCards = (help) => ({
  role: ['work', 'info', 'us', 'near'].find((k) => !help.role?.includes(k)),
  dir: ['study', 'balance', 'save'].find((k) => !help.dir?.includes(k)),
})
// 도움이 되는 카드를 하나만 든다. 집마다 내 역할이나 아이 방향 가운데 하나다.
const oneCard = (def, n) => {
  const all = [...(def.help.role || []).map((role) => ({ role })), ...(def.help.dir || []).map((dir) => ({ dir }))]
  return { ...offCards(def.help), ...all[n % all.length] }
}
const arrows = (n) => Math.sign(n) * (Math.abs(n) >= 16 ? 3 : Math.abs(n) >= 8 ? 2 : n ? 1 : 0)
const open = (view) => view.picks.filter((p) => !p.why)
// 화면에 뜬 ▼ 를 보고 고르는 부모와, 하필 제일 나쁜 것만 고르는 부모
const reads = (s, view) => open(view).sort((a, b) => arrows(a.heat) - arrows(b.heat) || e.roll(s, view.id + a.i) - e.roll(s, view.id + b.i))[0].i
// 화면의 화살표는 사정을 알기 전의 짐작이다. 제일 나쁜 것은 그 집의 속사정으로 따진다.
const really = (s, view, p) => e.pickNow(s, e.storyOf(view.id), e.storyOf(view.id).pick[p.i]).heat || 0
const spoils = (s, view) => open(view).sort((a, b) => really(s, view, b) - really(s, view, a))[0].i
const ours = ({ id, def }) => new Set([def.open, def.good, def.bad, def.away, ...def.beats.map((b) => b.id)].filter(Boolean))
// 큰일을 열고 on(무슨 일, s, 재료) 로 하나하나 알려 주며 끝까지 간다. 끝난 순간의 집을 돌려준다.
function endure(home, big, cards, pick, on = () => {}) {
  const s = copy(home),
    { id, def } = big,
    mine = ours(big)
  delete s.affairs[id]
  for (const flag of ['separate', 'jobless', 'moved', 'newSchool']) delete s.flags[flag]
  s.affairEnd = undefined
  s.queue = [{ kind: 'story', id: def.open, week: s.week, affair: true }]
  s.due = []
  const policy = { ...e.plainPolicy, season: () => cards }
  for (let guard = 0; guard < 400 && !s.affairs[id]; guard++) {
    const item = e.current(s)
    if (!item) {
      e.weekTick(s)
      on('week', s, {})
    } else if (item.kind !== 'story') e.autoItem(s, item, policy)
    else {
      const view = e.openStory(s, item),
        i = mine.has(item.id) ? pick(s, view) : e.plainPolicy.pick(s, view),
        was = s.affair?.heat ?? null,
        r = e.choose(s, item, i)
      if (mine.has(item.id)) on('pick', s, { was, view, r, pick: e.pickNow(s, e.storyOf(item.id), e.storyOf(item.id).pick[i]), i, story: item.id })
      if (item.id === def.open) e.changeCourse(s, cards)
    }
  }
  return s
}
const amiss = [] // 세기가 화면에 적힌 것과 다르게 움직인 자리
const allFates = once(() => {
  const fates = Object.fromEntries(bigOnes.map(({ id }) => [id, { read: [], spoil: [] }]))
  for (const big of bigOnes)
    beforeBig().forEach((homes, n) => {
      for (const [mode, pick] of [['read', reads], ['spoil', spoils]]) {
        let last = null,
          weeks = 0
        const check = (kind, z, { was, view, r, pick: p, i, story }) => {
          const where = `${big.id} ${story || ''} ${e.stamp(z)}`
          if (kind === 'week') {
            weeks++
            assert(z.affair.heat >= 0 && z.affair.heat <= 100, `${where} 세기 ${z.affair.heat}`)
            return
          }
          const heat = r.slipped ? p.risk.heat ?? p.heat ?? 0 : p.heat ?? 0
          if (r.affair?.over) {
            last = r.affair
            return assert.equal(r.affair.over, story === big.def.good ? 'good' : story === big.def.away ? 'moved' : 'bad', where)
          }
          // 속사정에 따라 갈리는 보기는 사정을 알기 전까지 정해진 값을 말하지 않는다.
          const shown = view.picks.find((v) => v.i === i)
          if (!shown.unsure) assert.equal(shown.heat, p.heat || 0, where + ' 보기에 적힌 세기')
          if (was == null) {
            assert.equal(r.affair.was, null, where)
            near(z.affair.heat, e.limit(big.def.heat + heat, 20, 88), where)
          } else {
            near(z.affair.heat, e.limit(was + heat), where)
            if (heat) {
              assert.equal(r.affair.was, Math.round(was), where)
              assert.equal(r.affair.turn, Math.sign(heat), where)
            } else assert.equal(r.affair, null, where)
          }
          if (r.affair) assert.equal(r.affair.now, Math.round(z.affair.heat), where)
        }
        const s = endure(homes[big.id], big, oneCard(big.def, n), pick, (...at) => {
          try {
            check(...at)
          } catch (error) {
            amiss.push(`${big.id} ${at[2].story || ''}: ${String(error.message).slice(0, 160)}`)
          }
        })
        if (!last) amiss.push(`${big.id}: 끝 이야기가 오지 않았다`)
        fates[big.id][mode].push({ s, how: s.affairs[big.id], weeks })
      }
    })
  return fates
})
test('큰일: 보기에 적힌 만큼 세기가 움직이고, 화면에 준 앞뒤 값과 화살표가 실제와 같다', () => {
  allFates()
  assert(!amiss.length, `${amiss.length}곳. ${[...new Set(amiss)].slice(0, 12).join('\n    ')}`)
})
test('큰일: 화면을 보고 고르며 카드 하나를 맞춘 집은 거의 잘 넘기고, 제일 나쁜 것만 고르면 카드가 있어도 못 막는다', () => {
  const share = (list, how) => list.filter((f) => f.how === how).length / list.length
  for (const { id, def } of bigOnes) {
    assert.equal(allFates()[id].read.length, beforeBig().length, id)
    const bad = share(allFates()[id].read, 'bad'),
      good = share(allFates()[id].spoil, 'good')
    assert(bad <= 0.25, `${def.name}: 읽고 고른 집의 ${Math.round(bad * 100)}%가 못 막았다`)
    assert(good <= 0.2, `${def.name}: 제일 나쁜 것만 고른 집의 ${Math.round(good * 100)}%가 잘 넘겼다`)
  }
})
test('큰일: 도움 카드를 하나 들면 매주 내려가고, 둘이면 더 내려가고, 없으면 오른다', () => {
  const wrong = []
  for (const { id, def } of bigOnes) {
    const step = (cards) => {
      const s = Object.assign(copy(at0), { ...offCards(def.help), ...cards, week: 1 })
      s.affair = { id, from: e.weekNo(s), last: e.weekNo(s), heat: 60, peak: 60, step: 0 }
      e.affairWeek(s)
      return Math.round((s.affair.heat - 60) * 100) / 100
    }
    const roles = (def.help.role || []).map((role) => ({ role })),
      dirs = (def.help.dir || []).map((dir) => ({ dir }))
    if (step({}) < 0.5) wrong.push(`${def.name}: 아무것도 안 해도 ${step({})}`)
    for (const card of [...roles, ...dirs]) if (step(card) >= 0) wrong.push(`${def.name}: ‘${cardName(Object.values(card)[0])}’를 들어도 한 주에 ${step(card)}`)
    if (roles.length && dirs.length && step({ ...roles[0], ...dirs[0] }) >= step(roles[0])) wrong.push(`${def.name}: 둘을 들어도 더 안 내려간다`)
  }
  assert(!wrong.length, wrong.join(' / '))
})
test('큰일: 무엇을 하면 잦아드는지 적은 글(aid)이 정말로 듣는 카드(help)를 빠짐없이 말한다', () => {
  const wrong = []
  for (const { def } of bigOnes) {
    const told = Object.keys({ ...e.meRoles, ...e.childDirs }).filter((key) => e.tell(at0, def.aid).includes(cardName(key))),
      real = [...(def.help.role || []), ...(def.help.dir || [])]
    if (told.sort().join() !== real.sort().join()) wrong.push(`${def.name}: 글은 ${told}, 셈은 ${real}`)
  }
  assert(!wrong.length, wrong.join(' / '))
})
test('큰일: 같이 오면 말이 안 되는 이야기(clash)는 그 일이 벌어지는 동안 정말로 막힌다', () => {
  for (const { id, def } of bigOnes) {
    const s = copy(at0)
    s.affair = { id, from: e.weekNo(s), last: e.weekNo(s), heat: 20, peak: 60, step: 1 }
    for (const other of def.clash || []) assert(e.affairHushes(s, e.storyOf(other)), `${def.name}: ${other} 은 적어 두었지만 그대로 온다`)
    assert(!e.affairHushes(s, e.storyOf(def.bad)), id + ': 제 이야기를 막는다')
  }
})
test('큰일: 끝나면 줄에 남지 않고, 못 막은 일은 열두 달(작은 일은 네 달) 동안만 자리를 남긴다', () => {
  for (const { id, def } of bigOnes)
    for (const { s, how } of [...allFates()[id].read, ...allFates()[id].spoil]) {
      assert.equal(s.affair, null, id)
      const mine = ours({ id, def })
      assert(!s.queue.some((q) => q.affair || mine.has(q.id)), `${id}: 줄에 남았다 ${JSON.stringify(s.queue)}`)
      assert(!s.due.some((d) => mine.has(d.id)), `${id}: 예약에 남았다`)
      assert.equal(!!e.scarOf(s), how === 'bad', `${id} ${how}`)
      if (how !== 'bad') continue
      const stay = def.short ? 4 : 12
      same([s.scar.id, s.scar.until - s.scar.from], [id, stay])
      const heat = Array.from({ length: 14 }, (_, k) => e.scarHeat({ ...s, turn: s.turn + k }))
      heat.forEach((n, k) => assert(k >= stay ? n === 0 : n > 0 && (!k || n < heat[k - 1]), `${id} ${k}달 뒤 ${n}`))
      const [key, push] = Object.entries(def.push)[0],
        aim = (z) => e.pressure(z).aims[key][0] - e.pressure({ ...z, scar: null }).aims[key][0]
      assert(aim({ ...s, slides: {}, [key]: 50 }) * push >= 0, `${id}: 자리가 거꾸로 민다`)
    }
  // 한 해를 정말로 살아 보면 이름표도 사라진다.
  const { s } = Object.values(allFates()).flatMap((f) => f.spoil).find((f) => f.how === 'bad' && f.s.turn < 60 && e.affairs[f.s.scar.id].scar)
  const z = copy(s)
  assert(e.troublesOf(z).some((t) => t.kind === 'scar') || !e.affairs[z.scar.id].scar, '못 막은 자리가 가족 판에 없다')
  e.fastForward(z, s.scar.until)
  assert(!e.scarOf(z) && !e.troublesOf(z).some((t) => t.kind === 'scar' && t.id === s.scar.id))
})
test('큰일: 방학이라 못 온 이야기는 버리지 않고 개학하면 온다', () => {
  let waited = 0
  for (const { id, def, turn } of bigOnes)
    def.beats.forEach((beat, step) => {
      const story = e.storyOf(beat.id)
      if (!/offSchool|isVacation|leftSchool|inSchool|classWeek|schoolOut/.test([beat.if, story.if].map(String).join())) return
      const s = Object.assign(copy(beforeBig()[1][id]), { turn: Math.floor(turn / 12) * 12 + 5, week: 1, queue: [], due: [] })
      const ready = (z) => (!beat.if || !!beat.if(z, z.affair)) && (!story.if || !!story.if(z))
      Object.assign(s, { ...offCards(def.help), affair: { id, from: 0, last: 0, heat: 60, peak: 60, step } })
      // 8월 둘째 주. 다음 이야기를 할 때는 벌써 지났다.
      const at8 = (z) => Object.assign(z.affair, { from: e.weekNo(z) - 2, last: e.weekNo(z) - 9, heat: 60 })
      at8(s)
      const back = { ...s, turn: s.turn + 1, week: 1 }
      if (ready(s) || !ready(back)) return
      waited++
      e.affairWeek(s)
      assert.equal(s.affair.step, step, `${beat.id} 을 방학에 버렸다`)
      assert(!s.queue.length, beat.id)
      s.turn++
      at8(s)
      e.affairWeek(s)
      assert.equal(s.queue[0]?.id, beat.id, '개학했는데 오지 않는다')
    })
  assert(waited > 6, '방학을 기다리는 이야기 ' + waited)
})
test('큰일: 이사해서 전학하면 옛 학교 이야기는 더 오지 않고, 새 학교 첫 주로 맺는다', () => {
  const school = bigOnes.filter(({ def }) => def.within)
  assert(school.length, '학교에서 벌어지는 일이 없다')
  for (const big of school)
    // 기숙사에 들어간 아이는 이사해도 그 학교를 그대로 다닌다.
    beforeBig().filter((homes) => !e.highs[e.highKind(homes[big.id])]?.dorm).slice(0, 3).forEach((homes, n) => {
      const cards = offCards(big.def.help),
        s = copy(homes[big.id]),
        mine = ours(big),
        came = []
      delete s.affairs[big.id]
      s.affairEnd = undefined
      s.due = []
      s.queue = [{ kind: 'story', id: big.def.open, week: s.week, affair: true }]
      const policy = { ...e.plainPolicy, season: () => cards }
      let moved = null
      // 이야기가 하나뿐인 작은 일은 그 앞에 이사한다.
      const early = Math.min(n, big.def.beats.length - 1)
      for (let guard = 0; guard < 160 && !(moved && (!s.affair || e.weekNo(s) - moved > 12)); guard++) {
        const item = e.current(s)
        if (item) {
          if (moved && mine.has(item.id)) came.push(item.id)
          e.autoItem(s, item, policy)
          continue
        }
        e.weekTick(s)
        // 가운데 이야기가 적게 오는 집은 끝나기 전에 이사한다.
        const most = s.affair?.shape ? e.affairBeatsOf(big.id, s.affair.shape) : 99
        if (!moved && s.affair && (s.affair.step > early || (s.affair.count || 0) >= Math.min(most, early + 1))) {
          assert(big.def.away != null, `${big.def.name}: 전학한 뒤의 끝 이야기(away)가 아직 없다`)
          s.현금 = 30000
          // 학교를 옮기게 되는 동네로 간다.
          const to = e.towns.findIndex((_, i) => {
            const z = copy(s)
            return e.relocate(z, i, true) && z.flags.newSchool === z.turn
          })
          assert(to >= 0, '전학할 동네가 없다')
          const heat = s.affair.heat
          e.relocate(s, to, true)
          moved = e.weekNo(s)
          // 끝 이야기를 안 적은 일은 이사하는 날 말없이 접는다.
          if (big.def.away) near(s.affair.heat, Math.max(0, heat - 20))
          else assert.equal(s.affair, null)
          assert(!s.queue.some((q) => q.affair), '옛 학교 이야기가 줄에 남았다')
        }
      }
      assert(moved, `${big.def.name}: 이사하기 전에 끝났다`)
      same(came, big.def.away ? [big.def.away] : [], `${big.def.name} ${homes[big.id].name}`)
      same([s.affair, s.affairs[big.id]], [null, 'moved'])
      assert(!e.scarOf(s), '전학한 집에 못 막은 자리가 남았다')
      e.fastForward(s, s.turn + 6, { ...policy, pick: (z, v) => (assert(!mine.has(v.id), v.id + ' 이 이사한 뒤에 왔다'), e.plainPolicy.pick(z, v)) })
    })
})

// ── 큰일 달력 ──
// 새로 시작한 집 마흔. 달력만 먼저 뽑아 본다.
const calendars = Array.from({ length: 40 }, (_, n) => {
  const s = e.startFamily({ girl: n % 2, mom: (n >> 1) % 2, diff: n % 3, name: '지우', area: n % e.towns.length }, 52000 + n * 131)
  return { s, plan: e.planAffairs(s) }
})
test('큰일 달력: 집마다 다른 일이 다른 달에 오고, 한 가지가 거의 모든 집에 오지 않는다', () => {
  const came = {},
    firsts = new Set()
  for (const { s, plan } of calendars) {
    same(e.planAffairs(copy(s)), plan, '같은 집의 달력은 다시 뽑아도 같다')
    assert.equal(new Set(plan.map((p) => p.id)).size, plan.length, '같은 일이 두 번 온다')
    firsts.add(plan[0]?.id)
    plan.forEach(({ id, turn }, k) => {
      const def = e.affairs[id]
      assert(e.affairMay(s, id, turn), `${id} ${turn}`)
      assert(def.girl == null || !!def.girl === !!s.family.girl, id)
      if (k) assert(turn - plan[k - 1].turn >= Math.ceil((e.affairs[plan[k - 1].id].max ?? 28) / 4) + 2, `${plan[k - 1].id} 다음에 ${id} 이(가) 너무 빨리 온다`)
      ;(came[id] ||= []).push(turn)
    })
    const big = plan.filter((p) => !e.affairs[p.id].short).length
    assert(big >= 2 && big <= 6, `큰일 ${big}개`)
    assert(plan.length - big >= 2, `작은 일 ${plan.length - big}개`)
  }
  assert(firsts.size >= 8, '첫 일의 가짓수 ' + firsts.size)
  for (const [id, turns] of Object.entries(came)) {
    const could = calendars.filter(({ s }) => e.affairs[id].girl == null || !!e.affairs[id].girl === !!s.family.girl).length
    assert(turns.length / could <= 0.6, `${e.affairs[id].name}: 올 수 있는 집의 ${Math.round((turns.length / could) * 100)}%에 온다`)
    if (turns.length > 5) assert(new Set(turns).size >= 3, `${e.affairs[id].name}: 늘 같은 달에 온다 ${turns}`)
  }
  assert(Object.keys(came).length > Object.keys(e.affairs).length * 0.8, '한 번도 안 오는 일이 많다')
})
test('큰일 달력: 앞에 키운 아이가 겪은 일은 이번에 덜 온다', () => {
  let again = 0,
    all = 0
  for (const { s, plan } of calendars) {
    const next = copy(s)
    next.flags.met = plan.map((p) => e.affairs[p.id].open)
    const list = e.planAffairs(next)
    all += list.length
    again += list.filter((p) => plan.some((q) => q.id === p.id)).length
  }
  assert(again / all < 0.3, `다시 온 일 ${Math.round((again / all) * 100)}%`)
})
test('큰일: 터지기 몇 주 앞에 조짐이 보이고, 그때 물어보면 덜 커진 채로 시작한다', () => {
  let tried = 0
  for (const { id, def, when } of bigOnes.filter((b) => b.def.signs?.length && b.def.ask))
    for (let n = 0; n < 2; n++) {
      const s = suited(copy(beforeBig()[n][id]), id, n)
      delete s.affairs[id]
      Object.assign(s, { affair: null, affairEnd: undefined, omen: null, queue: [], due: [], week: 0, affairPlan: [{ id, turn: when(n) }] })
      for (const flag of ['separate', 'jobless', 'moved', 'newSchool']) delete s.flags[flag]
      let signs = 0,
        opened = null
      const plain = { ...e.plainPolicy, season: () => offCards(def.help) }
      for (let guard = 0; guard < 120 && !opened; guard++) {
        const item = e.current(s)
        if (item?.affair) opened = item
        else if (item) e.autoItem(s, item, plain)
        else signs += e.weekTick(s).lines.filter((l) => l.sign).length
      }
      // 형편이 안 맞아 못 연 집은 세지 않는다.
      if (opened?.id !== def.open) continue
      tried++
      assert(signs >= 1 && s.omen.id === id, `${id}: 조짐 없이 터졌다`)
      const quiet = copy(s),
        asked = Object.assign(copy(s), { 신뢰: 70, 부부: 70 })
      Object.assign(quiet, { 신뢰: 70, 부부: 70 })
      const r = e.askSign(asked)
      assert(r.text && r.open === true && e.signNow(asked) === null, id + ': 물어도 답이 없다')
      const start = (z) => (e.choose(z, e.current(z), open(e.openStory(z, e.current(z)))[0].i), z.affair.heat)
      assert(start(asked) < start(quiet), `${id}: 물어봤는데도 똑같이 커진 채로 시작한다`)
      assert(!asked.omen && !quiet.omen, '열린 뒤에도 조짐이 남았다')
    }
  assert(tried >= bigOnes.length, `조짐부터 열린 집 ${tried}`)
})
test('큰일: 알아본 것이 둘이 되면 속사정에 따라 갈리는 보기의 결과가 제대로 보인다', () => {
  let shown = 0
  for (const { id, def } of bigOnes)
    for (const beat of [def.open, ...def.beats.map((b) => b.id), def.good, def.bad]) {
      const story = e.storyOf(beat)
      if (!story?.pick.some((p) => p.by)) continue
      for (const [n, truth] of Object.keys(def.truths).entries()) {
        const s = suited(copy(beforeBig()[n][id]), id, n)
        s.affairs = { ...s.affairs, [id]: undefined }
        s.affair = { id, from: e.weekNo(s) - 8, last: e.weekNo(s) - 3, heat: 50, peak: 60, step: 1, clues: ['하나'] }
        const item = { kind: 'story', id: beat, week: s.week, affair: true },
          before = e.openStory(s, item)
        s.affair.known = true
        const after = e.openStory(s, item)
        for (const p of after.picks) {
          const real = e.pickNow(s, story, story.pick[p.i])
          assert(!p.unsure, `${beat} ${truth}`)
          assert.equal(p.heat, real.heat || 0, `${beat} ${truth}`)
          if (story.pick[p.i].by) assert(before.picks.find((q) => q.i === p.i).unsure, `${beat}: 속사정에 따라 갈리는데 말이 없다`)
          shown++
        }
      }
    }
  assert(shown > 20, '갈리는 보기 ' + shown)
})
test('큰일: 절교한 채로 끝나면 단짝 이름이 새 친구로 바뀌고, 옛 단짝은 따로 부른다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.parts)) {
    const f = [...allFates()[id].spoil, ...allFates()[id].read].find((x) => def.parts.includes(x.how))
    if (!f) continue
    const s = copy(f.s),
      now = e.tell(s, '{친구}'),
      old = e.tell(s, '{멀어진친구}')
    assert(now && old && now !== old, `${id}: ${old} 다음 단짝이 ${now}`)
    const before = copy(s)
    before.flags = { ...before.flags, parted: undefined }
    assert.equal(e.tell(before, '{친구}'), old, id)
  }
})

// ── 2.0 에서 하던 집 ──
// 배포한 2.0 판에서 뽑은 진짜 저장 셋이다. 크기를 줄이느라 지난 기록만 뒤에서 열여덟 달을 남겼다.
const saves20 = JSON.parse(readFileSync(new URL('./old-save-20.json', import.meta.url), 'utf8'))
const reopen = (name) => {
  assert.equal(saves20[name].affairs, undefined, '2.0 저장이 아니다')
  return e.mendSave(copy(saves20[name]))
}
// 그 집을 until 까지 굴리고 겪은 이야기를 차례로 돌려준다. 벌써 본 이야기가 또 오면 바로 멈춘다.
function liveOn(s, until, on = () => {}) {
  const seen = new Set(Object.keys(s.seen)),
    came = []
  for (let guard = 0; s.turn < until && guard < 4000; guard++) {
    const item = e.current(s)
    if (item?.kind === 'end') break
    if (item?.kind === 'story') {
      assert(!seen.has(item.id) || e.storyOf(item.id).crisis, `${s.name} ${e.stamp(s)}: 벌써 겪은 ${item.id} 가 또 왔다`)
      seen.add(item.id)
      came.push(item.id)
    }
    if (item) e.autoItem(s, item)
    else on(e.weekTick(s))
  }
  return came
}
test('2.0 저장: 따돌림을 겪던 집은 그 일이 이어지는 큰일로 살아나고, 겪은 이야기는 다시 안 온다', () => {
  const s = reopen('따돌림 중'),
    left = bigOnes.find(({ id }) => id === 'left'),
    mine = ours(left)
  assert.equal(s.affair?.id, 'left')
  assert(s.affair.heat >= 42 && e.affairNote(s).weeks > 4, JSON.stringify(e.affairNote(s)))
  assert(e.troublesOf(s).some((t) => t.id === 'left'), '챙겨야 할 것에 안 보인다')
  assert(![...s.queue, ...s.due].some((q) => mine.has(q.id)), '예전 예약이 큰일 밖에 남았다')
  // 이어 하다가 저장하고 다시 열어도 처음부터 다시 옮기지 않는다.
  const again = e.mendSave(JSON.parse(JSON.stringify(s)))
  same(again.affair, s.affair)
  let lines = 0
  const came = liveOn(s, 60, (beat) => (lines += beat.lines.filter((l) => l.affair).length)).filter((id) => mine.has(id))
  assert(came.length >= 4 && [left.def.good, left.def.bad].includes(came.at(-1)), came.join())
  assert(lines >= 6, '그동안 흐른 따돌림 줄 ' + lines)
  // 따돌림이 끝난 뒤에 다른 일이 또 올 수는 있다.
  assert(['good', 'bad'].includes(s.affairs.left) && s.affair?.id !== 'left')
})
test('2.0 저장: 오래전에 겪은 따돌림은 다시 열리지 않고, 고등학생 집도 겪은 이야기를 또 겪지 않는다', () => {
  for (const [name, big, until] of [['오래전', 'left', 84], ['고등학생', 'accused', 112]]) {
    const s = reopen(name),
      { def } = bigOnes.find(({ id }) => id === big)
    assert(s.seen[def.open] != null, name + ': 그 일을 겪은 저장이 아니다')
    same([s.affair, s.affairs[big]], [null, 'gone'], name)
    const came = liveOn(s, until)
    assert(came.length > 15, name + ' ' + came.length)
    assert(!came.includes(def.open) && s.affairs[big] === 'gone', name)
  }
})

// ── 내리막 ──
const slideCases = Object.entries(e.slides).map(([id, def]) => ({ id, def }))
// 그 수치가 선 바로 아래인 집. 다른 것은 보통이다.
function sinking({ id, def }, seed, below = 2) {
  const s = at(63, seed, { diff: seed % 3 })
  Object.assign(s, { [def.key]: def.edge - below, role: 'info', dir: 'study', queue: [], week: 1 })
  s.slides = { [id]: { from: e.weekNo(s), held: false } }
  return s
}
test('내리막: 선 아래에서 안 챙기면 매주 내려가고, 선이 없는 집보다 더디게 내려가지 않는다', () => {
  for (const c of slideCases)
    for (let seed = 0; seed < 6; seed++) {
      const s = sinking(c, seed),
        key = c.def.key
      assert.equal(e.slideMark(s, key), 'down', c.id)
      for (let week = 0; week < 16 && s[key] > 15; week++) {
        const before = s[key],
          plain = { ...copy(s), slides: {} }
        e.passWeek(plain, false)
        e.passWeek(s, false)
        assert(s[key] < before, `${c.id} ${week}주: ${before} 에서 ${s[key]}`)
        assert(s[key] <= plain[key] + 0.001, `${c.id} ${week}주: 선 아래인데 ${s[key]}, 선이 없으면 ${plain[key]}`)
      }
      assert(s[key] < c.def.edge - 5, `${c.id}: 네 달을 안 챙겼는데 ${s[key]}`)
    }
})
test('내리막: 챙기면 멈추고 오르며, 손을 놓으면 다시 내려가고, safe 를 넘으면 끝난다', () => {
  for (const c of slideCases) {
    const { id, def } = c,
      cards = [...(def.role || []).map((role) => ({ role })), ...(def.dir || []).map((dir) => ({ dir }))]
    for (const card of cards)
      for (let seed = 0; seed < 4; seed++) {
        const s = Object.assign(sinking(c, seed, 6), card),
          key = def.key
        assert.equal(e.slideMark(s, key), 'held', id)
        for (let week = 0; week < 6; week++) {
          const before = s[key]
          e.passWeek(s, false)
          const up = s[key] - before
          assert(up > 0.05 && up <= def.rise[1] + 0.06, `${id} ${JSON.stringify(card)} 한 주에 ${up}`)
        }
        const let_go = Object.assign(copy(s), { role: 'info', dir: 'study' }),
          was = let_go[key]
        e.passWeek(let_go, false)
        assert(let_go[key] < was, id + ': 손을 놓았는데 안 내려간다')
        // 고른 일로 크게 가까워지면 여섯 주는 멈춘다.
        const cared = Object.assign(copy(s), { role: 'info', dir: 'study' })
        e.slideCare(cared, [[key, 5]])
        for (let week = 0; week < 6; week++, cared.week < 3 ? cared.week++ : (cared.turn++, (cared.week = 0))) {
          const n = cared[key]
          e.passWeek(cared, false)
          assert(cared[key] >= n - 0.001, `${id}: 챙긴 지 ${week}주 만에 내려갔다`)
        }
      }
    const s = sinking(c, 1)
    s[def.key] = def.safe + 1
    const line = e.slideLine(s)
    assert.equal(line?.slide.kind, 'over', id)
    assert(!s.slides[id] && e.slideMark(s, def.key) === '', id)
  }
})
test('내리막: 같은 줄은 한 판에 한 번만 나오고, 다 쓴 뒤에는 숫자만 그 주의 다른 줄 밑에 붙는다', () => {
  for (const c of slideCases) {
    const s = sinking(c, 2),
      said = [],
      whys = []
    for (let n = 0; n < c.def.start.length + 4; n++) {
      s.slides = {}
      s.whyAt = -9
      const line = e.slideLine(s)
      assert(line.why && line.slide.id === c.id, c.id)
      whys.push(line.why)
      if (line.text) said.push(line.text)
    }
    assert(said.length >= 6 && said.length < c.def.start.length + 4 && new Set(said).size === said.length, `${c.id}: ${said.length}줄`)
    // 처음에는 무엇을 하면 되는지까지 적고, 세 번째부터는 짧다.
    assert(/‘.+’/.test(whys[0]) && whys[0].length > whys[2].length * 1.4, `${whys[0]} / ${whys[2]}`)
    s.slides = {}
    s.week = 0
    const lines = e.weekLines(s, [])
    assert(lines.length && lines.every((l) => l.text) && lines.some((l) => l.slide), c.id + ': 숫자가 붙을 줄이 없다')
  }
})
test('흐르는 줄: 한 판에서 같은 글이 두 번 나오지 않는다', () => {
  const s = e.startFamily({ name: '솔', diff: 1 }, 77),
    policy = policyOf('읽는 공부'),
    seen = new Map()
  for (let guard = 0; guard < 4000 && s.turn < 116; guard++) {
    const item = e.current(s)
    if (item) e.autoItem(s, item, policy)
    else for (const l of e.weekTick(s).lines) seen.set(l.text, (seen.get(l.text) || 0) + 1)
  }
  const twice = [...seen].filter(([, n]) => n > 1)
  assert(seen.size > 150 && twice.length <= 1, twice.map(([t, n]) => n + '번 ' + t.slice(0, 40)).join(' / '))
})
test('이야기 고르기: 요 몇 달에 나온 소재는 뒤로 밀리고, 앞 이야기를 겪은 집은 그 뒤 이야기도 겪는다', () => {
  const s = at(60, 5),
    all = [...e.storyBook().all.values()],
    chats = all.filter((x) => e.motifsOf(x).includes('단톡방'))
  assert(chats.length > 20)
  for (const x of chats) {
    s.motif = {}
    const fresh = e.staleness(s, x)
    s.motif = { 단톡방: s.turn - 1 }
    assert(e.staleness(s, x) <= fresh * 0.11, x.id)
    s.motif = { 단톡방: s.turn - 9 }
    assert.equal(e.staleness(s, x), fresh, x.id)
  }
  const later = all.filter((x) => (x.at || x.from) && e.followsUp(x)).map((x) => x.id)
  assert(later.includes('f-heater') && !later.includes('c-pass'), later.join())
  // 할머니, 이웃, 친구, 직장 갈래는 통째로 빠지는 집이 있다. 아이의 꿈 갈래는 앞을 겪었으면 뒤도 온다.
  const dreams = later.filter((id) => e.storyOf(id).arc === '꿈')
  assert(dreams.length > 5 && dreams.every((id) => e.comesTo({ ...s, flags: {} }, e.storyOf(id))), dreams.join())
})
test('이야기 고르기: 중학교까지 멈추는 자리를 정해진 달의 이야기가 다 가져가지 않는다', () => {
  const open = new Set(e.storyBook().pool.map((r) => r.e.id)),
    got = { open: 0, fixed: 0 }
  for (let n = 0; n < 10; n++) {
    const s = at(37, n)
    for (let turn = 38; turn < 84; turn++) {
      // 지난 두 달이 바빴고 큰돈 드는 일도 없는 집. 따로 더 부르는 이야기 없이 정해진 달의 자리만 본다.
      Object.assign(s, { turn, due: [], affair: null, stops: [2, 2], lastStory: turn })
      s.family.diff = 2
      e.issueMonth(s)
      for (const { id } of s.queue.filter((q) => q.kind === 'story')) {
        const x = e.storyOf(id)
        if (!e.canPass(x) && !x.must && !x.big) got[open.has(id) ? 'open' : 'fixed']++
      }
    }
  }
  assert(got.open >= 3 && got.fixed > got.open, JSON.stringify(got))
})
const fallForks = ['h-rooms', 'h-counsel', 'h-funeral', 'h-post']
// 부부 사이가 바닥인 채로 months 달을 산다. 갈림길에서는 hold 면 첫째 보기(붙잡기), 아니면 셋째 보기(놓아 버리기)를 고른다.
function bottom(home, months, hold) {
  const s = copy(home), from = s.turn, came = {}, ids = ['h-fight', ...fallForks, 'h-separate']
  s.affair = null
  s.affairs = Object.fromEntries(Object.keys(e.affairs).map((id) => [id, 'gone']))
  for (const id of ids) (delete s.seen[id], delete s.count[id])
  for (const flag of ['separate', 'rooms', 'letgo', 'bag']) delete s.flags[flag]
  for (const list of ['queue', 'due']) s[list] = s[list].filter((q) => !ids.includes(q.id))
  const policy = {
    ...e.plainPolicy,
    // 화면에서는 보기 차례가 섞이므로 이야기에 적힌 번호로 고른다.
    pass: false,
    season: () => ({ dir: 'balance', role: 'info' }),
    pick: (s, view) => (fallForks.includes(view.id) ? (hold ? 0 : 2) : view.id === 'h-fight' ? 0 : e.plainPolicy.pick(s, view)),
  }
  for (let guard = 0; guard < 2400 && s.turn < Math.min(from + months, 116); guard++) {
    const item = e.current(s)
    s.부부 = Math.min(s.부부, 20)
    if (!item) e.weekTick(s)
    else {
      if (ids.includes(item.id)) came[item.id] ??= s.turn - from
      e.autoItem(s, item, policy)
    }
  }
  return came
}
test('내리막: 바닥인 채로 두면 크게 싸우고 갈림길이 온다. 붙잡은 집은 안 나가고 놓아 버린 집에만 별거가 온다', () => {
  let left = 0
  for (const { debt } of beforeBig().slice(0, 6)) {
    const held = bottom(debt, 40, true), loose = bottom(debt, 40, false)
    const first = (came) => Math.min(...fallForks.map((id) => came[id] ?? 999))
    assert(held['h-fight'] <= 6, `${debt.name}: 큰 싸움이 ${held['h-fight']}달 만에 왔다`)
    assert(first(held) < 40 && first(held) > held['h-fight'], `${debt.name}: 갈림길이 ${first(held)}달 만에 왔다`)
    assert.equal(held['h-separate'], undefined, `${debt.name}: 붙잡았는데 ${held['h-separate']}달 만에 별거가 왔다`)
    if (loose['h-separate'] != null) (left++, assert(loose['h-separate'] > first(loose), `${debt.name}: 갈림길 없이 별거가 왔다`))
  }
  assert(left >= 2, `놓아 버린 여섯 집 가운데 ${left}집만 나갔다`)
})

// ── 결말 ──
const memory = (n, row) => Array.from({ length: n }, (_, i) => ({ turn: 24 + i, trust: 80, other: 80, stress: 25, bond: 75, drive: 70, diligence: 65, tired: 30, ...row }))
function ready(row, more = {}) {
  const s = graduate()
  s.record = memory(95, row)
  s.history = Array.from({ length: 95 }, (_, i) => ({ turn: 24 + i, driver: -1, withMe: 0, cash: 100, board: Array(7).fill('rest'), hobby: 0 }))
  const r = s.record[0]
  Object.assign(s, { 신뢰: r.trust, 다른신뢰: r.other, 스트레스: r.stress, 부부: r.bond, 열정: r.drive, 성실: r.diligence, 피로: r.tired, 현금: 3000 }, more)
  return s
}
const tieOf = (s, id) => e.epilogue(s, id).tie
test('사이가 나쁘면 붙어도 떨어져도 따뜻한 결말이 아니고, 사이가 좋으면 떨어져도 식탁이 남는다', () => {
  const cold = ready({ trust: 15, other: 20, bond: 45, stress: 40 }),
    warm = ready({ trust: 86, other: 85, bond: 80, stress: 20 })
  const bad = [tieOf(cold, 0), tieOf(cold, -1)],
    good = [tieOf(warm, 0), tieOf(warm, -1)]
  assert(!good.some((t) => bad.includes(t)), `${bad} / ${good}`)
  // 어느 대학에 갔는지는 가족 사이를 바꾸지 않는다.
  for (const s of [cold, warm]) assert.equal(new Set([0, 3, 16, 21, 35].map((id) => tieOf(s, id))).size, 1)
})
test('마지막 한 달만 잘하거나 망쳐서는 결말이 바뀌지 않는다', () => {
  const warm = ready({ trust: 88, other: 88, bond: 84, stress: 18 }),
    cold = ready({ trust: 12, other: 15, bond: 40, stress: 60 })
  const was = [tieOf(warm, 0), tieOf(cold, 0)]
  Object.assign(warm, { 신뢰: 45, 다른신뢰: 45 })
  Object.assign(cold, { 신뢰: 60, 다른신뢰: 60 })
  assert.notEqual(tieOf(warm, 0), was[1])
  assert.equal(tieOf(cold, 0), was[1])
})
test('등록: 붙은 곳에 등록하고 192학점을 채워야 하며, 등록금은 한 번만 낸다', () => {
  const s = ready({})
  assert(!e.enroll(s, 3), '붙지 않은 곳')
  s.offers = [3]
  assert(!e.enroll(s, 3), '등록하지 않은 곳')
  s.registered = 3
  s.credits = 191
  assert(!e.enroll(s, 3), '학점이 모자란다')
  s.credits = 192
  s.현금 = 10
  assert(e.enroll(s, 3))
  assert.equal(s.end.loan, s.end.cost.total - 10)
  assert.equal(s.현금, 0)
  assert(!e.enroll(s, 3), '두 번')
  const free = ready({})
  assert(e.enroll(free, -1))
  same([free.현금, free.end.cost], [3000, null])
})
test('전문대: 원서 여섯 장과 따로 세 학과를 권하고, 등록금과 결말 글이 그 학교를 따른다', () => {
  for (let area = 0; area < e.towns.length; area++) {
    const s = ready({}, { area })
    const list = e.juniorPlaces(s)
    assert.equal(new Set(list.map((c) => c.key)).size, 3, `동네 ${area}`)
    same(e.juniorPlaces(s), list, '다시 열어도 같은 세 곳')
    assert(list.some((c) => c.field === e.mainTrack(s)), '아이가 관심 있는 쪽이 하나는 있다')
    for (const c of list) {
      assert([2, 3, 4].includes(c.years) && c.fee > 200 && c.fee < 500, JSON.stringify(c))
      assert(e.offerCosts(s, c).local, '집에서 다닌다')
      const z = copy(s)
      z.junior = c
      assert(e.enroll(z, -1))
      assert(z.end.title.includes(c.title) && z.end.cost.fee === c.fee, z.end.title)
      assert.equal(z.현금, Math.max(0, s.현금 - z.end.cost.need))
    }
  }
})
test('상장은 살아온 대로 세 장이고, 다시 열어도 같은 상장이다', () => {
  const s = ready({})
  s.costs.학비 = 0
  s.style = { 웃기: 40, 밀기: 1 }
  const plain = e.awardsOf(s)
  assert.equal(new Set(plain.map((a) => a.id)).size, 3)
  assert(plain.some((a) => a.id === 'laugh'), '가장 자주 고른 방식')
  assert(!plain.some((a) => ['tuition', 'minus', 'night'].includes(a.id)), '하지 않은 일로는 받지 않는다')
  same(e.awardsOf(copy(s)), plain)
  s.style = { 돈: 40 }
  s.costs.학비 = 30000
  for (const r of s.history) Object.assign(r, { cash: -10, role: 'work' })
  const spent = e.awardsOf(s).map((a) => a.id)
  assert(spent.includes('card') && spent.some((id) => ['tuition', 'minus', 'night'].includes(id)), spent.join())
})
test('결말 글에는 이름표나 빈 값이 남지 않는다', () => {
  for (let seed = 0; seed < 30; seed++) {
    const s = ready({ trust: 20 + seed * 2.5, other: 85 - seed * 2, bond: 40 + seed * 1.5, stress: 75 - seed * 2 }, { seed, name: ['서윤', '지우', 'Jay'][seed % 3] })
    for (const id of [-1, seed]) {
      const text = JSON.stringify(e.epilogue(s, id))
      const bad = /\{[가-힣]+\}|이\/가|은\/는|을\/를|으로\/로|undefined|NaN/.exec(text)
      assert(!bad, `${seed}/${id}: …${text.slice(Math.max(0, bad?.index - 40), bad?.index + 30)}…`)
    }
  }
})

test('우리 집 약속: 고르면 냉장고에 붙고, 다달이 값을 하다가 기한이 되면 한 줄을 남기고 떨어진다', () => {
  const s = e.fastForward(e.startFamily({ name: '솔' }, 11), 40)
  s.rules = []
  for (const row of e.homeRules) {
    const from = e.storyOf(row.id)
    assert(from?.pick[row.pick], `${row.id} ${row.pick}번 보기가 없다`)
    const paid = e.readEffects(row.keep)
    assert(paid.length && paid.every(([k, n]) => k && n), row.id + ' ' + row.keep)
    assert(row.months >= 2 && row.months <= 12 && row.rule.length <= 24, row.id)
    for (const text of [row.rule, row.line, row.fade])
      assert(!/[{}]|[가-힣]\/[가-힣]|undefined/.test(e.tell(s, text)), row.id + ' ' + e.tell(s, text))
  }
  const [first, second, third, fourth] = e.homeRules
  for (const r of [first, second, third, fourth]) e.addRule(s, r.id, r.pick)
  same(s.rules.map((r) => r.id), [second.id, third.id, fourth.id], '셋까지만 붙고 오래된 것이 떨어진다')
  s.rules = []
  e.addRule(s, first.id, first.pick)
  for (let m = 0; m < first.months; m++) {
    assert.equal(e.rulesOf(s)[0].left, first.months - m)
    e.tickRules(s)
    s.turn++
  }
  same([s.rules.length, s.ruleEnd.id], [0, first.id])
  // 큰일을 겪은 다음 몇 주에는 이런 줄이 물러난다. 그 주들이 지난 뒤에 나온다.
  s.hush = 2
  assert.equal(e.ruleLine(s), null)
  s.hush = 0
  assert.equal(e.ruleLine(s).text, e.tell(s, first.fade))
  assert.equal(s.ruleEnd, null)
})

// ── 저장 ──
test('짝에게 맡긴 일: 글이 따로 있는 작은 일만 맡기고, 그날의 수치는 짝의 것이 움직인다', () => {
  for (const [id, row] of Object.entries(e.handedBook)) {
    const x = e.storyOf(id),
      ways = [row.pick != null && row, row.kid].filter(Boolean)
    assert(x && row.what && (row.me || ways.length), id)
    assert(!x.big && !x.crisis, id + ' 큰일은 맡기지 않는다')
    // 짝이 한 일과 아이가 한 일은 고른 보기도, 어떻게 됐는지 적은 글도 있어야 한다.
    for (const way of ways) {
      const p = x.pick[way.pick]
      assert(p && way.did, id + ' 보기가 없다')
      for (const k of ['risk', 'board', 'mini', 'goal']) assert(p[k] == null, `${id} ${k} 가 붙은 보기는 맡기지 않는다`)
    }
  }
  const id = 'a-snack-tab',
    s = at(30, 9),
    item = { kind: 'story', id, week: 0 }
  s.queue = [item]
  assert(e.canHand(s, item))
  assert(!e.canHand({ ...s, turn: 24 }, item), '첫 달에는 직접 고른다')
  assert(!e.canHand(s, { ...item, from: { turn: 26 } }), '내가 고른 일의 뒷이야기는 내 몫이다')
  const before = copy(s),
    r = e.choose(s, item, e.handedBook[id].pick, true)
  assert.equal(r.who, 'partner')
  for (const k of ['체력', '신뢰', '예민']) assert.equal(s[k], before[k], '내 ' + k)
  assert(!/골랐다:/.test(JSON.stringify(s.log)), '일지에 고른 사람 머리말이 남지 않는다')
})
test('저절로 지나가는 작은 일: 무거운 일과 처음 두 달은 내가 고르고, 지나간 일도 수치는 그대로 움직인다', () => {
  const s = at(30, 9),
    light = { kind: 'story', id: 'a-motto', week: 0 }
  s.queue = [light]
  const before = copy(s),
    way = e.passOf(s, light)
  assert(way && way.what)
  assert.deepEqual(copy(s), before, '물어보기만 해서는 아무것도 바뀌지 않는다')
  assert.equal(e.passOf({ ...s, turn: 25 }, light), null, '처음 두 달은 직접 고른다')
  // 내가 고른 일의 뒷이야기는 가벼운 것만 지나간다.
  assert(e.passOf(s, { ...light, from: { turn: 28 } }), '가벼운 뒷이야기는 지나간다')
  for (const id of ['d-checkup', 'a-confess', 'd-winter-camp', 'b-borrow-after'])
    assert(e.tailMine(e.storyOf(id)) && !e.passOf(s, { kind: 'story', id, week: 0, from: { turn: 28 } }), id + ' 은(는) 내가 본다')
  for (const x of e.storyBook().all.values())
    if (!e.tailMine(x)) assert(e.isLight(x) && x.pick.every((p) => e.pickSize(p) <= 23), x.id + ' 무거운 뒷이야기가 지나간다')
  assert.equal(e.passOf(s, { ...light, affair: 'a-left' }), null, '큰일의 장면은 직접 고른다')
  assert.equal(e.passOf(s, { ...light, mine: true }), null, '내가 정하기를 누른 일은 도로 지나가지 않는다')
  for (const x of e.storyBook().all.values())
    if (x.big || x.crisis || x.pick?.some((p) => p.next || p.flag || p.board || p.mini || p.goal))
      assert(!e.isLight(x), x.id + ' 무거운 일이 작은 일로 지나간다')
  // 아이가 알아서 한 일이면 내 몸과 마음은 그대로고, 내 말버릇으로도 세지 않는다.
  const kid = e.handedBook['a-motto'].kid,
    r = e.choose(s, light, kid.pick, 'child')
  assert.equal(r.who, 'child')
  for (const k of ['체력', '예민', '배우자']) assert.equal(s[k], before[k], '내 ' + k)
  assert(s.열정 > before.열정)
  assert.deepEqual(copy(s.style), before.style)
  assert.equal(s.queue.length, 0)
})
test('빚이 한도를 한참 넘기면 집주인이 전화하고, 월세가 더 싼 동네로 옮길 수 있다', () => {
  const s = at(48, 9, { diff: 2, area: 1 })
  s.현금 = -1200
  assert(e.sunk(s))
  assert(!e.sunk({ ...s, 현금: -900 }), '한도의 1.5배까지는 기다려 준다')
  assert(!e.sunk({ ...s, turn: 110 }), '고3에는 이사를 못 간다')
  assert(!e.relocation(s, 0, true).eligible, '평소에는 빚이 깊은 집에 빌려주지 않는다')
  s.flags.evict = s.turn
  const open = e.towns.map((_, i) => e.relocation(s, i, true))
  assert(open.some((q) => q.eligible))
  open.forEach((q, i) => q.eligible && assert(e.towns[i][2] < e.towns[1][2], '더 비싼 동네로는 못 간다'))
  e.relocate(s, 0, true)
  assert.equal(s.area, 0)
  assert(s.현금 >= 0)
})
test('대학 통장: 다달이 들어가고, 모자란 달은 거르고, 졸업하면 첫 등록금을 낸다', () => {
  const s = at(37, 9)
  s.fund = null
  s.대학통장 = 0
  s.현금 = 1000
  e.openFund(s, 10)
  const plain = e.monthMoney(s, true)
  assert(plain.rows.some(([k, v]) => k === '대학 통장에 넣기' && v === -10))
  e.closeMonth(s)
  assert.equal(s.대학통장, 10)
  s.현금 = -900
  s.turn++
  e.closeMonth(s)
  same([s.대학통장, s.fund.missed], [10, 1], '살림 통장이 마이너스인 달은 못 넣는다')
  e.fundMoved(s, e.applyEffects(s, '대학통장-400'), '급한 일')
  assert.equal(s.대학통장, 0, '든 것보다 더 꺼낼 수는 없다')
  // 붙은 학교에 낼 돈은 대학 통장, 살림 통장, 대출 차례로 나간다.
  s.turn = 119
  const cost = e.offerCosts(s, e.colleges[0]),
    need = cost.need
  s.대학통장 = 100
  e.fundBook(s, 100, '모은 돈', 'back')
  s.현금 = 50
  const paid = e.settleTuition(s, cost)
  same([paid.from, paid.cash, paid.loan], [100, 50, need - 150])
  same([s.대학통장, s.현금], [0, 0])
  assert(e.fundWaits(s), '결말 앞에서 통장을 정리하러 간다')
  const rows = e.fundRows(s)
  assert.equal(rows.at(-1).have, 0, '통장에 찍힌 마지막 줄이 남은 돈과 같다')
})
// ── 시험날 ──
// 시험 전날 밤과 점수 나온 날. 점수는 한 번만 매기고, 약속은 한 번만 갚는다.
test('시험날: 학년의 첫 시험과 약속이 걸린 시험은 멈추고, 시험이 없는 달과 재수하는 해에는 안 멈춘다', () => {
  const s = e.makeFamily({}, 3),
    list = []
  for (s.turn = e.START; s.turn < 132; s.turn++) if (e.examPlanned(s)) list.push(s.turn)
  same(list, [55, 61, 73, 85, 97, 109])
  s.turn = 64
  s.bet = { sub: 1, goal: 70, turn: 64, name: e.examName(s) }
  assert(e.examPlanned(s), '약속이 걸린 시험')
  s.turn = 63
  s.bet.turn = 63
  assert(!e.examPlanned(s), '시험이 없는 달에는 약속이 있어도 안 멈춘다')
})
test('시험날: 전날 밤에 고른 몫은 그 시험에 한 번만 들어간다', () => {
  for (const pick of ['study', 'sleep', 'fruit']) {
    const s = at(85, 5),
      plain = copy(s)
    s.queue = [{ kind: 'eve', week: 0 }]
    for (let i = 0; i < 3; i++) e.autoExamDay(s, s.queue[0], { exam: () => pick })
    assert.equal(s.eve.pick, pick)
    const [now, was] = [s, plain].map((z) => e.sitExam(z, e.examName(z)).rows.map((r) => r.score))
    const up = now.map((n, k) => n - was[k])
    if (pick === 'study') assert(up[s.eve.sub] >= 0 && up[s.eve.sub] <= 5, '같이 본 과목 ' + up)
    if (pick === 'sleep') assert(up.every((n) => n >= -1 && n <= 7), '푹 잔 날 ' + up)
    const score = JSON.stringify(s.marksLog)
    e.sitExam(s, e.examName(s))
    assert.equal(JSON.stringify(s.marksLog), score, '다시 매겨도 그대로다')
  }
})
test('시험날: 점수 나온 날은 다시 열려도 한 번만 셈하고, 약속은 한 줄로 갚는다', () => {
  for (const [goal, won] of [[5, true], [100, false]]) {
    const s = at(85, 9)
    s.week = e.examWeek(s)
    s.queue = []
    s.bet = { sub: 1, goal, turn: 85, name: e.examName(s) }
    e.weekTick(s)
    const item = s.queue.find((q) => q.kind === 'marks')
    assert(item, '약속이 걸린 시험은 점수 나온 날 멈춘다')
    e.autoExamDay(s, item, { exam: (z, when, keys) => keys[1] })
    const once = JSON.stringify(s)
    e.autoExamDay(s, JSON.parse(JSON.stringify(item)), { exam: (z, when, keys) => keys[0] })
    assert.equal(JSON.stringify(s), once, '다시 불러도 그대로다')
    same(s.betLog.filter((r) => r.turn === 85).map((r) => r.won), [won])
    assert(!s.bet, '갚은 약속은 뗀다')
    assert.equal(s.flags.childPicks, won ? 87 : undefined, '이기면 다음 계절 한 칸은 아이가 정한다')
  }
})
test('시험날: 봐주기는 두 번까지 싸고, 그다음부터 꾸준함이 깎인다', () => {
  const s = at(85, 9),
    lost = []
  for (let i = 0; i < 4; i++) {
    const rows = e.skills.slice(0, 5).map((sub) => ({ sub, score: 50, diff: 0, avg: 60 })),
      slip = { name: '시험', turn: 85 + i, rows, mean: 50, avg: 60, diff: 0, bet: { sub: 1, goal: 60 } },
      was = s.성실
    e.autoExamDay(s, { kind: 'marks', slip }, { exam: () => 'forgive' })
    lost.push(e.round(s.성실 - was))
  }
  same(lost, [0, 0, -4, -4])
})
test('시험날: 한 과목이 껑충 뛴 시험도 멈춘다. 평균이 떨어졌으면 안 멈춘다', () => {
  const s = at(88, 5),
    rows = e.skills.slice(0, 5).map((sub, k) => ({ sub, score: 70, diff: k ? 1 : 13, avg: 60 }))
  s.marksLog = [{ turn: 85, name: e.examName({ turn: 85 }), rows, stop: true }]
  const slip = { turn: 88, name: e.examName(s), rows, mean: 70, avg: 60, diff: 3.4 }
  assert(e.examStops(s, slip), '바로 앞에서 멈췄어도 13점 오른 날은 멈춘다')
  assert(!e.examStops(s, { ...slip, diff: -2 }), '평균이 떨어졌으면 자랑할 날이 아니다')
})
test('시험날: 한 판에 멈추는 시험은 여섯 번이 넘고 열다섯 번을 넘지 않는다', () => {
  for (const seed of [11, 14, 17]) {
    const s = e.startFamily({}, seed)
    e.fastForward(s, 119)
    const stops = s.marksLog.filter((r) => r.stop).length
    assert(stops >= 6 && stops <= 15, `${stops}번`)
  }
})
test('저장했다가 다시 열어도 앞날이 같다', () => {
  for (const turn of [24, 47, 83, 113, 118]) {
    const s = e.fastForward(e.startFamily({ name: '솔' }, 77), turn),
      back = JSON.parse(JSON.stringify(s))
    for (const x of [s, back]) e.fastForward(x, Math.min(119, turn + 7))
    same(back, JSON.parse(JSON.stringify(s)), e.stamp({ turn }))
  }
})
// ── 자동 플레이의 마음(mind.js) ──
const autoKeys = e.autoWays.map((w) => w.key)
// 화면 없이 결말까지 간다. 고를 때마다 see 가 본다.
function autoLife(way, seed, options = {}, see = () => {}) {
  const s = e.startFamily(options, seed),
    policy = e.autoPolicy(way)
  for (let guard = 0; !s.end; guard++) {
    assert(guard < 6000, way + ' 부모가 ' + e.stamp(s) + '에 멈췄다: ' + e.current(s)?.kind)
    const item = e.current(s)
    if (!item) {
      e.weekTick(s)
      continue
    }
    see(s, item)
    e.autoItem(s, item, policy)
  }
  return s
}
const goodWhy = (why, at) => {
  assert(why && [...why].length <= 24, at + ' 까닭: ' + why)
  assert(!/[{}]|undefined|NaN|\/(가|이|를|을|는|은)/.test(why), at + ' 까닭: ' + why)
}
test('자동: 여섯 부모가 저마다 결말까지 가고, 막힌 보기를 고르지 않는다', () => {
  assert.equal(autoKeys.length, 6)
  let mixed = 0
  autoKeys.forEach((way, i) => {
    let stories = 0
    const whys = new Set()
    const s = autoLife(way, 300 + i, { diff: i % 3, girl: i % 2, mom: (i >> 1) % 2 }, (s, item) => {
      if (item.kind === 'story') {
        const v = e.openStory(s, item)
        if (!v) return
        const { i: n, why } = e.autoPick(s, v, way),
          p = v.picks.find((r) => r.i === n)
        assert(p && !p.why, way + ' ' + item.id + ' ' + n)
        goodWhy(why, way + ' ' + item.id)
        whys.add(why)
        stories++
      } else if (item.kind === 'season') {
        const { dir, role, why } = e.autoSeason(s, way)
        assert('study balance like easy save'.includes(dir) && 'near us info work'.includes(role), way + ' ' + dir + ' ' + role)
        goodWhy(why, way + ' 계절')
      } else if (item.kind === 'apply' && e.year(s) === 9) {
        const { ids } = e.autoOther(s, item, way)
        if (new Set(ids.map((id) => e.fitAt(s, e.colleges[id]).level)).size >= 3) mixed++
      }
    })
    assert(stories > 80 && whys.size > 35, `${way} 이야기 ${stories} 까닭 ${whys.size}`)
    assert(s.end.title && s.end.headline)
  })
  // 안정을 한 장도 안 까는 집이 셋에 하나쯤 있다(mind.js 의 dare). 여섯 집만 보므로 하나만 있어도 된 것으로 친다.
  assert(mixed >= 1, '안정과 적정과 소신을 섞은 집 ' + mixed)
})
test('자동: 화면에 나오는 일마다 답이 있고, 모르는 일에는 빈 답을 준다', () => {
  const kinds = 'holiday stageform stageday photo grad uniform move school course recommend apply regular shortlist decisions wait winterStage additional end retake eve notice exam talk route rush interview audition'
  const s = graduate()
  s.board = e.planBoard(s, 'balance')
  s.picks = [0, 1]
  for (const way of [...autoKeys, null])
    for (const kind of kinds.split(' ')) {
      const before = JSON.stringify(s),
        d = e.autoOther(s, { kind, week: 0 }, way)
      if (!['stageform', 'stageday', 'photo', 'move', 'wait'].includes(kind)) goodWhy(d.why, `${way} ${kind}`)
      if (d.result) assert(d.result.title && d.result.body && !/[{}]|undefined/.test(d.result.title + d.result.body), kind)
      assert.equal(JSON.stringify(s), before, kind + '은 묻기만 했는데 집이 바뀌었다')
    }
  for (const kind of ['receipt', 'summer', 'yearend', 'placement', 'term', 'mock', 'deadline', '처음 보는 일']) same(e.autoOther(s, { kind }, 'study'), {})
})
test('자동: 지치거나 통장이 비거나 부부 사이가 나쁘면 어느 부모든 그것부터 챙긴다', () => {
  const calm = { 피로: 25, 스트레스: 20, 신뢰: 72, 부부: 70, 체력: 70, 현금: 2500 }
  const home = e.fastForward(e.startFamily({}, 21), 66)
  const cases = [
    // 어느 방향이든, 고른 대로 세 달을 살면 아이의 피로가 눈에 띄게 풀려야 한다.
    [{ 피로: 84, 스트레스: 78, 체력: 34 }, (d, s) => d.dir !== 'study' && e.seasonDirs(s).find((r) => r.key === (d.once ? 'once' : d.dir)).after.피로 <= 60, '지친 아이'],
    [{ 현금: -420 }, (d) => d.dir === 'save' || d.role === 'work', '빈 통장'],
    [{ 부부: 26 }, (d) => d.role === 'us', '서먹한 부부'],
  ]
  for (const way of autoKeys)
    for (const [bad, ok, name] of cases) {
      const s = Object.assign(copy(home), calm, bad)
      const d = e.autoSeason(s, way)
      assert(ok(d, s), `${name}: ${way} ${JSON.stringify(d)}`)
      goodWhy(d.why, name)
    }
})
test('자동: 같은 집은 늘 같은 것을 고르고, 그때그때 부모는 마음이 바뀐다', () => {
  const read = () => {
    const s = e.startFamily({}, 41),
      policy = e.autoPolicy('heart')
    e.fastForward(s, 70, policy)
    return [...s.history.filter((h, i, all) => !i || h.dir !== all[i - 1].dir).map((h) => h.dir), s.현금, s.신뢰, s.seen]
  }
  const one = read()
  same(one, read())
  assert(new Set(one.slice(0, -3)).size >= 4, one.slice(0, -3).join())
})
test('자동: 화면 없이 돌려도 화면에서처럼 다니던 저녁을 이어 간다', () => {
  const s = e.startFamily({ diff: 1 }, 77),
    policy = e.autoPolicy('study')
  let same = 0
  while (s.turn < 100) {
    const item = e.current(s)
    if (item?.kind === 'season' && s.since) {
      const was = [...s.board],
        d = policy.season(copy(s))
      if (d.dir === s.dir && !d.once) {
        same++
        was.forEach((k, i) => assert(k === 'rest' || [k, 'rest'].includes(d.board[i]), e.stamp(s) + ' ' + k + ' → ' + d.board[i]))
      }
    }
    if (item) e.autoItem(s, item, policy)
    else e.weekTick(s)
  }
  assert(same > 3, '같은 방향을 이어 간 계절 ' + same)
})
test('자동: 소문은 정한 만큼만 맞힌다', () => {
  const right = new Set()
  for (let seed = 1; seed < 13; seed++) {
    const s = e.startFamily({}, seed * 7),
      rumor = e.autoOther(s, { kind: 'notice', week: 0 }, 'balance')
    assert.equal(new Set(rumor.known).size, rumor.grade)
    assert(rumor.known.every((n) => [0, 1, 2].includes(n)))
    right.add(rumor.grade)
  }
  assert(right.size > 1, '늘 같은 개수를 맞힌다')
})
test('자동: 원서는 낼 수 있는 곳에만 낸다', () => {
  for (const seed of [3, 12, 30, 44])
    for (const way of autoKeys) {
      const s = graduate(seed)
      s.turn = 114
      const { ids } = e.autoOther(s, { kind: 'apply', week: 0 }, way)
      assert(ids.length >= 2 && ids.length <= 6 && new Set(ids).size === ids.length, ids.join())
      ids.forEach((id, i) => assert(!e.canApply(s, id, ids.slice(0, i)), way + ' ' + e.colleges[id].title))
      s.turn = 118
      const last = e.autoOther(s, { kind: 'regular', week: 0 }, way).ids
      assert(e.validRegular(s, last), way + ' 정시 ' + last.join())
    }
})
test('자동: 셈으로 끝낸 놀이도 말없이 사라지지 않는다. 결과 한 장이 바로 다음에 나온다', () => {
  for (const kind of 'exam interview audition rush talk route notice'.split(' ')) {
    const s = graduate(),
      item = { kind, week: 0 }
    s.week = 0
    s.sat = kind === 'exam' ? null : s.sat
    s.queue = [item, { kind: 'summer', week: 0 }]
    // 저절로 지나가기를 꺼 둔 집이다. 켜 두면 알림은 흐르는 화면에서 바로 읽힌다.
    assert(e.autoPolicy('balance', { lent: null, pass: false }).item(s, item), kind)
    const [slip, next] = s.queue
    assert.equal(slip.kind, 'receipt', kind)
    assert(slip.title && slip.body && slip.scene, kind)
    assert.equal(next.kind, 'summer', kind)
    if (kind === 'exam') assert(s.sat, '수능 점수')
  }
})
test('자동: 다 떨어진 집도 정시와 추가 모집을 지나 결말까지 간다', () => {
  for (const [i, way] of ['study', 'like', 'save'].entries()) {
    const s = e.fastForward(e.startFamily({ diff: i % 3 }, 500 + i), 116, e.autoPolicy(way)),
      seen = new Set()
    for (let guard = 0; !s.end; guard++) {
      assert(guard < 900, way + ' ' + e.current(s)?.kind)
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      seen.add(item.kind)
      // 발표를 열기 전에 붙은 곳을 모두 지운다. 지독하게 운이 없는 집이다.
      if (item.kind === 'decisions' && !item.calculated && e.year(s) === 9) {
        e.captureOffers(s, !!item.regular)
        Object.assign(s, { offers: [], pending: [], outcomes: s.outcomes.map((r) => ({ ...r, win: false, wait: false, result: '불합격' })) })
        item.calculated = true
      }
      e.autoItem(s, item, e.autoPolicy(way))
    }
    assert(seen.has('regular') && s.end.title, way + ' ' + [...seen].join())
  }
})
test('소리: 악보의 마디가 딱 맞고, 가락이 화음과 부딪히지 않고, 같은 편곡이 금방 되돌아오지 않는다', () => {
  const sound = score()
  for (const name of Object.keys(sound.inner.songs)) {
    assert.deepEqual(miscounted(sound, name), [])
    const r = readScore(sound, name)
    assert(r.tour >= line.tour && r.bars >= line.bars, `${name} ${r.tour.toFixed(0)}초 ${r.bars}마디`)
    assert(r.rub <= line.rub && r.off <= line.off, `${name} ${r.rub.toFixed(1)}% ${r.off.toFixed(1)}%`)
  }
})
test('소리: 없는 소리나 없는 곡을 부르지 않는다', () => {
  const { sfx, bgm } = score().names
  for (const file of gameFiles().filter((f) => f !== 'sound.js')) {
    const text = codeOf(file)
    for (const [, name] of text.matchAll(/\b(?:sfx|hear|noise|sound|ring)\('(\w+)'\)/g)) assert(sfx.includes(name), `${file} ${name}`)
    for (const [, name] of text.matchAll(/\b(?:bgm|music|tune|song)\('(\w+)'\)/g)) assert(bgm.includes(name), `${file} ${name}`)
  }
})
test('소리: 시험, 큰일, 별거 때 그 곡이 나오고 고등학교는 계절 곡이 다르다', () => {
  const text = codeOf('flow.js'),
    tune = runInThisContext('(' + /const seasonTune = (\(z\) => \{[\s\S]*?\n\})/.exec(text)[1] + ')'),
    at = (when, more = {}) => {
      const s = e.fastForward(e.startFamily({}, 9), e.turnOf(when))
      Object.assign(s, { affair: null, scar: null, sat: null, ...more })
      delete s.flags.separate
      return s
    }
  assert.equal(tune(at('초5-4')), 'spring')
  assert.equal(tune(at('중2-4')), 'spring')
  assert.equal(tune(at('고1-5')), 'spring2')
  assert.equal(tune(at('고1-4')), 'exam')
  assert.equal(tune(at('고3-11')), 'exam')
  assert.equal(tune(at('고2-9', { affair: { id: Object.keys(e.affairs)[0], heat: 70, weeks: 1 } })), 'night')
  const far = at('초6-5')
  far.flags.separate = far.turn + 6
  assert(e.on(far, 'separate'))
  assert.equal(tune(far), 'apart')
})
test('성향: 아이마다 다르고, 단서와 고른 일이 쌓여야 드러나고, 드러난 말이 타고난 것과 맞다', () => {
  const homes = Array.from({ length: 24 }, (_, i) => e.startFamily({}, 700 + i)),
    kind = (s) => e.natures.map((n) => +n.is(s)).join('')
  assert(new Set(homes.map(kind)).size >= 18, '아이들 성향이 너무 비슷하다')
  for (const n of e.natures.filter((n) => n.key !== 'love')) {
    const yes = homes.filter((s) => n.is(s)).length
    assert(yes > 3 && yes < 21, n.key + ' 이/가 한쪽으로 쏠렸다: ' + yes)
  }
  // 모든 방식과 좋아하고 싫어하는 쪽, 네 시기에 단서가 있다.
  for (const mark of Object.keys(e.tastes))
    for (const like of [1, -1])
      for (const st of [0, 1, 2, 3])
        assert(
          e.clueBook.some((r) => r.mark === mark && r.like === like && r.st.includes(st)),
          `${mark} ${like} ${st} 단서가 없다`,
        )
  const s = homes[0],
    n = e.natures.find((n) => n.key === 'drive')
  s.known = {}
  s.clues = {}
  assert.equal(e.seeNature(s), null)
  const one = e.learn(s, n.marks[0])
  assert(one && !one.nature, '한 번 골라 본 것만으로 드러났다')
  const had = s.신뢰
  s.clues[n.marks[1]] = { n: 1, turn: s.turn, say: '' }
  const two = e.learn(s, n.marks[1])
  assert.equal(two.nature.key, 'drive')
  assert.equal(two.nature.name, e.natureWords.drive[+n.is(s)].name)
  assert(s.신뢰 > had && e.natureCount(s) === 1)
  assert.equal(e.learn(s, n.marks[1]), null, '아는 것을 또 배웠다')
})
test('오래된 아이폰에 채워 주는 기능(older.js)이 원래 기능과 같은 답을 낸다', () => {
  const room = createContext({}),
    lost = 'at findLast findLastIndex toSorted toReversed'.split(' ')
  runInContext(
    `${JSON.stringify(lost)}.forEach((n) => delete Array.prototype[n]); delete String.prototype.at; delete Object.hasOwn`,
    room,
  )
  assert.equal(runInContext('[].at || Object.hasOwn || globalThis.structuredClone', room), undefined)
  runInContext(codeOf('older.js'), room)
  const home = '({ a: [3, 1, null, 2], b: { c: undefined, d: [{ e: 1 }] }, f: new Map([[1, new Set([2])]]) })'
  for (const work of [
    '(h) => [h.a.at(-1), h.a.at(0), h.a.at(9), "가나".at(-1)]',
    '(h) => [h.a.findLast((v) => v > 1), h.a.findLastIndex((v) => v > 1), h.a.findLast((v) => v > 9), h.a.findLastIndex((v) => v > 9)]',
    '(h) => [h.a.toSorted((a, b) => a - b), h.a.toReversed(), h.a, Object.hasOwn(h, "a"), Object.hasOwn(h, "toString")]',
    '(h) => { const z = structuredClone(h); z.a.push(9); z.b.d[0].e = 5; return [h.a, h.b.d, "c" in z.b, z.b.c === undefined, z.f.get(1).has(2)] }',
    '() => { const keys = []; for (const k in [7]) keys.push(k); return keys }',
  ])
    same(runInContext(`(${work})(${home})`, room), runInThisContext(`(${work})(${home})`), work)
})
test('횟수: 친구 사이의 흔한 일은 자주, 심한 따돌림과 괴롭힘은 드물게 온다', () => {
  const homes = Array.from({ length: 400 }, (_, i) => e.startFamily({ girl: i % 2 }, 5000 + i)),
    rare = homes.map((s) => Object.keys(e.affairRare).filter((id) => !e.affairBarred(s, id)))
  assert(rare.every((x) => x.length <= 1), '드문 일이 한 집에 둘 온다')
  const share = rare.filter((x) => x.length).length / homes.length
  assert(share > 0.24 && share < 0.42, '드문 일이 올 수 있는 집: ' + share)
  const planned = homes.slice(0, 80).map((s) => e.planAffairs(s).filter((p) => e.affairFriends.includes(p.id)).length)
  assert(Math.max(...planned) <= 3, '친구 일이 한 판에 네 번 넘게 잡혔다')
  assert(planned.filter(Boolean).length > 56, '친구 일이 없는 집이 너무 많다: ' + planned.filter((n) => !n).length)
})
finish()
