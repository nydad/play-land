// 코스 짜기. 스테이지마다 씨앗·테마·난이도(d, 0~1)·길이로 길 조각과 물체를 늘어놓는다.
// 장애물 구간은 먼저 '안전한 길'(path)을 그려 두고 그 둘레에는 장애물을 놓지 않는다: 어떤 씨앗이든 지나갈 길이 있다.
// tests/sim.mjs가 모든 스테이지를 봇으로 끝까지 타 보며 이를 확인한다.
import {
  EDGE, G, OBST, PAD_BOOST, PAD_KICK, PLAYER, SPEED_CAP, SURF, SURF_INFO, THEME, ZONE, targetSpeed,
} from './constants.js';
import { rampLipSlope, sampleCourse } from './course.js';
import { clamp, lerp, makeRng, smooth } from './rng.js';

// 테마마다 바닥, 가장자리, 기울기, 장애물
export const THEME_CFG = {
  [THEME.HILL]: {
    surf: SURF.SNOW, edge: EDGE.WALL, width: 11, grade: -0.13, below: -18,
    hard: ['tree', 'rock', 'tree', 'rock', 'tree'], soft: ['snowman'],
    weights: { scatter: 3, rows: 2, slalom: 2.5, rampLogs: 2, rampGap: 1.6, bowl: 1.6, barn: 1.1, curves: 2, ridge: 1.1, drop: 1, deep: 1 },
    minD: { rampGap: 0.18, barn: 0.28, ridge: 0.3, drop: 0.24, deep: 0.12 },
  },
  [THEME.LAKE]: {
    surf: SURF.ICE, edge: EDGE.OPEN, width: 10.5, grade: -0.03, below: -0.7,
    hard: ['iceblock', 'iceblock', 'hut', 'rock'], soft: ['snowman', 'pile'],
    weights: { scatter: 2, holes: 2.6, floes: 2.4, pier: 2, rampGap: 2, curves: 2, slalom: 1.5, split: 1.2, rows: 1.2 },
    minD: { floes: 0.3, split: 0.4, pier: 0.32 },
  },
  [THEME.ROOF]: {
    surf: SURF.ROOF, edge: EDGE.OPEN, width: 10, grade: -0.07, below: -26,
    hard: ['chimney', 'chimney', 'vent', 'tank', 'crate'], soft: ['pile'],
    weights: { drop: 3, alley: 2.6, rampGap: 2, scatter: 3, ridge: 1.4, split: 1.5, barn: 1.1, rows: 1.6, curves: 1 },
    minD: { split: 0.5, ridge: 0.55 },
  },
  [THEME.AURORA]: {
    surf: SURF.SNOW, edge: EDGE.OPEN, width: 10.5, grade: -0.12, below: -34,
    hard: ['crystal', 'rock', 'crystal', 'lantern'], soft: ['snowman'],
    weights: { movers: 3, ridge: 2, rampGap: 2, boostJump: 1.6, scatter: 2.2, curves: 2, bowl: 1.1, drop: 1.1, slalom: 1.5, split: 1.1, crystalRun: 1.6 },
    minD: { movers: 0.66, crystalRun: 0.74, boostJump: 0.8, split: 0.72 },
  },
};

// 결승 점프의 배수 칸: 이 속도(기대 속도에 더한 값)로 뛰면 그 칸에 떨어진다
// 결승 도움닫기에서는 속도가 줄지 않는다: 패드 하나마다 +6(최대 +18), 점프대 위 금빛 패드는 한 번 더(+22까지).
// 기준 속도 vE보다 얼마나 빠르면 몇 배 칸에 닿는지: 패드 1→x2, 2→x3, 3→x4, 3+금빛→x5
export const FINALE_STEPS = [
  { mult: 2, dv: 3 },
  { mult: 3, dv: 9 },
  { mult: 4, dv: 14.5 },
  { mult: 5, dv: 19 },
];
export const GOLD_CAP = SPEED_CAP + 4;

// 점프대 끝에서 날아가 착지 높이(rel)까지 가는 가로 거리. h0: 출발 높이, vy0: 위로 속도, ground(x): 착지면 높이
export function flightTo(v, vy0, h0, ground) {
  const dt = 1 / 120;
  let x = 0, y = h0, vy = vy0;
  for (let k = 0; k < 2000; k++) {
    vy -= G * dt;
    y += vy * dt;
    x += v * dt;
    if (vy < 0 && y <= ground(x)) return x;
  }
  return x;
}
// 점프 궤적의 점들(간격 step 미터)
export function arcPoints(v, vy0, h0, ground, step) {
  const pts = [];
  const dt = 1 / 240;
  let x = 0, y = h0, vy = vy0, next = step * 0.6;
  for (let k = 0; k < 4000; k++) {
    vy -= G * dt;
    y += vy * dt;
    x += v * dt;
    if (x >= next) {
      pts.push([x, y]);
      next += step;
    }
    if (vy < 0 && y <= ground(x) + 0.6) break;
  }
  return pts;
}

