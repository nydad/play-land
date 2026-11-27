// 5단계 「참치 나라」 조각(코드 이름 nation, game.mods.nation, ECON.nation). 순수 자료만 둔다(config.js가 합친다: 이 파일은 config.js를 부르지 않는다).
// 자리(NATION), 값(ECON_NATION), 해금 줄(UNLOCKS_NATION), 추천 차례(RECOMMEND_NATION), 강화 줄(MASTERY_NATION: 고래 강화), 등급 줄(TIERS_NATION: 없다),
// 끝 조건(NATION_NEEDS), 완성 카드(CARD_NATION), 알림 말(TEXT_NATION), 준비 깃발(NATION_READY), 없앤 해금 값(RETIRED_NATION).
// 바다 건너 마을들이 참치 왕국에 들어와 참치 나라가 된다. 참치 왕인 플레이어가 부두 어귀에 나라 깃발을 올린다.
// 시장은 참치 마을(지붕마다 나라 깃발, 손님은 마을 사람 옷), 항구는 나라 항구(새 부두·왕관 등대·통조림 공장·손님 배), 다리 남쪽은 고래 부두.
//
// 다른 모듈이 읽는 이름은 해금 id(아래 표), 강화 줄 id 'whale', 끝 조건 칸(fleets·whalesteak·whaleLv),
// 사건 감독 'fleet'(바다 건너 손님 배), 물건 종류 'canbox'(화면에는 '참치캔')·'whalemeat'·'whalesteak'이다.
import { UNLOCKS_PARTY } from './stage4.js';

export const STAGE4_LAST = Math.max(...UNLOCKS_PARTY.map((u) => u.step));
const S = (k) => STAGE4_LAST + k;

