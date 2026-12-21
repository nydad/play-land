// Measure crowding over eight repeatable nights per slugger. Count active grounded opponents in view.
// Ignore hit stops, bosses, bonus targets, knockdowns and entry animation.
import { ROSTER } from '../src/data/characters.js'
import { World } from '../src/sim/world.js'
import { playStreet } from './lib/street.mjs'
import { playRun } from './lib/sim.mjs'

const groups = ['fights S1–3', 'fights S4–6'].map((name) => ({
  name,
  ticks: 0,
  crowded: 0,
  crowdedWall: 0,
  walls: 0,
  narrow: 0,
  wide: 0,
  spread: 0,
  walking: 0,
  diagonal: 0,
  overlapping: 0,
}))
const step = World.prototype.step
World.prototype.step = function (input) {
  const result = step.call(this, input)
  if (this.phase !== 'fight' || this.room.kind === 'bonus' || this.hitstop || this.boss) return result
  const active = this.enemies.filter(
    (e) => !e.dead && !e.ally && ['move', 'tell', 'act', 'rec'].includes(e.st) && this.onScreen(e.x, 4)
  )
  if (active.length < 3) return result
  const group = groups[this.stage < 3 ? 0 : 1]
  const ys = active.map((e) => e.y)
  const spread = Math.max(...ys) - Math.min(...ys)
  group.ticks++
  const p = this.player
  const crowded = active.filter((e) => Math.abs(e.x - p.x) < 60 && Math.abs(e.y - p.y) < 18).length >= 3
  group.crowded += Number(crowded)
  if (Math.min(p.x - this.left, this.right - p.x) < 50) {
    group.walls++
    group.crowdedWall += Number(crowded)
  }
  group.narrow += Number(spread < 12)
  group.wide += Number(spread > 25)
  group.spread += spread
  for (const e of active)
    if (e.st === 'move') {
      group.walking++
      if (active.some((o) => o !== e && Math.abs(e.x - o.x) < 15 && Math.abs(e.y - o.y) < 10))
        group.overlapping++
      if (Math.abs(e.vy) > 8 && Math.abs(e.vx) > 12) group.diagonal++
    }
  return result
}
try {
  const legacy = process.argv.includes('--legacy')
  for (const char of legacy ? ROSTER.slice(0, 2) : ROSTER)
    for (let seed = 1; seed <= 8; seed++) {
      const skill = seed % 2 ? 'average' : 'novice'
      let w
      const r = (legacy ? playRun : playStreet)({ seed, skill, char, inspectFrame: (now) => (w = now) })
      const late = r.districts?.at(-1).timeout
      if (r.stuck || late) {
        // Say where the floor is: on the stairs a street's y runs below zero, so a ghost at -259 can
        // be standing right in front of her.
        const at = late ? ` floor ${w.floor} x ${w.left}..${w.right} ` + JSON.stringify(late) : ''
        throw new Error(`Room timeout: ${char} ${skill} seed ${seed}` + at)
      }
    }
} finally {
  World.prototype.step = step
}
for (const g of groups) {
  if (!g.ticks || !g.walking) throw new Error('No samples for ' + g.name)
  const percent = (n, total = g.ticks) => Math.round((100 * n) / total) + '%'
  console.log(
    g.name,
    g.ticks,
    'ticks, <12',
    percent(g.narrow),
    '>25',
    percent(g.wide),
    'mean spread',
    (g.spread / g.ticks).toFixed(1),
    'overlap',
    ((100 * g.overlapping) / g.walking).toFixed(2) + '%',
    'diagonal',
    percent(g.diagonal, g.walking),
    '3+ within 60×18',
    ((100 * g.crowded) / g.ticks).toFixed(2) + '%',
    'at wall',
    g.crowdedWall + '/' + g.walls,
    ((100 * g.crowdedWall) / g.walls).toFixed(2) + '%'
  )
}
