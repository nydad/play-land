// 요리 마당: 그릴(스테이크 2장 → 참치 구이), 덮밥 솥(구이 1판을 밥 위에 → 참치 덮밥), 식당 창구(구이 손님과 미식가),
// 요리사, 서빙 일꾼. game.js는 Kitchen 하나만 만들어 돌린다: 짓기·돌리기·말풍선·통계·저장 조각은 전부 여기서 맡는다.
// 재료를 넣는 일(그릴 입구, 솥, 덮밥 나르기)은 1단계 동안 플레이어 손이다: 그래야 손을 놓으면 1분 안에 장사가 멎는다.
// 2단계 '주방 보조'는 그릴 입구를, '덮밥 일꾼'은 구이 → 솥과 덮밥 → 창구를 맡는다(플레이어도 그대로 할 수 있다).
// 덮밥의 내부 종류 이름은 jeon이다(전골의 저장 열쇠·통계 이름을 그대로 쓴다).
// 덮밥 강화: 단계마다 솥이 빨라지고 칸이 넓어지고 보통 손님도 덮밥을 산다. 단계별 값은 donStats 한 곳에서 셈한다
// (Mastery.apply → Kitchen.setDonLevel)
import * as THREE from 'three';
import { DECK_Y, ECON, KITCHEN, ZONES, CAMERA, inZone, zoneCenter } from './config.js';
import { Stack, layouts } from './stack.js';
import { Shop } from './shop.js';
import { Helper, turnKeep } from './helpers.js';
import { STEAK_H } from './art/items.js';
import { DISH_H } from './art/dishes.js';
import { makeGrill, makePot, makeMenuBoard, disposeModel } from './art/kitchen.js';
import { makeBench } from './art/props.js';
import { makeFootButton, pressFootButton } from './art/machines.js';
import { addRoad } from './art/decor.js';
import { gourmetLook } from './art/people.js';
import { Particles, Puffs, turn, quiet } from './fx.js';
import { ICON, workBar } from './ui.js';
import { DECAL } from './textures.js';

const _p = new THREE.Vector3();

// ───────────── 덮밥 강화 단계 ─────────────
// 덮밥 강화 Lv L의 값(순수 함수, ECON.core.don에서만 셈한다. L 0은 config.js의 ECON.pot·counter와 같다).
//   simmer: 한 그릇 짓는 초(simmer × simmerMul^L, simmerMin 아래로는 안 내려간다. 큰 가마솥은 Pot.speed로 또 나눈다)
//   tray: 솥 받침 구이 칸, shelf: 솥 선반 덮밥 칸(big: 4단계 큰 가마솥이면 그 위에 bigpotShelf칸 더), counter: 창구 덮밥 칸
//   diner: 보통 손님이 덮밥 한 그릇을 더 사는 확률(창구에 dinerKeep그릇 넘게 있을 때만), gourmetMax: 줄에 함께 설 수 있는 미식가 수
//   cols: 솥 선반의 사발 탑 줄 수(Lv.2·4에 한 줄씩: art/kitchen.js potShelf)
export function donStats(L, big = false) {
  const D = ECON.core.don;
  const lv = Math.max(0, Math.floor(Number(L)) || 0);
  return {
    lv,
    simmer: Math.max(D.simmerMin, D.simmer * D.simmerMul ** lv),
    tray: Math.min(D.trayMax, D.tray + D.trayPerLv * lv),
    shelf: Math.min(D.shelfMax, D.shelf + D.shelfPerLv * lv) + (big ? D.bigpotShelf : 0),
    counter: Math.min(D.counterMax, D.counter + D.counterPerLv * lv),
    diner: Math.min(D.dinerMax, D.dinerChance + D.dinerPerLv * lv),
    gourmetMax: D.gourmetMaxBase + Math.floor(lv / 2),
    cols: lv >= 4 ? 4 : lv >= 2 ? 3 : 2,
  };
}

// 덮밥 강화 한 단계의 몫을 재는 기록(Mastery.gainPerMin의 '1분 +$N'): 최근 3분을 10초 칸 18개로, 게임 시각으로만 센다.
// made 지은 그릇, block 선반이 꽉 차 쉰 초, backlog 받침에 구이가 밀린 채 짓던 초, reg 덮밥을 볼 수 있던 보통 손님, unmet 솥 선반까지 비어 못 판 덮밥(놓친 미식가 1 · 보통 손님은 그 확률)
const DON_LOG = ['made', 'block', 'backlog', 'reg', 'unmet'];
class DonLog {
  constructor(game) {
    this.game = game;
    this.first = null;
    this.at = new Int32Array(18).fill(-1);
    this.sum = Object.fromEntries(DON_LOG.map((k) => [k, new Float64Array(18)]));
  }

  add(key, v) {
    const t = this.game.stats.time;
    if (this.first === null || t < this.first) this.first = t;
    const b = Math.floor(t / 10);
    const i = b % 18;
    if (this.at[i] !== b) {
      this.at[i] = b;
      for (const k of DON_LOG) this.sum[k][i] = 0;
    }
    this.sum[key][i] += v;
  }

  // 최근 칸들의 합과 그 길이(초). 처음 잰 지 60초가 안 됐으면 null(잴 만큼 모이지 않았다)
  window() {
    const t = this.game.stats.time;
    if (this.first === null || t - this.first < 60) return null;
    const b = Math.floor(t / 10);
    const out = { secs: Math.min(180, t - this.first) };
    for (const k of DON_LOG) {
      let s = 0;
      for (let i = 0; i < 18; i++) if (this.at[i] > b - 18 && this.at[i] <= b) s += this.sum[k][i];
      out[k] = s;
    }
    return out;
  }
}

// 불똥(톤 매핑을 거치지 않는 HDR 색: 후처리 블룸에 걸려 빛나 보인다). 팔레트에 없는 효과 색이라 여기 둔다
const EMBER = new THREE.Color(3, 1.2, 0.3);
// 발판 판정이 반지름 0.5라 버튼도 그만큼으로 줄인다(원래 크기면 그릴 몸통을 덮는다)
const BTN_SCALE = 0.62;
// 모델의 받침 자리(anchor)는 바닥면에 있다. 물건은 가운데가 원점이라 두께 절반만큼 올려 얹는다(판매대 addTable과 같은 약속)
export function seat(anchor) {
  anchor.position.y += DISH_H / 2;
  return anchor;
}

// ───────────── 저장 접기(순수 함수) ─────────────
// 저장 목록마다 상한과 종류(덮밥 강화 Lv.0의 상한. 지금 판의 상한은 Kitchen.saveCaps가 foldKitchen에 넘긴다)
const KITCHEN_SAVE = {
  grillIn: { kind: 'steak', cap: ECON.grill.inCap },
  grillOut: { kind: 'gui', cap: ECON.grill.outCap },
  // 솥은 구이를 받는다(규칙 4 덮밥, 규칙 2 이하 전골도 구이였다). 규칙 3 저장의 솥 입구는 생 스테이크였다: Kitchen.restore가 그릴 입구로 옮긴다
  potIn: { kind: 'gui', cap: ECON.pot.inCap },
  potOut: { kind: 'jeon', cap: ECON.pot.outCap },
  counterGui: { kind: 'gui', cap: ECON.counter.guiCap },
  counterJeon: { kind: 'jeon', cap: ECON.counter.jeonCap },
};

// raw: 목록마다 황금 여부(0/1). 기계 속(석쇠·솥 안)과 일꾼 품·안 낸 손님 바구니는 이미 그 앞 단계 목록에 넣어 온다.
// 상한을 넘는 구이는 그릴 출구 → 창구 → 솥 입구의 빈자리로, 덮밥은 솥 출구 → 창구로 옮기고, 그래도 남으면
// 창구 목록 뒤에 상한을 넘겨 붙인다(버리지 않는다: 칸이 꽉 찬 채 일꾼 품·솥 안의 것이 남는 일이 흔하다). Kitchen.restore가 창구만 KITCHEN_SAVE_OVER만큼 넘겨 받는다.
// 넘친 스테이크는 spill로 돌려준다(2번 더미 몫). 지금 상한보다 많이 든 저장(손댄 저장, 단계가 깎인 저장)도 같은 길로 접는다
const KITCHEN_SAVE_OVER = 24;
// caps: 목록마다 지금 상한 { potIn, potOut, counterJeon, … }(Kitchen.saveCaps). 숫자 하나면 솥 선반 상한. 없는 칸은 KITCHEN_SAVE
function foldKitchen(raw, hasPot = true, caps = null) {
  const kitchen = {};
  const over = { steak: [], gui: [], jeon: [] };
  const c = typeof caps === 'number' ? { potOut: caps } : caps && typeof caps === 'object' ? caps : {};
  const cap = (k) => (!hasPot && (k === 'potIn' || k === 'potOut') ? 0 : c[k] > 0 ? c[k] : KITCHEN_SAVE[k].cap);
  for (const [k, spec] of Object.entries(KITCHEN_SAVE)) {
    const list = Array.isArray(raw[k]) ? raw[k].map((v) => (v ? 1 : 0)) : [];
    kitchen[k] = list.slice(0, cap(k));
    over[spec.kind].push(...list.slice(cap(k)));
  }
  const refill = (list, keys) => {
    for (const k of keys) while (list.length && kitchen[k].length < cap(k)) kitchen[k].push(list.shift());
  };
  refill(over.gui, ['grillOut', 'counterGui', 'potIn']);
  refill(over.jeon, ['potOut', 'counterJeon']);
  refill(over.steak, ['grillIn']);
  const keep = (k, list) => kitchen[k].push(...list.splice(0, KITCHEN_SAVE_OVER));
  keep('counterGui', over.gui);
  keep('counterJeon', over.jeon);
  return { kitchen, spill: over.steak, dropped: over.gui.length + over.jeon.length };
}

