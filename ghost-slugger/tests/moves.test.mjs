// What the bat, the hands and the feet do on the frame that counts: the ball return and a shot
// batted back are a level swing, a throw leaves the hands on the release frame, TAEJIN's jump
// swing meets the ghost under him, an early DODGE is kept, and the coin runner runs ahead.
import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { LEFT } from '../src/sim/world.js'
import { VW } from '../src/core/util.js'
import { barrel } from '../src/sim/techniques.js'
import { CHASE } from '../src/sim/crew.js'
import { ahead } from '../src/sim/path.js'
import { hit } from './lib/moves.mjs'

const tap = { a: true, pa: true }

// a ball on its way back to a batter standing on the mark
function pitch(w, p, dir = 1) {
  const x = p.x + dir * 150
  w.belt.orb = {
    land: { x: p.x + dir * 24, y: p.y },
    curve: false,
    phase: 'back',
    t: 0.5,
    dir,
    x,
    y: p.y,
    z: 33,
    from: { x, y: p.y },
    start: w.frames,
    hits: new Set(),
    echoes: [],
    levels: { fire: 1 },
    color: '#ff8844',
  }
  return w.belt.orb
}
const sparks = (w) => w.fx.filter((f) => f.type === 'spark')
const soundsIn = (w, names) => w.sounds.map(([n]) => n).filter((n) => names.includes(n))

for (const char of ROSTER)
  for (const dir of [1, -1]) {
    test(char + ' returns the ball with the bat, off the barrel, facing ' + dir, () => {
      const { w, p, step, until, add } = lab(char, dir)
      const a = pitch(w, p, dir)
      // in her face, nearer than the barrel: still on the ball's line
      const e = add(18, 'talgwi', { st: 'move', cd: 9, speed: 0, hp: 900, max: 900 })
      step(tap)
      assert.equal(p.frame, 'K13', 'the bat goes back, not the fist')
      until(() => a.phase === 'gold')
      assert.equal(p.frame, 'K14')
      const [ax, az] = barrel(p)
      assert.ok(Math.abs((a.x - p.x) * dir - ax) < 3, 'ball on the barrel ' + (a.x - p.x) * dir)
      assert.ok(Math.abs(a.z - az) < 3)
      const s = sparks(w).find((f) => f.color === '#ffe567')
      assert.ok(Math.abs((s.x - p.x) * dir - ax) < 1 && s.z === az)
      assert.deepEqual(soundsIn(w, ['knuckle']), [])
      for (let i = 0; i < 20; i++) step()
      assert.ok(a.hits.has(e) || e.hp < e.max - 20, 'the ghost in her face takes the ball')
      assert.ok(a.z <= 36.5, 'and it levels out on the way')
    })
  }

test('a jab with nothing to bat stays a jab; an enemy shot coming in gets the bat', () => {
  for (const char of ROSTER) {
    const { w, p, step, until } = lab(char)
    step(tap)
    until(() => p.frame === 'B2')
    const t = lab(char)
    const shot = {
      owner: 'e',
      kind: 'knife',
      from: t.add(200, 'mackerel', { st: 'move', cd: 9, speed: 0 }),
      x: t.p.x + 66,
      y: t.p.y,
      z: 30,
      vx: -208,
      vy: 0,
      vz: 0,
      r: 6,
      dmg: 8,
      life: 3,
      turn: 0,
      reflect: true,
      color: '#fff',
    }
    t.w.shots = [shot]
    t.step(tap)
    assert.equal(t.p.frame, 'K13', char)
    t.until(() => shot.reflected)
    assert.equal(t.p.frame, 'K14')
    // on the bat, then off
    assert.ok(Math.abs(shot.x - t.p.x - barrel(t.p)[0]) < 14 && shot.z > 36, char + ' ' + (shot.x - t.p.x))
    assert.ok(shot.vx > 0)
    // one that will be past her lane is not worth the bat
    const far = lab(char)
    far.w.shots = [{ ...shot, reflected: false, owner: 'e', x: far.p.x + 66, y: far.p.y + 30, hits: null }]
    far.step(tap)
    assert.equal(far.p.frame, 'B1', char)
  }
})

