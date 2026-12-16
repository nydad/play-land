// 3.7.0 숲의 한 해 (docs/SEQUEL.md F10, F11): the endless forest's year. From endless wave 25 the forest turns a wheel of five zones of 24
// waves each, in the order 솔숲, 꽃밭, 풍차 언덕, 버섯 개울, 겨울숲, so a year is 120 waves: year 1 is k25-144, year 2 starts at 145 with the
// 숲지기 festival. Waves 1-24 have no zone. The zone is a pure function of the endless wave k (sim/forest.js forestWave): nothing about it is
// saved, so a reload, a retry and the forecast all derive it again. Only the zones in BUILT play their rules (3.7.0: 솔숲 and 겨울숲; 3.8.0:
// 버섯 개울; 3.9.0: 꽃밭; 4.0.0: 풍차 언덕, so all five); an unbuilt one played exactly as 3.6.0 until its milestone built it, its snow included.
//
// A leaf of the data layer (it reads mix.js only): the sim, the view and the UI read it. The story never does, and tools/freeze-check.mjs leaves
// forest-*.js out of its 1부 hash.
//
// The events of the year, fixed here and in sim/phase.js so the sim, the view and the HUD agree on their names:
//   phaseBreak {id, enemy, phase: 1|2, x, z, pay}   a leader's bar breaks (sim/phase.js; the view pongs over it)
//   bossCue    {id, kind: 'wind', path, d0, d1, t}  a master's move shows on its road t s before it lands (the eagle's wind over d0-d1;
//                                                   3.8.0 kind 'ripple': the 수달 대장's dive over d0-d1)
//   bossRetreat {id, enemy, x, z}                   3.8.0 a story visit's leader dives away at its bar's break (sim/phase.js)
//   gearGain   {id: 'feather'}                      the hero's gear arrives, once a run (the feather pad from k49)
//   zoneEnter  {zone, year}                         the forest enters a zone (the zone band)
//   festival   {year}                               the 숲지기 festival's crate falls at the start of k145, 265, ... (`year`: the years kept, 1 at k145)
import { mix } from './mix.js';

//   from        the wheel's first endless wave (the 솔숲 clearing opens there: FOREST.from)
//   zoneLength  waves a zone lasts: four epochs of EPOCH waves, one forest board each
//   length      waves a year lasts: the five zones
//   zones       the wheel's order
export const YEAR = Object.freeze({ from: 25, zoneLength: 24, length: 120,
  zones: Object.freeze(['pine', 'flower', 'windmill', 'brook', 'winter']) });
// The zones whose rules are built. The others play as 3.6.0. 3.8.0: 버섯 개울 (the shallows, the otter, the 수달 대장). 3.9.0: 꽃밭 (the bushes, the
// salamander, the 꽃사마귀 여왕). 4.0.0 풍차 언덕: the last of the five (extra burrow moves, the turtle, the 큰뿔 사슴; endless-forest.js extraAt).
export const BUILT = Object.freeze(['pine', 'flower', 'windmill', 'brook', 'winter']);
export const isBuilt = id => BUILT.includes(id);
// Waves an epoch lasts: the forest's board can change only every FOREST.period (6) waves (endless-forest.js epochOf), so a zone shows four boards.
const EPOCH = 6;
// Frozen and kept per k: the view and the HUD ask every frame, and no caller can change what another one reads.
const zoneCache = new Map();
// The zone of endless wave k, or null below YEAR.from. Only for the endless forest: the caller checks the mode, since a story wave of stages 9-20
// has a positive forestWave too (the story runs to wave 120, ENDLESS.offset is 48).
//   id     the zone (YEAR.zones)              index  its place in the wheel (0-4)    year   1 from k25, 2 from k145, ...
//   first  the k of the zone's first wave     local  waves since then (0-23)         epoch  floor(local/6): which of its four boards (0-3)
// Pure. Every year keeps this order (4.0.0: the year-3 shuffle was cut, the M4 brief §1.5 item 1; year 3 overlaps two forests instead: OVERLAP).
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
// The years the forest has been kept at endless wave k: 0 before the first festival, 1 from k145, 2 from k265 (the festival's `year`, the barn's sign).
export const yearsKept = k => k > YEAR.from ? Math.floor((k - YEAR.from) / YEAR.length) : 0;
// 4.0.0 셋째 해 (docs/SEQUEL.md F10; the M4 brief §1.5 item 1 cut the zone shuffle, so year 3 keeps the overlap alone): from year `fromYear` (k265)
// two forests overlap. A zone in `zones` keeps half the ground of the zone named there (꽃밭 half of 솔숲's resin, 풍차 언덕 half of 꽃밭's bushes;
// sim/zones.js places the half table by ZONE.salt.overlap). Pure in k like the wheel, nothing saved.
export const OVERLAP = Object.freeze({ fromYear: 3, zones: Object.freeze({ flower: 'pine', windmill: 'flower' }) });
// The zone whose ground half-stays at endless wave k (OVERLAP), or null: k289-312 'pine', k313-336 'flower', then every year after.
export const overlapAt = k => {
  const z = builtZoneAt(k), from = z && z.year >= OVERLAP.fromYear ? OVERLAP.zones[z.id] : null;
  return from && isBuilt(from) ? from : null;
};

