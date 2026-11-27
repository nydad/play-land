// 2단계 항구(두 번째 지도 확장). 시장 북쪽 바다 위에 나무 부두를 깔고, 그 북쪽 끝에 수출선이 댄다(game.harbor, config HARBOR).
//   harbor   항구: 부두 바닥·난간·말뚝·계선주·간판·등대·수출 돈다발. 걸을 바닥(walkRects)과 화면 북쪽 끝(CAMERA.bounds.zHarbor)이 넓어진다
//   packer   포장대: 쟁반에 스테이크를 넣으면(어느 더미 것이든, 황금 그대로) 6장씩 2.5초에 상자 하나로 싸서 선반에 놓는다(8개까지).
//            혼자 돈다(발판 없음). 셋 이상 황금이면 황금 상자
//   ship     수출선: 몇 분마다 와서 대고, 싣는 칸에 서 있으면 들고 있는 상자가 한 개씩 배로 날아간다. 가득 실으면 1.5배를 받고 바로 떠난다.
//            시간이 다 되면 실은 것만 제값에 받고 떠난다(놓친 배). stats.ships는 가득 실은 배만 센다(박람회 조건)
//   crane    항구 크레인: 선반의 상자를 대 있는 배에 ECON.crane.cycle초에 하나꼴로 싣는다(한 번에 ECON.crane.batch개씩 매달고
//            cycle × batch초에 한 바퀴. 부두 깔판이 있으면 깔판 상자부터)
//   packhand 포장 일꾼: 일판(market.js wireCrew)으로 일을 고른다. 포장대 쟁반(제 일) · 초밥 재료 칸 · 대 있는 배에 선반 상자 싣기
//            (크레인이 없거나 남은 시간이 ECON.ship.almost초 안일 때만, 한 번에 CRATE_TRIP개)
//   promo2   시장 조 승진: 부두 깔판(Pallet)이 싣는 칸 서쪽 끝에 선다. 반장(포장 일꾼)이 배가 없는 동안 선반 상자를 깔판에 미리
//            쌓아 두고(선반이 비어 포장대가 쉬지 않는다), 배가 대면 크레인과 싣는 칸에 선 사람이 깔판 상자부터 싣는다. 배가 안 받을 때 싣는 칸에서
//            든 상자를 내려놓으면 깔판에 얹힌다
// 저장(serialize/restore): 일꾼 품·기계 속은 그 앞 단계로 접는다(요리 마당과 같은 약속). 포장 일꾼 품의 스테이크·싸는 중인 6장 → 쟁반,
// 포장 일꾼 품의 상자·크레인에 매단 상자 → 선반, 깔판 상자 → pallet 칸(깔판이 없는 판이면 선반으로). 쟁반에 다 못 들어가는 스테이크는
// 3번 더미 밀린 몫으로, 선반 상한 위 HARBOR_SAVE_OVER개를 넘는 상자는 스테이크 6장씩으로 풀어 같은 곳으로(foldHarbor). 상자 하나는 한 칸에만
// 적힌다(다시 열어도 늘지 않는다). 대 있던 배는 남은 시간·실은 상자째로 다시 선다(다시 열어도 기다리는 것보다 빠르지 않다)
import * as THREE from 'three';
import { DECK_Y, ECON, HARBOR, ZONES, CAMERA, inZone, finiteNum } from './config.js';
import { Stack, layouts } from './stack.js';
import { Helper, roomOf } from './helpers.js';
import { CashPile } from './cash.js';
import { STEAK_H } from './art/items.js';
import { makeQuay, makePacker, makeCargoShip, makeHarborCrane, makeLighthouse, makePallet, CRATE_H, SHIP, PALLET } from './art/harbor.js';
import { makeCanneryKit, flagCloth } from './art/nation.js';
import { makeShopBanner } from './art/market.js';
import { Puffs, ease, turn, quiet } from './fx.js';
import { ICON, workBar, formatMoney } from './ui.js';
import { DECAL } from './textures.js';
import { clock } from './tide.js';

const _p = new THREE.Vector3();
const _a = [0, 0];
const _d = [0, 0];

// 부두 깔판(시장 조 승진): 싣는 칸 서쪽 끝, 크레인 동쪽(크레인 팔이 닿고 선반 → 싣는 칸 큰길을 비킨다).
// pos: 깔판 가운데, body: 막는 자리(그림보다 살짝 안쪽), stand: 반장이 상자를 얹거나 집을 때 서는 자리(깔판 남쪽)
export const PALLET_AT = { pos: [24.5, -11.4], body: { x0: 23.88, x1: 25.12, z0: -11.82, z1: -10.98 }, stand: [24.45, -10.55] };
// 포장 일꾼이 선반·배에 서는 자리(사람이 서는 자리 곁). 선반 → 배 길이 깔판 남동쪽 모서리를 비키게 정했다
const HAND_STAND = { shelf: [24.75, -9.3], ship: [25.8, -11.7] };
// 상자 나르기(선반 → 배, 선반 → 깔판, 깔판 → 배) 한 번에 드는 수. 승진하면 ECON.core.promo.carryMul배
const CRATE_TRIP = 4;
// 포장 일꾼의 배 싣기에 더하는 급함 점수: 배 싣기는 열려 있는 동안(shipLegOpen) 늘 급하다. 3번 더미에 품 가득 몫이 있어도
// (제 일 + 쟁반 바닥 급함 1.45) 상자 넷이면 배가 먼저다(가득 실은 배 1.5배)
const SHIP_URGENT = 1.0;
// 선반이 꽉 차 포장대가 멈췄을 때 선반 → 깔판 쌓기에 더하는 점수: 깔판에 자리가 조금만 남았어도(두 개부터) 옮긴다
const STAGE_URGENT = 0.3;

// 4점 베지어(배가 들어오고 나가는 길). 새 배열을 만들지 않고 out에 쓴다
function bez(P, s, out) {
  const u = 1 - s;
  const a = u * u * u;
  const b = 3 * u * u * s;
  const c = 3 * u * s * s;
  const d = s * s * s;
  out[0] = a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0];
  out[1] = a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1];
}
function bezD(P, s, out) {
  const u = 1 - s;
  const a = 3 * u * u;
  const b = 6 * u * s;
  const c = 3 * s * s;
  out[0] = a * (P[1][0] - P[0][0]) + b * (P[2][0] - P[1][0]) + c * (P[3][0] - P[2][0]);
  out[1] = a * (P[1][1] - P[0][1]) + b * (P[2][1] - P[1][1]) + c * (P[3][1] - P[2][1]);
}

// ───────────── 저장 접기(순수 함수) ─────────────
// raw.tray: 쟁반 스테이크(황금 여부 0/1, 싸는 중인 것·포장 일꾼 품까지), raw.shelf: 선반 상자(크레인에 매단 것·포장 일꾼 품까지),
// raw.pallet: 부두 깔판 상자. palletCap: 깔판 상한(깔판이 없는 판이면 0: 깔판 몫은 선반으로).
// 쟁반 상한을 넘는 스테이크와, 선반 상한 + HARBOR_SAVE_OVER를 넘는 상자(스테이크 6장씩, 황금 상자면 goldMin장이 황금)는 spill로 돌려준다
const HARBOR_SAVE_OVER = 4;
const cratePrice = (m) => ECON.ship.perCrate * (m.userData.gold ? ECON.ship.goldMult : 1);

function foldHarbor(raw, palletCap = 0) {
  const E = ECON.packer;
  const bits = (a) => (Array.isArray(a) ? a.slice(0, 400).map((v) => (v ? 1 : 0)) : []);
  const tray = bits(raw && raw.tray);
  const shelf = bits(raw && raw.shelf);
  const pallet = bits(raw && raw.pallet);
  // 깔판에 다 못 얹는 상자는 선반 몫 뒤에(선반도 넘치면 아래에서 스테이크로 풀린다)
  shelf.push(...pallet.splice(Math.max(0, palletCap)));
  const spill = tray.splice(E.inCap);
  for (const v of shelf.splice(E.outCap + HARBOR_SAVE_OVER)) unpackCrate(v, spill);
  return { tray, shelf, pallet, spill };
}

// 상자 하나(v: 황금 상자면 1)를 스테이크 6장으로 풀어 out에 붙인다(황금 상자면 goldMin장이 황금)
function unpackCrate(v, out) {
  const E = ECON.packer;
  for (let i = 0; i < E.pack; i++) out.push(v && i < E.goldMin ? 1 : 0);
}

