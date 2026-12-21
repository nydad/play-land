// Use four real buttons, ordinary enemies and the live street director.
// Only the starting terrace is selected, as in the training room.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { VW, VH } from '../src/core/util.js'
import { ROSTER } from '../src/data/characters.js'
import { StreetWorld } from '../src/sim/street.js'
import { Run } from '../src/sim/run.js'
import { LEFT } from '../src/sim/world.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { doorsAt, stepField, openRoad } from '../src/sim/ballpark.js'
import { closerSeal } from '../src/sim/street-loot.js'
import { CHARMS, fieldLabel } from '../src/data/charms.js'
import { ahead } from '../src/sim/path.js'
import { fixedRun } from './lib/nights.mjs'

// Landmarks by their row on the fixed street (tests/lib/nights.mjs).
function start(stage, index, char = 'danbi', seed = 1) {
  const w = new StreetWorld(fixedRun({ char, stage, seed, arcade: true }))
  if (index) {
    w.cam.x = w.blocks[index].at
    w.left = w.cam.x + LEFT
    w.right = w.cam.x + VW - LEFT
    w.player.x = w.cam.x + (stage === 2 && index === 10 && char === 'gangsoe' ? 101 : 149)
    w.items = []
    w.props = []
    w.enterBlock(index)
  }
  return w
}
function reload(w) {
  const j = JSON.parse(JSON.stringify({ run: w.run, state: captureStreet(w) }))
  return restoreStreet(Run.fromJSON(j.run), j.state)
}
const sign = (n, gap) => (Math.abs(n) > gap ? Math.sign(n) : 0)
function tryField(w) {
  const a = w.landmark,
    p = w.player
  let swung = false,
    held = false
  for (let j = 0; j < 300 && !a.spent; j++) {
    const f = blankFrame()
    if (a.kind === 'stones') {
      f.y = sign(a.y - p.y, 1.8)
    } else if (a.kind === 'chain') {
      const d = w.device
      f.y = sign(d.y - p.y, 3)
      f.x = p.x < w.cam.x + 167 ? 1 : 0
      if (!swung && d.speed < 0 && d.x - p.x < 66 && d.x > p.x && Math.abs(p.y - d.y) < 13)
        swung = f.a = f.pa = true
    } else if (w.phase === 'fight' && j >= (a.kind === 'cart' ? 4 : w.room.index ? 0 : 69) && !swung) {
      f.pa = !held
      held = f.a = true
      const e = w.enemies.find((e) => !e.dead && e.x > p.x - 6)
      const dir = a.kind === 'river' ? 1 : a.kind === 'fence' ? 0 : -1
      if (!e || e.x - p.x > 56) f.x = 1
      f.y = e ? sign(e.y - p.y, 4) : dir
      if (p.st === 'charge' && p.chargeLvl === 2 && e && Math.abs(e.y - p.y) < 12 && e.x - p.x <= 59) {
        f.a = false
        f.ra = swung = true
        f.y = dir
        f.x = 1
      }
    }
    w.step(f)
  }
  assert.ok(a.spent, w.room.index + ' ' + a.kind + ' was never struck')
  assert.ok(w.belt.bypass)
  assert.equal(w.run.tally['field_' + a.kind], 1)
  assert.equal(w.run.tally.shortcuts, 1)
  assert.equal(w.belt.gate, w.room.end)
  assert.equal(w.queue.length, 0)
}
for (const hero of ROSTER) {
  test(hero + ' can open the first basket with taps or a held release', () => {
    for (const tap of [true, false]) {
      const w = start(0, 0, hero)
      let held = false
      for (let i = 0; i < 236; i++) {
        const f = blankFrame()
        if (tap) {
          f.a = i >= 85 && i % 12 < 4
          f.x = i >= 66 && i < 86 ? 1 : 0
        } else f.a = i >= 66 && w.player.chargeLvl !== 2
        f.pa = f.a && !held
        f.ra = held && !f.a
        held = f.a
        w.step(f)
      }
      assert.equal(w.run.tally.baskets, 1)
      assert.ok(!w.belt.bypass && !w.belt.open)
    }
  })
  test(hero + ' can reach all 17 shortcuts on foot, with live opposition', () => {
    let n = 0
    for (let s = 0; s < 6; s++)
      for (const r of start(s, 0).blocks) {
        if (!r.field || r.opener) continue
        const w = start(s, r.index, hero)
        tryField(w)
        n++
      }
    assert.equal(n, 17)
  })
}
test('keep the combat world wide, with the full safe walking belt', () => {
  const w = start(0, 0)
  assert.equal(VW, 400)
  assert.equal(VH, 225)
  assert.equal(w.floor[1] - w.floor[0], 85)
  assert.equal(w.right - w.left, VW - LEFT * 2)
  assert.equal(w.belt.edition, 7)
  assert.ok(!('ride' in w.player) && !('mounts' in w))
})
test('a loose cart blocks the reserve once and carries survivors through the actual bend', () => {
  const w = start(0, 1)
  const q = w.room
  tryField(w)
  assert.ok(w.landmark.stopped >= 9)
  const n = w.enemies.length
  const v = reload(w)
  assert.equal(v.enemies.length, n)
  assert.ok(v.landmark.hits instanceof Set)
  assert.equal(
    v.landmark.batter,
    v.enemies.find((e) => e === v.landmark.batter)
  )
  for (let i = 0; i < 480 && v.belt.index === 1; i++) v.step({ ...blankFrame(), ...ahead(v) })
  assert.equal(v.belt.index, 2)
  assert.ok(v.cam.x >= q.end && v.cam.y <= q.y1)
  assert.equal(v.run.tally.shortcuts, 1)
  assert.equal(v.run.ranks.length, 1)
  assert.ok(!v.trans && !v.belt.bypass)
})
test('a road cannot close on a captain or cut a queue twice', () => {
  const w = start(0, 1)
  const q = w.queue
  const guard = { bounty: true }
  q.push(guard)
  openRoad(w, w.landmark)
  assert.ok(q.includes(guard) && !w.belt.bypass)
  q.pop()
  openRoad(w, w.landmark)
  const score = w.run.score
  openRoad(w, w.landmark)
  assert.equal(w.run.tally.shortcuts, 1)
  assert.equal(w.run.score, score)
})
test('the train has real shutters and the collision follows the lights', () => {
  const w = start(2, 5)
  const a = w.landmark
  a.t = 3.54
  const e = w.spawn({ type: 'talgwi' })
  Object.assign(e, { x: a.x, y: a.y, z: 14, st: 'air', vx: 310, fly: { owner: 'p', by: 'throw' } })
  assert.equal(doorsAt(a).gap, 0)
  stepField(w, 1 / 60)
  assert.ok(!a.spent)
  a.t = 4.4
  assert.equal(doorsAt(a).gap, 1)
  stepField(w, 1 / 60)
  assert.ok(a.spent)
})
test('a pursuer can hit the next train door before any of its twelve reinforcements board', () => {
  const w = start(2, 10, 'danbi', 3028723187)
  const e = w.spawn({ type: 'talgwi' })
  w.cam.x = w.room.end
  w.cam.y = w.room.y1
  w.queue.length = 0
  w.enterBlock(11)
  const a = w.landmark
  const scheduled = w.room.waves.reduce((n, row) => n + row.list.length, 0)
  assert.equal(scheduled, 12)
  assert.equal(a.kind, 'doors')
  assert.ok(w.enemies.includes(e) && w.queue.length)
  Object.assign(e, { x: a.x, y: a.y, z: 20, st: 'air', vx: 301, fly: { owner: 'p', by: 'throw' } })
  stepField(w, 1 / 60)
  assert.equal(a.batter, e)
  assert.ok(a.spent && w.belt.bypass)
  assert.equal(w.queue.length, 0)
  assert.equal(a.stopped, scheduled)
  w.director(1 / 60)
  assert.equal(w.phase, 'go')
  assert.equal(w.run.tally.cutOff, scheduled)
})

