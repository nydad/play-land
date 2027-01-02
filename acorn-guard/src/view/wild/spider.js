// 6.0.0 왕거미와 새끼 거미 on the field (ANIMALS.md section 3, 모습): her shadow, the thread she kicks on, the rope that lags behind his hand, the row of them that hangs on it, the silk on whoever she touched.
import { SPIDER } from '../../data/v6/wild/spider.js';
import { Matrix4 } from 'three';
import { between, place } from '../instances.js';
import { ICE_POSES } from './ice.js';

const body = new Matrix4(), leg = new Matrix4();
const SIZE = 1.6, NODES = 9, GOLD = '#ffe066', CREAM = '#fff6cf', SILK = 0xfffdf4, TIGHT = 0xff9a7a, INK = 0x4c3580;
// (A body with a trick leaves the crowd's lanes and its small size there with them: view/crowd-lanes.js MARCH art.)
const SMALL = { ant: 0.8, mouse: 0.72 };
const little = (e, p) => { const k = SMALL[e.type] ?? 1; p.sx *= k; p.sy *= k; p.sz *= k; };
export const SPIDER_POSES = {
  // On her thread and on his rope the layer below draws her: her legs have to move.
  thread(e, p) { p.sx = p.sy = p.sz = 0; },
  swing(e, p) { p.sx = p.sy = p.sz = 0; },
  // On her back, face to the camera, all eight legs in the air.
  dizzy(e, p, t, k) { p.y += 0.92 * p.sy; p.rz = Math.PI + 0.2 * Math.sin(t * 8 + e.id) * k; p.rx = -0.25; p.yaw = 0.5 * Math.sin(t * 2.3) * k; },
  slide(e, p, t, k) { p.rx = 1.3; p.rz = 0.5 * Math.sin(t * 17 + e.id) * k; },
  chase(e, p, t, k) { if (e.back) p.yaw += Math.PI; p.y += 0.16 * Math.abs(Math.sin(t * 15 + e.id)) * k; p.rx = 0.14; },
  huddle(e, p, t, k) { p.yaw = e.id * 2.39996 + Math.PI; p.y += 0.3 * Math.abs(Math.sin(t * 8 + e.id * 1.7)) * k; },
  strung(e, p, t, k) { little(e, p); p.y += 0.16; p.rz = Math.PI / 2 + 0.5 * Math.sin(t * 13 + e.id * 1.9) * k; p.rx = 0.5 * Math.sin(t * 9 + e.id) * k; },
  fling(e, p, t, k) { little(e, p); p.rx = (t * 12 + e.id) % 6.283 * k; },
  ...ICE_POSES,   // (view/wild/poses.js has no door of its own for the ice: the two live in one package)
};
export class SpiderFx {
  constructor(kit) { this.kit = kit; this.reset(); }
  reset() { this.wraps = new Map(); this.ropes = new Map(); this.called = -9; this.next = 0; }
  event(e, s, clock) {
    const T = SPIDER.text, K = this.kit, y = K.ground(e.x ?? 0, e.z ?? 0);
    if (e.type === 'threadWarn') K.fx.ring(e.x, e.z, 2.4, SILK, 0.7, 0.9);
    else if (e.type === 'threadDown') K.feel.bump(0.2);
    else if (e.type === 'threadSnatch') {
      // (Over his head and clear of her: what is to be seen swings behind him.)
      K.say('thread', T.snatch, e.x, 4.4, e.z, { size: 40, color: GOLD, life: 0.8 });
      K.feel.hitStop(0.07); K.feel.bump(0.4); K.fx.ring(e.x, e.z, 2, SILK, 0.35); K.fx.burst('star', e.x, y + 1, e.z, 8, 0xfff0a8, 2.2);
      if (e.out >= 4) this.called = clock + 0.9;   // (after his own word)
    } else if (e.type === 'threadWhirl') {
      K.say('thread', T.sling, e.x, 4, e.z, { size: 46, color: GOLD, life: 1 });
      K.feel.bump(0.35); K.fx.ring(e.x, e.z, SPIDER.drag.rope + SPIDER.whirl.r, SILK, 0.5, 0.9); K.numbers.stage(e.x, e.z, 6, 0.7, 1.1);
    } else if (e.type === 'threadSling') {
      K.feel.bump(Math.min(0.9, 0.4 + e.mown * 0.01)); K.fx.ring(s.hero.x, s.hero.z, SPIDER.drag.rope + SPIDER.whirl.r, 0xffe2a8, 0.4); K.fx.burst('star', e.x, y + 0.7, e.z, 8, 0xfff0a8, 2.6);
    } else if (e.type === 'tangle') { this.wraps.set(e.id, SPIDER.drag.tangle); if (e.n % 4 === 1) K.fx.burst('feather', e.x, y + 0.4, e.z, 2, SILK, 1.1); }
    else if (e.type === 'threadEnd') {
      K.feel.bump(e.flung >= 8 ? 0.7 : 0.45); K.fx.ring(e.x, e.z, 2.6, 0xffe2a8, 0.4); K.fx.burst('smoke', e.x, y + 0.2, e.z, 7, 0xe9d8bf, 1.8);
      K.say('thread', T.dizzy, e.x, 2.1, e.z, { size: 26, color: '#e6d8ff', life: 1.5 });
      // (Everybody the throw has bowled over, the round and the flight.)
      if (e.flung >= 5) K.say('threadn', e.flung + T.count, s.hero.x, 3.4, s.hero.z, { size: 30 + Math.min(16, e.flung * 0.25), color: GOLD, life: 1.3 });
    } else if (e.type === 'threadWalk') K.say('thread', T.walk, e.x, 2.1, e.z, { size: 26, color: '#e6d8ff', life: 1.2 });
    else if (e.type === 'threadGone') K.fx.burst('feather', e.x, y + 1.2, e.z, 6, SILK, 1.4);
  }
  // A line of silk from one point to the next.
  // ink: over a dark line that is a little wider, so that it reads on a crowd.
  line(ax, ay, az, bx, by, bz, r, tint, ink = false) {
    if (ink) this.kit.matrix('thread', between(ax, ay - 0.05, az - 0.05, bx, by - 0.05, bz - 0.05, r + 0.045), INK);
    this.kit.matrix('thread', between(ax, ay, az, bx, by, bz, r), tint);
  }
  // Her, wherever she is not walking: back half up on the thread, or bottom first behind him with her mouth open.
  her(x, y, z, yaw, rx, rz, t, eek, wild) {
    const K = this.kit, k = K.calm ? 0.4 : 1;
    body.copy(place(x, y, z, SIZE, SIZE, SIZE, yaw, rx, rz));
    K.matrix(eek ? 'spider_eek' : 'spider_trunk', leg.multiplyMatrices(body, place(0, -0.5, 0)));
    // Eight legs about her middle, each to its own beat.
    const beat = wild ? 19 : 8;
    for (let i = 0; i < 8; i++) {
      const a = (i < 4 ? 1 : -1) * (0.35 + 0.78 * (i % 4)) - Math.PI / 2;
      K.matrix('spider_leg', leg.multiplyMatrices(body, place(0, 0, 0, 1, 1, 1, a + 0.14 * Math.sin(t * beat * 0.6 + i) * k, 0, (wild ? 0.25 : 0) + 0.5 * Math.sin(t * beat + i * 2.1) * k)));
    }
  }
  rope(r, h, dt, t) {
    const K = this.kit, hand = K.ground(h.x, h.z) + 1.05, end = K.ground(r.mx, r.mz) + 0.6;
    let n = this.ropes.get(r.id);
    if (!n) { n = []; for (let i = 0; i < NODES; i++) { const u = i / (NODES - 1); n.push({ x: h.x + (r.mx - h.x) * u, y: hand + (end - hand) * u, z: h.z + (r.mz - h.z) * u, px: 0, py: 0, pz: 0 }); } for (const q of n) { q.px = q.x; q.py = q.y; q.pz = q.z; } this.ropes.set(r.id, n); }
    // (Whirled, it is taut: one straight line.)
    if (r.state === 'whirl') for (let i = 0; i < NODES; i++) { const u = i / (NODES - 1), q = n[i]; q.px = q.x = h.x + (r.mx - h.x) * u; q.py = q.y = hand + (end - hand) * u; q.pz = q.z = h.z + (r.mz - h.z) * u; }
    const steps = r.state === 'whirl' ? 0 : Math.min(3, Math.max(1, Math.round(dt * 90))), seg = SPIDER.drag.rope * 1.06 / (NODES - 1);
    for (let it = 0; it < steps && dt > 0; it++) {
      for (let i = 1; i < NODES - 1; i++) {
        const q = n[i], vx = (q.x - q.px) * 0.94, vy = (q.y - q.py) * 0.94, vz = (q.z - q.pz) * 0.94;
        q.px = q.x; q.py = q.y; q.pz = q.z;
        q.x += vx; q.y = Math.max(K.ground(q.x, q.z) + 0.1, q.y + vy - 0.003); q.z += vz;
      }
      const a = n[0], b = n[NODES - 1];
      a.x = h.x; a.y = hand; a.z = h.z; b.x = r.mx; b.y = end; b.z = r.mz;
      for (let c = 0; c < 4; c++) for (let i = 1; i < NODES; i++) {
        const p = n[i - 1], q = n[i], dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
        const f = (l - seg) / l * (i === 1 || i === NODES - 1 ? 1 : 0.5);
        if (i > 1) { p.x += dx * f; p.y += dy * f; p.z += dz * f; }
        if (i < NODES - 1) { q.x -= dx * f; q.y -= dy * f; q.z -= dz * f; }
      }
    }
    // (In its last second it turns red and trembles: it is going to give.)
    const end1 = r.state === 'drag' && r.left * SPIDER.drag.time < 1.1, tint = end1 && Math.sin(t * 26) > 0 ? TIGHT : SILK;
    for (let i = 1; i < NODES; i++) this.line(n[i - 1].x, n[i - 1].y, n[i - 1].z, n[i].x, n[i].y, n[i].z, 0.085, tint, true);
  }
  update(rows, s, dt, routes, clock) {
    const K = this.kit, h = s.hero, t = K.clock, T = SPIDER.text, k = K.calm ? 0.4 : 1;
    for (const r of rows) {
      const y = K.ground(r.x, r.z);
      if (r.state === 'warn' || r.state === 'hang') {
        const u = r.state === 'warn' ? Math.min(1, r.t / SPIDER.warn) : 1;
        K.fx.mark(r.x, y + 0.05, r.z, 0.5 + 0.7 * u, 0x140d1c, 0.15 + 0.35 * u, 0);
        // She dips a little each time one of the young lets go, and sways on her thread.
        // (All of them down, she looks about her; about to come down herself, she wriggles.)
        const bob = r.state === 'hang' ? (r.fidget ? 0.3 * Math.abs(Math.sin(t * 9)) * k : r.out < r.of ? 0.16 * Math.exp(-5 * ((r.t - 0.6 + 10) % SPIDER.every)) : 0) + 0.35 * Math.exp(-4 * r.t) * Math.cos(r.t * 14) : 0;
        const sx = 0.16 * Math.sin(t * 1.9) * k, sz = 0.1 * Math.cos(t * 1.4) * k, hy = y + r.y - bob;
        // Upside down, her big face to the camera.
        this.her(r.x + sx, hy, r.z + sz, 0.45 * Math.sin(t * 1.1) * k, -0.75 + 0.1 * Math.sin(t * 3) * k, Math.PI + 0.16 * Math.sin(t * 2.2) * k, t, false, r.state === 'warn' || r.fidget);
        this.line(r.x + sx, hy + 0.4, r.z + sz - 0.5, r.x, y + 15, r.z - 0.4, 0.055, SILK);
        if (r.state === 'hang') {
          // The loose end that hangs down to the road is what he runs through.
          this.line(r.x + sx, hy - 0.4, r.z + sz, r.x + 0.1 * Math.sin(t * 5) * k, y + 0.18, r.z + 0.08 * Math.cos(t * 4) * k, 0.045, SILK);
          K.prop('thread_knot', r.x + 0.1 * Math.sin(t * 5) * k, y + 0.16, r.z + 0.08 * Math.cos(t * 4) * k, 1.5, 1.5, 1.5, t * 2);
          K.fx.mark(r.x, y + 0.06, r.z, SPIDER.snatch.r * (1 + 0.1 * Math.sin(t * 6) * k), SILK, 0.85, 0.82);
          K.numbers.tag(T.hint, r.x, y + 0.9, r.z + 1.1, 23, CREAM, 1);
        }
        continue;
      }
      const gy = K.ground(r.mx, r.mz);
      if (r.state === 'drag' || r.state === 'whirl') {
        K.numbers.stage(r.mx, r.mz, 4.5, 0.15);
        this.rope(r, h, dt, t);
        const yaw = Math.atan2(r.mx - h.x, r.mz - h.z), hop = 0.18 * Math.abs(Math.sin(t * 11)) * k;
        this.her(r.mx, gy + 0.62 + hop, r.mz, yaw + 0.3 * Math.sin(t * 7) * k, -0.5, 0.35 * Math.sin(t * 9) * k, t, true, true);
        K.fx.mark(r.mx, gy + 0.05, r.mz, 0.85, 0x33213c, 0.4, 0);
        // Those on her rope, from one to the next.
        let ax = r.mx, ay = gy + 0.5, az = r.mz;
        if (r.strung) for (const e of s.enemies) if (e.trick === 'strung') { const by = K.ground(e.x, e.z) + 0.3; this.line(ax, ay, az, e.x, by, e.z, 0.035, SILK); K.prop('silk_wrap', e.x, by, e.z, 0.3, 0.26, 0.3, t * 6 + e.id, 0.6); ax = e.x; ay = by; az = e.z; }
        // (His word has the stage first, then the count climbs.)
        if (r.state === 'drag' && r.t > 0.8 && r.hits >= 3) K.numbers.tag(r.hits + T.count, h.x, K.ground(h.x, h.z) + 3.6, h.z, 26 + Math.min(20, r.hits * 0.5), GOLD, 1);
        if (r.state === 'whirl') K.fx.burst('smoke', r.mx, gy + 0.2, r.mz, 1, 0xfff3dc, 0.9);
        if (r.v > 5 && clock > this.next) { this.next = clock + 0.07; K.fx.burst('smoke', r.mx, gy + 0.12, r.mz, 1, 0xe9d8bf, 0.5); }
      } else {
        this.ropes.delete(r.id);
        const spin = t * 21;
        this.her(r.mx, gy + 0.7 + 0.5 * Math.sin(Math.min(1, r.t * 15 / SPIDER.sling.run) * Math.PI), r.mz, Math.atan2(r.mx - h.x, r.mz - h.z), spin, 0, t, true, true);
        K.fx.mark(r.mx, gy + 0.05, r.mz, 0.95, 0x33213c, 0.4, 0);
        if (clock > this.next) { this.next = clock + 0.03; K.fx.burst('smoke', r.mx, gy + 0.3, r.mz, 1, 0xfff3dc, 0.6); }
      }
    }
    // The young one that has come furthest calls after her.
    if (clock > this.called && clock - this.called < 1.3) {
      let far = null;
      for (const e of s.enemies) if (e.trick === 'chase' && (!far || e.d > far.d)) far = e;
      if (far) K.numbers.tag(T.mom, far.x, K.ground(far.x, far.z) + 1.2, far.z, 24, '#e6d8ff', 1);
    }
    if (!rows.length && this.ropes.size) this.ropes.clear();
    for (const [id, left] of this.wraps) {
      const e = left > dt && K.enemies.find(id);
      if (!e || e.hp <= 0 || e.trick) { this.wraps.delete(id); continue; }
      this.wraps.set(id, left - dt);
      const at = K.enemies.shown(e), a = Math.min(1, (SPIDER.drag.tangle - left) * 3);
      K.prop('silk_wrap', at.x, K.ground(at.x, at.z) + 0.24, at.z, 0.3, 0.24 + 0.1 * (1 - a), 0.3, e.id + 7 * (1 - a), 0.4);
    }
  }
}
