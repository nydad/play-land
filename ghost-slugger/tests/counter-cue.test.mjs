// The COUNTER flash (view/world.js) is drawn by player.js counterFlash (marks.js counterOpen). It
// must say exactly what the sim does (street.js hit, player.js strike): a set tap begun on it
// counters, and none begun without it does. Too far, too late, too short, turned away: no flash,
// no counter.
import test from 'node:test'
import assert from 'node:assert/strict'
import { lab } from './lib/lab.mjs'
import { Run } from '../src/sim/run.js'
import { World } from '../src/sim/world.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { blankFrame } from '../src/core/input.js'
import { counterFlash, counterSet, counterStar } from '../src/sim/player.js'
import { COUNTER_TELL, COUNTER_LATE, FLASH_TIME } from '../src/sim/marks.js'

const tap = { ...blankFrame(), a: true, pa: true }
const clone = (w) => {
  const d = JSON.parse(JSON.stringify({ r: w.run, s: captureStreet(w) }))
  return restoreStreet(Run.fromJSON(d.r), d.s)
}
const flash = counterFlash

// A street world in which this foe has just begun its own wind-up, of its own kind.
function windUp(type, char = 'danbi') {
  for (const start of [50, 70, 90, 30, 120]) {
    const t = lab(char)
    const e = t.add(start, type, { st: 'move', t: 0, tell: 0, hp: 4000, max: 4000, cd: 0 })
    e.frame = e.def.sprite[0]
    for (let i = 0; i < 400; i++) {
      t.step()
      if (e.st === 'tell' && e.tell >= COUNTER_TELL && e.t < 0.02) return t.w
    }
  }
  assert.fail(type + ' never wound up')
}
// Put her `dx` in front of the foe, let the wind-up run to `left`, stand her set and tap.
function trial(w0, dx, left, as) {
  const w = clone(w0)
  const e = w.enemies.find((o) => o.st === 'tell')
  const p = w.player
  if (as) w.b.atkSpeed = as
  Object.assign(p, { x: e.x + e.dir * dx, y: e.y, dir: -e.dir })
  while (e.st === 'tell' && e.tell - e.t > left + 1e-6) {
    w.step(blankFrame())
    p.stillSince = p.calmSince = w.time - 1
  }
  const open = flash(w, e)
  w.step(tap)
  for (let j = 0; j < 40 && e.st === 'tell'; j++) w.step(blankFrame())
  return { open, counter: !!w.run.tally.counters }
}

test('the flash shows exactly when a set tap counters: near and far, early and late', () => {
  const seen = { near: 0, far: 0, late: 0 }
  // melee, kick, pike (its live tip reaches further), parry, lunge, arrow, spark, axe whirl, dive
  for (const type of [
    'talgwi',
    'gaeguri',
    'chang',
    'geomgwi',
    'wolf',
    'gungsu',
    'tokenimp',
    'axechain',
    'mulgwi',
  ]) {
    const w0 = windUp(type)
    for (const dx of [30, 50, 80, 110])
      for (const left of [FLASH_TIME, 0.17, 0.14, 0.12, 0.1, 0.08, 0.05]) {
        const { open, counter } = trial(w0, dx, left)
        assert.equal(open > 0, counter, `${type} at ${dx} px, ${left} s left`)
        if (counter) seen.near++
        else if (left >= 0.12) seen.far++
        else seen.late++
      }
  }
  // the cue is not vacuous: it shows, and it stays off both out of reach and too late
  assert.ok(seen.near > 40 && seen.far > 20 && seen.late > 10, JSON.stringify(seen))
})

test('a faster bat keeps the flash on longer; the white star is the last of it', () => {
  const frames = {}
  for (const as of [1, 1.35]) {
    const w0 = windUp('talgwi', 'gangsoe')
    let last = null
    frames[as] = 0
    for (let f = 13; f >= 2; f--) {
      const { open, counter } = trial(w0, 40, f / 60, as)
      assert.equal(open > 0, counter, `x${as} at ${f} frames left`)
      if (open > 0) [last, frames[as]] = [open, frames[as] + 1]
    }
    assert.ok(last > 0 && last <= COUNTER_LATE, 'the flash ends white, x' + as)
  }
  assert.ok(frames[1.35] > frames[1], JSON.stringify(frames))
})

// The star is full only when she is set for it: a batter walking in, or stopped for less than
// COUNTER_SET, sees it hollow, and her tap does not counter.
test('the full star needs her standing still; moving, it is hollow and a tap does not counter', () => {
  const w0 = windUp('talgwi')
  const seen = { full: 0, hollow: 0 }
  for (const still of [0, 0.1, 0.2, 0.25, 0.27, 0.28, 0.29, 0.3, 0.35, 1, 'walk', 'lane'])
    for (const left of [0.17, 0.14, 0.12, 0.1]) {
      const w = clone(w0)
      const e = w.enemies.find((o) => o.st === 'tell')
      const p = w.player
      Object.assign(p, { x: e.x + e.dir * 40, y: e.y, dir: -e.dir })
      while (e.st === 'tell' && e.tell - e.t > left + 1e-6) {
        w.step(blankFrame())
        p.stillSince = p.calmSince = w.time - 1
      }
      // walking along the street (a step this frame), or stepping up or down the lanes (still)
      if (still === 'walk') Object.assign(p, { st: 'walk', vx: -e.dir * 92, vy: 0 })
      else if (still === 'lane') Object.assign(p, { st: 'walk', vx: 0, vy: 58 })
      else p.stillSince = p.calmSince = w.time - still
      if (!(flash(w, e) > 0)) continue
      const set = counterSet(w)
      w.step(tap)
      for (let j = 0; j < 40 && e.st === 'tell'; j++) w.step(blankFrame())
      assert.equal(set, !!w.run.tally.counters, `still ${still}, ${left} s left`)
      seen[set ? 'full' : 'hollow']++
    }
  assert.ok(seen.full >= 12 && seen.hollow >= 15, JSON.stringify(seen))
})

