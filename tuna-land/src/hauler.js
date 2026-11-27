// 나눔 일꾼(해금 'hauler'): 작은 썰매를 끌고, 스테이크가 가장 많은 더미에서 가장 모자란 더미로 날라
// 세 더미를 고르게 한다. 조작은 그대로다(패드를 밟아 사기만): 언제, 어디서 어디로는 일꾼이 스스로 정한다.
// - 빈손이면 replan초마다 더미를 본다(game.heapNeed). 주는 쪽 = 집을 수 있는 수(지금 수 − 다른 일꾼이 집으려고 잡아 둔 몫)가 가장 많은
//   더미, 받는 쪽 = 곧 될 수(그 + 오는 중인 몫: 일판에 잡힌 실어 올 몫·레이저 밀린 몫)가 가장 적은 다른 더미(같으면 앞 번호, 난수 없음).
//   그 더미에서 집는 윗 등급 쟁반(그릴·초밥·포장대 일)이 자리가 있으면 tierWeight배 모자라게 본다. 주는 쪽 − 받는 쪽 ≥ gap이고
//   주는 쪽에 donorMin + 실을 몫이 있을 때만 간다. 갈 일이 없으면 쉬는 자리(패드 자리)에서 기다리고, 더미가 고르면 잠깐 '더미가 고르게 찼어요'.
// - 길은 봇과 같은 격자(navgrid.js NavGrid)로 찾고 출발점·도착점 짝마다 담아 둔다. 모든 단계에서 1~3단계 격자(late: false)로 길을 고른다.
//   울타리·설비를 곧게 뚫지 않는다. 해금으로 설비·바닥이 바뀌면 격자와 담아 둔 길, 서는 자리를 새로 짓는다(가던 길도 지금 자리에서 다시).
// - 몫 잡기(helpers.js 일판, tier.hauler): 다른 일꾼은 그 몫을 빼고 보고, heapNeed는 inbound로 센다. 나눔 일꾼도 남이 잡은 몫은 빼고 본다.
// - 저장: 든 짐은 실어 온 더미 목록에 접고 자리만 적는다. 다시 열면 빈손으로 그 자리에서 다시 고른다(짐이 늘거나 줄지 않는다).
// - 그림: 일꾼 하나 + 대형 썰매 모양의 작은 썰매(탑 둘, 날은 초록) + 끈. 실은 짐은 노란 띠로 묶어 보인다(인스턴스 하나, 그리기 한 번).
//   새로 짓는 것은 quiet 안에서 짓는다(uuid·걸음 위상이 게임 난수를 쓰면 1·2단계 판의 난수 차례가 밀린다)
import * as THREE from 'three';
import { DECK_Y, ECON, HEAP_PAD, UNLOCKS, islandOn, finiteNum } from './config.js';
import { Stack, layouts } from './stack.js';
import { STEAK_H } from './art/items.js';
import { makeSled } from './art/props.js';
import { HAULER_LOOK } from './art/people.js';
import { makeRope } from './models.js';
import { Lean } from './player.js';
import { boardOf } from './helpers.js';
import { quiet } from './fx.js';
import { NavGrid } from './navgrid.js';

// 숫자는 쓸 때마다 읽는다(검사 판이 값을 바꿔 넣는다): carry·speed·gap·donorMin·tierWeight·replan
const cfg = () => ECON.core.hauler;
const tiers = () => ECON.core.tier;
// 한 장 집거나 내려놓는 간격(초). 일꾼(0.12)보다 조금 빠르다
const STEP = 0.1;
// 집으러 간 더미에서 이만큼(초) 더 집을 것이 없으면 그만 싣는다(빈손이면 그만두고 다시 고른다)
const LOAD_WAIT = 0.6;
// 받는 더미가 이만큼(초) 꽉 차 있으면 자리가 있는 다른 더미로 돌린다
const BLOCK_WAIT = 1.5;
// 실은 뒤 받는 쪽을 다시 볼 때 바꾸는 문턱: 지금 받는 쪽보다 이만큼(gap의 몫) 더 모자란 더미가 있을 때만 바꾼다(오락가락하지 않게)
const SWITCH = 0.25;
// 쉬는 동안 말풍선: 떠 있는 초와 다시 띄우기까지 쉬는 초(승진 일꾼 '요리 몫은 남겨요'와 같은 박자)
const BUBBLE = 2.5;
const BUBBLE_GAP = 8;
const IDLE_TEXT = '더미가 고르게 찼어요';
// 썰매: 대형 썰매 모양(탑 둘). 끄는 거리·길이는 player.js 대형 썰매와 같다
const SLED_DIST = 1.75;
const SLED_LEN = 1.7;
const SLED_GAP = 0.8;
// 더미 곁에 서는 자리 후보: 더미 패드 가장자리에서 이만큼(모서리는 두 축 다 CORNER_OFF)
const STAND_OFF = 0.55;
const CORNER_OFF = 0.5;
// 서는 자리·쉬는 자리를 고를 때 걷기 판정 반지름(격자 0.4보다 조금 넉넉히)
const STAND_R = 0.42;
// 다른 일꾼이 서는 자리와 이만큼은 띄운다(겹쳐 서지 않게)
const STAND_CLEAR = 0.9;
// 결정 기록(검사용): 최근 이만큼
const LOG_MAX = 160;
// 걷기 판정(장애물 밖으로 밀어낼 때), 불러온 자리를 받을 때
const BODY_R = 0.38;
const RESTORE_R = 0.3;
// 길을 못 찾았을 때 다시 해 보기까지(초)
const RETRY = 2;

