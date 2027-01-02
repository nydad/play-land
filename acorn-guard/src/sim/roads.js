import { ENEMIES } from '../data/enemies.js';
import { ROAD_SHUFFLE, namesRoad } from '../data/roads.js';
import { frontShare, validFrontShare } from '../data/waves.js';
import { mix } from './world.js';

// 3.3.0 길 섞기: from stage ROAD_SHUFFLE.from on (all four roads open) a story wave may leave its burrows in another order than the authored layout
// (data/roads.js). The shuffle is derived like the 3.1.8 ambush: a pure function of the run's seed, the wave's global index and the wave's own
// data, drawn with world.js mix(), so the forecast, the live wave, a retry of it and a reloaded save (and a 3.2.x save, which carries nothing of it)
// agree without a saved field. It is applied once, where a wave is read (sim/waves.js waveSpec): every group keeps its index and its place in the
// list (a saved crown plan names [group, slot]); only `path` moves.
//   what swaps  the roster of one road for another's (one pair, or two pairs at once), never a rotation of all four: a group that is a leader
//               stays on its authored road (its briefing and warning name it) and so does a grown burrow's escort (it belongs to its burrow), and
//               a swap never touches a leader's road
//   what stays  a wave whose tip names a road, a wave the roll leaves alone, and a wave no swap suits keep the authored roads (the spec itself)
//   fairness    a swap is allowed only if the wave still passes the front-share rule its layout has (data/waves.js frontShare, the validator's
//               window and side), so a shuffle moves the pressure between roads but never piles a wave onto one front
// A shuffled spec is a copy: `swapped` lists the roads that now carry another burrow's animals (the forecast's "바뀜").
const COMPASS = ['N', 'E', 'W', 'S'];
const swap = (...pairs) => Object.freeze(Object.fromEntries(pairs.flatMap(([a, b]) => [[a, b], [b, a]])));
const SINGLES = [];
for (let i = 0; i < COMPASS.length; i++) for (let j = i + 1; j < COMPASS.length; j++) SINGLES.push(swap([COMPASS[i], COMPASS[j]]));
// Two disjoint pairs: N with E and W with S, N with W and E with S, N with S and E with W.
const DOUBLES = [swap(['N', 'E'], ['W', 'S']), swap(['N', 'W'], ['E', 'S']), swap(['N', 'S'], ['E', 'W'])];

// The ground roads a stage has open, in compass order; fewer than four (a fixture's forest, an early stage) means no shuffle.
// 3.8.0 봄숲: a 2부 wave is written in opening slots, so its open roads are the stage's first slots (data/spring/layout.js SLOTS, in compass order).
const openRoads = (c, chapter) => c.rules?.deal ? COMPASS.slice(0, Math.min(chapter, 4)) :
  COMPASS.filter(id => { const p = c.paths.get(id); return p && !p.air && p.chapter <= chapter; });
const movable = g => !ENEMIES[g.enemy]?.boss && !g.escort;

// The swaps that suit an authored wave: they avoid a leader's road, move at least one group, and keep the front-share rule. A pure function of
// the wave (and its stage and place in it), so it is the same for every seed; the seed only picks among them (shuffledWave).
export function roadSwaps(wave, chapter, local) {
  const leaders = new Set(wave.groups.filter(g => ENEMIES[g.enemy]?.boss).map(g => g.path));
  const suits = pairs => {
    if (Object.keys(pairs).some(id => leaders.has(id)) || !wave.groups.some(g => movable(g) && pairs[g.path])) return false;
    // A wave without a front side (a fixture's, stage 1) is not held to one.
    if (wave.firstHeavy === undefined) return true;
    const moved = wave.groups.map(g => movable(g) && pairs[g.path] ? { ...g, path: pairs[g.path] } : g);
    return validFrontShare(frontShare(moved, chapter, local), wave.firstHeavy);
  };
  return { singles: SINGLES.filter(suits), doubles: DOUBLES.filter(suits) };
}

// Wave `index` (the `local`-th of its stage) as it is played: the authored `wave` itself when it keeps its roads, else a copy with the swap
// applied. `mode`, `chapter` and `seed` are the run's (a checkpoint's own while a save is being validated).
const cache = new WeakMap();
export function shuffledWave(c, wave, { mode = 'story', chapter, seed, index, local }) {
  if (!wave || mode !== 'story' || chapter < ROAD_SHUFFLE.from || namesRoad(wave.tip)) return wave;
  if (wave.pin) return wave;   // (6.0.0: one of the new things stands on a road of this wave, data/v6/wild/places.js)
  const key = (seed >>> 0) + index * 4294967296;   // one wave object is played at one index (a number key: nothing is allocated per read)
  let rows = cache.get(wave);
  if (!rows) cache.set(wave, rows = new Map());
  if (rows.has(key)) return rows.get(key);
  if (rows.size > 16) rows.clear();
  let result = wave;
  if (openRoads(c, chapter).length === COMPASS.length && mix(seed, index, ROAD_SHUFFLE.salt.shuffle) < ROAD_SHUFFLE.chance) {
    const { singles, doubles } = roadSwaps(wave, chapter, local);
    const pool = doubles.length && (!singles.length || mix(seed, index, ROAD_SHUFFLE.salt.pair) < ROAD_SHUFFLE.pair) ? doubles : singles;
    if (pool.length) {
      const pairs = pool[Math.floor(mix(seed, index, ROAD_SHUFFLE.salt.pick) * pool.length)], arrived = new Set();
      const groups = wave.groups.map(g => {
        if (!movable(g) || !pairs[g.path]) return g;
        arrived.add(pairs[g.path]);
        return { ...g, path: pairs[g.path] };
      });
      result = { ...wave, groups, swapped: COMPASS.filter(id => arrived.has(id)) };
    }
  }
  rows.set(key, result);
  return result;
}
