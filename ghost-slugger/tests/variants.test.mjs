import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Run } from '../src/game.js'
import { STRIDE } from '../src/scroll.js'
import { foes } from '../src/content.js'
import { localCast, variantNames } from '../src/variants.js'

const dt = 1 / 60
const districts = [3, 4, 6, 7]
function duel(id) {
  const g = new Run({ seed: 12 })
  g.enter(districts[id])
  const e = g.enemies.find((e) => e.variant === id)
  const p = g.players[0]
  g.enemies = [e]
  g.elapsed = 3
  Object.assign(e, { x: 445, y: 420, dir: -1, cd: 0 })
  Object.assign(p, { x: 255, y: 420 })
  return { g, e, p }
}

test('ordinary and dangerous streets get one or two local roles without changing base rewards', () => {
  assert.equal(new Set(variantNames).size, 4)
  for (const [id, stage] of districts.entries())
    for (const risk of [false, true])
      for (const duo of [false, true])
        for (let seed = 1; seed <= 16; seed++) {
          const g = new Run({ seed, duo })
          g.enter(stage, risk)
          for (let wave = 1; wave <= 3; wave++) {
            if (wave > 1) {
              g.cam += STRIDE
              g.enemies = []
              g.spawn()
            }
            const locals = g.enemies.filter((e) => e.variant != null)
            assert.ok(locals.length >= 1 && locals.length <= 2)
            assert.equal(g.enemies.length, g.packSize)
            for (const e of locals) {
              assert.equal(e.variant, id)
              assert.ok(e.type === id || (id === 1 && e.type === 0))
              assert.equal(e.boss, false)
              const [, hp, , , , , , points] = foes[e.type]
              assert.equal(e.points, points)
              assert.equal(e.hp, Math.round(hp * (1 + stage * 0.095) * (e.elite ? 1.5 : 1) * (duo ? 1.4 : 1)))
            }
          }
        }
})

test('role assignment preserves seed, original line-up, movement stats and enemy identity', () => {
  const g = new Run({ seed: 78 })
  for (const stage of [0, 1, 2, 5, 8]) {
    g.enter(stage)
    assert.ok(g.enemies.every((e) => e.variant == null))
  }
  for (const stage of districts) {
    const group = [0, 1, 2, 3].map((type) => g.make(type, 305, 410))
    const before = structuredClone(group)
    const state = g.state
    localCast(stage, group)
    assert.deepEqual(
      group.map(({ variant, ...e }) => e),
      before
    )
    assert.equal(g.state, state)
  }
})

test('a station crow gets a single interruptible burst before a fully warned punch', () => {
  const { g, e, p } = duel(0)
  const start = e.x
  g.enemy(e, dt)
  assert.ok(start - e.x > 2 * e.speed * dt)
  assert.equal(e.mode, 'seek')
  p.y = 475
  g.enemy(e, dt)
  assert.equal(e.burst, 0)
  p.y = e.y
  const reposition = e.x
  g.enemy(e, dt)
  assert.ok(Math.abs(reposition - e.x - e.speed * dt) < 0.001)
  p.x = e.x - 76
  g.enemy(e, dt)
  assert.equal(e.kind, 'punch')
  assert.equal(e.mode, 'wind')
  assert.equal(e.wind, 0.4)
  assert.equal(p.hp, p.max)
  g.hit(p, e, 2, 2)
  assert.equal(e.mode, 'seek')
  assert.ok(e.stun)
})

test('flower assassins fire exactly two reflectable shots along the announced line', () => {
  const { g, e, p } = duel(1)
  g.enemy(e, dt)
  assert.equal(e.kind, 'fan')
  assert.equal(g.shots.length, 0)
  p.y += 61
  while (e.mode === 'wind') g.enemy(e, dt)
  assert.deepEqual(
    g.shots.map((s) => s.vy),
    [-17, 17]
  )
  assert.ok(g.shots.every((s) => s.kind === 'fan' && s.source === e && !s.owner))
  p.y = e.y
  p.x = e.x - 140
  g.attack(p, 0)
  g.projectiles(dt)
  assert.equal(g.reflects, 2)
  assert.ok(g.shots.every((s) => s.owner === p))
  assert.deepEqual(
    g.shots.map((s) => s.damage),
    [74, 74 * 0.55]
  )
})

