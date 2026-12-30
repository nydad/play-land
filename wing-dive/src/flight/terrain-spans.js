import { lift, tint, lerp } from './terrain-batch.js';

const coral = 0xff5b2b,
  amber = 0xffde7a,
  white = 0xfff4d8;
export function platform(w, b) {
  const y = w.start.y - 1.15;
  b.block(0, y - 0.35, -5.4, 5.9, 0.31, 9, 0x343847, 0, 0x636979);
  b.face([-2.82, y, 10], [2.82, y, 10], [2.82, y, 0.91], [-2.82, y, 0.91], 0xa1a9b0, 15, 2.6, 4);
  b.block(0, y - 0.18, -0.97, 5.9, 0.25, 0.145, coral);
  for (const side of [-1, 1]) {
    b.block(side * 2.61, y, -5.45, 0.4, 0.058, 9.09, coral);
    b.block(side * 2.28, y, -5.45, 0.05, 0.026, 9.07, white);
    b.block(side * 2.91, y - 0.19, -5.45, 0.095, 0.41, 9.09, 0x333a46);
    for (let i = 0; i < 6; i++) {
      const s = -1.2 - i * 1.59;
      b.block(side * 2.91, y + 0.214, s, 0.099, 0.045, 0.67, white);
      b.face(
        [side * 2.66, y + 0.062, -s + 0.22],
        [side * 2.46, y + 0.062, -s + 0.26],
        [side * 2.46, y + 0.062, -s + 0.03],
        [side * 2.66, y + 0.062, -s],
        0x313645,
      );
    }
    for (let i = 0; i < 5; i++) {
      const z = 1.24 + 1.64 * i,
        h = y + 0.023;
      const c = i === 0 ? coral : white;
      b.face([0, h, z], [side * 1.16, h, z + 0.63], [side * 1.16, h, z + 0.98], [0, h, z + 0.34], c);
    }
    // Recessed trusswork beneath the launch threshold.
    b.rod([side * 2, y - 0.24, 1.05], [side * 1.68, y - 3.9, 5.6], 0.17, 0x712e23);
  }
}

export function portalBeacons(b, a) {
  const { x, s, w, y, d, u } = a;
  const z = -s + d / 2 + 0.43;
  for (const k of [-1, 1]) {
    const p = x + k * (w * 0.5 + 1.68),
      h = y - u;
    b.block(p, h - 9, -z, 2.3, 8.6, 0.28, 0x142a37);
    const l = p - 0.89,
      r = p + 0.89;
    b.face(
      [l, h - 8.6, z + 0.18],
      [r, h - 8.6, z + 0.18],
      [r, h - 1, z + 0.18],
      [l, h - 1, z + 0.18],
      0xffffff,
      14,
      1,
      3,
    );
    b.block(p, h - 0.71, -z - 0.14, 1.83, 0.46, 0.11, 0xffde70);
    b.block(p, h - 8.86, -z - 0.14, 1.83, 0.36, 0.11, 0xffde70);
  }
}

function textile(b, p, q, n, sag, rng) {
  const colors = [0xdc382a, 0xf7cb40, 0x35a08b, 0xf6e7c4, 0x3d68bc];
  const from = (t) => {
    const k = lerp(p, q, t);
    k[1] -= 4 * t * (1 - t) * sag;
    return k;
  };
  b.rod(p, from(0.5), 0.05, 0x342a34);
  b.rod(from(0.5), q, 0.05, 0x342a34);
  for (let j = 0; j < n; j++) {
    const a = from((j + 0.13) / n),
      e = from((j + 0.86) / n),
      h = 1.15 + rng() * 0.4;
    const d = lift(a, -h),
      c = lift(e, -h);
    d[2] -= rng() * 0.77;
    c[2] -= rng() * 0.64;
    b.face(a, e, c, d, colors[j % colors.length]);
  }
}

