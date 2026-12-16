// 3.8.0 봄숲: 2부's tuning. Each stage copies its strength stage's 1부 row in code (fromStrength), so a 1부 number cannot drift from the copy;
// the stage-keyed leader tables are re-keyed by 2부 stage. The tools then overwrite act 1's entries (the written block below). No roadFactor:
// a 2부 animal's health and bounty follow its dealt head's length instead (sim/forest.js headScale).
import { TUNING } from '../tuning.js';
import { SPRING_STRENGTH, deepFreeze } from './standin.js';
import { SPRING_HERO } from './hero.js';
import { LEADERS as ACT2_LEADERS } from './acts/act2.js';
import { LEADERS as ACT3_LEADERS } from './acts/act3.js';
import { LEADERS as ACT4_LEADERS } from './acts/act4.js';

const PER_STAGE = ['countMul', 'intervalMul', 'tempo', 'coinMul', 'speedMul', 'ultCost', 'chapterHpMul', 'bossHpMul', 'returnBossHp'];
export function fromStrength(T, strength) {
  const out = Object.fromEntries(PER_STAGE.map(key => [key, strength.map(k => T[key][k - 1])]));
  out.finaleHpByBoss = {}; out.finaleBossSpeed = {};
  out.returnBossSpeed = strength.map(k => T.returnBossSpeed[k - 1]);
  strength.forEach((k, i) => {
    if (T.finaleHpByBoss[k]) out.finaleHpByBoss[i + 1] = structuredClone(T.finaleHpByBoss[k]);
    if (T.finaleBossSpeed[k]) out.finaleBossSpeed[i + 1] = structuredClone(T.finaleBossSpeed[k]);
  });
  return out;
}

// ---- Written by tools/validate-data.mjs (do not edit by hand). ----
// chapterHpMul of stages 1-16 (--strength --write): each stage's ordinary health at median heads within ±10% of its strength stage's (act 1's four
// are kept as M2 tuned them; 3.9.0 solves 5-12, but keeps the stages in KEPT_STRENGTH as the balance pass set them; 4.0.0 keeps 1-12 as 3.9.0 wrote
// them and solves 13-16).
export const WRITTEN = Object.freeze({ chapterHpMul: Object.freeze([6.25, 8.55, 14.8, 8.121, 13.112, 9.382, 10.254, 16.714, 9.208, 11.1, 10.684, 10.845, 9.99, 6.17, 5.801, 5.811]) });
// 3.9.0 balance: stage 10 at 92% of its strength stage (11.1, solved 12.075): at 100% its wave 6 (the 고슴도치 대왕's) let hedgehogs and dung
// beetles into the barn and the good bot lost on gate seeds 1 and 13. 4.0.0 balance: stages 13-15 at 90% (9.99, solved 11.096; 6.17, solved
// 6.853; 5.801, solved 6.445), with act 4's hedgehogs thinned (acts/act4.js THIN): at 100% the good bot lost stage 13 on gate seeds 1 and 13,
// stage 14 on 1, 3, 5 and 13 (the 오소리's breaches and the 고라니 on the SW head) and stage 15 on 13 (hedgehogs on the SW and NW heads).
export const KEPT_STRENGTH = Object.freeze([10, 13, 14, 15]);

// 3.8.0 act 1's leaders (--bars --write, M2-build §3.a.1): bossHpMul of stages 1-4 (stage 1 1부 stage 1's finale; stages 2-3 the strength stage's
// finale plus 0.3 of its dropped 1부 visit, in the new leader's health; stage 4 SEQUEL F6's 0.6 × 1부 stage 5's two finale leaders), each finale's
// pace (its strength stage's first finale's; the 수달 대장 0.6), and stage 3's visit: returnBossHp 3.15 (a 2/3 line of about 12,600 to break) at pace 1.
export const ACT1_LEADERS = Object.freeze({ bossHpMul: Object.freeze([9.52, 9.547, 18.474, 52.875]),
  finaleBossSpeed: Object.freeze({ 1: { boar: 1.5 }, 2: { crowking: 1.15 }, 3: { moleking: 1.165 }, 4: { otterking: 0.6 } }),
  visit: Object.freeze({ stage: 3, hp: 3.15, speed: 1 }) });

