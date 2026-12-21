// The broken prop and the intact prop share an anchor. Frames change on
// the combat clock (so a perfect hit leaves time to see what broke).
import * as g from '../core/gfx.js'
import { clamp } from '../core/util.js'
import { fieldLine, doorsAt } from '../sim/ballpark.js'

const INK = '#100b1c',
  CREAM = '#fff5cc',
  GOLD = '#ffc349',
  JADE = '#77ffe1',
  RED = '#eb3f39'
const shadow = (x, y, r) => g.ellipse(x, y + 1, r, 6, 'rgba(8,5,21,0.58)')
const sign = (x, y, dir, c) => {
  for (let i = -5; i <= 5; i++) g.rect(x - Math.abs(i) * dir, y + i, 2, 1.5, c)
}
function aim(w, a) {
  const p = w.player
  if (a.spent || a.kind === 'basket' || a.kind === 'chain' || (p.st !== 'charge' && p.st !== 'grab')) return
  const dir = p.dir
  const e =
    p.grab?.e ||
    w.enemies.find(
      (o) => w.targetable(o) && (o.x - p.x) * dir > 0 && (o.x - p.x) * dir < 82 && Math.abs(o.y - p.y) < 18
    )
  const tilt = p.inp.y
  const aligned = e && fieldLine(w, e, dir, tilt)
  const path = aligned || (e && !tilt && fieldLine(w, e, dir, Math.sign(a.y - e.y)))

  if (!path) return
  const n = Math.ceil(path.dx / 12)
  for (let i = 1; i < n; i++) {
    const u = (i + ((w.time * 3) % 1)) / n
    const x = e.x + u * path.dx * dir,
      y = e.y + u * path.dy
    g.ellipse(x, y, 2.4, 1.65, INK)
    g.ellipse(x, y, 1.66, 1, aligned ? JADE : GOLD)
  }
  if (!aligned) {
    const d = Math.sign(a.y - e.y)
    g.text(d < 0 ? '↑' : '↓', path.x, a.y - 60, { f: 'l', c: GOLD, align: 'center', ol: INK })
  }
  g.oval(path.x, a.y, 18, 7, aligned ? JADE : GOLD)
  g.oval(path.x, a.y, 21, 9, CREAM)
}
function cart(w, a) {
  const first = a.kind === 'basket'
  const t = a.age || 0
  if (t > 1.92) return
  const { x, y } = a
  const go = a.spent
  const tilt = go ? Math.sin(t * 23) * Math.max(0, 1 - t * 2) * 0.19 : 0
  shadow(x, y, 27)
  if (go && !first) {
    for (let j = 0; j < 5; j++) {
      const d = (j * 11 + Math.floor(79 * t)) % 33
      g.rect(x - 25 - d, y - j * 3, 20 - j * 2, 1, j % 2 ? JADE : CREAM)
    }
  }
  const r = go && (!first || t < 0.55) ? 1 : 0
  const fade = first ? clamp((1.9 - t) * 3, 0, 1) : 1
  const bob = r ? Math.abs(Math.sin(t * 30)) * 2 : 0
  g.sprRim('device:' + r, x, y - bob, first && !go ? '#ee9961' : go ? JADE : GOLD, {
    flip: !go,
    rot: tilt,
    alpha: fade,
    flash: go ? Math.max(0, 0.72 - 5 * t) : 0,
    scale: first ? 0.94 : 1.08,
  })
  if (first && go) {
    const u = clamp(t / 0.54, 0, 1)
    const mx = x - 24 * (1 - u) - 7,
      my = y - 31 - 49 * 4 * u * (1 - u)
    g.sprRim('folk:11', mx, my, CREAM, { rot: (u - 1) * 6.28 + 0.21, scale: 0.87, alpha: fade })
    if (t > 0.47 && t < 0.85) g.star(x - 15, y - 46, 6, 1.6, 4, 0, '#fff2a2')
  }
  if (!go && !first) {
    // Straw rope and a red cloth pin at the front wheel.
    const px = x - 19
    g.line(px, y - 12, x + 23, y - 25, INK, 3)
    g.line(px, y - 12, x + 23, y - 25, '#d69332', 1.6)
    g.rect(px - 4, y - 27, 9, 29, INK)
    g.rect(px - 3, y - 26, 6, 27, '#9f4132')
    g.rect(px - 2, y - 26, 2, 26, '#ff9760')
    g.rect(px - 6, y - 18, 13, 7, RED)
    for (let i = 0; i < 12; i++)
      g.rect(px - i - 4, y - 17 + Math.sin(i * 0.6 + a.t * 7) * 2, 1, 4, i < 3 ? '#ec3730' : '#ff5f38')
    g.spr('prop:7', px, y - 6, { scale: 0.59 })
  }
}
function fence(a) {
  const { x, y } = a
  const t = a.age || 0
  const z = y - 48
  if (t > 1.9) return
  // Curved green outfield padding and a striped foul pole.
  for (let i = 0; i < 5; i++) {
    const dy = y - 32 + i * 16
    const h = Math.max(5, 32 - i + Math.sin(i * 0.9) * 3 - (a.spent ? 30 * clamp(t * 3 - i * 0.21, 0, 1) : 0))
    const bx = x + Math.abs(2 - i) * 3
    g.rect(bx - 1, dy - h - 1, 11, h + 2, INK)
    g.rect(bx, dy - h, 8, h, i % 2 ? '#0c5458' : '#296669')
    g.rect(bx + 2, dy - h, 2, h, '#34968a')
    g.rect(bx - 1, dy - h - 1, 10, 3, GOLD)
  }
  g.rect(x + 4, z - 56, 5, 70, INK)
  for (let i = 0; i < 7; i++) g.rect(x + 5, z - 55 + i * 10, 3, 10, i % 2 ? '#f4871f' : '#ffef8b')
  g.rect(x - 34, z - 38, 53, 22, INK)
  g.box(x - 33, z - 37, 51, 20, a.spent ? JADE : '#db8143')
  for (let j = 0; j < 8; j++)
    g.rect(x - 30 + j * 6, z - 35, 3, 2, a.spent || (j + Math.floor(a.t * 8)) % 3 === 0 ? GOLD : '#682d38')
  g.text(a.spent ? 'H R !' : '99 m', x - 8, z - 32, { f: 'm', c: a.spent ? GOLD : CREAM, align: 'center' })
  if (t > 0 && t < 1.2)
    for (let i = 0; i < 24; i++) {
      const v = i * 2.4
      const u = (t + i * 0.02) % 1
      g.rect(
        x - 9 + Math.sin(v) * u * 68,
        z - 26 - 120 * u + 171 * u * u + 21 * Math.cos(v),
        2,
        4,
        [CREAM, JADE, '#ff427b', GOLD][i % 4]
      )
    }
}
function doors(a) {
  const { x, y } = a
  const t = a.age || 0
  const signal = doorsAt(a)
  const slide = a.spent ? clamp((t - 0.12) * 3.2, 0, 1) : 1 - signal.gap
  const light = a.spent || !signal.open ? RED : signal.warning ? GOLD : JADE
  const lx = x + Math.max(t - 0.53, 0) ** 2 * 230
  const top = y - 79
  g.rect(lx - 52, top, 104, 79, '#111223')
  g.rect(lx - 50, top + 2, 100, 74, '#8caaba')
  g.rect(lx - 50, top + 9, 100, 5, '#145998')
  g.rect(lx - 50, top + 15, 100, 1, '#c7f4fc')
  g.rect(lx - 29, top + 4, 58, 73, INK)
  g.rect(lx - 26, top + 7, 52, 67, '#233351')
  for (const d of [-1, 1]) {
    const xx = lx + d * (31 - slide * 18)
    g.rect(xx - 14, top + 6, 28, 70, '#252c40')
    g.rect(xx - 13, top + 7, 26, 67, '#71919f')
    g.rect(xx - 12, top + 11, 24, 29, '#b6d7e3')
    g.rect(xx - 11, top + 12, 22, 26, '#183049')
    g.rect(xx - 10, top + 13, 19, 2, '#42728e')
    g.rect(xx - 13, top + 58, 26, 6, '#21669e')
    g.rect(xx - 10, top + 67, 21, 2, '#91b5c2')
    g.rect(xx + 10 * d, top + 8, 1, 65, '#d5e9ed')
    g.rect(lx + 39 * d - 4, top + 1, 8, 4, light)
  }
  g.rect(lx - 25, top - 8, 50, 13, INK)
  g.text(a.spent ? '출발' : '막차', lx, top - 7, { f: 's', c: a.spent ? GOLD : JADE, align: 'center' })
  for (let i = 0; i < 12; i++) g.rect(lx - 30 + i * 5, y - 3, 5, 3, i % 2 ? GOLD : INK)
  if (!a.spent && signal.open)
    for (const d of [-1, 1]) sign(x - d * (10 + Math.sin(a.t * 7) * 3), y - 21, d, light)
  if (t > 0 && t < 0.36) g.spr('folk:11', lx, y - 15 - t * 30, { rot: t * 8, alpha: 1 - t * 2.7 })
}
function river(a) {
  const y = a.y,
    x = a.x
  const t = a.age || 0
  if (t > 1.45) return
  g.ellipse(x, y, 75, 13, '#071b30')
  g.ellipse(x, y - 2, 72, 11, '#1887a6')
  for (let j = 0; j < 4; j++) {
    const yy = y - 9 + j * 4
    for (let i = -60; i < 63; i += 4) {
      const u = Math.sin((i + j * 17) * 0.13 + a.t * 6)
      g.rect(x + i, yy + u * 1.7, 4, 3.5, ['#1a658d', '#327db8', '#1c5398', '#094065'][j])
      if (u > 0.35) g.rect(x + i, yy + u * 1.7, 4, 1.4, '#94f0ff')
    }
  }
  for (let j = 0; j < 3; j++) sign(x + 43 - j * 37 - ((a.t * 40) % 29), y - 2, -1, CREAM)
  if (a.spent)
    for (let j = -1; j <= 1; j++)
      g.spr('device:7', x + j * 21, y - 2, { scale: 0.87 - j * 0.11, flip: j < 0, alpha: 0.92 })
}
function pile(a) {
  const { x, y } = a,
    stones = a.kind === 'stones',
    t = a.age || 0
  if (!a.spent) {
    shadow(x, y, 25)
    if (stones) {
      g.spr('folk:0', x + 6, y - 10)
      g.sprRim('folk:9', x, y, GOLD, { scale: 1.32 })
    } else {
      g.sprRim('tale:9', x, y, GOLD, { scale: 1.06 })
      g.spr('device:11', x, y - 17, { scale: 0.9 })
    }
  } else if (t < 1.12) {
    for (let j = -3; j <= 3; j++) {
      const px = x + 9 * j + t * j * 31,
        py = y - Math.max(0, t * (137 + Math.abs(j) * 22 - 326 * t))
      const r = 4 + Math.abs(j)
      g.ellipse(px, py, r, r * 0.8, INK)
      g.ellipse(px, py - 1, r - 1, r * 0.65, stones ? '#97806e' : '#ac4135')
      g.rect(px - 3, py - r + 1, 5, 1, stones ? CREAM : GOLD)
    }
  }
}

export function drawField(w, list) {
  const a = w.landmark
  if (!a || w.wave < 0) return
  const { kind, x, y } = a
  aim(w, a)
  if (kind === 'river') river(a)
  else if (kind === 'doors') list.push([w.floor[0] - 12, () => doors(a)])
  else if (kind === 'fence') list.push([w.floor[0] - 10, () => fence(a)])
  else
    list.push([
      Math.min(y - 1, w.player.y - 1),
      () => (kind === 'cart' || kind === 'basket' ? cart(w, a) : pile(a)),
    ])
  if (a.spent || kind === 'basket' || w.phase !== 'fight' || (kind === 'doors' && !doorsAt(a).open)) return
  const dx = kind === 'cart' ? -19 : 0
  g.oval(x + dx, y + 1, kind === 'river' ? 66 : 24, kind === 'river' ? 13 : 7, GOLD)
  for (let j = 0; j < 3; j++) {
    const q = (j * 11 + a.t * 19) % 33
    sign(x + dx - 35 - q, y, 1, j === 1 ? CREAM : GOLD)
  }
}
