// 4단계 「참치 파티」 조각(코드 이름 party). 순수 자료만 둔다(config.js가 합친다: 이 파일은 config.js를 부르지 않는다).
// 자리(PARTY), 값(ECON_PARTY), 해금 줄(UNLOCKS_PARTY), 추천 차례(RECOMMEND_PARTY), 강화 줄(MASTERY_PARTY), 등급 줄(TIERS_PARTY), 끝 조건(PARTY_NEEDS).
// 마디는 3단계 끝(대관식, 마디 STAGE3_LAST) 다음부터 센다.
// 없앤 해금(RETIRED_PARTY)은 옛 저장에서 값을 돌려준다(config.js ECON.retired · game.restore).

// 3단계 끝(대관식) 마디. config.js가 맞는지 본다(tests/tree.mjs)
export const STAGE3_LAST = 28;
const S = (k) => STAGE3_LAST + k;

// ───────────── 자리(북쪽이 화면 위, x 동쪽 · z 남쪽) ─────────────
// 문(29): 캠프 동쪽 울타리 x 4의 z 0~10.5 토막을 걷는다. 1~3단계 판매대 A·B와 식당 창구 D(옛 A·B·D)가 동쪽 x 11로 미끄러져 한 줄 가판(line)이 된다.
//   그 사이 바닥(x 4~11, z 0~10.5, 74 m²)이 파티 마당이다. 줄 가판일 때 주문 썰매는 마당 북쪽 가장자리(썰매 틈)에 선다.
// ㄷ자 가판(30): 두 끝이 서쪽으로 접혀 ㄷ(fold)이 된다. 북 팔(z 0)은 옛 A(김밥만), 남 팔(z 10.5)은 옛 D(구이, 모둠 접시대부터 둘째 모둠 창)다.
// 동쪽 막대(x 11)에는 모둠 창(모둠 접시대부터)과 옛 B(5단계 문까지 쉬는 창)가 있다. 손님은 바깥 세 면에 1~3단계 손님 길을 따라 들어와 선다.
// 마당 안에서 물건을 놓는 자리는 기존 판매대와 같은 간격으로 가판에서 1.4 안쪽에 둔다.
// 키 큰 것(레일 기둥·등불 줄)은 북·동쪽 끝에만 둔다(45°로 내려다보면 제 키만큼 북북동 바닥을 가린다)
export const PARTY = {
  // 문 패드 자리(UNLOCKS_PARTY partygate)
  door: [-8.6, -1.6],
  // 파티 마당(걷는 바닥)과 그 바닥 그림이 퍼지는 땅
  yard: { x0: 4, x1: 11, z0: 0, z1: 10.5 },
  // 걷어 낼 울타리 토막(x 4의 z 0~10.5)과 판매대·창구가 이동한 뒤 A·D 자리의 틈을 메울 토막이다.
  cut: { x: 4, z0: -0.05, z1: 10.55 },
  fill: [
    [[4, -4.9], [4, -1.1]],
    [[4, 10.5], [4, 14.2]],
  ],
  // 줄 가판일 때 마당 북·남 가장자리 낮은 울타리(null은 틈: 북쪽은 썰매 틈 x 7.0~9.0과 북동 쪽문 자리 x 10.2~)
  lineFence: {
    north: [[4.2, 0], [7.0, 0], null, [9.0, 0], [10.2, 0]],
    south: [[4.2, 10.5], [11, 10.5]],
  },
  // 판매대 모양: 가판 하나(벤치) 길이(len)와 가운데(pos), 길이 방향 axis('z': 동쪽 막대, 'x': 북·남 팔).
  // 받는 칸(drop), 서는 자리(stand), 손님 줄(queue: start, dir, lanes, laneGap, face), 오는 길(approachZ 또는 approachX), 나타나는 자리(spawn), 나가는 길(exit).
  // 줄 가판(line)은 셋 다 동쪽 막대에 서고 손님은 동쪽에 세 줄로 선다(1~3단계 판매대와 같은 꼴).
  line: {
    A: {
      pos: [11, 2.0], len: 3.0, axis: 'z',
      drop: { x0: 8.9, x1: 10.3, z0: 0.6, z1: 3.4 }, stand: [9.6, 2.0],
      queue: { start: [12.15, 2.0], gap: 0.95, dir: [1, 0], lanes: 3, laneGap: 0.92 },
      approachZ: 0.35, spawn: [30, 0.35], exit: [[13.0, 0.0], [30, 0.0]],
    },
    B: {
      pos: [11, 5.6], len: 3.0, axis: 'z',
      drop: { x0: 8.9, x1: 10.3, z0: 4.2, z1: 7.0 }, stand: [9.6, 5.6],
      queue: { start: [12.15, 5.6], gap: 0.95, dir: [1, 0], lanes: 3, laneGap: 0.92 },
      approachZ: 7.15, spawn: [31, 7.15], exit: [[13.0, 7.35], [31, 7.35]],
    },
    D: {
      pos: [11, 9.1], len: 2.8, axis: 'z',
      drop: { x0: 8.9, x1: 10.3, z0: 7.8, z1: 10.3 }, stand: [9.6, 9.1], guiStand: [9.6, 8.5], jeonStand: [9.6, 9.7],
      queue: { start: [12.15, 9.1], gap: 0.95, dir: [1, 0] },
      approachZ: 10.6, spawn: [22, 10.6], exit: [[13.0, 10.9], [31, 10.9]],
    },
  },
  // ㄷ자 가판(fold)
  fold: {
    // 북 팔: 옛 A(김밥만). 손님은 북 주머니(x 4.5~11, z −4.8~−0.6)에 가판과 나란히 한 줄로 서서 남쪽(가판)을 본다(face 0). 오는 길은 옛 A 길(z −1.05)에서
    // 북 주머니 동쪽 끝(via)을 돌아 z −3.0 줄로 와서 제 자리 앞에서 꺾는다.
    A: {
      pos: [7.3, 0], len: 6.0, axis: 'x',
      drop: { x0: 4.5, x1: 7.0, z0: 0.7, z1: 2.0 }, stand: [5.75, 1.35],
      queue: { start: [9.6, -1.2], gap: 0.72, dir: [-1, 0], face: 0 },
      approachZ: -3.0, via: [[11.6, -1.05], [11.6, -3.0]], spawn: [30, -1.05], exit: [[11.4, -3.6], [11.9, -1.0], [30, -0.75]],
      windows: 2, maxQueue: 7,
    },
    // 동쪽 막대 북쪽: 모둠 창(모둠 접시대와 함께). 파티 손님(고깔모자)이 동쪽 앞에 세 줄로(3명 깊이)
    // 북쪽 끝은 z 2.2(북 팔 동쪽 끝과 사이 1.4 m 넘게: ㄷ 안 → 북동 쪽문 길)
    M: {
      pos: [11, 3.3], len: 2.2, axis: 'z',
      drop: { x0: 8.9, x1: 10.3, z0: 3.9, z1: 4.5 }, stand: [9.6, 4.2],
      queue: { start: [12.15, 3.3], gap: 0.95, dir: [1, 0], lanes: 3, laneGap: 0.92 },
      approachZ: 0.85, spawn: [30, 0.85], exit: [[13.2, 0.4], [30, 0.4]],
      windows: 1, maxQueue: 9,
    },
    // 동쪽 막대 가운데 빈 카운터는 6단계 연회 차림대 자리다.
    mid: { z0: 4.45, z1: 5.65 },
    // 동쪽 막대 남쪽: 옛 B. 4단계에는 쉬는 창, 5단계 문부터 고래 스테이크 창
    B: {
      pos: [11, 7.6], len: 3.8, axis: 'z',
      drop: { x0: 9.45, x1: 10.3, z0: 6.0, z1: 9.05 }, stand: [9.87, 7.6],
      queue: { start: [12.15, 7.6], gap: 0.95, dir: [1, 0], lanes: 3, laneGap: 0.92 },
      approachZ: 9.25, spawn: [31, 9.25], exit: [[13.2, 9.6], [31, 9.6]],
    },
    // 남 팔: 옛 D(구이). 모둠 접시대를 사면 둘째 모둠 창(M2)이 된다. 손님은 남 주머니(z 11.1~14.2)에 가판과 나란히 한 줄로 서서 북쪽을 본다(face π). 오는 길은 옛 D 길(z 13.75).
    // 남 팔 동쪽 끝(x 8.95~11)은 썰매 문이다. 남 팔 끝과 옛 B 가판 사이를 1.5 m 띄워
    // ㄷ 안에서 썰매 문 싣는 칸(10.2, 9.7)까지 1.4 m 넘는 길을 확보한다.
    // 받는 칸은 남 팔 서쪽 몫(x 4.5~7.4)에 얕게(z 8.4~9.15): ㄷ 입구·마당에서 썰매 문으로 가는 길(남 팔 안쪽 띠 z 9.15~9.5와 썰매 문 앞
    // x 7.4~9.65)을 비운다. 썰매에 가져갈 구이가 덮밥 창구에 놓이지 않게 한다.
    D: {
      pos: [6.55, 10.5], len: 4.5, axis: 'x',
      drop: { x0: 4.5, x1: 7.4, z0: 8.4, z1: 9.15 }, stand: [5.95, 8.78], guiStand: [6.75, 8.78], jeonStand: [5.15, 8.78],
      queue: { start: [8.6, 11.7], gap: 0.72, dir: [-1, 0], face: Math.PI },
      approachZ: 13.75, spawn: [22, 13.75], exit: [[9.6, 12.9], [12.0, 13.1], [31, 13.1]],
      windows: 2, maxQueue: 6,
    },
  },
  // 주문 썰매 자리: 줄 가판일 때는 마당 북쪽 가장자리(썰매 틈), ㄷ에서는 남 팔 동쪽 끝 썰매 문. ORDER_STATION과 같은 꼴(zone·stand·bed·laneZ·laneFrom·porters)
  sled: {
    line: { zone: { x0: 7.3, x1: 8.7, z0: 0.15, z1: 1.15 }, stand: [8.0, 0.65], bed: [8.0, -0.95], laneZ: -0.95, laneFrom: 26, porters: [[9.6, -1.2], [9.6, -0.7]] },
    // ㄷ 썰매 문은 6단계 축제 썰매 자리(config/stage6.js FEST.sled)와 같다: 6단계에 썰매가 바뀌어도 싣는 칸이 그대로
    fold: { zone: { x0: 9.65, x1: 10.75, z0: 9.15, z1: 10.25 }, stand: [10.2, 9.7], bed: [10.9, 11.45], laneZ: 11.45, laneFrom: 26, porters: [[12.5, 11.2], [12.5, 11.7]] },
  },
  // 왕의 길: 다리 얼음길(1.6배)을 캠프 z 0 줄로 ㄷ 입구까지 잇는다(그 위에는 납작한 패드만)
  road: { x0: -10, x1: 4, z0: -0.55, z1: 0.55 },
  // 북동 쪽문: ㄷ 북동 모서리(11, 0) → 시장 남서 모서리(12.3, −2.2). 걷는 바닥 둘(모서리 디딤 · 비스듬한 디딤)과 걷어 낼 시장 울타리 토막
  sideDoor: {
    // 걷는 바닥 둘: ㄷ 북동 모서리 디딤, 시장 남쪽 울타리 곁 디딤(시장 남서 구석의 생선 노점·모서리 등불을 비켜 x 13.8 언저리에서 시장으로 든다)
    walks: [
      { x0: 10.2, x1: 11.3, z0: -0.9, z1: 0.75 },
      { x0: 10.8, x1: 14.3, z0: -2.0, z1: -0.6 },
    ],
    // ㄷ으로 접힌 뒤(북 팔이 x 10.45까지 막는다) ㄷ 안 → 쪽문 길: 북 팔(z ≤ 0.62)과 모둠 접시대·모둠 창(z ≥ 2.05) 사이 띠로 동쪽에 와서
    // 북 팔 동쪽 끝 너머(x 10.45~11.95, 1.5 m)로 북쪽 쪽문 디딤에. 동쪽 낮은 울타리는 z 2.05부터
    foldWalk: { x0: 10.2, x1: 11.95, z0: -0.9, z1: 2.05 },
    // 시장 남쪽 울타리(z −1.9)의 서쪽 끝 토막
    gaps: [{ x0: 11.9, x1: 14.4, z0: -2.1, z1: -1.7 }],
    // 나무 디딤 그림(시작·끝·너비)
    plank: { from: [10.8, 0.2], to: [13.9, -1.55], w: 1.2 },
  },
  // 초밥 레일: 초밥 바 카운터(시장 동쪽 끝)에서 접시를 받아 시장 남쪽 울타리 곁(z −1.6)을 따라 서쪽으로 와서 북동 쪽문 위를 지나
  // 모둠 상차림대(없으면 북 팔 초밥 칸)에 내려놓는다. 높이 h(손님·플레이어가 밑으로 지난다)
  rail: { head: [27.2, -1.6], path: [[27.2, -1.6], [11.7, -1.6], [10.7, 0.5], [9.5, 2.4]], h: 2.35, posts: 1.9 },
  // 김밥 말이대: 넣는 칸(스테이크)은 북쪽, 발판은 남쪽, 꺼내는 칸은 서쪽(ㄷ 입구 쪽)이다. 김밥은 북 팔로 미끄러진다.
  roller: {
    body: { pos: [5.4, 4.3], w: 1.3, d: 0.8 },
    in: { x0: 4.5, x1: 6.3, z0: 2.75, z1: 3.75 }, inStand: [5.4, 3.25],
    out: { x0: 3.95, x1: 4.7, z0: 3.95, z1: 4.75 }, outStand: [4.32, 4.35],
    spot: { x: 5.4, z: 5.45, r: 0.5 },
  },
  // 모둠 접시대는 ㄷ 북동 쪽문 앞을 1.4 m 넘게 비운다. 넣는 칸(구이·초밥)은 서쪽, 발판은 남서쪽이다.
  // 꺼내는 칸은 남쪽이고 모둠은 창으로 미끄러진다. 초밥 레일은 몸통 위로 바로 내려놓는다.
  table: {
    body: { pos: [9.35, 2.55], w: 1.4, d: 0.9 },
    in: { x0: 7.45, x1: 8.55, z0: 2.0, z1: 3.1 }, inStand: [8.0, 2.55],
    out: { x0: 8.9, x1: 10.3, z0: 3.15, z1: 3.85 }, outStand: [9.6, 3.5],
    spot: { x: 8.25, z: 3.8, r: 0.5 },
  },
  // 참치 어선: 1번 로봇팔 곁 바다(배 창고 가운데, 이물 방향). 로봇팔이 배 창고에서 바로 집는다
  boat: { pos: [-1.85, -10.35], yaw: 0, hold: [-2.4, -10.35] },
  // 3번 줄 큰 그물(시장 북쪽 해안, 초밥 레일과 함께): 1번 그물과 같은 꼴. 잡은 참치는 3번 레일 머리 밑 작은 얼음 통(tubScale)으로.
  // 시장 북쪽 해안 길(서쪽 부두·북동 쪽문 → 시장 안)은 바다 턱 ↔ 레일 끝 레이저 기둥(15.96, -5.59) 사이뿐이다: 통은 바다 턱에 붙이고
  // (통 남쪽 끝 -7.28 ↔ 기둥 -5.84: 1.44 m), 기계는 기둥 동쪽 바다 턱으로(기계 남서 모서리 ↔ 기둥 1.43 m, 기계 동쪽 끝 x 20.43:
  // 부두 큰길(3번 더미 북동 → 포장대, tests/navmap.mjs 반폭 0.7) 밖, 기계 남쪽 ↔ 3번 더미 2.3 m)
  net: { machine: [18.78, -7.65], button: [18.78, -5.6], tub: [15.6, -7.78], tubScale: 0.62, out: [0, -1], reach: [5.0, 6.0], cam: 1.6 },
  // 돈다발: 모둠 창(파티 대성공 돈도 여기로). 모둠 접시대 북서쪽, ㄷ 안 → 북동 쪽문 띠(북 팔 김밥 칸 x ≤ 7.0과 접시대 넣는 칸 z ≥ 2.0 사이)에
  // 납작하게 둔다(줍는 원 반지름 cashR). ㄷ 가운데는 모둠 강화 패드, 남쪽은 코스 강화 패드·6단계 연회 돈다발(config/stage6.js FEST.cash) 몫.
  // 모둠 창과 연회 돈다발을 따로 주울 수 있게 띄운다.
  cash: { M: [7.95, 1.35], overflow: [2.4, -4.1] },
  cashR: 0.6,
  // 옛 A 돈 자리(왕실 금고)는 왕의 길에서 비킨다(1번 더미 집는 칸 x ≤ 1.55를 비킨다), 옛 B 돈 자리(식당 돈도 여기)는 남 팔 서쪽 끝 곁으로
  // 구이 강화 패드(0.88, 11.2)를 비켜 돈을 줍는 동안 강화에 돈이 빠지지 않게 한다.
  cashA: [2.7, -1.3],
  cashB: [3.1, 10.25],
  // 파티 마당 가운데는 문을 산 순간 화면이 비추는 곳이다.
  showcase: [7.6, 4.8],
  hub: [7.5, 5.25],
  // 카메라 거리 배율과 바닥 범위다. 세로 화면에 ㄷ과 세 면의 손님이 함께 들고, 바닥은 마당 둘레 손님 자리까지 덮는다.
  zoom: { k: 1.2, x0: 3.6, x1: 15.5, z0: -4.8, z1: 14.4 },
  // 섬 임금님 귀빈석은 동쪽 막대 바깥에 그림으로 둔다. 6단계 문에서 걸을 수 있는 연회 상 자리가 된다.
  vip: [13.4, 5.05],
  // 넘친 손님은 동쪽 눈밭에 모인다. 6단계 문에서 shift만큼 더 동쪽으로 물러나 연회 손님 길(x 15.45)을 비킨다.
  crowd: { x0: 14.6, x1: 17.4, z0: 3.6, z1: 6.6, n: 14, shift: 3.2 },
  // 면 간판(면마다 하나): 북 팔은 북 주머니 서쪽 끝, 동쪽 막대는 가운데 바깥(옛 B '쉬는 창'은 그 남쪽), 남 팔은 남 주머니 서쪽 끝.
  // Bline: 줄 가판일 때 옛 B 간판
  signs: { A: [4.6, -0.75], M: [11.7, 4.95], B: [11.75, 8.3], Bline: [11.75, 6.9], D: [4.6, 11.3] },
  // 끝(왕의 파티) 꾸밈: 등롱 줄(ㄷ 세 면 위) → 왕관 깃발(네 모서리 기둥) → 꽃가루 아치(ㄷ 입구)
  deco: { arch: [4.15, 5.25], archW: 3.6, poleH: 2.6 },
};

