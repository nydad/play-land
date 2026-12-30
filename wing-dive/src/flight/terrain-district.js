// Larger landmarks are placed in clearings behind the playable boundary.
// Their foundations follow the same local break in the hillside as the trees.
// Smaller changeable details share the architecture atlas and draw range.
import { lift, lerp, mix, random, tint, TAU } from './terrain-batch.js';
import { baseHeight } from './terrain-rocks.js';

const white = 0xffefd4,
  red = 0xee3929,
  dark = 0x332934,
  wood = 0x704033,
  gold = 0xf3b047;
const districts = [
  ['village', 'falls', 'cable', 'village', 'cable', 'falls'],
  ['buttes', 'mesa', 'buttes', 'mesa'],
  ['falls', 'light', 'cottages', 'falls', 'falls', 'cottages', 'light'],
  [],
  ['temple', 'shrine', 'shrine', 'temple'],
  ['light', 'town', 'stacks', 'town', 'stacks'],
  ['pagoda', 'falls', 'shrine', 'pagoda', 'falls'],
  ['berg', 'berg', 'berg'],
];
export function plan(w) {
  const types = districts[w.theme];
  const rng = random(4822 + w.theme);
  const sites = [];
  if (!types.length) return sites;
  let i = 0;
  for (let k = w.theme === 4 || w.theme === 6 ? 3 : 2; k * 64 < w.length - 75; k += 3 + Math.floor(rng() * 4)) {
    const type = types[i % types.length];
    const side = (i++ % 2 === 0 ? 1 : -1) * (w.theme === 5 || w.theme === 1 ? -1 : 1);
    const s = k * 64;
    if (type === 'falls' && w.spans.some((a) => Math.abs(a.s - s) < 31)) continue;
    sites[k] = { s, type, side };
  }
  return sites;
}

function clearing(w, s, side, offset = 14) {
  const center = w.center(s) + side * (w.bound(s) + offset);
  const floor = baseHeight(w, center, s);
  return [center, floor];
}

// A curtain of plunging water that follows each step of the eroded cliff down
// to the shore. The breaks between rivulets expose the underlying shaded rock.
function falls(w, b, s, sign, rng, lean) {
  const m = lean ? 3 : 7,
    n = lean ? 20 : 32;
  const width = 8 + rng() * 8;
  for (let strand = 0; strand < (lean ? 1 : 3); strand++) {
    const span = strand ? width * (0.27 + 0.23 * rng()) : width;
    const station = s + (strand === 0 ? 0 : strand === 1 ? -width * 0.71 : width * 0.86);
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        a = 1 - Math.pow(t, 1.32);
      for (let i = 0; i <= m; i++) {
        const u = i / m;
        const q =
          station +
          11 * t * t +
          span * (u - 0.5) * (0.47 + t * 0.76) +
          2.43 * Math.sin(t * 12 + strand) +
          0.29 * Math.sin(t * 11.84 + u * 7.17);
        const { x, half } = w.river(q);
        const shore = x + sign * (half - 2);
        const px = mix(shore, w.center(q) + sign * (w.bound(q) + 24), a);
        const foam = Math.max(0, 1 - Math.abs(t - 0.82) * 9);
        const cutoff = j === n ? 1.72 : 0;
        const y =
          baseHeight(w, px, q) -
          0.41 +
          Math.min(1, j * 0.52) * (0.84 + 0.43 * (1 - t * t) + 0.42 * rng() + foam * 0.37) -
          cutoff;
        const k = b.vertices;
        b.vertex(px, y, -q, u, t, 16, 0xc5f7ff);
        if (i && j) b.quad(k - m - 2, k - m - 1, k, k - 1);
      }
    }
  }
}

function roof(b, x, y, s, w, d, h, color) {
  const z = -s,
    l = x - w * 0.5,
    r = x + w * 0.5,
    n = z + d * 0.5,
    f = z - d * 0.5;
  const peak = [x, y + h, n],
    back = [x, y + h, f];
  for (const side of [l, r]) {
    b.face([side, y, n], [side, y, f], back, peak, color, 3, 1.8, 1.26);
    b.face([side, y - 0.53, n], [side, y - 0.53, f], [side, y, f], [side, y, n], wood);
    b.face([side, y, n], [x, y, n], peak, peak, tint(wood, 1.49), 2);
  }
  b.rod([l, y, n], [x, y + h, n], 0.27, white);
  b.rod([r, y, n], [x, y + h, n], 0.27, white);
}

