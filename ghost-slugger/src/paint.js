import { clamp, foes } from './content.js'
import { canReverse } from './grapple.js'
import { drawWardenWarnings } from './wardens.js'
import { attackPose } from './strikes.js'
import { weapons } from './weapons.js'
import { drawIncidents } from './incidents.js'
import { W, H } from './game.js'
export const canvas = document.querySelector('canvas')
export const c = canvas.getContext('2d', { alpha: false })
export const ink = '#080c21',
  cream = '#fff5dc',
  cyan = '#50f5ef',
  gold = '#ffcf55',
  red = '#ff4051',
  muted = '#adb5d3'
export const art = {}
export function rect(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
export function oval(x, y, w, h, color, edge = 0) {
  c.beginPath()
  c.ellipse(x, y, Math.max(0, w), Math.max(0, h), 0, 0, 6.284)
  if (edge) {
    c.lineWidth = edge
    c.strokeStyle = color
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}
export function poly(pts, color, stroke = 0) {
  c.beginPath()
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = color
    c.stroke()
  } else {
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
}
export function text(s, x, y, size, color = cream, align = 'center', font = 'Dot', edge = 0, max = 1200) {
  c.font = size + 'px ' + font + ', sans-serif'
  c.textAlign = align
  c.textBaseline = 'middle'
  if (edge) {
    c.lineJoin = 'round'
    c.strokeStyle = ink
    c.lineWidth = edge
    c.strokeText(s, x, y, max)
  }
  c.fillStyle = color
  c.fillText(s, x, y, max)
}
export const head = (s, x, y, size, color = cream, align = 'center', edge = 0, max = 1200) =>
  text(s, x, y + size * 0.067, size, color, align, 'Head', edge, max)
export function slash(x, y, w, h, color, skew = 10) {
  poly([x + skew, y, x + w, y, x + w - skew, y + h, x, y + h], color)
}
export function grad(x, y, X, Y, ...cols) {
  const g = c.createLinearGradient(x, y, X, Y)
  cols.forEach((s, i) => g.addColorStop(i / (cols.length - 1), s))
  return g
}
export function light(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  rect(x - r, y - r, r * 2, r * 2, g)
}
const cells = {
  bikes: [
    [0, 559],
    [559, 941],
    [
      [0, 836],
      [0, 836],
    ],
  ],
  wardens: [
    [0, 396, 816],
    [396, 816, 1254],
    [
      [0, 300, 604, 916],
      [0, 290, 581, 890],
      [0, 296, 570, 887],
    ],
  ],
  reactions: [
    [0, 304, 621, 936],
    [304, 621, 936, 1254],
    [
      [0, 314, 600, 921],
      [0, 302, 586, 909],
      [0, 311, 581, 906],
      [0, 315, 572, 906],
    ],
  ],
  visitors: [
    [0, 296, 613, 926],
    [296, 613, 926, 1254],
    [
      [0, 271, 602, 909],
      [0, 274, 609, 909],
      [0, 269, 578, 905],
      [0, 252, 566, 878],
    ],
  ],
  throws: [
    [0, 443],
    [443, 887],
    [
      [0, 464, 869, 1312],
      [0, 464, 869, 1312],
    ],
  ],
  hitposes: [
    [0, 319, 624, 931],
    [319, 624, 931, 1254],
    [
      [0, 322, 604, 913],
      [0, 316, 602, 900],
      [0, 310, 595, 906],
      [0, 316, 585, 890],
    ],
  ],
  hero: [
    [0, 305, 624, 955],
    [314, 624, 937, 1254],
    [
      [0, 315, 620, 950],
      [0, 301, 615, 963],
      [0, 300, 618, 957],
      [0, 326, 608, 949],
    ],
  ],
  foes: [
    [0, 308, 630, 942],
    [306, 627, 939, 1254],
    [
      [0, 294, 623, 913],
      [0, 275, 617, 915],
      [0, 278, 608, 902],
      [0, 274, 610, 899],
    ],
  ],
  lords: [
    [0, 307, 631, 950],
    [305, 626, 949, 1254],
    [
      [0, 267, 604, 880],
      [0, 262, 603, 874],
      [0, 274, 601, 879],
      [0, 283, 602, 874],
    ],
  ],
  items: [
    [0, 310, 611, 907],
    [309, 610, 906, 1225],
    [
      [0, 336, 659, 948],
      [0, 335, 648, 943],
      [0, 334, 614, 958],
      [0, 338, 611, 954],
    ],
  ],
}
cells.jin = cells.hero
const frames = {}
export async function loadArt() {
  await Promise.all([
    document.fonts.load('22px Dot'),
    document.fonts.load('42px Head'),
    ...Object.entries(ART).map(async ([k, url]) => {
      const img = new Image()
      img.src = url
      await img.decode()
      art[k] = img
      if (!cells[k]) return
      // Use visible pixels for the pivot, independent of transparent padding.
      const tmp = document.createElement('canvas')
      tmp.width = img.width
      tmp.height = img.height
      const ctx = tmp.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0)
      const data = ctx.getImageData(0, 0, img.width, img.height).data
      const cols = cells[k][2][0].length
      frames[k] = Array.from({ length: cells[k][0].length * cols }, (_, i) => {
        let r = Math.floor(i / cols),
          j = i % cols,
          [ys, ye, xs] = cells[k],
          x0 = xs[r][j],
          x1 = xs[r][j + 1] || img.width,
          y0 = ys[r],
          y1 = ye[r]
        let l = x1,
          t = y1,
          b = y0,
          h = x0
        for (let y = y0; y < y1; y++)
          for (let x = x0; x < x1; x++)
            if (data[(x + y * img.width) * 4 + 3] > 155) {
              l = Math.min(l, x)
              t = Math.min(t, y)
              b = Math.max(b, y)
              h = Math.max(h, x)
            }
        return [l, t, h - l + 1, b - t + 1]
      })
    }),
  ])
}
export function sprite(k, i, x, y, h, dir = 1, tilt = 0, glow = 0) {
  const [sx, sy, w, hh] = frames[k][i]
  const hero = k === 'hero' || k === 'jin'
  let scale =
    h /
    (k === 'bikes'
      ? hh
      : k === 'wardens'
        ? 377
        : k === 'throws'
          ? 348
          : k === 'hitposes'
            ? 265
            : hero
              ? 290
              : k === 'items'
                ? Math.max(w, hh)
                : k === 'lords' && i >= 12
                  ? 256
                  : 289)
  const offset =
    k === 'bikes'
      ? 0.5
      : k === 'wardens'
        ? [0.5, 0.49, 0.5, 0.4][i % 4]
        : k === 'throws'
          ? [0.42, 0.48, 0.5, 0.45][i % 4]
          : k === 'hitposes' || k === 'reactions'
            ? 0.5
            : hero
              ? [0.54, 0.53, 0.51, 0.55, 0.49, 0.57, 0.395, 0.47, 0.54, 0.5, 0.5, 0.4, 0.54, 0.55, 0.5, 0.5][
                  i
                ]
              : k === 'items'
                ? 0.5
                : [0.5, 0.53, 0.53, 0.41][i % 4]
  c.save()
  c.translate(Math.round(x), Math.round(y))
  c.scale(dir, 1)
  if (tilt) {
    c.translate(0, -hh * scale * 0.48)
    c.rotate(tilt)
    c.translate(0, hh * scale * 0.48)
  }
  if (glow) c.filter = 'brightness(' + glow + ')'
  c.drawImage(art[k], sx, sy, w, hh, -w * scale * offset, -hh * scale, w * scale, hh * scale)
  c.restore()
}
export const icon = (i, x, y, h) => sprite('items', i, x, y + h / 2, h)
export function backdrop(k) {
  c.imageSmoothingEnabled = true
  c.drawImage(art[k], 0, 0, W, H)
}
export function motes(time, petal = false, count = 47) {
  c.save()
  for (let i = 0; i < count; i++) {
    const x = ((i * 137.12 + time * (11 + (i % 32))) % 1040) - 40
    let y = (i * 53.29 + time * (18 + (i % 17))) % 575
    if (!petal) y = 570 - y
    c.globalAlpha = 0.5 + 0.38 * Math.sin(time * 2 + i)
    c.save()
    c.translate(x + Math.sin(time + i) * 12, y)
    c.rotate(petal ? time + i : -0.74)
    rect(
      0,
      0,
      petal ? 5 : 1.7 + (i % 4),
      petal ? 2.8 : 1.6,
      petal ? '#ffbcda' : i % 4 ? '#ff9048' : '#ffe6a5'
    )
    c.restore()
  }
  c.restore()
}
export function portrait(id, x, y, w, h = w) {
  const side = art.portraits.width / 3
  c.drawImage(
    art.portraits,
    Math.round(id % 3) * side + 3,
    Math.floor(id / 3) * side + 3,
    side - 6,
    side - 6,
    x,
    y,
    w,
    h
  )
}
export function panelImage(key, i, x, y, w, h) {
  const img = art[key],
    sw = img.width / 2,
    sh = img.height / 2
  c.drawImage(img, (i % 2) * sw + 3, (i >> 1) * sh + 3, sw - 6, sh - 6, x, y, w, h)
}
function box(b, t) {
  const { x, y } = b
  oval(x, y, 38, 8, '#06091ca6')
  c.save()
  c.translate(x - 25, y - 46)
  rect(-3, -3, 56, 51, '#120e24')
  rect(0, 0, 50, 45, '#7a3035')
  for (let i = 0; i < 4; i++) rect(3 + i * 12, 2, 9, 41, '#aa5634')
  for (const j of [0, 38]) {
    rect(0, j, 50, 7, '#da8545')
    rect(0, j, 50, 2, '#ffc572')
    for (const k of [3, 43]) rect(k, j + 2, 3, 3, ink)
  }
  poly([2, 36, 42, 7, 49, 7, 49, 12, 12, 38, 2, 38], '#ed9856')
  if (b.clue) {
    light(25, 20, 79, '#ffcf4faa')
    c.strokeStyle = gold
    c.lineWidth = 3
    c.strokeRect(-1, -1, 52, 47)
    rect(12, 6, 27, 33, '#672638')
    text('★', 25, 21, 21, gold)
    const top = -20 + Math.sin(t * 6) * 3
    text('차표 단서', 25, top, 15, gold, 'center', 'Dot', 4)
    poly([20, top + 10, 30, top + 10, 25, top + 15], gold)
    c.restore()
    return
  }
  c.rotate(-0.1)
  rect(18, 11, 14, 26, '#ffdc71')
  text('福', 25, 24, 12, '#bc2f27', 'center', 'sans-serif')
  c.restore()
}
function player(p, t, win) {
  const k = p.id ? 'jin' : 'hero',
    col = p.id ? cyan : gold
  const a = p.attack
  let frame = p.move ? [1, 2, 3, 2][Math.floor(p.walk) % 4] : 0
  if (p.z > 0) frame = 10
  if (a) frame = a.deflected && !a.swung ? 6 : attackPose(a)
  if (p.slide) frame = 12
  if (p.stun) frame = 13
  if (p.ult || win) frame = 15
  if (!p.hp) frame = 14
  let y = p.y - p.z
  const h = (p.id ? 135 : 129) * (1 + (p.y - 420) * 0.00062)
  if (p.energy >= 100 && p.hp) light(p.x, y - 55, 98, '#02ffd240')
  if (p.guard && p.hp) oval(p.x, y - 60, 56, 72, '#59edff88', 1.7)
  c.save()
  if (p.inv > 0 && !p.slide && !p.ult && !p.grab && Math.floor(t * 19) % 2) c.globalAlpha = 0.63
  if (p.grab) {
    const j = { reach: 0, miss: 0, lift: 1, hold: 2, throw: 3, bash: 3 }[p.grab.phase]
    sprite('throws', p.id * 4 + j, p.x, y, h, p.dir)
  } else
    sprite(k, frame, p.x, y, h + (frame === 0 ? Math.sin(t * 5) * 1.65 : 0), p.dir, 0, p.blink ? 1.65 : 0)
  c.restore()
  if (p.hp && !p.grab) {
    const py = y - (frame === 12 ? 93 : h + 20) + Math.sin(t * 4) * 2
    text(p.id + 1 + 'P', p.x, py, 13, col, 'center', 'Dot', 3)
    poly([p.x - 5, py + 9, p.x + 5, py + 9, p.x, py + 15], col)
    if (p.roll) rect(p.x - 20, p.y + 9, 40 * (1 - p.roll / 0.74), 2, cyan)
  }
}
function enemy(e, t) {
  const k = e.warden != null ? 'wardens' : e.boss ? 'lords' : e.variant != null ? 'visitors' : 'foes'
  const row = e.warden ?? e.variant ?? e.type % 4
  const f =
    e.mode === 'wind'
      ? 2
      : ['charge', 'recover'].includes(e.mode)
        ? 3
        : e.moving
          ? [1, 1, 0, 0][Math.floor(e.walk) % 4]
          : 0
  const y = e.y - e.z * (e.mode === 'grabbed' ? 1.45 : 1)
  const h = e.h * (1 + (e.y - 420) * 0.00058)
  c.save()
  if (e.blink && e.recoil) c.translate(Math.round(e.recoil * clamp(e.blink / 0.092, 0, 1)), 0)
  if (!e.hp) c.globalAlpha = clamp(e.death * 3.4, 0, 1)
  if (e.elite || e.enraged) light(e.x, y - 82, h * 0.89, '#ff55255a')
  const tilt = e.death ? -1.25 : e.stun ? -0.25 : e.mode === 'wind' ? -0.07 : 0
  const carried = e.mode === 'grabbed',
    flying = e.z > 2 || e.flying?.thrown
  const pose = carried
    ? 3
    : flying
      ? 2
      : !e.hp
        ? 3
        : e.stun
          ? 1
          : e.moving && e.mode === 'seek' && Math.floor(e.walk) % 4 === 2
            ? 0
            : -1
  if (e.warden == null && !e.boss && pose >= 0) {
    if (e.flying?.thrown) {
      for (let j = 0; j < 6; j++) {
        const sx = e.x - e.flying.dir * (45 + j * 4)
        rect(sx, y - 68 + j * 10, -e.flying.dir * (30 + ((j * 7) % 21)), 2, j % 2 ? gold : cream)
      }
    }
    sprite(
      e.variant == null ? 'hitposes' : 'reactions',
      row * 4 + pose,
      e.x,
      y,
      h,
      carried ? -e.dir : e.dir,
      e.flying?.thrown ? -e.flying.age * 3.8 : carried ? 0.06 : 0,
      e.blink ? 1.93 : 0
    )
  } else
    sprite(
      k,
      row * 4 + f,
      e.x,
      y,
      h + (e.moving ? Math.sin(e.walk * 3) * 2 : Math.sin(t * 4 + e.x) * 1.8),
      e.dir,
      carried ? 1.56 : flying ? -0.58 : tilt,
      e.blink ? 2.07 : e.mode === 'wind' && e.clock < 0.14 ? 1.65 : 0
    )
  c.restore()
  if (!e.hp) return
  const ty = y - (carried ? h * 0.4 : h) - 9
  if (!e.boss && e.warden == null) {
    rect(e.x - 26, ty - 3, 52, 6, ink)
    rect(e.x - 24, ty - 1, (48 * e.hp) / e.max, 2.8, e.elite ? gold : '#ff4f61')
    if (e.elite) text('정예', e.x, ty - 13, 11, gold, 'center', 'Dot', 3)
  }
  if (e.stun && e.boss) text('★  ★  ★', e.x, ty - 13, 15, gold, 'center', 'Dot', 2)
  else if (e.mode === 'wind' && e.warden == null) {
    const x = e.x + e.dir * 33
    if (e.variant === 2 && !e.braced) {
      slash(e.x - 36, ty - 55, 72, 20, '#100d20de', 5)
      text('강철 방어', e.x, ty - 45, 11, gold, 'center', 'Dot', 2)
      oval(e.x, e.y - e.h * 0.49, 68, 74, '#ffcd5944', 2)
    }
    slash(x - 11, ty - 33, 23, 29, red, 6)
    head('!', x, ty - 18, 23, 'white')
  }
}
function roadSigns(g, t) {
  for (const q of g.road?.events || []) {
    const u = clamp(1 - q.delay / q.max, 0, 1)
    c.save()
    c.translate(q.x, q.y)
    if (q.kind === 'pitch') {
      c.scale(q.d, 1)
      rect(0, -62, 1480, 6, '#ffab3155')
      for (let j = 0; j < 14; j++) {
        const x = j * 112 + ((t * 250) % 112)
        poly([x, -66, x + 8, -59, x, -52], '#ffd069', 2)
      }
      light(5, -58, 63, '#ff6b29cc')
      icon(0, 5, -58, 27 + u * 19)
    } else if (q.kind === 'bolt') {
      oval(0, 0, 85, 53, '#c233fc55')
      oval(0, 0, 85, 53, '#f2bfff', 2)
      oval(0, 0, 85 * u, 53 * u, '#ad50ffae')
      icon(2, 0, -24, 25 + u * 9)
    } else {
      if (!q.active) {
        const x = clamp(g.cam + 480 - q.x, -950, 950)
        slash(x - 117, -207, 234, 32, '#071831e3')
        text('파도 주의!   점프 / 회피', x, -191, 15, cyan)
      }
      c.scale(q.d, 1)
      const n = q.active ? 1 : 0.22 + 0.78 * u
      rect(-120, -74, 140, 148, grad(-120, 0, 20, 0, '#07247400', '#09cbdb88', '#a6fffebb'))
      for (let j = 0; j < 9; j++) {
        const y = -67 + j * 17
        const x = 10 * Math.sin(t * 16 + j)
        c.save()
        c.translate(x, y)
        c.scale(n, n)
        c.beginPath()
        c.moveTo(-72, 10)
        c.quadraticCurveTo(-20, -35, 6, -36)
        c.quadraticCurveTo(28, -38, 30, -16)
        c.quadraticCurveTo(14, -30, 10, -17)
        c.lineTo(9, 10)
        c.fillStyle = '#15b9cfad'
        c.fill()
        c.strokeStyle = '#a8ffff'
        c.lineWidth = 2
        c.stroke()
        for (let i = 0; i < 4; i++)
          rect(4 - i * 12, -25 - 12 * Math.sin(t * 17 + i * 6 + j) * 2, 3, 3, '#fff')
        c.restore()
      }
    }
    c.restore()
  }
}
function warnings(g, t) {
  for (const e of g.enemies) {
    if (!e.boss || !e.hp || e.stun) continue
    if (e.type === 5 && e.mode === 'wind' && e.kind === 'fan') {
      const n = 1 - e.clock / e.wind
      for (let j = 0; j < (e.enraged ? 5 : 3); j++) {
        const a = j * 2.4 + t * 5
        const r = (1 - n) * 72 + 26,
          x = e.x + Math.cos(a) * r,
          y = e.y - 87 + Math.sin(a) * r * 0.59
        light(x, y, 22, '#3bede993')
        oval(x, y, 4, 6, cream)
      }
    }
    if (e.type === 6 && e.mode === 'charge') {
      for (let j = 0; j < 4; j++) {
        const x = e.x - e.dir * (23 + 11 * j),
          y = e.y - 23 - 22 * j
        poly([x, y - 4, x - 160 * e.dir, y + 8, x - 24 * e.dir, y + 5], j % 2 ? '#ff933cbd' : '#ffe1a6d1')
      }
    }
    if (canReverse(g, e)) {
      oval(e.x, e.y - 2, 84, 22, '#69fff7c0', 3)
      light(e.x, e.y - 24, 89, '#5bfaf04d')
    }
  }
  for (const e of g.enemies)
    if (e.mode === 'wind' && e.warden == null) {
      const n = clamp(1 - e.clock / e.wind, 0, 1)
      if (['orb', 'fan', 'rain', 'warp'].includes(e.kind)) {
        light(e.x + e.dir * 21, e.y - 91, 25 + n * 55, '#f25cffbf')
        continue
      }
      c.save()
      c.translate(e.x, e.y)
      c.scale(e.dir, 1)
      const d = e.depth,
        r = e.range
      rect(-20, -d, r + 28, d * 2, '#ff2a493d')
      rect(-20, -d, (r + 28) * n, d * 2, '#ff3c4e54')
      for (const y of [-d, d]) rect(-20, y, r + 28, 2, '#ff6270')
      for (let x = 16; x < r; x += 38) poly([x, -8, x + 9, 0, x, 8], '#ffaf86', 2.5)
      c.restore()
    }
  for (const m of g.marks) {
    const r = m.r
    oval(m.x, m.y, r, r * 0.625, '#ff185950')
    oval(m.x, m.y, r, r * 0.625, '#ff506f', 2.8)
    const p = 1 - m.time / m.max
    oval(m.x, m.y, r * p, r * p * 0.625, '#ff406b88')
  }
}

export function drawEffect(f) {
  const { kind, x, y, color } = f
  const n = 1 - f.life / f.max
  c.save()
  c.globalAlpha = clamp((1 - n) * 2, 0, 1)
  c.translate(x, y)
  if (kind === 'text')
    head(f.label, 0, -n * 51 - 7 * Math.sin(n * 3.14), f.size * (1.23 - 0.3 * n), color, 'center', 3.5)
  if (kind === 'bellWave') {
    for (let j = 0; j < 3; j++) {
      const r = Math.max(0, (n - j * 0.14) * f.r * 1.19)
      if (r > 0) oval(0, 0, r, r * 0.625, j === 1 ? '#fff' : gold, 6 * (1 - n) + 1)
    }
    light(0, -22, 126, '#ffc45b68')
  }
  if (kind === 'bash' || kind === 'toss') {
    c.scale(f.dir, 1)
    for (let j = -2; j <= 2; j++) {
      const xx = n * 100 - Math.abs(j) * 16
      poly([xx - 90, j * 15, xx + 29, j * 14 - 4, xx + 62, j * 14, xx, j * 14 + 4], j % 2 ? cream : color)
    }
    if (kind === 'bash') oval(0, 0, 95 * n, 95 * n, gold, 8 * (1 - n) + 1)
  }
  if (kind === 'spark') {
    const r = (f.big ? 62 : 35) * (1 - 0.75 * n),
      strength = f.power ?? 0.5
    c.scale(f.dir || 1, 1)
    c.rotate(f.style === 'riser' ? -0.83 : f.style === 'dive' ? 0.72 : -0.12)
    light(0, 0, r * 1.7, f.style === 'guard' ? '#53eeff88' : '#ff9c2480')
    for (let i = 0; i < 8; i++) {
      c.save()
      c.rotate(0.7854 * i + 0.26 * n)
      const len = r * (i === 0 ? 1.37 : i % 2 ? 0.48 : 0.87)
      poly([-5, -6, len * 0.45, -4, len, 0, 5, 7], color)
      poly([0, -3, len * 0.78, 0, 1, 4], '#fff')
      c.restore()
    }
    if (strength > 0.7) oval(r * 0.13, 0, r * (0.36 + n), r * (0.49 + n), color, 2.8 * (1 - n))
    oval(0, 0, r * 0.19, r * 0.19, cream)
  }
  if (kind === 'bit') {
    const d = f.max * n
    c.translate(d * f.vx, d * f.vy + d * d * 340)
    c.rotate(Math.atan2(f.vy, f.vx))
    rect(0, 0, 9 - 8 * n, 3 - 2 * n, color)
  }
  if (kind === 'swing') {
    c.scale(f.dir, 1)
    const k = f.k,
      reach = f.reach || 119
    if (k === 4) {
      oval(0, -7, reach * (0.56 + 0.44 * n), 22 + 13 * n, color, 4 * (1 - n) + 1)
      oval(0, -7, reach * (0.49 + 0.37 * n), 17 + 12 * n, '#fff', 2)
    } else {
      c.translate(0, k === 3 ? -83 : -61)
      c.scale(reach / 132, k === 3 ? 1.04 : k === 2 ? 0.77 : 0.54)
      c.rotate(k === 3 ? -0.64 : k === 1 ? -0.22 : 0.06 + 0.13 * n)
      if (k === 1 || k === 3) c.scale(1, -1)
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.moveTo(5, -68)
        c.bezierCurveTo(147, -95, 181, 28, 54, 58)
        c.bezierCurveTo(142, 12, 123, -65, 5, -68)
        c.fillStyle = [k >= 2 ? '#ff6d21ba' : '#49e6efab', color, '#fff'][j]
        c.fill()
        c.scale(0.963, 0.88)
      }
    }
  }
  if (kind === 'ghost') {
    c.globalAlpha = 0.34 * (1 - n)
    sprite(f.id ? 'jin' : 'hero', 12, 0, 0, 130, f.dir, 0, 1.6)
  }
  if (kind === 'tiger') {
    c.translate(f.dir * n * 1210, -36 - Math.sin(n * 3.14) * 61)
    c.scale(f.dir, 1)
    light(-52, -90, 265, '#02ffff77')
    for (let j = 0; j < 19; j++)
      rect(-120 - j * 19, -180 + ((j * 31) % 176), 78 + j * 11, 1 + (j % 4), '#53fff5aa')
    sprite('lords', 12 + [0, 1, 2, 3, 3, 1, 2, 3][Math.min(7, Math.floor(n * 8))], 0, 0, 260)
  }
  if (kind === 'ring') oval(0, 0, n * f.r, n * f.r, color, 1 + 10 * (1 - n))
  if (kind === 'bolt') {
    const a = [0, 0]
    for (let i = 1; i <= 8; i++) a.push(((f.tx - x) * i) / 8, ((f.ty - y) * i) / 8 + (i % 2 ? 17 : -9))
    poly(a, cyan, 7)
    poly(a, '#fff', 2)
  }
  if (['quake', 'pillar', 'dust'].includes(kind)) {
    const r = f.r || 45
    oval(0, 0, n * r, n * r * 0.32, color, 1 + 7 * (1 - n))
    for (let j = -3; j <= 3; j++) {
      const xx = j * r * 0.26
      const h = (kind === 'pillar' ? 240 : kind === 'dust' ? 19 : 72) * (1 - n) * (1 - Math.abs(j) * 0.13)
      poly([xx - 10, 0, xx + j * 8, -h, xx + 10, 0], color)
    }
  }
  c.restore()
}
export function world(g, t, settings) {
  const shake = settings.shake ? g.shake : 0
  c.save()
  const kick = settings.shake && g.kick
  const u = kick ? 1 - kick.t / 0.15 : 1
  const punch = kick ? kick.power * (1 - u) ** 2 : 0
  const sx = kick ? -kick.dir * 6.4 * punch * Math.cos(9 * u) : 0
  c.translate(
    Math.round(sx + Math.sin(t * 121) * shake * 0.34),
    Math.round(-2.9 * punch + Math.cos(t * 93) * shake * 0.29)
  )
  streets(g, t)
  rect(-8, 0, 980, 540, grad(0, 0, 0, 540, '#05091d8a', '#0708221c', '#01051814', '#0c0a2e34'))
  if (g.stage === 0 || g.stage === 6) {
    for (let j = 0; j < 66; j++) {
      const x = (j * 139.4 + 999 - ((t * 84) % 999)) % 999
      const y = (j * 72.7 + t * 529) % 620
      poly([x, y, x - 3, y + 18], '#92d8ff48', 1)
    }
  }
  motes(t, g.stage === 4 || g.stage === 5, 28)
  if (g.players.some((p) => p.ult)) rect(0, 0, W, H, '#03122f9e')
  c.save()
  c.translate(-Math.round(g.cam), 0)
  drawIncidents(g, t, { c, icon, rect, grad, poly, light, sprite, text, head, oval, art })
  roadSigns(g, t)
  warnings(g, t)
  drawWardenWarnings(g, t, { c, rect, poly, light, oval, text })
  if (g.door && !g.transit) drawGate(g.door, t)
  const actors = [...g.players, ...g.enemies, ...g.boxes.filter((b) => b.hp)]
  for (const a of actors) oval(a.x, a.y - 3, a.boss ? 68 : 43, 11, '#02041594')
  for (const b of g.loot) {
    const y = b.y - 21 + Math.sin(5 * t) * 4
    light(b.x, y, 33, '#ffce4488')
    const weapon = weapons[b.id]
    if (weapon) {
      light(b.x, y, 47, '#ffdc6677')
      text(weapon.name, b.x, y - 35, 13, gold, 'center', 'Dot', 4)
    }
    icon(weapon?.icon ?? b.id, b.x, y, weapon ? 40 : 34)
  }
  for (const a of actors.sort((a, b) => a.y - b.y)) {
    if (a.id != null) player(a, t, g.phase === 'clear')
    else if (a.type != null) {
      c.save()
      if (
        a.mode !== 'grabbed' &&
        g.players.some(
          (p) => p.hp && p.y <= a.y && a.y - p.y < 75 && Math.abs(a.x - p.x) < (a.boss ? 87 : 49)
        )
      )
        c.globalAlpha = 0.57
      enemy(a, t)
      c.restore()
    } else box(a, t)
  }
  for (const s of g.shots) {
    const y = s.y - 58
    const col =
      s.water && !s.water.taken && !s.owner
        ? '#66ffed'
        : s.kind === 'emberBall'
          ? '#ff8c34'
          : s.owner
            ? cyan
            : s.kind === 'orb'
              ? '#89fc5e'
              : '#ff73eb'
    light(s.x, y, 40, col + 'bf')
    for (let j = 1; j <= 5; j++) oval(s.x - j * 0.017 * s.vx, y, 14 - 2 * j, 11 - 2 * j, col + '99')
    if (s.kind === 'pitch' || s.kind === 'emberBall') icon(0, s.x, y, 39)
    else if (s.kind === 'spiritFan') icon(5, s.x, y, 30)
    else if (!s.owner) {
      oval(s.x, y, 15, 15, col)
      oval(s.x, y, 9, 9, '#fff')
      oval(s.x, y, 18, 18, '#fff', 1.5)
    } else icon(s.kind === 'knife' ? 6 : ['return', 'fire'].includes(s.kind) ? 0 : 15, s.x, y, 31)
  }
  for (const f of g.fx) {
    if (f.kind === 'swing') {
      const p = g.players[f.id]
      if (!p?.hp || p.stun || p.slide || p.grab) continue
      drawEffect({ ...f, x: p.x, y: p.y - p.z })
    } else drawEffect(f)
  }
  c.restore()
  for (const e of g.enemies)
    if (e.hp && (e.x < g.cam - 5 || e.x > g.cam + W + 5)) {
      const d = e.x < g.cam ? -1 : 1,
        x = d < 0 ? 8 : W - 8
      poly([x, e.y - 64, x - d * 12, e.y - 74, x - d * 12, e.y - 54], red)
    }
  if (g.flash && settings.shake) rect(0, 0, W, H, 'rgba(255,168,116,' + Math.min(0.23, g.flash * 1.5) + ')')
  c.restore()
}