class Gen {
  constructor({ seed, theme, d, base, tutorial = false }) {
    this.rng = makeRng(seed);
    this.d = d;
    this.base = base;
    this.tutorial = tutorial;
    this.segs = [];
    this.s = 0;
    this.obstacles = [];
    this.ramps = [];
    this.pads = [];
    this.sections = []; // { s, name }: 어느 구간이 어디서 시작하는지(분석·디버그)
    this.shellReq = []; // { s, u, yOff } (바닥 위) 또는 { s, u, abs: [기준 s, 높이] }
    this.fishReq = [];
    this.pearlReq = [];
    this.checkpoints = [];
    this.signs = [];
    this.pathU = 0; // 앞 구간의 안전한 길이 끝난 자리
    this.setTheme(theme);
  }
  setTheme(theme) {
    this.theme = theme;
    this.cfg = THEME_CFG[theme];
    this.cur = {
      w: this.segs.length ? this.cur.w : this.cfg.width,
      surf: this.cfg.surf, edgeL: this.cfg.edge, edgeR: this.cfg.edge, grade: this.cfg.grade, below: this.cfg.below,
    };
  }
  get heading() {
    let h = 0;
    for (const sg of this.segs) h += sg.curve || 0;
    return h;
  }
  // 기대 속도(느려진 경우를 생각한 최저 속도는 vMin)
  vAt(surf = this.cur.surf, grade = this.cur.grade) { return targetSpeed(this.base, surf, grade); }
  get vMin() { return this.vAt() * 0.72; }
  // 안전한 길이 1미터에 옆으로 움직여도 되는 양
  // 길이 옆으로 기울 수 있는 정도(미터/미터). 미끄러운 바닥에서는 늦게 꺾이므로 더 완만하게
  get mLat() { return (PLAYER.latMax * lerp(0.3, 0.5, this.d) * (0.55 + 0.45 * SURF_INFO[this.cfg.surf].grip)) / this.vAt(); }
  get cw() { return lerp(2.5, 1.4, this.d) + (this.tutorial ? 0.8 : 0); }

  seg(len, o = {}) {
    const w0 = o.w0 ?? this.cur.w;
    const w1 = o.w ?? w0;
    const sg = {
      len: Math.max(1, Math.round(len)), curve: o.curve || 0, w0, w1,
      surf: o.surf ?? this.cur.surf,
      edgeL: o.edgeL ?? o.edge ?? this.cur.edgeL, edgeR: o.edgeR ?? o.edge ?? this.cur.edgeR,
      grade: o.grade ?? this.cur.grade, bank: o.bank || 0, hole: !!o.hole, drop: o.drop || 0,
      below: o.below ?? this.cur.below, theme: this.theme, zone: o.zone ?? ZONE.OPEN, s0: this.s,
    };
    this.segs.push(sg);
    this.s += sg.len;
    this.cur.w = w1;
    return sg;
  }
  segAt(s) {
    for (let k = this.segs.length - 1; k >= 0; k--) if (s >= this.segs[k].s0) return this.segs[k];
    return this.segs[0];
  }
  hwAt(s) {
    const sg = this.segAt(s);
    return lerp(sg.w0, sg.w1, smooth(clamp((s - sg.s0) / sg.len, 0, 1))) / 2;
  }
  // 굽은 길: 방향이 한쪽으로 쌓이지 않게 가운데(0) 쪽으로 돈다
  curveAmount(max) {
    const h = this.heading;
    const dir = Math.abs(h) > 0.5 ? -Math.sign(h) : this.rng.sign();
    return dir * this.rng.range(max * 0.45, max);
  }

  obstacle(kind, s, u, extra = {}) {
    const o = { kind, s, u, ...OBST[kind], ...extra };
    this.obstacles.push(o);
    return o;
  }
  shell(s, u, yOff = 0.85) { this.shellReq.push({ s, u, yOff }); }
  shellLine(s0, s1, uFn, gap = 3.2) {
    for (let s = s0; s <= s1; s += gap) this.shell(s, uFn(s));
  }
  pad(s, u, hw = 1.35, len = 2.6) { this.pads.push({ s, u, hw, len }); }
  ramp(s0, u, hw, h, len) {
    const r = { s0, u, hw, h, len };
    this.ramps.push(r);
    return r;
  }
  sign(s, key) { this.signs.push({ s, key }); }

  // 안전한 길: 구간 [s0, s0+len]에서 1미터마다 u. 가장자리에서 margin 안쪽, 기울기는 mLat 이하.
  walk(s0, len, { margin = 1.6, hold = [10, 26], amp = 1 } = {}) {
    len = Math.ceil(len);
    const p = new Float32Array(len + 1);
    let u = this.pathU, target = u, k = 0, until = 0;
    const m = this.mLat;
    for (; k <= len; k++) {
      const s = s0 + k;
      const lim = Math.max(0, this.hwAt(s) - margin);
      if (k >= until) {
        target = this.rng.range(-lim, lim) * amp;
        until = k + this.rng.range(hold[0], hold[1]);
      }
      const step = clamp(target - u, -m, m);
      u = clamp(u + step, -lim, lim);
      p[k] = u;
    }
    this.pathU = p[len];
    return (s) => p[clamp(Math.round(s - s0), 0, len)];
  }
  // 길(들) 둘레 cw 안에는 장애물을 두지 않고 나머지를 채운다
  fill(s0, s1, paths, { kinds, gap = [7, 12], perRow = [1, 3], cw = this.cw, inset = 0.25, avoid = [] }) {
    const placed = [];
    for (let s = s0 + this.rng.range(2, 6); s < s1 - 2; s += this.rng.range(gap[0], gap[1])) {
      const n = this.rng.int(perRow[0], perRow[1]);
      for (let k = 0; k < n; k++) {
        const kind = this.rng.pick(kinds);
        const def = OBST[kind];
        const hw = this.hwAt(s);
        for (let tries = 0; tries < 10; tries++) {
          const u = this.rng.range(-hw + def.r + inset, hw - def.r - inset);
          const os = s + this.rng.range(-1.5, 1.5);
          let ok = true;
          for (const p of paths) {
            for (let q = os - def.l - 1.5; q <= os + def.l + 1.5; q += 0.5) {
              if (Math.abs(u - p(q)) < cw + def.r) { ok = false; break; }
            }
            if (!ok) break;
          }
          if (ok) for (const a of avoid) if (Math.abs(os - a.s) < a.r + def.l + 0.5 && Math.abs(u - a.u) < a.r + def.r) ok = false;
          if (ok) for (const o of placed) {
            if (Math.abs(os - o.s) < def.l + o.l + 0.6 && Math.abs(u - o.u) < def.r + o.r + 0.4) { ok = false; break; }
          }
          if (ok) {
            placed.push(this.obstacle(kind, os, u));
            break;
          }
        }
      }
    }
    return placed;
  }

