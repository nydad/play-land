// A street waits for its last ghost, so that ghost has to stay where a bat can reach it, and a
// batter who reads its attack has to get her turn. Both once looked like "an enemy off the floor".
import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { Bot } from '../src/sim/bot.js'
import { StreetWorld } from '../src/sim/street.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { fetchStrays, onFloor, STRAY_TIME } from '../src/sim/stray.js'
import { Footing } from './lib/footing.mjs'

// one ghost on an empty stretch of a street, with nothing else due
function alone(type, { stage = 5, char = 'danbi', dx = 60, elite = false, charm } = {}) {
  const night = new Run({ stage, arcade: true, seed: 4, char })
  if (charm === 'legion') night.duos.push(charm)
  else if (charm) night.charms.push({ id: charm, r: 0, lv: 1 })
  night.recompute()
  const w = new StreetWorld(night)
  w.phase = 'fight'
  w.wave = w.room.waves.length - 1
  for (const k of ['queue', 'enemies', 'shots', 'hazards', 'props', 'items']) w[k] = []
  w.landmark = w.play = w.trial = w.device = null
  const p = w.player
  p.x = w.cam.x + 200
  p.y = w.floor[0] + 42
  const e = spawnEnemy(w, type, p.x + dx, p.y, { elite })
  e.st = 'move'
  w.enemies.push(e)
  return { w, p, e }
}
const run = (w, n, frame = blankFrame) => {
  for (let i = 0; i < n; i++) w.step(frame())
}
const until = (w, ok, n = 600) => {
  for (let i = 0; i < n && !ok(); i++) w.step(blankFrame())
  assert.ok(ok())
}

// an armoured ghost caught 0.27 s into a recovery of 1.07, its attack clock long run out
const caught = (type = 'udu') => {
  const s = alone(type)
  Object.assign(s.e, { st: 'rec', t: 0.27, rec: 1.07, cd: -3 })
  return s
}
const blow = { dmg: 1, dir: 1, launch: [120, 160], noHooks: true }
const blast = { ...blow, kind: 'proc', proc: true, school: 'soul' }

test('a charm going off by itself does not throw an armoured ghost out of its recovery', () => {
  const { w, e } = caught()
  const hp = e.hp
  assert.ok(w.hit(e, blast))
  assert.ok(e.hp < hp, 'the blast still hurts')
  assert.deepEqual([e.st, e.t, e.z, !!e.owed], ['rec', 0.27, 0, false])
  // the one that would finish it lights it there all the same (sim/loaded.js)
  e.hp = 1
  w.hit(e, blast)
  assert.ok(!e.dead && e.loaded > 0 && e.st === 'hurt')
  // on its feet, or light, it is blown away as ever
  const up = caught()
  up.e.st = 'move'
  up.w.hit(up.e, blast)
  assert.equal(up.e.st, 'air')
  const light = caught('porter')
  light.w.hit(light.e, blast)
  assert.equal(light.e.st, 'air')
})

test('an armoured ghost floored in its recovery by something else gets up owing the rest of it', () => {
  const rise = (info, type) => {
    const { w, e } = caught(type)
    w.hit(e, { ...blow, ...info })
    assert.equal(e.st, 'air')
    until(w, () => e.st === 'move')
    // how long until the next wind-up may start, and how long it really took
    const owed = e.cd
    let n = 0
    for (; e.st === 'move' && n < 200; n++) run(w, 1)
    return { w, e, owed, free: n / 60 }
  }
  for (const kind of ['fly', 'item', 'proc']) {
    const { w, e, owed, free } = rise({ kind, proc: true })
    assert.ok(Math.abs(owed - 0.8) < 0.02, kind + ' owed ' + owed)
    assert.ok(free > 0.75, kind + ': swung again after ' + free.toFixed(2) + ' s')
    // only once: the next get-up is an ordinary one
    Object.assign(e, { st: 'getup', t: 0, cd: -3 })
    until(w, () => e.st === 'move')
    assert.ok(e.cd < 0)
  }
  // the batter's own blow spends the opening, whether or not the engine calls it a proc
  assert.ok(rise({ kind: 'bat', fin: true }).owed < 0)
  for (const kind of ['special', 'reflect', 'air', 'bat'])
    assert.ok(rise({ kind, proc: true }).owed < 0, kind)
  // a light one can be hit out of its wind-up, so its get-up stays as sharp as ever
  assert.ok(rise({ kind: 'fly', proc: true }, 'porter').owed < 0)
})

// See the wind-up a quarter of a second in, roll across the lanes, walk back and swing.
function dodgeAndPunish(type, char, charm, cap = 90) {
  const { w, p, e } = alone(type, { char, dx: 120, elite: true, charm })
  w.director = () => {}
  p.hp = w.b.maxHp = 9999
  let seen = 0,
    was = '',
    rolled = false,
    tap = -99
  for (let f = 0; f < 60 * cap; f++) {
    if (e.dead) return f / 60
    const i = blankFrame(),
      dx = e.x - p.x,
      dy = e.y - p.y
    if (e.st === 'tell' && was !== 'tell') {
      seen = f
      rolled = false
    }
    was = e.st
    if ((e.st === 'tell' && f - seen >= 15) || e.st === 'act') {
      if (!rolled && Math.abs(dy) < 40) {
        rolled = i.c = i.pc = true
        i.y = p.y < (w.floor[0] + w.floor[1]) / 2 ? 1 : -1
      }
    } else {
      if (Math.abs(dx) >= 46 || Math.sign(dx) !== p.dir) i.x = Math.sign(dx)
      if (Math.abs(dy) > 6) i.y = Math.sign(dy)
      const up = ['move', 'rec', 'hurt', 'air'].includes(e.st)
      if (up && Math.abs(dx) < 46 && Math.abs(dy) < 10 && f - tap >= 9) {
        i.a = i.pa = true
        tap = f
      }
    }
    w.step(i)
  }
  return Infinity
}

