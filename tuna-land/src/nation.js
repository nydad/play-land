// 5단계 「참치 나라」 모듈(game.mods.nation, 설정 NATION·ECON_NATION).
// 이야기: 바다 건너 마을들이 참치 왕국에 들어와 참치 나라가 된다. 참치 왕(플레이어)이 부두 어귀에 나라 깃발을 올리고, 시장은 참치 마을,
// 항구는 나라 항구, 다리 남쪽 바다 위에는 고래 부두가 선다. 섬에서 온 임금님은 '섬 임금님'으로 부른다.
//   nationgate 문: 나라 깃발(시장 지붕·부두 어귀 깃대) · 새 부두 · 제자리의 왕관 등대 · 포장대 → 통조림 공장(harbor.js setCannery) ·
//              수출선(화물선)은 물러난다(대 있던 배만 마저 싣고 떠난다) · 고래 부두(천막·고기 깔판·고래 화덕과 발판) · 첫 배가 3번 줄 레일에 참치를 건다.
//              첫 고래 대기 시간은 ECON.whale.firstDelay를 기준으로 잡는다. 고래를 잡으면 고래고기를 받는다.
//   (사슬 ①) 3번 더미 → 통조림 공장 → 참치캔 → 선반 → 손님 배 A 싣는 칸(옛 화물선 싣는 칸)
//   (사슬 ②) 대왕 고래를 잡으면 고래고기 meat덩이가 천막에서 고기 깔판에 쌓인다 → 화덕 넣는 칸(고기 1 → 고래 스테이크 1, 발판) →
//            꺼내는 칸 → 손님 배 B · ㄷ 동쪽 막대(파티 모듈의 받는 곳, 고래 수레) · 6단계(setCartTarget)
//   fleet      바다 건너 손님 배(src/stagekit.js EventDirector): 5단계의 하나뿐인 배 주문. 배 A 참치캔 · 배 B 고래 스테이크 · 배 C 모둠, 싣는 칸도 따로(음식 깃발).
//              온 배를 다 채우면 payMult배 + tip, 못 채우면 실은 만큼 제값이다.
//   whalecook  화덕 요리사(발판 대신) · whalecart 고래 수레(꺼내는 칸 → ㄷ) · whalewinch 고래 감개(whale.js, 고기 rope배) · whalewatch 고래 망루(고래 간격).
//   nationday  참치 나라의 날(끝): 배마다 만선기, 뱃고동 합창, 등대 금빛
// 끝 꾸밈(끝 패드 25·50·75%): 만선기 → 마을 깃발(시장 둘레 깃발 줄) → 등대 금빛
// 금빛 물결은 5단계부터 '참치 떼'(tide.js가 글·색을 바꾸고, 여기서 큰 그물이 더 뜬다: game.on('netCatch'))
// mods.nation에 고기 더미·화덕 칸·꺼내는 칸·수레 품(꺼내는 칸으로 접는다)을 저장한다. 손님 배는 다음에 오기까지 남은 시간을 저장한다.
// 그림만 짓는 것은 quiet 안에서(fx.js): 1~4단계 난수 차례를 밀지 않게. 생김새의 흔들림은 따로 도는 난수(vr)로
import * as THREE from 'three';
import { registerStage, StageModule, stageIds, stageByKey, DOOR_TEACH } from './stages.js';
import { EventDirector, EVENT_NAME } from './stagekit.js';
import { registerKindArt } from './pools.js';
import { DECK_Y, ECON, CAMERA, HARBOR, MARKET, KINGDOM, inZone, finiteNum, asList } from './config.js';
import { NATION, ECON_NATION, NATION_NEEDS, TEXT_NATION } from './config/stage5.js';
import { Stack, layouts } from './stack.js';
import { Lane } from './lane.js';
import { Helper } from './helpers.js';
import { NavGrid } from './navgrid.js';
import { CashPile } from './cash.js';
import { makeTuna } from './art/tunaProxy.js';
import { makeDeck } from './art/kingdom.js';
import { makeShopBanner } from './art/market.js';
import { makeFootButton, pressFootButton } from './art/machines.js';
import {
  FlagSet,
  makePier,
  makeCrownLighthouse,
  makeFleetBoat,
  makeFlagship,
  makeBunting,
  makeWhaleTent,
  makeMeatPallet,
  makeWhaleOven,
  makeWhaleTower,
  makeWhaleCart,
  makeTownSign,
  townLook,
  canboxAssets,
  whalemeatAssets,
  whalesteakAssets,
  styleWhalesteak,
  NATION_ICONS,
  NATION_SVG,
} from './art/nation.js';
import { ease, quiet, boundsOf } from './fx.js';
import { ICON, workBar } from './ui.js';
import { money } from './money.js';
import { DECAL, registerIcon } from './textures.js';
import { clock } from './tide.js';
import { withObj, withSubj } from './josa.js';
import './css/nation.css';

const N = NATION;
const E = ECON_NATION;
const STEAK_RETURN_CAP = E.grill.outCap + ECON.kingdom.carryBag4;
const inCubic = (k) => k * k * k;
const rect = (r) => [r.x0, r.x1, r.z0, r.z1];
const at = ([x, z], why, hint) => ({ x, z, why, hint });
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _a = [0, 0];
const _d = [0, 0];
const NO_PILES = Object.freeze([]);
// 손님 배가 댄 순간 폰 세로 화면이 배 셋을 훑는 길이(초)와 과녁을 배 칸보다 얼마나 남쪽에 두나(m)
const LOOK = { dur: 4.2, dz: 1.4 };
// 화면에 쓰는 물건 이름(canbox는 늘 '참치캔'으로 부른다)
const KIND_NAME = { canbox: '참치캔', whalemeat: '고래고기', whalesteak: '고래 스테이크', kimbap: '김밥', moduum: '모둠' };
// 손님 배가 바라는 물건 차례(배 A·B·C 차례와 같다)
const ORDER_KINDS = N.fleetKinds;
const SHIP_NAME = ['배 A', '배 B', '배 C'];
// 배 이름 + 은/는(A·B·C는 모두 모음으로 끝나게 읽힌다: 에이·비·씨)
const SHIP_TOPIC = ['배 A는', '배 B는', '배 C는'];
const SHIP_SUBJ = ['배 A가', '배 B가', '배 C가'];
// 끝 자리 꾸밈이 설 때의 꽃가루
const FX_DECOR = { count: 26, colors: ['#ffd261', '#2f62b8', '#ffffff', '#d9564c', '#bfe6ff'], speed: 2.2, up: 2.8, size: 0.08, life: 0.9 };
const FX_MEAT = { count: 10, colors: ['#ffffff', '#ffd9c9', '#cdeffa'], speed: 1.6, up: 2.0, size: 0.07, life: 0.6 };
const FX_STEAM = { count: 6, colors: ['#ffffff', '#f2f5fa', '#e9eef6'], speed: 0.35, up: 0.8, gravity: 1.4, drag: 1.8, size: 0.085, sizeVar: 0.7, life: 1.0, spread: 1.6 };
const BTN_SCALE = 0.55;

// 생김새만 흔드는 난수(게임 난수 차례와 따로)
let vs = 0x7a3c1e5d;
const vr = () => {
  vs = (Math.imul(vs, 1664525) + 1013904223) >>> 0;
  return vs / 4294967296;
};

// 패드 그림과 말풍선 그림을 등록한다(불러올 때 한 번)
for (const [name, draw] of Object.entries(NATION_ICONS)) registerIcon(name, draw);
Object.assign(ICON, NATION_SVG);

// 4점 베지어(배 뱃길). 새 배열을 만들지 않고 out에 쓴다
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
// 배를 (x, z)에 놓고 이물(로컬 -x)이 (dx, dz) 쪽을 보게 한다. 물 위에서 살짝 출렁인다
function placeShip(root, x, z, dx, dz, t, bob = 0.035) {
  root.position.set(x, Math.sin(t * 1.3 + x) * bob, z);
  root.rotation.set(Math.sin(t * 0.9 + z) * 0.012, Math.atan2(dz, -dx), Math.sin(t * 1.1 + 1) * 0.01);
}

// 새 물건 그림(src/pools.js KINDS6 층은 처음 꺼낼 때 짓는다: 그 전에 건다). 황금 고래 스테이크는 금빛 접시 기하로 바꿔 끼운다(goldSteak)
registerKindArt('canbox', () => canboxAssets());
registerKindArt('whalemeat', () => whalemeatAssets());
registerKindArt('whalesteak', () => whalesteakAssets());
function goldSteak(g) {
  g.pools.ensureKind('whalesteak');
  const L = g.pools.layers.gwhalesteak;
  const S = whalesteakAssets();
  if (L && L.mesh.geometry !== S.goldGeo) {
    L.mesh.geometry = S.goldGeo;
    L.sphere = boundsOf(S.goldGeo);
  }
}

// 그 종류를 지금 판에서 만들 수 있나(주문에 넣는다): 참치캔·고래 스테이크는 늘, 4단계 모둠은 모둠 접시대를 산 판에서 모둠을 집는 곳이
// 있을 때만(game.sources). 없는 물건을 바라는 배는 영영 못 채운다
const MADE_BY = { moduum: 'platter' };
const kindOn = (g, k) => !MADE_BY[k] || (g.unlocked.has(MADE_BY[k]) && g.sources.some((s) => (s.kind || (s.stack && s.stack.kind)) === k));

// ───────────── 고래 부두: 고기 더미 ─────────────
// 천막 남쪽 나무 깔판에 네모 고기 상자가 쌓인다(3 × 3 탑). 깔판이 차면 남는 고기는 천막 안에 기다리다(backlog) 자리가 나는 대로 나온다
class MeatHeap {
  constructor(game, nation, animate) {
    const g = game;
    this.game = g;
    this.tent = makeWhaleTent(1.3, 1.8);
    this.tent.position.set(N.tent[0], DECK_Y, N.tent[1]);
    g.obstacles.push({ x0: N.tent[0] - 0.7, x1: N.tent[0] + 0.7, z0: N.tent[1] - 0.95, z1: N.tent[1] + 0.95 });
    const pal = makeMeatPallet(1.4, 1.15);
    pal.root.position.set(N.heap[0], DECK_Y, N.heap[1]);
    g.scene.add(this.tent, pal.root);
    this.pal = pal;
    g.obstacles.push({ ...N.heapBody });
    this.stack = new Stack(g, pal.anchor, layouts.grid(3, 3, 0.42, 0.34, 0.17, 0.06, CAMERA.yaw), E.whaleMeat.heapCap);
    this.backlog = 0;
    this.decal = g.zoneDecal(N.heapZone, DECAL.out, animate);
    // 꺼내기와 되돌리기는 서로 배타: 화덕 넣는 칸에 들어갈 만큼만 집히고, 더 들었으면 남는 고기를 깔판에 되돌린다(깔판이 차면 천막 안으로)
    const carried = () => g.carryCount('whalemeat');
    const want = () => (nation.oven ? nation.oven.in.space() : 0);
    this.source = { kind: 'whalemeat', zone: N.heapZone, stack: this.stack, stand: N.heapStand, canTake: () => carried() < want(), hold: '화덕이 꽉 찼어요', flag: 'whalemeat', flagAt: N.flagMeat };
    this.back = {
      kind: 'whalemeat',
      zone: N.heapZone,
      stand: N.heapStand,
      accepts: (k) => k === 'whalemeat',
      canAccept: (k = 'whalemeat') => k === 'whalemeat' && carried() > want(),
      push: (m) => {
        if (this.stack.full) {
          g.pools.release(m);
          this.backlog++;
        } else this.stack.add(m, { dur: 0.3, arc: 0.7 });
      },
    };
    g.sources.push(this.source);
    g.sinks.push(this.back);
    this.t = 0;
    if (animate) {
      g.popIn(this.tent, 0.7);
      g.popIn(pal.root, 0.6);
    }
  }

  get count() {
    return this.stack.count + this.backlog;
  }

  // 고기 n덩이가 from(월드)에서 천막으로 날아온다(넘치는 몫은 천막 안에 기다린다)
  add(n, from, instant = false) {
    const g = this.game;
    let i = 0;
    for (; i < n && !this.stack.full; i++) {
      const m = g.pools.take('whalemeat');
      if (instant || !from) {
        g.scene.add(m);
        this.stack.add(m, { instant: true });
        continue;
      }
      // 천막 입구(남쪽)에서 하나씩 튀어나와 깔판 제자리로(날아가는 길은 Stack.add가 그린다)
      m.position.copy(from);
      g.scene.add(m);
      this.stack.add(m, { dur: E.whaleMeat.fly, arc: 1.2, delay: i * E.whaleMeat.flyGap });
    }
    if (instant || !from) this.backlog += n - i;
    return n - i;
  }

  update(dt) {
    if (this.backlog <= 0 || this.stack.full) return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.12;
    const g = this.game;
    const m = g.pools.take('whalemeat');
    _p.set(N.tent[0], DECK_Y + 1.6, N.tent[1] + 0.8);
    m.position.copy(_p);
    g.scene.add(m);
    this.stack.add(m, { dur: 0.35, arc: 0.4 });
    this.backlog--;
  }
}

