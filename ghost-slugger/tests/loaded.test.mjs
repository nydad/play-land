// Charms light the ghost, the bat sends it (sim/loaded.js): no fire, bolt or spirit takes the last
// of a street regular; it stands there glowing until something real hits it, or falls to ash.
// And the bat, not the charm, grows with the streets.
import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { Run } from '../src/sim/run.js'
import { World } from '../src/sim/world.js'
import { StreetWorld } from '../src/sim/street.js'
import { Bot } from '../src/sim/bot.js'
import { defaults } from '../src/save.js'
import { captureStreet } from '../src/sim/checkpoint.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import {
  bolt,
  burn,
  chain,
  explode,
  wisp,
  soulBall,
  kunai,
  flyHit,
  tick as procTick,
} from '../src/sim/procs.js'
import { contactPause } from '../src/sim/contact.js'
import { LOAD_TIME, charmHit, batGrow } from '../src/sim/loaded.js'
import { procMul, STREET, PROC_DMG, describe, charmValue, charmById, duoById } from '../src/data/charms.js'
import { setupNight, teachTip, learn, lesson, bankLessons } from '../src/sim/teach.js'

const tap = { a: true, pa: true }
const fire = { dmg: 999, kind: 'proc', proc: true, school: 'fire', charm: true, dir: 1, launch: [120, 160] }
const standing = { st: 'move', cd: 30, speed: 0 }
// a regular a charm has just taken the last of
function glow(t, dx = 34, opt = {}, info = fire) {
  const e = t.add(dx, 'talgwi', { ...standing, hp: 20, max: 60, ...opt })
  assert.ok(t.w.hit(e, info))
  return e
}
const run = (t, n, f) => {
  for (let i = 0; i < n; i++) t.step(f)
}

test('a charm lights a street regular instead of finishing it, and takes no more off it', () => {
  const t = lab()
  const e = t.add(60, 'talgwi', { st: 'tell', token: 'melee', hp: 20, max: 60 })
  t.w.tokens.melee = 1
  t.w.hit(e, fire)
  assert.ok(!e.dead && e.hp === 1 && e.loaded > 1.5)
  // it stays where it was, on its feet: the blast does not throw it off the bat's line
  assert.deepEqual([e.st, e.vx, e.z, e.token, t.w.tokens.melee], ['hurt', 0, 0, null, 0])
  assert.equal(t.w.hit(e, fire), false)
  assert.equal(e.hp, 1)
  assert.equal(t.w.run.tally.loaded, 1)
  // nor does it swing at her
  for (let i = 0; i < 80; i++) {
    t.step()
    assert.ok(!['tell', 'act', 'move'].includes(e.st), e.st)
  }
  assert.equal(t.w.run.kills, 0)
})

test("every charm lights: bolt, chain, blast, burn, wisp, GHOST BALL, KUNAI and the ball's own fire", () => {
  const made = {
    bolt: (w, e) => bolt(w, e.x, e.y, 99),
    chain: (w, e) => chain(w, w.player, 99, 2),
    blast: (w, e) => explode(w, e.x, e.y, 30, 99, '#fff', { school: 'soul', charm: true }),
    burn: (w, e) => burn(w, e, 400, 3, true),
    wisp: (w, e) => wisp(w, e.x - 20, e.y, 30, 99),
    ghostball: (w, e) => soulBall(w, e.x - 40, e.y, 1, 99),
    kunai: (w) => kunai(w, w.player),
    ball: (w, e) => w.hit(e, { kind: 'proc', proc: true, school: 'thunder', zap: true, dmg: 99, dir: 1 }),
  }
  for (const k in made) {
    const t = lab()
    const e = t.add(60, 'talgwi', { ...standing, hp: 5, max: 60 })
    made[k](t.w, e)
    for (let i = 0; i < 60 && !e.loaded; i++) t.step()
    assert.ok(e.loaded > 0 && !e.dead, k)
  }
  // a stove, the street and a body's own recoil have no charm in them
  for (const info of [
    { kind: 'proc' },
    { kind: 'proc', recoil: true },
    { kind: 'fly' },
    { kind: 'bat', school: 'fire' },
  ])
    assert.equal(charmHit(info), false)
})

