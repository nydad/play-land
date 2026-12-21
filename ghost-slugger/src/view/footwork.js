import { incomingGong } from '../sim/folk.js'

// A missed swing has no hit flash. After three misses on a nearby, lone
// target, teach the depth axis in the existing street-name slot. Keep the
// short history on the scene, outside the run, its checkpoint and its RNG.
export function trackMisses(w, last) {
  const p = w.player
  if (w.phase !== 'fight' || w.arena || w.comboT > 0 || p.dying || p.hp <= 0) return
  const a = p.atk
  const missed =
    p.st === 'atk' &&
    a?.kind === 'bat' &&
    !p.z &&
    p.t * 60 * w.b.atkSpeed >= a.start + a.active &&
    !p.hitSet.size
  if (!missed && (!last || w.frames - last.frame > 78)) return
  let foe
  for (const e of w.enemies) {
    if (e.dead || e.gone || e.ally) continue
    if (foe) return
    foe = e
  }
  if (!foe || !w.targetable(foe) || Math.abs(p.x - foe.x) > 68 || !w.onScreen(foe.x)) return
  const gap = foe.y - p.y
  if (Math.abs(gap) <= Math.max(16, a?.depth || 0)) return
  const side = Math.sign(gap)
  if (last && (last.foe !== foe || last.side !== side || w.frames - last.frame > 78)) last = null
  if (!missed || last?.frame === p.swingFrame) return last
  return { foe, side, frame: p.swingFrame, count: (last?.count || 0) + 1 }
}

export function footworkCue(w, last, hit) {
  if (!(w.belt?.edition >= 7) || w.phase !== 'fight' || w.arena || w.trial?.act?.warn) return
  const p = w.player
  if (p.dying || p.hp <= 0 || p.z || w.belt.orb) return
  // The expanding ring is a moving target. Stop calling for a return
  // once it passes the player's feet or the player learns to bat it back.
  if (!w.run.tally.gongReturns && incomingGong(w)) return { text: '파동  ·  점프나 쳐내기 ' + hit }
  if (!last || last.count < 3 || w.shots.some((s) => s.owner === 'e' && !s.gone)) return
  if (!['move', 'rec'].includes(last.foe.st) || !['atk', 'walk', 'idle'].includes(p.st)) return
  if (w.hazards.some((h) => !h.gone && !h.hit && !h.friendly)) return
  return { text: last.side > 0 ? '공격 쉬고  ↓ 한 걸음' : '공격 쉬고  ↑ 한 걸음', step: last }
}
