// 고등학교 입시. 키운 대로 열리는지, 정답 학교가 따로 없는지, 어느 집이든 갈 학교가 있는지 본다.
//   node tests/highs.mjs [집 수]      방식마다 그만큼(기본 12집)
//   node tests/highs.mjs --part 1/4   넷으로 나눠 그 몫만. 하나가 1분 안에 끝난다
//   node tests/highs.mjs --only 저장  이름에 그 말이 든 것만
//   node tests/highs.mjs --long --kid 이과   그 갈래 아이들을 여섯 학교에 넣어 고3 9월까지 키우는 시험만
//     갈래는 고루, 이과, 외국어, 예체능. 48집씩이라 하나에 1분 반쯤 걸린다. 12집이나 24집으로 재면 우연히 떨어질 때가 있다
// 셈이 아직 게임에 안 이어진 시험은 건너뛰고 까닭을 적는다. 이어지면 저절로 돈다.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { engine as e, familyOf, leaveSchool, policyOf, sayMissing, ways } from './engine.mjs'
import { countArg, suite } from './kit.mjs'

const { test: run, finish } = suite('고등학교 입시')
sayMissing()
const long = process.argv.includes('--long'),
  N = countArg(long ? 48 : 12),
  // --long 이면 오래 걸리는 시험만 돌린다.
  test = long ? () => {} : run,
  keys = ['gift', 'sci', 'lang', 'jasa', 'art', 'work', 'job'],
  kinds = ['local', 'jasa', 'sci', 'lang', 'art', 'work'],
  copy = (s) => structuredClone(s),
  mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0),
  at = (l, p) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))],
  mid = (l) => at(l, 0.5),
  pct = (n) => Math.round(100 * n) + '%'
let skipped = 0
// why 가 빈 글이면 돌리고, 아니면 까닭을 찍고 지나간다.
function when(why, title, work, go = test) {
  if (!why) return go(title, work)
  if (process.argv.includes('--only') || process.argv.includes('--part')) return
  skipped++
  console.log(`– ${title}\n    건너뛴다: ${why}`)
}

// ── 어디까지 이어졌나. 이름이 아니라 실제로 달라지는지 본다 ──
const sample = (turn, seed = 1000, options = {}) => {
  const s = e.makeFamily(options, seed)
  s.turn = turn
  s.board = Array(7).fill('self:1')
  return s
}
const pupil = (key, turn = 90) => {
  const s = sample(turn)
  s.board = e.planBoard(s, 'balance')
  if (key) e.enterHigh(s, key)
  else s.school = e.towns[s.area][5][0]
  return s
}
const wired = {
  내신: () => e.schoolRank(pupil('sci'), 80, 0, 1) > e.schoolRank(pupil(''), 80, 0, 1),
  배우는힘: () => {
    const [a, b] = [pupil('sci'), pupil('')].map((s) => ((s.commute = 12), e.passWeek(s, false).grown[1]))
    return a > b * 1.2
  },
  서류: () => {
    const c = e.colleges.find((c) => c.kind === '종합' && c.field === 1)
    return e.earlyScore(pupil('sci'), c) - e.earlyScore(pupil(''), c) > 3
  },
  막힌원서: () => {
    const s = pupil('gift', 114),
      c = e.colleges.find((c) => c.kind === '교과' && !c.recommended && !c.special)
    return !!e.canApply(s, c.id, [])
  },
  돈: () => e.monthMoney(pupil('sci')).spent - e.monthMoney(pupil('')).spent > 30,
  시간표: () => {
    const s = sample(63)
    e.setAim(s, 'sci', 'child')
    return ['academy:1', 'academy:4'].every((k) => e.planBoard(s, 'balance').includes(k))
  },
  기숙사: () => !!e.slotReason(pupil('sci'), 'academy:1', 1),
  배정: () => {
    const s = sample(82)
    s.high.sent.sci = { turn: 77, in: true }
    e.assignSchool(s, [])
    return s.school === e.highs.sci.name
  },
  // 원서를 내는 보기를 정말로 골라 본다.
  보기: () => {
    const s = sample(79),
      item = { kind: 'story', id: 'p-work-form', week: 0 }
    e.setAim(s, 'work', 'child')
    s.queue = [item]
    return e.openStory(s, item).picks.some((p) => {
      const t = copy(s)
      e.choose(t, t.queue[0], p.i)
      return t.high.sent.work
    })
  },
  발표: () => {
    const s = sample(80)
    s.high.sent.work = { turn: 79, in: null }
    e.issueMonth(s)
    return s.queue.some((q) => q.kind === 'highday' && q.key === 'work')
  },
}
const ready = Object.fromEntries(
  Object.entries(wired).map(([name, work]) => {
    try {
      return [name, !!work()]
    } catch {
      return [name, false]
    }
  }),
)
const wait = (...names) => {
  const left = names.filter((n) => !ready[n])
  return left.length ? '아직 안 이어진 셈 ' + left.join(', ') : ''
}
console.log('이어진 셈: ' + (Object.keys(ready).filter((k) => ready[k]).join(', ') || '없음'))

