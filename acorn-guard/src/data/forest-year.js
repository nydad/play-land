// 3.7.0 숲의 한 해 (docs/SEQUEL.md F10, F11): the endless forest's year. From endless wave 25 the forest turns a wheel of five zones of 24
// waves each, in the order 솔숲, 꽃밭, 풍차 언덕, 버섯 개울, 겨울숲, so a year is 120 waves: year 1 is k25-144, year 2 starts at 145 with the
// 숲지기 festival. Waves 1-24 have no zone. The zone is a pure function of the endless wave k (sim/forest.js forestWave): nothing about it is
// saved, so a reload, a retry and the forecast all derive it again. Only the zones in BUILT play their rules (3.7.0: 솔숲 and 겨울숲); the
// others play exactly as 3.6.0 until their milestone builds them, their snow included.
//
// A leaf of the data layer (it reads nothing): the sim, the view and the UI read it. The story never does, and tools/freeze-check.mjs leaves
// forest-*.js out of its 1부 hash.
//
// The events of the year, fixed here and in sim/phase.js so the sim, the view and the HUD agree on their names:
//   phaseBreak {id, enemy, phase: 1|2, x, z, pay}   a leader's bar breaks (sim/phase.js; the view pongs over it)
//   bossCue    {id, kind: 'wind', path, d0, d1, t}  a master's move shows on its road t s before it lands (the eagle's wind over d0-d1)
//   gearGain   {id: 'feather'}                      the hero's gear arrives, once a run (the feather pad from k49)
//   zoneEnter  {zone, year}                         the forest enters a zone (the zone band)
//   festival   {year}                               the 숲지기 festival's crate falls at the start of k145, 265, ...

//   from        the wheel's first endless wave (the 솔숲 clearing opens there: FOREST.from)
//   zoneLength  waves a zone lasts: four epochs of EPOCH waves, one forest board each
//   length      waves a year lasts: the five zones
//   zones       the wheel's order
export const YEAR = Object.freeze({ from: 25, zoneLength: 24, length: 120,
  zones: Object.freeze(['pine', 'flower', 'windmill', 'brook', 'winter']) });
// The zones whose rules are built. The others play as 3.6.0.
export const BUILT = Object.freeze(['pine', 'winter']);
export const isBuilt = id => BUILT.includes(id);
// Waves an epoch lasts: the forest's board can change only every FOREST.period (6) waves (endless-forest.js epochOf), so a zone shows four boards.
const EPOCH = 6;
// Frozen and kept per k: the view and the HUD ask every frame, and no caller can change what another one reads.
const zoneCache = new Map();
// The zone of endless wave k, or null below YEAR.from. Only for the endless forest: the caller checks the mode, since a story wave of stages 9-20
// has a positive forestWave too (the story runs to wave 120, ENDLESS.offset is 48).
//   id     the zone (YEAR.zones)              index  its place in the wheel (0-4)    year   1 from k25, 2 from k145, ...
//   first  the k of the zone's first wave     local  waves since then (0-23)         epoch  floor(local/6): which of its four boards (0-3)
// Pure. Years 1-2 keep this order; the year-3 shuffle (4.0.0) will add a seed argument.
export function zoneAt(k) {
  if (!(k >= YEAR.from)) return null;
  let zone = zoneCache.get(k);
  if (!zone) {
    const n = k - YEAR.from, local = n % YEAR.zoneLength, index = Math.floor(n / YEAR.zoneLength) % YEAR.zones.length;
    zone = Object.freeze({ id: YEAR.zones[index], index, year: Math.floor(n / YEAR.length) + 1, first: k - local, local, epoch: Math.floor(local / EPOCH) });
    zoneCache.set(k, zone);
  }
  return zone;
}
// The zone of endless wave k when its rules are built, else null.
export const builtZoneAt = k => { const z = zoneAt(k); return z && isBuilt(z.id) ? z : null; };
// The first wave of every year from the second (k145, 265, ...): the 숲지기 festival.
export const isFestival = k => k > YEAR.from && (k - YEAR.from) % YEAR.length === 0;
