// 3.6.0 겨울 대장 넷이 숲으로. 3.1.7's notes promised "끝없는 모드에도 넷이 차례로 나온다" (the ant king, the frost fox, the owl and the hedgehog
// king), but the real endless forest replays stages 1-8 (sim/waves.js endlessSpec), so its leaders were only ever the boar, the mole king, the crow
// king, the king beetle and the bear: the four winter leaders came only in the one-chapter test forests (randomSpec). Now, from the second lap of the
// replay (endless wave 49 on; a lap is the replayed story cycle, 48 waves), some of the replayed leaders' seats go to the winter leaders, as stages
// 9-19 hand their wave sets' seats to them slot for slot (late.js LATE.leaders). The lineup is a pure function of the lap: no seed, no draw, nothing
// saved, so the forecast, the wave, a retry and a reload agree.
//
//   seats   a lap's seats are its replayed waves' leader groups in wave order, a wave's own leaders in their order (the eight authored stages have 16).
//           A `keep` leader is no seat: the bear's finale (endless waves 96, 144, ...) stays the bear's
//   fromLap the first lap (0-based) that gives seats away: lap 1 is endless waves 49-96, so waves 1-48 keep their leaders
//   every / take  seat n of lap L takes a winter leader when (n + L) % every < take: half of a lap's seats, another half every lap (the pattern comes
//           round every `every` laps)
//   air     the leader a flying seat (the crow king's) takes: the owl, the story's flier (stages 10, 13, 16 and 19 give it the crow king's seat)
//   ground  the leaders the other seats take, in turn: the m-th ground seat a lap gives away takes ground[(m + L) % 3], so every lap brings all three
//           (and, with the pattern's 4 laps, the whole lineup repeats only every 12 laps). In laps 2 and 3 (waves 49-144) the boar, the mole king,
//           the crow king and the king beetle keep at least one seat each and the bear its finale: all nine leaders come
// A winter leader in a seat takes the seat's health (its group's hpScale: the old leader's base health over its own, as tuning.js extendLate gives a
// late stage's new leader the weight of the slot it takes, so the wave's weight and its road and front shares hold) and pays the seat's bounty (the
// group's `seat`, economy.deaths: the endless pay of a leader kill is what that wave paid before). It walks, fights and bites as itself.
// 3.7.0 숲의 우두머리 (docs/SEQUEL.md F10): a built zone's master takes a replayed leader's seat inside the zone (MASTERS, withMasters).
// A leaf of the data layer (enemies.js and forest-year.js only): the sim (waves.js endlessSpec) reads it; the story never does.
import { ENEMIES } from './enemies.js';
import { builtZoneAt } from './forest-year.js';

export const ENDLESS_LEADERS = Object.freeze({
  fromLap: 1, every: 4, take: 2,
  air: 'owl', ground: Object.freeze(['antking', 'frostfox', 'hedgeking']),
  keep: Object.freeze(['bear']),
});
// Is this leader group a seat (a leader of the replay that is not kept)?
export const isSeat = species => !!ENEMIES[species]?.boss && !ENDLESS_LEADERS.keep.includes(species);
// The lineup of lap `lap` (0-based): `seats` (the replayed cycle's seat species in order) as that lap plays them.
export function lapLineup(seats, lap) {
  const R = ENDLESS_LEADERS;
  if (lap < R.fromLap) return [...seats];
  let m = 0;
  return seats.map((species, n) => {
    if ((n + lap) % R.every >= R.take) return species;
    if (ENEMIES[species].traits.includes('flying')) return R.air;
    return R.ground[(m++ + lap) % R.ground.length];
  });
}
// The group a seat plays: `leader` in the seat of `g` (the replayed group) with the seat's health, and the seat's species for its bounty.
export const seated = (g, leader) => leader === g.enemy ? { ...g } :
  { ...g, enemy: leader, hpScale: (g.hpScale ?? 1) * ENEMIES[g.enemy].hp / ENEMIES[leader].hp, seat: g.enemy };
// 3.7.0 the zones' masters (docs/SEQUEL.md F6, F10): a built zone's master (독수리 대장 for 솔숲) takes, inside the zone, every seat that is still a
// replayed 1부 leader (not a winter leader's: those stay 3.6.0's), is not the king beetle's and flies as the master does. 겨울숲 has none. With 3.6.0's
// seats the eagle takes the crow king's seats of k36, 38 and 42 (year 1) and k162 (year 2). Like the lineup it is a function of the lap: no seed, no
// draw, nothing saved. It takes the seat's health and bounty as a winter leader does (seated).
export const MASTERS = Object.freeze({ pine: 'eagle' });
const flying = species => ENEMIES[species].traits.includes('flying');
// `lineup` (lapLineup's) with the masters seated: `seats` the cycle's seat species, `seatK(n)` the endless wave of seat n in lap `lap`.
export function withMasters(lineup, seats, lap, seatK) {
  return lineup.map((id, n) => {
    if (id !== seats[n] || id === 'kingbeetle') return id;
    const z = builtZoneAt(seatK(n)), master = z && z.id !== 'winter' ? MASTERS[z.id] : null;
    return master && flying(master) === flying(id) ? master : id;
  });
}