// ── 키우는 방식 ──
const boards = {
  sci: ['academy:1', 'academy:4', 'self:1', 'self:4', 'hobby:2', 'family', 'rest'],
  lang: ['academy:2', 'academy:0', 'self:2', 'self:0', 'hobby:4', 'family', 'rest'],
  art: ['academy:5', 'academy:5', 'hobby:5', 'self:0', 'self:2', 'family', 'rest'],
}
// 지치거나 돈이 떨어지면 쉬어 가면서 한쪽에 몰아준 집
const focus = (name, from) => (s) => {
  const calm = ways['읽는 공부'](s)
  return s.turn < from || s.turn >= 84 || s.피로 > 66 || s.스트레스 > 68 || s.현금 < 0 ? calm : { ...calm, dir: 'study', board: boards[name] }
}
const started = (i) => {
  const { options, seed } = familyOf(i)
  return e.startFamily({ ...options, area: undefined }, seed)
}
const smart = (season) => {
  const plain = { ...policyOf('골고루'), season },
    awake = { ...plain, pick: e.autoPolicy('balance').pick }
  let n = 0
  return (s, until) => {
    for (let guard = 0; s.turn < until && guard < 9000; guard++) {
      const item = e.current(s)
      if (item?.kind === 'end') break
      if (item) e.autoItem(s, item, n++ % 2 ? awake : plain)
      else e.weekTick(s)
    }
    return s
  }
}
// 그 집을 중3 12월까지 키우면서 원서 달마다 붙을 확률을 적는다. 목표도 준비도 없는 집의 값이다.
function chances(season, i, aim = '') {
  const s = started(i),
    run = smart(season),
    odds = {}
  if (aim) {
    run(s, 57)
    e.setAim(s, aim, 'child')
  }
  for (const [turn, list] of [
    [74, ['gift']],
    [77, ['sci']],
    [79, ['art', 'work']],
    [81, ['lang', 'jasa']],
  ]) {
    run(s, turn)
    for (const k of list) odds[k] = e.highOdds(s, k)
  }
  odds.both = 1 - (1 - odds.gift) * (1 - odds.sci)
  return odds
}

