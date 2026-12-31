import { clamp } from '../math.js';
import { spansFor, crest, barrel, ARCH_STEPS, RAIL_WIDTH, RAIL_HEIGHT } from './spans.js';

// Each wall is a closed two-dimensional section extruded along Z. Construct
// it once at load time. No per-probe geometry, materials or temporary vectors.
function hull(b, z, depth, points) {
  const edges = [];
  let high = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i],
      [u, v] = points[(i + 1) % points.length];
    const a = u - x,
      c = v - y,
      length = a * a + c * c;
    if (length < 1e-14) continue;
    high = Math.max(high, y);
    edges.push({
      x,
      y,
      a,
      c,
      inv: 1 / length,
      xmin: Math.min(x, u),
      xmax: Math.max(x, u),
      ymin: Math.min(y, v),
      ymax: Math.max(y, v),
    });
  }
  return { b, z, half: depth * 0.5, high, edges };
}

export function compileSpans(world) {
  const hulls = [];
  for (const b of spansFor(world)) {
    const base = world.water - 200;
    const pitch = 2 * b.radius + b.pier;
    const points = [[-b.half, base]];
    const n = (b.count - 1) / 2;
    for (let j = -n; j <= n; j++) {
      const center = pitch * j;
      points.push([center - b.radius, base]);
      for (let i = 0; i <= ARCH_STEPS; i++) {
        const { u, y } = barrel(b, j, i);
        points.push([u, y]);
      }
      points.push([center + b.radius, base]);
    }
    points.push([b.half, base]);
    const steps = b.style === 'rock' ? Math.ceil(b.half) : 1;
    for (let j = 0; j <= steps; j++) {
      const u = b.half * (1 - (2 * j) / steps);
      points.push([u, crest(b, u)]);
    }
    hulls.push(hull(b, b.z, b.depth, points));
    if (b.style !== 'rock') {
      const h = b.y + b.top;
      for (const side of [-1, 1])
        hulls.push(
          hull(b, b.z + side * (b.depth - RAIL_WIDTH) * 0.5, RAIL_WIDTH, [
            [-b.half, h],
            [b.half, h],
            [b.half, h + RAIL_HEIGHT],
            [-b.half, h + RAIL_HEIGHT],
          ]),
        );
    }
  }
  return hulls;
}

// Winding test in the XY section, also works for sloping rock edges.
function contains(shape, x, y) {
  if (Math.abs(x) > shape.b.half || y > shape.high) return false;
  let hit = false;
  for (const e of shape.edges) {
    if (x < e.xmin || x >= e.xmax) continue;
    if (y < e.y + ((x - e.x) * e.c) / e.a) hit = !hit;
  }
  return hit;
}

function report(out, b, t, x, y, z) {
  out.t = t;
  out.kind = b.style === 'rock' ? 'arch' : 'bridge';
  const length = Math.sqrt(x * x + y * y + z * z);
  out.nx = length ? x / length : 0;
  out.ny = length ? y / length : 1;
  out.nz = length ? z / length : 0;
}

// Find first contact of a swept sphere with an extruded edge (a rectangle).
// Project to its two axes. At most four clamp transitions split the path
// into linear pieces. On each, distance squared is a quadratic, including
// on a bevel or a corner. Avoid false impacts in arch openings.
function edgeHit(e, b, h, x, y, z, dx, dy, dz, r, out) {
  x -= e.x;
  y -= e.y;
  const u = (x * e.a + y * e.c) * e.inv,
    du = (dx * e.a + dy * e.c) * e.inv;
  let t = 0;
  for (let piece = 0; piece < 5; piece++) {
    let end = Math.min(1, out.t);
    if (du) {
      const left = -u / du,
        right = (1 - u) / du;
      if (left > t && left < end) end = left;
      if (right > t && right < end) end = right;
    }
    if (dz) {
      const back = (-h - z) / dz,
        front = (h - z) / dz;
      if (back > t && back < end) end = back;
      if (front > t && front < end) end = front;
    }
    const mid = (t + end) * 0.5;
    const k = clamp(u + du * t),
      qm = u + du * mid,
      rate = qm > 0 && qm < 1 ? du : 0;
    const qz = z + dz * t;
    const px = x + dx * t - k * e.a,
      py = y + dy * t - k * e.c,
      pz = qz - clamp(qz, -h, h);
    const vx = dx - rate * e.a,
      vy = dy - rate * e.c,
      vz = Math.abs(z + dz * mid) < h ? 0 : dz;
    const d = px * px + py * py + pz * pz - r * r;
    const proj = px * vx + py * vy + pz * vz;
    const speed = vx * vx + vy * vy + vz * vz;
    const disc = proj * proj - speed * d;
    // Near a tangent, two O(speed²*distance²) terms cancel. In particular
    // a zero-radius ray crossing the deck can round to a negative value.
    const epsilon = Number.EPSILON * 8 * (Math.abs(speed * d) + proj * proj);
    if (d <= 1e-13 || (proj < 0 && disc >= -Math.max(1e-14, epsilon))) {
      const tau = d <= 1e-13 ? 0 : d / (-proj + Math.sqrt(Math.max(0, disc)));
      if (tau <= end - t + 1e-11) {
        const time = Math.min(end, t + tau);
        if (time < out.t) {
          if (r > 1e-7) report(out, b, time, px + vx * tau, py + vy * tau, pz + vz * tau);
          else report(out, b, time, -vx, -vy, -vz);
        }
        return;
      }
    }
    if (end >= 1 || end >= out.t) return;
    t = end;
  }
}

