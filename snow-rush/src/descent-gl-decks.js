import { lerp, rng } from './course.js';
import { lift, mix, tint } from './descent-gl-mesh.js';

const panelTypes = {
  awning: [0, 0xd53348],
  sail: [1, 0x19c6be],
  glass: [2, 0x6dccdf],
  train: [3, 0x687f9e],
  bridge: [4, 0xbd7643],
  ramp: [5, 0xffb520],
  terrace: [6, 0xe6d6c9],
  arch: [7, 0xca9e7b],
};
const roofPaint = [
  [0x395484, 0x325774, 0x4d6282, 0x5a4974],
  [0x394b61, 0x645679, 0x495d7c, 0x274b64],
  [0xdc6a48, 0x278c94, 0x4475ac, 0xdc8e61],
  [0x198c77, 0x514e99, 0xc33954, 0x266e97],
  [0x404659, 0x74575c, 0x735447, 0x3e526f],
  [0x6a4869, 0x345786, 0x365c85, 0x6c4e8a],
  [0xd95b32, 0x19a0b6, 0xe4513c, 0x358eb0],
  [0x415c7c, 0x9d4646, 0x2f6987, 0x856874],
];
export function tiles(q, h, a, b, u0, u1, p, theme, depth) {
  const color = roofPaint[theme][h.style % 4];
  const salt = (h.rise ? 0 : 1) + 0.01 + ((h.style * 29) % 1000) * 0.00092;
  const exposure = u1 <= 0 ? 0.86 : 0.33;
  const light = h.style % 3 === 1 && theme !== 0 && theme !== 7 ? 1 : 0;
  const emit = (s, u) => {
    q.vertex(p(u, s), color, s - (h.b + h.a) / 2, u);
    q.limits.push(depth, h.w / 2, exposure, salt);
    q.fittings.push(0, 0, light, 0);
  };
  emit(a, u0);
  emit(a, u1);
  emit(b, u1);
  emit(b, u0);
}

// The same (station, transverse offset) is used across the physics
// surface, fascia, structural frame, end faces and decorative seams.
function top(block, h, p, s0, s1) {
  const w = h.w * 0.5,
    l = (h.b - h.a) * 0.5;
  if (h.kind === 'roof') {
    for (const edge of [-w, 0]) tiles(block.roof, h, s0, s1, edge, edge + w, p, block.theme, l);
    return;
  }
  const [kind, color] = panelTypes[h.kind];
  const q = block.panel,
    count = kind >= 1 && kind <= 3 ? 8 : 2;
  const emit = (s, u) => {
    q.vertex(p(u, s), color, u, s - h.a - l);
    q.limits.push(kind, w, l, kind === 3 ? Math.max(1, Math.round(l / 8)) : h.lane ? 1 : 0);
  };
  for (let i = 0; i < count; i++) {
    const a = w * ((2 * i) / count - 1),
      b = w * ((2 * (i + 1)) / count - 1);
    emit(s0, a);
    emit(s0, b);
    emit(s1, b);
    emit(s1, a);
  }
  if (kind === 2 || kind === 3) {
    // The visible undersides of the canopy's thin steel ribs are kept
    // below the ride height. Top grid and reflections live in the shader.
    for (const sign of [-1, 1]) {
      const a = p(sign * w, s0),
        b = p(sign * w, s1);
      const light = kind === 2 ? 0xc7f7ff : 0xffaf52;
      block.q.add(lift(a, -0.03), lift(b, -0.03), lift(b, -0.16), lift(a, -0.16), light);
    }
  }
}

