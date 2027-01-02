// 6.0.0 까치밥 감나무, 앵두나무 on the field (ANIMALS.md section 6, 모습). First body: the tree, its fruit (one goes with every three birds fed), the shake, the rain of fruit.
import { TREE } from '../../data/v6/wild/tree.js';
import { FRUIT } from '../../art/wild/tree.js';

export const TREE_POSES = { perch(e, p, t, k) { p.rx = 0.35 * Math.max(0, Math.sin(t * 8 + e.id * 1.7)) * k; p.rz = 0; } };
export class TreeFx {
  constructor(kit) { this.kit = kit; this.reset(); }
  reset() { this.shake = 0; this.rain = []; }
  event(e) {
    const T = TREE.text, K = this.kit;
    if (e.type === 'treeRustle') this.shake = Math.max(this.shake, 0.3);
    else if (e.type === 'treeRam') {
      this.shake = 1;
      K.feel.bump(e.birds >= 12 ? 0.9 : 0.5);
      K.say('tree', e.birds >= 3 ? '새 ' + e.birds + '마리 ' + T.rain : T.rain, e.x, 3.6, e.z, { size: 30 + Math.min(18, e.birds * 0.6), color: '#ffe066', life: 1.3 });
      for (let i = 0; i < e.fruit; i++) this.rain.push({ i, t: -0.03 * i });
    }
  }
  update(rows, s, dt) {
    const K = this.kit;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    for (const r of rows) {
      const y = K.ground(r.x, r.z), yaw = Math.atan2(r.rx - r.x, r.rz - r.z), sin = Math.sin(yaw), cos = Math.cos(yaw);
      const rock = 0.16 * this.shake * Math.sin(K.clock * 42) + 0.004 * Math.min(30, r.birds) * Math.sin(K.clock * 6);
      K.prop('tree_' + r.skin, r.x, y, r.z, 1, 1, 1, yaw, 0, rock);
      const hang = (i, fall) => { const [x, h, z] = FRUIT[i % FRUIT.length]; K.prop('fruit_' + r.skin, r.x + x * cos + z * sin, y + Math.max(0.25, h - fall), r.z - x * sin + z * cos, 1); };
      for (let i = 0; i < Math.ceil(r.fruit - 1e-6); i++) hang(i, 0);
      for (const f of this.rain) if (f.t > 0) hang(f.i, 9 * f.t * f.t);
      if (!r.shaken && r.birds >= TREE.least * 3) K.numbers.tag(TREE.text.hint, r.x, y + 4, r.z, 20, '#fff6cf', 0.95);
    }
    for (const f of this.rain) f.t += dt;
    if (this.rain.length && this.rain.every(f => f.t > 1.2)) this.rain.length = 0;
  }
}
