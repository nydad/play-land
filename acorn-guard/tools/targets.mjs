import { readFileSync } from 'node:fs';
import { AUTHORED_STAGES, STORY_STAGES } from '../src/data/late.js';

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
//   - barn: a median is a boss leak or none (a leaking mole king takes 52, the king beetle 80, the boar 38), so a late window
//     cannot be a narrow band. Every late stage has the window [0, 100]; the curve is judged over the twelve (lateBites below),
//     and the last stage has to leave the normal bot at most FINAL_BARN.
//   - clears: in the recorded snapshots the normal bot loses no late sample, and the jackpot-free good bot loses one, stage 11 seed 1
//     (the three-leader stage; seed 2 clears), which a re-record can move. LATE_CLEARS is 10: stages 1-10 must clear, and later
//     stages only need the barn in range (0 is a loss).
//   - the jackpot-free good bot clears every stage, and the last one narrowly (FINAL_BARN).
//   - density: five more animals a minute per stage; measured kills a minute run far above it.
export const LATE_CLEARS = 10;
export const FINAL_BARN = 40;
export const TARGETS = [...AUTHORED, ...Array.from({length:STORY_STAGES-AUTHORED_STAGES},(_,i)=>{
  const late=i+1;
  return {killsMin:AUTHORED[AUTHORED_STAGES-1].killsMin+5*late,barn:[0,AUTHORED_STAGES+late===STORY_STAGES ? FINAL_BARN : 100]};
})];
// The late curve over the normal medians of stages 9-20: the normal bot gets through at most five of the twelve untouched (barn 100) and
// the late stages leave it 80 barn on average at most. (One boss leak or none per sample makes any single stage a coin flip; 3.0.12
// measured six seeds: the normal bot with its luck gets through about 40% of the late stages untouched, most of them the stage-5 pair.)
export const lateBites=barns=>{
  const untouched=barns.filter(b=>b>=100).length, mean=barns.reduce((a,b)=>a+b,0)/barns.length;
  return {untouched,mean,ok:untouched<=Math.floor(barns.length*0.42) && mean<=80};
};
// The jackpot-free good bot clears both samples of every authored stage. A late stage is a coin flip it wins about nine times in ten
// (six seeds, 3.0.12), so a late stage needs one clear in two and, of the twenty-four late samples, at most three may be lost.
export const goodClearsOk=(stage,clears)=>stage<=AUTHORED_STAGES ? clears===2 : clears>=1;
export const LATE_GOOD_LOSSES=3;
export const mustClear=stage=>stage<=LATE_CLEARS;
// Pressure (validate-data pressureIndex: scheduled HP a minute per acorn of army, road-adjusted) of a stage against the stage
// before it. The authored stages rise 10% a stage. A late board's army grows about as fast as the stage's HP, so the late
// stages keep the pressure level (stage 9 sits lower, its board brings the first of the late income) and must not ease off by
// more than 20% from one stage to the next; the last stage must be 10% above the first late one.
export const pressureStep=stage=>stage<=AUTHORED_STAGES ? 1.1 : 0.8;
export const pressureEnds=1.1;
export const lazyPass=(stage,r)=>stage===1 ? r.cleared && r.barn>=30 : r.barn<100;
export const carryPass=r=>r.barn<=40;
export const stageMinutes=[3.5,5], campaignMinutes=[32,40];
// Late stages take longer because the animals are tougher: the longest a cleared stage may last grows by fifteen seconds a stage
// (3.0.12: the three-leader stages 11, 14 and 17 run 5.2-5.7 minutes), and the shortest a late stage may last is a quarter minute less:
// the bear's stage 20 ends in 3.4 when the board is that far ahead.
export const stageMinutesOf=stage=>stage>AUTHORED_STAGES ? [stageMinutes[0]-0.25,stageMinutes[1]+0.25*(stage-AUTHORED_STAGES)] : stageMinutes;
// The eight authored stages total campaignMinutes; every later stage adds its own stageMinutesOf range (so all twenty: 71-119.5).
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
