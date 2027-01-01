// 6.0.0 손과 눈, the field's side (data/v6/feel.js FEEL6; owner: FEEL; docs/V6.md section 12). Skeleton: every call site stands, nothing is changed.
// The sweep seen where the player looks (camera.lean), a leader's tired breath, the beat before a stage's clear, each card's first use.
export class BeatsFx {
  constructor({ fx, terrain, numbers, feel, camera, enemies, village, calm }) {
    Object.assign(this, { fx, terrain, numbers, feel, camera, enemies, village, calm });
    this.reset();
  }
  // camera.lean: null or { x, z }, metres the frame leans by on top of its own lead (camera.js).
  reset() { this.camera.lean = null; }
  // EVERY event of a new run, before the layer that draws it. It only looks: the event's own look goes on.
  event(e, s, clock) {}
  // How big this use of a card is drawn: 1 as 4.0.0's cards are, more for the one to be seen (card-fx.js scales the ring and the burst).
  // Asked once a `cardEffect`.
  cardSize(e, s, clock) { return 1; }
  update(s, dt, routes, clock, source) {}
}
