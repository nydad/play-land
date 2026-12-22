// 놀이기구가 달리는 길. 화면도 three도 모르는 순수한 셈이라 node에서 그대로 검사한다(tests/track.mjs).
//   Path        점 몇 개를 매끈하게 이어 '길이 s → 자리·방향'으로 읽는 길. 이동 놀이기구(RailRide)와 롤러코스터가 같이 쓴다
//   Drawer      눈밭에 길을 그리는 손: 스틱 방향으로 도는 몸, 눈밭 가장자리, 끝에서 역으로 돌아오는 마지막 굽이
//   buildTrack  그린 선 → 닫힌 매끈한 궤도(높이·기울기·기둥). 제 길과 만나면 나중에 지난 쪽이 한 층 위로 넘어간다

export const FIELD = { x0: -9, x1: 26, z0: 36, z1: 52 };
// 역: 눈밭 북쪽 가장자리. 열차는 동쪽(+x)으로 떠나 서쪽에서 돌아온다. half: 곧게 두는 길이의 절반
export const STATION = { x: 2.5, z: 36.6, half: 3 };
export const TRACK = {
  speed: 7, // 그리는 빠르기(칸/초)
  time: 14, // 그리는 시간(초). 마지막 home초는 저절로 역으로 돌아온다
  home: 2.4,
  turn: 2.5, // 도는 빠르기(라디안/초)
  step: 1.6, // 저장하는 점 사이
  base: 1.25,
  hill: 1.8,
  hillHalf: 4.2,
  over: 3.3, // 겹치는 곳에서 위층이 뜨는 높이. 은비 등에 앉은 손님 머리가 아래로 지나간다
  wide: 1.5, // 두 길이 이보다 가까우면 겹친 것으로 본다
  slope: 0.5,
  top: 10.5,
  minR: 1.9,
  minLen: 60,
  minArea: 60,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrapPi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// 궤도가 놓일 수 있는 안쪽 사각형
const IN = { x0: FIELD.x0 + 0.8, x1: FIELD.x1 - 0.8, z0: STATION.z, z1: FIELD.z1 - 0.8 };
// 떠난 뒤에는 이 줄 북쪽으로 올라오지 않는다: 역 지붕과 승강장 위로 다른 굽이가 지나가지 않게
const YARD = 39.4;
// 도는 몸의 반지름
const R = TRACK.speed / TRACK.turn;

// ───────────── 길 ─────────────
// 점 [x, y, z]들을 캣멀롬(구심형: 점 사이가 들쭉날쭉해도 꼬이지 않는다)으로 잇고 ds 간격으로 고르게 다시 찍는다
export class Path {
  constructor(pts, { closed = false, ds = 0.25 } = {}) {
    this.closed = closed;
    const n = pts.length;
    const P = (i) => (closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]);
    const raw = [];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      const gap = (a, b) => Math.max(1e-3, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])));
      const t1 = gap(p0, p1);
      const t2 = t1 + gap(p1, p2);
      const t3 = t2 + gap(p2, p3);
      const cuts = Math.max(2, Math.ceil(((t2 - t1) * (t2 - t1)) / (ds * 0.6)));
      for (let k = 0; k < cuts; k++) {
        const t = t1 + ((t2 - t1) * k) / cuts;
        const q = [0, 0, 0];
        for (let c = 0; c < 3; c++) {
          const a1 = p0[c] + ((p1[c] - p0[c]) * t) / t1;
          const a2 = p1[c] + ((p2[c] - p1[c]) * (t - t1)) / (t2 - t1);
          const a3 = p2[c] + ((p3[c] - p2[c]) * (t - t2)) / (t3 - t2);
          const b1 = a1 + ((a2 - a1) * t) / t2;
          const b2 = a2 + ((a3 - a2) * (t - t1)) / (t3 - t1);
          q[c] = b1 + ((b2 - b1) * (t - t1)) / (t2 - t1);
        }
        raw.push(q);
      }
    }
    raw.push(closed ? raw[0] : P(n - 1));
    const at = [0];
    for (let i = 1; i < raw.length; i++) at.push(at[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1], raw[i][2] - raw[i - 1][2]));
    this.length = at[at.length - 1];
    this.n = Math.max(4, Math.round(this.length / ds));
    this.ds = this.length / this.n;
    // 닫힌 길은 칸 n이 칸 0과 같다. 읽기 쉽게 하나 더 찍는다
    this.p = new Float32Array((this.n + 1) * 3);
    for (let i = 0, j = 1; i <= this.n; i++) {
      const s = i * this.ds;
      while (j < at.length - 1 && at[j] < s) j++;
      const k = clamp((s - at[j - 1]) / Math.max(1e-6, at[j] - at[j - 1]), 0, 1);
      for (let c = 0; c < 3; c++) this.p[i * 3 + c] = raw[j - 1][c] + (raw[j][c] - raw[j - 1][c]) * k;
    }
  }

  // 길이 s의 자리를 out{x,y,z}에 쓴다. 닫힌 길은 돌고, 열린 길은 양 끝에 머문다
  at(s, out) {
    const u = this.closed ? (((s % this.length) + this.length) % this.length) / this.ds : clamp(s, 0, this.length) / this.ds;
    const i = Math.min(this.n - 1, Math.floor(u));
    const k = u - i;
    const p = this.p;
    const o = i * 3;
    out.x = p[o] + (p[o + 3] - p[o]) * k;
    out.y = p[o + 1] + (p[o + 4] - p[o + 1]) * k;
    out.z = p[o + 2] + (p[o + 5] - p[o + 2]) * k;
    return out;
  }

  // 길이 s의 방향(길이 1). 칸마다 툭툭 꺾이지 않게 앞뒤 h만큼 떨어진 두 자리로 잰다
  dir(s, out, h = 0.35) {
    this.at(s - h, _a);
    this.at(s + h, out);
    const x = out.x - _a.x;
    const y = out.y - _a.y;
    const z = out.z - _a.z;
    const l = Math.hypot(x, y, z) || 1;
    out.x = x / l;
    out.y = y / l;
    out.z = z / l;
    return out;
  }

  // 땅에 눕힌 굽이(왼쪽으로 돌면 +). 기울기와 카메라가 쓴다
  bend(s, h = 0.9) {
    this.dir(s - h, _b);
    const a = Math.atan2(_b.x, _b.z);
    this.dir(s + h, _b);
    return wrapPi(Math.atan2(_b.x, _b.z) - a) / (2 * h);
  }
}
const _a = { x: 0, y: 0, z: 0 };
const _b = { x: 0, y: 0, z: 0 };

