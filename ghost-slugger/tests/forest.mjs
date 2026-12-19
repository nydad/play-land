// 한 번도 체력, 적의 위치, 회피 판정이나 진행도를 덮어쓰지 않는 8구역 대조 실험.
// node tests/forest.mjs [시드 수] [세부 기록을 볼 시드]
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { levels } from '../src/content.js'
import { drive } from './sim.mjs'

const dt = 1 / 60
const policies = [
  { name: '공격 우선', wait: 0, attention: 0.6 },
  { name: '8초 유도', wait: 8, attention: 0.6 },
  { name: '8초 집중', wait: 8, attention: 1 },
  { name: '12초 집중', wait: 12, attention: 1 },
]
const randomStream = (seed) => () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}

// 1~7구역은 모두 같은 조작과 부적 선택으로 진행한다. 중간에 쓰러진 판은
// 8구역 도달 수에서 제외한다. 8구역에서는 중간 반응 속도와 오차를 적용한다.
function reachForest(seed, level, pair) {
  const g = new Run({ seed, level, kit: 0 })
  for (let frame = 0; frame < 600 / dt; frame++) {
    if (g.phase === 'lost') return null
    if (g.phase === 'pick') {
      let index = 0
      // 같은 판의 마지막 보상에서만 선택을 바꾼다. 비교 부적은 공격을
      // 멈춘 동안 체력·이동·기력·방어·회피를 바꾸지 않는 것만 허용한다.
      if (g.stage === 6 && pair) {
        const wind = g.cards.indexOf(5)
        const other = g.cards.findIndex((id) => [0, 1, 2, 3, 6, 10, 11, 12, 14, 15].includes(id))
        if (wind < 0 || other < 0) return null
        index = pair === 'wind' ? wind : other
      }
      g.choose(index)
    }
    if (g.stage === 7) {
      assert.equal(g.zone[0], 'forest')
      assert.equal(g.mission.target, 2)
      assert.equal(g.mission.value, 0)
      return g
    }
    g.tick(dt, [drive(g, g.players[0], 2)])
  }
  throw Error('8구역 진입 지연 ' + JSON.stringify({ seed, level }))
}

function pilot(seed, policy) {
  const random = randomStream(seed * 317 + 17)
  const noise = (spread) => (random() * 2 - 1) * spread
  const seen = new WeakMap()
  let next = 0,
    held = {},
    plan = null
  return (g, frame, waiting) => {
    if (g.go) {
      plan = null
      next = frame
      return g.nav
    }
    const p = g.players[0]
    let special = false
    if (frame >= next) {
      next = frame + 6 + Math.floor(random() * 7)
      const distance = (e) => Math.hypot(e.x - p.x, (e.y - p.y) * 1.65)
      const alive = g.enemies.filter((e) => e.hp && !e.entry).sort((a, b) => distance(a) - distance(b))
      const melee = alive.filter((e) => e.type !== 1)
      const warnings = melee
        .filter(
          (e) =>
            e.mode === 'wind' && ['punch', 'rush', 'smash'].includes(e.kind) && distance(e) < e.range + 75
        )
        .sort((a, b) => a.clock - b.clock)
      const t = waiting ? (warnings[0] ?? melee[0] ?? alive[0]) : alive[0]
      if (!t) {
        plan = null
        held = {}
        return held
      }
      // 적을 향해 줄을 맞춘다. 유도 중에는 평타와 백호를 모두 보류하고
      // 적이 먼저 접근하게 둔다. 공격이 시작된 뒤에는 예고가 보인 방향을 기억한다.
      const dx = t.x - p.x + noise(19),
        dy = t.y - p.y + noise(19)
      held = {
        x: !waiting && Math.abs(dx) > 82 ? Math.sign(dx) : 0,
        y: Math.abs(dy) > 17 ? Math.sign(dy) : 0,
        attack: !waiting && (Math.abs(dx) < 143 || g.shots.some((s) => !s.owner && distance(s) < 160)),
      }
      special = !waiting && p.energy >= 100 && alive.length >= 2 && random() < 0.61
      for (const e of warnings) {
        if (seen.get(e) === e.turn) continue
        seen.set(e, e.turn)
        if (random() >= (waiting ? policy.attention : 0.6)) continue
        // 한 번 본 공격은 다시 보정하지 않는다. 입력까지 최소 8프레임이
        // 걸리며, 의도한 시점에는 ±8프레임 오차가 있다.
        const lead = waiting ? 0.07 : 0.14
        const at = frame + Math.max(8, Math.round((e.clock - lead) * 60 + noise(8)))
        if (!plan || at < plan.at) plan = { at, dir: Math.sign(e.x - p.x) }
      }
    }
    if (plan && frame >= plan.at) {
      const dir = plan.dir
      plan = null
      if (waiting) return { x: dir, dodge: true }
      return { ...held, dodge: true, special }
    }
    return { ...held, special }
  }
}

