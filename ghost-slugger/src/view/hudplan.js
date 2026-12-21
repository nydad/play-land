// What the fight HUD shows this frame, worked out without drawing: the widget list, the two
// lines in the top bar's middle and the short pops in the kit slot. view/hud.js draws from it,
// and the tests read it in node. View only: nothing here writes to the run or the world.
import { PLAYS } from '../sim/showdowns.js'
import { ACTS } from '../data/passages.js'
import { CHARMS, DUOS } from '../data/charms.js'
import { RELICS } from '../data/relics.js'
import { SEAMS, SEAM_IDS } from '../data/seams.js'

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
const DANGER = {
  parry: (hit) => '반짝일 때 반격  ' + hit,
  pike: (hit, w) => (w.run.tally.spearReturns ? null : '창끝이 빛날 때  ' + hit),
  kite: (hit) => '옆줄 얼레 치기  ' + hit,
  cleave: () => '칼질 유도  ·  옆줄로',
  top: (hit) => '팽이 받아치기  ' + hit,
  pestle: () => '토끼 띄우면 떡꼬치',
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
const LEARNT = new WeakMap() // run -> { n: answers by kind, live: enemy -> { w, hp, hurt, near, foe } }
const REACH_X = 120,
  REACH_Y = 24
function learn(w) {
  let s = LEARNT.get(w.run)
  if (!s) LEARNT.set(w.run, (s = { n: {}, live: new Map(), at: -1 }))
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
const RANK = { warning: 5, danger: 4, prompt: 3, ball: 3, hint: 2, objective: 1 }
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
  const young = h && w.time >= h.t && w.time - h.t < LINE_HOLD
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
// LV), or the ball's colour with its level at the end (the fork's '금관 사냥  IRON LV2'). A gift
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
  if (hits && !o.relay && w.belt && p.call && w.time - p.call.t < 0.58) list.push('call')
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
