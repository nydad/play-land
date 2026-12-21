import * as g from '../core/gfx.js'
import { clamp } from '../core/util.js'

const ink = '#1a1026',
  light = '#fffada'
export function festivalTrail(w, e) {
  if (e.dead || (e.st !== 'tell' && e.st !== 'act')) return
  const h = e.aim,
    x = e.x,
    y = e.y - e.z,
    d = e.dir
  if (!h) return
  const wind = e.st === 'tell'
  if (e.kind === 'kite' && wind && h.reel && !h.reel.cut) {
    const k = h.reel
    g.line(x, y - 8, k.x, k.y - 11, ink, 2.6)
    g.line(x, y - 8, k.x, k.y - 11, light, 1.2)
    const pulse = (e.t * 2.9) % 1
    g.star(x + (k.x - x) * pulse, y - 8 + (k.y - 11 - (y - 8)) * pulse, 4, 1.6, 4, 0, light)
    g.oval(k.x, k.y, 16, 6, '#70ffe6')
    const near = Math.abs(w.player.y - k.y) < 15 && Math.abs(w.player.x - k.x) < 50
    const color = near ? '#78fff0' : '#ffbf42'
    g.rect(k.x - 10, k.y - 18, 21, 18, ink)
    g.rect(k.x - 8, k.y - 16, 17, 14, '#9b3e22')
    for (let i = 0; i < 4; i++) g.rect(k.x - 6, k.y - 15 + i * 3, 13, 2, i % 2 ? light : color)
    for (const dir of [-1, 1]) {
      const xx = k.x + dir * 8
      g.rect(xx - 1, k.y - 17, 3, 16, '#eb8332')
      g.rect(xx - 1, k.y - 17, 1, 16, '#ffdd6c')
    }
    g.star(k.x, k.y - 24 + Math.sin(w.time * 11) * 2, 5, 2, 4, 0, color)
  } else if (e.kind === 'top' && !wind) {
    for (let j = 0; j < 4; j++) {
      const a = e.t * 30 + j * 1.57
      g.oval(
        x - 4 * d - j * 6,
        y - 10 - j * 6,
        17 + 5 * Math.sin(a),
        4,
        ['#62fff9', '#ffcb48', '#eb245a', '#ffefc5'][j]
      )
    }
  } else if (e.kind === 'cleave' && !wind) {
    const u = clamp(e.t / 0.18, 0, 1)
    for (let j = 0; j < 12; j++) {
      const a = -1.44 + (1.72 * (j + 1)) / 12
      const r = 70 - j * u
      g.line(
        x + Math.cos(a - 0.16) * d * r,
        y - 17 + Math.sin(a - 0.16) * r,
        x + Math.cos(a) * d * r,
        y - 17 + Math.sin(a) * r,
        j > 7 ? light : '#f8744e',
        1.7 + j * 0.23
      )
    }
  } else if (e.kind === 'pestle' && wind) {
    const t = clamp(e.t / e.tell, 0, 1)
    for (const dir of [-1, 1])
      for (let j = 0; j < 3; j++) {
        const xx = h.x + dir * (h.r + 9 + j * 9 + t * 4)
        g.line(xx - 3 * dir, y - 4, xx, y, '#ffbc51', 1.4)
        g.line(xx - 3 * dir, y + 4, xx, y, '#ffbc51', 1.4)
      }
  }
}
