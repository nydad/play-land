// 코스: 가운데 선(1미터마다 한 점)과 그 위의 물체들. 위치는 (s, u)로 말한다.
//   s: 출발점부터 길을 따라 잰 거리, u: 가운데 선에서 오른쪽(+)·왼쪽(-)으로 떨어진 거리.
// 길 조각(seg) 목록을 받아 1미터마다 위치·방향·높이·폭·바닥·가장자리를 표로 만든다.
import { BUCKET, EDGE, WALL_H } from './constants.js';
import { lerp, smooth } from './rng.js';

export class Course {
  constructor(length) {
    const n = length + 2;
    this.length = length;
    this.n = n;
    this.x = new Float32Array(n);
    this.z = new Float32Array(n);
    this.h = new Float32Array(n); // 방향(라디안). 0이면 -z쪽
    this.e = new Float32Array(n); // 바닥 높이
    this.w = new Float32Array(n); // 길 폭
    this.k = new Float32Array(n); // 굽은 정도(라디안/미터)
    this.bank = new Float32Array(n); // 가장자리가 솟은 높이(골짜기)
    this.below = new Float32Array(n); // 구멍 아래 바닥(물, 골목, 낭떠러지)
    this.surf = new Uint8Array(n);
    this.edgeL = new Uint8Array(n);
    this.edgeR = new Uint8Array(n);
    this.hole = new Uint8Array(n); // [i, i+1)에 바닥이 없다
    this.cliff = new Uint8Array(n); // i와 i+1 사이(i+0.5)에서 바닥이 뚝 떨어진다
    this.theme = new Uint8Array(n);
    this.zone = new Uint8Array(n);
    this.obstacles = [];
    this.ramps = [];
    this.pads = [];
    this.shells = [];
    this.fish = [];
    this.pearls = [];
    this.checkpoints = [];
    this.signs = [];
    this.finish = null;
    this.buckets = { obstacles: [], ramps: [], pads: [], pickups: [] };
  }

  // 가운데 선 위 한 점(보간)
  idx(s) {
    if (!(s > 0)) return [0, 0];
    const i = Math.min(this.n - 2, Math.floor(s));
    return [i, Math.min(1, s - i)];
  }
  elevAt(s) {
    const [i, t] = this.idx(s);
    if (this.cliff[i]) return t < 0.5 ? this.e[i] : this.e[i + 1];
    return this.e[i] + (this.e[i + 1] - this.e[i]) * t;
  }
  widthAt(s) {
    const [i, t] = this.idx(s);
    return this.w[i] + (this.w[i + 1] - this.w[i]) * t;
  }
  headingAt(s) {
    const [i, t] = this.idx(s);
    return this.h[i] + (this.h[i + 1] - this.h[i]) * t;
  }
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

  // 바닥 높이. 바닥이 없으면(구멍, 열린 가장자리 바깥) null
  groundAt(s, u, withRamps = true) {
    const [i, t] = this.idx(s);
    if (this.hole[i]) return null;
    const hw = (this.w[i] + (this.w[i + 1] - this.w[i]) * t) / 2;
    let g = this.cliff[i] ? (t < 0.5 ? this.e[i] : this.e[i + 1]) : this.e[i] + (this.e[i + 1] - this.e[i]) * t;
    const au = u < 0 ? -u : u;
    if (au > hw) {
      const edge = u < 0 ? this.edgeL[i] : this.edgeR[i];
      if (edge === EDGE.OPEN) return au > hw + 0.3 ? null : g;
      return g + WALL_H;
    }
    const b = this.bank[i];
    if (b > 0) {
      const q = au / hw;
      if (q > 0.42) {
        const k = (q - 0.42) / 0.58;
        g += b * k * k;
      }
    }
    if (withRamps) {
      const r = this.rampAt(s, u);
      if (r) g += rampHeight(r, s);
    }
    return g;
  }
  // 골짜기 벽의 옆 기울기(가운데로 미는 힘)
  bankSlope(s, u) {
    const [i, t] = this.idx(s);
    const b = this.bank[i];
    if (!(b > 0)) return 0;
    const hw = (this.w[i] + (this.w[i + 1] - this.w[i]) * t) / 2;
    const q = Math.abs(u) / hw;
    if (q <= 0.42) return 0;
    const k = (q - 0.42) / 0.58;
    return Math.sign(u) * (2 * b * k) / (0.58 * hw);
  }
  rampAt(s, u) {
    const list = this.buckets.ramps[Math.floor(s / BUCKET)];
    if (!list) return null;
    for (const r of list) {
      if (s >= r.s0 && s < r.s0 + r.len && Math.abs(u - r.u) <= r.hw) return r;
    }
    return null;
  }
  // [s0, s1] 근처의 물체들(칸 단위로 넉넉하게)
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

