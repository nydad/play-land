import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/game.js'
import {
  active,
  attackPose,
  frameOf,
  strikeSpec,
  inReach,
  facing,
  feedback,
  contactPoint,
} from '../src/strikes.js'

// Independent expectations in 60 Hz frames. Duration, first/last active
// frame, lunge, forward/rear/depth, damage, hit-stop and the three poses.
const moves = [
  [15, 4, 9, 10, 113, 18, 45, 18, 2, [4, 6, 7]],
  [17, 4, 10, 14, 123, 22, 45, 21, 3, [5, 6, 4]],
  [26, 6, 15, 23, 147, 36, 45, 39, 5, [8, 6, 7]],
  [22, 5, 12, 15, 130, 21, 45, 30, 4, [8, 9, 7]],
  [19, 4, 11, 5, 112, 112, 57, 33, 5, [10, 11, 8]],
]
const dt = 1 / 60
const tick = (g, input = {}) => g.tick(dt, [input])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.00001, a + ' vs ' + b)
function arena(dir = 1) {
  const g = new Run({ seed: 72 })
  g.rand = () => 0.95
  const p = g.players[0]
  Object.assign(p, { x: 480, y: 420, dir })
  g.enemies = []
  g.boxes = []
  g.incident = null
  return { g, p }
}

test('a normal or accelerated swing opens on its contact pose, lunges exactly once and ends on time', () => {
  for (const speed of [1, 1.2])
    for (const [kind, [duration, first, last, lunge, , , , , , poses]] of moves.entries())
      for (const dir of [-1, 1]) {
        const { g, p } = arena(dir)
        if (speed > 1) g.perks.push(13)
        g.attack(p, kind)
        const a = p.attack
        const start = p.x
        assert.equal(attackPose(a), poses[0])
        assert.equal(active(a), false)
        const length = Math.ceil(duration / speed)
        for (let i = 1; i <= length; i++) {
          g.swing(p, dt)
          const frame = i * speed
          const live = frame >= first && frame < last + 1
          near(frameOf(a), frame)
          assert.equal(active(a), live)
          assert.equal(attackPose(a), poses[frame < first ? 0 : live ? 1 : 2])
          assert.equal(p.x, start + (frame >= first ? dir * lunge : 0))
          assert.equal(p.attack === null, i === length)
        }
        assert.equal(g.fx.filter((f) => f.kind === 'swing').length, 1)
      }
})

test('targets and crates arriving on the last active frame connect, one frame later they miss', () => {
  for (const [kind, [, first, last, , , , , damage]] of moves.entries())
    for (const arrival of [first - 1, first, last, last + 1]) {
      const { g, p } = arena()
      const target = g.make(2, p.x + 200, p.y)
      const box = { x: target.x, y: target.y, street: 2, hp: 1 }
      g.boxes = [box]
      g.attack(p, kind)
      for (let f = 1; p.attack; f++) {
        target.x = box.x = p.x + (f === arrival ? 75 : 280)
        g.swing(p, dt)
      }
      const hit = arrival >= first && arrival <= last
      assert.equal(target.max - target.hp, hit ? damage : 0)
      assert.equal(box.hp, hit ? 0 : 1)
      assert.equal(p.hits, Number(hit))
    }
})

test('real strikes include the exact forward, rear and lane corners, but no space beyond them', () => {
  for (const [kind, [, first, , lunge, reach, rear, depth, damage]] of moves.entries())
    for (const dir of [-1, 1]) {
      const { g, p } = arena(dir)
      const x = p.x + dir * lunge
      const at = (dx, dy) => g.make(2, x + dir * dx, p.y + dy)
      const inside = [at(reach, depth), at(-rear, -depth)]
      const outside = [at(reach + 0.01, 0), at(-rear - 0.01, 0), at(15, depth + 0.01), at(15, -depth - 0.01)]
      g.attack(p, kind)
      for (let f = 1; f < first; f++) g.swing(p, dt)
      assert.equal(p.hits, 0)
      g.swing(p, dt)
      assert.ok(inside.every((e) => e.max - e.hp === damage))
      assert.ok(outside.every((e) => e.hp === e.max))
      while (p.attack) g.swing(p, dt)
      assert.equal(p.hits, 2)
    }
})

