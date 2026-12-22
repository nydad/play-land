// The moments that have to land: a boss walking in and going down, a named foe's K.O., the three
// weights of a hit on the batter, a body meeting the floor, and one sound for each of them.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { World, LEFT } from '../src/sim/world.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { STAGES } from '../src/data/stages.js'
import { slotOf } from '../src/view/hudplan.js'
import { lab } from './lib/lab.mjs'

const names = (w) => w.sounds.map(([n]) => n)
// one live frame, and what it asked to hear
const frame = (w, f = {}) => {
  w.sounds.length = 0
  w.step({ ...blankFrame(), ...f })
  return names(w)
}
// the street at the door of its boss, the frame before it walks in
function door(stage, char = 'danbi') {
  const w = new StreetWorld(new Run({ stage, seed: 37, char, arcade: true }))
  const r = w.blocks.at(-1)
  w.cam.x = r.at
  w.left = w.cam.x + LEFT
  w.right = w.cam.x + VW - LEFT
  w.player.x = w.left + 57
  w.props = []
  w.enterBlock(r.index)
  return w
}
// the boss on its feet beside her with one hit left, no move under way
function ripe(stage) {
  const w = door(stage)
  for (let i = 0; i < 200 && w.boss?.st !== 'move'; i++) w.step(blankFrame())
  const e = w.boss,
    p = w.player
  Object.assign(e, { hp: 1, phase: 3, moveCd: 9, x: p.x + 46, y: p.y, dir: -1 })
  Object.assign(p, { dir: 1, st: 'idle', inv: 0 })
  w.banner = null
  return w
}

test('every boss walks in under the tape, is named as it plants, and cannot be fought before that', () => {
  for (let stage = 0; stage < STAGES.length; stage++) {
    const w = door(stage)
    w.player.hp = 60
    let open = 0,
      planted = 0,
      named = 0
    const heard = []
    for (let f = 1; f <= 130 && !open; f++) {
      heard.push(...frame(w))
      const e = w.boss
      if (!planted && !(w.belt.warning > 0)) {
        planted = f
        assert.ok(w.targetable(e) === false && e.st === 'enter', 'still walking in under the tape')
      }
      if (!named && w.banner) named = f
      if (w.targetable(e)) open = f
      else {
        assert.equal(e.mv, null, 'no move before the fight')
        const hp = e.hp
        assert.equal(w.hit(e, { dmg: 50, kind: 'charge', crit: true }), false)
        assert.equal(e.hp, hp)
      }
    }
    const id = 'stage ' + (stage + 1)
    // about a second and a half from the alarm to the first swing, the same for a slow walker
    assert.ok(open >= 85 && open <= 100, id + ' opens at frame ' + open)
    assert.ok(named >= planted && named <= planted + 2, id + ' is named as it plants')
    assert.equal(w.banner.text, stage === 5 ? 'FINAL BOSS' : 'BOSS')
    assert.ok(w.banner.sub.startsWith(w.boss.def.en))
    assert.ok(heard.includes('stomp'))
    assert.equal(w.stats.hurt, 0)
  }
})

test('the entrance picks up where it was after a reload', () => {
  const w = door(2)
  for (let i = 0; i < 40; i++) w.step(blankFrame())
  const d = JSON.parse(JSON.stringify({ r: w.run, s: captureStreet(w) }))
  const u = restoreStreet(Run.fromJSON(d.r), d.s)
  const opens = (s) => {
    let n = 0
    while (!s.targetable(s.boss) && n++ < 200) s.step(blankFrame())
    return n
  }
  const left = w.belt.warning
  assert.ok(left > 0 && Math.abs(u.belt.warning - left) < 1e-9)
  assert.equal(opens(u), opens(w))
})

