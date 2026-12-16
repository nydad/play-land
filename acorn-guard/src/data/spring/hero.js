// 3.8.0 봄숲: the hero's own XP curve in 2부 (docs/SEQUEL.md F7). The 수비대장 wakes from the long winter at level 1 and relearns a skill a stage, so
// 2부 prices its evolutions from its own stages (sim/perks.js evolutionPrices): xpBase lists the stage each of the first evolutions (Lv5, 10, 15,
// 20, 25, 29) lands in, xpGrowth the step between two prices inside one. spring/tuning.js spreads these into SPRING_TUNING; the prices up to the
// highest level a 3.8.0 save can hold are pinned there (XP_PINS), so later acts cannot move a waiting save's hero.
//
// xpBase[0] is 1, not the brief's 2 (M2-build §3.c.1): gate 5's last tuning lever, taken on P's stand-ins (stage-1 clear at L5, inside L4 ±1) so
// the good bot clears stage 2 on both orders. The integrator retunes it with act 1's data (M2-build §5 gate 5, step 5).
export const SPRING_HERO = Object.freeze({ xpBase: Object.freeze([1, 4, 7, 10, 13, 16]), xpGrowth: 1.16 });
