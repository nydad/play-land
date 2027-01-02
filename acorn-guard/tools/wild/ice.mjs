// A hand for 살얼음 (tools/wild/run.mjs).
import { crowdOf, num } from './pre.mjs';
// Runs over it and back.
function cross(k, r, t) {
  const a = k.at(r, t.d - 1.3), b = k.at(r, t.d + t.len + 1.3), M = k.mem;
  M.end ??= k.dist(k.H, a) < k.dist(k.H, b) ? 'a' : 'b';
  if (k.dist(k.H, M.end === 'a' ? a : b) < 0.6) M.end = M.end === 'a' ? 'b' : 'a';
  const p = M.end === 'a' ? a : b;
  return k.go(p.x, p.z, k.me(r).dist < 0.8);
}
export const hand = {
  ignore: 'ice.run:99',
  pre: A => ({ add: [crowdOf('ant', A, 110, { hpScale: 1.3 })], spots: [{ thing: 'ice', path: A.path ?? 'N', d: num(A.d, 14), cracks: num(A.cracks, 0) }] }),
  // Cracks it twice before the crowd is there and crosses once it stands on it; greedy waits for the most of them.
  play(k, greedy) {
    const { s, H, mem } = k, t = s.wild?.ice?.[0];
    if (!t || t.open) return false;
    const r = k.road(t.pathId), h = s.hordes?.find(q => q.pathId === t.pathId && q.enemy === 'ant');
    if (!h || h.state === 'waiting' || h.state === 'over') return t.cracks < t.of && !s.enemies.some(e => r.length - e.d < 15) ? cross(k, r, t) : false;
    if (t.cracks < t.of) return cross(k, r, t);
    // (His own work until the first of them are near, and again when they are all past it.)
    const them = s.enemies.filter(e => e.hp > 0 && e.pathId === t.pathId && e.type === h.enemy), n = them.filter(e => e.d >= t.d && e.d <= t.d + t.len).length;
    if (!mem.go && !them.some(e => e.d > t.d - 6 && e.d < t.d + t.len)) return false;
    const go = greedy ? n >= 45 || ((mem.top ?? 0) >= 8 && mem.top > n + 3) : n >= 10;
    mem.top = Math.max(mem.top ?? 0, n);
    if (go || mem.go) { mem.go = k.me(r).at >= t.d - 1; const p = k.at(r, t.d - 2); return k.go(p.x, p.z, k.dist(H, p) < 12); }
    return k.wait(k.at(r, t.d + t.len + 1.3), 0.4);
  },
  // Breaks it at once, nobody on it.
  abuse(k) { const t = k.s.wild?.ice?.[0]; return !t || t.open ? false : cross(k, k.road(t.pathId), t); },
};
