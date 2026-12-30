import { clamp, smooth } from '../math.js';
import { TREE, HOUSE, CRAG } from './settlement.js';
import { W, H, LEFT, SOUTH } from './fields.js';
import { clusters } from './clusters.js';
import { LEVELS } from './mesh.js';

const palette = [0x779143, 0xb78356, 0x4e843a, 0x7f8b52, 0x939b75, 0x82a44b, 0x977731, 0x67817c];
function rgb(c) {
  return [(c >>> 16) & 255, (c >> 8) & 255, c & 255];
}
function bakeLand(target, mesh, photo, info, level) {
  const { sun, trees, snow, id } = info;
  const stone = rgb(info.stone),
    lit = rgb(info.sunlight),
    grass = rgb(palette[id]);
  const ambient =
    id === 3 || id === 1 || id === 6 ? [0.49, 0.44, 0.61] : id === 7 ? [0.15, 0.284, 0.47] : [0.412, 0.512, 0.632];
  const { xyz, attrs } = mesh;
  const size = xyz.length / 3;
  for (let i = 0; i < size; i++) {
    const p = i * 9;
    const x = xyz[i * 3],
      y = xyz[i * 3 + 1],
      z = xyz[i * 3 + 2];
    const a = attrs[4 * i] / 127,
      b = attrs[4 * i + 1] / 127,
      c = attrs[4 * i + 2] / 127;
    let nx = ((x - LEFT) * 0.5) | 0,
      ny = ((SOUTH - z) * 0.5) | 0;
    const q = (nx | ny) < 0 || nx >= W || ny >= H ? -4 : (nx + ny * W) * 4;
    const grove = q < 0 ? 0 : photo[q + 3] * 0.0022;
    const field = q < 0 ? 0 : photo[q + 2] * 0.0021;
    const road = q < 0 ? 0 : photo[q + 1] / 255;
    const shadow = q < 0 ? 0 : photo[q] * 0.0016;
    const wet = y < level;
    const value = attrs[4 * i + 3] / 127;
    const k = clamp((value - 0.23) * 1.3) * Math.max(0, a * sun[0] + b * sun[1] + c * sun[2]);
    const cut = smooth((b - 0.37) * 1.87);
    const glacier = smooth((y - snow + 50 - Math.max(0, 0.83 - b) * 316) / 170) * smooth((b - 0.25) * 1.76);
    const flora = id === 1 ? 0 : smooth((trees - y + 174) / 263) * smooth((b - 0.47) * 2.44);
    target[p] = x;
    target[p + 1] = wet ? level : y;
    target[p + 2] = z;
    target[p + 3] = x * 0.032 + z * 0.017 - y * 0.021;
    target[p + 4] = z * 0.027 - x * 0.013 + y * (id === 1 ? 0.058 : 0.039);
    const variation = 0.84 + 0.13 * cut + 0.105 * Math.cos(x * 0.0235 + y * 0.027 + z * 0.0127);
    for (let j = 0; j < 3; j++) {
      let r = stone[j] * (1 - 0.27 * cut) + cut * 39;
      const turf = grass[j] * (1.12 - (j === 0 ? 1 : 0.91) * grove + field * (j === 0 ? 0.33 : -0.28));
      r += flora * (turf - r);
      r += (248 - r) * glacier;
      r += road * (156 - r) * 0.68;
      if (wet) r = j === 0 ? 12 : j === 1 ? 110 : 149;
      const light = ambient[j] * (0.77 + b * 0.23) + lit[j] * 0.00333 * k;
      target[p + j + 5] = Math.min(250, r * variation * (light * (1 - shadow)) + (wet ? 22 : 8));
    }
    target[p + 8] = wet ? 2 : id === 1 ? 0 : cut;
  }
}
// Stitched terrain indices remain local to each 33×33 patch. This keeps
// transformed points in a 51 KiB scratchpad even when the pilot turns around.
export function uploadTerrain(api, alloc, mesh, photo, info, level, store) {
  const tiles = mesh.patches;
  const memory = api.memory;
  const v = alloc(mesh.xyz.length * 12);
  const g = alloc(1089 * api.point_size());
  const indices = LEVELS.map(({ layout, offsets }) => {
    const addr = alloc(layout.length * 4);
    new Uint32Array(memory.buffer, addr, layout.length).set(layout);
    const spans = alloc(offsets.length * 4);
    new Uint32Array(memory.buffer, spans, offsets.length).set(offsets);
    return { addr, n: layout.length, spans };
  });
  bakeLand(new Float32Array(memory.buffer, v, mesh.xyz.length * 3), mesh, photo, info, level);
  api.survey(v, tiles.length);
  for (const p of tiles) p.v = v + 36 * p.offset;
  store.indices = indices;
  store.scratch = g;
}

