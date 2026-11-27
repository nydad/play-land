import { islandOn } from './config.js';

// 4~6단계 걷기 격자: 5단계 새 부두(x 30~38, 손님 배 싣는 칸 x 31~37.9, 여객선 2호 싣는 칸 36.9) 너머까지(1~3단계 격자는 x 30.5에서
// 끝나 부두에 못 닿는다). 1~3단계 격자와 칸 자리가 같게 원점은 그대로, 동쪽 끝만 늘린다
const LATE_X1 = 43.4;

// 0.4 단위 격자 위 A* 길찾기. 봇과 나눔 일꾼이 함께 쓴다
export class NavGrid {
  constructor(game, { late = game.modList().length > 0 } = {}) {
    this.game = game;
    this.cs = 0.4;
    // 3단계 섬이 솟은 뒤에는 섬(서쪽 끝 x -38)까지. 그 전에는 1·2단계 판의 길이 그대로이게 격자 원점을 고정한다
    this.island = islandOn();
    this.x0 = this.island ? -38.6 : -10.5;
    // 2단계 항구의 부두(북쪽 끝 z -12.2)까지
    this.z0 = -12.6;
    // 4~6단계 모듈이 지어진 판(late)만 격자와 길찾기 한도(search)를 넓힌다: 1~3단계 판의 길이 그대로이게
    this.late = late;
    // 2단계 부두 시장(동쪽 끝 x 30)까지
    this.nx = Math.ceil(((this.late ? LATE_X1 : 30.5) - this.x0) / this.cs) + 1;
    // 요리 마당까지(울타리 z 14.5): 격자가 마당까지 닿지 않으면 마당 안쪽이 전부 벽으로 잡힌다
    this.nz = Math.ceil((15.0 - this.z0) / this.cs) + 1;
    this.walk = new Uint8Array(this.nx * this.nz);
    this.t = 0;
    this.g = new Float32Array(this.nx * this.nz);
    this.from = new Int32Array(this.nx * this.nz);
    this.closed = new Uint8Array(this.nx * this.nz);
    // 막아 둔 칸 → 풀리는 게임 시각(banToward)
    this.ban = new Map();
  }

