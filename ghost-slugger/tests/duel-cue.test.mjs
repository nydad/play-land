// The words beside a boss or a bounty's name (view/hudplan.js duelLine): a move is named with its
// button's verb until the batter has answered it twice in the run, unhurt; a move she keeps eating
// keeps its name, and one that lands after it was learned is named again; the arrow is a mark on
// one call, not a second line; WARNING and GRAB / CHARGE stay fixed; the recovery has no words.
import test from 'node:test'
import assert from 'node:assert/strict'
import { duelLine, duelAnswers, DANGER_LEARN, slotOf } from '../src/view/hudplan.js'
import { duelCue } from '../src/sim/duel.js'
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
const PUNCH = 'mv:jangseung:punch'

test('a boss move keeps its name while it lands, and drops it after two clean answers', () => {
  const { w, foe, sl, play } = duel()
  // eaten four times: named every time
  for (let n = 0; n < 4; n++) {
    const seen = play('punch', 'during')
    assert.deepEqual(said(seen), ['주먹  ·  MOVE ←', 'JANGSEUNG'], 'hurt ' + n)
  }
  assert.equal(duelAnswers(w, PUNCH), 0)
  // a hit in the second after the move ends counts against it too (a shock wave still out there)
  play('punch', 'after')
  assert.equal(duelAnswers(w, PUNCH), 0)
  // two clean ones: named both times, then the name stands alone
  for (let n = 0; n < DANGER_LEARN; n++) assert.ok(said(play('punch')).includes('주먹  ·  MOVE ←'))
  assert.equal(duelAnswers(w, PUNCH), DANGER_LEARN)
  const later = play('punch')
  assert.deepEqual(said(later), ['JANGSEUNG'])
  assert.ok(later.every((c) => c.title === '장승'))
  // learned, then eaten: not named this time, named again the next, and one clean answer quiets it
  assert.deepEqual(said(play('punch', 'during')), ['JANGSEUNG'])
  assert.equal(duelAnswers(w, PUNCH), DANGER_LEARN - 1)
  assert.ok(said(play('punch')).includes('주먹  ·  MOVE ←'))
  assert.equal(duelAnswers(w, PUNCH), DANGER_LEARN)
  assert.deepEqual(said(play('punch', 'after')), ['JANGSEUNG'])
  assert.ok(said(play('punch', 'during')).includes('주먹  ·  MOVE ←'))
  // the count is per move: the stomp is still named, with its verb
  assert.ok(said(play('stomp')).includes('발구르기  ·  JUMP'))
  // the arrow points away from him, whichever side she stands on
  w.player.x = 300
  foe.mv = { id: 'charge', step: 0, t: 0, hurt0: w.stats.hurt }
  foe.st = 'mv'
  assert.deepEqual(duelLine(w, sl), { title: '장승', cue: '돌진  ·  MOVE ↑↓', arrow: null, tone: 'move' })
  // a fresh run, where the punch is still named
  const other = { ...w, run: {} }
  foe.mv = { id: 'punch', step: 0, t: 0, hurt0: w.stats.hurt }
  assert.equal(duelLine(other, sl).arrow, '→')
})

test('the JUMP call carries the jump key, unless the button is called JUMP itself', () => {
  const { w, foe, sl } = duel()
  foe.mv = { id: 'stomp', step: 0, t: 0, hurt0: 0 }
  foe.st = 'mv'
  assert.equal(duelLine(w, sl, { jump: 'X' }).cue, '발구르기  ·  X JUMP')
  // and the call without it, for a slot too narrow for a pad's (A)
  assert.deepEqual(duelLine(w, sl, { jump: '(A)' }), {
    title: '장승',
    cue: '발구르기  ·  (A) JUMP',
    arrow: null,
    tone: 'move',
    bare: '발구르기  ·  JUMP',
  })
  assert.equal(duelLine(w, sl, { jump: 'JUMP' }).cue, '발구르기  ·  JUMP')
  assert.equal(duelLine(w, sl).cue, '발구르기  ·  JUMP')
  // the other verbs stay bare
  foe.mv = { id: 'punch', step: 0, t: 0, hurt0: 0 }
  assert.equal(duelLine(w, sl, { jump: 'X' }).cue, '주먹  ·  MOVE')
})

test("two bosses' moves of one id are counted apart", () => {
  const { w, foe, sl, play } = duel()
  Object.assign(foe, { type: 'dueok', def: { name: '두억시니', en: 'DUEOK' } })
  for (let n = 0; n < DANGER_LEARN; n++) assert.ok(said(play('fire')).includes('불꽃 투구'))
  assert.equal(duelAnswers(w, 'mv:dueok:fire'), DANGER_LEARN)
  assert.ok(!said(play('fire')).includes('불꽃 투구'))
  Object.assign(foe, { type: 'heukbeom', def: { name: '흑범', en: 'HEUKBEOM' } })
  assert.ok(said(play('fire')).includes('불꽃 투구'))
})