test('the last cart cannot drag survivors into the boss introduction', () => {
  const w = start(0, 14)
  tryField(w)
  const e = w.spawn({ type: 'talgwi' })
  Object.assign(e, { x: w.cam.x + 100, y: w.player.y, st: 'move' })
  w.director(1 / 60)
  assert.equal(w.phase, 'fight')
  for (const o of w.enemies) o.dead = true
  w.director(1 / 60)
  assert.equal(w.phase, 'go')
})

for (const hero of ROSTER) {
  test(hero + ' cuts the straw doll past the spear and into the bow at the market', () => {
    const w = start(0, 0, hero),
      p = w.player
    let fired = false,
      held = false,
      archer,
      lead,
      armed = false,
      rolled = false,
      cut = false
    for (let i = 0; i < 480 && archer?.lastHitBy !== 'fly'; i++) {
      const f = blankFrame()
      if (i >= 66 && !fired) {
        f.a = true
        f.pa = !held
        held = true
        if (p.st === 'charge' && p.chargeLvl === 2) {
          f.a = false
          f.ra = true
          fired = true
        }
      }
      if (w.wave >= 1) {
        lead ??= w.enemies.find((o) => o.rank === 0)
        archer ??= w.enemies.find((o) => o.rank === 2)
      }
      if (lead && !armed) {
        if (lead.x - p.x > 34) f.x = 1
        f.y = sign(lead.y - p.y, 2)
        if (lead.x - p.x < 39 && Math.abs(lead.y - p.y) < 11 && ['idle', 'walk'].includes(p.st)) {
          armed = f.a = f.pa = true
          f.x = 1
        }
      } else if (armed && !rolled && p.setup) {
        f.y = 1
        rolled = f.c = f.pc = true
      } else if (rolled && !cut && p.st === 'dodge') {
        f.x = 1
        cut = f.a = f.pa = true
      }
      w.step(f)
    }
    assert.equal(w.run.tally.baskets, 1)
    assert.equal(w.run.tally.bank, 1)
    assert.equal(lead.type, 'jeung')
    assert.equal(archer.type, 'gungsu')
    assert.equal(archer.lastHitBy, 'fly')
    assert.ok(lead.fly.hits.has(archer))
    assert.ok(p.relay.until > w.time)
  })
  test(hero + ' can miss the cart by turning the bat down instead of up', () => {
    const w = start(0, 1, hero),
      p = w.player
    let released = 0
    for (let i = 0; i < 180; i++) {
      const f = blankFrame()
      if (!released && i >= 4) {
        f.a = true
        f.pa = i === 4
        const e = w.enemies.find((o) => !o.dead && o.x > p.x - 6)
        if (!e || e.x - p.x > 56) f.x = 1
        f.y = e ? sign(e.y - p.y, 4) : -1
        if (p.st === 'charge' && p.chargeLvl === 2 && e && Math.abs(e.y - p.y) < 12 && e.x - p.x <= 59) {
          f.a = false
          f.ra = true
          released = i
          f.x = 1
          f.y = 1
        }
      }
      w.step(f)
      if (released && i - released > 65) break
    }
    assert.ok(released)
    assert.ok(!w.belt.bypass && !w.landmark?.spent)
    assert.equal(w.stats.homer, 1)
  })
}

