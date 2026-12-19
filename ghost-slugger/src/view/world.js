// Draws one World. Visual randomness lives here (Math.random), never in the sim.
import * as g from '../core/gfx.js'
import { W, H, VW, ZOOM, clamp } from '../core/util.js'
import { AFFIXES } from '../data/enemies.js'

const INK = '#05040e'
const r = Math.random

export function drawWorld(w, o = {}) {
  const ctx = g.ctx
  const shake = o.shake === false ? 0 : w.shake
  const sx = shake ? Math.round((r() - 0.5) * shake * ZOOM) : 0,
    sy = shake ? Math.round((r() - 0.5) * shake * 0.6 * ZOOM) : 0
  ctx.save()
  ctx.translate(sx, sy)
  g.camera(w.cam)
  if (!g.plate(w.room.plate)) g.rect(0, 0, W, H, '#140c26')
  // a soft dark band where the floor meets the back so sprites read
  g.alpha(0.18)
  g.rect(0, w.floor[0] - 8, W, 4, INK)
  g.alpha(1)
  if (w.slow > 0) {
    g.alpha(0.22)
    g.rect(0, 0, W, H, '#1a3a6a')
    g.alpha(1)
  }
  drawGroundHazards(w)
  // shadows
  for (const k of w.props) g.ellipse(k.x, k.y + 1, 11, 3, 'rgba(5,4,14,0.5)')
  for (const e of w.enemies)
    if (!e.hidden && !(e.dead && e.st === 'dead' && e.deathT > 0.6))
      shadow(e.x, e.y, (e.def.w + 6) * (e.scale || 1), e.z)
  const p = w.player
  if (p.st !== 'out') shadow(p.x, p.y, 13, p.z)
  for (const k of w.pickups) shadow(k.x, k.y, 5, k.z)
  // y-sorted actors
  const list = []
  for (const k of w.props) list.push([k.y, () => drawProp(k)])
  for (const k of w.pickups) list.push([k.y - 0.5, () => drawPickup(w, k)])
  for (const e of w.enemies) list.push([e.y, () => drawEnemy(w, e)])
  for (const h of w.hazards)
    if (h.kind === 'tiger' || h.kind === 'decoy' || h.kind === 'scrap')
      list.push([h.y + 0.2, () => drawHazardActor(w, h)])
  list.push([p.y + 0.1, () => drawPlayer(w, p)])
  list.sort((a, b) => a[0] - b[0])
  for (const [, fn] of list) fn()
  for (const s of w.shots) drawShot(s)
  drawFx(w)
  g.camera(null)
  ctx.restore()
  drawOffscreen(w)
  if (w.flash > 0) {
    g.alpha(Math.min(0.55, w.flash * 0.6))
    g.rect(0, 0, W, H, w.flashColor)
    g.alpha(1)
  }
}

// Arrows on the screen edge for anyone outside the view: red while they wind up.
function drawOffscreen(w) {
  const c = w.cam
  for (const e of w.enemies) {
    if (e.dead || e.hidden || e.ally) continue
    const left = e.x < c.x - 2,
      right = e.x > c.x + VW + 2
    if (!left && !right) continue
    const telling = e.st === 'tell' || (e.def.boss && e.st === 'mv')
    if (!telling && e.st === 'enter') continue
    const y = clamp(Math.round((e.y - e.z - e.def.h * (e.scale || 1) * 0.5 - c.y) * ZOOM), 44, H - 14)
    const x = left ? 3 : W - 4
    const d = left ? 1 : -1
    const col = telling
      ? Math.floor(w.time * 14) % 2
        ? '#ff4a5a'
        : '#ffffff'
      : e.def.boss
        ? '#ffcf3f'
        : '#fff6e0'
    g.alpha(telling ? 1 : 0.75)
    for (let i = 0; i < 5; i++) g.rect(x + d * i, y - (4 - i), 1, (4 - i) * 2 + 1, INK)
    for (let i = 0; i < 4; i++) g.rect(x + d * (i + 1), y - (3 - i), 1, (3 - i) * 2 + 1, col)
    g.alpha(1)
  }
}

function shadow(x, y, rx, z = 0) {
  const k = clamp(1 - z / 220, 0.35, 1)
  g.ellipse(x, y + 1, rx * k, 3 * k, 'rgba(5,4,14,0.55)')
}