export function viaduct(w, b, a, rng, lean) {
  const { s, x, y, w: width, d, u, h, extent } = a;
  const z = -s + d / 2,
    z1 = z - d,
    top = y + h;
  const steel = a.kind === 'steel',
    japan = w.theme === 6,
    himalaya = w.theme === 4;
  const brick = steel ? 0x8491a3 : japan ? 0xe5572b : w.theme === 1 ? 0xe49865 : 0xd4c8af;
  const lintel = steel ? 0xf54a2a : japan ? 0xf85019 : himalaya ? 0xcbd2d4 : 0xf1d5a0;
  const border = steel ? 0x29323f : japan ? 0x512e32 : 0x837462;
  const abutment = steel ? 0x485368 : tint(brick, 0.79);
  const portal = steel ? 10 : japan ? 2 : 1;
  const n = lean ? 22 : 36;
  const lower = w.base(s) - d * 0.38 - 7;
  const apron = y - u;
  function pt(i, outer = 0) {
    const v = (Math.PI * i) / n,
      dx = -0.5 * width * Math.cos(v);
    const yy = y - u + u * Math.sin(v);
    return [x + dx + outer * (dx / width) * 0.72, yy + outer, z];
  }
  for (let j = 1; j <= n; j++) {
    const A = pt(j - 1),
      B = pt(j),
      C = [B[0], top, z],
      D = [A[0], top, z];
    const AA = [A[0], A[1], z1],
      BB = [B[0], B[1], z1];
    b.face(A, AA, BB, B, tint(brick, 0.72), portal, d / 7, (B[0] - A[0]) / 7);
    front(A, B, C, D, brick);
    const t = 0.97 + h * 0.06;
    const E = pt(j - 1, t),
      F = pt(j, t);
    b.face(
      [A[0], A[1], z + 0.12],
      [B[0], B[1], z + 0.12],
      [F[0], F[1], z + 0.12],
      [E[0], E[1], z + 0.12],
      tint(lintel, 0.93 + rng() * 0.13),
      2,
      0.13,
      1,
    );
    if (!lean) b.rod([E[0], E[1], z + 0.13], [F[0], F[1], z + 0.13], 0.22, border);
    if (j % 2 === 1) {
      const q = lerp(A, B, 0.5),
        xx = q[0],
        yy = q[1] + 0.47;
      b.face(
        [xx - 0.37, yy, z + 0.21],
        [xx + 0.37, yy, z + 0.21],
        [xx + 0.37, yy + 0.34, z + 0.21],
        [xx - 0.37, yy + 0.34, z + 0.21],
        amber,
      );
    }
    if (steel && !lean && j % 2 === 0) {
      b.rod([E[0], E[1], z + 0.2], [B[0], top - 0.82, z + 0.2], 0.22, 0xf68654);
      b.rod([B[0], top - 0.82, z + 0.2], [pt(j + 1)[0], pt(j + 1)[1] + 1.48, z + 0.2], 0.22, 0xf68654);
    }
  }
  function front(A, B, C, D, color) {
    // Absolute UVs keep the spandrel courses level as the arch rises.
    const q = b.vertices;
    for (const p of [A, B, C, D]) b.vertex(...p, p[0] / 13, p[1] / 13, portal, color);
    b.quad(q, q + 1, q + 2, q + 3);
    b.face([B[0], B[1], z1], [A[0], A[1], z1], [D[0], D[1], z1], [C[0], C[1], z1], color, portal);
  }
  for (const sign of [-1, 1]) {
    const xx = x + sign * width * 0.5,
      to = x + sign * extent;
    const p = x + sign * (width * 0.5 + 3.7);
    const base = lower;
    b.block((xx + to) * 0.5, base, s, extent - width * 0.5, top - base, d, brick, portal, brick, 13);
    b.block(p, base, s, 6.81, apron - base, d + 0.42, abutment, portal, brick, 9);
    for (const line of [apron - 11.26, apron + 0.65]) {
      b.block(p, line, s, 6.86, 0.49, d + 0.68, lintel);
    }
    // The deep abutments are layered in front of the collision pier.
    if (!lean) {
      const cap = steel ? 0x334353 : japan ? 0x782621 : 0x978a7b;
      const stripe = steel ? 0xef3b31 : japan ? 0xf7b23a : 0xdfc4a3;
      for (let r = 0; r < 3; r++) {
        const col = x + sign * (width * 0.5 + 11 + r * 14);
        const a = col - 5.3,
          c = col + 5.3;
        const end = apron - 1.24;
        const half = 4.11;
        const plane = z + 0.31;
        b.face(
          [a, base, plane],
          [c, base, plane],
          [c, end, plane],
          [a, end, plane],
          cap,
          steel ? 13 : 1,
          1.1,
          (end - base) / 9,
        );
        b.face(
          [a, end, plane],
          [c, end, plane],
          [col + half, end + 3, plane],
          [col - half, end + 3, plane],
          cap,
          steel ? 13 : 1,
        );
        b.face(
          [col - half, end + 3, plane],
          [col + half, end + 3, plane],
          [col + 1, end + 4, plane],
          [col - 1, end + 4, plane],
          cap,
          steel ? 13 : 1,
        );
        if (steel || japan) b.rod([col, base, plane + 0.1], [col, end + 3.9, plane + 0.1], 0.27, stripe);
      }
    }
    b.block(p, apron - 0.67, s, 6.91, 1.23, d + 0.83, lintel, 2);
    b.block(p, apron + 0.51, s, 6.2, top - apron - 1.08, d + 0.53, brick, portal, brick, 13);
    for (let j = 0; j < 4; j++) {
      const p = x + sign * (width * 0.5 + 4.6 + j * 14);
      if (j > 0) {
        b.block(p, base, s, 3.2, top - base, d + 0.56, abutment, portal, lintel, 9);
        b.block(p, apron + 1, s, 3.6, 1.2, d + 0.83, lintel, 2);
      }
      if (steel && !lean) {
        const q = p + sign * 14;
        b.rod([p, apron + 0.3, z + 0.32], [q, top - 0.41, z + 0.32], 0.64, lintel);
        b.rod([q, apron + 0.3, z + 0.32], [p, top - 0.41, z + 0.32], 0.64, lintel);
      }
    }
  }
  b.face(
    [x - extent, top + 0.04, z],
    [x + extent, top + 0.04, z],
    [x + extent, top + 0.04, z1],
    [x - extent, top + 0.04, z1],
    0xd6d1cb,
    steel ? 15 : 0,
    extent * 0.22,
    1,
  );
  for (const side of [-1, 1]) {
    const travel = s + side * d * 0.5;
    b.block(x, top - h * 0.18, travel, extent * 2, h * 0.18, 0.75, border);
    b.block(x, top - 0.46, travel, extent * 2, 0.46, 1, lintel);
    // Fence and handrail are inset below the physical top of the deck.
    for (let j = -10; j <= 10; j++) b.block(x + j * 8, top - 1.05, travel, 3, 0.24, 1.02, j % 2 ? white : coral);
  }
  const span = width * 0.5 + 18;
  if (w.theme === 0 || w.theme === 3) {
    // Rail cutout inset in the deck fascia. Its windows scroll on WebGL.
    const floor = top - Math.min(h - 0.86, 3.86),
      roof = top - 0.33;
    b.block(x, floor - 0.39, -z - 0.27, span * 2, 0.42, 0.78, 0x272931);
    b.face(
      [x - span, floor, z + 0.73],
      [x + span, floor, z + 0.73],
      [x + span, roof, z + 0.73],
      [x - span, roof, z + 0.73],
      0xffffff,
      8,
      span * 0.21,
      1,
    );
    b.block(x, roof, -z - 0.27, span * 2, 0.24, 1.06, 0xc4c0af);
  }
  if (himalaya) {
    textile(
      b,
      [x - width * 0.5, top - 0.1, z + 0.72],
      [x + width * 0.5, top - 0.1, z + 0.72],
      lean ? 23 : 39,
      1.92,
      rng,
    );
    if (!lean)
      textile(b, [x - width * 0.44, top - 0.73, z + 0.91], [x + width * 0.44, top - 0.73, z + 0.91], 31, 3.19, rng);
  }
  if (japan) {
    b.block(x, top - 1.22, -z - 0.43, width + 43, 0.91, 0.73, 0xe64522);
    for (let j = -4; j <= 4; j++) {
      const px = x + j * width * 0.135;
      b.rod([px, top - 0.98, z + 0.92], [px, top - 2.9, z + 0.92], 0.077, border);
      b.block(px, top - 3.84, -z - 0.86, 1.42, 1.91, 1.24, 0xff9136, 12);
      b.block(px, top - 4.03, -z - 0.86, 1.45, 0.21, 1.28, border);
    }
  }
  if (steel) {
    for (const side of [-1, 1]) {
      // Stay entirely beyond the flyable width when adding towers and cables.
      const far = w.bound(s) + Math.abs(x - w.center(s)) + 18;
      const p = x + side * far,
        h = 29;
      b.block(p, top - 8, s, 5, h + 8, 8, 0x323d53, 13, 0x33465a, 12);
      const start = [p, top + h, -s];
      for (const offset of [2, 6, 10, 14, 18, 22]) {
        const t = lift(start, -offset * 0.53);
        b.rod(t, [p + side * (offset * 0.68), top, -s], 0.24, amber);
        b.rod(t, [p - side * (offset * 0.68), top, -s], 0.24, amber);
      }
    }
  }
  portalBeacons(b, a);
}