// 3.7.0 the wheel's words (docs/SEQUEL.md F10-F12). Player text lives here, not in text.js: the story's digest hashes text.js, and none of this is
// the story's. The built zones only: an unbuilt zone plays as 3.6.0 and says nothing.
//   name   the zone's name (the forecast chip, the records)          enter  the zone band at its first wave: 'title · line'
//   chip   the rule chip's word in the omen row (ui/index.js omenHud)  rule   what a tap on it says: 'line · line'
export const ZONE_TEXT = Object.freeze({
  pine: Object.freeze({ name: '솔숲', enter: '솔숲에 들어왔어요! · 송진에선 느려지고 불이 오래 타요', chip: '송진',
    rule: '송진 자리에선 동물이 느려져요 · 그 위의 불은 두 배 오래 타요' }),
  flower: Object.freeze({ name: '꽃밭', enter: '꽃밭에 들어왔어요! · 꽃 앞에서 친구들이 줄을 서요', chip: '꽃',
    rule: '꽃 앞에서 친구들이 줄을 서요 · 한꺼번에 나올 때 대포로!' }),
  brook: Object.freeze({ name: '버섯 개울', enter: '버섯 개울에 들어왔어요! · 개울을 건너면 젖어요', chip: '여울',
    rule: '개울을 건너면 젖어요 · 젖은 친구엔 번개 버섯!' }),
  winter: Object.freeze({ name: '겨울숲', enter: '겨울숲에 들어왔어요! · 겨울 징조가 돌아왔어요' }),
  // 4.0.0 풍차 언덕 (built in 4.0.0: every reader asks by a built zone).
  windmill: Object.freeze({ name: '풍차 언덕', enter: '풍차 언덕에 들어왔어요! · 굴이 자주 이사를 가요', chip: '굴 이사',
    rule: '이 언덕은 굴이 이사를 가요 · 한 웨이브 앞서 보여요' }),
});
//   calendar  the forecast's chip at k1-24, before the first zone     forecast  the chip two waves and one wave before a built zone ('곧' at 0)
//   refund    the countdown before a built zone (REFUND)               festival  the 숲지기 crate's line ('{N}년': the years kept)
//   notice    once, when a save past k48 loads (the forest it skipped) record    the records' endless line, from the best wave
//   sign      the barn's sign from the first festival on        overlap   4.0.0 year 3's two forests (OVERLAP): the chip and the band
export const YEAR_TEXT = Object.freeze({
  calendar: n => '다음 숲까지 ' + n + '웨이브',
  forecast: (n, zone) => '숲 변화 · ' + (n > 0 ? n + '웨이브 뒤' : '곧') + ' · ' + zone,
  refund: '숲이 바뀌기 전이에요 · 초소 셋까지 제값에 팔아요',
  festival: n => '숲지기 ' + n + '년 잔치! 황금 보급이에요 · 빛기둥으로 달려가요',
  notice: '끝없는 숲에 계절이 돌아요 · 지나온 숲의 선물을 받았어요',
  record: (n, zone) => n + '년째' + (zone ? ' · ' + zone : ''),
  sign: n => '숲지기 ' + n + '년',
  // 4.0.0 셋째 해: the omen row's chip of an overlapping zone (its tap says the band's line) and the band at its first wave, after the zone's own.
  overlap: Object.freeze({ chip: '두 숲이 겹쳐요', enter: '두 숲이 겹쳐요! · 지난 숲의 땅이 반쯤 남아요' }),
});
// One look and one music palette per built zone. `look` has the shape of data/winter.js LOOKS (view/mood.js blends it in while the zone rules,
// the winter omen's own look on top); `music` is an index of audio/music.js PALETTES (2 the harp, 3 the glass bells, 6 spring1: 2부 act 1's
// water drops, which 버섯 개울 shares with the act it comes from).
export const ZONE_PALETTES = Object.freeze({
  pine: Object.freeze({ music: 2, look: Object.freeze({ fog: '#d8ecd0', fogAmount: 0.3, hemi: '#e6f6d6', hemiGround: '#9fb27e', hemiAmount: 0.3,
    sun: '#ffe7b0', sunAmount: 0.25, thaw: 0.6, sat: 0.04 }) }),
  // 3.9.0 a warm meadow: a pink-gold haze, a bright sun, grass green from below, the snow gone (the meadow's marimba, palette 0).
  flower: Object.freeze({ music: 0, look: Object.freeze({ fog: '#f2e4e6', fogAmount: 0.28, hemi: '#fbeef0', hemiGround: '#a6b97c', hemiAmount: 0.3,
    sun: '#fff0c4', sunAmount: 0.3, thaw: 0.7, sat: 0.06 }) }),
  // 3.8.0 a cool, wet green: a blue-green haze, mossy light from below, the road dark and wet (thaw), no snow left on it.
  brook: Object.freeze({ music: 6, look: Object.freeze({ fog: '#cfe7df', fogAmount: 0.3, hemi: '#dcf2ea', hemiGround: '#87ad8c', hemiAmount: 0.32,
    sun: '#eef6e2', sunAmount: 0.2, thaw: 0.85, sat: 0.03 }) }),
  winter: Object.freeze({ music: 3, look: Object.freeze({ fog: '#dde8f3', fogAmount: 0.32, hemi: '#dbe8ff', hemiGround: '#a7b4d0', hemiAmount: 0.3,
    frost: 0.45, sat: -0.04 }) }),
  // 4.0.0 풍차 언덕 a breezy green-gold: pine's look a little warmer and brighter on a windy hill (pine's music: no new score, M4 brief §1.5 item 4).
  windmill: Object.freeze({ music: 2, look: Object.freeze({ fog: '#e4edcf', fogAmount: 0.26, hemi: '#f1f4d8', hemiGround: '#a9b47a', hemiAmount: 0.3,
    sun: '#ffe9a8', sunAmount: 0.3, thaw: 0.65, sat: 0.05 }) }),
});

