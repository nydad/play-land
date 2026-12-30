import { clamp, smooth, TAU, rng } from './math.js';
function edgeColor(gold) {
  const canvas = typeof document === 'undefined' ? new OffscreenCanvas(288, 288) : document.createElement('canvas');
  if (canvas.width !== 288 || canvas.height !== 288) canvas.width = canvas.height = 288;
  const g = canvas.getContext('2d'),
    v = g.createRadialGradient(144, 144, 63, 144, 144, 202);
  v.addColorStop(0, '#17a6ff00');
  v.addColorStop(0.55, gold ? '#ffe4000f' : '#00bfff08');
  v.addColorStop(1, gold ? '#ffac04d9' : '#26e6ffac');
  g.fillStyle = v;
  g.fillRect(0, 0, 288, 288);
  return canvas;
}

// Can render into the HUD or the worker's existing color buffer. The
// caller clears its own target, so the same particles work on both.
export class RideEffects {
  constructor() {
    const r = rng(712);
    this.streaks = Array.from({ length: 125 }, (_, i) => ({ a: r() * TAU, k: r(), p: r(), bright: i % 4 === 0 }));
    this.snow = Array.from({ length: 130 }, (_, i) => ({ x: r() * 2 - 1, y: r() * 1.8 - 0.88, z: r(), size: r() }));
    this.confetti = Array.from({ length: 132 }, (_, i) => ({
      side: i % 2,
      delay: r() * 0.42,
      x: 0.23 + r() * 0.71,
      lift: 1.52 + r() * 1.49,
      turn: r() * TAU,
      spin: (r() - 0.5) * 20,
      size: 0.004 + r() * 0.007,
      color: ['#ffb400', '#33dfff', '#ffffff', '#ffe514', '#fa343a'][i % 5],
    }));
    this.flash = [];
    this.glow = [edgeColor(false), edgeColor(true)];
    this.reset();
  }
  reset(phase = 0) {
    this.drift = phase;
    this.flash.length = 0;
  }
  draw(g, w, h, r, dt, enabled) {
    const p = r.me,
      now = r.time;
    // At lower quality settings, keep the speed effect while
    // reducing the number of alpha-blended paths per frame.
    const stride = r.level >= 3 ? 3 : r.level >= 1 ? 2 : 1;
    const v = clamp(p.v / (r.descent ? 49 : r.village ? 29 : 56)),
      speed = p.boostEase,
      gold = p.rushEase;
    const motion = enabled ? 1 : 0.15;
    const intensity = clamp(0.11 + speed * 0.73 + smooth((v - 0.44) * 2) * 0.26 + r.warp * 0.54) * motion;
    const cx = w * (0.5 - 0.045 * p.carve),
      cy = h * (0.417 + 0.055 * (p.air > 0));
    this.drift += dt * (0.065 + 0.78 * v);
    for (let i = 0; i < this.snow.length; i += stride) {
      const m = this.snow[i],
        u = (m.z + this.drift * (0.73 + m.size * 0.39)) % 1;
      let a = 1 / (1.22 - u);
      let x = cx + (m.x + 0.16 * Math.sin(now * 0.31 + m.y * 6)) * 0.56 * w * a;
      let y = cy + (m.y + 0.28 * Math.sin(now * 0.83 + m.x * 5)) * h * 0.63 * a;
      if (x < 0 || x > w || y < 0 || y > h || (y > h * 0.78 && m.size < 0.8)) continue;
      g.fillStyle = 'rgba(255,255,255,' + clamp(u * 4) * clamp((1 - u) * 8) * 0.83 + ')';
      let sz = 0.51 + m.size * h * 0.00096 * a;
      g.beginPath();
      g.ellipse(x, y, sz * (0.91 + v * u * 1.6), sz * 0.72, Math.atan2(y - cy, x - cx), 0, TAU);
      g.fill();
    }
    if (r.me.bump > 0.05 && motion > 0.2) {
      const side = -r.me.bumpSide;
      g.save();
      const k = Math.min(w, h) * 0.14;
      g.translate(w * 0.5 + side * k * 0.53, h * 0.627);
      for (let j = 0; j < 11; j++) {
        const b = (j / 11) * TAU + now * 1.36,
          dist = k * (1.28 - p.bump * 0.64);
        g.save();
        g.translate(Math.cos(b) * dist, Math.sin(b) * dist * 0.71);
        g.rotate(b);
        g.scale(k * 0.115 * p.bump, k * 0.115 * p.bump);
        g.fillStyle = j % 2 ? '#ffbe18' : '#fff';
        g.beginPath();
        g.moveTo(-2, 0);
        g.lineTo(-0.08, 0.35);
        g.lineTo(0.5, 1.45);
        g.lineTo(0.76, 0.21);
        g.lineTo(2.6, 0);
        g.lineTo(0.5, -0.31);
        g.lineTo(0.18, -1);
        g.lineTo(-0.08, -0.35);
        g.fill();
        g.restore();
      }
      g.restore();
    }
    if (v > 0.46 && intensity > 0.053) {
      const len = this.streaks.length;
      g.lineCap = 'round';
      for (let i = 0; i < len; i += stride) {
        const m = this.streaks[i],
          u = (m.p + this.drift * (1.91 + m.k * 0.84)) % 1;
        const k = m.a,
          dx = Math.cos(k) * w * 0.7,
          dy = Math.sin(k) * h * 0.7;
        const rad = 0.49 + u * 0.62;
        const x = cx + dx * rad,
          y = cy + dy * rad;
        if (x > w * 1.3 || x < -w * 0.3 || y < -h * 0.3 || y > h * 1.3) continue;
        const dist = (0.023 + 0.14 * m.k + 0.073 * speed + 0.082 * gold) * (0.76 + v * 0.38) * rad;
        g.lineWidth = 0.42 + m.k * h * 0.00203;
        g.globalAlpha = intensity * (m.bright ? 0.91 : 0.41) * Math.sin(Math.PI * u);
        g.strokeStyle = m.bright && speed > 0.4 ? (p.rush ? '#ffcb08' : '#32efff') : '#fff';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - dx * dist, y - dy * dist);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (speed > 0.04 || r.warp > 0.05) {
      g.globalAlpha = clamp(0.7 * speed + r.warp) * motion;
      g.drawImage(this.glow[p.rush ? 1 : 0], 0, 0, w, h);
      g.globalAlpha = 1;
    }
    for (const f of this.flash) {
      f.age += dt;
      const a = f.age / 0.31;
      if (a >= 1) continue;
      g.globalAlpha = clamp(1 - a) * 0.94;
      for (let i = 0; i < 11; i += 2) {
        const phi = (i * TAU) / 11,
          rad = (0.068 + a * 0.117) * Math.min(w * 1.1, h),
          sz = (1 - a) * h * 0.0058;
        const x = f.x * w + Math.cos(phi) * rad,
          y = 0.626 * h + Math.sin(phi) * rad * 0.74;
        g.fillStyle = i % 2 ? '#ffcd03' : '#fff793';
        g.beginPath();
        g.moveTo(x - sz, y);
        g.lineTo(x, y - sz * 1.8);
        g.lineTo(x + sz, y);
        g.lineTo(x, y + sz * 1.8);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    while (this.flash.length && this.flash[0].age >= 0.31) this.flash.shift();
    if ((r.village ? r.done : r.finishPlace === 1) && enabled && r.finishTime < 1.75) {
      const size = Math.min(w * 1.2, h);
      for (const piece of this.confetti) {
        const t = r.finishTime - piece.delay;
        if (t <= 0) continue;
        const x = (piece.side ? 1 - piece.x * t : piece.x * t) * w;
        const y = (0.81 - piece.lift * t + 1.73 * t * t) * h;
        if (y < 0 || y > h) continue;
        const a = piece.turn + piece.spin * t,
          b = piece.size * size;
        const d = Math.max(0.1, Math.abs(Math.cos(a * 1.19)));
        g.globalAlpha = clamp(1.85 - t) * 0.95;
        g.fillStyle = piece.color;
        const c = Math.cos(a),
          s = Math.sin(a);
        g.setTransform(c, s, -s, c, x, y);
        g.fillRect(-b * 0.5, -b * d, b, 2 * b * d);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
    }
  }
}
