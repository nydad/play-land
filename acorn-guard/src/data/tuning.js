import { TOWERS } from './towers.js';
import { MAP } from './map.js';

// Exposure is measured along the route from the burrow to the barn, including the shared trunk.
export const roadLength = Object.fromEntries(MAP.paths.map(({id, points}) => [id,
  points.slice(1).reduce((m, [x,z], i) => m + Math.hypot(x-points[i][0], z-points[i][1]), 0)]));
// Sample every quarter metre once. Overlapping firing circles cover that stretch once.
const covered = Object.fromEntries(MAP.paths.map(({id,points})=>{
  let length=0;
  for (let i=1;i<points.length;i++) {
    const [x,z]=points[i-1], dx=points[i][0]-x, dz=points[i][1]-z;
    const metres=Math.hypot(dx,dz), steps=Math.ceil(4*metres);
    for (let j=0;j<steps;j++) {
      const f=(j+0.5)/steps;
      if (MAP.plots.some(p=>Math.hypot(p.x-x-f*dx,p.z-z-f*dz)<=
        TOWERS.sling.levels[0].range*(p.high?1.35:1)+0.5)) length+=metres/steps;
    }
  }
  return [id,length];
}));
export const roadFactor=Object.fromEntries(Object.entries(covered).map(([id,m])=>
  [id,Math.max(1,Math.min(1.6,m/covered.N))]));
export const waveGrowth=1.06;

export const TUNING = {
  roadFactor,
  countMul: [1,1,1,1,1,1,1,1],
  intervalMul: [1,1,1,1,1,1,1,1],
  tempo: [0.96,1,0.96,0.67,0.7,0.62,0.69,0.65],
  coinMul: [0.85,0.48,0.42,0.38,0.35,0.34,0.32,0.31],
  chapterHpMul: [7,9.95,3.85,6.75,4.65,5.08,3.95,4.16],
  bossHpMul: [13.3,10,9,0.8,85,5,43,3.2],
  // The seventh finale's burrowing leader is the tank. The flying escort is lighter.
  finaleHpByBoss: {7:{boar:.4,moleking:5.6,crowking:.2}},
  returnBossHp: [1,1.8,28,32,1.4,40,4,15],
  // Visiting leaders can advance ahead of their escorts.
  returnBossSpeed: [1,1,1,2.75,1,4.2,1,1.9],
  speedMul: [1.29,3,3.45,1.58,2,1.69,1.36,1.07],
  xpBase: [1,3,5,7], xpGrowth: 1.16,
  ultCost: [3700,4030,5720,10000,13500,15860,17500,19000],
};
