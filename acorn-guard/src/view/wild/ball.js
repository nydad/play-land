// 6.0.0 호박 멘 개미 떼 on the field (ANIMALS.md section 1, 모습): the ball with its weight, the little caller on top of it, whoever it bowls over, its pieces.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { BALL } from '../../data/v6/wild/ball.js';

const TAU = Math.PI * 2, rand = Math.random, m = new Matrix4(), one = new Quaternion(), turn = new Quaternion(), axis = new Vector3(), at = new Vector3(), size = new Vector3();
// step: how fast they march under it (radians a second; a whole step is a PI). ride: how high on their heads it lies. tries: so often the hint hangs over it.
const LOOK = { step: 7.4, ride: 0.44, tries: 2, caller: 1.5, air: 0.5, ring: 3.3, tint: { pumpkin: [0xff9a2e, 0xfff1c4], snow: [0xffffff, 0xcfe2f4], melon: [0xff5d5d, 0x3f9b4a] } };
const near = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r;

// Whom it bowled over and how: id -> { t (s since), side, far, high, turns }. The pose below reads it, the layer keeps it.
const over = new Map();
let march = 0;
export const BALL_POSES = {
  // All sixteen in step, the left and the right by turns: a dip, a push.
  carry(e, p, t, k) { const s = Math.sin(march + (e.id % 2) * Math.PI); p.y += 0.07 * Math.max(0, s) * k; p.sy *= 0.84 + 0.08 * s * k; p.rx = 0.12; p.rz = 0.1 * Math.sin(march) * k; },
  // Up and aside, head over heels, flat on its back with its legs going, and back on its feet.
  bowled(e, p, t, k) {
    const b = over.get(e.id);
    if (!b) return;
    const u = Math.min(1, b.t / LOOK.air), back = Math.min(1, Math.max(0, e.stunned) / 0.22), out = (1 - (1 - u) ** 2) * b.far * back * b.side, spin = u < 1 ? (TAU * b.turns + Math.PI) * u : Math.PI * back;
    p.x += out * Math.cos(e.yaw); p.z -= out * Math.sin(e.yaw);
    p.y += b.high * 4 * u * (1 - u) * k + 0.2 * p.sy * (1 - Math.cos(spin)) + (u >= 1 ? 0.3 * Math.sin(Math.PI * back) * (back < 1 ? 1 : 0) : 0);
    p.rx = spin; p.rz = u < 1 ? 0.4 * b.side * u : 0.22 * Math.sin(t * 24 + e.id) * k;
  },
};