export function tower(b, x, y, s, width, h, depth, id, inner = false) {
  const tile = 4 + (id % 4);
  const color = [0xc9cce1, 0xb3cad5, 0xb89886, 0xc5c5d8, 0xe9c8b8, 0x9db4d0, 0xaea29f][id % 7];
  const top = 0x646479,
    lip = 0xd8cfc2;
  const base = y - h;
  b.block(x, base, s, width, h, depth, tint(color, 1.14), tile, top, 24);
  if (!inner) return;
  // The ledges stay inside the collision envelope as closely as possible.
  for (const k of [-1, 1]) {
    const px = x + k * (width / 2 - 0.29);
    b.block(px, base, s, 0.73, h, depth + 0.15, lip, 13);
  }
  const n = Math.ceil(h / 22);
  for (let i = 0; i < n; i++) b.block(x, y - 0.55 - i * 22, s, width + 0.13, 0.55, depth + 0.19, lip);
  const z = -s + depth * 0.5 + 0.14;
  const e = 0xffa356;
  b.face(
    [x - width * 0.46, y - 2, z],
    [x + width * 0.46, y - 2, z],
    [x + width * 0.46, y - 1.4, z],
    [x - width * 0.46, y - 1.4, z],
    e,
  );
  b.face(
    [x - width * 0.43, y + 0.04, z - 0.4],
    [x + width * 0.43, y + 0.04, z - 0.4],
    [x + width * 0.43, y + 0.04, z - depth + 0.7],
    [x - width * 0.43, y + 0.04, z - depth + 0.7],
    0xc9ced8,
    15,
    2,
    2,
  );
  for (let j = 0; j < 4; j++) {
    const sign = j & 1 ? -1 : 1,
      k = j > 1 ? -1 : 1;
    b.block(x + sign * width * 0.38, y - 0.02, s + k * depth * 0.37, 0.47, 0.16, 0.66, 0xff8056);
  }
}