export class Harbor {
  constructor(game, animate) {
    this.game = game;
    const g = game;
    const Q = HARBOR.quay;
    // 부두 바닥: 동쪽 난간과 북쪽 계선주 줄은 등대가 서는 북동쪽 모서리 앞에서 멈춘다
    this.quay = makeQuay(Q, { eastTo: HARBOR.lighthouse[1] + 0.8, bollardTo: HARBOR.lighthouse[0] - 1.45 });
    g.scene.add(this.quay);
    if (animate) g.riseIn(this.quay);
    g.walkRects.push([Q.x0, Q.x1, Q.z0, Q.z1]);
    for (const [x, z] of this.quay.userData.bollards) g.obstacles.push({ x, z, r: 0.17 });
    // 간판(부두 서쪽 끝)과 등대(북동쪽 모서리): 키 큰 것은 부두 칸을 가리지 않는 가장자리에
    this.banners = [];
    const b = makeShopBanner('항구', { bg: '#2f6fa8', edge: '#f6c344', h: 2.6 });
    b.position.set(HARBOR.sign[0], DECK_Y, HARBOR.sign[1]);
    b.rotation.y = CAMERA.yaw;
    g.scene.add(b);
    this.banners.push(b);
    g.obstacles.push({ x: HARBOR.sign[0], z: HARBOR.sign[1], r: 0.12 });
    const lh = makeLighthouse();
    lh.root.position.set(HARBOR.lighthouse[0], DECK_Y, HARBOR.lighthouse[1]);
    g.scene.add(lh.root);
    this.lighthouse = lh;
    g.obstacles.push({ x: HARBOR.lighthouse[0], z: HARBOR.lighthouse[1], r: 0.66 });
    // 수출 대금이 쌓이는 돈다발(부두 동쪽, 싣는 칸·선반 길 밖)
    this.cash = new CashPile(g, HARBOR.cash, ZONES.harborCash, animate);
    if (animate) {
      g.popIn(b, 0.7);
      g.popIn(lh.root, 0.9);
    }
    // 배경 참치 떼가 항구를 비켜 돈다
    g.shoal.setHarbor(true, animate);
    this.puffs = new Puffs(g.scene, 32);
    this.packer = null;
    this.ship = null;
    this.crane = null;
    this.packhand = null;
    // 시장 조 승진: 부두 깔판(promote가 세운다)과 포장 일꾼의 상자 일 칸(crewParts가 처음 부를 때 짓는다)
    this.pallet = null;
    this.parts = null;
    // 목표 안내의 '다음 배 0:42 뒤' 줄(셈과 남은 초가 바뀔 때만 다시 짓는다: waitText)
    this.waitLine = { got: -1, need: -1, sec: -1, text: '' };
    // 5단계 참치 나라(nation.js setNation): 포장대가 통조림 공장이 되고 상자 대신 참치캔(kind 'canbox'), 수출선은 화물선이 되어 물러난다
    // (대 있던 배만 마저 싣고 떠난다). 참치캔은 손님 배 A가 사 간다(손으로 싣는다: 크레인은 캔을 못 든다)
    this.kind = 'crate';
    this.nation = null;
  }

  // ── 5단계 참치 나라 ──
  // 문을 산 순간(또는 불러온 판): 포장대 → 통조림 공장(굴뚝·컨베이어·간판), 선반·깔판의 상자는 참치캔으로, 수출선 → 화물선(나라 깃발)
  setNation(nation, animate) {
    if (this.nation) return;
    const g = this.game;
    this.nation = nation;
    this.kind = 'canbox';
    this.parts = null;
    const P = this.packer;
    if (P) P.setCannery(animate);
    const swap = (stack) => {
      if (!stack) return;
      let first = stack.count;
      for (let i = 0; i < stack.count; i++) {
        const m = stack.items[i];
        if (m.userData.kind !== 'crate') continue;
        const can = quiet(() => g.pools.take('canbox', m.userData.gold));
        g.pools.release(m);
        stack.parent.add(can);
        stack.items[i] = can;
        first = Math.min(first, i);
      }
      stack.relayout(first, true);
    };
    if (P) swap(P.out);
    if (this.pallet) swap(this.pallet.stack);
    if (!g.restoring) {
      let n = 0;
      let settled = 0;
      for (const stack of [g.player.carry, this.packhand?.carry, this.crane?.hold]) {
        for (let m = stack?.takeKind('crate'); m; m = stack.takeKind('crate')) {
          settled += cratePrice(m);
          g.pools.release(m);
          n++;
        }
      }
      if (n) {
        const value = Math.round(settled * g.tierMult('port'));
        this.cash.addBill(value, this.cash.group.position, 0, true, true);
        g.addRevenue(value);
        g.ui.floatText(_p.set(g.player.x, DECK_Y + 2.4, g.player.z), `포장 상자 ${n}개 정산 +$${value.toLocaleString('en-US')}`, 'money tip');
      }
    }
    if (this.pallet) g.sources.push(this.pallet.source);
    if (this.ship) this.ship.setNation(animate);
    this.rewire();
  }

  // 크레인 한 바퀴(초)
  craneCycle() {
    return ECON.crane.cycle;
  }

  // 크레인·포장 일꾼이 배에 실어도 되나(참치캔은 손으로만)
  machineLoads() {
    return this.kind === 'crate';
  }

  // ── 해금 ──
  // 설비가 바뀌면 시장 조 일판을 다시 짠다(market.js wireCrew: 설비 모양이 그대로면 아무것도 안 한다)
  rewire() {
    const M = this.game.market;
    if (M) M.wireCrew();
  }

  addPacker(animate) {
    if (!this.packer) {
      this.packer = new Packer(this.game, this, animate);
      if (this.nation) this.packer.setCannery(animate);
    }
    this.rewire();
  }

  addShip(animate) {
    if (!this.ship) this.ship = new CargoShip(this.game, this, animate);
    this.rewire();
  }

  addCrane(animate) {
    if (!this.crane && this.packer) this.crane = new HarborCrane(this.game, this, animate);
    this.rewire();
  }

  addPackhand(animate) {
    const g = this.game;
    const M = g.market;
    if (this.packhand || !this.packer || !M || !M.lineC) return;
    const P = this.packer;
    this.packhand = new Helper(g, {
      start: animate ? g.padPos('packhand') : HARBOR.heapStand,
      // 3번 더미 북쪽 가장자리에 선다(일꾼 3호는 동쪽). 거기서 쟁반 서쪽 끝까지 곧게 걸어 사람이 서는 자리를 지나지 않는다.
      // 일판(market.js wireCrew)이 붙으면 이 일은 그 첫 일(제 일)이 된다
      source: { ...M.lineC.source, stand: HARBOR.heapStand },
      sink: { ...P.sink, stand: HARBOR.packer.handStand },
      label: 'packhand',
      scarf: '#2f6fa8',
    });
    this.rewire();
  }

  // 일꾼 3호와 포장 일꾼은 일판에서 잡은 몫으로 3번 더미를 나눈다.
  // game.applyUnlock('worker3')이 이 고리를 불러 일판을 다시 짠다
  shareHeapC() {
    this.rewire();
  }

  // 시장 조 승진(promo2): 부두 깔판을 세운다(불러온 판에서도 해금이 다시 설 때 온다). 깔판이 서면 일판을 다시 짠다
  promote(animate) {
    if (this.pallet || !this.packer) return;
    this.pallet = new Pallet(this.game, this, animate);
    if (this.nation) this.game.sources.push(this.pallet.source);
    if (this.crane) this.crane.aimPallet();
    this.rewire();
  }

  // 지금 손에 들고 갈 상자 수: 대 있거나 들어오는 배가 살 만큼(배가 없으면 0), 깔판에 쌓아 둔 상자는 뺀다(깔판 것부터 실린다).
  // 선반 칸에 서면 든 상자가 이 수로 맞춰진다(Packer.source.canTake·back): 배가 안 받을 때 상자를 집어 손이 묶이지 않게
  crateWant() {
    const S = this.ship;
    const staged = this.pallet ? this.pallet.stack.count : 0;
    const ship = !S ? 0 : S.state === 'moored' ? S.left() : S.state === 'arrive' ? S.nextWant() : 0;
    // 5단계: 손님 배 A가 바라는 참치캔은 깔판 캔을 빼지 않고 따로 센다(빼면 깔판이 찬 동안 선반 캔을 못 집는다)
    const more = this.nation ? this.nation.canWant() : 0;
    const royal = this.nation ? this.game.kingdom?.royal?.owed('canbox') || 0 : 0;
    return Math.max(0, ship - staged) + more + royal;
  }

  canShip(kind) {
    const g = this.game;
    const owed = kind === 'canbox' ? g.kingdom?.royal?.owed(kind) || 0 : 0;
    return !owed || g.carryCount(kind) > owed;
  }

  // 대 있는 배가 싣는 칸의 사람에게서 상자를 받기 전에 깔판 상자부터 받는가(깔판에 상자가 있다)
  palletFirst() {
    return !!this.pallet && this.pallet.stack.count > 0;
  }

