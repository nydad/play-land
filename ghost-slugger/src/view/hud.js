// In-fight HUD: arcade top bar, combo counter, boss bar, banners.
import * as g from '../core/gfx.js'
import { W, H, pad, clamp, commas } from '../core/util.js'
import { CHARACTERS } from '../data/characters.js'
import { charmById, SCHOOLS, SLOTS } from '../data/charms.js'
import { AFFIXES } from '../data/enemies.js'
import { talisman } from './ui.js'
import { coin } from './coin.js'
import { itemIcon } from './world.js'
import { cardRow } from './treasure.js'
import { comboBank } from '../sim/arcade.js'
import { BONUS, MODS } from '../sim/run.js'
import { GIMMICKS } from '../sim/gimmicks.js'
import { featById, unlockName } from '../data/feats.js'
import { paletteOf } from '../data/palettes.js'

const INK = '#05040e'
const CREAM = '#fff6e0'
const GOLD = '#ffcf3f'
const RED = '#ff4a5a'
const CYAN = '#5ef0ff'

// LIFE: a 9px head of the slugger you play. The baseball is the held item's icon (and lies on
// the floor as one), so it no longer stands for a life as well.
const HEADS = {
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

export function drawHud(w, run, o = {}) {
  const p = w.player
  const b = w.b
  // ---- top bar ----
  g.alpha(0.72)
  g.rect(0, 0, W, 30, INK)
  g.alpha(1)
  g.rect(0, 30, W, 1, '#2a1c48')
  const ch = CHARACTERS[run.char]
  g.imageHue(ch.face + '_hud', 3, 2, paletteOf(run.char, run.color))
  g.box(2, 1, 28, 28, CREAM)
  g.text(ch.en, 34, 2, { f: 's', c: GOLD })
  // life bar: red segments with a white lag bar
  const maxHp = b.maxHp
  const bw = 110
  const lag = (p.hpLag =
    p.hpLag == null ? p.hp : p.hpLag > p.hp ? Math.max(p.hp, p.hpLag - maxHp * 0.01) : p.hp)
  g.rect(33, 11, bw + 2, 7, INK)
  g.rect(34, 12, bw, 5, '#3a1020')
  g.rect(34, 12, Math.round((bw * lag) / maxHp), 5, '#ffe0e0')
  const low = p.hp / maxHp < 0.3
  g.rect(
    34,
    12,
    p.hp > 0 ? Math.max(1, Math.round((bw * Math.max(0, p.hp)) / maxHp)) : 0,
    5,
    low && Math.floor(w.time * 6) % 2 ? '#ff8a3d' : RED
  )
  g.rect(34, 12, p.hp > 0 ? Math.max(1, Math.round((bw * Math.max(0, p.hp)) / maxHp)) : 0, 1, '#ff9aa4')
  for (let i = 1; i < 10; i++) g.rect(34 + Math.round((bw * i) / 10), 12, 1, 5, 'rgba(5,4,14,0.5)')
  g.text(String(Math.ceil(Math.max(0, p.hp))), 34 + bw + 4, 9, { f: 's', c: low ? RED : CREAM })
  // spirit: three stocks
  const sp = p.sp
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 25
    const fill = clamp(sp - i * 100, 0, 100) / 100
    g.rect(x, 20, 23, 5, INK)
    g.rect(x + 1, 21, 21, 3, '#10303a')
    g.rect(
      x + 1,
      21,
      Math.round(21 * fill),
      3,
      fill >= 1 ? (Math.floor(w.time * 8) % 2 ? CYAN : '#c8ffff') : '#2a8a9a'
    )
  }
  // dodges
  for (let i = 0; i < b.dodges; i++) {
    const on = i < p.dodges
    g.rect(112 + i * 7, 20, 5, 5, on ? '#7dff9a' : '#1c3a2a')
  }
  // lives: a 9px head, the size of the 엽전 by the coin count; both icons are centred on the
  // digits beside them (font s digits sit on rows 20-26)
  lifeIcon(run.char, 150, 23)
  g.text('×' + run.lives, 158, 18, { f: 's', c: CREAM })
  // charms: four slots, each a small talisman (font m: the 7px hanja of font s don't read);
  // an empty slot shows a dim dot
  let cx = 176
  for (const slot of Object.keys(SLOTS)) {
    const c = run.charms.find((c) => charmById[c.id].slot === slot)
    if (c)
      talisman(cx + 1, 2, SCHOOLS[charmById[c.id].school], {
        w: 11,
        h: 15,
        f: 'm',
        band: 2,
        fold: 1,
        frame: false,
      })
    else {
      g.rect(cx, 1, 13, 17, INK)
      g.rect(cx + 1, 2, 11, 15, '#1a1430')
      g.rect(cx + 5, 8, 2, 2, '#4a4078')
    }
    cx += 13
  }
  if (run.duos.length) g.text('+' + run.duos.length, cx + 1, 5, { f: 's', c: GOLD })
  coin(182, 23, 9)
  g.text(String(run.coins), 192, 18, { f: 's', c: GOLD })
  // score
  g.text('SCORE', 262, 2, { f: 's', c: RED })
  g.text(pad(run.score, 8), 262, 10, { f: 'l', c: CREAM })
  // a live boss takes the HI slot: name up top, its bar under the score (the floor stays clear)
  const boss = w.boss
  const bossOn = boss && (!boss.dead || boss.t < 1.5) && w.phase !== 'intro'
  // an ELITE room's bounty gets the same bar while it stands
  const foe = !bossOn && w.foe && !w.foe.dead && w.foe.st !== 'enter' ? w.foe : null
  if (!bossOn && !foe) {
    g.text('HI', 346, 2, { f: 's', c: GOLD })
    g.text(pad(Math.max(o.hi || 0, run.score), 8), 346, 10, { f: 'm', c: '#c8c0e0' })
  }
  // stage / clock
  g.text('STAGE ' + (run.stage + 1), W - 4, 2, { f: 's', c: CYAN, align: 'right' })
  const clock = run.clock()
  g.text(clock, W - 4, 12, { f: 'l', c: CREAM, align: 'right' })
  // the target and boss bars under the score stop short of the clock (font l digits reach row 26)
  const barEnd = W - 8 - g.measure(clock, 'l')
  // ---- what you are holding: under the portrait, with its uses ----
  const held = p.held
  if (held) {
    g.alpha(0.72)
    g.rect(2, 32, 34, 15, INK)
    g.alpha(1)
    itemIcon(held.kind, 11, 45, { t: w.time })
    g.text('×' + held.uses, 20, 36, { f: 's', c: CREAM })
  }
  // ---- the baseball cards this credit holds: five slots, a FULL SET pays ----
  if (run.cards.some(Boolean)) {
    const cy = held ? 50 : 34
    // named, with the count, so a first look knows what the five slots are
    const label = 'CARDS ' + run.cards.filter(Boolean).length + '/5'
    g.alpha(0.72)
    g.rect(2, cy, 43 + g.measure(label, 's'), 12, INK)
    g.alpha(1)
    cardRow(4, cy + 2, run.cards)
    g.text(label, 41, cy + 1, { f: 's', c: '#c8c0e0' })
  }
  // ---- combo ----
  if (w.combo >= 3) {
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
    const mult = 1 + Math.min(w.combo, 100) / 50
    g.text('×' + mult.toFixed(1), W - 16, y + 22, { f: 's', c: '#c8c0e0', align: 'right', ol: INK })
    // what the chain is worth if it runs out before you are hit
    const bank = comboBank(w.combo)
    if (bank) g.text('+' + commas(bank * b.scoreMul), W - 86, y + 22, { f: 's', c: GOLD, ol: INK })
  } else if (w.banked && w.time - w.banked.t < 1.2) {
    // the chain just ended: paid, or struck off
    const bk = w.banked
    const blink = bk.lost && Math.floor((w.time - bk.t) * 8) % 2
    if (!blink)
      g.text((bk.lost ? 'LOST  ' : 'BANK  +') + commas(bk.n), W - 16, 48, {
        f: 'm',
        c: bk.lost ? '#8a80b0' : GOLD,
        align: 'right',
        ol: INK,
      })
  }
  // ---- bonus timer ----
  if (w.room.timer && w.phase === 'fight') {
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
  if (showMod(w)) drawMod(w)
  // a banner said mid-fight takes the strip under the top bar; the area's hazard and a FEAT plate
  // stack under it
  const bn = !o.paused && w.banner
  const strip = bn && !BIG_BANNERS.has(bn.text)
  drawGim(gimPlate(w, o.paused))
  drawToast(toastPlate(w, run, o.paused))
  // ---- target: the last foe you hit, name and life under the score ----
  const tg = w.target
  // only while there is a fight on: a name left over from the last wave means nothing on GO or the walk-off
  const live = w.phase === 'fight' && !w.trans
  if (live && !bossOn && !foe && tg && w.time - w.targetT < 2.2 && (!tg.dead || w.time - w.targetT < 0.5)) {
    const name =
      (tg.affix?.size
        ? [...tg.affix].map((a) => AFFIXES[a].name).join(' ') + ' '
        : tg.elite
          ? 'ELITE '
          : '') + tg.def.en
    g.text(name, 222, 22, { f: 's', c: tg.elite ? RED : GOLD })
    const bx = 222 + g.measure(name, 's') + 5,
      by = 24,
      bw2 = barEnd - bx
    const hp = Math.max(0, tg.hp)
    g.rect(bx - 1, by - 1, bw2 + 2, 5, INK)
    g.rect(bx, by, bw2, 3, '#2a0a14')
    g.rect(bx, by, hp > 0 ? Math.max(1, Math.round((bw2 * hp) / tg.max)) : 0, 3, '#e8c050')
  }
  // ---- boss bar ----
  if (bossOn) {
    g.text(boss.def.en, 346, 1, { f: 'm', c: RED })
    g.text(boss.def.title, 346, 12, { f: 's', c: '#c8c0e0' })
    const bx = 222,
      by = 25,
      bw2 = barEnd - bx
    const hp = Math.max(0, boss.hp)
    boss.hpLag = boss.hpLag == null ? hp : boss.hpLag > hp ? Math.max(hp, boss.hpLag - boss.max * 0.004) : hp
    g.rect(bx - 1, by - 1, bw2 + 2, 7, CREAM)
    g.rect(bx, by, bw2, 5, '#2a0a14')
    g.rect(bx, by, Math.round((bw2 * boss.hpLag) / boss.max), 5, '#ffd0d0')
    g.rect(
      bx,
      by,
      hp > 0 ? Math.max(1, Math.round((bw2 * hp) / boss.max)) : 0,
      5,
      boss.phase >= 2 ? '#ff2040' : '#c0283a'
    )
    const marks = boss.def.ai === 'heukbeom' ? [0.62, 0.3] : [0.5]
    for (const m of marks) g.rect(bx + Math.round(bw2 * m), by - 2, 1, 9, CREAM)
    // poise: a thin gold line under the bar
    if (boss.poiseMax) g.rect(bx, by + 4, Math.round((bw2 * boss.poise) / boss.poiseMax), 1, GOLD)
  }
  if (foe) {
    g.text(foe.bounty.en, 346, 1, { f: 'm', c: RED })
    g.text('BOUNTY  ' + foe.bounty.kr, 346, 12, { f: 's', c: GOLD })
    const bx = 222,
      by = 25,
      bw2 = barEnd - bx
    const hp = Math.max(0, foe.hp)
    foe.hpLag = foe.hpLag == null ? hp : foe.hpLag > hp ? Math.max(hp, foe.hpLag - foe.max * 0.006) : hp
    g.rect(bx - 1, by - 1, bw2 + 2, 7, CREAM)
    g.rect(bx, by, bw2, 5, '#2a0a14')
    g.rect(bx, by, Math.round((bw2 * foe.hpLag) / foe.max), 5, '#ffd0d0')
    g.rect(bx, by, hp > 0 ? Math.max(1, Math.round((bw2 * hp) / foe.max)) : 0, 5, '#c0283a')
    if (!foe.open)
      g.rect(bx, by + 4, Math.round((bw2 * Math.min(foe.poise, foe.poiseMax)) / foe.poiseMax), 1, GOLD)
  }
  // ---- banner ----
  // The big centre band is the end of a room (CLEAR, PERFECT, K.O., TIME UP). Anything said while
  // the fight is on (RAGE, BOUNTY, GET UP, HERE WE GO, EXTEND, SWEEP) is a slim strip under the top
  // bar, so it never crosses a fighter, a lane telegraph or the words over them. Floating words
  // keep off either (view/world.js noGo); a paused fight shows neither.
  if (bn) {
    const k = 1 - bn.t / bn.life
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
      const y = 96
      g.alpha(0.6 * inT)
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
const slideX = (k) => Math.round((1 - Math.min(1, k * 8)) * (W / 2))
// the top of the plates under the top bar's middle: below the BONUS timer or the room modifier
const centreTop = (w) => (w.room.timer && w.phase === 'fight' ? 83 : showMod(w) ? 61 : 35)

// The strip under the top bar holds a column, top down: a banner said mid-fight, the area's
// hazard, a FEAT plate. Each is worked out from w alone, so the HUD and the floating words
// (view/world.js noGo, drawn first) read the same boxes in the same frame.
export function bannerPlate(w, paused = false) {
  const bn = !paused && w.banner
  if (!bn) return null
  if (BIG_BANNERS.has(bn.text)) {
    const y = 96
    return { big: true, box: { x0: 0, x1: W, y0: y - 4, y1: y - 4 + (bn.sub ? 44 : 32) } }
  }
  const bw = g.measure(bn.text, 'l') + (bn.sub ? 8 + g.measure(bn.sub, 'm') : 0) + 16
  const x = Math.round(W / 2 - bw / 2),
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
  if (!gm || paused || w.boss) return null
  if (w.gimT == null) {
    const bn = w.banner
    const busy = (bn && !BIG_BANNERS.has(bn.text)) || w.trans || (w.strip && (!w.strip.on || w.strip.cue > 0))
    if (busy) return null
    w.gimT = w.time
  }
  const k = w.time - w.gimT
  if (k > GIM_LIFE) return null
  const ew = g.measure(gm.en, 'm'),
    kw = g.measure(gm.kr, 's')
  const bw = ew + 6 + kw + 16
  const x = Math.round(W / 2 - bw / 2)
  const y = centreTop(w) + stripBelow(w, paused)
  const left = x + slideX(k)
  return { gm, k, x, y, bw, ew, box: { x0: left, x1: left + bw, y0: 0, y1: y + GIM_H } }
}
// The first charge / reflect lesson can be live while an area introduces its hazard.
export function tipTop(w) {
  return (gimPlate(w)?.box.y1 ?? centreTop(w)) + 3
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
  return [bannerPlate(w, paused), gimPlate(w, paused), toastPlate(w, run, paused)]
    .filter(Boolean)
    .map((p) => p.box)
}

// The clock is for the extra points only. After a short notice, give the HUD its space back.
const parClock = w => w.mod === 'timed' || w.mod === 'lastcar'
export function showMod(w) {
  return !!w.mod && w.phase !== 'clear' && (!parClock(w) || w.time <= (w.room.par || 0) + 1.6)
}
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
  const car = w.strip ? ' ' + w.room.cars.map((_, i) => (i * W <= w.cam.x + 160 ? '■' : '□')).join('') : ''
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
  const x = Math.round(W / 2 - bw / 2 + Math.max(0, 1 - k * 6) * 12)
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
  g.text(head, W / 2, y, { f: 'm', c: GOLD, align: 'center' })
  if (sub) g.text(sub, W / 2, y + 10, { f: 's', c: CREAM, align: 'center' })
}
const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
