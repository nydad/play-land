import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, W } from '../src/game.js'
import { STRIDE } from '../src/scroll.js'

const dt = 1 / 60
// Stage index, dangerous route, door direction, optional, direction after exit.
const gates = [
  [0, false, -1, true, -1],
  [1, false, 1, false, -1],
  [1, true, 1, true, 1],
  [3, false, -1, false, 1],
  [4, false, 1, true, -1],
  [4, true, 1, false, 1],
  [6, false, -1, false, -1],
  [7, false, -1, true, -1],
  [7, true, -1, false, -1],
]
function run(stage, risk = false, duo = false) {
  const g = new Run({ seed: 3, duo })
  g.enter(stage, risk)
  assert.ok(!g.door && !g.go && !g.interior && !g.transit && !g.nav)
  clear(g)
  assert.ok(g.door)
  return g
}
function clear(g) {
  g.enemies = []
  g.tick(dt)
  assert.ok(g.go && g.nav)
}
function move(g, leader, input) {
  g.tick(
    dt,
    g.players.map((p) => (p.id === leader ? input : {}))
  )
}
function enter(g, leader = 0) {
  const d = g.door
  for (let frame = 0; !g.transit && frame < 275; frame++) {
    const p = g.players[leader]
    // The HUD guides the first living hero. A second player can also walk
    // independently to the threshold while the first one stands still.
    const input = p === g.alive()[0] ? g.nav : { x: Math.sign(d.x - p.x), y: d.dy }
    move(g, leader, input)
  }
  assert.equal(g.transit?.door, d, g.zone[0])
  assert.deepEqual(g.nav, { x: 0, y: 0 })
  const time = g.time
  let frames = 0
  while (g.transit && frames++ < 90) {
    move(g, leader, { attack: true, pressed: true, jump: true, dodge: true, grab: true })
    assert.equal(g.time, time)
    if (g.transit && !g.transit.swapped) assert.equal(g.cam, 0)
    else assert.equal(g.cam, d.exit < 0 ? 2 * STRIDE : STRIDE)
  }
  assert.equal(frames, Math.ceil(0.68 / dt))
  assert.equal(g.wave, 2)
  assert.equal(g.interior, d)
  assert.ok(!g.go && !g.transit && !g.nav && !g.door)
  for (const p of g.alive()) {
    assert.ok(p.x >= g.cam + 38 && p.x <= g.cam + W - 38)
    assert.equal(p.dir, d.exit)
    assert.ok(!p.grab && !p.attack && !p.slide && !p.z && !p.follow)
  }
}
function leave(g, leader, direction) {
  const start = g.cam
  clear(g)
  assert.equal(g.door, null)
  assert.deepEqual(g.nav, { x: direction, y: 0 })
  for (let f = 0; f < 30; f++) move(g, leader, { x: -direction })
  assert.equal(g.cam, start)
  assert.equal(g.wave, 2)
  for (let f = 0; g.go && f < 440; f++) {
    const prev = g.cam
    move(g, leader, g.nav)
    const step = (g.cam - prev) * direction
    assert.ok(step >= 0 && step <= 8, 'camera stepped ' + step)
    for (const p of g.alive()) assert.ok(p.x >= g.cam + 37 && p.x <= g.cam + W - 37)
  }
  assert.equal(g.cam, start + direction * STRIDE)
  assert.equal(g.wave, 3)
  assert.ok(!g.go && !g.nav && g.canReinforce)
  assert.ok(g.boxes[2].x > g.cam && g.boxes[2].x < g.cam + W)
}

test('all nine gates put the middle room, final lane and crates on the correct side', () => {
  for (const [stage, risk, dy, optional, exit] of gates) {
    const g = run(stage, risk)
    const {
      door: d,
      players: [p],
    } = g
    assert.deepEqual([d.dy, d.optional, d.exit], [dy, optional, exit], g.zone[0])
    assert.equal(g.nav.y, dy)
    const initial = p.energy
    enter(g)
    assert.equal(p.energy, initial + (optional ? 20 : 0))
    assert.ok(g.boxes[1].x > g.cam && g.boxes[1].x < g.cam + W)
    assert.equal(g.west, exit < 0)
    leave(g, 0, exit)
    if (stage % 3 === 1 && !risk) assert.equal(g.boxes[2].clue, true)
    g.enter(8)
    assert.ok(!g.go && !g.door && !g.transit && !g.interior && !g.nav && !g.west)
    assert.equal(g.cam, 0)
  }
})