function lodge(w, b, q, side, offset, rng, lean, nordic = false) {
  const [x, y] = clearing(w, q, side, offset);
  const d = 11 + rng() * 3,
    h = 9.6 + rng() * 4.2,
    sw = 14 + rng() * 4.4;
  const body = nordic ? 0xf39c71 : 0xfff1e0;
  b.block(x, y - 29, q, sw + 2.75, 30, d + 3.1, 0x9f9489, 1, 0xbfb6a6, 13);
  b.block(x, y + 1, q, sw, h, d, body, 11, wood);
  for (const j of [1, 1 + h * 0.5, h + 0.52]) {
    b.block(x, y + j, q, sw + 1.8, 0.55, d + 1.74, wood);
  }
  roof(
    b,
    x,
    y + h + 0.87,
    q,
    sw + 3.1,
    d + 3.1,
    nordic ? 8.43 : 5.76,
    nordic ? 0x404964 : rng() > 0.33 ? 0xb53521 : 0x5f423d,
  );
  if (lean) return;
  b.block(x + 3, y + h + 3, q - 3, 2, 4, 2.2, 0xccbcae, 1);
  // Flower boxes on the timber balcony.
  const z = -q + d * 0.5 + 0.88;
  for (let i = 0; i < 4; i++) {
    const px = x + (i - 1.5) * sw * 0.25;
    b.block(px, y + h * 0.5 + 1.98, -z, sw * 0.19, 0.38, 0.4, 0x27502a);
    b.block(px, y + h * 0.5 + 2.29, -z, sw * 0.2, 0.33, 0.53, red);
  }
}

function pennant(b, pole, height, flagWidth) {
  const [x, y, z] = pole;
  b.rod(pole, lift(pole, height), 0.16, dark);
  const start = y + height,
    end = x + flagWidth;
  const at = (u, v) => [mix(x, end, u), start + flagWidth * (v - 0.95) - u, 0.4 + z + u * 0.44];
  const patch = (l, r, bottom, top, paint, lip = 0) => {
    const p = (u, v) => {
      const a = at(u, v);
      a[2] += lip;
      return a;
    };
    b.face(p(l, bottom), p(r, bottom), p(r, top), p(l, top), paint);
  };
  patch(0, 1, 0, 1, red);
  patch(0.39, 0.61, 0.15, 0.85, white, 0.1);
  patch(0.15, 0.85, 0.39, 0.61, white, 0.1);
}

// Two red gondolas over the village, with visible suspension cables.
function cable(w, b, s, side) {
  const span = 54,
    stations = [s - span, s, s + span];
  let x = 0;
  for (let t = s - span; t <= s + span; t += 6) x = Math.max(x, side * w.center(t) + w.bound(t) + 12);
  x *= side;
  const supports = stations.map((t) => [x, baseHeight(w, x, t) + 33, -t]);
  for (const p of supports) {
    b.rod(lift(p, -49), p, 0.82, 0x787b82);
    b.block(x, p[1] - 0.7, -p[2], 8.2, 0.71, 1.1, 0xa74b33);
  }
  for (let i = 0; i < 2; i++) {
    const from = supports[i],
      to = supports[i + 1];
    const mid = lift(lerp(from, to, 0.5), -2.8);
    for (const sign of [-1, 1]) {
      const shift = (p) => [p[0] + 3.67 * sign, p[1], p[2]];
      b.rod(shift(from), shift(mid), 0.105, dark);
      b.rod(shift(mid), shift(to), 0.105, dark);
      if (sign === side) continue;
      const p = shift(mid);
      b.rod(p, lift(p, -2), 0.32, dark);
      b.block(p[0], p[1] - 7.9, -p[2], 6.23, 6, 6.8, 0xffffff, 8, red);
      b.block(p[0], p[1] - 8.4, -p[2], 5.9, 0.55, 6.3, dark);
    }
  }
}

function pagoda(w, b, q, side, lean) {
  const [x, y] = clearing(w, q, side, 17);
  b.block(x, y - 37, q, 23, 40, 21, 0xb7b49b, 1, wood, 11);
  for (let k = 0; k < 4; k++) {
    const l = y + 3 + k * 8.24;
    const r = 12.2 - k * 1.39;
    b.block(x, l, q, r * 1.18, 6.4, r * 1.18, 0xffeece, 12, wood);
    b.block(x, l, q, r * 1.41, 0.87, r * 1.41, red);
    const p = (corner, t) => {
      const dx = corner % 3 === 0 ? -1 : 1,
        dz = corner > 1 ? -1 : 1;
      return [x + dx * r * t, l + 6 + 4 * (1 - t), -q + dz * r * t];
    };
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const A = lift(p(i, 1), 1.42),
        B = lift(p(j, 1), 1.42);
      const C = p(j, 0.51),
        D = p(i, 0.51);
      const E = lift(lerp(A, B, 0.5), -1.44),
        F = lerp(C, D, 0.5);
      b.face(A, E, F, D, 0x41494b, 3);
      b.face(E, B, C, F, 0x41494b, 3);
      b.rod(A, E, 0.29, red);
      b.rod(E, B, 0.29, red);
      if (!lean) b.rod(lift(D, -8.42), D, 0.41, red);
    }
  }
  const point = y + 36;
  b.block(x, point, q, 4, 3.1, 4, 0x39413b);
  b.rod([x, point, -q], [x, point + 11, -q], 0.43, gold);
  for (let i = 0; i < 5; i++) b.block(x, point + 3.3 + i * 1.2, q, 3 - i * 0.43, 0.36, 3 - i * 0.43, gold);
}