test('off the barrel, the ball and the shot still fly the line they were met on', () => {
  // an aimed ball crosses the same row at the same distance as one that left from her body
  const { p, w, step, until } = lab('danbi')
  const a = pitch(w, p)
  step({ ...tap, y: 1 })
  until(() => a.phase === 'gold')
  const y0 = p.y,
    x0 = p.x + 12
  while (a.x - p.x < 180 && a.vy) step()
  assert.ok(Math.abs(a.y - y0 - (145 * (a.x - x0)) / 512) < 3, a.y - y0)
  // a shot met a stride out, its owner a row over: moved up to the barrel along its way back
  const t = lab('danbi')
  const from = t.add(150, 'mackerel', { st: 'move', cd: 9, speed: 0 })
  from.y += 12
  const base = { owner: 'e', kind: 'knife', from, z: 30, vx: -208, vy: 0, vz: 0, r: 6, dmg: 8, life: 3 }
  const shot = { ...base, x: t.p.x + 50, y: t.p.y, turn: 0, reflect: true, color: '#fff' }
  t.w.shots = [shot]
  t.step(tap)
  let met = shot.x
  while (!shot.reflected) {
    met = shot.x
    t.step()
  }
  const k = shot.vy / shot.vx
  assert.ok(shot.vy > 0 && Math.abs(shot.y - t.p.y - (shot.x - met) * k) < 1.5)
  // a ghost at arm's length is not skipped over
  const u = lab('danbi')
  const near = u.add(26, 'talgwi', { st: 'move', cd: 9, speed: 0, hp: 900, max: 900, y: u.p.y + 11 })
  const close = { ...base, x: u.p.x + 40, y: u.p.y, turn: 0, reflect: true, color: '#fff', from: near }
  u.w.shots = [close]
  u.step(tap)
  u.until(() => close.reflected)
  assert.ok(close.x < near.x + 12, 'it leaves from this side of the ghost')
})

test("a called return is swung out of a run and out of TAEJIN's kick, and the string goes on", () => {
  for (const char of ROSTER) {
    const { w, p, step } = lab(char)
    p.running = true
    p.runReq = 1
    pitch(w, p)
    step({ ...tap, x: 1 })
    assert.equal(p.frame, 'K13', char)
    assert.ok(!p.atk.slide && !p.atk.knee)
  }
  const { w, p, step, until, add } = lab('taejin')
  add(30, 'talgwi', { st: 'move', cd: 9, speed: 0, hp: 900, max: 900 })
  step(tap)
  until(() => w.hitstop > 0)
  step(tap)
  until(() => p.atk?.next === 'j3' && w.hitstop > 0)
  const a = pitch(w, p)
  step(tap)
  until(() => a.phase === 'gold')
  assert.equal(p.frame, 'K14')
  assert.equal(p.atk.next, 't4', 'the swing stands in for the third hit')
})

test('a running knee or shoulder that meets the ball still shows the bat on it', () => {
  for (const char of ['taejin', 'gangsoe']) {
    const { w, p, step, until } = lab(char)
    p.running = true
    p.runReq = 1
    step({ ...tap, x: 1 })
    assert.ok(p.atk.slide || p.atk.knee, char)
    // pressed as it flies on, a stride before the ball comes down
    const a = pitch(w, p)
    a.press = { t: a.t, x: 0, y: 0, frame: p.swingFrame, set: false }
    until(() => a.phase === 'gold')
    assert.equal(p.frame, 'K14', char)
    until(() => w.hitstop === 0)
    step()
    assert.notEqual(p.frame, 'K14', 'and the move goes on')
  }
})

test('inside a string the stick aims a called return; it does not branch the string', () => {
  for (const char of ROSTER)
    for (const stick of [{ y: -1 }, { y: 1 }, { x: 1 }]) {
      const { w, p, step, until, add } = lab(char)
      add(30, 'talgwi', { st: 'move', cd: 9, speed: 0, hp: 900, max: 900 })
      step(tap)
      until(() => w.hitstop > 0)
      const a = pitch(w, p)
      step({ ...tap, ...stick })
      until(() => a.phase === 'gold', stick)
      const at = char + JSON.stringify(stick)
      assert.equal(p.st, 'atk', at)
      assert.ok(!p.atk.rise && !p.atk.sweep && !p.atk.rush && !p.grab, at)
      assert.ok(['B5', 'K14'].includes(p.frame), at + p.frame)
      assert.equal(Math.sign(a.vy), stick.y ?? 0, at)
    }
})

