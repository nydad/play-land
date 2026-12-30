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
export const QUARTER_FILES = SUITS.map((_, i) => 'wing-pilot-quarter-' + i + '.webp');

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
// The diagonal camera is farther from the athlete and fills fewer pixels.
export const QUARTER_TILE = 144;
export const PILOT_GRID = 6;
export const PILOT_SPAN = 0.806;
const QUARTER_FIT = 0.958;
const POSE_COUNT = PILOT_GRID ** 2;
const rollPose = (angle) => ((Math.round((angle * 12) / TAU) % 12) + 12) % 12;
export function capturePose(index, quarter = false) {
  const portrait = quarter && index >= POSE_COUNT;
  if (portrait) index -= POSE_COUNT;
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
  if (quarter) {
    // Camera position in the suit's unbanked coordinate system. Render
    // pressure, twist, lighting and the underside separately for each pose.
    // Stack the landscape and portrait orbits in one texture. A portrait
    // camera looks down more steeply and has much less lateral offset.
    const side = (portrait ? 1.9 : 3.95) + bank * 0.82 + 0.23 * flare - 0.34 * tuck;
    const rise = portrait ? 6.39 + flare * 1.06 - tuck * 1.82 : 4.5 + flare * 1.18 - tuck * 1.66;
    const reach =
      5.1 - (portrait ? 2.15 : 1.7) * flare + (portrait ? 1.57 : 1.28) * tuck - bank * (portrait ? 0.21 : 0.48);
    return { bank, tuck, flare, spin, v: 64, time, side, rise, reach, fit: QUARTER_FIT };
  }
  const rise = 1.57 + 0.7 * flare - 0.67 * tuck;
  return { bank, tuck, flare, spin, v: 64, time, rise, reach: 4.26, fit: PILOT_SPAN * 1.28 };
}

// Reconstruct the exact screen position of each binding as captured in
// scripts/wingpilot.mjs. These coordinates are fractions of one atlas tile.
// Compute once, only for the software renderer.
const bindings = [];
function sampleBinding(p, hand) {
  const t = wingtip(p, hand, p.time, {});
  const roll = p.bank + p.spin,
    c = Math.cos(roll),
    s = Math.sin(roll);
  const x = t.x * c + t.y * s,
    y = -t.x * s + t.y * c;
  // Project onto the bake camera's right/up basis before removing roll.
  // With no lateral camera offset this reduces to the original chase view.
  const side = p.side || 0;
  const range = Math.hypot(side, p.reach);
  const d = Math.hypot(p.rise, range);
  const right = (x * p.reach - t.z * side) / range;
  const along = (x * side + t.z * p.reach) / range;
  const up = (y * range - along * p.rise) / d;
  const depth = d - (y * p.rise + along * range) / d;
  const k = (p.fit * d) / (2.48 * depth);
  return { x: (right * c - up * s) * k, y: -(right * s + up * c) * k };
}
function bindTile(index, quarter) {
  const p = capturePose(index, quarter);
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
function attach(g, f, i, x, y, width, quarter) {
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
  const key = quarter ? i + POSE_COUNT : i;
  const t = (bindings[key] ??= bindTile(i, quarter));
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
  // Switch atlases halfway through a chase-to-quarter camera move.
  // Each tile still follows the current 3D hand positions during the move.
  const cam = frame?.cam;
  const diagonal = cam?.qMix == null ? cam?.quarter : cam.qMix >= 0.5;
  const quarter = diagonal && !!assets[QUARTER_FILES[kit]];
  const tile = quarter ? QUARTER_TILE : PILOT_TILE;
  const image = assets[(quarter ? QUARTER_FILES : PILOT_FILES)[kit]];
  if (!image || width <= 0) return;
  const spin = me.spin || 0;
  let phase = rollPose(spin);
  let tilt = me.bank || 0;
  if (quarter && phase) {
    // The roll strip was shot with level steering. Include the current
    // bank so the underside is revealed on the correct side of a turn.
    phase = rollPose(spin + tilt);
    tilt = 0;
  }
  const bank = Math.round(2 * clamp(tilt / 0.89));
  const flare = Math.round(2 * clamp((me.flare || 0) - (me.tuck || 0)));
  const portrait = quarter && cam.aspect < 1.03;
  const i = (phase ? 24 + phase : 12 + flare * 5 + bank) + (portrait ? POSE_COUNT : 0);
  g.save();
  if (!(frame?.pilot?.left && attach(g, frame, i, x, y, width, quarter))) {
    const size = width / (quarter ? (QUARTER_FIT * 2.05) / 2.48 : PILOT_SPAN);
    g.translate(x, y);
    g.rotate(angle);
    g.scale(size, size);
  }
  g.drawImage(image, (i % PILOT_GRID) * tile, Math.floor(i / PILOT_GRID) * tile, tile, tile, -0.5, -0.5, 1, 1);
  g.restore();
}
