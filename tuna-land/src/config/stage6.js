// 6단계 「참치 페스티벌」 조각(코드 이름 fest). 순수 자료만 둔다(config.js가 합친다: 이 파일은 config.js를 부르지 않는다).
// 자리(FEST), 값(ECON_FEST), 해금 줄(UNLOCKS_FEST), 추천 차례(RECOMMEND_FEST), 강화 줄(MASTERY_FEST), 등급 줄(TIERS_FEST), 끝 조건(FEST_NEEDS),
// 완성 카드(CARD_FEST), 알림 말(TEXT_FEST), 준비 깃발(FEST_READY).
// 마디는 5단계 끝(참치 나라의 날) 다음부터 센다(문 = S(1), 끝 = S(5)): 마디마다 패드 하나.
//
// 다른 모듈이 해금 id(아래 표), 강화 줄 id 'course', 등급 줄 key 'fest',
// 끝 조건 칸(roastFed·tastings·courseLv), 사건 감독 이름 'tasting', 새 물건 종류 'roast'(src/pools.js KINDS6)를 읽는다.
// 없앤 해금은 RETIRED_FEST(값)로 돌려준다. 그중 금빛 작살대(launcher)·금빛 다리(goldbridge)는 다섯 단계 판의 옛 저장(규칙 6 이하)의 id와도 겹친다:
// 그 저장은 game.restore foldOld45가 OLD_STAGE45 값으로 먼저 돌려주고 id를 지운다(그 뒤 RETIRED_FEST는 못 본다: 한 번만 돌려준다).
import { UNLOCKS_NATION } from './stage5.js';
import { GAME_NAME } from '../brand.js';

export const STAGE5_LAST = Math.max(...UNLOCKS_NATION.map((u) => u.step));
const S = (k) => STAGE5_LAST + k;

