import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Run } from '../src/game.js'
import { bodyHits, segmentBox, updateProjectiles } from '../src/collision.js'
import { equipWeapon, useWeapon } from '../src/weapons.js'

function arena(duo = false) {
  const g = new Run({ seed: 123, duo })
  g.enemies = []
  g.rand = () => 0.9
  const [p, mate] = g.players
  Object.assign(p, { x: 100, y: 420 })
  if (mate) Object.assign(mate, { x: 500, y: 420 })
  return { g, p, mate }
}
function incoming(g, y = 420) {
  const caster = g.make(1, 882, y)
  return g.shoot(caster, -1, 800, 11, 'orb')
}
function track(g) {
  const hits = []
  const hit = g.hit.bind(g)
  g.hit = (p, e, ...args) => {
    hits.push(e)
    return hit(p, e, ...args)
  }
  return hits
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, actual + ' vs ' + expected)

test('segment entry is exact in both directions, at a corner and without movement', () => {
  const a = { x: 0, y: 0 },
    b = { x: 10, y: 10 }
  assert.deepEqual(segmentBox(a, b, 3, 4, 7, 5), { x: 4, y: 4, t: 0.4, exit: 0.5 })
  assert.deepEqual(segmentBox(b, a, 3, 4, 7, 5), { x: 5, y: 5, t: 0.5, exit: 0.6 })
  assert.equal(segmentBox(a, b, 4, 2, 6, 4), null)
  assert.equal(segmentBox(a, b, 4, 2, 6, 4, true).t, 0.4)
  assert.equal(segmentBox(a, b, 4, 1, 6, 3.999999), null)
  assert.equal(segmentBox(a, a, -1, -1, 1, 1).t, 0)
  assert.equal(segmentBox(a, a, 0, -1, 1, 1), null)
  assert.equal(segmentBox(a, { x: 0, y: 9 }, -1, 2, 1, 4).t, 2 / 9)
  assert.equal(segmentBox(a, { x: 9, y: 0 }, 1, 0, 5, 2), null)
})

test('a knife stops at the first contact, regardless of actor order or direction', () => {
  for (const dir of [-1, 1]) {
    const { g, p } = arena()
    p.x = dir === 1 ? 100 : 860
    const far = g.make(0, p.x + dir * 570, p.y)
    const close = g.make(0, p.x + dir * 120, p.y)
    const s = g.shoot(p, dir, 43000, 11, 'knife')
    g.projectiles(1 / 60)
    near(s.x, close.x - dir * 45)
    assert.equal(close.hp, close.max - 11)
    assert.equal(far.hp, far.max)
    assert.equal(g.shots.length, 0)
  }
})

test('balls and returned shots pierce in travel order and never hit twice', () => {
  for (const kind of ['ball', 'fire', 'return']) {
    const { g, p } = arena()
    const enemies = [690, 420, 290, 505].map((x) => g.make(0, x, p.y))
    const ordered = enemies.slice().sort((a, b) => a.x - b.x)
    const s = g.shoot(p, 1, 700, 18, kind)
    const hits = track(g)
    updateProjectiles(g, 1)
    assert.deepEqual(hits, ordered)
    assert.equal(s.x, 832)
    s.vx = -700
    updateProjectiles(g, 1)
    assert.equal(hits.length, 4)
    assert.ok(enemies.every((e) => e.hp === e.max - 18))
  }
})

test('an ember ball spends its three hits on the nearest valid targets in a single step', () => {
  const { g, p } = arena()
  const foes = [760, 635, 495, 310].map((x) => g.make(0, x, p.y + 37))
  const entering = g.make(0, 280, p.y)
  entering.entry = 1
  const outside = g.make(0, 250, p.y + 37.01)
  equipWeapon(g, p, 20)
  useWeapon(g, p)
  const shot = g.shots[0]
  const hits = track(g)
  updateProjectiles(g, 1)
  assert.deepEqual(hits, [foes[3], foes[2], foes[1]])
  assert.equal(entering.hp, entering.max)
  assert.equal(outside.hp, outside.max)
  assert.equal(shot.x, foes[1].x - 41)
  assert.equal(g.shots.length, 0)
})

