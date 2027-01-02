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
import { ROAD_SHUFFLE } from '../src/data/roads.js';
import { VISITORS } from '../src/data/visitors.js';
import { WAVES } from '../src/data/waves.js';
import { TUNING } from '../src/data/tuning.js';
import { SPRING_MAPS, SPRING_LEGAL, SPRING_RESTING, THAW_STREAM, CROSSING_PLOT } from '../src/data/spring/layout.js';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { storyCodeHash } from './code-hash.mjs';

// The omens stages 1-8 can see: the table as it was before 3.2.0 added the four role-tilting rules (frozen, so one copy serves every call).
const OMENS_BEFORE_TILT=Object.fromEntries(Object.entries(OMENS).filter(([id])=>!TILT_OMENS.includes(id)));
// 3.3.0 손님: the visitors are in the catalog from the stage they debut in and nothing reads them before stage VISITORS.first, so a stage binds the
// catalog without the species that have not debuted yet and the visitors' table only from stage 6 on: the recorded digests of stages 1-5 stay as they were.
// 3.7.0: the endless forest's own natives (`spring` rows: the 솔숲 swallow and eagle) are never in a story stage's catalog.
const catalogAt=stage=>Object.fromEntries(Object.entries(ENEMIES).filter(([id,row])=>!row.spring && !row.wild && (!VISITORS.species[id] || VISITORS.species[id].from<=stage)));
// 3.6.0 진짜 보급 슬롯: the new slot table, its pity and the capped purse play from stage SLOT.storyFrom on (sim/luck.js slotRule); the stages before
// it open their crates on 3.6.0's table, so they bind the slot as it was (SLOT.tiers then held legacyTiers' weights, and the new keys did not exist)
// and their recorded digests stay as they were. `slot` is SLOT unless a test hands in a changed copy (SLOT is frozen).
const slotBefore=({legacyTiers,firstJackpotBy,cappedPurse,storyFrom,endlessFrom,...rest})=>({...rest,tiers:legacyTiers});
const RULES_BEFORE_SLOT={...rules,SLOT:slotBefore(rules.SLOT)};
export const rulesAt=(stage,slot=rules.SLOT)=>slot===rules.SLOT ? (stage>=slot.storyFrom ? rules : RULES_BEFORE_SLOT)
  : {...rules,SLOT:stage>=slot.storyFrom ? slot : slotBefore(slot)};
// 3.6.0 겨울 황금 두꺼비 (constants.js TOAD): the slick toad plays from story stage TOAD.storyFrom only, so a stage before it binds the rules, the salts
// and the toad's row as they were before the rule (no TOAD, no SALT.kingToad, the toad's counter line before 3.6.0): the recorded digests of
// stages 1-8 stay as they were; stages 9-20 bind the rule.
const { TOAD: _toad, ...RULES_BEFORE_TOAD } = rules, { kingToad: _kingToad, ...SALT_BEFORE_TOAD } = SALT;
const TOAD_ROW_BEFORE = { ...ENEMIES.toad, counter: '달아나기 전에 따라잡아요' };
const toadAt = stage => stage >= rules.TOAD.storyFrom;
const withoutToad=({TOAD:_rule,...rest})=>rest;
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
// `lateData` is LATE and `slot` is SLOT unless a test hands in a changed copy (both are frozen).
export function stageDigest(stage,seed,save,waves,tuning,lateData=LATE,slot=rules.SLOT) {
  const bound=Math.max(stage,AUTHORED_STAGES), lateStage=isLate(stage);
  const inputs={stage,seed,waves:waves.slice(0,bound).map(stageWaves=>stageWaves.map(({tip,...wave})=>wave)),tuning:tuningUpTo(tuning,bound),
    chapter:play(CHAPTERS[stage-1]),map:{...MAP,decor:undefined},burrows:BURROW_GROWTH,
    enemies:toadAt(stage) ? catalogAt(stage) : {...catalogAt(stage),toad:TOAD_ROW_BEFORE},towers:TOWERS,
    rules:toadAt(stage) ? rulesAt(stage,slot) : withoutToad(rulesAt(stage,slot)),perks:PERKS,
    // 3.2: the colour tiers and armour plates (3.1.6), the awakening table (3.1.5) and the surprises (3.1.8) change play too.
    // 3.2.0 눈보라: the four new omens, the twist table and the breather are bound for the late stages only (nothing in stages 1-8 reads them), so
    // the recorded snapshots of stages 1-8 stay as they were.
    tiers:TIERS,lateTiers:LATE_TIERS,plated:PLATED,awaken:{ABILITIES,AWAKEN_AT},
    surprise:{OMENS:lateStage ? OMENS : OMENS_BEFORE_TILT,
      STAGE_OMEN,AFFIX,AFFIXES,AMBUSH,WANTED,SALT:toadAt(stage) ? SALT : SALT_BEFORE_TOAD,...(lateStage && {twist:{STAGE_TWIST,TWIST,TILT,SWARM_KIN}})},
    // 3.1.9: what a leak costs the barn in the late stages (economy.leaks) sets every late barn value and bites table. It is bound for the late
    // stages only, so retuning it leaves the recorded snapshots of stages 1-8 as they were.
    ...(lateStage && {bite:lateData.bite}),
    // 3.3.0 길 섞기: the shuffle of a wave's roads changes play from stage ROAD_SHUFFLE.from on only, so the recorded digests of stages 1-3 stay as they were.
    ...(stage>=ROAD_SHUFFLE.from && {roads:ROAD_SHUFFLE}),
    ...(stage>=VISITORS.first && {visitors:VISITORS}),
    run:save.run,opening:save.checkpoints.wave};
  return createHash('sha256').update(JSON.stringify(inputs)).digest('hex');
}

