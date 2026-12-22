// What the fight HUD shows this frame, worked out without drawing: the widget list, the two
// lines in the top bar's middle and the short pops in the kit slot. view/hud.js draws from it,
// and the tests read it in node. View only: nothing here writes to the run or the world.
import { PLAYS } from '../sim/showdowns.js'
import { duelCue, hasRead, standing } from '../sim/duel.js'
import { ACTS } from '../data/passages.js'
import { CHARMS, DUOS } from '../data/charms.js'
import { RELICS } from '../data/relics.js'
import { SEAMS, SEAM_IDS } from '../data/seams.js'
import { moveName } from '../sim/words.js'

// The top line stands on the life bar: an 'm' glyph's last row is NAME_Y + 10 and the bar's ink
// rim starts two rows over BAR_Y, so a name one pixel lower loses its feet.
export const NAME_Y = -1
export const BAR_Y = 12

// run.hud = { ball: false } hides one widget until it has been taught; a run without the field
// (every old save) shows them all
export const HUD_KEYS = ['score', 'sp', 'ball', 'dodge', 'strip', 'enemy', 'hits', 'kit', 'clock']
export const hudOn = (run, key) => !run?.hud || run.hud[key] !== false

// ---------- the enemy slot ----------
// A boss or a bounty holds it for the whole fight; otherwise it is the last foe you hit, for a
// moment. Worked out from w alone, so the HUD and the floating words read the same slot.
export function slotOf(w) {
  const boss = w.boss
  // (on the street its slot stays up to STAGE CLEAR: the body is still blowing apart, sim/boss.js)
  if (boss && (!boss.dead || w.belt || boss.t < 1.5) && w.phase !== 'intro') {
    const fuse = boss.rule === 'fuse'
    // The notches are the actual enrage thresholds (sim/boss.js).
    const phases = boss.def.ai === 'heukbeom' ? [fuse ? 0.75 : 0.62, fuse ? 0.4 : 0.3] : [fuse ? 0.7 : 0.5]
    const sig = !!(w.belt && boss.mv?.signature && !boss.mv.punish)
    return {
      e: boss,
      big: true,
      name: boss.def.en,
      sub: sig ? PLAYS[boss.type][1] : boss.def.title,
      gold: sig,
      phases,
      rate: 0.005,
    }
  }
  // an ELITE room's bounty or the stage's MID BOSS, while it stands
  const foe = w.foe
  if (foe && !foe.dead && foe.st !== 'enter')
    return {
      e: foe,
      big: true,
      name: foe.bounty.en,
      sub: (foe.mid ? 'MID BOSS  ' : 'BOUNTY  ') + foe.bounty.kr,
      mid: !!foe.mid,
      rate: 0.007,
    }
  const tg = w.target
  // only while there is a fight on: a name left over from the last wave means nothing on GO
  if (
    w.phase !== 'fight' ||
    w.trans ||
    !tg ||
    w.time - w.targetT >= 2.2 ||
    (tg.dead && w.time - w.targetT >= 0.5)
  )
    return null
  return {
    e: tg,
    name: tg.def.en,
    affixes: tg.affix?.size ? [...tg.affix] : null,
    sub: tg.elite ? 'ELITE' : '',
    hot: !!(tg.elite || tg.affix?.size),
    rate: 0.012,
  }
}
// a boss or a bounty on the street takes the right half of the top bar
export const isDuel = (w, sl = slotOf(w)) => !!(w.belt && sl?.big)

// ---------- the strip: the top bar's middle ----------
// Row one is the street's name and holds still. Row two is one line at most, in this order:
// the boss WARNING, an enemy's wind-up (danger beats everything the ball says), the ball's own
// call, a footwork hint, then the landing's objective or a hint the street put up. Loot, coins
// and the like never take it: they pop in the kit slot instead.
// A short noun and the button's verb, in the words of HOW TO PLAY.
const DANGER = {
  parry: (hit) => 'COUNTER  ·  STAND STILL, ' + hit + ' ON ★',
  pike: (hit, w) => (w.run.tally.spearReturns ? null : '창  ·  STAND STILL, ' + hit + ' ON ★'),
  kite: (hit) => '얼레  ·  MOVE ↑↓  ' + hit,
  cleave: () => '칼질  ·  MOVE ↑↓',
  top: (hit) => '팽이  ·  RETURN  ' + hit,
  pestle: () => '토끼  ·  LAUNCH',
}
// foes on screen winding up a move that has an answer
const tells = (w) =>
  w.phase === 'fight'
    ? w.enemies.filter((e) => !e.dead && e.st === 'tell' && DANGER[e.kind] && w.onScreen(e.x, 0))
    : []
