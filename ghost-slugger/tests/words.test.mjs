// The words over the fight (sim/words.js): one at a time, the bigger one stands, names retire.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { knows, moveName, stepWords } from '../src/sim/words.js'
import { duelDamage } from '../src/sim/duel.js'
import { flyHit } from '../src/sim/procs.js'
import { learn } from '../src/sim/teach.js'
import { readouts } from '../src/view/hudplan.js'
import { setProfile } from '../src/data/feats.js'

setProfile({})
function street(run = new Run({ seed: 3, char: 'danbi', arcade: true, stage: 1 })) {
  const w = new StreetWorld(run)
  w.enemies = []
  w.queue = []
  w.props = []
  w.fx = []
  w.phase = 'fight'
  w.banner = null
  return w
}
const live = (w) => w.fx.filter((f) => f.type === 'text' && f.t < f.life)
const words = (w) => live(w).map((f) => f.text)
const X = (w, k = 60) => w.cam.x + k

test('one word at a time: an equal takes the place, a lesser one is dropped and never comes back', () => {
  const w = street()
  w.pop(X(w), 100, 'ONE')
  w.pop(X(w, 200), 100, 'TWO')
  assert.deepEqual(words(w), ['TWO'])
  w.pop(X(w), 100, 'BREAK!', '#fff', { big: true })
  assert.deepEqual(words(w), ['BREAK!'])
  assert.equal(w.pop(X(w, 300), 100, 'THREE'), null)
  assert.equal(w.pop(X(w, 300), 100, 'CLANG'), null)
  for (const f of w.fx) f.t = f.life
  assert.deepEqual(words(w), [], 'dropped, not queued')
  w.pop(X(w), 100, 'JUST DODGE')
  assert.ok(w.pop(X(w), 100, 'OPENING!', '#fff', { big: true }), 'calls take turns')
})

test('digits are no words: they add up, keep to two, and stay when the word beside them goes', () => {
  const w = street()
  w.pop(X(w), 100, '+5', '#ffcf3f')
  assert.equal(w.pop(X(w, 80), 100, '+7', '#ffcf3f').text, '+12')
  w.pop(X(w), 100, 'BASEBALL')
  assert.deepEqual(words(w), ['+12', 'BASEBALL'])
  w.pop(X(w, 200), 100, '+30', '#fff')
  w.pop(X(w, 300), 100, '+900', '#5ef0ff')
  assert.equal(live(w).filter((f) => f.num).length, 2)
  // a payout that loses its word still says what it paid
  w.fx = []
  w.pop(X(w), 100, 'BREAK!', '#fff', { big: true })
  w.pop(X(w, 90), 100, 'CARD #3  +1,000')
  assert.deepEqual(words(w), ['BREAK!', '+1,000'])
  // the first-aid toll shows its price every time, under any word, and is no word itself
  for (const fee of [80, 100, 120, 140]) {
    w.fx = []
    w.pop(X(w), 100, 'BREAK!', '#fff', { big: true })
    w.pop(X(w, 90), 100, 'COIN -' + fee, '#ffcf3f')
    w.pop(X(w, 90), 100, '+12', '#7dff9a')
    assert.deepEqual(words(w), ['BREAK!', 'COIN -' + fee, '+12'])
  }
})

test('a line across the top of the fight silences the words under it', () => {
  const w = street()
  w.pop(X(w), 100, 'OPENING!', '#fff', { big: true })
  w.say('BOUNTY')
  assert.deepEqual(words(w), [])
  assert.equal(w.pop(X(w), 100, 'JUST DODGE'), null)
  w.banner = null
  assert.ok(w.pop(X(w), 100, 'JUST DODGE'))
})

test('a name is said twice a run, streets and saves included; the calls are always said', () => {
  const w = street()
  const say = (at, t) => {
    at.fx = []
    return !!at.pop(X(at), 100, t)
  }
  assert.deepEqual([say(w, 'BLAZE'), say(w, 'BLAZE'), say(w, 'BLAZE')], [true, true, false])
  assert.ok(say(w, 'FROST'))
  const run = Run.fromJSON(JSON.parse(JSON.stringify(w.run.toJSON())))
  const next = street(run)
  assert.deepEqual([say(next, 'BLAZE'), say(next, 'FROST'), say(next, 'FROST')], [false, true, false])
  for (let i = 0; i < 5; i++) assert.ok(say(next, 'JUST DODGE'))
})

test('GUARD: the word once a street, then the grey spark and the clank', () => {
  const w = street(),
    p = w.player
  const o = spawnEnemy(w, 'guard', p.x + 30, p.y)
  assert.ok(o.def.shield)
  Object.assign(o, { dir: -1, st: 'move', inv: 0, hp: 900, max: 900 })
  w.enemies.push(o)
  const swing = () => {
    w.fx = []
    w.sounds.length = 0
    o.guardHits = 0
    w.hit(o, { dmg: 5, kind: 'bat', dir: 1, atk: {} })
    return [
      words(w).includes('GUARD'),
      w.fx.some((f) => f.type === 'spark' && f.color === '#c9ced8'),
      w.sounds.some(([s]) => s === 'clank' || s === 'shield'),
    ]
  }
  assert.deepEqual(swing(), [true, true, true])
  assert.deepEqual(swing(), [false, true, true])
  assert.deepEqual(swing(), [false, true, true])
})