// 자리(북쪽이 화면 위). 항구 동쪽에 걸을 수 있는 부두(x 30~38)를 붙인다. 고래 부두는 다리 남쪽 바다 위에 새로 깐 걷는 마루다(다리 남쪽 난간이 열린다).
export const NATION = {
  // 문 패드(2단계 부두 시장 패드 자리, 부두 어귀)와 참치 왕이 올리는 나라 깃대(부두 북쪽 끝, 패드 동쪽)
  door: [5.2, -6.7],
  flagPole: [6.9, -7.75],
  // 나라 항구 허브(손님 배 뱃고동 · 끝 조건 화살표)
  hub: [26.0, -8.6],
  // 새 부두(걷는 바닥)와 계선주 x
  pier: { x0: 30.0, x1: 38.0, z0: -12.2, z1: -8.0 },
  pierBollards: [32.0, 34.0, 36.0],
  // 손님 배 셋의 배 칸: 배 A(참치캔, 옛 수출선 자리) · 배 B(고래 스테이크, 새 부두 북쪽) · 배 C(모둠, 새 부두 동쪽 끝 너머)
  berths: [[26.0, -13.75], [34.0, -13.6], [42.4, -13.6]],
  // 손님 배마다 한 종류, 싣는 칸도 따로(깃발은 칸 북서쪽 모서리). 배 A는 옛 화물선 싣는 칸(HARBOR.load)을 쓴다(nation.js)
  fleetKinds: ['canbox', 'whalesteak', 'moduum'],
  fleetFlags: [[24.25, -12.0], [30.8, -12.0], [35.1, -12.0]],
  fleetB: { zone: { x0: 31.0, x1: 33.6, z0: -12.1, z1: -10.9 }, stand: [32.3, -11.5] },
  fleetC: { zone: { x0: 35.3, x1: 37.9, z0: -12.1, z1: -10.9 }, stand: [36.6, -11.5] },
  fleetFrom: [72, -21],
  // 왕관 등대(2단계 등대 자리: 그 자리에서 바뀐다)
  lighthouse: [29.5, -11.45],
  // 부두 돈다발(손님 배가 값을 쏟는다)
  pierCash: [32.3, -9.0],
  // 문 연출의 첫 배는 왕관 등대를 지나 3번 줄(나라 항구 곁)로 한 번 와서 참치를 걸고 돌아간다. path는 먼바다에서 서는 자리까지의 4점 베지어다
  boats: {
    door: { line: 2, path: [[50, -18.5], [20, -18.5], [6, -12.5], [11.6, -10.0]] },
  },
  // 고래 부두: 다리(z −2.7~−0.5) 남쪽 바다 위 마루 둘(main 넓은 마루, strip 동쪽 띠: 패드 WA). 키 큰 몸은 칸의 북쪽·서쪽에 둔다
  whalePier: {
    main: { x0: -21.6, x1: -15.2, z0: -0.7, z1: 5.8 },
    strip: { x0: -15.2, x1: -11.2, z0: -0.7, z1: 1.6 },
  },
  // 다리 남쪽 난간을 걷는 x 구간과 '고래 부두' 간판
  railGap: [-21.4, -11.4],
  pierSign: [-18.4, -0.5],
  // 천막(고기가 나오는 곳, 남쪽이 입구) · 고기 깔판(천막 남쪽) · 고기 집는 칸(깔판 남쪽)
  tent: [-20.8, 0.95],
  heap: [-20.8, 2.62],
  heapBody: { x0: -21.55, x1: -20.05, z0: 2.0, z1: 3.25 },
  heapZone: { x0: -21.45, x1: -20.15, z0: 3.4, z1: 4.4 },
  heapStand: [-20.8, 3.9],
  // 고래 화덕(남쪽을 본다): 넣는 칸은 서쪽 옆, 꺼내는 칸(고래 스테이크 선반)은 동쪽 옆, 발판은 남쪽
  oven: [-17.6, 1.6],
  ovenBody: { x0: -18.6, x1: -16.6, z0: 0.9, z1: 2.3 },
  ovenIn: { x0: -19.8, x1: -18.75, z0: 1.2, z1: 2.2 },
  ovenInStand: [-19.27, 1.7],
  press: { x: -17.6, z: 2.9, r: 0.42 },
  ovenOut: { x0: -16.45, x1: -15.3, z0: 1.2, z1: 2.2 },
  ovenOutStand: [-15.87, 1.7],
  // 깃발 장대(몸 안에 세운다: 새 장애물이 없다): 고기 · 고기 → 화덕 · 고래 스테이크
  flagMeat: [-20.25, 2.1],
  flagOvenIn: [-18.5, 1.0],
  flagOvenOut: [-16.7, 1.0],
  // 고래 망루(캠프 북서쪽 해안)
  tower: [-8.9, -5.0],
  // 고래 수레가 쉬는 자리(고래 부두 동쪽 띠)와 다리 · 캠프 문 · 왕의 길로 나가는 길(ㄷ 동쪽 막대는 cartViaParty를 더 간다)
  cartRest: [-14.3, 0.2],
  cartVia: [[-13.0, -1.6], [-10.1, -1.6], [-8.6, 0.0]],
  cartViaParty: [[3.8, 0.0], [7.8, 4.2]],
  // 다리 난간과 캠프 남쪽을 따라 동쪽 창 위까지 잇는다.
  whaleLane: {
    path: [[-15.87, 1.7], [-15.06, 0.8], [-12.7, 0.8], [-11.55, -0.85], [-9.4, -0.85], [-6.5, 5.4], [3.4, 5.4], [4.1, 6.35], [8.65, 6.35], [10.95, 7.6]],
    h: 3.15, supports: [[-15.06, 0.8], [-11.55, -0.85], [-9.4, -0.85], [-6.5, 5.4], [0.75, 5.4], [3.4, 5.4], [8.52, 6.35]],
  },
  // 화덕 요리사가 서는 자리: 화덕 입 바로 앞(발판 북쪽). 발판 자리(press)는 비워 둔다(tests/navmap.mjs '화덕 발판').
  // 막는 칸은 cookR: 플레이어 반지름 0.38을 더해도 발판 가운데에 설 수 있다
  cookSpot: [-17.6, 2.35],
  cookR: 0.1,
};

// 5단계가 다 지어졌나
export const NATION_READY = true;

