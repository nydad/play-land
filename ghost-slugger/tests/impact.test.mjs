// Exercise the 60 Hz player path, including the frames swallowed by a hit stop.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { World } from '../src/sim/world.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { blankFrame } from '../src/core/input.js'
import { perfectDodge, reflect, flyHit } from '../src/sim/procs.js'
import { shotHit } from '../src/sim/items.js'
import { updateHazards, updateShots } from '../src/sim/shots.js'
import { rankStage } from '../src/sim/arcade.js'
import { markDepth, pillarLive, tracking, meleeBounds, inMelee } from '../src/sim/marks.js'
import { bodyW, daySeed, W, VW } from '../src/core/util.js'
import { setProfile } from '../src/data/feats.js'

setProfile({})
const chars = ['danbi', 'taejin']
function lab(char = 'danbi', stage = 0) {
  const run = new Run({ seed: 7, char, stage, locked: [] })
  const w = new World(run, run.makeRoom(run.choices()[0])),
    p = w.player
  Object.assign(p, { x: 150, y: 222, dir: 1, inv: 0 })
  Object.assign(w, {
    queue: [{ delay: 100, type: 'talgwi' }],
    wave: 0,
    phase: 'fight',
    props: [],
    items: [],
    gim: null,
  })
  function add(x = 188, opts = {}, type = 'talgwi') {
    const e = spawnEnemy(w, type, x, p.y)
    Object.assign(e, { st: 'tell', t: 0, tell: 8, dir: -1, inv: 0, frame: e.def.sprite[2] }, opts)
    w.enemies.push(e)
    return e
  }
  const step = (f = {}, n = 1) => {
    for (let i = 0; i < n; i++) w.step({ ...blankFrame(), ...f })
  }
  const tap = () => step({ a: true, pa: true })
  const charge = () => {
    tap()
    for (let n = 0; n < 100 && p.chargeLvl !== 2; n++) step({ a: true })
    assert.equal(p.chargeLvl, 2)
  }
  return { run, w, p, add, step, tap, charge }
}

test('a new save opens on three staggered walk-ins; a used save rolls a normal room', () => {
  for (const char of chars)
    for (const row of [0, 1])
      for (let seed = 1; seed <= 12; seed++) {
        const run = new Run({ seed, char })
        run.rookie = true
        const room = run.makeRoom(run.choices()[row])
        assert.ok(room.opener)
        const first = room.waves[0].list
        assert.deepEqual(
          first.map((q) => q.type),
          ['talgwi', 'talgwi', 'talgwi']
        )
        assert.deepEqual(
          first.map((q) => q.slot),
          [0, 1, 2]
        )
        const used = new Run({ seed, char })
        assert.ok(!used.makeRoom(used.choices()[row]).opener)
      }
  const r = new Run({ gate: 1, seed: 7 })
  r.rookie = true
  assert.ok(!r.makeRoom(r.choices()[0]).opener)
})

test('forward threat takes priority over a body just behind the shoulder, stick can override', () => {
  for (const dir of [1, -1])
    for (const manual of [true, false]) {
      const { p, add, step } = lab()
      p.dir = dir
      const front = add(150 + dir * 34),
        back = add(150 - dir * 20)
      step({ a: true, pa: true, x: manual ? -dir : 0 })
      step({}, 14)
      assert.equal(front.hp < front.max, !manual)
      assert.equal(back.hp < back.max, manual)
    }
})

test('a late active frame can connect once when invulnerability expires', () => {
  for (const char of chars) {
    const { p, add, tap, step, w } = lab(char)
    const e = add(183, { inv: 0.09 })
    tap()
    step({}, 18)
    assert.ok(p.hitSet.has(e))
    assert.equal(w.combo, 1)
    assert.ok(e.hp < 42)
  }
})

test('hit range includes the end of the bat, rejects distant and off-lane targets', () => {
  for (const char of chars)
    for (const [dx, dy, land] of [
      [51, 0, true],
      [66, 0, false],
      [35, 19, false],
    ]) {
      const { add, tap, step } = lab(char)
      const e = add(150 + dx, { y: 222 + dy })
      tap()
      step({}, 12)
      assert.equal(e.hp < 42, land)
    }
})

test('chip damage can finish a guard, no zero-HP standing enemy', () => {
  const { w, add, tap, step } = lab('danbi', 4)
  const e = add(182, { hp: 1, st: 'move', cd: 0 }, 'guard')
  tap()
  step({}, 30)
  assert.equal(e.hp, 0)
  assert.equal(w.stats.kills, 1)
  assert.ok(e.dead && !w.liveEnemies().includes(e))
})

