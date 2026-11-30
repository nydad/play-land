// --snap constructs each stage's opening practice checkpoint independently. A loss ends that
// sample. No job can play an earlier stage, retry, or advance into a later stage.
import { isMainThread, workerData } from 'node:worker_threads';
import { stageDigest } from './stage-digest.mjs';
import { WAVES } from '../src/data/waves.js';
import { TUNING } from '../src/data/tuning.js';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { DT, WAVE } from '../src/data/constants.js';
import { TARGETS, stageMinutes, campaignMinutes } from './targets.mjs';
import { median, runJobs, serveJobs } from './fun-metrics.mjs';

// A four-second lull begins after a kill crest and must end with another
// scheduled group entering the field. Opening walks and the tail of a stage do not qualify.
export function collectionMeter() {
  let crest=false,lastActivity=null,gaps=0;
  return {
    killsInWindow(n) { if (n>=15) crest=true; },
    event(e,time) {
      if (e.type==='kill') lastActivity=time;
      if (e.type==='spawn') {
        if (crest && e.origin==='scheduled' && lastActivity!==null && time-lastActivity>=4-1e-9) {
          gaps++; crest=false;
        }
        lastActivity=time;
      }
    },
    get gaps() { return gaps; }
  };
}

function sample({stage,seed,profile}) {
  const sim=practiceSim(stage,{seed,skill:profile,manualUpgrade:true,nearTowers:true,holdIntro:true,data:{jackpots:profile!=='good'}});
  const opening=sim.save(), openingIncome=opening.checkpoints.wave.income;
  const inputHash=stageDigest(stage,seed,opening,WAVES,TUNING);
  const openingJackpots=sim.state.towers.reduce((sum,t)=>sum+[t.levelRoll,...t.starUps].filter(r=>r?.jackpot).length,0);
  const meter=collectionMeter();
  const s=sim.state, bot=createBot(sim,{seed,skill:profile});
  sim.cmd({type:'skipIntro'});
  const start=s.t, stats=s.stats.chapterStats;
  const bites={}, origins=new Map(), receipts=WAVES[stage-1].map(()=>({}));
  const first=1+WAVES.slice(0,stage-1).reduce((sum,w)=>sum+w.length,0);
  let peak=0, army=0, firstSpin=null, jackpots=openingJackpots, crest=0, periodKills=0, bucket=0;
  let packetWindows=0;
  for (let decision=0;decision<6000;decision++) {
    bot.tick(0.1);
    for (let tick=0;tick<6;tick++) {
      sim.step(DT);
      peak=Math.max(peak,s.enemies.length);
      for (const e of sim.drainEvents()) {
        if (e.type==='spawn' && e.origin==='scheduled') {
          const owner=s.enemies.find(body=>body.id===e.id)?.wave;
          if (owner!==undefined) origins.set(e.id,owner-first);
        }
        if (e.type==='kill' || e.type==='leak') {
          const wave=origins.get(e.id);
          if (e.type==='kill' && wave!==undefined) {
            const row=receipts[wave], key=e.enemy+(e.elite?'*':'');
            row[key]=(row[key]??0)+1;
          }
          origins.delete(e.id);
        }
        meter.event(e,s.t);
        if (e.type==='starRoll') { firstSpin??=s.wave.latest; if (e.jackpot) jackpots++; }
        if (e.type==='jackpot') jackpots++;
        if (e.type==='kill') periodKills++;
        if (e.type==='leak') bites[e.enemy]=(bites[e.enemy]??0)+e.bite;
      }
      if (Math.floor((s.t-start)/4)>bucket) {
        crest=Math.max(crest,periodKills);
        if (periodKills>=15 && periodKills<=25) packetWindows++;
        meter.killsInWindow(periodKills);
        periodKills=0; bucket++;
      }
      if (['perk','chapterClear','victory','lost'].includes(s.phase)) break;
    }
    if (!army && s.wave.latestIndex>=2) army=s.towers.filter(t=>t.type!=='tree').reduce((a,t)=>a+t.invested,0);
    if (['chapterClear','victory','lost'].includes(s.phase)) break;
  }
  const minutes=(s.t-start)/60, cleared=['chapterClear','victory'].includes(s.phase);
  const closedIncome=sim.checkpoints.wave.income;
  return {stage,seed,profile,cleared,openingIncome,closedIncome,barn:s.barn.hp,killsMin:stats.kills/minutes,peak,minutes,crest,packetWindows,quietWindows:meter.gaps,inputHash,army,firstSpin,jackpots,bites,receipts,wave:s.wave.latest};
}

