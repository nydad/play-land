import { clamp, rng } from '../math.js';
import { BORE_WRAP, hasTunnel, sandstone } from './sandstone.js';
import { H, W, LEFT, SOUTH } from './fields.js';
import { ARCH_STEPS, RAIL_HEIGHT, RAIL_WIDTH, barrel, crest, spansFor } from './spans.js';

// In metres relative to the centre crown. All geometry is opaque and outward
// wound. Each quad has one set of sun and sky coefficients shared by the
// depth-buffered rasterizer and WebGL. Only the near detail shader differs.
const CLIFF = 0,
  LIMESTONE = 1,
  STEEL = 2,
  ASHLAR = 3,
  ROAD = 4,
  LIGHT = 5,
  PLATE = 6,
  RIB = 7,
  BLOCK = 8,
  WEB = 9,
  BALLAST = 10;
const rockColors = {
  1: [0xac624b, 0x8f3d2c], // Red sandstone
  4: [0xd9e8ec, 0x7891b0], // Glacial till
  5: [0xd8996a, 0x965942], // Coastal sandstone
  7: [0xa6d1e5, 0x5078a5], // Polar ice
};

function model(data, b) {
  const { world, info } = data;
  const { half, radius: r, pier, rise, top, count } = b,
    d = b.depth / 2,
    pitch = r * 2 + pier;
  const random = rng(521 + world.theme * 97 + b.id * 3);
  const rock = b.style === 'rock',
    steel = b.style === 'steel';
  const [sand, rust] = rockColors[world.theme] || [info.stone, info.stone];
  const wall = steel ? 0x27364a : 0xc79067,
    trim = steel ? 0xff5324 : 0xffe6bb;
  const edge = steel ? 1.78 : 2.2;
  const deck = top - (steel ? 1.56 : 1.3);
  const [sx, sy, sz] = info.sun;
  const tint = info.sunlight;
  const night = world.theme === 7;
  const vertices = [],
    indices = [];
  let low = -rise;
  function face(a, p, q, j, color, kind, dark = 1, bright = dark) {
    // First two points form the lower (or near) edge.
    const ax = p[0] - a[0],
      ay = p[1] - a[1],
      az = p[2] - a[2];
    const bx = j[0] - a[0],
      by = j[1] - a[1],
      bz = j[2] - a[2];
    const x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx;
    const h = Math.hypot(x, y, z);
    if (h < 1e-6) return;
    const m = vertices.length / 9;
    const sky = (night ? 0.51 : 0.75) + (0.14 * y) / h;
    const sun = Math.max(0, (x * sx + y * sy + z * sz) / h) * (night ? 0.48 : 0.6);
    const axis = Math.abs(y) > Math.abs(z) && Math.abs(y) > Math.abs(x) ? 1 : Math.abs(x) > Math.abs(z) ? 0 : 2;
    const red = (color >> 16) * (kind === LIGHT ? 1 : sky * (night ? 0.65 : 0.95) + (sun * (tint >> 16)) / 255);
    const green =
      ((color >> 8) & 255) * (kind === LIGHT ? 1 : sky * (night ? 0.88 : 1) + (sun * ((tint >> 8) & 255)) / 255);
    const blue = (color & 255) * (kind === LIGHT ? 1 : sky * 1.12 + (sun * (tint & 255)) / 255);
    const mapped = kind === PLATE || kind === BLOCK || kind === RIB;
    function vertex(pt, ambient, u, v) {
      const px = pt[0],
        py = pt[1],
        pz = pt[2];
      vertices.push(
        b.x + px,
        b.y + py,
        b.z + pz,
        mapped ? u : axis === 0 ? pz : px,
        mapped ? v : axis === 1 ? pz : py,
        Math.min(255, red * ambient),
        Math.min(255, green * ambient),
        Math.min(255, blue * ambient),
        kind,
      );
    }
    vertex(a, dark, 0, 0);
    vertex(p, dark, 1, 0);
    vertex(q, bright, 1, 1);
    vertex(j, bright, 0, 1);
    indices.push(m, m + 1, m + 2, m, m + 2, m + 3);
  }

  function cap(l, R, h, a, z, col, mat, dark, bright) {
    face([l, h, z], [R, h, z], [R, h, a], [l, h, a], col, mat, dark, bright);
  }
  function end(x, h, t, s, col, mat, dark, bright, a = -d, z = d) {
    face(
      [x, h, s > 0 ? z : a],
      [x, h, s > 0 ? a : z],
      [x, t, s > 0 ? a : z],
      [x, t, s > 0 ? z : a],
      col,
      mat,
      dark,
      bright,
    );
  }
  // Slice on both the two-metre crest grid and the 32-key irregular barrel.
  // Combining the two sets of cuts reproduces the two swept contours exactly.
  function rockPanel(l, R, h, t) {
    let i = Math.floor((l + half) * 0.5) + 1;
    const height = (x) => {
      const x0 = Math.floor((x + half) * 0.5) * 2 - half;
      const a = crest(b, x0) - b.y;
      return a + (crest(b, x0 + 2) - b.y - a) * (x - x0) * 0.5;
    };
    let a = l,
      lo = h,
      hi = height(l);
    while (a < R) {
      const p = Math.min(R, i++ * 2 - half);
      const y = h + ((t - h) * (p - l)) / (R - l),
        z = height(p);
      if (p - a > 1e-6) {
        face([a, hi, d], [p, z, d], [p, z, -d], [a, hi, -d], sand, CLIFF);
        const base = 0.65 + clamp((lo + rise) / rise) * 0.29;
        panel([a, lo], [p, y], [p, z], [a, hi], sand, CLIFF, base, 1.08);
      }
      a = p;
      lo = y;
      hi = z;
    }
  }

  function support(l, R, outerL, outerR) {
    let floor = -rise - 5;
    for (let i = 0, n = Math.ceil((R - l) / 3); i <= n; i++)
      for (let k = 0; k <= 4; k++) {
        floor = Math.min(floor, world.ground(b.x + l + ((R - l) * i) / n, b.z - d + (d * k) / 2) - b.y - 12);
      }
    low = Math.min(low, floor);
    const cornice = -rise;
    const col = rock ? rust : steel ? 0x98a5aa : wall;
    const kind = rock ? CLIFF : LIMESTONE;
    end(l, floor, outerL ? crest(b, l) - b.y : cornice, -1, col, kind, 0.61, 0.95);
    end(R, floor, outerR ? crest(b, R) - b.y : cornice, 1, col, kind, 0.61, 0.95);
    if (rock) rockPanel(l, R, floor, floor);
    else abutment(l, R, outerL, outerR, floor);
  }
  // Decorative relief stays inside 14 cm of the swept section. Panels are
  // contiguous where possible: no coplanar layers or transparent textures.
  function panel(a, f, j, g, color, mat, shade = 1, light = shade, offset = 0) {
    const z = d + offset;
    const outer = (v) => [v[0], v[1], z];
    const inner = (v) => [v[0], v[1], -z];
    face(outer(a), outer(f), outer(j), outer(g), color, mat, shade, light);
    face(inner(f), inner(a), inner(g), inner(j), color, mat, shade, light);
  }
  function band(l, h, R, t, color, mat, shade = 1, light = shade, offset = 0) {
    panel([l, h], [R, h], [R, t], [l, t], color, mat, shade, light, offset);
  }
  function strut(x, y, u, v, width, col, offset) {
    const k = (width * 0.5) / Math.hypot(u - x, v - y),
      ax = (v - y) * k,
      ay = (x - u) * k;
    panel([x + ax, y + ay], [u + ax, v + ay], [u - ax, v - ay], [x - ax, y - ay], col, STEEL, 0.74, 1.26, offset);
  }
  function abutment(l, R, outerL, outerR, floor) {
    const A = l + (outerL ? 0 : edge),
      B = R - (outerR ? 0 : edge);
    const base = -rise - 2.5;
    const col = steel ? 0x98a5aa : wall;
    const center = (A + B) / 2;
    const offset = Math.min(steel ? 2.1 : 2.54, (R - l) * 0.36);
    band(l, floor, R, base, col, LIMESTONE, 0.48, 1.14);
    band(l, base, R, base + 0.46, steel ? 0x394655 : 0x6c4733, STEEL);
    band(l, base + 0.46, R, -rise - 0.34, steel ? 0xf2d8c1 : trim, ASHLAR);
    band(l, -rise - 0.34, R, -rise, steel ? 0x752c21 : 0x896552, STEEL);
    band(A, -rise, B, deck, wall, steel ? WEB : LIMESTONE, 1, 0.76);
    if (outerL || outerR) return;
    const W = offset * 0.66;
    if (steel) {
      // Cast concrete flutes, compression shoe and vertical stiffener.
      for (const s of [-1, 1]) {
        const x = center + s * offset;
        band(x - 0.56, floor, x + 0.56, base, 0x536675, STEEL, 0.64, 1.12, 0.034);
        band(x - 0.34, floor, x - 0.13, base, 0xa7bdbc, STEEL, 0.67, 1.14, 0.086);
      }
      band(l, base - 3.72, R, base - 2.7, trim, STEEL, 0.85, 1.11, 0.11);
      band(l, base - 2.7, R, base - 2.26, 0xfff7db, STEEL, 1, 1, 0.11);
      band(center - W, -rise, center + W, deck, trim, STEEL, 0.79, 1.1, 0.055);
      band(center - W * 0.32, -rise, center + W * 0.32, deck, 0x76261a, STEEL, 1, 0.79, 0.11);
      for (let y = -rise + 2.8; y < deck - 0.45; y += 6)
        band(center - W, y, center + W, y + 0.36, 0xe69f6c, STEEL, 1, 1, 0.128);
    } else {
      // Tapered limestone buttress with a dark recess, double cornice,
      // brass trim, and a warm light facing the approach on both sides.
      panel(
        [center - offset, base],
        [center + offset, base],
        [center + W, deck],
        [center - W, deck],
        0xf6cfaa,
        ASHLAR,
        0.76,
        1.04,
        0.041,
      );
      const lo = -rise + 1,
        hi = deck - 4;
      band(center - W * 0.71, lo, center + W * 0.71, hi, 0x633829, ASHLAR, 0.73, 0.86, 0.071);
      band(center - W * 0.48, lo + 0.34, center + W * 0.48, hi - 0.34, 0xad6343, ASHLAR, 1, 0.78, 0.106);
      band(center - offset, hi, center + offset, hi + 0.58, 0x6b4436, STEEL, 1, 1, 0.118);
      band(center - offset, hi + 0.58, center + offset, hi + 1.04, trim, STEEL, 1.11, 1.13, 0.118);
      band(center - 1, deck - 2.55, center + 1, deck - 0.63, 0x412c28, STEEL, 0.91, 1.15, 0.086);
      band(center - 0.67, deck - 2.21, center + 0.67, deck - 0.92, 0xffab34, LIGHT, 1, 1, 0.124);
      band(center - 0.48, deck - 2.04, center + 0.48, deck - 1.09, 0xffefd6, LIGHT, 1, 1, 0.14);
    }
  }
  // Diagonals start at the high, inner side of each bay. The whole
  // truss remains outside the elliptical cut-out, even on steep spans.
  function truss(center) {
    const R = r + edge;
    const spans = r > 32 ? 6 : 4;
    const y = (x) => -rise + (rise + edge) * Math.sqrt(1 - (x / R) ** 2);
    for (const sign of [-1, 1]) {
      for (let k = 0; k < spans; k++) {
        const x = (R * k) / spans,
          u = (R * (k + 1)) / spans;
        const h = y(x),
          v = y(u);
        const l = center + sign * x,
          q = center + sign * u;
        const orange = world.theme === 6 ? 0xec4e25 : 0xff6a35;
        strut(l, h + 0.09, q, deck - 0.25, 0.74, orange, 0.075);
        strut(q, v - 0.24, q, deck, 0.87, trim, 0.095);
        band(q - 0.66, deck - 1.22, q + 0.66, deck, 0xffb46b, PLATE, 1, 0.86, 0.115);
        if (k > 0) band(l - 0.65, h - 0.41, l + 0.65, h + 1.03, orange, PLATE, 0.84, 1.1, 0.121);
      }
    }
    strut(center, edge, center, deck, 0.63, trim, 0.126);
  }
  // Shared strips keep the vault's polygonal envelope identical to the
  // simulation. The local texture coordinates follow each voussoir.
  function masonry(point, i) {
    const [a, h] = point(i, 0),
      [p, t] = point(i + 1, 0);
    const [A, H1] = point(i, edge),
      [P, T] = point(i + 1, edge);
    const interior = steel ? 0xb64e33 : 0xb38f73;
    const mat = steel ? RIB : BLOCK;
    const shade = steel ? 0.64 : 0.54;
    face([a, h, -d], [p, t, -d], [p, t, 0], [a, h, 0], interior, steel ? WEB : ASHLAR, 0.98, shade);
    face([a, h, 0], [p, t, 0], [p, t, d], [a, h, d], interior, steel ? WEB : ASHLAR, shade, 0.98);
    const key = i === ARCH_STEPS / 2 || i === ARCH_STEPS / 2 - 1;
    const brightness = steel ? 1 : 0.79 + random() * 0.27;
    const color = key ? (steel ? 0xffedc2 : 0xcf5029) : trim;
    const a0 = [a, h],
      a1 = [p, t],
      g0 = [A, H1],
      g1 = [P, T];
    panel(a0, a1, g1, g0, color, mat, brightness, brightness * 1.04);
    panel(g0, g1, [P, deck], [A, deck], wall, steel ? WEB : LIMESTONE, steel ? 1.16 : 1, 0.64);
    if (key) {
      const joint = i === ARCH_STEPS / 2 ? 0 : 1;
      const [l, y] = point(i + joint * 0.61, 0.64),
        [R, u] = point(i + 1 - (1 - joint) * 0.61, 0.64);
      panel([l, y], [R, u], [R, u + 0.72], [l, y + 0.72], 0xffbd58, LIGHT, 1, 1, 0.092);
    }
  }

  // Atlas-free deck. Lane stripes and track rails are inlaid rather than
  // coplanar decals, so even distant spans are stable on 16-bit depth.
  function roadway() {
    const a = -half,
      z = half,
      k = d - RAIL_WIDTH;
    const base = steel ? 0x333946 : 0x776457;
    function strip(l, h, col = base, kind = ROAD, lower = 1, upper = lower) {
      cap(a, z, top, l, h, col, kind, upper, lower);
    }
    for (const s of [-1, 1]) {
      const border = steel ? k - 1.41 : 1.47;
      const end = k - 0.53;
      const shade = sz * s > 0 ? 0.54 : 0.75;
      strip(s < 0 ? -k : end, s < 0 ? -end : k, base, ROAD, s < 0 ? shade : 0.97, s < 0 ? 0.97 : shade);
      strip(s < 0 ? -end : border, s < 0 ? -border : end, steel ? 0x736c66 : 0xb3a48f, ROAD, 0.78);
      if (steel) {
        strip(s < 0 ? -border : border - 0.154, s < 0 ? -border + 0.154 : border, 0xf1e5ce, STEEL);
        strip(s < 0 ? -border + 0.154 : 0.105, s < 0 ? -0.105 : border - 0.154);
      } else {
        const zz = s * 0.74;
        strip(s < 0 ? -border : zz + 0.104, s < 0 ? zz - 0.104 : border, base, BALLAST);
        strip(zz - 0.104, zz - 0.051, 0x382b25, STEEL);
        strip(zz - 0.051, zz + 0.051, 0xd7d6d1, STEEL);
        strip(zz + 0.051, zz + 0.104, 0x433029, STEEL);
      }
    }
    if (steel) {
      for (let x = a; x < z; x += 10) {
        const right = Math.min(z, x + 5.4);
        cap(x, right, top, -0.105, 0.105, 0xffe4a1, STEEL);
        if (right < z) cap(right, Math.min(x + 10, z), top, -0.105, 0.105, base, ROAD);
      }
    } else strip(-0.636, 0.636, base, BALLAST);

    band(a, deck, z, deck + 0.25, steel ? 0x780d09 : 0x573324, STEEL);
    band(a, deck + 0.25, z, top - 0.24, steel ? trim : 0xd1976a, steel ? STEEL : ASHLAR, 0.93, 1.12);
    band(a, top - 0.24, z, top, 0x47352e, STEEL);
    band(a, top, z, top + RAIL_HEIGHT, steel ? 0xf8dabe : 0xf6cfa4, STEEL, 0.83, 1.29);
    for (const s of [-1, 1]) {
      const x0 = s * half,
        x1 = -x0,
        inside = s * k,
        lip = top + RAIL_HEIGHT;
      face([x0, top, inside], [x1, top, inside], [x1, lip, inside], [x0, lip, inside], 0xaaa397, STEEL, 0.6, 1);
      cap(a, z, top + RAIL_HEIGHT, s === 1 ? k : -d, s === 1 ? d : -k, 0xe7d7bc, STEEL);
      end(half * s, top, top + RAIL_HEIGHT, s, trim, STEEL, 1, 1, -d, -k);
      end(half * s, top, top + RAIL_HEIGHT, s, trim, STEEL, 1, 1, k, d);
    }
    const lights = Math.floor((half - 0.5) / 7);
    for (let i = -lights; i <= lights; i++) {
      const x = 7 * i;
      band(x - 0.4, top - 0.24, x + 0.4, top + RAIL_HEIGHT, steel ? 0x38383f : 0x61463b, STEEL, 0.88, 1.06, 0.033);
      band(x - 0.29, top + 0.07, x + 0.29, top + 0.61, 0xffcc75, LIGHT, 1, 1, 0.121);
    }
  }
  function arch(cx, j) {
    const N = ARCH_STEPS;
    function point(k, o) {
      if (o === 0) {
        const v = barrel(b, j, k);
        return [v.u, v.y - b.y];
      }
      const angle = Math.PI * (k / N - 0.5);
      return [cx + (r + o) * Math.sin(angle), -rise + (rise + o) * Math.cos(angle)];
    }
    if (steel) truss(cx);
    for (let i = 0; i < N; i++) {
      if (!rock) {
        masonry(point, i);
        continue;
      }
      const [a, h] = point(i, 0),
        [p, t] = point(i + 1, 0);
      face([a, h, -d], [p, t, -d], [p, t, 0], [a, h, 0], rust, CLIFF, 0.93, 0.56);
      face([a, h, 0], [p, t, 0], [p, t, d], [a, h, d], rust, CLIFF, 0.56, 0.93);
      rockPanel(a, p, h, t);
    }
  }
  let start = -half;
  for (let k = 0; k < count; k++) {
    const center = (k - (count - 1) * 0.5) * pitch;
    support(start, center - r, k === 0, false);
    arch(center, k - (count - 1) * 0.5);
    start = center + r;
  }
  support(start, half, false, true);
  if (!rock) roadway();
  const high = top + (rock ? 6.1 : RAIL_HEIGHT);
  return {
    vertices: Float32Array.from(vertices),
    indices: Uint16Array.from(indices),
    bounds: { x: b.x, y: b.y + (low + high) / 2, z: b.z, rx: half, ry: (high - low) / 2, rz: d + 0.2 },
  };
}

