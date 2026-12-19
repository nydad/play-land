// 게임에 있는 입력, 장비, 부적 선택만으로 여러 반응 지연을 비교한다.
// 사람의 승률을 예측하는 모형은 아니다. node tests/human-sim.mjs [조건별 시드 수]
import { Run } from '../src/game.js'
import { chaseBot, inRange } from '../src/chase.js'
import { levels, kits, charms, linked } from '../src/content.js'
import { variantNames } from '../src/variants.js'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const hazards = { 1: ['cages', 'pitch'], 4: ['harbor', 'wave'], 7: ['altar', 'bolt'] }

const controls = {
  // 입력 수정 간격(프레임), 조준 오차(px), 회피 계획 확률, 추가 지연, 필살기 사용 확률
  novice: [10, 18, 31, 0.22, 12, 0.28],
  regular: [6, 12, 19, 0.6, 8, 0.61],
  expert: [4, 8, 10, 0.94, 4, 0.91],
}
const rng = (seed) => () => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const sum = (a) => a.reduce((s, n) => s + n, 0)
const average = (a) => (a.length ? Number((sum(a) / a.length).toFixed(1)) : null)

class ObservedRun extends Run {
  damage = Array.from({ length: 9 }, () => ({ total: 0, returned: 0, tiger: 0 }))
  variants = variantNames.map(() => ({ spawned: 0, warnings: 0, attacks: 0, hits: 0, loss: 0 }))
  seen = new WeakSet()
  braced = new Set()
  retaliated = new Set()
  counters = [0, 0, 0]
  text(x, y, label, ...rest) {
    const index = ['되치기!', '약수 회수!', '빈틈!'].indexOf(label)
    if (index >= 0) this.counters[index]++
    return super.text(x, y, label, ...rest)
  }
  enemy(e, dt) {
    if (e.variant == null) return super.enemy(e, dt)
    this.sourceStats = this.variants[e.variant]
    if (!this.seen.has(e)) {
      this.seen.add(e)
      this.sourceStats.spawned++
    }
    super.enemy(e, dt)
    this.sourceStats = null
  }
  warn(e, p, kind) {
    if (e.variant != null) this.variants[e.variant].warnings++
    super.warn(e, p, kind)
  }
  strike(e) {
    if (e.variant != null) this.variants[e.variant].attacks++
    if (e.braced) this.retaliated.add(e)
    super.strike(e)
  }
  projectiles(dt) {
    // 쌍발 귀불과 다른 투사체가 같은 프레임에 겹쳐도 실제 발사자를 따른다.
    // 복사한 배열에서만 현재 처리하는 투사체를 기록하며 순서와 원소는 유지한다.
    const shots = this.shots
    if (shots.some((s) => !s.owner && s.source?.variant != null)) {
      const run = this
      this.shots = shots.slice()
      this.shots[Symbol.iterator] = function* () {
        try {
          for (const s of shots) {
            run.sourceStats = run.variants[s.source?.variant]
            yield s
          }
        } finally {
          run.sourceStats = null
        }
      }
    }
    super.projectiles(dt)
  }
  harm(p, dmg, dir, low) {
    const hp = p.hp,
      revived = p.usedLife
    super.harm(p, dmg, dir, low)
    if (!this.sourceStats) return
    const loss = !revived && p.usedLife ? hp : hp - p.hp
    if (loss > 0) {
      this.sourceStats.hits++
      this.sourceStats.loss += loss
    }
  }
  hit(p, e, base, force, dir, tag) {
    const before = e.hp
    // 마지막 반사구로 처치하면 hit() 안에서 투사체가 지워진다.
    const returned =
      e.boss &&
      tag === 'shot' &&
      this.shots.some((s) => s.kind === 'return' && s.damage === base && s.owner === p && s.hit.has(e))
    super.hit(p, e, base, force, dir, tag)
    if (e.braced) this.braced.add(e)
    if (!e.boss || !before) return
    const bucket = this.damage[this.stage]
    const value = before - e.hp
    bucket.total += value
    if (returned) bucket.returned += value
    if (tag === 'tiger') bucket.tiger += value
  }
}

