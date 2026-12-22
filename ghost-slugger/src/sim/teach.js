// What a new profile meets, and when. The street teaches by putting a thing in front of the
// player; a line of text comes last, one at a time, and only while nobody is swinging at her.
// Every rule that decides it lives in the tables below.

import { incomingGong } from './folk.js'
import { SP_UNIT } from '../data/spirit.js'
import { stripBusy as hudBusy, stripShows, shownReceipt, isDuel } from '../view/hudplan.js'

// One row per night of a fresh profile (row 0 is its first run). A key left out is the full
// game. A run without a row gets everything: DAILY, GATE, a profile past these nights, an old
// save with three runs or more, and the sims and tests that build a Run themselves.
//   fork     first district (STAGE index) with the alley fork
//   ball     first district where the returning ball serves
//   staged   how many serves wait for their moment (the street quiet round her, a body on screen
//            to hit back at) and play slow, until one return lands; 'unreturned' gives a
//            profile that never hit one back the same, any other gets none
//   thief    the yagwang on the upper road
//   lessons  first district that may show a combo-branch lesson
// The combo string itself has no line: a newcomer mashes the first pack anyway, and the opener
// lines that pack up so the third hit or the CHARGE drives one body through the rest.
export const NIGHT_GATES = [
  { fork: 1, ball: 1, staged: 2, thief: false, lessons: 1 },
  { staged: 'unreturned', thief: false },
]
const STAGED_SERVES = 2

// The night this run is for a profile, or null for the full game.
export function nightFor(save, o = {}) {
  if (o.daily || o.gate) return null
  const n = save?.runs || 0
  const row = NIGHT_GATES[n]
  if (!row) return null
  const night = { n: n + 1, ...row }
  if (night.staged === 'unreturned') night.staged = save.book?.return > 0 ? 0 : STAGED_SERVES
  return night
}
export const forkOpen = (run, stage = run.stage) => stage >= (run.night?.fork ?? 0)
export const ballOpen = (run, stage = run.stage) => stage >= (run.night?.ball ?? 0)
export const thiefOpen = (run) => run.night?.thief !== false
// the next serve waits for its moment: no return yet tonight, and staged serves left
export const stagedServe = (run) =>
  !(run.tally.returns > 0) && (run.tally.staged || 0) < (run.night?.staged || 0)

// Nobody within reach: no live body inside r px along the street (`across` px across it), no
// enemy shot in the air. A lesson shows here, and a staged serve leaves the bat here.
export function clearAround(w, r, across = 48) {
  const p = w.player
  for (const e of w.enemies)
    if (!e.dead && !e.ally && !e.gone && Math.abs(e.x - p.x) < r && Math.abs(e.y - p.y) < across) return false
  return !w.shots.some((s) => s.owner === 'e' && !s.gone && Math.abs(s.x - p.x) < r + 40)
}

// The spacing of new lines.
//   gap     seconds from one line read to the next new line
//   soon    the gap for a rookie's DODGE (hit twice and never rolled) and SPECIAL (the bar is full)
//   show    seconds a line is on screen in all; hidden time (the strip, a banner) does not count
//   read    seconds on screen before a line counts as taught (and takes its district and gap)
//   hold    a line hidden longer than this is dropped; unread, it is as if it never came up
//   lull    px: nobody this close when a line comes up
//   settle  seconds of a quiet strip before a new line
//   crowd   seconds of a full SPECIAL bar before its line stops waiting for that lull
export const TEACH = { gap: 60, soon: 10, show: 4.4, read: 1.5, hold: 10, lull: 120, settle: 0.5, crowd: 5 }
// A move used this many times in a run is taught without its line.
const USED = 3

