// 6.0.0 흙먼지 떼, seen (data/v6/dust.js DUST; owner: THREAT; docs/V6.md section 12). Skeleton: every call site stands, nothing is drawn.
// The bodies themselves are view/enemies.js's (a dusty body is no mound and not sunk); this layer draws the clouds over them, and only through the layers that
// exist (fx.particle, fx.mark). No draw call of its own, no light, no new colour of the field.
export class DustFx {
  constructor({ fx, terrain, numbers, feel, camera, enemies, village, calm }) {
    Object.assign(this, { fx, terrain, numbers, feel, camera, enemies, village, calm });
    this.reset();
  }
  // A new run, a retry, a stage's start, a load.
  reset() {}
  // `hordeWarn` (the hush begins), `hordeStart` (dust: true when it runs in dust), `dustOpen`. clock: the view's seconds.
  event(e, s, clock) {}
  // Every frame, after the bodies, the crowd and the cards. source: the sim handle (main.js), or null.
  update(s, dt, routes, clock, source) {}
}
