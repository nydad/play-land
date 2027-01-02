// A hand for 호랑이 대장 (tools/wild/run.mjs).
import { alone, crowdOf } from './pre.mjs';
export const hand = {
  ignore: 'tiger.smell:0',
  pre: A => ({ add: [{ ...alone('tiger', A, 12), solo: undefined }, crowdOf('ant', A, 90, { delay: +(A.hat ?? 15) })] }),
  // Steps aside when the ring stays; greedy stands in the thickest of the crowd until then.
  play(k, greedy) {
    const { s, H } = k, t = s.wild?.tiger?.[0], e = t && s.enemies.find(o => o.id === t.id);
    if (!e) return false;
    const r = k.road(e.pathId);
    if ((t.state === 'crouch' && t.ring === 2) || t.state === 'leap') { const dx = H.x - e.x, dz = H.z - e.z, n = Math.hypot(dx, dz) || 1; return k.sim.setMove(-dz / n, dx / n); }
    if (t.state === 'lie' || t.state === 'slide') return false;
    const crowd = s.enemies.filter(o => o.hp > 0 && (o.type === 'ant' || o.type === 'mouse') && !o.dusty && k.dist(o, e) < 16);
    if (greedy && crowd.length > 20) {
      let top = 0, best = null;
      for (const o of crowd) { if (o.id % 5) continue; const n = crowd.filter(q => k.dist(q, o) < 3.2).length; if (n > top) { top = n; best = o; } }
      if (best) return k.wait(best);
    }
    if (greedy && k.dist(e, H) < 9 && s.hordes.some(h => h.state === 'out' || h.state === 'warned')) { const p = k.at(r, Math.min(r.length - 3, e.d + 13)); return k.go(p.x, p.z); }
    let bd = 0, bv = -1;
    for (let d = e.d + 4; d < Math.min(r.length - 3, e.d + 16); d += 1) { const v = k.cover(r, d) - 0.1 * (d - e.d); if (v > bv) { bv = v; bd = d; } }
    return k.wait(k.at(r, bd));
  },
  // Walks round and round before it, never near enough for a leap to land.
  abuse(k) {
    const t = k.s.wild?.tiger?.[0], e = t && k.s.enemies.find(o => o.id === t.id);
    if (!e) return false;
    const r = k.road(e.pathId), p = k.at(r, Math.max(6, e.d - 6)), a = k.s.t * 1.2;
    return k.go(p.x + 5 * Math.sin(a), p.z + 5 * Math.cos(a));
  },
};
