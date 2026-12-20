import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { onBeat } from '../src/sim/rally.js'
import { TROUPE } from '../src/sim/troupe.js'
import { playerKey } from '../src/view/slugger-key.js'
import frames from '../assets/gen/sprites.json' with { type: 'json' }
import { ROSTER } from '../src/data/characters.js'

const tap = { pa: true, a: true },
  landed = (p) => p.hitSet?.size
const beat = (p, w) => onBeat(p, p.t * 60 * w.b.atkSpeed)

for (const dir of [-1, 1]) {
  test('Sori echoes once on a timed follow-up and never on a buffered tap, facing ' + dir, () => {
    for (const timed of [false, true]) {
      const { w, p, add, step, until } = lab('sori', dir)
      const mark = add(30),
        lane = add(30, 'talgwi', { y: p.y + 27 })
      const far = add(-72, 'talgwi', { y: p.y + 22 })
      step(tap)
      until(landed)
      const n = w.frames
      if (timed) until((p) => beat(p, w))
      step(tap)
      until((p) => p.swingFrame > n && landed(p))
      assert.equal(!!p.accent, timed)
      assert.equal(w.run.tally.downbeats || 0, +timed)
      assert.equal(lane.hp < lane.max, timed)
      assert.equal(w.run.tally.echoHits || 0, +timed)
      assert.equal(far.hp, far.max)
      assert.ok(mark.hp < mark.max - 12 && mark.hp > mark.max - 26)
    }
  })
  test(
    'Gangsoe hits forward, turns a captured body over his shoulder and bounces it into a group ' + dir,
    () => {
      const { w, p, step, add, until, load } = lab('gangsoe', dir)
      const target = add(30),
        rear = add(-56)
      step(tap)
      until(landed)
      step({ ...tap, x: dir })
      until((p) => p.st === 'grab')
      assert.equal(p.grab.e, target)
      assert.equal(w.run.tally.clutches, 1)
      step({ ...tap, y: 1 })
      until((p) => p.grab?.e.z > 29)
      const fresh = load()
      assert.equal(fresh.player.grab.e, fresh.enemies[0])
      assert.equal(fresh.player.grab.tech.kind, 'ssireum')
      until((p) => !p.grab)
      const [body, group] = fresh.enemies
      assert.equal(fresh.player.dir, -dir)
      assert.equal(fresh.run.tally.ssireum, 1)
      assert.equal(body.st, 'air')
      assert.ok((body.x - fresh.player.x) * dir < 0 && body.vz > 120)
      assert.ok(group.hp < rear.max)
      assert.ok(fresh.fx.some((f) => f.type === 'fault'))
      until((p) => p.st === 'idle')
    }
  )
  test('A forward Gangsoe strike never catches an empty lane or a previously struck body ' + dir, () => {
    const { p, add, step, until } = lab('gangsoe', dir)
    add(91, 'talgwi', { st: 'hurt', stun: 10 })
    step(tap)
    step({ ...tap, x: dir })
    until((p) => p.atk?.next === 'j3')
    assert.ok(!p.grab)
    assert.equal(p.hitSet.size, 0)
  })
}

for (const hero of ['gangsoe', 'sori']) {
  test(hero + ' finishes a plain three-press string without a directional command', () => {
    const { w, p, add, step, until } = lab(hero)
    const e = add(27)
    const other = add(-28)
    step(tap)
    until(landed)
    step(tap)
    until((p) => p.atk?.next === 'j3' && landed(p))
    step(tap)
    until((p) => p.atk?.fin && landed(p))
    assert.equal(p.atk, hero === 'sori' ? TROUPE.round : TROUPE.heaveHit)
    until(() => e.st === 'air')
    assert.equal(other.hp < other.max, hero === 'sori')
    assert.ok(w.combo >= 3)
  })
  test(hero + ' drive consumes one stock and travels the lane, including across a save', () => {
    const { w, p, add, step, until, load } = lab(hero)
    p.sp = 500
    const target = add(103)
    step(tap)
    until((p) => p.focus === 1, { a: true }, 240)
    step()
    assert.equal(p.sp, 400)
    until(() => !!w.drive)
    assert.equal(w.drive.kind, hero === 'sori' ? 'ribbon' : 'ram')
    const back = load()
    until((p) => !back.drive && p.st === 'idle')
    const foe = back.enemies[0]
    assert.ok(foe.hp < target.max - 24)
    assert.equal(back.run.tally[hero === 'sori' ? 'ribbon' : 'ram'], 1)
    if (hero === 'sori') assert.ok(foe.vx < 0)
    else assert.ok(back.player.x > 230)
  })
  test(hero + ' held SPECIAL has a distinct launch and shockwave', () => {
    const { p, w, step, add, until } = lab(hero)
    const e = add(18, 'talgwi', { st: 'move', cd: 10 })
    const far = add(-65)
    until((p) => p.st === 'grab', { x: 1 })
    p.sp = 500
    step({ pd: true, d: true })
    until((p) => !p.grab)
    assert.equal(p.sp, 300)
    assert.equal(e.st, 'air')
    assert.ok(far.hp < far.max)
    assert.equal(p.dir, hero === 'sori' ? 1 : -1)
    assert.equal(w.run.tally[hero === 'sori' ? 'kite' : 'crater'], 1)
  })
}

test('all 4 sluggers have distinct atlas cells for their 80 poses including every mount and throw', () => {
  const atlas = new Set()
  const groups = [
    ['', 16],
    ['K', 16],
    ['B', 16],
    ['R', 8],
    ['W', 8],
    ['Y', 8],
    ['T', 4],
  ]
  for (const hero of ROSTER) {
    const { p } = lab(hero)
    const accept = () => {
      const key = playerKey(p)
      assert.ok(frames[key], hero + ': ' + key)
      assert.ok(!atlas.has(key), hero + ' reusing ' + key)
      atlas.add(key)
    }
    for (const [prefix, num] of groups) {
      for (let i = 0; i < num; i++) {
        p.frame = prefix ? prefix + (prefix === 'Y' && ['taejin', 'gangsoe'].includes(hero) ? 8 + i : i) : i
        accept()
      }
    }
    p.ride = { step: 0 }
    accept()
    p.ride.step = 1
    accept()
    p.st = 'charge'
    accept()
    p.st = 'special'
    accept()
  }
  assert.equal(atlas.size, 4 * 80)
})