export const ECON_NATION = {
  // 손님 배가 사는 물건 한 개 값. 고래 한 마리가 내는 고기가 그때 매출에서 한 몫을 하도록 고래 스테이크 값을 잡는다.
  price: { canbox: 20000, whalesteak: 30000 },
  goldMult: { canbox: 2, whalesteak: 2 },
  // 통조림 공장은 ECON.packer.pack을 그대로 쓴다.
  // 고래 화덕: 고기 한 덩이 → 고래 스테이크 하나. 발판·요리사는 각각 초당 handPer·cookPer덩이를 굽는다.
  // inCap 넣는 칸, outCap 꺼내는 칸, feed 요리사가 깔판에서 넣는 칸으로 한 덩이씩 옮기는 간격(초).
  // keepMin은 손님 배가 고래 스테이크를 바라는 동안 고래 수레가 꺼내는 칸에 남기는 최소 수(4단계 handKeep과 같은 규칙).
  // 조이스틱이 idleStop초 동안 안 움직이면 발판이 멈춘다('졸고 있어요').
  grill: { handPer: 1.5, cookPer: 1.5, handBatch: 2, feed: 0.4, keepMin: 2, inCap: 12, outCap: 16, idleStop: 45, emptyWarn: 3, fullWarn: 2 },
  // 고래 레인의 투입 간격(초), 초당 이동 거리, 최대 접시 수.
  whaleLane: { every: 0.65, speed: 4, max: 12 },
  // 고래고기: 이긴 고래 meat덩이(황금 고래 goldMeat), 고래 감개를 사면 rope배. 깔판 heapCap(넘치면 천막 안에 기다린다)
  // 고래를 잡아 깔판에 못 올린 고기는 스테이크 값에 overflow를 곱해 바로 판다.
  whaleMeat: { meat: 24, goldMeat: 72, rope: 1.5, heapCap: 60, overflow: 0.6, fly: 1.1, flyGap: 0.03 },
  // 문 연출의 첫 배: door마리를 싣고 와서 hang초에 한 마리씩 레일에 건다(sail초 뱃길)
  boats: { door: 6, hang: 1.6, sail: 7 },
  // 바다 건너 손님 배(사건 'fleet', src/stagekit.js EventDirector): 5단계의 하나뿐인 배 주문이다. first초 뒤 처음, 손님 배 만족이 끝 조건만큼 모일 때까지
  // everyPre초마다, 그 뒤 every초마다. warn초 예고(그동안 배가 들어온다: come초) → dur초 머문다(almost초 남으면 깜빡) → leave초 떠난다.
  // 배마다 한 종류(배 A 참치캔 · 배 B 고래 스테이크 · 배 C 모둠), 싣는 칸도 따로다. 주문은 wants[종류] 사다리(손님 배 만족 수로 오른다).
  // 고래 스테이크를 머무는 동안 마련할 수 없으면 배 B는 오지 않는다(모둠을 못 만드는 판이면 배 C도). 온 배를 다 채우면 payMult배 + tip, 못 채우면 실은 만큼 제값.
  // 플레이어가 movedIn초 안에 움직였을 때만 시작한다(어디에 있든: 고래 부두에서 일해도 온다. hubR은 쓰지 않는다).
  // 시계가 다 된 대왕 고래가 있으면 고래가 먼저다(stagekit.js whaleDue). 문 때 대 있던 화물선이 떠날 때까지 기다린다.
  // 내리 pity.after번 놓치면 종류마다 사다리를 pity.less칸 내려 바란다(nation.js Fleet.orderCount). compactFrom번째부터 짧은 배너,
  // 참치 나라의 날 뒤로는 everyLate초마다. 6단계 문을 사면 손님 배는 물러나고(사건 자리는 단계마다 하나: stagekit.js retired) 대연회 뒤 다시 온다
  fleet: { first: 20, everyPre: [45, 60], every: [80, 100], everyLate: [200, 260], pity: { after: 2, less: 1 }, compactFrom: 4, warn: 8, come: 6, dur: 70, almost: 15, leave: 6, wants: { canbox: [6, 8, 10], whalesteak: [4, 6, 8], moduum: [4, 6, 8] }, payMult: 2, tip: 700000, hubR: 15, movedIn: 30, resumeClamp: [10, 240] },
  // 고래 망루: 고래 간격(초)
  watch: { every: [150, 190] },
  // 참치 떼는 5단계부터 금빛 물결을 부르는 이름이다. 물결 동안 큰 그물이 한 번에 bonus마리 더 뜬다(상자 자리만큼).
  tide: { bonus: 6 },
  // 고래 수레: 꺼내는 칸 → ㄷ 동쪽 막대(또는 setCartTarget이 정한 곳). 한 번에 carry개, 걸음 speed. 손님 배 몫 위에 buffer접시까지 남긴다.
  // 받는 곳이 stall초 넘게 못 받으면 든 접시를 화덕 꺼내는 칸에 되돌린다
  cart: { carry: 8, speed: 3.4, buffer: 6, stall: 15 },
};

