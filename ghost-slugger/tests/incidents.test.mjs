import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { STRIDE } from '../src/scroll.js'
import { resetIncident, updateIncident, drawIncidents } from '../src/incidents.js'

const dt = 1 / 60
function advance(g, count = 1) {
  for (let i = 0; i < count; i++) updateIncident(g, dt)
}
function arena(stage, duo = false) {
  const g = new Run({ seed: 22, duo })
  g.enter(stage)
  resetIncident(g)
  const q = g.incident
  g.wave = q.wave
  g.cam = (q.wave - 1) * STRIDE
  for (const p of g.players) {
    p.x = g.cam + 250
    p.y = 421
  }
  advance(g, 35)
  return { g, q, p: g.players[0] }
}
function align(p, q, dx = 0) {
  p.x = q.x + dx
  p.y = q.y
}
function swing(g, p) {
  g.attack(p, 0)
  p.attack.swung = true
  p.attack.t = p.attack.duration * 0.4
}

test('each regular location has its own incident; bosses and alternate routes have none', () => {
  const g = new Run({ seed: 323 })
  const unique = new Set()
  for (let i = 0; i < 9; i++) {
    g.enter(i)
    resetIncident(g)
    if (i % 3 === 2) assert.equal(g.incident, null)
    else unique.add(g.incident.kind)
    if (i % 3 === 1) {
      g.enter(i, true)
      resetIncident(g)
      assert.equal(g.incident, null)
    }
  }
  assert.equal(unique.size, 6)
})

test('the game clock pauses a bonus during hit stop and discards it on entering a risky route', () => {
  const g = new Run({ seed: 31 })
  g.enter(4)
  const q = g.incident
  const p = g.players[0]
  align(p, q)
  p.energy = 20
  g.freeze = 0.3
  for (let i = 0; i < 12; i++) g.tick(dt)
  assert.equal(q.age, -0.55)
  for (const e of g.enemies) e.stun = 1
  for (let i = 0; i < 45; i++) g.tick(dt)
  assert.equal(g.incident, null)
  assert.equal(p.energy, 44)
  g.enter(7)
  assert.equal(g.incident.kind, 'ward')
  g.enter(7, true)
  assert.equal(g.incident, null)
})

test('the market waits for street two, uses world position and rewards only one living player', () => {
  const g = new Run({ duo: true })
  resetIncident(g)
  advance(g, 480)
  assert.equal(g.incident.active, false)
  g.wave = 2
  g.cam = STRIDE
  advance(g, 35)
  const q = g.incident
  assert.ok(q.x > g.cam && q.x < g.cam + 960)
  for (const p of g.players) {
    align(p, q)
    p.hp -= 18
  }
  advance(g, 30)
  assert.deepEqual(
    g.players.map((p) => p.max - p.hp),
    [6, 18]
  )
  assert.equal(g.incident, null)
})
test('an arcade token rewards a real swing in the correct lane, not proximity or a whiff', () => {
  const { g, q, p } = arena(1)
  align(p, q, -70)
  advance(g)
  assert.equal(g.score, 0)
  swing(g, p)
  p.dir = -1
  advance(g)
  assert.equal(g.score, 0)
  p.dir = 1
  p.y -= 65
  advance(g)
  assert.equal(g.score, 0)
  align(p, q, -70)
  advance(g, 4)
  assert.equal(g.score, 1500)
  assert.equal(g.incident, null)
})
test('platform draft moves only grounded opponents in its own lane once', () => {
  const { g, q, p } = arena(3)
  const target = g.make(2, q.x + 174, q.y)
  const outside = g.make(1, target.x, 479)
  const held = g.make(0, target.x, q.y)
  const entrant = g.make(0, target.x, q.y)
  held.mode = 'grabbed'
  entrant.entry = 1
  p.x = target.x
  p.y = q.y
  advance(g, 44)
  assert.equal(target.stun, 0)
  advance(g, 30)
  assert.ok(target.stun > 0 && target.vx > 0 && target.vz > 0)
  assert.ok([held, entrant, outside].every((e) => !e.stun && !e.vx))
  assert.equal(target.hp, target.max)
  assert.equal(p.hp, p.max)
  assert.equal(p.stun, 0)
  advance(g, 110)
  assert.equal(g.incident, null)
})
test('petals charge energy and full meters convert the bonus to points', () => {
  for (const initial of [40, 100]) {
    const { g, p, q } = arena(4)
    align(p, q)
    p.energy = initial
    advance(g, 2)
    assert.equal(p.energy, Math.min(100, initial + 24))
    assert.equal(g.score, initial === 100 ? 350 : 0)
  }
})
test('a struck rooftop capacitor interrupts only nearby foes and deals no damage', () => {
  const { g, q, p } = arena(6)
  align(p, q, -64)
  const e = g.make(1, q.x + 100, q.y)
  const far = g.make(2, q.x - 329, q.y)
  g.warn(e, p, 'orb')
  advance(g)
  assert.equal(e.mode, 'wind')
  swing(g, p)
  advance(g)
  assert.equal(e.mode, 'seek')
  assert.ok(e.stun >= 1)
  assert.equal(far.stun, 0)
  assert.equal(p.hp, p.max)
  assert.equal(e.hp, e.max)
  assert.equal(g.incident, null)
})
test('the upgraded diving strike can activate a capacitor at its extended range', () => {
  const { g, p, q } = arena(6)
  align(p, q, -165)
  p.y += 82
  g.attack(p, 4)
  g.swing(p, 0.1)
  advance(g)
  assert.equal(g.incident, q)
  g.perks.push(12)
  advance(g)
  assert.equal(g.incident, null)
})
test('the forest ward cannot revive a fallen fighter or stack again during reinforcements', () => {
  const { g, p, q } = arena(7, true)
  const second = g.players[1]
  align(p, q)
  p.hp = 0
  advance(g)
  assert.equal(p.guard, 0)
  align(second, q)
  advance(g)
  assert.equal(second.guard, 1)
  g.reinforcements = true
  advance(g, 50)
  assert.equal(second.guard, 1)
})
test('incidents are optional and neither a missed chance nor a wave transition consumes combat RNG', () => {
  for (const i of [0, 1, 3, 4, 6, 7]) {
    const { g, p } = arena(i)
    p.x = g.cam + 51
    const state = g.state
    advance(g, 520)
    assert.equal(g.incident, null)
    assert.equal(g.state, state)
    assert.equal(p.hp, p.max)
    assert.equal(g.phase, 'fight')
    resetIncident(g)
    g.wave = 3
    advance(g)
    assert.equal(g.incident, null)
  }
})
test('drawing uses only the injected renderer, leaves state intact and supplies finite positions', () => {
  let depth = 0
  const draw = (...args) => {
    for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value))
  }
  const paint = {
    c: {
      save: () => depth++,
      restore: () => depth--,
      translate: draw,
      scale: draw,
      globalAlpha: 1,
    },
    icon: draw,
    text: draw,
    light: draw,
    poly: draw,
    rect: draw,
    oval: draw,
  }
  for (const stage of [0, 1, 3, 4, 6, 7]) {
    const { g, q } = arena(stage)
    const { age, x } = q
    drawIncidents(g, 3, paint)
    assert.equal(depth, 0)
    assert.deepEqual([q.age, q.x], [age, x])
  }
})
