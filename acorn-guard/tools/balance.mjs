import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { createSim, RULES_VERSION } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { heroAtStage, xpNext } from '../src/sim/perks.js';
import { TUNING } from '../src/data/tuning.js';
import { WAVES } from '../src/data/waves.js';
import { ENEMIES } from '../src/data/enemies.js';
import { DT, PAD } from '../src/data/constants.js';
import { MAP } from '../src/data/map.js';
import { TOWERS } from '../src/data/towers.js';
import { coverage as laneLength, routes as makeRoutes } from '../src/sim/world.js';
import { machineState } from '../scripts/monitor.mjs';

const skills=['good','normal','lazy'];
const targetMinutes=[8,12,12,13,15];
const targetBarn=ch=>100-10*ch;
const peakLimit=ch=>ch===1?110:160;
const median=items=>{
  if (!items.length) return null;
  const values=[...items].sort((a,b)=>a-b), mid=Math.floor(values.length/2);
  return values.length%2 ? values[mid] : (values[mid-1]+values[mid])/2;
};
const spawnLimits=[[20,52],[30,71.5],[30,71.5],[30,71.5],[40,91]];
const outDir=new URL('./out/',import.meta.url);
const tuningFile=new URL('../src/data/tuning.js',import.meta.url);
const lanes=makeRoutes(MAP);
const mean=a=>a.length?a.reduce((v,x)=>v+x,0)/a.length:0;
const f=(n,k=1)=>Number(n.toFixed(k));
export function airCoverage(wave,towers) {
  const sizes=new Map();
  for (const g of wave.groups) {
    const enemy=ENEMIES[g.enemy];
    if (enemy.traits.includes('flying')) sizes.set(g.path,Math.min(sizes.get(g.path)??Infinity,enemy.size));
  }
  return Object.fromEntries([...sizes].map(([id,size])=>[id,towers.filter(t=>{
    const def=TOWERS[t.type];
    return (def.branches?.[t.branch]?.air??def.air) && laneLength(lanes.get(id),t.x,t.z,t.range+size)>=2;
  }).map(t=>t.plotId+'/'+(t.branchId??t.type)+'/'+t.level)]));
}
export function stageLevelTarget(ch,tuning=TUNING) {
  const data={WAVES,TUNING:tuning};
  return heroAtStage(data,ch+1).level-heroAtStage(data,ch).level;
}
function parse(argv) {
  const o={skill:'all',seeds:3,difficulty:'normal',start:1,end:5,quiet:false,tune:false,probes:30};
  for (const arg of argv) {
    if (arg==='--quiet' || arg==='--tune') { o[arg.slice(2)]=true; continue; }
    const m=/^--(skill|seeds|difficulty|chapters|probes)=(.+)$/.exec(arg);
    if (!m) throw Error('Unknown option '+arg);
    const [,key,value]=m;
    if (key==='chapters') {
      const range=/^([1-5])(?:-([1-5]))?$/.exec(value);
      if (!range) throw Error('Use --chapters=1-5 or a single chapter');
      o.start=Number(range[1]); o.end=Number(range[2]??range[1]);
    } else if (key==='seeds' && /^\d+,\d+,\d+$/.test(value)) {
      // --seeds=3,5,3 runs good, normal and lazy in the same two-worker pool.
      const counts=value.split(',').map(Number);
      o.skillSeeds=Object.fromEntries(skills.map((skill,i)=>[skill,counts[i]]));
    } else o[key]=key==='seeds' || key==='probes'?Number(value):value;
  }
  if (!['all',...skills].includes(o.skill) || !['normal','easy','hard'].includes(o.difficulty) ||
      !Number.isSafeInteger(o.seeds) || o.seeds<1 || o.start>o.end ||
      o.skillSeeds && (o.tune || o.skill!=='all' || Object.values(o.skillSeeds).some(n=>!Number.isSafeInteger(n) || n<1)) ||
      !Number.isInteger(o.probes) || o.probes<o.end-o.start+1 || o.probes>40) throw Error('Invalid balance options');
  return o;
}
function snapshot(sim) {
  const s=sim.state, levels=[0,0,0,0,0];
  let dps=0;
  for (const t of s.towers) { levels[t.level-1]++; dps+=sim.towerInfo(t.id).dps; }
  return {hp:s.barn.hp,money:s.money,towers:s.towers.length,levels,dps:f(dps),hero:s.hero.level};
}
function play({seed,skill,difficulty,start,end,tuning,probe=false}) {
  const sim=createSim({seed,difficulty,practice:true,data:{TUNING:tuning},manualUpgrade:true});
  const bot=createBot(sim,{skill,seed}), s=sim.state;
  const waves=[], chapters=[], retriesByWave=new Map(), attempts=new Map(), active=new Map(), origin=new Map();
  const routes=new Map(), recentBites=[], failures=[];
  const coverage={air:null,firstMoles:{}};
  let seconds=0, chStart=0, losses=0, firstLevel=null, latest=0, chapterRetries=0, firstSelected=0;
  let selectedLosses=0, ticks=0, levelStart=1, lastCollected=0;
  const capital=new Map();
  let wallet=s.money, spent=0, income=0, levelUps=0, peak=0, boostPaid=0;
  let bankBeforePayment=0, replayCountdown=false;
  let measuredChapter=0, bossWave=0, bossFailures=0, chapterLeaks=0, bossLeaks=0, restarted=false;
  function close(row,result) {
    if (!row) return;
    row.seconds=f(seconds-row.start,2); row.result=result;
    Object.assign(row,snapshot(sim)); active.delete(row.wave);
  }
  // All entities keep their source wave through overlap, including transformations and summons.
  // Coin income has no source identifier in the API and is booked to the latest live wave.
  function events(batch) {
    const live=new Map();
    let picked=0, debit=0, refunds=0, reset=false;
    const changedPlots=new Set();
    if (batch.some(e=>e.type==='spawn')) for (const e of s.enemies) live.set(e.id,e);
    let summoned=null;
    for (const e of batch) {
      if (e.type==='chapterStart' && measuredChapter!==e.chapter) {
        spent=income=levelUps=peak=boostPaid=0;
        measuredChapter=e.chapter;
        restarted=false;
        routes.clear(); recentBites.length=0;
        chStart=seconds; chapterRetries=chapterLeaks=bossWave=bossFailures=bossLeaks=0;
        if (e.chapter===start) { firstSelected=seconds; levelStart=s.hero.level; }
      }
      if (e.type==='waveStart') {
        replayCountdown=false;
        latest=e.globalIndex;
        if (latest===44 && !coverage.air) {
          coverage.air=airCoverage(WAVES[e.chapter-1][e.index],s.towers);
        }
        if (e.boss) bossWave=latest;
        const attempt=(attempts.get(latest)??0)+1;
        attempts.set(latest,attempt);
        const row={wave:latest,ch:s.chapter,attempt,start:seconds,kills:0,leaks:0,collected:0,auto:0,stolen:0};
        active.set(latest,row); waves.push(row);
      }
      if (e.type==='bossAbility') summoned=e.ability==='summon'?origin.get(e.id):null;
      if (e.type==='spawn') {
        const enemy=live.get(e.id);
        origin.set(e.id,enemy?.wave??summoned??latest);
        if (enemy) routes.set(e.id,enemy.pathId);
        if (enemy?.type==='mole' && !Object.hasOwn(coverage.firstMoles,enemy.pathId)) {
          // v2.1: a leaf trap reaching the mole's road. The data reach (no hill, no cards) is the conservative test,
          // including the mole's body.
          coverage.firstMoles[enemy.pathId]=s.towers.filter(t=>{
            if (t.type!=='trap') return false;
            const trap=TOWERS.trap;
            const stats=t.level<=3?trap.levels[t.level-1]:trap.branches[t.branch].levels[t.level-4];
            return laneLength(lanes.get(enemy.pathId),t.x,t.z,stats.range+enemy.size)>=2;
          }).map(t=>t.plotId);
        }
      }
      if (e.type==='transform') for (const id of e.toIds) origin.set(id,origin.get(e.fromId)??latest);
      if (['kill','leak','bossLeak'].includes(e.type)) {
        const row=active.get(origin.get(e.id)??latest);
        // A biting boss emits both leak and bossLeak. Only the bear has no bite event.
        if (e.type==='kill') {
          if (row) row.kills++;
        } else if (e.type==='leak' || !ENEMIES[e.enemy].bite) {
          if (row) row.leaks++;
          chapterLeaks++;
        }
        if (e.type==='bossLeak') bossLeaks++;
        if (e.type==='leak') recentBites.push({time:seconds,group:(routes.get(e.id)??'?')+'/'+e.enemy,bite:e.bite});
      }
      if (e.type==='lost') {
        const damage={};
        for (const b of recentBites) if (b.time>=seconds-90) damage[b.group]=(damage[b.group]??0)+b.bite;
        failures.push({wave:e.globalIndex,reason:e.reason,last90sBarnDamage:damage});
      }
      const row=active.get(latest) ?? waves.at(-1);
      if (row) {
        if (e.type==='coinPick') { row.collected+=e.value; picked+=e.value; }
        if (e.type==='coinAuto') row.auto+=e.value;
        if (e.type==='coinSteal') row.stolen+=e.value;
      }
      if (e.type==='levelUp') { levelUps++; firstLevel??=latest; }
      if (e.type==='reset') {
        reset=true;
        replayCountdown=s.phase==='countdown';
      }
      if (e.type==='boost') {
        const price=sim.towerInfo(e.towerId).boostCostPerSecond;
        boostPaid+=Math.round((e.t-bankBeforePayment)*price);
      }
      if (e.type==='sell') {
        debit+=capital.get(e.plotId)??0;
        refunds+=e.refund;
      }
      if (['pay','build','upgrade','sell'].includes(e.type)) changedPlots.add(e.plotId);
      if (e.type==='waveClear') close(active.get(e.globalIndex),'clear');
    }
    // Same investment measure as fun-metrics. A sale and replacement can arrive together.
    // Boosts consume cash without raising invested capital, so income here is net of boosts.
    if (reset) {
      capital.clear();
      for (const p of s.plots) if (p.towerId!==null) changedPlots.add(p.id);
    }
    for (const id of changedPlots) {
      const plot=s.plots.find(p=>p.id===id);
      const value=plot.paid+(s.towers.find(t=>t.id===plot.towerId)?.invested??0);
      debit+=value-(capital.get(id)??0);
      capital.set(id,value);
    }
    if (!reset) {
      spent+=debit;
      income+=s.money-wallet+debit-refunds;
    }
    wallet=s.money;
    // A chapter vacuum is an immediate full-value collection outside of combat.
    const cleared=batch.some(e=>e.type==='chapterClear'||e.type==='victory');
    if (cleared) {
      if (waves.length) waves.at(-1).collected+=s.stats.collected-lastCollected-picked;
      endChapter('clear');
    }
    lastCollected=s.stats.collected;
  }
  function endChapter(result) {
    chapters.push({chapter:s.chapter,result,seconds:f(seconds-chStart,2),retries:chapterRetries,
      levelUps,targetUps:stageLevelTarget(s.chapter,tuning),peak,spent,income,boostPaid,spentPct:income>0?100*spent/income:null,
      mirrors:s.towers.filter(t=>t.type==='mirror').length,
      leaks:chapterLeaks,keptLeaks:s.stats.chapterStats.leaks,
      bossFirst:result==='clear' && !!bossWave && !bossFailures,bossLeaks,...snapshot(sim)});
  }
  events(sim.drainEvents());
  while (true) {
    if (chapters.at(-1)?.chapter===end) break;
    if (s.phase==='lost') {
      losses++; if (s.chapter>=start) selectedLosses++;
      if (bossWave && latest===bossWave) bossFailures++;
      for (const row of active.values()) close(row,row.wave===latest?'lost':'interrupted');
      const n=retriesByWave.get(latest)??0;
      if (n>=5) { endChapter('gave-up'); break; }
      chapterRetries++; retriesByWave.set(latest,n+1);
      // After two losses on the same wave, rebuild from the chapter checkpoint once.
      // This also recovers a nearly empty barn carried into a later wave's checkpoint.
      const from=n>=1 && !restarted?'chapter':'wave';
      if (from==='chapter') restarted=true;
      failures.at(-1).retryFrom=from;
      const result=sim.cmd({type:'retry',from});
      if (!result.ok) throw Error(from+' checkpoint retry failed: '+result.reason);
      origin.clear(); routes.clear(); recentBites.length=0; latest=0; events(sim.drainEvents());
    }
    if (s.phase==='chapterClear') origin.clear();
    bot.tick(0.1);
    events(sim.drainEvents());
    // Six fixed ticks retain the browser movement cadence. Drain at wave boundaries
    // within the batch so timestamps and final wallet snapshots include the exact tick.
    for (let i=0;i<6;i++) {
      if (s.hero.padPlotId && s.hero.armT>=PAD.arm-1e-9) {
        const tower=s.towers.find(t=>t.plotId===s.hero.padPlotId);
        bankBeforePayment=Math.max(0,(tower?.overdrive??0)-(replayCountdown?0:DT));
      }
      const n=sim.step(1/60);
      ticks+=n; seconds=ticks/60; peak=Math.max(peak,s.enemies.length);
      const batch=sim.drainEvents();
      if (batch.length) events(batch);
      if (!n || ['lost','perk','victory','chapterClear'].includes(s.phase)) break;
    }
    if (seconds>30000) throw Error('Exceeded 500 simulated minutes');
  }
  const relevant=chapters.filter(c=>c.chapter>=start);
  const finished=relevant.at(-1)?.chapter===end && relevant.at(-1)?.result==='clear';
  const selectedWaves=waves.filter(w=>w.ch>=start);
  const xpContext={data:{WAVES,TUNING:tuning}};
  return {seed,skill,chapters:relevant,waves:probe?[]:selectedWaves,seconds:relevant.length?f(seconds-firstSelected,2):0,
    simSeconds:seconds,losses:selectedLosses,warmupLosses:losses-selectedLosses,stoppedAt:s.chapter,finished,level:s.hero.level,
    maxWaveRetries:Math.max(0,...retriesByWave.values()),
    ups:s.hero.level-levelStart,firstLevel,failures,coverage,perks:s.stats.picks,leaks:selectedWaves.reduce((n,w)=>n+w.leaks,0),
    xpEarned:Array.from({length:s.hero.level-1},(_,i)=>xpNext(xpContext,i+1)).reduce((a,b)=>a+b,0)+s.hero.xp};
}

