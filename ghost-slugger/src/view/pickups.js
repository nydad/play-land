// A warm wisp on hot dishes and a white glint on chilled drinks and metal.
// Both effects ride on the sprite itself, away from red marks on the floor.
import * as g from '../core/gfx.js'
import { ZOOM, W, clamp } from '../core/util.js'
import { closerSeal, onRoad } from '../sim/street-loot.js'
import { SCHOOLS, charmById, duoById, fieldLabel } from '../data/charms.js'
import { relicById } from '../data/relics.js'
import { icon, talisman } from './ui.js'
import { COLD } from '../data/food.js'
import { CARD_COLORS } from './treasure.js'
import { shotWord } from '../sim/shot.js'

export const GEAR = { ball: 'loot:0', coal: 'loot:1', cracker: 'loot:2', soju: 'loot:3' }
const TREASURES = { toad: 6, card: 13 }
const GIFTS = { coin: 5, claw: 9, bell: 10, pouch: 7, spikes: 14, club: 15, ball: 0, crane: 9 }

function gleam(x, y, t, color = '#fff5ba') {
  const f = Math.floor(t * 12) % 19
  if (f > 5) return
  const s = [1, 2, 4, 3, 2, 1][f]
  g.rect(x - s + 0.5, y, s * 2, 1, color)
  g.rect(x, y - s, 1, s * 2 + 1, color)
  g.rect(x, y, 1, 1, '#fff')
}
function steam(x, y, t) {
  for (const i of [0, 1]) {
    const k = (t * 1.32 + i * 0.48) % 1
    const px = x + (i ? 3 : -3) + Math.sin(k * 7 + i) * 1.35
    const py = y - k * 9
    g.alpha(0.74 * (1 - k))
    g.rect(px, py, 1, 2.5, '#fff1d8')
    g.rect(px + (i ? -1 : 1), py - 1.5, 1, 2, '#ffebbc')
  }
  g.alpha(1)
}

// The road's two treasures, read on the run: a sign for each on its own row, held at the edge of the
// view until the thing itself comes up, then standing off it like a flag, ahead of her. The row she
// is on is lit. The street's own arrow gives way to them (view/world.js).
const GOLD = '#ffcf3f',
  CREAM = '#fff1bc',
  PRICED = '#ff5b62',
  SIGN_H = 29 // the lower row's sign stops short of the ring under the upper one
// a treasure is its picture, a fusion the two charms it is made of. cam: the street's, unless it is
// drawn on a sign
function emblem(loot, x, y, cam = null) {
  if (loot.type !== 'duo') return icon(relicById[loot.id].icon, x, y, 26)
  // paper is drawn a pixel a pixel, on the road as on a sign
  const at = Math.round(g.toScreenX(x)) - 12,
    top = Math.round(g.toScreenY(y)) - 8
  const o = { w: 11, h: 17, f: 'm', band: 2, fold: 2, frame: false }
  g.camera(null)
  duoById[loot.id].need.forEach((s, i) => talisman(at + 13 * i, top, SCHOOLS[s], o))
  g.camera(cam)
}
export function roadSigns(w) {
  const first = w.pickups.find((k) => onRoad(k) && !k.other)
  if (!first) return false
  const p = w.player
  const me = g.atX(w, p.x)
  for (const k of [first, first.pair]) {
    if (!k) continue
    const at = g.atX(w, k.x)
    // reached: the sign is out of her way before she is on it
    const seen = clamp((at - me - 12) / 30, 0, 1)
    if (!seen) continue
    const r = relicById[k.loot.id] || duoById[k.loot.id]
    const line = r.street || r.desc
    const near = !k.pair || closerSeal(k, p.y)
    const len = 38 + Math.max(g.measure(line, 'm'), g.measure(r.en, 's'))
    const come = Math.max(0, 1 - k.t * 5)
    const y = Math.round(g.atY(w, k.y)) - 58
    // it ends where the thumbs begin, on the rows they are on
    const edge = W - 17 - (y + SIGN_H > g.rim.ry ? g.rim.r : 0)
    const x = Math.round(Math.min(at - 15, edge - len) + come * come * len)
    const trim = r.boss ? PRICED : GOLD
    g.alpha(seen)
    g.rect(x - 2, y - 2, len + 4, SIGN_H + 4, '#100d22')
    g.rect(x - 1, y - 1, len + 2, SIGN_H + 2, near ? CREAM : trim)
    g.rect(x, y, len, SIGN_H, near ? CREAM : '#1d1433')
    for (let j = 0; j < 12; j++) {
      const h = SIGN_H + 2 - j * 3
      if (h <= 0) break
      g.rect(x + len + 1 + j, y - 2 + j * 1.5, 1, h + 2, '#100d22')
      g.rect(x + len + 1 + j, y - 1 + j * 1.5, 1, h, near ? CREAM : trim)
    }
    g.rect(x + 1, y + 1, 30, SIGN_H - 2, '#100d22')
    emblem(k.loot, x + 16, y + 15)
    g.alpha(seen) // an atlas picture leaves it at 1
    g.text(r.en, x + 36, y + 3, { f: 's', c: near ? (r.boss ? '#a3122c' : '#6b4300') : trim })
    g.text(line, x + 36, y + 14, { f: 'm', c: near ? '#1c1022' : '#fff5de' })
  }
  g.alpha(1)
  return true
}

