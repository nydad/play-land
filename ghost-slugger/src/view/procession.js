import * as g from '../core/gfx.js'
import { clamp, VW } from '../core/util.js'
import { beatWindow, BEAT } from '../sim/procession.js'

const GOLD = '#ffd34f',
  JADE = '#77ffe4',
  RED = '#ff5645',
  INK = '#120d25',
  BONE = '#fffddf'
function tick(x, y, c) {
  for (let j = -4; j <= 4; j++) {
    g.rect(x + j, y - Math.abs(j), 1, 3.4, INK)
    g.rect(x + j, y - Math.abs(j) + 0.8, 1, 1.7, c)
  }
}
function diamond(x, y, rx, ry, c) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.line(x + a * rx, y, x, y + b * ry, c)
}
function base(v, a) {
  const x = a.x,
    y = a.y
  const r = 26 + Math.cos(a.t * 6) * 4
  diamond(x, y, r, 0.5 * r, JADE)
  // A white canvas bag with the number inked on top. Home is a pentagon.
  if (v.tally < 3) {
    for (let i = -10; i <= 10; i++) {
      const w = 18 - Math.abs(i) * 1.6
      g.rect(x - w, y + i + 2, w * 2, 1.2, INK)
      g.rect(x - w, y + i, w * 2, 1.2, i > 7 ? '#ffab41' : BONE)
    }
  } else {
    g.rect(x - 14, y - 8, 28, 11, BONE)
    for (let i = 0; i < 8; i++) g.rect(x - 14 + 2 * i, y + i + 3, 28 - i * 4, 1, BONE)
  }
  g.text(['1', '2', '3', 'HOME'][v.tally], x, y - 4, { align: 'center', f: 'm', c: INK })
}
function cairn(a) {
  const x = a.x,
    y = a.y
  g.ellipse(x, y, 40, 22, 'rgba(23,175,124,0.21)')
  g.oval(x, y, 40, 22, JADE)
  for (let i = 0; i < 32; i++) {
    const theta = (i * Math.PI) / 16
    g.rect(
      x - 1 + Math.sin(theta) * 40,
      y - 1 - Math.cos(theta) * 22,
      2.4,
      2.4,
      i / 32 < a.held / 1.7 ? GOLD : INK
    )
  }
  g.sprRim('folk:9', x, y - 8, JADE)
  g.spr('folk:15', x + 4, y - 40 + Math.cos(a.t * 4) * 3, { scale: 0.75 })
}

// A low breaking crest across the planks. Both the foam and the line
// that tells it leave the same gap, 37 world units on either side.
function water(w, a) {
  const early = a.t < a.warn
  const y = a.y,
    left = w.cam.x,
    right = left + VW
  for (const [x0, x1] of [
    [left, a.gap - 37],
    [a.gap + 37, right],
  ]) {
    if (early) {
      const n = 80 * (a.t / a.warn)
      g.rect(x0, y, x1 - x0, 7, '#09334b')
      g.rect(x0, y, x1 - x0, 1, RED)
      g.rect(x0, y + 6, x1 - x0, 1, '#7ceafb')
      for (let x = x0 + 9; x < x1 - 5; x += 22) tick(x, y + 6 + (n % 18), RED)
      continue
    }
    for (let x = x0; x < x1; x += 4) {
      const h = 7 + 3 * Math.sin(a.t * 7 + x * 0.25) + 1.65 * Math.sin(x * 0.87)
      g.rect(x, y - h, 4, h + 5, 'rgba(12,94,155,0.82)')
      g.rect(x, y - h, 4, 3, '#70f7fd')
      g.rect(x, y - h, 4, 1.3, BONE)
      g.rect(x, y + 4, 4, 2, '#172572')
      if (Math.sin(x * 0.41) > 0.4) g.rect(x, y - h - 3, 1.4, 1.4, BONE)
    }
  }
  if (early) {
    g.line(a.gap - 30, y + 3, a.gap + 30, y + 3, JADE, 2)
    g.text('SAFE', a.gap, y - 6, { c: JADE, ol: INK, align: 'center' })
  }
}
function girder(w, a) {
  const left = a.x - 23,
    y = w.floor[0] - 5,
    span = w.floor[1] - y + 6,
    up = a.z
  if (!a.landed) {
    g.rect(left, y, 46, span, 'rgba(228,23,50,0.26)')
    const inset = 23 * (1 - a.t / a.warn)
    for (const d of [-1, 1]) {
      g.rect(a.x + d * 23, y, 1, span, RED)
      g.rect(a.x + d * inset, y, 1.5, span, '#ffcb73')
      for (let i = 0; i < span / 10; i++)
        g.line(a.x + d * 23, y + i * 10 + 2, a.x + d * 18, y + i * 10 + 5, RED)
    }
    g.text('!', a.x, y - 8, { c: BONE, ol: '#e72234', f: 'l', align: 'center' })
  }
  const ty = y - up + 1
  const hot = a.t / a.warn > 0.84
  if (a.landed) g.alpha(clamp((a.duration - a.t) * 2, 0, 0.68))
  // Striped end caps, four bolt heads and a welded bevel.
  g.rect(left + 11, ty, 24, span - 2, INK)
  g.rect(left + 13, ty, 20, span - 4, hot ? '#823951' : '#435468')
  for (const n of [left + 12, left + 29]) {
    g.rect(n, ty, 4, span - 5, '#9ca6aa')
    g.rect(n, ty, 1, span - 5, '#e9eeea')
  }
  for (const n of [ty, ty + span - 16]) {
    g.rect(left + 8, n, 30, 12, INK)
    g.rect(left + 9, n + 9, 28, 2, '#71859a')
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 7; j++) g.rect(left + 10 + i * 9 + Math.floor(j / 2), n + 1 + j, 5, 1, GOLD)
    for (const x of [left + 10, left + 34]) g.rect(x, n + 7, 2, 2, BONE)
  }
  g.alpha(1)
}

