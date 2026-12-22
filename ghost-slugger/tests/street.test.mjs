// Regression checks for the continuous campaign. The pre-v5 route tests
// deliberately still create legacy Run objects, to keep old saves playable.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { ENEMIES } from '../src/data/enemies.js'
import { CAST } from '../src/data/route.js'
import { serve } from '../src/data/food.js'
import { Run, TOLL } from '../src/sim/run.js'
import { StreetWorld, makeStreet } from '../src/sim/street.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { PLAYS, playPose } from '../src/sim/showdowns.js'
import { onDodgeEnd, reflect } from '../src/sim/procs.js'
import { looseChange } from '../src/sim/street-events.js'
import { STREET_Y, MIDDLE } from '../src/sim/passage.js'
import { DT, LEFT } from '../src/sim/world.js'
import { updateShots, updateHazards } from '../src/sim/shots.js'
import { crewStart } from '../src/sim/crew.js'
import { spawnEnemy, updateEnemy } from '../src/sim/enemy.js'
import { Bot } from '../src/sim/bot.js'
import { fixedRun } from './lib/nights.mjs'

const atlas = JSON.parse(readFileSync(new URL('../assets/gen/sprites.json', import.meta.url)))
// `fixed` is the 7.0 street, row by row. A district suspended by 7.0
// still finishes on it, and its set pieces sit at known rows.
function street(stage = 0, seed = 37, fixed = false) {
  const o = { seed, stage, arcade: true, locked: [], known: [] }
  return new StreetWorld(fixed ? fixedRun(o) : new Run(o))
}
function at(stage, i, fixed = false) {
  const w = street(stage, 37, fixed)
  if (i === 0) return w
  const block = w.blocks.at(i)
  w.cam.x = block.at
  w.left = w.cam.x + LEFT
  w.right = w.cam.x + VW - LEFT
  w.player.x = w.left + 57
  w.props = []
  w.enterBlock(block.index)
  return w
}
function until(w, done, count = 480, frame = blankFrame) {
  for (let i = 0; i < count && !done(); i++) w.step(frame(w))
  assert.ok(
    done(),
    'stage ' +
      (w.stage + 1) +
      ' frame ' +
      w.frames +
      ' ' +
      w.phase +
      ' ' +
      w.player.st +
      ' ' +
      w.boss?.st +
      ' ' +
      w.boss?.mv?.id
  )
}
function foe(w, type, props = {}) {
  const e = spawnEnemy(w, type, w.player.x + 25, w.player.y)
  w.enemies.push(Object.assign(e, { dir: -1, st: 'move' }, props))
  return e
}
function opening(stage) {
  const w = at(stage, -1)
  until(w, () => w.boss?.mv)
  return w
}
function copy(w) {
  const { run, state } = JSON.parse(JSON.stringify({ run: w.run, state: captureStreet(w) }))
  return restoreStreet(Run.fromJSON(run), state)
}

test('the charging lane survives a jump, forward dodge and a cold reload', () => {
  for (const seed of [1, 29, 6403]) {
    let w = street(0, seed)
    until(w, () => w.phase === 'fight')
    w.step({ ...blankFrame(), b: true, pb: true })
    until(w, () => w.player.z > 18)
    w.step({ ...blankFrame(), c: true, pc: true })
    until(w, () => w.player.st === 'dodge')
    until(w, () => w.player.st === 'idle')
    w = copy(w)
    for (let i = 0; i < 20; i++) w.step(blankFrame())
    w.step({ ...blankFrame(), pa: true, a: true })
    until(
      w,
      () => w.player.chargeLvl === 2,
      100,
      () => ({ ...blankFrame(), a: true })
    )
    w.step({ ...blankFrame(), ra: true })
    until(w, () => w.stats.kills === 3, 70)
  }
})

test('all six streets are contiguous, densely staffed and end with one playable boss', () => {
  const roster = new Set()
  // Every night draws its own street; a dozen nights meet every regular.
  for (let seed = 37; seed < 50; seed++)
    for (let stage = 0; stage < 6; stage++) {
      const w = street(stage, seed)
      let end = 0,
        bottom = STREET_Y,
        travel = 0,
        amount = 0,
        totals = 0
      const seen = new Set()
      assert.deepEqual(w.blocks, makeStreet(w.run))
      for (const b of w.blocks) {
        assert.equal(b.at, end)
        assert.equal(b.y0, bottom)
        assert.equal(b.travel, travel)
        travel += b.end - b.at + Math.abs(b.y1 - b.y0)
        bottom = b.y1
        end = b.end
        if (b.kind === 'boss') {
          assert.equal(b.index, w.blocks.length - 1)
          assert.equal(b.waves[0].list[0].type, w.run.stageDef.boss)
          assert.ok(w.blocks[b.index - 1].crowd)
          break
        }
        totals++
        assert.ok(!seen.has(b.name))
        seen.add(b.name)
        const cast = b.waves.flatMap((a) => a.list)
        if (b.rest) {
          // The breather: a stray purse, nobody to fight.
          assert.deepEqual(
            cast.map((a) => a.type),
            ['goldbag']
          )
          continue
        }
        const most = b.crowd ? 13 : 5
        assert.ok(b.waves.length >= (b.event === 'roadblock' ? 3 : 2) && b.waves.length <= most, b.name)
        assert.ok(cast.length >= 8, b.name)
        if (b.crowd) assert.ok(cast.some((a) => a.side === 'L') && cast.some((a) => a.side === 'R'))
        for (const a of cast) {
          const def = ENEMIES[a.type]
          assert.ok(def && !def.boss, b.name + ' ' + a.type)
          for (const k of def.sprite) assert.ok(atlas[k], k)
          roster.add(a.type)
        }
        amount += cast.length
      }
      assert.ok(totals >= 10 && totals <= 11, `${stage} ${totals}`)
      assert.ok(travel > 5600 && end > 4800 && amount >= 140, `${travel} ${end} ${amount}`)
    }
  for (const type of Object.values(CAST)) assert.ok(roster.has(type), type)
  assert.equal(roster.size, 47)
})