// ---------------- actors ----------------
function drawPlayer(w, p) {
  if (p.st === 'out') return
  let key
  if (typeof p.frame === 'string') key = 'throws:' + (p.throwBase + +p.frame.slice(1))
  else key = p.sheet + ':' + p.frame
  const x = p.x,
    y = p.y - p.z
  const blink =
    p.inv > 0.3 &&
    p.st !== 'dodge' &&
    p.st !== 'special' &&
    w.phase !== 'clear' &&
    Math.floor(w.time * 20) % 2 === 0
  if (p.st === 'charge') {
    const lvl = p.chargeLvl
    const sweet = lvl === 2 && p.sweetT < 0.16
    const c = sweet ? '#ffffff' : lvl === 2 ? '#ffcf3f' : lvl === 1 ? '#fff6e0' : '#8a86a8'
    g.ring(x, p.y - 2, 16 + Math.sin(w.time * 30) * 2, 5, c)
    if (lvl >= 1) for (let i = 0; i < 3; i++) g.rect(x + (r() - 0.5) * 30, y - r() * 60, 1, 2 + lvl, c)
    g.sprRim(key, x, y, c, { flip: p.dir < 0, alpha: blink ? 0.4 : 1, flash: sweet ? 0.6 : 0 })
    return
  }
  if (p.shield > 0) g.ring(x, y - 32, 18, 34, 'rgba(255,225,77,0.5)')
  g.spr(key, x, y, {
    flip: p.dir < 0,
    alpha: blink ? 0.35 : 1,
    flash: p.st === 'special' ? 0.5 : 0,
    flashColor: '#5ef0ff',
  })
}

function enemyKey(e) {
  return e.frame || e.def.sprite[0]
}
function drawEnemy(w, e) {
  if (e.hidden) return
  if (e.dead && !e.def.boss) {
    if (e.st === 'dead' && e.deathT > 0.4 && Math.floor(e.deathT * 20) % 2 === 0) return
  }
  const key = enemyKey(e)
  const x = e.x,
    y = e.y - e.z
  const sc = e.scale || 1
  const flash = e.flash > 0 ? 1 : 0
  const o = { flip: e.dir < 0, scale: sc, flash, flashColor: '#ffffff' }
  if (e.def.boss && e.dead) {
    o.flash = Math.floor(e.t * 16) % 2 ? 0.8 : 0
    o.flashColor = '#ff4a5a'
    o.alpha = clamp(1.6 - e.t * 0.6, 0, 1)
    o.squash = 1 - Math.max(0, e.t - 1.2) * 0.3
  }
  if (e.def.boss && e.st === 'stagger') {
    o.flash = Math.floor(e.t * 12) % 2 ? 0.45 : 0
    o.flashColor = '#ffe14d'
  }
  // telegraph: pulsing red rim on every wind-up
  const telling = e.st === 'tell' || (e.def.boss && e.st === 'mv' && e.frame === e.def.sprite[2])
  if (telling && !e.dead) {
    const pulse = Math.floor(w.time * 16) % 2 ? '#ff4a5a' : '#ffd0d0'
    g.sprRim(key, x, y, pulse, o)
  } else if (e.elite || e.affix?.size) {
    const c = e.affix?.size ? AFFIXES[[...e.affix][0]].color : '#ff4a5a'
    g.sprRim(key, x, y, c, o)
  } else g.spr(key, x, y, o)
  if (e.affix?.has('ghost')) {
    g.alpha(0.35)
    g.spr(key, x + Math.sin(w.time * 6) * 3, y, { ...o, sil: '#8fe8ff' })
    g.alpha(1)
  }
  // small health bar for regulars once hurt
  if (!e.def.boss && !e.dead && e.hp < e.max) {
    const bw = 22
    const bx = Math.round(x - bw / 2),
      by = Math.round(e.y + 4)
    g.rect(bx - 1, by - 1, bw + 2, 4, INK)
    g.rect(bx, by, bw, 2, '#3a1020')
    g.rect(bx, by, Math.max(1, Math.round((bw * e.hp) / e.max)), 2, e.elite ? '#ffcf3f' : '#ff4a5a')
  }
  if (e.burn > 0 && !e.dead && r() < 0.5)
    g.rect(x + (r() - 0.5) * 16, y - r() * e.def.h, 2, 2, r() < 0.5 ? '#ff6a3d' : '#ffcf3f')
  if (e.st === 'grabbed' || (e.stun > 0.5 && e.st === 'hurt' && e.guardBroken)) {
    for (let i = 0; i < 3; i++) {
      const a = w.time * 6 + (i * Math.PI * 2) / 3
      g.rect(x + Math.cos(a) * 10, y - e.def.h - 4 + Math.sin(a) * 3, 2, 2, '#ffe14d')
    }
  }
}

