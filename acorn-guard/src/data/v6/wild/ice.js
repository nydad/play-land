// 6.0.0 살얼음 (package 짐승; ANIMALS.md section 7). Six metres of a road are thin ice. Every time he runs across it, it cracks; the third time it goes, with everybody on it.
// src/sim/wild/ice.js reads c.v6.wild.ice; where it lies: data/v6/wild/places.js spots.
export const ICE = Object.freeze({
  on: false,
  len: 6, half: 1.35, clear: 1.9, // m of road, half its width, m from its middle line to the nearest site
  cracks: 2,                      // it holds with so many; the next one breaks it. A spot may start with some (spots: cracks).
  run: 3, cross: 4.2,             // a crossing: at a run, so many metres of it
  hard: ['snail', 'beetle', 'turtle', 'badger', 'hedgehog', 'dungBeetle'],   // who cracks it by walking over it (and every leader), once each
  glide: 1.35, out: { mul: 1.5, time: 3 },   // whole ice is on their side: they slide over it, and run on faster for a while where no 길막 stops them
  plunge: { share: 0.35, boss: 0.04, down: 2.5, daze: 2, wet: 4 },
  hero: 1.2,                      // s he splashes about when it breaks under him standing
  water: 0.8,                     // the pace of whoever wades through the hole until the wave is over
  pay: 2,
  text: Object.freeze({ name: '살얼음', tip: '살얼음이에요. 두 번 뛰어 금을 내고, 떼가 올라오면 한 번 더!', tip1: '살얼음에 벌써 금이 갔어요. 떼가 올라오면 뛰어서 건너요!', one: '쩍!', two: '쩌적!', out: '풍덩!',
    icon: 'flake',
    says: Object.freeze({ iceCrack: ['쩍! 금이 갔어요', '두 번 금이 가면 다음엔 깨져요'] }),
    buzz: Object.freeze({ iceCrack: 20, iceBreak: 60 }) }),
});
