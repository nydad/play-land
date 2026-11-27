// 대왕 고래(3단계부터 때맞춰 오는 일, game.whale): 몇 분마다 고래가 다리 북쪽 바다로 줄다리기를 하러 온다.
//   off → warn(예고) → chase(물기둥 쫓기: 다리 위 발판 셋 가운데 고래가 뿜는 곳에 서 있으면 밧줄을 건다)
//   ⇄ tug(줄다리기: 쉬는 동안 당기고 버둥대는 동안 놓는다) → spout(이겼다) → off.
//   사건 시계(dur초)가 chase와 tug를 같이 세고, 다 되면 고래가 돌아간다(leave → off).
// 왕국을 열 때 game이 quiet 안에서 짓는다: 그 전에는 물체도 난수도 없다(1·2단계 판과 난수 차례 그대로).
// 그림은 첫 예고에, 보물 더미는 처음 이길 때, 소라 줄은 처음 이긴 고래가 생길 때 quiet로 짓는다.
// 게임 난수(Math.random)는 세 곳뿐이다: 다음 발판(잠수할 때), 다음 고래까지(rest), 파티클. 화면과 상관없이 같은 차례다(머리 없는 판과 같다).
// 꾸밈 흔들림은 작은 LCG로, 소리·환호·지폐 짓기는 quiet 안에서 부른다(audio.noise와 새 Object3D의 uuid가 Math.random을 먹는다).
// 저장: events.whaleIn·whaleSinceGold, save.whale(보물 더미·발판·배웅 손님 fw). 와 있던 고래는 저장하지 않는다(serialize). 소라 줄은 통계로 다시 짓는다.
import * as THREE from 'three';
import { DECK_Y, ECON, KINGDOM, STAGES, MONEY_MAX, finiteNum } from './config.js';
import { CashPile } from './cash.js';
import { quiet, ease } from './fx.js';
import { clock } from './tide.js';
import { money } from './money.js';
import { drawIcon } from './textures.js';
import { SIZE as PAD_SIZE } from './pads.js';
import { makeWhale, makeSpout, makeRopes, makeRings, makeConches, makeWinch, WHALE_LOCAL } from './art/whale.js';
import { makeRoyalCrown } from './art/royal.js';
import { STEAK_H, BILL } from './art/items.js';
import { ladderStage, pickTier } from './bait.js';
import './css/whale.css';

const W = ECON.whale;
const T = W.tug;
const G = W.gold;
const L = ECON.ladder;
const N = W.spots.length;
// TAIL: 와 있던 고래가 끝나는 마지막 몫(뿜기·돌아가기 가운데 긴 쪽). LONGEST: 고래가 와 있는 동안 저장한 판이 다시 열 때 기다릴
// 수 있는 가장 긴 값. 불러올 때 위 끝(resumeClamp[1])이 이보다 짧으면 이 값까지 받는다
const TAIL = Math.max(W.leave, W.spout);
const LONGEST = W.warn + W.dur + W.pityDur + TAIL + W.every[1];
// 고래 몸 가운데 높이: 물 위에 떠서 눈·웃는 입이 보이는 높이, 물에 잠긴 높이(물 너머로 짙은 그림자처럼 비친다)
const SURF_Y = 0.15;
const DEEP_Y = -1.55;
// 초대왕 고래의 머리와 지느러미가 다리 가장자리를 비키도록 떠오르는 자리만 북쪽으로 옮긴다.
const SUPER_SURFACE_Z = -0.75;
// 떠 있을 때 고개를 든 각(코가 위: 웃는 입이 물 위로)
const PITCH = -0.12;
// 밧줄: 한 줄의 마디 수와 줄 수 상한(황금 고래 넷)
const SEGS = 10;
const MAX_ROPES = Math.max(W.hooks, G.hooks);
// 밧줄 수 표의 끝(감개 없는 황금 고래까지)
const MAX_ROPES_ALL = Math.max(W.hooks, W.hooksWinch, G.hooks, G.hooksWinch);
// 다리 북쪽 난간(밧줄을 묶는 곳·소라를 매다는 곳)
const RAIL_Z = KINGDOM.bridge.z0 - 0.02;
// 밧줄을 던지는 데 걸리는 초(손에서 고래 입까지 날아간다)
const THROW = 0.3;
// 봇이 버둥대기 예고가 시작되고 이만큼 뒤에 발판을 내려서고, 버둥대기가 끝나고 이만큼 뒤에 돌아온다.
const BOT_LAG = 0.25;
// 고리 색: 예고(하늘빛), 쫓기 불(겨자), 꺼진 발판, 줄다리기(쉬기 초록 · 예고 노랑 · 버둥대기 빨강), 내려설 자리(흰색)
const C_WARN = new THREE.Color('#bfe9ff');
const C_LIT = new THREE.Color('#e9a82a');
const C_DIM = new THREE.Color('#9fb6cc');
const C_REST = new THREE.Color('#4fd17c');
const C_TELL = new THREE.Color('#ffd04a');
const C_TELL2 = new THREE.Color('#fff6cf');
const C_THRASH = new THREE.Color('#ef5a3c');
const C_OFF = new THREE.Color('#ffffff');
const C_SHELL = new THREE.Color('#ffd9c9');
const C_GOLD = new THREE.Color('#ffc93a');

const _p = new THREE.Vector3();
const _q = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _d = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _id = new THREE.Quaternion();
// 안내 화살표 자리(목표 띠가 매 프레임 묻는다: 배열을 새로 짓지 않게): 발판, 그 발판의 내려설 자리, 다리 가운데
const SPOT_AT = W.spots.map(([x, z]) => [x, z]);
const OFF_AT = W.spots.map(([x]) => [x, W.offZ]);
const MID_AT = [W.spots[1][0], -1.6];
// 목표 띠 글(밧줄 수 h · 걸어야 할 수 n마다 [h * 8 + n]): 쫓는 동안 매 프레임 묻는다
const STEP_TEXT = { stay: [], go: [], rise: [], where: [] };
function addStepText(n) {
  for (let h = 0; h <= n; h++) {
    const k = h * 8 + n;
    STEP_TEXT.stay[k] = `그대로 서 있어요 · 밧줄 ${h}/${n}`;
    STEP_TEXT.go[k] = `물기둥 발판으로 · 밧줄 ${h}/${n}`;
    STEP_TEXT.rise[k] = `물기둥이 솟아요 · 밧줄 ${h}/${n}`;
    STEP_TEXT.where[k] = `어디서 뿜을까요? · 밧줄 ${h}/${n}`;
  }
}
for (let n = 1; n <= MAX_ROPES_ALL; n++) addStepText(n);
const STEP_OUT = { key: '', text: '', at: null, ratio: null };
function say(key, text, at, ratio) {
  STEP_OUT.key = key;
  STEP_OUT.text = text;
  STEP_OUT.at = at;
  STEP_OUT.ratio = ratio;
  return STEP_OUT;
}

// 줄다리기 말풍선 글(단계마다 21칸 막대): 매 프레임 새 글을 짓지 않게 한 번씩만 짓는다. 색은 늘 글·고리 색·자세와 짝이다(색약이어도 읽힌다)
const TUG_TEXT = { rest: '당겨요!', tell: '곧 버둥대요', thrash: '놓아요!' };
const TUG_CLS = { rest: 'order work whale-tug pull', tell: 'order work whale-tug tell', thrash: 'order work whale-tug let' };
const TUG_HTML = {};
function tugHtml(phase, frac) {
  const i = Math.ceil(Math.min(1, Math.max(0, frac)) * 20);
  const row = TUG_HTML[phase] || (TUG_HTML[phase] = []);
  return row[i] || (row[i] = `<b>${TUG_TEXT[phase]}</b><span class="pat work" style="--p:${(i / 20).toFixed(2)}"></span>`);
}
const HOOK_HTML = [];
function hookHtml(frac) {
  const i = Math.ceil(Math.min(1, Math.max(0, frac)) * 10);
  return HOOK_HTML[i] || (HOOK_HTML[i] = `<b>밧줄 걸기</b><span class="pat work" style="--p:${(i / 10).toFixed(2)}"></span>`);
}

// 배너 왼쪽 동그라미의 고래 그림(패드 아이콘과 같은 그림). 황금 배너는 바탕이 밝아 먹빛으로 칠한다. 처음 쓸 때 한 번 짓는다
const ICON_HTML = {};
function bannerIcon(gold) {
  const key = gold ? 'gold' : 'blue';
  if (ICON_HTML[key] !== undefined) return ICON_HTML[key];
  let html = '';
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    drawIcon(g, 'whale', 32, 33, 56);
    if (gold) {
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = '#17324d';
      g.fillRect(0, 0, 64, 64);
    }
    html = `<img src="${c.toDataURL()}" width="30" height="30" alt="">`;
  } catch {
    html = '';
  }
  ICON_HTML[key] = html;
  return html;
}