test('a boss K.O. is held, falls in slow motion, blows apart, and still reaches STAGE CLEAR in under four seconds', () => {
  for (const stage of [0, 2, 4, 5]) {
    const w = ripe(stage),
      e = w.boss
    let f = 0
    while (!e.dead && f++ < 30) frame(w, f === 1 ? { a: true, pa: true } : {})
    assert.ok(e.dead)
    const id = 'stage ' + (stage + 1)
    assert.ok(names(w).includes('bossdown') && !names(w).includes('burst'), id)
    // (it was on its feet and guarding: the last blow does not say so)
    assert.ok(!names(w).includes('clank') && !w.fx.some((f) => f.text === 'GUARD' && f.t < f.life), id)
    assert.ok(w.hitstop >= 20, id + ' holds the blow')
    assert.equal(w.banner, null, 'the blow is seen before the word')
    const flash = w.flash
    let frozen = 0,
      slow = 0,
      landed = 0,
      blasts = 0,
      end = 0,
      word = 0
    const at = []
    for (let i = 1; i <= 260 && !end; i++) {
      const s = frame(w)
      if (w.hitstop > 0) frozen++
      else if (w.slow > 0) slow++
      if (i === 18) assert.ok(w.flash < flash / 2, 'the flash clears off the held picture')
      if (w.banner?.text === 'K.O.' && !word) word = i
      if (s.includes('heavy') && !landed) landed = i
      blasts += s.filter((n) => n === 'blast').length
      if (s.includes('burst')) at.push(i)
      if (w.result) end = i
    }
    assert.ok(frozen >= 18, id + ' frozen ' + frozen)
    assert.ok(slow >= 80, id + ' slow ' + slow + ', not cut by the room clearing')
    assert.ok(word > 0 && word < 30, id + ' K.O. at ' + word)
    // the body reaches the floor as the slow motion ends
    assert.ok(Math.abs(landed - (frozen + slow)) < 8, id + ' lands at ' + landed)
    assert.ok(blasts >= 8 && blasts <= 12, id + ' blasts ' + blasts)
    assert.equal(at.length, 1, id + ' one last big one')
    assert.ok(at[0] > landed && at[0] < end, id)
    assert.ok(end > 180 && end < 240, id + ' STAGE CLEAR at ' + end)
  }
})

test('a boss K.O. slows the whole picture, and nothing stops it again; a street K.O. leaves her her speed', () => {
  // how far she runs in ten live frames
  const run = (w) => {
    while (w.hitstop > 0) w.step(blankFrame())
    const x = w.player.x
    for (let i = 0; i < 10; i++) w.step({ ...blankFrame(), x: -1 })
    return x - w.player.x
  }
  const w = ripe(2)
  w.player.x += 120
  w.boss.x += 120
  w.fx = []
  w.pop(w.player.x, 100, 'WORD', '#ffffff', { life: 1 })
  w.kill(w.boss, { dir: 1 })
  const slowed = run(w)
  assert.ok(w.lastBoss && w.slow > 1)
  assert.ok(w.fx.find((f) => f.text === 'WORD').t < 0.06, 'what is in the air slows with her')
  // the same ten frames on a street slowed by a HOME RUN
  const s = lab().w
  s.slow = 0.6
  s.player.x += 60
  const free = run(s)
  assert.ok(slowed < free * 0.4 && slowed > free * 0.2, slowed + ' against ' + free)
  // a jar she kicks over on the way does not hold it, and neither does one at full speed after
  for (let i = 0; i < 120; i++) {
    const t = w.boss.t
    w.hitstop = 5
    w.step(blankFrame())
    assert.ok(w.boss.t > t || w.boss.gone, 'frame ' + i)
  }
})

test('STAGE CLEAR does not wait on coins slowed with the rest', () => {
  for (const at of [LEFT + 4, VW - LEFT - 4]) {
    const w = ripe(1)
    for (let i = 0; i < 6; i++) w.drop(w.cam.x + at, w.player.y + (i % 2 ? 14 : -14), 'coins')
    w.kill(w.boss, { dir: 1 })
    let f = 0
    while (!w.result && f++ < 400) w.step(blankFrame())
    assert.ok(f < 240, 'opens at ' + f)
    assert.equal(w.pickups.length, 0)
  }
})

test("the boss's slot in the top bar holds from the fight to STAGE CLEAR", () => {
  const w = ripe(0)
  w.kill(w.boss, { dir: 1 })
  for (let i = 0; i < 400 && !w.result; i++) {
    w.step(blankFrame())
    assert.equal(slotOf(w)?.e, w.boss, 'frame ' + i)
  }
  assert.equal(w.result, 'clear')
})

