// 대왕 고래(3단계부터 때맞춰 오는 일) 조각. 순수 자료만 둔다(config.js가 합친다: 이 파일은 config.js를 부르지 않는다).
// 값과 자리는 ECON_WHALE로 내보내고 config.js가 ECON.whale에 넣는다.
// 고래는 다리 위 밧줄 발판 셋을 오가며 물기둥을 뿜고, 밧줄을 다 걸면 마지막 발판에서 줄다리기를 한다. 지면 보물을 뿜고 웃으며 돌아간다(놀리지 않는다)
// 고래 감개(whalewinch)는 config/stage5.js의 UNLOCKS_NATION에서 해금한다.

// 값과 자리. 북쪽이 화면 위다.
// gateStep·firstDelay: 첫 고래는 gateStep마디가 열리면(바로 앞 마디의 정어리 그물·가두리 1호·시장 조 승진을 다 산 순간) firstDelay초 뒤. 그 뒤로 every초마다
//   다음 간격은 게임 난수 한 번으로 정한다(rest). 첫 고래는 왕국을 산 뒤 2~3분쯤 오게 잡는다.
//   다리를 사자마자 문턱을 열면 섬이 솟는 연출과 겹쳐 그 마디를 다 산 뒤로 둔다.
//   대왕 참치가 오거나 막 다녀갔으면(giantGap초 안) 기다린다. 다른 큰 사건과도 겹치지 않는다.
// warn 예고, dur 사건 시계(밧줄 쫓기 + 줄다리기), pityDur 앞 고래까지 두 번 내리 놓쳤으면 더 받는 시간, leave 놓치고 돌아가는 동안, spout 이기고 뿜는 동안
// spots 밧줄 발판(다리 북쪽 가장자리, 바닥 고리만: 막지 않는다) A 캠프 쪽 · B 가운데 · C 섬 쪽, spotR 발판 반지름, offZ 줄다리기에서 놓을 때 서는 자리(z).
//   C 발판은 6단계 금빛 다리 패드(config/stage6.js PAD.goldbridge)의 2×2 바닥을 비켜 줄다리기 중 패드에 돈이 들어가지 않게 한다.
//   from 예고 때 고래가 미끄러져 오는 먼바다, pileZ·pileX 보물 더미(돈다발 1.9칸) 자리. 더미는 발판 남쪽이고
//   C는 섬 마루 들머리 쪽으로 비켜 금빛 다리 패드를 밟지 않고 보물을 줍게 한다.
// surface: 발판마다 고래가 실제로 떠오르는 자리 [머리 가운데 x, z, 보는 쪽(라디안, 0 = 남쪽)].
//   고래 몸(머리 앞부터 꼬리 끝까지 5칸)이 땅과 얼음에 닿지 않는 바다로 띄운다(tests/sections/Z6-whale.mjs가 본다).
// hooks 걸어야 할 밧줄(감개가 있으면 hooksWinch), rise 거품 · up 물기둥이 떠 있는 동안 · dwell 발판에 서 있어야 하는 초 · dive 잠수해 옮겨 가는 동안
// tug: need 게이지 끝, pull 발판에서 당기는 빠르기(초당, 감개 winchMult배), decay 쉬는 동안 발판 밖에 있으면 빠지는 빠르기,
//   rest 쉬는 동안 길이 표(차례로 돈다: 난수 없음), tell 버둥대기 전 예고, thrash 버둥대는 동안, back 버둥댈 때 발판에 있으면 빠지는 빠르기,
//   strain 버둥댈 때 발판에 이만큼(초) 버티면 밧줄 하나가 풀린다(다시 하나 걸러 간다: 실패가 아니다)
// reward 단계(가장 늦게 연 단계 문)마다 보물 값, friendBonus 고래 친구(이긴 수, friendCap까지)마다 더하는 몫, conches 다리 난간 소라 수 상한.
//   rewardStage는 값이 있는 단계 문만 세어 4단계에서 멈춘다. 5단계(참치 나라 문)부터는 보물 대신 고래고기가 나온다(whale.js beginSpout → nation.whaleMeat).
// gold: 황금 대왕 고래는 난수 없이 올 때 정한다. 이긴 고래가 firstAt마리 이상이고 아직 황금을 못 이겼으면 다음 고래는 황금이다.
//   놓치면 다음 고래도 황금이다. 첫 황금을 이긴 뒤에는 이긴 고래가 minWins마리 이상이고, 금빛 물결이 와 있거나(예고·물결 중) 지난 황금 뒤
//   보통 고래가 pity번 이상 왔을 때 온다. 금빛 물결 예고 순간 다음 고래까지 tidePull초 안이면 지금 온다. 보물은 mult배, 밧줄은 hooks개(감개 hooksWinch)다.
//   up이 짧고, decoy면 거품이 두 발판에서 같이 오르고 하나만 뿜는다. 줄다리기는 need·tell·thrash만 바뀐다.
//   배웅 손님은 6단계 대연회의 마지막 손님이다. 대연회 패드가 뜨고 아직 안 샀으면 다음 고래가 황금이고 farewellIn초 안에 온다.
//   쉼(EVENT_REST)이 남았으면 쉼이 끝난 직후 다른 큰 사건보다 먼저 온다.
//   판에 한 번(저장한다). 이기지 않아도 되고 대연회 패드를 막지 않는다
// muteR: 줄다리기 동안 플레이어 둘레 이 반지름의 판매·돈다발 숫자를 숨긴다(ui.floatMute). '놓아요!'가 가려지지 않게 한다.
// 불러온 판에 다음 고래까지 남은 시간이 있으면 resumeClamp를 바탕으로 범위를 제한한다. 값이 없으면 문턱(gateStep)부터 다시 시작한다.
// conchX: 이긴 고래마다 다리 북쪽 난간에 매다는 소라 자리(x, 캠프 쪽부터, 난간 기둥 사이마다 둘씩)
// winch: 고래 감개 그림(다리 어귀 북쪽 난간 바깥, 캠프 해안) [x, z]
export const ECON_WHALE = {
  gateStep: 23,
  firstDelay: 40,
  every: [240, 320],
  giantGap: 20,
  warn: 6,
  dur: 50,
  // 4단계부터 밧줄을 한 번도 걸지 않으면 추격은 이만큼만 이어진다.
  untouched: 15,
  // 보물·현상금에 쓰는 분당 매출 배율(보통 · 황금).
  // 분당 매출 기준 배율. 대왕 참치 현상금은 등급별로 따로 센다.
  rewardRate: { normal: 1.5, gold: 2, giant: { gold: 0.5, super: 1.0 } },
  pityDur: 10,
  leave: 2.2,
  spout: 2.5,
  spots: [[-11.9, -2.2], [-16.9, -2.2], [-23.55, -2.2]],
  spotR: 0.6,
  offZ: -1.0,
  from: [-17, -16],
  pileZ: -1.5,
  pileX: [-11.9, -16.9, -23.95],
  surface: [[-12.75, -4.35, 0.32], [-15.55, -3.75, -1.12], [-20.6, -4.4, -0.42]],
  hooks: 3,
  hooksWinch: 2,
  rise: 1.0,
  up: 6,
  dwell: 0.5,
  dive: 1.8,
  tug: { need: 100, pull: 16, winchMult: 1.5, decay: 5, rest: [2.4, 1.8, 2.8, 2.0], tell: 0.8, thrash: 1.4, back: 35, strain: 1.0 },
  reward: { 3: 60000, 4: 300000 },
  friendBonus: 0.05,
  friendCap: 10,
  conches: 10,
  gold: { firstAt: 2, minWins: 2, pity: 4, tidePull: 40, farewellIn: 20, mult: 3, hooks: 4, hooksWinch: 3, up: 4, decoy: true, tug: { need: 150, tell: 0.55, thrash: 1.8 } },
  muteR: 4,
  resumeClamp: [10, 360],
  conchX: [-12.5, -13.05, -14.2, -14.8, -15.95, -16.5, -17.7, -18.25, -19.45, -20.0],
  winch: [-10.95, -3.08],
};

