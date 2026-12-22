// Printed labels as buttons: the tap rectangles (core/taps.js), the step that turns a tap on a
// label into its button (game.js), and what a tap on a menu row may and may not do. No browser: the
// scenes are bundled and driven with boxes laid out by hand.
import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { tapAt, valueTap, letterTap, REACH, ASK, asked } from '../src/core/taps.js'
import { Input } from '../src/core/input.js'
import { featById, unlockName } from '../src/data/feats.js'
import { ROSTER } from '../src/data/characters.js'

const SRC = path.join(path.dirname(new URL(import.meta.url).pathname), '../src')
async function bundle(entry) {
  const r = await esbuild.build({
    entryPoints: [path.join(SRC, entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: false,
    logLevel: 'silent',
  })
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'))
}
const store = {}
globalThis.localStorage = {
  getItem: (k) => store[k] ?? null,
  setItem: (k, v) => (store[k] = v),
  removeItem: (k) => delete store[k],
}
const chip = { setVolumes() {}, ensure() {}, sfx() {}, play() {}, stop() {} }

test('a tap goes to the nearest printed label within reach, and to none beyond it', () => {
  const row = [
    { b: 'ok', box: [180, 254, 46, 15] },
    { b: 'back', box: [236, 254, 46, 15] },
  ]
  assert.equal(tapAt(row, { x: 200, y: 260 }), 'ok')
  assert.equal(tapAt(row, { x: 236, y: 254 }), 'back')
  // the 10 px between the two is shared down the middle
  assert.equal(tapAt(row, { x: 229, y: 260 }), 'ok')
  assert.equal(tapAt(row, { x: 233, y: 260 }), 'back')
  // reach is the same on every side, and stops
  assert.equal(tapAt(row, { x: 260, y: 254 - REACH }), 'back')
  assert.equal(tapAt(row, { x: 260, y: 253 - REACH }), null)
  assert.equal(tapAt(row, { x: 282 + REACH + 1, y: 260 }), null)
  // a label may ask for less of it, or more
  assert.equal(tapAt([{ b: 'd', box: [100, 200, 30, 10], reach: 0 }], { x: 131, y: 205 }), null)
  assert.equal(tapAt([{ b: 'left', box: [20, 32, 10, 12], reach: 16 }], { x: 5, y: 20 }), 'left')
  // a page tab may be called 0
  assert.equal(tapAt([{ b: 0, box: [0, 0, 10, 10] }], { x: 5, y: 5 }), 0)
  assert.equal(tapAt([], { x: 5, y: 5 }), null)
  assert.equal(tapAt(undefined, { x: 5, y: 5 }), null)
  assert.equal(tapAt(row, null), null)
})

test('a bar of squares takes the square under the finger, and can reach zero', () => {
  const v = (at) => ({ x: 270, y: 50, h: 19, bar: { n: 10, w: 10, at } })
  const n = (x, at = 7) => valueTap({ x, y: 60 }, v(at))?.n
  assert.equal(n(271), 1)
  assert.equal(n(295), 3)
  assert.equal(n(369), 10)
  assert.equal(n(375), 10, 'just past the last square')
  assert.equal(n(265), 0, 'just left of the first')
  assert.equal(n(275, 1), 0, 'the one square still lit goes out')
  assert.equal(n(240), undefined, 'the name of the row')
  assert.equal(valueTap({ x: 295, y: 49 }, v(7)), null, 'the row above')
  assert.equal(valueTap({ x: 295, y: 69 }, v(7)), null, 'the row below')
})

test('the arrows of a value turn it; its name and its price are the row', () => {
  // ◀ GREEN ▶  500 MERIT
  const v = { x: 180, y: 160, h: 12, arrows: [180, 222], aw: 10 }
  const d = (x) => valueTap({ x, y: 165 }, v)?.d ?? 0
  assert.equal(d(185), -1)
  assert.equal(d(172), -1)
  assert.equal(d(227), 1)
  assert.equal(d(236), 1)
  assert.equal(d(206), 0, 'the colour itself')
  assert.equal(d(250), 0, 'the price')
  assert.equal(d(100), 0, 'the name of the row')
  assert.equal(valueTap({ x: 250, y: 165 }, undefined), null)
})

test('initials: an arrow turns its own letter, another letter is only picked up', () => {
  const o = { x0: 193, pitch: 30, y: 104, h: 34, pos: 0 }
  assert.deepEqual(letterTap({ x: 208, y: 97 }, o), { i: 0, d: 1 })
  assert.deepEqual(letterTap({ x: 208, y: 90 }, o), { i: 0, d: 1 })
  assert.deepEqual(letterTap({ x: 208, y: 146 }, o), { i: 0, d: -1 })
  assert.deepEqual(letterTap({ x: 268, y: 146 }, o), { i: 2, d: -1 })
  assert.deepEqual(letterTap({ x: 238, y: 110 }, o), { i: 1, d: 0 })
  assert.deepEqual(letterTap({ x: 208, y: 110 }, o), { i: 0, d: 1 })
  assert.deepEqual(letterTap({ x: 208, y: 130 }, o), { i: 0, d: -1 })
  for (const p of [{ x: 190, y: 110 }, { x: 284, y: 110 }, { x: 208, y: 80 }, { x: 240, y: 260 }, null])
    assert.equal(letterTap(p, o), null)
})

test('the cabinet turns a tap on a label into its button, once, and never mid-wipe', async () => {
  const { Game } = await bundle('game.js')
  const input = new Input()
  const game = new Game({ input, chip })
  const seen = []
  const scene = () => ({
    update: (g) => seen.push([g.input.pressed.back, g.input.tapped, g.input.pointer]),
    draw: () => game.taps.push({ b: 'back', box: [236, 254, 46, 15] }),
  })
  game.go(scene())
  game.draw()
  const tap = (x, y) => ((input.clicked = { x, y }), game.step())
  tap(250, 260)
  assert.deepEqual(seen.pop(), [true, 'back', null], 'BACK is pressed and nothing lies under it')
  game.step()
  assert.deepEqual(seen.pop(), [false, null, null], 'for one step')
  tap(100, 100)
  assert.deepEqual(seen.pop(), [false, null, { x: 100, y: 100 }], 'any other tap stays a tap')
  // labels are those of the last picture: none pile up, and a new scene starts with none
  game.draw()
  assert.equal(game.taps.length, 1)
  game.go(scene(), { cut: true })
  tap(250, 260)
  assert.deepEqual(seen.pop(), [false, null, { x: 250, y: 260 }])
  game.draw()
  game.go(scene())
  seen.length = 0
  tap(250, 260)
  assert.deepEqual(seen, [], 'not while the wipe runs')
})

test('a menu row: one tap where nothing is spent, two where something is, none on an arrow', async () => {
  const { Menu } = await bundle('view/ui.js')
  const log = []
  const items = () => [
    { label: 'VITALITY', action: () => log.push('buy') },
    {
      label: 'DANBI COLOR',
      left: () => log.push('left'),
      right: () => log.push('right'),
      action: () => log.push('colour'),
    },
    { label: 'BACK', oneTap: true, action: () => log.push('back') },
    { label: 'MUSIC', set: (n) => log.push(n), at: () => 7 },
  ]
  const lay = (m) => {
    m.rects = m.items.map((_, i) => [36, 50 + 12 * i, 238, 12])
    m.marks = []
    m.marks[1] = { x: 180, y: 62, h: 12, arrows: [180, 222], aw: 10 }
    m.marks[3] = { x: 170, y: 86, h: 12, bar: { n: 10, w: 10, at: 7 } }
    return m
  }
  const input = new Input()
  const game = { input, touchMode: false, sfx() {} }
  const tap = (m, x, y) => {
    log.length = 0
    input.pointer = { x, y }
    m.update(game)
    input.pointer = null
    return log.join()
  }
  for (const touchMode of [false, true]) {
    game.touchMode = touchMode
    const m = lay(new Menu(items()))
    assert.equal(tap(m, 227, 67), 'right', 'the arrow of a row not yet picked')
    assert.equal(m.i, 1)
    assert.equal(tap(m, 227, 67), 'right', 'and again: it never buys')
    assert.equal(tap(m, 184, 67), 'left')
    assert.equal(tap(m, 260, 67), 'colour', 'the price does')
    assert.equal(tap(m, 60, 55), '', 'a first tap picks the row')
    assert.equal(m.i, 0)
    assert.equal(tap(m, 60, 55), 'buy')
    assert.equal(tap(m, 60, 79), 'back', 'BACK is one tap')
    assert.equal(tap(m, 195, 91), '3')
    assert.equal(tap(m, 400, 55), '', 'off the menu')
  }
  // the big plates of a phone (PAUSE, GIVE UP?) are buttons: one tap, unless the row asks for two
  const m = lay(new Menu([{ label: 'NO' }, { label: 'GIVE UP', action: () => log.push('quit') }]))
  m.marks = []
  m.grid = true
  assert.equal(tap(m, 60, 67), 'quit')
  const d = lay(
    new Menu([{ label: 'RESUME' }, { label: 'NEW', confirmTap: true, action: () => log.push('new') }])
  )
  d.marks = []
  d.grid = true
  assert.equal(tap(d, 60, 67), '')
  assert.equal(tap(d, 60, 67), 'new')
})

test('OPTIONS: a square sets the volume, CRT changes at once, RESET DATA takes the run with it', async () => {
  const { Options } = await bundle('scenes/meta.js')
  const input = new Input()
  let crt = 0
  const game = {
    input,
    chip,
    sfx() {},
    applyCrt: () => crt++,
    persist() {},
    lastScore: 912345,
    save: { soul: 40, settings: { music: 7, sfx: 8, crt: true, shake: true, numbers: true } },
  }
  const row = (o, l) => o.menu.items.find((it) => it.label === l)
  const o = new Options({ mode: 'menu' }) // the title
  o.enter(game)
  row(o, 'MUSIC').set(3)
  assert.equal(game.save.settings.music, 3)
  row(o, 'MUSIC').set(0)
  row(o, 'MUSIC').left()
  assert.equal(game.save.settings.music, 0)
  row(o, 'CRT FILTER').right()
  assert.deepEqual([crt, game.save.settings.crt], [1, false])
  row(o, 'CRT FILTER').left()
  assert.deepEqual([crt, game.save.settings.crt], [2, true])
  store['ghost-slugger.v3.run'] = '{"v":1}'
  o.menu.i = o.menu.items.indexOf(row(o, 'RESET DATA'))
  const wait = (n) => {
    for (let i = 0; i < n; i++) o.update(game)
  }
  const press = () => {
    input.pressed.ok = true
    o.update(game)
    input.pressed.ok = false
  }
  const kept = () => [!!store['ghost-slugger.v3.run'], game.save.soul]
  press()
  assert.deepEqual(kept(), [true, 40], 'the first press only asks')
  assert.equal(o.reset.label, 'RESET DATA?')
  wait(10)
  press()
  assert.deepEqual(kept(), [true, 40], 'a double tap is one press')
  wait(150)
  assert.equal(o.reset.label, 'RESET DATA', 'the row lets go')
  press()
  assert.deepEqual(kept(), [true, 40], 'and asks again')
  game.touchMode = true
  assert.equal(o.reset.label, 'TAP AGAIN')
  o.menu.i-- // the cursor leaves the row
  wait(1)
  o.menu.i++
  assert.equal(o.reset.label, 'RESET DATA')
  press()
  wait(40)
  press()
  assert.equal(store['ghost-slugger.v3.run'], undefined)
  assert.deepEqual([game.save.soul, game.save.settings.music, game.lastScore], [0, 0, 0])
  // a finger has the BACK key; the row is for the stick
  assert.equal(row(o, 'BACK').hidden, true)
  game.touchMode = false
  assert.equal(row(o, 'BACK').hidden, false)
  // PHONE VIEW is a phone's own row
  const view = row(o, 'PHONE VIEW')
  const shown = [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ].map(([touch, phone]) => (Object.assign(game, { touchMode: touch, phone }), !view.hidden))
  assert.deepEqual(shown, [false, false, false, true])
  game.save.settings.close = true
  assert.equal(view.value(), 'CLOSE')
  view.action()
  assert.deepEqual([view.value(), game.save.settings.close], ['WIDE', false])
  game.touchMode = game.phone = false
  // the CONTROLS sheet prints one button, BACK: a tap on the table is not it
  o.controls = true
  input.pointer = { x: 200, y: 120 }
  o.update(game)
  input.pointer = null
  assert.equal(o.controls, true)
  input.pressed.back = true
  o.update(game)
  input.pressed.back = false
  assert.equal(o.controls, false)
  // from PAUSE there is a run on the table that would save itself again
  const p = new Options({ run: {} })
  p.enter(game)
  assert.equal(row(p, 'RESET DATA').hidden, true)
  assert.equal(row(o, 'RESET DATA').hidden, false)
})

test('a press that throws something away counts from half a second after it was asked for', () => {
  assert.equal(asked(0), false, 'not asked')
  assert.equal(asked(undefined), false)
  assert.equal(asked(ASK), false)
  assert.equal(asked(ASK - 0.2), false, 'a double tap')
  assert.equal(asked(ASK - 0.5), true)
  assert.equal(asked(0.01), true)
})

test('LAST PITCH paused: the pad steps aside for RESUME, and a CHARGE let go of is not swung', async () => {
  const { LastPitch } = await bundle('scenes/lastpitch.js')
  const input = new Input()
  const game = { input, sfx() {}, touchMode: true }
  const p = new LastPitch({ build: { chargeTime: 1 }, strikes: 0 })
  assert.equal(p.wantsPad(), true)
  p.hold = 20
  p.lvl = 1
  p.pauseNow(game)
  assert.equal(p.wantsPad(), false, 'so the picture takes taps')
  input.pointer = { x: 100, y: 100 }
  p.update(game)
  input.pointer = null
  assert.equal(p.paused, true, 'only the label resumes')
  input.tapLabel('ok')
  p.update(game)
  assert.deepEqual([p.paused, p.hold, p.lvl, p.wantsPad()], [false, null, 0, true])
  // START is PAUSE, never a swing: it stops the pitch and starts it again
  const start = () => {
    for (const b of ['pause', 'ok']) input.pressed[b] = input.held[b] = true
    p.update(game)
    for (const b of ['pause', 'ok']) input.pressed[b] = input.held[b] = false
  }
  input.pressed.ok = false
  start()
  assert.deepEqual([p.paused, p.hold, p.sw], [true, null, null])
  p.hold = 20 // wound up before the pause, let go of in it
  start()
  assert.deepEqual([p.paused, p.hold, p.sw], [false, null, null])
  // ATTACK still down on the way back keeps its CHARGE
  p.hold = 20
  p.pauseNow(game)
  input.pressed.ok = input.pressed.a = input.held.a = true
  p.update(game)
  assert.deepEqual([p.paused, p.hold], [false, 20])
})

test('PROLOGUE: SKIP is its own label, and nothing else in that corner skips', async () => {
  const { StageIntro } = await bundle('scenes/map.js')
  const input = new Input()
  const game = { input, sfx() {}, touchMode: false }
  const open = () => {
    const s = new StageIntro({ stage: 0, prologue: true, char: 'danbi' })
    s.pf = 70
    s.on = 60
    return s
  }
  // Z NEXT is printed at x 404..433: a click there that missed the label is still a page turn
  let s = open()
  input.pointer = { x: 414, y: 8 }
  s.update(game)
  input.pointer = null
  assert.deepEqual([!!s.panels, s.pf], [true, 165])
  s = open()
  input.tapLabel('back')
  s.update(game)
  assert.equal(s.panels, null)
})

test('the factory HI-SCORE names all four sluggers, in an old save too; a played row is left alone', async () => {
  const { defaults, load } = await bundle('save.js')
  const chars = (hi) => hi.map((h) => h.char)
  assert.deepEqual(new Set(chars(defaults().hi)), new Set(ROSTER))
  const old = defaults()
  old.hi = old.hi.map((h, i) => ({ ...h, char: i % 2 ? 'taejin' : 'danbi' }))
  old.hi[2] = { name: 'KIM', score: 200000, stage: 6, char: 'danbi', cc: false, gate: 0 }
  store['ghost-slugger.v3'] = JSON.stringify(old)
  const hi = load().hi
  assert.equal(hi[2].char, 'danbi')
  assert.deepEqual([hi[0].char, hi[1].char, hi[3].char], ['danbi', 'taejin', 'gangsoe'])
  delete store['ghost-slugger.v3']
})

test('CLUB SEIZED promises the bat as what it is on the street, and old saves keep its id', () => {
  const f = featById.dueok
  assert.deepEqual(f.unlock, ['relic', 'cursedbat'])
  assert.equal(unlockName(f.unlock), 'DOKKAEBI BAT')
})
