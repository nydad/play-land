// Stages 9-20 (patch 3.0.9). The owner: "스테이지 20까지 진행될수있게 해줘 그냥 난이도가 올라가는 구조로 단순하게 처리해줘
// 그다음 스테이지는 일일히 어렵게 구성할필욘 없어." Stages 1-8 are hand-tuned and stay as they were. Every later stage
// reuses the full map and the wave sets of stages 5-7 (stage 20 the bear's set of stage 8) and rises by one rule:
//
//   animal HP   × (1 + LATE.hpStep·d + LATE.hpCurve·d²) with d = stage − 8 (stage 20: ×5.8); bosses the same, the stage-5 pair LATE.finaleLift more
//   animal pace +LATE.speedRise per stage (stage 20: +14%), capped like every animal by THREAT.maxSpeed
//   head count  +LATE.headcountRise animals per wave per stage; flying squirrels grow from stage-3 to LATE.gliderCap
//   gift        LATE.giftBase (stage 8's) + LATE.giftStep per stage after 8: the acorns a stage opens with (chapter.gift)
//
// This file is a leaf: chapters.js, constants.js, enemies.js, omens.js, tuning.js, waves.js and winter.js read it, so it imports nothing.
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
  bite: Object.freeze({ animal: 1.4, leader: Object.freeze({ boar: 0.5, moleking: 0.5, crowking: 0.5, antking: 0.5, frostfox: 0.5, owl: 0.5, hedgeking: 0.5 }) }),
});
// v3.1.9 the balance lifts (docs/balance-report.txt). A wave's layout (waves.js) is decided from the 3.1.8 tuning numbers (the table in tuning.js
// and LATE's curve, copied as LAYOUT before anything below is applied), because a saved crown plan names a wave's groups by index and slot, so
// every group such a plan can name must stay where it was (tests/variants.test.mjs pins it). These multiply the live numbers after that copy,
// so a stage's health can be tuned without moving a group. A missing stage is 1.
//   animals   the stage's ordinary animals (chapterHpMul). v3.2.0 stage 10 1.2 -> 1.3: the pressure rule now prices the leaders at LAYOUT, where stage 10's
//             owl and king beetle weigh what the layout gave them (3.1.9's slot lifts made up the difference), so the stage's animals carry the ramp
//   speed     the stage's animals' pace (speedMul): a faster animal is a shorter walk under fire, and no front share moves
//   finale    every leader of the stage's finale (bossHpMul)
//   visiting  the leader that visits the stage (returnBossHp)
//   leaderHp  v3.2.0 every leader's health, finale and visiting alike, in every stage (a number, not a table): the owner, "보스몬스터들이 체력이
//             너무 비정상적으로 많은거같아 절반정도로 낮춰줘야 될거같아". It multiplies `finale` and `visiting`, so a later pass can still tune a stage's
//             leaders alone; the endless forest plays stage 8's row and so the bear's half too
//   slots     the leaders of a multi-leader finale by position in the stage's lineup (CHAPTERS bosses; on top of `finale`, `leaderHp` and, from stage 9,
//             leaderWeight). v3.2.0 levels the finales of stages 6, 9, 10 and 13-19: each leader holds 25-59% of its finale's leader health (tests/data.test.mjs
//             pins it) and the finale's total is half of 3.1.9's. The tank is chosen by role (see the comment on the table). Stages 5, 7, 11 and 12 are
//             NOT levelled (tests/data.test.mjs KEPT_SEATS): they keep their 3.1.9 seats at half the total, so their big leader still holds most of the finale
//             (5: boar 23 / mole king 77; 7: boar 2 / mole king 94 / crow king 4; 11: fox 2 / mole king 94 / crow king 4; 12: hedgehog king 11 / ant king 89
//             percent) and leaks in every sample; levelled there, the boar, fox and hedgehog king lived long enough to lose the good bot stages 5 and 7
//             (the table's entries for 11 and 12 only keep the layout's weights)
//   pace      the finale's leaders' walking pace by position in the stage's lineup (CHAPTERS bosses). Stage 1's {1:[1.5]} is a written override of
//             LEADER_PACE.early (1.15): the first stage's boar walks 1.5 times its species' pace (1.43 -> 2.15 m/s). Where `slots` cannot reach, pace
//             is the lever: a leader's health is bound by the front-share window of its wave (checkWaves: a leader is most of a front's health). Under 1 is slower than the
//             species: a leader that leaks in every sample (the mole king of 15, the boar of 18) hands the stage to the one the pass wants to leak
//   visitPace the visiting leader's pace (returnBossSpeed). Stage 20's 2 is a written override too (3.1.9: 1.6): the visiting king beetle, a
//             LEADER_PACE.still species that has its own entry, walks 2 times its pace (4.39 -> 5.49 m/s)
//
// v3.2.0 the rule for what these lifts may and may not move. A wave's layout (its groups, roads and front shares) is the 3.1.8 numbers, LAYOUT. The two
// validators that are rules of the layout, checkWaves' front-share window and checkPressure's exposure-adjusted pressure (tools/validate-data.mjs
// `layoutLeaders`), price every leader with LAYOUT and the animals with the live numbers: so a leader's live health (`finale`, `visiting`, `leaderHp`,
// `slots`) is threat tuning, never layout, and is bounded by the measured gates of tools/targets.mjs instead (the barn windows, the late curve, the
// continuous-play gate). A leader's pace, its last stand and its roar change no health and are bound the same way. The animals' lift (`animals`) is a
// per-stage uniform factor, so no non-boss wave's front share can move by it (tests/data.test.mjs pins both).
//
// 3.4.0 luck compensation. A lucky star on every level-up and bought star (35%, up to 5) gives the practice boards a stage starts from
// x1.3-1.6 damage, and the curve went flat (normal barn 100 at 11 of 12 late stages). So each stage's `animals`, `finale` and `visiting`
// carry k, the measured lucky-star damage ratio of that stage's boards (2: 1.107 ... 20: 1.394), and stage 4's king beetle walks k faster.
// leaderHp stays 0.5: the leaders' extra health is this per-stage k, not a change of the halving. Stage 8's animal and finale rows (the
// endless forest's) are not lifted, and stage 1's animals are not either: sim/combat.js heroScale measures the hero's throw against stage 1's
// animals, so lifting them would weaken the hero in every later stage and in the endless forest. Stages 3-8 go past k where the 3.4.0 boards
// held the leader each stage's window is about (the mole king in 3-7, the visiting king beetle in 8): visiting 3 1.3, 4 1.7, 6 2, 8 1.4;
// finale 5 1.25, 7 1.3; the mole king walks 1.45 (3) and 1.35 (5, 7) times its species' pace where LEADER_PACE gave 1.15, and 1.4 (4) and
// 1.15 (6) times its TUNING base; the king beetle of 8 walks its TUNING 1.9. Stage 3's animals 1.26 keep its pressure 10% above stage 2's
// (targets.mjs pressureLow).
// Stages 9-20 move off k where the late samples on the 3.4.0 boards asked for it (the late trims below): their animals, and stage 20's bear.
// The final pass of stages 1-8 (stage-check --snap, seeds 1-2 and 3-4, each stage on its own board):
//   - stage 1: the boar 0.84375 -> 1.4 and the stage's animals walk 1.01 times faster (`speed`). Its window (80-95) is one boar leak (38) in
//     two samples, and at 0.84375 no board leaked it (barn 100 in all four seeds). Seed 1's board is the weakest against the boar at every
//     pace from 0.7 to 3, so the leak lands there, and seed 1 must still earn the 4207 acorns stage 2's board opens with (its rehearsal took
//     황금 도토리; the other seeds' boards open with 3979): at the old pace the seed-1 run made 3956 with one mega jackpot where seeds 2-4 had
//     5-8, so the boar's 249-acorn bounty alone could not close it. The 1% quicker walk moves the luck of the run (the animals' health would
//     have done the same but moves the hero, above): seed 1 now makes 4345 after the leak, seed 4 4531 after its leak, seeds 2 and 3 keep
//     the boar dead. The same two seeds leak with the boar at 1.35-1.5 and its pace at 1.4-1.6; the good and the lazy bot leak it in all four
//     seeds and clear at 62. The lazy clear loses the boar's bounty too, so the stage-2 carry samples of seeds 1-2 end at 0 and 31.
//   - stage 6: the visiting mole king 1.55 -> 2. At 1.55 the seed-4 board killed it (barn 98, the pair's median 69.5 above stage 5's 48);
//     from 1.75 to 2.3 it leaks in all four seeds (barn 48) and the good bot still clears every sample.
//   - stage 8: the visiting king beetle 1.3 -> 1.4 and its pace 1.25 -> 1 (its animals and its bear are the endless forest's, above). The
//     slower beetle stays on the road longer and the normal median runs 3.55 minutes (seeds 1-2) and 3.54 (3-4) where it ran 3.43 and 3.44
//     (the floor is 3.5); it still leaks in every sample (barn 20). Of the pairs tried (health 1.3-3, pace 0.6-1.1), the beetle at 1.3 and
//     pace 1 left seeds 3-4 at 3.49, and at health 1.3-1.8 a pace of 0.6-0.8 let a board kill it (barn 100).
//   - stage 2 keeps its rows. Its carry samples of seeds 3-4 end at 44 and 46 (the mole king's 52 and 4 and 2 of moles; the gate is 40) at
//     every mole king health (0.9-1.8) and pace (0.85-1.8) tried. Only the animals move them, and the lift that brings one under 40 (1.26:
//     34 and 42) already puts stage 2's pressure within 8% of stage 3's, under the 10% step (targets.mjs pressureLow).
export const LIFT = Object.freeze({
  animals: Object.freeze({ 2: 1.14, 3: 1.26, 4: 1.165, 5: 1.152, 6: 1.272, 7: 1.236, 8: 0.98, 9: 1.262, 10: 1.44, 11: 0.95, 12: 1.52, 13: 1.6, 14: 1.23, 15: 1.8, 16: 2.15, 17: 1.5, 18: 1.88, 19: 2.75, 20: 2 }),
  speed: Object.freeze({ 1: 1.01, 12: 1.1, 14: 1.05, 15: 1.06, 17: 1.1 }),
  finale: Object.freeze({ 1: 1.4, 2: 1.107, 3: 1.131, 4: 1.165, 5: 1.25, 6: 1.136, 7: 1.3, 9: 1.147, 10: 1.17, 11: 1.222, 12: 1.39, 13: 1.276, 14: 1.28, 15: 1.305, 16: 1.321, 17: 1.35, 18: 1.55, 19: 1.377, 20: 1.7 }),
  visiting: Object.freeze({ 2: 1.107, 3: 1.3, 4: 1.7, 5: 1.152, 6: 2, 7: 1.124, 8: 1.4, 9: 1.147, 10: 1.31, 11: 1.222, 12: 1.244, 13: 1.8, 14: 1.28, 15: 1.305, 16: 2.37, 17: 1.35, 18: 1.359, 19: 2.1, 20: 1.5 }),
  // Late trims (stages 9-20, seeds 1-4). The leaders carry the late bite: 12's ant king and 18's fox are tougher and walk faster, the visiting mole
  // king of 10, 13, 16 and 19 is tougher or quicker, and the visiting king beetle of 20 holds 1.5 (with 1.394 one normal sample of two killed it and
  // kept barn 100; stage 20's window is 40). The first 3.4.0 pass also put the animals of 10-13 and 16-17 halfway between the full k (the 3.3.0 lift
  // times k) and their 3.3.0 lift, because on the old boards the good bot lost 6 of 24 samples to crows on seeds 3-4. On the re-recorded 3.4.0 boards
  // the good bot lost none, and the ordinary animals took only 5.3% of the barn the late normal and good samples lost on seeds 1-2 (91 of 1727;
  // targets.mjs asks a tenth): the leaders took nearly all of it. So the animals carry more again. 10 1.44, 11 0.95, 12 1.52, 13 1.6, 14 1.23 and
  // 17 1.5 sit at 0.89-1.05 of the full k, each just under a step where the good bot starts losing: 10 at 1.455 and 1.47, 13 at 1.63, 14 at 1.24
  // and 1.28, 17 at 1.53 each cost it samples to crows and hedgehogs. 16 2.15 and 18 1.88 sit a little above the full k (2.25 and 1.95 each cost
  // a good sample). 15 1.8 and 19 2.75 sit well above it (1.23 and 1.19 times): there one leader (the fox, the visiting mole king) leaks in nearly
  // every sample and the good bot kept 29-74 barn, so their animals take most of the non-boss bites. Measured on the 3.4.0 boards: non-boss share
  // 17.0% (seeds 1-2) and 15.0% (seeds 3-4), good bot lost 0 of 24 on both, normal median barn untouched at no late stage, mean 65.4 and 70.0.
  // Stage 20 (the bear's) has a length problem, not a bite one: with k (bear 1.394, animals 1.952) the normal bot ran it in 3.37 minutes on seeds 1-2
  // and 3.22 on seeds 3-4, under the 3.25 floor. It ends some 26 s after the bear falls (the armoured beetles of the last wave die last), and the
  // bear falls with 86-90% of its road ahead, so it can be tougher without nearing the barn. No number tried lengthens the stage on average: over
  // eight tries of the animals (1.952-2.05), the bear (1.394-2.0) and the pace of the animals (0.9-1) the four seeds' mean stayed 3.23-3.30 minutes,
  // and one seed's run moved between 3.09 and 3.33. The bear 1.7 with the animals 2.0 is the try that clears the floor on both pairs: 3.27 (seeds 1-2)
  // and 3.25 (seeds 3-4: 3.33 and 3.18). The floor is met, not cleared; the normal and good barn stays 20 (the king beetle's leak).
  leaderHp: 0.5,
  // v3.2.0 the leaders levelled: each stage's finale keeps half of its 3.1.9 leader health in all (leaderHp 0.5) but no leader is a decoration (2-4% of a
  // finale in 3.1.9: the stage 7 boar, the stage 11 fox, the stage 17 ant king and fox) and none a sponge (the stage 17 hedgehog king was 96%), so a
  // finale's leaders each hold 20-60% of its total (a pair 59/41, three 45/30/25). A factor here is the share wanted times half of 3.1.9's
  // finale total over the leader's own half-health (the factors of 3.1.9's slots table are inside the totals): to change a share, change its factor and
  // keep the sum. The tank is the leader whose long life costs the defence least. What a leader does on a clock (the owl's dark circles, the fox's
  // freeze, the mole king's burial, the hedgehog king's thorns) is paid for in every second it lives, so those hold the smaller seats:
  //   boar         the plainest (one roar every 9 s, armour 3): the tank wherever it is levelled (9 and 18: 59%, 14: 45%; stage 5 keeps 23%)
  //   king beetle  its three shocks come with its shells, not with the clock, so its length costs nothing extra: the ballast (6, 10 and 16: 59%)
  //   ant king     armour 10 and a squad every 7 s: the tank against the owl (19), 59%; 30% in 14 and 17 (stage 12 keeps 89%)
  //   hedgehog king curls 3-5 s, then thorns on 3-5 towers: the tank only against the owl (13, 59%) and beside the ant king and the fox (17, 45%)
  //   mole king    buries three towers each time it surfaces and is out of reach half the time: the tank only against the fox (15, 59%); in 5, 7 and 11,
  //                which keep their 3.1.9 seats, it is still the sponge (77, 94 and 94%)
  //   crow king    flies, screeches and calls crows: 41% of its pair (6) and the smallest seat of 14 (25%); 4% in 7 and 11 (3.1.9 seats)
  //   owl          dark circles and a night hunt that only the sky towers reach: 41% in every pair (10, 13, 16, 19), the smaller seat of a pair
  //   frost fox    freezes three towers and splits in two: the smallest seat of 17 (25%), 41% in a pair (15, 18); 2% in 11 (3.1.9 seat)
  slots: Object.freeze({
    6: [2.36, 0.714],
    9: [1.63, 0.695], 10: [6.36, 1.92], 11: [1, 0.95, 1], 12: [0.4, 1], 13: [2.59, 0.782], 14: [24, 0.319, 6.18],
    15: [1.66, 0.706], 16: [8.37, 2.53], 17: [15.7, 0.469, 6.06], 18: [1.79, 0.765], 19: [2.36, 0.714],
  }),
  pace: Object.freeze({ 1: [1.5], 4: [1.165], 5: [1,1.35], 7: [1,1.35,1], 11: [1,1.5,1], 12: [1, 2.1], 13: [2.2,1], 14: [1, 2.1, 1], 15: [1.9,0.85], 18: [2.1,0.8], 19: [1.8,1] }),
  visitPace: Object.freeze({ 3: 1.45, 4: 1.4, 6: 1.15, 8: 1, 10: 1.15, 13: 1.6, 16: 1.5, 19: 2.5, 20: 2 }),
});
// v3.2.0 the walk of a leader whose own entry in LIFT.pace / visitPace is exactly 1: 대장이 서둘러 와요. Halving a leader's health alone made it a
// shorter stand at the same road (the research: boss time on the field fell 3-5 points while the leaks all but vanished), so a leader that would
// walk at its species' pace now walks faster: `early` in stages 1-8, `late` in 9-20. An entry above 1 (the mole king of stage 4's 2.75, the owl of
// 13's 2.2) and below 1 (the stage-15 mole king's 0.85) is the balance pass's own choice and stays. `still` are the two whose weight is their show:
// the bear (its own last stand is the enrage below 30%) and the king beetle. Applied in tuning.js liftTuning to finaleBossSpeed (a finale) and
// returnBossSpeed (a visiting leader, any species that is not `still`; only the king beetle of 8 and 20 visits with one of those, and it has its own
// entries). These are first-pass numbers: the final balance pass tunes them.
export const LEADER_PACE = Object.freeze({ early: 1.15, late: 1.5, still: Object.freeze(['bear', 'kingbeetle']) });
// 3.2.0 acts: stages 9-20 are four acts of three stages (chapters.js carries the title on every late stage; music.js gives each act its own
// key and tempo; the briefing, the result screen and the continue card say it). An act is a story chapter, not a rule: nothing in the sim reads it.
export const ACTS = Object.freeze([
  Object.freeze({ id: 1, name: '깊어지는 겨울', from: 9, to: 11 }),
  Object.freeze({ id: 2, name: '얼어붙은 길', from: 12, to: 14 }),
  Object.freeze({ id: 3, name: '긴 밤', from: 15, to: 17 }),
  Object.freeze({ id: 4, name: '마지막 겨울', from: 18, to: 20 }),
]);
// The act a story stage belongs to (stages 1-8 and endless: none), and its title as the screens write it: "2막 · 얼어붙은 길".
export const actOf = stage => ACTS.find(act => stage >= act.from && stage <= act.to) ?? null;
export const actTitle = stage => { const act = actOf(stage); return act ? act.id + '막 · ' + act.name : ''; };
// The endless forest keeps the last authored stage's board, tuning and 48-wave replay (and its saves and records): it
// opens after stage 20 but is stage 8's forest. With fewer stages (test forests) it is the last stage as before.
export const endlessStage = stages => Math.min(stages, AUTHORED_STAGES);
export const isLate = stage => stage > AUTHORED_STAGES;
// 3.2.0 겨울 보급: is state `s` the opening of a late story stage (the stage is one of the first `stages` rows and no wave has started)? The sim
// (perks.js supplyOpening) and the card sheet (ui/screens.js supplyOffer) ask the same thing of their own copy of the stage count.
export const supplyStage = (s, stages) => s.mode === 'story' && isLate(s.chapter) && s.chapter <= stages && s.wave.latestIndex < 0;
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
