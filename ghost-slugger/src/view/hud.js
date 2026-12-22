import { footworkCue } from './footwork.js'
import { ballCue, ballGauge, spiritBall } from './ball.js'
import { SP_UNIT, SP_STOCKS, spellCost, SPELL_GOLD } from '../data/spirit.js'
import { onBase } from '../sim/hit-run.js'
import { shotWord, shotHolds } from '../sim/shot.js'
import { onRoad } from '../sim/street-loot.js'
import { knows } from '../sim/words.js'
import { READ_C } from '../sim/duel.js'
import {
  NAME_Y,
  BAR_Y,
  slotOf,
  isDuel,
  stripCues,
  stripLine,
  heldLine,
  ballResult,
  kitPop,
  hudOn,
  readouts,
  showMod,
  parClock,
  KIT_LIFE,
  duelLine,
} from './hudplan.js'
// In-fight HUD: arcade top bar (player block), the enemy slot under it, combo counter, banners.
import { lagOf } from './health.js'
import * as g from '../core/gfx.js'
import { W, VW, pad, clamp, commas } from '../core/util.js'
import { openingTime } from '../sim/knockdown.js'
import { CHARACTERS } from '../data/characters.js'
import { charmById, duoById, SCHOOLS, SLOTS } from '../data/charms.js'
import { relicById } from '../data/relics.js'
import { AFFIXES } from '../data/enemies.js'
import { talisman, icon } from './ui.js'
import { coin } from './coin.js'
import { itemIcon } from './world.js'
import { cardRow } from './treasure.js'
import { BONUS, MODS } from '../sim/run.js'
import { GIMMICKS } from '../sim/gimmicks.js'
import { featById, unlockName } from '../data/feats.js'
import { paletteOf } from '../data/palettes.js'
import { PORTRAITS, PORTRAIT_S, SLUGGERS, SLUGGER_S } from '../data/portraits.js'

const INK = '#05040e'
const CREAM = '#fff6e0'
const GOLD = '#ffcf3f'
const RED = '#ff4a5a'
const CYAN = '#5ef0ff'

// LIFE: a 9px head of the slugger you play. The baseball is the held item's icon (and lies on
// the floor as one), so it no longer stands for a life as well.
const HEADS = {
  sori: [
    '.y.....y.',
    'xphhhhhpx',
    'xgghhhhhx',
    'xgghhhhsx',
    'xphsssssx',
    'xhsesesx.',
    'xpssssx..',
    '.xssssx..',
    '..xxxx...',
  ],
  gangsoe: [
    '...hhh...',
    '.hhyyyhh.',
    'xyyyyyyyx',
    'xyyyrbyyx',
    'xhssssshx',
    'xhhseshhx',
    'xhssesshx',
    '.xhhhhhx.',
    '..xhhhx..',
  ],
  danbi: [
    '.r.....r.',
    'xrhhhhhrx',
    'xhhhhhhhx',
    'xhhhhhhhx',
    'xhssssshx',
    'xhseseshx',
    'xhssssshx',
    '.xsssssx.',
    '..xxxxx..',
  ],
  taejin: [
    'y.t.t.t.y',
    'xyththtyx',
    'xhhhhhhhx',
    'xhhhhhhhx',
    'xhssssshx',
    'xhseseshx',
    '.xsssssx.',
    '.xsssssx.',
    '..xxxxx..',
  ],
}
const HEAD_C = {
  sori: { x: INK, h: '#604674', p: '#ff60cb', g: '#f0a532', y: '#fff0dc', s: '#f2ae95', e: INK },
  gangsoe: { x: INK, h: '#4e3049', y: '#ffe5cf', b: '#41baff', r: '#ff4343', s: '#eb905e', e: INK },
  danbi: { x: INK, h: '#f4efe6', r: '#e8343f', s: '#f0b48a', e: INK },
  taejin: { x: INK, h: '#3a4672', t: '#5ef0ff', y: '#ffcf3f', s: '#e8a87c', e: INK },
}
export function lifeIcon(char, x, y) {
  const rows = HEADS[char] || HEADS.danbi
  const pal = HEAD_C[char] || HEAD_C.danbi
  rows.forEach((row, j) => {
    for (let i = 0; i < 9; i++) if (pal[row[i]]) g.rect(x - 4 + i, y - 4 + j, 1, 1, pal[row[i]])
  })
}

// ---------- arcade meters ----------
// A hit always takes its true fraction of one gauge. White is the hit
// being counted, amber hatching is the part that can still be won back.
const HP_W = 174
const STEEL = ['#42658c', '#2a3758', '#17203e', '#070f24']
const JADE = ['#d5fff2', '#50f2ab', '#21cca3', '#128382']
const HURT = ['#ffcc94', '#ff7659', '#ec3549', '#a31949']
const CRIMSON = ['#ffd0ac', '#ff8774', '#ff435a', '#b41d48']
const BRASS = ['#ffffbb', '#ffda68', '#ffa62e', '#c35923']
const RALLY = ['#ffe5a1', '#ffbb48', '#ed872d', '#b33c1d']
// a chunky portrait frame: an ink rim round a cream line, s pixels square on the outside
function frame(x, y, s) {
  g.rect(x, y, s, s, INK)
  g.box(x + 1, y + 1, s - 2, s - 2, CREAM)
}
// The bevel sits outside the actual fill. Even when a bar is down to a
// single pixel the player can still distinguish it from an empty gauge.
function enamel(x, y, n, h, colors) {
  if (n <= 0) return
  const a = Math.floor(h * 0.48)
  g.rect(x, y, n, h, colors[2])
  g.rect(x, y, n, a, colors[1])
  g.rect(x, y, n, 1, colors[0])
  g.rect(x, y + h - 1, n, 1, colors[3])
}
function meter(x, y, n, h, hp, lag, max, colors, opts = {}) {
  const pixels = (v) => (v > 0 ? clamp(Math.round((n * v) / max), 1, n) : 0)
  const current = pixels(hp),
    white = pixels(lag)
  g.rect(x - 2, y - 2, n + 4, h + 4, INK)
  g.rect(x - 1, y - 1, n + 2, h + 2, opts.alert ? RED : '#7781a3')
  g.rect(x - 1, y + h, n + 2, 1, opts.alert ? '#790d2e' : '#39425e')
  enamel(x, y, n, h, STEEL)
  if (white > current) g.rect(x + current, y, white - current, h, opts.fresh ? '#ffbdac' : CREAM)
  if (opts.claim > 0) {
    const recoverable = pixels(hp + opts.claim) - current
    enamel(x + current, y, recoverable, h, opts.fading ? HURT : RALLY)
    // The diagonal hatch also reads without colour.
    for (let j = 4; j < recoverable; j += 5)
      for (let i = 1; i < h - 1; i++) g.rect(x + current + j - (i >> 1), y + i, 1, 1, '#8c3821')
  }
  enamel(x, y, current, h, colors)
  if (current > 0 && current < n) g.rect(x + current - 1, y, 1, h, colors[0])
  for (let i = 1; i < opts.marks; i++) {
    const a = x + Math.round((n * i) / opts.marks)
    g.rect(a, y + h - (i === 5 ? 4 : 2), 1, i === 5 ? 4 : 2, INK)
    g.rect(a, y, 1, 1, INK)
  }
  for (const t of opts.phases || []) {
    const a = x + Math.round(n * t)
    g.rect(a, y - 1, 1, h + 2, INK)
    g.rect(a - 2, y - 1, 5, 1, INK)
    g.rect(a - 1, y, 3, 1, CREAM)
    g.rect(a, y + 1, 1, 1, CREAM)
  }
}
// ---------- the enemy slot ----------
// Under the player block: the face, NAME and bar of whoever you are fighting. A boss or a
// bounty holds it for the whole fight; otherwise it is the last foe you hit, for a moment.
// Worked out from w alone, so the HUD and the floating words read the same slot in one frame.
const SLOT_Y = 33
const SLOT_H = 30
const KIT_Y = SLOT_Y + SLOT_H + 3 // the held item and the cards, under the slot
// behind the face: a mid tone, so a black crow and a white wolf both keep their outline
const SLOT_BG = '#4a3d78'
// slotOf (view/hudplan.js) says who holds the slot; the colours are the HUD's
const subColor = (sl) =>
  sl.gold ? GOLD : !sl.big ? RED : sl.mid ? '#ff8a3d' : sl.e.bounty ? GOLD : '#c8c0e0'
