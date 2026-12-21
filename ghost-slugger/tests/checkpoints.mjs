// At a regular interval, make a second world from the on-disk format.
// Feed identical buttons until the next save and compare every frame.
// Deliberately enter even the last district without early-stage gear.
import { ROSTER } from '../src/data/characters.js'
import { StreetWorld } from '../src/sim/street.js'
import { Run } from '../src/sim/run.js'
import { Bot } from '../src/sim/bot.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import assert from 'node:assert/strict'

function state(w) {
  const { player: p, run: r } = w
  return [
    w.frames,
    w.time,
    w.phase,
    w.belt.index,
    w.belt.gate,
    w.rng.s,
    w.fxr.s,
    r.score,
    r.kills,
    p.hp,
    p.sp,
    p.st,
    p.x,
    p.y,
    p.t,
    p.z,
    p.frame,
    p.focus,
    p.hitSet?.size,
    p.aimX,
    p.aimY,
    p.relay?.t,
    p.relay?.until,
    p.relay?.swing,
    w.belt.edition,
    w.belt.driveWave,
    w.belt.pulse,
    w.belt.fork,
    w.belt.hunt?.until,
    w.belt.hunt?.aim?.fire,
    w.belt.hunt?.target?.hp,
    w.belt.orb?.phase,
    w.belt.orb?.x,
    w.belt.orb?.y,
    w.belt.orb?.land,
    w.belt.orb?.hits.size,
    w.belt.orb?.echoes.map((a) => [a.x, a.y, a.t, a.hits.size]),
    w.props.filter((k) => k.kind === 'jar').map((k) => [k.x, k.y, k.fly?.hits.size]),
    r.stitches?.levels,
    r.stitches?.roads,
    w.belt.rushing,
    w.landmark?.kind,
    w.landmark?.spent,
    w.landmark?.x,
    w.landmark?.y,
    w.pickups.map((k) => [k.kind, k.x, k.y, k.z, k.loot?.id, k.pair?.loot?.id, k.t]),
    w.shots.map((s) => [s.kind, s.owner, s.x, s.y, s.z, s.atBat?.id, s.rematch]),
    w.boss?.mv?.rally?.step,
    w.boss?.opening?.spent,
    w.enemies.map((e) => [
      e.type,
      e.hp,
      e.st,
      e.t,
      e.x,
      e.y,
      e.z,
      e.poise,
      e.mv?.t,
      e.sig?.t,
      e.kind,
      e.parried,
      e.tell,
    ]),
    w.boss?.mv?.id,
    w.cam.x,
    w.cam.y,
    w.belt.rise,
    ...w.floor,
    w.queue.length,
    w.drive?.age,
    w.floor,
    w.device?.hp,
    w.trial?.kind,
    w.trial?.tally,
    w.trial?.won,
    w.trial?.t,
    w.trial?.act?.x,
    w.trial?.act?.y,
    w.trial?.act?.t,
    w.play?.kind,
    w.play?.n,
    w.play?.wheel?.x,
    w.play?.cub?.z,
    w.play?.posts?.map((a) => a.hp),
    w.result,
  ]
}

let count = 0,
  maxBytes = 0
const actions = new Set()
for (const char of ROSTER)
  for (let stage = 0; stage < 6; stage++) {
    const w = new StreetWorld(new Run({ stage, arcade: true, seed: 85, char }))
    const bot = new Bot('average', 1402)
    let restored,
      next = 200
    for (let i = 0; i < 144000 && !w.result; i++) {
      const inp = bot.frame(w)
      const action =
        w.drive?.kind || w.boss?.mv?.id || (w.player.st === 'atk' ? w.player.atk.pose[0] : w.player.st)
      if ((i >= next || !actions.has(action)) && w.player.hp > 0 && !w.player.dying) {
        next = i + (w.arena ? 119 : 403)
        const snap = JSON.stringify({ state: captureStreet(w), run: w.run })
        const data = JSON.parse(snap)
        restored = restoreStreet(Run.fromJSON(data.run), data.state)
        count++
        maxBytes = Math.max(maxBytes, Buffer.byteLength(snap))
        actions.add(action)
        assert.deepEqual(state(w), state(restored))
      }
      w.step(inp)
      w.sounds.length = 0
      if (restored) {
        restored.step({ ...inp })
        restored.sounds.length = 0
        const live = state(w),
          loaded = state(restored)
        if (JSON.stringify(live) !== JSON.stringify(loaded)) assert.deepEqual(loaded, live)
      }
      if (w.player.st === 'dead' && w.player.t > 1.3) {
        w.respawn()
        restored.respawn()
      }
    }
    assert.equal(w.result, 'clear', char + ' stage ' + (stage + 1) + ' block ' + w.belt.index)
    console.log(char, stage + 1, w.frames, 'frames verified', count, 'cumulative reloads')
  }
console.log('PASS', count, 'checkpoints', maxBytes, 'bytes for largest save', actions.size, 'actions')
