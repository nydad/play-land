// 6.0.0 how dangerous the animals are (G2 THREAT, G3). Owner: THREAT. Read only under s.run.v6. Multipliers on 4.0.0's TUNING by stage (the last entry
// repeats), so the forecast, the minimap, the wave plan and the live wave all read the same numbers.
export const THREAT = {
  winter: { count: [1], hp: [1.9, 1.28, 4.5, 4.7, 2.65, 1.3, 1.3, 1.25, 1, 0.95, 0.95, 0.93, 0.86, 0.85, 0.8, 0.8, 0.8, 0.76, 0.8, 0.94], speed: [1], bossHp: [0.66, 0.32, 0.48, 3.1, 0.18, 0.24], visitHp: [0.5, 0.3, 0.22, 0.16, 0.3] },
  spring: { count: [1], hp: [2.2, 1.1, 2.35, 3.15, 2.4, 1.9, 2.3, 2, 2, 1.75, 1.45, 1.35, 1.15, 1.15, 1.2], speed: [1], bossHp: [0.53, 0.24, 0.46, 0.58, 1.15, 0.6, 0.7] },
  // The same by the wave's place in its stage (1..6): { count:[6], hp:[6], pace:[6] }, or null. Ordinary animals only (never a leader, a crowned pack or a horde).
  ramp: { winter: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.1, 1.2, 1.25, 1.3, 1.25], pace: [1, 1, 1, 1, 1, 1] }, spring: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.1, 1.2, 1.25, 1.3, 1.25], pace: [1, 1, 1, 1, 1, 1] } },
  // visitHp: a leader that visits mid-stage (absent: bossHp). A leader at the door bites base × (min + (max − min) × (health left / full health) ^ power),
  // max 1 when absent. null = 4.0.0's fixed bite.
  // bear (optional): the bear bites this much at full health and the run goes on unless the barn is empty; absent = 4.0.0's rule (the stage is lost).
  bossBite: { min: 0.15, max: 1.9, power: 1.5, bear: 65 },
};