// ───────────── 그릴 ─────────────
// idle → (재료 2장, 출구에 자리, 요리사가 섰거나 발판을 밟음) → cook → 다 구우면 구이 한 판 → idle
export class Grill {
  constructor(game, kitchen, animate) {
    const G = KITCHEN.grill;
    this.game = game;
    this.kitchen = kitchen;
    const md = makeGrill();
    this.md = md;
    this.root = md.root;
    const [cx, cz] = zoneCenter(G.body);
    this.root.position.set(cx, DECK_Y, cz);
    game.scene.add(this.root);
    game.obstacles.push({ x0: G.body.x0, x1: G.body.x1, z0: G.body.z0, z1: G.body.z1 });
    // 고기 받는 동쪽 턱(1.0 길이 쟁반에 세 무더기), 석쇠(2장 나란히), 남쪽 구이 판자(두 판이 서로 파고들지 않게 0.9 간격).
    // 칸 간격은 모델의 받침 자리 단위다(좁은 자리는 받침이 줄어 있다). 칸이 물건보다 좁아 겹치니 칸마다 살짝 높인다(윗면 깜빡임 방지)
    this.in = new Stack(game, seat(md.anchors.in), layouts.grid(1, 3, 0, 0.8, STEAK_H, 0.25, 0, 0.012), ECON.grill.inCap);
    this.grate = new Stack(game, seat(md.anchors.grate), layouts.grid(2, 1, 0.9, 0, STEAK_H, 0.15, 0, 0.012), ECON.gui.steaks);
    this.out = new Stack(game, seat(md.anchors.out), layouts.grid(2, 1, 0.9, 0, DISH_H, 0.06, 0, 0.012), ECON.grill.outCap);
    // 바닥 칸: 넣는 곳은 흰 테, 꺼내는 곳은 금빛 테
    this.decals = [game.zoneDecal(G.in, DECAL.in, animate), game.zoneDecal(G.out, DECAL.out, animate)];
    this.sink = {
      kind: 'steak',
      zone: ZONES.grillIn,
      stand: G.inStand,
      // 다른 것을 든 채 이 칸에 서면(game.interact)
      refuse: '그릴에는 스테이크만 넣어요',
      fullText: '그릴이 가득 찼어요',
      accepts: (k) => k === 'steak',
      canAccept: (k) => k === 'steak' && !this.in.full,
      push: (m) => this.in.add(m, { dur: 0.3, arc: 0.8 }),
    };
    // 4단계 문부터 구이 깃발이 선다(game.foodFlags: 구이는 모둠 재료)
    this.source = { kind: 'gui', zone: ZONES.grillOut, stack: this.out, stand: G.outStand, flag: 'gui' };
    game.sinks.push(this.sink);
    game.sources.push(this.source);
    // 요리사를 고용하기 전에는 그릴 뒤 발판을 밟고 있어야 굽는다(그물 윈치와 같은 손맛)
    this.btn = makeFootButton();
    this.btn.scale.setScalar(BTN_SCALE);
    this.btn.position.set(G.spot.x, DECK_Y, G.spot.z);
    game.scene.add(this.btn);
    this.cookHired = false;
    // 4단계 모둠 접시대의 쌍화덕이면 2배 빨리(굽는 시간을 이것으로 나눈다)
    this.speed = 1;
    // 요리사가 제자리에 섰나(걸어 들어오는 동안에는 굽지 않는다)
    this.cookReady = false;
    this.pressed = false;
    this.state = 'idle';
    this.t = 0;
    this.gold = false;
    this.heat = 0.2;
    this.emptyT = 0;
    this.fullT = 0;
    this.smokeT = 0;
    if (animate) {
      game.popIn(this.root);
      game.popIn(this.btn);
    }
  }

  // 4단계 '쌍화덕'(제자리 업그레이드): 같은 자리에 화덕 둘·석쇠 둘·돌 굴뚝 모형으로 갈아 끼우고 mult배 빨리 굽는다.
  // 받침·석쇠·선반에 있던 것은 새 모형의 같은 자리로 옮긴다(불러온 판은 바로)
  setTwin(mult, animate) {
    if (this.twin) return;
    this.twin = true;
    this.speed = mult;
    const g = this.game;
    const old = this.root;
    const md = makeGrill({ twin: true });
    md.root.position.copy(old.position);
    md.root.rotation.copy(old.rotation);
    g.scene.add(md.root);
    old.removeFromParent();
    this.md = md;
    this.root = md.root;
    this.in.reparent(seat(md.anchors.in));
    this.grate.reparent(seat(md.anchors.grate));
    this.out.reparent(seat(md.anchors.out));
    this.md.setHeat(this.heat);
    if (animate) g.popIn(this.root, 0.5);
  }

  // 지금 굽고 있을 수 있나(요리사가 섰거나 플레이어가 발판을 밟았다)
  get running() {
    return (this.cookHired && this.cookReady) || this.pressed;
  }

  // 요리사를 고용하면 발판은 사라진다(밟고 서 있었어도 그냥 없어진다)
  hireCook(animate) {
    this.cookHired = true;
    this.pressed = false;
    const btn = this.btn;
    this.btn = null;
    if (!btn) return;
    if (!animate) {
      btn.removeFromParent();
      return;
    }
    this.game.tweens.animate(0.3, (k) => btn.scale.setScalar(Math.max(0.01, BTN_SCALE * (1 - k))), { onDone: () => btn.removeFromParent() });
  }

  update(dt, t) {
    const g = this.game;
    const p = g.player;
    const E = ECON.grill;
    const K = this.kitchen;
    if (this.btn) {
      this.pressed = inZone(ZONES.cookSpot, p.x, p.z);
      pressFootButton(this.btn, this.pressed, dt, t);
      // 발판에 서 있으면 그릴 쪽을 본다
      if (this.pressed) p.faceTo(this.root.position.x, this.root.position.z);
    }
    const run = this.running;
    const party = g.mods.party;
    const target = party && !party.partyTime?.preparing && !party.partyTime?.live ? ECON.party.stock.grill : this.out.capacity;
    if (this.state === 'idle') {
      if (run && this.in.count >= ECON.gui.steaks && this.out.count < target) {
        this.gold = false;
        for (let i = 0; i < ECON.gui.steaks; i++) {
          const m = this.in.take();
          if (m.userData.gold) this.gold = true;
          this.grate.add(m, { dur: 0.25, arc: 0.5 });
        }
        this.t = 0;
        this.state = 'cook';
      }
    } else if (run) {
      // 발판에서 내려오면 그대로 멈춘다(석쇠 위 고기는 잃지 않는다)
      this.t += dt;
      if (this.t >= (this.cookHired ? E.cookTime : E.selfTime) / this.speed) this.serve();
    }
    const cooking = this.state === 'cook';
    // 불씨: 굽는 동안 활활, 멈추면 사그라든다
    const heat = cooking ? (run ? 1 : 0.35) : 0.2;
    this.heat += (heat - this.heat) * Math.min(1, dt * 4);
    // 시간 값을 넘겨야 불꽃이 일렁인다(안 넘기면 굳은 채 서 있다)
    this.md.setHeat(this.heat, t);
    // 발판을 밟고 굽는 동안에는 한 판이 얼마나 익었는지 보여 준다(서서 기다리는 동안 익는 정도가 보이게)
    if (this.pressed && cooking) {
      _p.copy(this.root.position);
      _p.y += 2.4;
      g.ui.bubble('grill-bar', _p, workBar('gui', (this.t * this.speed) / E.selfTime), 'order work');
    }
    if (cooking && run) {
      this.smokeT -= dt;
      if (this.smokeT <= 0) {
        this.smokeT = 0.45;
        this.md.chimneyTop.getWorldPosition(_p);
        K.puffs.emit(_p, { count: 1, size: 0.14, life: 1.8, up: 1.1, spread: 0.15 });
      }
    }
    // 막힌 곳 말풍선: 요리사가 재료가 없어 서 있다 / 구이가 출구에 꽉 찼다
    const starving = this.cookHired && this.cookReady && !cooking && this.in.count < ECON.gui.steaks;
    this.emptyT = starving ? this.emptyT + dt : 0;
    this.fullT = this.out.full ? this.fullT + dt : 0;
    const text = this.fullT > E.fullWarn ? '구이가 밀렸어요' : this.emptyT > E.emptyWarn ? '재료가 없어요' : null;
    if (text) {
      _p.copy(this.root.position);
      _p.y += 2.4;
      g.ui.bubble('grill', _p, text, 'warn');
    }
  }