test('only optional gates allow eastward bypass and the bypass gives no door bonus', () => {
  for (const [stage, risk, , optional] of gates) {
    const g = run(stage, risk),
      p = g.players[0],
      energy = p.energy
    // Use the lower lane so the bridge's separate flower pickup cannot
    // add its own 24 energy while we measure the doorway bonus.
    for (let f = 0; f < 24; f++) move(g, 0, { y: 1 })
    for (let f = 0; g.go && f < 420; f++) move(g, 0, { x: 1 })
    assert.equal(p.energy, energy)
    assert.ok(!g.interior && !g.transit && !g.west)
    if (optional) {
      assert.ok(!g.go && !g.door)
      assert.equal(g.wave, 2)
      assert.equal(g.cam, STRIDE)
      leave(g, 0, 1)
    } else {
      assert.ok(g.go && g.door)
      assert.equal(g.wave, 1)
      assert.equal(g.cam, 0)
      assert.equal(g.nav.x, -1)
      enter(g)
    }
  }
})

test('crossing needs a grounded, aligned push through the threshold in the indicated direction', () => {
  for (const stage of [0, 1]) {
    const g = run(stage),
      p = g.players[0],
      d = g.door
    p.x = d.x + 113
    p.y = d.y
    move(g, 0, { y: d.dy })
    assert.ok(!g.transit)
    p.x = d.x
    p.y = d.y - 55 * d.dy
    move(g, 0, { y: d.dy })
    assert.ok(!g.transit)
    p.y = d.y
    move(g, 0, {})
    move(g, 0, { y: -d.dy })
    assert.ok(!g.transit)
    move(g, 0, { jump: true, y: d.dy })
    assert.ok(p.z > 0 && !g.transit)
    for (let f = 0; f < 75; f++) move(g, 0, {})
    assert.ok(!p.z && !g.transit)
    move(g, 0, { y: d.dy })
    assert.ok(g.transit)
    g.enter(2)
    for (let f = 0; f < 60; f++) g.tick(dt)
    assert.equal(g.wave, 1)
    assert.ok(g.boss && !g.transit && !g.interior && !g.west)
  }
})

test('either co-op hero can lead through the door and bring an idle or fallen partner west', () => {
  for (const lead of [0, 1])
    for (const fallen of [false, true]) {
      const g = run(0, false, true),
        partner = g.players[1 - lead]
      if (fallen) partner.hp = 0
      const oldX = partner.x
      enter(g, lead)
      assert.equal(g.players[lead].energy, 60)
      assert.equal(partner.energy, fallen ? 40 : 60)
      leave(g, lead, -1)
      if (fallen) assert.deepEqual([partner.hp, partner.x], [0, oldX])
      else assert.ok(partner.x <= g.cam + W - 85)
    }
})

test('the three wardens appear once in the final reinforcement group and must fall before clear', () => {
  for (const stage of [0, 3, 6]) {
    const g = run(stage)
    enter(g)
    leave(g, 0, g.west ? -1 : 1)
    assert.equal(g.warden, null)
    g.enemies = []
    for (let f = 0; f < 45 && !g.warden; f++) g.tick(dt)
    const e = g.warden
    assert.ok(e?.hp && e.warden === stage / 3 && !e.boss)
    assert.equal(g.enemies.filter((enemy) => enemy.warden != null).length, 1)
    g.enemies = [e]
    for (let f = 0; f < 60; f++) g.tick(dt)
    assert.equal(g.phase, 'fight')
    assert.equal(g.warden, e)
    assert.ok(!e.entry && e.hp > 0)
    g.hit(g.players[0], e, 9999, 3)
    for (let f = 0; f < 110 && g.phase === 'fight'; f++) g.tick(dt)
    assert.equal(g.phase, 'clear')
    assert.equal(g.cleared, stage + 1)
    g.enter(stage + 1)
    assert.equal(g.warden, null)
  }
})
