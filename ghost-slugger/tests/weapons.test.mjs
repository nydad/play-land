import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import { equipWeapon, useWeapon, weapons } from '../src/weapons.js'

const dt = 1 / 60
function arena(options) {
  const g = new Run({ seed: 14, ...options })
  const [p, other] = g.players
  g.rand = () => 0.9
  g.enemies = []
  p.x = 252
  p.y = 421
  return { g, p, other }
}
function swing(g, p, kind = 0) {
  g.attack(p, kind)
  for (let f = 0; f < 40 && p.attack; f++) g.swing(p, dt)
  assert.equal(p.attack, null)
}
function moveShots(g, frames) {
  for (let f = 0; f < frames; f++) g.projectiles(dt)
}

test('the three street crates keep their supplies and the first two add distinct weapons', () => {
  const variants = new Set()
  for (const seed of [1, 2]) {
    const { g, p } = arena({ seed })
    const state = g.state
    for (const b of g.boxes) {
      g.cam = b.x - 450
      p.x = b.x - 70
      p.y = b.y
      swing(g, p)
      assert.equal(b.hp, 0)
    }
    const gear = g.loot.filter((i) => weapons[i.id])
    assert.deepEqual(
      g.loot.filter((i) => i.id < 20).map((i) => i.id),
      [12, 13, 13]
    )
    assert.equal(gear.length, 2)
    assert.equal(gear[0].id, 20)
    variants.add(gear[1].id)
    assert.equal(g.state, state)
  }
  assert.deepEqual([...variants].sort(), [21, 22])
})
test('a player may pick up while attacking, but a teammate can claim a drop first', () => {
  const { g, p, other } = arena({ duo: true })
  p.y = other.y
  other.x = p.x + 99
  g.attack(p, 0)
  g.attack(other, 0)
  g.drop(other.x, other.y, 20)
  g.movePlayer(p, {}, dt)
  g.movePlayer(other, {}, dt)
  assert.equal(p.weapon, null)
  assert.deepEqual(other.weapon, weapons[20])
  assert.notEqual(other.weapon, weapons[20])
  assert.equal(g.loot[0].life, 0)
  p.x = other.x
  g.movePlayer(p, {}, dt)
  assert.equal(p.weapon, null)
})
test('hit stop, taking damage, stage changes and cancellations never spend a second charge', () => {
  const { g, p } = arena()
  equipWeapon(g, p, 20)
  g.attack(p, 0)
  g.swing(p, dt)
  g.harm(p, 5, -1)
  assert.equal(p.attack, null)
  assert.equal(p.weapon.charges, 8)
  g.enter(2)
  for (let i = 0; i < 5; i++) swing(g, p, i)
  assert.equal(p.weapon.charges, 3)
  assert.equal(g.shots.filter((s) => s.kind === 'emberBall').length, 5)
  g.enter(3)
  assert.equal(p.weapon.charges, 3)
  for (let i = 0; i < 4; i++) swing(g, p)
  assert.equal(p.weapon, null)
  assert.equal(g.shots.filter((s) => s.kind === 'emberBall').length, 3)
  assert.equal(weapons[20].charges, 8)
})
test('an ember ball pierces three enemies in its lane without hitting the same one twice', () => {
  const { g, p } = arena()
  const foes = [115, 201, 290, 411].map((dx) => g.make(2, p.x + dx, p.y))
  const outside = g.make(2, p.x + 150, p.y - 55)
  equipWeapon(g, p, 20)
  useWeapon(g, p)
  moveShots(g, 50)
  assert.deepEqual(
    foes.map((e) => e.max - e.hp),
    [24, 24, 24, 0]
  )
  assert.equal(outside.hp, outside.max)
  assert.equal(g.shots.length, 0)
})
test('the fan reaches the upper and lower lanes, with a shared hit list for all three rays', () => {
  const { g, p } = arena()
  const foes = [-54, 0, 54].map((dy) => g.make(2, p.x + 231, p.y + dy))
  equipWeapon(g, p, 21)
  useWeapon(g, p)
  assert.equal(g.shots.length, 3)
  assert.ok(g.shots.every((s) => s.kind === 'spiritFan' && s.hit === g.shots[0].hit))
  moveShots(g, 32)
  assert.deepEqual(
    foes.map((e) => e.max - e.hp),
    [19, 19, 19]
  )
  assert.equal(p.weapon.charges, 5)
})
test('the bell knocks enemies away on either side and clears only nearby hostile shots', () => {
  const { g, p } = arena()
  const left = g.make(2, p.x - 160, p.y)
  const right = g.make(2, p.x + 132, p.y)
  const distant = g.make(2, p.x + 300, p.y)
  const friendly = g.shoot(p, 1, 630, 11, 'knife')
  g.shoot(left, 1, 300, 12, 'orb')
  const outside = g.shoot(distant, -1, 300, 12, 'orb')
  equipWeapon(g, p, 22)
  useWeapon(g, p)
  assert.deepEqual(g.shots, [friendly, outside])
  assert.ok(left.vx < 0 && right.vx > 0)
  assert.equal(left.max - left.hp, 30)
  assert.equal(right.max - right.hp, 30)
  assert.equal(distant.max, distant.hp)
  assert.equal(p.weapon.charges, 4)
  assert.ok(g.fx.some((f) => f.kind === 'bellWave' && f.r === 196))
})
test('weapons cannot stack three fan hits onto a boss and inflict reduced boss damage', () => {
  for (const [id, damage] of [
    [20, 14],
    [21, 11],
    [22, 18],
  ]) {
    const { g, p } = arena()
    const boss = g.make(4, p.x + 86, p.y)
    equipWeapon(g, p, id)
    useWeapon(g, p)
    moveShots(g, 30)
    assert.equal(boss.max - boss.hp, damage)
    assert.equal(g.combo, 1)
  }
})
test('special projectiles respect the existing flight of a thrown enemy', () => {
  const { g, p } = arena()
  const e = g.make(2, p.x + 110, p.y)
  e.flying = { p, dir: 1, thrown: true, hit: new Set([e]) }
  e.vx = 817
  equipWeapon(g, p, 20)
  useWeapon(g, p)
  moveShots(g, 12)
  assert.equal(e.max - e.hp, 24)
  assert.equal(e.vx, 817)
  assert.equal(e.flying.thrown, true)
})
