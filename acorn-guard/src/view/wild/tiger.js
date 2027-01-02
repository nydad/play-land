// 6.0.0 호랑이 대장 on the field (ANIMALS.md section 5, 모습). First body: the ring that follows him and then stays, the landing, the count of the flat ones. The body is its rig
// (art/wild/tiger.js), posed by art/bosses.js from e.ability; what it needs more of comes here as e.trick.
import { TIGER } from '../../data/v6/wild/tiger.js';

// (A leader is posed by its rig, not by view/enemies.js' animals: these words are for art/bosses.js update, which gets them as `ability` once the rig knows them.)
export const TIGER_POSES = {};
export class TigerFx {
  constructor(kit) { this.kit = kit; }
  reset() {}
  event(e) {
    const T = TIGER.text, K = this.kit;
    if (e.type === 'tigerLand') { K.feel.bump(0.9); K.fx.ring(e.x, e.z, TIGER.ring, 0xffe2a8, 0.45); K.fx.burst('dust', e.x, K.ground(e.x, e.z) + 0.3, e.z, 18, 0xd9c19a, 2.4); }
    else if (e.type === 'tigerLie' && e.n >= 3) K.say('tiger', T.flat + ' ' + e.n + '!', e.x, 3, e.z, { size: 34 + Math.min(20, e.n * 0.3), color: '#ffe066', life: 1.3 });
    else if (e.type === 'tigerCaught') K.say('tiger', T.caught, e.x, 3, e.z, { size: 32, color: '#ff8a5c', life: 1.3 });
    else if (e.type === 'tigerScared') K.say('tiger', T.scared, e.x, 3, e.z, { size: 40, color: '#ffe066', life: 1.4 });
  }
  update(rows) {
    const K = this.kit;
    for (const r of rows) if (r.ring) {
      const y = K.ground(r.x, r.z) + 0.06, lock = r.ring === 2;
      K.fx.mark(r.x, y, r.z, TIGER.ring, lock ? 0xff5a3c : 0xffb84a, lock ? 0.95 : 0.6, 0.88);
      K.fx.mark(r.x, y, r.z, TIGER.ring, lock ? 0xff5a3c : 0xffb84a, lock ? 0.25 : 0.12, 0);
    }
  }
}
