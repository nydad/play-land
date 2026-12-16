// 스무 스테이지: 네 세계 × 다섯. d는 난이도(0~1), base는 기준 속도(m/s), mix는 그 스테이지에 많이 나오는 구간.
import { THEME } from './constants.js';
import { buildEndless, buildStage } from './gen.js';

export const WORLDS = [
  { theme: THEME.HILL, name: '솔숲 언덕', time: '아침', line: '솔숲 사이 눈길을 배로 미끄러져 내려가요' },
  { theme: THEME.LAKE, name: '얼음 호수', time: '한낮', line: '미끄덩! 얼음 위에서는 일찍 꺾어야 해요' },
  { theme: THEME.ROOF, name: '지붕 마을', time: '노을', line: '지붕에서 지붕으로, 골목을 훌쩍 넘어요' },
  { theme: THEME.AURORA, name: '오로라 고개', time: '밤', line: '오로라 아래 능선을 지나 눈꽃 축제로!' },
];

const S = (world, name, d, length, mix, extra = {}) => ({ world, theme: WORLDS[world].theme, name, d, length, mix, ...extra });

export const STAGES = [
  S(0, '첫 미끄럼', 0.0, 0, null, { tutorial: true, base: 16 }),
  S(0, '솔방울 비탈', 0.12, 640, { slalom: 4, scatter: 3, calm: 0 }),
  S(0, '눈사람 골목', 0.2, 720, { rows: 3, deep: 2.5, scatter: 2 }),
  S(0, '통나무 점프', 0.28, 800, { rampLogs: 5, rampGap: 2.5 }),
  S(0, '헛간 지름길', 0.36, 880, { barn: 4, bowl: 2.5, ridge: 1.5 }),
  S(1, '반짝 호수', 0.26, 760, { curves: 3, scatter: 2.5, holes: 2 }),
  S(1, '얼음 낚시터', 0.34, 820, { holes: 5, scatter: 2 }),
  S(1, '유빙 징검다리', 0.38, 880, { floes: 5, pier: 2 }),
  S(1, '미끄덩 커브', 0.42, 940, { curves: 5, slalom: 2, pier: 2 }),
  S(1, '호수 건너기', 0.48, 1000, { rampGap: 3, floes: 3, split: 2 }),
  S(2, '지붕 위로', 0.46, 860, { drop: 4, scatter: 2 }),
  S(2, '굴뚝 숲', 0.54, 920, { scatter: 5, rows: 3 }),
  S(2, '골목 뛰어넘기', 0.56, 980, { alley: 5, rampGap: 3 }),
  S(2, '종탑 내리막', 0.6, 1040, { ridge: 3, drop: 3, split: 2 }),
  S(2, '마을 한가운데', 0.74, 1100, { alley: 3, scatter: 3, split: 2, rows: 2 }),
  S(3, '별빛 능선', 0.6, 1000, { ridge: 3, curves: 2, scatter: 2 }),
  S(3, '데굴데굴 눈덩이', 0.68, 1060, { movers: 4, scatter: 2 }),
  S(3, '수정 동굴길', 0.76, 1120, { crystalRun: 5, bowl: 2 }),
  S(3, '오로라 대점프', 0.82, 1180, { boostJump: 4, rampGap: 4 }),
  S(3, '눈꽃 축제', 0.9, 1260, { movers: 2, ridge: 2, crystalRun: 2, boostJump: 1, split: 2, rows: 1 }),
].map((st, i) => ({
  ...st,
  index: i,
  id: `${st.world + 1}-${(i % 5) + 1}`,
  seed: 1009 + i * 7919,
  base: st.base ?? [16.5, 15.8, 17.6, 18.6][st.world] + (i % 5) * 0.45,
}));

const cache = new Map();
export function stageCourse(index) {
  if (!cache.has(index)) cache.set(index, buildStage(STAGES[index]));
  return cache.get(index);
}
export const ENDLESS_SEED = 424242;
export function endlessCourse(seed = ENDLESS_SEED) { return buildEndless(seed); }