// 4단계가 다 지어졌나. false인 동안은 4단계 문 패드·알림·목표·계획 화면 줄이 뜨지 않는다
export const PARTY_READY = true;

// ───────────── 값 ─────────────
// kimbap: 김밥 한 줄 값이다. 북 팔은 판매대라 판매대 등급·황금 레이저·김밥 강화와 곱한다. 스테이크 roller.per장으로 김밥 roller.out줄을 만다.
//   손 1초가 그때 저절로 버는 1초만큼은 벌도록 김밥 값을 잡는다.
// moduum: 모둠 한 판 값(모둠 강화·황금 레이저와 곱한다). 구이 gui판 + 초밥 sushi접시 → 모둠 한 판
// roller·platter: 발판에 서 있으면 selfTime초, 장인은 masterTime초마다 만든다(손이 더 빠르다).
//   장인이 있어도 플레이어가 발판에 서면 손 빠르기를 쓴다(party.js Press.time).
//   꺼내는 칸에서 창으로 slide초마다 하나씩 미끄러진다. 조이스틱이 doze초 동안 안 움직이면 발판이 멈춘다('졸고 있어요').
//   platter.twin: 모둠 접시대를 사면 그릴이 쌍화덕이 되어 구이(모둠 재료)를 그만큼 빨리 굽는다
// heapCap: 4단계 문부터 스테이크 더미 상한(1~3단계 ECON.heapCap보다 작다: 바닥이 참치 탑으로 덮이지 않게)
// partyTime: 파티 타임(src/stagekit.js EventDirector). first초 뒤 처음, 끝 조건 전에는 everyPre 간격으로 온다.
//   그 뒤 every, 왕의 파티 뒤로는 everyLate초마다 온다. 5단계 문을 사면 파티 타임이 물러나고, 6단계 문에서 동쪽 모둠 창이 닫혀 대연회 뒤에도 돌아오지 않는다.
//   warn초 예고 뒤 dur초 동안 모둠 창마다 rate명/초 이하로 몰린다. 모둠 창 파티 손님은 wants[대성공 수]판(끝 값 되풀이)을 바란다.
//   다 채우면 그 파도에 세 면에서 받은 값에 payMult를 곱하고 tip을 더한다(모둠 창 돈다발로).
//   못 채우면 받은 만큼 제값. 같은 수를 pity.after번 내리 놓치면 pity.less판 적게. compactFrom번째 파도부터 짧은 배너.
//   모둠 장인을 산 뒤로는 masterWant[대성공 수]판(모둠 창 손님이 살 수 있는 만큼의 0.9를 넘지 않게)을 바라고, 파도 동안 접시대가 새로 차린 판만 센다
//   stockLead: 파도 전에 재료를 채워 둘 시간(초). 미리 차린 모둠은 안 센다.
//   플레이어가 발판에 서면 손 빠르기(selfTime)로 차리고, 예고 동안 구이 칸을 채워 두면 닿는다. 예고부터 레일이 초밥을 rail.maxParty까지 실어 받쳐 준다.
//   payMult·tip: 보너스가 저절로 버는 매출에 덜 기대고, 손으로 채운 대성공 몫(팁)이 크게 남게
//   플레이어가 moved초 안에 움직였을 때만 시작한다.
// hello: 문을 산 순간(김밥을 바란다)과 ㄷ으로 접은 순간(모둠 없는 작은 물결)의 첫 작은 손님 물결(n명, dur초)
// trawler: 참치 어선 1호. 배 창고는 cap마리까지 every초에 한 마리씩 채운다. 로봇팔은 배에서 참치를 바로 집는다.
// helpers: 가판이 7 m 밀려 길어진 길에 맞춰 판매대 일꾼 품은 table, 서빙 일꾼 품은 server(= crew.carry.server)를 쓴다.
// crew: 덮밥 일꾼은 구이 창과 접시대를 돕고 남 팔 모둠 창을 맡는다. 일꾼 2호는 말이대 재료와 북 팔 김밥을 나른다.
//   party.js crewJobs: 일판 점수에 rank를 더한다.
//   speedMul: 서빙·덮밥 일꾼 걸음 배율, carry: 품(server 서빙 · bowl 덮밥 · face 장인 곁 일꾼), face.speed: 장인 곁 일꾼 걸음.
//   rank: 급함 차례(파티 접시대 party > 급한 손님 urgent > 모둠·그릴 moduum > 김밥 roller > 채우기 fill > 쌓아 두기 store).
//   moduumLow: 모둠 창 + 접시대 꺼내는 칸이 이 아래면 모둠이 모자란다(구이를 접시대로 먼저). kimbapLow: 북 팔 김밥 + 말이대 꺼내는 칸이 이 아래면 김밥이 모자란다.
//   grillLow: 그릴 넣는 칸이 이 아래이고 구이가 모자라면 그릴 일을 먼저. guiShelf: 접시대 전 남 팔 구이 칸에 채워 두는 수.
//   일꾼은 플레이어가 서 있는 집는 칸에서는 집지 않는다.
// counter: ㄷ자 가판의 받는 칸은 어느 창의 물건이든 받아 그 물건을 파는 창으로 보낸다. 다른 창으로 보낼 물건은 칸에 dwell초 서 있어야 내려간다(지나가기만 해서는 안 내려간다).
//   stopSpeed: 서 있다고 보는 최대 속도.
const CREW = {
  speedMul: 1.5,
  carry: { server: 10, bowl: 8, face: 12 },
  face: { speed: 5.2 },
  rank: { party: 5, urgent: 3, moduum: 2, roller: 1, fill: 0, store: -0.2 },
  moduumLow: 8,
  kimbapLow: 8,
  grillLow: 6,
  guiShelf: 6,
};
export const ECON_PARTY = {
  kimbap: { price: 1200, per: 2, goldMult: 1.5 },
  moduum: { price: 10000, gui: 1, sushi: 2, goldMult: 1.5 },
  roller: { per: 1, out: 2, selfTime: 0.6, masterTime: 1.8, inCap: 24, outCap: 12, slide: 0.25, doze: 45 },
  platter: { gui: 1, sushi: 2, selfTime: 0.55, masterTime: 1.5, guiCap: 36, sushiCap: 64, outCap: 20, slide: 0.25, doze: 45, twin: 2 },
  // 썰고도 더미에 못 올린 스테이크는 이 값으로 바로 판다.
  heapCap: 30, heapOverflow: 0.6,
  // 평소에는 더미와 재료 칸을 조금 비워 둔다. 파티 준비 중에는 구이를 guiBatch판 들어갈 때 묶어 나른다.
  stock: { heap: 24, grill: 8, gui: 8, sushi: 12, guiBatch: 6 },
  // 창 진열대 칸(북 팔 김밥, 모둠 창, 5단계부터 동쪽 막대 옛 B 창의 고래 스테이크)
  // fold: ㄷ자 가판으로 접힌 뒤의 칸(쾌속 썰매 품 32보다 넉넉해 한 번 든 짐이 빈 창에 다 올라간다). 남 팔 둘째 모둠 창도 moduumCap
  window: { kimbapCap: 24, sushiCap: 24, moduumCap: 20, whaleCap: 20, fold: { kimbapCap: 64, sushiCap: 48, moduumCap: 48, whaleCap: 40 } },
  counter: { dwell: 0.3, stopSpeed: 0.15 },
  customerM: { interval: [1.6, 2.4], want: [1, 2] },
  partyTime: { first: 40, everyPre: [80, 100], every: [120, 150], everyLate: [200, 260], warn: 12, dur: 45, leave: 2, rate: 1.0, wants: [12, 14, 16], masterWant: [32, 36, 40], stockLead: 75, pity: { after: 1, less: 4 }, payMult: 1.5, tip: 350000, compactFrom: 4, resumeClamp: [10, 260], moved: 30 },
  hello: { n: 12, dur: 20 },
  trawler: { mult: 1.7, cap: 12, every: 2.0, start: 6 },
  // rail: 초밥 바 카운터에 keep접시 넘게 있으면 every초마다 한 접시를 실어 speed로 나른다(레일 위 max접시). 모둠 접시대 초밥 칸에만 내려놓는다(차면 기다린다).
  //   접시대 초밥 칸이 반 아래면 시장 손님보다 먼저(keepLow 남기고 everyLow초마다)
  // 파티 준비부터 maxParty칸을 쓰고 speedParty로 달린다. flightParty초에 올려 다음 접시를 받는다.
  rail: { every: 1.1, keep: 6, everyLow: 0.35, keepLow: 0, speed: 2.4, max: 12, maxParty: 24, speedParty: 4.2, flightParty: 0.12 },
  // 손으로 집어 갈 몫(handKeep): 손님 배·시식회가 김밥·모둠을 바라면 꺼내는 칸에 그만큼(적어도 min) 남긴다
  handKeep: { min: 2 },
  helpers: { table: 12, server: CREW.carry.server },
  crew: CREW,
  // 플레이어가 발판으로 만든 김밥·모둠 하나마다 짧은 진동(ms)과 그 사이 가장 짧은 틈(초, 게임 시각)
  pressBuzz: { ms: 8, gap: 0.35 },
  // '+$' 글은 면마다 이만큼(초)에 하나로 합친다.
  floatMerge: 0.5,
};

