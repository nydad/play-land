// Repeat identical, passive encounters. Six enemies converge on a stationary
// invulnerable target. No AI player, hit reactions or changing builds.
import { World } from '../src/sim/world.js'
import { Run } from '../src/sim/run.js'
import { blankFrame } from '../src/core/input.js'
import { spawnEnemy } from '../src/sim/enemy.js'

const idle = blankFrame()
for (const group of [
  [0, 1, 2],
  [3, 4, 5],
]) {
  let samples = 0,
    piles = 0,
    lines = 0,
    tells = 0,
    cases = 0,
    crossings = 0,
    walking = 0
  for (const stage of group)
    for (let seed = 1; seed <= 12; seed++)
      for (const dir of [-1, 1]) {
        const run = new Run({ char: seed % 2 ? 'danbi' : 'taejin', stage, seed })
        const room = run.makeRoom(run.choices()[0])
        const w = new World(run, { ...room, kind: 'fight', timer: null, cars: null, mod: null })
        Object.assign(w, {
          phase: 'fight',
          wave: 0,
          queue: [{ type: 'talgwi', delay: 80 }],
          props: [],
          items: [],
          gim: null,
        })
        const p = w.player
        Object.assign(p, {
          x: dir === 1 ? w.left + 5 : w.right - 5,
          y: [w.floor[0] + 3, Math.round((w.floor[0] + w.floor[1]) / 2), w.floor[1] - 3][seed % 3],
          inv: 30,
        })
        const types =
          seed % 2
            ? ['saseul', 'guard', 'talgwi', 'saseul', 'talgwi', 'guard']
            : ['talgwi', 'blossom', 'saseul', 'talgwi', 'jeoseung', 'talgwi']
        types.forEach((type, i) => {
          const x = p.x + dir * (64 + i * 21)
          const y = w.floor[0] + ((w.floor[1] - w.floor[0]) * (((i + seed) % 6) + 1)) / 7
          const e = spawnEnemy(w, type, x, y)
          e.st = 'move'
          w.enemies.push(e)
        })
        cases++
        for (let f = 0; f < 600; f++) {
          w.step(idle)
          if (f < 60 || w.hitstop || w.phase !== 'fight') continue
          const active = w.enemies.filter((e) => !e.dead && ['move', 'rec', 'act', 'tell'].includes(e.st))
          if (active.length < 3) continue
          samples++
          piles += +(active.filter((e) => Math.abs(e.x - p.x) < 60 && Math.abs(e.y - p.y) < 18).length >= 3)
          const ys = active.map((e) => e.y)
          lines += +(Math.max(...ys) - Math.min(...ys) < 12)
          for (const e of active) {
            if (e.st === 'tell' && e.t === 0) tells++
            if (e.st === 'move') {
              walking++
              crossings += +(Math.abs(e.vx) > 12 && Math.abs(e.vy) > 8)
            }
          }
        }
      }
  console.log(
    JSON.stringify({ from: group[0] + 1, cases, samples, piles, lines, tells, diagonal: crossings / walking })
  )
}
