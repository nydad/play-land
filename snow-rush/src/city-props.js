// Architectural silhouettes and street furniture for the second series.
// All faces use the same packed geometry and single texture as the street.
const WHITE = 0xffffff,
  IRON = 0x272436,
  CREAM = 0xfff0d1;
const TAU = Math.PI * 2;
const rotated = (t, d, y, r, a) => [t + r * Math.cos(a), d + r * Math.sin(a), y];
function dome(b, t, d, y, scale, style) {
  const n = b.reduced ? 8 : 12;
  const stripes = [
    [0x27af81, 0xffdc62],
    [0xf02e3e, 0xffefac],
    [0x249de7, 0x54ffd4],
    [0xffba24, 0xffdf55],
  ][style];
  // Continuous twisted flutes on an onion-shaped surface of revolution.
  const rings = [
    [0, 0.72],
    [0.23, 0.97],
    [0.74, 1.04],
    [1.12, 0.93],
    [1.56, 0.54],
    [2.14, 0.09],
  ];
  const pt = (i, j) => {
    const [h, r] = rings[j];
    return rotated(t, d, y + h * scale, r * scale, (TAU * i) / n + h * 0.46);
  };
  for (let i = 0; i < n; i++) {
    for (let k = 1; k < rings.length; k++) {
      const c = stripes[i % 2];
      b.face(pt(i, k), pt(i + 1, k), pt(i + 1, k - 1), pt(i, k - 1), c, 'cyl', k === 1 ? 0x744644 : c, 0.22, 0.36);
    }
    b.face(
      rotated(t, d, y, 0.73 * scale, (i * TAU) / n),
      rotated(t, d, y, 0.73 * scale, ((i + 1) * TAU) / n),
      rotated(t, d, y - 1.22 * scale, 0.73 * scale, ((i + 1) * TAU) / n),
      rotated(t, d, y - 1.22 * scale, 0.73 * scale, (i * TAU) / n),
      WHITE,
      'wall1',
      0xffd3a5,
      0.25,
      0.25,
    );
  }
  const fin = y + 2.13 * scale;
  b.box(t - 0.064, t + 0.064, d - 0.061, d + 0.061, fin - 0.19, fin + 1.03, 0xffd257, 0xfffbd3);
  b.box(t - 0.33, t + 0.33, d - 0.051, d + 0.051, fin + 0.56, fin + 0.68, 0xffcf43);
  b.glow(t, d - 0.08, fin + 0.51, 1.64, 0xffcf30, 0.53);
}
function kremlin(b, D, H, near, variant) {
  const W = b.length;
  b.slab(-0.23, W + 0.23, -0.27, D + 0.2, H, b.snow, 'snow');
  b.wall(-0.24, W + 0.21, -0.21, H - 0.35, H + 0.18, 0xffd8b1, 'blank', 0xa65747);
  if (!near) return;
  for (const t of [0, W]) {
    b.box(t - 0.17, t + 0.15, -0.29, 0.08, b.btm, H + 0.36, 0xdef0f7, b.snow);
    b.box(t - 0.28, t + 0.27, -0.38, 0.28, H - 0.41, H - 0.08, 0xd96642, b.snow);
  }
  if (variant === 0 || variant === 1) {
    const h = H + 1.56;
    b.box(W * 0.19, W * 0.81, D * 0.18, D * 0.72, H, h, 0xa52f29, b.snow);
    b.wall(W * 0.19, W * 0.81, D * 0.18 - 0.02, H, h, 0xffe6c7, 'wall0', undefined, 1, 0.25);
    b.box(W * 0.185, W * 0.815, D * 0.17, D * 0.73, h - 0.06, h + 0.18, 0xffefde);
    dome(b, W * 0.5, D * 0.4, h + 1.98, 1.92, variant === 0 ? 3 : 2);
    for (const i of [-1, 1]) {
      const x = W * 0.5 + i * W * 0.314;
      b.box(x - 0.88, x + 0.88, D * 0.18 - 1, D * 0.18 + 0.74, H, H + 1.23, 0xc94230, b.snow);
      dome(b, x, D * 0.18, H + 2.44, 1.15, i > 0 ? 0 : 1);
    }
  } else {
    for (let k = 0; k < 7; k++) {
      const t = (k * W) / 7;
      b.box(t, t + W * 0.092, -0.22, 0.31, H + 0.04, H + 0.86, 0xc3342b, b.snow);
    }
    b.wire([0.1, -0.32, H - 0.32], [W, -0.32, H - 0.32], 0.065, 0xffbc1f);
  }
}
function terrace(b, D, H, near) {
  const W = b.length;
  const z = H + 2.14;
  const p = -0.25,
    q = W + 0.25,
    m = D * 0.48;
  b.face([p, m, z], [q, m, z], [q, -0.22, H], [p, -0.22, H], 0xabb2cd, 'roof', 0xe5ebef);
  b.face([q, m, z], [p, m, z], [p, D + 0.22, H], [q, D + 0.22, H], 0x556687, 'roof');
  for (const t of [p, q]) {
    b.face([t, m, z], [t, m, z], [t, D + 0.22, H], [t, -0.22, H], 0x914c38, 'wall1', b.end, 1, 0.1);
    b.wire([t, -0.23, H], [t, m, z], 0.11, b.snow);
  }
  if (!near) return;
  b.box(p, q, -0.27, D + 0.31, H - 0.18, H + 0.015, CREAM, b.snow);
  b.wall(p, q, -0.265, H - 0.3, H - 0.2, 0x443836);
  b.box(0, W, m - 0.11, m + 0.19, z, z + 0.17, 0xbd6345, b.snow);
  for (const t of [W * 0.09, W * 0.91]) {
    b.box(t - 0.45, t + 0.45, m - 1.16, m + 1.04, z - 0.71, z + 0.76, 0xa2492c, b.snow);
    b.box(t - 0.53, t + 0.53, m - 1.2, m + 1.11, z + 0.63, z + 0.87, 0x795449, b.snow);
    for (let k = 0; k < 3; k++) {
      const d = m - 0.93 + k * 0.71;
      b.box(t - 0.19, t + 0.19, d, d + 0.41, z + 0.87, z + 1.45 + (k % 2) * 0.28, 0xd46b3e, 0x4c2736);
    }
  }
  for (let t = W / 4; t < W; t += W * 0.5) {
    b.box(t - 0.86, t + 0.86, 0.25, 2.55, H + 0.13, H + 1.65, 0xe2c5a0, b.snow);
    b.wall(t - 0.71, t + 0.71, 0.236, H + 0.27, H + 1.6, b.front, 'wall6', undefined, 0.25, 0.25);
    b.slab(t - 0.98, t + 0.98, 0.09, 2.7, H + 1.72, b.snow, 'snow');
  }
}
function tank(b, t, d, y) {
  const n = b.reduced ? 8 : 12;
  const r = 1.43;
  for (let i = 0; i < n; i++) {
    const pt = (k, h, v = r) => rotated(t, d, y + h, v, (k * TAU) / n);
    b.face(pt(i, 5), pt(i + 1, 5), pt(i + 1, 1.55), pt(i, 1.55), i % 2 ? 0x955c42 : 0xcb8053, 'cyl', 0x5c322d, 0.15);
    b.face(
      pt(i, 6.51, 0),
      pt(i + 1, 6.51, 0),
      pt(i + 1, 5, r + 0.32),
      pt(i, 5, r + 0.32),
      0xb69592,
      'roof',
      b.end,
      0.13,
      0.5,
    );
    if (!(i % 3)) {
      b.wire(pt(i, 0), pt(i + 3, 1.56), 0.17, IRON);
      const [x, z] = pt(i, 0);
      b.box(x - 0.08, x + 0.08, z - 0.08, z + 0.08, y, y + 1.69, IRON);
    }
  }
}
function manhattan(b, D, H, near, style, low, floors, variant) {
  const W = b.length;
  b.slab(0, W, 0, D, H, b.snow, 'snow');
  if (!near) return;
  b.box(-0.19, W + 0.19, -0.23, D + 0.2, H - 0.32, H + 0.085, 0xcab3af, b.snow);
  if (style === 0 || style === 1) {
    tank(b, W * 0.4, D * 0.43, H + 0.04);
  } else if (style === 2 || style === 3) {
    // Fire escapes with railings set off the brick wall.
    const a = W * 0.28,
      d = W * 0.68;
    for (let i = 1; i < floors; i++) {
      const h = low + ((H - low) * i) / floors;
      b.box(a, d, -1.02, 0.1, h - 0.11, h, 0x302633);
      b.wall(a, d, -1, h, h + 0.98, 0x553c43, 'rail');
      b.gable(a, -1, 0, h, h + 0.98, 0x412f37, 'rail', undefined, 0.21);
      for (let j = 0; j < 2; j++) b.wire([a, -0.52 - 0.44 * j, h + 0.05], [d, -0.52 - 0.44 * j, h - 2.8], 0.113, IRON);
    }
  }
  // Leave the fire escapes clear. Vary the light and artwork across
  // opposite blocks even on the commercial strip where signed lots adjoin.
  if (style === 4 || style === 5 || (style > 5 && b.c.sector(b.s)[2] === 'market')) {
    const ad = variant % 3;
    const h = Math.min(H - 0.4, 10.81);
    b.box(W * 0.16, W * 0.84, -0.32, 0.1, h - 5.23, h + 0.12, IRON);
    b.wall(W * 0.17, W * 0.83, -0.34, h - 5.13, h, WHITE, 'ad' + ad);
    b.glow(W * 0.5, -0.72, h - 2.45, 9.5, [0xff2c5f, 0x25cbff, 0xff9e39][ad], 0.29);
  }
}
function canopy(b, t, d, h, c, r) {
  for (let j = 0; j < 10; j++) {
    const pt = (i) => rotated(t, d, h, r, (TAU * i) / 10);
    const top = [t, d, h + 0.84];
    const color = j % 2 ? CREAM : c;
    b.face(top, top, pt(j), pt(j + 1), color);
    b.wire(pt(j), pt(j + 1), -0.2, color);
  }
  b.box(t - 0.06, t + 0.06, d - 0.06, d + 0.06, h - 2.6, h + 0.94, CREAM);
}
function harbourHouse(b, D, H, near, style, low, floors) {
  const W = b.length;
  b.slab(0, W, 0, D, H, 0xd5e0ea, 'snow');
  if (!near) return;
  const level = (H - low) / floors;
  for (let i = 0; i < floors; i++) {
    const h = H - i * level;
    b.box(-0.16, W + 0.21, -1.05, D + 0.18, h - 0.24, h + 0.06, 0xfdf7ea, b.snow);
    b.wall(0.1, W - 0.1, -0.98, h + 0.06, h + 1.04, 0x9ff0ff, 'blank', 0x489cb4);
    b.wall(0.1, W - 0.1, -0.99, h + 0.94, h + 1.04, 0xffffff);
    for (let x = 1; x < W - 1; x += 2.3) b.wall(x - 0.043, x + 0.042, -1, h, h + 1.02, 0xe8eeeb);
  }
  if (style % 2 === 0) {
    const c = [0xe43b29, 0x1593ed, 0xf29b11, 0xeb293b][style >> 1];
    for (const t of [W * 0.26, W * 0.74]) {
      canopy(b, t, 2.39, H + 2.64, c, 1.98);
      b.box(t - 0.63, t + 0.71, 1.94, 2.74, H, H + 0.68, 0x925d34, b.snow);
    }
  } else {
    b.box(W * 0.1, W * 0.71, D * 0.2, D * 0.75, H, H + 2.11, 0xe9f7fa, b.snow);
    b.wall(W * 0.13, W * 0.68, D * 0.2 - 0.02, H + 0.17, H + 1.94, b.front, 'wall4', undefined, 0.75, 0.25);
  }
}
export function districtRoof(b, D, H, near, style, low, floors, variant) {
  switch (b.key) {
    case 'moscow':
      return kremlin(b, D, H, near, variant);
    case 'london':
      return terrace(b, D, H, near);
    case 'newyork':
      return manhattan(b, D, H, near, style, low, floors, variant);
    case 'sydney':
      return harbourHouse(b, D, H, near, style, low, floors);
  }
}