  // 석쇠의 두 장이 구이 한 판이 되어 남쪽 판자로 간다. 재료 중 하나라도 황금이면 황금 구이
  serve() {
    const g = this.game;
    const K = this.kitchen;
    this.md.anchors.grate.getWorldPosition(_p);
    this.grate.clear((m) => g.pools.release(m));
    const dish = g.pools.gui(this.gold);
    dish.position.copy(_p);
    g.scene.add(dish);
    this.out.add(dish, { dur: 0.35, arc: 0.7 });
    g.audio.sizzle(_p.x, _p.z);
    K.puffs.emit(_p, { count: 3, size: 0.2, life: 1.2, up: 1.4, spread: 0.35 });
    K.embers.emit(_p, { count: 5, colors: [EMBER], speed: 1.2, up: 2.6, size: 0.05, life: 0.7, gravity: -2, drag: 0.6 });
    if (this.cookHired) {
      if (K.cook) K.cook.play('flip');
    } else g.player.avatar.play('flip');
    g.stats.cooked++;
    this.state = 'idle';
  }
}

// ───────────── 덮밥 솥 ─────────────
// 든 덮밥을 되돌릴 때 꽉 찬 선반 위에 더 얹는 수(저장할 때는 foldKitchen이 창구로 옮긴다)
const POT_BACK_OVER = 6;
// 덮밥 강화로 선반이 넓어졌다는 말풍선('선반 +2 · 솥이 빨라졌어요')이 솥 위에 떠 있는 초
const POT_UP_T = 3.2;
// idle → (구이 gui판, 출구에 자리) → 뚜껑 덮고 simmer초 → 덮밥 한 그릇 → idle. 2단계 덮밥 일꾼 전에는 일꾼이 솥을 건드리지 않는다
// (서빙 일꾼은 그릴 출구에 솥 몫 구이를 남겨 둔다: Kitchen.serverKeep). 짓는 초·받침·선반 칸은 덮밥 강화 단계(kitchen.don)를 따른다
export class Pot {
  constructor(game, kitchen, animate) {
    const P = KITCHEN.pot;
    this.game = game;
    this.kitchen = kitchen;
    const don = kitchen.don;
    // 선반 사발 탑 줄 수(덮밥 강화 Lv.2·4에 늘어 솥 모형을 갈아 끼운다: rebuild). 4단계 큰 가마솥이면 big
    this.cols = don.cols;
    this.big = false;
    const md = makePot({ cols: this.cols });
    this.md = md;
    this.root = md.root;
    this.root.position.set(P.body.x, DECK_Y, P.body.z);
    game.scene.add(this.root);
    game.obstacles.push({ x: P.body.x, z: P.body.z, r: P.body.r });
    // 선반 판마다 막는 칸(덮밥 강화로 넓어지고 4단계 큰 가마솥이 두 줄 선반으로 넓힌다: setShelfObstacles)
    this.shelfObs = [];
    this.setShelfObstacles(md.shelf);
    // 구이 받침: 판 둘을 나란히 세 겹(0.5배 자리라 구이 도마가 받침 판에 들어간다). 덮밥 강화로 칸이 늘면 더 높이 쌓인다
    this.in = new Stack(game, seat(md.anchors.in), layouts.grid(1, 2, 0, 0.66, DISH_H, 0.15, 0, 0.012), don.tray);
    // 솥 안에 들어간 구이는 뚜껑을 닫으면 안 보인다(내려앉은 뒤 숨긴다)
    this.pan = new Stack(game, md.anchors.pan, layouts.tower(DISH_H * 0.3), ECON.jeon.gui);
    // 덮밥 사발(지름 0.74)은 선반 탑마다 고르게 쌓는다(md.shelf.layout: 탑 줄 수는 덮밥 강화 단계)
    this.out = new Stack(game, seat(md.anchors.out), md.shelf.layout, don.shelf);
    this.decals = [game.zoneDecal(P.in, DECAL.in, animate), game.zoneDecal(P.out, DECAL.out, animate)];
    this.sink = {
      kind: 'gui',
      zone: ZONES.potIn,
      stand: P.inStand,
      refuse: '솥에는 구이만 올려요',
      fullText: '솥이 가득 찼어요',
      accepts: (k) => k === 'gui',
      canAccept: (k) => k === 'gui' && !this.in.full,
      push: (m) => this.in.add(m, { dur: 0.3, arc: 0.8 }),
    };
    // 덮밥은 식당 창구와 주문 썰매 말고 받는 곳이 없어, 많이 들면 손님이 사 갈 때까지 남은 덮밥을 들고 다닌다. 그래서 받을 수 있는 만큼만 집고(canTake: Kitchen.jeonWant), 그사이 일꾼이 창구를
    // 채워 그보다 많이 들게 됐으면 선반에 되돌린다(back). 항구 선반의 상자와 같은 규칙이다(두 조건이 겹치지 않아 깜빡이지 않는다).
    // 든 덮밥만 센다(썰매에 여러 종류를 섞어 싣는다)
    const carried = () => game.player.carry.countOf('jeon');
    this.source = {
      kind: 'jeon',
      zone: ZONES.potOut,
      stack: this.out,
      stand: P.outStand,
      canTake: () => carried() < kitchen.jeonWant(),
      // 지금은 못 집는 까닭(game.interact가 선반에 머문 사람에게 말풍선으로)
      hold: () => (carried() > 0 ? '창구에 놓을 만큼 들었어요' : '식당 창구가 꽉 찼어요'),
    };
    this.back = {
      kind: 'jeon',
      zone: ZONES.potOut,
      stand: P.outStand,
      accepts: (k) => k === 'jeon',
      canAccept: (k) => k === 'jeon' && carried() > kitchen.jeonWant() && this.out.count < this.out.capacity + POT_BACK_OVER,
      push: (m) => this.out.add(m, { dur: 0.3, arc: 0.7 }),
    };
    game.sinks.push(this.sink, this.back);
    game.sources.push(this.source);
    // 뚜껑 열림 정도(1 열림, 0 닫힘). 움직임은 모델의 setLid가 맡는다: 삼발이 다리 사이 틈이 좁아 정해 둔 범위 밖으로 돌리면 다리를 뚫는다
    this.open = 1;
    this.state = 'idle';
    this.t = 0;
    this.blubT = 0;
    this.gold = false;
    this.fire = 0.2;
    // 4단계 '큰 가마솥'을 사면 2배 빨리(짓는 시간을 이것으로 나눈다). 김이 오르는 자리 차례(큰 가마솥은 두 곳을 번갈아)
    this.speed = 1;
    this.steamI = 0;
    // 덮밥 강화 말풍선(levelUp: 남은 초와 글), 선반이 넓어질 때 솥이 한 번 튀는 시계
    this.upT = 0;
    this.upText = '';
    if (animate) game.popIn(this.root);
  }

  // 선반 판마다 막는 칸을 맞춘다(판보다 양끝이 0.05 짧다: KITCHEN.pot.plank와 같은 약속). 판이 늘면 막는 칸을 더하고, 줄면 game.obstacles에서 뺀다.
  // 넓어진 판은 서쪽(덮밥 강화 패드 앞)으로만, 디딤판은 선반 칸 앞 남쪽으로 0.5 나온다: 선반 칸(potOut)에 설 자리는 남는다
  setShelfObstacles(shelf) {
    const g = this.game;
    const B = KITCHEN.pot.body;
    const list = this.shelfObs;
    shelf.planks.forEach((pl, i) => {
      let o = list[i];
      if (!o) {
        o = {};
        list.push(o);
        g.obstacles.push(o);
      }
      o.x0 = B.x + pl.x - pl.w / 2 + 0.05;
      o.x1 = B.x + pl.x + pl.w / 2 - 0.05;
      o.z0 = B.z + pl.z - pl.d / 2;
      o.z1 = B.z + pl.z + pl.d / 2;
    });
    while (list.length > shelf.planks.length) {
      const k = g.obstacles.indexOf(list.pop());
      if (k >= 0) g.obstacles.splice(k, 1);
    }
  }

