// 3단계 참치 왕국(서쪽 섬, game.kingdom, config KINGDOM). 박람회 뒤 21차례의 보통 패드 '참치 왕국'(시장 동쪽 끝)이 문이다.
//   kingdom  왕국: 캠프 서쪽 울타리 토막을 열고 다리를 놓는다. 섬 마루·울타리·성문(궁전 터 앞). 화면 서쪽 끝이 섬까지 간다
//   sardine  정어리 그물: 1단계 그물 윈치(net.js)를 물려받은 기계. 발판을 밟으면 테가 북쪽 바다로 날아가 정어리를 퍼 와 상자에 쏟는다
//   pen/pen2 가두리: 먹이 칸에 정어리를 놓으면 먹고 자라 참다랑어가 된다. 다 자란 것은 레일 갈고리가 해체대 받침으로 나른다
//   omakase  대뱃살 바: 해체대(발판에 서 있으면 참다랑어 한 마리 → 대뱃살 10접시) + 카운터 + 귀족 손님(궁전에서 온다)
//   cutter   해체 장인: 발판 대신 장인이 썬다(더 빨리)
//   feeder   먹이 일꾼: 정어리 상자 → 먹이 칸이 더 빈 가두리
//   palace   얼음 궁전: 성문 자리에 큰 궁전이 선다. 귀족 손님이 더 자주 온다
//   royal    왕실 행차: 몇 분마다 왕의 썰매가 궁전에서 나와 대뱃살을 잔뜩 기다린다(다 받으면 '왕실 만족' · 대관식 조건)
//   boat     정어리 배: 그물이 발판 없이 돈다
//   goldpen  황금 가두리: 빨리 자라고 가끔 황금 참다랑어(황금 대뱃살)
//   (황금 그물·플라즈마 레이저·왕실 썰매는 1단계 설비를 제자리에서 올린다: net.js·laser.js·player 품. 대관식은 game.js가 끝을 맡는다)
// 저장(serialize/restore): 일꾼 품·기계 속은 그 앞 단계로 접는다(요리 마당·항구와 같은 약속). 먹이 일꾼 품·그물 속 정어리 → 정어리 상자
// (상자 상한 위로도 받는다: 나르던 정어리를 잃지 않게), 레일에 매단 참다랑어 → 그 가두리의 다 자란 몫, 해체대 위 참다랑어는 남은 접시째로,
// 왕실 썰매에 실은 접시 → 카운터. 상한을 넘는 것은 자른다
import * as THREE from 'three';
import { DECK_Y, ECON, KINGDOM, CAMERA, STAGES, NATION, inZone, finiteNum, asList } from './config.js';
import { Stack, layouts } from './stack.js';
import { Shop } from './shop.js';
import { Helper } from './helpers.js';
import { CashPile } from './cash.js';
import { NetWinch } from './net.js';
import { makeTuna, disposeTuna, TUNA_HANG } from './art/tunaProxy.js';
import { DISH_H } from './art/dishes.js';
import { makeFootButton, pressFootButton, makeRailPost, makeRailBeam, makeHook } from './art/machines.js';
import { makeSushiCounter, makeShopBanner } from './art/market.js';
import { makeDeck, makeIceLane, makeIceGate, makeIcePalace, makePen, makeSardineBox, makeCuttingBlock, makeRoyalSled, makeSardineBoat, crownMesh, setPenGold, SARDINE_BOX } from './art/kingdom.js';
import { iceBlock } from './art/decor.js';
import { makeFlagLine } from './art/festival.js';
import { makeCrownFlags, makeLanternRuns } from './art/party.js';
import { nobleLook, kingLook } from './art/people.js';
import { HEAD_TOP, HIP_Y, NECK_Y } from './art/survivor.js';
import { Puffs, ease, quiet, aside } from './fx.js';
import { mergeStatic } from './art/merge.js';
import { workBar, ICON } from './ui.js';
import { DECAL } from './textures.js';
import { clock } from './tide.js';
import { ladderStage } from './bait.js';

const ROYAL_DISH = { otoro: '대뱃살', moduum: '모둠', kimbap: '김밥', whalesteak: '고래 스테이크', canbox: '참치캔' };

const K = KINGDOM;
const FAVOR = ECON.kingdom.royalFavor;
const FAVOR_CAP = Math.min(FAVOR.cap, K.favorDecor.length);
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const rect = (r) => [r.x0, r.x1, r.z0, r.z1];
// 참다랑어 크기(1단계 참치 1.0의 0.7배쯤: 길이 약 2.4). 어린 것은 작게
const BLUEFIN = 0.7;
const YOUNG = 0.38;
// 가두리 레일 높이(월드 y)와 매달린 참다랑어가 꼬리에서 몸까지 내려오는 길이
const RAIL_Y = DECK_Y + 3.1;
const hangLen = (s) => 0.5 + TUNA_HANG * s;
// 매달린 자세(머리가 아래, 화면 쪽을 본다): 1단계 레일과 같다
const HANG_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, CAMERA.yaw, -Math.PI / 2, 'YXZ'));
// 해체대 위에 누운 자세(머리가 북쪽)
const LIE_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0, 'YXZ'));
const BTN_SCALE = 0.86;
// 정어리 상자는 상한(boxCap) 위로 이만큼까지 받는다: 먹이 칸이 그새 차서 남게 된 정어리를 꽉 찬 상자에 되돌릴 때(먹이 칸 둘 몫)
const BOX_BACK = 2 * ECON.kingdom.feedCap;
// 왕실 행차 동안 설 곳: 임금님 발판, 장인 전에 해체대에 참다랑어가 있으면 해체 발판(Kingdom.serveSpot)
const SERVE_AT = [K.royalServe.x, K.royalServe.z];
const CUT_AT = [K.spot.x, K.spot.z];
// 임금님 발판에 서 있으면 카운터의 대뱃살이 이 간격(초)으로 하나씩 썰매로 간다
const PULL = 0.25;
// 이 번째 행차부터는 시작 배너가 짧다(제목만: 늦은 단계의 알림 솎기)
const COMPACT_FROM = 4;
// 대관식 왕관이 앉는 높이(아바타 모델 높이: 비니 접은 밴드 바로 위). 테 앞쪽 아래 끝이 밴드 윗선에 온다: 더 내리면 왕관이 눈을 가린다
const CROWN_Y = HEAD_TOP - 0.1;
// 플레이어 왕관 크기(월드 단위, 테 반지름과 높이). 폰에서도 머리 위 작은 점으로 묻히지 않고 왕관으로 보이는 크기다.
const CROWN_R = 0.23;
const CROWN_H = 0.165;
// 왕관을 머리 자세에 붙일 때 쓰는 것(Kingdom.followCrown). 'XZY': 셰이더의 rX · rZ · rY 차례와 같다(three는 X·Z·Y 차례로 곱한다)
const _crE = new THREE.Euler(0, 0, 0, 'XZY');
const _crHead = new THREE.Quaternion();
const _crBody = new THREE.Quaternion();
const _crV = new THREE.Vector3();

// ───────────── 정어리(그물 속 작은 물고기) ─────────────
// 그물 테에 담기는 은빛 물고기. 쏟을 때 정어리 상자 아이템으로 바뀐다. 모양과 재질은 하나를 같이 쓴다
let FISH_GEO = null;
let FISH_MAT = null;
function sardineFish() {
  if (!FISH_GEO) {
    FISH_GEO = new THREE.SphereGeometry(0.1, 8, 6);
    FISH_GEO.scale(2.2, 0.55, 0.7);
    FISH_MAT = new THREE.MeshStandardMaterial({ color: '#9fc4d8', roughness: 0.25, metalness: 0.6 });
  }
  const f = new THREE.Mesh(FISH_GEO, FISH_MAT);
  const tail = new THREE.Object3D();
  f.add(tail);
  f.scale.setScalar(1.4);
  f.userData.tail = tail;
  return f;
}

// ───────────── 정어리 상자 ─────────────
class SardineBox {
  constructor(game, pos, animate) {
    this.game = game;
    const md = makeSardineBox();
    md.root.position.set(pos[0], DECK_Y, pos[1]);
    game.scene.add(md.root);
    if (animate) game.popIn(md.root);
    this.md = md;
    // 2 × 2 칸으로 층층이(상자 32개면 여덟 층)
    this.stack = new Stack(game, md.anchor, layouts.grid(2, 2, 0.8, 0.46, DISH_H, 0.08, 0, 0.004), ECON.kingdom.boxCap);
    const B = SARDINE_BOX;
    game.obstacles.push({ x0: pos[0] - B.w / 2 - 0.05, x1: pos[0] + B.w / 2 + 0.05, z0: pos[1] - B.d / 2 - 0.05, z1: pos[1] + B.d / 2 + 0.05 });
    // 정어리는 먹이 칸 말고 받는 곳이 없다: 먹이 칸 빈자리(Kingdom.feedRoom)만큼만 집히고, 그보다 많이 들었으면 상자에 서면 되돌아간다(back).
    // 두 조건이 겹치지 않아 깜빡이지 않는다(덮밥 솥 선반과 같은 규칙). 먹이 일꾼(Helper)은 canTake를 보지 않는다
    // 든 정어리 수(섞어 싣기에서는 정어리만 센다)
    const carried = () => game.player.carry.countOf('sardine');
    const room = () => (game.kingdom ? game.kingdom.feedRoom() : 0);
    this.source = {
      kind: 'sardine',
      stack: this.stack,
      zone: K.sardine.boxZone,
      stand: K.sardine.boxStand,
      canTake: () => carried() < room(),
      hold: () => (carried() > 0 ? '먹이 칸에 놓을 만큼 들었어요' : game.kingdom && game.kingdom.pens.some(Boolean) ? '먹이 칸이 꽉 찼어요' : '가두리가 아직 없어요'),
    };
    this.back = {
      kind: 'sardine',
      zone: K.sardine.boxZone,
      stand: K.sardine.boxStand,
      accepts: (k) => k === 'sardine',
      canAccept: (k = 'sardine') => k === 'sardine' && carried() > room() && this.stack.count < this.stack.capacity + BOX_BACK,
      push: (m) => this.stack.add(m, { dur: 0.3, arc: 0.7 }),
    };
    game.sources.push(this.source);
    game.sinks.push(this.back);
    this.decal = game.zoneDecal(K.sardine.boxZone, DECAL.out, animate);
  }