// 끝(왕의 파티) 조건: moduum 판 모둠 접시, parties 파티 대성공(다 채운 파티 타임), kimbap 판 김밥
export const PARTY_NEEDS = { moduum: 120, parties: 3, royals: 2 };

// 패드 자리. 한 마디 안의 패드는 서로 겹치지 않고(tests/tree.mjs), 늘 떠 있는 강화 패드(김밥·모둠 강화)와도 안 겹친다.
// Y는 마당 가운데 남서쪽, T는 모둠 접시대 자리다. R 초밥 레일은 줄 가판 A·B 받는 칸(x ≥ 8.9)과 ㄷ 북 팔 받는 칸(z ≤ 2.0)을 비킨다.
// C1·C4는 ㄷ 입구 서쪽(캠프 동쪽 끝, 판매대가 이동한 뒤 비는 땅)에 둔다.
// M 모둠 강화(32부터 늘): ㄷ 가운데 빈 바닥에서 말이대 발판(x ≤ 5.9), 접시대 발판(z ≤ 4.3),
// 북 팔 김밥을 싣는 자리와 6단계 차림대 놓는 칸(x ≥ 8.75)을 비킨다.
// K 김밥 강화(29부터 늘): 캠프 가운데 왕의 길 남쪽에서 1~3단계 판매대 칸과 더미 칸을 비킨다. 두 강화 패드는 6단계 패드와도 안 겹친다.
// 문은 다리 캠프 쪽 끝(섬에서 돌아오는 왕의 길 머리), 등급 패드는 3단계 왕실 등급 패드 자리(그 설비 곁, tests/tree.mjs)
const SLOT = { Y: [5.6, 7.35], T: [9.35, 2.4], R: [7.7, 4.6], C1: [1.5, 5.25], C4: [3.0, 7.3], M: [7.0, 5.3], K: [-1.8, 3.2] };
const PAD = {
  trawler: [-1.7, -5.6],
  ucounter: SLOT.Y,
  rail: SLOT.R,
  platter: SLOT.T,
  rollmaster: SLOT.C1,
  partytime: SLOT.C1,
  platmaster: SLOT.C1,
  finale: SLOT.C4,
};
const R = ECON_PARTY.roller;

