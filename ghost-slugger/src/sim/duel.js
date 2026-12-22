// Boss counters use the floor, the projectile or the tell already on
// screen. An opening has room for one heavy cash-in, never one per hit.
import { clamp } from '../core/util.js'

export const COUNTERS = {
  ram: ['문짝 파괴', 'wood', '#ffa646'],
  battery: ['강속구 반사', 'iron', '#ff883d'],
  warrant: ['명부 봉인', 'paper', '#7ffce6'],
  moon: ['달빛 관통', 'petal', '#ff9acb'],
  magnet: ['갑옷 파괴', 'iron', '#fbc87b'],
  hunt: ['산왕 격추', 'stone', '#ffe082'],
}

const POST_INSET = 7
export const RAM_DEPTH = 13
export function placeTarget(w, e, m, lo, hi) {
  const mountain = m.id === 'hunt'
  const other = m.back === lo ? hi : lo
  const high = e.phase % 2 === 1
  const x = mountain
    ? clamp(w.midX + (w.player.x <= w.midX ? -1 : 1) * (e.phase === 2 ? 62 : 95), lo + 20, hi - 20)
    : other + (other === hi ? -POST_INSET : POST_INSET)
  const y = high ? w.floor[0] + 21 : w.floor[1] - 21
  m.target = { x, y, kind: mountain ? 'cairn' : 'post', r: mountain ? 35 : 23 }
}

export function nearTarget(target, x, y) {
  if (!target) return false
  return Math.hypot(target.x - x, (target.y - y) * 1.45) <= target.r
}

// The physical stop is seven units beyond the centre of the post.
// Predict that exact collision, then leave the aim fixed for the dash.
// The move enters step 1 one tick before it actually samples the player.
export function gateSignal(w, e) {
  const m = e?.mv,
    a = m?.target
  if (m?.id !== 'ram' || !a || a.broken || m.punish || e.dead || m.step > 2 || m.hit) return
  const p = w.player
  const locked = m.seen >= 1
  const y = locked ? e.y : p.y
  const wall = a.x + (a.x < w.midX ? -POST_INSET : POST_INSET)
  const lined = nearTarget(a, wall, y)
  let dir = 0
  if (!locked) {
    if (!lined) dir = Math.sign(a.y - p.y)
  } else if (Math.abs(p.y - y) <= RAM_DEPTH && (p.x - e.x) * e.dir >= -24) {
    // Leave on the near side if there's enough space for the player's feet.
    dir = Math.sign(p.y - y) || (y < (w.floor[0] + w.floor[1]) / 2 ? 1 : -1)
    const safe = y + dir * (RAM_DEPTH + 2)
    if (safe < w.floor[0] || safe > w.floor[1]) dir *= -1
  }
  const arrow = dir < 0 ? '↑' : '↓'
  const text = !locked ? (lined ? '줄 유지' : arrow + ' 문에 유도') : dir ? arrow + ' 피하기' : '반격 준비'
  return { locked, lined, dir, text }
}

export function crackTarget(w, e, m) {
  const a = m?.target
  if (!a || a.broken) return
  a.broken = true
  e.forceStagger = true
  w.addFx({
    type: 'shed',
    material: a.kind === 'post' ? 'wood' : 'stone',
    x: a.x,
    y: a.y,
    z: 36,
    last: true,
    life: 0.5,
    dir: -e.dir,
  })
  w.addFx({ type: 'crack', x: a.x, y: a.y, seed: w.fxr.next(), r: 36, life: 0.55 })
  w.sfx(a.kind === 'post' ? 'shatter' : 'rockfall')
  w.run.count(a.kind === 'post' ? 'gateCrash' : 'tigerCrash')
}