  get count() {
    return this.stack.count;
  }

  space() {
    return this.stack.capacity - this.stack.count;
  }

  update() {}
}

// ───────────── 정어리 그물 ─────────────
// 1단계 그물 윈치와 같은 기계·같은 동작(던지기 → 뜨기 → 끌기 → 쏟기). 잡는 것만 정어리, 쏟는 곳만 정어리 상자다
class SardineNet extends NetWinch {
  constructor(game, animate) {
    const S = K.sardine;
    super(game, { id: 'S', net: { machine: S.machine, button: S.button, tub: S.box, out: S.out, reach: S.reach, cam: 1.4 } }, animate);
  }

  makeTub(cfg, animate) {
    return new SardineBox(this.game, cfg.tub, animate);
  }

  catchN() {
    return ECON.kingdom.catch;
  }

  makeFish() {
    return sardineFish();
  }

  dumpFish(f) {
    const g = this.game;
    f.getWorldPosition(_p);
    f.removeFromParent();
    const m = g.pools.sardine();
    m.position.copy(_p);
    g.scene.add(m);
    this.tub.stack.add(m, { dur: 0.3, arc: 0.9 });
    g.stats.sardines++;
    g.audio.pop(this.mx, this.mz);
  }
}

// ───────────── 가두리 ─────────────
// 먹이 칸(부잔교 끝 여물통)의 정어리를 eat초에 한 마리씩 먹는다. perFish마리를 먹으면 참다랑어 한 마리가 grow초에 자란다(하나씩).
// 다 자란 것(ripe: 황금 여부)은 ripeMax마리까지 기다리고, 레일 갈고리가 받침으로 나른다
class Pen {
  constructor(game, kingdom, i, animate) {
    const g = game;
    this.game = g;
    this.kingdom = kingdom;
    this.i = i;
    const P = K.pens[i];
    this.cfg = P;
    this.x = P.pos[0];
    this.z = P.pos[1];
    this.model = makePen(K.penR);
    this.model.position.set(this.x, 0, this.z);
    g.scene.add(this.model);
    this.jetty = makeDeck(P.jetty, { along: 'z', seed: 11 + i, postDown: 1.8, ends: false });
    g.scene.add(this.jetty);
    g.walkRects.push(rect(P.jetty));
    g.camp.openGap(P.jetty.x0 - 0.15, P.jetty.x1 + 0.15, K.floor.z1 - 0.2, K.floor.z1 + 0.2, animate);
    // 여물통: 부잔교 끝(가두리 북쪽 테 바로 앞)의 낮은 나무 통. 정어리 상자가 두 칸으로 쌓인다
    const trough = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#a7744a', roughness: 0.8 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.62), wood);
    base.position.y = 0.06;
    base.castShadow = base.receiveShadow = true;
    trough.add(base);
    for (const [w, d, x, z] of [[1.2, 0.06, 0, 0.3], [1.2, 0.06, 0, -0.3], [0.06, 0.62, 0.6, 0], [0.06, 0.62, -0.6, 0]]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), wood);
      r.position.set(x, 0.17, z);
      r.castShadow = true;
      trough.add(r);
    }
    trough.position.set(this.x, DECK_Y, P.jetty.z1 - 0.4);
    g.scene.add(trough);
    this.trough = trough;
    const anchor = new THREE.Group();
    anchor.position.y = 0.14;
    trough.add(anchor);
    this.tray = new Stack(g, anchor, layouts.grid(2, 1, 0.56, 0, DISH_H, 0.12, Math.PI / 2, 0.004), ECON.kingdom.feedCap);
    // 여물통은 부잔교 남쪽 끝을 막는다(그 너머는 물이다). 먹이 칸은 그 앞
    g.obstacles.push({ x0: this.x - 0.65, x1: this.x + 0.65, z0: P.jetty.z1 - 0.75, z1: P.jetty.z1 + 0.2 });
    this.decal = g.zoneDecal(P.feed, DECAL.in, animate);
    this.sink = {
      kind: 'sardine',
      zone: P.feed,
      stand: P.stand,
      refuse: '가두리 먹이는 정어리예요',
      accepts: (k) => k === 'sardine',
      canAccept: (k = 'sardine') => k === 'sardine' && !this.tray.full,
      push: (m) => this.tray.add(m, { dur: 0.3, arc: 0.8 }),
      // 먹이 일꾼이 거쳐 가는 길(해체대·받침 기둥을 비킨다)
      via: P.via || null,
      back: P.via ? [...P.via].reverse() : null,
    };
    g.sinks.push(this.sink);
    // 자라는 상태
    this.food = 0;
    this.eatT = 0;
    this.growT = 0;
    this.growing = false;
    this.growGold = false;
    this.ripe = [];
    this.fullT = 0;
    // 헤엄치는 참다랑어(다 자란 것 + 자라는 것 하나)
    this.swim = [];
    this.rail = new PenRail(g, this, kingdom, animate);
    if (kingdom.goldPen) setPenGold(this.model);
    if (animate) {
      g.popIn(this.model);
      g.riseIn(this.jetty);
      g.popIn(trough);
    }
  }

  // 지금 자라는 속도(황금 가두리면 빨라진다)
  growTime() {
    return ECON.kingdom.grow / (this.kingdom.goldPen ? ECON.kingdom.goldpen.growMult : 1);
  }

  addSwimmer(gold, young) {
    const f = makeTuna(young ? YOUNG : BLUEFIN, gold);
    f.position.set(this.x, -0.12, this.z);
    this.game.scene.add(f);
    const s = { fish: f, gold, young, a: Math.random() * Math.PI * 2, r: K.penR * (0.38 + Math.random() * 0.2), speed: 0.55 + Math.random() * 0.35, jumpT: 2 + Math.random() * 4, jump: 0 };
    this.swim.push(s);
    return s;
  }

  // 다 자란 참다랑어 하나를 레일에 넘긴다: 헤엄치던 그 물고기째
  takeRipe() {
    if (!this.ripe.length) return null;
    const gold = this.ripe.shift();
    const k = this.swim.findIndex((s) => !s.young && s.gold === gold);
    const s = k >= 0 ? this.swim.splice(k, 1)[0] : null;
    const fish = s ? s.fish : makeTuna(BLUEFIN, gold);
    if (!s) fish.position.set(this.x, -0.1, this.z);
    return { fish, gold };
  }

  update(dt, t) {
    const g = this.game;
    const E = ECON.kingdom;
    // 먹기: 다음 한 마리 몫(perFish)이 다 차지 않았고 다 자란 것이 꽉 차지 않았을 때
    const room = this.ripe.length + (this.growing ? 1 : 0) < E.ripeMax + 1;
    this.eatT -= dt;
    if (this.eatT <= 0 && this.tray.count > 0 && this.food < E.perFish && room) {
      this.eatT = E.eat;
      const m = this.tray.take();
      g.scene.attach(m);
      _p.set(this.x + (Math.random() - 0.5) * 0.8, 0.1, this.z + (Math.random() - 0.5) * 0.8);
      g.tweens.fly(m, _p.clone(), { dur: 0.35, arc: 0.6, onDone: () => g.pools.release(m) });
      // 물보라 자리는 지금 적어 둔다(0.35초 뒤에는 _p가 다른 자리로 바뀌어 있다)
      const sx = _p.x;
      const sz = _p.z;
      g.after(0.35, () => g.splash(sx, sz, 0.5));
      this.food++;
    }
    // 자라기 시작: 먹이 몫이 다 찼고 다 자란 것이 자리가 있으면
    if (!this.growing && this.food >= E.perFish && this.ripe.length < E.ripeMax) {
      this.food -= E.perFish;
      this.growing = true;
      this.growT = 0;
      this.growGold = !!this.kingdom.goldPen && Math.random() < E.goldpen.goldChance;
      this.addSwimmer(this.growGold, true);
    }
    if (this.growing) {
      this.growT += dt;
      const T = this.growTime();
      const s = this.swim.find((x) => x.young);
      if (s) s.fish.scale.setScalar(YOUNG + (BLUEFIN - YOUNG) * Math.min(1, this.growT / T));
      if (this.growT >= T) {
        this.growing = false;
        if (s) s.young = false;
        this.ripe.push(this.growGold);
        g.splash(this.x, this.z, 1.2);
        g.audio.splash(1, this.x, this.z);
      }
    }
    // 헤엄: 둥글게 돌고, 다 자란 것은 가끔 뛰어오른다
    for (const s of this.swim) {
      s.a += dt * s.speed;
      if (!s.young) {
        s.jumpT -= dt;
        if (s.jumpT <= 0 && s.jump <= 0) {
          s.jump = 1;
          s.jumpT = 3 + Math.random() * 4;
        }
      }
      let y = -0.14 + Math.sin(t * 2 + s.a) * 0.03;
      let pitch = 0;
      if (s.jump > 0) {
        s.jump = Math.max(0, s.jump - dt / 0.9);
        const k = 1 - s.jump;
        y += Math.sin(k * Math.PI) * 0.9;
        pitch = Math.cos(k * Math.PI) * 0.7;
        if (s.jump === 0) g.splash(s.fish.position.x, s.fish.position.z, 0.6);
      }
      const x = this.x + Math.cos(s.a) * s.r;
      const z = this.z + Math.sin(s.a) * s.r;
      s.fish.position.set(x, y, z);
      s.fish.rotation.set(0, -s.a - Math.PI / 2, pitch, 'YXZ');
      s.fish.userData.tail.rotation.y = Math.sin(t * 10 + s.a * 3) * 0.4;
    }
    this.rail.update(dt, t);
    // 말풍선: 자라는 동안(플레이어가 가까우면) 진행 막대, 다 자란 것이 꽉 차서 멈췄으면 경고
    const near = Math.hypot(g.player.x - this.x, g.player.z - this.z) < 7;
    this.fullT = this.ripe.length >= E.ripeMax && this.food >= E.perFish ? this.fullT + dt : 0;
    _p.set(this.x, DECK_Y + 2.0, this.z);
    if (this.fullT > E.fullWarn) g.ui.bubble(`pen-${this.i}`, _p, '가두리가 꽉 찼어요', 'warn');
    else if (this.growing && near) g.ui.bubble(`pen-${this.i}`, _p, workBar('bluefin', this.growT / this.growTime()), 'order work');
    else if (near && !this.growing && !this.ripe.length && this.tray.count === 0 && this.food < E.perFish && g.stats.time > 2) {
      g.ui.bubble(`pen-${this.i}`, _p, `${ICON.sardine}<b>${E.perFish - this.food}</b>`, 'order');
    }
  }

  serialize() {
    const rail = this.rail.serialize();
    // 레일에 매단 것은 다 자란 몫으로 접는다(다시 열면 갈고리가 다시 든다)
    const ripe = [...this.ripe.map((v) => (v ? 1 : 0)), ...rail];
    return { tray: this.tray.count, food: this.food, grow: this.growing ? Math.round(this.growT * 10) / 10 : -1, gold: this.growGold ? 1 : 0, ripe };
  }

  restore(d) {
    if (!d || typeof d !== 'object') return;
    const E = ECON.kingdom;
    const g = this.game;
    const n = Math.max(0, Math.min(E.feedCap, Math.floor(finiteNum(d.tray)) || 0));
    for (let i = 0; i < n; i++) {
      const m = g.pools.sardine();
      g.scene.add(m);
      this.tray.add(m, { instant: true });
    }
    this.food = Math.max(0, Math.min(E.perFish, Math.floor(finiteNum(d.food)) || 0));
    const ripe = asList(d.ripe).slice(0, E.ripeMax + 1);
    for (const v of ripe) {
      this.ripe.push(!!v);
      this.addSwimmer(!!v, false);
    }
    const gt = finiteNum(d.grow);
    if (Number.isFinite(gt) && gt >= 0 && this.ripe.length < E.ripeMax + 1) {
      this.growing = true;
      this.growT = Math.min(gt, this.growTime());
      this.growGold = d.gold === 1;
      this.addSwimmer(this.growGold, true);
    }
  }
}

