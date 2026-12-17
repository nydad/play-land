// 스테이지 만들기(2판). 스테이지는 조각(piece)을 이어 붙인다: 출발 → 조각들 → 결승 점프.
// 조각은 세 번 불린다: segs(땅의 길이·기울기·폭) → shape(혹·물·블록) → fill(장애물·패드·조개).
// 모든 장애물 줄에는 지나갈 틈이 있다(전역 '길잡이 선' lane(s) 둘레는 비워 둔다).
import { FINALE_STEPS, G_AIR, OBST, SURF, THEME, ZONE } from './constants.js';
import { blockTop, HILL_U, sampleCourse } from './course.js';
import { clamp, makeRng } from './rng.js';
import { targetSpeed } from './rider.js';

const T = THEME;
const WIDTH = { [T.FARM]: 15, [T.LAKE]: 14, [T.ROOF]: 11.5, [T.AURORA]: 13 };
const ROUND = new Set(['tree', 'pine', 'rock', 'boulder', 'snowman', 'pumpkin', 'crystal', 'snowball', 'igloo', 'lantern', 'chimney', 'scarecrow', 'sign', 'vent']);
const BIG = {
  [T.FARM]: ['tree', 'tree', 'pine', 'tree'],
  [T.LAKE]: ['pine', 'pine', 'tree', 'rock'],
  [T.ROOF]: ['tree', 'pine'],
  [T.AURORA]: ['pine', 'pine', 'crystal'],
};
const SMALL = {
  [T.FARM]: ['rock', 'hay', 'pumpkin', 'snowman', 'rock'],
  [T.LAKE]: ['rock', 'snowman', 'rock', 'boulder'],
  [T.ROOF]: ['snowman', 'rock'],
  [T.AURORA]: ['crystal', 'lantern', 'rock', 'snowman'],
};

class Gen {
  constructor(st) {
    this.st = st;
    this.rng = makeRng(st.seed);
    this.d = st.d;
    this.theme = st.theme;
    this.c = null;
    this.ph = [this.rng.range(0, 6.3), this.rng.range(0, 6.3)];
    this.curveSign = this.rng.sign();
    this.grid = new Map();
  }
  get r() { return this.rng; }
  W(s) { return this.c.halfWidth(s); }
  // 전역 길잡이 선: 장애물을 흩뿌릴 때 이 선 둘레는 비운다
  lane(s) {
    const W = this.W(s);
    const a = Math.sin(s / 24 + this.ph[0]) * 0.4 + Math.sin(s / 63 + this.ph[1]) * 0.3;
    return clamp(a * W, -W + 3.2, W - 3.2);
  }
  seg(o) {
    return { w0: WIDTH[this.theme], bank: 1.2, hill: 1, grade: 0.12, surf: SURF.SNOW, theme: this.theme, ...o };
  }
  curve(len, k = 1) {
    this.curveSign = -this.curveSign;
    return this.curveSign * this.rng.range(0.4, 1) * Math.min(0.0034 * len, 0.42) * k;
  }

  // ── 물체 놓기
  addGrid(o) {
    const a = Math.floor((o.s - o.l) / 4), b = Math.floor((o.s + o.l) / 4);
    for (let k = a; k <= b; k++) {
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(o);
    }
  }
  ob(kind, s, u, ex = {}) {
    const d = OBST[kind];
    const sc = ex.scale ?? 1;
    const o = { kind, s, u, rot: this.rng.range(0, Math.PI * 2), round: ROUND.has(kind), ...ex };
    o.scale = sc;
    o.r = (ex.r ?? d.r) * (ex.r ? 1 : sc);
    o.l = (ex.l ?? d.l) * (ex.l ? 1 : sc);
    o.h = (ex.h ?? d.h) * (ex.h ? 1 : sc);
    this.c.obstacles.push(o);
    this.addGrid(o);
    return o;
  }
  pad(s, u, ex = {}) {
    const p = { s, u, hw: 1.35, len: 2.8, ...ex };
    this.c.pads.push(p);
    this.addGrid({ s, u, r: p.hw, l: p.len / 2, pad: true });
    return p;
  }
  prop(kind, s, u, ex = {}) {
    const p = { kind, s, u, rot: this.rng.range(0, Math.PI * 2), scale: 1, ...ex };
    this.c.props.push(p);
    return p;
  }
  shell(s, u, y) { this.c.shells.push(y === undefined ? { s, u } : { s, u, y }); }
  bump(b) { this.c.bumps.push({ edge: 2, fall: 0, u0: -HILL_U, u1: HILL_U, shape: 'roll', ...b }); }
  block(b) { const o = { shape: 'rect', surf: SURF.WOOD, ...b }; this.c.blocks.push(o); return o; }

  // 비어 있나: 장애물·패드·물·블록·혹이 반경 안에 없나
  free(s, u, rad, { block = false, bump = false, edge = 0.6 } = {}) {
    const c = this.c;
    if (s < 4 || s > c.length - 4) return false;
    if (Math.abs(u) > this.W(s) - edge) return false;
    for (let k = Math.floor((s - rad - 3) / 4); k <= Math.floor((s + rad + 3) / 4); k++) {
      const list = this.grid.get(k);
      if (!list) continue;
      for (const o of list) if (Math.abs(o.s - s) < o.l + rad && Math.abs(o.u - u) < o.r + rad) return false;
    }
    for (const ds of [-rad, 0, rad]) {
      const g = c.groundAt(s + ds, u);
      if (c.hitBlock) {
        if (!block) return false;
      } else if (c.hazardLevel(s + ds, u) > g - 0.3) return false;
    }
    if (!bump) {
      for (const b of c.bumps) {
        if (s > b.s0 - rad - 2 && s < b.s0 + b.len + b.fall + rad && u > b.u0 - b.edge - rad && u < b.u1 + b.edge + rad && b.shape === 'kick') return false;
      }
    }
    if (c.finish && s > c.finish.runup - 10) return false;
    return true;
  }
  // 흩뿌리기: density는 제곱미터당 개수
  scatter(s0, s1, density, kinds, { laneGap = 2.8, rad = 1.2, edge = 0.8, scale = [0.85, 1.2], block = false } = {}) {
    const W = WIDTH[this.theme];
    const n = Math.round((s1 - s0) * W * 2 * density);
    let placed = 0;
    for (let k = 0; k < n * 6 && placed < n; k++) {
      const s = this.r.range(s0, s1);
      const u = this.r.range(-this.W(s) + edge, this.W(s) - edge);
      if (Math.abs(u - this.lane(s)) < laneGap + rad) continue;
      if (!this.free(s, u, rad + 0.8, { block })) continue;
      this.ob(this.r.pick(kinds), s, u, { scale: this.r.range(scale[0], scale[1]) });
      placed++;
    }
  }
  // 길잡이 선을 따라 조개 줄
  laneShells(s0, s1, groups, { off = 0, n = 8, gap = 2.6 } = {}) {
    for (let g = 0; g < groups; g++) {
      const a = s0 + ((s1 - s0 - n * gap) * (g + this.r.range(0.1, 0.9))) / groups;
      const o = off || this.r.range(-2.5, 2.5);
      for (let k = 0; k < n; k++) {
        const s = a + k * gap;
        const u = clamp(this.lane(s) + o, -this.W(s) + 1, this.W(s) - 1);
        if (this.free(s, u, 0.4, { block: true, bump: true })) this.shell(s, u);
      }
    }
  }
  // 점프 궤적을 따라 조개(공중)
  arcShells(s, u, v, vy, y, n = 7, every = 0.1) {
    const c = this.c;
    for (let k = 1, t = every; k <= n * 3 && n > 0; k++, t += every) {
      const ss = s + v * t, yy = y + vy * t - 0.5 * G_AIR * t * t;
      if (yy < c.groundAt(ss, u) + 0.9) break;
      this.shell(ss, u, yy + 0.4);
      n--;
    }
  }
  // 날아가 닿는 곳(s)
  flight(s, u, v, vy, y) {
    const c = this.c;
    for (let t = 0.02; t < 6; t += 0.02) {
      const ss = s + v * t, yy = y + vy * t - 0.5 * G_AIR * t * t;
      if (yy <= c.groundAt(ss, u)) return ss;
    }
    return s + v * 6;
  }
  speed() { return this.c.base + 2; }
  // 물 높이: 구간 양쪽 기슭보다 조금 아래
  waterLevel(s0, s1, drop = 0.7) {
    let m = Infinity;
    for (let s = s0 - 3; s <= s1 + 3; s++) m = Math.min(m, this.c.elevAt(s));
    return m - drop;
  }
}

