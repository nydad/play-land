import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, meleeETA } from '../src/game.js'
import { canReverse } from '../src/grapple.js'
const dt = 1 / 60
function ready({ kind = 'punch', latency = 0.09, offset = 0, dir = -1 } = {}) {
  const g = new Run({ seed: 7, level: 1 })
  g.enter(7)
  g.perks = [5]
  const [p] = g.players
  const [e] = g.enemies
  g.enemies = [e]
  p.x = 468
  Object.assign(e, { x: p.x - dir * 58, y: p.y + offset, dir })
  g.warn(e, p, kind)
  e.clock = latency
  return { g, p, e }
}
test('Wind Crane preserves a precision dodge when the dash cancels a pending strike', () => {
  for (const dir of [-1, 1])
    for (const kind of ['rush', 'punch']) {
      const { g, p, e } = ready({ kind, dir })
      assert.ok(meleeETA(e, p) < 0.1)
      g.tick(dt, [{ x: -dir, dodge: true }])
      assert.ok(e.stun)
      assert.equal(p.roll, 0)
      assert.ok(p.parry > 0)
      assert.equal(g.mission.value, 1)
      assert.equal(p.hp, p.max)
      for (let i = 0; i < 14; i++) g.tick(dt)
      assert.equal(g.mission.value, 1)
    }
})
test('a premature dodge, adjacent lane or ranged wind-up earns no interruption reward', () => {
  for (const spec of [{ latency: 0.18 }, { offset: 36 }, { kind: 'orb' }, { kind: 'fan' }]) {
    const { g, p, e } = ready(spec)
    g.tick(dt, [{ x: 1, dodge: true }])
    assert.ok(e.stun)
    assert.equal(g.mission.value, 0)
    assert.equal(p.parry, 0)
    assert.ok(p.roll > 0)
  }
})
test('an out-of-reach rush cannot award an early precision dodge', () => {
  const { e, p } = ready({ kind: 'rush', latency: 0.02 })
  e.x = p.x + 189
  assert.ok(meleeETA(e, p) > 0.14)
  e.x = p.x - 35
  assert.equal(meleeETA(e, p), Infinity)
})
test('reverse prompt requires a legal grab in reach, on the right lane and off cooldown', () => {
  const g = new Run({ seed: 7 })
  g.enter(2)
  const [p] = g.players,
    [e] = g.enemies
  g.warn(e, p, 'rush')
  e.clock = 0.29
  Object.assign(e, { x: p.x + 190, y: p.y })
  assert.equal(canReverse(g, e), false)
  e.x = p.x + 104
  assert.ok(canReverse(g, e))
  p.grabCD = 0.32
  assert.equal(canReverse(g, e), false)
  p.grabCD = 0
  e.y += 49
  assert.equal(canReverse(g, e), false)
  e.y = p.y
  e.clock = 0.36
  assert.equal(canReverse(g, e), false)
})