// ───────────── 가두리 레일 ─────────────
// 가두리 위(물 위 문틀)에서 해체대 받침까지 곧은 레일 하나, 갈고리 하나. home(가두리 위) → lift(물에서 끌어 올린다) → go(받침으로) →
// hang(해체대가 가져갈 때까지) → back(빈 갈고리가 돌아온다)
class PenRail {
  constructor(game, pen, kingdom, animate) {
    const g = game;
    this.game = g;
    this.pen = pen;
    this.kingdom = kingdom;
    const rk = K.rack[pen.i];
    this.a = new THREE.Vector3(pen.x, RAIL_Y, pen.z);
    this.b = new THREE.Vector3(rk[0], RAIL_Y, rk[1]);
    this.len = this.a.distanceTo(this.b);
    const s = new THREE.Group();
    // 가두리 위 문틀: 동서 양쪽 테 밖 물속 기둥 둘과 가로대
    const R = K.penR + 0.3;
    for (const dx of [-R, R]) {
      const post = makeRailPost(RAIL_Y + 1.4);
      post.position.set(pen.x + dx, -1.4, pen.z);
      s.add(post);
    }
    s.add(makeRailBeam(new THREE.Vector3(pen.x - R, RAIL_Y + 0.12, pen.z), new THREE.Vector3(pen.x + R, RAIL_Y + 0.12, pen.z), 0.065));
    s.add(makeRailBeam(this.a, this.b, 0.07));
    g.scene.add(s);
    this.frame = s;
    if (animate) g.popIn(s);
    this.hook = makeHook();
    this.hook.position.copy(this.a);
    g.scene.add(this.hook);
    this.state = 'home';
    this.k = 0;
    this.load = null;
    this.from = new THREE.Vector3();
    this.fromQ = new THREE.Quaternion();
    this.swing = 0;
    this.swingV = 0;
  }

  get hanging() {
    return this.state === 'hang' && !!this.load;
  }

  // 해체대가 받침의 참다랑어를 가져간다
  take() {
    if (!this.hanging) return null;
    const out = this.load;
    this.load = null;
    this.state = 'back';
    this.k = 0;
    return out;
  }

  update(dt, t) {
    const E = ECON.kingdom;
    const L = hangLen(BLUEFIN);
    switch (this.state) {
      case 'home':
        this.hook.position.copy(this.a);
        if (this.pen.ripe.length) {
          this.load = this.pen.takeRipe();
          this.from.copy(this.load.fish.position);
          this.fromQ.copy(this.load.fish.quaternion);
          this.state = 'lift';
          this.k = 0;
          this.game.splash(this.pen.x, this.pen.z, 1.0);
        }
        break;
      case 'lift': {
        this.k = Math.min(1, this.k + dt / 0.8);
        const e = ease.inOutCubic(this.k);
        _p.copy(this.a);
        _p.y -= L;
        this.load.fish.position.lerpVectors(this.from, _p, e);
        this.load.fish.quaternion.slerpQuaternions(this.fromQ, HANG_Q, e);
        this.load.fish.userData.tail.rotation.y = Math.sin(t * 24) * 0.5;
        if (this.k >= 1) {
          this.state = 'go';
          this.k = 0;
        }
        break;
      }
      case 'go': {
        const prev = this.k;
        this.k = Math.min(1, this.k + dt / E.railTime);
        const e = ease.inOutCubic(this.k);
        this.hook.position.lerpVectors(this.a, this.b, e);
        const acc = (ease.inOutCubic(this.k) - ease.inOutCubic(prev)) / Math.max(dt, 1e-4);
        this.swingV += (-this.swing * 7.5 - acc * 0.05) * dt;
        this.swingV *= Math.exp(-1.6 * dt);
        this.swing += this.swingV * dt;
        this.placeFish(L, t);
        if (this.k >= 1) this.state = 'hang';
        break;
      }
      case 'hang':
        this.hook.position.copy(this.b);
        this.swingV += -this.swing * 7.5 * dt;
        this.swingV *= Math.exp(-2.4 * dt);
        this.swing += this.swingV * dt;
        this.placeFish(L, t);
        break;
      case 'back':
        this.k = Math.min(1, this.k + dt / (E.railTime * 0.6));
        this.hook.position.lerpVectors(this.b, this.a, ease.inOutCubic(this.k));
        if (this.k >= 1) this.state = 'home';
        break;
      default:
        break;
    }
  }

  placeFish(L, t) {
    const f = this.load && this.load.fish;
    if (!f) return;
    const h = this.hook.position;
    f.position.set(h.x, h.y - Math.cos(this.swing) * L, h.z + Math.sin(this.swing) * L);
    f.quaternion.copy(HANG_Q);
    f.userData.tail.rotation.y = Math.sin(t * 3) * 0.18;
  }

  // 매단 참다랑어(황금 여부 목록: 0 또는 1개)
  serialize() {
    return this.load ? [this.load.gold ? 1 : 0] : [];
  }
}

// ───────────── 대뱃살 바 ─────────────
// 해체대(참다랑어 → 대뱃살) + 카운터(귀족 손님이 서쪽에 세 줄). 해체대 위에 참다랑어가 없으면 받침에 매달린 것을 가져온다
class OmakaseBar {
  constructor(game, kingdom, animate) {
    const g = game;
    this.game = g;
    this.kingdom = kingdom;
    const C = K.counter;
    // 카운터: 초밥 카운터를 왕실 색으로, 손님 쪽(지붕이 기우는 쪽)이 서쪽을 보게 돌린다
    const md = makeSushiCounter(C.len, { roof: '#4b2a6e', ridge: '#f6c344', cloth: '#5a2d82', text: ['대', '뱃', '살'] });
    md.root.position.set(C.pos[0], DECK_Y, C.pos[1]);
    md.root.rotation.y = Math.PI;
    md.anchor.position.y += DISH_H / 2;
    g.scene.add(md.root);
    this.md = md;
    g.obstacles.push({ x0: C.pos[0] - 0.62, x1: C.pos[0] + 0.62, z0: C.pos[1] - C.len / 2 - 0.15, z1: C.pos[1] + C.len / 2 + 0.15 });
    this.cash = new CashPile(g, K.cash, { x: K.cash[0], z: K.cash[1], r: 1.1 }, animate);
    const st = g.stats;
    this.made = st.otoro;
    this.shop = new Shop(g, {
      id: 'O',
      model: md,
      kinds: ['otoro'],
      stackLayout: layouts.grid(3, 1, 1.0, 0, DISH_H, 0.12, CAMERA.yaw - Math.PI / 2),
      capacity: ECON.kingdom.counterCap,
      queue: { ...K.queue, start: [...K.queue.start] },
      approachZ: K.approachZ,
      spawn: K.spawn,
      spawnSpread: 0.6,
      exit: K.exit,
      cash: this.cash,
      maxQueue: ECON.kingdom.maxQueue,
      zone: null,
      stand: [K.spot.x, K.spot.z],
      customer: () => kingdom.customerCfg(),
      price: (m) => g.dishPrice(m),
      emptyText: '대뱃살이 떨어졌어요',
      emptyWarn: ECON.kingdom.emptyWarn,
      // 왕실 행차 동안(오는 중·기다리는 중·돌아가는 중)은 임금님 몫이 먼저라 카운터가 비는 게 맞다: 잘하고 있는데 '떨어졌어요'가 뜨지 않게
      warnReady: () => this.made > 0 && !(kingdom.royal && kingdom.royal.state !== 'off'),
      look: (r) => nobleLook(r),
      onPaid: (c, total) => {
        const before = st.otoro;
        st.otoro += c.basket.count;
        st.otoroRevenue += total;
        // 대관식 조건(대뱃살 n접시)이 남은 동안 20접시마다 카운터 위에 몇 접시째인지 띄운다
        const need = g.needGoal('otoro');
        if (need > 0 && before < need && Math.floor(Math.min(st.otoro, need) / 20) > Math.floor(before / 20)) {
          g.ui.floatText(_q.set(C.pos[0], DECK_Y + 2.9, C.pos[1]), `대뱃살 ${Math.min(st.otoro, need)}/${need}`, 'money tip');
        }
      },
    });
    // 해체대와 발판
    const B = K.block;
    const bd = makeCuttingBlock(B.len);
    bd.root.position.set(B.pos[0], DECK_Y, B.pos[1]);
    g.scene.add(bd.root);
    this.bd = bd;
    g.obstacles.push({ x0: B.pos[0] - 0.58, x1: B.pos[0] + 0.58, z0: B.pos[1] - B.len / 2 - 0.08, z1: B.pos[1] + B.len / 2 + 0.08 });
    this.boardTop = new THREE.Vector3();
    bd.root.updateWorldMatrix(true, true);
    this.boardTop.copy(bd.fishAt).applyMatrix4(bd.root.matrixWorld);
    this.btn = makeFootButton();
    this.btn.scale.setScalar(BTN_SCALE);
    this.btn.position.set(K.spot.x, DECK_Y, K.spot.z);
    g.scene.add(this.btn);
    this.pressed = false;
    this.cutter = null;
    this.cutterHired = false;
    // 해체대 위: { fish, gold, left } 또는 null
    this.onBoard = null;
    this.t = 0;
    this.chopT = 0;
    this.emptyT = 0;
    this.fullT = 0;
    this.banner = makeShopBanner('왕실', { bg: '#5a2d82', edge: '#f6c344' });
    this.banner.position.set(C.pos[0] + 0.5, DECK_Y, C.pos[1] - C.len / 2 - 0.5);
    this.banner.rotation.y = CAMERA.yaw;
    g.scene.add(this.banner);
    kingdom.banners.push(this.banner);
    this.puffs = new Puffs(g.scene, 24);
    if (animate) {
      g.popIn(md.root);
      g.popIn(bd.root);
      g.popIn(this.btn);
      g.popIn(this.banner, 0.7);
    }
    g.ejectFromObstacles(g.player);
  }

