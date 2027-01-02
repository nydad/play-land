// 6.0.0 살얼음 on the field (ANIMALS.md section 7, 모습). First body: a slab a metre, the cracks there are, the floes in the hole, the number that stands on it.
import { ICE } from '../../data/v6/wild/ice.js';

export class IceFx {
  constructor(kit) { this.kit = kit; }
  reset() {}
  event(e) {
    const T = ICE.text, K = this.kit;
    if (e.type === 'iceCrack') { K.say('ice', e.n > 1 ? T.two : T.one, e.x, 2, e.z, { size: 28 + 6 * e.n, color: '#dff5fd' }); K.feel.bump(0.25 * e.n); }
    else if (e.type === 'iceBreak') { K.say('ice', T.out + (e.n >= 5 ? ' ' + e.n + '!' : ''), e.x, 2.4, e.z, { size: 36 + Math.min(18, e.n * 0.3), color: '#bfe7f6', life: 1.3 }); K.feel.bump(0.9); K.fx.burst('drop', e.x, K.ground(e.x, e.z) + 0.3, e.z, 26, 0x8fd3ee, 2.6); }
  }
  update(rows) {
    const K = this.kit;
    for (const r of rows) {
      // (Its middle is r.x, r.z; the stretch is straight.)
      const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
      for (let i = 0; i < r.len; i++) {
        const a = i + 0.5 - r.len / 2, x = r.x + a * sin, z = r.z + a * cos, y = K.ground(x, z);
        if (!r.open) { K.prop('ice_slab', x, y + 0.07, z, 1, 1, 1, r.yaw); for (let k = 0; k < r.cracks; k++) K.prop('ice_crack', x + (k ? -0.5 : 0.5) * cos, y + 0.085, z - (k ? -0.5 : 0.5) * sin, 1, 1, 1, r.yaw + i * 2.1 + k); continue; }
        K.prop('ice_water', x, y + 0.06, z, 1, 1, 1, r.yaw);
        if (i % 2) K.prop('ice_floe', x + 0.6 * Math.sin(i * 2.4) * cos, y + 0.08 + 0.03 * Math.sin(K.clock * 3 + i), z - 0.6 * Math.sin(i * 2.4) * sin, 1, 1, 1, i, 0.1 * Math.sin(K.clock * 2 + i));
      }
      if (!r.open && r.n >= 8) K.numbers.tag(String(r.n), r.x, K.ground(r.x, r.z) + 1.8, r.z, 20 + Math.min(16, r.n * 0.3), r.cracks >= r.of ? '#ffe066' : '#dff5fd');
    }
  }
}