// Taken off the road, and again the first time its move comes off (sim/treasures.js taken, felt):
// its picture jumps over the batter's head, big, then its own size, and blinks out.
export function treasurePop(w, f) {
  const p = w.player
  if (f.life - f.t < 0.3 && Math.floor(f.t * 20) % 2) return
  // over the words, and never up in the top bar
  const y = Math.max(g.topOf(w, shotWord(w) ? 78 : 42), p.y - p.z - 108 - 9 * Math.min(1, f.t * 6))
  const x = clamp(p.x + f.dx, g.leftOf(w, 20), g.rightOf(w, 20))
  g.star(x, y, 17 + 2 * Math.sin(f.t * 16), 9, 8, f.t * 1.4, f.t < 0.12 ? '#ffffff' : GOLD)
  g.ellipse(x, y, 12, 11, '#1d1433')
  // big for its first frames: the atlas has no such size, so its pictures are scaled up
  const art = f.t < 0.09 && relicById[f.loot.id]?.icon
  if (art == null || art === false) emblem(f.loot, x, y, w.cam)
  else if (typeof art === 'number') icon(art, x, y, 26, { scale: 1.5 })
  else icon(art, x, y, 39)
}
// PAPER CRANE's flock: folded paper, two beats of the wing, a pixel a pixel
const FOLD = [
  ['....w......', '....ww.....', '....wws..w.', 'w...wws.w..', '.w.wwwsww..', '..wwwwww...', '....ss.....'],
  ['...........', '...........', 'w........w.', '.w......w..', '..wwwwwww..', '...wwws....', '...wws.....'],
]
export function paperCrane(w, f) {
  if (f.life - f.t < 0.25 && Math.floor(f.t * 24) % 2) return
  const x = g.toScreenX(f.x),
    y = g.toScreenY(f.y - f.z - 26 * Math.sin(Math.min(1, f.t * 1.1) * 1.5) + Math.sin(f.t * 5 + f.n) * 2)
  g.camera(null)
  FOLD[Math.floor(f.t * 7 + f.n * 0.4) % 2].forEach((row, j) => {
    for (let i = 0; i < 11; i++) {
      const c = row[f.dir < 0 ? 10 - i : i]
      if (c !== '.') g.rect(x - 5 + i, y - 4 + j, 1, 1, c === 's' ? '#9fc4e8' : '#ffffff')
    }
  })
  g.camera(w.cam)
}

