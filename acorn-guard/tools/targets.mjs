import { readFileSync } from 'node:fs';
import { AUTHORED_STAGES, STORY_STAGES, LATE, isFinal, isLate } from '../src/data/late.js';
import { ENEMIES } from '../src/data/enemies.js';
import { antsPerSoldier } from '../src/data/waves.js';

// Two independent 1× seeds per stage. Medians use the mean of the middle pair.
const AUTHORED = [
  {killsMin:270,barn:[80,95]}, {killsMin:270,barn:[45,75]},
  {killsMin:275,barn:[45,58]}, {killsMin:280,barn:[30,65]},
  {killsMin:285,barn:[30,65]}, {killsMin:290,barn:[30,65]},
  {killsMin:295,barn:[15,50]}, {killsMin:300,barn:[15,50]},
];
// Stages 9-20 (3.0.9, late.js) have no hand tuning, so their targets are a rising curve instead of a fitted line. 3.0.12 measured
// them (normal bot, and the jackpot-free good bot, two seeds, on practice boards that hold what a continuous good run has by then,
// the supply buffs included):
//   - barn: a median is a boss leak or none (a leaking mole king takes 52, the king beetle 80, the boar 38), so no late window can
//     be a narrow band.
//   - clears: the normal bot loses no late sample; the good bot loses one, stage 11 seed 1 (the three-leader stage; seed 2 clears),
//     which a re-record can move, and ends stage 20 at barn 17 and 20.
//   - density: measured kills a minute run far above the five more animals a minute per stage.
const LATE_CLEARS = 10;
const FINAL_BARN = 40;
export const TARGETS = [...AUTHORED, ...Array.from({length:STORY_STAGES-AUTHORED_STAGES},(_,i)=>{
  const late=i+1;
  return {killsMin:AUTHORED[AUTHORED_STAGES-1].killsMin+5*late,barn:[0,isFinal(AUTHORED_STAGES+late) ? FINAL_BARN : 100]};
})];
// Density counts bodies in ant-equivalents. The late floor above (300 + 5 a stage) was set in 3.0.12, before the 3.1.6 soldier ants: from
// stage 9 a squad of them replaces the ants of a wave by health (a soldier is 58 hp, an ant 9), so the same wave has up to 6.4 fewer
// bodies for the same health and the same work. Counted in the wave data (each squad as the ants it replaced), stages 9-20 schedule
// 8-21% fewer bodies than they would without squads (stage 9: 8.8%, 11: 15%, 14: 16%, 17: 21%, 20: 18%), and that shortfall is the
// floor's, not the wave's. So a killed soldier ant counts as the ants it stands for, and the floor (the same line as ever) is read in
// kills a minute of ant-equivalents.
export const killWeight=species=>species==='soldierAnt' ? antsPerSoldier : 1;
// The late curve over the normal medians of stages 9-20. 3.0.12 let the normal bot get through five of the twelve untouched (barn 100);
// the 3.2 content round (CONTENT-3.2 section 7) asks for a bitten late story: at least nine of the twelve below 100 (untouched at most
// three), and the late stages leave it 80 barn on average at most. A median over two seeds is a boss leak or none, so the curve is judged
// over the twelve stages and not per stage.
const LATE_UNTOUCHED=0.25;
export const lateBites=barns=>{
  const untouched=barns.filter(b=>b>=100).length, mean=barns.reduce((a,b)=>a+b,0)/barns.length;
  return {untouched,mean,ok:untouched<=Math.floor(barns.length*LATE_UNTOUCHED) && mean<=80};
};
// The jackpot-free good bot clears both samples of every authored stage. A late stage is a coin flip it wins about nine times in ten
// (six seeds, 3.0.12), so a late stage needs one clear in two.
export const goodClearsOk=(stage,clears)=>isLate(stage) ? clears>=1 : clears===2;
// Of the twenty-four late samples at most three may be lost, and they may not all be one stage's (a stage that loses both seeds with
// nothing else lost is a spike, not a curve; lateSummary).
const LATE_GOOD_LOSSES=3;
// Stages 1-10 must clear; a later stage only has to leave the barn in range (0 is a loss).
export const mustClear=stage=>stage<=LATE_CLEARS;
// Stage 11 (the three-leader stage) was a lone spike in the 3.1.8 build: it cost the normal bot a lost sample and the good bot both, with
// the stages beside it level. It is a spike when, for the normal medians and for the good medians of stages 9-19 alike, it is the unique
// minimum and sits more than one boss leak (the smallest late leader bite, the boar's 19: LATE.bite) under the typical stage (the median of the others).
// `medians` lists the late stages 9-20 in order (stage 11 is the third; the last stage, with the bear and no neighbour, is left out of the comparison);
// a spike needs both profiles to say so, so one hard profile is a curve.
const ONE_LEAK=Math.min(...Object.entries(LATE.bite.leader).map(([id,mul])=>ENEMIES[id].bite*mul));
// The lone-spike stage and its place in `medians` (stage 9 is index 0).
export const SPIKE_STAGE=11, SPIKE_AT=SPIKE_STAGE-AUTHORED_STAGES-1;
// The median of a non-empty list: the middle one, or the mean of the middle pair.
export const middle=values=>{ const sorted=[...values].sort((a,b)=>a-b), half=sorted.length>>1; return sorted.length%2 ? sorted[half] : (sorted[half-1]+sorted[half])/2; };
const loneSpike=medians=>{
  const others=medians.slice(0,-1).filter((_,i)=>i!==SPIKE_AT);
  return medians[SPIKE_AT]<Math.min(...others) && medians[SPIKE_AT]<middle(others)-ONE_LEAK;
};
// Of the barn the animals took (normal and good late samples), the share that came from non-leaders: affixed elites, ambushes, guards,
// armoured variants and the leaders' escorts. `bites` is the stage-check bite table of a sample (species -> barn). 3.1.8 added these
// events and 3.1.9 asks that they matter: at least a tenth of the barn lost, so a late stage is not only boss leaks.
const NON_BOSS_SHARE=0.10;
export const nonBossShare=samples=>{
  let lost=0,small=0;
  for (const bites of samples) for (const [species,barn] of Object.entries(bites ?? {})) {
    lost+=barn;
    if (!ENEMIES[species]?.boss) small+=barn;
  }
  return {lost,small,share:lost ? small/lost : 0};
};
// What the twelve late stages add up to: the barn curve of the normal medians (lateBites), the late samples the good bot lost and which
// stages they were (a list of stage numbers), the stage-11 spike (the normal and good medians of stages 9-20, or null), and the non-boss share
// (`bites`: one stage-check bite table per sample).
export const lateSummary=(barns,goodLostStages,spike,bites)=>{
  const {untouched,mean,ok}=lateBites(barns), goodLost=goodLostStages.length;
  const spread=!(goodLost>1 && new Set(goodLostStages).size===1);
  const lone=spike ? loneSpike(spike.normal) && loneSpike(spike.good) : false;
  const {lost,small,share}=nonBossShare(bites);
  return {untouched,mean,bitesOk:ok,goodLost,goodOk:goodLost<=LATE_GOOD_LOSSES && spread,spike:lone,spikeOk:!lone,
    nonBoss:share,nonBossLost:lost,nonBossSmall:small,nonBossOk:share>=NON_BOSS_SHARE};
};
// Continuous play (fun-metrics: campaigns from stage 1, three seeds, the normal bot with all its luck and income) is richer than a
// board: 3.0.12 found it ending every stage from 13 on at barn 100. 3.1.9 asks that most of the seven stages 13-19 end bitten: the median
// barn of the seeds is below 100 in at least four of them.
export const CONTINUOUS_STAGES=[13,19];
export const CONTINUOUS_BITTEN=4;
export const continuousBitten=medians=>{
  const bitten=medians.filter(b=>b<100).length;
  return {bitten,of:medians.length,ok:bitten>=CONTINUOUS_BITTEN};
};
// The jackpot-free good bot leaves the last stage at most FINAL_BARN (the normal bot's window already says so).
export const goodBarnOk=(stage,barn)=>!isFinal(stage) || barn<=FINAL_BARN;
// Gates of a stage's normal samples that stage-check (fresh samples) and validate-data (the recorded ones) both apply. Late stages
// are meant to bite: past the last must-clear stage a lost sample only has to leave the barn in range, and the density gate
// applies to the samples that cleared.
export const barnPass=(stage,barn)=>barn>=TARGETS[stage-1].barn[0] && barn<=TARGETS[stage-1].barn[1];
export const densityPass=(stage,r)=>(!r.cleared && !mustClear(stage)) || r.killsMin>=TARGETS[stage-1].killsMin;
// The duration gate reads the pair's median (the snapshot's mean) and only when a sample cleared: a lost one ends where it ended.
export const durationPass=(stage,minutes,anyCleared)=>{
  const [low,high]=stageMinutesOf(stage);
  return !anyCleared || (minutes>=low && minutes<=high);
};
// Pressure (validate-data pressureIndex: scheduled HP a minute per acorn of army, road-adjusted) of a stage against the stage
// before it. The authored stages rise 10% a stage. A late board's army grows about as fast as the stage's HP, so the late
// stages keep the pressure level (stage 9 sits lower, its board brings the first of the late income) and must not ease off by
// more than 20% from one stage to the next; the last stage must be 10% above the first late one (firstLate).
export const pressureLow=(stage,value,previous,firstLate)=>!(Number.isFinite(value) && value>0) ||
  (stage>1 && value<previous*(isLate(stage) ? 0.8 : 1.1)) || (isFinal(stage) && value<firstLate*1.1);