// The first fastball in rage invites a rally. A late contact
// outside that at-bat, a changeup or a pitch from another turn
// must never take over a new move.
export function startRally(w, s) {
  const e = s.from,
    m = e?.mv
  if (
    !s.backfire ||
    !s.first ||
    !m ||
    m !== s.atBat ||
    m.step > 3 ||
    m.punish ||
    m.rally ||
    e.st !== 'mv' ||
    e.dead ||
    e.phase < 2
  )
    return
  if (m.lane) m.lane.gone = true
  for (const f of w.fx) if (f.move === m && f.type === 'warn') f.t = f.life
  m.rally = { ball: s, step: 'in' }
  m.t = 0
  const speed = 391 / Math.max(1, Math.hypot(e.x - s.x, e.y - s.y))
  // A line drive at the pitcher. A bystander cannot draw this
  // pitch away from him after the runner commits to the swing.
  s.homing = 0
  s.vx = (e.x - s.x) * speed
  s.vy = (e.y - s.y) * speed
  s.pierce = 6
  w.run.count('pitchDuels')
}

export function meetReturn(w, e, s) {
  const m = e.mv,
    r = m?.rally
  if (!r || r.step !== 'in' || r.ball !== s || s.from !== e) return false
  r.step = 'wind'
  m.t = 0
  s.gone = true
  w.kick(e.dir, 4, 5)
  w.sfx('clank')
  w.hitstop = Math.max(w.hitstop, 6)
  w.addFx({ type: 'spark', x: s.x, y: s.y, z: s.z, dir: e.dir, color: '#ffdf6a', size: 18, life: 0.21 })
  return true
}

// Called before startFall clears the move, on the exact break frame.
export function opening(w, e) {
  const m = e.mv
  const read = e.forceStagger && m?.signature && COUNTERS[m.id]
  const extra = !!(m?.target?.broken || m?.rally?.won)
  const data =
    read ||
    COUNTERS[
      {
        jangseung: 'ram',
        dueok: 'battery',
        chasa: 'warrant',
        wolha: 'moon',
        bulgasari: 'magnet',
        heukbeom: 'hunt',
      }[e.type]
    ]
  e.opening = { cue: read ? m.id : null, extra, spent: false }
  // (floored by blows alone it gets up knowing the swing; countered, it does not)
  if (read) e.reads = 0
  if (!data) return
  const [name, material, color] = data
  w.addFx({
    type: 'shed',
    material,
    x: e.x,
    y: e.y,
    z: Math.min(77, e.def.h * 0.72),
    dir: Math.sign(e.x - w.player.x) || 1,
    life: 0.52,
    last: !!read,
  })
  w.run.count('knockdowns')
  if (!read) return
  w.run.count('read_' + m.id)
  // Cancels the second pitch while it is still in flight. Other enemies
  // and their attacks are independent of the pitcher's interruption.
  if (m.id === 'battery')
    for (const s of w.shots) if (s.from === e && s.owner === 'e' && s.backfire) s.gone = true
  if (m.id === 'magnet' && e.grow > 0) {
    e.grow--
    e.scale = 1 + e.grow * 0.08
  }
  if (m.id === 'warrant') for (const h of w.hazards) if (h.move === m && h.seal) h.gone = true
  w.spirit(extra ? 44 : 24)
  const p = w.player
  p.baseRun = Math.max(p.baseRun || 0, w.time + 1.32)
  p.call = { title: m.id === 'ram' && !extra ? '돌진 회피' : name, gold: true, t: w.time }
  w.addFx({ type: 'ring', x: e.x, y: e.y, z: 3, r: 72, flat: true, life: 0.38, color })
  w.sfx('accent')
  w.hitstop = Math.max(w.hitstop, 7)
}

export function strongResponse(info) {
  return (
    info.kind === 'charge' ||
    info.kind === 'throw' ||
    info.kind === 'fly' ||
    info.kind === 'reflect' ||
    info.counter ||
    info.returned ||
    info.atk?.drive ||
    info.spike ||
    (info.precise && info.fin) ||
    (info.kind === 'special' && info.twin)
  )
}

