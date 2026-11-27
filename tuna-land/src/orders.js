// 주문 썰매: 이웃 캠프 썰매가 동쪽 울타리 밖 길로 와서 서고, 정해진 시간 안에 스테이크(나중엔 구이·덮밥도)를 실어 달라고 한다.
// 다 채우면 1.8배(넉넉히 남기고 채우면 그 1.25배), 시간이 다 되면 실은 만큼만 제값이다. 놓쳐도 잃는 건 없다.
// 플레이어만 싣는다: 어떤 일꾼에게도 이 자리(sink)를 주지 않는다.
//   away → arriving(3.5초, 동쪽 x 26에서 미끄러져 온다) → waiting(실을 수 있다) → departing(3.5초) → away(55~90초,
//   2번 판매대 전에 주문을 다 채웠으면 14~24초: ECON.orders.gapSingle). 4단계 문(참치 파티)부터는 더 오지 않는다(서 있던 썰매는 마저 기다린다)
import * as THREE from 'three';
import { DECK_Y, ECON, ORDER_STATION, ZONES, finiteNum } from './config.js';
import { Stack, layouts } from './stack.js';
import { STEAK_H } from './art/items.js';
import { ICON, formatTime, formatMoney } from './ui.js';
import { DECAL } from './textures.js';
import { makeOrderSled } from './art/kitchen.js';
import { ease } from './fx.js';
import { clock } from './tide.js';
// 김밥·모둠 한 개 값은 ECON_PARTY.kimbap·moduum에서 읽는다(옛 저장의 서 있던 파티 썰매 주문).
import { ECON_PARTY } from './config/stage4.js';

const O = ECON.orders;
const S = ORDER_STATION;
// 1~3단계 주문 종류(셋). 김밥·모둠·고래 스테이크는 옛 저장의 서 있던 파티·순록 썰매 주문만 쓴다(그 썰매가 마저 기다린다).
// 주문·짐칸·저장은 ORDER_KINDS를 다 돈다(없는 종류는 0)
export const ORDER_KINDS = ['steak', 'gui', 'jeon', 'kimbap', 'moduum', 'whalesteak'];
const PARTY_KINDS = new Set(['kimbap', 'moduum']);
const zero = () => ({ steak: 0, gui: 0, jeon: 0, kimbap: 0, moduum: 0, whalesteak: 0 });
const _p = new THREE.Vector3();

// ───────────── 게임 없이 주문을 고르고 값을 매기는 함수 ─────────────
const pick = (list, r) => list[Math.floor(r() * list.length)];
// [[값, 몫], ...]에서 몫대로 하나
function weighted(pairs, r) {
  let x = r();
  for (const [v, w] of pairs) {
    if (x < w) return v;
    x -= w;
  }
  return pairs[pairs.length - 1][0];
}

// 썰매가 도착한 순간 가진 것으로 주문을 고른다. has(id): 그 해금이 있나
function rollOrder(has, r = Math.random) {
  const st = O.steaks;
  // 캠프 확장 전에는 판매대도 라인도 하나라 작은 스테이크 주문만 온다(요리 마당도 아직 열 수 없다)
  if (!has('expand1')) return { steak: pick(st.early, r), gui: 0, jeon: 0 };
  let steak = pick(has('netB') ? st.netB : has('worker2') ? st.worker2 : st.base, r);
  let gui = has('yard') ? weighted(has('netB') ? O.gui.netB : O.gui.yard, r) : 0;
  const jeon = has('pot') && r() < (has('festival') ? O.jeonChanceFest : O.jeonChance) ? 1 : 0;
  // 축제 뒤에는 주문이 커진다: 스테이크는 6의 배수로 맞춘다
  if (has('festival')) {
    steak = Math.round((steak * O.festScale) / 6) * 6;
    if (gui > 0) gui += O.gui.festBonus;
  }
  return { steak, gui, jeon };
}

// 첫 주문(스테이크 8개, 60초)은 정해져 있다
function firstOrder() {
  return { need: { steak: O.first.steak, gui: 0, jeon: 0 }, time: O.first.time };
}

