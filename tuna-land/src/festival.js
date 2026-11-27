// 6단계 「참치 페스티벌」 모듈(등록 열쇠 'fest').
// 1단계의 작은 참치 축제가 온 나라의 참치 페스티벌로 돌아온다. 섬 임금님이 시식회 심사위원장이고, 마지막 대연회는 1단계 축제 자리에서 연다.
//   festgate    문(ㄷ 입구): 동쪽 손님 줄 자리가 연회 상(동쪽 막대 바깥)이 되고, 동쪽 눈밭에 큰 왕관을 얹은 불꽃 무대가 솟고, 왕의 길 돌등이
//               궁전부터 차례로 켜지고, 동쪽 막대 안쪽에 연회 차림대가 선다. 연회 상은 상 하나가 한 코스를 함께 먹는다(간판 '2코스 모둠 7/12').
//               문에서는 모둠·고래 스테이크 두 코스가 열리고, 통구이 무대를 사면 뒤에 통구이가 붙는다(코스 셋).
//               모둠은 4단계 모둠 접시대가 차림대 모둠 쟁반으로 바로 밀어 준다(party.setOutlet: 접시대 꺼내는 칸은 더 집는 곳이 아니다),
//               고래 스테이크는 5단계 고래 수레가 차림대로 나른다(nation.setCartTarget). 통구이는 플레이어가 부두 선반에서 들고 온다.
//               손님이 다 받으면 함께 먹고 값을 낸다(연회 돈다발 + 상 끝 금화 더미). skip초 기다린 코스는 받은 만큼만 먹고 건너뛴다(막히지 않는다).
//               그 코스 요리가 어디에도 없으면 기다리지 않고 바로 거른다. 고래가 없는 날만 면한다.
//               고래 스테이크·통구이는 상의 몫(course.share)만 받으면 다 낸 코스다.
//               세 코스를 건너뛰지 않고 다 먹은 손님은 낸 값의 ECON_FEST.course.bonus만큼 더 내고 잔을 든다. 통구이를 먹고 떠난 손님을 끝 조건(roastFed)에 센다.
//   roaststage  통구이 무대: 2단계 해체쇼 무대가 제자리에서 꼬치틀이 된다. 잡은 대왕 참치를 통째로 굽는다(통구이 돌리기 발판에 서 있으면
//               빨리 익는다). 부두 선반에 ECON_FEST.roast.plates접시를 내고 reserve접시는 시식회 몫으로 남긴다. 대왕 참치가 더 자주 온다(giant.js everyRange).
//   tasting     임금님 시식회(src/stagekit.js EventDirector). 섬 임금님과 심사 셋(선장·미식가·이웃 촌장)이 연회 상 가운데
//               귀빈 자리에 앉는다. dur초 안에 넷에게 차림(열린 코스, 고래가 넷만큼 없으면 고래 스테이크를 뺀다. 통구이는 모자라도 넣는다:
//               시식회 동안 굽고 날라 채운다)을 준비된 순서로. 임금님 자리 발판에 서 있으면 든 것(없으면 차림대·통구이 몫)이 간다.
//               넷 다 '만점!'이면 payMult배 + tip이다. 놓치면 무엇이 모자랐는지 알리고, tasting.pity.after번 내리 놓친 다음 시식회는 통구이를 뺀다.
//               최근에 움직인 플레이어가 있을 때 시작한다(ECON_FEST.tasting.moved). 막혀 있으면 할 일 줄이 까닭을 말한다(waitWhy).
//   roastmaster 통구이 장인(꼬치를 대신 돌린다)
//   banquet     끝(대연회). 1단계 축제 자리에서 패드에 돈을 낸 만큼 축제 고리(다리 → 마을 → 항구)에 만국기가 켜진다. 열면 1~6단계 손님이
//               ㄷ 앞을 행진하고, 배들이 만선기로 돌고, 불꽃 무대 왕관이 빛나며 불꽃, 화면이 왕의 길을 한 번 훑는다. 카드는 game이 맡는다
// 임금님 자리와 통구이 발판은 움직이지 않은 시간이 ECON_FEST.doze초에 이르면 멈춘다('졸고 있어요').
// 할 일 줄(todo, 3줄까지)은 todo()가 짓고, 차림대·선반은 음식 깃발을 단다.
// 저장(serialize/restore): 값을 아직 안 낸 요리(차림대로 날아가던 것·상 위 접시·시식회 접시)는 차림대 쟁반으로 접는다(상한 위로도 받는다).
// 상의 손님은 저장하지 않는다(불러오면 새 손님이 앉는다). 굽던 통구이는 익은 정도째 되살린다.
// 옛 저장(없앤 대뱃살 코스·축제 썰매)의 대뱃살 접시는 섬 대뱃살 카운터로(넘치면 버린다), 썰매 짐 가운데 코스 요리는 쟁반으로, 김밥은 말이대 꺼내는 칸으로 돌린다
import * as THREE from 'three';
import { registerStage, StageModule, stageIds, stageByKey, DOOR_TEACH } from './stages.js';
import { EventDirector, EVENT_NAME } from './stagekit.js';
import { DECK_Y, CAMERA, ECON, FEST, KINGDOM, MARKET, HARPOONS, inZone, finiteNum, asList } from './config.js';
import { Stack, layouts } from './stack.js';
import { CashPile } from './cash.js';
import { makeTuna, disposeTuna } from './art/tunaProxy.js';
import { makeFootButton, pressFootButton } from './art/machines.js';
import { STAGE as SHOW_STAGE } from './art/market.js';
import { SurvivorBatch, Survivor, look, randomCivilianLook, SKINS, HEAD_TOP } from './art/survivor.js';
import { kingLook, nobleLook, touristLook, gourmetLook } from './art/people.js';
import { crownMesh } from './art/kingdom.js';
import { DISH_H } from './art/dishes.js';
import {
  COURSE_COLORS,
  COURSE_NAMES,
  STATION,
  ROAST_RIG,
  roastAssets,
  setRoastLook,
  makeBanquetTable,
  makeSettings,
  makeSoupBowls,
  makeTableSign,
  makeCourseStation,
  makeFireStage,
  makeStoneLanterns,
  makeRoastRig,
  makeRoastShelf,
  makeFlagLine,
  makeCoinHeap,
  makeHerderBoat,
  FEST_ICONS,
  FEST_SVG,
  courseDot,
} from './art/festival.js';
import { quiet } from './fx.js';
import { Lane } from './lane.js';
import { registerKindArt, KINDS6 } from './pools.js';
import { ICON, workBar } from './ui.js';
import { registerIcon } from './textures.js';
import { clock } from './tide.js';
import { withObj, withSubj } from './josa.js';
import './css/festival.css';

// 패드 그림과 말풍선 그림, 통구이 접시 그림(불러올 때 한 번: 층은 처음 꺼낼 때 quiet 안에서 짓는다)
for (const [k, draw] of Object.entries(FEST_ICONS)) registerIcon(k, draw);
registerKindArt('roast', roastAssets);
if (!ICON.roast) ICON.roast = FEST_SVG.roast;
ICON.course = FEST_SVG.course;

const F = FEST;
const E = () => ECON.fest;
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();

// 코스 셋은 이 차례대로 낸다. 모둠과 고래 스테이크는 문에서, 통구이는 무대 해금으로 열린다.
export const KINDS = ['moduum', 'whalesteak', 'roast'];
const OPEN_BY = { roast: 'roaststage' };
const KIND_IDX = { moduum: 0, whalesteak: 1, roast: 2 };
// 그 코스 요리가 어디에도 없어 바로 거를 때 상 위에 뜨는 말
const ABSENT = { moduum: '모둠이 아직 없어요', whalesteak: '오늘은 고래가 없어요', roast: '통구이가 아직 없어요' };
// 봇 안내 말(game.js: HINTS[why] || hint)
const BOT_HINT = {
  festCourse: '코스 요리를 연회 차림대에 놓아요',
  festVip: '임금님 자리 발판에 서요',
  festTurn: '통구이 돌리기 발판에 서요',
  festRoast: '통구이를 선반에서 들어요',
  festFetch: '코스 요리를 가지러 가요',
};
// 임금님 자리 발판에 서 있으면 이 간격(초)으로 한 접시씩 심사위원에게 간다
const PULL = 0.3;
// 걷는 사람들(손님·심사·행진)의 걸음
const WALK = 2.6;

// 이 판의 그림·손님 생김새 난수(게임 난수와 따로: 같은 차례면 같은 손님)
let seed = 0x2545f491;
const rnd = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const pick = (a) => a[Math.floor(rnd() * a.length)];

function festBatch(game, key, variant, cap) {
  const B = game.people.batches;
  if (!B[key]) B[key] = quiet(() => new SurvivorBatch(game.scene, variant, cap, { shadow: false }));
  return B[key];
}

// 1~6단계 손님 옷이 섞인다. 캠프 손님 · 관광객 · 귀족 · 파티 손님(밝은 파카) · 나라 마을 사람(남색·깃발 색) · 페스티벌 손님(금·붉은색).
function guestLook(i) {
  switch (i % 6) {
    case 0:
      return randomCivilianLook(rnd);
    case 1:
      return touristLook(rnd);
    case 2:
      return nobleLook(rnd);
    case 3:
      return look({ coat: pick(['#ff6f91', '#7bd389', '#ffb347', '#6fb7ff']), hat: pick(['#ffd34d', '#ff5d5d', '#5fd1ff']), pants: '#4a4f6a', skin: pick(SKINS) });
    case 4:
      return look({ coat: pick(['#2f4b6e', '#3a6ea5', '#1f5f7a']), hat: pick(['#d9564c', '#f4f1ea']), pants: '#3a3f55', skin: pick(SKINS) });
    default:
      return look({ coat: pick(['#c0303f', '#e2b13c', '#8a2be2']), hat: pick(['#f2c14e', '#fff3c0']), pants: '#4a3a2a', skin: pick(SKINS) });
  }
}

// 줄을 따라 걷는 사람(손님·심사·행진). path: [[x, z], …], 끝에서 face(라디안)를 본다
class Walker {
  constructor(a, path, speed = WALK, face = null) {
    this.a = a;
    this.path = path;
    this.i = 0;
    this.speed = speed;
    this.face = face;
    this.done = path.length === 0;
  }

  update(dt) {
    const r = this.a.root.position;
    let sp = 0;
    if (!this.done) {
      const [tx, tz] = this.path[this.i];
      const dx = tx - r.x;
      const dz = tz - r.z;
      const d = Math.hypot(dx, dz);
      const step = this.speed * dt;
      if (d <= step) {
        r.x = tx;
        r.z = tz;
        this.i++;
        if (this.i >= this.path.length) this.done = true;
      } else {
        r.x += (dx / d) * step;
        r.z += (dz / d) * step;
        const yaw = Math.atan2(dx, dz);
        const ry = this.a.root.rotation;
        ry.y += Math.atan2(Math.sin(yaw - ry.y), Math.cos(yaw - ry.y)) * Math.min(1, dt * 10);
      }
      sp = this.speed;
    } else if (this.face !== null) {
      const ry = this.a.root.rotation;
      ry.y += Math.atan2(Math.sin(this.face - ry.y), Math.cos(this.face - ry.y)) * Math.min(1, dt * 8);
    }
    this.a.update(dt, sp, false);
  }
}

// 지폐로 나눠 돈다발에 쏟는다(5000달러에 한 장꼴, 최대 n장)
function payBills(cash, total, from, n = 12) {
  if (!(total > 0)) return;
  const bills = Math.min(n, Math.max(1, Math.round(total / 5000)));
  const each = Math.floor(total / bills);
  for (let i = 0; i < bills; i++) cash.addBill(i === bills - 1 ? total - each * (bills - 1) : each, from, i * 0.04);
}

// ───────────── 연회 상 하나(손님 n명이 한 코스를 함께 먹는다) ─────────────
// empty(다음 손님을 기다린다) → arrive(손님이 걸어와 앉는다) → wait(지금 코스를 받는다: 간판 '2코스 모둠 7/12', skip초 넘으면 받은 만큼만)
// → eat(함께 먹고 값을 낸다) → 다음 코스 또는 leave(셋을 다 먹었으면 잔을 들고 코스 값 +bonus, 일어나 나간다) → empty.
// 요리가 없어 바로 거른 코스는 고래 스테이크만 면한다. 모둠·통구이는 건너뛴 것으로 센다.
class BanquetTable {
  constructor(fest, def, idx) {
    const g = fest.game;
    this.fest = fest;
    this.game = g;
    this.idx = idx;
    this.def = def;
    const len = def.z1 - def.z0;
    const cz = (def.z0 + def.z1) / 2;
    this.cx = def.x;
    this.cz = cz;
    const md = makeBanquetTable(len, def.n);
    md.root.position.set(def.x, DECK_Y, cz);
    g.scene.add(md.root);
    this.md = md;
    this.top = DECK_Y + md.top;
    // 자리(월드): 서쪽 북→남, 동쪽 북→남
    this.seats = md.seats.map((s) => ({
      x: def.x + s.x,
      z: cz + s.z,
      side: s.side,
      setting: [def.x + s.setting[0], cz + s.setting[1]],
      guest: null,
      dish: null,
      sent: false,
      ate: 0,
      skipped: 0,
      excused: 0,
      paid: 0,
      roast: false,
    }));
    // 간판판을 키우고 올린다(config FEST.signScale·signLift): 폰에서 아랫줄이 읽히고 동쪽 막대 위 작은 간판을 덮지 않게
    const sign = makeTableSign(F.signY + (F.signLift || 0));
    sign.board.scale.setScalar(F.signScale || 1);
    sign.root.position.set(def.sign[0], DECK_Y, def.sign[1]);
    g.scene.add(sign.root);
    this.sign = sign;
    this.signKey = '';
    this.state = 'empty';
    this.t = 1.0 + idx * 2.2;
    this.menu = [];
    this.c = 0;
    this.need = 0;
    this.sent = 0;
    this.got = 0;
    this.arrived = 0;
  }