test('desperation spends exactly eight HP on contact, never on a whiff or invulnerable target', () => {
  for (const mode of ['empty', 'hidden', 'getup', 'two']) {
    const { p, add, step } = lab()
    if (mode === 'two') {
      add(175)
      add(128)
    }
    if (mode === 'getup') add(185, { st: 'getup', t: 0.07 })
    if (mode === 'hidden') add(185, { hidden: true })
    step({ d: true, pd: true })
    step({}, 20)
    assert.equal(p.hp, mode === 'two' ? 92 : 100)
  }
})

test('a missed sweet swing does not pay out or prime the next attack', () => {
  const { w, p, step, charge } = lab()
  charge()
  step({}, 30)
  assert.ok(!p.critNext)
  assert.ok(!w.fx.some((f) => f.text === 'SWEET SPOT'))
  assert.equal(w.stats.homer, 0)
})

// round 4: Codex cut this stop to 12/17 frames; the SWEET SPOT HOME RUN is back to 24 frames, on a
// boss too, with 0.4 s of slow motion after it.
test('one crack, one homer and the full 24-frame stop on normal and boss KOs', () => {
  for (const char of chars)
    for (const boss of [false, true]) {
      const { w, p, add, step, charge } = lab(char, boss ? 5 : 0)
      charge()
      const e = boss ? add(p.x + 42, { hp: 1, st: 'stagger', t: 0.1 }, 'heukbeom') : add(p.x + 42)
      if (boss) w.boss = e
      for (let i = 0; i < 8 && !e.dead; i++) step()
      assert.equal(w.hitstop, 24)
      if (!boss) assert.ok(w.slow >= 0.4 - 1e-9)
      assert.equal(w.stats.homer, 1)
      assert.equal(w.stats.sweetHomer, 1)
      assert.equal(w.sounds.filter(([s]) => s === 'crack' || s === 'homerun').length, 1)
    }
})

test('a live or dead line drive carries through the same three targets', () => {
  for (const hp of [51, 52, 100]) {
    const { add, step, charge } = lab()
    const [body, ...targets] = [410, 235, 270, 305].map((x) => add(x, { hp: 100, max: 100 }))
    body.hp = hp
    charge()
    step({ a: true }, 17)
    body.x = 195
    step({}, 110)
    assert.equal(targets.filter((e) => e.hp < 100).length, 3)
  }
})

test('a single volley cannot drain five hits of life even across adjacent frames', () => {
  const { w, p } = lab()
  const enemy = { x: 230 },
    volley = w.volley(enemy)
  const petal = () => ({
    x: p.x,
    y: p.y,
    z: 28,
    vx: 0,
    vy: 0,
    r: 6,
    dmg: 20,
    life: 1,
    owner: 'e',
    from: enemy,
    volley,
  })
  for (let i = 0; i < 5; i++) {
    w.frames = i + 1
    w.shots = [petal()]
    updateShots(w, 1 / 60, 1 / 60)
  }
  assert.equal(p.hp, 80)
  assert.notEqual(w.volley(enemy), volley)
})

test('a double KO is settled before changing area or paying out, save does not invent a life', () => {
  const { w, p, step, run } = lab()
  w.queue = []
  w.wave = w.room.waves.length - 1
  w.area = w.areas - 1
  p.hp = 1
  w.hurt(8, null)
  step({}, 150)
  assert.equal(p.st, 'dead')
  assert.equal(w.phase, 'fight')
  assert.equal(w.result, null)
  run.hp = 0
  run.recompute()
  assert.equal(Run.fromJSON(JSON.parse(JSON.stringify(run))).hp, 0)
  w.respawn()
  step()
  assert.equal(w.phase, 'clear')
})

test('a jump through GO returns to ground on the new plate', () => {
  const { w, p, step } = lab()
  w.phase = 'go'
  w.phaseT = 1
  p.x = w.right - 2
  step({ b: true, pb: true })
  step({}, 42)
  assert.equal(w.area, 1)
  assert.equal(p.z, 0)
  assert.equal(p.vz, 0)
})

