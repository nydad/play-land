// Repeat the solo checks with a new profile per seed. Order the rows by
// sample, skill and seed so two builds can be compared with a plain diff.
// Usage: node tests/solo-log.mjs > solo-runs.csv
import assert from 'node:assert/strict'
import { isMainThread, Worker, workerData, parentPort } from 'node:worker_threads'
import { playRun } from './lib/sim.mjs'
import { World } from '../src/sim/world.js'
import { setProfile } from '../src/data/feats.js'

if (isMainThread) {
  const samples = [
    ['open', 'danbi', 1],
    ['open', 'taejin', 1],
    ['fresh', 'danbi', 1],
    ['fresh', 'danbi', 21],
  ]
  const getRows = (spec) =>
    new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: spec })
      const rows = []
      worker.on('message', (row) => rows.push(row))
      worker.on('error', reject)
      worker.on('exit', (code) => {
        if (code || rows.length !== 60) reject(new Error('Incomplete sample ' + spec.join('/')))
        else resolve(rows)
      })
    })
  const rows = (await Promise.all(samples.map(getRows))).flat()
  console.log(
    'profile,character,skill,seed,continues,deaths,rooms,frames,boss_projectile_hits,boss1_sec,boss2_sec,boss3_sec,boss4_sec,boss5_sec,boss6_sec'
  )
  for (const row of rows) console.log(row.join(','))
} else {
  const [setup, char, first] = workerData
  const hurt = World.prototype.hurt
  const last = new WeakMap()
  let shots = 0
  World.prototype.hurt = function (dmg, src, o) {
    const result = hurt.call(this, dmg, src, o)
    if (result === true && o?.shot && src?.def?.boss) {
      assert.notEqual(last.get(src), this.frames, 'Two hits from the same boss volley')
      last.set(src, this.frames)
      shots++
    }
    return result
  }
  for (const skill of ['novice', 'average', 'expert']) {
    for (let seed = first; seed < first + 20; seed++) {
      setProfile(setup === 'fresh' ? {} : null)
      shots = 0
      let frames = 0
      const r = playRun({
        char,
        skill,
        seed,
        gate: 0,
        meta: {},
        inspectFrame(w) {
          frames++
          const p = w.player
          if (
            ((p.st === 'walk' || p.st === 'idle') && p.z !== 0) ||
            p.hp < 0 ||
            p.hp > w.b.maxHp ||
            (p.hp === 0 && !p.dying && p.st !== 'dead' && p.st !== 'out') ||
            !Number.isFinite(p.x + p.y + p.z + p.hp)
          )
            throw new Error(
              JSON.stringify({
                setup,
                char,
                skill,
                seed,
                frame: w.frames,
                stage: w.stage + 1,
                hp: p.hp,
                z: p.z,
                state: p.st,
              })
            )
        },
      })
      assert.equal(r.stuck, 0, [setup, char, skill, seed, 'room timeout'].join(' '))
      assert.equal(r.log.filter((x) => x.kind === 'boss' && x.cleared).length, 6)
      parentPort.postMessage([
        setup,
        char,
        skill,
        seed,
        r.run.continues,
        r.totalDeaths,
        r.log.length,
        frames,
        shots,
        ...r.run.bossTimes,
      ])
    }
  }
}
