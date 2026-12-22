// Streets for tests. A night now draws its own street from the seed
// (sim/night.js). The fixed 7.0 street, every row in order, is still
// played to the end of a district suspended by 7.0, and the set pieces
// written against its row numbers are checked on it.
import { Run } from '../../src/sim/run.js'
import { makeStreet } from '../../src/sim/street.js'
import { ROUTES } from '../../src/data/route.js'

export function fixedRun(o) {
  const run = new Run(o)
  const cols = ROUTES[run.stage].length
  run.map = { nodes: Array.from({ length: cols + 1 }, (_, id) => ({ id, col: id, kind: 'street' })), cols }
  return run
}

// The first night from `o.seed` whose street has a block like this.
export function nightWith(o, pick) {
  const from = o.seed ?? 1
  for (let seed = from; seed < from + 600; seed++) {
    const run = new Run({ arcade: true, ...o, seed })
    const block = makeStreet(run).find(pick)
    if (block) return { run, index: block.index, block }
  }
  throw Error('No night has that block')
}
