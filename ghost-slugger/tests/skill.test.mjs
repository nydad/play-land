// Reading pays more than mashing: the COUNTER on the flash, charms that answer deliberate verbs,
// throws that bowl the lane, the JUST return, the HOME RUN line drive and a gentler STAGE 1.
import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { blankFrame } from '../src/core/input.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { setCounter, FLASH_TIME, COUNTER_SET } from '../src/sim/marks.js'
import { dmgMul, deliberate, PLAIN, perfectDodge, reflect } from '../src/sim/procs.js'
import { feedBall } from '../src/sim/ball.js'
import { impactDamage } from '../src/sim/damage.js'

const tap = { a: true, pa: true }

test('a COUNTER is a swing begun on the flash from a set stance', () => {
  const p = { swingT: 10, setFor: COUNTER_SET }
  assert.equal(setCounter(p, 10.08, 0.1), true)
  assert.equal(setCounter(p, 10.08, FLASH_TIME), false)
  assert.equal(setCounter({ swingT: 10, setFor: 0.05 }, 10.08, 0.05), false)
  assert.equal(setCounter({}, 10, 0.05), false)
})

// a heavy's wind-up shrugs off a plain swing: the string trades, the set swing breaks it
function windUp(char = 'danbi') {
  const t = lab(char)
  const e = t.add(36, 'saseul', { tell: 0.7, t: 0, hp: 400, max: 400 })
  return { ...t, e }
}
test('a swing started on the flash counters a heavy and sends it down the lane', () => {
  const { w, e, step, until } = windUp()
  until(() => e.tell - e.t <= 0.17)
  step(tap)
  until(() => e.st !== 'tell')
  assert.equal(w.run.tally.counters, 1)
  assert.equal(e.st, 'air')
  assert.ok(e.fly?.clean)
  assert.equal(w.stats.hurt, 0)
})
test('a string mashed through the same wind-up only trades blows', () => {
  const { w, e, step, until } = windUp()
  // the first jab lands early on the armour, the second starts on the flash but out of the string
  until(() => e.tell - e.t <= 0.17 + 10 / 60)
  step(tap)
  for (let i = 0; i < 12 && e.st === 'tell'; i++) step(i === 7 ? tap : {})
  until(() => e.st !== 'tell', {}, 60)
  assert.equal(w.run.tally.counters || 0, 0)
})

test('charms answer the batter: plain hits set them off at PLAIN on a street regular', () => {
  const w = new StreetWorld(new Run({ seed: 3, char: 'danbi', arcade: true }))
  const regular = { def: {}, x: 0, y: 0 }
  const boss = { def: { boss: true }, x: 0, y: 0 }
  const lieutenant = { def: {}, bounty: true, x: 0, y: 0 }
  assert.equal(dmgMul(w, regular, { kind: 'proc', plain: true }), PLAIN)
  assert.equal(dmgMul(w, regular, { kind: 'proc' }), 1)
  assert.equal(dmgMul(w, boss, { kind: 'proc', plain: true }), 1)
  assert.equal(dmgMul(w, lieutenant, { kind: 'proc', plain: true }), 1)
  w.arena = true
  assert.equal(dmgMul(w, regular, { kind: 'proc', plain: true }), 1)
  for (const info of [{ counter: true }, { precise: true }, { kind: 'charge' }, { kind: 'throw' }])
    assert.equal(deliberate({ kind: 'bat', ...info }), true)
  assert.equal(deliberate({ kind: 'bat', fin: true }), false)
})

test('a throw takes almost half of what is left and bowls everyone in the lane', () => {
  const { w, p, add, step, until } = lab('taejin')
  const held = add(18, 'talgwi', { st: 'move', cd: 10, hp: 200, max: 200 })
  const lane = [60, 95, 130].map((dx) => add(dx, 'talgwi', { st: 'move', cd: 10, hp: 200, max: 200 }))
  until((p) => p.st === 'grab', { x: 1 })
  const score = w.run.score
  step({ ...tap, x: 1 })
  until(() => held.st === 'air', {}, 90)
  assert.ok(held.max - held.hp >= 80, 'throw bite ' + (held.max - held.hp))
  assert.ok(w.run.score - score >= 300)
  for (let i = 0; i < 90; i++) step()
  assert.ok(
    lane.every((e) => e.hp < e.max),
    'bowled ' + lane.map((e) => e.max - e.hp)
  )
  assert.ok(p.hp > 0)
})

