// 6.0.0 the new species (src/data/enemies.js spreads them into ENEMIES). Each row lives with its thing. `wild` names the thing whose rules move it
// (src/sim/wild/): no wave of 4.0.0 or of the endless forest brings one, and the lists of the old game leave them out (tools/stage-digest.mjs, ui/counters.js).
import { SPIDER } from './spider.js';
import { FOX } from './fox.js';
import { TIGER } from './tiger.js';

export const WILD_SPECIES = { ...SPIDER.rows, ...FOX.rows, ...TIGER.rows };
