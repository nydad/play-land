import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'

const dt = 1 / 60
function arena(stage, duo = false, level = 1) {
  const g = new Run({ seed: 12, duo, level })
  g.enter(stage)
  g.rand = () => 0.9
  const [e] = g.enemies
  const [p, mate] = g.players
  Object.assign(e, { x: 480, y: 420, dir: -1 })
  Object.assign(p, { x: 390, y: e.y, dir: 1 })
  if (mate) Object.assign(mate, { x: 230, y: e.y, dir: 1 })
  return { g, e, p, mate }
}

// Inspect the base amount separately from armour, perks and critical hits.
function baseHits(g) {
  const hits = []
  const apply = g.hit.bind(g)
  g.hit = (p, e, damage, ...args) => {
    hits.push({ player: p.id, damage })
    return apply(p, e, damage, ...args)
  }
  return hits
}
function cast(g, e, p, kind) {
  g.warn(e, p, kind)
  g.strike(e)
}

test('Du-eok can be countered at exactly 0.35s, later in the windup, or during the rush itself', () => {
  for (const dir of [-1, 1])
    for (const remaining of [0.35, 0.01, 'charge']) {
      const { g, e, p } = arena(2)
      e.dir = dir
      p.x = e.x + dir * 90
      p.dir = -dir
      g.warn(e, p, 'rush')
      if (remaining === 'charge') g.strike(e)
      else e.clock = remaining
      const hits = baseHits(g)
      g.movePlayer(p, { grab: true, x: p.dir }, dt)
      assert.deepEqual(hits, [{ player: p.id, damage: 78 }])
      assert.equal(e.max - e.hp, 78)
      assert.equal(e.mode, 'seek')
      assert.ok(e.stun >= 0.65)
      assert.ok(p.grabCD > 0)
      assert.equal(p.hp, p.max)
      assert.ok(!e.flying)
    }
})

test('an early grab, a different attack or another boss gives only the normal bash', () => {
  for (const [stage, kind, remaining] of [
    [2, 'rush', 0.35001],
    [2, 'smash', 0.12],
    [5, 'fan', 0.11],
    [8, 'rush', 0.16],
    [8, 'rush', 'charge'],
  ]) {
    const { g, e, p } = arena(stage)
    g.warn(e, p, kind)
    if (remaining === 'charge') g.strike(e)
    else e.clock = remaining
    const hits = baseHits(g)
    g.movePlayer(p, { grab: true }, dt)
    assert.deepEqual(hits, [{ player: p.id, damage: 46 }])
    assert.equal(e.mode, remaining === 'charge' ? 'charge' : 'wind')
    assert.equal(e.stun, 0)
  }
})

test('a grab in another lane cannot stop Du-eok, and an interrupted rush cannot be countered twice', () => {
  const { g, e, p, mate } = arena(2, true)
  const hits = baseHits(g)
  cast(g, e, p, 'rush')
  mate.x = p.x
  mate.y = e.y + 52
  g.movePlayer(mate, { grab: true }, dt)
  assert.equal(e.mode, 'charge')
  assert.equal(hits.length, 0)
  g.movePlayer(p, { grab: true }, dt)
  assert.equal(e.mode, 'seek')
  mate.y = e.y
  g.movePlayer(mate, {}, dt)
  assert.equal(hits.filter((hit) => hit.damage === 78).length, 1)
  assert.equal(e.mode, 'seek')
  assert.ok(e.stun >= 0.65)
})

test('the first successful reflection of each Wolha volley restores six health, including enraged volleys', () => {
  const { g, e, p } = arena(5)
  p.x = e.x - 142
  p.hp -= 32
  for (const enraged of [false, true]) {
    e.enraged = enraged
    g.shots = []
    const before = p.hp
    cast(g, e, p, 'fan')
    const count = enraged ? 5 : 3
    assert.equal(g.shots.length, count)
    assert.equal(p.hp, before)
    g.attack(p, 0)
    g.projectiles(dt)
    assert.ok(g.shots.every((s) => s.owner === p && s.kind === 'return'))
    assert.equal(p.hp, before + 6)
    assert.deepEqual(
      g.shots.map((s) => s.damage),
      [74, ...Array(count - 1).fill(74 * 0.55)]
    )
  }
  assert.equal(g.reflects, 8)
})

