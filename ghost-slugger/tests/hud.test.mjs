// The fight HUD's rules, read without a canvas (view/hudplan.js): how many readouts a busy frame
// carries, what takes the strip's one line, the kit pops, the READY hold and the school names.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { Bot } from '../src/sim/bot.js'
import { blankFrame } from '../src/core/input.js'
import {
  HUD_KEYS,
  hudOn,
  readouts,
  stripLine,
  dangerCue,
  trialLine,
  kitPop,
  isLoot,
  KIT_LIFE,
  readyStep,
  READY_HOLD,
} from '../src/view/hudplan.js'
import { SCHOOLS, CHARMS, DUOS } from '../src/data/charms.js'
import { SEAMS, SEAM_IDS } from '../src/data/seams.js'
import { RELICS } from '../src/data/relics.js'

function street(o = {}) {
  const run = new Run({ seed: o.seed ?? 3, char: o.char || 'danbi', arcade: true, stage: o.stage ?? 1 })
  const w = new StreetWorld(run)
  return { run, w }
}

test('a run without a hud field shows every widget; a teaching run can hide one', () => {
  const { run } = street()
  for (const k of HUD_KEYS) assert.equal(hudOn(run, k), true, k)
  run.hud = { ball: false }
  assert.equal(hudOn(run, 'ball'), false)
  assert.equal(hudOn(run, 'sp'), true)
  assert.equal(hudOn(null, 'ball'), true)
})

test('a street fight frame carries eight to ten readouts, and no charm, coin, card or route row', () => {
  // 7.0 drew a median of 17 here (portrait, HP and its numbers, SP, dodge pips, four charms,
  // coins, the ball, the strip, the route bar, STAGE, the enemy and its HP, cards, HITS with its
  // multiplier and bank)
  for (const char of ['danbi', 'taejin', 'sori', 'gangsoe']) {
    const { run, w } = street({ char, seed: 5 })
    const bot = new Bot('average', 7)
    const counts = []
    for (let f = 0; f < 60 * 40 && !w.result; f++) {
      w.step(bot.frame(w))
      w.sounds.length = 0
      if (w.phase !== 'fight' || w.arena) continue
      const list = readouts(w, run, { line: true, kit: !!kitPop(w, run) })
      counts.push(list.length)
      for (const gone of ['charms', 'coins', 'cards', 'route', 'hp numbers', 'multiplier'])
        assert.ok(!list.includes(gone), gone)
    }
    counts.sort((a, b) => a - b)
    const at = (q) => counts[Math.floor(q * (counts.length - 1))]
    assert.ok(counts.length > 600, char + ' fought ' + counts.length)
    assert.ok(at(0.5) <= 10, char + ' median ' + at(0.5))
    assert.ok(at(0.9) <= 11, char + ' p90 ' + at(0.9))
    assert.ok(counts.at(-1) <= 13, char + ' peak ' + counts.at(-1))
  }
})

test('the hidden ball gauge drops out of the readouts', () => {
  const { run, w } = street()
  w.step(blankFrame())
  assert.ok(readouts(w, run).includes('ball'))
  run.hud = { ball: false }
  assert.ok(!readouts(w, run).includes('ball'))
})

test("an enemy's wind-up takes the strip from the ball's call", () => {
  const { w } = street()
  w.phase = 'fight'
  const line = stripLine(w, { danger: '반짝일 때 반격  Z', ball: '마름모 위에서  금빛에 Z' })
  assert.deepEqual(line, { text: '반짝일 때 반격  Z', kind: 'danger' })
  assert.equal(stripLine(w, { ball: '마름모 위에서  금빛에 Z' }).kind, 'ball')
  // the boss WARNING outranks both
  w.belt.warning = 1
  assert.equal(stripLine(w, { danger: 'x', ball: 'y' }).kind, 'warning')
})

test('dangerCue names a parrying foe on screen', () => {
  const { w } = street()
  w.phase = 'fight'
  const e = { kind: 'parry', st: 'tell', dead: false, x: w.cam.x + 200 }
  w.enemies = [e]
  assert.match(dangerCue(w, 'Z'), /반격/)
  e.st = 'move'
  assert.equal(dangerCue(w, 'Z'), undefined)
})

