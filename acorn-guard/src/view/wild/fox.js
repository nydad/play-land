// 6.0.0 흉내쟁이 여우 on the field (ANIMALS.md section 4, 모습): a copy of his tower out of the tower's own rig, a tail it cannot hide on the road's side, ears that twitch before a shot,
// and a breath it holds when he comes near. What it throws are tufts of its own fur: a tower that gets one in the face sneezes.
import { Box3 } from 'three';
import { FOX } from '../../data/v6/wild/fox.js';
import { tierAt } from '../../data/abilities.js';
import { awakenAt, v6Of } from '../../data/v6/index.js';

const TAIL = 1.45, EARS = 1.35,   // (times the tower's own size, so that a grown one cannot hide them)
   FLIGHT = 0.2, FLAT = 0.24, NEAR = 4, ORANGE = 0xf58232, SMOKE = 0xfff1dc, GOLD = '#ffe066', CREAM = '#fff6cf';
// (view/village.js: a tower is drawn 1.2 times its model, and a head taller at each awakening.)
const SIZE = 1.2, GROW = 0.13;
const box = new Box3();
export const FOX_POSES = {
  hop(e, p, t, k) { p.yaw += t * 16 * k; p.rx = 0.3; },
  // On its bottom, head rolling.
  dizzy(e, p, t, k) { p.sx *= 1.35; p.sy *= 1.35; p.sz *= 1.35; p.rx = -0.35 + 0.12 * Math.sin(t * 5) * k; p.rz += 0.3 * Math.sin(t * 7 + e.id) * k; p.yaw = 0.6 * Math.sin(t * 2.6) * k; },
  run(e, p, t, k) { p.y += 0.16 * Math.abs(Math.sin(t * 14)) * k; p.rx = 0.16 * Math.sin(t * 14) * k; },
};
export class FoxFx {
  constructor(kit) { this.kit = kit; this.fakes = new Map(); this.tufts = []; this.caught = new Map(); this.later = []; }
  reset() { for (const f of this.fakes.values()) this.kit.batches.remove(f.rec); this.fakes.clear(); this.tufts.length = this.later.length = 0; this.caught.clear(); }
  event(e, s, clock) {
    const T = FOX.text, K = this.kit, y = K.ground(e.x, e.z);
    if (e.type === 'foxFake') { K.fx.burst('smoke', e.x, y + 0.9, e.z, 14, SMOKE, 1.7); K.fx.ring(e.x, e.z, 1.8, SMOKE, 0.35); }
    else if (e.type === 'foxShot') {
      const f = this.fakes.get(e.id);
      if (f) f.fired = clock;
      this.tufts.push({ ax: e.fx, ay: y + 1.9, az: e.fz, bx: e.x, by: y + (e.tower ? 1.9 : 0.4), bz: e.z, t: 0, tower: e.towerId, also: e.also });
    } else if (e.type === 'foxOut') {
      const f = this.fakes.get(e.id);
      if (f) f.end = clock;
      K.fx.burst('smoke', e.x, y + 0.8, e.z, 20, SMOKE, 2.4); K.fx.ring(e.x, e.z, FOX.smoke.r, SMOKE, 0.45);
      K.fx.burst('leaf', e.x, y + 1, e.z, 8, ORANGE, 2.2);
      if (e.why === 'bored') K.say('fox', T.bored, e.x, 2.8, e.z, { size: 30, color: GOLD, life: 1.4 });
      else { K.say('fox', T.pop, e.x, 3.6, e.z, { size: 44, color: GOLD, life: 1.2 }); K.feel.hitStop(0.06); K.feel.bump(0.55); }
    }
  }
  make(r, tier) {
    const K = this.kit, c = r.copy, rig = K.assets.rig('makeTower', c.type, c.level, c.branch, !K.batches.portable, true);
    const rec = K.batches.attach(rig, 'tower/' + c.type + '/' + c.level + '/' + c.branch + '/six'), grow = SIZE * (1 + GROW * tier);
    rig.root.updateMatrixWorld(true);
    box.setFromObject(rig.root);
    // The tail sticks out on the road's side; where that is behind the tower, beside it, so that he can see it.
    let dx = -r.side * Math.cos(r.yaw), dz = r.side * Math.sin(r.yaw);
    if (dz < -0.3) { dx = 0.9; dz = 0.44; }
    return { rec, rig, tier, grow, top: Math.min(3.1, (box.max.y - r.y0) * grow || 2.2), yaw: r.yaw, dx, dz, fired: -9, end: null, held: 0, told: -9, p: { yaw: 0, fireT: 9, active: false, stunned: 0, disabled: 0, heat: 0, awaken: tier, stars: c.stars, t: 0, straw: 0, twinT: Infinity } };
  }
  update(rows, s, dt, routes, clock) {
    const K = this.kit, t = K.clock, k = K.calm ? 0.4 : 1, h = s.hero;
    for (const r of rows) if (r.state === 'fake' && r.copy) {
      const y = K.ground(r.x, r.z);
      let f = this.fakes.get(r.id);
      if (!f) this.fakes.set(r.id, f = this.make({ ...r, y0: 0 }, r.copy.level === 5 ? tierAt(r.copy.stars, awakenAt(v6Of(s))) : 0));
      // It swells as it holds its breath and lets go once a second; he comes near, and it holds it for dear life, tail and all.
      const near = Math.hypot(h.x - r.x, h.z - r.z) < NEAR, u = (t * 0.9 + r.id * 0.37) % 1;
      f.held += ((near ? 1 : 0) - f.held) * (1 - Math.exp(-dt * 10));
      if (near && clock - f.told > 6) { f.told = clock; K.say('foxhold', FOX.text.hold, r.x, f.top + 0.9, r.z, { size: 24, color: CREAM, life: 0.9 }); }
      const breath = u < 0.72 ? u / 0.72 : (1 - u) / 0.28, puff = (breath * (1 - f.held) + f.held * (1 + 0.12 * Math.sin(t * 42))) * k;
      if (!near && f.u > u) K.fx.burst('smoke', r.x + f.dx * 0.6, y + f.top * 0.7, r.z + f.dz * 0.6, 2, SMOKE, 0.5);
      f.u = u;
      const age = clock - (f.born ??= clock), pop = age < 0.25 ? 0.4 + 2.9 * age : Math.max(1, 1.13 - (age - 0.25) * 0.8), shot = Math.max(0, 1 - (clock - f.fired) / 0.25) ** 2;
      const root = f.rig.root;
      root.position.set(r.x, y, r.z);
      root.scale.set(f.grow * pop * (1 + 0.1 * puff + 0.1 * shot), f.grow * pop * (1 + 0.05 * puff - 0.14 * shot), f.grow * pop * (1 + 0.1 * puff + 0.1 * shot));
      if (r.aim) f.yaw += Math.atan2(Math.sin(Math.atan2(r.aim.x - r.x, r.aim.z - r.z) - f.yaw), Math.cos(Math.atan2(r.aim.x - r.x, r.aim.z - r.z) - f.yaw)) * (1 - Math.exp(-dt * 12));
      Object.assign(f.p, { yaw: f.yaw, fireT: clock - f.fired, active: !!r.aim, t });
      f.rig.update(dt, f.p);
      K.batches.sync(f.rec);
      // Far off it cannot keep the tail still; near him it stands up like a broom.
      const wag = (0.42 * Math.sin(t * 5.2) * (1 - f.held) + 0.05 * Math.sin(t * 40) * f.held) * k, twitch = r.next < FOX.twitch ? Math.sin(t * 46) * 0.3 * k : 0;
      const size = TAIL * f.grow * pop, ears = EARS * f.grow, out = 0.8 * f.grow;
      K.prop('fox_tail', r.x + f.dx * out, y, r.z + f.dz * out, size, size * (1 + 0.12 * f.held), size, Math.atan2(-f.dx, -f.dz) + wag, 0, wag * 0.7);
      K.prop('fox_ears', r.x, y + f.top * pop * (1 + 0.05 * puff) - 0.1, r.z + 0.1, ears, ears * (1 - 0.35 * f.held), ears, 0, 0.1 - 0.5 * f.held, twitch);
      K.numbers.stage(r.x + f.dx * out, r.z + f.dz * out, 2.6, 0.15);   // (no amount over the tail: it is what is looked for)
      K.fx.mark(r.x + f.dx * out * 1.25, y + 0.04, r.z + f.dz * out * 1.25, 0.55 * f.grow, 0x33213c, 0.35, 0);
    } else if (r.state === 'hop' && clock > (this.puffAt ?? 0)) { this.puffAt = clock + 0.06; K.fx.burst('smoke', r.x, K.ground(r.x, r.z) + 0.4, r.z, 1, SMOKE, 0.5); }
    for (const [id, f] of this.fakes) {
      if (rows.some(r => r.id === id && r.state === 'fake')) continue;
      // Caught: the tower goes flat like a tent.
      const u = (clock - (f.end ??= clock)) / FLAT;
      if (u >= 1 || u < 0) { K.batches.remove(f.rec); this.fakes.delete(id); continue; }
      f.rig.root.scale.set(f.grow * (1 + 0.5 * u), f.grow * (1 - u) ** 2 + 0.01, f.grow * (1 + 0.5 * u));
      K.batches.sync(f.rec);
    }
    for (let i = this.tufts.length - 1; i >= 0; i--) {
      const q = this.tufts[i], u = (q.t += dt) / FLIGHT;
      if (u < 1) { K.prop('fox_fluff', q.ax + (q.bx - q.ax) * u, q.ay + (q.by - q.ay) * u + 1.2 * Math.sin(Math.PI * u), q.az + (q.bz - q.az) * u, 1.5, 1.5, 1.5, t * 20, t * 14); continue; }
      this.tufts.splice(i, 1);
      K.fx.burst('feather', q.bx, q.by + 0.2, q.bz, 6, ORANGE, 1.8);
      if (q.tower === undefined) { K.fx.ring(q.bx, q.bz, FOX.splash, 0xffe2a8, 0.3); continue; }
      this.caught.set(q.tower, 1);
      K.say('sneeze' + q.tower, FOX.text.sneeze, q.bx, 3.1, q.bz, { size: 30, color: '#ffd9b0', life: 1 });
      q.also.forEach((id, i) => this.later.push({ id, t: 0.18 + 0.13 * i }));
    }
    // A sneeze is catching: one tower after the other.
    for (let i = this.later.length - 1; i >= 0; i--) {
      const q = this.later[i];
      if ((q.t -= dt) > 0) continue;
      this.later.splice(i, 1);
      const w = s.towers.find(o => o.id === q.id);
      if (w && w.stunned > 0) { K.say('sneeze' + q.id, FOX.text.sneeze, w.x, 3, w.z, { size: 22, color: '#ffd9b0', life: 0.8 }); K.fx.burst('feather', w.x, K.ground(w.x, w.z) + 2.2, w.z, 4, ORANGE, 1.6); }
    }
    // The tuft sits on a sneezing tower until it is awake again.
    for (const id of this.caught.keys()) {
      const w = s.towers.find(o => o.id === id);
      if (!w || !(w.stunned > 0)) { this.caught.delete(id); continue; }
      K.prop('fox_fluff', w.x, K.ground(w.x, w.z) + 2.5 + 0.1 * Math.abs(Math.sin(t * 9 + id)) * k, w.z + 0.35, 1.7, 1.7, 1.7, 0.4 * Math.sin(t * 9 + id) * k);
    }
  }
}