// 자리: 지금 바닥을 쓴다. banquet: 연회 상(동쪽 막대 바깥 x 12~15), fireStage: 불꽃 무대 + 큰 왕관(동쪽 눈밭),
// courseTable은 동쪽 막대 안쪽 연회 차림대다. 문을 열면 동쪽 손님 줄 자리에 연회 상이 선다. door는 ㄷ 입구 안 남쪽에서
// 말이대 꺼내는 칸·발판과 모둠 강화 패드를 비킨다. finale는 1단계 참치 축제 패드 자리다.
// palace: 축제 고리의 시작(궁전 문)
export const FEST = {
  door: [5.0, 7.35],
  finale: [0.4, 1.6],
  banquet: { x0: 12, x1: 15, z0: 0.5, z1: 10 },
  fireStage: { x0: 16, x1: 20, z0: 3, z1: 8 },
  palace: [-36.1, -3.1],
  hub: [7.5, 5.25],
  // 연회 차림대는 동쪽 막대 안쪽 가운데에 둔다. 놓는 칸은 차림대 서쪽 z 4.55~5.95에서 모둠 창 칸(z ≤ 4.5)·꼬치 칸(z ≥ 6.0)을 비킨다.
  // 연회 돈다발은 차림대 남서쪽(모둠 강화 패드 남쪽, 코스 강화 패드 동쪽)에 둔다.
  // 모둠 창 돈다발(config/stage4.js PARTY.cash.M, 접시대 북서쪽)과 따로 주울 수 있게 띄운다.
  courseTable: [10.15, 5.25],
  courseZone: { x0: 8.75, x1: 9.95, z0: 4.55, z1: 5.95 },
  courseStand: [9.35, 5.25],
  // 상 둘레를 한 바퀴 돌아 차림대 쪽으로 돌아온다. 손님 통로엔 기둥을 두지 않는다.
  banquetLane: {
    path: [[11.65, 5.25], [11.65, 1.05], [12.2, 0.5], [14.55, 0.5], [15, 0.95], [15, 9.65], [14.55, 10.1], [12.1, 10.1], [11.65, 9.65], [11.65, 5.25]],
    h: 2.15, supports: [[11.65, 5.25], [12.2, 0.5], [13.9, 0.5], [15, 3.85], [15, 6.65], [14.55, 10.1], [12.1, 10.1]], loop: true,
  },
  // 고래 수레가 왕의 길 동쪽 끝(-8.6, 0)에서 차림대로 가는 길: ㄷ 입구 → 김밥 말이대 서쪽(config/stage5.js NATION.cartViaParty와 같다)
  cartVia: [[3.8, 0.0], [7.8, 4.2]],
  cash: [7.45, 7.35],
  cashR: 0.7,
  // 임금님 자리 발판(시식회 동안만): ㄷ 안 동남쪽 빈 바닥(차림대 남서쪽), 귀빈 상(x 13.5)과 한 화면.
  // 둘레 칸을 비킨다: 모둠 꺼내는 칸(z 3.15~3.85)·모둠 창(z 3.9~4.5)·차림대 놓는 칸(x ≥ 8.75, z ≤ 5.95)·연회 돈다발(7.45, 7.35)·
  // 꼬치 칸(x ≥ 9.45)·덮밥 칸(z ≥ 8.4)·모둠 강화 패드(x ≤ 8.0, z ≤ 6.3).
  vipPad: { x: 8.8, z: 7.0, r: 0.6 },
  // 연회 상(동쪽 막대 바깥 x 12~15, 남북으로 긴 상): 북쪽 상 · 가운데 귀빈 상(금빛, 시식회 넷) · 남쪽 상. 상 사이 통로(aisles)로 서쪽 자리에 간다.
  // 상마다 간판 하나(sign: 기둥 [x, z])를 서쪽 가장자리 가운데에 둔다. ㄷ 안에서 보면 좁은 화면에도 둘 다 들어오고 동쪽 막대 지붕에 가리지 않는다.
  // 손님은 동쪽 눈밭(guestFrom)에서 불꽃 무대 아치 밑을 지나
  // 상 동쪽 길(guestLane)로 온다(서쪽 자리는 통로 aisles로: 간판 기둥은 통로 밖)
  tables: [
    { x: 13.5, z0: 0.6, z1: 3.9, n: 4, sign: [12.0, 2.25] },
    { x: 13.5, z0: 6.6, z1: 9.9, n: 4, sign: [12.0, 8.25] },
  ],
  vipTable: { x: 13.5, z0: 4.6, z1: 5.9, n: 2, gap: 0.62 },
  signY: 2.6,
  // 간판판만 signScale배로 키우고 signLift m 올린다(기둥도 같이 길어진다): 폰에서 아랫줄('2코스 · 3/4')이 11 px 넘게 읽히고,
  // ㄷ 동쪽 막대 위 작은 간판들을 덮지 않게 그 위로 뜬다
  signScale: 1.25,
  signLift: 0.6,
  aisles: [4.25, 6.25],
  guestFrom: [31, 5.25],
  guestLane: 15.45,
  guestWest: 12.05,
  coins: [14.65, 0.3],
  // 불꽃 무대: 두 탑 사이 아치(gap) 밑으로 손님 길이 지난다. 큰 왕관은 아치 한가운데
  fire: { x: 18, z: 5.25, gap: 1.8 },
  // 해체쇼 무대를 통구이 무대로 쓴다. 부두(z -8~-5.4, 2.6 m)는 캠프와 시장을 잇는 길이라 선반과 돌리기 발판을 북쪽(바다·무대 쪽)
  // 가장자리에 붙이고 남쪽 1.4 m 넘게 비운다: 선반(막는 칸 z -7.97~-7.13)은 무대 동쪽 곁, 집는 칸(zone)은 그 남쪽 앞.
  // 발판은 부두 가운데(무대 서쪽 곁)에 납작하게, 장인은 발판 북쪽 부두 끝(master)에 서서 꼬치를 본다(발판 자리는 비워 둔다)
  roast: { shelf: [10.4, -7.55], zone: { x0: 9.75, x1: 11.05, z0: -7.15, z1: -6.2 }, stand: [10.4, -6.55], turn: { x: 5.6, z: -6.75, r: 0.6 }, master: [5.6, -7.6] },
  // 대연회 끝 꾸밈(25·50·75%): 축제 고리를 따라 다리 → 마을 → 항구의 만국기 줄 구간
  loop: {
    bridge: [[[-23.9, -2.78], [-17.1, -2.78]], [[-16.9, -2.78], [-10.3, -2.78]], [[-23.9, -0.42], [-17.1, -0.42]], [[-16.9, -0.42], [-10.3, -0.42]]],
    town: [[[12.8, -2.0], [18.4, -2.0]], [[18.4, -2.0], [24.0, -2.0]], [[24.0, -2.0], [29.4, -2.0]]],
    harbor: [[[20.8, -12.1], [25.2, -12.1]], [[25.2, -12.1], [29.6, -12.1]], [[29.85, -11.8], [29.85, -8.4]]],
  },
  // 끝 연출: 1~6단계 손님 행진(남 주머니 길을 동 → 서), 만선기 배 셋이 시장 북쪽 바다를 돈다
  parade: { from: [26, 12.3], to: [5.2, 12.3], n: 18, stay: 9 },
  fleet: { c: [18, -15.5], r: 4.5, stay: 22 },
};