test("a landing's objective stays up: it no longer blinks off every seven seconds", () => {
  const { w } = street()
  w.phase = 'fight'
  w.trial = { kind: 'jar', t: 0, tally: 1, won: false }
  const seen = new Set()
  for (let t = 0; t < 14; t += 0.25) {
    w.trial.t = t
    seen.add(trialLine(w) ?? null)
  }
  assert.equal(seen.size, 1)
  assert.ok(!seen.has(null))
  w.trial.won = true
  assert.equal(trialLine(w), undefined)
})

test('a new charm pops in the kit slot for a moment, and its receipt never takes the strip', () => {
  const { run, w } = street()
  w.time = 10
  assert.equal(kitPop(w, run), null)
  w.time = 11
  run.take(run.offers('fire')[0])
  w.belt.receipt = { text: 'FLAME BAT', t: w.time }
  const pop = kitPop(w, run)
  assert.equal(pop.kind, 'charm')
  assert.ok(isLoot(w, run, w.belt.receipt))
  assert.equal(stripLine(w, { receipt: isLoot(w, run, w.belt.receipt) ? null : w.belt.receipt }), null)
  // a hint the street puts up later is not loot and does take the line
  w.time = 13
  const hint = { text: '공을 쳐서 적에게', t: w.time }
  assert.ok(!isLoot(w, run, hint))
  w.time = 11 + KIT_LIFE.charm + 0.1
  assert.equal(kitPop(w, run), null)
})

test('coins pop when they come in, not when the auto-heal spends them', () => {
  const { run, w } = street()
  w.time = 5
  kitPop(w, run)
  run.coins += 12
  assert.equal(kitPop(w, run).kind, 'coin')
  w.time = 5 + KIT_LIFE.coin + 0.1
  assert.equal(kitPop(w, run), null)
  run.coins -= 120
  assert.equal(kitPop(w, run), null)
})

test('READY holds the street until a press, a bot or 1.5 s', () => {
  let t = 0,
    n = 0
  while (t >= 0) {
    t = readyStep(t)
    n++
  }
  assert.equal(n, Math.round(READY_HOLD * 60))
  assert.equal(readyStep(0.2, { pressed: true }), -1)
  assert.equal(readyStep(0, { bot: true }), -1)
  assert.equal(readyStep(0, { phase: 'fight' }), -1)
  assert.equal(readyStep(-1), -1)
})

test('no enemy stands within 150 px of the batter before FIGHT on stages 2-6', () => {
  for (let stage = 1; stage < 6; stage++)
    for (const seed of [1, 2, 3]) {
      const { w } = street({ stage, seed })
      const p = w.player
      while (w.phase === 'intro') {
        w.step(blankFrame())
        w.sounds.length = 0
        for (const e of w.enemies)
          if (!e.dead && !e.ally) assert.ok(Math.abs(e.x - p.x) >= 150, stage + ':' + seed)
      }
    }
})

test('each school has one English name, shared by its ball colour', () => {
  const names = Object.values(SCHOOLS).map((s) => s.en)
  assert.equal(new Set(names).size, names.length)
  for (const id of SEAM_IDS) assert.equal(SEAMS[id].name, SCHOOLS[id].en, id)
  for (const n of names) assert.match(n, /^[A-Z]+$/)
})

test('no charm is named after a school or a ball colour, and no text says 기력 for SP', () => {
  const taken = new Set([...Object.values(SCHOOLS).map((s) => s.en), ...SEAM_IDS.map((id) => SEAMS[id].name)])
  for (const c of [...CHARMS, ...DUOS]) {
    assert.ok(!taken.has(c.name) && !taken.has(c.en), c.id)
    for (const s of Object.values(SEAMS)) assert.notEqual(c.name, s.name, c.id)
  }
  const said = [
    ...CHARMS.flatMap((c) => [c.field, c.desc(c.v[0])]),
    ...DUOS.map((d) => d.desc),
    ...RELICS.flatMap((r) => [r.desc, r.street]),
  ]
  for (const s of said.filter(Boolean)) assert.ok(!s.includes('기력'), s)
})