  // ── 구간들 ──────────────────────────────────────────────
  calm(len = this.rng.range(24, 40), { pad = false, shells = true } = {}) {
    const s0 = this.s;
    const curve = this.rng.chance(0.4) ? this.curveAmount(0.35) : 0;
    this.seg(len, { curve, w: this.cfg.width });
    if (shells) {
      const amp = this.rng.range(0, 2.4), ph = this.rng.range(0, 6), u0 = this.pathU * 0.5;
      this.shellLine(s0 + 6, s0 + len - 4, (s) => clamp(u0 + amp * Math.sin(ph + s * 0.09), -3.5, 3.5));
    }
    if (pad) this.pad(s0 + len * 0.6, clamp(this.pathU * 0.5, -3, 3));
    this.pathU *= 0.5;
  }
  scatter(len = this.rng.range(70, 120)) {
    const s0 = this.s;
    this.seg(len, { curve: this.rng.chance(0.5) ? this.curveAmount(0.5) : 0, w: this.cfg.width + this.rng.range(-1, 1.5) });
    const path = this.walk(s0, len);
    const paths = [path];
    const avoid = [];
    if (this.wantPearl && len > 70) {
      paths.push(this.pearlDetour(s0, len, path));
      const p = this.pearlReq.at(-1);
      avoid.push({ s: p.s, u: p.u, r: 2.4 });
    }
    this.fill(s0, s0 + len, paths, { kinds: this.kindsMix(), gap: [lerp(10, 5.5, this.d), lerp(14, 8, this.d)], perRow: [1, this.d > 0.5 ? 3 : 2], avoid });
    this.shellLine(s0 + 4, s0 + len - 4, path, 4);
  }
  rows(len = this.rng.range(60, 100)) {
    const s0 = this.s;
    this.seg(len, { w: this.cfg.width });
    const kinds = this.kindsMix(0.5);
    let s = s0 + 10, c = this.pathU;
    const pts = [[s0, c]];
    const gapW = lerp(4.6, 2.9, this.d) + (this.tutorial ? 1.2 : 0);
    while (s < s0 + len - 6) {
      const hw = this.hwAt(s);
      const lim = hw - gapW / 2 - 0.3;
      const next = this.rng.range(-lim, lim);
      const need = Math.abs(next - c) / (this.mLat * 0.9) + lerp(9, 6, this.d);
      if (s + need > s0 + len - 4) break;
      s += need;
      c = next;
      pts.push([s, c]);
      // 한 줄: 틈 [c-gapW/2, c+gapW/2]만 비우고 채운다
      for (let u = -hw + 0.9; u < hw - 0.5; u += this.rng.range(1.9, 2.6)) {
        if (Math.abs(u - c) < gapW / 2 + 0.9) continue;
        this.obstacle(this.rng.pick(kinds), s, u);
      }
      this.shell(s, c);
      this.shell(s - 3, c);
    }
    const path = (q) => {
      for (let k = 1; k < pts.length; k++) {
        if (q <= pts[k][0]) {
          const [sa, ua] = pts[k - 1], [sb, ub] = pts[k];
          return lerp(ua, ub, clamp((q - sa) / Math.max(1, sb - sa - 4), 0, 1));
        }
      }
      return pts[pts.length - 1][1];
    };
    this.pathU = c;
    return path;
  }
  slalom(len = this.rng.range(70, 110)) {
    const s0 = this.s;
    this.seg(len, { w: this.cfg.width, curve: this.rng.chance(0.3) ? this.curveAmount(0.4) : 0 });
    const hw = this.cfg.width / 2;
    const amp = Math.min(hw - 2, lerp(2.2, 3.6, this.d));
    const wl = Math.max(26, (4 * amp) / (this.mLat * 0.85));
    const ph = Math.asin(clamp(this.pathU / amp, -1, 1));
    const path = (s) => amp * Math.sin(ph + ((s - s0) / wl) * Math.PI * 2);
    const kinds = this.kindsMix(0.3);
    for (let s = s0 + wl * 0.25; s < s0 + len - 4; s += wl / 2) {
      const u = path(s);
      const side = -Math.sign(u) || 1;
      // 길의 반대편 바깥쪽 가까이에 하나, 쉬운 단계에는 안쪽에 하나 더
      this.obstacle(this.rng.pick(kinds), s, u + side * (this.cw + 1.2));
      if (this.d > 0.35) this.obstacle(this.rng.pick(kinds), s, clamp(u - side * (this.cw + 1.1), -hw + 0.8, hw - 0.8));
    }
    this.shellLine(s0 + 4, s0 + len - 4, path, 3.4);
    this.pathU = path(s0 + len);
  }
  curves(len = this.rng.range(90, 140)) {
    const s0 = this.s;
    const a = this.curveAmount(lerp(0.6, 1.0, this.d));
    this.seg(len / 2, { curve: a, w: this.cfg.width });
    this.seg(len / 2, { curve: -a * this.rng.range(0.6, 1.1) });
    const path = this.walk(s0, Math.round(len), { hold: [14, 30] });
    this.fill(s0, s0 + len, [path], { kinds: this.kindsMix(), gap: [lerp(12, 7, this.d), lerp(18, 11, this.d)], perRow: [1, 2] });
    this.shellLine(s0 + 4, s0 + len - 4, path, 4.5);
  }
  // 점프대 + 날아서 넘는 통나무
  rampLogs() {
    this.calm(14, { shells: false });
    const s0 = this.s;
    const hw = this.cfg.width / 2;
    const h = lerp(1.5, 2.2, this.d), len = 7;
    const r = this.ramp(s0 + 2, 0, hw, h, len);
    this.seg(len + 4, { w: this.cfg.width, grade: this.cur.grade * 0.3 });
    const lip = r.s0 + r.len;
    const v = this.vAt() * 0.85;
    const dist = flightTo(v, v * rampLipSlope(r), h, (x) => this.cur.grade * x);
    this.seg(Math.max(Math.ceil(dist) + 20, this.landing(r, 0, 0)));
    this.arc(lip, 0, this.vAt(), r, (x) => this.cur.grade * x);
    // 통나무는 낮게 날아도 넘도록 비행 거리의 앞쪽 절반 안에
    const n = this.d > 0.3 ? 2 : 1;
    for (let k = 0; k < n; k++) this.obstacle('log', lip + dist * (0.25 + 0.25 * k), 0, { r: hw + 0.2 });
    this.pathU = 0;
  }
  // 점프대 + 구멍(물, 낭떠러지, 골목). 점프대가 좁으면 정확히 올라야 한다
  rampGap({ boost = false } = {}) {
    const hw = this.cfg.width / 2;
    const narrow = this.d > 0.45 && !this.tutorial;
    const rhw = narrow ? lerp(3.4, 2.2, this.d) : hw;
    const c = narrow ? clamp(this.pathU + this.rng.range(-2.5, 2.5), -hw + rhw + 0.3, hw - rhw - 0.3) : 0;
    const lead = narrow ? Math.max(22, Math.abs(c - this.pathU) / (this.mLat * 0.8) + 10) : 16;
    const s0 = this.s;
    this.seg(lead, { w: this.cfg.width, curve: 0 });
    this.shellLine(s0 + 3, s0 + lead - 2, (s) => lerp(this.pathU, c, clamp((s - s0) / (lead - 8), 0, 1)), 3);
    if (boost) this.pad(s0 + lead - 9, c, Math.min(rhw, 1.6), 3);
    const h = lerp(1.7, 2.5, this.d), len = 8;
    const r = this.ramp(this.s, c, rhw, h, len);
    this.seg(len, { grade: 0 });
    const lip = this.s;
    const drop = this.theme === THEME.ROOF ? this.rng.range(1, 3) : this.theme === THEME.LAKE ? 0 : this.rng.range(0, 2);
    const v = this.vMin + (boost ? PAD_KICK * 0.6 : 0);
    const reach = flightTo(v, v * rampLipSlope(r), h, () => -drop);
    const gapLen = Math.max(4, Math.round(Math.min(reach * lerp(0.55, 0.78, this.d), boost ? 30 : 18)));
    this.seg(gapLen, { hole: true, grade: 0 });
    this.seg(this.landing(r, drop, gapLen), { drop, grade: this.cfg.grade * 0.5 });
    this.arc(lip, c, this.vAt() + (boost ? PAD_BOOST * 0.5 : 0), r, (x) => (x < gapLen ? -99 : -drop));
    if (this.wantPearl && boost) this.pearlArc(lip, c, r, drop, gapLen);
    this.pathU = c;
  }
  // 가속 줄 + 큰 점프(가속 없이는 못 넘는 넓은 구멍)
  boostJump() {
    const s0 = this.s;
    this.seg(30, { w: this.cfg.width, curve: 0 });
    for (let k = 0; k < 2; k++) for (let u = -3; u <= 3; u += 3) this.pad(s0 + 8 + k * 11, u, 1.4, 3);
    this.shellLine(s0 + 4, s0 + 28, () => 0, 3);
    const h = 2.8, len = 9;
    const r = this.ramp(this.s, 0, this.cfg.width / 2, h, len);
    this.seg(len, { grade: 0 });
    const lip = this.s;
    const v = this.vAt() + PAD_KICK; // 패드를 하나라도 밟으면
    const reach = flightTo(v, v * rampLipSlope(r), h, () => -2);
    const gapLen = Math.round(Math.min(reach * 0.72, 34));
    this.seg(gapLen, { hole: true, grade: 0 });
    this.seg(this.landing(r, 2, gapLen), { drop: 2, grade: this.cfg.grade * 0.5 });
    this.arc(lip, 0, v + 3, r, (x) => (x < gapLen ? -99 : -2));
    if (this.wantPearl) this.pearlArc(lip, 0, r, 2, gapLen, 6);
    this.pathU = 0;
  }
  // 뚝 떨어지는 턱(지붕에서 아래 지붕으로)
  drop() {
    const s0 = this.s;
    this.seg(12, { w: this.cfg.width, curve: 0 });
    this.shellLine(s0 + 2, s0 + 10, () => this.pathU, 3);
    const D = this.rng.range(2.2, lerp(3.5, 5.5, this.d));
    const lip = this.s;
    this.seg(Math.max(28, Math.ceil((this.vAt() + SPEED_CAP + 2) * Math.sqrt((2 * D) / G)) + 8), { drop: D });
    const v = this.vAt();
    const pts = arcPoints(v, 0, D, () => 0, 3.2);
    for (const [x, y] of pts) this.shellReq.push({ s: lip + x, u: this.pathU, abs: [lip - 1, y - D + 0.6] });
    if (this.d > 0.4) this.fill(lip + 16, lip + 28, [() => this.pathU], { kinds: this.cfg.hard, gap: [8, 12], perRow: [1, 2] });
  }
  // 지붕 사이 골목: 점프대 없이 속도로 넘는다(아래 지붕이 낮다)
  alley() {
    const s0 = this.s;
    this.seg(14, { w: this.cfg.width, curve: 0 });
    this.shellLine(s0 + 2, s0 + 12, () => this.pathU, 3);
    const D = this.rng.range(2.5, 4.5);
    const v = this.vMin;
    const reach = v * Math.sqrt((2 * (D + 0.3)) / G);
    const gapLen = Math.max(3, Math.round(reach * lerp(0.5, 0.75, this.d)));
    const lip = this.s;
    this.seg(gapLen, { hole: true, grade: 0 });
    this.seg(Math.max(24, Math.ceil((this.vAt() + SPEED_CAP + 2) * Math.sqrt((2 * D) / G)) - gapLen + 8), { drop: D });
    const pts = arcPoints(this.vAt(), 0, D, (x) => (x < gapLen ? -99 : 0), 3);
    for (const [x, y] of pts) this.shellReq.push({ s: lip + x, u: this.pathU, abs: [lip - 1, y - D + 0.6] });
  }
  // 얼음 구멍: 빠지면 풍덩
  holes(len = this.rng.range(70, 110)) {
    const s0 = this.s;
    this.seg(len, { w: this.cfg.width + 1, curve: this.rng.chance(0.4) ? this.curveAmount(0.4) : 0 });
    const path = this.walk(s0, Math.round(len));
    this.fill(s0, s0 + len, [path], { kinds: ['hole', 'hole', 'hole', ...this.cfg.hard.slice(0, 1)], gap: [lerp(9, 5.5, this.d), lerp(13, 8, this.d)], perRow: [1, this.d > 0.45 ? 3 : 2] });
    this.shellLine(s0 + 4, s0 + len - 4, path, 4);
  }
  // 유빙 징검다리: 좁은 물길을 속도로 건넌다
  floes() {
    const n = this.rng.int(3, 5);
    for (let k = 0; k < n; k++) {
      const s0 = this.s;
      const w = this.rng.range(lerp(9, 6, this.d), 10);
      const len = this.rng.range(14, 24);
      this.seg(len, { w, w0: w, edge: EDGE.OPEN, surf: this.rng.chance(0.5) ? SURF.SNOW : SURF.ICE, grade: -0.02 });
      this.shellLine(s0 + 3, s0 + len - 3, () => clamp(this.pathU, -w / 2 + 1.5, w / 2 - 1.5), 3.5);
      this.pathU = clamp(this.pathU, -w / 2 + 1.6, w / 2 - 1.6);
      if (k < n - 1) this.seg(Math.round(this.rng.range(1.4, lerp(2, 2.8, this.d))), { hole: true, grade: 0 });
    }
    this.seg(8, { w: this.cfg.width });
  }
  // 좁은 길(능선, 부두): 가장자리가 열려 있다
  ridge({ surf, zone } = {}) {
    const s0 = this.s;
    const wn = lerp(6.4, 4.5, this.d);
    const len = this.rng.range(50, 90);
    this.seg(14, { w: wn, edge: EDGE.OPEN, surf });
    const curve = this.d > 0.5 ? this.curveAmount(0.45) : 0;
    this.seg(len, { curve, edge: EDGE.OPEN, surf, zone });
    const pearlS = this.wantPearl ? s0 + 14 + len * 0.5 : -999;
    if (this.d > 0.45) {
      // 한쪽에 하나씩: 반대쪽으로 비켜 간다(진주 둘레 14미터는 비운다)
      for (let s = s0 + 30; s < s0 + len; s += this.rng.range(26, 36)) {
        if (Math.abs(s - pearlS) < 14) continue;
        const side = this.rng.sign();
        this.obstacle(this.rng.pick(this.cfg.hard.filter((k) => OBST[k].r <= 0.8)) || 'vent', s, side * (wn / 2 - 0.85));
        this.shell(s, -side * (wn / 2 - 1.5));
      }
    } else this.shellLine(s0 + 6, s0 + 14 + len - 4, () => 0, 3.5);
    if (this.wantPearl) {
      const side = this.rng.sign();
      this.pearlReq.push({ s: pearlS, u: side * (wn / 2 - 0.35), yOff: 0.8 });
      this.wantPearl = false;
    }
    this.seg(14, { w: this.cfg.width, edge: this.cfg.edge });
    this.pathU = 0;
  }
  pier() { this.ridge({ surf: SURF.WOOD, zone: ZONE.BRIDGE }); }
  // 골짜기: 가장자리가 솟아 벽을 타고 돈다
  bowl(len = this.rng.range(80, 120)) {
    const s0 = this.s;
    this.seg(len, { w: this.cfg.width + 2, bank: 2.8, edge: EDGE.WALL, curve: this.curveAmount(0.5) });
    const hw = (this.cfg.width + 2) / 2;
    for (let s = s0 + 14; s < s0 + len - 8; s += this.rng.range(lerp(20, 12, this.d), lerp(26, 16, this.d))) {
      this.obstacle(this.rng.pick(['rock', 'snowman', 'rock']), s, this.rng.range(-0.8, 0.8));
      const side = this.rng.sign();
      this.shell(s, side * (hw - 1.6), 0.9);
      this.shell(s - 3, side * (hw - 2), 0.9);
    }
    this.pathU = 0;
  }
  // 헛간(지붕 마을에서는 큰 다락): 나무 바닥, 양옆 벽, 건초와 상자
  barn(len = this.rng.range(50, 80)) {
    const s0 = this.s;
    this.seg(6, { w: 9, edge: EDGE.WALL, curve: 0 });
    this.seg(len, { w: 9, surf: SURF.WOOD, edge: EDGE.WALL, zone: ZONE.BARN, grade: -0.02, curve: 0 });
    this.seg(6, { w: this.cfg.width, edge: this.cfg.edge });
    const path = this.walk(s0 + 6, Math.round(len), { margin: 1.4 });
    this.fill(s0 + 10, s0 + 6 + len - 4, [path], { kinds: ['crate', 'hay', 'hay', 'crate'], gap: [lerp(8, 5, this.d), lerp(11, 7, this.d)], perRow: [1, 2] });
    this.shellLine(s0 + 8, s0 + len, path, 3);
  }
  // 깊은 눈: 느려지는 눈더미 길(가운데는 다져진 길)
  deep(len = this.rng.range(60, 90)) {
    const s0 = this.s;
    this.seg(len, { w: this.cfg.width, surf: SURF.DEEP, curve: this.rng.chance(0.5) ? this.curveAmount(0.4) : 0 });
    const path = this.walk(s0, Math.round(len), { hold: [16, 30] });
    for (let s = s0 + 8; s < s0 + len - 6; s += 14) this.pad(s, path(s), 1.3, 2.6);
    this.fill(s0, s0 + len, [path], { kinds: ['snowman', ...this.cfg.hard.slice(0, 2)], gap: [10, 15], perRow: [1, 2] });
    this.shellLine(s0 + 4, s0 + len - 4, path, 4);
  }
  // 두 갈래: 가운데 벽, 한쪽은 장애물과 진주, 한쪽은 가속 패드
  split(len = this.rng.range(60, 90)) {
    const s0 = this.s;
    const w = Math.max(12, this.cfg.width + 2);
    this.seg(12, { w, curve: 0 });
    this.seg(len, { w, curve: 0 });
    this.seg(10, { w: this.cfg.width });
    const mid = s0 + 12 + len / 2;
    this.obstacle('divider', mid, 0, { l: len / 2 });
    const hard = this.rng.sign(), lane = w / 4 + 0.3;
    const hardPath = this.walk(s0 + 12, Math.round(len), {});
    const path = (s) => hard * lane + clamp(hardPath(s) * 0.35, -lane + 1.5, lane - 1.5);
    this.fill(s0 + 14, s0 + 12 + len, [path, (s) => -hard * lane], {
      kinds: this.cfg.hard, gap: [6, 9], perRow: [1, 2], cw: this.cw * 0.9,
      avoid: [{ s: mid, u: 0, r: 1.1 + 0 }],
    }).forEach((o) => { if (Math.sign(o.u) !== hard || Math.abs(o.u) < 1.5) this.obstacles.splice(this.obstacles.indexOf(o), 1); });
    this.shellLine(s0 + 16, s0 + 10 + len, path, 3);
    this.pad(s0 + 12 + len * 0.3, -hard * lane, 1.4);
    this.pad(s0 + 12 + len * 0.7, -hard * lane, 1.4);
    if (this.wantPearl) {
      this.pearlReq.push({ s: s0 + 12 + len * 0.62, u: path(s0 + 12 + len * 0.62), yOff: 0.9 });
      this.wantPearl = false;
    }
    this.pathU = -hard * lane * 0.5;
  }
  // 굴러다니는 커다란 눈덩이
  movers() {
    const n = this.rng.int(2, lerp(3, 5, this.d));
    const s0 = this.s;
    const w = this.cfg.width + 1;
    const len = n * 30 + 20;
    this.seg(len, { w, edge: EDGE.WALL, curve: 0 });
    for (let k = 0; k < n; k++) {
      const s = s0 + 22 + k * 30;
      const amp = w / 2 - 1.6;
      this.obstacle('snowball', s, 0, { mover: { amp, period: this.rng.range(lerp(5.4, 4.0, this.d), lerp(6.2, 4.8, this.d)), phase: this.rng.range(0, Math.PI * 2) } });
      this.shell(s - 8, 0);
      this.shell(s + 8, 0);
    }
    this.pathU = 0;
  }
  // 수정 길: 빛나는 수정 바닥(덜 미끄럽고 빠르다) 사이 수정 기둥
  crystalRun(len = this.rng.range(70, 110)) {
    const s0 = this.s;
    this.seg(len, { surf: SURF.CRYSTAL, curve: this.rng.chance(0.5) ? this.curveAmount(0.5) : 0, w: this.cfg.width });
    const path = this.walk(s0, Math.round(len));
    this.fill(s0, s0 + len, [path], { kinds: ['crystal', 'crystal', 'lantern'], gap: [lerp(9, 5.5, this.d), lerp(12, 8, this.d)], perRow: [1, 2] });
    this.shellLine(s0 + 4, s0 + len - 4, path, 3.5);
  }

