// Menus, panels, cards and button prompts shared by every screen.
import * as g from '../core/gfx.js'
import { W, H } from '../core/util.js'
import { inside, valueTap } from '../core/taps.js'
import { charmById, duoById, SCHOOLS, SLOTS, RARITY, describe, modOn, MOD_LV } from '../data/charms.js'
import { relicById } from '../data/relics.js'
import { boonById } from '../data/boons.js'
import { CHARACTERS } from '../data/characters.js'
import { coin } from './coin.js'
import { relicPixels, hasRelicArt } from './relicart.js'

export const C = {
  ink: '#05040e',
  panel: '#120c24',
  line: '#3a2a66',
  cream: '#fff6e0',
  dim: '#8a80b0',
  gold: '#ffcf3f',
  red: '#ff4a5a',
  cyan: '#5ef0ff',
  green: '#7dff9a',
  violet: '#c47bff',
}

// What taking a charm does to the DUOs, for the shop and the reward cards: one a SWAP breaks
// (said first), or one it opens to the deal. English names, as the cards print them; names past
// maxW (in 's' type) fold into +n.
export function duoPreview(run, card, maxW = Infinity) {
  if (!card || card.sold) return null
  const lost = run.lostDuos(card),
    added = run.newDuos(card)
  const list = lost.length ? lost : added
  if (!list.length) return null
  const head = lost.length ? 'DUO LOST · ' : 'DUO OPEN · '
  let n = list.length,
    text
  do {
    const more = list.length - n
    text =
      head +
      list
        .slice(0, n)
        .map((d) => d.en)
        .join(' / ') +
      (more ? ' +' + more : '')
  } while (n-- > 1 && g.measure(text, 's') > maxW)
  return { text, color: lost.length ? C.red : C.gold }
}

export function panel(x, y, w, h, o = {}) {
  g.alpha(o.alpha ?? 0.92)
  g.rect(x, y, w, h, o.fill || C.panel)
  g.alpha(1)
  g.box(x, y, w, h, o.line || C.line)
  g.box(x - 1, y - 1, w + 2, h + 2, C.ink)
  if (o.title) {
    const tw = g.measure(o.title, 's') + 10
    g.rect(x + 8, y - 5, tw, 9, o.line || C.line)
    g.text(o.title, x + 13, y - 5, { f: 's', c: o.titleColor || C.cream })
  }
}

// Every menu screen's heading: gold, xl, at the top. A stop on the route keeps its map colour as a
// short rule under it.
export function title(str, rule, y = 8) {
  g.text(str, W / 2, y, { f: 'xl', c: C.gold, align: 'center', ol: C.ink })
  if (rule) {
    const tw = Math.min(W - 40, g.measure(str, 'xl'))
    g.rect(Math.round(W / 2 - tw / 2), y + g.lineH('xl') + 2, Math.round(tw), 2, rule)
  }
}

// The HI-SCORE table has one name and one row wherever it shows (the attract loop, RECORDS, the
// initials screen): rank as a word, initials, eight digits, stage reached (ALL for a clear), the
// slugger's full name.
export const HI_TITLE = 'HI-SCORE'
export const RANKS = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH', '9TH', '10TH']
export const hiStage = (h) => (h.stage >= 7 ? 'ALL' : 'ST' + h.stage)
export const hiChar = (h) => CHARACTERS[h.char]?.en || ''

