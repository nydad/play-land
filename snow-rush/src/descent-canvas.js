import { RideEffects } from './ride-effects.js';
import { DescentWorld } from './descent-world.js';
import { SledCanvas } from './village-canvas.js';
import { panorama } from './village-panorama.js';
import { pixels, shine, paperCrane } from './village-canvas-art.js';
import { sat } from './village-canvas-raster.js';
import { descentInk } from './descent-canvas-art.js';
import { DownhillTown } from './descent-canvas-town.js';

const tau = 2 * Math.PI;
export class DescentCanvas extends SledCanvas {
  constructor(canvas, theme, photo, trees, riders) {
    super(canvas);
    const v = (this.village = new DescentWorld(theme));
    const ink = (this.ink = descentInk(theme, trees));
    this.haze = ink.haze;
    this.panY = [0.59, 0.5, 0.675, 0.538, 0.556, 0.576, 0.63, 0.52][theme];
    this.fit = [0, 0.25, 0, 0.316, 0.309, 0.361, 0.324, 0.282][theme];
    this.town = new DownhillTown(v, ink);
    this.backdrop = pixels(panorama(photo));
    this.riders = riders;
    this.cranes = paperCrane().map(pixels);
    this.shade = shine('#16214c');
    this.cloud = shine('#fffefa');
    this.spark = shine('#39fff5');
    this.gold = shine('#ffd956');
    this.marks = [];
    this.pulses = [];
    this.generation = -1;
    this.weather = new RideEffects();
  }
  pickups(r) {
    const v = this.village,
      t = r.time;
    const s = -r.me.z;
    for (let i = v.pickups.length - 1; i >= 0; i--) {
      const a = v.pickups[i];
      if (a.s > s + 122) continue;
      if (a.s < s - 8) break;
      const crane = a.kind === 'crane';
      if (r.taken?.[a.id]) {
        if (!this.picked[a.id]) {
          this.picked[a.id] = 1;
          if (crane && r.motion) this.weather.flash.push({ age: 0, x: 0.5 });
          if (r.motion) this.pulses.push({ x: a.x, y: a.y, z: a.z, crane, t });
        }
        continue;
      }
      const phase = r.motion ? t * 3.71 + a.id * 0.67 : 0;
      const q = this.project(a.x, a.y + 0.12 * Math.sin(phase), a.z);
      if (q.d < 0.47) continue;
      const alpha = sat((123 - q.d) * 0.035) * sat((q.d - 2.2) * 0.28);
      const size = q.k * (crane ? 3.35 : 1.86) * (1 + 0.5 * sat(q.d / 42));
      const gsize = size * 1.32;
      this.sprite(crane ? this.gold : this.spark, q.x, q.y - gsize * 0.5, q.d, gsize, gsize, alpha * 0.65);
      if (crane) {
        const st = this.cranes[Math.round(2 + 2 * Math.sin(phase * 1.7))];
        this.sprite(st, q.x, q.y - size * 0.5, q.d - 0.11, size, size, alpha);
      } else
        this.sprite(
          this.ink.crystal,
          q.x,
          q.y - size * 0.5,
          q.d - 0.08,
          size * (0.72 + 0.17 * Math.cos(phase)),
          size,
          alpha,
        );
    }
  }
  target(r) {
    const q = r.prediction;
    if (!q) return;
    const v = this.village,
      g = this.g;
    const h = v.houses[q.houseId];
    const center = this.project(q.x, q.y + 0.11, q.z);
    if (center.d < 0.55 || center.x < -50 || center.x > this.w + 50) return;
    const radius = 1.6 + sat(center.d / 50) * 0.86;
    g.save();
    g.beginPath();
    let open = false;
    for (let j = 0; j <= 40; j++) {
      const a = (tau * j) / 40;
      const x = q.x + Math.cos(a) * radius,
        z = q.z + Math.sin(a) * radius;
      const y = h ? v.deckY(h, x, -z) : v.ground(x, z);
      const pt = this.project(x, y + 0.09, z);
      if (this.blocked(pt, 0.48)) {
        open = false;
        continue;
      }
      if (open) g.lineTo(pt.x, pt.y);
      else g.moveTo(pt.x, pt.y);
      open = true;
    }
    g.lineCap = g.lineJoin = 'round';
    const w = Math.max(0.95, 0.126 * center.k);
    for (const [width, color] of [
      [3, h ? '#874714a8' : '#035183ab'],
      [1.94, h ? '#ffb126' : '#22e9ff'],
      [0.66, '#fffed2'],
    ]) {
      g.strokeStyle = color;
      g.lineWidth = w * width;
      g.stroke();
    }
    g.restore();
  }
  burst(r) {
    const g = this.g;
    if (!this.pulses.length) return;
    g.save();
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const a = this.pulses[i],
        u = (r.time - a.t) / 0.41;
      if (u >= 1) {
        this.pulses.splice(i, 1);
        continue;
      }
      g.globalAlpha = (1 - u) ** 2;
      for (let k = 0; k < 10; k++) {
        const n = (k * tau) / 10;
        const p = this.project(a.x + Math.cos(n) * 3.2 * u, a.y + (0.86 + Math.sin(n) * 3.6) * u, a.z - u * 5);
        if (this.blocked(p, 0.45)) continue;
        const s = p.k * (1 - u) * (0.21 + (k % 2) * 0.18);
        g.fillStyle = k % 3 ? '#fffefa' : a.crane ? '#ffc023' : '#15fbf8';
        g.beginPath();
        g.moveTo(p.x - s, p.y);
        g.lineTo(p.x, p.y - s * 1.75);
        g.lineTo(p.x + s, p.y);
        g.lineTo(p.x, p.y + s * 1.75);
        g.fill();
      }
    }
    g.restore();
  }
  render(r) {
    if (r.generation !== this.generation) {
      this.generation = r.generation;
      this.weather.reset();
      this.lastTime = r.time;
      this.marks.length = this.pulses.length = 0;
      this.picked = new Uint8Array(this.village.pickups.length);
    }
    this.resize(r.w, r.h);
    this.camera(r.lens);
    this.sky(this.backdrop);
    this.town.draw(this, r.motion ? r.time : 0, r.me, r.level);
    this.pickups(r);
    this.shadow(r.me, 1);
    if (r.motion) this.dust(r);
    this.g.putImageData(this.frame, 0, 0);
    this.mark(r);
    this.trail(r);
    this.target(r);
    this.burst(r);
    this.player(r.me, r);
    const dt = Math.min(0.14, Math.max(0, r.time - this.lastTime));
    this.lastTime = r.time;
    if (!r.aiming) {
      this.g.save();
      this.weather.draw(this.g, this.w, this.h, r, dt, r.motion);
      this.g.restore();
    }
  }
}
