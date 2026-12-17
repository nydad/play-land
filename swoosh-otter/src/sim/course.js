// 코스(2판): 가운데 선(1미터마다 한 점)과 그 둘레의 땅. 위치는 (s, u)로 말한다.
//   s: 출발점부터 길을 따라 잰 거리, u: 가운데 선에서 오른쪽(+)·왼쪽(-)으로 떨어진 거리.
// 땅 높이 = 기본 내리막 e(s) + 옆 둔덕(골짜기) + 잔물결 + 혹(점프 언덕) - 물·골목(void)
// 그 위에 블록(얼음판, 유빙, 다리, 지붕, 나무 점프대)이 얹힌다. 블록이 땅보다 높으면 블록 위를 탄다.
import { BUCKET, SURF, ZONE } from './constants.js';
import { lerp, smooth } from './rng.js';

// ── 값 잡음(씨앗이 같으면 같다). -1~1
function hash2(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h & 0xffff) / 0xffff;
}
export function vnoise(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
  return (a + (b - a) * sx + (c - a + (a - b + d - c) * sx) * sy) * 2 - 1;
}

export const HILL_U = 150; // 그리는 땅의 옆 끝

export class Course {
  constructor(length, seed = 1) {
    const n = length + 2;
    this.length = length;
    this.n = n;
    this.seed = seed;
    this.x = new Float32Array(n);
    this.z = new Float32Array(n);
    this.h = new Float32Array(n); // 방향(라디안). 0이면 -z쪽
    this.k = new Float32Array(n); // 굽은 정도(라디안/미터)
    this.e = new Float32Array(n); // 가운데 땅 높이
    this.w = new Float32Array(n); // 탈 수 있는 반폭
    this.bank = new Float32Array(n); // 가장자리가 솟은 높이(반파이프)
    this.hill = new Float32Array(n); // 길 바깥 언덕이 솟는 정도
    this.surf = new Uint8Array(n);
    this.theme = new Uint8Array(n);
    this.zone = new Uint8Array(n);
    this.cliff = new Uint8Array(n); // i와 i+1 사이에서 땅이 뚝 떨어진다
    this.bumps = [];
    this.voids = [];
    this.holes = [];
    this.blocks = [];
    this.obstacles = [];
    this.pads = [];
    this.shells = [];
    this.props = [];
    this.signs = [];
    this.start = null;
    this.finish = null;
    this.base = 18;
    this.buckets = { bumps: [], voids: [], holes: [], blocks: [], obstacles: [], pads: [], pickups: [] };
    this.hitBlock = null; // groundAt이 마지막으로 밟은 블록
  }

  idx(s) {
    if (!(s > 0)) return [0, 0];
    const i = Math.min(this.n - 2, Math.floor(s));
    return [i, Math.min(1, s - i)];
  }
  at(arr, s) {
    if (!(s > 0)) return arr[0];
    const i = Math.min(this.n - 2, Math.floor(s));
    const t = Math.min(1, s - i);
    return arr[i] + (arr[i + 1] - arr[i]) * t;
  }
  elevAt(s) { return this.at(this.e, s); }
  halfWidth(s) { return this.at(this.w, s); }
  headingAt(s) { return this.at(this.h, s); }
  // (s, u, 높이) → 세계 좌표 [x, y, z]
  toWorld(s, u, y, out = [0, 0, 0]) {
    const [i, t] = this.idx(s);
    const h = this.h[i] + (this.h[i + 1] - this.h[i]) * t;
    const cx = this.x[i] + (this.x[i + 1] - this.x[i]) * t;
    const cz = this.z[i] + (this.z[i + 1] - this.z[i]) * t;
    out[0] = cx + u * Math.cos(h);
    out[1] = y;
    out[2] = cz + u * Math.sin(h);
    return out;
  }