// One of them is up: the ball's call and the footwork hint stay off the strip until it is over.
export const tellUp = (w) => tells(w).length > 0
// Each kind is named on every wind-up until the batter has answered DANGER_LEARN of them: come
// through unhurt while in its reach, or hit the foe before it lands. From then on the red tell
// itself is the warning, as on the cabinets. A hit taken never counts, and neither does a wind-up
// across the screen, so a player who keeps eating it keeps being told. The pike also goes quiet
// once the run has turned a spear back (the sim's own tally). View only: the count sits beside
// the run, is read once a frame, and starts over on a reload.
export const DANGER_LEARN = 2
// run -> { n: answers by kind, live: enemy -> { w, hp, hurt, near, foe }, moves: the boss slot's }
const LEARNT = new WeakMap()
const REACH_X = 120,
  REACH_Y = 24
function stateOf(run) {
  let s = LEARNT.get(run)
  if (!s) LEARNT.set(run, (s = { n: {}, live: new Map(), at: -1 }))
  return s
}
function learn(w) {
  const s = stateOf(w.run)
  // once a frame, however many callers ask
  if (s.at === w.time && s.w === w) return s
  s.at = w.time
  s.w = w
  const p = w.player
  const hp = p.hp
  for (const [e, v] of s.live) {
    if (v.w !== w) {
      s.live.delete(e)
      continue
    }
    if (hp < v.hp) v.hurt = true
    v.hp = hp
    // in its reach, or the foe was hit before it could land
    if ((Math.abs(e.x - p.x) < REACH_X && Math.abs(e.y - p.y) < REACH_Y) || e.hp < v.foe) v.near = true
    if (!e.dead && (e.st === 'tell' || e.st === 'act')) continue
    if (!v.hurt && v.near) s.n[e.kind] = (s.n[e.kind] || 0) + 1
    s.live.delete(e)
  }
  for (const e of tells(w)) if (!s.live.has(e)) s.live.set(e, { w, hp, hurt: false, near: false, foe: e.hp })
  return s
}
// the first wind-up on screen that still has words
export function dangerCue(w, hit) {
  const s = learn(w)
  for (const e of tells(w)) {
    if ((s.n[e.kind] || 0) >= DANGER_LEARN) continue
    const line = DANGER[e.kind](hit, w)
    if (line) return line
  }
}

// ---------- the boss slot's call: the words beside a boss or a bounty's name ----------
// A move is named, with its answer, until the batter has answered DANGER_LEARN of it in the run,
// as on the street. Answered is the sim's own test for a move that missed (sim/boss.js gives a
// boss a breath after a move only when w.stats.hurt rose past m.hurt0): the move ran out or was
// broken with no hit on her, and nothing hit her in the GRACE seconds after either, so a shock wave
// or a shot still out there counts against it. A move she keeps eating keeps its name, and one
// that lands after it was learned is named again from the next time. After that the slot is the
// name alone. Two timing calls stay on every time, fixed, in the words of HOW TO: WARNING, and GRAB /
// CHARGE while he is down with the heavy cash-in unspent (a throw takes all of it). The recovery
// after a move has no words: it comes after every move, too short to read and act on, and the
// pose is the call, as on the cabinets.
const GRACE = 1
const AWAY = 'away',
  PAST = 'past'