  // ── 시장 조 일판의 상자 일(market.js wireCrew가 포장 일꾼 일 목록에 붙인다) ──
  // 일꾼이 집고 내려놓는 칸: 선반(집기·되돌리기), 배, 깔판(얹기·집기). 사람의 칸(Packer.source·back, CargoShip.sink)과 같은 더미를 쓰고
  // 서는 자리만 곁으로 비킨다. 몫 열쇠는 그 더미(선반 P.out, 배 짐칸 S.bed, 깔판 L.stack)
  crewParts() {
    const P = this.packer;
    if (!P) return null;
    const S = this.ship;
    const L = this.pallet;
    const R = this.parts || (this.parts = {});
    if (!R.shelf) {
      R.shelf = { kind: this.kind, zone: ZONES.packOut, stack: P.out, stand: HAND_STAND.shelf };
      // 배가 떠나 든 상자를 놓을 곳이 없으면 깔판(자리가 있으면), 아니면 선반 위로 되돌린다(꽉 찬 선반 위에도 HARBOR_SAVE_OVER개까지: 저장 접기가 받는다)
      R.back = { kind: this.kind, key: P.out, zone: ZONES.packOut, stand: HAND_STAND.shelf, canAccept: () => P.out.count < ECON.packer.outCap + HARBOR_SAVE_OVER, push: (m) => P.out.add(m, { dur: 0.3, arc: 0.7 }) };
    }
    if (S && !R.ship) {
      R.ship = {
        kind: this.kind,
        key: S.bed,
        zone: ZONES.shipLoad,
        stand: HAND_STAND.ship,
        canAccept: () => S.wants(),
        push: (m) => S.load(m),
        divert: () => {
          const Q = this.crewParts();
          return Q.pallet && !this.pallet.stack.full ? Q.pallet : Q.back;
        },
      };
    }
    if (L && !R.pallet) {
      R.pallet = { kind: this.kind, key: L.stack, zone: ZONES.shipLoad, stand: PALLET_AT.stand, canAccept: () => !L.stack.full, push: (m) => L.add(m), divert: () => R.back };
      R.palletSrc = { kind: this.kind, zone: ZONES.shipLoad, stack: L.stack, stand: PALLET_AT.stand };
    }
    return R;
  }

  // 포장 일꾼 h가 한 번에 나를 상자 수(승진하면 품처럼 carryMul배)
  crateTrip(h) {
    return Math.round(CRATE_TRIP * (h && h.promo ? ECON.core.promo.carryMul : 1));
  }

  // 배에 상자를 싣는 일을 해도 되나: 배가 대 있고 더 사며, 크레인이 없거나 남은 시간이 ECON.ship.almost초 안일 때만
  shipLegOpen() {
    const S = this.ship;
    return !!S && S.state === 'moored' && S.left() > 0 && this.machineLoads() && (!this.crane || S.tLeft < ECON.ship.almost);
  }

  // 포장 일꾼의 상자 일: 선반 → 배(ship), 깔판 → 배(palletShip), 선반 → 깔판(stage: 배가 대 있지 않을 때 미리 쌓기). 깔판 일은 승진 뒤에만
  crateJobs() {
    const R = this.crewParts();
    if (!R) return [];
    const P = this.packer;
    const S = this.ship;
    const L = this.pallet;
    const tier = ECON.core.tier.packer;
    const jobs = [];
    if (S) {
      jobs.push({ id: 'ship', tier, kind: this.kind, source: R.shelf, sink: R.ship, ok: () => this.shipLegOpen(), want: (h) => Math.min(this.crateTrip(h), S.left()), stock: () => P.out.count, bonus: () => SHIP_URGENT });
      if (L) jobs.push({ id: 'palletShip', tier, kind: this.kind, source: R.palletSrc, sink: R.ship, ok: () => this.shipLegOpen(), want: (h) => Math.min(this.crateTrip(h), S.left()), stock: () => L.stack.count, bonus: () => SHIP_URGENT });
    }
    // 선반이 꽉 차 포장대가 멈췄으면 급하다: 깔판에 두세 개 자리만 남았어도 옮겨 선반을 비운다(STAGE_URGENT)
    if (L) jobs.push({ id: 'stage', tier, kind: this.kind, source: R.shelf, sink: R.pallet, ok: () => !S || S.state !== 'moored', want: (h) => Math.min(this.crateTrip(h), roomOf(L.stack)), stock: () => P.out.count, bonus: () => (P.out.full ? STAGE_URGENT : 0) });
    return jobs;
  }

  // 포장대에 넣을 스테이크를 집을 더미: 시장이 고르는 초밥 재료 더미와 같다(3번 더미에 넉넉하면 거기, 아니면 가장 많은 더미)
  feedSource() {
    const g = this.game;
    return g.market ? g.market.steakSource() : g.lines[0].source;
  }

  // 배가 대 있고 가득 실은 배가 아직 모자라면: 시간이 있는 일이라 다른 박람회 조건보다 먼저 가리킨다
  urgent(n) {
    return !!this.ship && this.ship.state === 'moored' && (n.ships || 0) > this.game.stats.ships;
  }

  // 박람회 조건 중 수출선(가득 실은 배 n.ships척): { at, text } 또는 null. text가 null이면 부르는 쪽이 '박람회 준비 · … · 수출선 n/3'을 쓴다
  needsTarget(n) {
    const g = this.game;
    const s = g.stats;
    if (!((n.ships || 0) > s.ships)) return null;
    // 문구는 돌려줄 갈래에서만 짓는다(목표 안내가 매 프레임 부른다)
    const S = this.ship;
    const P = this.packer;
    if (!S || !P) return g.stepPointer(!P ? 'packer' : 'ship', `박람회 준비 · 수출선 ${Math.min(s.ships, n.ships)}/${n.ships}`);
    // 손에 든 것(섞어 실은 품이면 맨 위 줄만 보지 않는다): 상자가 하나라도 있으면 상자, 그다음 스테이크, 아니면 맨 위 종류
    const c = g.player.carry;
    const kind = g.carryCount('crate') > 0 ? 'crate' : g.carryCount('steak') > 0 ? 'steak' : c.count ? c.kind : null;
    if (S.state === 'moored') {
      // 깔판에 쌓아 둔 상자가 있으면 싣는 칸에 서기만 해도 실린다
      if (kind === 'crate' || (!kind && this.palletFirst())) return { at: HARBOR.loadStand, text: null };
      if (!this.crane && !kind && P.out.count > 0) return { at: HARBOR.packer.outStand, text: null };
      return { at: this.feedSpot(kind), text: null };
    }
    // 배가 들어오는 중이면 상자를 들고 싣는 칸에서 기다린다. 배가 없는데 상자를 들었으면 깔판(자리가 있으면, 싣는 칸에서 얹힌다)이나
    // 선반에 되돌리고(다른 것을 들 수 있게) 쟁반을 채운다
    const text = this.waitText(Math.min(s.ships, n.ships), n.ships, S.eta());
    if (kind === 'crate') {
      const stage = this.pallet && !this.pallet.stack.full;
      return { at: S.state === 'arrive' || stage ? HARBOR.loadStand : P.back.canAccept('crate') ? HARBOR.packer.outStand : null, text };
    }
    return { at: P.out.full ? null : this.feedSpot(kind), text };
  }

  // '박람회 준비 · 수출선 1/3 · 다음 배 0:42 뒤': 셈과 남은 초가 바뀔 때만 다시 짓는다(목표 안내가 매 프레임 부른다)
  waitText(got, need, eta) {
    const w = this.waitLine;
    const sec = Math.max(0, Math.ceil(eta));
    if (w.got !== got || w.need !== need || w.sec !== sec) {
      w.got = got;
      w.need = need;
      w.sec = sec;
      w.text = `박람회 준비 · 수출선 ${got}/${need} · 다음 배 ${clock(eta)} 뒤`;
    }
    return w.text;
  }

  // 쟁반을 채우러 갈 곳(상자 말고 든 것 kind): 스테이크면 쟁반, 다른 요리(구이·덮밥)면 그것을 쓸 곳(그 손으로는 더미에서 못 집는다), 빈손이면 더미
  feedSpot(kind) {
    if (kind === 'steak') return HARBOR.packer.inStand;
    return kind ? this.game.handsSpot(kind) : this.feedSource().stand;
  }

  update(dt, t) {
    this.idle(t);
    this.cash.update(dt);
    if (this.packer) this.packer.update(dt, t);
    if (this.packhand) {
      const M = this.game.market;
      if (M) M.steer(this.packhand);
      this.packhand.update(dt, t);
      if (M) M.crewTick('packhand', this.packhand, dt);
    }
    if (this.crane) this.crane.update(dt, t);
    if (this.pallet) this.pallet.update(dt);
    if (this.ship) this.ship.update(dt, t);
    this.puffs.update(dt);
  }

