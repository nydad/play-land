// 4단계 단계 모듈의 계약과 등록표.
// 단계 파일(src/land.js)이 불릴 때 스스로 등록한다(registerStage). game.js는 등록된 모듈을 돌기만 하고 단계의 동작은 모듈이 맡는다.
//
// ── 이름 ──
//   단계 열쇠(config STAGES[].key = 모듈 열쇠 = 저장 칸 mods[key] = HUD 사건 딱지 #chip-ev<단계>): 'land'(4)
//   해금 id와 끝 조건: config/stage4.js(UNLOCKS_LAND · LAND_NEEDS). 끝 조건 칸의 통계는 아래 FINALE_STATS에 예약한다.
//
// ── 모듈 클래스(StageModule을 물려받는다. 없는 고리는 기본값이 아무것도 안 한다) ──
//   static ids                맡는 해금 id. 기본: stageIds(n)(그 단계 해금 모두: 문과 끝도 들어 있다)
//   static boot(game)         게임을 지을 때 한 번(불러오기 전): 문 전의 예고물을 위해 game.on('unlock', …)을 건다(그림은 quiet 안에서)
//   build(animate)            터를 짓는다(문을 산 순간 또는 불러온 판, quiet 난수 안에서). constructor가 부른다: 모듈은 constructor 대신 이것을 쓴다
//   onUnlock(id, animate)     맡은 해금을 세운다(문·끝 해금도 온다: 끝은 game이 기록·카드를 맡고 모듈은 연출만)
//   update(dt, t) · idle(t)   진행 중 / 멈춘 동안(애니메이션만)
//   serialize() · restore(d)  저장 칸 mods[key]. 불러올 때는 해금을 다 세운 뒤에 restore(d)가 온다(d가 없으면 undefined)
//   안내
//     todo()                  할 일 줄(목표 띠 밑, 셋까지) [{ kind?, text, at?, ratio?, state? }] | null
//     teach()                 첫 안내 { key, text, at, here, must } | null (here: 그 자리에 있나, must: 살 수 있는 패드가 있어도 띄운다 — 문 뒤 첫 1분,
//                             DOOR_TEACH). key가 LAND_TEACH의 것이면 큰 글씨
//     eventStep()             사건이 와 있어 지금 가장 급한 안내 { key, text, at, ratio } | null
//     playGoal(id)            놀아서 얻는 해금(by: 'play') id가 지금 마디일 때의 목표 띠 { text, at?, ratio? } | null(그 단계 첫 줄이 뜬다)
//     finaleNeeds(n)          끝 조건 안내 { at:[x,z]|null, text } | null (자기 단계 끝 조건 n일 때만. game.needsTarget이 부른다)
//     handsSpot(kind)         든 것을 가져갈 곳 [x,z] | null
//   화면
//     cameraBounds(cb, b)     화면 과녁 범위 cb { x0, x1, z0, z1 }를 넓힌다(b = 화면비에 맞춘 CAMERA.bounds)
//     camDistMult(x, z)       플레이어 자리 (x, z)에서 화면 거리 배율(큰 쪽) | 1
//     chips()                 상태 딱지 [{ text, warn }]: 첫 칸이 HUD 사건 딱지(#chip-ev4)
//     showoff(id)             그 해금을 산 순간의 '무엇이 얼마나' 연출(src/showoff.js) · looks() 모양의 지문 글(검사가 불러오기 전후를 견준다)
//     redrawSigns()           늦게 온 글꼴로 간판을 다시
//     finaleStep(id, k, animate) 끝 패드 25·50·75%(k 1~3) 꾸밈. 불러온 판은 game.finaleStepOf(id)로 다시 세운다
//   벌이와 사건
//     busy()                  큰 사건(때맞춰 오는 일)이 와 있나: 사건끼리 겹치지 않게. 새 사건은 game.eventBusy(자기 열쇠)가 false일 때만 시작
//     cashPiles()             돈다발(봇·안내·자리 비움 금고 규칙)
//     dishPrice(m)            모듈이 더한 물건의 값 | undefined(모르는 종류). 물건 층은 pools.addKind로 더한다
//     setMasteryLv(trackId, lv, animate)  제 강화 줄의 단계 겉모양(mastery.js apply가 quiet 안에서 부른다)
//     laneMult(x, z)          그 자리 걸음 배율 | 1        tideScale()  금빛 물결 사이 시간 배율 | 1
//   봇
//     botIntents(bot, phase, kind, full, O)  할 일 { x, z, why, hint? } | null. phase: 'urgent' 사건, 'carry' 든 것을 어디로, 'work' 손일
//     urgentKind(carry)       여럿을 들었을 때 사건이 바라는 종류 | null
//     pickWant(pk, cap)       이번에 집을 수(자기 의도 pk.intent만 답한다) | undefined
//   navSpots()                navmap이 닿는지 볼 곳 [{ name, x, z, r, ch }]
// 모듈이 직접 쓰는 game 칸: unlock(id)(놀아서 얻는 해금을 준다), walkRects(걸을 바닥 [x0,x1,z0,z1]), obstacles, sources·sinks(손으로 집고 놓는 곳),
// helpers(일꾼), textures.registerIcon(패드 그림), audio.tone·noise, ui.toast·floatText·bubble·banner, quiet(fx.js: 그림만 짓는 난수),
// notifyOnce·canNotifyOnce(LAND_FIRSTS에 예약한 열쇠), showcase = { x, z, t0, t1 }(게임 시각 stats.time 동안 화면이 그 자리로 갔다 온다)
import { STAGES, STAGE_IDS } from './config.js';

