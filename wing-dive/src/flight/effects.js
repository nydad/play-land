import { clamp, lerp, TAU, rng, smooth } from '../math.js';
import { project } from './lens.js';

const hue = ['#6afaff', '#ffce34'];
const color = ['#12f8ff', '#ff9a05'];
export class Plume {
  constructor() {
    const r = rng(31991);
    this.grains = Array.from({ length: 106 }, (_, i) => ({
      dir: r() * TAU,
      reach: r(),
      scale: r() * 0.95 + 0.05,
      entry: r(),
      type: i % 5,
      spin: r() * TAU,
      bolt: i % 9 === 0,
    }));
    this.phase = 0;
    this.last = 0;
    this.lines = [[], []];
  }
  emit(f) {
    const dt = clamp(f.time - this.last, 0, 0.09);
    if (f.time < this.last || f.time - this.last > 0.2 || this.seam !== f.seam || f.start >= 0.98 || f.pilot.head) {
      this.lines[0].length = this.lines[1].length = 0;
    }
    this.last = f.time;
    this.seam = f.seam;
    this.phase = (this.phase + dt * (0.18 + f.speed * 0.83 + f.dash * 0.76)) % 100;
    if (!f.motion || f.pilot.head || !f.sim || f.recover) return;
    for (let side = 0; side < 2; side++) {
      const line = this.lines[side],
        src = side ? f.pilot.right : f.pilot.left;
      const q = line.length >= 22 ? line.pop() : {};
      q.x = src.x;
      q.y = src.y;
      q.z = src.z;
      q.birth = f.time;
      // With the wake advected along all three velocity components, the
      // trails stay behind a diving pilot rather than pointing at the sky.
      q.vx = f.me.vx * 0.46;
      q.vy = f.me.vy * 0.46;
      q.vz = -f.me.vs * 0.46;
      line.unshift(q);
    }
  }
  ribbons(g, w, h, f) {
    if (!f.motion || f.pilot.head || f.start > 0.99) return;
    const m = Math.min(w, h);
    for (const line of this.lines) {
      if (line.length < 2) continue;
      for (let i = 0; i < line.length; i++) {
        const q = line[i];
        let age = f.time - q.birth;
        // The slipstream starts on the moving wrists, then drifts in
        // world coordinates. A rolling pilot writes two helices.
        project(f.cam, q.x + q.vx * age, q.y + q.vy * age + 0.24 * age, q.z + q.vz * age, w, h, (q.screen ??= {}));
      }
      g.lineJoin = 'round';
      g.lineCap = 'round';
      const thick = (0.0016 + 0.0012 * f.dash) * m;
      for (let pass = 0; pass < 3; pass++) {
        const sz = [7.6, 2.5, 1][pass],
          opacity = [0.1, 0.31, 0.78][pass];
        g.strokeStyle =
          pass === 0
            ? f.dash > 0.3
              ? '#ffbd36'
              : '#22b8ff'
            : pass === 1
              ? f.dash > 0.3
                ? '#ffe08f'
                : '#8feaff'
              : '#f1fdff';
        g.beginPath();
        let prev = null;
        for (let i = 0; i < line.length; i++) {
          const q = line[i],
            age = f.time - q.birth,
            d = q.screen;
          if (age > 0.46 || d.d < 0.25) break;
          if (i === 0) g.moveTo(d.x, d.y);
          else {
            const size = (1 + (i + 1) * 0.32) * sz * thick * clamp(0.43 + f.speed + 0.55 * f.dash, 0.4, 1.4);
            g.lineWidth = Math.max(0.62, size);
            g.globalAlpha = clamp(opacity * (1 - age / 0.46) * (0.45 + f.speed * 0.53 + f.dash * 0.56));
            const a = prev.screen;
            g.beginPath();
            g.moveTo(a.x, a.y);
            g.lineTo(d.x, d.y);
            g.stroke();
          }
          prev = q;
        }
      }
      g.globalAlpha = 1;
    }
    g.lineCap = 'butt';
  }
  air(g, w, h, f, detail = 0) {
    if (!f.motion) return;
    const power = clamp(0.03 + f.speed * 0.42 + f.near * 0.27 + f.dash * 0.51 + f.wave * 0.38);
    const cx = w * (0.5 + 0.14 * (f.me.yaw - f.cam.yaw)),
      cy = h * (0.48 - 0.18 * (f.me.pitch - f.cam.pitch));
    const m = Math.min(w, h);
    if (f.sim && !f.end && !f.recover) {
      for (let i = 0; i < this.grains.length; i += detail >= 2 ? 2 : 1) {
        const a = this.grains[i];
        const u = (this.phase * (1.42 + 0.9 * a.scale) + a.entry) % 1;
        const scale = 0.24 + 0.62 * u;
        let x = Math.cos(a.dir) * 0.79 * w,
          y = Math.sin(a.dir) * 0.79 * h;
        let cut = 0.007 + power * (0.08 + 0.08 * a.reach) * a.scale + f.wave * 0.032;
        const px = cx + x * scale,
          py = cy + y * scale;
        if (px < -0.14 * w || py < -0.14 * h || px > 1.14 * w || py > 1.14 * h) continue;
        g.globalAlpha = Math.sin(Math.PI * u) * power * (a.bolt ? 0.78 : 0.13 + a.reach * 0.41);
        g.strokeStyle = a.bolt && f.dash > 0.15 ? '#fdbb50' : '#eaffff';
        g.lineWidth = Math.max(0.55, a.scale * m * 0.0033);
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px - x * cut, py - y * cut);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    const spark = f.flash;
    if (spark > 0) {
      const t = 1 - spark;
      for (let i = 0; i < 29; i++) {
        const a = this.grains[i],
          x = Math.cos(a.dir) * w * 0.57,
          y = Math.sin(a.dir) * h * 0.59;
        const d = (t * 0.94 + 0.14) * (0.37 + a.scale);
        const k = m * 0.006 * (0.4 + a.scale) * spark;
        g.globalAlpha = spark * 0.94;
        g.fillStyle = a.type > 1 ? (f.gold ? '#ffd244' : '#9bffff') : '#fff';
        const u = cx + x * d,
          v = cy + y * d;
        g.beginPath();
        g.moveTo(u, v - k * 1.6);
        g.lineTo(u + k, v);
        g.lineTo(u, v + k * 1.6);
        g.lineTo(u - k, v);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    if (f.end > 0 && f.end < 2) {
      for (const a of this.grains) {
        const t = f.end - a.scale * 0.37;
        if (t < 0) continue;
        const x = (a.type % 2 ? 1 - t * a.entry * 0.74 : t * a.entry * 0.74) * w;
        const y = (0.81 - (a.reach * 1.37 + 0.89) * t + 1.33 * t * t) * h;
        if (y < 0 || y > h) continue;
        const size = (0.005 + a.scale * 0.011) * m;
        g.globalAlpha = clamp(2.18 - f.end);
        g.fillStyle = ['#57fff4', '#ffa10e', '#fff', '#ff5309', '#ffc718'][a.type];
        const angle = a.spin + t * (4 + a.reach * 15);
        g.save();
        g.translate(x, y);
        g.rotate(angle);
        g.fillRect(-size, -size * 0.38, 2 * size, size * 0.76 * Math.sin(35 * t + a.dir));
        g.restore();
      }
      g.globalAlpha = 1;
    }
    const a = clamp(f.wave * 0.12 + f.dash * 0.44 + f.flash * 0.31 + f.thread * 0.16 + f.bump * 0.23);
    if (a > 0.02) {
      const c = f.bump > 0.26 ? '#ff461a' : f.dash > 0.31 || (f.gold && f.flash) ? '#ffaa2a' : '#29dfff';
      g.save();
      g.scale(w, h);
      const vignette = g.createRadialGradient(0.5, 0.53, 0.31, 0.5, 0.53, 0.71);
      vignette.addColorStop(0, c + '00');
      vignette.addColorStop(0.42, c + '32');
      vignette.addColorStop(1, c + 'fc');
      g.globalAlpha = a;
      g.fillStyle = vignette;
      g.fillRect(0, 0, 1, 1);
      g.restore();
    }
  }
}

// An approach marker represents a ring in the world. Draw the whole
// projected circumference, including the slight tilt as it goes past.
export function drawGate(g, w, h, f, q, depth = 0, opacity = 1) {
  const mi = Math.min(w, h);
  const u = project(f.cam, q.x, q.y, -q.s, w, h);
  const r = (q.r * h * f.cam.focal) / u.d;
  if (u.d < 0.26 || r < 2 || u.x < -r * 1.85 || u.x > w + r * 1.85 || u.y < -r * 1.9 || u.y > h + 1.9 * r) return;
  const active = depth === 0;
  const strength = clamp(opacity * (active ? 1 : 0.68) * clamp((560 - u.d) / 233));
  if (strength < 0.02) return;
  const gold = q.bonus ? 1 : 0;
  const t = f.motion ? f.time : 0;
  const size = Math.max(1.25, Math.min(mi * 0.035, r * 0.075));
  const regular = !q.finish;
  const ring = (scale, start, end, count) => {
    g.beginPath();
    let vis = false;
    for (let i = 0; i <= count; i++) {
      const a = lerp(start, end, i / count),
        rr = q.r * scale;
      const p = project(f.cam, q.x + rr * Math.cos(a), q.y + rr * Math.sin(a), -q.s, w, h, plot);
      if (p.d < 0.35) {
        vis = false;
        continue;
      }
      if (vis) g.lineTo(p.x, p.y);
      else g.moveTo(p.x, p.y);
      vis = true;
    }
  };
  g.save();
  g.lineCap = 'butt';
  ring(1, 0, TAU, 52);
  for (const [thick, alpha, c] of [
    [4.6, 0.19, color[gold]],
    [1.86, 1, gold ? '#d75204' : '#0268b1'],
    [1.36, 1, color[gold]],
    [0.5, 0.98, '#fff'],
  ]) {
    g.globalAlpha = strength * alpha;
    g.strokeStyle = c;
    g.lineWidth = thick * size;
    g.stroke();
  }
  if (r > 7.25) {
    const cnt = regular ? 8 : 28;
    for (let n = 0; n < cnt; n++) {
      const a = (n * TAU) / cnt + t * (regular ? 0.27 : 0);
      ring(1.058, a, a + (regular ? 0.205 : TAU / cnt), 4);
      g.globalAlpha = strength;
      g.lineWidth = size * (regular ? 0.85 : 2.4);
      g.strokeStyle = regular ? (n % 2 === 0 ? '#fff' : hue[gold]) : n % 2 ? '#08182c' : 'white';
      g.stroke();
    }
  }
  if (active && r > 12 && r < mi * 0.64 && regular) {
    g.globalAlpha = strength * clamp((mi * 0.64 - r) / (mi * 0.34)) * 0.92;
    g.fillStyle = gold ? '#ffce29' : '#fff';
    g.strokeStyle = gold ? '#d57205' : '#036894';
    const a = Math.max(2.22, Math.min(mi * 0.011, 0.095 * r));
    g.lineWidth = Math.max(0.8, a * 0.46);
    g.beginPath();
    g.moveTo(u.x, u.y - a * 1.28);
    g.lineTo(u.x + a, u.y);
    g.lineTo(u.x, u.y + a * 1.28);
    g.lineTo(u.x - a, u.y);
    g.closePath();
    g.stroke();
    g.fill();
  }
  g.restore();
}
const plot = {};

export function exitRing(world) {
  const s = world.length;
  return { x: world.center(s), y: 32, s, r: 38, finish: true, bonus: true };
}

export function cue(f, world, width, height) {
  if (f.cool) return;
  const q = world.gates[f.next] || exitRing(world);
  const point = project(f.cam, q.x, q.y, -q.s, width, height);
  const m = Math.min(width, height),
    offset = Math.max(34, m * 0.076);
  if (point.d < 1.6 || q.s < f.me.s + 0.4) return;
  const dw = width * 0.5,
    dh = height * 0.5;
  const x = point.x - dw,
    y = point.y - dh;
  const sy = Math.max(dh - offset, dh * 0.6),
    sx = Math.max(dw - offset, dw * 0.6);
  const k = Math.max(Math.abs(x) / sx, Math.abs(y) / sy);
  if (k < 1) return;
  return { x: dw + x / k, y: dh + y / k, dir: Math.atan2(y, x), gold: q.bonus };
}
