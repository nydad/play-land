import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { trackMisses, footworkCue } from '../src/view/footwork.js'
import { swingOnly } from './lib/swing-only.mjs'
import { SFX } from '../src/core/audio.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { spawnEnemy } from '../src/sim/enemy.js'
import { batBrass, bound } from '../src/sim/folk.js'
import { captureStreet, restoreStreet } from '../src/sim/checkpoint.js'
import { reflect } from '../src/sim/procs.js'

function court(seed = 43, char = 'danbi') {
  const w = new StreetWorld(new Run({ arcade: true, seed, char }))
  Object.assign(w, {
    phase: 'fight',
    phaseT: 1,
    items: [],
    props: [],
    queue: [{ type: 'talgwi', delay: 60 }],
  })
  w.belt.gate = 0
  Object.assign(w.player, { x: 77, inv: 0 })
  return w
}
function add(w, type, x, fields = {}) {
  const e = spawnEnemy(w, type, x, w.player.y)
  Object.assign(e, { st: 'move', cd: 0, dir: -1 }, fields)
  w.enemies.push(e)
  return e
}
function until(w, predicate, n = 300) {
  for (let i = 0; i < n && !predicate(); i++) w.step(blankFrame())
  assert.ok(
    predicate(),
    String(predicate) + ' ' + w.enemies.map((e) => e.type + ' ' + e.st + ' ' + e.kind + ' ' + e.x.toFixed(0))
  )
  for (const [name] of w.sounds) assert.ok(SFX[name], name)
}
function saved(w) {
  const copy = JSON.parse(JSON.stringify([w.run, captureStreet(w)]))
  return restoreStreet(Run.fromJSON(copy[0]), copy[1])
}
const jab = { kind: 'bat', dir: 1, dmg: 10 }
test('the straw substitute takes only one light hit and its binding survives a save', () => {
  const w = court()
  const a = add(w, 'talgwi', 115, { cd: 15 })
  const e = add(w, 'jeung', 159, { cd: 15 })
  until(w, () => bound(e))
  assert.equal(e.friend, a)
  const q = saved(w),
    [target, doll] = q.enemies
  assert.equal(doll.friend, target)
  q.hit(target, jab)
  assert.equal(target.hp, target.max)
  assert.ok(doll.hp < doll.max)
  assert.ok(q.pickups.some((k) => k.kind === 'coins'))
  q.hit(target, jab)
  assert.ok(target.hp < target.max)
  assert.equal(q.run.tally.strawWards, 1)
  w.hit(a, { ...jab, launch: [100, 222] })
  assert.equal(a.st, 'air')
  assert.equal(e.hp, e.max)
})
test('onggi signals a lane, a plain jab bounces, a sweep shatters the rolling pot', () => {
  const w = court(),
    e = add(w, 'onggi', 197)
  until(w, () => e.st === 'tell')
  assert.equal(e.aim.kind, 'lane')
  until(w, () => e.st === 'act')
  w.hit(e, jab)
  assert.ok(e.max - e.hp < 6)
  assert.equal(e.st, 'act')
  w.hit(e, { ...jab, atk: { sweep: true }, launch: [218, 136] })
  assert.ok(e.cracked)
  assert.equal(e.st, 'air')
  assert.equal(w.run.tally.pots, 1)
  assert.equal(w.tokens.melee, 0)
})
test('a rolling pot hits a stationary player but cannot follow a clear lateral dodge', () => {
  for (const side of [0, 1]) {
    const w = court(),
      e = add(w, 'onggi', 204),
      p = w.player
    until(w, () => e.st === 'tell')
    const hp = p.hp
    for (let i = 0; i < 90; i++) w.step({ ...blankFrame(), y: side })
    assert.equal(p.hp === hp, !!side)
  }
})
test('a wind-up interrupted before the gong cancels the sound wave', () => {
  const w = court(),
    e = add(w, 'sangmo', 165)
  until(w, () => e.st === 'tell')
  w.hit(e, jab)
  for (let i = 0; i < 46; i++) w.step(blankFrame())
  assert.ok(!w.hazards.some((o) => o.kind === 'brass' || (o.source === e && o === e.aim && o.t > 0.5)))
})
test('the gong ring has a safe centre and can be returned only on its moving edge', () => {
  const w = court(),
    e = add(w, 'sangmo', 157),
    p = w.player
  until(w, () => w.hazards.some((o) => o.kind === 'brass'))
  const h = w.hazards.find((o) => o.kind === 'brass')
  batBrass(w, p, p.x, p.x + 40)
  assert.ok(!h.gone)
  until(w, () => h.r > 51)
  const q = saved(w)
  batBrass(w, p, p.x, p.x + 40)
  assert.equal(w.run.tally.gongReturns, 1)
  assert.ok(h.gone && e.hp < e.max && p.sp > 0)
  until(q, () => q.player.hp < p.hp)
  assert.ok(q.player.hp < p.hp)
})
test('a lion mask makes two separate landings, the second locks again', () => {
  const w = court(),
    e = add(w, 'saja', 198)
  until(w, () => e.st === 'tell')
  const h = e.aim
  w.player.y += 28
  until(w, () => e.st === 'tell' && e.sub === 1)
  assert.notEqual(e.aim, h)
  assert.equal(e.aim.y, w.player.y)
  assert.equal(w.stats.hurt, 0)
  until(w, () => e.st === 'rec')
  assert.ok(w.stats.hurt > 0)
  assert.equal(e.z, 0)
})
test('launch the diving lion to release a friendly guardian, once', () => {
  const w = court(),
    e = add(w, 'saja', 188)
  until(w, () => e.st === 'act' && e.z > 15)
  w.hit(e, { ...jab, atk: { rise: true }, launch: [40, 344] })
  assert.ok(e.dead)
  assert.equal(w.run.tally.lions, 1)
  const o = add(w, 'talgwi', 210, { cd: 15 })
  until(w, () => o.hp < o.max)
  assert.equal(w.run.tally.lions, 1)
  assert.equal(w.stats.hurt, 0)
})
test('the fox bead comes back toward her moving hand and can be batted on the return', () => {
  const w = court(),
    e = add(w, 'yeou', 245)
  until(w, () => w.shots.length)
  const s = w.shots[0]
  assert.equal(s.kind, 'bead')
  w.player.y -= 28
  until(w, () => s.returning)
  assert.ok(s.vx > 0)
  assert.equal(w.stats.hurt, 0)
  const stock = w.player.sp
  reflect(w, s, w.player, true)
  until(w, () => s.hits.has(e))
  assert.ok(w.player.sp > stock + 13)
  assert.equal(w.run.tally.foxBeads, 1)
  const v = court()
  add(v, 'shadefox', 245)
  until(v, () => v.shots.length)
  assert.equal(v.shots[0].kind, 'kunai')
})