  // 착지 구간 길이: 아주 빠르게(가속·신바람) 날아도 다음 장애물 전에 내려앉게
  landing(r, drop, gapLen) {
    const v = this.vAt() + SPEED_CAP + 2;
    const far = flightTo(v, v * rampLipSlope(r), r.h, () => -drop);
    return Math.max(24, Math.ceil(far - gapLen + 8));
  }
  // ── 줍는 것들 ───────────────────────────────────────────
  // 점프 궤적을 따라 조개를 띄운다(기준 높이: 점프대 시작 바닥)
  arc(lip, u, v, r, ground) {
    const pts = arcPoints(v, v * rampLipSlope(r), r.h, ground, 3.3);
    for (const [x, y] of pts.slice(0, 9)) this.shellReq.push({ s: lip + x, u, abs: [r.s0, y + 0.6] });
  }
  // 가속을 받아 높이 날아야만 닿는 진주
  pearlArc(lip, u, r, drop, gapLen, extra = 0) {
    // 느리게 뛰든 가속해서 뛰든 같은 줄로만 오르면 닿는 높이: 두 궤적의 간격이 1.9미터 안인 가장 먼 곳
    const slope = rampLipSlope(r);
    const vt0 = targetSpeed(this.base, this.cfg.surf, 0);
    const lo = Math.max(8, this.vAt() - 1 + extra), hi = Math.min(PLAYER.vMax, vt0 + SPEED_CAP + 2);
    const yAt = (x, v) => r.h + slope * x - (G * x * x) / (2 * v * v);
    let bx = 1;
    for (let x = 1; x <= gapLen * 0.7; x += 0.25) if (yAt(x, hi) - yAt(x, lo) <= 1.9) bx = x;
    const y = (yAt(bx, lo) + yAt(bx, hi)) / 2 + 0.5;
    this.pearlReq.push({ s: lip + bx, u, abs: [r.s0, y] });
    this.wantPearl = false;
  }