test('a blow is held on the pose of who took it, from the first frame', () => {
  for (const char of ['danbi', 'taejin', 'sori', 'gangsoe']) {
    for (const [name, busy] of [
      ['standing', () => {}],
      ['walking', (step) => [1, 2, 3, 4].forEach(() => step({ x: 1 }))],
      ['in a swing', (step) => (step({ a: true, pa: true }), step(), step())],
    ]) {
      for (const [hp, o] of [
        [100, {}],
        [100, { down: true }],
        [3, {}],
      ]) {
        const { w, p, step } = lab(char)
        busy(step)
        Object.assign(p, { hp, inv: 0 })
        assert.equal(w.hurt(5, null, { dir: -1, ...o }), true)
        assert.equal(p.frame, 13, char + ' ' + name + ' ' + p.st)
        while (w.hitstop > 0) {
          step()
          assert.equal(p.frame, 13)
        }
      }
    }
  }
  // and a ghost's: reeling, knocked up, or going down for good, whatever it was winding up
  for (const [info, hp, frame] of [
    [{ dmg: 2, kind: 'bat' }, 200, 1],
    [{ dmg: 2, kind: 'bat', launch: [40, 200] }, 200, 2],
    [{ dmg: 9, kind: 'bat' }, 1, 2],
  ]) {
    const { w, add } = lab()
    const e = add(34, 'talgwi', { hp })
    w.hit(e, { dir: 1, ...info })
    assert.equal(e.frame, e.def.hit[frame])
  }
  const { w, add } = lab()
  const e = add(34, 'saseul', { hp: 1, bounty: { en: 'SASEUL', kr: '사슬귀', sig: 'spin' }, elite: true })
  w.hit(e, { dmg: 5, kind: 'bat', dir: 1 })
  assert.ok(e.dead && w.hitstop >= 12)
  assert.equal(e.frame, e.def.hit[2])
})

test('a BOUNTY and a MID BOSS go down heavier than a street ghost', () => {
  const fall = (opts) => {
    const { w, add } = lab()
    const e = add(34, 'saseul', { st: 'move', cd: 9, hp: 1, elite: !!opts, ...opts })
    w.sounds.length = 0
    w.hit(e, { dmg: 5, kind: 'bat', dir: 1 })
    assert.ok(e.dead)
    const out = { stop: w.hitstop, slow: w.slow, heard: w.sounds.slice(), shake: 0, land: null }
    for (let i = 0; i < 200 && e.st !== 'dead'; i++) {
      w.sounds.length = 0
      w.shake = 0
      w.step(blankFrame())
      if (e.st === 'dead') {
        out.land = w.sounds.find(([n]) => n === 'thud')
        out.shake = w.shake
      }
    }
    return out
  }
  const mob = fall()
  const face = { en: 'SASEUL', kr: '사슬귀', sig: 'spin' }
  const lord = fall({ bounty: face })
  const mid = fall({ bounty: face, mid: true })
  assert.ok(mob.stop <= 5 && mob.slow === 0)
  assert.ok(lord.stop >= 12 && lord.slow >= 0.3)
  assert.ok(mid.stop > lord.stop && mid.slow > lord.slow)
  const heard = (r) => r.heard.map(([n]) => n)
  assert.ok(heard(mob).includes('die') && !heard(mob).includes('middown'))
  assert.ok(!heard(lord).includes('die') && heard(lord).includes('middown'))
  // the BOUNTY's horn is the higher one
  const pitch = (r) => r.heard.find(([n]) => n === 'middown')[1].pitch
  assert.ok(pitch(lord) > pitch(mid))
  // and the floor feels a named body come down
  assert.ok(mob.land && lord.land && lord.shake >= 6 && mob.shake < 3)
})

