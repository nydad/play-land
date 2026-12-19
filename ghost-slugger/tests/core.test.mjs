import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { bot, simulate } from './sim.mjs'

const tick = (g, n, i = {}) => {
  for (let j = 0; j < n; j++) g.tick(1 / 60, [i])
}
const create = () => new Run({ seed: 12345 })
test('new games use seeded casts and separate runtime state', () => {
  const a = create(),
    b = create()
  assert.deepEqual(a.enemies, b.enemies)
  tick(a, 100)
  assert.notDeepEqual(a.enemies, b.enemies)
})
test('spacing affects bat contact and a swing cannot hit twice', () => {
  const g = create(),
    [p] = g.players,
    [e, f] = g.enemies
  e.x = f.x = p.x + 60
  e.y = p.y
  f.y = p.y + 67
  g.attack(p, 0)
  for (let i = 0; i < 9; i++) g.swing(p, 1 / 60)
  assert.equal(p.hits, 1)
  assert.equal(f.hp, f.max)
  assert.ok(e.hp < e.max)
})
test('a launched enemy knocks another one back', () => {
  const g = create(),
    p = g.players[0],
    [a, b] = g.enemies
  a.x = 400
  a.y = b.y = 400
  b.x = 500
  g.hit(p, a, 1, 3)
  tick(g, 12)
  assert.ok(b.hp < b.max)
})
test('reflection changes projectile ownership, direction and score', () => {
  const g = create(),
    p = g.players[0],
    e = g.enemies[0]
  e.x = p.x + 125
  e.y = p.y
  g.shoot(e, -1, 250, 9, 'orb')
  g.attack(p, 0)
  g.projectiles(1 / 60)
  assert.equal(g.shots[0].owner, p)
  assert.equal(g.reflects, 1)
  assert.ok(g.shots[0].vx > 0)
  g.projectiles(1 / 60)
  assert.ok(!e.hp)
  assert.equal(p.hp, p.max)
})
test('precision dodge, invulnerability, guard and revival', () => {
  const g = create(),
    p = g.players[0]
  g.movePlayer(p, { dodge: true }, 1 / 60)
  g.harm(p, 15, 1)
  assert.equal(p.hp, p.max)
  assert.equal(p.roll, 0)
  assert.ok(p.energy > 40)
  p.inv = 0
  p.guard = 1
  g.harm(p, 50, 1)
  assert.equal(p.guard, 0)
  assert.equal(p.hp, p.max)
  p.inv = 0
  g.perks.push(9)
  g.harm(p, 999, 1)
  assert.equal(p.hp, 72)
  p.inv = 0
  g.harm(p, 999, 1)
  assert.equal(p.hp, 0)
  tick(g, 150)
  assert.equal(g.phase, 'lost')
})
test('jump smash and dodge follow-up enter distinct attack animations', () => {
  const g = create(),
    p = g.players[0]
  g.movePlayer(p, { jump: true }, 1 / 60)
  tick(g, 7)
  g.movePlayer(p, { pressed: true }, 1 / 60)
  assert.equal(p.attack.kind, 4)
  tick(g, 42)
  assert.equal(p.z, 0)
  tick(g, 1, { dodge: true })
  tick(g, 10, { attack: true })
  assert.equal(p.attack.kind, 3)
})
test('fresh co-op partner returns in the next encounter and both share boons', () => {
  const g = new Run({ duo: true })
  g.players[1].hp = 0
  g.phase = 'pick'
  g.cards = [4, 1, 0]
  g.choose(0)
  assert.equal(g.stage, 1)
  assert.ok(g.players.every((p) => p.hp > 0 && p.max === 165))
})
test('rolls never repeat owned cards or give free rerolls', () => {
  const g = create()
  g.phase = 'pick'
  g.perks = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  g.offer()
  for (let k = 0; k < 2; k++) {
    const old = g.cards
    g.reroll()
    assert.equal(new Set(g.cards).size, 3)
    assert.ok(g.cards.every((i) => Number.isInteger(i) && !old.includes(i) && !g.has(i)))
  }
  const old = g.cards
  g.reroll()
  assert.equal(old, g.cards)
})
test('bonus pitches reward five precise swings once only', () => {
  const g = create()
  g.enter(5)
  g.beginDerby()
  for (let f = 0; f < 2000 && g.phase === 'bonus'; f++) {
    const b = g.derby
    tick(g, 1, { pressed: b.flight && b.ball.x < 315 })
  }
  assert.equal(g.phase, 'pick')
  assert.equal(g.derby.hits, 5)
  assert.equal(g.rerolls, 3)
  assert.equal(g.players[0].energy, 100)
  g.finishDerby()
  assert.equal(g.rerolls, 3)
})
test('solo and co-op clear all nine areas using only movement and combat commands', () => {
  for (const duo of [false, true]) {
    const { g, trace } = simulate({ level: 1, skill: 2, seed: 1, duo })
    assert.equal(g.phase, 'won')
    assert.equal(g.cleared, 9)
    assert.equal(trace.length, 9)
    assert.equal(g.perks.length, 8)
    assert.equal(g.derbyHits, 10)
    assert.ok(g.score > 0 && g.kills >= 60 && g.best > 5 && g.players.some((p) => p.hp > 0))
  }
})
test('the standalone browser combat bot follows the guide and gives the transition control', () => {
  const g = create(),
    p = g.players[0]
  const embedded = Function('return (' + bot.toString() + ')')()
  assert.deepEqual(embedded(g, p, 2), bot(g, p, 2))
  g.enemies = []
  tick(g, 1)
  for (let f = 0; f < 240 && g.go; f++) {
    const controls = embedded(g, p, 2)
    assert.deepEqual(controls, g.transit ? {} : g.nav)
    tick(g, 1, controls)
  }
  assert.equal(g.wave, 2)
  assert.ok(g.interior)
})
test('no stalled stages or non-finite values across loadouts and difficulties', () => {
  for (let kit = 0; kit < 4; kit++)
    for (let level = 0; level < 3; level++) {
      const { g, frames } = simulate({ kit, level, skill: 2, seed: 247 + kit * 5 + level, duo: kit === 2 })
      assert.ok(['won', 'lost'].includes(g.phase) && frames < 36000)
      for (const a of [...g.players, ...g.enemies])
        for (const k of ['x', 'y', 'hp', 'z']) assert.ok(Number.isFinite(a[k]))
    }
})