// Combo branches: at most one per district, taken in this order across nights until each one
// has been read or used USED times in a run. The full list stays in HOW TO PLAY. `tally`
// retires a lesson for the rest of the run the moment the run shows the move; `group` maps the
// lessons an older profile already saw.
// k: button labels { a, b, c }; fwd/back: the arrows toward and away from where she faces.
export const LESSONS = [
  { id: 'launch', group: 'bat', tally: ['launches'], line: (k) => 'LAUNCH   ' + k.a + ' ▶ ↑+' + k.a },
  {
    id: 'chase',
    group: 'bat',
    tally: ['spikes'],
    line: (k) => 'AIR CHASE   ↑+' + k.a + ' ▶ ' + k.a + ' ▶ ' + k.a,
  },
  { id: 'sweep', group: 'bat', tally: ['sweeps'], line: (k) => 'SWEEP   ' + k.a + ' ▶ ↓+' + k.a },
  {
    id: 'bank',
    group: 'weave',
    tally: ['bank'],
    line: (k) => 'SIDESTEP   ' + k.a + ' ▶ ↓+' + k.c + ' ▶ ' + k.a,
  },
  {
    id: 'pivot',
    group: 'weave',
    tally: ['pivot'],
    line: (k) => 'PIVOT   ' + k.a + ' ▶ ' + k.c + ' ▶ ' + k.a + ' ON GOLD',
  },
  { id: 'hook', group: 'rally', tally: ['hooks'], line: (k) => 'HOOK   ' + k.a + ' ▶ ' + k.back + '+' + k.a },
  { id: 'vault', group: 'rally', tally: ['vaults'], line: (k) => 'VAULT   ' + k.a + ' ▶ ' + k.b },
  {
    id: 'volley',
    group: 'rally',
    tally: ['volleys'],
    line: (k) => 'VOLLEY   ↑+' + k.a + ' ▶ ' + k.a + ' ▶ ↑+' + k.a,
  },
  {
    id: 'reentry',
    group: 'weave',
    tally: ['reentry'],
    line: (k) => 'BACK RUSH   ' + k.a + ' ▶ ' + k.back + '+' + k.c + ' ▶ ' + k.a,
  },
  {
    id: 'rebat',
    group: 'rally',
    tally: ['rebats'],
    line: (k) => 'GROUNDER   ↑+' + k.a + ' ▶ ↓+' + k.a + ' ▶ ' + k.a,
  },
  {
    id: 'drive',
    group: 'bat',
    tally: ['comet', 'doublecut', 'ribbon', 'ram'],
    ready: (p) => p.sp >= 100,
    line: (k) => 'DRIVE   HOLD ' + k.a + ' ▶ RELEASE ON PURPLE  ·  SP -1',
  },
]
// A batter's own move goes first, on the first night it can be taught with that batter.
export const SIGNATURES = {
  sori: { tally: ['echoHits'], line: (k) => 'ECHO   ' + k.a + ' ▶ ' + k.a + ' ON GOLD' },
  gangsoe: { tally: ['ssireum'], line: (k) => 'SUPLEX   ' + k.a + ' ▶ ' + k.fwd + '+' + k.a + ' ▶ ↓+' + k.a },
}
const LEGACY = { bat: 'seenBatTips', rally: 'seenRallies', weave: 'seenWeaves' }
const lessonById = Object.fromEntries(LESSONS.map((l) => [l.id, l]))
const sigId = (char) => 'sig.' + char
function lessonDef(id) {
  if (id.startsWith('sig.')) {
    const char = id.slice(4),
      s = SIGNATURES[char]
    // only for the batter it belongs to: a CONTINUE can change hands
    return s && { id, ...s, ready: (p, run) => run.char === char }
  }
  return lessonById[id]
}
// what this profile has still to see, in order
export function pendingLessons(save, char) {
  const taught = save.taught || {}
  const list = []
  if (SIGNATURES[char] && !taught[sigId(char)] && !save.signatures?.[char]) list.push(sigId(char))
  for (const l of LESSONS) if (!taught[l.id] && !save[LEGACY[l.group]]) list.push(l.id)
  return list
}

// Lines read once per profile (bankLessons), not once a night: a rookie's CHARGE and SPECIAL, and
// what a glowing ghost is for (sim/loaded.js), which an older profile has not met either.
const BASICS = ['charge', 'special', 'loaded']

// newRun: which night this is, and what it may teach. DAILY teaches nothing.
export function setupNight(run, save, o = {}) {
  const night = nightFor(save, o)
  if (night) run.night = night
  run.lessons = o.daily ? [] : pendingLessons(save, run.char)
  run.lessonFrom = night?.lessons ?? 0
  if (!o.daily) {
    run.told = toldOf(save)
    run.basics = Object.fromEntries(BASICS.filter((id) => save.taught?.[id]).map((id) => [id, 1]))
  }
  return run
}

