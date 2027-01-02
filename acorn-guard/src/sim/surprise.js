import { ENEMIES, PLATED, flies } from '../data/enemies.js';
import { AFFIX, AMBUSH, SALT, SURPRISE_FROM, WANTED, affixesFor } from '../data/omens.js';
import { enemyHp, groundRoads } from './enemies.js';
import { mix } from './world.js';
import { firstGlobal, lastIndex, waveSpec } from './waves.js';

// 3.1.8 의외성 (docs/CONTENT-3.2.md section 7): the derived part. Everything here is a pure function of (the run's seed, the wave index, a
// salt) and of the wave's own data, drawn with world.js mix(); nothing touches c.rng and nothing is saved, so the forecast, the live wave,
// a retry of it and a reloaded save all agree. The omens (겨울 징조) are read by sim/omen.js.
// 3.8.0: each kind (wanted, ambush, affix) from its campaign stage (c.rules.surprises: 1부 SURPRISE_FROM for all three, 2부 10, 11, 14).
const active=(c,kind)=>c.s.mode==='story' && c.s.chapter>=(c.rules?.surprises[kind] ?? SURPRISE_FROM);

// May this wave be ambushed at all? Never the first wave of a stage or its finale, never a wave with a boss (a leader that visits mid-stage
// counts) or a crunch (the chapter's set pieces), and then the hash says. A wave's data is fixed, so this never depends on the run's luck.
function ambushable(c,index) {
  const local=index-firstGlobal(c), wave=waveSpec(c,index);
  if (!wave || local<1 || local>=lastIndex(c) || wave.crunch || wave.groups.some(g=>ENEMIES[g.enemy].boss)) return false;
  return mix(c.s.run.seed,index,SALT.ambush)<AMBUSH.chance;
}
// Is wave `index` ambushed? Never two in a row: a wave right after an ambush is quiet (the chain reaches back to the stage's second wave).
export function ambushAt(c,index) {
  return active(c,'ambush') && ambushable(c,index) && !ambushAt(c,index-1);
}

// The surprises of the planned crowns of wave `index`: [{affix, wanted}] aligned with `plan` ([[group, spawn], ...]), or null (not a late
// story wave or no crowns). Never two new events in one wave (and none on one body): an ambushed wave has no affix crown and no wanted one;
// in waves 3 and 5 one crown is wanted and no crown of that wave wears an affix; in the other quiet waves about one crown in two wears an
// affix its species may wear, except in the first wave of a stage (nothing new surprises the opening wave).
export function crownTags(c,index,plan) {
  if (!plan?.length || !active(c,'wanted') && !active(c,'affix')) return null;
  const seed=c.s.run.seed, wave=waveSpec(c,index), local=index-firstGlobal(c), quiet=!ambushAt(c,index), affixes=active(c,'affix');
  const wanted=quiet && active(c,'wanted') && WANTED.waves.includes(local+1) ? Math.floor(mix(seed,index,SALT.wanted)*plan.length) : -1;
  return plan.map(([gi,j],k)=>{
    const options=affixesFor(wave.groups[gi]?.enemy), key=(gi*512+j)*7;
    const affix=quiet && affixes && wanted<0 && local>0 && options.length && mix(seed,index,SALT.affix+key)<AFFIX.share ? options[Math.floor(mix(seed,index,SALT.kind+key)*options.length)] : null;
    return {affix,wanted:k===wanted};
  });
}

// The ambush of a wave that has one (startWave), made from the schedule it is about to play: `schedule` is changed in place (the same number
// of bodies, a few of them now leaving the quietest road's burrow in a burst) and the plan comes back for the spawner's telegraph, or null.
//   road   the open ground road with the least scheduled health this wave (ties: the first by id), so the quiet road is the one that bites
//   bodies the wave's staple species (the most scheduled health among ordinary ground bodies, never a runner file, a pack, a guard or an
//          escort), the latest of them, until AMBUSH.hp of the wave's health or AMBUSH.maxCount
//   at     AMBUSH.from..to of the schedule's length (hash), no sooner than AMBUSH.min s; the telegraph comes AMBUSH.warn s before
export function planAmbush(c,index,groups,mod,schedule) {
  if (!ambushAt(c,index)) return null;
  const roads=groundRoads(c).filter(id=>c.mouthIds.has(id)).sort();
  if (!roads.length) return null;
  const price=slot=>enemyHp(c,slot.enemy,slot.path,index,slot.elite,mod,slot.hpScale)*(slot.plated?PLATED.hp:1);
  const byRoad=new Map(), species=new Map();
  let total=0, span=0;
  for (const slot of schedule) {
    if (slot.origin!=='scheduled') continue;
    const hp=price(slot), g=groups[slot.g];
    total+=hp; span=Math.max(span,slot.at);
    byRoad.set(slot.path,(byRoad.get(slot.path)??0)+hp);
    if (slot.horde || slot.elite || slot.plated || slot.enemy==='weasel' || ENEMIES[slot.enemy].boss || flies(slot.enemy) || c.paths.get(slot.path).air ||
        g?.pack || g?.escort) continue;
    const row=species.get(slot.enemy) ?? species.set(slot.enemy,{type:slot.enemy,hp:0,slots:[]}).get(slot.enemy);
    row.hp+=hp; row.slots.push(slot);
  }
  let road=roads[0];
  for (const id of roads) if ((byRoad.get(id)??0)<(byRoad.get(road)??0)) road=id;
  let staple=null;
  for (const row of [...species.values()].sort((a,b)=>a.type<b.type?-1:1)) if (!staple || row.hp>staple.hp) staple=row;
  if (!staple || staple.slots.length<AMBUSH.minCount) return null;
  const budget=AMBUSH.hp*total, taken=[];
  let got=0;
  for (const slot of [...staple.slots].sort((a,b)=>b.at-a.at || b.j-a.j)) {
    if (taken.length>=AMBUSH.maxCount || (got>=budget && taken.length>=AMBUSH.minCount)) break;
    taken.push(slot); got+=price(slot);
  }
  const at=Math.max(AMBUSH.min,span*(AMBUSH.from+(AMBUSH.to-AMBUSH.from)*mix(c.s.run.seed,index,SALT.ambushAt)));
  const gone=new Set(taken);
  let keep=0;
  for (const slot of schedule) if (!gone.has(slot)) schedule[keep++]=slot;
  schedule.length=keep;
  taken.forEach((slot,i)=>schedule.push({...slot,path:road,at:at+i*AMBUSH.gap,origin:'ambush',j:i}));
  return {path:road,at,warnAt:Math.max(0,at-AMBUSH.warn),count:taken.length,enemy:staple.type,warned:false,fired:false};
}
