// 초소 각성 (tower awakening, 3.1.5) on the field: one cue for every ability's firing (sim `ability` events) and the ground patches
// that last a few seconds (embers, ice sheets). Everything goes through the existing fx layers (marks, glows, particles, bolts):
// no new material, no per-frame allocation (patches are pooled rows), and the particles ask fx.room() through burst()/particle().
const GOLD = 0xffd45a;
// The prism's kills shine in the colours of its rainbow, one per stack.
const RAINBOW = [0xff6a6a, 0xffb347, 0xffe66b, 0x7be07b, 0x6bc7ff, 0xb28cff];
const SHOWER_LIMIT = 16;

export class AwakenFx {
  constructor(fx, terrain, enemies) {
    this.fx = fx;
    this.terrain = terrain;
    this.enemies = enemies;
    this.patches = [];
    this.free = [];
    this.step = 0;
  }
  reset() {
    this.free.push(...this.patches);
    this.patches.length = 0;
  }
  patch(kind, e) {
    for (const p of this.patches) {
      if (p.kind === kind && (p.x - e.x) ** 2 + (p.z - e.z) ** 2 < (p.r * 0.5) ** 2) { p.t = p.life = e.t; p.r = e.r; return p; }
    }
    const p = this.free.pop() ?? {};
    p.kind = kind; p.x = e.x; p.z = e.z; p.r = e.r; p.t = p.life = e.t; p.y = this.terrain.height(e.x, e.z); p.tier = e.tier;
    this.patches.push(p);
    return p;
  }
  // One `ability` event of the sim.
  event(e) {
    const { fx } = this, g = this.terrain.height(e.x, e.z);
    switch (e.id) {
      case 'vital':
        // A golden dart through the line it pierced.
        fx.chain([[e.x, 1.5, e.z], [e.tx, 0.9, e.tz], [e.ex, 0.9, e.ez]], 'vital', null, false, 1);
        // A gold streak along its whole length: a bright bead every few metres (the chain's own bolt is a thin one).
        for (let i = 1, n = Math.min(8, Math.ceil(Math.hypot(e.ex - e.x, e.ez - e.z) / 2.5)); i <= n; i++) {
          const k = i / n;
          fx.transient('flash', e.x + (e.ex - e.x) * k, 1.5 - 0.6 * k, e.z + (e.ez - e.z) * k, 1.1, GOLD, 0.4);
        }
        fx.transient('flash', e.tx, 1, e.tz, 1.8, GOLD, 0.4);
        fx.burst('star', e.ex, 0.9, e.ez, 5, GOLD, 1.8);
        break;
      case 'shower': {
        // The pinecones fall on every body in reach.
        fx.ring(e.x, e.z, 2.6, GOLD, 0.5, 0.82, g + 0.07);
        const n = Math.min(e.ids.length, SHOWER_LIMIT);
        for (let i = 0; i < n; i++) {
          const m = this.enemies.find(e.ids[i]);
          if (!m) continue;
          fx.particle('chip', m.x, 4.2 + (i % 3) * 0.5, m.z, 0, -15, 0, 0xb9783a, 0.24, 0.3, 0);
          fx.burst('leaf', m.x, (m.y ?? 0) + 0.6, m.z, 1, 0xe39a3a, 1.2);
        }
        break;
      }
      case 'ember':
        this.patch('ember', e);
        fx.burst('smoke', e.x, g + 0.3, e.z, 3, 0x3a2a22, 1.2);
        fx.burst('star', e.x, g + 0.4, e.z, 4, 0xff8a2b, 1.6);
        break;
      case 'iceField':
        this.patch('ice', e);
        fx.ring(e.x, e.z, e.r * 1.1, 0xdff6ff, 0.45, 0.8, g + 0.07);
        fx.burst('snow', e.x, g + 0.5, e.z, 8, 0xeaffff, 1.8);
        break;
      case 'tsunami':
        fx.transient('wave', e.x, g + 0.09, e.z, e.r * 1.1, 0xbdeeff, 0.75, 0.6);
        fx.ring(e.x, e.z, e.r * 0.6, 0x7fdbff, 0.6, 0.8, g + 0.08);
        fx.burst('drop', e.x, g + 0.5, e.z, 14, 0x98e2f5, 2.6);
        break;
      case 'chainSpike':
        fx.ring(e.x, e.z, 1.1 + 0.3 * e.n * 0.25, 0xffb347, 0.3, 0.8, g + 0.07);
        fx.burst('chip', e.x, g + 0.5, e.z, 4 + e.n, 0xd6a456, 2.4);
        break;
      case 'legion':
        fx.burst('drop', e.tx, g + 0.6, e.tz, 4, 0x9bd94a, 1.3);
        fx.burst('drop', e.x, g + 0.6, e.z, 3, 0x9bd94a, 1);
        break;
      case 'lethal':
        fx.ring(e.x, e.z, e.r, 0x9be15a, 0.55, 0.8, g + 0.07);
        fx.burst('drop', e.x, g + 0.6, e.z, 10, 0x8fd44a, 2);
        break;
      case 'bolt':
        // The strike lands out of a bright sky (the arcs themselves come as a `chain` event).
        fx.transient('flash', e.tx, 1.4, e.tz, 3, 0xfff1a0, 0.45);
        fx.ring(e.tx, e.tz, 2.2, 0xfff1a0, 0.4, 0.82, this.terrain.height(e.tx, e.tz) + 0.07);
        fx.burst('star', e.tx, 1, e.tz, 8, 0xfff1a0, 2.4);
        break;
      case 'focus':
        fx.chain([[e.tx, 1, e.tz], [e.ex, 1, e.ez]], 'focus', null, false, 1);
        fx.burst('star', e.ex, 1, e.ez, 3, 0xfff0b0, 1.6);
        break;
      case 'rainbow':
        fx.burst('star', e.x, g + 2.3, e.z, 3, RAINBOW[e.stack % RAINBOW.length], 1.5);
        fx.transient('flash', e.x, g + 1.4, e.z, 1.2, RAINBOW[e.stack % RAINBOW.length], 0.35);
        break;
    }
  }
  // Every frame: the patches on the ground (and a few sparks over them).
  update(dt) {
    const { fx, patches } = this;
    this.step++;
    let keep = 0;
    for (let i = 0; i < patches.length; i++) {
      const p = patches[i];
      p.t -= dt;
      if (p.t <= 0) { this.free.push(p); continue; }
      patches[keep++] = p;
      const fade = Math.min(1, p.t * 2), y = p.y + 0.05;
      if (p.kind === 'ember') {
        const flicker = 0.75 + 0.25 * Math.sin(this.step * 0.5 + p.x * 3);
        fx.mark(p.x, y, p.z, p.r, 0xff5a1a, 0.42 * fade * flicker, 0);
        fx.mark(p.x, y + 0.004, p.z, p.r, 0xffb347, 0.85 * fade, 0.9);
        fx.glow(p.x, y + 0.4, p.z, p.r * 0.8, 0xff7a2a, 0.5 * fade * flicker);
        if (this.step % 7 === 0) {
          const a = (this.step * 2.4 + p.x) % 6.28, r = p.r * 0.7 * ((this.step * 0.37 + p.z) % 1);
          fx.particle('star', p.x + Math.cos(a) * r, y + 0.2, p.z + Math.sin(a) * r, 0, 1.6, 0, 0xffa43a, 0.12, 0.5, 0);
        }
      } else {
        fx.mark(p.x, y, p.z, p.r, 0xbfe8ff, 0.5 * fade, 0);
        fx.mark(p.x, y + 0.004, p.z, p.r, 0xffffff, 0.9 * fade, 0.9);
        if (this.step % 9 === 0) {
          const a = (this.step * 1.7 + p.z) % 6.28, r = p.r * 0.8 * ((this.step * 0.29 + p.x) % 1);
          fx.particle('star', p.x + Math.cos(a) * r, y + 0.15, p.z + Math.sin(a) * r, 0, 1.1, 0, 0xe4faff, 0.1, 0.5, 0);
        }
      }
    }
    patches.length = keep;
  }
}
