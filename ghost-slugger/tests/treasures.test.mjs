// The two treasures on the road to a boss: what comes up, how it is read and taken, what it does.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { ROSTER } from '../src/data/characters.js'
import { ENEMIES } from '../src/data/enemies.js'
import { DUOS, duoById } from '../src/data/charms.js'
import { FEATS, SCOUT, lockedIds } from '../src/data/feats.js'
import { RELICS, relicById } from '../src/data/relics.js'
import { STAGES } from '../src/data/stages.js'
import { Bot, SKILLS } from '../src/sim/bot.js'
import { RULES, rulesFor } from '../src/sim/boss.js'
import { callPlay } from '../src/sim/showdowns.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { CHASE, SHORT } from '../src/sim/crew.js'
import { ahead } from '../src/sim/path.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { onRoad, readAhead } from '../src/sim/street-loot.js'
import { lean, roadPick } from '../src/sim/tactics.js'
import { roadGift } from '../src/sim/treasures.js'
import { dropWave } from '../src/sim/procs.js'
import { Repeat } from './lib/repeat.mjs'

const POOL = RELICS.filter((r) => r.road)
const run = (o = {}) => {
  const r = new Run({ seed: 1, char: 'danbi', arcade: true, locked: [], ...o })
  r.stage = o.stage || 0
  r.newStage()
  return r
}
// on the quiet road of a street, the crowd behind her gone
function road(o = {}, old = false) {
  const w = new StreetWorld(run(o))
  if (old) delete w.belt.pairs
  const i = w.blocks.findIndex((b) => b.rest)
  Object.assign(w.cam, { x: w.blocks[i].at, y: w.blocks[i].y0 })
  w.left = w.cam.x + 8
  w.right = w.cam.x + VW - 8
  w.player.x = w.cam.x + 65
  w.player.y = w.cam.y + 172
  w.enemies.length = 0
  w.queue = []
  w.enterBlock(i)
  return w
}
const pairOf = (w) => {
  const k = w.pickups.find((k) => onRoad(k) && !k.other)
  return k && [k, k.pair]
}
const onward = (w) => w.step({ ...blankFrame(), ...ahead(w) })
function toPair(w) {
  for (let f = 0; f < 1200 && !pairOf(w); f++) onward(w)
  return pairOf(w)
}
function reload(w) {
  const j = JSON.parse(JSON.stringify({ run: w.run, state: captureStreet(w) }))
  return restoreStreet(Run.fromJSON(j.run), j.state)
}
// a clear floor with chosen foes standing on it
function ring(id, foes, o = {}) {
  const r = run(o)
  if (id) r.addRelic(id)
  const w = new StreetWorld(r)
  w.enemies.length = 0
  w.queue = []
  w.props = []
  w.device = null
  w.items = []
  const p = w.player
  const list = foes.map(([type, dx, dy, more]) => {
    w.spawn({ type, side: 'R' })
    const e = w.enemies.at(-1)
    const at = { x: p.x + dx, y: p.y + dy, z: 0, vx: 0, st: 'move', t: 0, cd: 99, hp: 300, max: 300 }
    return Object.assign(e, at, { arriving: false, approach: null, door: 0, dir: -Math.sign(dx) || -1 }, more)
  })
  return { w, p, list }
}
const hold = (w, n, keys = {}) => {
  for (let i = 0; i < n; i++) {
    const f = { ...blankFrame(), ...keys }
    for (const k of 'abc') if (f[k] && i === 0) f['p' + k] = true
    w.step(f)
  }
}

