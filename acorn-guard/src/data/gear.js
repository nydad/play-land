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

export const GEAR = Object.freeze({ feather: Object.freeze({ endlessFrom: 49, zone: 'pine', ground: 1.0, immune: 2 }),
  boots: Object.freeze({ storyAfter: 4, endlessFrom: 121, zone: 'brook', joint: Object.freeze(['bootL', 'bootR']) }) });
// The gear on now. `c` needs only s (mode, chapter, phase, run) and forestK, so the view asks with { s, forestK }. Frozen and shared: the sim asks
// every tick. A tool's duel may hand the run its gear as data (c.data.gear: tools/tower-duel.mjs --standoff=boots), as it hands ABILITIES.
const NONE = Object.freeze({}), FEATHER = Object.freeze({ feather: true }), BOOTS = Object.freeze({ boots: true }),
  BOTH = Object.freeze({ feather: true, boots: true });
export function gearAt(c) {
  if (c?.data?.gear) return c.data.gear;
  const s = c?.s;
  if (s?.mode === 'story') {
    const after = GEAR.boots.storyAfter;
    return s.run?.campaign === 'spring' && (s.chapter > after || (s.chapter === after && (s.phase === 'chapterClear' || !!s.run.waitFor))) ? BOOTS : NONE;
  }
  if (s?.mode !== 'endless') return NONE;
  const feather = c.forestK >= GEAR.feather.endlessFrom && isBuilt(GEAR.feather.zone), boots = c.forestK >= GEAR.boots.endlessFrom && isBuilt(GEAR.boots.zone);
  return feather ? boots ? BOTH : FEATHER : boots ? BOOTS : NONE;
}