  rebuild() {
    const { game, nx, nz, cs } = this;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) this.walk[j * nx + i] = game.walkable(this.x0 + i * cs, this.z0 + j * cs, 0.4) ? 1 : 0;
    }
    // 막아 둔 칸(banToward, 4~6단계만 생긴다): 때가 지난 것은 푼다
    if (this.ban.size) {
      const now = game.stats.time;
      for (const [k, until] of this.ban) {
        if (until < now) this.ban.delete(k);
        else this.walk[k] = 0;
      }
    }
  }

  // (x, z)에서 (tx, tz) 쪽으로 1.2 m 안의 칸을 until(게임 시각)까지 막는다(발밑 칸은 빼고). 격자로는 이어졌는데 몸(반지름 0.38)이 못 지나가는
  // 틈에서 봇이 같은 길을 되풀이하지 않게(Autopilot.update 막힘 풀기)
  banToward(x, z, tx, tz, until) {
    const d = Math.hypot(tx - x, tz - z);
    if (d < 1e-3) return;
    const s = this.idx(x, z);
    const step = this.cs / 2;
    const n = Math.ceil(Math.min(d, 1.2) / step);
    for (let i = 1; i <= n; i++) {
      const k = this.idx(x + ((tx - x) / d) * i * step, z + ((tz - z) / d) * i * step);
      if (k !== s) this.ban.set(k, until);
    }
  }

  update(dt) {
    this.t -= dt;
    if (this.t <= 0) {
      this.rebuild();
      this.t = 1.5;
    }
  }

  idx(x, z) {
    const i = Math.max(0, Math.min(this.nx - 1, Math.round((x - this.x0) / this.cs)));
    const j = Math.max(0, Math.min(this.nz - 1, Math.round((z - this.z0) / this.cs)));
    return j * this.nx + i;
  }

  nearestWalkable(k) {
    if (this.walk[k]) return k;
    const i0 = k % this.nx;
    const j0 = Math.floor(k / this.nx);
    for (let r = 1; r < 8; r++) {
      let best = -1;
      let bd = Infinity;
      for (let dj = -r; dj <= r; dj++) {
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          const i = i0 + di;
          const j = j0 + dj;
          if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue;
          const q = j * this.nx + i;
          if (!this.walk[q]) continue;
          const d = di * di + dj * dj;
          if (d < bd) {
            bd = d;
            best = q;
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  // 4~6단계 출발 칸: 가장 가까운 걷는 칸 가운데 지금 자리에서 곧장 갈 수 있는 칸(clear). 격자 칸(반지름 0.4로 봄)이 없는 좁은 틈(반지름 0.38인
  // 몸은 선다: ㄷ 북동 모서리 쪽문 골목)에 서 있으면 가장 가까운 칸이 벽 너머 마당 칸일 수 있어, 그 칸에서 찾은 길은 몸이 따라갈 수 없다
  nearestReach(sx, sz) {
    const k = this.idx(sx, sz);
    const i0 = k % this.nx;
    const j0 = Math.floor(k / this.nx);
    for (let r = 0; r < 8; r++) {
      const ring = [];
      for (let dj = -r; dj <= r; dj++) {
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          const i = i0 + di;
          const j = j0 + dj;
          if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue;
          const q = j * this.nx + i;
          if (this.walk[q]) ring.push([di * di + dj * dj, q]);
        }
      }
      ring.sort((a, b) => a[0] - b[0]);
      for (const [, q] of ring) if (this.clear(sx, sz, this.x0 + (q % this.nx) * this.cs, this.z0 + Math.floor(q / this.nx) * this.cs)) return q;
    }
    return this.nearestWalkable(k);
  }

  find(sx, sz, gx, gz) {
    const { nx } = this;
    const s = this.late ? this.nearestReach(sx, sz) : this.nearestWalkable(this.idx(sx, sz));
    const goal = this.nearestWalkable(this.idx(gx, gz));
    if (s < 0 || goal < 0) return null;
    if (s === goal) return [];
    const r = this.search(s, goal);
    if (r.found) return this.trace(s, goal, sx, sz);
    if (!this.late) return null;
    // 4~6단계: 못 닿는 곳(ㄷ 남동 구석 썰매 문 싣는 칸처럼 0.4 격자로는 막힌 좁은 칸)이면 닿는 칸 가운데 가장 가까운 칸까지 간다(마지막
    // 걸음은 update가 목표로 곧장: 칸 안에 들면 싣는다). 발밑 칸이 갇혔으면(비스듬히 미끄러져 들어온 구석) 곁 칸(3칸 안, 가까운 여섯)에서 다시 찾아
    // 그 칸을 첫 걸음으로 둔다. 목표로 곧장 걸으면 그 구석에서 빠져나오지 못한다
    const cell = (k) => [k % nx, Math.floor(k / nx)];
    const dist = (a, b) => {
      const [ai, aj] = cell(a);
      const [bi, bj] = cell(b);
      return Math.hypot(ai - bi, aj - bj);
    };
    const d0 = dist(s, goal);
    if (r.best !== s && dist(r.best, goal) < d0 - 2.5) return this.trace(s, r.best, sx, sz);
    const [ci, cj] = cell(this.idx(sx, sz));
    const cand = [];
    for (let dj = -3; dj <= 3; dj++) {
      for (let di = -3; di <= 3; di++) {
        const i = ci + di;
        const j = cj + dj;
        if (i < 0 || j < 0 || i >= nx || j >= this.nz) continue;
        const q = j * nx + i;
        if (q !== s && this.walk[q]) cand.push([di * di + dj * dj, q]);
      }
    }
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, q] of cand.slice(0, 6)) {
      const r2 = this.search(q, goal);
      const end = r2.found ? goal : r2.best;
      if (!r2.found && !(dist(end, goal) < d0 - 2.5)) continue;
      const qx = this.x0 + (q % nx) * this.cs;
      const qz = this.z0 + Math.floor(q / nx) * this.cs;
      return [[qx, qz], ...this.trace(q, end, qx, qz)];
    }
    return null;
  }

  // A*(s → goal). 돌려주는 값: { found, best: 닫은 칸 가운데 목표에 가장 가까운 칸 }. 길은 from에 남는다(trace)
  search(s, goal) {
    const { nx } = this;
    this.g.fill(Infinity);
    this.closed.fill(0);
    const gi = goal % nx;
    const gj = Math.floor(goal / nx);
    const heap = [];
    const push = (k, f) => {
      heap.push([f, k]);
      let c = heap.length - 1;
      while (c > 0) {
        const p = (c - 1) >> 1;
        if (heap[p][0] <= heap[c][0]) break;
        [heap[p], heap[c]] = [heap[c], heap[p]];
        c = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let c = 0;
        for (;;) {
          const l = c * 2 + 1;
          const r = l + 1;
          let m = c;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === c) break;
          [heap[m], heap[c]] = [heap[c], heap[m]];
          c = m;
        }
      }
      return top;
    };
    this.g[s] = 0;
    this.from[s] = -1;
    push(s, 0);
    const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    let found = false;
    let guard = 0;
    let best = s;
    let bestH = Infinity;
    // 한도: 1~3단계는 20000번. 4~6단계는 격자 전체(칸마다 이웃 여덟 번까지 들어온다): ㄷ자 가판·시장을 돌아가는 길(시장 안 →
    // 썰매 문)이 한도에서 끊기면 봇이 목표로 곧장 걷다 시장 남쪽 구석에 끼인다
    const limit = this.late ? this.nx * this.nz * 8 : 20000;
    while (heap.length && guard++ < limit) {
      const [, k] = pop();
      if (this.closed[k]) continue;
      this.closed[k] = 1;
      if (k === goal) {
        found = true;
        break;
      }
      const i = k % nx;
      const j = Math.floor(k / nx);
      const h = Math.hypot(gi - i, gj - j);
      if (h < bestH) {
        bestH = h;
        best = k;
      }
      for (const [di, dj, c] of dirs) {
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= nx || nj >= this.nz) continue;
        const q = nj * nx + ni;
        if (!this.walk[q] || this.closed[q]) continue;
        if (di && dj && (!this.walk[j * nx + ni] || !this.walk[nj * nx + i])) continue;
        const ng = this.g[k] + c;
        if (ng < this.g[q]) {
          this.g[q] = ng;
          this.from[q] = k;
          push(q, ng + Math.hypot(gi - ni, gj - nj));
        }
      }
    }
    return { found, best };
  }

  // search가 남긴 길(s → end)을 점 목록으로: (sx, sz)에서 곧장 보이는 점은 건너뛴다
  trace(s, end, sx, sz) {
    const { nx } = this;
    const pts = [];
    for (let k = end; k !== s && k >= 0; k = this.from[k]) pts.push([this.x0 + (k % nx) * this.cs, this.z0 + Math.floor(k / nx) * this.cs]);
    pts.reverse();
    const out = [];
    let ax = sx;
    let az = sz;
    for (let i = 0; i < pts.length; i++) {
      const next = pts[i + 1];
      if (next && this.clear(ax, az, next[0], next[1])) continue;
      out.push(pts[i]);
      [ax, az] = pts[i];
    }
    return out;
  }

  clear(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az);
    const n = Math.ceil(d / 0.2);
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      if (!this.game.walkable(ax + (bx - ax) * k, az + (bz - az) * k, 0.38)) return false;
    }
    return true;
  }

  // (x, z)에서 걸어서 닿는 칸(8방향, 대각선은 양옆이 다 열려야: find와 같은 이웃). 서는 자리가 막힌 주머니에 있지 않은지 본다
  flood(x, z) {
    const { nx, nz } = this;
    const seen = new Uint8Array(nx * nz);
    const s = this.nearestWalkable(this.idx(x, z));
    if (s < 0) return seen;
    const q = [s];
    seen[s] = 1;
    while (q.length) {
      const k = q.pop();
      const i = k % nx;
      const j = Math.floor(k / nx);
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const ni = i + di;
          const nj = j + dj;
          if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
          const r = nj * nx + ni;
          if (seen[r] || !this.walk[r]) continue;
          if (di && dj && (!this.walk[j * nx + ni] || !this.walk[nj * nx + i])) continue;
          seen[r] = 1;
          q.push(r);
        }
      }
    }
    return seen;
  }
}