// A quarter-metre section is sufficient to cast onto a 2 m light field.
// Sample the actual irregular arch profiles once, never per shadow ray.
function silhouette(b) {
  const half = Math.ceil(4 * b.half);
  const n = (b.count - 1) / 2;
  const base = new Float32Array(2 * half + 1);
  const top = new Float32Array(base.length);
  base.fill(-Infinity);
  for (let j = -n; j <= n; j++) {
    let a = barrel(b, j, 0);
    for (let i = 1; i <= ARCH_STEPS; i++) {
      const q = barrel(b, j, i);
      const slope = (q.y - a.y) / (q.u - a.u);
      for (let x = Math.ceil(a.u * 4); x < q.u * 4; x++) base[half + x] = a.y + (x * 0.25 - a.u) * slope;
      a = q;
    }
  }
  for (let x = -half; x <= half; x++) top[x + half] = crest(b, x * 0.25);
  return { half, base, top };
}

// Cast once into the existing terrain light map. At each 2 m texel trace
// the ray to the biome sun only over the interval inside the slab, skipping
// the empty space between the camera, the mountainside and each arch.
function castShadow({ world, photo, info }, b) {
  const [sx, sy, sz] = info.sun;
  const { half, base, top } = silhouette(b);
  const rock = b.style === 'rock',
    height = b.y + b.top + (rock ? 6 : RAIL_HEIGHT);
  const x = b.x - LEFT,
    y = SOUTH - b.z,
    h = b.depth * 0.5,
    reach = 335;
  const invZ = 1 / sz,
    projectedDepth = h * Math.abs(invZ);
  const v0 = Math.max(0, Math.ceil((y - h + Math.min(0, sz * reach)) * 0.5));
  const v1 = Math.min(H - 1, Math.floor((y + h + Math.max(0, sz * reach)) * 0.5));
  for (let v = v0; v <= v1; v++) {
    const z = y - 2 * v;
    const first = Math.max(0, -z * invZ - projectedDepth);
    const last = Math.min(reach, -z * invZ + projectedDepth);
    const u0 = Math.max(0, Math.ceil((x - b.half - Math.max(sx * first, sx * last)) * 0.5));
    const u1 = Math.min(W - 1, Math.floor((x + b.half - Math.min(sx * first, sx * last)) * 0.5));
    for (let u = u0; u <= u1; u++) {
      const g = world.ground(LEFT + u * 2, SOUTH - v * 2);
      const end = Math.min(last, (height - g) / sy);
      if (first > end) continue;
      const start = u * 2 - x;
      const count = Math.max(1, Math.ceil((end - first) * 0.33));
      for (let i = 0; i <= count; i++) {
        const t = first + ((end - first) * i) / count,
          dx = start + sx * t;
        if (Math.abs(dx) > b.half) continue;
        const alt = g + t * sy,
          k = half + Math.round(dx * 4);
        if (alt < base[k]) continue;
        if (alt > top[k] && (rock || Math.abs(z + t * sz) < h - RAIL_WIDTH)) continue;
        const at = 4 * (v * W + u);
        photo[at] = Math.max(photo[at], 204 * clamp((reach - t) / 104));
        break;
      }
    }
  }
}

