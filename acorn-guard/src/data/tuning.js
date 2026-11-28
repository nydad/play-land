// 2026-11-28 | v1.2 balance pass 1 (rules 9): scarcer coins from chapter 2, bosses retuned, fever per chapter.
// Normal bot seeds 1–3 clears all five chapters; chapter 1 is still too easy for cannon-only (see balance-report).
// Not yet validated on seeds 11–15 (§20.D D20); chapter 2 newcomer clears remain below target.
export const TUNING = {
  countMul: [12, 9.5, 3.27, 3.45, 1.36],
  intervalMul: [0.13, 0.141, 0.41, 0.415, 0.88],
  coinMul: [0.94, 0.26, 0.17, 0.18, 0.22],
  chapterHpMul: [3.5, 7.8, 3.4, 2.15, 2.3],
  bossHpMul: [4.5, 2.1, 0.75, 0.86, 0.77],
  speedMul: [1.05, 1.28, 1.35, 1.22, 1.29],
  xpBase: 263, xpGrowth: 1.155,
  ultCost: [2850, 3100, 4400, 10500, 12200],
  treeMul: [0.75, 0.8, 0.86, 0.92, 0.96],
};
