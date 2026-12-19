import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { stages } from '../src/content.js'
import { routes, grantPrize, updateRoad } from '../src/roads.js'
import { drive } from './sim.mjs'

const dt = 1 / 60
function arena(stage, duo = false) {
  const signals = []
  const g = new Run({ seed: 99, duo, sound: (id) => signals.push(id) })
  g.enter(stage, true)
  return { g, p: g.players[0], r: g.road, signals }
}
function clearArena(g) {
  g.enemies = []
  g.wave = g.zone[3].length
  g.tick(dt)
}

test('all eight safe/risky itineraries reach the ending through normal combat and claim exactly the chosen prizes', () => {
  for (let mask = 0; mask < 8; mask++) {
    const g = new Run({ level: 0, seed: 1 })
    const expected = [1, 4, 7].filter((_, i) => mask & (1 << i))
    const order = []
    for (let f = 0; f < 36000 && g.phase !== 'won' && g.phase !== 'lost'; f++) {
      if (g.phase === 'pick') {
        const i = g.stage + 1
        g.choose(0, expected.includes(i))
        order.push(i)
        assert.equal(g.zone[0], expected.includes(i) ? routes[i].key : stages[i][0])
        assert.equal(g.stage, i)
      }
      g.tick(dt, [drive(g, g.players[0], 2)])
    }
    assert.deepEqual(order, [1, 2, 3, 4, 5, 6, 7, 8])
    assert.equal(g.phase, 'won')
    assert.deepEqual(g.prizes, expected)
    assert.equal(g.perks.length, 8)
  }
})

test('invalid, repeated and forced stage choices cannot transfer hazards or award a prize', () => {
  const { g, r } = arena(1)
  r.cd = 0
  updateRoad(g, dt)
  assert.equal(r.events.length, 1)
  g.choose(0, true)
  assert.equal(g.stage, 1)
  g.enter(4, false)
  assert.equal(g.road, null)
  assert.equal(g.zone[0], stages[4][0])
  g.enter(5, true)
  assert.equal(g.road, null)
  assert.equal(g.boss, true)
  assert.equal(g.shots.length, 0)
  assert.deepEqual(g.prizes, [])
  g.phase = 'pick'
  g.cards = [1, 2, 3]
  g.choose(-1, true)
  assert.equal(g.phase, 'pick')
  g.choose(0, true)
  g.choose(1, true)
  assert.deepEqual(g.perks, [1])
  assert.equal(g.stage, 6)
  assert.equal(g.road, null)
})

test('only the final wave pays a prize, once, including both players in the harbor', () => {
  const { g, p } = arena(4, true)
  g.players[0].hp = 56
  g.players[1].hp = 107
  g.enemies = []
  g.tick(dt)
  assert.deepEqual(g.prizes, [])
  assert.equal(g.phase, 'fight')
  clearArena(g)
  assert.equal(g.phase, 'clear')
  assert.deepEqual(g.prizes, [4])
  assert.deepEqual(
    g.players.map((p) => [p.hp, p.max]),
    [
      [81, 155],
      [132, 155],
    ]
  )
  const score = g.score
  grantPrize(g)
  grantPrize(g)
  assert.equal(g.score, score)
  assert.deepEqual([p.max, p.hp], [155, 81])
  for (let i = 0; i < 105; i++) g.tick(dt)
  assert.equal(g.phase, 'pick')
  assert.deepEqual(g.prizes, [4])
})

test('attack boost persists across a later safe stage and final defenses stack once with charms', () => {
  const { g, p } = arena(1)
  clearArena(g)
  g.enter(4, false)
  g.rand = () => 0.9
  const e = g.make(2, 400, 390),
    hp = e.hp
  g.hit(p, e, 100)
  assert.equal(hp - e.hp, 112)
  g.enter(7, true)
  clearArena(g)
  g.perks.push(4, 8)
  for (let i = 0; i < 2; i++) {
    p.energy = 0
    g.enter(8)
    assert.deepEqual([p.energy, p.guard], [100, 4])
  }
  assert.deepEqual(g.prizes, [1, 7])
  assert.deepEqual(new Run().prizes, [])
})