export class WhaleDirector {
  constructor(game) {
    this.game = game;
    this.state = 'off';
    // 첫 고래 문턱(gateStep마디) 전. 문턱이 열리면 firstDelay초 뒤에 첫 고래
    this.gated = true;
    // off: 다음 고래까지 · warn·spout·leave: 그 단계에 남은 초
    this.t = W.firstDelay;
    // chase·tug 동안의 사건 시계(남은 초)
    this.clock = 0;
    this.unengaged = Infinity;
    this.golden = false;
    // 지난 황금 고래 뒤로 온 보통 고래 수(저장한다), 연달아 놓친 수, 이번 고래가 시간을 더 받나
    this.sinceGold = 0;
    this.missRow = 0;
    this.pity = false;
    // 배웅 손님(대연회 패드가 떴는데 아직 안 샀을 때 오는 황금 고래)인지, 이 판에 이미 왔는지(저장한다),
    // 부를 때인가(0.5초마다 다시 본다)와 다시 볼 때까지
    this.guest = false;
    this.guestDone = false;
    this.guestDue = false;
    this.guestT = 0;
    // 줄다리기 동안 플레이어 둘레의 떠오르는 숫자를 가리는 둘레(ui.floatMute). 하나를 들고 자리만 고쳐 쓴다
    this.mute = { x: 0, z: 0, r: W.muteR };
    // 알림 붙잡기(ui.alertHold): 이번 프레임에 줄다리기가 살아 있고 플레이어가 다리 위에 있다. update가 프레임마다 처음에 내리고
    // 끝까지 돌았을 때만 다시 세운다(update가 예외를 던지면 붙잡기가 풀린다: 다시 열 때까지 알림이 붙잡혀 있지 않게)
    this.hold = false;
    // 지금 발판(떠오를 곳·떠 있는 곳·줄다리기 하는 곳), 잠수하는 동안 고른 다음 발판, 황금 고래의 가짜 거품 발판
    this.spot = 1;
    this.next = -1;
    this.decoy = -1;
    // chase 안의 단계: rise(거품) · up(물기둥) · dive(잠수해 옮겨 간다)
    this.sub = 'rise';
    this.subT = 0;
    this.subLen = 1;
    this.dwell = 0;
    this.hooked = false;
    // 걸린 밧줄 수와 밧줄마다 묶인 발판(차례대로)
    this.hooks = 0;
    this.ropeAt = [0, 0, 0, 0];
    // 줄다리기: 게이지, 단계(rest · tell · thrash)와 남은 초·길이, 쉬는 길이 표의 차례, 버틴 힘
    this.gauge = 0;
    this.phase = 'rest';
    this.phaseT = 0;
    this.phaseLen = 1;
    this.restI = 0;
    this.strain = 0;
    this.prevPhase = 'rest';
    // 그림 상태(움직임만: 판은 바꾸지 않는다)
    this.view = null;
    this.pile = null;
    this.pileAt = -1;
    this.trophy = null;
    this.winch = null;
    this.camLead = 0;
    this.k = 0;
    this.throwT = 9;
    this.hissT = 0;
    this.reelT = 0;
    this.rippleT = 0;
    this.leanW = 0;
    this.popI = -1;
    this.popT = 1;
    this.ringCol = [-1, -1, -1, -1];
    this.sag = [0.4, 0.4, 0.4, 0.4];
    this.seed = 0x2f6b9d1;
    // 고래 자리와 자세(그림): 머리 가운데 x·y·z, 보는 쪽, 고개
    this.wp = new THREE.Vector3(W.from[0], DEEP_Y, W.from[1]);
    this.wyaw = 0;
    this.wpitch = 0;
    this.glide = new THREE.Vector3();
    this.tideWas = game.tide ? game.tide.state : 'off';
    // 소리는 quiet 안에서(소리가 켜져 있으면 noise가 Math.random을 쓴다). 매번 클로저·옵션 객체를 짓지 않게 하나씩 들고 있다
    this.hissOpt = { dur: 0.55, gain: 0.05, freq: 5200, q: 0.6, type: 'highpass', attack: 0.08 };
    this.hissFn = () => this.game.audio.noise(this.hissOpt);
    this.reelFn = () => this.game.audio.reel(this.wp.x, this.wp.z);
    // 5단계 고래 감개 해금을 듣는다(불러온 판은 왕국 뒤에 감개 해금이 다시 선다).
    game.on('unlock', (id, animate) => {
      if (id === 'whalewinch') this.buildWinch(animate);
    });
    if (game.unlocked.has('whalewinch')) this.buildWinch(false);
    this.syncTrophy();
  }

  // ───────── 묻는 것 ─────────

  // 큰 사건(때맞춰 오는 일)이 와 있나: 예고부터 돌아갈 때까지(사건끼리 겹치지 않게: game.eventBusy, 대왕 참치)
  busy() {
    return this.state !== 'off';
  }

  get warning() {
    return this.state === 'warn';
  }

  get winchOn() {
    return this.game.unlocked.has('whalewinch');
  }

  // 걸어야 할 밧줄 수
  need() {
    if (this.tier?.hooks) return this.winchOn ? this.tier.hooksWinch : this.tier.hooks;
    if (this.golden) return this.winchOn ? G.hooksWinch : G.hooks;
    return this.winchOn ? W.hooksWinch : W.hooks;
  }

  tugNeed() {
    return this.tier?.need || (this.golden ? G.tug.need : T.need);
  }

  // 플레이어가 발판 i의 고리 안에 서 있나
  onRing(i) {
    if (i < 0) return false;
    const p = this.game.player;
    const s = W.spots[i];
    return (p.x - s[0]) ** 2 + (p.z - s[1]) ** 2 <= W.spotR * W.spotR;
  }

  onBridge() {
    const p = this.game.player;
    const B = KINGDOM.bridge;
    return p.x >= B.x0 && p.x <= B.x1 && p.z >= B.z0 && p.z <= B.z1;
  }

  // 첫 고래 문턱: gateStep마디(3단계 둘째 마디 정어리 그물·가두리 1호를 다 산 뒤). 22마디(다리를 산 순간)는 섬이 솟는 연출과 겹쳐 하나 뒤
  gateOpen() {
    return this.game.stepNow() >= W.gateStep;
  }

  // 대연회 패드(STAGES 끝 줄의 finale)가 떠 있고 아직 안 샀으면 배웅 손님(황금, 판에 한 번: guestDone)을 부른다.
  // 다른 조건과 따로 패드만 본다: 조건을 기다리면 손님이 오기 전에 대연회를 사 버릴 수 있다.
  farewellReady() {
    const g = this.game;
    const fin = STAGES[STAGES.length - 1].finale;
    if (this.guestDone || g.unlocked.has(fin)) return false;
    const p = g.padById.get(fin);
    return !!p && p.visible && !p.done;
  }

  // 배웅 손님이 오려고 기다리는 중인가(문턱 뒤, 검사가 사건을 끈 t = 1e9가 아니다). game.eventBusy가 묻는다:
  // 그동안 다른 큰 사건은 시작하지 않아 사건 사이 쉼이 끝나면 손님 고래가 먼저 온다.
  guestWaiting() {
    return this.state === 'off' && !this.gated && this.t < 1e6 && this.farewellReady();
  }

  // 배웅 손님 고래가 올 때까지 남은 초(기다리는 중이 아니면 0). 다른 큰 사건이 그때까지 한 번에 미룬다(game.eventRestLeft)
  guestWaitLeft() {
    return this.guestWaiting() ? Math.max(0, this.t) : 0;
  }

  // 단계 끝 축하(카드를 아직 안 봤다) 동안은 오지 않는다
  finalePending() {
    const g = this.game;
    for (const S of STAGES) if (g.stageDone(S.n) && !g.stageSeen(S.n)) return true;
    return false;
  }

  // 지금 시작해도 되나(매 프레임 다시 본다, 난수 없이): 다른 큰 사건이 없고, 대왕 참치가 안 와 있고 곧 오지도 않으며, 단계 끝 축하 중이 아니다.
  // 배웅 손님은 대왕 참치가 곧 올 참이어도(giantGap초 안) 먼저 온다: farewellIn초 약속을 지키고 대왕 참치가 고래 뒤로 미뤄진다(giant.js가 고래를 기다린다)
  canStart(guest = false) {
    const g = this.game;
    if (g.eventBusy('whale')) return false;
    const GT = g.giant;
    if (GT && GT.state !== 'off') return false;
    if (GT && !guest && GT.t <= W.giantGap) return false;
    return !this.finalePending();
  }