  get running() {
    return (this.cutterHired && !!this.cutter) || this.pressed;
  }

  // 지금 대뱃살을 낼 곳이 있나(왕에게 바치는 중이면 그쪽이 먼저: RoyalDirector.serving. plate()도 같은 것으로 고른다)
  canPlate() {
    const R = this.kingdom.royal;
    return (!!R && R.serving()) || this.shop.canAccept('otoro');
  }

  redraw() {
    if (this.md.root.userData.redraw) this.md.root.userData.redraw();
  }

  hireCutter(animate) {
    const g = this.game;
    this.cutterHired = true;
    this.pressed = false;
    const btn = this.btn;
    this.btn = null;
    if (btn) {
      if (!animate) btn.removeFromParent();
      else g.tweens.animate(0.3, (k) => btn.scale.setScalar(Math.max(0.01, BTN_SCALE * (1 - k))), { onDone: () => btn.removeFromParent() });
    }
    const a = g.people.makeChef();
    a.root.position.set(K.spot.x, DECK_Y, K.spot.z);
    // 해체대(서쪽)를 본다
    a.root.rotation.y = -Math.PI / 2;
    g.scene.add(a.root);
    if (animate) g.popIn(a.root);
    this.cutter = a;
    g.obstacles.push({ x: K.spot.x, z: K.spot.z, r: 0.35 });
    g.ejectFromObstacles(g.player);
  }

  // 받침에 매달린 참다랑어를 해체대 위로(가두리 1호 쪽 받침부터)
  pullFromRack() {
    const g = this.game;
    for (const pen of this.kingdom.pens) {
      if (!pen || !pen.rail.hanging) continue;
      const got = pen.rail.take();
      if (!got) continue;
      const f = got.fish;
      g.tweens.cancel(f);
      const from = f.position.clone();
      const fromQ = f.quaternion.clone();
      const to = this.boardTop.clone();
      g.tweens.animate(0.45, (k) => {
        const e = ease.inOutCubic(k);
        f.position.lerpVectors(from, to, e);
        f.position.y += Math.sin(k * Math.PI) * 0.5;
        f.quaternion.slerpQuaternions(fromQ, LIE_Q, e);
      });
      this.onBoard = { fish: f, gold: got.gold, left: ECON.kingdom.plates };
      this.t = 0;
      g.audio.pop(to.x, to.z);
      return true;
    }
    return false;
  }

  update(dt, t) {
    const g = this.game;
    const p = g.player;
    const E = ECON.kingdom;
    this.shop.update(dt, t);
    this.cash.update(dt);
    if (this.btn) {
      this.pressed = inZone(K.spot, p.x, p.z);
      pressFootButton(this.btn, this.pressed, dt, t);
      if (this.pressed) p.faceTo(this.boardTop.x, this.boardTop.z);
    }
    if (!this.onBoard) this.pullFromRack();
    const B = this.onBoard;
    if (B && this.running && this.canPlate()) {
      this.t += dt;
      this.chopT -= dt;
      if (this.chopT <= 0) {
        this.chopT = 0.16;
        g.audio.chop(this.boardTop.x, this.boardTop.z);
        g.particles.emit(this.boardTop, { count: 3, colors: ['#ff9aa5', '#ffe0e4', '#ffffff'], speed: 1.0, up: 1.8, size: 0.05, life: 0.45 });
        const k = this.bd.knife;
        k.rotation.z = 0.45;
        g.tweens.animate(0.12, (u) => (k.rotation.z = 0.45 * (1 - u)));
      }
      const T = this.cutterHired ? E.cutterTime : E.selfTime;
      if (this.t >= T) {
        this.t -= T;
        this.plate();
      }
    }
    if (this.pressed && B) {
      _p.copy(this.boardTop);
      _p.y += 1.5;
      g.ui.bubble('omakase-cut', _p, workBar('otoro', 1 - (B.left - this.t / (this.cutterHired ? E.cutterTime : E.selfTime)) / E.plates), 'order work');
    }
    // 막힌 곳: 장인이 참다랑어가 없어 서 있다 / 카운터가 꽉 찼다
    const starving = this.cutterHired && !this.onBoard;
    this.emptyT = starving ? this.emptyT + dt : 0;
    this.fullT = this.onBoard && !this.canPlate() ? this.fullT + dt : 0;
    const text = this.fullT > E.fullWarn ? '대뱃살이 밀렸어요' : this.emptyT > E.emptyWarn ? '참다랑어가 없어요' : null;
    if (text) {
      _p.copy(this.boardTop);
      _p.y += 1.7;
      g.ui.bubble('omakase-warn', _p, text, 'warn');
    }
    if (this.cutter) {
      this.cutter.update(dt, 0, false);
      if (this.onBoard && this.canPlate()) this.cutter.root.rotation.y = -Math.PI / 2 + Math.sin(t * 9) * 0.06;
    }
    this.puffs.update(dt);
  }

  // 대뱃살 한 접시: 왕에게 바치는 중이면(플레이어가 임금님 발판에 섰거나 해체 발판에서 직접 썬다) 왕실 썰매, 아니면 카운터.
  // 참다랑어가 다 썰리면 사라진다
  plate() {
    const g = this.game;
    const B = this.onBoard;
    if (!B) return;
    const dish = g.pools.otoro(B.gold);
    dish.position.copy(this.boardTop);
    g.scene.add(dish);
    const R = this.kingdom.royal;
    if (R && R.serving()) R.receive(dish);
    else this.shop.push(dish);
    this.made++;
    B.left--;
    g.audio.pop(this.boardTop.x, this.boardTop.z);
    this.puffs.emit(this.boardTop, { count: 2, size: 0.12, life: 0.9, up: 1.0, spread: 0.3, color: '#fff7ef' });
    if (this.cutterHired) {
      if (this.cutter) this.cutter.play('flip');
    } else g.player.avatar.play('flip');
    const s = BLUEFIN * (0.35 + 0.65 * (B.left / ECON.kingdom.plates));
    B.fish.scale.setScalar(s);
    if (B.left <= 0) {
      disposeTuna(B.fish);
      this.onBoard = null;
      g.stats.bluefin++;
      this.t = 0;
    }
  }

  // extra: 카운터로 접어 넣을 접시(왕실 썰매에 실린 것, 황금 여부 0/1)
  serialize(extra = []) {
    const counter = this.shop.stack.goldFlags();
    // 아직 돈을 안 낸 손님 바구니의 접시는 카운터로(초밥 바와 같다)
    for (const c of this.shop.queue) for (const m of c.basket.items) counter.push(m.userData.gold ? 1 : 0);
    counter.push(...extra);
    return { board: this.onBoard ? { gold: this.onBoard.gold ? 1 : 0, left: this.onBoard.left } : null, counter, cash: this.cash.serialize() };
  }

  restore(d) {
    if (!d || typeof d !== 'object') return;
    const g = this.game;
    const b = d.board;
    if (b && typeof b === 'object') {
      const left = Math.max(1, Math.min(ECON.kingdom.plates, Math.floor(finiteNum(b.left)) || ECON.kingdom.plates));
      const fish = makeTuna(BLUEFIN * (0.35 + 0.65 * (left / ECON.kingdom.plates)), b.gold === 1);
      fish.position.copy(this.boardTop);
      fish.quaternion.copy(LIE_Q);
      g.scene.add(fish);
      this.onBoard = { fish, gold: b.gold === 1, left };
    }
    // 넘친 몫(바구니·왕실 썰매에서 접은 것)은 상한 위 24접시까지 받는다
    const over = g.unlocked.has('partygate') ? 25 : 24;
    this.shop.stack.refill(asList(d.counter), 'otoro', over);
    if (this.shop.stack.count) this.made = Math.max(this.made, 1);
    if (d.cash !== undefined) this.cash.restore(d.cash);
  }
}

