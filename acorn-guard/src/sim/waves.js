import { ENEMIES } from '../data/enemies.js';
import { TOWER_ORDER } from '../data/towers.js';
import { DT, ENDLESS, WAVE, COIN, PERK_RULE } from '../data/constants.js';
import { spawn, waveHp } from './enemies.js';
import { treeIncome, clearBonus, vacuum } from './economy.js';
import { addMoney, dec, random, clone } from './world.js';
import { auras, towerMemory } from './towers.js';
import { finishCast } from './combat.js';
import { levels } from './perks.js';

const POOL=['mouse','weasel','ant','snail','raccoon','mole','crow','caterpillar','beetle','hedgehog','ladybug'];
function endlessSpec(c,k) {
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
  return random(c)<WAVE.modChance ? WAVE.mods[Math.floor(random(c)*WAVE.mods.length)] : null;
}
export function preview(c) {
  const w=c.s.wave; w.preview=[];
  if (w.next===null) { w.nextMod=null; return; }
  const groups=spec(c,w.next).groups;
  // undefined means this wave has never been previewed. null is a saved, ordinary wave.
  if (w.nextMod===undefined) w.nextMod=rollModifier(c,groups);
  const paths=new Map();
  for (const g of groups) {
    let row=paths.get(g.path);
    if (!row) { row={pathId:g.path,air:c.paths.get(g.path).air,enemies:[],traits:[],mod:w.nextMod}; paths.set(g.path,row); w.preview.push(row); }
    if (!row.enemies.includes(g.enemy)) row.enemies.push(g.enemy);
    for (const trait of ENEMIES[g.enemy].traits) if (!row.traits.includes(trait)) row.traits.push(trait);
    if (g.enemy==='caterpillar' && !row.traits.includes('flying')) row.traits.push('flying');
  }
}
export function earlyBonus(w,seconds) {
  return Math.floor(seconds*(COIN.callBase+COIN.callStep*Math.min(w.next,ENDLESS.maxRewardIndex))+1e-9);
}
export function callState(c) {
  const s=c.s,w=s.wave;
  w.canCall=w.next!==null && (s.phase==='build'||((s.phase==='wave'||s.phase==='countdown') && w.nextIn!==null));
  w.callBonus=w.canCall ? (c.waveStart?.bonus ?? earlyBonus(w,(s.phase==='build'?s.phaseT:w.nextIn)+c.skippedCountdown)) : 0;
}
export function chapterStats() { return { kills:0,leaks:0,collected:0,dmgDealt:0,picks:[],mvp:null }; }
export function nextChapter(c) {
  c.s.chapter++;
  chapter(c,false);
}
export function chapter(c,initial,nextMod) {
  const s=c.s,ch=c.data.CHAPTERS[s.chapter-1],endless=s.mode==='endless';
  const gift=initial?0:(ch.gift??0);
  if (!initial) {
    c.killWindow.length=0; c.lastMultiKillTick=null;
    s.stats.chapterStats=chapterStats(); addMoney(s, gift); s.barn.hp=s.barn.maxHp; s.barn.hitT=null;
    s.perks.rerolls=PERK_RULE.rerolls; s.projectiles.length=s.crates.length=s.coins.length=s.enemies.length=s.bosses.length=0;
    c.waveById.clear(); c.enemyById.clear(); c.grid.clear(); finishCast(c);
    for (const t of s.towers) {
      t.stunned=t.disabled=t.wakeDwell=0; t.beams.length=0; t.targetId=null;
      towerMemory(c,t).chapterDamage=0;
    }
    auras(c);
  }
  c.chapterTick=c.tick;
  c.skippedCountdown=0;
  s.unlocked=endless?[...TOWER_ORDER]:[...new Set([...s.unlocked,...ch.unlock])];
  s.openPaths=endless?c.data.MAP.paths.map(p=>p.id):[...new Set([...s.openPaths,...ch.newPaths])];
  for (const p of s.plots) p.open=endless||p.chapter<=s.chapter;
  s.wave={latest:initial?0:firstGlobal(c)-1,latestIndex:-1,total:endless?null:c.data.WAVES[s.chapter-1].length,next:firstGlobal(c),
    mod:null,nextMod,nextIn:null,running:[],canCall:false,callBonus:0,preview:[],hpMul:1};
  preview(c); c.phase('chapterIntro',WAVE.intro);
  c.emit('chapterStart',{chapter:s.chapter,newPaths:endless?[...s.openPaths]:[...ch.newPaths],unlocked:endless?[...s.unlocked]:[...ch.unlock],gift});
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
  const s=c.s,w=s.wave,index=w.next,local=index-firstGlobal(c),mod=w.nextMod;
  // The checkpoint precedes the payment but includes the decision that earned it.
  const start=c.waveStart ?? {called,bonus:called?w.callBonus:earlyBonus(w,c.skippedCountdown)};
  c.waveStart=start;
  if (!intro || c.cp.wave?.wave.next!==index) c.checkpoint(index);
  c.waveStart=null;
  const groups=spec(c,index).groups, tuning=c.data.TUNING.countMul[s.chapter-1];
  const intervalMul=c.data.TUNING.intervalMul?.[s.chapter-1] ?? 1;
  const schedule=[];
  let boss=false;
  for (const g of groups) {
    const isBoss=!!ENEMIES[g.enemy].boss; boss||=isBoss;
    // Keep the small opening encounter at its authored size as horde density changes.
    const openingBush=index===1 && g.startD!==undefined;
    const count=isBoss || openingBush ? g.count : Math.max(1,Math.round(g.count*tuning*(mod==='swarm'?1.5:1)));
    for (let i=0;i<count;i++) schedule.push({enemy:g.enemy,path:g.path,startD:g.startD,elite:!!g.elite,at:g.delay+i*g.interval*intervalMul});
  }
  const runIndex=s.mode==='endless'?local:index-1;
  if (!boss && runIndex>=WAVE.toadFrom && random(c)<WAVE.toadChance) {
    const path=groups.find(g=>!c.paths.get(g.path).air)?.path ?? s.openPaths.find(id=>!c.paths.get(id).air);
    if (path) schedule.push({enemy:'toad',path,elite:false,at:WAVE.toadMinDelay+random(c)*(WAVE.toadMaxDelay-WAVE.toadMinDelay)});
  }
  schedule.sort((a,b)=>a.at-b.at);
  const row={ globalIndex:index,mod,spawning:true,cursor:0,pendingSpawns:schedule.length,alive:0 };
  c.schedules.set(row,{schedule,ticks:0}); w.running.push(row); c.waveById.set(index,row);
  w.latest=index; w.latestIndex=local; w.mod=mod; w.hpMul=waveHp(c,index);
  w.next=w.total===null||local+1<w.total?index+1:null; w.nextIn=null; w.nextMod=undefined;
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
  if (mod) c.emit('waveMod',{kind:mod,wave:index});
  preview(c); callState(c);
}
export function spawner(c) {
  const s=c.s,w=s.wave;
  if (s.phase==='chapterClear') return;
  if (s.phase==='chapterIntro') {
    if (w.nextIn!==null && !(w.nextIn=dec(w.nextIn,DT))) startWave(c,false,true);
    if (!(s.phaseT=dec(s.phaseT,DT))) finishIntro(c);
  }
  else if (s.phase==='build') {
    s.phaseT=dec(s.phaseT,DT); w.nextIn=s.phaseT; if (!s.phaseT) startWave(c,false);
  } else if (w.nextIn!==null && !(w.nextIn=dec(w.nextIn,DT))) startWave(c,false);
  for (const row of w.running) if (row.spawning) {
    const m=c.schedules.get(row), elapsed=m.ticks++*DT;
    while (row.cursor<m.schedule.length && m.schedule[row.cursor].at<=elapsed+1e-9) {
      const g=m.schedule[row.cursor++]; row.pendingSpawns--;
      spawn(c,g.enemy,g.path,row.globalIndex,g.elite,g.startD,0,g.startD!==undefined);
    }
    if (!row.pendingSpawns) {
      row.spawning=false; c.emit('waveSpawned',{globalIndex:row.globalIndex});
      if (row.globalIndex===w.latest && w.next!==null) w.nextIn=c.data.CHAPTERS[s.chapter-1].countdown;
    }
  }
  callState(c);
}
export function complete(c) {
  const s=c.s,w=s.wave;
  if (s.phase==='chapterClear' || s.phase==='build' || w.latestIndex<0) return;
  let keep=0;
  for (const row of w.running) {
    if (row.spawning || row.alive) w.running[keep++]=row;
    else {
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
