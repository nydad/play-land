// Coordinates in metres. X right, Y up, s downhill (-Z), yaw > 0 turns right.
// new FlightWorld(theme = 0) with theme 0..7, length, drop, center(s), heading(s)
// in radians, width(s) valley HALF-width to the bank, bound(s) HALF-width to
// tree line. base(s) is absolute valley floor (water level) and base(length)=0.
// ground(x,s) is exact solid elevation, incl. water & cliffs but not structures.
// river(s) gives {x, half, y} or null; water is flat laterally at y=base(s).
// start = { x, y, s:0 } pilot centre in leap pose 65m above valley.
// gates[] sorted {id,s,x,y,r,bonus}; circular opening in vertical XY plane.
// A fork has a second ring g.low with the same id and s; passing either
// counts once. portals[] is the flattened list of all rings, ordered by s.
// spans[] sorted {id,s,x,y,w,h,d,u,kind,extent}. Each spans s +/- d/2;
// x +/- extent bounds the whole deck, crown(span,x) gives absolute top. The single
// arch is centred at x; w is FULL clear width, y is absolute roof of opening
// at centre. underside(span,x) gives exact arch bottom in opening, -Infinity
// beyond x +/- w/2 (solid side piers). u is arch rise. kind 'bridge' for
// viaducts, 'arch' for solid rock/ice, 'steel' for modern city/coastal bridges.
// solids[] sorted {id,s,x,y,w,h,d,kind}. Box volumes are centred at x,s with
// FULL width w and depth d, absolute TOP y; extend to y-h below ground.
// kind 'spire' for standalone rock/ice pillars, 'tower' for skyscrapers.
// Arrays are immutable during play. All IDs are zero-based array indices.
// 'spire' solids have an elliptical footprint, with horizontal diameters
// w * spireScale(solid,y), d * spireScale(solid,y) at absolute height y.

import { clamp, lerp, smooth } from '../math.js';
import { routes } from './sim-routes.js';

const resolution = 4;

// Heights relative to the foot and radii relative to the base width.
// Long edges are straight so a swept contact is exact on each interval.
const pinnacles = [
  [
    [0, 1],
    [1, 0.48],
  ],
  [
    [0, 1],
    [0.44, 0.74],
    [0.54, 0.45],
    [1, 0.29],
  ],
  [
    [0, 0.98],
    [1, 0.12],
  ],
];

function read(row, t) {
  if (t <= 0) return row[0];
  if (t >= row.length - 1) return row[row.length - 1];
  const i = Math.floor(t);
  return lerp(row[i], row[i + 1], t - i);
}

// Smooth turns with zero heading at the platform, the first dive and the exit.
// The positions follow cubic Hermite interpolation; headings use its derivative.
function line(row, k, derivative = false) {
  const i = Math.min(row.length - 2, Math.floor(k));
  const t = clamp(k - i);
  const a = row[i],
    b = row[i + 1];
  const m = i ? (b - row[i - 1]) * 0.5 : 0;
  const n = i + 2 < row.length ? (row[i + 2] - a) * 0.5 : 0;
  const h = 3 * (b - a) - m * 2 - n,
    j = 2 * (a - b) + m + n;
  return !derivative ? a + t * (m + t * (h + j * t)) : m + t * (2 * h + 3 * j * t);
}

