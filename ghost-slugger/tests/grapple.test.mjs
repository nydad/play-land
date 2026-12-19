import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'

const dt = 1 / 60
const step = (g, input = {}) => g.tick(dt, [input])
function waitFor(g, check, frames = 100) {
  for (let i = 0; i < frames; i++) {
    if (check()) return
    step(g)
  }
  assert.fail('grapple did not reach the expected state')
}
function arena({ duo = false, type = 0, dx = 63, dy = 0 } = {}) {
  const sounds = []
  const g = new Run({ seed: 11, duo, sound: (name) => sounds.push(name) })
  if (type >= 4) g.enter((type - 4) * 3 + 2)
  g.rand = () => 0.9
  const [p, other] = g.players
  p.x = 365
  p.y = 423
  g.enemies = []
  const enemy = g.make(type, p.x + dx, p.y + dy)
  return { g, p, other, enemy, sounds }
}

test('one grab lifts, holds and throws a grounded foe, then lands once', () => {
  const { g, p, enemy, sounds } = arena()
  step(g, { grab: true })
  assert.equal(p.grab.phase, 'lift')
  assert.equal(enemy.mode, 'grabbed')
  waitFor(g, () => p.grab?.phase === 'hold')
  assert.ok(enemy.z >= 100)
  assert.equal(enemy.hp, enemy.max)
  waitFor(g, () => p.grab?.phase === 'throw')
  assert.equal(enemy.flying.thrown, true)
  assert.ok(enemy.vx > 0 && enemy.z > 70 && p.grabCD > 0)
  assert.equal(enemy.max - enemy.hp, 48)
  waitFor(g, () => !enemy.flying)
  assert.ok(enemy.x > p.x + 300)
  assert.equal(enemy.z, 0)
  assert.equal(p.grab, null)
  for (const cue of ['grab', 'throw', 'thud']) {
    assert.equal(sounds.filter((s) => s === cue).length, 1)
  }
  assert.ok(g.fx.some((f) => f.kind === 'quake'))
})
test('pressing attack during lift queues a reversed diagonal throw before the hold timer', () => {
  const { g, p, enemy } = arena()
  step(g, { grab: true })
  step(g, { pressed: true, x: -1, y: -1 })
  waitFor(g, () => enemy.flying?.thrown, 19)
  assert.equal(p.grab.phase, 'throw')
  assert.equal(enemy.flying.dir, -1)
  assert.ok(enemy.x < p.x && enemy.y < p.y && enemy.vx < 0)
  assert.ok(g.fx.some((f) => f.kind === 'toss' && f.dir === -1))
})
test('a short step closes a small gap, but a different lane or distant foe causes recovery', () => {
  const { g, p } = arena({ dx: 165 })
  const start = p.x
  step(g, { grab: true })
  assert.equal(p.grab.phase, 'reach')
  waitFor(g, () => p.grab?.phase === 'lift', 14)
  assert.ok(p.x - start > 40 && p.x - start < 110)
  for (const settings of [{ dx: 380 }, { dx: 66, dy: -64 }]) {
    const { g, p, enemy } = arena(settings)
    step(g, { grab: true })
    waitFor(g, () => p.grab?.phase === 'miss')
    assert.ok(p.grabCD > 0)
    assert.equal(enemy.hp, enemy.max)
    assert.notEqual(enemy.mode, 'grabbed')
    waitFor(g, () => !p.grab)
    step(g, { attack: true })
    assert.equal(p.attack.kind, 0)
  }
})
test('a lethal throw bowls over two foes at most once each and misses a separate lane', () => {
  const { g, p, enemy } = arena()
  enemy.hp = 1
  const first = g.make(2, p.x + 168, p.y)
  const second = g.make(2, p.x + 292, p.y)
  const outside = g.make(2, p.x + 185, p.y - 60)
  for (const e of [first, second, outside]) e.stun = 2
  step(g, { grab: true })
  waitFor(g, () => enemy.flying?.thrown)
  assert.equal(enemy.hp, 0)
  waitFor(g, () => !enemy.flying)
  for (const e of [first, second]) assert.equal(e.max - e.hp, 42)
  assert.equal(outside.max, outside.hp)
  assert.equal(g.kills, 1)
  assert.equal(g.combo, 3)
})
test('a wall rebounds a throw inside the active street, then releases its target', () => {
  const { g, p, enemy } = arena({ type: 2 })
  p.x = (enemy.maxX ?? 922) - 83
  enemy.x = p.x + 66
  step(g, { grab: true })
  waitFor(g, () => enemy.flying?.bounced)
  assert.ok(enemy.vx < 0 && enemy.x <= (enemy.maxX ?? 922))
  waitFor(g, () => !enemy.flying)
  assert.ok(enemy.x < (enemy.maxX ?? 922))
})
test('boss grab attempts bash once without immobilizing or launching the boss', () => {
  for (const type of [4, 5, 6]) {
    const { g, p, enemy, sounds } = arena({ type, dx: 100 })
    step(g, { grab: true })
    assert.equal(p.grab.phase, 'bash')
    assert.equal(enemy.max - enemy.hp, 46)
    assert.equal(enemy.z, 0)
    assert.notEqual(enemy.mode, 'grabbed')
    assert.ok(sounds.includes('bash'))
    assert.ok(g.fx.some((f) => f.kind === 'bash'))
    waitFor(g, () => !p.grab)
    step(g, { grab: true })
    assert.equal(p.grab, null)
    assert.equal(enemy.max - enemy.hp, 46)
  }
})
test('a second player cannot claim a held foe or dislodge it with a nonlethal swing', () => {
  const { g, p, other, enemy } = arena({ duo: true })
  other.x = p.x + 92
  other.y = p.y
  g.tick(dt, [{ grab: true }, { grab: true, x: -1 }])
  assert.equal(p.grab.target, enemy)
  assert.notEqual(other.grab?.target, enemy)
  g.hit(other, enemy, 3, 3, -1)
  assert.equal(enemy.mode, 'grabbed')
  assert.ok(!enemy.flying)
  waitFor(g, () => enemy.flying?.thrown)
  assert.equal(enemy.flying.p, p)
})
test('interruption, death, stage entry and special activation never strand a held enemy', () => {
  for (const action of ['stun', 'death', 'special', 'stage', 'allyKill']) {
    const { g, p, enemy, other } = arena({ duo: true })
    step(g, { grab: true })
    waitFor(g, () => p.grab?.phase === 'hold')
    p.inv = 0
    if (action === 'allyKill') {
      g.hit(other, enemy, 999)
      waitFor(g, () => !p.grab)
    } else if (action === 'stage') {
      g.enter(1)
      assert.equal(p.grabCD, 0)
    } else if (action === 'special') {
      p.energy = 100
      step(g, { special: true })
      assert.ok(p.ult)
    } else g.harm(p, action === 'stun' ? 1 : 999, 1)
    assert.equal(p.grab, null)
    assert.ok(!g.enemies.some((e) => e.mode === 'grabbed'))
  }
})
test('hit stop buffers a grab while airborne presses too early to land expire', () => {
  const { g, p } = arena()
  g.freeze = 0.05
  step(g, { grab: true })
  assert.equal(p.grab, null)
  waitFor(g, () => p.grab?.phase === 'lift', 8)
  const air = arena()
  step(air.g, { jump: true })
  step(air.g, { grab: true })
  waitFor(air.g, () => air.p.z === 0)
  assert.equal(air.p.grab, null)
  assert.equal(air.p.grabBuffer, 0)
})
