// Pair a fork at the frame where its signs actually appear. Allow reaction
// time, move (never teleport) and then play on to the boss with a fresh
// copy of the same average player. node tests/alleys.mjs 10 > alleys.csv
import { strict as assert } from 'node:assert'
import { MAX_SEAM } from '../src/data/seams.js'
import { ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { Bot } from '../src/sim/bot.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { blankFrame } from '../src/core/input.js'
import { playStreet } from './lib/street.mjs'

// Move straight for 200 ms after seeing the signs, then aim for the
// chosen row. The same inputs are used in the full campaign comparison.
function steer(w, up, frames) {
  const f = blankFrame()
  f.x = 1
  const dy = w.floor[0] + (up ? 14 : 71) - w.player.y
  if (frames >= 12 && Math.abs(dy) > 5) f.y = Math.sign(dy)
  return f
}

function branch(snapshot, up) {
  const saved = JSON.parse(snapshot)
  const run = Run.fromJSON(saved.run)
  const w = restoreStreet(run, saved.state)
  const p = w.player,
    b = w.belt
  const { stage, seed } = run
  assert.ok(b.fork && !run.stitches.roads[stage])
  const offer = b.fork[up ? 'up' : 'down']
  const start = [p.hp, w.b.maxHp, p.sp, run.lives, run.continues, w.frames, w.rng.s, run.rng.s]
  const original = { ...run.tally }
  const ai = new Bot('average', seed + 99)
  const extra = (k) => (run.tally[k] || 0) - (original[k] || 0)
  let frames = 0,
    deaths = 0,
    hurt = 0,
    at = 0,
    health = 0,
    spirit = 0
  while (!w.arena && !w.result && frames < 60 * 900) {
    const pending = !!b.fork
    const f = pending ? steer(w, up, frames) : ai.frame(w)
    const before = w.stats.hurt,
      hp = p.hp,
      sp = p.sp
    w.step(f)
    w.sounds.length = 0
    frames++
    if (!w.arena) hurt += w.stats.hurt - before
    if (pending && !b.fork) {
      at = frames
      health = p.hp - hp
      spirit = p.sp - sp
    }
    if (p.st === 'dead' && p.t > 1.3) {
      deaths++
      const credit = run.lives <= 0
      if (credit) run.continueRun()
      else run.lives--
      w.respawn()
      if (credit) p.sp = run.sp
    }
  }
  const road = run.stitches.roads[stage]
  const key = [run.char, seed, stage, up].join('/')
  assert.ok(w.arena && at && road, key + ' failed to reach boss')
  assert.equal(road.up, up, key + ' could not change row')
  assert.equal(road.id, offer)
  assert.equal(extra('goldWon') + extra('goldMiss'), +up)
  assert.ok(extra('thieves') <= 2 * Number(up))
  return {
    start,
    row: [
      offer,
      at,
      health,
      spirit,
      +road.bonus,
      extra('thieves'),
      extra('lostShoes'),
      extra('batThief'),
      hurt,
      deaths,
      p.hp,
      frames,
    ],
  }
}
const fields = [
  'power',
  'turn_frames',
  'health',
  'sp',
  'crown',
  'thieves',
  'shoe_hits',
  'bat_thief',
  'damage',
  'deaths',
  'at_boss_hp',
  'frames',
]
const n = Number(process.argv[2] || 10)
assert.ok(Number.isSafeInteger(n) && n > 0)
// --whole carries the consequences of all six choices through the
// last boss. Only steer while the signs are up. Keep the same bot,
// resources and world all the way through each campaign.
// Read only what is visible when the sign appears. A trip to the
// shelter can heal, awaken a power or unlock a bank shot. Otherwise
// take the chance on a crown. No knowledge of future drops or attacks.
function readSign(w) {
  const { up, down } = w.belt.fork
  const levels = w.run.stitches.levels
  if (w.player.hp <= w.b.maxHp * 0.38) return false
  if (levels[down] === MAX_SEAM - 1) return false
  const canBank = Object.keys(levels).some((id) => w.b.schools.has(id))
  if (!canBank && w.b.schools.has(down) && !w.b.schools.has(up)) return false
  return true
}
function whole(char, seed, skill, decide) {
  const ai = new Bot(skill, seed + 99)
  const choices = []
  let t = 0
  const bot = {
    frame(w) {
      if (w.belt.fork) {
        const up = (choices[w.stage] ??= decide(w))
        return steer(w, up, t++)
      }
      t = 0
      return ai.frame(w)
    },
  }
  const r = playStreet({ char, seed, skill, bot, gate: 0, meta: {} })
  const id = [char, seed, skill, choices].join('/')
  assert.ok(r.districts.length === 6 && r.districts.every((d) => !d.timeout), id)
  assert.equal(choices.length, 6, id)
  assert.deepEqual(
    r.stitches.roads.map((q) => q.up),
    choices,
    id
  )
  const levels = Object.values(r.stitches.levels)
  const totals = [
    Math.round(r.s * 60),
    r.ct,
    r.districts.reduce((n, d) => n + d.deaths, 0),
    levels.length,
    levels.filter((v) => v === MAX_SEAM).length,
    ...['goldWon', 'thieves', 'lostShoes', 'batThief', 'serves', 'returns', 'ballDamage'].map(
      (k) => r.tally[k] || 0
    ),
  ]
  return { choices, totals }
}
const signs = process.argv.includes('--signs')
if (signs || process.argv.includes('--whole')) {
  const keys = [
    'frames',
    'continues',
    'deaths',
    'powers',
    'awakened',
    'crowns',
    'thieves',
    'hits',
    'reflected',
    'pitches',
    'returns',
    'ball_damage',
  ]
  const ways = signs ? ['read', 'shift'] : ['up', 'down']
  if (signs) keys.unshift('path')
  console.log(['char', 'seed', 'skill', ...ways.flatMap((way) => keys.map((k) => way + '_' + k))].join(','))
  for (let seed = 1; seed <= n; seed++)
    for (const char of ROSTER)
      for (const skill of ['average', 'expert']) {
        const a = whole(char, seed, skill, signs ? readSign : () => true)
        // The control takes just as many risks but swaps the first
        // three choices with the last three. Do not remove identical pairs.
        const b = whole(char, seed, skill, (w) => signs && a.choices[(w.stage + 3) % 6])
        const cols = (run) => {
          const path = run.choices.map((v) => (v ? 'U' : 'D')).join('')
          return signs ? [path, ...run.totals] : run.totals
        }
        console.log([char, seed, skill, ...cols(a), ...cols(b)].join(','))
      }
} else {
  console.log(
    [
      'char',
      'seed',
      'stage',
      'hp',
      'max_hp',
      'sp',
      'lives',
      'continues',
      'frame',
      'world_rng',
      'run_rng',
      ...['up', 'down'].flatMap((side) => fields.map((k) => side + '_' + k)),
    ].join(',')
  )
  for (let seed = 1; seed <= n; seed++)
    for (const char of ROSTER) {
      const samples = []
      const r = playStreet({
        char,
        seed,
        skill: 'average',
        gate: 0,
        meta: {},
        inspectFrame(w) {
          if (w.belt.fork && !samples[w.stage])
            samples[w.stage] = JSON.stringify({ run: w.run, state: captureStreet(w) })
        },
      })
      assert.ok(r.districts.length === 6 && r.districts.every((d) => !d.timeout))
      assert.equal(samples.filter(Boolean).length, 6)
      for (const [stage, snap] of samples.entries()) {
        const a = branch(snap, true),
          b = branch(snap, false)
        assert.deepEqual(a.start, b.start)
        assert.notEqual(a.row[0], b.row[0])
        console.log([char, seed, stage + 1, ...a.start, ...a.row, ...b.row].join(','))
      }
    }
}
