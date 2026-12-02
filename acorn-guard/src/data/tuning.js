import { TOWERS } from './towers.js';
import { MAP } from './map.js';
import { ENEMIES } from './enemies.js';
import { CHAPTERS } from './chapters.js';
import { AUTHORED_STAGES, STORY_STAGES, STAGE_WAVES, LATE, LIFT, LEADER_PACE, setOf, hpRatio, speedRatio, round } from './late.js';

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
  chapterHpMul: [7,9.95,4.81,7.3,4.65,6.2,4.54,6.3],
  bossHpMul: [16,24,11.25,0.8,180,5,72.8,3.2],
  // The seventh finale's burrowing leader is the tank in the layout (the weights wave 7 is laid out from: the flying escort is lighter). The live seats are
  // levelled by late.js LIFT.slots (3.2.0), so no front share and no crown plan depends on them.
  finaleHpByBoss: {7:{boar:.4,moleking:5.6,crowking:.2}},
  // v3.1.9 the finale's leaders' walking pace by stage and species (late.js LIFT.pace); a species without an entry walks at its pace. liftTuning fills it
  // (3.2.0: LEADER_PACE gives every leader whose entry is 1, but the bear and the king beetle, a quicker walk).
  finaleBossSpeed: {},
  returnBossHp: [1,1.8,28,40,1.4,52,6.76,46],
  // Visiting leaders can advance ahead of their escorts.
  returnBossSpeed: [1,1,1,2.75,1,4.2,1,1.9],
  speedMul: [1.29,3,3.45,1.58,2,1.69,1.36,1.07],
  xpBase: [1,3,5,7], xpGrowth: 1.16,
  ultCost: [3700,4030,5720,10000,13500,15860,17500,19000],
};

// Stages 9-20 (late.js): no hand tuning. Animal and boss HP rise by hpRatio(stage) from stage 8's start, speed by
// LATE.speedRise; the pace, coin scale and counts stay at stage 8's. waveHp() is growth^(wave-1) × chapterHpMul, so the
// multiplier here undoes the growth that the global wave number has already added. Bosses and returning bosses keep
// the weights of the stage whose wave set they play (setOf), scaled by how much tougher the stage is than that one.
function extendLate(t) {
  const last = AUTHORED_STAGES - 1, grow = stage => waveGrowth ** (STAGE_WAVES * (stage - 1));
  const stageHp = stage => grow(stage) * t.chapterHpMul[stage - 1];
  for (let stage = AUTHORED_STAGES + 1; stage <= STORY_STAGES; stage++) {
    const set = setOf(stage), target = stageHp(AUTHORED_STAGES) * hpRatio(stage), i = stage - 1;
    t.chapterHpMul[i] = round(target / grow(stage));
    const tougher = target / stageHp(set);
    t.bossHpMul[i] = round(t.bossHpMul[set - 1] * tougher);
    t.returnBossHp[i] = round(t.returnBossHp[set - 1] * tougher);
    t.returnBossSpeed[i] = t.returnBossSpeed[set - 1];
    if (t.finaleHpByBoss[set]) t.finaleHpByBoss[stage] = { ...t.finaleHpByBoss[set] };
    else if (LATE.finaleLift[set]) t.finaleHpByBoss[stage] = { ...LATE.finaleLift[set] };
    // v3.1.7: a stage with other leaders gives each the weight of the slot it takes: its base health times this factor is the health
    // the wave set's leader in that slot had, so the roads' and fronts' shares of the wave do not move (LATE.leaderWeight and LIFT.slots
    // move them, after the layout copy below).
    const lineup = CHAPTERS[i].bosses, own = CHAPTERS[set - 1].bosses;
    if (lineup.join() !== own.join()) {
      const slot = own.map(id => ENEMIES[id].hp * (t.finaleHpByBoss[stage]?.[id] ?? 1));
      t.finaleHpByBoss[stage] = Object.fromEntries(lineup.map((id, n) => [id, round(slot[n] / ENEMIES[id].hp, 8)]));
    }
    for (const key of ['countMul', 'intervalMul', 'tempo', 'coinMul', 'ultCost']) t[key][i] = t[key][last];
    t.speedMul[i] = round(t.speedMul[last] * speedRatio(stage));
  }
}
extendLate(TUNING);

// The numbers waves.js lays a wave out from: the 3.1.8 table (the literals above and extendLate), copied before the balance lifts. A saved crown
// plan names groups by index and slot, so the layout of every wave stays what 3.1.5 released (tests/variants.test.mjs); the lifts below
// change what an animal is worth in health, not where a group sits.
export const LAYOUT = Object.freeze({ chapterHpMul: [...TUNING.chapterHpMul], bossHpMul: [...TUNING.bossHpMul], returnBossHp: [...TUNING.returnBossHp],
  finaleHpByBoss: structuredClone(TUNING.finaleHpByBoss) });
// 3.1.9: the balance lifts (late.js LIFT, LATE.leaderWeight) multiply the live numbers of every stage.
// 3.2.0: every leader's health is LIFT.leaderHp (half) of what the stage's lifts leave, and a leader whose pace entry is 1 walks LEADER_PACE faster.
function liftTuning(t) {
  for (let stage = 1; stage <= STORY_STAGES; stage++) {
    const i = stage - 1, quicker = stage <= AUTHORED_STAGES ? LEADER_PACE.early : LEADER_PACE.late;
    t.chapterHpMul[i] = round(t.chapterHpMul[i] * (LIFT.animals[stage] ?? 1));
    t.speedMul[i] = round(t.speedMul[i] * (LIFT.speed[stage] ?? 1));
    t.bossHpMul[i] = round(t.bossHpMul[i] * (LIFT.finale[stage] ?? 1) * LIFT.leaderHp);
    t.returnBossHp[i] = round(t.returnBossHp[i] * (LIFT.visiting[stage] ?? 1) * LIFT.leaderHp);
    // A visiting leader's pace: the stage's own lift, and LEADER_PACE where that leaves it at exactly 1 (a stage with no visiting leader keeps an unused entry).
    t.returnBossSpeed[i] = round(t.returnBossSpeed[i] * (LIFT.visitPace[stage] ?? 1));
    if (t.returnBossSpeed[i] === 1) t.returnBossSpeed[i] = quicker;
    // The finale's leaders' pace by species (sim/enemies.js spawn reads it where a visiting leader reads returnBossSpeed).
    CHAPTERS[i].bosses.forEach((id, n) => {
      let pace = LIFT.pace[stage]?.[n] ?? 1;
      if (pace === 1 && !LEADER_PACE.still.includes(id)) pace = quicker;
      if (pace !== 1) (t.finaleBossSpeed[stage] ??= {})[id] = pace;
    });
    // A late finale's leaders: each keeps the weight of its slot (finaleHpByBoss), times the leader's own weight and the stage's slot lift.
    CHAPTERS[i].bosses.forEach((id, n) => {
      const factor = (stage > AUTHORED_STAGES ? LATE.leaderWeight[id] ?? 1 : 1) * (LIFT.slots[stage]?.[n] ?? 1);
      if (factor !== 1) (t.finaleHpByBoss[stage] ??= {})[id] = round((t.finaleHpByBoss[stage]?.[id] ?? 1) * factor, 8);
    });
  }
}
liftTuning(TUNING);