// 자세 A에서 자세 B로 가는 길: 호 하나, 곧은 길, 호 하나(반지름은 도는 몸과 같다). 자세는 [x, z, 방향].
// 네 짝(왼·오른 × 왼·오른) 가운데 눈밭을 덜 벗어나고 짧은 것 → { cost, out, pts([x, 0, z]) }
function arcs([x, z, h], [ex, ez, eh]) {
  let best = { cost: Infinity };
  const sweep = (from, to, d) => ((((to - from) * d) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  for (const a of [1, -1]) {
    for (const b of [1, -1]) {
      // 도는 중심: 방향 h의 옆(+1이면 h가 커지는 쪽)
      const c0 = [x + Math.cos(h) * R * a, z - Math.sin(h) * R * a];
      const c1 = [ex + Math.cos(eh) * R * b, ez - Math.sin(eh) * R * b];
      const D = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]);
      if (a !== b && D < 2 * R) continue;
      const m = Math.atan2(c1[0] - c0[0], c1[1] - c0[1]) + (a === b ? 0 : a * Math.asin((2 * R) / D));
      const run = a === b ? D : Math.sqrt(D * D - 4 * R * R);
      const s0 = sweep(h, m, a);
      const s1 = sweep(m, eh, b);
      const pts = [];
      const arc = (c, from, turn, side) => {
        const n = Math.max(1, Math.ceil(turn / 0.3));
        for (let i = 0; i <= n; i++) {
          const g = from + (side * turn * i) / n;
          pts.push([c[0] - Math.cos(g) * R * side, 0, c[1] + Math.sin(g) * R * side]);
        }
      };
      arc(c0, h, s0, a);
      const [qx, , qz] = pts[pts.length - 1];
      for (let i = 1, n = Math.ceil(run / 1.2); i < n; i++) pts.push([qx + (Math.sin(m) * run * i) / n, 0, qz + (Math.cos(m) * run * i) / n]);
      arc(c1, m, s1, b);
      let out = 0;
      for (const [px, , pz] of pts) {
        out = Math.max(out, IN.x0 - px, px - IN.x1, IN.z0 - pz, pz - IN.z1);
        // 역 앞을 가로질러 돌아오지 않는다(서쪽에서만 들어온다)
        if (pz < YARD - 1.2 && px > STATION.x - STATION.half) out = 1;
      }
      const cost = (s0 + s1) * R + run + (out > 0.05 ? 1000 : 0);
      if (cost < best.cost) best = { cost, pts };
    }
  }
  return best;
}

