import { Rng } from '../core/util.js'
import { LINEUPS, ALLEYS } from '../data/night.js'
import { ROUTES, CAST } from '../data/route.js'
import { encounter } from '../data/encounters.js'
import { ENEMIES } from '../data/enemies.js'

// Seeded separately from attacks, drops and the boss's rule. A continue,
// a different slugger or a different route choice cannot reroute the rest
// of the night. Nothing from this RNG is rolled at a checkpoint.
function lot(run, index) {
  return new Rng(run.seed ^ Math.imul(13 + run.stage, 0xcb9b3c7d) ^ Math.imul(index + 1, 0x6f04fdb7))
}

const volleys = new Set(Array.from('julv7hzo연'))
const weight = (code) => ENEMIES[CAST[code.toLowerCase()]].hp
const rear = (code) => code !== code.toLowerCase()
const packSize = (word) => word.reduce((sum, c) => sum + weight(c), 0)

// Reserve a real appearance for every local, even if it is the only
// appearance of that enemy on the entire route. Keep the first pair
// of lessons and every landmark's opening serve intact.
export function streetScore(run) {
  const s = run.stage
  const scores = ROUTES[s].map((part, i) => encounter(s, i))
  const fork = ALLEYS[s].at
  const locals = new Set()
  const order = ['line', 'rush', 'trap']
  const positions = (i, j) => (scores[i].field && !j) || (!s && !i && j < 2)
  // One spot is replaced by the two alley leads. A rare enemy may have
  // every other appearance in that same alley (the depot's stoker).
  const alleySlot = (i, j, k) => i === fork && !j && k === (scores[i].field === 'stones' ? 1 : 0)
  for (const [i, plan] of scores.entries()) {
    for (const [j, word] of plan.groups.entries())
      if (positions(i, j))
        for (const [k, c] of [...word].entries()) if (!alleySlot(i, j, k)) locals.add(c.toLowerCase())
  }
  // Reserve the first eligible appearance of every local.
  for (let i = 0; i < scores.length; i++) {
    const plan = scores[i]
    const rng = lot(run, i)
    if (i % 3 === 0) rng.shuffle(order)
    const tactic = order[i % 3]
    plan.tactic = tactic
    plan.groups = plan.groups.map((word, j) => {
      if (positions(i, j)) return word
      const chars = Array.from(word)
      const open = []
      for (let k = 0; k < chars.length; k++) {
        const c = chars[k].toLowerCase()
        if (alleySlot(i, j, k)) continue
        if (!locals.has(c)) locals.add(c)
        else if (!rear(chars[k]) && !(k === 0 && (i === fork || plan.field))) open.push(k)
      }
      if (open.length === 0) return word
      const start = packSize(chars)
      const candidates = rng.shuffle([...LINEUPS[s][tactic]])
      const slots = rng
        .shuffle(open)
        .slice(0, 2)
        .sort((a, b) => a - b)
      for (const pair of candidates) {
        const trial = chars.slice()
        for (const [n, k] of slots.entries()) trial[k] = pair[n]
        if (
          trial.join('') === word ||
          Math.abs(packSize(trial) - start) > Math.max(24, start * 0.17) ||
          trial.filter((c) => volleys.has(c.toLowerCase())).length > 2 ||
          slots.some((k) => trial.filter((c) => c.toLowerCase() === trial[k]).length > 2)
        )
          continue
        return trial.join('')
      }
      return word
    })
  }
  return scores
}

// Change where to turn, not the distance budget. An escalator, lift,
// or other continuous landmark still has to connect its own landings.
export function bend(run, i, path, pass, field) {
  if (!path || (!run.stage && i < 2) || pass?.kind === 'lift') return
  const rng = lot(run, i + 127)
  const alley = ALLEYS[run.stage]
  const choice = run.stitches?.roads?.[run.stage]
  // Keep the same ramp profile before and after the runner commits.
  // Drawing a random direction only on approach shifted the stairs.
  if (i === alley.at) {
    path.dir = choice?.up ? -1 : 1
  } else if (!field && !pass && rng.chance(0.44)) path.dir *= -1
  if (field) return
  const profile = rng.int(0, 2)
  if (profile === 0 || path.height < 74) return
  // A level approach with a late ramp, or a climb followed by a long
  // landing. Keep two-axis input useful even on the short terraces.
  const early = profile === 1
  const x = path.width,
    y = path.height
  path.points = [
    { x: 0, y: 0 },
    { x: Math.round(x * (early ? 0.13 : 0.39)), y: early ? Math.round(y * 0.43) : 0 },
    { x: Math.round(x * (early ? 0.32 : 0.63)), y: Math.round(y * (early ? 0.8 : 0.24)) },
    { x: Math.round(x * (early ? 0.7 : 0.83)), y },
    { x, y },
  ]
}

// These are lead-ins, not scripted attacks. The same tells, caps on
// simultaneous attackers and counters still apply once they arrive.
export function arrange(plan, members, i, opener) {
  if (opener || (plan.field && i === 0) || members.length < 2) return
  const a = members.filter((q) => q.side !== 'L')
  if (a.length < 2) return
  const [first, second] = a
  if (plan.tactic === 'line') {
    second.side = 'R'
    second.lane = first.lane
    second.delay = first.delay + 0.42
  } else if (plan.tactic === 'rush') {
    second.lane = 3 - first.lane
    second.delay = first.delay + 0.09
    if (second.side === 'R' && second.type !== 'byeolgam') second.side = 'B'
  } else if (plan.tactic === 'trap') {
    // Let a lone body land before the bait springs behind it.
    const flank = members.find((q) => q.side === 'L')
    if (flank) flank.delay = Math.max(flank.delay, 0.84)
  }
}

export function dressAlley(run, block) {
  const alley = ALLEYS[run.stage]
  if (block.index !== alley.at) return
  const choice = run.stitches?.roads?.[run.stage]
  if (!choice) return
  const up = choice.up
  block.name = up ? alley.high : alley.low
  block.upper = up
  const entries = block.waves[0].list
  // A charging vanguard must remain in front of Inwangsan's cairn.
  const q = entries[block.field === 'stones' ? 1 : 0]
  q.type = CAST[up ? alley.gold : alley.guard]
  q.side = 'R'
  q.lane = up ? 0 : 3
  q.delay = 0.03
  q.affix = []
  q.elite = up
  q.gold = up
  if (up) {
    for (const wave of block.waves.slice(1)) {
      const escort = wave.list.find((m) => m.side !== 'L' && !m.elite && m.type !== 'byeolgam')
      if (escort) escort.side = 'B'
    }
  }
}