export function cityBlock(w, b, i, step, rng, lean) {
  const s = i * step,
    k = s + step;
  const at = (t, d) => [w.center(t) + d * w.bound(t), w.base(t), -t];
  const A = at(s, -1),
    B = at(s, 1),
    C = at(k, 1),
    D = at(k, -1);
  const start = b.vertices;
  for (const [p, u, v] of [
    [A, 0, s],
    [B, 1, s],
    [C, 1, k],
    [D, 0, k],
  ])
    b.vertex(...p, u * 2, v / 31, 9, 0xc1c3cd);
  b.quad(start, start + 1, start + 2, start + 3);
  for (const side of [-1, 1]) {
    b.face(at(s, side), at(s, side * 5), at(k, side * 5), at(k, side), 0x635d73);
    b.face(
      lift(at(s, side * 0.953), 0.1),
      lift(at(s, side * 0.964), 0.1),
      lift(at(k, side * 0.964), 0.1),
      lift(at(k, side * 0.953), 0.1),
      0xffefd7,
    );
  }
  if (i % 12 === 0) {
    // The crossings are projected on the sloping street to keep them fixed
    // under the buildings as the boulevard changes direction.
    for (let n = 0; n < 32; n++) {
      const x = (n - 15.5) * 0.058;
      const a = lift(at(s, x), 0.085),
        d = lift(at(k, x), 0.085);
      const b1 = lift(at(s, x + 0.033), 0.085),
        c = lift(at(k, x + 0.033), 0.085);
      b.face(a, b1, c, d, 0xddd9da);
    }
  }
  if (i % 4) return;
  for (const side of [-1, 1]) {
    const anchor = w.center(s) + side * (w.bound(s) + 5);
    const floor = w.base(s);
    b.block(anchor, floor - 3, s, 1.14, 15, 1.14, 0x474356, 10);
    b.rod([anchor, floor + 12, -s], [anchor - side * 4.5, floor + 12, -s], 0.29, 0x46455a);
    b.block(anchor - side * 3.63, floor + 11, -s, 2.01, 0.86, 1.13, 0xffdf94);
    // Amber avenue lights with a red navigation strip up every fourth mast.
    if (i % 16 === 0) b.block(anchor, floor + 2, s - 0.63, 0.53, 6.97, 0.15, 0xff6635);
    for (let line = 0; line < (lean ? 2 : 4); line++) {
      const d = line * 47 + 4;
      const depth = 24 + rng() * 9,
        width = 24 + rng() * 15;
      const h = (33 + 124 * rng() + line * 33) * (1 + 0.49 * Math.sin(0.013 * s + side + line));
      const j = s + step * 2;
      const cx = w.center(j) + side * (w.bound(j) + width * 0.5 + d + 10);
      tower(b, cx, w.base(j) + h, j, width, h + 50, depth, (rng() * 112) | 0, false);
      if (line === 0) {
        const top = w.base(j) + h;
        if (rng() < 0.39) b.block(cx, top, j, width * 0.6, 11, depth * 0.71, 0x9d9993, 13);
        const inside = cx - side * (width * 0.5 + 0.27);
        const led = i % 3 === 0 ? 0xff6634 : i % 3 === 1 ? 0xffedc4 : 0x76a8ff;
        const a = -j + depth * 0.37,
          c = -j - depth * 0.37;
        b.face([inside, top - 32, a], [inside, top - 32, c], [inside, top - 9, c], [inside, top - 9, a], led, 13, 1, 1);
        b.block(inside, top - 33, j, 0.48, 0.96, depth * 0.86, led);
        b.block(inside, top - 10, j, 0.48, 0.96, depth * 0.86, led);
      }
      if (line === 1 && rng() < 0.25) b.rod([cx, w.base(j) + h, -j], [cx, w.base(j) + h + 28, -j], 0.85, 0xe3bf9f);
    }
  }
}