  // 안전한 길에서 옆으로 빠졌다 돌아오는 좁은 샛길 끝의 진주
  pearlDetour(s0, len, path) {
    const sp = s0 + len * this.rng.range(0.45, 0.7);
    const hw = this.hwAt(sp);
    const pu = path(sp);
    const off = (pu > 0 ? -1 : 1) * 3.2;
    const target = clamp(pu + off, -hw + 1.3, hw - 1.3);
    const span = Math.abs(target - pu) / (this.mLat * 0.6) + 6;
    this.pearlReq.push({ s: sp, u: target, yOff: 0.9 });
    this.wantPearl = false;
    return (s) => {
      const t = 1 - clamp(Math.abs(s - sp) / span, 0, 1);
      return lerp(path(s), target, smooth(t));
    };
  }
  kindsMix(softShare = 0.25) {
    const out = [...this.cfg.hard];
    const nSoft = Math.round((out.length * softShare) / (1 - softShare));
    for (let k = 0; k < nSoft; k++) out.push(this.rng.pick(this.cfg.soft));
    return out;
  }
  checkpoint() {
    this.calm(18, { shells: false });
    this.checkpoints.push({ s: this.s - 10, u: 0 });
  }
  fishHere() {
    this.calm(20, { shells: false });
    this.fishReq.push({ s: this.s - 10, u: clamp(this.pathU, -2, 2), yOff: 1.0 });
  }

