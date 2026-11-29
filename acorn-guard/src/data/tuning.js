// 2026-11-29 | v2.0.0 (rules 10), third to fifth playtest rounds ("the deployed v1.2 build is a
// little tight"; towers earn their price; "the start a little easier still"). Chapters 1-2 sit
// clearly below the deployed tuning (3.2/6.7 after the fifth round);
// chapters 3-5 keep late luck: the normal bot clears with a few chapter 4-5 retries, the lazy bot
// stalls in chapters 3-4. Chapter 3-5 HP rose with the stronger shroom/mirror and branch edges.
// Numbers and the deployed baseline are in docs/balance-report.txt (v2.0 section).
export const TUNING = {
  // v2.1 (playtest: "몬스터를 더 나오게", "속도감"): 1.3 times the animals at 1/1.3 the health and acorns each,
  // and the whole wave schedule plays in `tempo` of its authored time.
  countMul: [15.6, 12.35, 4.25, 4.5, 1.77],
  intervalMul: [0.1, 0.108, 0.315, 0.32, 0.677],
  tempo: [0.8, 0.78, 0.75, 0.75, 0.75],
  coinMul: [0.723, 0.2, 0.131, 0.138, 0.169],
  chapterHpMul: [2.46, 5.15, 3.3, 2.27, 2.54],
  bossHpMul: [4.5, 2.1, 0.75, 0.86, 0.77],
  speedMul: [1.05, 1.28, 1.35, 1.22, 1.29],
  xpBase: 342, xpGrowth: 1.155,
  ultCost: [3700, 4030, 5720, 13650, 15860],
  treeMul: [0.75, 0.8, 0.86, 0.92, 0.96],
};
