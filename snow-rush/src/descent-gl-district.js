import { lift, mix, tint } from './descent-gl-mesh.js';
import { TAU } from './course.js';

const snow = 0xfff6f2;
const ink = 0x2b2841;
const gold = 0xffb744;
const signs = [0x19aaa5, 0xd03439, 0x355f96, 0xe48628, 0xea5853];

// A handful of distinct rooflines break up long residential streets.
// Work in the local coordinates of the existing house. The annexes
// never need a separate material or an extra draw call.
function pavilion(block, x, y, z, span, levels) {
  const { q } = block;
  const at = (i, r, h) => {
    const a = ((i + 0.5) * TAU) / 8;
    return [x + r * Math.sin(a), y + h, z + r * Math.cos(a)];
  };
  for (let l = 0; l < levels; l++) {
    const r = span * (1 - l * 0.163),
      h = l * 3.39;
    for (let i = 0; i < 8; i++) {
      const post = at(i, r * 0.59, h + 1.76),
        b = at(i + 1, r * 0.59, h + 1.76);
      q.add(post, b, lift(b, -2.37), lift(post, -2.37), 0xffcdc1, (i + l) % 3);
      if (!(i % 2)) {
        const lamp = at(i, r * 0.79, h + 1.62);
        block.billboard(lamp, 0.24, 0.48, 27);
        block.veil(lamp, 1.75, 1.51, 0xff9139);
      }
      // Raised corners, painted soffit and curved snow cap.
      const tip = (j, d) => at(j, r * (j % 2 ? 1 : 1.17), h + (j % 2 ? 2.17 : 2.56) + d);
      const a = tip(i, 0),
        c = tip(i + 1, 0);
      q.add(a, c, tip(i + 1, -0.46), tip(i, -0.46), 0x196869, 25);
      q.add(lift(a, 0.064), lift(c, 0.064), c, a, snow);
      const inner = (j) => at(j, r * 0.58, h + 2.71);
      q.add(lift(a, 0.065), lift(c, 0.065), inner(i + 1), inner(i), i % 2 ? 0xbbcde4 : 0xe7e3ee, -1, 0x455475);
      q.add(inner(i), inner(i + 1), at(i + 1, 0.04, h + 4.03), at(i, 0.04, h + 4.03), snow, -1, 0x9aa6c1);
    }
  }
  block.ring(x, y + levels * 3.39 + 0.53, z, 0.26, 0.02, 1.76, gold, 8);
}

function turret(block, x, y, z, r, t) {
  const cap = t === 3 ? 0xb63451 : t === 4 ? 0x324363 : t === 7 ? 0xf9e8e6 : 0x3f6387;
  const { q } = block;
  const turn = (h, base, top, rise, c) => block.ring(x, y + h, z, r * base, r * top, rise, c, 10);
  turn(-1.4, 0.67, 0.66, 4.07, t === 7 ? 0xdfbdaa : 0xa35448);
  const at = (a, h) => [x + Math.sin(a) * r * 0.675, y + h, z + Math.cos(a) * r * 0.675];
  for (let i = 0; i < 10; i++) {
    const a = (TAU * (i + 0.5)) / 10;
    q.add(at(a - 0.158, 2), at(a + 0.158, 2), at(a + 0.158, 0.63), at(a - 0.158, 0.63), 0xffe379, -1, 0xee8934);
    block.bar(at(a + 0.27, 2.4), at(a + 0.27, 0.39), 0.072, snow);
  }
  turn(2.35, 0.83, 0.78, 0.37, gold);
  turn(2.72, 0.81, 0.78, 0.21, snow);
  if (t === 3) {
    turn(2.93, 0.58, 0.88, 1.36, cap);
    turn(4.29, 0.88, 0.73, 1.24, 0xf18d2c);
    turn(5.53, 0.73, 0.32, 0.9, cap);
    turn(6.43, 0.32, 0.01, 1.28, gold);
  } else if (t === 7) {
    turn(2.93, 0.85, 0.56, 0.97, snow);
    turn(3.9, 0.56, 0.61, 0.7, 0xa84230);
    turn(4.6, 0.76, 0.19, 1.31, snow);
    turn(5.91, 0.24, 0.06, 1.77, gold);
  } else {
    turn(2.93, 0.96, 0.55, 1.02, cap);
    turn(3.95, 0.55, 0.21, 2.61, t === 1 ? 0x5b647b : 0x346078);
    turn(6.56, 0.21, 0, 0.77, snow);
  }
  turn(7.3, 0.046, 0.006, 1.67, gold);
}

