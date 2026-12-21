import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { PLAYS, batPlay, stepPlay, pressing, postLimit } from '../src/sim/breakthrough.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { DT, LEFT } from '../src/sim/world.js'
import { Bot } from '../src/sim/bot.js'
import { nightWith } from './lib/nights.mjs'

// The first night from seed 192 that draws this set piece.
function lane(kind, stage = 0) {
  const w = new StreetWorld(nightWith({ seed: 192, stage }, (o) => o.event === kind).run)
  const room = w.blocks.find((o) => o.event === kind)
  w.cam.x = room.at
  w.left = w.cam.x + LEFT
  w.right = w.cam.x + VW - LEFT
  w.player.x = w.left + 80
  w.enterBlock(room.index)
  w.enemies = []
  for (const q of w.queue) q.delay = 100
  w.props = []
  w.items = []
  w.device = null
  w.player.inv = 0
  assert.equal(w.play.kind, kind)
  return w
}
function foe(w, a, dx = 0) {
  const e = spawnEnemy(w, 'talgwi', a.x + dx, a.y)
  w.enemies.push(Object.assign(e, { st: 'move', cd: 5, max: 200, hp: 200 }))
  return e
}
function bat(w, a, atk = {}) {
  const p = w.player
  Object.assign(p, { x: a.x - 26, y: a.y, dir: 1, hitSet: new Set() })
  batPlay(w, p, p.x - 2, p.x + 50, { depth: 10, ...atk })
}
function reload(w) {
  const [r, s] = JSON.parse(JSON.stringify([w.run, captureStreet(w)]))
  return restoreStreet(Run.fromJSON(r), s)
}
function tick(w, n) {
  for (let i = 0; i < n; i++) stepPlay(w, DT)
}
const heavy = { kind: 'bat', dir: 1, dmg: 5, launch: [125, 220], breaks: true }