const _p = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ───────────── 그림 ─────────────
// 대형 썰매(player.js와 같은 모양) 날·버팀대를 나눔 일꾼 초록으로
function makeHaulSled() {
  const sled = makeSled(1);
  const red = new THREE.Color('#c2584a');
  sled.traverse((o) => {
    if (o.isMesh && o.material && o.material.color && o.material.color.equals(red)) o.material.color.set(HAULER_LOOK.trim);
  });
  return sled;
}

// 실은 짐을 묶은 띠: 탑마다 한두 줄. 인스턴스 하나에 넷까지(그리기 한 번), 그림자 없음
function makeBands() {
  const geo = new THREE.TorusGeometry(0.47, 0.035, 4, 20);
  geo.rotateX(Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: HAULER_LOOK.band, roughness: 0.55 }), 4);
  m.count = 0;
  m.castShadow = false;
  m.receiveShadow = false;
  // 썰매에 붙어 다니고 탑 높이에 따라 자리가 바뀐다: 경계 구를 매번 재지 않고 거르기를 끈다(작은 띠 넷)
  m.frustumCulled = false;
  return m;
}

// ───────────── 나눔 일꾼 ─────────────
export class Hauler {
  // animate: 패드에서 산 순간(패드 자리에서 튀어나온다). false면 불러온 판(restore가 자리를 정한다)
  constructor(game, animate = false) {
    this.game = game;
    const c = cfg();
    quiet(() => {
      this.avatar = game.people.makeHauler();
      this.sled = makeHaulSled();
      this.rope = makeRope('#e6d3a1', 0.022);
      this.bands = makeBands();
    });
    this.root = this.avatar.root;
    const [px, pz] = padSpot();
    this.root.position.set(px, DECK_Y, pz);
    // 화면(남쪽)을 보고 선다. 썰매는 등 뒤(북쪽)
    this.root.rotation.y = 0;
    game.scene.add(this.root);
    // 짐은 탑 둘(뒤 탑부터 채운다), 띠는 짐 받침에 붙는다
    this.sledPos = new THREE.Vector3(px, DECK_Y, pz - SLED_DIST);
    this.sled.position.copy(this.sledPos);
    game.scene.add(this.sled);
    game.scene.add(this.rope);
    const anchor = this.sled.userData.anchor;
    anchor.position.set(0, 0.245 + STEAK_H / 2, 0);
    anchor.add(this.bands);
    this.sledLean = new Lean(anchor);
    this.perTower = Math.max(1, Math.ceil(c.carry / 2));
    this.load = new Stack(game, anchor, layouts.towers(1, 2, 0, SLED_GAP, STEAK_H, this.perTower, Math.PI), c.carry);
    // 상태: rest(쉬는 자리로 가거나 쉰다) → toDonor → load → toRecv → unload → (다음 길 또는 rest)
    this.state = 'rest';
    // 이번 길 { from, to, n }(라인 번호, 실을 몫). 짐을 내려놓을 때까지 남는다(저장이 짐을 실어 온 더미로 접는다)
    this.trip = null;
    // 지금 걷는 길(꺾이는 자리들, 마지막이 도착점)과 그 도착점, 이번 다리의 처음 길(검사가 칸을 본다)
    this.path = [];
    this.goal = null;
    this.leg = null;
    this.speed = 0;
    this.t = 0;
    this.planT = 0;
    this.idleT = 0;
    this.blockT = 0;
    // 쉬는 동안 말풍선 시계(떠 있는 초, 다시 띄우기까지 남은 초), 더미가 고른가(지난 plan)
    this.bubbleT = 0;
    this.bubbleGap = 0;
    this.even = false;
    // 띠가 묶이는 순간(0 → 1)
    this.bandK = 1;
    // 걷기 격자와 담아 둔 길·서는 자리(지도 모양 mapKey가 바뀌면 다시 짓는다: mapChanged)
    this.nav = null;
    this.reach = null;
    this.mapKey = [null, -1, -1, -1, null];
    this.routes = new Map();
    this.stands = new Map();
    this.rest = null;
    // 결정 기록과 나른 수(검사용)
    this.log = [];
    this.trips = 0;
    this.moved = 0;
    this.updateSled(true);
    if (animate) {
      game.popIn(this.root);
      game.popIn(this.sled);
    }
  }