// ── 조각들
const P = {};

// 출발: 평평한 출발선, 아치
P.start = (g) => ({
  len: 46,
  segs: [g.seg({ len: 46, grade: 0.07 })],
  fill(g, p) {
    g.prop('startGate', 20, 0, { rot: 0, w: g.W(20) });
    g.c.start = { s: 6, u: 0 };
    g.laneShells(22, p.s1, 1, { off: 0.1, n: 6 });
  },
});

// 트인 눈밭: 나무·바위 흩뿌리기, 조개 줄, 가끔 패드
P.open = (g) => {
  const len = g.r.int(70, 100);
  return {
    len,
    segs: [g.seg({ len, grade: g.r.range(0.1, 0.15), curve: g.curve(len) })],
    fill(g, p) {
      g.scatter(p.s0 + 6, p.s1 - 4, 0.0035 + 0.007 * g.d, BIG[g.theme], { laneGap: 3 - g.d * 0.4 });
      g.scatter(p.s0 + 6, p.s1 - 4, 0.0015 + 0.003 * g.d, SMALL[g.theme], { laneGap: 2.6, rad: 0.8 });
      g.laneShells(p.s0 + 6, p.s1 - 6, 2);
      if (g.r.chance(0.7)) {
        const s = g.r.range(p.s0 + 20, p.s1 - 20);
        const u = g.lane(s) + g.r.range(-1.5, 1.5);
        if (g.free(s, u, 1.6)) g.pad(s, u);
      }
    },
  };
};

// 나무 사이로 갈지자(슬라럼)
P.slalom = (g) => {
  const gates = g.r.int(4, 6);
  const gap = g.r.range(21, 25) - g.d * 2;
  const len = Math.round(gates * gap + 26);
  return {
    len,
    segs: [g.seg({ len, grade: g.r.range(0.12, 0.17), curve: g.curve(len, 0.5) })],
    fill(g, p) {
      const W = WIDTH[g.theme];
      const A = W * 0.36;
      const side0 = g.r.sign();
      const path = (s) => side0 * A * Math.cos((Math.PI * (s - p.s0 - 13)) / gap);
      for (let k = 0; k < gates; k++) {
        const s = p.s0 + 13 + k * gap;
        const uk = path(s);
        const open = 3.3 + (1 - g.d) * 0.8;
        const kinds = BIG[g.theme];
        // 길이 왼쪽이면 오른쪽을, 오른쪽이면 왼쪽을 막는다
        const lo = uk > 0 ? -g.W(s) + 0.4 : uk + open;
        const hi = uk > 0 ? uk - open : g.W(s) - 0.4;
        for (let u = lo; u <= hi + 0.01; u += 2.3) g.ob(g.r.pick(kinds), s + g.r.range(-0.6, 0.6), u, { scale: g.r.range(0.95, 1.2) });
        if (g.d > 0.4 && g.r.chance(g.d)) {
          const s2 = s + gap / 2;
          const u2 = path(s2) + g.r.sign() * g.r.range(3.5, 6);
          if (g.free(s2, u2, 1.5)) g.ob(g.r.pick(SMALL[g.theme]), s2, u2);
        }
      }
      for (let s = p.s0 + 13; s < p.s1 - 10; s += 2.8) {
        const u = path(s);
        if (g.free(s, u, 0.4)) g.shell(s, u);
      }
    },
  };
};

// 눈 점프 언덕(킥): 하늘로 날아 공중제비! 위로 조개 무지개
P.kicker = (g, big = false) => {
  const h = big ? g.r.range(2.8, 3.4) : g.r.range(1.5, 2.2) + g.d * 0.4;
  const klen = big ? 12 : 9;
  const len = big ? 110 : 80;
  return {
    len,
    segs: [g.seg({ len: 30, grade: 0.12 }), g.seg({ len: len - 30, grade: big ? 0.2 : 0.15 })],
    shape(g, p) {
      const s = p.s0 + 24;
      const u = g.lane(s);
      const half = big ? 5.5 : g.r.range(4, 5.5);
      p.k = { shape: 'kick', s0: s, len: klen, fall: big ? 8 : 6, h, u0: u - half, u1: u + half, edge: 2.2, kind: 'kicker' };
      g.bump(p.k);
    },
    fill(g, p) {
      const k = p.k;
      const u = (k.u0 + k.u1) / 2;
      const lip = k.s0 + k.len;
      const v = g.speed() + (big ? 5 : 0);
      const vy = v * ((2 * k.h) / k.len);
      const y = g.c.groundAt(lip, u);
      g.arcShells(lip, u, v, vy, y, big ? 12 : 8, big ? 0.09 : 0.08);
      if (big || g.r.chance(0.5)) g.pad(k.s0 - 10, u);
      // 킥 옆에 나무(모양을 잡아 준다)
      for (const side of [-1, 1]) {
        const uu = side > 0 ? k.u1 + 3.5 : k.u0 - 3.5;
        if (Math.abs(uu) < g.W(k.s0) - 1) g.ob(g.r.pick(BIG[g.theme]), k.s0 + k.len * 0.6, uu);
      }
      const land = g.flight(lip, u, v, vy, y);
      g.scatter(land + 10, p.s1 - 2, 0.003 + 0.005 * g.d, BIG[g.theme], { laneGap: 3 });
      g.scatter(p.s0 + 4, k.s0 - 6, 0.003, SMALL[g.theme], { laneGap: 3 });
    },
  };
};
P.bigair = (g) => P.kicker(g, true);

