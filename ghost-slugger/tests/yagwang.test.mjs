// The shoe thief follows a gold road. Its footprint is the contract:
// getting clear, jumping, rolling and batting must all work in the street.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { ROSTER } from '../src/data/characters.js'
import { ALLEYS } from '../src/data/night.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld, makeStreet } from '../src/sim/street.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { firstBall } from '../src/sim/fork.js'
import { jarAt } from '../src/sim/fortune.js'
import { hauntSites, inviteThief, footfall, shoeArea, swoop } from '../src/sim/yagwang.js'

test('two spaced visits on the high road, never at a fork, boss or lucky jar', () => {
  // Both the drawn street and the fixed 7.0 one a suspended district keeps.
  for (const fixed of [false, true])
    for (const [stage, { at }] of ALLEYS.entries()) {
      const plans = new Set()
      for (let seed = 1; seed <= 60; seed++) {
        const stitches = firstBall(seed)
        stitches.roads[stage] = { up: true }
        const run = { stage, gate: 0, seed, stitches }
        if (fixed) run.map = { nodes: [], cols: 16 }
        const rooms = makeStreet(run)
        const fork = rooms.findIndex((r) => r.alley)
        assert.equal(fork, fixed ? at : fork)
        const pair = hauntSites(seed, stage, !fixed)
        plans.add(pair.join(','))
        assert.ok(pair[0] > fork && pair[1] - pair[0] >= 2)
        assert.ok(!pair.includes(jarAt(seed, stage, !fixed)))
        for (const i of pair) {
          const room = rooms[i]
          assert.ok(room && !room.leader && !room.boss && !room.rest)
          const w = { belt: { edition: 7 }, stage, room, run, time: 50 }
          inviteThief(w)
          assert.ok(w.belt.footfall?.after > 50)
          for (const up of [false, true]) {
            stitches.roads[stage].up = up
            w.belt.edition = up ? 6 : 7
            inviteThief(w)
            assert.equal(w.belt.footfall, null)
          }
        }
      }
      if (stage) assert.ok(plans.size > 1)
    }
})

function setUp(char = 'danbi') {
  const run = new Run({ seed: 1, char, arcade: true })
  const w = new StreetWorld(run)
  Object.assign(w, {
    frames: 10,
    wave: 2,
    phase: 'fight',
    queue: [{ type: 'talgwi', side: 'R', delay: 99 }],
    enemies: [],
    props: [],
    landmark: null,
  })
  Object.assign(w.player, { x: 132, st: 'idle', dir: 1, inv: 0 })
  const e = w.spawn({ type: 'talgwi', side: 'R' })
  Object.assign(e, {
    st: 'tell',
    tell: 50,
    x: 273,
    y: w.player.y,
    z: 0,
    inv: 0,
    hp: 360,
    max: 360,
    cd: 30,
    dir: -1,
  })
  w.belt.footfall = { after: 0 }
  return w
}
function visit(char) {
  const w = setUp(char)
  footfall(w)
  assert.equal(w.shots[0].kind, 'yagwang')
  return w
}
function until(w, t) {
  const s = w.shots[0]
  for (let i = 0; i < 120 && s.trail?.t < t; i++) w.step(blankFrame())
  assert.ok(s.trail?.t >= t)
}
function restore(w) {
  const data = JSON.parse(JSON.stringify({ r: w.run, w: captureStreet(w) }))
  return restoreStreet(Run.fromJSON(data.r), data.w)
}

test('no appearance during recovery, a hunt or an incoming pitch, and a single appearance after', () => {
  const w = setUp()
  for (const [actor, k, v] of [
    [w.player, 'inv', 0.2],
    [w.belt, 'orb', { phase: 'back' }],
    [w.belt, 'hunt', {}],
    [w, 'phase', 'go'],
    [w, 'arena', true],
    [w, 'shots', [{ owner: 'e', y: w.player.y }]],
  ]) {
    const orig = actor[k]
    actor[k] = v
    footfall(w)
    assert.ok(w.belt.footfall)
    actor[k] = orig
  }
  footfall(w)
  footfall(w)
  assert.equal(w.belt.footfall, null)
  assert.equal(w.run.tally.thieves, 1)
})

test('only the marked rectangle at impact can hurt, including its boundary', () => {
  for (const n of [0, 1])
    for (const which of ['inside', 'outsideX', 'outsideY', 'jump']) {
      const w = visit(),
        s = w.shots[0],
        p = w.player,
        hp = p.hp
      if (n) {
        p.y += 18
        swoop(w, s, s.trail.life)
        assert.equal(s.trail.n, 1)
      }
      const m = s.trail
      const { dx, dy } = shoeArea(m)
      assert.equal(dx > dy, !n)
      p.x = m.x + dx + Number(which === 'outsideX')
      p.y = m.y - dy - Number(which === 'outsideY')
      p.z = which === 'jump' ? 24 : 0
      swoop(w, s, m.life)
      const hit = which === 'inside'
      assert.equal(p.hp < hp, hit)
      assert.equal(w.run.tally.lostShoes || 0, +hit)
      assert.equal(!!s.gone, !!n || hit)
      assert.equal(w.run.tally.shoeHops || 0, n || +!hit)
    }
})

test('both telegraphs lock on once and survive a quick save, no third attempt', () => {
  let w = visit()
  const hp = w.player.hp
  for (const [n, move] of [{ y: 1 }, { x: 1 }].entries()) {
    until(w, 0.24)
    const m = w.shots[0].trail
    assert.equal(m.n, n)
    w = restore(w)
    const s = w.shots[0]
    assert.deepEqual(s.trail, m)
    for (let i = 0; i < 90 && s.trail.n === n && !s.gone; i++) w.step({ ...blankFrame(), ...move })
    assert.equal(w.player.hp, hp)
    if (!n) assert.equal(s.trail.y, w.player.y)
    else assert.ok(s.gone)
  }
  assert.equal(w.run.tally.shoeHops, 1)
})

for (const [b, name] of [
  ['c', 'dodge'],
  ['b', 'jump'],
])
  test(name + ' avoids the first landing using normal input', () => {
    const w = visit(),
      s = w.shots[0],
      hp = w.player.hp
    until(w, 0.97)
    w.step({ ...blankFrame(), [b]: true, ['p' + b]: true })
    for (let i = 0; i < 22 && s.trail.n === 0; i++) w.step(blankFrame())
    assert.equal(w.player.hp, hp)
    assert.equal(s.trail.n, 1)
  })

for (const char of ROSTER)
  test(char + ' can bat an incoming shoe into the enemy line and resume in flight', () => {
    let w = visit(char)
    const hp = w.player.hp
    until(w, 0.87)
    let s = w.shots[0]
    assert.ok(s.reflect)
    w.step({ ...blankFrame(), x: 1, a: true, pa: true })
    for (let i = 0; i < 30 && s.owner === 'e'; i++) w.step(blankFrame())
    assert.equal(s.owner, 'p')
    assert.equal(s.trail, null)
    assert.equal(w.run.tally.batThief, 1)
    w = restore(w)
    s = w.shots.find((q) => q.kind === 'yagwang')
    assert.equal(s.owner, 'p')
    for (let i = 0; i < 70 && !w.run.tally.thiefHits; i++) w.step(blankFrame())
    assert.equal(w.player.hp, hp)
    assert.equal(w.run.tally.thiefHits, 1)
    assert.ok(w.enemies[0].hp < 360)
  })
