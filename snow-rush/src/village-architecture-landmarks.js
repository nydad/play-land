import { TAU } from './course.js';

// All landmarks are baked into the horizon batch, beyond the lantern
// ropes. Nothing here occupies a rooftop or blocks a jump.
export function waterTank(a, x, y, z) {
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      a.bar([x + i * 1.23, y, z + j * 1.23], [x + i * 1.23, y + 2.26, z + j * 1.23], 0.112, 0x2c2545);
      a.bar([x + i * 1.23, y, z + j * 1.23], [x - i * 1.23, y + 2.24, z + j * 1.23], 0.067, 0x372436);
    }
  a.ring(x, y + 2.24, z, 1.78, 1.78, 3.52, 0x975a43, 10);
  for (const lift of [2.22, 3.24, 4.8, 5.55]) a.ring(x, y + lift, z, 1.83, 1.83, 0.21, 0x231f34, 10);
  a.ring(x, y + 5.75, z, 2.04, 0, 1.22, 0xffdddd, 10);
}

function tower(a, quad, x, y, z, rise, dyes) {
  const n = 18,
    r = rise * 0.188;
  const on = (t, r, h) => [x + Math.cos(t) * r, y + h, z + Math.sin(t) * r];
  const ring = (h, bottom, top, height, color) => a.ring(x, y + h, z, bottom * r, top * r, height, color, n);
  ring(-2, 0.85, 0.7, rise + 2, 0xb23532);
  for (const h of [rise - 6.2, rise - 5.7, rise - 1.2]) ring(h, 0.81, 0.81, 0.34, 0xffe7bb);
  for (let j = 0; j < 12; j++) {
    const f = (j / 12) * TAU;
    const sides = (d, h) => on(f + d, r * 0.742, rise + h);
    quad([sides(-0.099, -1.8), sides(0.099, -1.8), sides(0.099, -5.43), sides(-0.099, -5.43)], 0xffc667);
    a.bar(sides(0.22, -5.5), sides(0.22, -1.34), 0.137, 0xffeac8);
  }
  ring(-0.92 + rise, 0.92, 0.89, 0.67, 0x5d2541);
  ring(-0.28 + rise, 0.92, 0.77, 0.43, 0xffdac0);
  // Successive sections turn slightly to give the glazed stripes a spiral.
  const profile = [
    [0, 0.68],
    [0.24, 0.93],
    [0.5, 1],
    [0.82, 0.96],
    [1.11, 0.8],
    [1.38, 0.45],
    [1.68, 0.13],
    [1.95, 0.017],
  ];
  const point = (i, j) => on((j / n) * TAU + i * 0.116, profile[i][1] * r, rise + profile[i][0] * r);
  for (let i = 0; i < profile.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const light = 0.68 + 0.46 * Math.max(0, Math.sin((j / n) * TAU + 1.02 + i * 0.116)) + 0.13 * Math.sin(i * 0.82);
      quad([point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j)], dyes[j % 2], light);
    }
  ring(rise + r * 1.85, 0.079, 0.03, 1.97, 0xffbd33);
  ring(rise + r * 1.85 + 1.83, 0.129, 0, 0.86, 0xffe24c);
}

function whitestone(a, quad, x, y, z, h) {
  const snow = 0xe1efff,
    terra = 0xac3a23;
  const ring = (base, r, s, dy, color) => a.ring(x, y + base, z, r, s, dy, color, 8);
  ring(-2, 5, 4.7, h + 2, terra);
  ring(h - 1.2, 5.2, 5.1, 0.7, 0xff9b24);
  ring(h, 5.33, 4.85, 0.62, snow);
  ring(h + 0.62, 4.45, 3.56, 2.1, snow);
  ring(h + 2.72, 3.3, 3.3, 1.32, terra);
  ring(h + 4.04, 3.87, 0.92, 2.92, snow);
  for (let n = 0; n < 5; n++)
    ring(h + 6.96 + n * 0.69, 1.44 - 0.24 * n, 1.08 - 0.24 * n, 0.69, n % 2 ? 0xbe6214 : 0xffb617);
  ring(h + 10.3, 0.43, 0, 1.59, 0xffdb59);
  for (let side of [-1, 1]) {
    const pos = (t) => [x + side * (0.6 + t * 16), y + h + 9.4 - 4 * t - 2.71 * Math.sin(t * Math.PI), z - 2.9 * t];
    for (let i = 0; i < 18; i++) {
      const p = pos(i / 18),
        q = pos((i + 1) / 18);
      a.bar(p, q, 0.042, 0x502127);
      const tip = ([x, y, z]) => [x + 0.26, y - 1.31, z - 0.26];
      quad([p, q, tip(q), tip(p)], [0x3468db, 0xdcebff, 0xdc2f1c, 0x16875c, 0xffc31c][i % 5]);
    }
    const [ex, ey, ez] = pos(1);
    a.bar([ex, y, ez], [ex, ey + 0.48, ez], 0.138, 0x672322);
  }
}