export function sweepSpans(hulls, ax, ay, az, bx, by, bz, r, out) {
  for (let i = 0; i < hulls.length; i++) {
    const s = hulls[i],
      h = s.half,
      b = s.b;
    if (Math.min(az, bz) - r > s.z + h || Math.max(az, bz) + r < s.z - h || Math.min(ay, by) - r > s.high) continue;
    const x = ax - b.x,
      z = az - s.z,
      dx = bx - ax,
      dy = by - ay,
      dz = bz - az;
    const xmin = Math.min(x, bx - b.x) - r,
      xmax = Math.max(x, bx - b.x) + r;
    if (xmin > b.half || xmax < -b.half) continue;
    const sign = z >= 0 ? 1 : -1;
    const t = Math.abs(z) <= h + r ? 0 : (sign * (h + r) - z) / dz;
    if (t >= 0 && t <= 1 && t < out.t && contains(s, x + dx * t, ay + dy * t)) report(out, b, t, 0, 0, sign);
    if (out.t === 0) return;
    const ymin = Math.min(ay, by) - r,
      ymax = Math.max(ay, by) + r;
    for (const e of s.edges) {
      if (xmin > e.xmax || xmax < e.xmin || ymin > e.ymax || ymax < e.ymin) continue;
      edgeHit(e, b, h, x, ay, z, dx, dy, dz, r, out);
    }
  }
}

export function nearSpans(hulls, q) {
  for (let i = 0; i < hulls.length; i++) {
    const s = hulls[i],
      x = q.x - s.b.x,
      y = q.y,
      z = -q.n - s.z;
    const dz = z - clamp(z, -s.half, s.half),
      depth = dz * dz;
    if (depth >= q.best) continue;
    let best = q.best,
      east = 0;
    if (contains(s, x, y)) best = depth;
    else
      for (const e of s.edges) {
        const u = clamp(((x - e.x) * e.a + (y - e.y) * e.c) * e.inv);
        const dx = e.x + u * e.a - x,
          dy = e.y + u * e.c - y;
        const d = depth + dx * dx + dy * dy;
        if (d < best) {
          best = d;
          east = dx;
        }
      }
    if (best < q.best) {
      q.best = best;
      q.east = east;
      q.north = dz;
    }
  }
}

// Count only a complete traverse during free flight, past the trailing feet.
// An overflight, canopy drift, side entry, or turn back earns no crossing.
export function crossSpan(f, previousZ) {
  const spans = f.world.spans;
  if (!spans) return;
  for (let i = 0; i < spans.length; i++) {
    const b = spans[i],
      bit = 1 << b.id;
    if (f.passMask & bit) continue;
    const front = b.z + b.depth * 0.5,
      rear = b.z - b.depth * 0.5 - 1.4;
    if (f.z > front) {
      f._entered &= ~bit;
      continue;
    }
    const u = f.x - b.x,
      pitch = 2 * b.radius + b.pier;
    const j = Math.round(u / pitch),
      offset = u - pitch * j;
    if (previousZ > front && Math.abs(j) < b.count / 2 && Math.abs(offset) < b.radius && f.y < b.y + 5)
      f._entered |= bit;
    if (f._entered & bit && f.z <= rear && previousZ > rear) {
      f._entered &= ~bit;
      f.passMask |= bit;
      f.passes++;
      f.passSpeed = f.v;
      f.bestPass = Math.max(f.v, f.bestPass);
      f.passTime = f.time;
      f._event('pass', {
        id: b.id,
        style: b.style,
        speed: f.v,
        side: clamp(offset / b.radius, -1, 1),
        passes: f.passes,
        total: spans.length,
      });
    }
  }
}
