// Isolate one live pitch on a flat landing. No input shortcuts or direct
// velocity edits during a swing. Keep the director busy with a late pack.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { ROSTER } from '../src/data/characters.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { feedBall, stepBall, hitBack, ballInput, goldWindow, favourite, FULL } from '../src/sim/ball.js'
import { stepJar, batJar } from '../src/sim/fortune.js'
import { pressure } from '../src/sim/contact.js'

function plate(id = 'fire', hero = 'danbi', n = 1) {
  const run = new Run({ seed: 1, char: hero, arcade: true })
  run.stitches = { first: id, levels: { [id]: n }, roads: [] }
  const w = new StreetWorld(run)
  w.frames = 10
  w.wave = 2
  w.phase = 'fight'
  w.queue = [{ type: 'talgwi', side: 'R', delay: 99 }]
  w.enemies = []
  w.props = []
  w.landmark = null
  w.player.st = 'idle'
  w.player.dir = 1
  w.player.x = 133
  return w
}
function spawn(w, x, y = w.player.y, type = 'talgwi') {
  const e = w.spawn({ type, side: 'R' })
  return Object.assign(e, { st: 'move', x, y, z: 0, inv: 0, hp: 500, max: 500, dir: -1, cd: 30 })
}
function resume(w) {
  const data = JSON.parse(JSON.stringify({ r: w.run, w: captureStreet(w) }))
  return restoreStreet(Run.fromJSON(data.r), data.w)
}
function serve(w) {
  feedBall(w, { kind: 'bat', fin: true, dir: 1 })
  assert.equal(w.belt.orb.phase, 'out')
}
function arrive(w) {
  for (let i = 0; i < 140; i++) {
    const a = w.belt.orb
    if (a?.phase === 'back' && a.t >= 0.51) return
    w.step(blankFrame())
  }
  assert.fail('did not return')
}
function swing(w, x = 0, y = 0) {
  w.step({ ...blankFrame(), pa: true, a: true, x, y })
  for (let i = 0; i < 26 && w.belt.orb?.phase === 'back'; i++) w.step(blankFrame())
}

for (const hero of ROSTER) {
  test(
    hero + ' can hit a live golden pitch on the ordinary attack button, including through hit stop',
    () => {
      let w = plate('fire', hero)
      serve(w)
      arrive(w)
      assert.ok(goldWindow(w.belt.orb))
      w.hitstop = 5
      w.step({ ...blankFrame(), pa: true, a: true, x: 1, y: -1 })
      w = resume(w)
      for (let j = 0; j < 30 && w.belt.orb?.phase !== 'gold'; j++) w.step(blankFrame())
      const a = w.belt.orb
      assert.equal(a?.phase, 'gold')
      assert.equal(a.precise, true)
      assert.ok(a.vy < 0)
      assert.equal(w.run.tally.golden, 1)
      assert.equal(w.run.tally.returns, 1)
      assert.equal(w.run.tally.serves, 1)
      assert.equal(w.player.sp, 15 * w.b.spiritGain)
    }
  )
}

test('a held button, a pre-existing swing and a tap in the wrong row all miss safely', () => {
  for (const kind of ['held', 'stale', 'wrong']) {
    const w = plate()
    serve(w)
    arrive(w)
    const p = w.player
    if (kind === 'stale') {
      p.swingFrame = w.frames
      ballInput(w, p, { pa: true, x: 1, y: 0 })
      hitBack(w, p)
    } else if (kind === 'wrong') {
      p.y -= 29
      swing(w)
    }
    for (let n = 0; n < 90; n++) w.step({ ...blankFrame(), a: kind === 'held' })
    assert.equal(w.belt.orb, null)
    assert.equal(w.run.tally.returns, undefined)
    assert.equal(p.hp, w.b.maxHp)
    assert.equal(p.sp, 0)
  }
})

test('the teaching pitch is straight. A later hook announces its other row before leaving the bat', () => {
  const w = plate()
  serve(w)
  assert.equal(w.belt.orb.land.y, w.player.y)
  for (let i = 0; i < 130 && w.belt.orb; i++) stepBall(w, 1 / 60)
  w.time += 2
  w.frames += 121
  w.belt.pulse = FULL
  serve(w)
  const y = w.belt.orb.land.y
  assert.ok(Math.abs(w.player.y - y) > 30)
  w.player.y = y
  arrive(w)
  swing(w)
  assert.equal(w.run.tally.curves, 1)
})

