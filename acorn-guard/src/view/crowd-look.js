// 6.0.0 the numbers of a sweep's show (view/crowd.js plays them; the HUD reads when the field's own count takes over). No three.js here.
export const CROWD_FX = Object.freeze({
  window: 1.5,            // seconds: the kills of one sweep (data/v6/waves.js HORDE.sweepWindow)
  show: 10, endless: 20,  // the count comes up at this many falls in the window,
  hold: 0.75,             // and lets go so long after its last rise
  tiers: [20, 40, 80],    // the words over it (HORDE.tiers)
  ripple: 0.08, most: 0.3, // a fall a metre further from the blast pops this much later, up to `most` s
  acorns: [10, 18, 30, 44], cheap: 0.45, crowded: 0.25, // flying acorns by tier (the last: a horde swept clean) and their share on the phone's rungs
  // 6.0.0 the burst: this many falls in one frame send a shock ring out over the grass; while the count is up a falling body's own acorn flies to the
  // leader from where it popped (every `each`-th on the full, cheap and crowded rung, `air` of them in the air at most).
  burst: 7, each: [1, 3, 6], air: [110, 48, 24],
  stop: [0.04, 0.07, 0.1], bump: [0.3, 0.42, 0.55],     // the freeze (never over 0.2 s) and the shake by tier
});