  // 덮밥 강화 단계(Kitchen.setDonLevel): 받침·선반 칸을 바꾸고, 선반 탑 줄이 바뀌면(Lv.2·4) 솥 모형을 새 선반으로 갈아 끼운다
  applyDon(st, animate) {
    this.in.capacity = st.tray;
    this.out.capacity = st.shelf;
    if (st.cols === this.cols) return false;
    this.cols = st.cols;
    this.rebuild();
    if (animate) this.bump();
    return true;
  }

  // 솥 모형을 지금 모양(큰 가마솥 · 선반 탑 줄)으로 새로 짓는다. 받침·솥 안·선반에 있던 것은 새 모형의 같은 자리로 날아가고,
  // 막는 칸도 새 판에 맞춘다. 장식이라 three의 uuid 난수는 quiet 안에서 쓴다(산 때·불러온 판의 게임 난수 차례를 밀지 않게). 떼어 낸 모형은 버린다
  rebuild() {
    const g = this.game;
    const old = this.root;
    const md = quiet(() => makePot({ big: this.big, cols: this.cols }));
    md.root.position.copy(old.position);
    md.root.rotation.copy(old.rotation);
    g.scene.add(md.root);
    this.md = md;
    this.root = md.root;
    this.in.reparent(seat(md.anchors.in));
    this.pan.reparent(md.anchors.pan);
    for (const m of this.pan.items) m.visible = false;
    this.out.layout = md.shelf.layout;
    this.out.reparent(seat(md.anchors.out));
    old.removeFromParent();
    g.tweens.cancel(old);
    disposeModel(old);
    this.md.setLid(this.open);
    this.md.setSimmer(this.fire, 0);
    this.setShelfObstacles(md.shelf);
  }

  // 덮밥 강화로 선반이 넓어졌다: 솥이 한 번 튀고(동작 줄이기면 건너뛴다) 선반에서 김이 오른다(장식 난수는 quiet)
  bump() {
    const g = this.game;
    const root = this.root;
    if (!g.reduceMotion) g.tweens.animate(0.45, (k) => root.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.12));
    const sh = this.md.shelf;
    quiet(() => {
      for (const t of sh.towers) {
        _p.set(root.position.x + t[0], DECK_Y + t[2] + 0.35, root.position.z + t[1]);
        this.kitchen.puffs.emit(_p, { count: 1, size: 0.13, life: 0.9, up: 1.4, spread: 0.2 });
      }
    });
  }

  // 덮밥 강화를 산 순간: 솥 위에 무엇이 좋아졌는지('선반 +2 · 솥이 빨라졌어요') 잠깐 띄운다(짓는 막대 대신)
  levelUp(text) {
    this.upText = text;
    this.upT = POT_UP_T;
  }

  // 지금 한 그릇 짓는 초(덮밥 강화 단계 · 큰 가마솥)
  simmerTime() {
    return this.kitchen.don.simmer / this.speed;
  }

  // 김이 오르는 자리(큰 가마솥은 두 뚜껑을 번갈아)
  steamAt() {
    const T = this.md.steamTops;
    if (!T || T.length < 2) return this.md.steamTop;
    this.steamI = (this.steamI + 1) % T.length;
    return T[this.steamI];
  }

  // 4단계 문(참치 파티): 솥이 쉰다. 뚜껑을 닫고 불을 줄이며, 받는 칸·집는 칸을 걷는다. 남은 구이·덮밥을 돌려준다(부르는 쪽이 옮기거나 판다).
  // 불러온 판은 Kitchen.restore가 칸을 다시 채우므로 다시 불러 그것도 돌려준다
  retire() {
    const g = this.game;
    if (!this.retired) {
      this.retired = true;
      for (const o of [this.sink, this.back]) {
        const i = g.sinks.indexOf(o);
        if (i >= 0) g.sinks.splice(i, 1);
        // 옛 일판을 쥔 일꾼도 더 넣지 못한다(다른 곳으로 돌린다)
        o.canAccept = () => false;
      }
      const j = g.sources.indexOf(this.source);
      if (j >= 0) g.sources.splice(j, 1);
      for (const d of this.decals) d.visible = false;
      this.state = 'idle';
    }
    const out = [];
    for (const st of [this.in, this.pan, this.out]) {
      while (st.count) {
        const m = st.take();
        m.visible = true;
        out.push(m);
      }
    }
    return out;
  }

  update(dt, t) {
    const g = this.game;
    const K = this.kitchen;
    const need = ECON.jeon.gui;
    if (this.retired) {
      this.open += (0 - this.open) * Math.min(1, dt * 8);
      this.md.setLid(this.open, 0);
      this.fire += (0 - this.fire) * Math.min(1, dt * 4);
      this.md.setSimmer(this.fire, t);
      return;
    }
    // 덮밥 강화 한 단계의 몫을 재는 기록: 선반이 꽉 차 쉰 초(구이는 있다), 받침에 다음 그릇 구이가 밀린 채 짓던 초
    if (this.in.count >= need) {
      if (this.state === 'idle' && this.out.full) K.log.add('block', dt);
      else if (this.state === 'simmer') K.log.add('backlog', dt);
    }
    if (this.state === 'idle') {
      if (this.in.count >= ECON.jeon.gui && !this.out.full) {
        this.gold = false;
        for (let i = 0; i < ECON.jeon.gui; i++) {
          const m = this.in.take();
          if (m.userData.gold) this.gold = true;
          this.pan.add(m, { dur: 0.3, arc: 0.6, onDone: (o) => (o.visible = false) });
        }
        this.t = 0;
        this.blubT = 0.3;
        this.state = 'simmer';
      }
    } else {
      this.t += dt;
      this.blubT -= dt;
      if (this.blubT <= 0) {
        this.blubT = ECON.pot.blub;
        g.audio.blub(KITCHEN.pot.body.x, KITCHEN.pot.body.z);
        this.steamAt().getWorldPosition(_p);
        K.puffs.emit(_p, { count: 1, size: 0.16, life: 1.4, up: 1.3, spread: 0.25 });
      }
      if (this.t >= this.simmerTime()) this.serve();
    }
    // 끓는 동안 뚜껑을 덮고 들썩인다
    const simmer = this.state === 'simmer';
    this.open += ((simmer ? 0 : 1) - this.open) * Math.min(1, dt * 8);
    this.md.setLid(this.open, simmer ? Math.sin(t * 13) : 0);
    this.fire += ((simmer ? 1 : 0.2) - this.fire) * Math.min(1, dt * 4);
    this.md.setSimmer(this.fire, t);
    // 솥 위 표시: 덮밥 강화를 막 샀으면 좋아진 것('선반 +2 · 솥이 빨라졌어요'), 짓는 동안은 얼마나 됐는지,
    // 구이를 덜 넣었으면 몇 판 들어갔는지(한 그릇에 여러 판이 들 때)
    let html = null;
    let cls = 'order';
    if (this.upT > 0) {
      this.upT -= dt;
      html = this.upText;
      cls = 'happy';
    } else if (simmer) {
      html = workBar('jeon', this.t / this.simmerTime());
      cls = 'order work';
    } else if (this.in.count > 0 && this.in.count < need) html = `${ICON.gui}<b>${this.in.count}/${need}</b>`;
    if (html) {
      _p.copy(this.root.position);
      _p.y += 2.5;
      g.ui.bubble('pot', _p, html, cls);
    }
  }

  serve() {
    const g = this.game;
    this.md.anchors.pan.getWorldPosition(_p);
    this.pan.clear((m) => g.pools.release(m));
    const dish = g.pools.jeon(this.gold);
    dish.position.copy(_p);
    g.scene.add(dish);
    this.out.add(dish, { dur: 0.45, arc: 0.9 });
    g.audio.bell();
    this.steamAt().getWorldPosition(_p);
    this.kitchen.puffs.emit(_p, { count: 4, size: 0.2, life: 1.5, up: 1.5, spread: 0.4 });
    g.stats.potted++;
    this.kitchen.log.add('made', 1);
    this.state = 'idle';
  }
}

