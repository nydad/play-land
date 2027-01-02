import * as THREE from 'three';
import { sampleRoute } from '../sim/world.js';
import { place } from './instances.js';

// 6.0.0 흙먼지 떼, seen (data/v6/dust.js DUST; owner: THREAT; docs/V6.md section 13): each ball of a horde is one rolling lump of cloud with ears and tails
// bobbing out of it (the bodies themselves are view/enemies.js's: it draws one in four of a dusty ball). The lumps are solid, like the woods' crowns, so the
// ink line goes round them and nobody shines through; the soft clouds are only the wake and the burst. What hits it makes one pale puff; when it bursts
// the lumps fly apart and everybody in it tumbles out. One instanced layer of its own, drawn only while there is dust (one draw call), and the
// layers that exist for the rest; no light, no new colour of the field.
const TAU = Math.PI * 2, rand = Math.random;
const DUST = 0xdcb983, LIGHT = 0xeed6a8, SHADE = 0xbb9059, SHADOW = 0x33213c;
// puffs: lumps of one ball by the phone's rung (full, economy, crowded), for the whole field at most `most`. half, high: metres from the road's middle to the
// ball's side, and up to its top. fly: seconds the lumps take to fall apart. shots: pale puffs of stopped shots a frame.
export const DUST_FX = Object.freeze({ puffs: [22, 13, 8], most: [72, 42, 22], half: 1.05, high: 2.3, fly: 0.42, ring: 2.9, shots: 5 });
const part = (i, k) => { const v = (i + 1) * k; return v - Math.floor(v); };

