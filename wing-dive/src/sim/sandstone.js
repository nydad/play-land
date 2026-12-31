import { clamp, smooth } from '../math.js';

// Copper Mesa, in metres. The player drops through a sloping throat into
// a shallow gallery. Northing = -Z. Rows are [north, ASL, gradient].
const path = [
  [1310, 1585.5, -0.94],
  [1320, 1576, -0.98],
  [1340, 1556, -0.98],
  [1360, 1539, -0.7],
  [1380, 1528, -0.46],
  [1400, 1520, -0.3],
  [1420, 1515, -0.13],
  [1440, 1513, -0.03],
  [1460, 1513, -0.05],
  [1470, 1512.5, -0.08],
];
const start = path[0][0],
  end = path[path.length - 1][0],
  step = 5,
  size = 40;
const { sin, cos, PI, fround } = Math;
const theta = (i) => (2 * PI * i) / size - PI * 0.5;
export const BORE_WRAP = 100;

export function hasTunnel(world) {
  return world.theme === 1 && !!world.slot;
}

function height(n) {
  let i = 1;
  while (path[i][0] < n) i++;
  const [l, y0, m] = path[i - 1];
  const [r, y1, k] = path[i];
  const t = (n - l) / (r - l);
  return y0 + (y1 - y0) * smooth(t) + t * (1 - t) * (r - l) * (m * (1 - t) - k * t);
}

// Broad wind scoops, fine ledges and an asymmetric crown. Keep each point
// in the same Float32 space as the uploaded mesh, including at the joins.
function gallery(n, i) {
  const a = theta(i),
    c = cos(a),
    s = sin(a);
  const front = smooth((1340 - n) / 30),
    back = smooth((n - 1430) / 40);
  const scallop =
    0.78 * sin(3 * a + n * 0.092) +
    0.54 * sin(5 * a - n * 0.054) +
    0.34 * cos(9 * a + n * 0.087) +
    0.17 * sin(13 * a - n * 0.21);
  const rx = 13.7 + 2.8 * front + 2.3 * back + 1.18 * cos(n * 0.1) + scallop;
  const ry = 18.6 + 3.3 * front + 3.1 * back + 0.65 * sin(n * 0.08) + scallop;
  const x = -14 + rx * c + 0.8 * sin(n * 0.071) + 1.65 * s * sin(n * 0.045) + 0.62 * sin(4 * a + n * 0.12);
  const y = height(n) + ry * s + 0.66 * sin(2 * a - n * 0.13);
  // Fourth component unwraps one revolution of the inner wall in metres.
  return [fround(x), fround(y), -n, (BORE_WRAP * i) / size];
}

let bore;
function sections() {
  if (!bore) {
    bore = [];
    for (let n = start; n <= end; n += step) bore.push(Array.from({ length: size }, (_, i) => gallery(n, i)));
  }
  return bore;
}

// Intersect both triangles of each panel with the scoring plane.
// The diagonal is a third point in the slice, not a bilinear approximation.
export function insideTunnel(x, y, n) {
  if (!(n >= start && n <= end)) return false;
  const rings = sections();
  const j = Math.min(rings.length - 2, Math.floor((n - start) / step));
  const t = (n - start) / step - j,
    a = rings[j],
    b = rings[j + 1];
  let odd = false;
  let u = a[0][0] * (1 - t) + b[0][0] * t,
    v = a[0][1] * (1 - t) + b[0][1] * t;
  for (let i = 0; i < size; i++) {
    const k = (i + 1) % size;
    for (let h = 0; h < 2; h++) {
      const p = h ? a[k] : a[i];
      const xx = p[0] * (1 - t) + b[k][0] * t,
        yy = p[1] * (1 - t) + b[k][1] * t;
      if (v > y !== yy > y && x < u + ((y - v) * (xx - u)) / (yy - v)) odd = !odd;
      u = xx;
      v = yy;
    }
  }
  return odd;
}

// The enclosing bluff is a closed solid. Stepped bedding on the two
// faces dissolves outwards into the side spurs and the buried base.
function shoulder(a, n) {
  const c = cos(a),
    s = sin(a);
  const run = (n - start) / (end - start);
  const span = Math.sign(c) * Math.abs(c) ** 0.7;
  const x = -13 + span * (149 + 10 * sin(n * 0.083 + 1.8 * c) + 5 * sin(n * 0.123 + c * 3));
  const table = 1642 - 46 * run + 11 * sin(0.07 * n + 2.5 * c) + 3.5 * cos(0.13 * x) + 8 * cos(5 * a);
  const base = height(n);
  const y = base + (s < 0 ? s * (base - 1040) : (table - base) * s ** 0.72);
  return [x, y, -n];
}

function cliff(a, n, i, t) {
  const p = gallery(n, i),
    q = shoulder(a, n);
  const x = p[0] + (q[0] - p[0]) * t;
  const y = p[1] + (q[1] - p[1]) * t;
  const lip = Math.min(t * 9, 1);
  const seam = 2.6 * sin(y * 0.22 + x * 0.057) + 1.1 * cos(y * 0.43 + 0.6 * sin(x * 0.15));
  const spur = 8 * sin(x * 0.094) + 5 * cos(x * 0.28 + y * 0.016) + 6 * cos(a * 4 + n);
  const depth = lip * (10 + 5 * t + seam + spur * (0.2 + 0.8 * t));
  return [fround(x), fround(y), fround(-n + (n === start ? depth : -depth))];
}