function clockTower(a, quad, x, y, z) {
  const ring = (bottom, rad, next, height, color) => a.ring(x, y + bottom, z, rad, next, height, color, 4);
  const brick = 0x973d31,
    cream = 0xffd79d,
    slate = 0x3b4858;
  ring(-2, 5.1, 5.1, 20, brick);
  for (const base of [9.54, 13.28, 17.56]) ring(base, 5.39, 5.25, 0.35, cream);
  ring(18, 5.25, 5.25, 6.13, slate);
  ring(24.13, 5.61, 4.93, 0.5, cream);
  ring(24.63, 4.93, 2.24, 4.38, slate);
  ring(29.01, 2.39, 2.39, 2.05, brick);
  ring(31.06, 2.56, 0.19, 5.43, 0x436773);
  ring(36.49, 0.14, 0.04, 1.47, 0xffc760);
  for (let k = 0; k < 4; k++) {
    const cos = Math.cos(((k + 0.5) * TAU) / 4),
      sin = Math.sin(((k + 0.5) * TAU) / 4);
    const p = (u, h, d) => [x + u * cos + d * sin, y + h, z - u * sin + d * cos];
    for (const u of [-3.41, 3.41]) a.bar(p(u, 10, 3.62), p(u, 24.2, 3.62), 0.14, cream);
    for (const u of [-1.98, 0, 1.98])
      quad(
        [p(u - 0.64, 16.82, 3.64), p(u + 0.64, 16.82, 3.64), p(u + 0.64, 14, 3.64), p(u - 0.64, 14, 3.64)],
        0xffba5e,
      );
    const dial = (angle, radius, d) => p(radius * Math.sin(angle), 20.98 + radius * Math.cos(angle), d);
    for (let j = 0; j < 24; j++) {
      const left = (j * TAU) / 24,
        right = ((j + 1) * TAU) / 24;
      const center = dial(0, 0, 3.75);
      quad([center, dial(left, 2.51, 3.75), dial(right, 2.51, 3.75), center], 0xffedc2);
      if (!(j % 2)) a.bar(dial(left, 2.11, 3.8), dial(left, 2.39, 3.8), 0.057, slate);
    }
    for (const [angle, radius] of [
      [-1, 1.47],
      [0.79, 1.99],
    ])
      a.bar(dial(0, 0, 3.9), dial(angle, radius, 3.9), 0.089, 0x3e292d);
  }
}

