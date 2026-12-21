import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { ROSTER } from '../src/data/characters.js'
import { COUNTER_TIME, spearTip } from '../src/sim/marks.js'

function steel(char, type, dir = 1) {
  const trial = lab(char, dir)
  const { add, until, w } = trial
  w.landmark = null
  trial.e = add(type === 'chang' ? 81 : 34, type, { cd: 0, st: 'move' })
  until(() => trial.e.st === 'tell')
  return trial
}
const tap = { a: true, pa: true }
for (const char of ROSTER)
  for (const dir of [1, -1]) {
    test(char + ' drives the polearm back from outside body range ' + dir, () => {
      const { w, p, e, step, until } = steel(char, 'chang', dir)
      until(() => spearTip(e) && e.tell - e.t <= 0.16)
      assert.equal(spearTip(e).active, false)
      step(tap)
      until(() => w.run.tally.spearReturns)
      assert.equal(w.run.tally.counters, 1)
      assert.equal(e.st, 'air')
      assert.equal(w.stats.hurt, 0)
      assert.ok(e.fly?.clean)
      assert.ok(e.vx * dir > 400)
      assert.ok((e.x - p.x) * dir > 65)
    })
    test(char + ' catches the sword on its flash after an early parry ' + dir, () => {
      const { w, p, e, step, until } = steel(char, 'geomgwi', dir)
      const aim = e.aim,
        duration = e.tell
      step(tap)
      until(() => e.parried)
      assert.equal(e.hp, e.max)
      assert.ok(!p.setup && !w.combo)
      assert.ok(e.tell < duration)
      assert.equal(e.aim, aim)
      until(() => e.tell - e.t <= COUNTER_TIME + 0.04)
      step(tap)
      until(() => e.st === 'air')
      assert.equal(w.run.tally.parried, 1)
      assert.equal(w.run.tally.counters, 1)
      assert.equal(w.stats.hurt, 0)
    })
  }
test('an early reach misses the distant polearm and the thrust continues', () => {
  const { w, e, step, until } = steel('danbi', 'chang')
  step(tap)
  until(() => e.st === 'rec')
  assert.equal(e.hp, e.max)
  assert.ok(w.stats.hurt > 0)
})
test('the sentry riposte is committed to the lit row after saving', () => {
  const { w, e, step, until, load } = steel('danbi', 'geomgwi')
  step(tap)
  until(() => e.parried)
  const n = load(),
    guard = n.enemies[0]
  assert.equal(guard.aim.source, guard)
  until(() => guard.st === 'rec', { y: -1 })
  assert.equal(n.stats.hurt, 0)
  assert.ok(Math.abs(n.player.y - guard.aim.y) > guard.aim.depth)
})