// 끝(참치 나라의 날) 조건은 손님 배 만족(fleets), 판 고래 스테이크(whalesteak), 고래 강화 단계(whaleLv)다.
export const NATION_NEEDS = { fleets: 5, royals: 2, whaleLv: 2 };

// 패드 자리(바닥 2 × 2가 한 바닥 안: tests/tree.mjs). WA는 고래 부두 동쪽 띠(마디마다 다른 패드), WB는 고래 부두 남쪽 끝(고래 강화)
const WA = [-12.3, 0.45];
const PAD = {
  fleet: [36.0, -9.3],
  whalewinch: WA,
  whalecook: WA,
  whalecart: WA,
  whalewatch: [-6.2, 0.4],
  finale: [5.2, -6.7],
};
const W = ECON_NATION.whaleMeat;

// 문 뒤 첫 줄(nationgate sub = TEXT_NATION.first): 문을 산 순간 할 수 있는 일만 말한다. 손님 배는 fleet 패드를 사야 오니 여기서 약속하지 않는다.
// 320px 폰 큰 글씨 한 줄에 들어가는 길이다
const FIRST_LINE = '대왕 고래를 잡아 고래 부두에서 구워요';

// 해금 줄은 배열 순서가 마디 순서다. 문에 고래 부두(천막·고기 깔판·고래 화덕과 발판)가 들어 있다.
// 사건 fleet의 이름은 '바다 건너 손님 배'다.
export const UNLOCKS_NATION = [
  // 문(나라 깃발 · 새 부두 · 왕관 등대 · 포장대 자리에 통조림 공장 · 화물선은 물러난다 · 고래 부두와 화덕 · ECON.whale.firstDelay에 맞춰 고래가 온다)
  { id: 'nationgate', step: S(1), name: '참치 나라', desc: '고래 부두 · 통조림 공장 · 다음은 손님 배', sub: FIRST_LINE, cost: 1600000, pad: NATION.door, requires: ['kingparty'], icon: 'nationgate', dwell: 0.6 },
  // 바다 건너 손님 배(사건) · 고래 감개(고기도 더)
  { id: 'fleet', step: S(2), name: '바다 건너 손님 배', desc: '손님 배 셋이 한 가지씩 사요 · 참치캔 · 고래 스테이크 · 모둠', sub: `손님 배 만족 ${NATION_NEEDS.fleets}번이 참치 나라의 날에 필요해요`, cost: 5000000, pad: PAD.fleet, requires: ['nationgate'], icon: 'fleet', dwell: 0.6 },
  { id: 'whalewinch', step: S(2), name: '고래 감개', desc: `밧줄이 덜 들고 고래고기 ${W.meat} → ${Math.round(W.meat * W.rope)}덩이`, sub: '대왕 고래가 나타나면 감개가 같이 당겨요', cost: 4000000, pad: PAD.whalewinch, requires: ['nationgate', 'kingdom'], icon: 'whalewinch', dwell: 0.6 },
  // 화덕 요리사 · 고래 망루
  { id: 'whalecook', step: S(3), name: '화덕 요리사', desc: '요리사가 대신 고래 스테이크를 구워요', cost: 7000000, pad: PAD.whalecook, requires: ['nationgate'], icon: 'whalecook', dwell: 0.6 },
  { id: 'whalewatch', step: S(3), name: '고래 망루', desc: `대왕 고래가 ${ECON_NATION.watch.every[0]}~${ECON_NATION.watch.every[1]}초마다 와요`, cost: 6500000, pad: PAD.whalewatch, requires: ['nationgate'], icon: 'whalewatch', dwell: 0.6 },
  // 고래 수레
  { id: 'whalecart', step: S(4), name: '고래 수레', desc: '고래 스테이크를 ㄷ자 가판으로 날라요', cost: 7500000, pad: PAD.whalecart, requires: ['nationgate'], icon: 'whalecart', dwell: 0.6 },
  { id: 'whalelane', step: S(5), name: '고래 레인', desc: '스테이크가 동쪽 창으로 흘러와요 · 수레는 손님 배에도 실어요', cost: 5000000, pad: PAD.whalecart, requires: ['whalecart'], advanceWith: 'nationday', icon: 'sushirail', dwell: 0.6 },
  // 끝(참치 나라의 날)
  { id: 'nationday', step: S(6), name: '참치 나라의 날', desc: '여기서 나라의 날을 열면 5단계 끝!', cost: 10000000, pad: PAD.finale, requires: ['fleet'], icon: 'nationday', needs: NATION_NEEDS },
];