// 둥근 혹 여럿(파도)
P.rollers = (g) => {
  const n = g.r.int(3, 4);
  const sp = 15;
  const len = 20 + n * sp + 14;
  return {
    len,
    segs: [g.seg({ len, grade: 0.15 })],
    shape(g, p) {
      p.list = [];
      for (let k = 0; k < n; k++) {
        const b = { shape: 'roll', s0: p.s0 + 16 + k * sp, len: 6, fall: 6, h: g.r.range(0.8, 1.15), u0: -HILL_U, u1: HILL_U, edge: 3 };
        g.bump(b);
        p.list.push(b);
      }
    },
    fill(g, p) {
      for (const b of p.list) {
        const s = b.s0 + 6;
        const u = g.lane(s);
        for (let k = -1; k <= 1; k++) g.shell(s + k * 1.6, u + k * 0.3, g.c.groundAt(s, u) + 1.4);
      }
      if (g.d > 0.3) g.scatter(p.s0 + 14, p.s1 - 4, 0.002 * g.d, SMALL[g.theme], { laneGap: 3 });
    },
  };
};

// 뚝 떨어지는 눈 언덕 끝(낭떠러지 점프)
P.drop = (g) => {
  const D = g.r.range(3, 4.5);
  return {
    len: 90,
    segs: [g.seg({ len: 28, grade: 0.05 }), g.seg({ len: 62, grade: 0.24, drop: D })],
    fill(g, p) {
      const s = p.s0 + 28;
      const u = g.lane(s);
      g.prop('flagPair', s - 2, u, { w: 5 });
      const v = g.speed();
      const y = g.c.elevAt(s - 0.5);
      g.arcShells(s, u, v, 0, y + 0.3, 6, 0.08);
      const land = g.flight(s, u, v, 0, y);
      g.scatter(land + 8, p.s1 - 2, 0.003 + 0.004 * g.d, BIG[g.theme], { laneGap: 3 });
      g.scatter(p.s0 + 4, s - 8, 0.002 + 0.003 * g.d, SMALL[g.theme], { laneGap: 3 });
    },
  };
};

// 반파이프 골짜기: 벽을 타고 오르면 조개
P.bowl = (g) => {
  const len = g.r.int(90, 120);
  const W = WIDTH[g.theme] * 0.82;
  return {
    len,
    segs: [g.seg({ len: 12, w1: W, bank: 2.5 }), g.seg({ len: len - 24, w0: W, bank: g.r.range(3.8, 5), hill: 1.5, grade: 0.14, curve: g.curve(len, 1.2) }), g.seg({ len: 12, w0: W, w1: WIDTH[g.theme], bank: 2.5 })],
    fill(g, p) {
      let side = g.r.sign();
      for (let s = p.s0 + 20; s < p.s1 - 25; s += 26) {
        for (let k = 0; k < 6; k++) {
          const ss = s + k * 2.2;
          const u = side * (g.W(ss) - 1.6 - Math.sin((k / 5) * Math.PI) * 0.8);
          g.shell(ss, u);
        }
        side = -side;
      }
      g.scatter(p.s0 + 14, p.s1 - 14, 0.0015 + 0.003 * g.d, SMALL[g.theme], { laneGap: 3, edge: 4 });
    },
  };
};

// 좁은 바위 골목
P.narrows = (g) => {
  const len = 90;
  const W = 8;
  return {
    len,
    segs: [g.seg({ len: 18, w1: W, hill: 1.8 }), g.seg({ len: 54, w0: W, hill: 2.2, grade: 0.15 }), g.seg({ len: 18, w0: W, w1: WIDTH[g.theme], hill: 1.4 })],
    fill(g, p) {
      for (let s = p.s0 + 26; s < p.s1 - 24; s += g.r.range(11, 15)) {
        const u = g.r.range(-W + 2, W - 2);
        if (Math.abs(u - g.lane(s)) > 3 && g.free(s, u, 1.6)) g.ob(g.r.chance(0.5) ? 'boulder' : 'rock', s, u, { scale: g.r.range(0.9, 1.2) });
      }
      for (let s = p.s0 + 4; s < p.s1; s += 9) for (const side of [-1, 1]) g.prop('cliff', s + g.r.range(-2, 2), side * (g.W(s) + g.r.range(3, 6)), { scale: g.r.range(1, 1.6) });
      g.laneShells(p.s0 + 20, p.s1 - 10, 2, { off: 0.1 });
    },
  };
};

// ── 농장
// 울타리 줄: 틈으로 빠지거나 톡! 깡충 넘기
P.fences = (g) => {
  const rows = g.r.int(3, 4);
  const sp = g.r.range(17, 21);
  const len = Math.round(18 + rows * sp + 8);
  return {
    len,
    segs: [g.seg({ len, grade: 0.11 })],
    fill(g, p) {
      for (let k = 0; k < rows; k++) {
        const s = p.s0 + 18 + k * sp;
        const W = g.W(s);
        const gu = g.lane(s);
        const gw = 5.4 - g.d * 1.2;
        const g2 = g.r.chance(0.6 - g.d * 0.3) ? g.r.range(-W + 3, W - 3) : null;
        for (let u = -W - 1 + 2; u < W + 1; u += 4) {
          if (Math.abs(u - gu) < gw / 2 + 2) continue;
          if (g2 !== null && Math.abs(u - g2) < 4) continue;
          g.ob('fence', s, u, { rot: 0 });
        }
        // 울타리 위로 깡충 조개
        const ju = g.r.range(-W + 2, W - 2);
        if (Math.abs(ju - gu) > gw) for (let q = -1; q <= 1; q++) g.shell(s + q * 1.5, ju, g.c.groundAt(s, ju) + 1.5 - Math.abs(q) * 0.3);
        for (let q = 0; q < 3; q++) g.shell(s - 4 + q * 4, gu, undefined);
        // 호박·허수아비
        for (let q = 0; q < 2 + g.d * 3; q++) {
          const ss = s + g.r.range(4, sp - 4), uu = g.r.range(-W + 1, W - 1);
          if (Math.abs(uu - g.lane(ss)) > 2.6 && g.free(ss, uu, 1)) g.ob(g.r.chance(0.75) ? 'pumpkin' : 'scarecrow', ss, uu);
        }
      }
      g.prop('scarecrowBig', p.s0 + 10, -(g.W(p.s0) + 4), { rot: 0.5 });
    },
  };
};