function verandah(block, x, y, z, r, t) {
  const striped = [0x2fcbd3, 0xffefce, 0xec5e36];
  for (let i = -1; i <= 1; i += 2)
    for (let j = -1; j <= 1; j += 2) {
      const post = [x + i * r, y - 1, z + j * r];
      block.bar(post, lift(post, 3.04), 0.102, ink);
    }
  for (let i = 0; i < 9; i++) {
    const p = x + 2 * r * (i / 9 - 0.5),
      q = p + (2 * r) / 9;
    const dye = striped[i % 2 ? 1 : t === 2 ? 2 : 0];
    block.q.add(
      [p, y + 2.12, z - r - 0.24],
      [q, y + 2.12, z - r - 0.24],
      [q, y + 1.86, z + r + 0.24],
      [p, y + 1.86, z + r + 0.24],
      dye,
    );
    block.q.add(
      [p, y + 1.86, z + r + 0.24],
      [q, y + 1.86, z + r + 0.24],
      [q, y + 1.53, z + r + 0.24],
      [p, y + 1.53, z + r + 0.24],
      tint(dye, 0.78),
    );
  }
}
export function crown(block, h) {
  const { theme: t } = block;
  const { x, z, eave, h: height, w, d, style, row } = h;
  const y = eave + height - 0.21;
  const r = Math.min(3.7, w * 0.31, d * 0.34);
  if (t === 0 && style % 5 === 2 && (h.side === 1 || style % 3 !== 1)) {
    pavilion(block, x, y, z, r * 1.15, row ? 3 : 2);
    return true;
  }
  if ((t === 1 || t === 3 || t === 4 || t === 7) && style % 5 === 2) {
    turret(block, x, y, z, r * 0.81, t);
    return true;
  }
  if ((t === 2 || t === 6) && style % 3 === 1) {
    verandah(block, x, y, z, r, t);
    return true;
  }
  if (t === 5 && style % 4 === 2) {
    const roof = [x, eave + height, z],
      mast = lift(roof, 9.7);
    block.bar(roof, mast, 0.122, 0x242537);
    for (const sign of [-1, 1]) block.bar([x + r * sign, eave, z], lift(mast, -3.6), 0.088, ink);
    block.veil(mast, 1.75, 1.75, 0xff2245);
    block.billboard(mast, 0.165, 0.19, -1, 0xff4c37);
    return true;
  }
  return false;
}

// Kiosks face the road. Align every endpost to the same sloping curb
// used by the side decorations. Stalls live outside the playable width.
export function stall(block, s, side, hue) {
  const { v, q } = block;
  const at = (s, dx, y) => {
    const x = v.center(s) + side * (v.width(s) + dx);
    return [x, v.ground(x, -s) + y, -s];
  };
  const stripe = signs[hue % signs.length];
  const front = at(s - 2.69, 0.56, 2.68),
    back = at(s + 2.69, 0.56, 2.68);
  const rear = at(s - 2.69, 3.26, 2.84),
    end = at(s + 2.69, 3.26, 2.84);
  for (const p of [front, back, rear, end]) block.bar(p, lift(p, -3.14), 0.094, 0x71363a);
  const mid = mix(front, rear, 0.5),
    spine = [mid[0], front[1] + 0.69, mid[2]];
  q.add(front, spine, rear, rear, tint(stripe, 0.68));
  const far = mix(back, end, 0.5),
    last = [far[0], back[1] + 0.69, far[2]];
  q.add(rear, end, last, spine, stripe);
  const bars = 7;
  for (let i = 0; i < bars; i++) {
    const a = mix(front, back, i / bars),
      b = mix(front, back, (i + 1) / bars);
    const color = i % 2 ? 0xffebce : stripe;
    q.add(a, b, mix(spine, last, (i + 1) / bars), mix(spine, last, i / bars), color, -1, snow);
    q.add(a, b, lift(b, -0.43), lift(a, -0.43), color);
  }
  q.add(lift(front, -0.28), lift(rear, -0.2), lift(rear, -3.23), lift(front, -3.22), 0xf5c4bc, 0);
  q.add(lift(rear, -0.12), lift(end, -0.12), lift(end, -3.1), lift(rear, -3.1), 0xeab9b9, 1);
  q.add(lift(front, -1.66), lift(back, -1.66), lift(back, -3.18), lift(front, -3.18), stripe, -1, 0x4e3137);
  block.veil(lift(front, -1.26), 2.71, 2.61, 0xea8437);
  for (let i = 0; i < 5; i++) {
    const lamp = mix(front, back, (i + 0.5) / 5);
    block.billboard(lift(lamp, -0.62), 0.24, 0.36, 27);
    if (!block.lean) {
      const pos = lift(lamp, -1.64);
      block.ring(...pos, 0.36, 0.14, 0.46, [0xff6450, 0xffb825, 0x5ba540][i % 3], 6);
    }
  }
}