// 밑밥·미끼는 나타날 때 가장 높은 단계의 몫을 쓴다. 보상 금액은 출몰한 단계 기준이다.
export const ECON_LADDER = {
  bait: { cap: 120, gold: 2 },
  lureCap: 4,
  giant: [null,
    // 황금 스테이크 하나는 밑밥 2(bait.gold)다: steaks × 2가 bait보다 작아야 잡은 것으로 다음 황금 참치를 공짜로 부르지 못한다
    { name: '황금 대왕 참치', stage: 4, tier: 'gold', bait: 40, steaks: 14, allGold: 1, bounty: { 4: 1e5, 5: 3e5, 6: 4e5 }, lure: 1, stat: 'giantGolds' },
    { name: '초대왕 참치', stage: 5, tier: 'super', bait: 120, scale: 1.3, hits: 2, dur: 6, steaks: 36, allGold: 1, bounty: { 5: 6e5, 6: 7e5 }, lure: 2, stat: 'giantSupers' },
  ],
  whale: [null,
    { name: '황금 대왕 고래', stage: 4, lure: 2, gold: true, treasure: { 4: 1.2e6 } },
    { name: '초대왕 고래', stage: 5, lure: 4, hooks: 4, hooksWinch: 3, need: 180, dur: 10, scale: 1.15, treasure: { 5: 2e6, 6: 3e6 }, stat: 'whaleSupers' },
    { name: '황금 초대왕 고래', stage: 6, lure: 4, gold: true, hooks: 5, hooksWinch: 4, need: 200, tell: 0.5, thrash: 2.0, dur: 15, scale: 1.15, treasure: { 6: 6e6 }, stat: 'whaleKings' },
  ],
};
