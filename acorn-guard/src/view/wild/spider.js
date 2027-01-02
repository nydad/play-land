// 6.0.0 왕거미와 새끼 거미 on the field (ANIMALS.md section 3, 모습). First body: the shadow, the thread, her swing behind him, the silk on whoever she touched.
import { SPIDER } from '../../data/v6/wild/spider.js';

export const SPIDER_POSES = {
  // She comes down head first; dragged she is drawn by the layer below (her legs in), so the walking body is folded away.
  thread(e, p) { p.rx = 1.5; p.y -= 0.2; },
  swing(e, p) { p.sx = p.sy = p.sz = 0; },
  dizzy(e, p, t, k) { p.rz += 0.25 * Math.sin(t * 9 + e.id) * k; },
  slide(e, p) { p.rx = 1.4; },
};
export class SpiderFx {
  constructor(kit) { this.kit = kit; this.reset(); }
  reset() { this.wraps = new Map(); }
  event(e) {
    const T = SPIDER.text, K = this.kit;
    if (e.type === 'threadSnatch') { K.say('thread', T.snatch, e.x, 2.6, e.z, { size: 36, color: '#ffe066' }); K.feel.bump(0.35); }
    else if (e.type === 'threadSling') { K.say('thread', T.sling, e.x, 2.2, e.z, { size: 36, color: '#ffe066' }); K.feel.bump(0.5); }
    else if (e.type === 'tangle') this.wraps.set(e.id, SPIDER.drag.tangle);
    else if (e.type === 'threadEnd' && e.n >= 8) K.say('thread', '×' + e.n + '!', e.x, 2, e.z, { size: 34, color: '#ffe066', life: 1.2 });
  }
  update(rows, s, dt) {
    const K = this.kit, h = s.hero;
    for (const r of rows) {
      const y = K.ground(r.x, r.z);
      if (r.state === 'warn' || r.state === 'hang') {
        K.fx.mark(r.x, y + 0.05, r.z, 0.9, 0x140d1c, r.state === 'warn' ? 0.25 + 0.3 * r.t : 0.5, 0);
        K.prop('thread', r.x, y, r.z, 1, r.y + 14, 1);
        if (r.state === 'hang') { K.fx.mark(r.x, y + 0.06, r.z, SPIDER.snatch.r, 0xfffdf4, 0.85, 0.82); K.numbers.tag(SPIDER.text.hint, r.x, y + 1.5, r.z, 19, '#fff6cf', 0.95); }
      } else {
        const gy = K.ground(r.mx, r.mz), spin = K.clock * 7;
        K.prop('spider_ball', r.mx, gy + 0.25, r.mz, 1.3, 1.3, 1.3, spin, 0.5 * Math.sin(spin), 0.4);
        K.prop('silk_wrap', r.mx, gy + 0.75, r.mz, 0.75, 0.75, 0.75, spin);
        // The rope from his hand to her: one metre of thread laid flat and stretched.
        const dx = h.x - r.mx, dz = h.z - r.mz, l = Math.hypot(dx, dz) || 1;
        K.prop('thread', r.mx, gy + 0.8, r.mz, 1, l, 1, Math.atan2(dx, dz), Math.PI / 2);
      }
    }
    for (const [id, left] of this.wraps) {
      const e = left > dt && K.enemies.find(id);
      if (!e || e.hp <= 0) { this.wraps.delete(id); continue; }
      this.wraps.set(id, left - dt);
      K.prop('silk_wrap', e.x, K.ground(e.x, e.z) + 0.3, e.z, 0.34, 0.34, 0.34, e.id);
    }
  }
}
