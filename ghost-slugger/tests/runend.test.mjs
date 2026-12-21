// How a run starts, ends and comes back: the two saved-run slots (GAME START and DAILY RUN), a tab
// closed on the fall or on CONTINUE, the DAILY best, the MERIT line on GAME OVER, the slugger
// SELECT remembers and the HI-SCORE row a name goes in at. The scenes are bundled once and driven
// without a canvas: update() only.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { UPGRADES, nextPrice, canBuy } from '../src/data/upgrades.js'
import { FEATS, featPrize } from '../src/data/feats.js'
import { PALETTES } from '../src/data/palettes.js'
import { stageClearTally } from '../src/sim/arcade.js'
import { Run } from '../src/sim/run.js'
import { daySeed, dayDate } from '../src/core/util.js'

const mem = {}
globalThis.localStorage = {
  getItem: (k) => mem[k] ?? null,
  setItem: (k, v) => (mem[k] = String(v)),
  removeItem: (k) => delete mem[k],
}
const RUN = 'ghost-slugger.v3.run',
  DAILY = RUN + '.daily'
const wipe = () => Object.keys(mem).forEach((k) => delete mem[k])

const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '../src')
const built = await esbuild.build({
  stdin: {
    contents: `export * as flow from './scenes/flow.js'
      export * as save from './save.js'
      export { Game } from './game.js'
      export { Run } from './sim/run.js'
      export { Fight } from './scenes/fight.js'
      export { Select } from './scenes/select.js'
      export { Title } from './scenes/title.js'
      export { Continue, GameOver, NameEntry, asLeft, gateLine } from './scenes/over.js'
      export { StageClear } from './scenes/reward.js'`,
    resolveDir: dir,
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  write: false,
  logLevel: 'silent',
})
// from a file, not a data: URL: a failed test prints its stack
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-runend-'))
fs.writeFileSync(path.join(tmp, 'scenes.mjs'), built.outputFiles[0].text)
const gs = await import(path.join(tmp, 'scenes.mjs'))
fs.rmSync(tmp, { recursive: true })
const { flow, save } = gs

// a cabinet with no screen and no speaker, on whatever the storage holds (so a new one is a
// reload); every wipe is a cut
function cabinet() {
  const input = { pressed: {}, held: {}, typed: [], any: false, pointer: null, lastDevice: 'key' }
  Object.assign(input, { poll() {}, clear() {}, frame: () => ({}) })
  const chip = { setVolumes() {}, ensure() {}, play() {}, stop() {}, sfx() {} }
  const game = new gs.Game({ input, chip })
  game.go = game.swap
  game.press = (b) => {
    Object.assign(input, { pressed: { [b]: true }, any: true })
    game.scene.update(game)
    Object.assign(input, { pressed: {}, any: false })
  }
  game.tick = (n) => {
    for (let i = 0; i < n; i++) game.scene.update(game)
  }
  return game
}
const street = (game, o = {}) => {
  const run = new gs.Run({ arcade: true, char: 'danbi', seed: 5, settings: game.settings, ...o })
  const fight = new gs.Fight(run, run.map.nodes[0], { ready: false })
  game.go(fight)
  return fight
}
const fell = (fight, lives = 0) => {
  const p = fight.w.player
  fight.run.lives = lives
  p.hp = 0
  p.dying = true
  p.launch(-1, 150, 210)
}

test('GAME START and DAILY RUN are kept in a slot each, and one never empties the other', () => {
  wipe()
  const game = cabinet()
  street(game).run.score = 4321
  game.scene.checkpoint(game)
  flow.newRun(game, { char: 'sori', daily: true })
  street(game, { char: 'sori', daily: true, seed: daySeed() * 7 + 1 })
  assert.equal(save.loadRun().run.score, 4321)
  assert.equal(save.loadRun().run.char, 'danbi')
  assert.equal(save.loadRun(true).run.char, 'sori')
  const title = new gs.Title({ menu: true })
  game.go(title)
  const rows = title.menu.items.filter((it) => !it.hidden)
  assert.deepEqual(
    rows.slice(0, 3).map((it) => it.label),
    ['RESUME RUN', 'RESUME DAILY', 'GAME START']
  )
  assert.ok(!rows.some((it) => it.label === 'DAILY RUN'), "today's is the one to resume")
  flow.resumeRun(game, true)
  assert.equal(game.scene.run.char, 'sori')
  flow.gameOver(game, game.scene.run)
  assert.equal(save.loadRun(true), null)
  flow.resumeRun(game)
  assert.equal(game.scene.run.score, 4321)
  save.clearRun()
  assert.equal(save.loadRun(), null)
})

test("a DAILY RUN of another day can be finished, and says so before today's takes its slot", () => {
  wipe()
  const game = cabinet()
  street(game, { daily: true, seed: 20261220 * 7 + 1 })
  const title = new gs.Title({ menu: true })
  game.go(title)
  const row = (l) => title.menu.items.find((it) => it.label === l)
  assert.equal(row('RESUME DAILY').hidden, false)
  assert.match(row('RESUME DAILY').sub, /^12\.20 · STAGE 1/)
  assert.equal(row('DAILY RUN').hidden, false)
  assert.ok(row('DAILY RUN').warn && row('DAILY RUN').confirmTap)
  assert.match(row('DAILY RUN').sub, /12\.20/)
  assert.ok(!row('GAME START').warn, 'GAME START does not touch it')
  const select = new gs.Select({ daily: true })
  game.go(select)
  assert.equal(select.stale, 20261220)
})

test('a 7.0 save: its one slot opens as it was, and a DAILY RUN in it moves to its own', () => {
  for (const daily of [false, true]) {
    wipe()
    const game = cabinet()
    const { run } = street(game, { daily, seed: (daily ? 20261222 : 3) * 7 + 1 })
    const raw = mem[daily ? DAILY : RUN]
    wipe()
    mem[RUN] = raw // 7.0 wrote either kind here
    assert.equal(!!save.loadRun(), !daily)
    assert.equal(!!save.loadRun(true), daily)
    flow.resumeRun(game, daily)
    assert.equal(game.scene.run.seed, run.seed)
    if (daily) assert.equal(mem[RUN], undefined)
  }
  // a profile with none of the new fields
  wipe()
  mem['ghost-slugger.v3'] = JSON.stringify({ soul: 40, runs: 9, daily: null })
  const game = cabinet()
  assert.deepEqual([game.save.daily, game.save.lastChar], [{}, null])
  game.go(new gs.Select())
  assert.equal(game.scene.i, 0)
})

test('a damaged run never sticks: the title says RUN DATA LOST, a damaged street starts over', () => {
  wipe()
  const game = cabinet()
  street(game)
  const good = JSON.parse(mem[RUN])
  mem[RUN] = '{"v":1,"run":{'
  assert.equal(save.loadRun(), null)
  mem[RUN] = JSON.stringify({ ...good, run: {} })
  assert.equal(save.loadRun(), null)
  mem[RUN] = JSON.stringify({ ...good, run: { ...good.run, map: undefined } })
  flow.resumeRun(game)
  assert.ok(game.scene.lost)
  assert.equal(mem[RUN], undefined)
  mem[RUN] = JSON.stringify({ ...good, at: { s: 'street', snapshot: { v: 1, records: [] } } })
  flow.resumeRun(game)
  assert.equal(game.scene.run.hp, good.run.hp)
  assert.ok(game.scene.w.player.hp > 0)
})

test('RESUME RUN holds the street on READY, whatever was going on in it', () => {
  wipe()
  const game = cabinet()
  const fight = street(game)
  game.tick(150)
  assert.equal(fight.w.phase, 'fight')
  fight.checkpoint(game)
  flow.resumeRun(game)
  const { scene } = game
  const at = scene.w.frames
  assert.equal(scene.ready, 0)
  game.tick(80)
  assert.equal(scene.w.frames, at, 'nothing moves')
  game.press('right')
  assert.equal(scene.ready, -1)
  game.tick(5)
  assert.equal(scene.w.frames, at + 5)
  // and by itself after a second and a half
  flow.resumeRun(game)
  game.tick(95)
  assert.ok(game.scene.w.frames > at)
})

test('closing the tab takes no death back: the fall, CONTINUE and the coin all come back', () => {
  wipe()
  let game = cabinet()
  let fight = street(game)
  game.tick(150)
  const foes = fight.w.enemies.length
  // a life lost: the tab closes in mid air
  fell(fight, 1)
  game.tick(5)
  fight.checkpoint(game)
  game = cabinet()
  flow.resumeRun(game)
  game.press('right')
  assert.ok(game.scene.w.player.dying)
  game.tick(200)
  assert.deepEqual([game.scene.run.lives, game.scene.w.player.hp > 0], [0, true])
  // the last one: the tab closes on the count
  fight = game.scene
  fell(fight)
  while (!(game.scene instanceof gs.Continue)) game.tick(1)
  assert.equal(JSON.parse(mem[RUN]).at.s, 'continue')
  game = cabinet()
  game.go(new gs.Title({ menu: true }))
  assert.match(game.scene.menu.items[0].sub, /CONTINUE\?/)
  flow.resumeRun(game)
  assert.ok(game.scene instanceof gs.Continue)
  assert.equal(game.scene.run.continues, 0)
  assert.ok(game.scene.fight.w.enemies.length >= Math.min(1, foes), 'over the same street')
  game.tick(40)
  game.press('ok')
  assert.ok(game.scene instanceof gs.Fight)
  assert.equal(game.scene.ready, -1, 'the coin goes straight back in')
  assert.equal(game.scene.run.continues, 1)
  assert.equal(JSON.parse(mem[RUN]).at.s, 'street')
  game = cabinet()
  flow.resumeRun(game)
  assert.equal(game.scene.run.continues, 1)
  // a snapshot that will not open still asks for the coin
  const d = JSON.parse(mem[RUN])
  mem[RUN] = JSON.stringify({ ...d, run: { ...d.run, hp: 0, lives: 0 }, at: { s: 'continue', snapshot: 5 } })
  flow.resumeRun(game)
  assert.ok(game.scene instanceof gs.Continue)
  assert.equal(game.scene.run.continues, 1)
})

test('GAME OVER keeps the street the run ended on, from PAUSE or from CONTINUE', () => {
  wipe()
  const game = cabinet()
  for (const count of [false, true]) {
    const fight = street(game)
    if (count) flow.continueScreen(game, fight)
    flow.gameOver(game, fight.run)
    assert.equal(game.scene.w, fight.w)
  }
  // and none at all rather than somebody else's
  street(game)
  flow.gameOver(game, new gs.Run({ arcade: true, seed: 9 }))
  assert.equal(game.scene.w, null)
})

test('the street behind GAME OVER asks nothing of the player, and is left as it was', () => {
  wipe()
  const game = cabinet()
  const w = street(game).w
  // GIVE UP from PAUSE with the way on open, a pitch coming back, two charms on offer and a blow due
  w.phase = 'go'
  w.boss = { mv: { strike: {} } }
  w.belt.orb = { phase: 'back' }
  w.belt.hunt = { target: null }
  w.pickups = [{ kind: 'seal', pair: 1 }, { kind: 'seal', pair: 1 }, { kind: 'coins' }]
  w.hazards = [{ kind: 'flame' }, { kind: 'lane' }, { kind: 'slam' }]
  w.shots = [{ kind: 'yagwang' }, { kind: 'yeop' }]
  w.fx = [{ type: 'smear' }]
  w.slow = 0.3
  w.player.st = 'walk'
  const own = { ...w },
    lists = JSON.stringify([w.belt.orb, w.belt.hunt, w.pickups, w.hazards, w.shots, w.fx])
  const v = gs.asLeft(w, { x: 7, y: 0 })
  assert.deepEqual(
    [v.phase === 'go', v.boss, v.belt.orb, v.belt.hunt, v.player.st],
    [false, null, null, null, 'out']
  )
  assert.deepEqual([v.cam.x, v.belt.index, v.player.x], [7, w.belt.index, w.player.x])
  assert.deepEqual(
    [v.pickups, v.hazards, v.shots].map((l) => l.map((k) => k.kind)),
    [['coins'], ['flame'], ['yeop']]
  )
  assert.deepEqual([v.fx, v.slow], [[], 0])
  for (const k of Object.keys(own)) assert.equal(w[k], own[k], k)
  assert.equal(w.player.st, 'walk')
  assert.equal(JSON.stringify([w.belt.orb, w.belt.hunt, w.pickups, w.hazards, w.shots, w.fx]), lists)
})

test('GAME OVER: START goes to SELECT on the last slugger, BACK to the title', () => {
  wipe()
  const game = cabinet()
  game.go(new gs.Select())
  assert.equal(game.scene.i, 0)
  game.press('right')
  game.press('right')
  game.press('ok')
  assert.equal(game.save.lastChar, 'sori')
  for (const daily of [false, true]) {
    const run = new gs.Run({ arcade: true, daily, seed: daySeed() * 7 + 1 })
    flow.gameOver(game, run)
    assert.ok(game.scene instanceof gs.GameOver)
    game.press('ok')
    assert.ok(game.scene instanceof gs.GameOver, 'a key still down from the fight ends nothing')
    game.tick(100)
    game.press('ok')
    assert.ok(game.scene instanceof gs.Select)
    assert.deepEqual([game.scene.i, game.scene.daily], [2, daily])
  }
  flow.gameOver(game, new gs.Run({ arcade: true, seed: 9 }))
  game.tick(100)
  game.press('back')
  assert.deepEqual([game.scene instanceof gs.Title, game.scene.mode], [true, 'menu'])
})

test('the DAILY best: kept a day at a time, a lower score leaves it, a clear is ALL', () => {
  wipe()
  const game = cabinet()
  const play = (score, won) => {
    const run = new gs.Run({ arcade: true, daily: true, seed: 20261222 * 7 + 1 })
    run.score = score
    flow.finalize(game, run, won)
    return run.dayBest
  }
  assert.equal(play(0), false, 'given up at once: nothing to celebrate')
  assert.deepEqual(game.save.daily, {})
  assert.equal(play(41044), true)
  assert.equal(play(30000), false)
  assert.deepEqual(game.save.daily, { 20261222: { score: 41044, stage: 1 } })
  assert.equal(play(500000, true), true)
  assert.equal(game.save.daily[20261222].stage, 7)
  assert.equal(game.save.pendingHi, undefined, 'a DAILY score stays off HI-SCORE')
  assert.equal(dayDate(20261222), '2026.12.22')
  assert.equal(dayDate(20261222, false), '12.22')
})

test('initials, then the HI-SCORE table on the row they went in at, then the menu', () => {
  wipe()
  const game = cabinet()
  const run = new gs.Run({ arcade: true, char: 'sori' })
  run.score = 123456
  flow.gameOver(game, run)
  game.tick(100)
  game.press('ok')
  assert.ok(game.scene instanceof gs.NameEntry)
  for (let i = 0; i < 3; i++) game.press('ok')
  game.tick(80)
  assert.deepEqual([game.scene.beat, game.scene.mode, game.scene.mine], ['scores', 'attract', 3])
  assert.equal(game.save.hi[3].score, 123456)
  game.tick(230)
  assert.equal(game.scene.mode, 'attract')
  game.tick(20)
  assert.equal(game.scene.mode, 'menu')
})

test('CONTINUE says nothing of a GATE before the first clear, then how the next one opens', () => {
  const at = (gate, continues, save) => gs.gateLine({ gate, continues }, save)?.[0] ?? null
  assert.equal(at(0, 0, { clears: 0, gateMax: 0 }), null)
  const vet = { clears: 1, gateMax: 0 }
  assert.equal(at(0, 0, vet), 'GATE 1 OPENS  ·  2 CONTINUES OR FEWER')
  assert.equal(at(0, 1, vet), 'GATE 1 OPENS  ·  2 CONTINUES OR FEWER')
  assert.equal(at(0, 2, vet), 'GATE 1 CLOSES')
  assert.equal(at(0, 3, vet), null)
  assert.equal(at(8, 0, { clears: 9, gateMax: 8 }), 'GATE 9 CLOSES')
  assert.equal(at(0, 0, { clears: 1, gateMax: 1 }), null)
})

test('GAME OVER names the cheapest thing DOJO has on open sale', () => {
  const save = { dojo: {}, gateMax: 0 }
  assert.deepEqual(nextPrice(save), { en: 'VITALITY', cost: 60 })
  save.dojo.vit = 1
  assert.deepEqual(nextPrice(save), { en: 'SPIRIT', cost: 60 })
  // every row bought or behind a GATE: a 2P colour, at the price of the next one
  for (const u of UPGRADES) while (canBuy(save, u) === true) save.dojo[u.id] = (save.dojo[u.id] || 0) + 1
  assert.deepEqual(nextPrice(save), { en: 'COLOR', cost: 500 })
  save.colors = { 'danbi.blue': 1 }
  assert.equal(nextPrice(save).cost, 800)
  // and nothing at all once every colour is bought too
  for (const [id, P] of Object.entries(PALETTES)) for (const sw of P.swaps) save.colors[id + '.' + sw.id] = 1
  assert.equal(nextPrice(save), null)
  // SCOUT has nothing to sell once the feats hold nothing back
  save.dojo.scout = 0
  assert.equal(nextPrice(save).en, 'SCOUT')
  assert.equal(nextPrice(save, 0), null)
  for (const f of FEATS) assert.match(featPrize(f), /^(CHARM|DUO|TREASURE|EVENT|TITLE) \S/)
})

test('the stage tally lists what was paid: BOSS TIME by name, no row worth nothing', () => {
  const w = { stats: { noHit: false, deaths: 0 }, time: 304, bossStart: 0, boss: { def: { pts: 5000 } } }
  const run = new Run({ arcade: true, seed: 5 })
  const slow = stageClearTally(run, w)
  assert.deepEqual(
    slow.lines.map(([k]) => k),
    ['BOSS', 'BOSS TIME', 'NO DAMAGE', 'HP BONUS', 'RANK B BONUS']
  )
  const clear = new gs.StageClear(run, null, { ...slow, feats: [] })
  assert.deepEqual(
    clear.lines.map(([k]) => k),
    ['BOSS', 'HP BONUS', 'RANK B BONUS']
  )
  assert.equal(
    clear.lines.reduce((a, [, v]) => a + v, 0),
    slow.total
  )
  assert.ok(stageClearTally(run, { ...w, time: 42 }).lines[1][1] > 0)
})
