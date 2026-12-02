import { createHash } from 'node:crypto';
import { CHAPTERS } from '../src/data/chapters.js';
import { MAP } from '../src/data/map.js';
import { BURROW_GROWTH } from '../src/data/burrows.js';
import { ENEMIES, TIERS, LATE_TIERS, PLATED } from '../src/data/enemies.js';
import { TOWERS } from '../src/data/towers.js';
import * as rules from '../src/data/constants.js';
import { PERKS } from '../src/data/perks.js';
import { AUTHORED_STAGES, LATE, isLate } from '../src/data/late.js';
import { OMENS, STAGE_OMEN, STAGE_TWIST, TWIST, TILT, SWARM_KIN, TILT_OMENS, AFFIX, AFFIXES, AMBUSH, WANTED, SALT } from '../src/data/omens.js';
import { ABILITIES, AWAKEN_AT } from '../src/data/abilities.js';

// The omens stages 1-8 can see: the table as it was before 3.2.0 added the four role-tilting rules (frozen, so one copy serves every call).
const OMENS_BEFORE_TILT=Object.fromEntries(Object.entries(OMENS).filter(([id])=>!TILT_OMENS.includes(id)));
// Only what changes play is bound: stage copy (intro, clear, tour, act title) and the forest props are presentation.
const play=({intro,clear,name,tour,act,actTitle,...rest})=>rest;
// A stage's inputs are the stages up to it (never the later ones), and at least the eight authored stages: adding the late
// stages 9-20 (3.0.9) left every recorded digest of stages 1-8 as it was.
const perStage=['countMul','intervalMul','tempo','coinMul','chapterHpMul','bossHpMul','returnBossHp','returnBossSpeed','speedMul','ultCost'];
export function tuningUpTo(tuning,count) {
  const out={...tuning};
  for (const key of perStage) if (Array.isArray(out[key])) out[key]=out[key].slice(0,count);
  if (out.finaleHpByBoss) out.finaleHpByBoss=Object.fromEntries(Object.entries(out.finaleHpByBoss).filter(([stage])=>stage<=count));
  return out;
}
// `lateData` is LATE unless a test hands in a changed copy (LATE is frozen).
export function stageDigest(stage,seed,save,waves,tuning,lateData=LATE) {
  const bound=Math.max(stage,AUTHORED_STAGES), lateStage=isLate(stage);
  const inputs={stage,seed,waves:waves.slice(0,bound).map(stageWaves=>stageWaves.map(({tip,...wave})=>wave)),tuning:tuningUpTo(tuning,bound),
    chapter:play(CHAPTERS[stage-1]),map:{...MAP,decor:undefined},burrows:BURROW_GROWTH,enemies:ENEMIES,towers:TOWERS,rules,perks:PERKS,
    // 3.2: the colour tiers and armour plates (3.1.6), the awakening table (3.1.5) and the surprises (3.1.8) change play too.
    // 3.2.0 눈보라: the four new omens, the twist table and the breather are bound for the late stages only (nothing in stages 1-8 reads them), so
    // the recorded snapshots of stages 1-8 stay as they were.
    tiers:TIERS,lateTiers:LATE_TIERS,plated:PLATED,awaken:{ABILITIES,AWAKEN_AT},
    surprise:{OMENS:lateStage ? OMENS : OMENS_BEFORE_TILT,
      STAGE_OMEN,AFFIX,AFFIXES,AMBUSH,WANTED,SALT,...(lateStage && {twist:{STAGE_TWIST,TWIST,TILT,SWARM_KIN}})},
    // 3.1.9: what a leak costs the barn in the late stages (economy.leaks) sets every late barn value and bites table. It is bound for the late
    // stages only, so retuning it leaves the recorded snapshots of stages 1-8 as they were.
    ...(lateStage && {bite:lateData.bite}),
    run:save.run,opening:save.checkpoints.wave};
  return createHash('sha256').update(JSON.stringify(inputs)).digest('hex');
}