// 헛간 통과: 문으로 들어가 반대편 문으로!
P.barn = (g) => {
  const len = 86;
  return {
    len,
    segs: [g.seg({ len, grade: 0.09 })],
    fill(g, p) {
      const bs = p.s0 + 30, bl = 18, bw = 14, door = 6.4;
      const bu = clamp(g.lane(bs), -g.W(bs) + bw / 2 + 1.5, g.W(bs) - bw / 2 - 1.5);
      g.prop('barn', bs + bl / 2, bu, { w: bw, l: bl, door, rot: 0 });
      const wall = (s, u, r, l) => g.ob('wall', s, u, { r, l, h: 6, skin: false, rot: 0 });
      for (const s of [bs, bs + bl]) {
        wall(s, bu - (bw / 2 + door / 2) / 2, (bw / 2 - door / 2) / 2, 0.3);
        wall(s, bu + (bw / 2 + door / 2) / 2, (bw / 2 - door / 2) / 2, 0.3);
      }
      wall(bs + bl / 2, bu - bw / 2, 0.3, bl / 2);
      wall(bs + bl / 2, bu + bw / 2, 0.3, bl / 2);
      // 안: 양옆 짚더미, 가운데 조개
      for (let s = bs + 3; s < bs + bl - 2; s += 3.2) {
        g.ob('hay', s, bu - bw / 2 + 1.6, { rot: 0 });
        g.ob('hay', s, bu + bw / 2 - 1.6, { rot: 0 });
      }
      for (let s = bs - 8; s < bs + bl + 6; s += 2.4) g.shell(s, bu);
      g.pad(bs + bl + 6, bu);
      // 바깥: 트랙터·짚더미·울타리로 옆길을 좁힌다
      for (const side of [-1, 1]) {
        const u0 = bu + side * (bw / 2 + 0.5);
        const room = g.W(bs) - side * u0;
        if (room > 3) {
          const tu = u0 + side * Math.min(room - 1.5, g.r.range(1.5, 3));
          if (g.r.chance(0.5 + g.d * 0.4)) g.ob('tractor', bs + g.r.range(2, bl - 2), tu, { rot: 0 });
        }
      }
      g.prop('silo', bs + 4, bu + (g.r.sign() * (g.W(bs) + 8)), {});
      g.scatter(p.s0 + 4, bs - 10, 0.002 + 0.003 * g.d, SMALL[g.theme], { laneGap: 3 });
    },
  };
};

// 트랙터·짚더미가 서 있는 마당
P.yard = (g) => {
  const len = 80;
  return {
    len,
    segs: [g.seg({ len, grade: 0.12, curve: g.curve(len) })],
    fill(g, p) {
      const n = 2 + Math.round(g.d * 3);
      for (let k = 0, placed = 0; k < n * 6 && placed < n; k++) {
        const s = g.r.range(p.s0 + 8, p.s1 - 8), u = g.r.range(-g.W(s) + 2, g.W(s) - 2);
        if (Math.abs(u - g.lane(s)) < 4.5 || !g.free(s, u, 2.6)) continue;
        const across = g.r.chance(0.4);
        g.ob('tractor', s, u, across ? { rot: Math.PI / 2, r: 2.0, l: 1.3 } : { rot: g.r.chance(0.5) ? 0 : Math.PI });
        placed++;
      }
      g.scatter(p.s0 + 6, p.s1 - 6, 0.004 + 0.004 * g.d, ['hay', 'hay', 'pumpkin', 'snowman'], { laneGap: 2.8 });
      g.laneShells(p.s0 + 8, p.s1 - 8, 2);
      g.prop('windmill', p.s0 + 40, g.r.sign() * (g.W(p.s0) + g.r.range(14, 24)), {});
    },
  };
};

// 연못: 물(가운데 다리) 또는 꽁꽁 언 얼음판
P.pond = (g) => {
  const len = 84;
  return {
    len,
    segs: [g.seg({ len, grade: 0.03 })],
    shape(g, p) {
      const s = p.s0 + 42;
      const u = clamp(g.lane(s) + g.r.range(-3, 3), -4, 4);
      const rs = g.r.range(12, 15), r = g.r.range(7, 9);
      const level = g.waterLevel(s - rs, s + rs, 0.65);
      p.h = { s, u, rs, r, edge: 2, level, floor: level - 1.4, kind: 'pond' };
      g.c.holes.push(p.h);
      p.frozen = g.r.chance(0.5);
      if (p.frozen) {
        p.ice = g.block({ kind: 'ice', s0: s - rs - 1, s1: s + rs + 1, u0: u - r - 1, u1: u + r + 1, y0: level + 0.1, y1: level + 0.1, surf: SURF.ICE, cuts: [] });
      } else {
        const y0 = g.c.terrain(s - rs - 1.5, u), y1 = g.c.terrain(s + rs + 1.5, u);
        p.bridge = g.block({ kind: 'bridge', s0: s - rs - 2, s1: s + rs + 2, u0: u - 1.9, u1: u + 1.9, y0: Math.max(y0, level + 0.6), y1: Math.max(y1, level + 0.6) });
      }
    },
    fill(g, p) {
      const h = p.h;
      if (p.bridge) {
        for (let s = p.bridge.s0 + 1; s < p.bridge.s1; s += 2.2) g.shell(s, h.u, blockTop(p.bridge, s, h.u) + 0.8);
      } else {
        for (let s = h.s - h.rs + 2; s < h.s + h.rs - 2; s += 2.4) g.shell(s, h.u + Math.sin(s * 0.3) * 3, h.level + 0.9);
        g.prop('skates', h.s, h.u + h.r + 2, {});
      }
      g.scatter(p.s0 + 4, h.s - h.rs - 4, 0.003, SMALL[g.theme], { laneGap: 3 });
      g.scatter(h.s + h.rs + 4, p.s1 - 4, 0.003 + 0.003 * g.d, BIG[g.theme], { laneGap: 3 });
      g.prop('reeds', h.s - h.rs * 0.6, h.u - h.r - 0.8, { scale: 1.2 });
      g.prop('reeds', h.s + h.rs * 0.5, h.u + h.r + 0.5, {});
    },
  };
};

