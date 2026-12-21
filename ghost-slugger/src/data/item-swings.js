// Attack timing data must be ready before the player move table is
// constructed, even when a consumer imports the combat modules directly.
// toss-and-bat: wind-up while the ball is in the air, contact, follow-through
export const FUNGO = {
  pose: [4, 6, 7],
  start: 11,
  active: 2,
  rec: 12,
  dmg: 0,
  reach: 0,
  back: 0,
  depth: 0,
  lunge: 0,
  kind: 'item',
  fungo: true,
  smear: { a0: -0.5, a1: 0.6, r: 34, th: 5, z: 36 },
}
// no bat: crouch, and the firecracker or the bottle leaves her hand on the rise
export const TOSS = {
  pose: [8, 'T3', 'T3'],
  start: 9,
  active: 2,
  rec: 12,
  dmg: 0,
  reach: 0,
  back: 0,
  depth: 0,
  lunge: 0,
  kind: 'item',
  toss: true,
  smear: { trail: -1 },
}
// lift overhead, heave
export const HEAVE = {
  pose: ['T2', 'T3', 'T3'],
  start: 16,
  active: 2,
  rec: 16,
  dmg: 0,
  reach: 0,
  back: 0,
  depth: 0,
  lunge: 0,
  kind: 'item',
  heave: true,
}