async function pool(jobs) {
  const out=new Array(jobs.length);
  let index=0;
  async function lane() {
    const worker=new Worker(new URL(import.meta.url),{workerData:'balance'});
    try {
      while (index<jobs.length) {
        const k=index++;
        out[k]=await new Promise((resolve,reject)=>{
          function done() { worker.off('error',fail); worker.off('exit',exit); worker.off('message',ok); }
          function ok(v) { done(); resolve(v); }
          function fail(e) { done(); reject(e); }
          function exit(n) { fail(Error('Worker exited '+n)); }
          worker.once('message',ok); worker.once('error',fail); worker.once('exit',exit);
          worker.postMessage(jobs[k]);
        });
      }
    } finally { await worker.terminate(); }
  }
  await Promise.all(Array.from({length:Math.min(2,jobs.length)},lane));
  return out;
}
let simulated=0;
async function sample(o,tuning,selected,end=o.end,probe=false) {
  const jobs=selected.flatMap(skill=>Array.from({length:o.skillSeeds?.[skill]??o.seeds},(_,i)=>({ ...o,end,seed:i+1,skill,tuning,probe })));
  const state=await machineState();
  if (state!=='OK') throw Error('Shared PC state '+state+'; balance batch deferred.');
  const runs=await pool(jobs);
  simulated+=runs.reduce((n,r)=>n+r.simSeconds,0);
  return runs;
}
function chapterMetrics(runs,skill,ch) {
  const group=runs.filter(r=>r.skill===skill);
  const rows=group.flatMap(r=>r.chapters.filter(c=>c.chapter===ch));
  const wins=rows.filter(c=>c.result==='clear');
  return {n:group.length,clears:wins.length,clean:wins.filter(c=>!c.retries).length,
    bosses:wins.filter(c=>c.bossFirst).length,bossLeaks:rows.reduce((n,c)=>n+c.bossLeaks,0),
    targetUps:rows[0]?.targetUps??stageLevelTarget(ch),hp:median(wins.map(c=>c.hp)),levelUps:median(wins.map(c=>c.levelUps)),
    spentPct:median(wins.map(c=>c.spentPct).filter(Number.isFinite)),leaks:mean(rows.map(c=>c.leaks)),
    wallet:mean(wins.map(c=>c.money)),towers:mean(wins.map(c=>c.towers)),
    minutes:wins.length?mean(wins.map(c=>c.seconds/60)):null,
    retries:mean(rows.map(c=>c.retries)),perfect:wins.filter(c=>!c.keptLeaks).length};
}
function checks(o,runs) {
  const misses=[];
  const full=o.start===1 && o.end===5;
  for (const r of runs) {
    const tag=r.skill+'/'+r.seed;
    if (!r.finished) misses.push(tag+' stopped in chapter '+r.stoppedAt);
    if (o.start===1 && r.firstLevel!==1) misses.push(tag+' first level-up wave '+r.firstLevel);
    if (r.skill==='normal' && full && r.losses>1) misses.push(tag+' '+r.losses+' retries (budget 1)');
    for (const c of r.chapters) if (c.peak>peakLimit(c.chapter))
      misses.push(tag+' ch'+c.chapter+' peak '+c.peak+' (limit '+peakLimit(c.chapter)+')');
    if (r.coverage.air) for (const [lane,towers] of Object.entries(r.coverage.air)) {
      if (!towers.length) misses.push(tag+' no anti-air covering '+lane+' at wave 44 start');
    }
    for (const [lane,traps] of Object.entries(r.coverage.firstMoles)) {
      if (!traps.length) misses.push(tag+' no leaf trap reaching '+lane+' at its first mole');
    }
    if (r.skill==='good' && r.losses) misses.push(tag+' '+r.losses+' losses (budget 0)');
    if (r.skill==='lazy') {
      const early=r.chapters.filter(c=>c.chapter<=3).reduce((n,c)=>n+c.retries,0);
      if (early>1) misses.push(tag+' '+early+' early losses (budget 1)');
    }
  }
  if (full) {
    const normal=runs.filter(r=>r.skill==='normal' && r.finished);
    const minutes=median(normal.map(r=>r.seconds/60));
    if (minutes!==null && outside(minutes,55,62)) misses.push('normal median '+f(minutes)+' min (target 55–62)');
    const losses=runs.filter(r=>r.skill==='lazy').flatMap(r=>r.chapters);
    const early=losses.filter(c=>c.chapter<=3).reduce((n,c)=>n+c.retries,0);
    const late=losses.filter(c=>c.chapter>=4).reduce((n,c)=>n+c.retries,0);
    if (early && early>=late) misses.push('lazy losses early '+early+', late '+late+' (majority in chapters 4–5)');
  }
  for (let ch=o.start;ch<=o.end;ch++) {
    const m=chapterMetrics(runs,'normal',ch);
    if (!m.n) continue;
    const hp=targetBarn(ch);
    if (m.hp===null || outside(m.hp,hp-15,hp+15)) misses.push('normal ch'+ch+' median clear HP '+m.hp+' (target '+hp+'±15)');
    if (m.levelUps===null || outside(m.levelUps,m.targetUps-1,m.targetUps+1)) misses.push('normal ch'+ch+' median level-ups '+m.levelUps+' (authored target '+m.targetUps+'±1)');
    if (ch===5 && (m.spentPct===null || m.spentPct<80)) misses.push('normal ch5 investment/income '+f(m.spentPct??0)+'% (target ≥80%)');
  }
  return misses;
}
const waveKeys=['seconds','leaks','hp','money','towers','dps','hero','kills','collected','auto','stolen'];
function rowText(rows) {
  const vals=waveKeys.map(k=>f(mean(rows.map(r=>r[k]))));
  vals.splice(5,0,Array.from({length:5},(_,i)=>f(mean(rows.map(r=>r.levels[i])))).join('/'));
  return vals.join(',');
}
function report(o,runs) {
  console.log('v1.1 normal medians: 55–62 minutes including retries, authored stage level-ups ±1, barn 90/80/70/60/50 ±15 HP, ch5 investment/income ≥80%.');
  console.log('Investment includes partial upgrades. Income excludes sale refunds and is net of Lv5 boost debits. Peak ≤110 in chapter 1 and ≤160 thereafter in every run.');
  console.log('Leak totals include failed attempts. bossFirst counts first-attempt boss-wave clears.');
  console.log('Rules '+RULES_VERSION+', difficulty '+o.difficulty+'. Spawn intervals scale by chapter. Delays and boss counts retain their authored values.');
  console.log('TUNING '+JSON.stringify(TUNING));
  console.log('Spawn windows by chapter (min..max seconds): '+WAVES.map((_,i)=>{
    const windows=spawnWindows(i,TUNING.countMul[i],TUNING.intervalMul?.[i]??1);
    return f(Math.min(...windows))+'..'+f(Math.max(...windows));
  }).join(' | '));
  console.log('Scheduled animals by chapter (authored → tuned, before summons and event toads): '+WAVES.map((waves,i)=>{
    const groups=waves.flatMap(w=>w.groups);
    const raw=groups.reduce((n,g)=>n+g.count,0);
    const tuned=waves.reduce((sum,w,j)=>sum+w.groups.reduce((n,g)=>n+scheduledCount(i,j,g,TUNING.countMul[i]),0),0);
    return raw+' → '+tuned;
  }).join(' | '));
  for (const skill of new Set(runs.map(r=>r.skill))) {
    const group=runs.filter(r=>r.skill===skill);
    const finished=group.filter(r=>r.finished);
    console.log('MEAN '+skill+' n='+group.length+' cleared='+finished.length+
      ' firstTry='+finished.filter(r=>!r.losses).length+'/'+group.length+' completed minutes='+
      (finished.length?f(mean(finished.map(r=>r.seconds/60)),2):'n/a')+' losses='+f(mean(group.map(r=>r.losses)))+
      ' level-ups='+ (finished.length?f(mean(finished.map(r=>r.ups))):'n/a')+
      ' final wallet='+(finished.length?f(mean(finished.map(r=>r.chapters.at(-1).money)),0):'n/a'));
    for (let n=o.start;n<=o.end;n++) {
      const m=chapterMetrics(runs,skill,n);
      console.log('  ch'+n+' cleared='+m.clears+'/'+m.n+' firstTry='+m.clean+'/'+m.n+' bossFirst='+m.bosses+'/'+m.n+
        ' min='+(m.minutes===null?'n/a':f(m.minutes,2))+' target~'+targetMinutes[n-1]+' retries='+f(m.retries)+
        ' medianHP='+(m.hp===null?'n/a':f(m.hp))+' medianUps='+m.levelUps+' medianInvest%='+f(m.spentPct??0)+' leaks='+f(m.leaks)+' leakyClears='+(m.clears-m.perfect)+'/'+m.clears+
        ' wallet='+(m.clears?f(m.wallet,0):'n/a')+' towers='+(m.clears?f(m.towers):'n/a'));
    }
  }
  const misses=checks(o,runs);
  for (const miss of misses) console.log('CHECKS MISSED '+miss);
  if (!misses.length) console.log('CHECKS PASSED');
  for (const r of runs) {
    console.log('RUN '+r.skill+'/'+r.seed+' '+(r.finished?'cleared':'gave-up')+' '+f(r.seconds/60,2)+' min losses='+r.losses+
      ' maxRetriesOnOneWave='+r.maxWaveRetries+' warmupLosses='+r.warmupLosses+' level-ups='+r.ups+' firstUp='+r.firstLevel+
      ' wallet='+r.chapters.at(-1)?.money+' perks='+r.perks.join(','));
    console.log('Chapters (chapter result minutes retries hp): '+r.chapters.map(c=>[c.chapter,c.result,f(c.seconds/60,2),c.retries,c.hp].join('/')).join(' '));
    const last=r.chapters.find(c=>c.chapter===5);
    if (last) console.log('Ch5 investments='+last.spent+' boost acorns='+last.boostPaid+
      ' gross income='+ (last.income+last.boostPaid)+' mirrors='+last.mirrors+' peak='+last.peak);
    console.log('Coverage (first wave 44 start, first mole on each route): '+JSON.stringify(r.coverage));
    if (r.failures.length) console.log('Losses (wave, reason, last 90 seconds of barn damage): '+JSON.stringify(r.failures));
  }
  if (o.quiet) return;
  console.log('Wave rows: wave.attempt outcome seconds,leaks,hp,wallet,towers,L1/L2/L3/L4/L5,DPS,hero,kills,picked,auto,stolen');
  for (const r of runs) {
    console.log('WAVES '+r.skill+'/'+r.seed);
    for (const w of r.waves) console.log(w.wave+'.'+w.attempt+' '+w.result+' '+rowText([w]));
  }
  for (const skill of new Set(runs.map(r=>r.skill))) {
    const waves=runs.filter(r=>r.skill===skill).flatMap(r=>r.waves);
    console.log('WAVE MEANS '+skill+' (all attempts)');
    for (const n of new Set(waves.map(w=>w.wave))) {
      const items=waves.filter(w=>w.wave===n);
      console.log('  w'+n+' n='+items.length+' '+rowText(items));
    }
  }
}

