import { ENEMIES, FODDER, TRANSFORMS, flies, platedCount, platedWeight, isPlated, crownable } from '../data/enemies.js';
import { validFrontShare } from '../data/waves.js';
import { BURROW_GROWTH, grownAt, growthEscorts } from '../data/burrows.js';
import { TOWER_ORDER } from '../data/towers.js';
import { DT, ENDLESS, WAVE, COIN, PERK_RULE, DIFFICULTY } from '../data/constants.js';
import { endlessStage } from '../data/late.js';
import { SWARM_KIN } from '../data/omens.js';
import { omenFx, countdownBefore, breatherBefore } from './omen.js';
import { spawn, releaseReinforcements, waveHp, enemyHp } from './enemies.js';
import { clearBonus, vacuum } from './economy.js';
import { MAX_COUNTER, addMoney, earnMoney, dec, random, clone, startPoint } from './world.js';
import { auras, towerMemory } from './towers.js';
import { finishCast, refillTraps } from './combat.js';
import { resetAbilities } from './awaken.js';
import { levels, grantSupply, grantGift, supplyOpening, stageFor } from './perks.js';
import { threatsOf } from './roles.js';
import { crownTags, planAmbush } from './surprise.js';
import { shuffledWave } from './roads.js';
import { playGroups, visitStart } from './visitors.js';
import { yearStart } from './year.js';
import { startEvent, eventWave } from './events.js';
import { growing, forestWave, forestShaped, forestGroups, applyForest, resetForest, shiftForest, pendingShift, holdForest, boardAt, springBoard, springGroups, springAhead } from './forest.js';
import { strengthOf } from '../data/campaigns.js';
import { digSpot } from './guests.js';
import { forestAhead } from '../data/endless-forest.js';
import { isSeat, lapLineup, seated, withMasters } from '../data/endless-leaders.js';
import { STORY_ADAPT } from '../data/story-adapt.js';
import { escorts, hordesStart, hordesReset, hordesTick, hordeSpawned } from './horde.js';
import { dustSchedule, dustReset } from './dust.js';
import { handsReset } from './hands.js';
import { combineReset } from './combine.js';
import { finaleDone, finaleReset } from './finale.js';
import { callPrize, clearWaits, feelReset, leaderEnd, openingTime, retryWaits, shopHeld } from './feel.js';
import { wildReset, wildStart } from './wild/index.js';

