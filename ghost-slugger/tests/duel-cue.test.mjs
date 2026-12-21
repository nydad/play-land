// The words beside a boss or a bounty's name (view/hudplan.js duelLine): a move is named with its
// button's verb until the batter has answered it twice in the run, unhurt; a move she keeps eating
// keeps its name; the arrow is a mark on one call, not a second line; OPEN and WARNING stay fixed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { duelLine, duelAnswers, DANGER_LEARN, slotOf } from '../src/view/hudplan.js'
import { CounterPractice } from '../src/sim/counter-practice.js'
import { answer } from './lib/counter-controls.mjs'
import { blankFrame } from '../src/core/input.js'

// a world with only what the slot reads, and Jangseung standing at x 200
function duel() {
  const w = { run: {}, belt: { warning: 0 }, stats: { hurt: 0 }, player: { x: 120, y: 60 }, time: 0 }
  const foe = {
    type: 'jangseung',
    def: { name: '장승', en: 'JANGSEUNG' },
    x: 200,
    y: 60,
    dir: -1,
    st: 'move',
  }
  const sl = { e: foe, name: foe.def.en }
  // one move from its first frame to GRACE and a bit past its end; hurt: when a hit lands on her
  const play = (id, hurt = null) => {
    const m = { id, step: 0, t: 0, hurt0: w.stats.hurt }
    foe.mv = m
    foe.st = 'mv'
    const seen = []
    for (let i = 0; i < 60; i++) {
      w.time += 1 / 60
      if (i === 30) m.punish = true
      if (hurt === 'during' && i === 20) w.stats.hurt += 9
      seen.push(duelLine(w, sl))
    }
    foe.mv = null
    foe.st = 'move'
    for (let i = 0; i < 80; i++) {
      w.time += 1 / 60
      if (hurt === 'after' && i === 40) w.stats.hurt += 9
      seen.push(duelLine(w, sl))
    }
    return seen
  }
  return { w, foe, sl, play }
}
const said = (seen) => [...new Set(seen.map((c) => c.cue + (c.arrow ? ' ' + c.arrow : '')))]

test('a boss move keeps its name while it lands, and drops it after two clean answers', () => {
  const { w, foe, sl, play } = duel()
  // eaten four times: named every time
  for (let n = 0; n < 4; n++) {
    const seen = play('punch', 'during')
    assert.deepEqual(said(seen), ['주먹  ·  MOVE ←', 'OPEN  ·  CHARGE', 'JANGSEUNG'], 'hurt ' + n)
  }
  assert.equal(duelAnswers(w, 'mv:punch'), 0)
  // a hit in the second after the move ends counts against it too (a shock wave still out there)
  play('punch', 'after')
  assert.equal(duelAnswers(w, 'mv:punch'), 0)
  // two clean ones: named both times, then the name stands alone
  for (let n = 0; n < DANGER_LEARN; n++) assert.ok(said(play('punch')).includes('주먹  ·  MOVE ←'))
  assert.equal(duelAnswers(w, 'mv:punch'), DANGER_LEARN)
  const later = play('punch')
  assert.deepEqual(said(later), ['JANGSEUNG', 'OPEN  ·  CHARGE'])
  assert.ok(later.every((c) => c.title === '장승'))
  // the count is per move: the stomp is still named, with its verb
  assert.ok(said(play('stomp')).includes('발구르기  ·  JUMP'))
  // the arrow points away from him, whichever side she stands on
  w.player.x = 300
  foe.mv = { id: 'charge', step: 0, t: 0, hurt0: w.stats.hurt }
  foe.st = 'mv'
  assert.deepEqual(duelLine(w, sl), { title: '장승', cue: '돌진  ·  DODGE', arrow: null, tone: 'move' })
  // a fresh run, where the punch is still named
  const other = { ...w, run: {} }
  foe.mv = { id: 'punch', step: 0, t: 0, hurt0: w.stats.hurt }
  assert.equal(duelLine(other, sl).arrow, '→')
})

test('OPEN and WARNING are fixed calls; a down boss is OPEN only while the heavy cash-in is there', () => {
  const { w, foe, sl } = duel()
  w.belt.warning = 1
  assert.equal(duelLine(w, sl).cue, 'WARNING')
  w.belt.warning = 0
  assert.equal(duelLine(w, sl).tone, 'name')
  foe.st = 'stagger'
  foe.opening = { spent: false }
  assert.deepEqual(duelLine(w, sl), { title: '장승', cue: 'OPEN  ·  CHARGE', tone: 'open' })
  foe.opening.spent = true
  assert.equal(duelLine(w, sl).cue, 'JANGSEUNG')
  foe.dead = true
  assert.equal(duelLine(w, sl).title, 'K.O.')
})

test("a bounty's signature is counted apart from the boss moves", () => {
  const { w, foe, sl } = duel()
  foe.bounty = { kr: '팽이꾼' }
  const spin = () => {
    const s = { id: 'spin', step: 0, t: 0 }
    foe.sig = s
    foe.st = 'sig'
    const seen = []
    for (let i = 0; i < 30; i++) {
      w.time += 1 / 60
      seen.push(duelLine(w, sl))
    }
    foe.sig = null
    foe.st = 'move'
    for (let i = 0; i < 70; i++) {
      w.time += 1 / 60
      seen.push(duelLine(w, sl))
    }
    return said(seen)
  }
  assert.ok(spin().includes('회전  ·  MOVE ←'))
  assert.ok(spin().includes('회전  ·  MOVE ←'))
  assert.deepEqual(spin(), ['JANGSEUNG'])
  assert.equal(duelAnswers(w, 'bounty:spin'), 3)
  assert.equal(duelAnswers(w, 'mv:spin'), 0)
})

test("Jangseung's ram is one call: its name, then MOVE with an arrow, until the gate breaks", () => {
  const d = new CounterPractice('danbi', 0)
  const titles = new Set(),
    calls = new Set(),
    arrows = new Set()
  for (let i = 0; !d.retry && i < 750; i++) {
    d.tryMove(answer(d))
    const w = d.w
    const sl = slotOf(w)
    if (!sl?.big) continue
    const c = duelLine(w, sl)
    if (c.tone !== 'move') continue
    titles.add(c.title)
    calls.add(c.cue)
    if (c.arrow) arrows.add(c.arrow)
  }
  assert.ok(d.ok)
  assert.deepEqual([...titles], ['성문 돌파'])
  assert.deepEqual([...calls].sort(), ['', 'MOVE'])
  assert.ok(arrows.size >= 1 && [...arrows].every((a) => a === '↑' || a === '↓'))
  // knocked down by the post, unhurt: OPEN, and the ram counts as answered once its second is up
  const w = d.w
  assert.equal(duelLine(w, slotOf(w)).cue, 'OPEN  ·  CHARGE')
  for (let i = 0; i < 90; i++) {
    w.step(blankFrame())
    duelLine(w, slotOf(w))
  }
  assert.equal(duelAnswers(w, 'sig:ram'), 1)
})