function drawProp(k) {
  const x = Math.round(k.x),
    y = Math.round(k.y)
  if (k.kind === 'box') {
    g.rect(x - 10, y - 16, 20, 16, '#7a4a26')
    g.rect(x - 10, y - 16, 20, 2, '#c98a4a')
    g.rect(x - 1, y - 16, 2, 16, '#c98a4a')
    g.box(x - 11, y - 17, 22, 18, INK)
  } else {
    g.rect(x - 8, y - 20, 16, 20, '#a82a2a')
    g.rect(x - 8, y - 15, 16, 2, '#e8c050')
    g.rect(x - 8, y - 6, 16, 2, '#e8c050')
    g.rect(x - 5, y - 20, 3, 20, '#d84a3a')
    g.box(x - 9, y - 21, 18, 22, INK)
  }
}
const PICK = { coins: 'icon21:14', rice: 'icon21:12', soda: 'icon21:13', chicken: 'icon39:12' }
function drawPickup(w, k) {
  const bob = k.z > 0 ? 0 : Math.round(Math.sin(w.time * 5 + k.x) * 1.5)
  const blink = k.t > 8 && Math.floor(k.t * 10) % 2
  if (blink) return
  g.spr(PICK[k.kind], k.x, k.y - k.z - 2 + bob)
}

// ---------------- hazards ----------------
function drawGroundHazards(w) {
  for (const h of w.hazards) {
    switch (h.kind) {
      case 'lane': {
        const k = h.t / h.life
        const x0 = h.dir > 0 ? h.x : h.x - h.len,
          x1 = h.dir > 0 ? h.x + h.len : h.x
        g.alpha(0.18 + 0.25 * k)
        g.rect(x0, h.y - 7, x1 - x0, 14, '#ff2a3a')
        g.alpha(1)
        const step = 14
        const off = Math.floor(w.time * 80) % step
        for (let x = x0 + off * h.dir; h.dir > 0 ? x < x1 : x > x0; x += step * h.dir) {
          g.rect(x, h.y - 1, 6, 2, '#ff8a8a')
        }
        break
      }
      case 'slam': {
        const k = clamp(h.t / h.warn, 0, 1)
        if (h.fired) {
          g.alpha(0.6)
          g.ellipse(h.x, h.y, h.r * 1.1, h.r * 0.45, '#ffd0a0')
          g.alpha(1)
          break
        }
        g.alpha(0.25)
        g.ellipse(h.x, h.y, h.r, h.r * 0.42, '#ff2a3a')
        g.alpha(1)
        g.ring(h.x, h.y, h.r, h.r * 0.42, '#ff4a5a')
        g.ring(h.x, h.y, h.r * k, h.r * 0.42 * k, '#ffd0d0')
        break
      }
      case 'pillar': {
        if (!h.fired) {
          const k = clamp(h.t / h.warn, 0, 1)
          g.alpha(0.3)
          g.ellipse(h.x, h.y, h.r, h.r * 0.4, '#c47bff')
          g.alpha(1)
          g.ring(h.x, h.y, h.r * k, h.r * 0.4 * k, '#f0d0ff')
        } else if (h.t < h.warn + 0.3) {
          const a = 1 - (h.t - h.warn) / 0.3
          g.alpha(a)
          g.rect(h.x - h.r * 0.6, 0, h.r * 1.2, h.y, '#c47bff')
          g.rect(h.x - h.r * 0.3, 0, h.r * 0.6, h.y, '#ffffff')
          g.alpha(1)
        }
        break
      }
      case 'shock':
        for (const d of h.dirs) {
          const fx = h.x + d * h.r
          if (fx < -10 || fx > W + 10) continue
          g.rect(fx - 3, h.y - 10, 6, 10, '#ffd0a0')
          g.rect(fx - 1, h.y - 16, 2, 16, '#ffffff')
          g.ellipse(fx, h.y, 8, 3, '#ff8a3d')
          for (let i = 0; i < 2; i++) g.rect(fx - d * r() * 12, h.y - r() * 8, 2, 2, '#ffcf3f')
        }
        break
      case 'rope': {
        const tip = h.x + h.dir * h.len
        g.line(h.from.x + h.dir * 12, h.from.y - 50, tip, h.y - 30, '#d03040', 2)
        g.rect(tip - 3, h.y - 33, 6, 6, '#ffcf3f')
        break
      }
      case 'flame': {
        const k = 1 - h.t / h.life
        for (let i = 0; i < 3; i++) {
          const fx = h.x + (r() - 0.5) * h.r * 1.6
          const hgt = 4 + r() * 10 * k
          g.rect(fx, h.y - hgt, 2, hgt, r() < 0.5 ? h.color : '#ffcf3f')
        }
        g.alpha(0.3 * k)
        g.ellipse(h.x, h.y, h.r, 3, h.color)
        g.alpha(1)
        break
      }
      case 'twister': {
        for (let i = 0; i < 6; i++) {
          const yy = h.y - i * 9
          const wdt = 6 + i * 4
          const a = w.time * 14 + i
          g.rect(h.x + Math.cos(a) * wdt - 2, yy, 4, 2, i % 2 ? '#7dff9a' : '#d8ffe8')
        }
        break
      }
    }
  }
}
function drawHazardActor(w, h) {
  if (h.kind === 'tiger') {
    const f = 'lords:' + (12 + (Math.floor(h.t * 14) % 2 ? 1 : 3))
    g.alpha(0.5)
    g.spr(f, h.x - h.dir * 18, h.y, { flip: h.dir < 0, sil: '#5ef0ff' })
    g.alpha(1)
    g.spr(f, h.x, h.y, { flip: h.dir < 0, flash: 0.25, flashColor: '#ffffff' })
    for (let i = 0; i < 3; i++) g.rect(h.x - h.dir * r() * 50, h.y - r() * 70, 2, 2, '#5ef0ff')
  } else if (h.kind === 'decoy') {
    const a = 0.5 + 0.3 * Math.sin(w.time * 30)
    g.spr(h.frame, h.x, h.y, { flip: h.dir < 0, sil: '#5ef0ff', alpha: a })
  } else if (h.kind === 'scrap') {
    if (!h.landed) {
      const k = clamp(h.t / h.drop, 0, 1)
      g.ellipse(h.x, h.y, 4 + k * 10, 2 + k * 3, 'rgba(255,74,90,0.5)')
      drawScrap(h.x, h.y - (1 - k) * 220, h)
    } else drawScrap(h.x, h.y, h, Math.floor(w.time * 4) % 2)
  }
}
function drawScrap(x, y, h, glint) {
  x = Math.round(x)
  y = Math.round(y)
  g.rect(x - 11, y - 8, 22, 8, '#4a5058')
  g.rect(x - 8, y - 13, 12, 6, '#7a828c')
  g.rect(x + 2, y - 16, 8, 9, '#5a6068')
  g.rect(x - 6, y - 12, 3, 2, '#c0c8d0')
  if (glint) g.rect(x + 4, y - 15, 2, 2, '#ffffff')
  g.box(x - 12, y - 9, 24, 10, INK)
}

