import assert from 'node:assert/strict'
import { Run } from '../../src/sim/run.js'
import { StreetWorld } from '../../src/sim/street.js'
import { spawnEnemy } from '../../src/sim/enemy.js'
import { captureStreet, restoreStreet } from '../../src/sim/checkpoint.js'
import { blankFrame } from '../../src/core/input.js'

export function lab(char = 'danbi', dir = 1) {
  let w = new StreetWorld(new Run({ seed: 11, char, arcade: true, locked: [] }))
  Object.assign(w, {
    queue: [{ delay: 300, type: 'talgwi' }],
    phase: 'fight',
    phaseT: 4,
    props: [],
    items: [],
    gim: null,
    enemies: [],
  })
  Object.assign(w.player, { dir, x: 155, inv: 0 })
  const step = (frame = {}) => w.step({ ...blankFrame(), ...frame })
  const until = (ok, hold = {}, limit = 140) => {
    for (let i = 0; i < limit && !ok(w.player); i++) step(hold)
    assert.ok(
      ok(w.player),
      String(ok) + ' at frame ' + w.frames + ' (' + w.player.st + ' ' + w.player.frame + ')'
    )
  }
  const add = (dx = 30, type = 'talgwi', opt = {}) => {
    const e = spawnEnemy(w, type, w.player.x + dir * dx, w.player.y)
    w.enemies.push(
      Object.assign(
        e,
        { st: 'tell', t: 0, tell: 20, hp: 200, max: 200, dir: -dir, inv: 0, frame: e.def.sprite[2] },
        opt
      )
    )
    return e
  }
  function load() {
    const d = JSON.parse(JSON.stringify({ r: w.run, s: captureStreet(w) }))
    w = restoreStreet(Run.fromJSON(d.r), d.s)
    return w
  }
  return { w, p: w.player, step, until, add, load }
}