// What world.js draws (counterStar): a tap on the full star keeps it full (or white) on every frame
// until the bat lands, never the hollow one that says she moved; a swing thrown where no star was
// never lights one; and in the air there is none, since a tap there is an air swing.
test('a COUNTER on its way keeps the full star; a whiff never lights one; none in the air', () => {
  const seen = { held: 0, whiff: 0, air: 0 }
  for (const char of ['danbi', 'gangsoe'])
    for (const type of ['talgwi', 'geomgwi', 'chang'])
      for (const dx of [30, 50, 110])
        for (const left of [0.2, 0.14, 0.09]) {
          const w = clone(windUp(type, char))
          const e = w.enemies.find((o) => o.st === 'tell')
          const p = w.player
          Object.assign(p, { x: e.x + e.dir * dx, y: e.y, dir: -e.dir })
          while (e.st === 'tell' && e.tell - e.t > left + 1e-6) {
            w.step(blankFrame())
            p.stillSince = p.calmSince = w.time - 1
          }
          const lit = counterStar(w, e)
          w.step(tap)
          const shown = []
          for (let j = 0; j < 40 && e.st === 'tell' && !w.run.tally.counters; j++) {
            shown.push(counterStar(w, e))
            w.step(blankFrame())
          }
          const id = `${char} ${type} ${dx} px, ${left} s left: ${lit} then ${shown}`
          if (lit === 'full' || lit === 'late') {
            assert.ok(w.run.tally.counters, id)
            assert.ok(
              shown.every((s) => s === 'full' || s === 'late'),
              id
            )
            seen.held++
          } else if (!lit) {
            assert.ok(!w.run.tally.counters && shown.every((s) => !s), id)
            seen.whiff++
          }
        }
  // a jump: her stance still counts as set, but the star goes out while she is off the floor
  const w = clone(windUp('talgwi'))
  const e = w.enemies.find((o) => o.st === 'tell')
  const p = w.player
  Object.assign(p, { x: e.x + e.dir * 40, y: e.y, dir: -e.dir })
  p.stillSince = p.calmSince = w.time - 1
  w.step({ ...blankFrame(), b: true, pb: true })
  for (let j = 0; j < 30 && e.st === 'tell'; j++) {
    if (p.z > 0) {
      assert.equal(counterStar(w, e), null, 'in the air at ' + j)
      seen.air++
    }
    w.step(blankFrame())
  }
  assert.ok(seen.held >= 15 && seen.whiff >= 10 && seen.air >= 5, JSON.stringify(seen))
})

test('a boss wind-up in reach flashes and counters', () => {
  for (const left of [FLASH_TIME, 0.14, 0.1]) {
    const t = lab()
    const e = t.add(34, 'chasa', { tell: 0.6, t: 0, hp: 4000, max: 4000, kind: 'melee' })
    t.until(() => e.tell - e.t <= left + 1e-9)
    t.p.stillSince = t.p.calmSince = t.w.time - 1
    assert.ok(flash(t.w, e) > 0, 'chasa flash at ' + left)
    t.step(tap)
    for (let i = 0; i < 40 && e.st === 'tell'; i++) t.step()
    assert.ok(t.w.run.tally.counters, 'chasa counter at ' + left)
  }
})

test('no flash on a wind-up too short to read or aimed away, and no counter off it', () => {
  for (const [o, why] of [
    [{ tell: COUNTER_TELL - 0.02 }, 'short'],
    [{ dir: 1 }, 'away'],
  ]) {
    const t = lab()
    const e = t.add(34, 'talgwi', { tell: 0.6, t: 0, hp: 4000, max: 4000, kind: 'melee', ...o })
    e.t = e.tell - 0.15
    t.p.stillSince = t.p.calmSince = t.w.time - 1
    assert.equal(flash(t.w, e), 0, why)
    t.step(tap)
    for (let i = 0; i < 40 && e.st === 'tell'; i++) t.step()
    assert.equal(t.w.run.tally.counters ?? 0, 0, why)
  }
  // the map's rooms have no COUNTER, so no flash either
  const run = new Run({ seed: 2 })
  run.newStage()
  const w = new World(run, run.makeRoom(run.map.nodes.find((n) => n.kind === 'fight')))
  const e = { st: 'tell', tell: 0.6, t: 0.5, x: w.player.x + 30, y: w.player.y, dir: -1, def: { w: 9 } }
  assert.equal(flash(w, e), 0)
})