// 3.8.0 봄숲 (M2-build §3.7 item 4): the 2부 data digest. A spring board file (tools/spring-boards/) and the spring snapshots carry it, and
// stage-check --campaign=spring refuses one whose digest is not the current one (SEQUEL §8, E16). It binds the whole 1부 bundle (2부 stages are
// cut from 1부's waves, tiers and rules), the dealt boards and their written tables, the bytes of 2부's own data files, and the 1부 input code
// hash (src/sim/** and the story data: tools/code-hash.mjs), so any sim or data change asks for fresh boards.
// `node tools/stage-digest.mjs --campaign=spring` prints it.
const SPRING_FILES=['spring','campaigns.js','zones.js','bars.js','gear.js','events.js'];
function springFiles() {
  const root=fileURLToPath(new URL('../src/data/',import.meta.url));
  const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory() ? walk(join(dir,e.name)) : [join(dir,e.name)]);
  return SPRING_FILES.filter(name=>existsSync(join(root,name))).flatMap(name=>statSync(join(root,name)).isDirectory() ? walk(join(root,name)) : [join(root,name)])
    .map(path=>relative(root,path).split('\\').join('/')).sort().map(file=>[file,readFileSync(join(root,file))]);
}
export function springDigest() {
  const hash=createHash('sha256');
  const bundle={chapters:CHAPTERS,waves:WAVES,tuning:TUNING,map:{...MAP,decor:undefined},burrows:BURROW_GROWTH,enemies:ENEMIES,tiers:TIERS,lateTiers:LATE_TIERS,
    plated:PLATED,towers:TOWERS,rules,perks:PERKS,late:LATE,surprise:{OMENS,STAGE_OMEN,STAGE_TWIST,TWIST,TILT,SWARM_KIN,AFFIX,AFFIXES,AMBUSH,WANTED,SALT},
    awaken:{ABILITIES,AWAKEN_AT},roads:ROAD_SHUFFLE,visitors:VISITORS};
  const boards={maps:SPRING_MAPS,legal:SPRING_LEGAL,resting:SPRING_RESTING,stream:THAW_STREAM,crossing:CROSSING_PLOT};
  hash.update(JSON.stringify(bundle)+'\0'+JSON.stringify(boards)+'\0');
  for (const [file,bytes] of springFiles()) { hash.update(file+'\0'+bytes.length+'\0'); hash.update(bytes); }
  hash.update(storyCodeHash().hash);
  return hash.digest('hex');
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if (!process.argv.includes('--campaign=spring')) { console.error('usage: node tools/stage-digest.mjs --campaign=spring'); process.exitCode=1; }
  else console.log('2부 data digest',springDigest(),'('+springFiles().map(([file])=>file).join(', ')+' and the 1부 input code '+storyCodeHash().hash.slice(0,12)+')');
}
