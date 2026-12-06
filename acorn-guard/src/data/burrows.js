// Distances are measured from the first point of the existing road, in metres.
export const BURROW_GROWTH = {
  stage: { N: 5, E: 6, W: 7, S: 8 },
  laneOffset: 1.05,
  mergeDistance: 4,
  // Per grown mouth, per wave. Health scales the ordinary wave/tier HP of each escort.
  // Stages 5-8 have a row of their own (the twin mouths: level 2). From stage 9 the burrows level up three more times, at stages 9,
  // 13 and 17 (looks: burrow-looks.js): a row holds from its stage until the next row.
  //   level 3 (9-12): + one crowned guard (an elite beetle for now) per grown mouth on the stage's finale wave.
  //   level 4 (13-16): one more ground and one more air escort, and the guard wears armour.
  //   level 5 (17-20): a guard every wave, and the escorts leave the burrow denser and march `pace` times as fast.
  // `guard` rows: hp = the guard's health scale (an elite beetle's own ×4 on top), armor = extra armour points, every = a guard on
  // every wave but the first (not only the finale).
  escorts: {
    5: { ground: 2, air: 1, groundHp: 0.85, airHp: 0.45 },
    6: { ground: 2, air: 1, groundHp: 0.90, airHp: 0.50 },
    7: { ground: 3, air: 1, groundHp: 0.95, airHp: 0.55 },
    8: { ground: 3, air: 2, groundHp: 1.00, airHp: 0.60 },
    9: { level: 3, ground: 3, air: 2, groundHp: 1.00, airHp: 0.60, guard: { enemy: 'beetle', hp: 0.6, armor: 0, every: false } },
    13: { level: 4, ground: 4, air: 3, groundHp: 1.00, airHp: 0.60, guard: { enemy: 'beetle', hp: 0.75, armor: 3, every: false } },
    17: { level: 5, ground: 4, air: 3, groundHp: 1.00, airHp: 0.60, rate: 0.7, pace: 1.12,
      guard: { enemy: 'beetle', hp: 0.75, armor: 3, every: true } },
  },
};

export const grownAt=(path,stage)=>stage>=BURROW_GROWTH.stage[path];

// The escort row a stage plays: its own row up to stage 8, then the latest row at or before it (9, 13 or 17). The endless forest asks
// for stage 8 and keeps the twin mouths' escorts.
const rowStages=Object.keys(BURROW_GROWTH.escorts).map(Number).sort((a,b)=>a-b);
export function escortRow(stage) {
  let key=0;
  for (const s of rowStages) if (s<=stage) key=s;
  return BURROW_GROWTH.escorts[key];
}
// The stage a level 3, 4 or 5 starts at on every road (9, 13 and 17).
export const levelStage=level=>rowStages.find(s=>BURROW_GROWTH.escorts[s].level===level) ?? 0;
// A burrow's level: 1 the plain hole, 2 the twin mouths from the road's growth stage, then 3, 4 and 5 for every road at once.
export const burrowLevel=(path,stage)=>grownAt(path,stage) ? escortRow(stage)?.level ?? 2 : 1;
// The stage a level starts at on a road (the one stage the level-up cue and the briefing line belong to), or 0.
export function levelStartsAt(path,stage) {
  const level=burrowLevel(path,stage);
  return level>1 && burrowLevel(path,stage-1)<level ? level : 0;
}

// The escort pair one grown mouth sends with a wave (ground walkers, then their air cover a beat later). Mouths are staggered by `phase` (a story
// road's growth stage) and the wave, so pairs leave different burrows apart. 3.4.0: the endless forest's new roads send the same pair from their
// own sites (sim/forest.js), so the pair is made in one place; growthEscorts' output is unchanged.
export function escortPair(path,phase,wave,sizes) {
  const rate=sizes.rate ?? 1, paced=sizes.pace ? {pace:sizes.pace} : null;
  const delay=5+(phase+wave)%4*3;
  return [
    {path,enemy:'ant',count:sizes.ground,hpScale:sizes.groundHp,escort:'ground',bonusXp:true,delay,interval:0.32*rate,elite:false,...paced},
    {path,enemy:'crow',count:sizes.air,hpScale:sizes.airHp,escort:'air',bonusXp:true,delay:delay+0.25,interval:0.7*rate,elite:false,...paced},
  ];
}
// Every stage after the last growth stage keeps its escort sizes until the next level row (and the endless forest stays at 8's).
export function growthEscorts(stage,wave,finale=false) {
  const sizes=escortRow(stage), groups=[], guards=[];
  if (!sizes) return groups;
  // The first wave of a stage stays calm (CONTENT-3.2 ground rules), so `every` means every wave after it.
  const guard=sizes.guard && (finale || (sizes.guard.every && wave>0));
  // The escorts' spacing and march pace are the row's, the same at every mouth.
  const paced=sizes.pace ? {pace:sizes.pace} : null;
  for (const [path,first] of Object.entries(BURROW_GROWTH.stage)) {
    if (stage<first) continue;
    // Stagger pairs between mouths and overlap the walkers with their air cover.
    const delay=5+(first+wave)%4*3;
    groups.push(...escortPair(path,first,wave,sizes));
    // The crowned guard of a level-3+ mouth walks out after its escorts. It keeps its authored count and wears its own crown.
    // Guards are appended after every mouth's escorts, so no escort group index moves (a saved crown plan keeps pointing at the same group).
    if (guard) guards.push({path,enemy:sizes.guard.enemy,count:1,hpScale:sizes.guard.hp,escort:'guard',guard:true,bonusXp:true,
      delay:delay+4,interval:1,elite:true,...(sizes.guard.armor && {armor:sizes.guard.armor})});
  }
  return groups.concat(guards);
}