// 역으로 돌아오는 길. 바로 들어올 수 없으면(역 코앞에서 등을 돌렸을 때) 눈밭 안의 자세 하나를 거쳐 돈다
function wayHome(from) {
  const to = [STATION.x - STATION.half - 0.6, STATION.z, Math.PI / 2];
  let best = arcs(from, to);
  if (best.cost >= 1000) {
    for (let x = IN.x0 + R; x < 10; x += 3) {
      for (let z = IN.z0 + R; z < IN.z1 - R; z += 2.5) {
        for (let k = 0; k < 8; k++) {
          const via = [x, z, (k * Math.PI) / 4];
          const a = arcs(from, via);
          if (a.cost >= Math.min(1000, best.cost)) continue;
          const b = arcs(via, to);
          if (a.cost + b.cost < best.cost) best = { cost: a.cost + b.cost, pts: [...a.pts, ...b.pts.slice(1)] };
        }
      }
    }
  }
  return new Path([...best.pts, [STATION.x, 0, STATION.z]]);
}

// ───────────── 그리기 ─────────────
// 눈 위를 미끄러지는 몸. wx·wz: 가고 싶은 방향(월드, 길이 0~1). 놓으면 가던 쪽으로 간다
export class Drawer {
  constructor() {
    this.x = STATION.x;
    this.z = STATION.z;
    this.h = Math.PI / 2; // 앞 방향: (sin h, cos h) = +x
    this.t = 0;
    this.s = 0;
    this.pts = [[this.x, this.z]];
    this.hills = [];
    this.homing = null;
    this.done = false;
    this.z0 = IN.z0; // 지금 올라갈 수 있는 북쪽 끝. 역 앞을 벗어나는 만큼 YARD까지 내려온다
  }

  get left() {
    return Math.max(0, TRACK.time - this.t);
  }

  step(dt, wx, wz) {
    if (this.done) return;
    this.t += dt;
    if (!this.homing && this.t >= TRACK.time - TRACK.home) this.goHome();
    if (this.homing) {
      this.homeS += dt * this.homeV;
      this.homing.at(this.homeS, _a);
      const dx = _a.x - this.x;
      const dz = _a.z - this.z;
      if (dx || dz) this.h = Math.atan2(dx, dz);
      this.move(_a.x, _a.z);
      this.done = this.homeS >= this.homing.length;
      return;
    }
    let want = this.h;
    const mag = Math.hypot(wx, wz);
    if (mag > 0.15) want = Math.atan2(wx, wz);
    // 출발하자마자 역 앞 곧은 길에서 꺾이지 않게
    if (this.s < STATION.half) want = Math.PI / 2;
    // 역 앞을 벗어날 때까지는 동쪽과 남쪽 사이로만 간다
    if (this.z0 < YARD) want = clamp(want < -Math.PI * 0.75 ? Math.PI : want, 0, Math.PI / 2);
    const v = TRACK.speed * dt;
    let turn = clamp(wrapPi(want - this.h) * 5, -TRACK.turn, TRACK.turn);
    // 눈밭 끝: 이대로 가면 어느 쪽으로 힘껏 돌아도 나가게 될 때만 손을 넘겨받아, 아직 안에서 돌 수 있는 쪽으로 돌린다.
    // 벽에 부딪혀 꺾이는 일이 없어 그린 선이 늘 매끈하다
    const h = this.h + turn * dt;
    if (!this.canTurn(this.x + Math.sin(h) * v, this.z + Math.cos(h) * v, h, 1) && !this.canTurn(this.x + Math.sin(h) * v, this.z + Math.cos(h) * v, h, -1)) {
      turn = TRACK.turn * (this.canTurn(this.x, this.z, this.h, 1, 0.3) ? 1 : -1);
    }
    this.h = wrapPi(this.h + turn * dt);
    this.move(clamp(this.x + Math.sin(this.h) * v, IN.x0, IN.x1), clamp(this.z + Math.cos(this.h) * v, this.z0, IN.z1));
    const room = Math.abs(Math.sin(this.h)) * R - R;
    this.z0 = clamp(this.z + room, this.z0, YARD);
  }

