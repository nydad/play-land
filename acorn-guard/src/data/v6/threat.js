// 6.0.0 how dangerous the animals are (G2 THREAT, G3). Owner: THREAT. Read only under s.run.v6. Multipliers on 4.0.0's TUNING by stage (the last entry
// repeats), so the forecast, the minimap, the wave plan and the live wave all read the same numbers.
export const THREAT = {
  winter: { count: [1, 1, 1, 0.9, 1], hp: [1.9, 1.36, 3.8, 3.8, 2.45, 1.3, 1.3, 1.25, 1, 0.95, 0.95, 0.93, 0.86, 0.85, 0.8, 0.8, 0.8, 0.76, 0.8, 0.94], speed: [1], bossHp: [0.66, 0.32, 0.48, 3.1, 0.18, 0.24], visitHp: [0.5, 0.3, 0.22, 0.16, 0.3] },
  spring: { count: [1, 1, 0.95, 0.92, 1], hp: [2.1, 1.35, 2.05, 2.7, 2.15, 1.9, 2.3, 2, 2, 1.75, 1.45, 1.35, 1.15, 1.15, 1.2], speed: [1], bossHp: [0.53, 0.24, 0.46, 0.58, 1.15, 0.6, 0.7] },
  // The same by the wave's place in its stage (1..6): { count:[6], hp:[6], pace:[6] }, or null. Ordinary animals only (never a leader, a crowned pack or a horde).
  ramp: { winter: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.1, 1.2, 1.25, 1.3, 1.25], pace: [1, 1, 1, 1, 1, 1] }, spring: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.1, 1.2, 1.25, 1.3, 1.25], pace: [1, 1, 1, 1, 1, 1] } },
  // visitHp: a leader that visits mid-stage (absent: bossHp). A leader at the door bites base × (min + (max − min) × (health left / full health) ^ power),
  // max 1 when absent. null = 4.0.0's fixed bite.
  // bear (optional): the bear bites this much at full health and the run goes on unless the barn is empty; absent = 4.0.0's rule (the stage is lost).
  bossBite: { min: 0.15, max: 1.9, power: 1.5, bear: 65 },
};
// Stages 6 and later (1부 6-20, 2부 6-16), laid over the lists above from stage 6 on. They climb inside an act and drop a little where the next one opens, as
// the waves do (data/v6/waves.js late); the numbers fall along the story because 4.0.0's own health already rises. Measured with nobody at the keys as well as
// with a careful hand (tools/v6-gates.mjs --only=late): hands off must fall, and it is the animals of the stage that fell it, not its leader.
const LATE = {
  winter: { hp: [1.55, 1.85, 1.92, 1.26, 1.21, 1.39, 1.11, 0.93, 0.99, 0.57, 0.68, 0.96, 0.98, 0.78, 0.88], bossHp: [0.16, 0.19] },
  spring: { hp: [8.6, 7.8, 8.6, 4.6, 4.3, 3.95, 3, 2.75, 2.65, 2.95, 3.05], bossHp: [0.6, 0.7] },
};
for (const [campaign, rows] of Object.entries(LATE)) for (const [key, list] of Object.entries(rows)) {
  const early = THREAT[campaign][key];
  THREAT[campaign][key] = [...Array.from({ length: 5 }, (_, i) => early[Math.min(i, early.length - 1)]), ...list];
}
