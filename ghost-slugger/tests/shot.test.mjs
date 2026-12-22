// The HOME RUN's shot (sim/shot.js): the dark, the one word, the SWEET SPOT body that leaves the
// park, and the promise that none of it is read by the fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { blankFrame } from '../src/core/input.js'
import { darkOf, inFront, inShot, shotWord } from '../src/sim/shot.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { setProfile } from '../src/data/feats.js'

setProfile({})
function street(seed = 3, stage = 1) {
  const w = new StreetWorld(new Run({ seed, char: 'danbi', arcade: true, stage }))
  w.enemies = []
  w.queue = [{ delay: 1e9, type: 'talgwi' }]
  w.props = []
  w.items = []
  w.shots = []
  w.hazards = []
  w.play = w.trial = w.landmark = w.device = w.stall = null
  w.phase = 'fight'
  w.player.x = w.cam.x + 120
  w.player.inv = 1e9
  return w
}
function foe(w, dx = 30, props = {}) {
  const p = w.player
  const e = spawnEnemy(w, 'talgwi', p.x + dx, p.y)
  Object.assign(e, { dir: -1, st: 'move', inv: 0, hp: 5, max: 40 }, props)
  w.enemies.push(e)
  return e
}
const sweet = {
  dmg: 60,
  kind: 'charge',
  dir: 1,
  crit: true,
  homer: true,
  launch: [440, 150],
  fin: true,
  atk: {},
}
const plain = { ...sweet, crit: false }
const step = (w, n = 1) => {
  for (let i = 0; i < n; i++) w.step(blankFrame())
}
const thaw = (w) => {
  let n = 0
  while (w.hitstop > 0) (step(w), n++)
  return n
}
const words = (w) => w.fx.filter((f) => f.type === 'text' && f.t < f.life).map((f) => f.text)

test('a HOME RUN: dark for the freeze, back in a third of a second, and the freeze is as long as it was', () => {
  const w = street(),
    e = foe(w)
  w.hit(e, sweet)
  assert.ok(e.dead)
  assert.equal(w.hitstop, 14)
  assert.equal(darkOf(w), 1)
  assert.ok(inShot(w))
  step(w, 13)
  assert.equal(darkOf(w), 1)
  thaw(w)
  let n = 0,
    last = 1
  while (darkOf(w) > 0) {
    step(w)
    assert.ok(darkOf(w) <= last)
    last = darkOf(w)
    assert.ok(++n <= 21, 'the light is back in 20 frames')
  }
  assert.ok(n >= 18)
})

test('HOME RUN! is not said over the body: once, as it leaves, and off again', () => {
  const w = street(),
    e = foe(w)
  w.pop(e.x, 100, 'BREAK!', '#fff', { big: true })
  w.hit(e, sweet)
  assert.deepEqual(words(w), [], 'the floating words make way')
  assert.equal(shotWord(w), null, 'nothing is said while the picture is held')
  thaw(w)
  step(w)
  assert.equal(shotWord(w), 'HOME RUN!')
  assert.deepEqual(words(w), [])
  let n = 0
  while (shotWord(w)) (step(w), assert.ok(++n < 50))
  assert.ok(n > 30)
})

test('a second HOME RUN inside 3 s gets the dark alone; after that the whole shot again', () => {
  const w = street()
  w.hit(foe(w), sweet)
  thaw(w)
  step(w, 60)
  w.hit(foe(w), sweet)
  assert.equal(darkOf(w), 1)
  assert.equal(w.shot.word, null)
  assert.equal(w.shot.sky, null)
  thaw(w)
  step(w, 200)
  w.hit(foe(w), sweet)
  assert.equal(w.shot.word, 'HOME RUN!')
  assert.ok(w.shot.sky)
})

test('only a SWEET SPOT sends a body over the wall, and a burning body stays', () => {
  const flies = (props, info = sweet) => {
    const w = street()
    const e = foe(w, 30, props)
    w.hit(e, info)
    assert.ok(e.dead)
    assert.equal(w.shot.word, 'HOME RUN!')
    return !!w.shot.sky
  }
  assert.equal(flies({}), true)
  assert.equal(flies({}, plain), false)
  assert.equal(flies({ affix: new Set(['burning']) }), false)
})

test('a boss goes down to K.O. alone; what a named foe pays is said in the place of HOME RUN!', () => {
  const w = street()
  const boss = foe(w)
  boss.def = { ...boss.def, boss: true }
  w.hit(boss, sweet)
  assert.equal(darkOf(w), 1)
  assert.equal(w.shot.word, null)
  assert.equal(w.shot.sky, null)
  for (const [mid, call] of [
    [false, 'BOUNTY  +5,000'],
    [true, 'MID BOSS  +10,000'],
  ]) {
    const v = street()
    v.hit(foe(v, 30, { mid, bounty: { id: 'x', kr: 'x', en: 'X' } }), sweet)
    assert.equal(v.shot.sky, null)
    thaw(v)
    step(v)
    assert.equal(shotWord(v), call)
    assert.ok(!words(v).some((t) => call.endsWith(t)), 'and is not said twice')
  }
})

