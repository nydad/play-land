import { lerp, rng, TAU } from './course.js';
import { lift, mix, tint } from './descent-gl-mesh.js';
import { crown, stall } from './descent-gl-district.js';
import { tiles } from './descent-gl-decks.js';
import { waterTank } from './village-architecture-landmarks.js';

const styles = [
  [0x7d3b2b, 0x662f33, 0x67342e],
  [0x17536d, 0x743e5a, 0x476672],
  [0x217f87, 0xc5623d, 0x2b5378],
  [0x368669, 0xb84939, 0x286a98],
  [0x812b22, 0x512a37, 0x443338],
  [0x384078, 0x323d61, 0x3e3e58],
  [0x08747c, 0xbc5645, 0x327f9b],
  [0x8c4135, 0xa03825, 0x793d25],
];
const lit = [0.76, 0.69, 0.33, 0.82, 0.53, 0.72, 0.29, 0.53];
const white = 0xfffded,
  blue = 0xbacfff,
  ink = 0x332c43;
const east = (t) => t === 0 || t === 7;

// Off-course city blocks use the same shutters, slate and lights as the
// playable houses. Only the fronts and inward-facing returns are detailed.
export function building(block, h) {
  const { q, theme: t, lean } = block;
  const { x, z, w, d, eave, h: height, base: floor, style, side } = h;
  const empty = h.row !== 0,
    simple = h.row === 2 || (lean && empty);
  const u = w / 2,
    m = d / 2;
  const r = rng(style * 37 + 581);
  const wood = styles[t][style % 3],
    tone = side === 1 ? 0xfbe7eb : 0xc2c3e8;
  const cast = [0xfde5d8, 0xb9deff, 0xfda99e, 0xe2e5eb, 0xffc689][style % 5];
  const wall = tint(side === 1 ? cast : tone, empty ? 0.82 : 0.97);
  const plain = style % 3 === 0;
  const isX = h.axis === 'x';
  const y = (x, z) => eave + height * (1 - Math.abs(isX ? z / m : x / u));
  if (!empty) {
    const params = { a: -m, b: m, rise: height, w: isX ? d : w, style };
    const at = (offset, s) => (isX ? [x + s, y(s, offset), z + offset] : [x + offset, y(offset, s), z + s]);
    const span = isX ? u : m,
      rad = isX ? m : u;
    for (const e of [-rad, 0]) tiles(block.roof, params, -span, span, e, e + rad, at, t, span);
  } else {
    const roofA = [x - u, eave, z + m],
      roofB = [x + u, eave, z + m],
      roofC = [x + u, eave, z - m],
      roofD = [x - u, eave, z - m];
    const peakA = isX ? [x - u, eave + height, z] : [x, eave + height, z + m];
    const peakB = isX ? [x + u, eave + height, z] : [x, eave + height, z - m];
    if (isX) {
      q.add(roofA, roofB, peakB, peakA, 0xe3e2fa);
      q.add(peakA, peakB, roofC, roofD, 0x9daacd);
    } else {
      q.add(roofA, peakA, peakB, roofD, 0xf4e8e3);
      q.add(peakA, roofB, roofC, peakB, 0x9aa7ca);
    }
  }
  for (const front of [true, false]) {
    const L = front ? u : m;
    const at = (a, dy, ahead = 0) =>
      front ? [x + a, eave + dy, z + m + ahead] : [x - (u + ahead) * side, eave + dy, z + a];
    const sheet = (j, k, hi, lo, off, color, tile = -1, bottom = color) =>
      q.add(at(j, hi, off), at(k, hi, off), at(k, lo, off), at(j, lo, off), color, tile, bottom);
    const col = front ? cast : wall;
    if (height && (front ? !isX : isX)) {
      const point = at(0, height);
      q.add(at(-L, 0), point, point, at(L, 0), tint(wood, 0.89));
      const delta = 0.096;
      for (const sign of [-1, 1]) {
        const a = at(sign * L, -0.15, delta),
          b = at(0, height - 0.13, delta);
        q.add(lift(a, 0.16), lift(b, 0.13), b, a, white);
      }
      if (!empty && height > 1.3) sheet(-0.53, 0.53, 0.98, 0.095, 0.084, white, 26);
    }
    const n = Math.round((L * 2) / (simple ? 5.5 : 3.18));
    const levels = Math.max(1, Math.round((eave - floor - 0.41) / (simple ? 5.89 : 3.2)));
    const rise = (eave - floor - 0.41) / levels;
    for (let i = 0; i < n; i++) {
      const a = ((i * 2) / n - 1) * L,
        b = (((i + 1) * 2) / n - 1) * L;
      if (!empty) {
        sheet(a, b, 0.0, -0.46, 0.034, white, 25);
        if (!lean && i % 3 === 1) sheet(a, b, -0.28, -1.05, 0.085, blue, 30);
      }
      for (let j = 0; j < levels; j++) {
        const top = -0.416 - rise * j;
        const door = i === n >> 1 && j + 1 === levels;
        const wide = plain && i % 3 === 0;
        const tile = (style % 6) + (door ? 12 : wide ? 18 : r() < lit[t] ? 0 : 6);
        const c = tint(col, 1 - j * 0.038);
        sheet(a, b, top + 0.007, top - rise, 0, c, tile, tint(c, 0.84));
        if (empty) continue;
        if (tile < 6 && j < 2 && i % 2 === 0) {
          const m = at((a + b) * 0.5, top - rise * 0.46, 0.36);
          block.veil(m, 2.29, 1.98, lit[t] > 0.5 ? 0x905029 : 0x4a1c0e);
        }
        if (!simple && j !== levels - 1 && !lean && ((style + j) % 3 === 1 || t === 1 || t === 4)) {
          sheet(a, b, top - 1.73, top - 2.59, 0.27, white, 24);
          sheet(a, b, top - 2.58, top - 2.76, 0.27, wood);
        }
      }
      if (!empty && east(t) && !lean) sheet(a, a + 0.14, -0.43, -0.43 - levels * rise, 0.047, wood);
    }
    if (empty) sheet(-L, L, 0, -0.43, 0.05, wood);
    if (!empty && !front) {
      const band = -1.68 - (style % Math.max(1, levels - 1)) * rise;
      if (style % 4 !== 2) {
        sheet(-L, L, band - 0.83, band - 1.55, 0.56, white, style % 2 ? 29 : 28);
        sheet(-L, L, band - 1.55, band - 1.64, 0.56, wood);
      }
      if (style % 2 && levels >= 2) {
        const sh = r() > 0.5 ? 33 : 34;
        const h = band - 0.65;
        const p = at(m * 0.58, h, 0.03),
          end = at(m * 0.58, h, 1.72);
        block.bar(p, end, 0.088, ink);
        block.billboard(lift(end, -1.04), 0.7, 1.04, sh, sh === 33 ? 0x86c4c8 : white);
      }
    }
  }
  if ((!empty || (!lean && h.row === 1 && style % 3 === 0)) && crown(block, h)) return;
  if (!empty && t === 5 && !height && style % 4 === 1) waterTank(block, x, eave, z);
  else if (!empty && (style % 3 === 0 || t === 4)) {
    const a = x + u * 0.43,
      b = z + m * 0.32,
      c = y(u * 0.43, m * 0.32);
    const span = t === 4 ? 0.47 : 0.305,
      top = c + (t === 4 ? 1.85 : 1.29);
    const face = [a - span, top, b + span],
      other = [a + span, top, b + span];
    q.add(face, other, lift(other, -2.3), lift(face, -2.3), 0xfffbe6, 32);
    const rear = lift(other, 0);
    rear[2] -= 2 * span;
    q.add(other, rear, lift(rear, -2.3), lift(other, -2.3), blue, 32);
    const p = [a - span, top, b - span];
    q.add(face, other, rear, p, white);
    if (!lean)
      for (let i = 0; i < 5; i++) {
        const at = [a, top, b];
        const k = 2 * (5 + i + h.id);
        block.halo.vertex(at, 0xe7f4ff, k, 0);
        block.halo.vertex(at, 0xe7f4ff, k + 1, 0);
        block.halo.vertex(at, 0xe7f4ff, k + 1, 1);
        block.halo.vertex(at, 0xe7f4ff, k, 1);
      }
  }
}

