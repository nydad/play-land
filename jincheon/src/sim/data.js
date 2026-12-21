// 진천뢰 — every number the rules use. The pass is W × H units; y grows down; the gate stands on GATE.
export const W = 10, H = 18, GATE = 16.9, CELL = 0.25, GW = W / CELL, GH = H / CELL;
export const STEP = 1 / 30, CAP = 1100, WATCHES = 5, WATCH_SECONDS = 58, GATE_HP = 100;
export const WATCH_NAMES = Object.freeze(['초경', '이경', '삼경', '사경', '오경']);

// Walls: one finger stroke. Wood runs out and grows back; a wall cell gives way under the bodies pushing on it.
export const WALL = { wood: 8, regen: 0.95, hp: 26, stand: 15, collapse: 0.42, cost: 26 };
// 진천뢰: a tap. It flies, lies there for the fuse, then its force runs through every body that touches the next.
export const BOMB = { max: 3, reload: 9, fly: 0.62, fuse: 0.38, radius: 1.15, power: 32, hop: 0.76, pack: 0.034, hopTime: 0.032, touch: 0.1, floor: 5.5, wall: 0, back: 30, step: 15 };
// Night-wide dials: how many bodies, how loose a pack walks, how merit grows with one blast.
export const NIGHT = { crowd: 1.7, loose: 2.2, merit: 1.28, arrow: 6, hpGrow: 0.26 };

// hp, speed, radius, bite at the gate, how hard it pushes a wall
export const KINDS = Object.freeze({
  yeok: { id: 0, name: '역귀', hp: 10, sp: 0.92, r: 0.165, bite: 2, push: 1 },
  run: { id: 1, name: '달음귀', hp: 7, sp: 1.85, r: 0.15, bite: 2, push: 1 },
  bloat: { id: 2, name: '부푼귀', hp: 15, sp: 0.8, r: 0.26, bite: 3, push: 1, line: '맞으면 같이 터진다' },
  jang: { id: 3, name: '장수귀', hp: 105, sp: 0.62, r: 0.34, bite: 12, push: 9, line: '목책을 부순다' },
  bell: { id: 4, name: '방울무당', hp: 26, sp: 0.66, r: 0.24, bite: 4, push: 1, line: '모인 떼를 흩는다' },
  rope: { id: 5, name: '줄타기귀', hp: 9, sp: 1.15, r: 0.16, bite: 3, push: 0, line: '목책을 넘어온다' },
  boss: { id: 6, name: '두억시니', hp: 1500, sp: 0.34, r: 0.85, bite: 60, push: 60, line: '떼가 곁에서 터져야 아파한다' },
});
export const KIND = Object.freeze(Object.values(KINDS));

// Each watch: bodies a second at its start and end, surges, and who joins. A surge is a pack that arrives as one.
export const WATCH = Object.freeze([
  { rate: [1.5, 2.6], surge: [[7, 16], [23, 24], [40, 32]], mix: { yeok: 1 }, bring: [[32, 'run', 6]] },
  { rate: [2.6, 4.2], surge: [[8, 30], [25, 38], [42, 46]], mix: { yeok: 1, bloat: 0.05 }, bring: [[15, 'run', 14], [20, 'rope', 5], [45, 'run', 16]] },
  { rate: [4.2, 6], surge: [[7, 46], [24, 54], [41, 64]], mix: { yeok: 1, bloat: 0.05, run: 0.08 }, bring: [[12, 'jang', 1], [30, 'bell', 2], [34, 'jang', 2], [48, 'rope', 8]] },
  { rate: [5.2, 7.4], surge: [[6, 58], [22, 68], [39, 80]], mix: { yeok: 1, bloat: 0.07, run: 0.1 }, bring: [[10, 'bell', 2], [18, 'jang', 3], [30, 'rope', 10], [42, 'jang', 3], [45, 'bell', 2]] },
  { rate: [6, 8.4], surge: [[5, 66], [20, 80], [36, 96]], mix: { yeok: 1, bloat: 0.08, run: 0.1 }, bring: [[12, 'boss', 1], [16, 'rope', 10], [26, 'jang', 4], [34, 'bell', 3], [46, 'jang', 4]] },
]);

export const LEVELS = Object.freeze([45, 85, 140, 210, 290, 390, 510, 650, 820, 1020, 1260, 1540, 1860, 2230, 2650, 3130, 3680, 4300]);
export const meritOf = n => Math.pow(n, NIGHT.merit);

