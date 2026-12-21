// Hit the festival spirits through the game controller. No direct call
// to an attack, damage or enemy-brain routine should be necessary.
import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { inMark, inMelee } from '../src/sim/marks.js'
import { ROSTER } from '../src/data/characters.js'

const tap = { a: true, pa: true }
function challenge(type, char = 'danbi', dir = 1) {
  const v = lab(char, dir),
    { p, add, until } = v
  const d = { paengi: 142, yeon: 136, tokki: 54, baekjeong: 72 }[type]
  v.foe = add(d, type, { cd: 0, st: 'move', hp: 74, max: 74, frame: 0 })
  until(() => v.foe.st === 'tell')
  assert.ok(v.foe.aim)
  assert.equal(v.foe.aim.source, v.foe)
  return v
}
for (const char of ROSTER) {
  test(char + ' knocks a spinning top back through the next body', () => {
    const { p, w, step, add, until, foe } = challenge('paengi', char)
    const back = add(172)
    until(() => foe.st === 'act' && foe.x - p.x <= 69)
    step(tap)
    until(() => !!w.run.tally.batTops)
    assert.equal(foe.st, 'air')
    assert.ok(foe.fly.clean)
    assert.ok(foe.vx > 400)
    until(() => back.lastHitBy === 'fly')
    assert.equal(w.stats.hurt, 0)
  })
  test(char + ' breaks the reel under the kite and keeps walking', () => {
    const { p, w, step, until, foe } = challenge('yeon', char)
    const k = foe.aim.reel
    assert.notEqual(k.x, foe.x)
    assert.ok(inMark(foe.aim, p))
    assert.ok(Math.abs(k.y - p.y) > 24)
    step(tap)
    until(() => p.st === 'idle')
    assert.ok(!k.cut && !foe.dead)
    until(() => Math.abs(k.y - p.y) < 4, { y: Math.sign(k.y - p.y) })
    step(tap)
    until(() => !!w.run.tally.cutKites)
    assert.ok(k.cut && foe.dead)
    assert.equal(foe.st, 'air')
    for (let i = 0; i < 114; i++) step({ x: 1 })
    assert.ok(!w.hazards.some((h) => h.source === foe))
    assert.equal(w.stats.hurt, 0)
  })
}
test('a launched mallet leaves a physical rice skewer once', () => {
  const { w, foe, p, step, until } = challenge('tokki')
  assert.ok(inMark(foe.aim, p))
  step(tap)
  until((p) => p.setup)
  step({ ...tap, y: -1 })
  until(() => !!w.run.tally.riceCakes)
  assert.equal(foe.st, 'air')
  assert.equal(w.pickups.filter((k) => k.meal === 3).length, 1)
  assert.equal(w.stats.hurt, 0)
  assert.ok(!w.hazards.some((h) => h.kind === 'shock'))
})
test('step off the fixed cleaver lane and bait a friendly strike', () => {
  const { w, p, add, until, foe } = challenge('baekjeong')
  const other = add(30)
  const edge = foe.aim.y
  assert.ok(inMelee(foe.aim, p))
  until(() => foe.st === 'act', { y: -1 })
  assert.equal(foe.aim.y, edge)
  assert.ok(!inMelee(foe.aim, p))
  assert.equal(w.run.tally.crossCuts, 1)
  assert.equal(w.stats.hurt, 0)
  assert.equal(other.st, 'air')
})
for (const type of ['tokki', 'yeon', 'paengi', 'baekjeong']) {
  test('ignoring ' + type + ' after a reload still lets the attack land on the marked spot', () => {
    const { load, until } = challenge(type)
    const w = load()
    const foe = w.enemies[0]
    assert.equal(
      w.hazards.find((h) => h.source === foe),
      foe.aim
    )
    until(() => w.stats.hurt > 0)
    assert.ok(w.stats.hurt <= w.b.maxHp * 0.31)
    until(() => foe.st === 'rec')
    assert.equal(foe.z, 0)
  })
}
