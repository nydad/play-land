// A fresh profile meets the night over its first runs; a veteran, DAILY, GATE and every sim
// that builds a Run itself get all of it. Tips come one at a time, a minute apart, in a lull.
import test from 'node:test'
import assert from 'node:assert/strict'
import { blankFrame } from '../src/core/input.js'
import { Run } from '../src/sim/run.js'
import { StreetWorld } from '../src/sim/street.js'
import { Bot } from '../src/sim/bot.js'
import { beforeFork } from '../src/sim/fork.js'
import { inviteThief } from '../src/sim/yagwang.js'
import { feedBall, hitBack, stepBall, ready, FULL, STAGED } from '../src/sim/ball.js'
import { defaults } from '../src/save.js'
import { playStreet } from './lib/street.mjs'
import {
  NIGHT_GATES,
  nightFor,
  forkOpen,
  ballOpen,
  thiefOpen,
  stagedServe,
  setupNight,
  pendingLessons,
  bankLessons,
  teachTip,
  learn,
  lesson,
  stripBusy,
  LESSONS,
  TEACH,
  setPieceLine,
} from '../src/sim/teach.js'
import { setupPlay } from '../src/sim/breakthrough.js'
import { startEvent } from '../src/sim/street-events.js'
import { stripCues, stripLine, heldLine } from '../src/view/hudplan.js'

const save = (o = {}) => ({ ...defaults(), ...o })
const K = { a: 'Z', b: 'X', c: 'C' }

test('the night table: night 1 holds the fork and ball back a district and the thief off', () => {
  const n1 = nightFor(save())
  assert.deepEqual(n1, { n: 1, ...NIGHT_GATES[0] })
  assert.equal(n1.fork, 1)
  assert.equal(n1.ball, 1)
  assert.equal(n1.thief, false)
  assert.equal(n1.staged, 2)
  assert.equal(n1.lessons, 1)
  // night 2: forks from district 1, the thief still off; the staged serve only for a profile
  // that never hit one back
  const n2 = nightFor(save({ runs: 1 }))
  assert.equal(n2.n, 2)
  assert.equal(n2.fork ?? 0, 0)
  assert.equal(n2.ball ?? 0, 0)
  assert.equal(n2.thief, false)
  assert.equal(n2.staged, 2)
  assert.equal(nightFor(save({ runs: 1, book: { return: 4 } })).staged, 0)
  // night 3 on, old saves with 3+ runs, DAILY and GATE: the full game
  for (const s of [save({ runs: 2 }), save({ runs: 3 }), save({ runs: 40 })]) assert.equal(nightFor(s), null)
  assert.equal(nightFor(save(), { daily: true }), null)
  assert.equal(nightFor(save(), { gate: 2 }), null)
})

test('a run without a night is the whole game: sims, tests and suspended 7.0 runs', () => {
  const run = new Run({ seed: 3, arcade: true })
  assert.equal(run.night, undefined)
  for (let stage = 0; stage < 6; stage++) {
    assert.ok(forkOpen(run, stage))
    assert.ok(ballOpen(run, stage))
  }
  assert.ok(thiefOpen(run))
  assert.ok(!stagedServe(run))
  // the night rides a suspend, and an older suspend without one stays whole
  const first = new Run({ seed: 3, arcade: true, night: nightFor(save()) })
  const back = Run.fromJSON(JSON.parse(JSON.stringify(first)))
  assert.deepEqual(back.night, first.night)
  assert.ok(!forkOpen(back, 0) && forkOpen(back, 1))
  assert.ok(!ballOpen(back, 0) && ballOpen(back, 1))
  assert.ok(!thiefOpen(back))
  assert.ok(stagedServe(back))
  back.tally.returns = 1
  assert.ok(!stagedServe(back))
  // two staged serves a night at most, returned or not
  back.tally.returns = 0
  back.tally.staged = 2
  assert.ok(!stagedServe(back))
})

