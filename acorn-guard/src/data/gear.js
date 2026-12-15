// 3.7.0 숲의 한 해 (docs/SEQUEL.md F7): the hero's gear, a pure function of the endless wave the board shows (c.forestK): nothing is saved. A leaf of
// the data layer (it reads forest-year.js only); tools/freeze-check.mjs leaves it out of its 1부 hash.
//
//   feather  깃털 어깨받이: from endless wave `endlessFrom`, once `zone` is built, a flyer (not a leader) over live honey drops to the road for
//            `ground` s, then cannot be dropped again for `immune` s (combat.honeyPools)
import { isBuilt } from './forest-year.js';

export const GEAR = Object.freeze({ feather: Object.freeze({ endlessFrom: 49, zone: 'pine', ground: 1.0, immune: 2 }) });
// The gear on now. `c` needs only s.mode and forestK, so the view asks with { s, forestK }. Frozen and shared: the sim asks every tick.
const NONE = Object.freeze({}), FEATHER = Object.freeze({ feather: true });
export function gearAt(c) {
  if (c?.s?.mode !== 'endless') return NONE;
  return c.forestK >= GEAR.feather.endlessFrom && isBuilt(GEAR.feather.zone) ? FEATHER : NONE;
}
