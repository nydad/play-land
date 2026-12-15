// 3.7.0 숲의 한 해 · 솔숲 (docs/SEQUEL.md F4): the numbers of a zone's ground rules. A leaf of the data layer; sim/zones.js places the spots (a pure
// function of the run seed and the zone), sim/enemies.js and sim/combat.js play them, view/zones.js draws them. tools/freeze-check.mjs leaves this
// file out of its 1부 hash: the story never reads it.
//
//   resin    a 송진 spot: radius r m; a ground body inside walks `slow` slower (refreshed every `refresh` s while it stays; a leader feels half,
//            combat.slowFor); a fire lit inside lasts `fireMul` times as long; the thrown log aims at a crowd inside when it holds at least
//            `aimShare` of the best crowd's count (combat.logTarget)
//   place    where spots may lie: within `reach` m of a tower site, `gap` m from each other, `mouthGap` m from every burrow mouth, `doorGap` m
//            from the barn door
//   endless  the zones whose ground has a rule: the kind, and spots per logical road plus on the trunk
//   marks    instances the zones layer draws at most (view/zones.js)
//   salt     the mix() salt of the spot picks
export const ZONE = Object.freeze({
  resin: Object.freeze({ r: 2.0, slow: 0.30, refresh: 0.2, fireMul: 2, aimShare: 0.6 }),
  place: Object.freeze({ reach: 4.5, gap: 10, mouthGap: 6, doorGap: 6 }),
  endless: Object.freeze({ pine: Object.freeze({ kind: 'resin', perRoad: 1, trunk: 1 }) }),
  marks: 12,
  salt: Object.freeze({ spots: 0xd3e5 }),
});
