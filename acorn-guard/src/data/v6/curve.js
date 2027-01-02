// 6.0.0 the acorn curve (G1 WIDTH). Owner: THREAT. Read only by a run whose s.run.v6 is true (docs/V6.md). Every number here is a MULTIPLIER on 4.0.0's own
// (1 = 4.0.0), unless its line says otherwise, so the neutral table plays 4.0.0. Per-stage lists are stage 1 first; a stage past the end reads the last entry.
export const CURVE = {
  // price of building / reaching level 1..5 (levelCost), and what the damage of each level is worth (shots, stings, poison, beams, shards, rattles).
  // (Lv5 is the cheap step, and the one before the first awakening: the careful player's comes about two minutes into the run.)
  levelCost: [1, 0.95, 0.9, 0.85, 0.63],
  levelPower: [1, 0.95, 0.9, 0.78, 0.6],
  // A new tower costs `step` more of its price for every tower that stands past the first `from`, `max` times at most. By the panel's own numbers a fresh
  // Lv1 tower gave two to three times the damage an acorn buys in a level or a star, all the way to stage 5: covering every site was the answer to every
  // question, and the careless player who did it beat the careful one. With this the next tower and the next level are about even from the sixth on.
  crowd: { from: 3, step: 0.1, max: 2 },
  // A tower that is the third, fourth ... of its family (by the order they were built) costs `step`, 2 x `step` ... more, for itself, its levels and its stars, `max`
  // times at most: the third cannon is no longer worth what the first hive is. Two families alone cleared the first five stages as often as all nine before this.
  same: { from: 2, step: 0.45, max: 3 },
  // price of the 1st, 2nd, ... bought star (the last entry repeats).
  starCost: [0.18, 1.03, 2.75, 3.6, 3.4],
  // ABSOLUTE: what one paid star multiplies the damage by (4.0.0: STAR.growth 1.12), and how much of a star's rolled damage and speed counts (1 = all).
  starGrowth: 1.06,
  starRoll: 0.5,
  // acorns in: kills and crates (TUNING.coinMul), the stage gift, the opening purse, and the bonus for a cleared wave.
  coin: { winter: [1.62, 1.55, 1.5, 1.45, 1.4], spring: [1.55, 1.4, 1.4, 1.4, 1.4] },
  // giftSpread: the share of the stage's gift that lies there when it opens, and what the bonuses of its first waves bring of the rest. (All of it at once built a
  // board before the first wave that the last one could not touch.)  crate: a crate's purse, times 4.0.0's.
  giftSpread: [0.4, 0.2, 0.2, 0.2],
  crate: 0.45,
  // m from the barn inside which no crate lands (its roof hid them).
  crateClear: 4.6,
  gift: { winter: [1, 1.6, 5, 6, 5, 1], spring: [1, 1, 1.2, 1.3, 1.5, 1] },
  startMoney: { winter: 1.3, spring: 1.3 },
  clearBonus: 1,
  // the supply of a lost wave's first retry (WAVE.retryGift 40 70 110 170 240 ... a stage; the 2nd brings twice, every later one three times as much): about a
  // wave's wages, so somebody who is stuck can build what was missing.
  // (4.0.0's list stops at stage 8 while a wave's wages grow eightfold: without the later entries a retry of stage 15 was paid a twentieth of one star.)
  retryGift: { winter: [3, 6, 5, 4, 3, 5, 5, 6, 6, 6, 7, 7, 8, 9, 8, 9, 10, 12, 13, 15], spring: [5, 7, 6, 5, 4, 4, 5, 5, 5, 6, 6, 6, 7, 8, 8, 8] },
  // The story's acorn factor (data/story-adapt.js) for these rules: null = 4.0.0's table, or { from, alpha, cap, expected:[...] } measured again.
  // Measured on these practice boards (median of seeds 1-3 at each stage's opening; [21] closes stage 20). A careful run holds the same (4판 31,700 · 6판 60,300 · 7판 89,300, four seeds).
  adapt: { from: 6, alpha: 0.8, cap: 2.5, expected: [0, 0, 9100, 19100, 30700, 41500, 59600, 86500, 114500, 150400, 194500, 232600, 272800, 320900, 377500, 439100, 497800,
    565200, 638200, 716900, 816600, 921000] },
  // The practice boards (practiceSim: ?chapter=N, the admin jump): null = 4.0.0's recorded kill receipts, or the share of everything a wave
  // schedules that the rehearsal is paid for (above 1: crates, calls and jackpots, which it does not play). garrisons: null = data/garrisons.js, or [{orders:[[site, family, branch], ...]}, ...] per stage.
  rehearse: 1.25,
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
  // From stage 9 on every tower is awake twice and a star at the price above bought 6% of one tower in 23: nothing worth a walk, so a board that bought
  // nothing did as well. From bought star `from` on a star costs `price` x the level 5 price (each further one x `step`) and multiplies the damage by `growth`.
  lateStars: { from: 6, price: 8.4, step: 1.2, growth: 1.14 },
  // 큰 별: at these bought stars the reel does not turn. The button shows two results side by side and the player takes the one he wants (one tap, as a branch),
  // each as strong as a jackpot roll ('trait' is the family's own symbol; `support` replaces a list for what slows). Nothing new is saved: it is a roll.
  bigStars: { at: { 7: ['trait', 'rate'], 10: ['dmg', 'range'] }, support: { 10: ['slow', 'range'] } },
};