// ── 호수
// 꽁꽁 언 호수: 미끄덩! 얼음 구멍(물)과 낚시 오두막
P.icefield = (g) => {
  const len = g.r.int(110, 140);
  return {
    len,
    segs: [g.seg({ len: 16, grade: 0.1, hill: 0.5 }), g.seg({ len: len - 32, grade: 0.02, curve: g.curve(len, 0.6), hill: 0.35 }), g.seg({ len: 16, grade: 0.1, hill: 0.5 })],
    shape(g, p) {
      const s0 = p.s0 + 16, s1 = p.s1 - 16;
      const level = g.waterLevel(s0, s1, 0.6);
      const lw = g.W(s0) + g.r.range(18, 30);
      p.v = { kind: 'water', s0, s1, u0: -lw, u1: lw, wob: 3, uwob: 5, ph: g.r.range(0, 6), edge: 2.4, level, floor: level - 1.4 };
      g.c.voids.push(p.v);
      p.ice = g.block({ kind: 'ice', s0: s0 - 5, s1: s1 + 5, u0: -HILL_U, u1: HILL_U, y0: level + 0.12, y1: level + 0.12, surf: SURF.ICE, cuts: [] });
      // 얼음 구멍(물이 보인다)
      const n = 3 + Math.round(g.d * 6);
      for (let k = 0; k < n * 5 && p.ice.cuts.length < n; k++) {
        const s = g.r.range(s0 + 10, s1 - 8), u = g.r.range(-g.W(s) + 2, g.W(s) - 2);
        if (Math.abs(u - g.lane(s)) < 3.4) continue;
        if (p.ice.cuts.some((h) => Math.abs(h.s - s) < 8 && Math.abs(h.u - u) < 6)) continue;
        const r = g.r.range(1.4, 2.6);
        p.ice.cuts.push({ s, u, r, rs: r * g.r.range(1, 1.6) });
      }
    },
    fill(g, p) {
      const v = p.v;
      // 구멍 옆 낚시 오두막과 낚시꾼 눈사람
      for (const h of p.ice.cuts) {
        const side = h.u > 0 ? 1 : -1;
        const u = h.u + side * (h.r + 1.6);
        if (Math.abs(u) < g.W(h.s) - 1 && g.r.chance(0.6) && g.free(h.s, u, 1.5, { block: true })) g.ob('crate', h.s, u, { r: 1.2, l: 1.1, h: 2.4, look: 'hut', rot: 0 });
      }
      g.scatter(v.s0 + 6, v.s1 - 6, 0.0012 + 0.002 * g.d, ['rock', 'snowman', 'boulder'], { laneGap: 3, block: true });
      for (let k = 0; k < 3; k++) {
        const a = v.s0 + 10 + ((v.s1 - v.s0 - 30) * k) / 3;
        for (let q = 0; q < 7; q++) {
          const s = a + q * 2.6, u = g.lane(s);
          const y = g.c.groundAt(s, u);
          if (g.c.hitBlock && g.free(s, u, 0.4, { block: true })) g.shell(s, u, y + 0.8);
        }
      }
      for (let s = v.s0; s < v.s1; s += 30) g.prop('fishFlag', s, g.r.sign() * (g.W(s) + g.r.range(3, 10)), {});
    },
  };
};

// 유빙 징검다리: 빠르게 건너뛰기
P.floes = (g) => {
  const len = g.r.int(70, 90);
  return {
    len,
    segs: [g.seg({ len: 14, grade: 0.1, hill: 0.5 }), g.seg({ len: len - 28, grade: 0.0, hill: 0.35 }), g.seg({ len: 14, grade: 0.1, hill: 0.5 })],
    shape(g, p) {
      const s0 = p.s0 + 14, s1 = p.s1 - 14;
      const level = Math.min(g.c.elevAt(s0 - 2), g.c.elevAt(s1 + 2)) - 0.75;
      const lw = g.W(s0) + g.r.range(14, 26);
      p.v = { kind: 'water', s0, s1, u0: -lw, u1: lw, wob: 2, uwob: 4, ph: g.r.range(0, 6), edge: 1.4, level, floor: level - 1.6 };
      g.c.voids.push(p.v);
      const chains = g.d > 0.5 ? 2 : 3;
      const W = g.W(s0);
      p.floes = [];
      for (let k = 0; k < chains; k++) {
        let u = -W + 3 + ((2 * W - 6) * (k + 0.5)) / chains;
        let s = s0 - 3;
        while (s < s1 + 1) {
          const rs = g.r.range(2.6, 4.2), ru = g.r.range(2.4, 3.6);
          const gap = g.r.range(1.0, 1.8) + g.d * 1.1;
          s += gap + rs;
          u = clamp(u + g.r.range(-1.6, 1.6), -W + 2, W - 2);
          const f = g.block({ kind: 'floe', shape: 'disc', s0: s - rs, s1: s + rs, u0: u - ru, u1: u + ru, y0: level + 0.38, y1: level + 0.38, surf: SURF.SNOW });
          p.floes.push(f);
          s += rs;
        }
      }
    },
    fill(g, p) {
      for (const f of p.floes) {
        const s = (f.s0 + f.s1) / 2, u = (f.u0 + f.u1) / 2;
        if (g.r.chance(0.7)) g.shell(s, u, f.y0 + 0.8);
      }
      g.prop('boat', p.v.s0 + 10, (g.W(p.v.s0) + 6) * g.r.sign(), {});
      g.scatter(p.s0 + 2, p.v.s0 - 4, 0.003, SMALL[g.theme], { laneGap: 3 });
    },
  };
};

// 나무다리 건너기(다리는 둘 셋, 다리 밖은 물)
P.bridges = (g) => {
  const len = g.r.int(64, 80);
  return {
    len,
    segs: [g.seg({ len: 16, grade: 0.1, hill: 0.5 }), g.seg({ len: len - 32, grade: 0.0, hill: 0.35 }), g.seg({ len: 16, grade: 0.1, hill: 0.5 })],
    shape(g, p) {
      const s0 = p.s0 + 16, s1 = p.s1 - 16;
      const level = g.waterLevel(s0, s1, 0.8);
      const lw = g.W(s0) + g.r.range(14, 26);
      p.v = { kind: 'water', s0, s1, u0: -lw, u1: lw, wob: 1.6, uwob: 4, ph: g.r.range(0, 6), edge: 1.6, level, floor: level - 1.6 };
      g.c.voids.push(p.v);
      const W = g.W(s0);
      const n = g.d > 0.6 ? 2 : 3;
      p.bridges = [];
      for (let k = 0; k < n; k++) {
        const u = -W + 2.6 + ((2 * W - 5.2) * k) / (n - 1) + g.r.range(-1.5, 1.5);
        const a = s0 - 4, b = s1 + 4;
        const y0 = g.c.terrain(a, u), y1 = g.c.terrain(b, u);
        p.bridges.push(g.block({ kind: 'bridge', s0: a, s1: b, u0: u - 1.9, u1: u + 1.9, y0: Math.max(y0, level + 0.7), y1: Math.max(y1, level + 0.7) }));
      }
    },
    fill(g, p) {
      const b = g.r.pick(p.bridges);
      const u = (b.u0 + b.u1) / 2;
      for (let s = b.s0 + 2; s < b.s1 - 1; s += 2.4) g.shell(s, u, blockTop(b, s, u) + 0.8);
      g.pad(b.s0 - 6, u);
      g.scatter(p.s0 + 2, p.v.s0 - 5, 0.002 + 0.002 * g.d, SMALL[g.theme], { laneGap: 3 });
    },
  };
};

