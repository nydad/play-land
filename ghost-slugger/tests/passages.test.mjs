import test from 'node:test'
import assert from 'node:assert/strict'
import { ACTS } from '../src/data/passages.js'
import { SFX } from '../src/core/audio.js'
import { blankFrame } from '../src/core/input.js'
import { VW } from '../src/core/util.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld, makeStreet } from '../src/sim/street.js'
import { passageStep, batPassage, objective } from '../src/sim/procession.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { DT, LEFT } from '../src/sim/world.js'

// A night walks one landing per district (two at the station). Find,
// from seed 192, a night for every landing and use that night's street:
// one where the landing is not the last block before the quiet stretch,
// if there is such a night (the market's lanterns always are).
const find = {},
  near = {}
for (let seed = 192; seed < 392 && Object.keys(find).length < Object.keys(ACTS).length; seed++)
  for (let stage = 0; stage < 6; stage++) {
    const street = makeStreet(new Run({ arcade: true, seed, stage }))
    for (const r of street) {
      if (!r.pass) continue
      near[r.pass.kind] ??= [stage, r.pass.first, seed]
      if (!find[r.pass.kind] && !street[r.pass.last + 1].rest) find[r.pass.kind] = [stage, r.pass.first, seed]
    }
  }
for (const k in near) find[k] ??= near[k]

function lane(k, char = 'danbi') {
  const [stage, i, seed] = find[k]
  const w = new StreetWorld(new Run({ arcade: true, seed, stage, char }))
  w.cam.x = w.blocks[i].at
  w.left = w.cam.x + LEFT
  w.right = w.cam.x + VW - LEFT
  w.player.x = w.left + 80
  w.enterBlock(i)
  w.enemies = []
  w.queue = [{ type: 'talgwi', delay: 100 }]
  w.props = []
  w.items = []
  w.device = null
  w.player.inv = 0
  w.player.hitSet = new Set()
  w.trial.next = 0
  passageStep(w, DT)
  assert.ok(w.trial.act)
  return w
}
function target(w, x, y) {
  const e = spawnEnemy(w, 'talgwi', x, y)
  w.enemies.push(Object.assign(e, { st: 'move', cd: 5 }))
  return e
}
function bat(w, atk = {}) {
  const p = w.player,
    a = w.trial.act
  Object.assign(p, { x: a.x - 26, y: a.y, dir: 1, hitSet: new Set() })
  batPassage(w, p, p.x - 2, p.x + 44, { depth: 9, ...atk })
}
function tick(w, n) {
  for (let i = 0; i < n; i++) passageStep(w, DT)
}
function reload(w) {
  const [r, s] = JSON.parse(JSON.stringify([w.run, captureStreet(w)]))
  return restoreStreet(Run.fromJSON(r), s)
}

