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
