// 4~6단계 단계 모듈 계약과 등록표.
// 단계 파일(src/party.js·src/nation.js·src/festival.js)이 불릴 때 스스로 등록한다(registerStage). game.js는 등록된 모듈을 돌기만 하고,
// 각 단계의 동작은 모듈이 맡는다.
//
// ── 계약 이름 ──
//   단계 열쇠(config STAGES[].key = 모듈 열쇠 = 저장 칸 mods[key] = HUD 사건 딱지 ev4~ev6): 'party'(4) · 'nation'(5) · 'fest'(6)
//   새 물건 종류(src/pools.js KINDS6, pools.take/item): 'kimbap' · 'moduum'(4) · 'canbox' · 'whalemeat' · 'whalesteak'(5) · 'roast'(6)
//   등급 줄(config TIERS key): 'party' · 'nation' · 'fest'      강화 줄(config MASTERY.tracks id): 'moduum' · 'whale' · 'course'
//   사건 감독(EVENT_DIRECTORS, src/stagekit.js EventDirector를 물려받는다): 'partyTime'(4) · 'fleet'(5, 이름 '바다 건너 손님 배') · 'tasting'(6)
//   끝 조건 칸(config 단계 조각 *_NEEDS)은 단계별 왕실 행차와 각 단계의 손일을 센다.
//   해금 id: config/stage4.js·stage5.js·stage6.js의 UNLOCKS_* 표(마디 29~45)
//
// ── 모듈 클래스(StageModule을 물려받는다. 없는 고리는 기본값이 아무것도 안 한다) ──
//   static ids                맡는 해금 id(그 단계 해금 + 그 등급 해금 + 그 단계의 제자리 업그레이드). 기본: config STAGE_IDS[n]
//   static boot(game)         게임을 지을 때 한 번(불러오기 전): 문 전의 예고물을 위해 game.on('unlock', …)을 건다(그림은 quiet 안에서)
//   build(animate)            터를 짓는다(문을 산 순간 또는 불러온 판, quiet 난수 안에서). constructor가 부른다: 모듈은 constructor 대신 이것을 쓴다
//   onUnlock(id, animate)     맡은 해금을 세운다(문·끝 해금도 온다: 끝은 game이 기록·카드를 맡고 모듈은 연출만)
//   update(dt, t) · idle(t)    진행 중 / 멈춘 동안(애니메이션만)
//   serialize() · restore(d)  저장 칸 mods[key]. 불러올 때는 해금을 다 세운 뒤에 restore(d)가 온다(d가 없으면 undefined)
//   botIntents(bot, phase, kind, full, O)  봇 할 일 { x, z, why, hint? } | null. phase: 'urgent' 사건, 'carry' 든 것을 어디로, 'work' 손일.
//                             (autopilot.js modJob·eventKind가 부른다)
//   pickWant(pk, cap)         봇이 이번에 집을 수(자기 의도 pk.intent만 답한다) | undefined
//   finaleNeeds(n)            끝 조건 안내 { at:[x,z]|null, text } | null (자기 단계 끝 조건 n일 때만. game.needsTarget이 부른다)
//   eventStep()               사건이 와 있어 지금 가장 급한 안내 { key, text, at, ratio } | null
//   teach()                   첫 안내 { key, text, at, here, must } | null (here: 그 자리에 있나, must: 살 수 있는 패드가 있어도 띄운다 — 문 뒤 첫 1분,
//                             DOOR_TEACH). key가 TEACH6의 것이면 큰 글씨
//   handsSpot(kind)           든 것을 가져갈 곳 [x,z] | null
//   dishPrice(m)              새 물건 값 | undefined(모르는 종류)
//   chips()                   상태 딱지 [{ text, warn }]: 첫 칸이 HUD 사건 딱지(#chip-ev4~ev6)
//   busy()                    큰 사건(때맞춰 오는 일)이 와 있나: 사건끼리 겹치지 않게. 새 사건은 game.eventBusy(자기 열쇠)가 false일 때만 시작
//   cashPiles()               돈다발(봇·안내·자리 비움 금고 규칙)
//   cameraBounds(cb, b)       화면 과녁 범위 cb { x0, x1, z0, z1 }를 넓힌다(b = 화면비에 맞춘 CAMERA.bounds)
//   laneMult(x, z)            그 자리 걸음 배율(왕의 길·금빛 다리) | 1
//   tideScale()               금빛 물결(5단계부터 참치 떼) 사이 시간 배율 | 1
//   finaleStep(id, k, animate) 끝 패드 25·50·75%(k 1~3) 꾸밈. 불러온 판은 game.finaleStepOf(id)로 다시 세운다
//   setMasteryLv(trackId, lv, animate)  제 강화 줄의 단계 겉모양(mastery.js apply가 quiet 안에서 부른다)
//   outfit()                  참치 왕 차림(파티 리본·망토·왕홀)은 game이 단계 문으로 입힌다(player.setOutfit): 모듈은 고리 없음
//   redrawSigns()             늦게 온 글꼴로 간판을 다시
//   navSpots()                navmap이 닿는지 볼 곳 [{ name, x, z, r, ch }]
// 모듈이 직접 쓰는 game 칸: walkRects(걸을 바닥 [x0,x1,z0,z1]), obstacles, sources·sinks(손으로 집고 놓는 곳), helpers(일꾼),
// pools.take(kind)(새 물건 층: KINDS6은 처음 꺼낼 때 quiet 안에서 짓는다), textures.registerIcon(패드 그림), audio.tone·noise,
// ui.toast·floatText·bubble·banner, quiet(fx.js: 그림만 짓는 난수), tierWant(설비 곱빼기), notifyOnce·canNotifyOnce(FIRSTS에 예약한 열쇠),
// showcase = { x, z, t0, t1 }(게임 시각 stats.time 동안 화면이 그 자리로 갔다 온다), cardsDue(끝 카드 지연은 config cardSpec.delay)
import { STAGES, STAGE_IDS } from './config.js';