// ---------------- shots ----------------
function drawShot(s) {
  const x = Math.round(s.x),
    y = Math.round(s.y - s.z)
  g.ellipse(s.x, s.y, s.r * 0.8, 2, 'rgba(5,4,14,0.4)')
  switch (s.kind) {
    case 'kunai':
      g.rect(x - 5, y - 1, 10, 2, s.owner === 'p' ? '#e8d0ff' : '#d8d8ff')
      g.rect(x + (s.vx > 0 ? 4 : -6), y - 2, 2, 4, '#ffffff')
      break
    case 'petal':
      g.ellipse(x, y, 4, 3, s.color)
      g.rect(x - 1, y - 1, 2, 2, '#ffffff')
      break
    case 'soulball':
      g.ellipse(x, y, s.r, s.r * 0.8, '#5ef0ff')
      g.ellipse(x, y, s.r * 0.5, s.r * 0.4, '#ffffff')
      break
    default: {
      // ghostfire / orb / wisp
      const rr = s.r + (Math.random() < 0.5 ? 1 : 0)
      g.ellipse(x, y, rr, rr, s.color)
      g.ellipse(x, y - 1, rr * 0.5, rr * 0.5, '#ffffff')
      if (!s.reflect && s.owner !== 'p') g.ring(x, y, rr + 2, rr + 2, '#ffffff')
    }
  }
  if (s.reflected) g.ring(x, y, s.r + 3, s.r + 3, s.color)
}