// ---------- what comes up ----------
test('all six streets put two treasures of different moves on the road', () => {
  for (const char of ROSTER)
    for (let stage = 0; stage < 6; stage++)
      for (let seed = 1; seed <= 12; seed++) {
        const g = roadGift({ run: run({ seed, char, stage }), stage })
        assert.equal(g.type, 'relic')
        const [a, b] = [relicById[g.id], relicById[g.or]]
        assert.ok(a.road && b.road, `${g.id} ${g.or}`)
        assert.notEqual(a.road.move, b.road.move)
        assert.ok(!a.road.off?.includes(b.id) && !b.road.off?.includes(a.id))
      }
})
test('a treasure with a price waits for STAGE 3, beside a free one, and never comes on a first night', () => {
  let priced = 0
  for (let seed = 1; seed <= 40; seed++)
    for (let stage = 0; stage < 6; stage++) {
      const r = run({ seed, stage })
      const n = [roadGift({ run: r, stage })].flatMap((g) => [g.id, g.or]).filter((id) => relicById[id].boss)
      assert.ok(n.length <= (stage < 2 ? 0 : 1), n.join())
      priced += n.length
      r.night = { ...r.night, n: 1 }
      const first = roadGift({ run: r, stage })
      assert.ok(!relicById[first.id].boss && !relicById[first.or].boss)
    }
  // most streets of the 160, not all of them
  assert.ok(priced > 100 && priced < 145, priced)
})
test('nothing held is offered again, and nothing that cancels it', () => {
  for (let seed = 1; seed <= 60; seed++)
    for (const [held, never] of [
      ['cork', 'mitt'],
      ['mitt', 'cork'],
      ['crane', 'sandals'],
      ['sandals', 'crane'],
    ]) {
      const r = run({ seed, stage: 3 })
      r.addRelic(held)
      const g = roadGift({ run: r, stage: 3 })
      for (const id of [g.id, g.or]) assert.ok(id !== held && id !== never, `${held}: ${id}`)
    }
})
test('it leans to her own kit, but not on a DAILY: that is the same for every batter', () => {
  const count = (char) => {
    let n = 0
    for (let seed = 1; seed <= 150; seed++) {
      const g = roadGift({ run: run({ seed, char }), stage: 0 })
      n += [g.id, g.or].includes('gloves')
    }
    return n
  }
  assert.ok(count('gangsoe') > count('taejin') * 1.3, `${count('gangsoe')} ${count('taejin')}`)
  for (let stage = 0; stage < 6; stage++) {
    const all = ROSTER.map((char) =>
      JSON.stringify(roadGift({ run: run({ char, daily: true, seed: 9, stage }), stage }))
    )
    assert.equal(new Set(all).size, 1)
  }
})
test('the pair rolls off its own dice: the night around it stays as it was', () => {
  const r = run({ seed: 5, stage: 2 })
  const before = JSON.stringify(r.rng)
  roadGift({ run: r, stage: 2 })
  assert.equal(JSON.stringify(r.rng), before)
})
test('one left on the road comes back only when the rest are gone, and a dry pool ends quietly', () => {
  const r = run({ seed: 3, stage: 5 })
  const free = POOL.filter((x) => !x.boss)
  r.passed = ['kunai', 'gloves']
  for (let seed = 1; seed < 30; seed++) {
    r.seed = seed
    const g = roadGift({ run: r, stage: 5 })
    assert.ok(!r.passed.includes(g.id) && !r.passed.includes(g.or))
  }
  for (const x of free) if (!r.passed.includes(x.id)) r.addRelic(x.id)
  const late = roadGift({ run: r, stage: 5 })
  assert.ok([late.id, late.or].some((id) => r.passed.includes(id)))
  for (const x of POOL) if (!r.relics.includes(x.id)) r.addRelic(x.id)
  assert.equal(roadGift({ run: r, stage: 5 }), undefined)
})

test('a treasure with a price is put to her once, and again only to fill a pair', () => {
  const r = run({ seed: 3, stage: 5 })
  r.passed = ['cork', 'blade', 'sandals']
  const g = roadGift({ run: r, stage: 5 })
  assert.ok(!relicById[g.id].boss && !relicById[g.or].boss)
  for (const x of POOL) if (!x.boss && x.id !== 'tape') r.addRelic(x.id)
  const last = roadGift({ run: r, stage: 5 })
  const ids = [last.id, last.or]
  assert.ok(ids.includes('tape') && ids.some((id) => relicById[id].boss), ids.join())
})

