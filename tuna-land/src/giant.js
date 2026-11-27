// 대왕 참치: 몇 분마다 작살 발판 앞바다에 커다란 참치가 나타나 G.dur초 동안 맴돈다. 작살로만 잡힌다(need()번 맞히면 끌려 나온다).
// 잡으면 부두에 끌어올려 해체한다. 스테이크(G.steaks, G.goldEvery장마다 황금)가 모자란 더미로 쏟아진다(조각마다
// (더미 수 + 오는 몫)/상한이 가장 낮은 지어진 더미, 같으면 앞 번호. 다 찼으면 그 라인의 밀린 몫).
// 대왕 참치는 로봇팔을 산 뒤에도 작살에 손이 갈 까닭을 만든다.
// 2단계에서 해체쇼 무대를 샀으면 끌어올린 대왕 참치를 무대로 보내 큰돈을 받는다(market.js가 onCatch를 바꿔 끼운다).
// 진행 중인 출몰은 저장하지 않는다(다음 출몰까지의 시간만 events.giantIn).
import * as THREE from 'three';
import { DECK_Y, ECON, HARPOONS } from './config.js';
import { makeTuna, disposeTuna } from './art/tunaProxy.js';
import { ease, quiet } from './fx.js';
import { clock } from './tide.js';
import { ladderStage, pickTier } from './bait.js';

const G = ECON.giant;

// ── 해체 고기 나누기 ──
// 지어진 더미 줄(game.heapNeed 꼴 [{ i, count, cap, inbound }], 라인 차례). heapNeed가 없는 판(검사용 가짜 판)은 라인에서 바로 센다
function heapRows(g) {
  if (typeof g.heapNeed === 'function') return g.heapNeed();
  return g.lines.filter(Boolean).map((l) => ({ i: l.index, count: l.laser.heap.count, cap: l.laser.heap.capacity, inbound: l.backlog.length }));
}

// n조각의 행선지와 황금 여부: [{ i: 라인 번호, gold }](쏟아지는 차례). 조각마다 (수 + 오는 몫)/상한이 가장 낮은 더미(같으면 앞 번호)를 고르고
// 그 더미 수를 하나 늘려 다음 조각을 고른다(물 채우기: 모자란 더미부터 고르게). 다 찬 더미는 비율이 1 이상이라 덜 찬 더미가 있는 동안은
// 안 고른다(다 찼으면 비율이 가장 낮은 라인: 부르는 쪽이 그 라인 밀린 몫으로 보낸다).
// 황금(goldEvery장마다 하나, 모두 ⌈n/goldEvery⌉장)은 더미 차례로 줄 세운 순번으로 매긴다: 쏟아지는 차례(더미를 번갈아 간다)로 매기면
// 더미가 번갈아 받는 주기와 황금이 나오는 주기가 같으면 한 더미에만 황금이 몰린다. 저장 접기(foldPending)도 같은 셈이다.
export function spillPlan(rows, n, goldEvery = G.goldEvery) {
  const live = rows.map((r) => ({ i: r.i, level: r.count + (r.inbound || 0), cap: Math.max(1, r.cap), got: 0 }));
  if (!live.length) return [];
  const order = [];
  for (let k = 0; k < n; k++) {
    let best = live[0];
    for (const r of live) if (r.level / r.cap < best.level / best.cap) best = r;
    order.push(best);
    best.level++;
    best.got++;
  }
  // 더미 차례로 줄 세운 순번의 시작(앞 더미들이 받은 수의 합)
  let at = 0;
  const base = new Map();
  for (const r of live) {
    base.set(r, at);
    at += r.got;
  }
  const seen = new Map();
  return order.map((r) => {
    const j = seen.get(r) || 0;
    seen.set(r, j + 1);
    return { i: r.i, gold: (base.get(r) + j) % Math.max(1, goldEvery) === 0 };
  });
}

// 해체 알림 아랫줄은 조각이 모자란 더미로 나뉘어 쏟아진다고 알려 준다.
const SPILL_TEXT = '스테이크가 모자란 더미로 쏟아졌어요';