test('v5.2 suspends keep their original formation order, flanks and champions', () => {
  const count = (list) => list.reduce((n, r) => n + r.waves.length, 0)
  const foes = (list) => list.flatMap((r) => r.waves.flatMap((w) => w.list)).map((e) => e.type)
  const sizes = new Set()
  let oldPacks = 0,
    packs = 0
  for (let i = 0; i < 6; i++) {
    const run = street(i).run
    const full = makeStreet(run, false, false).slice(0, -1)
    const paced = makeStreet(run, false, true, 5).slice(0, -1)
    oldPacks += count(full)
    packs += count(paced)
    const fraction = foes(paced).length / foes(full).length
    assert.ok(fraction >= 0.65 && fraction <= 0.8)
    for (const [j, r] of paced.entries()) {
      sizes.add(r.waves.length)
      for (const field of ['name', 'leader', 'event', 'beat']) assert.equal(r[field], full[j][field])
      assert.equal(r.waves.at(-1).list[0].bounty, r.leader ? true : undefined)
      assert.deepEqual(
        foes([r]).slice(-full[j].waves.at(-1).list.length),
        full[j].waves.at(-1).list.map((e) => e.type)
      )
    }
  }
  assert.deepEqual([...sizes].sort(), [2, 3, 4])
  assert.equal(oldPacks, 417)
  assert.equal(packs, 283)
})

test('stairs and their cross streets stay open together, including after a mid-corner save', () => {
  let bends = 0,
    blocks = 0
  const signs = new Set()
  for (let stage = 0; stage < 6; stage++) {
    const list = street(stage).blocks
    assert.ok(list.some((r) => r.pass))
    for (const room of list) {
      const pass = room.pass
      if (!pass) continue
      if (pass.first === room.index) bends++
      blocks++
      signs.add(pass.dir)
      const w = at(stage, room.index)
      w.queue = []
      w.enemies = []
      w.wave = w.room.waves.length - 1
      w.finishBlock()
      assert.equal(w.atExit(), false)
      const origin = w.cam.x
      const move = (x, y) => ({ ...blankFrame(), x, y })
      if (pass.kind !== 'lift') {
        for (let k = 0; k < 42; k++) w.step(move(1, -pass.dir))
        assert.equal(w.room.index, room.index)
        assert.equal(w.cam.y, room.y0)
      }
      until(
        w,
        () => Math.abs(w.cam.y - room.y0) > 55,
        230,
        () => move(0, pass.dir)
      )
      if (pass.kind !== 'lift') assert.ok(w.cam.x > origin + 16)
      assert.ok(w.cam.x < room.end)
      assert.equal(w.room.index, room.index)
      const saved = JSON.parse(JSON.stringify({ snapshot: captureStreet(w), run: w.run }))
      const copy = restoreStreet(Run.fromJSON(saved.run), saved.snapshot)
      for (let k = 0; k < 840 && w.room.index === room.index; k++) {
        const input = move(1, pass.dir)
        w.step(input)
        copy.step({ ...input })
        assert.deepEqual(copy.floor, w.floor)
        assert.equal(copy.cam.x, w.cam.x)
        assert.equal(copy.cam.y, w.cam.y)
        assert.equal(copy.player.y, w.player.y)
        assert.equal(copy.belt.index, w.belt.index)
        assert.ok(!w.trans)
      }
      assert.equal(w.room.index, room.index + 1, room.name)
      // The new opening may move immediately by at most one tick.
      assert.ok(Math.abs(w.cam.y - room.y1) <= 132 * DT + 1e-6)
      assert.ok(Math.abs(w.cam.x - room.end) <= 188 * DT + 1e-6)
      assert.ok(Math.abs(w.player.y - w.cam.y - MIDDLE) <= 42.51)
    }
  }
  // At least one landing a district, each two or three blocks long.
  assert.ok(bends >= 6 && blocks >= 2 * bends, `${bends} ${blocks}`)
  assert.deepEqual([...signs].sort(), [-1, 1])
})

test('a pre-stair street keeps its original world coordinates on disk', () => {
  const w = street(2)
  w.blocks = makeStreet(w.run, true)
  const i = 8
  w.cam.x = w.blocks[i].at
  w.player.x = w.cam.x + 94
  w.enterBlock(i)
  delete w.belt.bends
  delete w.belt.rise
  const save = JSON.parse(JSON.stringify({ snapshot: captureStreet(w), run: w.run }))
  const copy = restoreStreet(Run.fromJSON(save.run), save.snapshot)
  assert.equal(copy.room.at, w.room.at)
  assert.equal(copy.player.x, w.player.x)
  assert.equal(
    copy.blocks.some((r) => r.pass),
    false
  )
  for (let k = 0; k < 60; k++) copy.step(blankFrame())
  assert.equal(copy.cam.y, STREET_Y)
})

test('runway on the teaching pack, no score/menu cuts for the first hundred kills', () => {
  const w = street()
  const bot = new Bot('average', 239)
  const player = w.player,
    run = w.run
  let prior = 0,
    combatScroll = 0
  until(w, () => w.phase === 'fight')
  assert.ok(w.belt.gate > 0)
  assert.equal(w.enemies.length, 3)
  assert.equal(w.queue.length, 0)
  until(
    w,
    () => run.kills >= 100,
    16500,
    () => {
      assert.equal(w.player, player)
      assert.equal(w.trans, null)
      assert.ok(w.phase === 'fight' || w.phase === 'go')
      assert.ok(w.cam.x >= prior)
      if (w.phase === 'fight' && prior < w.cam.x) combatScroll++
      prior = w.cam.x
      if (w.player.st === 'dead' && w.player.t > 1.3) w.respawn()
      return bot.frame(w)
    }
  )
  assert.ok(combatScroll > 1000)
  assert.ok(w.cam.x > VW * 7)
  assert.ok(w.belt.index >= 5)
})