  // 메뉴·완성 카드 뒤: 깃발과 등대 빛만 돈다(사슬은 멈춘다)
  idle(t) {
    for (const b of this.banners) b.userData.sway(t);
    this.lighthouse.beam.rotation.y = t * 0.6;
  }

  redrawSigns() {
    for (const b of this.banners) b.userData.redraw();
    if (this.ship) this.ship.md.redraw();
  }

  // ── 저장 ──
  // spill: 쟁반·선반에 다 못 두는 몫(스테이크 황금 여부)을 붙일 배열(3번 더미 몫)
  serialize(spill = null) {
    const out = { tray: [], shelf: [], ship: this.ship ? this.ship.serialize() : null, cash: this.cash.serialize() };
    const P = this.packer;
    if (P) {
      const tray = [...P.in.goldFlags(), ...P.box.goldFlags()];
      const shelf = P.out.goldFlags();
      // 포장 일꾼 품: 스테이크는 쟁반 몫, 상자(배·깔판으로 가던 것)는 선반 몫. 한 칸에만 적는다(다시 열어도 상자가 늘지 않게)
      const ph = this.packhand;
      if (ph && ph.carry.count) (ph.carry.kind === 'steak' ? tray : shelf).push(...ph.carry.goldFlags());
      if (this.crane) shelf.push(...this.crane.hold.goldFlags());
      const cap = this.pallet ? this.pallet.stack.capacity : 0;
      const f = foldHarbor({ tray, shelf, pallet: this.pallet ? this.pallet.stack.goldFlags() : [] }, cap);
      out.tray = f.tray;
      out.shelf = f.shelf;
      // 부두 깔판이 선 판만 pallet 칸을 적는다(깔판 없는 저장의 모양을 지킨다)
      if (this.pallet) out.pallet = f.pallet;
      if (spill) spill.push(...f.spill);
    }
    return out;
  }

  // 불러온 판: 포장대·배·크레인·포장 일꾼·깔판은 applyUnlock이 먼저 세운 뒤에 부른다. 지금 상한으로 다시 접어 채우고, 넘친 스테이크 목록을 돌려준다.
  // pallet 칸이 없는 저장은 깔판이 빈 채로 선다. 깔판이 없는 판(승진 전)에 온 깔판 몫은 선반으로 접힌다
  restore(d) {
    if (!d || typeof d !== 'object') return [];
    const f = foldHarbor(d, this.pallet ? this.pallet.stack.capacity : 0);
    const spill = f.spill;
    const P = this.packer;
    if (P) {
      P.in.refill(f.tray, 'steak');
      P.out.refill(f.shelf, this.kind, HARBOR_SAVE_OVER);
      if (this.pallet) this.pallet.stack.refill(f.pallet, this.kind);
      if (P.in.count || P.out.count) P.fed = true;
    } else {
      // 포장대 없는 항구 저장(손댄 저장): 쟁반 몫과 상자는 스테이크로 3번 더미 몫에
      spill.push(...f.tray);
      for (const v of [...f.shelf, ...f.pallet]) unpackCrate(v, spill);
    }
    if (this.ship) this.ship.restore(d.ship);
    if (d.cash !== undefined) this.cash.restore(d.cash);
    return spill;
  }
}

// ───────────── 포장대 ─────────────
// idle → (쟁반에 6장, 선반에 자리) → pack(누르개가 세 번 내려찍는다, time초) → 상자가 선반으로 → idle
class Packer {
  constructor(game, harbor, animate) {
    const g = game;
    const P = HARBOR.packer;
    const E = ECON.packer;
    this.game = g;
    this.harbor = harbor;
    const md = makePacker();
    md.root.position.set(P.pos[0], DECK_Y, P.pos[1]);
    g.scene.add(md.root);
    md.root.updateWorldMatrix(true, true);
    this.md = md;
    g.obstacles.push({ x0: P.body.x0, x1: P.body.x1, z0: P.body.z0, z1: P.body.z1 });
    // 쟁반: 세 무더기(8장씩). 칸 간격이 스테이크보다 좁아 겹치니 칸마다 살짝 높인다(윗면 깜빡임 방지)
    this.in = new Stack(g, md.tray, layouts.grid(3, 1, 0.48, 0, STEAK_H, 0.25, 0, 0.012), E.inCap);
    // 깔때기 속(싸는 중인 6장, 내려앉으면 숨긴다)
    this.box = new Stack(g, md.hopper, layouts.tower(STEAK_H * 0.35), E.pack);
    // 선반: 상자를 길게 남북으로 눕혀 두 줄, 네 층
    this.out = new Stack(g, md.shelf, layouts.grid(1, 2, 0, 0.8, CRATE_H, 0.04, Math.PI / 2), E.outCap);
    this.outlet = new THREE.Vector3();
    md.outlet.getWorldPosition(this.outlet);
    this.top = new THREE.Vector3();
    md.hopper.getWorldPosition(this.top);
    this.press0 = md.press.position.y;
    this.decals = [g.zoneDecal(ZONES.packIn, DECAL.in, animate), g.zoneDecal(ZONES.packOut, DECAL.out, animate)];
    this.sink = {
      kind: 'steak',
      zone: ZONES.packIn,
      stand: P.inStand,
      accepts: (k) => k === 'steak',
      canAccept: (k = 'steak') => k === 'steak' && !this.in.full,
      push: (m) => this.feed(m),
    };
    // 선반: 배가 더 살 만큼만 집고(source.canTake), 그보다 많이 들었으면 되돌린다(back). 두 조건이 겹치지 않아 상자가 오가며 깜빡이지 않는다.
    // 되돌릴 때는 꽉 찬 선반 위에도 HARBOR_SAVE_OVER개까지 얹는다(저장 접기가 받는다): 배가 떠난 사이 손이 묶이지 않게
    // 든 상자 수(품에 다른 종류가 같이 있을 수 있어 상자만 센다)
    const carried = () => g.carryCount(harbor.kind);
    // 참치캔 선반에는 그 음식 깃발을 세운다(손님 배 A 칸 깃발과 짝: 집는 곳도 보이게). 상자 선반(1~4단계)은 깃발이 없다(깃발은 4단계 문 전에는 숨는다)
    this.source = { get kind() { return harbor.kind; }, zone: ZONES.packOut, stack: this.out, stand: P.outStand, canTake: () => carried() < harbor.crateWant(), flag: () => (harbor.kind === 'canbox' ? ['canbox'] : []) };
    this.back = {
      get kind() { return harbor.kind; },
      zone: ZONES.packOut,
      stand: P.outStand,
      accepts: (k) => k === harbor.kind,
      canAccept: (k) => k === harbor.kind && this.out.count < E.outCap + HARBOR_SAVE_OVER && carried() > harbor.crateWant(),
      push: (m) => this.out.add(m, { dur: 0.3, arc: 0.7 }),
    };
    g.sinks.push(this.sink, this.back);
    g.sources.push(this.source);
    this.state = 'idle';
    this.t = 0;
    this.gold = false;
    this.emptyT = 0;
    this.fullT = 0;
    // 한 번이라도 먹였나(빈 쟁반 경고는 그 뒤에만). 통계로 판단해 다시 열어도 같다
    this.fed = g.stats.packed > 0;
    if (animate) g.popIn(md.root, 0.7);
  }

  feed(m) {
    this.in.add(m, { dur: 0.3, arc: 0.8 });
    this.fed = true;
  }

  // 5단계 통조림 공장(제자리): 굴뚝·컨베이어·'통조림' 간판이 붙고, 선반에서 집는 것이 참치캔이 된다
  setCannery(animate) {
    if (this.cannery) return;
    const g = this.game;
    this.cannery = quiet(() => makeCanneryKit());
    this.md.root.add(this.cannery.root);
    this.smokeT = 0;
    if (animate) g.popIn(this.cannery.root, 0.8);
  }

