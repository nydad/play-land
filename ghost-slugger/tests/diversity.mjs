// Measure opponents independent of door, order and arrival time. A
// comparison by position also avoids counting a different hill upstream
// as a completely new street. Use 6.0's actual suspended-game generator.
import { makeStreet } from '../src/sim/street.js'
import { firstBall, offers } from '../src/sim/fork.js'
import { jarAt } from '../src/sim/fortune.js'
import assert from 'node:assert/strict'

const n = Number(process.argv[2] || 60)
assert.ok(Number.isSafeInteger(n) && n > 1)
const types = (row) => row.list.map((q) => q.type).sort()
const roster = (b) => b.waves.flatMap(types).sort()
const ids = (bs) => new Set(bs.flatMap(roster))
function describe(sites) {
  const records = [...sites.values()]
  const different = records.filter((counts) => counts.size > 1)
  const matches = records.flatMap((q) => [...q.values()]).reduce((sum, v) => sum + v * (v - 1), 0)
  return {
    total: records.length,
    changed: different.length,
    identical: records.length - different.length,
    changedPairs: 1 - matches / (records.length * n * (n - 1)),
  }
}
// Count replacements even when more than one of the same opponent
// enters. Per seed and pack, k copies of X contribute X#1 ... X#k.
// A matching copy survives in a pair exactly when both contain it.
function replacements(packs) {
  let total = 0,
    same = 0
  for (const keys of packs.values()) {
    const copies = new Map()
    let size
    for (const [key, freq] of keys) {
      const row = JSON.parse(key)
      size ??= row.length
      assert.equal(row.length, size)
      for (const [index, type] of row.entries()) {
        const k = type + '/' + (index - row.indexOf(type))
        copies.set(k, (copies.get(k) ?? 0) + freq)
      }
    }
    total += size
    for (const freq of copies.values()) same += freq * (freq - 1)
  }
  const count = total - same / (n * (n - 1))
  return { total, meanChanged: count, share: count / total }
}
function measure(edition, choice) {
  const fields = new Map()
  const add = (name, key, spec) => {
    if (!fields.has(name)) fields.set(name, new Map())
    const field = fields.get(name)
    const id = JSON.stringify(spec)
    if (!field.has(key)) field.set(key, new Map())
    const site = field.get(key)
    site.set(id, (site.get(id) || 0) + 1)
  }
  for (let seed = 1; seed <= n; seed++) {
    const stitches = firstBall(seed)
    for (let stage = 0; stage < 6; stage++) {
      const r = { stage, seed, gate: 0, stitches }
      if (choice) {
        const opt = offers(r),
          id = opt[choice]
        stitches.roads[stage] = { up: choice === 'up', id, bonus: false }
        stitches.levels[id] = (stitches.levels[id] || 0) + 1
      }
      const blocks = makeStreet(r, false, true, edition)
      if (edition === 7) {
        const old = makeStreet(r, false, true, 6)
        assert.deepEqual(ids(blocks), ids(old), 'roster on stage ' + stage + ' seed ' + seed)
        for (const [i, b] of blocks.entries()) {
          assert.equal(b.travel, old[i].travel)
          assert.equal(b.cost, old[i].cost)
          assert.equal(b.waves.length, old[i].waves.length)
        }
        add('jar', stage, jarAt(seed, stage))
      }
      for (const b of blocks) {
        const index = stage + '/' + b.index
        if (b.kind === 'boss') {
          add('boss', index, b.rule)
          continue
        }
        add('street', index, [b.end - b.at, b.y1 - b.y0, b.path?.points])
        add('roster', index, roster(b))
        for (const [i, row] of b.waves.entries()) {
          add('packs', index + '/' + i, types(row))
          add(
            'entrance',
            index + '/' + i,
            row.list.map((q) => [q.side, q.lane])
          )
        }
      }
    }
  }
  const summary = Object.fromEntries([...fields].map(([k, v]) => [k, describe(v)]))
  return { ...summary, opponents: replacements(fields.get('packs')) }
}
const report = {
  seeds: n,
  v6: measure(6),
  v7: measure(7),
  upper: measure(7, 'up'),
  lower: measure(7, 'down'),
}
if (n >= 60) {
  assert.equal(report.v6.roster.changed, 0)
  assert.equal(report.v6.opponents.share, 0)
  assert.ok(report.v7.packs.changedPairs > 0.68)
  for (const m of [report.v7, report.upper, report.lower]) {
    assert.ok(m.roster.changed >= 90)
    assert.ok(m.street.changed >= 40)
  }
}
console.log(JSON.stringify(report, null, 2))
