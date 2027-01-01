// 6.0.0 how dangerous the animals are (G2 THREAT, G3). Owner: THREAT. Read only under s.run.v6. Multipliers on 4.0.0's TUNING by stage (the last entry
// repeats), so the forecast, the minimap, the wave plan and the live wave all read the same numbers.
export const THREAT = {
  winter: { count: [1, 1, 1, 0.64, 0.95, 1], hp: [2.5, 1.95, 5.5, 6.9, 4.6], speed: [1], bossHp: [0.96, 0.45, 0.53, 3.1, 0.18], visitHp: [0.5, 0.3, 0.22, 0.16, 0.3] },
  spring: { count: [1, 1, 0.81, 0.75, 0.85, 1], hp: [2.5, 1.6, 2.75, 3.6, 3], speed: [1], bossHp: [0.68, 0.3, 0.58, 0.64, 1.15] },
  // The same by the wave's place in its stage (1..6): { count:[6], hp:[6], pace:[6] }, or null. Ordinary animals only (never a leader, a crowned pack or a horde).
  ramp: { winter: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.2, 1.45, 1.5, 1.6, 1.15], pace: [1, 1, 1, 1, 1, 1] }, spring: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.2, 1.35, 1.4, 1.5, 1.15], pace: [1, 1, 1, 1, 1, 1] } },
  // visitHp: a leader that visits mid-stage (absent: bossHp). A leader at the door bites base × (min + (max − min) × (health left / full health) ^ power),
  // max 1 when absent. null = 4.0.0's fixed bite.
  // bear (optional): the bear bites this much at full health and the run goes on unless the barn is empty; absent = 4.0.0's rule (the stage is lost).
  // The last `left` ordinary animals of a wave that has sent everybody walk `pace` times as fast (sim/horde.js tailPace). null: they stroll as 4.0.0's do.
  tail: { left: 6, pace: 2 },
  // What one ordinary animal's bite is worth here (stage 1 first, the last entry repeats): a leak should be felt often and cost little, so a wave half won is a
  // scratch and not the end, and the health above can be high enough that a careful board is never quite safe.
  bite: { winter: [0.9, 0.55, 0.65, 0.6, 0.6, 1], spring: [0.9, 0.6, 0.8, 0.6, 0.6, 1] },
  bossBite: { min: 0.15, max: 1.7, power: 1.5, bear: 65 },
};
// Stages 6 and later (1부 6-20, 2부 6-16), laid over the lists above from stage 6 on. They climb inside an act and drop a little where the next one opens, as
// the waves do (data/v6/waves.js late); the numbers fall along the story because 4.0.0's own health already rises. Measured with nobody at the keys as well as
// with a careful hand (tools/v6-gates.mjs --only=late): hands off must fall, and it is the animals of the stage that fell it, not its leader.
const LATE = {
  winter: { hp: [1.55, 1.85, 1.92, 1.26, 1.21, 1.39, 1.11, 0.93, 0.99, 0.57, 0.68, 0.96, 0.98, 0.78, 0.88], bossHp: [0.16, 0.19] },
  spring: { hp: [9.2, 7.4, 8.2, 4.6, 4.2, 3.7, 2.9, 3, 2.75, 3.3, 3.35], bossHp: [0.6, 0.7, 0.7, 0.5, 0.7] },
};
for (const [campaign, rows] of Object.entries(LATE)) for (const [key, list] of Object.entries(rows)) {
  const early = THREAT[campaign][key];
  THREAT[campaign][key] = [...Array.from({ length: 5 }, (_, i) => early[Math.min(i, early.length - 1)]), ...list];
}