function trial(seed, level, policy, verbose, pair) {
  const g = reachForest(seed, level, pair)
  if (!g) return null
  const p = g.players[0]
  const initial = [g.state, p.hp, p.max, p.energy, p.guard, ...g.perks]
  const input = pilot(seed, policy)
  let attempts = 0,
    parries = 0,
    cost = 0,
    interrupts = 0,
    first = null,
    second = null,
    activeWin = false
  const trace = []
  for (let frame = 0; frame < 120 / dt && g.phase === 'fight'; frame++) {
    const waiting = frame < policy.wait / dt && g.mission.status === 'active'
    const keys = input(g, frame, waiting)
    const hp = p.hp,
      used = p.usedLife,
      before = p.parry
    if (waiting) {
      assert.ok(!keys.attack && !keys.special)
      if (keys.dodge) attempts++
    }
    const threats = waiting && g.has(5) ? g.enemies.filter((e) => e.mode === 'wind' && e.kind !== 'orb') : []
    g.tick(dt, [keys])
    for (const e of threats) if (p.dashHit?.has(e) && e.mode !== 'wind' && (e.stun || !e.hp)) interrupts++
    const time = (frame + 1) * dt
    if (waiting) cost += !used && p.usedLife ? hp : Math.max(0, hp - p.hp)
    if (p.parry > before) {
      parries++
      if (parries === 1) first = time
      if (parries === 2) {
        second = time
        activeWin = waiting
        assert.equal(g.mission.status, 'done')
        assert.equal(g.mission.value, 2)
      }
    }
    if (verbose && (keys.dodge || p.parry > before || p.hp < hp))
      trace.push([
        time.toFixed(2),
        keys.dodge ? '입력' : '',
        p.parry > before ? '절묘' : '',
        p.hp,
        g.mission.value,
      ])
  }
  assert.ok(
    ['clear', 'dying'].includes(g.phase),
    '8구역 진행 정체 ' + JSON.stringify({ seed, level, policy })
  )
  const cleared = g.phase === 'clear'
  const done = g.completed.includes(7)
  assert.equal(done, cleared && second !== null)
  if (verbose) console.log('시드', seed, levels[level][0], policy.name, JSON.stringify(trace))
  return {
    seed,
    initial,
    attempts,
    first,
    second,
    activeWin,
    cost,
    interrupts,
    cleared,
    done,
    dashHit: g.has(5),
  }
}

function report(rows) {
  const count = (key) => rows.filter((r) => r[key]).length
  const average = (values) =>
    values.length ? +(values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : null
  const times = rows
    .filter((r) => r.activeWin)
    .map((r) => r.second)
    .sort((a, b) => a - b)
  const middle = Math.floor(times.length / 2)
  return {
    arrived: rows.length,
    cleared: count('cleared'),
    first: count('first'),
    second: count('second'),
    whileWaiting: count('activeWin'),
    completed: count('done'),
    medianSeconds: average(times.slice(Math.max(0, middle - (times.length % 2 ? 0 : 1)), middle + 1)),
    meanButtons: average(rows.map((r) => r.attempts)),
    meanHpLost: average(rows.map((r) => r.cost)),
    interruptedWarnings: rows.reduce((s, r) => s + r.interrupts, 0),
    dashCharm: rows.filter((r) => r.dashHit && r.done).length + '/' + count('dashHit'),
    noDashCharm: rows.filter((r) => !r.dashHit && r.done).length + '/' + (rows.length - count('dashHit')),
  }
}

const n = Number(process.argv[2] || 48),
  detail = Number(process.argv[3])
assert.ok(Number.isSafeInteger(n) && n > 0)
for (const level of [1, 2]) {
  let warmup = null
  for (const policy of policies) {
    const rows = Array.from({ length: n }, (_, i) => trial(i + 1, level, policy, detail === i + 1)).filter(
      Boolean
    )
    const states = rows.map((r) => [r.seed, ...r.initial])
    if (warmup) assert.deepEqual(states, warmup, '조작 조건별 8구역 진입 상태가 다름')
    else warmup = states
    console.log(levels[level][0], policy.name, JSON.stringify(report(rows)))
  }
  // 7구역에서 바람 학을 실제로 제시받은 앞쪽 시드만 두 번 진행한다.
  // 공격 재개 전의 성공 횟수로 비교하면 이후의 공격 부적 효과도 배제된다.
  const paired = [],
    target = Math.min(24, n)
  for (let seed = 1; paired.length < target && seed <= target * 40; seed++) {
    const wind = trial(seed, level, policies[2], false, 'wind')
    if (!wind) continue
    const other = trial(seed, level, policies[2], false, 'other')
    assert.ok(wind.dashHit && !other.dashHit)
    assert.deepEqual(
      wind.initial.slice(0, -1),
      other.initial.slice(0, -1),
      '마지막 부적 외에 진입 상태가 다름'
    )
    paired.push({ seed, wind, other })
  }
  assert.equal(paired.length, target, '마지막 보상에 바람 학이 나온 시드 부족')
  console.log(levels[level][0], '대조 시드', paired.map((r) => r.seed).join(','))
  for (const k of ['wind', 'other'])
    console.log(levels[level][0], '마지막 부적', k, JSON.stringify(report(paired.map((r) => r[k]))))
}