// ───────────── 고래 화덕 ─────────────
// idle → (넣는 칸에 고기, 꺼내는 칸에 자리, 발판에 서 있거나 요리사) → bake(뚜껑이 들썩, 불이 밝다) → 고래 스테이크 하나 → idle
// 발판은 조이스틱이 E.grill.idleStop초 동안 안 움직이면 멈춘다('졸고 있어요'). autopilot과 시험용 스위치(alwaysPresent)는 빼고 센다.
class WhaleOven {
  constructor(game, nation, animate) {
    const g = game;
    this.game = g;
    this.nation = nation;
    const md = makeWhaleOven();
    md.root.position.set(N.oven[0], DECK_Y, N.oven[1]);
    g.scene.add(md.root);
    md.root.updateWorldMatrix(true, true);
    this.md = md;
    g.obstacles.push({ ...N.ovenBody });
    this.in = new Stack(g, md.tray, layouts.grid(2, 1, 0.26, 0, 0.17, 0.08), E.grill.inCap);
    this.out = new Stack(g, md.shelf, layouts.tower(0.2), E.grill.outCap);
    this.sink = {
      kind: 'whalemeat',
      zone: N.ovenIn,
      stand: N.ovenInStand,
      refuse: '화덕에는 고래고기만 넣어요',
      flag: 'whalemeat',
      flagAt: N.flagOvenIn,
      accepts: (k) => k === 'whalemeat',
      canAccept: (k = 'whalemeat') => k === 'whalemeat' && !this.in.full,
      push: (m) => this.in.add(m, { dur: 0.3, arc: 0.8 }),
    };
    // 꺼내기와 되돌리기는 서로 배타다(포장대 선반과 같은 규칙: 둘 다 열리면 꺼내는 칸에 선 채로 놓고 집기를 끝없이 되풀이한다).
    // 사 갈 곳(nation.steakWant)이 바라는 만큼만 집히고 더 든 것은 되돌린다. 고래 수레(helpers.js)는 keep()으로 손님 배 몫을 남긴다.
    const carried = () => g.carryCount('whalesteak');
    this.source = {
      kind: 'whalesteak', zone: N.ovenOut, stack: this.out, stand: N.ovenOutStand,
      canTake: () => carried() < nation.steakWant(),
      keep: () => nation.steakKeep(),
      flag: 'whalesteak',
      flagAt: N.flagOvenOut,
      hold: () => {
        if (carried() > 0) return '받을 수 있는 만큼 들었어요';
        if (nation.partyRoom() > 0) return '손님 배 몫은 남겨요';
        return '지금은 고래 스테이크를 받을 자리가 없어요';
      },
    };
    this.back = {
      kind: 'whalesteak',
      zone: N.ovenOut,
      stand: N.ovenOutStand,
      accepts: (k) => k === 'whalesteak',
      canAccept: (k = 'whalesteak') => k === 'whalesteak' && carried() > nation.steakWant() && this.out.count < STEAK_RETURN_CAP,
      push: (m) => this.out.add(m, { dur: 0.3, arc: 0.7 }),
    };
    g.sinks.push(this.sink, this.back);
    g.sources.push(this.source);
    this.decals = [g.zoneDecal(N.ovenIn, DECAL.in, animate), g.zoneDecal(N.ovenOut, DECAL.out, animate)];
    this.btn = makeFootButton();
    this.btn.scale.setScalar(BTN_SCALE);
    this.btn.position.set(N.press.x, DECK_Y, N.press.z);
    g.scene.add(this.btn);
    this.pressed = false;
    this.cook = null;
    this.state = 'idle';
    this.t = 0;
    this.k = 0;
    // 지금 굽는 고기 수와 그 고기의 황금 표시(한 덩이 → 한 접시)
    this.batch = 0;
    this.golds = [];
    this.feedT = 0;
    this.fire = 0;
    this.emptyT = 0;
    this.fullT = 0;
    this.smokeT = 0;
    this.lid0 = md.lid.position.y;
    this.mouth = new THREE.Vector3();
    md.mouth.getWorldPosition(this.mouth);
    this.top = new THREE.Vector3();
    md.chimneyTop.getWorldPosition(this.top);
    if (animate) {
      g.popIn(md.root, 0.7);
      g.popIn(this.btn);
    }
  }

  // 조이스틱이 idleStop초 동안 멈추면 발판이 존다. autopilot과 시험 스위치는 빼고 센다.
  dozing() {
    const g = this.game;
    if (g.alwaysPresent || (g.autopilot && g.autopilot.enabled)) return false;
    return (g.idleT || 0) >= E.grill.idleStop;
  }

  get running() {
    return !!this.cook || (this.pressed && !this.dozing());
  }

  batchSize() {
    return this.cook ? 1 : E.grill.handBatch;
  }

  time() {
    return this.batchSize() / (this.cook ? E.grill.cookPer : E.grill.handPer);
  }

  // 화덕 요리사: 화덕 입 앞(발판 북쪽)에 서서 화덕을 보고 굽는다. 발판 단추는 사라지고 발판 자리는 걸어서 닿는 채로 둔다
  hireCook(animate) {
    if (this.cook) return;
    const g = this.game;
    const btn = this.btn;
    this.btn = null;
    this.pressed = false;
    if (btn) {
      if (!animate) btn.removeFromParent();
      else g.tweens.animate(0.3, (k) => btn.scale.setScalar(Math.max(0.01, BTN_SCALE * (1 - k))), { onDone: () => btn.removeFromParent() });
    }
    const a = g.people.makeCook();
    a.root.position.set(N.cookSpot[0], DECK_Y, N.cookSpot[1]);
    a.root.rotation.y = Math.PI;
    g.scene.add(a.root);
    if (animate) g.popIn(a.root);
    this.cook = a;
    g.obstacles.push({ x: N.cookSpot[0], z: N.cookSpot[1], r: N.cookR });
    g.ejectFromObstacles(g.player);
  }

  update(dt, t) {
    const g = this.game;
    const p = g.player;
    if (this.btn) {
      this.pressed = inZone(N.press, p.x, p.z);
      const doze = this.pressed && this.dozing();
      pressFootButton(this.btn, this.pressed && !doze, dt, t);
      if (this.pressed && !doze) p.faceTo(N.oven[0], N.oven[1]);
      if (doze) g.ui.bubble('nation-doze', _p.set(N.press.x, DECK_Y + 2.1, N.press.z), '졸고 있어요 · 조금 움직여요', 'warn');
    }
    const run = this.running;
    if (this.state === 'idle') {
      // 한 번에 굽는 수: 발판 handBatch, 요리사 한 덩이(꺼내는 칸 빈자리·넣은 고기만큼)
      const n = Math.min(this.batchSize(), this.in.count, this.out.space());
      if (run && n > 0) {
        this.golds.length = 0;
        for (let i = 0; i < n; i++) {
          const m = this.in.take();
          this.golds.push(!!m.userData.gold);
          g.scene.attach(m);
          _p.copy(this.mouth);
          g.tweens.fly(m, _p.clone(), { dur: 0.22, arc: 0.4, scaleTo: 0.4, onDone: (o) => g.pools.release(o) });
        }
        this.batch = n;
        this.t = 0;
        this.state = 'bake';
      }
    } else if (run) {
      this.t += dt;
      if (this.t >= this.time()) this.serve();
    }
    // 화덕 요리사가 고기 깔판에서 넣는 칸을 채운다(손은 스테이크를 배에 싣는 데 쓴다)
    if (this.cook) {
      this.feedT -= dt;
      const H = this.nation.heap;
      if (this.feedT <= 0 && H.stack.count > 0 && !this.in.full) {
        this.feedT = E.grill.feed;
        this.in.add(H.stack.take(), { dur: 0.35, arc: 0.9 });
      }
    }
    const busy = this.state === 'bake';
    this.fire += ((busy ? 1 : 0.15) - this.fire) * Math.min(1, dt * 5);
    this.md.setFire(this.fire);
    this.k = busy ? Math.abs(Math.sin(this.t * 9)) * 0.06 : this.k * 0.8;
    this.md.lid.position.y = this.lid0 + this.k;
    if (busy) {
      this.smokeT -= dt;
      if (this.smokeT <= 0) {
        this.smokeT = 0.5;
        const H = g.harbor;
        if (H && H.puffs) quiet(() => H.puffs.emit(this.top, { count: 1, size: 0.16, life: 1.6, up: 1.0, spread: 0.15, color: '#e9e6e2' }));
      }
    }
    if (this.pressed && busy) g.ui.bubble('nation-oven', _p.set(N.oven[0], DECK_Y + 2.0, N.oven[1] + 0.4), workBar('whalesteak', this.t / this.time()), 'order work');
    // 막힌 곳: 요리사가 고기가 없어 서 있다 / 꺼내는 칸이 꽉 찼다
    const starving = !!this.cook && this.state === 'idle' && this.in.count === 0 && this.nation.heap.count === 0 && this.nation.everMeat;
    this.emptyT = starving ? this.emptyT + dt : 0;
    this.fullT = this.out.full && this.in.count > 0 ? this.fullT + dt : 0;
    let text = null;
    if (this.fullT > E.grill.fullWarn) {
      const N5 = this.nation;
      const spot = N5.handsSpot('whalesteak');
      const dest = spot === N.fleetB.stand ? '손님 배에 실어요'
        : spot === N5.partySink()?.stand ? 'ㄷ자 가판에 놓아요'
        : spot === N.ovenOutStand ? '받을 자리가 나면 옮겨요' : '연회 쪽으로 가져가요';
      text = `고래 스테이크가 밀렸어요 · ${dest}`;
    } else if (this.emptyT > E.grill.emptyWarn) text = this.nation.whaleChain().text;
    if (text) g.ui.bubble('nation-oven-warn', _p.set(N.oven[0], DECK_Y + 2.3, N.oven[1]), text, 'warn');
    if (this.cook) {
      if (busy !== this.cookBusy) {
        this.cookBusy = busy;
        this.cook.setActivity(busy ? 'chop' : null);
      }
      this.cook.update(dt, 0, false);
    }
  }

  // 고기 한 덩이가 고래 스테이크 한 접시가 되어 꺼내는 칸으로 간다. 발판에서는 E.grill.handBatch덩이씩 굽는다.
  serve() {
    const g = this.game;
    for (let i = 0; i < this.batch; i++) {
      const m = g.pools.take('whalesteak', !!this.golds[i]);
      m.position.copy(this.mouth);
      g.scene.add(m);
      this.out.add(m, { dur: 0.35, arc: 0.6, delay: i * 0.06 });
    }
    this.nation.made += this.batch;
    this.batch = 0;
    g.audio.pop(this.mouth.x, this.mouth.z);
    g.audio.tone({ freq: 160, type: 'triangle', dur: 0.09, gain: 0.07, slide: -50 });
    quiet(() => g.particles.emit(_p.copy(this.mouth).setY(this.mouth.y + 0.4), FX_STEAM));
    if (this.cook) this.cook.play('flip');
    else g.player.avatar.play('flip');
    this.state = 'idle';
    this.t = 0;
  }
}

// ───────────── 문 연출의 첫 배(해안 큰길) ─────────────
// away → in(뱃길을 따라 들어온다) → moored(hang초에 한 마리씩 그 줄 레일에 건다) → out(뱃길을 거꾸로 나간다) → gone(한 번만 온다)
class FleetBoat {
  constructor(game, nation, cfg, stock) {
    const g = game;
    this.game = g;
    this.nation = nation;
    this.cfg = cfg;
    this.line = g.lines[cfg.line] || null;
    this.md = makeFleetBoat();
    this.root = this.md.root;
    this.root.visible = false;
    g.scene.add(this.root);
    this.stock = stock;
    this.state = 'away';
    this.t = 0.5;
    this.k = 0;
    this.hangT = 0;
    this.smokeT = 0;
    // 서 있는 자리와 방향(뱃길 끝)
    const P = cfg.path;
    bez(P, 1, _a);
    bezD(P, 0.999, _d);
    this.moor = [_a[0], _a[1]];
    this.dir = [_d[0], _d[1]];
  }

  get hoist() {
    return this.line ? this.line.hoist : null;
  }

  update(dt, t) {
    const g = this.game;
    const P = this.cfg.path;
    switch (this.state) {
      case 'away':
        this.t -= dt;
        if (this.t <= 0 && this.line) {
          this.state = 'in';
          this.k = 0;
          this.root.visible = true;
          this.md.hold.visible = true;
        }
        break;
      case 'in': {
        this.k = Math.min(1, this.k + dt / E.boats.sail);
        const s = ease.outCubic(this.k);
        bez(P, s, _a);
        bezD(P, Math.min(0.999, s), _d);
        placeShip(this.root, _a[0], _a[1], _d[0], _d[1], t);
        this.smoke(dt, 0.4);
        if (this.k >= 1) {
          this.state = 'moored';
          this.hangT = 0.6;
          if (!g.reduceMotion) quiet(() => g.audio.shipHorn(this.moor[0], this.moor[1]));
        }
        break;
      }
      case 'moored': {
        placeShip(this.root, this.moor[0], this.moor[1], this.dir[0], this.dir[1], t);
        this.hangT -= dt;
        const H = this.hoist;
        if (this.hangT <= 0 && this.stock > 0 && H && H.canAccept()) {
          this.hang();
          this.hangT = E.boats.hang;
        }
        if (this.stock <= 0 && this.hangT <= -0.4) {
          this.state = 'out';
          this.k = 1;
          this.md.hold.visible = false;
        }
        this.smoke(dt, 1.2);
        break;
      }
      case 'out': {
        this.k = Math.max(0, this.k - dt / E.boats.sail);
        const s = ease.outCubic(this.k);
        bez(P, s, _a);
        bezD(P, Math.max(0.001, s), _d);
        placeShip(this.root, _a[0], _a[1], -_d[0], -_d[1], t);
        this.smoke(dt, 0.4);
        if (this.k <= 0) {
          this.root.visible = false;
          this.state = 'gone';
        }
        break;
      }
      default:
        break;
    }
  }

