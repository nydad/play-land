import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { LEFT } from '../src/sim/world.js'
import { ROSTER } from '../src/data/characters.js'
import { duelDamage, nearTarget, duelCue, gateSignal, GUARD } from '../src/sim/duel.js'
import { inMark } from '../src/sim/marks.js'
import { bigBounds } from '../src/sim/enemy.js'

function begin(stage, char = 'danbi') {
  const w = new StreetWorld(new Run({ stage, seed: 37, char, arcade: true }))
  const r = w.blocks.at(-1)
  w.cam.x = r.at
  w.left = w.cam.x + LEFT
  w.right = w.cam.x + VW - LEFT
  w.player.x = w.left + 57
  w.props = []
  w.enterBlock(r.index)
  for (let j = 0; !w.boss?.mv && j < 450; j++) w.step(blankFrame())
  assert.ok(w.boss.mv.signature)
  return w
}
function copy(w) {
  const { run, state } = JSON.parse(JSON.stringify({ run: w.run, state: captureStreet(w) }))
  return restoreStreet(Run.fromJSON(run), state)
}
const steer = (dy, margin = 1.75) => (Math.abs(dy) > margin ? Math.sign(dy) : 0)
function hitWall(w, tilt) {
  const m = w.boss.mv,
    e = w.boss,
    p = w.player
  for (let j = 0; j < 315 && m === e.mv; j++) {
    const f = blankFrame()
    if (!m.step && m.target && tilt) f.y = steer(m.target.y - p.y)
    if (m.step === 1 && m.t > 0.05 && Math.abs(e.y - p.y) < 28) f.y = e.y < w.floor[0] + 42 ? 1 : -1
    w.step(f)
  }
  assert.equal(e.st, 'stagger')
  assert.equal(w.stats.hurt, 0)
  assert.equal(w.run.tally.read_ram, 1)
  return m
}

test('bait the general into the marked door to improve a single opening', () => {
  const w = begin(0),
    v = copy(w)
  const m = hitWall(w, true),
    normal = hitWall(v, false)
  assert.ok(m.target.broken && !normal.target.broken)
  assert.equal(w.run.tally.gateCrash, 1)
  assert.equal(w.boss.hp, w.boss.max - Math.round(w.boss.max * 0.14))
  assert.equal(v.boss.hp, v.boss.max)
  const strike = { kind: 'charge', crit: true }
  const e = w.boss
  // a read opening lays the boss open to everything (GUARD.read), an aimed blow most (GUARD.aimed)
  assert.equal(duelDamage(w, e, { kind: 'proc' }, 12), 12 * GUARD.read)
  assert.ok(!e.opening.spent)
  const bonus = duelDamage(w, e, strike, 24),
    vs = duelDamage(v, v.boss, strike, 24)
  assert.ok(bonus > vs && vs > 24 * GUARD.aimed)
  assert.equal(duelDamage(w, e, strike, 24), 24 * GUARD.aimed)
  assert.equal(w.run.tally.punishes, 1)
  const r = copy(w)
  assert.equal(duelDamage(r, r.boss, strike, 24), 24 * GUARD.aimed)
  assert.ok(r.boss.opening.spent)
})
test('a committed boss guards the front, a timed finish and a flank both get through', () => {
  const w = begin(0),
    e = w.boss,
    p = w.player
  const ordinary = { kind: 'bat' }
  e.dir = Math.sign(p.x - e.x)
  const reduced = duelDamage(w, e, ordinary, 100)
  assert.ok(reduced > 0 && reduced < 60)
  assert.equal(duelDamage(w, e, { ...ordinary, precise: true }, 100), 100)
  assert.equal(duelDamage(w, e, { kind: 'special', twin: true }, 100), 100)
  e.dir *= -1
  assert.ok(duelDamage(w, e, ordinary, 100) > 100)
  e.mv.punish = true
  assert.ok(duelDamage(w, e, { kind: 'throw' }, 100) > 140)
})

