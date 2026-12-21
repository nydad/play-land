// The COUNTER flash (view/world.js) is drawn by marks.js counterOpen. It must say exactly what the
// sim does (street.js hit): a set swing begun on it counters, and none begun without it does.
import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { Run } from '../src/sim/run.js'
import { World } from '../src/sim/world.js'
import { counterOpen, COUNTER_TELL, FLASH_TIME, COUNTER_SET } from '../src/sim/marks.js'

const tap = { a: true, pa: true }

// Stand set, swing on the frame the wind-up has `left` seconds to go, and report whether the
// flash was up on that frame and whether the blow was countered.
function swingAt(type, left, o = {}) {
  const t = lab()
  const e = t.add(34, type, { tell: 0.6, t: 0, hp: 4000, max: 4000, kind: 'melee', ...o })
  t.p.stillFor = COUNTER_SET + 1
  t.until(() => e.st !== 'tell' || e.tell - e.t <= left + 1e-9)
  const flash = counterOpen(t.w, e)
  t.step(tap)
  for (let i = 0; i < 40 && e.st === 'tell'; i++) t.step()
  return { flash, counter: !!t.w.run.tally.counters }
}

test('a set swing begun on the flash counters; one begun before it does not', () => {
  for (const type of ['talgwi', 'redmask', 'guard', 'tokenimp', 'byeolgam', 'chasa'])
    for (const left of [0.3, 0.25, FLASH_TIME, 0.17, 0.14]) {
      const { flash, counter } = swingAt(type, left)
      assert.equal(flash, left <= FLASH_TIME + 1e-9, type + ' flash at ' + left)
      assert.equal(counter, flash, type + ' counter at ' + left)
    }
})

test('no flash on a wind-up too short to read or aimed away, and no counter off it', () => {
  for (const type of ['talgwi', 'tokenimp']) {
    const short = swingAt(type, 0.15, { tell: COUNTER_TELL - 0.02 })
    assert.deepEqual(short, { flash: false, counter: false }, type + ' short')
    const away = swingAt(type, 0.15, { dir: 1 })
    assert.deepEqual(away, { flash: false, counter: false }, type + ' away')
  }
  // the map's rooms have no COUNTER, so no flash either
  const run = new Run({ seed: 2 })
  run.newStage()
  const w = new World(run, run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight')))
  const e = { st: 'tell', tell: 0.6, t: 0.5, x: w.player.x + 30, dir: -1 }
  assert.equal(counterOpen(w, e), false)
})