  // 참치 한 마리: 배 짐칸에서 들어 올려 레일 갈고리에 건다(레일이 0.6초에 끌어 올린다: Hoist.add)
  hang() {
    const g = this.game;
    const H = this.hoist;
    const tide = !!g.tide && g.tide.active;
    const gold = Math.random() < (tide ? ECON.tide.goldChance : ECON.goldChance);
    const m = makeTuna(1.12 + Math.random() * 0.14, gold);
    this.md.hold.updateWorldMatrix(true, false);
    this.md.hold.getWorldPosition(_p);
    m.position.copy(_p);
    g.scene.add(m);
    H.add(m, false);
    g.onCatch(m, true);
    this.stock--;
    this.nation.boatTuna++;
    quiet(() => g.splash(_p.x, _p.z, 0.6));
  }

  smoke(dt, every) {
    this.smokeT -= dt;
    if (this.smokeT > 0) return;
    this.smokeT = every;
    const H = this.game.harbor;
    if (!H || !H.puffs) return;
    this.md.funnelTop.updateWorldMatrix(true, false);
    this.md.funnelTop.getWorldPosition(_p);
    quiet(() => H.puffs.emit(_p, { count: 1, size: 0.13, life: 1.4, up: 0.9, spread: 0.12, color: '#e9e6e2' }));
  }
}

// ───────────── 바다 건너 손님 배(사건 'fleet') ─────────────
// src/stagekit.js의 EventDirector가 시간표·쉼·놓친 수·끝 조건 알림을 맡는다. 5단계의 하나뿐인 배 주문이다.
// off → (canStart가 시작을 허용한다) → warn(ECON_NATION.fleet.warn초 동안 배가 들어온다) → live(dur초) → leave(떠난다) → off.
// 배마다 한 종류(배 A 참치캔 · 배 B 고래 스테이크 · 배 C 모둠)이고 싣는 칸도 따로다: 배 A는 옛 화물선 싣는 칸(HARBOR.load), B·C는 새 부두 북쪽 끝 칸.
// 칸마다 그 음식 깃발이 선다(flags.js). 그 칸에 서면 그 배가 바라는 종류만 그 배로 날아간다.
// 고래 스테이크를 머무는 동안 마련할 수 없으면 배 B는 오지 않는다(모둠을 못 만드는 판이면 배 C도). 다 채운다는 것은 온 배를 다 채운 것이다.
// 다 채우면 payMult배 + tip(바탕이 곱한다), 못 채우면 실은 만큼 제값
export class Fleet extends EventDirector {
  constructor(game, mod, animate) {
    super(game, mod, { name: 'fleet', key: 'nation', cfg: E.fleet, stat: 'fleets', missStat: 'fleetsMissed', finale: 'nationday' });
    const g = game;
    this.nation = mod;
    const spots = [{ zone: HARBOR.load, stand: HARBOR.loadStand }, N.fleetB, N.fleetC];
    // 배마다 order·got은 { 종류: 수 }(autopilot·연회가 읽는 꼴): 그 배의 종류 하나만 든다
    this.ships = quiet(() =>
      ORDER_KINDS.map((kind, i) => {
        const md = makeFlagship(i);
        md.root.visible = false;
        g.scene.add(md.root);
        const bed = new Stack(g, md.bed, layouts.grid(4, 2, 0.84, 0.66, 0.2, 0.05), 32);
        const decal = g.zoneDecal(spots[i].zone, DECAL.load, animate);
        decal.renderOrder = 2;
        decal.visible = false;
        return { i, kind, md, bed, decal, zone: spots[i].zone, stand: spots[i].stand, came: false, cut: false, order: {}, got: {}, tipKey: '', tipHtml: '' };
      }),
    );
    // 싣는 칸 셋(배마다 하나). 배 A 칸(화물선 싣는 칸)에서는 손님 배가 바라는 참치캔을 부두 깔판보다 먼저 받는다.
    this.sinks = this.ships.map((s, i) => ({
      kind: s.kind,
      zone: s.zone,
      stand: s.stand,
      // 이번에 오지 않은 배(·6단계 문으로 주문이 끊긴 배)의 칸에는 깃발을 세우지 않는다
      flag: () => ((this.retired && !this.busy) || (this.live && (!s.came || s.cut)) ? [] : [s.kind]),
      flagAt: N.fleetFlags[i],
      accepts: (k) => k === s.kind && this.wants(k),
      canAccept: (k) => k === s.kind && this.wants(k) && g.harbor?.canShip(k) !== false,
      push: (m) => this.load(m),
      refuse: (k) => this.refuse(s, k),
    }));
    g.sinks.unshift(...this.sinks);
    // 배 셋의 뱃길 시계(0~1: 들어오기, 떠나기)
    this.k = 0;
    this.tickSec = 0;
  }

  title() {
    return '바다 건너 손님 배';
  }

  sub() {
    return `${E.fleet.warn}초 뒤 · 손님 배가 와요 · 깃발 그림대로 실어요`;
  }

  // 그 종류를 싣는 칸에 서는 자리
  loadSpot(k) {
    const s = this.ships.find((x) => x.kind === k);
    return s ? s.stand : HARBOR.loadStand;
  }

  refuse(s, k) {
    if (this.state === 'warn') return '손님 배가 들어오고 있어요';
    if (this.state !== 'live') return null;
    if (!s.came) return `이번에는 ${SHIP_SUBJ[s.i]} 안 왔어요`;
    if (k !== s.kind) return `${SHIP_TOPIC[s.i]} ${withObj(KIND_NAME[s.kind])} 사요`;
    return s.came ? '이 배 주문을 다 실었어요' : null;
  }

  // 시작을 막는 까닭(바탕이 다른 큰 사건·쉼은 따로 본다): 'berth' 문 때 대 있던 화물선이 아직 배 칸에 있다(곧 떠난다) ·
  // 'idle' 플레이어가 movedIn초 넘게 안 움직였다. 어디에 있는지는 안 본다: 고래 부두(항구에서 45 m)에서 일하는 사람에게도
  // 배가 와야 한다(예고 warn초 + 머무는 dur초면 걸어서 닿는다)
  startBlock() {
    const g = this.game;
    if (!this.nation.berthsClear()) return 'berth';
    const bot = (g.autopilot && g.autopilot.enabled) || g.alwaysPresent;
    return bot || (g.idleT || 0) < E.fleet.movedIn ? null : 'idle';
  }

  canStart() {
    return !this.startBlock();
  }

  // 미뤄진 손님 배의 까닭 한 줄(할 일 줄·끝 조건 줄), 없으면 null: 다른 큰 사건이면 그 이름, 안 움직이면 움직이라고
  waitText() {
    const why = this.waitWhy();
    if (why === 'idle') return '움직이면 손님 배가 와요';
    if (why === 'berth') return '화물선이 떠나면 손님 배가 와요';
    if (why !== 'busy') return null;
    const key = this.waitOn();
    if (key === 'guest') return '배웅 고래가 지나가면 손님 배가 와요';
    const name = EVENT_NAME[key];
    return name ? `${withSubj(name)} 끝나면 손님 배가 와요` : null;
  }

  // 그 종류의 주문 사다리 칸: 손님 배 만족 수로 오르고, 내리 pity.after번 놓쳤으면 pity.less칸 내린다(첫 칸 아래로는 안 내린다)
  orderCount(k, missRun = this.missRun) {
    const n = this.game.stats.fleets || 0;
    const W = E.fleet.wants[k];
    const P = E.fleet.pity;
    const back = P && missRun >= P.after ? P.less : 0;
    return W[Math.max(0, Math.min(n, W.length - 1) - back)];
  }

  // 배마다 주문을 정한다(예고 때 한 번). 만들 수 없는 종류의 배와 머무는 동안 고래 스테이크를 마련할 수 없는 배 B는 오지 않는다
  needFor() {
    const g = this.game;
    let total = 0;
    for (const s of this.ships) {
      let n = kindOn(g, s.kind) ? this.orderCount(s.kind) : 0;
      if (s.kind === 'whalesteak' && n > this.nation.steakAvailable(E.fleet.warn + E.fleet.dur)) n = 0;
      s.came = n > 0;
      s.cut = false;
      s.order = n > 0 ? { [s.kind]: n } : {};
      s.got = {};
      total += n;
    }
    return total;
  }

  // 이제 손으로 집을 수 없는 종류(6단계 문 뒤 모둠: 접시대 꺼내는 칸이 연회 차림대로 민다)의 남은 주문을 끊는다.
  // 실은 만큼만 주문으로 남겨, 꺼내는 칸이 그 몫을 붙들지 않고(party.handKeep) 배가 못 채울 주문으로 놓치지 않게 한다
  dropKind(k) {
    if (!this.live) return;
    for (const s of this.ships) {
      if (s.kind !== k || !s.came) continue;
      const left = this.shipLeft(s);
      if (left <= 0) continue;
      s.order = { [k]: s.got[k] || 0 };
      s.cut = true;
      this.need = Math.max(0, this.need - left);
    }
  }

  shipLeft(s) {
    return Math.max(0, (s.order[s.kind] || 0) - (s.got[s.kind] || 0));
  }

  got() {
    let n = 0;
    for (const s of this.ships) n += Math.min(s.order[s.kind] || 0, s.got[s.kind] || 0);
    return n;
  }

  shipFor(k) {
    for (const s of this.ships) if (s.kind === k && this.shipLeft(s) > 0) return s;
    return null;
  }

  wants(k) {
    return this.state === 'live' && !!this.shipFor(k);
  }

  left(k) {
    if (this.state !== 'live') return 0;
    return this.owed(k);
  }

  // 예고(오는 중)부터 떠나기 전까지 아직 실을 수(주문은 예고 때 정해진다): 화덕 꺼내는 칸이 손님 배 몫을 남기는 셈(nation.steakKeep)
  owed(k) {
    if (this.state !== 'warn' && this.state !== 'live') return 0;
    const s = this.ships.find((x) => x.kind === k);
    return s ? this.shipLeft(s) : 0;
  }

  // 실은 것의 값(왕실 항구 등급이 곱한다)
  value() {
    const g = this.game;
    let v = 0;
    for (const s of this.ships) for (const m of s.bed.items) v += g.dishPrice(m);
    return v * g.tierMult('port');
  }

  // 받은 값을 부두 돈다발에 쏟는다(배에서 지폐가 날아온다)
  payout(total, full) {
    const g = this.game;
    const S = this.nation;
    _p.set(N.fleetB.stand[0], DECK_Y + 1.2, N.fleetB.stand[1] - 1.5);
    if (total > 0) {
      S.payPier(total, _p);
      g.addRevenue(total);
      S.bump('nationRevenue', total);
      const items = [];
      for (const s of this.ships) items.push(...s.bed.items);
      S.sales(items, total);
    }
    _p.y += 1.6;
    if (full) g.ui.floatText(_p, `+${money(total)} 손님 배 만족!`, 'money big', true);
    else if (total > 0) g.ui.floatText(_p, `+${money(total)}`, 'money', true);
    this.paid = total;
    return total;
  }

  load(m) {
    const k = m.userData.kind;
    const s = this.shipFor(k);
    if (!s) return;
    s.got[k] = (s.got[k] || 0) + 1;
    s.bed.add(m, { dur: 0.55, arc: 1.6 });
  }

  // 예고: 오는 배가 먼바다에서 들어온다(예고 동안: warn초)
  onWarn() {
    const g = this.game;
    this.k = 0;
    for (const s of this.ships) {
      s.md.root.visible = s.came;
      s.bed.clear((m) => g.pools.release(m));
    }
    quiet(() => g.audio.shipHorn(N.hub[0], N.hub[1]));
  }

  onLive() {
    const g = this.game;
    this.k = 1;
    this.tickSec = 0;
    this.startLook();
    quiet(() => {
      g.audio.shipHorn(N.hub[0], N.hub[1]);
      g.cheer(0.6, 1.0);
    });
    const parts = [];
    for (const s of this.ships) if (s.came) parts.push(`${KIND_NAME[s.kind]} ${s.order[s.kind]}`);
    g.announce('손님 배가 왔어요!', `${parts.join(' · ')} · ${E.fleet.dur}초`, 'nation', { compact: true });
  }

  onLeave(full) {
    const g = this.game;
    this.k = 0;
    for (const s of this.ships) s.decal.visible = false;
    const v = this.paid || 0;
    if (full) {
      g.cheer(1, 2.2);
      g.buzz([30, 40, 30, 40, 80]);
      quiet(() => {
        g.audio.orderDone();
        g.audio.sparkleNotes(0.15);
        for (const s of this.ships) if (s.came) g.audio.shipHorn(s.md.root.position.x, s.md.root.position.z);
      });
      const need = g.needGoal('fleets') || NATION_NEEDS.fleets;
      const k = g.stats.fleets || 0;
      g.announce('손님 배가 기뻐해요!', `${money(v)}어치 · 손님 배 만족 ${Math.min(k, need)}/${need}`, 'nation', { hold: 2400 });
    } else {
      g.missCue(N.fleetB.stand[0], N.fleetB.stand[1]);
      g.announce('손님 배가 떠나요', this.missLine(v), 'nation', { hold: 2000 });
    }
  }

  // 놓친 손님 배 배너 아랫줄: 가장 많이 모자란 배의 음식과 수(무엇이 모자랐는지), 실은 만큼 받은 값, 다음 주문이 줄면 그 말
  missLine(v) {
    let worst = null;
    let most = 0;
    for (const s of this.ships) {
      const left = s.came && !s.cut ? this.shipLeft(s) : 0;
      if (left > most) {
        most = left;
        worst = s;
      }
    }
    const parts = [worst ? `${KIND_NAME[worst.kind]} ${most}개가 모자랐어요` : '다음에 또 와요'];
    if (v > 0) parts.push(`${money(v)} 받았어요`);
    // 놓친 수는 finish가 이미 셌다: 다음 주문 사다리가 내려가면 알린다(orderCount가 pity를 본다)
    const n = this.game.stats.fleets || 0;
    const less = ORDER_KINDS.some((k) => {
      const W = E.fleet.wants[k];
      return this.orderCount(k) < W[Math.min(n, W.length - 1)];
    });
    if (less) parts.push('다음엔 조금만 바라요');
    return parts.join(' · ');
  }