  get guests() {
    let n = 0;
    for (const s of this.seats) if (s.guest) n++;
    return n;
  }

  // 지금 받는 코스 종류(받을 자리가 남았을 때만)
  wantKind() {
    return this.state === 'wait' && this.sent < this.need ? this.menu[this.c] : null;
  }

  // 손님 하나를 자리로 걸어오게 한다(동쪽 눈밭 → 불꽃 무대 아치 밑 → 상 동쪽 길 → 자리)
  seatGuest(s, i) {
    const g = this.game;
    const a = this.fest.makeActor(guestLook(this.idx * 13 + i + this.fest.guestN++));
    if (!a) return false;
    const [fx, fz] = F.guestFrom;
    a.root.position.set(fx + i * 0.5, DECK_Y, fz + (i % 2 ? 0.3 : -0.3));
    g.scene.add(a.root);
    const path = this.fest.pathToSeat(s);
    s.guest = { a, walk: new Walker(a, path, WALK + (i % 3) * 0.2, s.side > 0 ? -Math.PI / 2 : Math.PI / 2), seated: false };
    return true;
  }

  update(dt) {
    const Ec = E().course;
    const paused = this.fest.cash.full;
    for (const s of this.seats) {
      const G = s.guest;
      if (!G) continue;
      G.walk.update(dt);
      if (!G.seated && G.walk.done && this.state !== 'leave') {
        G.seated = true;
        G.a.root.position.y = DECK_Y - 0.2;
      }
    }
    switch (this.state) {
      case 'empty':
        this.t -= dt;
        if (this.t <= 0) this.arrive();
        break;
      case 'arrive': {
        let seated = 0;
        for (const s of this.seats) if (s.guest && s.guest.seated) seated++;
        if (seated >= this.arrived) this.startCourse(0);
        break;
      }
      case 'wait':
        if (paused) break;
        this.t -= dt;
        if (this.got >= this.need && this.sent >= this.need) this.startEat();
        else if (this.t <= 0) {
          // 막히지 않게: 받은 만큼만 먹고 그 코스는 건너뛴다
          if (this.got > 0) this.startEat();
          else this.skipCourse();
        }
        break;
      case 'eat': {
        if (paused) break;
        this.t -= dt;
        const k = Math.max(0, this.t / Ec.eat);
        for (const s of this.seats) {
          if (!s.dish) continue;
          s.dish.scale.setScalar(Math.max(0.2, 0.35 + 0.65 * k) * STATION.scale * 1.3);
        }
        if (this.t <= 0) this.finishCourse();
        break;
      }
      case 'leave': {
        this.t -= dt;
        let left = 0;
        for (const s of this.seats) {
          const G = s.guest;
          if (!G) continue;
          if (G.walk.done && this.t <= 0) {
            G.a.dispose();
            s.guest = null;
          } else left++;
        }
        if (!left) {
          this.state = 'empty';
          this.t = Ec.gap[0] + rnd() * (Ec.gap[1] - Ec.gap[0]);
        }
        break;
      }
      default:
        break;
    }
    this.drawSign();
  }

  arrive() {
    this.menu = this.fest.courses();
    if (!this.menu.length) {
      this.t = 2;
      return;
    }
    this.arrived = 0;
    this.seats.forEach((s, i) => {
      s.ate = 0;
      s.skipped = 0;
      s.excused = 0;
      s.paid = 0;
      s.roast = false;
      if (this.seatGuest(s, i)) this.arrived++;
    });
    if (!this.arrived) {
      this.t = 3;
      return;
    }
    this.state = 'arrive';
  }

  startCourse(c) {
    this.c = c;
    const kind = this.menu[c];
    if (this.fest.stockOf(kind) <= 0) {
      _p.set(this.cx, DECK_Y + 2.6, this.cz);
      this.game.ui.floatText(_p, ABSENT[kind], 'money');
      const excuse = kind === 'whalesteak';
      for (const s of this.seats) if (s.guest) s[excuse ? 'excused' : 'skipped']++;
      this.nextCourse();
      return;
    }
    this.state = 'wait';
    // 고래 스테이크·통구이처럼 귀한 코스는 상의 몫(course.share)만 받는다
    const share = E().course.share?.[this.menu[c]] ?? 1;
    this.need = Math.ceil(this.guests * share);
    this.sent = 0;
    this.got = 0;
    this.t = E().course.skip;
    for (const s of this.seats) s.sent = false;
  }

  // 날아온 접시 하나를 아직 못 받은 다음 자리에(차림대가 부른다). 돌려주는 값: 받을 자리(없으면 null)
  // 덜 먹은 손님부터 받는다: 코스마다 몇 접시만 와도 같은 손님만 먹지 않고 여러 손님이 먹는다(연회 손님은 먹은 손님만 센다)
  claimSeat() {
    let best = null;
    for (const s of this.seats) {
      if (s.guest && s.guest.seated && !s.sent && (!best || s.ate < best.ate)) best = s;
    }
    if (!best) return null;
    best.sent = true;
    this.sent++;
    return best;
  }

  land(s, m) {
    const g = this.game;
    if ((this.state !== 'wait' && this.state !== 'eat') || m.userData.kind !== this.menu[this.c] || s.dish || !s.guest) {
      // 늦게 닿은 접시(코스가 건너뛰어졌다·손님이 일어났다): 차림대로 되돌린다
      this.fest.station.back(m);
      return;
    }
    s.dish = m;
    this.got++;
    m.scale.setScalar(STATION.scale * 1.3);
    m.position.set(s.setting[0], this.top + 0.04, s.setting[1]);
    m.rotation.set(0, CAMERA.yaw, 0);
    g.audio.pop(s.x, s.z);
  }

  startEat() {
    this.state = 'eat';
    this.t = E().course.eat;
    for (const s of this.seats) if (s.guest && s.dish) s.guest.a.play('interact');
  }

  skipCourse() {
    const g = this.game;
    for (const s of this.seats) if (s.guest) s.skipped++;
    _p.set(this.cx, DECK_Y + 2.6, this.cz);
    g.ui.floatText(_p, `${COURSE_NAMES[KIND_IDX[this.menu[this.c]]]} 건너뛰었어요`, 'money');
    this.nextCourse();
  }

  // 함께 먹었다: 받은 자리마다 그 요리 값을 낸다(연회 돈다발로). 접시는 치운다
  finishCourse() {
    const g = this.game;
    const kind = this.menu[this.c];
    let total = 0;
    let plates = 0;
    // 그 코스의 몫을 다 받았으면 못 받은 손님은 건너뛴 게 아니다(몫이 상의 일부인 코스)
    const served = this.got >= this.need;
    for (const s of this.seats) {
      if (!s.guest) continue;
      if (s.dish) {
        const v = this.fest.coursePrice(s.dish);
        total += v;
        plates++;
        s.paid += v;
        s.ate++;
        if (kind === 'roast') s.roast = true;
        g.pools.release(s.dish);
        s.dish = null;
      } else if (served) s.excused++;
      else s.skipped++;
    }
    if (total > 0) {
      _p.set(this.cx, this.top + 0.6, this.cz);
      this.fest.pay(total, _p, kind, 12, plates);
      _p.y = DECK_Y + 2.7;
      g.ui.floatText(_p, `+$${total.toLocaleString('en-US')}`, 'money');
    }
    this.nextCourse();
  }

  nextCourse() {
    if (this.c + 1 < this.menu.length) this.startCourse(this.c + 1);
    else this.leave();
  }

  // 연회를 마쳤다: 셋을 다 먹은 손님은 잔을 들고 코스 값 +bonus. 한 접시라도 먹은 손님은 연회 손님(feasted), 통구이를 먹은 손님은 끝 조건(roastFed)에 센다
  leave() {
    const g = this.game;
    const st = g.stats;
    let bonus = 0;
    let fulls = 0;
    let n = 0;
    let fed = 0;
    const all = this.menu.length >= KINDS.length;
    for (const s of this.seats) {
      if (!s.guest) continue;
      if (s.roast) n++;
      if (s.ate > 0) fed++;
      if (all && s.ate + s.excused >= this.menu.length && s.skipped === 0) {
        bonus += Math.round(s.paid * E().course.bonus);
        fulls++;
        s.guest.a.cheer(2.0);
      }
    }
    if (fed > 0) st.feasted = (st.feasted || 0) + fed;
    if (n > 0) {
      st.roastFed = (st.roastFed || 0) + n;
      this.fest.feastedNow(n);
    }
    if (bonus > 0) {
      _p.set(this.cx, this.top + 0.6, this.cz);
      this.fest.pay(bonus, _p, 'course');
      _p.y = DECK_Y + 3.1;
      g.ui.floatText(_p, `${fulls}명 코스 다 먹었어요! +$${bonus.toLocaleString('en-US')}`, 'money tip big');
      g.audio.orderDone();
      this.fest.burst(this.cx, this.cz, 0.6);
    }
    this.state = 'leave';
    this.t = bonus > 0 ? 1.6 : 0.4;
    for (const s of this.seats) {
      const G = s.guest;
      if (!G) continue;
      G.a.root.position.y = DECK_Y;
      G.walk = new Walker(G.a, this.fest.pathFromSeat(s), WALK);
    }
  }

  drawSign() {
    let title = '';
    let sub = '';
    let color = '#7a1f2a';
    let k = null;
    if (this.state === 'wait' || this.state === 'eat') {
      const kind = this.menu[this.c];
      color = COURSE_COLORS[KIND_IDX[kind]];
      // 큰 줄은 요리 이름, 아랫줄이 몇 코스·받은 수(폰에서도 요리 이름이 읽히게: makeTableSign)
      title = COURSE_NAMES[KIND_IDX[kind]];
      sub = this.state === 'eat' ? `${this.c + 1}코스 · 맛있게 먹어요` : `${this.c + 1}코스 · ${this.got}/${this.need}`;
      if (this.state === 'wait') k = Math.ceil((this.t / E().course.skip) * 10) / 10;
    } else if (this.state === 'arrive') {
      title = '손님이 앉아요';
    } else if (this.state === 'leave') {
      title = '잘 먹었어요!';
    } else title = '연회 상';
    const key = `${title}|${sub}|${k}`;
    if (key === this.signKey) return;
    this.signKey = key;
    this.sign.draw({ title, sub, color, k });
  }

  // 저장: 아직 값을 안 낸 상 위 접시의 [종류, 황금]
  pending(out) {
    for (const s of this.seats) if (s.dish) out.push([s.dish.userData.kind, s.dish.userData.gold ? 1 : 0]);
  }

  redraw() {
    this.signKey = '';
  }
}

// ───────────── 연회 차림대(동쪽 막대 안쪽 가운데) ─────────────
// 쟁반 셋(코스마다): 들고 온 코스 요리를 놓는 곳. 지금 열린 코스 요리만 받는다. 쟁반에서 그 코스를 받는 상(먼저 기다린 상)으로 날아간다.
// 모둠 쟁반은 4단계 모둠 접시대가 바로 채우고(party.setOutlet), 고래 스테이크는 5단계 고래 수레가 cartSink로 놓는다(nation.setCartTarget).
// 손으로 놓는 칸의 깃발은 손으로 들고 올 코스(고래 스테이크 · 통구이)다
class CourseStation {
  constructor(fest, animate) {
    const g = fest.game;
    this.fest = fest;
    this.game = g;
    const [x, z] = F.courseTable;
    const md = makeCourseStation();
    md.root.position.set(x, DECK_Y, z);
    g.scene.add(md.root);
    this.md = md;
    g.obstacles.push({ x, z, r: STATION.r + 0.05 });
    const cap = E().course.tray;
    this.trays = {};
    KINDS.forEach((k, i) => {
      this.trays[k] = new Stack(g, md.trays[i], layouts.tower(DISH_H), cap);
    });
    this.zone = F.courseZone;
    this.stand = F.courseStand;
    this.decal = g.zoneDecal(this.zone, { color: 'rgba(255,214,110,0.95)', fill: 'rgba(255,190,80,0.16)' }, animate);
    this.dispatchT = 0;
    // 상으로 날아가는 접시(저장이 쟁반으로 접는다)
    this.flying = new Set();
    this.sink = {
      kind: 'course',
      zone: this.zone,
      stand: this.stand,
      accepts: (k) => fest.courseOpen(k),
      canAccept: (k) => fest.courseOpen(k) && this.trays[k].space() > 0,
      push: (m) => this.put(m),
      refuse: () => '연회 차림대는 코스 요리만 받아요',
      fullText: (k) => `${COURSE_NAMES[KIND_IDX[k]]} 쟁반이 꽉 찼어요`,
      key: this,
      flag: () => fest.courses().filter((k) => k !== 'moduum'),
    };
    g.sinks.push(this.sink);
    // 5단계 고래 수레가 고래 스테이크를 놓는 곳(g.sinks에는 없다: 플레이어 칸은 위 sink)
    const whale = this.trays.whalesteak;
    this.cartSink = {
      kind: 'whalesteak',
      zone: this.zone,
      stand: this.stand,
      canAccept: () => fest.courseOpen('whalesteak') && whale.space() > 0,
      push: (m) => whale.add(m, { dur: 0.3, arc: 0.8 }),
      key: whale,
      // 왕의 길 동쪽 끝에서 ㄷ 입구로 들어와 김밥 말이대를 비켜 차림대로(ㄷ 동쪽 막대 길과 같다)
      via: F.cartVia,
      back: [...F.cartVia].reverse(),
    };
    this.made = 0;
    if (animate) g.popIn(md.root, 0.7);
  }

