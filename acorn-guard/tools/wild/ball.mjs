// A hand for 호박 멘 개미 떼 (tools/wild/run.mjs).
import { crowdOf, num } from './pre.mjs';
function play(k, greedy) {
  const { s, sim, H, mem, W } = k, b = s.wild?.ball?.[0];
  if (!b) return false;
  const r = k.road(b.pathId), m = k.me(r);
  if (b.state === 'roll') return k.go(...xz(k.at(r, Math.min(r.length - 1, b.d + 2.6))));
  if (b.state === 'carried') {
    // Stand before the crew, step off late: the crew topples.
    const hold = sim.hold;
    if (hold?.on && hold.n > 0) {
      if (hold.left < 0.3 || (!greedy && hold.left < 0.75 && hold.n > 20)) { mem.off = 4; return k.go(...xz(k.at(r, m.at + 1.6)), true); }
      return k.stay();
    }
    if (mem.off-- > 0) return k.go(...xz(k.at(r, m.at + 1.6)), true);
    const open = W.ball.open * r.length;
    if (b.d < open - 1 || b.d + 2.5 > r.length - 2.5) return k.wait(k.at(r, Math.min(open + 2.5, r.length - 3)), 0.4);
    return m.dist < 0.9 && m.at > b.d + 1.2 && m.at < b.d + 3.2 ? k.stay() : k.wait(k.at(r, Math.max(9, b.d + 2.5)));
  }
  // It lies, or wobbles on their shoulders: greedy waits for the wobble.
  const hands = s.enemies.filter(e => e.hp > 0 && !e.stunned && !e.dusty && k.dist(e, b) < 2.4).length;
  const waits = greedy && b.state !== 'wobble' && (hands >= 3 || b.lift > 0) && mem.wait < 60;
  mem.wait = b.state === 'lying' ? (mem.wait ?? 0) + 1 : 0;
  if (greedy && b.state === 'lying') k.pot(30);
  const p = k.at(r, b.d + 2);
  if (m.at < b.d + 0.9 && k.dist(H, b) < 4) { const q = k.at(r, b.d + 2.4); return k.go(q.x + 1.4 * Math.cos(q.yaw), q.z - 1.4 * Math.sin(q.yaw)); }
  if (waits) return k.wait(p);
  if (k.dist(H, p) > 1.2 && k.dist(H, b) > 2.6) return k.go(p.x, p.z);
  return k.go(b.x, b.z, true);
}
const xz = p => [p.x, p.z];
export const hand = {
  ignore: 'ball.kick.v:99',
  pre: A => ({ add: [{ ...crowdOf('ant', A, 90, { hpScale: 1 }), trick: 'ball', share: num(A.share, 0.9), ...(A.skin && { skin: A.skin }) }] }),
  play,
  // Kicks it from behind, toward his own door, as often as it goes.
  abuse(k) {
    const b = k.s.wild?.ball?.[0];
    if (!b) return false;
    if (b.state === 'carried' || b.state === 'roll') return play(k, false);
    const r = k.road(b.pathId), m = k.me(r), p = k.at(r, b.d - 2);
    if (m.at > b.d - 0.9) { const q = k.at(r, b.d - 2.2); return k.go(q.x + 1.6 * Math.cos(q.yaw), q.z - 1.6 * Math.sin(q.yaw)); }
    return k.dist(k.H, p) > 1.3 && k.dist(k.H, b) > 2.6 ? k.go(p.x, p.z) : k.go(b.x, b.z, true);
  },
};