  toOff() {
    const g = this.game;
    super.toOff();
    for (const s of this.ships) {
      s.md.root.visible = false;
      s.decal.visible = false;
      s.bed.clear((m) => g.pools.release(m));
    }
  }

  // 배가 대면 화면이 배 칸 셋(A → C)을 한 번 훑고 돌아온다(문 연출의 showcase처럼). 폰 세로(game.view.k)에서만: 화면이 좁아 싣는 칸에 서면
  // 배가 화면 위 밖이다(가로 화면은 이미 보인다). 동작 줄이기면 화면을 움직이지 않는다
  startLook() {
    const g = this.game;
    const v = g.view;
    if (g.reduceMotion || !v || !(v.k > 0.5)) return;
    const B = N.berths;
    const t0 = g.stats.time;
    this.look = { x: B[0][0] + 2, z: B[1][1] + LOOK.dz, t0, t1: t0 + LOOK.dur };
    g.showcase = this.look;
  }

  tickLook() {
    const g = this.game;
    const L = this.look;
    if (!L) return;
    if (g.showcase !== L || g.stats.time >= L.t1) {
      this.look = null;
      return;
    }
    const B = N.berths;
    const k = Math.max(0, Math.min(1, (g.stats.time - L.t0 - 0.5) / (LOOK.dur - 1.4)));
    L.x = B[0][0] + 2 + (B[2][0] - 2 - (B[0][0] + 2)) * ease.inOutCubic(k);
  }

  // 바탕 감독 + 배의 뱃길과 배마다 말풍선(그 배의 음식 그림 · 실은 수 · 남은 시간)
  tick(dt, t) {
    const g = this.game;
    this.update(dt);
    this.tickLook();
    const B = N.berths;
    const F = N.fleetFrom;
    if (this.state === 'warn') {
      const s = ease.outCubic(Math.min(1, (E.fleet.warn - this.tLeft) / E.fleet.come));
      for (const sh of this.ships) {
        if (!sh.came) continue;
        const i = sh.i;
        const x = F[0] + (B[i][0] - F[0]) * s;
        const z = F[1] + (B[i][1] - F[1]) * s + Math.sin(s * Math.PI) * (2 - i);
        placeShip(sh.md.root, x, z, -1, 0, t + i);
      }
    } else if (this.state === 'live') {
      if (this.tLeft > 0 && this.tLeft < 5 && Math.ceil(this.tLeft) !== this.tickSec) {
        this.tickSec = Math.ceil(this.tLeft);
        g.audio.tick();
      }
      const almost = this.tLeft < E.fleet.almost;
      for (const sh of this.ships) {
        if (!sh.came) continue;
        const i = sh.i;
        placeShip(sh.md.root, B[i][0], B[i][1], -1, 0, t + i);
        const left = this.shipLeft(sh);
        sh.decal.visible = left > 0;
        const want = sh.order[sh.kind];
        // 배 위 말풍선은 그 배가 실은 수만(남은 시간은 상태 딱지, 할 일은 띠와 할 일 줄이 한 번씩 말한다: 같은 말이 화면에 네댓 번 뜨지 않게)
        const key = `${want - left}/${want}`;
        if (key !== sh.tipKey) {
          sh.tipKey = key;
          sh.tipHtml = left > 0 ? `${ICON[sh.kind] || ''}<b>${want - left}/${want}</b><small>${SHIP_NAME[i]}</small>` : `${ICON[sh.kind] || ''}<b>${want}/${want}</b><small>${SHIP_NAME[i]} 가득!</small>`;
        }
        _p.set(B[i][0] - 0.4, 4.2, B[i][1]);
        g.ui.bubble(`nation-fleet${i}`, _p, sh.tipHtml, almost && left > 0 ? 'order-sled almost' : 'order-sled');
      }
    } else if (this.state === 'leave') {
      const L = E.fleet.leave || 1;
      const s = inCubic(Math.min(1, 1 - this.tLeft / L));
      for (const sh of this.ships) if (sh.came) placeShip(sh.md.root, B[sh.i][0] + s * 40, B[sh.i][1] - s * 6, 1, 0, t + sh.i);
    }
  }

  // 상태 딱지는 손님 배의 시계만 맡는다(주문 수는 할 일 줄이 배마다 말한다)
  statusText() {
    if (this.state === 'warn') return `손님 배 ${clock(this.tLeft)} 뒤`;
    if (this.state === 'live') return `손님 배 ${clock(this.tLeft)} 남음`;
    return null;
  }

  serialize() {
    const d = super.serialize();
    if (this.state === 'live') d.bed = Object.fromEntries(this.ships.map((s) => [s.kind, s.bed.goldFlags()]));
    return d;
  }

  restore(d) {
    super.restore(d);
    for (const s of this.ships) {
      s.md.root.visible = false;
      s.decal.visible = false;
    }
    if (d?.cut !== true || !d.bed) return;
    const g = this.game;
    const items = [];
    // 다시 열 때 센 놓침은 다음 배 주문에만 쓴다.
    const missRun = finiteNum(d.miss);
    for (const s of this.ships) {
      const flags = d.bed[s.kind];
      if (!Array.isArray(flags)) continue;
      const cap = Math.min(s.bed.capacity, this.orderCount(s.kind, missRun));
      for (const v of flags.slice(0, cap)) {
        if (v === 0 || v === 1) items.push({ userData: { kind: s.kind, gold: v === 1 } });
      }
    }
    const base = items.reduce((v, m) => v + g.dishPrice(m), 0);
    const total = Math.round(base * g.tierMult('port'));
    if (total > 0) {
      const S = this.nation;
      const pile = S.pierCash;
      quiet(() => pile.addBill(total, pile.group.position, 0, true));
      g.addRevenue(total);
      S.bump('nationRevenue', total);
      S.sales(items, total);
    }
  }
}

// ───────────── 참치 나라 ─────────────
class Nation extends StageModule {
  static ids = stageIds(5);

  // 터를 짓는다(문을 산 순간 또는 불러온 판, quiet 난수 안에서: StageModule constructor가 부른다)
  build(animate) {
    const g = this.game;
    this.marks = {};
    // 문 뒤 잡은 고래, 화덕이 구운 수, 첫 배가 건 참치(저장한다)
    this.whaleCatches = 0;
    this.made = 0;
    this.boatTuna = 0;
    this.everMeat = false;
    this.fleet = null;
    this.cart = null;
    // 고래 수레가 나를 곳을 바꾸는 고리(setCartTarget: 6단계 연회 차림대). 없으면 ㄷ 동쪽 막대
    this.cartTarget = null;
    this.tower = null;
    this.decor = null;
    this.decorK = 0;
    this.gold = 0;
    this.goldTo = 0;
    this.chipOut = [{ text: '', warn: false }];
    this.stepLine = { key: '', text: '', at: null, ratio: null };
    goldSteak(g);
    // 나라 깃발 묶음(시장 지붕·끝 꾸밈): 그리기 둘
    this.flags = new FlagSet(g.scene, 64);
    this.townFlags = [];
    this.buildPort(animate);
    this.buildTown(animate);
    this.buildYard(animate);
    // 큰 그물은 참치 떼(5단계의 금빛 물결) 동안 더 많이 뜬다.
    g.on('netCatch', (net, n, chance) => this.onCatch(net, n, chance));
    // 끝 카드의 참치캔·고래 스테이크 판매 수: 판매(sale) 소식의 셋째 값 n(없으면 1, 연회 한 코스는 상의 접시 수, 팁은 0)을 저장된 수에 이어 센다.
    g.on('sale', (kind, v, n = 1) => {
      if (kind === 'whalesteak' || kind === 'canbox') g.stats[kind] = (g.stats[kind] || 0) + n;
    });
    if (animate) this.door();
    g.ejectFromObstacles(g.player);
    this.decorate(this.finaleK(), false);
  }

  // ── 짓기 ──
  // 나라 항구에는 새 부두와 부두 돈다발을 놓는다. 등대·포장대는 제자리에서 왕관 등대·통조림 공장이 되고, 화물선은 물러난다(harbor.js).
  buildPort(animate) {
    const g = this.game;
    const H = g.harbor;
    const P = N.pier;
    this.pier = makePier(P, { west: false, east: true, bollards: N.pierBollards });
    g.scene.add(this.pier);
    g.walkRects.push(rect(P));
    for (const [x, z] of this.pier.userData.bollards) g.obstacles.push({ x, z, r: 0.17 });
    // 두 부두의 걷는 바닥은 이어져 있다. 등대 동쪽 난간을 걷어 그 사잇길이 막혀 보이지 않게 한다.
    this.light = makeCrownLighthouse();
    this.light.root.position.set(N.lighthouse[0], DECK_Y, N.lighthouse[1]);
    g.scene.add(this.light.root);
    if (H && H.lighthouse) H.lighthouse.root.visible = false;
    this.pierCash = new CashPile(g, N.pierCash, { x: N.pierCash[0], z: N.pierCash[1], r: 1.1 }, animate);
    if (H) {
      if (H.setNation) H.setNation(this, animate);
      if (H.packer) {
        H.packer.source.hold = () => {
          if (g.kingdom?.royal?.owed('canbox') > 0) return '임금님이 받을 만큼 들었어요';
          return H.crateWant() > 0 ? '배가 받을 만큼 들었어요' : '지금은 참치캔을 받을 곳이 없어요';
        };
        // 통조림 공장 선반: 참치캔을 집는 곳(깃발)
        H.packer.source.flag = 'canbox';
      }
    }
    if (animate) {
      g.riseIn(this.pier, 0.7);
      g.popIn(this.light.root, 0.9);
    }
  }

  // 참치 마을: 시장 지붕마다 나라 깃발, 시장 아치에 '참치 마을' 판, 손님은 마을 사람 옷, 부두 어귀에 참치 왕의 나라 깃대
  buildTown(animate) {
    const g = this.game;
    const F = this.flags;
    const roofs = [
      [MARKET.arch[0], 3.0, MARKET.arch[1] - 1.3],
      [MARKET.arch[0], 3.0, MARKET.arch[1] + 1.3],
      [MARKET.stall[0] + 0.3, 2.4, MARKET.stall[1] - 0.6],
      [MARKET.sushi.counter.pos[0] - 0.4, 2.9, MARKET.sushi.counter.pos[1] - 1.5],
      [MARKET.stage.pos[0] - 1.5, 2.6, MARKET.stage.pos[1] - 0.9],
      [HARBOR.packer.pos[0] - 1.0, 3.3, HARBOR.packer.pos[1] - 0.9],
      [20.6, DECK_Y, -8.15],
      [24.0, DECK_Y, -2.1],
      [16.0, DECK_Y, -2.1],
    ];
    for (const [x, y, z] of roofs) {
      const i = F.add(x, y === DECK_Y ? DECK_Y : DECK_Y + y, z, y === DECK_Y ? 1.9 : 1.2, 1);
      this.townFlags.push(i);
      if (animate) this.popFlag(i, 0.6 + vr() * 1.4);
    }
    // 참치 왕이 올리는 나라 깃대(부두 어귀): 장대는 크게
    this.doorFlag = F.add(N.flagPole[0], DECK_Y, N.flagPole[1], 3.6, 1.8);
    if (animate) this.raiseDoorFlag();
    g.obstacles.push({ x: N.flagPole[0], z: N.flagPole[1], r: 0.12 });
    // '참치 마을' 판(시장 아치 기둥 사이 아래)
    const M = g.market;
    if (M && M.arch) {
      this.townSign = makeTownSign(2.2);
      this.townSign.position.set(MARKET.arch[0], DECK_Y + 1.62, MARKET.arch[1]);
      g.scene.add(this.townSign);
      if (animate) g.popIn(this.townSign, 0.6);
    }
    this.dressTown();
  }

  // 시장·ㄷ 가게 손님이 마을 사람 옷을 입는다(새로 오는 손님부터)
  dressTown() {
    const g = this.game;
    const shops = [];
    const M = g.market;
    if (M && M.sushi && M.sushi.shop) shops.push(M.sushi.shop);
    for (const tb of g.tables || []) if (tb && tb.shop) shops.push(tb.shop);
    const K = g.kitchen;
    if (K && K.counter && K.counter.shop) shops.push(K.counter.shop);
    for (const s of shops) {
      if (!s.cfg || s.cfg.nationLook) continue;
      const prev = s.cfg.look;
      s.cfg.look = (r, gourmet) => (gourmet && prev ? prev(r, gourmet) : townLook(r));
      s.cfg.nationLook = true;
    }
  }

  popFlag(i, delay) {
    const g = this.game;
    const F = this.flags;
    F.pop(i, 0.01);
    g.after(delay, () => g.tweens.animate(0.5, (k) => F.pop(i, ease.outBack ? ease.outBack(k) : k), { onDone: () => F.pop(i, 1) }));
  }

  // 참치 왕이 깃대에 나라 깃발을 올린다(천이 밑에서 꼭대기로)
  raiseDoorFlag() {
    const g = this.game;
    const F = this.flags;
    const it = F.items[this.doorFlag];
    const h = it.h;
    it.h = 0.4;
    F.pop(this.doorFlag, 1);
    g.after(0.4, () =>
      g.tweens.animate(2.2, (k) => {
        it.h = 0.4 + (h - 0.4) * k;
        F.pop(this.doorFlag, 1);
      }, { ease: ease.inOutCubic, onDone: () => {
        it.h = h;
        F.pop(this.doorFlag, 1);
      } }),
    );
  }