test('setupNight: lessons wait for district 2 on night 1, a daily run teaches nothing', () => {
  const s = save()
  const run = setupNight(new Run({ seed: 1, arcade: true }), s)
  assert.equal(run.night.n, 1)
  assert.equal(run.lessonFrom, 1)
  assert.deepEqual(
    run.lessons,
    LESSONS.map((l) => l.id)
  )
  const sori = setupNight(new Run({ seed: 1, arcade: true, char: 'sori' }), s)
  assert.equal(sori.lessons[0], 'sig.sori')
  const daily = setupNight(new Run({ seed: 1, arcade: true, daily: true }), s, { daily: true })
  assert.equal(daily.night, undefined)
  assert.deepEqual(daily.lessons, [])
  const vet = setupNight(new Run({ seed: 1, arcade: true }), save({ runs: 5 }))
  assert.equal(vet.night, undefined)
  assert.equal(vet.lessonFrom, 0)
})

test('old profiles keep what they saw; a lesson read or really used is banked for good', () => {
  // a 7.0 profile that went through its first run saw every group at once
  assert.deepEqual(
    pendingLessons(save({ seenBatTips: true, seenRallies: true, seenWeaves: true }), 'danbi'),
    []
  )
  assert.deepEqual(pendingLessons(save({ signatures: { sori: true }, seenBatTips: true }), 'sori')[0], 'bank')
  const s = save()
  const run = setupNight(new Run({ seed: 1, arcade: true }), s)
  lesson(run).shown = { sweep: 10, charge: 1 }
  // three LAUNCHes in a run is the move learned; one stray AIR CHASE is not
  run.tally.launches = 3
  run.tally.spikes = 1
  assert.ok(bankLessons(s, run))
  // the CHARGE line is read once per profile too
  assert.deepEqual(s.taught, { launch: 1, sweep: 1, charge: 1 })
  assert.ok(!bankLessons(s, run))
  const next = setupNight(new Run({ seed: 2, arcade: true }), s)
  assert.ok(!next.lessons.includes('launch') && !next.lessons.includes('sweep'))
  assert.equal(next.lessons[0], 'chase')
})

test('an old save loads with an empty lesson book', async () => {
  const { load } = await import('../src/save.js')
  const old = { runs: 7, seenBatTips: true, totals: { homers: 3 }, book: { return: 9 } }
  globalThis.localStorage = { getItem: () => JSON.stringify(old), setItem() {}, removeItem() {} }
  try {
    const s = load()
    assert.deepEqual(s.taught, {})
    assert.equal(s.runs, 7)
    assert.equal(nightFor(s), null)
  } finally {
    delete globalThis.localStorage
  }
})

// a flat street on a quiet wave, as tests/ball.test.mjs builds it
function street(night, stage = 0) {
  const run = new Run({ seed: 1, arcade: true, stage, night })
  run.stitches = { first: 'fire', levels: { fire: 1 }, roads: [] }
  const w = new StreetWorld(run)
  Object.assign(w, { frames: 10, wave: 2, phase: 'fight', enemies: [], props: [], landmark: null })
  w.queue = [{ type: 'talgwi', side: 'R', delay: 99 }]
  Object.assign(w.player, { st: 'idle', dir: 1, x: 133 })
  return w
}
function foe(w, x) {
  const e = w.spawn({ type: 'talgwi', side: 'R' })
  return Object.assign(e, { st: 'move', x, y: w.player.y, z: 0, inv: 0, hp: 500, max: 500, dir: -1, cd: 30 })
}

test('night 1: no fork, no thief and no ball in district 1; the fork comes in district 2', () => {
  const n1 = nightFor(save())
  for (const stage of [0, 1]) {
    const run = new Run({ seed: 4, arcade: true, stage, night: n1 })
    const w = new StreetWorld(run)
    // the block before the alley, found on the full game (however the route marks its alley)
    delete run.night
    const at = w.blocks.findIndex((_, i) => (w.enterBlock(i), beforeFork(w)))
    assert.ok(at >= 0, 'the full night has an alley fork in this district')
    run.night = n1
    w.enterBlock(at)
    assert.equal(beforeFork(w), stage >= 1)
    // the ball
    w.wave = 2
    assert.equal(!!ready(w), stage >= 1)
    // the thief: even a road taken up is left alone on nights 1 and 2. The site is the first
    // block the full night haunts, however the route picks its stalls.
    run.stitches.roads[stage] = { up: true, id: 'fire' }
    const haunt = (index) => {
      w.room = { ...w.room, index, leader: null }
      inviteThief(w)
      return !!w.belt.footfall
    }
    delete run.night
    const site = w.blocks.findIndex((_, i) => haunt(i))
    assert.ok(site >= 0, 'the full night haunts a stall on the upper road')
    run.night = n1
    assert.equal(haunt(site), false)
  }
  // the whole first district on a bot: never a pitch, never a sign
  let pitched = 0,
    signs = 0
  playStreet({
    seed: 5,
    skill: 'average',
    night: n1,
    stopAt: 0,
    inspectFrame: (w) => {
      if (w.belt.orb) pitched++
      if (w.belt.fork) signs++
    },
  })
  assert.equal(pitched, 0)
  assert.equal(signs, 0)
})