// [the move's name, the button's verb]; AWAY and PAST are MOVE with the arrow worked out each frame
const MOVES = {
  punch: ['주먹', AWAY],
  stomp: ['발구르기', 'JUMP'],
  charge: ['돌진', 'MOVE ↑↓'],
  club: ['몽둥이 3연타'],
  tackle: ['몸통 박치기'],
  leap: ['내려찍기'],
  fire: ['불꽃 투구'],
  rope: ['포박', 'MOVE ↑↓'],
  volley: ['귀불', 'RETURN'],
  blink: ['순간 이동'],
  slash: ['그림자 베기'],
  fan: ['꽃잎', 'RETURN'],
  curtain: ['장막', 'MOVE ↑↓'],
  pillars: ['불기둥'],
  slap: ['부채치기'],
  swipe: ['강철 손톱'],
  roll: ['구르기'],
  pound: ['철퇴', 'JUMP'],
  eat: ['먹이', 'ATTACK'],
  scrap: ['고철 낙하'],
  claw: ['연속 할퀴기'],
  rush: ['맹호 돌진'],
  pounce: ['덮치기'],
  roar: ['포효', 'JUMP'],
}
// a bounty's signature, by its id
const SIGS = {
  rush: ['돌진', 'MOVE ↑↓'],
  fan: ['탄막', 'RETURN'],
  spin: ['회전', AWAY],
  dash: ['연속 돌진', 'DODGE'],
  flurry: ['연타', AWAY],
  quake: ['충격파', 'JUMP'],
  howl: ['울음', '무리 가속'],
  lash: ['사슬 2연타', 'JUMP'],
  leap: ['도약 3회', 'MOVE ↑↓'],
  wall: ['방패', PAST],
}
// the move a foe is in, and its key in the run's count: a boss's own moves by boss, as two bosses
// share a move id (the fire, the blink) but not its shape
function duelMove(foe) {
  if (foe.mv) return [foe.mv, foe.mv.signature ? 'sig:' + foe.mv.id : 'mv:' + foe.type + ':' + foe.mv.id]
  if (foe.st === 'sig' && foe.sig) return [foe.sig, 'bounty:' + foe.sig.id]
  return []
}
function learnDuel(w, foe) {
  const s = stateOf(w.run)
  if (s.duelAt === w.time && s.duelW === w) return s
  s.duelAt = w.time
  s.duelW = w
  s.moves ||= new Map() // move -> { w, foe, key, hurt, end }
  const hurt = w.stats.hurt
  for (const [m, v] of s.moves) {
    if (v.w !== w || v.foe.dead) {
      s.moves.delete(m)
      continue
    }
    // a hit marks the move and keeps it here until it ends, so it is never taken up again clean
    if (hurt > v.hurt) v.hit = true
    if (v.foe.mv === m || v.foe.sig === m) continue
    v.end ??= w.time
    if (!v.hit && w.time - v.end < GRACE) continue
    // a clean one counts; one that landed puts a learned move's name back for the next
    const n = s.n[v.key] || 0
    s.n[v.key] = v.hit ? Math.min(n, DANGER_LEARN - 1) : n + 1
    s.moves.delete(m)
  }
  const [m, key] = duelMove(foe)
  if (m && !s.moves.has(m) && !foe.dead) s.moves.set(m, { w, foe, key, hurt: m.hurt0 ?? hurt, end: null })
  return s
}
// how many times the batter has answered a boss or bounty move this run ('mv:jangseung:punch',
// 'sig:ram', 'bounty:spin')
export function duelAnswers(w, key) {
  return stateOf(w.run).n[key] || 0
}
const side = (dx) => (dx < 0 ? '←' : '→')
// The call for a move still being taught: { title, text, arrow }. The arrow is a mark beside the
// verb that follows the side, so one call reads for both ways. JUMP carries its key (keys.jump,
// the HUD's button name): the rookie's JUMP! plate steps aside for the slot (sim/teach.js). bare:
// the call without it, for a slot too narrow (a pad's (A) under the longest name).
function moveCall(w, foe, m, key, keys) {
  const p = w.player
  if (key.startsWith('sig:')) return { title: PLAYS[foe.type]?.[1], text: '', ...duelCue(foe, w) }
  const row = (key.startsWith('mv:') ? MOVES : SIGS)[m.id]
  if (!row) return null
  const [name, verb] = row
  if (!verb) return { text: name }
  if (verb === AWAY || verb === PAST)
    return { text: name + '  ·  MOVE', arrow: side((p.x - foe.x) * (verb === AWAY ? 1 : -1) || foe.dir) }
  const bare = name + '  ·  ' + verb
  if (verb === 'JUMP' && keys.jump && keys.jump !== 'JUMP')
    return { text: name + '  ·  ' + keys.jump + ' ' + verb, bare }
  return { text: bare }
}
// What the slot says this frame: { title, cue, arrow, tone }. tone: warning (red), open (down with
// the cash-in there), move (a move being taught), name (the foe's own name, nothing to do). keys: the HUD's
// button names ({ jump }).
export function duelLine(w, sl = slotOf(w), keys = {}) {
  const foe = sl.e
  const name = foe.bounty?.kr || foe.def.name
  if (foe.dead) return { title: 'K.O.', cue: '', tone: 'name' }
  const s = learnDuel(w, foe)
  // nothing to answer: its name in English, or, on its feet, that it has read the CHARGE
  const plain =
    hasRead(foe) && standing(foe)
      ? { title: name, cue: '읽혔다  ·  다른 공격', tone: 'read' }
      : { title: name, cue: sl.name, tone: 'name' }
  // down with the heavy cash-in still there (HOW TO: DOWN, 잡기 · CHARGE)
  if (foe.st === 'stagger')
    return foe.opening?.spent ? plain : { title: name, cue: 'GRAB / CHARGE', tone: 'open' }
  const [m, key] = duelMove(foe)
  // the arena's big plate already says it (view/warning.js): the slot introduces the boss instead
  if (!foe.mv && w.belt.warning > 0)
    return w.arena && foe.st === 'enter' ? plain : { title: name, cue: 'WARNING', tone: 'warning' }
  if (!m || m.punish || (s.n[key] || 0) >= DANGER_LEARN) return plain
  const call = moveCall(w, foe, m, key, keys)
  if (!call) return plain
  const line = { title: call.title || name, cue: call.text, arrow: call.arrow || null, tone: 'move' }
  return call.bare ? { ...line, bare: call.bare } : line
}
// the ball just came off the bat clean: the JUST HIT pop over the batter is the news
export const ballResult = (w) => !!(w.belt?.orb?.phase === 'gold' && w.belt.orb.precise)
// the landing's objective, held steady (sim/procession.js objective() blinks it off every 7 s)
export function trialLine(w) {
  const v = w.trial
  if (!v || v.won || w.phase !== 'fight') return
  const def = ACTS[v.kind]
  return def && def.hint + '  ' + v.tally + '/' + def.goal
}
const warningUp = (w) => {
  const foe = w.boss
  return w.belt.warning > 0 && !foe?.mv && foe?.st !== 'stagger'
}
// What the street itself puts on the strip this frame, without the ball's call or the footwork
// hint (view/ball.js and view/footwork.js add those): danger, the tell flag and a receipt that is
// not loot. It writes nothing to the run or the world, so a tip in the sim can ask the same
// question the HUD does (stripBusy).
const live = (w, r) => !!r && w.time - r.t < (r.life ?? 2.8)
export function shownReceipt(w) {
  const b = w.belt
  const r = b?.receipt
  if (live(w, r) && !isLoot(r)) return r
  // loot pops in the kit slot, so a set piece's line still up under it keeps the strip
  // (sim/teach.js setPieceLine keeps it as howLine)
  const h = b?.howLine
  return h && h !== r && isLoot(r) && live(w, h) ? h : null
}
export function stripCues(w, hit = 'Z') {
  return { danger: dangerCue(w, hit), tell: tellUp(w), receipt: shownReceipt(w) }
}
// The strip's second line is taken by something other than the objective, so a tip should wait.
// Read from the world alone (no view memory), so the sim gets the same answer after a reload.
export function stripBusy(w) {
  return !!w.belt && (warningUp(w) || tellUp(w) || !!shownReceipt(w))
}
// kind: warning and danger draw red, ball and hint cyan, objective cyan, prompt gold
export function stripLine(w, cues = {}) {
  const b = w.belt
  if (!b) return null
  if (warningUp(w)) return { text: 'WARNING', kind: 'warning' }
  if (cues.danger) return { text: cues.danger, kind: 'danger' }
  if (cues.ball && !cues.tell) return { text: cues.ball, kind: b.fork ? 'prompt' : 'ball' }
  if (cues.footwork && !cues.tell) return { text: cues.footwork, kind: 'hint' }
  const r = cues.receipt
  if (r) return { text: r.text, kind: 'hint', color: r.color, receipt: r }
  const goal = cues.objective ?? trialLine(w)
  if (goal) return { text: goal, kind: 'objective' }
  return null
}

