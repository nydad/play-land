// The fight HUD's rules, read without a canvas (view/hudplan.js): how many readouts a busy frame
// carries, what takes the strip's one line, the kit pops, the READY hold and the school names.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { Bot } from '../src/sim/bot.js'
import { blankFrame } from '../src/core/input.js'
import {
  NAME_Y,
  BAR_Y,
  HUD_KEYS,
  hudOn,
  readouts,
  stripLine,
  stripCues,
  stripBusy,
  dangerCue,
  tellUp,
  trialLine,
  kitPop,
  isLoot,
  KIT_LIFE,
  WIDGETS,
  readyStep,
  READY_HOLD,
} from '../src/view/hudplan.js'
import { SCHOOLS, CHARMS, DUOS } from '../src/data/charms.js'
import { SEAMS, SEAM_IDS } from '../src/data/seams.js'
import { RELICS } from '../src/data/relics.js'
import { ENEMIES } from '../src/data/enemies.js'
import { CHARACTERS } from '../src/data/characters.js'
import { PORTRAITS, SLUGGERS } from '../src/data/portraits.js'
import fs from 'node:fs'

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
  // multiplier and bank). drawHud draws a widget only when readouts() lists it, so the list is the
  // HUD; none of the old rows is a widget it can draw.
  for (const gone of ['charms', 'coins', 'cards', 'route', 'hp numbers', 'multiplier', 'bank preview'])
    assert.ok(!WIDGETS.includes(gone), gone)
  for (const char of ['danbi', 'taejin', 'sori', 'gangsoe']) {
    // three nights pooled: where one of them goes moves the count by itself
    const counts = []
    for (const seed of [3, 4, 5]) {
      const { run, w } = street({ char, seed })
      const bot = new Bot('average', 7)
      for (let f = 0; f < 60 * 40 && !w.result; f++) {
        w.step(bot.frame(w))
        w.sounds.length = 0
        if (w.phase !== 'fight' || w.arena) continue
        const list = readouts(w, run, { line: true, kit: !!kitPop(w, run) })
        counts.push(list.length)
        for (const it of list) assert.ok(WIDGETS.includes(it), it)
        assert.equal(new Set(list).size, list.length)
      }
    }
    counts.sort((a, b) => a - b)
    const at = (q) => counts[Math.floor(q * (counts.length - 1))]
    assert.ok(counts.length > 1800, char + ' fought ' + counts.length)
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
  const line = stripLine(w, { danger: 'COUNTER  ·  Z ON FLASH', ball: '마름모 위에서  금빛에 Z' })
  assert.deepEqual(line, { text: 'COUNTER  ·  Z ON FLASH', kind: 'danger' })
  assert.equal(stripLine(w, { ball: '마름모 위에서  금빛에 Z' }).kind, 'ball')
  // the boss WARNING outranks both
  w.belt.warning = 1
  assert.equal(stripLine(w, { danger: 'x', ball: 'y' }).kind, 'warning')
})

test('a wind-up is named until the batter has answered two of its kind in reach, unhurt', () => {
  const { w } = street()
  w.phase = 'fight'
  w.time = 1
  const p = w.player
  const e = { kind: 'parry', st: 'move', dead: false, x: w.cam.x + 200, y: p.y, hp: 50 }
  w.enemies = [e]
  const windUp = (hurt, far = false) => {
    p.x = far ? e.x - 300 : e.x - 60
    w.time += 1
    e.st = 'tell'
    const named = dangerCue(w, 'Z')
    // the danger wins the strip over the ball's call while it is named
    if (named) assert.equal(stripLine(w, { ...stripCues(w), ball: '마름모 위에서  금빛에 Z' }).kind, 'danger')
    w.time += 0.5
    e.st = 'act'
    if (hurt) p.hp -= 10
    dangerCue(w, 'Z')
    w.time += 0.5
    e.st = 'move'
    assert.equal(dangerCue(w, 'Z'), undefined)
    return named
  }
  // hits taken never count: four wind-ups that land are all named
  for (let n = 0; n < 4; n++) assert.match(windUp(true), /COUNTER/, 'hurt ' + n)
  // a wind-up across the screen is no answer
  for (let n = 0; n < 3; n++) assert.match(windUp(false, true), /COUNTER/, 'far ' + n)
  // two clean ones in reach are named, then the tell speaks for itself
  assert.match(windUp(false), /COUNTER/)
  assert.match(windUp(false), /COUNTER/)
  assert.equal(windUp(false), undefined)
  e.st = 'tell'
  w.time += 1
  assert.ok(tellUp(w))
})

