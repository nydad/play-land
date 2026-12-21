// What the fight HUD shows this frame, worked out without drawing: the widget list, the two
// lines in the top bar's middle and the short pops in the kit slot. view/hud.js draws from it,
// and the tests read it in node. View only: nothing here writes to the run or the world.
import { PLAYS } from '../sim/showdowns.js'
import { ACTS } from '../data/passages.js'

// run.hud = { ball: false } hides one widget until it has been taught; a run without the field
// (every old save) shows them all
export const HUD_KEYS = ['score', 'sp', 'ball', 'dodge', 'strip', 'enemy', 'hits', 'kit', 'clock']
export const hudOn = (run, key) => !run?.hud || run.hud[key] !== false

// ---------- the enemy slot ----------
// A boss or a bounty holds it for the whole fight; otherwise it is the last foe you hit, for a
// moment. Worked out from w alone, so the HUD and the floating words read the same slot.
export function slotOf(w) {
  const boss = w.boss
  if (boss && (!boss.dead || boss.t < 1.5) && w.phase !== 'intro') {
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
// Each kind of wind-up is named for its first DANGER_TEACH showings in a run; after that the tell
// itself is the warning, as on the cabinets. View only: the count sits beside the run.
export const DANGER_TEACH = 3
const TAUGHT = new WeakMap() // run -> { n: showings by kind, at: enemy -> last time seen winding up }
export function dangerCue(w, hit) {
  if (w.phase !== 'fight') return
  let seen = TAUGHT.get(w.run)
  if (!seen) TAUGHT.set(w.run, (seen = { n: {}, at: new WeakMap() }))
  for (const e of w.enemies) {
    if (e.dead || e.st !== 'tell' || !w.onScreen(e.x, 0)) continue
    const line = DANGER[e.kind]?.(hit, w)
    if (!line) continue
    // a wind-up counts once however many frames it lasts
    const last = seen.at.get(e)
    if (last == null || w.time - last > 0.25) seen.n[e.kind] = (seen.n[e.kind] || 0) + 1
    seen.at.set(e, w.time)
    if (seen.n[e.kind] <= DANGER_TEACH) return line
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
// kind: warning and danger draw red, ball and hint cyan, objective cyan, prompt gold
export function stripLine(w, cues = {}) {
  const b = w.belt
  if (!b) return null
  const foe = w.boss
  if (b.warning > 0 && !foe?.mv && foe?.st !== 'stagger') return { text: 'WARNING', kind: 'warning' }
  if (cues.danger) return { text: cues.danger, kind: 'danger' }
  if (cues.ball) return { text: cues.ball, kind: b.fork ? 'prompt' : 'ball' }
  if (cues.footwork) return { text: cues.footwork, kind: 'hint' }
  const r = cues.receipt
  if (r) return { text: r.text, kind: 'hint', color: r.color }
  const goal = cues.objective ?? trialLine(w)
  if (goal) return { text: goal, kind: 'objective' }
  return null
}

// A line stays up LINE_HOLD seconds once shown, so a call that flickers (a wind-up, the ball
// between two phases) reads as one; only a more urgent line cuts it short.
export const LINE_HOLD = 1.2
const RANK = { warning: 5, danger: 4, prompt: 3, ball: 3, hint: 2, objective: 1 }
const HELD = new WeakMap() // world -> { line, t }
export function heldLine(w, line) {
  const h = HELD.get(w)
  // the same call with fresh words (a tally, a countdown) takes over at once
  if (h && line && line.kind === h.line.kind) return (h.line = line)
  const young = h && w.time >= h.t && w.time - h.t < LINE_HOLD
  if (young && (!line || RANK[line.kind] <= RANK[h.line.kind])) return h.line
  HELD.set(w, line ? { line, t: w.time } : null)
  return line
}

// ---------- the kit slot: what changed, for a moment ----------
// Charms, the ball's level, coins and the cards stay off the HUD. When one changes, its icon pops
// under the enemy slot for a moment; PAUSE and BUILD hold the full list.
export const KIT_LIFE = { charm: 2.4, ball: 2.6, card: 2.4, coin: 1.3 }
const KITS = new WeakMap() // world -> the last state seen and the newest change
const charmKey = (run) => run.charms.map((c) => c.id + ':' + (c.lv || 1) + ':' + (c.r || 0)).join(',')
const ballKey = (run) => (run.stitches ? JSON.stringify(run.stitches.levels) : '')
const cardKey = (run) => (run.cards || []).map(Boolean).join(',')
export function kitPop(w, run) {
  const now = { charm: charmKey(run), ball: ballKey(run), card: cardKey(run), coin: run.coins }
  let s = KITS.get(w)
  if (!s) KITS.set(w, (s = { seen: now, pop: null }))
  for (const k of ['charm', 'ball', 'card', 'coin']) {
    if (now[k] === s.seen[k]) continue
    // a coin spent (the auto-heal) or a level lost is not news; a gain is
    const gain = k !== 'coin' || now.coin > s.seen.coin
    if (gain && (!s.pop || k !== 'coin' || s.pop.kind === 'coin' || w.time - s.pop.t > KIT_LIFE[s.pop.kind]))
      s.pop = { kind: k, t: w.time, id: k === 'charm' ? newest(run, s.seen.charm) : null }
  }
  s.seen = now
  if (s.pop && w.time - s.pop.t > KIT_LIFE[s.pop.kind]) s.pop = null
  return s.pop
}
// the charm that just came in or went up a level
function newest(run, was) {
  const old = new Set(was ? was.split(',') : [])
  return run.charms.find((c) => !old.has(c.id + ':' + (c.lv || 1) + ':' + (c.r || 0)))?.id || null
}
// a receipt the street put up in the same instant a charm or a ball level came in is loot
export function isLoot(w, run, r) {
  const s = KITS.get(w)
  return !!(r && s?.pop && s.pop.kind !== 'coin' && Math.abs(r.t - s.pop.t) < 0.05)
}

// ---------- the readouts on screen, for the tests and the HUD's own budget ----------
// One entry per thing the eye can read, grouped as the cabinets are counted: the face with its
// name and lives is one, STAGE with the clock is one, the enemy's face, name and bar are one.
// o: line (the strip has a second line), kit (a pop is up), relay, bank, payout (shown now).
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
  if (!duel && w.belt && hudOn(run, 'ball') && run.stitches && w.belt.edition >= 7) list.push('ball')
  list.push('stage')
  if (duel) list.push('boss')
  else if (w.belt && hudOn(run, 'strip')) {
    list.push('street')
    if (o.line) list.push('line')
  }
  if (!duel && sl && w.phase !== 'clear' && hudOn(run, 'enemy')) list.push('enemy')
  if (p.held) list.push('held')
  if (o.kit && hudOn(run, 'kit')) list.push('kit')
  const hits = w.combo >= 3 && hudOn(run, 'hits')
  if (hits) list.push('hits')
  if (o.relay) list.push('relay')
  else if (hits && w.belt && p.call && w.time - p.call.t < 0.58) list.push('call')
  if (!hits && o.bank) list.push('bank')
  if (o.payout) list.push('payout')
  return list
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