const nameColor = (sl) => (sl.big ? (sl.e.bounty ? GOLD : '#ff8870') : sl.hot ? RED : CREAM)
const tagsOf = (sl) => (sl.affixes ? sl.affixes.map((a) => AFFIXES[a]) : null)
// the bar is long for a boss or a bounty, shorter when the room's own lines take the middle
const slotLen = (w, sl) => (!sl.big ? 108 : w.mod || w.room.timer ? 126 : 216)
// the panel reaches past the bar when a long name (two affixes and ELITE) needs it
const slotRight = (w, sl) =>
  Math.max(
    33 + slotLen(w, sl) + 28,
    36 + g.measure(sl.name, 'm') + (sl.sub ? 6 + g.measure(sl.sub, 's') : 0),
    sl.affixes ? 34 + tagsOf(sl).reduce((n, a) => n + g.measure(a.name, 's') + 5, 0) : 0
  )
function pressure(w, e, x, y, len) {
  // BREAK measures pressure dealt. On the ground it switches to a
  // shrinking clock. Never imply that a locked boss can take pressure.
  if (e.poiseMax && !e.dead) {
    const down = e.st === 'stagger'
    const locked = !down && (e.poiseLock > w.time || e.open)
    const n = len - 31
    const label = down ? 'DOWN' : locked ? 'GUARD' : 'BREAK'
    const c = down ? CYAN : locked ? '#aaafc9' : GOLD
    const v = down ? 1 - e.t / openingTime(e) : locked ? 0 : e.poise / e.poiseMax
    g.text(label, x, y, { f: 's', c, ol: INK })
    g.rect(x + 30, y + 2, n + 2, 6, INK)
    g.rect(x + 31, y + 3, n, 4, '#413350')
    const a = Math.round(n * clamp(v, 0, 1))
    if (a > 0) {
      g.rect(x + 31, y + 3, a, 4, c)
      g.rect(x + 31, y + 3, a, 1, CREAM)
    }
    if (!down) for (let j = 1; j < 5; j++) g.rect(x + 31 + Math.round((n * j) / 5), y + 3, 1, 4, INK)
    if (down)
      g.text(Math.max(0, openingTime(e) - e.t).toFixed(1) + 's', x + len + 4, y, {
        f: 's',
        ol: INK,
        c,
      })
  }
}
function drawSlot(w, sl) {
  const e = sl.e
  const len = slotLen(w, sl)
  // no panel behind it: outlined words and an ink-rimmed bar over the scene, as the cabinets drew
  // them, so a tall boss at the back of the floor is hidden only where the slot draws
  frame(1, SLOT_Y, 28)
  g.rect(3, SLOT_Y + 2, 24, 24, SLOT_BG)
  // a head cut from the sprite where one is picked; a body with none falls back to its painted face
  if (e.def.face && !PORTRAITS[e.def.sprite?.[0]]) g.image(e.def.face + '_map', 3, SLOT_Y + 2)
  else headShot(e, 3, SLOT_Y + 2, PORTRAIT_S)
  // a fresh hit flashes the face, the way the old cabinets did
  if (w.time - (e === w.target ? w.targetT : -9) < 0.05) {
    g.alpha(0.35)
    g.rect(3, SLOT_Y + 2, 24, 24, '#ffffff')
    g.alpha(1)
  }
  g.text(sl.name, 33, SLOT_Y - 1, { f: 'm', c: nameColor(sl), ol: INK })
  if (sl.sub)
    g.text(sl.sub, 33 + g.measure(sl.name, 'm') + 6, SLOT_Y + 1, { f: 's', c: subColor(sl), ol: INK })
  const hp = Math.max(0, e.hp)
  const lag = lagOf(e, hp, e.max, w.time, sl.rate)

  const color = sl.big || e.elite ? CRIMSON : BRASS
  meter(33, SLOT_Y + 12, len, sl.big ? 7 : 6, hp, lag, e.max, color, {
    phases: sl.phases,
    fresh: w.time - e.hpLagT < 0.1,
  })
  // a grunt's bar is enough; a boss or a bounty also shows how much is left
  if (sl.big)
    g.text(Math.ceil((100 * hp) / e.max) + '%', 33 + len + 4, SLOT_Y + 10, { f: 's', c: CREAM, ol: INK })
  pressure(w, e, 33, SLOT_Y + 20, len)
  let tx = 33
  for (const a of tagsOf(sl) || []) {
    g.text(a.name, tx, SLOT_Y + 21, { f: 's', c: a.color, ol: INK })
    tx += g.measure(a.name, 's') + 5
  }
}
// A grunt's face for the slot: a window on its idle frame at 1:1, in its colour variant. Where
// the window sits is picked by eye per body (data/portraits.js): the topmost solid pixels are a
// plume, a hat brim or a ponytail as often as a face.
const heads = {}
function headOf(key) {
  if (key in heads) return heads[key]
  const f = g.frameOf(key),
    im = g.img.sprites
  if (PORTRAITS[key]) return (heads[key] = PORTRAITS[key])
  if (!f || !im) return null
  // a body with no entry yet: the first solid row, and the middle of the solid pixels in the 14
  // rows under it, cut a few rows down so a hat does not fill the window
  const [sx, sy, fw, fh] = f
  const rows = Math.min(fh, 48)
  const c = document.createElement('canvas')
  c.width = fw
  c.height = rows
  const x = c.getContext('2d')
  x.drawImage(im, sx, sy, fw, rows, 0, 0, fw, rows)
  const d = x.getImageData(0, 0, fw, rows).data
  let top = -1,
    sum = 0,
    cnt = 0
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < fw; i++)
      if (d[(j * fw + i) * 4 + 3] > 128) {
        if (top < 0) top = j
        if (j < top + 14) ((sum += i), cnt++)
      }
  return (heads[key] = top < 0 ? null : [Math.round(sum / cnt) - PORTRAIT_S / 2, top + 6])
}
function headShot(e, x, y, s) {
  const key = e.def.sprite?.[0]
  const h = key && headOf(key)
  const f = g.frameOf(key)
  if (!h || !f) return
  const ctx = g.ctx
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, s, s)
  ctx.clip()
  // the pivot that puts the window's corner on the slot's
  g.sprHue(key, x + f[4] - h[0], y + f[5] - h[1], e.def.hue || 0, {})
  ctx.restore()
}