function controller(style, seed, counterRush) {
  const [min, max, spread, evade, delay, summon] = controls[style]
  const r = rng(seed),
    noisy = () => (r() * 2 - 1) * spread
  let next = 0,
    held = {},
    dodging = Infinity,
    swingAt = Infinity,
    pitch,
    step = 0
  const seen = new WeakMap()
  return (g, p) => {
    step++
    if (g.phase === 'bonus') {
      const b = g.derby
      if (b.kind === 'chase') return chaseBot(g, p)
      if (b.flight && b.ball !== pitch) {
        pitch = b.ball
        swingAt = step + Math.round(((pitch.x - 290) * 60) / pitch.speed + (r() * 2 - 1) * delay * 1.25)
      }
      return { pressed: step === swingAt }
    }
    if (g.phase !== 'fight' || !p.hp) return {}
    if (g.go) {
      held = {}
      dodging = Infinity
      next = step
      return g.nav ?? { x: g.west ? -1 : 1 }
    }
    let special = false,
      jump = false
    if (step >= next) {
      next = step + min + Math.floor(r() * (max - min + 1))
      const enemies = g.enemies.filter((e) => e.hp)
      const d = (e) => Math.hypot(e.x - p.x, (e.y - p.y) * 1.65)
      enemies.sort((a, b) => d(a) - d(b))
      const t = enemies[0]
      if (!t) {
        held = { x: g.west ? -1 : 1 }
        return held
      }
      const dx = t.x - p.x + noisy(),
        dy = t.y - p.y + noisy()
      held = {
        x: Math.abs(dx) > 82 ? Math.sign(dx) : 0,
        y: Math.abs(dy) > 17 ? Math.sign(dy) : 0,
        attack: Math.abs(dx) < 143 || g.shots.some((s) => !s.owner && d(s) < 160),
      }
      if (g.has(12) && !p.z && !p.attack && enemies.filter((e) => d(e) < 178).length >= 2) {
        jump = r() < 0.55
        if (jump) held.attack = true
      }
      special = p.energy >= 100 && (g.boss || enemies.length >= 2) && r() < summon
      const plan = (e, id, remaining) => {
        if (seen.get(e) === id) return
        seen.set(e, id)
        if (r() >= evade) return
        const reaction = Math.max(delay, Math.round((remaining - 0.14) * 60 + (r() * 2 - 1) * delay))
        dodging = Math.min(dodging, step + reaction)
      }
      for (const e of enemies) {
        if (
          counterRush &&
          e.type === 4 &&
          e.kind === 'rush' &&
          ((e.mode === 'wind' && e.clock <= 0.35) || e.mode === 'charge') &&
          d(e) < 170 &&
          !p.grabCD &&
          !p.grab &&
          !p.slide
        ) {
          dodging = Infinity
          return { x: Math.sign(e.x - p.x), y: held.y, grab: true }
        }
        if (e.mode === 'wind' && ['punch', 'smash', 'rush'].includes(e.kind) && d(e) < e.range + 75)
          plan(e, e.turn, e.clock)
      }
      for (const m of g.marks) if (d(m) < m.r) plan(m, 0, m.time)
    }
    const dodge = step >= dodging
    if (dodge) dodging = Infinity
    return { ...held, special, dodge, jump }
  }
}

function card(g, policy, random) {
  if (policy === 'random') return Math.floor(random() * 3)
  const priority = policy === 'defense' ? [8, 11, 4, 9, 10, 7, 14, 3, 1] : [1, 3, 7, 10, 6, 15, 13, 2]
  const weight = (id) =>
    (linked(id, g.perks) ? 4 : 0) + (priority.includes(id) ? priority.length - priority.indexOf(id) : 0)
  return g.cards.map((c, i) => [i, weight(c)]).sort((a, b) => b[1] - a[1])[0][0]
}

