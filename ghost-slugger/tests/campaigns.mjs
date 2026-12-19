import { Run } from '../src/game.js'
import { drive } from './sim.mjs'
import { strict as assert } from 'node:assert'
// Cross the three route decisions with both local party sizes and the choice
// of taking or passing every optional doorway. No flags, HP or actor positions
// are modified. Keep every run deterministic so a failure can be replayed.
const results = []
for (const duo of [false, true])
  for (const bypass of [false, true])
    for (let mask = 0; mask < 8; mask++) {
      const seed = 704 + mask
      const g = new Run({ duo, kit: 0, level: 1, seed })
      const doors = new Set(),
        wardens = new Set(),
        bonuses = new Map(),
        risks = new Set()
      const meta = JSON.stringify({ seed, duo, bypass, mask })
      let frames = 0
      while (!['won', 'lost'].includes(g.phase)) {
        if (++frames > 36000) throw Error('Timeout ' + meta + ' stage ' + g.stage + ' wave ' + g.wave)
        if (g.phase === 'pick') {
          const risk = g.stage % 3 === 0 && !!(mask & (1 << (g.stage / 3)))
          g.choose(0, risk)
          if (risk) risks.add(g.stage)
        }
        if (g.transit) doors.add(g.stage)
        if (g.warden) wardens.add(g.warden.warden)
        if (g.phase === 'bonus') bonuses.set(g.stage, g.derby.kind ?? 'derby')
        const inputs = g.players.map((p) => (g.go && g.door?.optional && bypass ? { x: 1 } : drive(g, p, 2)))
        g.tick(1 / 60, inputs)
        assert.ok(
          Number.isFinite(g.cam) &&
            g.players.every((p) => Number.isFinite(p.x + p.y + p.z) && p.hp >= 0 && p.hp <= p.max),
          meta
        )
      }
      assert.equal(g.phase, 'won', meta)
      assert.equal(g.cleared, 9, meta)
      assert.deepEqual([...wardens], [0, 1, 2], meta)
      assert.deepEqual(
        [...bonuses],
        [
          [2, 'chase'],
          [5, 'derby'],
        ],
        meta
      )
      assert.deepEqual(
        [...risks],
        [1, 4, 7].filter((_, i) => mask & (1 << i)),
        meta
      )
      const expected = bypass
        ? [...(!(mask & 1) ? [1] : []), 3, ...(mask & 2 ? [4] : []), 6, ...(mask & 4 ? [7] : [])]
        : [0, 1, 3, 4, 6, 7]
      assert.deepEqual([...doors], expected, meta)
      results.push({ duo, bypass, mask, frames, doors: doors.size, memories: g.memories.length })
    }
console.log(
  'Completed',
  results.length,
  'normal campaigns. Cooperative',
  results.filter((r) => r.duo).length,
  'indoor visits',
  results.reduce((n, r) => n + r.doors, 0),
  'all ticket clues',
  results.filter((r) => r.memories === 3).length
)
