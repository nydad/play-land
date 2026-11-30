import { readFileSync } from 'node:fs';
import { AUTHORED_STAGES, STORY_STAGES } from '../src/data/late.js';

// Two independent 1× seeds per stage. Medians use the mean of the middle pair.
const AUTHORED = [
  {killsMin:270,barn:[80,95]}, {killsMin:270,barn:[45,75]},
  {killsMin:275,barn:[45,58]}, {killsMin:280,barn:[30,65]},
  {killsMin:285,barn:[30,65]}, {killsMin:290,barn:[30,65]},
  {killsMin:295,barn:[15,50]}, {killsMin:300,barn:[15,50]},
];
// Stages 9-20 (3.0.8, late.js) have no hand tuning, so their targets are a rising curve instead of a fitted line: five more
// animals a minute per stage, and the barn the good bot keeps shrinks from stage 8's [15, 50] by two at the bottom and one at
// the top per stage. The normal bot must clear every stage up to LATE_CLEARS; after it the late stages are meant to bite, so a
// loss only has to leave the barn in range (0 is a loss). First cuts: the final simulation pass of 3.0.8 moves LATE_CLEARS to
// the stage where the measured median first loses and rewrites these numbers from the snapshots.
export const LATE_CLEARS = 12;
export const TARGETS = [...AUTHORED, ...Array.from({length:STORY_STAGES-AUTHORED_STAGES},(_,i)=>{
  const late=i+1;
  return {killsMin:AUTHORED[AUTHORED_STAGES-1].killsMin+5*late,barn:[Math.max(0,15-2*late),50-late]};
})];
export const mustClear=stage=>stage<=LATE_CLEARS;
export const lazyPass=(stage,r)=>stage===1 ? r.cleared && r.barn>=30 : r.barn<100;
export const carryPass=r=>r.barn<=40;
export const stageMinutes=[3.5,5], campaignMinutes=[32,40];
// Late stages take longer because the animals are tougher: the longest a cleared stage may last grows by nine seconds a stage.
export const stageMinutesOf=stage=>stage>AUTHORED_STAGES ? [stageMinutes[0],stageMinutes[1]+0.15*(stage-AUTHORED_STAGES)] : stageMinutes;
// The eight authored stages total campaignMinutes; every later stage adds a normal stage's minutes (so all twenty: 74-100).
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