// Bosses and v2.1 crowned packs keep their authored count, as in the sim's groupCount (src/sim/waves.js).
export function scheduledCount(ch,wave,g,count) {
  return ENEMIES[g.enemy].boss || g.pack || (ch===0 && wave===0 && g.startD!==undefined)
    ? g.count : Math.max(1,Math.round(g.count*count));
}
function spawnWindows(i,count,interval) {
  return WAVES[i].map((w,j)=>Math.max(...w.groups.map(g=>{
    const n=scheduledCount(i,j,g,count);
    return g.delay+(n-1)*g.interval*interval;
  })));
}
const knobs=['countMul','intervalMul','coinMul','chapterHpMul','bossHpMul'];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const outside=(x,low,high)=>Math.max(0,low-x,x-high);
async function atomicWrite(file,content) {
  const temp=new URL(file.href+'.tmp');
  await writeFile(temp,content,'utf8'); await rename(temp,file);
}
async function tuneKey() {
  const hash=createHash('sha256').update('normal story / seeds 1-3 / economy pass / rules '+RULES_VERSION);
  for (const path of ['../src/sim/','../src/data/']) {
    const dir=new URL(path,import.meta.url);
    for (const name of (await readdir(dir)).sort()) {
      if (name.endsWith('.js') && name!=='tuning.js') hash.update(await readFile(new URL(name,dir)));
    }
  }
  const program=await readFile(new URL(import.meta.url),'utf8');
  return hash.update(program.slice(program.indexOf('function snapshot('),program.indexOf('async function pool('))).digest('hex');
}
function prefixKey(tuning,ch) {
  // Evolution prices also depend on the counts in the next milestone's stage.
  return JSON.stringify(Object.entries(tuning).map(([key,value])=>
    [key,Array.isArray(value) && key!=='xpBase' && key!=='countMul' ? value.slice(0,ch) : value]));
}
// Search around the installed curve. A count change preserves the spawn span when
// possible, so a harder crowd does not automatically make the campaign longer.
function crowd(ch,base,count,gap) {
  count=f(clamp(count,0.25,16),2);
  gap??=base[1]*base[0]/count;
  const [lo,hi]=spawnLimits[ch-1];
  let best=null, delta=Infinity;
  for (let n=5;n<=150;n++) {
    const interval=n/100;
    const windows=spawnWindows(ch-1,count,interval);
    if (windows.some(v=>v<lo-1e-8 || v>hi+1e-8)) continue;
    if (Math.abs(interval-gap)<delta) { best=[count,interval,...base.slice(2)]; delta=Math.abs(interval-gap); }
  }
  return best;
}