// ───────────── 왕실 행차 ─────────────
// off(다음 행차까지) → come(궁전 문에서 썰매가 나와 선다) → wait(대뱃살을 기다린다: 다 받으면 만족) → leave(궁전으로 돌아간다)
// 왕은 플레이어가 바쳐야 받는다(저절로 받으면 행차에 할 일이 없다): 임금님 발판(KINGDOM.royalServe)에 서 있으면 갓 썬 대뱃살과
// 카운터의 대뱃살이 썰매로 간다. 장인 전에는 해체 발판에서 직접 썰어도 왕에게 간다. 시간이 다 되면 받은 접시 값만 치르고 돌아간다.
class RoyalDirector {
  constructor(game, kingdom, animate) {
    const g = game;
    this.game = g;
    this.kingdom = kingdom;
    const R = ECON.kingdom.royal;
    this.state = 'off';
    this.t = R.first;
    this.visits = 0;
    this.lastMiss = false;
    this.stage = 0;
    this.menu = null;
    this.remaining = {};
    this.need = 0;
    this.got = 0;
    this.tLeft = 0;
    this.k = 0;
    this.rushing = false;
    const md = makeRoyalSled();
    this.sled = md.root;
    this.sled.visible = false;
    g.scene.add(this.sled);
    this.tray = new Stack(g, md.tray, layouts.grid(2, 2, 0.5, 0.46, DISH_H * 0.6, 0.1, Math.PI / 2, 0.004), 24);
    // 왕: 썰매 왕좌에 앉는다(머리 위 작은 왕관)
    this.king = g.people.makeCustomer(Math.random, kingLook());
    if (this.king) {
      md.seat.add(this.king.root);
      this.king.root.position.set(0, 0, 0);
      this.king.root.rotation.y = Math.PI / 2;
      const c = crownMesh(0.1, 0.07);
      // 부품을 재질·그림자별 덩어리로 합친다(그리기 수를 줄인다). 합치기만 따로 도는 난수(fx.js aside) 안에서: 짓는 물체 수
      // (three uuid가 쓰는 Math.random)가 그대로라 판의 난수 차례가 같다
      aside(() => mergeStatic(c, undefined, { exact: true }));
      c.position.y = HEAD_TOP * this.king.size + 0.01;
      this.king.root.add(c);
      this.king.visible = false;
    }
    this.from = new THREE.Vector3(K.spawn[0], DECK_Y, K.spawn[1]);
    this.stop = new THREE.Vector3(K.royalStop[0], DECK_Y, K.royalStop[1]);
    // 임금님 발판(행차가 오는 동안·기다리는 동안만 보인다). 그리기만 하는 것이라 게임 난수 순서를 밀지 않게 quiet 안에서 짓는다(fx.js)
    const S = K.royalServe;
    this.btn = quiet(() => makeFootButton());
    this.btn.scale.setScalar(BTN_SCALE);
    this.btn.position.set(S.x, DECK_Y, S.z);
    this.btn.visible = false;
    g.scene.add(this.btn);
    this.pullT = 0;
    // 발판 위 말풍선 글(받은 수가 바뀔 때만 다시 짓는다)
    this.padLine = { got: -1, need: -1, html: '' };
    void animate;
  }

  get warning() {
    return this.state === 'come';
  }

  wants() {
    return this.state === 'wait' && this.got < this.need;
  }

  owed(kind) {
    return this.menu && this.live ? this.remaining[kind] || 0 : 0;
  }

  hasLoad() {
    return Object.keys(this.remaining).some((k) => this.owed(k) > 0 && this.game.carryCount(k) > 0);
  }

  pickupSources() {
    return this.game.sources.filter((s) => this.owed(s.kind) > 0);
  }

  setMenu(stage, legacy = false) {
    this.stage = stage;
    const menu = ECON.kingdom.royalMenus[stage] || null;
    // 저장 도중이던 예전 행차는 이미 받은 접시를 잃지 않게 8접시 주문을 마친다.
    this.menu = menu && legacy ? { ...menu, dishes: Object.fromEntries(Object.keys(menu.dishes).map((k) => [k, 8])) } : menu;
    this.remaining = this.menu ? { ...this.menu.dishes } : {};
    if (this.menu) this.need = Object.values(this.remaining).reduce((a, b) => a + b, 0);
  }

  orderText() {
    return Object.keys(this.remaining).filter((k) => this.remaining[k] > 0).map((k) => `${ROYAL_DISH[k]} ${this.remaining[k]}`).join(' · ');
  }

  // 플레이어가 임금님 발판에 서 있나(발판은 행차가 오는 동안·기다리는 동안만 있다)
  get onPad() {
    const p = this.game.player;
    return this.live && inZone(K.royalServe, p.x, p.z);
  }

  // 지금 썬 대뱃살이 왕에게 가나: 왕이 더 받고 싶고, 플레이어가 임금님 발판에 섰거나 장인 전이라 해체 발판에서 직접 썬다.
  // 해체대의 canPlate()·plate()가 이 하나로 묻는다(둘이 다르게 보면 장인이 꽉 찬 카운터 위로 썰거나 왕 몫이 카운터로 간다)
  serving() {
    const bar = this.kingdom.bar;
    if (this.menu) return this.owed('otoro') > 0 && this.state === 'wait' && this.onPad;
    return this.wants() && (this.onPad || (!!bar && bar.pressed));
  }

  // 한 접시 받는다. 접시마다 음이 한 칸씩 올라가고 폰이 짧게 떤다
  receive(dish) {
    const g = this.game;
    this.tray.add(dish, { dur: 0.4, arc: 1.0 });
    if (this.menu) this.remaining[dish.userData.kind]--;
    this.got++;
    g.audio.coin(this.stop.x, this.stop.z, this.got);
    g.buzz(12);
    if (this.got >= this.need) this.finish(true);
  }

  menuShortage(stage) {
    const menu = ECON.kingdom.royalMenus[stage]?.dishes;
    if (!menu) return null;
    const g = this.game;
    const short = (kind, count, at) => count < menu[kind] ? { kind, count, need: menu[kind], at } : null;
    if (stage === 4) {
      const { table, roller } = g.mods.party || {};
      return (table?.made > 0 ? null : short('moduum', (table?.out.count || 0) + g.carryCount('moduum'), table?.source.stand || g.padPos('platter')))
        || (roller?.made > 0 ? null : short('kimbap', (roller?.out.count || 0) + g.carryCount('kimbap'), roller?.source.stand));
    }
    const H = g.harbor;
    const cans = (H?.packer?.out.count || 0) + (H?.pallet?.stack.count || 0) + g.carryCount('canbox');
    const stock = short('canbox', cans, H?.packer?.source.stand || g.padPos('packer'))
      || short('whalesteak', g.mods.nation?.steakAvailable(ECON.kingdom.royal.stay) || 0, NATION.ovenOutStand);
    if (stock) return stock;
    const bar = this.kingdom.bar;
    return !menu.otoro || bar?.made > 0 || g.stats.otoro > 0 ? null
      : short('otoro', (bar?.shop.stack.count || 0) + g.carryCount('otoro'), CUT_AT);
  }

  prepStep() {
    if (this.state !== 'off' || this.t > ECON.kingdom.royal.retry) return null;
    const miss = this.menuShortage(ladderStage(this.game));
    if (!miss) return null;
    return { key: 'royalPrep', text: `왕실 행차 준비 · ${ROYAL_DISH[miss.kind]} ${miss.count}/${miss.need}`, at: miss.at, ratio: miss.count / miss.need };
  }

  // 3단계는 대관식 조건이 남은 동안 짧은 간격을 쓴다.
  gap() {
    const R = ECON.kingdom.royal;
    const g = this.game;
    if (g.unlocked.has('partygate')) return this.lastMiss ? R.everyLate : R.everyParty;
    return g.stats.royals < g.needGoal('royals') ? R.everyPre : R.every;
  }

  // 발판 위 말풍선: 받은 접시 수와 채운 몫
  padHtml() {
    if (this.menu) {
      const dishes = Object.keys(this.remaining).map((k) => `${ICON[k]}<b>${this.menu.dishes[k] - this.remaining[k]}/${this.menu.dishes[k]}</b>`).join(' ');
      return `${dishes}<small>총애 Lv.${this.kingdom.favor}</small>`;
    }
    const L = this.padLine;
    if (L.got !== this.got || L.need !== this.need) {
      L.got = this.got;
      L.need = this.need;
      L.html = `${ICON.otoro}<b>${this.got}/${this.need}</b><span class="pat work" style="--p:${(Math.ceil((this.got / Math.max(1, this.need)) * 20) / 20).toFixed(2)}"></span>`;
    }
    return L.html;
  }

  update(dt, t) {
    const g = this.game;
    const R = ECON.kingdom.royal;
    if (this.king) this.king.update(dt, 0, false);
    switch (this.state) {
      case 'off': {
        const stage = ladderStage(g);
        this.t -= dt;
        const giantBusy = stage > 0 && g.giant && g.giant.state !== 'off';
        if (this.t <= 0 && (giantBusy || this.menuShortage(stage) || g.eventBusy('royal'))) this.t = R.retry;
        if (this.t <= 0) {
          this.state = 'come';
          this.k = 0;
          this.setMenu(stage);
          if (!this.menu) this.need = R.wants[Math.min(this.visits, R.wants.length - 1)];
          this.got = 0;
          this.visits++;
          this.sled.visible = true;
          if (this.king) this.king.visible = true;
          this.sled.position.copy(this.from);
          this.sled.rotation.y = 0;
          // 넷째 행차부터는 짧은 배너(제목만): 할 일은 이미 익혔고 상태 딱지·발판 말풍선이 몇 접시인지 말한다
          const sub = this.menu ? `${this.orderText()} · 임금님 발판에 가져와요` : `임금님 발판에 서서 대뱃살 ${this.need}접시를 바쳐요`;
          g.announce('왕실 행차!', sub, 'royal', !this.menu && this.visits >= COMPACT_FROM ? { compact: true } : {});
          g.audio.fanfare();
          g.buzz([25, 30, 25, 30, 40]);
        }
        break;
      }
      case 'come': {
        this.k += dt / R.drive;
        const e = ease.inOutCubic(Math.min(1, this.k));
        this.sled.position.lerpVectors(this.from, this.stop, e);
        this.sled.position.y = DECK_Y + Math.abs(Math.sin(t * 9)) * 0.03 * (1 - e);
        this.sled.rotation.y = Math.atan2(this.stop.x - this.from.x, this.stop.z - this.from.z) - Math.PI / 2;
        if (this.k >= 1) {
          this.state = 'wait';
          this.tLeft = R.stay;
          this.rushing = !this.menu;
          this.kingdom.bar && (this.kingdom.bar.shop.spawnT = 0);
          // 썰매는 카운터 쪽(동쪽)을 본다
          this.sled.rotation.y = 0;
          g.cheer(0.6, 1.4);
        }
        break;
      }
      case 'wait': {
        this.tLeft -= dt;
        _p.copy(this.stop);
        _p.y += 2.9;
        const ratio = Math.max(0, this.tLeft / R.stay);
        g.ui.bubble('royal', _p, `${ICON.crown}${this.menu ? this.padHtml() : `${ICON.otoro}<b>${this.got}/${this.need}</b>`}<span class="pat" style="--p:${(Math.ceil(ratio * 20) / 20).toFixed(2)}"></span>`, this.tLeft < R.almost ? 'order now gourmet late' : 'order now gourmet');
        // 임금님 발판에 서 있으면 카운터에 있던 대뱃살도 하나씩 썰매로 간다(갓 썬 것은 해체대가 serving()을 보고 바로 보낸다).
        // 마지막 접시를 받으면 그 자리에서 만족으로 끝난다(아래 시간 끝과 겹치지 않게 state를 다시 본다)
        const bar = this.kingdom.bar;
        this.pullT -= dt;
        if (this.pullT <= 0 && this.onPad && this.wants()) {
          const k = this.menu && g.player.carry.kinds().find((kind) => this.owed(kind) > 0);
          const dish = k ? g.player.carry.takeKind(k) : (!this.menu || this.owed('otoro') > 0) && bar?.shop.stack.count ? bar.shop.stack.take() : null;
          if (dish) {
            this.pullT = PULL;
            this.receive(dish);
          }
        }
        if (this.state === 'wait' && this.onPad) {
          _p.set(K.royalServe.x, DECK_Y + 2.3, K.royalServe.z);
          g.ui.bubble('royal-serve', _p, this.padHtml(), 'order work');
        }
        if (this.state === 'wait' && this.tLeft <= 0) this.finish(false);
        break;
      }
      case 'leave': {
        this.k += dt / R.drive;
        const e = ease.inOutCubic(Math.min(1, this.k));
        this.sled.position.lerpVectors(this.stop, this.from, e);
        this.sled.rotation.y = Math.atan2(this.from.x - this.stop.x, this.from.z - this.stop.z) - Math.PI / 2;
        if (this.k >= 1) {
          this.sled.visible = false;
          if (this.king) this.king.visible = false;
          this.tray.clear((m) => g.pools.release(m));
          this.state = 'off';
          const [a, b] = this.gap();
          this.t = a + Math.random() * (b - a);
        }
        break;
      }
      default:
        break;
    }
    // 임금님 발판: 오는 동안·기다리는 동안만 보이고, 밟으면 눌린다. 서 있으면 썰매(왕) 쪽을 본다
    const live = this.live;
    if (this.btn.visible !== live) {
      this.btn.visible = live;
      if (live) {
        this.btn.scale.setScalar(BTN_SCALE);
        g.popIn(this.btn);
      }
    }
    if (live) {
      const on = this.onPad;
      pressFootButton(this.btn, on, dt, t);
      if (on) g.player.faceTo(this.stop.x, this.stop.z);
    }
  }