// ───────────── 식당 창구 ─────────────
// 판매대처럼 동쪽 울타리에 걸친 벤치. 북쪽 절반 구이, 남쪽 절반 덮밥. 돈은 2번 판매대의 돈 자리로 간다.
// game.tables에는 넣지 않는다(돈 자리를 두 번 세지 않고, 봇이 스테이크를 여기로 가져오지 않게). game.sinks에만 넣는다.
export class DinerCounter {
  constructor(game, kitchen, animate) {
    const C = KITCHEN.counter;
    this.game = game;
    this.kitchen = kitchen;
    const outer = new THREE.Group();
    const b = makeBench(C.len);
    // 판매대(makeSaleTable)처럼 길이 방향이 z. 벤치 기준 +x가 북쪽이 된다
    b.root.rotation.y = Math.PI / 2;
    outer.add(b.root);
    b.anchor.position.y += STEAK_H / 2;
    outer.position.set(C.pos[0], DECK_Y, C.pos[1]);
    game.scene.add(outer);
    this.root = outer;
    game.obstacles.push({ x0: C.pos[0] - 0.62, x1: C.pos[0] + 0.62, z0: C.pos[1] - C.len / 2 - 0.15, z1: C.pos[1] + C.len / 2 + 0.15 });
    const guiShelf = new THREE.Group();
    guiShelf.position.set(C.len / 4, 0, 0);
    b.anchor.add(guiShelf);
    const jeonShelf = new THREE.Group();
    jeonShelf.position.set(-C.len / 4, 0, 0);
    b.anchor.add(jeonShelf);
    // 판매대 스테이크처럼 카메라 쪽으로 살짝 돌려 놓는다
    const yaw = CAMERA.yaw - Math.PI / 2;
    // 구이 도마(0.84 × 0.58)는 짧은 변을 창구 길이 쪽으로 거의 곧게 둔다: 카메라만큼(20°) 돌리면 두 무더기의 도마가 서로 파고든다
    const guiYaw = -Math.PI / 2 - 0.1;
    // 덮밥 칸은 덮밥 강화 단계만큼 넓다(kitchen.don.counter: Kitchen.setDonLevel이 바꾼다)
    this.stacks = {
      gui: new Stack(game, guiShelf, layouts.grid(2, 1, 0.72, 0, DISH_H, 0.05, guiYaw, 0.012), ECON.counter.guiCap),
      jeon: new Stack(game, jeonShelf, layouts.grid(2, 1, 0.75, 0, DISH_H, 0.12, yaw), kitchen.don.counter),
    };
    const D = ECON.diner;
    const DON = ECON.core.don;
    const st = game.stats;
    // 창구에 요리가 한 번이라도 올라갔나(첫 안내 k3가 끝났나). 통계로 판단해 다시 열어도 같다
    this.stockedOnce = st.dishes > 0 || st.gourmets > 0;
    // 덮밥을 한 번이라도 올렸나(안내 p2가 끝났나)
    this.jeonOnce = st.jeongol > 0 || st.gourmets > 0;
    this.shop = new Shop(game, {
      id: C.id,
      facility: 'diner',
      model: { root: outer, anchor: b.anchor },
      kinds: ['gui', 'jeon'],
      stacks: this.stacks,
      queue: C.queue,
      approachZ: C.approachZ,
      spawn: C.spawn,
      exit: C.exit,
      cash: game.tables[C.cashTable].cash,
      maxQueue: D.maxQueue,
      zone: ZONES.tableD,
      stand: C.stand,
      customer: () => D,
      price: (m) => game.dishPrice(m),
      // 미식가: 덮밥 솥을 산 뒤에만 온다. 줄에 함께 서는 수는 kitchen.don.gourmetMax까지. 떼어 두는 자리(reserve)는 바탕 그대로:
      // 미식가 수만큼 떼어 두면 단계가 오를수록 구이 손님 줄이 줄어 창구 구이 장사가 멎는다. 빈자리가 있으면 미식가가 그만큼 더 선다
      gourmet: {
        kind: 'jeon',
        // 4단계 문부터는 솥이 쉬어 미식가가 오지 않는다
        active: () => game.unlocked.has('pot') && !game.unlocked.has('partygate'),
        chance: () => (game.unlocked.has('festival') ? D.gourmetChanceFest : D.gourmetChance),
        max: () => kitchen.don.gourmetMax,
        reserve: DON.gourmetMaxBase,
        patience: D.patience,
        // 계산할 때마다 지금 팁을 읽는다(강화 패드 '덮밥 강화'가 올린다: game.gourmetTip)
        get tip() {
          return game.gourmetTip();
        },
        onMissed: () => {
          game.stats.gourmetsMissed++;
          kitchen.logUnmet(1);
        },
      },
      // 덮밥 손님: 보통 손님도 구이를 다 집은 뒤 덮밥 한 그릇을 덮밥 강화 단계의 확률(kitchen.don.diner)로 더 산다.
      // 창구에 dinerKeep그릇 넘게 있을 때만(미식가 몫은 늘 남긴다). 값만 내고 팁은 없다(shop.js pay)
      extra: {
        kind: 'jeon',
        chance: () => (game.unlocked.has('pot') && !game.unlocked.has('partygate') ? kitchen.don.diner : 0),
        keep: () => DON.dinerKeep,
        seen: (had, p) => kitchen.logDiner(had, p),
      },
      scan: D.scan,
      emptyText: '요리가 떨어졌어요',
      emptyWarn: ECON.counter.emptyWarn,
      warnReady: () => this.stockedOnce,
      look: (r, gourmet) => (gourmet ? gourmetLook(r) : null),
      onPaid: (c, total) => this.paid(c, total),
      onStock: (item) => {
        this.stockedOnce = true;
        if (item.userData.kind === 'jeon') this.jeonOnce = true;
      },
    });
    // game.interact가 읽는 칸(sink). refuse: 스테이크를 든 채 이 칸에 서면 띄우는 말
    this.kind = 'dish';
    this.zone = ZONES.tableD;
    this.stand = C.stand;
    this.refuse = '여기는 구이·덮밥만 받아요';
    game.sinks.push(this);
    const dz = C.drop;
    this.decal = game.zoneDecal(dz, DECAL.in, animate);
    // 손님이 오가는 눈길(2번 판매대 길과 이어진다)
    const road = addRoad(game.scene, C);
    if (animate) {
      road.material = road.material.clone();
      road.material.opacity = 0;
      game.tweens.animate(0.8, (k) => (road.material.opacity = k));
      game.popIn(outer);
    }
    this.road = road;
  }

  accepts(kind) {
    return this.shop.accepts(kind);
  }

  canAccept(kind) {
    return this.shop.canAccept(kind);
  }

  fullText(kind) {
    return this.shop.fullText(kind);
  }

  push(item) {
    this.shop.push(item);
  }

  guiCount() {
    return this.stacks.gui.count;
  }

  jeonCount() {
    return this.stacks.jeon.count;
  }

  // 자리에 서서 아직 덮밥을 못 받은 미식가 수(상태 칩 '미식가 n명 · 덮밥!'과 봇이 읽는다)
  gourmetsWaiting() {
    let n = 0;
    for (const c of this.shop.queue) if (c.gourmet && c.ready && c.got < c.want) n++;
    return n;
  }

  paid(c, total) {
    const g = this.game;
    const s = g.stats;
    s.dishRevenue += total;
    if (c.gourmet) {
      s.gourmets++;
      s.jeongol += c.basket.count;
      // 축제로 가는 한 걸음이다: 팁 받는 손님과 같은 동전 소리로 지나가지 않게 종과 차임, 인파의 환호를 붙인다
      g.cheer(1, 1.6);
      g.audio.bell();
      g.audio.orderDone(0.15);
      g.buzz([20, 40, 20]);
      // 축제 조건이 남은 동안에는 몇 번째인지 돈 숫자 뒤에 띄운다(조건을 면제받은 저장은 셀 것이 없다: needGoal이 0)
      const need = g.needGoal('gourmets');
      if (need && s.gourmets <= need) {
        const x = c.root.position.x;
        const z = c.root.position.z;
        const n = s.gourmets;
        g.after(0.3, () => g.ui.floatText(_p.set(x, DECK_Y + 3.0, z), `미식가 ${n}/${need}`, 'money tip big'));
      }
      // 첫 미식가: 축제 조건이 남았으면 몇 명 더인지부터(조건은 축제 패드의 needs)
      const left = need - s.gourmets;
      if (s.gourmets === 1) g.ui.toast('미식가 대접!', left > 0 ? `축제까지 미식가 ${left}명 더 · 팁 $${g.gourmetTip()}` : `덮밥 값에 팁 $${g.gourmetTip()}을 더 줘요`);
    } else {
      // 덮밥 손님이 더 산 덮밥은 덮밥으로 센다(완성 카드 '구이 n판 · 덮밥 n그릇')
      const bowls = c.extra || 0;
      s.dishes += c.basket.count - bowls;
      s.jeongol += bowls;
    }
  }

  update(dt, t) {
    this.shop.update(dt, t);
  }
}

