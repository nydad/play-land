// Stage objects share world space with fighters, including on the
// moving train. The dangerous part of a swing is its low arc only.
import * as g from '../core/gfx.js'
import { VW, clamp } from '../core/util.js'

const INK = '#0a091f',
  GOLD = '#ffcc5a',
  CYAN = '#6afdec'
const sprite = (i, x, y, o) => g.spr('device:' + i, x, y, o)
const rim = (i, x, y, color, o) => g.sprRim('device:' + i, x, y, color, o)
const glow = (x, y, rx, ry, c, v = 0.26) => {
  g.alpha(v)
  g.ellipse(x, y, rx, ry, c)
  g.alpha(1)
}

function drawCart(w, d, list, lane) {
  if (!d.active) return
  if (!d.returned && d.t < d.go)
    lane(w, { x: d.x, y: d.y, dir: -1, depth: 12, len: VW }, clamp(1 - (d.go - d.t) / 1.12, 0, 1))
  glow(d.x, d.y, 26, 6, INK, 0.56)
  list.push([
    d.y - 1,
    () => {
      const bounce = d.t > d.go ? Math.round(Math.abs(Math.sin(d.t * 25)) * 1.5) : 0
      if (d.returned) {
        for (let i = 0; i < 5; i++)
          g.rect(d.x - 39 + (i % 2) * 6, d.y - 7 - i * 3, 12 + i * 2, 1, i % 2 ? CYAN : '#fffce5')
      }
      rim(d.returned ? 1 : 0, d.x, d.y - bounce, d.returned ? CYAN : GOLD, {
        flash: d.flash * 5,
        flip: d.returned,
      })
    },
  ])
}
function drawPinball(w, d, list) {
  for (const b of d.sides) {
    const x = b.dir > 0 ? w.right + 7 : w.left - 7
    const lit = b.flash > d.t
    const y = b.y
    glow(x, y, 11, 5, lit ? '#fff7e9' : '#ff49d0', lit ? 0.78 : 0.33)
    list.push([
      y - 1,
      () => {
        const pulse = Math.cos(d.t * 5 + b.dir) * 0.05
        rim(2, x, y + 1, lit ? CYAN : '#fb5da4', { squash: lit ? 0.78 : 1 + pulse, flash: lit ? 0.5 : 0 })
      },
    ])
  }
  const a = d.ball
  if (!a) return
  glow(a.x, a.y, 10, 3, INK, 0.68)
  list.push([
    // The friendly ball moves through feet. Keep its outline visible
    // even when the brawler in the next lane is in front of the shot.
    a.y + 44,
    () => {
      for (let i = 3; i > 0; i--)
        sprite(3, a.x - a.vx * 0.034 * i, a.y - a.z + 7, { alpha: 0.42 / i, scale: 1 - i * 0.14 })
      rim(3, a.x, a.y - a.z + 7, CYAN, { flash: a.flash * 4 })
    },
  ])
}
function drawSteam(w, d, list, spot) {
  if (!d.active) return
  const f = d.t - d.go
  sprite(f > -0.72 ? 5 : 4, d.x, d.y + 8)
  if (f < 0) {
    spot(w, d.x, d.y, d.r, d.r * 0.42, 1 + f / 1.34)
    if (f < -0.72) g.oval(d.x, d.y, d.r - 1, d.r * 0.42 - 1, GOLD)
  } else {
    const high = clamp(1.08 - 3 * Math.max(0, f - 0.25), 0.16, 1)
    if (f < 0.25) g.oval(d.x, d.y, d.r, d.r * 0.42, '#faf9da')
    list.push([
      d.y - 2,
      () => {
        for (const side of [-1, 1])
          sprite(7, d.x + side * 13, d.y - 2, { alpha: 0.45 * high, squash: 0.72 * high, scale: 0.8 })
        sprite(7, d.x, d.y + 3, { alpha: 0.87 * high, squash: high, flip: Math.floor(f * 15) % 2 })
      },
    ])
  }
}
function drawLotus(w, d) {
  if (!d.active) return
  const x = d.x,
    y = d.y
  const col = d.open ? '#7bffbd' : '#ffa2f2'
  glow(x, y, d.r, d.r * 0.42, '#097b81', 0.39)
  g.oval(x, y, d.r, d.r * 0.42, col)
  if (d.open) {
    const k = (w.time * 0.93) % 1
    g.alpha(1 - k)
    g.oval(x, y, d.r * k, d.r * k * 0.42, '#bbffff')
    g.alpha(1)
  }
  rim(d.open ? 9 : 8, x, y + 4 + Math.sin(w.time * 3) * 2, col)
  for (let i = 0; i < d.petals; i++) {
    const a = (i * Math.PI * 2) / d.petals - w.time * 1.2
    g.ellipse(x + Math.cos(a) * d.r, y + Math.sin(a) * d.r * 0.42, 2.2, 1.7, '#eefec7')
  }
}
function drawCrane(w, d, list, lane) {
  const safe = d.safe > d.t
  const active = d.t >= d.next && d.z <= 22
  const front = d.speed > 0 ? 1 : -1
  const x = d.x,
    y = d.y,
    z = d.z
  const cx = d.anchor,
    cy = y - 133
  // Small links alternate between the wide side and thin edge.
  g.rect(cx - 2, cy - 48, 4, 48, INK)
  g.rect(cx - 1, cy - 48, 1, 48, '#a1907b')
  g.line(cx, cy, x, y - z - 37, INK, 3)
  g.line(cx, cy, x, y - z - 37, '#9b8c9d', 1)
  for (let j = 0; j <= 16; j++) {
    const f = j / 16
    const u = cx + (x - cx) * f,
      v = cy + (y - z - 37 - cy) * f
    const s = j % 2 ? 1.2 : 2.6
    g.ellipse(u, v, s, 3.4, INK)
    g.oval(u, v, s - 0.4, 2.8, '#9692a9')
  }
  sprite(11, cx, cy + 6)
  const start = cx - front * 76
  const warn = d.angle * d.speed < 0 && d.t >= d.next - 0.55 && z <= 40
  if (!safe && (active || warn))
    lane(w, { x: start, dir: front, y, depth: 11, len: 152, fire: true }, active ? 0.83 : 0.22)
  glow(x, y, 19, 7, INK, 0.72)
  g.oval(x, y, 18, 6, safe ? CYAN : active ? '#ff533d' : GOLD)
  list.push([
    y - 1,
    () => {
      rim(10, x, y - z, safe ? CYAN : active ? '#ffa553' : INK, { flash: d.flash * 4 })
    },
  ])
}
function drawIdol(w, d, list) {
  if (d.hp <= 0) {
    if (d.flash > 0) sprite(15, d.x, d.y - 7)
    return
  }
  const x = d.x,
    y = d.y
  const charging = d.t > d.next - 0.9
  if (charging) {
    const k = clamp(1 - (d.next - d.t) / 0.9, 0, 1)
    glow(x, y, 76, 32, '#ad0f40', 0.13)
    g.alpha(0.65)
    g.oval(x, y, 76 * k, 32 * k, '#fc5079')
    g.alpha(1)
  }
  glow(x, y, 22, 6, INK, 0.47)
  list.push([
    y - 1,
    () => {
      rim(d.hp === 3 ? 12 : 13, x, y, charging ? '#ffa937' : INK, { flash: d.flash * 5 })
      if (d.hp < 3) sprite(14, x, y - 42 + Math.sin(d.t * 7) * 3, { flip: Math.floor(d.t * 9) % 2 })
      for (let j = 0; j < 3; j++) {
        g.rect(x - 10 + j * 7, y - 4, 7, 4, INK)
        g.rect(x - 9 + j * 7, y - 3, 5, 2, j < d.hp ? GOLD : '#542240')
      }
    },
  ])
}

export function drawDevice(w, list, lane, spot) {
  const d = w.device
  if (!d || w.phase !== 'fight') return
  switch (d.kind) {
    case 'cart':
      return drawCart(w, d, list, lane)
    case 'pinball':
      return drawPinball(w, d, list)
    case 'steam':
      return drawSteam(w, d, list, spot)
    case 'lotus':
      return drawLotus(w, d)
    case 'crane':
      return drawCrane(w, d, list, lane)
    case 'idol':
      return drawIdol(w, d, list)
  }
}
