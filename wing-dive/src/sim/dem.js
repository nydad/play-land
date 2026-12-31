import { WIDTH } from './formation.js';
// Terrain is a fixed set of north-up surveys. Visual triangles, flight contact,
// LZ data and the altimeter all use this exact tile grid, including the seams.
export const N = 32,
  SIDE = N + 1,
  AREA = SIDE * SIDE;
export const TILE_COUNT = 526;
const X0 = -8192,
  Z0 = -4096,
  EXTENT = 16384;

export function surveys() {
  const leaves = [];
  function split(x, z, size) {
    const r = Math.max(0, Math.abs(x + size * 0.5) - size * 0.5),
      b = z + size;
    if (
      (r < 16 && b > -12 && z < 30 && size > 8) ||
      (r < 48 && b > -16 && z < 64 && size > 16) ||
      (r < 128 && b > -32 && z < 160 && size > 32) ||
      (r < 240 && b > -96 && z < 320 && size > 64) ||
      (r < 448 && b > -128 && z < 2048 && size > 128) ||
      (r < 832 && b > -256 && z < 2816 && size > 256) ||
      (r < 1800 && b > -768 && z < 4608 && size > 512) ||
      (r < 3328 && b > -1024 && z < 5632 && size > 1024) ||
      size > 2048
    ) {
      const h = size * 0.5;
      return {
        x: x + h,
        z: z + h,
        c: [split(x, z, h), split(x + h, z, h), split(x, z + h, h), split(x + h, z + h, h)],
      };
    }
    const leaf = { x, z, size, id: leaves.length, step: size / N, offset: leaves.length * AREA };
    leaves.push(leaf);
    return leaf;
  }
  const root = split(X0, Z0, EXTENT);
  if (leaves.length !== TILE_COUNT) throw Error('Survey format mismatch');
  return { root, leaves };
}
export function tileAt(root, x, z) {
  let k = root;
  while (k.c) k = k.c[(x >= k.x ? 1 : 0) + (z >= k.z ? 2 : 0)];
  return k;
}
export const CELLS = TILE_COUNT * AREA;
export class Relief {
  constructor(dem) {
    Object.assign(this, surveys());
    this.dem = dem;
  }
  tile(x, n) {
    return tileAt(this.root, x, n);
  }
  ground(x, z) {
    const n = -z,
      tile = tileAt(this.root, x, n),
      d = this.dem;
    const sx = Math.max(0, Math.min(N, (x - tile.x) / tile.step));
    const sy = Math.max(0, Math.min(N, (n - tile.z) / tile.step));
    const ix = Math.min(N - 1, sx | 0),
      iy = Math.min(N - 1, sy | 0),
      u = sx - ix,
      v = sy - iy;
    const a = tile.offset + iy * SIDE + ix;
    return u + v < 1
      ? d[a] + u * (d[a + 1] - d[a]) + v * (d[a + SIDE] - d[a])
      : d[a + SIDE + 1] + (1 - u) * (d[a + SIDE] - d[a + SIDE + 1]) + (1 - v) * (d[a + 1] - d[a + SIDE + 1]);
  }
}

// Delta predictor within each patch. Signed residuals are split into planes
// for fast streaming decompression. Altitudes have 1/32 m precision.
const PLANE = CELLS * 2;
export function decode(bytes, theme) {
  const values = new Float32Array(CELLS);
  const baseBytes = PLANE + CELLS + 8 + TILE_COUNT * 4;
  const n = bytes[1] === 3 ? (bytes[6] + 256 * bytes[7]) * WIDTH : 0;
  if (
    bytes.length !== baseBytes + 2 * n ||
    bytes[0] !== 0x57 ||
    (bytes[1] !== 2 && bytes[1] !== 3) ||
    bytes[2] !== theme
  )
    throw Error('Invalid relief ' + theme);
  const anchors = new DataView(bytes.buffer, bytes.byteOffset + 8 + PLANE + CELLS);
  for (let i = 0; i < CELLS; i++) {
    const p = i % AREA;
    let predictor = 0;
    if (p !== 0) {
      if (p < SIDE) predictor = values[i - 1];
      else if (p % SIDE === 0) predictor = values[i - SIDE];
      else predictor = values[i - 1] + values[i - SIDE] - values[i - 1 - SIDE];
    }
    let v = ((bytes[8 + i] + (bytes[8 + CELLS + i] << 8)) << 16) >> 16;
    if (!p) predictor = anchors.getFloat32((i / AREA) * 4, true);
    values[i] = predictor + v * 0.03125;
  }
  let guide = null;
  if (n) {
    const offset = bytes.byteOffset + baseBytes;
    // A decompressor may return a view that starts at an odd address.
    if (offset % 2) {
      guide = new Int16Array(n);
      new Uint8Array(guide.buffer).set(bytes.subarray(baseBytes));
    } else guide = new Int16Array(bytes.buffer, offset, n);
  }
  return { dem: values, guide, shade: bytes.subarray(8 + PLANE, 8 + PLANE + CELLS) };
}

export function bindRelief(world, relief) {
  world.ground = relief.ground.bind(relief);
  world.relief = relief;
  return world;
}