test('표와 함수: 8-2에 적은 이름과 모양', () => {
  assert.deepEqual(Object.keys(e.highs).sort(), [...kinds].sort())
  for (const row of Object.values(e.highs)) {
    assert.equal(row.gap.length, 5)
    assert.equal(row.power.length, 6)
    assert.equal(row.doc.length, 4)
    for (const k of ['name', 'also', 'stage', 'fee', 'first', 'commute', 'dorm']) assert(k in row, k)
  }
  assert.equal(e.highs.jasa.name, e.jasaSchool)
  assert.deepEqual([...e.highSkips.jasa].sort(), [...e.jasaSkips].sort(), '자사고에 안 오는 이야기가 두 곳에서 다르다')
  // 중학교 때 이야기에서 목표를 벌써 붙이는 집도 있다. 여기서는 안 붙인 집에서 시작한다.
  let s
  for (let i = 3; !s || s.high.aim; i++) smart(ways.골고루)((s = started(i)), 60)
  for (const kind of kinds) {
    const near = e.highNear(s, kind)
    assert(near.odds >= 0 && near.odds <= 1 && near.word && near.lack && Array.isArray(near.rows), kind)
    for (const r of near.rows) assert(r.name && r.now && typeof r.ok === 'boolean', kind)
  }
  assert(e.highBest(s, 'jasa') !== 'jasa')
  assert.equal(e.aimNote(s), null)
  assert.deepEqual(e.aimBoard(s, 'balance'), [])
  assert(e.setAim(s, 'sci', 'parent') && !e.setAim(s, 'sci', 'parent'))
  const note = e.aimNote(s)
  assert(note.school === e.highs.sci.name && note.by.endsWith('정함') && [-1, 0, 1].includes(note.move) && note.left && note.lack)
  assert(e.aimBoard(s, 'balance').length > 2 && !e.aimBoard(s, 'easy').length)
  s.turn = 63
  const will = s.열정
  assert([-1, 0, 1].includes(e.aimCheck(s)))
  assert(s.열정 < will, '부모만 바라는 목표인데 아이 의욕이 안 내려갔다')
  const once = JSON.stringify(s)
  e.aimCheck(s)
  assert.equal(JSON.stringify(s), once, '한 계절에 두 번 움직였다')
})
test('원서 규칙: 같은 때에 겹쳐 낼 수 없는 학교가 있고, 접은 원서는 남는다', () => {
  const s = sample(74)
  assert(e.applyHigh(s, 'gift') && !e.applyHigh(s, 'gift'))
  s.high.sent.gift.in = false
  s.turn = 77
  assert(e.applyHigh(s, 'sci'))
  s.turn = 79
  for (const k of ['art', 'work', 'job', 'jasa']) assert(!e.applyHigh(s, k), '과학고 발표 전에 ' + k + ' 원서를 냈다')
  s.high.sent.sci.in = false
  s.turn = 81
  assert(e.applyHigh(s, 'jasa') && !e.applyHigh(s, 'lang') && e.shutFirst(s))
  assert(e.dropHigh(s, 'jasa') && e.shutFirst(s) && !e.highTaken(s) && !e.resultHigh(s, 'jasa').in)
  const t = sample(79)
  assert(e.applyHigh(t, 'lang') && e.dropHigh(t, 'lang') && !e.shutFirst(t), '12월 전에 접은 외고 원서는 안 쓴 것이다')
  assert(e.applyHigh(t, 'work') && !e.applyHigh(t, 'job'))
  t.high.sent.work.in = false
  t.turn = 80
  assert(e.applyHigh(t, 'job'))
  t.high.sent.job.in = true
  assert(e.highTaken(t) === e.highs.work.also && e.enterHigh(t) && e.highKind({ ...t, turn: 84 }) === 'work' && t.high.low)
})
test('세 해: 갈래마다 정해진 때에만 일반고로 옮기고, 옮기면 일반고 셈이 된다', () => {
  for (const [key, open, shut] of [
    ['jasa', 113, 114],
    ['gift', 101, 102],
    ['lang', 85, 84],
    ['art', 101, 102],
    ['work', 89, 90],
    ['job', 93, 101],
  ]) {
    const s = pupil(key, open)
    assert(e.highOf(s).fee === s.high.fee && e.canLeave({ ...s, turn: shut }), key)
    assert.equal(e.canLeave(s), '', key)
    assert(e.leaveHigh(s) && e.highKind(s) === 'local' && e.highOf(s).fee === 0 && e.towns[s.area][5].includes(s.school), key)
    assert(e.canLeave(s))
  }
  const doctor = e.colleges.find((c) => c.major === '의예과'),
    gift = pupil('gift', 114),
    sci = pupil('sci', 114)
  assert.equal(e.highOwes(gift, doctor), 600)
  assert.equal(e.highOwes(sci, doctor), 150)
  assert.equal(e.highOwes({ ...gift, turn: 126 }, doctor), 0)
  assert.equal(e.highOwes(gift, e.colleges.find((c) => c.major === '간호학')), 0)
  assert(e.highBars(gift, e.colleges.find((c) => c.kind === '교과')) && !e.highBars(pupil('', 114), doctor))
})
test('보기에 적는 낱말: 모르는 말은 그 자리에서 멈춘다', () => {
  const s = sample(74)
  assert(e.highDo(s, 'aim:sci prep+1 send:gift') && s.high.aim === 'sci' && s.high.prep === 1 && s.high.sent.gift)
  assert(e.highDo(s, 'more:gift-0.03') && s.high.sent.gift.more === -0.03)
  assert(e.highDo(s, 'aim:off') && s.high.aim === null && s.high.prep === 0)
  assert(e.highDo(s, 'hired') && s.flags.hired)
  assert.throws(() => e.highDo(s, 'fly:sci'))
})