  // full: 다 받았다(왕실 만족). 받은 접시 값(만족이면 payMult배 + 팁)을 카운터 돈다발로
  finish(full) {
    if (this.state !== 'wait') return;
    const g = this.game;
    const R = ECON.kingdom.royal;
    const bar = this.kingdom.bar;
    let total = 0;
    for (const m of this.tray.items) total += g.dishPrice(m);
    if (full) {
      const mult = 1 + FAVOR.payStep * this.kingdom.favor;
      total = this.menu ? g.rateReward(this.menu.base, 1, mult) : total * R.payMult + R.tip;
    }
    const favored = full && this.menu && this.kingdom.gainFavor();
    total = Math.round(total);
    if (total > 0) {
      if (!this.menu) g.emit('sale', 'otoro', total);
      else for (const m of this.tray.items) g.emit('sale', m.userData.kind, total / this.tray.count);
    }
    this.rushing = false;
    if (this.menu) this.lastMiss = !full;
    this.state = 'leave';
    this.k = 0;
    _p.copy(this.stop);
    _p.y += 1.4;
    if (total > 0 && bar) {
      const bills = Math.min(24, Math.max(1, Math.round(total / 2500)));
      const each = Math.floor(total / bills);
      for (let i = 0; i < bills; i++) bar.cash.addBill(i === bills - 1 ? total - each * (bills - 1) : each, _p, i * 0.05, false, !!this.menu);
      g.addRevenue(total);
      g.stats.royalRevenue += total;
    }
    _p.y += 1.2;
    if (full) {
      const key = this.menu ? `royals${this.stage}` : 'royals';
      const got = ++g.stats[key];
      const need = this.menu ? g.needsOf(STAGES[this.stage - 1].finale).royals : g.needGoal('royals');
      g.ui.floatText(_p, `+$${total.toLocaleString('en-US')} 왕실 만족!`, 'money tip big');
      // 금액 뒤에는 조사를 붙이지 않는다('$45,600'은 '달러'로도 숫자로도 읽혀 을·를이 하나로 안 맞는다)
      const progress = need > 0 && got <= need ? `${this.menu ? '왕실 행차' : '왕관까지'} ${got}/${need}` : `임금님이 $${total.toLocaleString('en-US')} 줬어요`;
      if (favored) g.ui.toast(`왕실 총애 Lv.${this.kingdom.favor}`, `섬이 더 화려해졌어요 · ${progress}`, 'royal');
      else g.ui.toast('왕실 만족!', progress, 'royal');
      g.audio.orderDone();
      g.cheer(1, 2.2);
      g.buzz([30, 40, 30]);
    } else {
      g.stats.royalsMissed++;
      if (total > 0) g.ui.floatText(_p, `+$${total.toLocaleString('en-US')}`, 'money');
      g.missCue(this.stop.x, this.stop.z);
      g.ui.toast('임금님이 돌아갔어요', `${this.got}/${this.need}접시 · 다음 행차를 기다려요`, 'warn');
    }
  }

  statusText() {
    if (this.state === 'come') return '왕실 행차가 와요';
    if (this.state === 'wait') return `왕실 행차 ${this.got}/${this.need} · ${clock(this.tLeft)}`;
    return null;
  }

  // 끝나지 않은 행차(오는 중·기다리는 중): 썰매의 접시는 아직 값을 안 치렀다(Kingdom.serialize가 카운터로 접는다)
  get live() {
    return this.state === 'come' || this.state === 'wait';
  }

  // 다음 행차까지 남은 초와 지난 행차 수. 끝나지 않은 행차(오는 중·기다리는 중)나 돌아가는 중에 저장하면 그 행차는 놓친 것으로 세고
  // (visits 그대로) 다음 행차는 간격의 긴 끝 뒤에 온다. 받은 접시는 카운터로 접는다(Kingdom.serialize).
  serialize() {
    const t = this.state === 'off' ? Math.max(0, Math.round(this.t * 10) / 10) : this.gap()[1];
    const open = this.menu && this.live ? {
      stage: this.stage,
      perDish: Object.values(this.menu.dishes)[0],
      state: this.state,
      k: this.k,
      left: this.tLeft,
      tray: this.tray.items.map((m) => [m.userData.kind, m.userData.gold ? 1 : 0]),
    } : null;
    return { t, visits: this.visits, ...(this.lastMiss ? { missed: true } : {}), ...(open ? { open } : {}) };
  }

  // 대관식 조건이 남은 판은 다음 행차가 짧은 간격(everyPre)의 끝 값보다 늦지 않다(그 간격이 없던 때의 저장도 맞춘다)
  restore(d) {
    const R = ECON.kingdom.royal;
    const late = this.game.unlocked.has('partygate');
    this.lastMiss = late && d?.missed === true;
    const [a, b] = R.resumeClamp;
    const limit = this.gap()[1];
    const v = d && typeof d === 'object' ? finiteNum(d.t) : NaN;
    this.t = Number.isFinite(v) ? Math.min(late ? limit : Math.min(b, limit), Math.max(a, v)) : R.resumeIn;
    const n = d && typeof d === 'object' ? Math.floor(finiteNum(d.visits)) : NaN;
    this.visits = Number.isFinite(n) ? Math.max(0, Math.min(99, n)) : 0;
    const o = d?.open;
    const g = this.game;
    if (!o || !Number.isInteger(o.stage) || !ECON.kingdom.royalMenus[o.stage] || o.stage > ladderStage(g) || !['come', 'wait'].includes(o.state)) return;
    this.setMenu(o.stage, o.perDish === undefined || o.perDish === 8);
    this.state = o.state;
    this.k = Math.max(0, Math.min(1, finiteNum(o.k) || 0));
    this.tLeft = Math.max(0, Math.min(R.stay, finiteNum(o.left) || 0));
    this.sled.visible = true;
    this.sled.position.copy(this.state === 'wait' ? this.stop : this.from);
    if (this.king) this.king.visible = true;
    for (const [kind, gold] of asList(o.tray).filter(Array.isArray).slice(0, this.need)) {
      if (!(this.owed(kind) > 0)) continue;
      const m = quiet(() => g.pools.item(kind, gold === 1));
      g.scene.add(m);
      if (this.got + 1 >= this.need) {
        const dst = kind === 'otoro' ? this.kingdom.bar?.shop.stack : null;
        (dst || g.player.carry).add(m, { instant: true });
        break;
      }
      this.tray.add(m, { instant: true });
      this.remaining[kind]--;
      this.got++;
    }
  }
}