  put(m) {
    const k = m.userData.kind;
    this.trays[k].add(m, { dur: 0.3, arc: 0.8 });
    this.fest.firstDrop = true;
  }

  // 늦게 닿은 접시를 쟁반으로(넘쳐도 받는다)
  back(m) {
    const k = m.userData.kind;
    const T = this.trays[k];
    if (!T) {
      this.game.pools.release(m);
      return;
    }
    const cap = T.capacity;
    T.capacity = Math.max(cap, T.count + 1);
    T.add(m, { dur: 0.4, arc: 1.0 });
    T.capacity = cap;
  }

  count(k) {
    return (this.trays[k]?.count || 0) + (this.lane?.count(k) || 0);
  }

  // 시식회는 쟁반이 비면 레인 위 접시도 가져간다.
  take(k, fromLane = false) {
    const m = this.trays[k]?.take() || (fromLane ? this.lane?.take(k) : null);
    if (!m) return null;
    this.game.scene.attach(m);
    m.scale.setScalar(1);
    return m;
  }

  addLane(animate) {
    if (this.lane) return;
    this.lane = new Lane(this.game, { ...F.banquetLane, ...E().banquetLane }, animate);
    this.stops = this.fest.tables.map((table) => ({ table, s: this.lane.md.offsetAt(15, table.cz) }));
    this.nextLaneKind = 0;
  }

  laneKeep(k) {
    const T = this.fest.tasting;
    if (!T?.live || !T.menu.includes(k)) return 0;
    return T.state === 'warn' ? T.judges.length : T.remaining(k);
  }

  updateLane(dt) {
    const L = this.lane;
    L.update(dt, (m, from, to) => {
      const k = m.userData.kind;
      for (const { table, s } of this.stops) {
        if ((s - from + L.md.len) % L.md.len > to - from || table.wantKind() !== k) continue;
        if (this.count(k) <= this.laneKeep(k)) return false;
        const seat = table.claimSeat();
        if (!seat) continue;
        this.send(table, seat, m);
        return true;
      }
      return false;
    });
    if (this.dispatchT > 0 || !L.canLoad()) return;
    for (let i = 0; i < KINDS.length; i++) {
      const idx = (this.nextLaneKind + i) % KINDS.length;
      const k = KINDS[idx];
      if (!this.trays[k].count || this.count(k) <= this.laneKeep(k)) continue;
      const need = this.fest.tables.reduce((n, T) => n + (T.wantKind() === k ? T.need - T.sent : 0), 0);
      // 기다리던 코스가 바뀌어도 다른 요리가 탈 자리를 남긴다.
      const cap = Math.floor((L.max + KINDS.length - 1 - idx) / KINDS.length);
      if (L.count(k) >= Math.min(need, cap)) continue;
      L.load(this.take(k), { dur: 0.3, arc: 0.55 });
      this.dispatchT = L.every;
      this.nextLaneKind = (idx + 1) % KINDS.length;
      return;
    }
  }

  update(dt) {
    this.dispatchT -= dt;
    if (this.lane) return this.updateLane(dt);
    if (this.dispatchT > 0) return;
    // 상마다 지금 받는 코스가 쟁반에 있으면 한 접시씩(먼저 기다린 상 = 남은 시간이 적은 상부터)
    let best = null;
    for (const T of this.fest.tables) {
      const k = T.wantKind();
      // 임금님 자리 발판에 서 있고 심사위원이 그 요리를 기다리면 심사위원 몫이 먼저(발판이 쟁반에서 가져간다)
      if (!k || !this.trays[k].count || (this.fest.tastingWants(k) && this.fest.tasting.onPad)) continue;
      if (!best || T.t < best.t) best = T;
    }
    if (!best) return;
    const s = best.claimSeat();
    if (!s) return;
    const k = best.menu[best.c];
    const m = this.take(k);
    if (!m) return;
    this.dispatchT = 0.12;
    this.send(best, s, m);
  }

  send(table, seat, m) {
    const g = this.game;
    m.scale.setScalar(STATION.scale);
    this.flying.add(m);
    g.tweens.fly(m, _q.set(seat.setting[0], table.top + 0.04, seat.setting[1]), {
      dur: 0.6,
      arc: 1.3,
      onDone: () => {
        this.flying.delete(m);
        table.land(seat, m);
      },
    });
    g.audio.whoosh();
  }

  serialize(out) {
    for (const k of KINDS) for (const f of this.trays[k].goldFlags()) out.push([k, f]);
    for (const m of this.flying) out.push([m.userData.kind, m.userData.gold ? 1 : 0]);
    for (const { m } of this.lane?.items || []) out.push([m.userData.kind, m.userData.gold ? 1 : 0]);
  }
}

// ───────────── 통구이 무대(2단계 해체쇼 무대를 제자리에서) ─────────────
// idle → roast(꼬치에 꿴 대왕 참치가 돈다. 돌리기 발판에 서 있거나 장인이 돌리면 turnMult배 빨리 익는다) → serve(통구이 plates접시가
// 부두 선반으로 하나씩) → idle. 선반은 시식회 몫 reserve접시를 남긴다(시식회가 그 몫을 받는다)
class RoastStage {
  constructor(fest, animate) {
    const g = fest.game;
    this.fest = fest;
    this.game = g;
    const [sx, sz] = MARKET.stage.pos;
    const top = DECK_Y + SHOW_STAGE.top;
    const rig = makeRoastRig();
    rig.root.position.set(sx, top, sz);
    g.scene.add(rig.root);
    this.rig = rig;
    this.spitAt = new THREE.Vector3(sx, top + ROAST_RIG.spitY, sz);
    this.dressStage();
    // 부두 선반
    const R = F.roast;
    const shelf = makeRoastShelf();
    shelf.root.position.set(R.shelf[0], DECK_Y, R.shelf[1]);
    shelf.root.rotation.y = 0;
    g.scene.add(shelf.root);
    g.obstacles.push({ x0: R.shelf[0] - 0.62, x1: R.shelf[0] + 0.62, z0: R.shelf[1] - 0.42, z1: R.shelf[1] + 0.42 });
    const ES = E().roast;
    this.shelf = new Stack(g, shelf.anchor, layouts.grid(2, 2, 0.95, 0.66, DISH_H * 1.05, 0, 0, 0), ES.shelfCap);
    shelf.anchor.scale.setScalar(0.5);
    this.zone = R.zone;
    this.decal = g.zoneDecal(this.zone, { color: 'rgba(255,214,110,0.95)', fill: 'rgba(255,190,80,0.16)' }, animate);
    const carried = () => g.carryCount('roast');
    const tasting = () => fest.tasting ? fest.tasting.remaining('roast') : 0;
    // 차림대 쟁반 빈칸, 또는 통구이 코스를 기다리는 상의 남은 접시(쟁반에 이미 놓인 것 빼고) 중 큰 쪽만큼 든다
    const tables = () => {
      const tray = fest.station.trays.roast;
      let n = 0;
      for (const T of fest.tables) if (T.wantKind() === 'roast') n += T.need - T.sent;
      return Math.max(tray.space(), n - tray.count);
    };
    const want = () => tables() + tasting();
    this.source = {
      kind: 'roast',
      zone: this.zone,
      stand: R.stand,
      stack: this.shelf,
      flag: 'roast',
      canTake: () => carried() < want() && (this.shelf.count > this.reserve() || carried() < tasting()),
      hold: () => carried() >= want() ? '지금 놓을 곳만큼 들 수 있어요' : `시식회 몫 ${ES.reserve}접시는 남겨요`,
    };
    // 놓을 자리가 줄면 남는 접시만 되돌린다. 저장에서 받는 선반 여유 칸까지 쓴다.
    this.back = {
      kind: 'roast',
      zone: this.zone,
      stand: R.stand,
      accepts: (k) => k === 'roast' && carried() > want(),
      canAccept: (k) => this.back.accepts(k) && this.shelf.count < ES.shelfCap + ES.plates,
      push: (m) => this.shelf.add(m, { dur: 0.3, arc: 0.7 }),
      fullText: '통구이 선반이 꽉 찼어요',
    };
    g.sources.push(this.source);
    g.sinks.push(this.back);
    this.btn = quiet(() => makeFootButton());
    this.btn.scale.setScalar(0.8);
    this.btn.position.set(R.turn.x, DECK_Y, R.turn.z);
    g.scene.add(this.btn);
    this.pressed = false;
    this.master = null;
    this.state = 'idle';
    this.p = 0;
    this.left = 0;
    this.gold = false;
    this.fish = null;
    this.glaze = null;
    this.serveT = 0;
    this.fullT = 0;
    this.hook();
    if (animate) {
      g.popIn(rig.root, 0.7);
      g.popIn(shelf.root, 0.6);
      g.popIn(this.btn, 0.6);
    }
    g.ejectFromObstacles(g.player);
  }

  // 해체쇼 무대가 통구이 무대가 되면 간판과 세로 천의 글을 바꾼다. 꼬치틀이 놓이는 자리의 도마는 숨긴다.
  // 무대를 산 순간과 무대가 있는 판을 불러올 때 적용한다.
  dressStage() {
    const g = this.game;
    const S = g.market && g.market.stage;
    if (!S) return;
    const pad = g.padById && g.padById.get('roaststage');
    const name = pad ? pad.def.name : '통구이 무대';
    const md = S.md;
    if (md && md.userData.board) md.userData.board.visible = false;
    if (md && md.userData.setSign) md.userData.setSign(name);
    if (S.banner && S.banner.userData.setText) S.banner.userData.setText(name.replace(/\s*무대$/, ''));
  }

  reserve() {
    return E().roast.reserve;
  }

  cartCount() {
    return this.game.mods.nation?.cart?.h.carry.countOf('roast') || 0;
  }

  hasBatchRoom() {
    return this.shelf.space() >= E().roast.plates + this.left + this.cartCount();
  }

  // 대왕 참치를 무대의 꼬치로 끌어온다. 이미 굽고 있으면 스테이크로 해체한다.
  hook() {
    const G = this.game.giant;
    if (!G) return;
    G.land.copy(this.spitAt);
  }

  begin(gold, p = 0, left = E().roast.plates) {
    const g = this.game;
    this.state = p >= 1 ? 'serve' : 'roast';
    this.p = p;
    this.left = left;
    this.gold = !!gold;
    this.dropFish();
    const f = makeTuna(0.85, this.gold);
    f.rotation.set(0, 0, 0);
    this.rig.spit.add(f);
    f.position.set(0.05, 0, 0);
    this.fish = f;
    const glaze = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: '#8a3e12', roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0, depthWrite: false }));
    glaze.scale.set(1.35, 0.42, 0.34);
    glaze.position.set(-0.1, 0.02, 0);
    this.rig.spit.add(glaze);
    this.glaze = glaze;
    this.paint();
    g.splash(this.spitAt.x, this.spitAt.z, 1.0);
    g.notifyOnce('roast1', '대왕 참치 통구이!', '돌리기 발판에 서 있으면 빨리 익어요', 'gold');
  }

  dropFish() {
    if (this.fish) {
      this.fish.removeFromParent();
      disposeTuna(this.fish);
      this.fish = null;
    }
    if (this.glaze) {
      this.glaze.removeFromParent();
      this.glaze.geometry.dispose();
      this.glaze.material.dispose();
      this.glaze = null;
    }
  }

  paint() {
    if (this.glaze) this.glaze.material.opacity = Math.min(0.85, this.p * 0.9);
  }

  hireMaster(animate) {
    const g = this.game;
    if (this.master) return;
    const btn = this.btn;
    this.btn = null;
    if (btn) {
      if (!animate) btn.removeFromParent();
      else g.tweens.animate(0.3, (k) => btn.scale.setScalar(Math.max(0.01, 0.8 * (1 - k))), { onDone: () => btn.removeFromParent() });
    }
    const a = g.people.makeChef();
    // 장인은 발판 북쪽 부두 끝에서 꼬치를 본다(발판 위에 서면 부두 길이 반으로 막히고 발판 자리에 못 선다)
    const [mx, mz] = F.roast.master;
    a.root.position.set(mx, DECK_Y, mz);
    a.root.rotation.y = Math.atan2(this.spitAt.x - mx, this.spitAt.z - mz);
    a.setActivity('chop');
    g.scene.add(a.root);
    if (animate) g.popIn(a.root);
    this.master = a;
    g.obstacles.push({ x: mx, z: mz, r: 0.35 });
    g.ejectFromObstacles(g.player);
  }

  // 지금 돌리는 손이 있나(장인, 또는 발판에 선 플레이어: 졸면 멈춘다)
  get turning() {
    return !!this.master || (this.pressed && !this.fest.dozing);
  }

  update(dt, t) {
    const g = this.game;
    const ES = E().roast;
    const R = F.roast.turn;
    if (this.btn) {
      this.pressed = inZone(R, g.player.x, g.player.z);
      pressFootButton(this.btn, this.pressed, dt, t);
      if (this.pressed && this.state === 'roast') {
        g.player.faceTo(this.spitAt.x, this.spitAt.z);
        if (this.fest.dozing) g.ui.bubble('roast-doze', _p.set(R.x, DECK_Y + 2.0, R.z), '졸고 있어요 · 조금 움직여요', 'warn');
      }
    }
    if (this.master) this.master.update(dt, 0, false);
    this.flicker(t);
    if (this.state === 'roast') {
      const k = this.turning ? ES.turnMult : 1;
      this.p = Math.min(1, this.p + (dt * k) / ES.time);
      this.rig.spit.rotation.x += dt * (this.turning ? 3.2 : 0.8);
      this.paint();
      if (Math.random() < dt * 6) g.particles.emit(_p.copy(this.spitAt).setY(this.spitAt.y - 0.3), { count: 2, colors: ['#ffb347', '#ff7a1a', '#fff1a8'], speed: 0.8, up: 2.2, size: 0.06, life: 0.6 });
      if (this.pressed || this.master || g.onScreen(this.spitAt.x, this.spitAt.z)) g.ui.bubble('roast-work', _p.set(this.spitAt.x, this.spitAt.y + 1.4, this.spitAt.z), workBar('roast', this.p), 'order work');
      if (this.p >= 1) {
        this.state = 'serve';
        this.serveT = 0.3;
        g.audio.orderDone();
        g.ui.floatText(_p.set(this.spitAt.x, this.spitAt.y + 1.8, this.spitAt.z), `통구이 다 익었어요! ${this.left}접시`, 'money tip big');
        g.cheer(0.6, 1.4);
      }
    } else if (this.state === 'serve') {
      this.serveT -= dt;
      if (this.serveT <= 0) {
        if (this.shelf.full) {
          this.fullT += dt;
          if (this.fullT > 1.5) g.ui.bubble('roast-full', _p.set(F.roast.shelf[0], DECK_Y + 2.0, F.roast.shelf[1]), '통구이 선반이 꽉 찼어요', 'warn');
          this.serveT = 0.2;
        } else {
          this.fullT = 0;
          this.serveT = 0.1;
          this.plate();
        }
      }
    }
  }

  flicker(t) {
    this.rig.setFlames(t, this.state !== 'idle');
  }

  // 한 접시를 선반으로(남은 참치가 줄어든다)
  plate() {
    const g = this.game;
    const m = g.pools.take('roast', this.gold);
    m.position.copy(this.spitAt);
    g.scene.add(m);
    this.shelf.add(m, { dur: 0.45, arc: 1.4 });
    this.left--;
    g.stats.roast = (g.stats.roast || 0) + 1;
    g.audio.pop(this.spitAt.x, this.spitAt.z);
    if (this.fish) {
      const k = Math.max(0.15, this.left / E().roast.plates);
      this.fish.scale.setScalar(k);
      if (this.glaze) this.glaze.scale.set(1.35 * k, 0.42 * k, 0.34 * k);
    }
    if (this.left <= 0) {
      this.dropFish();
      this.state = 'idle';
      this.p = 0;
    }
  }

  serialize() {
    const cargo = this.game.mods.nation?.cart?.h.carry.items || [];
    const shelf = [...this.shelf.goldFlags(), ...cargo.filter((m) => m.userData.kind === 'roast').map((m) => m.userData.gold ? 1 : 0)];
    return { state: this.state, p: Math.round(this.p * 1000) / 1000, left: this.left, gold: this.gold ? 1 : 0, shelf };
  }

  restore(d) {
    if (!d || typeof d !== 'object') return;
    const ES = E().roast;
    const carry = ECON.nation.cart.carry;
    this.shelf.refill(asList(d.shelf), 'roast', ES.plates + carry);
    if (d.state === 'roast' || d.state === 'serve') {
      const p = Math.max(0, Math.min(1, finiteNum(d.p) || 0));
      const left = Math.max(1, Math.min(ES.plates, Math.floor(finiteNum(d.left)) || ES.plates));
      this.begin(d.gold === 1, d.state === 'serve' ? 1 : p, left);
    }
  }
}