// Button names by device. Keyboard shows the compact ZXCV layout.
export function btn(game, b) {
  if (b === 'lr') return game.touchMode ? 'TAP' : '◀▶'
  if (b === 'ud') return game.touchMode ? 'TAP' : '▲▼'
  const pad = game.input.lastDevice === 'pad'
  const touch = game.touchMode
  if (touch) return { a: 'ATK', b: 'JUMP', c: 'DODGE', d: 'SP', ok: 'TAP', back: 'BACK', pause: 'II' }[b]
  if (pad) return { a: '(X)', b: '(A)', c: '(B)', d: '(Y)', ok: '(A)', back: '(B)', pause: 'START' }[b]
  return { a: 'Z', b: 'X', c: 'C', d: 'V', ok: 'Z', back: 'X', pause: 'ESC' }[b]
}
// A label printed at this box is the button b: a tap on it presses b (game.js step, core/taps.js).
export function tapLabel(game, b, x, y, w, h, reach) {
  game.taps?.push({ b, box: [x, y, w, h], reach })
}
// "Z OK  X BACK" style footer: [button, label, color]. Every label takes a tap or a click. On touch
// each one is a key of its own (START, COLOR, BACK); the stick's labels have no key there.
export function hints(game, list, y = H - 11) {
  if (game.touchMode) return touchKeys(game, list, y)
  const parts = list.map(([b, label, c]) => ({ b, c, s: btn(game, b) + ' ' + label }))
  const gap = g.measure('   ', 's')
  // an ink plate behind, so the line reads over a bright picture (the dawn of the ending)
  const w = parts.reduce((n, p) => n + g.measure(p.s, 's'), gap * (parts.length - 1))
  let x = Math.round(W / 2 - w / 2)
  g.alpha(0.7)
  g.rect(x - 4, y - 2, w + 8, 11, C.ink)
  g.alpha(1)
  for (const { b, c, s } of parts) {
    const n = g.measure(s, 's')
    g.text(s, x, y, { f: 's', c: c || C.dim })
    if (b !== 'lr' && b !== 'ud') tapLabel(game, b, x, y - 2, n, 11)
    x += n + gap
  }
}
const KEY_W = 46,
  KEY_H = 15,
  KEY_GAP = 10
function touchKeys(game, list, y) {
  const keys = list
    .filter(([b]) => b !== 'lr' && b !== 'ud')
    .map(([b, s, c]) => ({ b, s, c, w: Math.max(KEY_W, g.measure(s, 'm') + 14) }))
  let x = Math.round(W / 2 - (keys.reduce((n, k) => n + k.w, 0) + KEY_GAP * (keys.length - 1)) / 2)
  for (const { b, s, c, w } of keys) {
    const t = y - 5
    g.rect(x - 1, t - 1, w + 2, KEY_H + 2, C.ink)
    g.rect(x, t, w, KEY_H, '#19142f')
    g.box(x, t, w, KEY_H, c || (b === 'ok' ? C.gold : '#695a82'))
    g.text(s, x + Math.floor(w / 2), t + 1, {
      f: 'm',
      align: 'center',
      c: c || (b === 'ok' ? C.gold : C.cream),
    })
    tapLabel(game, b, x, t, w, KEY_H)
    x += w + KEY_GAP
  }
}