function clampX(w, x, half) {
  return Math.max(w.left + half - 10, Math.min(w.right - half + 10, x))
}
function seal(w, k, y, t) {
  const { id, type } = k.loot
  const sc = SCHOOLS[charmById[id]?.school]
  const color = sc?.color || '#ffe14d'
  if (k.pair && sc) {
    const near = closerSeal(k, w.player.y)
    g.ellipse(k.x, y, 16, 5, '#160d28')
    g.oval(k.x, y, 16, 5, near ? '#fff9cd' : color)
    g.sprRim('icon26:' + sc.icon, k.x, y - 13, near ? '#fff9cd' : color, { scale: 0.87 })
    if (k.t > 0.22) {
      const label = fieldLabel(k.loot)
      const half = Math.ceil(g.measure(label, 'm') / (2 * ZOOM)) + 5
      const x = clampX(w, k.x, half),
        top = y - 43
      g.rect(x - half - 1, top - 1, 2 * half + 2, 14, '#100d22')
      if (near) g.rect(x - half, top, 2 * half, 12, '#fff1bc')
      g.rect(x - half, top, 2, 12, color)
      g.text(label, x, top + 1, { f: 'm', c: near ? '#1c1022' : '#fff5de', align: 'center' })
    }
    if (near) gleam(k.x + 8, y - 24, t, color)
    return
  }
  if (k.road != null) {
    const near = !k.pair || closerSeal(k, w.player.y)
    const rim = near ? CREAM : relicById[id]?.boss ? PRICED : GOLD
    g.ellipse(k.x, y, 17, 5, '#160d28')
    g.oval(k.x, y, 17, 5, rim)
    emblem(k.loot, k.x, y - 13 + Math.round(Math.sin(t * 5)), w.cam)
    if (near) gleam(k.x + 9, y - 25, t, CREAM)
    return
  }
  const n = type === 'duo' ? 11 : type === 'relic' ? (GIFTS[id] ?? 12) : 8
  const key = 'loot:' + n
  g.ellipse(k.x, y - 1, 12, 3, '#16122f')
  g.oval(k.x, y - 1, 12, 3, color)
  g.sprRim(key, k.x, y - 3, color)
  for (const i of [-1, 1]) {
    const h = (t * 0.86 + (i === 1 ? 0.54 : 0)) % 1
    g.rect(k.x + i * (10 + Math.sin(h * 6) * 2), y - 1 - h * 22, 1, 2, color)
  }
  gleam(k.x - 7, y - 19, t, color)
}

export function drawPickup(w, k) {
  const t = w.time + Math.abs(k.x % 13)
  const bob = k.z > 0 ? 0 : Math.round(Math.sin(t * 4) * 1.1)
  const y = k.y - k.z + bob
  const x = k.x
  if (k.kind === 'seal') return seal(w, k, y, t)
  if (k.kind === 'coins') {
    if (k.t > 10 && Math.floor(k.t * 10) % 2) return
    const pile = k.value >= 11
    g.spr(pile ? 'loot:5' : 'loot:4', x, y)
    if (!k.z) gleam(x + (pile ? 5 : 3), y - 8, t)
    return
  }
  if (k.kind === 'card' || k.kind === 'toad') {
    const key = 'loot:' + TREASURES[k.kind]
    if (k.kind === 'card') g.sprRim(key, x, y, CARD_COLORS[k.value | 0])
    else g.spr(key, x, y)
    gleam(x - 6, y - 16, t)
    return
  }
  const meal = k.meal ?? (k.kind === 'rice' ? 0 : k.kind === 'chicken' ? 1 : 2)
  const key = 'meal:' + meal
  const [, , width, height, , , density = 1] = g.frameOf(key)
  const big = k.kind === 'chicken'
  const scale = big ? 1.34 : 1.26
  const high = (height * scale) / density
  g.spr(key, x, y, { scale, flash: k.t < 0.19 && k.t > 0.13 ? 0.38 : 0 })
  if (k.z > 1) return
  if (COLD.has(meal) || big) gleam(x + ((width * scale) / density) * 0.29, y - high * 0.72, t, '#fffff2')
  if (!COLD.has(meal)) steam(x, y - high - 2, t)
}

export function floorGear(w, it, y) {
  const key = GEAR[it.kind]
  const h = g.frameOf(key)[3] / (g.frameOf(key)[6] || 1)
  const t = w.time + Math.abs(it.x % 13)
  const x = it.x
  g.spr(key, x, y + 1)
  if (it.kind === 'coal') {
    g.rect(x + Math.sin(t * 6) * 3, y - h - ((t * 6) % 5), 1, 1.5, '#ffa436')
  } else if (it.lit != null) {
    g.star(x + 6, y - h + 1, 2 + Math.sin(t * 50), 1, 4, 0, '#ffd859')
  } else if (it.z <= 0) gleam(x - 3, y - h + 4, t, '#c5faff')
  return h
}
