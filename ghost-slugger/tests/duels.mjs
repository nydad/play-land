// Pair each duel at the entrance, not the title. Load one real checkpoint
// with the same character, boons, health, SP, first move and random state.
// Usage: node tests/duels.mjs 12 --jsonl
import assert from 'node:assert/strict'
import { ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { Bot } from '../src/sim/bot.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { Repeat } from './lib/repeat.mjs'
import { playStreet } from './lib/street.mjs'

function duel(checkpoint, char, stage, seed, skill) {
  const saved = JSON.parse(checkpoint)
  const run = Run.fromJSON(saved.run)
  const w = restoreStreet(run, saved.state)
  const p = w.player
  assert.ok(w.arena && w.stage === stage)
  const bot = skill === 'expert' ? new Bot('expert', seed + 99) : new Repeat()
  const start = [p.hp, p.sp, run.lives, run.continues, run.charms, w.frames, w.rng.s, run.rng.s]
  const before = w.stats.hurt
  let frames = 0,
    deaths = 0,
    downs = 0,
    down = false
  const old = { ...run.tally }
  while (!w.result && frames < 18000) {
    w.step(bot.frame(w))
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
  return { start, frames, damage: w.stats.hurt - before, deaths, downs, punishes: extra('punishes') }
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
      inspectFrame(w) {
        if (w.arena && !snapshots[w.stage])
          snapshots[w.stage] = JSON.stringify({ state: captureStreet(w), run: w.run })
      },
    })
    assert.equal(snapshots.filter(Boolean).length, 6)
    for (const [stage, snap] of snapshots.entries()) {
      const repeat = duel(snap, char, stage, seed, 'repeat')
      const expert = duel(snap, char, stage, seed, 'expert')
      assert.deepEqual(repeat.start, expert.start)
      const row = { seed, char, stage, repeat, expert }
      if (process.argv.includes('--jsonl')) console.log(JSON.stringify(row))
      pairs.push(row)
    }
  }
for (let s = 0; s <= 6; s++) {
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
