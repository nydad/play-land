// Stages 9-20 (patch 3.0.9). The owner: "스테이지 20까지 진행될수있게 해줘 그냥 난이도가 올라가는 구조로 단순하게 처리해줘
// 그다음 스테이지는 일일히 어렵게 구성할필욘 없어." Stages 1-8 are hand-tuned and stay as they were. Every later stage
// reuses the full map and the wave sets of stages 5-7 (stage 20 the bear's set of stage 8) and rises by one rule:
//
//   animal HP   × hpRise (1.16) per stage after stage 8 (stage 20: ×5.9), bosses the same
//   animal pace +speedRise per stage (stage 20: +14%), capped like every animal by THREAT.maxSpeed
//   head count  +headcountRise animals per wave per stage; flying squirrels grow from stage-3 to gliderCap
//   gift        giftBase (stage 8's) + giftStep per stage after 8: the acorns a stage opens with (chapter.gift)
//
// This file is a leaf: chapters.js, tuning.js, waves.js and burrows.js read it, so it imports nothing.
export const AUTHORED_STAGES = 8;
export const STORY_STAGES = 20;
// Every story stage plays six waves; the sixth is its finale (the leaders, waves.js).
export const STAGE_WAVES = 6;
export const LATE = Object.freeze({
  hpRise: 1.16, speedRise: 0.012, headcountRise: 3, gliderCap: 5, gliderEvery: 2,
  giftBase: 650, giftStep: 50,
  // Wave sets (stage numbers) the late stages cycle through; the last stage plays the bear's set of stage 8.
  sets: Object.freeze([5, 6, 7]),
});
// The endless forest keeps the last authored stage's board, tuning and 48-wave replay (and its saves and records): it
// opens after stage 20 but is stage 8's forest. With fewer stages (test forests) it is the last stage as before.
export const endlessStage = stages => Math.min(stages, AUTHORED_STAGES);
export const isLate = stage => stage > AUTHORED_STAGES;
export const isFinal = stage => stage >= STORY_STAGES;
// The authored stage whose waves, boss lineup and tables a stage plays: itself up to stage 8, then 5, 6, 7, 5, 6, 7 ...
export function setOf(stage) {
  if (!isLate(stage)) return stage;
  if (isFinal(stage)) return AUTHORED_STAGES;
  return LATE.sets[(stage - AUTHORED_STAGES - 1) % LATE.sets.length];
}
// How much tougher animals are than in stage 8: ×1.16 per stage.
export const hpRatio = stage => isLate(stage) ? LATE.hpRise ** (stage - AUTHORED_STAGES) : 1;
export const speedRatio = stage => isLate(stage) ? 1 + LATE.speedRise * (stage - AUTHORED_STAGES) : 1;
// Flying squirrels per wave: stage-3 as in stages 5-8, then one more every second stage from 5 (stage 20: 11).
export const gliderCount = stage => isLate(stage) ?
  Math.min(stage - 3, LATE.gliderCap + Math.ceil((stage - AUTHORED_STAGES) / LATE.gliderEvery)) : stage - 3;
export const round = (value, digits = 4) => Number(value.toPrecision(digits));