function orderTime(need) {
  // 파티 썰매: 김밥은 스테이크 둘 몫, 모둠은 덮밥 몫의 시간(없는 칸은 0)
  return O.baseTime + O.perSteak * need.steak + O.perGui * need.gui + O.perJeon * need.jeon + O.perSteak * 2 * (need.kimbap || 0) + O.perJeon * (need.moduum || 0) + O.perJeon * (need.whalesteak || 0);
}

// 실은 물건 하나의 바탕값(황금 레이저 배율 전). 구이·덮밥에는 양념 비법이 붙는다.
// mult: 강화 패드 배율(game.dishMult(kind), 구이 강화·덮밥 강화). 생략하면 1
export function itemBase(kind, gold, recipe, mult = 1) {
  if (kind === 'steak') return ECON.steakPrice * (gold ? ECON.goldMult : 1);
  // 김밥·모둠(4단계): 조각 파일 값 × 황금 × mult(강화·등급, 부르는 쪽이 넘긴다)
  if (PARTY_KINDS.has(kind)) return ECON_PARTY[kind].price * (gold ? ECON_PARTY[kind].goldMult : 1) * mult;
  const E = kind === 'gui' ? ECON.gui : kind === 'jeon' ? ECON.jeon : null;
  if (!E) throw new Error(`주문에 실을 수 없는 종류: ${kind}`);
  return E.price * (gold ? E.goldMult : 1) * (recipe ? ECON.recipeMult : 1) * mult;
}

// full: 다 채웠나, fast: 시간을 넉넉히(40% 이상) 남기고 채웠나, premium: 황금 레이저, mult: 다 채운 배율(파티 썰매 ×2.5, 없으면 ×1.8)
function orderPay(base, full, fast, premium, mult = O.mult) {
  let v = base;
  if (full) v *= mult * (fast ? O.fastMult : 1);
  if (premium) v *= ECON.premiumMult;
  return Math.round(v);
}

// 지폐로 쪼갠다: 한 장 최대 $100, 최대 24장(남는 몫은 마지막 장에)
function splitBills(v) {
  if (!(v > 0)) return [];
  const n = Math.min(O.billsMax, Math.ceil(v / O.billMax));
  const bills = [];
  for (let i = 0; i < n - 1; i++) bills.push(O.billMax);
  bills.push(v - O.billMax * (n - 1));
  return bills;
}

// ───────────── 썰매 ─────────────
export class OrderDesk {
  // animate: 방금 산 것(6초 뒤 첫 썰매) / 불러온 판(restore()가 다음 도착 시간을 넣는다)
  constructor(game, animate = true, rnd = Math.random) {
    this.game = game;
    this.rnd = rnd;
    // 서는 자리(4단계 파티 가판이 setStation으로 옮긴다: 칸·서는 자리는 같은 물체의 값을 바꿔 autopilot·안내가 같은 것을 본다)
    this.S = S;
    this.zone = ZONES.orderLoad;
    this.stand = S.stand;
    this.bedX = S.bed[0];
    // 썰매 모델은 길이 방향이 x(길을 따라 미끄러진다)
    const sled = makeOrderSled();
    this.sled = sled;
    this.root = sled.root;
    this.root.position.set(S.laneFrom, DECK_Y, S.laneZ);
    this.root.visible = false;
    game.scene.add(this.root);
    // 짐칸: 6칸씩 층층이. 칸 간격이 스테이크보다 좁아 겹치므로 칸마다 살짝 높인다.
    // 받침 자리는 짐칸 바닥면이라 두께 절반만큼 올려 얹는다(판매대 addTable과 같은 약속)
    sled.bed.position.y += STEAK_H / 2;
    this.bed = new Stack(game, sled.bed, layouts.grid(3, 2, 0.7, 0.5, STEAK_H, 0.18, 0, 0.006), 64);
    // 썰매 뒤(동쪽)에서 미는 짐꾼 둘. 사람 묶음이 꽉 차 있으면 짐꾼 없이 온다
    this.porters = [];
    for (const [x, z] of S.porters) {
      const a = game.people.makePorter();
      if (!a) continue;
      a.root.position.set(S.laneFrom + (x - S.bed[0]), DECK_Y, z);
      a.root.rotation.y = -Math.PI / 2;
      a.visible = false;
      game.scene.add(a.root);
      this.porters.push({ a, dx: x - S.bed[0] });
    }
    // 싣는 칸(주황 점선): 썰매가 서 있을 때만 진하게
    this.decal = game.zoneDecal(this.zone, DECAL.load, animate);
    this.decal.material.opacity = 0.45;
    this.state = 'away';
    this.t = animate ? O.firstDelay : O.resumeIn;
    this.k = 0;
    this.speed = 0;
    this.need = zero();
    this.got = zero();
    this.tLeft = 0;
    this.tTotal = 0;
    this.gapNext = 0;
    this.byeT = 0;
    // 마지막으로 똑딱 소리를 낸 남은 초(5초 안으로 들어오면 초마다 한 번)
    this.tickSec = 0;
    // 아직 한 번도 주문을 받지 않았으면 다음 썰매가 첫 주문을 가져온다(저장된 통계로 판단해 다시 열어도 같다)
    const st = game.stats;
    this.first = !(st.orders > 0) && !(st.ordersMissed > 0);
    this.sink = {
      kind: 'order',
      zone: this.zone,
      stand: this.stand,
      // 서서 기다리는 썰매에 이미 다 실었거나 주문에 없는 것을 든 채 싣는 칸에 서면(game.interact)
      refuse: () => (this.state === 'waiting' ? '썰매에 필요 없는 거예요' : null),
      accepts: (k) => this.wants(k),
      canAccept: (k) => this.wants(k),
      push: (m) => this.load(m),
    };
    game.sinks.push(this.sink);
  }

