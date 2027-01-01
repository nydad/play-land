// 6.0.0 how dangerous the animals are (G2 THREAT, G3). Owner: THREAT. Read only under s.run.v6. Multipliers on 4.0.0's TUNING by stage (the last entry
// repeats), so the forecast, the minimap, the wave plan and the live wave all read the same numbers.
export const THREAT = {
  winter: { count: [1], hp: [1.14, 1.25, 1.75, 1.7, 1.25, 1.3, 1.3, 1.25, 1.05, 0.95, 0.95, 1, 0.9, 0.9, 0.9, 0.84, 0.8, 0.76, 0.8, 0.94], speed: [1], bossHp: [0.5, 0.26, 0.3, 0.75, 0.24], visitHp: [0.5, 0.3, 0.22, 0.16, 0.3] },
  spring: { count: [1], hp: [1.25, 1.12, 1.25, 1.65, 1.02, 1.05, 1.05, 1.05, 1, 0.92, 0.76, 0.7, 0.8], speed: [1], bossHp: [0.45, 0.3, 0.45, 0.5, 0.45] },
  // The same by the wave's place in its stage (1..6): { count:[6], hp:[6], pace:[6] }, or null. Ordinary animals only (never a leader, a crowned pack or a horde).
  ramp: { winter: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.1, 1.2, 1.25, 1.3, 1.25], pace: [1, 1, 1, 1, 1, 1] }, spring: { count: [1, 1, 1, 1, 1, 1], hp: [1, 1.1, 1.2, 1.25, 1.3, 1.25], pace: [1, 1, 1, 1, 1, 1] } },
  // A leader at the door bites base × (min + (1 − min) × (health left / full health) ^ power). null = 4.0.0's fixed bite.
  // bear (optional): the bear bites this much at full health and the run goes on unless the barn is empty; absent = 4.0.0's rule (the stage is lost).
  bossBite: { min: 0.15, max: 1.5, power: 1, bear: 80 },
};
