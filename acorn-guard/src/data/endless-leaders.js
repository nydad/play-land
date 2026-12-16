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
//   heavyFrom / heavy  3.7.0 (M1 verify D7, the owner's "leaders past wave 100 cannot be killed"): from lap `heavyFrom` (0-based: endless wave 97
//           on) a winter leader in a seat heavier than itself takes heavy[i] times its own health in lap heavyFrom + i (the last for every lap
//           after), not the seat's. Only the king beetle's seat is heavier than a winter leader (45000 against the ant king's 30000 and the
//           hedgehog king's 26000; every other seat gives it 0.6 or less, and the eagle in the crow king's seat weighs the same as the crow king). In the deep forest the board fights a field of 200-300 animals that take the forest's whole rise while a leader
//           takes half of it (ENDLESS_PAY.leaderRise), so a leader gets a small share of the fire; there the ant king (its soldier ants, 4 every 7 s,
//           each 7.5% of its health at k141, walking ahead of it at 0.8 m/s) and the hedgehog king (curled, it takes a fifth of every hit but
//           lightning's; its thorns stop up to five towers) in the king beetle's seat (k132, k141, k168) lived 150-225 s with the barn standing.
//           Lap 2 (k132, k141) takes its own health (1). Lap 3 on (k168, k180, ...) takes 0.6, what the crow king's seat gives the owl: at 1,
//           k168's hedgehog king still lived 182 s on seed 1 with about 2% of the board's fire, and at 0.7 150 s; 0.7 in lap 2 as well left
//           k141's ant king a median life near 50 s. The bounty stays the seat's. Lap 1 (k93's ant king in the same seat) is as 3.6.0.
//   heavyMax  a winter leader's share never goes above its entry here. The ant king's soldier ants take the fire it would take, so at its own health
//           k141's ant king still lived 204 s with the barn standing on seed 12; it takes at most 0.7 (0.6 from lap 3, as every leader there).
// 3.7.0 숲의 우두머리 (docs/SEQUEL.md F10): a built zone's master takes a replayed leader's seat inside the zone (MASTERS, withMasters).
// A leaf of the data layer (enemies.js and forest-year.js only): the sim (waves.js endlessSpec) reads it; the story never does.
import { ENEMIES } from './enemies.js';
import { builtZoneAt } from './forest-year.js';

export const ENDLESS_LEADERS = Object.freeze({
  fromLap: 1, every: 4, take: 2,
  air: 'owl', ground: Object.freeze(['antking', 'frostfox', 'hedgeking']),
  keep: Object.freeze(['bear']),
  heavyFrom: 2, heavy: Object.freeze([1, 0.6]), heavyMax: Object.freeze({ antking: 0.7 }),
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
// The share of its own health winter leader `leader` takes in a seat heavier than itself in lap `lap` (from heavyFrom), or null before.
export const heavyShare = (lap, leader) => {
  const R = ENDLESS_LEADERS;
  return lap < R.heavyFrom ? null : Math.min(R.heavy[Math.min(lap - R.heavyFrom, R.heavy.length - 1)], R.heavyMax[leader] ?? Infinity);
};
// The group a seat plays in lap `lap`: `leader` in the seat of `g` (the replayed group) with the seat's health (from lap heavyFrom, heavyShare's
// share of its own in a heavier seat), and the seat's species for its bounty.
const seatWeight = (seat, leader, lap) => {
  const weight = ENEMIES[seat].hp / ENEMIES[leader].hp, heavy = heavyShare(lap, leader);
  return heavy !== null && weight > 1 ? heavy : weight;
};
export const seated = (g, leader, lap = 0) => leader === g.enemy ? { ...g } :
  { ...g, enemy: leader, hpScale: (g.hpScale ?? 1) * seatWeight(g.enemy, leader, lap), seat: g.enemy };
// 3.7.0 the zones' masters (docs/SEQUEL.md F6, F10): a built zone's master (독수리 대장 for 솔숲) takes, inside the zone, every seat that is still a
// replayed 1부 leader (not a winter leader's: those stay 3.6.0's), is not the king beetle's and flies as the master does. 겨울숲 has none. With 3.6.0's
// seats the eagle takes the crow king's seats of k36, 38 and 42 (year 1) and k162 (year 2). Like the lineup it is a function of the lap: no seed, no
// draw, nothing saved. It takes the seat's health and bounty as a winter leader does (seated).
// 3.8.0 버섯 개울's master is the 수달 대장, a walker: at most one master a wave (a second seat of the same wave keeps its 1부 leader), so with
// 3.6.0's seats it takes k102, 108 and 118 (year 1) and k222 (year 2), and the eagle's seats stay k36, 38, 42 and 162.
// 3.9.0 꽃밭's master is the 꽃사마귀 여왕, a walker, by the same rule (one a wave). 4.0.0 풍차 언덕's is the 큰뿔 사슴, a walker too.
export const MASTERS = Object.freeze({ pine: 'eagle', flower: 'mantis', windmill: 'stag', brook: 'otterking' });
const flying = species => ENEMIES[species].traits.includes('flying');
// `lineup` (lapLineup's) with the masters seated: `seats` the cycle's seat species, `seatK(n)` the endless wave of seat n in lap `lap`.
export function withMasters(lineup, seats, lap, seatK) {
  const taken = new Set();
  return lineup.map((id, n) => {
    if (id !== seats[n] || id === 'kingbeetle') return id;
    const k = seatK(n), z = builtZoneAt(k), master = z && z.id !== 'winter' ? MASTERS[z.id] : null;
    if (!master || flying(master) !== flying(id) || taken.has(k)) return id;
    taken.add(k);
    return master;
  });
}
