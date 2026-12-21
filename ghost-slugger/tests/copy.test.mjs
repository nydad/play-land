// One vocabulary and one colour on every screen: a timed press is SWEET SPOT, JUST DODGE, JUST HIT
// or COUNTER (HOW TO PLAY's TIMING page and the HUD), a returned shot is a RETURN, the fork's
// roads are CROWN and REST and its risk the THIEF, spirit is SP; every timing success pops in the
// same gold; DAMAGE NUMBERS has three honest settings.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { perfectDodge } from '../src/sim/procs.js'
import { Bot } from '../src/sim/bot.js'

const SRC = path.join(path.dirname(new URL(import.meta.url).pathname), '../src')
const files = (dir = SRC) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((d) =>
      d.isDirectory() ? files(path.join(dir, d.name)) : d.name.endsWith('.js') ? [path.join(dir, d.name)] : []
    )
// the code without its whole-line comments
const code = (f) =>
  fs
    .readFileSync(f, 'utf8')
    .split('\n')
    .filter((l) => !/^\s*\/\//.test(l))
    .join('\n')
// a view module reads the font and sprite atlases (JSON), so it is bundled before node loads it
async function view(entry) {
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

test('no screen says an old name for a timed press, a return, the fork or SP', () => {
  // 정타 was JUST HIT on one screen and SWEET SPOT on another; 되치기 is RETURN; 기력 is SP;
  // 금관, 윗길, 쉼터 and 야광귀 are CROWN, CROWN, REST and THIEF on the signs; '정확히 피하' and
  // JUST RETURN were a JUST DODGE and a JUST HIT; 모아치기 is CHARGE, 벽 반사 the WALL BANK, and
  // an SP stock is SP +1 or SP -1 (a part of one is SP +0.5), never 칸
  const OLD = [
    '정타',
    '되치기',
    '기력',
    '금관',
    '윗길',
    '쉼터',
    '야광귀',
    '정확히 피하',
    'JUST RETURN',
    '모아치기',
    '벽 반사',
    'SP 1칸',
    'SP +1칸',
  ]
  for (const f of files())
    for (const word of OLD) assert.ok(!code(f).includes(word), path.relative(SRC, f) + ' says ' + word)
})

test('the strip names the fork, the thief and the crown in the words of the signs', async () => {
  const { ballCue } = await view('view/ball.js')
  const w = { belt: { fork: {} }, run: { tally: {} }, shots: [], time: 10 }
  assert.equal(ballCue(w, 'Z'), '↑ CROWN · THIEF  ↓ REST')
  w.run.night = { thief: false }
  assert.equal(ballCue(w, 'Z'), '↑ CROWN  ↓ REST', 'a night with no thief does not name one')
  w.belt = {}
  const thief = { kind: 'yagwang', trail: { n: 0 }, reflect: false }
  w.shots = [thief]
  assert.equal(ballCue(w, 'Z'), 'THIEF  ·  MOVE ↑↓')
  thief.trail.n = 1
  assert.equal(ballCue(w, 'Z'), 'THIEF  ·  MOVE ←→')
  thief.reflect = true
  assert.equal(ballCue(w, 'Z'), 'THIEF  ·  Z')
  // a thief running off with the loot (sim/yagwang.js snatch): what it took, and the key
  // (the red STOLEN pop and receipt say the loss; the strip keeps the swoop's THIEF in its cyan)
  Object.assign(thief, { trail: null, loot: { id: 'fire' }, flee: { t: 0 } })
  assert.equal(ballCue(w, 'Z'), 'THIEF  ·  FIRE  ·  Z')
  w.run.stitches = { levels: { fire: 1 } }
  assert.equal(ballCue(w, 'Z'), 'THIEF  ·  FIRE LV2  ·  Z', 'the level it took back to')
  thief.loot = { sp: 100 }
  assert.equal(ballCue(w, 'Z'), 'THIEF  ·  SP  ·  Z')
  thief.gone = true
  w.belt = { hunt: { until: 15.2 } }
  assert.equal(ballCue(w, 'Z'), 'CROWN  6s')
  w.belt.hunt.aim = {}
  assert.equal(ballCue(w, 'Z'), 'CROWN  6s  ·  Z ON COIN')
  // HOW TO's ball page and the stage tally use the same three words
  const howTo = code(path.join(SRC, 'scenes/meta.js'))
  for (const s of ["'↑ CROWN'", "'↓ REST'", 'THIEF']) assert.ok(howTo.includes(s), 'HOW TO: ' + s)
  const tally = code(path.join(SRC, 'scenes/reward.js'))
  for (const s of ["'★ CROWN'", "'CROWN LOST'", "'REST'"]) assert.ok(tally.includes(s), 'tally: ' + s)
})

test('the charm pick screen says a regular takes less than the card prints', async () => {
  // the card's number is a boss's; the line under the row is read from sim/procs.js
  // a SPECIAL-slot charm always fires from the SPECIAL, so it lands at STREET; the rest at PLAIN
  const { streetCut } = await view('scenes/reward.js')
  const { PLAIN, STREET } = await import('../src/sim/procs.js')
  assert.equal(PLAIN, 0.35)
  assert.equal(STREET, 0.8)
  assert.equal(streetCut({ type: 'charm', id: 'fire_swing' }), 'BOSS ×1  ·  STREET ×0.35')
  assert.equal(streetCut({ type: 'up', id: 'thunder_special' }), 'BOSS ×1  ·  STREET ×0.8')
  assert.equal(streetCut({ type: 'duo', id: 'x' }), 'BOSS ×1  ·  STREET ×0.35')
})

test('a part of one is written with its zero: ×0.35 and SP +0.5, never ×.35', () => {
  const bare = /['`][^'`\n]*[×+-]\.\d/
  for (const f of files()) assert.ok(!bare.test(code(f)), path.relative(SRC, f) + ' writes a bare decimal')
})

test('the strip and HOW TO say the COUNTER in the same words: stand still, the button on the star', async () => {
  const { dangerCue } = await view('view/hudplan.js')
  const w = new StreetWorld(new Run({ seed: 3, char: 'danbi', arcade: true, stage: 1 }))
  w.phase = 'fight'
  const p = w.player
  w.enemies = [{ kind: 'parry', st: 'tell', dead: false, x: p.x + 60, y: p.y, hp: 50 }]
  w.onScreen = () => true
  assert.equal(dangerCue(w, 'Z'), 'COUNTER  ·  STAND STILL, Z ON ★')
  assert.ok(code(path.join(SRC, 'scenes/meta.js')).includes("['STAND STILL, ' + hit + ' ON ★', 'COUNTER',"))
})

test('every timing success pops in one gold', () => {
  const TIMED = ['SWEET SPOT', 'JUST HIT', 'JUST DODGE', 'COUNTER']
  const found = {}
  const pop = /pop\([^\n]*?'(SWEET SPOT|JUST HIT|JUST DODGE|COUNTER)',\s*'(#[0-9a-f]{6})'/g
  for (const f of files(path.join(SRC, 'sim')))
    for (const [, word, color] of code(f).matchAll(pop)) (found[word] ??= new Set()).add(color)
  for (const word of TIMED) assert.ok(found[word], word + ' pops somewhere')
  const colors = new Set(TIMED.flatMap((k) => [...found[k]]))
  assert.deepEqual([...colors], ['#ffe14d'])
  // a GUARD said over the batter is her timed guard (gold); one said over a foe, or a PARRY, is a
  // swing that was stopped, in the steel grey of the boss's GUARD
  const sim = files(path.join(SRC, 'sim')).map(code).join('\n')
  const at = (who) => [
    ...sim.matchAll(new RegExp('pop\\(' + who + "\\.x[^\\n]*?'(GUARD|PARRY)',\\s*'(#[0-9a-f]{6})'", 'g')),
  ]
  assert.ok(at('p').length && at('e').length)
  for (const [, word, color] of at('p')) assert.equal(color, '#ffe14d', 'her ' + word)
  for (const [, word, color] of at('e')) assert.equal(color, '#c9ced8', "a foe's " + word)
  // live: a JUST DODGE's word and ring, and a COUNTER's digits
  const w = new StreetWorld(new Run({ seed: 5, stage: 0, arcade: true, locked: [], known: [] }))
  w.phase = 'fight'
  perfectDodge(w, null, false)
  const word = w.fx.find((f) => f.type === 'text' && f.text === 'JUST DODGE')
  assert.equal(word.color, '#ffe14d')
  assert.ok(w.fx.some((f) => f.type === 'ring' && f.color === '#ffe14d'))
  const e = spawnEnemy(w, 'talgwi', w.player.x + 20, w.player.y)
  Object.assign(e, { dir: -1, st: 'move', inv: 0, hp: 999, max: 999 })
  w.enemies.push(e)
  w.b.crit = 0
  w.hit(e, { dmg: 5, kind: 'bat', dir: 1, atk: {}, counter: true })
  const digits = w.fx.find((f) => f.type === 'num' && !f.incoming)
  assert.equal(digits?.color, '#ffe14d', 'a COUNTER prints in the timing gold')
})

test('DAMAGE NUMBERS: OFF, BIG HITS, ALL; a save with true or false keeps its meaning', async () => {
  const w = new StreetWorld(new Run({ seed: 9, stage: 0, arcade: true, locked: [], known: [] }))
  w.phase = 'fight'
  w.b.crit = 0
  const e = spawnEnemy(w, 'talgwi', w.player.x + 20, w.player.y)
  Object.assign(e, { dir: -1, st: 'move', inv: 0, hp: 999, max: 999 })
  w.enemies.push(e)
  const jab = () => {
    w.fx = []
    e.numFx = null
    w.hit(e, { dmg: 3, kind: 'bat', dir: 1, atk: {} })
    return w.fx.filter((f) => f.type === 'num').length
  }
  w.run.settings = { numbers: true }
  assert.equal(jab(), 0, 'BIG HITS: a jab prints nothing')
  w.run.settings = { numbers: 'all' }
  assert.equal(jab(), 1, 'ALL: every hit prints')
  w.run.settings = { numbers: false }
  assert.equal(jab(), 0)
  w.run.settings = {}
  assert.equal(jab(), 0, 'no setting is BIG HITS')
  const { Options } = await view('scenes/meta.js')
  for (const [saved, label, next] of [
    [true, 'BIG HITS', 'ALL'],
    ['all', 'ALL', 'OFF'],
    [false, 'OFF', 'BIG HITS'],
    [undefined, 'BIG HITS', 'ALL'],
  ]) {
    const settings = { music: 7, sfx: 8, crt: true, shake: true, numbers: saved }
    const o = new Options()
    o.enter({ save: { settings }, chip: { setVolumes() {} }, sfx() {} })
    const item = o.menu.items.find((it) => it.label === 'DAMAGE NUMBERS')
    assert.equal(item.value(), label, String(saved))
    item.right()
    assert.equal(item.value(), next, String(saved) + ' then RIGHT')
    item.left()
    assert.equal(item.value(), label, String(saved) + ' then back')
    assert.ok([true, false, 'all'].includes(settings.numbers))
  }
})

test('DAMAGE NUMBERS ALL: a jab string never pushes a crit digit off the three shown', async () => {
  const { numFirst } = await view('view/world.js')
  const jab = (t) => ({ t, text: '3' })
  const crit = { t: 0.4, crit: true, text: 'JUST' }
  const hurt = { t: 0.5, incoming: true, text: '-8' }
  const shown = [jab(0.05), jab(0.1), crit, jab(0.15), hurt, jab(0.2)].sort(numFirst).slice(0, 3)
  assert.deepEqual(
    shown.map((f) => f.text),
    ['-8', 'JUST', '3']
  )
  assert.equal(shown[2].t, 0.05, 'then the newest')
})

test('DAMAGE NUMBERS never changes the run: one set of inputs, three settings, one game', () => {
  // the digits are drawn without an RNG, so a DAILY RUN is the same whatever the player picked
  const mk = (numbers) => {
    const run = new Run({ seed: 302, arcade: true, locked: [], known: [], settings: { numbers } })
    run.charms.push({ id: 'fire_bat', r: 0, lv: 1 })
    return new StreetWorld(run)
  }
  const worlds = [mk(true), mk('all'), mk(false)]
  const bot = new Bot('average', 401)
  const state = (w) =>
    [w.run.score, w.rng.s, w.fxr.s, w.player.x, w.player.hp, w.enemies.map((e) => e.hp).join(',')].join('|')
  const digits = new Set()
  for (let f = 0; f < 2400 && !worlds[0].result; f++) {
    const input = bot.frame(worlds[0])
    for (const w of worlds) {
      w.step(structuredClone(input))
      w.sounds.length = 0
    }
    for (const x of worlds[1].fx) if (x.type === 'num' && !x.incoming) digits.add(x)
    assert.equal(state(worlds[1]), state(worlds[0]), 'ALL vs BIG HITS at frame ' + f)
    assert.equal(state(worlds[2]), state(worlds[0]), 'OFF vs BIG HITS at frame ' + f)
  }
  assert.ok(digits.size > 20, 'ALL printed digits along the way: ' + digits.size)
})