test('a rear pursuer, his projectile, a weapon and a live combo cross a seam together', () => {
  const w = at(0, 1)
  w.queue = []
  w.wave = w.room.waves.length - 1
  const e = foe(w, 'gungsu')
  const edge = w.room.end
  w.cam.x = edge
  const dy = w.room.y1 - w.cam.y
  w.cam.y = w.room.y1
  w.floor = w.floor.map((v) => v + dy)
  w.player.y += dy
  e.y += dy
  w.left = edge + LEFT
  w.right = edge + VW - LEFT
  w.player.x = edge + 100
  e.x = edge + 30
  w.shots.push({ from: e, x: e.x, y: e.y })
  const cracker = { kind: 'cracker', x: e.x, y: e.y, lit: 0.4 }
  w.items.push(cracker)
  w.combo = 27
  w.director(DT)
  assert.equal(w.cam.x, edge)
  assert.equal(w.belt.index, 2)
  assert.equal(w.enemies[0], e)
  assert.equal(w.shots[0].from, e)
  assert.ok(w.items.includes(cracker))
  assert.equal(cracker.lit, 0.4)
  assert.equal(w.combo, 27)
  assert.equal(w.phase, 'fight')
  assert.equal(w.trans, null)
  assert.ok(w.queue.length > 0)
})

test('no skipping a lieutenant or a surviving enemy at the boss gate', () => {
  const duel = street(0).blocks.findIndex((b) => b.leader)
  assert.ok(duel > 0)
  for (const i of [duel, -2]) {
    const w = at(0, i)
    w.queue = []
    w.wave = w.room.waves.length - 1
    const e = foe(w, 'guard')
    w.cam.x = w.room.end
    w.cam.y = w.room.y1
    const current = w.room
    w.director(DT)
    assert.equal(w.room, current)
    e.dead = true
    w.director(DT)
    assert.equal(w.phase, 'go')
    w.director(DT)
    assert.equal(w.room.index, current.index + 1)
  }
})

test('every locality has its own menu, without consuming the next combat roll', () => {
  const dishes = new Set()
  for (let stage = 0; stage < 6; stage++) {
    const w = street(stage)
    const rng = w.rng.s
    for (const k of ['rice', 'chicken', 'soda'])
      for (let n = 0; n < 5; n++) {
        const id = serve(w, k)
        assert.ok(atlas['meal:' + id])
        dishes.add(id)
      }
    assert.equal(w.rng.s, rng)
  }
  assert.equal(dishes.size, 16)
  for (let n = 0; n < 16; n++) assert.ok(atlas['loot:' + n])
})

test('two simultaneous prizes fan out before a single bite pays HP or full-health score', () => {
  const w = street()
  const p = w.player
  p.hp = w.b.maxHp - 55
  w.drop(p.x, p.y, 'rice')
  w.drop(p.x, p.y, 'chicken')
  const [a, b] = w.pickups
  assert.ok(a.vx * b.vx < 0)
  for (const k of w.pickups) k.magnet = true
  for (let j = 0; j < 18; j++) w.updatePickups(DT)
  assert.equal(p.hp, w.b.maxHp - 55)
  for (let j = 0; j < 75; j++) {
    w.updatePickups(DT)
    w.pickups = w.pickups.filter((k) => !k.gone)
  }
  assert.equal(p.hp, w.b.maxHp)
  assert.equal(w.pickups.length, 0)
  assert.ok(w.fx.some((f) => f.type === 'text' && f.meal != null))
  const before = w.run.score
  w.drop(p.x, p.y, 'chicken')
  const k = w.pickups[0]
  k.t = 1
  k.z = k.vx = k.vz = 0
  w.updatePickups(DT)
  assert.equal(w.run.score - before, 2500)
})

test('gold is banked at full health, first aid spends once, inflation charges a quarter more', () => {
  for (const gate of [0, 2]) {
    const w = new StreetWorld(new Run({ seed: 5, arcade: true, gate }))
    const cost = TOLL.first * (gate ? 1.25 : 1)
    w.run.coins = cost
    w.spendCoins()
    assert.equal(w.run.coins, cost)
    w.player.hp -= 12
    w.spendCoins()
    assert.equal(w.run.coins, 0)
    assert.equal(w.player.hp, w.b.maxHp)
  }
})

test('a seal changes the equipped build on the street and still works after a save', () => {
  const w = at(0, 1)
  const gift = w.belt.loot
  w.fieldDrop(w.player.x, w.player.y)
  const v = copy(w)
  const k = v.pickups.find((k) => k.kind === 'seal')
  assert.deepEqual(k.loot, gift)
  k.magnet = true
  for (let n = 0; n < 100 && !k.gone; n++) v.updatePickups(DT)
  assert.ok(v.run.owned(gift.id))
  assert.equal(v.b, v.run.build)
  assert.equal(v.belt.loot, null)
  assert.equal(v.phase, 'fight')
})

test('the bonus courier pays three times and escaping never holds a street hostage', () => {
  const cards = new Set()
  for (let seed = 1; seed <= 16; seed++) {
    const w = street(0, seed)
    const e = foe(w, 'goldbag')
    for (let i = 0; i < 5; i++) looseChange(w, e, { kind: 'bat' })
    assert.deepEqual(
      w.pickups.map((k) => k.kind),
      ['coins', 'rice', 'card']
    )
    cards.add(w.pickups[2].value)
    w.phase = 'fight'
    w.wave = w.room.waves.length - 1
    w.director(DT)
    assert.equal(w.phase, 'go')
    assert.equal(w.run.kills, 0)
  }
  assert.ok(cards.size >= 3)
})

test('failed street defence loses the bonus, never the road', () => {
  for (const saved of [true, false]) {
    const w = at(0, 7, true)
    assert.equal(w.mod, 'siege')
    if (!saved) w.stall.hp = 0
    const before = w.run.score
    w.finishBlock()
    assert.equal(w.phase, 'go')
    assert.equal(w.mod, null)
    assert.equal(w.belt.receipt?.text === '포차를 지켰다', saved)
    if (saved) assert.ok(w.run.score - before >= 5000)
  }
})