  // 이 자리에서 side 쪽(+1: h가 커지는 쪽)으로 한 바퀴 돌아도 눈밭 안인가
  canTurn(x, z, h, side, slack = 0) {
    const cx = x + Math.cos(h) * R * side;
    const cz = z - Math.sin(h) * R * side;
    const r = R - slack;
    return cx - r >= IN.x0 && cx + r <= IN.x1 && cz - r >= this.z0 - 0.01 && cz + r <= IN.z1;
  }

  move(x, z) {
    this.s += Math.hypot(x - this.x, z - this.z);
    this.x = x;
    this.z = z;
    const q = this.pts[this.pts.length - 1];
    if (Math.hypot(x - q[0], z - q[1]) >= 0.45) this.pts.push([x, z]);
  }

  goHome() {
    this.homing = wayHome([this.x, this.z, this.h]);
    this.homeS = 0;
    this.homeV = clamp(this.homing.length / 3.4, TRACK.speed, 11);
  }

  // 고리를 지났다: 이 자리에 언덕이 선다
  hill() {
    this.hills.push(this.pts.length - 1);
  }
}

// ───────────── 저장 ─────────────
// 궤도는 그린 선만 저장한다: [x, z, 언덕]을 10배 한 정수로 잇달아. 다시 지으면 늘 같은 궤도다
export function packLine(pts, hills = []) {
  const len = polyLength(pts);
  const n = clamp(Math.round(len / TRACK.step), 8, 90);
  const out = [];
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  for (let i = 0, j = 1; i < n; i++) {
    const s = (i * len) / n;
    while (j < at.length - 1 && at[j] < s) j++;
    const k = clamp((s - at[j - 1]) / Math.max(1e-6, at[j] - at[j - 1]), 0, 1);
    out.push(Math.round((pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * k) * 10), Math.round((pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * k) * 10), 0);
  }
  for (const h of hills) if (at[h] !== undefined) out[(Math.round((at[h] / Math.max(1e-6, len)) * n) % n) * 3 + 2] = 1;
  return out;
}

function polyLength(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}

// 아무것도 안 그렸거나 그린 선을 궤도로 세울 수 없을 때의 8자 궤도
export const PRESET = (() => {
  const P = [[2.5, 36.6], [9, 36.8], [17, 38.2], [23, 41], [23.4, 46.5], [18, 49.6], [11.5, 47.6], [7.5, 43.6], [3, 40.4], [-2.6, 40.8], [-6.6, 44.4], [-5.4, 49], [0, 50.2], [6, 48], [9.6, 44], [12.6, 40.8], [16.8, 42.6], [15.6, 45.6], [10, 45.9], [4, 45.8], [-1, 46.2], [-6.4, 41.6], [-5.6, 37.8]];
  const path = new Path(P.map(([x, z]) => [x, 0, z]), { closed: true });
  const pts = [];
  for (let i = 0; i <= path.n; i += 2) pts.push([path.p[i * 3], path.p[i * 3 + 2]]);
  return packLine(pts, [Math.round(pts.length * 0.17), Math.round(pts.length * 0.52)]);
})();

// ───────────── 궤도 짓기 ─────────────
// 저장한 정수 배열 → 궤도 { path, bank, posts, preset, line }. 어떤 값이 와도 늘 닫힌 궤도를 돌려준다
export function buildTrack(line) {
  const ok = Array.isArray(line) && line.length >= 24 && line.length % 3 === 0 && line.every((v) => Number.isFinite(v) && Math.abs(v) < 1000);
  if (ok) {
    // 엉킨 선은 조금씩 더 펴 가며 세워 본다(그린 사람이 알아볼 만큼은 남는다)
    for (const ease of [0, 3, 8, 16]) {
      const t = attempt(line, ease);
      if (t) return { ...t, preset: false, line };
    }
  }
  return { ...attempt(PRESET, 0), preset: true, line: PRESET };
}

