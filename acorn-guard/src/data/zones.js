// 3.7.0 숲의 한 해 · 솔숲 (docs/SEQUEL.md F4): the numbers of a zone's ground rules (3.8.0: and the shallows of 버섯 개울 and 2부 act 1). A leaf of
// the data layer; sim/zones.js places the spots (a pure function of the run seed and the zone), sim/enemies.js and sim/combat.js play them,
// view/zones.js draws them. tools/freeze-check.mjs leaves this file out of its 1부 hash: 1부 never reads it.
//
//   resin    a 송진 spot: radius r m; a ground body inside walks `slow` slower (refreshed every `refresh` s while it stays; a leader feels half,
//            combat.slowFor); a fire lit inside lasts `fireMul` times as long; the thrown log aims at a crowd inside when it holds at least
//            `aimShare` of the best crowd's count (combat.logTarget)
//   place    where spots may lie: within `reach` m of a tower site, `gap` m from each other, `mouthGap` m from every burrow mouth, `doorGap` m
//            from the barn door
//   shallows 3.8.0 a 여울 band, where a road crosses the thaw stream (data/spring/layout.js THAW_STREAM): `width` m of road; a ground body in it
//            walks `pace` times its pace (the otter its own ability.shallows) and is wet in it and `wet` s after it leaves (2부 act 1, 버섯 개울).
//            Placed like a spot (`gap`, `mouthGap`, `doorGap`, `reach`); in the story the crossing lies within `span` of its head's own stretch
//   endless  the zones whose ground has a rule: the kind, and spots per logical road plus on the trunk. 3.8.0 brook: one band per logical road,
//            none on the trunk, at the candidate nearest the stream (`prefer`), else a puddle at the group's middle
//   marks    instances the zones layer draws at most (view/zones.js)
//   salt     the mix() salt of the spot picks. 3.9.0 reserves (tests/data.test.mjs holds every salt distinct): resinStory a 2부 stage's resin
//            spots (track a), flowerStory a 2부 stage's bushes, flowerBeat a bush's first release, flowerSpots the endless 꽃밭's bushes (track b).
//            4.0.0 reserves: overlap the year-3 forests' half tables (track b), gather stage 16's gathering ground's extra placements (track a)
export const ZONE = Object.freeze({
  resin: Object.freeze({ r: 2.0, slow: 0.30, refresh: 0.2, fireMul: 2, aimShare: 0.6 }),
  place: Object.freeze({ reach: 4.5, gap: 10, mouthGap: 6, doorGap: 6 }),
  shallows: Object.freeze({ width: 3, pace: 0.85, wet: 1.5, mouthGap: 6, doorGap: 6, gap: 10, reach: 4.5, span: Object.freeze([0.3, 0.7]) }),
  // 3.9.0 a 꽃 bush (2부 act 3, the endless 꽃밭): radius r m; a ground body (no leader, no flyer) that walks in waits for the bush's next release,
  // every `beat` s (all its waiters go together), once a bush; a crowned elite at most `eliteWait` s; '냠냠' over a bush at most once `yum` s.
  flower: Object.freeze({ r: 1.5, beat: 1.6, eliteWait: 0.3, yum: 3 }),
  endless: Object.freeze({ pine: Object.freeze({ kind: 'resin', perRoad: 1, trunk: 1 }),
    flower: Object.freeze({ kind: 'flower', perRoad: 1, trunk: 0 }),
    brook: Object.freeze({ kind: 'shallows', perRoad: 1, trunk: 0, prefer: 'stream' }) }),
  marks: 12,
  salt: Object.freeze({ spots: 0xd3e5, resinStory: 0xd5a3, flowerStory: 0xd6b1, flowerBeat: 0xd6c7, flowerSpots: 0xd6d5, overlap: 0xd8a1, gather: 0xd8b3 }),
});