  update(dt) {
    const g = this.game;
    const p = g.player;
    const E = ECON.packer;
    const md = this.md;
    if (this.state === 'idle') {
      if (this.in.count >= E.pack && !this.out.full) {
        let golds = 0;
        for (let i = 0; i < E.pack; i++) {
          const m = this.in.take();
          if (m.userData.gold) golds++;
          this.box.add(m, { dur: 0.28, arc: 0.7, delay: i * 0.04, onDone: (o) => (o.visible = false) });
        }
        this.gold = golds >= E.goldMin;
        this.state = 'pack';
        this.t = 0;
        md.lampMat.emissiveIntensity = 1.3;
      }
    } else {
      this.t += dt;
      // 누르개가 세 번 내려찍는다(상자를 접고 테이프를 붙이는 손맛)
      const k = Math.min(1, this.t / E.time);
      md.press.position.y = this.press0 - Math.abs(Math.sin(k * Math.PI * 3)) * 0.3;
      if (this.t >= E.time) this.serve();
    }
    // 쟁반·선반 칸에 서 있으면 지금 싸는 상자가 얼마나 됐는지 보여 준다
    if (this.state === 'pack' && (inZone(ZONES.packIn, p.x, p.z) || inZone(ZONES.packOut, p.x, p.z))) {
      _p.copy(this.top);
      _p.y += 1.0;
      g.ui.bubble('packer-bar', _p, workBar(this.harbor.kind, this.t / E.time), 'order work');
    }
    // 막힌 곳 말풍선: 쟁반에 스테이크가 모자라 서 있다 / 선반이 꽉 차 쌀 수 없다(멀리 있으면 느낌표로 접힌다: ui.foldWarn).
    // 꽉 찬 선반은 배가 상자를 받을 때(들어오는 중·대 있는 중)만 알린다: 배 사이에는 비울 곳이 없어 할 수 있는 일이 없다
    const starving = this.fed && this.state === 'idle' && this.in.count < E.pack && !this.out.full;
    this.emptyT = starving ? this.emptyT + dt : 0;
    this.fullT = this.out.full && this.in.count >= E.pack && this.harbor.crateWant() > 0 ? this.fullT + dt : 0;
    const can = this.harbor.kind === 'canbox';
    const text = this.fullT > E.fullWarn ? (can ? '참치캔이 꽉 찼어요' : '상자가 꽉 찼어요') : this.emptyT > E.emptyWarn ? '스테이크가 모자라요' : null;
    // 통조림 공장: 싸는 동안 굴뚝에서 연기
    if (this.cannery && this.state === 'pack') {
      this.smokeT -= dt;
      if (this.smokeT <= 0) {
        this.smokeT = 0.45;
        this.cannery.smokeTop.getWorldPosition(_p);
        quiet(() => this.harbor.puffs.emit(_p, { count: 1, size: 0.16, life: 1.8, up: 1.0, spread: 0.15, color: '#eceae6' }));
      }
    }
    if (text) {
      _p.copy(this.top);
      _p.y += 1.1;
      g.ui.bubble('packer-warn', _p, text, 'warn');
    }
  }

  // 깔때기 속 6장이 상자 하나가 되어 선반으로 간다. 셋 이상 황금이면 황금 상자
  serve() {
    const g = this.game;
    const md = this.md;
    this.box.clear((m) => g.pools.release(m));
    const c = this.harbor.kind === 'canbox' ? g.pools.take('canbox', this.gold) : g.pools.crate(this.gold);
    c.position.copy(this.outlet);
    g.scene.add(c);
    this.out.add(c, { dur: 0.35, arc: 0.5 });
    g.stats.packed++;
    if (this.harbor.nation) this.harbor.nation.bump('cans');
    g.audio.pop(this.outlet.x, this.outlet.z);
    this.harbor.puffs.emit(this.outlet, { count: 2, size: 0.12, life: 0.8, up: 0.8, spread: 0.3, color: '#fff7ef' });
    if (this.gold) g.particles.emit(this.outlet, { count: 14, colors: ['#ffd261', '#f2b632', '#ffffff'], speed: 1.6, up: 2.2, size: 0.06, life: 0.7 });
    md.press.position.y = this.press0;
    md.lampMat.emissiveIntensity = 0.2;
    this.state = 'idle';
  }
}

// ───────────── 수출선 ─────────────
// off(다음 배 기다림) → arrive(동쪽 먼바다에서 들어와 댄다) → moored(상자를 받는다, stay초) → leave(북쪽으로 돌아 동쪽으로 나간다) → off
class CargoShip {
  constructor(game, harbor, animate) {
    const g = game;
    this.game = g;
    this.harbor = harbor;
    const md = makeCargoShip();
    this.md = md;
    this.root = md.root;
    this.root.visible = false;
    g.scene.add(this.root);
    this.place(HARBOR.arrive[0][0], HARBOR.arrive[0][1], -1, 0, 0);
    // 짐칸: 3 × 2칸씩 층층이(10개면 두 층)
    this.bed = new Stack(g, md.bed, layouts.grid(3, 2, 0.86, 0.66, CRATE_H, 0.04), 16);
    const Z = ZONES.shipLoad;
    // 싣는 칸(주문 썰매처럼 주황 점선): 배가 대 있을 때만 진하게
    this.decal = g.zoneDecal(Z, DECAL.load, animate);
    this.decal.material.opacity = 0.45;
    // 사람이 싣는 칸에서 내려놓는 곳. 부두 깔판에 상자가 있으면 그것부터 실리고(Pallet.update) 든 상자는 그 뒤에 실린다
    this.sink = {
      kind: 'crate',
      zone: Z,
      stand: HARBOR.loadStand,
      refuse: (k) => (this.harbor.nation && this.state === 'moored' && k !== 'canbox' ? '화물선은 참치캔만 사요' : null),
      accepts: (k) => this.wants(k),
      canAccept: (k = harbor.kind) => this.wants(k) && harbor.canShip(k) && !harbor.palletFirst(),
      push: (m) => this.load(m),
    };
    g.sinks.push(this.sink);
    const S = ECON.ship;
    this.state = 'off';
    this.t = animate ? S.first : S.resumeIn;
    this.k = 0;
    this.want = 0;
    this.tLeft = 0;
    this.gapNext = 0;
    this.byeT = 0;
    this.tickSec = 0;
    this.smokeT = 0;
    // 첫 배가 포장대 뒤 상자를 기다린 초(firstHold)
    this.holdT = 0;
    // 배 위 말풍선 글(실은 수·남은 초가 바뀔 때만 다시 짓는다)
    this.tipKey = -1;
    this.tipHtml = '';
  }

  // 첫 배(아직 한 척도 대지 않았다)를 붙잡아 둘까: 포장대가 없으면 늘, 포장대가 있어도 선반·손에 상자가 없으면 firstWait초까지.
  // 붙잡지 않으면 포장대보다 배를 먼저 산 판은 실을 것 없이 첫 배를 놓치고(shipsMissed), 그 뒤 배들이 더 많이 산다
  firstHold() {
    const g = this.game;
    if (g.stats.ships + g.stats.shipsMissed > 0) return false;
    const P = this.harbor.packer;
    if (!P) return true;
    if (P.out.count > 0 || g.carryCount('crate') > 0) return false;
    return this.holdT < ECON.ship.firstWait;
  }

  // 상태 칩의 꾸밈: 들어오는 중이거나 남은 시간이 얼마 안 될 때
  get warning() {
    return this.state === 'arrive' || (this.state === 'moored' && this.tLeft < ECON.ship.almost);
  }

  wants(kind = this.harbor.kind) {
    return this.state === 'moored' && (kind === this.harbor.kind || kind === 'crate') && this.bed.count < this.want;
  }

  // 5단계: 수출선이 화물선이 된다(이름판·나라 깃발). 대 있거나 오던 배만 마저 참치캔을 사고 떠난다(그 뒤로는 오지 않는다)
  setNation(animate) {
    if (this.flag) return;
    const g = this.game;
    this.flag = quiet(() => flagCloth(0.5, 0.33));
    this.flag.position.set(-2.53, SHIP.deck + 1.72, 0);
    this.root.add(this.flag);
    if (this.md.setName) this.md.setName('화물선');
    this.sink.kind = 'canbox';
    if (animate && this.root.visible) g.popIn(this.flag, 0.5);
  }

  left() {
    return this.state === 'moored' ? Math.max(0, this.want - this.bed.count) : 0;
  }

  // 다음에 댈 배가 살 상자 수. 떠난 배 수로 센다(다시 열어도 같다). 시장 조 승진 뒤에는 ECON.core.pallet.wants 목록으로 더 많이 산다.
  // 이미 대 있는 배의 주문(this.want)은 그대로다(open이 댈 때 한 번 정하고 restore가 되살린다)
  nextWant() {
    const g = this.game;
    const P = ECON.core && ECON.core.pallet ? ECON.core.pallet.wants : null;
    const W = g.promoted('market') && Array.isArray(P) && P.length ? P : ECON.ship.wants;
    return W[Math.min(g.stats.ships + g.stats.shipsMissed, W.length - 1)];
  }

  // 다음 배가 대기까지 남은 초(대 있으면 0)
  eta() {
    const S = ECON.ship;
    if (this.state === 'moored') return 0;
    if (this.state === 'arrive') return (1 - this.k) * S.arrive;
    if (this.state === 'leave') return (1 - this.k) * S.depart + this.gapNext + S.arrive;
    // 첫 배가 상자를 기다리는 중이면 그 남은 한도까지(상자가 생기면 바로 들어온다)
    const hold = this.harbor.packer && this.firstHold() ? Math.max(0, S.firstWait - this.holdT) : 0;
    return Math.max(0, this.t) + hold + S.arrive;
  }

