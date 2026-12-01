// --snap constructs each stage's opening practice checkpoint independently. A loss ends that
// sample. The carry profile starts from a lazy bot's actual preceding clear checkpoint.
import { isMainThread, workerData } from 'node:worker_threads';
import { checkWaves, pressureIndex } from './validate-data.mjs';
import { stageDigest } from './stage-digest.mjs';
import { WAVES } from '../src/data/waves.js';
import { TUNING } from '../src/data/tuning.js';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { practiceSim } from '../src/game/practice.js';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { WAVE } from '../src/data/constants.js';
import { TARGETS, stageMinutesOf, fullCampaignMinutes, lazyPass, carryPass, mustClear, pressureStep, pressureEnds, FINAL_BARN, lateBites, goodClearsOk, LATE_GOOD_LOSSES } from './targets.mjs';
import { AUTHORED_STAGES, STORY_STAGES } from '../src/data/late.js';
import { STAGE_END, bump, decide, median, parseRange, runJobs, serveJobs } from './fun-metrics.mjs';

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

const WORKERS=4;

// The board a sample starts from (a carry sample plays on as the lazy bot).
export const boardOptions=(seed,profile)=>({seed,skill:profile==='carry' ? 'lazy' : profile,manualUpgrade:true,nearTowers:true,holdIntro:true,
  data:{jackpots:profile!=='good'}});

function sample({stage,seed,profile,save,keepNext}) {
  const options=boardOptions(seed,profile);
  const sim=save ? createSim({...options,save}) : practiceSim(stage,options);
  if (sim.state.chapter!==stage) throw Error('Unexpected carry checkpoint');
  const opening=sim.save(), openingIncome=opening.checkpoints.wave.income;
  const inputHash=stageDigest(stage,seed,opening,WAVES,TUNING);
  const openingJackpots=sim.state.towers.reduce((sum,t)=>sum+[t.levelRoll,...t.starUps].filter(r=>r?.jackpot).length,0);
  const meter=collectionMeter();
  const s=sim.state, bot=createBot(sim,{seed,skill:options.skill});
  sim.cmd({type:'skipIntro'});
  const start=s.t, stats=s.stats.chapterStats;
  const bites={};
  let peak=0, army=0, firstSpin=null, jackpots=openingJackpots, crest=0, periodKills=0, bucket=0;
  let packetWindows=0;
  for (let decision=0;decision<6000;decision++) {
    decide(sim,bot,events=>{
      peak=Math.max(peak,s.enemies.length);
      for (const e of events) {
        meter.event(e,s.t);
        if (e.type==='starRoll') { firstSpin??=s.wave.latest; if (e.jackpot) jackpots++; }
        if (e.type==='jackpot') jackpots++;
        if (e.type==='kill') periodKills++;
        if (e.type==='leak') bump(bites,e.enemy,e.bite);
      }
      if (Math.floor((s.t-start)/4)>bucket) {
        crest=Math.max(crest,periodKills);
        if (periodKills>=15 && periodKills<=25) packetWindows++;
        meter.killsInWindow(periodKills);
        periodKills=0; bucket++;
      }
    });
    if (!army && s.wave.latestIndex>=2) army=s.towers.reduce((a,t)=>a+t.invested,0);
    if (STAGE_END.has(s.phase)) break;
  }
  const minutes=(s.t-start)/60, cleared=['chapterClear','victory'].includes(s.phase);
  if (!cleared && s.phase!=='lost') throw Error('Stage '+stage+' exceeded the short-check limit');
  const closedIncome=sim.checkpoints.wave.income;
  const barn=s.barn.hp, wave=s.wave.latest;
  let nextOpening;
  if (keepNext && cleared) {
    const result=sim.cmd({type:'nextChapter'});
    if (!result.ok) throw Error('Cannot carry the lazy board into stage '+(stage+1));
    nextOpening=sim.save();
  }
  return {stage,seed,profile,cleared,nextOpening,openingIncome,closedIncome,barn,killsMin:stats.kills/minutes,peak,minutes,crest,packetWindows,quietWindows:meter.gaps,inputHash,army,firstSpin,jackpots,bites,wave};
}