// A boss on its feet shrugs off what is not aimed (GUARD). Its own counter
// lays it open (READ): that window is where a boss fight is won. The front of
// a committed move turns the bat harder still (FRONT, a share of the guard);
// its back is open. A thrown item and a gold return land in full; the fire an
// item leaves behind burns like a charm's and only chips. After a blow that landed it stands and
// laughs with its guard down (GLOAT) until its next move: whoever was hit has a chance to hit back.
// On a READ and on a gloat an aimed blow (timed, charged, thrown, a counter) lands for AIMED, a
// loose one for less: the read's share there, the boss's own on a gloat, never more than on a READ.
export const GUARD = { guard: 0.4, back: 1.12, read: 1.4, aimed: 1.75, punish: 1.12, gloat: 1.2 }
const FRONT = { bat: 0.75, special: 0.85, fin: 0.95 }
// Per boss. The general guards less and a read pays half: knowing its trick
// helps without deciding the fight. The king's pay half too and he is up
// sooner, so the last fight is not over after two knockdowns.
// The general gloats widest. The king never lowers his guard.
const BOSS = {
  jangseung: { guard: 0.6, cash: 0.5, gloat: 1.4 },
  dueok: { gloat: 0.8 },
  heukbeom: { cash: 0.5, hold: 1.1, gloat: 0 },
}
// A CHARGE goes through a guard, so whoever only ever holds and lets go would need nothing else. A
// boss on its feet takes READS of them in a row and has then read the swing: the next it catches on
// its guard, it answers with its own move at once, and it no longer laughs (boss.js). Any other
// blow than a CHARGE or a jab makes it look elsewhere, and so does countering its big move. What it
// cannot help it does not catch: a blow on the floor, on a missed move, a COUNTER, a return, a DRIVE.
export const READS = 2
const CATCH = 0.3 // what a caught one is worth
export const hasRead = (e) => !!e.def?.boss && !e.dead && e.reads >= READS
// the steel of a swing it has read: the glint, the word, the bar under the batter (view/drive.js)
export const READ_C = '#a9ccff'
// what the batter is winding up would be caught: the boss it will land on has read it and is on its
// feet. A full SP bar makes it a DRIVE (player.js releaseDrive), which goes through.
export function wouldCatch(w, p) {
  const e = w.boss
  if (!e || !hasRead(e) || p.focus === 1 || !standing(e) || e.st === 'enter') return false
  const dx = e.x - p.x
  if (Math.abs(dx) > 140) return false
  // a swing with nobody in front turns round to the one behind
  return dx * p.dir > -20 || !w.enemies.some((o) => !o.dead && !o.ally && inFront(o, p))
}
const inFront = (o, p) => (o.x - p.x) * p.dir > 0 && Math.abs(o.x - p.x) < 80 && Math.abs(o.y - p.y) < 14
// on its feet with nothing open: the only time it can catch anything
export const standing = (e) => e.st !== 'stagger' && e.st !== 'grabbed' && !e.mv?.punish
const plainCharge = (info) =>
  info.kind === 'charge' && !info.counter && !info.returned && !info.atk?.drive && !info.drive
// a link of the string (j1, j2...), the one swing that costs nothing
const jab = (info) => info.kind === 'bat' && !info.fin && !info.precise && !!info.atk?.next
const other = (info, answer) =>
  !plainCharge(info) && (answer || info.kind === 'special' || (!info.proc && !jab(info)))
