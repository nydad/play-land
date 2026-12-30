import { panorama } from './village-panorama.js';
import { Village } from './village.js';
import { PALETTES } from './trails.js';
import { VillageTown } from './village-canvas-town.js';
import { SnowRaster, sat } from './village-canvas-raster.js';
import { pixels, villageInk, colors, shine, beacon, hatchling, paperCrane } from './village-canvas-art.js';

const tau = Math.PI * 2;
// Both CPU renderers project the same baked rider and wake into the depth-tested scene.
export class SledCanvas extends SnowRaster {
  blocked(q, bias = 0.34) {
    if (q.d < 0.15 || q.x < 0 || q.x >= this.w || q.y < 0 || q.y >= this.h) return true;
    return this.depth[(q.y | 0) * this.w + (q.x | 0)] > 1 / Math.max(0.09, q.d - bias);
  }
  mark(r) {
    const m = this.marks,
      p = r.me,
      t = r.time,
      last = m[m.length - 1];
    while (m.length > 0 && (m[0].t < t - 1.1 || m.length > 36)) m.shift();
    if (p.v < 1 || r.aiming || (last && t - last.t < 0.025)) return;
    const boost = r.motion ? Math.max(p.boostEase, sat((p.v - 19) * 0.16), p.spin ? 0.67 : 0) : 0;
    m.push({ x: p.x, y: p.y + 0.037, z: p.z, dir: p.yaw, t, house: p.houseId, air: p.air, boost });
  }
  trail(r) {
    const m = this.marks,
      g = this.g,
      t = r.time;
    const trail = PALETTES[r.trail] || PALETTES[0];
    g.save();
    g.lineCap = 'round';
    for (let i = 1; i < m.length; i++) {
      const p = m[i],
        a = m[i - 1];
      const alpha = sat(1 - (t - p.t) / (p.boost > 0.12 ? 0.46 : 1.1));
      if (!alpha) continue;
      if (
        a.house !== p.house ||
        ((a.air || p.air) && p.boost < 0.15) ||
        Math.hypot(p.x - a.x, p.z - a.z, p.y - a.y) > 3.55
      )
        continue;
      const q = this.project(p.x, p.y, p.z),
        u = this.project(a.x, a.y, a.z);
      if (this.blocked(q, 0.52) || this.blocked(u, 0.52)) continue;
      if (!p.air && !a.air) {
        g.globalAlpha = 0.32 * alpha;
        g.strokeStyle = '#364b8b';
        g.lineWidth = 0.73 * q.k;
        g.beginPath();
        g.moveTo(q.x, q.y);
        g.lineTo(u.x, u.y);
        g.stroke();
      }
      for (const side of [-1, 1]) {
        const shift = side * 0.42;
        const l = this.project(p.x + Math.cos(p.dir) * shift, p.y + 0.045, p.z + Math.sin(p.dir) * shift);
        const b = this.project(a.x + Math.cos(a.dir) * shift, a.y + 0.045, a.z + Math.sin(a.dir) * shift);
        if (l.d < 0.48 || b.d < 0.48) continue;
        if (p.boost > 0.12) {
          g.globalAlpha = alpha * p.boost * 0.56;
          g.strokeStyle = side > 0 ? trail.right : trail.left;
          g.lineWidth = 0.4 * l.k;
          g.beginPath();
          g.moveTo(l.x, l.y);
          g.lineTo(b.x, b.y);
          g.stroke();
        }
        g.strokeStyle = '#ffffff';
        g.globalAlpha = 0.77 * alpha;
        g.lineWidth = 0.078 * l.k;
        g.beginPath();
        g.moveTo(l.x, l.y);
        g.lineTo(b.x, b.y);
        g.stroke();
      }
    }
    g.restore();
  }
  dust(r) {
    const p = r.me;
    if (p.air || p.v < 2.2) return;
    const q = this.project(p.x, p.y, p.z);
    for (let n = 0; n < 19; n++) {
      const u = (n / 19 + r.time * 1.57) % 1;
      const jitter = Math.cos(n * 123 + u * 0.76);
      const x = q.x + Math.sign(jitter) * (0.48 + u * (0.15 + 0.94 * Math.abs(jitter))) * q.k;
      const y = q.y + (0.35 * u + Math.sin(n * 63 + u * 6.28) * 0.46 * u) * q.k;
      const width = (0.08 + 0.29 * u + 0.33 * Math.abs(jitter)) * q.k;
      this.sprite(this.cloud, x, y - 0.54 * width, q.d - 0.92, width, width, 0.81 * (1 - u) * sat(p.v / 10));
    }
  }
  shadow(p, size) {
    const y = this.village.surface(p.x, p.z),
      h = Math.max(0, p.y - y);
    const pt = this.project(p.x, y + 0.073, p.z);
    const scale = (1 + 0.035 * h) * size;
    const w = pt.k * scale * 2.7,
      ht = w * Math.max(0.26, Math.sin(this.pitch) * 0.81);
    const alpha = sat(0.84 - h * 0.057);
    this.sprite(this.shade, pt.x, pt.y - ht * 0.52, pt.d - 0.05, w, ht, alpha, true);
    if (h < 0.4) this.sprite(this.shade, pt.x, pt.y - ht * 0.42, pt.d - 0.06, w * 0.72, ht * 0.82, alpha * 0.83, true);
  }
  player(p, r) {
    const g = this.g,
      pt = this.project(p.x, p.y, p.z),
      k = pt.k;
    const rowSize = this.riders.width / 8;
    const rel = p.yaw - this.yaw - p.spin;
    const angle = Math.atan2(Math.sin(rel), Math.cos(rel));
    let row = 2,
      column = ((r.time * 21) | 0) % 8;
    const spin = (Math.round((16 * angle) / tau) + 16) % 16;
    if (p.air || Math.abs(angle) > 0.39) {
      if (!p.air && Math.abs(angle) > 2.88) {
        row = 5;
        column = 4;
      } else {
        row = 6 + Math.floor(spin / 8);
        column = spin % 8;
      }
    } else if (p.boostEase > 0.6) row = 8;
    else row = Math.round(2 + 2 * Math.max(-1, Math.min(1, p.carve + angle * 0.8)));
    const size = k * 3.19;
    const hillside = p.roll * Math.cos(angle) + p.pitch * Math.sin(angle);
    let lean = -hillside + 0.15 * p.carve + 0.19 * p.bump * p.bumpSide;
    if (p.air) lean += 0.08 * Math.sin(p.air * 7);
    const bob = (0.89 + 0.025 * Math.sin(r.time * 5.4)) * k;
    g.save();
    g.translate(pt.x, pt.y);
    g.rotate(lean - (r.lens.roll || 0) - (p.tilt || 0));
    g.scale(1, 1 - 0.103 * p.land);
    g.drawImage(
      this.riders,
      column * rowSize,
      row * rowSize,
      rowSize,
      rowSize,
      -size * 0.5,
      -size * 0.5 - bob,
      size,
      size,
    );
    g.restore();
  }
}