function attempt(line, ease) {
  const S = STATION;
  const inField = (p) => {
    p.x = clamp(p.x, IN.x0, IN.x1);
    p.z = clamp(p.z, IN.z0, IN.z1);
  };
  let pts = [];
  for (let i = 0; i < line.length; i += 3) pts.push({ x: line[i] / 10, z: line[i + 1] / 10, hill: line[i + 2] ? 1 : 0 });
  // 역 앞뒤는 곧게: 선의 처음과 끝에서 역에 든 점은 치우고 다섯 점을 박아 둔다
  const inStation = (p) => p && Math.abs(p.x - S.x) < S.half + 0.9 && p.z < S.z + 1.2;
  while (inStation(pts[0])) pts.shift();
  while (inStation(pts[pts.length - 1])) pts.pop();
  pts.forEach(inField);
  const pin = [0, S.half / 2, S.half, -S.half, -S.half / 2].map((d) => ({ x: S.x + d, z: S.z, hill: 0, pin: true }));
  pts = [...pin.slice(0, 3), ...pts, ...pin.slice(3)];
  for (let r = 0; r < ease; r++) smooth(pts, inField);

  for (let turn = 0; turn < 10; turn++) {
    if (pts.length < 14) return null;
    let path = spline(pts);
    for (let r = 0; r < 30; r++) {
      const tight = tightOf(path, pts);
      if (!tight.size) break;
      smooth(pts, inField, tight);
      path = spline(pts);
    }
    if (tightOf(path, pts).size) return null;
    // 짧거나 좁게 그렸으면 역을 가운데 두고 꼴 그대로 키운다
    const k = Math.max(TRACK.minLen / path.length, Math.sqrt(TRACK.minArea / Math.max(4, areaOf(path))));
    if (k > 1) {
      for (const p of pts) {
        if (p.pin) continue;
        p.x = S.x + (p.x - S.x) * k * 1.05;
        p.z = S.z + (p.z - S.z) * k * 1.05;
        inField(p);
      }
      continue;
    }
    // 역 코앞에서 겹치면 오를 데가 없다: 역에 가까운 쪽을 아래에 두는 범위를 넓혀 가며 층을 나눠 본다
    const y = heights(path, pts, 5) || heights(path, pts, 8) || heights(path, pts, 13);
    if (y) {
      const full = [];
      for (let i = 0; i < path.n; i += 2) full.push([path.p[i * 3], y[i], path.p[i * 3 + 2]]);
      const out = new Path(full, { closed: true, ds: 0.25 });
      return { path: out, bank: banking(out), posts: postsOf(out) };
    }
    // 같은 자리를 여러 번 돌아 층이 모자란다: 한 바퀴를 푼다
    pts = unwind(pts);
    if (!pts) return null;
  }
  return null;
}

// 점들을 이웃 쪽으로 조금 당긴다. only: 이 번호들만
function smooth(pts, inField, only = null) {
  const n = pts.length;
  const old = pts.map((p) => [p.x, p.z]);
  pts.forEach((p, i) => {
    if (p.pin || (only && !only.has(i))) return;
    const a = old[(i + n - 1) % n];
    const b = old[(i + 1) % n];
    p.x = p.x * 0.5 + (a[0] + b[0]) * 0.25;
    p.z = p.z * 0.5 + (a[1] + b[1]) * 0.25;
    inField(p);
  });
}

// 고른 3차 B-스플라인: 점을 조금 비껴가는 대신 굽이가 끊기지 않아 열차가 덜컥이지 않는다
function spline(pts) {
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    for (const t of [0, 1 / 3, 2 / 3]) {
      const w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3].map((v) => v / 6);
      out.push([a.x * w[0] + b.x * w[1] + c.x * w[2] + d.x * w[3], 0, a.z * w[0] + b.z * w[1] + c.z * w[2] + d.z * w[3]]);
    }
  }
  return new Path(out, { closed: true, ds: 0.5 });
}

