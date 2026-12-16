// 시뮬레이션의 숫자들. 단위는 미터, 초, 미터/초. three.js 없이 Node에서도 돈다(tests/sim.mjs).
export const G = 22; // 중력: 실제보다 세게 둬서 점프가 짧고 경쾌하다
export const BUCKET = 4; // 물체 찾기 칸(미터)

// 바닥 재질
export const SURF = { SNOW: 0, ICE: 1, WOOD: 2, ROOF: 3, CRYSTAL: 4, DEEP: 5 };
// speed: 목표 속도 배수, grip: 옆으로 꺾는 힘(얼음은 미끄러져 늦게 꺾인다)
export const SURF_INFO = [
  { name: 'snow', speed: 1.0, grip: 1.0 },
  { name: 'ice', speed: 1.12, grip: 0.22 },
  { name: 'wood', speed: 1.08, grip: 0.9 },
  { name: 'roof', speed: 1.04, grip: 0.72 },
  { name: 'crystal', speed: 1.1, grip: 0.5 },
  { name: 'deep', speed: 0.82, grip: 1.0 },
];

// 길 가장자리: 열려 있으면 떨어지고, 벽이면 막힌다
export const EDGE = { OPEN: 0, WALL: 1 };
export const WALL_H = 1.2;

// 테마(세계)
export const THEME = { HILL: 0, LAKE: 1, ROOF: 2, AURORA: 3 };

// 구역: 지붕 있는 헛간 같은 특별한 겉모습
export const ZONE = { OPEN: 0, BARN: 1, BRIDGE: 2, START: 3, FINISH: 4, RUNUP: 5 };

// 장애물. r: 옆 반폭, l: 앞뒤 반길이, h: 높이, hard: 부딪히면 꽈당, soft: 부수고 느려진다, hole: 빠진다
export const OBST = {
  tree: { r: 0.75, l: 0.75, h: 7, hard: true },
  rock: { r: 1.0, l: 0.9, h: 1.4, hard: true },
  snowman: { r: 0.75, l: 0.7, h: 2.1, soft: true },
  log: { r: 2.5, l: 0.45, h: 0.75, hard: true },
  crate: { r: 0.8, l: 0.8, h: 1.5, hard: true },
  hay: { r: 0.95, l: 0.75, h: 1.3, soft: true },
  hut: { r: 1.7, l: 1.5, h: 3.4, hard: true },
  hole: { r: 1.25, l: 1.25, h: 99, hole: true },
  iceblock: { r: 0.95, l: 0.85, h: 1.6, hard: true },
  chimney: { r: 0.7, l: 0.7, h: 2.6, hard: true },
  tank: { r: 1.35, l: 1.35, h: 3.2, hard: true },
  vent: { r: 0.4, l: 0.4, h: 1.3, hard: true },
  pile: { r: 1.0, l: 0.8, h: 1.2, soft: true },
  crystal: { r: 0.8, l: 0.8, h: 2.8, hard: true },
  lantern: { r: 0.35, l: 0.35, h: 3.2, hard: true },
  snowball: { r: 1.15, l: 1.15, h: 2.3, hard: true },
  fence: { r: 2, l: 0.25, h: 1.1, hard: true },
  divider: { r: 0.6, l: 10, h: 2.2, hard: true },
};

// 바닥과 기울기가 정하는 목표 속도(가속 패드·신바람은 따로 더한다)
export const targetSpeed = (base, surf, grade) => base * SURF_INFO[surf].speed - grade * 20;
export const PAD_KICK = 6; // 가속 패드가 바로 더하는 속도
export const PAD_BOOST = 9; // 부스트가 켜진 동안 목표 속도에 더하는 값
export const PAD_TIME = 1.5;
export const FEVER_BOOST = 7;
export const SPEED_CAP = 18; // 기준 속도보다 이만큼 넘게는 빨라지지 않는다(패드 겹치기, 신바람)

export const PLAYER = {
  halfWidth: 0.45, // 옆으로 부딪히는 반폭
  halfLength: 0.55,
  radius: 1.15, // 조개 줍는 기본 반경(자석이 넓힌다)
  latMax: 13, // 옆으로 가는 최고 속도
  flipTime: 0.42, // 공중제비 한 바퀴
  flipSafe: 0.62, // 착지할 때 이만큼(라디안) 안이면 봐준다
  stepUp: 0.5, // 이보다 높은 턱은 못 오른다
  crashTime: 1.05,
  fallTime: 0.95,
  ghostTime: 1.7,
  vMax: 44,
};
