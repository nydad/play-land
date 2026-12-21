// Hit feel and readability: how long each kind of contact holds, the crowd rule, what the view
// is told to shake, which hits print digits, the word budget, a broken chain, one shooter at a
// time in STAGES 1-2 and the burning body's blast patch.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { DT } from '../src/sim/world.js'
import { spawnEnemy, updateEnemy, BLAST, BLAST_FUSE } from '../src/sim/enemy.js'
import {
  contactPause,
  crowdPause,
  CROWD_WINDOW,
  CROWD_REACH,
  FREEZE_SPAN,
  FREEZE_BUDGET,
  FREEZE_ARENA,
  pauseRank,
} from '../src/sim/contact.js'
import { burn } from '../src/sim/procs.js'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { lab } from './lib/lab.mjs'

function street(stage = 0, seed = 37) {
  const w = new StreetWorld(new Run({ seed, stage, arcade: true, locked: [], known: [] }))
  w.b.crit = 0
  w.frames = 100
  w.enemies = []
  w.shots = []
  w.hazards = []
  w.phase = 'fight'
  return w
}
function foe(w, dx = 30, props = {}) {
  const p = w.player
  const e = spawnEnemy(w, 'talgwi', p.x + dx, p.y)
  Object.assign(e, { dir: -1, st: 'move', inv: 0, hp: 999, max: 999 }, props)
  w.enemies.push(e)
  return e
}
const jab = (next = 'j2') => ({ dmg: 1, kind: 'bat', dir: 1, atk: { branch: true, next } })
const finisher = () => ({ dmg: 1, kind: 'bat', dir: 1, fin: true, atk: {} })
const tap = { pa: true, a: true }

test('freeze per contact: jabs stay short, the string ender holds, a knockout holds 2f more', () => {
  assert.equal(contactPause(jab('j2'), false, false), 3)
  assert.equal(contactPause(jab('j3'), false, false), 4)
  assert.equal(contactPause(jab('t4'), false, false), 4)
  assert.equal(contactPause(jab('j2'), false, true), 5)
  assert.equal(contactPause(finisher(), false, false), 8)
  assert.equal(contactPause({ ...finisher(), precise: true }, false, false), 9)
  assert.equal(contactPause(finisher(), false, true), 10)
  assert.equal(contactPause({ kind: 'charge' }, false, false), 7)
  assert.equal(contactPause({ kind: 'charge', homer: true }, false, false), 9)
  assert.equal(contactPause({ kind: 'charge', crit: true }, true, false), 11)
  assert.equal(contactPause({ kind: 'bat', counter: true }, false, true), 10)
  assert.equal(contactPause({ kind: 'throw' }, false, false), 7)
  // a batted body ploughing through others stays a tick
  assert.equal(contactPause({ kind: 'fly' }, false, false), 2)
  assert.equal(contactPause({ kind: 'fly', wall: true }, false, false), 5)
})

test('crowd rule: a crowd of three cuts the freeze, five halve it, never below 2f', () => {
  assert.equal(crowdPause(8, 1), 8)
  assert.equal(crowdPause(8, 2), 8)
  assert.equal(crowdPause(8, 3), 6)
  assert.equal(crowdPause(8, 4), 5)
  assert.equal(crowdPause(8, 5), 4)
  assert.equal(crowdPause(10, 9), 5)
  assert.equal(crowdPause(3, 6), 2)
  assert.equal(crowdPause(2, 6), 2)
  assert.equal(CROWD_WINDOW, 30)
})

test('crowd budget: in a dense fight the blows share 20 frozen frames in 120, jabs give way first', () => {
  assert.equal(FREEZE_SPAN, 120)
  assert.equal(FREEZE_BUDGET, 20)
  assert.equal(FREEZE_ARENA, 24)
  // alone, the budget never applies
  assert.equal(crowdPause(8, 2, 60), 8)
  // in a crowd it takes what is left
  assert.equal(crowdPause(8, 3, 0), 6)
  assert.equal(crowdPause(8, 3, 16), 4)
  // under 2f left is none at all
  assert.equal(crowdPause(8, 5, 19), 0)
  assert.equal(crowdPause(4, 4, 20), 0)
  assert.equal(crowdPause(4, 4, 40), 0)
  // five up with nobody near: the budget, no cut
  assert.equal(crowdPause(8, 1, 0, FREEZE_BUDGET), 8)
  assert.equal(crowdPause(8, 1, 15, FREEZE_BUDGET), 5)
  // a jab has 6 less to use, a knockout 4 more
  assert.equal(crowdPause(4, 1, 10, FREEZE_BUDGET, 'jab'), 4)
  assert.equal(crowdPause(4, 1, 13, FREEZE_BUDGET, 'jab'), 0)
  assert.equal(crowdPause(10, 1, 18, FREEZE_BUDGET, 'ko'), 6)
  // a boss arena is looser
  assert.equal(crowdPause(8, 1, 15, FREEZE_ARENA), 8)
  assert.equal(pauseRank({ kind: 'bat', atk: {} }, false), 'jab')
  assert.equal(pauseRank({ kind: 'bat', fin: true }, false), 'heavy')
  assert.equal(pauseRank({ kind: 'charge' }, false), 'heavy')
  assert.equal(pauseRank({ kind: 'bat' }, true), 'ko')
})