  // 배를 (x, z)에 놓고 이물(로컬 -x)이 (dx, dz) 쪽을 보게 한다. 물 위에서 살짝 출렁인다
  place(x, z, dx, dz, t) {
    const r = this.root;
    r.position.set(x, Math.sin(t * 1.3) * 0.035, z);
    r.rotation.set(Math.sin(t * 0.9) * 0.012, Math.atan2(dz, -dx), Math.sin(t * 1.1 + 1) * 0.01);
  }

  load(m) {
    // 다 찼는지는 밀어 넣는 순간 센다(날아가는 중인 것까지 이미 실은 것)
    this.bed.add(m, { dur: 0.45, arc: 1.2 });
    if (this.bed.count >= this.want) this.finish(true);
  }

  // 배가 대는 순간: 이번에 살 상자 수와 기다릴 시간
  open() {
    const g = this.game;
    const S = ECON.ship;
    this.want = this.nextWant();
    this.tLeft = S.stay;
    this.tickSec = 0;
    this.state = 'moored';
    g.audio.shipHorn(this.root.position.x, this.root.position.z);
    g.buzz([30, 40, 30]);
    // 첫 수출선만 큰 배너로(잦은 배너가 다른 사건 배너를 묻지 않게). 4단계 문부터는 배너 없이 뱃고동과 딱지만
    if (g.unlocked.has('partygate')) return;
    if (this.harbor.nation) g.announce('화물선이 왔어요!', `참치캔 ${this.want}개를 손으로 실어요 · 마지막 화물선이에요`, 'ship', { compact: true });
    else if (!g.firsts.has('ship1')) {
      g.firsts.add('ship1');
      g.announce('수출선이 왔어요!', `상자 ${this.want}개를 실어요 · 가득 실으면 ${ECON.ship.fullMult}배`, 'ship');
    } else g.announce('수출선이 왔어요!', '', 'ship', { compact: true });
  }

  // 떠난다: 실은 상자 값을 받는다(가득이면 1.5배). 가득 실은 배만 stats.ships로 센다
  finish(full) {
    const g = this.game;
    const S = ECON.ship;
    const NA = this.harbor.nation;
    let v = 0;
    for (const m of this.bed.items) {
      const base = m.userData.kind === 'canbox' ? g.dishPrice(m) : cratePrice(m);
      v += g.salePrice(m, base);
    }
    if (full) v *= S.fullMult;
    // 3단계 왕실 항구: 상자 값이 오른다(왕국 전에는 없다)
    v *= g.tierMult('port');
    // 황금 레이저 배율: 참치캔 값(dishPrice)에는 이미 붙어 있다(5단계는 다시 곱하지 않는다)
    if (g.flags.gold && !NA) v *= ECON.premiumMult;
    v = Math.round(v);
    const n = this.bed.count;
    this.md.bed.updateWorldMatrix(true, false);
    this.md.bed.getWorldPosition(_p);
    _p.y += 0.5;
    if (v > 0) {
      // 대금은 지폐 여러 장으로 배 짐칸에서 부두 돈다발로 날아간다
      const bills = Math.min(16, Math.max(1, Math.ceil(v / (NA ? 50000 : 500))));
      const each = Math.floor(v / bills / 10) * 10;
      let rest = v;
      for (let i = 0; i < bills; i++) {
        const b = i === bills - 1 ? rest : each;
        rest -= b;
        this.harbor.cash.addBill(b, _p, 0.1 + i * 0.05, false, !!NA);
      }
      g.addRevenue(v);
      g.stats.shipRevenue += v;
      if (NA) {
        NA.bump('nationRevenue', v);
        NA.sales(this.bed.items, v);
      }
    }
    g.stats.crates += n;
    _p.y += 1.6;
    if (full && NA) {
      g.stats.ships++;
      g.audio.shipHorn(this.root.position.x, this.root.position.z);
      g.audio.orderDone(0.2);
      g.cheer(1, 1.6);
      g.ui.floatText(_p, `+$${formatMoney(v)} 화물선`, 'money big', true);
    } else if (full) {
      g.stats.ships++;
      g.audio.shipHorn(this.root.position.x, this.root.position.z);
      g.audio.orderDone(0.2);
      g.cheer(1, 1.6);
      g.buzz([20, 40, 20, 40, 60]);
      g.ui.floatText(_p, `+$${formatMoney(v)} 수출 완료!`, 'money big');
      // 박람회 조건이 남은 동안에는 몇 번째 배인지 함께 알린다(주문 썰매와 같다)
      const need = g.needGoal('ships');
      const k = g.stats.ships;
      if (need && k <= need) g.ui.toast(`수출선 가득! ${k}/${need}`, k < need ? `박람회까지 ${need - k}척 더` : '박람회 수출을 다 채웠어요');
    } else {
      g.stats.shipsMissed++;
      this.byeT = 2;
      // 싣는 칸에서 멀면(ECON.missQuiet 넘게) 실패음·진동은 뺀다(주문 썰매·미식가와 같다)
      g.missCue(HARBOR.loadStand[0], HARBOR.loadStand[1]);
      if (v > 0) g.ui.floatText(_p, `+$${formatMoney(v)}`, 'money');
    }
    this.state = 'leave';
    this.k = 0;
    this.gapNext = S.every[0] + Math.random() * (S.every[1] - S.every[0]);
  }

  update(dt, t) {
    const g = this.game;
    const S = ECON.ship;
    const H = HARBOR;
    switch (this.state) {
      case 'off':
        this.t -= dt;
        // 첫 배는 실을 상자가 생길 때까지 먼바다에서 기다린다(포장대가 선 뒤로는 firstWait초까지만)
        if (this.t <= 0 && this.firstHold()) {
          if (this.harbor.packer) this.holdT += dt;
        } else if (this.t <= 0 && !this.harbor.cash.full && !this.harbor.nation) {
          // 수출 돈다발(금고면 자리 비움 동안 들고 있는 돈)이 가득 차 있으면 배는 먼바다에서 기다린다(cash.js CashPile.full).
          // 5단계 문 뒤로는 오지 않는다(배 칸은 손님 배 A 자리)
          this.state = 'arrive';
          this.k = 0;
          this.root.visible = true;
          this.bed.clear((m) => g.pools.release(m));
        }
        break;
      case 'arrive': {
        // 동쪽에서 들어와 서서히 멈춘다
        this.k = Math.min(1, this.k + dt / S.arrive);
        const s = ease.outCubic(this.k);
        bez(H.arrive, s, _a);
        bezD(H.arrive, Math.min(0.999, s), _d);
        this.place(_a[0], _a[1], _d[0], _d[1], t);
        this.smoke(dt, 0.35);
        if (this.k >= 1) this.open();
        break;
      }
      case 'moored':
        this.place(H.berth[0], H.berth[1], -1, 0, t);
        this.tLeft -= dt;
        // 5초 안으로 들어오면 초마다 똑딱
        if (this.tLeft > 0 && this.tLeft < 5 && Math.ceil(this.tLeft) !== this.tickSec) {
          this.tickSec = Math.ceil(this.tLeft);
          g.audio.tick();
        }
        this.smoke(dt, 1.1);
        if (this.tLeft <= 0) {
          this.tLeft = 0;
          this.finish(false);
        }
        break;
      case 'leave': {
        // 뱃고동 뒤 잠깐 섰다가(hold) 이물이 서쪽인 채로 북쪽 먼바다로 비켜나고(~30%), 그 자리에서 북쪽으로 돌아 동쪽을 본 뒤(~55%)
        // 동쪽 먼바다로 빨라지며 나간다. 부두 곁에서 돌면 고물이 부두를 쓸고 지나간다
        this.k = Math.min(1, this.k + dt / S.depart);
        const hold = 0.06;
        const u = Math.max(0, (this.k - hold) / (1 - hold));
        let hx = -1;
        let hz = 0;
        if (u < 0.3) {
          const s = ease.inOutCubic(u / 0.3);
          _a[0] = H.berth[0] + (H.departBack[0] - H.berth[0]) * s;
          _a[1] = H.berth[1] + (H.departBack[1] - H.berth[1]) * s;
        } else if (u < 0.55) {
          const s = ease.inOutCubic((u - 0.3) / 0.25);
          _a[0] = H.departBack[0] + (H.departTurn[0] - H.departBack[0]) * s;
          _a[1] = H.departBack[1] + (H.departTurn[1] - H.departBack[1]) * s;
          // 서쪽(0) → 북쪽(π/2) → 동쪽(π)
          hx = -Math.cos(s * Math.PI);
          hz = -Math.sin(s * Math.PI);
        } else {
          const s = ((u - 0.55) / 0.45) ** 2;
          _a[0] = H.departTurn[0] + (H.departEnd[0] - H.departTurn[0]) * s;
          _a[1] = H.departTurn[1] + (H.departEnd[1] - H.departTurn[1]) * s;
          hx = 1;
        }
        this.place(_a[0], _a[1], hx, hz, t);
        this.smoke(dt, 0.3);
        if (this.k >= 1) {
          this.root.visible = false;
          this.bed.clear((m) => g.pools.release(m));
          this.state = 'off';
          this.t = this.gapNext;
        }
        break;
      }
      default:
        break;
    }
    const m = this.decal.material;
    m.opacity += ((this.state === 'moored' ? 1 : 0.45) - m.opacity) * Math.min(1, dt * 6);
    // 배 위 말풍선: 실은 상자 수와 남은 시간
    if (this.state === 'moored') {
      _p.set(H.berth[0] - 0.6, SHIP.deck + 2.4, H.berth[1]);
      const almost = this.tLeft < S.almost;
      // 글은 실은 수나 남은 초가 바뀔 때만 다시 짓는다(매 프레임 새 글을 만들지 않게)
      const key = this.bed.count * 100000 + this.want * 1000 + Math.max(0, Math.ceil(this.tLeft));
      if (key !== this.tipKey) {
        this.tipKey = key;
        const NA = this.harbor.nation;
        this.tipHtml = `${ICON[this.harbor.kind] || ICON.crate}<b>${this.bed.count}/${this.want}</b> · ${clock(this.tLeft)}<small>${NA ? '손으로 실어요 · ' : ''}가득 실으면 ${ECON.ship.fullMult}배</small>`;
      }
      g.ui.bubble('ship', _p, this.tipHtml, almost ? 'order-sled almost' : 'order-sled');
    } else if (this.byeT > 0) {
      this.byeT -= dt;
      _p.set(this.root.position.x, SHIP.deck + 2.4, this.root.position.z);
      g.ui.bubble('ship', _p, '다음에 또 올게요', 'order-sled');
    }
  }

