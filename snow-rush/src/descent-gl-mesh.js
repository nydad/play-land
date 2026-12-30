import * as T from 'three';
import { lerp, TAU } from './course.js';

export function tint(c, gain) {
  return (
    (Math.min(255, (c >>> 16) * gain) << 16) |
    (Math.min(255, ((c >>> 8) & 255) * gain) << 8) |
    Math.min(255, (c & 255) * gain)
  );
}
export const lift = ([x, y, z], dy) => [x, y + dy, z];
export const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
const white = 0xffffff;
// Last atlas cell is a 2×2 sheet of tiny repeating details. The white
// swatch also supports solid vertex colours on the same draw call.
const detail = [
  [0.72, 0.24, 0],
  [0.035, 0.035, 0.43],
  [0.534, 0.536, 0.43],
  [0.035, 0.538, 0.43],
];

// Five static meshes per block, sharing the same material set throughout
// the town. Shadow/particle decals are the only dynamic geometry.
class Quads {
  constructor() {
    this.xyz = [];
    this.uv = [];
    this.rgb = [];
    this.limits = [];
    this.fittings = [];
  }
  vertex(p, c, u, v) {
    this.xyz.push(...p);
    this.rgb.push(c >>> 16, (c >>> 8) & 255, c & 255);
    this.uv.push(u, v);
  }
  add(a, b, c, d, color, tile = -1, bottom = color) {
    const id = tile < 0 ? 31 : tile;
    const [i, j, span] = id >= 31 ? detail[id - 31] : [0.009, 0.009, 0.982];
    const source = Math.min(31, id);
    const u = ((source % 8) + i) / 8,
      v = ((source >> 3) + j) / 4;
    this.vertex(a, color, u, v);
    this.vertex(b, color, u + span / 8, v);
    this.vertex(c, bottom, u + span / 8, v + span / 4);
    this.vertex(d, bottom, u, v + span / 4);
  }
  wash(a, b, c, d, color) {
    this.vertex(a, color, 0, 0);
    this.vertex(b, color, 1, 0);
    this.vertex(c, color, 1, 1);
    this.vertex(d, color, 0, 1);
  }
  bake(root, material, order = 0) {
    const n = this.xyz.length / 3;
    if (!n) return;
    const idx = n < 65536 ? new Uint16Array(n * 1.5) : new Uint32Array(n * 1.5);
    for (let i = 0, k = 0; i < n; i += 4) {
      idx[k++] = i;
      idx[k++] = i + 1;
      idx[k++] = i + 2;
      idx[k++] = i;
      idx[k++] = i + 2;
      idx[k++] = i + 3;
    }
    const geo = new T.BufferGeometry();
    geo.setIndex(new T.BufferAttribute(idx, 1));
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3));
    geo.setAttribute('color', new T.Uint8BufferAttribute(this.rgb, 3, true));
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    if (this.limits.length) geo.setAttribute('limits', new T.Float32BufferAttribute(this.limits, 4));
    if (this.fittings.length) geo.setAttribute('fittings', new T.Float32BufferAttribute(this.fittings, 4));
    geo.computeBoundingSphere();
    const m = new T.Mesh(geo, material);
    m.matrixAutoUpdate = false;
    m.renderOrder = order;
    root.add(m);
    return m;
  }
}

export class CityBlock {
  constructor(v, lean) {
    this.v = v;
    this.theme = v.theme;
    this.lean = lean;
    this.road = new Quads();
    this.halo = new Quads();
    this.roof = new Quads();
    this.panel = new Quads();
    this.q = new Quads();
  }
  bake(parent, paint) {
    this.q.bake(parent, paint.wall);
    this.roof.bake(parent, paint.roof, -1);
    this.panel.bake(parent, paint.panel, -1);
    this.road.bake(parent, paint.ground, 1);
    this.halo.bake(parent, paint.halo, 4);
  }
  veil([x, y, z], width, height, color) {
    this.halo.wash(
      [x - width, y + height, z],
      [x + width, y + height, z],
      [x + width, y - height, z],
      [x - width, y - height, z],
      color,
    );
  }
  billboard([x, y, z], width, height, tile, color = white) {
    this.q.add(
      [x - width, y + height, z],
      [x + width, y + height, z],
      [x + width, y - height, z],
      [x - width, y - height, z],
      color,
      tile,
    );
  }
  bar(a, b, r, c) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 0.01,
      d = Math.hypot(dx, dz);
    const ux = d ? (r * dz) / d : r,
      uz = d ? (-r * dx) / d : 0;
    const vx = (-dy * uz) / len,
      vz = (dy * ux) / len,
      vy = (dx * uz - dz * ux) / len;
    const verts = ([x, y, z]) => [
      [x + ux, y, z + uz],
      [x + vx, y + vy, z + vz],
      [x - ux, y, z - uz],
      [x - vx, y - vy, z - vz],
    ];
    const l = verts(a),
      rgt = verts(b);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.q.add(l[i], rgt[i], rgt[j], l[j], tint(c, [0.8, 0.6, 0.9, 1.08][i]));
    }
  }
  ring(x, y, z, r, R, h, c, n = 8, ruffle = 0, phase = 0) {
    let p0, p1;
    for (let i = 0; i <= n; i++) {
      const a = (TAU * i) / n,
        dx = Math.cos(a),
        dz = Math.sin(a);
      const fringe = r * (1 + ruffle * Math.sin(5 * a + phase));
      const u = [x + fringe * dx, y + ruffle * Math.cos(a * 3 + phase), z + fringe * dz],
        v = [x + R * dx, y + h, z + R * dz];
      if (i) {
        const shade = tint(c, 0.72 + 0.35 * Math.max(0.54 * dz - 0.84 * dx, 0));
        this.q.add(p1, v, u, p0, shade, -1, tint(shade, 0.77));
      }
      p0 = u;
      p1 = v;
    }
  }
}

// Soil and paving follow the same bank and grade as the simulation.
// Beyond the retaining wall the two coastal levels have a sea view.
export function street(block, start, end) {
  const { v, theme, road } = block;
  const coastal = theme === 2 || theme === 6;
  const dye = [0x837e96, 0x947c82, 0x9c9eb3, 0x817694, 0x998985, 0x81849d, 0x9a9caf, 0xac8f87][theme];
  const steps = Math.ceil((end - start) / 3);
  const row = (i) => {
    const s = lerp(start, end, i / steps),
      center = v.center(s),
      w = v.width(s);
    const dx = 1.55 * (v.ground(center, -s - 1) - v.ground(center, -s + 1));
    const stations = [
      -w - 84,
      -w - 35,
      -w - 14,
      -w - 3,
      -w,
      -0.75 * w,
      -0.5 * w,
      -0.25 * w,
      0,
      0.25 * w,
      0.5 * w,
      0.75 * w,
      w,
      w + 3,
      w + 14,
    ];
    if (coastal) stations.push(w + 20, w + 21, w + 27, w + 44, w + 122);
    else stations.push(w + 36, w + 84);
    return stations.map((x) => {
      const water = coastal ? Math.max(0, Math.min(1, x - w - 20)) : 0;
      const p = [x + center, v.ground((water ? w + 20 : x) + center, -s) - 2.7 * water, -s];
      return () => {
        road.vertex(p, dye, x, s);
        road.limits.push(w, 0.72 + dx, water, 0);
      };
    });
  };
  let prev = row(0);
  for (let i = 1; i <= steps; i++) {
    const next = row(i);
    for (let k = 1; k < next.length; k++) {
      prev[k - 1]();
      prev[k]();
      next[k]();
      next[k - 1]();
    }
    prev = next;
  }
}