// Copy wrap for cards and panels. It breaks only between words, keeps a lone mark ('·', ')', ',')
// on the end of its line so no line starts with one, starts each ' · ' clause on a fresh line once
// the whole will not fit ('공격 속도' is never split from its number), and never leaves one word
// alone on the last line. Sentences count as clauses too ('잔상.' / '1초 뒤 폭발 22').
// measure(str, f) gives a width; the screens pass g.measure.
export function wrapLines(measure, str, maxW, f = 'm') {
  const out = []
  // tokens: a number rides with the word before it ('피해 +60%'), a mark with whatever precedes it
  const tokens = (s) => {
    const t = []
    for (const w of s.split(' ')) {
      const glue = /^[+\-×x]?[\d.,]+[%초s]?$/.test(w) && w.length <= 5
      if (t.length && (glue || /^[·,.:;!?~)\]」』…]+$/.test(w))) t[t.length - 1] += ' ' + w
      else t.push(w)
    }
    return t
  }
  // one clause by words; a word wider than the box is cut by characters
  const byWords = (s) => {
    const lines = [[]]
    for (const w of tokens(s)) {
      const cur = lines[lines.length - 1]
      if (measure([...cur, w].join(' '), f) <= maxW) cur.push(w)
      else if (measure(w, f) <= maxW) lines.push([w])
      else {
        if (cur.length) lines.push([])
        let part = ''
        for (const ch of w) {
          if (part && measure(part + ch, f) > maxW) {
            lines[lines.length - 1].push(part)
            lines.push([])
            part = ''
          }
          part += ch
        }
        lines[lines.length - 1].push(part)
      }
    }
    return lines.map((l) => l.join(' '))
  }
  for (const par of String(str).split('\n')) {
    if (measure(par, f) <= maxW) {
      out.push(par)
      continue
    }
    // clauses end at a ' · ' or a full stop; the mark stays on the clause it closes
    const clauses = par.split(/(?<=[.?!·]) /)
    const first = out.length
    let line = ''
    for (const c of clauses) {
      const t = line ? line + ' ' + c : c
      if (line && measure(t, f) <= maxW) {
        line = t
        continue
      }
      if (line) out.push(line)
      const ls = byWords(c)
      out.push(...ls.slice(0, -1))
      line = ls[ls.length - 1]
    }
    out.push(line)
    // no widow: a last line of one bare word takes the word before it, if that still fits, the
    // line above keeps two and the two are in the same clause
    const n = out.length
    const prev = n - 2 >= first ? tokens(out[n - 2]) : []
    if (prev.length >= 3 && !/[.?!·]$/.test(out[n - 2]) && !line.includes(' ')) {
      const moved = prev.pop() + ' ' + line
      if (measure(moved, f) <= maxW) {
        out[n - 2] = prev.join(' ')
        out[n - 1] = moved
      }
    }
  }
  return out
}
export const wrapCopy = (str, maxW, f = 'm') => wrapLines(g.measure, str, maxW, f)
// g.para with wrapCopy: returns the height used
export function para(str, x, y, maxW, o = {}) {
  const f = o.f || 'm'
  const lines = wrapCopy(str, maxW, f)
  const lh = o.lh || g.lineH(f) + 1
  lines.forEach((l, i) => g.text(l, x, y + i * lh, o))
  return lines.length * lh
}