// 부두 끝 점프대로 물 건너뛰기(옆에 좁고 긴 다리 하나)
P.pier = (g) => {
  const len = 100;
  return {
    len,
    segs: [g.seg({ len: 18, grade: 0.1, hill: 0.5 }), g.seg({ len: 64, grade: 0.0, hill: 0.35 }), g.seg({ len: 18, grade: 0.1, hill: 0.5 })],
    shape(g, p) {
      const s0 = p.s0 + 18, s1 = p.s1 - 18;
      const level = g.waterLevel(s0, s1, 0.7);
      const lw = g.W(s0) + g.r.range(16, 26);
      p.v = { kind: 'water', s0, s1, u0: -lw, u1: lw, wob: 1.2, uwob: 4, ph: g.r.range(0, 6), edge: 1.4, level, floor: level - 1.8 };
      g.c.voids.push(p.v);
      const W = g.W(s0);
      const u = clamp(g.lane(s0), -W + 5, W - 5);
      const top = Math.max(g.c.terrain(s0 - 3, u), level + 1.0);
      p.deck = g.block({ kind: 'pier', s0: s0 - 4, s1: s0 + 16, u0: u - 3.2, u1: u + 3.2, y0: top, y1: top - 0.2 });
      p.ramp = g.block({ kind: 'ramp', shape: 'kick', s0: s0 + 16, s1: s0 + 24, u0: u - 3.0, u1: u + 3.0, y0: top - 0.2, y1: top + 1.1 });
      // 다른 쪽 끝의 긴 다리(좁다)
      const bu = u > 0 ? -W + 2.4 : W - 2.4;
      const by0 = Math.max(g.c.terrain(s0 - 4, bu), level + 0.7), by1 = Math.max(g.c.terrain(s1 + 4, bu), level + 0.7);
      p.bridge = g.block({ kind: 'bridge', s0: s0 - 4, s1: s1 + 4, u0: bu - 1.6, u1: bu + 1.6, y0: by0, y1: by1 });
      p.u = u;
    },
    fill(g, p) {
      const r = p.ramp;
      const v = g.speed() + 1;
      const vy = v * ((1.65 * (r.y1 - r.y0)) / (r.s1 - r.s0));
      g.pad(p.deck.s0 + 5, p.u, { y: p.deck.y0 });
      g.arcShells(r.s1, p.u, v + 4, vy, r.y1, 9, 0.09);
      for (const side of [-1, 1]) g.ob('lantern', p.deck.s1 - 3, p.u + side * 3.0, { r: 0.25, l: 0.25, h: 2.4, look: 'post' });
      const b = p.bridge, bu = (b.u0 + b.u1) / 2;
      for (let s = b.s0 + 4; s < b.s1 - 2; s += 4) g.shell(s, bu, blockTop(b, s, bu) + 0.8);
      g.prop('boathouse', p.v.s0 + 6, (p.u > 0 ? 1 : -1) * (g.W(p.v.s0) + 9), {});
    },
  };
};

// ── 지붕 마을: 지붕에서 지붕으로(골목에 빠지면 다음 지붕에서 다시)
P.roofs = (g) => {
  const len = g.r.int(150, 200);
  return {
    len,
    segs: [g.seg({ len, grade: 0.075, hill: 0, bank: 0 })],
    shape(g, p) {
      p.v = { kind: 'alley', s0: p.s0, s1: p.s1, u0: -HILL_U, u1: HILL_U, wob: 0, ph: 0, edge: 0.5, rel: true, floor: -13, level: -4.5 };
      g.c.voids.push(p.v);
      p.roofs = [];
      let s = p.s0;
      const W = g.W(p.s0) + 2.5;
      let first = true;
      while (s < p.s1 - 8) {
        let L = Math.min(p.s1 - s, first ? g.r.range(20, 26) : g.r.range(18, 32));
        if (p.s1 - s - L < 14) L = p.s1 - s;
        const e1 = g.c.elevAt(s + L);
        const snowy = g.r.chance(0.55);
        const top = e1 + 0.5;
        // 가끔 두 채가 나란히(사이 골목)
        const last = s + L >= p.s1 - 0.01;
        if (!first && !last && L > 20 && g.r.chance(0.25 + g.d * 0.3)) {
          const us = g.r.range(-W * 0.35, W * 0.35);
          const dh = g.r.range(-0.8, 0.8);
          p.roofs.push(g.block({ kind: 'roof', s0: s, s1: s + L, u0: -W, u1: us - 1.6, y0: top + dh, y1: top + dh, surf: snowy ? SURF.SNOW : SURF.ROOF, style: g.r.int(0, 3) }));
          p.roofs.push(g.block({ kind: 'roof', s0: s, s1: s + L, u0: us + 1.6, u1: W, y0: top - dh, y1: top - dh, surf: g.r.chance(0.5) ? SURF.SNOW : SURF.ROOF, style: g.r.int(0, 3) }));
        } else {
          p.roofs.push(g.block({ kind: 'roof', s0: s, s1: s + L, u0: -W, u1: W, y0: top, y1: top, surf: snowy ? SURF.SNOW : SURF.ROOF, style: g.r.int(0, 3) }));
        }
        first = false;
        s += L;
        // 다음 지붕까지 틈(가끔 넓은 틈 + 점프대)
        const wide = g.d > 0.25 && g.r.chance(0.2 + g.d * 0.3);
        const gap = wide ? g.r.range(7, 9.5) : g.r.range(2.4, 4) + g.d * 1.6;
        if (wide) {
          const last = p.roofs[p.roofs.length - 1];
          const u = clamp(g.lane(s), last.u0 + 3.5, last.u1 - 3.5);
          p.roofs.push(g.block({ kind: 'ramp', shape: 'kick', s0: s - 9, s1: s, u0: u - 3, u1: u + 3, y0: last.y1, y1: last.y1 + 1.2 }));
        }
        s += gap;
      }
    },
    fill(g, p) {
      for (const b of p.roofs) {
        if (b.kind !== 'roof') continue;
        const L = b.s1 - b.s0;
        // 굴뚝·환풍구·관(넘기)
        const n = Math.round((L * (b.u1 - b.u0) * (0.004 + 0.008 * g.d)));
        for (let k = 0, placed = 0; k < n * 6 && placed < n; k++) {
          const s = g.r.range(b.s0 + 3, b.s1 - 3), u = g.r.range(Math.max(b.u0 + 1, -g.W(s) + 1), Math.min(b.u1 - 1, g.W(s) - 1));
          if (Math.abs(u - g.lane(s)) < 2.8 || !g.free(s, u, 1.4, { block: true })) continue;
          const kind = g.r.pick(['chimney', 'chimney', 'vent', 'crate', 'vent']);
          g.ob(kind, s, u, { y: b.y0 });
          placed++;
        }
        if (L > 22 && g.r.chance(0.3 + g.d * 0.3)) {
          const s = g.r.range(b.s0 + 8, b.s1 - 6);
          const u = g.r.range(Math.max(b.u0, -g.W(s)) + 3, Math.min(b.u1, g.W(s)) - 3);
          if (g.free(s, u, 1.2, { block: true })) g.ob('pipe', s, u, { y: b.y0, rot: 0 });
        }
        for (let k = 0; k < 6; k++) {
          const s = b.s0 + 4 + k * 2.6;
          if (s > b.s1 - 2) break;
          const u = clamp(g.lane(s), Math.max(b.u0, -g.W(s)) + 1, Math.min(b.u1, g.W(s)) - 1);
          if (g.free(s, u, 0.4, { block: true })) g.shell(s, u, b.y0 + 0.8);
        }
        if (g.r.chance(0.35)) {
          const s = b.s0 + L * 0.5, u = clamp(g.lane(s), Math.max(b.u0, -g.W(s)) + 2, Math.min(b.u1, g.W(s)) - 2);
          if (g.free(s, u, 1.6, { block: true })) g.pad(s, u, { y: b.y0 });
        }
      }
      // 길 밖 양옆 건물(그리기만)
      for (let s = p.s0 - 4; s < p.s1 + 4; s += g.r.range(12, 20)) {
        for (const side of [-1, 1]) {
          for (let q = 0; q < 3; q++) {
            const u = side * (g.W(s) + 4 + q * 13 + g.r.range(0, 4));
            g.prop('house', s, u, { y: g.c.elevAt(s) + g.r.range(-2, 5) + q * 2, w: g.r.range(9, 12), l: g.r.range(10, 16), style: g.r.int(0, 3), rot: 0 });
          }
        }
      }
    },
  };
};