// 반지름 minR보다 급하게 꺾인 자리 둘레의 점 번호들
function tightOf(path, pts) {
  const tight = new Set();
  const n = pts.length;
  for (let i = 0; i < path.n; i++) {
    if (Math.abs(path.bend(i * path.ds, 0.75)) < 1 / TRACK.minR) continue;
    let best = 0;
    let bd = Infinity;
    pts.forEach((p, j) => {
      const d = (p.x - path.p[i * 3]) ** 2 + (p.z - path.p[i * 3 + 2]) ** 2;
      if (d < bd) {
        bd = d;
        best = j;
      }
    });
    for (let j = -2; j <= 2; j++) tight.add((best + j + n) % n);
  }
  return tight;
}

// 거의 같은 자리를 같은 방향으로 다시 지나는 두 점을 찾아 그 사이 한 바퀴를 잘라 낸다
function unwind(pts) {
  let cut = null;
  const h = (i) => Math.atan2(pts[i + 1].x - pts[i - 1].x, pts[i + 1].z - pts[i - 1].z);
  for (let i = 3; i < pts.length - 9; i++) {
    for (let j = i + 5; j < pts.length - 3; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z);
      const a = Math.abs(wrapPi(h(i) - h(j)));
      if (d > 2.6 || a > 1) continue;
      const cost = d + a * 2 + (j - i) * 0.04;
      if (!cut || cost < cut.cost) cut = { cost, i, j };
    }
  }
  return cut && [...pts.slice(0, cut.i + 1), ...pts.slice(cut.j + 1)];
}

// 길이 감싼 넓이(1칸 격자로 센다. 8자의 두 고리도 다 센다)
function areaOf(path) {
  let area = 0;
  for (let x = FIELD.x0 + 0.5; x < FIELD.x1; x++) {
    for (let z = FIELD.z0 + 0.5; z < FIELD.z1; z++) {
      let w = 0;
      for (let i = 0; i < path.n; i++) {
        const z0 = path.p[i * 3 + 2];
        const z1 = path.p[i * 3 + 5];
        if (z0 <= z === z1 <= z) continue;
        const x0 = path.p[i * 3];
        if (x0 + ((path.p[i * 3 + 3] - x0) * (z - z0)) / (z1 - z0) > x) w += z1 > z0 ? 1 : -1;
      }
      if (w) area++;
    }
  }
  return area;
}

// 높이: 바탕 + 언덕 + 겹치는 곳의 층. 오르막은 slope를 넘지 않고, 역 둘레는 늘 바탕 높이다
function heights(path, pts, near) {
  const { base, hill, hillHalf, over, wide, slope, top } = TRACK;
  const N = path.n;
  const { ds, length: L } = path;
  const arc = (i, j) => {
    const d = Math.abs(i - j) * ds;
    return Math.min(d, L - d);
  };
  const room = (i) => Math.max(0, Math.min(i * ds, L - i * ds) - STATION.half);
  const y = new Float64Array(N);
  for (let i = 0; i < N; i++) y[i] = base + 0.35 * (0.5 - 0.5 * Math.cos((i / N) * Math.PI * 10));
  for (const p of pts) {
    if (!p.hill) continue;
    let k = 0;
    let bd = Infinity;
    for (let i = 0; i < N; i++) {
      const d = (path.p[i * 3] - p.x) ** 2 + (path.p[i * 3 + 2] - p.z) ** 2;
      if (d < bd) {
        bd = d;
        k = i;
      }
    }
    for (let i = 0; i < N; i++) {
      const d = arc(i, k);
      if (d < hillHalf) y[i] = Math.max(y[i], base + hill * (0.5 + 0.5 * Math.cos((d / hillHalf) * Math.PI)));
    }
  }
  const cap = (i) => base + slope * 1.25 * room(i);
  for (let i = 0; i < N; i++) y[i] = Math.min(y[i], cap(i));
  // 겹치는 쌍 [아래, 위]: 나중에 지난 쪽이 위다. 역에서 near 안이면 역에 가까운 쪽이 아래다
  const minArc = over / slope + 0.3;
  const pairs = [];
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      if (arc(i, j) < minArc) continue;
      if (Math.hypot(path.p[i * 3] - path.p[j * 3], path.p[i * 3 + 2] - path.p[j * 3 + 2]) >= wide) continue;
      const low = Math.min(room(i), room(j)) >= near ? i : room(i) < room(j) ? i : j;
      pairs.push([low, low === i ? j : i]);
    }
  }
  const spread = () => {
    // 오르막을 앞뒤로 퍼뜨린다(닫힌 길이라 두 바퀴 훑는다)
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < N; i++) y[(i + 1) % N] = Math.max(y[(i + 1) % N], y[i] - slope * ds);
      for (let i = N - 1; i >= 0; i--) y[i] = Math.max(y[i], y[(i + 1) % N] - slope * ds);
    }
  };
  const gap = over + 0.3;
  for (let round = 0; ; round++) {
    if (round > 60) return null;
    let moved = false;
    for (const [lo, hi] of pairs) {
      if (y[hi] < y[lo] + gap - 1e-6) {
        y[hi] = y[lo] + gap;
        moved = true;
      }
    }
    if (!moved) break;
    spread();
    for (let i = 0; i < N; i++) if (y[i] > top || y[i] > cap(i) + 0.02) return null;
  }
  // 꺾인 마루를 둥글린다
  let q = y;
  for (let r = 0; r < 3; r++) q = q.map((v, i) => (q[(i + N - 1) % N] + v * 2 + q[(i + 1) % N]) / 4);
  return q;
}