// 해금 줄은 배열 순서가 마디 순서다. sub는 산 순간 알림의 아랫줄로 이야기와 할 일을 알려 준다.
// 문에 김밥 말이대가 들어 있고, 파티 타임은 모둠 접시대와 구이 레인 뒤에 열린다.
export const UNLOCKS_PARTY = [
  // 29: 문(울타리를 걷고 가판이 7 m 밀린다 · 파티 마당 · 왕의 길 · 김밥 말이대 · 첫 작은 물결은 김밥을 바란다 · 섬 임금님 귀빈석)
  { id: 'partygate', step: S(1), name: '참치 파티', desc: `가판이 밀리고 파티 마당 · 김밥 말이대(스테이크 ${R.per}장 → 김밥 ${R.out}줄)`, sub: '스테이크를 말아 김밥으로 팔아요', cost: 650000, pad: PARTY.door, requires: ['coronation'], icon: 'partygate', dwell: 0.6 },
  // 30: 참치 어선 1호(1번 로봇팔 곁) · ㄷ자 가판
  { id: 'trawler', step: S(2), name: '참치 어선 1호', desc: `1번 줄 로봇팔이 배 창고에서 바로 집어요 · 약 ${ECON_PARTY.trawler.mult}배`, cost: 600000, pad: PAD.trawler, requires: ['partygate', 'armA'], icon: 'trawler', dwell: 0.6 },
  { id: 'ucounter', step: S(2), name: 'ㄷ자 가판', desc: '두 끝이 접혀 ㄷ자 · 북쪽은 김밥 창', sub: '북쪽은 김밥 · 남쪽은 구이 · 동쪽은 모둠 접시대부터', cost: 1100000, pad: PAD.ucounter, requires: ['partygate'], icon: 'ucounter', dwell: 0.6 },
  // 31: 초밥 레일(북동 쪽문 · 3번 줄 큰 그물) · 김밥 장인(곁 일꾼이 말이대에 스테이크를 댄다)
  { id: 'sushirail', step: S(3), name: '초밥 레일', desc: '모둠 접시대가 생기면 초밥이 접시대로 와요 · 시장 쪽문 · 3번 줄 큰 그물', cost: 1000000, pad: PAD.rail, requires: ['partygate', 'sushi'], icon: 'sushirail', dwell: 0.6 },
  { id: 'rollmaster', step: S(3), name: '김밥 장인', desc: '장인이 대신 김밥을 말고 일꾼이 스테이크를 대요', cost: 2600000, pad: PAD.rollmaster, requires: ['partygate'], icon: 'rollmaster', dwell: 0.6 },
  // 32: 모둠 접시대(동쪽 모둠 창 · 남 팔이 둘째 모둠 창 · 그릴이 쌍화덕)
  { id: 'platter', step: S(4), name: '모둠 접시대', desc: `구이 ${ECON_PARTY.platter.gui} + 초밥 ${ECON_PARTY.platter.sushi} → 참치 모둠 · 모둠 창 둘`, sub: '구이 + 초밥 = 모둠! 동쪽·남쪽 파티 손님에게', cost: 1700000, pad: PAD.platter, requires: ['ucounter', 'sushirail'], icon: 'platter' },
  { id: 'partytime', step: S(5), name: '파티 타임', desc: '파티 손님이 몰려와요 · 모둠을 채우면 대성공', sub: `${ECON_PARTY.partyTime.first + ECON_PARTY.partyTime.warn}초 뒤 파티 손님! · 대성공 ${PARTY_NEEDS.parties}번이 왕의 파티에 필요해요`, cost: 3100000, pad: PAD.partytime, requires: ['platter'], icon: 'partytime', dwell: 0.6 },
  { id: 'platmaster', step: S(6), name: '모둠 장인', desc: '장인이 대신 모둠을 차려요 · 일꾼이 구이를 대요', cost: 3900000, pad: PAD.platmaster, requires: ['platter'], icon: 'platmaster', dwell: 0.6 },
  { id: 'kingparty', step: S(7), name: '왕의 파티', desc: '여기서 왕의 파티를 열면 4단계 끝!', cost: 6000000, pad: PAD.finale, requires: ['platter', 'partytime'], icon: 'kingparty', needs: PARTY_NEEDS },
];

