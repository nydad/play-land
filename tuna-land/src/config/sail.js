// 항해의 값. 바다 자리·배·그물 줄·작살·물고기·장애물·문·강화·시계·값을 한곳에서 읽는다(sailcore.js·seafish.js·sail.js).
// 단위는 칸·초·칸/초·라디안이다. 여기 있는 값은 tests/sail.mjs의 모의 항해로 맞췄다.
const deg = (a) => (a * Math.PI) / 180;

// 바다 상자는 섬도 배도 없는 빈 물이다. edge 칸 안쪽부터 물살이 되민다
export const SEA = {
  box: { x0: -36, x1: 56, z0: -72, z1: -33 },
  edge: 5,
  push: 6.5,
  // 배가 묶이는 자리와 나가고 들어오는 물길
  dock: { x: -9, z: -12.9 },
  lane: { x: -9, start: -30, pick: -24, half: 3 },
  center: { x: 4, z: -52 },
};

export const BOAT = {
  len: 2.7,
  r: 0.7,
  bow: 1.25,
  v: 8,
  acc: 14,
  brake: 9,
  turn: 2.9,
  grip: 7,
  drag: 0.12, // 가장 세게 돌 때 줄어드는 속도 몫
  full: 0.6, // 조이스틱을 이만큼만 밀어도 최고 속도
  outV: 9.4,
  homeV: 14,
  homeMax: 23,
};

// 그물 줄: 배가 지나온 길이 그대로 줄이다
export const ROPE = {
  step: 0.3,
  len: 36,
  more: 6, // 긴 그물 한 단계
  close: 2.8, // 뱃머리가 이만큼 다가오면 묶인다
  closePoor: 3.4, // 거푸 두 번 헛돌면 잘 두를 때까지 더 멀리서도 묶인다
  closeFriend: 4, // 먹돌이가 친구면
  back: 9, // 줄을 따라 이만큼 뒤의 자리부터 묶을 수 있다
  area: 6,
  margin: 0.4,
  grab: 2.5, // 먹돌이가 줄 밖에서 던져 넣는 폭
  bolt: 3, // 번개 그물이 닿는 폭
  // 묶기 도움: 이만큼 돌았고, 이만큼 가깝고, 뱃머리에서 이 각 안이면 조종의 k만큼을 그쪽으로 섞는다
  help: { turn: deg(190), dist: 5, cone: deg(86), k: 0.5 },
};

export const HARPOON = { range: 6, cone: deg(52), every: 0.5, v: 26, pull: 0.35, bias: 0.64 };

// 물고기. n 마릿수, r 무리 반지름, kg 한 마리, hp 작살 수, cruise·flee 무리 빠르기, fear 겁내는 거리, dart 제자리로 달려가는 빠르기, len 몸길이
export const FISH = {
  sardine: { n: 12, r: 1.55, kg: 2, hp: 1, cruise: 1.6, flee: 3.6, fear: 4.2, dart: 5, len: 1.2 },
  tuna: { n: 7, r: 1.95, kg: 12, hp: 2, cruise: 2.4, flee: 4.8, fear: 4.8, dart: 6.5, len: 2 },
  gold: { n: 1, r: 0, kg: 120, hp: 5, cruise: 4, flee: 6.6, fear: 6, dart: 8, len: 2.9, life: 12, veer: 1.2 },
  // 개장의 밤에만 나오는 황금 떼. 순하다
  shine: { n: 9, r: 1.9, kg: 15, hp: 2, cruise: 1.8, flee: 3.8, fear: 4.2, dart: 6, len: 1.9 },
  flyer: { n: 8, r: 0, kg: 5, hp: 1, v: 7, gap: 1.05, hop: 3, len: 1.25, touch: 1.7 },
};
// 겁은 뱃머리 앞에서만 먹는다(옆으로 돌면 모인다). near 안에서는 느려지며 뭉친다
export const SCHOOL = { cone: deg(52), near: 7, slow: 0.4, bunch: 0.8, keep: 3, keepFight: 2, reach: 26, from: 9, to: 15, spread: deg(46) };
export const MIX = {
  1: ['sardine', 'sardine', 'tuna'],
  2: ['sardine', 'tuna', 'tuna'],
  3: ['tuna', 'tuna', 'sardine', 'tuna'],
};

// 한 번에 잡은 마릿수의 보너스와 연속
export const BONUS = [
  { n: 16, k: 3, tier: 3, text: '바다가 들썩!' },
  { n: 10, k: 2, tier: 2, text: '싹쓸이!' },
  { n: 5, k: 1.5, tier: 1, text: '한가득!' },
];
export const CHAIN = { min: 4, sec: 8, step: 0.2, max: 5, harpoon: 1 };