for (const char of ROSTER)
  for (const how of ['forward', 'back', 'suplex']) {
    // DANBI's forward throw is the giant swing
    if (char === 'danbi' && how === 'forward') continue
    test(char + ' lifts, then lets go: ' + how, () => {
      const t = lab(char)
      const { w, p, step, until, add } = t
      const e = add(18, 'talgwi', { st: 'move', cd: 10, hp: 400, max: 400, speed: 0 })
      until((p) => p.st === 'grab', { x: 1 })
      step(how === 'suplex' ? { b: true, pb: true } : { ...tap, x: how === 'forward' ? 1 : -1 })
      let n = 0,
        top = 0
      while (p.st === 'grab' && n++ < 12) {
        step()
        if (p.st !== 'grab') break
        assert.equal(p.frame, 'T2')
        assert.equal(e.st, 'grabbed')
        top = Math.max(top, e.z)
        // nothing knocks the body out of her hands on the way up
        assert.ok(!w.hurt(9, null, { dir: -1 }))
      }
      assert.ok(n <= 5, 'the lift is short: ' + n)
      assert.ok(top > 50, 'over her head')
      assert.equal(p.frame, 'T3', 'the hands come down as it goes')
      assert.equal(e.st, 'air')
      assert.ok(w.hitstop > 0 && e.hp < e.max)
      const dir = how === 'forward' ? 1 : -1
      assert.equal(p.dir, dir)
      assert.ok((e.x - p.x) * dir > 15 && e.vx * dir > 0 && e.z < 20)
      // as long as the old throw from the press to the next move
      while (p.st === 'atk') {
        if (!w.hitstop) n++
        step()
      }
      assert.ok(n <= 21, 'whole throw ' + n)
    })
  }

test('a throw suspended with the body overhead finishes after the reload', () => {
  const t = lab('taejin')
  t.add(18, 'talgwi', { st: 'move', cd: 10, hp: 400, max: 400, speed: 0 })
  t.until((p) => p.st === 'grab', { x: 1 })
  t.step({ ...tap, x: 1 })
  t.step()
  t.step()
  const w = t.load(),
    p = w.player,
    e = p.grab.e
  assert.ok(w.enemies.includes(e) && e.z > 0)
  for (let i = 0; i < 6 && p.st === 'grab'; i++) w.step({ ...p.inp, pa: false, a: false })
  assert.equal(p.frame, 'T3')
  assert.equal(e.st, 'air')
})

test("TAEJIN's jump swing meets the ghost with the bat, low or at the top of the jump", () => {
  for (const wait of [4, 9, 15]) {
    const { w, p, step, until, add } = lab('taejin')
    const e = add(32, 'talgwi', { st: 'move', cd: 10, hp: 400, max: 400, speed: 0 })
    step({ b: true, pb: true })
    for (let i = 0; i < wait; i++) step()
    step(tap)
    until(() => e.hp < e.max)
    const z = p.z
    assert.equal(p.frame, 11, 'the bat is under him')
    const s = sparks(w)[0]
    // the spark sits on the ghost and within a hand of the barrel
    assert.ok(s.z <= e.def.h + 1 && Math.abs(s.z - (z + barrel(p)[1])) < 12, wait + ': ' + s.z + ' / ' + z)
    assert.ok(Math.abs(s.x - p.x - barrel(p)[0]) < 12)
    const seen = []
    for (let i = 0; i < 30 && p.st === 'airswing'; i++) {
      step()
      if (seen.at(-1) !== p.frame) seen.push(p.frame)
    }
    assert.deepEqual(seen.slice(0, 3), [11, 'K5', 'K2'], 'and comes up through it')
  }
})

