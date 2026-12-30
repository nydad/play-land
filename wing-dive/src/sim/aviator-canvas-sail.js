// Seven pressure cells in the actual canopy frame, projected as curved
// strips. A braked corner pulls the rear skin and lines down together.
import { project } from '../flight/spatial.js';
import { clamp, smooth } from '../math.js';
import { canopyFrame } from './aviator-canopy-frame.js';

const STEPS = 28;
const css = (n, k = 1) => 'rgb(' + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k)).join(',') + ')';
const graphite = '#182431';
const ivory = '#fff8ec';
function segment(g, a, b) {
  if (a.d > 0.08 && b.d > 0.08) {
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
  }
}
function band(g, row, a, b, start, end, fill) {
  g.beginPath();
  for (let i = start; i <= end; i++) {
    const m = row[i][a];
    if (m.d < 0.08) return;
    if (i === start) g.moveTo(m.x, m.y);
    else g.lineTo(m.x, m.y);
  }
  for (let i = end; i >= start; i--) {
    const m = row[i][b];
    if (m.d < 0.08) return;
    g.lineTo(m.x, m.y);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
const sections = [0, 0.05, 0.09, 0.26, 0.5, 0.78, 0.87, 0.97, 1, 0.27, 0.36, 0.46, 0.53, 0.46, 0.09];
export class CanvasCanopy {
  constructor(suit) {
    this.frame = {};
    this.mesh = Array.from({ length: STEPS + 1 }, () => sections.map(() => ({})));
    this.pins = Array.from({ length: 7 }, () => ({}));
    this.tint = css(suit.color);
    this.shade = css(suit.color, 0.76);
    this.edge = css(suit.accent);
  }
  at(x, y, z, out) {
    const q = this.frame;
    const u = q.cos * x + q.sin * y;
    return project(
      this.cam,
      this.f.x + u * this.cy - z * this.sy,
      this.f.y + q.cos * y - q.sin * x,
      this.f.z + u * this.sy + z * this.cy,
      this.w,
      this.h,
      out,
    );
  }
  draw(g, f, p, c, w, h, t, first) {
    this.cam = c;
    this.f = f;
    this.w = w;
    this.h = h;
    const q = canopyFrame(f, this.frame);
    this.sy = Math.sin(f.yaw || 0);
    this.cy = Math.cos(f.yaw || 0);
    const centre = this.at(q.x, q.y, q.z, this.pins[6]);
    if (first && c.pitch < 0.08 && centre.d < 0.12) return;
    // Most of the time in helmet view all canopy fabric is above the
    // frustum. Avoid its projection and gradient work until looking up.
    if (first && c.pitch < -0.15 && q.air > 0.92 && q.fold === 0 && Math.abs(f.bank) < 0.31) return;
    const m = this.mesh;
    const wrinkle = 1 - q.air;
    const turn = 1.08 * (1 - smooth((q.air - 0.03) / 0.6));
    const cs = Math.cos(turn),
      sn = Math.sin(turn);
    for (let i = 0; i <= STEPS; i++) {
      const x = (2 * i) / STEPS - 1,
        r = x * x,
        u = Math.abs(x);
      const cell = Math.abs(Math.cos(Math.PI * 3.5 * x));
      const pull = clamp((f.flare || 0) + 0.94 * Math.sign(x) * (f.bank || 0));
      const arch = q.arc * r * (0.69 + 0.31 * r);
      const chord = q.chord * (1 - 0.115 * r);
      const wave = 0.025 * Math.sin(3.71 * t + x * Math.PI);
      const span = x * q.half + q.x;
      const crumple = q.fold * (0.56 * Math.sin(5.8 * x) + 0.3 * Math.sin(17 * x));
      for (let j = 0; j < sections.length; j++) {
        let v = sections[j];
        if (j >= 9 && j <= 12) v += (j === 9 ? 0.74 : j === 10 ? 0.56 : j === 11 ? 0.7 : 0.56) * u;
        const brake = pull * smooth((v - 0.5) / 0.49) * (0.32 + 0.69 * u) * q.air;
        const skin =
          (0.106 * Math.sin(Math.PI * Math.sqrt(v)) + 0.025 * (1 - v) + 0.0025) * chord * (0.73 + 0.29 * cell);
        const sag = -(j >= 13 ? -1 : 1) * skin + (0.053 + 0.03 * cell) * chord * Math.sin(Math.PI * v);
        const y =
          (1 - q.fold) * (sag - arch + 0.115 * chord * (v - 0.37) - 0.54 * brake + wave) + q.fold * 0.084 * cell;
        const z = chord * (v - 0.48) + 0.178 * r * q.air - 0.109 * brake + crumple;
        this.at(
          span + wrinkle * 0.094 * Math.sin(x * 38 + t * 14 + v * 18),
          q.y + cs * y + sn * z,
          q.z - sn * y + cs * z,
          m[i][j],
        );
      }
    }
    g.save();
    const k = clamp(h / 620, 0.52, 2.4);
    const sideView = q.sin * ((c.x - f.x) * this.cy + (c.z - f.z) * this.sy) + (c.y - f.y) * q.cos;
    const top = sideView > q.y;
    // One continuous leading-to-trailing base avoids hairline cracks at
    // island boundaries on low-density displays.
    band(g, m, 0, 8, 0, STEPS, this.tint);
    for (let i = 0; i < 7; i++) {
      const a = i * 4,
        b = a + 4;
      const P = m[a][4],
        Q = m[b][4];
      const grad = g.createLinearGradient(P.x, P.y, Q.x, Q.y);
      grad.addColorStop(0, this.shade);
      grad.addColorStop(0.52, this.tint);
      grad.addColorStop(0.92, this.tint);
      grad.addColorStop(1, this.shade);
      band(g, m, 0, 8, a, b, grad);
    }
    for (let i = 0; i < 2; i++) {
      const a = i ? 21 : 0,
        b = i ? 28 : 7;
      band(g, m, 0, 8, a, b, graphite);
      band(g, m, 0, 8, i ? 23 : 1, i ? 27 : 5, this.tint);
      band(g, m, 0, 8, i ? 22 : 5, i ? 23 : 6, this.edge);
    }
    band(g, m, 0, 1, 0, 28, graphite);
    band(g, m, 1, 2, 0, 28, ivory);
    band(g, m, 6, 7, 0, 28, graphite);
    band(g, m, 9, 10, 7, 21, ivory);
    band(g, m, 11, 12, 9, 19, this.edge);
    if (top) {
      band(g, m, 8, 13, 0, 28, this.shade);
      band(g, m, 13, 14, 0, 28, this.tint);
      band(g, m, 14, 0, 0, 28, graphite);
      band(g, m, 9, 10, 7, 21, ivory);
      band(g, m, 11, 12, 9, 19, this.edge);
    }
    g.strokeStyle = 'rgba(45,38,52,.53)';
    g.lineWidth = 0.98 * k;
    g.beginPath();
    for (let i = 0; i <= 28; i += 4) {
      const a = m[i];
      segment(g, a[0], a[4]);
      segment(g, a[4], a[8]);
    }
    g.stroke();
    // Lines share the projected pressure-cell endpoints. Shade front and
    // rear fans differently so the wing keeps its depth while rolling.
    for (let s = -1; s <= 1; s += 2) {
      const j = s < 0 ? 0 : 3,
        side = s < 0 ? 0 : 16;
      const slack = q.fold * q.fold;
      const origin = this.at(0.16 * s, 0.49 - 1.44 * slack, 0.042 + 0.7 * slack, this.pins[j]);
      const apex = this.at(
        0.28 * s + 0.122 * q.x,
        0.44 - 1.27 * slack + 0.13 * q.y,
        0.024 + 0.13 * q.z + 0.58 * slack,
        this.pins[j + 1],
      );
      const brake = this.at(
        s * 0.33,
        0.81 - 0.29 * clamp((f.flare || 0) + s * (f.bank || 0)) - 1.77 * slack,
        -0.19 + 0.97 * slack,
        this.pins[j + 2],
      );
      if (!first) {
        g.strokeStyle = graphite;
        g.lineWidth = k * 2.2;
        g.beginPath();
        segment(g, origin, apex);
        g.stroke();
      }
      for (let strip = 0; strip < 3; strip++) {
        g.beginPath();
        for (let i = side; i <= side + 12; i += 4) {
          const a = strip === 2 ? brake : apex,
            b = m[i][2 << strip];
          if (Math.min(a.d, b.d) < 0.1) continue;
          g.moveTo(a.x, a.y);
          g.quadraticCurveTo((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + q.fold * h * 0.083, b.x, b.y);
        }
        g.strokeStyle = strip === 0 ? 'rgba(29,42,58,.77)' : strip === 1 ? 'rgba(253,246,228,.67)' : this.shade;
        g.lineWidth = k * 0.78;
        g.stroke();
      }
    }
    if (q.air < 0.625 && centre.d > 0.13) {
      const pos = this.at(q.x + 0.16 * Math.sin(3.9 * t), q.y + 0.36, q.z + 0.41, this.pins[0]);
      const r = (0.316 * h * c.focal * clamp(3 * q.line) * (1 - q.air * 1.6) * (1 - q.fold)) / Math.max(0.1, pos.d);
      if (pos.d > 0.25 && r > 1) {
        const shade = g.createRadialGradient(-0.31 * r, -0.45 * r, 0.04 * r, 0, 0, r);
        shade.addColorStop(0, 'rgba(255,249,234,.24)');
        shade.addColorStop(0.46, 'rgba(255,255,255,.06)');
        shade.addColorStop(1, 'rgba(1,8,17,.48)');
        g.translate(pos.x, pos.y);
        g.rotate(-0.45 + 0.13 * Math.sin(t * 3.9));
        g.scale(0.66, 1);
        for (let i = 0; i < 8; i++) {
          g.beginPath();
          g.moveTo(0, 0);
          g.arc(0, 0, r, i * Math.PI * 0.25, (i + 1) * Math.PI * 0.25);
          g.fillStyle = i % 2 ? ivory : graphite;
          g.fill();
        }
        g.beginPath();
        g.arc(0, 0, r, 0, Math.PI * 2);
        g.fillStyle = shade;
        g.fill();
        g.lineWidth = Math.max(0.5, r * 0.052);
        g.strokeStyle = this.tint;
        g.stroke();
        g.beginPath();
        g.arc(0, 0, r * 0.117, 0, Math.PI * 2);
        g.fillStyle = graphite;
        g.fill();
        g.stroke();
      }
    }
    g.restore();
  }
}
