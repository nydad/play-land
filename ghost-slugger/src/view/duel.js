// Arena targets sit on the same plane as the slugger. The pale row
// shows where the boss must line up. Jade means the attack has locked.
import * as g from '../core/gfx.js'
import { nearTarget, lastShadow } from '../sim/duel.js'

const JADE = '#72ffe0',
  GOLD = '#ffc34a',
  PAPER = '#fff6c9'
export function arenaTarget(w, e, list) {
  const m = e.mv,
    a = m?.target
  if (!a || a.broken || m.punish || e.dead) return
  const { x, y, r } = a,
    mountain = a.kind === 'cairn'
  const ready = !mountain || lastShadow(e)
  const lined = mountain
    ? ready && (m.mark ? m.mark.cairn : nearTarget(a, w.player.x, w.player.y))
    : nearTarget(a, x, m.step > 0 ? e.y : w.player.y)
  const color = lined ? JADE : ready ? GOLD : '#a28674'
  const pulse = Math.sin(7 * w.time)
  if (!mountain && m.step < 2) {
    const d = x < w.midX ? 1 : -1
    for (let j = 0; j < 12; j++) {
      const dx = d * (39 + j * 26 - ((w.time * 50) % 26))
      g.line(x + dx + 5 * d, y - 2, x + dx, y, color, 1.4)
      g.line(x + dx + 5 * d, y + 2, x + dx, y, color, 1.4)
    }
  }
  g.ellipse(x, y, r, r / 2, 'rgba(15,6,26,0.46)')
  g.oval(x, y, r + 2 + pulse, r / 1.45 + 1, color)
  if (lined) g.oval(x, y, r + 6, r / 1.45 + 4, PAPER)
  list.push([
    w.floor[0] - 20,
    () => {
      if (mountain) {
        g.spr('folk:0', x + 6, y - 11)
        g.sprRim('folk:9', x, y, color, { scale: 1.42 })
      } else {
        g.sprRim('tale:8', x, y, color, { scale: 0.55 })
        g.sprRim('folk:12', x, y, color, { scale: 0.66 })
      }
      if (!ready || (mountain && m.mark && !lined)) return
      const top = y - (mountain ? 66 : 54) + pulse * 2
      g.star(x, top, 7, 2, 4, 0, '#211126')
      g.star(x, top, 5, 1.5, 4, 0, color)
    },
  ])
}
