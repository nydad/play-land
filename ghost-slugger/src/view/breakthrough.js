import * as g from '../core/gfx.js'

const JADE = '#72ffce',
  GOLD = '#ffd55e',
  INK = '#130d20'
export function standard(w, e, scale) {
  if (!e.standard || e.hidden || e.dead || e.st === 'enter') return
  const side = e.dir
  const x = e.x - side * 18 * scale,
    y = e.y - e.z - e.def.h * scale * 0.61
  const top = Math.max(g.topOf(w, 24), y - 40)
  g.line(x + side * 3, y + 23, x, top + 19, INK, 3)
  g.line(x + side * 3, y + 23, x, top + 19, '#d58834')
  g.sprRim('tale:' + (4 + ((e.standard - 1) % 4)), x, top + 39, GOLD, {
    flip: side === 1,
    rot: 0.09 * Math.sin(w.time * 6),
  })
}
function cub(w, h) {
  const run = h.running || h.target
  const t = w.time * 12,
    f = Math.floor(t) % 4
  const jump = h.z + (run ? Math.abs(Math.sin(t * 0.83)) * 5 : 0)
  const key = run && (h.target || f < 2) ? 'tale:15' : 'tale:14'
  g.ellipse(h.x, h.y + 1, 14, 4, 'rgba(8,7,30,0.61)')
  if (h.target)
    for (let i = 1; i <= 2; i++)
      g.spr(key, h.x - h.dir * i * 7, h.y - jump, { flip: h.dir < 0, sil: JADE, alpha: 0.44 / i })
  g.sprRim(key, h.x, h.y - jump, JADE, { flip: h.dir < 0 })
}
function post(w, v, a) {
  const { x, y } = a
  const flash = v.t < a.flash
  if (!a.hp) {
    if (flash) g.spr('prop:3', x, y)
    return
  }
  const pup = v.kind === 'cub'
  g.ellipse(x, y + 1, 25, 7, 'rgba(10,9,26,0.52)')
  const j = flash ? Math.sin(v.t * 50) * 2 : 0
  if (pup) g.sprRim('tale:14', x, y - 24 + Math.sin(v.t * 7) * 2, JADE, { flip: true, scale: 0.96 })
  g.sprRim('tale:' + a.art, x + j, y, pup ? JADE : GOLD, { scale: pup ? 0.75 : 1, flash: flash ? 0.37 : 0 })
  const n = pup ? 2 : 3
  for (let i = 0; i < n; i++) {
    const px = x + (i - n / 2) * 8
    g.rect(px, y - 4, 8, 5, INK)
    g.rect(px + 1, y - 3, 6, 3, i >= a.hp ? '#59354a' : pup ? JADE : GOLD)
  }
}
function wheel(w, a) {
  const { x, y, z, t } = a
  if (!a.dir) {
    const h = y - 46
    g.line(a.base, y, a.base, h, INK, 4)
    g.line(a.base, y, a.base, h, '#a36631', 2)
    g.oval(a.base, h, 42, 32, '#7c392c')
    g.line(a.base, h, x, y - z - 9, '#ffab4e', 2)
    g.ellipse(a.base, h, 5, 5, INK)
    g.ellipse(a.base, h, 3, 3, GOLD)
    for (let i = 1; i < 15; i++) {
      const u = t * 3.76 - i * 0.059
      g.rect(a.base + 42 * Math.cos(u), h + 32 * Math.sin(u), i < 6 ? 3 : 1.3, 2, i < 6 ? GOLD : '#ff632b')
    }
    g.oval(x, y, 14, 5, z < 20 ? '#ff5d59' : GOLD)
    g.sprRim('tale:12', x, y - z - 1, z < 20 ? '#ff5424' : GOLD, { rot: Math.cos(t * 3.76) * 0.37 })
  } else {
    const angle = t * a.dir * 15,
      top = y - 18
    for (let j = 1; j < 5; j++) {
      g.ellipse(
        x - a.dir * j * 9,
        top + Math.sin(j + t * 24) * 6,
        14 - j * 2,
        7 - j,
        j < 3 ? '#ff8e30' : '#b82d22'
      )
    }
    g.spr('tale:13', x - 18 * Math.sin(angle), top + 18 * Math.cos(angle), { rot: angle })
  }
}
export function drawPlay(w, list) {
  const v = w.play
  for (const a of v.posts || []) if (w.onScreen(a.x, -38)) list.push([a.y - 5, () => post(w, v, a)])
  if (v.cub) list.push([v.cub.y, () => cub(w, v.cub)])
  if (v.wheel) list.push([v.wheel.y, () => wheel(w, v.wheel)])
}