test('the staged serve waits for a quiet street with a body to hit, slows it, and pays off', () => {
  const w = street(nightFor(save()), 1)
  const near = foe(w, w.player.x + 90)
  feedBall(w, { kind: 'bat', fin: true, dir: 1 })
  assert.ok(!w.belt.orb, 'the hit fills the gauge but does not serve')
  assert.equal(w.belt.pulse, FULL, 'the gauge stays full')
  stepBall(w, 1 / 60)
  assert.ok(!w.belt.orb, 'a body in reach holds the serve')
  // an empty street holds it too: nobody to take the return
  near.dead = true
  stepBall(w, 1 / 60)
  assert.ok(!w.belt.orb, 'no body on screen, no serve')
  // a body on screen, out of reach and off her lane: the ball leaves toward it, on its own
  const mark = foe(w, w.player.x + 200)
  mark.y = w.player.y + 20
  w.player.dir = -1
  stepBall(w, 1 / 60)
  const a = w.belt.orb
  assert.ok(a?.staged)
  assert.equal(a.dir, 1, 'served toward the body that will take the return')
  assert.equal(w.run.tally.staged, 1)
  for (let i = 0; i < 200 && a.phase === 'out'; i++) stepBall(w, 1 / 60)
  assert.equal(a.phase, 'back')
  assert.ok(w.slow > 0, 'the street runs slow while the staged ball is out')
  const t0 = a.t
  stepBall(w, 1 / 60)
  assert.ok(Math.abs(a.t - t0 - STAGED.pace / 60) < 1e-9, 'its return plays at the staged pace')
  // walk onto the mark and swing on the ring, facing away and with no stick held
  for (let i = 0; i < 200 && a.t < 0.51; i++) w.step(blankFrame())
  Object.assign(w.player, { x: a.land.x, y: a.land.y, dir: -1 })
  mark.x = w.player.x + 200
  w.step({ ...blankFrame(), pa: true, a: true })
  for (let i = 0; i < 30 && a.phase === 'back'; i++) w.step(blankFrame())
  assert.equal(a.phase, 'gold')
  assert.ok(a.precise && a.bank, 'a JUST staged return comes off the far wall')
  assert.equal(a.dir, 1, 'with no stick held it flies at the body on screen')
  assert.ok(a.vy > 0, 'and drifts onto its lane')
  for (let i = 0; i < 90 && !a.hits.has(mark) && w.belt.orb === a; i++) w.step(blankFrame())
  assert.ok(mark.hp < 500, 'the gold ball lands on the body it was served for')
  assert.equal(w.run.tally.returns, 1)
  assert.ok(!stagedServe(w.run), 'one return is enough: back to normal serving')
  // the next serve leaves at once, crowd or not
  for (let i = 0; i < 400 && w.belt.orb; i++) stepBall(w, 1 / 60)
  w.belt.lastPitchAt = 0
  foe(w, w.player.x + 40)
  w.belt.pulse = FULL
  feedBall(w, { kind: 'bat', fin: true, dir: 1, swingFrame: 90 })
  assert.ok(w.belt.orb && !w.belt.orb.staged)
})

test('halfway through its wait a staged serve lets a body come closer', () => {
  const w = street(nightFor(save()), 1)
  w.player.x = 250
  foe(w, w.player.x + (STAGED.near + STAGED.clear) / 2)
  const e = foe(w, w.player.x - STAGED.clear - 40)
  feedBall(w, { kind: 'bat', fin: true, dir: 1 })
  for (let i = 0; i < 60 * (STAGED.wait / 2 - 0.5); i++) stepBall(w, 1 / 60)
  assert.ok(!w.belt.orb, 'a body inside `clear` holds it while it can still wait')
  for (let i = 0; i < 60; i++) stepBall(w, 1 / 60)
  assert.ok(w.belt.orb?.staged, 'then it goes')
  assert.equal(w.belt.orb.dir, Math.sign(e.x - w.player.x), 'at the body out of reach, not the close one')
})

