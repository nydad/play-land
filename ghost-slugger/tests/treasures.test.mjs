// The two treasures on the road to a boss: what comes up, how it is read and taken, what it does.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { ROSTER } from '../src/data/characters.js'
import { ENEMIES } from '../src/data/enemies.js'
import { FEATS, SCOUT } from '../src/data/feats.js'
import { RELICS, relicById } from '../src/data/relics.js'
import { STAGES } from '../src/data/stages.js'
import { Bot, SKILLS } from '../src/sim/bot.js'
import { RULES, rulesFor } from '../src/sim/boss.js'
import { callPlay } from '../src/sim/showdowns.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { CHASE, SHORT } from '../src/sim/crew.js'
import { ahead } from '../src/sim/path.js'
import { GROW } from '../src/sim/build.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { AHEAD } from '../src/sim/street-loot.js'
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
  const k = w.pickups.find((k) => k.road != null && !k.other)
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

// ---------- on the road ----------
for (const char of ROSTER)
  test(char + ' has time to read both, with the coin runner gone', () => {
    for (let stage = 0; stage < 6; stage++) {
      const w = road({ char, stage, seed: 2 })
      const [a, b] = toPair(w)
      assert.ok(!w.enemies.some((e) => e.type === 'goldbag'))
      const far = a.x - w.player.x
      assert.ok(far > 380 && far <= AHEAD, `S${stage + 1} ${far}`)
      assert.equal(a.x, b.x)
      assert.ok(Math.abs(a.y - b.y) > 40)
      let n = 0
      for (; pairOf(w) && n < 600; n++) {
        onward(w)
        // the floor climbs under them; they stay where feet can go
        for (const k of pairOf(w) || []) assert.ok(k.y >= w.floor[0] && k.y <= w.floor[1])
      }
      assert.ok(n >= 130 && n < 240, `S${stage + 1} read ${n / 60}`)
      for (let f = 0; f < 20; f++) onward(w)
      assert.equal(w.run.relics.length, 1)
      assert.equal(w.run.passed.length, 1)
    }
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
test('each treasure is a little more HP to carry it, on the street', () => {
  const w = road({ seed: 1 })
  const [k] = toPair(w)
  k.loot.id = 'kunai'
  k.pair.loot.id = 'ball'
  const max = w.b.maxHp
  assert.equal(w.player.hp, max)
  for (let f = 0; f < 300 && !w.run.relics.length; f++) onward(w)
  assert.equal(w.b.maxHp, max + GROW)
  assert.equal(w.player.hp, max + GROW, 'a full bar stays full')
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
