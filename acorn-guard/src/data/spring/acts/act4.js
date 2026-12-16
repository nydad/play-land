// 4.0.0 풍차 언덕: 2부 4막 '풍차 언덕' (stages 13-15) and the last stage, 16 '봄 잔치 전날' (docs/SEQUEL.md §5; the M4 brief's track (a)). The
// plumbing's stub: the stand-in waves (1부 strength stages 16, 17, 18 and 20 in opening slots) under act 4's words and fields; track (a) fills SPEC
// (the turtle, the guests, the leaders, the tips, `friendBy` for stage 16) and the bots' orders, and acts/build.js makes the stages. Pure and
// frozen at load.
import { stageWaves, stageRow } from './build.js';
import { MOVES } from '../layout.js';

// The act's tables (acts/build.js's spec). The stub's: the stand-in waves with the burrows' growth escorts (BURROW_GROWTH by opening slot).
export const SPEC = Object.freeze({ escorts: true });
//   name, intro, clear  the stage's words; zone  the ground's rule (풍차 언덕 has none of its own yet; 16 gathers the earlier acts' grounds:
//   track (a)); moves  the waves (1-based) before which a burrow moves (layout.js MOVES, read by sim/events.js and the briefing)
const ROWS = {
  13: { name: '풍차 언덕', intro: '풍차 언덕이 열렸어요. 바람이 세고 굴이 자꾸 이사를 가요.', clear: '풍차 언덕이 조용해졌어요. 거북이 껍데기 밖으로 고개를 내밀어요.' },
  14: { name: '굴 많은 비탈', intro: '비탈 아래에 굴이 많아요. 큰뿔 사슴이 둘러보러 온대요.', clear: '큰뿔 사슴이 뿔을 한 번 흔들고 고개로 돌아갔어요.' },
  15: { name: '큰뿔 고개', intro: '큰뿔 사슴이 고개를 막고 섰어요. 돌진하기 전에 불 통나무를 던져요.', clear: '큰뿔 사슴이 뿔에 걸린 바람개비를 내려 줬어요.' },
  16: { name: '봄 잔치 전날', intro: '지나온 숲이 모두 모였어요. 봄곰이 깼어요, 숲에서 제일 배고파요!', clear: '봄곰이 도토리 바구니를 안고 웃어요.' },
};
const ZONES = { 13: 'windmill', 14: 'windmill', 15: 'windmill', 16: 'gathering' };
// The bots' build orders per board and stage ([plotId, family, branch], spring/garrisons.js aggregates them). Track (a)'s.
export const GARRISONS = Object.freeze({ ew: Object.freeze({}), we: Object.freeze({}) });
// The leaders' numbers over the stand-in copies (spring/tuning.js applies them), as act3.js LEADERS. Track (a)'s.
export const LEADERS = Object.freeze({});

const STAGES = [13, 14, 15, 16];
export const ACT4 = {
  chapters: STAGES.map(st => stageRow(SPEC, st, { zone: ZONES[st], moves: [...MOVES[st]], ...ROWS[st] })),
  waves: STAGES.map(st => stageWaves(SPEC, st)),
};
