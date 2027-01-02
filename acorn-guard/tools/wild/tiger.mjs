// A hand for 호랑이 대장 (tools/wild/run.mjs, docs/V6.md section 20.4). plain: bait for it where the towers reach, one step aside when the ring stays. greedy: in the road before the crowd
// it comes with, so that the crowd stands round him when it leaps.
import { alone, crowdOf } from './pre.mjs';
const SMALL = new Set(['ant', 'mouse']);
export const hand = {
  ignore: 'tiger.smell:0',
  pre: A => ({ add: [crowdOf('ant', A, 90, { delay: +(A.hat ?? 15) }), { ...alone('tiger', A, 6), solo: undefined }] }),
  play(k, greedy) {
    const { s, H, sim } = k, t = s.wild?.tiger?.[0], e = t && s.enemies.find(o => o.id === t.id);
    if (t && (t.ring === 2 || t.state === 'leap')) {
      // Off the ring, sideways of its leap, on the side with more room.
      const dx = H.x - t.x, dz = H.z - t.z, out = Math.hypot(dx, dz);
      if (out > 2.2) return k.stay();
      if (k.mem.leap !== t.leaps) {
        k.mem.leap = t.leaps;
        const a = Math.atan2(t.z - e.z, t.x - e.x), room = b => Math.min(...s.plots.map(p => k.dist(p, { x: t.x + 2.2 * Math.cos(b), z: t.z + 2.2 * Math.sin(b) })));
        k.mem.way = [a + 1.57, a - 1.57, a + 0.8, a - 0.8].sort((p, q) => room(q) - room(p))[0];
      }
      return sim.setMove(Math.cos(k.mem.way), Math.sin(k.mem.way));
    }
    // A persimmon tree near it: he waits at the trunk, and it comes down on that.
    const tree = greedy && e && s.wild?.tree?.find(o => !o.shaken && o.fruit > 0 && o.skin === 'persimmon' && o.pathId === e.pathId && Math.hypot(o.x - e.x, o.z - e.z) < 20);
    if (tree) { const a = tree.face + 0.6; return k.wait({ x: tree.x + 1.25 * Math.sin(a), z: tree.z + 1.25 * Math.cos(a) }, 0.25); }
    const horde = greedy && s.hordes?.find(h => (h.state === 'out' || h.state === 'warned') && SMALL.has(h.enemy) && (!e || h.pathId === e.pathId));
    if (horde) {
      const r = k.road(horde.pathId), list = s.enemies.filter(o => o.hp > 0 && o.pathId === horde.pathId && SMALL.has(o.type) && o.trick !== 'flat');
      if (list.length > 12 || horde.state === 'warned') {
        if (s.hold?.on || sim.hold?.on) return k.stay();
        // (They run in their dust until two fifths of the road: it opens before him.)
        const front = list.reduce((m, o) => o.dusty ? m : Math.max(m, o.d), 0);
        return k.wait(k.at(r, Math.min(r.length - 4, Math.max(0.4 * r.length + 3, front + 3))), 0.4);
      }
    }
    if (!e || t.state === 'lie' || t.state === 'slide' || t.state === 'sit' || t.state === 'scared') return false;
    const r = k.road(e.pathId);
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