// ───────────── 요리 마당 전체 ─────────────
export class Kitchen {
  // 요리 마당을 사는 순간(animate) 또는 불러온 판에서 바로(animate false) 짓는다
  constructor(game, animate = true) {
    const G = KITCHEN.grill;
    const C = KITCHEN.counter;
    this.game = game;
    // 덮밥 강화 단계와 그 값(donStats: 솥·받침·선반·창구·덮밥 손님·미식가 수). 강화 패드가 단계를 올리거나 불러온 판이 단계를
    // 되살리면 Mastery.apply가 setDonLevel을 부른다(불러온 판: mastery.restore 안 → kitchen.restore 전이라 칸이 먼저 넓어진다)
    this.donLv = game.mastery ? game.mastery.levelOf('don') : 0;
    this.don = donStats(this.donLv, false);
    this.log = new DonLog(game);
    // 연기·김(따로 묶음: 축제 꽃가루가 연기를 덮어쓰지 않게)과 불똥
    this.puffs = new Puffs(game.scene, 96);
    this.embers = new Particles(game.scene, { basic: true, cap: 64 });
    this.grill = new Grill(game, this, animate);
    this.counter = new DinerCounter(game, this, animate);
    this.pot = null;
    this.server = null;
    // 2단계 덮밥 일꾼과 그 일 두 가지(addBowl), 지난번에 한 일('gui' | 'jeon': 둘 다 할 수 있으면 번갈아 한다)
    this.bowl = null;
    this.bowlJobs = null;
    this.bowlLast = null;
    this.cook = null;
    this.cookPath = [];
    this.cookBusy = false;
    // 메뉴판: 울타리 기둥에 걸고 카메라를 본다
    const mb = makeMenuBoard();
    this.menu = mb;
    mb.root.position.set(C.menuBoard[0], DECK_Y, C.menuBoard[1]);
    mb.root.rotation.y = CAMERA.yaw;
    game.scene.add(mb.root);
    if (animate) game.popIn(mb.root);
    this.redrawMenu();
    // 봇과 안내 화살표가 서는 자리([x, z]). 아직 없는 설비는 null
    this.stands = {
      grillIn: G.inStand,
      grillOut: G.outStand,
      cookSpot: [G.spot.x, G.spot.z],
      potIn: null,
      potOut: null,
      counterGui: C.guiStand,
      counterJeon: C.jeonStand,
    };
  }

  // 요리사: 패드에서 걸어 들어와 그릴 안쪽에 남쪽을 보고 선다. 불러온 판에서는 바로 그 자리
  addCook(animate = true) {
    const g = this.game;
    const G = KITCHEN.grill;
    this.grill.hireCook(animate);
    this.stands.cookSpot = null;
    const a = g.people.makeCook();
    this.cook = a;
    g.scene.add(a.root);
    if (animate) {
      const [px, pz] = g.padPos('cook');
      a.root.position.set(px, DECK_Y, pz);
      // 마지막 한 걸음은 그릴 몸통 안으로 들어간다(요리사 자리가 거기다). 그때는 아직 솥이 없다
      this.cookPath = [...KITCHEN.cookWalk.map(([x, z]) => [x, z]), [G.cookAt[0], G.cookAt[1]]];
      g.popIn(a.root);
    } else {
      a.root.position.set(G.cookAt[0], DECK_Y, G.cookAt[1]);
      a.root.rotation.y = 0;
      this.cookPath = [];
      this.grill.cookReady = true;
    }
  }

  addPot(animate = true) {
    this.pot = new Pot(this.game, this, animate);
    this.stands.potIn = KITCHEN.pot.inStand;
    this.stands.potOut = KITCHEN.pot.outStand;
  }

  // 4단계 문: 덮밥 솥이 쉰다(Pot.retire). 솥에 남은 구이·덮밥 물건 목록을 돌려준다(없으면 [])
  retirePot() {
    if (!this.pot) return [];
    this.stands.potIn = null;
    this.stands.potOut = null;
    return this.pot.retire();
  }

  // ── 덮밥 강화 ──
  // 단계 lv로 맞춘다(donStats). 선반 탑 줄이 바뀌면(Lv.2·4) 솥 모형을 갈아 끼운다. 단계가 내려가는 일은 없지만(손댄 저장도 mastery.restore가 자른다)
  // 내려가도 칸만 줄고 든 것은 그대로 둔다(꽉 찬 칸은 손님이 사 갈 때까지 더 받지 않는다).
  // animate: 강화 패드를 막 샀다(선반이 넓어지는 연출과 솥 위 말풍선)
  setDonLevel(lv, animate = false) {
    const before = this.don;
    this.donLv = Math.max(0, Math.floor(Number(lv)) || 0);
    const st = this.refreshDon();
    if (this.pot) this.pot.applyDon(st, animate);
    this.counter.stacks.jeon.capacity = st.counter;
    if (animate && this.pot) {
      const text = Kitchen.donUpText(before, st);
      if (text) this.pot.levelUp(text);
    }
    return st;
  }

  // 지금 단계·큰 가마솥으로 값을 다시 셈한다(this.don)
  refreshDon() {
    this.don = donStats(this.donLv, !!(this.pot && this.pot.big));
    return this.don;
  }

  // 한 단계 오를 때 솥 위에 띄울 말: 선반이 넓어진 칸 수와 솥이 빨라졌는지('선반 +2 · 솥이 빨라졌어요'). 둘 다 끝까지 올라 바뀐 게 없으면 ''
  static donUpText(a, b) {
    const parts = [];
    if (b.shelf > a.shelf) parts.push(`선반 +${b.shelf - a.shelf}`);
    if (b.simmer < a.simmer - 1e-9) parts.push('솥이 빨라졌어요');
    return parts.join(' · ');
  }

  // 저장 접기 상한(지금 판의 칸: 덮밥 강화 단계·큰 가마솥 선반). foldKitchen에 넘긴다
  saveCaps() {
    const P = this.pot;
    const grillOut = this.grill.out;
    // 예전 구이 레인 위에 있던 접시도 그릴에서 다시 집는다.
    const laneReturn = this.game.unlocked.has('partygate') ? 12 : 0;
    return { potIn: P ? P.in.capacity : 0, potOut: P ? P.out.capacity : 0, counterJeon: this.don.counter, grillOut: grillOut.capacity + laneReturn };
  }

  // 덮밥 손님 기록(DinerCounter extra.seen): 계산하던 보통 손님이 창구에 미식가 몫보다 많은 덮밥을 봤나(had), 그 손님의 확률 p.
  // 못 봤는데 솥 선반까지 비어 있었으면 덮밥이 모자라 못 판 몫(기대값 p)으로 센다
  logDiner(had, p) {
    // 확률이 0인 동안은 덮밥 손님 몫으로 세지 않는다
    if (!(p > 0)) return;
    if (had) this.log.add('reg', 1);
    else this.logUnmet(p);
  }

  // 덮밥이 모자라 못 판 몫(놓친 미식가 1): 솥 선반까지 비어 있을 때만(선반에 있는데 못 판 것은 나르는 손 몫이라 강화로 늘지 않는다)
  logUnmet(n) {
    if (n > 0 && this.pot && this.pot.out.count === 0) this.log.add('unmet', n);
  }

  // 덮밥 강화를 한 단계 더 올리면 1분에 더 팔 덮밥(Mastery.gainPerMin이 값 오름 몫에 더한다). 최근 3분 기록으로 적게 잡아 잰다:
  //   더 지을 수 있는 수 = 선반이 꽉 차 솥이 쉰 몫 × 지금 빠르기 + 받침에 구이가 밀린 채 짓던 몫 × 빨라지는 만큼
  //   더 살 사람 = 덮밥을 볼 수 있던 보통 손님 × 늘어나는 덮밥 손님 확률 + 솥 선반까지 비어 못 판 덮밥
  //   더 팔 덮밥 = 둘 가운데 작은 것. 미식가 자리가 느는 몫과 선반·창구가 넓어지는 몫은 세지 않는다(재기 어렵다: 부풀리지 않는다).
  // 돌려주는 것: { bowls: 1분에 더 팔 그릇 } 또는 null(솥이 없거나 아직 3분 기록이 60초 안 됐다)
  donExtra() {
    const P = this.pot;
    const w = this.log.window();
    if (!P || !w || !(w.secs > 0)) return null;
    const a = this.don;
    const b = donStats(this.donLv + 1, P.big);
    const perMin = (v) => (v / w.secs) * 60;
    const rateA = (60 * P.speed) / a.simmer;
    const rateB = (60 * P.speed) / b.simmer;
    const supply = (w.block / w.secs) * rateA + (w.backlog / w.secs) * Math.max(0, rateB - rateA);
    const demand = perMin(w.reg) * Math.max(0, b.diner - a.diner) + perMin(w.unmet);
    return { bowls: Math.max(0, Math.min(supply, demand)) };
  }