export class FlightWorld {
  constructor(theme = 0) {
    this.theme = Number.isInteger(theme) && routes[theme] ? theme : 0;
    const course = routes[this.theme];
    this.length = course.length;
    this.drop = course.drop;
    this.grade = this.drop / this.length;

    const count = Math.ceil(this.length / resolution) + 1;
    const data = (this.profile = {});
    for (const key of ['x', 'yaw', 'half', 'bed', 'river', 'drift', 'left', 'right', 'wave']) {
      data[key] = new Float64Array(count);
    }
    const [river, spread, rhythm] = course.shape;
    const seed = 11.41 * this.theme;
    for (let i = 0; i < count; i++) {
      const s = Math.min(this.length, i * resolution);
      const t = clamp((s - 185) / (this.length - 340));
      const scale = course.bends.length - 1;
      data.x[i] = line(course.bends, t * scale);
      data.yaw[i] = Math.atan((line(course.bends, t * scale, true) * scale) / (this.length - 340));
      const gain = smooth((s - 150) / 250) * smooth((this.length - s) / 250);
      const tide = smooth((s - this.length + 110) / 110);
      const width = (data.half[i] = line(course.breadth, (s / this.length) * (course.breadth.length - 1)));
      const sway = Math.sin(s / 67 + seed + 0.57);
      data.bed[i] = this.drop - this.grade * s + gain * rhythm * (10 * Math.sin(s / 142 + seed) + 3.8 * sway);
      // Pools gather speed into short cataracts. A smooth change in grade
      // preserves the tangent where the pool rejoins the natural river.
      for (const [start, lip, end, lift] of course.falls) {
        if (s <= start || s >= end) continue;
        const t = s <= lip ? (s - start) / (lip - start) : (end - s) / (end - lip);
        data.bed[i] += lift * smooth(t);
      }
      const bend = Math.sin(s / 32 + seed) + 0.44 * Math.sin(s / 15 - seed) + 0.15 * Math.sin(s / 9.5);
      const stream =
        1 + 0.19 * Math.sin(s / 91 + seed) + 0.12 * sway + 0.11 * Math.cos(s / 23.5 + seed) + 0.087 * Math.sin(s / 11);
      data.river[i] = river ? Math.min(width * 0.8, Math.max(5, river * stream)) + 34 * tide : 0;
      const valley = width * 0.107 * (Math.sin(s / 129 + seed) + 0.42 * sway) * gain;
      data.drift[i] = (valley + bend * 6) * (1 - tide);
      data.wave[i] = 1.65 + 1.17 * Math.sin(s / 39 + seed) + 0.41 * Math.sin(s / 15);
      // Wide mouths on each coast contrast with closely spaced valley walls.
      for (const side of [-1, 1]) {
        let ridge =
          1 +
          0.24 * Math.sin(s / 108 + seed * side) +
          0.21 * Math.sin(s / 49 + 1.34 * side) +
          0.09 * Math.sin(s / 17 + 0.3 * side);
        if (side === 1 && this.theme === 0) ridge *= 0.42 + 0.58 * smooth((s - 240) / 350);
        if (river && (this.theme === 5 || this.theme === 2)) {
          ridge *= 0.58 + 0.42 * smooth(0.5 + 0.86 * side * Math.cos(s / 226 + seed));
        }
        data[side === 1 ? 'right' : 'left'][i] = spread * ridge;
      }
    }
    this.start = { x: 0, y: this.drop + 65, s: 0 };
    this.gates = course.line.map(([s, x, y, r, bonus], id) => ({
      id,
      s,
      x: this.center(s) + x,
      y: this.base(s) + y,
      r,
      bonus: !!bonus,
    }));
    this.portals = [];
    for (const gate of this.gates) {
      this.portals.push(gate);
      const fork = course.forks.find(([s]) => gate.s === s);
      if (fork) {
        const [s, x, y, r] = fork;
        gate.low = {
          id: gate.id,
          s,
          x: this.center(s) + x,
          y: this.base(s) + y,
          r,
          bonus: gate.bonus,
          alternate: true,
        };
        this.portals.push(gate.low);
      }
    }
    this.bonusCount = this.gates.filter((g) => g.bonus).length;
    this.spans = course.spans.map(([s, x, height, w, kind, d, h, u], id) => ({
      id,
      s,
      x: this.center(s) + x,
      y: this.base(s) + height,
      w,
      h,
      d,
      u,
      kind,
      extent: this.width(s) + 73 + Math.abs(x),
    }));
    this.solids = course.solids.map(([s, x, height, w, d], id) => ({
      id,
      s,
      x: this.center(s) + x,
      y: this.base(s) + height,
      kind: this.theme === 3 ? 'tower' : 'spire',
      h: height + d * 0.28 + 3,
      w,
      d,
    }));
  }
  center(s) {
    return read(this.profile.x, s / resolution);
  }
  heading(s) {
    return read(this.profile.yaw, s / resolution);
  }
  width(s) {
    return read(this.profile.half, s / resolution);
  }
  bound(s) {
    return this.width(s) + 18;
  }
  base(s) {
    if (s < 0) return this.drop - this.grade * s;
    if (s >= this.length) return 0;
    return read(this.profile.bed, s / resolution);
  }
  river(s) {
    if (this.theme === 3) return null;
    const i = s / resolution;
    return {
      x: this.center(s) + read(this.profile.drift, i),
      half: read(this.profile.river, i) + Math.max(s - this.length, 0) * 1.7,
      y: this.base(s),
    };
  }
  ground(x, s) {
    const floor = this.base(s);
    if (this.theme === 3) return floor;
    const i = s / resolution,
      p = this.profile;
    const dx = x - this.center(s);
    const d = Math.abs(dx - read(p.drift, i));
    const inland = d - read(p.river, i) - Math.max(s - this.length, 0) * 1.7;
    if (inland <= 0) return floor;
    const width = this.width(s);
    const rim = Math.abs(dx) - width;
    const ripple = 0.41 * Math.sin(0.34 * x + 0.16 * s) + 0.31 * Math.cos(0.54 * x - 0.11 * s);
    const shore =
      smooth(inland / 7.5) * (1.68 + ripple + read(p.wave, i) * (0.52 + 0.45 * Math.sin(0.146 * x + 0.038 * s)));
    const shelf = 0.6 * Math.sin(0.097 * s + 0.04 * x) + 0.38 * Math.sin(0.153 * s - 0.056 * x);
    const layer = rim + 7 * shelf;
    const bank = smooth((layer + 23) / 31) * 6;
    const wet = smooth(inland / 19);
    if (rim < -15) return floor + shore + bank * wet;
    const ridge = read(dx > 0 ? p.right : p.left, i);
    const peak = smooth((rim + 7) / 82) * (1 - 0.71 * smooth((rim - 87) / 155));
    const crags = 1 + 0.12 * Math.sin(0.057 * x + 0.027 * s) + 0.06 * Math.cos(0.11 * x - 0.09 * s);
    // Weathered terraces with asymmetric steps. The shoulder silhouette
    // stays shared with the pilot contact solver up to the line of trees.
    const ledge = smooth((layer + 8) / 8) * (4.8 + 2.3 * shelf) + smooth((layer - 4) / 8) * 5.5;
    const lift = bank + ledge + ridge * peak * crags;
    return floor + shore + lift * wet;
  }
  crown(span, x) {
    const top = span.y + span.h;
    if (span.kind !== 'arch') return top;
    return (
      top +
      Math.max(0, Math.abs(x - span.x) - span.w * 0.24) * 0.36 +
      1.84 * Math.sin(0.27 * x + 0.8 * span.s) +
      1.22 * Math.sin(0.62 * x + 0.2 * span.s)
    );
  }
  underside(span, x) {
    const a = (2 * (x - span.x)) / span.w;
    return Math.abs(a) > 1 ? -Infinity : span.y - span.u * (1 - Math.sqrt(Math.max(0, 1 - a * a)));
  }
  spireProfile(solid) {
    return pinnacles[solid.id % 3] || pinnacles[0];
  }
  spireScale(solid, y) {
    const t = clamp(1 - (solid.y - y) / solid.h);
    const profile = this.spireProfile(solid);
    let i = 1;
    while (profile[i][0] < t) i++;
    const a = profile[i - 1],
      b = profile[i];
    return lerp(a[1], b[1], (t - a[0]) / (b[0] - a[0]));
  }
}