// 한 마디 안에서 권하는 차례
export const RECOMMEND_NATION = ['nationgate', 'fleet', 'whalewinch', 'whalecook', 'whalewatch', 'whalecart', 'whalelane', 'nationday'];

// 알림 말: first는 문 알림 아랫줄(nationgate sub)과 같은 첫 화면 안내(nt0), padHint는 문 패드가 떴을 때, doorTitle·doorSub는 문을 산 순간의 배너다.
export const TEXT_NATION = {
  first: FIRST_LINE,
  padHint: '부두 어귀의 참치 나라 패드를 밟아요',
  doorTitle: '바다 건너 마을들이 참치 왕국에 들어왔어요',
  doorSub: '참치 왕이 나라 깃발을 올려요 · 참치 나라!',
};

// 5단계 완성 카드(src/cards.js가 짓는다)
export const CARD_NATION = {
  delay: 5200,
  cls: 'nation',
  title: '5단계 완성!',
  kicker: '참치 나라의 날이에요!',
  total: '참치 나라의 날까지 걸린 시간',
  prev: '왕의 파티까지',
  split: '5단계 시간',
  rows: [
    { k: 'fleets', label: '손님 배 만족', unit: '번' },
    { k: 'whales', label: '잡은 고래', unit: '마리' },
    { k: 'whalesteak', label: '판 고래 스테이크', unit: '접시' },
  ],
};

// 고래 강화는 문(고래 화덕이 든다)을 산 뒤 고래 부두 남쪽 끝(WB)에 뜬다. 별 줄은 화덕 위에 뜬다.
// 겉모양: Lv.1 색 · Lv.3 금테 · Lv.5 금박(src/nation.js setMasteryLv)
export const MASTERY_NATION = [
  { id: 'whale', name: '고래 강화', dish: '고래 스테이크', unit: '한 접시', kind: 'whalesteak', icon: 'whalem', desc: '고래 스테이크 값을 더 받아요', pad: [-18.4, 4.8], when: ['nationgate'], crest: [NATION.oven[0], 3.1, NATION.oven[1]], costs: [545000, 815000, 1090000, 1360000, 1630000, 1900000] },
];

// 5단계는 등급 패드가 없다(옛 나라 등급 넷은 RETIRED_NATION으로 돌려준다)
export const TIERS_NATION = [];

// 없앤 해금 id → 값. 옛 저장에서 산 것은 값을, 나눠 낸 것은 낸 만큼(값까지) 돌려준다(config.js가 ECON.retired로 합친다)
// 여객선 1·2호, 캔 컨베이어, 참치 어선 2·3호, 큰 밧줄, 왕관 등대 빛, 나라 등급 넷(값만 곱하는 패드)
export const RETIRED_NATION = { liner: 3500000, liner2: 4400000, canbelt: 4400000, trawler2: 2700000, trawler3: 5000000, bigrope: 4300000, crownlight: 11500000, nationstand: 6000000, nationdiner: 2000000, nationsushi: 1200000, nationport: 5600000 };