// ── 1. 아무도 다 붙지 않는다 ──
test(`모든 학교에 다 붙는 집은 없다 (여섯 방식 ${N}집씩)`, () => {
  const rows = Object.entries(ways).map(([way, season]) => [way, Array.from({ length: N }, (_, i) => chances(season, i))])
  for (const [way, list] of rows)
    console.log('    ' + way.padEnd(8) + ['both', 'lang', 'jasa', 'art', 'work'].map((k) => k + ' ' + [0.1, 0.5, 0.9].map((p) => Math.round(100 * at(list.map((r) => r[k]), p))).join('/')).join('  '))
  const all = rows.flatMap(([, list]) => list)
  assert.equal(all.filter((r) => ['both', 'lang', 'jasa', 'art', 'work'].every((k) => r[k] > 0.6)).length, 0)
  assert(all.every((r) => r.work >= 0.15), '어디에도 갈 데가 없는 집이 있다')
})

// ── 2. 어느 집이든 고1 3월에 학교가 있다 ──
test('어느 집이든 고1 3월에 다닐 학교가 있다: 다 떨어져도, 남해여도, 따로 살아도', () => {
  let n = 0
  for (const key of ['', ...keys])
    for (const area of [0, 5, 6])
      for (const apart of [false, true]) {
        const s = e.startFamily({ name: '하은', girl: 1, mom: n % 2, area }, 2000 + n++)
        const run = smart(ways.골고루)
        run(s, 77)
        if (apart) s.flags.separate = 90
        // 가을에 원서를 새로 쓰는 이야기가 끼어들면 떨어진 집이 아니게 된다.
        for (const id of e.storyBook().all.keys()) if (/^(p-|c-fork)/.test(id)) s.seen[id] = 77
        if (key) {
          if (key === 'job') s.high.sent.work = { turn: 79, in: false }
          s.high.sent[key] = { turn: 79, in: false }
          s.high.aim = e.highKindOf(key)
        }
        run(s, 85)
        assert(s.school, `${key || '원서 없음'} ${e.towns[area][0]} ${apart ? '별거' : ''}`)
        assert.equal(e.highKind(s), 'local')
      }
})
when(wait('배정'), '붙은 집은 그 학교에 다닌다', () => {
  for (const [i, key] of keys.entries()) {
    const s = started(i),
      run = smart(ways.골고루)
    run(s, 77)
    s.high.sent[key] = { turn: 77, in: true }
    s.high.aim = e.highKindOf(key)
    run(s, 85)
    assert.equal(s.school, e.highName(s, key))
    assert.equal(s.high.fee, e.highs[e.highKindOf(key)].fee)
  }
})

// ── 3. 키운 대로 열린다 ──
test(`키운 대로 열린다: 수학·과학에 몰아준 집과 고루 키운 집 (${N}집씩)`, () => {
  const both = (season) => mid(Array.from({ length: N }, (_, i) => chances(season, i).both)),
    [hard, even] = [both(focus('sci', 24)), both(ways.골고루)]
  console.log(`    영재·과학고 두 번 합쳐 가운데 집: 초5부터 몰아준 집 ${pct(hard)}, 고루 키운 집 ${pct(even)}`)
  assert(hard >= 0.4 && hard <= 0.6, pct(hard))
  assert(even < 0.05, pct(even))
})
when(wait('시간표'), `중1 겨울에 목표를 붙이고 추천 시간표만 눌러도 길이 열린다 (${N}집씩)`, () => {
  const n = mid(Array.from({ length: N }, (_, i) => chances(ways['읽는 공부'], i, 'sci').both))
  console.log('    가운데 집 ' + pct(n))
  assert(n >= 0.15 && n <= 0.35, pct(n))
})

// ── 4~7. 같은 아이를 여섯 학교에 넣어 고3 9월까지 ──
const kid = process.argv.find((a, i) => process.argv[i - 1] === '--kid') || '',
  raised = Object.fromEntries(
    Object.entries({ 고루: ways['읽는 공부'], 이과: focus('sci', 48), 외국어: focus('lang', 48), 예체능: focus('art', 48) }).filter(([k]) => !kid || k === kid),
  )
let trial = null
const sameChild = () =>
  (trial ??= Object.fromEntries(
    Object.entries(raised).map(([kid, season]) => [
      kid,
      Array.from({ length: N }, (_, i) => {
        const start = smart(season)(started(i), 84)
        return Object.fromEntries(
          kinds.map((kind) => {
            const s = copy(start)
            if (kind !== 'local') e.enterHigh(s, kind)
            smart(season)(s, 114)
            const open = e.colleges.filter((c) => !e.eligibility(s, c) && !e.highBars(s, c)),
              sat = e.csat(s),
              won = (c) => e.earlyScore(s, c) >= c.bar || (c.regular === '수능' && e.regularScore(s, c, sat) >= c.cut)
            s.sat = sat
            return [kind, { best: Math.max(0, ...open.filter(won).map((c) => c.bar)), sat: sat.mean, doctor: open.some((c) => e.doctorish(c) && won(c)), cash: s.현금 }]
          }),
        )
      }),
    ]),
  ))