  // 굴뚝 연기(every초에 한 번)
  smoke(dt, every) {
    this.smokeT -= dt;
    if (this.smokeT > 0) return;
    this.smokeT = every;
    this.md.funnelTop.updateWorldMatrix(true, false);
    this.md.funnelTop.getWorldPosition(_p);
    this.harbor.puffs.emit(_p, { count: 1, size: 0.18, life: 2.0, up: 1.1, spread: 0.15, color: '#e9e6e2' });
  }

  statusText() {
    const name = this.harbor.nation ? '화물선' : '수출선';
    if (this.state === 'arrive') return `${name}이 와요`;
    if (this.state !== 'moored') return null;
    return `${name} ${this.bed.count}/${this.want} · ${clock(this.tLeft)}`;
  }

  // 저장 조각: next = 다음 배가 대기 시작할 때까지(오는 중이면 남은 뱃길, 떠나는 중이면 남은 뱃길 + 다음 간격),
  // open = 대 있던 배(살 상자 수·남은 시간·실은 상자). 다시 열면 그 배가 그 자리에 서서 이어 기다린다
  serialize() {
    const S = ECON.ship;
    let next;
    if (this.state === 'off') next = Math.max(0, this.t);
    else if (this.state === 'arrive') next = (1 - this.k) * S.arrive;
    else if (this.state === 'leave') next = (1 - this.k) * S.depart + this.gapNext;
    else next = S.resumeIn;
    const aboard = this.state === 'moored' ? this.bed.items.map((m) => [m.userData.kind, m.userData.gold ? 1 : 0]) : null;
    const open = aboard ? { want: this.want, tLeft: this.tLeft, aboard } : null;
    // 들어오던 배는 뱃길의 어디쯤인지도 적는다(다시 열면 그 자리부터 마저 들어온다: 처음부터 다시 오면 그만큼 늦다)
    const arriving = this.state === 'arrive' ? this.k : null;
    return { next, open, arriving };
  }

  // 불러온 판: 배는 떠나 있고 next 뒤에 다시 온다(resumeClamp로 자른다). open이 있으면 그 배로 대서 기다린다.
  // 손댄 값은 그 배를 버린다(그러면 next 뒤에 새 배가 온다)
  restore(d) {
    const g = this.game;
    const S = ECON.ship;
    const [a, b] = S.resumeClamp;
    const o = d && typeof d === 'object' ? d : {};
    const next = finiteNum(o.next);
    this.t = next >= 0 ? Math.min(b, Math.max(a, next)) : S.resumeIn;
    // 들어오던 배: 그 자리부터 마저 들어온다(0~1이 아니면 버리고 next 뒤에 새로 온다)
    const k = finiteNum(o.arriving);
    if (k >= 0 && k < 1 && !o.open) {
      this.state = 'arrive';
      this.k = k;
      this.root.visible = true;
      bez(HARBOR.arrive, ease.outCubic(k), _a);
      bezD(HARBOR.arrive, Math.min(0.999, ease.outCubic(k)), _d);
      this.place(_a[0], _a[1], _d[0], _d[1], 0);
      return;
    }
    const open = o.open;
    if (!open || typeof open !== 'object') return;
    const want = Math.floor(finiteNum(open.want));
    const tLeft = finiteNum(open.tLeft);
    if (!(want >= 1 && want <= this.bed.capacity) || !(tLeft > 0)) return;
    this.want = want;
    this.tLeft = Math.min(S.stay, tLeft);
    this.tickSec = 0;
    this.state = 'moored';
    this.root.visible = true;
    this.place(HARBOR.berth[0], HARBOR.berth[1], -1, 0, 0);
    this.root.updateWorldMatrix(true, true);
    for (const v of (Array.isArray(open.aboard) ? open.aboard : []).slice(0, want)) {
      // 옛 짐은 상자로 쳐야 문을 지나도 값이 오르지 않는다.
      const [kind, gold] = Array.isArray(v) ? v : ['crate', v];
      if (kind !== 'crate' && kind !== this.harbor.kind) continue;
      if (gold !== 0 && gold !== 1 && typeof gold !== 'boolean') continue;
      const m = g.pools.item(kind, !!gold);
      g.scene.add(m);
      this.bed.add(m, { instant: true });
    }
    // 가득 찼으면 이미 떠났을 배다: 하나 덜 싣고 선반이 받는 종류만 돌린다.
    if (this.bed.count >= this.want) {
      const m = this.bed.take();
      const P = this.harbor.packer;
      if (P && m.userData.kind === this.harbor.kind) P.out.add(m, { instant: true });
      else g.pools.release(m);
    }
    this.decal.material.opacity = 1;
  }
}

// ───────────── 항구 크레인 ─────────────
// idle(다음에 집을 곳을 보고 기다린다) → lift(맨 위 상자를 갈고리에 건다) → swing(배 짐칸 위로 돌아간다) → 상자를 배에 → back → idle.
// 집는 곳은 부두 깔판(상자가 있으면)이 먼저, 그다음 선반. 배가 그사이 가득 찼거나 떠났으면 상자를 집어 온 곳으로 되돌린다.
// 한 번에 ECON.crane.batch개까지 포개어 매달고, 한 바퀴는 craneCycle × batch초다(상자당 빠르기는 그대로, 팔만 느리게 돈다)
const sway = (k) => 0.5 - 0.5 * Math.cos(Math.PI * k);
class HarborCrane {
  constructor(game, harbor, animate) {
    const g = game;
    this.game = g;
    this.harbor = harbor;
    const md = makeHarborCrane();
    const [x, z] = HARBOR.crane;
    md.root.position.set(x, DECK_Y, z);
    g.scene.add(md.root);
    this.md = md;
    g.obstacles.push({ x, z, r: 0.55 });
    // 선반 가운데와 배 짐칸 가운데(댄 배는 늘 같은 자리·같은 방향이다)를 기둥에서 본 방향·거리, 갈고리 높이(기둥 밑 기준)
    harbor.packer.md.shelf.getWorldPosition(_p);
    this.shelf = { stack: harbor.packer.out, ...this.aimAt(_p.x, _p.z, 1.25) };
    const ship = this.aimAt(HARBOR.berth[0] - 0.6, HARBOR.berth[1], 1.3);
    this.aShip = ship.a;
    this.dShip = ship.d;
    this.yShip = ship.y;
    this.yHigh = 2.5;
    // 부두 깔판(시장 조 승진 뒤): aimPallet이 채운다
    this.pallet = null;
    this.aimPallet();
    // 지금 든 상자를 집어 온 곳, 돌아가 기다릴 곳
    this.from = this.shelf;
    this.home = this.shelf;
    this.yaw = this.shelf.a;
    this.d = this.shelf.d;
    this.y = this.yHigh;
    // 매단 상자: 둘째부터 첫째 밑에 포갠다(갈고리에 안 걸리게)
    this.hold = new Stack(g, md.grip, (i) => [0, -i * CRATE_H, 0, 0, 0, 0], Math.max(2, ECON.crane.batch || 1));
    this.state = 'idle';
    this.t = 0;
    md.jib.rotation.y = this.yaw;
    md.setHook(this.d, this.y);
    if (animate) g.popIn(md.root, 0.8);
  }