test('the uppercut reaches airborne foes, ground slams stay low and bosses have a larger silhouette', () => {
  const { g, p } = arena()
  for (const [kind, height] of [76, 76, 76, 105, 32].entries()) {
    const spec = strikeSpec(g, kind)
    const target = { x: p.x + spec.reach, y: p.y + spec.depth, z: height }
    assert.ok(inReach(spec, p, target))
    assert.ok(!inReach(spec, p, { ...target, z: height + 0.01 }))
    const boss = { ...target, x: target.x + 20, y: target.y + 10, boss: true }
    assert.ok(inReach(spec, p, boss))
    assert.ok(!inReach(spec, p, { ...boss, x: boss.x + 0.01 }))
    assert.ok(!inReach(spec, p, { ...boss, y: boss.y + 0.01 }))
    assert.ok(!inReach(spec, p, { ...boss, boss: false }))
  }
})

test('at either edge of a scrolled street a lunge stops at the wall and cannot hit off screen', () => {
  for (const dir of [-1, 1])
    for (const cam of [0, 900, 1800]) {
      const { g, p } = arena(dir)
      g.cam = cam
      p.minX = cam + 38
      p.maxX = cam + 922
      const edge = dir > 0 ? p.maxX : p.minX
      p.x = edge - dir * 3
      const near = g.make(2, edge + dir * 34, p.y)
      const far = g.make(2, edge + dir * 39, p.y)
      far.entry = -dir
      g.attack(p, 2)
      for (let i = 0; i < 6; i++) g.swing(p, dt)
      assert.equal(p.x, edge)
      assert.equal(g.fx.find((f) => f.kind === 'swing').x, edge)
      assert.equal(near.max - near.hp, 39)
      assert.equal(far.hp, far.max)
      assert.ok(!p.attack.hit.has(far))
    }
})

test('automatic facing accounts for the lunge, ignores invalid targets and yields to an explicit direction', () => {
  for (const dir of [-1, 1]) {
    const { g, p } = arena(dir)
    const at = (dx) => g.make(0, p.x + dir * dx, p.y)
    at(45).mode = 'grabbed'
    at(49).hp = 0
    at(46).entry = 1
    at(52).z = 80
    at(60).y += 51
    const live = at(-123)
    assert.equal(facing(g, p, 0, 0), -dir)
    assert.equal(facing(g, p, 0, dir), dir)
    live.x -= dir * 0.01
    assert.equal(facing(g, p, 0, 0), dir)
    live.x += dir * 0.01
    g.movePlayer(p, { pressed: true }, dt)
    assert.equal(p.dir, -dir)
    for (let i = 1; i < 4; i++) g.movePlayer(p, {}, dt)
    assert.equal(live.max - live.hp, 18)
  }
})

test('direction stays locked through the current swing and a new direction applies to the next one', () => {
  for (const dir of [-1, 1]) {
    const { g, p } = arena(dir)
    const behind = g.make(2, p.x - dir * 88, p.y)
    g.movePlayer(p, { pressed: true, x: dir }, dt)
    g.movePlayer(p, { pressed: true, x: -dir }, dt)
    for (let i = 0; i < 13; i++) {
      assert.equal(p.dir, dir)
      g.movePlayer(p, {}, dt)
    }
    assert.equal(behind.hp, behind.max)
    g.movePlayer(p, {}, dt)
    assert.equal(p.dir, -dir)
    assert.equal(p.attack.kind, 1)
    for (let i = 0; i < 3; i++) g.movePlayer(p, {}, dt)
    assert.equal(behind.max - behind.hp, 21)
  }
})

test('holding attack reaches the finisher without a gap or a repeated lunge', () => {
  const { g, p } = arena()
  const starts = []
  for (let i = 1; i <= 59; i++) {
    tick(g, { attack: true, pressed: i === 1 })
    if (p.attack && p.attack.t === dt) starts.push([i, p.attack.kind])
  }
  assert.deepEqual(starts, [
    [1, 0],
    [16, 1],
    [33, 2],
    [59, 0],
  ])
  assert.equal(p.x, 480 + 10 + 14 + 23)
})

