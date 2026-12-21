// Rules tests for the defects the last review found in the new ghosts: each is the repro, fixed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { World } from '../src/sim/world.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { guardUp } from '../src/sim/marks.js'
import { raidSpot } from '../src/sim/mods.js'
import { makeBounty } from '../src/sim/bounty.js'
import { blankFrame } from '../src/core/input.js'

const idle = blankFrame()
const arena = (type, dx, stage = 3) => {
  const run = new Run({ seed: 5 })
  run.stage = stage
  const w = new World(run, { kind: 'fight', stage, seed: 7, waves: [{ list: [] }] })
  w.enemies = []
  const p = w.player
  p.inv = 0
  const e = spawnEnemy(w, type, p.x + dx, p.y)
  e.st = 'move'
  e.cd = 0
  w.enemies.push(e)
  return { w, e, p }
}
const step = (w, n) => {
  for (let i = 0; i < n; i++) {
    w.step(idle)
    w.sounds.length = 0
  }
}

test('AXE CHAIN killed in its wind-up: the ring on the floor does not go off', () => {
  const { w, e, p } = arena('axechain', 40)
  step(w, 10)
  const ring = w.hazards.find((h) => h.from === e)
  assert.ok(ring && !ring.fired, 'the whirl is winding up')
  w.kill(e, { kind: 'bat' })
  step(w, 120)
  assert.equal(p.hp, w.b.maxHp, 'a dead ghost hit nobody')
  assert.ok(!w.hazards.includes(ring) || ring.life <= 0)
})

test('a broken guard comes back whole: four more glancing hits to break it again', () => {
  for (const type of ['redmask', 'guard']) {
    const { w, e } = arena(type, 30, 4)
    e.cd = 99
    e.dir = -1 // facing the slugger
    const jab = () => w.hit(e, { dmg: 10, kind: 'bat' })
    for (let i = 0; i < 4; i++) jab()
    assert.ok(e.guardBroken, type + ': the fourth hit breaks it')
    w.time = e.guardT + 0.1 // the five seconds are over
    e.st = 'move'
    e.stun = 0
    e.hp = e.max
    const hp0 = e.hp
    jab()
    assert.ok(w.time >= e.guardT && e.guardHits === 1, type + ': the count starts over')
    assert.ok(hp0 - e.hp <= 3, type + ': the first hit after it came back glances off')
    assert.notEqual(e.st, 'hurt', type + ': and does not stun it')
  }
})

test('a MID BOSS loses its shield to a CHARGE but keeps its footing and its move', () => {
  const { w, e } = arena('geumgang', 60, 4)
  makeBounty(w, e)
  e.st = 'sig'
  e.sig = { id: 'quake', t: 0 }
  w.hit(e, { dmg: 10, kind: 'charge', breaks: true })
  assert.ok(e.guardBroken, 'the guard is down')
  assert.equal(e.st, 'sig', 'the move goes on')
  assert.ok(!(e.stun > 0), 'no free stun')
})

test('RED MASK held from the front: the knee lands, the mask does not block it', () => {
  const { w, e } = arena('redmask', 16, 2)
  e.dir = -1
  e.st = 'grabbed'
  const hp0 = e.hp
  w.hit(e, { dmg: 10, kind: 'bat', dir: 1 })
  assert.ok(hp0 - e.hp >= 8, 'the knee did its damage')
  assert.ok(!e.guardHits, 'and did not count as a glancing hit')
})

test('SIEGE: a long-armed raider stands where its capped swing reaches the stall', () => {
  const run = new Run({ seed: 5 })
  run.stage = 3
  const w = new World(run, { kind: 'fight', stage: 3, seed: 7, mod: 'siege', waves: [{ list: [] }] })
  assert.ok(w.stall, 'the room has a stall')
  const e = spawnEnemy(w, 'razorfan', w.stall.x - 120, w.stall.y)
  const [x] = raidSpot(w, e)
  assert.ok(Math.abs(w.stall.x - x) < 44 + w.stall.w, 'within the 44 the raid swing reaches')
})

test('the gold arc and frontal guard resume together, including the exact recovery frame', () => {
  for (const type of ['guard', 'geumgang', 'redmask']) {
    const { w, e } = arena(type, 30, 4)
    e.dir = -1
    w.breakGuard(e)
    e.st = 'move'
    assert.equal(guardUp(e, e.guardT - 1 / 60), false)
    w.time = e.guardT
    assert.equal(guardUp(e, w.time), true)
    w.hit(e, { dmg: 10, kind: 'bat', dir: 1 })
    assert.equal(e.guardHits, 1)
    for (e.st of ['grabbed', 'hurt', 'air', 'down']) assert.equal(guardUp(e, w.time), false)
  }
})
