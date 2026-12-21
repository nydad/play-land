// A night draws its own street from the seed (sim/night.js): fewer,
// fuller blocks, a few faces a district, and a crowd at the boss door.
import test from 'node:test'
import assert from 'node:assert/strict'
import { daySeed } from '../src/core/util.js'
import { ALLEYS } from '../src/data/night.js'
import { ENEMIES } from '../src/data/enemies.js'
import { CAPTAINS, ROUTES, SHAPES } from '../src/data/route.js'
import { Run } from '../src/sim/run.js'
import { makeStreet } from '../src/sim/street.js'
import { nightPlans, drawNight, canRaid } from '../src/sim/night.js'
import { road } from '../src/data/paths.js'
import { fixedRun } from './lib/nights.mjs'

const stages = [0, 1, 2, 3, 4, 5]
const night = (seed, stage) => makeStreet(new Run({ arcade: true, seed, stage }))
const fights = (blocks) => blocks.filter((b) => b.kind !== 'boss')
const cast = (b) => b.waves.flatMap((w) => w.list)
// The district's own squads: no named opponent, purse or coin carrier.
const plain = (b) => cast(b).filter((q) => !q.bounty && !q.gold && q.type !== 'goldbag')

test('ten or eleven blocks a district, then a breather and a crowd at the boss door', () => {
  for (let seed = 1; seed <= 40; seed++)
    for (const stage of stages) {
      const blocks = night(seed, stage)
      const list = fights(blocks)
      assert.equal(list.length, blocks.length - 1)
      assert.ok(list.length >= 10 && list.length <= 11, `${seed}/${stage}: ${list.length}`)
      // Street order: each block once, the alley at its own corner.
      const rows = list.map((b) => b.row)
      assert.equal(new Set(rows).size, rows.length)
      const at = list.findIndex((b) => b.alley)
      assert.ok(at >= 2)
      assert.equal(list.filter((b) => b.alley).length, 1)
      assert.equal(list[at].row, ALLEYS[stage].at)
      assert.ok(rows.slice(0, at).every((r) => r < ALLEYS[stage].at))
      assert.ok(rows.slice(at + 1).every((r) => r > ALLEYS[stage].at))
      // The opener is two or three grunts at a time.
      assert.ok(list[0].waves[0].list.length <= 3)
      // One quiet block, then everyone left at the door.
      const [rest, crowd] = list.slice(-2)
      assert.ok(rest.rest && !crowd.rest && crowd.crowd)
      assert.equal(list.filter((b) => b.rest || b.crowd).length, 2)
      assert.ok(!rest.leader && !crowd.leader)
      const door = cast(crowd)
      assert.equal(crowd.limit, 9)
      // The climax is a crowd: 56 at the market, never under 40 even where
      // the last districts send their heaviest (night.js CROWD).
      assert.ok(door.length >= 40, door.length)
      // After the first squad every squad comes in from both ends, and the
      // next one is on its way as soon as one of them drops.
      for (const w of crowd.waves.slice(1)) {
        if (w.list.length >= 3)
          assert.ok(w.list.some((q) => q.side === 'L') && w.list.some((q) => q.side !== 'L'))
        assert.equal(w.next, crowd.limit - 1)
      }
      // The quiet stretch: nobody but the purse, and a long walk.
      assert.ok(rest.end - rest.at >= 1800, rest.end - rest.at)
      // From a third of the way in, someone comes from behind.
      for (const b of list.slice(1, -2))
        if (b.index / (list.length - 1) >= 0.3)
          assert.ok(
            cast(b).some((q) => q.side === 'L'),
            `${seed}/${stage}/${b.index}`
          )
      // The street fills up on the way to the door.
      const limits = list.filter((b) => !b.rest && !b.crowd).map((b) => b.limit)
      const half = limits.length >> 1
      const mean = (a) => a.reduce((n, x) => n + x, 0) / a.length
      assert.ok(mean(limits.slice(0, half)) <= mean(limits.slice(half)))
      assert.ok(limits[0] < crowd.limit)
      // Every district keeps a named fight; three keep their mid-boss.
      const named = list.filter((b) => b.leader)
      assert.equal(named.length, (SHAPES[stage].duels ?? 1) + (SHAPES[stage].mid ? 1 : 0))
      if (SHAPES[stage].mid) assert.ok(list.some((b) => b.row === SHAPES[stage].mid && b.leader))
      assert.ok(list.some((b) => b.event && b.event !== 'train'))
    }
})

test('squads are one lead and the fodder; a new face arrives alone or in a pair', () => {
  const captains = new Set(CAPTAINS.flat())
  for (let seed = 1; seed <= 60; seed++) {
    const seen = new Set()
    const names = []
    for (const stage of stages) {
      const theme = new Set()
      for (const b of fights(night(seed, stage))) {
        const types = new Set(plain(b).map((q) => q.type))
        // The first block of the market keeps its three-part lesson.
        assert.ok(types.size <= (stage || b.index ? 3 : 4), `${seed}/${stage}/${b.index}: ${[...types]}`)
        for (const w of b.waves) {
          const count = {}
          for (const q of w.list)
            if (!q.bounty && !q.gold && q.type !== 'goldbag') count[q.type] = (count[q.type] || 0) + 1
          for (const [type, n] of Object.entries(count)) {
            if (!seen.has(type)) assert.ok(n <= 2, `${seed}/${stage}/${b.index} ${type} ×${n}`)
            seen.add(type)
          }
        }
        for (const t of types) theme.add(t)
        if (b.leader && captains.has(b.leader)) names.push(b.leader)
      }
      // Four to seven regulars a district; the market keeps to the basics.
      assert.ok(theme.size >= 4 && theme.size <= 7, `${seed}/${stage}: ${theme.size}`)
      if (!stage) assert.deepEqual([...theme].sort(), ['chang', 'gungsu', 'jeung', 'talgwi'])
      for (const t of theme) assert.ok(ENEMIES[t] && !ENEMIES[t].boss && !ENEMIES[t].mid, t)
    }
    // Eight lieutenants, each met once a run.
    assert.equal(names.length, 8)
    assert.equal(new Set(names).size, 8)
  }
})