export const FEST_READY = true;

// price는 통구이 한 접시 값(황금은 goldMult배)이다. 한 상이 한 코스를 함께 먹고, 접시 값에 course.mult와 코스 강화 배율을 곱한다.
//   세 코스가 모두 열린 상에서 하나도 건너뛰지 않고 먹은 손님은 낸 값의 bonus만큼 더 낸다.
//   skip초 기다리면 받은 만큼만 먹고 그 코스를 건너뛴다. 그 코스 요리가 어디에도 없으면(쟁반·손·선반·화덕) 기다리지 않고 바로 거른다.
//   eat초 동안 함께 먹고, 상이 비면 gap초 뒤 새 손님, tray 차림대 쟁반 칸(코스마다). seats: 상 하나 자리 수(config FEST.tables n × 2)
//   share: 그 코스를 받는 손님 몫(통구이는 상의 모든 손님에게 낸다). 그 몫을 다 받으면 못 받은 손님도 건너뛴 것으로 안 센다.
//   요리가 없어 바로 거른 코스는 고래 스테이크만 면한다. 모둠·통구이는 건너뛴 것으로 센다.
// roast: 대왕 참치 한 마리 → 통구이 plates접시. time초에 익는다(돌리기 발판에 서 있거나 장인이 돌리면 turnMult배 빨리), 부두 선반 shelfCap칸,
//   시식회에 쓸 reserve접시는 선반에 남긴다. giantEvery: 다음 대왕 참치까지 쉬는 시간. 선반에 한 마리 몫이 들어갈 자리도 필요하다.
// tasting: 임금님 시식회(사건 감독 'tasting', stagekit EventDirector): first·everyPre·every·warn(오는 동안)·dur·wants(심사위원 수)·eat(한 코스 먹는 초)·
//   almost(서두르라는 초)·payMult·tip·compactFrom. moved초 안에 움직인 플레이어가 있어야 시작한다.
//   차림은 열린 코스. 고래 스테이크는 심사위원 수만큼 있을 때만 넣고, 통구이는 모자라도 넣는다(시식회 동안 굽고 날라 채운다).
//   pity: after번 내리 놓치면 다음 시식회는 통구이를 뺀다(놓친 알림이 미리 말한다). less는 바라는 수(심사위원 넷)를 줄이지 않게 0으로 둔다(stagekit needFor)
// coinUnit은 상 끝 금화 한 닢 값, doze는 발판이 쉬기까지의 초다. goldCourse는 배웅 고래 몫이며 도중에 다시 열면 다음 황금 고래가 준다.
export const ECON_FEST = {
  price: { roast: 45000, goldMult: 1.5 },
  course: { mult: 1.6, bonus: 0.5, skip: 15, eat: 3.0, gap: [2.5, 5], tray: 8, seats: 8, share: { whalesteak: 0.8, roast: 1 } },
  // 회전 레인의 투입 간격(초), 초당 이동 거리, 최대 접시 수.
  // 통구이를 기다리는 두 상에 한 바퀴 안에 차례로 보낸다.
  banquetLane: { every: 0.25, speed: 4.6, max: 18 },
  roast: { plates: 32, time: 18, turnMult: 2.5, shelfCap: 48, reserve: 4, giantEvery: [30, 45] },
  tasting: { first: 20, everyPre: [70, 90], every: [110, 140], warn: 12, dur: 50, wants: [4], eat: 1.6, almost: 10, payMult: 4, tip: 4000000, compactFrom: 4, moved: 30, resumeClamp: [5, 200], pity: { after: 1, less: 0 } },
  coinUnit: 40000,
  doze: 45,
  goldCourse: 12,
};

