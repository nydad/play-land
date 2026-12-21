// A warm wisp on hot dishes and a white glint on chilled drinks and metal.
// Both effects ride on the sprite itself, away from red marks on the floor.
import * as g from '../core/gfx.js'
import { ZOOM } from '../core/util.js'
import { closerSeal } from '../sim/street-loot.js'
import { SCHOOLS, charmById, fieldLabel } from '../data/charms.js'
import { COLD } from '../data/food.js'
import { CARD_COLORS } from './treasure.js'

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
