import { ENEMIES, platedWeight } from '../data/enemies.js';
import { VISITORS, VISIT_SALT, debutIn, visitorsIn, visitorsInForest } from '../data/visitors.js';
import { FOREST, forestLayout } from '../data/endless-forest.js';
import { SEASON_CHANCE, SEASON_GUESTS, seasonAt } from '../data/forest-guests.js';
import { enemyHp, groundRoads } from './enemies.js';
import { forestShaped, forestWave } from './forest.js';
import { mix } from './world.js';
import { firstGlobal, groupCount, lastIndex, waveSpec } from './waves.js';

// 3.3.0 손님 (data/visitors.js): the derived half. A visitor squad (산토끼, 스컹크, 박쥐) is a pure function of (the run's seed, the wave index, a salt, drawn
// with world.js mix(); nothing touches c.rng and nothing is saved) and of the wave's own data, like the 3.1.8 ambush (surprise.js): the forecast, the live
// wave, a retry and a reloaded save all make the same squad. It is appended after the wave's own groups, so a saved crown plan (which names groups by index
// and slot) and the authored wave data stay what they were, and it takes a share of the wave's ordinary health: the ordinary animals give that share up
// (hpScale), so the wave's total health stays about what the data says.
// 3.5.0 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘"): and the endless forest's waves from FOREST.from (25) on, where the forest shapes the wave
// (forest.js forestShaped): waves 1-24 stay 3.3.0's, their recorded golden untouched.
// 3.8.0: story visitors only where the campaign has them (c.rules.visitors: 1부 yes, 2부 no).
export const visitorsOn = (c, index) => (c.s.mode === 'story' && (c.rules?.visitors ?? true) && c.s.chapter >= VISITORS.first) || (c.s.mode === 'endless' && forestShaped(c, index));
// May wave `index` (local position `local` in its stage) bring a squad at all? Never the first wave of a stage and never a crunch (the set pieces).
const eligible = (local, wave) => !!wave && local >= 1 && !wave.crunch;
// The local wave of the stage with the lowest hash among the eligible ones: the debut stage brings its newcomer there whatever the chance says.
function debutWave(c, first) {
  const seed = c.s.run.seed;
  let best = -1, low = 2;
  for (let local = 1; local <= lastIndex(c); local++) {
    if (!eligible(local, waveSpec(c, first + local))) continue;
    const h = mix(seed, first + local, VISIT_SALT.wave);
    if (h < low) { low = h; best = local; }
  }
  return best;
}
// The health of the ordinary bodies a wave's groups schedule (a leader's group is not counted; nor are the butterflies a caterpillar leaves, which come into
// being later and carry no hpScale): the total the squad is paid out of, so that what the schedule plays comes to the same health with the squad in it.
function ordinaryHp(c, index, groups, mod, lane) {
  let total = 0;
  for (const g of groups) {
    if (ENEMIES[g.enemy].boss) continue;
    const count = groupCount(c, g, mod, c.s.chapter, lane);
    total += platedWeight(g, count) * enemyHp(c, g.enemy, g.path, index, g.elite, mod, g.hpScale);
  }
  return total;
}
// 3.5.0 the species of a squad that is not a debut's: a weighted pick of the pool by `roll` (a mix() hash in [0,1)), where a species weighs
// VISITORS.fresh in its debut stage and the VISITORS.freshStages - 1 stages after it and 1 otherwise (the pool is in debut order, so the order is fixed).
// In the endless forest a species comes from its `endless` wave and weighs VISITORS.fresh for the forest's epoch it joins (FOREST.period waves).
const freshness = (id, stage) => stage - VISITORS.species[id].from < VISITORS.freshStages ? VISITORS.fresh : 1;
const forestFresh = (id, k) => k - VISITORS.species[id].endless < FOREST.period ? VISITORS.fresh : 1;
function pick(pool, weight, roll) {
  let r = roll * pool.reduce((sum, id) => sum + weight(id), 0);
  for (const id of pool) { r -= weight(id); if (r < 0) return id; }
  return pool.at(-1);
}
// The squad of wave `index`, or null: { enemy, path, count, interval, hp, keep, at }.
//   enemy    the debut stage's newcomer (in its debut wave and in every other squad of that stage), otherwise one of the species that have debuted
//            (a hash, the fresher ones weighing more);
//            3.5.0 in the endless forest one of the species its wave has reached (`endless`), with no debut and VISITORS.endlessChance of the waves
//   path     an open ground road with a burrow (a hash): the wave's own groups use every open road, so which one gets the squad is told only by the forecast
//            (in the endless forest the roads of the wave's own layout, so the forecast made before a change and the wave after it agree)
//   count    the species' size range (a hash)
//   hp       the squad's health as it stands (count bodies at their stage health, times the species' `weight`); keep: the share of the wave's ordinary
//            health left to the wave's own animals (1 - hp / total), the squad's health being taken out of theirs
//   at       how far through the wave's schedule it leaves the burrow (scheduledGroups turns it into seconds)
// `mod` and `lane` are the wave's modifier and surge lane, as the caller (the forecast or the spawner) has them: they change the wave's own bodies.
export function visitOf(c, index, wave = waveSpec(c, index), mod = null, lane = null) {
  if (!visitorsOn(c, index)) return null;
  const first = firstGlobal(c), local = index - first;
  if (!eligible(local, wave)) return null;
  const seed = c.s.run.seed, stage = c.s.chapter, endless = c.s.mode === 'endless', k = forestWave(index), debut = endless ? null : debutIn(stage);
  const forced = debut !== null && debutWave(c, first) === local;
  // 3.7.0 철 손님 (data/forest-guests.js): in a built zone other than 겨울숲 a squad comes more often and the zone's friend joins the pick. The same hashes
  // are drawn everywhere; the rest of the forest reads them as 3.6.0 did.
  const season = endless ? seasonAt(k) : null, guest = season && SEASON_GUESTS[season];
  if (!forced && !(mix(seed, index, VISIT_SALT.wave) < (season ? SEASON_CHANCE : endless ? VISITORS.endlessChance : VISITORS.chance))) return null;
  // 3.5.0 balance: a debut stage's squads are all its newcomer's (spec §7 asks for it in at least a quarter of the stage's other eligible waves; with
  // eight species a fresh weight of 3 brought the late newcomers to 7-18% of them). The fresh weight counts in the two stages after it.
  // (6.0.0: no second kind of snowball in a wave whose ants carry one, data/v6/wild/places.js.)
  const all = endless ? (guest ? [...visitorsInForest(k), guest.species] : visitorsInForest(k)) : debut ? [debut] : visitorsIn(stage);
  const pool = wave.groups.some(g => g.skin === 'snow') ? all.filter(id => id !== 'dungBeetle') : all;
  const roads = (endless ? forestLayout(seed, k).open.filter(id => !c.paths.get(id)?.air) : groundRoads(c)).filter(id => c.mouthIds.has(id)).sort();
  if (!pool.length || !roads.length) return null;
  const weight = endless ? id => guest && id === guest.species ? guest.weight : forestFresh(id, k) : id => freshness(id, stage);
  const enemy = forced ? debut : pick(pool, weight, mix(seed, index, VISIT_SALT.kind));
  const path = roads[Math.floor(mix(seed, index, VISIT_SALT.road) * roads.length)], row = VISITORS.species[enemy] ?? guest;
  const total = ordinaryHp(c, index, wave.groups, mod, lane);
  const count = row.size[0] + Math.floor((row.size[1] - row.size[0] + 1) * mix(seed, index, VISIT_SALT.size));
  // 3.5.0: a species with a `weight` counts for that many times its bodies' health (the 쇠똥구리's snowball is health too). A season guest's `weight`
  // is its pick's: its bodies count once.
  const hp = count * enemyHp(c, enemy, path, index, false, mod, 1) * (VISITORS.species[enemy]?.weight ?? 1);
  if (!(total > 0) || !(hp > 0) || hp > total * 0.5) return null;
  return { enemy, path, count, interval: row.interval, hp, keep: 1 - hp / total, at: VISITORS.from + (VISITORS.to - VISITORS.from) * mix(seed, index, VISIT_SALT.at) };
}
// The groups wave `index` plays: the authored ones (a leader's group as it is, an ordinary animal's with its share of the squad's health given up in hpScale)
// followed by the squad as a group of its own (`visitor: true`; its delay is set when the schedule is made). Without a squad the authored list itself comes
// back, so a caller can tell by identity. `visit` is the squad's record, or null.
export function playGroups(c, index, wave, mod = null, lane = null) {
  const visit = visitOf(c, index, wave, mod, lane);
  if (!visit) return { groups: wave.groups, visit: null };
  const groups = wave.groups.map(g => ENEMIES[g.enemy].boss ? g : { ...g, hpScale: (g.hpScale ?? 1) * visit.keep });
  groups.push({ enemy: visit.enemy, count: visit.count, interval: visit.interval, delay: 0, path: visit.path, elite: false, visitor: true });
  return { groups, visit };
}
// When the squad leaves its burrow, in seconds into the wave's schedule: `at` of the way through the authored schedule (`span`, the last arrival), no
// sooner than VISITORS.min s and, where a leader walks the wave, no sooner than VISITORS.leaderMin s (never in a finale's first seconds).
export const visitStart = (visit, span, leader) => Math.max(leader ? VISITORS.leaderMin : VISITORS.min, span * visit.at);