function bossRoom(n, move) {
  const run = new Run({ seed: 7, stage: n - 1 })
  const w = new World(run, run.makeRoom(run.map.nodes.at(-1)))
  const step = () => w.step(blankFrame())
  for (let i = 0; i < 45 && !w.boss; i++) step()
  const b = w.boss,
    p = w.player
  Object.assign(p, { x: 210, y: 220, inv: 0, st: 'idle' })
  Object.assign(b, {
    st: 'mv',
    x: 240,
    y: 220,
    dir: -1,
    z: 0,
    vz: 0,
    mv: { id: move, step: 0, t: 0, hit: false },
  })
  w.props = []
  w.items = []
  w.hitstop = 0
  return { w, b, p, step }
}

test('an interrupted slam cannot fire during the opening, landing matches the damage frame', () => {
  for (const n of [5, 6])
    for (const interrupt of [true, false])
      for (const slow of [true, false]) {
        const { w, p, b, step } = bossRoom(n, n === 5 ? 'pound' : 'pounce')
        step()
        const mark = w.hazards.find((h) => h.kind === 'slam')
        assert.ok(mark)
        for (let i = 0; i < 110; i++) {
          if (i === 7 && slow) perfectDodge(w, null)
          if (i === 10 && interrupt) b.poise = b.poiseMax + 10
          step()
          if (mark.fired) break
        }
        assert.equal(!!mark.fired, !interrupt)
        if (interrupt) {
          assert.ok(!w.hazards.includes(mark))
          assert.equal(p.hp, 100)
        } else {
          assert.ok(b.z < 0.01)
          assert.ok(p.hp < 100)
          if (n === 5) assert.equal(b.frame, b.def.sprite[3])
        }
      }
})

test('the charge lane stays visible until the rush, including dodge slow motion', () => {
  for (const slow of [true, false]) {
    const { w, b, p, step } = bossRoom(1, 'charge')
    p.x = w.left
    for (let i = 0; i < 125; i++) {
      if (i === 7 && slow) perfectDodge(w, null)
      step()
      if (b.mv?.rush) break
      assert.ok(w.hazards.some((h) => h.kind === 'lane'))
    }
    assert.ok(b.mv?.rush)
  }
})

// Rewritten (round 4): Codex's version walked her straight out past a reeling boss, which took the
// OPENING grab away in every corner. A horizontal push grabs; a diagonal is the way out.
test('both walls: a reeling boss in front is grabbed, a diagonal walks her out, all six bosses', () => {
  for (let n = 1; n <= 6; n++)
    for (const side of ['left', 'right'])
      for (const dy of [0, -1, 1]) {
        const { w, b, p } = bossRoom(n, '')
        const wall = w[side],
          d = side === 'left' ? 1 : -1
        Object.assign(b, { st: 'stagger', mv: null, x: wall, y: p.y, t: 0, vx: 0 })
        p.x = wall
        p.inv = 1
        for (let i = 0; i < 30; i++) w.step(blankFrame())
        assert.ok((b.x - p.x) * d >= bodyW(b) + 9 - 0.01)
        let grab = 0
        for (let i = 0; i < 32 && !grab; i++) {
          w.step({ ...blankFrame(), x: d, y: dy })
          if (p.st === 'grab') grab = i + 1
        }
        if (dy) {
          assert.equal(grab, 0, `${b.type} ${side}: a diagonal grabbed`)
          assert.ok((p.x - wall) * d > 30)
        } else assert.ok(grab && grab <= 16, `${b.type} ${side}: grab at ${grab}`)
      }
})

test('gloves, tape and guardian each apply their own multiplier once', () => {
  const damage = (id, kind) => {
    const { run, w, p, add } = lab('taejin')
    if (id === 'guardian') {
      run.duos = [id]
      run.recompute()
    } else if (id) run.addRelic(id)
    w.b = run.build
    const target = add(200, { hp: 1000, max: 1000 }, 'saseul')
    if (kind === 'fly') {
      const body = add(185, { st: 'air', vx: 300 })
      body.fly = { by: 'bat', power: 20, hits: new Set([body]) }
      flyHit(w, body, target)
    } else if (kind === 'reflect') {
      const s = { x: 200, y: 222, z: 30, dmg: 10, vx: -140, kind: 'orb' }
      reflect(w, s, p, true)
      return s.dmg
    } else shotHit(w, { kind, vx: 260, x: 200, y: 222, dmg: 22, pierce: 0 }, target)
    return 1000 - target.hp
  }
  for (const [id, k, ratio] of [
    ['gloves', 'fly', 1.3],
    ['guardian', 'reflect', 1.5],
    ['tape', 'ball', 1.4],
    ['tape', 'coal', 1.4],
  ]) {
    assert.ok(Math.abs(damage(id, k) - ratio * damage(null, k)) <= 1.1, k)
  }
})