export const STAGE_MODS = new Map();

// 단계 끝 조건 칸 → 통계 꼴(game.js STATS가 합친다: 'n' 세는 수, 'v' 값). friends: 사귄 바다 친구, landTime: 개장의 밤까지의 시각(STAGES timeStat)
export const FINALE_STATS = { friends: 'n', landTime: 'v' };
// 조건 칸의 안내 말과 셈 말(game.js NEED_LABEL·NEED_UNIT이 합친다)
export const NEED_WORDS = { friends: ['바다 친구', '마리'] };
// 큰 글씨 첫 안내 열쇠(game.js TEACH·FIRSTS가 합친다). 1~3단계 열쇠와 겹치지 않게 'lt'로 시작한다. lt0: 문을 산 뒤의 첫 줄
export const LAND_TEACH = ['lt0'];
// 문 뒤 첫 안내 시간(게임 초, 이 판에서 문을 산 때부터): first초 동안 띠에 단계 첫 줄이 살 수 있는 패드보다 먼저 뜬다
// (must: 돈이 넉넉해도 '…설치하러 가요'에 묻히지 않게). 불러온 판은 문 시각을 모르니 건너뛴다
export const DOOR_TEACH = { first: 20 };
// 한 번 알림 열쇠(FIRSTS): 문 패드 뜸 · 단계 목표 · 끝 조건 다 채움
export const LAND_FIRSTS = ['stage4pad', 'goal4', 'needs-land'];

export function registerStage(key, Cls) {
  STAGE_MODS.set(key, Cls);
}

// 해금 id를 맡는 모듈 열쇠(없으면 null)
export function stageModFor(id) {
  for (const [key, Cls] of STAGE_MODS) if (Cls.ids && Cls.ids.has(id)) return key;
  return null;
}

// 단계 n의 해금 묶음(문·끝 포함): 모듈의 static ids
export const stageIds = (n) => new Set(STAGE_IDS[n] || []);

// 단계 모듈의 바탕. game.js와 autopilot.js가 있는지 묻지 않고 부르는 고리는 여기 기본값이 있다. 나머지 고리는 있을 때만 부른다.
export class StageModule {
  // 물려받는 쪽이 static ids = stageIds(n)으로 덮는다
  static ids = new Set();

  constructor(game, animate) {
    this.game = game;
    this.t = 0;
    this.build(animate);
  }

  build(animate) {
    void animate;
  }

  onUnlock(id, animate) {
    void id;
    void animate;
  }

  update(dt, t) {
    this.t += dt;
    void t;
  }

  idle(t) {
    void t;
  }

  serialize() {
    return undefined;
  }

  restore(d) {
    void d;
  }

  botIntents(bot, phase, kind, full, O) {
    void bot;
    void phase;
    void kind;
    void full;
    void O;
    return null;
  }

  // 이번 접속에서 이 단계 문을 사서(연출과 함께) 연 뒤 지난 게임 초. 불러온 판·건너뛰기(debugJump)이거나 아직 안 샀으면 Infinity(game.boughtAt)
  doorAge() {
    const g = this.game;
    const S = STAGES.find((st) => st.n >= 4 && this.constructor.ids.has(st.door));
    const t = S && g.boughtAt ? g.boughtAt.get(S.door) : undefined;
    return Number.isFinite(t) ? Math.max(0, g.stats.time - t) : Infinity;
  }

  playGoal(id) {
    void id;
    return null;
  }

  finaleNeeds(n) {
    void n;
    return null;
  }

  busy() {
    return false;
  }

  cashPiles() {
    return [];
  }

  chips() {
    return null;
  }

  dishPrice(m) {
    void m;
    return undefined;
  }
}
