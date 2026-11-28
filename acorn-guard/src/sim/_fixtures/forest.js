import { PERKS } from '../../data/perks.js';
import { ENEMIES } from '../../data/enemies.js';
import { DIFFICULTY } from '../../data/constants.js';

const trail=[[-12,-8],[15,-8],[15,-22]];
for (let i=0;i<14;i++) {
  const x=i%2===0?55:-55;
  trail.push([x,-22-i*3],[x,-25-i*3]);
}
trail.push([0,-64],[0,-3.6]);

export const group=(enemy,count,interval,delay=0,path='N')=>({enemy,count,interval,delay,path,elite:false});
export const forest={
  MAP:{
    bounds:{minX:-60,maxX:60,minZ:-75,maxZ:20},footprint:{hero:0.35,tower:1,padRadius:0.9,barn:3.2},
    heroStart:[-5,-5],barn:{x:0,z:0,r:3.2,doors:{N:[0,-3.6]}},
    regions:[{chapter:1,rect:[-60,-75,60,20]}],water:[],bridges:[],decor:[],barricades:[],burrows:[],
    paths:[{id:'N',chapter:1,air:false,points:trail},{id:'W',chapter:1,air:false,points:[[-55,-11],[-55,-24],...trail.slice(3)]}],
    plots:[{id:'P1',chapter:1,x:-2,z:-8,pad:[-2,-5.8]},{id:'P2',chapter:1,x:5,z:-8,pad:[5,-5.8]}],
    crateSpots:[{x:0,z:-8,chapter:1}],
  },
  CHAPTERS:[{id:1,name:'검사 숲',intro:'숲길을 지켜요',clear:'잘 지켰어요',unlock:['sling','cannon','tree'],newPaths:['N','W'],
    newEnemies:['mouse','weasel','ant'],boss:'boar',buildTime:0,countdown:12,startMoney:3600}],
  WAVES:[[...Array.from({length:5},()=>({groups:[group('mouse',110,0.31),group('ant',70,0.16,6),group('snail',36,0.85),
    group('mouse',90,0.35,0,'W')]})),
    {groups:[group('boar',1,1),group('ant',100,0.21)]}]],
  PERKS,TUNING:{chapterHpMul:[2],bossHpMul:[1],countMul:[1],coinMul:[1],xpBase:30,xpGrowth:1.5,ultCost:1500},
};
export function terminalForest(delay) {
  const data=structuredClone(forest);
  data.MAP.paths=[
    {id:'N',chapter:1,air:false,points:[[-2,-5],[-2,-20],[0,-3.6]]},
    {id:'L',chapter:1,air:false,points:[[0,-3.61],[0,-3.6]]},
  ];
  data.CHAPTERS[0].newPaths=['N','L'];
  // Enough simultaneous mouse leaks to empty a full barn on the boss's death tick,
  // whatever the tuned mouse bite is.
  const leaks=Math.ceil(DIFFICULTY.normal.barn/ENEMIES.mouse.bite)+2;
  data.WAVES=[[{groups:[group('boar',1,1),group('mouse',leaks,0,delay,'L')]}]];
  data.TUNING.bossHpMul=[0.001];
  return data;
}
