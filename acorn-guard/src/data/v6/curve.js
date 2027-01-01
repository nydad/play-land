// 6.0.0 the acorn curve (G1 WIDTH). Owner: THREAT. Read only by a run whose s.run.v6 is true (docs/V6.md). Every number here is a MULTIPLIER on 4.0.0's own
// (1 = 4.0.0), unless its line says otherwise, so the neutral table plays 4.0.0. Per-stage lists are stage 1 first; a stage past the end reads the last entry.
export const CURVE = {
  // price of building / reaching level 1..5 (levelCost), and what the damage of each level is worth (shots, stings, poison, beams, shards, rattles).
  levelCost: [1, 1, 1, 1, 1],
  levelPower: [1, 1, 1, 1, 1],
  // price of the 1st, 2nd, ... bought star (the last entry repeats).
  starCost: [1],
  // ABSOLUTE: what one paid star multiplies the damage by (4.0.0: STAR.growth 1.12), and how much of a star's rolled damage and speed counts (1 = all).
  starGrowth: 1.12,
  starRoll: 1,
  // acorns in: kills and crates (TUNING.coinMul), the stage gift, the opening purse, and the bonus for a cleared wave.
  coin: { winter: [1], spring: [1] },
  gift: { winter: [1], spring: [1] },
  startMoney: { winter: 1, spring: 1 },
  clearBonus: 1,
  // The story's acorn factor (data/story-adapt.js) for these rules: null = 4.0.0's table, or { from, alpha, cap, expected:[...] } measured again.
  adapt: null,
  // The practice boards (practiceSim: ?chapter=N, the admin jump): null = 4.0.0's recorded kill receipts, or the share (0..1) of everything a wave
  // schedules that the rehearsal is paid for. garrisons: null = data/garrisons.js, or [{orders:[[site, family, branch], ...]}, ...] per stage.
  rehearse: null,
  garrisons: null,
};