export class VillageCanvas extends SledCanvas {
  constructor(canvas, theme, pano, firs, riders) {
    super(canvas);
    const v = (this.village = new Village(theme));
    const ink = villageInk(v);
    this.haze = ink.haze;
    this.panY = [0.59, 0.5, 0.675, 0.538, 0.556, 0.576, 0.63, 0.52][theme];
    this.fit = [0, 0.25, 0, 0.316, 0.309, 0.361, 0.324, 0.282][theme];
    this.town = new VillageTown(v, ink, firs);
    this.backdrop = pixels(panorama(pano));
    this.riders = riders;
    this.hatchlings = colors.slice(0, 3).map(hatchling);
    this.beacons = colors.map(beacon);
    this.crane = paperCrane();
    this.flashes = colors.map(shine);
    this.shade = shine('#152049');
    this.cloud = shine('#fffefd');
    this.marks = [];
    this.generation = -1;
  }
  chick(r, b, i) {
    const g = this.g;
    const t = r.time;
    const pt = this.project(b.x, b.y, b.z);
    const face = this.project(b.x, b.y + 0.84, b.z);
    if (this.blocked(face, 0.5)) return;
    const front = b.free && !r.done && Math.cos(b.yaw - this.yaw) > 0.1 ? 1 : 0;
    const s = pt.k * (b.free ? 1.35 : 1.66);
    const excited = b.free && r.motion && (r.done || b.age < 1);
    const step = excited
      ? 2.35 * Math.abs(Math.sin(t * 9 + i))
      : b.free
        ? Math.abs(Math.sin(t * 10 + i * 1.4)) * sat(r.me.v / 7)
        : 0.28 + 0.28 * Math.cos(t * 2.4 + i);
    const toward = Math.sin(b.yaw - this.yaw);
    g.save();
    g.translate(pt.x, pt.y - s * 0.095 * step);
    g.rotate(0.043 * Math.sin(8 * t + i * 1.31) + toward * 0.082);
    g.drawImage(this.hatchlings[i][front], -0.46 * s, -0.92 * s, 0.918 * s, s);
    g.restore();
  }
  beacon(r, p, i, active) {
    const base = this.project(p.x, p.y + 0.08, p.z);
    if (base.d < 0.36 || base.x < -48 || base.x > this.w + 48) return;
    const distance = Math.hypot(p.x - r.me.x, p.z - r.me.z);
    const height = 2.47 + Math.min(3, distance * 0.045);
    const q = this.project(p.x, p.y + height + 0.12 * Math.sin(r.time * 3 + i), p.z);
    const hidden = this.blocked(q);
    if (q.d < 0.5 || q.y < -24 || q.y > this.h + 24) return;
    const color = colors[i];
    const highlighted = r.tracking === i && r.highlight > 0;
    const weight = highlighted ? 1.32 : active ? 1.16 : 0.95;
    const pillar = this.project(p.x, p.y + (active ? 10 : 6), p.z);
    const g = this.g;
    if (pillar.d > 0.5 && (!hidden || (pillar.y < q.y && !this.blocked(pillar)))) {
      const width = Math.max(0.0055 * this.h, base.k * 0.5) * weight;
      const beam = g.createLinearGradient(0, pillar.y, 0, base.y);
      beam.addColorStop(0, color + '00');
      beam.addColorStop(0.72, color + (highlighted ? 'a8' : '75'));
      beam.addColorStop(1, color + '00');
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(base.x - width * 0.5, base.y);
      g.lineTo(pillar.x - width * 0.5, pillar.y);
      g.lineTo(pillar.x + width * 0.5, pillar.y);
      g.lineTo(base.x + width * 0.5, base.y);
      g.fill();
    }
    if (hidden) return;
    const size = Math.min(this.h * 0.17, Math.max(this.h * 0.061, q.k * 1.47)) * weight;
    const wave = 1 + 0.057 * Math.sin(r.time * 3.9 + i);
    g.save();
    g.translate(q.x, q.y);
    g.rotate(0.076 * Math.sin(r.time * 2 + i));
    g.scale(wave, wave);
    g.drawImage(this.beacons[i], -size * 0.5, -size * 0.5, size, size);
    g.restore();
    if (i === 3) {
      g.save();
      g.globalAlpha = 0.88;
      g.lineWidth = Math.max(1.5, base.k * 0.15);
      g.strokeStyle = '#ffb549';
      g.beginPath();
      let gap = true;
      for (let n = 0; n <= 40; n++) {
        const x = p.x + Math.cos((tau * n) / 40) * 2.54,
          z = p.z + Math.sin((tau * n) / 40) * 2.54;
        const a = this.project(x, this.village.surface(x, z) + 0.087, z);
        if (this.blocked(a)) {
          gap = true;
          continue;
        }
        if (gap) g.moveTo(a.x, a.y);
        else g.lineTo(a.x, a.y);
        gap = false;
      }
      g.stroke();
      g.restore();
    }
  }
  // The rescue animation uses follower age, so a dropped render frame
  // cannot consume the cue. It ends on the same clock on both CPU paths.
  welcome(b, index) {
    if (!b.free || b.age >= 1) return;
    const g = this.g;
    const u = b.age,
      t = 1 - Math.pow(1 - u, 2);
    const p = this.project(b.x, b.y + 0.79, b.z);
    if (this.blocked(p)) return;
    g.save();
    g.globalAlpha = 1 - u * u;
    for (let i = 0; i < 11; i++) {
      const angle = (tau * i) / 11 + u * 0.51;
      const radius = p.k * (0.32 + t * (i % 2 ? 1.68 : 2.14));
      const x = p.x + Math.sin(angle) * radius;
      const y = p.y + Math.cos(angle) * radius * 0.71 - p.k * u * (2.4 - u * 0.6);
      const size = (0.29 - u * 0.14) * p.k * (i % 2 ? 0.75 : 1);
      g.fillStyle = i % 2 ? '#ffffdf' : colors[index];
      g.beginPath();
      g.moveTo(x, y - size);
      g.lineTo(x + size * 0.24, y - size * 0.27);
      g.lineTo(x + size * 0.65, y);
      g.lineTo(x + size * 0.24, y + size * 0.27);
      g.lineTo(x, y + size);
      g.lineTo(x - size * 0.26, y + size * 0.28);
      g.lineTo(x - size * 0.65, y);
      g.lineTo(x - size * 0.24, y - size * 0.27);
      g.closePath();
      g.fill();
    }
    g.restore();
  }
  // A treasure is only visible from its own neighbourhood. Its small
  // silhouette and sparkle use the same depth as the rooftop it floats over.
  treasure(r, p, i) {
    const dist = Math.hypot(p.x - r.me.x, p.z - r.me.z);
    if (dist > 50 || (p.found && p.age >= 0.85)) return;
    const phase = r.motion ? r.time * 3.57 + i * 2 : 0;
    const fly = p.found ? sat(p.age / 0.85) : 0;
    const height = 1.14 + 0.105 * Math.sin(phase) + fly * fly * (r.motion ? 6 : 0.41);
    const q = this.project(p.x + fly * fly * 1.8, p.y + height, p.z);
    if (this.blocked(q)) return;
    const g = this.g;
    const s = q.k * 1.94 * (1 + 0.32 * sat(dist / 18)) * (1 - fly * fly * fly);
    const wing = Math.round(2 + 2 * Math.sin(phase * 1.49 + fly * 13));
    g.save();
    g.globalAlpha = sat((50 - dist) / 6) * sat((1 - fly) * 2.2);
    g.translate(q.x, q.y);
    g.rotate(0.055 * Math.cos(phase) - fly * 0.33);
    g.drawImage(this.crane[wing], -s * 0.5, -s * 0.5, s, s);
    const t = Math.pow(0.5 + 0.5 * Math.cos(phase * 1.51), 3);
    const x = s * 0.23,
      y = -s * 0.18,
      k = s * (0.045 + 0.09 * t);
    g.fillStyle = '#fff9bc';
    g.beginPath();
    g.moveTo(x, y - k);
    g.lineTo(x + k * 0.21, y - k * 0.22);
    g.lineTo(x + k * 0.71, y);
    g.lineTo(x + k * 0.21, y + k * 0.22);
    g.lineTo(x, y + k);
    g.lineTo(x - k * 0.21, y + k * 0.22);
    g.lineTo(x - k * 0.71, y);
    g.lineTo(x - k * 0.21, y - k * 0.22);
    g.closePath();
    g.fill();
    g.restore();
  }
  render(r) {
    if (r.generation !== this.generation) {
      this.marks.length = 0;
      this.generation = r.generation;
    }
    this.resize(r.w, r.h);
    this.camera(r.lens);
    this.sky(this.backdrop);
    this.town.draw(this, r.motion ? r.time : 0);
    this.shadow(r.me, 1);
    if (r.motion) this.dust(r);
    const order = [];
    for (const [i, chick] of r.companions.entries()) {
      this.shadow(chick, 0.54);
      const pt = this.project(chick.x, chick.y, chick.z);
      if (pt.d < 0.3) continue;
      order.push({ i, chick, depth: pt.d });
      if (!chick.free) {
        const width = Math.max(this.h * 0.024, pt.k * 3.1);
        this.sprite(this.flashes[i], pt.x, pt.y - width * 0.68, pt.d - 0.52, width, width, 0.67);
      }
    }
    this.g.putImageData(this.frame, 0, 0);
    this.mark(r);
    this.trail(r);
    if (r.treasures) r.treasures.forEach((p, i) => this.treasure(r, p, i));
    if (!r.done && r.found.every(Boolean)) this.beacon(r, this.village.goal, 3, true);
    for (const item of order) if (!item.chick.free) this.beacon(r, item.chick, item.i, r.tracking === item.i);
    order.push({ i: -1, depth: this.project(r.me.x, r.me.y, r.me.z).d });
    order.sort((a, b) => b.depth - a.depth);
    for (const o of order) {
      if (o.i === -1) this.player(r.me, r);
      else {
        this.chick(r, o.chick, o.i);
        if (r.motion) this.welcome(o.chick, o.i);
      }
    }
  }
}