const heavy = (...names) => wait(...names) || (long ? '' : '몇 분 걸린다. --long 을 붙이면 돈다')
const slow = (why, title, work) => when(why, title, work, run)
const table = (work) => Object.entries(sameChild()).forEach(([kid, list]) => work(kid, list))
slow(heavy('내신', '배우는힘', '서류', '돈', '기숙사'), '정답 학교가 없다: 어느 갈래 아이에게도 한 학교가 절반을 넘지 않는다', () => {
  const bad = []
  table((kid, list) => {
    const wins = Object.fromEntries(kinds.map((k) => [k, 0]))
    for (const row of list) {
      const top = kinds.filter((k) => row[k].best === Math.max(...kinds.map((q) => row[q].best)))
      for (const k of top) wins[k] += 1 / top.length / list.length
    }
    console.log(`    ${kid}: ` + kinds.map((k) => `${k} ${pct(wins[k])} (기준 ${mean(list.map((r) => r[k].best)).toFixed(1)})`).join('  '))
    for (const k of kinds) if (wins[k] > 0.5) bad.push(`${kid} 아이는 ${k} 가 ${pct(wins[k])}`)
    if (wins.local < 0.15) bad.push(`${kid} 아이는 일반고가 ${pct(wins.local)}`)
  })
  assert(!bad.length, bad.join(' · '))
})
slow(heavy('내신', '배우는힘', '기숙사'), '수능이 한 학교로 쏠리지 않는다', () => {
  const bad = []
  table((kid, list) => {
    const gap = Object.fromEntries(kinds.map((k) => [k, mean(list.map((r) => r[k].sat - r.local.sat))]))
    console.log(`    ${kid}: ` + kinds.map((k) => `${k} ${gap[k].toFixed(1)}`).join('  '))
    for (const k of kinds) if (gap[k] > 1.5 || gap[k] < (k === 'work' ? -6 : -5)) bad.push(`${kid} ${k} ${gap[k].toFixed(1)}`)
  })
  assert(!bad.length, bad.join(' · '))
})
slow(heavy('서류', '막힌원서'), '의대: 영재·과학고에서 바로 가는 아이는 일반고의 절반 아래다', () => {
  const all = Object.values(sameChild()).flat(),
    rate = (k) => mean(all.map((r) => +r[k].doctor))
  console.log(`    일반고 ${pct(rate('local'))}, 영재·과학고 ${pct(rate('sci'))}`)
  // 갈래 하나만 재면 마흔여덟 집이라 서너 집에 흔들린다. 정시로 가는 길은 학교를 안 가린다.
  assert(rate('sci') <= rate('local') * (kid ? 0.6 : 0.5))
})
// 보기를 아무거나 고르는 부모는 일반고에 보내도 통장이 비어서 학교 탓인지 알 수 없다. 이야기의 보기는 돈까지 따져 고르는 자동 부모에게 맡긴다.
slow(heavy('돈'), '돈: 다달이 70만 원 학교에 보내고 학원 하나를 끊은 맞벌이 집은 절반 넘게 고3 9월에 통장이 남는다', () => {
  const cash = { 일반고: [], '70만 원 학교, 학원 하나 끊음': [], '70만 원 학교, 그대로': [] },
    plan = { ...policyOf('읽는 공부'), pick: e.autoPolicy('balance').pick },
    // 첫 등록금 날 학원 하나를 끊은 집. 그 뒤로도 추천 시간표에서 학원 하나를 뺀다.
    less = (t) => {
      const c = plan.season(t),
        board = [...e.planBoard(t, c.dir)],
        k = board.findIndex(e.lessonKind)
      if (k >= 0) board[k] = 'self:' + board[k].split(':')[1]
      return { ...c, board }
    }
  for (let i = 1; i < N * 3; i += 3) {
    const base = e.fastForward(started(i), 84, plan)
    assert.equal(base.family.diff, 1)
    for (const name of Object.keys(cash)) {
      const s = copy(base)
      if (name === '일반고') Object.assign(s, { school: e.towns[s.area][5][0], high: { ...s.high, fee: null } })
      else e.enterHigh(s, i % 2 ? 'jasa' : 'lang')
      cash[name].push(e.fastForward(s, 114, name.endsWith('끊음') ? { ...plan, season: less } : plan).현금)
    }
  }
  const left = Object.fromEntries(Object.entries(cash).map(([k, l]) => [k, mean(l.map((n) => +(n >= 0)))]))
  for (const [k, l] of Object.entries(cash)) console.log(`    ${k}: 통장이 0 위인 집 ${pct(left[k])}, 가운데 ${Math.round(mid(l))}만 원`)
  assert(left['70만 원 학교, 학원 하나 끊음'] > 0.5)
})