// the slugger's own head for the player block, in the colour she wears; the painted face stands
// in where no window is picked
function sluggerHead(id, ch, x, y, pal) {
  const key = ch.sheet + ':0'
  const win = SLUGGERS[id],
    f = g.frameOf(key)
  if (!win || !f) return g.imageHue(ch.face + '_hud', x, y, pal)
  const ctx = g.ctx
  g.rect(x, y, SLUGGER_S, SLUGGER_S, '#34406e')
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, SLUGGER_S, SLUGGER_S)
  ctx.clip()
  g.sprHue(key, x + f[4] - win[0], y + f[5] - win[1], pal, {})
  ctx.restore()
}

// The night clock ticks inside a room (view only: run.clock() itself steps once a room). The map
// showed the room before's time on the way in and shows this room's on the way out, so the HUD
// walks from the one to the other as the waves fall, a minute short until the room is cleared. A
// BOSS room opens on the time its WARNING card names and walks toward the next stage's hour
// (05:46, the LAST PITCH, on the last night) without reaching it. It never runs back.
const CLOCKS = new WeakMap() // world -> minutes shown
const SHOWN = new WeakMap() // run -> the clock the HUD last drew, for GAME OVER
const mins = (s) => +s.slice(0, 2) * 60 + +s.slice(3)
const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
function nightClock(w, run) {
  const here = run.clock()
  if (w.belt) return here
  const node = run.pos == null ? null : run.map?.nodes[run.pos]
  if (!node || !w.room) return here
  const boss = node.kind === 'boss'
  let a, z
  if (boss) {
    a = mins(here)
    z = run.stage >= 5 ? 5 * 60 + 46 : (run.stage + 1) * 60
  } else {
    // the room before's time, by the run's own formula
    const prev = node.col > 0 ? run.map.nodes.findIndex((n) => n.col === node.col - 1) : -1
    a = mins(
      run.clock.call({ stage: run.stage, stageDef: run.stageDef, map: run.map, pos: prev < 0 ? null : prev })
    )
    z = mins(here)
  }
  if (z <= a) return here
  // how far through the room: waves down (the boss's HP in its room), or a slow drip of time
  const cleared = w.phase === 'clear'
  const done = w.boss
    ? 1 - Math.max(0, w.boss.hp) / (w.boss.max || 1)
    : Math.max(0, w.wave) / (w.room.waves?.length || 1)
  const k = cleared ? 1 : Math.min(0.999, Math.max(done, Math.min(0.8, w.time / 90)))
  const now = cleared && !boss ? z : Math.min(z - 1, a + Math.floor((z - a) * k))
  // a second fight on the same spot (a SECRET room) picks up where the first one stopped
  const s = SHOWN.get(run)
  const held = s && s.pos === run.pos && s.stage === run.stage ? mins(s.clock) : a
  const m = Math.max(CLOCKS.get(w) ?? a, now, held)
  CLOCKS.set(w, m)
  return hhmm(m)
}
// the clock the HUD stopped on for this run (GAME OVER's REACHED line reads it)
export function shownClock(run) {
  const s = SHOWN.get(run)
  // only for the room it was drawn in: a run that has moved on reads its own clock
  return s && s.pos === run.pos && s.stage === run.stage ? s.clock : run.clock()
}

// A payout lands in one frame (BOUNTY 5,000, MID BOSS 10,000, the gold toad) and its pop may be a
// word with no number: the HUD names the sum under the HITS block for a moment. View only: it
// reads the score's own jump between two drawn frames (a gap in drawing, a hidden tab, is not one).
const GAINS = new WeakMap() // world -> { score, at, n, t }
const GAIN_MIN = 4000
const GAIN_LIFE = 1.6
const LOST_LIFE = 0.8 // a cut chain's LOST stays up less than a BANK
function payout(w, run) {
  let s = GAINS.get(w)
  if (!s) GAINS.set(w, (s = { score: run.score, at: w.time, n: 0, t: -9 }))
  const d = run.score - s.score
  const dt = w.time - s.at
  s.score = run.score
  s.at = w.time
  if (d >= GAIN_MIN && dt <= 0.1) {
    s.n = w.time - s.t < GAIN_LIFE ? s.n + d : d
    s.t = w.time
  }
  return w.time - s.t < GAIN_LIFE ? s : null
}

// The ball gauge (view/ball.js) draws at its own spot; the HUD moves it beside the SP stocks, so
// the player's three meters (HP, SP, the ball) sit together in the left block.
const BALL_X = 140 - 257,
  BALL_Y = 3
