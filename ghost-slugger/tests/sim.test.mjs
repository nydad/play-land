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
import { FEATS, profile, setProfile, lockedIds } from '../src/data/feats.js'
import { comboBank, rankRoom } from '../src/sim/arcade.js'
import { RELICS } from '../src/data/relics.js'
import { blankFrame } from '../src/core/input.js'
import { playRun, playRoom } from './lib/sim.mjs'
import { ATTACKS } from '../src/sim/player.js'
import { derbyTally, DERBY_PTS } from '../src/sim/bonus.js'
import { computeBuild } from '../src/sim/build.js'
import { featById } from '../src/data/feats.js'
import { PALETTES, paletteOf, owned, colorCost, COLOR_COST } from '../src/data/palettes.js'
import { relicPixels, hasRelicArt } from '../src/view/relicart.js'
import { UPGRADES, upgradeById, canBuy, gateFor } from '../src/data/upgrades.js'
import { scoutNext, SCOUT } from '../src/data/feats.js'
import { bankOver } from '../src/sim/arcade.js'
import { procScale, onHit, onDodgeEnd } from '../src/sim/procs.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { LASTCAR } from '../src/sim/mods.js'
import { VW } from '../src/core/util.js'
import { RULES, rulesFor } from '../src/sim/boss.js'
import { relicById } from '../src/data/relics.js'
import { WEAK_MUL, flyHit } from '../src/sim/procs.js'
import { dye, dyeArea } from '../src/data/palettes.js'
import { bigBounds } from '../src/sim/enemy.js'
import { bossFeats } from '../src/sim/arcade.js'
import { CAGE_PTS } from '../src/sim/bonus.js'
import { bodyW } from '../src/core/util.js'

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
      // the one exception: the stage's own MID BOSS, in a FIGHT room
      for (const t of types)
        assert.ok(
          STAGES[st].pool[t] || (t === STAGES[st].mid && n.kind === 'fight'),
          `${t} not in stage ${st}`
        )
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
  run.addScore(99999)
  assert.equal(run.lives, lives)
  run.addScore(2)
  assert.equal(run.lives, lives + 1)
  run.addScore(500000)
  assert.equal(run.lives, lives + 2)
  run.addScore(999998)
  assert.equal(run.lives, lives + 2)
  run.addScore(2)
  assert.equal(run.lives, lives + 3)
  run.continueRun()
  assert.equal(run.continues, 1)
  assert.equal(run.score, 1)
  assert.equal(run.lives, 1)
})

