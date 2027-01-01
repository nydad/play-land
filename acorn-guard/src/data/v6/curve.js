// 6.0.0 the acorn curve (G1 WIDTH). Owner: THREAT. Read only by a run whose s.run.v6 is true (docs/V6.md). Every number here is a MULTIPLIER on 4.0.0's own
// (1 = 4.0.0), unless its line says otherwise, so the neutral table plays 4.0.0. Per-stage lists are stage 1 first; a stage past the end reads the last entry.
export const CURVE = {
  // price of building / reaching level 1..5 (levelCost), and what the damage of each level is worth (shots, stings, poison, beams, shards, rattles).
  levelCost: [0.85, 0.85, 0.9, 1, 1.1],
  levelPower: [1, 0.95, 0.9, 0.8, 0.64],
  // price of the 1st, 2nd, ... bought star (the last entry repeats).
  starCost: [0.36, 0.45, 1.4, 2, 2.4],
  // ABSOLUTE: what one paid star multiplies the damage by (4.0.0: STAR.growth 1.12), and how much of a star's rolled damage and speed counts (1 = all).
  starGrowth: 1.06,
  starRoll: 0.5,
  // acorns in: kills and crates (TUNING.coinMul), the stage gift, the opening purse, and the bonus for a cleared wave.
  coin: { winter: [1.15, 1.6, 1.55, 1.45, 1.4], spring: [1.15, 1.4, 1.4, 1.4, 1.4] },
  gift: { winter: [1, 1.6, 5, 6, 5, 1], spring: [1, 1, 1.2, 1.3, 1.5, 1] },
  startMoney: { winter: 1, spring: 1 },
  clearBonus: 1,
  // The story's acorn factor (data/story-adapt.js) for these rules: null = 4.0.0's table, or { from, alpha, cap, expected:[...] } measured again.
  // Measured on these practice boards (median of seeds 1-3 at each stage's opening; [21] closes stage 20). A careful run holds about a tenth more.
  adapt: { from: 6, alpha: 0.8, cap: 2.5, expected: [0, 0, 7000, 15800, 26500, 38500, 53600, 75800, 98600, 128200, 167800, 202200, 238200, 278900, 329000, 382600,
    432800, 490100, 555900, 622300, 707600, 810000] },
  // The practice boards (practiceSim: ?chapter=N, the admin jump): null = 4.0.0's recorded kill receipts, or the share of everything a wave
  // schedules that the rehearsal is paid for (above 1: crates, calls and jackpots, which it does not play). garrisons: null = data/garrisons.js, or [{orders:[[site, family, branch], ...]}, ...] per stage.
  rehearse: 1.1,
  // About as many sites as a careful run holds: four a stage to stage 4, every site by stage 7.
  garrisons: [
    { orders: [['N3', 'sling', 'B'], ['F1', 'cannon', 'A'], ['N2', 'dandelion', 'A'], ['F4', 'cannon', 'B']] },
    { orders: [['A1', 'trap', 'B'], ['H1', 'sling', 'A'], ['C1', 'shroom', 'A'], ['F3', 'mirror', 'B']] },
    { orders: [['B1', 'hive', 'B'], ['W3', 'cannon', 'A'], ['C3', 'hive', 'A'], ['W2', 'mirror', 'A']] },
    { orders: [['C2', 'fountain', 'A'], ['H3', 'sling', 'A'], ['S2', 'shroom', 'A'], ['H4', 'dandelion', 'A']] },
    { orders: [['W5', 'shroom', 'B'], ['A2', 'cannon', 'A'], ['E1', 'cannon', 'A']] },
    { orders: [['W1', 'hive', 'A'], ['N6', 'sling', 'A'], ['E2', 'shroom', 'A']] },
    { orders: [['N1', 'mirror', 'A']] },
  ],
};
