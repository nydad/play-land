// Stages 9-20 (patch 3.0.9). The owner: "스테이지 20까지 진행될수있게 해줘 그냥 난이도가 올라가는 구조로 단순하게 처리해줘
// 그다음 스테이지는 일일히 어렵게 구성할필욘 없어." Stages 1-8 are hand-tuned and stay as they were. Every later stage
// reuses the full map and the wave sets of stages 5-7 (stage 20 the bear's set of stage 8) and rises by one rule:
//
//   animal HP   × (1 + LATE.hpStep·d + LATE.hpCurve·d²) with d = stage − 8 (stage 20: ×5.8); bosses the same, the stage-5 pair LATE.finaleLift more
//   animal pace +LATE.speedRise per stage (stage 20: +14%), capped like every animal by THREAT.maxSpeed
//   head count  +LATE.headcountRise animals per wave per stage; flying squirrels grow from stage-3 to LATE.gliderCap
//   gift        LATE.giftBase (stage 8's) + LATE.giftStep per stage after 8: the acorns a stage opens with (chapter.gift)
//
// This file is a leaf: chapters.js, tuning.js, waves.js and burrows.js read it, so it imports nothing.
export const AUTHORED_STAGES = 8;
export const STORY_STAGES = 20;
// Every story stage plays six waves; the sixth is its finale (the leaders, waves.js).
export const STAGE_WAVES = 6;
export const LATE = Object.freeze({
  hpStep: 0.24, hpCurve: 0.0133, speedRise: 0.012, headcountRise: 3, gliderCap: 5, gliderEvery: 2,
  giftBase: 650, giftStep: 50,
  // Extra HP multipliers of a wave set's finale leaders in the late stages that replay it (tuning.js finaleHpByBoss): the finale of
  // stage 5 (boar and mole king) is the easiest of the three wave sets.
  finaleLift: Object.freeze({ 5: Object.freeze({ boar: 1.25, moleking: 1.25 }) }),
  // Wave sets (stage numbers) the late stages cycle through; the last stage plays the bear's set of stage 8.
  sets: Object.freeze([5, 6, 7]),
  // v3.1.7 the finale leaders of stages 9-19 (docs/CONTENT-3.2.md section 6). A stage keeps its wave set's boss count and roads
  // (set 5: two on N and E, set 6: two on W and S with the flying leader first, set 7: three on E, S and N); only the animals
  // change, slot for slot, so the repeats of the three sets play differently. Stage 20 stays the bear's.
  leaders: Object.freeze({
    9: Object.freeze(['antking', 'boar']), 10: Object.freeze(['owl', 'kingbeetle']), 11: Object.freeze(['frostfox', 'moleking', 'crowking']),
    12: Object.freeze(['hedgeking', 'antking']), 13: Object.freeze(['owl', 'hedgeking']), 14: Object.freeze(['boar', 'antking', 'crowking']),
    15: Object.freeze(['frostfox', 'moleking']), 16: Object.freeze(['owl', 'kingbeetle']), 17: Object.freeze(['antking', 'hedgeking', 'frostfox']),
    18: Object.freeze(['frostfox', 'boar']), 19: Object.freeze(['owl', 'antking']),
  }),
  // A new leader takes the health weight of the slot it replaces (tuning.js: base health × weight = the old leader's), so every wave's road and
  // front shares, and a saved crown plan, stay what they were. These multiply that weight once the layout copy is taken (LIFT below).
  leaderWeight: Object.freeze({ antking: 1, frostfox: 1, owl: 1, hedgeking: 1 }),
  // v3.1.9 what a leak costs the barn in the late stages (economy.leaks): a leaked animal bites `animal` times its species' bite (the winter's
  // animals are hungrier, so what slips past a defence is felt), a leaked leader `leader[species]` times its own (default 1: the king beetle keeps
  // its 80, the window of stage 20). Half a leader's bite lets a barn that lost one leader take a second, and the animals that get through (the crowned
  // crows and hedgehogs, the owl's flocks, whatever slips by while the fox has frozen the towers; the ambushes and guards are all felled in the
  // samples) make about a fifth of what the barn loses (targets.mjs nonBossShare asks a tenth).
  bite: Object.freeze({ animal: 1.5, leader: Object.freeze({ boar: 0.5, moleking: 0.5, crowking: 0.5, antking: 0.5, frostfox: 0.5, owl: 0.5, hedgeking: 0.5 }) }),
});
// v3.1.9 the balance lifts (docs/balance-report.txt). A wave's layout (waves.js) is decided from the 3.1.8 tuning numbers (the table in tuning.js
// and LATE's curve, copied as LAYOUT before anything below is applied), because a saved crown plan names a wave's groups by index and slot, so
// every group such a plan can name must stay where it was (tests/variants.test.mjs pins it). These multiply the live numbers after that copy,
// so a stage's health can be tuned without moving a group. A missing stage is 1.
//   animals   the stage's ordinary animals (chapterHpMul)
//   speed     the stage's animals' pace (speedMul): a faster animal is a shorter walk under fire, and no front share moves
//   finale    every leader of the stage's finale (bossHpMul)
//   visiting  the leader that visits the stage (returnBossHp)
//   slots     the leaders of a late finale by position in LATE.leaders (on top of `finale` and leaderWeight)
//   pace      the finale's leaders' walking pace by position in the stage's lineup (CHAPTERS bosses), where `slots` cannot reach: a leader's
//             health is bound by the front-share window of its wave (checkWaves: a leader is most of a front's health). Under 1 is slower than the
//             species: a leader that leaks in every sample (the mole king of 15, the boar of 18) hands the stage to the one the pass wants to leak
//   visitPace the visiting leader's pace (returnBossSpeed)
export const LIFT = Object.freeze({
  animals: Object.freeze({ 2: 1.03, 3: 1.04, 6: 1.12, 7: 1.1, 8: 0.98, 9: 1.1, 10: 1.2, 11: 0.85, 12: 1.3, 13: 1.2, 14: 0.95, 15: 1.12, 16: 1.58, 17: 1.25, 18: 1.3, 19: 1.68, 20: 1.4 }),
  speed: Object.freeze({ 12: 1.1, 14: 1.05, 15: 1.06, 17: 1.1 }),
  finale: Object.freeze({ 1: 0.84375 }),
  visiting: Object.freeze({ 4: 1.2, 6: 1.3, 13: 1.15, 16: 1.6, 19: 1.4 }),
  slots: Object.freeze({ 9: [0.6, 1], 10: [6, 2], 11: [1, 0.95, 1], 12: [0.4, 1], 13: [2.5, 0.8], 15: [1, 0.9], 16: [9, 2.4], 17: [1, 1, 0.5], 18: [1, 1] }),
  pace: Object.freeze({ 11: [1,1.5,1], 12: [1, 1.8], 13: [2.2,1], 14: [1, 2.1, 1], 15: [1.9,0.85], 18: [1.8,0.8], 19: [1.8,1] }),
  visitPace: Object.freeze({ 13: 1.25, 16: 1.5, 19: 2.2, 20: 1.6 }),
});
// The endless forest keeps the last authored stage's board, tuning and 48-wave replay (and its saves and records): it
// opens after stage 20 but is stage 8's forest. With fewer stages (test forests) it is the last stage as before.
export const endlessStage = stages => Math.min(stages, AUTHORED_STAGES);
export const isLate = stage => stage > AUTHORED_STAGES;
export const isFinal = stage => stage >= STORY_STAGES;
// The authored stage whose waves and tables a stage plays: itself up to stage 8, then 5, 6, 7, 5, 6, 7 ... (its finale leaders are LATE.leaders)
export function setOf(stage) {
  if (!isLate(stage)) return stage;
  if (isFinal(stage)) return AUTHORED_STAGES;
  return LATE.sets[(stage - AUTHORED_STAGES - 1) % LATE.sets.length];
}
// How much tougher animals are than in stage 8 (the formula is in the header). 3.0.9 used ×1.16 a stage; the 3.0.12 pass found that too
// gentle in the teens: a practice board's army grows with the stage's income, so a constant ×1.16 let the boards outgrow the animals
// until stage 16 and the bots kept barn 100. This curve follows the board and sits a bit above it.
export const hpRatio = stage => {
  if (!isLate(stage)) return 1;
  const d = stage - AUTHORED_STAGES;
  return 1 + LATE.hpStep * d + LATE.hpCurve * d * d;
};
export const speedRatio = stage => isLate(stage) ? 1 + LATE.speedRise * (stage - AUTHORED_STAGES) : 1;
// Flying squirrels per wave: stage-3 as in stages 5-8, then one more every second stage from 5 (stage 20: 11).
export const gliderCount = stage => isLate(stage) ?
  Math.min(stage - 3, LATE.gliderCap + Math.ceil((stage - AUTHORED_STAGES) / LATE.gliderEvery)) : stage - 3;
export const round = (value, digits = 4) => Number(value.toPrecision(digits));