test('arcade: the GATE bonus raises SCORE but not EXTENDs; DOJO EXTRA LIFE is the first credit only', () => {
  const run = new Run({ seed: 1, gate: 5, meta: { life: 1 } })
  assert.equal(run.lives, 2)
  run.addScore(90000) // 135,000 on the table at GATE 5
  assert.equal(run.score, 135000)
  assert.equal(run.lives, 2)
  run.continueRun()
  assert.equal(run.lives, 1)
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
      // the played games settle every outcome the screen can produce
      if (o.play)
        for (const out of o.play === 'claw' ? [-1, 0, 1, 2] : [true, false])
          assert.equal(typeof o.settle(run, out), 'string', ev.id + ' settle')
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
  assert.equal(r.stuck, 0)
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

test('a save from before feats loads: empty checklist, first-night pools', async () => {
  const mem = {}
  globalThis.localStorage = {
    getItem: (k) => mem[k] ?? null,
    setItem: (k, v) => (mem[k] = String(v)),
    removeItem: (k) => delete mem[k],
  }
  // the shape an older build wrote: no feats, no titles on the table
  const old = {
    hi: [{ name: 'OLD', score: 99999, stage: 3, char: 'danbi', cc: false }],
    soul: 420,
    runs: 7,
    dojo: { hp: 1 },
    unlocked: { taejin: true },
    best: { stage: 3, combo: 41 },
    totals: { kills: 900 },
    settings: { music: 3 },
  }
  mem['ghost-slugger.v3'] = JSON.stringify(old)
  const { load, addHi, syncFeats } = await import('../src/save.js')
  const s = load()
  assert.deepEqual(s.feats, {})
  assert.equal(s.soul, 420)
  assert.equal(s.hi[0].name, 'OLD')
  assert.equal(profile.feats, s.feats, 'the profile is registered for the sim')
  const locked = lockedIds()
  assert.equal(locked.length, FEATS.filter((f) => f.unlock).length)
  // a first night deals from the smaller pool
  const run = new Run({ seed: 5 })
  for (const id of locked) assert.ok(run.isLocked(id), id)
  for (let i = 0; i < 30; i++)
    for (const c of run.offers(null)) assert.ok(!run.isLocked(c.id), 'offered a locked ' + c.id)
  for (const r of run.relicOffers(6)) assert.ok(!run.isLocked(r.id))
  // a feat earned in the run opens its unlock at once and lands in the profile
  assert.ok(run.feat('bigfly'))
  assert.ok(!run.isLocked('fire_swing'))
  assert.ok(syncFeats(s, run))
  assert.ok(s.feats.bigfly)
  assert.ok(!lockedIds().includes('fire_swing'))
  addHi(s, { name: 'NEW', score: 123456, stage: 2, char: 'danbi' })
  assert.equal(s.hi.find((h) => h.name === 'NEW').title, undefined, 'no title feat yet')
  s.feats.toad = 1
  addHi(s, { name: 'TOD', score: 223456, stage: 2, char: 'danbi' })
  assert.equal(s.hi.find((h) => h.name === 'TOD').title, 'LUCKY')
  setProfile(null)
  delete globalThis.localStorage
})

test('a run suspended by an older build resumes with the new fields filled in', () => {
  const run = new Run({ seed: 21 })
  run.stage = 1
  run.newStage()
  const json = JSON.parse(JSON.stringify(run))
  for (const k of [
    'bonusN',
    'bonusPlayed',
    'bonusFirst',
    'bonusStage',
    'locked',
    'known',
    'gotFeats',
    'tally',
    'cards',
    'ranks',
  ])
    delete json[k]
  json.bonusPlanned = true
  const back = Run.fromJSON(json, {})
  assert.deepEqual(back.cards, [0, 0, 0, 0, 0])
  assert.deepEqual(back.ranks, [])
  assert.deepEqual(back.gotFeats, [])
  assert.equal(back.bonusN, 1)
  assert.equal(back.bonusPlayed, 0)
  assert.ok(Array.isArray(back.locked))
  back.count('toads')
  back.feat('toad')
  assert.ok(back.offers('fire').length === 3)
})

test('every night has a BONUS on every route, and both kinds take turns', () => {
  const kinds = { derby: 0, cage: 0 }
  for (let seed = 1; seed < 60; seed++) {
    const run = new Run({ seed })
    // walk a random route each stage; the BONUS has to be on it by STAGE 4
    for (let st = 0; st < 6; st++) {
      run.stage = st
      run.newStage()
      run.pos = null
      while (true) {
        const ch = run.choices()
        if (!ch.length || ch[0].kind === 'boss') break
        const pick = ch[(seed * 7 + st) % ch.length]
        run.enter(pick)
        if (pick.kind === 'bonus') kinds[pick.bonus]++
      }
      if (st === 3) assert.ok(run.bonusPlayed >= 1, 'no BONUS by STAGE 4, seed ' + seed)
    }
    assert.ok(run.bonusN <= 3)
  }
  assert.ok(kinds.derby > 5 && kinds.cage > 5, JSON.stringify(kinds))
})

test("BONUS rooms: the derby pitches only this stage's ghosts, the cage has a machine and targets", () => {
  for (let st = 0; st < 6; st++) {
    const run = new Run({ seed: 9 })
    run.stage = st
    run.newStage()
    const derby = run.makeRoom({ kind: 'bonus', bonus: 'derby', col: 2, id: 90 })
    const own = new Set(STAGES[st].fodder.concat(STAGES[st].pool.twin ? ['twin'] : []))
    for (const s of derby.waves[0].list) assert.ok(own.has(s.type), st + ' ' + s.type)
    assert.ok(derby.waves[0].list[0].delay >= 0.8, 'nobody on top of you at the bell')
    const cage = run.makeRoom({ kind: 'bonus', bonus: 'cage', col: 2, id: 91 })
    const w = new World(run, cage)
    assert.ok(w.cage && w.cage.targets.length === 3)
    const bot = new Bot('expert', 2)
    stepN(w, 60 * 30, (w) => bot.frame(w))
    assert.equal(w.phase, 'clear', 'the cage times out')
    assert.ok(w.cage.hits >= 1, 'the bot can hit a sign, stage ' + st)
  }
})

test('room modifiers: on some FIGHT nodes from STAGE 2, never twice in a stage, and playable', () => {
  const seen = {}
  for (let seed = 1; seed < 40; seed++) {
    const run = new Run({ seed })
    for (let st = 0; st < 6; st++) {
      const map = makeMap(run, st)
      const mods = map.nodes.filter((n) => n.mod)
      if (st === 0) assert.equal(mods.length, 0)
      assert.equal(new Set(mods.map((n) => n.mod)).size, mods.length)
      for (const n of mods) {
        assert.equal(n.kind, 'fight')
        assert.ok(n.col > 0)
        if (n.mod === 'blackout') assert.ok(st >= 2)
        seen[n.mod] = (seen[n.mod] || 0) + 1
      }
      const plain = map.nodes.filter((n) => n.kind === 'fight' && !n.mod).length
      assert.ok(plain >= 1, 'not every room gets one')
    }
  }
  for (const m of ['horde', 'siege', 'blackout', 'timed']) assert.ok(seen[m] > 3, m)
  // each one plays to a clear
  for (const mod of ['horde', 'siege', 'blackout', 'timed']) {
    const run = new Run({ seed: 4 })
    run.stage = 2
    run.newStage()
    const node = { ...run.map.nodes.find((n) => n.kind === 'fight' && n.col > 0), mod }
    const r = playRoom(run, run.makeRoom(node), new Bot('expert', 3))
    assert.ok(r.cleared, mod + ' cleared')
  }
})

test('scoring: the combo bank grows and caps, rooms get a rank', () => {
  assert.equal(comboBank(4), 0)
  assert.equal(comboBank(10), 400)
  assert.equal(comboBank(70), 19600)
  // past the cap each hit adds 400 (for SCORE only, see the bank test below)
  assert.equal(comboBank(71), 20400)
  assert.equal(comboBank(500), 20000 + 430 * 400)
  const run = new Run({ seed: 2 })
  run.newStage()
  const room = run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight'))
  const w = new World(run, room)
  w.time = room.par * 0.5
  w.stats.noHit = true
  w.stats.perfect = 99
  assert.equal(rankRoom(w).rank, 'S')
  w.time = room.par * 3
  w.stats.noHit = false
  w.stats.perfect = 0
  w.stats.hurt = 999
  assert.equal(rankRoom(w).rank, 'C')
})

// ---------- bots, BONUS pay, feat thresholds, 2P colours, the later treasures ----------

// A super throw needs a full bar and a willing target. Cover several routes rather than
// expecting both heroes to meet every condition on the same individual night.
function census(skill, char = 'danbi') {
  const ids = new Map(Object.entries(ATTACKS).map(([k, v]) => [v, k]))
  const c = {}
  const add = (k) => (c[k] = (c[k] || 0) + 1)
  const orig = World.prototype.step
  World.prototype.step = function (inp) {
    const p = this.player
    const atk0 = p.atk,
      st0 = p.st,
      run0 = p.running,
      grab0 = p.grab,
      wisp0 = p.wisp
    orig.call(this, inp)
    // the round-3 verbs: WISP DASH, the super throws, the boss grab, an item tossed
    if (p.wisp && p.wisp !== wisp0) add('wisp')
    if (p.st !== st0 && (p.st === 'fungo' || (p.st === 'swing' && p.grab?.sup))) add('super')
    if (p.grab && p.grab !== grab0 && p.grab.boss) add('bossgrab')
    if (p.atk && p.atk !== atk0 && p.atk.toss) add('toss')
    if (p.atk && p.atk !== atk0) {
      add(ids.get(p.atk) || (p.atk.kind === 'throw' ? 'throw' : 'other'))
      if (p.sweet) add('sweet')
    }
    if (p.st !== st0 && ['airatk', 'airswing', 'grab'].includes(p.st)) add(p.st)
    if (p.running && !run0) add('run')
  }
  try {
    for (const seed of [1, 2, 3, 4, 5]) playRun({ skill, seed, char })
  } finally {
    World.prototype.step = orig
  }
  return c
}

test('bots play the whole moveset, and a better bot charges more and hits the SWEET SPOT more', () => {
  const nov = census('novice')
  const exp = census('expert')
  for (const k of ['c2', 'sweet', 'run', 'slide', 'airatk', 'grab'])
    assert.ok(exp[k] >= 2, 'expert ' + k + ' ' + exp[k])
  assert.ok(exp.c2 > nov.c2 * 1.5, `charges ${nov.c2} -> ${exp.c2}`)
  assert.ok((exp.sweet || 0) > (nov.sweet || 0) * 2, `sweet ${nov.sweet} -> ${exp.sweet}`)
  // Taejin's own moves: the knee off a run, the second swing in the air
  const tj = census('expert', 'taejin')
  assert.ok(tj.knee >= 2 && tj.airswing >= 2, JSON.stringify(tj))
  // and the verbs from round 3: TIGER SWING or FUNGO, a staggered boss held, items thrown, WISP DASH
  for (const c of [exp, tj]) assert.ok(c.super >= 1 && c.bossgrab >= 1 && c.toss >= 2, JSON.stringify(c))
  assert.ok(tj.wisp >= 10 && !exp.wisp, `wisp ${exp.wisp} / ${tj.wisp}`)
})

test('DERBY pays for HOME RUNS and SWEET ones; no chain there, so 80 HITS cannot come from it', () => {
  assert.equal(derbyTally({ stats: { homer: 4, sweetHomer: 1 } }).pts, 4 * DERBY_PTS.homer + DERBY_PTS.sweet)
  assert.equal(derbyTally({ stats: { homer: 0 } }).pts, 0)
  const run = new Run({ seed: 5 })
  run.stage = 1
  run.newStage()
  const w = new World(run, run.makeRoom({ kind: 'bonus', bonus: 'derby', col: 2, id: 90 }))
  for (let i = 0; i < 120; i++) w.addCombo()
  assert.equal(w.combo, 0)
  assert.ok(!run.gotFeats.includes('fifty'))
  // the same hits in a FIGHT room make the chain, and the feat lands on its n
  const f = new World(run, run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight')))
  for (let i = 0; i < featById.fifty.n; i++) f.addCombo()
  assert.ok(run.gotFeats.includes('fifty'))
})

test('night counters land their feat on the n in data/feats.js, not before', () => {
  setProfile({})
  const run = new Run({ seed: 6 })
  for (let i = 1; i < featById.wallball.n; i++) run.tick('splat', 'wallball')
  assert.ok(!run.gotFeats.includes('wallball'))
  run.tick('splat', 'wallball')
  assert.ok(run.gotFeats.includes('wallball'))
  for (const f of FEATS) if (f.n != null) assert.ok(f.n > 1, f.id)
})

// the pixels themselves: '2P dye: the jacket and its trim change...' below
test('2P colours: ids, ownership and prices; a colour changes no fight number', () => {
  for (const [char, P] of Object.entries(PALETTES)) {
    assert.ok(P.swaps.length >= 3 && P.swaps.length <= 4, char)
    for (const sw of P.swaps) assert.equal(paletteOf(char, sw.id).key, char + '.' + sw.id)
  }
  assert.equal(paletteOf('danbi', 'nope'), null)
  assert.equal(paletteOf('danbi', null), null)
  assert.deepEqual(owned({ 'danbi.blue': 1, 'taejin.red': 1 }, 'danbi'), [null, 'blue'])
  assert.equal(colorCost({}), COLOR_COST[0])
  assert.ok(colorCost({ 'danbi.blue': 1 }) > COLOR_COST[0])
  // a colour has no say in the fight
  const a = computeBuild(new Run({ seed: 1, char: 'danbi' }))
  const b = computeBuild(new Run({ seed: 1, char: 'danbi', color: 'black' }))
  assert.deepEqual(
    { ...a, has: [...a.has], mods: [...a.mods], schools: [...a.schools] },
    {
      ...b,
      has: [...b.has],
      mods: [...b.mods],
      schools: [...b.schools],
    }
  )
})

test('a save from before 2P colours loads with none bought and none worn', async () => {
  const mem = { 'ghost-slugger.v3': JSON.stringify({ soul: 900, runs: 30, feats: { watch: 1 } }) }
  globalThis.localStorage = {
    getItem: (k) => mem[k] ?? null,
    setItem: (k, v) => (mem[k] = String(v)),
    removeItem: (k) => delete mem[k],
  }
  const { load } = await import('../src/save.js?colors')
  const s = load()
  assert.deepEqual(s.colors, {})
  assert.deepEqual(s.color, {})
  assert.equal(s.soul, 900)
  setProfile({})
})

test('the later treasures: each moves its stats, and each has a drawn icon at both sizes', () => {
  const base = computeBuild(new Run({ seed: 1 }))
  const with_ = (id) => {
    const r = new Run({ seed: 1 })
    r.relics = [id]
    return computeBuild(r)
  }
  const want = {
    mitt: ['sweetWin', 'chargeSpeed'],
    gloves: ['throwMul', 'flyMul'],
    spikes: ['poundMul', 'speed'],
    horn: ['comboTime'],
    tape: ['itemUses', 'itemMul'],
    honey: ['healMul'],
    fan: ['dodges', 'dodgeRefill'],
    lid: ['dmgTaken', 'reflectMul'],
  }
  for (const [id, keys] of Object.entries(want)) {
    const b = with_(id)
    for (const k of keys) assert.notEqual(b[k], base[k], id + ' ' + k)
  }
  for (const r of RELICS) {
    if (typeof r.icon === 'number' || r.icon === 'coin') continue
    assert.ok(hasRelicArt(r.icon), r.id)
    for (const size of [26, 14]) {
      const px = relicPixels(r.icon, size)
      const n = size + 2
      assert.equal(px.length, n * n)
      const solid = px.filter(Boolean).length
      assert.ok(solid > n * n * 0.3, `${r.id} ${size}: ${solid} pixels`)
      // the border row stays clear or ink: nothing spills past the cell
      for (let i = 0; i < n; i++)
        for (const p of [i, (n - 1) * n + i]) assert.ok(!px[p] || px[p] === '#05040e')
    }
  }
  assert.ok(RELICS.length >= 22)
})

test('DOJO: levels wait for the GATEs, levels bought before stay, SCOUT opens one locked entry', () => {
  const vit = upgradeById.vit
  const save = { dojo: {}, gateMax: 0 }
  // every LV 1 is there at GATE 0 but EXTRA LIFE
  for (const u of UPGRADES) assert.equal(gateFor(u, 0) === 0, u.id !== 'life', u.id)
  assert.equal(canBuy(save, vit), true)
  save.dojo.vit = 1
  assert.equal(canBuy(save, vit), 1)
  save.gateMax = 1
  assert.equal(canBuy(save, vit), true)
  save.dojo.vit = 2
  assert.equal(canBuy(save, vit), 3)
  save.gateMax = 3
  assert.equal(canBuy(save, vit), true)
  assert.equal(canBuy({ dojo: {}, gateMax: 1 }, upgradeById.life), 2)
  assert.equal(canBuy({ dojo: {}, gateMax: 2 }, upgradeById.life), true)
  // a save from before the gates: LV 3 at GATE 0 stays bought and still works in a run
  const old = { dojo: { vit: 3, power: 3 }, gateMax: 0 }
  assert.equal(canBuy(old, vit), 'max')
  assert.equal(canBuy(old, upgradeById.spirit), true)
  assert.equal(new Run({ seed: 1, meta: old.dojo }).build.maxHp, new Run({ seed: 1 }).build.maxHp + 18)
  // SCOUT: the first style feat's unlock still locked, in order, and out of the pools once scouted
  assert.deepEqual(scoutNext({}, []), featById[SCOUT[0]].unlock)
  assert.deepEqual(scoutNext({ [SCOUT[0]]: 1 }, []), featById[SCOUT[1]].unlock)
  const id = featById[SCOUT[0]].unlock[1]
  assert.ok(lockedIds({}, []).includes(id))
  assert.ok(!lockedIds({}, [id]).includes(id))
  assert.equal(scoutNext(Object.fromEntries(SCOUT.map((f) => [f, 1])), []), null)
})

test('a save from before the DOJO gates and SCOUT loads with its levels and nothing scouted', async () => {
  const keep = [profile.feats, profile.scout]
  const mem = {
    'ghost-slugger.v3': JSON.stringify({ soul: 300, dojo: { vit: 3, life: 1 }, gateMax: 0, feats: {} }),
  }
  globalThis.localStorage = {
    getItem: (k) => mem[k] ?? null,
    setItem: (k, v) => (mem[k] = String(v)),
    removeItem: (k) => delete mem[k],
  }
  const { load } = await import('../src/save.js?scout')
  const s = load()
  assert.deepEqual(s.dojo, { vit: 3, life: 1 })
  assert.deepEqual(s.scout, [])
  assert.deepEqual(profile.scout, [])
  setProfile(...keep)
})

test('the bank past 20,000 goes to SCORE only: no EXTEND rides on it', () => {
  const run = new Run({ seed: 1 })
  const w = new World(run, run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight')))
  w.combo = 120
  const n = Math.round(comboBank(120) * w.b.scoreMul)
  const over = Math.round(bankOver(120) * w.b.scoreMul)
  assert.ok(over > 0)
  const [s0, e0] = [run.score, run.extScore]
  w.endCombo()
  assert.equal(run.score - s0, n)
  assert.equal(run.extScore - e0, n - over)
  run.addScore(5000, { ext: false })
  assert.equal(run.extScore - e0, n - over)
})

test('proc damage grows with the STAGE; cooldowns stay as printed', () => {
  const drop = (stage) => {
    const run = new Run({ seed: 3 })
    run.stage = stage
    run.newStage()
    run.take({ type: 'charm', id: 'thunder_swing', r: 1 })
    run.take({ type: 'charm', id: 'iron_dodge', r: 1 })
    const w = new World(run, run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight')))
    const e = spawnEnemy(w, 'talgwi', w.player.x + 40, w.player.y, {})
    e.st = 'move'
    e.hp = e.maxHp = 99999
    w.enemies.push(e)
    onHit(w, e, { kind: 'bat', fin: true })
    w.player.ironCd = 0
    onDodgeEnd(w)
    return { dmg: 99999 - e.hp, cd: w.player.ironCd, scale: procScale(w) }
  }
  const [a, b] = [drop(0), drop(5)]
  // the square root of the batter's STAGE curve (STAGE_POWER): x1 at STAGE 1, x1.84 at STAGE 6.
  // Pinned: street HP (STAGE_SCALE) may move, a boss's bar does not, so neither may this.
  assert.equal(a.scale, 1)
  assert.ok(Math.abs(b.scale - Math.sqrt(3.4)) < 0.01)
  assert.ok(a.dmg > 0)
  assert.ok(Math.abs(b.dmg / a.dmg - b.scale) < 0.1, b.dmg + ' vs ' + a.dmg)
  assert.equal(a.cd, b.cd)
})

test('MERIT reads the best credit, so a CONTINUE costs none of it', () => {
  const run = new Run({ seed: 1 })
  run.addScore(400000)
  const before = run.soulEarned(false)
  run.continueRun()
  run.addScore(10000)
  assert.ok(run.soulEarned(false) >= before)
})

test('counted feats print their n', () => {
  const words = { 2: '두', 3: '셋', 4: '넷', 5: '다섯' }
  for (const f of FEATS)
    if (f.n) assert.ok(f.kr.includes(f.n.toLocaleString('en-US')) || f.kr.includes(words[f.n]), f.id)
})

test('LAST CAR: on every STAGE 3 map only, rolls to the last car, never leaves her off screen', () => {
  for (let seed = 1; seed < 30; seed++) {
    const run = new Run({ seed })
    for (let st = 0; st < 6; st++) {
      const n = makeMap(run, st).nodes.filter((k) => k.mod === 'lastcar').length
      assert.equal(n, st === 2 ? 1 : 0)
    }
  }
  // an expert clears it at the far end; standing still, she is pushed along and stays in view
  for (const [seed, bot] of [
    [2, new Bot('expert', 2)],
    [5, null],
  ]) {
    const run = new Run({ seed })
    run.stage = 2
    run.newStage()
    const room = run.makeRoom(run.map.nodes.find((k) => k.mod === 'lastcar'))
    assert.equal(room.cars.length, LASTCAR.cars)
    const w = new World(run, room)
    let x0 = w.player.x
    for (let f = 0; f < 60 * 100 && w.result !== 'clear'; f++) {
      w.step(bot ? bot.frame(w) : idle)
      w.sounds.length = 0
      const p = w.player
      assert.ok(p.x >= w.cam.x + 20 && p.x <= w.cam.x + VW - 20, 'in view at ' + f)
      for (const e of w.enemies)
        if (!e.dead && e.st !== 'enter') assert.ok(e.x >= w.cam.x && e.x <= w.cam.x + VW, e.type + ' in view')
      if (p.st === 'dead' && p.t > 1.2) w.respawn()
      x0 = Math.max(x0, p.x)
    }
    if (bot) {
      assert.equal(w.result, 'clear')
      assert.equal(w.strip.x, w.strip.end)
    } else assert.ok(w.strip.x > 200 && x0 > 200, 'pushed along')
  }
})

// ---- run variety: area hazards, boss rules and weaknesses, boss treasures, the gold '?' ----
test('area hazards: the stage its own about half the time, an earlier one from STAGE 3, never in boss or BONUS rooms', () => {
  for (let st = 0; st < 6; st++) {
    const run = new Run({ seed: 40 + st })
    run.stage = st
    let own = 0,
      early = 0,
      n = 0
    for (let k = 0; k < 40; k++) {
      run.seed = 1000 + k * 7919
      run.newStage()
      for (const node of run.map.nodes) {
        const room = run.makeRoom(node)
        if (node.kind === 'boss' || node.kind === 'bonus') {
          assert.ok(!room.gims, node.kind + ' rolls none')
          continue
        }
        assert.equal(room.gims.length, room.plates?.length || 1)
        assert.deepEqual(run.makeRoom(node).gims, room.gims, 'the same room rolls the same')
        for (const g of room.gims) {
          n++
          if (g === STAGES[st].gimmick) own++
          else if (g) {
            early++
            assert.ok(
              STAGES.slice(0, st).some((s) => s.gimmick === g),
              g + ' is an earlier stage'
            )
          }
        }
      }
    }
    assert.ok(own / n > 0.47 && own / n < 0.63, `STAGE ${st + 1} own ${own}/${n}`)
    if (st < 2) assert.equal(early, 0)
    else assert.ok(early / n > 0.13 && early / n < 0.27, `STAGE ${st + 1} earlier ${early}/${n}`)
  }
  // the world sets up what the area rolled, and the next area sets up its own
  const run = new Run({ seed: 2 })
  run.stage = 4
  run.newStage()
  const room = run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight'))
  room.gims = ['drum', null]
  const w = new World(run, room)
  assert.equal(w.gim.kind, 'drum')
  assert.ok(w.props.some((k) => k.kind === 'buk'))
  w.area = 1
  w.props = []
  w.setupProps()
  assert.equal(w.gim, null)
})

test('boss rules: two or three per boss, named, one on each boss node; every boss beats with every rule', () => {
  for (let st = 0; st < 6; st++) {
    const run0 = new Run({ seed: 70 + st })
    run0.stage = st
    run0.newStage()
    const type = STAGES[st].boss
    const rules = rulesFor(type)
    assert.ok(rules.length >= 2 && rules.length <= 3, type)
    assert.ok(rules.includes(run0.map.nodes.find((n) => n.kind === 'boss').rule))
    for (const id of rules) {
      assert.ok(RULES[id]?.en && RULES[id]?.kr, id)
      const run = new Run({ seed: 11 + st })
      for (const c of ['iron_bat', 'thunder_swing', 'wind_dodge', 'iron_special'].slice(
        0,
        Math.ceil(st / 1.5)
      ))
        run.take({ type: 'charm', id: c, r: 1 })
      const room = bossRoom(run, st)
      room.rule = id
      const r = playRoom(run, room, new Bot('expert', st + 1), { maxSeconds: 400 })
      assert.ok(r.cleared, `${type} with ${id}: STUCK`)
    }
  }
})

test('boss rules bend the move they name', () => {
  const boss = (st, rule) => {
    const run = new Run({ seed: 5 })
    const room = bossRoom(run, st)
    room.rule = rule
    const w = new World(run, room)
    stepN(w, 60 * 3)
    return w.boss
  }
  assert.ok(Math.abs(boss(0, 'hide').poiseMax - boss(0, null).poiseMax * 1.3) < 1e-6)
  const fed = boss(4, 'fed')
  assert.equal(fed.grow, 1)
  assert.ok(fed.scale > 1)
  // SHORT FUSE: RAGE at 70%, not 50%; MUSTER: a first call at 75%, before RAGE
  const world = (st, rule) => {
    const run = new Run({ seed: 5 })
    const room = bossRoom(run, st)
    room.rule = rule
    const w = new World(run, room)
    stepN(w, 60 * 3)
    return w
  }
  for (const [rule, phase] of [
    ['fuse', 2],
    [null, 1],
  ]) {
    const w = world(2, rule)
    w.boss.hp = w.boss.max * 0.65
    stepN(w, 2)
    assert.equal(w.boss.phase, phase, 'SHORT FUSE ' + rule)
  }
  for (const [rule, n] of [
    ['muster', 1],
    [null, 0],
  ]) {
    const w = world(0, rule)
    w.boss.hp = w.boss.max * 0.7
    stepN(w, 60 * 12)
    assert.equal(w.boss.phase, 1)
    assert.equal(w.boss.summons, n, 'MUSTER ' + rule)
  }
})

test('a boss takes 30% more from its weak school; BULGASARI spits scrap while it burns', () => {
  const run = new Run({ seed: 3 })
  const room = bossRoom(run, 0)
  room.rule = null
  const w = new World(run, room)
  stepN(w, 60 * 4)
  const b = w.boss
  assert.equal(b.weak, STAGES[0].weak)
  const take = (info) => {
    b.st = 'move'
    b.inv = 0
    b.hidden = false
    const hp = b.hp
    w.hit(b, { dmg: 20, kind: 'proc', proc: true, ...info })
    return hp - b.hp
  }
  assert.equal(take({ school: b.weak }), Math.round(20 * WEAK_MUL))
  assert.equal(take({ school: 'soul' }), 20)
  assert.equal(take({ burnTick: true }), Math.round(20 * WEAK_MUL))
  assert.ok(w.fx.some((f) => f.type === 'text' && f.text === 'WEAK'))
  // the bulgasari: a landed scrap at its feet, and it chews; on fire it cannot keep it down
  for (const fire of [true, false]) {
    const r5 = new Run({ seed: 5 })
    const rm = bossRoom(r5, 4)
    rm.rule = null
    const w5 = new World(r5, rm)
    stepN(w5, 60 * 4)
    const B = w5.boss
    w5.hazards.push({ kind: 'scrap', x: B.x, y: B.y, life: 30, t: 0, drop: 0, landed: true, from: B })
    B.st = 'mv'
    B.mv = { id: 'eat', step: 0, t: 0, hit: false }
    if (fire) {
      B.burn = 3
      B.burnDps = 4
    }
    let spat = false
    for (let i = 0; i < 100; i++) {
      w5.step(idle)
      w5.sounds.length = 0
      spat ||= w5.fx.some((f) => f.type === 'text' && f.text === 'SPAT')
    }
    assert.equal(B.grow, fire ? 0 : 1, 'burning ' + fire)
    assert.equal(spat, fire)
  }
})

test('BOSS TREASURES: one in each boss deal from STAGE 2 and nowhere else; each changes its rule in the sim', () => {
  const run = new Run({ seed: 9 })
  for (let i = 0; i < 20; i++)
    assert.ok(!run.relicOffers(3, { boss: true }).some((c) => relicById[c.id].boss), 'not after STAGE 1')
  run.stage = 1
  for (let i = 0; i < 20; i++) {
    const deal = run.relicOffers(3, { boss: true })
    assert.equal(deal.length, 3)
    assert.equal(deal.filter((c) => relicById[c.id].boss).length, 1)
    assert.ok(!run.relicOffers(3).some((c) => relicById[c.id].boss))
    assert.ok(!run.shopStock().some((c) => c.type === 'relic' && relicById[c.id].boss))
  }
  const boss = RELICS.filter((r) => r.boss)
  assert.ok(boss.length >= 3 && boss.length <= 4)
  const base = computeBuild(new Run({ seed: 1 }))
  const withR = (ids) => {
    const r = new Run({ seed: 1 })
    r.relics = ids
    return computeBuild(r)
  }
  // a rule taken away stays away: the MITT's SWEET SPOT and the CRANE's JUST DODGE do not bring it back
  const cork = withR(['cork', 'mitt'])
  assert.equal(cork.sweetWin, 0)
  assert.ok(Math.abs(cork.chargeSpeed - withR(['mitt']).chargeSpeed * 2) < 1e-9)
  const sandals = withR(['sandals', 'crane'])
  assert.equal(sandals.perfectWin, 0)
  assert.equal(sandals.dodges, base.dodges + 2)
  assert.equal(withR(['blade']).healMul, base.healMul * 0.5)
  // CORKED BAT: the HOME RUN swing is ready at half the hold
  const held = (ids) => {
    const r = new Run({ seed: 1 })
    r.relics = ids
    r.recompute()
    const w = new World(r, { kind: 'fight', stage: 0, seed: 7, waves: [{ list: [] }] })
    const p = w.player
    Object.assign(p, { st: 'charge', t: 0, charge: 0, chargeLvl: 0 })
    stepN(w, 27, () => ({ ...idle, a: true }))
    return p.chargeLvl
  }
  assert.equal(held(['cork']), 2)
  assert.equal(held([]), 1)
  // STRAW SANDALS: a dodge never has a JUST window
  const r2 = new Run({ seed: 1 })
  r2.relics = ['sandals']
  r2.recompute()
  const w2 = new World(r2, { kind: 'fight', stage: 0, seed: 7, waves: [{ list: [] }] })
  stepN(w2, 30)
  stepN(w2, 1, () => ({ ...idle, c: true, pc: true }))
  assert.equal(w2.player.st, 'dodge')
  assert.equal(w2.player.perfectWin, 0)
  // SHAMAN BLADE: +40% under half HP
  const cut = (hpFrac) => {
    const r = new Run({ seed: 1 })
    r.relics = ['blade']
    r.recompute()
    const w = new World(r, { kind: 'fight', stage: 0, seed: 7, waves: [{ list: [] }] })
    w.player.hp = Math.round(w.b.maxHp * hpFrac)
    const e = spawnEnemy(w, 'talgwi', w.player.x + 30, w.player.y)
    e.st = 'idle'
    w.enemies.push(e)
    w.hit(e, { dmg: 10, kind: 'proc', proc: true })
    return e.max - e.hp
  }
  assert.equal(cut(0.3), 14)
  assert.equal(cut(0.8), 10)
})

test("the gold '?': a clean quick boss or a FULL SET opens it on the next map, two lieutenants, an EPIC and a treasure", () => {
  const run = new Run({ seed: 12 })
  run.stage = 1
  run.newStage()
  const done = (t, noHit) => run.bossCleared({ time: t, stats: { noHit } })
  done(80, true)
  assert.equal(run.secretDue, false, 'slow')
  done(40, false)
  assert.equal(run.secretDue, false, 'hit')
  done(40, true) // inside 0.7 of STAGE 2 par (72 s), untouched
  assert.equal(run.secretDue, true)
  assert.equal(run.bossTimes.length, 3)
  run.stage = 2
  run.newStage()
  assert.equal(run.secretDue, false)
  const gold = run.map.nodes.filter((n) => n.secret)
  assert.equal(gold.length, 1)
  assert.equal(gold[0].col, 1)
  assert.ok(run.choices().every((n) => n.next.includes(gold[0].id)))
  assert.equal(run.map.nodes[gold[0].next[0]].col, 2)
  const room = run.makeRoom(gold[0])
  const bounties = room.waves.flatMap((w) => w.list).filter((s) => s.bounty)
  assert.equal(bounties.length, 2)
  assert.notEqual(bounties[0].type, bounties[1].type)
  // a FULL SET this stage opens it too; nothing earned, nothing there
  run.count('sets')
  done(200, false)
  run.stage = 3
  run.newStage()
  assert.equal(run.map.nodes.filter((n) => n.secret).length, 1)
  done(200, false)
  run.stage = 4
  run.newStage()
  assert.equal(run.map.nodes.filter((n) => n.secret).length, 0)
  for (let i = 0; i < 10; i++) {
    const d = run.secretOffers()
    assert.equal(d.length, 3)
    assert.ok(d.some((c) => c.type === 'charm' && c.r === 2))
    assert.ok(d.every((c) => c.type !== 'charm' || c.r === 2))
  }
  // and it can be won
  run.stage = 2
  const r = playRoom(run, room, new Bot('expert', 4), { maxSeconds: 300 })
  assert.ok(r.cleared)
})

// ---------- round 3 verbs: SPECIAL per character, super throws, new items, boss arenas ----------
const press = (k, extra = {}) => ({ ...idle, [k]: true, ['p' + k]: true, ...extra })
// a FIGHT room with the waves taken out, so a test places its own foes
function fightRoom(char, stage = 0, seed = 3) {
  const run = new Run({ seed, char })
  run.stage = stage
  run.newStage()
  const w = new World(run, run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight')))
  w.phase = 'fight'
  w.room.waves = [{ list: [] }]
  w.room.areaEnd = null
  w.strip = null
  w.wave = 0
  w.queue = []
  w.enemies = []
  w.items = []
  w.props = []
  w.hazards = []
  w.b.crit = 0
  return w
}
function foe(w, type, x, y) {
  const e = spawnEnemy(w, type, x, y ?? w.player.y, {})
  e.st = 'move'
  e.cd = 9
  w.enemies.push(e)
  return e
}
// walk into the foe in front until the hands close
function grabFront(w) {
  for (let n = 0; n < 60 && w.player.st !== 'grab'; n++) stepN(w, 1, () => ({ ...idle, x: 1 }))
  assert.equal(w.player.st, 'grab')
}

test("SPECIAL is the character's: DANBI's tiger runs the lane, TAEJIN's WISP DASH cuts through it", () => {
  const d = fightRoom('danbi')
  // Keep the room live. Once GO or CLEAR starts, SPECIAL preserves the next room's meter.
  d.queue.push({ type: 'talgwi', delay: 3 })
  d.player.sp = 100
  stepN(d, 1, () => press('d'))
  stepN(d, 20)
  assert.ok(d.hazards.some((h) => h.kind === 'tiger'))
  assert.ok(!d.player.wisp)
  const w = fightRoom('taejin')
  const p = w.player
  p.sp = 100
  const es = [foe(w, 'talgwi', p.x + 40), foe(w, 'talgwi', p.x + 90)]
  const hp = es.map((e) => e.hp)
  const x0 = p.x
  stepN(w, 1, () => press('d'))
  assert.equal(p.st, 'special')
  assert.equal(p.wisp.n, 3)
  assert.ok(p.sp < 1, 'one bar spent ' + p.sp)
  let inv = true
  for (let i = 0; i < 90 && p.st === 'special'; i++) {
    stepN(w, 1)
    if (p.st === 'special') inv &&= p.inv > 0
  }
  assert.ok(inv, 'untouchable through the cuts')
  assert.notEqual(p.st, 'special')
  assert.ok(!w.hazards.some((h) => h.kind === 'tiger'))
  assert.ok(Math.abs(p.x - x0) > 100, 'it travels ' + (p.x - x0))
  // three cuts back and forth: each foe in the lane is cut more than once
  es.forEach((e, i) => assert.ok(hp[i] - e.hp >= 30, 'foe ' + i + ' took ' + (hp[i] - e.hp)))
})

test('SPECIAL in a grab: refused under 100 SP; with it TIGER SWING or FUNGO, for SP and no HP', () => {
  for (const char of ['danbi', 'taejin']) {
    const w = fightRoom(char)
    const p = w.player
    const e = foe(w, 'talgwi', p.x + 18)
    const o = foe(w, 'talgwi', p.x - 30)
    const full = e.hp
    grabFront(w)
    p.sp = 60
    stepN(w, 1, () => press('d'))
    assert.equal(p.st, 'grab', char + ' keeps holding with 60 SP')
    assert.equal(p.sp, 60)
    stepN(w, 1)
    p.sp = 100
    const hp = p.hp
    stepN(w, 1, () => press('d'))
    assert.equal(p.sp, 0, char)
    const seen = new Set()
    for (let i = 0; i < 150; i++) {
      stepN(w, 1)
      seen.add(p.st)
      if (p.st === 'swing') assert.ok(p.grab.sup)
    }
    assert.equal(p.hp, hp, char + ' pays no HP')
    assert.ok(full - e.hp >= 36 || e.dead, char + ' throw lands ' + (full - e.hp))
    if (char === 'danbi') {
      assert.ok(seen.has('swing'), [...seen].join())
      assert.ok(o.hp < full, 'the swing sweeps the foe behind')
    } else {
      assert.ok(seen.has('fungo'), [...seen].join())
      assert.equal(w.stats.homer, 1, 'FUNGO is a HOME RUN')
    }
  }
})

test('FIRECRACKER: plain ATTACK in a crowd still swings, UP+ATTACK tosses it; fuse, then a knockdown', () => {
  const a = fightRoom('danbi', 3)
  a.player.held = { kind: 'cracker', uses: 1 }
  foe(a, 'talgwi', a.player.x + 20)
  stepN(a, 1, () => press('a'))
  assert.notEqual(a.player.atk?.kind, 'item', 'a foe in reach gets the bat')
  assert.equal(a.player.held?.kind, 'cracker')
  const w = fightRoom('danbi', 3)
  const p = w.player
  p.held = { kind: 'cracker', uses: 1 }
  const e = foe(w, 'talgwi', p.x + 24)
  const hp = e.hp
  stepN(w, 1, () => press('a', { y: -1 }))
  assert.ok(p.atk?.toss, 'UP+ATTACK uses the item')
  stepN(w, 20)
  assert.equal(p.held, null)
  assert.ok(
    w.items.some((it) => it.kind === 'cracker' && it.lit > 0),
    'lit and on its way'
  )
  assert.equal(e.hp, hp, 'nothing before the fuse burns down')
  const seen = new Set()
  for (let i = 0; i < 90; i++) {
    stepN(w, 1)
    seen.add(e.st)
  }
  assert.ok(hp - e.hp >= 20, 'blast ' + (hp - e.hp))
  assert.ok(seen.has('air') || seen.has('down'), 'knocked down: ' + [...seen].join())
  assert.ok(!w.items.some((it) => it.kind === 'cracker'))
})

test('SOJU: with no swing to land, ATTACK throws it; it breaks into a short fire on the floor', () => {
  const w = fightRoom('danbi', 3)
  const p = w.player
  p.held = { kind: 'soju', uses: 2 }
  const e = foe(w, 'talgwi', p.x + 70)
  const hp = e.hp
  stepN(w, 1, () => press('a'))
  assert.ok(p.atk?.toss)
  stepN(w, 50)
  assert.equal(p.held?.uses, 1, 'two bottles')
  const fire = w.hazards.find((h) => h.kind === 'flame' && h.owner === 'p')
  assert.ok(fire, 'the bottle leaves a fire')
  assert.ok(hp - e.hp > 0)
  stepN(w, 60 * 4)
  assert.ok(!w.hazards.includes(fire), 'and it burns out')
  assert.ok(hp - e.hp >= 20, 'bottle and fire ' + (hp - e.hp))
})

test('foes carry their item: an ELITE always drops it, a finished foe about one time in three', () => {
  const w = fightRoom('danbi', 1)
  const crows = (fin) => {
    w.items = []
    for (let i = 0; i < 60; i++) w.kill(foe(w, 'crow', 200), { fin, dir: 1 })
    return w.items.filter((it) => it.kind === ENEMIES.crow.carry).length
  }
  const n = crows(true)
  assert.ok(n >= 10 && n <= 32, 'finished crows drop ' + n + '/60')
  assert.equal(crows(false), 0, 'only a finishing blow shakes it loose')
  w.items = []
  const wolf = foe(w, 'wolf', 200)
  wolf.elite = true
  w.kill(wolf, { dir: 1 })
  assert.equal(w.items.filter((it) => it.kind === ENEMIES.wolf.carry).length, 1)
})

test('boss arenas: a drum and a stage item at the bell; a stomp rolls one more in, 20 s apart at most', () => {
  for (let st = 0; st < 6; st++) {
    const run = new Run({ seed: 9 + st })
    const w = new World(run, bossRoom(run, st))
    assert.equal(w.props.filter((k) => k.kind === 'drum').length, 1, 'drum ' + st)
    assert.equal(w.items.length, 1, 'item ' + st)
    assert.ok(STAGES[st].items.includes(w.items[0].kind))
  }
  const run = new Run({ seed: 9 })
  const w = new World(run, bossRoom(run, 0))
  const seen = new Set(w.props)
  const at = []
  for (let i = 0; i < 64 * 60; i++) {
    w.player.inv = 1
    w.player.hp = 100
    stepN(w, 1)
    for (const k of w.props)
      if (!seen.has(k)) {
        seen.add(k)
        at.push(w.time)
        assert.ok(k.rollIn, 'it rolls in')
      }
    // knock the standing drum over every 5 s so the next stomp can send one; the last 4 s let it settle
    if (i % 300 === 0 && i < 60 * 60) for (const k of w.props) if (!k.rollIn) w.breakProp(k)
  }
  assert.ok(at.length >= 2, 'drums rolled in ' + at.length)
  for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= 20, 'gap ' + (at[i] - at[i - 1]))
  for (const k of w.props)
    assert.ok(!k.rollIn && k.x > w.left && k.x < w.right, 'stopped in the arena ' + k.x)
})

test('a staggered boss can be grabbed: knees, then a SLAM of 40 x stage damage that ends the stagger', () => {
  for (const char of ['danbi', 'taejin']) {
    const run = new Run({ seed: 4, char })
    const w = new World(run, bossRoom(run, 2))
    w.b.crit = 0
    stepN(w, 60 * 4)
    const b = w.boss
    const p = w.player
    const dir = Math.sign(b.x - p.x) || 1
    // standing boss: no grab
    p.x = b.x - dir * 28
    p.y = b.y
    p.inv = 1
    b.moveCd = 9
    stepN(w, 20, () => ({ ...idle, x: dir }))
    assert.notEqual(p.st, 'grab', char + ': a boss on its feet cannot be held')
    b.forceStagger = true
    stepN(w, 2)
    assert.equal(b.st, 'stagger')
    p.x = b.x - dir * 28
    p.y = b.y
    p.st = 'idle'
    p.inv = 1
    for (let n = 0; n < 30 && p.st !== 'grab'; n++) stepN(w, 1, () => ({ ...idle, x: dir }))
    assert.equal(p.st, 'grab', char)
    assert.ok(p.grab.boss)
    const hp = b.hp
    for (let k = 0; k < 3; k++) {
      stepN(w, 1, () => press('a'))
      stepN(w, 14)
    }
    let slam = 0
    for (let i = 0; i < 60; i++) {
      const h0 = b.hp
      stepN(w, 1)
      slam = Math.max(slam, h0 - b.hp)
    }
    assert.ok(slam >= 40 * 1.8 - 1, char + ' slam ' + slam) // STAGE_POWER at STAGE 3
    assert.ok(hp - b.hp > slam, 'knees first')
    assert.notEqual(b.st, 'stagger', 'the slam ends the stagger')
    assert.ok(!b.fly && b.st !== 'air', 'and nothing flies')
    assert.equal(p.st, 'idle')
  }
})

test('WORK GLOVES: throwMul is the throw alone; a batted body and a wall splat take flyMul alone', () => {
  const take = (gloves) => {
    const w = fightRoom('danbi')
    if (gloves) {
      w.run.addRelic('gloves')
      w.b = w.run.build
      w.b.crit = 0
    }
    const dummy = (x) => {
      const e = foe(w, 'talgwi', x)
      e.hp = e.max = 999
      return e
    }
    const out = { throwMul: w.b.throwMul, flyMul: w.b.flyMul }
    // a body batted at 300 u/s into another foe: 10 + 300 * 0.04 = 22 before flyMul
    const flyer = dummy(200)
    const victim = dummy(260)
    flyer.st = 'air'
    flyer.vx = 300
    flyer.fly = { by: 'bat', hits: new Set([flyer]), power: 0, owner: 'p' }
    flyHit(w, flyer, victim)
    out.fly = 999 - victim.hp
    // the throw itself
    const t = dummy(140)
    w.hit(t, { dmg: 30, kind: 'throw', dir: 1, launch: null })
    out.throw = 999 - t.hp
    // a body hitting the screen edge at 400 u/s: 8 + 400 * 0.02 = 16 before flyMul
    const s = dummy(w.cam.x + VW - 8)
    s.st = 'air'
    s.z = 30
    s.vz = 0
    s.vx = 400
    s.fly = { by: 'bat', hits: new Set([s]), power: 0, owner: 'p' }
    w.hitstop = 0
    stepN(w, 2)
    out.wall = 999 - s.hp
    return out
  }
  const a = take(false)
  const g = take(true)
  assert.ok(Math.abs(g.flyMul / a.flyMul - 1.3) < 0.1 && Math.abs(g.throwMul / a.throwMul - 1.6) < 0.01)
  for (const o of [a, g]) {
    assert.ok(Math.abs(o.fly - 22 * o.flyMul) <= 1, `flyHit ${o.fly} at flyMul ${o.flyMul}`)
    assert.ok(Math.abs(o.wall - 16 * o.flyMul) <= 1, `wall ${o.wall} at flyMul ${o.flyMul}`)
    assert.ok(Math.abs(o.throw - 30 * o.throwMul) <= 1, `throw ${o.throw} at throwMul ${o.throwMul}`)
  }
  // before the fix a batted body took both: 22 x 1.6 x flyMul
  assert.ok(g.fly < 22 * g.flyMul * 1.2)
})

// round 4: Codex's corner rule skipped the OPENING grab whenever she walked away from a wall, so 12
// of these 18 never grabbed or grabbed only at frame 32 after walking through the boss.
test('a reeling boss 28 in front is grabbed by frame 9, from either corner or mid-floor', () => {
  for (let stage = 0; stage < 6; stage++)
    for (const side of ['left', 'right', 'mid']) {
      const run = new Run({ seed: 4, char: 'danbi' })
      const w = new World(run, bossRoom(run, stage))
      stepN(w, 60 * 4)
      const b = w.boss,
        p = w.player
      const d = side === 'right' ? -1 : 1
      const px = side === 'left' ? w.left + 10 : side === 'right' ? w.right - 10 : (w.left + w.right) / 2
      b.forceStagger = true
      stepN(w, 2)
      b.moveCd = 9
      Object.assign(p, { x: px, y: b.y, st: 'idle', inv: 1 })
      b.x = px + d * 28
      let grabbed = 0
      for (let n = 0; n < 40 && !grabbed; n++) {
        stepN(w, 1, () => ({ ...idle, x: d }))
        if (p.st === 'grab') grabbed = n + 1
      }
      assert.ok(grabbed && grabbed <= 9, `STAGE ${stage + 1} ${side}: grabbed at ${grabbed}`)
    }
})

// ---------- round 3 review: rules that had no test ----------
test('a boss stays inside its arena; pressing her into a wall, it stops at her body', () => {
  let stops = 0
  for (let st = 0; st < 6; st++)
    for (const wall of ['L', 'R']) {
      const run = new Run({ seed: 5 + st, known: [] })
      const w = new World(run, bossRoom(run, st))
      const p = w.player
      for (let f = 0; f < 60 * 14; f++) {
        p.x = wall === 'L' ? w.left : w.right
        p.hp = Math.max(p.hp, 50)
        const x0 = w.boss?.x
        stepN(w, 1)
        const e = w.boss
        if (!e || e.st === 'enter') continue
        const [lo, hi] = bigBounds(w, e)
        assert.ok(e.x >= lo && e.x <= hi, `${e.type} at ${e.x.toFixed(1)}, bounds ${lo}-${hi}`)
        // bigStep's own exceptions: rushes, jumps, a grab, and anything that moved her this frame
        if (p.x !== (wall === 'L' ? w.left : w.right) || p.z > 0 || p.st === 'grab') continue
        if (e.dead || e.hidden || e.st === 'grabbed' || e.mv?.rush || e.sig?.rush || (e.z || 0) > 20) continue
        if (Math.abs(e.y - p.y) >= 12) continue
        const min = bodyW(e) + 9
        const toward = e.x !== x0 && Math.sign(e.x - x0) === Math.sign(p.x - x0)
        if (!toward || Math.abs(x0 - p.x) < min) continue
        assert.ok(
          Math.abs(e.x - p.x) >= min - 1e-6,
          `${e.type} walked ${(min - Math.abs(e.x - p.x)).toFixed(1)} into her`
        )
        if (Math.abs(Math.abs(e.x - p.x) - min) < 1e-6) stops++
      }
    }
  assert.ok(stops > 0, 'no boss ever reached her, so the body stop went untested')
})

test('STAGE 2, 4 and 6 bosses walk in from the left; she starts on the right, facing them', () => {
  for (let st = 0; st < 6; st++) {
    const run = new Run({ seed: 4, known: [] })
    const w = new World(run, bossRoom(run, st))
    const left = st % 2 === 1
    assert.equal(w.bossLeft, left, 'stage ' + st)
    assert.equal(w.player.dir, left ? -1 : 1)
    assert.ok(left ? w.player.x > w.midX : w.player.x < w.midX)
    for (let n = 0; n < 60 * 6 && !w.boss; n++) stepN(w, 1)
    assert.ok(w.boss, 'stage ' + st + ' boss shows up')
    assert.ok(
      left ? w.boss.x < w.player.x : w.boss.x > w.player.x,
      `stage ${st}: ${w.boss.type} from the wrong side`
    )
  }
})

test('SWINGS: with tokens for all six, no more than three regulars wind up or swing at once', () => {
  const w = fightRoom('danbi')
  const p = w.player
  w.cap.melee = 9
  for (let i = 0; i < 6; i++) foe(w, 'talgwi', p.x + (i % 2 ? 1 : -1) * (22 + i * 2)).cd = 0
  let most = 0
  for (let f = 0; f < 600; f++) {
    stepN(w, 1)
    p.hp = Math.max(p.hp, 50)
    const n = w.enemies.filter((e) => !e.dead && (e.st === 'tell' || e.st === 'act')).length
    most = Math.max(most, n)
  }
  assert.equal(most, 3)
})

test('pops: +5 and +7 add up to +12; a full third drops its least important word, or refuses a lesser one', () => {
  const w = fightRoom('danbi')
  const x = w.cam.x + 12
  const words = () => w.fx.filter((f) => f.type === 'text' && f.t < f.life)
  w.fx = []
  w.pop(x, 100, '+5', '#ffcf3f')
  assert.equal(w.pop(x + 20, 100, '+7', '#ffcf3f').text, '+12')
  assert.equal(words().length, 1)
  w.fx = []
  const low = w.pop(x, 100, 'GUARD')
  w.pop(x + 10, 100, 'NICE')
  w.pop(x + 20, 100, 'SMASH', '#fff6e0', { big: true })
  assert.deepEqual(
    [
      low.prio,
      ...words()
        .slice(1)
        .map((f) => f.prio),
    ],
    [1, 2, 3]
  )
  assert.ok(w.pop(x + 30, 100, 'WOW'), 'a plain word pushes GUARD out')
  assert.ok(low.t >= low.life)
  assert.deepEqual(
    words().map((f) => f.text),
    ['NICE', 'SMASH', 'WOW']
  )
  assert.equal(w.pop(x + 40, 100, 'CLANG'), null, 'a low word waits its turn')
  assert.ok(w.pop(w.cam.x + VW - 12, 100, 'CLANG'), 'another third has room')
})

test('boss feats: CLUB SEIZED only on a HOME RUN finish; DAWN wants GATE 1', () => {
  const keep = [profile.feats, profile.scout]
  setProfile(null)
  const got = (stage, gate, homer) => {
    const run = new Run({ seed: 1, gate, known: [] })
    run.stage = stage
    bossFeats(run, { bossHomer: homer, stats: { noHit: false } })
    return run.gotFeats
  }
  assert.ok(got(1, 0, true).includes('dueok'))
  assert.ok(!got(1, 0, false).includes('dueok'))
  assert.ok(!got(0, 0, true).includes('dueok'), 'a homer on another boss is not CLUB SEIZED')
  assert.deepEqual(got(5, 0, false), ['onecc'])
  assert.deepEqual(got(5, 1, false), ['dawn', 'onecc'])
  setProfile(...keep)
})

test('BATTING CAGE: JUST HIT pays 4,000, a plain one 2,000; SWEEP is a feat on the second sweep, not the first', () => {
  const keep = [profile.feats, profile.scout]
  setProfile(null)
  const run = new Run({ seed: 9, known: [] })
  run.stage = 0
  run.newStage()
  const w = new World(run, run.makeRoom({ kind: 'bonus', bonus: 'cage', col: 2, id: 91 }))
  w.phase = 'fight'
  const C = w.cage
  C.m.next = 999 // no pitches: the test bats its own balls
  const bat = (t, just) => {
    const s0 = run.score
    w.shots.push({
      owner: 'p',
      pitch: 'straight',
      x: t.x,
      y: t.y,
      z: 30,
      vx: 0,
      vy: 0,
      vz: 0,
      r: 4,
      life: 3,
      just,
    })
    for (let n = 0; n < 20 && w.shots.some((s) => s.owner === 'p' && !s.gone); n++) stepN(w, 1)
    return run.score - s0
  }
  assert.equal(bat(C.targets[0], true), CAGE_PTS.just)
  assert.equal(bat(C.targets[1], false), CAGE_PTS.hit)
  assert.deepEqual([CAGE_PTS.just, CAGE_PTS.hit], [4000, 2000])
  assert.equal(bat(C.targets[2], false), CAGE_PTS.hit + CAGE_PTS.sweep)
  assert.equal(C.sweeps, 1)
  assert.ok(!run.gotFeats.includes('sweep'))
  for (let n = 0; n < 120 && !C.targets.every((t) => t.up); n++) stepN(w, 1)
  for (const t of C.targets) bat(t, false)
  assert.equal(C.sweeps, 2)
  assert.ok(run.gotFeats.includes('sweep'))
  setProfile(...keep)
})

test('2P dye: the jacket and its trim change; horns, face paint, lips, the hair streak and portrait backdrops stay', async () => {
  const sharp = (await import('sharp')).default
  const gen = new URL('../assets/gen/', import.meta.url)
  const frames = (await import(new URL('sprites.json', gen), { with: { type: 'json' } })).default
  const atlas = await sharp(new URL('sprites.png', gen).pathname)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const AW = atlas.info.width
  const cut = (key) => {
    const [sx, sy, w, h] = frames[key]
    const d = Buffer.alloc(w * h * 4)
    for (let j = 0; j < h; j++)
      atlas.data.copy(d, j * w * 4, ((sy + j) * AW + sx) * 4, ((sy + j) * AW + sx + w) * 4)
    return { d, w, h }
  }
  const load = async (name) => {
    const r = await sharp(new URL(name + '.png', gen).pathname)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    return { d: r.data, w: r.info.width, h: r.info.height }
  }
  const hex = (d, w, [x, y]) =>
    '#' + [0, 1, 2].map((c) => d[(y * w + x) * 4 + c].toString(16).padStart(2, '0')).join('')
  // [x, y], drawn colour, colour in the 2P palette (the same as drawn: it stays)
  const probe = ({ d, w, h }, name, char, swap, pts) => {
    const e = Buffer.from(d)
    dye(e, w, h, paletteOf(char, swap), dyeArea(name, w))
    for (const [xy, was, now] of pts) {
      assert.equal(hex(d, w, xy), was, `${name} ${xy}: the art moved, pick a new probe`)
      assert.equal(hex(e, w, xy), now, `${name} ${xy} in ${swap}`)
    }
  }
  // DANBI's horns are the very red of her sneakers, her face paint and lips the jacket's hue
  probe(cut('hero:0'), 'hero:0', 'danbi', 'blue', [
    [[56, 6], '#8a1c25', '#8a1c25'], // horn
    [[50, 15], '#ef4646', '#ef4646'], // face paint
    [[54, 23], '#452518', '#452518'], // lips
    [[30, 40], '#c61419', '#1454c6'], // jacket
    [[65, 104], '#7c1117', '#113b7c'], // sneaker
  ])
  // TAEJIN's cyan hair streak is the jacket's hue
  probe(cut('jin:0'), 'jin:0', 'taejin', 'red', [
    [[38, 12], '#51ecf1', '#51ecf1'], // streak
    [[46, 42], '#11afc3', '#c31129'], // jacket
    [[68, 102], '#36c5da', '#da364a'], // sneaker
  ])
  // the portraits: the backdrop stays, the collar turns
  probe(await load('face_danbi'), 'face_danbi', 'danbi', 'blue', [
    [[5, 5], '#81071e', '#81071e'],
    [[20, 90], '#46040c', '#042246'],
    [[40, 70], '#a22027', '#2052a2'],
  ])
  probe(await load('face_taejin'), 'face_taejin', 'taejin', 'red', [
    [[16, 30], '#043d4f', '#043d4f'],
    [[10, 80], '#043d4f', '#4f0405'],
  ])
  assert.ok(dyeArea('face_danbi_hud', 26).kit && dyeArea('face_taejin_hud', 26).kit)
  // every hero's stance and throw frames in every colour: a head box, and only band pixels change, each to the
  // band's own 2P colour; the jacket is most of the band, so most of it still turns
  const own = {
    danbi: (k) => /^hero:|^throws:[0-3]$/.test(k),
    taejin: (k) => /^jin:|^throws:[4-7]$/.test(k),
    sori: (k) => /^sori:|^motion:[0-3]$/.test(k),
    gangsoe: (k) => /^gangsoe:|^motion:(8|9|10|11)$/.test(k),
  }
  for (const [char, P] of Object.entries(PALETTES))
    for (const key of Object.keys(frames).filter(own[char])) {
      assert.ok(dyeArea(key, frames[key][2]).head, key + ' has no head box')
      const { d, w, h } = cut(key)
      for (const sw of P.swaps) {
        const all = Buffer.from(d),
          kit = Buffer.from(d)
        dye(all, w, h, paletteOf(char, sw.id), {})
        dye(kit, w, h, paletteOf(char, sw.id), dyeArea(key, w))
        let band = 0,
          dyed = 0
        for (let i = 0; i < d.length; i += 4) {
          const b = all[i] !== d[i] || all[i + 1] !== d[i + 1] || all[i + 2] !== d[i + 2]
          const k = kit[i] !== d[i] || kit[i + 1] !== d[i + 1] || kit[i + 2] !== d[i + 2]
          band += b
          dyed += k
          if (k)
            assert.ok(b && kit.readUInt32BE(i) === all.readUInt32BE(i), `${key} ${sw.id}: pixel ${i / 4}`)
        }
        assert.ok(dyed / band > 0.75, `${key} ${sw.id}: only ${dyed} of ${band} band pixels dyed`)
      }
    }
})

test('LAST PITCH: early and late whiff, a full CHARGE on the beat is the SWEET SPOT, three strikes', async () => {
  const { PITCH, PITCH_PTS, STRIKES, judge, beatOf, releaseOf, chargeFrames } =
    await import('../src/sim/pitch.js')
  const beat = beatOf(0)
  const at = (d) => beat + d - PITCH.lag // the frame to let go for contact d frames off the ball
  assert.equal(judge(at(-PITCH.win - 1), beat, true), 'early')
  assert.equal(judge(at(PITCH.win + 1), beat, true), 'late')
  // a press long after the ball is still judged: a swing, LATE
  assert.equal(judge(beat + 40, beat, false), 'late')
  assert.equal(judge(at(0), beat, true), 'sweet')
  assert.equal(judge(at(0), beat, false), 'homer', 'no CHARGE, no SWEET SPOT')
  assert.equal(judge(at(PITCH.win), beat, true), 'homer')
  assert.equal(judge(at(0), beat, true, 0), 'homer', 'CORKED BAT takes the SWEET SPOT away here too')
  // a hold started as the ball leaves the moon is a full CHARGE before it reaches the plate
  assert.ok(chargeFrames({ chargeSpeed: 1 }) < beat - releaseOf(0))
  assert.ok(beatOf(1) < beatOf(0))
  assert.equal(STRIKES, 3)
  assert.ok(PITCH_PTS.sweet > PITCH_PTS.homer && PITCH_PTS.homer > PITCH_PTS.out && PITCH_PTS.out === 0)
  // the bonus goes through addScore: it counts for the table, not for an EXTEND
  const run = new Run({ seed: 3, gate: 2 })
  const ext = run.extScore || 0
  run.addScore(PITCH_PTS.sweet, { ext: false })
  assert.equal(run.score, Math.round(PITCH_PTS.sweet * 1.2))
  assert.equal(run.extScore || 0, ext)
  assert.equal(run.best, run.score)
})

test('a save is new until its first HOME RUN, for three nights at most', async () => {
  const { rookie } = await import('../src/sim/run.js')
  assert.ok(rookie({ runs: 0, totals: { homers: 0 } }))
  assert.ok(rookie({ runs: 2, totals: { homers: 0 } }))
  assert.ok(!rookie({ runs: 3, totals: { homers: 0 } }))
  assert.ok(!rookie({ runs: 0, totals: { homers: 1 } }))
  // only a new save's run opens on the walk-in group
  const run = new Run({ seed: 4 })
  assert.ok(!run.makeRoom(run.choices()[0]).opener)
  run.rookie = true
  assert.ok(run.makeRoom(run.choices()[0]).opener)
  // the flag rides the suspend
  assert.equal(Run.fromJSON(JSON.parse(JSON.stringify(run))).rookie, true)
})

test('shooters take separate firing marks, then step into her lane to shoot', () => {
  for (const seed of [3, 5, 8]) {
    const w = fightRoom('danbi', 3, seed)
    const p = w.player
    p.x = w.cam.x + 90
    // three shooters walk in on one side, nearly on one spot: they used to plant on a single mark
    const es = [
      foe(w, 'jeoseung', p.x + 200, p.y),
      foe(w, 'jeoseung', p.x + 204, p.y + 3),
      foe(w, 'blossom', p.x + 198, p.y - 3),
    ]
    for (const e of es) e.cd = 0.4
    let frames = 0,
      stacked = 0
    const threat = new Set()
    for (let i = 0; i < 60 * 14; i++) {
      p.hp = 999
      stepN(w, 1)
      for (const s of w.shots)
        if (s.owner === 'e' && Math.abs(s.x - p.x) < 16 && Math.abs(s.y - p.y) < 9) threat.add(s.from)
      if (i < 60 * 3) continue
      const on = es.filter((e) => !e.dead && ['move', 'tell', 'act', 'rec'].includes(e.st))
      frames++
      if (on.some((a, j) => on.some((b, k) => k > j && Math.abs(a.x - b.x) < 18 && Math.abs(a.y - b.y) < 24)))
        stacked++
    }
    assert.ok(stacked / frames < 0.2, `seed ${seed}: shooters on one spot ${stacked}/${frames}`)
    // every one of them still puts shots down the line she stands on
    for (const e of es) assert.ok(threat.has(e), `seed ${seed}: ${e.def.en} never reached her lane`)
  }
})

// ---------- MID BOSS (sim/bounty.js MID, sim/run.js makeRoom) ----------
test('MID BOSS: one FIGHT room past the middle closes on it, once a stage, and the save keeps it', () => {
  const mids = STAGES.map((s) => s.mid).filter(Boolean)
  assert.ok(mids.length >= 2)
  for (const t of mids) assert.ok(ENEMIES[t] && ENEMIES[t].scale > 1.3, t)
  let seen = 0
  for (let seed = 1; seed <= 6; seed++)
    for (const [stage, st] of STAGES.entries()) {
      const run = new Run({ seed, char: 'danbi' })
      run.stage = stage
      run.newStage()
      for (const node of run.map.nodes) {
        const room = run.makeRoom(node)
        const list = room.waves.flatMap((w) => w.list).filter((s) => s.mid)
        // never in STAGE 1, an ELITE, a BONUS, the boss room or the first column; in the second
        // only when the third has no plain FIGHT room for it
        if (!st.mid || node.kind !== 'fight' || node.col < 1) assert.equal(list.length, 0)
        if (list.length && node.col === 1)
          assert.ok(!run.map.nodes.some((n) => n.col === 2 && n.kind === 'fight' && run.makeRoom(n).mid))
        if (!list.length) continue
        seen++
        assert.equal(list.length, 1)
        assert.equal(list[0].type, st.mid)
        assert.ok(room.waves.at(-1).list.includes(list[0]), 'the last wave')
        assert.ok(!['horde', 'siege', 'lastcar'].includes(room.mod))
      }
      // once it is down, no room of the stage rolls it again; a resumed run remembers that
      if (!st.mid) continue
      run.mids.push(stage)
      const back = Run.fromJSON(JSON.parse(JSON.stringify(run)))
      assert.deepEqual(back.mids, [stage])
      for (const node of back.map.nodes)
        assert.ok(!back.makeRoom(node).waves.some((w) => w.list.some((s) => s.mid)))
    }
  assert.ok(seen > 10)
  // a save from before the mid-bosses resumes with none down
  const old = JSON.parse(JSON.stringify(new Run({ seed: 1, char: 'danbi' })))
  delete old.mids
  assert.deepEqual(Run.fromJSON(old).mids, [])
})

test('MID BOSS: takes the HUD slot, goes round its three moves with a floor telegraph, pays out and is down for the stage', () => {
  for (const [stage, st] of STAGES.entries()) {
    if (!st.mid) continue
    const w = fightRoom('danbi', stage)
    const p = w.player
    p.x = w.cam.x + 100
    const m = w.spawn({ type: st.mid, elite: true, bounty: true, mid: true, side: 'R', y: p.y })
    assert.ok(m.mid && w.foe === m)
    assert.ok(bodyW(m) > ENEMIES[st.mid].w * 1.3, 'its body is as big as it is drawn')
    const boss = ENEMIES[STAGES[stage].boss]
    assert.ok(m.max < boss.hp * 0.35, `${st.mid} ${m.max} < ${boss.hp}`)
    const ids = new Set(),
      tells = new Set()
    let lowered = false
    for (let n = 0; n < 60 * 40 && ids.size < 3; n++) {
      p.hp = p.max = 999
      if (m.sig) ids.add(m.sig.id)
      for (const h of w.hazards) if (h.from === m || h.kind === 'lane') tells.add(h.kind)
      // the howl waits for it to be hurt
      if (!lowered && n > 60 * 8) {
        m.hp = Math.round(m.max * 0.6)
        lowered = true
      }
      stepN(w, 1)
    }
    assert.equal(ids.size, 3, `${st.mid}: ${[...ids]}`)
    assert.ok(tells.size >= 1, `${st.mid} telegraphs on the floor: ${[...tells]}`)
    const before = w.run.score
    w.kill(m, { dir: 1 })
    assert.ok(w.run.score - before >= 10000)
    assert.ok(w.run.mids.includes(stage))
    assert.equal(w.foe, null)
  }
})

test('MID BOSS: the expert bot clears a mid-boss room', () => {
  const run = new Run({ seed: 3, char: 'taejin' })
  run.stage = 1
  run.newStage()
  const node = run.map.nodes.find((n) => n.kind === 'fight' && run.makeRoom(n).mid)
  assert.ok(node)
  const r = playRoom(run, run.makeRoom(node), new Bot('expert', 3), { maxSeconds: 300 })
  assert.ok(r.cleared)
  assert.deepEqual(run.mids, [1])
})

// ---- the six newer variants: one rule each (data/enemies.js, sim/enemy.js) ----
const variantArena = (type, dx, stage = 3, extra = []) => {
  const run = new Run({ seed: 5 })
  run.stage = stage
  const w = new World(run, { kind: 'fight', stage, seed: 7, waves: [{ list: [] }] })
  w.enemies = []
  const p = w.player
  p.inv = 0
  const add = (t, ox, oy = 0) => {
    const o = spawnEnemy(w, t, p.x + ox, p.y + oy)
    o.st = 'move'
    o.cd = 0
    w.enemies.push(o)
    return o
  }
  const e = add(type, dx)
  for (const [t, ox, oy] of extra) add(t, ox, oy).cd = 9
  return { w, e, p }
}
const kinds = (w, e, n, inp = () => idle) => {
  const seen = []
  for (let i = 0; i < n; i++) {
    w.step(inp(w, i))
    w.sounds.length = 0
    const k = e.st + ':' + e.kind
    if (seen.at(-1) !== k) seen.push(k)
  }
  return seen
}

test('BIG MASK: one slow overhead that knocks you down, no string', () => {
  const { w, e, p } = variantArena('bigmask', 36, 0)
  let down = false
  const seen = kinds(w, e, 110, () => ((down ||= ['down', 'knock'].includes(p.st)), idle))
  assert.equal(seen.filter((k) => k === 'act:melee').length, 1, seen.join(' '))
  assert.ok(down && p.hp < w.b.maxHp)
  assert.ok(ENEMIES.bigmask.atk.tell > ENEMIES.talgwi.atk.tell)
})

test('RED MASK: a hit from the front glances off and is answered with a shove; from behind it lands', () => {
  const front = variantArena('redmask', 30, 2)
  front.e.cd = 9
  front.e.dir = -1 // facing the player
  const hp0 = front.e.hp
  assert.ok(front.w.hit(front.e, { dmg: 20, kind: 'bat' }))
  assert.ok(hp0 - front.e.hp <= 4, 'the jab glanced off')
  assert.ok(kinds(front.w, front.e, 30).includes('tell:shove'))
  const back = variantArena('redmask', 30, 2)
  back.e.dir = 1 // facing away from the player
  back.e.cd = 9
  const b0 = back.e.hp
  back.w.hit(back.e, { dmg: 20, kind: 'bat', dir: 1 })
  assert.ok(b0 - back.e.hp >= 15, 'from behind the hit lands in full')
})

test('AXE CHAIN: the whirl marks its whole reach on the floor first; knocked out of it, the ring goes', () => {
  const { w, e, p } = variantArena('axechain', 40)
  const seen = kinds(w, e, 70)
  assert.ok(seen.includes('tell:sweep') && seen.includes('act:sweep'), seen.join(' '))
  assert.ok(p.hp < w.b.maxHp, 'inside the ring when it fired')
  const out = variantArena('axechain', 40)
  out.p.y = out.e.y + 40 // well outside the ring's depth
  kinds(out.w, out.e, 70)
  assert.equal(out.p.hp, out.w.b.maxHp)
  const cut = variantArena('axechain', 40)
  kinds(cut.w, cut.e, 10)
  const ring = cut.w.hazards.find((h) => h.from === cut.e)
  assert.ok(ring && !ring.fired)
  cut.w.hit(cut.e, { dmg: 1, kind: 'charge', breaks: true, launch: [120, 200] })
  kinds(cut.w, cut.e, 5)
  assert.ok(!cut.w.hazards.includes(ring) || ring.life === 0)
})

test('RAZOR FAN: two dash cuts down her lane, the second aimed at you again', () => {
  const { w, e, p } = variantArena('razorfan', 100)
  let end = null
  const seen = kinds(w, e, 90, () => ((end ??= e.st === 'rec' ? Math.sign(e.x - p.x) : null), idle))
  assert.equal(seen.filter((k) => k === 'act:dash').length, 2, seen.join(' '))
  assert.equal(ENEMIES.razorfan.shot, undefined)
  // from a dash's length out the first cut stops short of you; the second runs through
  assert.equal(end, -1, 'she ended past you')
})

test('SHADE FOX: smoke, then she stands behind you and winds up before the cut', () => {
  const { w, e, p } = variantArena('shadefox', 80)
  e.nextBlink = 0
  let behind = null
  kinds(w, e, 120, () => {
    if (behind == null && e.st === 'tell' && e.kind === 'slash')
      behind = { side: Math.sign(e.x - p.x), back: -p.dir, tell: e.tell }
    return idle
  })
  assert.ok(behind, 'she blinked')
  assert.equal(behind.side, behind.back, 'behind the slugger')
  assert.ok(behind.tell >= 0.2, 'a wind-up to read before the cut')
})

test('PACK LEADER: the howl speeds up the ghosts near it, not the ones across the room', () => {
  const { w, e } = variantArena('packleader', 40, 5, [
    ['wolf', 100, 6],
    ['talgwi', 240, 0],
  ])
  const [, near, far] = w.enemies
  e.nextHowl = 0
  for (let i = 0; i < 90 && !(e.st === 'act' && e.kind === 'howl'); i++) stepN(w, 1)
  assert.equal(e.kind, 'howl')
  assert.ok(near.howled > w.time && e.howled > w.time)
  assert.ok(!(far.howled > w.time))
  // hasted: the cooldown runs faster
  near.cd = 1
  stepN(w, 30)
  assert.ok(near.cd < 0.3, String(near.cd))
})