test('the bat sends it off as a line drive, whatever the swing, with a crack and a short freeze', () => {
  const t = lab()
  const e = glow(t)
  t.w.sounds.length = 0
  t.step(tap)
  t.until(() => e.dead, {}, 30)
  assert.equal(e.st, 'air')
  assert.ok(Math.abs(e.vx) >= 400 && e.fly.clean && !e.loaded, 'vx ' + e.vx)
  assert.ok(t.w.sounds.some(([n]) => n === 'sent'))
  assert.ok(t.w.hitstop >= 6 && t.w.hitstop <= 11, 'freeze ' + t.w.hitstop)
  assert.equal(t.w.run.tally.sent, 1)
})

test('a street K.O. is worth 3 SP, a lit one sent off as much as any, and one left to go out none', () => {
  const gain = (f) => {
    const t = lab()
    t.w.b.spiritGain = 1
    t.w.player.sp = 0
    f(t)
    return t.w.player.sp
  }
  const env = { dmg: 99, kind: 'item', proc: true, dir: 1 }
  assert.equal(
    gain((t) => t.w.hit(t.add(80, 'talgwi', { ...standing, hp: 5 }), env)),
    3
  )
  // in a boss's arena, 4 as ever: the fight is not touched
  assert.equal(
    gain((t) => {
      t.w.arena = {}
      t.w.hit(t.add(80, 'talgwi', { ...standing, hp: 5 }), env)
    }),
    4
  )
  assert.equal(
    gain((t) => t.w.hit(glow(t, 80), env)),
    3
  )
  assert.equal(
    gain((t) => (glow(t, 90), run(t, 130))),
    0
  )
})

test('from STAGE 4 the street sends one more attacker at a time; a wall and an arena keep their count', () => {
  const most = (stage, arena, x = 200) => {
    const w = new StreetWorld(new Run({ seed: 3, arcade: true, stage }))
    w.arena = arena
    w.player.x = w.left + x
    let n = 0
    while (n < 9 && w.takeToken({}, 'melee')) n++
    return n
  }
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((s) => most(s, null)),
    [3, 3, 3, 5, 5, 5]
  )
  assert.deepEqual(
    [2, 3, 5].map((s) => most(s, {})),
    [3, 4, 4]
  )
  assert.deepEqual(
    [2, 5].map((s) => most(s, null, 3)),
    [2, 2]
  )
})

test('any real contact sends it: a body, a returned ball, a SPECIAL, a thrown thing, a throw', () => {
  for (const info of [
    { kind: 'fly', proc: true },
    { kind: 'proc', proc: true, goldBall: true },
    { kind: 'special', proc: true },
    { kind: 'item', proc: true },
    { kind: 'reflect', proc: true },
    { kind: 'air' },
    { kind: 'throw', launch: [360, 170] },
  ]) {
    const t = lab()
    const e = glow(t, 80)
    assert.ok(t.w.hit(e, { dmg: 1, dir: 1, ...info }))
    assert.ok(e.dead && e.fly?.clean && Math.abs(e.vx) > 330, info.kind + ' ' + e.vx)
  }
})

test('lit ghosts go off one another down the lane, and the row does not stop the street', () => {
  const t = lab()
  const row = [34, 78, 122, 166].map((dx) => glow(t, dx))
  t.step(tap)
  let frozen = 0
  const pitch = []
  for (let i = 0; i < 90; i++) {
    t.w.sounds.length = 0
    t.step()
    if (row[0].dead && t.w.hitstop > 0) frozen++
    for (const [n, o] of t.w.sounds) if (n === 'sent') pitch.push(o.pitch)
  }
  assert.ok(row.every((e) => e.dead) && t.w.run.tally.sent === 4, 'sent ' + t.w.run.tally.sent)
  // one hit's worth of freeze and a little, not four hits'
  assert.ok(frozen <= 22, 'frozen ' + frozen)
  // the bat's own holds like a clean hit; from the third body on they go by without a stop
  const hold = (kind, row) => contactPause({ kind, sent: true, row }, false, true)
  assert.ok(hold('bat', 0) >= 8 && hold('fly', 1) > 0 && hold('fly', 1) <= 3)
  assert.equal(hold('fly', 2), 0)
  // each a note above the last
  assert.ok(
    pitch.every((p, i) => !i || p > pitch[i - 1]),
    pitch.join(' ')
  )
})