// Lantern lookout, striped sea beacon and tapered Tibetan prayer tower.
function beacon(w, b, q, side, lean) {
  const [x, y] = clearing(w, q, side, 14);
  const coast = w.theme !== 4;
  const stand = coast ? 0xfff5dd : 0xf5d7ad;
  b.block(x, y - 32, q, 18, 37, 15, 0xb7a586, 1, stand, 12);
  let rise = y + 5;
  const drum = (r, R, h, c) => {
    const n = lean ? 8 : 14;
    const vertex = (a, t) => [
      x + Math.cos((a * TAU) / n) * mix(r, R, t),
      rise + t * h,
      -q + Math.sin((a * TAU) / n) * mix(r, R, t),
    ];
    for (let i = 0; i < n; i++) b.face(vertex(i, 0), vertex(i + 1, 0), vertex(i + 1, 1), vertex(i, 1), c);
    rise += h;
  };
  if (coast) {
    for (let i = 0; i < 6; i++) drum(6 - 0.41 * i, 6 - 0.41 * (i + 1), 5.39, i % 2 === 0 ? red : stand);
    drum(3.54, 5.11, 1.32, dark);
    drum(5.11, 5.11, 0.75, dark);
    drum(5.11, 3.13, 0.61, dark);
    drum(3.13, 3.13, 5.2, 0xffda69);
    drum(4.34, 0.19, 3.45, red);
    b.rod([x, rise, -q], [x, rise + 4, -q], 0.17, dark);
  } else {
    b.block(x, rise, q, 15.42, 8, 14.59, stand);
    b.block(x, rise + 7.01, q, 16.11, 1.52, 15.42, 0xb0442b);
    rise += 8;
    drum(7.5, 7.5, 4, stand);
    drum(7.5, 6.58, 3.28, stand);
    drum(6.58, 4.17, 2.29, stand);
    drum(4.17, 1.2, 1.37, stand);
    b.block(x, rise - 1.23, q, 5.83, 4.41, 5.83, 0xe79d32, 11);
    rise += 3.11;
    for (let i = 0; i < 6; i++) drum(3.5 - i * 0.42, 2.48 - 0.37 * i, 1.42, gold);
    drum(1.21, 0.01, 3.71, gold);
  }
}

function shrine(w, b, q, side, lean) {
  const [x, y] = clearing(w, q, side);
  const isJapan = w.theme === 6;
  const main = isJapan ? 0xff3923 : 0xda8945;
  b.block(x, y - 27, q, 22, 31, 13, 0xc5bfab, 1, 0xc5b399, 9);
  for (const l of [-1, 1]) {
    const p = x + l * 7.3;
    b.block(p, y + 3, q, 1.89, 21, 2.26, main);
    b.block(p, y + 3, q, 2.31, 4, 2.96, dark);
    b.block(p, y + 21.89, q, 2.64, 1.81, 2.93, gold);
    b.rod([x, y + 25, -q], [x + l * 14, y + 26, -q], 0.92, dark);
  }
  b.block(x, y + 18.3, q, 21.2, 1.17, 1.14, main);
  b.block(x, y + 19.2, q, 3.51, 4.76, 1.91, 0x3f3040);
  b.block(x, y + 23.6, q, 23.8, 1.54, 2.41, main);
  if (!isJapan) beacon(w, b, q + 21, side, lean);
}

export function decorate(w, b, site, lean) {
  const { s, side, type } = site;
  const rng = random(128771 + s * 293 + w.theme);
  switch (type) {
    case 'falls':
      falls(w, b, s, side, rng, lean);
      break;
    case 'village':
    case 'cottages': {
      const nordic = type === 'cottages';
      lodge(w, b, s, side, 12, rng, lean, nordic);
      lodge(w, b, s - 21, side, 21, rng, lean, nordic);
      if (!lean) lodge(w, b, s + 19, side, 26, rng, lean, nordic);
      if (!nordic) {
        const [x, y] = clearing(w, s, side, 12);
        pennant(b, [x, y + 15, -s], 15.12, 6.19);
      }
      break;
    }
    case 'cable':
      cable(w, b, s, side);
      break;
    case 'light':
    case 'temple':
      beacon(w, b, s, side, lean);
      break;
    case 'shrine':
      shrine(w, b, s, side, lean);
      break;
    case 'pagoda':
      pagoda(w, b, s, side, lean);
      break;
    case 'town': {
      const [x, y] = clearing(w, s, side, 18);
      for (let i = -1; i <= 1; i++) {
        const h = 16 + rng() * 24;
        b.block(x, y - 35, s + i * 14, 21, 35 + h, 13, 0xc2d6e4, 5, white, 19);
        b.block(x, y + h, s + i * 14, 17, 3, 9, 0xefe9dd);
        b.block(x, y + h + 3, s + i * 14, 8, 2, 7, 0x9d947a);
      }
      break;
    }
  }
}
