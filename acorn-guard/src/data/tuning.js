// 2026-11-29 | v2.0.0 (rules 10), third to fifth playtest rounds ("the deployed v1.2 build is a
// little tight"; towers earn their price; "the start a little easier still"). Chapters 1-2 sit
// clearly below the deployed tuning (3.2/6.7 after the fifth round);
// chapters 3-5 keep late luck: the normal bot clears with a few chapter 4-5 retries, the lazy bot
// stalls in chapters 3-4. Chapter 3-5 HP rose with the stronger shroom/mirror and branch edges.
// Numbers and the deployed baseline are in docs/balance-report.txt (v2.0 section).
export const TUNING = {
  countMul: [12, 9.5, 3.27, 3.45, 1.36],
  intervalMul: [0.13, 0.141, 0.41, 0.415, 0.88],
  coinMul: [0.94, 0.26, 0.17, 0.18, 0.22],
  chapterHpMul: [3.2, 6.7, 4.3, 2.95, 3.3],
  bossHpMul: [4.5, 2.1, 0.75, 0.86, 0.77],
  speedMul: [1.05, 1.28, 1.35, 1.22, 1.29],
  xpBase: 263, xpGrowth: 1.155,
  ultCost: [2850, 3100, 4400, 10500, 12200],
  treeMul: [0.75, 0.8, 0.86, 0.92, 0.96],
};
