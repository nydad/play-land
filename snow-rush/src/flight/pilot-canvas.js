import { wristFlutter, foldWing } from './spatial.js';
export { wristFlutter } from './spatial.js';

export const SUITS = [
  { name: '애프터번', color: 0xff6417, accent: 0xfff1d0 },
  { name: '볼트', color: 0xc6f838, accent: 0x11dcbd },
  { name: '마린', color: 0x00d8ff, accent: 0xfdffff },
  { name: '오로라', color: 0xa35dff, accent: 0x65f1ff },
  { name: '플레어', color: 0xf52f55, accent: 0xffd640 },
  { name: '폴라', color: 0xf5fbff, accent: 0x32acea },
];

export const KIT_FILES = SUITS.map((_, i) => 'wing-pilot-kit-' + i + '.webp');
export const PILOT_FILES = SUITS.map((_, i) => 'wing-pilot-flight-' + i + '.webp');

const TAU = 2 * Math.PI;
const clamp = (n) => Math.max(-1, Math.min(1, n));
// Local aft binding on the same flexed wing used by the contact test.
export function wingtip(me, side, t, out) {
  const wind = (1 + Math.min(1, (me.v || 0) / 88) + (me.boost > 0 ? 0.89 : 0)) * 0.006;
  foldWing(me, out);
  out.x = out.cx + side * out.hx;
  out.y = out.cy + side * out.hy + wristFlutter(wind, side, t);
  out.z = out.cz + side * out.hz;
  return out;
}

// Bake the shoulder flex, perspective and light from six sides into the
// atlas. The camera undoes the pilot's roll so the final on-screen angle
// can vary continuously even between atlas samples.
export const PILOT_TILE = 288;
export const PILOT_GRID = 6;
export const PILOT_SPAN = 0.806;
export function capturePose(index) {
  let bank = 0,
    tuck = 0.34,
    flare = 0,
    spin = 0;
  if (index < 25) {
    bank = ((index % 5) - 2) * 0.445;
    const tilt = (Math.floor(index / 5) - 2) * 0.5;
    tuck = Math.max(0, -tilt);
    flare = Math.max(0, tilt);
  } else spin = ((index - 24) * TAU) / 12;
  const time = 0.5 + index * 0.08;
  const rise = 1.57 + 0.7 * flare - 0.67 * tuck;
  return { bank, tuck, flare, spin, v: 64, time, rise, reach: 4.26, fit: PILOT_SPAN * 1.28 };
}

// Reconstruct the exact screen position of each binding as captured in
// scripts/wingpilot.mjs. These coordinates are fractions of one atlas tile.
// Compute once, only for the software renderer.
let bindings;
function sampleBinding(p, side) {
  const t = wingtip(p, side, p.time, {});
  const roll = p.bank + p.spin,
    c = Math.cos(roll),
    s = Math.sin(roll);
  const x = t.x * c + t.y * s,
    y = -t.x * s + t.y * c;
  const d = Math.hypot(p.rise, p.reach);
  const up = (y * p.reach - t.z * p.rise) / d;
  const depth = d - (y * p.rise + t.z * p.reach) / d;
  const k = (p.fit * d) / (2.48 * depth);
  return { x: (x * c - up * s) * k, y: -(x * s + up * c) * k };
}
function bindTile(_, index) {
  const p = capturePose(index);
  const l = sampleBinding(p, -1),
    r = sampleBinding(p, 1);
  const dx = r.x - l.x,
    dy = r.y - l.y,
    q = 1 / (dx * dx + dy * dy);
  return { x: l.x, y: l.y, dx: dx * q, dy: dy * q };
}

// A single translation, rotation and uniform scale pins both rendered
// bindings to the actual 3D trail sources, even during a fast barrel roll.
// The underlying pose, light and perspective come from the 3D images.
function attach(g, f, i, x, y, width) {
  const c = f.cam,
    b = f.pilot;
  const a = b.left,
    d = b.right;
  const x0 = b.x - c.x,
    y0 = b.y - c.y,
    z0 = b.z - c.z;
  const depth = x0 * c.fx + y0 * c.fy + z0 * c.fz;
  const ru = (x0 * c.rx + y0 * c.ry + z0 * c.rz) / depth;
  const rv = (x0 * c.ux + y0 * c.uy + z0 * c.uz) / depth;
  const x1 = a.x - c.x,
    y1 = a.y - c.y,
    z1 = a.z - c.z;
  const x2 = d.x - c.x,
    y2 = d.y - c.y,
    z2 = d.z - c.z;
  const l = x1 * c.fx + y1 * c.fy + z1 * c.fz,
    r = x2 * c.fx + y2 * c.fy + z2 * c.fz;
  if (Math.min(l, r, depth) < 0.25) return false;
  const k = (width * depth) / 2.05;
  const u1 = (x1 * c.rx + y1 * c.ry + z1 * c.rz) / l,
    v1 = (x1 * c.ux + y1 * c.uy + z1 * c.uz) / l;
  const u2 = (x2 * c.rx + y2 * c.ry + z2 * c.rz) / r,
    v2 = (x2 * c.ux + y2 * c.uy + z2 * c.uz) / r;
  const dx = (u2 - u1) * k,
    dy = (v1 - v2) * k;
  if (!bindings) bindings = Array.from({ length: PILOT_GRID ** 2 }, bindTile);
  const t = bindings[i];
  const cs = dx * t.dx + dy * t.dy,
    sn = dy * t.dx - dx * t.dy;
  const tx = x + k * (u1 - ru) - cs * t.x + sn * t.y;
  const ty = y + k * (rv - v1) - sn * t.x - cs * t.y;
  g.transform(cs, sn, -sn, cs, tx, ty);
  return true;
}

// 'width' is the extended wingspan in pixels. Angle is clockwise and
// already includes bank and spin. Works in a shared canvas or a Worker.
export function drawPilot(g, assets, me, kit, x, y, width, angle, time, frame) {
  const image = assets[PILOT_FILES[kit]];
  if (!image || width <= 0) return;
  const spin = me.spin || 0;
  const phase = ((Math.round((spin * 12) / TAU) % 12) + 12) % 12;
  const bank = Math.round(2 * clamp((me.bank || 0) / 0.89));
  const flare = Math.round(2 * clamp((me.flare || 0) - (me.tuck || 0)));
  const i = phase ? 24 + phase : 12 + flare * 5 + bank;
  g.save();
  if (!(frame?.pilot?.left && attach(g, frame, i, x, y, width))) {
    const size = width / PILOT_SPAN;
    g.translate(x, y);
    g.rotate(angle);
    g.scale(size, size);
  }
  g.drawImage(
    image,
    (i % PILOT_GRID) * PILOT_TILE,
    Math.floor(i / PILOT_GRID) * PILOT_TILE,
    PILOT_TILE,
    PILOT_TILE,
    -0.5,
    -0.5,
    1,
    1,
  );
  g.restore();
}
