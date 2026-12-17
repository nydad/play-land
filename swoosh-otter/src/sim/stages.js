// 스무 스테이지: 네 세계 × 다섯. d는 난이도(0~1), base는 기준 속도(m/s), pieces는 이어 붙일 조각.
// 맞수 넷과 겨뤄 3등 안에 들면 다음 스테이지가 열린다.
import { THEME } from './constants.js';
import { buildEndless, buildStage } from './gen.js';

export const WORLDS = [
  { theme: THEME.FARM, name: '솔숲 농장', time: '아침', line: '헛간을 지나 울타리를 넘어 눈밭을 가르며!' },
  { theme: THEME.LAKE, name: '얼음 호수', time: '한낮', line: '미끄덩 얼음판, 유빙 징검다리, 부두 점프' },
  { theme: THEME.ROOF, name: '지붕 마을', time: '노을', line: '지붕에서 지붕으로, 골목을 훌쩍 넘어요' },
  { theme: THEME.AURORA, name: '오로라 고개', time: '밤', line: '오로라 아래 수정 고개를 지나 눈꽃 축제로!' },
];

const S = (world, name, d, pieces, extra = {}) => ({ world, theme: WORLDS[world].theme, name, d, pieces, ...extra });

export const STAGES = [
  S(0, '첫 미끄럼', 0.0, ['open', 'kicker', 'fences', 'rollers', 'open'], { tutorial: true }),
  S(0, '솔방울 비탈', 0.12, ['open', 'slalom', 'kicker', 'rollers', 'yard', 'open']),
  S(0, '호박밭 울타리', 0.2, ['fences', 'open', 'kicker', 'yard', 'fences', 'rollers']),
  S(0, '헛간 지름길', 0.3, ['open', 'barn', 'yard', 'drop', 'fences', 'kicker', 'slalom']),
  S(0, '연못 농장', 0.38, ['slalom', 'pond', 'barn', 'rollers', 'drop', 'pond', 'kicker']),
  S(1, '반짝 호수', 0.28, ['open', 'icefield', 'kicker', 'rollers', 'slalom']),
  S(1, '얼음 낚시터', 0.36, ['icefield', 'bridges', 'open', 'icefield', 'kicker']),
  S(1, '유빙 징검다리', 0.42, ['open', 'floes', 'slalom', 'floes', 'kicker', 'rollers']),
  S(1, '부두 점프', 0.48, ['icefield', 'pier', 'rollers', 'bridges', 'kicker', 'open']),
  S(1, '호수 건너기', 0.56, ['floes', 'pier', 'icefield', 'bowl', 'floes', 'drop']),
  S(2, '지붕 위로', 0.42, ['open', 'roofs', 'kicker', 'roofs']),
  S(2, '굴뚝 숲', 0.5, ['open', 'roofs', 'slalom', 'roofs']),
  S(2, '골목 뛰어넘기', 0.56, ['drop', 'roofs', 'open', 'roofs', 'kicker']),
  S(2, '종탑 내리막', 0.62, ['roofs', 'bowl', 'drop', 'roofs', 'rollers']),
  S(2, '마을 한가운데', 0.7, ['open', 'roofs', 'kicker', 'roofs', 'rollers', 'roofs']),
  S(3, '별빛 능선', 0.62, ['crystals', 'bowl', 'rollers', 'kicker', 'slalom', 'open']),
  S(3, '데굴데굴 눈덩이', 0.68, ['snowballs', 'narrows', 'snowballs', 'drop', 'crystals', 'kicker']),
  S(3, '수정 골짜기', 0.74, ['crystals', 'chasm', 'narrows', 'chasm', 'rollers', 'snowballs']),
  S(3, '오로라 대점프', 0.8, ['bigair', 'chasm', 'drop', 'bigair', 'crystals', 'narrows']),
  S(3, '눈꽃 축제', 0.88, ['snowballs', 'chasm', 'bowl', 'bigair', 'crystals', 'drop', 'chasm']),
].map((st, i) => ({
  ...st,
  index: i,
  id: `${st.world + 1}-${(i % 5) + 1}`,
  seed: 2003 + i * 7919,
  base: [17, 17.6, 18.4, 19.2][st.world] + (i % 5) * 0.35,
  // 맞수들의 빠르기(기준 속도에 곱한다): 뒤로 갈수록 빠르고 정확해진다
  rivals: rivalLine(i),
}));

function rivalLine(i) {
  const d = i / 19;
  const ease = i === 0 ? 0.04 : i === 1 ? 0.02 : 0;
  return {
    pace: [0.86, 0.895, 0.925, 0.95].map((p) => p + d * 0.1 - ease),
    skill: [0.4, 0.5, 0.58, 0.66].map((k) => Math.min(0.95, k + d * 0.3)),
  };
}

const cache = new Map();
export function stageCourse(index) {
  if (!cache.has(index)) cache.set(index, buildStage(STAGES[index]));
  return cache.get(index);
}
export const ENDLESS_SEED = 424242;
let endless = null;
export function endlessCourse() { return (endless ||= buildEndless(ENDLESS_SEED)); }