// Shopfronts share a texture sheet with the houses off the main road.
function shop(block, h, a, b, groundA, groundB, number, door, main) {
  const q = block.q,
    k = h.style % 6;
  const random = ((number * 143 + h.id * 581 + 41) % 113) / 113;
  const e = Math.min(a[1] - groundA, b[1] - groundB);
  if (e < 0.15) return;
  const light = block.theme === 0 || block.theme === 1 || block.theme === 3 || block.theme === 5;
  const tone = main ? 0xfadcc6 : 0xb6b2cd;
  const rows = Math.max(1, Math.round(e / 3.04));
  for (let i = 0; i < rows; i++) {
    const t = i / rows,
      s = (i + 1) / rows;
    const wall = (p, y, u) => [p[0], lerp(p[1], y - 0.14, u), p[2]];
    const bay = i === rows - 1 && door ? 12 : (random + i * 0.432) % 1 < (light ? 0.71 : 0.36) ? 0 : 6;
    q.add(
      wall(a, groundA, t),
      wall(b, groundB, t),
      wall(b, groundB, s),
      wall(a, groundA, s),
      tone,
      k + bay,
      tint(tone, 0.74),
    );
    if (i === 0 && bay === 0 && main && light) {
      const center = mix(a, b, 0.5);
      block.veil([center[0], center[1] - 1.2, center[2] + 0.19], 2.47, 2.02, 0x754216);
    }
  }
}
function drape(block, h, p, s0, s1, sign) {
  const q = block.q,
    w = (sign * h.w) / 2,
    kind = h.kind;
  const a = p(w, s0),
    b = p(w, s1);
  const material = kind === 'sail' ? 0x106976 : 0x903e46;
  q.add(a, b, lift(b, -0.34), lift(a, -0.34), material);
  q.add(lift(a, -0.34), lift(b, -0.34), lift(b, -0.445), lift(a, -0.445), 0xffdd77);
  const inside = p(w * 0.9, s0);
  block.bar(lift(inside, -0.1), lift(inside, -1.1), 0.092, 0x696b80);
  const prev = p(w * 0.9, s1);
  block.bar(lift(inside, -0.24), lift(prev, -0.24), 0.11, 0xc4a782);
}
function vault(block, h, p, s0, s1, sign, k) {
  const q = block.q,
    w = (sign * h.w) / 2;
  const x = p(w, s0),
    y = p(w, s1);
  const arch = h.kind === 'arch',
    ramp = h.kind === 'ramp',
    glass = h.kind === 'glass';
  const color = arch ? 0x7c5140 : glass ? 0x1d5068 : 0x713c38;
  const trim = arch ? 0xde9f68 : glass ? 0x90dee7 : ramp ? 0xffb427 : 0xc37543;
  const a = lift(x, -0.08),
    b = lift(y, -0.08);
  const band = (hi, lo, c) => q.add(lift(x, -hi), lift(y, -hi), lift(y, -lo), lift(x, -lo), c);
  band(0, 0.1, color);
  band(0.1, 0.26, trim);
  band(0.26, 0.48, tint(color, 0.78));
  band(0.48, 0.63, tint(trim, 0.85));
  const end = lift(a, -0.55),
    end2 = lift(b, -0.55);
  const ab = [a[0], block.v.ground(a[0], a[2]) - 0.16, a[2]];
  const bb = [b[0], block.v.ground(b[0], b[2]) - 0.16, b[2]];
  if (arch) {
    const d = k % 3 === 1 ? 0.68 : 1.36,
      curve = lift(a, -d),
      next = lift(b, -((k + 1) % 3 === 1 ? 0.68 : 1.36));
    q.add(end, end2, next, curve, 0xd3a592, -1, 0x9b776c);
    if (k % 3 === 0) {
      const pillar = [a[0] - sign * 0.63, a[1], a[2] - 0.56];
      block.bar([pillar[0], ab[1], pillar[2]], pillar, 0.56, 0xbe8571);
    }
  } else {
    if (glass || k % 2 === 1) block.bar(a, ab, glass ? 0.092 : 0.19, color);
    const one = lift(a, -0.55),
      two = lift(b, -0.55);
    const run = mix(ab, one, 0.32),
      next = mix(bb, two, 0.32);
    block.bar(one, next, 0.077, trim);
    if (!block.lean || glass) block.bar(two, run, 0.069, tint(trim, 0.78));
    block.bar(run, next, 0.087, color);
  }
}
function coach(block, h, p, s0, s1, sign, k) {
  const q = block.q,
    w = h.w * 0.5 * sign;
  const a = p(w, s0),
    b = p(w, s1);
  const glass = sign < 0 ? 0x354660 : 0x435670;
  const red = h.style % 2 === 1 ? 0xe74032 : 0xd8342a;
  const band = (u, v, c) => q.add(lift(a, -u), lift(b, -u), lift(b, -v), lift(a, -v), c, -1, tint(c, 0.76));
  band(0.0, 0.38, 0xfff7d9);
  band(0.38, 0.61, red);
  band(0.61, 2.15, glass);
  band(2.15, 2.81, 0xffedce);
  band(2.81, 3.31, red);
  const left = mix(a, b, 0.085),
    right = mix(a, b, 0.912);
  left[0] += sign * 0.025;
  right[0] += sign * 0.025;
  q.add(
    lift(left, -0.74),
    lift(right, -0.74),
    lift(right, -2.03),
    lift(left, -2.03),
    k % 5 === 3 ? 0x8bc4d6 : 0xffe796,
    -1,
    0x846770,
  );
  const center = mix(a, b, 0.5);
  if (k % 5 === 0) {
    q.add(lift(left, -2.2), lift(right, -2.2), lift(right, -3.04), lift(left, -3.04), red);
    block.bar(lift(center, -0.62), lift(center, -3.15), 0.096, 0x3c4054);
  }
  const foot = (x) => [x[0], block.v.ground(x[0], x[2]) - 0.24, x[2]];
  const rail = p(w * 0.7, s0),
    next = p(w * 0.7, s1);
  block.bar(lift(rail, -3.08), lift(next, -3.09), 0.25, 0x282940);
  const chassis = (a, b) =>
    q.add(lift(a, -3.23), lift(b, -3.23), lift(foot(b), 0.41), lift(foot(a), 0.41), 0x474253, -1, 0x191d35);
  chassis(rail, next);
  block.bar(foot(rail), lift(foot(rail), 0.5), 0.18, 0x39334b);
  block.bar(lift(foot(rail), 0.225), lift(foot(next), 0.225), 0.14, 0x575a69);
  if (k % 2 === 0) {
    const ax = lift(center, -3.15);
    block.bar([ax[0] - sign * 1.8, ax[1], ax[2]], [ax[0] - 0.05 * sign, ax[1], ax[2]], 0.51, 0x262739);
  }
}
function front(block, h, p, s, sign) {
  const w = h.w / 2,
    q = block.q;
  const kind = h.kind,
    roof = kind === 'roof',
    terrace = kind === 'terrace';
  const cloth = kind === 'sail' || kind === 'awning',
    train = kind === 'train',
    glass = kind === 'glass';
  const n = roof || terrace ? Math.max(4, Math.round(h.w / 6.1) * 2) : 8;
  const beam = train ? 0xd42b21 : glass ? 0x20536c : kind === 'sail' ? 0x13ada8 : 0x804b42;
  for (let i = 0; i < n; i++) {
    const a = p(((i * 2) / n - 1) * w, s),
      b = p((((i + 1) * 2) / n - 1) * w, s);
    const near = (c, dy, ds = 0.01) => [c[0], c[1] - dy, c[2] + sign * ds];
    const trim = (up, down, c, tile = -1) => q.add(near(a, up), near(b, up), near(b, down), near(a, down), c, tile);
    if (roof || terrace) {
      // A straight soffit beneath the pitched roof, with a separate gable.
      const base = p(w, s)[1] - 0.48;
      const left = [a[0], base, a[2]],
        right = [b[0], base, b[2]];
      q.add(a, b, right, left, 0x784a49, -1, 0x4f3648);
      trim(0.012, 0.405, 0xfff8ee, 25);
      const gl = block.v.ground(a[0], a[2]),
        gr = block.v.ground(b[0], b[2]);
      shop(block, h, left, right, gl, gr, i, i === Math.floor(n * 0.5), true);
      if (roof && i === n / 2 && h.rise > 1.15) {
        const center = [a[0], base + 0.48, a[2] + 0.12 * sign];
        block.billboard(center, 0.52, 0.44, 26);
        block.veil(center, 1.75, 1.37, 0x9b5628);
      }
      if (i === 0 || i === n - 1) {
        const edge = mix(a, b, 0.5);
        block.billboard([edge[0], base - 0.63, edge[2] + 0.12 * sign], 0.324, 0.61, 27);
        block.veil(lift(edge, -0.96), 1.7, 1.72, 0xff8241);
      }
      if (!block.lean && i % 3 === 1) {
        q.add(near(a, 0.24, 0.064), near(b, 0.24, 0.064), near(b, 0.84, 0.064), near(a, 0.84, 0.064), 0xe5f3ff, 30);
      }
    } else if (cloth) {
      if (kind === 'sail') {
        trim(0.118, 0.44, 0x169897);
        trim(0.44, 0.57, 0xffe582);
      } else trim(0.118, 0.61, 0xffebdb, 28);
      trim(0.005, 0.118, kind === 'sail' ? 0x26daca : 0xe92638);
      const point = mix(a, b, 0.5);
      block.veil(lift(point, -0.52), 1.53, 1.36, 0x9d5732);
    } else if (train) {
      const edge = i === 0 || i === n - 1;
      trim(0, 0.53, beam);
      trim(0.53, 0.73, 0xffecd2);
      trim(0.73, 2.14, edge ? beam : 0x364057);
      trim(2.14, 2.75, 0xffead9);
      trim(2.75, 3.36, beam);
      trim(3.36, 3.66, 0x282135);
      if (!edge) {
        q.add(
          near(a, 0.91, 0.04),
          near(b, 0.91, 0.04),
          near(b, 1.99, 0.04),
          near(a, 1.99, 0.04),
          i % 3 === 0 ? 0xffdc96 : 0x89b9dc,
          -1,
          0x23466b,
        );
        block.bar(near(a, 0.68, 0.05), near(a, 2.1, 0.05), 0.054, 0x302938);
      }
      if (i === 0 || i === n - 1) {
        const rail = mix(a, b, i === 0 ? 0.96 : 0.04);
        const pad = lift(rail, -3.58);
        const base = [pad[0], block.v.ground(pad[0], pad[2]) + 0.17, pad[2]];
        block.bar(pad, base, 0.36, 0x29364d);
      }
      if (i === 1 || i === n - 2) {
        const point = mix(a, b, 0.5);
        const lamp = near(point, 2.45, 0.075);
        block.billboard(lamp, 0.19, 0.15, -1, 0xfffecc);
        block.veil(lamp, 1.85, 1.31, 0xffb351);
      }
    } else {
      const shade = kind === 'ramp' ? 0xffb035 : glass ? 0xb3edff : 0xf9c76c;
      trim(0, 0.04, beam);
      trim(0.04, 0.17, shade);
      trim(0.17, 0.47, beam);
      trim(0.47, 0.58, shade);
      if (glass) {
        const base = p(w, s)[1] - 0.83;
        q.add(near(a, 0.58), near(b, 0.58), [b[0], base, b[2]], [a[0], base, a[2]], 0xb9eff8, -1, 0x3a6c8b);
        block.bar(near(a, 0.55), [a[0], base, a[2]], 0.083, 0x305479);
      }
    }
  }
}
export function deck(block, h) {
  const v = block.v,
    q = block.q;
  const p = (u, s) => {
    const x = v.deckX(h, s) + u;
    return [x, v.deckY(h, x, s), -s];
  };
  const kind = h.kind,
    house = kind === 'roof' || kind === 'terrace';
  const n = Math.ceil((h.b - h.a) / (house ? 3.42 : kind === 'train' ? 2.67 : 3.1));
  for (let k = 0; k < n; k++) {
    const a = lerp(h.a, h.b, k / n),
      b = lerp(h.a, h.b, (k + 1) / n);
    top(block, h, p, a, b);
    for (const sign of [-1, 1]) {
      if (house) {
        const w = (sign * h.w) / 2,
          edge = p(w, a),
          end = p(w, b),
          x = lift(edge, -0.49),
          y = lift(end, -0.49);
        q.add(edge, end, y, x, 0xeae4ed, 25);
        shop(block, h, x, y, v.ground(x[0], x[2]), v.ground(y[0], y[2]), k, k % 7 === 2, false);
        if (!block.lean && k % 3 === 0) {
          const a = [edge[0] + sign * 0.023, edge[1] - 0.28, edge[2]],
            b = [end[0] + sign * 0.023, end[1] - 0.28, end[2]];
          q.add(a, b, lift(b, -0.45), lift(a, -0.45), 0xbed9fc, 30);
        }
      } else if (kind === 'awning' || kind === 'sail') {
        drape(block, h, p, a, b, sign);
      } else if (kind === 'train') {
        coach(block, h, p, a, b, sign, k);
      } else {
        vault(block, h, p, a, b, sign, k);
      }
    }
  }
  front(block, h, p, h.a, 1);
  front(block, h, p, h.b, -1);
  if (kind === 'awning' || kind === 'sail') {
    // Stalls, canopied platforms and supports are entirely within the
    // footprint. The hem is the outermost part of a surface.
    for (const u of [-0.44, 0.44]) {
      for (const f of [0.06, 0.49, 0.94]) {
        const anchor = p(h.w * u, lerp(h.a, h.b, f));
        const bottom = [anchor[0], v.ground(anchor[0], anchor[2]) - 0.1, anchor[2]];
        block.bar(bottom, lift(anchor, -0.09), 0.098, 0xa73529);
      }
    }
    if (kind === 'awning') {
      const left = p(-0.39 * h.w, h.a + 0.7),
        right = p(0.39 * h.w, h.a + 0.7);
      const y = v.ground(left[0], left[2]);
      if (left[1] > y + 1.7) {
        const top = [left[0], y + 1, left[2]],
          end = [right[0], y + 1, right[2]];
        q.add(top, end, lift(end, -1.17), lift(top, -1.17), 0x955644, -1, 0x342b43);
        const random = rng(h.id + 7);
        for (let i = 0; i < 5; i++) {
          const fruit = mix(top, end, 0.1 + i * 0.19);
          block.ring(
            fruit[0],
            fruit[1],
            fruit[2],
            0.46,
            0.23,
            0.42 + random() * 0.17,
            [0xde6148, 0xf6ab31, 0x87b653][i % 3],
            5,
          );
        }
      }
    }
  }
}