function rope(block, p0, p1, n, drop, kind) {
  const { q } = block;
  const colors = [0xd44332, 0xf9d34a, 0x19ad9c, 0xf9f7e8, 0x3f8eda];
  let prev = p0;
  for (let i = 1; i <= n; i++) {
    const p = lift(mix(p0, p1, i / n), -Math.sin((Math.PI * i) / n) * drop);
    q.add(prev, p, lift(p, -0.072), lift(prev, -0.072), ink);
    if (i < n) {
      const a = mix(prev, p, 0.23),
        b = mix(prev, p, 0.84);
      if (kind === 'lantern') {
        const point = lift(p, -0.54);
        block.billboard(point, 0.386, 0.68, 27);
        block.veil(point, 1.83, 1.86, 0xff9740);
      } else {
        const len = kind === 'cloth' ? 0.66 + (i % 3) * 0.285 : 0.92;
        const end = lift(mix(a, b, 0.5), -len);
        const color = colors[(i + 3 * block.theme) % colors.length];
        q.add(
          a,
          b,
          kind === 'flag' ? end : lift(b, -len),
          kind === 'flag' ? end : lift(a, -len),
          color,
          -1,
          tint(color, 0.87),
        );
        if (kind === 'cloth') {
          const l = lift(a, -0.18),
            r = lift(b, -0.18);
          l[0] -= Math.sign(l[0] - block.v.center(-l[2])) * 0.026;
          r[0] -= Math.sign(r[0] - block.v.center(-r[2])) * 0.026;
          q.add(l, r, lift(r, -0.05), lift(l, -0.05), white);
        }
      }
    }
    prev = p;
  }
}