export function buildBridges(data) {
  const models = spansFor(data.world).map((b) => {
    castShadow(data, b);
    return model(data, b);
  });
  if (hasTunnel(data.world)) models.push(bluff(data));
  return models;
}
export function uploadBridges(api, alloc, models) {
  if (!models.length) return [];
  const scratch = alloc(Math.max(...models.map((o) => o.vertices.length / 9)) * api.point_size());
  return models.map(({ vertices, indices, bounds }) => {
    const v = alloc(vertices.byteLength),
      ii = alloc(indices.length * 4);
    const src = new Float32Array(api.memory.buffer, v, vertices.length);
    src.set(vertices);
    for (let i = 0; i < src.length; i += 9) {
      src[i + 3] *= 0.0625;
      src[i + 4] *= 0.0625;
      const kind = src[i + 8];
      if (kind === CLIFF) {
        src[i + 3] *= 0.41;
        src[i + 4] *= 0.56;
      }
      src[i + 8] =
        kind === CLIFF
          ? 0
          : kind === LIMESTONE || kind === ASHLAR || kind === ROAD || kind === BLOCK || kind === BALLAST
            ? 1
            : 2;
    }
    new Uint32Array(api.memory.buffer, ii, indices.length).set(indices);
    return { ...bounds, v, ii, scratch, elements: indices.length, material: 0, limit: 5700 };
  });
}

