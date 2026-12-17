// 시뮬레이션의 숫자들(2판). 단위는 미터, 초, 미터/초. three.js 없이 Node에서도 돈다(tests/sim.mjs).
// 길은 넓게 트인 눈밭이다: 가운데 선에서 잰 (s, u) 자리에, 땅 높이는 기본 내리막 + 양옆 둔덕 + 혹(점프 언덕)으로 정한다.
export const G_AIR = 15; // 공중 중력: 실제보다 약하게 둬서 오래 난다
export const BUCKET = 4; // 물체 찾기 칸(미터)

// 바닥 재질. speed: 목표 속도 배수, grip: 옆으로 꺾는 힘
export const SURF = { SNOW: 0, POWDER: 1, ICE: 2, ROOF: 3, WOOD: 4, PACKED: 5 };
export const SURF_INFO = [
  { name: 'snow', speed: 1.0, grip: 1.0 },
  { name: 'powder', speed: 0.86, grip: 0.95 }, // 푹신한 깊은 눈: 느리다
  { name: 'ice', speed: 1.14, grip: 0.3 }, // 얼음: 빠르고 미끄럽다
  { name: 'roof', speed: 1.06, grip: 0.8 },
  { name: 'wood', speed: 1.08, grip: 0.9 },
  { name: 'packed', speed: 1.08, grip: 1.0 }, // 다져진 썰매 길
];

// 세계(테마)
export const THEME = { FARM: 0, LAKE: 1, ROOF: 2, AURORA: 3 };

// 구역: 땅이 어떻게 생겼나
//   OPEN: 눈밭, VOID: 길 안에 땅이 없다(호수 물, 지붕 사이 골목) — 블록(얼음판, 지붕) 위만 탈 수 있다
//   RUNUP: 결승 준비(패드를 밟은 속도가 줄지 않는다), FINISH: 결승 칸
export const ZONE = { OPEN: 0, VOID: 1, RUNUP: 2, FINISH: 3, START: 4 };

// 장애물. r: 옆 반폭, l: 앞뒤 반길이, h: 높이
//   hard: 부딪히면 꽈당(넘어져 느려진다), soft: 부수고 지나가지만 느려진다
//   jump: 공중에서 그 높이보다 높으면 넘어간다(울타리·통나무)
export const OBST = {
  tree: { r: 0.9, l: 0.9, h: 6, hard: true },
  pine: { r: 0.8, l: 0.8, h: 7, hard: true },
  rock: { r: 1.1, l: 1.0, h: 1.4, hard: true },
  boulder: { r: 1.9, l: 1.7, h: 2.6, hard: true },
  snowman: { r: 0.7, l: 0.7, h: 2.0, soft: true },
  pumpkin: { r: 0.55, l: 0.55, h: 0.8, soft: true },
  hay: { r: 1.0, l: 0.7, h: 1.2, soft: true },
  scarecrow: { r: 0.45, l: 0.4, h: 2.2, soft: true },
  fence: { r: 2, l: 0.2, h: 1.1, hard: true, jump: true }, // r는 울타리 한 칸 길이의 반(옆으로 길다)
  log: { r: 2.4, l: 0.4, h: 0.8, hard: true, jump: true },
  tractor: { r: 1.3, l: 2.0, h: 2.8, hard: true },
  igloo: { r: 2.0, l: 2.0, h: 2.3, hard: true },
  wall: { r: 1, l: 0.4, h: 6, hard: true }, // 헛간 벽(r은 길이의 반)
  crate: { r: 0.6, l: 0.6, h: 1.2, hard: true },
  chimney: { r: 0.6, l: 0.6, h: 2.0, hard: true },
  vent: { r: 0.45, l: 0.45, h: 1.1, hard: true },
  pipe: { r: 2.5, l: 0.25, h: 0.7, hard: true, jump: true },
  crystal: { r: 0.8, l: 0.8, h: 2.8, hard: true },
  lantern: { r: 0.3, l: 0.3, h: 3.2, hard: true },
  snowball: { r: 1.1, l: 1.1, h: 2.2, hard: true }, // 굴러다닌다(움직이는 장애물)
  sign: { r: 0.4, l: 0.3, h: 2.2, soft: true },
};

// 속도
export const PAD_KICK = 5; // 가속 패드가 바로 더하는 속도
export const PAD_BOOST = 8; // 부스트 동안 목표 속도에 더한다
export const PAD_TIME = 1.6;
export const FLIP_BOOST = 3.5; // 공중제비 한 바퀴를 깔끔히 내리면 더하는 속도
export const FEVER_BOOST = 6;
export const SPEED_CAP = 17; // 기준 속도보다 이만큼 넘게는 빨라지지 않는다
export const GOLD_CAP = SPEED_CAP + 4;

export const PLAYER = {
  radius: 0.5, // 부딪히는 반지름
  pick: 1.3, // 조개 줍는 기본 반경(자석이 넓힌다)
  latMax: 15, // 옆으로 가는 최고 속도
  flipTime: 0.44, // 공중제비 한 바퀴
  flipSafe: 0.65, // 착지할 때 이만큼(라디안) 안이면 봐준다
  crashTime: 1.1, // 넘어져 있는 시간
  fallTime: 1.0, // 물·골목에 빠졌다가 다시 나오기까지
  ghostTime: 1.5, // 다시 나온 뒤 부딪혀도 괜찮은 시간
  vMax: 46,
};

// 결승 점프: 점프대 끝 속도가 기준보다 이만큼 빠르면 그 배수 칸에 닿는다
export const FINALE_STEPS = [
  { mult: 2, dv: 3 },
  { mult: 3, dv: 8.5 },
  { mult: 4, dv: 13.5 },
  { mult: 5, dv: 18 },
];