// These are the relative positions of two formations that used to
// cancel every forward step at a stall, even with an idle runner.
for (const [stage, group] of [
  [
    0,
    [
      ['bigmask', 6.65, -3.19],
      ['talgwi', 37.4, 12.47],
      ['talgwi', 65.96, -3.09],
    ],
  ],
  [
    5,
    [
      ['talgwi', 21.08, 6.84],
      ['wolf', 52.06, -6.84],
    ],
  ],
]) {
  test(
    'raiders blocked at the stall can still wind up, strike and break away in street ' + (stage + 1),
    () => {
      const root = street(stage, 37, true)
      const w = at(
        stage,
        root.blocks.findIndex((b) => b.mod === 'siege'),
        true
      )
      assert.equal(w.mod, 'siege')
      const k = w.stall
      w.enemies = []
      w.wave = w.room.waves.length - 1
      w.queue = []
      w.props = []
      w.player.x = k.x + 31
      w.player.y = k.y + 63
      for (const [type, x, y] of group) foe(w, type, { x: k.x + x, y: k.y + y, raid: true, cd: -1, t: 1 })
      const before = k.hp
      for (let i = 0; i < 65; i++) w.step(blankFrame())
      assert.equal(k.hp, before)
      assert.ok(w.enemies.some((e) => e.raidStep))
      const resumed = copy(w)
      let wind = 0
      for (let i = 0; i < 240 && k.hp === before; i++) {
        w.step(blankFrame())
        resumed.step(blankFrame())
        if (w.enemies.some((e) => e.kind === 'raid' && e.st === 'tell')) wind++
        assert.equal(resumed.stall.hp, k.hp)
      }
      assert.ok(wind > 8, 'still gives a readable warning')
      assert.ok(k.hp < before)
    }
  )
}

test('a raider beyond striking distance turns around instead of hitting through a crowd', () => {
  const w = at(0, 7, true),
    k = w.stall
  const e = foe(w, 'talgwi', { x: k.x + 84, y: k.y, raid: true, t: 3, cd: -1, raidStep: { gap: 44, t: 0 } })
  const hp = k.hp
  updateEnemy(w, e, DT)
  assert.equal(e.raid, false)
  assert.equal(e.st, 'move')
  assert.equal(k.hp, hp)
})

test('a field machine gives a harmless pitch, perfect return turns it into a line drive', () => {
  const w = at(0, 9, true)
  for (let i = 0; i < 101; i++) w.updateCamera(DT)
  const pitch = w.shots[0]
  assert.ok(pitch.practice && pitch.reflect)
  assert.equal(pitch.dmg, 0)
  reflect(w, pitch, w.player, true, {})
  assert.equal(pitch.owner, 'p')
  assert.equal(pitch.dmg, 120)
  assert.ok(pitch.pierce >= 5)
})

import { openUp } from '../src/sim/bounty.js'
import { impactDamage } from '../src/sim/damage.js'
import { batDevice, bumper, stepDevice } from '../src/sim/devices.js'
import { openingTime } from '../src/sim/knockdown.js'
import { READ_HOLD } from '../src/sim/boss.js'
import { lagOf } from '../src/view/health.js'

test('the six boss openers have distinct moves and cannot change the phase mid-tell', () => {
  const moves = new Set()
  for (let i = 0; i < 6; i++) {
    const w = opening(i)
    const b = w.boss,
      m = b.mv
    assert.equal(m.id, PLAYS[b.type][0])
    assert.ok(m.signature)
    moves.add(m.id)
    b.hp = Math.round(b.max * 0.22)
    w.player.inv = 40
    for (let j = 0; j < 450 && m === b.mv; j++) {
      assert.equal(b.phase, 1)
      w.step(blankFrame())
    }
    assert.notEqual(b.mv, m)
    // an opener that crashes into its own mark is a read: it stays down READ_HOLD longer
    until(w, () => b.phase > 1, 180 + READ_HOLD * 60)
    // past both of the king's lines at once, he rages one phase at a time
    if (i === 5) until(w, () => b.phase > 2, 600)
    assert.equal(b.phase, i === 5 ? 3 : 2)
    until(w, () => b.mv, 240 + READ_HOLD * 60)
    assert.equal(b.mv.id, m.id)
  }
  assert.equal(moves.size, 6)
})

// No invulnerability, scripted damage, or teleport. Let each opener
// resolve once unopposed, then beat it with movement and button presses.
for (const [stage, move] of ['ram', 'battery', 'warrant', 'moon', 'magnet', 'hunt'].entries()) {
  test('a readable, playable answer to ' + move + ' topples the boss without taking damage', () => {
    const poses = new Set()
    for (const answer of [false, true]) {
      const w = opening(stage),
        p = w.player,
        e = w.boss,
        m = e.mv,
        hp = p.hp
      let bat = -60,
        dodged = false
      assert.equal(m.id, move)
      for (let i = 0; i < 500 && e.mv === m; i++) {
        const f = blankFrame()
        if (i === bat + 1) f.ra = true
        if (answer)
          switch (move) {
            case 'ram':
              if (m.step === 1 && m.t > 0.08) f.y = -1
              break
            case 'battery': {
              const pitch = w.shots.find((s) => s.owner === 'e')
              if (pitch && Math.abs(pitch.x - p.x) < 62 && i - bat > 27) {
                bat = i
                f.a = f.pa = true
              }
              break
            }
            case 'warrant':
              if (m.step < 2) {
                // Tap right twice, carry the last seal onto the reaper.
                f.x = i === 2 ? 0 : Math.sign(e.x - p.x)
                if (Math.abs(p.y - e.y) > 2) f.y = Math.sign(e.y - p.y)
              } else {
                f.y = 1
                f.x = -1
              }
              break
            case 'moon':
              if (m.safe && Math.abs(m.safe - p.y) > 1.5) f.y = Math.sign(m.safe - p.y)
              break
            case 'magnet':
              if (m.core?.landed && bat < 0) {
                bat = i
                f.a = f.pa = true
              }
              break
            case 'hunt':
              if (m.step < 4 && m.line && Math.abs(p.y - m.line.y) < 31)
                f.y = m.line.y <= w.cam.y + 136 ? 1 : -1
              if (!dodged && m.mark?.t > 0.84) {
                dodged = true
                f.c = f.pc = true
              }
              break
          }
        w.step(f)
        const key = playPose(e)
        if (key) poses.add(key)
      }
      assert.notEqual(e.mv, m)
      if (answer) {
        assert.equal(p.hp, hp)
        assert.equal(w.stats.hurt, 0)
        assert.equal(e.st, 'stagger')
        assert.equal(e.frame, e.def.fall[0])
        if (move === 'hunt') assert.equal(w.stats.perfect, 1)
        // two volleys before RAGE, three after (showdowns.js moon)
        if (move === 'moon') assert.equal(m.clean, 2)
      } else {
        assert.ok(p.hp < hp)
        assert.notEqual(e.st, 'stagger')
      }
      for (const key of e.def.play) {
        assert.ok(atlas[key], key)
        // a hunt that lands ends there; the rest of its poses show in the answered run
        if (answer || move !== 'hunt') assert.ok(poses.has(key), key)
      }
    }
  })
}

