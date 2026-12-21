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
import {
  hauntSites,
  inviteThief,
  footfall,
  shoeArea,
  swoop,
  sweepShot,
  clearShots,
  FLEE_TIME,
} from '../src/sim/yagwang.js'
import { SP_UNIT } from '../src/data/spirit.js'
import { VW } from '../src/core/util.js'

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

// The crown road's thief: a landed snatch takes the newest level this
// alley gave, then runs. A sprint and a swing win it back.
function robbed(char = 'danbi', road = { up: true, id: 'fire', bonus: true, gain: 2 }, sp = 0, lv = 3) {
  const w = setUp(char)
  w.run.stitches.levels.fire = lv
  w.run.stitches.roads[0] = road
  w.player.sp = sp
  footfall(w)
  const s = w.shots[0]
  for (let i = 0; i < 200 && !s.flee && !s.gone; i++) w.step(blankFrame())
  return { w, s }
}
test('a landed snatch takes one level this alley gave, never an older one, then an SP stock, then nothing', () => {
  for (const [road, sp, before, after] of [
    [{ up: true, id: 'fire', bonus: true, gain: 2 }, 0, 3, 2],
    [{ up: true, id: 'fire', bonus: false, gain: 1 }, 0, 2, 1],
    [{ up: true, id: 'fire', bonus: false, gain: 0 }, SP_UNIT + 30, 2, 2],
    [{ up: true, id: 'fire', bonus: false, gain: 0 }, 20, 2, 2],
    // A power this alley introduced keeps its first level.
    [{ up: true, id: 'fire', bonus: false, gain: 1 }, SP_UNIT, 1, 1],
  ]) {
    const level = road.gain > 0 && before > 1
    const { w, s } = robbed('danbi', road, sp, before)
    const stole = level || sp >= SP_UNIT
    assert.equal(w.run.tally.lostShoes, 1)
    assert.equal(w.run.tally.stolen || 0, +stole)
    assert.equal(w.run.stitches.levels.fire, after)
    // Taking the hit may add a little SP. Only a stolen stock removes it.
    assert.equal(w.player.sp < sp, stole && !level)
    if (stole && !level) assert.ok(w.player.sp < SP_UNIT)
    assert.equal(!!s.flee, stole)
    assert.equal(!!s.gone, !stole)
    if (stole) assert.match(w.belt.receipt.text, /^STOLEN/)
    if (level) assert.match(w.belt.receipt.text, new RegExp(`LV${before}→${after}$`))
  }
})

test('an old crown road without a gain count can only lose what it won', () => {
  const { w } = robbed('danbi', { up: true, id: 'fire', bonus: true }, 0, 3)
  assert.equal(w.run.stitches.levels.fire, 2)
  assert.equal(w.run.stitches.roads[0].gain, 1)
  const old = robbed('danbi', { up: true, id: 'fire', bonus: false }, 0, 2)
  assert.equal(old.w.run.stitches.levels.fire, 1)
  assert.equal(old.w.run.stitches.roads[0].gain, 0)
})

test('a thief that gets away keeps the level, never hurts on the way and leaves the row', () => {
  const { w, s } = robbed()
  const hp = w.player.hp
  const x = s.x
  for (let i = 0; i < 60 * (FLEE_TIME + 1) && !s.gone; i++) w.step(blankFrame())
  assert.ok(s.gone)
  assert.notEqual(s.x, x)
  assert.equal(w.player.hp, hp)
  assert.equal(w.run.stitches.levels.fire, 2)
  assert.equal(w.run.tally.reclaimed, undefined)
})

for (const char of ROSTER)
  test(char + ' wins a stolen level back by running the thief down, even across a quick save', () => {
    let { w, s } = robbed(char)
    w = restore(w)
    s = w.shots.find((q) => q.kind === 'yagwang')
    assert.ok(s.flee && s.loot)
    const p = w.player
    let tap = 0
    for (let i = 0; i < 60 * FLEE_TIME && !w.run.tally.reclaimed; i++) {
      const f = blankFrame()
      if (!['hurt', 'knock', 'down', 'getup'].includes(p.st)) {
        f.x = Math.sign(s.x - p.x)
        if (tap++ === 1) f.x = 0
        if (Math.abs(s.x - p.x) < 38 && i % 8 === 0) f.a = f.pa = true
      }
      w.step(f)
    }
    assert.equal(w.run.tally.reclaimed, 1)
    assert.equal(w.run.stitches.levels.fire, 3)
    assert.equal(w.run.stitches.roads[0].gain, 2)
    assert.equal(s.owner, 'p')
    assert.match(w.belt.receipt.text, /^RECOVERED/)
  })

