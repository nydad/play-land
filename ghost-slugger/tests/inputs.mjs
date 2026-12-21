// Additional controls for NIGHT.md. Play the same campaign using only
// directions and attack, or give Sori's bot the other heroes' chance of
// deliberately waiting for a rhythm hit. No differences in damage rules.
import assert from 'node:assert/strict'
import { Bot } from '../src/sim/bot.js'
import { ROSTER } from '../src/data/characters.js'
import { playStreet } from './lib/street.mjs'
import { swingOnly } from './lib/swing-only.mjs'

class SharedRhythm extends Bot {
  chance(object, kind, probability) {
    return super.chance(object, kind, kind === 'tune' ? probability - 0.12 : probability)
  }
}
const policy = process.argv[2] || 'single'
assert.ok(['single', 'line', 'timing'].includes(policy))
const timing = policy === 'timing'
const seeds = Number(process.argv[3] || (timing ? 60 : 12))
assert.ok(Number.isSafeInteger(seeds) && seeds > 0)
console.log(
  'policy,character,seed,cleared,frames,continues,deaths,ko,spells,dodge,accents,returns,golden,stop_stage,stop_block,foes'
)
for (let seed = 1; seed <= seeds; seed++) {
  for (const char of timing ? ['sori'] : ROSTER) {
    let held = false
    const bot = timing
      ? new SharedRhythm('expert', seed + 99)
      : {
          frame(w) {
            const f = swingOnly(w)
            if (policy === 'line') {
              // Same target, same directions, same beat. Only withhold the
              // button when the nearest opponent is on another depth line.
              const p = w.player
              const e = w.nearest(p.x, p.y, null, 600)
              if (e && Math.abs(e.y - p.y) > 12) f.a = f.pa = false
              if (!held && f.a && !f.pa) f.a = false
            }
            f.ra = held && !f.a
            held = f.a
            return f
          },
        }
    const r = playStreet({ seed, char, skill: 'expert', gate: 0, meta: {}, bot })
    const cleared = r.districts.length === 6 && r.districts.every((d) => !d.timeout)
    const last = r.districts.at(-1)
    const tally = (key) => r.tally[key] || 0
    if (!timing) assert.equal(tally('spells') + tally('dodge'), 0)
    console.log(
      [
        policy,
        char,
        seed,
        Number(cleared),
        Math.round(60 * r.s),
        r.ct,
        r.districts.reduce((n, d) => n + d.deaths, 0),
        r.ko,
        ...['spells', 'dodge', 'accents', 'returns', 'golden'].map(tally),
        cleared ? '' : last.stage + 1,
        cleared ? '' : last.timeout.index + 1,
        cleared ? '' : last.timeout.enemies.map((e) => e[0]).join('|'),
      ].join(',')
    )
  }
}