for (const k of Object.keys(ACTS)) {
  test(k + ' survives a reload during the first cue and has an optional exit', () => {
    const w = lane(k)
    tick(w, 26)
    assert.match(objective(w), /0\//)
    const c = reload(w)
    assert.deepEqual(c.trial, w.trial)
    for (let i = 0; i < 36; i++) {
      w.step(blankFrame())
      c.step(blankFrame())
      assert.equal(c.player.hp, w.player.hp)
      assert.equal(c.cam.y, w.cam.y)
      assert.deepEqual(c.trial, w.trial)
    }
    for (const [id] of w.sounds) assert.ok(SFX[id], id)
    w.queue = []
    w.wave = w.room.waves.length - 1
    w.director(DT)
    assert.equal(w.phase, 'go')
    assert.equal(w.belt.rise, w.room.pass.length)
  })
}
test('a downhill jar has one visible warning, one bounce off the bat and a real victim', () => {
  const w = lane('jar'),
    a = w.trial.act
  bat(w)
  assert.ok(!a.vx)
  tick(w, 88)
  const e = target(w, a.x + 69, a.y)
  bat(w)
  assert.ok(a.vx > 0)
  assert.equal(w.trial.tally, 1)
  bat(w)
  const c = reload(w)
  for (const j of [w, c]) {
    tick(j, 16)
    assert.ok(j.enemies[0].hp < e.max)
    assert.equal(j.trial.tally, 1)
    assert.ok(j.trial.act.hits.has(j.enemies[0]))
  }
})
test('a normal fresh keyboard attack really opens the bag, a passenger strikes a new opponent', () => {
  const w = lane('train'),
    a = w.trial.act,
    p = w.player
  Object.assign(p, { x: a.x - 25, y: a.y, dir: 1 })
  w.step({ ...blankFrame(), a: true, pa: true })
  for (let i = 0; i < 25 && !w.trial.tally; i++) w.step(blankFrame())
  assert.equal(w.trial.tally, 1)
  assert.equal(w.trial.helpers.length, 1)
  const e = target(w, p.x + 104, p.y)
  tick(w, 72)
  assert.ok(e.hp < e.max)
  assert.equal(w.trial.helpers.length, 0)
})
test('Songpa gong ignores an early attack, then a fresh beat or a thrown body summons the lion', () => {
  const w = lane('beat')
  bat(w)
  assert.equal(w.trial.tally, 0)
  tick(w, 53)
  bat(w)
  assert.equal(w.trial.tally, 1)
  assert.equal(w.hazards.at(-1).animal, 'lion')
  tick(w, 404)
  const a = w.trial.act
  const e = target(w, a.x, a.y)
  Object.assign(e, { st: 'air', fly: {}, vx: -111, z: 25 })
  tick(w, 1)
  assert.equal(w.trial.tally, 2)
  assert.equal(w.hazards.at(-1).dir, -1)
})
test('a ground jab misses the floating lotus, a rising hit opens it and the blast breaks the line', () => {
  const w = lane('moon')
  const e = target(w, w.trial.act.x + 62, w.trial.act.y)
  bat(w)
  assert.equal(w.trial.tally, 0)
  assert.equal(e.hp, e.max)
  bat(w, { rise: true })
  assert.equal(w.trial.tally, 1)
  assert.ok(e.hp < e.max)
})
test('jump or roll across the wave for credit, walk to the safe opening, or get hit once', () => {
  for (const mode of ['jump', 'dodge', 'gap', 'hit']) {
    const w = lane('wave'),
      p = w.player,
      a = w.trial.act
    p.x = mode === 'gap' ? a.gap : a.x
    if (mode === 'jump') p.z = 17
    if (mode === 'dodge') {
      p.st = 'dodge'
      p.inv = 0.18
    }
    const hp = p.hp
    tick(w, 141)
    assert.equal(w.trial.tally, mode === 'jump' || mode === 'dodge' ? 1 : 0)
    assert.equal(p.hp < hp, mode === 'hit')
  }
})
test('the freight car translates each live reference once, including marks, a vault and airborne loot', () => {
  const w = lane('lift'),
    p = w.player,
    e = target(w, p.x + 50, p.y)
  e.aim = { kind: 'lane', x: e.x, y: e.y, oy: e.y - 6, source: e }
  w.hazards.push(e.aim)
  p.arc = { x: p.x, y: p.y, lane: e.y }
  const item = { x: e.x, y: e.y - 8, z: 35, kind: 'manhole' }
  w.items.push(item)
  const points = [p, e, e.aim, p.arc, item, w.trial.act]
  const start = points.map((a) => a.y - w.cam.y)
  const y = w.cam.y
  for (let i = 0; i < 40; i++) w.updateCamera(DT)
  assert.ok(y - w.cam.y > 12)
  points.forEach((a, i) => assert.ok(Math.abs(a.y - w.cam.y - start[i]) < 0.001))
  assert.ok(Math.abs(e.aim.oy - e.y + 6) < 0.001)
  assert.equal(p.arc.lane, e.y)
  bat(w)
  assert.equal(w.trial.tally, 0)
  tick(w, 23)
  bat(w)
  assert.equal(w.trial.tally, 1)
  assert.ok(w.trial.act.vx)
})
test('duck out of the red column and lure two opponents under the same beam', () => {
  const w = lane('steel'),
    a = w.trial.act
  const foes = w.floor.map((y) => target(w, a.x, y))
  w.player.x = a.x - 45
  const hp = w.player.hp
  tick(w, 80)
  assert.equal(w.trial.tally, 2)
  assert.equal(w.player.hp, hp)
  for (const e of foes) assert.ok(e.hp < e.max)
  tick(w, 16)
  assert.equal(w.trial.tally, 2)
})
test('the cairn clocks grounded defence over multiple visits and the bird attacks', () => {
  const w = lane('cairn'),
    a = w.trial.act
  Object.assign(w.player, { x: a.x, y: a.y })
  tick(w, 60)
  w.player.z = 30
  tick(w, 60)
  assert.equal(w.trial.tally, 0)
  w.player.z = 0
  tick(w, 46)
  assert.equal(w.trial.tally, 1)
  assert.equal(w.trial.helpers[0].sprite, 15)
})
for (const k of ['pin', 'light', 'peak']) {
  test(k + ' opens the whole ascent once without deleting its queued enemies or a captain', () => {
    const w = lane(k)
    const v = w.trial
    assert.ok(w.belt.rise < w.room.pass.length)
    for (let i = 1; i <= ACTS[k].goal; i++) {
      if (!v.act) {
        v.next = v.t
        tick(w, 1)
      }
      if (k === 'peak') bat(w)
      else {
        const a = v.act
        Object.assign(w.player, { x: a.x, y: a.y })
        tick(w, 1)
      }
      assert.equal(v.tally, i)
      if (i === 1) {
        const r = w.room
        w.cam.y = r.y1
        w.player.x += r.end - w.cam.x
        w.left = r.end + LEFT
        w.right = r.end + VW - LEFT
        w.cam.x = r.end
        w.enterBlock(r.index + 1)
        assert.equal(w.trial, v)
      }
    }
    assert.equal(w.run.tally.processions, 1)
    assert.ok(v.won)
    assert.equal(w.belt.rise, w.room.pass.length)
    if (k === 'peak') assert.ok(w.hazards.some((h) => h.animal === 'tiger'))
    if (k === 'pin') assert.ok(w.player.baseRun > w.time)
    w.cam.y = w.room.y1
    w.cam.x = w.room.end
    w.wave = w.room.waves.length - 1
    const index = w.belt.index
    w.queue = [{ type: 'talgwi', delay: 42 }]
    w.director(DT)
    assert.equal(w.belt.index, index)
    w.queue = []
    for (let j = 0; j < 4; j++) target(w, w.left + 40 + j * 54, w.player.y)
    w.director(DT)
    // Nobody follows the batter into the quiet stretch before the door.
    const calm = w.blocks[index + 1].rest
    if (k !== 'pin') assert.equal(k === 'light', calm)
    assert.equal(w.belt.index, index + (k === 'pin' || calm ? 0 : 1))
    if (k !== 'pin' && !calm) assert.equal(w.enemies.length, 4)
  })
}

test('a brake press on the train roof slows the hostile crew and reverses hostile fire only once', () => {
  const w = lane('signal')
  const ball = { owner: 'e', reflect: true, x: w.player.x + 22, y: w.player.y, z: 25, vx: -147, dmg: 9 }
  const mine = { ...ball, owner: 'p' }
  w.shots.push(ball, mine)
  bat(w)
  assert.equal(ball.owner, 'p')
  assert.ok(ball.vx > 0)
  assert.equal(mine.vx, -147)
  assert.ok(w.slow > 1)
  bat(w)
  assert.equal(w.trial.tally, 1)
  const c = reload(w)
  tick(c, 33)
  assert.equal(c.trial.act.pulled, true)
  tick(c, 54)
  assert.equal(c.trial.act, null)
})

for (const char of ['danbi', 'taejin'])
  for (const key of ['jar', 'light']) {
    test(char + ' can keep batting on the open ' + key + ' road without stalling or auto-walking', () => {
      const w = lane(key, char)
      const index = w.room.index,
        dir = w.room.pass.dir
      w.queue = []
      w.wave = w.room.waves.length - 1
      w.director(DT)
      assert.equal(w.phase, 'go')
      const y = w.cam.y
      const tap = (i, step, x = 0) => w.step({ ...blankFrame(), x, y: step, pa: i % 9 === 0, a: i % 9 < 5 })
      for (let i = 0; i < 180; i++) tap(i, 0)
      assert.equal(w.cam.y, y)
      for (let i = 0; i < 80; i++) tap(i, dir)
      assert.ok((w.cam.y - y) * dir > 15)
      assert.equal(w.room.index, index)
      for (let i = 0; i < 760 && w.room.index === index; i++) tap(i, dir, 1)
      assert.equal(w.room.index, index + 1)
      // The director hands off before this tick's camera follow.
      const travelled = (w.cam.y - w.blocks[index].y1) * dir
      assert.ok(Math.abs(travelled) <= 132 * DT + 1e-6)
    })
  }