  // ── 땅(블록 빼고). 그리는 쪽도 이 값으로 땅을 만든다
  terrain(s, u) {
    const [i, t] = this.idx(s);
    const e = this.e[i] + (this.e[i + 1] - this.e[i]) * t;
    const W = this.w[i] + (this.w[i + 1] - this.w[i]) * t;
    const b = this.bank[i] + (this.bank[i + 1] - this.bank[i]) * t;
    const au = u < 0 ? -u : u;
    let y = e;
    const seed = this.seed;
    if (au <= W) {
      const q = au / W;
      y += b * q * q;
    } else {
      const d = au - W;
      const hill = this.hill[i] + (this.hill[i + 1] - this.hill[i]) * t;
      // 가장자리는 둔덕처럼 둥글게 솟고, 멀리는 언덕
      const far = smooth(Math.min(1, d / 70));
      y += b + (2 * b) / W * Math.min(d, 4) + hill * (0.45 * Math.min(d, 6) + 34 * far * (0.75 + 0.45 * vnoise(s * 0.018, u * 0.02, seed + 7)) + 5 * smooth(Math.min(1, d / 25)) * vnoise(s * 0.05, u * 0.05, seed + 11));
    }
    // 잔물결: 길 안은 아주 살짝(타면 느껴질 만큼), 바깥은 크게
    y += 0.09 * vnoise(s * 0.075, u * 0.09, seed) + (au > W ? 0.9 * vnoise(s * 0.13, u * 0.13, seed + 3) * Math.min(1, (au - W) / 8) : 0);
    // 혹(점프 언덕)
    const bk = Math.floor(s / BUCKET);
    const bumps = this.buckets.bumps[bk];
    if (bumps) for (let k = 0; k < bumps.length; k++) y += bumpY(bumps[k], s, u);
    // 물·골목(골목 바닥은 내리막을 따라 내려간다: rel)
    const voids = this.buckets.voids[bk];
    if (voids) for (let k = 0; k < voids.length; k++) {
      const v = voids[k];
      const q = voidK(v, s, u);
      if (q > 0) {
        const f = v.rel ? e + v.floor : v.floor;
        y = lerp(y, Math.min(y, f), q);
      }
    }
    const holes = this.buckets.holes[bk];
    if (holes) for (let k = 0; k < holes.length; k++) {
      const h = holes[k];
      const q = holeK(h, s, u);
      if (q > 0) y = lerp(y, Math.min(y, h.floor), q);
    }
    return y;
  }
  // 탈 수 있는 바닥 높이(땅 또는 블록). 밟은 블록은 this.hitBlock
  groundAt(s, u) {
    let y = this.terrain(s, u);
    this.hitBlock = null;
    const list = this.buckets.blocks[Math.floor(s / BUCKET)];
    if (list) for (let k = 0; k < list.length; k++) {
      const b = list[k];
      const top = blockTop(b, s, u);
      if (top !== null && top >= y - 0.001) { y = top; this.hitBlock = b; }
    }
    return y;
  }
  // 그 자리의 물(또는 골목) 높이. 그보다 낮아지면 빠진 것. 없으면 -Infinity
  hazardLevel(s, u) {
    const bk = Math.floor(s / BUCKET);
    let lv = -Infinity;
    const voids = this.buckets.voids[bk];
    if (voids) for (const v of voids) {
      if (voidK(v, s, u) <= 0.05) continue;
      const l = v.rel ? this.elevAt(s) + v.level : v.level;
      if (l > lv) lv = l;
    }
    const holes = this.buckets.holes[bk];
    if (holes) for (const h of holes) if (holeK(h, s, u) > 0.05 && h.level > lv) lv = h.level;
    return lv;
  }
  hazardKind(s, u) {
    const bk = Math.floor(s / BUCKET);
    for (const v of this.buckets.voids[bk] || []) if (voidK(v, s, u) > 0.05) return v.kind;
    return 'water';
  }
  surfAt(s, u) {
    this.groundAt(s, u);
    if (this.hitBlock) return this.hitBlock.surf;
    return this.surf[Math.min(this.n - 1, Math.max(0, Math.floor(s)))];
  }
  // 옆 기울기(땅만): 반파이프·둔덕이 가운데로 미는 힘에 쓴다
  sideSlope(s, u) {
    return (this.terrain(s, u + 0.25) - this.terrain(s, u - 0.25)) * 2;
  }
  near(kind, s0, s1, out = []) {
    out.length = 0;
    const b = this.buckets[kind];
    const a = Math.max(0, Math.floor(s0 / BUCKET)), z = Math.floor(s1 / BUCKET);
    for (let k = a; k <= z; k++) {
      const list = b[k];
      if (!list) continue;
      for (const o of list) if (!out.includes(o)) out.push(o);
    }
    return out;
  }