test('every siege on a drawn night has three to four fighters going for the stall', () => {
  let sieges = 0
  for (let seed = 1; seed <= 120; seed++)
    for (const stage of stages)
      for (const b of fights(night(seed, stage))) {
        const raiders = cast(b).filter((q) => q.raid)
        if (b.event !== 'siege') {
          assert.equal(raiders.length, 0)
          continue
        }
        sieges++
        assert.ok(raiders.length >= 3 && raiders.length <= 4, `${seed}/${stage}/${b.name}: ${raiders.length}`)
        for (const q of raiders) assert.ok(canRaid(q.type) && !q.bounty, q.type)
      }
  assert.ok(sieges > 100, sieges)
  // Troupe members, bows, casters, fans and ninjas never raid.
  for (const t of ['tokenimp', 'paengi', 'gungsu', 'jeoseung', 'blossom', 'yeou', 'shadefox', 'razorfan'])
    assert.ok(!canRaid(t), t)
  for (const t of ['talgwi', 'redmask', 'saseul', 'guard', 'wolf']) assert.ok(canRaid(t), t)
})

test('a siege on the map marks its raiders by the same rule', () => {
  let raiders = 0,
    held = 0
  for (let seed = 1; seed <= 40; seed++) {
    const run = new Run({ seed })
    for (let stage = 1; stage < 6; stage++) {
      run.stage = stage
      run.newStage()
      for (const n of run.map.nodes.filter((n) => n.mod === 'siege'))
        for (const q of cast(run.makeRoom(n))) {
          if (q.raid) assert.ok(canRaid(q.type), q.type)
          raiders += +!!q.raid
          held += +!canRaid(q.type)
        }
    }
  }
  assert.ok(raiders > 100 && held > 100, raiders + '/' + held)
})

test('a district rarely sends the same squad twice', () => {
  let squads = 0,
    repeats = 0
  for (let seed = 1; seed <= 30; seed++) {
    const met = new Set()
    for (const stage of stages)
      for (const b of night(seed, stage))
        for (const w of b.waves) {
          const key = w.list
            .map((q) => q.type)
            .sort()
            .join()
          squads++
          if (met.has(key)) repeats++
          met.add(key)
        }
  }
  assert.ok(repeats / squads <= 0.22, repeats / squads)
})

test('set pieces sit where they fit and change from night to night', () => {
  const pools = stages.map(() => new Set())
  const nights = []
  for (let seed = 1; seed <= 60; seed++) {
    const ids = new Set()
    for (const stage of stages)
      for (const b of fights(night(seed, stage))) {
        ids.add([stage, b.row, b.event, b.leader].join(':'))
        if (!b.event || b.event === 'train') continue
        pools[stage].add(b.event)
        // A siege or a barricade needs level ground; a landmark or a
        // landing only ever takes the courier.
        if (['siege', 'roadblock'].includes(b.event)) assert.ok(!road(stage, b.row), b.name)
        if (b.field || b.pass) assert.equal(b.event, 'courier', b.name)
        assert.ok(!b.rest && !b.crowd && !b.leader)
      }
    nights.push(ids)
  }
  for (const pool of pools) assert.ok(pool.size >= 5, [...pool].join())
  // Two nights share about half their blocks, never most of them.
  const shares = nights.slice(1).map((b, i) => {
    const a = nights[i]
    return [...a].filter((x) => b.has(x)).length / Math.max(a.size, b.size)
  })
  shares.sort((a, b) => a - b)
  assert.ok(shares[shares.length >> 1] <= 0.55, shares[shares.length >> 1])
  assert.ok(shares.at(-1) <= 0.7, shares.at(-1))
})

test('the same seed draws the same night: after a save, and for everyone on the daily run', () => {
  const day = daySeed(Date.UTC(2026, 11, 21, 3)) * 7 + 1
  const next = daySeed(Date.UTC(2026, 11, 22, 3)) * 7 + 1
  for (const stage of stages) {
    const a = new Run({ arcade: true, daily: true, seed: day, stage, char: 'danbi' })
    const b = new Run({ arcade: true, daily: true, seed: day, stage, char: 'sori' })
    assert.deepEqual(makeStreet(a), makeStreet(b))
    const saved = Run.fromJSON(JSON.parse(JSON.stringify(a)))
    assert.deepEqual(makeStreet(saved), makeStreet(a))
    // Building streets never writes into the night it reads.
    assert.deepEqual(JSON.parse(JSON.stringify(nightPlans(day))), drawNight(day))
  }
  const order = (seed) =>
    stages.map((stage) => fights(night(seed, stage)).map((b) => b.row + (b.event || '')))
  assert.notDeepEqual(order(day), order(next))
})

test('a district suspended by 7.0 finishes its fixed street; the next district is drawn', () => {
  for (const stage of stages) {
    const run = fixedRun({ arcade: true, seed: 5, stage })
    const old = makeStreet(run)
    assert.deepEqual(
      fights(old).map((b) => b.row),
      ROUTES[stage].map((_, i) => i)
    )
    assert.ok(!old.some((b) => b.rest || b.crowd))
    const saved = Run.fromJSON(JSON.parse(JSON.stringify(run)))
    assert.deepEqual(makeStreet(saved), old)
    saved.newStage()
    assert.equal(saved.map.shape, 1)
    assert.equal(saved.map.cols, fights(makeStreet(saved)).length)
  }
})