for (const char of ROSTER) {
  test(char + ' meets a gold petal from inside the gap before the second wall', () => {
    let w = begin(3, char),
      fired = false,
      saved = false
    for (let i = 0; i < 360 && w.boss.st === 'mv'; i++) {
      const m = w.boss.mv,
        p = w.player
      const f = blankFrame()
      if (m.safe) f.y = steer(m.safe - p.y)
      const s = w.shots.find((s) => s.petal && !s.gone && s.owner === 'e')
      if (s && !fired && Math.abs(s.x - p.x) < 64) {
        assert.equal(w.shots.filter((o) => o.petal).length, 1)
        assert.ok(Math.abs(p.y - s.gap) < 6)
        f.x = Math.sign(s.x - p.x)
        fired = f.a = f.pa = true
      }
      w.step(f)
      if (!saved && m.wall?.returning) {
        saved = true
        w = copy(w)
        assert.equal(
          w.boss.mv.wall.returning,
          w.shots.find((s) => s.petal)
        )
      }
    }
    assert.ok(fired && saved)
    assert.equal(w.stats.hurt, 0)
    assert.equal(w.boss.st, 'stagger')
    assert.equal(w.run.tally.read_moon, 1)
    assert.equal(w.run.tally.petals, 1)
  })
}

test('charge and move against three speeds in the second inning', () => {
  const w = begin(1),
    e = w.boss
  e.phase = 2
  const seen = new Set(),
    pitches = []
  for (let i = 0; i < 350 && e.mv?.signature; i++) {
    w.step(blankFrame())
    for (const s of w.shots)
      if (s.backfire && !seen.has(s)) {
        seen.add(s)
        pitches.push([s.change, Math.abs(s.vx)])
      }
  }
  assert.equal(pitches.length, 3)
  assert.equal(pitches[1][0], true)
  assert.ok(pitches[0][1] > pitches[1][1] && pitches[1][1] < pitches[2][1])
})
test('a seal shared with Chasa hurts the slugger and does not expose him', () => {
  const w = begin(2),
    p = w.player,
    e = w.boss,
    m = e.mv
  let shared = false
  for (let j = 0; j < 200 && m === e.mv; j++) {
    const f = blankFrame()
    if (!shared) {
      f.x = j === 2 ? 0 : Math.sign(e.x - p.x)
      f.y = steer(e.y - p.y)
    }
    if (m.latest && inMark(m.latest, e) && inMark(m.latest, p)) shared = true
    w.step(f)
  }
  assert.ok(shared)
  assert.ok(w.stats.hurt > 0)
  assert.equal(w.run.tally.read_warrant, undefined)
})
test('the second magnetic core is above or below the runner, and it can be smashed on foot', () => {
  const w = begin(4),
    p = w.player,
    e = w.boss,
    m = e.mv
  e.phase = 2
  const y0 = p.y
  for (let i = 0; i < 195 && e.mv === m; i++) {
    const f = blankFrame()
    if (m.core) {
      const c = m.core
      f.y = steer(c.y - p.y)
      f.x = steer(c.x - p.x, 28)
      if (c.landed && !c.batted && Math.abs(c.y - p.y) < 13 && p.st !== 'atk') {
        f.x = Math.sign(c.x - p.x)
        f.a = f.pa = true
      }
    }
    w.step(f)
  }
  assert.ok(Math.abs(m.core.y - y0) > 19)
  assert.equal(e.st, 'stagger')
  assert.equal(w.stats.hurt, 0)
  assert.equal(w.run.tally.read_magnet, 1)
})

for (const char of ROSTER)
  test(char + ' leads the mountain king onto the cairn, and still has to dodge', () => {
    const w = begin(5, char)
    const p = w.player,
      m = w.boss.mv
    for (let f = 0; !m.mark && f < 255; f++) {
      const input = blankFrame()
      if (m.target && m.line) {
        input.x = steer(m.target.x - p.x, 5)
        // Circle to the outside of the first shade. The next one locks
        // low, leaving the cairn free for the last landing.
        input.y = steer((m.step < 2 || (m.step === 2 && m.t < 0.5) ? w.floor[1] - 21 : m.target.y) - p.y, 3)
      }
      w.step(input)
    }
    assert.ok(m.mark && nearTarget(m.target, m.mark.x, m.mark.y))
    assert.equal(w.stats.hurt, 0)
    assert.ok(inMark(m.mark, p))
    const still = copy(w)
    for (let f = 0; f < 60; f++) {
      const late = m.mark.t >= m.mark.warn - 0.085 && !m.mark.fired
      w.step({ ...blankFrame(), x: late ? 1 : 0, c: late, pc: late })
      still.step(blankFrame())
    }
    assert.equal(w.boss.st, 'stagger')
    assert.equal(m.target.broken, true)
    assert.equal(w.run.tally.tigerCrash, 1)
    assert.equal(w.stats.hurt, 0)
    assert.ok(still.stats.hurt >= 10)
  })

