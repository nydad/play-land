// Sparse, wind-borne flecks for depth and relative speed. The points
// repeat in a 36 m cube, fading out before they wrap to the other side.
// Positions depend only on flight time, so the same gust is in a replay.
import { rng, smooth } from '../math.js';

const density = [0.65, 0.69, 0.59, 0.33, 1, 0.57, 0.86, 1];
export const colors = [0xfff2dc, 0xffcc91, 0xe4faff, 0xffddad, 0xe9f7ff, 0xfff1ca, 0xffb345, 0xbdeaff];
const box = 36;
function wrap(x) {
  return x - box * Math.floor(x / box + 0.5);
}

export class Spindrift {
  constructor(id) {
    const rand = rng(727 + id * 31);
    this.id = id;
    this.snow = id === 4 || id === 7;
    this.leaf = id === 6;
    const n = Math.round(560 * density[id]);
    this.seeds = new Float32Array(n * 5);
    for (let i = 0; i < 5 * n; i++) this.seeds[i] = rand();
    this.points = new Float32Array(n * 7);
  }
  // Build small screen-space capsules, retaining the linear depth.
  // A short, fixed exposure with the real velocity vector makes a
  // skimming turn read very differently from a direct approach.
  sample(f, c, t, h, w) {
    if (f.phase !== 'flight' || t === 0 || f.v < 16) return 0;
    const near = smooth((30 - f.terrainDistance) / 26);
    const speed = smooth((f.v - 16) / 30);
    const strength = speed * (this.snow ? 0.78 : 0.16 + 0.64 * near + 0.3 * f.tuck);
    if (strength < 0.035) return 0;
    const focal = h * c.focal;
    const seeds = this.seeds,
      points = this.points;
    const forward = f.vx * c.fx + f.vy * c.fy + f.vz * c.fz;
    const right = f.vx * c.rx + f.vy * c.ry + f.vz * c.rz;
    const up = f.vx * c.ux + f.vy * c.uy + f.vz * c.uz;
    const color = this.leaf ? 0.7 : 1;
    let j = 0;
    for (let i = 0; i < seeds.length; i += 5) {
      const k = seeds[i + 3],
        u = seeds[i + 4];
      const x = wrap(seeds[i] * box + t * (1.25 + 0.8 * u) - c.x);
      const y = wrap(seeds[i + 1] * box - t * (0.24 + 0.78 * k) - c.y);
      const z = wrap(seeds[i + 2] * box - t * 0.52 - c.z);
      const len = x * x + y * y + z * z;
      if (len > 310) continue;
      const d = x * c.fx + y * c.fy + z * c.fz;
      if (d < 1.25) continue;
      const a = (x * c.rx + y * c.ry + z * c.rz) / d,
        b = (x * c.ux + y * c.uy + z * c.uz) / d;
      const sx = w * 0.5 + focal * a,
        sy = h * 0.5 - focal * b;
      if (sx < 0 || sy < 0 || sx > w || sy > h) continue;
      const opacity =
        strength *
        (0.38 + 0.56 * k) *
        smooth((310 - len) / 160) *
        smooth((d - 1.25) / 1.9) *
        (0.14 + 0.86 * smooth((a * a + b * b) / 0.11));
      if (opacity < 0.035) continue;
      const exposure = ((0.004 + u * 0.004) * focal) / d;
      points[j++] = sx;
      points[j++] = sy;
      points[j++] = d;
      points[j++] = (right - a * forward) * exposure;
      points[j++] = (b * forward - up) * exposure;
      points[j++] = Math.min(5, Math.max(h * 0.0009, ((this.leaf ? 0.047 : 0.018) * (0.35 + k) * focal) / d));
      points[j++] = opacity * color;
    }
    return j;
  }
}