const charmed = (o) => {
  const r = run(o)
  for (const id of ['fire_bat', 'thunder_swing', 'soul_dodge', 'iron_special'])
    r.take({ type: 'charm', id, r: 0 })
  return r
}
test('when the unseen run out a fusion lies beside a treasure, before two she has left already', () => {
  let fused = 0
  for (let seed = 1; seed <= 40; seed++) {
    const r = charmed({ seed, stage: 5 })
    r.passed = POOL.map((x) => x.id)
    const g = roadGift({ run: r, stage: 5 })
    const duos = [g.id, g.or].filter((id) => duoById[id])
    assert.equal(duos.length, 1, [g.id, g.or].join())
    assert.ok(duoById[duos[0]].need.every((s) => ['fire', 'thunder', 'soul', 'iron'].includes(s)))
    fused++
    // one she left as well is not put to her again, and none comes while there is something new
    r.passed.push(...DUOS.map((d) => d.id))
    const late = roadGift({ run: r, stage: 5 })
    assert.ok(relicById[late.id] && relicById[late.or])
    r.passed = []
    const early = roadGift({ run: r, stage: 5 })
    assert.ok(relicById[early.id] && relicById[early.or])
  }
  assert.equal(fused, 40)
})
test('a night always finds a pair, on a new save too, and seldom two she left both of', () => {
  let stale = 0,
    n = 0
  for (const o of [{}, { locked: lockedIds({}, []) }])
    for (let seed = 1; seed <= 60; seed++) {
      const r = charmed({ seed, ...o })
      for (let stage = 0; stage < 6; stage++) {
        r.stage = stage
        const g = roadGift({ run: r, stage })
        assert.ok(g?.or, `STAGE ${stage + 1}: ${g?.id}`)
        const old = [g.id, g.or].filter((id) => r.passed?.includes(id)).length
        assert.ok(stage > 3 || old === 0, `STAGE ${stage + 1}`)
        stale += old === 2
        n++
        const [take, leave] = seed % 2 ? [g.id, g.or] : [g.or, g.id]
        r.take({ type: relicById[take] ? 'relic' : 'duo', id: take })
        r.passed = [...(r.passed || []), leave]
      }
    }
  assert.ok(stale < n * 0.02, `${stale} of ${n}`)
})
test('a fusion is taken like anything else on the road, and a reload in between keeps it', () => {
  let w = road({ seed: 4 })
  Object.assign(w.belt.loot, { id: 'willo', or: 'gale' })
  toPair(w)
  w = reload(w)
  for (let f = 0; f < 300 && pairOf(w); f++) onward(w)
  hold(w, 30)
  assert.equal(w.run.duos.length, 1)
  assert.deepEqual([...w.run.duos, ...w.run.passed].sort(), ['gale', 'willo'])
  assert.equal(w.run.relics.length, 0)
})

// ---------- on the road ----------
for (const char of ROSTER)
  test(char + ' has time to read both, with the coin runner gone', () => {
    for (let stage = 0; stage < 6; stage++) {
      const w = road({ char, stage, seed: 2 })
      // left alone the runner is well away by itself, not put out at the last moment
      let since = 0
      for (let f = 0; f < 1200 && !pairOf(w); f++) {
        onward(w)
        since = w.enemies.some((e) => e.type === 'goldbag' && !e.gone) ? 0 : since + 1
      }
      const [a, b] = pairOf(w)
      assert.ok(since > 24, `S${stage + 1} gone ${since} frames before`)
      const far = a.x - w.player.x
      assert.ok(far > readAhead(w) - 8 && far <= readAhead(w), `S${stage + 1} ${far}`)
      assert.ok(far > 440 && far < 560, `S${stage + 1} ${far}`)
      assert.equal(a.x, b.x)
      assert.ok(Math.abs(a.y - b.y) > 40)
      let n = 0
      for (; pairOf(w) && n < 600; n++) {
        onward(w)
        // the floor climbs under them; they stay where feet can go
        for (const k of pairOf(w) || []) assert.ok(k.y >= w.floor[0] && k.y <= w.floor[1])
      }
      assert.ok(n >= 156 && n < 200, `S${stage + 1} read ${n / 60}`)
      for (let f = 0; f < 20; f++) onward(w)
      assert.equal(w.run.relics.length, 1)
      assert.equal(w.run.passed.length, 1)
    }
  })