test('a dive waits for the floor and its upgraded shockwave strikes both sides only once', () => {
  for (const upgraded of [false, true]) {
    const { g, p } = arena()
    if (upgraded) g.perks.push(12)
    p.z = 110
    p.y = 390
    const left = g.make(2, p.x - 160, p.y + 80)
    const right = g.make(2, p.x + 170, p.y + 80)
    const center = g.make(2, p.x + 45, p.y)
    g.attack(p, 4)
    for (let i = 0; i < 30 && p.attack; i++) {
      g.movePlayer(p, {}, dt)
      if (p.z > 12) {
        assert.equal(p.hits, 0)
        assert.equal(p.attack.swung, false)
        assert.ok(!g.fx.some((f) => f.kind === 'quake'))
      }
    }
    assert.equal(p.z, 0)
    assert.equal(g.fx.filter((f) => f.kind === 'quake').length, 1)
    assert.equal(center.max - center.hp, upgraded ? 47 : 33)
    assert.equal(p.hits, upgraded ? 3 : 1)
    for (const side of [left, right]) assert.equal(side.max - side.hp, upgraded ? 47 : 0)
    if (upgraded) assert.ok(left.vx < 0 && right.vx > 0)
  }
})

test('a correctly timed jab can interrupt a charging foe before the player is touched', () => {
  for (const dir of [-1, 1]) {
    const { g, p } = arena(dir)
    const rusher = g.make(3, p.x + dir * 139, p.y)
    rusher.dir = -dir
    g.warn(rusher, p, 'rush')
    g.strike(rusher)
    assert.equal(rusher.mode, 'charge')
    for (let frame = 0; frame < 4; frame++) tick(g, { pressed: frame === 0 })
    assert.equal(p.hp, p.max)
    assert.equal(rusher.max - rusher.hp, 18)
    assert.equal(rusher.mode, 'seek')
    assert.ok(rusher.stun > 0)
  }
})

test('each contact pauses exactly its prescribed number of frames and places the spark on the target', () => {
  for (const [kind, [, first, , , , , , , stop]] of moves.entries()) {
    const { g, p } = arena()
    const e = g.make(2, p.x + 100, p.y)
    e.stun = 1
    const beforeRecoil = { ...e }
    g.attack(p, kind)
    for (let i = 0; i < first; i++) tick(g)
    assert.equal(p.hits, 1)
    const a = p.attack
    const time = a.t
    const expected = contactPoint(p, beforeRecoil, 'bat', p.dir)
    const spark = g.fx.find((f) => f.kind === 'spark')
    near(spark.x, expected.x)
    near(spark.y, expected.y)
    assert.ok(spark.y <= e.y - e.h * 0.23 && spark.y >= e.y - e.h * 0.78)
    near(g.freeze, stop * dt)
    for (let frame = 0; frame < stop; frame++) {
      tick(g)
      assert.equal(a.t, time)
    }
    assert.equal(g.freeze, 0)
    tick(g)
    near(a.t, time + dt)
  }
})

test('directional counter input during hit-stop survives recovery and triggers just one follow-up', () => {
  const { g, p } = arena()
  const front = g.make(2, p.x + 81, p.y)
  const back = g.make(2, p.x - 92, p.y)
  front.stun = back.stun = 2
  for (let frame = 0; frame < 4; frame++) tick(g, { pressed: frame === 0 })
  assert.ok(g.freeze > 0)
  const time = p.attack.t
  tick(g, { pressed: true, x: -1 })
  tick(g)
  assert.equal(p.attack.t, time)
  assert.equal(g.freeze, 0)
  for (let i = 0; i < 53; i++) tick(g)
  assert.equal(front.max - front.hp, 18)
  assert.equal(back.max - back.hp, 21)
  assert.equal(p.hits, 2)
  assert.equal(p.attack, null)
  assert.equal(p.follow, null)
  assert.equal(p.queued, null)
})

test('damage cancels a buffered follow-up and a stage change discards pending inputs', () => {
  const { g, p } = arena()
  tick(g, { pressed: true })
  tick(g, { pressed: true, x: -1 })
  assert.ok(p.follow)
  g.harm(p, 5, 1)
  assert.equal(p.follow, null)
  assert.equal(p.buffer, 0)
  tick(g, { jump: true })
  assert.ok(p.queued.jump)
  g.enter(1)
  tick(g)
  assert.equal(p.z, 0)
  assert.equal(p.queued, null)
})

test('a second neutral button during hit-stop cannot reverse a reserved directional dodge', () => {
  for (const later of [{ pressed: true }, { jump: true }]) {
    const { g, p } = arena()
    g.harm(p, 9, 1)
    tick(g, { x: -1, dodge: true })
    tick(g, later)
    for (let i = 0; i < 36 && !p.slide; i++) tick(g)
    assert.ok(p.slide > 0)
    assert.equal(p.dx, -1)
    assert.equal(p.dir, -1)
  }
})