export const STAGE_MODS = new Map();

// 사건 감독 이름 → 그 감독을 가진 단계 열쇠(src/stagekit.js EventDirector의 name). game.eventLive가 모듈 열쇠로 센다
export const EVENT_DIRECTORS = { partyTime: 'party', fleet: 'nation', tasting: 'fest' };

// 단계 끝 조건 칸 → 통계 꼴(game.js STATS가 합친다: 'n' 세는 수). 'xxxLv'는 강화 줄 단계라 통계가 아니다(game.needValue)
export const FINALE_STATS = {
  royals4: 'n', royals5: 'n', royals6: 'n',
  // 4단계: 판 모둠 접시·파티 대성공(놓친 파티)·판 김밥
  moduum: 'n', parties: 'n', partiesMissed: 'n', kimbap: 'n', partyRevenue: 'v',
  // 5단계: 다 채운 주문 배·손님 배 만족(놓친 손님 배)·판 참치캔·판 고래 스테이크·받은 고래고기
  boats: 'n', fleets: 'n', fleetsMissed: 'n', canbox: 'n', whalesteak: 'n', whalemeat: 'n', nationRevenue: 'v',
  // 6단계: 연회에서 한 접시라도 먹은 손님·통구이를 먹은 손님(끝 조건)·시식회 만점(못 채운 시식회)·통구이 접시
  feasted: 'n', roastFed: 'n', tastings: 'n', tastingsMissed: 'n', roast: 'n', festRevenue: 'v',
  // 단계 끝 시각(config STAGES timeStat)
  time4: 'v', time5: 'v', time6: 'v',
};
// 조건 칸의 안내 말과 셈 말(game.js NEED_LABEL·NEED_UNIT이 합친다)
export const NEED_WORDS = {
  royals: ['왕실 행차', '번'],
  moduum: ['모둠', '판'], parties: ['파티 대성공', '번'], kimbap: ['김밥', '줄'],
  fleets: ['손님 배 만족', '번'], whalesteak: ['고래 스테이크', '접시'], whaleLv: ['고래 강화', ''],
  feasted: ['연회 손님', '명'], roastFed: ['통구이 손님', '명'], tastings: ['시식회 만점', '번'], courseLv: ['코스 강화', ''],
};
// 큰 글씨 첫 안내 열쇠(game.js TEACH·FIRSTS가 합친다): 단계마다 첫 손일 셋(pt1~pt3 · nt1~nt3 · ft1~ft3)과 첫 사건(pt4 · nt4 · ft4).
// 1~3단계 열쇠(p1·p2 덮밥 솥, s1~s3 섬, m1·m2 시장)와 겹치지 않게 두 글자 머리
// pt0 · nt0 · ft0: 문을 산 뒤 DOOR_TEACH.first초 동안 띠에 뜨는 그 단계 첫 줄(config STAGES first). 무엇을 만들어 누구에게 팔면 돈이 들어오는지 알려 준다
export const TEACH6 = ['pt0', 'pt1', 'pt2', 'pt3', 'pt4', 'nt0', 'nt1', 'nt2', 'nt3', 'nt4', 'ft0', 'ft1', 'ft2', 'ft3', 'ft4'];
// 문 뒤 첫 안내 시간(게임 초, 이 판에서 문을 산 때부터): first초 동안 띠에 단계 첫 줄 + 화살표가 새 돈 자리, money초까지는 그 단계 첫 손일 안내(teach)가
// 살 수 있는 패드보다 먼저 뜬다(must: 돈이 넉넉해도 '…설치하러 가요'에 묻히지 않게). 불러온 판은 문 시각을 모르니 건너뛴다
export const DOOR_TEACH = { first: 20, money: 60 };
// 한 번 알림 열쇠(FIRSTS): 단계마다 문 패드 뜸·단계 목표·끝 준비 완료·사건 조건 다 채움
export const FIRSTS6 = ['stage4pad', 'goal4', 'needs-party', 'parties3', 'stage5pad', 'goal5', 'needs-nation', 'fleets3', 'stage6pad', 'goal6', 'needs-fest', 'tastings3'];

export function registerStage(key, Cls) {
  STAGE_MODS.set(key, Cls);
}

// 해금 id를 맡는 모듈 열쇠(없으면 null)
export function stageModFor(id) {
  for (const [key, Cls] of STAGE_MODS) if (Cls.ids && Cls.ids.has(id)) return key;
  return null;
}

// 단계 열쇠 → 단계 표 줄
export const stageByKey = (key) => STAGES.find((s) => s.key === key) || null;
// 단계 n의 해금 묶음(문·끝·등급 포함): 모듈의 static ids 기본값
export const stageIds = (n) => new Set(STAGE_IDS[n] || []);

// 단계 모듈의 바탕. 고리마다 아무것도 안 하는 기본값을 둔다(game.js·autopilot.js가 고리를 부를 때 있는지 묻지 않아도 되게)
export class StageModule {
  // 물려받는 쪽이 static ids = stageIds(n)으로 덮는다
  static ids = new Set();

  constructor(game, animate) {
    this.game = game;
    this.t = 0;
    this.build(animate);
  }

  // 터를 짓는다(문을 산 순간 또는 불러온 판)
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
