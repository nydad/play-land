// A completed room can still contain broken frames. Check each simulated tick,
// before life/continue handling can mask an invalid state. Prefer ELITE routes.
// Usage: node tests/physics.mjs [gate=all] [firstSeed=101] [count=10]
import { ROSTER } from '../src/data/characters.js'
import { BACK, FRONT } from '../src/sim/passage.js'
import { SP_CAP } from '../src/data/spirit.js'
import { Bot } from '../src/sim/bot.js'
import { FLEE_TIME } from '../src/sim/yagwang.js'
import { playStreet } from './lib/street.mjs'
import { Footing } from './lib/footing.mjs'
import { playRun, DOJO_MAX } from './lib/sim.mjs'
import { setProfile } from '../src/data/feats.js'
import assert from 'node:assert/strict'

// A timeout is a room this bot did not finish, which is not always one that nobody can. Hand the
// very same room to the expert and say how it went: seconds to clear it, or 'never'.
function takeOver(w) {
  const bot = new Bot('expert', 7),
    at = w.belt.index
  for (let f = 0; f < 3600; f++) {
    w.step(bot.frame(w))
    w.sounds.length = 0
    if (w.player.st === 'dead' && w.player.t > 1.3) w.respawn()
    if (w.result || w.phase === 'go' || w.belt.index !== at) return +(f / 60).toFixed(1)
  }
  return 'never'
}