test('a volley belongs to the first co-op player to connect, even across different frames and swings', () => {
  for (const firstId of [0, 1]) {
    const { g, e, p, mate } = arena(5, true)
    p.y = 371
    mate.y = 475
    p.x = mate.x = e.x - 142
    p.hp -= 20
    mate.hp -= 20
    cast(g, e, p, 'fan')
    const [a, b, c] = g.shots
    const first = g.players[firstId],
      second = g.players[1 - firstId]
    // The last ball emitted reaches a bat first. The other two are returned later.
    c.y = first.y
    g.shots = [c]
    g.attack(first, 1)
    g.projectiles(dt)
    assert.equal(c.owner, first)
    assert.equal(first.max - first.hp, 14)
    a.y = b.y = second.y
    g.shots = [a, b]
    g.attack(second, 0)
    g.projectiles(dt)
    assert.ok(a.owner === second && b.owner === second)
    assert.equal(g.reflects, 3)
    assert.equal(second.max - second.hp, 20)
    assert.equal(first.max - first.hp, 14)
  }
})

test('healing is per cast even when two volleys reach a single bat at the same time', () => {
  const { g, e, p } = arena(5)
  p.x = e.x - 142
  p.hp -= 30
  cast(g, e, p, 'fan')
  cast(g, e, p, 'fan')
  g.attack(p, 1)
  g.projectiles(dt)
  assert.equal(g.reflects, 6)
  assert.equal(p.max - p.hp, 18)
})

test('Wolha healing caps at maximum health and an unreturned shot never heals', () => {
  for (const reflect of [false, true]) {
    const { g, e, p } = arena(5)
    p.hp -= 2
    cast(g, e, p, 'fan')
    if (reflect) g.attack(p, 0)
    g.projectiles(0.24)
    assert.equal(g.reflects, reflect ? 3 : 0)
    assert.equal(p.hp, reflect ? p.max : p.max - 2 - e.power)
  }
})

test('the elixir uses the selected healing coefficient once and requires a real fan cast', () => {
  for (const level of [0, 1, 2]) {
    const { g, e, p } = arena(5, false, level)
    p.hp -= 20
    g.attack(p, 0)
    g.shoot(e, -1, 290, 16, 'fan')
    g.projectiles(dt)
    assert.equal(g.reflects, 1)
    assert.equal(p.max - p.hp, 20)
    g.shots = []
    cast(g, e, p, 'fan')
    g.projectiles(dt)
    assert.equal(g.reflects, 4)
    assert.equal(p.max - p.hp, level === 0 ? 12 : 14)
  }
})

test('reflections of an ordinary fan, the tiger fan and Wolha non-fan orbs never restore health', () => {
  for (const source of ['assassin', 'tiger', 'orb']) {
    const { g, e, p } = arena(source === 'tiger' ? 8 : 5)
    const caster = source === 'assassin' ? g.make(1, e.x, e.y) : e
    if (source === 'assassin') caster.variant = 1
    p.hp -= 21
    cast(g, caster, p, source === 'orb' ? 'orb' : 'fan')
    const count = g.shots.length
    assert.ok(count > 0)
    g.attack(p, 0)
    g.projectiles(dt)
    assert.equal(g.reflects, count)
    assert.equal(p.max - p.hp, 21)
  }
})

test('an actual dodge input on tiger contact stops the charge in either direction and awards one parry', () => {
  for (const dir of [-1, 1]) {
    const { g, e, p } = arena(8)
    e.dir = dir
    p.x = e.x + dir * 74
    const energy = p.energy
    cast(g, e, p, 'rush')
    g.tick(dt, [{ dodge: true, x: -dir }])
    assert.equal(e.mode, 'seek')
    assert.ok(e.stun >= 0.6)
    assert.equal(p.hp, p.max)
    assert.ok(p.parry > 0)
    assert.equal(p.roll, 0)
    assert.equal(p.energy, energy + 17)
  }
})