test('DUO previews do not roll cards, waiting is bounded, and only broken pairs are lost', () => {
  const run = new Run({ seed: 901, locked: [] })
  const card = (id) => ({ id, type: 'charm', r: 0 })
  run.take(card('iron_bat'))
  const before = JSON.stringify(run)
  assert.deepEqual(
    run.newDuos(card('wind_dodge')).map((d) => d.id),
    ['gale']
  )
  assert.equal(JSON.stringify(run), before)
  run.take(card('wind_dodge'))
  run.rng.chance = () => false
  for (let n = 1; n <= 3; n++)
    assert.equal(
      run.offers('wind').some((c) => c.id === 'gale'),
      n === 3
    )
  run.take({ type: 'duo', id: 'gale' })
  assert.deepEqual(
    run.lostDuos(card('fire_bat')).map((d) => d.id),
    ['gale']
  )
  run.take(card('fire_bat'))
  assert.ok(!run.build.has.has('gale'))
})

test('two wolves on offset lanes cannot keep retreating from a stationary player', () => {
  const { add, step } = lab('danbi', 5)
  const pack = [
    add(48, { st: 'move', yOff: -18, cd: 0 }, 'wolf'),
    add(268, { st: 'move', yOff: 18, cd: 0 }, 'wolf'),
  ]
  const acted = new Set()
  for (let i = 0; i < 300; i++) {
    step()
    for (const e of pack) if (e.st === 'tell') acted.add(e)
  }
  assert.equal(acted.size, 2)
})

test('teaching wave enters from offscreen, fans out and waits for the go signal', () => {
  for (const char of chars) {
    const run = new Run({ char, seed: 8 })
    run.rookie = true
    const w = new World(run, run.makeRoom(run.choices()[0]))
    w.step(blankFrame())
    assert.equal(w.enemies.length, 3)
    for (const e of w.enemies) assert.ok(e.x > w.cam.x + 320)
    const times = new Map()
    for (let i = 0; i < 80 && w.phase === 'intro'; i++) {
      w.step(blankFrame())
      for (const e of w.enemies) if (e.x < 320 && !times.has(e)) times.set(e, i)
    }
    assert.equal(new Set(times.values()).size, 3)
    assert.equal(w.stats.hurt, 0)
    const ys = w.enemies.map((e) => e.y)
    assert.ok(Math.max(...ys) - Math.min(...ys) > 35)
  }
})

test('opening line drive works on both routes without forced input or a free hit', () => {
  for (const char of chars)
    for (const row of [0, 1])
      for (let seed = 1; seed <= 20; seed++)
        for (const delay of [0, 24, 54]) {
          const run = new Run({ seed, char })
          run.rookie = true
          const w = new World(run, run.makeRoom(run.choices()[row]))
          assert.ok(w.room.opener)
          let flash
          for (let i = 0; i < 70 && w.phase === 'intro'; i++) w.step(blankFrame())
          for (let i = 0; i < delay + 150; i++) {
            if (flash == null && w.player.st === 'charge' && w.player.chargeLvl === 2) flash = i
            w.step({ ...blankFrame(), a: i >= delay && (flash == null || i < flash + 6), pa: i === delay })
          }
          assert.equal(w.phase, 'go')
          assert.equal(w.stats.kills, 3)
          assert.ok(w.stats.homer >= 1)
          assert.equal(w.stats.hurt, 0)
        }
  const r = new Run({ gate: 1, seed: 7 })
  assert.ok(!r.makeRoom(r.choices()[0]).opener)
})

test('crowds leave the striking lane to circle behind, including on both floor edges', () => {
  for (const dir of [-1, 1])
    for (const edge of [-1, 0, 1]) {
      const { w, p, add, step } = lab()
      p.inv = 10
      p.y = edge < 0 ? w.floor[0] : edge > 0 ? w.floor[1] : 225
      const lead = add(p.x + dir * 55, { st: 'move', cd: 0 })
      const wing = add(p.x + dir * 91, { st: 'move', cd: 0 })
      const wait = add(p.x + dir * 125, { st: 'move', cd: 2.3 })
      let crossed = false,
        waited = false,
        swung = false
      for (let i = 0; i < 220; i++) {
        step()
        if (lead.st === 'tell') swung = true
        if (Math.abs(wing.x - p.x) < 6 && Math.abs(wing.y - p.y) > 13) crossed = true
        if (Math.abs(wait.y - p.y) > 14) waited = true
        for (const e of w.enemies) assert.ok(e.y >= w.floor[0] && e.y <= w.floor[1])
      }
      assert.ok(swung && crossed && waited, JSON.stringify({ dir, edge, swung, crossed, waited }))
    }
})

