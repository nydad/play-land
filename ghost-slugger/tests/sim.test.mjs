// Headless rules tests: run state, map, rooms, rewards, combat and bosses.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, makeMap, GATES } from '../src/sim/run.js'
import { World } from '../src/sim/world.js'
import { Bot } from '../src/sim/bot.js'
import { STAGES } from '../src/data/stages.js'
import { ENEMIES } from '../src/data/enemies.js'
import { CHARMS, charmById } from '../src/data/charms.js'
import { EVENTS } from '../src/data/events.js'
import { RELICS } from '../src/data/relics.js'
import { blankFrame } from '../src/core/input.js'
import { playRun, playRoom } from './lib/sim.mjs'

const idle = blankFrame()
const stepN = (w, n, inp = () => idle) => {
  for (let i = 0; i < n; i++) {
    w.step(inp(w))
    w.sounds.length = 0
  }
}
const bossRoom = (run, stage) => {
  run.stage = stage
  run.newStage()
  const node = run.map.nodes.find((n) => n.kind === 'boss')
  return run.makeRoom(node)
}

test('six stages, each with a boss that exists', () => {
  assert.equal(STAGES.length, 6)
  for (const s of STAGES) {
    assert.ok(ENEMIES[s.boss]?.boss, s.boss)
    for (const t of Object.keys(s.pool)) assert.ok(ENEMIES[t] && !ENEMIES[t].boss, t)
  }
})

test('route maps: every node reachable, every path ends at the boss', () => {
  for (let seed = 1; seed < 40; seed++) {
    const run = new Run({ seed })
    for (let st = 0; st < 6; st++) {
      const m = makeMap(run, st)
      const boss = m.nodes.find((n) => n.kind === 'boss')
      assert.ok(boss)
      const reach = new Set(m.nodes.filter((n) => n.col === 0).map((n) => n.id))
      for (const n of m.nodes) if (reach.has(n.id)) n.next.forEach((i) => reach.add(i))
      assert.equal(reach.size, m.nodes.length, `seed ${seed} stage ${st}: unreachable node`)
      for (const n of m.nodes) if (n.kind !== 'boss') assert.ok(n.next.length > 0)
      for (const n of m.nodes) if (n.kind === 'fight') assert.ok(n.school)
      // the last column before the boss is always rest + shop
      const lastCol = m.nodes
        .filter((n) => n.col === m.cols - 1)
        .map((n) => n.kind)
        .sort()
      assert.deepEqual(lastCol, ['rest', 'shop'])
    }
  }
})

test('rooms: waves come from the stage pool, elites carry affixes', () => {
  const run = new Run({ seed: 5, gate: 6 })
  for (let st = 0; st < 6; st++) {
    run.stage = st
    run.newStage()
    for (const n of run.map.nodes) {
      if (!['fight', 'elite'].includes(n.kind)) continue
      const room = run.makeRoom(n)
      assert.ok(room.waves.length >= 2)
      const types = room.waves.flatMap((w) => w.list.map((s) => s.type))
      for (const t of types) assert.ok(STAGES[st].pool[t], `${t} not in stage ${st}`)
      if (n.kind === 'elite') assert.ok(room.waves.at(-1).list.some((s) => s.elite && s.affix.length))
    }
  }
})

test('charms: offers are three cards; a slot holds one charm; duos follow schools', () => {
  const run = new Run({ seed: 9 })
  const cards = run.offers('fire')
  assert.equal(cards.length, 3)
  for (const c of cards) if (c.type === 'charm') assert.equal(charmById[c.id].school, 'fire')
  run.take({ type: 'charm', id: 'fire_bat', r: 0 })
  run.take({ type: 'charm', id: 'thunder_swing', r: 1 })
  run.take({ type: 'duo', id: 'plasma' })
  assert.ok(run.build.has.has('plasma'))
  // swapping the only fire charm for a soul one drops the fire+thunder duo
  run.take({ type: 'charm', id: 'soul_bat', r: 0 })
  assert.equal(run.charms.filter((c) => charmById[c.id].slot === 'bat').length, 1)
  assert.ok(!run.duos.includes('plasma'))
  // owned charms come back as level-ups
  run.take({ type: 'up', id: 'soul_bat' })
  assert.equal(run.owned('soul_bat').lv, 2)
})

test('every charm and relic folds into the build without errors', () => {
  const run = new Run({ seed: 2 })
  for (const c of CHARMS) run.take({ type: 'charm', id: c.id, r: 2 })
  for (const r of RELICS) run.addRelic(r.id)
  assert.ok(run.build.maxHp >= 30)
  assert.equal(run.charms.length, 4)
})