function sealTest(char) {
  const w = start(0, 1, char)
  w.enemies = []
  w.queue = [{ type: 'talgwi', delay: 120 }]
  w.fieldDrop(w.player.x, w.player.y)
  for (let j = 0; j < 12; j++) w.step(blankFrame())
  const c = reload(w)
  const a = c.pickups.find((k) => k.pair && !k.other)
  assert.equal(a.pair.pair, a)
  assert.equal(a.loot.r, a.pair.loot.r)
  assert.notEqual(a.loot.id, a.pair.loot.id)
  return { w: c, a, b: a.pair }
}
for (const char of ROSTER)
  for (const side of [0, -1, 1]) {
    test(char + ' receives one seal with no halt ' + side, () => {
      const { w, a, b } = sealTest(char)
      const gift = side && (b.y - a.y) * side > 0 ? b.loot : a.loot
      const initial = w.run.charms.length,
        x = w.player.x
      for (let j = 0; j < 210; j++) w.step({ ...blankFrame(), x: Math.abs(side), y: side })
      assert.equal(w.phase, 'fight')
      assert.equal(w.run.charms.length, initial + 1)
      assert.ok(w.run.owned(gift.id))
      assert.ok(!w.pickups.some((k) => k.kind === 'seal'))
      assert.equal(w.run.tally.otherRow || 0, Number(gift === b.loot))
      assert.ok(w.player.dodges >= 0)
      if (!side) assert.equal(w.player.x, x)
    })
  }
test('the bat that lands during a switch replaces only a loan, never a previous reward', () => {
  const { w, a } = sealTest('danbi')
  w.run.continueRun('taejin')
  assert.equal(w.run.charms.length, 1)
  assert.equal(w.run.charms[0].loan, true)
  for (let j = 0; j < 210; j++) w.step(blankFrame())
  assert.equal(w.run.charms.length, 1)
  assert.equal(w.run.charms[0].id, a.loot.id)
  assert.ok(!w.run.charms[0].loan)
  w.run.continueRun('sori')
  assert.ok(w.run.owned(a.loot.id))
})

test('the two rows show distinct effects, with one highlight on the exact centre line', () => {
  for (const r of [0, 1, 2]) {
    const labels = CHARMS.map((c) => fieldLabel({ id: c.id, r }))
    assert.equal(new Set(labels).size, CHARMS.length)
    assert.ok(labels.every((v) => v.length <= 10 && !v.includes('#') && !v.includes('undefined')))
  }
  const { a, b } = sealTest('gangsoe')
  const mid = (a.y + b.y) / 2
  assert.ok(closerSeal(a, mid))
  assert.ok(!closerSeal(b, mid))
  assert.ok(closerSeal(b, b.y))
  assert.ok(!closerSeal(a, b.y))
})

test('the furnace exit stays open after the wheel expires, even after reloading', () => {
  const w = start(0, 5, 'taejin', 43)
  assert.equal(w.play.kind, 'wheel')
  w.wave = w.room.waves.length - 1
  w.queue = []
  w.enemies = []
  const add = (v, i) => {
    const e = v.spawn({ type: 'talgwi', side: 'L', slot: 0 })
    Object.assign(e, { x: v.left + 35 + i * 26, y: v.player.y, st: 'move', cd: 5 })
  }
  for (let i = 0; i < 4; i++) add(w, i)
  assert.equal(w.enemies.length, 4)
  w.director(1 / 60)
  assert.ok(!w.belt.rushing)
  w.play.until = w.time + 1 / 60
  w.director(1 / 60)
  assert.equal(w.belt.rushing, true)
  for (const v of [w, reload(w)]) {
    v.time += 3
    if (v !== w) add(v, 4)
    v.cam.x = v.room.end
    v.director(1 / 60)
    assert.equal(v.belt.index, 6)
    assert.ok(!v.belt.rushing)
    assert.equal(v.run.tally.pursuits, 1)
  }
})