const legacy = process.argv.includes('--legacy')
const lineup = legacy ? ROSTER.slice(0, 2) : ROSTER
const gates = process.argv[2] && process.argv[2] !== 'all' ? [Number(process.argv[2])] : [0, 5, 10]
const first = Number(process.argv[3] ?? 101)
const count = Number(process.argv[4] ?? 10)
assert.ok(Number.isSafeInteger(first) && first > 0 && Number.isSafeInteger(count) && count > 0)
for (const gate of gates) {
  assert.ok(Number.isInteger(gate) && gate >= 0 && gate <= 10)
  let frames = 0,
    rooms = 0,
    failed = 0
  for (let seed = first; seed < first + count; seed++)
    for (const char of lineup) {
      setProfile(gate ? null : {})
      const skill = gate ? 'expert' : seed % 2 ? 'novice' : 'average'
      const errors = new Map()
      const footing = new Footing()
      let last
      const fail = (message, w) => {
        if (!errors.has(message))
          errors.set(message, {
            stage: w.stage + 1,
            room: w.room.kind,
            frame: w.frames,
            st: w.player.st,
            hp: w.player.hp,
            z: w.player.z,
          })
      }
      const result = (legacy ? playRun : playStreet)({
        char,
        seed,
        gate,
        elites: true,
        skill,
        // the slowest novice takes about 300 s over the last boss: only a fight that never ends is a fault
        maxBoss: 420,
        meta: gate ? DOJO_MAX : {},
        inspectFrame(w) {
          frames++
          last = w
          const p = w.player
          if (!Number.isFinite(p.x + p.y + p.z + p.hp + p.sp + w.run.score)) fail('invalid player value', w)
          if (p.sp < 0 || p.sp > SP_CAP) fail('SP out of range', w)
          if (p.hp < 0 || p.hp > w.b.maxHp) fail('HP out of range', w)
          if (p.hp <= 0 && !p.dying && p.st !== 'dead' && p.st !== 'out') fail('active at zero HP', w)
          if (p.hp <= 0 && (w.phase === 'clear' || w.result === 'clear')) fail('clear during KO', w)
          if ((p.st === 'walk' || p.st === 'idle') && p.z !== 0) fail('feet off the floor', w)
          if (w.phase === 'fight' && (p.y < w.floor[0] - 0.01 || p.y > w.floor[1] + 0.01))
            fail('outside playable floor', w)
          if (w.belt) {
            if (p.x < w.left - 0.01 || p.x > w.right + 0.01) fail('outside camera', w)
            if (w.cam.x > w.belt.gate + 0.01 || w.cam.x < 0) fail('invalid scroll', w)
            const rise = (w.cam.y - w.room.y0) * (w.room.path?.dir ?? w.room.pass?.dir ?? 1)
            if (
              rise < -0.01 ||
              rise > w.belt.rise + 0.01 ||
              Math.abs(w.floor[0] - w.cam.y - BACK) > 0.01 ||
              Math.abs(w.floor[1] - w.cam.y - FRONT) > 0.01
            )
              fail('invalid landing', w)
            if (w.tokens.melee < 0 || w.tokens.ranged < 0) fail('negative token count', w)
            if (w.trans) fail('scene cut', w)
            for (const a of [
              w.trial?.act,
              w.play?.wheel,
              w.play?.cub,
              w.landmark,
              w.boss?.mv?.target,
              ...(w.play?.posts || []),
              ...(w.trial?.helpers || []),
            ])
              if (a && !Number.isFinite(a.x + a.y))
                fail('invalid moving objective ' + (w.trial?.kind || w.play?.kind), w)
            if (w.player.dodges < 0 || w.player.dodges > w.b.dodges) fail('dodges out of range', w)
            if (w.player.ride) fail('unexpected mount', w)
            const a = w.belt.orb
            if (a) {
              if (!Number.isFinite(a.x + a.y + a.z + a.t + a.land.x + a.land.y)) fail('invalid pitch', w)
              if (
                a.phase === 'back' &&
                (a.land.y < w.floor[0] - 0.01 ||
                  a.land.y > w.floor[1] + 0.01 ||
                  a.land.x < w.left - 0.01 ||
                  a.land.x > w.right + 0.01)
              )
                fail('unreachable home plate', w)
              if (a.echoes.length > 2 || a.echoes.some((v) => !Number.isFinite(v.x + v.y + v.t)))
                fail('invalid double', w)
            }
            for (const s of w.shots)
              if (s.kind === 'yagwang' && !s.gone) {
                const m = s.trail
                // a thief running off with its loot has no footprint: it hurts nobody (yagwang.js flee)
                const away = s.flee
                if (
                  away &&
                  (!s.loot || m || s.flee.t > FLEE_TIME || !Number.isFinite(s.x + s.y + s.z + s.flee.t))
                )
                  fail('invalid getaway', w)
                if (
                  s.owner === 'e' &&
                  !away &&
                  (!m ||
                    !Number.isFinite(m.x + m.y + m.t + m.life + s.z) ||
                    m.t < 0 ||
                    m.t >= m.life ||
                    (m.n !== 0 && m.n !== 1))
                )
                  fail('shoe thief without a print', w)
                if (s.owner === 'p' && (m || !s.reflected || !(s.hits instanceof Set)))
                  fail('bad shoe return', w)
              }
            const mark = w.belt.hunt?.aim
            if (mark && !Number.isFinite(mark.fire + mark.y + mark.dir)) fail('invalid coin mark', w)
            if (w.belt.fork && w.belt.hunt) fail('overlapping hunts', w)
            for (const k of w.pickups)
              if (k.pair && (k.pair.pair !== k || k.pair.gone || k.gone)) fail('broken seal pair', w)
            for (const a of [...w.shots, ...w.items, ...w.pickups, ...w.props])
              if (!Number.isFinite(a.x + a.y)) fail('invalid field object', w)
          }
          // the last net (sim/stray.js) must never have had to catch anyone
          if (w.belt?.strays) fail('stray dropped back in', w)
          if (w.belt) for (const e of footing.check(w)) fail(`off the floor: ${e.type} ${e.st}`, w)
          for (const e of w.enemies) {
            if (!Number.isFinite(e.x + e.y + e.hp + e.z)) fail('invalid enemy value', w)
            if (w.belt && e.st === 'move' && e.z > 0.01 && e.def.ai !== 'swoop' && e.def.ai !== 'yeon')
              fail('floating walker ' + e.type, w)
            if (w.belt && e.def.ai === 'yeon' && e.st === 'move' && e.z > 34)
              fail('kite above cruising height', w)
            if (
              w.belt &&
              e.st === 'tell' &&
              e.def.ai === 'yeon' &&
              (!e.aim?.reel || !Number.isFinite(e.aim.reel.x + e.aim.reel.y))
            )
              fail('unreachable reel', w)
            if (e.hp <= 0 && !e.dead && !e.gone && !e.ally) fail('active enemy at zero HP', w)
          }
        },
      })
      rooms += (legacy ? result.log : result.legs).length
      const unfinished = legacy
        ? result.log.filter((f) => !f.cleared)
        : result.districts.filter((f) => f.timeout)
      const bosses = legacy
        ? result.log.filter((f) => f.cleared && f.kind === 'boss').length
        : result.districts.length
      if (errors.size || unfinished.length || bosses !== 6) {
        failed++
        console.error(
          JSON.stringify({
            gate,
            char,
            seed,
            skill,
            errors: Object.fromEntries(errors),
            expertClears: unfinished.length && last.belt ? takeOver(last) : undefined,
            unfinished,
          })
        )
      }
    }
  console.log(JSON.stringify({ gate, first, count, runs: count * lineup.length, frames, rooms, failed }))
  if (failed) process.exitCode = 1
}