// 조각마다 날아가는 시간이 조금씩 다르게(게임 난수 대신 고정된 흩뿌림: 난수 차례를 쓰지 않는다)
const jitter = (k) => {
  const v = Math.sin(k * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};
const _p = new THREE.Vector3();
// 첫 대왕 참치는 첫 주문이 끝나고(다 채웠든 시간이 다 됐든) 이만큼(초) 뒤에, 또는 셋째 마디가 열리면 온다(둘 중 먼저).
// 첫 주문 썰매와 겹치면 대왕 참치 소식이 첫 주문 안내를 안내 띠에서 밀어낸다.
const FIRST_AFTER_ORDER = 40;
const FIRST_STEP = 3;
const SCALE = 2.4;
// 등지느러미가 물 위로 나올 만큼 얕게
const SWIM_Y = -0.05;
// 사건 끝의 단계 길이(초): 끌려 나오기, 부두 해체, 놓쳐서 돌아가기. 저장(serialize)이 남은 시간을 셀 때도 이 값을 쓴다
const HAUL_T = 1.1;
const CUT_T = 1.0;
const GONE_T = 2.2;
// 다시 열었을 때 다음 출몰이 다시 안 열었을 때보다 한 프레임이라도 일찍 오지 않게 더하는 여유(초: 단계가 프레임 끝에서 넘어가는 몫)
const RESUME_SAFE = 0.1;

export class GiantTuna {
  constructor(game) {
    this.game = game;
    // off(다음 출몰 기다림) → warn(먼바다에서 다가온다) → on(맴돈다, 작살로 맞힐 수 있다)
    //   → haul(끌려 나온다) → cut(부두에서 해체) → off  /  on에서 시간이 다 되면 gone(돌아간다) → off
    this.state = 'off';
    this.t = G.firstDelay;
    this.hits = 0;
    this.mesh = null;
    this.ang = 0;
    const [hx, hz] = HARPOONS.main.pos;
    // 맴도는 가운데: 작살 발판에서 바다 쪽으로(작살이 닿는 거리)
    this.cx = hx - 0.3;
    this.cz = hz - 5.2;
    // 끌어올려 해체하는 자리: 작살 발판 서쪽 부두(발판·더미·패드를 덮지 않는 빈 바닥)
    this.land = new THREE.Vector3(hx - 1.55, DECK_Y + 0.55, hz + 0.35);
    this.from = new THREE.Vector3();
    this.rippleT = 0;
    this.cutT = 0;
    this.k = 0;
    this.flinch = 0;
    // 잡았을 때 할 일(기본: 스테이크로 해체해 모자란 더미로, spill). 2단계 해체쇼 무대가 바꿔 끼운다(쇼도 spill로 쏟는다)
    this.onCatch = null;
    // 아직 한 번도 안 왔다(첫 출몰은 firstReady를 기다린다). 불러온 판에서 이미 잡아 본 판이면 기다리지 않는다
    this.gated = !(game.stats.giants > 0);
    // 첫 주문이 끝난 것을 처음 본 게임 시각
    this.orderEndAt = null;
  }

  // 첫 출몰을 해도 되나: 첫 주문 썰매가 오고 있거나 서 있는 동안은 기다리고(셋째 마디가 열렸어도: 주문 썰매를 마디의 마지막으로 사면
  // 셋째 마디가 열리는 순간 첫 주문이 온다), 그 주문이 끝나고 FIRST_AFTER_ORDER초가 지났거나 셋째 마디가 열렸으면 온다.
  // 주문 썰매를 아직 안 샀으면 셋째 마디(주문 썰매가 든 둘째 마디를 다 사야 열린다)까지 기다린다
  firstReady() {
    if (!this.gated) return true;
    const g = this.game;
    const O = g.orders;
    if (O && O.first) return false;
    if (g.stepNow() >= FIRST_STEP) return true;
    if (!O) return false;
    if (this.orderEndAt === null) this.orderEndAt = g.stats.time;
    return g.stats.time - this.orderEndAt >= FIRST_AFTER_ORDER;
  }

  get active() {
    return this.state === 'on';
  }

  get warning() {
    return this.state === 'warn';
  }

  // 작살이 겨눌 수 있는 대왕 참치(맴도는 중일 때만)
  target() {
    return this.state === 'on' ? this.mesh : null;
  }

  need() {
    return (this.game.unlocked.has('harpoon2') ? G.hits2 : G.hits) + (this.tier?.hits || 0);
  }

  dur() {
    return G.dur + (this.tier?.dur || 0);
  }

  baitRefund() {
    return this.state === 'warn' || this.state === 'on' ? this.tier?.bait || 0 : 0;
  }

  dropMesh() {
    if (!this.mesh) return;
    disposeTuna(this.mesh);
    this.mesh = null;
  }

  // 작살 한 방(작살 발판 harpoon.js)
  hit() {
    if (this.state !== 'on' || !this.mesh) return;
    const g = this.game;
    this.hits++;
    this.flinch = 1;
    const m = this.mesh.position;
    g.splash(m.x, m.z, 1.5);
    g.audio.chop(m.x, m.z);
    g.buzz([20, 30, 20]);
    const need = this.need();
    g.ui.floatText(_p.set(m.x, DECK_Y + 2.2, m.z), this.hits < need ? `${this.hits}/${need}` : '잡았어요!', 'money tip big');
    if (this.hits >= need) {
      this.state = 'haul';
      this.k = 0;
      this.from.copy(this.mesh.position);
      g.hitstop = Math.max(g.hitstop || 0, 0.12);
      g.audio.reel(m.x, m.z);
      g.cheer(1, 1.6);
    }
  }

  update(dt, t) {
    const g = this.game;
    this.t -= dt;
    this.flinch = Math.max(0, this.flinch - dt * 2.5);
    switch (this.state) {
      case 'off':
        // 대왕 고래(3단계부터, whale.js)가 와 있는 동안은 기다린다(사건이 겹치지 않게). 1·2단계에는 고래가 없어(g.whale null) 그대로다
        if (this.t <= 0 && this.roastBlocked()) {
          this.t = 0;
          break;
        }
        const royal = g.kingdom?.royal;
        const royalBusy = g.unlocked.has('partygate') && royal && royal.state !== 'off';
        if (this.t <= 0 && this.firstReady() && !royalBusy && !(g.whale && g.whaleCall('busy'))) {
          this.gated = false;
          this.state = 'warn';
          this.t = G.warn;
          this.hits = 0;
          this.dropMesh();
          if (g.bait) {
            const stage = ladderStage(g);
            this.tier = pickTier(ECON.ladder.giant, 'bait', g.bait.n, stage);
            if (this.tier) {
              g.bait.take(this.tier.bait);
              this.bounty = g.rateReward(this.tier.bounty[stage], ECON.whale.rewardRate.giant[this.tier.tier]);
            }
          }
          this.mesh = this.tier ? quiet(() => makeTuna(SCALE * (this.tier.scale || 1), true)) : makeTuna(SCALE, false);
          g.scene.add(this.mesh);
          this.ang = Math.random() * Math.PI * 2;
          this.from.set(this.cx + 9, -0.7, this.cz - 7);
          this.mesh.position.copy(this.from);
          // 큰 사건 배너(줄은 선다: 다른 배너가 떠 있으면 그 뒤에. 다가오기 warn초 + 맴돌기 dur초라 늦게 떠도 할 일은 그대로다).
          // 6단계 통구이 무대가 비어 있으면 잡은 참치가 통구이 코스가 된다고 덧붙인다(통구이 무대는 6단계에만 있다: 2~5단계 배너는 그대로)
          const plates = this.roastForCatch() ? ECON.fest.roast.plates : 0;
          if (this.tier) g.announce(`${this.tier.name}!`, `작살 발판에 서서 ${this.need()}번 맞혀요 · 고래 미끼 ${this.tier.lure}개${plates ? ' · 황금 통구이' : ''}`, 'giant');
          else g.announce('대왕 참치가 나타났어요!', `작살 발판에 서서 ${this.need()}번 맞혀요${plates ? ` · 통구이 ${plates}접시` : ''}`, 'giant');
          g.audio.tide();
          g.buzz([30, 40, 30]);
        }
        break;
      case 'warn': {
        // 먼바다에서 맴돌 자리로 헤엄쳐 온다
        const k = ease.inOutCubic(1 - Math.max(0, this.t) / G.warn);
        const tx = this.cx + Math.cos(this.ang) * G.radius;
        const tz = this.cz + Math.sin(this.ang) * G.radius;
        const m = this.mesh;
        m.position.set(this.from.x + (tx - this.from.x) * k, this.from.y + (SWIM_Y - this.from.y) * k, this.from.z + (tz - this.from.z) * k);
        m.rotation.set(0, -Math.atan2(tz - this.from.z, tx - this.from.x), 0);
        m.userData.tail.rotation.y = Math.sin(t * 8) * 0.5;
        this.ripples(dt, 0.35);
        if (this.t <= 0) {
          this.state = 'on';
          this.t = this.dur();
        }
        break;
      }
      case 'on': {
        // 작살 앞바다를 크게 돈다. 맞으면 잠깐 몸을 비튼다
        this.ang += dt * (G.speed / G.radius);
        const m = this.mesh;
        m.position.set(this.cx + Math.cos(this.ang) * G.radius, SWIM_Y + Math.sin(t * 2.4) * 0.05, this.cz + Math.sin(this.ang) * G.radius);
        m.rotation.set(Math.sin(t * 30) * 0.3 * this.flinch, -(this.ang + Math.PI / 2), Math.sin(t * 1.7) * 0.05);
        m.userData.tail.rotation.y = Math.sin(t * (9 + this.flinch * 20)) * (0.45 + this.flinch * 0.3);
        this.ripples(dt, 0.22);
        // 머리 위 말풍선: 몇 번 맞혔는지와 남은 시간(가까이 있을 때 읽힌다. 멀면 상태 딱지가 같은 말을 한다)
        _p.set(m.position.x, DECK_Y + 2.0, m.position.z);
        const need = this.need();
        g.ui.bubble('giant', _p, `<b>${this.tier?.name || '대왕 참치'}</b>&nbsp;${'●'.repeat(this.hits)}${'○'.repeat(Math.max(0, need - this.hits))}`, 'order now');
        if (this.t <= 0) {
          this.state = 'gone';
          this.t = GONE_T;
          this.from.copy(m.position);
          g.ui.floatText(_p.set(this.cx, DECK_Y + 2.4, this.cz + 2.5), '대왕 참치가 돌아갔어요', 'money');
          g.audio.miss();
        }
        break;
      }
      case 'haul': {
        // 큰 호를 그리며 부두로 끌려 나온다(HAUL_T초)
        this.k += dt;
        const k = Math.min(1, this.k / HAUL_T);
        const e = ease.inOutCubic(k);
        const m = this.mesh;
        m.position.lerpVectors(this.from, this.land, e);
        m.position.y += Math.sin(k * Math.PI) * 3.2;
        m.rotation.set(Math.sin(t * 18) * 0.35 * (1 - k), -Math.atan2(this.land.z - this.from.z, this.land.x - this.from.x), Math.sin(t * 14) * 0.25 * (1 - k));
        m.userData.tail.rotation.y = Math.sin(t * 28) * 0.6;
        if (Math.random() < dt * 18) g.particles.emit(m.position, { count: 3, colors: ['#ffffff', '#cdeffa'], speed: 1.6, up: 2.5, size: 0.08, life: 0.6 });
        if (k >= 1) {
          this.state = 'cut';
          this.cutT = 0;
          this.k = 0;
          g.splash(this.land.x, this.land.z, 1.2);
          g.audio.splash(1.4, this.land.x, this.land.z);
          if (!g.reduceMotion) g.shake = Math.max(g.shake || 0, 0.5);
          g.buzz([40, 30, 60]);
        }
        break;
      }
      case 'cut': {
        // 부두에서 해체: 몇 번 썰고 나서 터지듯 스테이크가 쏟아진다(CUT_T초)
        this.k += dt;
        const m = this.mesh;
        m.rotation.set(0, m.rotation.y, Math.PI / 2 - 0.15);
        m.position.y = this.land.y - 0.15;
        m.userData.tail.rotation.y = Math.sin(t * 20) * 0.2 * Math.max(0, 1 - this.k);
        this.cutT -= dt;
        if (this.cutT <= 0 && this.k < 0.9) {
          this.cutT = 0.22;
          g.audio.chop(this.land.x, this.land.z);
          g.particles.emit(m.position, { count: 6, colors: ['#ef7742', '#ffd0b0', '#ffffff'], speed: 2, up: 3, size: 0.08, life: 0.6 });
        }
        if (this.k >= CUT_T) this.burst();
        break;
      }
      case 'gone': {
        const k = Math.min(1, 1 - this.t / GONE_T);
        const m = this.mesh;
        if (m) {
          m.position.set(this.from.x + k * 7, this.from.y - k * 0.8, this.from.z - k * 8);
          m.rotation.set(0, -Math.atan2(-8, 7), 0);
          m.userData.tail.rotation.y = Math.sin(t * 12) * 0.5;
        }
        if (this.t <= 0) this.rest();
        break;
      }
      default:
        break;
    }
  }

  // 물 위 금빛 물결 대신 흰 물살(등지느러미가 가르는 자국)
  ripples(dt, every) {
    this.rippleT -= dt;
    if (this.rippleT > 0 || !this.mesh) return;
    this.rippleT = every;
    const m = this.mesh.position;
    this.game.ripples.spawn(m.x, m.z, 1.8, 1.1);
  }

  roastForCatch() {
    const roast = this.game.mods?.fest?.roast;
    return roast?.state === 'idle' ? roast : null;
  }

  showForCatch() {
    const g = this.game;
    // 통구이 중인 무대의 일반 참치는 스테이크만 쏟는다.
    return this.tier || (this.onCatch && !g.mods?.fest?.roast) ? g.market?.stage : null;
  }

  burst() {
    const g = this.game;
    const at = this.land.clone();
    this.dropMesh();
    const roast = this.roastForCatch();
    const show = roast ? null : this.showForCatch();
    if (roast) roast.begin(!!this.tier);
    else if (!show) this.spill(at);
    else if (this.tier) show.show(show.top);
    else this.onCatch(at);
    if (this.tier) {
      const stage = g.market?.stage;
      const cash = stage?.cash || g.tables[0].cash;
      quiet(() => cash.addBill(this.bounty, stage?.top || at, 0, false, true));
      g.stats[this.tier.stat]++;
      g.addRevenue(this.bounty);
      g.whale?.addLure(this.tier.lure);
      g.ui.floatText(_p.copy(stage?.top || at).setY(DECK_Y + 3.7), `현상금 +$${this.bounty.toLocaleString('en-US')}`, 'money tip big');
    }
    g.stats.giants++;
    this.rest();
  }

  // 스테이크로 해체해 모자란 더미로 쏟는다(spillPlan: 조각마다 가장 덜 찬 더미, 다 찼으면 파티 문부터 초과분을 판다).
  // 먼 더미일수록 높이, 오래 날아간다. 더미가 둘 이상이면 받은 더미마다 '+n'
  spill(at) {
    const g = this.game;
    const steaks = this.tier?.steaks || G.steaks;
    const plan = spillPlan(heapRows(g), steaks, this.tier?.allGold || G.goldEvery);
    const got = new Map();
    const overflow = new Map();
    const late = g.unlocked.has('partygate');
    let gold = 0;
    plan.forEach(({ i, gold: isGold }, k) => {
      if (isGold) gold++;
      const line = g.lines[i];
      const heap = line.laser.heap;
      if (heap.full && late) {
        overflow.set(i, (overflow.get(i) || 0) + g.steakOverflowValue(isGold));
        return;
      }
      got.set(i, (got.get(i) || 0) + 1);
      if (heap.full) {
        line.backlog.push(isGold ? 1 : 0);
        return;
      }
      const s = g.pools.steak(isGold);
      s.position.copy(at);
      g.scene.add(s);
      const d = Math.hypot(line.heap[0] - at.x, line.heap[1] - at.z);
      heap.add(s, { dur: 0.45 + Math.min(1.1, d * 0.045) + jitter(k) * 0.2, arc: 2.2 + Math.min(4, d * 0.15), delay: k * 0.03 });
    });
    for (const value of overflow.values()) g.mods.party?.sellSteakOverflow(value);
    g.stats.caught++;
    g.stats.gold += gold > 0 ? 1 : 0;
    g.particles.emit(at, { count: 60, colors: ['#ef5a3c', '#f6c344', '#ffffff', '#ffd0b0'], speed: 4.5, up: 6, size: 0.12, life: 1.3, gravity: -9, flat: true, floor: DECK_Y + 0.02 });
    g.ui.floatText(_p.copy(at).setY(DECK_Y + 2.6), `${this.tier?.name || '대왕 참치'}! 스테이크 ${steaks}장`, 'money tip big');
    // 더미가 둘 이상이면 받은 더미 위에 몇 장이 왔는지(조각이 내려앉을 즈음). 먼 더미는 화면 밖이면 뜨지 않는다
    if (g.lines.filter(Boolean).length > 1) {
      for (const [i, n] of got) {
        const [x, z] = g.lines[i].heap;
        g.after(0.9, () => g.ui.floatText(_p.set(x, DECK_Y + 2.3, z), `스테이크 +${n}`, 'money'));
      }
    }
    g.audio.unlock(1);
    g.cheer(1, 2);
    // 'giant'는 알림이 실제로 뜰 때 적는다(다른 알림이 떠 있어 버려지면 다음 해체 때 다시). 더미가 둘 이상이면 모자란 더미로 나뉜다고
    // 알리고 'spill'도 본 것으로 친다. 첫 해체를 본 판('spill'을 기록하지 않은 저장도)은 1번 밖의 더미에 처음 쏟을 때 'spill'을 알린다.
    const many = g.lines.filter(Boolean).length > 1;
    if (!g.firsts.has('giant')) {
      if (g.notifyOnce('giant', '대왕 참치 해체!', many ? SPILL_TEXT : '스테이크가 1번 더미로 쏟아졌어요', 'gold') && many) g.firsts.add('spill');
    } else if (got.size > 1 || !got.has(0)) g.notifyOnce('spill', '대왕 참치 해체!', SPILL_TEXT, 'gold');
  }

  // 저장(game.serialize)할 때 끌어올리거나 해체하던 몫(pending)을 쏟아진 뒤처럼 더미 목록에 접는다: spill과 같은 규칙·같은 황금 셈.
  // heaps[i]: i번 더미에 적을 황금 여부 목록. 지금 목록 길이를 그 더미의 수로,
  // heapNeed의 오는 몫(일판에 잡힌 몫 + 밀린 몫)을 더해 고른다. 접은 몫(pending)을 돌려준다(없으면 null): 통계·해체쇼 접기가 쓴다
  foldPending(heaps) {
    const gp = this.pending();
    if (!gp || gp.roast || !Array.isArray(heaps) || !heaps.length) return gp;
    const rows = heapRows(this.game)
      .filter((r) => Array.isArray(heaps[r.i]))
      .map((r) => ({ ...r, count: heaps[r.i].length }));
    const plan = spillPlan(rows, gp.steaks, gp.goldEvery);
    if (!plan.length) for (let j = 0; j < gp.steaks; j++) heaps[0].push(j % gp.goldEvery === 0 ? 1 : 0);
    const late = this.game.unlocked.has('partygate');
    const overflow = new Map();
    for (const p of plan) {
      if (late && heaps[p.i].length >= this.game.heapCapOf(p.i)) overflow.set(p.i, (overflow.get(p.i) || 0) + this.game.steakOverflowValue(p.gold));
      else heaps[p.i].push(p.gold ? 1 : 0);
    }
    if (overflow.size) gp.overflow = overflow;
    return gp;
  }

  rest() {
    this.dropMesh();
    if (this.tier) this.tier = null;
    this.state = 'off';
    this.hits = 0;
    const ev = this.everyRange();
    this.t = ev[0] + Math.random() * (ev[1] - ev[0]);
  }

  // 다음 출몰까지의 간격 [짧게, 길게]: 해체쇼 무대 뒤 everyStage, 6단계 통구이 무대 뒤 ECON.fest.roast.giantEvery
  everyRange() {
    const g = this.game;
    const H = ECON.fest && ECON.fest.roast && ECON.fest.roast.giantEvery;
    if (H && g.unlocked.has('roaststage')) return H;
    return g.unlocked.has('stage') ? G.everyStage : G.every;
  }

  roastBlocked() {
    const roast = this.game.mods.fest?.roast;
    return !!roast && !roast.hasBatchRoom();
  }

  waitText() {
    return this.state === 'off' && this.t <= 0 && this.roastBlocked() ? '통구이 선반에 자리가 나면 대왕 참치' : null;
  }

  // 상태 칩 문구(null이면 숨김)
  statusText() {
    if (this.state === 'warn') return `${this.tier?.name || '대왕 참치'}가 와요`;
    if (this.state === 'on') return `${this.tier?.name || '대왕 참치'} ${this.hits}/${this.need()} · ${clock(this.t)}`;
    return this.waitText();
  }

  // 저장에는 다음 출몰까지 남은 초를 적는다. 출몰 중에 다시 열어도 그냥 기다린 것보다 일찍 오지 않게 간격의 긴 끝을 쓴다(왕실 행차처럼).
  // 출몰 중이면 이번 출몰이 끝나기까지 남은 시간(다가오기·맴돌기 남은 초 + 돌아가는 GONE_T초, 끌려 나오기·해체 남은 초, 돌아가는 남은 초)에
  // 간격의 긴 끝(every[1], 무대 뒤 everyStage[1], 통구이 무대 뒤 ECON.fest.roast.giantEvery[1])과 RESUME_SAFE초를 더한다.
  // 그냥 기다리면 출몰이 끝난 뒤 rest가 이 범위에서 간격을 굴린다.
  serialize() {
    const ev = this.everyRange()[1] + RESUME_SAFE;
    const t = Math.max(0, this.t);
    switch (this.state) {
      case 'off':
        return t;
      case 'warn':
        return t + this.dur() + GONE_T + ev;
      case 'on':
        return t + GONE_T + ev;
      case 'haul':
        return Math.max(0, HAUL_T - this.k) + CUT_T + ev;
      case 'cut':
        return Math.max(0, CUT_T - this.k) + ev;
      case 'gone':
        return t + ev;
      default:
        return G.resumeIn;
    }
  }

  // 끌어올리거나 해체 중에 저장하면 통구이 작업이나 해체 몫을 미리 적는다.
  pending() {
    if (this.state !== 'haul' && this.state !== 'cut') return null;
    if (this.roastForCatch()) return { roast: true, steaks: 0, show: 0, tier: this.tier, bounty: this.tier ? this.bounty : 0 };
    const show = this.showForCatch()?.tips() ?? 0;
    if (this.tier) return { steaks: this.tier.steaks, goldEvery: this.tier.allGold, show, tier: this.tier, bounty: this.bounty };
    return { steaks: G.steaks, goldEvery: G.goldEvery, show };
  }

  restore(v) {
    const [a, b] = G.resumeClamp;
    const min = this.game.unlocked.has('roaststage') ? 0 : a;
    this.t = typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(min, v)) : G.resumeIn;
  }
}