// Project the formation once into the sun's YZ plane. The same depth
// samples shade eroded ledges, the opening and the receiving canyon wall.
// Copper Mesa's low sun is predominantly from the west (negative X).
function mesaShade({ world, info, photo }, faces) {
  const [sx, sy, sz] = info.sun;
  const fy = sy / sx,
    fz = sz / sx;
  const w = 512,
    h = 512;
  const buffer = new Float32Array(w * h).fill(Infinity);
  const u = (z, x) => z + 1640 - x * fz;
  const v = (y, x) => y - 1230 - x * fy;
  for (const { a, b, c } of faces) {
    const x = u(a[2], a[0]),
      y = v(a[1], a[0]);
    const bx = u(b[2], b[0]),
      by = v(b[1], b[0]);
    const cx = u(c[2], c[0]),
      cy = v(c[1], c[0]);
    const det = (bx - x) * (cy - y) - (by - y) * (cx - x);
    if (Math.abs(det) < 1e-6) continue;
    const i0 = Math.max(0, Math.ceil(Math.min(x, bx, cx)));
    const i1 = Math.min(w - 1, Math.floor(Math.max(x, bx, cx)));
    const j0 = Math.max(0, Math.ceil(Math.min(y, by, cy)));
    const j1 = Math.min(h - 1, Math.floor(Math.max(y, by, cy)));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const s = ((i - x) * (cy - y) - (j - y) * (cx - x)) / det;
        const t = ((bx - x) * (j - y) - (by - y) * (i - x)) / det;
        if (s < 0 || t < 0 || s + t > 1) continue;
        const k = i + j * w;
        buffer[k] = Math.min(buffer[k], a[0] + s * (b[0] - a[0]) + t * (c[0] - a[0]));
      }
    }
  }
  function depth(x, y, z) {
    const a = Math.round(u(z, x)),
      b = Math.round(v(y, x));
    return a < 0 || a >= w || b < 0 || b >= h ? -Infinity : x - buffer[a + b * w];
  }
  for (let z = -1510; z <= -1090; z += 2) {
    for (let x = -172; x <= 440; x += 2) {
      const d = depth(x, world.ground(x, z), z);
      if (d < 1) continue;
      const k = 2 * ((SOUTH - z) * W + (x - LEFT));
      photo[k] = Math.max(photo[k], 211 * clamp((325 - d) / 130));
    }
  }
  return depth;
}