// 한 마디 안에서 권하는 차례: 사슬(벌이)이 먼저, 그다음 수급
export const RECOMMEND_PARTY = ['partygate', 'ucounter', 'trawler', 'sushirail', 'rollmaster', 'platter', 'partytime', 'platmaster', 'kingparty'];

// 알림 말: padHint 앞 단계를 다 지어 문 패드가 떴을 때 '4단계가 열렸어요!' 밑의 한 줄(방향은 화면 기준).
// first는 4단계 첫 문장, folded는 모둠 접시대를 산 뒤 안내 문장이다(둘 다 320 px 폰의 큰 글씨 한 줄에 든다).
export const TEXT_PARTY = {
  padHint: '다리 캠프 쪽 끝의 참치 파티 패드를 밟아요',
  first: '스테이크를 말아 김밥으로 팔아요',
  folded: '구이 + 초밥 = 모둠! 모둠 창 손님에게',
};

// 4단계 완성 카드(src/cards.js가 짓는다). rows: 통계 칸 k(stats 이름)와 이름, 셈 말. delay: 왕의 파티 춤이 끝나고 카드가 뜨기까지(ms, 게임 시계)
export const CARD_PARTY = {
  delay: 4000,
  cls: 'party',
  title: '4단계 완성!',
  kicker: '참치 왕의 파티가 열렸어요!',
  total: '왕의 파티까지 걸린 시간',
  prev: '대관식까지',
  split: '4단계 시간',
  rows: [
    { k: 'moduum', label: '판 참치 모둠', unit: '판' },
    { k: 'parties', label: '파티 대성공', unit: '번' },
    { k: 'kimbap', label: '판 참치김밥', unit: '줄' },
  ],
};