test('BREAK!: twice a street off plain shields, every time off a named one, the crack always', () => {
  const run = new Run({ seed: 3, char: 'danbi', arcade: true, stage: 1 })
  const snap = (w, props) => {
    const o = spawnEnemy(w, 'guard', X(w, 90), w.player.y)
    Object.assign(o, { st: 'move' }, props)
    w.fx = []
    w.sounds.length = 0
    w.breakGuard(o)
    assert.ok(o.guardBroken)
    assert.ok(w.sounds.some(([s]) => s === 'guardbreak'))
    return words(w).includes('BREAK!')
  }
  const w = street(run)
  assert.deepEqual([snap(w), snap(w), snap(w), snap(w)], [true, true, false, false])
  const named = { bounty: { id: 'x', kr: 'x', en: 'X' } }
  assert.deepEqual([snap(w, named), snap(w, named), snap(w, named)], [true, true, true])
  assert.equal(snap(street(run)), true, 'the next street says it again')
})

test('DOUBLE!: the word twice a run, then what it pays', () => {
  const w = street()
  const bowl = () => {
    const [a, b] = [80, 110].map((dx) => spawnEnemy(w, 'talgwi', X(w, dx), w.player.y))
    Object.assign(a, { st: 'air', vx: 400, hp: 900, max: 900 })
    Object.assign(b, { st: 'move', hp: 900, max: 900 })
    a.fly = { hits: new Set([a]), by: 'throw', dmg: 5 }
    w.fx = []
    flyHit(w, a, b)
    return words(w).filter((t) => t === 'DOUBLE!' || t === '+500')
  }
  assert.deepEqual([bowl(), bowl(), bowl(), bowl()], [['DOUBLE!'], ['DOUBLE!'], ['+500'], ['+500']])
})

test('ARMOR: a poke through her charge says it once, and clanks with a grey spark every time after', () => {
  const w = street(),
    p = w.player
  const e = spawnEnemy(w, 'talgwi', p.x + 30, p.y)
  w.enemies.push(e)
  const poke = () => {
    w.fx = []
    w.sounds.length = 0
    w.time += 1
    w.frames += 60
    Object.assign(p, { st: 'charge', armor: true, poise: 0, inv: 0, hp: 100 })
    assert.equal(w.hurt(1, e), true)
    return [
      words(w).includes('ARMOR'),
      w.fx.some((f) => f.type === 'spark' && f.color === '#c9ced8'),
      w.sounds.some(([s]) => s === 'clank'),
    ]
  }
  assert.deepEqual(poke(), [true, false, true])
  assert.deepEqual(poke(), [false, true, true])
})

test('a boss guards under its own banner: the next guarded swing says GUARD', () => {
  const w = street()
  const e = spawnEnemy(w, 'talgwi', w.player.x + 30, w.player.y)
  Object.assign(e, { type: 'dueok', dir: -1, st: 'move', mv: null, max: 900, hp: 900 })
  w.say('BOSS')
  duelDamage(w, e, { kind: 'bat' }, 100)
  assert.deepEqual(words(w), [])
  w.banner = null
  w.time += 1
  duelDamage(w, e, { kind: 'bat' }, 100)
  assert.deepEqual(words(w), ['GUARD'])
})

test("a move's name shows twice a run, over silence only, and gives way to a teaching line", () => {
  const w = street(),
    p = w.player
  w.combo = 5
  const call = (word) => {
    w.fx = []
    if (word) w.pop(X(w), 100, word)
    p.call = { title: '찍어치기', t: w.time }
    stepWords(w)
    return !!moveName(w)
  }
  assert.equal(call('JUST DODGE'), false, 'a call is up')
  assert.equal(call(), true)
  assert.ok(readouts(w, w.run, {}).includes('call'))
  assert.ok(!readouts(w, w.run, { taught: true }).includes('call'))
  assert.equal(call(), true)
  assert.equal(call(), false, 'the third time the arc and the sound say it')
})

test('a key over the fight goes once she knows it', () => {
  const run = new Run({ seed: 1 })
  for (const [what, n] of [
    ['returns', 3],
    ['homer', 3],
    ['runSwings', 2],
  ]) {
    assert.equal(knows(run, what), false)
    run.tally[what] = n - 1
    assert.equal(knows(run, what), false)
    run.tally[what] = n
    assert.equal(knows(run, what), true)
  }
  // the Z over the ball itself is gone after the first return; the strip keeps on to the third
  run.tally.returns = 1
  assert.deepEqual([knows(run, 'returns', 1), knows(run, 'returns')], [true, false])
})

test('SWEET SPOT is learnt from the contact, shown or not', () => {
  const w = street()
  learn(w)
  assert.ok(!w.run.lesson.sweet)
  w.sweetAt = w.time
  learn(w)
  assert.equal(w.run.lesson.sweet, true)
})

test('BANK is a word twice a run and digits after; a chain cut short leaves its count to fall', () => {
  const w = street()
  const bank = () => {
    w.combo = 40
    w.endCombo()
    return w.banked
  }
  assert.deepEqual([bank().named, bank().named, bank().named], [true, true, false])
  w.combo = 33
  w.endCombo(true)
  assert.equal(w.banked.lost, true)
  assert.equal(w.banked.hits, 33)
})