  // 서빙 일꾼: 그릴 출구의 구이만 창구로 나른다(덮밥·솥은 안 건드린다). game.helpers에는 넣지 않는다
  // (game.serialize가 일꾼 품을 스테이크로 판매대에 접어 넣기 때문: 이 일꾼 품은 여기서 접는다).
  // 덮밥 솥이 있으면 출구에 솥 몫 구이를 남겨 둔다(serverKeep): 나오는 대로 다 가져가면 솥이 영영 굶는다
  addServer(animate = true) {
    const g = this.game;
    const out = this.grill.source;
    this.server = new Helper(g, {
      start: animate ? g.padPos('server') : KITCHEN.grill.outStand,
      via: animate ? KITCHEN.serverVia : null,
      source: { ...out, keep: () => this.serverKeep(this.server) },
      sink: this.counterGuiSink(),
      label: 'server',
      carry: ECON.server.carry,
      speed: ECON.server.speed,
      avatar: g.people.makeServer(),
    });
  }

  // 주방 보조(2단계 제자리 업그레이드): 2번 더미(없으면 1번)의 스테이크를 그릴 입구로 나른다. 1단계 동안 플레이어 손이던
  // 그릴 입구를 맡는다(덮밥 솥에 구이 올리기·덮밥 나르기는 여전히 플레이어 몫). game.helpers에는 넣지 않는다(품은 여기서 접는다)
  addPrep(animate = true) {
    const g = this.game;
    if (this.prep) return;
    const line = g.lines[1] || g.lines[0];
    const G = KITCHEN.grill;
    this.prepSrc = line.source;
    // 일꾼 2호와 한 더미를 나눠 쓴다: 설 자리를 더미 동쪽 가장자리를 따라 0.75 남쪽으로 비켜서 둘이 겹쳐 서지 않게 한다.
    // 패드에서 처음 걸어 나올 때는 2번 더미 탑과 솥을 가로지르지 않게 마당 북쪽 길(z 9.3~9.4)로 돈다(2번 더미 몫일 때만)
    const stand = [line.source.stand[0] + 0.1, line.source.stand[1] + 0.75];
    const viaB = animate && line === g.lines[1] ? [[-7.6, 9.4], [stand[0], 9.3]] : null;
    this.prep = new Helper(g, {
      start: animate ? g.padPos('prep') : stand,
      via: viaB,
      source: { ...line.source, stand },
      sink: {
        kind: 'steak',
        zone: ZONES.grillIn,
        stand: G.inStand,
        canAccept: () => !this.grill.in.full,
        push: (m) => this.grill.in.add(m, { dur: 0.3, arc: 0.8 }),
      },
      label: 'prep',
      scarf: '#c0392b',
    });
    this.shareWithPrep();
  }

  // 같은 더미를 쓰는 일꾼(2번 더미면 일꾼 2호)은 이 주방보다 먼저 움직여 놓이는 족족 집어 가므로, 둘 다 더미 앞에서 받는 동안은
  // 덜 든 쪽이 다음 장을 받는다(turnKeep: 보조에게 늘 먼저 주면 일꾼이 빈손으로 서고 2번 판매대가 빈다). 한쪽만 더미 앞에 있으면
  // 그쪽이 다 받는다. 일꾼을 보조보다 나중에 고용해도 game.helperFor가 다시 부른다
  shareWithPrep() {
    const src = this.prepSrc;
    if (!src) return;
    for (const h of this.game.helpers) {
      if (h.source !== src) continue;
      h.source = { ...src, keep: () => this.prepKeep(h) };
    }
  }

  // 일꾼 h가 남겨 둘 장수: 보조가 더미 앞에서 받는 중이고(그릴 입구에 자리가 있고) 일꾼보다 덜 들었으면(같으면 보조 차례) 1, 아니면 0
  prepKeep(h) {
    return turnKeep(this.prep, h, this.grill.in.full);
  }

  // 창구 구이 칸(서빙 일꾼이 내려놓는 곳, 덮밥 일꾼이 솥이 막혔을 때 구이를 돌리는 곳)
  counterGuiSink() {
    const counter = this.counter;
    return {
      kind: 'gui',
      zone: ZONES.tableD,
      stand: KITCHEN.counter.guiStand,
      canAccept: () => counter.stacks.gui.count < ECON.counter.guiCap,
      push: (m) => counter.push(m),
    };
  }

  // ── 덮밥 일꾼(2단계 제자리 업그레이드) ──
  // 그릴 출구의 구이를 솥 받침에 올리고(솥에 자리가 있을 때, 빈자리만큼), 솥 출구의 덮밥을 창구로 나른다. 1단계 동안 플레이어 손이던
  // 마당 손일을 맡는다(플레이어도 그대로 할 수 있다). game.helpers에는 넣지 않는다(품은 serialize가 여기서 접는다).
  // 고르는 법(bowlPlan): 둘 다 할 수 있으면 지난번과 다른 일(번갈아). 다만 미식가가 기다리는데 창구에 덮밥이 없으면 덮밥부터.
  // 할 일이 없으면 그릴 출구와 솥 사이(bowlRest)에서 기다린다
  addBowl(animate = true) {
    const g = this.game;
    if (this.bowl || !this.pot) return;
    const pot = this.pot;
    const counter = this.counter;
    const B = ECON.bowl;
    const toCounter = this.counterGuiSink();
    this.bowlJobs = {
      gui: {
        // 솥 받침의 빈자리만큼만 집는다
        source: { ...this.grill.source, max: () => pot.in.space() },
        sink: {
          kind: 'gui',
          zone: ZONES.potIn,
          stand: KITCHEN.pot.inStand,
          canAccept: () => !pot.retired && !pot.in.full,
          push: (m) => pot.sink.push(m),
          // 솥 출구가 꽉 차 솥이 멈췄으면(덮밥을 비울 일손이 바로 이 일꾼이다) 든 구이는 창구로 돌린다: 서로 기다리다 멎지 않게
          divert: () => (pot.out.full && pot.state === 'idle' && toCounter.canAccept() ? toCounter : null),
        },
      },
      jeon: {
        source: { ...pot.source, max: () => counter.stacks.jeon.space() },
        sink: {
          kind: 'jeon',
          zone: ZONES.tableD,
          stand: KITCHEN.counter.jeonStand,
          canAccept: () => counter.canAccept('jeon'),
          push: (m) => counter.push(m),
        },
      },
    };
    const rest = KITCHEN.bowlRest;
    this.bowl = new Helper(g, {
      start: animate ? g.padPos('bowl') : rest,
      // 패드(마당 어귀)에서 곧장 가면 솥을 가로지른다: 쉬는 자리를 거쳐 들어온다
      via: animate ? [rest] : null,
      source: this.bowlJobs.gui.source,
      sink: this.bowlJobs.gui.sink,
      plan: () => this.bowlPlan(),
      rest,
      label: 'bowl',
      carry: B.carry,
      speed: B.speed,
      avatar: g.people.makeBowl(),
    });
  }

  // 덮밥 일꾼이 이번에 할 일. 덮밥: 솥 출구에 있고 창구에 자리가 있을 때. 구이: 솥 받침에 자리가 있고 그릴 출구에 구이가 있을 때
  bowlPlan() {
    const P = this.pot;
    const C = this.counter;
    const J = this.bowlJobs;
    if (!P || !J) return null;
    const jeonOk = P.out.count > 0 && C.canAccept('jeon');
    const gui = !P.in.full && this.grill.out.count > 0;
    const urgent = jeonOk && C.jeonCount() === 0 && C.gourmetsWaiting() > 0;
    const jeon = jeonOk;
    let pick = null;
    if (jeon && (urgent || !gui || this.bowlLast !== 'jeon')) pick = 'jeon';
    else if (gui) pick = 'gui';
    if (!pick) return null;
    this.bowlLast = pick;
    return J[pick];
  }

  // 덮밥 일꾼이 구이를 받는 중인가(그릴 출구 앞에서, 아직 더 집을 수 있다)
  bowlLoadingGui() {
    const B = this.bowl;
    if (!B || B.state !== 'load' || B.source !== this.bowlJobs.gui.source || B.carry.full) return false;
    return B.carry.count < this.pot.in.space();
  }

  // 서빙 일꾼 h가 그릴 출구에 남겨 둘 구이 수. 덮밥 일꾼이 그릴 출구 앞에서 받는 동안은 번갈아 받고(같으면 덮밥 일꾼 차례),
  // 아니면 솥 몫(potShare)을 남긴다. 덮밥 일꾼은 솥 받침 빈자리만큼만 집으니 남기지 않는다.
  // 서로 기다리지 않는다: 서빙 일꾼은 그릴과 창구 손님만, 덮밥 일꾼은 그릴·솥·미식가만 기다린다(솥이 멈추면 구이를 창구로 돌린다)
  serverKeep(h) {
    if (this.bowlLoadingGui()) return this.bowl.carry.count <= (h ? h.carry.count : 0) ? 1 : 0;
    return this.potShare();
  }

