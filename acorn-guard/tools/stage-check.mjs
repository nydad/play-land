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
import { ENEMIES } from '../src/data/enemies.js';
import { TARGETS, fullCampaignMinutes, lazyPass, carryPass, mustClear, pressureLow, densityPass, barnPass, durationPass, goodClearsOk, goodBarnOk, lateSummary, SPIKE_STAGE, SPIKE_AT, killWeight } from './targets.mjs';
import { AUTHORED_STAGES, STORY_STAGES, isLate } from '../src/data/late.js';
import { STAGE_END, bump, decide, median, parseRange, runJobs, serveJobs } from './fun-metrics.mjs';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { springDigest } from './stage-digest.mjs';
import { TARGETS_SPRING, GATE_SEEDS, springBarnPass, springKillsPass, springTarget, windowText } from './targets-spring.mjs';
import { boardFile } from './spring-boards.mjs';
import { CAMPAIGNS } from '../src/data/campaigns.js';
import { SPRING_STRENGTH } from '../src/data/spring/standin.js';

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
// The bite table a sample recorded (species -> barn), to a tenth: validate-data reads the non-boss share of the late samples from it.
const roundBites=bites=>Object.fromEntries(Object.entries(bites).map(([k,v])=>[k,Math.round(v*10)/10]));

// The board a sample starts from (a carry sample plays on as the lazy bot).
export const boardOptions=(seed,profile)=>({seed,skill:profile==='carry' ? 'lazy' : profile,manualUpgrade:true,nearTowers:true,holdIntro:true,
  data:{jackpots:profile!=='good'}});