test('a poke, a knockdown and her own K.O. each weigh more than the last', () => {
  const take = (hp, dmg, o = {}, poise = 0) => {
    const { w, p } = lab()
    p.hp = hp
    p.poise = poise
    w.sounds.length = 0
    assert.equal(w.hurt(dmg, null, { dir: -1, ...o }), true)
    return {
      w,
      p,
      stop: w.hitstop,
      shake: w.shake,
      slow: w.slow,
      heard: w.sounds.map(([n, q]) => [n, !!q?.heavy]),
    }
  }
  const poke = take(100, 3),
    down = take(100, 3, { down: true }),
    third = take(100, 3, {}, 2),
    big = take(100, 40),
    ko = take(4, 30)
  assert.deepEqual([poke.stop, poke.shake, poke.slow], [4, 6, 0])
  assert.deepEqual(poke.heard, [['hurt', false]])
  for (const r of [down, third, big]) {
    assert.deepEqual([r.stop, r.shake, r.slow], [7, 8, 0])
    assert.deepEqual(r.heard, [['hurt', true]])
  }
  assert.equal(third.p.st, 'knock', 'the third hit in a row is the one that puts her down')
  assert.equal(ko.stop, 15)
  assert.ok(ko.slow >= 0.4)
  assert.deepEqual(ko.heard, [['beaten', true]])
  // she falls in that slow motion: a third of the way a knockdown gets in the same live frames
  const rise = (r) => {
    while (r.w.hitstop > 0) r.w.step(blankFrame())
    for (let i = 0; i < 6; i++) r.w.step(blankFrame())
    return Math.abs(r.p.x - 155)
  }
  assert.ok(rise(ko) < rise(take(100, 3, { down: true, kb: 180 })) * 0.5)
})

test('a body is heard on the floor once per flight, whether it bounces or not', () => {
  // vz -> bounces or not; a heavy ghost lands deeper
  for (const [type, vz, deep] of [
    ['talgwi', 160, false],
    ['talgwi', 420, false],
    ['saseul', 160, true],
  ]) {
    for (const dead of [true, false]) {
      const { w, add } = lab()
      const e = add(60, type, { st: 'air', z: 1, vz, vx: 90, dead, hp: dead ? 0 : 200, t: 0 })
      w.sounds.length = 0
      let up = 0
      while (e.st === 'air' && up++ < 200) w.step(blankFrame())
      const thuds = w.sounds.filter(([n]) => n === 'thud')
      const id = [type, vz, dead].join(' ')
      assert.equal(thuds.length, 1, id)
      assert.equal(!!(thuds[0][1]?.pitch < 1), deep, id)
      assert.ok(
        w.fx.some((f) => f.type === 'dust'),
        id
      )
    }
  }
  // hit again after a bounce it is a new flight, and lands again
  const { w, add } = lab()
  const e = add(60, 'talgwi', { st: 'air', z: 1, vz: -300, vx: 0, t: 0 })
  w.sounds.length = 0
  w.step(blankFrame())
  assert.equal(names(w).filter((n) => n === 'thud').length, 1)
  w.hit(e, { dmg: 2, kind: 'bat', dir: 1, launch: [40, 160] })
  for (let i = 0; i < 200 && e.st === 'air'; i++) w.step(blankFrame())
  assert.equal(names(w).filter((n) => n === 'thud').length, 2)
})

test('a ghost is heard swinging whether it lands or not, and a miss never sounds like a hit', () => {
  for (const [type, sound] of [
    ['talgwi', 'foeswing'],
    ['saseul', 'slam'],
  ]) {
    const { w, p, add } = lab()
    add(30, type, { st: 'tell', kind: 'melee', t: 0, tell: 0.1, dir: -1 })
    // out of its reach, on another line
    p.y = w.floor[0] + 2
    w.enemies[0].y = w.floor[1] - 4
    w.sounds.length = 0
    for (let i = 0; i < 20; i++) w.step(blankFrame())
    assert.equal(names(w).filter((n) => n === sound).length, 1, type)
    assert.ok(!names(w).includes('heavy') && !names(w).includes('hurt'), type + ': ' + names(w))
  }
  // a boss's plain strikes too (JANGSEUNG's punch)
  const w = door(0)
  while (w.boss?.st !== 'move') w.step(blankFrame())
  w.boss.mv = { id: 'punch', step: 0, t: 0, hit: false, hurt0: 0 }
  w.boss.st = 'mv'
  w.sounds.length = 0
  for (let i = 0; i < 90 && w.boss.mv; i++) w.step(blankFrame())
  assert.equal(names(w).filter((n) => n === 'foeswing').length, 1)
})