// ── 8. 멈추는 횟수 ──
// 그 집을 끝 달까지 놀면서 멈춘 일을 센다. 계절 화면과 저절로 지나가는 일은 세지 않는다.
// off 는 고등학교 입시 이야기를 하나도 안 겪게 한 같은 집이다.
function halts(i, { off, aim, school, from = 24, until = 86 }) {
  const s = started(i),
    plain = policyOf('읽는 공부'),
    awake = { ...plain, pick: e.autoPolicy('balance').pick }
  let n = 0,
    all = 0,
    high = 0,
    set = false
  if (off) for (const id of e.storyBook().all.keys()) if (id.startsWith('p-')) s.seen[id] = 0
  for (let guard = 0; s.turn < until && guard < 9000; guard++) {
    if (aim && !set && s.turn >= 57) set = e.setAim(s, aim, 'both')
    if (school != null && !set && s.turn >= 83) {
      set = true
      s.school = ''
      if (!school || !e.enterHigh(s, school)) Object.assign(s, { school: e.towns[s.area][5][0], commute: 12 })
    }
    const item = e.current(s)
    if (item?.kind === 'end') break
    if (!item) {
      e.weekTick(s)
      continue
    }
    if (s.turn >= from && item.kind !== 'season' && !e.passOf(s, item)) {
      all++
      if (item.kind === 'highday' || item.id?.startsWith('p-')) high++
    }
    e.autoItem(s, item, n++ % 2 ? awake : plain)
  }
  return { all, high }
}
const few = Math.min(N, 8),
  // 같은 씨앗이라도 이야기 하나가 빠지면 그 뒤가 다 달라져서, 멈춘 횟수는 집마다 열 번 가까이 오르내린다. 여덟 집으로 재면 우연히 떨어지거나 붙는다.
  many = 72,
  plenty = 24,
  houses = (options, count = few) => Array.from({ length: count }, (_, i) => halts(i, options))
test(`멈춤: 초5부터 고1 봄까지 입시 때문에 늘어난 멈춤이 두 번쯤이고, 한 갈래에서 평균 다섯 번을 넘지 않는다 (${many}집)`, () => {
  const count = (list) => mean(list.map((r) => r.all)),
    before = count(houses({ off: true }, many)),
    after = count(houses({}, many))
  console.log(`    입시 이야기가 없을 때 ${before.toFixed(1)}번, 있을 때 ${after.toFixed(1)}번`)
  // 정한 것은 두 번 안쪽이다. 일흔두 집으로 재도 한 번쯤은 흔들려서 세 번을 넘으면 틀린 것으로 본다. 90집으로 쟀을 때 1.7번이었다.
  assert(after - before <= 3, (after - before).toFixed(1) + '번 늘었다')
  const rows = kinds.map((aim) => [aim, houses({ aim })])
  console.log('    목표마다 입시로 멈춘 수(평균/가장 많은 집): ' + rows.map(([aim, l]) => `${aim} ${mean(l.map((r) => r.high)).toFixed(1)}/${Math.max(...l.map((r) => r.high))}`).join('  '))
  for (const [aim, l] of rows) assert(mean(l.map((r) => r.high)) <= 5, aim)
})
// 기숙사 집은 시험 전날 밤이 안 오고 아이가 집에서 겪는 이야기도 적다. 회사에 뽑힌 고3은 원서와 수능이 없다. 이 둘은 조금 덜 멈춰서 0.4번까지 둔다.
test(`멈춤: 고등학교 세 해는 갈래끼리 한 달에 0.3번, 과학고와 공고는 0.4번 안쪽으로 차이 난다 (${plenty}집씩)`, () => {
  const rows = kinds.map((k) => [k, mean(houses({ school: k === 'local' ? '' : k, from: 84, until: 120 }, plenty).map((r) => r.all)) / 36])
  console.log('    한 달에 ' + rows.map(([k, n]) => k + ' ' + n.toFixed(2)).join('  '))
  const gap = (list) => Math.max(...list.map(([, n]) => n)) - Math.min(...list.map(([, n]) => n))
  const usual = rows.filter(([k]) => !['sci', 'work'].includes(k))
  assert(gap(usual) <= 0.3, '일반고, 자사고, 외고, 예고끼리 ' + gap(usual).toFixed(2))
  assert(gap(rows) <= 0.4, '여섯 갈래 모두 ' + gap(rows).toFixed(2))
})