test('what a clean drive puts out flies on into the next one, and that is as deep as it goes', () => {
  for (const clean of [true, false]) {
    const t = lab()
    const [a, b, c] = [34, 90, 130].map((dx) => t.add(dx, 'talgwi', { ...standing, hp: 4, max: 60 }))
    t.w.hit(a, { kind: 'bat', proc: true, fin: true, dmg: 40, dir: 1, launch: [420, 190] })
    a.fly.clean = clean
    flyHit(t.w, a, b)
    assert.ok(b.dead)
    assert.equal(!!b.fly, clean)
    if (!clean) continue
    flyHit(t.w, b, c)
    assert.ok(c.dead && !c.fly)
  }
})

test('left alone it falls to ash where it stands, and never gets up again', () => {
  const t = lab()
  const e = glow(t, 90)
  const x = e.x,
    score = t.w.run.score
  let up = 0
  for (let i = 0; i < 60 * (LOAD_TIME + 1.2) && !e.gone; i++) {
    t.step()
    if (!e.dead && e.st !== 'hurt') up++
  }
  assert.ok(e.dead && e.gone && e.ash)
  assert.equal(up, 0)
  assert.ok(Math.abs(e.x - x) < 1)
  // a K.O. like any other in the count and the score
  assert.equal(t.w.run.kills, 1)
  assert.equal(t.w.run.tally.ashes, 1)
  assert.ok(t.w.run.score > score)
})

test('off the floor or out of its own leap it lands on its feet; one already flying off the bat is out', () => {
  const t = lab()
  const down = t.add(90, 'talgwi', { ...standing, st: 'down', hp: 5 })
  t.w.hit(down, fire)
  const leaping = t.add(130, 'talgwi', { ...standing, st: 'air', z: 40, vz: 60, vx: 90, hop: true, hp: 5 })
  t.w.hit(leaping, fire)
  run(t, 40)
  for (const e of [down, leaping])
    assert.deepEqual([e.st, e.z, !!e.dead, e.loaded > 0], ['hurt', 0, false, true])
  const batted = t.add(60, 'talgwi', { ...standing, st: 'air', z: 30, vz: 60, vx: 300, hp: 5 })
  batted.fly = { by: 'bat', hits: new Set([batted]), power: 10, owner: 'p' }
  t.w.hit(batted, fire)
  assert.ok(batted.dead && batted.vx === 300)
})

test('in her hands the clock holds, and the throw is what sends it', () => {
  const t = lab('taejin')
  const e = t.add(18, 'talgwi', { ...standing, hp: 20, max: 60 })
  t.until((p) => p.st === 'grab', { x: 1 })
  t.w.hit(e, fire)
  const left = e.loaded
  run(t, 8)
  assert.ok(e.st === 'grabbed' && e.loaded === left)
  t.step({ ...tap, x: 1 })
  t.until(() => e.dead, {}, 60)
  assert.equal(e.fly?.by, 'throw')
})

test('a knee sends the lit one she has hold of down the lane, not to the floor at her feet', () => {
  for (const char of ['danbi', 'taejin', 'sori', 'gangsoe']) {
    const t = lab(char)
    const e = glow(t, 70, { hp: 20 })
    const next = t.add(120, 'talgwi', { ...standing, hp: 300, max: 300 })
    // walking into one is enough to get hold of it
    t.until((p) => p.st === 'grab', { x: 1 }, 90)
    assert.equal(e.st, 'grabbed', char)
    run(t, 4)
    t.step(tap)
    t.until(() => e.dead, {}, 30)
    assert.ok(e.fly?.clean && Math.abs(e.vx) >= 400, char + ' vx ' + e.vx)
    t.until(() => next.hp < 300, {}, 40)
    assert.ok(next.hp < 300, char)
  }
  // a plain one stays in her hands
  const t = lab()
  const e = t.add(18, 'talgwi', { ...standing, hp: 200, max: 200 })
  t.until((p) => p.st === 'grab', { x: 1 })
  run(t, 4)
  t.step(tap)
  assert.ok(e.hp < 200 && e.st === 'grabbed')
})