test('one fill per real swing even if a second frame connects. No charge for misses, blocked or secondary hits', () => {
  const pairs = [
    ['fire', { kind: 'charge' }],
    ['iron', { kind: 'throw' }],
    ['thunder', { kind: 'bat', counter: true }],
    ['wind', { kind: 'bat', atk: { weave: 'pivot' } }],
    ['soul', { kind: 'air' }],
  ]
  for (const [id, info] of pairs) {
    const w = plate(id)
    w.belt.pulse = 0
    assert.equal(pairs.filter(([key]) => favourite(key, info)).length, 1)
    feedBall(w, { kind: 'bat' })
    feedBall(w, { ...info, blocked: true })
    feedBall(w, { ...info, proc: true })
    assert.equal(w.belt.pulse, 0)
    feedBall(w, { ...info, swingFrame: 8 })
    assert.equal(w.belt.pulse, 3)
    w.frames++
    feedBall(w, { ...info, swingFrame: 8 })
    assert.equal(w.belt.pulse, 3)
    w.frames++
    feedBall(w, { ...info, swingFrame: 12 })
    assert.equal(w.belt.orb.phase, 'out')
    assert.equal(w.run.tally.favourite, 2)
  }
})
test('held back until the opening two waves have taught the line. A street restored from v6 never issues a pitch', () => {
  for (const [edition, wave] of [
    [6, 3],
    [7, 0],
    [7, 1],
  ]) {
    const w = plate()
    w.belt.edition = edition
    w.wave = wave
    feedBall(w, { kind: 'bat', fin: true })
    assert.ok(!w.belt.orb)
  }
})

test('only a perfect swing with a matching charm bounces. No recursive spells, charges or wall loops', () => {
  for (const match of [true, false]) {
    const w = plate('iron')
    if (match) w.b.schools.add('iron')
    serve(w)
    arrive(w)
    swing(w)
    const prop = { kind: 'drum', x: 255, y: w.player.y, z: 0 }
    w.props.push(prop)
    const e = spawn(w, 227, w.player.y, 'guard')
    for (let f = 0; f < 130 && w.belt.orb; f++) stepBall(w, 1 / 60)
    assert.equal(w.run.tally.serves, 1)
    assert.equal(w.run.tally.wallReturns || 0, match ? 1 : 0)
    assert.equal(w.run.tally.wallBallHits || 0, match ? 1 : 0)
    assert.equal(w.run.tally.returnHits, match ? 2 : 1)
    assert.equal(w.run.tally.ballProps, 1)
    assert.equal(e.guardBroken, true)
    assert.equal(e.st, 'air')
    assert.ok(prop.fly)
    assert.equal(w.belt.orb, null)
  }
  assert.ok(pressure({ returned: true }) > pressure({ kind: 'bat' }))
})
test('the ember follows its holder across a reload and burns a new row on a successful return', () => {
  let w = plate('fire')
  const e = spawn(w, 187)
  serve(w)
  for (let i = 0; i < 42 && !w.belt.orb?.ember; i++) stepBall(w, 1 / 60)
  assert.equal(w.belt.orb.ember, e)
  e.y -= 30
  w = resume(w)
  assert.equal(w.belt.orb.ember, w.enemies[0])
  const next = spawn(w, e.x + 26, e.y)
  for (let i = 0; i < 90 && !(goldWindow(w.belt.orb) && w.belt.orb.t > 0.51); i++) stepBall(w, 1 / 60)
  swing(w)
  assert.ok(next.hp < 500)
  assert.ok(next.burn > 0)
  assert.ok(w.run.tally.ball_fire)
})
test('a thunder link prefers a separate row. A master return leaves a boss pitch in play', () => {
  const w = plate('thunder', 'danbi', 3)
  serve(w)
  arrive(w)
  swing(w)
  spawn(w, 190)
  const side = spawn(w, 214, w.player.y - 30)
  const plain = { owner: 'e', reflect: true, x: 175, y: w.player.y },
    pitch = { ...plain, pitch: true }
  w.shots = [plain, pitch]
  for (let f = 0; f < 8; f++) stepBall(w, 1 / 60)
  assert.ok(side.hp < 500)
  assert.equal(plain.gone, true)
  assert.ok(!pitch.gone)
})
test('wind can line up loose enemies, but cannot drag a committed attack. Master winds and iron work together', () => {
  const w = plate('wind', 'danbi', 3)
  w.run.stitches.levels.iron = 1
  serve(w)
  arrive(w)
  swing(w)
  const p = w.player
  const m = spawn(w, 227, p.y + 26),
    guard = spawn(w, 221, p.y - 26)
  guard.st = 'tell'
  for (let n = 0; n < 23; n++) stepBall(w, 1 / 60)
  assert.equal(guard.y, p.y - 26)
  assert.ok(m.y < p.y + 26)
  assert.equal(m.st, 'air')
  assert.ok(m.vz > 300 && m.vx > 300)
})
test('a fully awakened ghost crosses back from the opposite edge, then strikes the other row', () => {
  const w = plate('soul', 'danbi', 3)
  serve(w)
  arrive(w)
  swing(w)
  const front = spawn(w, 205),
    back = spawn(w, 266, w.player.y - 30)
  for (let i = 0; i < 126 && w.belt.orb; i++) stepBall(w, 1 / 60)
  assert.ok(front.hp < back.hp)
  assert.ok(back.hp < 500)
  assert.ok(w.run.tally.ball_soul >= 2)
  assert.equal(w.belt.orb, null)
})
test('walking into a jar gives one snack. Swinging it into three different targets cashes one feast', () => {
  const w = plate()
  const p = w.player
  p.hp = 31
  const jar = { kind: 'jar', age: 1, x: p.x, y: p.y, z: 0 }
  stepJar(w, jar, 1 / 60)
  stepJar(w, jar, 1 / 60)
  w.updatePickups(1 / 60)
  assert.equal(w.run.tally.jarSnacks, 1)
  assert.equal(p.hp, 46)
  const hit = { kind: 'jar', age: 1, x: 157, y: p.y, z: 0 }
  w.props = [hit]
  for (const x of [191, 255, 324]) spawn(w, x)
  batJar(w, hit, 1, { fin: true })
  for (let i = 0; i < 8; i++) stepJar(w, hit, 1 / 60)
  const after = resume(w)
  const k = after.props[0]
  assert.ok(k.fly.hits.has(after.enemies[0]))
  for (let i = 0; i < 180; i++) stepJar(after, k, 1 / 60)
  assert.equal(after.run.tally.jarHits, 3)
  assert.equal(after.run.tally.feasts, 1)
  assert.equal(after.pickups.filter((k) => k.kind === 'chicken').length, 1)
  assert.equal(after.pickups.filter((k) => k.kind === 'toad').length, 1)
})
test('a jar bouncing off the wall cannot count a single target twice', () => {
  const w = plate(),
    jar = { kind: 'jar', age: 1, x: 210, y: w.player.y, z: 0 }
  spawn(w, 260)
  batJar(w, jar, 1, { kind: 'charge' })
  for (let i = 0; i < 180; i++) stepJar(w, jar, 1 / 60)
  assert.ok(jar.gone && jar.fly.reflected)
  assert.equal(w.run.tally.jarHits, 1)
  assert.equal(w.run.tally.feasts, undefined)
  assert.equal(w.run.tally.jarSnacks, undefined)
  // One strike still spills the snack. Batting never pays less than walking in.
  assert.deepEqual(
    w.pickups.map((k) => k.kind),
    ['rice']
  )
})
test('a jar pays by the number of ghosts it strikes: nothing, a snack, a snack and a toad, the feast', () => {
  for (const n of [0, 1, 2, 3]) {
    const w = plate(),
      jar = { kind: 'jar', age: 1, x: 157, y: w.player.y, z: 0 }
    w.props = [jar]
    for (const x of [191, 255, 324].slice(0, n)) spawn(w, x)
    batJar(w, jar, 1, { fin: true })
    for (let i = 0; i < 200 && !jar.gone; i++) stepJar(w, jar, 1 / 60)
    assert.ok(jar.gone)
    assert.equal(w.run.tally.jarHits || 0, n)
    const drops = w.pickups.map((k) => k.kind).sort()
    assert.deepEqual(drops, [[], ['rice'], ['rice', 'toad'], ['chicken', 'toad']][n])
    assert.equal(w.run.tally.feasts || 0, +(n === 3))
  }
})