// ───────────── 임금님 시식회(사건 감독 'tasting', src/stagekit.js EventDirector) ─────────────
// off → warn(섬 임금님과 심사 셋이 불꽃 무대 아치 밑으로 걸어와 귀빈 자리에 앉는다) → live(dur초: 넷에게 열린 코스를 준비된 순서로)
// → off(일어나 돌아간다). 임금님 자리 발판에 서 있으면 PULL초마다 한 접시: 든 것 → 차림대 쟁반 → (통구이) 무대 선반의 시식회 몫.
// 받은 수(got) = 코스를 다 먹은(만점) 심사위원 수, 바라는 수 = 심사위원 넷(wants). 넷 다 만점이면 바탕이 payMult배 + tip을 곱한다
class Tasting extends EventDirector {
  constructor(fest) {
    const g = fest.game;
    super(g, fest, { name: 'tasting', key: 'fest', cfg: ECON.fest.tasting, stat: 'tastings', missStat: 'tastingsMissed', finale: 'banquet' });
    this.fest = fest;
    this.menu = [];
    this.judges = [];
    this.pullT = 0;
    // 이번 시식회가 통구이를 뺀 쉬운 차림인가(놓친 다음: cfg.pity)
    this.eased = false;
    const P = F.vipPad;
    this.btn = quiet(() => makeFootButton());
    this.btn.scale.setScalar(0.86);
    this.btn.position.set(P.x, DECK_Y, P.z);
    this.btn.visible = false;
    g.scene.add(this.btn);
    this.padLine = { key: '', html: '' };
  }

  get onPad() {
    const p = this.game.player;
    return this.live && inZone(F.vipPad, p.x, p.z);
  }

  title() {
    return '임금님 시식회';
  }

  sub() {
    if (this.eased) return `이번엔 통구이 없이 코스 ${this.menu.length}개 · 임금님 자리 발판에 서요`;
    return `임금님 자리 발판에 서서 코스 ${this.menu.length}개를 내요`;
  }

  // 놓친 다음 시식회는 통구이를 뺀다(cfg.pity.after번 내리 놓치면): 통구이가 늦는 판도 끝(대연회)이 막히지 않게
  easeDue() {
    const P = this.cfg.pity;
    return !!P && this.courseRoast() && this.missRun >= P.after;
  }

  courseRoast() {
    return this.fest.courseOpen('roast');
  }

  // 미뤄진 까닭(stagekit waitWhy: 'busy' · 'idle')을 말로: { text, at } | null. 할 일 줄과 대연회 안내가 읽는다
  waitLine() {
    const why = this.waitWhy();
    if (why === 'idle') return { text: '움직이면 시식회', at: null };
    if (why === 'busy') {
      const key = this.waitOn();
      return { text: key === 'guest' ? '배웅 고래가 지나가면 시식회' : `${withSubj(EVENT_NAME[key] || '큰 사건')} 끝나면 시식회`, at: null };
    }
    return null;
  }

  remaining(kind) {
    if (this.state !== 'live' || !this.menu.includes(kind)) return 0;
    let n = 0;
    for (const J of this.judges) if (!J.served.has(kind)) n++;
    return n;
  }

  wants(kind) {
    return this.remaining(kind) > 0;
  }

  hasDish(kind) {
    const { station, roast } = this.fest;
    return this.game.carryCount(kind) > 0 || station.count(kind) > 0 || (kind === 'roast' && roast && roast.shelf.count > 0);
  }

  startBlock() {
    const g = this.game;
    return this.fest.stillT < this.cfg.moved || g.autopilot?.enabled || g.alwaysPresent ? null : 'idle';
  }

  canStart() {
    return this.startBlock() === null;
  }

  // 차림은 열린 코스. 고래 스테이크는 심사위원 수만큼 있을 때만 넣는다(고래는 운이다). 통구이는 모자라도 넣는다:
  // 시식회 동안 대왕 참치를 굽고 날라 채우는 것이 시식회의 일이다. 놓친 다음(easeDue)은 통구이를 뺀다
  start() {
    const judges = this.fest.vipSeats.length;
    this.eased = this.easeDue();
    this.menu = this.fest.courses().filter((k) => {
      if (k === 'moduum') return true;
      if (k === 'roast') return !this.eased;
      return this.fest.stockOf(k, true) >= judges;
    });
    if (!this.menu.length) {
      this.t = 5;
      return;
    }
    super.start();
    const g = this.game;
    g.audio.fanfare();
    g.buzz([25, 30, 25, 30, 40]);
  }

  // 오는 동안: 심사위원 넷이 걸어와 앉는다
  onWarn() {
    const g = this.game;
    this.judges = [];
    const looks = [kingLook(), look({ coat: '#2f4b6e', hat: '#f4f1ea', pants: '#2a2f3a' }), gourmetLook(rnd), look({ coat: '#8a5634', hat: '#3f7a4f', pants: '#3a2a2a' })];
    const names = ['섬 임금님', '선장', '미식가', '이웃 촌장'];
    this.fest.vipSeats.forEach((s, i) => {
      const a = this.fest.makeActor(looks[i]);
      if (!a) return;
      const [fx, fz] = F.guestFrom;
      a.root.position.set(fx - 6 + i * 0.6, DECK_Y, fz);
      g.scene.add(a.root);
      const crown = i === 0 ? quiet(() => crownMesh(0.1, 0.07)) : null;
      if (crown) {
        crown.position.y = HEAD_TOP * a.size + 0.01;
        a.root.add(crown);
      }
      this.judges.push({ a, s, crown, name: names[i], c: 0, served: new Set(), busy: false, dish: null, eatT: 0, eaten: 0, walk: new Walker(a, this.fest.pathToSeat(s), WALK + 1.2, s.side > 0 ? -Math.PI / 2 : Math.PI / 2), seated: false });
    });
  }

  onLive() {
    this.game.cheer(0.6, 1.4);
  }

  got() {
    let n = 0;
    for (const J of this.judges) if (J.c >= this.menu.length) n++;
    return n;
  }

  onTick(dt) {
    for (const J of this.judges) {
      if (!J.busy || !J.dish) continue;
      J.eatT -= dt;
      J.dish.scale.setScalar(Math.max(0.25, J.eatT / this.cfg.eat) * STATION.scale * 1.3);
      if (J.eatT <= 0) this.eaten(J);
    }
    this.pullT -= dt;
    if (this.pullT <= 0 && this.onPad) this.pull();
  }

  // 기다리는 심사위원에게 아직 안 먹은 코스 중 준비된 것을 한 접시 낸다.
  pull() {
    const g = this.game;
    const c = g.player.carry;
    const ST = this.fest.station;
    const R = this.fest.roast;
    this.pullT = PULL;
    for (const J of this.judges) {
      if (!J.seated || J.busy || J.c >= this.menu.length) continue;
      const k = this.menu.find((kind) => !J.served.has(kind) && this.hasDish(kind));
      if (!k) continue;
      let m = null;
      if (c.countOf(k) > 0) {
        m = c.takeKind(k);
        g.scene.attach(m);
      } else if (ST.count(k) > 0) m = ST.take(k, true);
      else if (k === 'roast' && R && R.shelf.count > 0) {
        m = R.shelf.take();
        g.scene.attach(m);
      }
      if (!m) continue;
      J.served.add(k);
      J.busy = true;
      J.dish = m;
      J.eatT = this.cfg.eat;
      m.scale.setScalar(STATION.scale * 1.3);
      g.tweens.fly(m, _q.set(J.s.setting[0], this.fest.vipTop + 0.04, J.s.setting[1]), { dur: 0.5, arc: 1.2 });
      g.audio.coin(F.vipPad.x, F.vipPad.z, J.served.size + 1);
      g.buzz(12);
      return;
    }
  }

  eaten(J) {
    const g = this.game;
    J.busy = false;
    J.eaten += this.fest.coursePrice(J.dish);
    g.pools.release(J.dish);
    J.dish = null;
    // 앞에서부터 먹은 코스까지만 넘긴다(다 먹었는지는 이 번호로 본다).
    while (J.c < this.menu.length && J.served.has(this.menu[J.c])) J.c++;
    J.a.play('interact');
    if (J.c >= this.menu.length) {
      _p.copy(J.a.root.position).setY(DECK_Y + 2.4);
      g.ui.floatText(_p, `${J.name} 만점!`, 'money tip big');
      J.a.cheer(2);
      g.audio.sparkleNotes(0.1);
    }
  }

  // 받은 요리 값(먹던 접시도 친다)
  value() {
    let total = 0;
    for (const J of this.judges) total += J.eaten + (J.dish ? this.fest.coursePrice(J.dish) : 0);
    return total;
  }

  // 낸 돈은 연회 돈다발로(넷 다 만점이면 바탕이 payMult배 + tip을 곱해 넘긴다)
  payout(total, full) {
    const g = this.game;
    const cx = F.vipTable.x;
    const cz = (F.vipTable.z0 + F.vipTable.z1) / 2;
    if (total > 0) this.fest.pay(total, _p.set(cx, this.fest.vipTop + 0.6, cz), 'course', 24);
    _p.set(cx, DECK_Y + 3.0, cz);
    if (full) {
      const need = g.needGoal('tastings');
      const n = (g.stats.tastings || 0) + 1;
      g.ui.floatText(_p, `+$${total.toLocaleString('en-US')} 시식회 만점!`, 'money tip big');
      g.ui.toast('시식회 만점!', need > 0 && n <= need ? `대연회까지 ${n}/${need}` : `섬 임금님이 $${total.toLocaleString('en-US')} 줬어요`, 'royal');
      g.audio.orderDone();
      g.cheer(1, 2.2);
      g.buzz([30, 40, 30]);
      this.fest.fireworks(10, 0.35);
    } else {
      if (total > 0) g.ui.floatText(_p, `+$${total.toLocaleString('en-US')}`, 'money');
      g.missCue(cx, cz);
      g.ui.toast('섬 임금님이 돌아갔어요', this.missLine(), 'warn');
    }
    return total;
  }

  // 놓친 알림 아랫줄: 처음 모자란 코스(차림 차례로) · 다음엔 어떻게 되나(통구이를 뺄 차례면 미리 말한다).
  // finish가 놓친 수(missRun)를 세기 전에 부른다
  missLine() {
    const k = this.menu.find((kind) => this.judges.some((J) => !J.served.has(kind)));
    const what = k ? `${withSubj(COURSE_NAMES[KIND_IDX[k]])} 모자랐어요` : '시간이 모자랐어요';
    const P = this.cfg.pity;
    const ease = !!P && this.menu.includes('roast') && this.missRun + 1 >= P.after;
    return `${what} · ${ease ? '다음엔 통구이를 빼요' : '다음 시식회를 기다려요'}`;
  }