  // 이 종류를 아직 더 실어야 하나(썰매가 서서 기다릴 때만)
  wants(kind) {
    return this.state === 'waiting' && (this.need[kind] || 0) > (this.got[kind] || 0);
  }

  left(kind) {
    return this.state === 'waiting' ? Math.max(0, (this.need[kind] || 0) - (this.got[kind] || 0)) : 0;
  }

  // 지금 다 채우면 1.25배를 더 받는 구간인가
  get fast() {
    return this.state === 'waiting' && this.tLeft >= O.fastShare * this.tTotal;
  }

  get almost() {
    return this.state === 'waiting' && this.tLeft < 15;
  }

  load(m) {
    const k = m.userData.kind;
    // 다 찼는지는 밀어 넣는 순간 센다(날아가는 중인 것까지 이미 실은 것)
    this.got[k]++;
    this.bed.add(m, { dur: 0.45, arc: 1.2 });
    if (ORDER_KINDS.every((q) => (this.got[q] || 0) >= (this.need[q] || 0))) this.finish(true);
  }

  // 지금 짐칸에 실린 것의 바탕값 합
  base() {
    const g = this.game;
    const recipe = g.unlocked.has('recipe');
    let b = 0;
    for (const m of this.bed.items) b += this.value(m.userData.kind, m.userData.gold, recipe);
    return b;
  }

  // 한 개의 바탕값(황금 레이저 배율 전). 고래 스테이크(5단계)는 참치 나라 모듈의 값(game.dishPrice)
  value(k, gold, recipe) {
    if (k === 'whalesteak') return this.game.dishPrice({ userData: { kind: k, gold: !!gold } }) || 0;
    return itemBase(k, gold, recipe, this.kindMult(k));
  }

  // 종류 하나의 값 배율(강화 × 등급). 김밥·모둠은 파티 가판 모듈이 매긴다(판매대 등급·김밥/모둠 강화)
  kindMult(k) {
    const g = this.game;
    const P = g.mods && g.mods.party;
    if (PARTY_KINDS.has(k) && P && P.kindMult) return P.kindMult(k);
    return g.dishMult(k) * g.kindTier(k);
  }

  open() {
    const g = this.game;
    let need;
    let time;
    if (this.first) ({ need, time } = firstOrder());
    else {
      need = rollOrder((id) => g.unlocked.has(id), this.rnd);
      time = orderTime(need);
      // 순록 썰매는 남은 재고와 굽는 시간으로 받을 수 있는 고래 스테이크만 바란다.
      if (need.whalesteak > 0 && need.whalesteak > g.mods.nation.steakAvailable(time)) {
        need.whalesteak = 0;
        time = orderTime(need);
      }
    }
    this.need = { ...zero(), ...need };
    this.got = zero();
    this.tTotal = time;
    this.tLeft = time;
    this.state = 'waiting';
    this.tickSec = 0;
    g.audio.horn();
    if (this.first) g.ui.toast('주문 썰매가 왔어요', `스테이크 ${need.steak}개 · ${formatTime(time).replace(' 00초', '')} 안에 실어요`);
  }