for (const kind of Object.keys(PLAYS)) {
  test(kind + ' can be missed without a forced stop, item pick or cut', () => {
    const w = lane(kind)
    tick(w, 80)
    assert.ok(w.play)
    w.queue = []
    w.wave = w.room.waves.length - 1
    w.director(DT)
    assert.equal(w.phase, 'go')
    assert.equal(w.play, null)
    assert.equal(postLimit(w), Infinity)
    assert.equal(w.belt.gate, w.room.end)
  })
}
test('three different impacts on a gate, each swing counts only once', () => {
  const w = lane('roadblock'),
    [a, b, c] = w.play.posts
  assert.ok(postLimit(w) < a.x)
  bat(w, a)
  batPlay(w, w.player, a.x, a.x, { depth: 10 })
  assert.equal(a.hp, 2)
  bat(w, a)
  bat(w, a)
  assert.equal(w.play.n, 1)
  assert.equal(postLimit(w), b.x - 121)
  bat(w, b, { kind: 'charge' })
  assert.equal(b.hp, 0)
  const e = foe(w, c)
  Object.assign(e, { st: 'air', z: 17, fly: {} })
  const saved = reload(w)
  for (const j of [w, saved]) {
    tick(j, 10)
    assert.equal(postLimit(j), Infinity)
    assert.equal(j.run.tally.gates, 3)
    assert.equal(j.belt.gate, j.room.end)
  }
})
test('launching the flag bearer shakes the squad and calls the next wave once', () => {
  const w = lane('banner')
  assert.equal(w.queue.filter((e) => e.standard).length, 1)
  const e = w.spawn(w.queue.find((e) => e.standard))
  assert.equal(e.standard, 1)
  Object.assign(e, { st: 'move', inv: 0, hidden: false, x: w.player.x + 41, y: w.player.y })
  const f = foe(w, e, 24)
  w.queue = []
  w.hit(e, { kind: 'bat', dir: 1, dmg: 2 })
  assert.ok(!pressing(w))
  w.hit(e, heavy)
  assert.equal(w.play.n, 1)
  assert.ok(pressing(w))
  tick(w, 1)
  assert.ok(f.hp < f.max)
  w.hit(e, heavy)
  assert.equal(w.play.n, 1)
  w.director(DT)
  assert.equal(w.wave, 1)
  assert.ok(!pressing(w))
  assert.equal(w.queue.filter((e) => e.standard === 2).length, 1)
})
test('a previous street cannot donate a flag after a turn', () => {
  const w = lane('banner')
  const e = foe(w, w.player)
  e.standard = 2
  w.enterBlock(w.belt.index + 1)
  w.hit(e, heavy)
  assert.ok(!w.run.tally.standards)
})
test('a batted fire wheel burns once per target, survives save and leaves valid HP through all ticks', () => {
  const w = lane('wheel')
  tick(w, 75)
  const a = w.play.wheel
  bat(w, a)
  assert.equal(a.dir, 1)
  assert.ok(pressing(w))
  const e = foe(w, a, 45)
  tick(w, 6)
  assert.ok(a.hits.has(e))
  assert.equal(e.burnDps, 6)
  const hp = e.hp
  for (const j of [w, reload(w)]) {
    const target = j.enemies[0]
    assert.ok(j.play.wheel.hits.has(target))
    tick(j, 2)
    assert.equal(target.hp, hp)
    for (let i = 0; i < 166; i++) j.step(blankFrame())
    assert.ok(target.hp < hp && Number.isFinite(target.hp))
    assert.equal(target.burnDps, 0)
    assert.equal(j.run.tally.wheels, 1)
  }
})
test('a real attack in a low arc lights the wheel', () => {
  const w = lane('wheel')
  tick(w, 74)
  const a = w.play.wheel
  Object.assign(w.player, { x: a.x - 31, y: a.y, dir: 1 })
  w.step({ ...blankFrame(), a: true, pa: true })
  for (let i = 0; i < 23 && !w.play.n; i++) w.step(blankFrame())
  assert.equal(w.play.n, 1)
})
test('juvenile haetae returns a fly ball just once and preserves a deliberate bounce', () => {
  const w = lane('cub'),
    a = w.play.posts[0]
  bat(w, a)
  bat(w, a)
  tick(w, 34)
  const h = w.play.cub
  const e = foe(w, h, 7)
  Object.assign(e, { st: 'air', z: 24, vz: -22, vx: 120, fly: { bound: true } })
  tick(w, 1)
  assert.equal(e.hp, e.max)
  e.fly.bound = false
  tick(w, 1)
  assert.ok(e.returnedByCub)
  assert.ok(e.vz > 0 && e.vx > 0)
  e.vz = -20
  tick(w, 220)
  assert.equal(w.run.tally.cubReturns, 1)
})
test('the last step does not leave a bot running against a wall for a dropped item', () => {
  const w = lane('cub', 2),
    p = w.player
  const bot = new Bot('average', 9)
  p.y = w.floor[0]
  const i = { kind: 'can', x: p.x, y: p.y - 7, z: 0, t: 2 }
  w.items = [i]
  bot.minds.set(i, true)
  const e = foe(w, p, 112)
  assert.ok(!bot.useItems(w, p, {}, [e]))
  i.y = p.y - 3
  assert.ok(bot.useItems(w, p, {}, [e]))
})

test('a meal stranded behind a stopped camera or above the last step is still collected', () => {
  for (const axis of ['x', 'y']) {
    const w = lane('cub', 2),
      p = w.player
    p.hp = 1
    w.drop(w.left + 8, p.y, 'rice')
    const k = w.pickups.at(-1)
    Object.assign(k, { z: 0, vz: 0, vx: 0 })
    if (axis === 'x') k.x = w.cam.x - 9.7
    else k.y = w.floor[0] - 9
    w.step(blankFrame())
    assert.equal(k.magnet, true)
    for (let i = 0; i < 78; i++) w.step(blankFrame())
    assert.ok(k.gone && p.hp > 1)
  }
})