test('a staged serve waits STAGED.wait s at most, and a night stages two at most', () => {
  const w = street(nightFor(save()), 1)
  foe(w, w.player.x + 60)
  feedBall(w, { kind: 'bat', fin: true, dir: 1 })
  for (let i = 0; i < 60 * (STAGED.wait - 1); i++) stepBall(w, 1 / 60)
  w.frames++
  feedBall(w, { kind: 'bat', fin: true, dir: 1, swingFrame: 20 })
  assert.ok(!w.belt.orb, 'still waiting for its moment')
  for (let i = 0; i < 60 * 2; i++) stepBall(w, 1 / 60)
  w.frames++
  feedBall(w, { kind: 'bat', fin: true, dir: 1, swingFrame: 21 })
  assert.ok(w.belt.orb && !w.belt.orb.staged, 'after the wait the next hit serves as usual')
  assert.equal(w.run.tally.staged || 0, 0)
  // two staged serves go unreturned: the third leaves as usual
  w.run.tally.staged = 2
  w.belt.orb = null
  w.belt.lastPitchAt = 0
  w.belt.pulse = FULL
  w.frames++
  feedBall(w, { kind: 'bat', fin: true, dir: 1, swingFrame: 22 })
  assert.ok(w.belt.orb && !w.belt.orb.staged)
})

test('a veteran or a sim never stages a serve', () => {
  const w = street(null, 0)
  foe(w, w.player.x + 40)
  feedBall(w, { kind: 'bat', fin: true, dir: 1 })
  assert.ok(w.belt.orb && !w.belt.orb.staged)
  assert.equal(w.slow, 0)
})

// a frame of the fight: the clock runs and the plate is drawn (Fight.draw asks for the tip)
function tick(w, frames = 1) {
  let tip = null
  for (let i = 0; i < frames; i++) {
    learn(w)
    tip = teachTip(w, K)
  }
  return tip
}
function tipStreet() {
  const run = setupNight(new Run({ seed: 1, arcade: true, stage: 1 }), save())
  run.rookie = false
  const w = new StreetWorld(run)
  Object.assign(w, { frames: 10, wave: 2, phase: 'fight', enemies: [], props: [], landmark: null })
  w.belt.index = 2
  w.belt.receipt = null
  // the street's own set-piece line (its first block's, which also starts the gap) is not what
  // these tests look at
  run.told = {}
  delete run.lesson
  return w
}
test('tips: one line at a time, a minute apart, only in a lull, one combo branch per district', () => {
  const w = tipStreet(),
    run = w.run
  // a body in reach: nothing
  const e = foe(w, w.player.x + 60)
  assert.equal(tick(w), null)
  e.x = w.player.x + TEACH.lull + 30
  const first = tick(w)
  assert.match(first.text, /^LAUNCH/)
  // it stays up, alone, for its time; then nothing new inside the gap
  assert.equal(tick(w, 60 * 2).text, first.text)
  assert.equal(tick(w, 60 * 3), null)
  assert.ok(lesson(run).shown.launch != null)
  // a new district after the gap may teach the next one
  assert.equal(tick(w, 60 * TEACH.gap), null, 'one per district')
  run.stage = 2
  w.belt.index = 1
  w.room = { ...w.room, stage: 2 }
  const second = tick(w)
  assert.match(second.text, /^AIR CHASE/)
  // the move used retires a lesson on the spot, and counts it as taken
  run.tally.spikes = 1
  assert.equal(tick(w), null)
  assert.ok(lesson(run).shown.chase != null)
  // the strip talking holds every new line back
  w.belt.receipt = { text: '...', t: w.time, life: 3 }
  assert.ok(stripBusy(w))
  w.belt.receipt = null
  w.belt.nextReceipt = { text: '...' }
  assert.ok(stripBusy(w), 'a receipt in the queue counts')
})

