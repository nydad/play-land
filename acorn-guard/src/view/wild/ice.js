// 6.0.0 살얼음 on the field (ANIMALS.md section 7, 모습): a frozen puddle with a goldfish under it, cracks that start where HE ran, a crowd that slides over it on its bottoms, and after the
// break floes, heads that look out of the water and a fish that jumps.
import { ICE } from '../../data/v6/wild/ice.js';
import { MARCH, aheadOf, laneOf } from '../crowd-lanes.js';

const PALE = '#dff5fd', GOLD = '#ffe066', WHITE = 0xffffff, DROP = 0x8fd3ee;
// A body with a trick leaves the crowd's lanes (view/crowd-lanes.js), so it is given its own place across the road and its small size back here.
function lane(e, p) {
  const m = MARCH[e.type];
  if (!m) return;
  const side = m.half * laneOf(e.id), along = m.ahead * aheadOf(e.id), c = Math.cos(e.yaw), s = Math.sin(e.yaw), k = m.art / 1.6;
  p.x += side * c + along * s; p.z += along * c - side * s;
  p.sx *= k; p.sy *= k; p.sz *= k;
}
export const ICE_POSES = {
  // On its bottom, legs up, round and round.
  skate(e, p, t, k) { lane(e, p); p.y += 0.03; p.rx = -0.75; p.yaw = e.yaw + (e.id % 2 ? 1 : -1) * (t * (4.5 + e.id % 4) + e.id) * k; p.rz = 0.2 * Math.sin(t * 9 + e.id) * k; },
  // Only its head looks out, nose up.
  dunk(e, p, t, k) { lane(e, p); p.y += -0.2 + 0.09 * Math.sin(t * 5 + e.id * 1.9) * k; p.rx = -1; p.yaw = e.id * 2.4; p.rz = 0.25 * Math.sin(t * 7 + e.id) * k; },
};
const rnd = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export class IceFx {
  constructor(kit) { this.kit = kit; this.seen = new Map(); }
  reset() { this.seen.clear(); }
  of(r) {
    let g = this.seen.get(r.spot);
    if (!g || g.row !== r) {
      this.seen.set(r.spot, g = { row: r, lines: [], path: [], broke: null, puff: 0, next: 0, shake: 0 });
      for (let i = 0; i < r.cracks; i++) this.split(g, null, -9, i);
    }
    return g;
  }
  // The lines of one crack, in the puddle's own frame (x across, z along): down the way he ran, or down its middle, with branches to both sides that end before the snow.
  split(g, path, clock, seed) {
    const r = g.row, half = r.len / 2 - 0.15, pts = path?.length >= 3 ? path : Array.from({ length: 6 }, (_, i) => ({ x: 0.5 * Math.sin(i * 1.9 + seed * 2.2), z: (i / 5 * 2 - 1) * half * 0.9 }));
    const put = (ax, az, bx, bz, w, t) => { const l = Math.hypot(bx - ax, bz - az); if (l > 0.08) g.lines.push({ x: (ax + bx) / 2, z: (az + bz) / 2, l, a: Math.atan2(bx - ax, bz - az), w, t }); };
    const inside = (x, z) => ({ x: Math.max(-1.25, Math.min(1.25, x)), z: Math.max(-half, Math.min(half, z)) });
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], n = seed * 31 + i * 7, b = pts[i] = inside(pts[i].x + 0.3 * (rnd(n) - 0.5), pts[i].z), t = clock + 0.05 * i, turn = Math.atan2(b.x - a.x, b.z - a.z);
      put(a.x, a.z, b.x, b.z, 1.5, t);
      for (const s of [-1, 1]) {
        const l = 0.45 + 0.75 * rnd(n + s), w = turn + s * (0.7 + 0.5 * rnd(n + 3 * s)), c = inside(b.x + l * Math.sin(w), b.z + l * Math.cos(w)), v = w + 0.5 * (rnd(n + 5) - 0.5), d = inside(c.x + l * 0.7 * Math.sin(v), c.z + l * 0.7 * Math.cos(v));
        put(b.x, b.z, c.x, c.z, 1, t + 0.06); put(c.x, c.z, d.x, d.z, 0.7, t + 0.12);
      }
    }
  }
  event(e, s, clock) {
    const T = ICE.text, K = this.kit, r = s.wild?.ice?.find(o => o.spot === e.spot), g = r && this.of(r), y = K.ground(e.x, e.z);
    if (e.type === 'iceCrack') {
      if (g) { this.split(g, e.by === 'hero' ? g.path : null, clock, e.n); g.path = []; g.shake = clock; }
      K.say('ice', e.n > 1 ? T.two : T.one, e.x, 2.2, e.z, { size: 30 + 7 * e.n, color: PALE }); K.feel.bump(0.22 * e.n); K.fx.burst('chip', e.x, y + 0.15, e.z, 5 + 3 * e.n, 0xe4f6fd, 1.6);
    } else if (e.type === 'iceSlide') K.say('iceslide', T.slide, e.x, 2.2, e.z, { size: 22, color: PALE, life: 1.1 });
    else if (e.type === 'iceBreak') {
      if (g) g.broke = clock;
      K.say('ice', T.out, e.x, 4.3, e.z, { size: 44 + Math.min(20, e.n * 0.4), color: '#bfeaff', life: 1.3 });
      if (e.n >= 5) K.say('icen', e.n + T.count, e.x, 1.7, e.z + 0.6, { size: 30, color: GOLD, life: 1.5 });
      if (e.hero) K.say('iceself', T.self, s.hero.x, 1.9, s.hero.z + 0.4, { size: 24, color: PALE, life: 1.3 });
      K.feel.hitStop(0.06); K.feel.bump(Math.min(0.9, 0.5 + e.n * 0.012)); K.numbers.stage(e.x, e.z, 5, 1, e.n >= 5 ? 1.1 : 0);
      for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * (r?.len ?? 6) * 0.8, x = e.x + a * Math.sin(r?.yaw ?? 0), z = e.z + a * Math.cos(r?.yaw ?? 0); K.fx.burst('drop', x, y + 0.3, z, 9, DROP, 2.7); K.fx.ripples(x, z, 1.5, y + 0.09); }
      K.fx.burst('smoke', e.x, y + 0.3, e.z, 8, 0xeaf8ff, 2);
    }
  }
  update(rows, s, dt, routes, clock) {
    const K = this.kit, t = K.clock, k = K.calm ? 0.4 : 1, h = s.hero;
    // Its wave is off the field: it melts where it lies.
    for (const [spot, g] of this.seen) if (!rows.includes(g.row)) {
      const r = g.row, u = 1 - (clock - (g.gone ??= clock)) / 0.9;
      if (u <= 0 || u > 1) { this.seen.delete(spot); continue; }
      K.prop('ice_rim', r.x, K.ground(r.x, r.z) - 0.03 * (1 - u), r.z, u, 1, r.len / 6 * u, r.yaw); K.prop(r.open ? 'ice_water' : 'ice_sheet', r.x, K.ground(r.x, r.z) - 0.02 * (1 - u), r.z, u, 1, r.len / 6 * u, r.yaw);
    }
    for (const r of rows) {
      const g = this.of(r), sin = Math.sin(r.yaw), cos = Math.cos(r.yaw), y = K.ground(r.x, r.z), sz = r.len / 6;
      // Its frame: x across the road, z along it.
      const at = (x, z) => [r.x + x * cos + z * sin, r.z - x * sin + z * cos];
      K.prop('ice_rim', r.x, y, r.z, 1, 1, sz, r.yaw);
      if (s.run?.campaign === 'spring') for (let i = 0; i < 7; i++) { const [x, z] = at((i % 2 ? 1 : -1) * 1.62, (i / 6 * 2 - 1) * r.len * 0.46); K.prop('ice_drops', x, K.ground(x, z), z, 1.5, 1.5, 1.5, i, 0, 0.06 * Math.sin(t * 1.7 + i) * k); }
      const px = (h.x - r.x) * cos - (h.z - r.z) * sin, pz = (h.x - r.x) * sin + (h.z - r.z) * cos, over = Math.abs(px) < ICE.half && Math.abs(pz) < r.len / 2 + 0.2;
      if (!r.open) {
        // (Cracked twice it shivers under whoever stands on it.)
        const last = r.cracks >= r.of, jig = (last && (r.n || over) ? 0.014 * Math.sin(t * 38) : 0) * k + 0.05 * Math.max(0, 1 - (clock - g.shake) * 3) * Math.sin(clock * 50) * k;
        K.prop('ice_sheet', r.x, y + jig, r.z, 1, 1, sz, r.yaw, 0, jig * 0.4, last ? 0xf2fbff : WHITE);
        // The fish swims its rounds; he stands on the ice, and it comes to look.
        const a = t * 0.55, fx = over ? px * 0.8 : 0.72 * Math.sin(a * 2), fz = over ? pz - 0.5 : 2.2 * Math.sin(a), e = this.fish ??= { x: 0, z: 0, yaw: 0 }, q = 1 - Math.exp(-dt * 2.4), ox = e.x, oz = e.z;
        e.x += (fx - e.x) * q; e.z += (fz - e.z) * q;
        if (Math.hypot(e.x - ox, e.z - oz) > 0.002) e.yaw = Math.atan2(e.x - ox, e.z - oz);
        const [qx, qz] = at(e.x, e.z);
        K.prop('ice_fish', qx, y + 0.075, qz, 1.25, 0.12, 1.25, r.yaw + e.yaw + 0.22 * Math.sin(t * 9) * k, 0, 0, 0xc4d8e0);
        for (const c of g.lines) { const u = Math.min(1, (clock - c.t) / 0.1); if (u > 0) { const [x, z] = at(c.x, c.z); K.prop('ice_crack', x, y + 0.085 + jig, z, c.w * (last ? 1.35 : 1), 1, c.l * u, r.yaw + c.a); } }
        if (over && h.speed > 1) { const p = g.path.at(-1); if (!p || Math.hypot(p.x - px, p.z - pz) > 0.7) g.path.push({ x: px, z: pz }); } else if (!over) g.path.length = 0;
        if (r.n >= 8 && clock - g.shake > 1) K.numbers.tag(r.n + ICE.text.count, r.x, y + 2, r.z, 20 + Math.min(18, r.n * 0.35), last ? GOLD : PALE);
      } else {
        const u = clock - (g.broke ?? -9), d = Math.max(0, 1 - u / 0.55);
        K.prop('ice_water', r.x, y + 0.012 * Math.sin(t * 2.4) * k, r.z, 1, 1, sz, r.yaw);
        for (let i = 0; i < 9; i++) {
          const [x, z] = at((rnd(i) - 0.5) * 2.1, ((i + 0.5) / 9 * 2 - 1) * (r.len / 2 - 0.5)), up = u < 0.55 ? (1.2 + rnd(i + 9)) * 4 * (1 - d) * d : 0;
          K.prop('ice_floe', x, y + 0.03 + up + 0.03 * Math.sin(t * 2.6 + i * 1.7) * k, z, 0.8 + 0.5 * rnd(i + 3), 1, 0.8 + 0.5 * rnd(i + 5), i * 1.3 + 0.2 * Math.sin(t + i) * k, up ? u * 14 : 0.1 * Math.sin(t * 2.1 + i) * k, 0.1 * Math.cos(t * 1.8 + i) * k);
        }
        // The fish jumps out of it, and a bubble or two comes up where a head is.
        const w = (t % 2.6) / 0.8, side = Math.floor(t / 2.6) % 2 ? 1 : -1;
        if (u > 0.8 && w < 1) { const [x, z] = at(0.5 * side, (1.6 * w - 0.8 + 1.1 * side)); K.prop('ice_fish', x, y + 0.1 + 1.1 * 4 * w * (1 - w), z, 1.3, 1.3, 1.3, r.yaw, -1.1 + 2.2 * w, 0.3); if (w < 0.08 || w > 0.9) K.fx.burst('drop', x, y + 0.15, z, 2, DROP, 1.1); }
        if (u < 3.4 && (g.next -= dt) <= 0) { g.next = 0.13; const [x, z] = at((rnd(t) - 0.5) * 2, (rnd(t + 1) - 0.5) * (r.len - 1)); K.fx.burst('drop', x, y + 0.15, z, 2, 0xdff6ff, 0.9); }
        if (r.splash) { K.fx.ripples(h.x, h.z, 1, y + 0.1, 1); K.fx.burst('drop', h.x, y + 0.4, h.z, 3, DROP, 1.8); }
      }
    }
    // Snow flies up behind whoever slides on past it.
    if (rows.length && clock > this.spray || this.spray === undefined) {
      this.spray = clock + 0.1;
      let n = 0;
      for (const e of s.enemies) if (e.trick === 'skate' && (e.id + Math.floor(clock * 10)) % 9 === 0 && n++ < 4) K.fx.burst('smoke', e.x, K.ground(e.x, e.z) + 0.1, e.z, 1, 0xf4fbff, 0.5);
    }
  }
}