test('a gong has one continuous call through the wind-up and incoming edge only', () => {
  const w = court()
  const e = add(w, 'sangmo', 157)
  until(w, () => e.st === 'tell')
  const before = saved(w)
  for (let i = 0; i < 110 && !w.stats.hurt; i++) {
    // the same call on every frame, whatever the device: two verbs, two keys, so no key
    const key = i % 2 ? 'ATK' : '(X)'
    assert.equal(footworkCue(w, null, key)?.text, '파동  ·  JUMP / RETURN', 'frame ' + i)
    w.step(blankFrame())
  }
  assert.ok(w.stats.hurt > 0)
  assert.equal(footworkCue(w, null, 'Z'), undefined)
  before.run.tally.gongReturns = 1
  assert.equal(footworkCue(before, null, 'Z'), undefined)
  before.run.tally.gongReturns = 0
  before.belt.edition = 6
  assert.equal(footworkCue(before, null, 'Z'), undefined)
})
for (const side of [-1, 1]) {
  test(
    'three real misses let Gangsoe find the gong player on the ' + (side > 0 ? 'lower' : 'upper') + ' line',
    () => {
      const w = court(43, 'gangsoe')
      const p = w.player
      const e = add(w, 'sangmo', 117, { y: p.y + 19 * side })
      let held = false,
        last,
        hint = -1
      for (let j = 0; j < 400 && !e.dead; j++) {
        const f = swingOnly(w)
        // React after 300 ms. Move first, then return to the same beat.
        if (hint >= 0 && j >= hint + 18 && (Math.abs(e.y - p.y) > 12 || (!held && !f.pa))) f.a = f.pa = false
        f.ra = held && !f.a
        held = f.a
        w.step(f)
        last = trackMisses(w, last)
        assert.equal(trackMisses(w, last), last)
        const text = footworkCue(w, last, 'Z')?.text
        if (!text?.startsWith('MOVE')) continue
        assert.ok(last.count >= 3 && text.includes(side > 0 ? '↓' : '↑'))
        assert.equal(e.hp, e.max)
        if (hint < 0) {
          hint = j
          const snapshot = JSON.stringify(captureStreet(w))
          assert.equal(footworkCue(w, trackMisses(w, last), 'ATK')?.text, text)
          assert.equal(JSON.stringify(captureStreet(w)), snapshot)
          const extra = saved(w)
          const crowd = { ...last, foe: extra.enemies[0] }
          add(extra, 'talgwi', 95)
          assert.ok(!trackMisses(extra, crowd))
        }
      }
      assert.ok(hint > 0 && e.dead && p.hp > 0)
      assert.equal(footworkCue(w, last, 'Z'), undefined)
    }
  )
}