// A line stays up LINE_HOLD seconds once shown, so a call that flickers (a wind-up, the ball
// between two phases) reads as one; only a more urgent line cuts it short.
export const LINE_HOLD = 1.2
const RANK = { warning: 5, danger: 4, prompt: 3.5, ball: 3, hint: 2, objective: 1 }
const HELD = new WeakMap() // world -> { line, t }
// The line the strip last drew, and when (hud.js draws whatever heldLine returns). A set piece's
// line counts as read only while it is on screen (sim/teach.js learn): the last drawing stands
// until the next one, a few steps behind on a slow frame, and a duel takes the strip away.
const DRAWN = new WeakMap() // world -> { r: the receipt on the strip, at }
export function stripShows(w, r) {
  const d = DRAWN.get(w)
  return !!r && d?.r === r && w.time - d.at < 0.25 && !isDuel(w) && hudOn(w.run, 'strip')
}
export function heldLine(w, line) {
  const out = holdLine(w, line)
  DRAWN.set(w, { r: out?.receipt || null, at: w.time })
  return out
}
function holdLine(w, line) {
  const h = HELD.get(w)
  // the same call with fresh words (a tally, a countdown) takes over at once
  if (h && line && line.kind === h.line.kind) return (h.line = line)
  // the fork's line goes with its signs, not a hold later
  const passed = h?.line.kind === 'prompt' && !w.belt?.fork
  const young = h && !passed && w.time >= h.t && w.time - h.t < LINE_HOLD
  if (young && (!line || RANK[line.kind] <= RANK[h.line.kind])) return h.line
  HELD.set(w, line ? { line, t: w.time } : null)
  return line
}

