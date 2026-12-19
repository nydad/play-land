import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { spawnWarden, stepWarden, drawWardenWarnings, wardenNames } from '../src/wardens.js'

const dt = 1 / 60
function duel(id, duo = false) {
  const g = new Run({ seed: 429, duo })
  g.enter(id * 3)
  g.enemies = []
  g.rand = () => 0.9
  const e = g.make(3, 490, 420)
  spawnWarden(g, e)
  e.cd = 0
  const [p, other] = g.players
  Object.assign(p, { x: id === 1 ? 125 : 345, y: e.y, dir: 1 })
  if (other) Object.assign(other, { x: 660, y: e.y, dir: -1 })
  return { g, e, p, other }
}

function start(g, e, p) {
  stepWarden(g, e, p, dt)
  assert.equal(e.mode, 'wind')
  assert.equal(e.clock, e.wind)
  assert.equal(e.ox, e.x)
  assert.equal(e.oy, e.y)
}

function commit(g, e, p) {
  stepWarden(g, e, p, e.wind - dt)
  assert.equal(e.mode, 'wind')
  stepWarden(g, e, p, dt + 1e-6)
  assert.equal(e.mode, 'recover')
}

test('each eligible district replaces just the first reinforcement, keeping the entry and roster size', () => {
  assert.deepEqual(wardenNames, ['적면장승', '청사 차사', '불가사리'])
  for (const stage of [0, 1, 3, 4, 6, 7]) {
    const g = new Run({ seed: 19 })
    g.enter(stage)
    assert.equal(g.warden, null)
    assert.ok(g.enemies.every((e) => e.warden == null))
    g.enemies = []
    g.wave = g.zone[3].length
    g.cam = g.width - 960
    g.spawn(true)
    assert.equal(g.enemies.length, Math.ceil(g.packSize / 2))
    if (stage % 3 === 0) {
      const e = g.enemies[0]
      assert.equal(e, g.warden)
      assert.equal(e.warden, stage / 3)
      assert.ok(e.entry && e.hp && !e.boss && !g.boss)
      assert.equal(e.hp, [240, 340, 470][stage / 3])
      assert.ok(g.enemies.slice(1).every((a) => a.warden == null))
    } else assert.equal(g.warden, null)
    g.enter(stage + 1)
    assert.equal(g.warden, null)
  }
})

test('promotion preserves RNG and respects difficulty and co-op health, without affecting bosses or risky routes', () => {
  for (const level of [0, 1, 2])
    for (const duo of [true, false]) {
      const g = new Run({ seed: 82, level, duo })
      for (let stage = 0; stage < 9; stage++) {
        g.enter(stage, true)
        const e = g.enemies[0]
        const state = g.state,
          initial = g.enemies.length
        const previous = e.hp
        spawnWarden(g, e)
        if (stage % 3 === 0) {
          const base = [240, 340, 470][stage / 3]
          assert.equal(e.max, Math.round(base * g.rules[3] * (duo ? 1.4 : 1)))
          assert.equal(e.hp, e.max)
          assert.equal(e.variant, undefined)
          spawnWarden(g, g.enemies[1])
          assert.equal(g.warden, e)
          assert.equal(g.enemies[1].warden, undefined)
        } else {
          assert.equal(e.hp, previous)
          assert.equal(e.warden, undefined)
        }
        assert.equal(g.state, state)
        assert.equal(g.enemies.length, initial)
      }
    }
})

test('the gold line expands outward in both directions, once per fighter, only after its warning', () => {
  const { g, e, p, other } = duel(0, true)
  other.x = e.x + 255
  start(g, e, p)
  assert.equal(e.kind, 'quakeLine')
  assert.ok(e.wind >= 1)
  commit(g, e, p)
  assert.equal(p.hp, p.max)
  stepWarden(g, e, p, 0.27)
  assert.equal(p.max - p.hp, 10)
  assert.equal(other.hp, other.max)
  p.inv = 0
  stepWarden(g, e, p, 0.28)
  assert.equal(p.max - p.hp, 10)
  assert.equal(other.max - other.hp, 10)
  assert.ok(p.vx < 0 && other.vx > 0)
  assert.equal(e.swept.size, 2)
})

test('jump, dodge, changing lanes or leaving the rope let the player evade the tremor', () => {
  for (const evade of ['jump', 'roll', 'out', 'lane']) {
    const { g, e, p } = duel(0)
    start(g, e, p)
    if (evade === 'jump') p.z = 19
    if (evade === 'roll') p.inv = 0.13
    if (evade === 'out') p.x = e.x - e.range - 1
    if (evade === 'lane') p.y = e.y + e.depth
    commit(g, e, p)
    stepWarden(g, e, p, 0.63)
    assert.equal(p.hp, p.max)
  }
})