  start() {
    this.seg(36, { w: this.cfg.width, grade: -0.04, zone: ZONE.START, edge: EDGE.WALL });
    this.checkpoints.push({ s: 8, u: 0 });
    this.pathU = 0;
  }
  // 결승: 가속 패드 셋 → 큰 점프대 → 배수 칸 → 결승 문
  finale() {
    const s0 = this.s;
    this.seg(96, { w: 11, edge: EDGE.WALL, curve: 0, grade: -0.08, zone: ZONE.RUNUP });
    const lanes = [-2.8, 2.6, -0.4];
    const rock = this.cfg.hard.find((k2) => OBST[k2].r <= 1) || 'rock';
    lanes.forEach((u, k) => {
      const s = s0 + 22 + k * 24;
      this.pad(s, u, lerp(1.45, 1.05, this.d), 3);
      this.shell(s - 6, u);
      this.shell(s - 3, u);
      // 어려운 단계: 패드를 밟고 그 줄에 오래 머물면 부딪히는 바위(곧장 다음 패드로 가면 넉넉히 비켜 간다)
      if (this.d > 0.4 && k < lanes.length - 1) this.obstacle(rock, s + 12, (u + lanes[k + 1]) / 2 + Math.sign(u - lanes[k + 1]) * 2.6);
    });
    const h = 3.4, len = 12;
    const r = this.ramp(this.s, 0, 5.5, h, len);
    r.finale = true;
    this.seg(len, { grade: 0, zone: ZONE.RUNUP });
    // 금빛 패드: 점프대 위 좁은 칸(마지막 패드 줄에서 조금 비켜 있다)
    const gu = clamp(lanes[2] + this.rng.sign() * this.rng.range(1.2, 2.6), -3.6, 3.6);
    this.pads.push({ s: r.s0 + 4, u: gu, hw: lerp(1.0, 0.75, this.d), len: 2.4, gold: true });
    this.shell(r.s0 - 4, gu);
    this.shell(r.s0 - 1, gu);
    const lip = this.s;
    const ground = (x) => -1.5 - 0.02 * x;
    const vE = this.vAt(SURF.SNOW, -0.08);
    const zones = [];
    let from = 0;
    let mult = 1;
    for (const step of FINALE_STEPS) {
      const v = vE + step.dv;
      const at = flightTo(v, v * rampLipSlope(r), h, ground);
      zones.push({ s0: lip + from, s1: lip + at, mult });
      from = at;
      mult = step.mult;
    }
    zones.push({ s0: lip + from, s1: lip + from + 16, mult });
    const total = Math.ceil(from + 16);
    this.seg(total + 10, { drop: 1.5, grade: -0.02, w: 12, edge: EDGE.WALL, zone: ZONE.FINISH });
    const arch = lip + total + 6;
    this.seg(60, { grade: -0.01, zone: ZONE.FINISH });
    this.finish = { lip, zones, arch, end: this.s };
  }
}

