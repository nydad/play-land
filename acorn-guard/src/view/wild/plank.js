// 6.0.0 판자 든 들쥐 떼 on the field (ANIMALS.md section 2, 모습): a long wooden caterpillar on sixty pairs of feet, two faces over the first boards, and the run of it when it goes over.
import { PLANK } from '../../data/v6/wild/plank.js';

const TAU = Math.PI * 2, rand = Math.random;
// The camera looks down from in front or behind: a board that stands upright is a line to it. So they carry them over their heads like a roof (`lean`), `up` m high, and only the first pair
// holds theirs up before their faces. wave: how the steps run down the file. swing, slap: s a pushed board takes to jump up on its edge (hop m) and to come down. tries: so often the hint hangs over the tail.
const LOOK = { lean: -1.12, first: -0.42, up: 0.68, big: 1.12, wave: 1.7, step: 10, swing: 0.13, slap: 0.11, hop: 0.75, lie: 1.5, tries: 2, names: ['board', 'board_door', 'board', 'board_sign', 'board'] };
const skin = e => LOOK.names[e.id % LOOK.names.length];
// Where the chain is running: whoever it is coming for hears it.
// (hx, hz: he, while he runs; out of sight else.)
const run = { on: false, x: 0, z: 0, dir: 1, clock: 0, hx: 1e9, hz: 1e9 };
export const PLANK_POSES = {
  plank(e, p, t, k) {
    const s = Math.sin(run.clock * LOOK.step - e.d * LOOK.wave * 2);
    p.y += 0.06 * Math.max(0, s) * k; p.rz += 0.07 * Math.sin(run.clock * LOOK.step * 0.5 - e.d * LOOK.wave) * k;
    // (It is coming! On tiptoe.)
    if (run.on && (e.x - run.x) ** 2 + (e.z - run.z) ** 2 < 12) { p.sy *= 1.22; p.sx *= 0.88; p.y += 0.1 * Math.abs(Math.sin(run.clock * 30 + e.id)) * k; }
    // (He runs past: they duck and lean out of his way.)
    else if ((e.x - run.hx) ** 2 + (e.z - run.hz) ** 2 < 1.7) { p.sy *= 0.8; p.rz += 0.26 * ((e.x - run.hx) * Math.cos(e.yaw) - (e.z - run.hz) * Math.sin(e.yaw) > 0 ? -1 : 1) * k; }
  },
  // Flat under his own board, and the board jumps as he tries to get out.
  under(e, p, t, k) { p.sy *= 0.42; p.sx *= 1.18; p.rz = 0.1 * Math.sin(t * 20 + e.id) * k; },
  brace(e, p, t, k) { p.rx = 0.3; p.y += 0.02 * Math.sin(t * 40 + e.id) * k; p.sy *= 0.9; },
  // On his face on top of his board, legs going.
  bare(e, p, t, k) { if (e.stunned > 0) { const up = Math.min(1, e.stunned / 0.25); p.rx = 1.4 * up; p.y += 0.26 * up; p.rz = 0.22 * Math.sin(t * 22 + e.id * 2) * up * k; } },
};