export const lazyPass=(stage,r)=>stage===1 ? r.cleared && r.barn>=30 : r.barn<100;
export const carryPass=r=>r.barn<=40;
const stageMinutes=[3.5,5];
// 3.4.0: every family from stage 1 and the 35% lucky star shorten the authored stages by about 2% (seeds 1-2 31.6 minutes, 3-4 32.2, each
// stage inside its own 3.5-5), so the floor is 31.5 (3.0.12-3.3.0: 32). 3.6.0: the thrown log clears a stage's last stragglers sooner (normal seeds
// 1-2 31.62 -> 31.34 minutes; with the skill's hits and its fire set to nothing the 3.5.0 and 3.6.0 boards play stage 8 alike, seeds 1-6 median 3.535
// and 3.515 minutes, and trimming the skill's hit by a third moved no stage by more than the seeds' spread), so the floor is 31.25.
export const campaignMinutes=[31.25,40];
// Late stages take longer because the animals are tougher: the longest a cleared stage may last grows by fifteen seconds a stage
// (3.0.12: the three-leader stages 11, 14 and 17 run 5.2-5.7 minutes), and the shortest a late stage may last is a quarter minute less:
// the bear's stage 20 ends in 3.4 when the board is that far ahead. 3.6.0: the thrown log lands on the biggest file and its fire lies in that
// file's way, so the bear's stage, whose end is the last wave's stragglers, ends sooner: normal seeds 1-2 3.36 -> 3.13 minutes, seeds 1-6
// median 3.26 -> 3.14 (the bear still dies at 2.8 minutes). Its floor is half a minute under the authored one.
export const stageMinutesOf=stage=>isLate(stage) ? [stageMinutes[0]-(stage===STORY_STAGES ? 0.5 : 0.25),stageMinutes[1]+0.25*(stage-AUTHORED_STAGES)] :
  stageMinutes;
// The eight authored stages total campaignMinutes; every later stage adds its own stageMinutesOf range (so all twenty: 70-119.5).
export const fullCampaignMinutes=TARGETS.slice(AUTHORED_STAGES).reduce(([low,high],_,i)=>
  [low+stageMinutesOf(AUTHORED_STAGES+1+i)[0],high+stageMinutesOf(AUTHORED_STAGES+1+i)[1]],campaignMinutes);

// stage-check --snap --record writes both seed measurements directly after playing.
export const measurements=JSON.parse(readFileSync(new URL('./stage-snapshots.json',import.meta.url),'utf8'));
// A stage without measurements (the late stages until the final pass records them) has no snapshot.
export const SNAPSHOTS=TARGETS.map((_,i)=>{
  const pair=measurements.filter(r=>r.stage===i+1);
  if (!pair.length) return null;
  const mid=key=>pair.reduce((sum,r)=>sum+r[key],0)/pair.length;
  return {killsMin:mid('killsMin'),peak:Math.max(...pair.map(r=>r.peak)),barn:mid('barn'),minutes:mid('minutes'),
    army:mid('army'),packetWindows:mid('packetWindows'),quietWindows:mid('quietWindows')};
});
