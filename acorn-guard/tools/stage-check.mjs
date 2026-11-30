// --snap constructs each stage's opening practice checkpoint independently. A loss ends that
// sample. No job can play an earlier stage, retry, or advance into a later stage.
import { isMainThread, workerData } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { practiceSim } from '../src/game/practice.js';
import { createBot } from '../src/sim/bot.js';
import { DT, WAVE } from '../src/data/constants.js';
import { TARGETS, stageMinutes, campaignMinutes } from './targets.mjs';
import { median, runJobs, serveJobs } from './fun-metrics.mjs';

function sample({stage,seed,profile}) {
  const sim=practiceSim(stage,{seed,combatPerks:profile==='good',manualUpgrade:true,nearTowers:true,holdIntro:true,data:{jackpots:profile!=='good'}});
  const s=sim.state, bot=createBot(sim,{seed,skill:profile});
  sim.cmd({type:'skipIntro'});
  const start=s.t, stats=s.stats.chapterStats;
  const bites={};
  let peak=0, army=0, firstSpin=null, jackpots=0, crest=0, periodKills=0, bucket=0;
  let packetWindows=0, quietWindows=0;
  for (let decision=0;decision<6000;decision++) {
    bot.tick(0.1);
    for (let tick=0;tick<6;tick++) {
      sim.step(DT);
      peak=Math.max(peak,s.enemies.length);
      if (['perk','chapterClear','victory','lost'].includes(s.phase)) break;
    }
    if (!army && s.wave.latestIndex>=2) army=s.towers.filter(t=>t.type!=='tree').reduce((a,t)=>a+t.invested,0);
    for (const e of sim.drainEvents()) {
      if (e.type==='starRoll') { firstSpin??=s.wave.latest; if (e.jackpot) jackpots++; }
      if (e.type==='kill') periodKills++;
      if (e.type==='leak') bites[e.enemy]=(bites[e.enemy]??0)+e.bite;
    }
    if (Math.floor((s.t-start)/4)>bucket) {
      crest=Math.max(crest,periodKills);
      if (periodKills>=15 && periodKills<=25) packetWindows++;
      if (periodKills===0) quietWindows++;
      periodKills=0; bucket++;
    }
    if (['chapterClear','victory','lost'].includes(s.phase)) break;
  }
  const minutes=(s.t-start)/60, cleared=['chapterClear','victory'].includes(s.phase);
  return {stage,seed,profile,cleared,barn:s.barn.hp,killsMin:stats.kills/minutes,peak,minutes,crest,packetWindows,quietWindows,army,firstSpin,jackpots,bites,wave:s.wave.latest};
}

if (!isMainThread && workerData?.stage) serveJobs(sample);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const opts=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
  const usage='node tools/stage-check.mjs --snap [--chapters=1-8 | --until=8] [--profiles=normal,good,lazy] [--from=1] [--seeds=2] [--json=file]';
  if ('help' in opts) { console.log(usage); process.exit(0); }
  const firstSeed=Number(opts.from??1);
  const selected=/^(\d+)(?:-(\d+))?$/.exec(opts.chapters ?? '1-'+(opts.until??8));
  const from=Number(selected?.[1]), end=Number(selected?.[2] ?? from);
  const profiles=(opts.profiles ?? 'normal').split(',');
  if (!(from>=1 && from<=end && end<=TARGETS.length) || profiles.some(p=>!['normal','good','lazy'].includes(p))
      || !Number.isSafeInteger(firstSeed) || firstSeed<1 || Number(opts.seeds ?? 2)!==2) throw Error(usage);
  const jobs=[firstSeed,firstSeed+1].flatMap(seed=>TARGETS.flatMap((_,i)=>i+1>=from && i+1<=end ?
    profiles.map(profile=>({stage:i+1,seed,profile})) : []));
  process.env.AG_WORKERS=String(Math.min(2,Number(process.env.AG_WORKERS)||2));
  const rows=await runJobs(new URL(import.meta.url),jobs,{stage:true});
  if (opts.json) writeFileSync(opts.json,JSON.stringify(rows,null,2));
  const report=[];
  for (let stage=from;stage<=end;stage++) for (const profile of profiles) {
    const pair=rows.filter(r=>r.stage===stage && r.profile===profile), target=TARGETS[stage-1];
    const mid=k=>median(pair.map(r=>r[k]));
    const show=n=>Number(n.toFixed(2));
    const barn=mid('barn'), minutes=mid('minutes'), killsMin=mid('killsMin'), peak=Math.max(...pair.map(r=>r.peak));
    const clears=pair.filter(r=>r.cleared).length;
    const pass=peak<=WAVE.fieldLimit && (profile==='normal' ? clears===2 && barn>=target.barn[0] && barn<=target.barn[1] &&
      killsMin>=target.killsMin && minutes>=stageMinutes[0] && minutes<=stageMinutes[1] :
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