  // 플레이어와 가장 가까운 발판(과 그다음)
  nearestSpot(skip = -1) {
    const p = this.game.player;
    let best = -1;
    let bd = Infinity;
    for (let i = 0; i < N; i++) {
      if (i === skip) continue;
      const [x, z] = W.spots[i];
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }

  // 보물은 W.reward에 값이 있는 단계 가운데 마지막으로 연 단계 문을 기준으로 매긴다(3단계 왕국 · 4단계 참치 파티).
  rewardStage() {
    const g = this.game;
    let n = 3;
    for (const S of STAGES) if (S.n > 3 && S.door && g.unlocked.has(S.door) && W.reward[S.n]) n = S.n;
    return n;
  }

  // 이번 고래의 보물: 단계 값 × (1 + 고래 친구마다 5%, 10마리까지) × (황금이면 3)
  reward() {
    const g = this.game;
    if (this.treasure) return this.treasure;
    const base = W.reward[this.rewardStage()] * (this.golden ? G.mult : 1);
    if (g.unlocked.has('partygate')) return g.rateReward(base, this.golden ? W.rewardRate.gold : W.rewardRate.normal);
    const k = 1 + W.friendBonus * Math.min(g.stats.whales || 0, W.friendCap);
    return Math.round(base * k);
  }

  // 사건 시계(쫓기 + 줄다리기): 앞 고래까지 두 번 내리 놓쳤으면 더 받는다
  dur() {
    return W.dur + (this.pity ? W.pityDur : 0) + (this.tier?.dur || 0);
  }

  addLure(n) {
    if (!this.game.unlocked.has('partygate')) return;
    this.lures = Math.min(L.lureCap, (this.lures || 0) + n);
    this.game.bait?.draw();
  }

  // 꾸밈 흔들림(게임 난수를 쓰지 않는 작은 LCG)
  jitter() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  // ───────── 돌기 ─────────

  update(dt, t) {
    const g = this.game;
    // 알림 붙잡기는 이 프레임이 끝까지 돌아야 다시 선다(아래 끝)
    this.hold = false;
    const tide = g.tide ? g.tide.state : 'off';
    // 금빛 물결이 예고를 띄운 순간(off → warn)
    const pulled = tide === 'warn' && this.tideWas !== 'warn';
    this.tideWas = tide;
    switch (this.state) {
      case 'off':
        this.updateOff(dt, pulled);
        break;
      case 'warn':
        this.t -= dt;
        if (this.t <= 0) this.beginChase();
        break;
      case 'chase':
        this.updateChase(dt);
        break;
      case 'tug':
        this.updateTug(dt);
        break;
      case 'spout':
      case 'leave':
        this.t -= dt;
        if (this.t <= 0) this.rest();
        break;
      default:
        break;
    }
    // 줄다리기가 아닌데 가림이 남아 있으면 걷는다(어느 길로 줄다리기를 벗어나도: 시험 손잡이·건너뛰기 포함)
    if (this.state !== 'tug' && g.ui.floatMute === this.mute) g.ui.floatMute = null;
    if (this.pile) {
      this.pile.update(dt);
      // 다 주우면 바닥 칸을 숨긴다(다리 위에 빈 돈 자리가 남지 않게)
      const has = this.pile.stack.count > 0 || this.pile.overflow > 0;
      if (this.pile.group.visible !== has) this.pile.group.visible = has;
    }
    this.camLead = this.state !== 'off' && this.onBridge() ? 0.5 : 0;
    this.animate(dt, t);
    // 알림 붙잡기(ui.alertHold): 줄다리기 중이고 플레이어가 다리 위에 있을 때만(고래를 걸어 놓고 다리를 떠나면 알림은 그대로 뜬다)
    this.hold = this.state === 'tug' && this.onBridge();
  }

  updateOff(dt, pulled) {
    if (this.gated) {
      if (!this.gateOpen()) return;
      this.gated = false;
      // 첫 고래는 문턱이 열리고 firstDelay초 뒤에 온다. 검사가 고래를 끄려고 미뤄 둔 t = 1e9도 지킨다.
      this.t = Math.max(this.t, W.firstDelay);
    }
    this.t -= dt;
    // 배웅 손님을 부를 때면 다음 고래 시계를 farewellIn초 이내로 당긴다(0.5초마다 본다). 다른 큰 사건이나 사건 뒤 쉼이 남았으면 기다린다
    this.guestT -= dt;
    if (this.guestT <= 0) {
      this.guestT = 0.5;
      this.guestDue = this.farewellReady();
    }
    // 검사가 사건을 끄는 관례 t = 1e9는 손님도 끈다(판에서는 t가 360초를 넘지 않는다)
    if (this.guestDue && this.t > G.farewellIn && this.t < 1e6) this.t = G.farewellIn;
    // 금빛 물결이 예고를 띄우면, 황금이 될 수 있는 고래(이긴 고래 minWins마리 이상)는 tidePull초 안에 올 차례였으면 지금 온다
    if (pulled && this.game.stats.whales >= G.minWins && this.t <= G.tidePull) this.t = 0;
    if (this.t > 0) return;
    if (this.canStart(this.guestDue)) this.start();
  }

  // 고래가 온다(예고). 황금인지는 여기서 정한다(난수 없음): 배웅 손님이거나, 이긴 고래가 firstAt마리 이상인데 아직 황금을 못 이겼거나
  // (셋째로 이기는 고래는 늘 황금), 이긴 고래가 minWins마리 이상이고 금빛 물결이 와 있거나 지난 황금 뒤 보통 고래가 pity번 이상 왔다
  start(goldOverride = null) {
    const g = this.game;
    const st = g.stats;
    const tide = !!g.tide && g.tide.state !== 'off';
    this.guest = goldOverride === null && this.farewellReady();
    if (this.guest) this.guestDone = true;
    this.guestDue = false;
    const firstGold = (st.whales || 0) >= G.firstAt && !(st.whaleGolds > 0);
    this.golden = goldOverride !== null ? !!goldOverride : this.guest || firstGold || (st.whales >= G.minWins && (tide || this.sinceGold >= G.pity));
    if (this.lures > 0) {
      const stage = ladderStage(g);
      this.tier = pickTier(L.whale, 'lure', this.lures, stage);
      // 이미 황금 고래면 황금만 더하는 등급에 미끼를 쓰지 않는다(다음 고래 몫으로 남긴다)
      if (this.tier && this.golden && this.tier.gold && !this.tier.stat) this.tier = null;
      if (this.tier) {
        this.lures -= this.tier.lure;
        const base = this.tier.treasure[stage] || 0;
        // 초대왕의 고래고기는 미끼를 쓰기 전의 황금 차례로 센다.
        this.meatGold = this.tier.stat ? this.golden : true;
        this.golden ||= !!this.tier.gold;
        this.treasure = g.rateReward(base, this.golden ? W.rewardRate.gold : W.rewardRate.normal);
        g.bait?.draw();
      }
    }
    this.sinceGold = this.golden ? 0 : this.sinceGold + 1;
    this.pity = this.missRow >= 2;
    this.state = 'warn';
    this.t = W.warn;
    this.hooks = 0;
    this.gauge = 0;
    this.strain = 0;
    this.restI = 0;
    this.dwell = 0;
    this.hooked = false;
    this.next = -1;
    this.decoy = -1;
    this.throwT = 9;
    for (let i = 0; i < MAX_ROPES; i++) this.sag[i] = 0.4;
    const v = this.ensureView();
    if (this.tier || v.crown) this.tierView(v);
    v.w.setGold(this.golden);
    // 5단계(참치 나라)부터는 잡는 고래라 웃는 얼굴(입·볼)을 뺀다.
    if (v.w.setPlain) {
      const plain = !!this.nation();
      if (this.tier && plain) quiet(() => v.w.setPlain(true));
      else v.w.setPlain(plain);
    }
    v.sp.setGold(this.golden);
    // 예고 그림자: 먼바다(from)에서 플레이어와 가장 가까운 발판 앞바다로 미끄러져 온다(첫 발판은 쫓기가 시작될 때 다시 고른다)
    this.spot = this.nearestSpot();
    this.glide.set(W.from[0], DEEP_Y, W.from[1]);
    this.wp.copy(this.glide);
    v.w.root.visible = true;
    v.rings.visible = true;
    const icon = g.ui.headless ? '' : bannerIcon(this.golden);
    // 3·4단계 황금 고래 아랫줄은 물결과 같이 오면 물결 소식을, 물결 없이 오면 할 일(밧줄 수)을 말한다.
    if (this.guest) g.announce(`${this.tier?.name || '황금 대왕 고래'}가 배웅하러 왔어요!`, '다리로 가요 · 마지막 줄다리기예요', 'goldwhale', { icon });
    else if (this.tier) g.announce(`${this.tier.name}!`, `다리로 가요 · 밧줄 ${this.need()}개를 걸어요`, this.golden ? 'goldwhale' : 'whale', { icon });
    else if (this.nation()) {
      // 5단계부터는 고기잡이에 맞춰 나타났다 · 잡았다 · 도망갔다고 알린다.
      if (this.golden) g.announce('황금 대왕 고래가 나타났어요!', `다리로 가요 · 밧줄 ${this.need()}개를 걸어요 · 고기 듬뿍`, 'goldwhale', { icon });
      else g.announce('대왕 고래가 나타났어요!', '다리로 가요 · 물기둥 발판에서 밧줄을 걸어요', 'whale', { icon });
    } else if (this.golden) g.announce('황금 대왕 고래예요!', tide ? '금빛 물결을 타고 왔어요 · 다리로 가요' : `다리로 가요 · 밧줄 ${this.need()}개를 걸어요`, 'goldwhale', { icon });
    else g.announce('대왕 고래가 놀러 왔어요!', '다리로 가요 · 물기둥 발판에서 밧줄을 걸어요', 'whale', { icon });
    // 낮은 고래 울음(90 → 60Hz). 폰 스피커는 90Hz를 거의 못 내서 한 옥타브 위 몸통을 얹는다
    const a = g.audio;
    a.tone({ freq: 90, type: 'sine', dur: 1.7, gain: 0.18, slide: -30, attack: 0.3 });
    a.tone({ freq: 180, type: 'triangle', dur: 1.5, gain: 0.05, slide: -60, attack: 0.35, lp: 700 });
  }

  // 쫓기 시작: 사건 시계가 돈다. 첫 발판은 플레이어와 가장 가까운 곳(난수 없음), 황금 고래의 가짜 거품은 그다음 가까운 곳
  beginChase() {
    this.state = 'chase';
    this.clock = this.dur();
    this.unengaged = !this.tier && this.game.unlocked.has('partygate') ? W.untouched : Infinity;
    this.spot = this.nearestSpot();
    this.decoy = this.golden && G.decoy ? this.nearestSpot(this.spot) : -1;
    this.startRise();
  }

  // 거품(rise): 다음 발판 앞바다에 물결과 거품, 그 발판 고리가 겨자색으로(황금 고래는 두 곳이 같이 끓고 하나만 뿜는다)
  startRise() {
    this.sub = 'rise';
    this.subT = this.subLen = W.rise;
    this.hooked = false;
    this.dwell = 0;
    this.bubbles(this.spot);
    if (this.decoy >= 0) this.bubbles(this.decoy);
  }

  bubbles(i) {
    const g = this.game;
    const [x, z] = this.surface(i);
    g.particles.emit(_p.set(x, 0.05, z), { count: 14, colors: ['#ffffff', '#d7f1ff'], speed: 1.1, up: 2.4, size: 0.08, life: 0.7, gravity: -7, drag: 0.8, spread: 2.2 });
    g.ripples.spawn(x, z, 1.6, 1.0);
  }

  // 물기둥(up): 고래 등과 하얀 물기둥이 보이고 칙칙 소리가 이어진다. 그 발판에 dwell초 서 있으면 밧줄을 건다
  startUp() {
    const g = this.game;
    this.sub = 'up';
    this.subT = this.subLen = this.golden ? G.up : W.up;
    this.dwell = 0;
    this.hissT = 0;
    const [x, z] = this.surface(this.spot);
    g.particles.emit(_p.set(x, 0.1, z), { count: 22, colors: this.golden ? ['#fff1b8', '#ffd257', '#ffffff'] : ['#ffffff', '#cdeffa', '#a8e6f0'], speed: 2.2, up: 4.6, size: 0.1, life: 0.8, gravity: -11, drag: 0.6, floor: -0.05 });
    g.ripples.spawn(x, z, 2.2, 1.1);
    quiet(() => g.audio.splash(1.0, x, z));
  }

  // 잠수(dive): 다음 발판은 지금 발판 말고 둘 가운데 하나(게임 난수 한 번). 황금 고래는 남은 하나에서 가짜 거품
  startDive() {
    this.sub = 'dive';
    this.subT = this.subLen = W.dive;
    const a = (this.spot + 1) % N;
    const b = (this.spot + 2) % N;
    this.next = Math.random() < 0.5 ? a : b;
    this.decoy = this.golden && G.decoy ? (this.next === a ? b : a) : -1;
    this.dwell = 0;
  }

  updateChase(dt) {
    this.clock -= dt;
    this.unengaged -= dt;
    if (this.clock <= 0 || (this.hooks === 0 && this.unengaged <= 0)) {
      this.beginLeave();
      return;
    }
    this.subT -= dt;
    switch (this.sub) {
      case 'rise':
        if (this.subT <= 0) this.startUp();
        break;
      case 'up':
        if (!this.hooked) {
          if (this.onRing(this.spot)) {
            this.dwell += dt;
            if (this.dwell >= W.dwell) {
              this.hook();
              return;
            }
          } else this.dwell = 0;
        }
        if (this.subT <= 0) this.startDive();
        break;
      case 'dive':
        if (this.subT <= 0) {
          this.spot = this.next;
          this.startRise();
        }
        break;
      default:
        break;
    }
  }

  // 밧줄을 건다: 던지고, 밧줄이 날아가고, 고래가 문다. 다 걸었으면 그 자리에서 줄다리기, 아니면 잠수해 다른 발판으로
  hook() {
    const g = this.game;
    const p = g.player;
    this.hooked = true;
    this.ropeAt[this.hooks] = this.spot;
    this.sag[this.hooks] = 0.15;
    this.hooks++;
    this.throwT = 0;
    this.mouth(_p);
    p.faceTo(_p.x, _p.z);
    p.avatar.play('throw', 1.5);
    const need = this.need();
    g.ui.floatText(_q.set(_p.x, DECK_Y + 2.2, _p.z), `걸었어요! ${this.hooks}/${need}`, 'money tip big', true);
    quiet(() => g.audio.chop(_p.x, _p.z));
    g.buzz([20, 30, 20]);
    g.particles.emit(_p.set(_p.x, 0.15, _p.z), { count: 12, colors: ['#ffffff', '#cdeffa'], speed: 1.8, up: 3, size: 0.08, life: 0.6, gravity: -10, floor: -0.05 });
    // 첫 안내(큰 글씨 '물기둥이 솟는 발판으로 달려가요')는 한 번 걸어 보면 끝
    g.firsts.add('whale1');
    if (this.hooks >= need) this.beginTug();
    else this.startDive();
  }

  beginTug() {
    this.state = 'tug';
    this.setPhase('rest');
    this.strain = 0;
    this.muteFloats();
  }

  // 줄다리기 동안 다리 위 플레이어 둘레(muteR)의 떠오르는 숫자를 가린다: '놓아요!' 말풍선을 덮지 않게(ui.floatMute).
  // 둘레는 플레이어를 따라가고, 다리를 떠나면 걷는다. 고래 자신의 글은 force로 띄운다
  muteFloats() {
    const g = this.game;
    if (!this.onBridge()) {
      this.unmuteFloats();
      return;
    }
    this.mute.x = g.player.x;
    this.mute.z = g.player.z;
    g.ui.floatMute = this.mute;
  }

  // 가림을 걷는다(줄다리기가 끝났다: 이김·놓침·밧줄 풀림·쉬기·불러오기). 다른 것이 건 가림은 건드리지 않는다
  unmuteFloats() {
    const ui = this.game.ui;
    if (ui.floatMute === this.mute) ui.floatMute = null;
  }

  // 줄다리기 단계: 쉬기 길이는 표를 차례로 돈다(난수 없음). 예고·버둥대기 길이는 황금 고래가 다르다
  setPhase(ph) {
    this.prevPhase = this.phase;
    this.phase = ph;
    if (ph === 'rest') {
      this.phaseLen = T.rest[this.restI % T.rest.length];
      this.restI++;
    } else if (ph === 'tell') this.phaseLen = this.tier?.tell || (this.golden ? G.tug.tell : T.tell);
    else {
      this.phaseLen = this.tier?.thrash || (this.golden ? G.tug.thrash : T.thrash);
      this.strain = 0;
    }
    this.phaseT = this.phaseLen;
    if (ph === 'thrash') {
      const g = this.game;
      const x = this.wp.x;
      const z = this.wp.z;
      g.particles.emit(_p.set(x, 0.1, z - 1.2), { count: 18, colors: this.golden ? ['#fff1b8', '#ffd257', '#ffffff'] : ['#ffffff', '#cdeffa'], speed: 2.6, up: 4, size: 0.09, life: 0.7, gravity: -11, floor: -0.05 });
      quiet(() => g.audio.splash(1.1, x, z));
    }
  }

  updateTug(dt) {
    this.clock -= dt;
    if (this.clock <= 0) {
      this.beginLeave();
      return;
    }
    this.muteFloats();
    const on = this.onRing(this.spot);
    const need = this.tugNeed();
    if (this.phase === 'thrash') {
      // 버둥대는 동안: 발판에 있으면 끌려가고(게이지가 빠진다) 힘이 쌓인다. 발판 밖이면 그대로
      if (on) {
        this.gauge = Math.max(0, this.gauge - T.back * dt);
        this.strain += dt;
        if (this.strain >= T.strain) {
          this.slip();
          return;
        }
      }
    } else if (on) this.gauge += T.pull * (this.winchOn ? T.winchMult : 1) * dt;
    else this.gauge = Math.max(0, this.gauge - T.decay * dt);
    if (this.gauge >= need) {
      this.gauge = need;
      this.beginSpout();
      return;
    }
    // 당기는 동안 감개 북이 돌고 딸깍 소리가 난다
    if (on && this.phase !== 'thrash') {
      this.reelT -= dt;
      if (this.reelT <= 0) {
        this.reelT = 0.16;
        quiet(this.reelFn);
      }
      if (this.winch) this.winch.drum.rotation.x -= dt * 6;
    }
    this.phaseT -= dt;
    if (this.phaseT > 0) return;
    if (this.phase === 'rest') this.setPhase('tell');
    else if (this.phase === 'tell') this.setPhase('thrash');
    else this.setPhase('rest');
  }

  // 버둥대는 동안 너무 오래 버텼다: 밧줄 하나가 풀린다(실패가 아니다). 고래가 잠수해 다른 발판에서 하나 더 걸면 줄다리기가 이어진다(게이지는 그대로)
  slip() {
    const g = this.game;
    this.hooks = Math.max(0, this.hooks - 1);
    this.strain = 0;
    this.unmuteFloats();
    this.mouth(_p);
    g.ui.floatText(_q.set(g.player.x, DECK_Y + 2.3, g.player.z), '밧줄이 하나 풀렸어요 · 다시 걸어요', 'money', true);
    g.particles.emit(_p.set(_p.x, 0.15, _p.z), { count: 16, colors: ['#ffffff', '#cdeffa'], speed: 2.2, up: 3.4, size: 0.08, life: 0.6, gravity: -10, floor: -0.05 });
    quiet(() => g.audio.splash(0.9, _p.x, _p.z));
    g.buzz([30, 30, 30]);
    this.state = 'chase';
    this.phase = 'rest';
    this.startDive();
  }

  // 이겼다: 잠깐 멈칫, 환호, 큰 물기둥, 지폐가 보물 더미로 날아든다. 고래는 꼬리를 흔들며 가라앉고 난간에 소라가 하나 붙는다
  beginSpout() {
    const g = this.game;
    const st = g.stats;
    if (this.tier?.stat) st[this.tier.stat]++;
    // 5단계(참치 나라)부터는 보물 대신 고래고기가 고래 부두 천막에서 나온다(nation.whaleMeat)
    const NA = this.nation();
    if (NA) {
      this.catchSpout(NA);
      return;
    }
    const value = this.reward();
    this.state = 'spout';
    this.t = W.spout;
    this.k = 0;
    this.unmuteFloats();
    st.whales++;
    if (this.golden) st.whaleGolds++;
    this.missRow = 0;
    g.addRevenue(value);
    g.hitstop = Math.max(g.hitstop || 0, 0.12);
    // 지폐: 물기둥 꼭대기에서 보물 더미(그 발판 남쪽 다리 위)로 포물선
    const pile = this.ensurePile(this.spot);
    this.blowhole(_a);
    _a.y += 2.4;
    quiet(() => {
      this.treasureBills(pile, value, _a);
      g.cheer(1, 2.2);
    });
    const gold = this.golden;
    g.particles.emit(_a, { count: 40, colors: gold ? ['#fff1b8', '#ffd257', '#ffffff', '#f2b632'] : ['#ffffff', '#cdeffa', '#a8e6f0'], speed: 3.2, up: 5, size: 0.11, life: 1.1, gravity: -10, floor: -0.05 });
    g.particles.emit(_a, { count: 28, colors: ['#ffd261', '#f2b632', '#fff6d6'], speed: 3.6, up: 4, size: 0.1, life: 1.2, gravity: -9, flat: true, floor: DECK_Y + 0.02 });
    g.ui.floatText(_q.set(pile.group.position.x, DECK_Y + 2.6, W.pileZ), `+${money(value)}`, 'money tip big', true);
    const icon = g.ui.headless ? '' : bannerIcon(gold);
    // 금액 뒤에 바로 조사를 붙이지 않는다('$30,000을'은 '달러를'로도 '만을'로도 읽힌다): '어치'를 받쳐 '를'이 하나로 맞게
    g.announce('대왕 고래를 이겼어요!', `고래가 보물 ${money(value)}어치를 뿜었어요 · 고래 친구 ${st.whales}마리`, gold ? 'goldwhale' : 'whale', { hold: 2400, icon });
    quiet(() => {
      g.audio.orderDone();
      g.audio.sparkleNotes(0.15);
    });
    g.buzz([40, 30, 60]);
    // 소라: 새로 붙은 것(황금이면 황금으로 바뀐 것)이 톡 튀어나온다
    const n = Math.min(st.whales, W.conches);
    const gl = Math.min(st.whaleGolds, n);
    this.syncTrophy(gold ? gl - 1 : st.whales <= W.conches ? n - 1 : -1);
    this.hooks = 0;
  }

  // 5단계 모듈(참치 나라)이 서 있나: 그 뒤로 이긴 고래는 고래고기가 되고 글은 고기잡이 말이다
  nation() {
    const m = this.game.mods && this.game.mods.nation;
    return m && m.whaleMeat ? m : null;
  }

  treasureBills(pile, value, at) {
    const bills = Math.min(24, Math.max(6, Math.round(value / 5000)));
    const each = Math.floor(value / bills);
    for (let i = 0; i < bills; i++) pile.addBill(i === bills - 1 ? value - each * (bills - 1) : each, at, 0.15 + i * 0.045);
  }

  // 5단계: 잡았다. 물기둥과 환호, 고래는 가라앉고(웃는 얼굴 없이) 고래고기가 천막에서 네모 상자로 고기 깔판에 쏟아진다. 소라는 붙지 않는다
  catchSpout(NA) {
    const g = this.game;
    const st = g.stats;
    this.state = 'spout';
    this.t = W.spout;
    this.k = 0;
    this.unmuteFloats();
    st.whales++;
    if (this.golden) st.whaleGolds++;
    this.missRow = 0;
    g.hitstop = Math.max(g.hitstop || 0, 0.12);
    this.blowhole(_a);
    _a.y += 2.4;
    const gold = this.golden;
    const n = quiet(() => {
      g.cheer(1, 2.2);
      return NA.whaleMeat(this.tier ? this.meatGold : gold, _a);
    });
    if (this.treasure) {
      const pile = this.ensurePile(this.spot);
      g.addRevenue(this.treasure);
      quiet(() => this.treasureBills(pile, this.treasure, _a));
      g.ui.floatText(_q.set(pile.group.position.x, DECK_Y + 2.6, W.pileZ), `+${money(this.treasure)}`, 'money tip big', true);
    }
    g.particles.emit(_a, { count: 40, colors: gold ? ['#fff1b8', '#ffd257', '#ffffff', '#f2b632'] : ['#ffffff', '#cdeffa', '#a8e6f0'], speed: 3.2, up: 5, size: 0.11, life: 1.1, gravity: -10, floor: -0.05 });
    const icon = g.ui.headless ? '' : bannerIcon(gold);
    const title = this.tier?.name || (gold ? '황금 대왕 고래' : '대왕 고래');
    const more = this.treasure ? `보물 ${money(this.treasure)}` : `잡은 고래 ${NA.whaleCatches}마리`;
    g.announce(`${title}를 잡았어요!`, `${n > 0 ? `고래고기 ${n}덩이가 고래 부두 천막으로 와요` : '남은 고래고기를 부두에서 팔았어요'} · ${more}`, gold ? 'goldwhale' : 'whale', { hold: 2400, icon });
    quiet(() => {
      g.audio.orderDone();
      g.audio.sparkleNotes(0.15);
    });
    g.buzz([40, 30, 60]);
    this.hooks = 0;
  }

  // 놓쳤다(사건 시계가 다 됐다): 꼬리를 흔들며 돌아간다. 놀리지 않는다. 앞 고래도 놓쳤으면 다음 고래는 시간을 더 받는다
  beginLeave() {
    const g = this.game;
    this.state = 'leave';
    this.t = W.leave;
    this.k = 0;
    this.unmuteFloats();
    g.stats.whaleMisses++;
    this.missRow++;
    this.hooks = 0;
    this.glide.copy(this.wp);
    if (this.nation()) g.announce('대왕 고래가 도망갔어요', '다음에 또 나타나요', 'whale', { hold: 2400, icon: g.ui.headless ? '' : bannerIcon(false) });
    else g.announce('대왕 고래가 놀다 갔어요', '다음에 또 와요', 'whale', { hold: 2400, icon: g.ui.headless ? '' : bannerIcon(false) });
    g.audio.miss();
  }

  // 다음 고래까지(게임 난수 한 번)
  rest() {
    this.state = 'off';
    this.hooks = 0;
    this.guest = false;
    if (this.tier) {
      this.tier = null;
      this.treasure = 0;
    }
    this.unmuteFloats();
    // 5단계 고래 망루를 사면 간격이 짧다(nation.whaleEvery). 난수는 그대로 하나
    const NA = this.nation();
    const ev = (NA && NA.whaleEvery()) || W.every;
    this.t = ev[0] + Math.random() * (ev[1] - ev[0]);
    if (this.view) {
      this.view.w.root.visible = false;
      this.view.sp.mesh.visible = false;
      this.view.ropes.visible = false;
      this.view.rings.visible = false;
    }
    this.leanW = 0;
    this.setLean(0);
  }

  // ───────── 그림 ─────────

  ensureView() {
    if (this.view) return this.view;
    const g = this.game;
    this.view = quiet(() => {
      const w = makeWhale();
      w.root.rotation.order = 'YXZ';
      const sp = makeSpout();
      const ropes = makeRopes(MAX_ROPES * SEGS);
      const rings = makeRings(N + 1, W.spotR);
      for (const o of [w.root, sp.mesh, ropes, rings]) {
        o.visible = false;
        g.scene.add(o);
      }
      return { w, sp, ropes, rings };
    });
    return this.view;
  }

  tierView(v) {
    const scale = this.tier?.scale || 1;
    v.w.root.scale.setScalar(scale);
    if (scale > 1 && !v.crown) {
      v.crown = quiet(() => makeRoyalCrown(0.26));
      v.crown.position.set(0, 1.0, 1.04);
      v.w.root.add(v.crown);
      this.superSurface = W.surface.map(([x, z, yaw]) => [x, z + SUPER_SURFACE_Z, yaw]);
    }
    if (v.crown) v.crown.visible = scale > 1;
    const n = this.tier?.hooks || MAX_ROPES;
    if (n * SEGS > v.ropes.instanceMatrix.count) {
      v.ropes.removeFromParent();
      v.ropes.dispose();
      v.ropes.geometry.dispose();
      v.ropes = quiet(() => makeRopes(n * SEGS));
      v.ropes.visible = false;
      this.game.scene.add(v.ropes);
      if (!STEP_TEXT.stay[n]) addStepText(n);
    }
  }

  surface(i) {
    return (this.tier?.scale ? this.superSurface : W.surface)[i];
  }

  // 보물 더미(돈다발): 처음 이길 때 짓는다. 비어 있으면 이번 발판 남쪽으로 옮기고, 아직 돈이 남아 있으면 그 자리에 더 쌓는다
  ensurePile(i) {
    const sx = W.pileX[i];
    const zone = { x0: sx - 0.95, x1: sx + 0.95, z0: W.pileZ - 0.95, z1: W.pileZ + 0.95 };
    if (!this.pile) {
      this.pile = quiet(() => new CashPile(this.game, [sx, W.pileZ], zone, false));
      this.pileAt = i;
    } else if (this.pile.stack.count === 0 && this.pile.overflow === 0 && this.pileAt !== i) {
      this.pile.group.position.x = sx;
      this.pile.zone = zone;
      this.pileAt = i;
    }
    this.pile.group.visible = true;
    return this.pile;
  }

  // 다리 북쪽 난간 소라 줄(이긴 고래마다 하나, 열 개까지, 황금 고래는 황금 소라). pop: 톡 튀어나올 소라 번호
  syncTrophy(pop = -1) {
    const g = this.game;
    // 소라는 3·4단계에 놀러 온 고래만 단다.
    const NA = this.nation();
    const n = Math.min(Math.max(0, (g.stats.whales || 0) - (NA ? NA.whaleCatches : 0)), W.conches);
    if (!n && !this.trophy) return;
    if (!this.trophy) {
      this.trophy = quiet(() => makeConches(W.conches));
      g.scene.add(this.trophy);
    }
    const m = this.trophy;
    const gold = Math.min(g.stats.whaleGolds || 0, n);
    for (let i = 0; i < n; i++) {
      this.conchMatrix(i, i === pop ? 0.01 : 1);
      m.setColorAt(i, i < gold ? C_GOLD : C_SHELL);
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
    this.popI = pop;
    this.popT = pop >= 0 ? 0 : 1;
  }

  conchMatrix(i, s) {
    const x = W.conchX[i];
    _quat.setFromAxisAngle(_up, 0.5 + (i % 3) * 0.35);
    _m.compose(_p.set(x, DECK_Y + 0.56, RAIL_Z - 0.12), _quat, _s.set(s, s, s));
    this.trophy.setMatrixAt(i, _m);
  }

  // 5단계 고래 감개는 다리 어귀 북쪽 난간 곁(캠프 해안)에 둔다.
  buildWinch(animate) {
    if (this.winch) return;
    const g = this.game;
    this.winch = quiet(() => makeWinch());
    this.winch.root.position.set(W.winch[0], DECK_Y - 0.04, W.winch[1]);
    g.scene.add(this.winch.root);
    if (animate) {
      g.popIn(this.winch.root, 0.6);
      g.particles.emit(_p.set(W.winch[0], DECK_Y + 1.0, W.winch[1]), { count: 24, colors: ['#e2c48d', '#ffffff', '#cfa86a'], speed: 2.2, up: 3, size: 0.08, life: 0.8 });
    }
  }

  // 고래 입(밧줄을 무는 곳)과 숨구멍(물기둥)의 월드 자리: 자세는 보는 쪽·고개만 본다(옆 기울기는 작아서 뺀다)
  local(L, out) {
    const cp = Math.cos(this.wpitch);
    const sp = Math.sin(this.wpitch);
    const scale = this.tier?.scale || 1;
    const lx = L.x * scale;
    const ly = (L.y * cp - L.z * sp) * scale;
    const lz = (L.y * sp + L.z * cp) * scale;
    const cy = Math.cos(this.wyaw);
    const sy = Math.sin(this.wyaw);
    return out.set(this.wp.x + lx * cy + lz * sy, this.wp.y + ly, this.wp.z - lx * sy + lz * cy);
  }

  mouth(out) {
    return this.local(WHALE_LOCAL.mouth, out);
  }

  blowhole(out) {
    return this.local(WHALE_LOCAL.blow, out);
  }

  // 플레이어의 손(밧줄을 쥐는 곳)
  hand(out) {
    const p = this.game.player;
    out.set(p.x + Math.sin(p.yaw) * 0.25, DECK_Y + 0.85, p.z + Math.cos(p.yaw) * 0.25);
    return out;
  }

  // 발판 i의 난간(밧줄을 묶는 곳). k: 같은 발판에 여럿 묶이면 조금씩 비킨다
  rail(i, k, out) {
    return out.set(W.spots[i][0] + (k - 1.5) * 0.12, DECK_Y + 0.64, RAIL_Z);
  }

  // 플레이어 몸을 뒤로 젖힌다(당기는 자세: 0 ~ 1). 음수면 앞으로 끌려간다
  setLean(w) {
    const av = this.game.player.avatar;
    if (av && 'lean' in av) av.lean = -0.3 * w;
  }

  animate(dt, t) {
    const v = this.view;
    this.throwT += dt;
    // 소라가 튀어나온다(0.5초)
    if (this.popT < 1 && this.trophy) {
      this.popT = Math.min(1, this.popT + dt / 0.5);
      if (this.popI >= 0 && this.popI < this.trophy.count) {
        this.conchMatrix(this.popI, Math.max(0.01, ease.outBack(this.popT)));
        this.trophy.instanceMatrix.needsUpdate = true;
      }
    }
    if (!v || this.state === 'off') return;
    const g = this.game;
    const st = this.state;
    const w = v.w;
    let show = true;
    let spout = 0;
    let tailX = 0.12 + Math.sin(t * 1.3) * 0.08;
    let tailY = Math.sin(t * 2.1) * 0.25;
    let roll = 0;
    let pitch = PITCH;
    const S = this.surface(this.spot);
    if (st === 'warn') {
      // 먼바다에서 첫 발판 앞바다로 미끄러져 온다(물속 그림자). 마지막에 그 발판 쪽으로 돌아선다
      const k = ease.inOutCubic(1 - Math.max(0, this.t) / W.warn);
      const dx = S[0] - this.glide.x;
      const dz = S[1] - this.glide.z;
      this.wp.set(this.glide.x + dx * k, DEEP_Y, this.glide.z + dz * k);
      const travel = Math.atan2(dx, dz);
      this.wyaw = travel + angDiff(S[2], travel) * smoothstep(0.6, 1, k);
      pitch = 0;
      tailX = Math.sin(t * 4) * 0.35;
      tailY = Math.sin(t * 3.2) * 0.3;
    } else if (st === 'chase') {
      const k = 1 - Math.max(0, this.subT) / this.subLen;
      if (this.sub === 'rise') {
        // 황금 고래는 거품이 두 곳에서 같이 오르니 몸을 숨긴다(어디서 뿜을지 그림자로 알려 주지 않는다)
        if (this.decoy >= 0) show = false;
        this.wp.set(S[0], DEEP_Y + (SURF_Y - 0.5 - DEEP_Y) * ease.inOutCubic(k), S[1]);
        this.wyaw = S[2];
        pitch = PITCH - 0.15 * (1 - k);
        this.rippleT -= dt;
        if (this.rippleT <= 0) {
          this.rippleT = 0.25;
          g.ripples.spawn(S[0] + (this.jitter() - 0.5) * 0.8, S[1] + (this.jitter() - 0.5) * 0.8, 0.9, 0.7);
          if (this.decoy >= 0) {
            const D = this.surface(this.decoy);
            g.ripples.spawn(D[0] + (this.jitter() - 0.5) * 0.8, D[1] + (this.jitter() - 0.5) * 0.8, 0.9, 0.7);
          }
        }
      } else if (this.sub === 'up') {
        const e = Math.min(1, (this.subLen - this.subT) / 0.3);
        this.wp.set(S[0], SURF_Y - 0.5 * (1 - ease.outBack(e)) + Math.sin(t * 1.7) * 0.04, S[1]);
        this.wyaw = S[2];
        pitch = PITCH + Math.sin(t * 1.3) * 0.03;
        spout = 2.7 * ease.outCubic(e) + Math.sin(t * 7) * 0.12;
        // 칙칙: 물기둥이 서 있는 동안 이어지는 소리
        this.hissT -= dt;
        if (this.hissT <= 0) {
          this.hissT = 0.45;
          this.hissOpt.gain = 0.05 * g.audio.near(S[0], S[1]);
          quiet(this.hissFn);
        }
        this.rippleT -= dt;
        if (this.rippleT <= 0) {
          this.rippleT = 0.4;
          g.ripples.spawn(S[0], S[1], 1.8, 1.0);
        }
      } else {
        // 잠수: 문 채로 잠깐 버티다 가라앉고, 물속에서 다음 발판 앞바다로 옮겨 간다(황금 고래는 깊이 숨는다)
        const N2 = this.surface(this.next >= 0 ? this.next : this.spot);
        const el = this.subLen - this.subT;
        const sink = smoothstep(0.25, 0.9, el);
        const move = smoothstep(0.7, this.subLen, el);
        this.wp.set(S[0] + (N2[0] - S[0]) * move, SURF_Y + (DEEP_Y - SURF_Y) * sink, S[1] + (N2[1] - S[1]) * move);
        // 막 밧줄을 물었으면 고개를 도리도리(던진 뒤 0.33초)
        this.wyaw = S[2] + angDiff(N2[2], S[2]) * move + (this.hooked ? Math.sin(this.throwT * 30) * 0.12 * Math.max(0, 1 - this.throwT * 3) : 0);
        pitch = PITCH + 0.35 * Math.sin(sink * Math.PI);
        tailX = 0.12 + 0.9 * Math.sin(sink * Math.PI);
        if (this.golden && sink >= 1) show = false;
      }
    } else if (st === 'tug') {
      // 줄다리기: 쉬는 동안 고개를 들고 버티고, 예고에 꼬리를 들고, 버둥대며 흔든다
      const el = this.phaseLen - this.phaseT;
      let back = 0;
      if (this.phase === 'rest') {
        pitch = PITCH - 0.1 - Math.sin(t * 2.2) * 0.04;
        back = 0.15 + Math.sin(t * 2.2) * 0.08;
      } else if (this.phase === 'tell') {
        const k = smoothstep(0, 0.35, el);
        pitch = PITCH + 0.08 * k;
        tailX = 0.12 + 1.0 * k;
        tailY = Math.sin(t * 9) * 0.15 * k;
      } else {
        roll = Math.sin(t * 17) * 0.2;
        pitch = PITCH + Math.sin(t * 11) * 0.08;
        tailX = 0.6 + Math.sin(t * 13) * 0.45;
        tailY = Math.sin(t * 9) * 0.5;
        back = 0.35 + Math.sin(t * 15) * 0.1;
        this.rippleT -= dt;
        if (this.rippleT <= 0) {
          this.rippleT = 0.22;
          g.ripples.spawn(this.wp.x + (this.jitter() - 0.5) * 2, this.wp.z + (this.jitter() - 0.5) * 2, 1.4, 0.8);
        }
      }
      const sy = Math.sin(S[2]);
      const cy = Math.cos(S[2]);
      this.wp.set(S[0] - sy * back, SURF_Y + Math.sin(t * 1.9) * 0.04, S[1] - cy * back);
      this.wyaw = S[2] + (this.phase === 'thrash' ? Math.sin(t * 13) * 0.12 : 0);
    } else if (st === 'spout') {
      // 이겼다: 큰 물기둥, 꼬리 흔들며 웃다가 가라앉는다
      this.k += dt;
      const k = this.k / W.spout;
      spout = 4.4 * ease.outCubic(Math.min(1, this.k / 0.35)) * (1 - smoothstep(0.55, 0.95, k)) + Math.sin(t * 8) * 0.15;
      tailX = 0.9 + Math.sin(t * 6) * 0.35;
      tailY = Math.sin(t * 7) * 0.55;
      this.wp.y = SURF_Y + (DEEP_Y - SURF_Y) * smoothstep(0.55, 1, k) + Math.sin(t * 2.5) * 0.05;
      pitch = PITCH - 0.08;
    } else if (st === 'leave') {
      // 놓쳤다: 꼬리를 흔들고 가라앉아 먼바다로
      this.k += dt;
      const k = this.k / W.leave;
      tailX = 0.8 * Math.sin(Math.min(1, k * 2) * Math.PI) + 0.1;
      tailY = Math.sin(t * 6) * 0.5;
      const sw = smoothstep(0.35, 1, k);
      this.wp.set(this.glide.x + (W.from[0] - this.glide.x) * sw * 0.35, SURF_Y + (DEEP_Y - SURF_Y) * smoothstep(0.2, 0.7, k), this.glide.z + (W.from[1] - this.glide.z) * sw * 0.35);
      pitch = PITCH + 0.3 * smoothstep(0.2, 0.7, k);
    }
    this.wpitch = pitch;
    w.root.visible = show;
    w.root.position.copy(this.wp);
    w.root.rotation.set(pitch, this.wyaw, roll);
    w.tail.rotation.set(tailX, tailY, 0);
    // 물기둥: 숨구멍에서 위로(scale.y가 높이)
    const sp = v.sp.mesh;
    sp.visible = show && spout > 0.05;
    if (sp.visible) {
      this.blowhole(sp.position);
      sp.scale.set(1 + spout * 0.05, spout, 1 + spout * 0.05);
    }
    this.drawRings(t);
    this.drawRopes(dt, t);
    this.drawBubbles();
    this.updateLean(dt);
  }

  // 발판 고리: 예고에는 셋 다 숨 쉬듯, 쫓는 동안 불 켜진(겨자) 발판과 꺼진 발판, 줄다리기에는 그 발판만 단계 색, 내려설 자리는 흰 고리
  drawRings(t) {
    const R = this.view.rings;
    const st = this.state;
    R.visible = st === 'warn' || st === 'chase' || st === 'tug';
    if (!R.visible) return;
    for (let i = 0; i <= N; i++) {
      let s = 0;
      let c = C_DIM;
      if (i === N) {
        // 내려설 자리(줄다리기 예고·버둥대기 동안)
        if (st === 'tug' && this.phase !== 'rest') {
          s = 0.75 + Math.sin(t * 9) * 0.08;
          c = C_OFF;
        }
      } else if (st === 'warn') {
        s = 0.9 + Math.sin(t * 5 + i) * 0.1;
        c = C_WARN;
      } else if (st === 'chase') {
        const lit = (this.sub === 'rise' && (i === this.spot || i === this.decoy)) || (this.sub === 'up' && i === this.spot && !this.hooked);
        if (lit) {
          s = 1 + Math.sin(t * (this.sub === 'rise' ? 14 : 7)) * 0.08 + (this.sub === 'up' ? (this.dwell / W.dwell) * 0.15 : 0);
          c = C_LIT;
        } else s = 0.82;
      } else if (st === 'tug' && i === this.spot) {
        s = 1;
        if (this.phase === 'rest') c = C_REST;
        else if (this.phase === 'tell') c = Math.sin(t * 22) > 0 ? C_TELL : C_TELL2;
        else {
          c = C_THRASH;
          s = 1 + Math.sin(t * 20) * 0.06;
        }
      }
      const x = W.spots[i === N ? this.spot : i][0];
      const z = i === N ? W.offZ : W.spots[i][1];
      _m.compose(_p.set(x, DECK_Y + 0.025 + i * 0.002, z), _id, _s.set(Math.max(s, 1e-4), 1, Math.max(s, 1e-4)));
      R.setMatrixAt(i, _m);
      const hex = c.getHex();
      if (this.ringCol[i] !== hex) {
        this.ringCol[i] = hex;
        R.setColorAt(i, c);
        R.instanceColor.needsUpdate = true;
      }
    }
    R.instanceMatrix.needsUpdate = true;
  }

  // 밧줄: 걸린 것마다 난간(줄다리기 중 마지막 밧줄은 발판에 선 플레이어 손)에서 고래 입까지. 쉬면 늘어지고 버둥대면 팽팽하게 떤다
  drawRopes(dt, t) {
    const v = this.view;
    const R = v.ropes;
    const n = this.state === 'chase' || this.state === 'tug' ? this.hooks : 0;
    R.visible = n > 0;
    if (!n) {
      R.count = 0;
      return;
    }
    this.mouth(_d);
    const tug = this.state === 'tug';
    const holding = tug && this.onRing(this.spot);
    // 처짐: 쥔 밧줄(줄다리기 마지막 줄)은 쉬면 늘어지고 예고에 당겨지고 버둥대면 팽팽하다. 다른 발판 난간에 묶어 둔 줄은 물속으로 깊이 처진다
    // (두 끝만 물 위로 보인다: 다리 난간과 나란히 늘어서 난간 밧줄처럼 읽히지 않게)
    let target = 0.38;
    if (tug) target = this.phase === 'rest' ? (holding ? 0.5 : 0.38) : this.phase === 'tell' ? 0.22 : 0.03;
    let seg = 0;
    for (let k = 0; k < n; k++) {
      const last = k === n - 1;
      const tied = !last || (tug && !holding);
      this.sag[k] += ((tied && !(last && this.throwT < THROW) ? 1.7 : target) - this.sag[k]) * Math.min(1, dt * 6);
      // 이 줄의 다리 쪽 끝: 막 던진 밧줄은 손에서 날아가고, 줄다리기에서 쥐고 있으면 손, 아니면 그 발판 난간
      if (last && (this.throwT < THROW || holding)) this.hand(_a);
      else this.rail(this.ropeAt[k], k, _a);
      _b.copy(_d);
      if (last && this.throwT < THROW) {
        const f = this.throwT / THROW;
        _b.lerpVectors(_a, _d, f);
        _b.y += Math.sin(f * Math.PI) * 0.9;
      }
      // 처진 곡선(이차 베지에): 가운데 조절점을 내리고, 버둥대면 옆으로 떤다. 쥔 줄은 물 위에 둔다
      _c.addVectors(_a, _b).multiplyScalar(0.5);
      _c.y = tied ? _c.y - this.sag[k] : Math.max(0.12, _c.y - this.sag[k]);
      if (tug && this.phase === 'thrash') {
        const sh = Math.sin(t * 46 + k) * 0.13;
        _c.x += sh * Math.cos(this.wyaw);
        _c.z -= sh * Math.sin(this.wyaw);
      }
      for (let i = 0; i < SEGS; i++) {
        bezier(_a, _c, _b, i / SEGS, _p);
        bezier(_a, _c, _b, (i + 1) / SEGS, _q);
        _s.subVectors(_q, _p);
        const len = _s.length();
        _quat.setFromUnitVectors(_up, len > 1e-6 ? _s.multiplyScalar(1 / len) : _up);
        _p.add(_q).multiplyScalar(0.5);
        // 쥔 줄은 조금 굵게(화면에서 '내 밧줄'이 먼저 읽히게)
        const th = tied ? 1 : 1.35;
        _m.compose(_p, _quat, _s.set(th, Math.max(len, 1e-4), th));
        R.setMatrixAt(seg++, _m);
      }
    }
    R.count = seg;
    R.instanceMatrix.needsUpdate = true;
  }

  // 말풍선: 밧줄 걸기(발판에 서 있는 동안 채워진다), 줄다리기 게이지(단계 글 + 막대).
  // 발판에 선 플레이어와 든 것(돈다발·요리 더미) 위로 띄워 바로 반응해야 할 때 플레이어를 가리지 않게 한다.
  drawBubbles() {
    const g = this.game;
    if (g.ui.headless) return;
    const x = W.spots[this.spot][0];
    const z = W.spots[this.spot][1];
    if (this.state === 'chase' && this.sub === 'up' && !this.hooked && this.dwell > 0) {
      g.ui.bubble('whale-hook', _p.set(x, this.bubbleY(2.1), z), hookHtml(this.dwell / W.dwell), 'order work');
    } else if (this.state === 'tug') {
      g.ui.bubble('whale-tug', _p.set(x, this.bubbleY(2.25), z), tugHtml(this.phase, this.gauge / this.tugNeed()), TUG_CLS[this.phase]);
    }
  }

  // 발판 말풍선 높이: 플레이어 머리(base)와 품에 든 더미 꼭대기(player.js '가득!' 말풍선과 같은 셈) 가운데 높은 쪽 위.
  // 썰매가 있으면 요리 더미는 썰매에 실려 손에는 돈다발만 든다
  bubbleY(base) {
    const p = this.game.player;
    const dish = p.sled || !p.carry ? 0 : p.carry.count * STEAK_H;
    const cash = p.cash ? p.cash.count * BILL.h : 0;
    return DECK_Y + Math.max(base, 1.6 + Math.max(dish, cash));
  }

  // 당기는 자세: 쉬는 동안 발판에 서 있으면 뒤로 젖히고 고래를 본다. 버둥대는 동안 버티면 앞으로 끌려간다
  updateLean(dt) {
    const p = this.game.player;
    let target = 0;
    if (this.state === 'tug' && this.onRing(this.spot)) {
      target = this.phase === 'thrash' ? -0.6 : 1;
      this.mouth(_p);
      p.faceTo(_p.x, _p.z);
    }
    const prev = this.leanW;
    this.leanW += (target - this.leanW) * Math.min(1, dt * 8);
    if (Math.abs(this.leanW) < 0.005 && target === 0) this.leanW = 0;
    if (this.leanW !== prev) this.setLean(this.leanW);
  }

  // ───────── 안내·딱지·봇 ─────────

  // 상태 딱지(null이면 숨김)
  statusText() {
    if (this.state === 'warn') return `${this.tier?.name || (this.golden ? '황금 대왕 고래' : '대왕 고래')}가 와요`;
    if (this.state === 'chase') return `${this.tier?.name || (this.golden ? '황금 고래' : '대왕 고래')} 밧줄 ${this.hooks}/${this.need()} · ${clock(this.hooks ? this.clock : Math.min(this.clock, this.unengaged))}`;
    if (this.state === 'tug') return `줄다리기 ${Math.floor((this.gauge / this.tugNeed()) * 100)}% · ${clock(this.clock)}`;
    return null;
  }

  // 목표 띠 안내 { key, text, at, ratio } | null. 처음 오는 고래는 큰 글씨 한 줄(whale1: 한 번 걸어 보면 끝).
  // 목표 띠가 매 프레임 묻는다: 답 객체 하나를 고쳐 돌려주고 글은 미리 지은 표에서 고른다(새로 짓지 않는다)
  step() {
    const st = this.state;
    if (st !== 'warn' && st !== 'chase' && st !== 'tug') return null;
    const g = this.game;
    const at = SPOT_AT[this.spot];
    if (st !== 'tug' && !g.firsts.has('whale1') && !(g.stats.whales > 0)) {
      const lit = st === 'chase' && (this.sub === 'up' || (this.sub === 'rise' && this.decoy < 0));
      return say('whale1', '물기둥이 솟는 발판으로 달려가요', lit ? at : MID_AT, null);
    }
    if (st === 'warn') return say('whale', this.golden ? '황금 고래가 와요 · 다리로 가요' : '대왕 고래가 와요 · 다리로 가요', MID_AT, null);
    if (st === 'chase') {
      const need = this.need();
      const ratio = this.hooks / need;
      const row = this.hooks * 8 + need;
      if (this.sub === 'up' && !this.hooked) return say('whale', (this.onRing(this.spot) ? STEP_TEXT.stay : STEP_TEXT.go)[row], at, ratio);
      if (this.sub === 'rise' && this.decoy < 0) return say('whale', STEP_TEXT.rise[row], at, ratio);
      return say('whale', STEP_TEXT.where[row], null, ratio);
    }
    const ratio = this.gauge / this.tugNeed();
    const on = this.onRing(this.spot);
    if (this.phase === 'rest') return say('whale-pull', on ? '당겨요! 발판에 서 있어요' : '발판에 서서 당겨요', at, ratio);
    if (this.phase === 'tell') return say('whale-tell', '곧 버둥대요 · 내려설 준비해요', OFF_AT[this.spot], ratio);
    return say('whale-let', on ? '놓아요! 발판에서 내려와요' : '잘했어요 · 버둥대는 동안 쉬어요', OFF_AT[this.spot], ratio);
  }

  // 보물 더미(game.cashPiles: 봇·안내가 줍는다)
  cashPile() {
    return this.pile;
  }

  // 봇 할 일(autopilot.js가 대왕 참치 규칙 곁에서 부른다): 예고에는 다리 가운데, 쫓을 때 불 켜진 발판(가짜 거품이면 두 발판 가운데서 기다린다,
  // 잠수 중에는 다음 후보 둘의 가운데), 줄다리기는 쉬는 동안 발판, 예고가 시작되고 0.25초 뒤 내려설 자리, 버둥대기가 끝나고 0.25초 뒤 다시 발판
  botJob() {
    const st = this.state;
    if (st !== 'warn' && st !== 'chase' && st !== 'tug') return null;
    const hint = '대왕 고래! 물기둥 발판으로';
    const out = (x, z) => ({ x, z, why: 'whale', hint });
    const spot = (i) => out(W.spots[i][0], W.spots[i][1]);
    const mid = (i, j) => out(this.offPads((W.spots[i][0] + W.spots[j][0]) / 2, W.spots[i][1]), W.spots[i][1]);
    if (st === 'warn') return out(W.spots[1][0], -1.6);
    if (st === 'chase') {
      if (this.sub === 'up' && !this.hooked) return spot(this.spot);
      if (this.sub === 'rise') return this.decoy >= 0 ? mid(this.spot, this.decoy) : spot(this.spot);
      // 잠수 중(또는 막 걸었다): 다음은 지금 발판 말고 둘 가운데 하나다(어느 쪽인지는 아직 모른다)
      return mid((this.spot + 1) % N, (this.spot + 2) % N);
    }
    const el = this.phaseLen - this.phaseT;
    const off = this.phase === 'thrash' || (this.phase === 'tell' && el >= BOT_LAG) || (this.phase === 'rest' && this.prevPhase === 'thrash' && el < BOT_LAG && this.restI > 1);
    return off ? out(W.spots[this.spot][0], W.offZ) : spot(this.spot);
  }

  // 봇이 기다리는 가운데 자리(x, 다리 위 z)가 지금 뜬 해금 패드(2×2: 서 있으면 돈이 빠진다) 위면 그 패드의 가까운 바깥 가장자리로 비킨다.
  // 한 마디 패드만 뜨므로 두 번 훑으면 된다. 봇 판단 때만 부른다(0.3초에 한 번)
  offPads(x, z) {
    const pads = this.game.pads;
    const half = PAD_SIZE / 2;
    for (let pass = 0; pass < 2; pass++) {
      let moved = false;
      for (let k = 0; k < pads.length; k++) {
        const p = pads[k];
        if (!p.visible || p.done || Math.abs(z - p.z) >= half || Math.abs(x - p.x) >= half) continue;
        const west = p.x - half - 0.15;
        const east = p.x + half + 0.15;
        x = x - west <= east - x ? west : east;
        moved = true;
      }
      if (!moved) break;
    }
    return x;
  }

  // 봇이 다음에 다시 판단할 때까지(초): 줄다리기의 0.25초 경계를 놓치지 않게(autopilot.update가 판단 시계를 이만큼으로 줄인다)
  botWake() {
    if (this.state !== 'tug') return Infinity;
    const el = this.phaseLen - this.phaseT;
    const thrash = this.golden ? G.tug.thrash : T.thrash;
    if (this.phase === 'rest') return (el < BOT_LAG && this.restI > 1 ? BOT_LAG - el : this.phaseT + BOT_LAG) + 0.01;
    if (this.phase === 'tell') return (el < BOT_LAG ? BOT_LAG - el : this.phaseT + thrash + BOT_LAG) + 0.01;
    return this.phaseT + BOT_LAG + 0.01;
  }

  // 시험·점검용으로 고래를 바로 부른다(gold가 true/false면 황금 여부를 정한다). 판에 손댄 표(taint)를 남긴다.
  forceStart(gold = null) {
    const g = this.game;
    g.run.taint = true;
    if (this.busy()) return false;
    this.gated = false;
    this.start(gold);
    return true;
  }

  // ───────── 저장 ─────────

  // { in: 다음 고래까지(문턱 전이면 null), sinceGold, save: { pile: 보물 더미 금액, at: 그 발판, fw: 배웅 손님이 왔으면 1 } }.
  // 배웅 손님은 올 때(예고) 왔다고 적는다: 새로 고침으로 다시 부를 수 없다.
  // 와 있던 고래는 끝난 것으로 치고, 다음 고래는 그 고래가 가장 늦게 끝날 때 + 간격의 긴 끝 뒤다(새로 고침으로 일찍 부르지 못하게).
  // 0.1초 단위로 올려 적는다(내려 적으면 그만큼 일찍 온다).
  serialize(extraLures = 0) {
    let at = null;
    const ev1 = W.every[1];
    if (!this.gated) {
      if (this.state === 'off') at = Math.max(0, this.t);
      else if (this.state === 'warn') at = Math.max(0, this.t) + this.dur() + TAIL + ev1;
      else if (this.state === 'chase' || this.state === 'tug') at = Math.max(0, this.clock) + TAIL + ev1;
      else at = Math.max(0, this.t) + ev1;
      at = Math.ceil(at * 10) / 10;
    }
    const pile = this.pile ? this.pile.total : 0;
    let save;
    if (pile > 0 || this.guestDone) {
      save = {};
      if (pile > 0) {
        save.pile = pile;
        save.at = this.pileAt;
      }
      if (this.guestDone) save.fw = 1;
    }
    const out = { in: at, sinceGold: this.sinceGold, save };
    if (this.game.unlocked.has('partygate')) {
      const refund = this.state === 'warn' || this.state === 'chase' || this.state === 'tug' ? this.tier?.lure || 0 : 0;
      out.lure = Math.min(L.lureCap, (this.lures || 0) + refund + extraLures);
    }
    return out;
  }

  // 불러온 판: 다음 고래까지(값이 없으면 문턱부터 다시), 보통 고래 수, 보물 더미, 배웅 손님이 왔나, 소라 줄.
  // 보물 더미는 손댄 저장에서도 MONEY_MAX까지만 받는다(돈다발 restore도 지폐·합을 제한한다).
  restore(d, ev) {
    const e = ev && typeof ev === 'object' ? ev : {};
    const a = W.resumeClamp[0];
    const stage = ladderStage(this.game);
    const b = Math.max(W.resumeClamp[1], LONGEST + (stage >= 5 ? L.whale[3].dur : 0));
    const v = finiteNum(e.whaleIn);
    this.state = 'off';
    if (stage >= 4) {
      this.tier = null;
      this.treasure = 0;
      this.lures = Math.min(L.lureCap, Math.max(0, Math.floor(finiteNum(e.whaleLure) || 0)));
    }
    this.guest = false;
    this.guestDue = false;
    this.hold = false;
    this.unmuteFloats();
    if (Number.isFinite(v)) {
      this.gated = false;
      this.t = Math.min(b, Math.max(a, v));
    }
    const sg = finiteNum(e.whaleSinceGold);
    if (Number.isFinite(sg) && sg >= 0) this.sinceGold = Math.min(99, Math.floor(sg));
    const s = d && typeof d === 'object' ? d : null;
    this.guestDone = !!s && (s.fw === 1 || s.fw === true);
    const amount = s ? Math.min(MONEY_MAX, finiteNum(s.pile)) : NaN;
    if (Number.isFinite(amount) && amount > 0) {
      const i = Number.isInteger(s.at) && s.at >= 0 && s.at < N ? s.at : 1;
      const pile = this.ensurePile(i);
      const bills = Math.min(12, Math.max(1, Math.round(amount / 5000)));
      const each = Math.floor(amount / bills);
      const vals = [];
      for (let k = 0; k < bills; k++) vals.push(k === bills - 1 ? amount - each * (bills - 1) : each);
      quiet(() => pile.restore(vals));
    }
    this.syncTrophy();
  }
}

function bezier(a, c, b, t, out) {
  const u = 1 - t;
  return out.set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z);
}

function smoothstep(a, b, x) {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

// 각 a에서 b를 뺀 값을 -π~π로
function angDiff(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}