// Park the vehicles on a levelled side road beyond the playable curb.
// Vertical positions are interpolated between the high and low axles.
function vehicle(b, side, s, bus) {
  const W = bus ? 9.71 : 5.31,
    D = bus ? 2.44 : 2.08;
  b.orient(side, s - W * 0.5, s + W * 0.5, 0.93);
  const y = b.c.y(s - W * 0.5, side * b.c.width(s)) - b.base + 0.114;
  const drop = (b.c.y(s + W * 0.5, side * b.c.width(s)) - b.base + 0.114 - y) / W;
  const at = (t, d, h) => [t, d, y + drop * t + h];
  const panel = (l, r, d, a, z, c, img, foot = c) =>
    b.face(at(l, d, z), at(r, d, z), at(r, d, a), at(l, d, a), c, img, foot, 1, 1, side > 0);
  const cap = (a, z, u, v, h, c) => b.face(at(a, u, h), at(z, u, h), at(z, v, h), at(a, v, h), c);
  const front = (t, u, v, a, z, c, img) => b.gable(t, u, v, y + drop * t + a, y + drop * t + z, c, img);
  const red = 0xd91818,
    yellow = 0xffbb08,
    body = bus ? red : yellow,
    glass = 0x1f3646,
    highlight = 0x587a8c;
  const h = bus ? 4.25 : 1.13;
  // Silhouette, bumper, front glass, deck windows, headlights.
  cap(-0.08, W + 0.12, -0.04, D + 0.2, 0.026, 0x4c4454);
  cap(0, W, 0, D, h, bus ? 0xff5e52 : 0xffdf57);
  panel(0, W, 0, 0.37, h, body, undefined, bus ? 0x9e1221 : 0xcf6913);
  front(0, 0, D, 0.37, h, body);
  front(W, 0, D, 0.37, h, body);
  for (const t of [-0.02, W + 0.02]) {
    front(t, -0.01, D + 0.01, 0.32, 0.51, 0x463947);
    for (const d of [0.16, D - 0.54]) front(t, d, d + 0.36, 0.66, 0.92, t > 0 ? 0xef2828 : 0xfffbba);
    front(t, D * 0.39, D * 0.61, 0.56, 0.82, 0xfee342);
  }
  if (bus) {
    panel(0, W, -0.02, 0.44, h, WHITE, 'bus');
    for (const t of [-0.024, W + 0.024]) {
      front(t, 0.1, D - 0.1, 1.12, 2.27, glass);
      front(t, 0.12, D - 0.1, 2.94, 4.06, glass);
      front(t, 0.18, D - 0.17, 2.36, 2.94, WHITE, 'route');
      const trim = t + Math.sign(t) * 0.012;
      for (const h of [1.94, 3.66]) front(trim, 0.1, D - 0.12, h, h + 0.15, highlight);
      front(trim + Math.sign(t) * 0.012, D * 0.48, D * 0.52, 1.13, 2.26, red);
    }
    cap(0.47, W - 0.39, 0.36, D - 0.26, h + 0.013, 0xb23e40);
    cap(1.13, 1.92, 0.78, D - 0.71, h + 0.038, 0xe67e6e);
  } else {
    const a = 1.42,
      d = W - 1.25;
    b.face(
      at(a + 0.55, -0.04, 1.81),
      at(d - 0.36, -0.04, 1.81),
      at(d, -0.04, 1.1),
      at(a, -0.04, 1.1),
      highlight,
      'blank',
      glass,
    );
    panel(a + 1.29, a + 1.37, -0.05, 1.1, 1.77, yellow);
    for (const [t, l] of [
      [a, a + 0.55],
      [d, d - 0.36],
    ])
      b.face(at(l, 0, 1.83), at(l, D, 1.83), at(t, D, 1.105), at(t, 0, 1.105), highlight, 'blank', glass);
    cap(a + 0.54, d - 0.35, -0.03, D + 0.04, 1.84, 0xffd636);
    const x = W * 0.535;
    panel(x - 0.55, x + 0.55, -0.02, 0.42, 1.1, WHITE, 'taxi');
    panel(x - 0.43, x + 0.44, 0.65, 1.83, 2.12, WHITE, 'taxi');
    front(x - 0.43, 0.65, 1.38, 1.83, 2.12, 0xffebb3);
    cap(x - 0.43, x + 0.44, 0.64, 1.39, 2.12, 0xffffbe);
    for (const d of [0.26, D - 0.39]) b.glow(0.01, d, 0.81 + y, 1.84, 0xffc073, 0.65);
  }
  const radius = bus ? 0.57 : 0.41;
  for (const t of [W * 0.214, W * 0.776]) {
    panel(t - radius, t + radius, -0.05, -0.025, 2 * radius, WHITE, 'wheel');
    panel(t - radius, t + radius, D - 0.16, -0.025, 2 * radius, IRON, 'wheel');
  }
}
function phoneBox(b, side, s) {
  b.orient(side, s, s + 1.1, 1.16);
  const y = b.c.y(s, side * b.c.width(s)) - b.base;
  const red = 0xc60c14;
  b.box(0, 1.13, 0, 1.13, y - 0.16, y + 2.58, red, red, 0.85, true);
  b.wall(0.03, 1.1, -0.013, y + 0.04, y + 2.58, WHITE, 'phone');
  b.gable(-0.013, 0.03, 1.11, y + 0.04, y + 2.58, WHITE, 'phone');
  b.gable(1.143, 0.03, 1.11, y + 0.04, y + 2.58, WHITE, 'phone');
  b.box(-0.055, 1.18, -0.051, 1.19, y + 2.55, y + 2.69, red, 0xf22124);
  b.box(0.12, 1.02, 0.08, 1.02, y + 2.68, y + 2.78, red, b.snow);
}
function signal(b, side, s) {
  b.orient(side, s, s + 1, 1.18);
  const y = b.c.y(s, side * b.c.width(s)) - b.base;
  b.box(-0.08, 0.08, -0.08, 0.08, y - 0.1, y + 5.74, 0x3d4250);
  b.box(-0.2, 0.2, -0.33, 0.39, y + 3.53, y + 5.31, 0xffac13);
  b.gable(-0.21, -0.27, 0.31, y + 3.58, y + 5.26, IRON);
  for (let k = 0; k < 3; k++)
    b.gable(
      -0.22,
      -0.12,
      0.14,
      y + 4.89 - k * 0.53,
      y + 5.14 - k * 0.53,
      k === 0 ? 0xff3f32 : k === 1 ? 0x804c15 : 0x0e6058,
    );
  b.gable(-0.16, -0.29, 1.63, y + 5.5, y + 6.18, WHITE, 'avenue');
  b.glow(-0.37, 0.03, y + 5.04, 1.1, 0xff350f, 0.7);
}
export function palm(b, s, side) {
  b.orient(side, s, s + 1, 1.76);
  const y = b.c.y(s, side * b.c.width(s)) - b.base;
  const h = y + 5.27 + Math.sin(s) * 0.91;
  b.box(-0.16, 0.17, -0.15, 0.16, y - 0.12, h, 0xa5784e);
  b.box(-0.49, 0.51, -0.49, 0.52, y - 0.18, y + 0.43, 0xd5d9ce, 0x84614a);
  for (let n = 0; n < 7; n++) {
    const a = (TAU * n) / 7;
    const dir = (k) => [Math.cos(k) * 2.21, Math.sin(k) * 0.96];
    const [x, u] = dir(a),
      [m, v] = dir(a + 0.31),
      [k, w] = dir(a - 0.31);
    const top = [0, 0, h],
      tip = [x * 1.73, u * 0.97, h + 0.5 - Math.sin(n) * 0.52];
    const left = [m * 0.78, v * 0.87, h + 0.81],
      right = [k * 0.78, w * 0.87, h + 0.81];
    const center = [x * 0.84, u * 0.91, h + 1.16];
    b.face(top, left, tip, center, 0x047249, 'blank', 0x349459);
    b.face(top, right, tip, center, 0x127962, 'blank', 0x89b94a);
  }
}
export function vehicleLot(key, side, index) {
  return key === 'london' ? index % 6 === (side < 0 ? 2 : 5) : key === 'newyork' && index % 3 === (side < 0 ? 1 : 2);
}
export function streetDetail(b, side, s, index) {
  if (vehicleLot(b.key, side, index)) {
    vehicle(b, side, s, b.key === 'london');
    return true;
  }
  if (b.key === 'london' && index % 4 === 1) phoneBox(b, side, s);
  if (b.key === 'newyork' && index % 4 === 0) signal(b, side, s);
  return false;
}