// A vertical menu with a cursor.
// items: {label, sub, disabled, off (its colour then), value(), left(), right(), set(n), color, oneTap,
// confirmTap}
// A first tap picks a row and a second one takes it; oneTap (a row, or the whole menu) takes it at
// once. A value printed with ◀ ▶, or as a bar of squares (set), answers its own taps instead.
export class Menu {
  constructor(items, o = {}) {
    this.items = items
    this.i = o.start || 0
    this.o = o
    this.rects = []
    this.marks = [] // where each row's ◀ ▶ or squares are drawn
    this.skip()
    // land on something you can actually pick
    if (this.items[this.i]?.disabled) {
      const k = this.items.findIndex((it) => !it.disabled && !it.hidden)
      if (k >= 0) this.i = k
    }
  }
  skip(d = 1) {
    let n = 0
    while (this.items[this.i]?.hidden && n++ < this.items.length)
      this.i = (this.i + d + this.items.length) % this.items.length
  }
  update(game) {
    const inp = game.input
    const n = this.items.length
    this.skip() // a row can hide under the cursor (BACK, once a finger takes over)
    if (inp.pressed.up) {
      this.i = (this.i - 1 + n) % n
      this.skip(-1)
      game.sfx('move')
    }
    if (inp.pressed.down) {
      this.i = (this.i + 1) % n
      this.skip(1)
      game.sfx('move')
    }
    const it = this.items[this.i]
    if (inp.pressed.left && it.left) {
      it.left()
      game.sfx('move')
    }
    if (inp.pressed.right && it.right) {
      it.right()
      game.sfx('move')
    }
    if (inp.pointer) {
      const hit = this.rects.findIndex((r) => inside(inp.pointer, r))
      if (hit >= 0) {
        const row = this.items[hit]
        const v = valueTap(inp.pointer, this.marks[hit])
        if (v) {
          this.i = hit
          if (v.d) v.d < 0 ? row.left() : row.right()
          else row.set(v.n)
          return void game.sfx('move')
        }
        if (
          hit === this.i ||
          this.o.oneTap ||
          row.oneTap ||
          (game.touchMode && (this.o.tapGrid || this.grid) && !row.confirmTap)
        ) {
          this.i = hit
          return this.choose(game)
        }
        this.i = hit
        game.sfx('move')
      }
    }
    if (inp.pressed.ok || inp.pressed.a) return this.choose(game)
    if (inp.pressed.back && this.o.back) {
      game.sfx('back')
      return this.o.back()
    }
    return null
  }
  choose(game) {
    const it = this.items[this.i]
    if (it.disabled) {
      game.sfx('deny')
      return null
    }
    game.sfx('select')
    if (it.action) it.action()
    return it
  }
  // Only the front and pause menus need cards. Keep the same hit
  // rectangles for drawing and tapping, even with hidden actions.
  touchGrid(x, y, cols, w, h) {
    this.rects = []
    this.marks = []
    this.grid = true
    let j = 0
    this.items.forEach((it, i) => {
      if (it.hidden) return
      const l = x + (j % cols) * w,
        t = y + Math.floor(j / cols) * h
      j++
      this.rects[i] = [l, t, w, h]
      const focus = i === this.i
      const edge = focus ? C.gold : it.color || '#695a82'
      g.alpha(0.94)
      g.rect(l, t, w - 2, h - 2, C.ink)
      g.rect(l + 1, t + 1, w - 4, h - 4, focus ? '#633129' : '#19142f')
      g.alpha(1)
      g.box(l, t, w - 2, h - 2, edge)
      if (focus) g.rect(l + 2, t + 3, 2, h - 8, C.gold)
      g.text(it.label, l + Math.floor(w / 2), t + Math.floor((h - 16) / 2), {
        f: 'l',
        align: 'center',
        c: focus ? C.gold : it.color || C.cream,
        sh: C.ink,
      })
    })
    return this.items[this.i]?.sub
  }
  draw(x, y, o = {}) {
    const lh = o.lh || 16
    const f = o.f || 'l'
    const w = o.w || 160
    this.rects = []
    this.marks = []
    this.grid = false
    let row = 0
    this.items.forEach((it, i) => {
      if (it.hidden) return
      const yy = y + row * lh
      row++
      const sel = i === this.i
      const align = o.align || 'left'
      const tx = align === 'center' ? x : x + 12
      const rx = align === 'center' ? x - w / 2 : x
      this.rects[i] = [rx, yy - 2, w, lh]
      if (sel) {
        g.alpha(0.35)
        g.rect(rx, yy - 2, w, lh - 1, C.line)
        g.alpha(1)
        const blink = Math.floor(performance.now() / 160) % 2
        const cx = align === 'center' ? x - g.measure(it.label, f) / 2 - 10 : x + 2
        if (blink) g.text('▶', cx, yy, { f: 's', c: C.gold })
      }
      const color = it.disabled ? it.off || '#4a4470' : sel ? it.color || C.gold : it.color || C.cream
      g.text(it.label, tx, yy, { f, c: color, align: align === 'center' ? 'center' : 'left', sh: C.ink })
      if (it.value) {
        const v = String(it.value())
        g.text(v, rx + w - 6, yy + (f === 'l' ? 2 : 0), { f: 'm', c: sel ? C.cream : C.dim, align: 'right' })
        const vx = rx + w - 6 - g.measure(v, 'm')
        const mark = { x: vx, y: yy - 2, h: lh }
        const r = v.indexOf('▶')
        if (it.set) this.marks[i] = { ...mark, bar: { n: v.length, w: g.measure('■', 'm'), at: it.at() } }
        else if (it.left && v.includes('◀'))
          this.marks[i] = {
            ...mark,
            arrows: [vx, vx + g.measure(v.slice(0, r), 'm')],
            aw: g.measure('▶', 'm'),
          }
      }
      if (sel && it.sub && o.subY != null)
        para(it.sub, o.subX ?? x, o.subY, o.subW ?? 300, { f: 'm', c: C.dim, align: o.subAlign })
    })
  }
}

