// 3.7.0 숲의 한 해 (docs/SEQUEL.md F7): the hero's gear, a pure function of the endless wave the board shows (c.forestK): nothing is saved. A leaf of
// the data layer (it reads forest-year.js only); tools/freeze-check.mjs leaves it out of its 1부 hash.
// 3.8.0 봄숲: and of a 2부 run's stage (the boots come with the stage-4 clear). The story branch reads c.s.run.campaign inline, not campaigns.js,
// so this file stays a leaf.
//
//   feather  깃털 어깨받이: from endless wave `endlessFrom`, once `zone` is built, a flyer (not a leader) over live honey drops to the road for
//            `ground` s, then cannot be dropped again for `immune` s (combat.honeyPools)
//   boots    물장화: in 2부 from the clear of stage `storyAfter`, in endless from wave `endlessFrom` once `zone` is built, a ground body in live
//            honey (leaders too) is wet while it is in and HONEY.linger s after, so a shock mushroom shocks it (combat.honeyPools). `joint`: the
//            rig's two boot joints (art/hero.js), one per foot. 1부 never wears them.
import { isBuilt } from './forest-year.js';

//   basket   3.9.0 꽃 바구니: in 2부 from the clear of stage 12, in endless from wave 193 (after the second year's 꽃밭) once 꽃밭 is built; its rule
//            is track (b)'s honeyPools block. From k73 (after the first 꽃밭) it held 6 of 12 band seeds to k170 (M3 gate G9; 3.8.0 held 2).
//   pinwheel 4.0.0 바람개비: in 2부 from the clear of stage 15, in endless from wave 97 (after the first 풍차 언덕) once 풍차 언덕 is built; the hero
//            walks at `walk` m/s instead of HERO.speed (track (a)'s rule: sim/towers.js, sim/bot.js). Inert until then.
// 3.9.0: the feather comes to 2부 with the clear of stage 8 (독수리 둥지).
export const GEAR = Object.freeze({ feather: Object.freeze({ storyAfter: 8, endlessFrom: 49, zone: 'pine', ground: 1.0, immune: 2 }),
  boots: Object.freeze({ storyAfter: 4, endlessFrom: 121, zone: 'brook', joint: Object.freeze(['bootL', 'bootR']) }),
  basket: Object.freeze({ storyAfter: 12, endlessFrom: 193, zone: 'flower' }),
  pinwheel: Object.freeze({ storyAfter: 15, endlessFrom: 97, zone: 'windmill', walk: 7.9 }) });
// The gear on now. `c` needs only s (mode, chapter, phase, run) and forestK, so the view asks with { s, forestK }. Frozen and shared: the sim asks
// every tick (one frozen row per set worn, made once). A tool's duel may hand the run its gear as data (c.data.gear: tools/tower-duel.mjs
// --standoff=boots), as it hands ABILITIES. 3.9.0: every row by the same two rules (2부 from the clear of `storyAfter`, endless from `endlessFrom`).
const ORDER = Object.keys(GEAR), WORN = new Map();
function worn(bits) {
  let g = WORN.get(bits);
  if (!g) WORN.set(bits, g = Object.freeze(Object.fromEntries(ORDER.filter((id, i) => bits >> i & 1).map(id => [id, true]))));
  return g;
}
const NONE = worn(0);
export function gearAt(c) {
  if (c?.data?.gear) return c.data.gear;
  const s = c?.s;
  let bits = 0;
  if (s?.mode === 'story') {
    if (s.run?.campaign !== 'spring') return NONE;
    for (let i = 0; i < ORDER.length; i++) {
      const after = GEAR[ORDER[i]].storyAfter;
      if (after && (s.chapter > after || (s.chapter === after && (s.phase === 'chapterClear' || !!s.run.waitFor)))) bits |= 1 << i;
    }
  } else if (s?.mode === 'endless') {
    for (let i = 0; i < ORDER.length; i++) { const g = GEAR[ORDER[i]]; if (c.forestK >= g.endlessFrom && isBuilt(g.zone)) bits |= 1 << i; }
  }
  return worn(bits);
}
