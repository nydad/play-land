// What a burrow level looks like and says (3.1.4). Presentation only, with one exception: tools/stage-digest.mjs does not hash this file, but
// MOUTH_CLEAR is read by map.js for the crate spots, which the digest does hash through MAP.crateSpots (MAP.decor it does not). What a level
// does to a wave (escort sizes, the crowned guard, the escorts' pace) lives in BURROW_GROWTH (burrows.js), which is hashed.
//
//   level  stages  look
//   1      1-4     the plain hole (a road's mouth until its own growth stage)
//   2      5-8     twin mouths with clods (from the road's growth stage, N5 E6 W7 S8)
//   3      9-12    dark mounds, a rim of bones and stones, a skull with two eyes that flash in the road's colour
//   4      13-16   thorn-root arches, ridge thorns and a banner in the road's colour
//   5      17-20   charred mounds with horns and ember cracks, a horned skull totem, embers and black smoke
// The endless forest plays stage 8's forest and shows level 2 (burrows.js).

// The briefing's line on the stage a level starts (a road's twin mouths, level 2, name their road: briefing.js).
export const LEVEL_LINES = Object.freeze({
  3: '굴이 3단계가 되었어요: 마지막 웨이브에 왕관 쓴 굴지기가 나와요.',
  4: '굴이 4단계가 되었어요: 호위가 한 마리씩 더 나오고 굴지기가 갑옷을 입어요.',
  5: '굴이 5단계가 되었어요: 웨이브마다 굴지기가 나오고 호위가 빨라져요.',
});
// What a level's guard is called in the forecast ("왕관 쓴 굴지기"), whatever animal wears the crown.
export const GUARD_NAME = '왕관 쓴 굴지기';

// The ring the road marker pulses on each mouth of a level, and how big the burrow arrow stands (road tint stays the arrow's).
export const LEVEL_MARKS = Object.freeze({
  2: { ring: 0xffb458, grow: 1 },
  3: { ring: 0xece3c8, grow: 1.08 },
  4: { ring: 0xa5e05c, grow: 1.16 },
  5: { ring: 0xff7b3a, grow: 1.24 },
});

// The level-up moment: the camera tour lingers on one mouth for `hold` seconds (of the tour's own), and the burst's colours.
export const LEVEL_UP = Object.freeze({
  hold: 1.5,
  // The mouth the tour rests on at each level (the others burst without the camera).
  path: Object.freeze({ 2: null, 3: 'N', 4: 'E', 5: 'W' }),
  burst: Object.freeze({ 2: 0xf6aa3d, 3: 0xece3c8, 4: 0xa5e05c, 5: 0xff7b3a }),
});

// Clear room around a mouth (m from its centre). The twin mounds with their rims, arches and totems reach about 3.4 m, so
// crates keep 3.8 m and a prop of the forest its own size beyond 3.1 m (map.js nearMouth; the plain hole needed 3 and 2.25).
export const MOUTH_CLEAR = Object.freeze({ crate: 3.8, decor: 3.1 });

// How bright (0-1.25) the eyes of a level-3 skull and a level-5 totem are at time t for a road with this phase: they flash, and blink
// twice every few seconds.
export function eyeFlash(t, phase) {
  const k = (t * 0.62 + phase) % 1;
  const blink = k > 0.9 ? 0.15 : k > 0.82 ? 1.25 : 1;
  return blink * (0.72 + 0.28 * Math.sin(t * 3.1 + phase * 6.3));
}