test('every boss has a full break, landing, punish, get-up and lockout', () => {
  for (let i = 0; i < 6; i++) {
    const w = opening(i)
    const e = w.boss,
      p = w.player
    p.inv = 50
    assert.equal(e.def.fall.length, 4)
    for (const k of e.def.fall) assert.ok(atlas[k], k)
    e.poise = e.poiseMax + 2
    until(w, () => e.st === 'stagger', 10)
    assert.equal(e.mv, null)
    assert.equal(e.frame, e.def.fall[0])
    until(w, () => e.t > 0.24)
    assert.ok(e.z > 12)
    assert.equal(e.frame, e.def.fall[1])
    until(w, () => e.t > 0.68)
    assert.equal(e.z, 0)
    assert.equal(e.frame, e.def.fall[2])
    assert.ok(e.fallHit)
    const hp = e.hp
    w.b.crit = 0
    assert.ok(w.hit(e, { kind: 'bat', dmg: 10, dir: 1 }))
    assert.equal(hp - e.hp, 14)
    assert.equal(e.st, 'stagger')
    assert.equal(e.poise, 0)
    until(w, () => e.t >= openingTime(e) - 0.2)
    assert.equal(e.frame, e.def.fall[3])
    until(w, () => e.st === 'move')
    assert.equal(e.z, 0)
    assert.ok(e.poiseLock > w.time + 2.9)
    w.hit(e, { dmg: 10, kind: 'charge', dir: 1 })
    assert.equal(e.poise, 0)
  }
})

test('a jab during a falling bounty never leaves it walking above the floor', () => {
  const w = at(0, 2)
  const e = spawnEnemy(w, 'talgwi', w.left + 120, w.player.y, { elite: true, bounty: true })
  e.st = 'move'
  w.enemies.push(e)
  openUp(w, e)
  until(w, () => e.t > 0.23)
  assert.ok(e.z > 8)
  w.hit(e, { kind: 'bat', dmg: 12 })
  assert.equal(e.st, 'stagger')
  until(w, () => e.st === 'move', 155)
  assert.equal(e.z, 0)
})

test('hit tiers, single-impact guard and recovery only for the latest wound', () => {
  for (const char of ['danbi', 'taejin']) {
    const w = new StreetWorld(new Run({ char, seed: 3, arcade: true }))
    const p = w.player
    assert.equal(p.hp, char === 'danbi' ? 108 : 88)
    const e = foe(w, 'talgwi')
    // read the tiers at the base scale: STAGE 1 softens a foe's blow (damage.js STREET_DAMAGE)
    e.dmgMul = 1
    const b = { def: { boss: true }, dmgMul: 1.25 }
    assert.ok(impactDamage(w, 10, e, { shot: true }) < impactDamage(w, 10, e, {}))
    assert.ok(impactDamage(w, 16, b, { down: true }) > impactDamage(w, 16, e, { down: true }))
    assert.ok(impactDamage(w, 500, e, { down: true }) < p.hp / 3)
    assert.ok(impactDamage(w, 500, b, { down: true }) < p.hp / 2)
    p.inv = 0
    w.frames = 11
    assert.equal(w.hurt(10, e), true)
    assert.equal(w.fx.findLast((f) => f.incoming).text, '-10')
    const hp = p.hp
    assert.equal(p.claim, 7)
    w.time += 0.14
    w.frames += 8
    assert.equal(w.hurt(10, e), 'block')
    assert.equal(p.hp, hp)
    w.time += 0.08
    w.frames += 3
    assert.equal(w.hurt(5, e), true)
    const n = p.claim
    assert.equal(n, 3)
    w.recover()
    assert.equal(p.hp, hp - 5 + n)
    w.recover()
    assert.equal(p.hp, hp - 5 + n)
    w.time += 1
    w.frames += 60
    p.inv = 0
    w.hurt(8, e)
    w.time += 6.1
    const left = p.hp
    w.recover()
    assert.equal(p.hp, left)
    assert.equal(w.run.tally.rallies, 1)
  }
})

test('readable hit trail is invariant to draw frequency', () => {
  for (const rate of [30, 60, 144]) {
    const p = {}
    lagOf(p, 100, 100, 0)
    lagOf(p, 75, 100, 1)
    for (let j = 1; j < rate * 0.4; j++) lagOf(p, 75, 100, 1 + j / rate)
    assert.equal(lagOf(p, 75, 100, 1.4).toFixed(2), '94.24')
    assert.equal(lagOf(p, 75, 100, 1.9), 75)
    assert.equal(lagOf(p, 85, 100, 2), 85)
  }
})

