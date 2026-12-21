import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { ROSTER } from '../src/data/characters.js'
import { onBase } from '../src/sim/hit-run.js'

const tap = { a: true, pa: true }
function loadRun(char, dir) {
  const labState = lab(char, dir),
    { p, w, step, add, until } = labState
  w.landmark = null
  w.room.opener = false
  add(33)
  const other = add(103)
  step(tap)
  until((p) => p.st === 'charge' && p.chargeLvl === 2, { a: true })
  step({ ra: true })
  until((p) => onBase(w, p))
  assert.equal(other.lastHitBy, 'fly')
  assert.equal(w.run.tally.hitRuns, 1)
  return labState
}
for (const char of ROSTER)
  for (const dir of [-1, 1]) {
    test(char + ' carries a clean drive into a running strike ' + dir, () => {
      const { w, step, add, until, p } = loadRun(char, dir)
      until((p) => p.st === 'idle')
      step({ x: dir })
      step()
      step({ x: dir })
      until((p) => p.running, { x: dir })
      const third = add(39)
      assert.equal(p.running, true)
      step({ ...tap, x: dir })
      assert.equal(p.atk.relay, true)
      assert.equal(p.atk.breaks, true)
      assert.equal(
        p.atk.title,
        { danbi: '쐐기타', taejin: '비상차기', sori: '회오리장단', gangsoe: '밀어메치기' }[char]
      )
      assert.equal(w.run.tally.runSwings, 1)
      assert.ok(!p.relay)
      until(() => p.hitSet?.has(third))
      assert.ok(w.run.tally.runHits)
      if (char === 'taejin') {
        step(tap)
        until((p) => p.atk?.chase)
      }
    })
  }
test('a planted swing is still a jab and a hit cancels the running opportunity', () => {
  const { w, p, step, until } = loadRun('danbi', 1)
  until((p) => p.st === 'idle')
  step(tap)
  until((p) => p.st === 'atk')
  assert.ok(p.atk.branch)
  assert.ok(p.relay)
  assert.ok(w.hurt(11, w.enemies[1], { dir: -1 }))
  assert.ok(!onBase(w, p))
})
test('the opportunity survives a checkpoint but not waiting indefinitely', () => {
  const { w, load, step, until } = loadRun('taejin', -1)
  const v = load()
  assert.deepEqual(v.player.relay, w.player.relay)
  until((p) => !onBase(v, p), {}, 270)
  step({ x: -1, ...tap })
  assert.ok(!v.player.atk?.relay)
})

for (const char of ROSTER)
  for (const dir of [-1, 1]) {
    test(char + ' spends a drive with one direction and a fresh tap ' + dir, () => {
      const { p, w, step, until } = loadRun(char, dir)
      const sw = p.swingFrame
      assert.equal(p.st, 'atk')
      assert.equal(p.relay.swing, sw)
      step({ ...tap, x: -dir })
      // Turning the other way during the hit pause does not turn the
      // buffered attack back towards the ball.
      until(() => p.atk?.relay, { x: dir })
      assert.equal(p.dir, -dir)
      assert.equal(w.run.tally.breakaways, 1)
      assert.equal(w.run.tally.runSwings, 1)
      assert.ok(!p.relay)
    })
    test(char + ' can pause to aim after the drive ' + dir, () => {
      const { w, p, step, until } = loadRun(char, dir)
      until((p) => p.st === 'idle')
      step({ x: dir, ...tap })
      until((p) => p.atk?.relay, {}, 6)
      assert.equal(w.run.tally.breakaways, undefined)
      assert.equal(w.run.tally.runSwings, 1)
    })
  }
