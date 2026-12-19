import { Run } from '../src/game.js'
import { chaseBot } from '../src/chase.js'
import { pathToFileURL } from 'node:url'
// Keep this controller self-contained for the browser and the movie renderer.
// They inject the chase controller separately for the bike round.
export function bot(g, p, skill) {
  if (!p.hp || g.transit) return {}
  if (g.go) return g.nav
  if (g.phase === 'bonus') {
    const b = g.derby
    return { pressed: !!(b.flight && b.ball.x < 309 && !b.swing) }
  }
  const d = (e) => Math.hypot(e.x - p.x, (e.y - p.y) * 1.5)
  const t = g.enemies.filter((e) => e.hp > 0).sort((a, b) => d(a) - d(b))[0]
  if (!t) return { x: 1 }
  const dx = t.x - p.x,
    dy = t.y - p.y,
    ax = Math.abs(dx)
  const threat = g.enemies.some((e) => e.mode === 'wind' && e.clock < 0.15 && d(e) < (e.range || 200) + 80)
  const mark = g.marks.some((m) => m.time < 0.15 && d(m) < m.r)
  const dodge = skill > 1 && (threat || mark) && !p.roll && !p.inv
  if (!skill) return { attack: true }
  return {
    x: ax > 84 || dodge ? Math.sign(dx) : 0,
    y: Math.abs(dy) > 14 ? Math.sign(dy) : 0,
    attack: ax < 117 || g.shots.some((s) => !s.owner && d(s) < 148),
    dodge,
    special: p.energy === 100 && (g.boss || g.enemies.length >= 2),
  }
}
export function drive(g, p, skill) {
  return g.phase === 'bonus' && g.derby.kind === 'chase' ? chaseBot(g, p) : bot(g, p, skill)
}
export function simulate({ level = 1, duo = false, skill = 1, kit = 0, seed = 1 } = {}) {
  const g = new Run({ level, kit, seed, duo })
  const trace = []
  let frames = 0
  for (; frames < 60 * 600; frames++) {
    if (['pick', 'lost', 'won'].includes(g.phase)) {
      trace.push([g.stage + 1, Math.round(g.elapsed), ...g.players.map((p) => p.hp), g.perks.at(-1)])
      if (g.phase !== 'pick') break
      g.choose(0)
    }
    g.tick(
      1 / 60,
      g.players.map((p) => drive(g, p, skill))
    )
  }
  return { g, trace, frames }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  for (const [level, skill, duo] of [
    [0, 1, false],
    [1, 1, false],
    [1, 2, false],
    [2, 1, false],
    [2, 2, false],
    [1, 1, true],
    [2, 2, true],
  ]) {
    const stats = []
    for (let seed = 1; seed <= 12; seed++) {
      const { g, trace, frames } = simulate({ level, skill, seed, duo })
      if (seed === 1 && level === 1 && !duo) console.log('traces', trace)
      stats.push([g.cleared, Math.round(frames / 60), g.phase, g.reflects])
    }
    const avg = (i) => Math.round((stats.reduce((n, s) => n + s[i], 0) / stats.length) * 10) / 10
    console.log({
      level,
      skill,
      duo,
      avg: avg(0),
      wins: stats.filter((s) => s[2] === 'won').length,
      duration: avg(1),
      reflects: avg(3),
      stuck: stats.filter((s) => s[1] >= 600).length,
    })
  }
}
