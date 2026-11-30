import { AUTHORED_STAGES } from './late.js';
// Distances are measured from the first point of the existing road, in metres.
export const BURROW_GROWTH = {
  stage: { N: 5, E: 6, W: 7, S: 8 },
  laneOffset: 1.05,
  mergeDistance: 4,
  // Per grown mouth, per wave. Health scales the ordinary wave/tier HP of each escort.
  escorts: {
    5: { ground: 2, air: 1, groundHp: 0.85, airHp: 0.45 },
    6: { ground: 2, air: 1, groundHp: 0.90, airHp: 0.50 },
    7: { ground: 3, air: 1, groundHp: 0.95, airHp: 0.55 },
    8: { ground: 3, air: 2, groundHp: 1.00, airHp: 0.60 },
  },
};

export const grownAt=(path,stage)=>stage>=BURROW_GROWTH.stage[path];

// Every stage after the last growth stage keeps its escort sizes (stages 9-20 and the endless forest).
export function growthEscorts(stage,wave) {
  const sizes=BURROW_GROWTH.escorts[Math.min(stage,AUTHORED_STAGES)], groups=[];
  if (!sizes) return groups;
  for (const [path,first] of Object.entries(BURROW_GROWTH.stage)) {
    if (stage<first) continue;
    // Stagger pairs between mouths and overlap the walkers with their air cover.
    const delay=5+(first+wave)%4*3;
    groups.push(
      {path,enemy:'ant',count:sizes.ground,hpScale:sizes.groundHp,escort:'ground',bonusXp:true,delay,interval:0.32,elite:false},
      {path,enemy:'crow',count:sizes.air,hpScale:sizes.airHp,escort:'air',bonusXp:true,delay:delay+0.25,interval:0.7,elite:false},
    );
  }
  return groups;
}
