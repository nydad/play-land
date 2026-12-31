// 5.0.0 the evolution moment's clock, shared by the rig (art/evolved.js) and its effects (view/evolve-fx.js) so the parts lock on the frame
// the ring leaves. Seconds from the `evolve` event: the old tower is pressed flat, a held breath, the new parts drop and lock, then rest.
export const EVOLVE = Object.freeze({ squash: .12, hold: .06, lock: .46, settle: .72, end: 1.5 });
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const pose = { squash: 1, wide: 1, rise: 0, turn: 0, hit: 0 };
// squash/wide: scale of the whole tower. rise: how high the weapon still hangs. turn: its remaining twist. hit: 1 on the locking frame, fading.
// The same object comes back each call.
export function evolvePose(t) {
  pose.squash = pose.wide = 1; pose.rise = pose.turn = pose.hit = 0;
  if (!(t < EVOLVE.settle) || t < 0) return pose;
  if (t < EVOLVE.squash + EVOLVE.hold) {
    const u = clamp(t / EVOLVE.squash), k = u * u;
    pose.squash = 1 - .48 * k; pose.wide = 1 + .2 * k; pose.rise = 0;
  } else if (t < EVOLVE.lock) {
    const u = (t - EVOLVE.squash - EVOLVE.hold) / (EVOLVE.lock - EVOLVE.squash - EVOLVE.hold), up = 1 - (1 - clamp(u / .4)) ** 3;
    pose.squash = .52 + .56 * up - .08 * clamp((u - .4) / .6); pose.wide = 1.2 - .24 * up + .04 * clamp((u - .4) / .6);
    // Up fast, hang, then down like a hammer.
    pose.rise = 1.15 * up * (1 - clamp((u - .55) / .45) ** 3); pose.turn = 1.9 * up * (1 - clamp((u - .1) / .8));
  } else {
    const u = (t - EVOLVE.lock) / (EVOLVE.settle - EVOLVE.lock), ring = Math.exp(-u * 4) * Math.cos(u * 11);
    pose.squash = 1 - .13 * ring; pose.wide = 1 + .08 * ring; pose.hit = (1 - u) ** 2;
  }
  return pose;
}
