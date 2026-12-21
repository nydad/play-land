import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { LEFT } from '../src/sim/world.js'
import { duelDamage, GUARD } from '../src/sim/duel.js'
import { READ_HOLD } from '../src/sim/boss.js'

// the boss of a stage, standing in its arena with its opening play under way
function arena(stage) {
  const w = new StreetWorld(new Run({ stage, seed: 37, char: 'danbi', arcade: true }))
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

test('a boss on its feet shrugs off loose swings; its own counter lays it open', () => {
  const w = arena(0),
    e = w.boss
  e.st = 'move'
  e.mv = null
  assert.equal(duelDamage(w, e, { kind: 'bat' }, 100), 100 * GUARD.guard)
  assert.equal(duelDamage(w, e, { kind: 'proc', proc: true }, 100), 100 * GUARD.guard)
  // aimed answers land in full: a CHARGE, a thrown body, a JUST swing
  assert.equal(duelDamage(w, e, { kind: 'charge' }, 100), 100)
  assert.equal(duelDamage(w, e, { kind: 'fly' }, 100), 100)
  assert.equal(duelDamage(w, e, { kind: 'bat', precise: true }, 100), 100)
  e.st = 'stagger'
  e.opening = { cue: null, extra: false, spent: true }
  assert.equal(duelDamage(w, e, { kind: 'bat' }, 100), 100)
  e.opening = { cue: 'ram', extra: false, spent: true }
  assert.equal(duelDamage(w, e, { kind: 'bat' }, 100), 100 * GUARD.read)
  assert.ok(GUARD.read / GUARD.guard >= 3)
})

test('a hunt lands once per pass, however many shadows run', () => {
  for (const phase of [1, 3]) {
    const w = arena(5),
      e = w.boss,
      p = w.player,
      m = e.mv
    assert.equal(m.id, 'hunt')
    e.phase = phase
    p.hp = 9999
    let hits = 0,
      hp = p.hp
    for (let i = 0; i < 600 && e.mv === m; i++) {
      w.step(blankFrame())
      if (p.hp < hp) hits++
      hp = p.hp
    }
    assert.equal(hits, 1, 'phase ' + phase)
    assert.ok(m.struck)
  }
})

test('each RAGE names the one new thing the boss does', () => {
  const lines = ['DOUBLE STOMP', 'FIREBALL', 'FULL VOLLEY', 'PETAL STORM', 'SCRAP RAIN', 'TRIPLE CLAW']
  for (let stage = 0; stage < 6; stage++) {
    const w = arena(stage),
      e = w.boss
    e.hp = Math.round(e.max * 0.45)
    for (let i = 0; i < 900 && e.phase < 2; i++) w.step(blankFrame())
    assert.equal(e.phase, 2)
    assert.equal(w.banner.text, 'RAGE')
    assert.equal(w.banner.sub, lines[stage])
    assert.ok(w.fx.some((f) => f.type === 'shed') || w.banner.t < w.banner.life)
  }
})

test('after pitching from the far side, Dueoksini runs back in', () => {
  const w = arena(1),
    e = w.boss,
    p = w.player,
    m = e.mv
  assert.equal(m.id, 'battery')
  p.hp = 9999
  for (let i = 0; i < 900 && e.mv === m; i++) w.step(blankFrame())
  assert.ok(e.closeIn > w.time)
  assert.equal(e.st, 'move')
  w.step(blankFrame())
  if (Math.abs(e.x - p.x) > 70) assert.ok(Math.abs(e.vx) > e.speed * 2)
})

test('after a volley, Wolha comes in to arm’s length before her next move', () => {
  const w = arena(3),
    e = w.boss,
    p = w.player,
    m = e.mv
  assert.equal(m.id, 'moon')
  p.hp = 9999
  for (let i = 0; i < 900 && e.mv === m; i++) w.step(blankFrame())
  assert.ok(e.closeIn > w.time)
  const far = Math.abs(e.x - p.x)
  let moved = false
  for (let i = 0; i < 60 && e.st === 'move'; i++) {
    w.step(blankFrame())
    if (Math.abs(e.x - p.x) < far - 10) moved = true
    if (e.st !== 'move') assert.ok(Math.abs(e.x - p.x) < 60)
  }
  assert.ok(moved || far < 60)
})

test('countered, a boss stays down READ_HOLD longer than after a poise break', () => {
  const down = (read) => {
    const w = arena(0),
      e = w.boss
    w.player.hp = 9999
    if (!read) {
      e.st = 'move'
      e.mv = null
    }
    e.forceStagger = true
    w.step(blankFrame())
    assert.equal(e.st, 'stagger')
    assert.equal(e.opening.cue, read ? 'ram' : null)
    let n = 0
    while (e.st === 'stagger' && n < 600) {
      w.step(blankFrame())
      n++
    }
    return n
  }
  // the read also adds its own short hit-stop
  const extra = (down(true) - down(false)) / 60
  assert.ok(extra > READ_HOLD - 0.05 && extra < READ_HOLD + 0.2, String(extra))
})

test('a rake that lands ends the claw chain, and the tiger lets you up', () => {
  for (const phase of [1, 2]) {
    const w = arena(5),
      e = w.boss,
      p = w.player
    e.phase = phase
    p.hp = 9999
    e.dir = 1
    p.x = e.x + 30
    p.y = e.y
    const m = (e.mv = { id: 'claw', step: 0, t: 0, hit: false, signature: false, hurt0: w.stats.hurt })
    e.st = 'mv'
    const steps = new Set()
    for (let i = 0; i < 300 && e.mv === m; i++) {
      p.x = e.x + 30 * e.dir
      p.y = e.y
      w.step(blankFrame())
      steps.add(m.step)
    }
    assert.ok(w.stats.hurt > 0)
    assert.ok(!steps.has(2), 'phase ' + phase + ' swung again after landing')
    assert.equal(e.st, 'move')
    assert.ok(e.moveCd > 1.5)
  }
})