test('a guard softens the impact and a boss knockout receives the strongest feedback', () => {
  const { g, p } = arena()
  g.attack(p, 2)
  const target = g.make(2, p.x + 80, p.y)
  const normal = feedback(p, target, 'bat', 3, false, false)
  const blocked = feedback(p, target, 'bat', 3, false, true)
  const knockout = feedback(p, { ...target, hp: 0, boss: true }, 'bat', 3, false, false)
  assert.deepEqual([blocked.frames, normal.frames, knockout.frames], [2, 5, 8])
  assert.ok(blocked.power < normal.power && normal.power < knockout.power)
})

test('a pending directional grab keeps its side even if a neutral tap follows during hit-stop', () => {
  for (const dir of [-1, 1])
    for (const later of [{ pressed: true }, { jump: true }]) {
      const { g, p } = arena(dir)
      const behind = g.make(0, p.x - dir * 70, p.y)
      g.make(0, p.x + dir * 62, p.y)
      g.freeze = 3 * dt
      tick(g, { grab: true, x: -dir })
      tick(g, later)
      tick(g)
      tick(g)
      assert.equal(p.grab?.target === behind, true)
      assert.equal(p.dir, -dir)
    }
})

test('a grab tapped during jab startup retains its requested side until the first active frame has finished', () => {
  for (const dir of [-1, 1])
    for (const hitStop of [false, true]) {
      const { g, p } = arena(dir)
      const behind = g.make(0, p.x - dir * 60, p.y)
      const front = g.make(0, p.x + dir * 75, p.y)
      front.stun = behind.stun = 2
      tick(g, { pressed: true })
      if (hitStop) g.freeze = 2 * dt
      tick(g, { grab: true, x: -dir })
      assert.equal(p.grab, null)
      for (let i = 0; i < 20 && !p.grab; i++) tick(g)
      assert.equal(front.max - front.hp, 18)
      assert.equal(p.grab?.target === behind, true)
      assert.equal(p.grab.phase, 'lift')
      assert.equal(p.dir, -dir)
      assert.equal(p.grabBuffer, 0)
    }
})

test('damage removes the directional grab request while the bat is still winding up', () => {
  const { g, p } = arena()
  const behind = g.make(0, p.x - 60, p.y)
  behind.stun = 3
  tick(g, { x: 1, pressed: true })
  tick(g, { grab: true, x: -1 })
  assert.ok(p.grabBuffer > 0)
  g.harm(p, 4, 1)
  for (let i = 0; i < 35; i++) tick(g)
  assert.equal(p.grab, null)
  assert.equal(p.grabBuffer, 0)
  assert.equal(behind.hp, behind.max)
})

test('a stationary co-op partner at the left limit cannot prevent bypassing an optional door', () => {
  for (const stage of [0, 1, 4, 7])
    for (const lead of [0, 1]) {
      const g = new Run({ seed: 5, duo: true })
      g.enter(stage, stage === 1)
      g.players[1 - lead].x = 38
      g.enemies = []
      g.tick(dt)
      assert.ok(g.door.optional)
      const inputs = [{}, {}]
      inputs[lead] = { x: 1 }
      for (let i = 0; i < 480 && g.wave === 1; i++) g.tick(dt, inputs)
      assert.equal(g.wave, 2, 'stage ' + stage + ', lead ' + lead)
      assert.equal(g.interior, null)
      assert.equal(g.door, null)
      assert.ok(g.players.every((p) => p.x >= g.cam + 38 && p.x <= g.cam + 922))
    }
})

test('a guardian charging a smash can brace one grounded finisher, but never a rising strike', () => {
  for (const dir of [-1, 1])
    for (const kind of [2, 3]) {
      const { g, p } = arena(dir)
      const foe = g.make(2, p.x + 81 * dir, p.y)
      foe.variant = 2
      foe.dir = -dir
      g.warn(foe, p, 'smash')
      g.attack(p, kind)
      for (let i = 0; i < moves[kind][1]; i++) g.swing(p, dt)
      assert.equal(foe.max - foe.hp, moves[kind][7])
      if (kind === 2) {
        assert.equal(foe.mode, 'wind')
        assert.equal(foe.braced, true)
        assert.ok(!foe.flying)
        g.attack(p, 2)
        for (let i = 0; i < 6; i++) g.swing(p, dt)
        assert.equal(foe.max - foe.hp, 78)
      }
      assert.equal(foe.mode, 'seek')
      assert.ok(foe.stun > 0 && foe.vz > 0)
    }
})