const plates = {
  market: ['east', 0],
  arcade: ['east', 2],
  station: ['south', 0],
  bridge: ['south', 2],
  roof: ['north', 0],
  forest: ['north', 2],
  cages: ['detour', 0],
  harbor: ['detour', 2],
  altar: ['storm', 0],
}
function streets(g, t) {
  const name = g.zone[0],
    scroll = Math.round(g.cam)
  if (g.boss) {
    c.drawImage(art[name], -6, -8, 972, 554)
    return
  }
  const [sheet, part] = plates[name]
  // Overlap the architecture at structural supports. The pavement forms one
  // continuous strip, with the reflection reversed at every join.
  const cut = 346,
    lane = art[name]
  for (let j = 0; j < 3; j++) {
    const x = j * 900 - scroll
    if (x > 973 || x < -974) continue
    if (j === 0) c.drawImage(lane, x - 6, -9, 973, 553)
    else if (g.interior && j === (g.west ? 2 : 1))
      panelImage(g.interior.key, g.interior.panel, x - 4, -9, 972, 553)
    else panelImage(sheet, part + (g.west ? 1 : j - 1), x - 4, -9, 972, 553)
  }
  for (let j = 0; j < 3; j++) {
    const x = j * 940 - scroll - 8
    if (x > 970 || x < -957) continue
    c.save()
    c.translate(j % 2 ? x + 942 : x, cut)
    c.scale(j % 2 ? -1 : 1, 1)
    c.drawImage(lane, 1, lane.height * 0.646, lane.width - 2, lane.height * 0.353, 0, 0, 942, 204)
    c.restore()
  }
  const tint = ['#ff9861', '#ef64ff', '#ffb96c', '#33fadc', '#ffc6e6', '#80e5ff', '#44b5ff', '#91e1bc'][
    g.stage
  ]
  rect(-8, cut - 5, 976, 9, grad(0, cut - 5, 0, cut + 4, '#110c2277', '#090a2066', '#07081e00'))
  for (const at of [900, 1800]) {
    const x = at - scroll
    if (x < -46 || x > 1002) continue
    c.save()
    c.translate(x, 0)
    rect(-55, 0, 110, cut + 4, grad(-55, 0, 55, 0, '#05071a00', '#040514bd', '#05071a00'))
    rect(-18, -10, 36, cut + 12, '#070d20')
    rect(-15, -10, 27, cut + 9, '#242137')
    rect(-13, -10, 3, cut + 10, '#474057')
    rect(6, -10, 4, cut + 10, '#121329')
    for (const y of [62, 85, 228, 305, 334]) {
      rect(-22, y, 44, 13, ink)
      rect(-20, y + 2, 40, 6, '#46425a')
      for (const dx of [-16, 13]) rect(dx, y + 4, 3, 3, '#9391ad')
    }
    rect(-8, 110, 17, 96, '#111223')
    rect(-5, 113, 11, 90, tint)
    rect(-2, 114, 4, 88, cream)
    light(0, 155, 62, tint + '55')
    oval(0, 348, 50, 6, '#080b2977')
    c.restore()
  }
  if (g.go) {
    // Foreground railing runs past faster than the buildings.
    const x = 1060 - (scroll % 900) * 1.39
    rect(x - 68, 501, 192, 10, '#080d20')
    rect(x - 68, 502, 192, 2, tint + '91')
    for (let j = -1; j < 3; j++) {
      rect(x + j * 50, 504, 8, 40, ink)
    }
  }
}

function drawGate(d, t) {
  c.save()
  c.translate(d.x, d.y)
  const up = d.dy < 0,
    col = up ? '#59fff1' : '#ffc850',
    pulse = 0.65 + Math.sin(6 * t) * 0.24
  if (up) {
    rect(-75, -128, 150, 128, grad(0, -128, 0, 0, '#06092011', '#020e28ee', '#056075ce'))
    for (const x of [-77, 73]) {
      rect(x, -136, 4, 136, col)
      light(x + 1, -42, 64, '#2affeb60')
    }
    rect(-77, -136, 154, 4, col)
  } else {
    poly([-81, 9, -69, -29, 69, -29, 81, 9], ink)
    for (let i = 0; i < 5; i++) rect(-70 - i * 2, -26 + i * 8, 140 + i * 4, 3, '#96585c')
  }
  light(0, -5, 100, col + '62')
  rect(-78, up ? 0 : 8, 156, 4, col)
  c.globalAlpha = pulse
  for (let j = 0; j < 3; j++) {
    const y = (j * 11 + ((t * 38) % 11) - 16) * d.dy + (up ? -18 : -14)
    poly([-23, y - 9 * d.dy, 0, y, 23, y - 9 * d.dy], cream, 4)
  }
  c.restore()
}