// ───────────── 왕국 ─────────────
export class Kingdom {
  // rise: 섬이 바다에서 다 솟기까지 남은 초(world.raiseIsland). animate면 그 뒤에 다리 → 마루 → 울타리 → 궁전 터·깃발이 차례로 선다
  // (걸을 곳·장애물은 바로 생긴다: 문 패드 '참치 왕국'(시장 동쪽 끝)에서 섬까지는 걸어서 그보다 오래 걸린다). 불러온 판(animate 아님)은 다 바로 선다
  constructor(game, animate, rise = 0) {
    const g = game;
    this.game = g;
    this.banners = [];
    this.favor = 0;
    this.favorDecor = null;
    const later = (sec, fn) => (animate ? g.after(rise + sec, fn) : fn());
    // 숨겨 둔 것을 차례가 오면 보이며 튀어나오게(pop: popIn, 아니면 riseIn)
    const reveal = (obj, sec, pop, dur) => {
      if (!animate) return;
      obj.visible = false;
      later(sec, () => {
        obj.visible = true;
        if (pop) g.popIn(obj, dur);
        else g.riseIn(obj, dur);
      });
    };
    // 다리: 캠프 서쪽 울타리 → 섬 동쪽 끝
    this.bridge = makeDeck(K.bridge, { along: 'x', seed: 7, postDown: 2.6 });
    g.scene.add(this.bridge);
    reveal(this.bridge, 0, false, 0.6);
    // 다리 얼음길(위에서는 ECON.kingdom.bridgeSpeed배 빨리: game.laneMult). 그리기만 하는 것이라 quiet 안에서
    this.lane = quiet(() => makeIceLane(K.bridge));
    g.scene.add(this.lane);
    reveal(this.lane, 0.3, false, 0.6);
    g.walkRects.push(rect(K.floor), rect(K.bridge));
    // 다리 어귀의 소품(통 둘·생선 상자)은 다리가 놓일 때 치운다
    later(0, () => g.decor.removeW(animate));
    // 섬 마루, 섬 울타리(캠프 서쪽 울타리의 다리 어귀 토막도 그때 걷는다). 울타리는 바로 지어 숨겨 둔다(그사이 산 그물·가두리가 제 토막을 걷게)
    this.floor = null;
    later(0.35, () => (this.floor = g.camp.addArea('island', K.floor, animate, null, 'kingdom')));
    g.camp.kingdomFences(animate, animate ? rise + 0.7 : 0);
    g.clearProps(g.world.kingdom, animate);
    // 궁전 터: 성문(문 앞에서 손님이 나온다)과 그 뒤 얼음 덩어리. 터 전체는 막힌 곳이다
    const P = K.palace;
    this.site = new THREE.Group();
    const gate = makeIceGate();
    gate.position.set(P.door[0], DECK_Y, P.z1 - 0.2);
    this.site.add(gate);
    for (const [x, z, s, r] of [[-37.1, -6.9, 1.2, 0.4], [-35.0, -7.1, 0.9, 1.3], [-36.2, -5.6, 1.4, 2.1], [-34.8, -5.2, 0.8, 0.7]]) {
      const b = iceBlock(s);
      b.position.set(x, DECK_Y, z);
      b.rotation.y = r;
      this.site.add(b);
    }
    g.scene.add(this.site);
    reveal(this.site, 1.0, true, 0.7);
    g.obstacles.push({ x0: P.x0, x1: P.x1, z0: P.z0, z1: P.z1 });
    this.palace = null;
    // 섬 어귀 깃발 둘(다리 서쪽 끝 양옆)
    const flag = (text, x, z, opts) => {
      const b = makeShopBanner(text, opts);
      b.position.set(x, DECK_Y, z);
      b.rotation.y = CAMERA.yaw;
      g.scene.add(b);
      reveal(b, 0.5, true, 0.7);
      this.banners.push(b);
      g.obstacles.push({ x, z, r: 0.12 });
      return b;
    };
    flag('왕국', K.floor.x1 - 0.35, K.bridge.z0 - 0.35, { bg: '#5a2d82', edge: '#f6c344' });
    flag('참치', K.floor.x1 - 0.35, K.bridge.z1 + 0.35, { bg: '#d9564c' });
    this.net = null;
    this.pens = [null, null];
    this.bar = null;
    this.feeder = null;
    this.royal = null;
    this.boat = null;
    this.goldPen = false;
    this.playerCrown = null;
    this.rackFrame = null;
    this.t = 0;
    this.waitLine = { got: -1, need: -1, sec: -1, text: '' };
  }

  // ── 해금 ──
  addSardine(animate) {
    if (this.net) return;
    const g = this.game;
    const S = K.sardine;
    g.camp.openGap(S.machine[0] - 1.9, S.machine[0] + 1.9, K.floor.z0 - 0.2, K.floor.z0 + 0.2, animate);
    this.net = new SardineNet(g, animate);
    if (this.boat) this.net.auto = true;
  }

  addPen(i, animate) {
    if (this.pens[i]) return;
    this.buildRack(animate);
    this.pens[i] = new Pen(this.game, this, i, animate);
  }

  // 받침 틀: 두 레일이 끝나는 가로대와 기둥 둘(해체대 남쪽 끝). 가두리를 처음 살 때 세운다: 레일 끝이 허공에 뜨지 않게.
  // 매달린 참다랑어가 지나가는 사람과 겹치지 않게 받침 자리는 막는다
  buildRack(animate) {
    if (this.rackFrame) return;
    const g = this.game;
    const r0 = K.rack[0];
    const r1 = K.rack[1];
    const fr = new THREE.Group();
    for (const [x, z] of [[r0[0] - 0.45, r0[1]], [r1[0] + 0.45, r1[1]]]) {
      const post = makeRailPost(RAIL_Y - DECK_Y + 0.15);
      post.position.set(x, DECK_Y, z);
      fr.add(post);
      g.obstacles.push({ x, z, r: 0.18 });
    }
    fr.add(makeRailBeam(new THREE.Vector3(r0[0] - 0.45, RAIL_Y + 0.12, r0[1]), new THREE.Vector3(r1[0] + 0.45, RAIL_Y + 0.12, r1[1]), 0.065));
    g.scene.add(fr);
    if (animate) g.popIn(fr);
    this.rackFrame = fr;
    for (const [x, z] of [r0, r1]) g.obstacles.push({ x, z, r: 0.32 });
    g.ejectFromObstacles(g.player);
  }

  addOmakase(animate) {
    if (this.bar) return;
    this.bar = new OmakaseBar(this.game, this, animate);
  }

  hireCutter(animate) {
    if (this.bar && !this.bar.cutterHired) this.bar.hireCutter(animate);
  }

  addFeeder(animate) {
    const g = this.game;
    if (this.feeder || !this.net) return;
    const box = this.net.tub;
    const pad = g.padPos('feeder');
    this.feeder = new Helper(g, {
      start: animate ? pad : K.sardine.boxStand,
      source: box.source,
      sink: (this.pens[0] || this.pens[1]).sink,
      label: 'feeder',
      scarf: '#4f9bd6',
      carry: ECON.kingdom.feeder.carry,
      speed: ECON.kingdom.feeder.speed,
      // 일을 고른다: 먹이 칸이 더 빈 가두리로, 한 짐의 2/3 이상 비었을 때만 간다(덜 빈 칸 앞에서 한 짐을 들고 서 있지 않게)
      plan: () => {
        if (!box.stack.count) return null;
        let best = null;
        let room = Math.ceil((ECON.kingdom.feeder.carry * 2) / 3) - 1;
        for (const pen of this.pens) {
          if (!pen) continue;
          const r = pen.tray.capacity - pen.tray.count;
          if (r > room) {
            room = r;
            best = pen;
          }
        }
        return best ? { source: box.source, sink: best.sink } : null;
      },
      rest: [K.sardine.boxStand[0] - 0.3, K.sardine.boxStand[1] + 1.4],
    });
  }

  buildPalace(animate) {
    const g = this.game;
    if (this.palace) return;
    const P = K.palace;
    const site = this.site;
    if (animate) g.tweens.animate(0.4, (k) => site.scale.setScalar(Math.max(0.01, 1 - k)), { onDone: () => site.removeFromParent() });
    else site.removeFromParent();
    this.palace = makeIcePalace(P.x1 - P.x0, P.z1 - P.z0);
    this.palace.position.set((P.x0 + P.x1) / 2, DECK_Y, (P.z0 + P.z1) / 2);
    g.scene.add(this.palace);
    if (animate) {
      g.riseIn(this.palace, 1.0);
      for (let i = 0; i < 6; i++) g.after(0.15 * i, () => g.splash(P.x0 + Math.random() * (P.x1 - P.x0), P.z1 + 0.3, 1.0));
    }
  }

  addRoyal(animate) {
    if (this.royal) return;
    this.royal = new RoyalDirector(this.game, this, animate);
  }

  gainFavor() {
    if (!this.game.unlocked.has('partygate') || this.favor >= FAVOR_CAP) return false;
    this.favor++;
    this.drawFavor();
    return true;
  }