test('the world counts its frozen frames over the last two seconds', () => {
  const w = street(4)
  Object.assign(w, { queue: [{ delay: 900, type: 'talgwi' }], props: [], items: [], gim: null })
  for (let i = 0; i < 10; i++) w.step(blankFrame())
  assert.equal(w.frozenN, 0)
  w.hitstop = 30
  for (let i = 0; i < 30; i++) w.step(blankFrame())
  assert.equal(w.frozenN, 30)
  for (let i = 0; i < FREEZE_SPAN - 30; i++) w.step(blankFrame())
  assert.equal(w.frozenN, 30)
  for (let i = 0; i < 31; i++) w.step(blankFrame())
  assert.equal(w.frozenN, 0)
})

test('in the street a pile-up shortens a finisher; a SWEET SPOT keeps all of its freeze', () => {
  const w = street(4)
  const alone = foe(w, 20)
  assert.ok(w.hit(alone, finisher()))
  assert.equal(w.hitstop, 8)
  // four more struck on the same frame: five in the window
  const pile = [24, 28, 32, 36].map((dx) => foe(w, dx))
  for (const e of pile) w.hit(e, jab())
  w.hitstop = 0
  w.hit(alone, finisher())
  assert.equal(w.hitstop, 4)
  w.hitstop = 0
  w.hit(alone, { dmg: 1, kind: 'charge', crit: true, dir: 1, atk: {} })
  assert.equal(w.hitstop, 11)
  // half a second on, nobody struck: five standing round her still count as three
  w.frames += CROWD_WINDOW
  w.hitstop = 0
  w.hit(alone, finisher())
  assert.equal(w.hitstop, 6)
  // the ones out of reach do not count
  for (const e of pile) e.x = w.player.x + CROWD_REACH + 10
  w.frames += CROWD_WINDOW
  w.hitstop = 0
  w.hit(alone, finisher())
  assert.equal(w.hitstop, 8)
})

test('a burn tick is no blow: burning ghosts far off leave a lone finisher its full freeze', () => {
  const w = street(4)
  Object.assign(w, { queue: [{ delay: 900, type: 'talgwi' }], props: [], items: [], gim: null })
  const target = foe(w, 20, { st: 'tell', t: 0, tell: 99 })
  for (let i = 0; i < 4; i++) burn(w, foe(w, 200 + i * 10, { st: 'tell', t: 0, tell: 99 }), 4, 30)
  // long enough for every burning ghost to have ticked
  for (let i = 0; i < 45; i++) w.step(blankFrame())
  assert.ok(w.enemies.every((e) => e === target || e.burn > 0))
  w.hitstop = 0
  w.hit(target, finisher())
  assert.equal(w.hitstop, 8)
})

test('a crowd that has had its two seconds of freeze keeps moving; the ghost still shakes', () => {
  const w = street(4)
  const e = foe(w, 20)
  for (const dx of [24, 28, 32, 36]) foe(w, dx)
  // 24 frozen frames already in the window
  w.hitstop = FREEZE_BUDGET
  for (let i = 0; i < FREEZE_BUDGET; i++) w.step(blankFrame())
  assert.equal(w.frozenN, FREEZE_BUDGET)
  w.hit(e, finisher())
  assert.equal(w.hitstop, 0)
  assert.equal(e.hsF, w.frames)
  assert.equal(e.hsN, 8, "the shake keeps the blow's worth")
  // a JUST return and a counter keep theirs
  w.hit(e, { dmg: 1, kind: 'bat', dir: 1, counter: true, atk: {} })
  assert.equal(w.hitstop, 8)
})

test('the view is told what to shake: the victim this freeze, the batter on a heavy one', () => {
  const w = street(2)
  const e = foe(w, 20)
  w.hit(e, jab())
  assert.equal(e.hsF, w.frames)
  assert.equal(e.hsN, 3)
  assert.equal(e.hsAir, false)
  assert.equal(w.nudge, undefined, 'a jab does not move the batter')
  const up = foe(w, 22, { st: 'air', z: 30 })
  w.hit(up, finisher())
  assert.equal(up.hsAir, true)
  assert.equal(up.hsN, 8)
  assert.deepEqual(w.nudge, { f: w.frames, n: 8, dir: 1 })
  // the body the bat meets stays where it was
  assert.equal(up.z, 30)
})

test('digits only for the hits worth reading', () => {
  const w = street(1)
  const nums = () => w.fx.filter((f) => f.type === 'num')
  const e = foe(w, 20)
  w.hit(e, jab())
  w.hit(e, finisher())
  assert.equal(nums().length, 0, 'a jab string shows no numbers')
  w.hit(e, { dmg: 5, kind: 'charge', dir: 1, atk: {} })
  assert.equal(nums().length, 1)
  w.fx = []
  e.numFx = null
  w.hit(e, { ...jab(), crit: true })
  assert.equal(nums().length, 1, 'a crit prints')
  w.fx = []
  e.numFx = null
  w.run.settings = { ...w.run.settings, numbers: false }
  w.hit(e, { dmg: 5, kind: 'charge', dir: 1, atk: {} })
  assert.equal(nums().length, 0, 'the option still turns them all off')
})