for (const hero of ROSTER) {
  test(hero + ' can press on the last gold frame with a loose item and a held weapon', () => {
    for (const held of [false, true]) {
      const w = plate('fire', hero)
      serve(w)
      arrive(w)
      while (w.belt.orb?.phase === 'back' && w.belt.orb.t < 0.86) w.step(blankFrame())
      const p = w.player
      if (held) p.held = { kind: 'coal', uses: 1 }
      else w.items = [{ kind: 'coal', uses: 1, x: p.x, y: p.y, z: 0, t: 0.48, vx: 0, vy: 0, vz: 0 }]
      swing(w, 1, 1)
      assert.equal(w.belt.orb?.phase, 'gold')
      assert.equal(w.belt.orb.precise, false)
      if (held) assert.equal(p.held?.uses, 1)
      else {
        assert.ok(!p.held)
        assert.equal(w.items.length, 1)
      }
    }
  })
  test(hero + ' can jump into an incoming pitch and swing on the ascent', () => {
    const w = plate('fire', hero)
    serve(w)
    for (let n = 0; n < 90; n++) {
      const a = w.belt.orb
      if (a?.phase === 'back' && a.t >= 0.38) break
      w.step(blankFrame())
    }
    w.step({ ...blankFrame(), pb: true, b: true })
    for (let i = 0; i < 5; i++) w.step(blankFrame())
    assert.ok(w.player.z > 0)
    swing(w, 1)
    assert.equal(w.belt.orb?.phase, 'gold')
    assert.equal(w.run.tally.returns, 1)
  })
}