test('perfect tiger counters need actual contact, an unused parry and more than 0.085s of slide', () => {
  for (const [stage, slide, parry, dy, counter] of [
    [8, 0.085001, 0, 0, true],
    [8, 0.085, 0, 0, false],
    [8, 0.09, 0.03, 0, false],
    [8, 0.12, 0, 50, false],
    [8, 0, 0, 0, false],
    [2, 0.12, 0, 0, false],
  ]) {
    const { g, e, p } = arena(stage)
    Object.assign(p, { x: e.x - 71, y: e.y + dy, slide, parry, inv: 0.25 })
    cast(g, e, p, 'rush')
    g.enemy(e, dt)
    assert.equal(e.mode, counter ? 'seek' : 'charge')
    assert.ok(counter ? e.stun >= 0.6 : e.stun === 0)
    assert.equal(p.hp, p.max)
  }
})

test('a perfect dodge on the final rush frame cannot be overwritten by ordinary recovery', () => {
  const { g, e, p } = arena(8)
  e.x = 705
  // A 396 px rush and the 63 px contact radius reach this position only
  // on the very last frame at 60 Hz. No actor is teleported during the rush.
  p.x = e.x - 453
  cast(g, e, p, 'rush')
  while (e.clock > dt) g.enemy(e, dt)
  assert.equal(e.mode, 'charge')
  assert.equal(e.struck.size, 0)
  Object.assign(p, { slide: 0.12, inv: 0.3 })
  g.enemy(e, dt)
  assert.equal(e.mode, 'seek')
  assert.ok(e.stun >= 0.6)
  assert.equal(p.hp, p.max)
})

test('standing in the tiger rush takes ordinary damage and cannot trigger a stun', () => {
  const { g, e, p } = arena(8)
  p.x = e.x - 71
  cast(g, e, p, 'rush')
  g.enemy(e, dt)
  assert.equal(p.max - p.hp, e.power)
  assert.equal(p.parry, 0)
  assert.equal(e.stun, 0)
  assert.equal(e.mode, 'charge')
})

test('a co-op tiger counter protects the teammate further down the rush lane', () => {
  for (const firstId of [0, 1]) {
    const { g, e } = arena(8, true)
    const first = g.players[firstId],
      second = g.players[1 - firstId]
    Object.assign(first, { x: e.x - 72, slide: 0.13, inv: 0.25 })
    second.x = e.x - 172
    cast(g, e, first, 'rush')
    g.enemy(e, dt)
    assert.equal(e.mode, 'seek')
    for (let i = 0; i < 20; i++) g.enemy(e, dt)
    assert.equal(first.hp, first.max)
    assert.equal(second.hp, second.max)
    assert.equal(second.parry, 0)
  }
})

// Slide vertically so the intended X ordering is unchanged before the enemy step.
function simultaneousContact(dir, dodger, dodgeDistance, otherDistance) {
  const { g, e } = arena(8, true)
  const defender = g.players[dodger]
  const other = g.players[1 - dodger]
  e.dir = dir
  defender.x = e.x + dir * dodgeDistance
  other.x = e.x + dir * otherDistance
  const inputs = [{}, {}]
  inputs[dodger] = { dodge: true, y: 1 }
  cast(g, e, defender, 'rush')
  g.tick(dt, inputs)
  assert.ok(defender.parry > 0 && defender.hp === defender.max)
  assert.equal(e.mode, 'seek')
  assert.ok(e.stun >= 0.6)
  return { loss: other.max - other.hp, power: e.power }
}

test('equal-position tiger contacts prefer a perfect dodge regardless of slot or rush direction', () => {
  for (const dir of [-1, 1])
    for (const dodger of [0, 1]) {
      const { loss } = simultaneousContact(dir, dodger, 70, 70)
      assert.equal(loss, 0)
    }
})

test('tiger contacts in a single frame follow distance, protecting only allies behind the counter', () => {
  for (const dir of [-1, 1])
    for (const dodger of [0, 1]) {
      const first = simultaneousContact(dir, dodger, 66, 76)
      assert.equal(first.loss, 0)
      const last = simultaneousContact(dir, dodger, 76, 66)
      assert.equal(last.loss, last.power)
    }
})
