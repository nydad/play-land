// Reading pays more than mashing: the COUNTER on the flash, charms that answer deliberate verbs,
// throws that bowl the lane, the JUST return, the HOME RUN line drive and a gentler STAGE 1.
import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { blankFrame } from '../src/core/input.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { setCounter, FLASH_TIME, COUNTER_SET } from '../src/sim/marks.js'
import {
  dmgMul,
  deliberate,
  PLAIN,
  STREET,
  perfectDodge,
  reflect,
  kunai,
  onKill,
  wisp,
  flyHit,
} from '../src/sim/procs.js'
import { feedBall } from '../src/sim/ball.js'
import { impactDamage } from '../src/sim/damage.js'

const tap = { a: true, pa: true }

test('a COUNTER is a swing begun on the flash after standing still', () => {
  const p = { swingT: 10, stillFor: COUNTER_SET }
  assert.equal(setCounter(p, 10.08, 0.1), true)
  assert.equal(setCounter(p, 10.08, FLASH_TIME), false)
  // a casual tap every 27 frames leaves about 0.16 s between jabs: not still long enough
  assert.equal(setCounter({ swingT: 10, stillFor: 0.16 }, 10.08, 0.05), false)
  // walking in along the street and swinging is set, but not still
  assert.equal(setCounter({ swingT: 10, setFor: 1, stillFor: 0 }, 10.08, 0.05), false)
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
test('walking in along the street is no COUNTER; stepping lanes and swinging toward it is', () => {
  for (const walk of [true, false]) {
    const t = lab()
    const e = t.add(walk ? 70 : 36, 'saseul', { tell: 0.9, t: 0, hp: 400, max: 400 })
    for (let i = 0; i < 200 && e.tell - e.t > 0.17; i++) t.step(walk ? { x: 1 } : { y: i % 2 ? 1 : -1 })
    t.step({ ...tap, x: 1 })
    t.until(() => e.st !== 'tell', {}, 60)
    assert.equal(t.w.run.tally.counters || 0, walk ? 0 : 1)
  }
})

test('charms answer the batter: PLAIN off a plain hit, STREET off a deliberate one, in full on a boss', () => {
  const w = new StreetWorld(new Run({ seed: 3, char: 'danbi', arcade: true }))
  const regular = { def: {}, x: 0, y: 0 }
  const boss = { def: { boss: true }, x: 0, y: 0 }
  const lieutenant = { def: {}, bounty: true, x: 0, y: 0 }
  assert.ok(PLAIN < STREET && STREET < 1)
  assert.equal(dmgMul(w, regular, { kind: 'proc', plain: true }), PLAIN)
  assert.equal(dmgMul(w, regular, { kind: 'proc', plain: false }), STREET)
  // no `plain` at all: an item, a stove or the ball, not a charm
  assert.equal(dmgMul(w, regular, { kind: 'proc' }), 1)
  for (const plain of [true, false]) {
    assert.equal(dmgMul(w, boss, { kind: 'proc', plain }), 1)
    assert.equal(dmgMul(w, lieutenant, { kind: 'proc', plain }), 1)
  }
  w.arena = true
  assert.equal(dmgMul(w, regular, { kind: 'proc', plain: true }), 1)
  for (const info of [{ counter: true }, { precise: true }, { kind: 'charge' }, { kind: 'throw' }])
    assert.equal(deliberate({ kind: 'bat', ...info }), true)
  assert.equal(deliberate({ kind: 'bat', fin: true }), false)
})

test('a throw takes almost half of what is left and bowls everyone in the lane', () => {
  const { w, p, add, step, until } = lab('taejin')
  const held = add(18, 'talgwi', { st: 'move', cd: 10, hp: 200, max: 200 })
  // standing in the lane: the lift takes a few frames, and a walker would have stepped out of it
  const lane = [60, 95, 130].map((dx) =>
    add(dx, 'talgwi', { st: 'move', cd: 10, hp: 200, max: 200, speed: 0 })
  )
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

// the cut is made where the shot lands: a plain wisp is cut on a regular, never on a lieutenant
test('a plain wisp flies smaller and is cut on a street regular, not on a lieutenant', () => {
  const dealt = {}
  for (const bounty of [false, true])
    for (const plain of [false, true]) {
      const { w, add, step } = lab()
      const e = add(60, 'talgwi', { st: 'move', cd: 30, hp: 900, max: 900, bounty })
      wisp(w, e.x, e.y, 20, 20, plain)
      const s = w.shots.at(-1)
      assert.equal(s.plain, plain)
      assert.equal(s.r, plain ? 4 : 6)
      for (let i = 0; i < 90 && e.hp === e.max; i++) step()
      dealt[bounty + ':' + plain] = e.max - e.hp
    }
  const ratio = (b) => dealt[b + ':true'] / dealt[b + ':false']
  assert.ok(Math.abs(ratio(false) - PLAIN / STREET) < 0.02, JSON.stringify(dealt))
  assert.ok(Math.abs(ratio(true) - 1) < 0.02, JSON.stringify(dealt))
})

test('KUNAI off a string roll is plain; off a set roll or a JUST DODGE it is not', () => {
  for (const [rollSet, perfected, plain] of [
    [0, false, true],
    [1, false, false],
    [0, true, false],
  ]) {
    const { w, p } = lab()
    Object.assign(p, { rollSet, perfected })
    kunai(w, p)
    assert.deepEqual(
      w.shots.slice(-2).map((s) => s.plain),
      [plain, plain]
    )
  }
})

test('a kill keeps the plainness of what made it: WILL-O from a plain shot is plain', () => {
  for (const [info, plain] of [
    [{ kind: 'proc', plain: true }, true],
    [{ kind: 'proc' }, true],
    [{ kind: 'proc', plain: false }, false],
    [{ kind: 'bat', precise: true }, false],
    [{ kind: 'fly', breaks: true }, false],
  ]) {
    const { w, add } = lab()
    w.b.has.add('willo')
    const e = add(40, 'talgwi', { st: 'move', burn: 1 })
    onKill(w, e, info)
    const made = w.shots.filter((s) => s.kind === 'wisp')
    assert.equal(made.length, 3)
    assert.ok(
      made.every((s) => s.plain === plain),
      JSON.stringify(info)
    )
  }
})

// a clean opener: the first contact of a swing begun after standing set
test('a clean opener hits harder and wins back part of the amber; a mashed swing does neither', () => {
  const dealt = {}
  for (const set of [0, 1]) {
    const w = new StreetWorld(new Run({ char: 'danbi', seed: 3, arcade: true }))
    const p = w.player
    const e = w.spawn({ type: 'talgwi', side: 'R' })
    p.inv = 0
    w.frames = 11
    assert.equal(w.hurt(20, e), true)
    const hp = p.hp,
      claim = p.claim
    Object.assign(e, { st: 'move', x: p.x + 30, y: p.y, z: 0, inv: 0, hp: 500, max: 500, dir: -1 })
    p.setFor = set
    p.hitSet = new Set()
    assert.equal(w.hit(e, { dmg: 10, kind: 'bat', dir: 1 }), true)
    dealt[set] = e.max - e.hp
    assert.equal(p.hp > hp, set > 0)
    if (set) assert.ok(p.claim > 0 && p.claim < claim)
    // the next contact of the same swing is no opener
    p.hitSet.add(e)
    const hp2 = p.hp
    w.hit(e, { dmg: 10, kind: 'bat', dir: 1 })
    assert.equal(p.hp, hp2)
  }
  assert.ok(dealt[1] >= dealt[0] * 1.3, JSON.stringify(dealt))
})

test('a thrown body bowling one foe over is a DOUBLE; a HOME RUN that carries wins the amber', () => {
  for (const by of ['throw', 'bat']) {
    const { w, add } = lab()
    const flyer = add(30, 'talgwi', { st: 'air', z: 20, vx: 300, hp: 300, max: 300 })
    flyer.fly = { by, hits: new Set([flyer]), power: 22, owner: 'p' }
    const victim = add(50, 'talgwi', { st: 'move', hp: 300, max: 300 })
    flyHit(w, flyer, victim)
    assert.equal(w.stats.strike, by === 'throw' ? 1 : 0)
  }
  for (const homer of [false, true]) {
    const w = new StreetWorld(new Run({ char: 'danbi', seed: 3, arcade: true }))
    const p = w.player
    const flyer = w.spawn({ type: 'talgwi', side: 'R' })
    const victim = w.spawn({ type: 'talgwi', side: 'R' })
    p.inv = 0
    w.frames = 11
    assert.equal(w.hurt(20, flyer), true)
    const hp = p.hp
    Object.assign(flyer, { st: 'air', x: p.x + 40, y: p.y, z: 20, vx: 300, inv: 0, hp: 300, max: 300 })
    Object.assign(victim, { st: 'move', x: p.x + 60, y: p.y, z: 0, inv: 0, hp: 300, max: 300 })
    flyer.fly = { by: 'charge', clean: true, homer, hits: new Set([flyer]), owner: 'p' }
    flyHit(w, flyer, victim)
    assert.equal(p.hp > hp, homer)
  }
})

test('a roll keeps how long she stood set before it; a parried swing leaves her still', () => {
  const { w, p, step, until, add } = lab()
  for (let i = 0; i < 30; i++) step()
  step({ c: true, pc: true })
  assert.equal(p.st, 'dodge')
  assert.ok(p.rollSet >= 0.45, String(p.rollSet))
  until((p) => p.st === 'idle', {}, 90)
  p.dodges = w.b.dodges
  step(tap)
  until((p) => p.st === 'atk', {}, 10)
  // tapped through the swing: it cancels the recovery into a roll
  for (let i = 0; i < 40 && p.st !== 'dodge'; i++) step(i % 2 ? {} : { c: true, pc: true })
  assert.equal(p.st, 'dodge')
  assert.equal(p.rollSet, 0)
  // the parry: the bat bounces off, she stands still for the riposte, and a knockdown still bounces
  const e = add(30, 'geomgwi', { st: 'tell', kind: 'parry', tell: 0.6, t: 0.2 })
  p.st = 'atk'
  w.hit(e, { kind: 'bat', dmg: 9, dir: 1 })
  assert.ok(e.parried)
  assert.equal(p.parryBack, true)
  assert.ok(!p.bounced)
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
// a JUST pressed out of a swing (no set stance) is only the plain timed return
test('a JUST return mashed out of a string pays no JUST', () => {
  const dealt = {}
  for (const set of [true, false]) {
    const w = ballPlate()
    feedBall(w, { kind: 'bat', fin: true, dir: 1 })
    for (let i = 0; i < 140; i++) {
      const a = w.belt.orb
      if (a?.phase === 'back' && a.t >= 0.51) break
      w.step(blankFrame())
    }
    const e = w.spawn({ type: 'talgwi', side: 'R' })
    Object.assign(e, { st: 'move', x: 200, y: w.player.y, z: 0, inv: 0, hp: 500, max: 500, dir: -1, cd: 30 })
    if (!set) w.player.calmSince = w.time
    w.step({ ...blankFrame(), ...tap })
    for (let i = 0; i < 60 && w.belt.orb; i++) w.step(blankFrame())
    assert.equal(w.run.tally.golden || 0, 1)
    dealt[set] = e.max - e.hp
  }
  assert.ok(dealt.true >= dealt.false * 1.8, JSON.stringify(dealt))
})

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

// the wall takes a JUST return with a charm of the ball's school, never a late one
test('a late gold return never banks off the far wall, charm or not', () => {
  for (const just of [true, false]) {
    const w = ballPlate()
    w.b.schools.add('wind')
    feedBall(w, { kind: 'bat', fin: true, dir: 1 })
    for (let i = 0; i < 140; i++) {
      const a = w.belt.orb
      if (a?.phase === 'back' && a.t >= (just ? 0.51 : 0.72)) break
      w.step(blankFrame())
    }
    w.step({ ...blankFrame(), ...tap })
    for (let i = 0; i < 20 && w.belt.orb?.phase === 'back'; i++) w.step(blankFrame())
    assert.equal(w.belt.orb?.phase, 'gold')
    assert.equal(w.belt.orb.precise, just)
    assert.equal(!!w.belt.orb.bank, just)
    for (let i = 0; i < 160 && w.belt.orb; i++) w.step(blankFrame())
    assert.equal(w.run.tally.wallReturns || 0, just ? 1 : 0)
  }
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