test('whoever is still batting the coin runner about when the pair is due loses no time to read it', () => {
  let late = 0
  for (let seed = 1; seed <= 16; seed++) {
    const w = road({ seed, char: ROSTER[seed % 4], stage: seed % 6 })
    const bot = new Bot(['average', 'expert'][seed % 2], seed)
    let near = false
    for (let f = 0; f < 1500 && !pairOf(w); f++) {
      near = w.enemies.some((e) => e.type === 'goldbag' && !e.dead && !e.gone)
      w.step(bot.frame(w))
    }
    late += near
    assert.ok(!w.enemies.some((e) => e.type === 'goldbag' && !e.dead && !e.gone))
    let n = 0
    for (; pairOf(w); n++) onward(w)
    assert.ok(n / 60 > 2.6, `${seed} read ${n / 60}`)
  }
  assert.ok(late > 0, 'none of them was still at it')
})
test('standing still takes nothing, however long', () => {
  const w = road({ seed: 4 })
  toPair(w)
  hold(w, 600)
  assert.equal(w.run.relics.length, 0)
  assert.equal(pairOf(w).length, 2)
})
test('either row can be had by walking it, and the other goes', () => {
  for (const top of [true, false]) {
    const w = road({ seed: 4, stage: 1 })
    const pair = toPair(w)
    const want = pair.reduce((a, b) => (a.y < b.y === top ? a : b)).loot.id
    for (let f = 0; f < 300 && pairOf(w); f++) {
      const k = pairOf(w).find((k) => k.loot.id === want)
      w.step({ ...blankFrame(), x: 1, y: Math.abs(k.y - w.player.y) > 2 ? Math.sign(k.y - w.player.y) : 0 })
    }
    hold(w, 30)
    assert.deepEqual(w.run.relics, [want])
    assert.ok(!w.pickups.some((k) => k.loot?.type === 'relic'))
    assert.deepEqual(w.run.passed, [pair.map((k) => k.loot.id).find((id) => id !== want)])
  }
})
test('taking one shows: the street holds a beat and the thing goes up over her head', () => {
  const w = road({ seed: 4 })
  const ids = toPair(w).map((k) => k.loot.id)
  const pop = () => w.fx.find((f) => f.type === 'treasure')
  for (let f = 0; f < 300 && !w.run.relics.length; f++) (assert.ok(!pop()), onward(w))
  assert.ok(ids.includes(w.run.relics[0]))
  assert.equal(pop().loot.id, w.run.relics[0])
  assert.ok(w.hitstop >= 4)
  // and it is still that treasure while it flies to her, not the plain chest of the old drops
  const v = road({ seed: 4 })
  toPair(v)
  while (pairOf(v)) onward(v)
  const k = v.pickups.find((k) => k.magnet && k.loot)
  if (k) assert.ok(k.road != null)
})
test('one off the road is worth a bite, seen like any other, and no HP nobody told her about', () => {
  const w = road({ seed: 4 })
  toPair(w)
  const max = w.b.maxHp
  w.player.hp = max - 50
  for (let f = 0; f < 300 && !w.run.relics.length; f++) onward(w)
  assert.equal(w.player.hp, max - 20)
  assert.ok(w.fx.some((f) => f.type === 'text' && f.text === '+30'))
  assert.equal(w.b.maxHp, max)
})
test('a reload on the road keeps the pair and its one choice', () => {
  const w = road({ seed: 4 })
  const ids = toPair(w).map((k) => k.loot.id)
  const v = reload(w)
  const [a, b] = pairOf(v)
  assert.equal(b.pair, a)
  assert.deepEqual([a.loot.id, b.loot.id], ids)
  for (let f = 0; f < 300 && !v.run.relics.length; f++) onward(v)
  assert.equal(v.run.relics.length, 1)
})
test('a street begun before the pair keeps its one drop and the late runner', () => {
  const w = road({ seed: 4 }, true)
  const v = reload(w)
  assert.ok(!v.belt.loot?.road)
  for (let f = 0; f < 1500 && !v.run.relics.length; f++) onward(v)
  assert.equal(v.run.relics.length, 1)
  assert.ok(!v.run.passed)
  assert.ok(SHORT.exit > CHASE.exit)
})