// ---------------- effects ----------------
function drawFx(w) {
  for (const f of w.fx) {
    const k = f.t / f.life
    const x = f.x,
      y = f.y - (f.z || 0)
    switch (f.type) {
      case 'spark': {
        const n = 6
        const len = (f.size || 8) * (0.6 + k)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + (f.dir || 0)
          g.line(
            x + Math.cos(a) * len * 0.3,
            y + Math.sin(a) * len * 0.3,
            x + Math.cos(a) * len,
            y + Math.sin(a) * len * 0.7,
            f.color
          )
        }
        if (k < 0.4) g.ellipse(x, y, 4, 4, '#ffffff')
        break
      }
      case 'num': {
        const yy = y - k * 18
        if (k > 0.8 && Math.floor(f.t * 30) % 2) break
        g.text(f.text, x, yy, { f: f.crit ? 'l' : 's', c: f.color, align: 'center', ol: INK })
        break
      }
      case 'text': {
        if (k > 0.8 && Math.floor(f.t * 30) % 2) break
        g.text(f.text, x, y + (f.vy || 0) * f.t * 0 - k * 14, {
          f: f.big ? 'l' : 'm',
          c: f.color,
          align: 'center',
          ol: INK,
        })
        break
      }
      case 'ring': {
        const rr = (f.r || 20) * (0.4 + k * 0.9)
        g.alpha(1 - k)
        g.ring(x, f.flat ? f.y : y, rr, rr * 0.4, f.color, 2)
        g.alpha(1)
        break
      }
      case 'burst': {
        const rr = (f.r || 16) * (0.5 + k * 0.6)
        g.alpha(1 - k)
        g.ellipse(x, y, rr, rr * 0.8, f.color)
        g.ellipse(x, y, rr * 0.5 * (1 - k), rr * 0.4 * (1 - k), '#ffffff')
        g.alpha(1)
        break
      }
      case 'dust':
        g.alpha(1 - k)
        g.ellipse(x - 6 - k * 8, f.y - 2, 4, 2, '#b8a8c8')
        g.ellipse(x + 6 + k * 8, f.y - 2, 4, 2, '#b8a8c8')
        g.alpha(1)
        break
      case 'puff':
        g.alpha(1 - k)
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26
          g.ellipse(
            x + Math.cos(a) * 10 * k,
            y + Math.sin(a) * 8 * k,
            5 * (1 - k) + 1,
            4 * (1 - k) + 1,
            f.color
          )
        }
        g.alpha(1)
        break
      case 'smear': {
        const big = f.big
        const rr = big ? 30 : 24
        const c = f.color
        g.alpha(1 - k * 0.6)
        g.arc(x + f.dir * 6, y, rr, -1.6, 1.0, c, big ? 5 : 3, f.dir)
        g.arc(x + f.dir * 6, y, rr - 4, -1.3, 0.8, '#ffffff', 2, f.dir)
        g.alpha(1)
        break
      }
      case 'bolt': {
        g.alpha(1 - k * 0.5)
        if (f.sky) {
          let bx = x,
            by = 0
          while (by < f.y - 10) {
            const nx = bx + (Math.random() - 0.5) * 16,
              ny = by + 16
            g.line(bx, by, nx, ny, f.color, 2)
            bx = nx
            by = ny
          }
          g.line(bx, by, x, f.y - 6, '#ffffff', 2)
          g.ellipse(x, f.y, 10, 3, f.color)
        } else {
          const x2 = f.x2,
            y2 = f.y2 - (f.z2 || 0)
          let px = x,
            py = y
          for (let i = 1; i <= 5; i++) {
            const nx = x + ((x2 - x) * i) / 5 + (i < 5 ? (Math.random() - 0.5) * 10 : 0)
            const ny = y + ((y2 - y) * i) / 5 + (i < 5 ? (Math.random() - 0.5) * 10 : 0)
            g.line(px, py, nx, ny, i % 2 ? '#ffffff' : f.color, 1)
            px = nx
            py = ny
          }
        }
        g.alpha(1)
        break
      }
      case 'after':
        g.alpha(0.45 * (1 - k))
        g.spr(f.frame, x, y, { flip: f.dir < 0, sil: f.color, scale: f.scale })
        g.alpha(1)
        break
      case 'chip':
        g.rect(x, f.y, 2, 2, f.color)
        break
      case 'mote':
        g.alpha(1 - k)
        g.rect(x, y, 2, 2, f.color)
        g.alpha(1)
        break
      case 'warn': {
        if (Math.floor(f.t * 14) % 2) break
        const yy = y - 6
        g.rect(x - 4, yy - 12, 8, 16, INK)
        g.rect(x - 3, yy - 11, 6, 9, f.color)
        g.rect(x - 3, yy, 6, 3, f.color)
        break
      }
    }
  }
}
