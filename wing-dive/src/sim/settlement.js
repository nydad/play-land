import { clamp, rng, smooth } from '../math.js';
import { spansFor } from './spans.js';
import { compileSpans, sweepSpans } from './vaults.js';
import { hasTunnel, sandstone } from './sandstone.js';
import { downtown } from './downtown.js';
import { BIOMES } from './biomes.js';
import { SIDE, N } from './dem.js';

// The same objects are read by the GPU batch builder, the map painter,
// and the swept collision grid. A cell normally contains fewer than 8 items.
export const TREE = 0,
  HOUSE = 1,
  CRAG = 2;
const TYPE = ['tree', 'building', 'rock'];
const SIZE = 48;
function index(x, z) {
  return x + z * 4096;
}
const cell = (x) => Math.floor(x / SIZE);
export class Contacts {
  constructor(sites) {
    this.sites = sites;
    this.grid = new Map();
    const grid = this.grid;
    for (let i = 0; i < sites.length; i++) {
      const s = sites[i];
      const x0 = cell(s.x - s.w),
        x1 = cell(s.x + s.w),
        z0 = cell(s.z - s.d),
        z1 = cell(s.z + s.d);
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++) {
          const k = index(x, z);
          let b = grid.get(k);
          if (!b) {
            b = [];
            b.top = -1e6;
            b.bottom = 1e6;
            grid.set(k, b);
          }
          b.push(s);
          b.top = Math.max(b.top, s.y + s.h);
          b.bottom = Math.min(b.bottom, s.y);
        }
    }
  }
  // Reuse the sweep bins. This also counts a skim along a façade
  // while the ground altimeter still reads hundreds of metres.
  nearTower(q) {
    const r = Math.sqrt(q.best),
      x1 = cell(q.x + r),
      z1 = cell(-q.n + r);
    for (let z = cell(-q.n - r); z <= z1; z++)
      for (let x = cell(q.x - r); x <= x1; x++) {
        const bin = this.grid.get(index(x, z));
        if (!bin || q.y - r > bin.top || q.y + r < bin.bottom) continue;
        for (const s of bin) {
          if (s.type !== HOUSE || s.roof) continue;
          const u = q.x - s.x,
            v = q.n + s.z;
          const dx = Math.max(Math.abs(u) - s.w, 0),
            dy = Math.max(q.y - s.y - s.h, s.y - q.y, 0),
            dz = Math.max(Math.abs(v) - s.d, 0);
          const dd = dx * dx + dy * dy + dz * dz;
          if (dd < q.best) {
            q.best = dd;
            q.east = u > 0 ? -dx : dx;
            q.north = v > 0 ? -dz : dz;
          }
        }
      }
  }
  sweep(ax, ay, az, bx, by, bz, r, out) {
    const x0 = cell(Math.min(ax, bx) - r),
      x1 = cell(Math.max(ax, bx) + r);
    const z0 = cell(Math.min(az, bz) - r),
      z1 = cell(Math.max(az, bz) + r);
    const lo = Math.min(ay, by) - r,
      hi = Math.max(ay, by) + r;
    out.t = 2;
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) {
        const bin = this.grid.get(index(x, z));
        if (!bin || lo > bin.top || hi < bin.bottom) continue;
        for (let j = 0; j < bin.length; j++) {
          const s = bin[j];
          if (
            lo > s.y + s.h ||
            hi < s.y ||
            Math.min(ax, bx) - r > s.x + s.w ||
            Math.max(ax, bx) + r < s.x - s.w ||
            Math.min(az, bz) - r > s.z + s.d ||
            Math.max(az, bz) + r < s.z - s.d
          )
            continue;
          if (s.type === HOUSE) houseHit(s, ax, ay, az, bx - ax, by - ay, bz - az, r, out);
          else {
            // A trunk plus elongated foliage, or the embedded half of a boulder.
            if (s.type === TREE) {
              ellipsoid(
                s,
                ax,
                ay,
                az,
                bx - ax,
                by - ay,
                bz - az,
                s.w * 0.095 + r,
                s.h * 0.47 + r,
                s.d * 0.095 + r,
                0.355,
                out,
              );
              const pine = s.tile < 4;
              ellipsoid(
                s,
                ax,
                ay,
                az,
                bx - ax,
                by - ay,
                bz - az,
                s.w * (pine ? 0.72 : 0.85) + r,
                s.h * (pine ? 0.44 : 0.378) + r,
                s.d * (pine ? 0.72 : 0.85) + r,
                pine ? 0.528 : 0.58,
                out,
              );
            } else ellipsoid(s, ax, ay, az, bx - ax, by - ay, bz - az, s.w + r, s.h * 0.5 + r, s.d + r, 0.5, out);
          }
        }
      }
    return out.t <= 1;
  }
}
function ellipsoid(s, x, y, z, dx, dy, dz, a, b, c, center, out) {
  const px = (x - s.x) / a,
    py = (y - s.y - center * s.h) / b,
    pz = (z - s.z) / c;
  const rx = dx / a,
    ry = dy / b,
    rz = dz / c;
  const q = px * px + py * py + pz * pz - 1;
  const m = rx * px + ry * py + rz * pz;
  const v = rx * rx + ry * ry + rz * rz;
  const k = m * m - v * q;
  if (q > 0 && (m >= 0 || v < 1e-14 || k < 0)) return;
  const t = q <= 0 ? 0 : (-m - Math.sqrt(k)) / v;
  if (t > 1 || t < 0 || t >= out.t) return;
  const nx = (px + t * rx) / a,
    ny = (py + t * ry) / b,
    nz = (pz + t * rz) / c;
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  out.t = t;
  out.kind = TYPE[s.type];
  out.nx = nx / len;
  out.ny = ny / len;
  out.nz = nz / len;
}
// Clip the pilot's segment to a house with a gabled roof. The two sloping
// planes are the same planes as the triangles of each visible roof.
function houseHit(s, x, y, z, dx, dy, dz, r, out) {
  let lo = 0,
    hi = 1,
    nx = 0,
    ny = 1,
    nz = 0;
  const pitch = s.roof / s.w;
  for (let j = 0; j < (pitch ? 8 : 6); j++) {
    const a = j < 2 ? (j === 0 ? 1 : -1) : j >= 6 ? (j === 6 ? pitch : -pitch) : 0;
    const b = j >= 6 ? 1 : j === 2 ? 1 : j === 3 ? -1 : 0;
    const c = j === 4 ? 1 : j === 5 ? -1 : 0;
    const bound =
      (j < 2 ? s.w : j === 2 ? s.h : j === 3 ? 0 : j < 6 ? s.d : s.h) + r * Math.sqrt(a * a + b * b + c * c);
    const p = (x - s.x) * a + (y - s.y) * b + (z - s.z) * c - bound;
    const v = dx * a + dy * b + dz * c;
    if (Math.abs(v) < 1e-10) {
      if (p > 0) return;
      continue;
    }
    const t = -p / v;
    if (v > 0) hi = Math.min(hi, t);
    else if (t > lo) {
      lo = t;
      nx = a;
      ny = b;
      nz = c;
    }
    if (lo > hi) return;
  }
  if (lo >= out.t) return;
  const k = Math.sqrt(nx * nx + ny * ny + nz * nz);
  out.t = lo;
  out.kind = 'building';
  out.nx = nx / k;
  out.ny = ny / k;
  out.nz = nz / k;
}
export function installContacts(world, sites) {
  const grid = new Contacts(sites);
  const hulls = (world.spanHulls = compileSpans(world));
  world.spans = spansFor(world);
  const rock = (world.sandstone = hasTunnel(world) ? sandstone() : null);
  world.sweep = (ax, ay, az, bx, by, bz, r, out) => {
    grid.sweep(ax, ay, az, bx, by, bz, r, out);
    sweepSpans(hulls, ax, ay, az, bx, by, bz, r, out);
    if (rock) rock.sweep(ax, ay, az, bx, by, bz, r, out);
    return out.t <= 1;
  };
  world.contacts = grid;
}