test("a swing's second body just after the first freeze is the same shot, word and exit and all", () => {
  for (const gap of [1, 3]) {
    const w = street(),
      a = foe(w),
      b = foe(w, 60, { y: w.player.y + 40 })
    w.hit(a, sweet)
    thaw(w)
    step(w, gap)
    const shot = w.shot
    w.hit(b, sweet)
    assert.equal(w.shot, shot)
    assert.equal(darkOf(w), 1, 'held again')
    assert.equal(shot.sky?.e, a)
    assert.deepEqual(shot.victims, [a, b])
    thaw(w)
    let up = 0
    while (shotWord(w) && up < 60) (step(w), up++)
    assert.ok(up >= 38, 'the word has its whole time after the second: ' + up)
    assert.equal(a.away, true)
    assert.ok(!b.away, 'one body in the air')
  }
})

test('what stands past the edge of the screen does not keep the body on the lane', () => {
  const w = street(),
    e = foe(w)
  foe(w, 420, { hp: 400, max: 400, st: 'idle', t: 0 })
  w.props = [{ kind: 'jar', gim: true, x: w.cam.x + 460, y: w.player.y, hp: 1, t: 0 }]
  w.hit(e, sweet)
  thaw(w)
  step(w, 3)
  assert.equal(e.away, true)
})

test('off the bat by the edge: on out past it, not stopped by a wall, and back within the second', () => {
  const w = street()
  w.player.x = w.cam.x + 330
  const e = foe(w)
  w.hit(e, sweet)
  thaw(w)
  w.sounds.length = 0
  w.fx = []
  let n = 0
  for (; w.shot && n < 90; n++) {
    step(w)
    assert.ok(!w.fx.some((f) => f.type === 'spark'), 'no splat at ' + n)
  }
  assert.ok(e.away)
  assert.ok(!w.sounds.some(([s]) => s === 'heavy' || s === 'thud'))
  assert.ok(n <= 60, 'over in ' + n)
})

test('nobody ahead: it leaves the lane off the bat, is gone from the floor, and ends inside 0.8 s', () => {
  const w = street(),
    e = foe(w)
  w.hit(e, sweet)
  thaw(w)
  let n = 0
  while (w.shot?.sky?.up == null) (step(w), assert.ok(++n < 4))
  assert.equal(e.away, true, 'the lane does not draw it again')
  w.sounds.length = 0
  const { up, len } = w.shot.sky
  assert.ok(up + len + 8 <= 48)
  step(w, 60)
  assert.ok(!w.sounds.some(([s]) => s === 'thud'), 'and nothing is heard to land')
  assert.equal(w.shot, null)
})

test('a row ahead: the body bowls it on the lane first, and hits nobody once it has left', () => {
  const w = street(),
    e = foe(w)
  const row = [80, 130].map((dx) => foe(w, dx, { hp: 400, max: 400, st: 'idle', t: 0 }))
  w.hit(e, sweet)
  thaw(w)
  const fly = e.fly
  let hit = null
  for (let i = 0; i < 60; i++) {
    step(w)
    const up = w.shot?.sky?.up != null
    if (up && hit == null) hit = fly.hits.size
    if (hit != null) assert.equal(fly.hits.size, hit)
  }
  assert.ok(
    row.every((o) => fly.hits.has(o)),
    'the row was bowled'
  )
  assert.ok(hit >= 3, 'before it went up: ' + hit)
})

test('GRAND SLAM! takes the place of the word, in the same shot', () => {
  const w = street()
  w.hit(foe(w), sweet)
  thaw(w)
  step(w, 5)
  assert.equal(w.pop(100, 100, 'GRAND SLAM!!', '#ffcf3f', { big: true }), null)
  assert.equal(shotWord(w), 'GRAND SLAM!')
  assert.deepEqual(words(w), [])
})

test('two bodies off one bat are one shot', () => {
  const w = street(),
    a = foe(w),
    b = foe(w, 36)
  w.hit(a, plain)
  w.hit(b, plain)
  assert.deepEqual(w.shot.victims, [a, b])
})

test('the held picture puts the batter over the body and the body over whoever is in front', () => {
  const w = street(),
    e = foe(w),
    o = foe(w, 34, { y: w.player.y + 6 })
  w.hit(e, sweet)
  const list = [
    [1, 'player', null, 'bat'],
    [2, 'body', e],
    [3, 'crowd', o],
    [4, 'shot', null, true],
  ]
  const order = () => inFront(w, list).map((it) => it[1])
  assert.deepEqual(order(), ['crowd', 'shot', 'body', 'player'])
  thaw(w)
  step(w)
  assert.deepEqual(order(), ['player', 'body', 'crowd', 'shot'], 'then the street has its own depth back')
})

test('the shot is no part of a save, and a save made in the middle of one resumes', () => {
  const w = street()
  w.hit(foe(w), sweet)
  const snap = JSON.parse(JSON.stringify(captureStreet(w)))
  assert.ok(!snap.records[0][1].some(([k]) => k === 'shot'))
  const run = Run.fromJSON ? Run.fromJSON(JSON.parse(JSON.stringify(w.run.toJSON()))) : w.run
  const back = restoreStreet(run, snap)
  assert.equal(darkOf(back), 0)
  assert.equal(shotWord(back), null)
  for (let i = 0; i < 90; i++) back.step(blankFrame())
})