// In the gallery UVs wrap around the bore, giving the rock maps a
// continuous grain through the turn towards daylight. Cooler skylight in
// the throat grades into reflected red light, then direct sun at the lip.
function bluff(data) {
  const { faces, bounds } = sandstone();
  const depth = mesaShade(data, faces);
  const [sx, sy, sz] = data.info.sun;
  const vertices = [],
    indices = [];
  const normal = new Map();
  for (const f of faces) {
    for (const p of [f.a, f.b, f.c]) {
      let m = normal.get(p);
      if (!m) {
        m = { x: 0, y: 0, z: 0, slots: [] };
        normal.set(p, m);
      }
      m.x += f.nx;
      m.y += f.ny;
      m.z += f.nz;
    }
  }
  for (const [p, m] of normal) {
    const d = Math.hypot(m.x, m.y, m.z) || 1;
    m.x /= d;
    m.y /= d;
    m.z /= d;
    const [x, y, z] = p;
    const level = y + 1.7 * Math.sin(0.07 * x + 0.032 * z) + 0.86 * Math.sin(0.11 * z + 0.045 * x);
    m.silt = 0.9 + 0.105 * Math.sin(level * 0.46) + 0.053 * Math.sin(level * 1.34);
    m.glaze = Math.max(0, Math.cos(level * 0.16 - 0.008 * x)) ** 7;
    m.light = clamp(1.2 - depth(x, y, z) * 0.21);
  }
  function emit(p, f) {
    const m = normal.get(p);
    // Share points except at the two lips and the UV seam at the floor.
    const bore = f.side === 0;
    const seam = bore && p[3] < f.a[3];
    const slot = seam ? 3 : f.side;
    if (m.slots[slot] !== undefined) {
      indices.push(m.slots[slot]);
      return;
    }
    const [x, y, z] = p;
    const { x: nx, y: ny, z: nz } = m;
    const direct = Math.max(0, nx * sx + ny * sy + nz * sz) * m.light;
    const garnish = Math.max(0, ny);
    const glow = bore
      ? 0.66 * Math.exp((z + 1310) / 18) + Math.exp((-z - 1470) / 21) * (1.2 + 0.47 * nx + 0.17 * ny)
      : 0;
    const light = bore ? 0.17 + glow * 0.74 : 0.64 + 0.135 * ny + 0.12 * garnish;
    const dust = m.glaze + 0.28 * garnish;
    const k = m.silt;
    const u = bore ? -z + x * 0.24 : f.side === 1 ? x : x * 0.8 + y * 0.18;
    const v = bore ? (seam ? BORE_WRAP : p[3]) : f.side === 1 ? y : -z;
    const red = (202 + 39 * dust) * (light + 0.65 * direct) + glow * 58;
    const green = (96 + 45 * dust) * (light + 0.59 * direct) + glow * 37 + (bore ? 6 : 3);
    const blue = (63 + 23 * dust) * (light + 0.42 * direct) + (bore ? 20 : 17);
    m.slots[slot] = vertices.length / 9;
    indices.push(m.slots[slot]);
    vertices.push(x, y, z, u, v, Math.min(255, red * k), Math.min(255, green * k), Math.min(255, blue * k), CLIFF);
  }
  for (const f of faces) {
    emit(f.a, f);
    emit(f.b, f);
    emit(f.c, f);
  }
  const { x0, x1, y0, y1, z0, z1 } = bounds;
  return {
    vertices: Float32Array.from(vertices),
    indices: Uint16Array.from(indices),
    bounds: {
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      z: (z0 + z1) / 2,
      rx: (x1 - x0) / 2,
      ry: (y1 - y0) / 2,
      rz: (z1 - z0) / 2,
    },
  };
}