function probeScore(runs,ch) {
  const normal=runs.filter(r=>r.skill==='normal'), lazy=runs.filter(r=>r.skill==='lazy');
  const m=chapterMetrics(normal,'normal',ch);
  const hp=targetBarn(ch);
  let cost=1500*runs.filter(r=>!r.finished).length + 5*outside(m.hp??0,hp-15,hp+15)
    + 35*outside(m.levelUps??0,m.targetUps-1,m.targetUps+1);
  for (const r of runs) {
    if (r.firstLevel!==1) cost+=200;
    if (r.skill==='good') cost+=250*r.losses;
    if (r.skill==='normal') cost+=200*Math.max(0,r.losses-1);
    cost+=12*Math.max(0,(r.chapters.at(-1)?.peak??0)-peakLimit(ch));
  }
  if (ch===5) {
    cost+=30*outside(median(normal.map(r=>r.seconds/60))??0,55,62);
    cost+=3*Math.max(0,80-(m.spentPct??0));
  }
  for (const r of lazy) {
    const early=r.chapters.filter(c=>c.chapter<=3).reduce((n,c)=>n+c.retries,0);
    cost+=140*Math.max(0,early-1);
  }
  return cost+0.5*Math.abs((m.hp??0)-hp)+1.5*Math.abs((m.minutes??0)-targetMinutes[ch-1]);
}
function chapterPasses(runs,ch) {
  return checks({start:1,end:ch},runs).length===0;
}