  finish(full) {
    const g = this.game;
    const fast = full && this.fast;
    const base = this.base();
    const v = orderPay(base, full, fast, g.flags.gold, O.mult);
    // 요리별 판매(강화 패드 추정): 주문 값을 짐칸 물건의 바탕값 몫대로 나눈다
    if (v > 0 && base > 0) {
      const recipe = g.unlocked.has('recipe');
      for (const m of this.bed.items) {
        const k = m.userData.kind;
        g.emit('sale', k, (v * this.value(k, m.userData.gold, recipe)) / base);
      }
    }
    this.sled.bed.getWorldPosition(_p);
    _p.y += 0.6;
    if (v > 0) {
      // 값은 지폐로 짐칸에서 1번 돈 자리로 날아간다
      splitBills(v).forEach((b, i) => (this.cash || g.tables[0].cash).addBill(b, _p, i * 0.05));
      g.addRevenue(v);
      g.stats.orderRevenue += v;
    }
    _p.y += 1.4;
    if (full) {
      g.stats.orders++;
      g.audio.orderDone();
      for (const p of this.porters) p.a.play('yes');
      g.cheer(1, 1.6);
      g.buzz([20, 40, 20]);
      // 축제 조건이 남은 동안에는 몇 번째 주문인지 함께 알린다(조건을 다 채웠거나 면제받은 판(옛 저장·축제를 연 판)은 떠오르는 숫자와 나팔만: needGoal이 0)
      const need = g.needGoal('orders');
      const n = g.stats.orders;
      const counting = need > 0 && n <= need;
      g.ui.floatText(_p, `+$${formatMoney(v)} 주문 완료!${counting ? ` · ${n}/${need}` : ''}`, 'money big');
      if (counting) g.ui.toast(`주문 완료! ${n}/${need}`, n < need ? `축제까지 주문 ${need - n}번 더` : '축제 주문을 다 채웠어요');
    } else {
      g.stats.ordersMissed++;
      this.byeT = 1.5;
      // 멀리(ECON.missQuiet 넘게) 있으면 실패음·진동은 뺀다(떠나는 말풍선·통계는 그대로)
      g.missCue(this.stand[0], this.stand[1]);
      if (v > 0) g.ui.floatText(_p, `+$${formatMoney(v)}`, 'money');
    }
    this.first = false;
    this.state = 'departing';
    this.k = 0;
    // 판매대가 하나일 때 주문을 다 채우면 다음 썰매가 곧 온다. 판매대가 손님 수에 막혀도 손으로 더 잡은 몫을 팔 곳이 생긴다.
    // 놓친 주문 뒤에는 평소 간격을 써서 주문을 안 싣는 사람에게 썰매가 줄줄이 오지 않게 한다.
    const gap = full && !g.unlocked.has('tableB') ? O.gapSingle : O.gap;
    this.gapNext = gap[0] + this.rnd() * (gap[1] - gap[0]);
  }

  // 썰매(와 짐꾼)를 길 위 x에 놓는다
  place(x, dt) {
    const p = this.root.position;
    this.speed = dt > 0 ? Math.abs(x - p.x) / dt : 0;
    p.x = x;
  }

