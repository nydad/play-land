// A deliberately demanding control for the campaign tests. It steers
// toward the nearest opponent every frame (even during entry), but never
// reads a tell, an obstacle, projectile timing or the hit result.
// It uses exactly the same inputs available to a player and the other bots.
import { blankFrame } from '../../src/core/input.js'
import { ahead } from '../../src/sim/path.js'

export class Repeat {
  beat = 0
  hold = 0
  frame(w) {
    const f = blankFrame()
    if (w.phase === 'go') {
      this.hold = 0
      return Object.assign(f, ahead(w))
    }
    const p = w.player
    const e = w.nearest(p.x, p.y, null, 600)
    if (e) {
      const dx = e.x - p.x,
        dy = e.y - p.y
      f.x = Math.abs(dx) > 32 || dx * p.dir < 0 ? Math.sign(dx) : 0
      f.y = Math.abs(dy) > 7 ? Math.sign(dy) : 0
    } else Object.assign(f, ahead(w))
    // A blind dodge every seventh beat. A full SP cell takes priority.
    if ((w.frames ?? 0) % 9 === 0) {
      this.beat++
      if (p.sp >= 100 && e && Math.abs(e.x - p.x) < 90) f.d = f.pd = true
      else if (this.beat % 7 === 0) f.c = f.pc = true
      else {
        this.hold = 4
        f.pa = true
      }
    }
    f.a = this.hold > 0
    f.ra = this.hold === 0
    this.hold--
    return f
  }
}