// ── 9. 기숙사 아이한테 평일 집 장면이 안 나온다 ──
test(`기숙사: 학기 중 평일에 아이가 집에 있는 글이 하나도 없다 (${few}집)`, () => {
  const bad = new Set()
  let lines = 0,
    tales = 0
  for (let i = 0; i < few; i++) {
    const s = started(i * 3 + 1),
      plain = policyOf('읽는 공부'),
      awake = { ...plain, pick: e.autoPolicy('balance').pick }
    let n = 0,
      in3 = false
    for (let guard = 0; s.turn < 119 && guard < 9000; guard++) {
      if (!in3 && s.turn >= 83) {
        in3 = true
        s.school = ''
        e.enterHigh(s, i % 2 ? 'sci' : 'gift')
      }
      const item = e.current(s),
        away = e.dormWeek(s),
        term = e.dormTerm(s),
        at = e.stamp(s) + ' ' + (away ? '기숙사' : '집')
      if (item?.kind === 'end') break
      if (!item) {
        for (const l of e.weekTick(s).lines) {
          if (!term || !l.text) continue
          lines++
          // 식구 단톡방에는 기숙사에 있는 아이도 들어 있다.
          if (['dorm', 'high'].includes(l.act) || l.place === 'chat') continue
          // 시험 점수가 나왔다는 소식은 아이가 집에 없어도 온다. 아이가 한 말이 붙으면 전화로 한 말이어야 한다.
          if (l.act === 'exam' && (!l.text.includes('“') || l.text.includes('전화로'))) continue
          // 힘이 보이는 줄 가운데 학교에서 벌어진 일은 기숙사에 있는 아이가 전화로 들려준 것이다.
          // 물건 줄은 아이가 없어도 되는 것(alone)만 골라 낸다. 집에 남은 물건 얘기라 아이 이름이 나올 수 있다.
          if (away && (l.kept || l.thing || l.pet) && e.adultsOnly.has(l.who)) continue
          if (away && l.act === 'grew' && !['living', 'desk', 'room', 'dinner', 'kitchen', 'door', 'fridge'].includes(l.place)) continue
          if (away ? l.text.includes(s.name) || !e.adultsOnly.has(l.who) : l.act !== 'dormhome' && e.weekdayTalk.test(l.text) && l.text.includes(s.name)) bad.add(`${at} [${l.act}] ${l.text}`)
        }
        continue
      }
      if (term && item.kind === 'story') {
        const x = e.storyOf(item.id)
        tales++
        if (away && !item.affair && !e.adultsOnly.has(e.castOf(s, x)) && !x.id.startsWith('g-sci-')) bad.add(`${at} 이야기 ${x.id}`)
      }
      e.autoItem(s, item, n++ % 2 ? awake : plain)
    }
  }
  console.log(`    학기 중 줄 ${lines}개, 이야기 ${tales}개`)
  assert(!bad.size, [...bad].slice(0, 8).join('\n    '))
})

// ── 10. 자동 플레이 ──
test(`자동 부모 여섯이 모두 졸업까지 가고, 아이 말대로 하는 부모한테서 네 갈래가 넘게 나온다 (${few}집, 아이 말대로는 ${N * 5}집)`, () => {
  for (const way of ['study', 'balance', 'like', 'easy', 'save', 'free'])
    for (let i = 0; i < Math.ceil(few / 3); i++) {
      const s = e.fastForward(started(i + 5), 119, e.autoPolicy(way))
      assert(s.turn >= 119 && s.school && s.academic.length === 6, `${way} ${i}`)
    }
  const went = {}
  for (let i = 0; i < N * 5; i++) {
    const s = e.fastForward(started(i), 84, e.autoPolicy('like')),
      kind = e.wentTo(s) === 'sci' && s.school === e.highNames.gift ? 'gift' : e.wentTo(s) === 'work' && s.high.low ? 'job' : e.wentTo(s)
    went[kind] = (went[kind] || 0) + 1
  }
  console.log('    아이 말대로: ' + Object.entries(went).map(([k, n]) => `${k} ${n}집`).join(' '))
  assert(Object.keys(went).length >= 4, Object.keys(went).join(' '))
})