function readSwing(w, e) {
  e.reads = (e.reads || 0) + 1
  if (e.reads !== READS) return
  // it has seen enough: a glint at the eyes, and the laughing stops
  e.gloat = false
  w.addFx({
    type: 'ring',
    x: e.x,
    y: e.y,
    z: e.def.h * (e.scale || 1) - 8,
    r: 13,
    life: 0.3,
    color: READ_C,
  })
  w.sfx('clank', { gap: 0.2 })
}
function caught(w, e, info) {
  info.caught = true
  // no SWEET SPOT, no HOME RUN and no LIFE back for it, not even as the last blow
  info.crit = info.homer = info.precise = false
  if (e.st === 'move') e.moveCd = Math.min(e.moveCd, 0.1)
  const side = Math.sign(w.player.x - e.x) || e.dir
  w.addFx({
    type: 'spark',
    x: e.x + side * 20,
    y: e.y,
    z: 44,
    dir: side,
    size: 18,
    life: 0.18,
    color: READ_C,
  })
  w.pop(e.x, e.y - e.def.h * (e.scale || 1) - 8, 'CAUGHT', READ_C)
  w.run.count('readCatch')
}
export const guardOf = (e) => BOSS[e.type]?.guard ?? GUARD.guard
export const cashOf = (e) => BOSS[e.type]?.cash ?? 1
// what a loose swing is worth on a gloating boss; 0: this one never gloats
export const gloatOf = (e) => BOSS[e.type]?.gloat ?? GUARD.gloat
// seconds a countered boss stays down past a normal knockdown (boss.js READ_HOLD)
export const holdOf = (e, base) => BOSS[e.type]?.hold ?? base
// What a guarded hit looks and sounds like: a dull spark where the bat met it,
// a clank, and once a fight the word.
function guarded(w, e, color, gap) {
  if (e.guardAt && w.time - e.guardAt <= gap) return
  e.guardAt = w.time
  const side = Math.sign(w.player.x - e.x) || e.dir
  w.addFx({ type: 'spark', x: e.x + side * 20, y: e.y, z: 40, dir: side, size: 10, life: 0.13, color })
  w.sfx('clank', { gap })
  // (a bigger word up at the time: the next guarded swing says it)
  if (!e.guardTold) e.guardTold = !!w.pop(e.x, e.y - e.def.h * (e.scale || 1) - 8, 'GUARD', '#c9ced8')
}
// The first loose swing to find it gloating sparks bright and rings, where the guard would have
// clanked: nothing in the way.
function unguarded(w, e) {
  if (e.gloatHit) return
  e.gloatHit = true
  const side = Math.sign(w.player.x - e.x) || e.dir
  w.addFx({
    type: 'spark',
    x: e.x + side * 16,
    y: e.y,
    z: 46,
    dir: side,
    size: 17,
    life: 0.16,
    color: '#ffed7d',
  })
  w.sfx('accent')
}
export function duelDamage(w, e, info, dmg) {
  const m = e.mv
  // Gate damage is fixed after equipment multipliers.
  if (info.kind === 'gate') return info.dmg
  const answer = strongResponse(info)
  const aimed = answer || info.precise
  const down = e.st === 'stagger' || e.st === 'grabbed'
  // (a boss can only be thrown off the floor, and a SLAM is news to it all the same)
  if (e.reads && (!down || info.kind === 'throw') && other(info, answer)) e.reads = 0
  const window = e.opening
  if (down && window?.cue) dmg *= aimed ? GUARD.aimed : GUARD.read
  if (down && window && !window.spent && answer) {
    window.spent = true
    const precision = !!(info.crit || info.kind === 'throw' || info.twin || info.returned)
    // A fixed slice of this boss only, after all equipment multipliers.
    const cut = (window.extra ? 0.24 : window.cue ? 0.18 : 0.07) * (precision ? 1 : 0.62) * cashOf(e)
    w.run.count('punishes')
    w.sfx('crack')
    w.addFx({ type: 'ring', x: e.x, y: e.y, z: 24, r: 40, life: 0.23, color: '#ffed7d' })
    w.hitstop = Math.max(w.hitstop, 9)
    return dmg + Math.round(e.max * cut)
  }
  if (down) return dmg
  if (m?.punish) return dmg * (answer ? 1.48 : GUARD.punish)
  const full = aimed || info.kind === 'item' || info.goldBall
  const direct = info.kind === 'bat' || info.kind === 'air' || info.kind === 'special'
  const charge = plainCharge(info)
  if (e.gloat && !m) {
    if (charge) readSwing(w, e)
    if (full) return dmg * Math.max(aimed ? GUARD.aimed : 1, gloatOf(e))
    if (direct) unguarded(w, e)
    return dmg * gloatOf(e)
  }
  if (charge) {
    if (hasRead(e)) {
      caught(w, e, info)
      return dmg * CATCH
    }
    readSwing(w, e)
    return dmg
  }
  if (full) return dmg
  const front = (w.player.x - e.x) * e.dir >= -6
  if (m && direct && !front) return dmg * GUARD.back
  const guard = guardOf(e)
  if (m && direct && front && (m.signature || m.rush || m.strike)) {
    guarded(w, e, '#8ab4fa', 0.2)
    return dmg * guard * (info.kind === 'special' ? FRONT.special : info.fin ? FRONT.fin : FRONT.bat)
  }
  // charm effects and loose swings only chip a boss on its feet
  if (direct) guarded(w, e, '#a4a8b4', 0.5)
  return dmg * guard
}