// ── 오로라
// 수정 밭
P.crystals = (g) => {
  const len = g.r.int(80, 100);
  return {
    len,
    segs: [g.seg({ len, grade: 0.13, curve: g.curve(len) })],
    fill(g, p) {
      g.scatter(p.s0 + 6, p.s1 - 4, 0.005 + 0.008 * g.d, ['crystal', 'crystal', 'pine'], { laneGap: 2.8, scale: [0.8, 1.4] });
      g.scatter(p.s0 + 6, p.s1 - 4, 0.002, ['lantern'], { laneGap: 2.6, rad: 0.6 });
      g.laneShells(p.s0 + 6, p.s1 - 6, 2, { off: 0.1 });
    },
  };
};
// 데굴데굴 눈덩이(가로지른다)
P.snowballs = (g) => {
  const n = 3 + Math.round(g.d * 3);
  const len = 30 + n * 17;
  return {
    len,
    segs: [g.seg({ len, grade: 0.14 })],
    fill(g, p) {
      for (let k = 0; k < n; k++) {
        const s = p.s0 + 24 + k * 17;
        const amp = g.W(s) * g.r.range(0.45, 0.65);
        const period = g.r.range(2.6, 3.6) - g.d * 0.4;
        g.ob('snowball', s, g.r.range(-2, 2), { mover: { amp, period, phase: g.r.range(0, 6.3) }, scale: g.r.range(0.9, 1.25) });
      }
      g.laneShells(p.s0 + 10, p.s1 - 8, 2);
      g.scatter(p.s0 + 6, p.s1 - 4, 0.0015, ['pine'], { laneGap: 3, edge: 2 });
    },
  };
};
// 얼음 골짜기(빠지면 깊다): 얼음 다리 또는 점프
P.chasm = (g) => {
  const len = 90;
  return {
    len,
    segs: [g.seg({ len: 40, grade: 0.1 }), g.seg({ len: 50, grade: 0.16 })],
    shape(g, p) {
      const s0 = p.s0 + 40, gap = g.r.range(9, 12) + g.d * 3;
      const level = g.c.elevAt(s0 + gap) - 5;
      p.v = { kind: 'chasm', s0, s1: s0 + gap, u0: -HILL_U, u1: HILL_U, wob: 1.5, ph: g.r.range(0, 6), edge: 1.2, level, floor: level - 18 };
      g.c.voids.push(p.v);
      const W = g.W(s0);
      const ku = clamp(g.lane(s0), -W + 5, W - 5);
      p.k = { shape: 'kick', s0: s0 - 12, len: 9, fall: 0.01, h: 1.4, u0: ku - 4.5, u1: ku + 4.5, edge: 1.6, kind: 'kicker' };
      g.bump(p.k);
      const bu = ku > 0 ? -W + 3 : W - 3;
      const y0 = g.c.terrain(s0 - 2, bu), y1 = g.c.terrain(s0 + gap + 2, bu);
      p.bridge = g.block({ kind: 'icebridge', s0: s0 - 2, s1: s0 + gap + 2, u0: bu - 1.7, u1: bu + 1.7, y0, y1, surf: SURF.ICE });
      p.ku = ku;
    },
    fill(g, p) {
      const k = p.k, lip = k.s0 + k.len;
      const v = g.speed();
      g.pad(k.s0 - 9, p.ku);
      g.arcShells(lip, p.ku, v + 4, (v + 4) * ((2 * k.h) / k.len), g.c.groundAt(lip, p.ku), 9, 0.08);
      for (const side of [-1, 1]) g.ob('crystal', p.v.s0 - 3, p.ku + side * 6.2, { scale: 1.2 });
      const b = p.bridge, bu = (b.u0 + b.u1) / 2;
      for (let s = b.s0 + 1; s < b.s1; s += 2.4) g.shell(s, bu, blockTop(b, s, bu) + 0.8);
      g.scatter(p.v.s1 + 10, p.s1 - 2, 0.003 + 0.004 * g.d, BIG[g.theme], { laneGap: 3 });
    },
  };
};

// ── 결승: 패드 셋 → 결승선 → 큰 점프대 → x1~x5 착지 칸
function finale(g) {
  const run = 150, landLen = 150, stop = 60;
  return {
    len: run + landLen + stop,
    segs: [
      g.seg({ len: 40, grade: 0.1, zone: ZONE.RUNUP }),
      g.seg({ len: run - 40, grade: 0.1, w0: WIDTH[g.theme], w1: 3.4, zone: ZONE.RUNUP, hill: 1.2 }),
      g.seg({ len: landLen, grade: 0.24, w0: 12, zone: ZONE.FINISH, bank: 1.5 }),
      g.seg({ len: stop, grade: 0.02, w0: 12, zone: ZONE.FINISH }),
    ],
    shape(g, p) {
      const lip = p.s0 + run;
      const y0 = g.c.elevAt(lip - 14);
      p.ramp = g.block({ kind: 'bigramp', shape: 'kick', s0: lip - 14, s1: lip, u0: -5.2, u1: 5.2, y0: y0 - 0.02, y1: y0 + 3.0, surf: SURF.WOOD });
      p.lip = lip;
    },
    fill(g, p) {
      const c = g.c;
      const lip = p.lip;
      const line = lip - 24;
      for (let k = 0; k < 3; k++) g.pad(p.s0 + 28 + k * 30, 0, { big: true });
      g.pad(lip - 9, 0, { gold: true, y: blockTop(p.ramp, lip - 9, 0) });
      // 양옆 울타리(점프대를 놓치지 않게)
      for (let s = lip - 70; s < lip + 1; s += 4) {
        const W = g.W(s);
        for (const side of [-1, 1]) g.prop('rail', s, side * (W + 1.6), { rot: Math.PI / 2 });
      }
      g.prop('finishGate', line, 0, { w: g.W(line), rot: 0 });
      // 착지 칸: 기준 속도에서 패드 수만큼 빨라지면 닿는 곳
      const base = targetSpeed(c.base, SURF.SNOW, 0.1);
      const vyK = (1.65 * (p.ramp.y1 - p.ramp.y0)) / (p.ramp.s1 - p.ramp.s0);
      const zones = FINALE_STEPS.map((st) => {
        const v = base + st.dv - 0.7;
        return g.flight(lip, 0, v, v * vyK, p.ramp.y1);
      });
      const landAt = g.flight(lip, 0, base, base * vyK, p.ramp.y1);
      c.finish = { line, lip, runup: p.s0, zones, land0: landAt, end: p.s1 };
      // 도움닫기 조개
      for (let s = p.s0 + 6; s < lip - 18; s += 3) g.shell(s, Math.sin(s * 0.08) * 2.5);
      for (let k = 0; k < 4; k++) g.arcShells(lip, 0, base + 5 * k + 4, (base + 5 * k + 4) * vyK, p.ramp.y1, 2, 0.35 + k * 0.05);
      for (let s = p.s0; s < line; s += 12) for (const side of [-1, 1]) g.prop('flag', s, side * (g.W(s) + 1.8), { k: (s / 12) | 0 });
    },
  };
}

