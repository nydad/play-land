// Stage curves are for the base attack. A visible wind-up should be
// more dangerous than a stray shot, and a boss finisher more than either.
// The limit is applied before guard/assists, so defence always pays off.
import { GRUNT_CAP } from '../data/enemies.js'
import { heatMul } from './heat.js'

export const STREET_DAMAGE = [0.9, 1.2, 1.42, 1.72, 1.8, 1.92]
export function impactDamage(w, raw, src, o) {
  const cap = w.b.maxHp
  const guard = w.b.dmgTaken * (w.run.hurtMul || 1) * (1 - (w.run.cheer || 0) / 100)
  let n = raw
  // STAGE 1 is where the controls are learned: a street foe's blow staggers and never floors the
  // batter. A lieutenant's and the boss's still do.
  if (w.belt && w.stage === 0 && o.down && src?.def && !src.def.boss && !src.bounty) o.down = false
  if (w.belt) {
    const boss = src?.def?.boss
    const heavy = o.down || (!o.shot && raw / (src?.dmgMul || 1) >= 11)
    if (boss) {
      n *= heavy ? 1.32 : o.shot ? 1.06 : 1.14
      n = Math.min(n, cap * (heavy ? 0.44 : 0.32))
    } else {
      n *= o.shot ? 0.89 : heavy ? 1.1 : 1
      n = Math.min(n, cap * (src?.bounty ? 0.34 : heavy ? 0.3 : 0.23))
    }
    // a clean night hits harder, the limit with it (sim/heat.js)
    n *= heatMul(w.run)
  } else if (src?.def && !src.def.boss) n = Math.min(n, cap * GRUNT_CAP)
  return Math.max(1, Math.round(n * guard))
}