test('counter at contact interrupts a parry, hits hard and reclaims amber', () => {
  // early: a swing well before the flash; set: begun on the flash from a standstill; mash: begun
  // on the flash, straight out of the swing before it
  for (const style of ['early', 'set', 'mash']) {
    const late = style === 'set'
    const w = at(4, 3),
      p = w.player
    p.dir = 1
    p.hp = 80
    p.claim = 12
    p.claimUntil = 6
    p.swingT = w.time - 0.06
    p.setFor = p.stillFor = style === 'mash' ? 0 : 1
    const e = foe(w, 'geomgwi', { st: 'tell', kind: 'parry', tell: 0.6, t: style === 'early' ? 0.2 : 0.52 })
    w.hit(e, { kind: 'bat', dmg: 9, dir: 1 })
    if (late) {
      assert.ok(e.hp < e.max)
      assert.equal(p.hp, 92)
      assert.equal(p.claim, 0)
      assert.equal(w.run.tally.counters, 1)
      assert.ok(w.fx.some((f) => f.crit))
    } else {
      assert.equal(e.hp, e.max)
      assert.equal(p.hp, 80)
      assert.ok(e.parried)
    }
  }
})

test('steel step protects an immediate follow-up, rewards a read and never shortens the bell', () => {
  for (const style of ['rolled', 'perfected', 'crossed'])
    for (const bell of [true, false]) {
      const w = street()
      const p = w.player
      p.inv = 10
      p.shield = bell ? 1 : 0
      w.b.has.add('iron_dodge')
      w.b.v.iron_dodge = 6
      p.perfected = style === 'perfected'
      p.crossed = style === 'crossed'
      onDodgeEnd(w)
      assert.equal(p.shield, 1)
      until(w, () => w.time >= 0.45)
      assert.equal(p.shield, 1)
      until(w, () => w.time >= 0.55)
      assert.equal(p.shield, bell || style !== 'rolled' ? 1 : 0)
      until(w, () => w.time >= 1.93)
      assert.equal(p.shield, bell || style !== 'rolled' ? 1 : 0)
      until(w, () => w.time >= 2.1)
      assert.equal(p.shield, bell ? 1 : 0)
      onDodgeEnd(w)
      assert.equal(p.shield, bell ? 1 : 0)
    }
})

test('a mounted 5.2 save keeps position, hp, queue and identity on the wider road, on foot', () => {
  const w = at(0, 5)
  const { x, y, hp } = w.player
  const old = foe(w, 'byeolgam')
  old.type = 'rider'
  old.frame = 'legion:0'
  w.target = old
  w.queue[0].type = 'rider'
  w.player.ride = { uses: 2, until: 19 }
  w.mounts = [{ x, y }]
  w.cam.y += 90 - STREET_Y
  delete w.belt.wide
  const saved = copy(w)
  assert.equal(saved.player.ride, undefined)
  assert.equal(saved.mounts, undefined)
  assert.equal(saved.target, saved.enemies.at(-1))
  assert.equal(saved.target.type, 'byeolgam')
  assert.equal(saved.target.frame, 'vanguard:0')
  assert.equal(saved.queue[0].type, 'byeolgam')
  assert.equal(saved.player.x, x)
  assert.equal(saved.player.y, y)
  assert.equal(saved.player.hp, hp)
  assert.equal(saved.cam.y, saved.room.y0)
  assert.equal(saved.right - saved.left, VW - 2 * LEFT)
  assert.deepEqual(saved.floor, w.floor)
  assert.deepEqual(copy(saved).cam, saved.cam)
})

test('the 400×225 camera leaves four lanes and a clear look past the opening trio', () => {
  const w = street()
  until(w, () => w.phase === 'fight')
  assert.equal(VW, 400)
  assert.equal(w.floor[1] - w.floor[0], 85)
  assert.ok(w.right - Math.max(...w.enemies.map((e) => e.x)) > 65)
})

function deviceFrames(w, n = 1) {
  for (let i = 0; i < n; i++) {
    w.time += DT
    stepDevice(w, DT)
  }
}
function batFixture(w, a = { kind: 'bat' }) {
  const p = w.player
  p.hitSet = new Set()
  p.dir = 1
  batDevice(w, p, p.x - 6, p.x + 43, { ...a, depth: 11 })
}

test('cart telegraph, bat return, prize and crowd launch', () => {
  const w = at(0, 8, true)
  const d = w.device,
    p = w.player
  deviceFrames(w, 111)
  assert.equal(d.kind, 'cart')
  assert.ok(d.active && d.go > d.t)
  const y = d.y,
    life = p.hp
  p.x = w.right - 78
  deviceFrames(w, 72)
  assert.ok(d.x > p.x && d.x < p.x + 55)
  const mob = foe(w, 'saseul', { x: w.right - 7, y })
  batFixture(w)
  assert.ok(d.returned && d.vx > 0)
  assert.equal(w.pickups[0].kind, 'rice')
  assert.equal(w.pickups[0].meal, 10)
  deviceFrames(w, 32)
  assert.equal(p.hp, life)
  assert.ok(mob.hp < mob.max)
  assert.ok(!d.active)
})

test('wall bumper returns a real pinball without spawning recursive balls', () => {
  const w = at(1, 2, true)
  const d = w.device
  deviceFrames(w, 120)
  const e = foe(w, 'saseul', { vx: 200, x: w.right })
  const mob = foe(w, 'guard', { x: w.right - 72 })
  bumper(w, e, true)
  const a = d.ball
  assert.ok(a.vx < 0)
  deviceFrames(w, 18)
  assert.ok(mob.hp < mob.max)
  bumper(w, e, true)
  assert.equal(d.ball, a)
  deviceFrames(w, 165)
  assert.equal(d.ball, null)
  assert.equal(w.run.tally.pinballs, 1)
})

test('marked train vent launches grunts and spares a jump or step out', () => {
  for (const avoid of ['jump', 'step', 'stay']) {
    const w = at(2, 9, true)
    const p = w.player,
      d = w.device
    p.inv = 0
    const e = foe(w, 'talgwi', { x: p.x, y: p.y })
    deviceFrames(w, 120)
    assert.ok(d.active && !d.fired)
    if (avoid === 'jump') p.z = 21
    if (avoid === 'step') p.y += 19
    deviceFrames(w, 67)
    assert.equal(p.hp < w.b.maxHp, avoid === 'stay')
    assert.ok(e.vz > 120)
    assert.equal(e.st, 'air')
  }
})