// 쏟은 물고기: 잃은 만큼이 떠 있다가 배가 닿으면 돌아온다
export const SPILL = { share: 0.2, max: 150, n: 8, sec: 5, reach: 1.6, spin: 0.5, off: 0.35, safe: 1.5, kick: 7 };
export const HAZARD = {
  floe: { n: [3, 5], r: [1.0, 1.6], v: 0.5, fish: 4 },
  jelly: { n: 3, r: 0.75, gap: 2.1, v: 0.45, kg: 5, every: 14 },
  whirl: { r: 3, core: 0.8, pull: 3, fling: 13, every: 15 },
  reach: 24,
};

// 항해 중의 두 문: 하나를 지나면 다른 하나는 가라앉는다. at은 사냥 시계가 흐른 시각
export const GATE = { at: [14, 32], ahead: 10.5, apart: 5, half: 1.75, drift: 1.5, sec: 9, again: 7 };
export const GIFTS = {
  more: { side: 0, max: 2, name: '작살 하나 더' },
  quick: { side: 0, max: 3, name: '빠른 작살' },
  glass: { side: 0, max: 2, name: '모래시계' },
  rope: { side: 1, max: 2, name: '긴 그물' },
  fast: { side: 1, max: 2, name: '빠른 배' },
  bolt: { side: 1, max: 2, name: '번개 그물' },
  lure: { side: 1, max: 1, name: '미끼 통' },
  guard: { side: 1, max: 2, name: '얼음 방패' },
};
export const GIFT = { quick: 0.75, glass: 8, fast: 0.12, fastTurn: 0.1, lure: 0.35, targets: 3 };

// 돌아오는 길의 영구 강화. 값이 없고 한 번에 하나를 지나간다. 두고 간 것은 다시 나온다
export const PICKS = {
  twin: { max: 1, name: '쌍작살' },
  reel: { max: 2, name: '긴 그물' },
  rudder: { max: 2, name: '잰 키' },
  prow: { max: 1, name: '얼음 뱃머리' },
  sail: { max: 1, name: '물살 돛' },
};
export const PICK = { apart: 4.4, rudder: 0.4, sail: 1.3, sailSec: 1.2 };

// 시계와 먹이 막대. 거인이 오면 시계가 거인의 것으로 바뀐다
export const CLOCK = {
  out: 3,
  hunt: 60,
  giant: { 1: 75, 2: 85, 3: 90 },
  home: 4,
  pay: 2,
  cap: 170,
  teach: 15, // 첫 항해: 첫 동그라미를 기다려 주는 시간
  // 이야기 장면(섬이 눈을 뜬다·문어가 왕관을 가져간다)의 때: fish마리를 채웠거나 sec초가 지났다. 첫 문을 지나 볼 틈(least초)은 준다
  scene: { fish: 20, sec: 45, least: 20, max: 22 },
  finale: 24, // 거인의 시계가 끝난 뒤 하트·작별·귀항에 남겨 두는 초
};
// 거인을 부르는 마릿수. 무게와 보너스와는 상관없다: 누구나 비슷한 때에 만난다
export const BAIT = { 1: 25, 2: 30, 3: 35 };
export const HEARTS = { 1: 2, 2: 3, 3: 3 };
// 바다마다 만나는 친구. 놀이기구 해금 이름은 'ride' + 열쇠다
export const GIANT = { 1: 'whale', 2: 'octo', 3: 'ribbon' };
export const MOOD_OF = { 1: 'seaSunny', 2: 'seaStorm', 3: 'seaAurora' };
export const FRIEND = { guardEvery: 12, rope: 10 };

export const PAY = { floor: 40000, per: 700, min: 0.15, max: 2.5, friend: 2, least: 6000 };

// 깊은 항해: 40초로 시작해 깊이마다 바라는 무게가 늘고, 소용돌이로 내려갈 때마다 시간을 조금씩 덜 받는다
export const DEEP = {
  clock: 40,
  need: 320,
  grow: 1.16,
  drop: 30,
  time: [17, 0.6, 8], // 첫 깊이의 초, 깊이마다 주는 양, 바닥
  spill: 3,
  pit: { ahead: 11, r: 2, pull: 3.5, reach: 5.5 },
  dive: 1.3,
  // 깊이마다 바다가 하나씩 달라진다
  twists: ['calm', 'jelly', 'swift', 'floe', 'dark', 'whirl', 'current'],
};

// 개장의 밤의 바다: 거인도 장애물도 문도 없다. 황금 떼를 fish마리 두르거나 clock초가 지나면 after초 뒤에 끝난다(실패가 없다)
export const GRAND = { fish: 40, clock: 45, after: 2, gap: 0.95, wide: 0.5, max: 44 };

export const CAM = { zoom: [1.14, 1.3], giant: [1.4, 1.55], ahead: 0.35, rate: 5, still: 1.6, stillAfter: 0.4 };