test('a hit breaks the chain: the HUD is told it was cut; a chain that runs out still banks', () => {
  const w = street(1)
  foe(w, 120)
  w.combo = 14
  const before = w.run.score
  w.endCombo(true)
  assert.equal(w.combo, 0)
  assert.ok(w.banked?.lost, 'the HUD shows the cut (view/hud.js)')
  assert.equal(w.banked.t, w.time)
  assert.equal(w.run.score, before, 'a cut chain pays nothing')
  assert.ok(!w.fx.some((f) => f.type === 'text' && /LOST/.test(f.text)), 'no word over her head')
  w.combo = 14
  const score = w.run.score
  w.endCombo()
  assert.ok(w.banked && !w.banked.lost && w.banked.n > 0)
  assert.ok(w.run.score > score)
})

test('at most four words on the screen; a fifth pushes out the least important', () => {
  const w = street(1)
  w.fx = []
  const x = (third) => w.cam.x + (VW / 3) * third + 20
  const words = () => w.fx.filter((f) => f.type === 'text' && f.t < f.life).map((f) => f.text)
  w.pop(x(0), 100, 'GUARD')
  w.pop(x(1), 100, 'ONE')
  w.pop(x(1), 140, 'TWO')
  w.pop(x(2), 100, 'THREE')
  assert.equal(words().length, 4)
  assert.ok(w.pop(x(2), 140, 'FOUR'))
  assert.deepEqual(words(), ['ONE', 'TWO', 'THREE', 'FOUR'])
  assert.equal(w.pop(x(0), 140, 'CLANG'), null, 'a low word waits when the screen is full')
  assert.ok(w.pop(x(0), 140, 'HOME RUN!', '#ffcf3f', { big: true }))
  assert.equal(words().length, 4)
})

test('STAGES 1-2: one shooter at a time, a shot in the air counts; later stages allow two', () => {
  for (const [stage, second] of [
    [0, false],
    [1, false],
    [2, true],
  ]) {
    const w = street(stage)
    const a = foe(w, 140),
      b = foe(w, -140),
      c = foe(w, 160)
    w.shots.push({ owner: 'e', kind: 'arrow', from: a, x: a.x, y: a.y, z: 30, vx: -200, vy: 0, life: 1 })
    assert.equal(w.takeToken(b, 'ranged'), second, 'stage ' + (stage + 1))
    w.releaseToken(b)
    // the one whose shot it is may go again
    assert.equal(w.takeToken(a, 'ranged'), true)
    w.releaseToken(a)
    // its arrow gone (a practice pitch is no shooter), the next one still waits a beat
    w.shots = [{ owner: 'e', kind: 'fastball', practice: true, x: 0, y: 0, z: 20, vx: -180, life: 2 }]
    assert.equal(w.takeToken(c, 'ranged'), second)
    w.releaseToken(c)
    w.time += 1.5
    assert.equal(w.takeToken(c, 'ranged'), true)
  }
})

test('a burning body blows on its fuse over exactly the patch the view fills', () => {
  for (const [dx, dy, hurt] of [
    [20, 8, true],
    [-38, 0, true],
    [0, 17, true],
    // inside the old square, outside the drawn ring
    [35, 12, false],
    [44, 0, false],
  ]) {
    const w = street(3)
    const p = w.player
    p.inv = 0
    w.hitGuardUntil = 0
    const e = foe(w, 0, { dead: true, st: 'dead', deathT: BLAST_FUSE - DT / 2, hp: 0 })
    e.affix = new Set(['burning'])
    e.x = p.x - dx
    e.y = p.y - dy
    const hp = p.hp
    updateEnemy(w, e, DT)
    assert.equal(e.blew, true)
    assert.equal(p.hp < hp, hurt, `dx ${dx} dy ${dy}`)
  }
  assert.deepEqual(BLAST, { r: 42, ry: 18 })
})

test('a real string in the street climbs to a heavy finish for every slugger', () => {
  // SORI's third is a spin: its first pass is a light contact, the last one the finish
  const want = { danbi: [3, 4, 8], taejin: [3, 4, 4, 8], sori: [3, 4, 3, 8], gangsoe: [3, 4, 8] }
  for (const char of Object.keys(want)) {
    const { w, step, until, add } = lab(char)
    w.b.crit = 0
    add(30, 'talgwi', { hp: 999, max: 999 })
    const seen = []
    for (let n = 0; n < 6 && seen.at(-1) !== 8; n++) {
      step(tap)
      until(() => w.hitstop > 0)
      seen.push(w.hitstop)
      until(() => w.hitstop === 0)
      step()
    }
    assert.deepEqual(seen, want[char], char)
  }
})