function hitPitch(w, waitForChange = false) {
  const f = blankFrame()
  const s = w.shots.find((s) => !s.gone && s.owner === 'e' && s.backfire)
  if (!s) return f
  const p = w.player
  if (!s.change && waitForChange) {
    if (s.first) f.y = p.y - s.y < 19 ? 1 : 0
    else if ((p.x - s.x) * s.vx > 0 && Math.abs(s.x - p.x) < 43 && p.dodges > 0) {
      f.y = -1
      f.c = f.pc = true
    }
    return f
  }
  f.y = steer(s.y - p.y, 3)
  if (
    !p.atk &&
    (s.x - p.x) * s.vx < 0 &&
    Math.abs(s.x - p.x) < 34 + Math.abs(s.vx) * 0.1 &&
    Math.abs(s.y - p.y) < 7
  ) {
    f.x = Math.sign(s.x - p.x)
    f.a = f.pa = true
  }
  return f
}
for (const char of ROSTER)
  test(char + ' beats the return pitch for a second-inning knockdown', () => {
    let w = begin(1, char),
      miss = null
    w.boss.phase = 2
    let saved = false
    for (let i = 0; i < 520 && w.boss.mv?.signature; i++) {
      const r = w.boss.mv.rally
      if (!saved && r?.step === 'in') {
        w = copy(w)
        assert.ok(w.shots.includes(w.boss.mv.rally.ball))
        saved = true
      }
      if (r?.step === 'wind' && !miss) {
        assert.equal(w.boss.hp, w.boss.max)
        assert.equal(w.stats.reflect, 1)
        miss = copy(w)
      }
      w.step(hitPitch(w))
    }
    assert.ok(saved && miss)
    assert.equal(w.stats.reflect, 2)
    assert.equal(w.stats.hurt, 0)
    assert.equal(w.boss.st, 'stagger')
    assert.equal(w.boss.opening.extra, true)
    assert.equal(w.run.tally.pitchDuels, 1)
    assert.equal(w.run.tally.pitchWins, 1)
    for (let i = 0; i < 220 && miss.boss.mv?.signature; i++) miss.step(blankFrame())
    assert.ok(miss.stats.hurt > 0)
    assert.equal(miss.run.tally.pitchWins, undefined)
    assert.equal(miss.boss.mv, null)
  })
test('a runner can skip the duel by stepping out and waiting for the changeup', () => {
  const w = begin(1)
  w.boss.phase = 2
  for (let i = 0; i < 480 && w.boss.mv?.signature; i++) w.step(hitPitch(w, true))
  assert.equal(w.stats.reflect, 1)
  assert.equal(w.stats.hurt, 0)
  assert.equal(w.boss.st, 'stagger')
  assert.equal(w.run.tally.pitchDuels, undefined)
  assert.equal(w.boss.opening.extra, false)
})

test('lead to the cairn only once the final shadow commits to its lane', () => {
  for (const phase of [1, 2, 3]) {
    // the cairn up and to her right
    const mv = { id: 'hunt', step: 0, target: { x: 300, y: 60, r: 35 } }
    const foe = { phase, mv }
    const w = { player: { x: 200, y: 80 } }
    for (; mv.step < 2 * phase; mv.step++) assert.deepEqual(duelCue(foe, w), { text: 'MOVE ↑↓' })
    assert.deepEqual(duelCue(foe, w), { text: '돌탑  ·  MOVE', arrow: '→' })
    Object.assign(w.player, { x: 290, y: 110 })
    assert.deepEqual(duelCue(foe, w), { text: '돌탑  ·  MOVE', arrow: '↑' })
    // on it: the name alone
    w.player.y = 64
    assert.deepEqual(duelCue(foe, w), { text: '' })
    mv.mark = { cairn: true }
    assert.deepEqual(duelCue(foe, w), { text: 'JUST DODGE' })
  }
})

test('a splintered gate absorbs the rage shockwave and only takes one slice of health', () => {
  const w = begin(0)
  w.boss.phase = 2
  w.boss.hp = Math.floor(w.boss.max * 0.45)
  const v = copy(w)
  const hp = w.boss.hp
  w.b.dmg *= 2
  const m = hitWall(w, true)
  hitWall(v, false)
  assert.ok(m.target.broken)
  assert.equal(w.boss.hp, hp - Math.round(w.boss.max * 0.14))
  assert.ok(!w.hazards.some((h) => h.kind === 'shock'))
  assert.ok(v.hazards.some((h) => h.kind === 'shock'))
  const loaded = copy(w)
  for (let f = 0; f < 14; f++) loaded.step(blankFrame())
  assert.equal(loaded.boss.hp, w.boss.hp)
  assert.equal(loaded.run.tally.gateCrash, 1)
})