  // ── 지도 ──
  // 걷기 지도가 바뀌었나: 장애물 목록(새로 짠 목록인지와 수)·바닥 수, 해금 수(설비가 제자리에서 넓어지는 것도 해금 때다), 섬.
  // 매 프레임 묻는다(글자를 짓지 않고 칸마다 견준다)
  mapChanged() {
    const g = this.game;
    const k = this.mapKey;
    const o = g.obstacles;
    const isl = islandOn();
    if (k[0] === o && k[1] === o.length && k[2] === g.walkRects.length && k[3] === g.unlocked.size && k[4] === isl) return false;
    k[0] = o;
    k[1] = o.length;
    k[2] = g.walkRects.length;
    k[3] = g.unlocked.size;
    k[4] = isl;
    return true;
  }

  // 지도가 바뀌었다: 격자·길·서는 자리를 버리고(쓸 때 다시 짓는다), 새 설비 속에 서 있으면 빈 곳으로 비킨다. 걷던 길은 지금 자리에서 다시
  remap() {
    this.nav = null;
    this.reach = null;
    this.routes.clear();
    this.stands.clear();
    this.rest = null;
    const p = this.root.position;
    const g = this.game;
    if (!g.walkable(p.x, p.z, BODY_R)) {
      const f = this.freeNear(p.x, p.z, BODY_R);
      if (f) p.set(f[0], DECK_Y, f[1]);
    }
    if (!this.path.length) return;
    const tr = this.trip;
    if (this.state === 'toDonor' && tr) {
      if (!this.walkTo(this.standAt(tr.from, tr.to))) this.giveUp();
    } else if (this.state === 'toRecv' && tr) this.goRecv();
    else if (!this.walkTo(this.restSpot())) {
      this.path = [];
      this.goal = null;
    }
  }

  grid() {
    if (!this.nav) {
      const nav = new NavGrid(this.game, { late: false });
      nav.rebuild();
      this.nav = nav;
      const r = this.restSpot();
      this.reach = this.nav.flood(r[0], r[1]);
    }
    return this.nav;
  }

  // (x, z)에서 가장 가까운 걸을 수 있는 자리(0.2씩 넓히며 둘레 24곳). 없으면 null
  freeNear(x0, z0, r = STAND_R) {
    const g = this.game;
    if (g.walkable(x0, z0, r)) return [x0, z0];
    for (let rr = 0.2; rr < 4; rr += 0.2) {
      for (let a = 0; a < 24; a++) {
        const x = x0 + Math.cos((a * Math.PI) / 12) * rr;
        const z = z0 + Math.sin((a * Math.PI) / 12) * rr;
        if (g.walkable(x, z, r)) return [x, z];
      }
    }
    return null;
  }

  // 쉬는 자리: 나눔 일꾼 패드 자리(막혔으면 가장 가까운 빈 곳)
  restSpot() {
    if (!this.rest) {
      const [px, pz] = padSpot();
      this.rest = this.freeNear(px, pz) || [px, pz];
    }
    return this.rest;
  }

  // 걸어서 닿는 자리인가(쉬는 자리와 이어진 칸)
  reachable(x, z) {
    const nav = this.grid();
    const k = nav.nearestWalkable(nav.idx(x, z));
    return k >= 0 && !!this.reach[k];
  }

  // 다른 일꾼이 서는 자리(더미 앞): 라인 더미 자리, 일판 일의 집는 자리, 이름표 일꾼의 집는 자리·쉬는 자리·주방 보조 자리
  busyStands() {
    const g = this.game;
    const heaps = new Set(g.lines.filter(Boolean).map((l) => l.laser.heap));
    const out = [];
    for (const l of g.lines) if (l) out.push(l.source.stand);
    for (const p of boardOf(g).planners) for (const j of p.jobs) if (j.source && heaps.has(j.source.stack) && j.source.stand) out.push(j.source.stand);
    if (g.crew) {
      for (const h of g.crew.values()) {
        if (h.source && heaps.has(h.source.stack) && h.source.stand) out.push(h.source.stand);
        if (h.prepStand) out.push(h.prepStand);
        if (h.rest) out.push(h.rest);
      }
    }
    return out;
  }

  // i번 더미 곁에 서는 자리(그 길의 다른 끝 쪽). 걸을 수 있고, 쉬는 자리와 이어져 있고, 다른 일꾼 자리와 떨어진 후보 가운데 다른 끝에 가장
  // 가까운 것(같으면 후보 차례). 다른 일꾼 자리를 빼면 없을 때는 빼지 않고, 그래도 없으면 라인 더미 자리
  standAt(i, other) {
    const key = `${i}>${other}`;
    const hit = this.stands.get(key);
    if (hit) return hit;
    const g = this.game;
    const line = g.lines[i];
    const o = g.lines[other];
    const [tx, tz] = o ? o.heap : this.restSpot();
    const busy = this.busyStands();
    const cands = standCandidates(line).filter(([x, z]) => g.walkable(x, z, STAND_R) && this.reachable(x, z));
    const pick = (list) => {
      let best = null;
      let bd = Infinity;
      for (const c of list) {
        const d = Math.hypot(c[0] - tx, c[1] - tz);
        if (d < bd - 1e-9) {
          bd = d;
          best = c;
        }
      }
      return best;
    };
    const free = cands.filter(([x, z]) => busy.every(([bx, bz]) => Math.hypot(bx - x, bz - z) >= STAND_CLEAR));
    const s = pick(free) || pick(cands) || [line.source.stand[0], line.source.stand[1]];
    this.stands.set(key, s);
    return s;
  }

