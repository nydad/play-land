// Which ghosts stand where the batter cannot go, or hang in the air as if held when nobody holds
// them. One moving step out is fair, since the next one puts it back: a body let go at the very edge
// of the view, a ghost out of an arcade cabinet that has scrolled there. So are two units past a
// wall, where a gust or a whirlwind pushes feet already set down.
import { held, onFloor } from '../../src/sim/stray.js'

export class Footing {
  out = new WeakMap()
  time = -1
  check(w) {
    // a frozen frame moves nobody
    if (w.time === this.time) return []
    this.time = w.time
    return w.enemies.filter((e) => {
      if (e.dead || e.gone || e.st === 'enter') return false
      const mine = held(w, e)
      const ok = onFloor(w, e, mine ? 24 : 2) && (e.st !== 'grabbed' || mine)
      this.out.set(e, ok ? 0 : (this.out.get(e) || 0) + 1)
      return this.out.get(e) > 1
    })
  }
}
