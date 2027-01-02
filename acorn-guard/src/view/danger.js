// 6.0.0 how near the barn an ordinary crowd is, one reading for the field (view/crowd.js), the HUD's barn panel (ui/index.js) and the alarm
// (audio/index.js). A leader has its own bar, pointer and sting, so it is not counted; neither is the golden toad, a look-alike or a body under the ground.
import { ENEMIES } from '../data/enemies.js';

export const DANGER = Object.freeze({
  reach: 13,        // metres of road left to the barn's door
  count: 7, bite: 4,// so many bodies in it, or bites worth so many points, is a crowd at the door
  ease: 0.6,        // it stays up until both fall under this share
  every: 1.5,       // seconds between two alarm beats
});
// routes: the board's routes (sampleRoute's map: id -> { length }). out: { on, count, bite, x, z }, kept by the caller (on feeds the easing).
export function barnDanger(s, routes, out = { on: false }) {
  let count = 0, bite = 0, x = 0, z = 0;
  if (s.phase === 'wave' || s.phase === 'countdown') for (const e of s.enemies) {
    if (e.hp <= 0 || e.boss || e.decoy || e.type === 'toad') continue;
    const route = routes.get(e.pathId);
    if (!route || route.length - e.d > DANGER.reach) continue;
    count++; bite += (ENEMIES[e.type]?.bite ?? 1) * (e.elite ? 1.5 : 1); x += e.x; z += e.z;
  }
  const k = out.on ? DANGER.ease : 1;
  out.on = count > 0 && (count >= DANGER.count * k || bite >= DANGER.bite * k);
  out.count = count; out.bite = bite;
  out.x = count ? x / count : s.barn.x; out.z = count ? z / count : s.barn.z;
  return out;
}
// 길막: is his strength about to go (row: data/v6/hands.js hold; left: 0..1; n: bodies he holds)? In the last quarter of it, and a second before the end of a big
// crowd's press, which takes it faster. The dial, the ticks and the hand turn there together.
export const spentSoon = (row, left, n) => left < Math.max(0.25, row.base + row.each * n);
// A leader's bite by size: 0 a nibble, 1 a mouthful, 2 a disaster (of a barn of 100). The size of its number, its shake, its words and its sound.
export const biteSize = bite => bite >= 20 ? 2 : bite >= 8 ? 1 : 0;