test('a low-health general can be beaten by the gate impact', () => {
  const w = begin(0)
  const e = w.boss,
    m = e.mv,
    p = w.player
  e.hp = 1
  for (let f = 0; f < 310 && !e.dead; f++) {
    const i = blankFrame()
    if (m.step === 0 && m.target) i.y = steer(m.target.y - p.y)
    if (m.step === 1 && m.t > 0.05 && Math.abs(e.y - p.y) < 28) i.y = 1
    w.step(i)
  }
  assert.ok(e.dead)
  assert.equal(e.lastHitBy, 'gate')
  assert.equal(w.run.tally.gateCrash, 1)
  for (let i = 0; !w.result && i < 500; i++) w.step(blankFrame())
  assert.equal(w.result, 'clear')
})

function pinned(char, side, phase, stage) {
  const w = begin(stage, char)
  const e = w.boss,
    p = w.player
  e.phase = phase
  e.x = bigBounds(w, e)[side > 0 ? 1 : 0]
  p.x = w.midX + side * 86
  e.y = p.y = (w.floor[0] + w.floor[1]) / 2
  assert.equal(e.mv.back, undefined)
  return w
}

test('the post marker uses the actual stopping point, even along the last fraction of the marked row', () => {
  for (const side of [-1, 1]) {
    const w = pinned('danbi', side, 1, 0)
    w.step(blankFrame())
    const m = w.boss.mv
    const t = m.target
    const wall = bigBounds(w, w.boss)[side > 0 ? 1 : 0]
    assert.equal(Math.abs(t.x - wall), 7)
    for (const offset of [-15.8, -15, -10, 0, 10, 15, 15.8]) {
      w.player.y = t.y + offset
      const g = gateSignal(w, w.boss)
      assert.equal(g.lined, nearTarget(t, wall, w.player.y))
      assert.equal(g.lined, Math.abs(offset) <= 15)
      assert.equal(g.dir, g.lined ? 0 : -Math.sign(offset))
    }
  }
})

for (const char of ROSTER) {
  test(char + ' can follow the post arrows on either side, even when blocking the retreat', () => {
    for (const side of [-1, 1])
      for (const phase of [1, 2]) {
        let w = pinned(char, side, phase, 0),
          reloaded = false
        const phases = new Set()
        for (let i = 0; i < 260 && w.boss.mv; i++) {
          const e = w.boss,
            m = e.mv,
            f = blankFrame()
          const sign = gateSignal(w, e)
          if (sign) {
            if (sign.locked) {
              assert.ok(sign.lined)
              assert.equal(e.dir, side)
              phases.add(sign.dir ? 'escape' : 'safe')
              if (m.t > 0.12 || m.step > 1) f.y = sign.dir
            } else {
              phases.add(sign.dir ? 'aim' : 'hold')
              if (i >= 10) f.y = sign.dir
            }
          }
          w.step(f)
          if (m.flank && !reloaded && i >= 10) {
            reloaded = true
            w = copy(w)
          }
        }
        assert.ok(reloaded)
        assert.deepEqual([...phases], ['aim', 'hold', 'escape', 'safe'])
        assert.equal(w.run.tally.gateCrash, 1)
        assert.equal(w.stats.hurt, 0)
        assert.equal(w.boss.st, 'stagger')
      }
  })

  test(char + ' cannot body-block the pitcher into throwing away from the field', () => {
    for (const side of [-1, 1])
      for (const phase of [1, 2]) {
        const w = pinned(char, side, phase, 1)
        for (let i = 0; i < 200 && !w.shots.some((s) => s.backfire); i++) w.step(blankFrame())
        const ball = w.shots.find((s) => s.backfire)
        assert.ok(ball)
        assert.equal(Math.sign(ball.vx), side)
        // a long throw from the mound (showdowns.js MOUND), never point blank
        assert.ok((w.player.x - ball.x) * side > 100)
        assert.ok(Math.abs(w.player.y - ball.y) <= 1)
      }
  })
}
