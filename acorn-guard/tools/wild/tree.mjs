// A hand for 까치밥 감나무 (tools/wild/run.mjs).
import { crowdOf, num } from './pre.mjs';
export const hand = {
  ignore: 'tree.bump:99',
  pre: A => ({ add: [crowdOf('crow', A, 45, { span: 6, delay: num(A.hat, 15), hpScale: 1 })], spots: [{ thing: 'tree', path: A.path ?? 'N', d: num(A.d, 17), side: num(A.side, 1) }] }),
  // Rams it once a few sit there; greedy waits for the black tree, honey under it first.
  play(k, greedy) {
    const { s, sim, H, mem } = k, t = s.wild?.tree?.[0], h = s.hordes?.find(q => q.enemy === 'crow');
    if (!t || t.shaken || !h || h.state === 'waiting' || h.state === 'over') return false;
    mem.top = Math.max(mem.top ?? 0, t.birds);
    if (greedy && t.birds >= 12 && !mem.pot) mem.pot = sim.cmd({ type: 'honey', targetId: s.enemies.find(e => e.trick === 'perch')?.id }).ok;
    if (greedy ? t.birds >= 26 || (mem.top > 12 && t.birds < mem.top - 1) : t.birds >= 8) return k.go(t.x, t.z, k.dist(H, t) < 4);
    return k.wait(k.at(k.road(t.pathId), t.d + 3.2));
  },
  // Rams it at once, empty.
  abuse(k) { const t = k.s.wild?.tree?.[0]; if (!t || t.shaken || k.s.t > (k.mem.till ??= k.s.t + 12)) return false; return k.go(t.x, t.z, k.dist(k.H, t) < 4); },
};