// max: how often one can be taken. put: it is set on the ground with a tap.
export const CARDS = Object.freeze({
  powder: { name: '화약 듬뿍', line: '폭발이 25% 넓어진다', max: 3, tag: '탄' },
  hop: { name: '옮겨붙기', line: '덜 빽빽해도 멀리 번진다', max: 3, tag: '탄' },
  pull: { name: '빨아들이는 심지', line: '터지기 전에 둘레를 빨아들인다', max: 1, tag: '탄' },
  twin: { name: '쌍둥이 탄', line: '한 번에 두 발이 이어 터진다', max: 1, tag: '탄' },
  ammo: { name: '화약고', line: '탄이 한 발 늘고 빨리 찬다', max: 3, tag: '탄' },
  burn: { name: '잔불', line: '터진 자리가 4초 동안 탄다', max: 2, tag: '탄' },
  refund: { name: '일망타진', line: '탄이 돌아오는 문턱이 8 낮아진다', max: 2, tag: '탄' },
  spike: { name: '가시 목책', line: '목책을 미는 놈이 다친다', max: 3, tag: '목책' },
  trap: { name: '화약 목책', line: '부서진 목책이 터진다', max: 2, tag: '목책' },
  thick: { name: '굵은 통나무', line: '목책이 60% 더 버틴다', max: 3, tag: '목책' },
  wood: { name: '벌목꾼', line: '더 길게, 더 자주 긋는다', max: 3, tag: '목책' },
  hwacha: { name: '화차', line: '뭉친 곳에 신기전을 쏟는다', max: 3, put: true, tag: '설치' },
  oil: { name: '기름 웅덩이', line: '느려진다. 불이 닿으면 탄다', max: 3, put: true, r: 1.25, tag: '설치' },
  gong: { name: '징', line: '가끔 울려 떼를 불러 모은다', max: 2, put: true, tag: '설치' },
  ice: { name: '빙판', line: '위에 선 놈은 두 배로 다친다', max: 2, put: true, r: 1.35, tag: '설치' },
  archer: { name: '성문 궁수', line: '성문 앞 떨거지를 쏜다', max: 3, tag: '성문' },
  mend: { name: '성문 수리', line: '성문을 35 고친다', max: 9, tag: '성문' },
  merit: { name: '부풀린 장계', line: '공훈을 25% 더 받는다', max: 2, tag: '성문' },
});

// The notice between watches: keep it quiet, or take the harder watch and the pay up front.
export const BETS = Object.freeze({
  drum: { name: '북을 쳐라', risk: '역귀가 절반 더 온다', pay: '상 한 장', more: 0.5, card: 1 },
  short: { name: '화약을 아껴라', risk: '이번 경에는 탄이 한 발 적다', pay: '성문 +40', ammo: -1, mend: 40 },
  heavy: { name: '장수귀의 목', risk: '장수귀 다섯이 더 온다', pay: '상 두 장', jang: 5, card: 2 },
  haste: { name: '재촉하는 밤', risk: '모두 30% 빨라진다', pay: '상 한 장', haste: 1.3, card: 1 },
  bare: { name: '젖은 장작', risk: '목재가 절반만 찬다', pay: '성문 +20, 상 한 장', wood: 0.5, mend: 20, card: 1 },
});

// The ground: rocks as [x, y, r]. Hand-laid passes, mirrored by the night's seed. Every one leaves two or three throats.
export const GROUNDS = Object.freeze([
  { name: '갈라진 고개', rocks: [[0.4, 5, 1.7], [9.7, 6.2, 1.9], [4.9, 6.6, 1.25], [1.1, 11.2, 1.5], [8.6, 11.8, 1.35], [5.4, 12.2, 0.8]] },
  { name: '두꺼비 목', rocks: [[1, 7.4, 2], [9, 7.6, 2.1], [4.8, 3.6, 0.95], [2.6, 12.6, 1.05], [7.6, 12.3, 1.05], [0, 12.4, 0.9], [10, 12.2, 0.9]] },
  { name: '굽은 골짜기', rocks: [[2.4, 4.8, 1.9], [0.4, 5.2, 1.5], [6.6, 4.4, 0.8], [7.8, 8.7, 2], [9.9, 8.7, 1.7], [2.1, 12.5, 1.6], [0, 12.8, 1.2], [5.5, 13, 0.75], [8.9, 13.2, 1]] },
  { name: '세 갈래 길', rocks: [[3.1, 5.4, 1.15], [6.9, 5.2, 1.15], [0.1, 5.4, 1], [9.9, 5.2, 1], [3.2, 11.6, 1.2], [6.8, 11.8, 1.2], [0, 11.4, 1.15], [10, 11.6, 1.15]] },
]);

// 품계: what the court thinks of a night's 공훈.
export const RANKS = Object.freeze([[0, '종9품 문지기'], [400, '정9품 수문군'], [900, '종8품 별장'], [1600, '종7품 참군'], [2600, '종6품 종사관'], [4000, '정5품 도사'], [6000, '정4품 군수'], [8500, '정3품 병마절도사'], [12000, '종2품 포도대장'], [17000, '정2품 병조판서'], [24000, '정1품 영의정']]);
export const rankOf = m => { let r = 0; for (let i = 0; i < RANKS.length; i++) if (m >= RANKS[i][0]) r = i; return r; };
