// 6.0.0 how dangerous the animals are (G2 THREAT, G3). Owner: THREAT. Read only under s.run.v6. Multipliers on 4.0.0's TUNING by stage (the last entry
// repeats), so the forecast, the minimap, the wave plan and the live wave all read the same numbers.
export const THREAT = {
  winter: { count: [1], hp: [1], speed: [1], bossHp: [1] },
  spring: { count: [1], hp: [1], speed: [1], bossHp: [1] },
  // The same by the wave's place in its stage (1..6): { count:[6], hp:[6], pace:[6] }, or null. Ordinary animals only (never a leader, a crowned pack or a horde).
  ramp: { winter: null, spring: null },
  // A leader at the door bites base × (min + (1 − min) × (health left / full health) ^ power). null = 4.0.0's fixed bite.
  // bear (optional): the bear bites this much at full health and the run goes on unless the barn is empty; absent = 4.0.0's rule (the stage is lost).
  bossBite: null,
};
