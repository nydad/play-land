import { createHash } from 'node:crypto';
import { CHAPTERS } from '../src/data/chapters.js';
import { MAP } from '../src/data/map.js';
import { BURROW_GROWTH } from '../src/data/burrows.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWERS } from '../src/data/towers.js';
import * as rules from '../src/data/constants.js';
import { PERKS } from '../src/data/perks.js';

// Only what changes play is bound: stage copy (intro, clear, tour) and the forest props are presentation.
const play=({intro,clear,name,tour,...rest})=>rest;
export function stageDigest(stage,seed,save,waves,tuning) {
  const inputs={stage,seed,waves:waves.map(stageWaves=>stageWaves.map(({tip,...wave})=>wave)),tuning,
    chapter:play(CHAPTERS[stage-1]),map:{...MAP,decor:undefined},burrows:BURROW_GROWTH,enemies:ENEMIES,towers:TOWERS,rules,perks:PERKS,
    run:save.run,opening:save.checkpoints.wave};
  return createHash('sha256').update(JSON.stringify(inputs)).digest('hex');
}