test('the shadows a roll leaves never cost the batter time on an armoured ghost', () => {
  for (const type of ['udu', 'saseul', 'baekjeong', 'soribuk', 'guard'])
    for (const char of ['danbi', 'gangsoe']) {
      const plain = dodgeAndPunish(type, char)
      assert.ok(plain < 90, [type, char, plain].join(' '))
      // AFTERIMAGE and SPLIT SOUL: one blast or two, a second after every roll
      for (const charm of ['soul_dodge', 'legion']) {
        const s = dodgeAndPunish(type, char, charm)
        assert.ok(s <= plain * 1.15, [type, char, charm, s, 'against', plain].join(' '))
      }
    }
})

test('nobody leaves the walkable floor in any of the six districts', () => {
  const seen = new Set()
  for (let stage = 0; stage < 6; stage++) {
    const char = ROSTER[stage % ROSTER.length]
    const w = new StreetWorld(new Run({ stage, arcade: true, seed: 11 + stage, char }))
    const bot = new Bot(stage % 2 ? 'expert' : 'average', 40 + stage)
    const footing = new Footing()
    for (let i = 0; i < 9000 && !w.result; i++) {
      w.step(bot.frame(w))
      w.sounds.length = 0
      if (w.player.st === 'dead' && w.player.t > 1.3) w.respawn()
      for (const e of w.enemies) if (!e.dead) seen.add(e.st)
      const [e] = footing.check(w)
      const at = [stage + 1, w.belt.index, w.frames, e?.type, e?.st, e?.x, e?.y, ...w.floor].join(' ')
      assert.ok(!e, at)
    }
    assert.equal(w.belt.strays, undefined)
  }
  for (const st of ['move', 'tell', 'act', 'rec', 'hurt', 'air', 'down', 'getup', 'grabbed'])
    assert.ok(seen.has(st), 'never saw ' + st)
})

test('a ghost no bat can reach drops back in and the street can clear', () => {
  const lose = {
    'off the back of the floor': (w, e) => (e.y = w.floor[0] - 172),
    'past the side': (w, e) => (e.x = w.right + 300),
    'up in the air': (w, e) => (e.z = 400),
    'nowhere at all': (w, e) => (e.x = e.y = NaN),
    hidden: (w, e) => (e.hidden = true),
    'let go but still held': (w, e) => (e.st = 'grabbed'),
    'stuck on its way in': (w, e) => Object.assign(e, { st: 'enter', x: w.left - 60 }),
  }
  for (const [name, put] of Object.entries(lose)) {
    const { w, e, p } = alone('talgwi', { stage: 1 })
    // whatever broke keeps breaking it, every frame, until the net takes over
    const net = () => w.belt.strays
    for (let i = 0; i < 60 * STRAY_TIME - 30; i++) {
      put(w, e)
      fetchStrays(w, 1 / 60)
    }
    assert.ok(!net(), name + ': too early')
    for (let i = 0; i < 60 && !net(); i++) {
      put(w, e)
      fetchStrays(w, 1 / 60)
    }
    assert.equal(net(), 1, name)
    assert.ok(e.z > 100 && Math.abs(e.x - p.x) >= 50, name + ': lands clear of her')
    until(w, () => e.st === 'move')
    assert.ok(w.targetable(e) && onFloor(w, e), name)
    assert.equal(w.tokens.melee, 0)
    w.hit(e, { dmg: 9999, kind: 'bat', dir: 1 })
    until(w, () => w.phase === 'go')
  }
})

test('the net leaves an ordinary fight alone, and a saved one counts on from the same place', () => {
  // a body in her hands, a boss out of sight, a coin runner: none is a stray
  const { w, p, e } = alone('talgwi', { stage: 1 })
  const others = ['jangseung', 'goldbag'].map((t) => spawnEnemy(w, t, p.x, p.y))
  for (const o of others) o.hidden = true
  w.enemies.push(...others)
  Object.assign(e, { st: 'grabbed' })
  p.grab = { e }
  for (let i = 0; i < 60 * STRAY_TIME * 2; i++) fetchStrays(w, 1 / 60)
  assert.equal(w.belt.strays, undefined)

  // a slow BRUTE walking in behind a batter who never stops running is late, not lost
  const late = alone('saseul', { stage: 2 })
  const b = late.e
  Object.assign(b, { st: 'enter', x: late.w.left - 150 })
  for (let i = 0; i < 60 * STRAY_TIME * 2; i++) {
    b.x += 0.9
    for (const side of ['left', 'right']) late.w[side] += 1.6
    fetchStrays(late.w, 1 / 60)
  }
  assert.ok(b.x < late.w.left - 150, 'left well behind')
  assert.equal(late.w.belt.strays, undefined)

  const live = alone('talgwi', { stage: 1 }).w
  live.enemies[0].hidden = true
  run(live, 60 * 5)
  const saved = JSON.parse(JSON.stringify({ run: live.run, at: captureStreet(live) }))
  const loaded = restoreStreet(Run.fromJSON(saved.run), saved.at)
  for (let i = 0; i < 60 * STRAY_TIME; i++) {
    live.step(blankFrame())
    loaded.step(blankFrame())
    const [a, b] = [live, loaded].map((o) => [o.belt.strays, ...o.enemies.flatMap((f) => [f.x, f.y, f.z])])
    assert.deepEqual(b, a)
  }
  assert.equal(live.belt.strays, 1)
})