function objects(items, type) {
  const tree = type === TREE,
    house = type === HOUSE;
  const stride = tree ? 4 : house ? 10 : 6;
  const triangles = tree ? 2 : house ? 14 : 8;
  const a = new Float32Array(items.length * 9 * stride);
  const ids = new Uint32Array(items.length * 3 * triangles);
  const groups = clusters(items, type);
  let ptr = 0,
    v = 0;
  for (const s of items) {
    const x = s.x,
      y = s.y,
      z = s.z,
      h = s.h,
      w = s.w,
      d = s.d,
      tile = s.tile;
    const put = (x, y, z, u, v, r, g, b, mat = tile) => {
      a[ptr++] = x;
      a[ptr++] = y;
      a[ptr++] = z;
      a[ptr++] = u;
      a[ptr++] = v;
      a[ptr++] = r * s.light;
      a[ptr++] = g * s.light;
      a[ptr++] = b * s.light;
      a[ptr++] = mat;
    };
    if (tree) {
      const u = 0.25 * (tile % 4) + 0.005,
        b = 0.005 + 0.5 * (1 - (tile >> 2));
      put(x - w, y, z, u, b, 156, 170, 172);
      put(x + w, y, z, u + 0.24, b, 156, 170, 172);
      put(x + w, y + h, z + h * 0.238, u + 0.24, b + 0.49, 304, 323, 312);
      put(x - w, y + h, z + h * 0.238, u, b + 0.49, 304, 323, 312);
      for (const i of [0, 1, 2, 0, 2, 3]) ids[v++] = i;
    } else if (house) {
      const roof = h - s.roof + y;
      const level = Math.max(1, Math.round(h / 9));
      let i = 0;
      for (const [dx, dz] of [
        [-w, d],
        [w, d],
        [w, -d],
        [-w, -d],
      ]) {
        put(x + dx, y, z + dz, i++, 0, 146, 153, 191);
      }
      i = 0;
      for (const [dx, dz] of [
        [-w, d],
        [w, d],
        [w, -d],
        [-w, -d],
      ])
        put(x + dx, roof, z + dz, i++, level, 237, 211, 189);
      put(x, y + h, z + d, 0.5, 0.5, 253, 150, 112);
      put(x, y + h, z - d, 2.5, 0.5, 236, 143, 124);
      for (const i of [
        0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 8, 6, 7, 9, 4, 8, 9, 4, 9, 7, 8,
        5, 6, 8, 6, 9,
      ])
        ids[v++] = i;
    } else {
      put(x, y, z, 0.5, 0, 91, 97, 102, 0);
      put(x, y + h, z, 0.5, 1, 185, 163, 142, 0);
      put(x - w, y + 0.45 * h, z, 0, 0.5, 166, 158, 161, 0);
      put(x + w, y + 0.55 * h, z, 1, 0.5, 105, 121, 138, 0);
      put(x, y + 0.6 * h, z - d, 0.15, 0.21, 143, 137, 133, 0);
      put(x, y + 0.49 * h, z + d, 0.72, 0.66, 149, 155, 154, 0);
      for (const i of [2, 5, 1, 5, 3, 1, 3, 4, 1, 4, 2, 1, 5, 2, 0, 3, 5, 0, 4, 3, 0, 2, 4, 0]) ids[v++] = i;
    }
  }
  for (const g of groups) {
    for (let i = 0; i < g.count; i++) {
      const p = (g.base + i) * triangles * 3;
      for (let j = 0; j < triangles * 3; j++) ids[p + j] += stride * i;
    }
  }
  return { a, ids, groups, stride, triangles };
}
export function uploadFeatures(api, alloc, features) {
  const sets = [];
  for (const type of [TREE, HOUSE, CRAG]) {
    const { a, ids, groups, stride, triangles } = objects(
      features.filter((s) => s.type === type),
      type,
    );
    const v = alloc(a.byteLength),
      ii = alloc(ids.byteLength);
    const g = alloc(Math.max(1, ...groups.map((row) => row.count * stride)) * api.point_size());
    new Float32Array(api.memory.buffer, v, a.length).set(a);
    new Uint32Array(api.memory.buffer, ii, ids.length).set(ids);
    for (const row of groups) {
      row.v = v + row.base * stride * 36;
      row.ii = ii + row.base * triangles * 12;
      row.material = type === TREE ? 1 : type === HOUSE ? 3 : 0;
      row.scratch = g;
      row.elements = triangles * 3 * row.count;
      row.limit = type === TREE ? 2140 : type === HOUSE ? 3610 : 1150;
      sets.push(row);
    }
  }
  return sets;
}