// ---------- emblems ----------
// 부적: a charm's emblem is a paper talisman with its school's hanja in red ink, a band of the
// school colour across the top, a darker fold at the foot and an ink outline. (x, y) is the top left.
const PAPER = '#f2d36b'
const PAPER_FOLD = '#c99a40'
const CINNABAR = '#c41e2a'
// With o.glyph (a slot id) the paper is taller and the slot's mark sits under the hanja, so the
// five charms of one school read apart on a reward card.
export function talisman(x, y, school, o = {}) {
  const mark = o.glyph && SLOT_GLYPH[o.glyph]
  const w = o.w ?? 18,
    h = o.h ?? (mark ? 34 : 28),
    f = o.f ?? 'l'
  const gh = g.lineH(f)
  g.rect(x - 1, y - 1, w + 2, h + 2, C.ink)
  g.rect(x, y, w, h, PAPER)
  g.rect(x, y, w, o.band ?? 3, school.color)
  g.rect(x, y + h - (o.fold ?? 4), w, o.fold ?? 4, PAPER_FOLD)
  if (o.frame !== false) g.box(x + 1, y + 4, w - 2, h - 9, CINNABAR)
  g.text(school.kr, x + w / 2, mark ? y + 4 : Math.round(y + (h - gh) / 2), {
    f,
    c: CINNABAR,
    align: 'center',
  })
  if (mark) {
    const gx = Math.round(x + w / 2 - 3.5)
    mark.forEach((row, j) => {
      for (let i = 0; i < 7; i++) if (row[i] === '#') g.rect(gx + i, y + 19 + j, 1, 1, CINNABAR)
    })
  }
}
// 7x7 marks for the four charm slots: a bat, the swing's arc, a dash, a burst
const SLOT_GLYPH = {
  bat: ['....##.', '...####', '..####.', '..##...', '.#.....', '#......', '##.....'],
  swing: ['..###..', '.#...#.', '#.....#', '#.....#', '....#.#', '.....##', '....###'],
  dodge: ['#..#...', '.#..#..', '..#..#.', '...#..#', '..#..#.', '.#..#..', '#..#...'],
  special: ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'],
}
// 도장: a MINOR boon's emblem is a round cinnabar seal with its hanja cut in, centred on (x, y).
export function seal(x, y, ch, o = {}) {
  const r = o.r ?? 13,
    f = o.f ?? 'l'
  g.ellipse(x, y, r + 1, r + 1, C.ink)
  g.ellipse(x, y, r, r, CINNABAR)
  if (r > 8) g.ring(x, y, r - 2, r - 2, '#f2c8a0')
  g.text(ch, x, Math.round(y - g.lineH(f) / 2), { f, c: '#fff0d8', align: 'center' })
}
// An item picture centred on (x, y): a cell of the icon atlas at 14 or 26 px, or the 엽전.
// the treasures drawn as pixels (view/relicart.js), baked once per size; centred like an atlas cell
const relicCv = {}
function relicIcon(id, x, y, size, o) {
  const n = size + 2
  const key = id + '|' + size
  if (!relicCv[key]) {
    const c = document.createElement('canvas')
    c.width = c.height = n
    const cx = c.getContext('2d')
    relicPixels(id, size).forEach((col, p) => {
      if (!col) return
      cx.fillStyle = col
      cx.fillRect(p % n, (p / n) | 0, 1, 1)
    })
    relicCv[key] = c
  }
  if (o.alpha != null) g.ctx.globalAlpha = o.alpha
  g.ctx.drawImage(relicCv[key], Math.round(g.toScreenX(x) - n / 2), Math.round(g.toScreenY(y) - n / 2))
  g.ctx.globalAlpha = 1
}
export function icon(id, x, y, size = 26, o = {}) {
  if (id === 'coin') coin(x, y, size >= 26 ? 22 : 12, o)
  else if (hasRelicArt(id)) relicIcon(id, x, y, size, o)
  else g.spr('icon' + size + ':' + id, x, y, o)
}