test('DODGE pressed on any frame of a finisher comes out', () => {
  for (const char of ROSTER)
    for (const lands of [true, false]) {
      const last = char === 'taejin' ? 't4' : 'j3'
      for (let d = 0; ; d++) {
        const t = lab(char)
        const swing = hit(t, last, lands)
        for (let i = 0; i < d; i++) t.step()
        if (t.p.atk !== swing) {
          assert.ok(d > 20, char + ' ' + d)
          break
        }
        t.step({ c: true, pc: true })
        let out = t.p.st === 'dodge'
        for (let i = 0; i < 40 && !out; i++) {
          t.step()
          out = t.p.st === 'dodge'
        }
        assert.ok(out, char + (lands ? ' landed' : ' whiffed') + ' frame ' + d)
      }
    }
})

test('another button pressed after DODGE takes its place: mashing them all rolls out of no finisher', () => {
  const roll = (char, after) => {
    const t = lab(char)
    hit(t, char === 'taejin' ? 't4' : 'j3', true)
    t.step({ c: true, pc: true })
    for (let i = 0; i < 40; i++) {
      if (t.p.st === 'dodge') return true
      t.step(i === 8 ? after : {})
    }
    return false
  }
  for (const char of ROSTER) {
    assert.equal(roll(char, {}), true, char + ' DODGE alone')
    // TAEJIN's swing opens the moment it lands, before the second press
    if (char !== 'taejin') assert.equal(roll(char, tap), false, char + ' DODGE, then ATTACK')
  }
  // and the other way round, the DODGE is the one she means
  const t = lab('danbi')
  hit(t, 'j3', true)
  t.step(tap)
  t.step({ c: true, pc: true })
  t.until((p) => p.st === 'dodge')
})

test('the lane in front of a throw keeps its row while the body goes up, and is bowled', () => {
  const heave = (char, foes) => {
    const t = lab(char)
    const { p, add, step, until } = t
    const held = add(18, 'talgwi', { st: 'move', cd: 10 })
    until((p) => p.st === 'grab', { x: 1 })
    const lane = foes.map(([dx, dy]) => {
      const e = add(dx, 'talgwi', { st: 'move', cd: 10 })
      e.y += dy
      return e
    })
    const rows = lane.map((e) => e.y)
    step({ ...tap, x: 1 })
    until(() => held.st === 'air')
    // walkers: they only took a step on the press and one on the release
    lane.forEach((e, i) => assert.ok(Math.abs(e.y - rows[i]) < 1.5, char + ' ' + (e.y - rows[i])))
    for (let i = 0; i < 60; i++) step()
    if (foes[0][0] < 100) assert.ok(lane[0].hp < lane[0].max, char + ' ' + foes)
    assert.ok(p.hp > 0)
  }
  for (const char of ['taejin', 'sori', 'gangsoe']) {
    for (const dx of [70, 125]) for (const dy of [-8, 8]) heave(char, [[dx, dy]])
    const pair = [
      [75, -8],
      [125, 8],
    ]
    heave(char, pair)
  }
})

test('JUST HIT stands out past the bat, clear of the box over her head', () => {
  for (const char of ROSTER)
    for (const dir of [1, -1])
      for (const dx of [50, 66]) {
        const { w, p, step, until, add } = lab(char, dir)
        Object.assign(p, { x: 200 })
        const from = add(dx - 6, 'talgwi', { st: 'move', cd: 99, speed: 0, hp: 900, max: 900 })
        const shot = { owner: 'e', kind: 'knife', from, x: p.x + dir * dx, y: p.y, z: 30, vx: -208 * dir }
        w.shots = [
          Object.assign(shot, {
            vy: 0,
            vz: 0,
            r: 6,
            dmg: 8,
            life: 3,
            turn: p.x - 200 * dir,
            reflect: true,
            color: '#fff',
          }),
        ]
        step(tap)
        until(() => shot.reflected)
        const word = w.fx.find((f) => f.type === 'text' && f.text === 'JUST HIT')
        assert.ok((word.x - p.x) * dir >= 48, char + ' ' + (word.x - p.x))
      }
})

// ---- the quiet stretch before the door ----
function stretch(stage = 0, char = 'danbi', seed = 11) {
  const w = new StreetWorld(new Run({ char, seed, stage, arcade: true }))
  const i = w.blocks.findIndex((b) => b.rest),
    r = w.blocks[i]
  Object.assign(w.cam, { x: r.at, y: r.y0 })
  w.left = r.at + LEFT
  w.right = r.at + VW - LEFT
  w.player.x = w.left + 57
  w.enemies.length = 0
  w.queue = []
  w.enterBlock(i)
  return { w, p: w.player, r, i }
}
const NONE = { x: 0, y: 0, a: false, b: false, c: false, d: false }
const purse = (w) => w.enemies.find((e) => e.type === 'goldbag')

