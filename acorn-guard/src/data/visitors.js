// 3.3.0 손님 (visitors): three animals no authored wave holds. The owner: "몬스터들 종류도 생각보다 부족한거같고". The stages 6, 14 and 18 had nothing new
// (docs/GAME.md), and a saved crown plan names the authored wave groups by index and slot, so the visitors do not touch the wave data. A visitor squad is
// made when a wave is scheduled (sim/visitors.js): a pure function of the run's seed, the wave's index and a salt (sim/world.js mix(), never the run's
// random stream) and of the wave's own data, so the forecast, the live wave, a retry and a reloaded save agree and nothing is saved.
//
//   species   the visitors by id, in debut order (the pool is read in key order): `from` the debut stage (the species is plain there and wears the
//             colour ladder after it, data/enemies.js tierOf), `size` the fewest and most bodies of a squad (a hash picks the number), `interval` the
//             seconds between two of them leaving the burrow. 3.5.0: `weight` (default 1) the times its bodies' health the squad counts for when it is
//             paid out of the wave (the 쇠똥구리's snowball is health the wave gives up too), `endless` the endless forest wave it may come from
//             (the forest shapes the waves from 25 on, so waves 1-24 stay 3.3.0's; the endless roll is sim/visitors.js visitOf)
//   first     the first stage with any visitor
//   chance    the share of the stage's eligible waves (not the first, not a crunch) that bring a squad: 3.5.0 0.45 (eight species share the pool, and
//             each must come often enough to teach). The debut stage always brings its newcomer once (the eligible wave with the lowest hash),
//             whatever the chance says.
//   fresh     3.5.0: the weight a species has in the pick in the `freshStages` - 1 stages after its debut (the others weigh 1), so a newcomer is met
//             again while its lesson is new; in its debut stage every squad is its own (sim/visitors.js). endlessChance: the endless forest's share of
//             waves with a squad (from wave 25).
//   from, to  the squad leaves its burrow this far through the wave's schedule (a hash picks the moment), no sooner than `min` s, and in a wave that
//             has a leader no sooner than `leaderMin` s (never in a finale's first seconds)
// The squad is paid for out of the wave: its own health (its bodies at their stage health) is taken off the health of the wave's ordinary animals
// (hpScale, sim/visitors.js), so the wave's total stays what the data says. A wave's health is mostly its heavy bodies (a stage 6 wave: 19 beetles and 28
// snails against 154 mice of one cannon shell), so a squad of a dozen light bodies is a few percent of it in health and a tenth of it in legs: what it
// asks of the defence is not its health but its way of coming.
// 3.5.0 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): five more, each with one rule of its own (data/enemies.js, sim/guests.js), so every stage from
// 6 to 18 has one new face and none shares its stage with a leader's debut.
export const VISITORS = Object.freeze({
  species: Object.freeze({
    hare: Object.freeze({ from: 6, size: Object.freeze([6, 14]), interval: 0.55, endless: 25 }),
    dungBeetle: Object.freeze({ from: 7, size: Object.freeze([3, 6]), interval: 1.8, endless: 25, weight: 2.2 }),
    worm: Object.freeze({ from: 13, size: Object.freeze([3, 6]), interval: 1.2, endless: 31 }),
    skunk: Object.freeze({ from: 14, size: Object.freeze([3, 6]), interval: 1.6, endless: 25 }),
    waterDeer: Object.freeze({ from: 15, size: Object.freeze([4, 8]), interval: 0.7, endless: 37 }),
    badger: Object.freeze({ from: 16, size: Object.freeze([2, 4]), interval: 2.2, endless: 43 }),
    treeFrog: Object.freeze({ from: 17, size: Object.freeze([6, 12]), interval: 0.6, endless: 49 }),
    bat: Object.freeze({ from: 18, size: Object.freeze([12, 24]), interval: 0.16, endless: 25 }),
  }),
  first: 6, chance: 0.45, fresh: 3, freshStages: 3, endlessChance: 0.35, from: 0.25, to: 0.6, min: 6, leaderMin: 24,
});
// The salts of the visitors' derived rolls (any distinct numbers, apart from data/omens.js SALT).
export const VISIT_SALT = Object.freeze({ wave: 0x6fb3, kind: 0x7dc0, road: 0x8ed1, size: 0x9ae2, at: 0xa6f3 });
export const isVisitor = type => Object.hasOwn(VISITORS.species, type);
// The visitor species that may come in stage `stage`, in debut order, and the one that debuts in it (or null).
export const visitorsIn = stage => Object.keys(VISITORS.species).filter(id => VISITORS.species[id].from <= stage);
export const debutIn = stage => Object.keys(VISITORS.species).find(id => VISITORS.species[id].from === stage) ?? null;
// 3.5.0: the visitor species that may come in endless forest wave `k` (sim/forest.js forestWave), in debut order: each from its `endless` wave.
export const visitorsInForest = k => Object.keys(VISITORS.species).filter(id => VISITORS.species[id].endless <= k);
