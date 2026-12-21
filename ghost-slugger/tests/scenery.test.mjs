import test from 'node:test'
import assert from 'node:assert/strict'
import { scenery, repeats, flights, seam, split, PARALLAX } from '../src/view/scenery.js'
import { crossings, px } from '../src/view/wayfinding.js'
import { district, HIGH, nextTo } from '../src/data/districts.js'
import { W } from '../src/core/util.js'
import { Run } from '../src/sim/run.js'
import { makeStreet } from '../src/sim/street.js'
import { STAGES } from '../src/data/stages.js'
import { fixedRun } from './lib/nights.mjs'

const street = (stage, seed, up, make = (o) => new Run(o)) => {
  const run = make({ stage, seed, arcade: true })
  if (up != null) run.stitches.roads[stage] = { up }
  return { stage, blocks: makeStreet(run), belt: { edition: 7, winding: true } }
}
function* nights(seeds = 24) {
  for (let stage = 0; stage < 6; stage++)
    for (let seed = 1; seed <= seeds; seed++) for (const up of [true, false]) yield [stage, seed, up]
}
// the floors under one screen from x
const under = (floors, x) => {
  const last = floors.findLastIndex((f) => f.x <= x)
  return floors.filter((f, i) => i >= last && f.x < x + W).map((f) => f.n)
}

test('a boss arena keeps the floor of the street that leads to it, from edge to edge', () => {
  // brick, turf, train roof, deck, plate and lacquer
  const arena = [0, 3, 2, 4, 5, 7]
  for (const [stage, seed, up] of nights()) {
    const w = street(stage, seed, up)
    const { floors, panels } = scenery(w)
    const at = px(w.blocks.at(-1).at)
    assert.deepEqual(under(floors, at), [arena[stage]], `STAGE ${stage + 1} seed ${seed}`)
    assert.equal(panels.at(-1).plate, 2)
    assert.equal(district(stage, Infinity, true).ground, arena[stage])
  }
})

test('the high road stands on a floor of its own district', () => {
  for (const [stage, seed] of nights(6)) {
    const own = new Set(
      street(stage, seed, false).blocks.map((b) => district(stage, b.row ?? Infinity).ground)
    )
    assert.ok(own.has(HIGH[stage].ground), `STAGE ${stage + 1}`)
    for (const f of scenery(street(stage, seed, true)).floors) assert.ok(own.has(f.n), `STAGE ${stage + 1}`)
  }
})

test('no painting stands next to itself or comes back while it is still on the screen', () => {
  const check = (w, name) => {
    const { panels } = scenery(w)
    const seen = new Map()
    for (const { plate, x, width, alt } of panels) {
      if (seen.has(plate)) assert.ok(x - seen.get(plate) >= W, `${name}: ${plate} at ${x}`)
      seen.set(plate, x + width)
      assert.ok(!alt, name)
    }
    // the arena's own landmark waits for the arena
    assert.equal(panels.filter((p) => p.plate === 2).length, 1, name)
  }
  for (const [stage, seed, up] of nights()) check(street(stage, seed, up), `STAGE ${stage + 1} seed ${seed}`)
  for (let stage = 0; stage < 6; stage++) check(street(stage, 3, null, fixedRun), `7.0 STAGE ${stage + 1}`)
})

test('a street never leans on one painting: twice, three times where its own rows ask for it', () => {
  for (const [stage, seed, up] of nights(60)) {
    const shown = new Map()
    for (const { plate } of scenery(street(stage, seed, up)).panels)
      shown.set(plate, (shown.get(plate) ?? 0) + 1)
    const most = [1, 2, 6].includes(stage + 1) ? 2 : 3
    for (const [plate, n] of shown) assert.ok(n <= most, `STAGE ${stage + 1} seed ${seed}: ${plate} x${n}`)
  }
})

test('a road locking in changes nothing that is already on the screen', () => {
  const far = 1.2 * PARALLAX
  const view = (w) => {
    const { at } = w.blocks.find((b) => b.alley)
    const edge = Math.round(at * far) + W + 12
    const { panels, floors } = scenery(w)
    return [
      panels
        .filter((p) => p.x < edge)
        .map((p) => [p.plate, p.x, p.x + p.width < edge ? p.width : 'on past the edge']),
      floors.filter((f) => f.x < px(at) + W + 12),
    ]
  }
  let n = 0
  for (const [stage, seed, up] of nights()) {
    const open = street(stage, seed)
    if (!open.blocks.some((b) => b.alley)) continue
    assert.deepEqual(view(street(stage, seed, up)), view(open), `STAGE ${stage + 1} seed ${seed}`)
    n++
  }
  assert.ok(n > 200)
})

