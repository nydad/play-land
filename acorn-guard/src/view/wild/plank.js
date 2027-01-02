// 6.0.0 판자 든 들쥐 떼 on the field (ANIMALS.md section 2, 모습). First body: a board before every one of them, tipping as its owner goes over, and the count of the chain.
import { PLANK } from '../../data/v6/wild/plank.js';

// The camera looks down from in front or behind: a board that stands upright is a line to it. So they carry it over their heads like a roof,
// and what comes down the road is a boardwalk on feet. Pushed, each board swings up, stands for a moment and slaps down the way the chain runs.
const FALL = 0.22, LEAN = -1.12, UP = 0.68, BIG = 1.12;
export const PLANK_POSES = {
  under(e, p) { p.sy *= 0.45; },
  bare(e, p) { if (e.stunned > 0) { p.rx = -1.35; p.y += 0.12; } },
};
export class PlankFx {
  constructor(kit) { this.kit = kit; this.reset(); }
  reset() { this.fell = new Map(); this.count = null; }
  event(e) {
    const T = PLANK.text, K = this.kit;
    if (e.type === 'plankFall') {
      this.fell.set(e.body, { t: 0, dir: e.dir });
      this.count = { n: e.k, x: e.x, z: e.z, t: 0, dir: e.dir };
      K.fx.burst('dust', e.x, K.ground(e.x, e.z) + 0.2, e.z, 1, 0xd9c19a, 0.8);
    } else if (e.type === 'plankEnd') { if (e.n >= 12) K.say('plank', T.all + ' ' + e.n + '!', e.x, 2.4, e.z, { size: 30 + Math.min(18, e.n * 0.3), color: e.dir > 0 ? '#ffe066' : '#fff6cf', life: 1.2 }); this.count = null; }
    else if (e.type === 'plankBrace') K.say('plank', T.braced, e.x, 2, e.z, { size: 22, color: '#ffb08a' });
  }
  update(rows, s, dt) {
    const K = this.kit;
    for (const f of this.fell.values()) f.t += dt;
    if (rows.length) for (const e of s.enemies) {
      if (e.dusty || e.trick === null || e.trick === undefined) { continue; }
      const f = this.fell.get(e.id), u = f ? Math.min(1, f.t / FALL) : 0, y = K.ground(e.x, e.z);
      if (e.trick === 'plank') {
        K.prop('board', e.x + 0.12 * Math.sin(e.yaw), y + UP + 0.05 * Math.sin(K.clock * 14 + e.id), e.z + 0.12 * Math.cos(e.yaw), BIG, BIG, BIG, e.yaw, LEAN + 0.05 * Math.sin(K.clock * 7 + e.id));
        if (f) this.fell.delete(e.id);
      } else if (e.trick === 'brace') K.prop('board', e.x + 0.5 * Math.sin(e.yaw), y + 0.05, e.z + 0.5 * Math.cos(e.yaw), BIG, BIG, BIG, e.yaw, -0.3);
      else if (e.trick === 'under') K.prop('board', e.x, y + UP * (1 - u) + 0.34, e.z, BIG, BIG, BIG, e.yaw, LEAN + (-1.45 - LEAN) * u);
      else if (e.trick === 'bare' && u < 1 + 4) K.prop('board', e.x + 0.42 * Math.sin(e.yaw), y + UP * (1 - u) + 0.05, e.z + 0.42 * Math.cos(e.yaw), BIG, BIG, BIG, e.yaw, LEAN + (1.5 - LEAN) * u);
    }
    if (this.count && (this.count.t += dt) < 1 && this.count.n >= 4) K.numbers.tag(String(this.count.n), this.count.x, K.ground(this.count.x, this.count.z) + 1.9, this.count.z, 20 + Math.min(20, this.count.n * 0.35), '#fff6cf');
  }
}