test('a telegraphed punch stays on its line after a sidestep', () => {
  for (const dir of [-1, 1]) {
    const { p, add, step } = lab()
    const e = add(p.x + 27, { st: 'move', cd: 0 })
    step()
    assert.equal(e.st, 'tell')
    const y = e.y
    step({ y: dir }, 20)
    step({}, 32)
    assert.ok(Math.abs(y - p.y) > 15)
    assert.equal(e.y, y)
    assert.equal(p.hp, 100)
  }
})

test('diagonal movement bypasses a grab, a straight push still grabs, and running retains depth control', () => {
  for (const char of chars) {
    for (const y of [-1, 0, 1]) {
      const { p, add, step } = lab(char)
      add(p.x + 17, { st: 'hurt', stun: 2, y: p.y + y * 3 })
      step({ x: 1, y }, 9)
      assert.equal(p.st === 'grab', y === 0)
    }
    const { p, step } = lab(char)
    step({ x: 1 })
    step({})
    step({ x: 1, y: 1 }, 12)
    assert.ok(p.running)
    assert.ok(p.y > 232)
  }
})

test('daily challenges roll over at Seoul midnight across calendar years', () => {
  assert.equal(daySeed(new Date('2025-12-31T14:59:59.999Z')), 20251231)
  assert.equal(daySeed(Date.parse('2025-12-31T15:00:00.000Z')), 20260101)
})

test('a boss shaking off OPENING respects a lethal knockdown, invulnerability and a normal push', () => {
  for (const state of ['knock', 'invincible', 'idle']) {
    const { w, b, p, step } = bossRoom(6, 'rush')
    Object.assign(b, { st: 'stagger', t: 2.1, mv: null })
    if (state === 'knock') {
      p.hp = 1
      w.hurt(9, b, { dir: 1 })
      w.hitstop = 0
    } else if (state === 'invincible') p.inv = 0.45
    step()
    assert.equal(b.st, 'move')
    if (state === 'knock') {
      assert.equal(p.st, 'knock')
      for (let i = 0; i < 120; i++) step()
      assert.equal(p.st, 'dead')
      assert.equal(p.hp, 0)
      w.respawn()
      assert.ok(p.hp > 0 && !p.dying)
    } else assert.equal(p.st, state === 'idle' ? 'hurt' : 'idle')
  }
})

test('a light midair interruption lands before returning control', () => {
  const { w, p, step } = lab()
  step({ b: true, pb: true })
  step({}, 5)
  assert.ok(p.z > 0)
  assert.equal(w.hurt(3, null), true)
  step({}, 45)
  assert.equal(p.st, 'idle')
  assert.equal(p.z, 0)
  assert.equal(p.vz, 0)
})

test('air dodge lands at every point of a jump and restores floor-hit vulnerability', () => {
  for (const char of chars)
    for (let delay = 0; delay <= 32; delay++) {
      const { p, w, step } = lab(char)
      step({ b: true, pb: true })
      step({}, delay)
      step({ c: true, pc: true, x: 1 })
      assert.equal(p.st, 'dodge')
      const initial = p.z
      assert.ok(initial >= 0)
      for (let i = 0; i < 19; i++) {
        const old = p.z
        step()
        assert.ok(p.z >= 0 && p.z <= old)
      }
      assert.equal(p.st, 'idle')
      assert.equal(p.z, 0)
      assert.equal(p.vz, 0)
      assert.equal(p.inv, 0)
      const hp = p.hp
      w.hazards.push({
        kind: 'shock',
        x: p.x - 1,
        y: p.y,
        dirs: [1],
        speed: 60,
        max: 100,
        r: 0,
        dmg: 5,
        t: 0,
        life: 1,
      })
      step()
      assert.equal(p.hp, hp - 5)
    }
})