function sample({stage,seed,profile,save,keepNext,digest}) {
  const options=boardOptions(seed,profile);
  const sim=save ? createSim({...options,save}) : practiceSim(stage,options);
  if (sim.state.chapter!==stage) throw Error('Unexpected carry checkpoint');
  const opening=sim.save(), openingIncome=opening.checkpoints.wave.income;
  // 3.8.0 봄숲: a 2부 sample (`digest`: its board file's 2부 data digest) binds that digest, the stage, the seed and its opening.
  const inputHash=digest ? createHash('sha256').update(JSON.stringify({digest,stage,seed,run:opening.run,opening:opening.checkpoints.wave})).digest('hex') :
    stageDigest(stage,seed,opening,WAVES,TUNING);
  const openingJackpots=sim.state.towers.reduce((sum,t)=>sum+[t.levelRoll,...t.starUps].filter(r=>r?.jackpot).length,0);
  const meter=collectionMeter();
  const s=sim.state, bot=createBot(sim,{seed,skill:options.skill});
  sim.cmd({type:'skipIntro'});
  const start=s.t, stats=s.stats.chapterStats;
  const bites={};
  let soldiers=0, peak=0, army=0, firstSpin=null, jackpots=openingJackpots, crest=0, periodKills=0, bucket=0;
  let packetWindows=0;
  for (let decision=0;decision<6000;decision++) {
    decide(sim,bot,events=>{
      peak=Math.max(peak,s.enemies.length);
      for (const e of events) {
        meter.event(e,s.t);
        if (e.type==='starRoll') { firstSpin??=s.wave.latest; if (e.jackpot) jackpots++; }
        if (e.type==='jackpot') jackpots++;
        if (e.type==='kill') { periodKills++; if (e.enemy==='soldierAnt') soldiers++; }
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
  // killsMin reads kills in ant-equivalents (targets.mjs killWeight); bodiesMin is the plain count.
  const killsEq=stats.kills+soldiers*(killWeight('soldierAnt')-1);
  return {stage,seed,profile,cleared,nextOpening,openingIncome,closedIncome,barn,killsMin:killsEq/minutes,bodiesMin:stats.kills/minutes,peak,minutes,crest,packetWindows,quietWindows:meter.gaps,inputHash,army,firstSpin,jackpots,bites,wave};
}

// The --snap samples of stages from-end for each profile and seed (rows in job order, carry rows last): the stage-2 and 3 carry samples
// start from the lazy sample's own clear of the stage before, which runs too when its profile is not listed. tools/freeze-check.mjs plays
// the same samples through here and compares them with the snapshot file.
export async function snapRows({from,end,profiles,seeds}) {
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
  return rows;
}

// The rows as --record writes them to tools/stage-snapshots.json: one per stage and seed with the normal sample's fields, the other
// profiles' under their names.
export function snapshotOf(rows) {
  const measurements=rows.filter(r=>r.profile==='normal').map(r=>({
    stage:r.stage,seed:r.seed,inputHash:r.inputHash,cleared:r.cleared,openingIncome:r.openingIncome,closedIncome:r.closedIncome,
    barn:r.barn,killsMin:r.killsMin,bites:roundBites(r.bites),
    peak:r.peak,minutes:r.minutes,army:r.army,packetWindows:r.packetWindows,quietWindows:r.quietWindows,
  }));
  for (const r of rows.filter(r=>r.profile!=='normal')) {
    const sample=measurements.find(row=>row.stage===r.stage && row.seed===r.seed);
    if (!sample) continue;
    sample[r.profile]={cleared:r.cleared,barn:r.barn,peak:r.peak,jackpots:r.jackpots,
      killsMin:r.killsMin,minutes:r.minutes,openingIncome:r.openingIncome,closedIncome:r.closedIncome,inputHash:r.inputHash,
      ...(r.profile==='good' && {bites:roundBites(r.bites)}),
      ...(r.nextInputHash && {nextInputHash:r.nextInputHash})};
  }
  return measurements;
}

// 3.8.0 봄숲 (M2-build §3.7 item 3): --campaign=spring --snap starts each 2부 stage from the good bot's own run (tools/spring-boards/<seed>.json,
// not practiceSim) and judges the normal samples by targets-spring.mjs. It refuses a board file whose 2부 data digest is not the current one
// (rerun spring-boards --write after every tuning step) and one written with jackpots (unless --jackpot-boards: a look, never the gate). The 1부
// path below is unchanged; freeze-check proves it.
const SPRING=CAMPAIGNS.spring;
function springBoards(seeds,jackpotBoards) {
  const digest=springDigest();
  return new Map(seeds.map(seed=>{
    const file=boardFile(seed);
    if (!existsSync(file)) throw Error('No board file for seed '+seed+': run node tools/spring-boards.mjs --write');
    const board=JSON.parse(readFileSync(file,'utf8'));
    if (board.digest!==digest) throw Error('Board file of seed '+seed+' is stale (digest '+board.digest.slice(0,12)+', data '+digest.slice(0,12)+'): rerun spring-boards --write');
    if (board.jackpots && !jackpotBoards) throw Error('Board file of seed '+seed+' was written with jackpots: rerun spring-boards --write (or pass --jackpot-boards for a look)');
    return [seed,board];
  }));
}
// The 1부 strength stage's leader leaks (tools/stage-snapshots.json, normal samples): [seed, {species: bite}].
function winterLeaderLeaks(stage) {
  const k=SPRING_STRENGTH[stage-1], rows=JSON.parse(readFileSync(new URL('./stage-snapshots.json',import.meta.url),'utf8'));
  return rows.filter(r=>r.stage===k).map(r=>[r.seed,Object.fromEntries(Object.entries(r.bites ?? {}).filter(([id])=>ENEMIES[id]?.boss))]);
}
const leaderText=bites=>Object.entries(bites).map(([id,b])=>id+' '+b).join('+') || '-';
async function springSnap(opts) {
  const profiles=(opts.profiles ?? 'normal,good,lazy').split(',');
  const seeds=opts.seeds ? opts.seeds.split(',').map(Number) : [...GATE_SEEDS];
  if (profiles.some(p=>!['normal','good','lazy'].includes(p)) || seeds.some(n=>!Number.isSafeInteger(n) || n<1))
    throw Error('node tools/stage-check.mjs --campaign=spring --snap [--profiles=normal,good,lazy] [--seeds=1,2,3,4,5,13] [--jackpot-boards] [--json=file] [--record]');
  const boards=springBoards(seeds,'jackpot-boards' in opts), stages=Array.from({length:SPRING.built},(_,i)=>i+1);
  const jobs=seeds.flatMap(seed=>stages.flatMap(stage=>profiles.map(profile=>({stage,seed,profile,save:boards.get(seed).boards[stage],digest:boards.get(seed).digest}))));
  const rows=await runJobs(new URL(import.meta.url),jobs,{stage:true},WORKERS);
  for (const r of rows) r.order=boards.get(r.seed).order;
  if (opts.json) writeFileSync(opts.json,JSON.stringify(rows,null,2));
  const report=[];
  for (const stage of stages) for (const profile of profiles) {
    const group=rows.filter(r=>r.stage===stage && r.profile===profile);
    const mid=k=>median(group.map(r=>r[k])), show=n=>Number(n.toFixed(2)), clears=group.filter(r=>r.cleared).length;
    const barn=mid('barn'), killsMin=mid('killsMin'), judged=profile==='normal' && springTarget(stage)!==null;
    // 3.9.0: stages 5-12 have no window yet (M3 brief G8: report the median barn), so their normal rows are reported, not judged.
    const pass=judged ? clears===group.length && springBarnPass(stage,barn) && springKillsPass(stage,killsMin) :
      profile==='good' ? clears===group.length : null;
    report.push({stage,profile,clears:clears+'/'+group.length,barn:show(barn),window:judged ? windowText(stage) : '',killsMin:show(killsMin),
      floor:judged ? TARGETS_SPRING[stage-1].killsMin : '',minutes:show(mid('minutes')),peak:Math.max(...group.map(r=>r.peak)),
      result:pass===null ? 'report' : pass ? 'PASS' : 'MISS'});
  }
  console.table(report);
  const normal=rows.filter(r=>r.profile==='normal');
  if (normal.length) {
    const byOrder=order=>median(normal.filter(r=>r.stage===2 && r.order===order).map(r=>r.barn));
    const ew=byOrder('ew'), we=byOrder('we'), both=[ew,we].every(Number.isFinite);
    const each=both && springBarnPass(2,ew) && springBarnPass(2,we) && Math.abs(ew-we)<=8;
    console.log('Stage 2 normal median barn per order: ew',ew ?? 'n/a','we',we ?? 'n/a',both ? '(within 8: '+(Math.abs(ew-we)<=8 ? 'yes' : 'no')+')' : '',each ? 'PASS' : 'MISS');
    const s2=median(normal.filter(r=>r.stage===2).map(r=>r.barn)), s3=median(normal.filter(r=>r.stage===3).map(r=>r.barn));
    console.log('Stage 2 median barn',s2,'>= stage 3 median',s3,s2>=s3 ? 'PASS' : 'MISS');
    if (!each || !(s2>=s3)) process.exitCode=1;
    for (const stage of stages) {
      const spring=normal.filter(r=>r.stage===stage).map(r=>'s'+r.seed+' '+leaderText(Object.fromEntries(Object.entries(r.bites).filter(([id])=>ENEMIES[id]?.boss))));
      const winter=winterLeaderLeaks(stage).map(([seed,b])=>'s'+seed+' '+leaderText(b));
      console.log('Leader leaks, stage '+stage+' (normal): 2부 '+spring.join(', ')+' | 1부 stage '+SPRING_STRENGTH[stage-1]+' '+winter.join(', '));
    }
  }
  if (report.some(r=>r.result==='MISS')) process.exitCode=1;
  if ('record' in opts) {
    if ('jackpot-boards' in opts || opts.seeds || !['normal','good','lazy'].every(p=>profiles.includes(p))) throw Error('--record needs the gate seeds, jackpot-free boards and all three profiles');
    if (process.exitCode) throw Error('Spring windows failed; recording cancelled');
    const measurements=rows.map(({nextOpening,...r})=>({...r,bites:roundBites(r.bites)}));
    writeFileSync(new URL('./stage-snapshots-spring.json',import.meta.url),JSON.stringify({digest:springDigest(),seeds,rows:measurements},null,2)+'\n');
    console.log('wrote tools/stage-snapshots-spring.json');
  }
}

if (!isMainThread && workerData?.stage) serveJobs(sample);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url && process.argv.includes('--campaign=spring')) {
  const opts=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
  if (!('snap' in opts)) throw Error('node tools/stage-check.mjs --campaign=spring --snap ...');
  await springSnap(opts);
}
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const opts=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
  const usage='node tools/stage-check.mjs --snap [--chapters=1-20 | --until=20] [--profiles=normal,good,lazy,carry] [--from=1] [--seeds=2] [--json=file] [--record]';
  if ('help' in opts) { console.log(usage); process.exit(0); }
  const firstSeed=Number(opts.from??1);
  const range=parseRange(opts.chapters ?? '1-'+(opts.until??STORY_STAGES),STORY_STAGES);
  const profiles=(opts.profiles ?? 'normal,good,lazy,carry').split(',');
  if (!range || profiles.some(p=>!['normal','good','lazy','carry'].includes(p))
      || !Number.isSafeInteger(firstSeed) || firstSeed<1 || Number(opts.seeds ?? 2)!==2) throw Error(usage);
  const {from,end}=range, seeds=[firstSeed,firstSeed+1];
  if ('record' in opts) {
    const errors=checkWaves();
    if (errors.length) throw Error(errors.join('\n'));
  }
  const rows=await snapRows({from,end,profiles,seeds});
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
    const pair=rows.filter(r=>r.stage===stage && r.profile===profile);
    if (!pair.length) continue;
    const mid=k=>median(pair.map(r=>r[k]));
    const show=n=>Number(n.toFixed(2));
    const barn=mid('barn'), minutes=mid('minutes'), killsMin=mid('killsMin'), peak=Math.max(...pair.map(r=>r.peak));
    const clears=pair.filter(r=>r.cleared).length;
    // Late stages are meant to bite (targets.mjs): a lost sample past the last must-clear stage only has to leave the barn in range.
    const pass=pair.length===2 && peak<=WAVE.fieldLimit && (profile==='normal' ? (!mustClear(stage) || clears===2) && barnPass(stage,barn) &&
      (stage<3 || stage>6 || pair.every(r=>r.packetWindows>0 && r.quietWindows>0)) &&
      pair.every(r=>densityPass(stage,r)) && durationPass(stage,minutes,clears>0) :
      profile==='good' ? goodClearsOk(stage,clears) && pair.every(r=>r.jackpots===0) && goodBarnOk(stage,barn) :
      profile==='carry' ? pair.every(carryPass) : pair.every(r=>lazyPass(stage,r)));
    report.push({stage,profile,clears,killsMin:show(killsMin),peak,barn:show(barn),minutes:show(minutes),
      crest:mid('crest'),packets:mid('packetWindows'),quiet:mid('quietWindows'),army:mid('army'),result:pass?'PASS':'MISS'});
  }
  const normal=report.filter(r=>r.profile==='normal');
  // The authored stages never ease: the median barn only falls. A late barn is a boss leak or none, so it only has to stay bitten.
  if (normal.some((r,i)=>i && !isLate(r.stage) && r.barn>normal[i-1].barn)) {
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
    if (pressureLow(r.stage,value,previous,pressure[AUTHORED_STAGES])) r.result='MISS';
  }
  console.table(report);
  const late=normal.filter(r=>isLate(r.stage));
  if (late.length===STORY_STAGES-AUTHORED_STAGES) {
    const label='Late stages '+(AUTHORED_STAGES+1)+'-'+STORY_STAGES+':';
    const lateRows=rows.filter(r=>isLate(r.stage) && ['normal','good'].includes(r.profile));
    const goodLostStages=lateRows.filter(r=>r.profile==='good' && !r.cleared).map(r=>r.stage);
    const good=report.filter(r=>r.profile==='good' && isLate(r.stage));
    const spike=good.length===late.length ? {normal:late.map(r=>r.barn),good:good.map(r=>r.barn)} : null;
    const summary=lateSummary(late.map(r=>r.barn),goodLostStages,spike,lateRows.map(r=>r.bites));
    console.log(label+' normal median barn untouched in',summary.untouched,'of',late.length,', mean',summary.mean.toFixed(1),summary.bitesOk?'PASS':'MISS');
    if (!summary.bitesOk) process.exitCode=1;
    if (profiles.includes('good')) {
      console.log(label+' jackpot-free good samples lost',summary.goodLost,'of',seeds.length*late.length,
        goodLostStages.length ? '(stages '+goodLostStages.join(',')+')' : '',summary.goodOk?'PASS':'MISS');
      if (!summary.goodOk) process.exitCode=1;
      if (spike) {
        console.log(label+' stage '+SPIKE_STAGE+' is '+(summary.spike ? 'a lone spike' : 'not a lone spike')+' (normal',spike.normal[SPIKE_AT],'good',spike.good[SPIKE_AT]+')',summary.spikeOk?'PASS':'MISS');
        if (!summary.spikeOk) process.exitCode=1;
      }
    }
    console.log(label+' non-boss share of the barn lost',(100*summary.nonBoss).toFixed(1)+'%','('+summary.nonBossSmall.toFixed(0)+' of '+summary.nonBossLost.toFixed(0)+' over',lateRows.length,'samples)',summary.nonBossOk?'PASS':'MISS');
    if (!summary.nonBossOk) process.exitCode=1;
    const leaks={};
    for (const r of lateRows) for (const boss of Object.keys(r.bites).filter(k=>ENEMIES[k]?.boss)) (leaks[boss]??={normal:0,good:0})[r.profile]++;
    console.log(label+' leader leaks (samples, normal/good):',Object.entries(leaks).map(([k,v])=>k+' '+v.normal+'/'+v.good).join(', ') || 'none');
  }
  if (report.some(r=>r.result==='MISS')) process.exitCode=1;
  if (from===1 && end===STORY_STAGES && profiles.includes('normal')) {
    const minutes=rows.filter(r=>r.profile==='normal').reduce((sum,r)=>sum+r.minutes/2,0);
    console.log('Snapshot minutes',minutes.toFixed(2),'target',fullCampaignMinutes.join('–'));
    if (minutes<fullCampaignMinutes[0] || minutes>fullCampaignMinutes[1]) process.exitCode=1;
  }
  if ('record' in opts) {
    if (firstSeed!==1 || from!==1 || end!==STORY_STAGES || !['normal','good','lazy','carry'].every(p=>profiles.includes(p)))
      throw Error('--record needs all stages, profiles and seeds 1 and 2');
    const measurements=snapshotOf(rows);
    if (process.exitCode) throw Error('Snapshot gates failed; recording cancelled');
    writeFileSync(new URL('./stage-snapshots.json',import.meta.url),JSON.stringify(measurements,null,2)+'\n');
  }
}