function facets() {
  const all = [];
  const rings = sections();
  const contour = (i) => Array.from({ length: size }, (_, j) => i(theta(j), j));
  const strip = (a, b, side) => {
    for (let i = 0; i < size; i++) {
      const k = (i + 1) % size;
      all.push(triangle(a[i], a[k], b[k], side), triangle(a[i], b[k], b[i], side));
    }
  };
  for (let j = 1; j < rings.length; j++) strip(rings[j - 1], rings[j], 0);
  let front = rings[0],
    back = rings[rings.length - 1];
  for (const t of [0.018, 0.04, 0.068, 0.108, 0.16, 0.22, 0.29, 0.38, 0.49, 0.61, 0.75, 0.88, 1]) {
    const p = contour((a, i) => cliff(a, start, i, t));
    const q = contour((a, i) => cliff(a, end, i, t));
    strip(p, front, 1);
    strip(back, q, 1);
    front = p;
    back = q;
  }
  // The two ledges, sloping cap and throat share vertex positions,
  // including the outline underground.
  let prev = front;
  for (let j = 1; j <= 20; j++) {
    const t = j / 20;
    const next =
      j === 20
        ? back
        : contour((a, i) => {
            const n = -(front[i][2] * (1 - t) + back[i][2] * t);
            const p = shoulder(a, start * (1 - t) + end * t);
            return [fround(p[0]), fround(p[1]), fround(-n)];
          });
    strip(next, prev, 2);
    prev = next;
  }
  return all;
}

function triangle(a, b, c, side) {
  const abx = b[0] - a[0],
    aby = b[1] - a[1],
    abz = b[2] - a[2];
  const acx = c[0] - a[0],
    acy = c[1] - a[1],
    acz = c[2] - a[2];
  const x = aby * acz - abz * acy;
  const y = abz * acx - abx * acz;
  const z = abx * acy - aby * acx;
  const length = Math.hypot(x, y, z);
  return {
    a,
    b,
    c,
    side,
    nx: x / length,
    ny: y / length,
    nz: z / length,
    x0: Math.min(a[0], b[0], c[0]),
    x1: Math.max(a[0], b[0], c[0]),
    y0: Math.min(a[1], b[1], c[1]),
    y1: Math.max(a[1], b[1], c[1]),
    z0: Math.min(a[2], b[2], c[2]),
    z1: Math.max(a[2], b[2], c[2]),
  };
}

function partition(faces) {
  let x0 = Infinity,
    y0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    z1 = -Infinity;
  for (const f of faces) {
    x0 = Math.min(f.x0, x0);
    x1 = Math.max(f.x1, x1);
    y0 = Math.min(f.y0, y0);
    y1 = Math.max(f.y1, y1);
    z0 = Math.min(f.z0, z0);
    z1 = Math.max(f.z1, z1);
  }
  const node = { x0, y0, z0, x1, y1, z1 };
  if (faces.length <= 8) node.faces = faces;
  else {
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0;
    const axis = dx > dy && dx > dz ? 0 : dy > dz ? 1 : 2;
    const pivot = axis === 0 ? x0 + x1 : axis === 1 ? y0 + y1 : z0 + z1;
    const left = [],
      right = [];
    for (const f of faces) {
      const centre = axis === 0 ? f.x0 + f.x1 : axis === 1 ? f.y0 + f.y1 : f.z0 + f.z1;
      (centre < pivot ? left : right).push(f);
    }
    if (!left.length || !right.length) node.faces = faces;
    else {
      node.left = partition(left);
      node.right = partition(right);
    }
  }
  return node;
}

// Half-space test on an oriented triangle. Projection along the normal
// does not change the edge sign, so this also works for a sphere's centre.
function above(a, b, f, x, y, z) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  x -= a[0];
  y -= a[1];
  z -= a[2];
  return (dy * z - dz * y) * f.nx + (dz * x - dx * z) * f.ny + (dx * y - dy * x) * f.nz >= -1e-8;
}
function within(f, x, y, z) {
  return above(f.a, f.b, f, x, y, z) && above(f.b, f.c, f, x, y, z) && above(f.c, f.a, f, x, y, z);
}

function hit(out, t, x, y, z) {
  out.t = t;
  out.kind = 'rock';
  out.nx = x;
  out.ny = y;
  out.nz = z;
}

