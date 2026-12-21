// Pair each duel at the entrance, not the title. Load one real checkpoint
// with the same character, boons, health, SP, first move and random state.
// Usage: node tests/duels.mjs 12 --jsonl
// First district only, with an additional gate control: node tests/duels.mjs 60 --general
import assert from 'node:assert/strict'
import { ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { Bot } from '../src/sim/bot.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { Repeat } from './lib/repeat.mjs'
import { playStreet } from './lib/street.mjs'

const general = process.argv.includes('--general')
function duel(checkpoint, char, stage, seed, skill) {
  const saved = JSON.parse(checkpoint)
  const run = Run.fromJSON(saved.run)
  const w = restoreStreet(run, saved.state)
  const p = w.player
  assert.ok(w.arena && w.stage === stage)
  const bot = skill === 'repeat' ? new Repeat() : new Bot('expert', seed + 99)
  const start = [p.hp, p.sp, run.lives, run.continues, run.charms, w.frames, w.rng.s, run.rng.s]
  const before = w.stats.hurt
  let frames = 0,
    deaths = 0,
    downs = 0,
    down = false
  const old = { ...run.tally }
  while (!w.result && frames < 18000) {
    const input = bot.frame(w)
    const target = w.boss?.mv?.target
    // Read an unchanged tell, then disable only the gate collision for
    // the control. A clean sidestep still knocks the general down.
    if (skill === 'noGate' && target?.kind === 'post') {
      const radius = target.r
      target.r = -1
      try {
        w.step(input)
      } finally {
        target.r = radius
      }
    } else w.step(input)
    w.sounds.length = 0
    frames++
    const now = w.boss?.st === 'stagger'
    if (now && !down) downs++
    down = now
    if (p.st === 'dead' && p.t > 1.3) {
      deaths++
      const credit = run.lives <= 0
      if (credit) run.continueRun()
      else run.lives--
      w.respawn()
      if (credit) p.sp = run.sp
    }
  }
  assert.equal(w.result, 'clear', [seed, char, stage, skill].join(' '))
  const extra = (id) => (run.tally[id] || 0) - (old[id] || 0)
  return {
    start,
    frames,
    damage: w.stats.hurt - before,
    deaths,
    downs,
    punishes: extra('punishes'),
    ...(general ? { gate: extra('gateCrash'), dodged: extra('read_ram'), returns: extra('returns') } : {}),
  }
}
const n = Number(process.argv[2] || 12)
assert.ok(Number.isSafeInteger(n) && n > 0)
const pairs = []
for (let seed = 1; seed <= n; seed++)
  for (const char of ROSTER) {
    const snapshots = []
    playStreet({
      seed,
      char,
      skill: 'average',
      gate: 0,
      meta: {},
      stopAt: general ? 0 : undefined,
      inspectFrame(w) {
        if (w.arena && !snapshots[w.stage])
          snapshots[w.stage] = JSON.stringify({ state: captureStreet(w), run: w.run })
      },
    })
    assert.equal(snapshots.filter(Boolean).length, general ? 1 : 6)
    for (const [stage, snap] of snapshots.entries()) {
      const repeat = duel(snap, char, stage, seed, 'repeat')
      const expert = duel(snap, char, stage, seed, 'expert')
      assert.deepEqual(repeat.start, expert.start)
      const row = { seed, char, stage, repeat, expert }
      if (general) {
        row.noGate = duel(snap, char, stage, seed, 'noGate')
        assert.deepEqual(row.noGate.start, expert.start)
        assert.equal(row.noGate.gate, 0)
        if (!expert.gate) assert.deepEqual(row.noGate, expert)
      }
      if (!general && process.argv.includes('--jsonl')) console.log(JSON.stringify(row))
      pairs.push(row)
    }
  }
if (general) {
  const labels = ['frames', 'damage', 'deaths', 'downs', 'punishes', 'gate', 'dodged', 'returns']
  console.log(
    ['char', 'seed', ...['expert', 'repeat', 'noGate'].flatMap((k) => labels.map((x) => k + '_' + x))].join(
      ','
    )
  )
  for (const p of pairs)
    console.log(
      [p.char, p.seed, ...['expert', 'repeat', 'noGate'].flatMap((k) => labels.map((x) => p[k][x]))].join(',')
    )
}
for (let s = 0; s <= (general ? 0 : 6); s++) {
  const a = pairs.filter((v) => s === 6 || v.stage === s)
  const mean = (fn) => (a.reduce((sum, r) => sum + fn(r), 0) / a.length).toFixed(2)
  const faster = a.filter((r) => r.expert.frames < r.repeat.frames).length
  console.error(
    s === 6 ? 'all' : s + 1,
    'expert faster',
    faster,
    '/',
    a.length,
    'seconds saved',
    mean((r) => (r.repeat.frames - r.expert.frames) / 60),
    'damage avoided',
    mean((r) => r.repeat.damage - r.expert.damage)
  )
}