// 끝(대연회) 조건은 통구이를 먹고 떠난 연회 손님(roastFed: 한 접시라도 먹은 손님 feasted와 따로 센다), 시식회 만점(tastings), 코스 강화 단계(courseLv)다.
const FEST_NEEDS = { roastFed: 100, tastings: 4, royals: 2 };

// 패드 자리. 한 마디 안의 패드는 서로 겹치지 않고(tests/tree.mjs), 늘 떠 있는 강화 패드(모둠 (7.0, 5.3) · 코스 (5.7, 7.35))와도, 서서 일하는 칸·
// 돈다발·발판과도 안 겹친다(tests/sections/Z7-festival.mjs 자리 검사). 설비가 서는 해금은 그 설비 자리에(통구이 무대 = 부두 선반,
// 통구이 장인 = 돌리기 발판: 장인을 사기 전 그 발판에서 돌리는 동안 장인 값이 들어가도록 둔다).
// 시식회 패드는 ㄷ 안의 작업 칸·돈다발·두 강화 패드를 비켜 입구 서쪽 캠프 끝(4단계 C1·C4 자리 곁)에 뜬다.
const PAD = {
  roaststage: [10.4, -6.75],
  tasting: [2.3, 7.35],
  roastmaster: [5.45, -6.75],
  banquetlane: [0.7, 4.2],
};

// 문 알림 아랫줄(festgate sub)과 문 뒤 첫 큰 줄(TEXT_FEST.first, ft0)은 같다(tests/tree.mjs). 문에는 통구이 무대가 없어 지금 할 수 있는 일
// (연회 돈다발)과 다음 패드를 말한다(320 px 폰 16 px 글씨에 들어가는 길이)
const FIRST = '연회 돈다발을 모아 통구이 무대를 사요';

// 해금 줄은 배열 순서가 마디 순서다.
export const UNLOCKS_FEST = [
  // 문(연회 상 · 불꽃 무대 왕관 · 왕의 길 등불 · 연회 차림대)
  { id: 'festgate', step: S(1), name: '참치 페스티벌', desc: '온 나라의 페스티벌 · 연회 상과 연회 차림대', sub: FIRST, cost: 4500000, pad: FEST.door, requires: ['nationday'], icon: 'festgate', dwell: 0.6 },
  // 통구이 무대(대왕 참치가 더 자주 온다)
  { id: 'roaststage', step: S(2), name: '통구이 무대', desc: `대왕 참치 한 마리 → 통구이 ${ECON_FEST.roast.plates}접시 · 코스 하나 더`, sub: '대왕 참치를 잡으면 무대에서 통째로 구워요', cost: 4500000, pad: PAD.roaststage, requires: ['festgate', 'stage'], icon: 'roaststage', dwell: 0.6 },
  // 임금님 시식회(사건)
  { id: 'tasting', step: S(3), name: '임금님 시식회', desc: '섬 임금님과 심사위원이 코스를 맛봐요', sub: `시식회가 곧 열려요 · 만점 ${FEST_NEEDS.tastings}번이 대연회에 필요해요`, cost: 8000000, pad: PAD.tasting, requires: ['festgate'], icon: 'tasting', dwell: 0.6 },
  // 통구이 장인
  { id: 'roastmaster', step: S(4), name: '통구이 장인', desc: `장인이 대신 꼬치를 돌려요 · ${ECON_FEST.roast.turnMult}배 빨리`, cost: 20000000, pad: PAD.roastmaster, requires: ['roaststage'], icon: 'roastmaster', dwell: 0.6 },
  { id: 'banquetlane', step: S(5), name: '회전 레인', desc: '코스 접시가 연회 상을 돌고 손님이 골라 집어요', cost: 15000000, pad: PAD.banquetlane, requires: ['tasting'], advanceWith: 'banquet', icon: 'sushirail', dwell: 0.6 },
  // 끝(대연회, 1단계 참치 축제 패드 자리)
  { id: 'banquet', step: S(6), name: '대연회', desc: `여기서 대연회를 열면 ${GAME_NAME} 완성!`, cost: 30000000, pad: FEST.finale, requires: ['tasting', 'roaststage'], icon: 'banquet', needs: FEST_NEEDS },
];