if (!isMainThread && workerData?.stage) serveJobs(sample);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const opts=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
  const usage='node tools/stage-check.mjs --snap [--chapters=1-8 | --until=8] [--profiles=normal,good,lazy] [--from=1] [--seeds=2] [--json=file] [--record]';
  if ('help' in opts) { console.log(usage); process.exit(0); }
  const firstSeed=Number(opts.from??1);
  const selected=/^(\d+)(?:-(\d+))?$/.exec(opts.chapters ?? '1-'+(opts.until??8));
  const from=Number(selected?.[1]), end=Number(selected?.[2] ?? from);
  const profiles=(opts.profiles ?? ('record' in opts ? 'normal,good,lazy' : 'normal')).split(',');
  if (!(from>=1 && from<=end && end<=TARGETS.length) || profiles.some(p=>!['normal','good','lazy'].includes(p))
      || !Number.isSafeInteger(firstSeed) || firstSeed<1 || Number(opts.seeds ?? 2)!==2) throw Error(usage);
  const jobs=[firstSeed,firstSeed+1].flatMap(seed=>TARGETS.flatMap((_,i)=>i+1>=from && i+1<=end ?
    profiles.map(profile=>({stage:i+1,seed,profile})) : []));
  process.env.AG_WORKERS=String(Math.min(4,Number(process.env.AG_WORKERS)||4));
  const rows=await runJobs(new URL(import.meta.url),jobs,{stage:true});
  for (const row of rows.filter(r=>r.cleared && r.profile!=='lazy' && r.stage<end)) {
    const next=rows.find(r=>r.stage===row.stage+1 && r.profile===row.profile && r.seed===row.seed);
    if (next && row.closedIncome<next.openingIncome) {
      console.error('Stage',row.stage,row.profile,'seed',row.seed,'earned',row.closedIncome-row.openingIncome,
        'acorns; next opening credits',next.openingIncome-row.openingIncome);
      process.exitCode=1;
    }
  }
  if (opts.json) writeFileSync(opts.json,JSON.stringify(rows,null,2));
  if ('record' in opts) {
    if (firstSeed!==1 || from!==1 || end!==TARGETS.length || !profiles.includes('normal'))
      throw Error('--record needs all normal stages and seeds 1 and 2');
    const measurements=rows.filter(r=>r.profile==='normal').map(r=>({
      stage:r.stage,seed:r.seed,inputHash:r.inputHash,cleared:r.cleared,openingIncome:r.openingIncome,closedIncome:r.closedIncome,
      barn:r.barn,killsMin:r.killsMin,
      peak:r.peak,minutes:r.minutes,army:r.army,packetWindows:r.packetWindows,quietWindows:r.quietWindows,
    }));
    for (const r of rows.filter(r=>r.profile!=='normal')) {
      const sample=measurements.find(row=>row.stage===r.stage && row.seed===r.seed);
      sample[r.profile]={cleared:r.cleared,barn:r.barn,peak:r.peak,jackpots:r.jackpots,
        openingIncome:r.openingIncome,closedIncome:r.closedIncome,inputHash:r.inputHash};
    }
    writeFileSync(new URL('./stage-snapshots.json',import.meta.url),JSON.stringify(measurements,null,2)+'\n');
  }
  const report=[];
  for (let stage=from;stage<=end;stage++) for (const profile of profiles) {
    const pair=rows.filter(r=>r.stage===stage && r.profile===profile), target=TARGETS[stage-1];
    const mid=k=>median(pair.map(r=>r[k]));
    const show=n=>Number(n.toFixed(2));
    const barn=mid('barn'), minutes=mid('minutes'), killsMin=mid('killsMin'), peak=Math.max(...pair.map(r=>r.peak));
    const clears=pair.filter(r=>r.cleared).length;
    const pass=peak<=WAVE.fieldLimit && (profile==='normal' ? clears===2 && barn>=target.barn[0] && barn<=target.barn[1] &&
      (stage<3 || stage>6 || pair.every(r=>r.packetWindows>0 && r.quietWindows>0)) &&
      pair.every(r=>r.killsMin>=target.killsMin && r.minutes>=stageMinutes[0] && r.minutes<=stageMinutes[1]) :
      profile==='good' ? clears===2 && pair.every(r=>r.jackpots===0) : stage===1 ? clears===2 : pair.every(r=>r.barn<100));
    report.push({stage,profile,clears,killsMin:show(killsMin),peak,barn:show(barn),minutes:show(minutes),
      crest:mid('crest'),packets:mid('packetWindows'),quiet:mid('quietWindows'),army:mid('army'),result:pass?'PASS':'MISS'});
  }
  console.table(report);
  if (report.some(r=>r.result==='MISS')) process.exitCode=1;
  if (from===1 && end===TARGETS.length && profiles.includes('normal')) {
    const minutes=rows.filter(r=>r.profile==='normal').reduce((sum,r)=>sum+r.minutes/2,0);
    console.log('Snapshot minutes',minutes.toFixed(2),'target',campaignMinutes.join('–'));
    if (minutes<campaignMinutes[0] || minutes>campaignMinutes[1]) process.exitCode=1;
  }
}
