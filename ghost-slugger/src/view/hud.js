// In-fight HUD: arcade top bar, combo counter, boss bar, banners.
import * as g from '../core/gfx.js'
import { W, H, pad, clamp } from '../core/util.js'
import { CHARACTERS } from '../data/characters.js'
import { charmById, SCHOOLS, SLOTS } from '../data/charms.js'
import { AFFIXES } from '../data/enemies.js'
import { talisman } from './ui.js'
import { coin } from './coin.js'

const INK = '#05040e'
const CREAM = '#fff6e0'
const GOLD = '#ffcf3f'
const RED = '#ff4a5a'
const CYAN = '#5ef0ff'

const BALL = [
  '..xxxxx..',
  '.xwwwwwx.',
  'xrwwwwwrx',
  'xwrwwwrwx',
  'xwrwwwrwx',
  'xwrwwwrsx',
  'xrwwwwsrx',
  '.xsssssx.',
  '..xxxxx..',
]
const BALL_C = { x: INK, w: CREAM, s: '#cfc2ac', r: '#e8343f' }
function ball(x, y) {
  BALL.forEach((row, j) => {
    for (let i = 0; i < row.length; i++)
      if (BALL_C[row[i]]) g.rect(x - 4 + i, y - 4 + j, 1, 1, BALL_C[row[i]])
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
  g.image(ch.face + '_hud', 3, 2)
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
    Math.round((bw * Math.max(0, p.hp)) / maxHp),
    5,
    low && Math.floor(w.time * 6) % 2 ? '#ff8a3d' : RED
  )
  g.rect(34, 12, Math.round((bw * Math.max(0, p.hp)) / maxHp), 1, '#ff9aa4')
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
  // lives: a 9px ball, the size of the 엽전 by the coin count (the 16px icon ran into the life
  // number); both icons are centred on the digits beside them (font s digits sit on rows 20-26)
  ball(150, 23)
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
  if (!bossOn) {
    g.text('HI', 346, 2, { f: 's', c: GOLD })
    g.text(pad(Math.max(o.hi || 0, run.score), 8), 346, 10, { f: 'm', c: '#c8c0e0' })
  }
  // stage / clock
  g.text('STAGE ' + (run.stage + 1), W - 4, 2, { f: 's', c: CYAN, align: 'right' })
  const clock = run.clock()
  g.text(clock, W - 4, 12, { f: 'l', c: CREAM, align: 'right' })
  // the target and boss bars under the score stop short of the clock (font l digits reach row 26)
  const barEnd = W - 8 - g.measure(clock, 'l')
  // ---- combo ----
  if (w.combo >= 3) {
    const k = w.comboT / 2.4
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
  }
  // ---- bonus timer ----
  if (w.room.timer && w.phase === 'fight') {
    g.text('HOME RUN DERBY', W / 2, 38, { f: 'm', c: CYAN, align: 'center', ol: INK })
    g.text(String(Math.ceil(w.timer ?? w.room.timer)), W / 2, 50, {
      f: 'xl',
      c: CREAM,
      align: 'center',
      ol: INK,
    })
  }
  // ---- target: the last foe you hit, name and life under the score ----
  const tg = w.target
  if (!bossOn && tg && w.time - w.targetT < 2.2 && (!tg.dead || w.time - w.targetT < 0.5)) {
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
    g.rect(bx, by, Math.round((bw2 * hp) / tg.max), 3, '#e8c050')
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
    g.rect(bx, by, Math.round((bw2 * hp) / boss.max), 5, boss.phase >= 2 ? '#ff2040' : '#c0283a')
    const marks = boss.def.ai === 'heukbeom' ? [0.62, 0.3] : [0.5]
    for (const m of marks) g.rect(bx + Math.round(bw2 * m), by - 2, 1, 9, CREAM)
    // poise: a thin gold line under the bar
    if (boss.poiseMax) g.rect(bx, by + 4, Math.round((bw2 * boss.poise) / boss.poiseMax), 1, GOLD)
  }
  // ---- banner ----
  if (w.banner) {
    const bn = w.banner
    const k = 1 - bn.t / bn.life
    const inT = Math.min(1, k * 8)
    const y = 96
    g.alpha(0.6 * inT)
    g.rect(0, y - 4, W, bn.sub ? 44 : 32, INK)
    g.alpha(1)
    const x = W / 2 + (1 - inT) * 240
    g.text(bn.text, x, y, { f: 'l', c: bn.color, align: 'center', s: 2, ol: INK })
    if (bn.sub) g.text(bn.sub, x, y + 30, { f: 'm', c: CREAM, align: 'center' })
  }
}