test('a line the strip cuts off waits and comes back; it is taught only once it has been read', () => {
  const w = tipStreet(),
    run = w.run,
    l = lesson(run)
  const first = tick(w)
  assert.match(first.text, /^LAUNCH/)
  // a receipt lands on its first frame: the line hides, nothing is taught or spent
  w.belt.receipt = { text: '...', t: w.time, life: 3 }
  assert.equal(tick(w, 60 * 3), null)
  assert.equal(l.shown?.launch, undefined)
  assert.equal(l.district?.[run.stage], undefined)
  assert.equal(l.lastNew, undefined)
  // the strip goes quiet: the same line is back and runs its time
  w.belt.receipt = null
  assert.equal(tick(w).text, first.text)
  tick(w, 60 * TEACH.read)
  assert.ok(l.shown.launch != null, 'read for READ seconds: taught')
  assert.equal(l.district[run.stage], 'launch')
  assert.equal(tick(w, Math.ceil(60 * (TEACH.show - TEACH.read))), null)
  const s = save()
  bankLessons(s, run)
  assert.deepEqual(s.taught, { launch: 1 })
})

test('a line hidden too long is dropped unread and comes up again later', () => {
  const w = tipStreet(),
    run = w.run,
    l = lesson(run)
  assert.match(tick(w).text, /^LAUNCH/)
  w.belt.receipt = { text: '...', t: w.time, life: 999 }
  tick(w, 60 * (TEACH.hold + 1))
  w.belt.receipt = null
  // dropped, nothing banked; after the strip settles the same lesson starts fresh
  assert.equal(tick(w), null)
  assert.equal(l.on, null)
  assert.equal(l.shown?.launch, undefined)
  const s = save()
  assert.ok(!bankLessons(s, run))
  assert.match(tick(w, 60).text, /^LAUNCH/)
})

test('touch labels are not doubled', () => {
  const w = tipStreet(),
    run = w.run
  run.rookie = true
  lesson(run).hurts = 2
  lesson(run).shown = { charge: 1 }
  const touch = { a: 'ATK', b: 'JUMP', c: 'DODGE' }
  learn(w)
  assert.equal(teachTip(w, touch)?.text, 'DODGE')
  assert.equal(teachTip(w, K).text, 'C  DODGE')
})

// a rookie on the first street, past the opening pack, the strip quiet
function rookieStreet(profile = save()) {
  const run = setupNight(new Run({ seed: 1, arcade: true }), profile)
  run.rookie = true
  const w = new StreetWorld(run)
  Object.assign(w, { frames: 10, wave: 2, phase: 'fight', enemies: [], props: [], landmark: null })
  w.belt.index = 2
  w.belt.receipt = null
  delete run.lesson
  return w
}
test('the CHARGE line is read once per profile, and a later night does not repeat it', () => {
  const s = save()
  const w = rookieStreet(s)
  assert.match(tick(w).text, /^HOLD Z/)
  // cut off before it was read: nothing banked, and it comes back on the next night
  assert.ok(!bankLessons(s, w.run))
  assert.match(tick(rookieStreet(s)).text, /^HOLD Z/)
  tick(w, 60 * TEACH.read)
  assert.ok(bankLessons(s, w.run))
  const next = rookieStreet(s)
  assert.equal(tick(next, 60), null)
  // nor as live words on a CHARGE she is holding
  next.player.st = 'charge'
  assert.equal(tick(next), null)
})

test('SPECIAL gets one line: a full bar and a foe on screen, once per profile, gone on first use', () => {
  const s = save({ taught: { charge: 1 } })
  const w = rookieStreet(s),
    p = w.player
  foe(w, p.x + 200)
  assert.equal(tick(w, 30), null, 'no stock, no line')
  p.sp = 100
  const keys = { ...K, d: 'V' }
  learn(w)
  assert.equal(teachTip(w, keys)?.text, 'V  SPECIAL')
  assert.equal(teachTip(w, { a: 'ATK', b: 'JUMP', c: 'DODGE', d: 'SP' }).text, 'SP  SPECIAL')
  w.run.tally.spells = 1
  assert.equal(tick(w), null, 'used: the line is done')
  assert.ok(bankLessons(s, w.run) && s.taught.special)
  const next = rookieStreet(s)
  foe(next, next.player.x + 200)
  next.player.sp = 300
  assert.equal(tick(next, 60), null)
  // a crowd at arm's length is no lull, but a bar that stays full stops waiting for one
  const mob = rookieStreet(save({ taught: { charge: 1 } }))
  foe(mob, mob.player.x + 40)
  mob.player.sp = 100
  assert.equal(tick(mob, 60 * TEACH.crowd - 5), null)
  assert.match(tick(mob, 10)?.text || '', /SPECIAL/)
  // an empty street says nothing, a run with no rookie neither
  const empty = rookieStreet(save({ taught: { charge: 1 } }))
  empty.player.sp = 300
  assert.equal(tick(empty, 60), null)
})