test('a buffered rising attack and a chained dodge cannot strand the slugger above the floor', () => {
  for (const char of chars)
    for (const chain of [false, true]) {
      if (chain && char === 'danbi') continue
      const { p, step } = lab(char)
      step({ b: true, pb: true })
      step({}, 13)
      assert.ok(p.z > 30)
      step({ c: true, pc: true, x: 1 })
      step({}, 3)
      assert.ok(p.z > 0 && p.z < 35)
      if (chain) {
        const before = p.dodges
        step({ c: true, pc: true, x: -1 })
        step({}, 4)
        assert.equal(p.dodges, before - 1)
      }
      step({ a: true, pa: true })
      step({}, 7)
      assert.equal(p.st, 'atk')
      assert.equal(p.atk.kind, 'bat')
      assert.equal(p.z, 0)
      step({}, 40)
      assert.equal(p.st, 'idle')
      assert.equal(p.z, 0)
      assert.equal(p.vz, 0)
    }
})

test('regular hits cap before damage modifiers, boss hits bypass it and one HP remains playable', () => {
  for (const char of chars) {
    for (const [risk, guard] of [
      [1, 1],
      [1.2, 1],
      [1.05, 0.85],
      [1.2, 0.8 * 0.85],
    ]) {
      const { run, w, p, add } = lab(char)
      run.hurtMul = risk
      w.b.dmgTaken = guard
      const max = w.b.maxHp
      assert.equal(w.hurt(999, add(), { dir: -1 }), true)
      assert.equal(p.hp, max - Math.round(max * 0.35 * risk * guard))
    }
    const { w, p, add } = lab(char)
    const boss = add(193, {}, 'heukbeom')
    assert.equal(w.hurt(w.b.maxHp - 1, boss, { dir: -1 }), true)
    assert.equal(p.hp, 1)
    assert.ok(!p.dying)
    p.inv = 0
    w.frames++
    assert.equal(w.hurt(1, boss, { dir: -1 }), true)
    assert.equal(p.hp, 0)
    assert.equal(p.dying, true)
  }
})

test('the red edge matches actual feet at either side of a pillar, bolt and slam', () => {
  for (const kind of ['pillar', 'bolt', 'slam'])
    for (const axis of ['x', 'y'])
      for (const sign of [-1, 1])
        for (const inside of [false, true]) {
          const { w, p } = lab()
          const h = {
            kind: kind === 'slam' ? 'slam' : 'pillar',
            bolt: kind === 'bolt',
            x: p.x,
            y: p.y,
            r: 18,
            warn: 0.85,
            t: 0.84,
            life: 1.2,
            dmg: 12,
          }
          w.hazards = [h]
          const limit = axis === 'x' ? 18 : 7.56
          if (axis === 'y') assert.equal(markDepth(h), limit)
          p[axis] += sign * (limit + (inside ? -0.05 : 0.05))
          updateHazards(w, 1 / 60)
          assert.ok(h.fired)
          assert.equal(p.hp, inside ? 88 : 100)
          if (kind !== 'slam') {
            assert.equal(pillarLive(h), !inside)
            updateHazards(w, 0.23)
            assert.equal(pillarLive(h), false)
          }
        }
})

test('Wolha tracks the feet until halfway through the warning, then the spot stays put', () => {
  const { w, b, p, step } = bossRoom(4, 'pillars')
  b.rule = 'homing'
  for (let f = 0; f < 70 && !b.mv?.pils?.length; f++) step()
  const h = w.hazards.find((a) => a.kind === 'pillar')
  assert.ok(h && tracking(h))
  const start = h.x
  p.x -= 50
  for (let f = 0; f < 50 && tracking(h); f++) step()
  assert.ok(!h.fired && h.x < start && h.t >= 0.425 && !tracking(h))
  const point = [h.x, h.y]
  p.x += 80
  for (let f = 0; f < 50 && !h.fired; f++) {
    step()
    assert.deepEqual([h.x, h.y], point)
  }
  assert.ok(h.fired)
  assert.equal(p.hp, 100)
})

test('the marked boss strike includes the foot on either edge, never the next pixel', () => {
  for (const dir of [-1, 1]) {
    const b = meleeBounds({ x: 155, y: 220, dir }, 64, 12, 0)
    for (const dx of [-10, -9, 0, 72, 73, 74])
      for (const dy of [-13, -12, 0, 12, 13])
        assert.equal(
          inMelee(b, { x: 155 + dir * dx, y: 220 + dy }),
          dx >= -9 && dx <= 73 && Math.abs(dy) <= 12
        )
  }
})