test('a shield, armour and an elite are lit and sent like the rest', () => {
  const t = lab()
  const e = glow(t, 34, { elite: true, dir: -1, def: { ...glow(lab()).def, shield: true, heavy: true } })
  t.step(tap)
  t.until(() => e.dead, {}, 30)
  assert.ok(e.fly?.clean)
  assert.ok(!t.w.sounds.some(([n]) => n === 'guardbreak'))
})

test('a boss, a lieutenant, an arena and the old rooms keep the K.O. a charm makes', () => {
  const t = lab()
  const named = t.add(60, 'talgwi', { ...standing, hp: 5 })
  named.bounty = { k: 'x' }
  t.w.arena = true
  const crowd = t.add(90, 'talgwi', { ...standing, hp: 5 })
  t.w.hit(crowd, fire)
  assert.ok(crowd.dead)
  const run = new Run({ seed: 7 })
  const w = new World(run, run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight')))
  const e = spawnEnemy(w, 'talgwi', w.player.x + 40, w.player.y, {})
  Object.assign(e, { st: 'move', hp: 5 })
  w.enemies.push(e)
  w.hit(e, fire)
  assert.ok(e.dead)
})

test('charm shots look past a lit ghost for one they can still hurt', () => {
  const t = lab()
  const e = glow(t, 60)
  const o = t.add(120, 'talgwi', { ...standing, hp: 400, max: 400 })
  assert.equal(t.w.nearest(e.x, e.y, null, 260, true), o)
  wisp(t.w, e.x - 10, e.y, 30, 10)
  t.until(() => o.hp < 400, {}, 100)
  assert.ok(e.loaded > 0)
})

test('the fire a lit ghost carries keeps, so FOXFIRE finds it whichever way it goes', () => {
  for (const touched of [true, false]) {
    const t = lab()
    t.w.b.has.add('willo')
    const e = t.add(34, 'talgwi', { ...standing, hp: 3, max: 60 })
    burn(t.w, e, 30, 0.6, true)
    t.until(() => e.loaded, {}, 60)
    if (touched) t.w.hit(e, { kind: 'bat', dmg: 5, dir: 1 })
    else t.until(() => e.dead, {}, 120)
    assert.equal(t.w.shots.filter((s) => s.kind === 'wisp').length, 3, String(touched))
  }
})

// ---- who grows ----
const at = (stage) => {
  const w = new StreetWorld(new Run({ seed: 3, char: 'danbi', arcade: true }))
  w.room.stage = stage
  const e = w.spawn({ type: 'talgwi', side: 'R' })
  Object.assign(e, {
    st: 'move',
    inv: 0,
    hp: 9000,
    max: 9000,
    x: w.player.x + 40,
    y: w.player.y,
    door: 0,
    approach: null,
  })
  return { w, e, took: (info) => ((e.hp = 9000), w.hit(e, { dir: 1, proc: true, ...info }), 9000 - e.hp) }
}
test('on the street the bat, a throw and a flying body grow with the STAGE; a charm deals its card', () => {
  for (const stage of [0, 2, 5]) {
    const { took } = at(stage)
    const up = procMul(stage)
    for (const info of [
      { kind: 'bat' },
      { kind: 'charge' },
      { kind: 'air' },
      { kind: 'throw' },
      { kind: 'fly', body: true },
    ])
      assert.equal(took({ dmg: 100, ...info }), Math.round(100 * up), info.kind + stage)
    // what is not hers does not: a street prop, an item, the SPECIAL
    for (const kind of ['fly', 'item', 'special']) assert.equal(took({ dmg: 100, kind }), 100, kind)
    for (const id of ['thunder_swing', 'soul_swing', 'soul_dodge']) {
      const v = charmById[id].v[1]
      const n = took({ dmg: v, kind: 'proc', charm: true, school: 'soul' })
      assert.ok(
        describe({ id, r: 1, lv: 1 }).includes(' ' + n),
        id + ' says ' + describe({ id, r: 1, lv: 1 }) + ', deals ' + n
      )
    }
    const n = took({ dmg: duoById.rod.dmg, kind: 'proc', charm: true, zap: true })
    assert.ok(describe({ id: 'rod' }).includes('번개 ' + n + ' '))
  }
})
test('every level of a damage charm prints a bigger number', () => {
  for (const id of PROC_DMG)
    for (const r of [0, 1, 2]) {
      const n = [1, 2, 3, 4].map(
        (lv) =>
          +describe({ id, r, lv })
            .match(/\d+/g)
            .at(id === 'fire_bat' ? 0 : -1)
      )
      assert.ok(
        n.every((v, i) => !i || v > n[i - 1]),
        id + ' ' + n
      )
    }
})
test('a fire and a twister add up to the number on the card, small ticks and all', () => {
  const per = (c) => +describe(c).match(/초당 (\d+)/)[1]
  for (const stage of [0, 5])
    for (const r of [0, 1, 2]) {
      let last = 0
      for (const lv of [1, 2, 3, 4]) {
        const { w, e } = at(stage)
        const c = { id: 'fire_bat', r, lv }
        burn(w, e, charmValue(c), 3, true)
        for (let i = 0; i < 240; i++) procTick(w, 1 / 60)
        const n = 9000 - e.hp
        assert.ok(Math.abs(n - 3 * per(c)) <= 1.5 && n > last, 'burn ' + [r, lv, n, 3 * per(c), last])
        last = n
      }
      const { w, e } = at(stage)
      const c = { id: 'wind_swing', r, lv: 1 }
      // the bites of one second of it, with her out of the way
      for (let i = 0; i < 4; i++)
        w.hit(e, {
          dmg: charmValue(c) / 4,
          kind: 'proc',
          proc: true,
          school: 'wind',
          charm: true,
          tick: true,
        })
      assert.ok(Math.abs(9000 - e.hp - per(c)) <= 1, 'twister ' + [r, 9000 - e.hp, per(c)])
    }
  // a boss's fire is as it was: 31 frames a tick, each rounded on its own
  const { w, e } = at(5)
  e.bounty = { k: 'x' }
  burn(w, e, 5, 3, true)
  for (let i = 0; i < 240; i++) procTick(w, 1 / 60)
  assert.equal(9000 - e.hp, 5 * Math.round(2.5 * procMul(5)))
})
test('a named foe takes the bat as it did, and a charm times the STAGE', () => {
  const { w, e, took } = at(5)
  e.bounty = { k: 'x' }
  assert.equal(batGrow(w, e, { kind: 'bat' }), 1)
  w.arena = true
  assert.equal(took({ dmg: 100, kind: 'charge' }), 100)
  assert.equal(took({ dmg: 100, kind: 'proc', charm: true, school: 'fire' }), Math.round(100 * procMul(5)))
  assert.equal(STREET <= 1, true)
})
test('of two fires the hotter one burns, whoever lit it', () => {
  for (const [boss, item, charm] of [
    [true, 8, true], // 7 x 1.84 beats 8
    [false, 8, false], // 7 x STREET does not
    [false, 3, true],
  ]) {
    const { w, e } = at(5)
    if (boss) e.bounty = { k: 'x' }
    burn(w, e, 7, 3, true)
    burn(w, e, item, 3)
    assert.deepEqual([e.burnCharm, e.burnDps], [charm, charm ? 7 : item])
  }
})
test('a HOME RUN off the beat takes the same share of a heavy on every street', () => {
  const share = (stage) => {
    const { w, e, took } = at(stage)
    e.def = { ...e.def, heavy: true }
    w.b.crit = 0
    const max = spawnEnemy(w, 'guard', 0, 0).max
    return took({ kind: 'charge', homer: true, fin: true, launch: [580, 230], dmg: 46 }) / max
  }
  for (const stage of [1, 2, 3, 4, 5])
    assert.ok(Math.abs(share(stage) - share(0)) < 0.02, stage + ': ' + share(stage) + ' / ' + share(0))
})
test('the body of a lit one takes the same share of the next on every street', () => {
  const share = (stage) => {
    const { w, e } = at(stage)
    const o = w.spawn({ type: 'talgwi', side: 'R' })
    const max = o.max
    Object.assign(o, { st: 'move', inv: 0, hp: 9000, x: e.x + 30, y: e.y, door: 0, approach: null })
    e.hp = 5
    w.hit(e, fire)
    w.hit(e, { kind: 'bat', proc: true, dmg: 10, dir: 1 })
    flyHit(w, e, o)
    return (9000 - o.hp) / max
  }
  assert.ok(share(0) >= 1, 'a light one is out on the first street: ' + share(0))
  for (const stage of [1, 2, 3, 4, 5])
    assert.ok(Math.abs(share(stage) - share(0)) < 0.03, stage + ': ' + share(stage) + ' / ' + share(0))
})
test('a flying body grows once, not once for the swing and again for the landing', () => {
  const landed = (stage) => {
    const { w, e } = at(stage)
    const o = w.spawn({ type: 'talgwi', side: 'R' })
    Object.assign(o, {
      st: 'move',
      inv: 0,
      hp: 9000,
      max: 9000,
      x: e.x + 30,
      y: e.y,
      door: 0,
      approach: null,
    })
    w.hit(e, { kind: 'bat', proc: true, fin: true, dmg: 40, dir: 1, launch: [300, 190] })
    flyHit(w, e, o)
    return 9000 - o.hp
  }
  assert.ok(Math.abs(landed(5) / landed(0) - procMul(5)) < 0.06, landed(5) + ' / ' + landed(0))
})
test('a throw still takes its share of a life, not its share times the STAGE', () => {
  const left = (stage) => {
    const t = lab('taejin')
    t.w.room.stage = stage
    const e = t.add(18, 'talgwi', { ...standing, hp: 900, max: 900 })
    t.until((p) => p.st === 'grab', { x: 1 })
    t.step({ ...tap, x: 1 })
    t.until(() => e.st === 'air', {}, 90)
    return e.hp / e.max
  }
  assert.ok(Math.abs(left(5) - left(0)) < 0.03, left(5) + ' / ' + left(0))
})
test('a HOME RUN off the SWEET SPOT puts out anything light on any STAGE, never an elite or a heavy', () => {
  const home = { kind: 'charge', homer: true, fin: true, launch: [400, 220], dmg: 60 }
  const { w, e } = at(5)
  assert.ok(w.hit(e, { ...home, dir: 1, crit: true }) && e.dead)
  for (const [crit, opt] of [
    [false, {}],
    [true, { elite: true }],
    [true, { def: { ...e.def, heavy: true } }],
  ]) {
    const s = at(5)
    Object.assign(s.e, opt)
    s.w.b.crit = 0
    s.w.hit(s.e, { ...home, dir: 1, crit })
    assert.ok(!s.e.dead, JSON.stringify([crit, Object.keys(opt)]))
  }
})

// ---- the rest of the street ----
test('a lit ghost gives up its place: the next one walks in while it stands there', () => {
  const t = lab()
  const { w } = t
  w.room.limit = 2
  w.wave = w.room.waves.length - 1
  t.add(90, 'talgwi', { ...standing, hp: 400, max: 400 })
  const e = t.add(120, 'talgwi', { ...standing, hp: 5 })
  w.queue = [{ delay: 0, type: 'talgwi', side: 'R' }]
  run(t, 3)
  assert.equal(w.queue.length, 1)
  w.hit(e, fire)
  run(t, 3)
  assert.equal(w.queue.length, 0)
})
test('a checkpoint taken while one is lit comes back exactly', () => {
  const t = lab()
  glow(t, 90)
  const down = t.add(130, 'talgwi', { ...standing, st: 'down', hp: 5 })
  t.w.hit(down, { ...fire, school: 'wind' })
  run(t, 12)
  const w = t.load()
  const play = (w, step) => {
    const seen = []
    for (let i = 0; i < 160; i++) {
      step()
      seen.push(
        w.enemies.map((e) => [
          e.st,
          e.hp,
          +(e.loaded || 0).toFixed(4),
          e.loadC,
          e.ash,
          +e.x.toFixed(3),
          +e.z.toFixed(3),
        ])
      )
    }
    return JSON.stringify([seen, w.run.tally, w.run.score, w.tokens])
  }
  const a = play(t.w, () => t.w.step({ x: 0, y: 0 }))
  const b = play(w, () => w.step({ x: 0, y: 0 }))
  assert.equal(a, b)
  assert.ok(a.includes('"ashes":2'))
  assert.ok(JSON.stringify(captureStreet(w)).length > 0)
})
test('a bot goes for a lit ghost a few steps off before the plain one at its back', () => {
  const t = lab()
  const near = t.add(-44, 'talgwi', { ...standing, hp: 400, max: 400 })
  const e = glow(t, 78)
  const bot = new Bot('expert', 5)
  bot.s = { ...bot.s, lit: 1 }
  for (let i = 0; i < 80 && !e.dead; i++) t.w.step(bot.frame(t.w))
  assert.ok(e.dead && !e.ash)
  assert.ok(near.hp > 0)
})

// ---- the one line ----
const save = (o = {}) => ({ ...defaults(), ...o })
const K = { a: 'Z', b: 'X', c: 'C', d: 'V' }
function lit(profile, o = {}) {
  const run = setupNight(new Run({ seed: 1, arcade: true, ...o }), profile, o)
  run.rookie = !profile.runs
  const w = new StreetWorld(run)
  Object.assign(w, { frames: 10, wave: 2, phase: 'fight', enemies: [], props: [], landmark: null })
  w.belt.receipt = null
  const l = lesson(run)
  Object.assign(l, { clock: 200, homer: true })
  const e = w.spawn({ type: 'talgwi', side: 'R' })
  Object.assign(e, { st: 'move', inv: 0, hp: 5, x: w.player.x + 40, y: w.player.y, door: 0, approach: null })
  const say = (n = 1) => {
    let tip = null
    for (let i = 0; i < n; i++) (learn(w), (tip = teachTip(w, K)))
    return tip?.text
  }
  return { w, e, say, run, hit: () => w.hit(e, fire) }
}
test('the first glow gets one line, once per profile, and one sent off ends it once it is read', () => {
  const s = save({ taught: { charge: 1 } })
  const a = lit(s)
  assert.notEqual(a.say(), '빛나면 날려라')
  a.hit()
  assert.equal(a.say(), '빛나면 날려라')
  // the next jab of the string sends it: the line still stays long enough to read, and no longer
  a.w.hit(a.e, { kind: 'bat', dmg: 5, dir: 1 })
  assert.equal(a.say(60), '빛나면 날려라')
  assert.ok(!bankLessons(s, a.run) && !s.taught.loaded)
  assert.equal(a.say(60), '빛나면 날려라')
  a.run.tally.sent++
  assert.equal(a.say(1), undefined)
  assert.ok(bankLessons(s, a.run) && s.taught.loaded)
  const b = lit(s)
  b.hit()
  assert.notEqual(b.say(), '빛나면 날려라')
  // nothing sent yet: it stays up its full time
  const c = lit(save({ taught: { charge: 1 } }))
  c.hit()
  assert.equal(c.say(240), '빛나면 날려라')
  // some sent off before the line could come up: it is still told, and not taken as taught unread
  const u = save({ taught: { charge: 1 } })
  const d = lit(u)
  d.run.tally.sent = 5
  assert.ok(!bankLessons(u, d.run) && !u.taught.loaded)
  d.hit()
  assert.equal(d.say(), '빛나면 날려라')
  // a profile from before this rule is told too; DAILY never is
  const old = lit(save({ runs: 40, taught: { charge: 1, special: 1 }, seenBatTips: true }))
  old.hit()
  assert.equal(old.say(), '빛나면 날려라')
  const daily = lit(save({ runs: 40 }), { daily: true })
  daily.hit()
  assert.notEqual(daily.say(), '빛나면 날려라')
})