// ---- a set piece's line (the receipt under the street's name) ----
// A set piece names its trick once per profile, in every run a profile plays (GATE too). After
// that it runs without words: the thing in the street is the cue, as on the cabinets.
// - A line counts as told once the strip has drawn it for TEACH.read seconds (learn). One cut
//   off before that comes back at the next meeting. Loot landing on top does not cut it: loot
//   pops in the kit slot and the line keeps the strip (view/hudplan.js shownReceipt).
// - One line at a time: a line still up and unread holds the next one back, except in the frame
//   they both come up, where the last one set up takes the strip as before (the room's event
//   over its device, the field over both).
// - On the first nights a line also waits its turn like a lesson: one per district, nothing new
//   within TEACH.gap of the last line read and never over a tip, or the set piece runs silent
//   this time.
// - A run with no profile behind it (DAILY, the sims and tests that build a Run themselves) says
//   every line every time.
// The ids are banked in save.taught as 'how.<id>'.
const HOW = 'how.'
const toldOf = (save) =>
  Object.fromEntries(
    Object.keys(save.taught || {})
      .filter((k) => k.startsWith(HOW))
      .map((k) => [k.slice(HOW.length), 1])
  )
const unread = (w, r) => r?.how && !w.run.told?.[r.how] && w.time - r.t < (r.life ?? 2.8)
export function setPieceLine(w, id, receipt) {
  const run = w.run,
    told = run.told
  if (told && !run.demo) {
    if (told[id]) return null
    const up = shownReceipt(w)
    if (up?.t !== w.time && unread(w, up)) return null
    if (run.night) {
      const l = lesson(run),
        now = l.clock || 0
      const recent = (t) => t != null && now - t < TEACH.gap
      if (l.on || l.howIn === w.stage || recent(l.lastNew) || recent(l.lastHow)) return null
    }
    receipt.how = id
    w.belt.howLine = receipt
  }
  w.belt.receipt = receipt
  return receipt
}
// learn: the strip drew the line this frame. TEACH.read seconds of it and the set piece is told;
// on the first nights it takes its district and starts the set-piece gap (lastHow, which holds
// the next set piece and combo lesson but not a rookie's CHARGE, DODGE or JUST HIT).
function readSetPiece(w, l) {
  const r = w.belt?.howLine
  if (!w.run.told || !unread(w, r) || !stripShows(w, r)) return
  // frames drawn
  r.drawn = (r.drawn || 0) + 1
  if (r.drawn < TEACH.read * 60) return
  w.run.told[r.how] = 1
  if (!w.run.night) return
  l.lastHow = l.clock
  l.howIn = w.stage
}
// A lesson read on screen, or a move the run used USED times, is taught for good (flow.js banks
// it between stages). One stray ↑+Z is not the move learned.
export function bankLessons(save, run) {
  if (!run || run.demo || run.daily) return false
  const l = run.lesson || {}
  const taught = (save.taught ??= {})
  let changed = false
  for (const id of run.lessons || []) {
    const def = lessonDef(id)
    if (taught[id] || !def) continue
    if (l.shown?.[id] != null || def.tally.some((k) => run.tally[k] >= USED)) {
      taught[id] = 1
      changed = true
    }
  }
  for (const id of BASICS)
    if (!taught[id] && l.shown?.[id] != null) {
      taught[id] = 1
      changed = true
    }
  for (const id in run.told || {})
    if (!taught[HOW + id]) {
      taught[HOW + id] = 1
      changed = true
    }
  return changed
}