// The suspension points stand entirely beyond the playable width. The
// festive bunting and lights run along the street, never across a jump.
export function streetProps(block, a, b) {
  const { v, theme: t, lean } = block,
    night = lit[t] > 0.54;
  const r = rng(5173 + Math.floor(a * 27) + t);
  const coastal = t === 2 || t === 6;
  for (const side of [-1, 1]) {
    const on = (s, offset = 0) => {
      const x = v.center(s) + (v.width(s) + 0.91 + offset) * side;
      return [x, v.ground(x, -s), -s];
    };
    const pole = (s, h, n) => {
      const p = on(s),
        top = lift(p, h);
      block.ring(...p, 0.168, 0.086, h + 0.21, 0x4e3646, 6);
      if (n || night) {
        const tip = lift(top, -0.4);
        const lamp = [tip[0] - 0.56 * side, tip[1], tip[2]];
        block.bar(tip, lamp, 0.056, ink);
        block.billboard(lamp, 0.31, 0.55, 27);
        block.veil(lamp, 2.06, 1.98, 0xff9341);
      }
      return top;
    };
    const h = night ? 5.83 : 5.14;
    let p = a === 0 ? pole(a, h, true) : lift(on(a), h);
    for (let j = 1; j <= 5; j++) {
      const s = lerp(a, b, j / 5);
      const next = pole(s, h + (j % 2 && j < 5 ? 0.57 : 0), j % 2);
      const mode =
        t === 7 ? 'cloth' : t === 0 && (j % 3 || (a === 0 && side === 1)) ? 'lantern' : r() < 0.57 ? 'flag' : 'cloth';
      if (j % 2 || night || t === 7) rope(block, p, next, lean ? 6 : 9, 0.95, mode);
      else block.q.add(p, next, lift(next, -0.06), lift(p, -0.06), ink);
      p = next;
      if (j % 2 === 1 && t !== 7 && s < v.length - 3) {
        const dye = (j + (side > 0 ? 1 : 0) + t + Math.floor(a / 84)) % 5;
        if (dye !== 3) stall(block, s - 9.3, side, dye);
      }
      if (t !== 5 && (t === 7 || r() < 0.69)) {
        const height = 3.18 + r() * (t === 7 ? 6.74 : 3.64);
        const [x, y, z] = on(s - 4.5, height * 0.36);
        block.ring(x, y - 0.4, z, 0.155, 0.14, height * 0.35, 0x58393d, 5);
        const levels = lean ? 3 : 4;
        for (let layer = 0; layer < levels; layer++) {
          const radius = height * (0.271 - (layer / levels) * 0.21);
          const at = y + height * (0.14 + (0.63 * layer) / levels);
          const wide = height * (0.49 - (0.22 * layer) / levels);
          block.ring(x, at, z, radius, 0.01, wide, 0x185765, lean ? 6 : 8, 0.12, layer);
          block.ring(x, at + 0.082 * height, z, radius * 0.95, 0.01, wide, white, lean ? 6 : 8, 0.095, layer);
        }
      }
      if (!lean && coastal && side > 0 && j === 2) {
        const [x, , z] = on(s, 36 + r() * 21);
        const y = on(s, 19.09)[1];
        const top = y + 6;
        block.ring(x, y - 4, z, 2.61, 2.16, 1.9, 0xba4b3a, 8);
        block.ring(x, y - 2.1, z, 2.38, 2.79, 0.55, white, 8);
        block.bar([x, y - 2, z], [x, top, z], 0.132, ink);
        qSail(block, x, y, z, top);
      }
    }
  }
}
function qSail(block, x, y, z, top) {
  const q = block.q;
  q.add([x, top, z], [x, y - 1, z], [x + 3.8, y - 1.4, z], [x + 2.41, y + 3.09, z], white, -1, 0xfc957c);
  q.add([x - 0.14, top - 1, z], [x - 3.5, y - 0.46, z], [x - 0.14, y - 0.76, z], [x - 0.14, y - 0.72, z], 0x72d9e2);
}