  // 물체 목록을 칸에 넣는다(생성이 끝난 뒤 한 번)
  index() {
    const put = (kind, o, s0, s1) => {
      const b = this.buckets[kind];
      for (let k = Math.max(0, Math.floor(s0 / BUCKET)); k <= Math.floor(s1 / BUCKET); k++) (b[k] ||= []).push(o);
    };
    this.obstacles.forEach((o, id) => {
      o.id = id;
      put('obstacles', o, o.s - o.l - 1, o.s + o.l + 1);
    });
    for (const r of this.ramps) put('ramps', r, r.s0, r.s0 + r.len);
    for (const p of this.pads) put('pads', p, p.s - p.len, p.s + p.len);
    let id = 0;
    for (const list of [this.shells, this.fish, this.pearls]) for (const p of list) {
      p.id = id++;
      put('pickups', p, p.s - 1, p.s + 1);
    }
    this.checkpoints.sort((a, b) => a.s - b.s);
    return this;
  }
}

// 점프대 높이: 끝으로 갈수록 가팔라지는 킥(끝 기울기 = 1.6·h/len)
export function rampHeight(r, s) {
  const t = (s - r.s0) / r.len;
  return r.h * (0.4 * t + 0.6 * t * t);
}
export const rampLipSlope = (r) => (1.6 * r.h) / r.len;

// 길 조각 → 표. seg: { len, curve(전체 회전, 라디안), w0, w1, surf, edgeL, edgeR, grade(미터당 높이), bank, hole, drop, below, theme, zone }
export function sampleCourse(segs) {
  const length = segs.reduce((sum, sg) => sum + sg.len, 0);
  const c = new Course(length);
  let i = 0, x = 0, z = 0, h = 0, e = 0;
  for (const sg of segs) {
    for (let k = 0; k < sg.len; k++, i++) {
      if (k === 0 && sg.drop) {
        e -= sg.drop;
        if (i > 0) c.cliff[i - 1] = 1;
      }
      const t = (k + 0.5) / sg.len;
      const kappa = sg.curve ? (sg.curve / sg.len) * (1 - Math.cos(2 * Math.PI * t)) : 0;
      c.x[i] = x;
      c.z[i] = z;
      c.h[i] = h;
      c.e[i] = e;
      c.k[i] = kappa;
      c.w[i] = lerp(sg.w0, sg.w1, smooth(k / sg.len));
      c.bank[i] = sg.bank || 0;
      c.surf[i] = sg.surf;
      c.edgeL[i] = sg.edgeL;
      c.edgeR[i] = sg.edgeR;
      c.hole[i] = sg.hole ? 1 : 0;
      c.theme[i] = sg.theme;
      c.zone[i] = sg.zone || 0;
      c.below[i] = e + (sg.below ?? -14);
      const hm = h + kappa / 2;
      x += Math.sin(hm);
      z -= Math.cos(hm);
      h += kappa;
      e += sg.grade || 0;
    }
  }
  // 마지막 두 점은 앞 점을 이어 붙인다
  for (; i < c.n; i++) {
    const p = i - 1;
    c.x[i] = c.x[p] + Math.sin(c.h[p]);
    c.z[i] = c.z[p] - Math.cos(c.h[p]);
    c.h[i] = c.h[p];
    c.e[i] = c.e[p];
    c.w[i] = c.w[p];
    c.bank[i] = c.bank[p];
    c.surf[i] = c.surf[p];
    c.edgeL[i] = c.edgeL[p];
    c.edgeR[i] = c.edgeR[p];
    c.theme[i] = c.theme[p];
    c.zone[i] = c.zone[p];
    c.below[i] = c.below[p];
  }
  return c;
}
