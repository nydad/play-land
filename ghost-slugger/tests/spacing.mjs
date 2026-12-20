// Measure crowding in eight repeatable nights. Count active grounded opponents in view.
// Ignore hit stops, bosses, bonus targets, knockdowns and entry animation.
import { World } from '../src/sim/world.js'
import { playRun } from './lib/sim.mjs'

const groups = ['opening group', 'other fights S1–3', 'fights S4–6'].map((name) => ({
  name,
  ticks: 0,
  narrow: 0,
  wide: 0,
  spread: 0,
  walking: 0,
  diagonal: 0,
}))
const step = World.prototype.step
World.prototype.step = function (input) {
  const result = step.call(this, input)
  if (this.phase !== 'fight' || this.room.kind === 'bonus' || this.hitstop || this.boss) return result
  const active = this.enemies.filter(
    (e) => !e.dead && !e.ally && ['move', 'tell', 'act', 'rec'].includes(e.st) && this.onScreen(e.x, 4)
  )
  if (active.length < 3) return result
  const group = groups[this.room.opener && !this.area ? 0 : this.stage < 3 ? 1 : 2]
  const ys = active.map((e) => e.y)
  const spread = Math.max(...ys) - Math.min(...ys)
  group.ticks++
  group.narrow += Number(spread < 12)
  group.wide += Number(spread > 25)
  group.spread += spread
  for (const e of active)
    if (e.st === 'move') {
      group.walking++
      if (Math.abs(e.vy) > 8 && Math.abs(e.vx) > 12) group.diagonal++
    }
  return result
}
try {
  for (let seed = 1; seed <= 8; seed++) {
    const r = playRun({ seed, skill: seed % 2 ? 'average' : 'novice', char: seed % 3 ? 'danbi' : 'taejin' })
    if (r.stuck) throw new Error('Room timeout on seed ' + seed)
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
    'diagonal',
    percent(g.diagonal, g.walking)
  )
}