test('fan rays sweep diagonally without clipping empty corners or stacking hits', () => {
  const { g, p } = arena()
  const far = g.make(2, 327, p.y + 58)
  const near = g.make(2, 174, p.y)
  const outside = g.make(2, 150, p.y + 63)
  equipWeapon(g, p, 21)
  useWeapon(g, p)
  const hits = track(g)
  updateProjectiles(g, 0.6)
  assert.deepEqual(hits, [near, far])
  assert.equal(outside.hp, outside.max)
  assert.equal(near.max - near.hp, 19)
  assert.equal(far.max - far.hp, 19)
})

test('one long frame and many short frames give the same diagonal reflection point and aim', () => {
  for (const frames of [1, 60]) {
    const { g, p } = arena()
    p.x = 320
    const s = incoming(g, 454)
    s.vy = -54
    g.attack(p, 0)
    for (let i = 0; i < frames && !s.owner; i++) updateProjectiles(g, 1 / frames)
    assert.equal(s.owner, p)
    near(s.x, p.x + 129)
    near(s.y, 454 - ((850 - s.x) * 54) / 800)
    near(s.vy / s.vx, (s.source.y - s.y) / (s.source.x - s.x))
    near(Math.hypot(s.vx, s.vy), 695)
    assert.equal(g.reflects, 1)
    assert.equal(g.score, 240)
    assert.equal(p.hp, p.max)
  }
})

test('co-op uses the first impact and resolves exact ties in favor of a counter', () => {
  for (const reverse of [false, true])
    for (const offset of [-1, 0, 1]) {
      const { g, p, mate } = arena(true)
      p.x = mate.x + 32 - 129 + offset
      g.attack(p, 0)
      if (reverse) g.players.reverse()
      const s = incoming(g)
      updateProjectiles(g, 1)
      assert.equal(s.owner, offset < 0 ? null : p)
      assert.equal(mate.hp, mate.max - (offset < 0 ? 11 : 0))
      near(s.x, mate.x + 32 + Math.max(0, offset))
      assert.equal(p.hp, p.max)
    }
})

test('two active bats choose the closer one, even if player one is checked first', () => {
  const { g, p, mate } = arena(true)
  p.x = 310
  g.attack(p, 0)
  g.attack(mate, 0)
  const s = incoming(g)
  updateProjectiles(g, 1)
  assert.equal(s.owner, mate)
  assert.equal(p.attack.returns, 0)
  assert.equal(mate.attack.returns, 1)
})

test('a bat cannot save a hit from behind or parry at the end of the active window', () => {
  for (const rear of [false, true]) {
    const { g, p } = arena()
    p.x = 320
    p.dir = rear ? -1 : 1
    g.attack(p, 0)
    if (!rear) p.attack.t = p.attack.duration * 0.64
    const s = incoming(g)
    updateProjectiles(g, 1)
    assert.equal(s.owner, null)
    near(s.x, p.x + 32)
    assert.equal(p.hp, p.max - 11)
  }
})

test('depth and jump height cutoffs respect the original parry and damage boxes', () => {
  for (const [height, dy, attack, result] of [
    [65, 41, true, 'counter'],
    [66, 0, true, 'miss'],
    [0, 41.01, true, 'miss'],
    [0, 28, false, 'miss'],
    [65, 27.99, false, 'hurt'],
    [66, 0, false, 'miss'],
  ]) {
    const { g, p } = arena()
    p.z = height
    if (attack) g.attack(p, 0)
    const s = incoming(g, p.y + dy)
    updateProjectiles(g, 1)
    assert.equal(s.owner ? 'counter' : p.hp < p.max ? 'hurt' : 'miss', result)
  }
})