test('the coin runner runs ahead of a running batter, sheds coins, and is caught before the door', () => {
  for (const char of ROSTER)
    for (const stage of [0, 2, 5]) {
      const { w, p, i } = stretch(stage, char)
      let g = null,
        lead = 0,
        behind = 0,
        coins = 0,
        named = null
      for (let f = 0; f < 1500 && w.belt.index === i; f++) {
        const n = w.pickups.length
        const way = ahead(w)
        w.step({ ...NONE, x: way.x, y: way.y })
        g ??= purse(w)
        if (g && !g.gone && w.onScreen(g.x)) {
          if (g.x > p.x) lead++
          else behind++
        }
        if (w.pickups.length > n && w.pickups.at(-1).value === CHASE.worth) coins++
        // the line waits until it is there to be seen
        if (named == null && w.belt.receipt?.text === '외눈깨비를 쫓아라') {
          named = f
          assert.ok(g && w.onScreen(g.x))
        }
      }
      const at = char + ' ' + stage
      // the last of the road belongs to the two treasures
      assert.ok(lead / 60 > 5, at + ' ahead ' + lead / 60)
      assert.ok(behind / 60 < 1.6, at + ' behind ' + behind / 60)
      assert.ok(coins >= 5 && coins <= 11, at + ' coins ' + coins)
      assert.ok(named != null && named < 60, at)
      assert.equal(w.belt.index, i + 1, at + ' the stretch still ends')
      // whatever is left of it is out of the crowd's fight within a couple of seconds
      for (let f = 0; f < 150; f++) w.step(NONE)
      assert.ok(!purse(w) || purse(w).dead, at + ' still about')
    }
})

test('it waits for a batter who stops, limps when hit, and wriggles out of one hold for good', () => {
  const { w, p } = stretch()
  for (let f = 0; f < 240; f++) w.step(NONE)
  const g = purse(w)
  assert.ok(g && !g.gone && g.x > p.x && w.onScreen(g.x, 10), 'still there')
  assert.equal(g.vx, 0)
  assert.equal(g.dir, -1, 'looking back at her')
  // a hit: a prize, and half her pace for a while
  Object.assign(p, { x: g.x - 30, y: g.y, dir: 1 })
  const n = w.pickups.length
  w.step({ ...NONE, ...tap })
  for (let f = 0; f < 60 && !g.gifts; f++) w.step(NONE)
  assert.equal(g.gifts, 1)
  assert.ok(w.pickups.length > n)
  for (let f = 0; f < 60 && g.st !== 'move'; f++) w.step(NONE)
  w.step(NONE)
  assert.ok(g.vx > 0 && g.vx < 100, g.vx)
  // held and let go: it cannot be scooped up again on the spot
  for (let f = 0; f < 120; f++) w.step(NONE)
  for (let f = 0; f < 90 && p.st !== 'grab'; f++) {
    Object.assign(p, { x: g.x - 14, y: g.y })
    w.step({ ...NONE, x: 1 })
  }
  assert.equal(p.st, 'grab')
  for (let f = 0; f < 200 && p.st === 'grab'; f++) w.step({ ...NONE, x: 1 })
  assert.ok(g.slip > w.time)
  for (let f = 0; f < 60; f++) {
    w.step({ ...NONE, x: 1 })
    assert.notEqual(p.st, 'grab')
  }
})

test('knocked down and run past, it is left behind and not towed along by the view', () => {
  const { w, p } = stretch()
  for (let f = 0; f < 120; f++) w.step(NONE)
  const g = purse(w)
  Object.assign(p, { x: g.x + 20, y: g.y })
  Object.assign(g, { st: 'down', t: -3 })
  let last = g.x
  for (let f = 0; f < 240 && !g.gone; f++) {
    w.step({ ...NONE, x: 1 })
    if (!g.gone) assert.ok(Math.abs(g.x - last) < 0.01, 'it lies where it fell')
    last = g.x
  }
  assert.ok(g.gone)
})