test('a rookie hit twice who never rolled gets DODGE soon after another line, not a minute later', () => {
  const w = rookieStreet()
  assert.match(tick(w, 60 * TEACH.read + 30).text, /^HOLD Z/)
  lesson(w.run).hurts = 2
  const left = TEACH.show - TEACH.read
  assert.equal(tick(w, 60 * (left + 1)), null)
  assert.match(tick(w, 60 * TEACH.soon)?.text || '', /DODGE/)
})

test('night 1 teaches no combo branch in district 1, and a daily run none at all', () => {
  for (const daily of [false, true]) {
    const run = setupNight(new Run({ seed: 1, arcade: true, daily }), save(), { daily })
    run.rookie = false
    const w = new StreetWorld(run)
    Object.assign(w, { frames: 10, wave: 2, phase: 'fight', enemies: [], props: [], landmark: null })
    w.belt.index = 3
    tick(w, 60)
    assert.equal(teachTip(w, K), null)
  }
})

// The first five minutes of a fresh profile, on a bot that mashes: count the new tip lines,
// their spacing, and whether anyone was in reach when one came up.
test('the first five minutes of night 1: four tip lines at most, spaced out, in a crowd only a long full SPECIAL or a glow', () => {
  for (const seed of [1, 2]) {
    const run = setupNight(new Run({ seed, arcade: true }), save())
    run.rookie = true
    const w = new StreetWorld(run)
    const bot = new Bot('novice', seed + 99)
    const starts = []
    let shown = null
    for (let f = 0; f < 60 * 300 && !w.result; f++) {
      w.step(bot.frame(w))
      w.sounds.length = 0
      learn(w)
      const tip = teachTip(w, K)
      if (tip && tip.text !== shown && !['clinch', 'jump'].includes(tip.id)) {
        const p = w.player
        const crowd = w.enemies.some(
          (e) => !e.dead && !e.ally && Math.abs(e.x - p.x) < TEACH.lull && Math.abs(e.y - p.y) < 48
        )
        const l = lesson(run)
        starts.push({ id: tip.id, t: l.clock, crowd, full: l.clock - l.full })
      }
      shown = tip?.text ?? null
      if (w.player.st === 'dead' && w.player.t > 1.3) {
        run.lives = 9
        w.respawn()
      }
    }
    // the first time each came up: the CHARGE line also returns as live words while she holds one
    const fresh = starts.filter((s, i) => starts.findIndex((o) => o.id === s.id) === i)
    assert.ok(fresh.length <= 4, JSON.stringify(fresh))
    assert.ok(fresh.every((s) => ['charge', 'dodge', 'reflect', 'special', 'loaded'].includes(s.id)))
    // DODGE, SPECIAL and a ghost that glows answer something happening now, so they do not wait out
    // the minute
    for (let i = 1; i < fresh.length; i++)
      assert.ok(
        fresh[i].t - fresh[i - 1].t >=
          (['dodge', 'special', 'loaded'].includes(fresh[i].id) ? TEACH.soon : TEACH.gap),
        JSON.stringify(fresh)
      )
    // the opener's CHARGE is allowed with the first pack lined up in front, and a glow is in the
    // crowd it was lit in
    for (const s of fresh)
      assert.ok(
        !s.crowd || ['charge', 'loaded'].includes(s.id) || (s.id === 'special' && s.full > TEACH.crowd),
        JSON.stringify(s)
      )
  }
})

// ---- set-piece lines ----
// STAGE 2 of seed 1 opens on the outfield fence, and the fence says its trick on the strip.
const FENCE = '외야 담장 너머로 날리기'
const fenceStreet = (run) => new StreetWorld(run)
// the HUD draws the strip after each step (view/hud.js stripNow); only the frames a set piece's
// line is drawn count toward reading it
const drawStrip = (w) => heldLine(w, stripLine(w, stripCues(w)))
function readFor(w, secs) {
  drawStrip(w)
  for (let i = 0; i < Math.round(secs * 60); i++) {
    w.time += 1 / 60
    learn(w)
    drawStrip(w)
  }
}

