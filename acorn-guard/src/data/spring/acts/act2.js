// 3.9.0 봄숲 2막 '솔숲', stages 5-8 (docs/SEQUEL.md §5 F4-F8; the M3 brief's track (a)). The plumbing's stub: the stand-in waves (1부 strength
// stages 6, 7, 8 and 10 in opening slots) under act 2's words and fields; track (a) fills SPEC (the swallow, the guests, the leaders, the tips, the
// growth escorts) and the bots' orders, and acts/build.js makes the stages. Pure and frozen at load.
import { stageWaves, stageRow } from './build.js';

// The act's tables (acts/build.js's spec). The stub's: the stand-in waves with the burrows' growth escorts (BURROW_GROWTH by opening slot).
export const SPEC = Object.freeze({ escorts: true });
//   name, intro, clear  the stage's words; zone  the ground's rule (송진: track (a)); gear  what the finale leaves (data/gear.js)
const ROWS = {
  5: { name: '솔숲 입구', intro: '솔숲 가는 길에 굴이 새로 생겼어요. 숲 선물 카드도 한 장 골라요.', clear: '솔숲 입구가 조용해졌어요. 제비가 솔가지 위에서 쉬어요.' },
  6: { name: '송진 냄새', intro: '길 위로 송진이 흘러요. 송진 위에선 느려지고 불이 오래 타요.', clear: '대왕 풍뎅이가 솔방울 더미로 돌아갔어요.' },
  7: { name: '높은 소나무', intro: '높은 소나무 위로 독수리 대장이 맴돌아요. 하늘도 함께 살펴요.', clear: '독수리 대장이 둥지로 날아갔어요. 둥지에서 다시 만나요.' },
  8: { name: '독수리 둥지', intro: '독수리 둥지 아래 네 굴이 모두 들썩여요. 독수리 대장이 내려와요.', clear: '독수리 대장이 큰 깃털 하나를 두고 날아갔어요.', gear: 'feather' },
};
// The bots' build orders per board and stage ([plotId, family, branch], spring/garrisons.js aggregates them). Track (a)'s.
export const GARRISONS = Object.freeze({ ew: Object.freeze({}), we: Object.freeze({}) });
// The leaders' numbers over the stand-in copies (spring/tuning.js applies them): bossHpMul / finaleHpByBoss / finaleBossSpeed by stage, and a
// visit {stage, hp, speed} (returnBossHp, returnBossSpeed). Track (a)'s.
export const LEADERS = Object.freeze({});

const STAGES = [5, 6, 7, 8];
export const ACT2 = {
  chapters: STAGES.map(st => stageRow(SPEC, st, { zone: 'resin', ...ROWS[st] })),
  waves: STAGES.map(st => stageWaves(SPEC, st)),
};
