import * as g from '../core/gfx.js'
import { bound } from '../sim/folk.js'

export function thread(w, e) {
  const q = e.friend
  if (!bound(e)) return
  const x1 = e.x,
    y1 = e.y - 31,
    x2 = q.x,
    y2 = q.y - (q.z || 0) - q.def.h * 0.52
  let x = x1,
    y = y1
  const glow = Math.floor(w.time * 18) % 12
  for (let j = 1; j <= 12; j++) {
    const u = j / 12
    const dx = x1 + (x2 - x1) * u,
      dy = y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * 6
    g.line(x, y + 1, dx, dy + 1, '#620f26')
    g.line(x, y, dx, dy, j === glow ? '#ffed9c' : '#fe6960')
    if (j === glow) g.rect(x - 1, y - 1, 3, 3, '#ffdf79')
    x = dx
    y = dy
  }
  g.oval(x2, y2, 5, 4, '#ff604c')
  g.oval(x1, y1, 5, 4, '#ffcf51')
}

export function drawGuardian(h) {
  const x = h.x,
    y = h.y
  const tiger = h.animal === 'tiger'
  const i = Math.floor(h.t * 11) % 4
  const key = tiger ? 'folk:14' : 'nongak:' + [13, 14, 15, 12][i]
  const offset = Math.abs(Math.sin(h.t * 16)) * 8
  g.ellipse(x, y, 22, 4, '#1c1023')
  for (let j = 2; j > 0; j--)
    g.spr(key, x - h.dir * j * 7, y - offset, { flip: h.dir < 0, sil: '#6dffda', alpha: 0.33 - j * 0.09 })
  g.sprRim(key, x, y - offset, '#82ffcc', { flip: h.dir < 0, flash: h.t < 0.2 ? 0.6 : 0 })
}

export function drawBrass(h) {
  const r = h.r
  g.oval(h.x, h.y, r + 2, (r + 2) * 0.42, '#6e1434')
  g.oval(h.x, h.y, r, r * 0.42, '#ff6936')
  g.oval(h.x, h.y, r - 2, (r - 2) * 0.42, '#ffdf6e')
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + h.t
    g.rect(h.x + Math.sin(a) * r - 1, h.y + Math.cos(a) * r * 0.42 - 1, 2, 2, '#fffbd1')
  }
}

export function drawPot(w, e) {
  const x = e.x,
    y = e.y - 17
  const turn = e.t * e.dir * 15
  // The body has folded up. The rim, lid and little talisman make
  // each revolution legible, even as the pot banks off a rail.
  g.ellipse(x, y, 20, 18, '#391528')
  g.oval(x, y, 21, 19, '#ff7f44')
  g.spr('folk:1', x - 17 * Math.sin(turn), y + 17 * Math.cos(turn), { rot: turn })
  for (let i = 0; i < 3; i++) {
    const tx = x - (27 + i * 6) * e.dir
    g.rect(tx, y + 14 - i * 8, 4, 1, '#ffa04a')
  }
}

export function jewel(s, x, y) {
  const dir = Math.sign(s.vx)
  for (let k = 1; k <= 3; k++) {
    g.alpha(0.48 - 0.1 * k)
    g.ellipse(x - k * dir * 5, y - k * s.vy * 0.02, 6 - k, 6 - k, s.color)
  }
  g.alpha(1)
  g.ellipse(x, y, 7, 7, '#113549')
  g.ellipse(x, y, 6, 6, s.color)
  g.ellipse(x, y + 1, 4, 4, s.owner === 'p' ? '#fff9cb' : '#2bad82')
  g.rect(x - 3, y - 4, 3, 2, '#ffffff')
  g.rect(x + 2, y + 3, 2, 1, '#ffffff')
}