  // 고래 부두: 다리 남쪽 바다 위 마루 둘(걷는 바닥)과 다리 남쪽 난간을 걷은 입구, '고래 부두' 깃대 간판, 고기 더미(천막)와 고래 화덕
  buildYard(animate) {
    const g = this.game;
    const P = N.whalePier;
    this.deck = quiet(() => {
      const root = new THREE.Group();
      // 동쪽 띠가 붙는 자리(main 동쪽 난간)는 난간을 걷는다. 판자는 다리 판자(z1 + 판자 끝 0.09) 뒤에서 시작한다(같은 높이에서 겹쳐 깜박이지 않게).
      // 걷는 바닥(walkRects)은 그대로 다리에 붙는다
      const from = KINGDOM.bridge.z1 + 0.1;
      root.add(makeDeck({ ...P.main, z0: from }, { along: 'z', seed: 21, postDown: 2.4, ends: false, gaps: [{ side: 1, from: P.strip.z0 - 0.2, to: P.strip.z1 + 0.2 }] }));
      root.add(makeDeck({ ...P.strip, z0: from + 0.09 }, { along: 'x', rails: false, seed: 22, postDown: 2.4 }));
      return root;
    });
    g.scene.add(this.deck);
    g.walkRects.push(rect(P.main), rect(P.strip));
    this.openBridge();
    this.sign = quiet(() => makeShopBanner('고래 부두', { bg: '#2f62b8', edge: '#f2c14e', h: 2.6 }));
    this.sign.position.set(N.pierSign[0], DECK_Y, N.pierSign[1]);
    this.sign.rotation.y = CAMERA.yaw;
    g.scene.add(this.sign);
    g.obstacles.push({ x: N.pierSign[0], z: N.pierSign[1], r: 0.12 });
    this.heap = new MeatHeap(g, this, animate);
    this.oven = new WhaleOven(g, this, animate);
    if (animate) {
      g.riseIn(this.deck, 0.7);
      g.popIn(this.sign, 0.8);
    }
  }

  // 다리 남쪽 난간을 고래 부두 입구만큼 걷는다: 왕국 모듈의 다리 마루를 같은 값(kingdom.js: seed 7, postDown 2.6)에 난간 틈을 더해 다시 짓는다.
  // 마루는 합친 덩어리라 말뚝만 따로 숨길 수 없다. 걷는 바닥은 그대로(walkRects)
  openBridge() {
    const K = this.game.kingdom;
    if (!K || !K.bridge || K.bridge.userData.pierGap) return;
    const old = K.bridge;
    const deck = quiet(() => makeDeck(KINGDOM.bridge, { along: 'x', seed: 7, postDown: 2.6, gaps: [{ side: 1, from: N.railGap[0], to: N.railGap[1] }] }));
    deck.userData.pierGap = true;
    deck.position.copy(old.position);
    deck.scale.copy(old.scale);
    (old.parent || this.game.scene).add(deck);
    old.removeFromParent();
    K.bridge = deck;
  }

  // 문을 산 순간 화면이 나라 항구를 비춘다. 첫 배가 왕관 등대를 지나 3번 줄 앞바다로 와서 레일에 참치를 걸고, 마을 지붕에 깃발이 차례로 오른다.
  door() {
    const g = this.game;
    g.announce(TEXT_NATION.doorTitle, TEXT_NATION.doorSub, 'ship', { hold: 3200 });
    quiet(() => {
      g.audio.shipHorn(N.lighthouse[0], N.lighthouse[1]);
      g.cheer(1, 1.6);
    });
    this.doorBoat = new FleetBoat(g, this, N.boats.door, E.boats.door);
    this.doorBoat.t = 1.2;
    if (!g.reduceMotion) g.showcase = { x: 22.0, z: -10.0, t0: g.stats.time, t1: g.stats.time + 4.6 };
    // 기다리던 다음 고래는 ECON.whale.firstDelay 안에 온다
    const W = g.whale;
    if (W && W.state === 'off' && !W.gated) W.t = Math.min(W.t, ECON.whale.firstDelay);
  }

  // 끝 패드(참치 나라의 날)의 꾸밈 칸(0~3)
  finaleK() {
    const g = this.game;
    return g.finaleStepOf ? Math.min(3, g.finaleStepOf('nationday')) : 0;
  }

  // ── 해금 ──
  onUnlock(id, animate) {
    quiet(() => this.apply(id, animate));
  }

  apply(id, animate) {
    const g = this.game;
    switch (id) {
      case 'fleet':
        if (!this.fleet) this.fleet = new Fleet(g, this, animate);
        break;
      case 'whalecook':
        this.oven.hireCook(animate);
        break;
      case 'whalecart':
        this.addCart(animate);
        break;
      case 'whalelane':
        this.addWhaleLane(animate);
        break;
      case 'whalewatch':
        this.addTower(animate);
        break;
      case 'nationday':
        this.nationDay(animate);
        break;
      default:
        break;
    }
  }

  // 고래 수레: 꺼내는 칸 → ㄷ 동쪽 막대(파티 모듈이 고래 스테이크 받는 곳을 내놓으면: party.whaleSink()) 또는 setCartTarget이 정한 곳.
  // 고래 부두에서 다리 · 캠프 문 · 왕의 길(NATION.cartVia)로 나간다. 받는 곳이 없으면 쉬는 자리에서 기다린다
  addCart(animate) {
    const g = this.game;
    if (this.cart) return;
    const O = this.oven;
    const cart = makeWhaleCart();
    g.scene.add(cart.root);
    // 싣고 가는 사이 6단계 문으로 동쪽 막대가 닫히면 든 접시를 화덕 꺼내는 칸에 되돌린다(손에 든 채 서 있지 않게)
    const ovenBack = { kind: 'whalesteak', key: O.out, zone: N.ovenOut, stand: N.ovenOutStand, canAccept: () => O.out.count < STEAK_RETURN_CAP, push: (m) => O.out.add(m, { dur: 0.3, arc: 0.7 }) };
    // 손 주문 몫은 지키고, 추가로 남기는 접시는 가득 찬 화덕에서 수레가 출발할 수 있을 만큼만 둔다.
    const src = {
      ...O.source,
      keep: () => {
        const owed = this.steakKeep();
        return owed + Math.min(E.cart.buffer, Math.max(0, O.out.capacity - E.cart.carry - owed));
      },
      max: () => this.cartRoom(),
    };
    const h = new Helper(g, {
      start: animate ? g.padPos('whalecart') || N.cartRest : N.cartRest,
      source: src,
      sink: { kind: 'whalesteak', zone: N.ovenOut, stand: N.cartRest, canAccept: () => false, push: () => {} },
      label: 'whalecart',
      scarf: '#2f62b8',
      carry: E.cart.carry,
      speed: E.cart.speed,
      rest: N.cartRest,
      // 손님 배 몫은 꺼내는 칸에 남기고 그 위만 나른다(O.source.keep).
      plan: (h) => {
        if (this.whaleLane) return this.laneCartPlan(h, ovenBack);
        const room = this.cartRoom();
        const available = O.out.count - src.keep();
        if (room <= 0 || available <= 0 || (!O.out.full && available < Math.min(4, room, E.cart.carry))) return null;
        return { source: src, sink: this.cartTrip(this.cartSink(), ovenBack) };
      },
    });
    this.cart = { h, md: cart };
    this.marks.whalecart = [h.root, cart.root];
    if (animate) g.popIn(cart.root);
  }

  addWhaleLane(animate) {
    if (this.whaleLane) return;
    this.whaleLane = new Lane(this.game, { ...N.whaleLane, ...E.whaleLane }, animate);
    const h = this.cart.h;
    while (h.carry.count) this.oven.out.add(h.carry.take(), { instant: true });
    h.dropJob();
    h.route.length = 0;
    h.state = 'toSource';
  }

  laneCartPlan(h, ovenBack) {
    if (h.route.length) return null;
    const F = this.game.mods.fest;
    if (F) {
      const R = F.roast;
      if (!R) return null;
      const keep = () => R.reserve();
      const dst = F.station.sink;
      const tray = F.station.trays.roast;
      const room = () => dst.canAccept('roast') ? tray.space() : 0;
      const back = { stand: R.source.stand, canAccept: () => true, push: (m) => R.shelf.add(m) };
      return this.laneCartTrip(h, R.source, dst, room, keep, back);
    }
    const fleet = this.fleet;
    const left = () => fleet?.left('whalesteak') || 0;
    if (left()) {
      const ship = fleet.shipFor('whalesteak');
      return this.laneCartTrip(h, this.oven.source, fleet.sinks[ship.i], left, () => 0, ovenBack);
    }
    const dst = this.partySink();
    if (!dst || this.whaleLane.items.length < this.whaleLane.max) return null;
    const room = () => Math.max(0, this.partyRoom() - this.whaleLane.items.length);
    return this.laneCartTrip(h, this.oven.source, dst, room, () => this.steakKeep(), ovenBack);
  }

  laneCartTrip(h, src, dst, room, keep, back) {
    if (room() <= 0 || src.stack.count <= keep()) return null;
    const stage = this.game.unlocked.has('festgate') ? 6 : 5;
    if (this.cartNavStage !== stage) {
      this.cartNav = new NavGrid(this.game);
      this.cartNav.rebuild();
      this.cartNavStage = stage;
    }
    const nav = this.cartNav;
    const p = h.root.position;
    const toSource = nav.find(p.x, p.z, ...src.stand);
    const via = nav.find(...src.stand, ...dst.stand);
    if (!toSource || !via) return null;
    h.via = toSource;
    h.rest = src.stand;
    return {
      source: { ...src, max: room, keep },
      sink: {
        ...dst,
        via,
        back: [...(nav.find(...dst.stand, ...src.stand) || []), src.stand],
        canAccept: () => room() > 0,
        divert: () => room() <= 0 && (h.blockT >= E.cart.stall || dst !== this.partySink())
          ? { ...back, via: nav.find(...dst.stand, ...back.stand) || [] }
          : null,
      },
    };
  }

  updateWhaleLane(dt) {
    const L = this.whaleLane;
    const dst = this.whaleDeliverySink();
    const h = this.cart?.h;
    const hauled = dst && h?.sink?.key === dst.key ? h.carry.countOf('whalesteak') : 0;
    const room = dst?.canAccept('whalesteak') ? Math.max(0, dst.key.space() - hauled) : 0;
    L.feed(dt, this.oven.out, room, this.steakKeep());
    L.update(dt, (m) => {
      if (!dst?.canAccept('whalesteak')) return false;
      dst.push(m);
      return true;
    });
  }

  // 고래 수레 한 번 나르기의 받는 곳: 길은 왕의 길(cartVia) 뒤 받는 곳의 길(via 없으면 cartViaParty: 김밥 말이대를 뚫지 않게).
  // 나르는 사이 받는 곳이 바뀌면(6단계 문) 새 받는 곳으로, 받는 곳이 막혀 cartStall초 넘게 못 놓으면 화덕 꺼내는 칸에 되돌린다(서 있지 않게)
  cartTrip(t, ovenBack, lead = []) {
    const leg = t.via || N.cartViaParty;
    const legBack = t.back || [...leg].reverse();
    const back = [...legBack, ...[...N.cartVia].reverse()];
    const live = () => this.cartSink() === t;
    return {
      ...t,
      // lead: 바뀐 받는 곳에서 돌아 나오는 길(그때는 이미 왕의 길 동쪽 끝을 지났다)
      via: lead.length ? [...lead, ...leg] : [...N.cartVia, ...leg],
      back,
      canAccept: (k = 'whalesteak') => live() && t.canAccept(k),
      divert: () => {
        const h = this.cart && this.cart.h;
        const now = this.cartSink();
        if (live() && h && h.blockT < E.cart.stall) return null;
        if (!live() && now && now.canAccept('whalesteak')) return this.cartTrip(now, ovenBack, legBack);
        return { ...ovenBack, via: back, back: [] };
      },
    };
  }

  // ㄷ 동쪽 막대의 고래 스테이크 받는 곳(4단계 모듈이 내놓으면). 없으면 null
  partySink() {
    const P = this.game.mods && this.game.mods.party;
    if (!P || P.eastRetired || typeof P.whaleSink !== 'function') return null;
    const s = P.whaleSink();
    return s && s.stand && s.canAccept ? s : null;
  }

  partyRoom() {
    const s = this.partySink();
    return s?.canAccept('whalesteak') ? s.key.space() : 0;
  }

  // 고래 수레가 나를 곳을 바꾼다: fn() → 받는 곳 { stand, zone, canAccept, push, key, via?, back? } 또는 null(그동안은 ㄷ 동쪽 막대)
  setCartTarget(fn) {
    this.cartTarget = typeof fn === 'function' ? fn : null;
  }

  // 고래 수레가 지금 나를 곳: setCartTarget이 정한 곳이 먼저, 없으면 ㄷ 동쪽 막대
  cartSink() {
    return this.whaleLane ? null : this.whaleDeliverySink();
  }

  whaleDeliverySink() {
    const t = this.cartTarget ? this.cartTarget() : null;
    if (t && t.stand && typeof t.canAccept === 'function' && typeof t.push === 'function') return t;
    return this.partySink();
  }

  cartRoom() {
    const s = this.cartSink();
    if (!s || !s.canAccept('whalesteak')) return 0;
    return s.key && typeof s.key.space === 'function' ? s.key.space() : E.cart.carry;
  }

