import { commas } from '../core/util.js'
import { onBase } from './hit-run.js'
import { inShot, shotCall, shotWord } from './shot.js'

// Words over the fight, one at a time. HOME RUN! (sim/shot.js) goes over everything, then the
// calls (BREAK!, JUST, 1UP and the names of the big foes), then a teaching line, then the rest. A
// lesser word is dropped, never queued: the sound and the spark have already said it.
export const HOMER = 4,
  CALL = 3,
  LINE = 2.5,
  PLAIN = 2,
  LOW = 1
const LOWS = new Set(['GUARD', 'BODY SHOT', 'SPIRIT', 'DENIED', 'CLANG', 'STRIKE', 'TILT'])
const CALLS = /^(JUST |SWEET SPOT|COUNTER|ARMOR BREAK|GOT AWAY)/
// this often in each street; after that the grey spark and the clank, or a shield coming apart
const LIMIT = { GUARD: 1, ARMOR: 1, PARRY: 1 }
// a name (a move, an item, a kind of elite) is learnt after this many in a run
export const TWICE = 2
const NUMBERS = 2

export const rankOf = (text, big) => (big || CALLS.test(text) ? CALL : LOWS.has(text) ? LOW : PLAIN)
// a price is read as a number too: 'COIN -100' must show whatever word is up
const digits = (text) => /^(COIN )?[+-][\d,]+$/.test(text)
// '+1,000' in 'CARD #3  +1,000': the word may be dropped, the pay is still shown
const pay = (text) => /\+[\d,]+$/.exec(text)?.[0]

// how many times this run has been told a name, one more with tell
export function heard(run, name, tell) {
  const h = (run.heard ||= {})
  if (tell) h[name] = (h[name] || 0) + 1
  return h[name] || 0
}

// a key shown over the fight goes once she has done the thing this often in a run
const KNOWN = { returns: 3, homer: 3, runSwings: TWICE }
export const knows = (run, what, n = KNOWN[what]) => (run.tally[what] || 0) >= n

// Floating words. The sim only keeps the list honest; view/world.js places them.
//   - a word said at the player's own x follows her (JUST DODGE, SWEET SPOT, BLOCK...)
//   - a repeat merges: coin '+N's add up into one, the same word just starts over
//   - digits are not words: they keep to themselves, two at most
// o.pay: what the word pays, shown alone when the word is not. o.few: said this often a street.
export function pop(w, x, y, text, color = '#fff6e0', o = {}) {
  const p = w.player
  const at = x === p.x ? 'p' : null
  const sum = /^\+\d+$/.test(text) ? +text.slice(1) : 0
  const num = digits(text)
  const prio = num ? LOW : rankOf(text, o.big)
  const live = w.fx.filter((f) => f.type === 'text' && f.t < f.life)
  for (const f of live) {
    const same = f.color === color && (f.text === text || (sum && f.sum))
    if (!same || f.at !== at || (!at && Math.abs(f.x - x) > 60)) continue
    if (sum && f.sum) {
      f.sum += sum
      f.text = '+' + f.sum
    }
    if (o.meal != null) f.meal = o.meal
    f.t = Math.min(f.t, f.life * 0.25)
    return f
  }
  if (num) {
    const rest = live.filter((f) => f.num)
    if (rest.length >= NUMBERS) rest.reduce((a, b) => (b.t > a.t ? b : a)).t = 9
  } else {
    if (text.startsWith('GRAND SLAM') && shotCall(w, text)) return null
    const up = wordUp(w)
    if (inShot(w) || shotWord(w) || banner(w) || up?.prio > prio || !fresh(w, text, prio, o.few)) {
      const n = pay(text) || (o.pay && '+' + commas(o.pay))
      return n ? pop(w, x, y, n, color, { life: o.life }) : null
    }
    if (up) up.t = up.life
  }
  return w.addFx({
    type: 'text',
    x,
    y,
    at,
    dy: at ? p.y - y : 0,
    text,
    sum,
    num,
    prio,
    color,
    life: o.life || 0.8,
    big: o.big && !num,
    meal: o.meal,
  })
}
// a line across the top of the fight (BOUNTY, 1UP, RAGE) has the floor
const banner = (w) => !!w.banner && w.phase === 'fight'
const wordUp = (w) => w.fx.find((f) => f.type === 'text' && !f.num && f.t < f.life)
// a call is up: the teaching line stands aside for it and comes back (scenes/fight.js)
export const calling = (w) => !!shotWord(w) || inShot(w) || wordUp(w)?.prio >= CALL
function fresh(w, text, prio, few = LIMIT[text]) {
  if (few) {
    const here = (w.heardHere ||= {})
    if (here[text] >= few) return false
    here[text] = (here[text] || 0) + 1
    return true
  }
  // the BONUS rooms count in words: every one of theirs is news
  if (prio > PLAIN || w.room.kind === 'bonus' || pay(text)) return true
  return heard(w.run, text) < TWICE && !!heard(w.run, text, true)
}
// a call made in the fight, or a HOME RUN, takes the place of whatever word is up; what it paid stays
export function clearWords(w) {
  for (const f of w.fx) {
    if (f.type !== 'text' || f.num || f.t >= f.life) continue
    const n = pay(f.text)
    if (n) Object.assign(f, { text: n, num: true, big: false, prio: LOW })
    else f.t = f.life
  }
}

// A move's name under the HITS count is the least of the words: said twice a run and only over
// silence, or that swing keeps it to itself. call.said: 1 while it may show, 0 for good.
const CALL_LIFE = 0.58
export function stepWords(w) {
  const p = w.player,
    c = p.call
  if (!c || c.said === 0) return
  if (c.said == null && (w.combo < 3 || w.time - c.t >= CALL_LIFE || onBase(w, p))) return
  if (inShot(w) || shotWord(w) || banner(w) || wordUp(w)) c.said = 0
  else if (c.said == null) c.said = heard(w.run, c.title) < TWICE ? (heard(w.run, c.title, true), 1) : 0
}
export const moveName = (w) => {
  const c = w.player.call
  return c?.said && w.time - c.t < CALL_LIFE ? c : null
}