// Catch it before it is off the screen. Seven spots across the view,
// the stick held 0.7 s after the steal: a sprint and a swing always win
// it back, a walk never does, even with no delay at all.
function chase(char, frac, run, delay) {
  const w = setUp(char)
  const px = w.cam.x + VW * frac
  w.player.x = px
  // the ghost on the far side keeps swinging, as in a real street
  Object.assign(w.enemies[0], { x: px > w.cam.x + VW / 2 ? px - 140 : px + 140, y: w.player.y + 30 })
  Object.assign(w.enemies[0], { st: 'idle', cd: 1.5 })
  w.run.stitches.levels.fire = 3
  w.run.stitches.roads[0] = { up: true, id: 'fire', bonus: true, gain: 2 }
  footfall(w)
  const s = w.shots[0]
  for (let i = 0; i < 200 && !s.flee && !s.gone; i++) w.step(blankFrame())
  assert.ok(s.flee && s.loot)
  const p = w.player,
    t0 = w.time
  let tap = 0
  for (let k = 0; k < 60 * (FLEE_TIME + 1) && !s.gone && !w.run.tally.reclaimed; k++) {
    const f = blankFrame()
    if (w.time - t0 >= delay && !['hurt', 'knock', 'down', 'getup'].includes(p.st)) {
      f.x = Math.sign(s.x - p.x) || 1
      if (run && tap++ === 1) f.x = 0
      if (Math.abs(s.x - p.x) < 38 && k % 8 === 0) f.a = f.pa = true
    }
    w.step(f)
  }
  return w
}
for (const char of ROSTER)
  test(char + ' runs the thief down from anywhere on the screen, never at a walk', () => {
    for (const frac of [0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92]) {
      const ran = chase(char, frac, true, 0.7)
      assert.equal(ran.run.tally.reclaimed, 1, 'run from ' + frac)
      assert.equal(ran.run.stitches.levels.fire, 3)
      for (const delay of [0, 0.7]) {
        const walked = chase(char, frac, false, delay)
        assert.equal(walked.run.tally.reclaimed, undefined, 'walk from ' + frac)
        assert.equal(walked.run.tally.escaped, 1)
        assert.equal(walked.run.stitches.levels.fire, 2)
      }
    }
  })

test('a special or a gold chain that wipes the thief off the street wins the loot back', () => {
  for (const loot of ['level', 'sp']) {
    const { w, s } =
      loot === 'level'
        ? robbed()
        : robbed('danbi', { up: true, id: 'fire', bonus: false, gain: 0 }, SP_UNIT, 2)
    const sp = w.player.sp
    sweepShot(w, s)
    assert.ok(s.gone)
    assert.equal(w.run.tally.reclaimed, 1)
    assert.match(w.belt.receipt.text, /^RECOVERED/)
    if (loot === 'level') assert.equal(w.run.stitches.levels.fire, 3)
    else assert.equal(w.player.sp, sp + SP_UNIT)
  }
  // an empty-handed shot is only wiped
  const w = setUp()
  footfall(w)
  sweepShot(w, w.shots[0])
  assert.ok(w.shots[0].gone)
  assert.equal(w.run.tally.reclaimed, undefined)
})

for (const char of ROSTER)
  test(char + "'s special never loses a stolen level without a trace", () => {
    const { w, s } = robbed(char)
    const p = w.player
    p.sp = 300
    let fired = false
    for (let k = 0; k < 60 * (FLEE_TIME + 1) && !s.gone && !w.run.tally.reclaimed; k++) {
      const f = blankFrame()
      if (!['hurt', 'knock', 'down', 'getup'].includes(p.st)) {
        f.x = Math.sign(s.x - p.x) || 1
        if (k === 2) f.x = 0
        if (!fired && Math.abs(s.x - p.x) < 70 && s.reflect) {
          f.d = f.pd = true
          fired = true
        }
      }
      w.step(f)
    }
    for (let k = 0; k < 60 * (FLEE_TIME + 1) && !s.gone; k++) w.step(blankFrame())
    assert.ok(fired && s.gone)
    const back = w.run.tally.reclaimed || 0
    assert.equal(back + (w.run.tally.escaped || 0), 1)
    assert.equal(w.run.stitches.levels.fire, back ? 3 : 2)
  })

// A respawn, an area or stage that ends and a boss K.O. clear the enemy shots. A thief with loot
// is never wiped in silence there: it gets away, counted and on screen, and the level stays taken.
test('every wipe of the street lets a looted thief get away, never lose it without a trace', () => {
  const ends = {
    respawn: (w) => w.respawn(),
    'stage clear': (w) => w.onClear(),
    'boss K.O.': (w) => w.bossDown(w.enemies[0]),
    'area clear': (w) => {
      Object.assign(w, { arena: true, enemies: [], queue: [], area: 0 })
      w.room = { ...w.room, plates: [w.plate, w.plate] }
      w.wave = w.room.waves.length - 1
      w.director(0)
      assert.equal(w.phase, 'go')
    },
  }
  for (const [end, wipe] of Object.entries(ends)) {
    const { w, s } = robbed()
    assert.ok(s.loot && !s.gone, end)
    const arrow = { owner: 'e', x: w.player.x + 90, y: w.player.y, z: 20, vx: -100 }
    w.shots.push(arrow)
    w.fx.length = 0
    wipe(w)
    assert.ok(s.gone && arrow.gone, end)
    assert.equal(w.run.tally.escaped, 1, end)
    assert.equal(w.run.tally.reclaimed, undefined, end)
    assert.equal(w.run.stitches.levels.fire, 2, end)
    const word = w.fx.find((f) => f.type === 'text' && f.text === 'GOT AWAY')
    assert.ok(word && w.onScreen(word.x), end)
  }
  // an empty-handed shot is only wiped, and a wiped thief is not counted twice
  const w = setUp()
  footfall(w)
  clearShots(w)
  clearShots(w)
  assert.ok(w.shots[0].gone)
  assert.equal(w.run.tally.escaped, undefined)
})