export class BallFx {
  constructor(kit) { this.kit = kit; this.seen = new Map(); this.bits = []; this.flung = new Map(); this.reset(); }
  reset() { this.seen.clear(); this.bits.length = 0; this.flung.clear(); over.clear(); this.kicked = 0; this.trail = 0; }
  // ---- events ----
  event(e, s) {
    const K = this.kit, T = BALL.text, g = this.seen.get(e.id), y = K.ground(e.x, e.z), tint = LOOK.tint[e.skin] ?? LOOK.tint.pumpkin;
    if (e.type === 'ballDrop') {
      K.say('ball', T.drop, e.x, 2.7, e.z, { size: 36, life: 0.7 });
      K.feel.bump(0.45);
      K.fx.ring(e.x, e.z, 2.6, 0xffe2a8, 0.4); K.fx.burst('dust', e.x, y + 0.15, e.z, 14, 0xe2cba0, 2.6, true); K.fx.burst('leaf', e.x, y + 0.3, e.z, 7, 0xffb04a, 2.2);
      if (g) { g.squash = 1; this.toss(g, e.x - 1.9 * Math.sin(g.yaw), e.z - 1.9 * Math.cos(g.yaw), 1.3, 0.5); }
    } else if (e.type === 'ballKick') {
      this.kicked++;
      // (Under the ball, toward the eye: the count of the fallen stands over it.)
      K.say('ball', e.great ? T.great : T.kick, e.x, 0.3, e.z + 2.3, { size: e.great ? 58 : 38, color: '#ffe066', life: e.great ? 0.95 : 0.6 });
      K.feel.bump(e.great ? 0.85 : 0.45); K.feel.hitStop(e.great ? 0.09 : 0.04);
      K.fx.transient('flash', e.x, y + 1, e.z, e.great ? 2.8 : 1.7, 0xfff6d8, 0.14);
      K.fx.burst('star', e.x, y + 1, e.z, e.great ? 16 : 7, 0xffe27a, e.great ? 4 : 2.6, true); K.fx.burst('dust', e.x, y + 0.2, e.z, e.great ? 16 : 8, 0xe2cba0, 3, true);
      if (e.great) { K.fx.transient('wave', e.x, y + 0.084, e.z, 5.2, 0xffe2a6, 0.4, 0.72); if (!K.calm) K.camera.kick(e.x, e.z, 0.9 * K.feel.shake); K.village.hop(); }
      if (g) { g.squash = -1; this.toss(g, e.x + (2.2 + rand()) * Math.cos(g.yaw) * g.side, e.z - (2.2 + rand()) * Math.sin(g.yaw) * g.side, e.great ? 4.2 : 2.6, e.great ? 1 : 0.75); }
    } else if (e.type === 'ballLift') { if (g) this.toss(g, null, null, 1, 0.24); K.fx.burst('dust', e.x, y + 0.1, e.z, 6, 0xe2cba0, 1.6); }
    else if (e.type === 'ballBounce') { K.feel.bump(0.5); K.fx.ring(e.x, e.z, 2.2, 0xffe2a8, 0.3); K.fx.burst('chip', e.x, y + 1, e.z, 8, tint[0], 2.6, true); if (g) g.squash = -1; }
    else if (e.type === 'ballStop') {
      if (e.n >= 8 && !K.numbers.sweep.on) K.say('ball', `${T.fell} ×${e.n}`, e.x, 2.8, e.z, { size: 26 + Math.min(16, e.n * 0.25), color: '#ffe066', life: 1 });
      // (The breath after: he is proud of that one.)
      if (e.great && e.n >= 20) K.village.cheer(1.3);
    } else if (e.type === 'ballBurst') {
      K.say('ball', T.burst, e.x, 2.2, e.z, { size: 42, life: 0.8 }); K.feel.bump(0.6);
      this.shatter(e, 9); K.fx.ring(e.x, e.z, 3.2, tint[0], 0.45);
    } else if (e.type === 'ballRam') {
      K.say('ball', T.ram, e.x, 3.2, e.z, { size: 30, color: '#ff8a5c', life: 1.7 });
      K.feel.bump(1); if (!K.calm) K.camera.kick(e.x, e.z, K.feel.shake);
      this.shatter(e, 7); K.fx.burst('plank', e.x, y + 1, e.z, 10, 0xa8703f, 3.6, true); K.fx.ring(e.x, e.z, 3.4, 0xff8a5c, 0.5);
    } else if (e.type === 'ballRot' && g) this.bits.push(this.off(g));
    if (g && (e.type === 'ballBurst' || e.type === 'ballRam' || e.type === 'ballRot')) { g.left = 1.4; this.toss(g, e.x + 1.8 * Math.cos(g.yaw) * g.side, e.z - 1.8 * Math.sin(g.yaw) * g.side, 2, 0.6); }
  }
  off(g) { return { name: 'ball_' + g.skin, x: g.x, y: this.kit.ground(g.x, g.z) + g.r, z: g.z, vx: 2.6 * Math.cos(g.yaw) * g.side, vy: 0, vz: -2.6 * Math.sin(g.yaw) * g.side, g: 0, k: g.r, spin: 2, t: 0, life: 1.1, yaw: g.yaw + Math.PI / 2 * g.side }; }
  // The caller goes through the air to (x, z), or on top of the ball (null), up m high, in `time` s.
  toss(g, x, z, up, time) { const c = g.caller; c.air = { fx: c.x, fy: c.y, fz: c.z, x, z, up, t: 0, time }; c.on = x === null; }
  shatter(e, n) {
    const K = this.kit, y = K.ground(e.x, e.z), tint = LOOK.tint[e.skin] ?? LOOK.tint.pumpkin;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(), v = 2.4 + 2.6 * rand(); this.bits.push({ name: 'shard_' + e.skin, x: e.x + 0.4 * Math.cos(a), y: y + 0.9, z: e.z + 0.4 * Math.sin(a), vx: v * Math.cos(a), vy: 4.5 + 3 * rand(), vz: v * Math.sin(a), g: 17, k: 0.75 + 0.5 * rand(), spin: 5 + 6 * rand(), t: 0, life: 1.9, yaw: a }); }
    K.fx.burst('chip', e.x, y + 0.9, e.z, 20, tint[0], 4, true); K.fx.burst('confetti', e.x, y + 1, e.z, 16, tint[1], 3.6, true); K.fx.transient('flash', e.x, y + 1, e.z, 2.4, 0xfff6d8, 0.14);
  }
  // ---- every frame ----
  update(rows, s, dt, routes, clock) {
    const K = this.kit, live = dt > 0;
    march = clock * LOOK.step;
    for (const b of rows) this.ball(b, s, dt, clock);
    for (const [id, g] of this.seen) if (!rows.some(b => b.id === id)) {
      // (Its wave is over and nobody said anything: it rolls off into the grass by itself.)
      if (g.left === undefined) { this.bits.push(this.off(g)); this.toss(g, g.x + 2.4 * Math.cos(g.yaw) * g.side, g.z - 2.4 * Math.sin(g.yaw) * g.side, 1.4, 0.5); }
      g.left = (g.left ?? 1.4) - dt; this.caller(g, null, dt, clock); if (g.left <= 0) { K.fx.burst('dust', g.caller.x, g.caller.y + 0.2, g.caller.z, 4, 0xe2cba0, 1.2); this.seen.delete(id); } }
    if (live) this.bowl(rows, s, dt);
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const o = this.bits[i], left = o.life - (o.t += dt);
      if (left <= 0) { this.bits.splice(i, 1); continue; }
      const floor = K.ground(o.x, o.z) + (o.g ? 0.12 : o.k);
      o.x += o.vx * dt; o.z += o.vz * dt; o.vy -= o.g * dt; o.y += o.vy * dt;
      if (o.y < floor) { o.y = floor; if (o.vy < -1.5) { o.vy *= -0.38; o.vx *= 0.55; o.vz *= 0.55; } else if (o.g) { o.vy = 0; o.vx *= 0.9; o.vz *= 0.9; o.spin *= 0.8; } }
      const k = o.k * Math.min(1, left * 2.6);
      K.prop(o.name, o.x, o.y, o.z, k, k, k, o.yaw, o.spin * o.t, 0);
    }
  }
  ball(b, s, dt, clock) {
    const K = this.kit, T = BALL.text, calm = K.feel.motion, ground = K.ground(b.x, b.z);
    let g = this.seen.get(b.id);
    if (!g) this.seen.set(b.id, g = { spin: new Quaternion(), rolled: b.rolled, y: b.r + LOOK.ride, vy: 0, squash: 0, side: b.id % 2 ? 1 : -1, caller: { x: b.x, y: ground + 2.4, z: b.z, yaw: b.yaw, on: true, air: null } });
    g.yaw = b.yaw; g.skin = b.skin; g.r = b.r; g.x = b.x; g.z = b.z; g.lay = b.state === 'lying' ? (g.lay ?? 0) + dt : 0;
    const up = b.state === 'carried' || b.state === 'wobble', tired = 1 - b.crew / b.of;
    // Up it is heaved (slowly); down it falls.
    const want = b.r + (up ? LOOK.ride : b.state === 'lying' ? 0.16 * b.lift : 0);
    if (g.y > want + 0.01 && !up) { g.vy -= 26 * dt; g.y = Math.max(want, g.y + g.vy * dt); if (g.y === want) g.vy = 0; } else { g.vy = 0; g.y += (want - g.y) * Math.min(1, dt * 9); }
    if (b.rolled !== g.rolled) {
      axis.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw));
      g.spin.premultiply(turn.setFromAxisAngle(axis, (b.rolled - g.rolled) / b.r * Math.sign(b.v || 1)));
      g.rolled = b.rolled;
    }
    // How it sways: heavily and in step while they march, hard and quick while it is not steady, a shiver as the hands go under it.
    let tilt = 0, nod = 0, dip = 0, sx = 1, sy = 1;
    if (b.state === 'carried' && !b.held) { tilt = (0.1 + 0.1 * tired) * Math.sin(march); dip = -0.09 * (0.5 - 0.5 * Math.cos(2 * march)); nod = 0.05 * Math.sin(2 * march); }
    else if (b.held) tilt = 0.05 * Math.sin(clock * 17);
    else if (b.state === 'wobble') { tilt = 0.24 * Math.sin(clock * 19); nod = 0.13 * Math.sin(clock * 23 + 1); dip = 0.05 * Math.sin(clock * 31); }
    else if (b.state === 'lying' && b.lift > 0) { tilt = 0.07 * b.lift * Math.sin(clock * 28); dip = 0.03 * Math.abs(Math.sin(clock * 14)); }
    // Squash: flat as it lands or is hit, then it springs back.
    g.squash *= Math.exp(-dt * 9);
    const spring = Math.abs(g.squash) * Math.cos(Math.min(1, 1 - Math.abs(g.squash)) * 9);
    sy = 1 - 0.24 * spring * calm; sx = 1 + 0.17 * spring * calm;
    let hop = 0;
    if (b.state === 'roll') { hop = (b.great ? 0.32 : 0.16) * Math.abs(Math.sin(b.rolled * (b.great ? 1.25 : 1.6))) * calm; this.rolling(b, ground, dt); }
    one.setFromAxisAngle(axis.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)), tilt * calm).multiply(turn.setFromAxisAngle(axis.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw)), nod * calm)).multiply(g.spin);
    m.compose(at.set(0, 0, 0), one, size.setScalar(1));
    // (The squash is the world's, not the turned ball's.)
    const q = m.elements, kx = b.r * sx, ky = b.r * sy;
    for (let c = 0; c < 12; c += 4) { q[c] *= kx; q[c + 1] *= ky; q[c + 2] *= kx; }
    const y = ground + g.y - b.r * (1 - sy) + (dip + hop) * calm;
    m.setPosition(b.x, y, b.z);
    K.matrix('ball_' + b.skin, m);
    K.fx.mark(b.x, ground + 0.045, b.z, b.r * (1.18 - 0.3 * hop), 0x33213c, 0.5 - 0.3 * hop, 0);
    this.ready(b, g, ground, clock);
    this.caller(g, { b, top: y + b.r * sy * 0.96, tilt }, dt, clock);
  }
  // Where a kick is waiting: a ring that closes in on the ball while they get under it, gold the moment it shakes.
  ready(b, g, ground, clock) {
    const K = this.kit, T = BALL.text, y = ground + 0.06, high = ground + b.r * 2;
    if (b.state === 'lying') {
      const r = b.r * (LOOK.ring - (LOOK.ring - 1.5) * b.lift);
      if (b.lift > 0.02) { K.fx.mark(b.x, y, b.z, r, 0xfff6cf, 0.35 + 0.5 * b.lift, 0.9); K.fx.mark(b.x, y, b.z, b.r * 1.5, 0xffe066, 0.55, 0.9); }
      else K.fx.mark(b.x, y, b.z, b.r * (1.5 + 0.08 * Math.sin(clock * 6)), 0xfff6cf, 0.65, 0.86);
      if (b.lift > 0.25) K.numbers.tag(T.heave, b.x, high + 0.75 + 0.06 * Math.sin(clock * 14), b.z, 20, '#fff6cf', 0.95);
      else if (this.kicked < LOOK.tries && g.lay > 0.55) K.numbers.tag(T.hint, b.x, high + 0.75, b.z, 22, '#ffe066', 1);
    } else if (b.state === 'wobble') {
      const p = 1 + 0.07 * Math.sin(clock * 26);
      K.fx.mark(b.x, y, b.z, b.r * 1.62 * p, 0xffd23f, 0.95, 0.74); K.fx.glow(b.x, ground + b.r * 1.3, b.z, 2.3 * p, 0xffc94a, 0.5 * K.feel.flash);
      K.numbers.tag(T.now, b.x, high + 1, b.z, 32 * p, '#ffe066', 1);
    }
  }
  // Behind a rolling ball: dust, leaves, and a cloud every half metre.
  rolling(b, ground, dt) {
    const K = this.kit, back = -Math.sign(b.v) * b.r * 0.8, x = b.x + back * Math.sin(b.yaw), z = b.z + back * Math.cos(b.yaw);
    if ((this.trail -= dt) > 0 || !dt) return;
    this.trail = 0.045;
    K.fx.burst('dust', x, ground + 0.15, z, b.great ? 2 : 1, 0xe2cba0, 1.7);
    K.fx.burst(b.skin === 'snow' ? 'snow' : 'leaf', x, ground + 0.25, z, 1, b.skin === 'snow' ? 0xf6fbff : [0xff9a3d, 0xffc24a, 0xe8623a][rand() * 3 | 0], b.great ? 2.8 : 1.9);
  }
  // Whoever it meets goes up and aside: the fallen (view/enemies.js has them in the air already: farther and higher), and those who live through it (the pose).
  bowl(rows, s, dt) {
    const K = this.kit, pool = K.enemies?.dead ?? [], rolls = rows.filter(b => { const g = this.seen.get(b.id); g.just = b.state === 'roll' ? 0.1 : (g.just ?? 0) - dt; return g.just > 0; });
    for (const b of rolls) for (const d of pool) {
      if (d.boss || !d.fly || d.age > 0.1 || this.flung.get(d) === d.id || !near(d, b, 2.4 + b.r)) continue;
      const fx = Math.sin(b.yaw) * Math.sign(b.v || -1), fz = Math.cos(b.yaw) * Math.sign(b.v || -1), side = ((d.x - b.x) * fz - (d.z - b.z) * fx) + 0.3 * (rand() - 0.5) >= 0 ? 1 : -1;
      const out = (1.2 + 2.2 * rand()) * side, on = (b.great ? 1.6 : 0.8) + 1.4 * rand(), q = K.calm ? 0.4 : 1;
      this.flung.set(d, d.id);
      d.dx = q * (on * fx + out * fz); d.dz = q * (on * fz - out * fx); d.high = q * (b.great ? 2.2 : 1.4) * (0.7 + 0.7 * rand()); d.time = 0.62 + 0.3 * rand();
      d.age = 0; d.floor = K.ground(d.x + d.dx, d.z + d.dz);
    }
    for (const [d, id] of this.flung) if (d.id !== id || !pool.includes(d)) this.flung.delete(d);
    for (const v of over.values()) v.live = false;
    if (rolls.length || over.size) for (const e of s.enemies) if (e.trick === 'bowled') {
      const v = over.get(e.id);
      if (v) { v.live = true; v.t += dt; } else over.set(e.id, { t: 0, live: true, side: e.id % 2 ? 1 : -1, far: 0.55 + 1.1 * rand(), high: (rolls.some(b => b.great && near(e, b, 4)) ? 1.5 : 1) * (0.6 + 0.6 * rand()), turns: 1 + (rand() * 2 | 0) });
    }
    for (const [id, v] of over) if (!v.live) over.delete(id);
  }
  // The caller: on top he marches on the spot and beats the step with his leaf; thrown off he runs after it and shouts.
  caller(g, on, dt, clock) {
    const K = this.kit, c = g.caller;
    let y, sy = 1, rx = 0, rz = 0, yaw = g.yaw;
    if (c.air) {
      const a = c.air, u = Math.min(1, (a.t += dt) / a.time), tx = a.x ?? on?.b.x ?? c.x, tz = a.z ?? on?.b.z ?? c.z, ty = a.x === null && on ? on.top : K.ground(tx, tz);
      c.x = a.fx + (tx - a.fx) * u; c.z = a.fz + (tz - a.fz) * u; y = a.fy + (ty - a.fy) * u + a.up * 4 * u * (1 - u);
      rx = a.up > 1.2 ? TAU * Math.round(1 + a.up / 2) * u : 0;
      if (u >= 1) { c.air = null; if (!c.on) K.fx.burst('dust', c.x, y + 0.1, c.z, 3, 0xe2cba0, 1); }
    } else if (c.on && on) {
      c.x = on.b.x + on.b.r * Math.sin(on.tilt) * Math.cos(g.yaw); c.z = on.b.z - on.b.r * Math.sin(on.tilt) * Math.sin(g.yaw);
      const beat = on.b.held ? Math.abs(Math.sin(clock * 11)) : Math.max(0, Math.sin(march));
      y = on.top + 0.14 * beat; sy = 0.92 + 0.14 * beat; rz = (on.b.state === 'wobble' ? 0.5 : 0.16) * Math.sin(on.b.state === 'wobble' ? clock * 21 : march);
    } else {
      // After it, and round to its far side, where his own people are.
      const b = on?.b, tx = b ? b.x - 1.7 * Math.sin(g.yaw) + 1.1 * Math.cos(g.yaw) * g.side : c.x, tz = b ? b.z - 1.7 * Math.cos(g.yaw) - 1.1 * Math.sin(g.yaw) * g.side : c.z, far = Math.hypot(tx - c.x, tz - c.z), k = Math.min(1, 5.2 * dt / (far || 1));
      const runs = far > 0.35;
      if (runs) { yaw = Math.atan2(tx - c.x, tz - c.z); c.x += (tx - c.x) * k; c.z += (tz - c.z) * k; }
      const hop = Math.abs(Math.sin(clock * (runs ? 15 : 9)));
      y = K.ground(c.x, c.z) + (runs ? 0.12 : 0.34) * hop; sy = 0.9 + 0.2 * hop; rz = 0.16 * Math.sin(clock * 15);
    }
    c.y = y; c.yaw = yaw;
    K.prop('ball_caller', c.x, y, c.z, LOOK.caller, LOOK.caller * sy, LOOK.caller, yaw, rx, rz);
    if (!c.on) K.fx.mark(c.x, K.ground(c.x, c.z) + 0.04, c.z, 0.42, 0x33213c, 0.4, 0);
  }
}