test('one sound for one event: COUNTER, SWEET SPOT, HOME RUN and a grab each have their own', () => {
  // COUNTER: her crack and its own stab, not the JUST DODGE chime
  let hit = []
  for (let press = 0; press < 24 && !hit.length; press += 2) {
    const c = lab()
    const e = c.add(32, 'talgwi', { kind: 'melee', tell: 99 })
    c.step()
    for (let i = 0; i < 30; i++) c.step()
    Object.assign(e, { st: 'tell', t: 0, tell: 0.4 })
    for (let i = 0; i < 40 && e.st === 'tell' && !hit.length; i++) {
      c.w.sounds.length = 0
      c.step(i === press ? { a: true, pa: true } : {})
      if (names(c.w).includes('counter')) hit = names(c.w)
    }
  }
  assert.ok(hit.includes('crack'), hit.join(' '))
  for (const n of ['just', 'crit', 'knuckle']) assert.ok(!hit.includes(n), n)
  // the SWEET SPOT: the clean crack alone (an elite takes it standing), and under a HOME RUN once
  for (const [hp, want] of [
    [400, 'sweetcrack'],
    [5, 'homerun'],
  ]) {
    const { w, add } = lab()
    const foe = add(34, 'talgwi', { st: 'move', cd: 9, hp, elite: hp > 5 })
    w.sounds.length = 0
    w.hit(foe, { dmg: 40, kind: 'charge', crit: true, fin: true, homer: true, dir: 1, launch: [300, 200] })
    const s = names(w)
    assert.ok(s.includes(want), s.join(' '))
    assert.equal(s.filter((n) => /crack|homerun|crit|just|die/.test(n)).length, 1, s.join(' '))
    if (want === 'homerun') assert.equal(w.sounds.find(([n]) => n === 'homerun')[1].sweet, true)
  }
  // a grab is a grab, whoever it is
  const g = lab()
  g.add(16, 'talgwi', { st: 'move', cd: 9, speed: 0, t: 0 })
  g.w.sounds.length = 0
  g.until((p) => p.st === 'grab', { x: 1 })
  assert.ok(names(g.w).includes('grab') && !names(g.w).includes('pickup'))
})

test('the old boss rooms keep their own entrance and clear', () => {
  const run = new Run({ seed: 5, char: 'danbi' })
  run.stage = 1
  const w = new World(run, { kind: 'boss', stage: 1, seed: 7, waves: [{ list: [{ type: 'dueok' }] }] })
  for (let i = 0; i < 400 && w.boss?.st !== 'move'; i++) w.step(blankFrame())
  assert.equal(w.boss.st, 'move')
  assert.ok(!w.boss.planted && w.banner?.text !== 'BOSS')
  const o = spawnEnemy(w, 'talgwi', w.player.x + 60, w.player.y)
  w.enemies.push(o)
  w.kill(w.boss, { dir: 1 })
  assert.ok(o.dead)
  let f = 0
  while (!w.result && f++ < 600) w.step(blankFrame())
  assert.ok(f > 180 && f < 260, 'clears at ' + f)
})

test('each batter has a voice on the bat: GANGSOE lower, SORI higher', () => {
  const pitch = (char) => {
    const { w, add } = lab(char)
    const e = add(30, 'talgwi', { st: 'move', cd: 9 })
    w.sounds.length = 0
    w.hit(e, { dmg: 5, kind: 'bat', dir: 1, atk: { sound: 'knuckle' } })
    return w.sounds.find(([n]) => n === 'knuckle')[1].pitch
  }
  assert.ok(pitch('gangsoe') < pitch('danbi') * 0.9 && pitch('sori') > pitch('danbi') * 1.05)
  assert.ok(Math.abs(pitch('taejin') - pitch('danbi')) < 0.07)
})