// ---------- the top bar ----------
// About eight readouts, as on the cabinets: face, lives and score; HP (amber is what a hit back
// can win); SP stocks and the ball; the street's name and one line under it; STAGE and the
// clock. Charms, coins, cards and the route live in PAUSE and BUILD and pop up only on a change.
export function drawHud(w, run, o = {}) {
  const p = w.player
  const b = w.b
  const sl = slotOf(w)
  const duel = isDuel(w, sl)
  const kit = w.belt ? kitPop(w, run) : null
  // what is on screen this frame (view/hudplan.js readouts): each widget below asks the list
  const line =
    !duel && w.belt && hudOn(run, 'strip') ? stripNow(w, o.hit || 'Z', o.paused ? null : o.misses) : null
  const relay = w.phase !== 'clear' && w.belt && onBase(w, p) && !shotWord(w)
  const bank = !!(w.banked && w.time - w.banked.t < (w.banked.lost ? LOST_LIFE : 1.2))
  // (read only while the fight is on, as before: a room's clear bonus is no payout)
  const gain = w.phase !== 'clear' ? payout(w, run) : null
  const paid = !!gain && !(w.time - w.localPayout < GAIN_LIFE)
  const taught = !!w.tipBox || (duel && ['warning', 'move'].includes(duelLine(w, sl, { jump: o.jump }).tone))
  const show = new Set(readouts(w, run, { line: !!line, kit: !!kit, relay, bank, payout: paid, taught }))
  g.alpha(0.91)
  g.rect(0, 0, W, 31, '#070720')
  g.alpha(1)
  g.rect(0, 31, W, 1, '#393155')
  for (const x of duel ? [211, 268] : [211, 424]) g.rect(x, 3, 1, 25, '#363156')
  const ch = CHARACTERS[run.char]
  const maxHp = b.maxHp
  const hp = Math.max(0, p.hp)
  const low = hp / maxHp < 0.3
  const blink = low && Math.floor(w.time * 4) % 2
  frame(1, 1, 30)
  sluggerHead(run.char, ch, 3, 3, paletteOf(run.char, run.color))
  if (blink) g.box(2, 2, 28, 28, RED)
  g.text(ch.en, 34, NAME_Y, { f: 'm', c: CREAM })
  lifeIcon(run.char, 81, 5)
  g.text('×' + run.lives, 88, 0, { f: 's', c: CREAM })
  if (show.has('score')) g.text(pad(run.score, 8), 208, NAME_Y, { f: 'm', c: CREAM, align: 'right' })
  const claim = w.belt && p.claimUntil > w.time && hp > 0 ? Math.min(p.claim, maxHp - hp) : 0
  const lag = lagOf(p, hp, maxHp, w.time)
  meter(34, BAR_Y, HP_W, 8, hp, lag, maxHp, low ? HURT : JADE, {
    alert: blink,
    marks: 10,
    fresh: w.time - p.hpLagT < 0.1,
    claim,
    fading: p.claimUntil - w.time < 1.2 && Math.floor(w.time * 8) % 2,
  })
  // Gold always marks exactly the two stocks the next SPECIAL will take.
  if (show.has('sp')) spStocks(w, p)
  // the dodge pips only while one is spent; the steel step's shield while it holds
  if (show.has('dodge'))
    for (let i = 0; i < b.dodges; i++) {
      const x = 166 + i * 8
      const ready = i < p.dodges
      for (let dy = 0; dy < 7; dy++) {
        const a = x + (3 - Math.abs(dy - 3))
        g.rect(a, 23 + dy, 3, 1, ready ? '#d6c4ff' : '#473d70')
      }
      if (i === p.dodges) g.rect(x, 29, Math.round((7 * p.dodgeCd) / b.dodgeRefill), 1, '#cba9ff')
    }
  if (show.has('shield')) {
    const x = 202
    for (let dy = 0; dy < 7; dy++) {
      const a = Math.max(0, dy - 3)
      g.rect(x + a, 23 + dy, 7 - 2 * a, 1, GOLD)
      if (dy > 0 && dy < 5) g.rect(x + 1 + a, 23 + dy, 5 - 2 * a, 1, '#8a573b')
    }
  }
  if (show.has('boss')) drawDuel(w, sl, { jump: o.jump })
  if (show.has('ball')) {
    g.ctx.save()
    g.ctx.translate(BALL_X, BALL_Y)
    ballGauge(w)
    g.ctx.restore()
  }
  if (show.has('street')) drawStrip(w, line)
  if (show.has('hi')) {
    // a room off the street (the BONUS): the high score takes the middle
    g.text('HI', 300, 2, { f: 's', c: GOLD })
    g.text(pad(Math.max(o.hi || 0, run.score), 8), 300, 10, { f: 'm', c: '#c8c0e0' })
  }
  const clock = nightClock(w, run)
  SHOWN.set(run, { clock, pos: run.pos, stage: run.stage })
  const edge = duel ? 240 : W - 4
  const align = duel ? 'center' : 'right'
  g.text('STAGE ' + (run.stage + 1), edge, 2, { f: 's', c: CYAN, align })
  if (hudOn(run, 'clock')) g.text(clock, edge, 12, { f: 'l', c: CREAM, align })
  if (show.has('enemy')) drawSlot(w, sl)
  // ---- what you are holding, under the enemy slot, which keeps its place whether or not anyone
  // is in it, so it never jumps ----
  const held = show.has('held') && p.held
  if (held) {
    g.alpha(0.72)
    g.rect(2, KIT_Y, 34, 15, INK)
    g.alpha(1)
    itemIcon(held.kind, 11, KIT_Y + 13, { t: w.time })
    g.text('×' + held.uses, 20, KIT_Y + 4, { f: 's', c: CREAM })
  }
  if (show.has('kit')) drawKit(w, run, kit, held ? KIT_Y + 18 : KIT_Y)
  // ---- combo ----
  if (w.phase === 'clear') return drawResult(w, o)
  if (show.has('relay')) {
    // the way to run and the button, until she has done it twice; then the way alone
    const way = p.running || p.held ? 'RUN' : p.dir === 1 ? '→' : '←'
    const key = knows(run, 'runSwings') ? (p.dir === 1 ? '→' : '←') : way + ' + ' + (o.hit || 'Z')
    const at = w.combo >= 3 ? 67 : 47
    const r = Math.max(key.length > 1 ? 50 : 30, g.measure(key, 'm') + 10)
    g.rect(W - 11 - r, at - 2, r, 16, INK)
    g.text(key, W - 16, at, { f: 'm', c: GOLD, align: 'right' })
    g.rect(W - 10 - r, at + 12, Math.round(((r - 2) * (p.relay.until - w.time)) / 3.2), 1, GOLD)
  }
  if (show.has('hits')) {
    const k = w.comboT / (2.4 + w.b.comboTime)
    const big = w.combo >= 50 ? GOLD : w.combo >= 20 ? '#ff8a3d' : CREAM
    // each hit kicks the number up a pixel or two and flashes it white
    const since = w.time - (w.comboHitT ?? -1)
    const y = 44 - (since < 0.05 ? 2 : since < 0.09 ? 1 : 0)
    const ten = w.combo % 10 === 0 && since < 0.12
    g.text(String(w.combo), W - 40, y, {
      f: 'xl',
      c: since < 0.04 || ten ? '#ffffff' : big,
      align: 'right',
      ol: INK,
    })
    g.text('HITS', W - 36, y + 5, { f: 'm', c: RED, ol: INK })
    g.rect(W - 86, y + 18, 70, 2, INK)
    g.rect(W - 86, y + 18, Math.round(70 * k), 2, big)
    // the move's name, for a moment: the only words under the count
    if (show.has('call'))
      g.text(p.call.title, W - 16, y + 22, { f: 'm', c: p.call.gold ? GOLD : CYAN, align: 'right', ol: INK })
  } else if (show.has('bank') && w.banked.lost) {
    // a chain worth a bank cut short by a hit: its count goes grey, cracks and drops off the HUD
    const k = (w.time - w.banked.t) / LOST_LIFE
    const n = String(w.banked.hits ?? w.banked.n)
    const y = 44 + Math.round(26 * k * k)
    if (k < 0.7 || Math.floor(k * 24) % 2) {
      g.text(n, W - 40, y, { f: 'xl', c: k < 0.08 ? CREAM : '#8a83a8', align: 'right', ol: INK })
      const x = W - 40 - g.measure(n, 'xl')
      for (let i = 0; i < 9; i++) g.rect(x + 2 + i * 2 + (i % 2), y + 4 + i, 2, 1, INK)
    }
  } else if (show.has('bank'))
    // the chain just paid out in gold
    g.text((w.banked.named === false ? '+' : 'BANK  +') + commas(w.banked.n), W - 16, 48, {
      f: 'm',
      c: GOLD,
      align: 'right',
      ol: INK,
    })
  // ---- a payout's sum, under the HITS block ----
  if (show.has('payout'))
    g.text('+' + commas(gain.n), W - 16, 80, {
      f: 'm',
      c: w.time - gain.t < 0.1 ? '#ffffff' : GOLD,
      align: 'right',
      ol: INK,
    })
  // ---- bonus timer ----
  if (show.has('timer')) {
    g.text(BONUS[w.room.bonus || 'derby'].en, W / 2, 38, { f: 'm', c: CYAN, align: 'center', ol: INK })
    g.text(String(Math.ceil(w.timer ?? w.room.timer)), W / 2, 50, {
      f: 'xl',
      c: CREAM,
      align: 'center',
      ol: INK,
    })
    // what the room counts: signs knocked down, or HOME RUNS (the derby keeps no HITS)
    const count = w.cage ? 'TARGETS ' + w.cage.hits : 'HOME RUNS ' + w.stats.homer
    g.text(count, W / 2, 74, { f: 's', c: GOLD, align: 'center', ol: INK })
  }
  // ---- room modifier: its name, and what it is counting ----
  // (HOME RUN! stands in its place for a moment)
  if (show.has('mod') && !shotHolds(w)) drawMod(w)
  drawResult(w, o)
}
// SP: five stocks. Each fills cyan; the two the next SPECIAL will take turn gold.
function spStocks(w, p) {
  const sp = p.sp
  const n = Math.floor(sp / SP_UNIT)
  const twin = spellCost(sp) === 2
  g.text('SP', 34, 21, { f: 's', c: twin ? SPELL_GOLD : n ? CYAN : '#86b4dc' })
  for (let i = 0; i < SP_STOCKS; i++) {
    const x = 59 + i * 13
    const fill = clamp(sp / SP_UNIT - i, 0, 1)
    g.rect(x - 1, 23, 13, 7, INK)
    enamel(x, 24, 11, 5, STEEL)
    const lit = i < n
    const hot = twin && lit && i >= n - 2
    enamel(
      x,
      24,
      lit ? 11 : Math.floor(11 * fill),
      5,
      hot
        ? ['#ffffdc', '#ffe897', SPELL_GOLD, '#df6a24']
        : lit
          ? ['#ffffff', '#b0ffff', CYAN, '#138bcd']
          : ['#9fc3ff', '#5ea7eb', '#358ad6', '#385194']
    )
    if (lit) {
      const t = Math.floor(w.time * 30 - i * 6) % 48
      if (p.st === 'charge' && p.focus > 0 && i === n - 1) {
        enamel(x, 24, Math.round(11 * p.focus), 5, ['#fff1ff', '#ffc8ff', '#db77ff', '#8b3fc8'])
      } else if (t > 0 && t < 10) g.rect(x + t, 24, 2, 5, CREAM)
    }
  }
}
// ---------- the kit slot ----------
// A charm, a treasure, a duo, a ball level, a card or coins came in: its icon (and a short name)
// for a moment.
const KIT_H = 19
function kitBox(w, run, kit, y) {
  let width = 0
  if (kit.kind === 'charm') {
    const c = kit.id && charmById[kit.id]
    width = 4 * 13 + 4 + (c ? g.measure(c.en + lvOf(run, kit.id), 's') + 6 : 0)
  } else if (kit.kind === 'relic') width = 22 + g.measure(relicById[kit.id]?.en || '', 's')
  else if (kit.kind === 'duo') width = 2 * 13 + 8 + g.measure(duoById[kit.id]?.en || '', 's')
  else if (kit.kind === 'ball') width = 22 + g.measure(ballLabel(run), 's')
  else if (kit.kind === 'card') width = 43 + g.measure(cardLabel(run), 's')
  else width = 16 + g.measure(String(run.coins), 's')
  return { x0: 2, x1: 2 + width + 4, y0: y, y1: y + KIT_H }
}
const lvOf = (run, id) => {
  const lv = run.charms.find((c) => c.id === id)?.lv || 1
  return lv > 1 ? '  LV' + lv : ''
}
const ballLabel = (run) => {
  const id = lastBall(run)
  const lv = run.stitches.levels[id] || 1
  return SCHOOLS[id].en + (lv >= 3 ? '  각성' : '  LV' + lv)
}
// the ball's newest level: the road this stage paid, or the first colour
const lastBall = (run) => run.stitches.roads?.[run.stage]?.id || run.stitches.first
const cardLabel = (run) => 'CARDS ' + run.cards.filter(Boolean).length + '/5'
function drawKit(w, run, kit, y) {
  const box = kitBox(w, run, kit, y)
  const k = w.time - kit.t
  const out = Math.min(1, (KIT_LIFE[kit.kind] - k) * 4)
  // slides in from the left edge, as the old cabinets popped an item
  const dx = Math.round(-Math.max(0, 1 - k * 10) * 24)
  g.alpha(0.72 * out)
  g.rect(box.x0 + dx, y, box.x1 - box.x0, KIT_H, INK)
  g.alpha(out)
  const flash = Math.floor(k * 10) % 2 === 0 && k < 0.6
  if (kit.kind === 'charm') {
    let cx = 4 + dx
    for (const slot of Object.keys(SLOTS)) {
      const c = run.charms.find((c) => charmById[c.id].slot === slot)
      if (c)
        talisman(cx + 1, y + 2, SCHOOLS[charmById[c.id].school], {
          w: 11,
          h: 15,
          f: 'm',
          band: 2,
          fold: 1,
          frame: false,
        })
      else {
        g.rect(cx, y + 1, 13, 17, INK)
        g.rect(cx + 5, y + 8, 2, 2, '#4a4078')
      }
      if (c && c.id === kit.id && flash) g.box(cx, y + 1, 13, 17, '#ffffff')
      cx += 13
    }
    const c = kit.id && charmById[kit.id]
    if (c) g.text(c.en + lvOf(run, kit.id), cx + 4, y + 6, { f: 's', c: SCHOOLS[c.school].color })
  } else if (kit.kind === 'relic') {
    const r = relicById[kit.id]
    if (r) {
      icon(r.icon, 11 + dx, y + 9, 14)
      if (flash) g.box(3 + dx, y + 1, 16, 17, '#ffffff')
      g.text(r.en, 22 + dx, y + 6, { f: 's', c: GOLD })
    }
  } else if (kit.kind === 'duo') {
    const d = duoById[kit.id]
    if (d) {
      d.need.forEach((school, i) =>
        talisman(5 + i * 13 + dx, y + 2, SCHOOLS[school], {
          w: 11,
          h: 15,
          f: 'm',
          band: 2,
          fold: 1,
          frame: false,
        })
      )
      if (flash) g.box(4 + dx, y + 1, 26, 17, '#ffffff')
      g.text(d.en, 34 + dx, y + 6, { f: 's', c: GOLD })
    }
  } else if (kit.kind === 'ball') {
    const id = lastBall(run)
    spiritBall(12 + dx, y + 9, id, flash)
    g.text(ballLabel(run), 22 + dx, y + 6, { f: 's', c: SCHOOLS[id].color })
  } else if (kit.kind === 'card') {
    cardRow(4 + dx, y + 5, run.cards)
    g.text(cardLabel(run), 41 + dx, y + 5, { f: 's', c: '#c8c0e0' })
  } else {
    coin(10 + dx, y + 10, 9)
    g.text(String(run.coins), 18 + dx, y + 5, { f: 's', c: GOLD })
  }
  g.alpha(1)
}
// The same sightline for lieutenants and the six district bosses. The words beside the name
// come from view/hudplan.js duelLine: a move is named until it has been answered, then the name
// stands alone.
const DUEL_C = { open: CYAN, move: GOLD, read: READ_C, name: '#c8c0e0' }
function drawDuel(w, sl, keys) {
  const foe = sl.e
  const call = duelLine(w, sl, keys)
  const warning = call.tone === 'warning'
  const left = 272
  const at = 446
  const hp = Math.max(0, foe.hp)
  const lag = lagOf(foe, hp, foe.max, w.time, sl.rate)
  const name = call.title
  const seconds = foe.st === 'stagger'
  const value = Math.ceil((100 * hp) / foe.max) + '%'
  const start = left + g.measure(name, 'm') + 7
  const available = at - start - g.measure(value, 's') - 4
  // a call with a key that does not fit drops the key before it drops a size
  let cue = call.arrow ? call.cue + ' ' + call.arrow : call.cue
  if (call.bare && g.measure(cue, 'm') > available) cue = call.bare
  const f = g.measure(cue, 'm') <= available ? 'm' : 's'
  g.text(name, left, NAME_Y, { f: 'm', c: '#ff8870' })
  g.text(cue, start, f === 'm' ? NAME_Y : 0, {
    f,
    c: warning ? (Math.floor(w.time * 8) % 2 ? RED : CREAM) : DUEL_C[call.tone],
  })
  g.text(value, at, 0, { f: 's', c: CREAM, align: 'right' })
  meter(left, BAR_Y, HP_W, 8, hp, lag, foe.max, CRIMSON, {
    phases: sl.phases,
    fresh: w.time - foe.hpLagT < 0.1,
  })
  pressure(w, foe, left, 21, HP_W - (seconds ? 26 : 0))
  frame(449, 1, 30)
  g.rect(451, 3, 26, 26, SLOT_BG)
  // the sprite's own window reads at this size; the shrunk painting only stands in for one
  if (foe.def.face && !PORTRAITS[foe.def.sprite?.[0]]) g.image(foe.def.face + '_map', 452, 4)
  else headShot(foe, 452, 4, PORTRAIT_S)
  if (w.time - foe.hpLagT < 0.07) g.box(450, 2, 28, 28, CREAM)
}
// Draw the two foot lines outside the silhouettes. Keep the arrow on
// the open side even when the batter and the last ghost share a corner.
function showStep(w, { foe, side }) {
  const p = w.player
  const a = Math.round(g.atX(w, p.x)),
    b = Math.round(g.atX(w, foe.x))
  const y = Math.round(g.atY(w, p.y)),
    target = Math.round(g.atY(w, foe.y))
  const left = Math.min(a, b),
    right = Math.max(a, b)
  const off = Math.round(35 * g.lens.z)
  const x = left + right > W ? left - off : right + off
  const base = target - 5 * side
  for (const [color, border] of [
    [INK, 2],
    [CYAN, 0],
  ]) {
    g.line(x - 5, y, x + 5, y, color, 2 + border)
    g.line(x, y, x, base, color, 3 + border)
    for (const dir of [-1, 1]) g.line(x, base, x + 5 * dir, base - 5 * side, color, 3 + border)
    g.line(x - 8, target, x + 8, target, border ? color : CREAM, 2 + border)
  }
}

