// 3.7.0 숲의 우두머리 (docs/SEQUEL.md F6): a leader's three-segment bar. The numbers live in data/bars.js; this file runs the bars (phases, once a
// tick before deaths) and tells the movers which segment a leader is in and which cadence its moves use. Runtime only: a checkpoint is taken at a
// wave's start and a load clears the field, so a bar and its timers live inside one wave and nothing is saved.
// The skeleton: nothing calls phases yet and no leader has a bar, so every leader is in its first segment at the slow cadence.
//
// The events of the year, fixed here and in data/forest-year.js so the sim, the view and the HUD agree on their names:
//   phaseBreak {id, type, phase: 1|2, x, z, pay}    a leader's bar breaks (here; the view pongs over it)
//   bossCue    {id, kind: 'wind', path, d0, d1, t}  a master's move shows on its road t s before it lands (the eagle's wind over d0-d1)
//   gearGain   {id: 'feather'}                      the hero's gear arrives, once a run (the feather pad from k49)
//   zoneEnter  {zone, year}                         the forest enters a zone (the zone band)
//   festival   {year}                               the 숲지기 festival's crate falls at the start of k145, 265, ...

export function phases(c) {}          // C: runs once a tick
export const phaseOf = (c, e) => 0;   // 0, 1, 2: the segment the leader is in
export const beatOf = (c, e) => 0;    // 0, 1, 2: which cadence its moves use (slow, normal, fast)