// ---------- the words ----------
test('both signs fit the view with room for her, and every letter has a glyph', () => {
  const { m, s } = JSON.parse(fs.readFileSync(new URL('../assets/gen/fonts.json', import.meta.url)))
  const wide = (str, f) =>
    [...str].reduce((n, c) => (assert.ok(f.map[c], c + ' in ' + str), n + f.map[c][6]), 0)
  for (const r of POOL) {
    assert.ok(r.street, r.id)
    assert.ok(wide(r.street, m) <= 200, `${r.id} ${wide(r.street, m)}`)
    assert.ok(wide(r.en, s) <= 200)
    // what it costs is on the sign
    if (r.boss) assert.match(r.street, / · /)
  }
  for (const d of DUOS)
    assert.ok(wide(d.street || d.desc, m) <= 200 && !(d.street || d.desc).includes('#'), d.id)
  for (const st of STAGES)
    for (const id of rulesFor(st.boss)) {
      const line = 'BOSS ' + ENEMIES[st.boss].name + '  ' + RULES[id].kr.split('.')[0]
      assert.ok(wide(line, m) <= 200, line)
    }
})
test('the strip names the boss and its rule while there is still a choice', () => {
  const w = road({ seed: 4, stage: 2 })
  toPair(w)
  const rule = RULES[w.blocks.at(-1).rule]
  assert.ok(w.belt.receipt.text.includes(ENEMIES[STAGES[2].boss].name))
  assert.ok(w.belt.receipt.text.endsWith(rule.kr.split('.')[0]))
})
test('NO BRAKES brings the rush whenever there is ground for it', () => {
  const call = (rule, phase) =>
    callPlay(
      { type: STAGES[5].boss, rule, phase, lastForm: phase, turn: 0, history: [] },
      new Set(['claw', 'rush', 'pounce', 'roar'])
    )
  assert.equal(call('brakes', 2), 'rush')
  let same = 0
  for (const phase of [1, 2]) same += call(null, phase) === 'rush'
  assert.ok(same < 2)
})

test('HOT CORNER brings fire from the first answer on; without it none before RAGE', () => {
  const fires = (rule) => {
    const e = { type: STAGES[1].boss, rule, phase: 1, turn: 0, history: [], lastForm: 1 }
    let n = 0
    for (let i = 0; i < 9; i++) {
      const k = callPlay(e, new Set(['club', 'leap', 'tackle', ...(rule ? ['fire'] : [])]))
      e.history.push(k)
      n += k === 'fire'
      if (!i) assert.equal(k === 'fire', rule === 'hotcorner')
    }
    return n
  }
  assert.ok(fires('hotcorner') >= 3)
  assert.equal(fires(null), 0)
})