  // 끝: 접시는 치우고(값은 받았다) 일어나 돌아간다
  onLeave() {
    const g = this.game;
    for (const J of this.judges) {
      if (J.dish) {
        g.pools.release(J.dish);
        J.dish = null;
      }
      J.leaving = true;
      J.a.root.position.y = DECK_Y;
      J.walk = new Walker(J.a, this.fest.pathFromSeat(J.s), WALK + 1.2);
    }
  }

  update(dt, t) {
    const g = this.game;
    super.update(dt);
    for (const J of this.judges) {
      J.walk.update(dt);
      if (!J.seated && !J.leaving && J.walk.done) {
        J.seated = true;
        J.a.root.position.y = DECK_Y - 0.2;
      }
    }
    // 떠난 심사위원은 길 끝에서 사라진다
    if (this.judges.length && this.judges.every((J) => J.leaving && J.walk.done)) {
      for (const J of this.judges) {
        J.crown?.traverse((o) => o.geometry?.dispose());
        J.a.dispose();
      }
      this.judges = [];
    }
    // 임금님 자리 발판: 오는 동안·기다리는 동안만 보이고, 밟으면 눌린다
    const live = this.live;
    if (this.btn.visible !== live) {
      this.btn.visible = live;
      if (live) {
        this.btn.scale.setScalar(0.86);
        g.popIn(this.btn);
      }
    }
    if (!live) return;
    const on = this.onPad;
    pressFootButton(this.btn, on, dt, t);
    if (on) {
      g.player.faceTo(F.vipTable.x, (F.vipTable.z0 + F.vipTable.z1) / 2);
      _p.set(F.vipPad.x, DECK_Y + 2.3, F.vipPad.z);
      g.ui.bubble('vip-pad', _p, this.padHtml(), 'order work');
    }
    if (this.state === 'live') {
      _p.set(F.vipTable.x, DECK_Y + 2.9, (F.vipTable.z0 + F.vipTable.z1) / 2);
      const ratio = Math.max(0, this.tLeft / this.cfg.dur);
      g.ui.bubble('tasting', _p, `${ICON.crown || ''}<b>${this.got()}/${this.judges.length}</b><span class="pat" style="--p:${(Math.ceil(ratio * 20) / 20).toFixed(2)}"></span>`, this.tLeft < this.cfg.almost ? 'order now gourmet late' : 'order now gourmet');
    }
  }

  padHtml() {
    const parts = [];
    for (const J of this.judges) {
      const k = J.dish ? J.dish.userData.kind : this.menu[J.c];
      parts.push(k ? courseDot(KIND_IDX[k], String(this.menu.indexOf(k) + 1)) : '<i class="fest-dot done">✓</i>');
    }
    const key = parts.join('');
    if (key !== this.padLine.key) {
      this.padLine.key = key;
      this.padLine.html = `<span class="fest-judges">${key}</span>`;
    }
    return this.padLine.html;
  }

  // 저장: 심사위원 앞 접시(아직 값을 안 냈다)는 차림대로 접는다(Fest.serialize). 끝나지 않은 시식회는 바탕 규칙대로 놓친 것으로 센다
  pending(out) {
    for (const J of this.judges) if (J.dish) out.push([J.dish.userData.kind, J.dish.userData.gold ? 1 : 0]);
  }

  serialize() {
    const d = super.serialize();
    // 상 위 접시는 차림대로 돌아가니 이미 먹은 값만 적는다.
    if (this.state === 'live') {
      const eaten = this.judges.reduce((sum, J) => sum + J.eaten, 0);
      if (eaten > 0) d.eaten = eaten;
    }
    return d;
  }

  restore(d) {
    super.restore(d);
    const eaten = d?.eaten;
    if (d?.cut !== true || !Number.isSafeInteger(eaten) || eaten <= 0) return;
    const fest = this.fest;
    const max = fest.courses().reduce((sum, kind) => sum + fest.coursePrice({ userData: { kind, gold: true } }), 0) * fest.vipSeats.length;
    if (eaten > max) return;
    const g = this.game;
    fest.cash.restore([eaten]);
    g.addRevenue(eaten);
    g.stats.festRevenue = (g.stats.festRevenue || 0) + eaten;
  }
}

// ───────────── 모듈 ─────────────
export class Fest extends StageModule {
  static ids = stageIds(6);

  // 터를 짓는다(문을 산 순간 또는 불러온 판, quiet 난수 안에서)
  build(animate) {
    const g = this.game;
    this.guestN = 0;
    this.stillT = 0;
    this.lastP = [g.player.x, g.player.z];
    this.firstDrop = false;
    this.deco = {};
    this.loopK = 0;
    this.lv = 0;
    this.goldCoursePaid = false;
    this.goldCoursePending = false;
    this.whaleSeen = g.stats.whaleGolds || 0;
    this.says = {};
    this.burstQ = [];
    // 연회 돈다발(동쪽 막대 안쪽)과 상 끝 금화 더미
    this.cash = new CashPile(g, F.cash, { x: F.cash[0], z: F.cash[1], r: F.cashR }, animate);
    this.coins = makeCoinHeap(48);
    this.coins.mesh.position.set(F.coins[0], DECK_Y, F.coins[1]);
    g.scene.add(this.coins.mesh);
    // 연회 상 둘 + 가운데 귀빈 상
    this.tables = F.tables.map((def, i) => new BanquetTable(this, def, i));
    const V = F.vipTable;
    const vmd = makeBanquetTable(V.z1 - V.z0, V.n, [0, 1, 2, 3], { gap: V.gap, gold: true });
    vmd.root.position.set(V.x, DECK_Y, (V.z0 + V.z1) / 2);
    g.scene.add(vmd.root);
    this.vipMd = vmd;
    this.vipTop = DECK_Y + vmd.top;
    this.vipSeats = vmd.seats.map((s) => ({ x: V.x + s.x, z: (V.z0 + V.z1) / 2 + s.z, side: s.side, setting: [V.x + s.setting[0], (V.z0 + V.z1) / 2 + s.setting[1]] }));
    // 자리 접시와 뼈 국 그릇(코스 강화 Lv.2부터)
    const pts = [];
    const bowls = [];
    for (const T of this.tables) for (const s of T.seats) {
      pts.push([s.setting[0], T.top, s.setting[1]]);
      bowls.push([s.setting[0] - s.side * 0.0, T.top + 0.005, s.setting[1] + 0.3]);
    }
    for (const s of this.vipSeats) {
      pts.push([s.setting[0], this.vipTop, s.setting[1]]);
      bowls.push([s.setting[0], this.vipTop + 0.005, s.setting[1] + 0.26]);
    }
    this.settings = makeSettings(pts);
    g.scene.add(this.settings.root);
    this.bowls = makeSoupBowls(bowls);
    this.bowls.visible = false;
    g.scene.add(this.bowls);
    // 불꽃 무대(큰 왕관)
    const fs = makeFireStage(F.fire.gap);
    fs.root.position.set(F.fire.x, DECK_Y, F.fire.z);
    g.scene.add(fs.root);
    this.fire = fs;
    this.crownY = fs.crown.position.y;
    this.glow = 0;
    // 왕의 길 돌등
    this.lanternPts = this.lanternPoints();
    this.lanterns = makeStoneLanterns(this.lanternPts);
    g.scene.add(this.lanterns.root);
    this.litN = 0;
    this.litT = 0;
    // 연회 차림대
    this.station = new CourseStation(this, animate);
    this.hookFeeds();
    // 사건·설비(해금이 짓는다)
    this.roast = null;
    this.tasting = null;
    this.parade = null;
    this.fleet = null;
    this.sweep = null;
    if (animate) {
      g.riseIn(fs.root, 1.6);
      for (const T of this.tables) g.popIn(T.md.root, 0.7);
      g.popIn(vmd.root, 0.7);
      if (!g.reduceMotion) g.showcase = { x: F.fire.x - 3, z: F.fire.z, t0: g.stats.time, t1: g.stats.time + 3.6 };
      g.audio.fanfare();
    } else this.litN = this.lanternPts.length;
    for (let i = 0; i < this.litN; i++) this.lanterns.setLit(i, 1);
    // 불러온 판: 끝 패드에 낸 돈만큼 축제 고리 꾸밈(restore가 한 번 더 맞춘다)
    this.syncDeco();
  }

  // 모둠 접시대 → 모둠 쟁반, 고래 수레 → 고래 스테이크 쟁반. 접시대 꺼내는 칸은 더 집는 곳이 아니다(통구이를 나르는 길에서 모둠이 실리지 않게)
  hookFeeds() {
    const g = this.game;
    const P4 = g.mods.party;
    const tray = this.station.trays.moduum;
    P4?.setOutlet?.('moduum', () => tray);
    const src = P4?.table?.source;
    const i = src ? g.sources.indexOf(src) : -1;
    if (i >= 0) g.sources.splice(i, 1);
    // 6단계 문부터 손님 배 C의 모둠 주문은 손으로 채울 수 없다: 실은 만큼으로 끊는다(꺼내는 칸이 그 몫을 붙들지 않게)
    g.mods.nation?.fleet?.dropKind?.('moduum');
    g.mods.nation?.setCartTarget?.(() => this.station.cartSink);
  }

  // 왕의 길 돌등 자리: 궁전 문 → 섬 마루 → 다리 난간 → 캠프 z 0 줄 → ㄷ 입구(켜지는 차례). 막는 칸·패드 곁은 비킨다
  lanternPoints() {
    const g = this.game;
    const out = [];
    const [px, pz] = F.palace;
    out.push([px - 0.9, pz + 0.4], [px + 0.9, pz + 0.4]);
    for (let x = -34.0; x <= -25.0; x += 2.3) out.push([x, -2.9]);
    const B = KINGDOM.bridge;
    // 다리는 난간 위에 작은 등(물 위에 뜨지 않게: 난간 줄 위 높이 dy, 크기 0.55)
    const bridge = [];
    for (let x = B.x0 + 0.9; x <= B.x1 - 0.5; x += 2.4) bridge.push([x, B.z0 - 0.02, 0.62, 0.55], [x, B.z1 + 0.02, 0.62, 0.55]);
    for (let x = -8.8; x <= 3.4; x += 2.4) out.push([x, -0.95], [x, 0.95]);
    const [fx, fz] = F.finale;
    const blocked = (x, z) => {
      if (Math.hypot(x - fx, z - fz) < 1.3) return true;
      for (const o of g.obstacles) {
        if (o.r !== undefined) {
          if (Math.hypot(x - o.x, z - o.z) < o.r + 0.35) return true;
        } else if (x > o.x0 - 0.35 && x < o.x1 + 0.35 && z > o.z0 - 0.35 && z < o.z1 + 0.35) return true;
      }
      return false;
    };
    const camp = out.splice(2).filter(([x, z]) => !blocked(x, z));
    // 차례: 궁전 문 둘 → 섬 → 다리 → 캠프(켜지는 차례)
    const island = camp.filter(([x]) => x < KINGDOM.bridge.x0);
    const rest = camp.filter(([x]) => x >= KINGDOM.bridge.x0);
    return [...out, ...island, ...bridge, ...rest];
  }

  // 지금 열린 코스(차례대로): 모둠 · 고래 스테이크 · 통구이(무대)
  courses() {
    const g = this.game;
    return KINDS.filter((k) => !OPEN_BY[k] || g.unlocked.has(OPEN_BY[k]));
  }

  courseOpen(k) {
    if (!KIND_IDX.hasOwnProperty(k)) return false;
    return !OPEN_BY[k] || this.game.unlocked.has(OPEN_BY[k]);
  }

  // 그 코스 요리가 상까지 갈 수 있게 어딘가에 있나(쟁반·날아가는 접시·손, 통구이는 선반·굽는 중, 고래 스테이크는 고래 화덕 넣는 칸·굽는 중·꺼내는 칸·수레,
  // 모둠은 접시대). 시식회 몫으로 남기는 통구이(시식회 밖)와 손님 배 몫 고래 스테이크(nation.steakKeep)는 빼고, 더미의 날고기는 세지 않는다(손으로만 화덕에 간다).
  // 0이면 상은 그 코스를 바로 거른다. tasting: 시식회가 열리면 쓸 수 있는 몫(통구이 남긴 몫까지)
  stockOf(k, tasting = false) {
    const g = this.game;
    let n = this.station.count(k) + g.carryCount(k);
    // 날아가는 접시는 이미 연회 상 손님 몫이다.
    if (!tasting) for (const m of this.station.flying) if (m.userData.kind === k) n++;
    if (k === 'roast') {
      const R = this.roast;
      if (R) {
        const keep = tasting || this.tastingWants('roast') ? 0 : R.reserve();
        n += Math.max(0, R.shelf.count - keep) + R.left + R.cartCount();
      }
    } else if (k === 'whalesteak') {
      const N = g.mods.nation;
      const O = N?.oven;
      let o = 0;
      if (O) o += (O.out?.count || 0) + (O.in?.count || 0) + (O.state === 'bake' ? O.batch || 1 : 0);
      o += (N?.cart?.h?.carry?.countOf('whalesteak') || 0) + (N?.whaleLane?.items.length || 0);
      n += Math.max(0, o - (N?.steakKeep ? N.steakKeep() : 0));
    } else if (k === 'moduum') {
      const T = g.mods.party?.table;
      if (T) n += (T.out?.count || 0) + (T.state === 'press' ? 1 : 0);
    }
    return n;
  }

