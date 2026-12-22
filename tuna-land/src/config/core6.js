// 일꾼 일판·나눔 일꾼·승진·섞어 싣기·덮밥 강화의 값과 해금이다. config.js가 값은 ECON.core로 읽는다.

export const ECON_CORE = {
  // 일꾼 일판(helpers.js makePlanner). 일 하나의 점수 = min(받을 수, 있는 수, 품)/품 + primary(제 일) + same(지난번과 같은 일) − 걸음/walk.
  // pick 이상인 가장 높은 일을 고르고(같으면 목록 앞), 없으면 쉬는 자리에서 replan초마다 다시 고른다. 내려놓을 곳이 divert초 넘게 막히면
  // 같은 물건을 받는 다른 일로 돌린다
  board: { pick: 0.34, primary: 0.25, same: 0.1, walk: 40, replan: 0.5, divert: 1 },
  // 일 등급: 스테이크 한 장이 버는 값의 차례(판매대·꼬치 < 그릴 < 초밥 < 포장대). 나눔 일꾼의 몫은 판매대보다 위로 본다(승진 일꾼이 남겨 둔다)
  tier: { table: 1, grill: 2, sushi: 3, packer: 4, hauler: 5 },
  // 나눔 일꾼(hauler.js): 품 carry장·걸음 speed. 빈손이면 가장 많은 더미(donor) → 가장 적은 더미(받는 쪽, 그 더미의 윗 등급 쟁반이
  // 자리가 있으면 tierWeight배로 모자라게 본다). donor − 받는 쪽 ≥ gap이고 donor ≥ donorMin + 품일 때만 간다. 쉴 때 replan초마다 다시 본다
  hauler: { carry: 18, speed: 4.6, gap: 24, donorMin: 12, tierWeight: 2, replan: 0.5 },
  // 승진(promo1 캠프 조 · promo2 시장 조): 품 carryMul배. 판매대 일은 더미에 reserve장을 남기고 그 위만 집는다(윗 등급 쟁반이나 나눔 일꾼이
  // 그 더미를 바랄 때만). bubble: '요리 몫은 남겨요' 말풍선이 떠 있는 초, bubbleGap: 같은 일꾼이 다시 띄우기까지 쉬는 초
  promo: { carryMul: 1.5, reserve: 12, bubble: 2.5, bubbleGap: 8 },
  // 덮밥 바탕값(simmer·tray·shelf·counter)은 config.js가 ECON.pot·ECON.counter에 넣는다(kitchen.js가 읽는다).
  // 덮밥 강화 Lv L마다(kitchen.js): 솥 simmer × simmerMul^L(아래 simmerMin), 받침 tray + trayPerLv·L(위 trayMax),
  // 선반 shelf + shelfPerLv·L(위 shelfMax), 창구 counter + counterPerLv·L(위 counterMax), 보통 손님이 덮밥 한 그릇을 사는 확률
  // dinerChance + dinerPerLv·L(위 dinerMax, 창구에 dinerKeep그릇 넘게 있을 때만: 미식가 몫), 미식가 최대 gourmetMaxBase + ⌊L/2⌋.
  // bowlCarry: 덮밥 일꾼 품(config.js가 ECON.bowl.carry에 넣는다)
  don: {
    simmer: 3.0, simmerMul: 0.9, simmerMin: 1.6,
    tray: 8, trayPerLv: 1, trayMax: 14,
    shelf: 8, shelfPerLv: 2, shelfMax: 20,
    counter: 8, counterPerLv: 2, counterMax: 20,
    // dinerChance는 그릴에서 솥으로 가는 구이의 수요를 만들고, bowlCarry는 덮밥 일꾼이 솥에 한 번에 대는 구이 수를 정한다.
    dinerChance: 0.15, dinerPerLv: 0.05, dinerMax: 0.4, dinerKeep: 2,
    gourmetMaxBase: 2, bowlCarry: 6,
  },
  // 나르기(플레이어): 집는 칸(g.sources)은 걸음이 pick.still 이하로 pick.dwell초 서 있어야 싣기 시작한다(지나가기만 해서는 안 실린다).
  // 시작한 뒤에는 그 칸 안에서 움직여도 계속 싣고, 칸을 나가면 처음부터. 집기·내려놓기는 every초에 하나씩(프레임이 길면 한 프레임에 여럿).
  // 내려놓기는 밟으면 바로(서 있을 필요 없음). slots는 물건 한 개가 플레이어 품에서 차지하는 칸 수다(표에 없는 종류는 1칸).
  carry: { pick: { dwell: 0.25, still: 1.2, every: 0.033 }, drop: { every: 0.033 }, slots: {} },
  // 부두 깔판(promo2, harbor.js)은 상자 cap개를 미리 쌓아 둔다. 승진 뒤 수출선이 바라는 상자 수는 ECON.ship.wants 대신 여기의 wants를 쓴다(끝 값 되풀이).
  // 깔판으로 미리 쌓은 상자를 더 실을 수 있어야 승진이 벌이로 이어진다.
  pallet: { cap: 6, wants: [8, 12, 14] },
  // 켜 놓고 자리를 비워도 돈이 모인다. 돈 자리(돈다발·금고)는 제 벌이의 capMin분어치에서 찬다(cash.js CashPile.full).
  // 비운 뒤 돈이 쌓인 시간이 capMin분이면 가득(돈다발은 floor달러 아래면 아직). 찬 돈다발은 계산을 멈춘다(손님이 카운터에서 기다린다).
  // awaySec초 동안 입력(걷기·누르기·키·메뉴)이 없으면 자리 비움: 금고는 지갑 대신 제 안에 모으고(capMin분어치까지), 돌아오면 쏟아 준다
  // lateCapMin은 4단계 문(출항) 뒤 돈다발에만 적용한다.
  idle: { capMin: 3, lateCapMin: 5, floor: 2000, awaySec: 90 },
};

// 일손 해금 셋. 저마다 다른 해금에 묶여 같이 온다(in: config.js BUNDLES). pad는 나눔 일꾼이 걸어 나오는 자리다.
// 나눔 일꾼: 3번 레이저와 함께 · 캠프 조 승진: 항구 크레인과 함께 · 시장 조 승진: 참치 왕국과 함께.
export const UNLOCKS_CORE6 = [
  { id: 'hauler', in: 'lineC', name: '나눔 일꾼', pad: [-3.6, 0.8], requires: ['lineB', 'market'], icon: 'hauler' },
  { id: 'promo1', in: 'crane', name: '캠프 조 승진', pad: [-5.8, 1.1], requires: ['worker1', 'worker2', 'prep'], icon: 'promo1' },
  { id: 'promo2', in: 'kingdom', name: '시장 조 승진', pad: [19.7, -6.9], requires: ['worker3', 'packhand', 'kingdom'], icon: 'promo2' },
];
export const CORE6_IDS = new Set(UNLOCKS_CORE6.map((u) => u.id));

// 승진하는 일꾼(crew → 일꾼 이름표 label)과 그 해금
export const CREWS = {
  camp: { unlock: 'promo1', labels: ['worker1', 'worker2', 'prep'] },
  market: { unlock: 'promo2', labels: ['worker3', 'packhand'] },
};
