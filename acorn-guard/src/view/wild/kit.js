// 6.0.0 what every new thing's picture is made with (view/wild; owned by the hub). One kit a field: props are instanced layers made the first time one is asked for, so a run without
// the new things makes nothing and draws nothing; words are the field's own tags for a moment.
import { Layer, place } from '../instances.js';

export class Kit {
  // at: the layers every feature has (view/index.js `layer`) and { scene, assets, material }.
  constructor(at) { Object.assign(this, at); this.layers = new Map(); this.words = []; this.clock = 0; }
  ground(x, z) { return this.terrain.height(x, z); }
  // One prop `name` of art/wild this frame, by place()'s arguments. shadow: it throws one (big things only).
  prop(name, x, y, z, sx = 1, sy = sx, sz = sx, yaw = 0, rx = 0, rz = 0, tint = 0xffffff) { this.layer(name).add(place(x, y, z, sx, sy, sz, yaw, rx, rz), tint); }
  // The same by a ready matrix (a rolling ball keeps its own turn).
  matrix(name, m, tint = 0xffffff) { this.layer(name).add(m, tint); }
  layer(name, size = 16) {
    let l = this.layers.get(name);
    if (!l) { this.layers.set(name, l = new Layer(this.scene, this.assets.geometry('makeWildGeometry', name), this.material, size)); l.mesh.castShadow = true; }
    return l;
  }
  // A word over (x, z), up m high: it pops up, hangs for `life` s and is gone. One `key` says one thing at a time.
  say(key, text, x, up, z, { size = 30, color = '#fff6cf', life = 0.9 } = {}) {
    const old = this.words.findIndex(w => w.key === key);
    if (old >= 0) this.words.splice(old, 1);
    this.words.push({ key, text, x, y: this.ground(x, z) + up, z, size, color, life, t: 0 });
  }
  update(dt) {
    this.clock += dt;
    for (let i = this.words.length - 1; i >= 0; i--) {
      const w = this.words[i], u = (w.t += dt) / w.life;
      if (u >= 1) { this.words.splice(i, 1); continue; }
      const pop = this.calm ? 1 : w.t < 0.12 ? 0.6 + 3.6 * w.t : Math.max(1, 1.03 - (w.t - 0.12) * 0.3);
      this.numbers.tag(w.text, w.x, w.y + 0.5 * u, w.z, w.size * pop, w.color, Math.min(1, (1 - u) * 4));
    }
  }
  flush() { for (const l of this.layers.values()) l.flush(); }
  clear() { this.words.length = 0; for (const l of this.layers.values()) l.clear(); }
  dispose() { for (const l of this.layers.values()) l.dispose(); this.layers.clear(); }
}