export function simulate({
  seed = 1,
  level = 1,
  kit = 0,
  style = 'regular',
  policy = 'random',
  first = null,
  risk = false,
  counterRush = false,
} = {}) {
  const g = new ObservedRun({ seed, kit, level })
  const rngPick = rng(seed * 179 + 103),
    inputs = controller(style, seed * 317 + 17, counterRush)
  const samples = [],
    choices = [],
    roads = [],
    passages = new Set(),
    westbound = new Set(),
    bonuses = []
  let frame = 0,
    road = null
  for (; frame < 60 * 600; frame++) {
    if (['lost', 'won', 'pick'].includes(g.phase)) {
      if (g.derby) {
        const b = g.derby
        assert.equal(b.kind === 'chase', g.stage === 2, '보너스 종류 불일치')
        assert.equal(b.results.length, 5, '보너스 판정 누락')
        assert.equal(b.results.filter(Boolean).length, b.hits, '보너스 적중 수 불일치')
        bonuses.push({
          kind: b.kind ?? 'derby',
          hits: b.hits,
          seconds: b.t,
          crashes: b.riders?.[0].crashes ?? 0,
        })
      }
      samples.push({
        stage: g.stage + 1,
        duration: g.elapsed,
        hp: g.players[0].hp,
        damage: g.damage[g.stage],
      })
      if (road) {
        road.cleared = g.cleared > g.stage
        assert.equal(
          g.prizes.filter((i) => i === g.stage).length,
          Number(road.cleared),
          '위험 구역 보상 누락 또는 중복'
        )
        if (road.cleared && g.stage === 4)
          assert.equal(g.players[0].max, road.max + 25, '나루 체력 보상 누락')
        road.fired = [...road.events].filter((q) => q.active || q.done).length
        road.warned = road.events.size
        delete road.events
        road = null
      }
      if (g.phase !== 'pick') break
      const i = first !== null && g.stage === 0 ? first : card(g, policy, rngPick)
      choices.push(g.cards[i])
      const takeRisk = risk && g.stage + 1 in hazards
      g.choose(i, takeRisk)
      if (takeRisk) {
        const [key, kind] = hazards[g.stage]
        assert.equal(g.road?.key, key, '위험 구역 미진입')
        assert.equal(g.zone[0], key, '실제 배경 경로 불일치')
        road = { stage: g.stage + 1, key, kind, max: g.players[0].max, events: new Set() }
        roads.push(road)
      } else assert.equal(g.road, null)
      if (g.stage === 8 && risk) {
        const p = g.players[0],
          base = g.has(8) ? (g.has(4) ? 3 : 2) : 0
        assert.equal(p.guard, base + 1, '제단 방어 보상 누락')
        assert.equal(p.energy, 100, '제단 기력 보상 누락')
      }
    }
    g.tick(1 / 60, [inputs(g, g.players[0])])
    if (g.transit?.swapped) passages.add(g.zone[0])
    if (g.go && g.west && !g.door && g.nav?.x < 0) westbound.add(g.zone[0])
    if (road)
      for (const e of g.road.events) {
        assert.equal(e.kind, road.kind)
        road.events.add(e)
      }
  }
  if (!['won', 'lost'].includes(g.phase))
    throw Error(
      '진행 정체 ' +
        JSON.stringify({
          seed,
          level,
          kit,
          style,
          policy,
          risk,
          stage: g.stage + 1,
          phase: g.phase,
          wave: g.wave,
          cam: g.cam,
          nav: g.nav,
          door: g.door?.label,
        })
    )
  return {
    seed,
    won: g.phase === 'won',
    cleared: g.cleared,
    score: g.score,
    seconds: frame / 60,
    choices,
    samples,
    roads,
    passages: [...passages],
    westbound: [...westbound],
    bonuses,
    counters: g.counters,
    variants: g.variants,
    braced: g.braced.size,
    retaliated: g.retaliated.size,
    completed: g.completed,
    memories: g.memories.length,
  }
}

function chapterSummary(runs) {
  const bonuses = runs.flatMap((r) => r.bonuses)
  const bonus = (kind) => {
    const list = bonuses.filter((b) => b.kind === kind)
    return {
      hits: Array.from({ length: 6 }, (_, i) => list.filter((b) => b.hits === i).length),
      seconds: average(list.map((b) => b.seconds)),
      crashes: sum(list.map((b) => b.crashes)),
    }
  }
  return {
    missions: Array.from({ length: 9 }, (_, i) => runs.filter((r) => r.completed.includes(i)).length),
    memories: Array.from({ length: 4 }, (_, i) => runs.filter((r) => r.memories === i).length),
    passages: sum(runs.map((r) => r.passages.length)),
    westbound: sum(runs.map((r) => r.westbound.length)),
    counters: [0, 1, 2].map((i) => [
      runs.filter((r) => r.counters[i]).length,
      sum(runs.map((r) => r.counters[i])),
    ]),
    chase: bonus('chase'),
    derby: bonus('derby'),
  }
}

