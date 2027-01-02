// 6.0.0 까치밥 감나무, 앵두나무 on the field (ANIMALS.md section 6, 모습): the tree and its fruit, the forest's own trees round it out of the way, the number that sits in it, the trunk that
// bends away from him, the feathers, the rain of fruit and its splats. The birds themselves are the enemies' own bodies (trick 'perch', 'fall').
import { TREE } from '../../data/v6/wild/tree.js';
import { FRUIT } from '../../art/wild/tree.js';

const T = TREE.text, FEATHER = 0x2b2733, PETAL = 0xffe3ea, ROOM = 3.1;   // m round the trunk nothing of the forest's own stands
const PARTS = { persimmon: ['tree_', 'boughs_'], cherry: ['tree_', 'boughs_', 'blossom_'] };
export const TREE_POSES = {
  // It sits and pecks at the fruit under it, every one in its own time; now and then one shuffles its wings.
  perch(e, p, t, k) { const q = Math.sin(t * 7 + e.id * 1.7); p.rx = 0.5 * Math.max(0, q) * k; p.rz = 0; p.y -= 0.1; p.sx *= 0.8; p.sy *= 0.8; p.sz *= 0.8; p.sx *= 1 + 0.25 * k * Math.max(0, Math.sin(t * 2.1 + e.id * 2.9) - 0.85) * 6; },
  // Shaken out: head over heels, wings out.
  fall(e, p, t, k) { p.rx = t * (9 + (e.id % 5)) * k; p.rz = 0.6 * Math.sin(t * 13 + e.id) * k; p.sx *= 1 + 0.35 * k; },
};
export class TreeFx {
  constructor(kit) { this.kit = kit; this.reset(); }
  reset() { this.bend = null; this.rustle = 0; this.rain = []; this.splats = []; this.stood = new Map(); this.away = []; }
  // The forest's trees and bushes that stood in its way come back: those that stand on this board in this stage. (After a reset the terrain has put them all back itself.)
  back() {
    const { terrain } = this.kit, ch = terrain.chapter;
    for (const p of this.away) { const d = terrain.stagesOf(p.d); if (terrain.props.includes(p) && (d.chapter ?? 1) <= ch && !(d.until <= ch)) terrain.animate(p, 'born'); }
    this.away = [];
  }
  event(e) {
    const K = this.kit;
    if (e.type === 'treeRustle') { this.rustle = 1; K.say('tree', T.rustle, e.x, 3.3, e.z, { size: 24, life: 0.7 }); }
    else if (e.type === 'treeLeave' && e.n <= 0 && e.fruit < 0.01) K.say('tree', T.gone, e.x, 3.6, e.z, { size: 26, color: '#ffb27a', life: 1.3 });
    else if (e.type === 'treeRam') {
      const dx = e.x - e.fx, dz = e.z - e.fz, l = Math.hypot(dx, dz) || 1, big = Math.min(1, e.birds / 24), y = K.ground(e.x, e.z);
      this.bend = { x: dx / l, z: dz / l, t: 0, k: (0.24 + 0.14 * big) * (K.calm ? 0.3 : 1) };
      K.feel.bump(0.5 + 0.5 * big);
      if (e.birds >= 8) K.feel.hitStop(0.05 + 0.06 * big);
      K.fx.ring(e.x, e.z, 2 + 2 * big, 0xfff0c0, 0.4, 0.8, y + 0.08);
      K.fx.burst('dust', e.x, y + 0.5, e.z, 10, 0xd8c29a, 2.6, true);
      K.fx.burst('leaf', e.x, y + 2.8, e.z, 8 + Math.round(22 * big), FEATHER, 3.4, true);
      if (this.skin === 'cherry') K.fx.burst('leaf', e.x, y + 2.7, e.z, 24, PETAL, 3, true);
      // (On the tiger's head: that has its own word, view/wild/tiger.js.)
      if (e.by !== 'tiger') K.say('treeRam', T.ram, e.x, 1, e.z, { size: 34 + 14 * big, color: '#fff6cf', life: 0.5 });
      if (e.by !== 'tiger' && (e.birds || e.fruit)) K.say('tree', e.birds >= 3 ? T.rain + ' ' + e.birds : T.rain, e.x, 4.6, e.z, { size: 30 + Math.min(20, e.birds * 0.7), color: '#ffe066', life: 1.4 });
      e.drops.forEach(([x, z, s], i) => this.rain.push({ i, x, z, s, t: 0 }));
    } else if (e.type === 'treeDrop') K.fx.burst(e.fell ? 'leaf' : 'dust', e.x, K.ground(e.x, e.z) + 0.2, e.z, e.fell ? 4 : 3, e.fell ? FEATHER : 0xe2cba0, 1.8, true);
    else if (e.type === 'treeSplat') {
      const y = K.ground(e.x, e.z), red = this.skin === 'cherry';
      this.splats.push({ x: e.x, z: e.z, t: 0, yaw: e.x * 7 });
      if (this.splats.length > 24) this.splats.shift();
      K.fx.burst('drop', e.x, y + 0.2, e.z, 6, red ? 0xe0243a : 0xff8a2a, 2.4, true);
    }
  }
  update(rows, s, dt) {
    const K = this.kit;
    this.rustle = Math.max(0, this.rustle - dt * 2.4);
    const b = this.bend;
    if (b && (b.t += dt) > 1.6) this.bend = null;
    for (const r of rows) {
      let g = this.stood.get(r.spot);
      if (!g || g.r.x !== r.x || g.r.z !== r.z) { this.stood.set(r.spot, g = { r, t: 0, n: 0, pop: 0 }); this.room(r); }
      g.r = r;
      g.t = Math.min(1, g.t + dt / 0.55);
      if (r.birds !== g.n) { g.pop = r.birds > g.n ? 1 : 0; g.n = r.birds; }
      g.pop = Math.max(0, g.pop - dt * 6);
      this.draw(g, 1 + 2.7 * (g.t - 1) ** 3 + 1.7 * (g.t - 1) ** 2);
      if (!r.shaken && r.birds >= TREE.least) {
        const full = r.birds >= 12, y = K.ground(r.x, r.z);
        // (One tag, clear of the boughs: how many, and from a dozen up what to do about it.)
        K.numbers.tag('×' + r.birds + (full ? ' ' + T.hint : ''), r.x, y + (full ? 5.9 : 4.5), r.z, full ? 26 + 1.5 * Math.sin(K.clock * 9) + 3 * g.pop : (22 + Math.min(8, r.birds * 0.6)) * (1 + 0.16 * g.pop), full ? '#ffe066' : '#fff6cf', 1);
        K.numbers.own = { x: r.x, z: r.z, r: 6 };
      }
    }
    // One whose wave is over goes the way it came.
    for (const [spot, g] of this.stood) if (!rows.includes(g.r)) {
      g.t -= dt / 0.4;
      if (g.t <= 0) { this.stood.delete(spot); if (!this.stood.size) this.back(); } else this.draw(g, g.t);
    }
    for (const p of this.away) if (p.record.rig.root.visible && !p.sink) K.terrain.place(p, false);
    for (const f of this.rain) f.t += dt;
    if (this.rain.length && this.rain.every(f => f.t >= f.s)) this.rain.length = 0;
    for (const o of this.splats) { o.t += dt; const k = Math.min(1, o.t * 12) * Math.min(1, (7 - o.t) * 2); if (k > 0) K.prop('splat_' + (this.skin ?? 'persimmon'), o.x, K.ground(o.x, o.z) + 0.02, o.z, k, 1, k, o.yaw); }
    if (this.splats.length && this.splats[0].t > 7) this.splats.shift();
  }
  // Nothing of the forest's own stands so near that the tree drowns in it (the picture only: no rule reads it).
  room(r) {
    const { terrain } = this.kit;
    this.skin = r.skin;
    for (const p of terrain.props) {
      if (!/^(maple|pine|bush|bigMushroom|stump|rock)/.test(p.d.kind) || this.away.includes(p) || !p.record.rig.root.visible) continue;
      // (From the camera a tree in front hides more than one behind.)
      const dx = p.d.x - r.x, dz = p.d.z - r.z;
      if (dx * dx + (dz > 0 ? dz * 0.72 : dz) ** 2 < ROOM * ROOM) { this.away.push(p); terrain.animate(p, 'sink'); }
    }
  }
  draw(g, scale) {
    const K = this.kit, r = g.r, y = K.ground(r.x, r.z), sin = Math.sin(r.face), cos = Math.cos(r.face), b = this.bend;
    // The way it leans, in the world: away from him and back, and a shiver while they eat.
    const a = b ? b.k * Math.exp(-3.2 * b.t) * Math.cos(15 * b.t) * Math.min(1, b.t * 22 + 0.3) : 0, hum = 0.0035 * Math.min(30, r.birds) * Math.sin(K.clock * 7) + 0.05 * this.rustle * Math.sin(K.clock * 38);
    const wx = (b ? a * b.x : 0) + hum, wz = b ? a * b.z : 0, lx = wx * cos - wz * sin, lz = wx * sin + wz * cos;
    for (const part of PARTS[r.skin]) K.prop(part + r.skin, r.x, y, r.z, scale, scale, scale, r.face, lz, -lx);
    const at = i => { const [x, h, z] = FRUIT[i % FRUIT.length]; return [r.x + (x * cos + z * sin) * scale + wx * h, y + h * scale, r.z + (-x * sin + z * cos) * scale + wz * h]; };
    const size = r.skin === 'cherry' ? 1.15 : 1;
    for (let i = 0, n = Math.ceil(r.fruit - 1e-6); i < n; i++) { const [x, h, z] = at(i); K.prop('fruit_' + r.skin, x, h, z, size * scale, size * scale, size * scale, i, 0.08 * Math.sin(K.clock * 3 + i) + 0.2 * (r.birds ? Math.sin(K.clock * 9 + i * 2) * 0.5 : 0), 0); }
    for (const f of this.rain) if (f.t < f.s) { const u = f.t / f.s, [x, h, z] = at(f.i); K.prop('fruit_' + r.skin, x + (f.x - x) * u, y + (h - y) * (1 - u * u) + 0.2, z + (f.z - z) * u, size, size, size, f.i, 7 * f.t, 5 * f.t); }
  }
}