  addTower(animate) {
    const g = this.game;
    if (this.tower) return;
    this.tower = makeWhaleTower();
    this.tower.position.set(N.tower[0], DECK_Y, N.tower[1]);
    g.scene.add(this.tower);
    g.obstacles.push({ x0: N.tower[0] - 0.55, x1: N.tower[0] + 0.55, z0: N.tower[1] - 0.55, z1: N.tower[1] + 0.55 });
    g.ejectFromObstacles(g.player);
    this.marks.whalewatch = [this.tower];
    if (animate) g.popIn(this.tower, 0.8);
    // 다음 고래가 망루 간격보다 멀면 당긴다
    const W = g.whale;
    if (W && W.state === 'off' && !W.gated && W.t > E.watch.every[1] && W.t < 1e6) W.t = E.watch.every[1];
  }

  // 지금 손으로 실을 수 있는 주문 수. 손님 배 몫은 재고를 셀 때에는 예고부터 잡아 둔다.
  steakOwed(includeWarning = false) {
    const g = this.game;
    const k = 'whalesteak';
    let n = 0;
    if (this.fleet) n += includeWarning ? this.fleet.owed(k) : this.fleet.left(k);
    const F = g.mods?.fest;
    // 시식회는 코스를 아무 차례로나 낸다: 아직 고래 스테이크를 안 받은 심사위원 수
    n += F?.tasting?.remaining(k) || 0;
    n += g.kingdom?.royal?.owed(k) || 0;
    return n;
  }

  // 새 주문에 내줄 수 있는 양: 화덕·플레이어 품과 주문 시간 안에 구울 고기에서 이미 약속한 몫을 뺀다.
  steakAvailable(seconds) {
    const O = this.oven;
    const g = this.game;
    let n = O.out.count + g.carryCount('whalesteak');
    const batchTime = O.time();
    const baking = O.state === 'bake' ? Math.max(0, batchTime - O.t) : 0;
    if (seconds >= baking) {
      const time = seconds - baking;
      const per = O.batchSize();
      const batches = (t) => Math.floor(Math.max(0, t) / batchTime) * per;
      const prep = O.cook ? E.grill.feed : 2 * (N.ovenInStand[0] - N.heapStand[0]) / ECON.playerSpeed;
      const meat = Math.min(this.heap.count + g.carryCount('whalemeat'), batches(time - prep));
      n += O.batch + Math.min(batches(time), O.in.count + meat);
    }
    return Math.max(0, n - this.steakOwed(true));
  }

  // 손 주문에는 필요한 만큼, ㄷ자 가판에는 주문 몫 위로 남는 것 중 빈자리에 들어갈 만큼 집는다.
  steakWant() {
    const g = this.game;
    let n = this.steakOwed();
    const room = this.partyRoom() - (this.cart?.h.carry.countOf('whalesteak') || 0);
    if (room > 0) {
      const stock = this.oven.out.count + g.carryCount('whalesteak');
      n += Math.min(room, Math.max(0, stock - this.steakKeep()));
    }
    const F = g.mods?.fest;
    if (F?.courseOpen('whalesteak')) n += F.station.trays.whalesteak.space();
    return n;
  }

  // ㄷ자 가판으로 보내기 전에 열린 손 주문과 다음 손님 배 몫을 화덕에 남긴다.
  steakKeep() {
    const n = this.steakOwed(true);
    return (n > 0 ? Math.max(E.grill.keepMin, n) : 0) + this.fleetNext();
  }

  // 다음 바다 건너 손님 배 몫: 물러난 뒤에는 남기지 않고, 예고·머무는 동안은 steakKeep이 지금 실을 수를 센다
  fleetNext() {
    const F = this.fleet;
    if (!F || F.retired || F.state === 'warn' || F.state === 'live' || !this.everMeat) return 0;
    return F.orderCount('whalesteak');
  }

  // 손님 배 A가 바라는 참치캔(예고부터: 공장 선반에서 그만큼 집힌다, harbor.crateWant)
  canWant() {
    return this.fleet ? this.fleet.owed('canbox') : 0;
  }

  sparkle(x, y, z) {
    const g = this.game;
    quiet(() => g.particles.emit(_p.set(x, y, z), FX_DECOR));
  }

  // ── 고래(whale.js가 부른다) ──
  // 대왕 고래를 잡으면 천막에서 고래고기가 나온다. 고기 수는 ECON_NATION.whaleMeat에서 정한다(황금 고래와 고래 감개를 반영한다).
  whaleMeat(golden, from) {
    const g = this.game;
    let n = golden ? E.whaleMeat.goldMeat : E.whaleMeat.meat;
    if (g.unlocked.has('whalewinch')) n = Math.round(n * E.whaleMeat.rope);
    // 고기는 천막 입구(남쪽)에서 네모 상자로 나온다(고래를 손질하는 모습은 보이지 않게)
    _p.set(N.tent[0], DECK_Y + 1.4, N.tent[1] + 0.9);
    const overflow = this.heap.add(n, _p);
    const sold = Math.round(overflow * g.dishPrice({ userData: { kind: 'whalesteak', gold: false } }) * E.whaleMeat.overflow);
    if (sold > 0) {
      this.pierCash.addBill(sold, _p);
      g.addRevenue(sold);
      this.bump('nationRevenue', sold);
    }
    this.everMeat = true;
    this.whaleCatches++;
    this.bump('whalemeat', n);
    quiet(() => g.particles.emit(_p, FX_MEAT));
    g.ui.floatText(_q.set(N.heap[0], DECK_Y + 2.8, N.heap[1]), sold > 0 ? `남은 고기 ${overflow}덩이 +$${sold.toLocaleString('en-US')}` : `고래고기 ${n}덩이!`, 'money tip big', true);
    return n - overflow;
  }

  // 고래 간격(망루를 사면 짧게): whale.js rest가 묻는다
  whaleEvery() {
    return this.game.unlocked.has('whalewatch') ? E.watch.every : null;
  }

  // ── 배 ──
  // 배 칸이 비었나(문 때 대 있던 화물선이 다 떠났다: 화물선은 5단계에 다시 오지 않는다)
  berthsClear() {
    const H = this.game.harbor;
    return !(H && H.ship && H.ship.state !== 'off');
  }

  // 부두 돈다발에 값을 쏟는다(지폐 여러 장이 배에서 날아온다)
  payPier(v, from) {
    const bills = Math.min(16, Math.max(1, Math.ceil(v / 50000)));
    const each = Math.floor(v / bills / 10) * 10;
    let rest = v;
    quiet(() => {
      for (let i = 0; i < bills; i++) {
        const b = i === bills - 1 ? rest : each;
        rest -= b;
        this.pierCash.addBill(b, from, 0.1 + i * 0.05);
      }
    });
  }

  // ── 통계(game.js STATS: stages.js FINALE_STATS의 5단계 칸) ──
  bump(k, n = 1) {
    const st = this.game.stats;
    st[k] = (st[k] || 0) + n;
  }

  stat(k) {
    return this.game.stats[k] || 0;
  }

  // 배·손님 배가 산 물건마다 판매 소식(sale: 강화 패드의 '1분 +$N' 추정, 판 참치캔·고래 스테이크 수). 값은 실은 값 몫대로 나눈다
  sales(items, total) {
    const g = this.game;
    let base = 0;
    for (const m of items) base += g.dishPrice(m);
    if (!(base > 0)) return;
    for (const m of items) g.emit('sale', m.userData.kind, (total * g.dishPrice(m)) / base);
  }

  // ── 참치 떼(5단계의 금빛 물결) ──
  // 큰 그물이 물결 동안 퍼 올릴 때 bonus마리 더(상자에 남은 자리만큼)
  onCatch(net, n, chance) {
    const g = this.game;
    if (!g.tide || !g.tide.active || !net || !net.tub || !net.load) return;
    const room = net.tub.space() - n;
    const extra = Math.min(E.tide.bonus, room);
    for (let i = 0; i < extra; i++) {
      const f = net.makeFish(n + i, chance);
      const a = vr() * Math.PI * 2;
      const r = 0.3 + vr() * 0.45;
      f.position.set(Math.cos(a) * r, -0.1, Math.sin(a) * r);
      f.rotation.set(0, vr() * 6.28, 0);
      f.userData.id = n + i;
      net.load.add(f);
      net.caught.push(f);
    }
  }

  // ── 끝 ──
  finaleStep(id, k, animate) {
    if (id === 'nationday') this.decorate(k, animate);
  }

  // 끝 꾸밈(25·50·75%): 1 만선기(새 부두 계선주 사이 오색기 줄) → 2 마을 깃발(시장 둘레 깃발 줄) → 3 등대 금빛
  decorate(k, animate = false) {
    const g = this.game;
    for (let i = this.decorK + 1; i <= Math.min(3, k); i++) {
      if (i === 1) {
        if (!this.bunt) {
          const z = N.pier.z0 + 0.15;
          const B = N.pierBollards;
          this.bunt = quiet(() => makeBunting([[B[0], DECK_Y + 0.4, z], [B[1], DECK_Y + 1.6, z], [B[2], DECK_Y + 0.4, z]], 14));
          g.scene.add(this.bunt);
        }
        if (animate) this.sparkle(N.pier.x0 + 3, DECK_Y + 2, N.pier.z0 + 1);
      } else if (i === 2) {
        const ring = [[12.6, -7.7], [16.0, -7.7], [19.0, -7.7], [12.6, -2.2], [20.0, -2.2], [28.0, -2.2], [30.5, -7.7], [37.6, -8.3]];
        for (const [x, z] of ring) {
          const j = this.flags.add(x, DECK_Y, z, 2.2, 1.2);
          if (j >= 0 && animate) this.popFlag(j, vr() * 0.8);
        }
        if (animate) this.sparkle(20, DECK_Y + 2.5, -5);
      } else if (i === 3) {
        this.goldTo = 1;
        if (!animate) this.gold = 1;
        if (animate) this.sparkle(N.lighthouse[0], DECK_Y + 3.6, N.lighthouse[1]);
      }
      this.decorK = i;
    }
    this.light.setGold(this.gold);
  }

  // 참치 나라의 날에는 배마다 깃발을 달고 뱃고동이 울린다. 등대에 금빛이 들고 참치 왕은 망토(outfit.js)를 입는다.
  nationDay(animate) {
    const g = this.game;
    this.decorate(3, animate);
    this.goldTo = 1;
    if (!animate) {
      this.gold = 1;
      this.light.setGold(1);
      return;
    }
    if (!g.reduceMotion) g.showcase = { x: 24.0, z: -10.5, t0: g.stats.time, t1: g.stats.time + 4.8 };
    quiet(() => {
      for (let i = 0; i < 4; i++) g.after(0.3 + i * 0.45, () => g.audio.shipHorn(N.lighthouse[0] - i * 4, N.lighthouse[1]));
      g.cheer(1, 3.0);
    });
    for (let i = 0; i < 6; i++) g.after(0.2 * i, () => this.sparkle(N.pier.x0 + i * 1.4, DECK_Y + 2.4, N.pier.z0 + 0.6));
  }

  // ── 돌기 ──
  update(dt, t) {
    this.t += dt;
    this.idle(t);
    if (this.doorBoat) {
      this.doorBoat.update(dt, t);
      if (this.doorBoat.state === 'gone') {
        this.doorBoat.root.removeFromParent();
        this.doorBoat = null;
      }
    }
    this.heap.update(dt);
    this.oven.update(dt, t);
    if (this.fleet) this.fleet.tick(dt, t);
    if (this.whaleLane) this.updateWhaleLane(dt);
    if (this.cart) this.updateCart(dt, t);
    this.pierCash.update(dt);
    this.updateWhaleLook();
  }

  // 메뉴·카드 뒤에도: 깃발 펄럭임, 등대 빛, 금빛으로 번지기
  idle(t) {
    this.flags.update(t);
    this.light.beam.rotation.y = t * 0.6;
    if (this.gold < this.goldTo) {
      this.gold = Math.min(this.goldTo, this.gold + 0.01);
      this.light.setGold(this.gold);
    }
  }

  updateCart(dt, t) {
    const { h, md } = this.cart;
    h.update(dt, t);
    // 수레는 일꾼 뒤를 따라간다(일꾼이 보는 쪽 뒤로 0.9)
    const r = h.root;
    _p.set(r.position.x - Math.sin(r.rotation.y) * 0.9, DECK_Y, r.position.z - Math.cos(r.rotation.y) * 0.9);
    md.root.position.lerp(_p, Math.min(1, dt * 10));
    md.root.rotation.y = r.rotation.y;
    // 수레 짐칸에 든 스테이크가 보이게: 일꾼 품을 수레 짐칸으로 옮겨 그린다
    if (h.carry.parent !== md.bed && h.carry.reparent) h.carry.reparent(md.bed);
  }

  // 고래 강화 단계가 바뀌면 고래 스테이크 겉모양(Lv.1 색 · Lv.3 금테 · Lv.5 금박)을 바꾼다
  updateWhaleLook() {
    const g = this.game;
    const lv = g.mastery && g.mastery.levelOf ? g.mastery.levelOf('whale') : 0;
    if (lv === this.lookLv) return;
    this.lookLv = lv;
    this.setWhaleLv(lv);
  }

  setWhaleLv(lv) {
    const g = this.game;
    const geo = quiet(() => styleWhalesteak(lv));
    const L = g.pools.layers.whalesteak;
    if (!geo || !L) return;
    const old = L.mesh.geometry;
    L.mesh.geometry = geo;
    L.sphere = boundsOf(geo);
    const laneLayer = g.pools.layers['lane-whalesteak'];
    if (laneLayer) {
      laneLayer.mesh.geometry = geo;
      laneLayer.sphere = L.sphere;
    }
    if (old && old !== geo && L.nationArt && old !== whalesteakAssets().goldGeo) old.dispose();
  }