export function finishGate(block) {
  const { q, v } = block;
  const { x: center, y, z } = v.goal,
    span = v.width(v.length) + 1.56;
  const gold = 0xffbc26;
  const top = y + 19;
  const at = (d, h) => [center + d, top + h, z];
  for (const sign of [-1, 1]) {
    const x = center + span * sign;
    const ground = v.ground(x, z);
    const h = top - ground + 2;
    block.ring(x, ground, z, 0.59, 0.43, h, 0x173855, 8);
    for (let k = 0; k < 6; k++) block.ring(x, ground + 1.4 + k * 3.2, z, 0.69, 0.63, 0.48, gold, 8);
    block.ring(x, top + 1.94, z, 0.74, 0, 1.24, 0xeeeaff, 8);
    block.veil([x, top + 2.1, z], 3.7, 3.7, 0xffbe47);
    const flag = [x, top + 1.6, z];
    q.add(flag, [x + sign * 3, top + 1, z], [x + sign * 4.7, top - 0.64, z], lift(flag, -1.32), 0xea3f38, -1, 0xb71e4a);
  }
  const panel = (x0, x1, y0, y1, col) => q.add(at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), col);
  panel(-span, span, 0.26, 0.0, gold);
  panel(-span, span, -2.84, -3.12, gold);
  for (let k = 0; k < 48; k++) {
    const u = span * (k / 24 - 1),
      r = u + span / 24;
    for (let n = 0; n < 3; n++) panel(u, r, -n * 0.95, -(n + 1) * 0.95, (n + k) % 2 ? 0x173055 : 0xfffaf3);
  }
  const star = (i, r, d) => {
    const t = (i * TAU) / 10,
      a = i % 2 ? r * 0.52 : r;
    return [center + Math.sin(t) * a, top - 1.16 + Math.cos(t) * a, z + d];
  };
  for (let i = 0; i < 10; i++) {
    for (const [r, d, c] of [
      [4.18, 0.12, 0x713e29],
      [3.87, 0.18, gold],
    ]) {
      const hub = [center, top - 1.16, z + d];
      q.add(star(i, r, d), star(i + 1, r, d), hub, hub, i % 2 ? tint(c, 0.89) : c);
    }
  }
  block.veil([center, top - 0.15, z + 0.29], 8.5, 7.52, 0xffa434);
  // Lower checkers are draped over the bank so a shallow line also sees
  // the arrival when the overhead motif goes out of frame.
  const ground = (offset, s) => {
    const x = v.center(s) + offset;
    return [x, v.ground(x, -s) + 0.075, -s];
  };
  for (let k = -23; k < 23; k++)
    for (let i = -1; i <= 1; i++) {
      const s = v.length + i;
      q.add(ground(k, s), ground(k + 1, s), ground(k + 1, s + 1), ground(k, s + 1), (k + i) % 2 ? 0xfffaf3 : 0x1d3554);
    }
}