const POOL=['mouse','weasel','ant','snail','raccoon','mole','crow','caterpillar','beetle','hedgehog','ladybug','glider'];
// v2 endless: wave k replays the corresponding wave in the story cycle with its own chapter's counts and spacing
// (so the forest ramps up like the story instead of opening with late animals); every lap brings
// ENDLESS.lapCount more animals (capped at maxLaps) on top of the endless HP growth and boss growth.
function endlessSpec(c,k) {
  // A one-chapter test forest has no story arc to replay; it keeps the random endless mix.
  // Only the authored stages replay: stages 9-20 are not part of the endless cycle (late.js).
  const stages=endlessStage(c.data.CHAPTERS.length), chapters=c.data.WAVES.slice(0,stages), story=chapters.flat();
  if (chapters.length<2 || !story.length) return randomSpec(c,k);
  const lap=Math.floor((k-1)/story.length);
  let local=(k-1)%story.length, ch=0;
  while (ch<chapters.length-1 && local>=chapters[ch].length) local-=chapters[ch++].length;
  const t=c.data.TUNING, last=stages-1;
  const count=(t.countMul[ch]??1)/(t.countMul[last]??1)*(1+ENDLESS.lapCount*Math.min(lap,ENDLESS.maxLaps));
  const gap=(t.intervalMul?.[ch]??1)/(t.intervalMul?.[last]??1);
  const wave=chapters[ch][local];
  // Endless keeps the story file density and all four grown mouths between laps.
  let groups=wave.groups.filter(g=>!g.escort);
  // 3.4.0 자라는 끝없는 숲: from wave 25 the files walk the forest's current burrows, some spill onto the new roads, and only the roads that carry a
  // file (or open this wave) send escorts (sim/forest.js). Waves 1-24 are 3.3.0's.
  if (forestShaped(c,ENDLESS.offset+k)) groups=forestGroups(c,k,groups,local,last+1);
  else groups.push(...growthEscorts(last+1,local).filter(g=>c.mouthIds.has(g.path)));
  // A crowned pack keeps its authored count, like a boss (v2.1). 3.6.0 겨울 대장 넷이 숲으로: from the second lap a seat of the replay may go to a
  // winter leader, with the seat's health and bounty (data/endless-leaders.js); the lap's lineup is a function of the lap alone.
  // 3.7.0 숲의 우두머리: and a built zone's master takes the seats inside the zone that it may (data/endless-leaders.js withMasters).
  const seats=seatsOf(c.data.WAVES,stages), lineup=withMasters(lapLineup(seats.species,lap),seats.species,lap,n=>lap*story.length+seats.first.findLastIndex(f=>f<=n)+1);
  let seat=seats.first[(k-1)%story.length];
  const spec={groups:groups.map(g=>ENEMIES[g.enemy].boss ? (isSeat(g.enemy) ? seated(g,lineup[seat++],lap) : {...g}) : g.pack ? {...g} :
    {...g,count:Math.max(1,Math.round(g.count*count)),interval:g.interval*gap}),...(wave.crunch && {crunch:wave.crunch})};
  // 3.5.0: a forest-shaped wave's own list is known to scheduledGroups by this mark (it brings its visitor squad, sim/visitors.js).
  if (forestShaped(c,ENDLESS.offset+k)) FOREST_SPECS.set(spec.groups,{spec,index:ENDLESS.offset+k});
  return spec;
}
// 3.5.0 the endless forest's wave specs by their groups list: endlessSpec makes a new spec on every call, so scheduledGroups knows the wave's own list
// (startWave's, the damage forecast's) from a caller's copy by this, as it knows a story wave's by identity.
const FOREST_SPECS=new WeakMap();
// 3.6.0 the leader seats of the replayed cycle (the first `stages` stages of a wave table; data/endless-leaders.js): `species`, every seat's leader in
// order, and `first`, the first seat of each wave of the cycle. A wave's seats are its own (not escort) leader groups but a kept one (the bear), in
// their order, which forestGroups and the escorts keep. Cached by the wave table.
const SEATS=new WeakMap();
export function seatsOf(waves,stages) {
  let row=SEATS.get(waves);
  if (row?.stages!==stages) {
    const species=[], first=[];
    for (const wave of waves.slice(0,stages).flat()) {
      first.push(species.length);
      for (const g of wave.groups) if (!g.escort && isSeat(g.enemy)) species.push(g.enemy);
    }
    SEATS.set(waves,row={stages,species,first});
  }
  return row;
}
function randomSpec(c,k) {
  // Previewing a future wave never advances the gameplay RNG.
  const stream={rng:(c.s.run.seed ^ Math.imul(k,0x9e3779b1))>>>0};
  const air=c.data.MAP.paths.filter(p=>p.air), ground=c.data.MAP.paths.filter(p=>!p.air);
  const groups=[], difficulty=Math.min(150,k), n=Math.min(12,3+Math.floor(k/4));
  function route(enemy) {
    const paths=(enemy==='crow'||enemy==='crowking'||enemy==='owl')&&air.length?air:ground;
    return paths[Math.floor(random(stream)*paths.length)].id;
  }
  if (k%ENDLESS.bossEvery===0) {
    const enemy=ENDLESS.bosses[(k/ENDLESS.bossEvery-1)%ENDLESS.bosses.length];
    groups.push({enemy,count:1,interval:1,delay:0,path:route(enemy),elite:false});
  }
  const weights=POOL.map((_,i)=>1+difficulty*(i+1)/70);
  for (let i=0;i<n;i++) {
    let roll=random(stream)*weights.reduce((a,b)=>a+b,0), index=0;
    while (index+1<POOL.length && (roll-=weights[index])>=0) index++;
    const enemy=POOL[index];
    groups.push({enemy,count:Math.round(4+difficulty*0.48+random(stream)*7),delay:i*4,interval:enemy==='ant'?0.15:0.7+random(stream),
      path:route(enemy),elite:random(stream)<Math.min(0.55,k/140)});
  }
  return {groups};
}
// How many waves a stage plays, and the index of the last one, its finale (the fixtures' stages may have just one wave).
export const waveCount=(c,chapter=c.s.chapter)=>c.data.WAVES[chapter-1].length;
export const lastIndex=(c,chapter=c.s.chapter)=>waveCount(c,chapter)-1;
export function firstGlobal(c) {
  if (c.s.mode==='endless') return ENDLESS.offset+1;
  let first=1;
  for (let i=1;i<c.s.chapter;i++) first+=waveCount(c,i);
  return first;
}
// A wave as it is played. 3.3.0 길 섞기: a story wave of stage 4 on may leave its burrows in another order than the authored table (sim/roads.js,
// derived from the run's seed and the wave's index), so spawning, the forecast, the damage forecast, the surge lane, the ambush and the
// minimap all read the roads from here. The groups keep their order and indexes; only their `path` can differ.
export function waveSpec(c,index) {
  if (c.s.mode==='endless') return endlessSpec(c,index-ENDLESS.offset);
  const local=index-firstGlobal(c);
  const wave=shuffledWave(c,c.data.WAVES[c.s.chapter-1][local],{chapter:c.s.chapter,seed:c.s.run?.seed,index,local});
  // 3.8.0 봄숲: the slots of 2부's wave data walk the stage's dealt heads (the same object for the same wave: springGroups is memoised). 4.0.0: the
  // heads of the wave's own board (after the burrow moves before it).
  return c.rules?.deal ? springGroups(c,c.s.chapter,wave,local+1) : wave;
}
// The groups a board is advised from (a tower's fit, an upgrade's need): the waves on the field and the one the forecast shows come as they will be
// played, the rest of the stage as authored (a later wave's roads are not told yet, and the advice is not to know them).
export function plannedGroups(c,index) {
  const w=c.s.wave;
  return index<=(w.next??w.latest) ? waveSpec(c,index).groups : c.data.WAVES[c.s.chapter-1][index-firstGlobal(c)].groups;
}
// A chapter's crunch (v2.1) is a set piece: like a boss wave it never rolls a modifier.
function rollModifier(c,wave) {
  const w=c.s.wave, groups=wave.groups;
  if (c.s.chapter<2 || w.mod || wave.crunch || groups.some(g=>ENEMIES[g.enemy].boss)) return null;
  // 3.8.0: the late mods follow the strength stage (2부 stage 3 plays 1부 stage 4's windows: M2-build §2.1); 1부 and endless read the stage itself.
  const late=strengthOf(c.s)>=WAVE.surgeFrom, pool=late?WAVE.lateMods:WAVE.mods;
  if (!(random(c)<(late?WAVE.lateModChance:WAVE.modChance))) return null;
  const mod=pool[Math.floor(random(c)*pool.length)];
  // A surge needs two ground lanes to pile onto one of them.
  return mod==='surge' && groundLanes(c,groups).length<2 ? null : mod;
}
const groundLanes=(c,groups)=>[...new Set(groups.filter(g=>!ENEMIES[g.enemy].boss && !c.paths.get(g.path)?.air)
  .map(g=>g.path))].sort();
