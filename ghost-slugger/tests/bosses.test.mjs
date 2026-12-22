import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { LEFT } from '../src/sim/world.js'
import { duelDamage, GUARD, guardOf, gloatOf, hasRead, READS, wouldCatch, READ_C } from '../src/sim/duel.js'
import { duelLine } from '../src/view/hudplan.js'
import { READ_HOLD } from '../src/sim/boss.js'
import { openingTime } from '../src/sim/knockdown.js'

// the boss of a stage, standing in its arena with its opening play under way
function arena(stage, char = 'danbi') {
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

test('a boss on its feet shrugs off loose swings; its own counter lays it open', () => {
  const w = arena(0),
    e = w.boss
  e.st = 'move'
  e.mv = null
  // the general guards less than the rest
  assert.ok(guardOf(e) > GUARD.guard)
  assert.equal(duelDamage(w, e, { kind: 'bat' }, 100), 100 * guardOf(e))
  assert.equal(duelDamage(w, e, { kind: 'proc', proc: true }, 100), 100 * guardOf(e))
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
  assert.equal(duelDamage(w, e, { kind: 'bat', precise: true }, 100), 100 * GUARD.aimed)
})

test('a boss on its feet takes two CHARGEs in a row, then catches them until another blow lands', () => {
  for (let stage = 0; stage < 6; stage++) {
    const w = arena(stage),
      e = w.boss
    const stand = (o) =>
      Object.assign(e, { st: 'move', t: 0, mv: null, gloat: false, moveCd: 2, hp: 9e5, ...o })
    const at = (info) => {
      const i = { ...info }
      return [duelDamage(w, e, i, 100), !!i.caught]
    }
    const charge = { kind: 'charge', crit: true, precise: true }
    stand({ reads: 0 })
    for (let i = 0; i < READS; i++) assert.deepEqual(at(charge), [100, false], 'stage ' + stage)
    assert.ok(hasRead(e))
    // caught: the guard holds and its own move comes at once
    const [bite, held] = at(charge)
    assert.ok(held && bite < 100 * guardOf(e))
    assert.ok(e.moveCd <= 0.1)
    // a jab changes nothing, nor does a charm
    at({ kind: 'bat', atk: { next: 'j2' } })
    at({ kind: 'proc', proc: true })
    assert.ok(at(charge)[1])
    // what it cannot help it does not catch
    for (const o of [{ counter: true }, { returned: true }, { atk: { drive: 'comet' } }]) {
      e.reads = READS
      assert.ok(!at({ ...charge, ...o })[1])
      assert.ok(!hasRead(e))
    }
    e.reads = READS
    stand({ mv: { id: 'x', punish: 1 }, st: 'mv' })
    assert.ok(!at(charge)[1] && hasRead(e))
    stand({ st: 'stagger', opening: { cue: null, extra: false, spent: true } })
    assert.ok(!at(charge)[1] && hasRead(e))
    // any other blow makes it look elsewhere
    for (const info of [
      { kind: 'bat', fin: true, atk: {} },
      { kind: 'air', atk: {} },
      { kind: 'fly', proc: true },
      { kind: 'throw' },
      { kind: 'item' },
      { kind: 'special' },
      { kind: 'bat', precise: true, atk: { next: 'j2' } },
    ]) {
      stand({ reads: READS })
      at(info)
      assert.ok(!hasRead(e), info.kind)
      assert.deepEqual(at(charge), [100, false])
    }
  }
})

test('a boss that has read the swing stops laughing and stands its guard', () => {
  const w = arena(0),
    e = w.boss,
    p = w.player
  p.hp = 9999
  e.reads = READS
  for (let i = 0; i < 1500 && !(e.st === 'move' && w.stats.hurt); i++) w.step(blankFrame())
  assert.ok(w.stats.hurt && e.st === 'move')
  assert.ok(!e.gloat && e.moveCd < 1.4)
  // the second CHARGE lands on a laughing one, and that is the end of the joke
  Object.assign(e, { gloat: true, reads: READS - 1, mv: null })
  assert.equal(duelDamage(w, e, { kind: 'charge' }, 100), 100 * GUARD.aimed)
  assert.ok(!e.gloat && hasRead(e))
})

test('a caught CHARGE clanks: no SWEET SPOT, no gold number, no push', () => {
  const w = arena(1),
    e = w.boss,
    p = w.player
  Object.assign(e, { st: 'move', mv: null, reads: READS, x: p.x + 40, y: p.y, vx: 0, moveCd: 2, poise: 0 })
  w.fx.length = 0
  w.sounds.length = 0
  const info = {
    kind: 'charge',
    crit: true,
    precise: true,
    homer: true,
    dmg: 60,
    dir: 1,
    launch: [200, 200],
    atk: {},
  }
  assert.ok(w.hit(e, info))
  assert.ok(info.caught)
  assert.ok(w.sounds.some(([n]) => n === 'clank') && !w.sounds.some(([n]) => n === 'sweetcrack'))
  assert.ok(!w.fx.some((f) => f.type === 'num'))
  assert.deepEqual(
    w.fx.filter((f) => f.type === 'spark').map((f) => f.color),
    [READ_C]
  )
  assert.ok(e.vx <= 30 && e.poise < e.poiseMax * 0.1)
  assert.equal(w.run.tally.readCatch, 1)
})

// Hold ATTACK by the clock on a boss pinned `far` away, let go when `when` says, and list the blows.
function letGo(w, far, when, pin = {}) {
  const e = w.boss,
    p = w.player,
    blows = []
  w.enemies = [e]
  p.y = e.y
  p.x = w.left + 170
  p.dir = 1
  const hit = w.hit.bind(w)
  w.hit = (o, info) => {
    const hp = o.hp
    const ok = hit(o, info)
    if (ok && o === e) blows.push({ kind: info.kind, caught: !!info.caught, dmg: hp - o.hp })
    return ok
  }
  let held = true
  for (let i = 0; i < 260; i++) {
    Object.assign(e, { st: 'move', t: 0.1, mv: null, moveCd: 9, vx: 0, vy: 0, poise: 0, y: p.y }, pin)
    if (held) {
      Object.assign(e, { x: p.x + far, reads: pin.reads ?? READS })
      blows.length = 0
    }
    p.inv = 9
    const go = held && p.st === 'charge' && when(p)
    w.step({ ...blankFrame(), a: held && !go, pa: i === 0, ra: go })
    if (go) held = false
  }
  assert.ok(!held)
  return blows
}

test("no batter's DRIVE is ever caught, near or far, and it wipes the boss's memory", () => {
  for (const char of ['danbi', 'taejin', 'sori', 'gangsoe'])
    for (const far of [40, 90]) {
      const w = arena(0, char)
      w.player.sp = 100
      const blows = letGo(w, far, (p) => p.focus === 1, { hp: 9e5 })
      assert.ok(blows.length || far > 40, char + far)
      assert.ok(!blows.some((b) => b.caught), char + ' ' + far)
      if (blows.length) assert.ok(!hasRead(w.boss), char + ' ' + far)
    }
})

test('the last blow of a fight can be caught too: no HOME RUN for it, no LIFE back', () => {
  const w = arena(1),
    p = w.player
  p.hp = 40
  p.claim = 30
  const blows = letGo(w, 45, (q) => q.chargeLvl === 2 && q.sweetT > 0.04, { hp: 5 })
  assert.ok(blows.some((b) => b.caught))
  assert.ok(w.boss.dead)
  assert.ok(!w.run.tally.homer && !w.run.tally.sweetHomer && !w.shot)
  assert.equal(p.hp, 40)
})

test('steel says caught: before the DRIVE is full, behind her back, never over an opening', () => {
  const w = arena(2),
    e = w.boss,
    p = w.player
  w.enemies = [e]
  Object.assign(e, { st: 'move', mv: null, reads: READS, x: p.x + 50, y: p.y })
  Object.assign(p, { st: 'charge', dir: 1, focus: 0 })
  const line = () => duelLine(w).tone === 'read'
  assert.ok(wouldCatch(w, p) && line())
  p.focus = 0.5
  assert.ok(wouldCatch(w, p))
  p.focus = 1
  assert.ok(!wouldCatch(w, p))
  p.focus = 0
  p.dir = -1
  assert.ok(wouldCatch(w, p))
  for (const o of [{ st: 'stagger' }, { st: 'mv', mv: { id: 'x', punish: 1 } }]) {
    Object.assign(e, { st: 'move', mv: null }, o)
    assert.ok(!wouldCatch(w, p) && !line(), JSON.stringify(o))
  }
  Object.assign(e, { st: 'move', mv: null, x: p.x + 200 })
  assert.ok(!wouldCatch(w, p) && line())
  // a SLAM is another blow, and a new batter brings a new swing
  Object.assign(e, { st: 'grabbed', reads: READS })
  duelDamage(w, e, { kind: 'throw' }, 100)
  assert.ok(!hasRead(e))
  e.reads = READS
  w.continueWith('danbi')
  assert.ok(hasRead(e))
  w.continueWith('gangsoe')
  assert.ok(!hasRead(e))
})

test('a boss whose move landed gloats with its guard down until the next one', () => {
  for (let stage = 0; stage < 6; stage++) {
    const w = arena(stage),
      e = w.boss,
      p = w.player
    p.hp = 9999
    // stand there and take it
    for (let i = 0; i < 1500 && !(e.st === 'move' && w.stats.hurt); i++) w.step(blankFrame())
    // the king never lowers his
    if (stage === 5) {
      assert.ok(!e.gloat)
      assert.equal(duelDamage(w, e, { kind: 'bat' }, 100), 100 * guardOf(e))
      continue
    }
    assert.ok(e.gloat, 'stage ' + stage)
    // time to get up and swing back, and a loose swing bites
    assert.ok(e.moveCd > 1, 'stage ' + stage + ' ' + e.moveCd)
    assert.equal(duelDamage(w, e, { kind: 'bat' }, 100), 100 * gloatOf(e))
    assert.ok(gloatOf(e) > guardOf(e) * 1.3)
    // an aimed one bites as hard as on a READ, a loose one never harder than there
    for (const aimed of [
      { kind: 'bat', precise: true },
      { kind: 'charge' },
      { kind: 'throw' },
      { kind: 'bat', counter: true },
    ])
      assert.equal(duelDamage(w, e, aimed, 100), 100 * GUARD.aimed)
    assert.ok(duelDamage(w, e, { kind: 'item' }, 100) >= duelDamage(w, e, { kind: 'bat' }, 100))
    assert.ok(gloatOf(e) <= GUARD.read && GUARD.read < GUARD.aimed)
    // the first one of the fight says so, and it laughs where it stands (once it has run back in)
    assert.ok(w.fx.some((f) => f.text === 'OPEN'))
    let at
    for (let i = 0; i < 180 && at !== e.x; i++) {
      at = e.x
      w.step(blankFrame())
    }
    assert.ok(!e.mv)
    assert.equal(e.frame, e.def.fall[0], 'stage ' + stage)
    // the first swing it takes rings where the guard would have clanked, once a gloat
    e.gloatHit = false
    w.sounds.length = 0
    for (let i = 0; i < 3; i++) duelDamage(w, e, { kind: 'bat' }, 100)
    assert.deepEqual(
      w.sounds.map((s) => s[0]),
      ['accent']
    )
    // its next move brings the guard back up
    for (let i = 0; i < 600 && !e.mv; i++) w.step(blankFrame())
    assert.ok(e.mv)
    e.dir = Math.sign(p.x - e.x) || 1
    assert.ok(duelDamage(w, e, { kind: 'bat' }, 100) < 100)
  }
  // a move that missed gives nothing away, and a knockdown ends a gloat
  const w = arena(0),
    e = w.boss
  e.st = 'move'
  e.mv = null
  assert.equal(duelDamage(w, e, { kind: 'bat' }, 100), 100 * guardOf(e))
  e.gloat = true
  e.forceStagger = true
  w.step(blankFrame())
  assert.equal(e.st, 'stagger')
  assert.ok(!e.gloat)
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

test('a shadow that meets a BLOCK does not end the hunt', () => {
  const w = arena(5),
    e = w.boss,
    p = w.player,
    m = e.mv
  p.hp = 9999
  p.shield = 1
  let hits = 0,
    hp = p.hp
  for (let i = 0; i < 600 && e.mv === m; i++) {
    w.step(blankFrame())
    if (p.hp < hp) hits++
    hp = p.hp
  }
  assert.equal(p.shield, 0)
  assert.equal(hits, 1)
})

test('the DOWN count of a countered boss runs without a pause', () => {
  const w = arena(0),
    e = w.boss
  w.player.hp = 9999
  e.forceStagger = true
  w.step(blankFrame())
  assert.ok(e.opening.cue)
  assert.ok(openingTime(e) > 1.68 + READ_HOLD - 0.01)
  // only a hit-stop (a few frames) may hold the count
  let left = openingTime(e) - e.t,
    still = 0
  for (let n = 0; e.st === 'stagger' && n < 600; n++) {
    w.step(blankFrame())
    if (e.st !== 'stagger') break
    const now = openingTime(e) - e.t
    still = now < left ? 0 : still + 1
    assert.ok(still <= 10, 'stalled at ' + now.toFixed(2))
    left = now
  }
})

test('past two lines at once, the king rages one phase at a time', () => {
  const w = arena(5),
    e = w.boss
  w.player.hp = 9999
  w.player.inv = 99
  e.hp = Math.round(e.max * 0.2)
  const subs = []
  for (let i = 0; i < 1800 && e.phase < 3; i++) {
    const was = e.phase
    w.step(blankFrame())
    if (e.phase !== was) {
      assert.equal(e.phase, was + 1)
      subs.push(w.banner.sub)
    }
  }
  assert.deepEqual(subs, ['TRIPLE CLAW', 'TIGER FIRE'])
})

test('a committed front turns the bat harder than a boss on its feet; the back and a gold return land', () => {
  for (const stage of [1, 5]) {
    const w = arena(stage),
      e = w.boss,
      p = w.player
    p.x = e.x - 30
    e.dir = -1
    e.st = 'move'
    e.mv = null
    w.banner = null // (BOSS is off the screen by the first swing)
    const neutral = duelDamage(w, e, { kind: 'bat' }, 100)
    e.st = 'mv'
    e.mv = { id: 'club', strike: {} }
    const front = duelDamage(w, e, { kind: 'bat' }, 100)
    e.dir = 1
    const back = duelDamage(w, e, { kind: 'bat' }, 100)
    assert.ok(front < neutral && neutral < back, [front, neutral, back].join(' '))
    assert.equal(duelDamage(w, e, { kind: 'proc', proc: true, goldBall: true }, 100), 100)
    // a guarded swing says so: one GUARD a fight
    assert.equal(w.fx.filter((f) => f.type === 'text' && f.text === 'GUARD').length, 1)
  }
})

test("the king's reads pay half of what another boss's do", () => {
  const cut = (stage) => {
    const w = arena(stage),
      e = w.boss
    e.st = 'stagger'
    e.opening = { cue: 'x', extra: false, spent: false }
    return (duelDamage(w, e, { kind: 'charge', crit: true }, 0) / e.max).toFixed(3)
  }
  assert.equal(+cut(5), +cut(3) / 2)
})

test('Wolha throws from a lit row, and a volley that lands ends her dance', () => {
  const w = arena(3),
    e = w.boss,
    p = w.player,
    m = e.mv
  assert.equal(m.id, 'moon')
  e.phase = 2
  p.hp = 9999
  // standing still: the gap opens on her row, then walks away from it
  const walls = new Set()
  for (let i = 0; i < 900 && e.mv === m; i++) {
    w.step(blankFrame())
    if (m.step % 2 === 0 && m.stand != null && m.t > 0.5) assert.ok(Math.abs(e.y - m.safe) > 12)
    if (m.wall) walls.add(m.wall)
  }
  assert.ok(w.stats.hurt > 0)
  assert.equal(m.clean, 1)
  assert.equal(walls.size, 2)
})

test('Dueoksini pitches from a mound a long throw away, toward the slugger', () => {
  for (const x of [0.15, 0.5, 0.85]) {
    const w = arena(1),
      e = w.boss,
      p = w.player
    p.inv = 99
    const [lo, hi] = [w.left, w.right]
    p.x = lo + (hi - lo) * x
    e.mv = { id: 'battery', step: 0, t: 0, hit: false, signature: true, hurt0: w.stats.hurt }
    e.st = 'mv'
    let ball
    for (let i = 0; i < 300 && !ball; i++) {
      w.step(blankFrame())
      ball = w.shots.find((s) => s.backfire && s.owner === 'e')
    }
    assert.ok(ball)
    assert.equal(Math.sign(ball.vx), Math.sign(p.x - e.x))
    assert.ok(Math.abs(e.x - p.x) < 160, String(Math.abs(e.x - p.x)))
  }
})
