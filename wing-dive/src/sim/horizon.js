// The 4 m surveys from northing 384 to 2048 form a continuous rectangle.
// Stay inside this rectangle so no test depends on covering a T-junction
// between coarse and fine surveys. Rows point north, toward negative Z.
const CELL = 16,
  WIDTH = 64,
  HEIGHT = 104,
  WEST = -512,
  SOUTH = 384;
const AREA = WIDTH * HEIGHT;
export function ridgeBounds(patches, xyz) {
  const grid = new Int16Array(2 * AREA);
  let count = 0;
  for (const p of patches) {
    if (p.step !== 4 || -p.z < SOUTH) continue;
    const x = (p.x - p.rx - WEST) / CELL;
    const z = (-p.z - p.rx - SOUTH) / CELL;
    if (x < 0 || z < 0 || x + 8 > WIDTH || z + 8 > HEIGHT) return null;
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        const q = (z + j) * WIDTH + x + i;
        let lo = Infinity,
          hi = -Infinity;
        let at = 3 * (p.offset + 4 * (33 * j + i)) + 1;
        for (let v = 0; v <= 4; v++, at += 99) {
          for (let u = 0; u <= 4; u++) {
            const y = xyz[at + 3 * u];
            lo = Math.min(lo, y);
            hi = Math.max(hi, y);
          }
        }
        grid[q] = Math.floor(lo);
        grid[q + AREA] = Math.ceil(hi);
        count++;
      }
    }
  }
  return count === AREA ? grid : null;
}

// Check every cell of the projected footprint, including shared edges.
function inside(grid, x, z, y, r, under) {
  const a = Math.floor((x - r) / CELL),
    b = Math.floor((x + r) / CELL);
  const m = Math.floor((z - r) / CELL),
    n = Math.floor((z + r) / CELL);
  if (a < 0 || b >= WIDTH || m < 0 || n >= HEIGHT) return false;
  if (under) {
    for (let j = m; j <= n; j++) for (let k = j * WIDTH + a; k <= j * WIDTH + b; k++) if (grid[k] < y) return false;
  } else {
    for (let j = m; j <= n; j++)
      for (let k = AREA + j * WIDTH + a; k <= AREA + j * WIDTH + b; k++) if (grid[k] > y) return false;
  }
  return true;
}

// At two distances along every ray to the box, prove the whole bundle is
// above the relief then below it. The continuous surface must intercept it.
// A 6 m border exceeds the sqrt(28) camera reuse limit, including translation
// across an edge. Use 10 m for newly dropped sections to reduce churn.
function hidden(grid, c, x, z, hi, r, lo, pad, first = 0.5) {
  const u = c.x - WEST,
    v = -c.z - SOUTH,
    h = c.y;
  for (let t = first; t >= 0.0625; t *= 0.5) {
    if (!inside(grid, u + x * t, v + z * t, h + hi * t + pad, r * t + pad, true)) continue;
    if (inside(grid, u + x / 32, v + z / 32, h + lo / 32 - pad, r / 32 + pad, false)) return true;
    const near = t * 0.5;
    if (inside(grid, u + x * near, v + z * near, h + lo * near - pad, r * near + pad, false)) return true;
  }
  return false;
}

export function ridgeMask(mask, grid, c, p, x, y, z) {
  if (!mask || p.d < 64 || p.d > 2080) return mask;
  // The two witness planes lie at most halfway to the target. At 1365 m
  // the 4 m survey uses steps 1, 2 or 4, so none of its rendered triangles
  // can cross a 16 m cell boundary. This also keeps depth separation large.
  const a = Math.abs(x) + p.rx,
    b = Math.abs(y) + p.ry,
    d = Math.abs(z) + p.rx;
  if (a * a + b * b + d * d > 2730 * 2730) return mask;
  if (hidden(grid, c, x, -z, y + p.ry, p.rx, y - p.ry, 10)) return 0;
  if (p.key === 4) return mask;
  const r = p.rx * 0.25;
  for (let bits = mask; bits; bits &= bits - 1) {
    const i = 31 - Math.clz32(bits & -bits);
    const u = x + ((i & 3) * 2 - 3) * r,
      v = -z + ((i >> 2) * 2 - 3) * r;
    if (hidden(grid, c, u, v, y + p.boxes[i * 2 + 1], r, y + p.boxes[i * 2], p.mask & (1 << i) ? 10 : 6)) {
      mask ^= 1 << i;
    }
  }
  return mask;
}

// Trees and houses use the same continuous terrain as an occluder.
// Bound the full instance group, retaining the 1,365 m witness limit by
// halving the first sample distance for groups stretching into the valley.
export function behindRidge(grid, c, p, x, y, z) {
  const extra = p.extra || 0;
  const r = Math.max(p.rx, p.rz) + extra,
    h = p.ry + extra;
  const a = Math.abs(x) + r,
    b = Math.abs(y) + h,
    d = Math.abs(z) + r;
  const far = a * a + b * b + d * d;
  if (far > 5460 * 5460) return false;
  return hidden(grid, c, x, -z, y + h, r, y - h, 6, far > 2730 * 2730 ? 0.25 : 0.5);
}