function drawProp(w, v, a) {
  const k = v.kind,
    x = a.x,
    y = a.y - a.z
  const light = Math.sin(a.t * 6)
  if (k === 'jar') {
    const turn = Math.max(0, a.t - a.warn) * 6
    const r = 14
    g.sprRim('folk:1', x - r * Math.sin(turn), y - r + r * Math.cos(turn), a.vx ? JADE : GOLD, {
      scale: 1.13,
      rot: turn,
    })
    if (a.t < a.warn) tick(x, y + 7 + 2 * light, RED)
  } else if (k === 'lift') {
    if (a.landed) g.spr('prop:3', x, y)
    else {
      const ready = a.z <= 52
      g.sprRim('prop:0', x, y, ready || a.vx ? JADE : RED, { scale: 1.15 })
      if (ready && !a.vx) tick(x, y - 36 + light * 2, JADE)
    }
  } else if (k === 'light' || k === 'moon') {
    const lotus = k === 'moon'
    const c = lotus ? '#f18eff' : GOLD
    for (let j = 3; j > 0; j--)
      g.ellipse(x, y - 13, j * 9, j * 9, lotus ? 'rgba(255,84,192,0.09)' : 'rgba(255,176,11,0.11)')
    g.sprRim(lotus ? 'folk:6' : 'folk:8', x, y, c, { scale: 1.1 })
    if (lotus) {
      for (let j = -4; j <= 4; j++) g.rect(x + j, y + 4 + Math.abs(j) + light * 2, 1, 2, BONE)
      for (let j = 0; j < 3; j++) g.rect(x - 1, y + 12 + j * 5, 2, 2, c)
    } else tick(x, y - 37 + 2 * light, GOLD)
  } else if (k === 'beat') {
    const on = beatWindow(a)
    const r = 16 + 15 * (1 - (a.t % BEAT) / BEAT)
    const c = on ? JADE : GOLD
    g.ellipse(x, y - 17, r, r, on ? 'rgba(68,247,204,0.21)' : 'rgba(57,12,0,0.24)')
    g.oval(x, y - 17, r, r, c)
    g.sprRim('folk:2', x, y, c, { scale: 1.18, flash: a.t - a.miss < 0.15 ? 0.62 : 0 })
    if (on) g.text('HIT', x, y - 46, { c: JADE, f: 'm', ol: INK, align: 'center' })
  } else if (k === 'signal') {
    g.sprRim(a.pulled ? 'tale:3' : 'tale:2', x, y, a.pulled ? JADE : GOLD)
    if (!a.pulled) tick(x, y - 35 + light * 2, GOLD)
  } else if (k === 'train') {
    g.spr('folk:4', x, y - 17 + light * 2, { scale: 0.78 })
    g.sprRim('folk:5', x, y, GOLD, { scale: 1.16 })
    tick(x, y - 47 + light * 2, GOLD)
  } else if (k === 'peak') {
    g.spr('folk:0', x + 2, y + 6, { scale: 1.22 })
    g.sprRim('folk:10', x - 3, y + 3, GOLD, { scale: 1.42, rot: light * 0.12 })
    tick(x, y - 31 + light * 2, GOLD)
  }
}

export function drawActivity(w, list, spot) {
  const v = w.trial,
    a = v.act,
    k = v.kind
  for (const h of v.helpers)
    list.push([
      h.y + 66,
      () => {
        for (let i = 1; i <= 3; i++) g.rect(h.x - 7 * i * h.dir, h.y - h.z - 6 + i, 4 - i, 2, JADE)
        g.sprRim('folk:' + h.sprite, h.x, h.y - h.z, JADE, {
          scale: 0.92,
          flip: h.dir < 0,
          rot: Math.sin(h.t * 14) * 0.16,
        })
      },
    ])
  if (!a || w.phase !== 'fight') return
  if (k === 'wave') return water(w, a)
  if (k === 'pin') return base(v, a)
  if (k === 'cairn') return cairn(a)
  if (k === 'steel') return girder(w, a)
  if (k === 'lift' && !a.vx && !a.landed) spot(w, a.x, a.y, 24, 15, clamp(a.t / a.warn, 0, 1))
  else if (k === 'jar' && a.t < a.warn) {
    g.rect(a.x - 14, a.y, 28, w.floor[1] - a.y, 'rgba(249,61,34,0.17)')
    for (const d of [-1, 1]) for (let y = a.y; y < w.floor[1]; y += 10) g.rect(a.x + d * 14, y, 1, 6, RED)
  } else {
    const c = a.vx || k === 'light' || k === 'moon' ? JADE : GOLD
    g.ellipse(a.x, a.y, 18, 6, 'rgba(11,7,15,0.65)')
    g.oval(a.x, a.y, 18, 6, c)
  }
  list.push([a.y + (a.vx || a.z > 30 || k === 'lift' ? 68 : -4), () => drawProp(w, v, a)])
}
