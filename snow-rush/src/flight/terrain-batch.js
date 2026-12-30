import * as T from 'three';

export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(n, hi));
export const mix = (a, b, t) => a + t * (b - a);
export const TAU = Math.PI * 2;
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

export const lift = (a, h) => [a[0], a[1] + h, a[2]];
export const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export function tint(c, v) {
  return (
    (clamp((c >> 16) * v, 0, 255) << 16) | (clamp(((c >> 8) & 255) * v, 0, 255) << 8) | clamp((c & 255) * v, 0, 255)
  );
}

function used(array, n) {
  if (array.length > 1.22 * n && array.length - n > 65536) return array.slice(0, n);
  return array.subarray(0, n);
}
function larger(old) {
  const a = new old.constructor(Math.max(128, Math.ceil(old.length * 1.35)));
  a.set(old);
  return a;
}
// The terrain vertex shader normalises interpolated normals. Calculate the
// area-weighted sum directly into typed arrays instead of making Vector3s.
function surfaceNormals(geo) {
  const p = geo.attributes.position.array,
    ids = geo.index.array,
    n = new Float32Array(p.length);
  for (let i = 0; i < ids.length; i += 3) {
    const a = 3 * ids[i],
      b = 3 * ids[i + 1],
      c = 3 * ids[i + 2];
    const ax = p[b] - p[a],
      ay = p[b + 1] - p[a + 1],
      az = p[b + 2] - p[a + 2];
    const bx = p[c] - p[a],
      by = p[c + 1] - p[a + 1],
      bz = p[c + 2] - p[a + 2];
    const x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx;
    n[a] += x;
    n[a + 1] += y;
    n[a + 2] += z;
    n[b] += x;
    n[b + 1] += y;
    n[b + 2] += z;
    n[c] += x;
    n[c + 1] += y;
    n[c + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const d = n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2];
    if (d === 0) {
      n[i + 1] = 1;
      continue;
    }
    const f = 1 / Math.sqrt(d);
    n[i] *= f;
    n[i + 1] *= f;
    n[i + 2] *= f;
  }
  geo.setAttribute('normal', new T.BufferAttribute(n, 3));
}
// All geometry for one material is ordered by flight station. A moving range of
// indices gives one draw call per material, with no object churn on the fly.
export class Batch {
  constructor(capacity = 1024, shadowOnly = false, indicesPerVertex = 5) {
    this.xyz = new Float32Array(3 * capacity);
    this.bits = shadowOnly ? null : new Float32Array(4 * capacity);
    this.index = new Uint32Array(capacity * indicesPerVertex);
    this.vertices = 0;
    this.count = 0;
    this.ranges = [];
  }
  station(s) {
    if (this.ranges.length) this.ranges[this.ranges.length - 1].end = this.count;
    this.ranges.push({ s, start: this.count, end: this.count });
  }
  vertex(x, y, z, a, b, c, d) {
    let i = this.vertices++;
    if (i * 3 >= this.xyz.length) {
      this.xyz = larger(this.xyz);
      if (this.bits) this.bits = larger(this.bits);
    }
    const j = i * 3,
      arr = this.xyz;
    arr[j] = x;
    arr[j + 1] = y;
    arr[j + 2] = z;
    const extra = this.bits;
    if (extra) {
      i *= 4;
      extra[i] = a;
      extra[i + 1] = b;
      extra[i + 2] = c;
      extra[i + 3] = d;
    }
  }
  triangle(i, j, k) {
    if (this.count + 3 > this.index.length) this.index = larger(this.index);
    const a = this.index;
    a[this.count++] = i;
    a[this.count++] = j;
    a[this.count++] = k;
  }
  quad(i, j, k, l) {
    this.triangle(i, j, l);
    this.triangle(j, k, l);
  }
  build(root, material, normals = false) {
    if (!this.count) return;
    this.ranges[this.ranges.length - 1].end = this.count;
    const geo = (this.geometry = new T.BufferGeometry());
    geo.setAttribute('position', new T.BufferAttribute(used(this.xyz, 3 * this.vertices), 3));
    geo.setAttribute('bits', new T.BufferAttribute(used(this.bits, 4 * this.vertices), 4));
    const ids = used(this.index, this.count);
    geo.setIndex(new T.BufferAttribute(this.vertices < 65536 ? new Uint16Array(ids) : ids, 1));
    if (normals) surfaceNormals(geo);
    const mesh = new T.Mesh(geo, material);
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    root.add(mesh);
    this.xyz = this.bits = this.index = null;
    return geo;
  }
  window(s, far, behind = 65) {
    const a = this.ranges,
      geo = this.geometry;
    if (!geo) return;
    let lo = 0,
      hi = a.length - 1;
    while (lo < hi && a[lo + 1].s < s - behind) lo++;
    while (hi > lo && a[hi].s > s + far) hi--;
    geo.setDrawRange(a[lo].start, a[hi].end - a[lo].start);
  }
  dispose() {
    this.geometry?.dispose();
  }
}