  // 물체를 칸에 넣는다. 땅 모양(혹·물·블록)을 먼저, 그다음 물체
  indexShape() {
    for (const k of ['bumps', 'voids', 'holes', 'blocks']) this.buckets[k] = [];
    const put = (kind, o, s0, s1) => {
      const b = this.buckets[kind];
      for (let k = Math.max(0, Math.floor(s0 / BUCKET)); k <= Math.floor(s1 / BUCKET); k++) (b[k] ||= []).push(o);
    };
    for (const b of this.bumps) put('bumps', b, b.s0, b.s0 + b.len + b.fall);
    for (const v of this.voids) put('voids', v, v.s0 - v.wob - 1, v.s1 + v.wob + 1);
    for (const h of this.holes) put('holes', h, h.s - h.r - 1, h.s + h.r + 1);
    for (const b of this.blocks) put('blocks', b, b.s0, b.s1);
    return this;
  }
  indexThings() {
    for (const k of ['obstacles', 'pads', 'pickups']) this.buckets[k] = [];
    const put = (kind, o, s0, s1) => {
      const b = this.buckets[kind];
      for (let k = Math.max(0, Math.floor(s0 / BUCKET)); k <= Math.floor(s1 / BUCKET); k++) (b[k] ||= []).push(o);
    };
    this.obstacles.forEach((o, id) => {
      o.id = id;
      if (o.y === undefined) o.y = this.groundAt(o.s, o.u);
      put('obstacles', o, o.s - o.l - 1, o.s + o.l + 1);
    });
    for (const p of this.pads) {
      if (p.y === undefined) p.y = this.groundAt(p.s, p.u);
      put('pads', p, p.s - p.len, p.s + p.len);
    }
    this.shells.forEach((p, id) => {
      p.id = id;
      if (p.y === undefined) p.y = this.groundAt(p.s, p.u) + 0.8;
      put('pickups', p, p.s - 1, p.s + 1);
    });
    for (const p of this.props) if (p.y === undefined) p.y = this.groundAt(p.s, p.u);
    return this;
  }
}

// ── 혹: kick(끝이 가파른 점프 언덕), roll(둥근 혹)
export function bumpY(b, s, u) {
  const x = s - b.s0;
  if (x <= 0 || x >= b.len + b.fall) return 0;
  let wgt = 1;
  if (u < b.u0) wgt = b.u0 - u >= b.edge ? 0 : smooth(1 - (b.u0 - u) / b.edge);
  else if (u > b.u1) wgt = u - b.u1 >= b.edge ? 0 : smooth(1 - (u - b.u1) / b.edge);
  if (!wgt) return 0;
  let y;
  if (b.shape === 'kick') {
    if (x <= b.len) {
      const t = x / b.len;
      y = b.h * t * t;
    } else y = b.h * (1 - smooth((x - b.len) / b.fall));
  } else {
    const t = x / (b.len + b.fall);
    y = b.h * 0.5 * (1 - Math.cos(2 * Math.PI * t));
  }
  return y * wgt;
}
// 킥 혹 끝의 기울기
export const kickLipSlope = (b) => (2 * b.h) / b.len;

// ── 물·골목: 가장자리가 구불구불한 네모. 0(밖)~1(깊은 안)
export function voidK(v, s, u) {
  const sw = v.uwob ? v.uwob * Math.sin(s * 0.11 + v.ph) : 0;
  const u0 = v.u0 + sw, u1 = v.u1 - sw;
  if (u < u0 || u > u1) return 0;
  const a = v.s0 + v.wob * Math.sin(u * 0.31 + v.ph);
  const b = v.s1 + v.wob * Math.sin(u * 0.27 + v.ph * 1.7);
  const d = Math.min(s - a, b - s, u - u0, u1 - u);
  if (d <= 0) return 0;
  return d >= v.edge ? 1 : smooth(d / v.edge);
}
// 둥근 구멍(얼음 낚시 구멍, 작은 못)
export function holeK(h, s, u) {
  const ds = (s - h.s) / (h.rs || h.r), du = (u - h.u) / h.r;
  const d = Math.sqrt(ds * ds + du * du);
  const edge = h.edge / h.r;
  if (d >= 1) return 0;
  return d <= 1 - edge ? 1 : smooth((1 - d) / edge);
}