// 모둠 강화와 김밥 강화의 별 줄은 각 창 위에 뜬다. 김밥이 참치마요로 바뀌면 겉모양에도 드러난다.
// 모둠 겉모양: Lv.1 색 · Lv.2 파 참치 곁들임 · Lv.3 금테 · Lv.4 불맛 뱃살 · Lv.5 금박. 김밥: Lv.1 색 · Lv.2 참치마요 · Lv.3 금테 · Lv.5 금박
// (party.js setMasteryLv가 그림과 창 간판 이름을 바꾼다: 참치김밥 → 참치마요김밥, 참치 모둠 → 뱃살 모둠)
// 김밥·모둠 강화의 Lv.1 값은 처음 팔리는 양에 맞춰 몇 분에 걸쳐 벌도록 잡는다.
export const MASTERY_PARTY = [
  { id: 'moduum', name: '모둠 강화', dish: '참치 모둠', unit: '한 판', kind: 'moduum', icon: 'moduum', desc: '모둠 값을 더 받아요 · 접시가 화려해져요', pad: SLOT.M, when: ['platter'], crest: [11.0, 2.4, 2.6], dwell: 1.0, retireAt: 'festgate', costs: [520000, 780000, 1040000, 1300000, 1560000, 1820000] },
  { id: 'kimbap', name: '김밥 강화', dish: '참치김밥', unit: '한 줄', kind: 'kimbap', icon: 'kimbap', desc: '김밥 값을 더 받아요 · 참치마요가 들어가요', pad: SLOT.K, when: ['partygate'], crest: [8.65, 2.2, 0.0], dwell: 1.0, retireAt: 'festgate', costs: [480000, 800000, 1070000, 1340000, 1610000, 1880000] },
];

// 4단계에는 등급 줄이 없다(옛 파티 등급 셋은 RETIRED_PARTY)
export const TIERS_PARTY = [];

// 없앤 해금 id → 값. 옛 저장에서 산 것은 값을, 나눠 낸 것은 낸 만큼(값까지) 돌려준다(config.js가 ECON.retired로 합친다).
// 파티 등급 셋 · 냉동 창고 · 파티 썰매 · 면 일꾼(장인 곁 일꾼이 맡는다) · 잔치 주방(쌍화덕은 모둠 접시대가 맡는다) · 창 7(남 팔 둘째 모둠 창) ·
// 3번 줄 큰 그물(초밥 레일이 함께 놓는다)
export const RETIRED_PARTY = { partystand: 1000000, partydiner: 500000, partysushi: 500000, freezer: 1250000, partysled: 1100000, facehands: 2000000, feastkitchen: 2100000, window7: 700000, netC: 1000000, guilane: 1500000 };
