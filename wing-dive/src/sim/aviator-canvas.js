// DOM-independent pilot for the software renderer. A kit includes the
// existing free-flight atlas plus the BASE poses captured by aviator-bake.
import { SUITS, PILOT_FILES, drawPilot, wingtip } from '../flight/pilot-canvas.js';
import { project, axes } from '../flight/spatial.js';
import { clamp, smooth } from '../math.js';
import { solve, eyeAt } from './aviator-pose.js';
import { CanvasCanopy } from './aviator-canvas-sail.js';

const files = SUITS.map((_, i) => 'wing-pilot-base-' + i + '.webp');
export const canvasFiles = (kit) => [PILOT_FILES[kit], files[kit]];
export const GRID = 8;
export const TILE = 224;
export const SPAN = 2.38;
export const OPENING_TIMES = [0.13, 0.36, 0.64, 0.84, 1.02, 1.14, 1.25, 1.37, 1.48, 1.63, 1.89];
export const LANDING_TIMES = [0, 0.16, 0.33, 0.48, 0.73, 1.25];
export const LONGITUDE = [0, 0.71, 1.325];
export const LATITUDE = [-0.79, -0.235, 0.345, 0.84, 1.36];
function nearest(times, t) {
  for (let i = 1; i < times.length; i++) if (t < 0.5 * (times[i - 1] + times[i])) return i - 1;
  return times.length - 1;
}
function stamp(g, img, i, x, y, size) {
  g.drawImage(img, (i % GRID) * TILE + 1, Math.floor(i / GRID) * TILE + 1, TILE - 2, TILE - 2, x, y, size, size);
}

function helmet(g, img, p, c, w, h) {
  const yaw = Math.atan2(Math.sin(c.yaw - p.yaw), Math.cos(c.yaw - p.yaw));
  if (p.up > 0.5) {
    if (p.grip < 0.54) return;
    // Under canopy the knees appear looking down, and the brake toggles
    // descend into the corners with a hard flare or head check.
    const legs = Math.min(w * 1.16, h * 1.03);
    const knee = smooth((-c.pitch - 0.18) / 0.92) * p.seat;
    if (knee > 0.008) {
      const x = 0.5 * w - 0.5 * legs - clamp(yaw * h * c.focal, -w * 0.4, w * 0.4);
      const extent = Math.min(1, knee * (2.1 - 1.15 * Math.abs(yaw)));
      stamp(g, img, 46, x, h - legs * (0.44 + extent * 0.36), legs);
    }
    const size = Math.min(w * 0.79, h * 0.994);
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1;
      const show = smooth((side * yaw + side * p.turn * 0.69 + 0.55 * p.sweep - 0.29) / 0.58);
      if (show < 0.005) continue;
      const x = i ? w - size * (0.68 + 0.32 * show) : -size * 0.32 * (1 - show);
      const y = h - size + 0.24 * h * (0.74 - p.sweep) + 0.23 * h * c.pitch;
      stamp(g, img, 47 + i, x, Math.max(h - size, y), size);
    }
    return;
  }
  const size = Math.min(0.61 * w, 0.69 * h);
  for (let i = 0; i < 2; i++) {
    const side = i * 2 - 1;
    const pulse = smooth((p.sweep + 0.064 * side * p.turn - 0.53) / 0.49);
    const check = smooth((yaw * side - 0.48) / 0.67);
    const show = Math.max(pulse, check);
    if (show < 0.005) continue;
    const amount = (0.563 + 0.326 * check) * show;
    const x = i ? w - size * amount : size * (amount - 1);
    const y = h + size * (0.025 - 0.41 * show - 0.436 * check) + h * clamp(0.18 * (c.pitch - p.pitch), -0.17, 0.094);
    stamp(g, img, 44 + i, x, y, size);
  }
}
function actionPose(f, p, c) {
  const yaw = c.yaw - p.yaw;
  const orbit = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  if (f.phase === 'ready') return clamp(Math.round(3 - (orbit + 0.5) / 0.42), 0, 6);
  if (f.phase === 'exit') return clamp(Math.round(6 + (12 * p.age) / 0.85), 7, 17);
  if (f.phase === 'opening') return 18 + nearest(OPENING_TIMES, p.age);
  if (f.phase === 'canopy') {
    if (p.seat < 0.47) return 36;
    if (Math.abs(f.bank) > 0.32 && Math.abs(orbit) < 0.33) return f.bank < 0 ? 42 : 43;
    return clamp(Math.round(32 - (orbit + 0.081) / 0.38), 29, 35);
  }
  if (f.phase === 'landed') return 36 + nearest(LANDING_TIMES, p.age);
  if (f.phase === 'crashed' && p.up > 0.47) return 38;
  return -1;
}

