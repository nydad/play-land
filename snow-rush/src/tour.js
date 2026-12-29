import { MAP_ORDER } from './course.js';
import { RIDERS, rankAtFinish } from './race.js';
export { rankAtFinish };

export const SCORE = [12, 9, 7, 5, 3, 1];
export const cupCourse = (area, round) => MAP_ORDER[area * 3 + round];
const empty = (best = 0) => ({ round: 0, best, points: RIDERS.map(() => 0) });

export function loadCups(saved) {
  return Array.from({ length: MAP_ORDER.length / 3 }, (_, area) => {
    const c = saved?.[area];
    const best = Number.isInteger(c?.best) && c.best >= 1 && c.best <= 6 ? c.best : 0;
    if (![1, 2].includes(c?.round) || !Array.isArray(c.points) || c.points.length !== 6) return empty(best);
    const round = c.round;
    if (c.points.some((x) => !Number.isInteger(x) || x < round || x > round * 12)) return empty(best);
    if (c.points.reduce((a, b) => a + b, 0) !== 37 * round) return empty(best);
    return { round, best, points: c.points.slice() };
  });
}

// Lock final positions when the player crosses the line. For the chase
// pack still on the course, track position breaks ties between non-finishers.
// A tied cup is settled by the winner of the most recent head-to-head.
export function scoreRound(cup, race) {
  const order = race.finishOrder || rankAtFinish(race.riders);
  const points = cup.points.slice();
  const round = cup.round + 1;
  const standings = order
    .map((id, rank) => {
      points[id] += SCORE[rank];
      return { id, name: RIDERS[id].name, points: points[id], rank: rank + 1 };
    })
    .sort((a, b) => b.points - a.points || a.rank - b.rank);
  standings.forEach((p, i) => {
    p.place = i + 1;
  });
  const place = standings.find((p) => p.id === 0).place;
  const result = { round, place, points: points[0], standings };
  const next = round === 3 ? empty(Math.min(cup.best || 6, place)) : { round, best: cup.best, points };
  return { result, next };
}
