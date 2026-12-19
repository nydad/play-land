import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, WIDTH, W } from '../src/game.js'

const dt = 1 / 60
const setup = (stage = 0, duo = false) => {
  const g = new Run({ seed: 9, duo })
  if (stage) g.enter(stage)
  return { g, p: g.players[0], e: g.enemies[0] }
}

test('rush contact respects the telegraph in both directions, including its rear edge', () => {
  for (const dir of [-1, 1])
    for (const x of [-22, 10, 440, 460]) {
      const { g, p, e } = setup(8)
      e.x = 480
      e.y = p.y
      e.dir = dir
      p.x = e.x + dir * x
      g.warn(e, p, 'rush')
      g.strike(e)
      while (e.mode === 'charge') g.enemy(e, dt)
      assert.equal(e.x, 480 + dir * 396)
      const warned = x >= -20 && x < e.range + 8
      assert.equal(p.hp, p.max - (warned ? e.power : 0))
    }
})
test('interrupted casts cancel only their own uncommitted ground marks', () => {
  const { g, p, e } = setup(5)
  g.warn(e, p, 'rain')
  g.strike(e)
  const old = g.marks.slice()
  g.warn(e, p, 'warp')
  assert.equal(g.marks.length, old.length + 1)
  g.hit(p, e, e.max * 0.4)
  assert.ok(e.stun > 0)
  assert.deepEqual(g.marks, old)
})
test('hit stop preserves a tapped dodge direction until stun ends', () => {
  const { g, p } = setup()
  g.harm(p, 10, 1)
  g.tick(dt, [{ dodge: true, x: -1 }])
  assert.equal(p.slide, 0)
  for (let i = 0; i < 30 && !p.slide; i++) g.tick(dt)
  assert.ok(p.slide > 0)
  assert.equal(p.dx, -1)
  assert.equal(p.stun, 0)
  assert.equal(p.dodgeBuffer, 0)
})
test('jump can be buffered near the end of a swing without cancelling it', () => {
  const { g, p } = setup()
  g.attack(p, 1)
  p.attack.t = p.attack.duration - 0.04
  g.tick(dt, [{ jump: true }])
  assert.equal(p.z, 0)
  for (let i = 0; i < 4; i++) g.tick(dt)
  assert.ok(p.z > 0)
})
test('a player knocked out in the air lands, and the next stage discards stale inputs', () => {
  const { g, p } = setup(0, true)
  p.vz = 75
  p.z = 34
  g.harm(p, 999, 1)
  assert.deepEqual([p.hp, p.z, p.vz], [0, 0, 0])
  p.queued = { jump: true }
  g.enter(1)
  g.tick(dt)
  assert.equal(p.z, 0)
})
test('an airborne foe cannot start a new attack until it lands', () => {
  const { g, p, e } = setup()
  g.elapsed = 3
  e.x = p.x + 50
  e.y = p.y
  e.cd = 0
  e.z = 22
  e.vz = -30
  g.enemy(e, dt)
  assert.equal(e.mode, 'seek')
})
test('a full fan can be returned, with reduced damage after the first return per swing', () => {
  const { g, p, e } = setup(5)
  e.x = p.x + 140
  e.y = p.y
  for (const dy of [-40, 0, 40]) g.shoot(e, -1, 290, 10, 'fan', dy)
  g.attack(p, 0)
  g.projectiles(dt)
  assert.equal(g.reflects, 3)
  assert.deepEqual(
    g.shots.map((s) => s.damage),
    [74, 74 * 0.55, 74 * 0.55]
  )
  assert.ok(g.shots.every((s) => s.owner === p))
  g.attack(p, 1)
  g.shoot(e, -1, 290, 10, 'fan')
  g.projectiles(dt)
  assert.equal(g.shots.at(-1).damage, 74)
})
test('reflected shots aim from the ball position when the caster is in a different lane', () => {
  const { g, p, e } = setup(5)
  e.x = p.x + 145
  e.y = p.y + 70
  g.shoot(e, -1, 235, 10, 'orb')
  const ball = g.shots[0]
  ball.x = p.x + 117
  ball.y = p.y - 12
  g.attack(p, 0)
  g.projectiles(dt)
  for (let i = 0; i < 10; i++) g.projectiles(dt)
  assert.ok(e.hp < e.max)
})
test('fresh reinforcements cannot spawn inside a hero pinned to a world boundary', () => {
  const { g, p } = setup(0, true)
  g.players[1].hp = 0
  p.x = WIDTH - 38
  g.cam = WIDTH - W
  g.enemies = []
  g.spawn()
  assert.ok(g.enemies.every((e) => Math.abs(e.x - p.x) >= 120))
})
test('normal front swings do not destroy crates behind the player', () => {
  const { g, p } = setup()
  const crate = { x: p.x - 80, y: p.y, hp: 1 }
  g.boxes = [crate]
  g.attack(p, 0)
  for (let i = 0; i < 7; i++) g.swing(p, dt)
  assert.equal(crate.hp, 1)
})