test('a run with no profile behind it says every set-piece line every time: sims, tests, DAILY', () => {
  for (let i = 0; i < 2; i++)
    assert.equal(fenceStreet(new Run({ seed: 1, arcade: true, stage: 1 })).belt.receipt?.text, FENCE)
  const daily = setupNight(new Run({ seed: 1, arcade: true, stage: 1, daily: true }), save(), { daily: true })
  assert.equal(daily.told, undefined)
  const w = fenceStreet(daily)
  assert.equal(w.belt.receipt?.text, FENCE)
  assert.equal(w.belt.receipt.how, undefined, 'the receipt is the one it always was')
})

test('a set piece names its trick once per profile, once it has been read, then runs without words', () => {
  const s = save({ runs: 5 })
  const run = setupNight(new Run({ seed: 1, arcade: true, stage: 1 }), s)
  assert.equal(run.night, undefined)
  const w = fenceStreet(run)
  assert.equal(w.belt.receipt?.text, FENCE)
  // put up is not read
  assert.ok(!bankLessons(s, run))
  readFor(w, TEACH.read - 0.1)
  assert.equal(run.told['field.fence'], undefined)
  readFor(w, 0.2)
  assert.equal(run.told['field.fence'], 1)
  assert.ok(bankLessons(s, run))
  assert.equal(s.taught['how.field.fence'], 1)
  // the next run: the fence is there, the line is not
  const again = setupNight(new Run({ seed: 1, arcade: true, stage: 1 }), s)
  const w2 = fenceStreet(again)
  assert.ok(w2.landmark, 'the field still stands')
  assert.equal(w2.belt.receipt, undefined)
  // a cub not met yet still says its line, and its rescue line may follow it
  w2.room.event = 'cub'
  w2.belt.bends ||= 1
  setupPlay(w2)
  assert.equal(w2.belt.receipt?.text, '아기 해태를 구하자')
  assert.equal(w2.play.said, true)
  readFor(w2, TEACH.read)
  assert.ok(bankLessons(s, again))
  assert.equal(s.taught['how.cub'], 1)
  // once told, the cub runs silent and so does its rescue line
  const third = setupNight(new Run({ seed: 1, arcade: true, stage: 1 }), s)
  const w3 = fenceStreet(third)
  w3.room.event = 'cub'
  w3.belt.bends ||= 1
  setupPlay(w3)
  assert.equal(w3.belt.receipt, undefined)
  assert.equal(w3.play.said, false)
})

test('a set-piece line is told once read: one overwritten, cut short or hidden comes back at the next meeting', () => {
  const s = save({ runs: 5 })
  const room = (run) => {
    // STAGE 1, a block with the cart device and a cage
    const w = new StreetWorld(run)
    Object.assign(w.room, { event: 'cage', row: 1, field: null, pass: null })
    w.arena = null
    w.belt.receipt = null
    startEvent(w)
    return w
  }
  const run = setupNight(new Run({ seed: 1, arcade: true }), s)
  const w = room(run)
  // both come up in one frame: the cage, set up last, takes the strip; the cart is not told
  assert.equal(w.belt.receipt.text, '공을 쳐서 적에게')
  readFor(w, TEACH.read)
  assert.deepEqual(run.told, { cage: 1 })
  bankLessons(s, run)
  // the next run: the cage is silent, so the cart says its line
  const next = setupNight(new Run({ seed: 1, arcade: true }), s)
  const w2 = room(next)
  const cart = w2.belt.receipt
  assert.equal(cart.text, '수레를 받아쳐라')
  readFor(w2, 0.5)
  // an unread line up holds the next set piece back
  assert.equal(setPieceLine(w2, 'courier', { text: '외눈깨비를 쫓아라', t: w2.time }), null)
  // loot lands on top: it pops in the kit slot, and the cart's line keeps the strip
  w2.belt.receipt = { text: 'REST  WIND LV1', t: w2.time, life: 2.6 }
  assert.equal(drawStrip(w2)?.text, '수레를 받아쳐라')
  readFor(w2, 1)
  assert.equal(next.told.cart, 1)
  // a line cut short by a street sign is not told, and does not come back when the sign goes
  w2.time += 3
  const courier = setPieceLine(w2, 'courier', { text: '외눈깨비를 쫓아라', t: w2.time })
  assert.equal(drawStrip(w2)?.text, '외눈깨비를 쫓아라')
  readFor(w2, 0.5)
  w2.belt.receipt = { text: '↑  옹기 고개', t: w2.time, life: 1.7 }
  readFor(w2, 1)
  assert.equal(drawStrip(w2)?.text, '↑  옹기 고개')
  readFor(w2, 1)
  assert.equal(drawStrip(w2), null)
  assert.equal(next.told.courier, undefined)
  // nothing draws the strip (a boss duel holds it): nothing is read
  Object.assign(courier, { t: w2.time, drawn: 0 })
  w2.belt.receipt = courier
  for (let i = 0; i < 120; i++) {
    w2.time += 1 / 60
    learn(w2)
  }
  assert.equal(next.told.courier, undefined)
  bankLessons(s, next)
  assert.deepEqual(
    Object.keys(s.taught).filter((k) => k.startsWith('how.')),
    ['how.cage', 'how.cart']
  )
})

