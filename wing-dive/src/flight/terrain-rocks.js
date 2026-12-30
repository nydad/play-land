import { clamp, mix, TAU } from './terrain-batch.js';

const values = (x, s) => {
  // Integer hash (repeatable across quality levels and independent of prop count).
  const a = Math.imul(x | 0, 73856093) ^ Math.imul(s | 0, 19349663);
  return (Math.imul(a ^ (a >>> 13), 1274126177) >>> 0) / 4294967296;
};

// Irregular folded ridges beyond the playable bank. The flight corridor itself
// comes directly from the continuous collision surface, including its edges.
function shoulder(w, x, s, d, y) {
  const inland = d - w.bound(s);
  if (inland <= 1) return y;
  const rough = values(Math.floor(x / 13), Math.floor(s / 14));
  const rock = (rough - 0.52) * 13 + 7 * Math.sin(x * 0.16 + s * 0.013) + 4 * Math.cos(x * 0.046 - s * 0.17);
  const side = x > w.center(s) ? 1 : -1;
  const fade = clamp((w.length + 52 - s) / 178);
  const height = 67 + 54 * Math.sin(x * 0.039 + s * 0.015 - 2 * side) + 24 * Math.sin(s * 0.084);
  const fray = Math.min(1, inland / 19);
  const rise = clamp((inland - 5) / 23);
  const bank = w.base(s);
  // Quieter ledges form the tree line and a few distant saddles reveal the sky.
  const shelf = Math.max(0, y - bank - 37) * (0.16 + 0.48 * Math.cos(0.017 * s + side * 1.63) ** 2);
  y -= rise * shelf;
  if (w.theme === 2 || w.theme === 5) {
    const breakwater = height * clamp(0.2 + Math.sin(0.012 * s + side * 6.8));
    return y + fade * fray * (rock * 0.68 + breakwater * 0.55);
  }
  const ridge = (0.54 + 0.46 * Math.sin(s * 0.012 + side * 1.61)) * clamp(inland / 40);
  const band = w.theme === 1 ? Math.round(height / 16) * 18 : height;
  return y + fade * fray * (rock + (0.035 + 0.75 * ridge) * band + clamp((inland - 84) / 168) * 17);
}

// Sample the riverbed, valley and cliffs in local horizontal bands. Only the
// water is drawn across the very centre, so there is no doubled fill cost.
export function landRow(w, rock, water, s, previous, lean) {
  const r = w.river(s),
    mid = w.center(s),
    edge = w.width(s),
    base = w.base(s);
  const row = [[], [], []];
  const seq = (list, batch, x, y, z, a, b, c, d) => {
    const id = batch.vertices;
    batch.vertex(x, y, z, a, b, c, d);
    list.push(id);
  };
  const tide = clamp((s - w.length + 12) / 160);
  const feed = (side) => {
    const shore = r.x + side * r.half;

    const rowSide = row[side < 0 ? 0 : 1];
    const distances = [-0.34 + 2.44 * (values(9 * s, side * 101) - 0.5), 2.5, 5, 8, 12];
    const middle = side * (shore - mid) + 12;
    const divisions = lean ? 3 : 5;
    const first = Math.max(middle + 1, edge - 18);
    for (let i = 1; i <= divisions; i++) distances.push(12 + ((first - middle) * i) / divisions);
    const bank = lean
      ? [5, 10, 14, 18, 22, 26, 30, 34, 36, 42, 53, 70, 90, 119, 179, 410]
      : [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 34, 38, 43, 49, 56, 65, 74, 88, 103, 121, 148, 190, 260, 480];
    for (const p of bank) distances.push(first - middle + 12 + p);
    for (const offset of distances) {
      const x = shore + side * offset,
        d = Math.abs(x - mid);
      const h = shoulder(w, x, s, d, w.ground(x, s));
      const y =
        h +
        (offset < 2 ? -0.28 : 0) +
        (d > edge + 16 ? 0 : (0.115 * values(x * 9, s + 968) - 0.057) * clamp((offset - 4) / 11));
      seq(rowSide, rock, x, offset === 2.5 ? Math.max(y, base + 0.25) : y, -s, d - edge, offset, h - base, 0);
    }
  };
  feed(-1);
  feed(1);
  const seam = r.half + 2.55;
  for (const norm of [-1, -0.87, -0.5, 0, 0.5, 0.87, 1]) {
    seq(
      row[2],
      water,
      r.x + norm * seam,
      base + 0.115,
      -s,
      norm * seam,
      seam,
      Math.min(1, tide),
      0.5 + 0.5 * Math.sin(s * 0.091),
    );
  }
  if (previous) {
    for (let k = 0; k < 3; k++) {
      const b = k === 2 ? water : rock;
      for (let j = 1; j < row[k].length; j++) {
        const a = previous[k][j - 1],
          d = row[k][j - 1];
        const p = b.xyz;
        // Use the shortest diagonal to avoid unnatural creases on bends.
        const ia = a * 3,
          id = d * 3;
        const u = (p[ia] - p[id + 3]) ** 2 + (p[ia + 1] - p[id + 4]) ** 2;
        const v = (p[ia + 3] - p[id]) ** 2 + (p[ia + 4] - p[id + 1]) ** 2;
        if (k < 2 && u < v) {
          if (k === 0) b.quad(d, d + 1, a + 1, a);
          else b.quad(a + 1, d + 1, d, a);
        } else if (k === 0) b.quad(a, d, d + 1, a + 1);
        else b.quad(a, a + 1, d + 1, d);
      }
    }
  }
  return row;
}