// ---------- cards ----------
export function cardColor(card) {
  // a BOSS TREASURE changes a rule: red, so it never reads as one more passive
  if (card.type === 'relic' && relicById[card.id]?.boss) return C.red
  if (card.type === 'duo' || card.type === 'relic') return C.gold
  if (card.type === 'boon') return C.cream
  if (card.type === 'charm' || card.type === 'up') return SCHOOLS[charmById[card.id].school].color
  return C.dim
}
export function cardInfo(card, run) {
  if (card.type === 'charm' || card.type === 'up') {
    const def = charmById[card.id]
    const lv = card.type === 'up' ? card.lv : 1
    const on = modOn({ id: card.id, r: card.r, lv })
    return {
      // the move change: lit once it is in, else what it waits for
      mod: def.mod && (on ? '★ ' + def.mod : 'LV' + MOD_LV + ': ' + def.mod),
      modOn: on,
      top: SLOTS[def.slot],
      slot: def.slot,
      school: SCHOOLS[def.school],
      rarity: RARITY[card.r],
      en: def.en,
      kr: def.name,
      // proc damage as this STAGE deals it
      desc: describe({ id: card.id, r: card.r, lv }, run?.stage),
      foot:
        card.type === 'up'
          ? 'LV ' + (lv - 1) + ' ▶ ' + lv
          : card.replace
            ? 'SWAP ' + charmById[card.replace].en
            : 'NEW',
      footColor: card.type === 'up' ? C.green : card.replace ? C.red : C.cyan,
    }
  }
  if (card.type === 'boon') {
    const b = boonById[card.id]
    return {
      top: 'MINOR',
      rarity: { en: '', color: C.cream },
      en: b.en,
      kr: b.name,
      desc: b.desc(1),
      foot: card.n > 1 ? '×' + (card.n - 1) + ' ▶ ×' + card.n : 'NEW',
      footColor: card.n > 1 ? C.green : C.cyan,
      seal: b.seal,
    }
  }
  if (card.type === 'duo') {
    const d = duoById[card.id]
    return {
      // one label: a duo has no rarity roll
      top: 'DUO',
      rarity: { en: '', color: RARITY[3].color },
      en: d.en,
      kr: d.name,
      desc: describe({ id: card.id }, run?.stage),
      foot: d.need.map((s) => SCHOOLS[s].en).join(' + '),
      footColor: C.gold,
      school: null,
      duo: d,
    }
  }
  if (card.type === 'relic') {
    const r = relicById[card.id]
    return {
      top: r.boss ? 'BOSS TREASURE' : 'TREASURE',
      rarity: { en: '', color: r.boss ? C.red : RARITY[3].color },
      en: r.en,
      kr: r.name,
      desc:
        card.id === 'cork' && run?.boons?.timing
          ? '반 차지로 HOME RUN · 타이밍 무효 · SWEET SPOT 없음'
          : card.id === 'mitt' && run?.relics.includes('cork')
            ? 'CHARGE 속도 +25% · 코르크 배트로 판정 효과 없음'
            : r.desc,
      foot: r.boss ? 'RULE CHANGE' : 'PASSIVE',
      footColor: r.boss ? C.red : C.gold,
      icon: r.icon,
    }
  }
  if (card.type === 'coins')
    return {
      top: 'COINS',
      rarity: RARITY[0],
      en: '+' + card.n + ' COINS',
      kr: '엽전',
      desc: '고를 게 없다. 엽전으로 받는다.',
      foot: '',
      icon: 'coin',
    }
  return { top: '', rarity: RARITY[0], en: '?', kr: '', desc: '' }
}

