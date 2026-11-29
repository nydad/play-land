// v4: one entry per stage (8). Counts scale the authored groups; intervalMul and tempo pace their ranks so
// a wave's spawning lasts 18-32 s. fieldLimit leaves headroom for summons and butterflies.
// First guess, not yet calibrated against the bots (tools/depth-study.mjs, tools/chapter-check.mjs).
export const TUNING = {
  fieldLimit: 300,
  countMul: [14, 14, 4.8, 4.6, 1.7, 1.7, 1.7, 1.7],
  intervalMul: [0.065, 0.071, 0.21, 0.22, 0.59, 0.59, 0.59, 0.59],
  tempo: [0.7, 0.55, 0.55, 0.52, 0.5, 0.47, 0.45, 0.44],
  coinMul: [0.893, 0.302, 0.2, 0.224, 0.291, 0.291, 0.291, 0.291],
  waveStep: [8.8, 8.8, 8.8, 8.8, 22, 22, 22, 22],
  chapterHpMul: [2.95, 11.2, 10, 7.35, 4.4, 5.5, 6.875, 8.594],
  bossHpMul: [6.3, 20, 4.3, 5.5, 1.35, 1.62, 1.944, 2.333],
  speedMul: [1.05, 1.365, 1.58, 1.68, 1.65, 1.65, 1.65, 1.65],
  xpBase: 342, xpGrowth: 1.155,
  ultCost: [4995, 5440.5, 7722, 18427.5, 21411, 21411, 21411, 21411],
  treeMul: [0.75, 0.8, 0.86, 0.92, 0.96, 0.96, 0.96, 0.96],
};