// 스테이지 하나를 짠다. def: { seed, theme, d, base, length, mix, tutorial }
export function buildStage(def) {
  const g = new Gen(def);
  g.start();
  if (def.tutorial) tutorial(g);
  else {
    const target = def.length;
    const cps = [target * 0.34, target * 0.67];
    let fishAt = target * g.rng.range(0.4, 0.6);
    const pearlAt = [target * 0.18, target * 0.5, target * 0.75];
    let last = '';
    while (g.s < target) {
      if (cps.length && g.s >= cps[0]) { cps.shift(); g.checkpoint(); continue; }
      if (fishAt && g.s >= fishAt) { fishAt = 0; g.fishHere(); continue; }
      if (pearlAt.length && g.s >= pearlAt[0]) { pearlAt.shift(); g.wantPearl = true; }
      const name = pickPattern(g, def.mix, last);
      const first = !last;
      last = name;
      g.sections.push({ s: g.s, name });
      // 첫 구간은 한 단계 쉽게(몸을 푼다)
      const dKeep = g.d;
      if (first) g.d = Math.max(0, g.d - 0.15);
      if (name === 'rampGap') g.rampGap({ boost: g.wantPearl || g.rng.chance(0.3) });
      else g[name]();
      g.d = dKeep;
      if (g.rng.chance(lerp(0.75, 0.35, g.d))) g.calm(g.rng.range(16, 30), { pad: g.rng.chance(0.3) });
    }
    // 진주가 셋이 안 되면 마지막에 길가 진주
    while (g.pearlReq.length < 3) {
      g.wantPearl = true;
      if (g.cfg.weights.ridge) g.ridge(); else g.scatter(90);
    }
  }
  g.calm(20, { shells: false });
  g.finale();
  return finalize(g, def);
}

