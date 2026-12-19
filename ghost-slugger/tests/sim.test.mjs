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
  run.addScore(149999)
  assert.equal(run.lives, lives)
  run.addScore(2)
  assert.equal(run.lives, lives + 1)
  run.addScore(350000)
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
  run.addScore(140000) // 210,000 on the table at GATE 5
  assert.equal(run.score, 210000)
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
  assert.equal(comboBank(500), 20000)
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

// the moves a bot starts over one night, by ATTACKS name, plus the states and RUN starts
function census(skill, seed, char = 'danbi') {
  const ids = new Map(Object.entries(ATTACKS).map(([k, v]) => [v, k]))
  const c = {}
  const add = (k) => (c[k] = (c[k] || 0) + 1)
  const orig = World.prototype.step
  World.prototype.step = function (inp) {
    const p = this.player
    const atk0 = p.atk,
      st0 = p.st,
      run0 = p.running
    orig.call(this, inp)
    if (p.atk && p.atk !== atk0) {
      add(ids.get(p.atk) || (p.atk.kind === 'throw' ? 'throw' : 'other'))
      if (p.sweet) add('sweet')
    }
    if (p.st !== st0 && ['airatk', 'airswing', 'grab'].includes(p.st)) add(p.st)
    if (p.running && !run0) add('run')
  }
  try {
    playRun({ skill, seed, char })
  } finally {
    World.prototype.step = orig
  }
  return c
}

test('bots play the whole moveset, and a better bot charges more and hits the SWEET SPOT more', () => {
  const nov = census('novice', 4)
  const exp = census('expert', 4)
  for (const k of ['c2', 'sweet', 'run', 'slide', 'airatk', 'grab'])
    assert.ok(exp[k] >= 2, 'expert ' + k + ' ' + exp[k])
  assert.ok(exp.c2 > nov.c2 * 1.5, `charges ${nov.c2} -> ${exp.c2}`)
  assert.ok((exp.sweet || 0) > (nov.sweet || 0) * 2, `sweet ${nov.sweet} -> ${exp.sweet}`)
  // Taejin's own moves: the knee off a run, the second swing in the air
  const tj = census('expert', 4, 'taejin')
  assert.ok(tj.knee >= 2 && tj.airswing >= 2, JSON.stringify(tj))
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

test('2P colours: only the band is dyed, saves without them load, prices climb', () => {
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