export class DustFx {
  constructor({ fx, terrain, numbers, feel, camera, enemies, village, calm }) {
    Object.assign(this, { fx, terrain, numbers, feel, camera, enemies, village, calm });
    this.balls = new Map();
    this.lumps = [];
    this.freeLumps = [];
    this.at = {};
    const own = r => fx.layers.own(r);
    this.solid = fx.layers.layer('dustLumps', own(new THREE.SphereGeometry(1, 10, 7)), own(new THREE.MeshStandardMaterial({ roughness: 1 })), 64);
    this.reset();
  }
  // A new run, a retry, a stage's start, a load.
  reset() {
    this.balls.clear();
    this.freeLumps.push(...this.lumps);
    this.lumps.length = 0;
    this.stopped = 0; this.carry = 0; this.cough = 0;
  }
  get rung() { return this.fx.crowded ? 2 : this.fx.economy ? 1 : 0; }
  // `dustOpen` { id, by, n, k, x, z }: a ball bursts where the sim says, as big as the crowd that was in it.
  event(e, s, clock) {
    if (e.type !== 'dustOpen') return;
    const horde = s.hordes?.find(h => h.id === e.id), key = horde && horde.wave + '/' + horde.pathId + '/' + horde.enemy + '/' + (e.k + 1), ball = this.balls.get(key), fx = this.fx;
    const y = this.terrain.height(e.x, e.z), k = Math.min(1, e.n / 30), wet = e.by === 'water', honey = e.by === 'pot';
    if (ball) { this.enemies.tumble(ball.ids); this.balls.delete(key); }
    const n = Math.round(DUST_FX.puffs[this.rung] * (0.5 + 0.5 * k)), L = ball ? ball.long / 2 + 0.5 : 1.4;
    const ux = ball?.ux ?? 0, uz = ball?.uz ?? 1;
    for (let i = 0; i < n; i++) {
      const b = this.freeLumps.pop() ?? {}, a = TAU * part(i, 0.618034), r = 0.45 + 0.55 * part(i, 0.7548777), u = Math.cos(a) * r * L, v = Math.sin(a) * r * DUST_FX.half;
      b.x = e.x + u * ux + v * uz; b.z = e.z + u * uz - v * ux; b.y = y + 0.35 + 1.1 * part(i, 0.5698403);
      const speed = this.calm ? 0 : 3.4 + 3 * part(i, 0.354);
      b.vx = Math.cos(a) * speed; b.vz = Math.sin(a) * speed; b.vy = this.calm ? 0.3 : 1.2 + 1.8 * part(i, 0.2931);
      b.size = 0.5 + 0.34 * part(i, 0.43016); b.tint = i % 3 ? LIGHT : DUST; b.age = 0; b.soft = this.calm || i % 2 === 0; b.life = DUST_FX.fly * (0.8 + 0.6 * part(i, 0.8191));
      this.lumps.push(b);
    }
    if (wet) fx.burst('drop', e.x, y + 0.8, e.z, 16, 0x8fd8f5, 3.4, true);
    else if (honey) fx.burst('drop', e.x, y + 0.8, e.z, 14, 0xf0a52a, 3.2, true);
    if (this.calm) return;
    fx.ring(e.x, e.z, DUST_FX.ring * (0.7 + 0.4 * k), LIGHT, 0.36, 0.8, y + 0.08);
    fx.transient('wave', e.x, y + 0.086, e.z, 3.2 + 1.6 * k, 0xffedc0, 0.34, 0.74);
    fx.burst('chip', e.x, y + 0.4, e.z, 6 + Math.round(8 * k), 0x9c7048, 3.4, true);
    fx.burst('leaf', e.x, y + 0.6, e.z, 3 + Math.round(5 * k), 0xf0a244, 3);
    this.feel.bump(0.14 + 0.16 * k);
    if (!e.k) this.feel.hitStop(0.05);   // the herd's first burst is a blow of its own
  }
  // A shot stopped by the dust (the hit event's `dust`): one pale puff where it went in, no number.
  stop(x, y, z) {
    if (this.stopped >= DUST_FX.shots) return;
    this.stopped++;
    const a = rand() * TAU, fx = this.fx;
    fx.particle('dust', x + 0.3 * Math.cos(a), y + 0.5 + 0.5 * rand(), z + 0.3 * Math.sin(a) + 0.5, 0.7 * Math.cos(a), 1.3, 0.7 * Math.sin(a), 0xfff8e8, 0.4, 0.45, -0.5, true);
    if (this.rung < 2 && rand() < 0.5) fx.particle('chip', x, y + 0.9, z + 0.4, 2 * Math.cos(a), 2.6, 2 * Math.sin(a), SHADE, 0.09, 0.4, 9);
  }
  // Every frame, after the bodies, the crowd and the cards. source: the sim handle (main.js), or null.
  update(s, dt, routes, clock, source) {
    this.stopped = 0;
    for (const b of this.balls.values()) { b.n = 0; b.ids.length = 0; b.lo = Infinity; b.hi = -Infinity; }
    for (const e of s.enemies) if (e.dusty) {
      // (By kind too: from stage 8 on the mice and the 전투개미 behind them run down one road, each in a cloud of its own.)
      const key = e.wave + '/' + e.pathId + '/' + e.type + '/' + e.dusty;
      let b = this.balls.get(key);
      if (!b) this.balls.set(key, b = { n: 0, ids: [], lo: Infinity, hi: -Infinity, pathId: e.pathId, long: 0.5, age: 0, ux: 0, uz: 1, puff: 0 });
      b.n++; b.ids.push(e.id);
      if (e.d < b.lo) b.lo = e.d;
      if (e.d > b.hi) b.hi = e.d;
    }
    let room = DUST_FX.most[this.rung];
    for (const [key, b] of this.balls) {
      const route = routes.get(b.pathId);
      if (!b.n || !route) { this.balls.delete(key); continue; }
      room -= this.roll(b, route, dt, clock, Math.min(room, DUST_FX.puffs[this.rung]));
    }
    let keep = 0;
    for (const b of this.lumps) {
      b.age += dt;
      const k = b.age / b.life;
      if (k >= 1) { this.freeLumps.push(b); continue; }
      const drag = Math.exp(-dt * 4);
      b.vx *= drag; b.vz *= drag;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      // (A lump flies out solid and shrinks; the soft half of them swells and fades.)
      if (b.soft) this.fx.cloud(b.x, b.y, b.z, b.size * (1.1 + 1.2 * k), b.tint, 0.85 * (1 - k * k));
      else { const q = b.size * 0.75 * (1 - k * k); this.solid.add(place(b.x, b.y, b.z, q, q, q), b.tint); }
      this.lumps[keep++] = b;
    }
    this.lumps.length = keep;
  }
  // One ball: its lumps go round like a wheel's rim as it runs, a dust wake behind it, the grass spitting at its sides. Returns the lumps it drew.
  roll(b, route, dt, clock, count) {
    const fx = this.fx, at = this.at, mid = (b.lo + b.hi) / 2, motion = this.feel.motion;
    b.age += dt;
    b.long += (Math.min(5, b.hi - b.lo) - b.long) * (1 - Math.exp(-dt * 6));
    sampleRoute(route, mid, at);
    const ux = Math.sin(at.yaw), uz = Math.cos(at.yaw), x = at.x, z = at.z, y = this.terrain.height(x, z);
    b.ux = ux; b.uz = uz; b.x = x; b.z = z;
    if (!this.fx.cameraFollow.project(x, 1, z).onScreen && Math.abs(fx.cameraFollow.screenPoint.x - fx.cameraFollow.w / 2) > fx.cameraFollow.w) return 0;
    const grow = Math.min(1, 0.45 + 0.55 * Math.min(b.age / 0.5, b.n / 14)), L = b.long / 2 + 0.55, H = DUST_FX.high * grow, W = DUST_FX.half * grow;
    fx.mark(x, y + 0.036, z, 1.5 * grow + 0.25 * b.long, SHADOW, 0.34, 0);
    const turn = mid / 0.95;
    for (let i = 0; i < count; i++) {
      const lat = 2 * part(i, 0.618034) - 1, w = Math.sqrt(1 - 0.72 * lat * lat), a = TAU * part(i, 0.7548777) - turn;
      const u = Math.cos(a) * w * L, v = lat * W, h = 0.42 + (H - 0.95) * (0.5 + 0.5 * Math.sin(a) * w) + 0.07 * Math.sin(clock * 9 + i * 2.1) * motion;
      const size = (0.38 + 0.36 * part(i, 0.43016)) * (1 + 0.1 * Math.sin(clock * 11 + i * 2.7) * motion) * grow * (count < 10 ? 1.45 : count < 16 ? 1.2 : 1);
      // On a bend every lump follows the road.
      sampleRoute(route, Math.max(0, mid + u), at);
      const cx = at.x + v * Math.cos(at.yaw), cz = at.z - v * Math.sin(at.yaw);
      this.solid.add(place(cx, y + h, cz, size, size * 0.9, size, a), h < 0.85 ? SHADE : h > 1.35 || i % 3 === 0 ? LIGHT : DUST);
    }
    b.puff -= dt * motion;
    if (b.puff <= 0 && dt > 0) {
      b.puff = [0.05, 0.09, 0.2][this.rung];
      const side = rand() < 0.5 ? -1 : 1, back = L * (0.4 + 0.7 * rand());
      fx.particle('dust', x - ux * back + side * uz * W * 0.9, y + 0.25, z - uz * back - side * ux * W * 0.9, -1.2 * ux + side * uz, 0.9 + 0.5 * rand(), -1.2 * uz - side * ux,
        rand() < 0.5 ? DUST : LIGHT, 0.5 + 0.28 * rand(), 0.8, -0.4);
      if (rand() < 0.6) fx.particle('chip', x + ux * L + side * uz * W, y + 0.15, z + uz * L - side * ux * W, 1.6 * ux + 1.8 * side * uz, 2.2 + 1.4 * rand(), 1.6 * uz - 1.8 * side * ux, 0x9c7048, 0.09, 0.45, 9);
    }
    return count;
  }
}