// Solve the first crossing against an edge cylinder and one end cap.
// The next edge handles the other cap. No per-probe allocations.
function edgeSweep(a, b, x, y, z, dx, dy, dz, r, out) {
  x -= a[0];
  y -= a[1];
  z -= a[2];
  const u = b[0] - a[0],
    v = b[1] - a[1],
    w = b[2] - a[2];
  const length = u * u + v * v + w * w;
  const offset = (u * x + v * y + w * z) / length;
  const rate = (u * dx + v * dy + w * dz) / length;
  for (let part = 0; part < 2; part++) {
    if (part) {
      x -= offset * u;
      y -= offset * v;
      z -= offset * w;
      dx -= rate * u;
      dy -= rate * v;
      dz -= rate * w;
    }
    const d = x * x + y * y + z * z - r * r;
    const proj = -(x * dx + y * dy + z * dz);
    const product = d * (dx * dx + dy * dy + dz * dz);
    const disc = proj * proj - product;
    if (d > 0 && (proj <= 0 || disc < -8 * Number.EPSILON * (proj * proj + product))) continue;
    const t = d <= 0 ? 0 : d / (proj + Math.sqrt(Math.max(0, disc)));
    if (t > 1 || t >= out.t) continue;
    const h = offset + t * rate;
    if (part && (h < 0 || h > 1)) continue;
    const nx = x + t * dx,
      ny = y + t * dy,
      nz = z + t * dz;
    const l = Math.hypot(nx, ny, nz);
    if (l > 1e-9) hit(out, t, nx / l, ny / l, nz / l);
  }
}

function sweep(node, x, y, z, dx, dy, dz, r, out, oriented) {
  if (
    node.x0 - r > x + Math.max(dx, 0) ||
    node.x1 + r < x + Math.min(dx, 0) ||
    node.y0 - r > y + Math.max(dy, 0) ||
    node.y1 + r < y + Math.min(dy, 0) ||
    node.z0 - r > z + Math.max(dz, 0) ||
    node.z1 + r < z + Math.min(dz, 0)
  )
    return;
  if (!node.faces) {
    sweep(node.left, x, y, z, dx, dy, dz, r, out, oriented);
    sweep(node.right, x, y, z, dx, dy, dz, r, out, oriented);
    return;
  }
  for (const f of node.faces) {
    const { nx, ny, nz, a } = f;
    const d = nx * (x - a[0]) + ny * (y - a[1]) + nz * (z - a[2]);
    const v = nx * dx + ny * dy + nz * dz;
    const side = d < 0 ? -1 : 1;
    const t = Math.abs(d) <= r ? 0 : v ? (side * r - d) / v : Infinity;
    if (t < 0 || t > 1 || t >= out.t) continue;
    if (within(f, x + t * dx, y + t * dy, z + t * dz)) {
      if (oriented) hit(out, t, nx, ny, nz);
      else hit(out, t, side * nx, side * ny, side * nz);
    } else if (r > 0) {
      edgeSweep(a, f.b, x, y, z, dx, dy, dz, r, out);
      edgeSweep(f.b, f.c, x, y, z, dx, dy, dz, r, out);
      edgeSweep(f.c, a, x, y, z, dx, dy, dz, r, out);
    }
  }
}

function edgeDistance(a, b, q) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  const x = a[0] - q.x,
    y = a[1] - q.y,
    z = a[2] + q.n;
  const t = clamp(-(x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz));
  const ex = x + t * dx,
    ey = y + t * dy,
    ez = z + t * dz;
  const d = ex * ex + ey * ey + ez * ez;
  if (d < q.best) {
    q.best = d;
    q.east = ex;
    q.north = -ez;
  }
}

function nearest(node, q) {
  const x = Math.max(0, node.x0 - q.x, q.x - node.x1);
  const y = Math.max(0, node.y0 - q.y, q.y - node.y1);
  const z = Math.max(0, node.z0 + q.n, -q.n - node.z1);
  if (x * x + y * y + z * z >= q.best) return;
  if (!node.faces) {
    nearest(node.left, q);
    nearest(node.right, q);
    return;
  }
  for (const f of node.faces) {
    const { a, b, c } = f;
    const h = f.nx * (a[0] - q.x) + f.ny * (a[1] - q.y) + f.nz * (a[2] + q.n);
    if (h * h >= q.best) continue;
    if (within(f, q.x, q.y, -q.n)) {
      q.best = h * h;
      q.east = h * f.nx;
      q.north = -h * f.nz;
    } else {
      edgeDistance(a, b, q);
      edgeDistance(b, c, q);
      edgeDistance(c, a, q);
    }
  }
}

let formation;
export function sandstone() {
  if (formation) return formation;
  const faces = facets();
  const root = partition(faces);
  const ray = {};
  formation = {
    faces,
    bounds: root,
    sweep(ax, ay, az, bx, by, bz, r, out) {
      // A lens or a newly expanded probe can start entirely inside the
      // rock. A ray whose first face is an exit starts in the solid.
      if (az >= root.z0 && az <= root.z1 && ay <= root.y1 && ay >= root.y0 && ax >= root.x0 && ax <= root.x1) {
        ray.t = 2;
        sweep(root, ax, ay, az, 0, root.y1 + 1 - ay, 0, 0, ray, true);
        if (ray.t <= 1 && ray.ny > 0) {
          hit(out, 0, ray.nx, ray.ny, ray.nz);
          return;
        }
      }
      sweep(root, ax, ay, az, bx - ax, by - ay, bz - az, r, out, false);
    },
    nearest(q) {
      nearest(root, q);
    },
  };
  return formation;
}