test('the moving lotus pays three pulses, including on a resumed frame', () => {
  const w = at(3, 4, true)
  w.player.hp = 20
  deviceFrames(w, 170)
  const v = copy(w)
  for (const world of [v, w]) {
    const d = world.device,
      p = world.player
    assert.ok(d.open)
    p.x = d.x
    p.y = d.y
    for (let j = 0; j < 99; j++) {
      p.x = d.x
      deviceFrames(world)
    }
    assert.ok(!d.active)
    assert.equal(p.hp, 29)
    assert.equal(world.run.tally.blooms, 1)
  }
})

test('wrecking ball can be returned out of a low pass and the next pass is dangerous again', () => {
  const w = at(4, 7, true)
  const d = w.device,
    p = w.player
  p.inv = 0
  deviceFrames(w, 118)
  while (d.z > 17 || d.t < 2.1) deviceFrames(w)
  p.x = d.x - 13
  p.y = d.y
  batFixture(w)
  assert.ok(d.speed > 0 && d.safe > d.t)
  const hp = p.hp
  deviceFrames(w, 25)
  assert.equal(p.hp, hp)
  let peak = 0
  for (let i = 0; i < 250; i++) {
    p.x = d.x
    peak = Math.max(d.z, peak)
    deviceFrames(w)
  }
  assert.ok(peak > 24)
  assert.ok(p.hp < hp)
})

test('scrolling beyond a guardian stone retires the target and ends its blessing', () => {
  const w = at(5, 4, true)
  const d = w.device
  const e = foe(w, 'talgwi', { x: d.x + 10, y: d.y, cd: 5 })
  deviceFrames(w, 100)
  assert.ok(e.blessed > w.time)
  for (let i = 0; i < 90 && w.device; i++) w.step({ ...blankFrame(), y: -1 })
  assert.equal(w.device, null)
  assert.ok(!e.blessed)
})

test('fortress idol wards real enemies, then breaks into a blast and a drink', () => {
  const w = at(5, 4, true)
  const d = w.device,
    p = w.player
  const e = foe(w, 'talgwi', { x: d.x + 20, y: d.y })
  deviceFrames(w, 100)
  assert.ok(e.blessed > w.time)
  p.x = d.x - 23
  p.y = d.y
  batFixture(w)
  assert.equal(d.hp, 2)
  batFixture(w, { kind: 'charge' })
  assert.ok(d.hp <= 0)
  assert.equal(e.blessed, 0)
  assert.ok(e.hp < e.max)
  assert.ok(w.pickups.some((k) => k.kind === 'soda'))
})

test('uninterrupted and reloaded streets keep identical references, clocks and futures', () => {
  const w = at(1, 2)
  const bot = new Bot('average', 294)
  const e = foe(w, 'gungsu', { x: w.right - 22 })
  w.target = e
  w.targetT = 0
  w.player.hitSet = new Set([e])
  w.shots.push({
    from: e,
    owner: 'e',
    x: e.x,
    y: e.y,
    z: 20,
    vx: -140,
    vy: 0,
    vz: 0,
    r: 3,
    dmg: 7,
    life: 2,
    reflect: true,
  })
  const v = copy(w)
  assert.equal(v.target, v.enemies[0])
  assert.ok(v.player.hitSet.has(v.target))
  assert.equal(v.shots[0].from, v.target)
  for (let j = 0; j < 1400; j++) {
    const f = bot.frame(w)
    w.step(f)
    v.step({ ...f })
    w.sounds.length = v.sounds.length = 0
  }
  const inspect = (world) => [
    world.time,
    world.frames,
    world.player.hp,
    world.player.x,
    world.player.sp,
    world.stage,
    world.cam.x,
    world.wave,
    world.rng.s,
    world.fxr.s,
    world.run.score,
    world.run.kills,
    world.enemies.map((e) => [e.type, e.hp, e.st, e.t, e.x, e.y, e.z]),
  ]
  assert.deepEqual(inspect(w), inspect(v))
})

test('Danbi braces through a jab and guards only on the flash and the active sweet swing', () => {
  for (const [st, level, t, sweet, heavy, amount] of [
    ['charge', 1, 0, false, false, 5],
    ['charge', 1, 0, false, true, 11],
    ['charge', 2, 0.08, false, true, 0],
    ['charge', 2, 0.24, false, false, 5],
    ['atk', 2, 0.04, true, false, 0],
    ['atk', 2, 0.04, false, false, 5],
    ['atk', 2, 0.25, true, false, 5],
    ['idle', 2, 0.04, true, false, 10],
  ]) {
    const w = at(0, 2),
      p = w.player
    Object.assign(p, {
      st,
      t,
      inv: 0,
      sweetT: t,
      sweet,
      chargeLvl: level,
      atk: { kind: 'charge', start: 2, active: 6 },
    })
    const hp = p.hp
    const h = w.hurt(10, null, { down: heavy })
    assert.equal(hp - p.hp, amount)
    assert.equal(h === true, amount > 0)
    assert.equal(w.run.tally.tigerGuard || 0, amount > 0 ? 0 : 1)
  }
})

test('the knife crosses the marked lane twice unless batted back on the outward leg', () => {
  for (const bat of [false, true]) {
    const w = at(0, 1),
      p = w.player
    p.x = w.left + 89
    const e = foe(w, 'mackerel', { kind: 'knife', x: p.x + 119, st: 'act', cd: 0 })
    p.inv = 0
    p.y += 21
    crewStart(w, e)
    const s = w.shots[0]
    assert.equal(s.kind, 'knife')
    for (let i = 0; i < 23; i++) updateShots(w, DT, DT)
    assert.ok(s.vx < 0)
    p.y = e.y
    if (bat) {
      p.dir = 1
      reflect(w, s, p, true)
      assert.equal(s.owner, 'p')
      assert.ok(s.vx > 0)
    } else p.inv = 0.5
    for (let i = 0; i < 23; i++) updateShots(w, DT, DT)
    p.inv = 0
    assert.equal(!!s.curved, !bat)
    for (let i = 0; i < 30; i++) updateShots(w, DT, DT)
    assert.equal(p.hp < w.b.maxHp, !bat)
    assert.equal(e.hp < e.max, bat)
  }
})