// 끝없는 비탈: 테마를 돌며 점점 어려워지는 긴 길(끝에 결승 없음)
export function buildEndless(seed, length = 9000) {
  const themes = [THEME.HILL, THEME.LAKE, THEME.ROOF, THEME.AURORA];
  const g = new Gen({ seed, theme: THEME.HILL, d: 0.15, base: 17 });
  g.start();
  let k = 0;
  let next = 650;
  let last = '';
  while (g.s < length) {
    const t = g.s / length;
    g.d = clamp(0.12 + t * 1.3, 0, 1);
    g.base = 16.5 + Math.min(9, g.s / 600);
    if (g.s > next) {
      k = (k + 1) % themes.length;
      next += 700;
      g.calm(30, { shells: false });
      g.setTheme(themes[k]);
      g.calm(20, { shells: true });
      g.checkpoints.push({ s: g.s - 8, u: 0 });
      continue;
    }
    const name = pickPattern(g, null, last);
    last = name;
    g[name]();
    if (g.rng.chance(0.18)) { g.fishHere(); continue; }
    if (g.rng.chance(lerp(0.6, 0.3, g.d))) g.calm(g.rng.range(14, 26), { pad: g.rng.chance(0.35) });
    if (g.s > (g.checkpoints.at(-1)?.s ?? 0) + 260) g.checkpoint();
  }
  g.calm(40);
  return finalize(g, { endless: true, theme: THEME.HILL, base: 17 });
}

function pickPattern(g, mix, last) {
  const w = { ...g.cfg.weights, ...(mix || {}) };
  const minD = g.cfg.minD || {};
  const names = Object.keys(w).filter((n) => w[n] > 0 && n !== last && g.d >= (minD[n] ?? 0));
  let sum = 0;
  for (const n of names) sum += w[n];
  let r = g.rng.next() * sum;
  for (const n of names) {
    r -= w[n];
    if (r <= 0) return n;
  }
  return names[0];
}

// 1-1: 하나씩 배우는 첫 스테이지(손으로 짠 순서)
function tutorial(g) {
  g.calm(30);
  g.sign(36, 'steer');
  g.slalom(80);
  g.calm(24, { pad: true });
  g.sign(g.s - 18, 'pad');
  g.sign(g.s + 4, 'flip');
  g.rampLogs();
  g.checkpoint();
  g.sign(g.s + 2, 'soft');
  {
    const s0 = g.s;
    g.seg(60, { w: g.cfg.width });
    for (let k = 0; k < 4; k++) g.obstacle('snowman', s0 + 14 + k * 12, (k % 2 ? 1 : -1) * 1.5);
    g.shellLine(s0 + 6, s0 + 56, (s) => 3.4 * Math.sin((s - s0) * 0.1), 3);
    g.pathU = 0;
  }
  g.wantPearl = true;
  g.scatter(90);
  g.fishHere();
  g.sign(g.s - 14, 'fish');
  g.rows(80);
  g.checkpoint();
  g.wantPearl = true;
  g.rampGap({ boost: true });
  g.sign(g.s - 60, 'gap');
  g.calm(30, { pad: true });
  g.wantPearl = true;
  g.scatter(80);
}

function finalize(g, def) {
  const c = sampleCourse(g.segs);
  c.obstacles = g.obstacles.filter((o) => o.s < c.length - 2);
  c.ramps = g.ramps;
  c.pads = g.pads;
  c.checkpoints = g.checkpoints;
  c.signs = g.signs;
  c.finish = g.finish;
  c.sections = g.sections;
  c.base = def.base;
  c.endless = !!def.endless;
  // 줍는 것의 높이: 바닥 위(yOff) 또는 기준 바닥에서 잰 높이(abs)
  const place = (q) => {
    const y = q.abs ? c.elevAt(q.abs[0]) + q.abs[1] : (c.groundAt(q.s, q.u) ?? c.elevAt(q.s)) + q.yOff;
    return { s: q.s, u: q.u, y };
  };
  // 장애물과 겹친 조개는 뺀다
  const clear = (q) => !c.obstacles.some((o) => !o.mover && Math.abs(q.s - o.s) < o.l + 0.6 && Math.abs(q.u - o.u) < o.r + 0.5);
  c.shells = g.shellReq.filter((q) => q.s < c.length - 2 && (q.abs || clear(q))).map(place);
  c.fish = g.fishReq.map(place);
  c.pearls = g.pearlReq.slice(0, 3).map(place);
  // 진주 둘레는 장애물을 치운다
  c.obstacles = c.obstacles.filter((o) => o.mover || o.kind === 'divider' || !c.pearls.some((p) => Math.abs(p.s - o.s) < o.l + 1.2 && Math.abs(p.u - o.u) < o.r + 1.1));
  return c.index();
}

export { Gen };
