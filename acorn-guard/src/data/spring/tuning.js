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
export const WRITTEN = Object.freeze({ chapterHpMul: Object.freeze([7.297, 10.149, 14.489, 9.186]) });

const base = fromStrength(TUNING, SPRING_STRENGTH);
WRITTEN.chapterHpMul.forEach((v, i) => { base.chapterHpMul[i] = v; });
// The hero's evolution stages (2부's own XP curve; spring/hero.js takes these over in track (c)). xpBase[0] is 1, not the brief's 2: the
// stand-ins took the last lever of gate 5's tuning order (stage-1 clear at L5, inside L4 ±1), so the good bot clears stage 2 on both orders.
export const SPRING_TUNING = deepFreeze({ ...base, xpBase: [1, 4, 7, 10, 13, 16], xpGrowth: 1.16 });