test('a long stretch is split so its own painting can come back', () => {
  for (let width = 641; width < 2600; width += 7) {
    const parts = split(width)
    assert.equal(
      parts.reduce((a, b) => a + b),
      width
    )
    for (const p of parts) assert.ok(p >= 300 && p <= 640, `${width}: ${parts}`)
    if (parts.length === 3) assert.ok(parts[1] >= W)
  }
  assert.deepEqual(split(1900, true), [1900])
})

test('every painting a street can show belongs to its district', () => {
  for (const [stage, seed, up] of nights()) {
    const { plates, bossPlate } = STAGES[stage]
    const own = new Set([...plates, bossPlate, 0, 1, 2])
    assert.ok(own.has(HIGH[stage].plate))
    for (const p of [0, 1, ...plates])
      for (const q of nextTo(stage, p)) assert.ok(own.has(q.plate), String(q.plate))
    for (const { plate } of scenery(street(stage, seed, up)).panels)
      assert.ok(own.has(plate), `STAGE ${stage + 1} seed ${seed}: ${plate}`)
  }
})

test('a landing hands over to the next floor under its last step', () => {
  for (const [stage, seed, up] of nights()) {
    const w = street(stage, seed, up)
    const { floors } = scenery(w)
    for (const { q, end } of crossings(w))
      if (q) assert.ok(!floors.some((f) => f.x > end && f.x < end + 60), `STAGE ${stage + 1} seed ${seed}`)
  }
})

test('a repeated floor strip meets its own reflection at every join', () => {
  for (const width of [236, 284])
    for (const origin of [-900, -37, 0, 210]) {
      const row = repeats(-12, W + 12, width, origin)
      assert.equal(row[0].x, -12)
      assert.equal(row.at(-1).x + row.at(-1).n, W + 12)
      for (const [i, a] of row.entries()) {
        assert.ok(a.n > 0 && a.u >= 0 && a.u + a.n <= width)
        const b = row[i + 1]
        if (!b) continue
        assert.equal(a.x + a.n, b.x)
        // the same source column on both sides
        const right = a.back ? a.u : a.u + a.n - 1,
          left = b.back ? b.u + b.n - 1 : b.u
        assert.equal(right, left)
        assert.equal(b.k, a.k + 1)
      }
    }
})

test('a cut between two pictures keeps to where they agree and never jumps a column', () => {
  // a joint that wanders between 6 and 16
  const joint = (y) => 11 + Math.round(5 * Math.sin(y / 9))
  const path = seam(24, 200, (x, y) => (x === joint(y) ? 0 : 100))
  assert.equal(path.length, 200)
  for (const [y, x] of path.entries()) {
    assert.equal(x, joint(y))
    if (y) assert.ok(Math.abs(x - path[y - 1]) <= 1)
  }
  // a strip that loops runs on unflipped, column after column
  const row = repeats(-12, W + 12, 208, -37, false)
  for (const [i, a] of row.entries()) {
    assert.equal(a.back, false)
    assert.equal(a.u, (((a.x + 37) % 208) + 208) % 208)
    if (row[i + 1]) assert.equal(a.u + a.n, 208)
  }
})

test('flights leave no slit between them and none of them stands in the arena', () => {
  assert.deepEqual(
    flights(
      [
        [0, 300],
        [360, 640],
        [900, 1200],
      ],
      true
    ),
    [
      [0, 640],
      [900, 1200],
    ]
  )
  let moved = 0
  for (const [stage, seed, up] of nights()) {
    const w = street(stage, seed, up)
    const arena = px(w.blocks.at(-1).at) - 8
    for (const { q, spans } of crossings(w)) {
      const before = JSON.stringify(spans)
      const out = flights(spans, !!q, arena)
      // a view: the cached crossings are not touched
      assert.equal(JSON.stringify(spans), before)
      if (q) for (let i = 1; i < out.length; i++) assert.ok(out[i][0] - out[i - 1][1] >= 130)
      else
        for (const [i, [a, b]] of out.entries()) {
          assert.ok(b <= arena)
          assert.equal(b - a, spans[i][1] - spans[i][0])
          moved += +(b !== spans[i][1])
        }
    }
  }
  assert.ok(moved > 0)
})