// ---- Written by tools/validate-data.mjs --xp-pins --write (do not edit by hand): the hero's first evolution prices, L1→L2 on, as 3.8.0 prices
// them, through the highest level a 3.8.0 save can hold plus one (M2-build §3.c.1). sim/perks.js xpNext answers them and prices the rest after
// them, so a 3.8.0 save keeps its hero when 3.9.0 replaces stages 5-16. Written once act 1's windows pass (M2-build §6 item 3). ----
export const XP_PINS = Object.freeze([425, 493, 572, 663, 3232, 3749, 4349, 5045, 5852, 5679, 6588, 7642, 8864]);
// 4.0.0 풍차 언덕: the prices after those pins, Lv14→15 to Lv28→29, as 3.9.0 priced them. Stage 13's and 16's rows price Lv20 on and act 4
// replaces them, and a stage-12 hero already holds Lv20-26, so they are pinned too: stages 1-12 and a 3.9.0 hero keep their level-ups (G5).
// The first six equal the prices the rows give; past Lv29 the curve grows from the last one, as 3.9.0's did.
export const XP_PINS_390 = Object.freeze([15315, 9863, 11441, 13272, 15395, 17858, 6389, 7412, 8598, 9973, 11569, 7599, 8815, 10225, 11861]);

const base = fromStrength(TUNING, SPRING_STRENGTH);
WRITTEN.chapterHpMul.forEach((v, i) => { base.chapterHpMul[i] = v; });
// Act 1's leaders over the copies (finaleHpByBoss has no act-1 stage: each finale is one leader).
ACT1_LEADERS.bossHpMul.forEach((v, i) => { base.bossHpMul[i] = v; });
for (const [st, row] of Object.entries(ACT1_LEADERS.finaleBossSpeed)) { base.finaleBossSpeed[st] = { ...row }; delete base.finaleHpByBoss[st]; }
base.returnBossHp[ACT1_LEADERS.visit.stage - 1] = ACT1_LEADERS.visit.hp;
base.returnBossSpeed[ACT1_LEADERS.visit.stage - 1] = ACT1_LEADERS.visit.speed;
// 3.9.0: acts 2 and 3 (4.0.0: and 4) bring their leaders' numbers in their own files (acts/act2.js, act3.js LEADERS), each table by stage: a stage named in
// finaleHpByBoss or finaleBossSpeed replaces the copy's whole row.
function applyLeaders(L) {
  for (const [st, v] of Object.entries(L.bossHpMul ?? {})) base.bossHpMul[st - 1] = v;
  for (const key of ['finaleHpByBoss', 'finaleBossSpeed']) for (const [st, row] of Object.entries(L[key] ?? {})) base[key][st] = { ...row };
  for (const st of Object.keys(L.finaleBossSpeed ?? {})) if (!L.finaleHpByBoss?.[st]) delete base.finaleHpByBoss[st];
  if (L.visit) { base.returnBossHp[L.visit.stage - 1] = L.visit.hp; base.returnBossSpeed[L.visit.stage - 1] = L.visit.speed; }
}
applyLeaders(ACT2_LEADERS); applyLeaders(ACT3_LEADERS); applyLeaders(ACT4_LEADERS);
// The hero's evolution stages and growth (spring/hero.js, 2부's own XP curve) and the pinned prices.
export const SPRING_TUNING = deepFreeze({ ...base, xpBase: [...SPRING_HERO.xpBase], xpGrowth: SPRING_HERO.xpGrowth, xpPins: [...XP_PINS, ...XP_PINS_390] });
