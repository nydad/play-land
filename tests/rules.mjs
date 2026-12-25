// 입시와 살림의 규칙. 값을 손으로 계산할 수 있는 것만 못 박아 둔다. 글귀와 대학 이름에는 기대지 않는다.
//   node tests/rules.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createContext, runInContext, runInThisContext } from 'node:vm'
import { codeOf, gameFiles } from '../build/web.mjs'
import { verdict } from '../tools/one_answer.mjs'
import { line, miscounted, readScore, score } from '../tools/sound_check.mjs'
import { engine as e, familyOf, policyOf, sayMissing } from './engine.mjs'
import { flaws, suite } from './kit.mjs'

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
test('아이가 바란 쪽을 고르면 사이가 가까워지고, 같은 부탁을 두 번 이어서 넘기면 그때 한 번 크게 멀어진다', () => {
  const s = at(27)
  s.wishDir = 'easy'
  delete s.passedWish
  const yes = copy(s),
    no = copy(s)
  assert.equal(e.setSeason(yes, { dir: 'easy', role: 'near' }).heard, true)
  assert(yes.신뢰 > s.신뢰 && yes.열정 > s.열정 && yes.unheard === 0)
  const pass = () => {
    const before = no.신뢰,
      r = e.setSeason(no, { dir: 'balance', role: 'near' })
    assert.equal(r.heard, false)
    return [before - no.신뢰, !!r.twice]
  }
  const [first, second, third] = [pass(), pass(), pass()]
  assert(first[0] === 0 && !first[1], '한 번 넘긴 부탁에 벌써 깎인다 ' + first)
  assert(second[0] >= 5 && second[1], '두 번 넘겼는데 조용하다 ' + second)
  assert(third[0] === 0 && !third[1], '한마디 한 뒤에 또 깎인다 ' + third)
  // 다른 부탁을 넘긴 것은 새로 센다.
  no.wishDir = 'like'
  assert(!pass()[1])
})
test('이번 계절의 고민: 초5 여름부터 고3 가을까지 계절마다 둘이 넘고, 고르는 대로 짜이고, 포기한 것이 돌아온다', () => {
  for (let turn = 27; turn <= 114; turn += 3) assert(e.forks.book.filter((f) => f.at?.includes(turn) && !f.dorm).length >= 2, turn + '에 고민이 모자란다')
  const ids = e.forks.book.map((f) => f.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const f of e.forks.book) {
    assert(f.picks.length >= 2 && new Set(f.picks.map((p) => p[1])).size === f.picks.length, f.id + ' 보기끼리 얻는 것이 같다')
    for (const p of f.picks) assert(e.childDirs[p[3]] && e.meRoles[p[4]] && p[7]?.length > 20, f.id + ' ' + p[0])
  }
  const seen = new Set()
  for (let seed = 1; seed < 9; seed++) {
    const s = e.startFamily({ name: '솔' }, seed)
    s.turn = 63
    const before = JSON.stringify(s),
      fork = e.forks.now(s)
    assert.equal(JSON.stringify(s), before, '보기만 했는데 집이 바뀐다')
    seen.add(fork.id)
    assert.equal(e.forks.plan(s, e.planBoard(s, 'like'), fork.picks[0]).length, 7)
    e.forks.take(s, fork, fork.picks[0])
    assert.equal(e.forks.took(s, fork.id), fork.picks[0].i)
    assert(s.after.some((x) => x.id === 'only-fork-' + fork.id))
    assert(e.forks.now(s)?.id !== fork.id, '한 번 온 고민이 또 온다')
  }
  assert(seen.size > 1, '어느 판이나 같은 고민만 온다')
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
    // 스스로 다른 학교에 붙은 집이면 그 학교로 간다. 이 시험은 자사고만 붙은 집을 본다.
    s.high.sent = {}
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
  s.scoreFreeze = { 0: 118 }
  s.sat = exam(1, 2, 2, 1, 1, 4)
  e.captureOffers(s, false)
  same(s.offers, [0])
  s.수학 = 10
  assert.equal(e.evaluateOffers(s)[0].score, 118)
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
test('접수증은 한 번만 나오고, 없앤 마감 놀이에서 끈 저장은 고른 원서를 다 낸 채로 이어진다', () => {
  for (const turn of [114, 118, 126, 130]) {
    const regular = e.month(at(turn)) === 1,
      key = regular ? 'regular' : 'picks'
    for (const step of ['white', 'awake', 'rush', 'over', 'chicken']) {
      const s = at(turn),
        item = { kind: 'deadline', week: s.week, regular, ids: [0, 1], step, left: 2, at: 3, ticks: [], won: step === 'over' ? false : undefined }
      s[key] = step === 'over' ? [1] : [0, 1]
      if (step === 'over') s.flags.missedMail = { year: e.year(s), regular, id: 0 }
      s.queue = [item, { kind: regular ? 'regular' : 'apply', week: s.week, step: 'send' }]
      const [bank, love] = [s.현금, s.신뢰]
      e.autoItem(s, item, e.autoPolicy('study'))
      assert.equal(s.queue[0]?.kind, regular ? 'regular' : 'apply')
      assert.deepEqual([...s[key]].sort(), [0, 1])
      assert(!s.flags.missedMail && s.현금 === bank && s.신뢰 === love)
    }
    const s = at(turn),
      r = e.issueReceipts(s, regular, [0, 1], 5)
    assert.equal(r.amount, 10)
    assert(!e.issueReceipts(s, regular, [1], 5))
    assert.equal(new Set(r.applications.map((a) => a.code)).size, 2)
  }
})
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
    28: ['holiday'], 31: ['stageday'], 35: ['photo', 'yearend'], 43: ['grad'], 46: ['photo'], 47: ['uniform', 'yearend'], 81: ['school'], 82: ['placement'], 83: ['placement'],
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
// 까닭부터 알아보고, 알고 나면 화면에 뜬 ▼ 를 보고 고르는 부모와, 하필 제일 나쁜 것만 고르는 부모.
// 까닭을 알기 전에는 ▼ 가 안 보이므로(heatShown) 까닭을 알 수 있는 보기와 도와주는 곳에 알리는 보기를 먼저 고른다.
// 꼴이 다른 큰일(engine/forms.js)에서는 화면에 적힌 그 꼴의 말도 같이 본다. 할 일이 되는 보기, 더 서운한 사람을 달래는 보기다.
const formHeat = (f) =>
  !f ? 0 : f.form === 'clock' ? (f.does.length ? -3 + f.d / 10 : f.d / 5) : f.form !== 'side' || f.to == null ? 0 : f.to === 2 ? -1 : (f.sore[1 - f.to] - f.sore[f.to]) * 0.8
const seenHeat = (p) => (p.heatShown ? arrows(p.heat) : p.clue ? -2 : p.safe ? -1 : 0) + formHeat(p.form)
const reads = (s, view) => open(view).sort((a, b) => seenHeat(a) - seenHeat(b) || e.roll(s, view.id + a.i) - e.roll(s, view.id + b.i))[0].i
// 화면의 화살표는 사정을 알기 전의 짐작이다. 제일 나쁜 것은 그 집의 속사정으로 따진다.
// 시간과 다투는 일은 세기가 아니라 할 일을 했는지로 갈리므로, 할 일이 안 되는 보기가 제일 나쁘다.
const really = (s, view, p) => (p.form?.form === 'clock' ? (p.form.does.length ? -40 : p.form.d) : 0) + (e.pickNow(s, e.storyOf(view.id), e.storyOf(view.id).pick[p.i]).heat || 0)
const spoils = (s, view) => open(view).sort((a, b) => really(s, view, b) - really(s, view, a))[0].i
const ours = ({ id, def }) => new Set([def.open, def.good, def.bad, def.away, ...(def.extra || []), ...def.beats.map((b) => b.id)].filter(Boolean))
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
        // 맡기는 일은 고르기 전의 세기에 따라 결과가 갈린다. 화면에 적힌 때와 같은 때에 읽는다.
        now = mine.has(item.id) && e.pickNow(s, e.storyOf(item.id), e.storyOf(item.id).pick[i]),
        r = e.choose(s, item, i)
      if (mine.has(item.id)) on('pick', s, { was, view, r, pick: now, i, story: item.id })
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
            } else assert(!r.affair || r.affair.step, where)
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
      // 이야기가 하나뿐인 작은 일은 그 앞에 이사한다. 마감이 있는 일은 몇 주면 끝나므로 첫 이야기를 겪고 바로 이사한다.
      const early = big.def.form && (big.def.form === 'clock' || big.def.short) ? 0 : Math.min(big.def.form ? n % 2 : n, big.def.beats.length - 1)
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
        if (!moved && s.affair && (s.affair.step > early || (s.affair.count || 0) + (big.def.extra || []).filter((x) => s.seen[x] != null).length >= Math.min(most, early + 1))) {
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
  // 초등과 중학교에서는 큰일의 줄이 네 주에 한 번 나온다.
  assert(lines >= 3, '그동안 흐른 따돌림 줄 ' + lines)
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
test('시험날: 학년의 첫 시험과 고등학교 시험, 약속이 걸린 시험은 멈추고, 시험이 없는 달과 재수하는 해에는 안 멈춘다', () => {
  const s = e.makeFamily({}, 3),
    list = []
  for (s.turn = e.START; s.turn < 132; s.turn++) if (e.examPlanned(s)) list.push(s.turn)
  // 고등학교 시험은 하나하나 목표를 걸고 본다.
  same(list, [55, 61, 73, 85, 88, 91, 93, 97, 100, 103, 105, 109, 112])
  s.turn = 64
  s.bet = { sub: 1, goal: 70, turn: 64, name: e.examName(s) }
  assert(e.examPlanned(s), '약속이 걸린 시험')
  s.turn = 63
  s.bet.turn = 63
  assert(!e.examPlanned(s), '시험이 없는 달에는 약속이 있어도 안 멈춘다')
})
test('시험날: 전날 밤에 고른 몫은 그 시험에 한 번만 들어간다', () => {
  for (const pick of ['study', 'sleep', '3']) {
    const s = at(85, 5),
      plain = copy(s)
    s.queue = [{ kind: 'eve', week: 0 }]
    for (let i = 0; i < 3; i++) e.autoExamDay(s, s.queue[0], { exam: () => pick })
    assert.equal(s.eve.pick, pick === 'sleep' ? pick : 'study')
    if (pick === '3') assert.equal(s.eve.sub, 3, '고른 과목을 본다')
    const [now, was] = [s, plain].map((z) => e.sitExam(z, e.examName(z)).rows.map((r) => r.score))
    const up = now.map((n, k) => n - was[k])
    if (pick !== 'sleep') assert(up[s.eve.sub] >= 0 && up[s.eve.sub] <= 5, '같이 본 과목 ' + up)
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
test('시험 목표: 두 목표는 할 만한 것과 어려운 것이고, 한 번만 셈하고, 아깝게 놓친 목표는 다음 시험에 다시 나온다', () => {
  let nears = 0
  for (let seed = 1; seed <= 12; seed++) {
    const s = e.startFamily({}, seed * 31)
    e.fastForward(s, 88)
    s.week = e.examWeek(s)
    s.queue = []
    s.bet = null
    const offer = e.examAims.offer(s)
    assert(offer?.easy && offer.hard, '둘 다 내놓는다')
    assert(offer.easy.odds > offer.hard.odds && offer.hard.odds >= 0.08 && offer.easy.odds < 0.95, `${offer.easy.odds} ${offer.hard.odds}`)
    e.examAims.set(s, offer, 'hard')
    const goal = s.examGoal
    e.examAims.set(s, offer, 'easy')
    assert.equal(s.examGoal, goal, '한 번 건 목표는 못 바꾼다')
    e.weekTick(s)
    const item = s.queue.find((q) => q.kind === 'marks')
    assert(item, '목표를 건 시험은 점수 나온 날 멈춘다')
    e.autoExamDay(s, item)
    const once = JSON.stringify(s)
    e.autoExamDay(s, copy(item))
    assert.equal(JSON.stringify(s), once)
    const row = s.goalLog.at(-1)
    assert.equal(row.turn, 88)
    if (!row.keep) continue
    nears++
    assert.equal(s.eve.turn, 91)
    assert(s.eve.plus[row.at] >= 2, '다시 푼 과목은 다음 시험에서 더 나온다')
  }
  assert(nears > 0)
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
  const all = Object.values(e.affairRare).reduce((a, b) => a + b, 0)
  assert(Math.abs(share - all) < 0.08 && all < 0.55, '드문 일이 올 수 있는 집: ' + share)
  const planned = homes.slice(0, 80).map((s) => e.planAffairs(s).filter((p) => e.affairFriends.includes(p.id)).length)
  assert(Math.max(...planned) <= 3, '친구 일이 한 판에 네 번 넘게 잡혔다')
  assert(planned.filter(Boolean).length > 56, '친구 일이 없는 집이 너무 많다: ' + planned.filter((n) => !n).length)
})
// 이어짐: 졸업한 집을 다음 회차가 이어받는다
const heirBook = (seed, more = {}, elder = null) => {
  const s = elder ? e.heir.family(elder, { name: '가온', girl: seed % 2 }) : e.startFamily({ girl: seed % 2, mom: 1, diff: seed % 3, name: '지우', ...more }, seed)
  e.fastForward(s, 119)
  s.registered = null
  s.junior = e.juniorPlaces(s)[0]
  e.enroll(s, -1)
  return s.end
}
test('이어짐: 둘째는 첫째의 살림을 이어받고 성향은 넷 넘게 다르며, 그다음 회차에는 그 아이가 부모가 된다', () => {
  for (const seed of [31, 32, 33]) {
    const r = JSON.parse(JSON.stringify(heirBook(seed)))
    assert.equal(e.heir.kindOf(r), 'second')
    const chosen = { name: '가온', girl: 1 },
      s = e.heir.family(r, chosen),
      z = s.elder
    same(e.heir.family(r, chosen), s, '같은 기록을 두 번 이으면 같은 집이어야 한다')
    assert.equal(z.name, r.origin.name)
    assert.equal(s.area, r.origin.area ?? s.area)
    assert.equal(s.현금, z.left.cash)
    assert.equal(s.부부, z.left.bond)
    const old = e.startFamily({ ...r.origin.family }, r.origin.seed)
    assert(Object.keys(old.temper).filter((k) => old.temper[k] !== s.temper[k]).length >= 4, '둘째가 첫째와 너무 닮았다')
    assert(e.heir.check(z), '제대로 만든 앞 회차가 넣은 저장 검사에 걸린다')
    const cost = z.left.cost
    assert.equal(e.heir.upkeep(s), cost)
    s.turn = 90
    assert.equal(e.heir.upkeep(s), 0, '첫째가 졸업했는데 돈을 계속 보낸다')
    const later = heirBook(seed, {}, r)
    assert.equal(e.heir.kindOf(later), 'next')
    const child = e.heir.family(later, { name: '다온', girl: 0 })
    assert.equal(child.elder.name, '가온')
    assert.equal(child.family.mom, later.origin.family.girl, '딸이 자라면 엄마가 되고 아들이 자라면 아빠가 된다')
    assert.equal(e.heir.upkeep(child), 0)
  }
})
test('이어짐: 4.0 때 기록도 이어지고, 1회차 집에는 물려받은 것이 하나도 없다', () => {
  const olds = JSON.parse(readFileSync(new URL('./old-album.json', import.meta.url), 'utf8')).filter((r) => r.origin)
  assert(olds.length)
  for (const r of olds) {
    assert.equal(e.heir.kindOf(r), 'second')
    const s = e.heir.family(r, { name: '가온', girl: 1 })
    assert(e.heir.check(s.elder), r.origin.name)
    e.fastForward(s, 30)
  }
  const plain = e.startFamily({}, 9)
  assert(!plain.elder)
  assert.equal(e.heir.upkeep(plain), 0)
  assert.equal(e.heir.check({ kind: 'second', name: '<b>' }), null)
})
test('다음 세대(stories-y, feed-y): 앞 회차의 아이가 부모가 된 집에만 오고, 방식과 성향이 무엇이든 글이 깨지지 않는다', () => {
  const temper = (k) => Object.fromEntries('social detail reason order sensitive competitive resilient'.split(' ').map((q, i) => [q, !!((k + i) % 2)])),
    elder = { kind: 'next', name: '예린', girl: 1, mom: 1, tie: 'home', far: false, college: '', major: '', hired: false, job: '회사원', area: 2, natures: {}, sib: null },
    styles = [...Object.keys(e.tastes), '']
  for (const [k, style] of styles.entries()) {
    const s = e.startFamily({ girl: k % 2, elder: { ...elder, style, mom: k >> 1 & 1, far: k % 3 === 0, temper: temper(k), sib: k % 2 ? { name: '유찬', girl: 0 } : null } }, 40 + k),
      read = (t) => e.tell(s, typeof t === 'function' ? t(s) : t),
      texts = e.storiesY.flatMap((x) => [x.title, x.text, ...x.pick.flatMap((p) => [p.say, p.then])].map(read))
    for (const t of texts) assert(t && !/[{}]|undefined/.test(t), style + ': ' + t)
    const kinds = e.linesY.filter((l) => l.if(s))
    assert(kinds.length >= 30, style + ' 집에 나올 줄이 ' + kinds.length + '개뿐이다')
    assert(kinds.every((l) => !/grandp/.test(l.who || '') === !!s.elder.mom || !/grand/.test(l.who || '')), '할머니와 할아버지가 바뀌었다')
    assert(e.nextMisses(s, { id: 'c-oldreport' }), '앞 회차와 어긋나는 내 성적표 얘기가 온다')
    assert.equal(e.storiesY.some((x) => x.id === 'y-near' && x.if(s)), !s.elder.far)
  }
  for (const kind of [null, 'second']) {
    const s = e.startFamily(kind ? { elder: { ...elder, kind } } : {}, 9)
    assert(!e.storiesY.some((x) => x.if(s)) && !e.linesY.some((l) => l.if(s)) && !e.nextMisses(s, { id: 'c-oldreport' }), '다른 집에 나온다')
  }
})
const secondHome = { kind: 'second', name: '수아', girl: 1, mom: 1, tie: 'home', far: false, college: '한국대', hired: false, job: '', area: 2, style: '밀기', natures: {}, temper: {} }
test('둘째 이야기(stories-n, feed-n): 첫 회차와 다음 세대의 집에는 한 편도 한 줄도 안 온다', () => {
  assert(e.storiesN.length >= 24 && e.linesN.length >= 80)
  for (const elder of [null, { ...secondHome, kind: 'next' }]) {
    const s = e.startFamily({ elder }, 21)
    // 첫째 때문에 생기는 깃발까지 켜 두고도 조건이 거짓이어야 한다.
    Object.assign(s.flags, { bigArmy: 999, ownAlbum: 999 })
    for (s.turn = 24; s.turn < 120; s.turn++) {
      for (const x of e.storiesN) assert(x.if && !x.if(s), `${elder?.kind || '첫 회차'} ${s.turn} ${x.id}`)
      for (const l of e.linesN) assert(l.if && !l.if(s), `${elder?.kind || '첫 회차'} ${s.turn} ${l.t}`)
    }
  }
  // 조건만 보지 않고 졸업까지 굴려서도 본다. 둘째 집에서는 앨범 이야기로 시작해 여러 편이 온다.
  const mine = new Set(e.storiesN.map((x) => x.id)),
    lines = e.feedLines.map((l, i) => (e.linesN.includes(l) ? i : -1)).filter((i) => i >= 0),
    policy = policyOf('읽는 공부')
  for (const kind of [null, 'next', 'second']) {
    const s = e.startFamily({ ...familyOf(3).options, elder: kind && { ...secondHome, kind } }, 77)
    for (let i = 0; i < 9000 && !s.end; i++) {
      const item = e.current(s)
      if (item?.kind === 'end') break
      item ? e.autoItem(s, item, policy) : e.weekTick(s)
    }
    const came = Object.keys(s.seen).filter((id) => mine.has(id)),
      told = lines.filter((i) => s.feed[i] != null)
    if (kind === 'second') assert(came.includes('n-album') && came.length >= 7 && told.length >= 8, `둘째 집: ${came.length}편 ${told.length}줄`)
    else assert(!came.length && !told.length, `${kind || '첫 회차'}: ${came} ${told}`)
  }
})
test('둘째 이야기(stories-n)와 해마다 오는 여덟 편: 첫째의 칸이 비어도 글이 온전하고, 여덟 편은 첫 회차와 글이 다르다', () => {
  const whole = (s, t) => {
      const out = e.tell(s, typeof t === 'function' ? t(s) : t || '')
      assert(!/[{}]|undefined|null|NaN/.test(out), out)
      return out
    },
    read = (s, x) => [x.title, x.text, ...[x.lines || []].flatMap((l) => (typeof l === 'function' ? l(s) : l)).flat(), ...x.pick.flatMap((p) => [p.say, p.then])].map((t) => whole(s, t)),
    again = 'a-assign a-graduation p-name c-goal e-pray e-eve e-graduation u-open'.split(' ').map(e.storyOf),
    elders = [
      { kind: 'second', name: '수아' },
      secondHome,
      { ...secondHome, girl: 0, far: true, college: '', style: '웃기' },
      { ...secondHome, girl: 0, college: '', hired: true, style: '없는 방식' },
      ...Object.keys(e.tastes).map((style) => ({ ...secondHome, style })),
    ],
    first = e.startFamily({}, 31)
  for (const elder of elders) {
    const s = e.startFamily({ elder }, 31)
    for (const turn of [26, 50, 75, 110]) {
      s.turn = first.turn = turn
      for (const on of [0, 1]) {
        if (on) s.flags.bigArmy = s.flags.ownAlbum = turn + 9
        else delete s.flags.bigArmy, delete s.flags.ownAlbum
        for (const x of e.storiesN) read(s, x)
      }
      delete s.flags.bigArmy
      for (const x of again) assert.notEqual(read(s, x)[1], read(first, x)[1], x.id + ' 글이 첫 회차와 같다')
    }
  }
})
// 문자와 살림 줄: 아이가 보내는 문자는 날짜를 멈추지 않고, 답한 만큼만 움직인다
test('문자: 한 판에 스무 번 넘게 오고, 안 읽어도 멈추지 않고, 답 하나는 수치를 1~3 만 움직인다', () => {
  const ids = e.buzzTalks.map((t) => t.id)
  assert.equal(new Set(ids).size, ids.length, '이름이 같은 문자가 있다')
  for (const t of e.buzzTalks)
    for (const p of t.back)
      for (const fx of [p.fx, p.not?.fx])
        for (const [k, n] of e.readEffects(fx || '')) assert(Math.abs(n) <= (k === '현금' ? 5 : 3), t.id + ': ' + fx)
  for (const seed of [71, 72]) {
    const s = e.startFamily({ girl: seed % 2 }, seed)
    e.fastForward(s, 119)
    assert(s.buzz.length >= 20 && s.buzz.length <= 42, '한 판에 온 문자: ' + s.buzz.length)
    assert.equal(new Set(s.buzz.map((r) => r.id)).size, s.buzz.length, '같은 문자가 두 번 왔다')
    assert(!s.queue.some((q) => /buzz/.test(q.kind)), '문자가 날짜를 멈추는 줄에 섰다')
    assert(s.buzz.every((r) => r.said.every(([, text]) => text && !/[{}]|undefined/.test(text))), '이름이 안 풀린 문자가 있다')
  }
})
test('흐르는 줄: 한 판에 같은 글이 두 번 나오지 않고, 똑같은 설명은 반년 안에 다시 안 붙는다', () => {
  const s = e.startFamily({ name: '지호', girl: 0, mom: 1 }, 8),
    seen = new Set(),
    whys = new Map()
  for (let n = 0; s.turn < 84 && n < 4000; n++) {
    const item = e.current(s)
    if (item) {
      e.autoItem(s, item)
      continue
    }
    for (const { act, text, why } of e.weekTick(s).lines) {
      if (act !== 'ask') assert(!seen.has(text), '두 번 나온 글: ' + text)
      seen.add(text)
      if (why) assert(!(s.turn - whys.get(why) < 5), '바로 또 붙은 설명: ' + why)
      whys.set(why, s.turn)
    }
  }
  assert(seen.size > 60)
})
test('문자: 답을 안 하면 한 번 재촉하고 끝나며, 늦게라도 답하면 그때부터 기다리지 않는다', () => {
  const s = e.startFamily({}, 73)
  e.fastForward(s, 62)
  Object.assign(s, { buzz: [], buzzAt: 0, hush: 0, queue: [], affair: null, omen: null })
  s.flags.phone = true
  s.flags.nightTook = false
  let row = null
  for (let i = 0; i < 40 && !row; i++) (row = e.buzz.week(s)), s.week === 3 ? ((s.week = 0), s.turn++) : s.week++
  assert(row, '문자가 안 왔다')
  const said = row.said.length
  const later = JSON.parse(JSON.stringify(s))
  const talk = e.buzz.talkOf(row.id)
  for (let i = 0; i < 12 && !row.shut; i++) s.week === 3 ? ((s.week = 0), s.turn++) : s.week++, e.buzz.week(s)
  assert(row.shut)
  if (talk.late !== false && row.late) assert(row.said.length > said, '재촉이 안 남았다')
  assert.equal(e.buzz.picks(s, row).length, 0, '끝난 얘기에 답할 수 있다')
  const live = e.buzz.waits(later)[0]
  assert(e.buzz.reply(later, live, 0))
  assert.equal(e.buzz.waits(later).length, 0)
  assert.equal(e.buzz.reply(later, live, 1), null, '두 번 답했다')
})
test('살림 줄: 한 판에 마흔 번 넘게 흐르고 같은 줄이 되풀이되지 않는다', () => {
  const s = e.startFamily({ girl: 1 }, 74),
    seen = []
  let life = 0
  const pol = policyOf('골고루')
  for (let i = 0; i < 9000 && s.turn < 119; i++) {
    const it = e.current(s)
    if (it) {
      e.autoItem(s, it, pol)
      continue
    }
    for (const l of e.weekTick(s).lines) {
      seen.push(l.text)
      if (['partner', 'me', 'friend', 'weekend', 'neighbor', 'grandma', 'weather', 'town', 'vacation', 'school', 'morning', 'sleep', 'money'].includes(l.act)) life++
    }
  }
  assert(life >= 40, '살림 줄: ' + life)
  assert.equal(new Set(seen).size, seen.length, '같은 줄이 두 번 나왔다')
})
// 첫사랑과 소소한 하루(hearts.js, stories-l.js, stories-s.js)
test('첫사랑: 집마다 줄거리 하나만 이어지고, 고등학교까지 가고, 어떤 상태로 끝나도 결말 한 줄이 있다', () => {
  const plots = Object.keys(e.hearts.plots),
    drawn = new Set(Array.from({ length: 80 }, (_, i) => e.hearts.plotOf(e.makeFamily({}, 900 + i))))
  assert.equal(drawn.size, plots.length, '안 뽑히는 줄거리가 있다')
  for (const id of plots.filter((p) => p !== 'gloves')) {
    const tales = e.storiesL.filter((x) => x.id.startsWith(`l-${id}-`))
    assert(tales.length >= 5 && tales[0].id === e.hearts.plots[id].first, id)
    assert(tales.filter((x) => e.turnOf(x.to) >= 84).length >= 3, id + ': 고등학교에 오는 이야기가 적다')
    const s = e.makeFamily({}, Array.from({ length: 200 }, (_, i) => i).find((n) => e.hearts.plotOf(e.makeFamily({}, n)) === id))
    s.turn = e.turnOf(tales[0].from)
    assert(e.hearts.starts(s, id) && !e.hearts.goes(s, id))
    e.hearts.mark(id, -1)(s)
    assert(!e.hearts.starts(s, id) && !e.hearts.goes(s, id) && !e.hearts.tells(s))
    s.turn += 4
    assert(e.hearts.goes(s, id) && !plots.some((x) => x !== id && (e.hearts.goes(s, x) || e.hearts.starts(s, x))))
    for (const state of ['like', 'dating', 'friend', 'over']) {
      s.heart.state = state
      assert(/[.]$/.test(e.hearts.ending(s)) && !/[{}]|undefined/.test(e.hearts.ending(s)), id + ' ' + state)
    }
    s.flags.movedFar = s.turn
    assert(!e.hearts.goes(s, id), '이사한 뒤에도 이어진다')
  }
  assert.equal(e.hearts.ending(e.makeFamily({}, 3)), '')
})
test('소소한 하루: 8년에 열세 번에서 열여덟 번 오고, 같은 것은 두 번 안 오고, 아이 성격에 따라 결과가 갈린다', () => {
  assert(e.storiesS.length >= 60 && e.storiesS.every((x) => x.small && x.mine))
  for (const seed of [31, 32]) {
    const s = e.startFamily({ girl: seed % 2 }, seed)
    e.fastForward(s, 119)
    const met = e.storiesS.filter((x) => s.seen[x.id] != null)
    assert(met.length >= 13 && met.length <= 18, '소소한 하루 ' + met.length)
    assert.equal(s.small.length, met.length)
  }
  const tale = e.storyOf('s-alarm'),
    i = tale.pick.findIndex((p) => p.mark === '규칙' && p.miss),
    s = e.makeFamily({}, 5)
  s.known = {}
  for (const order of [true, false]) {
    s.temper.order = order
    assert.equal(e.pickNow(s, tale, tale.pick[i]).then, order ? tale.pick[i].then : tale.pick[i].miss.then)
  }
  const shown = () => e.openStory(s, { kind: 'story', id: 's-alarm' }).picks.find((p) => p.i === i)
  assert.equal(shown().unsure, 'kid')
  s.known.규칙 = -1
  assert.equal(shown().unsure, false)
})
// 다짐(vows.js)과 이번 주의 집(lastyear.js)
test('다짐: 두 장까지 붙고, 추천 시간표가 다짐을 지키고, 깨질 보기를 미리 알려 주고, 깨지면 종이가 온다', () => {
  const { vows } = e,
    keys = Object.keys(vows.book)
  assert.equal(keys.length, 12)
  for (const k of keys) {
    const v = vows.book[k]
    assert(v.name && v.rule && v.life && v.says.length === 3 && v.last && [1, 2, 3].includes(v.hard), k)
  }
  const s = e.startFamily({ diff: 0 }, 77)
  assert.deepEqual(vows.record(s), [])
  assert.equal(vows.start(s, ['two', 'none', 'work', 'us']).length, 2, '품는 짝을 빼고 두 장')
  s.turn = 60
  for (const dir of Object.keys(e.childDirs)) assert(e.lessonCount(e.planBoard(s, dir)) <= 2, dir)
  assert.equal(vows.card(s, { role: 'work' }).breaks[0], 'work')
  s.board = ['academy:0', 'academy:1', 'academy:2', 'rest', 'rest', 'rest', 'family']
  const cash = s.현금
  vows.look(s)
  assert(vows.mine(s)[0].broke && s.papers[0].kind === 'vow' && s.현금 === cash)
  const [first, second] = vows.record(s)
  assert(!first.kept && first.when === '중2 3월' && second.kept && second.last)
  assert.equal(vows.live(s).length, 1)
  const z = e.startFamily({}, 78)
  vows.start(z, ['marks', 'push'])
  const [x, p] = [e.storiesA, e.storiesB, e.storiesC].flat().flatMap((x) => x.pick.map((p) => [x, p])).find(([x, p]) => p.mark === '밀기' && !vows.mark(z, x, p)?.bad && vows.mark(z, x, p))
  vows.chose(z, x, p, { title: '가', say: '나' })
  assert(!vows.mine(z)[1].broke && vows.mark(z, x, p).bad, '한 번은 되고 두 번째부터 깨진다')
  vows.chose(z, x, p, { title: '가', say: '나' })
  assert(vows.mine(z)[1].broke)
  assert(vows.nagTag(z))
  vows.nag(z, '수학')
  assert(vows.mine(z)[0].broke && !vows.nagTag(z), '성적표 받은 날 저녁을 늘리면 깨진다')
})
test('다짐: 지키려고 하면 지켜지고, 지키는 동안 다짐 줄이 흐른다', () => {
  const s = e.startFamily({ diff: 1 }, 4001),
    pol = e.autoPolicy('balance'),
    seen = []
  e.vows.start(s, ['two', 'table'])
  let guard = 0
  while (!s.end && guard++ < 9000) {
    const it = e.current(s)
    if (it) e.autoItem(s, it, pol)
    else seen.push(...e.weekTick(s).lines.filter((l) => l.act === 'vow').map((l) => l.text))
  }
  assert.deepEqual(s.vows.map((v) => v.broke), [null, null])
  assert(seen.length >= 3 && new Set(seen).size === seen.length, '다짐 줄 ' + seen.length)
  assert(s.end.vows.every((v) => v.kept && !/[{}]|undefined/.test(v.last)))
})
test('이번 주의 집: 월요일마다 바뀌고, 겪은 이야기가 달라도 누구에게나 같은 집이다', () => {
  const at = (text) => e.lastYear.week(Date.parse(text))
  assert.equal(at('2026-12-21T00:00:00+09:00').n, 1)
  assert.equal(at('2026-12-27T23:59:00+09:00').n, 1)
  assert.equal(at('2026-12-28T00:00:00+09:00').n, 2)
  assert.equal(new Set(Array.from({ length: 48 }, (_, i) => e.lastYear.week(Date.parse('2026-12-22T00:00:00+09:00') + i * 7 * 864e5)).map((w) => w.kind + w.seed)).size, 48)
  const week = at('2026-12-24T09:00:00+09:00'),
    [a, b] = [1, 2].map(() => e.lastYear.settle(Object.assign(e.lastYear.grower(week).grow().z, { weekly: { n: 1 } })))
  assert.deepEqual(a, b)
  assert.deepEqual(a.flags.met, [])
})
test('집에 남는 물건: 마흔여덟 가지가 다 생길 수 있고, 한 자리에 하나씩만 놓이고, 글이 온전하다', () => {
  const things = e.thingList,
    slots = Object.values(e.homeThings.slotsIn).flat(),
    s = e.makeFamily({}, 11)
  assert.equal(things.length, 48)
  assert.equal(new Set(things.map((t) => t.id)).size, 48)
  const clean = (text, w) => assert(!/[{}]|undefined/.test(text) && text.length >= 20 && text.length <= 120, w + ': ' + text)
  const schools = { 붙은학교: '물빛외고', 떨어진학교: '물빛외고' }
  for (const t of things) {
    assert(t.at.length && t.at.every((a) => slots.includes(a)), t.id + ' 자리')
    assert(t.from || t.come?.from, t.id + ' 은/는 생길 길이 없다')
    for (const f of t.from || []) {
      const [id, i] = f.replace('!', '').split(':')
      if (['trip', 'stage', 'high'].includes(id)) assert(t.come, t.id + ': 언제 왔는지 알리는 줄이 없다')
      else assert(e.storyOf(id) && (i === '*' || e.storyOf(id).pick[i]), t.id + ': 없는 이야기 ' + f)
    }
    for (const text of [...(typeof t.got === 'string' ? [t.got] : Object.values(t.got)), t.come?.t, t.later?.t].filter(Boolean)) clean(e.tell(s, text, schools), t.id)
  }
  s.turn = 60
  s.things = things.map((t, i) => ({ id: t.id, turn: 24 + (i % 30), say: '' }))
  for (const room of ['room', 'living']) {
    const set = e.homeThings.set(s, room)
    assert(set.length >= 4 && set.length <= 5, room + ' ' + set.length)
    assert.equal(new Set(set.map((x) => x.slot)).size, set.length)
  }
  assert(!e.homeThings.set(s, 'room').some((x) => x.id === 'album'))
  assert(e.homeThings.pin(s, 'album') && e.homeThings.set(s, 'room').some((x) => x.id === 'album'))
  delete s.things
  assert.deepEqual(e.homeThings.set(s, 'room'), [])
})
test('같이 사는 동물: 한 집에 많아야 하나, 옛 저장의 고양이도 이어지고, 돈과 스트레스가 달라진다', () => {
  const kinds = new Set()
  for (let seed = 0; seed < 60; seed++) kinds.add(e.homeThings.petFor(e.makeFamily({}, seed)))
  assert.equal(kinds.size, 5)
  for (const [kind, id] of [['cat', 'a-cat'], ['dog', 't-dog'], ['turtle', 't-turtle'], ['hamster', 't-hamster']]) {
    const s = e.makeFamily({}, 7),
      { net } = e.monthMoney(s, true)
    assert.equal(e.homeThings.petOf(s), null)
    assert.equal(e.homeThings.petCost(s) + e.homeThings.petCalm(s), 0)
    assert.equal(e.homeThings.fromStory(s, id, 0, false).pet, kind)
    assert.equal(e.homeThings.petOf(s).kind, kind)
    assert.equal(net - e.monthMoney(s, true).net, e.petKinds[kind].cost)
    assert(e.homeThings.petCalm(s) > 0 && !e.homeThings.fromStory(s, 't-dog', 0, false)?.pet)
    for (const r of e.petLines.filter((r) => r.kind === kind)) assert(!/[{}]|undefined/.test(e.tell(s, r.t)))
  }
  const old = e.makeFamily({}, 9)
  old.flags.cat = true
  delete old.pet
  assert.equal(e.homeThings.petOf(old).name, '진짜')
})
test('친구 넷의 길: 집마다 다른 넷이 뽑히고, 큰일에서 부딪히는 아이와 이름이 겹치지 않고, 한 말대로 어른이 된다', () => {
  const { four, nameOf, kinds, ends, tenYears, bonds } = e.paths,
    drawn = new Set()
  for (let seed = 0; seed < 60; seed++) {
    const s = e.makeFamily({ gender: seed % 2 ? 'girl' : 'boy' }, 700 + seed),
      mine = four(s),
      names = mine.map((k) => nameOf(s, k)),
      foes = [0, 1].map((n) => e.castName(s, n))
    mine.forEach((k) => drawn.add(k))
    assert.equal(new Set(mine).size, 4)
    assert.equal(new Set([...names, s.name]).size, 5, names.join(' '))
    assert(!names.some((n) => foes.includes(n)), names + ' / ' + foes)
    // 앞 회차에서 겪은 길은 다음 회차에 안 온다.
    s.flags.met = mine.map((k) => 'r-' + k)
    assert(four(s).every((k) => !mine.includes(k)))
  }
  assert.equal(drawn.size, kinds.length)
  const s = e.makeFamily({}, 71)
  s.flags.met = []
  const kind = four(s)[0]
  for (const side of ['a', 'b']) {
    s.flags = { met: [], [`pal-${kind}-${side}`]: 90 }
    assert.equal(tenYears(s, {}, 'home').pals[0][1], e.tell(s, ends[kind][side][1]))
  }
  // 아무것도 안 겪은 집과 따로 사는 집에서도 글이 빈칸 없이 나온다.
  for (const tie of Object.keys(e.endings)) {
    assert(bonds[tie], tie + ' 의 10년 뒤가 없다')
    const ten = tenYears(e.makeFamily({}, 9), {}, tie)
    assert(ten.me && ten.kid && !/[{}]|undefined/.test(JSON.stringify([ten.me, ten.body, ten.kid, ten.pals.flat()])), tie)
  }
})
test('친구 넷과 내 얘기: 초5에 넷을 알고 고3 겨울에 어디로 갔는지 듣는다. 다른 이야기는 얼마만 비킨다', () => {
  const s = e.startFamily({ gender: 'girl' }, 41)
  e.fastForward(s, 119)
  const told = Object.keys(s.seen).filter((id) => id.startsWith('r-'))
  assert(s.seen['r-class'] < 36)
  assert(s.seen['r-four'] >= 118 || s.queue.some((q) => q.id === 'r-four'))
  assert(told.length >= 5, told.join(' '))
  // 보통 이야기가 비키기는 하지만 새 이야기가 온 만큼 다 비키지는 않는다(calendar.js 의 owedSeats).
  assert(s.flags.smallSeats > 0 && s.flags.smallSeats <= e.owedSeats(s) && e.owedSeats(s) < e.hearts.seats(s) + e.pathSeats(s), s.flags.smallSeats + ' / ' + e.owedSeats(s))
  const lines = e.linesR.filter((r) => ['pal', 'life'].includes(r.act) && s.feed[e.feedLines.indexOf(r)] != null)
  assert(lines.length >= 5, '흐르는 줄 ' + lines.length)
  assert(lines.every((r) => !r.pal || e.paths.four(s).includes(r.pal)))
})
// 저장을 흉내 낸 자리에서 돌리고 원래대로 되돌린다.
function shelf(first, run) {
  const store = { ...first },
    had = [globalThis.read, globalThis.put]
  globalThis.read = (key, def) => (key in store ? structuredClone(store[key]) : def)
  globalThis.put = (key, v) => void (store[key] = structuredClone(v))
  try {
    return run(store)
  } finally {
    ;[globalThis.read, globalThis.put] = had
  }
}
test('다시 겪는 집: 앞 회차에 겪은 이야기에만 새 보기 하나가 들어오고, 보인 대로 고른 것이 된다', () => {
  shelf({}, (store) => {
    let tried = 0
    for (const [id, row] of Object.entries(e.againPicks)) {
      const story = e.storyOf(id)
      const first = e.makeFamily({}, 31)
      first.round = 1
      // 처음 겪는 집은 원래 보기 그대로다.
      delete store['kipsi-picks-1']
      assert.equal(e.recall.picks(first, story), story.pick, id)
      const old = row.over[0]
      e.recall.keep(first, id, old, false, { then: '그날은 셋이 라면을 먹었다. 국물이 남았다.', slipped: false })
      const s = e.makeFamily({}, 32)
      s.round = 2
      if (row.if && !row.if(s, { round: 1, i: old })) continue
      tried++
      const list = e.recall.picks(s, story),
        fresh = list.filter((p) => p.again)
      assert.equal(fresh.length, 1, id)
      assert(list.length <= 3, id)
      // 지난번에 고른 보기는 견줄 수 있게 남는다.
      if (story.pick.length > 2) assert.equal(list[old], story.pick[old], id)
      assert(!/[{}]지난|undefined/.test(fresh[0].say + (typeof fresh[0].then === 'function' ? fresh[0].then(s) : fresh[0].then)), id)
      // 짝이나 아이가 알아서 한 날에는 하던 대로 한다.
      assert.equal(e.recall.picks(s, story, 'child'), story.pick)
      // 이 집에서 한 번 겪고 나면 지난번 얘기를 또 꺼내지 않는다.
      s.seen[id] = 1
      assert.equal(e.recall.picks(s, story), story.pick)
    }
    assert(tried > 60, '새 보기를 시험한 이야기 ' + tried)
  })
})
test('다시 겪는 집: 고른 것 표는 넘치면 오래된 것부터 줄고, 밖에서 온 이상한 줄은 버린다', () => {
  const { trimmed, checked, checkedPages, merged, most } = e.recall,
    big = Object.fromEntries(Array.from({ length: 900 }, (_, n) => ['x-' + n, [[(n % 5) + 2, 1, 0, '가'.repeat(48)], [1, 0, 0, '나'.repeat(48)]]]))
  const cut = trimmed(structuredClone(big))
  assert(JSON.stringify(cut).length <= most)
  assert(Object.values(cut).some((rows) => rows[0][0] === 6 && rows[0][3]), '새 회차의 결과 글이 남는다')
  same(checked({ 'a-b': [[1, 2, 0, '<b>좋았다</b>']], __proto__x: [[1, 1, 0]], 'c-d': [['1', 2, 0]], 'e-f': '글' }), { 'a-b': [[1, 2, 0, 'b좋았다/b']] })
  same(checked(null), {})
  same(checkedPages(['left/bad', 'left/none', 3]), ['left/bad'])
  same(merged({ a: [[2, 0, 0, '이 기기']] }, { a: [[2, 1, 0, '저 기기'], [1, 1, 0]], b: [[1, 0, 0]] }), { a: [[2, 0, 0, '이 기기'], [1, 1, 0]], b: [[1, 0, 0]] })
})
test('다시 겪는 집: 첫째의 일기는 한 해에 한두 쪽이고, 같은 쪽이 두 번 나오지 않는다', () => {
  const lived = { affairs: Object.fromEntries(Object.keys(e.affairs).slice(0, 9).map((id, n) => [id, { ['5-1']: { how: n % 2 ? 'good' : 'bad', turn: 30 + n * 9, child: '우진', seed: 5, family: { girl: 0, mom: 1, diff: 1 } } }])) }
  shelf({ 'kipsi-lived-1': lived, 'kipsi-met-2': e.diaryDays.map((d) => d.id) }, (store) => {
    const s = e.makeFamily({}, 33),
      seen = [],
      years = {}
    s.round = 2
    s.elder = { kind: 'second', name: '우진', girl: 0, mom: 1, round: 1 }
    for (s.turn = 24; s.turn < 120; s.turn++)
      for (let w = 0; w < 4; w++) {
        const slip = e.recall.find(s, null)
        if (!slip) continue
        seen.push(slip.text)
        years[Math.floor(s.turn / 12)] = (years[Math.floor(s.turn / 12)] || 0) + 1
        assert(!/[{}[\]]|undefined/.test(slip.title + slip.when + slip.text), slip.text)
      }
    assert(seen.length >= 8, '일기 ' + seen.length)
    assert.equal(new Set(seen).size, seen.length)
    assert(Object.values(years).every((n) => n <= 2), JSON.stringify(years))
    same(store['kipsi-diary-1'], s.diary.read)
    // 첫째가 없는 집에는 일기가 없다.
    const alone = e.makeFamily({}, 33)
    alone.turn = 40
    assert.equal(e.recall.find(alone, null), null)
  })
})
test('사진과 놀이: 사진은 세 장 다 남고, 제일 잘 나온 것이 앨범과 냉장고로 간다', () => {
  const p = e.playDays
  for (let seed = 1; seed < 30; seed++) {
    const s = e.makeFamily({ name: '하람' }, seed)
    s.turn = [41, 65, 83][seed % 3]
    const id = s.turn === 83 ? 'grad' : 'summer'
    e.note(s, '그날', '본문', 'gate', true)
    const r = p.keep(s, { id, place: 'gate', title: '그날', shots: p.autoShots(s, id) })
    assert.equal(s.snaps.at(-1).shots.length, 3)
    assert(r.rec.shots.every((v) => p.kinds[v.k].tier <= p.kinds[r.kind].tier))
    assert.equal(new Set(r.rec.shots.map((v) => v.name)).size, 3)
    assert(!/[{}]|undefined/.test(r.text + r.rec.shots.map((v) => v.name)), r.text)
    same(s.album.at(-1).shot, r.rec.shots[r.best])
    const list = p.pageOf(s, Math.floor(s.turn / 12)),
      kept = p.pin(s, list[1])
    assert.equal(s.keepsakes.filter((k) => k.grade === kept.grade).length, 1)
    p.pin(s, list[0])
    assert.equal(s.keepsakes.length, 1)
    assert.equal(s.keepsakes[0].title, list[0].title)
  }
  const none = e.makeFamily({}, 3)
  assert.equal(p.keep(none, { id: 'summer', place: 'gate', title: '', shots: [] }), null)
})
test('사진과 놀이: 가방에는 꼭 필요한 것이 다 들어가고, 윷말은 바깥길과 지름길로 집에 온다', () => {
  const p = e.playDays,
    s = e.makeFamily({ name: '하람' }, 5)
  for (const [kind, bag] of Object.entries(p.bags)) {
    // 처음부터 들어 있는 물건끼리 겹치지 않는다.
    const packed = {}
    for (const [id, at] of Object.entries(bag.start || {})) {
      assert(p.roomFor(kind, packed, id, at), id)
      packed[id] = at
    }
    const all = {}
    for (const v of bag.items.filter((v) => v.must)) {
      all[v.id] = p.firstRoom(kind, all, v.id)
      assert(all[v.id] >= 0, v.name)
    }
    const good = p.settleBag(s, kind, all),
      bad = p.settleBag(s, kind, bag.start || {})
    assert.equal(good.ready, good.need)
    assert.equal(bad.ready, 0)
    assert(good.fx.length > bad.fx.length)
    assert([...good.lines, ...bad.lines].every((l) => !/[{}]|undefined/.test(l.text)))
    // 다 넣을 수는 없다. 무엇을 뺄지 골라야 하는 놀이다.
    assert(bag.items.reduce((n, v) => n + v.w * v.h, 0) > p.WIDE * p.TALL)
  }
  assert.equal(p.leftTo(1), 19)
  assert.equal(p.leftTo(5), 11)
  assert.equal(p.leftTo(10), 6)
  same(p.walk(5, 3), [5, 21, 22, 23])
  same(p.walk(4, 3), [4, 5, 6, 7])
  same(p.walk(18, 4), [18, 19, 99])
  const m = p.moveYut({ us: [12, 7], them: [14, 14] }, 'us', 12, 2)
  assert(m.caught)
  same(m.board, { us: [14, 7], them: [0, 0] })
  for (const w of [0.1, 0.5, 0.75, 0.95]) near(p.oddsOf(w).reduce((a, b) => a + b, 0), 1)
})
test('다듬기: 고등학교 지망은 낼 수 있는 학교로만 이루어지고, 적힌 확률이 말이 된다', () => {
  for (let area = 0; area < e.towns.length; area++)
    for (let seed = 1; seed < 6; seed++) {
      const s = at(81, seed, { area })
      s.area = s.schoolArea = area
      const plans = e.schoolPlans(s),
        lists = e.schoolOptions(s)
      assert(plans.length >= 2 && plans.length <= 3)
      assert.equal(new Set(plans.map((p) => p.name)).size, plans.length)
      for (const p of plans) {
        p.prefs.forEach((pair, i) => assert(pair.every((n) => lists.at(i - p.prefs.length).includes(n)) && pair[0] !== pair[1], p.name))
        assert(p.odds > 0 && p.odds <= 1.0001, p.name)
        assert(p.min > 0)
      }
      assert(plans.reduce((n, p) => n + (p.buddy ? 1 : 0), 0) <= 1)
    }
})
test('다듬기: 반에서 벌어진 큰일은 방학에 끝나지 않는다', () => {
  let ends = 0
  for (let seed = 1; seed <= 6; seed++) {
    const { options, seed: root } = familyOf(seed),
      s = e.startFamily(options, root),
      plan = policyOf('골고루')
    let last = null
    for (let g = 0; g < 6000 && s.turn < 84; g++) {
      const it = e.current(s)
      const before = s.affair && e.affairs[s.affair.id].within === 'class' ? { id: s.affair.id, weeks: s.affair.weeks } : null
      const shut = e.isVacation(s)
      if (it) {
        e.autoItem(s, it, plan)
        continue
      }
      e.weekTick(s)
      if (before && !s.affair) {
        ends++
        if (shut) last = before
      }
    }
    assert(!last || last.weeks >= 28, last?.id)
  }
})
// 새 그림이 오기 전에도 돌게, 그림이 하나도 없는 집과 다 있는 집을 같이 본다.
const castingRoom = () => {
  const room = createContext({})
  runInContext(codeOf('casting.js'), room)
  return room.casting
}
test('그림: 새 그림이 없으면 장소는 지금 것 그대로이고, 등록되면 글에 맞는 칸으로 바뀐다', () => {
  const c = castingRoom(),
    none = () => false,
    all = () => true,
    o = { month: 6, turn: 70, seed: 3 }
  for (const [place, text, cell] of [
    ['dinner', '치킨을 시켜서 셋이 먹었다.', 'meals:2'],
    ['dinner', '남은 피자가 두 조각이다.', 'meals:3'],
    ['dinner', '갈비찜을 했다.', 'meals:1'],
    ['dinner', '생일이라 케이크에 초를 꽂았다.', 'meals:6'],
  ]) {
    assert.equal(c.placeOf({ place, text }, o, all), cell, text)
    assert.equal(c.placeOf({ place, text }, o, none), place, text)
  }
  for (const key of ['door', 'kitchen', 'living', 'desk', 'shutDoor']) assert(!c.viewOf(key, { text: '비가 온다.', light: 'rain' }, o, none), key)
  // 발밑과 키를 맞추는 셈이 학년마다 있어야 한다. 5~8번 칸은 아들이다.
  for (let y = 2; y < 13; y++)
    for (const girl of [0, 1]) {
      const then = c.bodyOf(y, girl)
      assert(then.tall > 0.55 && then.tall < 0.8 && then.cell >= 0 && then.cell < 8, `${y}`)
      if (!then.still) assert(then.sheet.startsWith(girl ? 'mini-girl' : 'mini-boy'), `${y}`)
      if (then.sheet === 'grow') assert.equal(then.cell > 3, !girl)
    }
})
test('그림: 큰일의 세로 그림 표에는 있는 큰일만 있고, 칸은 여덟을 다 쓴다', () => {
  const c = castingRoom(),
    cells = new Set()
  for (const id of Object.keys(c.troubles)) assert(e.affairs[id], `없는 큰일 ${id}`)
  for (const id of Object.keys(e.affairs)) if (c.troubleOf(id)) cells.add(c.troubleOf(id))
  assert.equal(cells.size, 8)
  assert.equal(c.troubleOf('없는 일'), 0)
})
// ── 시험 두 장면(examday.js) ──
test('시험 장면: 전날 밤에 선을 넘긴 과목은 등급이 오르고 고등학교 학기 점수에도 남는다', () => {
  let crossed = 0
  for (let seed = 1; seed <= 24; seed++) {
    const s = at(97, seed)
    // 고등학생답게 키워 놓고 본다. 초5 점수 그대로면 거의 다 맨 아래 등급이라 넘을 선이 없다.
    for (const k of e.skills) s[k] = 74 + (seed % 8)
    const plain = copy(s),
      name = e.examName(s)
    s.queue = [{ kind: 'eve', week: 0 }]
    e.autoExamDay(s, s.queue[0], { exam: () => String(seed % 5) })
    const k = s.eve.sub,
      now = e.sitExam(s, name).rows[k],
      was = e.sitExam(plain, name).rows[k]
    assert(s.eve.add >= 2 && s.eve.add <= 5, '더 나오는 몫 ' + s.eve.add)
    assert(now.score >= was.score && now.band <= was.band, `${was.score}점 ${was.band} → ${now.score}점 ${now.band}`)
    if (now.band < was.band) crossed++
    const line = e.gradeLines(s, k, name)[now.band - 1]
    if (now.band < was.band) assert(now.score >= line.at, `${now.score}점인데 ${line.name}은 ${line.at}점부터다`)
    assert.equal(s.marksLog.at(-1).rows[k].plus ?? now.plus, s.eve.add, '번 점수를 적어 둔다')
  }
  assert(crossed > 0, '스물네 집 가운데 한 집은 넘는다')
})
test('시험 장면: 점수를 보기 전의 한마디는 한 번만 값을 치르고, 짐작은 정보와 성향을 알수록 잘 맞는다', () => {
  const rate = (info) => {
    let hit = 0
    for (let seed = 1; seed <= 60; seed++) {
      const s = at(85, seed)
      s.정보 = info
      const rows = e.skills.slice(0, 5).map((sub) => ({ sub, score: 70, diff: 2, avg: 60 })),
        item = { kind: 'marks', slip: { name: '시험', turn: 85, rows, mean: 70, avg: 60, diff: 2 } }
      s.bet = null
      e.autoExamDay(s, item, { exam: () => 'guess' })
      const { guess, out } = s.examDay
      assert(Math.abs(guess - 70) <= 8, '짐작 ' + guess)
      assert.equal(out.how, Math.abs(guess - 70) <= 3 ? 'hit' : guess > 70 ? 'high' : 'low')
      const once = JSON.stringify(s)
      e.autoExamDay(s, copy(item), { exam: () => 'chicken' })
      assert.equal(JSON.stringify(s), once, '한 번 한 말은 다시 못 바꾼다')
      if (out.how === 'hit') hit++
    }
    return hit
  }
  const [low, high] = [rate(0), rate(100)]
  assert(high > low && low > 15, `모르는 집 ${low}번, 잘 아는 집 ${high}번`)
})
test('큰일의 답: 까닭을 둘 알기 전에는 커질지 잦아들지를 알려 주지 않고, 알고 나면 보기마다 맞게 알려 준다', () => {
  const s = e.startFamily({}, 77)
  s.turn = 40
  const [id, def] = Object.entries(e.affairs).find(([key, d]) => d.beats?.length && !['separate'].includes(key) && e.storyOf(d.beats[0].id).pick.some((p) => p.heat))
  const item = { kind: 'story', id: def.beats[0].id, week: s.week, affair: true }
  s.queue = [item]
  s.affair = { id, from: e.weekNo(s) - 6, last: e.weekNo(s) - 3, heat: 50, peak: 60, step: 0, clues: ['하나'] }
  const blind = e.openStory(s, item)
  assert(blind.picks.every((p) => !p.heatShown))
  assert.equal(blind.dig.have, 1)
  s.affair.clues.push('둘')
  s.affair.known = true
  const wise = e.openStory(s, item)
  assert(wise.picks.every((p) => p.heatShown) && wise.dig.known)
})
test('결과의 크기: 작은 것, 보통, 큰 것이 정한 데서 갈리고 위험한 데서 벗어난 날은 크다', () => {
  const s = e.startFamily({}, 78)
  Object.assign(s, { 신뢰: 60, 스트레스: 40, 피로: 40 })
  const size = (moved, more = {}) => e.resultSize(s, { moved, ...more })
  assert.equal(size([['신뢰', 7]]), 'small')
  assert.equal(size([['신뢰', 8]]), 'mid')
  assert.equal(size([['신뢰', -15]]), 'big')
  assert.equal(size([['신뢰', 2]], { affair: { over: 'good' } }), 'big')
  s.스트레스 = 66
  assert.equal(size([['스트레스', -6]]), 'big')
  s.스트레스 = 74
  assert.equal(size([['스트레스', -6]]), 'small')
})
test('승부수: 화면에 적은 확률이 셈에 쓰는 확률이고, 아이를 아는 만큼 잘 통하고, 껐다 켜도 같다', () => {
  const host = [...e.storyBook().all.values()].find((x) => x.id === 's-pen') || [...e.storyBook().all.values()].find((x) => x.mine && x.pick.length > 2),
    row = { over: 1, say: '다 쓴 볼펜을 액자에 넣어 건다', mark: '웃기', ask: '{아이}이/가 액자를 들여다봤다.', win: { fx: '신뢰+9 의욕+5', then: '웃었다.' }, lose: { fx: '신뢰-4 의욕-2', then: '뒤집어 놨다.' } },
    book = e.dares ?? (globalThis.dares ||= {}),
    had = book[host.id]
  book[host.id] = row
  try {
    const odds = (known, trust) => {
      let won = 0
      const all = 400
      let said = 0
      for (let seed = 0; seed < all; seed++) {
        const s = e.startFamily({}, 900 + seed),
          item = { kind: 'story', id: host.id, week: 0 }
        Object.assign(s, { turn: 40, queue: [item], 신뢰: trust })
        s.known = known ? { 웃기: known } : {}
        const v = e.openStory(s, item),
          p = v.picks.find((x) => x.dare)
        assert(p, '승부수가 안 보인다')
        said = p.dare.n
        const twin = copy(s),
          r = e.choose(s, item, p.i)
        assert.equal(e.choose(twin, twin.queue[0], p.i).dare.won, r.dare.won)
        assert.equal(r.moved.find(([k]) => k === '신뢰')[1] > 0, r.dare.won)
        won += r.dare.won
      }
      assert(Math.abs(said - (won / all) * 100) < 8, `적은 확률 ${said}, 통한 몫 ${(won / all) * 100}`)
      return said
    }
    assert.equal(odds(0, 50), 45)
    assert.equal(odds(1, 70), 80)
    assert.equal(odds(-1, 30), 20)
  } finally {
    if (had) book[host.id] = had
    else delete book[host.id]
  }
})
const giftPicksOf = () => e.giftPicks
test('힘: 시킨 저녁이 쌓이면 단계가 오르고 피곤함과 시험이 달라지고, 옛 저장도 열린다', () => {
  const months = (n, board) => Array.from({ length: n }, (_, i) => ({ turn: 24 + i, board: [...board, 'rest', 'rest', 'rest', 'rest', 'rest', 'rest'].slice(0, 7) })),
    s = at(60)
  // 힘이 생기기 전의 저장에는 칸이 없다
  delete s.gifts
  delete s.giftSeen
  s.history = months(8, ['hobby:3'])
  assert.equal(gifts.level(s, 'run'), 0)
  s.history = months(9, ['hobby:3'])
  assert.equal(gifts.count(s, 3), 36)
  assert.equal(gifts.level(s, 'run'), 1)
  const tired = gifts.push(s, '피로')
  s.history = months(24, ['hobby:3', 'hobby:4'])
  assert.equal(gifts.level(s, 'run'), 2)
  assert(gifts.push(s, '피로') < tired && tired < 0)
  assert(gifts.exam(s, 0) > 0 && gifts.exam(s, 2) === 0)
  // 시험에서 더 나온 점수의 절반이 고등학교 성적표에도 남는다
  const term = (z) => {
      const { rows } = e.recordTerm(z)
      return rows[0].score + rows[3].score
    },
    strong = Object.assign(at(88), { history: structuredClone(s.history), gifts: { read: 'a' } }),
    plain = Object.assign(structuredClone(strong), { history: [] })
  assert(term(strong) > term(plain), '성적표에 힘이 안 남는다')
  // 공부만 시킨 집은 얻는 것도 잃는 것도 없다
  s.history = months(24, ['academy:1', 'self:0', 'tutor:2'])
  for (const k of ['피로', '스트레스', '열정', '친구', '집중']) assert.equal(gifts.push(s, k) + 0, 0)
  assert.equal(gifts.tasks(s, 60).length, 0)
})
test('힘: 계절마다 고른 취미가 남고, 두 단계가 되면 어디에 쓸지 한 번만 묻는다', () => {
  const s = at(48),
    board = ['hobby:5', 'hobby:5', 'academy:1', 'rest', 'rest', 'rest', 'family']
  s.history = Array.from({ length: 24 }, (_, i) => ({ turn: 24 + i, board }))
  e.setSeason(s, { ...policyOf('골고루').season(s), board: [...board], hobby: 5 })
  assert.equal(s.hobbyPick, 5)
  assert.equal(e.favoriteHobby(s), 5)
  const ask = [49, 50, 51].flatMap((turn) => gifts.tasks(Object.assign(s, { turn }), turn))
  assert(ask.length > 0)
  const item = { kind: 'gift', week: 1 }
  s.queue = [item]
  const view = gifts.open(s, item)
  assert.equal(view.picks?.length ?? 2, 2)
  gifts.settle(s, item, 'b')
  assert.equal(s.gifts.make, 'b')
  assert.equal(gifts.tasks(s, s.turn).length, 0)
})
test('힘: 아이가 나서는 보기는 힘이 있는 집에서 내가 고를 때만 나온다', () => {
  for (const [id, book] of Object.entries(giftPicksOf()))
    for (const [key, p] of Object.entries(book)) {
      const story = e.storyBook().all.get(id),
        s = at(60),
        hobby = gifts.kinds[key].hobby
      assert(story?.pick[p.over], id)
      s.history = []
      assert(!e.picksOf(s, story).some((x) => x.gift), id)
      s.history = Array.from({ length: 36 }, (_, i) => ({ turn: 24 + i, board: ['hobby:' + hobby, 'hobby:' + hobby, 'rest', 'rest', 'rest', 'rest', 'rest'] }))
      const mine = e.picksOf(s, story)
      assert.equal(mine.length, Math.max(story.pick.length, mine.length))
      if (!p.if || p.if(s)) assert.equal(mine[p.over].gift?.key, key, id)
      assert(!e.picksOf(s, story, 'partner').some((x) => x.gift), id)
    }
})
test('부탁: 3월에 세 장, 별 하나. 작년보다 한 걸음 위이고, 해내면 한 번만 좋아지고 못 해내도 깎이지 않는다', () => {
  const { asks, askTalk } = globalThis
  for (let i = 0; i < 6; i++) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      met = []
    for (let n = 0; n < 4000 && s.turn < 118; n++) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      if (item.kind === 'asks') {
        const list = asks.offers(s)
        met.push(s.turn)
        assert(list.length >= 2, `${s.turn}: ${list.length}장`)
        // 한 사람에 한 장이고, 두 장이 같은 것을 보지 않는다
        assert.equal(new Set(list.map((r) => r.who)).size, list.length)
        assert.equal(new Set(list.map((r) => asks.kinds[r.key].about)).size, list.length)
        for (const r of list) {
          // 횟수로 세는 것은 늘 작년보다 위다. 중1과 고1은 새로 센다. 선이 있는 것은 선을 집마다 옮겨서 맞춘다.
          assert(!['table', 'hobby', 'us', 'black'].includes(r.key) || r.was == null || r.need > r.was || [4, 7].includes(e.year(s)), `${r.key} 작년 ${r.was}, 올해 ${r.need}`)
          assert([1, 2, 3].includes(r.lv) && askTalk.level(r), r.key)
          for (const text of [askTalk.memo(s, r), askTalk.rule(s, r), askTalk.name(s, r)]) assert.deepEqual(flaws(text), [], text)
        }
      }
      const before = s.asks?.done ? null : s.asks
      e.autoItem(s, item, policyOf('골고루'))
      if (item.kind === 'asks') assert(s.asks !== before && !s.queue.includes(item))
    }
    // 초5는 4월, 그 뒤로는 해마다 3월에 한 번이다
    same(met, [25, 36, 48, 60, 72, 84, 96, 108])
    assert.equal(s.askLog.length, 7)
  }
  const s = at(48)
  asks.take(s, 0)
  s.turn = 59
  s.history = []
  const keep = ['신뢰', '열정', '부부', '성실'].map((k) => s[k]),
    done = asks.settle(s)
  if (done.every((r) => !r.ok)) same(['신뢰', '열정', '부부', '성실'].map((k) => s[k]), keep)
  const once = JSON.stringify(s)
  assert.equal(asks.settle(s), done)
  assert.equal(JSON.stringify(s), once)
  // 부탁이 생기기 전의 저장도 그대로 간다
  const old = at(59)
  for (const k of ['asks', 'askLog', 'klass', 'door']) delete old[k]
  asks.month(old)
  assert.equal(asks.now(old), null)
  assert.equal(asks.thanks(old), '')
})
test('부탁: 세 장의 어려움과 상이 다르고, 잊고 살면 셋에 하나쯤만 채워진다', () => {
  const { asks } = globalThis
  let years = 0,
    mixed = 0,
    all = 0,
    met = 0
  for (let i = 10; i < 16; i++) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed)
    for (let n = 0; n < 4000 && s.turn < 118; n++) {
      const item = e.current(s)
      item ? e.autoItem(s, item, policyOf('골고루')) : e.weekTick(s)
      if (item?.kind === 'asks') {
        years++
        mixed += new Set(s.asks.list.map((r) => r.lv)).size === s.asks.list.length
      }
    }
    for (const r of s.askLog.flatMap((y) => y.list)) {
      all++
      met += r.ok
    }
  }
  assert(mixed / years > 0.75, `어려움이 서로 다른 해 ${mixed}/${years}`)
  assert(met / all > 0.12 && met / all < 0.52, `잊고 살아도 채운 부탁 ${met}/${all}`)
  const s = at(48),
    sizeOf = (fx) => e.readEffects(fx).reduce((n, [, v]) => n + v, 0)
  for (const who of asks.people) for (const lv of [1, 2]) assert(sizeOf(asks.giftOf(s, who, true, lv)) < sizeOf(asks.giftOf(s, who, true, lv + 1)))
})
test('부탁: 다 채우면 한 걸음 더, 못 채우게 되면 줄여 준다. 막바지에는 그 사람이 말하고, 예전 저장도 이어진다', () => {
  const { asks, askTalk } = globalThis
  // 가족 저녁을 일주일에 몇 번씩 넣은 집
  const run = (nights, need, until = 60, more = {}) => {
    const s = at(48),
      said = []
    Object.assign(s, { history: [], record: [], queue: [], papers: [], hush: 0 }, more)
    s.asks = { y: 4, star: 0, from: { cash: s.현금, skills: e.skills.map((k) => s[k]) }, list: [{ who: 'child', key: 'table', need, lv: 2 }] }
    for (; s.turn < until; s.turn++) {
      s.week = 1
      const line = asks.line(s)
      if (line) {
        assert.deepEqual(flaws(line.text + ' ' + line.why), [], line.text)
        said.push(line)
      }
      s.board = [...Array(nights(s.turn)).fill('family'), ...Array(7 - nights(s.turn)).fill('rest')]
      s.history.push({ turn: s.turn, board: s.board, role: 'near', cash: 0 })
      asks.month(s)
      const now = asks.now(s)
      if (now) for (const text of [now.text, asks.strip(s) || '-', now.brief || '-']) assert.deepEqual(flaws(text), [], text)
      if (s.turn === 59) break
    }
    return { s, said }
  }
  const good = run(() => 2, 60).s
  assert(good.asks.up > 60 && good.papers.some((p) => /다 채웠다/.test(p.title)))
  assert(good.asks.done[0].ok && good.asks.done[0].up)
  const close = run((t) => (t < 56 ? 1 : 2), 48).said
  assert(close.length >= 1 && close.every((l) => l.act === 'ask' && l.why.includes('/48번')))
  const short = run(() => 1, 60).said
  assert(short.some((l) => /모자/.test(l.text + l.why)), short.map((l) => l.text).join(' / '))
  // 별을 못 채우게 된 해. 학원 줄이기를 일곱 달 놓쳤다.
  const s = at(48)
  Object.assign(s, { history: [], record: [], papers: [] })
  s.asks = { y: 4, star: 0, from: { cash: 0, skills: [] }, list: [{ who: 'child', key: 'light', per: 1, need: 8, lv: 3 }] }
  for (; s.turn < 60; s.turn++) {
    s.board = s.turn < 53 ? Array(7).fill('academy:1') : Array(7).fill('rest')
    s.history.push({ turn: s.turn, board: s.board, role: 'near', cash: 0 })
    asks.month(s)
    if (s.turn === 59) break
  }
  assert(s.asks.cut < 8 && s.asks.done[0].half && !s.asks.done[0].ok && s.asks.done[0].moved)
  assert.deepEqual(flaws(askTalk.fact(s, s.asks.done[0])), [])
  // 어려움도 선도 없이 적힌 예전 부탁
  const old = at(50)
  old.asks = { y: 4, star: 0, told: 49, from: { cash: 0, skills: e.skills.map((k) => old[k]) }, list: [{ who: 'child', key: 'drive', need: 4 }, { who: 'teacher', key: 'stress', need: 5 }] }
  assert.deepEqual(flaws(asks.now(old).text), [])
  assert.deepEqual(flaws(askTalk.rule(old, old.asks.list[1])), [])
  old.turn = 59
  assert.equal(asks.settle(old).length, 2)
})
test('다짐: 지킨 해마다 상이 커지고, 깨지면 그 상만 끊긴다. 학원 없는 집의 두 계절이 서로 다르다', () => {
  const { vows } = e,
    s = e.startFamily({ diff: 0 }, 91)
  vows.start(s, ['none', 'know'])
  const [none, know] = vows.mine(s)
  assert(/\+4$/.test(vows.prize(s, none)))
  for (const y of [2, 3]) {
    s.turn = y * 12 + 11
    s.papers = []
    vows.month(s)
    assert.equal(vows.years(s, none), y - 1)
    assert(s.papers.some((p) => p.kind === 'note') && s.papers.every((p) => !p.text || !flaws(p.text).length))
  }
  assert(/\+6$/.test(vows.prize(s, none)))
  s.turn = 60
  for (const [a, b] of [['study', 'balance']]) {
    const works = (dir) => e.planBoard(s, dir).filter((k) => /^(self|online|study)/.test(k)).length
    assert(works(a) >= works(b) + 2, works(a) + ' ' + works(b))
  }
  const keep = [s.신뢰, s.자율, s.현금]
  s.board = Array(7).fill('academy:1')
  vows.look(s)
  assert(none.broke && !vows.prize(s, none) && s.papers[0].years === 2 && s.papers[0].lost)
  same([s.신뢰, s.자율, s.현금], keep)
  // 햇수 칸이 없던 저장은 붙인 학년부터 센다
  delete know.years
  assert.equal(vows.years(s, know), 3)
})
test('반 배정: 학교가 안 바뀌는 해에만 있고, 단짝과 같은 반인 해에는 친구 사이가 가는 곳이 높다', () => {
  const { klass } = globalThis
  let same_ = 0,
    all = 0
  for (let seed = 1; seed <= 60; seed++)
    for (const y of [2, 3, 4, 5, 6, 7, 8, 9]) {
      const s = at(y * 12 + 11, seed),
        k = klass.deal(s)
      if (![2, 4, 5, 7, 8].includes(y)) {
        assert.equal(k, null)
        continue
      }
      assert.equal(klass.deal(s), k)
      assert(k.list.length <= 3 && new Set(k.list.map((r) => r.name)).size === k.list.length)
      for (const r of k.list) {
        assert.equal(r.same, r.cls === k.cls)
        assert.deepEqual(flaws(klass.say(s, r)), [])
      }
      assert.equal(klass.push(s), 0)
      s.turn++
      const buddy = klass.buddyIn(s)
      if (!buddy) continue
      all++
      same_ += buddy.same
      assert.equal(klass.push(s), buddy.same ? 4 : -3)
      s.turn += 12
      assert.equal(klass.push(s), 0)
    }
  assert(same_ / all > 0.33 && same_ / all < 0.57, `${same_} / ${all}`)
})
test('다음 칸 코앞: 다섯 과목을 합쳐 4점 안일 때만 말하고, 그만큼 올리면 정말 그 칸이다', () => {
  let seen = 0
  for (let i = 0; i < 6; i++) {
    const { options, seed } = familyOf(i),
      s = e.fastForward(e.startFamily(options, seed), 30 + i * 13),
      near = e.nearOf(s)
    if (!near) continue
    seen++
    const z = { ...s, ...Object.fromEntries(e.skills.slice(0, 5).map((k) => [k, s[k] + near.gap / 5])) }
    assert(near.gap <= 4)
    assert.equal(e.rungs[e.rungOf(e.outlook(z).mid)][0], near.name)
  }
  const s = at(60)
  s.registered = 1
  assert.equal(e.nearOf(s), null)
  return `${seen}집`
})
test('이어질 장면: 저장에 잡힌 일만 말하고, 같은 달에는 같은 글이고, 한 번 쓴 글은 다시 안 쓴다', () => {
  const s = at(60, { affair: null, omen: null, affairPlan: [] }),
    due = { id: 'a-bus', turn: 62, from: { title: '중학교 배정', say: '정보', turn: 60 } }
  // 이 칸들이 생기기 전의 저장도 열린다
  delete s.teased
  delete s.half
  s.due = [due]
  const first = tease.after(s, {})
  assert(first && first === tease.after(s, {}))
  assert.equal(tease.of(s).id, 'a-bus')
  const row = tease.row(s)
  assert(row && row === tease.row(s))
  assert.equal(tease.last(s).id, 'a-bus')
  Object.assign(s, { turn: 63, due: [] })
  assert.notEqual(tease.of(s)?.id, 'a-bus')
  assert.equal(tease.last(s), null)
  // 무거운 큰일은 오기 전에 미리 비치지 않는다
  Object.assign(s, { turn: 60, teased: [], affairPlan: [{ id: 'left', turn: 61 }] })
  assert.notEqual(tease.of(s)?.src, 'plan')
  // 반만 한 말은 다 들을 때까지 그대로 있다
  const half = tease.half(s)
  assert(half.say && half.rest.length === 2 && tease.half(copy(s)).id === half.id)
  tease.heard(s)
  assert.equal(s.half, null)
  assert.notEqual(tease.half(s).id, half.id)
})
test('이어질 장면과 승부수의 글: 없는 이야기를 가리키지 않고, 이름이 다 채워지고, 줄거리가 안 끊긴다', () => {
  const s = at(70, { heart: { id: 'pal', from: 60, turn: 62, trust: 0, state: 'like', step: 2, note: '' } }),
    { due, affairs: big, hearts: love, days, halves } = e.soonLines,
    text = (where, t) => {
      const out = e.tell(s, typeof t === 'function' ? t(s) : t)
      assert(out && !/[{}]|undefined|NaN|[가-힣](이\/가|은\/는|을\/를)/.test(out), `${where}: ${out}`)
      assert(out.length < 130, `${where}: 글이 길다 ${out.length}`)
    },
    line = (where, row) => text(where, Array.isArray(row) ? row[0] : row)
  for (const [id, rows] of Object.entries(due)) {
    assert(e.storyOf(id), `없는 이야기 ${id}`)
    rows.forEach((row) => row && line(id, row))
  }
  for (const id of Object.keys(e.affairs)) line(id, big[id])
  for (const [id, row] of Object.entries(love)) line(id, row), assert(e.storyOf(id), id)
  for (const d of days) line(d.id, d.t)
  for (const h of halves) for (const t of [h.say, ...h.rest]) text(h.id, t)
  assert.equal(new Set(halves.map((h) => h.id)).size, halves.length)
  for (const [id, row] of Object.entries(e.dares)) {
    const old = e.storyOf(id)?.pick[row.over]
    assert(old, `승부수를 놓을 자리가 없다 ${id}`)
    for (const k of ['next', 'flag', 'trail']) assert.equal(row[k], old[k], `${id}: 바꾼 보기의 ${k} 가 빠졌다`)
    for (const t of [row.say, row.ask, row.win.then, row.lose.then]) text(id, t)
  }
})
test('고르기: 친구 넷의 갈림길은 언제나 멈추고, 고른 말이 결과 화면과 고3 단톡방에 남는다', () => {
  const { kinds, said, ends, roads, road, chat, four, tags } = e.paths
  for (const id of roads) assert(!e.canPass(e.storyOf(id)), id + ' 가 저절로 지나간다')
  const heard = new Set()
  for (let seed = 0; seed < 40; seed++) {
    const s = e.makeFamily({ girl: seed % 2 }, 300 + seed)
    for (const kind of four(s)) {
      const story = e.storyOf('r-' + kind)
      assert(e.tell(s, road(s, story.id)).includes(e.paths.nameOf(s, kind)[0]), kind)
      for (const [i, p] of story.pick.entries()) {
        const z = { ...s, area: 1, flags: Object.fromEntries(p.flag.split(' ').map((f) => [f, true])) },
          line = chat(z).find(([who]) => who === `{${tags[kind]}}`)[1]
        assert.equal(line, said[kind][i], kind + i)
        assert(!/[{}]|undefined/.test(e.tell(z, line)), line)
        heard.add(line)
      }
      // 갈림길을 못 만난 집은 간 곳만 듣는다.
      assert(['a', 'b'].some((side) => chat(s).some(([, t]) => t === ends[kind][side][0])))
    }
  }
  assert.equal(heard.size, kinds.length * 3)
  assert.equal(road(e.makeFamily({}, 1), 'r-class'), '')
})
test('고르기: 새 이야기가 많아도 졸업식은 어느 집이나 오고, 한 판에 멈추는 수는 290번을 안 넘는다', () => {
  for (const seed of [11, 12, 13]) {
    const s = e.startFamily({ girl: seed % 2 }, seed)
    let stops = 0
    for (let guard = 0; guard < 9000 && e.current(s)?.kind !== 'end'; guard++) {
      const item = e.current(s)
      if (!item) e.weekTick(s)
      else {
        if (item.kind !== 'yearend' && !e.passOf(s, item)) stops++
        e.autoItem(s, item)
      }
    }
    assert(s.seen['a-graduation'] != null && s.seen['e-graduation'] != null, '졸업식이 안 왔다 ' + seed)
    assert(stops > 170 && stops <= 290, `${seed}: ${stops}번`)
  }
})
test('해 보기: 자리를 빌린 보기(아이가 나서는 보기, 승부수)를 고르면 그 자리에 있던 보기의 뒷이야기와 약속이 따라오지 않는다', () => {
  // 고등학교 첫날 ‘친구 사귀면 데려와’를 골랐는데 두 주 뒤에 ‘담임 선생님께 전화를 드린다’를 골랐다고 나왔다.
  const borrowed = [
    ...Object.entries(e.giftPicks).flatMap(([id, book]) => Object.entries(book).map(([, p]) => [id, p])),
    ...Object.entries(e.dares),
  ].filter(([id, p]) => e.afterBook[id]?.[p.over])
  assert(borrowed.length > 8, String(borrowed.length))
  let tried = 0
  for (const [id, row] of borrowed) {
    for (let seed = 0; seed < 6; seed++) {
      const s = e.makeFamily({ girl: seed % 2 }, 500 + seed),
        item = { kind: 'story', id, week: s.week }
      // 취미를 넉넉히 한 집으로 만든다.
      s.history = Array.from({ length: 50 }, (_, t) => ({ turn: 24 + t, board: [1, 2, 3, 4, 5].map((k) => 'hobby:' + k) }))
      s.queue = [item]
      const i = e.openStory(s, item).picks.find((p) => (p.gift || p.dare) && !p.why)?.i
      if (i == null) continue
      e.choose(s, item, i)
      tried++
      assert(!(s.after || []).some((x) => x.id === id), id + ' 의 있던 보기 뒷이야기가 따라왔다')
      assert(!(s.rules || []).some((x) => x.id === id), id + ' 의 있던 보기 약속이 붙었다')
    }
  }
  assert(tried > 20, `${tried}번밖에 못 골라 봤다`)
})
// 박자: 고를 일이 비지도 몰리지도 않게 한다(calendar.js 의 keepPace, thinMonth)
test('박자: 고를 일이 다섯 주를 넘게 비지 않고, 한 판에 멈추는 수는 평균 275번, 많은 집도 290번을 안 넘는다', () => {
  const plain = new Set(['season', 'yearend', 'term', 'placement', 'asks', 'photo', 'end', 'notice'])
  let long = 0,
    all = 0
  for (const i of [0, 3, 5]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      policy = e.autoPolicy(['balance', 'study', 'easy'][i % 3], { lent: null, pass: true })
    let last = e.weekNo(s),
      stops = 0
    for (let guard = 0; guard < 9000 && e.current(s)?.kind !== 'end'; guard++) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      if (!e.passOf(s, item) && !['yearend', 'receipt', 'talk'].includes(item.kind)) {
        stops++
        if (!plain.has(item.kind)) {
          const empty = e.weekNo(s) - last - 1
          assert(empty <= 6 || s.turn >= 116, `${e.stamp(s)}: 고를 일이 ${empty}주 비었다`)
          long += empty > 4 && s.turn < 116
          last = e.weekNo(s)
        }
      }
      e.autoItem(s, item, policy)
    }
    // 집에 따라 열 번쯤은 오르내린다.
    assert(stops > 190 && stops <= 290, `${seed}: ${stops}번`)
    all += stops
  }
  assert(all / 3 <= 275, `평균 ${all / 3}번`)
  assert(long <= 2, `네 주를 넘게 빈 곳이 ${long}군데`)
})
test('고등학교의 위기: 다섯이 저마다 세 갈래로 끝나고, 들은 말에 맞게 골라야 풀리고, 못 막은 손해가 남는다', () => {
  for (const [id, turn] of Object.entries({ report: 89, quit: 102, paper: 102, empty: 105, pair: 110 }))
    for (const want of ['good', 'scar', 'lost']) {
      const s = e.makeFamily({ girl: 1, mom: 1, name: '하린', diff: 1 }, 71)
      s.turn = turn
      s.board = e.planBoard(s, 'balance')
      e.issueMonth(s)
      s.goal = { id: e.goalOf(s), turn: 90 }
      s.crux = { id, step: 1, from: e.weekNo(s), at: e.weekNo(s), how: [], score: 0, k: 1, told: null }
      const right = e.crux.side(s, id),
        play = (step, i) => {
          const item = { kind: 'story', id: `hx-${id}-${step}`, week: s.week, mine: true }
          s.queue = [item]
          return e.choose(s, item, i)
        }
      for (let step = 1; step < 5; step++) {
        const pick = e.storyOf(`hx-${id}-${step}`).pick,
          by = pick.map((_, i) => i).sort((a, b) => pick[b].n - pick[a].n)
        assert(play(step, want === 'good' ? by[0] : by[2]), id + step)
      }
      const r = play(5, want === 'lost' ? 1 - right : right)
      assert.equal(r.moved.find(([k]) => k === '신뢰')[1] > 0, want !== 'lost', id + ' 갈림길')
      assert.equal(s.crux.end, want, id)
      assert(play(want, 0))
      assert.equal(s.crux, null)
      assert.equal(s.cruxes[id].end, want)
      assert(e.crux.echo(s, false))
      e.crux.tick(s)
      if (want === 'lost') {
        s.turn = 114
        if (id === 'quit') assert(e.colleges.filter((c) => c.recommended).every((c) => e.canApply(s, c.id, [])))
        if (id === 'pair') assert(e.crux.bars(s, e.colleges[s.goal.id]) && s.flags.parted != null)
        if (id === 'report') assert.equal(s.cruxDrop.left, 2)
        if (id === 'paper') assert(s.cruxMute)
      }
    }
})
test('줄기: 큰일이 없는 2학기에 네 걸음 이야기가 차례로 오고, 고른 것이 뒤의 글에 남는다', () => {
  for (const id of Object.keys(e.yarnKeys)) {
    const read = [0, 1, 2].map((i) => {
      const s = at(e.turnOf('초6-9'), 7)
      Object.assign(s, { affair: null, omen: null, nap: null, queue: [], affairs: {}, week: 1 })
      s.yarn = { id, step: 1, at: e.weekNo(s), how: [], told: null }
      const texts = []
      for (let step = 1; step <= 4; step++) {
        const item = { kind: 'story', id: `z2-${id}-${step}`, week: 1 }
        s.queue = [item]
        texts.push(e.openStory(s, item).text)
        assert(e.choose(s, item, i, 'me'), id + step)
        assert.equal(s.yarn.how[step - 1], i)
        assert(s.yarn.told.say)
      }
      return texts
    })
    for (const step of [1, 2, 3]) assert.equal(new Set(read.map((x) => x[step])).size, 3, `${id} ${step + 1}걸음: 앞에서 무엇을 골랐든 글이 같다`)
  }
})
test('통장: 세 달 넘게 마이너스면 사람 장면이 하나 오고, 다 갚은 달에 후련한 날이 한 번 온다', () => {
  const s = at(e.turnOf('초6-4'), 7)
  Object.assign(s, { affair: null, omen: null, nap: null, yarn: null, queue: [], week: 0, 현금: -120 })
  for (const id of ['z2-red-fee', 'z2-red-mart', 'z2-red-mate', 'z2-black', 'h-limit', 'h-broke', 'h-ring']) delete s.seen[id]
  s.streak.red = 2
  assert(!e.purseWeek(s), '두 달 만에 왔다')
  s.streak.red = 5
  for (let n = 0; n < 4 && !s.queue.length; n++) if (!e.purseWeek(s)) s.turn++
  assert(/^z2-red-/.test(s.queue[0]?.id))
  s.seen[s.queue[0].id] = s.turn
  Object.assign(s, { queue: [], turn: s.turn + 2, 현금: 40 })
  s.streak.red = 0
  for (let n = 0; n < 4 && !s.queue.length; n++) if (!e.purseWeek(s)) s.turn++
  assert.equal(s.queue[0]?.id, 'z2-black')
  s.seen['z2-black'] = s.turn
  s.queue = []
  assert(!e.purseWeek(s), '두 번 왔다')
})
test('박자: 옛 저장도 이어지고, 비어 있던 집에는 곧 고를 일이 선다', () => {
  const s = at(54, 7)
  for (const k of ['acted', 'acts', 'rung', 'rungAt', 'rungNews', 'examNews']) delete s[k]
  s.queue = []
  s.week = 1
  let found = null
  for (let n = 0; n < 6 && !found; n++) {
    e.weekTick(s)
    found = s.queue.find((q) => (q.week ?? 0) <= s.week && !e.passOf(s, q) && q.kind !== 'season')
    if (!found) s.queue = []
  }
  assert(found, '여섯 주가 지나도 고를 일이 없다')
})
test('박자: 큰돈이 들거나 마음이 크게 움직이는 일은 저절로 지나가지 않는다', () => {
  assert(!e.canPass(e.storyOf('b-shot')), '키 크는 주사')
  for (const story of e.storyBook().all.values())
    if (e.canPass(story)) for (const p of story.pick) assert(!e.readEffects(p.fx).some(([k, n]) => k === '현금' && n <= -40), story.id)
  const s = at(60, 5)
  let seen = 0
  for (const story of e.storyBook().all.values()) {
    if (!e.canPass(story)) continue
    const item = { kind: 'story', id: story.id, week: s.week },
      way = e.passOf(s, item)
    if (way?.pick == null) continue
    seen++
    const chips = e.openStory(s, item).picks.find((p) => p.i === way.pick).chips
    for (const c of chips) assert(c.key === '현금' ? c.n >= -50 : e.stirOf([c.key, c.n]) < 8, `${story.id} ${c.key} ${c.n}`)
  }
  assert(seen > 60, String(seen))
})
test('박자: 붐비는 달에서는 다음 달에 와도 되는 이야기만 다음 달로 옮긴다', () => {
  const s = at(88, 3),
    ids = [...e.storyBook().all.values()].filter((x) => !x.at && !x.day && x.week == null && !x.months && !x.crisis && x.from && x.to && !e.canPass(x) && e.turnOf(x.from) <= 88 && e.turnOf(x.to) > 90).slice(0, 5).map((x) => x.id)
  Object.assign(s, { affair: null, due: [], queue: ids.map((id) => ({ kind: 'story', id, week: null })) })
  s.queue.push({ kind: 'rush', week: 1 })
  e.thinMonth(s, '')
  assert.equal(s.queue.length, 3)
  assert(s.queue.some((q) => q.kind === 'rush'))
  assert.equal(s.due.length, 3)
  assert(s.due.every((d) => d.turn === 89))
})
test('박자: 가라앉았던 새벽 폰이 다시 온 주에는 신난 이야기가 뒤로 물러난다', () => {
  const s = at(79, 4, { girl: 0 })
  s.queue = [{ kind: 'story', id: 'c-jacket', week: 2 }]
  s.week = 1
  s.omen = s.affair = null
  s.nap = { id: 'night', from: e.weekNo(s) - 20, last: e.weekNo(s) - 12, at: e.weekNo(s) - 10, until: e.weekNo(s) - 1, heat: 44, first: 50, peak: 60, step: 2, count: 2, told: {}, shape: 'again' }
  e.affairWeek(s)
  assert.equal(s.affair?.id, 'night')
  assert(!s.queue.some((q) => q.id === 'c-jacket'), '큰일이 한창인데 끼어들었다')
})
test('박자: 멈추지 않는 시험도 점수가 흐르는 줄로 나오고, 배치표 자리가 바뀌면 까닭이 나온다', () => {
  let sat = 0,
    told = 0,
    moved = 0
  for (const i of [1, 2]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      policy = e.autoPolicy('balance', { lent: null, pass: true })
    let was = null
    while (s.turn < 116) {
      const item = e.current(s)
      if (item) {
        e.autoItem(s, item, policy)
        continue
      }
      const beat = e.weekTick(s)
      sat += beat.slips.filter((x) => x.kind === 'exam' && !/모의/.test(x.name)).length
      for (const l of beat.lines) {
        if (l.marks != null) {
          told++
          assert(/\d+점/.test(l.text) && !flaws(l.text).length, l.text)
        }
        if (l.rung != null) {
          moved++
          assert(/서 /.test(l.text) && !flaws(l.text).length && !/까닭|undefined/.test(l.text), l.text)
          assert.equal(e.ladder(s).now, l.rung, '말한 자리와 배치표가 다르다')
        }
      }
      // 배치표의 자리는 달이 바뀔 때만 옮겨 간다.
      if (s.rung == null) continue
      const now = e.ladder(s).now
      if (was != null && now !== was) assert.equal(s.week, 0, `${e.stamp(s)} ${s.week}`)
      was = now
    }
  }
  assert(sat > 10 && told >= sat - 1, `${sat}번 봤는데 ${told}번 나왔다`)
  assert(moved > 1, String(moved))
})
// 앨범에 지난 집의 기록이 있는 것처럼 꾸미고 결말 하나를 만든다. 엔진만 읽는 시험에는 앨범이 없다.
function endingAfter(shelf, s, id = -1) {
  const was = globalThis.read
  globalThis.archiveKey = 'kipsi-album-2'
  globalThis.read = (k, def) => (k === 'kipsi-album-2' ? shelf : def)
  try {
    return e.epilogue(s, id)
  } finally {
    globalThis.read = was
    delete globalThis.archiveKey
  }
}
const homeText = (r) => [r.scene, r.before, r.since, r.ten.me, r.ten.kid].filter(Boolean).join(' ').split(/(?<=[.!?”])\s+/)
const overlap = (a, b) => {
  const had = new Set(b),
    size = (l) => l.reduce((n, t) => n + t.length, 0)
  return size(a.filter((t) => had.has(t))) / size(a)
}
test('결말: 같은 이름의 결말을 내리 세 번 받아도 우리 집 글이 절반 넘게 겹치지 않고, 옛 기록(told 없음)이 있어도 다른 글이 온다', () => {
  // 이름이 같아야 글만 견줄 수 있다.
  const s = copy(at(119, 5, { name: '하람' })),
    ends = []
  // 8년을 산 집에는 겪은 큰일과 자주 고른 방식이 있다.
  Object.assign(s, { offers: [], registered: -1, affairs: { cut: 'good', night: 'bad', floor: 'good' }, style: { 함께: 40, 묻기: 30, 돈: 12 } })
  for (let i = 0; i < 3; i++) {
    const z = Object.assign(copy(s), { seed: s.seed + i })
    ends.push(endingAfter(ends, z))
  }
  assert.equal(new Set(ends.map((r) => r.tie)).size, 1, '세 집의 결말이 달라서 견줄 수 없다')
  for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) assert(overlap(homeText(ends[b]), homeText(ends[a])) <= 0.5, homeText(ends[b]).join(' '))
  const old = structuredClone(ends[0])
  for (const k of ['told', 'since', 'before']) delete old[k]
  assert.notEqual(endingAfter([old], copy(s)).scene, e.tell(s, e.endings[old.tie][1]), '옛 기록이 받은 글이 또 왔다')
  // 남의 저장에서 온 이상한 값에도 멈추지 않는다.
  assert(endingAfter([{ tie: 'home', told: 'x' }, null, {}], copy(s)).scene)
})
test('결말: 열여섯 결말마다 처음 집의 다른 글, 둘째 집의 글, 다음 세대 집의 글이 있고 어느 것도 이름표가 남지 않는다', () => {
  const H = e.homeLater,
    ties = Object.keys(e.endings)
  for (const book of [H.again, H.second, H.grownUp]) same(Object.keys(book).sort(), [...ties].sort())
  // 큰일이 새로 생기면 결말의 한 줄도 같이 적어야 한다.
  same(Object.keys(e.affairs).filter((id) => !H.affair[id]?.good || !H.affair[id]?.bad), [])
  const first = at(119, 5, { name: '하람' }),
    r = endingAfter([], copy(first))
  const homes = [first]
  let up = r
  for (const girl of [0, 1]) {
    const z = Object.assign(e.heir.family({ ...up, money: { cash: 100, debt: 0 } }, { girl }), { turn: 119 })
    homes.push(z)
    up = endingAfter([], copy(z))
  }
  for (const s of homes)
    for (const tie of ties)
      for (const mine of [0, 1]) {
        const far = ['trophy', 'distance'].includes(tie),
          z = Object.assign(copy(s), { seed: s.seed + mine, affairs: Object.fromEntries(Object.keys(e.affairs).map((id) => [id, mine ? 'good' : 'bad'])) }),
          v = H.page(z, { m: { self: 60 }, tie, cold: far, c: e.colleges[0], home: { hobby: () => 0.2 }, first: { text: e.endings[tie][1], place: '' }, ahead: '' }),
          text = [v.scene, v.before, v.since, v.me, v.kid].join(' ')
        assert(!/[{}]|undefined|이\/가|은\/는/.test(text) && !flaws(text).length, text)
        if (['twohomes', 'sameroof'].includes(tie)) assert(!v.since.includes(e.tell(z, '{짝}')), '따로 지내는 집인데 ' + v.since)
      }
})
test('이어짐: 네 번째, 다섯 번째 집까지 끊기지 않고, 나 자신이 형제로 적히지 않고, 부모 이름을 아이한테 안 권한다', () => {
  let s = at(119, 5, { name: '하람' })
  const kinds = []
  for (let n = 2; n <= 6; n++) {
    s.round = n - 1
    const r = { ...endingAfter([], copy(s)), money: { cash: 300, debt: 100 } },
      z = e.heir.family(r, { girl: n % 2 }),
      me = s.elder?.kind === 'next' ? s.elder.name : ''
    kinds.push(z.elder.kind)
    assert.equal(z.elder.round, n - 1)
    assert(e.heir.check(structuredClone(z.elder)), '넣은 저장에서 이어짐이 끊긴다')
    if (z.elder.kind === 'second') {
      assert.equal(z.elder.sib, null, '부모가 첫째의 형제로 적혔다')
      assert.equal(z.elder.own, me)
    } else assert.equal(z.elder.sib.name, s.elder.name)
    if (me) assert.notEqual(z.name, me)
    s = Object.assign(z, { turn: 119 })
  }
  same(kinds, ['second', 'next', 'second', 'next', 'second'])
  // 5.0 을 만드는 동안의 네 번째 집에는 나 자신이 형제로 적혀 있다.
  const wrong = { ...structuredClone(s.elder), sib: { name: '하람', girl: 1 } }
  assert.equal(e.heir.check(wrong).sib, null)
})
test('원서: 보통 해에는 작년 선 이름표를 그대로 쓰고, 지원자가 몰리거나 준 해에는 그해 붙는 비율로 다시 붙인다', () => {
  const s = graduate(),
    all = e.colleges.filter((c) => !c.special)
  let moved = 0,
    calm = 0
  for (const id of all.map((c) => e.colleges.indexOf(c)).slice(0, 60)) {
    const c = e.colleges[id],
      now = e.fitThisYear(s, c, 3, null)
    if (!e.tideNews(s) && !e.quietAt(s, c)) {
      assert.equal(now, null)
      calm++
      continue
    }
    moved++
    assert(now.odds >= 0 && now.odds <= 1 && now.level >= 0 && now.level <= 3)
    near(now.odds, e.riskIn(s, [[c, 3, null]]).many)
    assert.equal(now.level, Math.min(e.fitOdds.filter((p) => now.odds >= p).length, e.floorCap(null)))
  }
  assert.equal(moved + calm, Math.min(60, all.length))
})
// 고를 일이 비던 달의 이야기(stories-u.js)
test('빈 달 이야기: 스물여덟 편이 모두 멈춰서 고르는 일이고, 고른 보기마다 뒤에 흐르는 줄이나 뒷이야기가 있다', () => {
  const own = e.storiesU.filter((x) => !x.chain),
    backs = e.storiesU.filter((x) => x.chain)
  assert(own.length >= 28 && backs.length >= 5, `${own.length}편, 뒷이야기 ${backs.length}편`)
  assert(own.filter((x) => e.turnOf(x.from) >= 96).length >= 14 && own.filter((x) => e.turnOf(x.from) < 96).length >= 14)
  for (const x of own) {
    assert(x.mine && x.pick.length === 3, x.id)
    x.pick.forEach((p, i) => assert(p.next || e.afterBook[x.id]?.[i], `${x.id} ${i + 1}번째 보기 뒤에 아무 일도 없다`))
  }
  for (const b of backs) assert(own.some((x) => x.pick.some((p) => p.next?.startsWith(b.id + ':'))) && e.soonLines.due[b.id]?.length === 2, b.id)
})
test('빈 달 이야기: 고른 일이 몇 달 뒤에 돌아오고, 그때가 언제였는지 달 수로 부른다', () => {
  const pick = (s, id, i) => {
    const item = { kind: 'story', id, week: s.week }
    s.queue = [item]
    e.choose(s, item, i)
  }
  // 수시를 안 쓰겠다는 집은 세 달 뒤 담임 선생님이 부르신다.
  const s = at(108, 7)
  pick(s, 'u-nosusi', 0)
  assert.equal(s.due.find((d) => d.id === 'u-nosusi-late')?.turn, 111)
  // 6월에 정한 원서 여섯 장은 원서를 쓰기 바로 전에 다시 나온다.
  const z = at(111, 7)
  pick(z, 'u-june', 0)
  const x = z.after.find((r) => r.id === 'u-june')
  assert(x && x.at - x.from >= 10, '두 달도 안 돼서 돌아온다')
  z.after = [{ ...x, at: e.weekNo(z), from: e.weekNo(z) - 11 }]
  z.hush = 0
  z.affair = null
  const line = e.afterLine(z)
  assert(line?.text.includes('냉장고'), JSON.stringify(line))
  assert.equal(line.ago, '세 달 전')
  // 밤에 차 안에서 말을 기다렸는데 안 통한 집에는 그 일에 맞는 줄이 온다.
  const row = e.afterBook['u-nightcar'][0]
  assert.notEqual(row.t({ flags: {} }), row.t({ flags: { 'u-carquiet': true } }))
  // 두 달 전에 고친 과목 이름은 성적이 바뀌어도 그대로다.
  const f = at(100, 7)
  pick(f, 'u-fake', 2)
  const said = f.flags.fakeSubject,
    text = e.storyOf('u-fake-true').text
  assert(said && text(f).includes(said + ' 성적표'))
  assert(!/undefined/.test(text({ flags: {} })))
})
test('처음 만났을 때와 견준 줄은 되풀이되지 않고, 우리 둘을 챙긴 계절에는 짝이 집안일을 맡는다', () => {
  const live = (seed, role, girl = 1) => {
    const s = e.startFamily({ name: '하람', girl, mom: 1 }, seed),
      policy = { ...e.plainPolicy, season: () => ({ dir: 'balance', role }) },
      rows = [],
      lines = []
    while (s.turn < 108) {
      const item = e.current(s)
      if (item?.kind === 'season') {
        const r = e.backThen.row(s)
        if (r) rows.push({ ...r, turn: s.turn })
      }
      if (item) e.autoItem(s, item, policy)
      else for (const l of e.weekTick(s).lines) lines.push({ turn: s.turn, text: l.text })
    }
    return { s, rows, lines }
  }
  let then = 0,
    done = 0,
    helped = 0
  for (const seed of [11, 12, 13, 14]) {
    const us = live(seed, 'us', seed % 2),
      near = live(seed, 'near', seed % 2)
    for (const { rows } of [us, near]) {
      const text = rows.map((r) => r.text)
      assert.equal(new Set(text).size, text.length, '같은 줄이 두 번 나왔다')
      for (const r of rows) assert(!flaws(r.text + ' ' + r.label).length && !/undefined|NaN/.test(JSON.stringify(r)), JSON.stringify(r))
    }
    then += near.rows.filter((r) => r.kind === 'then').length
    assert(!near.rows.some((r) => r.kind === 'favor'), '안 챙겼는데 짝이 집안일을 맡았다')
    done += us.rows.filter((r) => r.kind === 'favor').length
    helped += e.afterBook.favor.filter((r) => us.lines.some((l) => l.text === e.tell(us.s, r.t))).length
  }
  assert(then >= 8, `네 집에서 ${then}번 견줬다`)
  assert(done >= 8, `네 집에서 짝이 ${done}번 맡았다`)
  assert(helped >= done * 0.4, `맡은 ${done}번 가운데 ${helped}번만 흐르는 줄로 돌아왔다`)
  // 첫 실력을 안 적어 둔 옛 저장도 그대로 이어진다.
  const old = e.startFamily({ name: '하람', girl: 0, mom: 1 }, 15)
  delete old.flags.first
  while (old.turn < 60) {
    const item = e.current(old)
    item ? e.autoItem(old, item, e.plainPolicy) : e.weekTick(old)
  }
  assert.notEqual(e.backThen.row(old)?.kind, 'then')
})
test('아들은 교복을 맞추기 전 겨울에 안경 맞춘 이야기가 꼭 나오고, 딸에게는 안 온다', () => {
  for (const seed of [21, 22, 23, 24, 25, 26])
    for (const girl of [0, 1]) {
      const s = e.startFamily({ name: '하람', girl, mom: 1 }, seed),
        text = e.tell(s, e.backThen.specs.t)
      let told = 0
      while (s.turn < 48 && e.current(s)?.kind !== 'uniform') {
        const item = e.current(s)
        if (item) e.autoItem(s, item, e.plainPolicy)
        else told += e.weekTick(s).lines.filter((l) => l.text === text).length
      }
      assert.equal(told, girl ? 0 : 1, `${seed}번 집 ${girl ? '딸' : '아들'} ${told}번`)
    }
})
test('첫 시험과 견준 말은 한 학년에 한 번이고 점수가 아니라 평균과의 차이로 적는다', () => {
  const s = { marksLog: [{ turn: 55, mean: 70, avg: 72 }], flags: {} }
  const say = (turn, mean, avg) => e.backThen.exam(s, { turn, mean, avg })
  assert.equal(say(55, 70, 72), '')
  assert.equal(say(61, 71, 72), '', '조금 오른 것까지 말하지 않는다')
  assert.equal(say(61, 78, 72), '중1 첫 시험 평균은 전교 평균보다 2점 낮았어요. 이번에는 6점 높아요.')
  assert.equal(say(61, 78, 72), '중1 첫 시험 평균은 전교 평균보다 2점 낮았어요. 이번에는 6점 높아요.', '화면을 다시 열어도 그대로다')
  assert.equal(say(64, 80, 72), '')
  assert(say(73, 80, 72))
})
test('발표가 막힌 자리: 아이 성향과 사이에 따라 통하는 것이 다르고, 아는 만큼만 단서가 나온다', () => {
  const y = e.yearDays
  const kid = (temper, 신뢰 = 65, turn = 55) => {
    const s = at(turn, 7)
    Object.assign(s.temper, temper)
    return Object.assign(s, { 신뢰, known: {} })
  }
  const went = (s) => y.cares.map((c) => y.careTold(s, c.key).went).join()
  assert.equal(went(kid({ social: true, order: false })), 'hit,so,miss')
  assert.equal(went(kid({ social: true, order: true })), 'so,hit,miss')
  assert.equal(went(kid({ social: false, order: true })), 'miss,miss,hit')
  assert.equal(went(kid({ social: true, order: true }, 30)), 'miss,miss,hit')
  const s = kid({ social: false })
  assert.equal(y.careClue(s), '')
  s.known.나서기 = -1
  assert(y.careClue(s) && y.careAuto(s) === 'away')
  for (const turn of [55, 91])
    for (const act of e.stageDayOf({ turn }).acts)
      for (let seed = 0; seed < 8; seed++) same(flaws(y.talkScene(Object.assign(kid({}, 65, turn), { seed }), act)), [])
  for (const mood of [kid({ social: true, order: false }), kid({ social: true, order: true }), s])
    for (const c of y.cares) {
      const r = y.careTold(mood, c.key)
      same(flaws(r.now + r.later), [])
    }
})
test('친구 이름: 새 집에서는 우리 아이와 첫 글자가 다르고, 옛 저장에서는 부르던 이름 그대로다', () => {
  for (const [name, girl] of [['채은', 1], ['지우', 0], ['하윤', 1], ['민서', 0], ['서준', 0], ['유진', 1], ['건우', 0]])
    for (let seed = 0; seed < 40; seed++) {
      const s = e.makeFamily({ name, girl }, seed)
      s.turn = 60
      const names = () => ['친구이름', '옛친구', '그애이름', '이웃이름'].map((tag) => e.tell(s, `{${tag}}`))
      const before = names()
      assert(before.every((n) => n && n[0] !== name[0]), name + ' ' + before)
      s.flags.newSchool = 40
      s.flags.parted = 50
      s.flags.moved = 45
      assert(names().every((n) => n && n[0] !== name[0]), name + ' ' + names())
      const old = e.makeFamily({ name, girl }, seed)
      delete old.flags.names
      const was = e.tell(old, '{친구이름}')
      assert.equal(e.tell(e.mendSave(JSON.parse(JSON.stringify(old))), '{친구이름}'), was)
    }
})
test('중국집 그림은 등록한 뒤에, 중국집에 간 글에만 쓴다', () => {
  const c = castingRoom(),
    at = (text, has) => c.placeOf({ place: 'snack', text }, {}, (n) => has && n === 'noodles')
  assert.equal(at('중국집에서 짬뽕을 먹었다.', true), 'noodles:1')
  assert.equal(at('중국집에서 짬뽕을 먹었다.', false), 'snack')
  assert.equal(at('중국집에 시켜서 늦게 먹었다.', true), 'snack')
})