// ---------- the kit slot: what changed, for a moment ----------
// Charms, treasures, the ball's level, coins and the cards stay off the HUD. When one changes, its
// icon pops under the enemy slot for a moment; PAUSE and BUILD hold the full list.
export const KIT_LIFE = { charm: 2.4, relic: 2.4, duo: 2.4, ball: 2.6, card: 2.4, coin: 1.3 }
const KIT_KINDS = ['charm', 'relic', 'duo', 'ball', 'card', 'coin']
const KITS = new WeakMap() // world -> the last state seen and the newest change
const charmKey = (run) => run.charms.map((c) => c.id + ':' + (c.lv || 1) + ':' + (c.r || 0)).join(',')
const ballKey = (run) => (run.stitches ? JSON.stringify(run.stitches.levels) : '')
const cardKey = (run) => (run.cards || []).map(Boolean).join(',')
const keys = (run) => ({
  charm: charmKey(run),
  relic: (run.relics || []).join(','),
  duo: (run.duos || []).join(','),
  ball: ballKey(run),
  card: cardKey(run),
  coin: run.coins,
})
export function kitPop(w, run) {
  const now = keys(run)
  let s = KITS.get(w)
  if (!s) KITS.set(w, (s = { seen: now, pop: null }))
  for (const k of KIT_KINDS) {
    if (now[k] === s.seen[k]) continue
    // a coin spent (the auto-heal) or a level lost is not news; a gain is
    // a coin is small news: it waits out a running HITS chain rather than crowd the count
    const gain =
      k === 'coin'
        ? now.coin > s.seen.coin && w.combo < 3
        : k === 'relic' || k === 'duo'
          ? added(now[k], s.seen[k])
          : true
    if (gain && (!s.pop || k !== 'coin' || s.pop.kind === 'coin' || w.time - s.pop.t > KIT_LIFE[s.pop.kind]))
      s.pop = { kind: k, t: w.time, id: newest(k, run, now[k], s.seen[k]) }
  }
  s.seen = now
  if (s.pop && w.time - s.pop.t > KIT_LIFE[s.pop.kind]) s.pop = null
  return s.pop
}
const added = (now, was) => {
  const old = new Set(was ? was.split(',') : [])
  return (now ? now.split(',') : []).find((id) => !old.has(id)) || null
}
// the charm that just came in or went up a level, the treasure or the duo that just came in
function newest(k, run, now, was) {
  if (k === 'relic' || k === 'duo') return added(now, was)
  if (k !== 'charm') return null
  const old = new Set(was ? was.split(',') : [])
  return run.charms.find((c) => !old.has(c.id + ':' + (c.lv || 1) + ':' + (c.r || 0)))?.id || null
}
// Loot is told by what the receipt says, not by when: a charm, treasure or duo by name (with its
// LV), or the ball's colour with its level at the end (the fork's 'CROWN HUNT  IRON LV2'). A gift
// picked up mid-bypass is put up late (sim/street-loot.js nextReceipt), so timing cannot tell.
const LOOT = new Set([...CHARMS, ...RELICS, ...DUOS].map((c) => c.name))
const BALLS = SEAM_IDS.map((id) => SEAMS[id].name)
export function isLoot(r) {
  if (!r?.text) return false
  const text = r.text.replace(/\s+(LV\s*\d+|각성)$/, '')
  return LOOT.has(text) || BALLS.some((n) => text === n || text.endsWith(' ' + n))
}

