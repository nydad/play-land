// Arena targets sit on the same plane as the slugger. The pale row
// shows where the boss must line up. Jade means the attack has locked.
import * as g from '../core/gfx.js'
import { nearTarget, lastShadow, gateSignal } from '../sim/duel.js'
import { GATE, gateX, cueing } from './bossbreak.js'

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
  const gate = mountain ? null : gateSignal(w, e)
  const lined = mountain
    ? ready && (m.mark ? m.mark.cairn : nearTarget(a, w.player.x, w.player.y))
    : gate?.lined
  const color = lined ? JADE : ready ? GOLD : '#a28674'
  const pulse = Math.sin(7 * w.time)
  if (gate && !gate.locked) {
    const d = x < w.midX ? 1 : -1
    for (let j = 0; j < 12; j++) {
      const dx = d * (39 + j * 26 - ((w.time * 50) % 26))
      g.line(x + dx + 5 * d, y - 2, x + dx, y, color, 1.4)
      g.line(x + dx + 5 * d, y + 2, x + dx, y, color, 1.4)
    }
  }
  if (gate && w.belt.edition >= 7) {
    // A foot cue survives a busy HUD. Chevrons ask for direction,
    // a pair of horizontal bars means hold the current row.
    const p = w.player
    const step = gate.dir
    const bx = p.x + (p.x < w.midX ? 35 : -35)
    const by = p.y - 3 + step * Math.round(pulse * 2)
    if (step) {
      for (let i = 0; i < 2; i++) {
        const py = by + step * (5 - i * 6)
        for (const side of [-1, 1]) {
          g.line(bx - 1, py - 1, bx + side * 5 - 1, py - 1 - step * 4, '#130f26', 4)
          g.line(bx, py, bx + side * 5, py - step * 4, gate.locked ? PAPER : GOLD, 1.7)
        }
      }
    } else if (!gate.locked) {
      g.rect(bx - 5, by - 6, 12, 13, '#151021')
      g.rect(bx - 4, by - 4, 10, 3, JADE)
      g.rect(bx - 4, by + 1, 10, 3, JADE)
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
        g.sprRim(GATE.key, gateX(w, a), y, color, { scale: GATE.scale })
      }
      if (!ready || (mountain && m.mark && !lined) || cueing(e)) return
      const top = y - (mountain ? 66 : 113) + pulse * 2
      const over = mountain ? x : gateX(w, a)
      g.star(over, top, 7, 2, 4, 0, '#211126')
      g.star(over, top, 5, 1.5, 4, 0, color)
    },
  ])
}
