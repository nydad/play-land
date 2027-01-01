// 6.0.0 길막, 꿀범벅, 문 앞 3초, seen (data/v6/hands.js HANDS; owner: HANDS; docs/V6.md section 12). Skeleton: every call site stands, nothing is drawn.
// It reads source.hold, source.potAim() and the bodies' `gnaw`. The leader's braced stance is village.brace (0 to 1), which this layer sets and art/hero.js
// takes as the pose's `p.brace`.
export class HandsFx {
  constructor({ fx, terrain, numbers, feel, camera, enemies, village, calm }) {
    Object.assign(this, { fx, terrain, numbers, feel, camera, enemies, village, calm });
    this.reset();
  }
  reset() { this.village.brace = 0; }
  // `holdStart`, `holdEnd`, `doorStart`, `doorSaved`, and `honey` of a new run (after the pot's own splash).
  event(e, s, clock) {}
  update(s, dt, routes, clock, source) {}
}