test('first hazard warnings arrive early but keep their full reaction windows', () => {
  for (const [stage, frames, windows, interval] of [
    [1, 63, [0.91], 3.35],
    [4, 30, [1.08], 5.2],
    [7, 30, [0.92, 1.34], 3.85],
  ]) {
    const { g, r, signals } = arena(stage)
    for (let f = 0; f < frames - 1; f++) updateRoad(g, dt)
    assert.equal(signals.length, 0)
    assert.equal(r.events.length, 0)
    updateRoad(g, dt)
    if (!r.events.length) updateRoad(g, dt) // allow rounding at a frame boundary
    assert.deepEqual(signals, ['warn'])
    assert.deepEqual(
      r.events.map((q) => q.max),
      windows
    )
    assert.ok(r.events.every((q) => q.delay === q.max - dt))
    assert.equal(r.cd, interval)
    assert.equal(g.shots.length, 0)
  }
})
test('pitch machines warn first, fire once, alternate directions and allow a return hit', () => {
  const { g, r, p, signals } = arena(1)
  r.cd = 0
  updateRoad(g, dt)
  const first = r.events[0]
  assert.equal(first.kind, 'pitch')
  assert.equal(first.d, -1)
  assert.equal(signals.at(-1), 'warn')
  for (let i = 0; i < 50; i++) updateRoad(g, dt)
  assert.equal(g.shots.length, 0)
  for (let i = 0; i < 6; i++) updateRoad(g, dt)
  assert.equal(g.shots.length, 1)
  const shot = g.shots[0]
  assert.equal(shot.kind, 'pitch')
  assert.ok(shot.vx < 0)
  shot.x = p.x + 95
  g.attack(p, 0)
  g.projectiles(dt)
  assert.equal(shot.owner, p)
  assert.ok(shot.vx > 0)
  r.cd = 0
  updateRoad(g, dt)
  assert.equal(r.events[0].d, 1)
})

test('an in-flight hostile pitch cannot kill the hero after the last opponent falls or spill into a new wave', () => {
  for (const last of [false, true]) {
    const { g, r, p } = arena(1)
    r.cd = 0
    for (let i = 0; i < 55; i++) updateRoad(g, dt)
    assert.equal(g.shots.length, 1)
    g.shots[0].x = p.x + 36
    g.enemies = []
    p.hp = 1
    if (last) g.wave = g.zone[3].length
    g.tick(dt)
    assert.equal(p.hp, 1)
    assert.equal(g.shots.length, 0)
    assert.equal(g.phase, last ? 'clear' : 'fight')
  }
})

test('a wave telegraphs, hits each target only once, and can be jumped', () => {
  const { g, p, r } = arena(4, true)
  const jumper = g.players[1],
    e = g.enemies[0]
  r.cd = 0
  updateRoad(g, dt)
  const q = r.events[0]
  assert.equal(q.kind, 'wave')
  assert.ok(q.delay > 1)
  p.x = jumper.x = e.x = q.x
  jumper.z = 40
  const hp = e.hp
  for (let i = 0; i < 60; i++) updateRoad(g, dt)
  assert.equal(p.hp, p.max)
  assert.equal(e.hp, hp)
  for (let i = 0; i < 8; i++) updateRoad(g, dt)
  assert.equal(p.hp, p.max - 13)
  assert.equal(jumper.hp, jumper.max)
  assert.ok(e.hp < hp)
  const damaged = e.hp
  p.inv = 0
  p.x = e.x = q.x
  updateRoad(g, dt)
  assert.equal(p.hp, p.max - 13)
  assert.equal(e.hp, damaged)
})

test('lightning locks its two target positions during warning and can be baited onto enemies', () => {
  const { g, r, p } = arena(7)
  r.cd = 0
  updateRoad(g, dt)
  const [a, b] = r.events
  assert.deepEqual([a.x, a.y], [p.x, p.y])
  assert.ok(a.delay < b.delay)
  const enemy = g.enemies[0],
    hp = enemy.hp
  enemy.x = p.x
  enemy.y = p.y
  p.x += 350
  for (let i = 0; i < 48; i++) updateRoad(g, dt)
  assert.equal(enemy.hp, hp)
  for (let i = 0; i < 10; i++) updateRoad(g, dt)
  assert.ok(enemy.hp < hp)
  assert.deepEqual(r.events, [b])
  assert.equal(p.hp, p.max)
  for (let i = 0; i < 26; i++) updateRoad(g, dt)
  assert.equal(r.events.length, 0)
  assert.equal(p.hp, p.max)
})

test('a new wave has a fresh grace period and retreating or dying awards no prize', () => {
  for (const i of [1, 4, 7]) {
    const { g, r, p } = arena(i)
    r.cd = 0
    updateRoad(g, dt)
    assert.ok(r.events.length)
    g.enemies = []
    for (let f = 0; f < 50; f++) g.tick(dt)
    assert.equal(g.wave, 1)
    assert.ok(g.go)
    for (let f = 0; f < 360 && g.go; f++) g.tick(dt, [g.nav])
    assert.equal(g.wave, 2)
    assert.equal(g.interior.key, 'switchback')
    assert.ok(r.cd >= 1.5)
    assert.equal(r.events.length, 0)
    p.hp = 0
    clearArena(g)
    assert.equal(g.phase, 'dying')
    assert.deepEqual(g.prizes, [])
  }
})
