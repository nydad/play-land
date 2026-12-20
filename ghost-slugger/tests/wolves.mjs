// Six hundred frames for a pair approaching from the same side, mirrored across both walls. Count bodies within 20 x 9 world units.
import { World } from '../src/sim/world.js'
import { Run } from '../src/sim/run.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { blankFrame } from '../src/core/input.js'
for (const offset of [0, 16, 36, 130]) {
  let sampled = 0,
    overlapped = 0,
    covers = 0,
    dual = 0,
    attack = 0
  for (const dir of [1, -1])
    for (let seed = 1; seed <= 18; seed++) {
      const run = new Run({ seed, stage: 5, char: 'taejin' }),
        w = new World(run, run.makeRoom(run.choices()[0]))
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
        x: dir === 1 ? w.left + offset : w.right - offset,
        y: [w.floor[0] + 4, 220, w.floor[1] - 4][seed % 3],
        inv: 30,
      })
      const wolves = [0, 1].map((i) =>
        spawnEnemy(w, 'wolf', p.x + dir * (90 + 40 * i), p.y + dir * (i ? seed % 7 : 0))
      )
      wolves.forEach((e) => Object.assign(e, { st: 'move', cd: 0 }))
      w.enemies.push(...wolves)
      for (let i = 0; i < 600; i++) {
        w.step(blankFrame())
        const [a, b] = wolves
        sampled++
        overlapped += +(Math.abs(a.x - b.x) < 20 && Math.abs(a.y - b.y) < 9)
        covers += +wolves.some((e) => Math.abs(e.x - p.x) < 16 && Math.abs(e.y - p.y) < 9)
        dual += +wolves.every((e) => ['tell', 'act'].includes(e.st))
        attack += wolves.filter((e) => e.st === 'tell' && e.t === 0).length
      }
    }
  console.log({ offset, sampled, overlapped, covers, dual, attack })
}
