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
function alone(type, { stage = 5, char = 'danbi', dx = 60, elite = false } = {}) {
  const w = new StreetWorld(new Run({ stage, arcade: true, seed: 4, char }))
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

test('a charm that floors an armoured ghost in its recovery does not cost the batter her opening', () => {
  const blow = { dmg: 1, kind: 'proc', dir: 1, launch: [120, 160], noHooks: true }
  const open = {}
  for (const proc of [true, false]) {
    const { w, e } = alone('udu')
    Object.assign(e, { st: 'rec', t: 0.27, rec: 1.07, cd: -3 })
    w.hit(e, { ...blow, proc })
    assert.equal(e.st, 'air')
    until(w, () => e.st === 'move')
    // up again: how long until the next wind-up may start
    open[proc] = e.cd
    let free = 0
    for (; e.st === 'move' && free < 200; free++) run(w, 1)
    if (proc) assert.ok(free / 60 > 0.75, 'swung again after ' + (free / 60).toFixed(2) + ' s')
  }
  assert.ok(Math.abs(open.true - 0.8) < 0.02, 'owed ' + open.true)
  // her own finisher ends the opening by choice: nothing is owed
  assert.ok(open.false < 0)
  // and only once: the next get-up is an ordinary one
  const { w, e } = alone('udu')
  Object.assign(e, { st: 'rec', t: 0.27, rec: 1.07, cd: -3 })
  w.hit(e, { ...blow, proc: true })
  until(w, () => e.st === 'move')
  assert.equal(e.owed, 0)
  // a light one can be hit out of its wind-up, so its get-up stays as sharp as ever
  const light = alone('porter')
  Object.assign(light.e, { st: 'rec', t: 0.1, rec: 0.88, cd: -3 })
  light.w.hit(light.e, { ...blow, proc: true })
  until(light.w, () => light.e.st === 'move')
  assert.ok(!light.e.owed && light.e.cd < 0)
})

// See the wind-up a quarter of a second in, roll across the lanes, walk back and swing.
function dodgeAndPunish(type, char, charm, cap = 90) {
  const { w, p, e } = alone(type, { char, dx: 120, elite: true })
  w.director = () => {}
  p.hp = w.b.maxHp = 9999
  if (charm) w.b.has.add(charm)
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

test('reading an armoured ghost beats it, with the LEGION shadows in hand as well as without', () => {
  for (const type of ['udu', 'saseul', 'baekjeong', 'soribuk'])
    for (const char of ['danbi', 'gangsoe'])
      for (const charm of [null, 'legion']) {
        const s = dodgeAndPunish(type, char, charm)
        assert.ok(s < 90, [type, char, charm, s].join(' '))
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