test('arcade: extends at score thresholds, continue resets score', () => {
  const run = new Run({ seed: 1 })
  const lives = run.lives
  run.addScore(59999)
  assert.equal(run.lives, lives)
  run.addScore(2)
  assert.equal(run.lives, lives + 1)
  run.addScore(200000)
  assert.equal(run.lives, lives + 2)
  run.continueRun()
  assert.equal(run.continues, 1)
  assert.equal(run.score, 1)
  assert.equal(run.lives, 2)
})

test('gates: ten levels, each makes the night harder', () => {
  assert.equal(GATES.length - 1, 10)
  const easy = new Run({ seed: 1, gate: 0 })
  const hard = new Run({ seed: 1, gate: 10 })
  assert.ok(hard.lives < easy.lives)
  assert.ok(hard.hurtMul > easy.hurtMul)
  assert.ok(hard.price(100) > easy.price(100))
})

test('events: every option resolves on a fresh run', () => {
  for (const ev of EVENTS) {
    for (let i = 0; i < ev.options.length; i++) {
      const run = new Run({ seed: 3 + i })
      run.coins = 500
      run.take({ type: 'charm', id: 'fire_bat', r: 0 })
      const o = ev.options[i]
      if (o.cond && !o.cond(run)) continue
      const line = o.run(run)
      assert.equal(typeof line, 'string', ev.id)
      assert.ok(run.hp >= 1)
    }
  }
})

test('an idle player gets beaten up: enemies attack', () => {
  const run = new Run({ seed: 4 })
  const room = run.makeRoom(run.map.nodes[0])
  const w = new World(run, room)
  stepN(w, 60 * 25)
  assert.ok(w.player.hp < run.build.maxHp, 'took damage')
})

test('all six bosses fight, hurt an idle player and can be beaten', () => {
  for (let st = 0; st < 6; st++) {
    const run = new Run({ seed: 11 + st })
    // a decent build for the late bosses
    for (const id of ['iron_bat', 'thunder_swing', 'wind_dodge', 'iron_special'].slice(
      0,
      Math.ceil(st / 1.5)
    ))
      run.take({ type: 'charm', id, r: 1 })
    const room = bossRoom(run, st)
    const idleW = new World(run, room)
    stepN(idleW, 60 * 20)
    assert.ok(idleW.boss, 'boss spawned ' + st)
    assert.ok(idleW.player.hp < idleW.b.maxHp || idleW.player.st === 'dead', 'boss hurt the player ' + st)
    const r = playRoom(run, bossRoom(run, st), new Bot('expert', st + 1), { maxSeconds: 400 })
    assert.ok(r.cleared, 'boss beaten ' + STAGES[st].boss)
  }
})

test('JUST DODGE through a boss rush leaves it open', () => {
  const run = new Run({ seed: 21 })
  const w = new World(run, bossRoom(run, 0))
  stepN(w, 60 * 3)
  const boss = w.boss
  boss.mv = { id: 'charge', step: 1, t: 0, rush: true }
  boss.st = 'mv'
  w.player.st = 'dodge'
  w.player.t = 0
  w.player.inv = 0.1
  w.player.perfected = false
  w.player.perfectWin = 0.14
  w.hurt(10, boss, {})
  assert.ok(boss.forceStagger)
  stepN(w, 2)
  assert.equal(boss.st, 'stagger')
})

test('same seed, same bot, same night', () => {
  const a = playRun({ seed: 77, skill: 'average' })
  const b = playRun({ seed: 77, skill: 'average' })
  assert.equal(a.run.score, b.run.score)
  assert.equal(a.totalDeaths, b.totalDeaths)
})

test('the whole night can be played to dawn', () => {
  const r = playRun({ seed: 3, skill: 'expert' })
  assert.ok(!r.stuck)
  assert.equal(r.run.bossTimes.length, 6)
})

test('a run survives a closed tab: suspend and resume give the same run', () => {
  const run = new Run({ char: 'taejin', gate: 3, seed: 77 })
  run.stage = 2
  run.newStage()
  run.take(run.offers('fire')[0])
  run.addRelic(run.relicOffers(1)[0].id)
  run.enter(run.choices()[0])
  run.cleared.add(3)
  run.hp = 41
  run.score = 54321
  run.continueRun()
  run.score = 777
  const json = JSON.parse(JSON.stringify({ at: { s: 'map' }, run }))
  const back = Run.fromJSON(json.run, {})
  assert.equal(back.hp, run.hp)
  assert.equal(back.best, 54321)
  assert.deepEqual(back.charms, run.charms)
  assert.deepEqual(back.relics, run.relics)
  assert.deepEqual(back.map, run.map)
  assert.equal(back.pos, run.pos)
  assert.ok(back.cleared.has(3))
  assert.equal(back.build.maxHp, run.build.maxHp)
  assert.equal(back.rng.next(), run.rng.next(), 'same dice after resume')
  assert.deepEqual(
    back.offers('wind').map((c) => c.id),
    run.offers('wind').map((c) => c.id)
  )
})