  redrawSigns() {
    if (this.townSign && this.townSign.userData.redraw) this.townSign.userData.redraw();
  }

  cashPiles() {
    return this.pierCash ? [this.pierCash] : NO_PILES;
  }

  // 새 물건 값: 참치캔(배가 산다)·고래 스테이크(고래 강화가 곱한다)·고래고기(파는 곳 없음, 셈만)
  // m: 물건({ userData: { kind, gold } }) 또는 종류 이름('whalesteak'·'canbox': 6단계 코스 값이 읽는다, 황금 아님)
  dishPrice(m) {
    const str = typeof m === 'string';
    const k = str ? m : m && m.userData && m.userData.kind;
    const gold = !str && !!(m && m.userData && m.userData.gold);
    const g = this.game;
    if (k === 'canbox') return Math.round(E.price.canbox * (gold ? E.goldMult.canbox : 1) * (g.flags && g.flags.gold ? ECON.premiumMult : 1));
    if (k === 'whalesteak') return Math.round(E.price.whalesteak * (gold ? E.goldMult.whalesteak : 1) * g.dishMult('whalesteak'));
    if (k === 'whalemeat') return 0;
    return undefined;
  }

  busy() {
    return !!this.fleet && this.fleet.busy;
  }

  // 상태 딱지: 손님 배
  chips() {
    const c = this.chipOut[0];
    const F = this.fleet;
    const ft = F ? F.statusText() : null;
    if (ft) {
      c.text = ft;
      c.warn = F.state === 'warn' || (F.state === 'live' && F.tLeft < E.fleet.almost);
      return this.chipOut;
    }
    c.text = '';
    c.warn = false;
    return this.chipOut;
  }

  // 첫 안내(큰 글씨 nt0·nt1, stages.js TEACH6). nt0은 문 뒤 첫 줄(TEXT_NATION.first, 화살표는 고래 부두), nt1은 고래 사슬 손일이다
  // (고기가 생긴 뒤 화덕 쓰는 법, 고기가 없으면 고래를 잡는 다리). 문 뒤 DOOR_TEACH.money초 동안에는 살 수 있는 패드보다 이 안내가 먼저다(must).
  teach() {
    const g = this.game;
    const p = g.player;
    const age = this.doorAge();
    const must = age < DOOR_TEACH.money;
    const out = (key, text, spot) => {
      const L = this.stepLine;
      L.key = key;
      L.text = text;
      L.at = spot;
      L.here = !!spot && Math.hypot(p.x - spot[0], p.z - spot[1]) < 1.2;
      L.ratio = null;
      L.must = must;
      return L;
    };
    if (age < DOOR_TEACH.first) return out('nt0', stageByKey('nation').first, N.heapStand);
    const meat = this.heap.count + this.oven.in.count > 0;
    if ((this.made === 0 && meat && !this.oven.cook) || must) {
      const w = this.whaleChain();
      if (w.at) return out('nt1', w.text, w.at);
      if (must) return out('nt1', '대왕 고래는 다리에서 · 고기는 고래 부두로', ECON.whale.spots[1]);
    }
    return null;
  }

  // 할 일 줄(최대 3줄): 손님 배(배마다 남은 수와 그 음식) → 대왕 고래(다리 · 밧줄) → 고래 부두 고기(화덕) → ㄷ자 가판으로 갈 고래 스테이크.
  // 할 것이 없으면 다음 고래·다음 손님 배까지 남은 시간. 읽기만 한다
  todo() {
    const g = this.game;
    const rows = [];
    const F = this.fleet;
    if (F && F.state === 'warn') {
      for (const s of F.ships) if (s.came) rows.push({ kind: s.kind, text: `손님 배 ${KIND_NAME[s.kind]} ${s.order[s.kind]}개`, at: s.stand, state: 'event' });
    } else if (F && F.state === 'live') {
      for (const s of F.ships) {
        const left = s.came ? F.shipLeft(s) : 0;
        if (!left) continue;
        const k = s.kind;
        const src = g.holds(k) ? null : this.sourceOf(k);
        const at = src ? src.stand : g.holds(k) || k !== 'whalesteak' ? s.stand : this.whaleChain().at || s.stand;
        const want = s.order[k];
        rows.push({ kind: k, text: `손님 배 ${KIND_NAME[k]} ${left}개 남음`, at, ratio: (want - left) / want, state: 'event' });
      }
    }
    const W = g.whale;
    const hunt = W && !W.gated && (W.state === 'warn' || W.state === 'chase' || W.state === 'tug');
    if (hunt && rows.length < 3) {
      const st = W.step();
      const text = W.state === 'chase' ? `다리로 · 밧줄 ${W.hooks}/${W.need()}` : W.state === 'warn' ? '대왕 고래가 와요 · 다리로' : '대왕 고래 줄다리기 · 다리';
      rows.push({ kind: 'whalemeat', text, at: (st && st.at) || ECON.whale.spots[1], ratio: st && Number.isFinite(st.ratio) ? st.ratio : null, state: 'event' });
    }
    const wait = F && (!hunt || F.waitWhy() !== 'busy') ? F.waitText() : null;
    if (wait && rows.length < 3) rows.push({ text: wait, at: null, state: 'run' });
    const O = this.oven;
    const meat = this.heap.count + O.in.count + g.carryCount('whalemeat');
    if (rows.length < 3 && meat > 0) {
      if (O.cook) rows.push({ kind: 'whalemeat', text: `화덕 요리사가 굽는 중 · 고기 ${meat}덩이`, at: null, state: 'run' });
      else rows.push({ kind: 'whalemeat', text: `고래 부두 · 고기 ${meat}덩이 → 화덕`, at: this.whaleChain().at, state: 'go' });
    }
    if (rows.length < 3 && !this.cart && this.partyRoom() > 0) {
      const spare = O.out.count + g.carryCount('whalesteak') - this.steakKeep();
      if (spare >= 4) rows.push({ kind: 'whalesteak', text: '고래 스테이크 → ㄷ자 가판', at: g.holds('whalesteak') ? this.partySink().stand : N.ovenOutStand, state: 'go' });
    }
    if (!rows.length) {
      const parts = [];
      if (W && !W.gated && W.state === 'off' && W.t < 600) parts.push(`다음 고래 ${clock(W.t)}`);
      if (F && !F.retired && F.state === 'off') parts.push(`다음 손님 배 ${clock(F.dueIn())}`);
      if (parts.length) rows.push({ text: parts.join(' · '), at: null, state: 'go' });
    }
    return rows;
  }

  // 고래 스테이크 사슬이 시작하는 곳 { text, at }(꺼내는 칸에 고래 스테이크가 없을 때 띠가 가리킨다: 시식회·첫 안내). 굽는 중이면 화덕,
  // 넣는 칸에 고기가 있으면 발판, 든 고기는 넣는 칸, 고기 깔판에 고기가 있으면 천막, 고기가 없으면 대왕 고래가 오는 다리
  whaleChain() {
    const g = this.game;
    const O = this.oven;
    if (O.cook && (O.state === 'bake' || O.in.count > 0)) return { text: '화덕에서 굽고 있어요', at: N.ovenOutStand };
    if (g.holds('whalemeat') && !O.in.full) return { text: '고래고기를 화덕에 넣어요', at: N.ovenInStand };
    if (O.state === 'bake' || O.in.count > 0) return { text: '화덕 발판에 서서 구워요', at: [N.press.x, N.press.z] };
    if (this.heap.count > 0) return { text: O.cook ? '화덕에서 곧 구워요' : '천막에서 고래고기를 들어요', at: O.cook ? N.ovenOutStand : N.heapStand };
    const W = g.whale;
    if (W && !W.gated) {
      const step = W.step();
      if (step) return step;
      // 고래가 멈춰 있으면(사건 중, 시험 판) 시각 없이 말한다
      if (W.state === 'off' && W.t <= 600) return { text: `대왕 고래 ${clock(W.t)} 뒤 · 다리로 가요`, at: ECON.whale.spots[1] };
    }
    return { text: '고래고기가 없어요', at: null };
  }

  // 사건이 와 있을 때 가장 급한 안내: 손님 배(든 것은 그 음식 깃발 칸, 아니면 모자란 것을 집을 곳)
  eventStep() {
    const F = this.fleet;
    if (!F || (F.state !== 'warn' && F.state !== 'live')) return null;
    const L = this.stepLine;
    L.key = 'nation-fleet';
    if (F.state === 'warn') {
      L.text = '손님 배가 와요 · 깃발 그림대로 실어요';
      L.at = (F.ships.find((s) => s.came) || F.ships[0]).stand;
      L.ratio = null;
      return L;
    }
    // 띠는 할 것 하나만 말한다(배마다 남은 수는 할 일 줄, 남은 시간은 상태 딱지). 채운 몫은 띠 막대(ratio)로
    const got = F.got();
    L.ratio = F.need ? got / F.need : null;
    const g = this.game;
    const carrying = ORDER_KINDS.find((k) => F.wants(k) && g.holds(k));
    const fetch = carrying ? null : this.fetchKind(F);
    L.text = carrying ? `${withObj(KIND_NAME[carrying])} 그 깃발 칸에 실어요` : fetch ? `${withObj(KIND_NAME[fetch])} 집어 손님 배에 실어요` : '손님 배 주문을 모아요';
    L.at = carrying ? F.loadSpot(carrying) : this.fetchSpot(F);
    const H = g.harbor;
    if (!carrying && !L.at && F.left('canbox') > 0 && H.kind === 'canbox' && H.palletFirst()) {
      L.text = '부두 깔판 참치캔 · 배 A 칸에 서요';
      L.at = F.loadSpot('canbox');
    }
    // 집을 것이 어디에도 없고 고래 스테이크가 남았으면 고래 사슬이 시작하는 곳(시식회와 같다: festival.chainOf)
    if (!carrying && !L.at && F.left('whalesteak') > 0) {
      const w = this.whaleChain();
      L.text = `손님 배 · ${w.text}`;
      L.at = w.at;
    }
    return L;
  }

  // 손님 배가 바라는 것을 집을 곳(가장 가까운 것부터): 참치캔 → 통조림 공장 선반, 고래 스테이크 → 화덕 꺼내는 칸, 다른 것 → 그 물건이 있는 곳
  fetchSpot(ship) {
    const k = this.fetchKind(ship);
    return k ? this.sourceOf(k).stand : null;
  }

  // fetchSpot이 가리키는 종류(배가 바라고 집을 곳이 있는 첫 종류), 없으면 null
  fetchKind(ship) {
    for (const k of ORDER_KINDS) if (ship.left(k) && this.sourceOf(k)) return k;
    return null;
  }

  // autopilot은 배가 바라는 종류 중 집을 곳(sourceOf)에 재고가 있는 것을 고른다.
  // 남은 주문량·재고·빈 품 가운데 가장 작은 수가 한 번에 실을 수다. 그 수가 큰 종류부터, 같으면 ORDER_KINDS 차례로 싣는다.
  fetchPick(ship) {
    const c = this.game.player.carry;
    let best = null;
    let bn = 0;
    for (const k of ORDER_KINDS) {
      const left = ship.left(k);
      if (!left) continue;
      const src = this.sourceOf(k);
      const n = src ? Math.min(left, src.stack.count, Math.floor(c.capacity / c.slotsOf(k))) : 0;
      if (n > bn) {
        bn = n;
        best = { k, src };
      }
    }
    return best;
  }