// 본편에서는 추격전 결과를 통제한다. 별도 시험은 화면 안의 물체와
// 부스터 신호만 보고 방향을 수정하며, 다음 드론의 예정 차선을 읽지 않는다.
function delayedChase(style, seed) {
  const [min, max, spread] = controls[style]
  const random = rng(seed * 317 + 17)
  const g = new Run({ seed })
  g.enter(2)
  g.beginDerby()
  const b = g.derby,
    rider = b.riders[0]
  let next = 0,
    y = 0
  for (let frame = 0; g.phase === 'bonus' && frame < 60 * 22; frame++) {
    let pressed = false
    if (frame >= next) {
      next = frame + min + Math.floor(random() * (max - min + 1))
      const drone = b.drone?.x <= 960 ? b.drone : null
      const wall = b.walls.find((w) => w.x > rider.x && w.x < rider.x + 460 && Math.abs(w.y - rider.y) < 52)
      y = 0
      if (drone) {
        const dy = drone.y - rider.y + (random() * 2 - 1) * spread
        pressed = inRange(rider, drone)
        if (!pressed && Math.abs(dy) > 17) y = Math.sign(dy)
      } else if (wall) y = wall.y >= 388 ? -1 : 1
    }
    g.tick(1 / 60, [{ y, pressed }])
  }
  assert.equal(g.phase, 'pick')
  assert.equal(b.results.length, 5)
  return { hits: b.hits, crashes: rider.crashes }
}

