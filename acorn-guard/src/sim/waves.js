import { ENEMIES } from '../data/enemies.js';
import { TOWER_ORDER } from '../data/towers.js';
import { DT, ENDLESS, WAVE, COIN, PERK_RULE, PRESSURE } from '../data/constants.js';
import { spawn, waveHp } from './enemies.js';
import { treeIncome, clearBonus, vacuum } from './economy.js';
import { addMoney, dec, random, clone, startPoint, routes } from './world.js';
import { auras, towerMemory, prepareCoverage } from './towers.js';
import { finishCast } from './combat.js';
import { levels } from './perks.js';
import { threatsOf } from './roles.js';

const POOL=['mouse','weasel','ant','snail','raccoon','mole','crow','caterpillar','beetle','hedgehog','ladybug'];
const PACK=new Set(['ant','mouse','weasel','crow']);
// v2 endless: wave k replays the story wave (k−1) mod 50 + 1 with its own chapter's counts and spacing
// (so the forest ramps up like the story instead of opening with late animals); every lap brings
// ENDLESS.lapCount more animals (capped at maxLaps) on top of the endless HP growth and boss growth.
function endlessSpec(c,k) {
  // A one-chapter test forest has no story arc to replay; it keeps the random endless mix.
  const chapters=c.data.WAVES, story=chapters.flat();
  if (chapters.length<2 || !story.length) return randomSpec(c,k);
  const lap=Math.floor((k-1)/story.length);
  let local=(k-1)%story.length, ch=0;
  while (ch<chapters.length-1 && local>=chapters[ch].length) local-=chapters[ch++].length;
  const t=c.data.TUNING, last=c.data.CHAPTERS.length-1;
  const count=(t.countMul[ch]??1)/(t.countMul[last]??1)*(1+ENDLESS.lapCount*Math.min(lap,ENDLESS.maxLaps));
  const gap=(t.intervalMul?.[ch]??1)/(t.intervalMul?.[last]??1);
  return {groups:chapters[ch][local].groups.map(g=>ENEMIES[g.enemy].boss ? {...g} :
    {...g,count:Math.max(1,Math.round(g.count*count)),interval:g.interval*gap})};
}
function randomSpec(c,k) {
  // Previewing a future wave never advances the gameplay RNG.
  const stream={rng:(c.s.run.seed ^ Math.imul(k,0x9e3779b1))>>>0};
  const air=c.data.MAP.paths.filter(p=>p.air), ground=c.data.MAP.paths.filter(p=>!p.air);
  const groups=[], difficulty=Math.min(150,k), n=Math.min(12,3+Math.floor(k/4));
  function route(enemy) {
    const paths=(enemy==='crow'||enemy==='crowking')&&air.length?air:ground;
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
export function firstGlobal(c) {
  if (c.s.mode==='endless') return ENDLESS.offset+1;
  let first=1;
  for (let i=0;i<c.s.chapter-1;i++) first+=c.data.WAVES[i].length;
  return first;
}
function spec(c,index) {
  return c.s.mode==='endless'?endlessSpec(c,index-ENDLESS.offset):c.data.WAVES[c.s.chapter-1][index-firstGlobal(c)];
}
function rollModifier(c,groups) {
  const w=c.s.wave;
  if (c.s.chapter<2 || w.mod || groups.some(g=>ENEMIES[g.enemy].boss)) return null;
  const late=c.s.chapter>=WAVE.lateModFrom, pool=late?WAVE.lateMods:WAVE.mods;
  if (!(random(c)<(late?WAVE.lateModChance:WAVE.modChance))) return null;
  return pool[Math.floor(random(c)*pool.length)];
}
const groundLanes=(c,groups)=>[...new Set(groups.filter(g=>!ENEMIES[g.enemy].boss && !c.paths.get(g.path)?.air)
  .map(g=>g.path))].sort();
// The surge lane of wave `index` (v2): fixed by the run seed and the wave, so the preview, the wave,
// a retry and a reloaded save agree without storing it.
export function surgeLane(c,index,groups,seed=c.s.run.seed) {
  const lanes=groundLanes(c,groups);
  if (!lanes.length) return null;
  let n=((seed>>>0)^Math.imul(index>>>0,0x9e3779b1))>>>0;
  n=(Math.imul(n,1664525)+1013904223)>>>0; n=(Math.imul(n^(n>>>15),2246822519))>>>0;
  return lanes[n%lanes.length];
}
// Expanded spawn count of a group (bosses keep their authored count). `lane` is the surge lane.
export function groupCount(c,g,mod,chapter=c.s.chapter,lane=null) {
  if (ENEMIES[g.enemy].boss) return g.count;
  let mul=mod==='swarm'?1.5:1;
  if (mod==='surge' && lane && !c.paths.get(g.path)?.air) mul=g.path===lane?WAVE.surgeMul:WAVE.surgeRest;
  return Math.max(1,Math.round(g.count*c.data.TUNING.countMul[chapter-1]*mul));
}
// Story waves from champFrom on that are ordinary (no lesson, no boss) or a lesson that authors
// `champions` may bring crowned champions (§20.6 with D5/D6).
export function championWave(c,index,wave,mode=c.s.mode) {
  return mode==='story' && !!wave && index>=WAVE.champFrom && (wave.tip===undefined || wave.champions!==undefined)
    && !wave.groups.some(g=>ENEMIES[g.enemy].boss);
}
export const championEligible=g=>!g.elite && !ENEMIES[g.enemy].boss && !ENEMIES[g.enemy].traits.includes('swarm')
  && !ENEMIES[g.enemy].traits.includes('event');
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
  for (let k=0;k<Math.min(count,WAVE.maxChamps) && slots.length;k++) plan.push(slots.splice(Math.floor(random(c)*slots.length),1)[0]);
  return plan.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
}
export function preview(c) {
  const w=c.s.wave; w.preview=[];
  if (w.next===null) { w.nextMod=null; w.nextChampions=[]; w.nextSurge=null; return; }
  const wave=spec(c,w.next), groups=wave.groups;
  // undefined means this wave has never been previewed. null/[] is a saved, ordinary wave.
  if (w.nextMod===undefined) w.nextMod=rollModifier(c,groups);
  if (w.nextChampions===undefined) w.nextChampions=planChampions(c,w.next,wave,w.nextMod);
  w.nextSurge=w.nextMod==='surge'?surgeLane(c,w.next,groups):null;
  const paths=new Map();
  groups.forEach((g,i)=>{
    let row=paths.get(g.path);
    if (!row) {
      row={pathId:g.path,air:c.paths.get(g.path).air,enemies:[],traits:[],threats:[],champions:0,mod:w.nextMod,
        surge:w.nextSurge===g.path};
      paths.set(g.path,row); w.preview.push(row);
    }
    if (!row.enemies.includes(g.enemy)) row.enemies.push(g.enemy);
    for (const trait of ENEMIES[g.enemy].traits) if (!row.traits.includes(trait)) row.traits.push(trait);
    if (g.enemy==='caterpillar' && !row.traits.includes('flying')) row.traits.push('flying');
    const crowned=w.nextChampions.filter(([group])=>group===i).length;
    row.champions+=crowned;
    for (const tag of threatsOf({type:g.enemy,elite:g.elite || crowned>0})) if (!row.threats.includes(tag)) row.threats.push(tag);
  });
}
export function earlyBonus(w,seconds) {
  return Math.floor(seconds*(COIN.callBase+COIN.callStep*Math.min(w.next,ENDLESS.maxRewardIndex))+1e-9);
}
export function callState(c) {
  const s=c.s,w=s.wave;
  w.canCall=w.next!==null && (s.phase==='build'||((s.phase==='wave'||s.phase==='countdown') && w.nextIn!==null));
  // v2 risk and reward: animals still on the road make an early call an overlap, which pays more.
  let field=0;
  for (const e of s.enemies) if (e.hp>0 && e.type!=='toad') field++;
  w.callField=w.canCall ? field : 0;
  const base=w.canCall ? earlyBonus(w,(s.phase==='build'?s.phaseT:w.nextIn)+c.skippedCountdown) : 0;
  w.callBonus=w.canCall ? (c.waveStart?.bonus ?? Math.floor(base*(field ? COIN.overlapMul : 1))) : 0;
}
export function chapterStats() { return { kills:0,leaks:0,collected:0,dmgDealt:0,picks:[],mvp:null }; }
export function chapterRoad(c,chapter) {
  const map=c.data.MAP, burrow=map.burrows?.find(b=>b.chapter===chapter);
  const pathId=burrow?.pathId ?? map.paths[0].id;
  return {pathId,spawnD:burrow?.spawnD??0,endD:c.paths.get(pathId).length};
}
export function openRoad(c,road=chapterRoad(c,c.s.chapter)) {
  c.s.road={...road};
  c.paths=routes(c.data.MAP,c.s.chapter);
  prepareCoverage(c);
}
export function nextChapter(c) {
  c.s.chapter++;
  chapter(c,false);
}
export function chapter(c,initial,nextMod,nextChampions) {
  const s=c.s,ch=c.data.CHAPTERS[s.chapter-1],endless=s.mode==='endless';
  const gift=initial?0:(ch.gift??0);
  if (!initial) {
    c.killWindow.length=0; c.lastMultiKillTick=null;
    s.stats.chapterStats=chapterStats(); addMoney(s, gift); s.barn.hp=s.barn.maxHp; s.barn.hitT=null;
    s.perks.rerolls=PERK_RULE.rerolls; s.projectiles.length=s.crates.length=s.coins.length=s.enemies.length=s.bosses.length=s.pools.length=s.logs.length=0;
    c.waveById.clear(); c.enemyById.clear(); c.grid.clear(); finishCast(c);
    for (const t of s.towers) {
      t.stunned=t.disabled=t.wakeDwell=0; t.beams.length=0; t.targetId=null;
      towerMemory(c,t).chapterDamage=0;
    }
    auras(c);
    // v2: the hero steps to the barn door facing the new road (as a reload does), so the chapter gift
    // does not drain into whatever pad the last chapter ended on.
    const [hx,hz]=startPoint(c);
    Object.assign(s.hero,{x:hx,z:hz,speed:0,moving:false,padPlotId:null,padDwell:0,armT:0});
  }
  const previousSpawnD=s.road?.spawnD;
  openRoad(c);
  c.chapterTick=c.tick;
  c.skippedCountdown=0;
  s.unlocked=endless?[...TOWER_ORDER]:[...new Set([...s.unlocked,...ch.unlock])];
  s.openPaths=endless?c.data.MAP.paths.map(p=>p.id):[...new Set([...s.openPaths,...ch.newPaths])];
  for (const p of s.plots) p.open=endless||p.chapter<=s.chapter;
  s.wave={latest:initial?0:firstGlobal(c)-1,latestIndex:-1,total:endless?null:c.data.WAVES[s.chapter-1].length,next:firstGlobal(c),
    mod:null,surge:null,nextMod,nextChampions,nextSurge:null,nextIn:null,running:[],canCall:false,callBonus:0,preview:[],hpMul:1,
    // The push carries over, a little eased: the new stretch is still bare.
    pressure:Math.max(1,(s.wave?.pressure??1)*PRESSURE.stage)};
  preview(c); c.phase('chapterIntro',WAVE.intro);
  c.emit('chapterStart',{chapter:s.chapter,road:{...s.road},previousSpawnD:previousSpawnD??s.road.endD,newPaths:endless?[...s.openPaths]:[...ch.newPaths],unlocked:endless?[...s.unlocked]:[...ch.unlock],gift});
  if (!initial || !c.cp.wave) c.checkpoint(s.wave.next);
  if (initial && !endless && s.chapter===1) startWave(c,false,true);
}
export function finishIntro(c) {
  const s=c.s;
  if (s.wave.latestIndex>=0) c.phase(s.wave.running.length?'wave':'countdown');
  else {
    const duration=s.mode==='endless'?ENDLESS.buildTime:(c.data.CHAPTERS[s.chapter-1].buildTime??WAVE.build);
    c.phase('build',duration); s.wave.nextIn=s.phaseT;
  }
  if (s.perks.pending) levels(c);
  callState(c);
}
export function startWave(c,called,intro=false) {
  const s=c.s,w=s.wave,index=w.next,local=index-firstGlobal(c),mod=w.nextMod,plan=w.nextChampions??[];
  // The checkpoint precedes the payment but includes the decision that earned it.
  const start=c.waveStart ?? {called,bonus:called?w.callBonus:earlyBonus(w,c.skippedCountdown)};
  c.waveStart=start;
  if (!intro || c.cp.wave?.wave.next!==index) c.checkpoint(index);
  c.waveStart=null;
  const groups=spec(c,index).groups, lane=mod==='surge'?surgeLane(c,index,groups):null;
  const intervalMul=c.data.TUNING.intervalMul?.[s.chapter-1] ?? 1;
  // v2.1 tempo: the whole schedule (group delays and gaps) plays `tempo` times as long (< 1: brisker waves).
  const tempo=c.data.TUNING.tempo?.[s.chapter-1] ?? 1;
  const schedule=[];
  let boss=false;
  groups.forEach((g,gi)=>{
    boss||=!!ENEMIES[g.enemy].boss;
    const count=groupCount(c,g,mod,s.chapter,lane);
    const pack=g.pack && g.startD===undefined && PACK.has(g.enemy);
    const gap=g.interval*intervalMul*tempo;
    let at=g.delay*tempo;
    for (let i=0,rank=gi;i<count;rank++) {
      const left=count-i, width=pack ? Math.min(left,left===4 ? 2 : left===3 ? 3 : 2+(rank%2)) : 1;
      for (let k=0;k<width;k++,i++) schedule.push({enemy:g.enemy,path:g.path,startD:g.startD,elite:!!g.elite,at,
        lateral:(k-(width-1)/2)*0.64, cluster:k===0 && width>1 ? width : 0,origin:'scheduled',g:gi,j:i});
      at+=Math.max(width*gap,g.minInterval??0);
    }
  });
  // Champions follow the saved plan (chosen after count expansion at preview), so retries match.
  for (const [gi,j] of plan) {
    const slot=schedule.find(x=>x.g===gi && x.j===j);
    if (slot) slot.elite=true;
  }
  const runIndex=s.mode==='endless'?local:index-1;
  if (!boss && runIndex>=WAVE.toadFrom && random(c)<WAVE.toadChance) {
    const path=groups.find(g=>!c.paths.get(g.path).air)?.path ?? s.openPaths.find(id=>!c.paths.get(id).air);
    if (path) schedule.push({enemy:'toad',path,elite:false,at:WAVE.toadMinDelay+random(c)*(WAVE.toadMaxDelay-WAVE.toadMinDelay),origin:'event'});
  }
  schedule.sort((a,b)=>a.at-b.at);
  // The chapter-1 opening starts with the intro but its animals wait in the burrow until control starts.
  // `pressure` is fixed for the whole wave; `front` and `leaked` record how far it got (see director).
  const row={ globalIndex:index,mod,champions:plan.length,spawning:true,cursor:0,pendingSpawns:schedule.length,alive:0,hold:intro,
    pressure:w.pressure??1,front:0,leaked:false };
  c.schedules.set(row,{schedule,ticks:0}); w.running.push(row); c.waveById.set(index,row);
  w.latest=index; w.latestIndex=local; w.mod=mod; w.surge=lane; w.hpMul=waveHp(c,index);
  w.next=w.total===null||local+1<w.total?index+1:null; w.nextIn=null; w.nextMod=undefined; w.nextChampions=undefined;
  c.skippedCountdown=0;
  c.replayCountdown=false;
  if (s.mode==='endless') {
    s.endless.current=index-ENDLESS.offset;
    s.endless.wave=Math.max(s.endless.wave,s.endless.current);
    s.run.endlessBest=s.endless.wave;
  }
  if (start.called || start.bonus) { addMoney(s,start.bonus); c.emit('callEarly',{globalIndex:index,bonus:start.bonus}); }
  treeIncome(c); if (!intro) c.phase('wave');
  c.emit('waveStart',{globalIndex:index,index:local,chapter:s.chapter,boss,called:start.called});
  if (mod) c.emit('waveMod',{kind:mod,wave:index,...(lane && {lane})});
  preview(c); callState(c);
}
export function spawner(c) {
  const s=c.s,w=s.wave;
  if (s.phase==='chapterClear') return;
  if (s.phase==='chapterIntro') {
    if (w.nextIn!==null && !(w.nextIn=dec(w.nextIn,DT))) startWave(c,false,true);
    // holdIntro (a play setting): the chapter briefing waits for skipIntro instead of timing out.
    if (!c.holdIntro && !(s.phaseT=dec(s.phaseT,DT))) finishIntro(c);
  }
  else if (s.phase==='build') {
    s.phaseT=dec(s.phaseT,DT); w.nextIn=s.phaseT; if (!s.phaseT) startWave(c,false);
  } else if (w.nextIn!==null && !(w.nextIn=dec(w.nextIn,DT))) startWave(c,false);
  for (const row of w.running) if (row.spawning) {
    if (row.hold) { if (s.phase==='chapterIntro') continue; row.hold=false; }
    const m=c.schedules.get(row), elapsed=m.ticks*DT, limit=c.data.TUNING.fieldLimit;
    // Leave room for summons and butterflies. Slow the burrow clock as the road fills,
    // so clearing a crowd resumes the stream without dumping a backlog on one tick.
    if (limit && s.enemies.length>=limit) continue;
    m.ticks+=limit ? Math.min(1,(limit-s.enemies.length)/48) : 1;
    while (row.cursor<m.schedule.length && m.schedule[row.cursor].at<=elapsed+1e-9) {
      const g=m.schedule[row.cursor];
      if (limit && s.enemies.length+(g.cluster||1)>limit) break;
      row.cursor++; row.pendingSpawns--;
      spawn(c,g.enemy,g.path,row.globalIndex,g.elite,g.startD,g.lateral,g.startD!==undefined,g.origin);
      if (g.cluster) {
        const mouth=c.paths.get(g.path).segments[0];
        c.emit('burrowCluster',{x:mouth.x,z:mouth.z});
      }
    }
    if (!row.pendingSpawns) {
      row.spawning=false; c.emit('waveSpawned',{globalIndex:row.globalIndex});
      if (row.globalIndex===w.latest && w.next!==null) w.nextIn=c.data.CHAPTERS[s.chapter-1].countdown;
    }
  }
  callState(c);
}
// The forest's push (PRESSURE): judge the wave by how deep it got and set the next ones accordingly.
function director(c,row) {
  const w=c.s.wave, old=w.pressure??1, [far,mid,near,edge]=PRESSURE.depth;
  const k=row.leaked ? PRESSURE.leak : row.front<far ? PRESSURE.far : row.front<mid ? PRESSURE.mid : row.front<near ? PRESSURE.near :
    row.front>edge ? PRESSURE.edge : 1;
  w.pressure=Math.max(1,Math.min(PRESSURE.cap,Math.round(old*k*1000)/1000));
  if (w.pressure!==old) c.emit('pressure',{value:w.pressure,was:old,front:row.front,leaked:row.leaked});
}
export function complete(c) {
  const s=c.s,w=s.wave;
  if (s.phase==='chapterClear' || s.phase==='build' || w.latestIndex<0) return;
  let keep=0;
  for (const row of w.running) {
    if (row.spawning || row.alive) w.running[keep++]=row;
    else {
      director(c,row);
      const bonus=clearBonus(c,row.globalIndex);
      addMoney(s, bonus); c.waveById.delete(row.globalIndex);
      c.emit('waveClear',{globalIndex:row.globalIndex,bonus});
    }
  }
  const fieldJustCleared=keep===0 && w.running.length>0;
  w.running.length=keep;
  if (keep) return;
  if (w.next!==null) {
    if (fieldJustCleared) {
      const remaining=w.nextIn??c.data.CHAPTERS[s.chapter-1].countdown;
      w.nextIn=Math.min(remaining,WAVE.autoNext);
      c.skippedCountdown=remaining-w.nextIn;
    }
    if (s.phase!=='chapterIntro') c.phase('countdown');
    callState(c); return;
  }
  const vacuumed=vacuum(c), time=(c.tick-c.chapterTick)*DT;
  s.stats.chapterTimes.push(time);
  const last=s.chapter===c.data.CHAPTERS.length;
  c.phase(last?'victory':'chapterClear'); callState(c);
  if (last) { s.perks.pending=0; s.perks.offer=null; c.emit('victory',{stats:clone(s.stats)}); }
  else {
    c.emit('chapterClear',{chapter:s.chapter,time,stats:clone(s.stats.chapterStats),vacuumed});
    return true; // Capture after this tick's XP and pending card awards have settled.
  }
}