export const RECOMMEND_FEST = ['festgate', 'roaststage', 'tasting', 'roastmaster', 'banquetlane', 'banquet'];

// first는 문 뒤 첫 큰 줄(ft0: 문 알림 아랫줄과 같다). firstRoast는 통구이 무대를 이미 산 판의 첫 줄, course는 나를 것이 없을 때의 ft1(320 px 폰 16 px 글씨에 들어가는 길이: tests/sections/W-phone.mjs)
export const TEXT_FEST = {
  padHint: 'ㄷ자 가판 입구의 참치 페스티벌 패드를 밟아요',
  first: FIRST,
  firstRoast: '대왕 참치를 잡아 통구이로 구워요',
  course: '코스는 저절로 와요 · 다음은 통구이 무대',
  courseRoast: '코스는 차림대로 저절로 와요',
};

// 마지막 카드(판 전체를 맺는다): 제목이 '참치랜드 완성!', 여섯 구간 시간(cards.js fillRunBlock)
export const CARD_FEST = {
  delay: 8000,
  cls: 'fest',
  title: `${GAME_NAME} 완성!`,
  kicker: '참치 페스티벌이 열렸어요!',
  total: '대연회까지 걸린 시간',
  prev: '나라의 날까지',
  split: '6단계 시간',
  // 마지막 카드는 이 줄 둘과 총 매출을 한 줄에 넣는다(cards.js run-stats). 넷이면 두 줄이 되어 844×390·320×568 화면에서 넘친다.
  // 이름은 짧게(320px 폰에서 두 줄로 접히지 않게)
  rows: [
    { k: 'roastFed', label: '통구이 손님', unit: '명' },
    { k: 'tastings', label: '시식 만점', unit: '번' },
  ],
};

// 코스 강화는 문을 산 뒤 ㄷ 안 남서쪽(입구 곁, 모둠 강화 패드 남서쪽)에서 남 팔 덮밥 칸·가판을 비켜 뜬다. 문을 살 때 코스는 모둠·고래부터 시작한다.
// 겉모양은 Lv.2 뼈 국 곁들임 · Lv.3 금테 · Lv.5 금박이다.
// kind 'course'는 연회 코스 값의 열쇠다. festival.js coursePrice는 연회에서 내는 모든 코스 값에 mastery.mult('course')를 곱한다.
// dishPrice('course')는 알림이 읽는 '한 코스' 값이다.
export const MASTERY_FEST = [
  { id: 'course', name: '코스 강화', dish: '코스', unit: '한 코스', kind: 'course', icon: 'coursem', desc: '연회 코스 값을 더 받아요', pad: [5.7, 7.35], when: ['festgate'], crest: [10.15, 2.3, 5.25], costs: [1900000, 2850000, 3800000, 4750000, 5700000, 6650000] },
];

// 페스티벌 등급은 없다(옛 저장의 페스티벌 항구·초밥 바·판매대·식당은 RETIRED_FEST로 돌려준다)
export const TIERS_FEST = [];

// 없앤 해금 id → 값. 옛 저장에서 산 것은 값을, 나눠 낸 것은 낸 만큼(값까지) 돌려준다(config.js가 ECON.retired로 합친다)
export const RETIRED_FEST = {
  otorocart: 10000000,
  herder: 4000000,
  banquetserver: 5000000,
  festsled: 8300000,
  launcher: 6400000,
  bigtrap: 3000000,
  festport: 9000000,
  whalecart2: 12000000,
  festsushi: 3000000,
  feststand: 8400000,
  festdiner: 3000000,
  goldbridge: 22000000,
};