// The top bar's middle: the street's name on top, one line under it (view/hudplan.js stripLine).
// Red is danger, gold a choice to make now, cyan what the street wants.
const STRIP_X = 318,
  STRIP_W = 206
const LINE_C = { danger: RED, prompt: GOLD, ball: CYAN, hint: CYAN, objective: CYAN }
// The line this frame (view/hudplan.js stripCues and stripLine; the ball's call and the footwork
// hint are added here). While a wind-up with an answer is on screen neither of those takes it.
function stripNow(w, hit, misses) {
  const cues = stripCues(w, hit)
  // a clean return already says JUST HIT where it happened; the strip keeps the ball's how-to
  const ball = !cues.tell && !cues.danger && !ballResult(w) && ballCue(w, hit)
  const footwork = !cues.tell && !cues.danger && !ball && footworkCue(w, misses, hit)
  if (footwork?.step) showStep(w, footwork.step)
  return heldLine(w, stripLine(w, { ...cues, ball, footwork: footwork?.text }))
}
function drawStrip(w, line) {
  const name = w.room.name || ''
  g.text(name, STRIP_X, 2, { f: g.measure(name, 'm') < STRIP_W ? 'm' : 's', c: '#c8c0e0', align: 'center' })
  if (!line) return
  const warn = line.kind === 'warning'
  const color = warn ? (Math.floor(w.time * 8) % 2 ? RED : CREAM) : line.color || LINE_C[line.kind]
  g.text(line.text, STRIP_X, 16, {
    f: g.measure(line.text, 'm') < STRIP_W ? 'm' : 's',
    c: color,
    align: 'center',
  })
}
function drawResult(w, o) {
  const run = w.run
  // a banner said mid-fight takes the strip under the top bar; the area's hazard and a FEAT plate
  // stack under it
  const bn = liveBanner(w, o.paused)
  const strip = bn && !BIG_BANNERS.has(bn.text)
  // HOME RUN! stands where the plates do: they are there again when it goes
  if (shotHolds(w) && (strip || !bn)) return
  if (w.phase !== 'clear') {
    drawGim(gimPlate(w, o.paused))
    drawToast(toastPlate(w, run, o.paused))
  }
  // ---- banner ----
  // The big centre band is the end of a room (CLEAR, PERFECT, K.O., TIME UP). Anything said while
  // the fight is on (RAGE, BOUNTY, GET UP, HERE WE GO, EXTEND, SWEEP) is a slim strip under the top
  // bar, so it never crosses a fighter, a lane telegraph or the words over them. Floating words
  // keep off either (view/world.js noGo); a paused fight shows neither.
  if (bn) {
    const k = Math.max(0, 1 - bn.t / bn.life - clearDelay(w) / bn.life)
    const inT = Math.min(1, k * 8)
    const dx = slideX(k)
    if (strip) {
      const tw = g.measure(bn.text, 'l')
      const { x, y, bw } = bannerPlate(w, o.paused)
      g.alpha(0.8 * inT)
      g.rect(x + dx, y, bw, STRIP_H, INK)
      g.alpha(1)
      g.rect(x + dx, y, bw, 1, bn.color)
      // the word and its line share a baseline
      g.text(bn.text, x + dx + 8, y + 1, { f: 'l', c: bn.color, ol: INK })
      if (bn.sub) g.text(bn.sub, x + dx + 16 + tw, y + 4, { f: 'm', c: CREAM, ol: INK })
    } else {
      const y = clearY(w)
      // (no band over a boss still falling: the tall ones' heads are up there)
      g.alpha(w.lastBoss ? 0 : 0.6 * inT)
      g.rect(0, y - 4, W, bn.sub ? 44 : 32, INK)
      g.alpha(1)
      const x = W / 2 + dx
      g.text(bn.text, x, y, { f: 'l', c: bn.color, align: 'center', s: 2, ol: INK })
      if (bn.sub) g.text(bn.sub, x, y + 30, { f: 'm', c: CREAM, align: 'center' })
    }
  }
}
const BIG_BANNERS = new Set(['CLEAR', 'PERFECT', 'K.O.', 'TIME UP'])
const STRIP_H = 17
// a short slide: from half a screen away a strip crossed the HITS counter on its way in
const slideX = (k) => Math.round((1 - Math.min(1, k * 8)) * 28)
// the top of the plates under the top bar's middle: below the BONUS timer or the room modifier
const centreTop = (w) =>
  w.room.timer && w.phase === 'fight'
    ? 83
    : showMod(w) || (!w.belt && slotOf(w)?.big)
      ? SLOT_Y + SLOT_H + 2
      : 35

