// 2단계: 부두 시장. 축제를 열면 본 캠프 북동쪽 울타리가 열리고 작은 나무 발판(부두 어귀)에 '부두 시장' 패드가 뜬다
// (game.festivalGate). 시장을 사면 바닷가를 따라 나무 부두가 동쪽으로 깔리고 그 끝에 시장 바닥이 붙는다.
// 시장은 1번 판매대 손님 길(z -1.05) 북쪽에만 선다: 손님 길과 구경꾼 1~3번 자리는 그대로다. 시장에서 사는 것:
//   lineC    3번 손질대: 로봇팔 3호가 참치를 레일에 걸고 레이저가 썰어 3번 더미에 쌓는다(손이 안 가는 줄)
//   sushi    초밥 바: 재료 칸에 스테이크를 놓고 도마 발판에 서 있으면 한 장씩 초밥 한 접시가 되어 카운터로 간다
//   chef     초밥 장인: 도마 발판 대신 장인이 썬다(더 빨리)
//   worker3  일꾼 3호: 3번 더미 → 초밥 재료 칸
//   stage    해체쇼 무대: 대왕 참치를 무대 도마 위에서 해체한다(구경꾼 팁이 부두 돈다발로)
//   tour     관광 썰매: 몇 분마다 관광객이 몰려와 초밥을 잔뜩 산다(러시)
//   belt     회전 초밥: 장인이 더 빨리 썰고, 카운터가 더 많이 담고(늘어난 몫은 카운터 서쪽 띠를 타고 돈다), 손님이 더 자주 온다
//   (강철 작살 harpoon2는 harpoon.js·giant.js가 해금을 직접 본다. 박람회 expo는 game.js가 끝을 맡는다)
// 시장 조 일판(wireCrew): 일꾼 3호와 포장 일꾼(harbor.js)이 일 목록에서 고른다(helpers.js makePlanner, game.helperJobs).
//   일꾼 3호: 3번 더미 → 초밥 재료 칸(제 일) · 포장대 쟁반. 포장 일꾼: 3번 더미 → 포장대 쟁반(제 일) · 초밥 재료 칸 · 선반 → 배(harbor.js crateJobs).
//   시장 조 승진(promo2) 뒤 반장: 품 ×1.5·별 모자(helpers.js가 입힌다), 가장 많은 더미(1·2번이 3번보다 많으면)에서 멀리 날라 오고(far),
//   포장 일꾼은 부두 깔판에 상자를 미리 쌓는다(harbor.js). 일꾼은 곧게 걷는다: 기계(포장대·3번 더미·깔판)를 가로지르는 길과 먼 더미 길은
//   steer가 거쳐 갈 자리를 넣는다. crewStat: 일꾼마다 쉰 몫(일 없이 서 있거나 빈 더미·막힌 받는 곳에서 기다린 시간)과 고른 일(검사용)
import * as THREE from 'three';
import { DECK_Y, ECON, CAMP, MARKET, HARBOR, LINES, HEAP_PAD, CAMERA, HARPOONS, ZONES, inZone, asList } from './config.js';
import { Stack, layouts } from './stack.js';
import { Shop } from './shop.js';
import { Helper, roomOf } from './helpers.js';
import { CashPile } from './cash.js';
import { RobotArm } from './robotarm.js';
import { STEAK_H } from './art/items.js';
import { DISH_H } from './art/dishes.js';
import { makeFootButton, pressFootButton } from './art/machines.js';
import { makeBoardwalk, makeShopBanner, makeShowStage, makeSushiCounter, makeSushiBoard, makeTourSled, makeArch, makeFishStall, makeSushiBelt } from './art/market.js';
import { staticTunaGeometry, tunaMaterials } from './art/tuna.js';
import { touristLook } from './art/people.js';
import { addRoad } from './art/decor.js';
import { Puffs, ease } from './fx.js';
import { workBar } from './ui.js';
import { DECAL } from './textures.js';
import { clock } from './tide.js';
import { PALLET_AT } from './harbor.js';

const S = MARKET.sushi;
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _belt = { x: 0, y: 0, z: 0, s: 1 };
const rect = (r) => [r.x0, r.x1, r.z0, r.z1];
// 도마 발판 크기(그릴 발판과 같은 배율)
const BTN_SCALE = 0.86;
// 회전 초밥 띠: 카운터 서쪽(도마대 쪽)에 붙인 길이 len의 띠. x: 카운터 가운데에서 띠 가운데까지(서쪽 -), top: 띠 윗면 높이(바닥 기준).
// 카운터에 다 못 올리는 접시(sushi.counterCap 넘는 몫)가 scale배로 줄어 띠를 타고 남쪽으로 돈다(끝에서 작아져 들어가고 처음에서 나온다)
const BELT = { len: 3.3, x: -0.64, top: 0.86, scale: 0.4, fade: 0.22 };
// 회전 초밥을 산 뒤의 보통 초밥 손님(간격만 짧게, 관광객 러시는 그대로)
const BELT_CUSTOMER = { interval: ECON.sushi.customer.interval.map((v) => v * ECON.belt.customerMult), want: ECON.sushi.customer.want };

// ───── 시장 조 일판 ─────
// 일꾼이 서는 자리: 일꾼 3호가 포장대 쟁반에 넣는 자리(쟁반 동쪽 끝), 포장 일꾼이 초밥 재료 칸에 넣는 자리(사람이 서는 자리 남서쪽 곁)
const W3_PACK = [22.6, -7.3];
const PH_SUSHI = [26.6, -6.9];
// 반장이 먼 더미(1·2번)로 오가는 길: 시장 → 3번 레이저와 로봇팔 3호 사이 → 시장 아치 → 부두 → 본 캠프 어귀 → 1번 더미 동쪽.
// x가 줄어드는 차례다(시장 → 캠프). 2번 더미로 갈 때는 1번 더미 동쪽에서 남쪽으로 하나 더(FAR_SOUTH).
const FAR_PATH = [[17.0, -6.4], [14.4, -6.15], [12.6, -6.15], [11.6, -6.4], [4.4, -6.45], [3.6, -6.45], [1.2, -2.5]];
const FAR_SOUTH = [1.2, 4.5];
// 먼 더미에서 집을 때 그 더미에 남기는 수(나눔 일꾼의 주는 쪽 하한과 같다: 그 줄 판매대 몫)
const farKeep = () => ECON.core.hauler.donorMin;
// 먼 더미 일의 걸음 값: 일판 점수의 걸음 대신 이만큼만 뺀다. 3번 더미에 품 절반도 없을 때만 멀리 간다
const FAR_COST = 0.4;
// 쟁반이 바닥났을 때(초밥 재료 칸 STARVE.sushi장 아래, 포장대 쟁반 ECON.packer.pack장 아래) 3번 더미 일에 더하는 급함 점수: 한두 장이라도 날라 기계를 살린다
const STARVE = { sushi: 4 };
const STARVE_BONUS = 0.2;
// 3번 더미 차례의 장수 셈(heapBal)이 멈추는 끝: 한쪽 쟁반이 오래 막혀 있던 뒤에도 다른 쪽이 이만큼만 먼저 가져가고 다시 번갈아 받는다
const HEAP_BAL = 12;
// 곧게 걷는 일꾼이 비켜 갈 기계(막는 자리)와 그 둘레의 거쳐 갈 자리: 포장대 몸체(남동쪽 모서리), 3번 더미 탑 자리(북동쪽), 부두 깔판(남동쪽)
const HEAP_C = LINES[2].heap;
const DETOURS = [
  { ...HARBOR.packer.body, via: [24.1, -7.6] },
  { x0: HEAP_C[0] - HEAP_PAD.hx, x1: HEAP_C[0] + HEAP_PAD.hx, z0: HEAP_C[1] - HEAP_PAD.hz, z1: HEAP_C[1] + HEAP_PAD.hz, via: [20.6, -5.2] },
  { ...PALLET_AT.body, via: [25.45, -10.62], pallet: true },
];
// 일꾼 몸 반지름(막는 자리를 이만큼 넓혀 본다)
const STEER_R = 0.3;
// 시장(·항구) 쪽 1, 부두 0, 본 캠프 -1
const side = (x) => (x >= 11.9 ? 1 : x >= 3.9 ? 0 : -1);