test('hot pot has one hazard, interrupting the pour tips it back onto the pursuing pack', () => {
  for (const turn of [false, true]) {
    const w = at(0, 1),
      p = w.player
    const e = foe(w, 'chef', { kind: 'broth', tell: 0.9, st: 'tell', aim: { x: p.x, y: p.y, r: 48 } })
    const f = foe(w, 'talgwi', { x: e.x + 34 })
    if (turn) w.hit(e, { kind: 'bat', dmg: 14, dir: 1, stun: 0.17 })
    else {
      e.st = 'act'
      crewStart(w, e)
    }
    const h = w.hazards.find((h) => h.kind === 'soup')
    assert.equal(h.friendly, turn)
    p.x = h.x
    p.inv = 0
    updateHazards(w, DT)
    assert.equal(f.hp < f.max, turn)
    assert.equal(p.hp < w.b.maxHp, !turn)
    const hp = f.hp
    updateHazards(w, DT)
    assert.equal(f.hp, hp)
  }
})

test('a spinning hat reverses and exposes its recovery, a jump clears both sweeps', () => {
  for (const jump of [true, false]) {
    const w = at(0, 1),
      p = w.player
    const e = foe(w, 'satgat', {
      kind: 'spin',
      aim: { x: p.x + 60, dir: -1, len: 124, depth: 11, y: p.y },
      st: 'act',
    })
    p.z = jump ? 27 : 0
    p.inv = 0
    crewStart(w, e)
    assert.ok(e.vx < 0)
    for (let t = 0; t < 33; t++) updateEnemy(w, e, DT)
    assert.ok(e.vx > 0)
    for (let t = 0; t < 26; t++) updateEnemy(w, e, DT)
    assert.equal(e.st, 'rec')
    assert.ok(e.rec > 1)
    assert.equal(p.hp < w.b.maxHp, !jump)
  }
})

function pitchFromCatcher(sweet = false, dead = false) {
  const w = at(0, 8),
    p = w.player
  p.inv = 0
  p.x = w.left + 50
  p.dir = 1
  const f = foe(w, 'talgwi', { x: p.x + 117, z: 26, vz: 50, vx: 285, st: 'air', dead })
  f.fly = { owner: 'p', by: 'charge', power: 30, hits: new Set([f]), sweet }
  const c = foe(w, 'catcher', { cd: 0, inv: 0, x: p.x + 132 })
  updateEnemy(w, f, DT)
  return { w, c, f, p }
}

test('a perfect drive pierces a mitt, hitting the catcher releases a held body', () => {
  const perfect = pitchFromCatcher(true)
  assert.ok(perfect.c.hp < perfect.c.max)
  assert.ok(!perfect.f.fly?.catcher)
  const { w, c, f } = pitchFromCatcher()
  assert.equal(f.fly.catcher, c)
  w.hit(c, { kind: 'bat', dmg: 11, dir: 1, stun: 0.2 })
  updateEnemy(w, f, DT)
  assert.ok(!f.fly)
  assert.ok(f.vz < 0)
})

test('live and KO throws are preserved on resume, the bat can return both', () => {
  for (const dead of [false, true]) {
    const { w, c, f } = pitchFromCatcher(false, dead)
    assert.equal(c.kind, 'return')
    assert.equal(f.fly.catcher, c)
    const other = copy(w)
    for (const world of [w, other]) {
      const p = world.player,
        [body, receiver] = world.enemies
      assert.equal(body.fly.catcher, receiver)
      assert.equal(receiver.aim, body.fly.aim)
      for (let t = 0; t < 60 && !body.fly.pitching; t++) {
        updateEnemy(world, receiver, DT)
        updateEnemy(world, body, DT)
      }
      assert.equal(body.fly.pitching, receiver)
      assert.ok(body.vx < 0)
      for (let t = 0; t < 8; t++) updateEnemy(world, body, DT)
      if (world === other) {
        for (let t = 0; t < 14; t++) updateEnemy(world, body, DT)
        assert.ok(p.hp < world.b.maxHp)
      } else {
        world.hitstop = 0
        const a = blankFrame()
        a.a = a.pa = true
        for (let t = 0; t < 7; t++) {
          world.step(a)
          a.pa = false
        }
        assert.ok(body.fly?.sweet)
        assert.ok(body.vx > 0)
        assert.equal(world.run.tally.returnBats, 1)
        assert.equal(p.hp, world.b.maxHp)
      }
    }
  }
})

test('only the third unranked street continue brings three substitutes and keeps the same damage curve', () => {
  for (const mode of [
    { arcade: true },
    { arcade: true, daily: true },
    { arcade: true, gate: 1 },
    { arcade: true, gate: 10 },
    { arcade: false },
  ]) {
    const run = new Run({ seed: 120, ...mode })
    const extra = mode.arcade && !mode.daily && !mode.gate
    const initial = run.lives
    for (let i = 1; i <= 6; i++) {
      const relief = run.relief(i)
      const cheer = run.cheerAt(i)
      run.continueRun()
      assert.equal(relief, extra && i >= 3 ? 3 : 0)
      assert.equal(run.lives, initial + relief)
      assert.equal(run.cheer, cheer)
      assert.equal(cheer, mode.gate || mode.daily ? 0 : Math.min(4, i - 1) * (mode.arcade ? 10 : 9))
      assert.equal(run.score, i)
      const resumed = Run.fromJSON(JSON.parse(JSON.stringify(run)))
      assert.equal(resumed.lives, run.lives)
      assert.equal(resumed.baseLives(), initial + relief)
    }
  }
})