export function drawCard(card, run, x, y, w, h, o = {}) {
  const info = cardInfo(card, run)
  const col = cardColor(card)
  const sel = o.sel
  const lift = sel ? -4 : 0
  y += lift
  g.rect(x + 3, y + 3, w, h, 'rgba(5,4,14,0.6)')
  g.rect(x, y, w, h, sel ? '#1c1238' : C.panel)
  g.rect(x, y, w, 20, col)
  g.box(x, y, w, h, sel ? C.cream : col)
  if (sel) g.box(x - 1, y - 1, w + 2, h + 2, C.ink)
  // header
  g.text(info.top, x + 6, y + 5, { f: 's', c: C.ink })
  g.text(info.rarity.en, x + w - 6, y + 5, { f: 's', c: C.ink, align: 'right' })
  // emblem
  const ey = y + 26
  if (info.school) talisman(x + w / 2 - 9, ey - 2, info.school, { glyph: info.slot })
  else if (info.seal) seal(x + w / 2, ey + 14, info.seal)
  else if (info.icon != null) icon(info.icon, x + w / 2, ey + 14)
  else if (info.duo) {
    const [a, b] = info.duo.need.map((s) => SCHOOLS[s])
    talisman(x + w / 2 - 16, ey, a, { w: 15 })
    talisman(x + w / 2 + 1, ey, b, { w: 15 })
  }
  g.text(info.en, x + w / 2, y + 60, { f: 'l', c: sel ? C.cream : '#e8e0ff', align: 'center' })
  g.text(info.kr, x + w / 2, y + 75, { f: 'm', c: info.rarity.color, align: 'center' })
  const dh = para(info.desc, x + 7, y + 92, w - 14, { f: 'm', c: C.cream, lh: 12 })
  if (info.mod) para(info.mod, x + 7, y + 95 + dh, w - 14, { f: 's', c: info.modOn ? C.gold : C.dim, lh: 10 })
  if (info.foot)
    g.text(info.foot, x + w / 2, y + h - 13, { f: 's', c: info.footColor || C.dim, align: 'center' })
  if (o.cost != null) {
    const ok = o.afford
    g.rect(x, y + h, w, 12, C.ink)
    coin(x + w / 2 - 12, y + h + 7, 9)
    g.text(String(o.cost), x + w / 2 - 4, y + h + 1, { f: 'm', c: ok ? C.gold : C.red })
  }
  if (o.sold) {
    g.alpha(0.7)
    g.rect(x, y, w, h, C.ink)
    g.alpha(1)
    g.text('SOLD', x + w / 2, y + h / 2 - 8, { f: 'xl', c: C.red, align: 'center' })
  }
  // Shop and reward start on different columns. Keep the cursor legible
  // even when two neighbouring cards use the same rarity colour.
  if (sel) {
    g.text('▶', x + 10, y + 33, { f: 'l', c: C.gold, ol: C.ink })
    g.text('◀', x + w - 10, y + 33, { f: 'l', c: C.gold, ol: C.ink, align: 'right' })
    g.box(x - 2, y - 2, w + 4, h + 4 + (o.cost != null ? 12 : 0), C.gold)
  }
  // The title moves with the raised card. Its price is a tap target too.
  return [x, y, w, h + (o.cost != null ? 12 : 0)]
}

export function hitRect(p, r) {
  return p && r && p.x >= r[0] && p.x < r[0] + r[2] && p.y >= r[1] && p.y < r[1] + r[3]
}

// Bottom-of-screen caption box used by events and help.
export function caption(lines, o = {}) {
  const h = o.h || 46
  panel(8, H - h - 8, W - 16, h, { title: o.title })
  para(lines, 18, H - h + 2, W - 36, { f: 'm', c: C.cream, lh: 13 })
}
