// 3.9.0 봄숲 3막 '꽃밭', stages 9-12 (docs/SEQUEL.md §5 F4-F8; the M3 brief's track (b)). The plumbing's stub: the stand-in waves (1부 strength
// stages 11, 12, 13 and 15 in opening slots) under act 3's words and fields; track (b) fills SPEC (the salamander, the guests, the leaders, the
// tips, the growth escorts) and the bots' orders, and acts/build.js makes the stages. Pure and frozen at load.
import { stageWaves, stageRow } from './build.js';

// The act's tables (acts/build.js's spec). The stub's: the stand-in waves with the burrows' growth escorts (BURROW_GROWTH by opening slot).
export const SPEC = Object.freeze({ escorts: true });
//   name, intro, clear  the stage's words; zone  the ground's rule (꽃: track (b)); gear  what the finale leaves (data/gear.js)
const ROWS = {
  9: { name: '꽃밭 길', intro: '꽃밭에 꽃이 피었어요. 배고픈 친구들이 꽃 앞에서 줄을 서요.', clear: '꽃밭 길이 조용해졌어요. 도롱뇽이 꽃그늘에서 쉬어요.' },
  10: { name: '나비 언덕', intro: '나비 언덕에 현상수배 쪽지가 붙었어요. 고슴도치 대왕이 굴러와요.', clear: '고슴도치 대왕이 가시를 접고 돌아갔어요.' },
  11: { name: '꽃잎 바람', intro: '꽃잎 바람이 불어요. 꽃사마귀 여왕이 정원을 둘러보러 온대요.', clear: '꽃사마귀 여왕이 꽃잎 사이로 사라졌어요. 정원에서 다시 만나요.' },
  12: { name: '사마귀 정원', intro: '사마귀 정원 아래 네 굴이 모두 들썩여요. 허수아비를 곁에 세워요.', clear: '꽃사마귀 여왕이 꽃 바구니를 건네줬어요.', gear: 'basket' },
};
// The bots' build orders per board and stage ([plotId, family, branch], spring/garrisons.js aggregates them). Track (b)'s.
export const GARRISONS = Object.freeze({ ew: Object.freeze({}), we: Object.freeze({}) });
// The leaders' numbers over the stand-in copies (spring/tuning.js applies them), as act2.js LEADERS. Track (b)'s.
export const LEADERS = Object.freeze({});

const STAGES = [9, 10, 11, 12];
export const ACT3 = {
  chapters: STAGES.map(st => stageRow(SPEC, st, { zone: 'flower', ...ROWS[st] })),
  waves: STAGES.map(st => stageWaves(SPEC, st)),
};