function ballPlate() {
  const run = new Run({ seed: 1, char: 'danbi', arcade: true })
  run.stitches = { first: 'wind', levels: { wind: 1 }, roads: [] }
  const w = new StreetWorld(run)
  Object.assign(w, { frames: 10, wave: 2, phase: 'fight', enemies: [], props: [], landmark: null })
  w.queue = [{ type: 'talgwi', side: 'R', delay: 99 }]
  Object.assign(w.player, { st: 'idle', dir: 1, x: 133 })
  return w
}
test('a JUST return hits over twice as hard as a late one and floors the line', () => {
  const dealt = {}
  for (const just of [true, false]) {
    const w = ballPlate()
    feedBall(w, { kind: 'bat', fin: true, dir: 1 })
    for (let i = 0; i < 140; i++) {
      const a = w.belt.orb
      if (a?.phase === 'back' && a.t >= (just ? 0.51 : 0.72)) break
      w.step(blankFrame())
    }
    const e = w.spawn({ type: 'talgwi', side: 'R' })
    Object.assign(e, { st: 'move', x: 200, y: w.player.y, z: 0, inv: 0, hp: 500, max: 500, dir: -1, cd: 30 })
    w.step({ ...blankFrame(), ...tap })
    for (let i = 0; i < 60 && w.belt.orb; i++) w.step(blankFrame())
    assert.equal(w.run.tally.golden || 0, just ? 1 : 0)
    dealt[just] = e.max - e.hp
    if (just) assert.ok(e.st === 'air' || e.st === 'down', e.st)
  }
  assert.ok(dealt.true >= dealt.false * 2, JSON.stringify(dealt))
})

test('a HOME RUN sends its bodies off as clean line drives', () => {
  const { w, p, add, step, until } = lab('taejin')
  const e = add(40, 'talgwi', { st: 'move', cd: 30, hp: 400, max: 400 })
  step({ a: true, pa: true })
  until((p) => p.st === 'charge', { a: true }, 40)
  until((p) => p.chargeLvl === 2, { a: true }, 90)
  step({ ra: true })
  until(() => e.st === 'air', {}, 40)
  assert.ok(e.fly?.clean && e.fly.homer)
  assert.equal(p.atk?.homer, true)
})

test('on STAGE 1 a street foe staggers the batter; a lieutenant, the boss and STAGE 2 floor her', () => {
  for (const stage of [0, 1]) {
    const run = new Run({ seed: 5, char: 'danbi', arcade: true })
    run.stage = stage
    const w = new StreetWorld(run)
    for (const def of [{}, { heavy: true }]) {
      const o = { down: true, dir: 1 }
      impactDamage(w, 12, { def, dmgMul: 1 }, o)
      assert.equal(o.down, stage > 0)
    }
    const lieutenant = { down: true }
    impactDamage(w, 12, { def: { heavy: true }, bounty: true, dmgMul: 1 }, lieutenant)
    assert.equal(lieutenant.down, true)
    const boss = { down: true }
    impactDamage(w, 12, { def: { boss: true }, dmgMul: 1 }, boss)
    assert.equal(boss.down, true)
  }
})

// the amber section comes back for a roll or a JUST HIT made from a set stance, not out of a string
test('a JUST DODGE or a JUST HIT rallies only from a set stance', () => {
  for (const verb of ['dodge', 'reflect']) {
    for (const set of [0, 1]) {
      const w = new StreetWorld(new Run({ char: 'danbi', seed: 3, arcade: true }))
      const p = w.player
      const e = w.spawn({ type: 'talgwi', side: 'R' })
      p.inv = 0
      w.frames = 11
      assert.equal(w.hurt(10, e), true)
      const hp = p.hp
      assert.ok(p.claim > 0)
      p.st = 'dodge'
      if (verb === 'dodge') {
        p.rollSet = set
        perfectDodge(w, e)
      } else {
        p.setFor = set
        reflect(w, { kind: 'lob', x: p.x + 20, y: p.y, z: 30, vx: -200, dmg: 10 }, p, true)
      }
      assert.equal(p.hp > hp, set > 0, verb + ' set ' + set)
    }
  }
})

test('a spike rallies on a juggled body only when it is pressed on the beat', () => {
  for (const precise of [false, true]) {
    const w = new StreetWorld(new Run({ char: 'danbi', seed: 3, arcade: true }))
    const p = w.player
    const e = w.spawn({ type: 'talgwi', side: 'R' })
    p.inv = 0
    w.frames = 11
    assert.equal(w.hurt(10, e), true)
    const hp = p.hp
    Object.assign(e, { st: 'air', x: p.x + 20, y: p.y, z: 30, vz: 0, inv: 0, hp: 500, max: 500 })
    assert.equal(w.hit(e, { dmg: 5, kind: 'air', spike: true, precise, dir: 1, launch: [60, 0] }), true)
    assert.equal(p.hp > hp, precise)
  }
})
