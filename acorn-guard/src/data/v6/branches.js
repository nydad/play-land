// 6.0.0 tower numbers (G4: fix the branches that win nothing, soften the hard tags). Owner: POWER. Read only under s.run.v6.
import { MATCHUP } from '../constants.js';

// Fields laid over data/towers.js rows (after its RANGE_SCALE and HIGH_LEVEL passes, so write final numbers): key = family id (levels 1-3, index level-1)
// or branch id (levels 4-5, index level-4). Any field of the row may be replaced (dmg, rate, range, splash, shots, hunt, pulse, slow, beam, ...), a beam
// or burst as a whole object; air and dtype too. desc (branch) replaces the card's sentence. Example: fluff: [{ dmg: 20 }, { dmg: 31 }].
export const BRANCHES = {};
// Role tags shown and advised (strong / weak), by family or branch id, e.g. cannon: { weak: ['flying'] }. Absent = data/towers.js.
export const ROLES = {};
// Damage type × animal class. rows: 4.0.0's MATCHUP by default. floor / cap: the product (class rows × the branch's hunt) is held between them
// (0 and Infinity = 4.0.0). The directive asks for a floor of 0.35-0.5 and a peak of about 2.
export const MATCH = { rows: MATCHUP, floor: 0, cap: Infinity };
// The share of its damage a ground-only family or branch does to flyers (by family or branch id). Absent = 4.0.0: it cannot touch them.
export const AIR_SHARE = {};