  update(dt, t) {
    const g = this.game;
    switch (this.state) {
      case 'away':
        // 4단계 문(참치 파티)부터 썰매가 더 오지 않는다(시계가 줄지 않는다: 난수도 쓰지 않는다). 싣는 칸 그림도 걷는다
        if (g.unlocked.has('partygate')) {
          this.decal.visible = false;
          break;
        }
        this.t -= dt;
        if (this.t <= 0) {
          this.state = 'arriving';
          this.k = 0;
          this.root.position.x = this.S.laneFrom;
          this.root.visible = true;
          for (const p of this.porters) p.a.visible = true;
        }
        break;
      case 'arriving':
        this.k = Math.min(1, this.k + dt / O.arrive);
        this.place(this.S.laneFrom + (this.bedX - this.S.laneFrom) * ease.outQuad(this.k), dt);
        if (this.k >= 1) {
          this.speed = 0;
          this.open();
        }
        break;
      case 'waiting':
        this.speed = 0;
        this.tLeft -= dt;
        // 5초 안으로 들어오면 초마다 똑딱
        if (this.tLeft > 0 && this.tLeft < 5 && Math.ceil(this.tLeft) !== this.tickSec) {
          this.tickSec = Math.ceil(this.tLeft);
          g.audio.tick();
        }
        if (this.tLeft <= 0) {
          this.tLeft = 0;
          this.finish(false);
        }
        break;
      case 'departing':
        this.k = Math.min(1, this.k + dt / O.depart);
        this.place(this.bedX + (this.S.laneFrom - this.bedX) * this.k * this.k, dt);
        if (this.k >= 1) {
          this.bed.clear((m) => g.pools.release(m));
          this.root.visible = false;
          for (const p of this.porters) p.a.visible = false;
          this.state = 'away';
          this.t = this.gapNext;
        }
        break;
      default:
        break;
    }
    // 짐꾼: 올 때는 서쪽을 보고 밀고, 갈 때는 동쪽을 보고 끈다
    const yaw = this.state === 'departing' ? Math.PI / 2 : -Math.PI / 2;
    for (const p of this.porters) {
      const r = p.a.root;
      r.position.x = this.root.position.x + p.dx;
      r.rotation.y += Math.atan2(Math.sin(yaw - r.rotation.y), Math.cos(yaw - r.rotation.y)) * Math.min(1, dt * 8);
      p.a.update(dt, Math.min(5, this.speed), this.state !== 'waiting');
    }
    const m = this.decal.material;
    m.opacity += ((this.state === 'waiting' ? 1 : 0.45) - m.opacity) * Math.min(1, dt * 6);
    // 짐칸 위 말풍선: 남은 개수와 시간
    if (this.state === 'waiting') {
      _p.copy(this.root.position);
      _p.y += 2.4;
      g.ui.bubble('order-sled', _p, this.bubbleHtml(), this.almost ? 'order-sled almost' : 'order-sled');
    } else if (this.byeT > 0) {
      this.byeT -= dt;
      _p.copy(this.root.position);
      _p.y += 2.4;
      g.ui.bubble('order-sled', _p, '다음에 또 올게요', 'order-sled');
    }
  }

  bubbleHtml() {
    const parts = [];
    for (const k of ORDER_KINDS) if (this.need[k] > 0) parts.push(`${ICON[k] || ''}<b>${this.got[k]}/${this.need[k]}</b>`);
    let html = `${parts.join(' ')} · ${clock(this.tLeft)}`;
    if (this.fast) html += `<small>빨리 채우면 +$${formatMoney(this.fastBonus())}</small>`;
    return html;
  }

  // 지금 빨리 다 채우면 더 받는 돈(황금이 섞이지 않은 것으로 친 어림값). 배수(1.25배) 대신 돈으로 보여 준다
  fastBonus() {
    const g = this.game;
    const recipe = g.unlocked.has('recipe');
    let base = 0;
    for (const k of ORDER_KINDS) if (this.need[k] > 0) base += this.value(k, false, recipe) * this.need[k];
    return orderPay(base, true, true, g.flags.gold, O.mult) - orderPay(base, true, false, g.flags.gold, O.mult);
  }

  // 상태 칩 문구(null이면 숨김). 개수는 종류를 합쳐 센다
  statusText() {
    if (this.state === 'arriving') return '주문 썰매가 와요';
    if (this.state !== 'waiting') return null;
    let got = 0;
    let need = 0;
    for (const k of ORDER_KINDS) {
      got += this.got[k];
      need += this.need[k];
    }
    return `주문 ${got}/${need} · ${clock(this.tLeft)}`;
  }

  // 저장 조각: orderIn = 다음 썰매까지 남은 초(events.orderIn), bill = cash[0]에 덧붙일 돈(지금은 늘 0),
  // open = 기다리던 주문(events.order): 주문한 수·남은 시간·짐칸에 실은 것. 다시 열면 썰매가 그 자리에서 이어 기다린다(다시 열어 주문을 고르지 못하게).
  serialize() {
    let orderIn;
    if (this.state === 'away') orderIn = Math.max(0, this.t);
    else if (this.state === 'arriving') orderIn = (1 - this.k) * O.arrive;
    else if (this.state === 'departing') orderIn = (1 - this.k) * O.depart + this.gapNext;
    else orderIn = O.resumeIn;
    const open =
      this.state === 'waiting'
        ? { need: { ...this.need }, tLeft: this.tLeft, tTotal: this.tTotal, first: this.first, bed: this.bed.items.map((m) => [m.userData.kind, m.userData.gold ? 1 : 0]) }
        : null;
    return { orderIn, bill: 0, open };
  }

