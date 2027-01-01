// 6.0.0 the wave overlay (G2 two threats at once, G3 HORDES). Owner: THREAT. Read only under s.run.v6, laid over the campaign's own wave table
// (data/waves.js, data/spring/waves.js) when the run is made: OVERLAY[campaign][stage][wave 1..6] = {
//   add:     [group, ...] appended after the wave's own groups (so a saved crown plan keeps its indexes)
//   replace: [group, ...] instead of the wave's own groups (a whole new wave; `add` still goes after it)
//   count, hp, pace: multipliers on this wave's ordinary groups (on top of THREAT.ramp)
//   tip, crunch:     replace the wave's notice line / its set-piece mark }
// A group: { enemy, path, count, interval, delay, elite?, hpScale?, pace? }. path: 1부 a road (N E W S), 2부 an opening slot (N E W S too: the deal turns it).
// A group made with horde() is a mass: its count, interval and delay are literal (seconds after the wave starts; the stage's count and tempo do
// not touch it), it teaches XP without raising the hero's prices, the spawner warns HORDE.warn s ahead (event hordeWarn) and s.hordes follows it.
// Groups marked twin:true are ordinary groups of a two-road wave; the mark only reaches the forecast (preview row `twin`).
export const HORDE = {
  warn: 4,            // seconds of notice before the first body
  sweepShare: 0.9,    // the share of a horde that must fall (not leak) for 'hordeSwept' to say clean:true
  sweepWindow: 1.5,   // seconds: the kills inside this window are one sweep (s.sweep.best, the gate's "largest single sweep")
  tiers: [20, 40, 80],// sweep sizes that emit 'sweep' (each once per sweep)
};
export const horde = (enemy, path, count, { span = 6, delay = 12, hpScale = 1, pace = 1 } = {}) =>
  ({ enemy, path, count, interval: span / Math.max(1, count - 1), delay, elite: false, hpScale, pace, horde: true, bonusXp: true });
export const OVERLAY = { winter: {}, spring: {} };