// The surge lane of wave `index` (v2): fixed by the run seed and the wave, so the preview, the wave,
// a retry and a reloaded save agree without storing it.
export function surgeLane(c,index,groups,seed=c.s.run.seed) {
  const lanes=groundLanes(c,groups);
  // Route a story surge to a mouth with a file that can actually grow.
  // Keep the seed's announced lane (and saved crown slots) when growth adds escorts to another mouth.
  const crowds=lanes.filter(id=>groups.some(g=>g.path===id && !g.escort && surgeFodder(g)));
  // 3.4.0: the grown endless forest (wave FOREST.from on) piles a surge onto a crowd like the story does, never onto a new road's scouts alone;
  // before it, endless keeps every ground lane (3.3.0's draws).
  const eligible=(c.s.mode==='endless' && !forestShaped(c,index)) || !crowds.length ? lanes : crowds;
  if (!lanes.length) return null;
  let n=((seed>>>0)^Math.imul(index>>>0,0x9e3779b1))>>>0;
  n=(Math.imul(n,1664525)+1013904223)>>>0; n=(Math.imul(n^(n>>>15),2246822519))>>>0;
  return eligible[n%eligible.length];
}
const surgeFodder=g=>!g.elite && FODDER.includes(g.enemy);
// Expanded spawn count of a group (bosses and crowned packs keep their authored count). `lane` is the surge lane.
export function groupCount(c,g,mod,chapter=c.s.chapter,lane=null) {
  if (ENEMIES[g.enemy].boss || g.pack || g.guard || g.horde || g.solo) return g.count;
  let mul=mod==='swarm'?1.5:1;
  if (mod==='surge' && lane && (c.s?.mode==='endless' || surgeFodder(g)) && !c.paths.get(g.path)?.air) mul=g.path===lane?WAVE.surgeMul:WAVE.surgeRest;
  return Math.max(1,Math.round(g.count*c.data.TUNING.countMul[chapter-1]*mul));
}
function groupInterval(c,g) {
  if (g.horde) return g.interval;   // 6.0.0: a horde's numbers are literal (data/v6/waves.js)
  const stage=c.s.chapter-1, tuning=c.data.TUNING;
  return Math.max(g.interval*(tuning.intervalMul?.[stage]??1)*(tuning.tempo?.[stage]??1),g.minInterval??0);
}
// Story waves from champFrom on that are ordinary (no lesson, no boss) or a lesson that authors
// `champions` may bring crowned champions (§20.6 with D5/D6).
// 3.8.0: 2부 crowns from a stage (c.rules.champ.stage, 6), not a global wave; validation passes the checkpoint's stage.
export function championWave(c,index,wave,mode=c.s.mode,chapter=c?.s.chapter) {
  return mode==='story' && !!wave && (c?.rules?.champ.stage ? chapter>=c.rules.champ.stage : index>=WAVE.champFrom) &&
    (wave.tip===undefined || wave.champions!==undefined) && !wave.groups.some(g=>ENEMIES[g.enemy].boss);
}
export const championEligible=g=>!g.elite && !g.horde && crownable(g.enemy);
// Price the expanded schedule with the same enemy health as a live spawn.
export function roadHealth(c,index,groups,mod=null,lane=null) {
  const totals={};
  for (const g of groups) {
    if (!ENEMIES[g.enemy]) continue;
    const count=groupCount(c,g,mod,c.s.chapter,lane);
    const into=TRANSFORMS[g.enemy];
    const hp=enemyHp(c,g.enemy,g.path,index,g.elite,mod,g.hpScale)+
      (into ? ENEMIES[g.enemy].ability.children*enemyHp(c,into,g.path,index,false,mod) : 0);
    // v3.1.6: the plated bodies of a file carry PLATED.hp times the health.
    totals[g.path]=(totals[g.path]??0)+platedWeight(g,count)*hp;
  }
  return totals;
}
function crownBudget(c,index,wave,mod,lane) {
  const hp=roadHealth(c,index,wave.groups,mod,lane);
  const firstRoad=id=>id==='N' || id==='W';
  let first=(hp.N??0)+(hp.W??0), total=Object.values(hp).reduce((n,v)=>n+v,0);
  const extra=wave.groups.map(g=>championEligible(g) ?
    enemyHp(c,g.enemy,g.path,index,true,mod,g.hpScale)-enemyHp(c,g.enemy,g.path,index,false,mod,g.hpScale) : 0);
  return ([gi])=>{
    const next=first+(firstRoad(wave.groups[gi].path) ? extra[gi] : 0);
    if (!validFrontShare(next/(total+extra[gi]),wave.firstHeavy)) return false;
    first=next; total+=extra[gi]; return true;
  };
}
// The plan names spawn slots after count expansion: [[groupIndex, spawnIndex], ...] in slot order.
function planChampions(c,index,wave,mod) {
  if (!championWave(c,index,wave)) return [];
  const lane=mod==='surge'?surgeLane(c,index,wave.groups):null;
  let count=wave.champions;
  if (count===undefined) {
    const ch=Math.min(WAVE.champChance.length,c.s.chapter)-1;
    count=random(c)<WAVE.champChance[ch] ? (random(c)<WAVE.champTwo[ch] ? 2 : 1) : 0;
  }
  const slots=[];
  wave.groups.forEach((g,i)=>{ if (championEligible(g)) for (let j=0;j<groupCount(c,g,mod,c.s.chapter,lane);j++) slots.push([i,j]); });
  const plan=[];
  const admit=count && wave.firstHeavy!==undefined ? crownBudget(c,index,wave,mod,lane) : null;
  for (let k=0;k<Math.min(count,WAVE.maxChamps) && slots.length;k++) {
    let i=Math.floor(random(c)*slots.length);
    if (admit && !admit(slots[i])) {
      i=slots.findIndex(admit);
      if (i<0) break;
    }
    plan.push(slots.splice(i,1)[0]);
  }
  return plan.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
}
export function preview(c) {
  const w=c.s.wave; w.preview=[];
  // 3.4.0: the forest's next change within FOREST.warnAhead waves (the forecast's chip, the dig cue, the minimap ring), for display only: never saved.
  if (growing(c)) w.forestNext=w.next===null ? null : forestAhead(c.s.run.seed,forestWave(w.next));
  // 4.0.0 풍차 언덕: a 2부 burrow move, the wave before it (forest.js springAhead).
  else if (c.rules?.deal) w.forestNext=springAhead(c);
  if (w.next===null) { w.nextMod=null; w.nextChampions=[]; w.nextSurge=null; return; }
  const wave=waveSpec(c,w.next);
  // undefined means this wave has never been previewed. null/[] is a saved, ordinary wave.
  if (w.nextMod===undefined) w.nextMod=rollModifier(c,wave);
  if (w.nextChampions===undefined) w.nextChampions=planChampions(c,w.next,wave,w.nextMod);
  w.nextSurge=w.nextMod==='surge'?surgeLane(c,w.next,wave.groups):null;
  // 3.3.0: the roads and faces of the forecast come from the groups the wave will play, its visitor squad included (sim/visitors.js).
  const {groups}=playGroups(c,w.next,wave,w.nextMod,w.nextSurge);
  const paths=new Map();
  groups.forEach((g,i)=>{
    let row=paths.get(g.path);
    if (!row) {
      // crunch (v2.1): the chapter's mid-chapter set piece, 'pack' (a crowned pack) or 'pincer' (two roads at once).
      row={pathId:g.path,air:c.paths.get(g.path).air,enemies:[],traits:[],threats:[],champions:0,mod:w.nextMod,
        surge:w.nextSurge===g.path,crunch:wave.crunch ?? null,...(wave.swapped?.includes(g.path) && {moved:true})};
      // 6.0.0 how many animals come down this road, for a new run's forecast to say: display only, so it is not enumerable (never saved or compared).
      if (c.v6) Object.defineProperty(row,'count',{value:0,writable:true});
      paths.set(g.path,row); w.preview.push(row);
    }
    if (!row.enemies.includes(g.enemy)) row.enemies.push(g.enemy);
    if (c.v6) row.count+=groupCount(c,g,w.nextMod,c.s.chapter,w.nextSurge);
    // 6.0.0: a mass that comes down this road (`horde` {enemy, count, at}), and a road of a two-threat wave (`twin`).
    if (g.horde) (row.hordes??=[]).push({enemy:g.enemy,count:g.count,at:g.delay,...(g.trick && {trick:g.trick,...(g.skin && {skin:g.skin})})});
    if (g.twin) row.twin=true;
    // 3.3.0 손님: the squad's species and how many of them come down this road, set only on the road that has them. 3.5.0 오소리: and where a
    // badger squad will dig (guests.digSpot {d,x,z}, on the board of the wave: the 삽 pin of the field, the minimap and the forecast).
    if (g.visitor) (row.squads??=[]).push({enemy:g.enemy,count:g.count,...(g.enemy==='badger' && {dig:digSpot(boardAt(c,forestWave(w.next)),g.path)})});
    if (g.escort) (row.escorts??=[]).push({enemy:g.enemy,count:groupCount(c,g,w.nextMod,c.s.chapter,w.nextSurge),...(g.guard && {guard:true})});
    // v3.1.6 갑옷 변종: how many of each species wear armour on this road ("갑옷 6" in the forecast), set only when there are some.
    // A crowned champion is never plated, so its slot does not count.
    if (g.plated) {
      const count=groupCount(c,g,w.nextMod,c.s.chapter,w.nextSurge), plated=platedCount(g,count);
      let n=plated;
      for (const [gi,j] of w.nextChampions) if (gi===i && isPlated(j,count,plated)) n--;
      if (n>0) { const by=row.plated??={}; by[g.enemy]=(by[g.enemy]??0)+n; }
    }
    for (const trait of ENEMIES[g.enemy].traits) if (!row.traits.includes(trait)) row.traits.push(trait);
    if (flies(g.enemy) && !row.traits.includes('flying')) row.traits.push('flying');
    // Every animal of a crowned pack wears a crown, and the road's row shows them.
    const crowned=w.nextChampions.filter(([group])=>group===i).length+(g.pack || g.guard ? g.count : 0);
    row.champions+=crowned;
    for (const tag of threatsOf({type:g.enemy,elite:g.elite || crowned>0})) if (!row.threats.includes(tag)) row.threats.push(tag);
  });
  // 3.2.0 눈보라: a rule that tilts a class (철갑 눈 the armoured, 떼 지은 밤 the swarm) names that class as the road's threat, so the
  // forecast's chips (and the counters they list) answer the rules of the wave that is coming, the twist included from wave 4.
  const fx=omenFx(c,w.next);
  if (fx?.armorBy?.armored || fx?.hpBy?.swarm>1) for (const row of w.preview) {
    if (fx.armorBy?.armored && !row.threats.includes('armored') && (row.plated || row.enemies.some(id=>ENEMIES[id].armor>0))) row.threats.push('armored');
    if (fx.hpBy?.swarm>1 && !row.threats.includes('swarm') && row.enemies.some(id=>SWARM_KIN.includes(id))) row.threats.push('swarm');
  }
  // v3.1.8 정예 특성 and 현상수배: the crowns of a late wave that wear an affix (`affixes`, ids in plan order) or the gold ring (`wanted`) say so on their
  // road's row, set only when there are some. The ambush is not here: it is the surprise, and the spawner telegraphs it.
  const tags=crownTags(c,w.next,w.nextChampions);
  if (tags) w.nextChampions.forEach(([gi],k)=>{
    const row=paths.get(groups[gi].path);
    if (tags[k].affix) (row.affixes??=[]).push(tags[k].affix);
    if (tags[k].wanted) row.wanted=true;
  });
}
export function earlyBonus(w,seconds) {
  return Math.floor(seconds*(COIN.callBase+COIN.callStep*Math.min(w.next,ENDLESS.maxRewardIndex))+1e-9);
}
export function callState(c) {
  const s=c.s,w=s.wave;
  w.canCall=w.next!==null && (s.phase==='build'||((s.phase==='wave'||s.phase==='countdown') && (w.nextIn!==null || (!!c.v6 && retryWaits(c)))));
  if (!w.canCall) { w.callField=w.callBonus=0; return; }
  // v2 risk and reward: animals still on the road make an early call an overlap, which pays more.
  let field=0;
  for (let i=0;i<s.enemies.length;i++) if (s.enemies[i].hp>0 && s.enemies[i].type!=='toad') field++;
  w.callField=field;
  // (6.0.0 손보는 시간: the seconds added for changing the board pay nothing.)
  const base=earlyBonus(w,(s.phase==='build' ? c.v6 && s.mode==='story' ? Math.min(s.phaseT,c.data.CHAPTERS[s.chapter-1].buildTime??WAVE.build) : s.phaseT : w.nextIn)+c.skippedCountdown);
  w.callBonus=c.waveStart?.bonus ?? Math.floor(base*(field ? COIN.overlapMul : 1));
}
export function chapterStats() { return { kills:0,leaks:0,collected:0,dmgDealt:0,picks:[],mvp:null }; }
export function nextChapter(c) {
  c.s.chapter++;
  chapter(c,false);
}
// 6.0.0 what the four features of docs/V6.md section 12 keep for a wave: gone at a restore, a stage's start and a wave that starts on an empty field (a wave
// called early joins the one that runs, and its crowds, its hold and its gift go on).
export function featuresReset(c) { dustReset(c); handsReset(c); combineReset(c); feelReset(c); finaleReset(c); wildReset(c); }
export function resetBurrows(c) {
  const s=c.s, bosses=s.mode==='story' ? c.data.WAVES[s.chapter-1].at(-1).groups.filter(g=>ENEMIES[g.enemy].boss) : [];
  c.reservedBosses=bosses.length>1 ? bosses.reduce((sum,g)=>sum+g.count,0) : 0;
  c.burrowTick=0;
  c.runnerRelease=new Map();
  c.reinforcementRelease=new Map();
}
export function chapter(c,initial,nextMod,nextChampions) {
  const s=c.s,ch=c.data.CHAPTERS[s.chapter-1],endless=s.mode==='endless';
  const gift=initial?0:Math.round((ch.gift??0)*(c.v6?.curve.giftSpread?.[0] ?? 1));
  if (!initial) {
    c.killWindow.length=0; c.lastMultiKillTick=null;
    s.stats.chapterStats=chapterStats(); addMoney(s, gift); s.barn.hp=s.barn.maxHp; s.barn.hitT=null;
    s.perks.rerolls=PERK_RULE.rerolls; s.projectiles.length=s.crates.length=s.coins.length=s.enemies.length=s.bosses.length=s.pools.length=s.logs.length=s.traps.length=0;
    c.waveById.clear(); c.enemyById.clear(); c.grid.clear(); c.toads.length=0; finishCast(c);
    for (const t of s.towers) {
      t.stunned=t.disabled=t.wakeDwell=t.straw=0; t.beams.length=0; t.targetId=null; // 3.4.0 straw: every scarecrow stands
      Object.assign(towerMemory(c,t),{chapterDamage:0,chapterKills:0});
    }
    auras(c);
    // v2: the hero steps to the barn door facing the new road (as a reload does), so the chapter gift
    // does not drain into whatever pad the last chapter ended on.
    const [hx,hz]=startPoint(c);
    Object.assign(s.hero,{x:hx,z:hz,speed:0,moving:false,padPlotId:null,padDwell:0,armT:0,swapTowerId:undefined,soldHere:undefined});
  }
  resetBurrows(c); hordesReset(c); if (c.v6) featuresReset(c);
  c.chapterTick=c.tick;
  c.skippedCountdown=0;
  s.unlocked=endless?[...TOWER_ORDER]:[...new Set([...s.unlocked,...ch.unlock])];
  c.forestHoldAt=null;
  // 3.4.0: the endless forest opens on its first layout (the four story burrows and sites, the story ground); its clearings wait for their waves.
  if (endless && growing(c)) resetForest(c,1);
  else {
    // 3.8.0 봄숲: a 2부 stage opens its dealt heads (a replacement, not a union: a road's head can move between stages). 4.0.0: its first board.
    c.springWave=1;
    s.openPaths=endless?c.data.MAP.paths.map(p=>p.id):c.rules?.deal ? [...springBoard(c,s.chapter).openPaths] :
      [...new Set([...s.openPaths,...ch.newPaths])];
    for (const p of s.plots) p.open=endless||p.chapter<=s.chapter;
  }
  // 3.8.0: the waited-for stage has opened (a later update built it): the run waits no more.
  if (s.run.waitFor && s.chapter>=s.run.waitFor) delete s.run.waitFor;
  s.wave={latest:initial?0:firstGlobal(c)-1,latestIndex:-1,total:endless?null:waveCount(c),next:firstGlobal(c),
    mod:null,surge:null,nextMod,nextChampions,nextSurge:null,nextIn:null,running:[],canCall:false,callBonus:0,preview:[],hpMul:1};
  preview(c); c.phase('chapterIntro',WAVE.intro);
  // 3.2.0 겨울 보급: a late stage's opening hands out its free card pick before the opening checkpoint is taken (perks.grantSupply).
  if (!initial) grantSupply(c);
  // 3.8.0: a 2부 stage names its new slots' dealt heads, so the view's road reveal and camera tour go to the real road.
  const heads=c.rules?.deal ? springBoard(c,s.chapter).heads : null;
  c.emit('chapterStart',{chapter:s.chapter,newPaths:endless?[...s.openPaths]:heads ? ch.newPaths.map(slot=>heads[slot] ?? slot) : [...ch.newPaths],
    unlocked:endless?[...s.unlocked]:[...ch.unlock],gift});
  if (!initial || !c.cp.wave) c.checkpoint(s.wave.next);
  if (initial && !endless && s.chapter===1) startWave(c,false,true);
}
export function finishIntro(c) {
  const s=c.s;
  if (s.wave.latestIndex>=0) c.phase(s.wave.running.length?'wave':'countdown');
  else {
    const own=s.mode==='endless'?ENDLESS.buildTime:(c.data.CHAPTERS[s.chapter-1].buildTime??WAVE.build), duration=c.v6 ? openingTime(c,s.chapter,s.mode,own) : own;
    c.phase('build',duration); s.wave.nextIn=s.phaseT;
  }
  // A restored clear can carry a card into the briefing. Give control back on confirm
  // and keep that pick for the first break in the fighting.
  // The winter supply is the stage's own opening, so it is not held back to the first break in the fighting (perks.supplyOpening).
  c.deferOpeningOffer=c.holdIntro && s.perks.pending>0 && !supplyOpening(c);
  if (s.perks.pending && !c.deferOpeningOffer) levels(c);
  callState(c);
}
// Both purchasing advice and the live spawner expand the same groups, timing floors and crowns.
// 3.3.0 the visitor squad (sim/visitors.js) joins here: a wave's own groups come back with their share of the squad's health given up (hpScale) and the squad
// as the last group, and its bodies are the schedule's last slots (origin 'visitor'). `groups` comes back too (the live wave, the forecast and the damage
// price all read the groups the schedule was made from: slot.g is an index into it). Only the wave's own authored list is dressed: a caller that hands in
// groups of its own (a test's, a copy) gets its schedule as it was. 3.5.0: an endless forest wave's own list (waveSpec from wave 25) is dressed too.
const WAVES_OF=c=>c.data.WAVES;
export function scheduledGroups(c,authored,local,mod,lane,plan) {
  const s=c.s, index=firstGlobal(c)+local;
  // 3.3.0 the wave as played (길 섞기 may have moved its roads: waveSpec is cached per wave, so its groups keep their identity) or as authored.
  const own=s.mode==='endless' ? null : c.data.WAVES?.[s.chapter-1]?.[local];
  const played=own && c.data.WAVES===WAVES_OF(c) ? waveSpec(c,index) : null;
  // 3.5.0: and an endless forest wave from FOREST.from on, by its mark (endlessSpec).
  const forest=s.mode==='endless' ? FOREST_SPECS.get(authored) : null;
  const spec=forest?.index===index ? forest.spec : played?.groups===authored ? played : own?.groups===authored ? own : null;
  const {groups,visit}=spec ? playGroups(c,index,spec,mod,lane) : {groups:authored,visit:null};
  // v2.1 tempo: the whole schedule (group delays and gaps) plays `tempo` times as long (< 1: brisker waves).
  const tempo=c.data.TUNING.tempo?.[s.chapter-1] ?? 1;
  const schedule=[];
  const staggered=s.mode==='story' && local===lastIndex(c) && groups.filter(g=>ENEMIES[g.enemy].boss).length>1;
  const boss=groups.some(g=>ENEMIES[g.enemy].boss);
  groups.forEach((g,gi)=>{
    if (g.visitor) return;
    const count=groupCount(c,g,mod,s.chapter,lane);
    // minInterval keeps fast runners apart however densely the chapter packs its columns.
    const gap=groupInterval(c,g);
    const startAt=(staggered && ENEMIES[g.enemy].boss) || g.horde || g.lead ? g.delay : g.delay*tempo;
    const plated=platedCount(g,count);
    // 3.6.0: a winter leader in an endless seat carries the seat's species (data/endless-leaders.js), for its bounty.
    for (let i=0;i<count;i++) schedule.push({enemy:g.enemy,path:g.path,elite:!!g.elite,at:startAt+i*gap,
      origin:'scheduled',hpScale:g.hpScale,armor:g.armor,pace:g.pace,plated:isPlated(i,count,plated),g:gi,j:i,...(g.seat && {seat:g.seat}),...(g.horde && {horde:true})});
  });
  if (c.v6) dustSchedule(c,groups,schedule,local,mod,lane);
  // Champions follow the saved plan (chosen after count expansion at preview), so retries match. v3.1.8: a late wave's crowns may wear an
  // affix or the 현상수배 ring (derived from the seed and the plan, surprise.js); the slot carries them only when set.
  const tags=crownTags(c,index,plan);
  plan.forEach(([gi,j],k)=>{
    const slot=schedule.find(x=>x.g===gi && x.j===j);
    if (!slot) return;
    slot.elite=true; slot.plated=false;
    if (tags?.[k].affix) slot.affix=tags[k].affix;
    if (tags?.[k].wanted) slot.wanted=true;
  });
  if (visit) {
    let span=0;
    for (const slot of schedule) span=Math.max(span,slot.at);
    const at=visitStart(visit,span,boss), gi=groups.length-1;
    for (let i=0;i<visit.count;i++) schedule.push({enemy:visit.enemy,path:visit.path,elite:false,at:at+i*visit.interval,origin:'visitor',hpScale:1,plated:false,g:gi,j:i});
    groups[gi].delay=at;
  }
  return {schedule,boss,staggered,groups,visit};
}
// 3.4.3 the health factor of a story wave by the acorns the player holds as it starts (data/story-adapt.js). `local` is the wave's place in its
// stage (0-5). 1 on stages before STORY_ADAPT.from, on a stage the run opened from a practice board, and with data.adapt === false.
// Held: every tower's price, the pads' part payments, the wallet and the acorns lying on the ground (left there, they would dodge it), less
// what a replay owes back (c.owed: income a durable purchase already put in the wallet, repaid from this replay's income) and the admin
// mode's acorns (s.run.granted). The table is a normal-difficulty board; a legacy easy or hard run's coin rate scales it.
export function adapting(c) {
  const s=c.s;
  const table=c.v6?.curve.adapt ?? STORY_ADAPT;
  return s.mode==='story' && c.data.adapt!==false && s.chapter>=table.from && !!table.expected[s.chapter] &&
    !(s.run?.practiceStart && s.chapter<=s.run.practiceStart);
}
export function adaptOf(c,local) {
  if (!adapting(c)) return 1;
  const s=c.s, {alpha,cap,expected}=c.v6?.curve.adapt ?? STORY_ADAPT, open=expected[s.chapter];
  let held=s.towers.reduce((v,t)=>v+t.invested,0)+s.plots.reduce((v,p)=>v+(p.paid??0),0)+s.money;
  for (const q of s.coins) held+=q.value;
  held-=Math.max(0,(c.prepaidIncome??0)-(c.income??0))+(s.run?.granted??0);
  const next=expected[s.chapter+1] ?? open, want=(open+(next-open)*Math.max(0,local)/6)*DIFFICULTY[s.difficulty].coin;
  return Math.min(cap,Math.max(1,held/want)**alpha);
}
export function startWave(c,called,intro=false) {
  const s=c.s,w=s.wave,index=w.next,local=index-firstGlobal(c),mod=w.nextMod,plan=w.nextChampions??[];
  const skipped=called ? Math.max(0,(s.phase==='build' ? s.phaseT : w.nextIn ?? 0)+c.skippedCountdown) : 0;   // (6.0.0 callPrize)
  // The checkpoint precedes the payment but includes the decision that earned it.
  const start=c.waveStart ?? {called,bonus:called?w.callBonus:earlyBonus(w,c.skippedCountdown)};
  // 3.4.3: the acorn factor is fixed here, before the checkpoint, and rides in it (waveStart.adapt), so a retry or a loaded save replays the
  // factor the wave first met, whatever the retry gift, a card or the admin mode added to the restored wallet since. A replay point without
  // one (a countdown point, a 3.4.2 save) measures it again. Stages that never adapt keep 3.4.2's checkpoint.
  const adapts=adapting(c), adapt=adapts ? start.adapt ?? adaptOf(c,local) : 1;
  c.waveStart=start.adapt===undefined && adapts ? {...start,adapt} : start;
  // 3.4.0: the board shows this wave's forest before its checkpoint is taken (a no-op once the change has happened on a clear field). 4.0.0: and a
  // 2부 burrow move of this wave that has not happened yet (after a hold's fallback, or a load) happens now.
  if (growing(c)) applyForest(c,forestWave(index));
  else if (c.rules?.deal) { const k=pendingShift(c); if (k) shiftForest(c,k); }
  // 3.6.0 숲의 선물: a milestone wave's first start hands out its free card here, so the checkpoint below holds it (perks.grantGift).
  grantGift(c,index);
  if (!intro || c.cp.wave?.wave.next!==index) c.checkpoint(index);
  // 3.7.0 숲의 한 해: after the checkpoint, so a replay says its zone again; the festival's crate drops on the first start only, as grantGift (sim/year.js).
  yearStart(c,index);
  // 3.8.0 봄숲 아기 다람쥐: after the checkpoint too, so a retry or a load replays the squirrel from its start (sim/events.js; s.event is never saved).
  startEvent(c,index);
  c.waveStart=null;
  if (c.v6 && !w.running.length) featuresReset(c);
  const wave=waveSpec(c,index), lane=mod==='surge'?surgeLane(c,index,wave.groups):null;
  const {schedule,boss,staggered,groups}=scheduledGroups(c,wave.groups,local,mod,lane,plan);
  const runIndex=s.mode==='endless'?local:index-1;
  if (!boss && runIndex>=WAVE.toadFrom && random(c)<WAVE.toadChance) {
    const path=groups.find(g=>!c.paths.get(g.path).air)?.path ?? s.openPaths.find(id=>!c.paths.get(id).air);
    if (path && c.data.jackpots!==false) {
      const arrival=WAVE.toadMinDelay+random(c)*(WAVE.toadMaxDelay-WAVE.toadMinDelay);
      const pause=wave.collectionSeconds??0;
      // 3.8.0 (E23): an event wave keeps its toad's draws but not its toad: the squirrel is the wave's one errand.
      if (!eventWave(c,index)) schedule.push({enemy:'toad',path,elite:false,at:arrival<pause ? pause+arrival : arrival,origin:'event'});
    }
  }
  // v3.1.8 매복: a few of the wave's staple bodies leave the quietest road's burrow in a burst instead (the same number of bodies, telegraphed).
  const ambush=planAmbush(c,index,groups,mod,schedule);
  schedule.sort((a,b)=>a.at-b.at);
  // The chapter-1 opening starts with the intro but its animals wait in the burrow until control starts.
  const row={ globalIndex:index,mod,boss,champions:plan.length,spawning:true,cursor:0,pendingSpawns:schedule.length,alive:0,hold:intro };
  // 3.4.3: only a factor above 1 is kept on the row (spawn reads it); the wave's plan above (groups, ambush, visitors) priced the animals
  // without it, exactly as the stage was tuned.
  if (adapt>1) row.adapt=adapt;
  const mouths=new Map();
  const leaders=staggered ?
    schedule.filter(slot=>ENEMIES[slot.enemy].boss) : [];
  for (const slot of schedule) {
    if (leaders.includes(slot)) continue;
    const runner=slot.enemy==='weasel' && groups[slot.g]?.minInterval;
    const key=runner ? slot.path+'/weasel' : slot.path;
    if (!mouths.has(key)) mouths.set(key,{path:slot.path,runner:!!runner,slots:[],next:0});
    if (runner) slot.spacing=Math.ceil(runner/DT);
    mouths.get(key).slots.push(slot);
  }
  const lanes=new Map();
  // 3.4.0: every burrow the grown forest digs has the twin mouths (through wave 24 the same four as before).
  if (growing(c)) for (const path of s.openPaths) lanes.set(path,-BURROW_GROWTH.laneOffset);
  // 3.9.0 봄숲: 2부 grows its burrows by opening slot (the wave data's), so the twin lanes are the dealt heads of the grown slots.
  else if (c.rules?.deal) { const heads=springBoard(c,s.chapter).heads; for (const slot in heads) if (grownAt(slot,s.chapter)) lanes.set(heads[slot],-BURROW_GROWTH.laneOffset); }
  else for (const path of c.mouthIds) if (grownAt(path,s.chapter)) lanes.set(path,-BURROW_GROWTH.laneOffset);
  c.schedules.set(row,{mouths,ticks:0,leaders,lanes,collectAfter:wave.collectAfter,...(ambush && {ambush}),...(c.v6 && {groups})}); hordesStart(c,index,groups); if (c.v6) wildStart(c,index,local); w.running.push(row); c.waveById.set(index,row);
  c.currentChampions=plan;
  w.latest=index; w.latestIndex=local; w.mod=mod; w.surge=lane; w.hpMul=waveHp(c,index)*adapt;
  w.next=w.total===null ? Math.min(MAX_COUNTER,index+1) : local+1<w.total ? index+1 : null; w.nextIn=null; w.nextMod=undefined; w.nextChampions=undefined;
  c.skippedCountdown=0;
  c.replayCountdown=false;
  const platedTotal=schedule.reduce((n,slot)=>n+(slot.plated?1:0),0);
  // At the endless ceiling the index repeats. Only starting the next fight unlocks its boundary.
  if (w.next===index && s.perks.nextBoundary===index+1) s.perks.nextBoundary=index;
  if (s.mode==='endless') {
    s.endless.current=index-ENDLESS.offset;
    s.endless.wave=Math.max(s.endless.wave,s.endless.current);
    s.run.endlessBest=s.endless.wave;
  }
  if (start.called || start.bonus) { earnMoney(c,start.bonus); c.emit('callEarly',{globalIndex:index,bonus:start.bonus}); }
  if (c.v6 && start.called) callPrize(c,{index,seconds:skipped,field:w.callField ?? 0,replay:!called});
  if (!intro) c.phase('wave');
  // paths (v2.1): the roads this wave comes down, for the HUD's "북쪽·동쪽 길에서 와요". crunch and packs: the
  // chapter's mid-chapter crunch says what it is ("왕관 무리", "한꺼번에") and where the crowns come from.
  c.emit('waveStart',{globalIndex:index,index:local,chapter:s.chapter,boss,called:start.called,paths:[...new Set(groups.map(g=>g.path))],
    crunch:wave.crunch ?? null,packs:groups.filter(g=>g.pack).map(g=>({enemy:g.enemy,path:g.path,count:g.count})),
    ...(platedTotal && { plated:platedTotal }),...(row.adapt && { adapt:row.adapt })});
  if (mod) c.emit('waveMod',{kind:mod,wave:index,...(lane && {lane})});
  // v2.1: every wave starts with full leaf trap stocks. On a first play the traps left from the wave before stay where
  // they were and only the missing ones go to the entrance spots; after a retry or a reload no trap is left (traps are
  // never saved), so every trap starts at the entrance spots. Two loads of one save replay identically.
  refillTraps(c);
  // 3.1.5: the awakened abilities' counters and ground fields start clean with the wave, for the same reason.
  resetAbilities(c);
  preview(c); callState(c);
}
const HEAP_WAIT=15;
export function spawner(c) {
  const s=c.s,w=s.wave;
  if (s.phase==='chapterClear') return;
  if (s.phase==='chapterIntro') {
    if (w.nextIn!==null && !(w.nextIn=dec(w.nextIn,DT))) startWave(c,false,true);
    // holdIntro (a play setting): the chapter briefing waits for skipIntro instead of timing out.
    if (!c.holdIntro && !(s.phaseT=dec(s.phaseT,DT))) finishIntro(c);
  }
  else if (s.phase==='build' && c.v6 && shopHeld(c)) w.nextIn=null;   // 6.0.0 손보는 시간 (sim/feel.js)
  else if (s.phase==='build') {
    s.phaseT=dec(s.phaseT,DT); w.nextIn=s.phaseT; if (!s.phaseT) startWave(c,false);
  } else if (w.nextIn!==null && !(w.nextIn=dec(w.nextIn,DT))) startWave(c,false);
  const occupied=c.occupiedMouths??=new Set();
  c.burrowTick++;
  occupied.clear();
  // Keep a place at each finale mouth. A stalled escort (even from the preceding
  // wave) cannot push the second or third boss out of its announced time slot.

  for (const row of w.running) {
    if (!row.spawning || (row.hold && s.phase==='chapterIntro')) continue;
    const schedule=c.schedules.get(row), leaders=schedule.leaders;
    if (!leaders?.length) continue;
    const next=leaders[0], elapsed=schedule.ticks*DT;
    if (next.at<=elapsed+1e-9 && s.enemies.length<WAVE.fieldLimit) {
      spawn(c,next.enemy,next.path,row.globalIndex,next.elite);
      c.reservedBosses--;
      occupied.add(next.path); leaders.shift(); row.cursor++; row.pendingSpawns--;
      if (leaders.length) leaders[0].at=Math.max(leaders[0].at,elapsed+12);
    }
  }
  const escortLimit=WAVE.fieldLimit-(c.reservedBosses??0);
  const heap=c.v6?.dust?.ball ?? 0;
  for (const row of w.running) {
    if (c.v6 && s.bosses.length) escorts(c,row);
    if (row.reinforcements?.size && s.enemies.length<escortLimit) releaseReinforcements(c,row,occupied,escortLimit);
    if (!row.spawning) continue;
    if (row.hold) { if (s.phase==='chapterIntro') continue; row.hold=false; }
    const m=c.schedules.get(row), elapsed=m.ticks++*DT, ambush=m.ambush;
    if (c.v6 && s.hordes?.length) hordesTick(c,row.globalIndex,elapsed,m.groups);
    // v3.1.8 매복: the road's burrow is named AMBUSH.warn s before the burst (the HUD's banner, the view's pulse), and again as it comes out.
    if (ambush && !ambush.fired) {
      if (!ambush.warned && elapsed>=ambush.warnAt-1e-9) {
        ambush.warned=true;
        c.emit('ambushWarn',{wave:row.globalIndex,pathId:ambush.path,in:ambush.at-elapsed,count:ambush.count,enemy:ambush.enemy});
      }
      if (elapsed>=ambush.at-1e-9) {
        ambush.fired=true;
        c.emit('ambush',{wave:row.globalIndex,pathId:ambush.path,count:ambush.count,enemy:ambush.enemy});
      }
    }
    for (const mouth of m.mouths.values()) {
      const path=mouth.path;
      if (mouth.runner && c.burrowTick<(c.runnerRelease.get(path)??0)) continue;
      // Physical burrows admit one animal per tick, including overlapping waves.
      // Bare lanes on injected combat fields keep their authored simultaneous groups.
      // 6.0.0 on a full field the queue grows: a leader whose time has come goes to its head.
      if (c.v6 && mouth.next<mouth.slots.length && mouth.slots[mouth.next].at<elapsed-0.5) {
        const k=mouth.slots.findIndex((q,i)=>i>mouth.next && q.at<=elapsed && ENEMIES[q.enemy].boss);
        if (k>0) mouth.slots.splice(mouth.next,0,...mouth.slots.splice(k,1));
      }
      while (mouth.next<mouth.slots.length && !occupied.has(path) && s.enemies.length<escortLimit) {
        const g=mouth.slots[mouth.next];
        if (g.at>elapsed+1e-9) break;
        // 6.0.0 on a full field a horde's next heap waits in the burrow until the whole of it fits, and then bursts out: one by one it would be no horde.
        // (HEAP_WAIT s at most since its time or its last body: a field nobody clears would keep it in for three quarters of a minute.)
        if (g.horde && heap && g.j%heap===0 && escortLimit-s.enemies.length<Math.min(heap,m.groups[g.g].count-g.j) && elapsed-Math.max(g.at,mouth.out ?? 0)<HEAP_WAIT) break;
        const body=spawn(c,g.enemy,path,row.globalIndex,g.elite,0,0,g.origin,null,g.hpScale,g.plated,g.armor,g.pace,false,g.affix,g.wanted,g.seat);
        if (g.horde) hordeSpawned(c,row.globalIndex,g.g,body);
        mouth.next++; mouth.out=elapsed; row.cursor++; row.pendingSpawns--;
        if (c.mouthIds.has(path)) occupied.add(path);
        if (mouth.runner) { c.runnerRelease.set(path,c.burrowTick+g.spacing); break; }
      }
    }
    if (!row.pendingSpawns) {
      row.spawning=false; c.emit('waveSpawned',{globalIndex:row.globalIndex});
      // 3.4.0: before a wave that changes the endless forest the countdown waits for the field to clear (forest.js holdForest).
      if (row.globalIndex===w.latest && !m.collectAfter && w.next!==null && !holdForest(c)) w.nextIn=countdownBefore(c,s.chapter,w.next);
    }
  }
  // 6.0.0 the wave of stages 3-6 that 4.0.0 waits out to its last animal (collectAfter): with only a few stragglers left the clock starts, and with it the early
  // call (data/v6/threat.js lull). The pause after the stage's first great horde is a breath and not half a minute of bare ground.
  const lull=c.v6?.threat.lull, last=lull && w.next!==null && w.nextIn===null && s.phase==='wave' ? w.running.at(-1) : null;
  if (last && last.globalIndex===w.latest && !last.spawning && !last.reinforcements?.size && last.alive<=lull && c.schedules.get(last)?.collectAfter)
    w.nextIn=Math.min(WAVE.autoNext,countdownBefore(c,s.chapter,w.next));
}
export function complete(c) {
  const s=c.s,w=s.wave;
  if (s.phase==='chapterClear' || s.phase==='build' || w.latestIndex<0) return;
  let keep=0;
  for (const row of w.running) {
    if (row.spawning || row.alive || row.reinforcements?.size) w.running[keep++]=row;
    else {
      const bonus=clearBonus(c,row.globalIndex);
      earnMoney(c, bonus); c.waveById.delete(row.globalIndex);
      c.emit('waveClear',{globalIndex:row.globalIndex,bonus});
    }
  }
  const fieldJustCleared=keep===0 && w.running.length>0;
  w.running.length=keep;
  if (keep) return;
  if (w.next!==null) {
    if (fieldJustCleared) {
      // 3.4.0: the last animal of the hold is gone, so the forest changes now; the countdown then keeps its breather (omen.js countdownBefore).
      const k=pendingShift(c);
      if (k) shiftForest(c,k);
      // 3.2.0: the breather before the twist's wave is not trimmed by a field that cleared early (its seconds are the player's to spend or call).
      const remaining=w.nextIn??countdownBefore(c,s.chapter,w.next);
      w.nextIn=Math.min(remaining,WAVE.autoNext+breatherBefore(c,s.chapter,w.next));
      c.skippedCountdown=remaining-w.nextIn;
    }
    if (s.phase!=='chapterIntro') c.phase('countdown');
    callState(c); return;
  }
  if (c.v6) finaleDone(c);
  if (c.v6 && clearWaits(c)) return;
  const vacuumed=vacuum(c), time=(c.tick-c.chapterTick)*DT;
  s.stats.chapterTimes.push(time);
  // 3.8.0: the last stage this version contains, short of the campaign's last: the run waits for the next update (s.run.waitFor, runOver).
  if (c.rules.built<c.rules.final && s.chapter===c.rules.built) s.run.waitFor=s.chapter+1;
  c.phase('chapterClear'); callState(c);
  if (s.chapter<c.data.CHAPTERS.length) {
    // 3.2.0: the hero's look at the stage's opening (its checkpoint's level) and now, so the result screen can say what the stage gave.
    const opened=c.cp.chapter?.chapter===s.chapter ? stageFor(c.cp.chapter.hero.level) : s.hero.stage??0;
    c.emit('chapterClear',{chapter:s.chapter,time,stats:clone(s.stats.chapterStats),vacuumed,hero:{from:opened,to:s.hero.stage??0},...(c.v6 && leaderEnd(c))});   // feel
  }
  return true;
}
export function finishVictory(c) {
  const s=c.s;
  if (s.phase==='chapterClear' && s.chapter===c.rules.final && (!s.perks.pending || c.v6)) {
    c.phase('victory'); c.emit('victory',{stats:clone(s.stats)});
  }
}
