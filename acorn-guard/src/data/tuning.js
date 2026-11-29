// v3: the entire horde passes every older defence. Counts scale the authored groups;
// intervalMul and tempo pace their ranks. fieldLimit leaves headroom for summons and butterflies.
export const TUNING = {
  fieldLimit: 300,
  countMul: [25, 24.7, 8.5, 8, 3],
  intervalMul: [0.065, 0.06, 0.17, 0.23, 0.5],
  tempo: [0.8, 0.78, 0.75, 0.78, 0.82],
  coinMul: [0.50, 0.171, 0.113, 0.129, 0.165],
  waveStep: [8.8, 8.8, 8.8, 8.8, 22],
  chapterHpMul: [2.95, 11.2, 10, 7.35, 4.4],
  bossHpMul: [6.3, 20, 4.3, 5.5, 1.35],
  speedMul: [1.05, 1.365, 1.58, 1.68, 1.65],
  xpBase: 342, xpGrowth: 1.155,
  ultCost: [4995, 5440.5, 7722, 18427.5, 21411],
  treeMul: [0.75, 0.8, 0.86, 0.92, 0.96],
};