  hasKind(k) {
    const P = this.game.pools;
    return !!KINDS6[k] || !!(P.layers && P.layers[k]);
  }

  // 시식회가 이 종류를 기다리나
  tastingWants(k) {
    return !!this.tasting && this.tasting.wants(k);
  }

  // 사람 하나(페스티벌 손님 묶음). 묶음이 차면 null
  makeActor(lk) {
    const b = festBatch(this.game, 'festGuests', 'beanie', 64);
    if (b.actors && b.actors.length >= b.capacity) return null;
    return new Survivor(b, lk);
  }

  // 자리로 가는 길: 동쪽 눈밭 → 불꽃 무대 아치 밑 → 상 동쪽 길(x lane) → (서쪽 자리는 상 사이 통로로 돌아) → 자리
  pathToSeat(s) {
    const [fx, fz] = F.guestFrom;
    const lane = F.guestLane;
    const out = [[fx - 4, fz], [lane, fz]];
    if (s.side > 0) out.push([lane, s.z], [s.x + 0.05, s.z]);
    else {
      const aisle = s.z < fz ? F.aisles[0] : F.aisles[1];
      out.push([lane, aisle], [F.guestWest, aisle], [F.guestWest, s.z], [s.x - 0.05, s.z]);
    }
    return out;
  }

  pathFromSeat(s) {
    return this.pathToSeat(s).reverse().concat([[F.guestFrom[0] + 6, F.guestFrom[1]]]).slice(1);
  }

  // 한 코스 한 접시의 값: 그 요리 값 × 연회 손 단계(course.mult) × 코스 강화
  coursePrice(m) {
    const g = this.game;
    const v = g.dishPrice(m);
    return Math.round((Number.isFinite(v) ? v : 0) * E().course.mult * g.dishMult('course'));
  }

  // 연회 돈: 돈다발로 쏟고 매출·판매(강화 패드 추정)에 적는다. n: 판 물건 수(판매 소식 셋째 값: 나라 모듈이 고래 스테이크 수로 센다)
  pay(total, from, kind, bills = 12, n = 1) {
    const g = this.game;
    total = Math.round(total);
    if (!(total > 0)) return;
    payBills(this.cash, total, from, bills);
    g.addRevenue(total);
    g.stats.festRevenue = (g.stats.festRevenue || 0) + total;
    g.emit('sale', kind, total, n);
  }

  feastedNow(n) {
    const g = this.game;
    const need = g.needGoal('roastFed');
    const st = g.stats.roastFed || 0;
    if (need > 0 && st - n < need && Math.floor(st / 12) > Math.floor((st - n) / 12)) {
      g.ui.toast(`통구이 손님 ${Math.min(st, need)}/${need}`, st >= need ? '대연회 손님을 다 모셨어요' : `대연회까지 ${need - st}명 더`);
    }
  }

  // 불꽃: 불꽃 무대 탑 귀퉁이에서 n발(gap초 간격)
  fireworks(n, gap = 0.4) {
    const g = this.game;
    for (let i = 0; i < n; i++) this.burstQ.push(g.stats.time + i * gap);
  }

  burst(x, z, k = 1) {
    const g = this.game;
    quiet(() => g.particles.emit(_p.set(x, DECK_Y + 2.2 + rnd(), z), { count: Math.round(26 * k), colors: ['#ffd34d', '#ff5d5d', '#5fd1ff', '#ffffff', '#7dff9a'], speed: 3.2 * k, up: 1.5, size: 0.09, life: 1.0, gravity: -2.5, drag: 0.8 }));
  }

  launchOne() {
    const g = this.game;
    const L = this.fire.launch;
    const o = L[Math.floor(rnd() * L.length)];
    const x = F.fire.x + o.x + (rnd() - 0.5) * 1.5;
    const z = F.fire.z + o.z + (rnd() - 0.5) * 1.5;
    const y = DECK_Y + 4.5 + rnd() * 2.5;
    const cols = [['#ffd34d', '#fff3c0'], ['#ff5d5d', '#ffd0d0'], ['#5fd1ff', '#e0f7ff'], ['#7dff9a', '#ffffff'], ['#ff8fe0', '#ffffff']][Math.floor(rnd() * 5)];
    quiet(() => g.particles.emit(_p.set(x, y, z), { count: g.reduceMotion ? 18 : 40, colors: [...cols, '#ffffff'], speed: 3.6, up: 0.6, size: 0.1, life: 1.2, gravity: -2.2, drag: 1.1 }));
    if (g.onScreen(x, z)) g.audio.firework();
  }

  onUnlock(id, animate) {
    const g = this.game;
    switch (id) {
      case 'festgate':
        if (animate) {
          this.litN = 0;
          this.litT = 0.6;
          for (let i = 0; i < this.lanternPts.length; i++) this.lanterns.setLit(i, 0);
          this.fireworks(6, 0.45);
        }
        break;
      case 'roaststage':
        if (!this.roast) this.roast = quiet(() => new RoastStage(this, animate));
        // 대왕 참치가 더 자주 온다(giant.js everyRange): 산 순간 다음 대왕 참치도 새 간격 안으로
        if (animate && g.giant && g.giant.state === 'off' && !g.giant.gated) g.giant.t = Math.min(g.giant.t, E().roast.giantEvery[1]);
        break;
      case 'tasting':
        if (!this.tasting) this.tasting = quiet(() => new Tasting(this));
        break;
      case 'banquetlane':
        this.station.addLane(animate);
        break;
      case 'roastmaster':
        if (this.roast) quiet(() => this.roast.hireMaster(animate));
        break;
      case 'banquet':
        this.celebrate(animate);
        break;
      default:
        break;
    }
    // 열린 코스가 바뀌었다(통구이 무대): 다음에 앉는 손님부터 길어진 코스
    if (id === 'roaststage' && animate) {
      _p.set(F.courseTable[0], DECK_Y + 2.6, F.courseTable[1]);
      g.ui.floatText(_p, `코스가 ${this.courses().length}개가 됐어요`, 'money tip');
    }
  }