if (!isMainThread && workerData?.stage) serveJobs(sample);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const opts=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
  const usage='node tools/stage-check.mjs --snap [--chapters=1-20 | --until=20] [--profiles=normal,good,lazy,carry] [--from=1] [--seeds=2] [--json=file] [--record]';
  if ('help' in opts) { console.log(usage); process.exit(0); }
  const firstSeed=Number(opts.from??1);
  const range=parseRange(opts.chapters ?? '1-'+(opts.until??TARGETS.length),TARGETS.length);
  const profiles=(opts.profiles ?? 'normal,good,lazy,carry').split(',');
  if (!range || profiles.some(p=>!['normal','good','lazy','carry'].includes(p))
      || !Number.isSafeInteger(firstSeed) || firstSeed<1 || Number(opts.seeds ?? 2)!==2) throw Error(usage);
  const {from,end}=range, seeds=[firstSeed,firstSeed+1];
  if ('record' in opts) {
    const errors=checkWaves();
    if (errors.length) throw Error(errors.join('\n'));
  }
  const jobs=seeds.flatMap(seed=>TARGETS.flatMap((_,i)=>i+1>=from && i+1<=end ?
    profiles.filter(p=>p!=='carry').map(profile=>({stage:i+1,seed,profile})) : []));
  const carryStages=profiles.includes('carry') ? [2,3].filter(n=>from<=n && n<=end) : [];
  for (const stage of carryStages) for (const seed of seeds) {
    let source=jobs.find(j=>j.stage===stage-1 && j.profile==='lazy' && j.seed===seed);
    if (!source) { source={stage:stage-1,profile:'lazy',seed}; jobs.push(source); }
    source.keepNext=true;
  }
  const url=new URL(import.meta.url);
  const rows=await runJobs(url,jobs,{stage:true},WORKERS);
  const carryJobs=[];
  for (const stage of carryStages) for (const seed of seeds) {
    const source=rows.find(r=>r.stage===stage-1 && r.seed===seed && r.profile==='lazy');
    if (!source?.nextOpening) {
      console.error('No lazy clear to carry from stage '+(stage-1)+' seed '+seed);
      process.exitCode=1; continue;
    }
    source.nextInputHash=stageDigest(stage,seed,source.nextOpening,WAVES,TUNING);
    carryJobs.push({stage,seed,profile:'carry',save:source.nextOpening});
  }
  for (const carry of await runJobs(url,carryJobs,{stage:true},WORKERS)) {
    const source=rows.find(r=>r.stage===carry.stage-1 && r.seed===carry.seed && r.profile==='lazy');
    if (carry.inputHash!==source.nextInputHash || carry.openingIncome!==source.closedIncome)
      throw Error('Lazy handoff changed between stages '+source.stage+' and '+carry.stage);
    rows.push(carry);
  }
  for (const row of rows) delete row.nextOpening;
  for (const row of rows.filter(r=>r.cleared && ['normal','good'].includes(r.profile) && r.stage<end)) {
    const next=rows.find(r=>r.stage===row.stage+1 && r.profile===row.profile && r.seed===row.seed);
    if (next && row.closedIncome<next.openingIncome) {
      console.error('Stage',row.stage,row.profile,'seed',row.seed,'earned',row.closedIncome-row.openingIncome,
        'acorns; next opening credits',next.openingIncome-row.openingIncome);
      process.exitCode=1;
    }
  }
  if (opts.json) writeFileSync(opts.json,JSON.stringify(rows,null,2));
  const report=[];
  for (let stage=from;stage<=end;stage++) for (const profile of profiles) {
    const pair=rows.filter(r=>r.stage===stage && r.profile===profile), target=TARGETS[stage-1];
    if (!pair.length) continue;
    const mid=k=>median(pair.map(r=>r[k]));
    const show=n=>Number(n.toFixed(2));
    const barn=mid('barn'), minutes=mid('minutes'), killsMin=mid('killsMin'), peak=Math.max(...pair.map(r=>r.peak));
    const clears=pair.filter(r=>r.cleared).length;
    // Late stages (targets.mjs LATE_CLEARS) are meant to bite: past the last must-clear stage a lost sample only has to leave
    // the barn in range, and the density gate applies to the samples that cleared. The duration gate reads the pair's median
    // (3.0.12: one seed of stage 8 ends 15 seconds early while the other runs long; the recorded snapshot is the pair's mean too).
    const pass=pair.length===2 && peak<=WAVE.fieldLimit && (profile==='normal' ? (!mustClear(stage) || clears===2) && barn>=target.barn[0] && barn<=target.barn[1] &&
      (stage<3 || stage>6 || pair.every(r=>r.packetWindows>0 && r.quietWindows>0)) &&
      pair.every(r=>(!r.cleared && !mustClear(stage)) || r.killsMin>=target.killsMin) &&
      (!pair.some(r=>r.cleared) || (minutes>=stageMinutesOf(stage)[0] && minutes<=stageMinutesOf(stage)[1])) :
      profile==='good' ? goodClearsOk(stage,clears) && pair.every(r=>r.jackpots===0) && (stage<STORY_STAGES || barn<=FINAL_BARN) :
      profile==='carry' ? pair.every(carryPass) : pair.every(r=>lazyPass(stage,r)));
    report.push({stage,profile,clears,killsMin:show(killsMin),peak,barn:show(barn),minutes:show(minutes),
      crest:mid('crest'),packets:mid('packetWindows'),quiet:mid('quietWindows'),army:mid('army'),result:pass?'PASS':'MISS'});
  }
  const normal=report.filter(r=>r.profile==='normal');
  // The authored stages never ease: the median barn only falls. A late barn is a boss leak or none, so it only has to stay bitten.
  if (normal.some((r,i)=>i && r.stage<=AUTHORED_STAGES && r.barn>normal[i-1].barn)) {
    console.error('Normal median barn HP increased between stages'); process.exitCode=1;
  }
  const summaries=TARGETS.map((_,i)=>{
    const pair=rows.filter(r=>r.stage===i+1 && r.profile==='normal');
    return pair.length ? {minutes:median(pair.map(r=>r.minutes)),army:median(pair.map(r=>r.army))} : null;
  });
  const pressure=pressureIndex(WAVES,TUNING,summaries);
  for (const r of normal) {
    const value=pressure[r.stage-1], previous=pressure[r.stage-2];
    r.pressure=Number(value.toFixed(2));
    if (!Number.isFinite(value) || value<previous*pressureStep(r.stage)) r.result='MISS';
    if (r.stage===STORY_STAGES && value<pressure[AUTHORED_STAGES]*pressureEnds) r.result='MISS';
  }
  console.table(report);
  const late=normal.filter(r=>r.stage>AUTHORED_STAGES);
  if (late.length===STORY_STAGES-AUTHORED_STAGES) {
    const label='Late stages '+(AUTHORED_STAGES+1)+'-'+STORY_STAGES+':';
    const bites=lateBites(late.map(r=>r.barn));
    console.log(label+' normal median barn untouched in',bites.untouched,'of',late.length,', mean',bites.mean.toFixed(1),bites.ok?'PASS':'MISS');
    if (!bites.ok) process.exitCode=1;
    if (profiles.includes('good')) {
      const lost=rows.filter(r=>r.profile==='good' && r.stage>AUTHORED_STAGES && !r.cleared).length;
      console.log(label+' jackpot-free good samples lost',lost,'of',seeds.length*late.length,lost<=LATE_GOOD_LOSSES?'PASS':'MISS');
      if (lost>LATE_GOOD_LOSSES) process.exitCode=1;
    }
  }
  if (report.some(r=>r.result==='MISS')) process.exitCode=1;
  if (from===1 && end===TARGETS.length && profiles.includes('normal')) {
    const minutes=rows.filter(r=>r.profile==='normal').reduce((sum,r)=>sum+r.minutes/2,0);
    console.log('Snapshot minutes',minutes.toFixed(2),'target',fullCampaignMinutes.join('–'));
    if (minutes<fullCampaignMinutes[0] || minutes>fullCampaignMinutes[1]) process.exitCode=1;
  }
  if ('record' in opts) {
    if (firstSeed!==1 || from!==1 || end!==TARGETS.length || !['normal','good','lazy','carry'].every(p=>profiles.includes(p)))
      throw Error('--record needs all stages, profiles and seeds 1 and 2');
    const measurements=rows.filter(r=>r.profile==='normal').map(r=>({
      stage:r.stage,seed:r.seed,inputHash:r.inputHash,cleared:r.cleared,openingIncome:r.openingIncome,closedIncome:r.closedIncome,
      barn:r.barn,killsMin:r.killsMin,
      peak:r.peak,minutes:r.minutes,army:r.army,packetWindows:r.packetWindows,quietWindows:r.quietWindows,
    }));
    for (const r of rows.filter(r=>r.profile!=='normal')) {
      const sample=measurements.find(row=>row.stage===r.stage && row.seed===r.seed);
      sample[r.profile]={cleared:r.cleared,barn:r.barn,peak:r.peak,jackpots:r.jackpots,
        killsMin:r.killsMin,minutes:r.minutes,openingIncome:r.openingIncome,closedIncome:r.closedIncome,inputHash:r.inputHash,
        ...(r.nextInputHash && {nextInputHash:r.nextInputHash})};
    }
    if (process.exitCode) throw Error('Snapshot gates failed; recording cancelled');
    writeFileSync(new URL('./stage-snapshots.json',import.meta.url),JSON.stringify(measurements,null,2)+'\n');
  }
}
