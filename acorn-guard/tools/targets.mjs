import { readFileSync } from 'node:fs';

// Two independent 1× seeds per stage. Medians use the mean of the middle pair.
export const TARGETS = [
  {killsMin:270,barn:[80,95]}, {killsMin:270,barn:[45,75]},
  {killsMin:275,barn:[45,58]}, {killsMin:280,barn:[30,65]},
  {killsMin:285,barn:[30,65]}, {killsMin:290,barn:[30,65]},
  {killsMin:295,barn:[15,50]}, {killsMin:300,barn:[15,50]},
];
export const lazyPass=(stage,r)=>stage===1 ? r.cleared && r.barn>=30 : r.barn<100;
export const carryPass=r=>r.barn<=40;
export const stageMinutes=[3.5,5], campaignMinutes=[32,40];

// stage-check --snap --record writes both seed measurements directly after playing.
export const measurements=JSON.parse(readFileSync(new URL('./stage-snapshots.json',import.meta.url),'utf8'));
export const SNAPSHOTS=TARGETS.map((_,i)=>{
  const pair=measurements.filter(r=>r.stage===i+1);
  const mid=key=>pair.reduce((sum,r)=>sum+r[key],0)/pair.length;
  return {killsMin:mid('killsMin'),peak:Math.max(...pair.map(r=>r.peak)),barn:mid('barn'),minutes:mid('minutes'),
    army:mid('army'),packetWindows:mid('packetWindows'),quietWindows:mid('quietWindows')};
});
