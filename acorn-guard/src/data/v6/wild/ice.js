// 6.0.0 살얼음 (package 짐승; ANIMALS.md section 7). Six metres of a road are thin ice. Every time he runs across it, it cracks; the third time it goes, with everybody on it.
// src/sim/wild/ice.js reads c.v6.wild.ice; where it lies: data/v6/wild/places.js spots.
export const ICE = Object.freeze({
  on: true,
  len: 6, half: 1.35, clear: 1.9, // m of road, half its width, m from its middle line to the nearest site
  cracks: 2,                      // it holds with so many; the next one breaks it. A spot may start with some (spots: cracks).
  run: 3, cross: 4.2,             // a crossing: at a run, so many metres of it
  // who cracks it by walking over it (and every leader), once each and only those of the ice's own wave. They make it ready for him, they never break it: the last crack is his (or a rolling ball's).
  hard: ['snail', 'beetle', 'turtle', 'badger', 'hedgehog', 'dungBeetle'],
  // Whole ice is on their side: they slide over it, and on past it for a while, on their bottoms, faster than they can run (a cloud of dust slips too: its dust falls off). past: s after it in which nobody stops them (길막).
  glide: 1.5, out: { mul: 2.5, time: 4.5 }, past: 1,
  plunge: { share: 0.35, boss: 0.04, down: 2.5, daze: 2, wet: 4 },
  hero: 1.2,                      // s he splashes about when it breaks under him standing
  water: 0.8,                     // the pace of whoever wades through the hole until the wave is over
  text: Object.freeze({ name: '살얼음', tip: '살얼음이에요. 두 번 뛰어 금을 내고, 떼가 올라오면 한 번 더!', tip1: '살얼음에 벌써 금이 갔어요. 떼가 올라오면 뛰어서 건너요!', one: '쩍!', two: '쩌적!', out: '풍덩!', count: '마리!', slide: '미끌미끌~', self: '앗, 차가워!',
    icon: 'omenIce',
    says: Object.freeze({ iceCrack: ['쩍! 금이 갔어요', '떼가 올라왔을 때 깨 봐요', { by: 'hero' }] }),
    buzz: Object.freeze({ iceCrack: 20, iceBreak: 60 }) }),
});