export function settlement(world, shade) {
  const t = world.theme,
    biome = BIOMES[t],
    prng = rng(779 + t * 34057);
  const features = [],
    paths = [],
    lz = world.lz;
  const survey = world.relief;
  const dark = (x, z) => {
    const p = survey.tile(x, -z);
    const value = shade[p.offset + Math.round((x - p.x) / p.step) + SIDE * Math.round((-z - p.z) / p.step)] >> 3;
    return 0.535 + (0.465 * value) / 31;
  };
  const add = (type, x, y, z, w, h, d, tile, roof = 0) =>
    features.push({ type, x, y, z, w, h, d, tile, roof, light: dark(x, z) * (0.84 + 0.25 * prng()) });
  const hot = t === 1,
    polar = t === 7,
    alpine = t === 4,
    urban = t === 3,
    bay = t === 5;
  const cold = polar || alpine;
  const built = new Set();
  const key = (x, z) => index(Math.floor(x / 8), Math.floor(z / 8));
  const empty = (x, z) => {
    const a = Math.abs(x - lz.x),
      b = Math.abs(z - lz.z);
    return (b < 195 && a < 175) || (z > -2150 && z < 0 && Math.abs(x) < 34);
  };
  // Snap to the same altitudes that the flight model reads, including water.
  function chalet(x, z, city = false) {
    if (empty(x, z)) return false;
    const y = world.ground(x, z);
    if (y < world.water + 1.7 || y > lz.y + (city ? 121 : 245)) return false;
    const w = city ? 8.8 + prng() * 6 : 3 + prng() * 3.25,
      d = city ? 8.7 + prng() * 5.6 : 3 + prng() * 4.65;
    let mn = y,
      mx = y;
    for (let i = -1; i <= 1; i += 2)
      for (let j = -1; j <= 1; j += 2) {
        const h = world.ground(x + i * w, z + j * d);
        mn = Math.min(h, mn);
        mx = Math.max(h, mx);
      }
    if (mx - mn > (city ? 10.5 : 4.95) || mn < world.water + 1) return false;
    for (let i = -w - 2; i < w + 9; i += 6)
      for (let j = -d - 2; j < d + 9; j += 6) if (built.has(key(x + i, z + j))) return false;
    const roof = city ? 0 : 1.8 + prng() * 2.85;
    const top = city
      ? 14 + Math.pow(prng(), 2.8) * Math.max(28, 259 - Math.abs(z - lz.z + 500) * 0.118)
      : (prng() < 0.72 ? 4 : 7.35) + roof + prng() * 1.55;
    for (let i = -w; i < w + 5; i += 7.5) for (let j = -d; j < d + 5; j += 7.5) built.add(key(x + i, z + j));
    add(
      HOUSE,
      x,
      mn - 0.6,
      z,
      w,
      mx - mn + top + 0.6,
      d,
      city ? Math.floor(prng() * 4) + 8 : [0, 3, 4, 5, 7, 12][Math.floor(prng() * 6)],
      roof,
    );
    return true;
  }
  // Terrain-following villages. Roads are drawn into the orthophoto, so
  // neither the settlements nor their shadowing cost a draw call per object.
  const hamlets = polar ? 3 : hot ? 9 : urban ? 17 : cold ? 9 : 32;
  for (let i = 0; i < hamlets; i++) {
    let mx = lz.x + (i % 2 ? -1 : 1) * (232 + prng() * 1020);
    let mz = lz.z + 621 - prng() * 1640;
    if (i < 2) {
      mx = lz.x + (i % 2 ? -247 : 272);
      mz = lz.z - 110;
    }
    const theta = prng() * Math.PI;
    const dx = Math.cos(theta),
      dz = Math.sin(theta);
    const len = 7 + Math.floor(prng() * 11);
    let last = null;
    for (let j = -len; j <= len; j++) {
      const cx = mx + dx * j * 16 + dz * 9 * Math.cos(j * 0.41);
      const cz = mz + dz * j * 16 - dx * 9 * Math.cos(j * 0.41);
      const g = world.ground(cx, cz);
      if (g < world.water + 1 || g > lz.y + 165) {
        last = null;
        continue;
      }
      if (!empty(cx, cz)) {
        if (last && !empty(last.x, last.z)) paths.push([last.x, last.z, cx, cz, 5.3]);
        last = { x: cx, z: cz };
        for (let k = -1; k <= 1; k += 2) {
          if (prng() < 0.38) continue;
          const s = k * (11 + 18 * prng());
          chalet(cx - dz * s, cz + dx * s);
        }
      }
    }
  }
  if (urban) {
    for (let i = -33; i < 34; i++)
      for (let j = -31; j <= 18; j++) {
        if (prng() < 0.36) continue;
        const x = i * 44 - 18,
          z = lz.z + j * 46;
        if (z > lz.z - 181 && Math.abs(x) < 355) continue;
        if (chalet(x, z, true)) paths.push([x - 21, z + 21, x + 22, z + 21, 8], [x - 21, z + 21, x - 21, z - 26, 8]);
      }
  }
  // Weathered outcrops at the upper saddle and ledges below the summit.
  for (let i = 0; i < 1290; i++) {
    const cluster = i < 440;
    const x = (prng() - 0.5) * (cluster ? 135 : 660),
      z = cluster ? 10 - prng() * 247 : -100 - prng() * 1800;
    if (Math.abs(x) < 3.9 && z > -37) continue;
    const y = world.ground(x, z);
    if (y < world.water + 7) continue;
    const radius = (cluster ? 0.32 : 0.87) + prng() ** 2 * (cluster ? 2.8 : 6.2);
    const slope = Math.max(Math.abs(world.ground(x + radius, z) - y), Math.abs(world.ground(x, z - radius) - y));
    if (slope > radius * 1.8 || Math.abs(x) < 3.2) continue;
    add(
      CRAG,
      x,
      y - 0.65 * radius,
      z,
      radius,
      1.4 * radius + radius * prng(),
      radius * (0.65 + prng() * 0.57),
      Math.floor(prng() * 32),
    );
  }
  // Occluded and non-forested regions have no billboard layer. The canopies
  // vary in radius and density within correlated stands.
  const woods = polar ? 0 : hot ? 160 : cold ? 440 : urban ? 575 : 1520;
  for (let j = 0; j < woods; j++) {
    let x0 = (prng() - 0.5) * 2430,
      z0 = 60 - prng() * 6070;
    const mid = j % 3 === 0;
    if (mid) {
      x0 = (prng() - 0.5) * 756;
      z0 = -345 - prng() * 1875;
    }
    let span = 18 + prng() * 100;
    for (let i = 0; i < (mid ? 35 : 45); i++) {
      const x = x0 + span * (prng() + prng() - 1),
        z = z0 + span * (prng() + prng() - 1);
      if (empty(x, z) || built.has(key(x, z))) continue;
      const y = world.ground(x, z);
      if (y < world.water + 1.2 || y > biome.trees + 72 * prng()) continue;
      const a = world.ground(x + 4, z),
        b = world.ground(x, z + 4);
      if (Math.abs(y - a) + Math.abs(y - b) > 5.15) continue;
      const tile = alpine
        ? 2
        : t === 6
          ? prng() < 0.12
            ? 0
            : 3 + Math.floor(prng() * 4)
          : bay
            ? 6 + (prng() > 0.81 ? 1 : 0)
            : hot
              ? 6
              : prng() < 0.56
                ? 0
                : prng() < 0.79
                  ? 1
                  : 7;
      const h =
        (hot ? 2 : 5) + (hot ? 4 : 16) * (0.07 + prng() ** 1.38) * (0.62 + 0.48 * clamp((biome.trees - y) / 140));
      const rad = h * (tile >= 4 ? 0.43 : 0.268);
      add(TREE, x, y - h * 0.11, z, rad, h, rad, tile);
    }
  }
  // Continue stands across the deep basin. Match neighbouring tree types
  // without changing seeded placements on the ridgeline or the landing field.
  const end = features.length;
  for (let i = 0; i < end; i++) {
    const s = features[i];
    if (s.type !== TREE || Math.abs(s.x) < 34 || Math.abs(s.x) >= 68 || s.z > -1360 || s.z <= -2147) continue;
    const x = s.x - Math.sign(s.x) * 34,
      z = s.z + 2.7;
    if (built.has(key(x, z)) || z < lz.z + 600) continue;
    const y = world.ground(x, z);
    if (y < world.water + 1.2 || y > Math.min(lz.y + 145, biome.trees)) continue;
    if (Math.abs(world.ground(x + 4, z) - y) + Math.abs(world.ground(x, z + 4) - y) > 5.15) continue;
    const k = 0.63 + prng() * 0.49;
    add(TREE, x, y - s.h * k * 0.11, z, s.w * k, s.h * k, s.d * k, s.tile);
  }
  if (urban) downtown(world, features, paths, add, HOUSE);
  const spans = spansFor(world);
  return {
    features: features.filter((s) => {
      for (const b of spans)
        if (Math.abs(s.z - b.z) < b.depth * 0.5 + s.d + 4 && Math.abs(s.x - b.x) < b.half + s.w + 5) return false;
      return true;
    }),
    paths,
  };
}