test('the guardian must close in before a wide smash that can be jumped or interrupted', () => {
  for (const counter of ['jump', 'launch', 'none']) {
    const { g, e, p } = duel(2)
    p.x = e.x - 97
    g.enemy(e, dt)
    assert.equal(e.mode, 'seek')
    p.x = e.x - 79
    g.enemy(e, dt)
    assert.equal(e.mode, 'wind')
    assert.equal(e.kind, 'smash')
    assert.ok(e.wind > e.prep && e.range > e.reach)
    p.x = e.x - 123
    p.y = e.y + 54
    if (counter === 'jump') p.z = 24
    if (counter === 'launch') g.hit(p, e, 2, 2)
    while (e.mode === 'wind') g.enemy(e, dt)
    assert.equal(p.hp, counter === 'none' ? p.max - e.power : p.max)
  }
})

test('the wolf locks its narrow lane, cannot hit twice and exposes its back after the rush', () => {
  for (const dir of [-1, 1])
    for (const dodge of ['sidestep', 'outdistance', 'none']) {
      const { g, e, p } = duel(3)
      p.x = e.x + 200 * dir
      g.enemy(e, dt)
      assert.equal(e.kind, 'rush')
      assert.equal(e.dir, dir)
      assert.ok(e.wind > e.prep && e.depth < 32)
      if (dodge === 'sidestep') p.y = e.y + e.depth + 1
      if (dodge === 'outdistance') p.x = e.x + dir * (e.range + 9)
      const start = e.x
      let hits = 0
      g.harm = () => hits++
      for (let i = 0; i < 90 && e.mode !== 'recover'; i++) g.enemy(e, dt)
      assert.equal(hits, dodge === 'none' ? 1 : 0)
      assert.equal(e.x, start + dir * 251)
      assert.equal(e.mode, 'recover')
      assert.ok(e.clock > 0.65)
    }
})

test('only the final boss upgrades its existing rush ally on enrage', () => {
  for (const stage of [2, 5, 8]) {
    const g = new Run({ seed: 32 })
    g.enter(stage)
    const boss = g.enemies[0]
    boss.hp = Math.floor(boss.max * 0.45)
    g.enemy(boss, dt)
    assert.equal(boss.variant, undefined)
    assert.deepEqual(
      g.enemies.slice(1).map((e) => e.type),
      stage === 8 ? [1, 3] : [stage === 2 ? 0 : 3]
    )
    assert.deepEqual(
      g.enemies.filter((e) => e.variant != null).map((e) => e.variant),
      stage === 8 ? [3] : []
    )
    g.enemy(boss, 0.5)
    assert.equal(g.enemies.length, stage === 8 ? 3 : 2)
  }
})

test('a winding guardian can brace once against a standing finisher but takes the damage', () => {
  const { g, e, p } = duel(2)
  g.warn(e, p, 'smash')
  p.attack = { kind: 2 }
  const hp = e.hp
  g.hit(p, e, 5, 3)
  assert.ok(e.braced && e.hp < hp)
  assert.equal(e.mode, 'wind')
  assert.ok(!e.flying)
  g.hit(p, e, 5, 3)
  assert.equal(e.mode, 'seek')
  assert.ok(e.flying)
})
test('leaping and sliding hits interrupt even an unspent bronze guard', () => {
  for (const kind of [3, 4]) {
    const { g, e, p } = duel(2)
    g.warn(e, p, 'smash')
    p.attack = { kind }
    g.hit(p, e, 20, 2)
    assert.ok(!e.braced)
    assert.equal(e.mode, 'seek')
    assert.ok(e.stun > 0)
  }
})