export class PlankFx {
  constructor(kit) { this.kit = kit; this.falls = []; this.corks = new Map(); this.reset(); }
  reset() { this.falls.length = 0; this.corks.clear(); this.count = null; this.shown = 0; this.quiet = 0; run.on = false; }
  event(e) {
    const T = PLANK.text, K = this.kit, y = K.ground(e.x, e.z);
    if (e.type === 'plankPush') {
      K.say('plank', T.push, e.x, 1.9, e.z, { size: 34, color: e.dir > 0 ? '#ffe066' : '#fff6cf', life: 0.5 });
      K.feel.bump(0.3); K.feel.hitStop(0.05); K.fx.transient('flash', e.x, y + 0.8, e.z, 1.4, 0xfff6d8, 0.12);
      run.on = true; run.x = e.x; run.z = e.z; run.dir = e.dir; this.shown += e.dir > 0 ? 1 : 0;
    } else if (e.type === 'plankFall') {
      const back = e.dir < 0;
      this.falls.push({ name: LOOK.names[e.body % LOOK.names.length], x: e.x, z: e.z, yaw: e.yaw, back, body: e.body, t: 0, tilt: 0.3 * (rand() - 0.5), life: back ? PLANK.down : e.felled ? 1 : LOOK.lie });
      if (e.felled) this.corks.set(e.body, e.k);
      this.count = { n: e.k, x: e.x, z: e.z, t: 0, dir: e.dir };
      run.x = e.x; run.z = e.z;
      if (e.k % 9 === 0) { K.feel.bump(0.16 + Math.min(0.3, e.k * 0.006)); K.fx.ring(e.x, e.z, 1.5, 0xffe2a8, 0.25); }
    } else if (e.type === 'plankEnd') {
      run.on = false; this.count = null; this.quiet = 1.5;
      if (e.n < 8) return;
      // (From in front: that was not it. They lie there and are fine.)
      if (e.dir < 0) { K.say('plank', T.flat, e.x, 1.9, e.z, { size: 24, life: 0.9 }); return; }
      const big = Math.min(1, e.n / 50);
      K.say('plank', `${T.all} ×${e.n}!`, e.x, 2.5, e.z, { size: 30 + 26 * big, color: '#ffe066', life: 1.3 });
      K.feel.bump(0.3 + 0.5 * big); K.fx.ring(e.x, e.z, 2.4 + 2 * big, 0xffe2a8, 0.45); K.fx.burst('dust', e.x, y + 0.2, e.z, 14, 0xd9c19a, 3, true);
      K.fx.burst('star', e.x, y + 1, e.z, 6 + 14 * big | 0, 0xffe27a, 3.4, true);
      if (e.n >= 24) { K.feel.hitStop(0.07); if (!K.calm) K.camera.kick(e.x, e.z, 0.8 * K.feel.shake); K.village.cheer(1.3); }
    } else if (e.type === 'plankBrace') { K.say('plank', T.braced, e.x, 2, e.z, { size: 24, color: '#ffb08a' }); K.feel.bump(0.25); K.fx.burst('dust', e.x, y + 0.3, e.z, 6, 0xd9c19a, 1.8); }
  }
  update(rows, s, dt, routes, clock) {
    const K = this.kit, k = K.feel.motion, B = LOOK.big;
    run.clock = clock; this.quiet -= dt;
    const h = s.hero, runs = rows.length > 0 && h.speed > 2;
    run.hx = runs ? h.x : 1e9; run.hz = runs ? h.z : 1e9;
    if (rows.length) for (const e of s.enemies) {
      if (e.dusty || (e.trick !== 'plank' && e.trick !== 'brace')) continue;
      const y = K.ground(e.x, e.z), sn = Math.sin(e.yaw), cs = Math.cos(e.yaw), row = rows.find(r => r.pathId === e.pathId && Math.abs(e.d - r.d) < 0.5);
      if (e.trick === 'brace') {
        // His whole weight behind it: it shakes.
        K.prop(skin(e), e.x + 0.46 * sn, y + 0.02, e.z + 0.46 * cs, B, B, B, e.yaw + 0.05 * Math.sin(clock * 33 + e.id) * k, -0.3 + 0.04 * Math.sin(clock * 41 + e.id) * k);
        if (row) this.peep(e, y, clock, true);
        continue;
      }
      const beat = Math.sin(clock * LOOK.step - e.d * LOOK.wave * 2), lift = LOOK.up + 0.09 * beat * k;
      if (row) { K.prop(skin(e), e.x + 0.42 * sn, y + 0.1 + 0.05 * beat * k, e.z + 0.42 * cs, B, B, B, e.yaw, LOOK.first + 0.05 * beat * k); this.peep(e, y, clock, false); }
      else K.prop(skin(e), e.x + 0.12 * sn, y + lift, e.z + 0.12 * cs, B, B, B, e.yaw, LOOK.lean + 0.08 * Math.sin(clock * LOOK.step - e.d * LOOK.wave * 2 + 1) * k, 0.07 * Math.sin(clock * LOOK.step * 0.5 - e.d * LOOK.wave) * k);
    }
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const f = this.falls[i], left = f.life - (f.t += dt);
      if (left <= 0) { this.falls.splice(i, 1); continue; }
      const up = Math.min(1, f.t / LOOK.swing), u = Math.min(1, Math.max(0, f.t - LOOK.swing) / LOOK.slap), down = u * u, y = K.ground(f.x, f.z), ahead = f.back ? 0.1 : 0.16 + 0.3 * up;
      // Up on its edge, one look round, and flat the way the chain runs.
      const end = f.back ? -1.47 : 1.5, rx = LOOK.lean * (1 - up) + end * down, high = LOOK.hop * (f.back ? 0.4 : 1) * Math.sin(Math.PI * 0.5 * (up + u)), jump = high + (u >= 1 ? 0.12 * Math.max(0, Math.sin((f.t - LOOK.swing - LOOK.slap) * 16)) * Math.exp(-(f.t - LOOK.swing - LOOK.slap) * 9) : 0);
      const stir = f.back && u >= 1 ? 0.05 * Math.max(0, Math.sin(clock * 13 + f.body * 1.7)) : 0, s1 = B * Math.min(1, left * 4) * (1 + 0.25 * Math.sin(Math.PI * 0.5 * (up + u)) * (f.back ? 0 : k));
      K.prop(f.name, f.x + ahead * Math.sin(f.yaw), y + LOOK.up * (1 - up) + (f.back ? 0.36 * down : 0.07) + (jump + stir) * k, f.z + ahead * Math.cos(f.yaw), s1, s1, s1, f.yaw + f.tilt * down, rx, 0);
      if (!f.hit && u >= 1) { f.hit = true; K.fx.burst('dust', f.x + 0.9 * Math.sin(f.yaw) * (f.back ? -1 : 1), y + 0.12, f.z + 0.9 * Math.cos(f.yaw) * (f.back ? -1 : 1), 2, 0xd9c19a, 1.5); }
    }
    this.pop();
    for (const r of rows) this.door(r, s, clock);
    const c = this.count;
    if (c && (c.t += dt) < 1 && c.n >= 3) { const big = Math.min(1, c.n / 50); K.numbers.tag(String(c.n), c.x, K.ground(c.x, c.z) + 2.1 + 0.3 * Math.max(0, 1 - c.t * 12), c.z, 24 + 26 * big, c.dir > 0 ? '#ffe066' : '#fff6cf'); }
  }
  // Two eyes and two paws over the edge: left, right, left. Somebody in the way: wide open.
  peep(e, y, clock, brace) {
    const K = this.kit, sn = Math.sin(e.yaw), cs = Math.cos(e.yaw), look = Math.sin(clock * 1.9 + e.id * 2), out = brace ? 0.5 : 0.3, up = (brace ? 1.02 : 1.08) + 0.06 * Math.max(0, Math.sin(clock * 3.1 + e.id));
    K.prop('board_eyes', e.x + out * sn, y + up, e.z + out * cs, 1.25, brace ? 1.5 : 1.25, 1.25, e.yaw + 0.3 * (look > 0.3 ? 1 : look < -0.3 ? -1 : look / 0.3), 0);
  }
  // Where a push is waiting: behind the last one, as soon as it would run down the file (sim/wild/plank.js `ready`).
  door(r, s, clock) {
    const K = this.kit, b = r.back, h = s.hero;
    if (!r.ready || r.chain || r.n < 8 || s.phase !== 'wave') return;
    const x = b.x - 1.1 * Math.sin(b.yaw), z = b.z - 1.1 * Math.cos(b.yaw), y = K.ground(x, z), near = (h.x - x) ** 2 + (h.z - z) ** 2, p = 1 + 0.07 * Math.sin(clock * 7);
    K.fx.mark(x, y + 0.06, z, 0.95 * p, 0xffe066, near < 90 ? 0.9 : 0.55, 0.82);
    if (this.shown < LOOK.tries && near < 90 && this.quiet < 0) K.numbers.tag(PLANK.text.hint, x, y + 1.7 + 0.08 * Math.sin(clock * 6), z, 22, '#ffe066', 1);
  }
  // The further down the chain, the higher they go: corks. (view/enemies.js has the fallen in the air already.)
  pop() {
    if (!this.corks.size) return;
    const K = this.kit, q = K.calm ? 0.4 : 1;
    for (const d of K.enemies?.dead ?? []) {
      const n = this.corks.get(d.id);
      if (n === undefined || !d.fly || d.age > 0.1) continue;
      const a = rand() * TAU, r = 0.5 + 1.3 * rand();
      d.dx = q * r * Math.cos(a); d.dz = q * r * Math.sin(a); d.high = q * (1 + Math.min(1.9, n * 0.035)) * (0.8 + 0.5 * rand()); d.time = 0.6 + 0.3 * rand(); d.age = 0; d.floor = K.ground(d.x + d.dx, d.z + d.dz);
      this.corks.delete(d.id);
    }
    if (this.corks.size > 80) this.corks.clear();
  }
}