// ── 큰일의 네 가지 꼴 ──
// 시간과 다투는 일, 편이 갈리는 일, 아이가 스스로 푸는 일(engine/forms.js). 나머지는 까닭을 찾는 일이다.
const formHome = (id, n = 0) => {
  const s = suited(copy(at0), id, n)
  Object.assign(s, { affair: null, affairs: {}, affairEnd: undefined, queue: [{ kind: 'story', id: e.affairs[id].open, week: 1, affair: true }], due: [], week: 1 })
  return s
}
// 적힌 차례로 i 번째 보기를 고른다.
const takePick = (s, i) => e.choose(s, e.current(s), i)
test('큰일의 꼴: 네 꼴이 다 있고, 꼴이 있는 일은 보기마다 무엇이 되는지 적혀 있다', () => {
  const count = { why: 0, clock: 0, side: 0, wait: 0 }
  for (const { id, def } of bigOnes) {
    count[def.form || 'why']++
    if (!def.form) continue
    for (const page of [def.open, ...def.beats.map((b) => b.id), ...def.extra]) {
      const story = e.storyOf(page)
      assert(story, `${id}: ${page} 가 없다`)
      story.pick.forEach((_, i) => assert(e.bigForms.markOf(page, i) !== null || def.form !== 'clock', `${page} ${i + 1}번째 보기에 며칠인지 안 적었다`))
      assert(story.pick.some((_, i) => e.bigForms.markOf(page, i) != null), `${page}: 꼴의 표시가 하나도 없다`)
    }
  }
  assert(Object.values(count).every((n) => n >= 5), JSON.stringify(count))
})
test('큰일의 꼴: 시간과 다투는 일은 고른 만큼 날이 줄고, 할 일을 다 하면 넘기고 날이 다 가면 못 넘긴다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.form === 'clock')) {
    const s = formHome(id),
      view = e.openStory(s, e.current(s)),
      p = view.picks.find((v) => v.form.does.length),
      r = takePick(s, p.i)
    assert.equal(s.affair.days, def.way.days - p.form.d, id)
    same([r.affair.step.days, r.affair.step.have], [s.affair.days, s.affair.got.length], id)
    // 할 일마다 그 일이 되는 보기가 어딘가에는 있다. 마지막 날에는 무엇이 남았든 할 수 있다.
    for (const [n] of def.way.todo.entries()) {
      const z = copy(s)
      z.affair.got = def.way.todo.map((_, k) => k).filter((k) => k !== n)
      z.affair.days = 1
      z.queue = [{ kind: 'story', id: def.way.last, week: 1, affair: true }]
      const last = e.openStory(z, e.current(z))
      assert.equal(last.picks.filter((v) => v.form.does.length === 1).length, 2, `${id} 마지막 날`)
      takePick(z, last.picks.find((v) => v.form.does.length).i)
      assert.equal(z.affair.got.length, def.way.todo.length, id)
    }
    const good = copy(s),
      late = copy(s)
    Object.assign(good.affair, { got: def.way.todo.map((_, k) => k), last: 0 })
    Object.assign(late.affair, { got: [], days: 0, last: 0 })
    for (const z of [good, late]) {
      z.queue = []
      e.affairWeek(z)
    }
    same([good.queue[0]?.id, late.queue[0]?.id], [def.good, def.bad], id)
  }
})
test('큰일의 꼴: 다른 일이나 시험 때문에 이야기가 못 온 주에는 마감까지 남은 날이 안 준다', () => {
  for (const { id } of bigOnes.filter((b) => b.def.form === 'clock')) {
    const s = formHome(id)
    takePick(s, 0)
    s.affair.from = s.affair.last = e.weekNo(s) - 1
    s.queue = [{ kind: 'report', week: s.week }]
    s.stops = []
    const busy = copy(s),
      free = copy(s)
    free.queue = []
    e.affairWeek(busy)
    e.affairWeek(free)
    same([busy.affair.days, free.affair.days], [s.affair.days, Math.max(0, s.affair.days - 7)], id)
    // 두 주나 밀렸으면 다른 일이 있어도 온다.
    const late = copy(s)
    late.affair.from = late.affair.last = e.weekNo(s) - 2
    e.affairWeek(late)
    assert.ok(late.queue.some((q) => q.affair), id)
  }
})
test('큰일의 꼴: 큰일이 벌어진 동안 고른 다른 이야기는 그 큰일을 움직이지 않는다', () => {
  for (const form of ['clock', 'side', 'wait']) {
    const s = formHome(bigOnes.find((b) => b.def.form === form).id)
    takePick(s, 0)
    s.affair.last -= 3
    const was = JSON.stringify(s.affair)
    s.queue = [{ kind: 'story', id: 'b-door', week: s.week }]
    assert.equal(takePick(s, 0).affair, null, form)
    assert.equal(JSON.stringify(s.affair), was, form)
  }
})
test('큰일의 꼴: 한쪽 말만 들으면 다른 쪽이 서운해하고, 그 사람이 찾아온다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.form === 'side')) {
    const s = formHome(id)
    let to = null
    const view = e.openStory(s, e.current(s))
    to = view.picks.find((v) => v.form.to === 0 || v.form.to === 1)
    takePick(s, to.i)
    const other = 1 - to.form.to
    assert.equal(s.affair.sore[other], 1, id)
    const quiet = copy(s)
    quiet.affair.sore = [0, 0]
    assert(e.bigForms.drift(s) > e.bigForms.drift(quiet), id + ': 서운한 사람이 있어도 똑같다')
    s.queue = []
    s.affair.last = 0
    s.affair.from = e.weekNo(s) - 3
    s.affair.heat = 60
    e.affairWeek(s)
    assert.equal(s.queue[0]?.id, def.way.hurt[other], id)
    takePick(s, 1)
    same(s.affair.sore, [0, 0], id + ': 둘 다 챙겼는데 안 풀렸다')
  }
})
test('큰일의 꼴: 맡기면 덜 잦아들지만 아이 힘이 자라고, 내가 나서면 많이 잦아들지만 아이 힘이 준다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.form === 'wait')) {
    const s = formHome(id)
    takePick(s, 0)
    const own = e.storyOf(def.way.own)
    Object.assign(s.affair, { grow: 2, heat: 50, last: 0 })
    const heat = (z, i) => e.pickNow(z, own, own.pick[i]).heat
    assert(heat(s, 0) < 0 && heat(s, 0) > own.pick[0].heat, id)
    assert(heat(s, 2) < own.pick[2].heat, id)
    const hard = copy(s)
    hard.affair.heat = e.bigForms.tooMuch + 4
    assert(heat(hard, 0) > 0, id + ': 너무 힘든데도 맡기면 낫는다')
    s.queue = []
    e.affairWeek(s)
    assert.equal(s.queue[0]?.id, def.way.own, id + ': 힘이 자랐는데 스스로 해 보지 않는다')
    const mine = copy(s)
    takePick(s, 0)
    takePick(mine, 2)
    same([s.affair.grow, mine.affair.grow], [3, 1], id)
    assert(e.bigForms.drift(s) < e.bigForms.drift(mine), id)
    // 지금 나서기는 한 번만 된다.
    const was = mine.affair.heat
    assert(e.bigForms.stepIn(mine).text)
    assert(mine.affair.heat < was && e.bigForms.stepIn(mine) === null, id)
  }
})
test('큰일의 꼴: 꼴을 적기 전에 시작한 큰일은 까닭을 찾는 일로 이어지고 끝난다', () => {
  for (const { id, def } of bigOnes.filter((b) => b.def.form)) {
    const s = suited(copy(at0), id)
    Object.assign(s, { queue: [], due: [], affairs: {}, affair: { id, from: e.weekNo(s) - 6, last: e.weekNo(s) - 3, heat: 58, first: 60, peak: 66, step: 1, shape: 'deep', count: 1, clues: ['하나'] } })
    const view = e.openStory(s, { kind: 'story', id: def.beats[0].id, week: 1, affair: true })
    assert(view.look === null && view.picks.every((p) => !p.form), id)
    e.fastForward(s, s.turn + 9, e.plainPolicy)
    assert(!s.affair || s.affair.id !== id, id + ': 끝나지 않았다')
    assert(['good', 'bad', 'moved', 'gone'].includes(s.affairs[id]) || s.nap?.id === id, `${id} ${s.affairs[id]}`)
  }
})
test('큰일의 꼴: 한 집에서 이어서 오는 큰일은 거의 꼴이 다르고, 앞의 두 아이가 겪은 큰일은 셋째 아이에게 드물게 온다', () => {
  const form = (p) => e.affairs[p.id].form || 'why'
  let near = 0,
    pairs = 0,
    again = 0,
    all = 0
  for (const { s, plan } of calendars) {
    plan.forEach((p, i) => i && (pairs++, (near += form(p) === form(plan[i - 1]))))
    assert(new Set(plan.map(form)).size >= 3, plan.map((p) => p.id).join())
    // 두 번 키운 집. 셋째 아이의 달력을 뽑는다.
    const second = copy(s)
    second.flags.met = plan.map((p) => e.affairs[p.id].open)
    second.seed = (s.seed || 1) + 7
    const two = e.planAffairs(second),
      third = copy(second)
    third.flags.met = [...second.flags.met, ...two.map((p) => e.affairs[p.id].open)]
    const list = e.planAffairs(third),
      old = list.filter((p) => third.flags.met.includes(e.affairs[p.id].open))
    all += list.length
    again += old.length
  }
  assert(near / pairs < 0.25, `꼴이 같은 일이 이어서 온 자리 ${Math.round((near / pairs) * 100)}%`)
  assert(again / all < 0.12, `셋째 아이에게 또 온 일 ${Math.round((again / all) * 100)}%`)
})
// 고르기 전에 보이는 것(calendar.js 의 veiled, hideMood, halfWay, staleNow 와 tools/one_answer.mjs)
test('물음표: 아이 마음만 한 이야기에 하나까지 가리고, 돈과 점수와 피곤함과 배우자는 늘 보이고, 알고 나면 화살표가 보인다', () => {
  const s = e.startFamily({ diff: 1, name: '하람' }, 4242)
  Object.assign(s, { 현금: 1500, turn: 60, known: {}, natures: {} })
  const mood = ['신뢰', '열정', '스트레스', '성실', '집중', '자율', '친구']
  let seen = 0
  for (const [id, story] of e.storyBook().all) {
    const view = e.openStory(s, { kind: 'story', id }),
      hid = view?.picks.filter((p) => p.hidden) || []
    assert(hid.length <= 1, id + ': 물음표가 둘 이상이다')
    if (!hid.length) continue
    seen++
    const [p] = hid,
      mark = story.pick[p.i].mark
    assert((p.hidden.chips.length || story.pick[p.i].miss) && p.hidden.chips.every((c) => mood.includes(c.key)), id + ' ' + p.hidden.chips.map((c) => c.key))
    assert(p.hidden.say.startsWith('하람이가') && !p.chips.some((c) => c.key === '신뢰' || c.key === '열정'), id)
    s.known = { [mark]: 1 }
    const open = e.openStory(s, { kind: 'story', id }).picks.find((q) => q.i === p.i)
    assert(!open.hidden, id + ': 알고 나서도 물음표다')
    s.known = {}
  }
  assert(seen > 150, '물음표가 나오는 이야기 ' + seen)
  // 새로 시작한 첫 달에는 가리지 않는다. 보는 법부터 익혀야 한다.
  s.turn = 24
  assert(!e.openStory(s, { kind: 'story', id: 's-fan' }).picks.some((p) => p.hidden))
})
test('물음표를 고르면 좋아하는지 알게 되고, 옛 저장도 그대로 이어지고, 같은 방식만 거듭하면 덜 와닿는다', () => {
  const start = () => Object.assign(e.startFamily({ diff: 1, name: '하람' }, 4242), { 현금: 1500, turn: 30, known: {}, natures: {}, 신뢰: 50, 열정: 50 })
  for (const social of [true, false]) {
    const s = start()
    s.temper.social = social
    // 5.0 앞의 저장에는 요즘 고른 방식이 안 적혀 있다.
    delete s.lately
    const item = ask(s, { id: 's-fan' }),
      p = e.openStory(s, item).picks.find((v) => v.hidden),
      r = e.choose(s, item, p.i)
    assert.equal(p.mark, '함께')
    assert(r.learned.guessed && r.learned.like === (social ? 1 : -1) && r.learned.about.need === 5, JSON.stringify(r.learned))
    same(s.lately, ['함께'])
    if (!social) continue
    const gain = (lately) => {
      const z = copy(s)
      z.lately = lately
      z.신뢰 = 50
      const it = ask(z, { id: 's-fan' }),
        view = e.openStory(z, it).picks.find((v) => v.i === p.i)
      assert.equal(!!view.stale, lately.length > 1)
      const done = e.choose(z, it, p.i)
      assert.equal(done.causes[0].by, lately.length > 1 ? 'stale' : 'like')
      return z.신뢰
    }
    assert(gain(['돈']) > gain(['함께', '돈', '함께']), '거듭해도 덜 와닿지 않는다')
  }
})
test('고르기 전에 답이 보이는 이야기: 보통 집에서 스물에 하나를 넘지 않고, 보기 둘이 똑같은 이야기는 없다', () => {
  const s = e.startFamily({ diff: 1, name: '하람' }, 4242)
  Object.assign(s, { 현금: 1500, turn: 60 })
  const found = { 답: [], 기움: [], 같음: [] }
  let all = 0
  for (const [id, story] of e.storyBook().all) {
    // 이 파일의 앞쪽 시험이 지어 넣은 이야기는 뺀다.
    if (e.isLight(story) || id.startsWith('test-')) continue
    const view = e.openStory(s, { kind: 'story', id })
    if (!view) continue
    all++
    found[verdict(view)]?.push(id)
  }
  same(found.같음, [], '똑같은 보기')
  assert(found.답.length <= 1, '답이 보인다: ' + found.답)
  assert(found.기움.length < all * 0.05, `기운 이야기 ${found.기움.length}편: ${found.기움}`)
})
test('힘든 때: 기말고사에서 점수가 크게 오른 아이한테는 첫 시험 충격이 오지 않는다', () => {
  const first = e.spells.first.if
  assert(first({ marksLog: [] }), '첫 중간고사 뒤에는 올 수 있어야 한다')
  assert(first({ marksLog: [{ diff: 13 }, { diff: -2 }] }))
  assert(!first({ marksLog: [{ diff: -2 }, { diff: 13 }] }))
})
test('결말: 수시에 다 떨어지고 붙은 집과 추가 합격 전화를 받은 집은 10년 뒤 장에 그 얘기가 남고, 다른 집은 남은 큰일이 온다', () => {
  const s = at(119, 5, { name: '하람' }),
    id = 0,
    end = (more) => endingAfter([], Object.assign(copy(s), { offers: [id], registered: id, admission: '정시', submissions: [{ group: '2028학년도 수시' }], affairs: { floor: 'good', notes: 'good', cut: 'bad' } }, more), id).ten.last
  assert(/추가 합격/.test(end({ outcomes: [{ id, result: '추가 합격' }] })))
  assert(/수시/.test(end({ outcomes: [{ id, result: '최초 합격' }] })))
  const other = end({ admission: '수시', outcomes: [{ id, result: '최초 합격' }] })
  assert(other && !/수시|추가 합격/.test(other) && !/[{}]/.test(other), other)
  // 옛 저장에는 결과표가 없을 수 있다.
  assert.equal(typeof end({ outcomes: undefined, submissions: undefined, affairs: {} }), 'string')
})
test('무대 신청서: 저녁마다 해 온 취미로 설 수 있는 집에서만 멈추고, 나머지는 아이가 적어 온다', () => {
  const live = (hobby) => {
    const s = e.fastForward(e.startFamily({ name: '하람', girl: 1 }, 31), 54)
    s.affair = null
    s.hush = 0
    s.history.forEach((h) => (h.board = (h.board || []).filter((k) => !k.startsWith('hobby:')).concat(hobby)))
    return s
  }
  const act = e.stageDayOf(live([])).acts.find((a) => a.hob)
  assert(e.stageEarned(live(['hobby:' + act.hob])), '해 온 취미로 설 수 있는데 저절로 지나간다')
  assert(!e.stageEarned(live([])), '해 온 것이 없는데 멈춘다')
})
test('부탁: 같은 사람이 같은 까닭으로 다시 말할 때는 지난번과 다른 말로 한다', () => {
  const s = e.startFamily({ name: '하람', girl: 1 }, 32),
    row = { who: 'teacher', key: 'stress', lv: 2, need: 8 },
    ask = () => globalThis.askTalk.near(s, row, { kind: 'close', got: 7, more: 1, left: 4, by: 1, can: 4, cut: 0 }).text
  assert.notEqual(ask(), ask())
})
test('은행사거리: 폰이 없는 아이는 남의 휴대폰으로 전화하고, 폰이 있는 아이는 제 휴대폰으로 한다', () => {
  const s = Object.assign(at(25, 5, { name: '하람' }), { area: 7 }),
    text = () => e.openStory(s, { kind: 'story', id: 'z-jung-bank' }).text
  assert(/빌려서/.test(text()) && !/배터리/.test(text()), text())
  s.flags.phone = true
  assert(/배터리/.test(text()), text())
})
test('거실 독서실: 공부해 보고 싶다던 아이한테 차려 주면 말을 들어준 것으로 센다', () => {
  const { glad } = e.onceDirs.find((d) => d.key === 'desk')
  assert.equal(glad({ wishDir: 'study' }), true)
  assert.equal(glad({ wishDir: 'like' }), false)
})
test('마지막 글 읽기: 눈치 줄은 그날 아이가 한 일을 지어내지 않고, 첫 시험을 지난번과 견주지 않는다', () => {
  const s = e.startFamily({ diff: 1, name: '하람' }, 4242)
  Object.assign(s, { turn: 60, known: {}, natures: {} })
  let good = 0,
    bad = 0
  // 결과 글과 성격이 어긋나는 보기를 책에서 찾아 실제로 골라 본다.
  for (const story of e.storyBook().all.values())
    for (const [i, p] of story.pick.entries()) {
      if (good > 40 && bad > 40) break
      const z = copy(s)
      if (!p.mark || !e.halfWay(z, story, p) || (typeof story.if === 'function' && !story.if(z))) continue
      const item = { kind: 'story', id: story.id, week: 0 }
      z.queue = [item]
      // 사이가 이미 좋은 집에서도 좋아한 날에 사이가 내려가거나 서운한 날에 올라가지 않는다.
      if (bad % 2) Object.assign(z, { 신뢰: 88, 열정: 88 })
      const r = e.choose(z, item, i)
      if (!r?.learned?.half) continue
      for (const [k, n] of r.causes[0].moved) assert(r.learned.nature || r.affair || (r.moved.find((m) => m[0] === k)?.[1] || 0) * n <= 0, story.id + ' ' + JSON.stringify([r.moved, r.causes]))
      r.learned.like > 0 ? good++ : bad++
      assert(r.learned.text.includes(r.learned.like > 0 ? '이번에는 안 통했지만' : '이번에는 괜찮았지만'), story.id + ' ' + r.learned.text)
    }
  assert(good > 5 && bad > 5, good + ' ' + bad)
  const rows = ['국어', '수학'].map((sub, k) => ({ sub, score: 70 + k * 9, diff: null })),
    line = e.examNewsLine(copy(s), { name: '1학기 중간고사', turn: 60, mean: 75, diff: null, rows })
  assert(!/지난번/.test(line.text) && /75점/.test(line.text), line.text)
})
// 봄과 고2 11월, 고3 1월의 이야기(stories-v.js)
test('봄 이야기: 열여섯 편이 모두 멈춰서 고르는 일이고, 고른 보기마다 뒤에 흐르는 줄이나 뒷이야기가 있다', () => {
  const own = e.storiesV.filter((x) => !x.chain),
    backs = e.storiesV.filter((x) => x.chain)
  assert(own.length >= 16 && backs.length >= 7, `${own.length}편, 뒷이야기 ${backs.length}편`)
  for (const x of e.storiesV) {
    assert(x.mine && x.pick.length === 3, x.id)
    x.pick.forEach((p, i) => assert(p.next || e.afterBook[x.id]?.[i], `${x.id} ${i + 1}번째 보기 뒤에 아무 일도 없다`))
  }
  for (const b of backs) assert(own.some((x) => x.pick.some((p) => p.next?.startsWith(b.id + ':'))) && e.soonLines.due[b.id]?.length === 2, b.id)
})
test('마지막 어린이날: 어느 집에나 초6 5월 첫째 주에 한 번 오고, 그날 고른 것이 고3 1월에 종이로 나온다', () => {
  for (const seed of [11, 12, 13]) {
    const s = at(38, seed)
    assert.deepEqual(e.scheduledTasks(s, 38).filter((q) => q.id === 'v-lastday').map((q) => q.week), [0])
    assert(!e.scheduledTasks(s, 26).concat(e.scheduledTasks(s, 50)).some((q) => q.id === 'v-lastday'))
  }
  const box = e.storyOf('v-box'),
    from = (flags) => box.text({ flags })
  const texts = [{ kidsRide: true }, { kidsOut: true }, { kidsHouse: true }, {}].map(from)
  assert.equal(new Set(texts).size, 4)
  assert(/입장권/.test(texts[0]) && /5월/.test(texts[3]))
  for (const p of box.pick) for (const flags of [{}, { kidsHouse: true, suneungNote: true }]) assert(!/undefined/.test(typeof p.then === 'function' ? p.then({ flags }) : p.then))
})
test('고3 1월: 붙은 집과 결과를 기다리는 집은 서로 다른 이야기를 하나씩 본다', () => {
  const s = Object.assign(at(118, 7), { sat: { mean: 60 }, offers: [], registered: null, submissions: [], junior: null }),
    may = (z) => ['v-box', 'v-busan'].filter((id) => e.storyOf(id).if(z))
  delete s.flags.hired
  assert.deepEqual(may(Object.assign(copy(s), { registered: 0 })), ['v-box'])
  assert.deepEqual(may(s), ['v-busan'])
  assert.deepEqual(may(Object.assign(copy(s), { flags: { ...s.flags, hired: true } })), [])
})
// 돈과 별, 사진(다듬기)
test('5만 원이 넘는 돈은 묻지 않고 나가지 않는다: 저절로 지나간 일과 흐르는 줄 모두', () => {
  for (let seed = 1; seed < 5; seed++) {
    const { options, seed: n } = familyOf(seed),
      s = e.startFamily(options, n),
      pol = policyOf('읽는 공부')
    for (let g = 0; s.turn < 100 && g < 6000 && !s.end; g++) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      const r = item.kind === 'story' && e.passOf(s, item)
      if (r) assert(!e.openStory(s, item).picks.find((p) => p.i === r.pick)?.chips.some((c) => c.key === '현금' && c.n < -5), item.id)
      e.autoItem(s, item, pol)
    }
  }
  // 흐르는 줄. 수술비는 날짜를 잡는 날 값을 듣고, 빚은 첫 안내문에 달마다 낼 돈이 적혀 있고, 밀린 월급은 쓴 돈이 아니라 못 받은 돈이다.
  const told = [118, 70, 100, 86, 57, 43, 36, 22],
    rows = [...e.feedLines, ...Object.values(e.affairs).flatMap((a) => a.lines || [])]
  for (const r of rows) {
    const n = +(typeof r.fx === 'string' && r.fx.match(/현금-(\d+)/)?.[1])
    assert(!(n > 5) || told.includes(n), r.fx + ' ' + (typeof r.t === 'string' ? r.t.slice(0, 40) : ''))
  }
})
test('보기의 돈: 약속에 달마다 드는 돈이 고르기 전에 보인다', () => {
  const s = at(60, 11),
    view = e.openStory(s, { kind: 'story', id: 'h-cup' }),
    i = view?.picks.find((p) => p.rule && p.ruleWon)
  assert(i && i.ruleWon === 6, JSON.stringify(view?.picks.map((p) => [p.rule, p.ruleWon])))
})
test('통장 안 줄이기: 이번 달에 써도 되는 돈을 넘기는 보기만 놓친다고 하고, 돈을 더 벌면 덜 놓친다', () => {
  const s = at(40, 5)
  Object.assign(s, { 현금: 1000, monthStart: 1000, meter: null, history: s.history.filter((h) => h.turn < 36) })
  s.asks = { y: 3, star: 0, list: [{ who: 'partner', key: 'even', lv: 2, need: 5 }], from: { cash: 1000, skills: [50, 50, 50, 50, 50, 50] } }
  const net = e.monthMoney(s).net,
    room = Math.max(0, Math.floor(net))
  if (net >= 0) {
    assert.equal(asks.slip(s, room), null)
    assert.equal(asks.slip(s, room + 1).room, room)
  } else assert.equal(asks.slip(s, 100), null, '벌써 못 채우는 달에는 보기를 탓하지 않는다')
  assert.equal(asks.slip(s, 0), null)
  const lost = (plan, price) => asks.leak(s, plan, price)
  assert(lost({ role: 'work' }) <= lost({ role: 'us' }))
  assert(lost({ role: 'work' }, 900) >= 1)
  const before = JSON.stringify(s)
  lost({ role: 'near' }, 30)
  assert.equal(JSON.stringify(s), before, '미리 세는 것은 집을 건드리지 않는다')
  s.asks.list[0].key = 'table'
  assert.equal(asks.slip(s, 500), null, '통장 부탁이 아니면 말하지 않는다')
})
test('정시 발표는 졸업식이 있는 주보다 늦게 온다', () => {
  const s = Object.assign(at(119, 7), { admission: '정시' })
  e.issueMonth(s)
  const all = s.queue.filter((q) => q.kind === 'decisions')
  assert(all.length && all.every((q) => q.week >= 1), JSON.stringify(all))
})
test('부탁받은 사진: 해마다 찍어 올 것이 다르고, 둘 다 찍으면 더 가까워진다', () => {
  const p = e.playDays,
    days = [[41, 'summer'], [65, 'summer'], [83, 'grad']].map(([turn, id]) => [at(turn, 9), id]),
    named = days.map(([s, id]) => p.wantsOf(s, id).list.map((w) => w.name).join())
  assert.equal(new Set(named).size, 3)
  for (const [s, id] of days) {
    const shot = (w) => ({ k: w.kinds[0], m: w.body ? 'b5' : 'kids', x: 0, y: 0 }),
      list = p.wantsOf(s, id).list,
      gain = (shots) => {
        const z = Object.assign(copy(s), { snaps: [], 신뢰: 40 })
        return [p.keep(z, { id, place: 'gate', title: '그날', shots }), z]
      }
    const [both, z] = gain(list.map(shot)),
      [none] = gain([{ k: 'yawn', m: 'sleepy', x: 0, y: 0 }])
    assert(both.moved.find(([k]) => k === '신뢰')[1] > (none.moved.find(([k]) => k === '신뢰')?.[1] || 0))
    assert.deepEqual(z.snaps[0].shots.map((v) => v.ask), list.map((w) => w.name))
    assert.notEqual(both.text, none.text)
  }
})
// ── 높은 자리의 셈 ──
test('높은 자리: 75 아래에서는 크게 오르고, 75를 넘으면 뚝 줄고, 90 위에서는 한 번에 2를 못 넘긴다. 내려갈 때는 그대로다', () => {
  const s = at(66),
    shift = (key, from, n) => ((s[key] = from), e.applyEffects(s, key + (n > 0 ? '+' : '') + n)[0][1])
  for (const key of ['신뢰', '부부', '열정', '자율', '성실', '집중', '친구']) {
    assert(shift(key, 55, 8) === 8 && shift(key, 66, 8) >= 6, `${key} 낮은 데서 ${shift(key, 66, 8)}`)
    assert(shift(key, 78, 8) < 5 && shift(key, 78, 8) >= 2, `${key} 78에서 ${shift(key, 78, 8)}`)
    assert(shift(key, 92, 8) < 2 && shift(key, 92, 8) > 0, `${key} 92에서 ${shift(key, 92, 8)}`)
    assert.equal(shift(key, 92, -8), -8)
    // 둘로 나눠 받아도 한 번에 받은 것과 비슷하다. 높은 데로 건너뛰는 길이 없다.
    s[key] = 72
    e.applyEffects(s, key + '+4')
    e.applyEffects(s, key + '+4')
    const twice = s[key]
    s[key] = 72
    e.applyEffects(s, key + '+8')
    assert(Math.abs(twice - s[key]) < 0.3, `${key} 두 번 ${twice}, 한 번 ${s[key]}`)
  }
})
test('높은 자리: 보기의 화살표가 가리킨 수와 실제로 움직인 수가 같다', () => {
  for (const from of [50, 70, 80, 88, 95])
    for (const n of [2, 5, 9]) {
      const s = Object.assign(at(66), { 신뢰: from, 자율: from, 열정: from }),
        story = tale(`high${from}-${n}`, { who: 'home', pick: [['올린다', { fx: `신뢰+${n} 스스로+${n} 의욕+${n}` }], ['둔다', {}]] }),
        item = ask(s, story),
        chips = e.openStory(s, item).picks.find((p) => p.i === 0).chips,
        was = e.snapshot(s)
      e.choose(s, item, 0)
      for (const c of chips) {
        const real = s[c.key] - was[c.key]
        assert(real > 0 && Math.abs(real - c.n) <= 0.6, `${c.key} ${from}에서 +${n}: 화살표 ${c.n}, 실제 ${real}`)
      }
    }
})
test('높은 자리: 안 챙기면 매주 내려오고, 챙기면 덜 내려오고, 사춘기에 더 내려온다. 75 아래에서는 셈이 그대로다', () => {
  for (const key of Object.keys(e.holdRate)) {
    const s = Object.assign(at(66), { role: 'info', dir: 'study', board: Array(7).fill('rest'), touch: {} })
    s[key] = 75
    assert.equal(e.letGo(s, key), 0)
    s[key] = 90
    const loose = e.letGo(s, key),
      cared = e.letGo({ ...s, role: key === '부부' ? 'us' : 'near', dir: 'like', board: ['self:1', 'self:0', 'family', 'family', 'hobby:2', 'hobby:2', 'rest'], touch: { [key]: e.weekNo(s) } }, key)
    assert(loose > 0.3 && cared > 0 && cared < loose / 2, `${key} 그냥 ${loose}, 챙기면 ${cared}`)
    assert(loose > e.letGo({ ...s, turn: 30 }, key), key + ': 사춘기에 더 내려온다')
    // 이 칸이 없던 저장
    delete s.touch
    assert(e.letGo(s, key) > 0)
  }
})
test('부부 사이: 우리 둘을 챙긴다만 고른 집보다 가족 저녁과 이야기에서도 챙긴 집이 더 오른다', () => {
  const grow = (more) => {
    const s = Object.assign(at(66), { 부부: 50, role: 'us', slides: {}, board: ['self:1', 'self:0', 'self:2', 'rest', 'rest', 'rest', 'rest'] }, more)
    for (let i = 0; i < 6; i++) {
      e.passWeek(s, false)
      s.week < 3 ? s.week++ : (s.turn++, (s.week = 0))
    }
    return s.부부 - 50
  }
  const card = grow({}),
    more = grow({ board: ['self:1', 'self:0', 'self:2', 'family', 'family', 'rest', 'rest'], touch: { 부부: 66 * 4 + 5 } })
  assert(more > card + 1, `카드만 ${card}, 더 챙기면 ${more}`)
})
test('높은 자리: 처음 올라선 주에 왜 조금씩만 오르는지 한 번 알려 준다', () => {
  const s = Object.assign(at(66), { 신뢰: 84, 피로: 30, 스트레스: 30, 친구: 60, 체력: 70, 현금: 900 }),
    said = e.edgeNote(s)
  assert(/사이가 요즘 참 좋다/.test(said.why) && said.whyTone === 'good' && !/[{}]/.test(said.why), JSON.stringify(said))
  s.week = 3
  assert(!e.edgeNote(s)?.why?.includes('사이가 요즘 참 좋다'), '같은 말을 또 한다')
})
test('배치표 불: 방금 본 시험이 크게 올랐으면 두 달은 불이 꺼졌다고 하지 않는다', () => {
  const told = (diff, ago) => {
    const s = Object.assign(at(98), { 정보: 60, lampTold: -9 })
    s.lamp = 9
    s.marksLog = [{ turn: 98 - ago, name: '중간고사', rows: [], diff }]
    e.checkLamps(s)
    return !!s.lampNews && s.lampNews.turn === 98
  }
  assert(!told(6, 1), '오른 다음 달에 불이 꺼졌다고 한다')
  assert(told(6, 3), '세 달이 지났는데도 말하지 않는다')
  assert(told(-4, 1), '떨어진 시험 뒤에는 바로 말한다')
})
test('원서를 다 낸 뒤에는 원서 종이를 고쳤다는 뒷줄이 안 나온다', () => {
  for (const line of e.afterBook['u-june']) {
    assert(line.if({ turn: 113, week: 3 }) && line.if({ turn: 114, week: 1 }), line.t)
    assert(!line.if({ turn: 114, week: 2 }) && !line.if({ turn: 115, week: 0 }), line.t)
  }
})
// 2월에 뒤집은 이름표에서 단짝과 반이 갈린 집과 같은 반이 된 집
const seated = (turn, same) => {
  const s = at(turn)
  s.klass = { turn, y: Math.floor(turn / 12), cls: 2, list: [{ who: 'buddy', name: e.buddyName(s), same, cls: same ? 2 : 5 }] }
  assert.equal(globalThis.klass.buddyIn(s)?.same, same)
  return s
}
test('반 배정: 단짝과 반이 갈린 해에는 옆자리 이야기에 다른 아이가 나오고, 한 반이어야 하는 줄과 큰일이 안 온다', () => {
  const far = seated(50, false),
    near = seated(50, true)
  assert.notEqual(e.tell(far, '{반친구}'), e.tell(far, '{친구}'))
  assert.equal(e.tell(near, '{반친구}'), e.tell(near, '{친구}'))
  for (const id of ['three', 'cut']) {
    assert(!e.affairs[id].when(far), id + ': 반이 갈렸는데 온다')
    assert(e.affairs[id].when(near), id + ': 한 반인데 안 온다')
  }
  const acts = [...new Set(e.feedLines.map((r) => r.act))].filter((act) => ['life', 'pal', 'play', 'study', 'rest'].includes(act))
  for (const act of acts)
    for (let i = 0; i < 40; i++) {
      const was = new Set(Object.keys(far.feed))
      if (!e.feedLine(far, act)) break
      const r = e.feedLines[Object.keys(far.feed).find((k) => !was.has(k))]
      if (r) assert(!(String(r.t).includes('{친구}') && r.place === 'classroom'), String(r.t))
    }
})
test('흐르는 줄: 새 판에서 줄 번호가 밀려도 본 줄이 다시 안 나오고, 번호만 적힌 옛 저장도 이어진다', () => {
  const s = at(50),
    first = e.feedLine(s, 'life'),
    i = Object.keys(s.feed)[0]
  assert(first && s.feedSaid[e.feedMark(e.feedLines[i])] === 50)
  // 번호가 다 밀린 저장: 글로 적어 둔 것만 믿는다
  const moved = Object.assign(copy(s), { feed: {} }),
    // 번호만 있던 저장
    old = copy(s)
  delete old.feedSaid
  for (const z of [moved, old])
    for (let n = 0; n < 60; n++) {
      const line = e.feedLine(z, 'life')
      if (!line) break
      assert.notEqual(line.text, first.text)
    }
  assert.equal(old.feedSaid[e.feedMark(e.feedLines[i])], 50)
})
test('흐르는 줄: 스마트폰이 없는 중학생이 카톡을 보냈다는 줄은 안 나온다', () => {
  const s = at(50)
  delete s.flags.phone
  assert(!e.on(s, 'phone'))
  for (const act of ['life', 'pal'])
    for (let n = 0; n < 80; n++) {
      const line = e.feedLine(s, act)
      if (!line) break
      if (!['meOnly', 'moms', 'partnerOnly'].includes(line.who)) assert(!new RegExp(s.name + '[^.]*(카톡|단톡방|이모티콘)').test(line.text) || /폰이 없|스마트폰 없/.test(line.text), line.text)
    }
})
test('하던 대로 고르기: 아이 의욕이 크게 꺾이는 보기를 알아서 고르지 않는다', () => {
  const s = at(50),
    pick = (i, n) => ({ i, say: String(i), mark: '묻기', like: 0, chips: [{ key: '열정', n }] })
  for (let id = 0; id < 20; id++) assert.equal(e.usualPick(s, { id: 'x' + id }, { picks: [pick(0, -6), pick(1, 1)] }).i, 1)
})
test('회장 선거: 새 학년에는 옛 상대가 아직 회장이라는 뒷줄이 안 나온다', () => {
  const rows = e.affairs.vote.wake.good.filter((r) => /회장/.test(String(r.t)) && /\{상대\}/.test(String(r.t)) && r.if)
  assert(rows.length)
  for (const r of rows) assert(!r.if({ ...at(50), affairEnd: 47 * 4, turn: 50 }), String(r.t))
})
test('졸업식: 초6에 단짝과 반이 갈린 집에서는 단짝이 같은 반 상을 받지 않는다', () => {
  const grad = e.storyOf('a-graduation'),
    all = (s) => e.tell(s, grad.text(s)) + e.tell(s, grad.pick[1].then(s))
  assert.match(all(seated(47, true)), /급식상을 받은/)
  for (const s of [seated(47, false), Object.assign(seated(47, false), { affair: { id: 'cut', heat: 30 } })]) {
    assert.doesNotMatch(all(s), /급식상/)
    assert.match(all(s), /다른 반인/)
  }
  // 반을 안 정한 옛 저장
  assert.match(all(at(47)), /급식상/)
})
test('큰일이 다 풀리기 전에는 앞뒤와 상관없는 신난 줄이 안 나온다', () => {
  const contest = e.feedLines.find((r) => /장기 자랑/.test(String(r.t)))
  assert(contest && e.sunny(contest), '장기 자랑에 나간 줄을 신난 줄로 보지 않는다')
  for (const heat of [70, 45, 34]) {
    const s = Object.assign(at(50), { affair: { id: 'skip', heat, from: 180, last: 190, used: [] } })
    s.seen['r-class'] = 25
    assert(e.affairLow(s))
    assert.equal(e.paths.line(s), null, heat + ': 친구들 소식이 끼어든다')
    for (const act of ['pal', 'life', 'friend', 'school', 'weekend'])
      for (let n = 0; n < 30; n++) {
        const was = new Set(Object.keys(s.feed))
        if (!e.feedLine(s, act)) break
        const r = e.feedLines[Object.keys(s.feed).find((k) => !was.has(k))]
        if (r) assert(!e.sunny(r), heat + ': ' + r.t)
      }
  }
  // 거의 풀린 뒤에는 다시 나온다.
  assert(!e.affairLow(Object.assign(at(50), { affair: { id: 'skip', heat: 20 } })))
})
test('배경: 글에 나온 자리가 따로 있는 줄은 거실 대신 그 자리를 보여 준다', () => {
  const casting = castingRoom(),
    look = (place, who, text, light = '') => casting.placeOf({ place, who, text, light, run: true }, { turn: 60, month: 6, now: 1, seed: 1 }, () => true),
    some = (place, who, text, light) => new Set(Array.from({ length: 40 }, (_, turn) => casting.placeOf({ place, who, text, light, run: true }, { turn, month: 6, now: 1, seed: 1 }, () => true)))
  assert.equal(look('living', 'me', '욕실 의자에 앉혀 놓고 머리를 감겨 줬다.'), 'house:8')
  assert.equal(look('living', 'me', '빨래가 다 되기를 20분이나 기다렸다.', 'day'), 'house:7')
  assert(some('living', 'couple', '주말에 누가 갈지를 두고 말다툼을 했다.', 'night').has('house:9'))
  assert(!some('living', 'couple', '거실에 앉아 주말에 누가 갈지를 두고 말다툼을 했다.', 'night').has('house:9'))
  assert.equal(look('living', 'me', '거실에서 양치를 하다가 혼이 났다.'), 'living')
  // 이름표가 붙은 장면과 멈춰서 고르는 장면은 적힌 자리 그대로다.
  assert.equal(casting.placeOf({ place: 'living', who: 'me', title: '머리를 감았다', text: '머리를 감았다.' }, { turn: 60, month: 6, now: 1 }, () => true), 'living')
})
// 첫사랑 사이에 고르는 일과 가족 여행(stories-w.js), 오랜만에 나온 친구(klass.js)
const loving = (turn, id, state = 'like', more = {}) => Object.assign(at(turn), { affair: null, omen: null, heart: { id, from: turn - 14, turn: turn - 6, trust: 0, state, step: 2, note: '', ...more } })
test('첫사랑의 고르는 일: 좋아하는 아이가 없는 집과 끝난 집에는 안 온다', () => {
  const tales = e.storiesW.filter((x) => x.id.startsWith('w-love-'))
  assert(tales.length >= 7)
  for (let turn = 60; turn < 96; turn++) {
    const none = Object.assign(at(turn), { heart: null }),
      over = loving(turn, 'library', 'over'),
      gone = loving(turn, 'silent')
    gone.flags.newSchool = turn - 1
    for (const x of tales) for (const s of [none, over, gone]) assert(!x.if(s), x.id + ' ' + turn)
  }
})
test('첫사랑의 고르는 일: 앞의 일에서 세 달은 띄우고, 고른 것은 말문만 움직인다', () => {
  const s = loving(74, 'silent'),
    x = e.storyOf('w-love-grade')
  assert(x.if(s))
  assert(!x.if(loving(74, 'silent', 'like', { turn: 72 })))
  const was = { ...s.heart },
    item = { kind: 'story', id: x.id, week: s.week }
  s.queue.unshift(item)
  assert(e.choose(s, item, 1))
  assert.equal(s.heart.trust, was.trust - 1)
  for (const k of ['id', 'turn', 'step', 'state']) assert.equal(s.heart[k], was[k], k)
  assert.equal(s.heart.side, 74)
  assert(!e.storyOf('w-love-moms').if(s), '같은 달에 또 온다')
  s.turn = 77
  assert(e.storyOf('w-love-moms').if(s))
})
test('첫사랑의 고르는 일: 보기마다 몇 주 뒤에 돌아오는 줄이 있고 이름표가 다 바뀐다', () => {
  for (const x of e.storiesW) {
    const rows = e.afterBook[x.id]
    assert.equal(rows?.length, x.pick.length, x.id)
    for (const s of [...Object.keys(e.hearts.plots).filter((id) => id !== 'gloves').flatMap((id) => [loving(86, id), loving(86, id, 'dating')])])
      for (const t of [x.title, x.text, ...x.pick.flatMap((p) => [p.say, p.then, p.miss?.then || '']), ...rows.map((r) => r.t)]) assert.doesNotMatch(e.tell(s, t), /[{}]|undefined|\[object/, x.id)
  }
})
test('첫사랑의 고르는 일: 중2에 첫사랑이 있던 집은 고1까지 여섯 번 넘게 고른다', () => {
  const counts = []
  for (let i = 0; i < 40 && counts.length < 6; i++) {
    const s = e.startFamily({ girl: i % 2, diff: i % 3, name: '재이' }, 3000 + i * 31)
    if (!['silent', 'pal'].includes(e.hearts.plotOf(s))) continue
    while (s.turn < 96) {
      const item = e.current(s)
      if (item) e.autoItem(s, item)
      else e.weekTick(s)
    }
    // 이사나 전학으로 끊긴 집은 뺀다.
    if (e.hearts.state(s) === 'gone' || !s.heart || s.heart.from > 60) continue
    counts.push(Object.entries(s.seen).filter(([id, t]) => /^(l|w-love)-/.test(id) && t >= 60).length)
  }
  assert(counts.length >= 4, '첫사랑이 이어진 집이 ' + counts.length)
  assert(counts.reduce((a, b) => a + b) / counts.length >= 6, counts.join())
})
test('가족 여행: 고른 여름에는 여행지의 일이 꼭 하나 오고, 해마다 다르고, 사진이 남는다', () => {
  for (const [seed, options] of [[5, {}], [6, { girl: 1, mom: 1 }], [9, { diff: 2 }]]) {
    const s = e.startFamily(options, seed),
      came = []
    const policy = { ...e.plainPolicy, holiday: (z, open) => open.find((h) => h.i === 4) || open[0] }
    while (s.turn < 104) {
      const item = e.current(s)
      if (!item) {
        e.weekTick(s)
        continue
      }
      e.autoItem(s, item, policy)
      if (String(item.id).startsWith('w-trip-')) {
        assert.equal(e.month(s), 8)
        came.push(item.id)
        assert(s.album.some((r) => r.turn === s.turn && r.title === e.tell(s, e.storyOf(item.id).title)), item.id + ' 사진이 앨범에 없다')
      }
    }
    assert.equal(came.length, s.holidayHistory.filter((h) => h.kind === 4).length)
    assert(came.length > 1)
    assert.equal(new Set(came).size, came.length, came.join())
  }
})
test('가족 여행: 안 간 집에는 안 오고, 고른 것이 여름 사진의 말이 되고, 따로 사는 집은 둘이 간다', () => {
  const s = at(101)
  assert(!e.scheduledTasks(s).some((q) => /^w-trip-/.test(q.id)))
  s.holiday = { kind: 4, turn: 101, text: '앞의 말', title: '가족 여행' }
  const item = e.scheduledTasks(s).find((q) => /^w-trip-/.test(q.id))
  assert(item)
  s.queue.unshift({ ...item, week: s.week })
  assert(e.choose(s, s.queue[0], 0))
  assert.notEqual(s.holiday.text, '앞의 말')
  assert.doesNotMatch(s.holiday.text, /[{}]/)
  const apart = at(101)
  apart.flags.separate = true
  assert.equal(e.tripTale(apart), 'w-trip-two')
  // 여행 이야기는 달력만 부른다.
  assert(e.storiesW.filter((x) => x.id.startsWith('w-trip-')).every((x) => x.day))
})
test('흐르는 줄: 네 달 넘게 안 나온 친구는 누구인지 붙이고, 얼마 전에 나온 친구는 이름만 부른다', () => {
  const s = at(90),
    tag = e.paths.tags[e.paths.four(s)[0]],
    line = `{${tag}}이/가 빵을 샀다.`,
    name = e.tell(s, `{${tag}}`)
  s.named = { [name]: 85 }
  assert.equal(e.tell(s, globalThis.klass.again(s, line)), '초등학교 때 같은 반이던 ' + e.tell(s, line))
  s.named = { [name]: 86 }
  assert.equal(globalThis.klass.again(s, line), line)
  s.named = { [name]: 60 }
  // 벌써 꾸미는 말이 있거나 아이가 한 말이면 안 붙인다.
  for (const t of [`강릉에 사는 {${tag}}이/가 왔다.`, `“{${tag}}이/가 왔어.”`]) assert.equal(globalThis.klass.again(s, t), t)
  globalThis.klass.spoke(s, e.tell(s, line))
  assert.equal(s.named[name], 90)
  // 적어 둔 것이 없는 옛 저장. 단짝은 자주 나오던 아이라 붙이지 않는다.
  delete s.named
  assert.equal(globalThis.klass.again(s, '{친구}이/가 왔다.'), '{친구}이/가 왔다.')
  assert.equal(globalThis.klass.again(s, '{아이}이/가 잤다.'), '{아이}이/가 잤다.')
})
// ── 그 집에만 나오는 카드(onlys.js) ──
test('이번 계절에만 카드: 여덟 해 내내 같은 카드는 한 번만 내밀고, 다섯 장과 아이가 바란 것과 지난번 방향은 남는다', () => {
  let seasons = 0,
    dealt = 0,
    told = 0,
    due = 0
  const kinds = new Set()
  for (const i of [0, 4, 9, 13]) {
    const { options, seed } = familyOf(i),
      s = e.startFamily({ ...options, area: undefined }, seed),
      met = new Set(),
      policy = e.autoPolicy(i % 2 ? 'heart' : 'balance'),
      plain = policy.season
    let picked = null,
      heard = 0
    // 새 카드가 나오면 언제나 그것을 고르는 집
    policy.season = (z) => {
      const rows = e.seasonDirs(z),
        only = rows.filter((r) => r.only),
        fresh = only.find((r) => r.only.fresh)
      if (picked) {
        const end = e.onceEnd(z)
        assert(end, picked.key + ': 끝의 한마디가 없다')
        assert.equal(end.name, e.tell(z, picked.name))
        assert.doesNotMatch(end.text, /[{}]|undefined|NaN/)
        assert.equal(z.album.find((n) => n.only === picked.key).body, end.text)
        due += picked.flow.length
        told += heard
      }
      picked = null
      heard = 0
      assert.equal(rows.length, 5)
      assert(only.length <= 2)
      for (const key of ['study', z.wishDir, ...(z.since ? [z.dir] : [])]) assert(rows.some((r) => r.key === key), `${e.stamp(z)} ${key} 카드가 빠졌다`)
      for (const r of only) {
        assert(!met.has(r.only.key), r.only.key + ' 카드가 두 번 나왔다')
        met.add(r.only.key)
        if (r.only.fresh) kinds.add(r.only.key)
      }
      seasons++
      dealt += !!only.length
      if (!fresh) return { ...plain(z), once: '' }
      picked = fresh.only
      return { dir: picked.base, once: picked.key, role: z.role, board: fresh.board }
    }
    for (let n = 0; n < 9000 && s.turn < 114; n++) {
      const item = e.current(s)
      if (item) e.autoItem(s, item, policy)
      else heard += (e.weekTick(s)?.lines || s.lines || []).filter((l) => picked && String(l.back || '').endsWith(', ' + e.tell(s, picked.name))).length
    }
    for (const k in s.once) assert(!(s.passedBy || []).some((r) => r.key === k), k + ': 고른 카드가 지나친 카드에도 있다')
  }
  assert(dealt / seasons > 0.7, `카드가 나온 계절 ${dealt}/${seasons}`)
  assert(kinds.size >= 20, `새 카드 ${kinds.size}가지`)
  assert(told / due > 0.9, `흐른 줄 ${told}/${due}`)
})
test('이번 계절에만 카드: 고르기 전에 보인 값만큼 그 자리에서 움직이고, 물건을 파는 카드는 돈이 들어온다', () => {
  for (const c of e.onceDirs.filter((c) => c.fresh)) {
    const s = at(c.span[0], 7),
      z = copy(s),
      seen = Object.fromEntries(e.applyEffects(z, e.onceSay(z, c, 'fx')))
    const { moved } = e.settleOnce(s, c.key, [c])
    for (const [k, n] of moved) if (k !== '현금') near(n, seen[k], c.key + ' ' + k)
    const cash = Object.fromEntries(moved)['현금'] || 0
    near(cash, -(c.price || 0), c.key + ' 현금')
    // 어느 카드나 얻는 것과 잃는 것이 있다.
    assert(c.good && c.bad)
    assert.equal(s.after.filter((x) => x.id === 'only-' + c.key).length, c.flow.length)
  }
  assert(e.onceDirs.some((c) => c.price < 0))
  // 카드에 적어 준 숫자가 고른 뒤에 뜨는 숫자와 같다.
  const s = at(60, 3)
  s.since = { ...e.snapshot(s), turn: 57 }
  const card = e.onceOffers(s)[0]
  assert(card)
  const told = e.onceMoves(s, card),
    { moved } = e.setSeason(s, { once: card.key, dir: card.base })
  same(moved.filter(([k]) => k !== '현금').sort(), told.sort())
})
test('이번 계절에만 카드: 기숙사 아이와 따로 사는 집에는 그 집에 맞는 것만 오고, 옛 저장도 이어진다', () => {
  const dorm = e.onceDirs.filter((c) => c.dorm),
    apart = e.onceDirs.filter((c) => c.apart)
  assert(dorm.length && apart.length)
  const s = at(66)
  for (const c of dorm) assert(!e.onceFits(s, c))
  for (const c of apart) assert(!e.onceFits(s, c))
  s.flags.separate = 90
  for (const c of e.onceDirs.filter((c) => c.pair)) assert(!e.onceFits(s, c), c.key)
  // 새 카드가 생기기 전의 저장에는 once 와 passedBy 에 정해진 카드만 있거나, 아예 없다.
  for (const old of [{ once: { swim: 30 }, passedBy: [{ key: 'cook', turn: 33 }] }, { once: undefined, passedBy: undefined }]) {
    const z = at(60)
    Object.assign(z, old)
    delete z.flags.onceEnd
    assert.equal(e.onceEnd(z), null)
    e.closeOnce(z)
    assert.equal(e.seasonDirs(z).length, 5)
    assert(e.setSeason(z, { dir: 'balance' }))
  }
})
// ── 고3 봄과 여름의 큰일과 꿈꾸던 대학 (senior.js) ──
const senior = globalThis.seniorYear ?? e.seniorYear,
  seniorIds = Object.keys(e.affairs).filter((id) => e.affairs[id].senior)
test('고3 큰일: 셋이 서로 다른 꼴이고, 앞 달력에는 안 들어가고, 절반쯤의 집에 많아야 하나 온다', () => {
  assert.equal(seniorIds.length, 3)
  assert.equal(new Set(seniorIds.map((id) => e.affairs[id].form)).size, 3)
  for (const { plan } of calendars) assert(plan.every((p) => !seniorIds.includes(p.id)))
  let came = 0
  const kinds = new Set()
  for (let n = 0; n < 200; n++) {
    const s = at(108, 7000 + n * 13, { diff: n % 3 })
    s.recommendations = n % 2 ? [e.colleges.find((c) => c.recommended).school] : []
    let got = ''
    for (s.turn = 108; s.turn <= 113 && !got; s.turn++) for (s.week = 0; s.week < 4 && !got; s.week++) got = senior.pick(s, (id) => e.affairMay(s, id) && e.affairs[id].when(s))
    if (!got) continue
    came++
    kinds.add(got)
    s.affairs = { [got]: 'good' }
    for (s.turn = 108; s.turn <= 113; s.turn++) assert.equal(senior.pick(s, () => true), '', '두 번째 일이 온다')
  }
  assert(came >= 80 && came <= 130, came + '집')
  assert.equal(kinds.size, 3)
})
test('고3 큰일: 제일 늦게 시작해도 원서를 내는 주 전에 끝난다', () => {
  const autos = e.autoPolicy('balance')
  for (const id of seniorIds) {
    const def = e.affairs[id],
      turn = e.affairTurns(at0, id).at(-1),
      s = e.fastForward(e.startFamily({ name: '지우' }, 4242), turn)
    delete s.flags.separate
    delete s.flags.jobless
    // 다른 일로 밀려서 제일 늦게 열린 집
    while (e.weekNo(s) < senior.latest) e.current(s) ? e.autoItem(s, e.current(s), autos) : e.weekTick(s)
    Object.assign(s, { omen: null, affair: null, nap: null, affairPlan: [], affairs: {}, recommendations: [e.colleges.find((c) => c.recommended).school], truths: { [id]: Object.keys(def.truths || {})[0] } })
    s.queue = [{ kind: 'story', id: def.open, week: s.week, affair: true }]
    while (s.affairs[id] == null && s.turn < 118) e.current(s) ? e.autoItem(s, e.current(s), autos) : e.weekTick(s)
    assert(e.weekNo(s) < 114 * 4 + 2, `${id}: ${s.turn}달 ${s.week}주에 끝났다`)
    assert(['good', 'bad'].includes(s.affairs[id]), id + s.affairs[id])
  }
})
test('고3 큰일: 끝에서 고른 것이 9월 원서에서 쓸 수 있는 곳, 점수, 장학금, 담임의 말을 바꾼다', () => {
  const s = graduate()
  Object.assign(s, { turn: 114, sat: null, picks: [], offers: [] })
  const free = e.colleges.filter((c) => !e.canApply(s, c.id, [])),
    withFlag = (flag) => {
      const z = copy(s)
      z.flags[flag] = 999
      return z
    }
  assert.equal(senior.desk(s).length, 0)
  const four = withFlag('fourOnly'),
    list = []
  for (const c of e.colleges) if (!e.canApply(four, c.id, list)) list.push(c.id)
  assert.equal(list.length, 4)
  assert(e.teacherPicks(four).length <= 4)
  const gone = withFlag('recGone'),
    rec = free.find((c) => c.recommended)
  assert(rec && e.canApply(gone, rec.id, []).includes('추천'))
  const doc = free.find((c) => c.kind === '종합')
  assert(e.earlyScore(withFlag('selfWrote'), doc) > e.earlyScore(s, doc))
  assert(e.earlyScore(withFlag('momWrote'), doc) < e.earlyScore(s, doc))
  // 어느 동네에 살아도 집에서 다닐 데와 국립대만으로 쓸 곳이 남는다.
  for (let area = 0; area < e.towns.length; area++) {
    const home = Object.assign(withFlag('homeOnly'), { area }),
      open = e.colleges.filter((c) => !e.canApply(home, c.id, []))
    assert(open.length >= 6, e.towns[area][0] + ' ' + open.length)
    assert(open.every((c) => c.national || c.free || e.offerCosts(home, c).local))
  }
  const paid = e.colleges.find((c) => !c.free && c.field !== 2 && !c.national)
  assert.equal(e.offerCosts(withFlag('feeSet'), paid).aid - e.offerCosts(s, paid).aid, Math.min(40, e.offerCosts(s, paid).fee - e.offerCosts(s, paid).aid))
  for (const flag of ['fourOnly', 'recGone', 'selfWrote', 'momWrote', 'homeOnly', 'feeSet']) {
    const lines = senior.desk(withFlag(flag))
    assert.equal(lines.length, 1, flag)
    same(flaws(lines[0]), [], flag)
    // 재수하는 해에는 작년 일로 막지 않는다.
    const again = Object.assign(withFlag(flag), { turn: 126 })
    assert.equal(senior.desk(again).length + senior.bonus(again, doc) + senior.aid(again), 0, flag)
  }
})
test('꿈꾸던 대학: 추천을 놓치면 다시 꺼내고, 정한 대로 아이가 원서 한 장을 말하고, 결말에 한 줄이 남는다', () => {
  const s = graduate(),
    c = e.colleges.find((x) => x.recommended && e.suits(s, x))
  Object.assign(s, { turn: 112, sat: null, goal: { id: c.id, turn: 85, near: c.id }, recommendations: [], outcomes: [], offers: [], conversations: [] })
  s.mock = [marks(3, 80)]
  assert.equal(senior.lost(s), 'rec')
  const bus = e.storyOf('u-dream-bus'),
    said = e.tell(s, bus.pick[0].then)
  assert(bus.if(s))
  // 정시 군과 작년 백분위는 대학 표에 적힌 그대로다.
  assert(said.includes(c.group + '군') && said.includes(String(Math.round(c.pct))), said)
  assert.equal(senior.lost({ ...s, recommendations: [c.school] }), '')
  const near = senior.sister(s)
  if (near) {
    assert(near.school === c.school || near.major === c.major)
    assert(!near.recommended && near.cut <= c.cut + 2)
    assert.equal(e.canApply(s, near.id, []), '')
    assert.equal(e.childCard({ ...copy(s), turn: 114, flags: { ...s.flags, dreamSide: 999 } }, false).id, near.id)
  }
  const winter = Object.assign(copy(s), { turn: 118, sat: marks(3, 80) })
  winter.flags.dreamWinter = 999
  assert.equal(e.childCard(winter, true).id, c.id)
  // 수시에 붙은 집은 정시를 못 쓰니 1월 이야기도 안 온다.
  assert(!e.storyOf('u-dream-winter').if({ ...winter, offers: [3] }))
  assert.equal(senior.echo(winter, c.id), '')
  winter.seen['u-dream-bus'] = 112
  winter.admission = '정시'
  assert(e.applicationEcho(winter, c.id).includes('정시'))
  assert(e.applicationEcho(winter, -1).includes(c.school))
})
test('형편: 넉넉한 집은 학원을 셋 다녀도 달마다 남고, 빠듯한 집은 셋이면 모자라고 하나도 아슬아슬하다', () => {
  const net = (diff, turn, board) => {
    const s = e.makeFamily({ diff }, 5)
    s.turn = turn
    e.issueMonth(s)
    Object.assign(s, { board: [...board], meter: null })
    return e.monthMoney(s, true).net
  }
  const three = ['academy:1', 'rest', 'academy:2', 'rest', 'academy:4', 'self:1', 'rest'],
    single = ['academy:1', 'rest', 'self:2', 'rest', 'self:4', 'self:1', 'rest']
  for (const turn of [60, 88, 100, 110]) {
    const [rich, both, tight] = [0, 1, 2].map((diff) => net(diff, turn, three))
    assert(rich >= 15, `넉넉한 집 ${turn}: ${rich}`)
    assert(rich > both && both > tight, `${turn}: ${[rich, both, tight]}`)
    assert(tight < 0, `빠듯한 집 ${turn}: ${tight}`)
    const [r1, , t1] = [0, 1, 2].map((diff) => net(diff, turn, single))
    assert(r1 >= 60 && t1 <= 45, `학원 하나 ${turn}: ${[r1, t1]}`)
  }
})
test('고3 큰일: 그 일이 있는 집은 원서를 내기 전까지 바쁜 달로 쳐서 소소한 하루가 비킨다', () => {
  const s = at(111, 9)
  s.affair = null
  s.affairs = {}
  s.queue = []
  for (const id of ['u-dream-bus', 'u-dream-way']) delete s.seen[id]
  assert(!e.seniorYear.full(s))
  assert(e.seniorYear.full({ ...s, affairs: { rival: 'good' } }))
  assert(e.seniorYear.full({ ...s, seen: { ...s.seen, 'u-dream-bus': 110 } }))
  assert(!e.seniorYear.full({ ...s, turn: 114, affairs: { rival: 'good' } }))
})
// 해마다 3월에 키를 잰 집. tired 는 그 여덟 해 내내의 피곤함이다.
function measuredHome(seed, girl, tired) {
  const s = e.makeFamily({ girl }, seed)
  s.heights = []
  s.record = []
  for (let t = 24; t < 120; t++) {
    s.turn = t
    if (t % 12 === 0) e.heightMark(s)
    s.record.push({ turn: t, tired })
  }
  return s
}
test('키: 우리 아이는 평균보다 2cm쯤 크고, 많이 벌어져도 6cm 안팎이다', () => {
  const adult = [174.1, 161.5]
  for (const girl of [0, 1]) {
    const gaps = Array.from({ length: 200 }, (_, i) => measuredHome(i * 13 + 1, girl, 45).heights.at(-1).cm - adult[girl])
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
    assert(mean > 1.2 && mean < 2.8, `가운데 ${mean}`)
    assert(Math.min(...gaps) > -5.5 && Math.max(...gaps) < 9.5, `${Math.min(...gaps)} ${Math.max(...gaps)}`)
  }
})
test('키: 푹 쉰 아이가 더 크지만 여덟 해를 합쳐 3cm 를 넘지 않고, 줄어드는 해는 없다', () => {
  for (let seed = 1; seed < 40; seed++) {
    const [well, plain, worn] = [15, 45, 80].map((tired) => measuredHome(seed, seed % 2, tired))
    const last = (s) => s.heights.at(-1).cm
    assert(last(well) > last(plain) && last(plain) >= last(worn), `${seed}`)
    assert(well.heights.reduce((sum, r) => sum + (r.care || 0), 0) <= 3.01)
    for (const s of [well, plain, worn])
      s.heights.slice(1).forEach((r, i) => assert(r.cm > s.heights[i].cm, `${seed}: ${s.heights[i].cm} > ${r.cm}`))
    // 까닭은 더 크거나 덜 큰 해에만 적힌다.
    assert(well.heights[1].why && worn.heights[1].why && !plain.heights[1].why)
  }
})
test('키: 2월에 미리 본 키와 3월에 잰 키가 같고, 예전에 재 둔 키에서 이어진다', () => {
  const s = measuredHome(9, 0, 20)
  Object.assign(s, { turn: 59, heights: s.heights.filter((r) => r.grade <= 4), record: s.record.filter((r) => r.turn < 59) })
  const soon = e.yearDays.yearEnd(s).now
  s.record.push({ turn: 59, tired: 90 })
  s.turn = 60
  assert.equal(e.heightMark(s).cm, soon)
  // 예전 방식으로 잰 작은 아이도 재 둔 키에서 한 해 치만 큰다.
  const old = measuredHome(9, 0, 45)
  old.heights = [{ grade: 4, turn: 48, cm: 150, diff: 5, line: '' }]
  old.turn = 60
  const next = e.heightMark(old)
  assert(next.cm > 150 && next.cm < 162, `${next.cm}`)
})
test('월급: 해마다 3월에 오르고 생활비도 늘고, 승진은 발표를 들은 달에 한 번만 오른다', () => {
  for (const diff of [0, 1, 2]) {
    const s = e.startFamily({ name: '채은', girl: 1, mom: 0, diff, area: 2 }, 31),
      pay = e.sum(s.salary),
      policy = e.autoPolicy('balance')
    let guard = 0
    while (s.turn < 37 && guard++ < 900) {
      const item = e.current(s)
      if (item) e.autoItem(s, item, policy)
      else e.weekTick(s)
    }
    const up = e.sum(s.salary) - pay
    assert(up >= 11 && up <= 60, `${diff}: ${up}`)
    // 승진한 집
    Object.assign(s, { turn: 70, week: 0, queue: [] })
    delete s.flags.raise
    delete s.flags.raise2
    Object.assign(s.flags, { rise: 1, riseWin: true })
    // 1월 말에는 승진분만, 2월 말에는 3월에 오르는 월급과 생활비가 더해진다. 발표를 또 봐도 승진분은 한 번뿐이다.
    const before = [...s.salary],
      living = s.living,
      [mine, other, prices] = [[13, 8, 17], [9, 6, 12], [7, 4, 8]][diff]
    for (const [turn, add, more, cost] of [[71, 38, 0, 0], [72, 38 + mine, other, prices], [73, 38 + mine, other, prices]]) {
      s.seen['r-rise-win'] = s.turn
      e.closeMonth(s)
      assert.deepEqual([s.turn, ...s.salary, s.living], [turn, before[0] + add, before[1] + more, living + cost])
    }
  }
})
// ── 성향에 맞는 일이 조금 더 자주 ──
// 표(story/leans.js)와 줄의 lean 칸을 잠깐 바꿔 끼우고 일이 끝나면 되돌린다.
function withLeans({ stories = {}, affairs = {}, line = () => undefined }, work) {
  const tables = [[e.storyLeans, stories], [e.affairLeans, affairs]],
    was = tables.map(([t]) => ({ ...t })),
    lines = e.feedLines.map((r) => r.lean),
    fill = (t, rows) => {
      for (const id of Object.keys(t)) delete t[id]
      Object.assign(t, rows)
    }
  tables.forEach(([t, rows]) => fill(t, rows))
  e.feedLines.forEach((r, i) => (r.lean = line(r, i)))
  try {
    return work()
  } finally {
    tables.forEach(([t], k) => fill(t, was[k]))
    e.feedLines.forEach((r, i) => (lines[i] === undefined ? delete r.lean : (r.lean = lines[i])))
  }
}
test('기울기: 맞으면 크고 반대면 작고, 두드러진 둘은 더 세고, 0.5와 2.2 사이다', () => {
  const kids = Array.from({ length: 300 }, (_, i) => e.makeFamily({ girl: i % 2 }, 40000 + i * 13)),
    pairs = new Set()
  for (const s of kids) {
    const bold = e.boldNatures(s)
    same(bold, e.boldNatures(copy(s)))
    assert.equal(new Set(bold).size, 2)
    pairs.add([...bold].sort().join())
    assert.equal(e.leanOf(s, undefined), 1)
    for (const [key, nature] of Object.entries(e.leanNature)) {
      const [yes, no] = [key, '-' + key].map((w) => e.leanOf(s, w)).sort((a, b) => b - a)
      assert.equal(e.leanOf(s, s.temper[key] ? key : '-' + key), yes)
      if (bold.includes(nature)) assert(yes > 1.6 && no < 0.7, key)
      else same([yes, no], [1.6, 0.7])
    }
    for (const words of ['social sensitive', '-order love2', 'love1 love4', '-resilient -competitive'])
      for (const force of [e.leanStory, e.leanAffair]) assert(e.leanOf(s, words, force) >= 0.5 && e.leanOf(s, words, force) <= 2.2, words)
  }
  assert.equal(pairs.size, 21, '두드러진 둘의 짝')
})
test('기울기: 적힌 이야기와 큰일은 다 있고, 적힌 말은 다 아는 말이다', () => {
  const known = (words) => words.split(' ').every((w) => /^love[0-5]$/.test(w) || w.replace(/^-/, '') in e.leanNature) && words.split(' ').length <= 2
  for (const [id, words] of Object.entries(e.storyLeans)) assert(e.storyOf(id) && known(words), `${id}: ${words}`)
  for (const [id, words] of Object.entries(e.affairLeans)) assert(e.affairs[id] && known(words), `${id}: ${words}`)
  for (const r of [...e.feedLines, ...e.onceDirs]) if (r.lean != null) assert(known(r.lean), `${r.lean}: ${r.t || r.key}`)
})
test('기울기: 성향이 맞는 아이에게 이야기와 줄과 큰일이 더 자주 오고, 반대인 아이에게도 온다', () => {
  const book = e.storyBook(),
    kids = Array.from({ length: 400 }, (_, i) => e.startFamily({ girl: i % 2, area: i % e.towns.length }, 61000 + i * 17)),
    more = (name, got, low, high) => {
      const rate = (side) => got[side][0] / got[side][1],
        n = rate('yes') / rate('no')
      assert(got.no[0] > 0, name + ': 반대인 아이에게는 안 왔다')
      assert(n > low && n < high, `${name}: ${n.toFixed(2)}배`)
    },
    tally = () => ({ yes: [0, 0], no: [0, 0] }),
    count = (got, s, hit, all = 1) => ((got[s.temper.social ? 'yes' : 'no'][0] += hit), (got[s.temper.social ? 'yes' : 'no'][1] += all))
  // 이달에 섞어 뽑는 이야기 한 편
  const half = (list) => Object.fromEntries(list.filter((_, i) => i % 2).map((id) => [id, 'social']))
  const stories = half(book.pool.map((r) => r.e.id)),
    pool = tally()
  withLeans({ stories }, () => {
    for (const s of kids)
      for (const turn of [40, 66, 90]) {
        const got = e.poolPick({ ...s, turn, queue: [] }, [], 'lean')
        if (got) count(pool, s, +!!stories[got.id])
      }
  })
  more('섞어 뽑는 이야기', pool, 1.1, 2.2)
  // 달이 정해진 이야기가 이 집에 오나
  const plain = [...book.fixed.values()].flat().filter((x) => !x.must && !x.arc && !x.big && x.odds == null && !e.followsUp(x) && !e.everyHome.includes(x.id) && !e.firstTime.includes(x.id)),
    fixed = tally(),
    must = [...new Set([...book.fixed.values()].flat())].filter((x) => x.must || e.everyHome.includes(x.id))
  withLeans({ stories: Object.fromEntries([...plain, ...must].map((x) => [x.id, 'social'])) }, () => {
    for (const s of kids.slice(0, 120)) {
      for (const x of plain.slice(0, 40)) count(fixed, s, +e.comesTo(s, x))
      for (const x of must) assert.equal(e.storyLean(s, x), 1, x.id + ': 꼭 오는 이야기에 기울기가 들었다')
    }
  })
  more('달이 정해진 이야기', fixed, 1.4, 2.4)
  // 흐르는 줄
  const lines = tally()
  withLeans({ line: (r, i) => (i % 2 ? 'social' : undefined) }, () => {
    for (const s of kids)
      for (const act of ['rest', 'weekend', 'school', 'self']) {
        const z = { ...copy(s), turn: 64, feed: {}, feedSaid: {} }
        if (e.feedLine(z, act)) count(lines, s, +(Object.keys(z.feed)[0] % 2 === 1))
      }
  })
  more('흐르는 줄', lines, 1.1, 2.2)
  // 큰일 달력
  const big = tally(),
    affairs = half(Object.keys(e.affairs).filter((id) => !e.affairs[id].senior))
  withLeans({ affairs }, () => {
    for (const s of kids) {
      const plan = e.planAffairs(s)
      count(big, s, plan.filter((p) => affairs[p.id]).length, plan.length)
    }
  })
  more('큰일', big, 1.04, 1.7)
})
test('기울기: 한 판에 멈추는 횟수는 기울기가 없을 때와 3퍼센트 안에서 같다', () => {
  const stopsOf = (i) => {
    const { options, seed } = familyOf(i),
      s = e.startFamily(options, seed),
      policy = e.autoPolicy(['balance', 'study', 'easy'][i % 3], { lent: null, pass: true })
    let stops = 0
    for (let guard = 0; guard < 9000 && e.current(s)?.kind !== 'end'; guard++) {
      const item = e.current(s)
      if (item) {
        if (item.kind !== 'yearend' && !e.passOf(s, item)) stops++
        e.autoItem(s, item, policy)
      } else e.weekTick(s)
    }
    return stops
  }
  const homes = Array.from({ length: 10 }, (_, i) => i),
    now = e.sum(homes.map(stopsOf)),
    was = withLeans({}, () => e.sum(homes.map(stopsOf)))
  assert(Math.abs(now / was - 1) < 0.03, `${was}번에서 ${now}번`)
})
test('기울기: 하던 집의 큰일 달력은 그대로 이어지고, 다시 열어도 같은 일이 온다', () => {
  for (const name of Object.keys(saves20)) {
    const s = reopen(name)
    liveOn(s, Math.min(s.turn + 2, 118))
    s.affairPlan ||= e.planAffairs(s)
    const plan = copy(s.affairPlan),
      open = () => e.mendSave(JSON.parse(JSON.stringify(s)))
    withLeans({ affairs: Object.fromEntries(Object.keys(e.affairs).map((id) => [id, 'social'])) }, () => same(open().affairPlan, plan, '하던 집의 달력이 바뀌었다'))
    const [a, b] = [open(), open()]
    same(liveOn(a, Math.min(s.turn + 8, 118)), liveOn(b, Math.min(s.turn + 8, 118)), name)
    same([a.queue, a.feed, a.affairPlan], [b.queue, b.feed, b.affairPlan], name)
  }
})
// ── 이야기 앞의 놀이 (plays.js) ──
// 아이의 큰일 하나를 겪고 이제 잘 끝나는 이야기만 남은 집
function eased(id = 'left', seed = 5, says = [-6, -14, 5, -8]) {
  const s = at(56, seed),
    def = e.affairs[id]
  s.week = 1
  s.queue = []
  s.affair = { id, from: e.weekNo(s) - 10, last: e.weekNo(s) - 2, heat: 10, first: 60, peak: 82, step: 0, form: def.form, grow: 0, sore: [0, 0], turns: [], says: [] }
  says.forEach((n, i) => {
    const say = '해 준 일 ' + i
    s.affair.turns.push({ say, n })
    s.affair.says.push({ id: def.beats[i % def.beats.length].id, turn: 50 + i, title: '그날 ' + i, say, n, near: i ? 'kitchen' : 'store' })
  })
  const item = { kind: 'story', id: def.good, week: 1, affair: id }
  s.queue.push(item)
  return [s, item]
}
test('놀이: 앞에 선 놀이는 한 번만 하고, 숫자도 한 번만 움직이고, 끝나면 같은 이야기가 열린다', () => {
  for (const kind of e.eventPlays.all()) {
    const def = e.eventPlays.of(kind)
    assert(def.name && typeof def.front === 'function' && typeof def.auto === 'function', kind)
  }
  const [s, item] = eased(),
    before = JSON.stringify(s)
  assert.equal(e.eventPlays.front(s, item), 'thanks')
  assert.equal(JSON.stringify(s), before, '물어보기만 해도 바뀌었다')
  const was = s.신뢰
  assert(e.eventPlays.auto(s, item))
  assert(s.신뢰 > was)
  const now = JSON.stringify(s)
  assert(!e.eventPlays.auto(s, item))
  same(e.eventPlays.close(s, item, { fx: '신뢰+6' }), [])
  assert.equal(JSON.stringify(s), now, '두 번 받았다')
  assert.equal(e.eventPlays.front(s, item), null)
  assert.equal(s.queue[0], item)
  // 저장했다 다시 열어도 또 시작하지 않는다.
  const again = e.mendSave(JSON.parse(JSON.stringify(s)))
  assert.equal(e.eventPlays.front(again, again.queue[0]), null)
  // 없어진 놀이가 적힌 저장도 멈추지 않는다.
  assert.equal(e.eventPlays.front(s, { kind: 'story', id: 'a-graduation', play: { kind: '없는 놀이' } }), null)
  same([0.04, 0.55, 0.97].map(e.eventPlays.tenth), [0.1, 0.6, 0.9])
  assert.equal(e.eventPlays.odds(0.6), '열 번에 여섯 번')
})
test('놀이: 큰일이 풀리는 날의 정답은 끝나는 화면이 적는 까닭과 같고, 내가 고른 것이 셋은 있어야 열린다', () => {
  for (const id of ['left', 'newkid', 'three', 'punch', 'cut'])
    for (let seed = 0; seed < 6; seed++) {
      const says = [0, 1, 2, 3, 4].map((i) => Math.round(e.randomAt(seed, id + i) * 24) - 18).map((n) => n || -3)
      const [s, item] = eased(id, seed, says),
        list = e.thanksPlay.cards(s)
      if (!list) continue
      assert.equal(e.eventPlays.front(s, item), 'thanks', id)
      assert(list.length >= 3 && list.length <= 4 && list.filter((r) => r.right).length === 1)
      assert(e.bigForms.reason(s, s.affair, 'good').includes(list.find((r) => r.right).say), id)
      const said = [e.thanksPlay.remark(s, list), e.thanksPlay.hint(s, list)]
      assert(said[0] && said[1])
      same(said.flatMap(flaws), [])
      for (const how of ['first', 'late', 'miss']) {
        const r = e.thanksPlay.result(s, how)
        same([r.title, r.body, r.album].flatMap((t) => flaws(e.tell(s, t))), [])
        e.applyEffects(s, r.fx)
      }
    }
  assert.equal(e.eventPlays.front(...eased('left', 5, [-6, -9])), null, '고른 것이 둘뿐이다')
  assert.equal(e.eventPlays.front(...eased('ai')), null, '날짜가 정해진 일은 까닭이 다르다')
  const [old, item] = eased()
  delete old.affair.says
  assert.equal(e.eventPlays.front(old, item), null, '예전 저장')
  // 한 판에 두 번까지
  const [s] = eased()
  s.flags.plays = { thanks: { turn: 40, count: 2 } }
  assert.equal(e.eventPlays.front(s, s.queue[0]), null)
  // 큰일을 겪는 동안 저절로 지나간 일은 카드가 되지 않는다.
  const [live] = eased()
  live.affair.says = []
  const beat = e.affairs.left.beats.map((b) => e.storyOf(b.id)).find((x) => x.pick[0].heat)
  e.affairChoice(live, beat, { heat: -9 }, '제목', '한 일', true, -1)
  same(live.affair.says, [])
  e.affairChoice(live, beat, { heat: -9 }, '제목', '한 일', false, -1)
  assert.equal(live.affair.says[0].say, '한 일')
})
test('놀이: 첫사랑의 단서는 한 장이 한 명만 빼고, 서로 다른 두 장이면 맞는 애만 남는다', () => {
  const secrets = { eraser: /지우개|우유/, pal: /\{친구\}(만|을\/를) 보/, library: /도시락/, silent: /피아노|반주|합창/, gloves: /지우개/ }
  for (const [plot, p] of Object.entries(e.crushPlay.plots)) {
    if (secrets[plot]) assert(!secrets[plot].test(JSON.stringify({ ...p, line: String(p.line) })), plot + ' 의 뒤 이야기를 먼저 말했다')
    for (let seed = 0; seed < 12; seed++) {
      const s = at({ eraser: 40, pal: 55, refuse: 64, library: 74, silent: 51, gloves: 63 }[plot], seed, { girl: seed % 2, name: ['', '서아', '은우'][seed % 3] })
      s.신뢰 = seed % 4 ? 50 : 72
      if (seed % 3 === 1) s.flags.parted = s.turn - 3
      if (seed % 5 === 2) s.flags.separate = s.turn + 5
      if (seed % 6 === 5 && plot !== 'gloves') (s.affairs ||= {}).leak = 'good'
      const item = { kind: 'story', id: p.story, week: s.week }
      assert.equal(e.eventPlays.front(s, item), 'love', plot)
      assert.equal(e.passOf(s, item), null, plot + ' 앞의 놀이를 못 하고 지나간다')
      const play = e.crushPlay.start(s, p.story),
        cards = e.crushPlay.cards(s, play),
        names = e.crushPlay.who(s, play).map((v) => v.name)
      same(play, e.crushPlay.start(e.mendSave(JSON.parse(JSON.stringify(s))), p.story), '다시 열면 이름이 바뀐다')
      assert.equal(new Set([...names, s.name, e.tell(s, '{친구이름}'), e.tell(s, '{이웃이름}')]).size, 6, names.join())
      assert.equal(cards.length, s.affairs?.leak ? 3 : 4)
      assert(cards.some((c) => c.out === 'odd') && cards.some((c) => c.out === 'far'))
      // 어느 셋을 봐도 한 명, 둘만 봐도 둘 이하로 좁혀진다.
      for (const a of cards)
        for (const b of cards)
          if (a !== b) {
            assert(e.crushPlay.left(s, play, [a.key, b.key]).length < 3, plot)
            for (const c of cards) if (c !== a && c !== b) same(e.crushPlay.left(s, play, [a.key, b.key, c.key]), ['yes'], plot)
          }
      for (const a of cards) for (const b of cards) if (a.out !== b.out) same(e.crushPlay.left(s, play, [a.key, b.key]), ['yes'], plot)
      const texts = [...cards.flatMap((c) => [c.name, c.text, c.caught, ...(c.more ? [c.more] : [])]), ...['title', 'ask', 'rule', 'line'].map((k) => e.crushPlay.text(s, play, k))]
      for (const guess of play.order)
        for (const how of ['quiet', 'say', 'caught']) {
          const r = e.crushPlay.result(s, { ...play, guess, seen: ['photo', 'call', 'dinner'] }, how)
          texts.push(e.tell(s, r.title), e.tell(s, r.body))
          e.applyEffects(copy(s), r.fx)
        }
      same(texts.flatMap(flaws), [], plot)
    }
  }
})
test('놀이: 첫사랑을 알아낸 날이 그 뒤의 말문을 한 번만 바꾼다', () => {
  const lean = (n) => {
    const s = at(40, 3)
    s.flags.plays = { love: { turn: 40, lean: n } }
    const { pick } = e.storyOf('l-eraser-half')
    pick[0].leave(s)
    const first = s.heart.trust
    pick[0].leave(s)
    return [first, s.heart.trust]
  }
  same(lean(0), [1, 2])
  same(lean(1), [2, 2])
  same(lean(-1), [0, 1])
})
test('다시 정하기: 껐다 켠 뒤에도 수치와 돈과 시간표가 정하기 전으로 돌아오고, 그 일이 끝나면 없어진다', () => {
  let s = at(48, 7),
    item
  s.queue.unshift((item = { kind: 'season', week: 0 }))
  const before = copy(s),
    board = e.planBoard(s, 'study')
  e.holdSeason(s, item, { at: 'dir', dir: 'study', role: 'work', board })
  const r = e.setSeason(s, { dir: 'study', role: 'work', board: [...board], keep: true })
  assert(r && s.seasonAt === 48, '정한 것이 없다')
  s = copy(JSON.parse(JSON.stringify(s)))
  item = s.queue[0]
  assert(item.settled && item.undo && !item.undo.queue[0].undo)
  assert(e.undoSeason(s, item))
  assert(!s.queue[0].settled && !s.queue[0].undo && s.queue[0].pick.dir === 'study')
  s.queue[0] = { kind: 'season', week: 0 }
  same(s, JSON.parse(JSON.stringify(before)))
  s.queue.shift()
  e.weekTick(s)
  assert(!JSON.stringify(s).includes('"undo"'))
})
finish()