// 언덕 장식(나무·바위·마을 건물·풍차…): 길 바깥, 물·골목 빼고
function decor(g) {
  const c = g.c, r = g.r;
  const big = { [T.FARM]: ['tree', 'tree', 'tree', 'pine'], [T.LAKE]: ['pine', 'pine', 'tree'], [T.ROOF]: ['tree', 'pine'], [T.AURORA]: ['pine', 'pine', 'pine', 'tree'] };
  for (let s = 0; s < c.length; s += 3.2) {
    const th = c.theme[Math.floor(s)];
    for (const side of [-1, 1]) {
      const W = c.halfWidth(s);
      for (let q = 0; q < 3; q++) {
        const d = W + 1.8 + r.next() ** 1.6 * 70;
        const u = side * d;
        const ss = s + r.range(-1.6, 1.6);
        const near = d - W;
        if (r.next() > (near < 12 ? 0.75 : 0.45)) continue;
        const g0 = c.groundAt(ss, u);
        if (c.hazardLevel(ss, u) > g0 - 0.4) continue;
        if (c.hitBlock) continue;
        const kind = r.next() < 0.1 ? 'rock' : r.pick(big[th]);
        c.props.push({ kind, s: ss, u, scale: r.range(0.8, 1.5) * (near > 30 ? 1.25 : 1), rot: r.range(0, 6.3), y: g0 });
      }
    }
  }
  // 큰 볼거리
  for (let s = 60; s < c.length - 60; s += r.range(70, 120)) {
    const th = c.theme[Math.floor(s)];
    const side = r.sign();
    const u = side * (c.halfWidth(s) + r.range(14, 36));
    const g0 = c.groundAt(s, u);
    if (c.hazardLevel(s, u) > g0 - 1 || c.hitBlock) continue;
    const kinds = {
      [T.FARM]: ['barnBig', 'windmill', 'silo', 'waterTower', 'barnBig', 'house'],
      [T.LAKE]: ['cabin', 'cabin', 'waterTower', 'boathouse'],
      [T.ROOF]: ['house', 'tower'],
      [T.AURORA]: ['igloo', 'crystalBig', 'lanternArch', 'igloo'],
    }[th];
    c.props.push({ kind: r.pick(kinds), s, u, rot: (side > 0 ? -1 : 1) * Math.PI / 2 + r.range(-0.4, 0.4), scale: r.range(0.9, 1.2), y: g0 });
  }
}

// ── 스테이지 하나
export function buildStage(st) {
  const g = new Gen(st);
  const list = [P.start(g)];
  let len = list[0].len;
  for (const name of st.pieces) {
    const p = P[name](g);
    list.push(p);
    len += p.len;
  }
  if (!st.endless) list.push(finale(g));
  const segs = list.flatMap((p) => p.segs);
  const c = sampleCourse(segs, st.seed);
  c.base = st.base;
  g.c = c;
  let s = 0;
  for (const p of list) {
    p.s0 = s;
    p.s1 = s + p.segs.reduce((a, b) => a + b.len, 0);
    s = p.s1;
  }
  for (const p of list) p.shape?.(g, p);
  c.indexShape();
  // 결승은 먼저(다른 조각이 결승 칸에 장애물을 두지 않게)
  const fin = list[list.length - 1];
  if (!st.endless) fin.fill(g, fin);
  for (const p of list) if (p !== fin || st.endless) p.fill?.(g, p);
  if (st.tutorial) tutorialSigns(g, list);
  decor(g);
  c.indexThings();
  c.stage = st;
  return c;
}

function tutorialSigns(g, list) {
  const c = g.c;
  c.signs.push({ s: 30, key: 'steer' });
  for (const p of list) {
    if (p.k && !c.signs.some((x) => x.key === 'flip')) c.signs.push({ s: p.k.s0 + 2, key: 'flip' });
  }
  const fence = c.obstacles.find((o) => o.kind === 'fence' && !o.look);
  if (fence) c.signs.push({ s: fence.s - 6, key: 'hop' });
  const pad = c.pads.find((p) => !p.big && !p.gold);
  if (pad) c.signs.push({ s: pad.s, key: 'pad' });
  c.signs.sort((a, b) => a.s - b.s);
}

// 끝없는 비탈: 네 세계를 돌아가며 길게
export function buildEndless(seed) {
  const r = makeRng(seed);
  const by = {
    [T.FARM]: ['open', 'fences', 'barn', 'yard', 'kicker', 'pond', 'slalom', 'rollers'],
    [T.LAKE]: ['open', 'icefield', 'floes', 'bridges', 'kicker', 'pier'],
    [T.ROOF]: ['open', 'roofs', 'drop', 'kicker'],
    [T.AURORA]: ['crystals', 'snowballs', 'chasm', 'bigair', 'bowl', 'narrows'],
  };
  const pieces = [];
  const themes = [];
  for (let k = 0; k < 64; k++) {
    const th = [T.FARM, T.LAKE, T.ROOF, T.AURORA][Math.floor(k / 8) % 4];
    pieces.push(r.pick(by[th]));
    themes.push(th);
  }
  return buildMixed({ seed, d: 0.45, base: 18, endless: true, pieces, themes });
}

// 조각마다 세계가 다를 수 있는 코스(끝없는 비탈)
function buildMixed(st) {
  const g = new Gen({ ...st, theme: st.themes[0] });
  const list = [P.start(g)];
  st.pieces.forEach((name, k) => {
    g.theme = st.themes[k];
    g.d = Math.min(0.9, 0.25 + k * 0.012);
    list.push(P[name](g));
  });
  const segs = list.flatMap((p) => p.segs);
  const c = sampleCourse(segs, st.seed);
  c.base = st.base;
  g.c = c;
  let s = 0;
  list.forEach((p, k) => {
    p.s0 = s;
    p.s1 = s + p.segs.reduce((a, b) => a + b.len, 0);
    p.theme = k === 0 ? st.themes[0] : st.themes[k - 1];
    s = p.s1;
  });
  for (const p of list) { g.theme = p.theme; p.shape?.(g, p); }
  c.indexShape();
  for (const p of list) { g.theme = p.theme; g.d = 0.45; p.fill?.(g, p); }
  decor(g);
  c.indexThings();
  c.stage = st;
  return c;
}