// ---------- what each one does ----------
test('SPIKED CLEATS: a POUND throws up whoever stands round the body', () => {
  const up = (id) => {
    const { w, list } = ring(id, [
      ['talgwi', 24, 0, { st: 'down' }],
      ['talgwi', 62, 14],
    ])
    hold(w, 2, { a: true })
    let z = 0
    for (let i = 0; i < 40; i++) (hold(w, 1), (z = Math.max(z, list[1].z)))
    return z
  }
  assert.ok(up('spikes') > 15)
  assert.equal(up(null), 0)
})
test('SPIKED CLEATS: so does a body driven into the floor out of the air', () => {
  const up = (id) => {
    const { w, p, list } = ring(id, [['talgwi', 62, 14]])
    const foe = list[0]
    // the last frames of a bound spike, her own shock ring not in it
    p.st = 'atk'
    p.t = 0
    p.hitSet = new Set()
    p.atk = {
      pose: [9, 11, 8],
      start: 0,
      active: 2,
      rec: 20,
      dmg: 0,
      reach: 0,
      back: 0,
      depth: 0,
      kind: 'air',
    }
    Object.assign(p.atk, { spike: true, bound: true, lunge: 0, hs: 0 })
    let z = 0
    for (let i = 0; i < 40; i++) (hold(w, 1), (z = Math.max(z, foe.z)))
    return z
  }
  assert.ok(up('spikes') > 15)
  assert.equal(up(null), 0)
})
test('WORK GLOVES: a heavy is lifted and thrown like anyone', () => {
  const grab = (id) => {
    const { w, p, list } = ring(id, [['guard', 26, 0]])
    hold(w, 30, { x: 1 })
    const held = p.st === 'grab' && p.grab.e === list[0]
    hold(w, 2, { x: 1, a: true })
    hold(w, 70)
    return held && list[0].hp < 300
  }
  assert.ok(grab('gloves'))
  assert.ok(!grab(null))
})
test("CATCHER'S MITT: a missed SWEET SPOT comes round again", () => {
  const spots = (id) => {
    const { w, p } = ring(id, [['talgwi', 150, 0]])
    let n = 0,
      last = 9
    for (let i = 0; i < 260; i++) {
      w.step({ ...blankFrame(), a: true, pa: i === 0 })
      if (p.chargeLvl === 2 && p.sweetT < last) n++
      last = p.chargeLvl === 2 ? p.sweetT : 9
    }
    return n
  }
  assert.equal(spots(null), 1)
  assert.ok(spots('mitt') >= 2)
})
test("CATCHER'S MITT leaves a DRIVE that is ready alone", () => {
  const { w, p } = ring('mitt', [['talgwi', 150, 0]])
  let first = null
  for (let i = 0; i < 300; i++) {
    p.sp = 100
    w.step({ ...blankFrame(), a: true, pa: i === 0 })
    if (p.focus === 1) first ??= i
    if (first != null) assert.equal(p.focus, 1, 'taken back at ' + i)
  }
  assert.ok(first > 0 && first < 150)
})
test('PAPER CRANE slows a JUST DODGE for longer; OFF THE WALL sends a body back ringing', () => {
  const slow = (id) => {
    const { w, p, list } = ring(id, [['talgwi', 40, 0]])
    hold(w, 3, { c: true, x: -1 })
    w.hurt(9, list[0], {})
    assert.ok(p.perfected)
    return w.slow
  }
  assert.ok(slow('crane') > slow(null) + 0.3)
  const { w, list } = ring('ball', [['talgwi', 40, 0]])
  Object.assign(list[0], {
    x: w.right - 20,
    st: 'air',
    z: 30,
    vz: 200,
    vx: 420,
    fly: { hits: new Set(), dmg: 9 },
  })
  hold(w, 14)
  assert.ok(list[0].fly.bounced && list[0].vx < 0)
  assert.equal(w.run.tally.t_ball, 1)
})
test('DUCT TAPE: something to hold at once, and a knockdown does not shake it loose', () => {
  const w = road({ seed: 1 })
  const [k] = toPair(w)
  k.loot.id = k.pair.loot.id = 'tape'
  w.player.held = null
  for (let f = 0; f < 300 && !w.run.relics.length; f++) onward(w)
  assert.equal(w.player.held?.kind, 'ball')
  const uses = w.player.held.uses
  w.hurt(9, null, { down: true })
  assert.equal(w.player.held?.uses, uses)
})
test('PRAYER BEADS: the drop shakes a wider floor, across the lanes too', () => {
  const down = (id, dx, dy) => {
    const { w, p, list } = ring(id, [['talgwi', dx, dy]])
    dropWave(w, p)
    hold(w, 6)
    return list[0].z > 0
  }
  assert.ok(down(null, 24, 0))
  assert.ok(!down(null, 24, 18) && down('beads', 24, 18))
  assert.ok(!down(null, 58, 0) && down('beads', 58, 0))
})
test('CORKED BAT: a HOME RUN off half a CHARGE, and the cork flies', () => {
  const half = (id) => {
    const { w, p } = ring(id, [['talgwi', 60, 0]])
    let f = 0
    for (; f < 200 && p.charge < 0.41 * w.b.chargeSpeed; f++)
      w.step({ ...blankFrame(), a: true, pa: f === 0 })
    w.step({ ...blankFrame(), ra: true })
    return { homer: !!p.atk?.homer, chips: w.fx.filter((x) => x.type === 'chip').length }
  }
  assert.ok(!half(null).homer)
  assert.ok(half('cork').homer && half('cork').chips >= 5)
})
test('CORKED BAT: its HOME RUN outweighs one let go late, not a SWEET one, and the bat is back sooner', () => {
  // a HOME RUN let go `late` frames after the bat is full; bare hands miss the SWEET SPOT by then
  const one = (id, late) => {
    const { w, p, list } = ring(id, [['talgwi', 150, 0]])
    let f = 0
    for (; f < 200 && !(p.chargeLvl >= 2); f++) w.step({ ...blankFrame(), a: true, pa: f === 0 })
    for (let i = 0; i < late; i++) w.step({ ...blankFrame(), a: true })
    w.b.crit = 0
    Object.assign(list[0], { x: p.x + 40, y: p.y, z: 0, vx: 0, st: 'move', hp: 900, max: 900 })
    for (let i = 0; i < 20 && !p.atk; i++) w.step({ ...blankFrame(), ra: i === 0 })
    assert.ok(p.atk?.homer)
    const { sweet, atk } = p
    // the blow itself, not the wall it flies into
    for (let i = 0; i < 20 && list[0].hp === 900; i++) w.step(blankFrame())
    return { dmg: 900 - list[0].hp, f, sweet, rec: atk.rec }
  }
  const sweet = one(null, 0),
    late = one(null, 30),
    cork = one('cork', 0)
  assert.ok(sweet.sweet && !late.sweet && !cork.sweet)
  assert.ok(cork.f < late.f * 0.8, `${cork.f} ${late.f}`)
  assert.ok(cork.dmg > late.dmg * 1.35 && cork.dmg < sweet.dmg * 0.6, `${cork.dmg} ${late.dmg} ${sweet.dmg}`)
  assert.ok(cork.rec < late.rec)
})
test('STRAW SANDALS: one ATTACK, however early in the roll, is the blow a JUST DODGE gives', () => {
  // pressed once, `at` frames into the roll
  const blow = (id, just, at) => {
    const { w, p, list } = ring(id, [['talgwi', 78, 0, { hp: 900, max: 900, speed: 0 }]])
    w.b.crit = 0
    hold(w, 20)
    list[0].x = p.x + 78
    let clean = false
    const hit = w.hit.bind(w)
    w.hit = (e, info) => ((clean ||= !!info.returned), hit(e, info))
    w.step({ ...blankFrame(), c: true, pc: true, x: 1 })
    if (just) w.hurt(9, list[0], {})
    for (let i = 1; i < 60 && list[0].hp === 900; i++)
      w.step({ ...blankFrame(), x: 1, a: i === at, pa: i === at })
    return { dmg: 900 - list[0].hp, clean }
  }
  for (const at of [3, 6, 10]) {
    const sandals = blow('sandals', false, at)
    assert.ok(sandals.clean, `pressed at frame ${at}`)
    assert.ok(sandals.dmg > blow(null, false, at).dmg * 1.5, `${at} ${sandals.dmg}`)
  }
  const just = blow(null, true, 10)
  assert.ok(just.clean && Math.abs(just.dmg - blow('sandals', false, 10).dmg) <= 1)
})
test('STRAW SANDALS: the attack out of any roll is the one a JUST DODGE gives', () => {
  const blow = (id, just) => {
    const { w, p, list } = ring(id, [['talgwi', 78, 0, { hp: 900, max: 900, speed: 0 }]])
    w.b.crit = 0
    hold(w, 20)
    list[0].x = p.x + 78
    hold(w, 2, { c: true, x: 1 })
    if (just) w.hurt(9, list[0], {})
    for (let i = 0; i < 70 && list[0].hp === 900; i++)
      w.step({ ...blankFrame(), x: 1, a: true, pa: i % 6 === 0 })
    return 900 - list[0].hp
  }
  const plain = blow(null, false),
    clean = blow('sandals', false)
  assert.ok(plain > 0 && clean > plain * 1.5, `${clean} ${plain}`)
})
test('PAPER CRANE: the whole roll is a JUST DODGE', () => {
  const late = (id) => {
    const { w, p, list } = ring(id, [['talgwi', 40, 0]])
    hold(w, 2, { c: true, x: -1 })
    while (p.st === 'dodge' && p.t < 0.23) w.step(blankFrame())
    assert.equal(p.st, 'dodge')
    w.hurt(9, list[0], {})
    return !!p.perfected
  }
  assert.ok(late('crane') && !late(null))
})
test('SHAMAN BLADE: the swing cuts red under half HP, and only there', () => {
  const smear = (hp) => {
    const { w, p } = ring('blade', [['talgwi', 34, 0]])
    p.hp = hp
    hold(w, 3, { a: true })
    return p.atk?.smearColor
  }
  assert.equal(smear(20), '#ff3f52')
  assert.notEqual(smear(90), '#ff3f52')
})
test('the first use shows the treasure once, and every use is counted', () => {
  const { w } = ring('sandals', [['talgwi', 150, 40]])
  const pops = () => w.fx.filter((f) => f.type === 'treasure').length
  let most = 0
  for (let n = 0; n < 3; n++) {
    hold(w, 2, { c: true, x: n % 2 ? -1 : 1 })
    for (let i = 0; i < 24; i++) (hold(w, 1), (most = Math.max(most, pops())))
  }
  assert.equal(most, 1)
  assert.deepEqual(w.run.felt, ['sandals'])
  assert.ok(w.run.tally.t_sandals >= 1)
})

