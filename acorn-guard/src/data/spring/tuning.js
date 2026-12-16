// 3.8.0 봄숲: 2부's tuning. Each stage copies its strength stage's 1부 row in code (fromStrength), so a 1부 number cannot drift from the copy;
// the stage-keyed leader tables are re-keyed by 2부 stage. The tools then overwrite act 1's entries (the written block below). No roadFactor:
// a 2부 animal's health and bounty follow its dealt head's length instead (sim/forest.js headScale).
import { TUNING } from '../tuning.js';
import { SPRING_STRENGTH, deepFreeze } from './standin.js';
import { SPRING_HERO } from './hero.js';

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

// ---- Written by tools/validate-data.mjs --xp-pins --write (do not edit by hand): the hero's first evolution prices, L1→L2 on, as 3.8.0 prices
// them, through the highest level a 3.8.0 save can hold plus one (M2-build §3.c.1). sim/perks.js xpNext answers them and prices the rest after
// them, so a 3.8.0 save keeps its hero when 3.9.0 replaces stages 5-16. Written once act 1's windows pass (M2-build §6 item 3). ----
export const XP_PINS = Object.freeze([]);

const base = fromStrength(TUNING, SPRING_STRENGTH);
WRITTEN.chapterHpMul.forEach((v, i) => { base.chapterHpMul[i] = v; });
// The hero's evolution stages and growth (spring/hero.js, 2부's own XP curve) and the pinned prices.
export const SPRING_TUNING = deepFreeze({ ...base, xpBase: [...SPRING_HERO.xpBase], xpGrowth: SPRING_HERO.xpGrowth, xpPins: [...XP_PINS] });