// ── 블록 위 높이(블록 밖이면 null)
//   rect: 네모(앞뒤로 기울 수 있다), disc: 타원(유빙), kick: 나무 점프대(끝이 가파르다)
export function blockTop(b, s, u) {
  if (s < b.s0 || s > b.s1 || u < b.u0 || u > b.u1) return null;
  if (b.cuts) {
    for (let k = 0; k < b.cuts.length; k++) {
      const h = b.cuts[k];
      const ds = (s - h.s) / h.rs, du = (u - h.u) / h.r;
      if (ds * ds + du * du < 1) return null;
    }
  }
  if (b.shape === 'disc') {
    const ds = (s - (b.s0 + b.s1) / 2) / ((b.s1 - b.s0) / 2);
    const du = (u - (b.u0 + b.u1) / 2) / ((b.u1 - b.u0) / 2);
    if (ds * ds + du * du > 1) return null;
    return b.y0;
  }
  const t = (s - b.s0) / (b.s1 - b.s0);
  if (b.shape === 'kick') return b.y0 + (b.y1 - b.y0) * (0.35 * t + 0.65 * t * t);
  return b.y0 + (b.y1 - b.y0) * t;
}
export const kickBlockLip = (b) => ((b.y1 - b.y0) * 1.65) / (b.s1 - b.s0);

// ── 길 조각 → 표. seg: { len, curve(전체 회전), w0, w1, grade(미터당 내려가는 높이, 양수=내리막), bank, hill, surf, theme, zone, drop }
export function sampleCourse(segs, seed) {
  const length = segs.reduce((sum, sg) => sum + sg.len, 0);
  const c = new Course(length, seed);
  let i = 0, x = 0, z = 0, h = 0, e = 0;
  const grade = new Float32Array(c.n);
  for (const sg of segs) {
    for (let k = 0; k < sg.len; k++, i++) {
      const t = (k + 0.5) / sg.len;
      const kappa = sg.curve ? (sg.curve / sg.len) * (1 - Math.cos(2 * Math.PI * t)) : 0;
      c.x[i] = x;
      c.z[i] = z;
      c.h[i] = h;
      c.k[i] = kappa;
      c.w[i] = lerp(sg.w0, sg.w1 ?? sg.w0, smooth(k / sg.len));
      c.bank[i] = sg.bank ?? 1.2;
      c.hill[i] = sg.hill ?? 1;
      c.surf[i] = sg.surf ?? SURF.SNOW;
      c.theme[i] = sg.theme;
      c.zone[i] = sg.zone ?? ZONE.OPEN;
      grade[i] = sg.grade ?? 0.12;
      if (k === 0 && sg.drop) c.cliff[Math.max(0, i - 1)] = sg.drop;
      const hm = h + kappa / 2;
      x += Math.sin(hm);
      z -= Math.cos(hm);
      h += kappa;
    }
  }
  for (; i < c.n; i++) {
    const p = i - 1;
    c.x[i] = c.x[p] + Math.sin(c.h[p]);
    c.z[i] = c.z[p] - Math.cos(c.h[p]);
    c.h[i] = c.h[p];
    c.w[i] = c.w[p];
    c.bank[i] = c.bank[p];
    c.hill[i] = c.hill[p];
    c.surf[i] = c.surf[p];
    c.theme[i] = c.theme[p];
    c.zone[i] = c.zone[p];
    grade[i] = grade[p];
  }
  // 기울기·폭·둔덕을 부드럽게(바뀌는 곳에서 저절로 뜨거나 옆으로 튀지 않게), 뚝 떨어지는 곳은 그대로
  const blur = (arr, R) => {
    const out = new Float32Array(c.n);
    for (let j = 0; j < c.n; j++) {
      let sum = 0, cnt = 0;
      for (let q = Math.max(0, j - R); q <= Math.min(c.n - 1, j + R); q++) { sum += arr[q]; cnt++; }
      out[j] = sum / cnt;
    }
    return out;
  };
  const g2 = blur(grade, 9);
  c.w.set(blur(c.w, 6));
  c.bank.set(blur(c.bank, 8));
  c.hill.set(blur(c.hill, 10));
  e = 0;
  for (let j = 0; j < c.n; j++) {
    c.e[j] = e;
    e -= g2[j];
    if (c.cliff[j]) e -= c.cliff[j];
  }
  return c;
}

