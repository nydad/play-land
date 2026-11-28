// 2026-11-28 | v1.1 round 2, newcomer ramp on the compact map (rules 7).
// Normal seeds 1–5: hint followers and barn defenders cleared chapters 1–2 on their first try.
// Chapter 1 peak: normal bot median 72 (seeds 1–3), maximum 105 across 15 newcomer runs.
export const TUNING = {
  countMul: [12, 9.5, 3.27, 3.45, 1.36],
  intervalMul: [0.13, 0.141, 0.41, 0.415, 0.88],
  coinMul: [0.9, 0.27, 0.25, 0.18, 0.115],
  chapterHpMul: [2.6, 7.6, 2.7, 1.63, 1.4],
  bossHpMul: [1.08, 2.2, 3.5, 3.4, 0.82],
  speedMul: [1.05, 1.28, 1.35, 1.22, 1.29],
  xpBase: 263, xpGrowth: 1.155,
  ultCost: [2850, 3100, 4400, 10500, 12200],
};