  // 사람이 덮밥을 들 수 있는 수: 식당 창구의 빈자리 + 서서 기다리는 주문 썰매에 아직 모자란 덮밥(솥 선반에서 이만큼만 집힌다)
  jeonWant() {
    const O = this.game.orders;
    return this.counter.stacks.jeon.space() + (O ? O.left('jeon') : 0);
  }

  // 솥 몫: 솥 받침의 빈자리만큼, share판까지(솥이 없으면 0). 덮밥 일꾼이 솥으로 들고 가는 구이는 이미 솥 몫이다
  potShare() {
    const P = this.pot;
    if (!P) return 0;
    const B = this.bowl;
    const going = B && B.sink === this.bowlJobs.gui.sink ? B.carry.count : 0;
    return Math.max(0, Math.min(ECON.pot.share, P.in.capacity - P.in.count - going));
  }

  update(dt, t) {
    const g = this.game;
    this.grill.update(dt, t);
    if (this.pot) this.pot.update(dt, t);
    this.counter.update(dt, t);
    if (this.server) this.server.update(dt, t);
    if (this.prep) this.prep.update(dt, t);
    if (this.bowl) this.bowl.update(dt, t);
    this.updateCook(dt);
    this.puffs.update(dt);
    this.embers.update(dt);
    // 지글지글: 그릴이 굽는 동안만, 플레이어가 4m 안이면 크게, 12m 밖이면 안 들린다
    const gp = this.grill.root.position;
    const d = Math.hypot(g.player.x - gp.x, g.player.z - gp.z);
    const near = Math.min(1, Math.max(0, (12 - d) / 8));
    g.audio.setSizzle(this.grill.state === 'cook' && this.grill.running ? near : 0);
  }

  // 게임이 멈춘 동안(메뉴·완성 카드) 부른다: 고리 소리만 끄면 된다
  quiet() {
    this.game.audio.setSizzle(0);
  }

  updateCook(dt) {
    const c = this.cook;
    if (!c) return;
    let speed = 0;
    if (this.cookPath.length) {
      const [x, z] = this.cookPath[0];
      const p = c.root.position;
      const dx = x - p.x;
      const dz = z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.05) {
        this.cookPath.shift();
        if (!this.cookPath.length) this.grill.cookReady = true;
      } else {
        const step = Math.min(d, KITCHEN.cookSpeed * dt);
        p.x += (dx / d) * step;
        p.z += (dz / d) * step;
        c.root.rotation.y = turn(c.root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 12));
        speed = KITCHEN.cookSpeed;
      }
    } else c.root.rotation.y = turn(c.root.rotation.y, 0, Math.min(1, dt * 8));
    c.update(dt, speed, false);
    const busy = this.grill.state === 'cook' && this.grill.running;
    if (busy !== this.cookBusy) {
      this.cookBusy = busy;
      c.setActivity(busy ? 'chop' : null);
    }
  }

  // 메뉴판 값(황금이 아닌 구이·덮밥 한 개 값). 양념 비법·황금 레이저를 사면, 글꼴이 늦게 오면 다시 그린다
  redrawMenu() {
    const g = this.game;
    const price = (kind) => g.dishPrice({ userData: { kind, gold: false } });
    this.menu.redraw(price('gui'), price('jeon'));
  }

  // 상태 칩 문구(null이면 숨김)
  gourmetText() {
    const n = this.counter.gourmetsWaiting();
    return n > 0 ? `미식가 ${n}명 · 덮밥!` : null;
  }

  // 저장 조각. 읽기만 한다. 기계 속은 그 앞 단계로(석쇠 → 그릴 입구, 솥 안 → 솥 입구),
  // 서빙 품과 아직 안 낸 손님 바구니는 창구로 접는다. steakSpill(배열)을 주면 그릴 입구에 다 못 들어가는 스테이크를 거기 붙인다
  serialize(steakSpill = null) {
    const raw = {
      grillIn: [...this.grill.in.goldFlags(), ...this.grill.grate.goldFlags()],
      grillOut: this.grill.out.goldFlags(),
      potIn: this.pot ? [...this.pot.in.goldFlags(), ...this.pot.pan.goldFlags()] : [],
      potOut: this.pot ? this.pot.out.goldFlags() : [],
      counterGui: this.counter.stacks.gui.goldFlags(),
      counterJeon: this.counter.stacks.jeon.goldFlags(),
    };
    const toCounter = (m) => {
      const k = m.userData.kind;
      if (k === 'gui') raw.counterGui.push(m.userData.gold ? 1 : 0);
      else if (k === 'jeon') raw.counterJeon.push(m.userData.gold ? 1 : 0);
    };
    if (this.server) for (const m of this.server.carry.items) toCounter(m);
    // 주방 보조 품의 스테이크는 그릴 입구로(넘치면 foldKitchen이 spill로 돌려준다)
    if (this.prep) raw.grillIn.push(...this.prep.carry.goldFlags());
    // 덮밥 일꾼 품: 구이는 솥 입구로, 덮밥은 창구로(넘치는 구이는 foldKitchen이 그릴 출구·창구로 옮긴다)
    if (this.bowl) {
      for (const m of this.bowl.carry.items) {
        if (m.userData.kind === 'gui') raw.potIn.push(m.userData.gold ? 1 : 0);
        else if (m.userData.kind === 'steak') steakSpill?.push(m.userData.gold ? 1 : 0);
        else toCounter(m);
      }
    }
    for (const c of this.counter.shop.queue) for (const m of c.basket.items) toCounter(m);
    const { kitchen, spill } = foldKitchen(raw, !!this.pot, this.saveCaps());
    if (steakSpill) steakSpill.push(...spill);
    return kitchen;
  }

  // 불러온 판: 요리사·솥·서빙 일꾼은 applyUnlock이 먼저 세운 뒤에 부른다. 저장의 요리 마당 목록을 지금 상한으로 다시 접어 채우고
  // 넘친 스테이크 목록(황금 여부)을 돌려준다(game.restore가 더미 몫으로 넣는다). 지금 상한은 덮밥 강화 단계를 따른다:
  // game.restore가 mastery.restore(→ setDonLevel)를 이보다 먼저 부른다.
  // potKind: 저장된 솥 입구 목록의 종류. 'steak'면 규칙 3 저장(전골을 생 스테이크로 끓이던 판): 솥은 구이만 받으니
  // 그 스테이크는 그릴 입구로 옮긴다. 규칙 2 이하는 구이라 그대로 솥에 든다
  restore(d, potKind = 'gui') {
    if (!d || typeof d !== 'object') return [];
    // 규칙 3 저장의 솥 입구는 생 스테이크였다: 그릴 입구 뒤에 붙인다
    if (potKind === 'steak' && Array.isArray(d.potIn)) d = { ...d, grillIn: [...(Array.isArray(d.grillIn) ? d.grillIn : []), ...d.potIn], potIn: [] };
    // 옛 규칙 저장은 상한이 달랐다(규칙 2 이하 솥 입구 9, 규칙 3 그릴 입구 24 + 솥 입구 스테이크 9): 지금 상한으로 다시 접는다(지금 규칙의 저장은 이미 접혀 있어 그대로다)
    const folded = foldKitchen(d, !!this.pot, this.saveCaps());
    d = folded.kitchen;
    this.grill.in.refill(d.grillIn, 'steak');
    this.grill.out.refill(d.grillOut, 'gui', this.saveCaps().grillOut - this.grill.out.capacity);
    if (this.pot) {
      this.pot.in.refill(d.potIn, 'gui');
      this.pot.out.refill(d.potOut, 'jeon');
    }
    // 창구는 저장 접기가 상한 위에 붙인 몫까지 받는다(손님이 사 가면 줄어든다. 그동안 더 올리지는 못한다).
    // 덮밥 칸은 덮밥 강화 단계의 칸 수로 맞춘 뒤 저장된 덮밥을 올린다
    this.counter.stacks.jeon.capacity = this.don.counter;
    this.counter.stacks.gui.refill(d.counterGui, 'gui', KITCHEN_SAVE_OVER);
    this.counter.stacks.jeon.refill(d.counterJeon, 'jeon', KITCHEN_SAVE_OVER);
    if (this.counter.stacks.gui.count || this.counter.stacks.jeon.count) this.counter.stockedOnce = true;
    if (this.counter.stacks.jeon.count) this.counter.jeonOnce = true;
    return folded.spill;
  }
}
