// The ribbon follows a low tilted ring so eyes and wind-up poses remain
// readable behind it. Trailing stitches separate its two silk surfaces.
import * as g from '../core/gfx.js'
import { clamp } from '../core/util.js'

const IVORY = '#fff4cf',
  ROSE = '#fc5da7',
  AMBER = '#ffad25'
function tassel(x, y, a, color) {
  const co = Math.cos(a),
    si = Math.sin(a)
  g.line(x - 6 * co, y - 6 * si, x + 6 * co, y + 6 * si, '#6b2454', 4)
  g.line(x - 5 * co, y - 5 * si, x + 5 * co, y + 5 * si, IVORY, 2)
  g.star(x, y, 5, 3, 4, a, color)
  g.ellipse(x, y, 2, 2, '#fff9a0')
  for (let i = -1; i <= 1; i++)
    g.line(x + 4 * co, y + 4 * si, x + 11 * co - i * 2 * si, y + 11 * si + i * 2 * co, i ? ROSE : IVORY, 1.4)
}
function ribbon(x, y, dir, t, r, tilt, color, tail = 0.8) {
  let px, py
  for (let j = 0; j <= 27; j++) {
    const q = j / 27,
      a = t + tail * Math.PI * (q - 1)
    const xx = x + dir * r * Math.cos(a)
    const yy = y + r * (0.26 * Math.sin(a) + tilt * Math.cos(a)) + 3 * Math.cos(a * 3 + t)
    if (j) {
      const w = 1 + q * 3
      g.line(px, py, xx, yy, Math.cos(a * 2) > 0 ? color : '#b02ac5', w)
      g.line(px, py - w * 0.36, xx, yy - w * 0.36, j % 4 ? IVORY : ROSE, 1)
    }
    px = xx
    py = yy
  }
  tassel(px, py, dir * t, color)
}

export function silkRing(f, k) {
  const x = f.x,
    y = f.y - f.z
  const r = f.r * (0.4 + 0.6 * Math.sin(k * 2.45))
  const a = k * 5.8
  const petals = f.r > 60 ? 5 : 3
  g.alpha(clamp((1 - k) * 2, 0, 1))
  for (let i = 0; i < petals; i++) {
    const theta = (2 * Math.PI * i) / petals + a * 0.65
    const u = x + r * 0.74 * Math.cos(theta),
      v = f.y + 0.27 * r * Math.sin(theta) - 6 - k * 9
    g.star(u, v, 4, 1.6, 5, theta, f.color)
    g.rect(u - 1, v - 1, 2, 2, IVORY)
  }
  ribbon(x, y, f.dir, a, r, 0.1, f.color, 1.16)
  if (r > 52) ribbon(x, y, -f.dir, a + 0.15, r * 0.94, -0.175, ROSE, 0.78)
  g.alpha(1)
}

export function fault(f, k) {
  // A broken, glowing stone lip at both edges of the strike.
  const x = f.x,
    y = f.y
  const q = 1 - (1 - k) ** 4
  const r = f.r * (0.32 + q * 0.68)
  g.alpha(clamp(1.32 - k * 1.38, 0, 1))
  g.ring(x, y, r, r * 0.25, f.color, 2)
  g.ring(x, y, r * 0.98, r * 0.233, IVORY)
  for (let side of [-1, 1]) {
    let u = x,
      v = y
    for (let n = 1; n <= 8; n++) {
      const dx = x + (side * r * n) / 8,
        dy = y + Math.sin(5 * n + side) * 4
      const z = 4 + (n % 3 === 0 ? 21 : 10) * (0.66 + 0.38 * Math.cos(n)) * Math.sin(k * 3.14)
      g.line(u, v, dx, dy, '#402132', 3)
      g.line(u, v - 1, dx, dy - 1, AMBER)
      if (n >= 4) {
        g.line(dx, dy, dx + side * z * 0.44, dy - z, f.color, n === 6 ? 4 : 2)
        g.line(dx, dy, dx + side * z * 0.34, dy - z + 2, IVORY)
        const h = z * 1.3 + 3 * k
        g.rect(dx + side * (4 + h * 0.36), dy - h, 4, 3, '#642038')
        g.rect(dx + side * (4 + h * 0.36), dy - h, 3, 1, f.color)
      }
      u = dx
      v = dy
    }
    g.star(x + side * r * 0.98, y, 7, 1.5, 4, 0.1, IVORY)
  }
  g.alpha(1)
}

export function castSilk(d) {
  const k = d.age / 0.64
  let x = d.origin,
    y = d.y - 30
  const xc = d.x,
    yc = d.y - 33 + 8 * Math.cos(k * 6.28)
  const sway = 8 * Math.sin(k * 6.28)
  for (let j = 1; j <= 22; j++) {
    const q = j / 22
    const dx = d.origin + (xc - d.origin) * q
    const dy = yc + (1 - q) * 4 + sway * Math.sin(q * 12 - k * 28) * (1 - 0.7 * q)
    g.line(x, y, dx, dy, ROSE, 3)
    g.line(x, y - 1, dx, dy - 1, IVORY)
    x = dx
    y = dy
  }
  ribbon(xc, yc, d.dir, d.age * 32, 20, -0.42, '#fd89ff', 1.55)
}
export function rush(d) {
  for (let j = 4; j > 0; j--) {
    const x = d.x - d.dir * (4 + j * 11)
    g.spr('rally2:10', x, d.y, { flip: d.dir < 0, alpha: 0.48 / j, sil: j % 2 ? AMBER : '#ff5530' })
  }
  for (let j = -2; j <= 2; j++) {
    const y = d.y - 30 + j * 7
    const x = d.x + d.dir * (27 - j * j * 3)
    g.line(x, y, x - d.dir * (14 + Math.sin(d.age * 73 + j) * 7), y - j * 3, AMBER, 3)
    g.line(x, y, x - d.dir * 7, y - j * 2, IVORY)
  }
}