function ferry(a, quad, x, y, z, angle) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const at = (i, h, j) => [x + i * cos - j * sin, y + h, z + i * sin + j * cos];
  const ring = (i, h, w, d) => [at(i - w, h, -d), at(i + w, h, -d), at(i + w, h, d), at(i - w, h, d)];
  function block(i, h, w, d, rise, tint, taper = 0) {
    const cap = ring(i, h + rise, w + taper, d + taper * 0.22);
    const base = ring(i, h, w, d);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      quad([base[j], base[k], cap[k], cap[j]], tint, j === 0 || j === 1 ? 0.82 : 1);
    }
    quad(cap, tint);
  }
  const gold = 0xffb637,
    green = 0x14594c,
    white = 0xfafff3;
  block(0, -0.12, 7.83, 2.6, 1.55, green, 0.77);
  block(0, 1.43, 8.6, 2.74, 0.29, white);
  block(0, 1.72, 6.84, 2.36, 2.08, gold);
  block(0, 3.8, 7.24, 2.63, 0.33, white);
  block(0, 4.13, 4.93, 2.07, 1.63, green);
  block(0, 5.76, 5.12, 2.19, 0.26, gold);
  block(-1.93, 6.02, 0.95, 0.86, 0.54, 0xefeddf);
  block(-1.93, 6.56, 0.9, 0.8, 0.24, 0x3d758b);
  for (const end of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const j = 1.39 * i - 1.31;
      const pane = (lat, y) => at(end * 6.87, y, lat);
      quad([pane(j - 0.49, 2.26), pane(j + 0.49, 2.26), pane(j + 0.49, 3.56), pane(j - 0.49, 3.56)], 0x284f70);
    }
    for (const x of [-7.93, -7.18, 7.18, 7.93]) a.bar(at(x, 1.67, end * 2.22), at(x, 2.58, end * 2.22), 0.058, white);
    for (const x of [-1, 1]) a.bar(at(x * 6.74, 2.56, end * 2.22), at(x * 8.2, 2.56, end * 2.22), 0.058, white);
  }
  for (let sign of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const l = i * 1.49 - 6.59,
        r = l + 1.26,
        f = 2.38 * sign;
      quad([at(l, 2.25, f), at(r, 2.25, f), at(r, 3.58, f), at(l, 3.58, f)], 0x234875);
    }
    for (let i = 0; i < 6; i++) {
      const l = i * 1.57 - 4.58,
        r = l + 1.36,
        f = 2.09 * sign;
      quad([at(l, 4.46, f), at(r, 4.46, f), at(r, 5.48, f), at(l, 5.48, f)], 0xabdefc);
    }
    for (let i = 0; i < 8; i++) {
      const u = i * 1.68 - 5.88;
      a.bar(at(u, 1.02, sign * 2.74), at(u, 1.93, sign * 2.74), 0.128, 0x162e43);
    }
    for (const h of [3.57, 3.79, 5.61]) a.bar(at(-4.89, h, sign * 2.18), at(4.89, h, sign * 2.18), 0.062, white);
    a.bar(at(-7.66, 0.02, sign * 2.68), at(-17, 0.02, sign * 4.5), 0.081, 0xb4f0ff);
    a.bar(at(-6.66, 0.03, sign * 2.41), at(-13, 0.03, sign * 3.22), 0.144, 0x8bd5f2);
  }
  a.bar(at(0, 6, 0), at(0, 8, 0), 0.12, white);
  quad([at(0, 8, 0), at(-1.62, 8, 0), at(-1.38, 7.18, 0), at(0, 7.18, 0)], 0xe9403d);
}

export function cityDetails(v, a, quad, sea) {
  switch (v.theme) {
    case 3: {
      const cluster = (x, z, s) => {
        tower(a, quad, x - 8, v.ground(x - 8, z), z, 15 * s, [0x078771, 0xffbc31]);
        tower(a, quad, x, v.ground(x, z), z - 4, 18.5 * s, [0xffe2a2, 0x4259b2]);
        tower(a, quad, x + 8, v.ground(x + 8, z), z, 14.75 * s, [0xcc3535, 0xffdf71]);
      };
      cluster(-49, -106, 1.08);
      cluster(63, 109, 0.91);
      tower(a, quad, 98, v.ground(98, 9), 9, 17.15, [0x29ab70, 0xc34547]);
      break;
    }
    case 4:
      clockTower(a, quad, 109, v.ground(109, -10), -10);
      break;
    case 6:
      ferry(a, quad, -37, sea, -121, 0.32);
      ferry(a, quad, -126, sea, 22, 1.36);
      break;
    case 7:
      for (const [x, z, h] of [
        [46, -102, 15],
        [-52, -104, 10],
        [-98, 9, 13],
        [9, 109, 11],
      ])
        whitestone(a, quad, x, v.ground(x, z), z, h);
      break;
  }
}