// 겨울숲's omens (F11): every epoch (6 waves) of a built winter zone plays one of the story's 겨울 징조 (data/omens.js), drawn from the run's seed by
// mix(seed, year*8 + epoch, salt) and never the previous epoch's (a repeat steps to the next id). Year 1 leaves out `firstYearSkip`: the deep
// forest's run from seed 1's k121 board fell at k142 under 질풍 with all eight (3.6.0 held it to k150), and held to k150 without the dark, the
// wind and the fog. Pure: sim/omen.js omenFx rules by it, the HUD and the mood show it.
export const WINTER_OMENS = Object.freeze({ ids: Object.freeze(['night', 'gale', 'hoarfrost', 'iceroad', 'skyfog', 'harvest', 'swarmnight', 'meltroad']),
  salt: 0xd2c1, firstYearSkip: Object.freeze(['night', 'gale', 'skyfog']) });
const omenIds = year => year > 1 || !WINTER_OMENS.firstYearSkip.length ? WINTER_OMENS.ids : WINTER_OMENS.ids.filter(id => !WINTER_OMENS.firstYearSkip.includes(id));
// The omen id of endless wave k (null outside a built winter zone). One answer kept: every animal asks it every tick.
let lastOmen = { seed: NaN, at: -1, id: null };
export function winterOmen(seed, k) {
  const z = builtZoneAt(k);
  if (z?.id !== 'winter') return null;
  const at = z.year * 8 + z.epoch;
  if (lastOmen.seed === seed && lastOmen.at === at) return lastOmen.id;
  const ids = omenIds(z.year), n = ids.length;
  let id = null;
  for (let e = 0; e <= z.epoch; e++) {
    let i = Math.floor(mix(seed, z.year * 8 + e, WINTER_OMENS.salt) * n);
    if (ids[i] === id) i = (i + 1) % n;
    id = ids[i];
  }
  lastOmen = { seed, at, id };
  return id;
}
// The first wave of the next built zone within `span` waves of endless wave k (k itself included): {id, k, in}, or null.
export function builtStartAhead(k, span = 2) {
  for (let n = 0; n <= span; n++) { const z = builtZoneAt(k + n); if (z?.local === 0) return { id: z.id, k: k + n, in: n }; }
  return null;
}

// The refund window (F12): in the countdown before a built zone's first wave the first `sells` towers sold pay all they cost.
export const REFUND = Object.freeze({ sells: 3 });