  // 기둥에서 (x, z)를 본 팔 방향 a·수레 거리 d, 갈고리를 내릴 높이 y
  aimAt(x, z, y) {
    const [cx, cz] = HARBOR.crane;
    return { a: Math.atan2(-(z - cz), x - cx), d: Math.hypot(x - cx, z - cz), y };
  }

  // 부두 깔판이 섰으면 그 자리를 잰다(깔판 윗면 + 상자 세 층 위로 갈고리를 내린다)
  aimPallet() {
    const L = this.harbor.pallet;
    if (!L || this.pallet) return;
    this.pallet = { stack: L.stack, ...this.aimAt(PALLET_AT.pos[0], PALLET_AT.pos[1], PALLET.h + 0.8) };
  }

  // 다음에 집을 곳: 깔판에 상자가 있으면 깔판, 아니면 선반(상자가 없으면 null)
  next() {
    // 캔 컨베이어가 없으면 크레인은 참치캔을 못 든다
    if (!this.harbor.machineLoads()) return null;
    if (this.pallet && this.pallet.stack.count > 0) return this.pallet;
    return this.shelf.stack.count > 0 ? this.shelf : null;
  }

  update(dt) {
    const g = this.game;
    const H = this.harbor;
    const S = H.ship;
    const B = Math.max(1, Math.floor(ECON.crane.batch) || 1);
    const C = H.craneCycle() * B;
    const T1 = 0.22 * C;
    const T2 = 0.44 * C;
    const T3 = C - T1 - T2;
    this.t += dt;
    switch (this.state) {
      case 'idle': {
        const src = this.next();
        const aim = src || this.shelf;
        const k = Math.min(1, dt * 5);
        this.yaw = turn(this.yaw, aim.a, k);
        this.d += (aim.d - this.d) * k;
        this.y += (this.yHigh - this.y) * k;
        if (src && S && S.wants() && S.tLeft > T2 + 0.3) {
          const n = Math.max(1, Math.min(B, src.stack.count, S.left()));
          for (let i = 0; i < n; i++) {
            const m = src.stack.take();
            if (m) this.hold.add(m, { dur: T1 * 0.9, arc: 0.3, delay: i * 0.05 });
          }
          this.from = src;
          this.state = 'lift';
          this.t = 0;
          g.audio.pick(2);
        }
        break;
      }
      case 'lift': {
        // 갈고리가 내려가 상자를 걸고 다시 올라온다
        const f = this.from;
        const k = Math.min(1, this.t / T1);
        this.yaw = turn(this.yaw, f.a, Math.min(1, dt * 10));
        this.d += (f.d - this.d) * Math.min(1, dt * 10);
        this.y = this.yHigh + (f.y - this.yHigh) * Math.sin(k * Math.PI);
        if (k >= 1) {
          this.state = 'swing';
          this.t = 0;
        }
        break;
      }
      case 'swing': {
        const f = this.from;
        const k = Math.min(1, this.t / T2);
        const e = sway(k);
        this.yaw = turn(f.a, this.aShip, e);
        this.d = f.d + (this.dShip - f.d) * e;
        this.y = this.yHigh + (this.yShip - this.yHigh) * e * e;
        if (k >= 1) this.release();
        break;
      }
      case 'back': {
        const h = this.home;
        const k = Math.min(1, this.t / T3);
        const e = sway(k);
        this.yaw = turn(this.aShip, h.a, e);
        this.d = this.dShip + (h.d - this.dShip) * e;
        this.y = this.yShip + (this.yHigh - this.yShip) * Math.sqrt(e);
        if (k >= 1) {
          this.state = 'idle';
          this.t = 0;
        }
        break;
      }
      default:
        break;
    }
    this.md.jib.rotation.y = this.yaw;
    this.md.setHook(this.d, this.y);
  }

  // 상자를 놓는다: 배가 아직 받으면 배 짐칸으로, 아니면 집어 온 곳으로 되돌린다(깔판이 꽉 찼으면 선반으로. 선반은 꽉 찼어도 위에 얹는다:
  // 저장 접기가 받는다)
  release() {
    const g = this.game;
    const S = this.harbor.ship;
    let loaded = 0;
    // 매단 차례 그대로(먼저 집은 것부터) 싣는다
    const held = [];
    for (let m = this.hold.take(); m; m = this.hold.take()) held.unshift(m);
    for (const m of held) {
      if (S && S.wants()) {
        S.load(m);
        loaded++;
      } else {
        const back = this.from === this.pallet && this.pallet && !this.pallet.stack.full ? this.harbor.pallet : null;
        if (back) back.add(m);
        else this.shelf.stack.add(m, { dur: 0.45, arc: 0.8 });
      }
    }
    if (loaded) g.audio.drop(1);
    this.home = this.next() || this.shelf;
    this.state = 'back';
    this.t = 0;
  }
}

// ───────────── 부두 깔판(시장 조 승진) ─────────────
// 싣는 칸 서쪽 끝의 나무 깔판(상자 ECON.core.pallet.cap개). 반장이 배가 없는 동안 선반 상자를 미리 쌓는다(market.js 일판 stage).
// 배가 대면 크레인(HarborCrane.next)도 싣는 칸에 선 사람(update)도 깔판 상자부터 싣는다. 배가 안 받을 때 내려놓은 상자는 깔판에 얹힌다(sink)
class Pallet {
  constructor(game, harbor, animate) {
    const g = game;
    this.game = g;
    this.harbor = harbor;
    const md = makePallet();
    md.root.position.set(PALLET_AT.pos[0], DECK_Y, PALLET_AT.pos[1]);
    g.scene.add(md.root);
    this.md = md;
    const B = PALLET_AT.body;
    g.obstacles.push({ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1 });
    g.ejectFromObstacles(g.player);
    // 상자는 길게 남북으로 눕혀 두 줄씩(크레인 갈고리처럼 같은 자리에 층층이)
    this.stack = new Stack(g, md.anchor, layouts.grid(2, 1, 0.62, 0, CRATE_H, 0.04, Math.PI / 2), ECON.core.pallet.cap);
    const ship = () => harbor.ship;
    // 5단계 손님 배 A가 참치캔을 바라는 동안(예고부터)은 깔판도 받지 않는다: 든 캔은 배 A로 바로 싣는다
    const fleetSoon = () => {
      const F = g.mods && g.mods.nation && g.mods.nation.fleet;
      return !!F && F.owed('canbox') > 0;
    };
    const royalWant = () => g.kingdom?.royal?.owed('canbox') || 0;
    const taking = () => (!!ship() && ship().wants()) || fleetSoon() || royalWant() > 0;
    this.sink = {
      kind: 'crate',
      zone: ZONES.shipLoad,
      stand: HARBOR.loadStand,
      accepts: (k) => k === harbor.kind && !taking(),
      canAccept: (k) => k === harbor.kind && !taking() && !this.stack.full,
      push: (m) => this.add(m),
    };
    this.source = {
      kind: 'canbox',
      zone: ZONES.shipLoad,
      stand: HARBOR.loadStand,
      stack: this.stack,
      canTake: () => !!harbor.nation && g.carryCount('canbox') < royalWant(),
    };
    g.sinks.push(this.sink);
    this.t = 0;
    if (animate) g.popIn(md.root, 0.7);
  }

  add(m) {
    this.stack.add(m, { dur: 0.35, arc: 0.7 });
  }

  // 싣는 칸에 선 사람: 배가 더 받는 동안 깔판 상자가 하나씩 배로 날아간다(든 상자보다 먼저). 5단계는 손님 배 A가 참치캔을 바라는 동안 깔판 캔이 배 A로
  update(dt) {
    const g = this.game;
    const S = this.harbor.ship;
    const F = g.mods && g.mods.nation && g.mods.nation.fleet;
    const to = S && S.wants() ? S : F && F.wants('canbox') && this.harbor.kind === 'canbox' ? F : null;
    const p = g.player;
    if (to && this.stack.count > 0 && inZone(ZONES.shipLoad, p.x, p.z)) {
      this.t -= dt;
      if (this.t <= 0) {
        to.load(this.stack.take());
        g.audio.drop(1);
        this.t = 0.1;
      }
    } else this.t = 0;
  }
}