  // (x, z)로 가는 길을 짓는다(출발점·도착점 짝마다 담아 둔다). 못 가면 false
  walkTo([gx, gz]) {
    const p = this.root.position;
    const key = `${p.x.toFixed(2)},${p.z.toFixed(2)}>${gx.toFixed(2)},${gz.toFixed(2)}`;
    let pts = this.routes.get(key);
    if (pts === undefined) {
      const found = this.grid().find(p.x, p.z, gx, gz);
      pts = found ? [...found] : null;
      if (pts) {
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(last[0] - gx, last[1] - gz) > 1e-6) pts.push([gx, gz]);
      }
      // 담아 두는 길은 몇십 개면 된다(더미 셋·쉬는 자리 사이)
      if (this.routes.size > 48) this.routes.clear();
      this.routes.set(key, pts);
    }
    if (!pts) return false;
    this.path = pts.map(([x, z]) => [x, z]);
    this.goal = [gx, gz];
    this.leg = { from: [p.x, p.z], pts: pts.map(([x, z]) => [x, z]) };
    return true;
  }

  // 길을 따라 걷는다(한 프레임 걸음이 꺾이는 자리를 넘으면 남은 걸음으로 다음 자리까지). 다 걸었으면 true
  walk(dt) {
    const p = this.root.position;
    let left = cfg().speed * dt;
    let dx = 0;
    let dz = 0;
    let moved = false;
    while (left > 1e-6 && this.path.length) {
      const [wx, wz] = this.path[0];
      const ex = wx - p.x;
      const ez = wz - p.z;
      const d = Math.hypot(ex, ez);
      if (d <= left) {
        p.x = wx;
        p.z = wz;
        left -= d;
        this.path.shift();
        if (d > 1e-6) {
          dx = ex;
          dz = ez;
          moved = true;
        }
      } else {
        p.x += (ex / d) * left;
        p.z += (ez / d) * left;
        left = 0;
        dx = ex;
        dz = ez;
        moved = true;
      }
    }
    this.speed = moved ? cfg().speed : 0;
    if (moved) this.face(Math.atan2(dx, dz), dt);
    return this.path.length === 0;
  }

  face(yaw, dt) {
    const r = this.root.rotation;
    r.y += wrap(yaw - r.y) * Math.min(1, dt * 12);
  }

  // 더미 쪽을 본다(싣고 내리는 동안)
  faceHeap(i, dt) {
    const l = this.game.lines[i];
    if (!l) return;
    const p = this.root.position;
    this.face(Math.atan2(l.heap[0] - p.x, l.heap[1] - p.z), dt);
  }

  // ── 고르기 ──
  // 지어진 더미마다(라인 차례): 지금 수, 상한, 오는 몫(일판에 잡힌 실어 올 몫·레이저 밀린 몫, 내 몫 빼고), 남이 집으려고 잡은 몫(others),
  // 집을 수 있는 수(stock = 수 − others)와 곧 될 수(level = 수 + 오는 몫 − others), 윗 등급 쟁반이 바라는가(hungry: 그 더미에서 집는
  // 그릴·초밥·포장대 일이 자리가 있다). 바라는 더미는 tierWeight배 모자라게 본다(stockW·levelW = 수 / 무게): 주는 쪽은 덜, 받는 쪽은 더 된다
  rows() {
    const g = this.game;
    const bd = boardOf(g);
    const mine = bd.claims.get(this);
    const tw = cfg().tierWeight;
    const out = [];
    for (const r of g.heapNeed()) {
      const line = g.lines[r.i];
      if (!line) continue;
      const heap = line.laser.heap;
      const myIn = mine && mine.dst === heap ? mine.dstN : 0;
      const myOut = mine && mine.src === heap ? mine.srcN : 0;
      const others = bd.onSource(heap, this);
      const inbound = Math.max(0, r.inbound - myIn);
      const stock = r.count - others;
      const level = stock + inbound;
      // need(윗 등급이 바라는 수)에는 내가 잡은 몫(실어 갈 몫·실어 올 몫)도 들어 있다: 빼고 본다
      const hungry = r.need - myIn - myOut > 0;
      const w = hungry && tw > 0 ? tw : 1;
      out.push({ i: r.i, heap, count: r.count, cap: r.cap, inbound, others, stock, level, hungry, stockW: stock / w, levelW: level / w });
    }
    return out;
  }

  // 빈손일 때 다음 길: { from, to, n } 또는 null(고르는 법은 머리 주석). this.even: 더미가 고르게 찼나(쉬는 말풍선: 차이가 gap 아래이고
  // 더미마다 donorMin의 절반은 있을 때. 다 바닥나서 쉬는 것이면 '고르게 찼어요'가 거짓이다)
  plan() {
    const rows = this.rows();
    const c = cfg();
    this.even = false;
    if (rows.length < 2) return null;
    let d = rows[0];
    for (const r of rows) if (r.stockW > d.stockW) d = r;
    let rc = null;
    for (const r of rows) if (r !== d && (!rc || r.levelW < rc.levelW)) rc = r;
    if (d.stockW - rc.levelW < c.gap) {
      this.even = rows.every((r) => r.level >= c.donorMin / 2);
      return this.sinkPlan(rows);
    }
    const room = rc.cap - rc.count - rc.inbound;
    const n = Math.min(c.carry, room);
    if (n < 1 || d.stock < c.donorMin + n) return this.sinkPlan(rows);
    return { from: d.i, to: rc.i, n };
  }

  // 4~6단계 모듈의 받는 곳(모듈 haulSink() → { key, stand, min, room(), push(m) }: 4단계 냉동 창고 '창고 일꾼'). 더미를 고르게 할 일이
  // 없을 때 가장 많은 더미(min + 실을 몫 넘게)에서 그리로 나른다. 모듈이 없으면(1~3단계) null
  sinkPlan(rows) {
    let S = null;
    for (const m of this.game.modArr) if (!S && m.haulSink) S = m.haulSink();
    if (!S) return null;
    let d = null;
    for (const r of rows) if (!d || r.stock > d.stock) d = r;
    const n = Math.min(cfg().carry, S.room());
    if (!d || n < 1 || d.stock < S.min + n) return null;
    this.even = false;
    return { from: d.i, to: -1, n, sink: S };
  }

  // 길을 떠난다: 몫을 잡고 주는 더미 곁으로
  start(p) {
    const g = this.game;
    const from = g.lines[p.from];
    const to = g.lines[p.to];
    this.trip = { from: p.from, to: p.to, n: p.n, sink: p.sink || null };
    boardOf(g).claim(this, from.laser.heap, p.n, p.sink ? p.sink.key : to.laser.heap, p.n, tiers().hauler);
    this.note({ ev: 'go', from: p.from, to: p.to, n: p.n });
    this.bubbleT = 0;
    this.state = 'toDonor';
    this.idleT = 0;
    this.blockT = 0;
    this.planT = cfg().replan;
    if (!this.walkTo(this.standAt(p.from, p.to))) this.giveUp();
  }

  // 빈손으로 길을 그만둔다(주는 더미가 바닥났다, 길이 없다): 몫을 풀고 쉬는 자리로
  giveUp() {
    boardOf(this.game).release(this);
    this.trip = null;
    this.note({ ev: 'stop' });
    this.goRest();
  }

  goRest() {
    this.state = 'rest';
    this.planT = cfg().replan;
    if (!this.walkTo(this.restSpot())) {
      this.path = [];
      this.goal = null;
      this.planT = RETRY;
    }
  }

  // 다 실었다(또는 더 실을 것이 없다): 받는 쪽을 다시 보고(실은 사이 다른 더미가 훨씬 모자라졌으면 그리로) 떠난다
  depart() {
    const tr = this.trip;
    if (tr.sink) {
      this.bandK = this.game.reduceMotion ? 1 : 0;
      this.goRecv();
      return;
    }
    const rows = this.rows();
    const cur = rows.find((r) => r.i === tr.to);
    let rc = null;
    for (const r of rows) if (r.i !== tr.from && r.cap - r.count - r.inbound > 0 && (!rc || r.levelW < rc.levelW)) rc = r;
    const curRoom = cur ? cur.cap - cur.count - cur.inbound : 0;
    if (rc && rc.i !== tr.to && (!cur || curRoom < 1 || rc.levelW < cur.levelW - cfg().gap * SWITCH)) {
      tr.to = rc.i;
      this.note({ ev: 'redirect', to: rc.i });
    }
    // 띠를 묶는 순간 살짝 조여든다(동작 줄이기면 바로 묶인 채로)
    this.bandK = this.game.reduceMotion ? 1 : 0;
    this.goRecv();
  }

  // 든 짐을 내려놓으러 받는 더미(trip.to) 곁으로. 몫은 실제로 든 수로 옮긴다. 길이 없으면 자리가 있는 다른 더미로(가장 모자란 차례,
  // 실어 온 더미도), 다 안 되면 그 자리에서 기다렸다가 다시(update)
  goRecv() {
    const g = this.game;
    const tr = this.trip;
    const bd = boardOf(g);
    this.state = 'toRecv';
    this.blockT = 0;
    // 모듈의 받는 곳(냉동 창고): 그 곁으로
    if (tr.sink) {
      bd.redirect(this, tr.sink.key, this.load.count, tiers().hauler);
      if (this.walkTo(tr.sink.stand)) return true;
      tr.sink = null;
      tr.to = tr.from;
    }
    const order = [tr.to];
    const rows = this.rows().filter((r) => r.i !== tr.to && r.cap - r.count > 0).sort((a, b) => a.levelW - b.levelW || a.i - b.i);
    for (const r of rows) order.push(r.i);
    for (const i of order) {
      if (!this.walkTo(this.standAt(i, i === tr.from ? -1 : tr.from))) continue;
      if (i !== tr.to) {
        tr.to = i;
        this.note({ ev: 'redirect', to: i });
      }
      bd.redirect(this, g.lines[i].laser.heap, this.load.count, tiers().hauler);
      return true;
    }
    bd.redirect(this, g.lines[tr.to].laser.heap, this.load.count, tiers().hauler);
    this.path = [];
    this.goal = null;
    return false;
  }

  // 받는 더미가 꽉 찼다: 자리가 있는 다른 더미(실어 온 더미 포함) 가운데 가장 모자란 곳으로 돌린다. 돌렸으면 true
  retarget() {
    const tr = this.trip;
    let rc = null;
    for (const r of this.rows()) {
      if (r.i === tr.to || r.cap - r.count <= 0) continue;
      if (!rc || r.levelW < rc.levelW) rc = r;
    }
    if (!rc) return false;
    tr.to = rc.i;
    this.note({ ev: 'redirect', to: rc.i });
    return this.goRecv();
  }

  // 다 내려놓았다: 몫을 풀고 지금 자리에서 다음 길을 고른다(없으면 쉬는 자리로)
  finish() {
    const g = this.game;
    boardOf(g).release(this);
    this.trip = null;
    this.trips++;
    const p = this.plan();
    if (p) this.start(p);
    else this.goRest();
  }

  note(e) {
    e.t = Math.round(this.game.stats.time * 100) / 100;
    this.log.push(e);
    if (this.log.length > LOG_MAX) this.log.shift();
  }

  // ── 매 프레임 ──
  update(dt, t) {
    const g = this.game;
    const c = cfg();
    this.t -= dt;
    if (this.mapChanged()) this.remap();
    switch (this.state) {
      case 'rest': {
        if (this.path.length) this.walk(dt);
        else {
          this.speed = 0;
          // 쉬는 동안은 화면 쪽을 본다(썰매는 등 뒤)
          this.face(0, dt * 0.5);
        }
        this.planT -= dt;
        if (this.planT <= 0) {
          this.planT = c.replan;
          const p = this.plan();
          if (p) this.start(p);
          else if (!this.goal && !this.path.length) {
            // 처음(불러온 판·막 산 판): 쉬는 자리로 걸어간다
            const r = this.restSpot();
            const q = this.root.position;
            if (Math.hypot(q.x - r[0], q.z - r[1]) > 0.3) this.walkTo(r);
            else this.goal = r;
          }
        }
        break;
      }
      case 'toDonor': {
        if (this.walk(dt)) {
          this.state = 'load';
          this.idleT = 0;
          this.t = 0;
          this.avatar.play('interact', 1.4);
        } else {
          // 가는 동안 주는 더미가 바닥나면(플레이어·일꾼이 먼저 집었다) 그만둔다
          this.planT -= dt;
          if (this.planT <= 0) {
            this.planT = c.replan;
            const r = this.rows().find((x) => x.i === this.trip.from);
            if (!r || r.count - r.others < c.donorMin + 1) this.giveUp();
          }
        }
        break;
      }
      case 'load': {
        const tr = this.trip;
        const heap = g.lines[tr.from].laser.heap;
        this.speed = 0;
        this.faceHeap(tr.from, dt);
        // 남길 몫: donorMin + 다른 일꾼이 집으려고 잡아 둔 몫
        const floor = c.donorMin + boardOf(g).onSource(heap, this);
        if (this.load.count >= tr.n || this.load.full) this.depart();
        else if (heap.count > floor) {
          this.idleT = 0;
          if (this.t <= 0) {
            this.load.add(heap.take(), { dur: 0.28, arc: 1.1 });
            boardOf(g).took(this);
            this.t = STEP;
          }
        } else {
          this.idleT += dt;
          if (this.idleT > LOAD_WAIT) {
            if (this.load.count > 0) this.depart();
            else this.giveUp();
          }
        }
        break;
      }
      case 'toRecv':
        if (!this.goal) {
          // 갈 길이 없었다(드문 일): 든 채로 기다렸다가 다시 찾는다
          this.speed = 0;
          this.blockT += dt;
          if (this.blockT > RETRY) this.goRecv();
        } else if (this.walk(dt)) {
          this.state = 'unload';
          this.t = 0;
          this.blockT = 0;
          this.avatar.play('interact', 1.4);
        }
        break;
      case 'unload': {
        const tr = this.trip;
        this.speed = 0;
        if (tr.sink) {
          // 모듈의 받는 곳(냉동 창고): 자리가 있는 동안 한 장씩, 꽉 차면 실어 온 더미 쪽으로 되돌린다
          if (this.load.empty) this.finish();
          else if (tr.sink.room() > 0) {
            if (this.t <= 0) {
              tr.sink.push(this.load.take());
              boardOf(g).gave(this);
              this.moved++;
              this.t = STEP;
              if (this.load.empty) this.note({ ev: 'drop', to: -1, n: tr.n });
            }
          } else {
            tr.sink = null;
            tr.to = tr.from;
            this.goRecv();
          }
          break;
        }
        const heap = g.lines[tr.to].laser.heap;
        this.faceHeap(tr.to, dt);
        if (this.load.empty) this.finish();
        else if (!heap.full) {
          this.blockT = 0;
          if (this.t <= 0) {
            heap.add(this.load.take(), { dur: 0.3, arc: 1.2 });
            boardOf(g).gave(this);
            this.moved++;
            tr.given = (tr.given || 0) + 1;
            this.t = STEP;
            if (this.load.empty) this.note({ ev: 'drop', to: tr.to, n: tr.given });
          }
        } else {
          this.blockT += dt;
          if (this.blockT > BLOCK_WAIT && !this.retarget()) this.blockT = 0;
        }
        break;
      }
      default:
        break;
    }
    this.avatar.update(dt, this.speed, false);
    this.updateSled(false, dt);
    this.updateBands(dt);
    this.updateBubble(dt);
  }

  // 썰매는 수레처럼 끌려온다(player.js updateSled와 같은 셈): 거리를 지키며 일꾼 쪽을 보고, 설비를 뚫지 않게 장애물에 막힌다
  updateSled(snap = false, dt = 0) {
    const g = this.game;
    const p = this.root.position;
    const s = this.sledPos;
    let dx = p.x - s.x;
    let dz = p.z - s.z;
    let d = Math.hypot(dx, dz);
    const yaw = this.root.rotation.y;
    if (snap || d < 1e-3 || d > SLED_DIST * 2.6) {
      dx = Math.sin(yaw);
      dz = Math.cos(yaw);
      d = 1;
      snap = true;
    }
    dx /= d;
    dz /= d;
    let tx = p.x - dx * SLED_DIST;
    let tz = p.z - dz * SLED_DIST;
    if (!snap) [tx, tz] = g.collide(s.x, s.z, tx, tz, 0.4);
    else if (!g.walkable(tx, tz, 0.4)) {
      const a0 = Math.atan2(-dx, -dz);
      for (let i = 1; i < 8; i++) {
        const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 4);
        const cx = p.x + Math.sin(a) * SLED_DIST;
        const cz = p.z + Math.cos(a) * SLED_DIST;
        if (g.walkable(cx, cz, 0.4)) {
          tx = cx;
          tz = cz;
          break;
        }
      }
    }
    const mx = tx - s.x;
    const mz = tz - s.z;
    s.set(tx, DECK_Y, tz);
    this.sled.position.copy(s);
    let fx = p.x - tx;
    let fz = p.z - tz;
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const sr = Math.atan2(fx, fz);
    this.sled.rotation.y = sr;
    // 허리에서 썰매 앞머리까지 끈
    _a.set(p.x - Math.sin(yaw) * 0.26, DECK_Y + 0.55, p.z - Math.cos(yaw) * 0.26);
    _b.set(tx + fx * (SLED_LEN / 2 + 0.06), DECK_Y + 0.3, tz + fz * (SLED_LEN / 2 + 0.06));
    this.rope.userData.span(_a, _b);
    // 짐이 썰매 속도에 한 박자 늦게 휘청인다
    if (dt > 0) {
      const vf = (mx * Math.sin(sr) + mz * Math.cos(sr)) / dt;
      const vs = (mx * Math.cos(sr) - mz * Math.sin(sr)) / dt;
      this.sledLean.update(dt, THREE.MathUtils.clamp(-vs * 0.03, -0.1, 0.1), THREE.MathUtils.clamp(-vf * 0.016, -0.1, 0.1));
    }
  }

  // 실은 짐의 띠: 실어 가는 동안(toRecv)만, 탑마다 한 줄(세 장까지) 또는 두 줄. 묶는 순간 살짝 조여든다
  updateBands(dt) {
    const B = this.bands;
    const n = this.load.count;
    if (this.state !== 'toRecv' || n === 0) {
      B.count = 0;
      return;
    }
    this.bandK = Math.min(1, this.bandK + dt / 0.25);
    const k = this.bandK;
    const sc = 1 + (1 - k) * 0.35;
    let m = 0;
    for (let tw = 0; tw < 2; tw++) {
      const h = Math.max(0, Math.min(this.perTower, n - tw * this.perTower));
      if (!h) continue;
      const z = (tw - 0.5) * SLED_GAP;
      const H = h * STEAK_H;
      const ys = h <= 3 ? [0.5] : [0.28, 0.72];
      for (const f of ys) {
        if (m >= 4) break;
        _p.set(0, -STEAK_H / 2 + H * f, z);
        _s.set(sc, 1, sc);
        _m.compose(_p, _q.set(0, 0, 0, 1), _s);
        B.setMatrixAt(m++, _m);
      }
    }
    B.count = m;
    B.instanceMatrix.needsUpdate = true;
  }

  // 쉬는 동안 더미가 고르면 잠깐 '더미가 고르게 찼어요'(떠 있는 BUBBLE초, 다시 띄우기까지 BUBBLE_GAP초)
  updateBubble(dt) {
    if (this.state === 'rest' && this.even && !this.path.length && this.bubbleGap <= 0) {
      this.bubbleT = BUBBLE;
      this.bubbleGap = BUBBLE + BUBBLE_GAP;
    }
    if (this.bubbleGap > 0) this.bubbleGap -= dt;
    if (this.bubbleT > 0) {
      this.bubbleT -= dt;
      if (this.state !== 'rest') {
        this.bubbleT = 0;
        return;
      }
      const p = this.root.position;
      _p.set(p.x, DECK_Y + 2.05, p.z);
      this.game.ui.bubble('hauler-idle', _p, IDLE_TEXT, 'happy');
    }
  }

  // ── 바깥에서 묻는 것 ──
  // 지금 실어 가는(실으러 가는) 더미와 받는 더미의 라인 번호(없으면 -1). 봇(pickPile)·검사가 본다
  donorIndex() {
    return this.trip ? this.trip.from : -1;
  }

  recvIndex() {
    return this.trip ? this.trip.to : -1;
  }

  // ── 저장 ──
  // 저장 칸 d.hauler = { x, z }(지금 자리). 든 짐은 실어 온 더미 목록 heaps[from]에 접는다(다시 열면 그 더미에서 나온다). 읽기만 한다.
  // heaps를 안 주면 짐을 저장 칸에 따로 적는다(load: 황금 여부, from: 실어 온 라인)
  serialize(heaps) {
    const p = this.root.position;
    const out = { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 };
    if (this.load.count) {
      const from = this.trip ? this.trip.from : 0;
      const list = Array.isArray(heaps) ? heaps[from] || heaps[0] : null;
      if (list) list.push(...this.load.goldFlags());
      else {
        out.load = this.load.goldFlags();
        out.from = from;
      }
    }
    return out;
  }

  // 불러온 판(더미는 이미 채워졌다): 걸을 수 있는 저장 자리면 거기서, 아니면 쉬는 자리에서 빈손으로 다시 고른다.
  // 저장 칸에 d.load가 있으면 실어 온 더미에 채우고 넘치는 몫은 그 라인 밀린 몫으로
  restore(d) {
    const g = this.game;
    boardOf(g).release(this);
    while (this.load.count) g.pools.release(this.load.take());
    this.trip = null;
    this.path = [];
    this.goal = null;
    this.state = 'rest';
    this.planT = 0;
    const p = this.root.position;
    const [rx, rz] = this.restSpot();
    p.set(rx, DECK_Y, rz);
    if (d && typeof d === 'object') {
      const x = finiteNum(d.x);
      const z = finiteNum(d.z);
      // 걷던 길 위의 자리는 장애물에서 0.38 남짓 떨어져 있다(줄 당기기가 0.2마다 본다): 조금 너그럽게 받는다
      if (Number.isFinite(x) && Number.isFinite(z) && g.walkable(x, z, RESTORE_R)) p.set(x, DECK_Y, z);
      if (Array.isArray(d.load) && d.load.length) {
        const i = Number.isInteger(d.from) && g.lines[d.from] ? d.from : 0;
        const line = g.lines[i];
        const list = d.load.slice(0, cfg().carry * 4).map((v) => (v ? 1 : 0));
        const heap = line.laser.heap;
        const before = heap.count;
        heap.refill(list, 'steak');
        g.toBacklog(line, list.slice(heap.count - before));
      }
    }
    // 화면 쪽을 보고 서고 썰매는 등 뒤에
    this.root.rotation.y = 0;
    this.updateSled(true);
  }
}

// 나눔 일꾼 패드 자리(쉬는 자리, 산 순간 튀어나오는 자리)
function padSpot() {
  const def = UNLOCKS.find((u) => u.id === 'hauler');
  return def ? def.pad : [-3.6, 0.8];
}

// 더미 곁 서는 자리 후보(차례가 같은 거리일 때 고르는 순서): 네 변 가운데, 긴 변(남·북)의 양쪽, 네 모서리
function standCandidates(line) {
  const [hx, hz] = line.heap;
  const ex = HEAP_PAD.hx + STAND_OFF;
  const ez = HEAP_PAD.hz + STAND_OFF;
  const cx = HEAP_PAD.hx + CORNER_OFF;
  const cz = HEAP_PAD.hz + CORNER_OFF;
  return [
    [hx + ex, hz], [hx - ex, hz], [hx, hz + ez], [hx, hz - ez],
    [hx - 0.9, hz + ez], [hx + 0.9, hz + ez], [hx - 0.9, hz - ez], [hx + 0.9, hz - ez],
    [hx + cx, hz + cz], [hx - cx, hz + cz], [hx + cx, hz - cz], [hx - cx, hz - cz],
  ];
}