// ---------- nothing left behind ----------
test('no feat holds a treasure of the road back: a new save sees all eleven', () => {
  const shut = lockedIds({}, [])
  for (const r of POOL) assert.ok(!shut.includes(r.id), r.id)
  for (const id of ['wallball', 'moonlit', 'srank', 'score300'])
    assert.ok(FEATS.find((f) => f.id === id).title)
})
test('no feat opens a treasure the street no longer gives', () => {
  for (const f of FEATS) {
    // CURSED BAT is DUEOKSINI's own, not one of the pair
    const r = f.unlock?.[0] === 'relic' && relicById[f.unlock[1]]
    if (r) assert.ok(r.road, f.id)
  }
  for (const id of SCOUT) assert.ok(FEATS.find((f) => f.id === id).unlock, id)
})

// ---------- the pretend player ----------
test('a steady hand goes to the row of its choice; a weak one and the masher take the nearer', () => {
  const picks = {}
  const drive = (bot, seed) => {
    const w = road({ seed, char: ROSTER[seed % 4], stage: seed % 6 })
    let near, want
    for (let f = 0; f < 1500 && !w.run.relics.length; f++) {
      const pair = pairOf(w)
      if (pair) {
        near = pair.reduce((a, b) => (Math.abs(a.y - w.player.y) <= Math.abs(b.y - w.player.y) ? a : b)).loot
          .id
        want = bot.s && roadPick(bot, w)?.loot.id
      }
      if (pair) picks.want = want || picks.want
      w.step(bot.frame(w))
      if (want) picks.last = want
    }
    return { got: w.run.relics[0], near, want: picks.last }
  }
  for (let seed = 1; seed <= 6; seed++) {
    for (const skill of ['average', 'expert']) {
      const r = drive(new Bot(skill, seed), seed)
      assert.equal(r.got, r.want, `${skill} ${seed}`)
    }
    for (const bot of [new Bot('novice', seed), new Repeat()]) {
      const r = drive(bot, seed)
      assert.equal(r.got, r.near)
    }
  }
})
test('a bot in WORK GLOVES goes for a heavy, and never without them', () => {
  const grabs = (id) => {
    let n = 0
    for (let seed = 1; seed <= 4; seed++) {
      const { w, p } = ring(id, [['guard', 46, 0]])
      const bot = new Bot('expert', seed)
      for (let f = 0; f < 90; f++) {
        w.step(bot.frame(w))
        if (p.st === 'grab') {
          n++
          break
        }
      }
    }
    return n
  }
  assert.ok(grabs('gloves') >= 2, String(grabs('gloves')))
  assert.equal(grabs(null), 0)
})
test('what it holds it reaches for', () => {
  const s = SKILLS.average
  assert.deepEqual(lean(s, new Set()), s)
  assert.ok(lean(s, new Set(['cork'])).charge > s.charge * 1.5)
  assert.ok(lean(s, new Set(['beads'])).air > s.air * 1.5)
  assert.ok(lean(SKILLS.expert, new Set(['kunai'])).dodgeAtk < 1)
})