test('WARNING and GRAB / CHARGE are fixed calls, GRAB / CHARGE only while the cash-in is there', () => {
  const { w, foe, sl } = duel()
  w.belt.warning = 1
  assert.equal(duelLine(w, sl).cue, 'WARNING')
  w.belt.warning = 0
  assert.equal(duelLine(w, sl).tone, 'name')
  foe.st = 'stagger'
  foe.opening = { spent: false }
  assert.deepEqual(duelLine(w, sl), { title: '장승', cue: 'GRAB / CHARGE', tone: 'open' })
  foe.opening.spent = true
  assert.equal(duelLine(w, sl).cue, 'JANGSEUNG')
  // the recovery after a move, learned or not: his name, no call
  delete foe.opening
  foe.st = 'mv'
  foe.mv = { id: 'stomp', step: 2, t: 0, hurt0: 0, punish: true }
  assert.deepEqual(duelLine(w, sl), { title: '장승', cue: 'JANGSEUNG', tone: 'name' })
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
  assert.equal(duelAnswers(w, 'mv:jangseung:spin'), 0)
})

test("a bounty's signature that lands is no answer, however often it lands", () => {
  const { w, foe, sl } = duel()
  foe.bounty = { kr: '말뚝이' }
  // the rush hits her on its 20th frame; a sig carries no hurt0, so the slot takes its own count
  const rush = (hitAt) => {
    foe.sig = { id: 'rush', step: 0, t: 0 }
    foe.st = 'sig'
    const seen = []
    for (let i = 0; i < 60; i++) {
      w.time += 1 / 60
      if (i === hitAt) w.stats.hurt += 12
      seen.push(duelLine(w, sl))
    }
    foe.sig = null
    foe.st = 'move'
    for (let i = 0; i < 90; i++) {
      w.time += 1 / 60
      seen.push(duelLine(w, sl))
    }
    return said(seen)
  }
  for (let n = 0; n < 4; n++) assert.ok(rush(20).includes('돌진  ·  MOVE ↑↓'), 'landed ' + n)
  assert.equal(duelAnswers(w, 'bounty:rush'), 0)
  // two clean ones and it goes quiet; one more that lands brings the name back
  rush(-1)
  rush(-1)
  assert.deepEqual(rush(-1), ['JANGSEUNG'])
  assert.deepEqual(rush(20), ['JANGSEUNG'])
  assert.ok(rush(-1).includes('돌진  ·  MOVE ↑↓'))
})

test('the S3 and S4 calls point the way: RUN at Chasa, MOVE to the gap', () => {
  const w = { player: { x: 100, y: 60 } }
  // the reaper's seals: run at him, wait beside him, step off the last seal under him
  const chasa = { x: 300, y: 60, phase: 1, mv: { id: 'warrant', step: 0 } }
  assert.deepEqual(duelCue(chasa, w), { text: 'RUN', arrow: '→' })
  w.player.x = 400
  assert.deepEqual(duelCue(chasa, w), { text: 'RUN', arrow: '←' })
  w.player.x = 280
  assert.deepEqual(duelCue(chasa, w), { text: '' })
  chasa.mv.latest = { x: 290, y: 62 }
  assert.deepEqual(duelCue(chasa, w), { text: 'MOVE ↑↓' })
  // the moon curtain: the way to the gap, then the gold petal from it, and nothing while it flies back
  const wolha = { phase: 1, mv: { id: 'moon', step: 0, safe: 40 } }
  w.player.y = 60
  assert.deepEqual(duelCue(wolha, w), { text: 'MOVE', arrow: '↑' })
  w.player.y = 20
  assert.deepEqual(duelCue(wolha, w), { text: 'MOVE', arrow: '↓' })
  w.player.y = 42
  assert.deepEqual(duelCue(wolha, w), { text: '' })
  wolha.mv.step = 1
  assert.deepEqual(duelCue(wolha, w), { text: '금빛 꽃  ·  RETURN' })
  wolha.mv.wall = { returning: {} }
  assert.deepEqual(duelCue(wolha, w), { text: '' })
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
  // knocked down by the post, unhurt: GRAB / CHARGE, and the ram counts as answered once its second is up
  const w = d.w
  assert.equal(duelLine(w, slotOf(w)).cue, 'GRAB / CHARGE')
  for (let i = 0; i < 90; i++) {
    w.step(blankFrame())
    duelLine(w, slotOf(w))
  }
  assert.equal(duelAnswers(w, 'sig:ram'), 1)
})

test("the arena's big WARNING plate leaves the slot free to introduce the boss", () => {
  const { w, foe, sl } = duel()
  w.belt.warning = 1
  w.arena = true
  foe.st = 'enter'
  assert.deepEqual(duelLine(w, sl), { title: '장승', cue: 'JANGSEUNG', tone: 'name' })
  // the plate only hangs while he walks in (view/warning.js alarm)
  foe.st = 'move'
  assert.equal(duelLine(w, sl).cue, 'WARNING')
})
