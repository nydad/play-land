import { createHash } from 'node:crypto';
import { CHAPTERS } from '../src/data/chapters.js';
import { MAP } from '../src/data/map.js';
import { BURROW_GROWTH } from '../src/data/burrows.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWERS } from '../src/data/towers.js';
import * as rules from '../src/data/constants.js';
import { PERKS } from '../src/data/perks.js';

export function stageDigest(stage,seed,save,waves,tuning) {
  const inputs={stage,seed,waves,tuning,
    chapter:CHAPTERS[stage-1],map:MAP,burrows:BURROW_GROWTH,enemies:ENEMIES,towers:TOWERS,rules,perks:PERKS,
    run:save.run,opening:save.checkpoints.wave};
  return createHash('sha256').update(JSON.stringify(inputs)).digest('hex');
}