test('a tether draws its target in smoothly and then launches one reflectable orb', () => {
  const { g, e, p } = duel(1)
  const original = p.x
  start(g, e, p)
  assert.equal(e.kind, 'tether')
  commit(g, e, p)
  assert.equal(p.x, original)
  stepWarden(g, e, p, 0.1)
  assert.ok(p.x > original && p.x < original + 55)
  assert.equal(g.shots.length, 0)
  stepWarden(g, e, p, 0.3)
  stepWarden(g, e, p, 0.1)
  assert.ok(e.x - p.x >= 162)
  assert.equal(g.shots.length, 1)
  const [s] = g.shots
  assert.equal(s.kind, 'orb')
  assert.equal(s.source, e)
  g.attack(p, 0)
  g.projectiles(0.35)
  assert.equal(s.owner, p)
  g.projectiles(0.5)
  assert.equal(e.max - e.hp, 74)
  assert.equal(p.hp, p.max)
})

test('the tether locks its lane so changing lanes, jumping or rolling can escape the pull', () => {
  for (const evade of ['jump', 'roll', 'lane', 'behind', 'escape']) {
    const { g, e, p } = duel(1)
    start(g, e, p)
    if (evade === 'jump') p.z = 77
    if (evade === 'roll') p.inv = 0.23
    if (evade === 'lane') p.y = e.y + 52
    if (evade === 'behind') p.x = e.x + 165
    commit(g, e, p)
    if (evade === 'escape') {
      stepWarden(g, e, p, 0.05)
      p.y += 53
    }
    const x = p.x
    stepWarden(g, e, p, 0.36)
    assert.equal(p.x, x)
    assert.equal(g.shots[0].y, e.oy)
    g.projectiles(1.5)
    assert.equal(p.hp, p.max)
  }
})

test('iron absorption works without any minions and raises size and smash reach at most twice', () => {
  const { g, e, p } = duel(2)
  p.x = e.x - 81
  p.z = 26
  const ranges = []
  for (let turn = 0; turn < 8; turn++) {
    e.cd = 0
    start(g, e, p)
    assert.equal(e.kind, turn === 0 || turn === 3 ? 'absorb' : 'smash')
    if (e.kind === 'smash') ranges.push(e.range)
    commit(g, e, p)
    stepWarden(g, e, p, 1)
  }
  assert.equal(e.plates, 2)
  assert.equal(e.h, 180)
  assert.equal(e.power, 20)
  assert.ok(ranges[0] < ranges.at(-1))
  assert.equal(e.hp, e.max)
  assert.equal(p.hp, p.max)
})

test('light taps damage the absorbing warden, while a launcher cancels its growth', () => {
  const { g, e, p } = duel(2)
  start(g, e, p)
  g.hit(p, e, 5, 0)
  assert.equal(e.mode, 'wind')
  assert.equal(e.hp, e.max - 5)
  g.hit(p, e, 11, 2)
  assert.equal(e.mode, 'seek')
  assert.ok(e.stun > 0)
  for (let i = 0; i < 65; i++) g.enemy(e, dt)
  assert.equal(e.charging, false)
  assert.equal(e.plates, 0)
  assert.equal(e.h, 150)
  assert.ok(g.fx.some((f) => f.label === '흡수 차단!'))
})

test('every warden can find and attack a lone opponent without allies', () => {
  for (const id of [0, 1, 2]) {
    const { g, e, p } = duel(id)
    p.x = 68
    p.y = 478
    e.x = 884
    e.y = 360
    for (let i = 0; i < 1200 && p.hp === p.max; i++) {
      g.enemy(e, dt)
      g.projectiles(dt)
    }
    assert.ok(p.hp < p.max, wardenNames[id])
    assert.ok(e.x >= e.minX && e.x <= e.maxX)
  }
})

test('warning art for each phase has finite world coordinates and restores canvas state', () => {
  let depth = 0
  const check = (...values) => {
    for (const value of values.flat()) if (typeof value === 'number') assert.ok(Number.isFinite(value))
  }
  const paint = {
    c: { save: () => depth++, restore: () => depth--, scale: check, translate: check },
    text: check,
    light: check,
    rect: check,
    oval: check,
    poly: check,
  }
  for (const id of [0, 1, 2]) {
    const { g, e, p } = duel(id)
    p.x = e.x - 80
    for (let i = 0; i < (id === 2 ? 2 : 1); i++) {
      e.cd = 0
      start(g, e, p)
      drawWardenWarnings(g, 1.2, paint)
      commit(g, e, p)
      drawWardenWarnings(g, 1.8, paint)
      stepWarden(g, e, p, 1)
      assert.equal(depth, 0)
    }
  }
})