test('a wind-up on screen keeps the ball call and the footwork hint off, even unnamed', () => {
  const { w, run } = street()
  w.phase = 'fight'
  // the pike goes quiet once the run has turned a spear back, but its wind-up still holds the line
  run.tally.spearReturns = 1
  w.belt.receipt = null
  w.trial = null
  w.enemies = [{ kind: 'pike', st: 'tell', dead: false, x: w.cam.x + 200 }]
  assert.equal(dangerCue(w, 'Z'), undefined)
  assert.ok(tellUp(w))
  const cues = stripCues(w)
  assert.equal(stripLine(w, { ...cues, ball: '마름모 위에서  금빛에 Z', footwork: '↑↓ 줄 맞추기' }), null)
  assert.ok(stripBusy(w))
  w.enemies[0].st = 'move'
  assert.ok(!tellUp(w))
  assert.equal(stripLine(w, { ...stripCues(w), ball: '마름모 위에서  금빛에 Z' }).kind, 'ball')
  assert.ok(!stripBusy(w))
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
  w.phase = 'fight'
  w.time = 10
  assert.equal(kitPop(w, run), null)
  w.time = 11
  const c = run.offers('fire')[0]
  run.take(c)
  const pop = kitPop(w, run)
  assert.equal(pop.kind, 'charm')
  assert.equal(pop.id, c.id)
  // the receipt the street puts up (sim/street-loot.js): the charm's name, with its LV once owned
  w.belt.receipt = { text: CHARMS.find((x) => x.id === c.id).name + '  LV2', t: w.time }
  assert.ok(isLoot(w.belt.receipt))
  assert.equal(stripCues(w).receipt, null)
  assert.equal(stripLine(w, stripCues(w)), null)
  // a hint the street puts up later is not loot and does take the line
  w.time = 13
  w.belt.receipt = { text: '공을 쳐서 적에게', t: w.time }
  assert.ok(!isLoot(w.belt.receipt))
  assert.equal(stripLine(w, stripCues(w)).text, '공을 쳐서 적에게')
  w.time = 11 + KIT_LIFE.charm + 0.1
  assert.equal(kitPop(w, run), null)
})

test('loot put up late or with no charm (a bypass, a treasure, a duo, the ball) stays off the strip', () => {
  // a gift taken mid-bypass comes up to 1.45 s after its pop (sim/street-loot.js nextReceipt), and
  // a treasure or a duo changes no charm: the receipt's words decide, not its timing
  for (const r of RELICS) assert.ok(isLoot({ text: r.name, t: 0 }), r.id)
  for (const d of DUOS) assert.ok(isLoot({ text: d.name, t: 0 }), d.id)
  for (const c of CHARMS) assert.ok(isLoot({ text: c.name + '  LV3', t: 0 }), c.id)
  for (const id of SEAM_IDS) {
    // the fork's receipts (sim/fork.js notice)
    assert.ok(isLoot({ text: 'CROWN HUNT  ' + SEAMS[id].name + ' LV2', t: 0 }), id)
    assert.ok(isLoot({ text: 'REST  ' + SEAMS[id].name + ' 각성', t: 0 }), id)
  }
  for (const text of [
    '공을 쳐서 적에게',
    '외눈깨비를 쫓아라',
    'CROWN LOST',
    '포차를 지켰다',
    '제웅을 쳐서 궁수에게',
  ])
    assert.ok(!isLoot({ text, t: 0 }), text)
  // a treasure and a duo pop in the kit slot instead
  const { run, w } = street()
  w.time = 4
  kitPop(w, run)
  run.relics.push(RELICS[0].id)
  assert.deepEqual([kitPop(w, run).kind, kitPop(w, run).id], ['relic', RELICS[0].id])
  w.time = 4 + KIT_LIFE.relic + 0.1
  assert.equal(kitPop(w, run), null)
  run.duos.push(DUOS[0].id)
  assert.deepEqual([kitPop(w, run).kind, kitPop(w, run).id], ['duo', DUOS[0].id])
  // a duo lost to a swapped charm is not news
  w.time += KIT_LIFE.duo + 0.1
  kitPop(w, run)
  run.duos.length = 0
  assert.equal(kitPop(w, run), null)
})