test('expired projectiles, airborne opponents, and targets beyond a scrolled camera are excluded', () => {
  const { g, p } = arena()
  g.cam = 900
  p.x += g.cam
  const first = g.make(0, 1140, p.y)
  const high = g.make(0, 1160, p.y)
  high.z = 66
  const late = g.make(0, 1420, p.y)
  const offscreen = g.make(0, g.cam + 970, p.y)
  const s = g.shoot(p, 1, 1500, 12, 'ball')
  s.life = 0.1
  updateProjectiles(g, 1)
  assert.equal(first.max - first.hp, 12)
  assert.ok([high, late, offscreen].every((e) => e.hp === e.max))
  assert.equal(g.shots.length, 0)
  const stale = g.shoot(p, 1, 1500, 12, 'ball')
  stale.life = 0
  g.shoot(p, 1, 1500, 12, 'ball')
  updateProjectiles(g, 1)
  assert.equal(first.max - first.hp, 24)
  assert.equal(late.max - late.hp, 12)
  assert.equal(offscreen.hp, offscreen.max)
  assert.equal(high.hp, high.max)
  assert.equal(g.shots.length, 0)
})

test('a bat extending past the camera cannot return an off-screen projectile', () => {
  const { g, p } = arena()
  p.x = 920
  g.attack(p, 0)
  const s = incoming(g)
  s.x = 997
  s.vx = 200
  updateProjectiles(g, 0.1)
  assert.equal(g.reflects, 0)
  assert.equal(g.shots.length, 0)
})

test('thrown and launched enemies sweep different shapes and hit each actor only once', () => {
  for (const thrown of [true, false]) {
    const { g, p } = arena()
    const body = g.make(0, 750, p.y)
    body.z = 70
    body.flying = { p, dir: 1, thrown, hit: new Set([body]) }
    const far = g.make(2, 610, p.y)
    const close = g.make(2, 350, p.y)
    const corner = g.make(2, 151, p.y + 40)
    const held = g.make(2, 310, p.y)
    held.mode = 'grabbed'
    const high = g.make(2, 520, p.y)
    high.z = 210
    const hits = track(g)
    bodyHits(g, body, 210, p.y)
    assert.deepEqual(hits, thrown ? [corner, close, far] : [close, far])
    assert.equal(held.hp, held.max)
    assert.equal(high.hp, high.max)
    body.x = 210
    bodyHits(g, body, 750, p.y)
    assert.equal(far.max - far.hp, thrown ? 42 : 27)
    assert.equal(close.max - close.hp, thrown ? 42 : 27)
  }
})

test('a boss knockout clears stale hostile shots even when an ally remains alive', () => {
  const { g, p } = arena()
  const boss = g.make(4, 285, p.y)
  boss.hp = 1
  g.shoot(p, 1, 1000, 30, 'ball')
  const hostile = incoming(g)
  hostile.x = p.x + 60
  updateProjectiles(g, 0.2)
  assert.equal(boss.hp, 0)
  assert.equal(p.hp, p.max)
  assert.deepEqual(g.shots, [])
})

test('the live enemy step sweeps both kinds of flying body before landing', () => {
  for (const thrown of [false, true]) {
    const { g, p } = arena()
    const body = g.make(0, 220, p.y)
    const target = g.make(2, 470, p.y)
    Object.assign(body, { z: 36, vx: 32400, stun: 0.3 })
    body.flying = { p, dir: 1, thrown, hit: new Set([body]), age: 0, lane: 0 }
    g.enemy(body, 1 / 60)
    assert.ok(body.x > target.x + 90)
    assert.equal(target.max - target.hp, thrown ? 42 : 27)
  }
})

test('delayed ground marks resolve once with the same jump and lane rules', () => {
  const { g, p, mate } = arena(true)
  mate.x = p.x + 15
  mate.z = 20
  g.marks.push({ time: 0.2, x: p.x, y: p.y, r: 80, dir: -1, damage: 13 })
  updateProjectiles(g, 0.1)
  assert.equal(p.hp, p.max)
  updateProjectiles(g, 0.12)
  assert.equal(p.hp, p.max - 13)
  assert.equal(mate.hp, mate.max)
  assert.equal(g.marks.length, 0)
  assert.equal(g.fx.filter((f) => f.kind === 'pillar').length, 1)
})
