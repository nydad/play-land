import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, W } from '../src/game.js'
import { STRIDE, resetStreet } from '../src/scroll.js'

const dt = 1 / 60
function clearStreet(g) {
  g.enemies = []
  g.tick(dt)
  assert.equal(g.go, true)
  assert.equal(g.phase, 'fight')
  assert.ok(g.goalX > g.cam + W)
}
function walk(g, lead = 0) {
  // These cases cover uninterrupted street scrolling. The first gate is
  // optional on this route, so keep walking east to decline it.
  assert.ok(!g.door || g.door.optional)
  const start = g.cam,
    wave = g.wave
  const inputs = g.players.map((p) => ({ x: p.id === lead ? 1 : 0 }))
  for (let i = 0; i < 440 && g.go; i++) {
    const prev = g.cam
    g.tick(dt, inputs)
    assert.ok(g.cam >= prev && g.cam - prev <= 8)
    for (const p of g.alive()) {
      assert.ok(p.x >= g.cam + 37 && p.x <= g.cam + W - 37)
    }
  }
  assert.equal(g.go, false)
  assert.equal(g.cam, start + STRIDE)
  assert.equal(g.goalX, null)
  assert.equal(g.wave, wave + 1)
  assert.ok(g.enemies.length)
  assert.ok(g.enemies.every((e) => e.entry && (e.x < g.cam || e.x > g.cam + W)))
  for (const p of g.alive()) assert.ok(g.enemies.every((e) => Math.abs(e.x - p.x) >= 120))
}

test('the straight route waits for eastward movement even when attacks advance the player', () => {
  const g = new Run({ seed: 3 })
  clearStreet(g)
  const p = g.players[0]
  p.x = W - 38
  for (let i = 0; i < 200; i++) g.tick(dt, [{ attack: true }])
  assert.equal(g.cam, 0)
  assert.equal(g.wave, 1)
  assert.equal(g.enemies.length, 0)
  walk(g)
})

test('the first opponent is reachable in under a second and every block has a crate', () => {
  for (const stage of [0, 1, 3, 4, 6, 7]) {
    const g = new Run({ seed: 1 })
    g.enter(stage)
    const count = g.zone[3].length
    assert.equal(g.width, W + (count - 1) * STRIDE)
    assert.equal(g.boxes.length, count)
    g.boxes.forEach((b, i) => assert.ok(b.hp && Math.abs(b.x - STRIDE * i - W / 2) < 100))
    for (let f = 0; f < 60; f++) g.tick(dt, [{ x: 1, attack: true }])
    assert.ok(g.players[0].hits > 0, 'stage ' + stage)
  }
})

test('a single moving co-op player can bring a stationary partner through every street', () => {
  for (const lead of [0, 1]) {
    const g = new Run({ duo: true, seed: 16 })
    for (let i = 0; i < 2; i++) {
      clearStreet(g)
      walk(g, lead)
      assert.ok(g.players[1 - lead].x >= g.cam + 85)
    }
    assert.equal(g.cam + W, g.width)
  }
})

test('a fallen partner does not block progress, even when player two leads', () => {
  const g = new Run({ duo: true, seed: 18 })
  g.players[0].hp = 0
  clearStreet(g)
  walk(g, 1)
  assert.equal(g.players[0].hp, 0)
  assert.equal(g.players[0].x, 226)
})

test('late streets admit enemies on both sides before any strikes and allow full-width projectiles', () => {
  const g = new Run({ seed: 1 })
  clearStreet(g)
  walk(g)
  clearStreet(g)
  walk(g)
  const entries = new Set(g.enemies.map((e) => e.entry))
  assert.deepEqual(entries, new Set([-1, 1]))
  for (let f = 0; f < 80; f++) {
    g.tick(dt)
    assert.ok(g.enemies.every((e) => !e.entry || e.mode === 'seek'))
  }
  assert.ok(g.enemies.every((e) => !e.entry && e.x >= g.cam + 38 && e.x <= g.cam + W - 38))
  const p = g.players[0]
  g.shoot(p, 1, 300, 8, 'ball')
  const ball = g.shots.at(-1)
  g.projectiles(dt)
  assert.ok(ball.x > 1480 && g.shots.includes(ball))
})

test('the tiger brings an approaching pack into view before landing its hit', () => {
  const g = new Run({ seed: 11, duo: true })
  g.enter(7)
  clearStreet(g)
  walk(g)
  const pack = g.enemies.slice()
  const p = g.players[0]
  g.hit(p, pack[0], 9999, 3, 1, 'tiger')
  assert.equal(pack[0].hp, pack[0].max)
  p.energy = 100
  g.tick(dt, [{ special: true }])
  for (let i = 0; i < 60 && p.ult > 0.58; i++) g.tick(dt)
  assert.ok(pack.every((e) => e.hp < e.max))
  assert.ok(pack.every((e) => !e.entry && e.x >= g.cam && e.x <= g.cam + W))
})

test('the last street gets exactly one smaller surge and only its defeat completes the stage', () => {
  const sounds = []
  const g = new Run({ seed: 3, sound: (id) => sounds.push(id) })
  g.enter(1, true)
  clearStreet(g)
  walk(g)
  clearStreet(g)
  walk(g)
  const main = g.enemies.length
  g.enemies = []
  for (let f = 0; f < 35; f++) g.tick(dt)
  assert.equal(g.enemies.length, 0)
  assert.equal(g.phase, 'fight')
  assert.equal(g.go, false)
  assert.deepEqual(g.prizes, [])
  g.tick(dt)
  assert.equal(g.enemies.length, Math.ceil(main / 2))
  assert.equal(g.reinforcements, true)
  assert.equal(g.wave, 3)
  assert.equal(sounds.at(-1), 'wave')
  g.enemies = []
  g.tick(dt)
  assert.equal(g.phase, 'clear')
  assert.deepEqual(g.prizes, [1])
})

test('longer itineraries and boss duels use their own world bounds and reset cleanly', () => {
  const g = new Run({ seed: 5 })
  g.zone = [...g.zone.slice(0, 3), ['00', '01', '12', '23', '022']]
  resetStreet(g)
  for (let w = 1; w < 5; w++) {
    clearStreet(g)
    walk(g)
  }
  assert.equal(g.cam + W, g.width)
  assert.equal(g.boxes.length, 5)
  for (const i of [2, 5, 8]) {
    g.enter(i)
    assert.equal(g.go, false)
    assert.equal(g.canReinforce, false)
    assert.equal(g.width, W)
    assert.equal(g.boxes.length, 0)
    for (let f = 0; f < 180; f++) g.tick(dt, [{ x: 1 }])
    assert.equal(g.cam, 0)
    assert.ok(g.players[0].x <= W - 38)
    g.enemies = []
    g.tick(dt)
    assert.equal(g.phase, 'clear')
  }
})