test('club, swipe and claw plant each strike. A crossover avoids one hit and gets a fresh warning', () => {
  for (const [n, move] of [
    [2, 'club'],
    [5, 'swipe'],
    [6, 'claw'],
  ])
    for (const dir of [1, -1]) {
      const { b, p, step } = bossRoom(n, move)
      const x = b.x,
        hp = p.hp
      b.vx = 90 * dir
      b.vy = 40
      p.x = x + dir * 48
      step()
      const m = b.mv
      assert.equal(m.strike.dir, dir)
      p.x = x - dir * 48
      for (let i = 0; i < 90 && m.step < 2; i++) step()
      assert.equal(m.step, 2)
      assert.equal(p.hp, hp)
      assert.equal(b.x, x)
      assert.equal(b.y, 220)
      step()
      assert.equal(m.strike.dir, -dir)
      assert.ok(m.windup >= 0.28)
      for (let i = 0; i < 60 && p.hp === hp; i++) step()
      assert.ok(p.hp < hp, move)
    }
})

test('breaking the marked piece interrupts the bite even if a second scrap remains', () => {
  const { w, b, step } = bossRoom(5, 'eat')
  // above its RAGE line, so the break is the only thing that can stop the bite
  const hp = (b.hp = Math.round(b.max * 0.6))
  const scrap = {
    kind: 'scrap',
    x: b.x,
    y: b.y,
    landed: true,
    t: 0,
    drop: 0,
    life: 30,
    from: b,
    r: 16,
    ry: 8,
  }
  const spare = { ...scrap, x: b.x + 60 }
  w.hazards.push(scrap, spare)
  step()
  assert.equal(b.mv.meal, scrap)
  w.breakScrap(scrap)
  step()
  step()
  assert.equal(b.st, 'stagger')
  assert.equal(b.hp, hp)
  assert.ok(!spare.gone)
})
test('the third melee attacker advances only once the player has room to escape', () => {
  for (const dir of [-1, 1]) {
    const { w, p } = lab('taejin', 5)
    w.cap.melee = 3
    p.x = dir > 0 ? w.left + 3 : w.right - 3
    assert.ok(w.takeToken({}, 'melee'))
    assert.ok(w.takeToken({}, 'melee'))
    const next = {}
    assert.ok(!w.takeToken(next, 'melee'))
    p.x = w.midX
    assert.ok(w.takeToken(next, 'melee'))
  }
})
test('a pair of wolves at the wall takes turns and brakes within reach. Walking up escapes the lunge', () => {
  for (const dir of [1, -1])
    for (const sidestep of [false, true]) {
      const { w, p, add, step } = lab('taejin', 5)
      p.x = dir > 0 ? w.left + 4 : w.right - 4
      w.cam.x = dir > 0 ? 0 : W - VW
      const hp = p.hp
      const pair = [90, 130].map((x) => add(p.x + dir * x, { st: 'move', cd: 0, vx: -dir * 100 }, 'wolf'))
      const [a, b] = pair
      const x = a.x
      step()
      assert.equal(a.st, 'tell')
      assert.equal(a.kind, 'lunge')
      assert.equal(a.x, x)
      assert.equal(b.st, 'move')
      for (let i = 0; i < 60 && a.st !== 'act'; i++) step()
      assert.equal(a.st, 'act')
      if (sidestep) p.y -= 15
      for (let i = 0; i < 50 && a.st !== 'rec'; i++) step()
      assert.equal(a.st, 'rec')
      assert.ok(Math.abs(a.x - p.x) >= 18)
      assert.equal(b.st, 'move')
      assert.equal(p.hp < hp, !sidestep)
      assert.ok(Math.abs(b.y - a.y) > 10)
    }
})
test('a fast boss with a lost life does not award an S even after three S rooms', () => {
  assert.equal(rankStage(['S', 'S', 'S'], { fast: true, noHit: false, deaths: 1 }), 'A')
  assert.equal(rankStage(['S', 'S', 'S'], { fast: true, noHit: false, deaths: 0 }), 'S')
})
test('GO and CLEAR cannot consume the next room’s special', () => {
  for (const phase of ['clear', 'go', 'fight']) {
    const { p, w, step } = lab()
    p.sp = 100
    w.phase = phase
    step({ d: true, pd: true })
    assert.equal(p.sp, phase === 'fight' ? 0 : 100)
  }
})
test('a paid redraw offers a new option and cork excludes the unusable sweet spot upgrade', () => {
  for (let seed = 1; seed <= 100; seed++)
    for (const school of [null, 'soul', 'iron', 'fire', 'wind', 'thunder']) {
      const run = new Run({ seed, locked: [] })
      const prev = run.offers(school).map((c) => c.id)
      const next = run.offers(school, 0, prev)
      assert.equal(next.length, 3)
      assert.ok(next.some((c) => !prev.includes(c.id)))
      run.addRelic('cork')
      assert.notEqual(run.boonCard([])?.id, 'timing')
    }
})