// 굽이마다 안쪽으로 눕힌다(라디안, path의 칸마다)
function banking(path) {
  const N = path.n;
  let b = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) b[i] = clamp(path.bend(i * path.ds, 1.1) * 1.9, -0.62, 0.62);
  for (let r = 0; r < 6; r++) b = b.map((v, i) => (b[(i + N - 1) % N] + v * 2 + b[(i + 1) % N]) / 4);
  return b;
}

// 기둥 자리 [x, z, 꼭대기 높이, 길이 s]. 아래로 다른 길이 지나면 그 자리는 비운다
function postsOf(path) {
  const out = [];
  const every = Math.round(2.6 / path.ds);
  for (let i = Math.round(1.2 / path.ds); i < path.n; i += every) {
    for (const shift of [0, 3, -3, 6]) {
      const k = (i + shift + path.n) % path.n;
      const [x, y, z] = [path.p[k * 3], path.p[k * 3 + 1], path.p[k * 3 + 2]];
      let free = true;
      for (let j = 0; j < path.n && free; j += 2) if (path.p[j * 3 + 1] < y - 0.8 && Math.hypot(path.p[j * 3] - x, path.p[j * 3 + 2] - z) < 1.05) free = false;
      if (!free) continue;
      out.push([x, z, y, k * path.ds]);
      break;
    }
  }
  return out;
}

// 길이 s의 틀: 자리 p, 앞 d, 오른쪽 r, 위 u(길이 1). 굽이에서 안쪽으로 눕는다. 레일도 열차도 카메라도 이 틀에 얹는다
export const makeFrame = () => ({ p: { x: 0, y: 0, z: 0 }, d: { x: 0, y: 0, z: 1 }, r: { x: 1, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, bank: 0 });
export function frameAt(track, s, f = makeFrame()) {
  const { path, bank } = track;
  path.at(s, f.p);
  path.dir(s, f.d);
  const v = ((((s % path.length) + path.length) % path.length) / path.ds);
  const i = Math.min(path.n - 1, Math.floor(v));
  const b = bank[i] + (bank[i + 1] - bank[i]) * (v - i);
  f.bank = b;
  const l = Math.hypot(f.d.x, f.d.z) || 1;
  const rx = -f.d.z / l;
  const rz = f.d.x / l;
  // 눕기 전의 위 = 오른쪽 × 앞
  const ux = -rz * f.d.y;
  const uy = rz * f.d.x - rx * f.d.z;
  const uz = rx * f.d.y;
  const c = Math.cos(b);
  const q = Math.sin(b);
  f.r.x = rx * c + ux * q;
  f.r.y = uy * q;
  f.r.z = rz * c + uz * q;
  f.u.x = ux * c - rx * q;
  f.u.y = uy * c;
  f.u.z = uz * c - rz * q;
  return f;
}