function tuningSource(tuning,stamp,headline) {
  const entries=Object.entries(tuning).map(([key,value])=>
    '  '+key+': '+JSON.stringify(value).replaceAll(',',', ')+',');
  return ['// '+stamp+' | Rules '+RULES_VERSION+', campaign-prefix probes from installed tuning, seeds 1–3.',
    '// '+headline,'// Chapter order is the story order, from the barn to the first snow.',
    'export const TUNING = {',...entries,'};',''].join('\n');
}

async function tune(o) {
  if (o.difficulty!=='normal') throw Error('--tune calibrates normal difficulty');
  const tuning=structuredClone(TUNING);
  const key=await tuneKey(), path=new URL('balance-progress-5.json',outDir);
  await mkdir(outDir,{recursive:true});
  let log={key,probes:{},chosen:[]};
  try {
    const saved=JSON.parse(await readFile(path,'utf8'));
    if (saved.key===key) log=saved;
  } catch (err) { if (err.code!=='ENOENT') throw err; }
  const save=()=>atomicWrite(path,JSON.stringify(log)+'\n');
  let left=o.probes;
  for (let ch=o.start;ch<=o.end;ch++) {
    const i=ch-1, base=knobs.map(k=>tuning[k][i]);
    // A candidate is one five-knob setting, measured across all nine runs.
    // Reserve slots for the final chapters even if an early chapter has no exact fit.
    const budget=Math.min([7,7,8,8,10][i],left-(o.end-ch)), seen=new Map();
    function assign(params) { knobs.forEach((k,j)=>{tuning[k][i]=params[j];}); }
    async function probe(params) {
      if (!params || seen.size>=budget || seen.has(params.join('/'))) return;
      assign(params);
      const id=prefixKey(tuning,ch);
      let entry=log.probes[id];
      if (!entry || entry.runs.length!==9) {
        const fresh=await sample({...o,start:1,seeds:3},tuning,skills,ch,true);
        entry={params,runs:fresh.map(({waves,perks,...r})=>r)};
        log.probes[id]=entry;
        await save();
      }
      seen.set(params.join('/'),entry);
      const m=chapterMetrics(entry.runs,'normal',ch);
      console.log('ch'+ch+' #'+seen.size+' ['+params+'] normal clean='+m.clean+'/3 hp='+f(m.hp??0)+
        ' leakFree='+m.perfect+' wallet='+f(m.wallet,0)+' bossFirst='+m.bosses+'/3 losses good | normal | lazy '+
        skills.map(skill=>entry.runs.filter(r=>r.skill===skill).map(r=>r.losses).join('/')).join(' | '));
      return entry;
    }
    const rank=(a,b)=>Number(chapterPasses(b.runs,ch))-Number(chapterPasses(a.runs,ch)) ||
      a.runs.filter(r=>!r.finished).length-b.runs.filter(r=>!r.finished).length ||
      probeScore(a.runs,ch)-probeScore(b.runs,ch);
    const best=()=>[...seen.values()].sort(rank)[0];
    await probe(base);
    for (let round=1;round<budget && !chapterPasses(best().runs,ch);round++) {
      const lead=best(), a=[...lead.params], m=chapterMetrics(lead.runs,'normal',ch);
      const current=lead.runs.flatMap(r=>r.chapters.filter(c=>c.chapter===ch));
      const bossLoss=current.some(c=>c.bossLeaks && (c.result!=='clear' || c.bossLeaks>1)) ||
        lead.runs.some(r=>r.skill!=='lazy' && r.chapters.some(c=>c.chapter===ch && c.bossLeaks));
      const direction=(m.clean>=2 && (m.hp??0)>=targetBarn(ch))?1:-1;
      const at=(k,n)=>a.map((x,j)=>j===k?f(n,3):x);
      const alternatives=[a];
      if (bossLoss) alternatives.push(at(4,clamp(a[4]*0.75,0.4,5)));
      const hardest=direction>0;
      const big=hardest && (m.hp??0)>94;
      const steps=big?[0.42,0.22,0.65]:[0.16,0.32,0.08];
      alternatives.push(crowd(ch,a,a[0]+direction*steps[0]));
      if (ch<=3 && m.clean===3 && m.bosses===3 && big && !bossLoss) {
        alternatives.push(at(4,clamp(a[4]*1.2,0.4,5)));
      }
      if (ch===5 && m.spentPct!==null && m.spentPct<80) alternatives.push(at(2,clamp(a[2]*0.85,0.05,2)));
      if (direction<0 && m.wallet<500) alternatives.push(at(2,clamp(a[2]+0.03,0.05,2)));
      for (const step of steps.slice(1)) alternatives.push(crowd(ch,a,a[0]+direction*step));
      alternatives.push(crowd(ch,a,a[0],a[1]-direction*0.09),
        at(3,clamp(a[3]*(1+direction*(big?0.48:0.18)),0.25,12)),
        crowd(ch,a,a[0]-direction*0.07,a[1]-direction*0.025),
        at(3,clamp(a[3]*(1+direction*0.3),0.25,12)));
      // Try adjacent brackets when the current best is on a boundary.
      for (const step of [0.02,0.04,0.08,0.12,0.22]) {
        alternatives.push(crowd(ch,a,a[0]-step,a[1]),crowd(ch,a,a[0]+step,a[1]),
          crowd(ch,a,a[0],a[1]+step),crowd(ch,a,a[0],a[1]-step));
      }
      const next=alternatives.find(p=>p && !seen.has(p.join('/')));
      if (!next) break;
      await probe(next);
    }
    const winner=best();
    left-=seen.size;
    assign(winner.params);
    log.chosen[i]=winner.params; await save();
    console.log('SELECT ch'+ch+' '+winner.params.join(' ')+' checks '+(chapterPasses(winner.runs,ch)?'passed':'missed'));
    if (ch===o.end) {
      const n=winner.runs.filter(r=>r.skill==='normal' && r.finished);
      const stamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
      const headline=n.length+'/3 normal clears through ch'+ch+', '+f(mean(n.map(r=>r.seconds/60)),2)+
        ' min, '+f(mean(n.map(r=>r.ups)))+' level-ups, '+f(mean(n.map(r=>r.chapters.at(-1).money)),0)+' acorns.';
      await atomicWrite(tuningFile,tuningSource(tuning,stamp,headline));
    }
  }
}
export async function runBalance(argv) {
  const o=parse(argv), now=performance.now();
  simulated=0;
  if (o.tune) await tune(o);
  else report(o,await sample(o,TUNING,o.skill==='all'?skills:[o.skill]));
  const real=(performance.now()-now)/1000;
  console.log('Speed '+f(simulated/real)+' simulated seconds/real second ('+f(simulated)+' sim s / '+f(real,2)+' real s, ≤2 workers)');
}
if (isMainThread && process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  await runBalance(process.argv.slice(2));
} else if (!isMainThread && workerData==='balance') {
  parentPort.on('message',job=>parentPort.postMessage(play(job)));
}
