// HEAT (sim/heat.js): a clean night turns the street up a step a district, a lost life drops it
// to zero, and it survives a suspend.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { impactDamage } from '../src/sim/damage.js'
import { heatOf, heatClear, HEAT_CAP, HEAT_STEP } from '../src/sim/heat.js'

const fresh = () => new Run({ char: 'danbi', seed: 7, arcade: true })

test('every district cleared without losing a life adds a step, up to the cap', () => {
  const run = fresh()
  assert.equal(heatOf(run), 0)
  for (let i = 1; i <= HEAT_CAP + 2; i++) {
    heatClear(run)
    assert.equal(heatOf(run), Math.min(HEAT_CAP, i))
  }
})

test('a lost life drops it to zero at once, and that district adds nothing', () => {
  const run = fresh()
  heatClear(run)
  heatClear(run)
  assert.equal(heatOf(run), 2)
  run.lives--
  assert.equal(heatOf(run), 0)
  heatClear(run)
  assert.equal(heatOf(run), 0)
  heatClear(run)
  assert.equal(heatOf(run), 1)
})

test('an extend, even right after a lost life, neither heats nor hides the loss', () => {
  const run = fresh()
  heatClear(run)
  run.lives++
  run.extends++
  assert.equal(heatOf(run), 1)
  // lost a life, then scored an extend before the next blow
  run.lives--
  run.lives++
  run.extends++
  assert.equal(heatOf(run), 0)
})

test('a CONTINUE counts as a lost life', () => {
  const run = fresh()
  heatClear(run)
  heatOf(run)
  run.lives = 0
  heatOf(run)
  run.continueRun()
  assert.equal(heatOf(run), 0)
})

test('a suspended run keeps its heat; casual and teaching nights stay cold', () => {
  const run = fresh()
  heatClear(run)
  heatClear(run)
  const back = Run.fromJSON(JSON.parse(JSON.stringify(run)))
  assert.equal(heatOf(back), 2)
  back.casual = true
  assert.equal(heatOf(back), 0)
  const night = new Run({ char: 'danbi', seed: 7, arcade: true, night: 1 })
  heatClear(night)
  assert.equal(heatOf(night), 0)
  // a save from before HEAT starts cold and never reads a loss it did not see
  const old = JSON.parse(JSON.stringify(fresh()))
  for (const k of ['heat', 'heatCt', 'heatHeld', 'heatMiss']) delete old[k]
  const r = Run.fromJSON(old)
  assert.equal(heatOf(r), 0)
  heatClear(r)
  assert.equal(heatOf(r), 1)
})

test('a street blow grows by a step of heat, the limit on a single blow with it', () => {
  const run = fresh()
  run.stage = 2
  const w = new StreetWorld(run)
  const foe = { def: {}, dmgMul: 1 }
  const cold = impactDamage(w, 10, foe, {})
  const coldCap = impactDamage(w, 500, foe, { down: true })
  assert.ok(coldCap < w.b.maxHp / 3)
  heatClear(run)
  heatClear(run)
  const m = 1 + 2 * HEAT_STEP
  assert.ok(Math.abs(impactDamage(w, 10, foe, {}) - cold * m) <= 1)
  const hotCap = impactDamage(w, 500, foe, { down: true })
  assert.ok(Math.abs(hotCap - coldCap * m) <= 1)
  assert.ok(hotCap < (w.b.maxHp / 3) * (1 + HEAT_CAP * HEAT_STEP))
})