// Material index, UV and RGB tint use just one four-float attribute.
// Tile numbers match the 4 × 4 detail atlas, with UV repeats per face.
export class Solids extends Batch {
  face(a, b, c, d, color, tile = 0, u = 1, v = 1) {
    const q = this.vertices;
    this.vertex(a[0], a[1], a[2], 0, 0, tile, color);
    this.vertex(b[0], b[1], b[2], u, 0, tile, color);
    this.vertex(c[0], c[1], c[2], u, v, tile, color);
    this.vertex(d[0], d[1], d[2], 0, v, tile, color);
    this.quad(q, q + 1, q + 2, q + 3);
  }
  block(x, y, s, w, h, d, c, tile = 0, cap = c, scale = 0) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      n = -s + d * 0.5,
      f = -s - d * 0.5;
    const a = [l, y, n],
      b = [r, y, n],
      e = [l, y, f],
      g = [r, y, f];
    const A = lift(a, h),
      B = lift(b, h),
      E = lift(e, h),
      G = lift(g, h);
    const u = scale ? w / scale : 1,
      v = scale ? h / scale : 1,
      t = scale ? d / scale : 1;
    this.face(a, b, B, A, c, tile, u, v);
    this.face(b, g, G, B, c, tile, t, v);
    this.face(e, a, A, E, c, tile, t, v);
    this.face(g, e, E, G, c, tile, u, v);
    this.face(A, B, G, E, cap, 0);
  }
  rod(a, b, r, c) {
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz) || 0.01,
      n = Math.hypot(dx, dz);
    const ex = n ? (dz * r) / n : r,
      ez = n ? (-dx * r) / n : 0;
    const u = (-dy * ez) / len,
      v = (dx * ez - dz * ex) / len,
      w = (dy * ex) / len;
    const ring = ([x, y, z]) => [
      [x + ex, y, z + ez],
      [x + u, y + v, z + w],
      [x - ex, y, z - ez],
      [x - u, y - v, z - w],
    ];
    const L = ring(a),
      R = ring(b);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.face(L[i], R[i], R[j], L[j], c);
    }
  }
}

// One orthographic shadow map for the whole gorge. Project onto the sloping
// mean flight plane; the UVs stay stable and nearly uniform through the dive.
// Depth is baked at load, so a mobile GPU never needs to render shadow passes.
export class Horizon {
  constructor(world, sun) {
    this.w = 640;
    this.h = Math.ceil((world.length + 540) / 16) * 8;
    this.data = new Uint8Array(this.w * this.h);
    this.sun = sun;
    this.world = world;
    this.den = 1 / (sun[1] - world.grade * sun[2]);
    this.scale = 255 / 320;
    this.texture = new T.DataTexture(this.data, this.w, this.h, T.RedFormat);
    this.texture.minFilter = this.texture.magFilter = T.LinearFilter;
    this.texture.needsUpdate = true;
    this.params = new T.Vector4(this.w, this.h, this.den, world.grade);
  }
  // Rasterise only major terrain, cliff, and architectural triangles.
  // Signed heights also work across short uphill waves in the channel.
  bake(geo) {
    if (!geo) return;
    const { w, h, data, den, scale, world, sun } = this;
    const ids = geo.index.array,
      xyz = geo.attributes.position.array;
    const verts = new Float32Array(xyz.length);
    for (let i = 0; i < xyz.length; i += 3) {
      const s = -xyz[i + 2],
        t = (xyz[i + 1] + s * world.grade - world.drop) * den;
      verts[i] = xyz[i] - sun[0] * t + w * 0.5;
      verts[i + 1] = (s + sun[2] * t + 400) * 0.5;
      verts[i + 2] = clamp((t + 27) * scale, 0, 255);
    }
    for (let p = 0; p < ids.length; p += 3) {
      let i = 3 * ids[p],
        j = 3 * ids[p + 1],
        k = 3 * ids[p + 2];
      if (verts[i + 1] > verts[j + 1]) {
        const a = i;
        i = j;
        j = a;
      }
      if (verts[j + 1] > verts[k + 1]) {
        const b = j;
        j = k;
        k = b;
      }
      if (verts[i + 1] > verts[j + 1]) {
        const c = i;
        i = j;
        j = c;
      }
      const x = verts[i],
        y = verts[i + 1],
        z = verts[i + 2];
      const A = verts[j],
        B = verts[j + 1],
        C = verts[k],
        D = verts[k + 1];
      if ((x < 0 && A < 0 && C < 0) || (x >= w && A >= w && C >= w)) continue;
      const ymin = Math.max(0, Math.ceil(y)),
        ymax = Math.min(h - 1, D);
      if (ymax < ymin) continue;
      const dx = A - x,
        dy = B - y,
        ux = C - x,
        uy = D - y;
      const det = dx * uy - ux * dy;
      if (Math.abs(det) < 0.07) continue;
      const dz = verts[j + 2] - z,
        ez = verts[k + 2] - z;
      const du = (uy * dz - dy * ez) / det,
        dv = (dx * ez - ux * dz) / det;
      const top = dy > 0 ? dx / dy : 0,
        bottom = D > B ? (C - A) / (D - B) : 0,
        chord = ux / uy;
      for (let b = ymin; b <= ymax; b++) {
        const x1 = x + chord * (b - y),
          x2 = b < B ? x + top * (b - y) : A + bottom * (b - B);
        const left = Math.max(0, Math.ceil(Math.min(x1, x2))),
          right = Math.min(w - 1, Math.max(x1, x2));
        let depth = z + (left - x) * du + (b - y) * dv;
        let id = b * w + left;
        for (let a = left; a <= right; a++, id++, depth += du) if (depth > data[id]) data[id] = depth;
      }
    }
  }
}
