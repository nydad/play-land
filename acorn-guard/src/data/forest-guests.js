// 3.7.0 철 손님 (docs/SEQUEL.md F5, F10): a built zone's own friend comes to the endless forest as a visitor squad (sim/visitors.js visitOf). Not in
// VISITORS: that table is in the 1부 digest from stage 6 (tools/stage-digest.mjs), and none of this is the story's. A leaf of the data layer (it
// reads forest-year.js only); tools/freeze-check.mjs leaves forest-*.js out of its 1부 hash.
//
//   SEASON_GUESTS  by zone: `species` the friend (an ENEMIES row), `weight` its weight in the squad's species pick (the forest's visitors weigh 1, or
//                  VISITORS.fresh in their first epoch), `size` the fewest and most bodies of its squad, `interval` the seconds between two of them
//                  leaving the burrow. Its bodies count once in the wave's health (no VISITORS `weight`).
//   SEASON_CHANCE  the share of waves with a squad in a built zone other than 겨울숲 (VISITORS.endlessChance, 0.35, elsewhere)
// 겨울숲 brings the 1부 visitors as 3.6.0 did. Pure: (seed, k) and the wave's data, as every squad.
import { builtZoneAt } from './forest-year.js';

export const SEASON_GUESTS = Object.freeze({
  pine: Object.freeze({ species: 'swallow', weight: 3, size: Object.freeze([6, 12]), interval: 0.6 }),
  // 3.8.0 버섯 개울's otter, in the swallow's shape so the zone's guest weighs as pine's does.
  brook: Object.freeze({ species: 'otter', weight: 3, size: Object.freeze([6, 12]), interval: 0.6 }),
  // 3.9.0 꽃밭's salamander, in the same shape.
  flower: Object.freeze({ species: 'salamander', weight: 3, size: Object.freeze([6, 12]), interval: 0.6 }),
  // 4.0.0 풍차 언덕's turtle, slower out of the burrow (a heavy body: 0.9 s between two).
  windmill: Object.freeze({ species: 'turtle', weight: 3, size: Object.freeze([6, 12]), interval: 0.9 }),
});
export const SEASON_CHANCE = 0.55;
// The season of endless wave k: the id of the built zone other than winter it falls in, or null. Endless only: the caller checks the mode (a story
// wave has a forest wave number too).
export const seasonAt = k => { const z = builtZoneAt(k); return z && z.id !== 'winter' ? z.id : null; };