// The strip under the top bar holds a column, top down: a banner said mid-fight, the area's
// hazard, a FEAT plate. Each is worked out from w alone, so the HUD and the floating words
// (view/world.js noGo, drawn first) read the same boxes in the same frame.
// Let the last swing read before showing the grade. Keep the result above
// the batter, or move it to the opposite half if she is airborne.
const clearDelay = (w) =>
  w.phase === 'clear' && BIG_BANNERS.has(w.banner?.text) ? (w.room.kind === 'boss' ? 0.38 : 0.52) : 0
const liveBanner = (w, paused) => !paused && !(w.phaseT < clearDelay(w)) && w.banner
export const bigBanner = (w) => !!liveBanner(w) && BIG_BANNERS.has(w.banner.text)
const clearY = (w) => (w.phase === 'clear' ? 42 : 96)
export function bannerPlate(w, paused = false) {
  const bn = liveBanner(w, paused)
  if (!bn) return null
  if (BIG_BANNERS.has(bn.text)) {
    const y = clearY(w)
    return { big: true, box: { x0: 0, x1: W, y0: y - 4, y1: y - 4 + (bn.sub ? 44 : 32) } }
  }
  const bw = g.measure(bn.text, 'l') + (bn.sub ? 8 + g.measure(bn.sub, 'm') : 0) + 16
  // a wide strip keeps clear of a grunt's slot (a boss's or a bounty's pushes the strip under it)
  const sl = slotOf(w)
  const x = Math.max(Math.round(W / 2 - bw / 2), sl && !sl.big ? slotRight(w, sl) + 3 : 0),
    y = centreTop(w)
  const left = x + slideX(1 - bn.t / bn.life)
  return { x, y, bw, h: STRIP_H, box: { x0: left, x1: left + bw, y0: 0, y1: y + STRIP_H } }
}
// below the banner strip when one shows
const stripBelow = (w, paused) => {
  const b = bannerPlate(w, paused)
  return b && !b.big ? STRIP_H + 2 : 0
}