test('on the street, no loot receipt reaches the strip (bot runs, deferred receipts included)', () => {
  const names = new Set([...CHARMS, ...DUOS, ...RELICS].map((c) => c.name))
  let loot = 0
  for (const char of ['danbi', 'sori'])
    for (let stage = 0; stage < 6; stage += 2) {
      const { run, w } = street({ char, stage, seed: 21 })
      const bot = new Bot('average', 21)
      let last = null
      for (let f = 0; f < 60 * 120 && !w.result && w.player.st !== 'dead'; f++) {
        w.step(bot.frame(w))
        w.sounds.length = 0
        kitPop(w, run)
        const r = w.belt.receipt
        if (!r || r === last) continue
        last = r
        if (!names.has(r.text.replace(/\s+LV\d+$/, ''))) continue
        loot++
        assert.equal(stripCues(w).receipt, null, r.text)
      }
    }
  assert.ok(loot > 0, 'the bots picked up no loot at all')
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

// On stages 2-6 nobody is spawned during the intro at all, so this guards a future spawn change;
// it says nothing about the first seconds after FIGHT (the next test).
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

// The first seconds after FIGHT, with the batter standing still. READY holds the world before
// the intro, not after it, so this is the spawn's business (sim/street.js), not the HUD's.
function afterFight(stage, seed) {
  const { w } = street({ stage, seed })
  const p = w.player
  const hp0 = p.hp
  let fight = null,
    near = null,
    hurt = null
  for (let f = 0; f < 60 * 6 && hurt == null; f++) {
    w.step(blankFrame())
    w.sounds.length = 0
    if (fight == null && w.phase === 'fight') fight = w.time
    if (fight == null) continue
    if (near == null && w.enemies.some((e) => !e.dead && !e.ally && Math.abs(e.x - p.x) < 150))
      near = w.time - fight
    if (p.hp < hp0) hurt = w.time - fight
  }
  return { near, hurt }
}
test('no hit lands on a standing batter in the first second after FIGHT', () => {
  for (let stage = 0; stage < 6; stage++)
    for (const seed of [1, 2, 3]) {
      const { hurt } = afterFight(stage, seed)
      assert.ok(hurt == null || hurt >= 1, 'S' + (stage + 1) + ':' + seed + ' hurt at ' + hurt)
    }
})
// Nobody within 150 px for the first second after FIGHT on stages 2-6, and no hit before 1.5 s:
// the district's first squad walks in from ahead without the sprint (sim/street.js nextWave).
test('stages 2-6 give a standing batter a second of room after FIGHT', () => {
  for (let stage = 1; stage < 6; stage++)
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { near, hurt } = afterFight(stage, seed)
      assert.ok(near == null || near >= 1, 'S' + (stage + 1) + ':' + seed + ' near at ' + near)
      assert.ok(hurt == null || hurt >= 1.5, 'S' + (stage + 1) + ':' + seed + ' hurt at ' + hurt)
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

// (no name or call has a Q, the one capital with a tail)
test('names, score and boss calls stand clear of the life bar', () => {
  const { map } = JSON.parse(fs.readFileSync(new URL('../assets/gen/fonts.json', import.meta.url))).m
  const cut = Object.entries(map).filter(
    ([ch, [, , , h, , top]]) => /[A-PR-Z0-9가-힣%×]/.test(ch) && NAME_Y + top + h > BAR_Y - 2
  )
  assert.deepEqual(
    cut.map(([ch]) => ch),
    []
  )
})

test('every slugger, boss and heavy has a face window in the HUD', () => {
  for (const id of Object.keys(CHARACTERS)) assert.ok(SLUGGERS[id], id)
  for (const [id, e] of Object.entries(ENEMIES)) {
    const key = e.sprite?.[0]
    if (e.boss || e.daljip) assert.ok(PORTRAITS[key] || e.face, id + ' ' + key)
  }
})