  // 손으로 집는 칸 가운데 연회 차림대에서 가장 가까운 것
  sourceOf(kind) {
    const g = this.game;
    const [x, z] = F.courseTable;
    let best = null;
    let bd = Infinity;
    for (const s of g.sources) {
      const k = s.kind || (s.stack && s.stack.kind);
      if (k !== kind || !s.stack || !s.stand || !s.zone) continue;
      const d = Math.hypot(s.stand[0] - x, s.stand[1] - z);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  pickableSource(kind) {
    const src = this.sourceOf(kind);
    return src && src.stack.count > 0 && (!src.canTake || src.canTake()) ? src : null;
  }

  // ── 대연회 끝 꾸밈(25·50·75%): 축제 고리를 따라 다리 → 마을 → 항구에 만국기 줄이 켜진다 ──
  finaleStep(id, k, animate) {
    if (id !== 'banquet') return;
    for (let i = 1; i <= k; i++) this.buildDeco(i, animate && i === k);
  }

  buildDeco(k, animate) {
    const g = this.game;
    if (this.deco[k]) return;
    const L = F.loop[['', 'bridge', 'town', 'harbor'][k]];
    if (!L) return;
    const line = quiet(() => makeFlagLine(L, { y: 2.6, sag: 0.35, size: 0.28, poles: true }));
    g.scene.add(line.root);
    this.deco[k] = line;
    this.loopK = Math.max(this.loopK, k);
    if (animate) {
      g.riseIn(line.root, 0.8);
      const [[ax, az], [bx, bz]] = L[0];
      _p.set((ax + bx) / 2, DECK_Y + 2.8, (az + bz) / 2);
      g.ui.floatText(_p, ['', '다리에 만국기', '마을에 만국기', '항구에 만국기'][k], 'money tip');
      for (let i = 0; i < 4; i++) g.after(0.15 * i, () => this.burst(ax + ((bx - ax) * i) / 3, az + ((bz - az) * i) / 3, 0.5));
    }
  }

  syncDeco() {
    const k = this.game.finaleStepOf ? this.game.finaleStepOf('banquet') : 0;
    for (let i = 1; i <= Math.min(3, k); i++) this.buildDeco(i, false);
  }

  // ── 대연회(끝): 1~6단계 손님이 ㄷ 앞을 행진, 배들이 만선기로 돌고, 불꽃 무대 왕관이 빛나며 불꽃, 화면이 왕의 길을 훑는다 ──
  celebrate(animate) {
    const g = this.game;
    for (let i = 1; i <= 3; i++) this.buildDeco(i, false);
    this.glow = 1;
    if (!animate) return;
    this.fireworks(g.reduceMotion ? 8 : 24, 0.33);
    quiet(() => this.startParade());
    quiet(() => this.startFleet());
    for (const T of this.tables) for (const s of T.seats) if (s.guest) s.guest.a.cheer(3);
    g.cheer(1, 3);
    g.audio.fanfare();
    g.buzz([40, 40, 40, 40, 80]);
    // 화면이 연회 상 → 왕의 길 → 다리 → 섬 궁전 쪽으로 훑고 돌아온다(동작 줄이기면 하지 않는다)
    if (!g.reduceMotion) {
      const t0 = g.stats.time;
      this.sweep = { t0, t1: t0 + 5.2, pts: [[F.courseTable[0], F.courseTable[1]], [0.4, 0.4], [-10, -1.2], [-24, -1.6], [-33, -2.2]] };
      g.showcase = { x: F.courseTable[0], z: F.courseTable[1], t0, t1: t0 + 5.6 };
    }
  }

  updateSweep() {
    const S = this.sweep;
    const g = this.game;
    if (!S) return;
    const sc = g.showcase;
    const now = g.stats.time;
    if (!sc || now >= S.t1) {
      this.sweep = null;
      return;
    }
    const u = Math.max(0, Math.min(1, (now - S.t0) / (S.t1 - S.t0)));
    const f = u * (S.pts.length - 1);
    const i = Math.min(S.pts.length - 2, Math.floor(f));
    const e = f - i;
    sc.x = S.pts[i][0] + (S.pts[i + 1][0] - S.pts[i][0]) * e;
    sc.z = S.pts[i][1] + (S.pts[i + 1][1] - S.pts[i][1]) * e;
  }

  startParade() {
    const g = this.game;
    const P = F.parade;
    const out = [];
    const n = P.n;
    for (let i = 0; i < n; i++) {
      const a = this.makeActor(guestLook(i));
      if (!a) break;
      a.root.position.set(P.from[0] + i * 0.9, DECK_Y, P.from[1] + (i % 2 ? 0.35 : -0.35));
      g.scene.add(a.root);
      const stop = P.to[0] + (n - 1 - i) * 0.85;
      out.push({ a, walk: new Walker(a, [[stop, P.to[1] + (i % 2 ? 0.35 : -0.35)]], WALK * 0.8, Math.PI), t: P.stay });
    }
    this.parade = out;
  }

  updateParade(dt) {
    const P = this.parade;
    if (!P) return;
    let left = 0;
    for (const p of P) {
      if (!p.a) continue;
      p.walk.update(dt);
      if (p.walk.done) {
        p.t -= dt;
        if (Math.floor(p.t * 2) % 3 === 0) p.a.cheer(0.8);
        if (p.t <= 0) {
          if (!p.leaving) {
            p.leaving = true;
            p.walk = new Walker(p.a, [[F.parade.from[0] + 8, p.a.root.position.z]], WALK);
          } else {
            p.a.dispose();
            p.a = null;
            continue;
          }
        }
      }
      left++;
    }
    if (!left) this.parade = null;
  }

  // 배 셋이 만선기를 달고 항구 앞바다를 돈다(stay초 뒤 떠난다)
  startFleet() {
    const g = this.game;
    const C = F.fleet;
    const boats = [];
    for (let i = 0; i < 3; i++) {
      const b = makeHerderBoat();
      b.scale.setScalar(1.1);
      g.scene.add(b);
      boats.push({ b, a: (i / 3) * Math.PI * 2 });
    }
    this.fleet = { boats, t: C.stay };
  }

  updateFleet(dt, t) {
    const FL = this.fleet;
    if (!FL) return;
    const C = F.fleet;
    FL.t -= dt;
    const away = FL.t < 0 ? Math.min(1, -FL.t / 4) : 0;
    for (const B of FL.boats) {
      B.a += dt * 0.35;
      const r = C.r + away * 14;
      const x = C.c[0] + Math.cos(B.a) * r;
      const z = C.c[1] + Math.sin(B.a) * r * 0.6 - away * 6;
      B.b.position.set(x, Math.sin(t * 1.5 + B.a) * 0.05, z);
      B.b.rotation.y = -B.a - Math.PI / 2;
    }
    if (away >= 1) {
      for (const B of FL.boats) B.b.removeFromParent();
      this.fleet = null;
    }
  }

  // ── 코스 강화 겉모양: Lv.2 뼈 국 그릇 · Lv.3 자리 접시·통구이 접시 금테 · Lv.5 통구이 금박 ──
  setMasteryLv(trackId, lv, animate) {
    if (trackId !== 'course') return;
    const g = this.game;
    const was = this.lv;
    this.lv = lv;
    this.bowls.visible = lv >= 2;
    this.settings.setRim(lv >= 3);
    quiet(() => setRoastLook({ rim: lv >= 3, leaf: lv >= 5 }));
    if (animate && lv !== was && (lv === 2 || lv === 3 || lv === 5)) {
      for (const T of this.tables) this.burst(T.cx, T.cz, 0.5);
      _p.set(this.tables[0].cx, DECK_Y + 2.9, F.courseTable[1]);
      g.ui.floatText(_p, lv === 2 ? '뼈 국이 곁들여져요' : lv === 3 ? '금테 접시예요' : '통구이에 금박!', 'money tip');
    }
  }

  // 황금 고래(대연회 패드가 뜬 뒤 배웅 손님)를 이기면 마지막 코스가 금빛으로 덮인다: 차림대 통구이 쟁반에 황금 통구이
  goldenCourse() {
    const g = this.game;
    const n = E().goldCourse;
    const ST = this.station;
    const T = ST.trays.roast;
    const cap = T.capacity;
    T.capacity = T.count + n;
    _p.set(KINGDOM.bridge.x1 - 1, DECK_Y + 1.5, -1.6);
    for (let i = 0; i < n; i++) {
      const m = g.pools.take('roast', true);
      m.position.copy(_p);
      g.scene.add(m);
      T.add(m, { dur: 0.9 + i * 0.03, arc: 3.0, delay: i * 0.05 });
    }
    T.capacity = cap;
    g.ui.toast('황금 고래가 왔다 갔어요!', `마지막 코스가 금빛 통구이 ${n}접시`, 'gold');
    this.fireworks(6, 0.3);
  }

  // ── 매 프레임 ──
  update(dt, t) {
    const g = this.game;
    this.t += dt;
    // 움직이지 않은 시간을 센다. 플레이어가 움직였거나 봇·시험 스위치가 켜지면 0으로 돌린다.
    const p = g.player;
    if (Math.hypot(p.x - this.lastP[0], p.z - this.lastP[1]) > 0.02 || (g.autopilot && g.autopilot.enabled) || g.alwaysPresent) this.stillT = 0;
    else this.stillT += dt;
    this.lastP[0] = p.x;
    this.lastP[1] = p.z;
    this.cash.update(dt);
    for (const T of this.tables) T.update(dt);
    this.station.update(dt);
    if (this.roast) this.roast.update(dt, t);
    if (this.tasting) this.tasting.update(dt, t);
    this.updateParade(dt);
    this.updateFleet(dt, t);
    this.updateSweep();
    // 왕의 길 돌등: 궁전부터 하나씩 켜진다
    if (this.litN < this.lanternPts.length) {
      this.litT -= dt;
      while (this.litT <= 0 && this.litN < this.lanternPts.length) {
        this.litT += 4.0 / this.lanternPts.length;
        const i = this.litN++;
        this.lanterns.setLit(i, 1);
        const [x, z] = this.lanternPts[i];
        if (g.onScreen(x, z)) quiet(() => g.particles.emit(_p.set(x, DECK_Y + 0.6, z), { count: 6, colors: ['#ffd261', '#fff0a6'], speed: 1, up: 1.4, size: 0.05, life: 0.5 }));
      }
    }
    // 금화 더미는 연회 돈다발을 따라간다(주우면 줄어든다)
    this.coins.setCount(Math.min(this.coins.cap, Math.ceil(this.cash.total / Math.max(1, E().coinUnit))));
    // 불꽃(줄 세운 것) · 왕관
    while (this.burstQ.length && this.burstQ[0] <= g.stats.time) {
      this.burstQ.shift();
      this.launchOne();
    }
    this.updateCrown(dt, t);
    // 코스 강화 단계(mastery.js가 setMasteryLv를 안 부른 판도 맞춘다)
    const pad = g.mastery && g.mastery.byId && g.mastery.byId.course;
    if (pad && pad.level !== this.lv) this.setMasteryLv('course', pad.level, false);
    if (!this.goldCoursePaid && g.whale?.guest) this.goldCoursePending = true;
    const wg = g.stats.whaleGolds || 0;
    if (wg > this.whaleSeen) {
      this.whaleSeen = wg;
      if (!this.goldCoursePaid && (g.whale?.guest || this.goldCoursePending)) {
        this.goldenCourse();
        this.goldCoursePaid = true;
        this.goldCoursePending = false;
      }
    }
  }

  updateCrown(dt, t) {
    const c = this.fire.crown;
    const halo = this.fire.halo;
    const live = (this.tasting && this.tasting.live) || this.game.unlocked.has('banquet');
    const target = live ? 1 : 0.25;
    this.glow += (target - this.glow) * Math.min(1, dt * 2);
    halo.material.opacity = 0.12 + this.glow * 0.5 + Math.sin(t * 2.4) * 0.04;
    // 왕관만 돈다(빛무리는 늘 화면을 본다)
    this.fire.spin.rotation.y += dt * (0.25 + this.glow * 0.5);
    c.position.y = this.crownY + Math.sin(t * 1.2) * 0.04;
  }

  idle(t) {
    if (this.roast) this.roast.flicker(t);
    if (this.fire) this.updateCrown(0, t);
  }

  // 움직이지 않은 시간이 ECON_FEST.doze초에 이르면 발판이 존다.
  get dozing() {
    return this.stillT >= E().doze;
  }

  redrawSigns() {
    for (const T of this.tables) T.redraw();
  }

  cashPiles() {
    return [this.cash];
  }

  cameraBounds(cb) {
    cb.x1 = Math.max(cb.x1, F.fire.x - 1);
  }

  busy() {
    return !!this.tasting && this.tasting.live;
  }

  // 통구이 한 접시 값과 코스 강화 알림에 쓰는 한 코스 값을 센다.
  dishPrice(m) {
    const k = m.userData.kind;
    const g = this.game;
    const EF = E();
    if (k === 'roast') {
      let v = EF.price.roast * (m.userData.gold ? EF.price.goldMult : 1);
      if (g.flags && g.flags.gold) v *= ECON.premiumMult;
      return Math.round(v);
    }
    // 한 코스 값은 열린 코스 요리의 평균값에 손 단계와 코스 강화 배율을 곱한다.
    if (k === 'course') {
      const list = this.courses();
      let sum = 0;
      for (const q of list) {
        const v = g.dishPrice({ userData: { kind: q, gold: false } });
        if (Number.isFinite(v)) sum += v;
      }
      return Math.round((sum / Math.max(1, list.length)) * EF.course.mult * g.dishMult('course'));
    }
    return undefined;
  }

  chips() {
    const out = [];
    const T = this.tasting;
    const text = T ? T.statusText() : null;
    if (text) out.push({ text, warn: T.state === 'warn' || (T.state === 'live' && T.tLeft < E().tasting.almost) });
    return out;
  }

  // 든 것을 가져갈 곳: 시식회가 그 요리를 기다리면 임금님 자리 발판, 코스 요리는 연회 차림대
  handsSpot(kind) {
    if (this.tastingWants(kind)) return [F.vipPad.x, F.vipPad.z];
    if (this.courseOpen(kind) && this.station.trays[kind].space() > 0) return this.station.stand;
    if (kind === 'roast' && this.roast) return this.roast.back.stand;
    return null;
  }

  // 그 코스를 받는 상이 있나
  courseWanted(kind) {
    for (const T of this.tables) if (T.wantKind() === kind) return true;
    return false;
  }

  // ── 안내 ──
  say(slot, key, text, at, ratio = undefined) {
    const o = this.says[slot] || (this.says[slot] = {});
    o.key = key;
    o.text = text;
    o.at = at;
    o.ratio = ratio;
    return o;
  }

  eventStep() {
    const T = this.tasting;
    if (!T || !T.live) return null;
    const g = this.game;
    const key = (g.stats.tastings || 0) > 0 || (g.stats.tastingsMissed || 0) > 0 ? 'tasting' : 'ft4';
    const at = [F.vipPad.x, F.vipPad.z];
    if (T.state === 'warn') return this.say('event', key, '임금님 시식회가 와요 · 임금님 자리 발판으로', at);
    const ratio = T.got() / Math.max(1, T.judges.length);
    const pending = T.menu.filter((k) => T.wants(k));
    const line = `시식회 ${T.got()}/${T.judges.length} · `;
    if (!pending.some((k) => T.hasDish(k))) {
      for (const k of pending) {
        const src = this.pickableSource(k);
        if (src) return this.say('event', key, `${line}${withObj(COURSE_NAMES[KIND_IDX[k]])} 가져와요`, src.stand, ratio);
      }
      // 집을 요리가 없으면 만들 수 있는 곳을 먼저 가리킨다.
      const steps = pending.map((k) => this.chainOf(k)).filter(Boolean);
      const step = steps.find((s) => s.at) || steps[0];
      if (step) return this.say('event', key, line + step.text, step.at, ratio);
    }
    return this.say('event', key, line + '임금님 자리 발판에 서요', at, ratio);
  }

  // 할 일 줄(최대 3줄): 시식회 → 대왕 참치(작살 · 돌리기 발판) → 통구이 나르기 → 시식회가 막힌 까닭 → 다음 대왕 참치 시계 →
  // 시식회 시계(만점 n/tastings) → 대연회 조건 하나. 앞의 셋은 할 일, 뒤의 셋은 흐린 시계·셈(run)이다
  todo() {
    const g = this.game;
    const rows = [];
    const T = this.tasting;
    if (T && T.live) {
      const ev = this.eventStep();
      if (ev) rows.push({ text: ev.text, at: ev.at, ratio: ev.ratio, state: 'event' });
    }
    const R = this.roast;
    if (R) {
      const G = g.giant;
      if (G && (G.state === 'warn' || G.state === 'on')) rows.push({ kind: 'roast', text: '대왕 참치 · 작살', at: HARPOONS.main.pos, state: 'event' });
      else if (R.state === 'roast') {
        if (R.master) rows.push({ kind: 'roast', text: '통구이 굽는 중', ratio: R.p, state: 'run' });
        else rows.push({ kind: 'roast', text: '통구이 · 돌리기 발판', at: [F.roast.turn.x, F.roast.turn.z], ratio: R.p, state: R.pressed ? 'run' : 'go' });
      }
      const room = this.courseOpen('roast') && this.station.trays.roast.space() > 0;
      if (room && g.carryCount('roast') > 0) rows.push({ kind: 'roast', text: '통구이 → 연회 차림대', at: this.station.stand, state: 'go' });
      else if (room && R.shelf.count > R.reserve()) rows.push({ kind: 'roast', text: '통구이 → 연회 차림대', at: F.roast.stand, state: 'go' });
    }
    // 시식회 시계가 다 됐는데 막혀 있으면 까닭을 보여 준다.
    const why = T && T.waitLine();
    if (why) rows.push({ text: why.text, at: why.at || undefined, state: why.at ? 'go' : 'run' });
    // 통구이의 재료는 대왕 참치뿐이라 다음 참치까지의 시계를 보인다(무대가 비어 있을 때)
    const giantWait = this.giantWait();
    if (giantWait && !rows[0]?.text.endsWith(giantWait)) rows.push({ kind: 'roast', text: giantWait, state: 'run' });
    const pad = g.padById && g.padById.get('banquet');
    const n = pad && pad.def.needs;
    if (T && T.state === 'off' && !why && n && (g.stats.tastings || 0) < n.tastings) rows.push({ text: `시식회 ${clock(T.dueIn())} 뒤 · 만점 ${g.stats.tastings || 0}/${n.tastings}`, state: 'run' });
    if (R && n) {
      const st = g.stats;
      const fed = st.roastFed || 0;
      if (fed < n.roastFed) rows.push({ kind: 'roast', text: `통구이 손님 ${fed}/${n.roastFed}`, ratio: fed / n.roastFed, state: 'run' });
      else if (g.needValue('royals', n) < n.royals) rows.push({ text: `왕실 행차 ${g.needValue('royals', n)}/${n.royals}`, state: 'run' });
    }
    return rows.slice(0, 3);
  }

  // 끝 조건 안내(대연회: 통구이 손님 · 시식회 만점 · 왕실 행차)
  finaleNeeds(n) {
    if (!n || n.roastFed === undefined) return null;
    const g = this.game;
    const st = g.stats;
    if (n.tastings && (st.tastings || 0) < n.tastings && this.tasting && this.tasting.live) return this.say('need', null, '임금님 시식회 · 임금님 자리 발판에 서요', [F.vipPad.x, F.vipPad.z]);
    if (n.roastFed && (st.roastFed || 0) < n.roastFed) {
      const m = this.makeStep();
      if (m) return this.say('need', null, `대연회 준비 · ${m.text}`, m.at);
    }
    if (n.tastings && (st.tastings || 0) < n.tastings) {
      if (!this.tasting) return g.stepPointer('tasting', `대연회 준비 · 시식회 만점 ${st.tastings || 0}/${n.tastings}`);
      if (this.tasting.state === 'off') {
        // 막혀 있으면 까닭을 말한다(시계만 0:05에서 되풀이되지 않게)
        const why = this.tasting.waitLine();
        if (why) return this.say('need', null, why.text, why.at);
        return this.say('need', null, `임금님 시식회 ${clock(this.tasting.dueIn())} 뒤 · 만점 ${st.tastings || 0}/${n.tastings}`, null);
      }
    }
    if (g.needValue('royals', n) < n.royals) {
      const royal = g.royalStep();
      const text = royal?.key === 'royalPrep' ? royal.text : `대연회 준비 · 왕실 행차 ${g.needValue('royals', n)}/${n.royals}`;
      return this.say('need', null, text, royal?.at || null);
    }
    return null;
  }

  // 지금 상이 바라는 코스를 나르러 갈 곳 { text, at } | null: 든 것은 차림대로, 없으면 바라는 요리를 집는 곳
  makeStep() {
    const g = this.game;
    const c = g.player.carry;
    for (const k of KINDS) if (c.countOf(k) > 0 && this.courseOpen(k) && this.station.trays[k].space() > 0) return { text: `${withObj(COURSE_NAMES[KIND_IDX[k]])} 연회 차림대에`, at: this.station.stand };
    for (const T of this.tables) {
      const k = T.wantKind();
      if (!k || this.station.count(k) > 0) continue;
      const src = this.pickableSource(k);
      if (src) return { text: `${T.c + 1}코스 ${withObj(COURSE_NAMES[KIND_IDX[k]])} 가져와요`, at: src.stand, fetch: true };
    }
    return null;
  }

  giantWait() {
    const G = this.game.giant;
    if (this.roast?.state !== 'idle' || G?.state !== 'off') return null;
    return G.waitText() || (G.t > 0 && G.t < 600 ? `다음 대왕 참치 ${clock(G.t)}` : null);
  }

  // 코스 요리를 집을 곳이 비었을 때 그 사슬이 시작하는 곳 { text, at }(at null이면 가리킬 곳 없음): 고래 스테이크는 나라 모듈의 고래 사슬,
  // 통구이는 통구이 무대, 모둠은 모둠 접시대를 가리킨다.
  chainOf(k) {
    const g = this.game;
    if (k === 'whalesteak') {
      const N5 = g.mods && g.mods.nation;
      return N5 && N5.whaleChain ? N5.whaleChain() : null;
    }
    if (k === 'roast') {
      const R = this.roast;
      if (!R) return null;
      if (R.state === 'roast' && !R.master) return { text: '통구이 돌리기 발판에 서요', at: [F.roast.turn.x, F.roast.turn.z] };
      if (R.state !== 'idle') return { text: '통구이가 익고 있어요', at: F.roast.stand };
      // 대왕 참치가 예고 중이거나 잡을 수 있으면 작살 발판을 가리킨다(없으면 가리킬 곳이 없다)
      const G = g.giant;
      const next = this.giantWait();
      if (next) return { text: next, at: null };
      return { text: '대왕 참치를 잡아요', at: G && (G.state === 'warn' || G.state === 'on') ? HARPOONS.main.pos : null };
    }
    if (k === 'moduum') {
      const P4 = g.mods && g.mods.party;
      const m = P4 && P4.makeStep ? P4.makeStep() : null;
      return m ? { text: m.text, at: m.at } : null;
    }
    return null;
  }

  // 첫 안내: ft1 코스 요리를 차림대에(나를 것이 있을 때만: 모둠·고래는 저절로 온다) → ft2 연회 돈다발 → ft3 통구이 돌리기 발판(ft4 첫 시식회는 eventStep).
  // 끝났는지는 판에서 본다(불러와도 같다). 문 뒤 DOOR_TEACH.first초는 첫 줄(ft0), DOOR_TEACH.money초까지는 ft1~ft3이 살 패드 안내보다 먼저다(must).
  teach() {
    const g = this.game;
    const F2 = g.firsts;
    const p = g.player;
    const age = this.doorAge();
    const TEXT = stageByKey('fest').text;
    this.mustNow = age < DOOR_TEACH.money;
    // 문에는 통구이 무대가 없다: 첫 줄은 지금 할 수 있는 일(연회 돈다발)과 다음 패드를 말한다. 무대를 이미 샀으면 대왕 참치를 말한다
    if (age < DOOR_TEACH.first) {
      const m = this.makeStep();
      if (m) return this.teachSay('ft0', stageByKey('fest').first, m.at, inZone(this.station.zone, p.x, p.z));
      if (this.roast) {
        const wait = g.giant?.waitText();
        return this.teachSay('ft0', wait || TEXT.firstRoast, wait ? null : HARPOONS.main.pos, false);
      }
      return this.teachSay('ft0', stageByKey('fest').first, F.cash, inZone(this.cash.zone, p.x, p.z));
    }
    const paid = (g.stats.festRevenue || 0) > 0;
    if (!F2.has('ft1')) {
      if (this.firstDrop || paid) F2.add('ft1');
      else {
        const m = this.makeStep();
        if (m) return this.teachSay('ft1', m.fetch ? `${m.text.replace(' 가져와요', '')} 연회 차림대로` : m.text, m.at, inZone(this.station.zone, p.x, p.z));
        // 나를 것이 없으면(모둠·고래가 저절로 온다) 문 뒤 1분 동안은 그 흐름과 다음 할 일(통구이 무대 패드)을 알려 준다: 살 패드 안내에 묻히지 않게
        if (this.mustNow) {
          const pad = !this.roast && g.padById && g.padById.get('roaststage');
          if (pad) return this.teachSay('ft1', TEXT.course, [pad.x, pad.z], false);
          return this.teachSay('ft1', TEXT.courseRoast, this.station.stand, inZone(this.station.zone, p.x, p.z));
        }
      }
    }
    if (!F2.has('ft2')) {
      if (this.cash.stack.count > 0) return this.teachSay('ft2', '연회 손님이 낸 돈을 챙겨요', F.cash, inZone(this.cash.zone, p.x, p.z));
      if (paid) F2.add('ft2');
    }
    if (!F2.has('ft3') && this.roast) {
      if (this.roast.master || (g.stats.roast || 0) > 0) F2.add('ft3');
      else if (this.roast.state === 'roast') {
        const R = F.roast.turn;
        return this.teachSay('ft3', '통구이 돌리기 발판에 서요', [R.x, R.z], this.roast.pressed);
      }
    }
    return null;
  }

  teachSay(key, text, at, here) {
    const o = this.says[key] || (this.says[key] = { key });
    o.text = text;
    o.at = at;
    o.here = here;
    o.must = !!this.mustNow;
    return o;
  }

  // ── 봇 ──
  botIntents(bot, phase, kind, full) {
    if (!full) return null;
    const at = ([x, z], why) => ({ x, z, why, hint: BOT_HINT[why] });
    const VIP = [F.vipPad.x, F.vipPad.z];
    if (phase === 'urgent') {
      const T = this.tasting;
      if (!T || !T.live) return null;
      // 예고 동안 시식회 코스에 없는 짐을 들었으면 먼저 내려놓는다(null: 봇이 든 것을 나른다), 예고가 끝나면 발판에 선다. 심사위원은 손·차림대·
      // 통구이 선반에서 접시를 가져간다. 품에 시식회와 상관없는 짐이 차 있으면 모자란 요리를 집을 수 없다.
      if (T.state === 'warn') return this.strayLoad(T) ? null : at(VIP, 'festVip');
      const pending = T.menu.filter((k) => T.wants(k));
      if (pending.some((k) => T.hasDish(k))) return at(VIP, 'festVip');
      if (kind && pending.length) return null;
      for (const k of pending) {
        const src = this.pickableSource(k);
        if (src) return this.pickJob(bot, 'vip', k, src);
      }
      // 집을 통구이가 어디에도 없는데 대왕 참치가 오면 자리에서 기다리지 않고 작살·굽기 일에 넘긴다(통구이가 시식회의 일이다)
      const G = this.game.giant;
      if (pending.includes('roast') && this.stockOf('roast') <= 0 && G && (G.state === 'warn' || G.state === 'on')) return null;
      return at(VIP, 'festVip');
    }
    if (phase === 'carry') {
      if (!kind) return null;
      if (this.tastingWants(kind)) return at(VIP, 'festVip');
      if (this.courseOpen(kind) && this.station.trays[kind].space() > 0 && (bot.intent === 'course' || bot.intent === 'vip' || this.courseWanted(kind))) return at(this.station.stand, 'festCourse');
      // 놓을 곳이 없는 통구이는 통구이 선반에 되돌린다(사람처럼)
      if (kind === 'roast' && this.roast && this.roast.back.canAccept('roast')) return at(this.roast.back.stand, 'festRoastBack');
      return null;
    }
    if (phase === 'work') {
      if (kind && !KIND_IDX.hasOwnProperty(kind)) return null;
      const R = this.roast;
      // 통구이 돌리기(장인 전)
      if (R && !R.master && R.state === 'roast' && !this.dozing) return at([F.roast.turn.x, F.roast.turn.z], 'festTurn');
      // 상이 바라는 코스가 차림대에 모자라면 그 요리를 가지러(모둠은 접시대가 밀어 준다)
      for (const T of this.tables) {
        const k = T.wantKind();
        if (!k || k === 'moduum' || this.station.count(k) >= 2) continue;
        const src = this.pickableSource(k);
        if (src) return this.pickJob(bot, 'course', k, src);
      }
      return null;
    }
    return null;
  }

  // 봇 품에 시식회 코스에 없는 종류가 있나
  strayLoad(T) {
    for (const [k] of this.game.player.carry.runs()) if (!T.menu.includes(k)) return true;
    return false;
  }

  pickJob(bot, intent, kind, src) {
    const j = bot.startPick(intent, kind, src, 'festFetch');
    if (j) j.hint = BOT_HINT.festFetch;
    return j;
  }

  pickWant(pk, cap) {
    switch (pk.intent) {
      case 'course':
        return this.station.trays[pk.kind] ? Math.min(cap, this.station.trays[pk.kind].space()) : 0;
      case 'vip': {
        const T = this.tasting;
        return T ? Math.min(cap, T.remaining(pk.kind)) : 0;
      }
      default:
        return undefined;
    }
  }

  navSpots() {
    const out = [
      { name: 'fest course', x: F.courseStand[0], z: F.courseStand[1], ch: 'v' },
      { name: 'fest cash', x: F.cash[0], z: F.cash[1], r: 0.8, ch: 'C' },
      { name: 'fest vip', x: F.vipPad.x, z: F.vipPad.z, ch: 'v' },
    ];
    if (this.roast) out.push({ name: 'fest roast shelf', x: F.roast.stand[0], z: F.roast.stand[1], ch: 'v' }, { name: 'fest roast turn', x: F.roast.turn.x, z: F.roast.turn.z, ch: 'v' });
    return out;
  }

  // 산 순간 연출(showoff.js modShow): 해금 id → SHOW 칸
  showoff(id) {
    const EF = E();
    switch (id) {
      case 'roaststage':
        return { cat: 'new', at: () => [this.roast && this.roast.rig.root], text: () => [`대왕 참치 → 통구이 ${EF.roast.plates}접시`, '선반에 자리가 나면 대왕 참치가 와요'], h: 2.6 };
      case 'tasting':
        return { cat: 'new', at: () => [this.vipMd.root], text: () => `만점이면 ×${EF.tasting.payMult}`, h: 2.4 };
      case 'roastmaster':
        return { cat: 'help', at: () => [this.roast && this.roast.master], text: () => [`굽기 ×${EF.roast.turnMult} 빠르게`, '장인이 꼬치를 돌려요'] };
      default:
        return null;
    }
  }

  // ── 저장 ──
  serialize() {
    // 값을 아직 안 낸 요리: 차림대 쟁반 + 날아가던 것·상 위 접시·시식회 접시 → 쟁반으로 접는다
    const tray = [];
    this.station.serialize(tray);
    for (const T of this.tables) T.pending(tray);
    if (this.tasting) this.tasting.pending(tray);
    const W = this.game.whale;
    // 불러오면 배웅 고래는 사라지니 끊긴 몫을 다음 황금 고래에 넘긴다.
    const interrupted = W?.guest;
    return {
      tray,
      cash: this.cash.serialize(),
      roast: this.roast ? this.roast.serialize() : null,
      tasting: this.tasting ? this.tasting.serialize() : null,
      goldCoursePaid: this.goldCoursePaid,
      goldCoursePending: !this.goldCoursePaid && (this.goldCoursePending || !!interrupted),
    };
  }

  restore(d) {
    this.syncDeco();
    if (!d || typeof d !== 'object') return;
    const g = this.game;
    this.goldCoursePaid ||= d.goldCoursePaid === true;
    if (g.whale?.guestDone && !this.goldCoursePaid && d.goldCoursePending === true) this.goldCoursePending = true;
    // 옛 저장은 연회 통계를 모듈에도 적었다: 그 값도 읽는다.
    if (d.st && typeof d.st === 'object') {
      for (const k of ['feasted', 'tastings', 'tastingsMissed', 'roast', 'festRevenue']) {
        const v = finiteNum(d.st[k]);
        if (Number.isFinite(v) && v >= 0 && v < 1e13) g.stats[k] = Math.max(g.stats[k] || 0, k === 'festRevenue' ? v : Math.floor(v));
      }
    }
    // 쟁반(넘친 몫도 종류마다 상한 위 24까지). 옛 저장의 기다리던 축제 썰매 짐(값을 안 냈다)도 같은 길로 돌린다
    const per = {};
    const bed = d.sled && typeof d.sled === 'object' && d.sled.open && typeof d.sled.open === 'object' ? asList(d.sled.open.bed).slice(0, 64) : [];
    for (const it of [...asList(d.tray).slice(0, 400), ...bed]) {
      if (!Array.isArray(it) || typeof it[0] !== 'string' || !this.hasKind(it[0])) continue;
      (per[it[0]] || (per[it[0]] = [])).push(it[1] ? 1 : 0);
    }
    const over = 24 + (this.station.lane?.max || 0);
    for (const k of Object.keys(per)) {
      const T = this.station.trays[k];
      if (T) T.refill(per[k], k, over);
      else this.foldOld(k, per[k]);
    }
    if (d.cash !== undefined) this.cash.restore(d.cash);
    if (this.roast) this.roast.restore(d.roast);
    if (this.tasting) this.tasting.restore(d.tasting);
  }

  // 없앤 코스·썰매의 요리(옛 저장): 대뱃살은 섬 대뱃살 카운터, 김밥은 말이대 꺼내는 칸에 빈자리만큼, 나머지는 버린다(돈은 생기지 않는다)
  foldOld(kind, list) {
    const g = this.game;
    const dst = kind === 'otoro' ? g.kingdom?.bar?.shop?.stack : kind === 'kimbap' ? g.mods.party?.roller?.out : null;
    if (dst && dst.space() > 0) dst.refill(list.slice(0, dst.space()), kind);
  }
}

registerStage('fest', Fest);