// Vegetation root positions use the very same shape as the terrain mesh.
export function baseHeight(w, x, s) {
  return shoulder(w, x, s, Math.abs(x - w.center(s)), w.ground(x, s));
}

const foot = (m, p, kind = 1, weight = 0, depth = 0) => {
  m.vertex(p[0], p[1], p[2], 12, depth > 0 ? depth : 18, weight, kind);
};

// Extruded boulders, with a smaller number of rings for shoreline pebbles.
// Interactive spires take the radius from the flight physics model on every
// elevation slice. Small surface breaks never alter their playable silhouette.
export function crag(batch, w, rng, x, y, s, width, depth, h, solid = null, lean = false) {
  const big = h > 5,
    spire = !!solid;
  const sides = spire ? (lean ? 12 : 18) : big ? 8 : 4;
  const levels = spire
    ? lean
      ? [0, 0.26, 0.44, 0.54, 0.82, 0.956, 1]
      : [0, 0.14, 0.24, 0.31, 0.44, 0.54, 0.68, 0.81, 0.91, 0.978, 1]
    : big
      ? [0, 0.59, 0.86, 1]
      : [0, 1];
  const n0 = batch.vertices;
  const phase = rng() * TAU,
    offset = rng() * 2 - 1;
  const shape = w.theme === 1 ? 0.15 : w.theme === 7 ? 0.28 : 0.22;
  const bands = spire ? Array.from({ length: sides }, () => rng() - 0.5) : null;
  for (let i = 0; i < levels.length; i++) {
    const t = levels[i],
      top = i === levels.length - 1;
    const rad = spire ? w.spireScale(solid, y + t * h) : 1 - (top ? 0.54 : 0.33 * t);
    const px = spire ? 0 : width * offset * 0.22 * t;
    for (let a = 0; a < sides; a++) {
      const v = phase + (TAU * a) / sides;
      // Long vertical faults, ledges and chamfered tips break up tapered
      // columns. Every interactive facet stays near the analytic surface.
      const ridge = spire ? bands[a] : 0;
      const band = spire
        ? 1 + Math.min(0.08, 0.96 / width) * (ridge * 1.16 + (rng() - 0.66) * 0.85 + Math.sin(t * 18.4 + phase) * 0.54)
        : 0.65 + rng() * 0.42;
      const ring = rad * band * 0.5;
      const height =
        y + h * t + (top ? -(spire ? 1.26 : h * shape) * rng() : (rng() - 0.5) * (spire ? 2.08 : h * 0.14));
      foot(
        batch,
        [x + px + Math.cos(v) * width * ring, height, -s + Math.sin(v) * depth * ring],
        1,
        top ? h : 0,
        bbDepth(h, spire),
      );
      const n = n0 + i * sides + a;
      const b = n0 + i * sides + ((a + 1) % sides);
      if (i > 0) batch.quad(n - sides, n, b, b - sides);
    }
  }
  const last = batch.vertices;
  for (let a = 0; a < sides; a++) {
    const k = levels.length - 1;
    const p = n0 + k * sides + a;

    const i = p * 3;
    foot(batch, [batch.xyz[i], batch.xyz[i + 1], batch.xyz[i + 2]], 1, h);
    batch.triangle(last + sides, last + ((a + 1) % sides), last + a);
  }
  foot(batch, [x + (spire ? 0 : width * offset * 0.22), y + h, -s], 1, h);
}
function bbDepth(h, spire) {
  return spire ? 32 : Math.max(7, h * 0.26);
}

