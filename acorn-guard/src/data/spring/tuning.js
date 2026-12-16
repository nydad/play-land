// 3.8.0 봄숲: 2부's tuning. Each stage copies its strength stage's 1부 row in code (fromStrength), so a 1부 number cannot drift from the copy;
// the stage-keyed leader tables are re-keyed by 2부 stage. The tools then overwrite act 1's entries (the written block below). No roadFactor:
// a 2부 animal's health and bounty follow its dealt head's length instead (sim/forest.js headScale).
import { TUNING } from '../tuning.js';
import { SPRING_STRENGTH, deepFreeze } from './standin.js';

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
// chapterHpMul of stages 1-4 (--strength --write): each stage's ordinary health at median heads within ±10% of its strength stage's.
export const WRITTEN = Object.freeze({ chapterHpMul: Object.freeze([7.357, 9.45, 13.5, 8.121]) });

// 3.8.0 act 1's leaders (--bars --write, M2-build §3.a.1): bossHpMul of stages 1-4 (stage 1 1부 stage 1's finale; stages 2-3 the strength stage's
// finale plus 0.3 of its dropped 1부 visit, in the new leader's health; stage 4 SEQUEL F6's 0.6 × 1부 stage 5's two finale leaders), each finale's
// pace (its strength stage's first finale's; the 수달 대장 0.6), and stage 3's visit: returnBossHp 3.15 (a 2/3 line of about 12,600 to break) at pace 1.
export const ACT1_LEADERS = Object.freeze({ bossHpMul: Object.freeze([11.2, 9.547, 13.196, 52.875]),
  finaleBossSpeed: Object.freeze({ 1: { boar: 1.5 }, 2: { crowking: 1.15 }, 3: { moleking: 1.165 }, 4: { otterking: 0.6 } }),
  visit: Object.freeze({ stage: 3, hp: 3.15, speed: 1 }) });

const base = fromStrength(TUNING, SPRING_STRENGTH);
WRITTEN.chapterHpMul.forEach((v, i) => { base.chapterHpMul[i] = v; });
// Act 1's leaders over the copies (finaleHpByBoss has no act-1 stage: each finale is one leader).
ACT1_LEADERS.bossHpMul.forEach((v, i) => { base.bossHpMul[i] = v; });
for (const [st, row] of Object.entries(ACT1_LEADERS.finaleBossSpeed)) { base.finaleBossSpeed[st] = { ...row }; delete base.finaleHpByBoss[st]; }
base.returnBossHp[ACT1_LEADERS.visit.stage - 1] = ACT1_LEADERS.visit.hp;
base.returnBossSpeed[ACT1_LEADERS.visit.stage - 1] = ACT1_LEADERS.visit.speed;
// The hero's evolution stages (2부's own XP curve; spring/hero.js takes these over in track (c)). xpBase[0] is 1, not the brief's 2: the
// stand-ins took the last lever of gate 5's tuning order (stage-1 clear at L5, inside L4 ±1), so the good bot clears stage 2 on both orders.
export const SPRING_TUNING = deepFreeze({ ...base, xpBase: [1, 4, 7, 10, 13, 16], xpGrowth: 1.16 });