test('on the first nights a set-piece line waits its turn: one per district, a minute apart, never over a tip', () => {
  const s = save()
  const run = setupNight(new Run({ seed: 1, arcade: true, stage: 1 }), s)
  assert.equal(run.night.n, 1)
  const w = fenceStreet(run),
    l = lesson(run)
  // nothing said yet tonight: the fence says its line; read, it takes the district and the gap
  assert.equal(w.belt.receipt?.text, FENCE)
  assert.equal(l.lastHow, undefined)
  readFor(w, TEACH.read)
  assert.equal(run.told['field.fence'], 1)
  assert.equal(l.lastHow, l.clock)
  assert.equal(l.howIn, w.stage)
  w.belt.receipt = null
  const line = (text) => ({ text, t: w.time })
  // inside the gap: silent, and still untold
  l.clock = l.lastHow + TEACH.gap - 1
  assert.equal(setPieceLine(w, 'wheel', line('쥐불을 받아쳐라')), null)
  assert.equal(w.belt.receipt, null)
  assert.equal(run.told.wheel, undefined)
  // a tip up: silent
  l.clock = l.lastHow + TEACH.gap + 5
  l.on = { id: 'charge', vis: 0, seen: l.clock }
  assert.equal(setPieceLine(w, 'wheel', line('쥐불을 받아쳐라')), null)
  // the gap is over and the tip is gone, but this district has had its line
  l.on = null
  assert.equal(setPieceLine(w, 'wheel', line('쥐불을 받아쳐라')), null)
  // the next district: the line shows; read, the next combo lesson waits a minute
  w.room.stage = 2
  assert.equal(setPieceLine(w, 'wheel', line('쥐불을 받아쳐라'))?.text, '쥐불을 받아쳐라')
  assert.equal(run.told.wheel, undefined, 'up, not yet read')
  readFor(w, TEACH.read)
  assert.equal(run.told.wheel, 1)
  assert.equal(l.lastHow, l.clock)
  Object.assign(w, { frames: 10, wave: 2, phase: 'fight', enemies: [], props: [], landmark: null })
  w.belt.index = 2
  w.belt.receipt = null
  assert.equal(tick(w, 60 * (TEACH.gap - 2)), null, 'the next lesson waits out the gap')
  assert.match(tick(w, 60 * 3)?.text || '', /^LAUNCH/)
  bankLessons(s, run)
  assert.deepEqual(
    Object.keys(s.taught).filter((k) => k.startsWith('how.')),
    ['how.field.fence', 'how.wheel']
  )
})

test("a set-piece line read a moment ago does not hold a rookie's DODGE", () => {
  const w = tipStreet(),
    run = w.run,
    l = lesson(run)
  run.rookie = true
  // read on the frame before; two hits taken and no dodge yet
  Object.assign(l, { clock: 0, lastHow: 0, shown: { charge: 1 }, hurts: 2 })
  assert.equal(tick(w)?.text, 'C  DODGE')
  // a combo lesson does wait
  const w2 = tipStreet()
  Object.assign(lesson(w2.run), { clock: 0, lastHow: 0 })
  assert.equal(tick(w2, 60 * (TEACH.gap - 2)), null)
  assert.match(tick(w2, 60 * 3)?.text || '', /^LAUNCH/)
})
