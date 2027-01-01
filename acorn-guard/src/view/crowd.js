import { place } from './instances.js';
import { CROWD_FX } from './crowd-look.js';
import { DANGER, barnDanger, biteSize } from './danger.js';
import { FEEL } from './feel.js';

// 6.0.0 대량 몬스터를 죽이는 재미 (the owner): what a mass looks like from the far end of its road to the last pop, in 4.0.0's own bright toy pieces:
//   the burrow rumbles and smokes before it, the crowd walks in its own dust, the falls ripple out from the blast, one '×N!' counts them (view/numbers.js),
//   and the acorns of a sweep fly up and into the leader's cheeks. Everything is a mark, a cloud, a particle or a flying acorn of view/effects.js's
//   layers (no draw call of its own) and the lists are pooled.
const TAU = Math.PI * 2, rand = Math.random;
const DUST = 0xe2cba0, DUST_LIGHT = 0xf3e6c8, GOLD = 0xffcf45, CREAM = 0xfff0b8, WARN = 0xff8a5c;

export class CrowdFx {
  constructor({ fx, terrain, numbers, feel, camera, enemies, village, calm }) {
    Object.assign(this, { fx, terrain, numbers, feel, camera, enemies, village, calm });
    this.warns = [];
    this.falls = [];
    this.free = [];
    this.spots = Array.from({ length: 24 }, () => ({ x: 0, z: 0 }));
    this.acorns = [];
    this.freeAcorns = [];
    this.near = { on: false };
    this.first = { x: 0, z: 0, t: -1 };   // the first fall of a frame: the chain runs out from it
    this.reset();
  }
  reset() {
    this.warns.length = 0;
    this.free.push(...this.falls);
    this.falls.length = 0;
    this.freeAcorns.push(...this.acorns);
    this.acorns.length = 0;
    this.n = this.peak = this.tier = 0;
    this.spotAt = 0; this.spotCount = 0;
    this.carry = 0; this.shakeT = 0; this.beat = 0; this.t = 0; this.lastRise = -9; this.lastStop = -9;
    this.spent = false;
    this.first.t = -1;
    this.near.on = false;
  }
  // Whether the running count says this many falls itself (the small ×N word of view/index.js keeps quiet then).
  says(count) { return this.peak > 0 || this.n >= CROWD_FX.show || count >= CROWD_FX.show; }
  ground(x, z) { return this.terrain.height(x, z); }
  // ---- the crowd's coming ----
  warn(e, mouth) {
    if (!mouth) return;
    this.warns.push({ x: mouth[0], z: mouth[1], left: e.in, total: Math.max(0.1, e.in), count: e.count });
    this.fx.ring(mouth[0], mouth[1], 4.2, WARN, 0.8, 0.84, this.ground(mouth[0], mouth[1]) + 0.08);
  }
  start(e) {
    for (let i = this.warns.length - 1; i >= 0; i--) if ((this.warns[i].x - e.x) ** 2 + (this.warns[i].z - e.z) ** 2 < 36) this.warns.splice(i, 1);
    const y = this.ground(e.x, e.z);
    this.fx.burst('dust', e.x, y + 0.35, e.z, 16, DUST, 2.8, true);
    this.fx.burst('chip', e.x, y + 0.3, e.z, 8, 0x9c7048, 2.8);
    this.fx.ring(e.x, e.z, 5, DUST_LIGHT, 0.7, 0.78, y + 0.08);
    this.feel.bump(0.3);
  }
  // ---- the falls ----
  // A body of a run fell at e: it joins the sweep. Returns how long its pop should wait (a knot felled at once goes off as a chain from the blast).
  fell(e, clock) {
    this.spots[this.spotAt].x = e.x; this.spots[this.spotAt].z = e.z;
    this.spotAt = (this.spotAt + 1) % this.spots.length;
    this.spotCount = Math.min(this.spots.length, this.spotCount + 1);
    const row = this.falls.at(-1);
    if (row && row.t === this.t) row.n++;
    else { const r = this.free.pop() ?? {}; r.t = this.t; r.n = 1; this.falls.push(r); }
    this.n++;
    if (this.calm) return 0;
    const from = this.first;
    if (from.t !== clock) { from.x = e.x; from.z = e.z; from.t = clock; return 0; }
    return Math.min(CROWD_FX.most, CROWD_FX.ripple * Math.hypot(e.x - from.x, e.z - from.z) * (0.7 + 0.6 * rand()));
  }
  // The sim's own count passed a tier (event `sweep`): the field rings, the camera leans in, acorns fly.
  sweep(e, hero) {
    const k = Math.min(3, e.tier) - 1, y = this.ground(e.x, e.z), fx = this.fx;
    fx.ring(e.x, e.z, 3.4 + 1.5 * k, GOLD, 0.6, 0.8, y + 0.08);
    fx.ring(e.x, e.z, 2.1 + k, CREAM, 0.42, 0.7, y + 0.082);
    fx.sparkles(e.x, y + 0.9, e.z, 10 + 6 * k, 3.2 + 0.7 * k, false, 0.6, true);
    this.hitch(k, e);
    this.shower(k, hero, e);
  }
  // A horde is gone. Swept clean: the best moment of a wave. Otherwise only its dust settles.
  swept(e, hero) {
    if (!e.clean || e.count < 20) return;
    const y = this.ground(e.x, e.z), fx = this.fx;
    for (let i = 0; i < 3; i++) fx.ring(e.x, e.z, 3 + 1.9 * i, i % 2 ? CREAM : GOLD, 0.5 + 0.16 * i, 0.8, y + 0.08 + 0.002 * i);
    fx.burst('confetti', e.x, y + 1.2, e.z, 20, 0xffc368, 3.4, true);
    fx.burst('star', e.x, y + 1, e.z, 14, 0xffe27a, 3.2, true);
    this.numbers.sweepAt(e.killed, 3, e.x, y + 1.6, e.z);
    this.peak = Math.max(1, this.peak); this.lastRise = this.t; this.spent = true; this.tier = 3;
    this.hitch(2, e);
    this.shower(3, hero, e);
    this.village.hop();
  }
  hitch(k, at) {
    this.feel.bump(CROWD_FX.bump[k]);
    if (this.calm || this.feel.clock - this.lastStop < FEEL.multiStopGap) return;
    this.lastStop = this.feel.clock;
    this.feel.hitStop(CROWD_FX.stop[k]);
    if (k) this.camera.kick(at.x, at.z, 0.55 * k * this.feel.shake);
  }
  // Acorns hop up from where the last bodies fell and fly to the leader (a show: the acorns he is paid lie on the field as ever).
  shower(k, hero, at) {
    if (this.calm) return;
    const share = this.fx.crowded ? CROWD_FX.crowded : this.fx.economy ? CROWD_FX.cheap : 1, n = Math.round(CROWD_FX.acorns[k] * share);
    for (let i = 0; i < n && this.acorns.length < 72; i++) {
      const p = this.spotCount ? this.spots[(rand() * this.spotCount) | 0] : at, a = rand() * TAU, r = 0.6 + 1.5 * rand(), b = this.freeAcorns.pop() ?? {};
      b.x = p.x; b.z = p.z; b.y = this.ground(p.x, p.z) + 0.4;
      b.vx = Math.cos(a) * r; b.vz = Math.sin(a) * r; b.vy = 5 + 3.4 * rand();
      b.age = -0.012 * i; b.up = 0.5 + 0.18 * rand(); b.home = 0; b.spin = rand() * TAU; b.hero = hero;
      this.acorns.push(b);
    }
  }
  flyAcorns(dt) {
    let keep = 0;
    for (const b of this.acorns) {
      b.age += dt;
      if (b.age < 0) { this.acorns[keep++] = b; continue; }
      if (b.age < b.up) { b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.sx = b.x; b.sy = b.y; b.sz = b.z; }
      else {
        b.home += dt / 0.34;
        const k = Math.min(1, b.home) ** 2, h = b.hero, hy = this.ground(h.x, h.z) + 0.8;
        if (b.home >= 1) {
          this.fx.particle('star', h.x + 0.4 * (rand() - 0.5), hy, h.z + 0.4 * (rand() - 0.5), 1.6 * (rand() - 0.5), 1.6, 1.6 * (rand() - 0.5), 0xffe27a, 0.16, 0.3, 4);
          this.freeAcorns.push(b);
          continue;
        }
        b.x = b.sx + (h.x - b.sx) * k; b.y = b.sy + (hy - b.sy) * k; b.z = b.sz + (h.z - b.sz) * k;
      }
      this.fx.flights.add(place(b.x, Math.max(0.1, b.y), b.z, 1.5, 1.5, 1.5, b.spin + b.age * 7, b.spin + b.age * 9));
      this.acorns[keep++] = b;
    }
    this.acorns.length = keep;
  }
  // ---- the barn ----
  // A leader's bite by its size: what is left of the leader decides how much the barn shakes.
  bite(bite, barn, r) {
    const k = biteSize(bite), y = this.ground(barn.x, barn.z);
    this.fx.burst('chip', barn.x, y + 1.6, barn.z, 5 + 7 * k, 0xb88253, 2 + 0.9 * k, true);
    if (k) this.fx.burst('plank', barn.x, y + 2, barn.z, 3 * k, 0x8a5c3c, 2.6, true);
    for (let i = 0; i <= k; i++) this.fx.ring(barn.x, barn.z, r + 1.1 + 1.3 * i, 0xff4b36, 0.5 + 0.14 * i, 0.84, y + 0.067 + 0.002 * i);
    this.numbers.add('bossBite', bite, barn.x, y + 3.6, barn.z, k > 1 ? 'biteHuge' : k ? 'biteBig' : 'bite', false, 0);
  }
  // s: the state; routes: the board's; clock: the view's. Every frame, before the effects are drawn.
  update(s, dt, routes, clock) {
    const fx = this.fx, motion = this.feel.motion;
    this.t = s.t;
    for (let i = this.warns.length - 1; i >= 0; i--) {
      const w = this.warns[i];
      w.left -= dt;
      if (w.left < -0.6) { this.warns.splice(i, 1); continue; }
      const k = 1 - Math.max(0, w.left) / w.total, y = this.ground(w.x, w.z), pulse = 0.5 + 0.5 * Math.sin(clock * (7 + 7 * k));
      fx.mark(w.x, y + 0.07, w.z, 1.8 + 1.5 * k + 0.2 * pulse, WARN, 0.3 + 0.35 * pulse, 0.8);
      w.puff = (w.puff ?? 0) - dt * (fx.crowded ? 0.4 : 1);
      if (w.puff <= 0) {
        w.puff = 0.16 - 0.09 * k;
        const a = rand() * TAU, r = 0.9 * rand();
        fx.particle('dust', w.x + r * Math.cos(a), y + 0.25, w.z + r * Math.sin(a), 0.7 * Math.cos(a), 1.1 + 1.3 * k, 0.7 * Math.sin(a), DUST, 0.3 + 0.3 * k, 0.7, -0.4, true);
        if (rand() < 0.5) fx.particle('chip', w.x, y + 0.3, w.z, 1.8 * Math.cos(a), 2.4 + 1.6 * k, 1.8 * Math.sin(a), 0x9c7048, 0.12, 0.5, 9);
      }
      if (this.shakeT <= 0) { this.feel.bump(0.12 + 0.12 * k); this.shakeT = 0.12; }
    }
    this.shakeT -= dt;
    this.walk(s, dt);
    this.count(s);
    this.flyAcorns(dt);
    const d = barnDanger(s, routes, this.near);
    // (The HUD lets its site labels step back while the count is up: ui/index.js .ag-sweeping.)
    d.sweep = this.peak > 0;
    if (!d.on) { this.beat = 0; return; }
    // An ordinary crowd at the door: the ground round the barn beats red, harder the more of them there are, and its boards rattle.
    const b = s.barn, y = this.ground(b.x, b.z) + 0.066, r = this.terrain.map.barn.r + 1.2, load = Math.min(1, d.bite / 14);
    const pulse = motion < 1 ? 0.6 : 0.5 + 0.5 * Math.sin(clock * 9);
    fx.mark(b.x, y, b.z, r + 0.35 * pulse, 0xff6a45, 0.35 + 0.35 * pulse + 0.15 * load, 0.86);
    this.beat -= dt;
    if (this.beat <= 0) {
      this.beat = 0.5;
      fx.burst('dust', b.x + (d.x - b.x) * 0.35, y + 0.2, b.z + (d.z - b.z) * 0.35, 3, DUST, 1.4);
      fx.ring(b.x, b.z, r + 1.6, 0xff8a5c, 0.5, 0.88, y + 0.004);
    }
  }
  // The dust a crowd walks in: a few big soft puffs a second from bodies picked along it (its roads: the hordes that are out).
  walk(s, dt) {
    if (!s.hordes?.length || !(dt > 0)) return;
    const fx = this.fx;
    this.carry += dt * (fx.crowded ? 5 : fx.economy ? 10 : 18) * this.feel.motion;
    if (this.carry < 1) return;
    let out = 0;
    for (const h of s.hordes) if (h.state === 'out' && h.alive > 8) out++;
    if (!out) { this.carry = 0; return; }
    const list = s.enemies, n = list.length;
    for (let tries = 0; this.carry >= 1 && tries < 10 && n; tries++) {
      const e = list[(rand() * n) | 0];
      let mine = false;
      for (const h of s.hordes) if (h.state === 'out' && h.enemy === e.type && h.pathId === e.pathId) { mine = true; break; }
      if (!mine || e.boss) continue;
      this.carry--;
      fx.particle('dust', e.x + 0.9 * (rand() - 0.5), this.ground(e.x, e.z) + 0.12, e.z + 0.9 * (rand() - 0.5), 0.5 * (rand() - 0.5), 0.5 + 0.4 * rand(), 0.5 * (rand() - 0.5),
        rand() < 0.5 ? DUST : DUST_LIGHT, 0.34 + 0.2 * rand(), 0.85, -0.25);
    }
    if (this.carry > 2) this.carry = 0;
  }
  // The falls of the last window, as the sim counts a sweep: the number climbs to the window's fullest and stays there, never down.
  count(s) {
    while (this.falls.length && this.t - this.falls[0].t > CROWD_FX.window) { const r = this.falls.shift(); this.n -= r.n; this.free.push(r); }
    if (this.n > this.peak && this.n >= (s.mode === 'endless' ? CROWD_FX.endless : CROWD_FX.show) && !this.spent) {
      this.peak = this.n; this.lastRise = this.t;
      const p = this.spots[(this.spotAt + this.spots.length - 1) % this.spots.length];
      this.tier = 0;
      for (const at of CROWD_FX.tiers) if (this.peak >= at) this.tier++;
      this.numbers.sweepAt(this.peak, this.tier, p.x, this.ground(p.x, p.z) + 1.6, p.z);
    }
    if (this.peak && this.t - this.lastRise > CROWD_FX.hold) { this.numbers.sweepEnd(); this.peak = 0; this.tier = 0; this.spent = true; }
    // A new count waits until the field has been quiet for a moment, so a long stream is not one count after another.
    if (this.spent && !this.peak && this.n < CROWD_FX.show) this.spent = false;
  }
}
