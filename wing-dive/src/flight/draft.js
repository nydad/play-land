// Reuse the pilot's collision envelope instead of a second approximation of
// altitude. Water wakes follow the path the wrists actually traversed. The
// shade remains visible at low altitude to help judge the last few metres.
import { clamp, smooth } from '../math.js';
import { project } from './spatial.js';

export function skim(w, j, f) {
  const mark = (f.shade ??= {});
  mark.strength = mark.water = 0;
  const p = f.me;
  if (!j.started || p.clearance > 32 || f.end || f.recover) return;
  const s = p.s,
    x = p.x,
    floor = w.ground(x, s),
    water = w.river(s);
  const clearance = p.y - floor;
  if (Math.abs(clearance - p.clearance) > 0.66 || clearance > 30) return;
  const wet = water && Math.abs(water.x - x) < water.half + 0.1;
  mark.strength = 1 - smooth((clearance - 1) / 29);
  mark.water = wet && f.motion ? smooth(1 - (clearance - 0.7) / 9) * (0.57 + f.speed * 0.51) : 0;
  mark.ground = floor;
  mark.yaw = p.yaw;
  mark.x = x;
  mark.s = s;
  mark.pitch = wet
    ? Math.atan((w.base(s + 1) - w.base(s - 1)) * 0.5)
    : Math.atan((w.ground(x, s + 1) - w.ground(x, s - 1)) * 0.5);
  mark.bank = wet ? 0 : Math.atan((w.ground(x - 1, s) - w.ground(x + 1, s)) * 0.5);
  mark.lift = wet ? 0.24 : 0.156;
  mark.spread = 0.97 + Math.min(0.83, clearance * 0.043);
}
export function paintShade(g, w, h, f, depth) {
  const q = f.shade;
  if (!q?.strength) return;
  const a = project(f.cam, q.x, q.ground + q.lift, -q.s, w, h);
  if (a.d < 1.1 || a.y > h * 1.3) return;
  if (a.y < h && a.x >= 0 && a.x < w && a.y >= 0 && depth[(a.y | 0) * w + (a.x | 0)] > 1 / (a.d - 0.4)) return;
  const b = project(f.cam, q.x + Math.cos(q.yaw), q.ground + q.lift - Math.tan(q.bank), -q.s + Math.sin(q.yaw), w, h);
  const c = project(f.cam, q.x + Math.sin(q.yaw), q.ground + q.lift + Math.tan(q.pitch), -q.s - Math.cos(q.yaw), w, h);
  const u = q.spread;
  g.save();
  g.transform((b.x - a.x) * u, (b.y - a.y) * u, (c.x - a.x) * u, (c.y - a.y) * u, a.x, a.y);
  const tint = g.createRadialGradient(0, 0, 0.16, 0, 0, 1.49);
  tint.addColorStop(0, '#031a2bad');
  tint.addColorStop(0.61, '#04182c63');
  tint.addColorStop(1, '#000e2700');
  g.globalAlpha = 0.77 * q.strength;
  g.fillStyle = tint;
  g.fillRect(-1.56, -1.56, 3.12, 3.12);
  if (q.water > 0.013) {
    g.globalAlpha = clamp(q.water * 0.9);
    g.strokeStyle = '#baf9ff';
    g.lineWidth = 0.17 / u;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(side * 0.67, 0.24);
      g.lineTo(side * 2.16, -2.58);
      g.stroke();
    }
  }
  g.restore();
}