// Faceted natural bridge. The sides and soffit are constrained to the same
// analytic ellipse used by contact detection. The ridges break up the crest
// outside the portal margins while leaving the silhouette over the gate clear.
export function stoneSpan(w, b, a, rng, lean) {
  const { x, s, w: width, y, d, u, extent } = a,
    vertices = [];
  const count = lean ? 24 : 44;
  const z0 = -s + d * 0.5,
    z1 = -s - d * 0.5;
  const base = w.base(s) - d * 0.45 - 8;
  const arc = [];
  for (let i = 0; i <= count; i++) {
    const angle = (Math.PI * i) / count;
    const px = x - 0.5 * width * Math.cos(angle);
    const yy = w.underside(a, px);
    arc.push([px, isFinite(yy) ? yy : y - u]);
  }
  for (const side of [-1, 1]) {
    const n = Math.ceil((extent - width * 0.5) / 5);
    for (let j = 1; j <= n; j++) {
      const px = x + side * mix(width * 0.5, extent, j / n);
      const pair = [px, base];
      if (side > 0) arc.push(pair);
      else arc.unshift(pair);
    }
  }
  // Add vertical piers at the two ends of the opening.
  const n = (arc.length - 1 - count) / 2;
  arc.splice(n + count + 1, 0, [x + width * 0.5, base]);
  arc.splice(n, 0, [x - width * 0.5, base]);
  const steps = lean ? 4 : 7;
  for (let i = 0; i < arc.length; i++) {
    let row = [];
    const [px, py] = arc[i],
      pier = Math.abs(px - x) >= width * 0.5 - 0.005;
    const distance = Math.abs(px - x);
    const wobble = Math.sin(px * 0.25 + 1.34 * s) * 0.035 + 0.025 * Math.sin(px * 0.76);
    const yTop = w.crown(a, px);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const bend = clamp(1 - Math.abs(t - 0.5) * 2);
      const mag = (pier ? 1 : 0) * clamp((distance - width * 0.5) / 12);
      const a = px + (rng() - 0.5) * 2.7 * bend * mag;
      const yy = mix(py, yTop, t) + bend * (rng() - 0.5) * 2.45;
      const dz = d * (wobble * 0.48 + 0.056 * (rng() - 0.5));
      row.push([a, yy, z0 + Math.min(0.22, dz - 0.47)]);
      if (i && j) {
        const n = b.vertices;
        b.quad(n - steps - 2, n - 1, n, n - steps - 1);
      }
      foot(b, row[j], 1, yy - base);
    }
    vertices.push(row);
  }
  // Flat faceted soffit and crown: separate vertices prevent visible roundover.
  for (let i = 1; i < vertices.length; i++) {
    const A = vertices[i - 1],
      B = vertices[i];
    const C = [B[0][0], B[0][1], z1],
      D = [A[0][0], A[0][1], z1];
    const E = [A[steps][0], A[steps][1], z1],
      F = [B[steps][0], B[steps][1], z1];
    const n = b.vertices;
    for (const p of [A[0], B[0], C, D]) foot(b, p, 1);
    for (const p of [A[steps], B[steps], F, E]) foot(b, p, 1, a.h);
    for (const p of [C, D, E, F]) foot(b, p, 1, a.h);
    b.quad(n, n + 3, n + 2, n + 1);
    b.quad(n + 4, n + 5, n + 6, n + 7);
    b.quad(n + 8, n + 9, n + 10, n + 11);
  }
}

// A narrow launch spur, behind the start line and therefore out of reach
// once the pilot leaves the platform.
export function launchRock(w, b, rng) {
  const y = w.start.y - 2.55;
  const line = [-2.05, -2.55, -3.2, -5.9, -8.3, -11, -17, -29, -45];
  const size = [2.7, 3.5, 4.6, 6.4, 8.6, 12.1, 17, 22, 24];
  for (let i = 0; i < line.length; i++) {
    const h = size[i];
    for (let j = 0; j < 13; j++) {
      const t = j / 6 - 1,
        base = j === 0 || j === 12;
      const v = base ? y - 45 : y - Math.abs(t * t * t * 3) - rng() * 0.51;
      const id = b.vertices;
      foot(b, [t * h, v, -line[i]], 1, 220);
      if (i && j) b.quad(id - 14, id - 13, id, id - 1);
    }
  }
}
