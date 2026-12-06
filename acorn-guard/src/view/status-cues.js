import { TOWERS } from '../data/towers.js';
import { FLIGHT, GROUNDED } from '../data/constants.js';
// What the view reads off a body to draw a status that lasts (3.2.0, pure so it can be tested without a renderer).

// How much of an armoured body's armour is off right now, 0..1: the venom's shred (`e.shred`, the armour points the stacks take off, set by
// sim/combat.js poison) or the flip (`e.bare`: it counts as none at all). A body with no armour has nothing to lose: 0.
export function armourCut(e) {
  if (!(e.armor > 0)) return 0;
  if (e.bare > 0) return 1;
  return e.shred > 0 ? Math.min(1, e.shred / e.armor) : 0;
}
// The chevrons ("방어↓": a V pointing down) a body wears over its head: none below a tenth of the armour, one up to half, two up to all, three when
// all of it is off (a full shred, a flip).
export const shredLevel = cut => cut >= 1 ? 3 : cut >= 0.5 ? 2 : cut > 0.1 ? 1 : 0;

// ---- 3.4.0 the two new towers (owner: "초소 2종류 발굴해봐") ----

// A scarecrow's numbers the view draws, as written in the data (RANGE_SCALE reaches `range` only, so `guard` and `ring` are the sim's own):
// guard (m), cover (towers) and the chime's ring (m, 0 without one). null for any other tower or a level the family does not have.
export function wardOf(type, level, branch = null) {
  const f = TOWERS[type];
  if (!f || type !== 'scarecrow') return null;
  const b = level >= 4 ? f.branches?.[branch]?.levels?.[level - 4] : f.levels?.[level - 1];
  return b ? { guard: b.guard ?? 0, cover: b.cover ?? 0, ring: b.ring ?? 0 } : null;
}
// The towers a standing scarecrow shelters right now, by the sim's rule (sim/ward.js keeps): up to `cover` towers that are not scarecrows
// within `guard` m of a scarecrow that stands (straw 0), nearest first, ties by id. towers: the sim's list (read only); out: a Set of ids
// to fill (cleared first); near: a scratch array. Nothing is allocated past the first call.
export function sheltered(towers, out, near = []) {
  out.clear();
  for (const s of towers) {
    if (s.type !== 'scarecrow' || s.straw > 0) continue;
    const w = wardOf(s.type, s.level, s.branch);
    if (!w || !w.cover) continue;
    near.length = 0;
    for (const t of towers) if (t.type !== 'scarecrow' && (t.x - s.x) ** 2 + (t.z - s.z) ** 2 <= w.guard * w.guard) near.push(t);
    near.sort((a, b) => ((a.x - s.x) ** 2 + (a.z - s.z) ** 2) - ((b.x - s.x) ** 2 + (b.z - s.z) ** 2) || a.id - b.id);
    for (let i = 0; i < Math.min(w.cover, near.length); i++) out.add(near[i].id);
  }
  near.length = 0;
  return out;
}
// 홀씨 그물: how high a seed-glued bird is drawn between the road and the sky, 0 (down at GROUNDED.y) .. 1 (back at flight height), read off
// the sim's eased e.y; -1 for a body this does not concern (never grounded, or back up). e.grounded is true while it is down and false
// once it took off again (it stays undefined on every body that was never glued).
export function groundedLift(e) {
  if (e.grounded !== true && !(e.grounded === false && e.y < FLIGHT.height - 0.01)) return -1;
  return Math.max(0, Math.min(1, (e.y - GROUNDED.y) / (FLIGHT.height - GROUNDED.y)));
}