// Each area names its hazard (sim/gimmicks.js) as it starts: a plate in the strip, never over the
// floor. It waits for the strip to be free: a banner there, the fade between areas, and LAST
// CAR's own banner and GO arrow all go first, so the start of a room says one thing at a time.
const GIM_LIFE = 2.4
const GIM_H = 13
export function gimPlate(w, paused = false) {
  if (w.gimArea !== w.area) {
    w.gimArea = w.area
    w.gimT = null
  }
  const gm = w.gim && GIMMICKS[w.gim.kind]
  if (!gm || paused || w.boss || (w.belt && w.device)) return null
  if (w.gimT == null) {
    const bn = w.banner
    // (the two treasure signs before a boss are enough to read at once)
    const busy =
      (bn && !BIG_BANNERS.has(bn.text)) ||
      w.trans ||
      (w.strip && (!w.strip.on || w.strip.cue > 0)) ||
      w.pickups.some(onRoad)
    if (busy) return null
    w.gimT = w.time
  }
  const k = w.time - w.gimT
  // A beginner needs the release cue before the first swing. The area name
  // already appears during READY, so yield to the tip sooner in this room.
  if (k > (w.room.opener && !w.area ? 1.55 : GIM_LIFE)) return null
  const ew = g.measure(gm.en, 'm'),
    kw = g.measure(gm.kr, 's')
  const bw = ew + 6 + kw + 16
  const sl = slotOf(w)
  const x = Math.max(Math.round(W / 2 - bw / 2), sl && !sl.big ? slotRight(w, sl) + 3 : 0)
  const y = centreTop(w) + stripBelow(w, paused)
  const left = x + slideX(k)
  return { gm, k, x, y, bw, ew, box: { x0: left, x1: left + bw, y0: 0, y1: y + GIM_H } }
}
// The first charge / reflect lesson can be live while an area introduces its hazard.
// Keep the enemy's HP digits and the combo timer legible. Only a wide
// hint needs the second row, short cues still sit at the top.
export function tipPlate(w, width) {
  let y = (gimPlate(w)?.box.y1 ?? centreTop(w)) + 3
  const sl = slotOf(w)
  const min = sl && !sl.big && y < SLOT_Y + SLOT_H ? slotRight(w, sl) + 4 : 0
  let x = Math.max(Math.round((W - width) / 2), min)
  if (x + width > W - 96) {
    y = Math.max(y, SLOT_Y + SLOT_H + 3)
    x = Math.round((W - width) / 2)
  }
  return { x0: x, x1: x + width, y0: y, y1: y + 18 }
}
function drawGim(gp) {
  if (!gp) return
  const { gm, k, x, y, bw, ew } = gp
  // slides in as a banner does, fades on the way out
  const inT = Math.min(1, k * 8)
  const out = Math.min(1, (GIM_LIFE - k) * 5)
  const dx = slideX(k)
  g.alpha(0.8 * inT * out)
  g.rect(x + dx, y, bw, GIM_H, INK)
  g.alpha(out)
  g.rect(x + dx, y, bw, 1, gm.color)
  g.text(gm.en, x + dx + 8, y + 3, { f: 'm', c: gm.color })
  g.text(gm.kr, x + dx + 14 + ew, y + 4, { f: 's', c: CREAM })
  g.alpha(1)
}
// every box the HUD keeps under the top bar this frame, for the floating words to keep out of
export function hudBoxes(w, run, paused = false) {
  const boxes = [bannerPlate(w, paused), gimPlate(w, paused), toastPlate(w, run, paused)]
    .filter(Boolean)
    .map((p) => p.box)
  const sl = slotOf(w)
  if (sl && !(w.belt && sl.big)) boxes.push({ x0: 0, x1: slotRight(w, sl), y0: 0, y1: SLOT_Y + SLOT_H + 1 })
  // the kit pop under the slot
  const kit = w.belt && hudOn(run, 'kit') ? kitPop(w, run) : null
  if (kit) boxes.push(kitBox(w, run, kit, w.player.held ? KIT_Y + 18 : KIT_Y))
  return boxes
}