// 선분 (ax, az) → (bx, bz)가 r만큼 넓힌 상자 b를 지나나(Liang–Barsky)
function crosses(ax, az, bx, bz, b, r) {
  const dx = bx - ax;
  const dz = bz - az;
  let t0 = 0;
  let t1 = 1;
  const clip = (p, q) => {
    if (p === 0) return q >= 0;
    const t = q / p;
    if (p < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  return clip(-dx, ax - (b.x0 - r)) && clip(dx, b.x1 + r - ax) && clip(-dz, az - (b.z0 - r)) && clip(dz, b.z1 + r - az) && t0 <= t1;
}

// 일꾼이 쉬고 있나(쉰 몫을 재는 셈): 할 일이 없어 서 있음, 고른 더미가 비어 기다림, 받는 곳이 막혀 기다림. 걷는 동안은 일로 친다
export function crewIdle(h) {
  if (h.state === 'load') return h.idle > 0;
  if (h.state === 'unload') return h.blockT > 0;
  if (h.state === 'toSource') return !h.planned && !h.via.length && !h.route.length && h.speed < 0.3;
  return false;
}

export class Market {
  constructor(game, animate) {
    this.game = game;
    const g = game;
    // 부두: 축제 때 깐 어귀(landing)에 이어 동쪽 끝까지. 시장과 붙는 동쪽 끝도 난간을 세운다(시장 북쪽은 물이다)
    const L = MARKET.landing;
    this.wharf = makeBoardwalk({ x0: L.x1, x1: CAMP.wharf.x1, z0: CAMP.wharf.z0, z1: CAMP.wharf.z1 }, { seed: 3 });
    g.scene.add(this.wharf);
    if (animate) g.riseIn(this.wharf);
    // 시장 바닥: 1번 판매대 손님 길 그림(눈길)보다 살짝 위에 깐다(길이 바닥 위로 비치지 않게)
    this.floor = g.camp.addArea('market', CAMP.market, animate, DECK_Y + 0.009);
    g.walkRects.push(rect(CAMP.wharf), rect(CAMP.market));
    g.camp.marketFences(animate);
    // 시장 자리의 전나무·눈 식물을 치운다
    g.clearProps(g.world.market, animate);
    // 1번 판매대 손님은 시장 동쪽 끝 너머에서 나타나고 사라진다(시장 카운터 옆에서 툭 튀어나오지 않게)
    const A = g.tables[0] && g.tables[0].shop;
    if (A) {
      const z = A.cfg.spawn[1];
      A.cfg.spawn = [MARKET.tableASpawnX, z];
      A.cfg.exit = A.cfg.exit.map(([x, ez], i, arr) => (i === arr.length - 1 ? [MARKET.tableASpawnX, ez] : [x, ez]));
    }
    // 장식: 시장 깃발 간판 둘(부두 끝 시장 입구), 등불 기둥
    this.banners = [];
    const flag = (text, x, z, opts) => {
      const b = makeShopBanner(text, opts);
      b.position.set(x, DECK_Y, z);
      b.rotation.y = CAMERA.yaw;
      g.scene.add(b);
      if (animate) g.popIn(b, 0.7);
      this.banners.push(b);
      return b;
    };
    flag('참치', 12.3, -5.15, { bg: '#d9564c' });
    // 입구 아치(부두 끝)와 남서쪽 구석의 생선 노점, 구석 소품
    this.arch = makeArch(2.5, '부두 시장');
    this.arch.position.set(MARKET.arch[0], DECK_Y, MARKET.arch[1]);
    g.scene.add(this.arch);
    if (animate) g.popIn(this.arch, 0.7);
    for (const z of [-1.25, 1.25]) g.obstacles.push({ x: MARKET.arch[0], z: MARKET.arch[1] + z, r: 0.14 });
    this.stall = makeFishStall(staticTunaGeometry(1), tunaMaterials().body);
    this.stall.position.set(MARKET.stall[0], DECK_Y, MARKET.stall[1]);
    g.scene.add(this.stall);
    if (animate) g.popIn(this.stall, 0.7);
    g.obstacles.push({ x0: MARKET.stall[0] - 0.6, x1: MARKET.stall[0] + 0.6, z0: MARKET.stall[1] - 1.05, z1: MARKET.stall[1] + 1.05 });
    this.props = g.decor.addMarket(animate);
    this.lineC = null;
    this.armC = null;
    this.sushi = null;
    this.stage = null;
    this.tour = null;
    this.worker3 = null;
    this.t = 0;
    // 목표 안내의 '대왕 참치 1:30 뒤' 줄(셈과 남은 초가 바뀔 때만 다시 짓는다: waitText)
    this.waitLine = { got: -1, need: -1, sec: -1, text: '' };
    // 시장 조 일판: 마지막으로 짠 설비 모양, 일꾼마다 잰 값(crewStats)
    this.crewSig = '';
    this.crewStat = {};
    // 3번 더미를 먼저 받을 차례의 일꾼(heapStock). 저장하지 않는다(다시 열면 먼저 고르는 쪽부터)
    this.heapTurn = null;
    this.heapBal = 0;
    // 해금이 설 때마다(불러올 때도) 설비 모양이 바뀌었으면 일판을 다시 짠다. 시장 조 승진을 사면 부두 깔판이 선다
    g.on('unlock', (id, anim) => this.wireCrew(anim && id === 'promo2'));
  }

  // ── 해금 ──
  addLineC(animate) {
    const g = this.game;
    const line = g.addLine(2, animate);
    const arm = new RobotArm(g, line, animate);
    if (g.flags.turbo) arm.setTurbo(true);
    if (g.unlocked.has('twin')) arm.setTwin(true);
    g.arms.push(arm);
    this.lineC = line;
    this.armC = arm;
  }

  addSushi(animate) {
    this.sushi = new SushiBar(this.game, this, animate);
  }

  addWorker3(animate) {
    const g = this.game;
    if (!this.sushi || !this.lineC || this.worker3) return;
    const pad = g.padPos('worker3');
    this.worker3 = new Helper(g, {
      start: animate ? pad : this.lineC.source.stand,
      source: this.lineC.source,
      sink: this.sushi.sink,
      label: 'worker3',
      scarf: '#d98a3c',
      // 한 번에 ECON.sushi.workerCarry장씩 나른다. 품이 너무 작으면 장인이 써는 빠르기를 못 따라간다
      carry: ECON.sushi.workerCarry,
    });
    this.wireCrew();
  }

  // ── 시장 조 일판 ──
  // 설비 모양이 바뀌었으면 일꾼 3호·포장 일꾼의 일 목록을 다시 짠다(game.helperJobs). 시장 조 승진을 샀으면 부두 깔판을 먼저 세운다
  // (animate: 지금 산 승진이면 깔판이 튀어나온다). 해금마다(불러올 때도) 불리고, 모양이 그대로면 아무것도 안 한다
  wireCrew(animate = false) {
    const g = this.game;
    const H = g.harbor;
    const promo = g.promoted('market');
    if (promo && H && H.packer && !H.pallet) H.promote(animate);
    const sig = [!!this.sushi, !!this.lineC, !!this.worker3, !!H, !!(H && H.packer), !!(H && H.ship), !!(H && H.crane), !!(H && H.pallet), !!(H && H.packhand), promo, g.lines.length].join();
    if (sig === this.crewSig) return;
    this.crewSig = sig;
    if (this.worker3 && this.lineC) g.helperJobs(this.worker3, this.crewJobs('worker3'), { rest: this.lineC.source.stand });
    if (H && H.packhand && this.lineC) g.helperJobs(H.packhand, this.crewJobs('packhand'), { rest: HARBOR.heapStand });
  }

  // 일꾼 하나(label)의 일 목록. 차례가 같은 점수일 때의 순서다(제 일 → 다른 쟁반 → 상자 일 → 먼 더미)
  crewJobs(label) {
    const g = this.game;
    const H = g.harbor;
    const P = H && H.packer;
    const B = this.sushi;
    const T = ECON.core.tier;
    const w3 = label === 'worker3';
    // 3번 더미에서 서는 자리: 일꾼 3호는 동쪽 가장자리, 포장 일꾼은 북쪽 가장자리
    const src = { ...this.lineC.source, stand: w3 ? this.lineC.source.stand : HARBOR.heapStand };
    const sushi = B ? this.sushiSink(w3 ? S.inStand : PH_SUSHI) : null;
    const pack = P ? this.packSink(w3 ? W3_PACK : HARBOR.packer.handStand) : null;
    // 쟁반이 바닥나 기계(장인·포장대)가 곧 멈추면 급하다: 한두 장이라도 고르게 점수를 더한다(덮밥 일꾼의 미식가 급함과 같은 셈)
    // 제 일은 3번 더미를 차례대로(heapStock), 다른 쟁반 일은 맞은편 일꾼의 한 번 몫을 남기고 남는 것만(heapSpare) 집는다
    const prepSushi = () => g.mods.party?.railFill() && B.in.space() >= STARVE.sushi;
    const sushiJob = sushi && {
      id: 'sushi', tier: T.sushi, primary: w3, kind: 'steak', source: src, sink: sushi,
      want: () => roomOf(B.in), stock: (h) => (w3 || prepSushi() ? this.heapStock(h) : this.heapSpare(h)),
      bonus: () => prepSushi() ? ECON.party.crew.rank.party : this.starving('sushi') ? STARVE_BONUS : 0,
    };
    const packJob = pack && { id: 'pack', tier: T.packer, primary: !w3, kind: 'steak', source: src, sink: pack, want: () => roomOf(P.in), stock: (h) => (w3 ? this.heapSpare(h) : this.heapStock(h)), bonus: () => (this.starving('pack') ? STARVE_BONUS : 0) };
    const jobs = (w3 ? [sushiJob, packJob] : [packJob, sushiJob]).filter(Boolean);
    if (!w3 && H) jobs.push(...H.crateJobs());
    // 반장(시장 조 승진): 가장 많은 더미가 1·2번이면 거기서 제 쟁반으로 멀리 날라 온다.
    // 먼 길은 제 쟁반 몫만: 포장 일꾼이 먼 더미 스테이크를 초밥으로 돌리면 더 값진 상자 몫이 모자란다
    if (g.promoted('market')) {
      const rest = w3 ? this.lineC.source.stand : HARBOR.heapStand;
      const [id, sink, tier, room] = w3 ? ['sushi', sushi, T.sushi, B && B.in] : ['pack', pack, T.packer, P && P.in];
      for (const l of g.lines) {
        if (!l || l === this.lineC || !sink) continue;
        const s = l.source;
        // 일판의 걸음 값(쉬는 자리 → 먼 더미 → 받는 곳 직선 ÷ walk)을 FAR_COST로 바꾼다: 3번 더미가 모자랄 때만 이 일이 앞선다
        const walk = (Math.hypot(s.stand[0] - rest[0], s.stand[1] - rest[1]) + Math.hypot(sink.stand[0] - s.stand[0], sink.stand[1] - s.stand[1])) / ECON.core.board.walk;
        jobs.push({ id: `${id}Far${l.index + 1}`, tier, far: true, kind: 'steak', source: s, sink, want: () => roomOf(room), stock: (h) => Math.max(0, s.stack.count - Math.max(farKeep(), this.crewKeep(s.stack, h))), ok: () => this.fullestHeap() === l, bonus: () => walk - FAR_COST });
      }
    }
    return jobs;
  }

  // 쟁반이 바닥났나: 초밥 재료 칸에 STARVE.sushi장 아래, 포장대 쟁반에 상자 하나 몫(ECON.packer.pack) 아래
  starving(kind) {
    if (kind === 'sushi') return !!this.sushi && this.sushi.in.count < STARVE.sushi;
    const P = this.game.harbor && this.game.harbor.packer;
    return !!P && P.in.count < ECON.packer.pack;
  }

  // 3번 더미 차례: 일꾼 3호와 포장 일꾼이 같은 더미를 기다리면 번갈아 받는다(안 그러면 한 장으로도 일을 고르는 포장 일꾼이
  // 먼저 집어 초밥 재료가 모자란다). 차례인 일꾼이 가져갈 참인 동안(wantsHeap) 다른 일꾼에게 더미는 비어 보인다.
  // 차례는 장수로 정한다(heapTick: 덜 가져간 쪽). 나르기 횟수로 번갈면 품이 큰 일꾼 3호가 더 가져간다
  heapStock(h) {
    const heap = this.lineC.source.stack;
    const turn = this.heapTurn;
    if (turn && turn !== h && this.wantsHeap(turn)) return 0;
    return Math.max(0, heap.count - this.crewKeep(heap, h));
  }

  // 값 먼저(game.tierKeep): 반장은 그 더미를 포장대보다 윗 등급 쟁반 일이 바라는 동안 reserve장을 남긴다(없으면 0).
  // 쟁반 일만 본다(board.topAbove): 나눔 일꾼이 잡아 둔 몫까지 세면, 바로 이 쟁반들을 먹이려고 실어 온 것을 반장이 못 집는다
  crewKeep(heap, h) {
    const g = this.game;
    const top = g.tierOf('packer');
    return g.board.topAbove(heap, top) > 0 ? g.tierKeep(heap, top, h) : 0;
  }

  // 다른 쟁반 일(일꾼 3호 → 포장대 쟁반, 포장 일꾼 → 초밥 재료 칸)이 3번 더미에서 집어도 되는 수: 그 쟁반이 제 일인 맞은편 일꾼의 한 번 몫
  // (품)을 남기고 남는 것만. 더미가 모자랄 때는 제 일끼리만 나누고, 넉넉할 때(나눔 일꾼·해체쇼 고기)만 서로 거든다. 맞은편 일꾼이 없으면 다 집는다
  heapSpare(h) {
    const H = this.game.harbor;
    const r = h === this.worker3 ? H && H.packhand : this.worker3;
    const n = this.heapStock(h);
    return r ? Math.max(0, n - r.carry.capacity) : n;
  }

  // 일꾼 r이 지금 3번 더미를 가져갈 참인가: 여기서 받는 중이거나, 더미 곁에서 일 없이 쉬는데 더미에 제 몫(품의 1/3, 그 쟁반이 바닥났으면
  // 한 장)이 쌓였고 그 쟁반에 그만한 자리가 있다. 아직 제 몫이 안 쌓였으면 맞은편 일꾼이 그 사이에 집어 가도 된다(둘 다 서 있지 않게)
  wantsHeap(r) {
    const src = this.lineC.source;
    // 제 일만 본다: 다른 쟁반 일(남는 것만 집는 일)로는 맞은편을 막지 않는다
    if (r.state === 'load') return !!r.source && r.source.stack === src.stack && !!r.job && !!r.job.primary;
    if (r.state !== 'toSource' || r.planned || !r.planner) return false;
    const p = r.root.position;
    if (Math.hypot(p.x - src.stand[0], p.z - src.stand[1]) > 4) return false;
    const n = src.stack.count;
    for (const j of r.planner.jobs) {
      if (!j.primary || j.source.stack !== src.stack || j.far || (j.ok && !j.ok())) continue;
      const need = j.bonus && j.bonus() > 0 ? 1 : Math.ceil(r.carry.capacity / 3);
      if (n >= need && j.want(r) >= need) return true;
    }
    return false;
  }

  // 일꾼 h가 제 일로 3번 더미에서 짐을 들고 떠나면 가져간 장수를 적고 다음 차례를 정한다(일꾼 update 뒤마다)
  heapTick(h) {
    const heap = this.lineC && this.lineC.source.stack;
    const was = h.heapWas;
    h.heapWas = !!heap && h.state === 'load' && !!h.source && h.source.stack === heap;
    if (was && !h.heapWas && h.carry.count > 0 && h.job && h.job.primary) {
      const H = this.game.harbor;
      const ph = H && H.packhand;
      const w3 = this.worker3;
      this.heapBal = Math.max(-HEAP_BAL, Math.min(HEAP_BAL, this.heapBal + (h === w3 ? h.carry.count : -h.carry.count)));
      // 덜 가져간 쪽이 다음 차례(같으면 방금 떠난 일꾼의 맞은편)
      const next = this.heapBal > 0 ? ph : this.heapBal < 0 ? w3 : h === w3 ? ph : w3;
      if (next) this.heapTurn = next;
    }
  }

  // 초밥 재료 칸·포장대 쟁반에 넣는 받는 곳(일꾼마다 서는 자리만 다르고 몫 열쇠는 그 쟁반 더미)
  sushiSink(stand) {
    const B = this.sushi;
    return { kind: 'steak', key: B.in, zone: ZONES.sushiIn, stand, canAccept: () => !B.in.full, push: (m) => B.sink.push(m) };
  }

  packSink(stand) {
    const P = this.game.harbor.packer;
    return { kind: 'steak', key: P.in, zone: ZONES.packIn, stand, canAccept: () => !P.in.full, push: (m) => P.feed(m) };
  }

  // 스테이크가 가장 많은 더미(같으면 앞 라인). 3번 더미면 null(멀리 갈 까닭이 없다). 반장의 먼 더미 일이 고른다
  fullestHeap() {
    let best = null;
    for (const l of this.game.lines) if (l && (!best || l.source.stack.count > best.source.stack.count)) best = l;
    return best && best !== this.lineC ? best : null;
  }

  // 곧게 걷는 일꾼 h의 길: 목표(집는 곳·받는 곳·쉬는 자리)로 가다 기계(포장대 몸체·3번 더미 탑·부두 깔판)를 가로지르면 그 둘레 자리를,
  // 시장 ↔ 본 캠프(먼 더미)면 FAR_PATH를 거쳐 가게 h.route에 넣는다. 목표가 바뀔 때와 넣은 길을 다 걸었을 때만 다시 본다(매 프레임 가볍다)
  steer(h) {
    if (h.via.length) return;
    let tgt = null;
    if (h.state === 'toSource') tgt = h.planned ? h.source && h.source.stand : h.rest;
    else if (h.state === 'toSink') tgt = h.sink && h.sink.stand;
    if (!tgt) return;
    if (h.route.length) {
      if (h.steerFor === tgt) return;
      // 가던 길의 목표가 바뀌었다(쉬러 가다 일을 받았다 등): 지금 자리에서 다시 짠다
      h.route.length = 0;
    } else if (h.steerTo === tgt) return;
    const p = h.root.position;
    const a = side(p.x);
    const b = side(tgt[0]);
    if (a !== b) {
      const route = [];
      if (b < a) {
        for (const w of FAR_PATH) if (w[0] < p.x - 0.05) route.push([w[0], w[1]]);
        if (tgt[1] > FAR_SOUTH[1] - 1) route.push([FAR_SOUTH[0], FAR_SOUTH[1]]);
      } else {
        if (p.x < 3.9 && p.z > FAR_SOUTH[1] - 1) route.push([FAR_SOUTH[0], FAR_SOUTH[1]]);
        for (let i = FAR_PATH.length - 1; i >= 0; i--) if (FAR_PATH[i][0] > p.x + 0.05) route.push([FAR_PATH[i][0], FAR_PATH[i][1]]);
      }
      // 먼 길의 첫 토막도 기계를 비킨다(3번 더미 동쪽 자리에서 FAR_PATH 첫 자리로 곧게 가면 3번 더미 탑 모서리를 지난다)
      if (route.length) this.clearLeg(p, route);
      h.route = route;
      h.steerFor = tgt;
      h.steerTo = null;
      return;
    }
    const route = [[tgt[0], tgt[1]]];
    this.clearLeg(p, route);
    if (route.length > 1) {
      route.pop();
      h.route = route;
      h.steerFor = tgt;
      h.steerTo = null;
      return;
    }
    h.steerTo = tgt;
  }

  // p에서 route[0]으로 가는 첫 토막이 기계를 지나면 그 둘레 자리를 앞에 넣는다(넣은 토막도 다시 본다, 세 번까지)
  clearLeg(p, route) {
    for (let k = 0; k < 3; k++) {
      const d = this.detour(p.x, p.z, route[0][0], route[0][1]);
      if (!d) return;
      route.unshift([d.via[0], d.via[1]]);
    }
  }

  // (ax, az) → (bx, bz)를 곧게 가면 지나는 기계(DETOURS: 깔판은 선 판만)가 있으면 그 칸(둘레 자리 via). 이미 그 둘레 자리에 서 있으면 건너뛴다
  detour(ax, az, bx, bz) {
    const pallet = !!(this.game.harbor && this.game.harbor.pallet);
    for (const d of DETOURS) {
      if (d.pallet && !pallet) continue;
      if (Math.hypot(ax - d.via[0], az - d.via[1]) < 0.2) continue;
      if (crosses(ax, az, bx, bz, d, STEER_R)) return d;
    }
    return null;
  }

  // 일꾼 label의 잰 값: 지난 시간 t, 쉰 시간 idle(crewIdle), 일마다 고른 수 trips, 고른 일 차례 log(앞 400개)
  crewTick(label, h, dt) {
    this.heapTick(h);
    const s = this.crewStat[label] || (this.crewStat[label] = { t: 0, idle: 0, trips: {}, log: [], job: null });
    s.t += dt;
    if (crewIdle(h)) s.idle += dt;
    const j = h.job;
    if (j && j !== s.job) {
      s.trips[j.id] = (s.trips[j.id] || 0) + 1;
      if (s.log.length < 400) s.log.push(j.id);
    }
    s.job = j || null;
  }

  // 일꾼마다 { t, idle, share(쉰 몫), trips, log }. reset이면 0부터 다시 잰다
  crewStats(reset = false) {
    const out = {};
    for (const [k, s] of Object.entries(this.crewStat)) out[k] = { t: s.t, idle: s.idle, share: s.t > 0 ? s.idle / s.t : 0, trips: { ...s.trips }, log: [...s.log] };
    if (reset) this.crewStat = {};
    return out;
  }

  addStage(animate) {
    this.stage = new ShowStage(this.game, this, animate);
  }

  addTour(animate) {
    this.tour = new TourDirector(this.game, this, animate);
  }

  // 초밥 바 손님 간격·살 개수(관광객이 몰려오는 동안은 훨씬 잦고 많이, 회전 초밥을 산 뒤로는 보통 손님도 더 자주)
  customerCfg() {
    if (this.tour && this.tour.rushing) return ECON.tour.customer;
    return this.sushi && this.sushi.belt ? BELT_CUSTOMER : ECON.sushi.customer;
  }

  // 시장의 돈다발(초밥 바·해체쇼 무대). 봇과 목표 안내가 판매대 돈다발과 같이 본다
  cashPiles() {
    const out = [];
    if (this.sushi) out.push(this.sushi.cash);
    if (this.stage) out.push(this.stage.cash);
    return out;
  }

  update(dt, t) {
    this.t += dt;
    for (const b of this.banners) b.userData.sway(t);
    if (this.sushi) this.sushi.update(dt, t);
    if (this.worker3) {
      this.steer(this.worker3);
      this.worker3.update(dt, t);
      this.crewTick('worker3', this.worker3, dt);
    }
    if (this.stage) this.stage.update(dt, t);
    if (this.tour) this.tour.update(dt, t);
  }

  // 메뉴·완성 카드 뒤에서도 깃발은 흔들리게(그 밖의 것은 멈춘다)
  idle(t) {
    for (const b of this.banners) b.userData.sway(t);
  }

  redrawSigns() {
    for (const b of this.banners) b.userData.redraw();
    this.arch.userData.redraw();
    if (this.sushi) this.sushi.redraw();
    if (this.stage) this.stage.redraw();
  }

  // 축제 준비처럼 박람회 조건 안내: { at, text } 또는 null(부르는 쪽이 '박람회 준비 · 초밥 n/60 · 해체쇼 m/1'을 쓴다)
  needsTarget(n) {
    const g = this.game;
    const s = g.stats;
    const G = g.giant;
    const p = g.player;
    // 손에 든 것(섞어 실은 품이면 맨 위 줄만 보지 않는다): 스테이크가 하나라도 있으면 스테이크(초밥 재료), 아니면 맨 위 종류
    const kind = g.carryCount('steak') > 0 ? 'steak' : p.carry.count ? p.carry.kind : null;
    const giantOn = !!G && (G.active || G.warning);
    if ((n.shows || 0) > s.shows && this.stage && giantOn) return { at: HARPOONS.main.pos, text: null };
    if ((n.sushi || 0) > s.sushi) {
      if (!this.sushi) {
        const ptr = g.stepPointer('sushi', `박람회 준비 · 초밥 ${Math.min(s.sushi, n.sushi)}/${n.sushi}`);
        if (ptr) return ptr;
      } else {
        // 손에 든 것부터: 스테이크면 재료 칸, (장인 전) 재료가 있으면 도마 발판, 다른 것(구이·덮밥)을 들었으면 그것을 쓸 곳
        // (그 손으로는 더미에서 스테이크를 못 집는다), 빈손이면 더미
        if (kind === 'steak') return { at: S.inStand, text: null };
        if (!this.sushi.chefHired && this.sushi.in.count > 0) return { at: [S.spot.x, S.spot.z], text: null };
        if (kind) return { at: g.handsSpot(kind), text: null };
        const heap = this.steakSource();
        return { at: heap ? heap.stand : null, text: null };
      }
    }
    if ((n.shows || 0) > s.shows) {
      if (!this.stage) {
        const ptr = g.stepPointer('stage', `박람회 준비 · 해체쇼 ${s.shows}/${n.shows}`);
        if (ptr) return ptr;
      } else if (G) return { at: null, text: this.waitText(s.shows, n.shows, G.t) };
    }
    return null;
  }

  // '박람회 준비 · 해체쇼 0/2 · 대왕 참치 1:30 뒤': 셈과 남은 초가 바뀔 때만 다시 짓는다(목표 안내가 매 프레임 부른다)
  waitText(got, need, t) {
    const w = this.waitLine;
    const sec = Math.max(0, Math.ceil(t));
    if (w.got !== got || w.need !== need || w.sec !== sec) {
      w.got = got;
      w.need = need;
      w.sec = sec;
      w.text = `박람회 준비 · 해체쇼 ${got}/${need} · 대왕 참치 ${clock(t)} 뒤`;
    }
    return w.text;
  }

  // 초밥 재료를 집을 더미: 3번 더미에 넉넉하면 거기, 아니면 스테이크가 가장 많은 더미
  steakSource() {
    const g = this.game;
    if (this.lineC && this.lineC.source.stack.count >= 4) return this.lineC.source;
    // 가장 많은 더미(같으면 앞 라인). 목표 안내가 매 프레임 부르니 배열을 만들지 않고 한 번 훑는다
    let best = null;
    for (const l of g.lines) if (l.source.stack.count > 0 && (!best || l.source.stack.count > best.stack.count)) best = l.source;
    return best || (this.lineC ? this.lineC.source : g.lines[0].source);
  }

  // ── 저장 ──
  // 재료 칸·도마 위 스테이크와 일꾼 3호 품은 재료로, 카운터 진열과 아직 돈을 안 낸 손님 바구니는 카운터로 접는다
  serialize() {
    const out = { sushiIn: [], counter: [], cash: [], stageCash: null };
    if (this.sushi) {
      const B = this.sushi;
      out.sushiIn = B.in.goldFlags();
      if (B.onBoard) out.sushiIn.push(B.onBoard.userData.gold ? 1 : 0);
      if (this.worker3) out.sushiIn.push(...this.worker3.carry.goldFlags());
      out.counter = B.shop.stack.goldFlags();
      for (const c of B.shop.queue) for (const m of c.basket.items) out.counter.push(m.userData.gold ? 1 : 0);
      out.cash = B.cash.serialize();
    }
    if (this.stage) out.stageCash = this.stage.cash.serialize();
    return out;
  }

  restore(d) {
    if (!d || typeof d !== 'object') return;
    const g = this.game;
    if (this.sushi) {
      this.sushi.in.refill(asList(d.sushiIn).slice(0, 200), 'steak');
      // 넘치는 재료는 3번(없으면 1번) 더미 밀린 몫으로
      g.toBacklog(this.lineC || g.lines[0], asList(d.sushiIn).slice(this.sushi.in.count).slice(0, 400));
      this.sushi.shop.stack.refill(asList(d.counter).slice(0, 200), 'sushi', 6);
      if (this.sushi.in.count || this.sushi.shop.stack.count) this.sushi.stockedOnce = true;
      if (d.cash !== undefined) this.sushi.cash.restore(d.cash);
    }
    if (this.stage && d.stageCash !== undefined && d.stageCash !== null) this.stage.cash.restore(d.stageCash);
  }
}

// ───────────── 초밥 바 ─────────────
// idle → (재료 한 장, 카운터에 자리, 장인이 섰거나 도마 발판을 밟음) → cut → 초밥 한 접시가 카운터로 → idle
export class SushiBar {
  constructor(game, market, animate) {
    const g = game;
    this.game = g;
    this.market = market;
    const C = S.counter;
    // 카운터: 시장 동쪽 울타리 자리(카운터가 울타리 노릇). 손님은 동쪽에 세 줄로
    const md = makeSushiCounter(C.len);
    md.root.position.set(C.pos[0], DECK_Y, C.pos[1]);
    md.anchor.position.y += DISH_H / 2;
    g.scene.add(md.root);
    this.md = md;
    g.obstacles.push({ x0: C.pos[0] - 0.62, x1: C.pos[0] + 0.62, z0: C.pos[1] - C.len / 2 - 0.15, z1: C.pos[1] + C.len / 2 + 0.15 });
    this.cash = new CashPile(g, S.cash, ZONES.sushiCash, animate);
    const st = g.stats;
    // 초밥을 한 번이라도 썰었나(첫 안내 m2, 빈 카운터 경고). 통계로 판단해 다시 열어도 같다
    this.made = st.sushi;
    this.stockedOnce = st.sushi > 0;
    this.shop = new Shop(g, {
      id: 'S',
      facility: 'sushi',
      model: md,
      kinds: ['sushi'],
      stackLayout: layouts.grid(3, 1, 1.0, 0, DISH_H, 0.12, CAMERA.yaw - Math.PI / 2),
      capacity: ECON.sushi.counterCap,
      queue: { ...S.queue, start: [...S.queue.start] },
      approachZ: S.approachZ,
      spawn: S.spawn,
      exit: S.exit,
      cash: this.cash,
      maxQueue: ECON.sushi.maxQueue,
      zone: ZONES.sushiIn,
      stand: S.inStand,
      customer: () => market.customerCfg(),
      price: (m) => g.dishPrice(m),
      emptyText: '초밥이 떨어졌어요',
      emptyWarn: ECON.sushi.emptyWarn,
      warnReady: () => this.made > 0,
      look: (r) => (market.tour && market.tour.rushing ? touristLook(r) : null),
      onPaid: (c, total) => {
        const before = st.sushi;
        st.sushi += c.basket.count;
        st.sushiRevenue += total;
        if (market.tour && market.tour.rushing) st.tourists++;
        // 박람회 조건(초밥 n접시)이 남은 동안 10접시마다 카운터 위에 몇 접시째인지 띄운다(조건은 박람회 패드의 needs에서 읽는다)
        const need = g.needGoal('sushi');
        if (need > 0 && before < need && Math.floor(Math.min(st.sushi, need) / 10) > Math.floor(before / 10)) {
          g.ui.floatText(_q.set(C.pos[0], DECK_Y + 2.9, C.pos[1]), `초밥 ${Math.min(st.sushi, need)}/${need}`, 'money tip');
        }
      },
    });
    // 손님 눈길(초밥 바 동쪽)
    this.road = addRoad(g.scene, { ...S, queue: S.queue }, { x0: C.pos[0] + 0.35 });
    // 도마대와 재료 쟁반
    const B = S.board;
    const bd = makeSushiBoard(B.len);
    bd.root.position.set(B.pos[0], DECK_Y, B.pos[1]);
    g.scene.add(bd.root);
    this.bd = bd;
    g.obstacles.push({ x0: B.pos[0] - 0.55, x1: B.pos[0] + 0.55, z0: B.pos[1] - B.len / 2 - 0.1, z1: B.pos[1] + B.len / 2 + 0.1 });
    this.in = new Stack(g, bd.anchor, layouts.grid(2, 2, 0.3, 0.26, STEAK_H, 0.3, 0, 0.01), ECON.sushi.inCap);
    this.boardTop = new THREE.Vector3();
    bd.root.updateWorldMatrix(true, true);
    bd.board.getWorldPosition(this.boardTop);
    this.boardTop.y += 0.08;
    // 재료 칸(스테이크를 내려놓는 곳)
    const Z = ZONES.sushiIn;
    this.decal = g.zoneDecal(Z, DECAL.in);
    this.sink = {
      kind: 'steak',
      zone: Z,
      stand: S.inStand,
      // 다른 것을 든 채 재료 칸에 서면(game.interact)
      refuse: '초밥 재료는 스테이크예요',
      accepts: (k) => k === 'steak',
      canAccept: (k = 'steak') => k === 'steak' && !this.in.full,
      push: (m) => {
        this.in.add(m, { dur: 0.3, arc: 0.8 });
        this.stockedOnce = true;
      },
    };
    g.sinks.push(this.sink);
    // 도마 발판: 장인을 쓰기 전에는 여기 서 있어야 썬다
    this.btn = makeFootButton();
    this.btn.scale.setScalar(BTN_SCALE);
    this.btn.position.set(S.spot.x, DECK_Y, S.spot.z);
    g.scene.add(this.btn);
    this.pressed = false;
    this.chefHired = false;
    this.chef = null;
    this.state = 'idle';
    this.t = 0;
    this.chopT = 0;
    this.onBoard = null;
    this.emptyT = 0;
    this.fullT = 0;
    // 회전 초밥(setBelt): { md, base(카운터 탑 배치), n0(탑에 올리는 수), ride(띠에 타는 수), phase(띠가 돈 거리) }
    this.belt = null;
    this.banner = makeShopBanner('초밥', { bg: '#26466d', edge: '#f6c344' });
    this.banner.position.set(C.pos[0] - 0.5, DECK_Y, C.pos[1] + C.len / 2 + 0.45);
    this.banner.rotation.y = CAMERA.yaw;
    g.scene.add(this.banner);
    market.banners.push(this.banner);
    this.puffs = new Puffs(g.scene, 24);
    if (animate) {
      g.popIn(md.root);
      g.popIn(bd.root);
      g.popIn(this.btn);
      g.popIn(this.banner, 0.7);
      this.road.material = this.road.material.clone();
      this.road.material.opacity = 0;
      g.tweens.animate(0.8, (k) => (this.road.material.opacity = k));
    }
  }

  get running() {
    return (this.chefHired && !!this.chef) || this.pressed;
  }

  redraw() {
    if (this.md.root.userData.redraw) this.md.root.userData.redraw();
  }

  // 초밥 장인: 도마 발판이 사라지고 장인이 그 자리에 선다
  hireChef(animate) {
    const g = this.game;
    this.chefHired = true;
    this.pressed = false;
    const btn = this.btn;
    this.btn = null;
    if (btn) {
      if (!animate) btn.removeFromParent();
      else g.tweens.animate(0.3, (k) => btn.scale.setScalar(Math.max(0.01, BTN_SCALE * (1 - k))), { onDone: () => btn.removeFromParent() });
    }
    const a = g.people.makeChef();
    a.root.position.set(S.spot.x, DECK_Y, S.spot.z);
    // 도마(동쪽)를 본다
    a.root.rotation.y = Math.PI / 2;
    g.scene.add(a.root);
    if (animate) g.popIn(a.root);
    this.chef = a;
    g.ejectFromObstacles(g.player);
    // 장인 자리는 이제 막힌 곳이다(플레이어가 장인을 뚫고 서지 않게)
    g.obstacles.push({ x: S.spot.x, z: S.spot.z, r: 0.35 });
  }

  // ── 회전 초밥 ──
  // 카운터 서쪽(도마대와 카운터 사이, 걸을 수 없는 틈)에 띠를 붙이고 카운터 상한을 늘린다. 진열 더미는 하나 그대로다:
  // 앞의 ECON.sushi.counterCap접시는 카운터 탑에, 그 뒤 접시는 줄어서 띠를 탄다(손님은 맨 위부터 사 가니 띠의 접시가 먼저 팔린다).
  // 탑을 키우면 지붕 밑에 닿는다
  setBelt(animate) {
    if (this.belt) return;
    const g = this.game;
    const C = S.counter;
    const md = makeSushiBelt(BELT.len, BELT.top);
    md.root.position.set(C.pos[0] + BELT.x, DECK_Y, C.pos[1]);
    g.scene.add(md.root);
    if (animate) g.popIn(md.root, 0.7);
    g.obstacles.push({ x0: C.pos[0] + BELT.x - 0.2, x1: C.pos[0] + BELT.x + 0.2, z0: C.pos[1] - BELT.len / 2 - 0.2, z1: C.pos[1] + BELT.len / 2 + 0.2 });
    g.ejectFromObstacles(g.player);
    const st = this.shop.stack;
    const n0 = ECON.sushi.counterCap;
    this.belt = { md, base: st.layout, n0, ride: Math.max(1, ECON.belt.counterCap - n0), phase: 0 };
    const B = this.belt;
    // 띠 자리(n0번부터)는 날아가 닿을 때쯤(0.3초 뒤)의 자리로 잡는다: 닿은 뒤로는 update가 띠를 따라 옮긴다
    st.layout = (i) => {
      if (i < n0) return B.base(i);
      const o = this.beltAt(i - n0, B.phase + 0.3 * ECON.belt.speed, {});
      return [o.x, o.y, o.z, 0, Math.PI / 2, 0];
    };
    st.capacity = ECON.belt.counterCap;
  }

  // 띠의 k번째 접시 자리(카운터 진열 더미의 부모 = 카운터 받침 자리 기준). 받침 자리는 길이 방향이 x(북쪽이 +x), 손님 쪽이 +z다.
  // u: 띠 북쪽 끝에서 잰 거리(phase만큼 남쪽으로 돈다). 띠보다 많으면(불러온 판의 넘친 몫) 그 위에 한 겹 더 얹는다
  beltAt(k, phase, out) {
    const B = this.belt;
    const L = BELT.len;
    const layer = Math.floor(k / B.ride);
    const u = (((((k % B.ride) + 0.5) * L) / B.ride + phase) % L + L) % L;
    const e = Math.min(u, L - u) / BELT.fade;
    const fade = e >= 1 ? 1 : e * e * (3 - 2 * e);
    out.x = L / 2 - u;
    // 받침 자리는 카운터 윗면 + 접시 두께 절반(1.015). 띠 윗면에 줄어든 접시 두께 절반만큼 올린다
    out.y = BELT.top + (DISH_H * BELT.scale) / 2 + layer * DISH_H * BELT.scale - this.md.anchor.position.y;
    out.z = BELT.x;
    out.s = BELT.scale * Math.max(0.05, fade);
    return out;
  }

  // 띠를 돌린다: 띠 윗면 무늬와, 띠에 탄 접시(날아가는 중인 것은 건너뛴다)
  updateBelt(dt) {
    const B = this.belt;
    B.phase = (B.phase + dt * ECON.belt.speed) % BELT.len;
    B.md.setRun(B.phase);
    const items = this.shop.stack.items;
    for (let i = B.n0; i < items.length; i++) {
      const m = items[i];
      if (m.userData._flight) continue;
      const o = this.beltAt(i - B.n0, B.phase, _belt);
      m.position.set(o.x, o.y, o.z);
      m.rotation.set(0, Math.PI / 2, 0);
      m.scale.setScalar(o.s);
    }
  }

  update(dt, t) {
    const g = this.game;
    const p = g.player;
    const E = ECON.sushi;
    // 손님 줄과 돈다발(판매대처럼 매 프레임)
    this.shop.update(dt, t);
    this.cash.update(dt);
    if (this.belt) this.updateBelt(dt);
    if (this.btn) {
      this.pressed = inZone(ZONES.sushiSpot, p.x, p.z);
      pressFootButton(this.btn, this.pressed, dt, t);
      if (this.pressed) p.faceTo(this.boardTop.x, this.boardTop.z);
    }
    const run = this.running;
    if (this.state === 'idle') {
      if (run && this.in.count > 0 && this.shop.canAccept('sushi')) {
        const m = this.in.take();
        this.onBoard = m;
        g.scene.attach(m);
        g.tweens.fly(m, this.boardTop.clone(), { dur: 0.22, arc: 0.4 });
        this.state = 'cut';
        this.t = 0;
        this.chopT = 0.12;
      }
    } else if (run) {
      // 발판에서 내려오면 썰던 고기는 도마 위에서 기다린다
      this.t += dt;
      this.chopT -= dt;
      if (this.chopT <= 0) {
        this.chopT = 0.2;
        g.audio.chop(this.boardTop.x, this.boardTop.z);
        g.particles.emit(this.boardTop, { count: 2, colors: ['#ff8f86', '#ffe0d8'], speed: 0.9, up: 1.6, size: 0.045, life: 0.45 });
        const k = this.bd.knife;
        k.rotation.z = 0.5;
        g.tweens.animate(0.12, (u) => (k.rotation.z = 0.5 * (1 - u)));
      }
      if (this.t >= (this.chefHired ? (this.belt ? ECON.belt.chefTime : E.chefTime) : E.selfTime)) this.serve();
    }
    // 발판을 밟고 써는 동안은 한 접시가 얼마나 됐는지 보여 준다
    if (this.pressed && this.state === 'cut') {
      _p.copy(this.boardTop);
      _p.y += 1.6;
      g.ui.bubble('sushi-bar', _p, workBar('sushi', this.t / E.selfTime), 'order work');
    }
    // 막힌 곳 말풍선: 장인이 재료가 없어 서 있다 / 카운터가 꽉 찼다
    const starving = this.chefHired && this.state === 'idle' && this.in.count === 0;
    this.emptyT = starving ? this.emptyT + dt : 0;
    this.fullT = !this.shop.canAccept('sushi') && this.in.count > 0 ? this.fullT + dt : 0;
    const text = this.fullT > E.fullWarn ? '초밥이 밀렸어요' : this.emptyT > E.emptyWarnChef ? '재료가 없어요' : null;
    if (text) {
      _p.copy(this.boardTop);
      _p.y += 1.7;
      g.ui.bubble('sushi-warn', _p, text, 'warn');
    }
    if (this.chef) {
      this.chef.update(dt, 0, false);
      if (this.state === 'cut') this.chef.root.rotation.y = Math.PI / 2 + Math.sin(t * 9) * 0.06;
    }
    this.puffs.update(dt);
  }

  // 도마 위 스테이크가 초밥 한 접시가 되어 카운터 진열로 간다. 재료가 황금이면 황금 초밥
  serve() {
    const g = this.game;
    const m = this.onBoard;
    const gold = !!(m && m.userData.gold);
    if (m) g.pools.release(m);
    this.onBoard = null;
    const dish = g.pools.sushi(gold);
    dish.position.copy(this.boardTop);
    g.scene.add(dish);
    this.shop.push(dish);
    // 띠에 타는 접시는 날아가며 띠 크기로 줄어든다(닿은 뒤 툭 줄지 않게)
    const fl = dish.userData._flight;
    if (this.belt && fl && this.shop.stack.count - 1 >= this.belt.n0) fl.toS = BELT.scale;
    this.made++;
    g.audio.pop(this.boardTop.x, this.boardTop.z);
    this.puffs.emit(this.boardTop, { count: 2, size: 0.12, life: 0.9, up: 1.0, spread: 0.3, color: '#fff7ef' });
    if (this.chefHired) {
      if (this.chef) this.chef.play('flip');
    } else g.player.avatar.play('flip');
    this.state = 'idle';
  }
}

// ───────────── 해체쇼 무대 ─────────────
// 대왕 참치가 이 무대 도마 위로 끌려 나와 해체된다: 스테이크는 가장 모자란 더미부터 채우고(giant.js spillPlan), 구경꾼 팁은 부두 돈다발로 날아온다
class ShowStage {
  constructor(game, market, animate) {
    const g = game;
    this.game = g;
    this.market = market;
    const st = MARKET.stage;
    this.md = makeShowStage();
    this.md.position.set(st.pos[0], DECK_Y, st.pos[1]);
    g.scene.add(this.md);
    this.cash = new CashPile(g, st.cash, ZONES.stageCash, animate);
    this.top = new THREE.Vector3(st.pos[0], DECK_Y + this.md.userData.top, st.pos[1] + 0.05);
    this.hookGiant();
    this.banner = makeShopBanner('해체쇼', { bg: '#d9564c', edge: '#fff4e6', h: 2.7, len: 1.7 });
    this.banner.position.set(st.pos[0] - 2.1, DECK_Y, st.cash[1] + 0.95);
    this.banner.rotation.y = CAMERA.yaw;
    g.scene.add(this.banner);
    market.banners.push(this.banner);
    if (animate) {
      g.popIn(this.md, 0.8);
      g.popIn(this.banner, 0.7);
    }
  }

  // 대왕 참치가 무대로 오게: 끌어올리는 자리를 무대 도마 위로, 잡았을 때 쇼
  hookGiant() {
    const G = this.game.giant;
    if (!G) return;
    G.land.copy(this.top);
    G.onCatch = (at) => this.show(at);
  }

  redraw() {
    if (this.md.userData.redraw) this.md.userData.redraw();
  }

  update(dt) {
    this.cash.update(dt);
  }

  // 구경꾼 팁: 기본 + 부두·시장 구경꾼 머릿수만큼. 쇼 도중에 저장하면 game.serialize가 같은 값을 미리 접어 둔다(GiantTuna.pending)
  tips() {
    let heads = 0;
    for (const c of this.game.crowd) if (c.block === 4 || c.block === 5) heads++;
    return ECON.show.base + heads * ECON.show.perHead;
  }

  show(at) {
    const g = this.game;
    g.giant.spill(at);
    const total = this.tips();
    const n = 10;
    const each = Math.floor(total / n / 10) * 10;
    let left = total;
    _q.copy(at).setY(DECK_Y + 1.2);
    for (let i = 0; i < n; i++) {
      const v = i === n - 1 ? left : each;
      left -= v;
      this.cash.addBill(v, _q, 0.15 + i * 0.07);
    }
    g.addRevenue(total);
    g.stats.shows++;
    g.stats.showRevenue += total;
    g.ui.floatText(_p.copy(at).setY(DECK_Y + 3.2), `해체쇼! +$${total.toLocaleString('en-US')}`, 'money tip big');
    for (const c of g.crowd) if (c.block === 4 || c.block === 5) c.a.cheer(3 + Math.random());
    g.audio.unlock(g.stats.shows === 1 ? 2 : 1);
    // 박람회 조건(해체쇼 n번)이 남은 동안: 몇 번째인지 조금 뒤 무대 위에 띄우고, 첫 알림이 몇 번 더 남았는지 말한다(조건은 박람회 패드의 needs에서)
    const need = g.needGoal('shows');
    const shows = g.stats.shows;
    if (need > 0 && shows <= need) {
      const x = at.x;
      const z = at.z;
      g.after(0.6, () => g.ui.floatText(_p.set(x, DECK_Y + 3.2, z), `해체쇼 ${shows}/${need}`, 'money tip big'));
    }
    // 'show1'은 알림이 실제로 뜰 때 적는다(다른 알림이 떠 있어 버려지면 다음 쇼 때 다시)
    g.notifyOnce('show1', '대왕 해체쇼!', need > shows ? `팁은 부두 돈다발에 · 박람회까지 해체쇼 ${need - shows}번 더` : '구경꾼 팁이 부두 돈다발로 모였어요', 'gold');
  }
}

// ───────────── 관광 썰매 ─────────────
// off → come(썰매가 손님 길로 들어온다) → rush(관광객이 몰려와 초밥을 잔뜩 산다) → leave → off. 4단계 문부터는 오지 않는다.
// 진행 중인 러시는 저장하지 않는다(다음 썰매까지의 시간만 events.tourIn)
class TourDirector {
  constructor(game, market, animate) {
    this.game = game;
    this.market = market;
    this.state = 'off';
    this.t = ECON.tour.first;
    this.k = 0;
    this.rushing = false;
    this.sled = makeTourSled();
    this.sled.visible = false;
    game.scene.add(this.sled);
    this.from = new THREE.Vector3(MARKET.tour.from[0], DECK_Y, MARKET.tour.from[1]);
    this.stop = new THREE.Vector3(MARKET.tour.stop[0], DECK_Y, MARKET.tour.stop[1]);
    void animate;
  }

  get warning() {
    return this.state === 'come';
  }

  update(dt, t) {
    const g = this.game;
    const T = ECON.tour;
    switch (this.state) {
      case 'off':
        // 4단계 문(참치 파티)부터 관광 썰매가 더 오지 않는다(시계가 줄지 않는다: 난수도 쓰지 않는다). 와 있던 썰매는 마저 돌아간다
        if (g.unlocked.has('partygate')) break;
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'come';
          this.k = 0;
          this.sled.visible = true;
          this.sled.position.copy(this.from);
          // 첫 관광 썰매는 크게, 그 뒤로는 짧은 배너(몇 분마다 온다)
          const first = !g.firsts.has('tour1');
          g.firsts.add('tour1');
          g.announce('관광 썰매가 와요!', '초밥을 잔뜩 사 갈 거예요 · 재료를 채워요', 'tour', { compact: !first });
          g.audio.tide();
          g.buzz([25, 30, 25]);
        }
        break;
      case 'come': {
        this.k += dt / T.drive;
        const e = ease.inOutCubic(Math.min(1, this.k));
        this.sled.position.lerpVectors(this.from, this.stop, e);
        this.sled.position.y = DECK_Y + Math.abs(Math.sin(t * 9)) * 0.03 * (1 - e);
        if (this.k >= 1) {
          this.state = 'rush';
          this.t = T.dur;
          this.rushing = true;
          // 러시 동안 관광객은 썰매에서 내려 줄을 선다(평소 손님은 동쪽 먼 길에서 온다)
          const sb = this.market.sushi;
          if (sb) {
            sb.shop.cfg.spawn = [this.stop.x - 0.6, this.stop.z - 0.2];
            sb.shop.spawnT = 0;
          }
          g.cheer(0.6, 1.4);
        }
        break;
      }
      case 'rush':
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'leave';
          this.k = 0;
          this.rushing = false;
          const sb = this.market.sushi;
          if (sb) sb.shop.cfg.spawn = S.spawn;
        }
        break;
      case 'leave': {
        this.k += dt / T.drive;
        const e = ease.inOutCubic(Math.min(1, this.k));
        this.sled.position.lerpVectors(this.stop, this.from, e);
        if (this.k >= 1) {
          this.sled.visible = false;
          this.state = 'off';
          this.t = T.every[0] + Math.random() * (T.every[1] - T.every[0]);
        }
        break;
      }
      default:
        break;
    }
  }

  statusText() {
    if (this.state === 'come') return '관광 썰매가 와요';
    if (this.state === 'rush') return `관광객이 몰려와요 · ${clock(this.t)}`;
    return null;
  }

  // 저장 조각: 다음 썰매까지 남은 초. 진행 중인 썰매는 되살리지 않고, 이번 차례가 끝나기까지 남은 시간에 짧은 간격(every[0])을
  // 더해 적는다. 다시 열 때는 ECON.tour.resumeClamp 범위에 맞춘다(그래서 다시 열면 다음 썰매가 조금 일찍 올 수 있다)
  serialize() {
    const T = ECON.tour;
    const gap = T.every[0];
    if (this.state === 'off') return Math.max(0, this.t);
    if (this.state === 'come') return (1 - this.k) * T.drive + T.dur + T.drive + gap;
    if (this.state === 'rush') return Math.max(0, this.t) + T.drive + gap;
    if (this.state === 'leave') return (1 - this.k) * T.drive + gap;
    return T.resumeIn;
  }

  restore(v) {
    const [a, b] = ECON.tour.resumeClamp;
    this.t = typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : ECON.tour.resumeIn;
  }
}