test('a wall-side shield steps out from behind Geumgap, then can attack once the lane opens', () => {
  for (const dir of [1, -1]) {
    const { w, p, step, add } = lab('taejin', 4)
    w.cam.x = dir > 0 ? 0 : W - VW
    p.x = dir > 0 ? w.left + 3 : w.right - 3
    const cap = spawnEnemy(w, 'guard', p.x + dir * 43, p.y, { elite: true, bounty: true })
    Object.assign(cap, { st: 'tell', kind: 'melee', tell: 10, t: 0, dir: -dir, inv: 0 })
    w.enemies.push(cap)
    const shield = add(p.x + dir * 38, { st: 'move', cd: 0 }, 'guard')
    step({}, 30)
    assert.equal(shield.st, 'move')
    assert.ok(!shield.token)
    assert.ok(Math.abs(shield.y - cap.y) > 12)
    w.enemies.splice(w.enemies.indexOf(cap), 1)
    for (let n = 0; n < 120 && shield.st === 'move'; n++) step()
    assert.equal(shield.st, 'tell')
    assert.equal(shield.token, 'melee')
  }
})

test('FINAL RAGE commits both volleys to the marked rows even when the player crosses', () => {
  for (const dir of [-1, 1]) {
    const { w, b, p, step } = bossRoom(6, 'fire')
    b.phase = 3
    b.hp = Math.round(b.max * 0.2)
    p.x = b.x + dir * 96
    p.inv = 20
    step()
    const aim = b.mv.fire
    assert.equal(aim.dir, dir)
    assert.equal(new Set(aim.rows).size, 4)
    p.x = b.x - dir * 96
    const waves = []
    for (let t = 0; t < 110; t++) {
      step()
      if (w.shots.length) {
        for (const shot of w.shots) assert.equal(Math.sign(shot.vx), dir)
        waves.push(w.shots.map((s) => s.y))
        w.shots.length = 0
      }
    }
    assert.deepEqual(waves, [aim.rows, aim.rows])
  }
})

test('FINAL RAGE ends random reinforcements and leaves enemies already on the floor', () => {
  const { w, b } = bossRoom(6, 'claw')
  b.phase = 2
  w.trickleT = 0
  w.trickle(1 / 60)
  const adds = w.enemies.filter((e) => e !== b)
  assert.equal(adds.length, 1)
  b.phase = 3
  w.trickle(10)
  assert.deepEqual(
    w.enemies.filter((e) => e !== b),
    adds
  )
})

test('both walls of fire spare the gap and hit a foot on a warned row', () => {
  for (const dir of [-1, 1]) {
    const { w, b, p, step } = bossRoom(6, 'fire')
    b.phase = 3
    b.hp = Math.round(b.max * 0.2)
    p.x = b.x + dir * 84
    step()
    const rows = b.mv.fire.rows
    const ys = Array.from({ length: 5 }, (_, i) => w.floor[0] + 4 + ((w.floor[1] - w.floor[0] - 8) * i) / 4)
    const gap = ys.find((y) => !rows.includes(y))
    const row = rows.reduce((a, b) => (Math.abs(a - gap) < Math.abs(b - gap) ? a : b))
    const toward = Math.sign(gap - row)
    let waves = 0
    for (let t = 0; t < 103; t++) {
      step()
      if (!w.shots.length) continue
      waves++
      for (const shot of w.shots) shot.x = p.x
      const hp = p.hp
      p.y = gap
      updateShots(w, 0, 0)
      assert.equal(p.hp, hp)
      p.y = row + 9 * toward
      updateShots(w, 0, 0)
      assert.equal(p.hp, hp)
      p.y = row + 8 * toward
      updateShots(w, 0, 0)
      assert.ok(p.hp < hp)
      w.shots.length = 0
      Object.assign(p, { inv: 0, st: 'idle', vx: 0, vy: 0, y: gap })
    }
    assert.equal(waves, 2)
  }
})