// ── 11. 3.0에서 하던 집 ──
const thrift = policyOf('골고루')
// 그때 저장으로 되돌린다. 3.0에는 고등학교 칸이 없었다.
const oldHouse = (i, turn, edit = () => {}) => {
  const s = started(i)
  smart(ways.골고루)(s, turn)
  edit(s)
  delete s.high
  return e.mendSave(JSON.parse(JSON.stringify(s)))
}
const graduates = (s, where) => {
  for (let guard = 0; guard < 9000; guard++) {
    const item = e.current(s)
    if (item?.kind === 'end') break
    if (item) e.autoItem(s, item, thrift)
    else e.weekTick(s)
    assert(s.turn < 120, where + ': 졸업하지 못했다')
  }
  assert(s.school && s.academic.length === 6, where)
  assert(leaveSchool(s, 0) !== false, where)
}
test('3.0 저장: 중3 10월부터 고3까지 어디에서 멈췄든 졸업까지 간다', () => {
  const wrote = (s) => {
      s.flags.jasa = 81
      s.seen['c-fork'] = 79
    },
    paid = (s) => {
      wrote(s)
      s.seen['c-interview'] = 81
      s.seen['c-pass'] = 82
      s.flags.jasago = true
      // 그때는 2월에 학교가 정해졌다.
      s.school = ''
      s.commute = 12
    },
    early = (s) => {
      s.school = ''
      s.commute = 12
    }
  for (const [i, [turn, edit, name]] of [
    [79, undefined, '중3 10월'],
    [80, wrote, '중3 11월, 자사고에 원서'],
    [81, wrote, '중3 12월, 자사고에 원서'],
    [82, wrote, '중3 1월, 발표 전'],
    [83, paid, '중3 2월, 자사고에 등록'],
    [83, early, '중3 2월, 배정 전'],
    [90, undefined, '고1 9월'],
    [112, undefined, '고3 7월'],
  ].entries()) {
    const s = oldHouse(i, turn, edit)
    if (edit && edit !== early) assert(s.high.sent.jasa, name + ': 낸 원서가 사라졌다')
    graduates(s, name)
    if (edit === paid) assert.equal(s.high.fee ?? 45, 45, name)
  }
})
test('3.0 저장: 별마루고에 다니던 집은 다달이 45만 원 그대로다', () => {
  const s = oldHouse(4, 90, (s) => {
    s.school = e.jasaSchool
    s.commute = 48
  })
  assert(e.highKind(s) === 'jasa' && s.high.fee === null && e.highOf(s).fee === 45)
  assert.equal(-e.monthMoney(s).rows.find(([name]) => name === '고등학교 등록금')[1], 45)
  graduates(s, '별마루고 저장')
})
test('예전 저장도 고등학교 칸이 생기고 그대로 이어진다', () => {
  for (const file of ['./old-save.json', './old-save-20.json'].map((f) => new URL(f, import.meta.url))) {
    assert(existsSync(file))
    const kept = JSON.parse(readFileSync(file, 'utf8'))
    for (const [name, z] of Object.entries(kept.family ? { [file.pathname.split('/').at(-1)]: kept } : kept)) {
      if (!z?.family) continue
      const s = e.mendSave(z)
      assert(s.high && Array.isArray(s.high.log) && !s.high.aim, name)
      if (s.turn < 119) e.fastForward(s, 119, thrift)
      if (s.turn >= 84) assert(s.school, name)
    }
  }
})

// ── 12. 다시 열어도 같다 ──
test('같은 씨앗이면 붙고 떨어지는 것이 다시 열어도 같다', () => {
  let won = 0
  for (let i = 0; i < 40; i++)
    for (const key of keys) {
      const s = sample(81, 3000 + i)
      for (const k of e.skills) s[k] = 74 + (i % 9)
      s.high.sent[key] = { turn: 79, in: null }
      const again = copy(s),
        first = e.resultHigh(s, key)
      again.week = 3
      assert.deepEqual(e.resultHigh(again, key), first)
      // 한번 난 발표는 성적이 달라져도 안 바뀐다.
      for (const k of e.skills) s[k] = first.in ? 20 : 99
      assert.deepEqual(e.resultHigh(s, key), first)
      won += first.in
    }
  assert(won > 20 && won < 260, String(won))
})

if (skipped) console.log(`\n건너뛴 시험 ${skipped}개`)
finish()
