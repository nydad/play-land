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
      if (MAP.plots.some(p=>!p.orchard && Math.hypot(p.x-x-f*dx,p.z-z-f*dz)<=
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
  tempo: [1,1,0.82,0.64,0.77,0.68,0.88,0.94],
  coinMul: [0.85,0.48,0.42,0.38,0.35,0.34,0.32,0.31],
  chapterHpMul: [7,10.7,9,6.65,6.3,5.78,5.0,6.55],
  bossHpMul: [12,4.5,5.4,5.4,35,14,72,1.9],
  returnBossHp: [1,1.4,1.4,1.6,1.4,0.8,72,1.8],
  speedMul: [1.29,2.25,1.83,1.53,1.60,1.73,1.55,1.55],
  xpBase: [1,3,5,7], xpGrowth: 1.16,
  ultCost: [3700,4030,5720,10000,13500,15860,17500,19000],
  treeMul: [1,1.07,1.15,1.22,1.28,1.34,1.4,1.46],
};
