// Reproduce the CSV for a complete, matching set of campaign seeds.
// node tests/ledger.mjs < runs.jsonl > docs/dev/v7.0-runs.csv
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ROSTER } from '../src/data/characters.js'

const entries = readFileSync(0, 'utf8')
  .trim()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line))
const skills = ['novice', 'average', 'expert', 'repeat']
const seeds = entries.length / ROSTER.length / skills.length
assert.ok(Number.isInteger(seeds) && seeds > 0)
const key = (char, skill, seed) => [char, skill, seed].join('/')
const runs = new Map(entries.map((r) => [key(r.char, r.skill, r.seed), r]))
const balls = entries.some((v) => v.stitches)
const counters = [...new Set(entries.flatMap((r) => Object.keys(r.tally)))].sort()
const stages = Array.from({ length: 6 }, (_, i) => i + 1)
function write(...cols) {
  assert.ok(cols.every((val) => (typeof val === 'string' ? !/[,\r\n"]/.test(val) : Number.isFinite(val))))
  console.log(cols.join(','))
}
const toFrames = (seconds) => Math.round(seconds * 60)
write(
  'character',
  'skill',
  'seed',
  'continues',
  'deaths',
  'ko',
  'combat_frames',
  'blocks',
  'go_frames',
  'max_combo',
  'homers',
  'extends',
  'best_score',
  'gear',
  'duos',
  'relics',
  ...(balls ? ['first_ball', 'threads', 'streets'] : []),
  ...stages.map((n) => 'stage' + n + '_frames'),
  ...stages.map((n) => 'boss' + n + '_frames'),
  ...counters
)
for (const c of ROSTER)
  for (const skill of skills)
    for (let seed = 1; seed <= seeds; seed++) {
      const id = key(c, skill, seed)
      const r = runs.get(id)
      assert.ok(r && r.gate === 0, id)
      assert.equal(r.districts.length, 6, id)
      assert.equal(r.legs.length, 102, id)
      assert.ok(
        r.districts.every((s, i) => s.stage === i && !s.timeout),
        id
      )
      assert.equal(
        toFrames(r.s),
        r.legs.reduce((n, b) => n + toFrames(b.s), 0),
        id
      )
      assert.equal(
        r.ko,
        r.legs.reduce((n, b) => n + b.ko, 0),
        id
      )
      assert.equal(
        r.ct,
        r.districts.reduce((n, d) => n + d.continues, 0),
        id
      )
      const build = []
      if (balls) {
        const b = r.stitches
        const t = r.tally
        assert.ok(b && b.roads.length === 6 && b.roads.every((q) => q && q.id), id)
        assert.equal((t.goldRoad || 0) + (t.restRoad || 0), 6, id)
        assert.equal((t.goldWon || 0) + (t.goldMiss || 0), t.goldRoad || 0, id)
        assert.equal(b.roads.filter((q) => q.bonus).length, t.goldWon || 0, id)
        assert.equal(t.jars, 3, id)
        assert.ok((t.goldBacks || 0) + (t.coinBacks || 0) <= (t.goldWon || 0), id)
        assert.ok((t.returns || 0) <= t.serves && (t.golden || 0) <= (t.returns || 0), id)
        assert.ok(
          Object.values(b.levels).every((n) => n > 0 && n <= 3),
          id
        )
        build.push(
          b.first,
          Object.entries(b.levels)
            .sort()
            .map(([k, v]) => k + v)
            .join('|'),
          // A level a thief kept is written after the power: win-fire-1.
          b.roads
            .map(
              (q) =>
                (q.up ? (q.bonus ? 'win' : 'hunt') : 'rest') + '-' + q.id + (q.stolen ? '-' + q.stolen : '')
            )
            .join('|')
        )
      }
      write(
        c,
        skill,
        seed,
        r.ct,
        r.districts.reduce((n, d) => n + d.deaths, 0),
        r.ko,
        toFrames(r.s),
        r.legs.length,
        r.legs.reduce((n, b) => n + toFrames(b.walk), 0),
        r.combo,
        r.homers,
        r.extends,
        r.score,
        ...[r.gear, r.duos, r.relics].map((items) => items.join('|')),
        ...build,
        ...r.districts.map((s) => toFrames(s.s)),
        ...r.districts.map((s) => toFrames(s.boss)),
        ...counters.map((k) => r.tally[k] || 0)
      )
    }