function summary(runs) {
  const failures = Array(9).fill(0)
  for (const run of runs) if (!run.won) failures[run.cleared]++
  return {
    wins: runs.filter((r) => r.won).length,
    cleared: average(runs.map((r) => r.cleared)),
    seconds: average(runs.filter((r) => r.won).map((r) => r.seconds)),
    failures,
    bossHP: [3, 6, 9].map((s) =>
      average(runs.flatMap((r) => r.samples.filter((a) => a.stage === s && a.hp).map((a) => a.hp)))
    ),
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const n = Number(process.argv[2] || 24)
  if (!Number.isSafeInteger(n) || n < 1) throw Error('양의 정수를 입력하세요.')
  const cache = new Map()
  const run = (options) => {
    const normalized = { level: 1, kit: 0, style: 'regular', policy: 'random', ...options }
    const key = JSON.stringify(normalized)
    if (!cache.has(key))
      cache.set(
        key,
        Array.from({ length: n }, (_, i) => simulate({ ...normalized, seed: i + 1 }))
      )
    return cache.get(key)
  }
  for (const style of Object.keys(controls))
    for (let level = 0; level < 3; level++)
      console.log(style, levels[level][0], JSON.stringify(summary(run({ style, level }))))
  for (const level of [1, 2]) {
    const base = run({ level })
    console.log(levels[level][0], '일반 도전 및 단서', JSON.stringify(chapterSummary(base)))
    console.log(
      levels[level][0],
      '수문장 버티기 개체',
      sum(base.map((r) => r.braced)),
      '발동한 판',
      base.filter((r) => r.braced).length,
      '버틴 뒤 강타한 개체',
      sum(base.map((r) => r.retaliated))
    )
    for (const [id, name] of variantNames.entries()) {
      const totals = Object.fromEntries(
        Object.keys(base[0].variants[id]).map((k) => [k, sum(base.map((r) => r.variants[id][k]))])
      )
      assert.ok(totals.attacks <= totals.warnings)
      console.log(levels[level][0], name, JSON.stringify(totals))
    }
    for (let kit = 0; kit < 4; kit++)
      console.log(levels[level][0], kits[kit][0], JSON.stringify(summary(run({ kit, level }))))
    for (const policy of ['random', 'offense', 'defense'])
      console.log(levels[level][0], policy, JSON.stringify(summary(run({ policy, level }))))
    for (const stage of [3, 6, 9]) {
      const boss = run({ level }).flatMap((g) => g.samples.filter((s) => s.stage === stage && s.hp > 0))
      const percentage = (k) => average(boss.map((s) => (s.damage[k] * 100) / s.damage.total))
      console.log(
        levels[level][0],
        stage,
        '보스전 생존',
        boss.length,
        '평균 시간',
        average(boss.map((s) => s.duration)),
        '반사 피해 비중(%)',
        percentage('returned'),
        '백호 피해 비중(%)',
        percentage('tiger')
      )
    }
  }
  const variations = [0, 1, 2].map((first) => run({ first, level: 2 }))
  const split = Array.from(
    { length: n },
    (_, i) => new Set(variations.map((batch) => batch[i].won)).size > 1
  ).filter(Boolean).length
  console.log('악몽에서 첫 부적에 따라 승패가 달라진 시드', split, '/', n)
  const all = variations.flat()
  console.log('첫 부적별 표본, 승리, 평균 돌파 구역')
  charms.forEach(([name], id) => {
    const group = all.filter((r) => r.choices[0] === id)
    console.log(name, group.length, group.filter((r) => r.won).length, average(group.map((r) => r.cleared)))
  })
  const regular = [...cache.values()].flat()
  console.log('전체 일반 경로 통계', JSON.stringify(chapterSummary(regular)))
  const count = Math.min(24, n)
  console.log(
    '일반 경로 실행 수',
    regular.length,
    '최장 시간',
    Math.max(...regular.map((g) => g.seconds)).toFixed(1)
  )
  for (const level of [1, 2]) {
    const ordinary = run({ level }).slice(0, count)
    const risky = ordinary.map((g) => simulate({ seed: g.seed, level, risk: true }))
    console.log(levels[level][0], '위험 도전 및 단서', JSON.stringify(chapterSummary(risky)))
    for (const [label, list] of [
      ['일반', ordinary],
      ['위험', risky],
    ]) {
      console.log(
        levels[level][0],
        label,
        count,
        JSON.stringify(summary(list)),
        '최장 시간',
        Math.max(...list.map((g) => g.seconds)).toFixed(1)
      )
    }
    for (const [key, kind] of Object.values(hazards)) {
      const entered = risky.flatMap((g) => g.roads.filter((r) => r.key === key))
      const fired = sum(entered.map((r) => r.fired))
      if (entered.length) assert.ok(fired > 0, key + ' 위험 기믹이 한 번도 작동하지 않음')
      console.log(
        key,
        '진입',
        entered.length,
        '보상',
        entered.filter((r) => r.cleared).length,
        kind,
        '예고',
        sum(entered.map((r) => r.warned)),
        '실제 발동',
        fired,
        '발동한 판',
        entered.filter((r) => r.fired > 0).length
      )
    }
  }
  console.log('총 실행 수', regular.length + count * 2)
  for (const style of Object.keys(controls)) {
    const chases = Array.from({ length: n }, (_, i) => delayedChase(style, i + 1))
    const hits = Array.from({ length: 6 }, (_, i) => chases.filter((b) => b.hits === i).length)
    console.log(
      '추격전 별도 시험',
      style,
      JSON.stringify({ hits, crashes: sum(chases.map((b) => b.crashes)) })
    )
  }
  if (process.argv.includes('--compare')) {
    const counters = run({ level: 2, counterRush: true })
    console.log(
      '두억전 잡기 별도 시험',
      JSON.stringify(summary(counters)),
      JSON.stringify(chapterSummary(counters))
    )
    for (const level of [1, 2]) {
      const fast = Array.from({ length: count }, (_, i) =>
        simulate({ seed: i + 1, style: 'expert', level, risk: true })
      )
      const rates = Object.values(hazards).map(([key]) => {
        const rooms = fast.flatMap((r) => r.roads.filter((q) => q.key === key))
        return [key, rooms.filter((q) => q.fired).length, rooms.length]
      })
      console.log(
        levels[level][0],
        '빠른 입력 위험 별도 시험',
        JSON.stringify(rates),
        JSON.stringify(summary(fast))
      )
    }
  }
}