  // 그 종류를 집을 수 있는 곳(물건이 있는 곳: 플레이어와 가장 가까운 것)
  sourceOf(k) {
    const g = this.game;
    const p = g.player;
    let best = null;
    let bd = Infinity;
    for (const s of g.sources) {
      const sk = s.kind || s.stack.kind;
      if (sk !== k || s.stack.count === 0 || (s.canTake && !s.canTake())) continue;
      const d = Math.hypot(s.stand[0] - p.x, s.stand[1] - p.z);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  // 끝 조건 안내(참치 나라의 날): 손님 배 만족 → 왕실 행차 → 고래 강화
  finaleNeeds(n) {
    const g = this.game;
    if (!n || !('fleets' in n || 'whaleLv' in n)) return null;
    // 손님 배가 미뤄졌으면 멈춘 초읽기 대신 까닭을 띠에 쓴다(화살표 없음: 기다리면 온다)
    if ((n.fleets || 0) > this.stat('fleets')) {
      const F = this.fleet;
      const wait = F && F.state === 'off' && !F.retired ? F.waitText() : null;
      return wait ? { at: null, text: wait } : { at: N.hub, text: null };
    }
    if (g.needValue('royals', n) < n.royals) {
      const royal = g.royalStep();
      return { at: royal?.at || null, text: royal?.key === 'royalPrep' ? royal.text : `참치 나라의 날 준비 · 왕실 행차 ${g.needValue('royals', n)}/${n.royals}` };
    }
    if ((n.whaleLv || 0) > (g.mastery ? g.mastery.levelOf('whale') : 0)) {
      const mp = g.mastery && g.mastery.byId ? g.mastery.byId.whale : null;
      return { at: mp ? [mp.x, mp.z] : N.heapStand, text: null };
    }
    return null;
  }

  // 든 것을 가져갈 곳. 손님 배가 바라면 그 배의 깃발 칸, 고래 스테이크는 그다음 ㄷ자 가판 → 축제, 갈 곳이 없으면 화덕
  handsSpot(kind) {
    if (kind === 'whalemeat') return N.ovenInStand;
    const F = this.fleet;
    if (F && F.wants(kind)) return F.loadSpot(kind);
    if (kind === 'whalesteak') {
      if (this.partyRoom() > 0 && this.steakWant() > 0) return this.partySink().stand;
      const fest = this.game.mods?.fest?.handsSpot('whalesteak');
      return fest || N.ovenOutStand;
    }
    if (kind === 'canbox') return HARBOR.packer.outStand;
    return null;
  }

  navSpots() {
    return [
      { name: '고래 고기 칸', x: N.heapStand[0], z: N.heapStand[1], r: 0.3, ch: 'n' },
      { name: '화덕 넣는 칸', x: N.ovenInStand[0], z: N.ovenInStand[1], r: 0.3, ch: 'n' },
      { name: '화덕 발판', x: N.press.x, z: N.press.z, r: 0.3, ch: 'n' },
      { name: '화덕 꺼내는 칸', x: N.ovenOutStand[0], z: N.ovenOutStand[1], r: 0.3, ch: 'n' },
      { name: '부두 돈다발', x: N.pierCash[0], z: N.pierCash[1], r: 0.5, ch: 'n' },
      { name: '손님 배 B 싣는 칸', x: N.fleetB.stand[0], z: N.fleetB.stand[1], r: 0.3, ch: 'n' },
      { name: '손님 배 C 싣는 칸', x: N.fleetC.stand[0], z: N.fleetC.stand[1], r: 0.3, ch: 'n' },
    ];
  }

  // ── autopilot(5단계 의도) ──
  // urgent: 손님 배가 머무는 동안 주문을 채운다 · carry: 든 새 물건을 어디로 · work: 고래 부두 손일 → 고래 스테이크를 ㄷ자 가판으로
  botIntents(bot, phase, kind, full) {
    if (!full) return null;
    const F = this.fleet;
    if (phase === 'urgent') {
      if (!F || F.state !== 'live') return null;
      if (kind && F.wants(kind)) return at(F.loadSpot(kind), 'nFleet', '손님 배에 실어요');
      if (kind) return null;
      const f = this.fetchPick(F);
      if (f) return { ...bot.startPick('nfleet', f.k, f.src, 'nFleet'), hint: '손님 배 주문을 모아요' };
      // 꺼내는 칸에 고래 스테이크가 없다: 화덕 손일(요리사 전: 고기 넣기 → 발판)
      return F.left('whalesteak') > 0 ? this.ovenPrep(bot, F.left('whalesteak')) : null;
    }
    if (phase === 'carry') {
      if (kind === 'whalemeat') return this.oven.sink.canAccept('whalemeat') ? at(N.ovenInStand, 'nMeat', '고래고기를 화덕에 넣어요') : at(N.heapStand, 'nMeatBack');
      if (kind === 'canbox' || kind === 'whalesteak') {
        const spot = this.handsSpot(kind);
        return spot ? at(spot, kind === 'canbox' ? 'nCan' : 'nSteak') : null;
      }
      return null;
    }
    if (phase !== 'work' || kind) return null;
    // 화덕: 구울 고기가 칸에 있으면 발판, 없으면 천막에서 고기를 든다(요리사가 오면 요리사가 깔판에서 넣고 굽는다)
    const O = this.oven;
    const oj = this.ovenJob(bot);
    if (oj) return oj;
    // 고래 스테이크: 수레가 없으면 손으로 ㄷ 동쪽 막대(파티 모듈이 받는 곳을 내놓으면). 손 주문 몫(steakKeep)은 남긴다
    if (!this.cart && O.out.count - this.steakKeep() >= 6 && this.partySink() && this.partySink().canAccept('whalesteak')) return { ...bot.startPick('nsteak', 'whalesteak', O.source, 'nSteak'), hint: '고래 스테이크를 ㄷ자 가판으로' };
    return null;
  }

  // autopilot: 화덕 손일(요리사 전). 구울 고기가 넣는 칸에 있으면 발판, 없으면 천막 깔판에서 고기를 든다. 요리사가 있으면 null(혼자 넣고 굽는다)
  // (사건 중에 불리면 든 고기부터: 집던 고기는 마저 집고, 든 고기는 넣는 칸에 넣는다)
  ovenJob(bot) {
    const O = this.oven;
    if (O.cook) return null;
    const c = this.game.player.carry;
    if (bot.pick && bot.pick.intent === 'nmeat') {
      const j = bot.continuePick(c.count ? c.kind : null, this.game.kitchen, null);
      if (j) return j;
    }
    if (c.countOf('whalemeat') > 0 && O.sink.canAccept('whalemeat')) return at(N.ovenInStand, 'nMeat', '고래고기를 화덕에 넣어요');
    if (O.in.count > 0 && !O.out.full) return at([N.press.x, N.press.z], 'nPress', '화덕 발판에 서서 구워요');
    if (this.heap.stack.count > 0 && O.in.space() >= 2 && c.fits('whalemeat')) return { ...bot.startPick('nmeat', 'whalemeat', this.heap.source, 'nMeat'), hint: '천막에서 고래고기를 들어요' };
    return null;
  }

  // 손님 배에 실을 고래 스테이크가 모자라면 autopilot이 먼저 화덕을 돌린다. 요리사가 있거나 꺼내는 칸에 충분하면 null(모아 싣는다)
  ovenPrep(bot, n) {
    if (!(n > 0) || this.oven.out.count >= n) return null;
    return this.ovenJob(bot);
  }

  // 이번에 집을 수(자기 의도만)
  pickWant(pk, cap) {
    if (pk.intent === 'nmeat') return Math.min(cap, this.oven.in.space());
    if (pk.intent === 'nfleet') return Math.min(cap, this.fleet ? this.fleet.left(pk.kind) : 0);
    if (pk.intent === 'nsteak') return this.whaleLane ? 0 : Math.min(cap, Math.max(0, this.oven.out.count - this.steakKeep()));
    return undefined;
  }

  // 산 순간의 연출 칸(src/showoff.js modShow: SHOW 표에 없는 5단계 해금). 고래 감개는 SHOW 표에 있다
  showoff(id) {
    const spot = (p) => ({ x: p[0], z: p[1] });
    switch (id) {
      case 'nationgate':
        return { cat: 'new', at: () => [spot(N.lighthouse)], text: () => ['참치 나라!', '나라 깃발을 올렸어요'], h: 3.8, r: 2.4 };
      case 'fleet':
        return { cat: 'new', at: () => [spot(N.fleetB.stand)], text: () => ['손님 배가 한 가지씩 사요', `다 채우면 ${E.fleet.payMult}배 + 팁`], h: 1.8 };
      case 'whalecook':
        return { cat: 'help', at: () => [this.oven.cook], text: () => [`고래 스테이크 ${E.grill.cookTime}초에 하나`, '요리사가 대신 구워요'] };
      case 'whalecart':
        return { cat: 'help', at: () => [this.cart && this.cart.md.root], text: () => [`${E.cart.carry}접시씩`, 'ㄷ자 가판으로 날라요'] };
      case 'whalewatch':
        return { cat: 'speed', at: () => [this.tower], text: () => `고래 ${E.watch.every[0]}~${E.watch.every[1]}초마다`, h: 3.6 };
      default:
        return null;
    }
  }

  // 화면 과녁: 새 부두와 배 C 배 칸까지(동쪽), 손님 배가 대는 북쪽 바다까지
  cameraBounds(cb) {
    cb.x1 = Math.max(cb.x1, N.pier.x1 - 1.0);
    cb.z0 = Math.min(cb.z0, N.pier.z0 + 0.6);
    // 손님 배가 와 있는 동안은 세로 화면에서도 싣는 칸과 배 셋이 함께 보이게 화면을 배 칸(z −13.6)까지 올린다.
    // 세로 화면(game.view.k)에서 부두 위에 있으면 과녁을 배 칸 쪽(z −12.4 북쪽)에 붙잡는다: 배가 화면 위 가장자리 대신 위쪽 가운데에 든다
    if (this.fleetNear()) {
      cb.z0 = Math.min(cb.z0, N.berths[1][1] + 1.0);
      const v = this.game.view;
      const k = v && Number.isFinite(v.k) ? v.k : 0;
      if (k > 0 && this.game.player.z <= N.pier.z1) cb.z1 = Math.min(cb.z1, cb.z1 + (N.berths[1][1] + 1.2 - cb.z1) * k);
    }
  }

  // 손님 배가 오는 중·와 있고 플레이어가 나라 항구(부두·새 부두)에 있나: 화면을 배 쪽으로 넓힌다(cameraBounds·camDistMult)
  fleetNear() {
    const F = this.fleet;
    if (!F || (F.state !== 'warn' && F.state !== 'live')) return false;
    const p = this.game.player;
    return p.x >= N.hub[0] - 6 && p.x <= N.pier.x1 + 1 && p.z <= N.pier.z1 + 2;
  }

  // 손님 배 동안 나라 항구에서는 화면을 조금 멀리(세로 화면일수록: game.view.k, 가로는 그대로 넉넉하다)
  camDistMult() {
    if (!this.fleetNear()) return 1;
    const v = this.game.view;
    const k = v && Number.isFinite(v.k) ? v.k : 1;
    return 1 + 0.22 * k;
  }

  // 강화 줄 겉모양(mastery.js apply가 quiet 안에서 부른다): 고래 강화 Lv.1 색 · Lv.3 금테 · Lv.5 금박
  setMasteryLv(trackId, lv) {
    if (trackId !== 'whale') return;
    this.lookLv = lv;
    this.setWhaleLv(lv);
  }

  // ── 저장 ──
  serialize() {
    const O = this.oven;
    // 수레 품의 스테이크는 꺼내는 칸 몫, 화덕 속(굽는 중) 고기는 넣는 칸 몫
    const flags = [...O.out.goldFlags(), ...(this.cart?.h.carry.items.filter((m) => m.userData.kind === 'whalesteak').map((m) => m.userData.gold ? 1 : 0) || []), ...(this.whaleLane?.goldFlags() || [])];
    const inn = O.in.count + (O.state === 'bake' ? O.batch : 0);
    return {
      meat: this.heap.count,
      inn,
      out: flags.length,
      gold: flags.filter(Boolean).length,
      fleet: this.fleet ? this.fleet.serialize() : null,
      wc: this.whaleCatches,
      made: this.made,
      bt: this.boatTuna,
      ever: this.everMeat ? 1 : 0,
      // 손님 배가 낸 돈은 불러온 뒤에도 새 부두 돈다발에 남는다.
      cash: this.pierCash ? this.pierCash.serialize() : undefined,
    };
  }

  restore(d) {
    const g = this.game;
    if (!d || typeof d !== 'object') return;
    const O = this.oven;
    const cap = (v, max) => Math.max(0, Math.min(max, Math.floor(finiteNum(v)) || 0));
    // 넣는 칸은 굽던 고기(handBatch덩이까지)를 더해 저장된다: 칸에 안 드는 몫은 고기 더미로(깔판 상한 위는 천막 안에 기다린다)
    const inn0 = cap(d.inn, E.grill.inCap + E.grill.handBatch);
    const inn = Math.min(inn0, E.grill.inCap);
    const meat = cap(d.meat, 999) + inn0 - inn;
    if (meat > 0) this.heap.add(meat, null, true);
    for (let i = 0; i < inn; i++) {
      const m = g.pools.take('whalemeat');
      g.scene.add(m);
      O.in.add(m, { instant: true });
    }
    // 사람이 돌려놓은 것과 수레에 실었던 몫도 꺼내는 칸으로 접는다.
    const out = cap(d.out, STEAK_RETURN_CAP + E.cart.carry + (this.whaleLane?.max || 0));
    const gold = cap(d.gold, out);
    for (let i = 0; i < out; i++) {
      const m = g.pools.take('whalesteak', i < gold);
      g.scene.add(m);
      O.out.add(m, { instant: true });
    }
    this.everMeat = d.ever === 1 || meat + inn + out > 0;
    if (this.pierCash && d.cash !== undefined) this.pierCash.restore(d.cash);
    this.payOldLiners(d.liners);
    this.whaleCatches = cap(d.wc, 9999);
    this.made = cap(d.made, 999999);
    this.boatTuna = cap(d.bt, 999999);
    if (this.fleet) this.fleet.restore(d.fleet);
    // 다리 소라 줄은 놀러 온 고래(3·4단계)만: 잡은 고래 수를 되살린 뒤 다시 센다
    if (g.whale && g.whale.syncTrophy) g.whale.syncTrophy();
    this.decorate(this.finaleK(), false);
  }

  // 옛 저장의 대 있던 여객선: 실은 것을 제값(가득 배율 없이)으로 한 번 부두 돈다발에 쏟고 여객선은 잊는다.
  // 주문보다 많이 실은 수와 엉뚱한 값은 버린다(돈이 생기지 않게: 실은 물건 값만)
  payOldLiners(list) {
    const g = this.game;
    if (!this.pierCash) return 0;
    let v = 0;
    for (const L of asList(list)) {
      const open = L && typeof L === 'object' ? L.open : null;
      if (!open || typeof open !== 'object' || !open.order || typeof open.order !== 'object' || !open.got || typeof open.got !== 'object') continue;
      for (const k of ['canbox', 'kimbap', 'whalesteak', 'moduum']) {
        const want = Math.floor(finiteNum(open.order[k]));
        const n = Math.min(Math.floor(finiteNum(open.got[k])), Number.isFinite(want) ? want : 0, 30);
        if (!(n > 0)) continue;
        const each = g.dishPrice({ userData: { kind: k, gold: false } });
        if (Number.isFinite(each) && each > 0) v += n * each;
      }
    }
    v = Math.round(v);
    if (v > 0) this.pierCash.addBill(v, this.pierCash.group.position, 0, true);
    return v;
  }
}

registerStage('nation', Nation);
