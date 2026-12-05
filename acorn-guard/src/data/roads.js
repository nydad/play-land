// 3.3.0 길 섞기 (docs/GAME.md, docs/CONTRACT.md "road shuffle"): from stage `from` on (all four roads open) a story wave may leave its burrows
// in another order than the authored layout. The shuffle is derived (sim/roads.js): a pure function of the run's seed, the wave's index and
// the wave's own data, drawn with world.js mix(); nothing touches the run's random stream and nothing is saved.
//   chance  the share of waves that are shuffled at all (a wave whose tip names a road, a leader's own road and a wave no swap suits keep
//           the authored roads, so about half of the waves of stages 4-20 end up changed: tests/roads.test.mjs counts them)
//   pair    of the shuffled waves, the share that swaps two pairs of roads at once; the rest swap one pair
//   salt    the derived rolls (any numbers distinct from the other salts of omens.js)
// A swap exchanges the whole rosters of two roads (every group but a leader and a grown burrow's escorts, which stay with their burrow).
export const ROAD_SHUFFLE = Object.freeze({
  from: 4, chance: 0.68, pair: 0.3,
  salt: Object.freeze({ shuffle: 0x5c3a91e7, pair: 0x6d4ba2f8, pick: 0x7e5cb409 }),
});

// A lesson's tip that names a road ("남쪽에서 장수풍뎅이가 와요", "곰이 북문으로 와요") would lie after a swap, so that wave keeps its roads.
export const namesRoad = tip => typeof tip === 'string' && /[북동서남](쪽|문)/.test(tip);