// ---- the fight's single tip line (scenes/fight.js draws it) ----
// run.lesson keeps the clock and what the player has shown she can do, across rooms and a resume.
export const lesson = (run) => (run.lesson ??= {})
export function learn(w) {
  const run = w.run,
    l = lesson(run),
    p = w.player
  l.clock = (l.clock || 0) + 1 / 60
  if (w.stats.sweetHomer || w.sweetAt != null) l.sweet = true
  if (w.stats.homer || run.homers) l.homer = true
  if (w.stats.reflect) l.reflect = true
  if (p.st === 'dodge') l.dodge = true
  // in the air as the quake lands
  if (p.z > 0 && w.hazards.some((h) => h.kind === 'quakeTell' && h.life > h.t && h.life - h.t < 0.1))
    l.jump = true
  const hurt = p.st === 'hurt' || p.st === 'knock'
  if (hurt && !l.reeling) l.hurts = (l.hurts || 0) + 1
  l.reeling = hurt
  // since when the SPECIAL bar has been full
  l.full = p.sp >= SP_UNIT ? (l.full ?? l.clock) : null
  // the ball's strip cue counts as a new line the first time it shows
  if (w.belt?.orb && l.shown?.ball == null) mark(l, 'ball')
  readSetPiece(w, l)
}
function mark(l, id, stage) {
  ;(l.shown ??= {})[id] = l.clock
  l.lastNew = l.clock
  if (stage != null && lessonDef(id)) (l.district ??= {})[stage] = id
}
// The HUD strip already says something (view/hudplan.js stripBusy: WARNING, a wind-up on screen,
// a receipt that is not loot) or the street has its own call up: the tip waits.
export function stripBusy(w) {
  const b = w.belt
  if (!b) return false
  return !!(
    hudBusy(w) ||
    b.warning > 0 ||
    b.nextReceipt ||
    b.fork ||
    b.hunt?.until ||
    b.orb ||
    w.time - b.coinAt < 1.4 ||
    (w.trial && !w.trial.won) ||
    w.shots.some((s) => s.kind === 'yagwang' && !s.gone) ||
    (!w.run.tally.gongReturns && incomingGong(w))
  )
}
// The one line to show this frame, or null. k: button labels { a, b, c }. o.sweet(p): a release
// now lands the SWEET SPOT; o.held: another plate has the spot (only the escape prompt cuts in).
// Order: an escape prompt, a threat, the line already up, live CHARGE feedback, then one new
// line when the street is quiet and the last line read is a minute old.
// A line hidden by the strip, a banner or a toast waits (its time stops) and comes back; only
// the frames it is drawn count, so a line cut off on its first frame is not taught.
export function teachTip(w, k, o = {}) {
  const run = w.run,
    p = w.player,
    sweet = o.sweet || (() => false)
  if (p.st === 'clinch' && p.t < 0.34)
    return {
      id: 'clinch',
      text: k.b === 'JUMP' ? 'JUMP!' : k.b + '  JUMP!',
      tone: 'cyan',
      fill: 1 - p.t / 0.34,
    }
  if (o.held || !['fight', 'go'].includes(w.phase) || p.dying || run.demo) return null
  const l = lesson(run)
  const rookie = run.rookie && !run.gate
  const keys = { ...k, fwd: p.dir > 0 ? '→' : '←', back: p.dir > 0 ? '←' : '→' }
  // the HUD strip saying something hides the line (one instruction on screen at a time)
  if (stripBusy(w)) {
    l.busyAt = l.clock
    return null
  }
  // a threat on screen goes first (a rookie's); on the street the boss slot names the stomp with
  // the key and JUMP instead ('발구르기  ·  X JUMP', view/hudplan.js duelLine), so the two never
  // say it at once
  if (
    rookie &&
    !l.jump &&
    w.boss &&
    !isDuel(w) &&
    w.hazards.some((h) => h.kind === 'quakeTell' && h.life > h.t)
  )
    return { id: 'jump', text: k.b === 'JUMP' ? 'JUMP!' : k.b + '  JUMP!', tone: 'cyan' }
  const on = l.on
  if (on) {
    const done = retired(w, on.id)
    if (!done && on.vis < TEACH.show && l.clock - on.seen <= TEACH.hold) return showLine(w, l, keys, sweet)
    // used while it was up: that is the lesson taken, read or not
    if (done && on.vis > 0 && l.shown?.[on.id] == null) mark(l, on.id, w.stage)
    l.on = null
  }
  // live feedback on a CHARGE the line has already asked for
  if (rookie && !run.stage && l.shown?.charge != null && !retired(w, 'charge') && p.st === 'charge')
    return p.focus > 0 ? null : lineOf(w, 'charge', keys, sweet)
  const since = l.lastNew == null ? Infinity : l.clock - l.lastNew
  if (since < TEACH.soon) return null
  if (l.busyAt != null && l.clock - l.busyAt < TEACH.settle) return null
  const next = nextLine(w, l, rookie)
  // these answer something happening now, so they do not wait out the minute
  if (!next || (since < TEACH.gap && !['dodge', 'special', 'loaded'].includes(next))) return null
  // a set piece's line read a moment ago holds a combo lesson, not a rookie's survival line
  if (lessonDef(next) && l.lastHow != null && l.clock - l.lastHow < TEACH.gap) return null
  // a reflectable shot is the lesson, and so is a ghost that glows; the opening three stand in a
  // row for the CHARGE, and a crowd that never thins is what the SPECIAL is for; everything else
  // waits for an open street
  const crowded = next === 'special' && l.clock - l.full > TEACH.crowd
  if (next !== 'reflect' && next !== 'loaded' && !crowded && !opening(w) && !clearAround(w, TEACH.lull))
    return null
  l.on = { id: next, vis: 0, seen: l.clock, sent: run.tally.sent || 0 }
  return showLine(w, l, keys, sweet)
}
// Draw the line up and count the frame; READ seconds on screen make it taught.
function showLine(w, l, k, sweet) {
  const on = l.on
  if (on.at !== l.clock) {
    on.at = l.clock
    on.vis += 1 / 60
    if (on.vis >= TEACH.read && l.shown?.[on.id] == null) mark(l, on.id, w.stage)
  }
  on.seen = l.clock
  return lineOf(w, on.id, k, sweet)
}
// the first pack of the night walks in and lines up for a line drive (sim/street.js opener)
const opening = (w) => w.room.opener && w.wave === 0 && w.phaseT < 3
const known = (run, l, id) => l.shown?.[id] != null || !!run.basics?.[id]
// what may start now, in priority order
function nextLine(w, l, rookie) {
  const run = w.run,
    p = w.player,
    b = w.belt,
    shown = l.shown || {}
  if (rookie && !run.stage && !known(run, l, 'charge') && !l.sweet && !l.homer && !w.boss) return 'charge'
  if (rookie && run.stage <= 1 && shown.dodge == null && !l.dodge && l.hurts >= 2) return 'dodge'
  if (
    rookie &&
    !known(run, l, 'special') &&
    !retired(w, 'special') &&
    p.sp >= SP_UNIT &&
    w.phase === 'fight' &&
    w.enemies.some((e) => !e.dead && !e.ally && w.onScreen(e.x, 12))
  )
    return 'special'
  if (
    rookie &&
    shown.reflect == null &&
    !l.reflect &&
    ballOpen(run, w.stage) &&
    run.stage > 0 &&
    w.shots.some((s) => s.owner !== 'p' && s.reflect && !s.gone)
  )
    return 'reflect'
  // a charm has just lit one, on any profile that has not read this yet. One already sent off does
  // not hold it back: the first is mostly the next jab of a string, and nobody meant it.
  if (
    run.basics &&
    !run.basics.loaded &&
    shown.loaded == null &&
    w.enemies.some((e) => e.loaded && !e.dead && w.onScreen(e.x, 12))
  )
    return 'loaded'
  // one combo branch per district, never in its first block or during a set piece
  if (!b || w.arena || w.boss || b.index < 1 || w.stage < (run.lessonFrom ?? 0)) return null
  if (l.district?.[w.stage] || b.fork || b.orb || b.hunt) return null
  for (const id of run.lessons || []) {
    const def = lessonDef(id)
    if (!def || shown[id] != null || def.tally.some((t) => run.tally[t] > 0)) continue
    if (def.ready && !def.ready(p, run)) continue
    return id
  }
  return null
}
function retired(w, id) {
  const run = w.run,
    l = lesson(run)
  const def = lessonDef(id)
  if (def) return def.tally.some((t) => run.tally[t] > 0)
  if (id === 'charge') return l.sweet || l.homer
  if (id === 'dodge') return l.dodge
  if (id === 'reflect') return l.reflect
  if (id === 'special') return run.tally.spells > 0 || run.tally.greatSpells > 0
  // two sent off since the line came up: the first is mostly a jab already on its way
  if (id === 'loaded') return l.shown?.loaded != null && run.tally.sent >= (l.on?.sent || 0) + 2
  return false
}
function lineOf(w, id, k, sweet) {
  const def = lessonDef(id)
  if (def) {
    // the tone alternates down the list, as the HOW TO PLAY rows do
    const i = (w.run.lessons || []).indexOf(id)
    return { id, text: def.line(k), tone: i % 2 ? 'gold' : 'cyan' }
  }
  if (id === 'charge') {
    // one line for the whole lesson: the bar fills to the flash, and the flash turns it gold
    const p = w.player,
      text = 'HOLD ' + k.a + '  ·  RELEASE ON FLASH'
    if (p.st !== 'charge') return { id, text, tone: 'gold' }
    const fill = Math.min(1, p.charge / 0.8)
    return { id, text, fill, tone: p.chargeLvl < 2 ? 'cream' : sweet(p) ? 'gold' : 'cyan' }
  }
  if (id === 'dodge') return { id, text: k.c === 'DODGE' ? 'DODGE' : k.c + '  DODGE', tone: 'cyan' }
  if (id === 'reflect') return { id, text: k.a + '  JUST HIT', tone: 'cyan' }
  if (id === 'special') return { id, text: k.d + '  SPECIAL', tone: 'cyan' }
  if (id === 'loaded') return { id, text: '빛나면 날려라', tone: 'cyan' }
  return null
}