// The clock is for the extra points only. After a short notice, give the HUD its space back
// (showMod, view/hudplan.js).
export { showMod }
function drawMod(w) {
  const m = MODS[w.mod]
  let line = null,
    col = CREAM
  if (w.mod === 'horde') line = 'KO ' + w.hordeKO
  else if (w.mod === 'siege' && w.stall)
    ((line = w.stall.hp > 0 ? 'STALL ' + w.stall.hp + '/' + w.stall.max : 'STALL LOST'),
      (col = w.stall.hp > 4 ? CREAM : RED))
  else if (parClock(w)) {
    const left = (w.room.par || 0) - w.time
    line = left >= 0 ? mmss(Math.ceil(left)) : '보너스 종료'
    col = left < 0 ? '#aeb7cd' : left > 10 ? CREAM : Math.floor(w.time * 4) % 2 ? RED : CREAM
  }
  // which car the view is in: ■■□
  const car = w.strip ? ' ' + w.room.cars.map((_, i) => (i * W <= w.cam.x + VW / 2 ? '■' : '□')).join('') : ''
  g.text(m.en + car, W / 2, 34, { f: 's', c: m.color, align: 'center', ol: INK })
  const big = parClock(w) && w.time <= (w.room.par || 0)
  if (line) g.text(line, W / 2, 43, { f: big ? 'l' : 'm', c: col, align: 'center', ol: INK })
}

// A feat earned in this room: a short plate under the top bar (below the room modifier or the
// BONUS timer when they show), never over the floor where telegraphs are drawn. Where it sits this
// frame, or null: drawHud draws it, and the floating words (view/world.js drawPops, drawn before
// the HUD) keep out of its box, so both read the same frame. Safe to call twice in one frame.
export function toastPlate(w, run, paused = false) {
  const got = run.gotFeats
  if (w.featSeen == null) w.featSeen = got.length
  if (w.toast && w.time - w.toast.t > 2.6) w.toast = null
  if (got.length > w.featSeen && !w.toast) {
    w.toast = { id: got[w.featSeen], t: w.time }
    w.featSeen++
  }
  const ts = w.toast
  if (!ts) return null
  const k = w.time - ts.t
  const f = featById[ts.id]
  const head = '★ FEAT  ' + f.en
  const sub = f.unlock ? 'NEW: ' + unlockName(f.unlock) : f.title ? 'TITLE: ' + f.title : ''
  const bw = Math.max(g.measure(head, 'm'), sub ? g.measure(sub, 's') : 0) + 16
  // under the mid-fight banner strip and the hazard plate when they show (a paused fight shows none)
  const gp = gimPlate(w, paused)
  const below = gp ? gp.y - centreTop(w) + GIM_H + 2 : stripBelow(w, paused)
  const y0 = centreTop(w) + 3 + below
  const y = y0
  const sl = slotOf(w)
  const x = Math.max(
    Math.round(W / 2 - bw / 2 + Math.max(0, 1 - k * 6) * 12),
    sl && !sl.big ? slotRight(w, sl) + 3 : 0
  )
  const h = sub ? 22 : 13
  return { head, sub, bw, x, y, h, box: { x0: x, x1: x + bw, y0: 0, y1: y0 - 3 + h } }
}
function drawToast(tp) {
  if (!tp) return
  const { head, sub, bw, x, y, h } = tp
  g.alpha(0.8)
  g.rect(x, y - 3, bw, h, INK)
  g.alpha(1)
  g.rect(x, y - 3, bw, 1, GOLD)
  g.text(head, x + Math.round(bw / 2), y, { f: 'm', c: GOLD, align: 'center' })
  if (sub) g.text(sub, x + Math.round(bw / 2), y + 10, { f: 's', c: CREAM, align: 'center' })
}
const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