  // 불러온 판: 썰매는 떠나 있고, orderIn 뒤에 온다(5~120초로 자른다). open(기다리던 주문)이 있으면 그 주문으로 서서 기다린다.
  // 손댄 값은 주문을 버리고 orderIn 뒤에 새 썰매를 보낸다.
  restore(orderIn, open = null) {
    const [a, b] = O.resumeClamp;
    this.t = typeof orderIn === 'number' && Number.isFinite(orderIn) ? Math.min(b, Math.max(a, orderIn)) : O.resumeIn;
    if (!open || typeof open !== 'object' || !open.need || typeof open.need !== 'object') return;
    const need = zero();
    for (const k of ORDER_KINDS) {
      const v = Math.floor(finiteNum(open.need[k]));
      need[k] = v >= 0 && v <= 64 ? v : 0;
    }
    const tTotal = finiteNum(open.tTotal);
    const tLeft = finiteNum(open.tLeft);
    if (!ORDER_KINDS.some((k) => need[k] > 0) || !(tTotal > 0) || !(tLeft > 0)) return;
    const g = this.game;
    this.need = need;
    this.got = zero();
    this.tTotal = Math.min(600, tTotal);
    this.tLeft = Math.min(this.tTotal, tLeft);
    this.first = this.first && open.first === true;
    this.tickSec = 0;
    // 짐칸에 실었던 것(종류마다 주문한 수까지만). 다 찼으면 저장되기 전에 이미 끝났을 주문이라 하나 덜 싣는다
    for (const it of Array.isArray(open.bed) ? open.bed.slice(0, 64) : []) {
      if (!Array.isArray(it) || !ORDER_KINDS.includes(it[0]) || this.got[it[0]] >= need[it[0]]) continue;

      const m = g.pools.item(it[0], !!it[1]);
      g.scene.add(m);
      this.bed.add(m, { instant: true });
      this.got[it[0]]++;
    }
    if (ORDER_KINDS.every((k) => this.got[k] >= this.need[k])) {
      const m = this.bed.take();
      if (m) {
        this.got[m.userData.kind]--;
        g.pools.release(m);
      }
    }
    this.state = 'waiting';
    this.speed = 0;
    this.root.position.x = this.bedX;
    this.root.visible = true;
    for (const p of this.porters) {
      p.a.visible = true;
      p.a.root.position.x = this.bedX + p.dx;
    }
    this.decal.material.opacity = 1;
  }

  // 썰매가 서는 자리를 옮긴다(4단계: 파티 마당 북쪽 가장자리 → ㄷ 썰매 문). st: ORDER_STATION과 같은 꼴. 싣는 칸·서는 자리는 같은 물체의
  // 값을 바꾼다(ZONES.orderLoad·stand를 들고 있는 autopilot·안내·game.sinks가 그대로 새 자리를 본다). 서서 기다리던 썰매는 새 자리에 바로 선다
  setStation(st) {
    const g = this.game;
    this.S = st;
    Object.assign(this.zone, st.zone);
    this.stand[0] = st.stand[0];
    this.stand[1] = st.stand[1];
    this.bedX = st.bed[0];
    this.root.position.z = st.laneZ;
    this.root.position.x = this.state === 'waiting' ? this.bedX : this.state === 'away' ? st.laneFrom : this.root.position.x;
    this.porters.forEach((p, i) => {
      const q = st.porters[i] || st.porters[0];
      p.dx = q[0] - st.bed[0];
      p.a.root.position.z = q[1];
      p.a.root.position.x = this.root.position.x + p.dx;
    });
    // 싣는 칸 그림을 새 칸으로
    const op = this.decal.material.opacity;
    this.decal.removeFromParent();
    this.decal = g.zoneDecal(this.zone, DECAL.load, false);
    this.decal.material.opacity = op;
  }
}