// The last shadow fixes its lane one beat before the king locks his
// landing. Before then, pointing at the stones invites a hit.
export const lastShadow = (e) => e.mv.step >= 2 * e.phase

// The words for a boss's own move beside its name (view/hudplan.js duelLine): the button's
// verb as HOW TO PLAY says it, after a short noun where the thing to hit needs one, and an arrow
// for the way to go where the move has one: { text, arrow }. text '' leaves the move's name alone.
export function duelCue(foe, w) {
  const m = foe.mv,
    p = w?.player
  // the way to a row (up or down) or along the street (left or right), from where she stands
  const row = (y) => (p && Math.abs(y - p.y) > 6 ? (y < p.y ? '↑' : '↓') : null)
  const along = (x) => (p ? (x < p.x ? '←' : '→') : null)
  if (m?.id === 'ram') {
    // line him up with the post, then step out of his row: one call whose arrow follows the side
    const gate = w && gateSignal(w, foe)
    return gate?.dir ? { text: 'MOVE', arrow: gate.dir < 0 ? '↑' : '↓' } : { text: '' }
  }
  if (m?.id === 'warrant') {
    // lead the last seal under him, then step off it
    if (m.latest && Math.abs(m.latest.x - foe.x) < 30 && Math.abs(m.latest.y - foe.y) < 14)
      return { text: 'MOVE ↑↓' }
    return p && Math.abs(foe.x - p.x) <= 50 ? { text: '' } : { text: 'RUN', arrow: along(foe.x) }
  }
  if (m?.id === 'moon') {
    // the gold petal on its way back is the news; out of the gap, the way to it
    if (m.wall?.returning) return { text: '' }
    const to = m.safe != null && row(m.safe)
    if (to) return { text: 'MOVE', arrow: to }
    return { text: m.step % 2 ? '금빛 꽃  ·  RETURN' : '' }
  }
  if (m?.id === 'magnet') return { text: '고철  ·  ATTACK' }
  if (m?.id === 'hunt') {
    if (m.mark) return { text: w?.b?.perfectWin === 0 ? 'DODGE' : 'JUST DODGE' }
    if (!lastShadow(foe)) return { text: 'MOVE ↑↓' }
    // the last shadow has its lane: onto the cairn, so his landing breaks it
    const a = m.target
    if (!a || !p || nearTarget(a, p.x, p.y)) return { text: '' }
    const dx = a.x - p.x,
      dy = (a.y - p.y) * 1.45
    return { text: '돌탑  ·  MOVE', arrow: Math.abs(dx) > Math.abs(dy) ? along(a.x) : dy < 0 ? '↑' : '↓' }
  }
  if (m?.rally) return { text: 'RETURN' }
  if (m?.id === 'battery' && foe.phase > 1)
    return { text: m.step === 3 || m.step === 4 ? '느린 공  ·  LATE' : '빠른 공  ·  RETURN' }
  if (m?.id === 'battery') return { text: 'RETURN' }
}
