// 2026-11-30 | v2.1.0 (rules 11): 낙엽 덫 replaces the lantern; mid-chapter crunch waves (a crowned pack in
// chapter 1, pincers in chapters 2-3), chapter 5's black tier, the mirror aims at the strongest, and the difficulty
// select (hard: animals 1.05x HP). Numbers and checks on seeds 1-20 are in docs/balance-report.txt (v2.1 section).
//
// 2026-11-29 | v2.0.0 (rules 10), third to fifth playtest rounds ("the deployed v1.2 build is a
// little tight"; towers earn their price; "the start a little easier still"). Chapters 1-2 sit
// clearly below the deployed tuning (3.2/6.7 after the fifth round);
// chapters 3-5 keep late luck: the normal bot clears with a few chapter 4-5 retries, the lazy bot
// stalls in chapters 3-4. Chapter 3-5 HP rose with the stronger shroom/mirror and branch edges.
// Numbers and the deployed baseline are in docs/balance-report.txt (v2.0 section).
export const TUNING = {
  // v2.1 (playtest: "몬스터를 더 나오게", "속도감"): 1.3 times the animals at 1/1.3 the health and acorns each,
  // and the whole wave schedule plays in `tempo` of its authored time.
  countMul: [15.6, 12.35, 4.25, 4.0, 1.5],
  intervalMul: [0.1, 0.108, 0.315, 0.36, 0.8],
  tempo: [0.8, 0.78, 0.75, 0.78, 0.82],
  coinMul: [0.723, 0.2, 0.131, 0.138, 0.169],
  // v2.1 chapter 3 (2.3 -> 2.7): with the crow pincer the normal bot kept 75-87 of its barn; "2~3장은 기반을 잘 안 다지면
  // 어렵게" asks for 45-75 with bites, and a weak chapter 2 road (the lazy or careless bot's) costs 20-40 more.
  // v2.1 chapter 5 (2.3 -> 2.2): its black mice, weasels and ants carry 2.2x HP and a shield for the same raw HP as the
  // beetles they replace, and the bear grows (0.77 -> 1.0) so the finale reaches the mirrors' road.
  chapterHpMul: [2.7, 6.6, 2.7, 2.3, 2.2],
  // v2.1: the king beetle 0.86 -> 0.8 (it decided the chapter 4 runs that failed outright); the bear 0.77 -> 1.0.
  bossHpMul: [4.5, 2.1, 0.75, 0.8, 1.0],
  // v2.1 mid-chapter bosses: the boss of the chapter before returns in waves 5-7 (boar in 2, mole king in 3,
  // crow king in 4, king beetle in 5) at its base HP times this.
  returnBossHp: [1, 3.2, 1.3, 1.6, 1.1],
  speedMul: [1.05, 1.28, 1.35, 1.22, 1.29],
  // Stage of each evolution. Price the intervening levels from the authored waves' kill XP.
  // A numeric xpBase still selects a fixed starting price for standalone forests.
  xpBase: [1, 3, 5, 7], xpGrowth: 1.16,
  ultCost: [3700, 4030, 5720, 13650, 15860],
  treeMul: [1, 0.8 / 0.75, 0.86 / 0.75, 0.92 / 0.75, 1.28],
};
