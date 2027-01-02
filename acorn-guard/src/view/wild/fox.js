// 6.0.0 흉내쟁이 여우 on the field (ANIMALS.md section 4, 모습). First body: a copy of the tower it mimics with the tail and the ears, its shots, the puff of smoke. The copied rig is asked
// of the same art as the real one (assets.rig('makeTower', ...)), so a fake never looks like another tower.
import { FOX } from '../../data/v6/wild/fox.js';

export const FOX_POSES = { dizzy(e, p, t, k) { p.rz += 0.25 * Math.sin(t * 9 + e.id) * k; }, run(e, p, t, k) { p.y += 0.12 * Math.abs(Math.sin(t * 14)) * k; } };
export class FoxFx {
  constructor(kit) { this.kit = kit; this.fakes = new Map(); }
  reset() { for (const f of this.fakes.values()) f.rig.root.removeFromParent(); this.fakes.clear(); }
  event(e) {
    const T = FOX.text, K = this.kit;
    if (e.type === 'foxFake') K.fx.burst('smoke', e.x, K.ground(e.x, e.z) + 0.8, e.z, 12, 0xf4ead8, 1.4);
    else if (e.type === 'foxOut') { K.fx.burst('smoke', e.x, K.ground(e.x, e.z) + 0.8, e.z, 18, 0xf4ead8, 2); K.say('fox', e.why === 'pop' ? T.pop : T.bored, e.x, 2.8, e.z, { size: 36, color: '#ffe066', life: 1.1 }); if (e.why === 'pop') K.feel.bump(0.5); }
    else if (e.type === 'foxShot') { K.fx.ring(e.x, e.z, FOX.splash, e.tower ? 0xff8a5c : 0xffe2a8, 0.3); K.fx.burst('star', e.x, K.ground(e.x, e.z) + 0.6, e.z, 5, 0xffb84a, 1.2); }
  }
  update(rows, s) {
    const K = this.kit, live = new Set();
    for (const r of rows) if (r.state === 'fake' && r.copy) {
      live.add(r.id);
      let f = this.fakes.get(r.id);
      if (!f) { f = { rig: K.assets.rig('makeTower', r.copy.type, r.copy.level, r.copy.branch, false, true) }; K.scene.add(f.rig.root); this.fakes.set(r.id, f); }
      const y = K.ground(r.x, r.z), sway = 0.16 * Math.sin(K.clock * 3.1);
      f.rig.root.position.set(r.x, y, r.z);
      // The tail is always on the camera's side, and it cannot keep still.
      K.prop('fox_tail', r.x + 0.55, y + 0.1, r.z + 0.35, 1, 1, 1, sway * 2, 0, sway);
      K.prop('fox_ears', r.x, y + 2.1, r.z + 0.1, 1);
      if (r.left < 0.2) K.numbers.tag('…', r.x, y + 3, r.z, 24, '#fff6cf');
    }
    for (const [id, f] of this.fakes) if (!live.has(id)) { f.rig.root.removeFromParent(); this.fakes.delete(id); }
  }
}
