// Record only legal buttons. The same frames can be replayed in the
// shipped file, so the laboratory and the cabinet can be compared.
import { blankFrame } from '../../src/core/input.js'
import { inMark } from '../../src/sim/marks.js'
import { gateSignal } from '../../src/sim/duel.js'

const steer = (n, dead = 2) => (Math.abs(n) > dead ? Math.sign(n) : 0)
export function answer(d) {
  const f = blankFrame()
  if (d.age < 55 || d.retry) return f
  const w = d.w,
    m = d.play,
    e = w.boss,
    p = w.player
  switch (d.move) {
    case 'ram': {
      const target = gateSignal(w, e)
      if (target && (!target.locked || m.t > 0.11)) f.y = target.dir
      break
    }
    case 'battery': {
      const a = w.shots.find((s) => !s.gone && s.backfire && s.owner === 'e')
      if (a && !p.atk && (p.x - a.x) * a.vx > 0 && Math.abs(p.x - a.x) < 34 + Math.abs(a.vx) * 0.1) {
        f.x = Math.sign(a.x - p.x)
        f.a = f.pa = true
      }
      break
    }
    case 'warrant': {
      if (m.latest && inMark(m.latest, e) && Math.abs(m.latest.y - e.y) < 13) {
        f.y = e.y - w.floor[0] < 42 ? 1 : -1
        f.x = -1
      } else {
        f.x = d.age === 57 ? 0 : Math.sign(e.x - p.x)
        f.y = steer(e.y - p.y)
      }
      break
    }
    case 'moon': {
      if (m.safe) f.y = steer(m.safe - p.y, 1.5)
      const flower = w.shots.find((s) => !s.gone && s.petal && s.owner === 'e')
      if (flower && Math.abs(flower.x - p.x) < 64 && !p.atk) {
        f.x = Math.sign(flower.x - p.x)
        f.a = f.pa = true
      }
      break
    }
    case 'magnet':
      if (m.core?.landed && !m.core.batted && !p.atk) f.a = f.pa = true
      break
    case 'hunt':
      if (m.mark) {
        if (m.mark.t >= m.mark.warn - 0.085 && !m.mark.fired && p.st !== 'dodge') {
          f.x = 1
          f.c = f.pc = true
        }
      } else if (m.target && m.line) {
        f.x = steer(m.target.x - p.x, 5)
        const y = m.step < 2 || (m.step === 2 && m.t < 0.5) ? w.floor[1] - 21 : m.target.y
        f.y = steer(y - p.y, 3)
      }
  }
  return f
}