// ---------- the readouts on screen ----------
// One entry per thing the eye can read, grouped as the cabinets are counted: the face with its
// name and lives is one, STAGE with the clock is one, the enemy's face, name and bar are one.
// view/hud.js drawHud draws a widget only if its name is in this list, so the count is the HUD's.
// o: line (the strip has a second line), kit (a pop is up), relay, bank, payout (shown now).
export const WIDGETS = [
  'player',
  'hp',
  'score',
  'sp',
  'dodge',
  'shield',
  'ball',
  'boss',
  'street',
  'line',
  'hi',
  'stage',
  'enemy',
  'held',
  'kit',
  'hits',
  'call',
  'relay',
  'bank',
  'payout',
  'timer',
  'mod',
]
export function readouts(w, run, o = {}) {
  const p = w.player,
    b = w.b
  const sl = slotOf(w)
  const duel = isDuel(w, sl)
  const list = ['player', 'hp']
  if (hudOn(run, 'score')) list.push('score')
  if (hudOn(run, 'sp')) list.push('sp')
  if (hudOn(run, 'dodge') && p.dodges < b.dodges) list.push('dodge')
  if (p.shield > 0) list.push('shield')
  if (duel) list.push('boss')
  else if (w.belt) {
    if (hudOn(run, 'ball') && run.stitches && w.belt.edition >= 7) list.push('ball')
    if (hudOn(run, 'strip')) {
      list.push('street')
      if (o.line) list.push('line')
    }
  } else list.push('hi')
  list.push('stage')
  if (!duel && sl && w.phase !== 'clear' && hudOn(run, 'enemy')) list.push('enemy')
  if (p.held) list.push('held')
  if (o.kit && w.belt && hudOn(run, 'kit')) list.push('kit')
  if (w.phase === 'clear') return list
  const hits = w.combo >= 3 && hudOn(run, 'hits')
  if (o.relay) list.push('relay')
  if (hits) list.push('hits')
  // (a teaching line, or a boss's move still being taught, is worth more than the name of hers)
  if (hits && !o.relay && !o.taught && w.belt && moveName(w)) list.push('call')
  if (!hits && !o.relay && o.bank) list.push('bank')
  if (o.payout) list.push('payout')
  if (w.room.timer && w.phase === 'fight') list.push('timer')
  if (showMod(w)) list.push('mod')
  return list
}
// a room modifier's name and count, while it has something to say
export const parClock = (w) => w.mod === 'timed' || w.mod === 'lastcar'
export function showMod(w) {
  return !!w.mod && w.phase !== 'clear' && (!parClock(w) || w.time <= (w.room.par || 0) + 1.6)
}

// ---------- READY ----------
// A new street opens on READY with the world held. One step of the hold: the time held so far
// after this frame, or -1 once it lets go (a press, a bot at the controls, an intro already
// over, or READY_HOLD seconds).
export const READY_HOLD = 1.5
export function readyStep(t, { pressed = false, bot = false, phase = 'intro', dt = 1 / 60 } = {}) {
  if (t < 0) return -1
  const next = t + dt
  return pressed || bot || phase !== 'intro' || next >= READY_HOLD - 1e-9 ? -1 : next
}
