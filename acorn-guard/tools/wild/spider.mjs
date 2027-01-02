// A hand for 왕거미 (tools/wild/run.mjs).
import { alone, crowdOf, num } from './pre.mjs';
export const hand = {
  ignore: 'spider.snatch.v:99',
  pre: (A, stage) => ({ add: [alone('spider', A, 12), crowdOf(stage % 2 ? 'mouse' : 'ant', A)] }),
  // Runs through the thread and up and down the crowd; greedy waits until the crowd is round it, and stops dead at the end so that she flies on.
  play(k, greedy) {
    const { s, H, mem, A } = k, t = s.wild?.spider?.[0];
    if (!t) return false;
    const r = k.road(t.pathId), near = k.crowd(t.pathId).filter(e => Math.abs(e.d - t.d) < 11 && e.d < t.d + 4);
    if (t.state === 'drag') {
      const m = k.me(r), to = near.length ? near.map(e => e.d).sort((a, b) => a - b)[near.length >> 1] : t.d - 8;
      mem.leg ??= to < m.at ? -1 : 1;
      if (greedy && (t.t > 3.6 || (t.t > 1.5 && s.enemies.some(e => e.boss && !e.hidden && k.dist(e, H) < 7)))) return k.stay();
      if (Math.abs(m.at - to) > 9 && Math.sign(m.at - to) === mem.leg) mem.leg = -mem.leg;
      const p = k.at(r, m.at + mem.leg * 3);
      return k.go(p.x, p.z, true);
    }
    if (t.state === 'sling') return k.stay();
    if (t.state !== 'hang') return k.wait(k.at(r, t.d + 2));
    if (!greedy || near.length >= num(A.near, 35) || t.out >= 26) { mem.leg = undefined; const p = k.at(r, t.d - 2); return k.dist(H, t) < 3 ? k.go(p.x, p.z, true) : k.go(t.x, t.z); }
    return k.wait(k.at(r, t.d + 2.2));
  },
  abuse: () => false,
};
