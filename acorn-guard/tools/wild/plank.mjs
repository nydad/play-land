// A hand for 판자 든 들쥐 떼 (tools/wild/run.mjs).
import { crowdOf, num } from './pre.mjs';
const file = (k, q) => { const r = k.road(q.pathId); return { r, last: k.near(r, q.back.x, q.back.z).at, front: k.near(r, q.x, q.z).at }; };
export const hand = {
  ignore: 'plank.push.v:99',
  pre: A => ({ add: [{ ...crowdOf('mouse', A, 60, { span: 3.4, hpScale: 1 }), trick: 'plank', share: num(A.share, 0.6) }] }),
  // Runs straight through them (they fall under their boards), turns round behind the last one and pushes; greedy goes round without touching one, waits until everybody is out and the
  // file lies under towers, and throws the pot on the fallen.
  play(k, greedy) {
    const { s, H, W, mem, A } = k, q = s.wild?.plank?.[0];
    if (!q || !q.n) return false;
    const { r, last, front } = file(k, q), m = k.me(r), open = W.plank.open * r.length;
    if (front < open + 0.5) { const p = k.at(r, open + 3); return k.go(p.x + 2.6 * Math.cos(p.yaw), p.z - 2.6 * Math.sin(p.yaw)); }
    if (greedy && s.enemies.filter(e => e.trick === 'bare' && e.stunned > 0.6).length >= 15) k.pot(15);
    const ready = !greedy || (q.out && k.cover(r, (front + last) / 2) >= num(A.cover, 8)) || front > r.length * 0.6;
    if (m.at < last - 0.3 && k.dist(H, k.at(r, last)) < 4) { if (!ready) return k.stay(); const p = k.at(r, last + 2); return k.go(p.x, p.z, true); }
    const at = Math.max(1, Math.max(m.at - 3, last - 2)), p = k.at(r, at), side = greedy && m.at > last - 1 ? 2.6 : 0;
    return k.go(p.x + side * Math.cos(p.yaw), p.z - side * Math.sin(p.yaw));
  },
  // Runs against their front, over and over.
  abuse(k) {
    const q = k.s.wild?.plank?.[0];
    if (!q || !q.n) return false;
    const { r, front } = file(k, q), p = k.at(r, front + ((k.mem.i = (k.mem.i ?? 0) + 1) % 20 < 10 ? 3 : 0.5));
    return k.go(p.x, p.z);
  },
};