// The gliding atlas is sampled using a line through both wrists.
// On a side or underside view that line can shrink to a point. In those
// views align the extra azimuth/elevation captures to the camera instead.
function orbit(g, img, a, scale, b, c) {
  const x = c.x - b.x,
    y = c.y - b.y,
    z = c.z - b.z;
  const lateral = x * b.rx + y * b.ry + z * b.rz;
  const aft = -(x * b.fx + y * b.fy + z * b.fz);
  const above = x * b.ux + y * b.uy + z * b.uz;
  const el = Math.atan2(above, Math.hypot(lateral, aft));
  const az = Math.atan2(Math.abs(lateral), aft);
  const row = nearest(LATITUDE, el),
    col = nearest(LONGITUDE, az);
  const head = LONGITUDE[col] * (lateral < 0 ? -1 : 1);
  const co = Math.cos(head),
    si = Math.sin(head);
  // Project the baked camera's right axis into the live camera frame.
  const rx = b.rx * co + b.fx * si,
    ry = b.ry * co + b.fy * si,
    rz = b.rz * co + b.fz * si;
  const angle = Math.atan2(-(rx * c.ux + ry * c.uy + rz * c.uz), rx * c.rx + ry * c.ry + rz * c.rz);
  const size = SPAN * scale;
  g.save();
  g.translate(a.x, a.y);
  g.rotate(angle);
  if (head < 0) g.scale(-1, 1);
  stamp(g, img, 49 + 3 * row + col, -0.5 * size, -0.5 * size, size);
  g.restore();
}
export class CanvasAviator {
  constructor(kit = 0, assets = {}) {
    this.kit = SUITS[kit] ? kit : 0;
    this.assets = assets;
    this.pose = {};
    this.spot = {};
    this.tip = {};
    this.hands = { left: {}, right: {} };
    this.frame = { pilot: this.hands };
    this.chute = new CanvasCanopy(SUITS[this.kit]);
  }
  eyeAt(f, t = f.time || 0, out = {}) {
    return eyeAt(f, solve(f, t, this.pose), out);
  }
  draw(g, f, c, w, h, t = f.time || 0, first = false) {
    const p = solve(f, t, this.pose);
    const img = this.assets[files[this.kit]];
    if (p.open > 0 || (f.phase === 'opening' && p.age > 0.087)) this.chute.draw(g, f, p, c, w, h, t, first);
    if (first) {
      if (img) helmet(g, img, p, c, w, h);
      return;
    }
    const a = project(c, f.x, f.phase === 'crashed' ? p.y : f.y, f.z, w, h, this.spot);
    if (a.d < 0.16) return;
    const scale = (h * c.focal) / a.d;
    const i = actionPose(f, p, c);
    if (i >= 0 && img) {
      const size = SPAN * scale;
      g.save();
      g.translate(a.x, a.y);
      g.rotate((i === 42 || i === 43 ? 0 : p.bank) - c.bank);
      stamp(g, img, i, -0.5 * size, -0.5 * size, size);
      g.restore();
      return;
    }
    // Bind the existing gliding atlas to both wrists, including the
    // asymmetric wing bend and the phase of the suit's pressure flutter.
    const b = this.hands;
    axes(p.yaw, p.pitch, p.bank, b);
    b.x = f.x;
    b.y = p.y;
    b.z = f.z;
    const head = c.yaw - p.yaw + 0.22;
    if (img && (Math.cos(head) < 0.91 || c.pitch > p.pitch + 0.085 || c.pitch < p.pitch - 0.511)) {
      orbit(g, img, a, scale, b, c);
      return;
    }
    for (let side = -1; side <= 1; side += 2) {
      const q = wingtip(f, side, t, this.tip);
      const a = side < 0 ? b.left : b.right;
      a.x = f.x + b.rx * q.x + b.ux * q.y - b.fx * q.z;
      a.y = p.y + b.ry * q.x + b.uy * q.y - b.fy * q.z;
      a.z = f.z + b.rz * q.x + b.uz * q.y - b.fz * q.z;
    }
    this.frame.cam = c;
    drawPilot(g, this.assets, f, this.kit, a.x, a.y, 2.05 * scale, p.bank - c.bank, t, this.frame);
  }
  dispose() {
    this.assets = null;
  }
}