  drawFavor() {
    const old = this.favorDecor;
    if (old) {
      old.removeFromParent();
      for (const mat of old.userData.ownedMaterials) mat.dispose();
      old.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
      });
    }
    this.favorDecor = null;
    if (!this.favor) return;
    this.favorDecor = quiet(() => {
      const root = new THREE.Group();
      root.position.y = DECK_Y;
      const sets = K.favorDecor.slice(0, this.favor);
      const crowns = sets.flatMap((s) => s.crowns || []);
      const lanterns = sets.flatMap((s) => s.lanterns || []);
      const flags = sets.flatMap((s) => s.flags || []);
      // 종류마다 묶어서 총애가 높아져도 그리기 횟수를 늘리지 않는다.
      if (crowns.length) root.add(makeCrownFlags(crowns, 3.1));
      if (lanterns.length) {
        const lamps = makeLanternRuns(lanterns, 2.9);
        lamps.userData.lit.emissiveIntensity = 0.23;
        root.add(lamps);
      }
      root.userData.ownedMaterials = [];
      root.traverse((o) => { if (o.isMesh) root.userData.ownedMaterials.push(o.material); });
      if (flags.length) root.add(makeFlagLine(flags, { y: 2.85, size: 0.38, gap: 0.55, poles: true, local: true, knobs: true }).root);
      root.userData.sets = sets.length;
      root.traverse((o) => {
        if (o.isMesh) o.castShadow = o.receiveShadow = false;
      });
      return root;
    });
    this.game.scene.add(this.favorDecor);
  }

  addBoat(animate) {
    const g = this.game;
    if (this.boat) return;
    this.boat = makeSardineBoat();
    const [mx, mz] = K.sardine.machine;
    this.boat.position.set(mx - 3.2, 0, mz - 4.4);
    this.boat.rotation.y = 0.3;
    g.scene.add(this.boat);
    if (animate) g.popIn(this.boat, 0.7);
    if (this.net) this.net.auto = true;
  }

  setGoldPen(animate) {
    this.goldPen = true;
    for (const pen of this.pens) if (pen) setPenGold(pen.model);
    void animate;
  }

  // 대관식을 열면 플레이어가 왕관을 쓰고 참치 왕이 된다.
  crown(animate) {
    this.crownPlayer(animate);
  }

  // 플레이어 왕관: 왕의 것과 같은 모양을 크게(폰에서도 왕관으로 읽히게. 그리기만 하는 것이라 quiet 안에서 짓는다). 대관식을 연 판은
  // 불러와도 쓴 채로 선다(해금을 다시 세울 때 crown이 다시 불린다)
  crownPlayer(animate) {
    if (this.playerCrown) return;
    const g = this.game;
    const c = quiet(() => crownMesh(CROWN_R, CROWN_H));
    // 부품을 재질·그림자별 덩어리로 합친다(대관식 뒤 늘 그려지므로)
    aside(() => mergeStatic(c, undefined, { exact: true }));
    g.player.avatar.root.add(c);
    this.playerCrown = c;
    this.followCrown();
    if (animate) g.popIn(c, 0.8);
  }

  // 왕관이 머리를 따라간다: 아바타 셰이더(art/survivor.js computePose)의 머리·몸 자세를 같은 값·같은 차례로 건다
  // (computePose를 고치면 여기도 맞춘다). 앞으로 기우는 것만 따르면 걸을 때 머리가 테 안에서 옆으로 흔들려 보인다.
  followCrown() {
    const c = this.playerCrown;
    if (!c) return;
    const a = this.game.player.avatar;
    const cl = (v) => Math.min(1, Math.max(0, v));
    const walk = cl(a.walk);
    const run = cl(a.walk - 1);
    const lift = cl(a.carryW - 1);
    const carry = cl(a.carryW) * (1 - lift);
    const cheer = a.cheerW * (1 - lift);
    const t = a.t;
    const sw = Math.sin(a.phase);
    const nod = Math.sin(t * 1.7) * 0.035 + cheer * Math.sin(t * 10) * 0.07 - carry * 0.05 + lift * 0.06;
    const lean = a.lean + 0.13 * run + 0.045 * walk - 0.04 * carry;
    const bob = Math.abs(sw) * (0.026 * walk + 0.018 * run) + cheer * Math.max(0, Math.sin(t * 10)) * 0.05 + Math.sin(t * 2.4) * 0.0035;
    // 머리: 목을 축으로(rX 끄덕임 · rZ 갸웃 · rY 도리)
    _crHead.setFromEuler(_crE.set(nod, sw * 0.05 * walk, Math.sin(t * 1.1) * 0.03));
    _crV.set(0, CROWN_Y - NECK_Y, 0).applyQuaternion(_crHead);
    _crV.y += NECK_Y - HIP_Y;
    // 몸: 엉덩이를 축으로(rX 앞으로 기울기 · rZ 뒤뚱)
    _crBody.setFromEuler(_crE.set(lean, 0, sw * 0.035 * walk));
    _crV.applyQuaternion(_crBody);
    c.position.set(_crV.x * a.size, (_crV.y + HIP_Y + bob) * a.size, _crV.z * a.size);
    c.quaternion.multiplyQuaternions(_crBody, _crHead);
  }

  // 먹이 칸 빈자리(가두리를 다 합쳐서): 플레이어가 정어리 상자에서 들 수 있는 만큼(SardineBox)
  feedRoom() {
    let n = 0;
    for (const p of this.pens) if (p) n += p.tray.capacity - p.tray.count;
    return Math.max(0, n);
  }

  // 왕실 행차 동안 해체 발판에 서야 하나: 장인 전이고 해체대에 참다랑어가 있으면(직접 썬 접시가 바로 왕에게 간다)
  serveAtBlock() {
    const B = this.bar;
    return !this.royal?.menu && !!B && !B.cutterHired && !!B.onBoard;
  }

  // 왕실 행차 동안 설 곳 [x, z]: 해체 발판(serveAtBlock) 또는 임금님 발판(갓 썬 것과 카운터의 대뱃살이 왕에게 간다)
  serveSpot() {
    return this.serveAtBlock() ? CUT_AT : SERVE_AT;
  }

  // 귀족 손님 간격·접시 수(왕실 행차 동안은 몰려오고, 얼음 궁전을 사면 더 자주)
  customerCfg() {
    const E = ECON.kingdom;
    if (this.royal && this.royal.rushing) return E.royal.rush;
    if (!this.palace) return E.customer;
    if (!this.palaceCfg || this.palaceCfg.base !== E.customer) this.palaceCfg = { base: E.customer, interval: E.customer.interval.map((v) => v * E.palaceMult), want: E.customer.want };
    return this.palaceCfg;
  }

  cashPiles() {
    return this.bar ? [this.bar.cash] : [];
  }

  update(dt, t) {
    this.t += dt;
    for (const b of this.banners) b.userData.sway(t);
    if (this.net) this.net.update(dt, t);
    for (const pen of this.pens) if (pen) pen.update(dt, t);
    if (this.bar) this.bar.update(dt, t);
    if (this.feeder) this.feeder.update(dt, t);
    if (this.royal) this.royal.update(dt, t);
    if (this.boat) {
      this.boat.position.y = Math.sin(t * 1.3) * 0.05;
      this.boat.rotation.z = Math.sin(t * 0.9) * 0.04;
    }
    this.followCrown();
    // 다리 얼음길을 처음 밟으면 한 번 알린다(실제로 뜰 때 적는다)
    const g = this.game;
    if (g.tut >= 4 && !g.firsts.has('lane') && g.laneMult(g.player.x, g.player.z) > 1) g.notifyOnce('lane', '다리 얼음길!', '다리 위에서는 더 빨리 달려요');
  }

  idle(t) {
    for (const b of this.banners) b.userData.sway(t);
    this.followCrown();
  }

  redrawSigns() {
    for (const b of this.banners) b.userData.redraw();
    if (this.bar) this.bar.redraw();
  }

  // 대관식 조건 안내: { at, text } 또는 null. n: 대관식 조건 묶음
  needsTarget(n) {
    const g = this.game;
    const st = g.stats;
    // 왕실 행차가 오는 동안·기다리는 동안은 바치러 간다(그 자리에 서 있어야 왕이 받는다)
    if (n.royals && st.royals < n.royals && this.royal && this.royal.live) {
      return this.serveAtBlock() ? { at: CUT_AT, text: '임금님이 기다려요 · 해체 발판에 서요' } : { at: SERVE_AT, text: '임금님이 기다려요 · 임금님 발판에 서요' };
    }
    if (n.otoro && st.otoro < n.otoro) {
      if (this.bar && !this.bar.cutterHired && this.bar.onBoard && this.bar.canPlate()) return { at: CUT_AT, text: '해체 발판에 서서 대뱃살을 썰어요' };
      const feed = this.feedSpot();
      if (feed) return feed;
    }
    return null;
  }

  // 정어리 나르기 안내: 손에 정어리가 있으면 가장 빈 먹이 칸, 없으면 상자(상자가 비었으면 그물 발판)
  feedSpot() {
    const g = this.game;
    if (this.feeder) return null;
    const c = g.player.carry;
    const pens = this.pens.filter(Boolean);
    if (!pens.length || !this.net) return null;
    const hungry = pens.filter((p) => p.tray.count < 4 && !p.growing && p.ripe.length < ECON.kingdom.ripeMax);
    if (!hungry.length) return null;
    if (c.countOf('sardine') > 0) return { at: hungry[0].cfg.stand, text: '정어리를 가두리 먹이 칸에 놓아요' };
    if (this.net.tub.count >= 4) return { at: K.sardine.boxStand, text: '정어리 상자에서 정어리를 들어요' };
    if (!this.boat) return { at: K.sardine.button, text: '그물 발판에 서서 정어리를 잡아요' };
    return null;
  }

  // 왕실 행차를 기다리는 줄('왕실 행차 1:30 뒤 · 왕관까지 1/3': 그 수가 무엇의 몫인지 왕실 만족 알림과 같은 말로)
  waitText(got, need) {
    const R = this.royal;
    if (!R || R.state !== 'off') return null;
    const sec = Math.ceil(R.t);
    const W = this.waitLine;
    if (W.got !== got || W.need !== need || W.sec !== sec) {
      W.got = got;
      W.need = need;
      W.sec = sec;
      W.text = `왕실 행차 ${clock(R.t)} 뒤 · 왕관까지 ${got}/${need}`;
    }
    return W.text;
  }

  serialize() {
    const E = ECON.kingdom;
    // 나르는 중인 정어리(먹이 일꾼 품, 던져서 끌어오는 그물 속)는 상자로 접는다. 운반 중인 정어리를 잃지 않게 상한 위로 되돌린 몫 + 일꾼 한 짐까지 받는다.
    const inNet = this.net ? this.net.caught.length : 0;
    const box = this.net ? this.net.tub.count + (this.feeder ? this.feeder.carry.count : 0) + inNet : 0;
    return {
      box: Math.min(E.boxCap + BOX_BACK + E.feeder.carry, box),
      // 그물 속에서 접은 수: 쏟을 때 세던 '잡은 정어리'(stats.sardines)에 불러올 때 더한다
      net: inNet,
      pens: this.pens.map((p) => (p ? p.serialize() : null)),
      // 끝나지 않은 행차의 썰매 접시는 카운터로 접는다(그 행차는 놓친 것으로 세고 다음 행차는 간격의 가장 긴 값 뒤에 온다). 돌아가는 썰매의 접시는
      // 이미 값을 치러 돈다발에 들어 있다: 접으면 같은 접시를 두 번 판다
      bar: this.bar ? this.bar.serialize(this.royal && this.royal.live && !this.royal.menu ? this.royal.tray.goldFlags() : []) : null,
      royal: this.royal ? this.royal.serialize() : null,
      ...(this.favor ? { favor: this.favor } : {}),
    };
  }

  restore(d) {
    if (!d || typeof d !== 'object') return;
    const g = this.game;
    if (this.net) {
      const E = ECON.kingdom;
      // 상한 위 몫도 그대로 쌓는다(2 × 2 칸이 층층이 더 올라갈 뿐이다). 그물은 상자에 자리가 날 때까지 던지지 않는다
      const n = Math.max(0, Math.min(E.boxCap + BOX_BACK + E.feeder.carry, Math.floor(finiteNum(d.box)) || 0));
      for (let i = 0; i < n; i++) {
        const m = g.pools.sardine();
        g.scene.add(m);
        this.net.tub.stack.add(m, { instant: true });
      }
      g.stats.sardines += Math.max(0, Math.min(E.catch, Math.floor(finiteNum(d.net)) || 0));
    }
    const pens = asList(d.pens);
    this.pens.forEach((p, i) => p && p.restore(pens[i]));
    // 왕실 썰매에 실려 있던 접시는 serialize가 카운터 몫으로 접어 두었다
    if (this.bar) this.bar.restore(d.bar);
    if (this.royal) this.royal.restore(d.royal);
    if (g.unlocked.has('partygate')) {
      this.favor = Math.max(0, Math.min(FAVOR_CAP, Math.floor(finiteNum(d.favor)) || 0));
      this.drawFavor();
    }
  }
}
