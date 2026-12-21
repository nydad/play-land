// Approach the food cart from the beginning of a real campaign. Compare
// the same charge released up or down, plus the uninterrupted Repeat policy.
// All three continue under Repeat after the first release, including misses.
import assert from 'node:assert/strict'
import { ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { blankFrame } from '../src/core/input.js'
import { Repeat } from './lib/repeat.mjs'

function approach(w, frame, tilt) {
  const p = w.player,
    e = w.enemies.find((e) => !e.dead && e.x > p.x - 4)
  const dy = e?.y - p.y,
    dx = e?.x - p.x
  const f = blankFrame()
  if (p.st === 'charge' && p.charge >= 0.8 && e && Math.abs(dy) < 13 && dx < 68)
    return Object.assign(f, { ra: true, x: 1, y: tilt })
  f.a = true
  f.pa = frame === 0
  if (!e || dx > 53) f.x = 1
  f.y = e ? (Math.abs(dy) > 5 ? Math.sign(dy) : 0) : Math.sign(w.landmark.y - p.y)
  return f
}

// The night draws the cart yard on most seeds, not all: find it.
const yard = (w) => w.blocks.findIndex((b) => b.row === 1)
function run(char, seed, tilt) {
  const w = new StreetWorld(new Run({ char, seed, arcade: true }))
  const at = yard(w)
  const bot = new Repeat(),
    p = w.player
  let start,
    target,
    initial,
    release = null,
    hit = null,
    deaths = 0
  for (let n = 0; n < 9000; n++) {
    // Keep the repeat policy's beat advancing on all three trials.
    let f = bot.frame(w)
    if (w.belt.index === at) {
      if (!initial) {
        start = n
        target = w.landmark
        assert.equal(target.kind, 'cart')
        initial = [n, p.hp, p.sp, p.x, p.y, w.rng.s, w.run.rng.s, w.stats.hurt]
      }
      if (tilt && n - start <= 180 && release === null && !target.spent) {
        f = approach(w, n - start, tilt)
        if (f.ra) release = n
      }
    }
    if (target?.spent && hit === null) hit = n
    if (w.belt.index > at)
      return {
        initial,
        seconds: (n - start) / 60,
        hurt: w.stats.hurt - initial.at(-1),
        deaths,
        immediate: release !== null && hit !== null && hit >= release && hit - release <= 60,
        opened: target.spent === true,
        skipped: target.stopped || 0,
      }
    w.step(f)
    w.sounds.length = 0
    if (p.st === 'dead' && p.t > 1.3) {
      if (initial) deaths++
      const credit = w.run.lives <= 0
      if (credit) w.run.continueRun()
      else w.run.lives--
      w.respawn()
      if (credit) p.sp = w.run.sp
    }
  }
  assert.fail('Timed out at the cart ' + char + ' seed ' + seed)
}

const n = Number(process.argv[2] || 60)
assert.ok(Number.isSafeInteger(n) && n > 0)
const cases = []
const seeds = []
for (let seed = 1; seeds.length < n; seed++)
  if (yard(new StreetWorld(new Run({ seed, arcade: true }))) > 0) seeds.push(seed)
for (const char of ROSTER)
  for (const seed of seeds) {
    const row = { char, seed, up: run(char, seed, -1), down: run(char, seed, 1), repeat: run(char, seed, 0) }
    assert.deepEqual(row.up.initial, row.down.initial)
    assert.deepEqual(row.up.initial, row.repeat.initial)
    if (process.argv.includes('--jsonl')) console.log(JSON.stringify(row))
    cases.push(row)
  }
for (const mode of ['up', 'down', 'repeat']) {
  const sum = (fn) => cases.reduce((v, r) => v + Number(fn(r[mode])), 0)
  const avg = (key) => (sum((x) => x[key]) / cases.length).toFixed(2)
  console.error(
    mode,
    cases.length,
    'immediate',
    sum((x) => x.immediate),
    'opened',
    sum((x) => x.opened),
    'seconds',
    avg('seconds'),
    'damage',
    avg('hurt'),
    'deaths',
    avg('deaths'),
    'skipped',
    avg('skipped')
  )
}
