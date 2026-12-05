import { ENEMIES, platedWeight } from '../data/enemies.js';
import { VISITORS, VISIT_SALT, debutIn, visitorsIn } from '../data/visitors.js';
import { enemyHp, groundRoads } from './enemies.js';
import { mix } from './world.js';
import { firstGlobal, groupCount, lastIndex, waveSpec } from './waves.js';

// 3.3.0 손님 (data/visitors.js): the derived half. A visitor squad (산토끼, 스컹크, 박쥐) is a pure function of (the run's seed, the wave index, a salt, drawn
// with world.js mix(); nothing touches c.rng and nothing is saved) and of the wave's own data, like the 3.1.8 ambush (surprise.js): the forecast, the live
// wave, a retry and a reloaded save all make the same squad. It is appended after the wave's own groups, so a saved crown plan (which names groups by index
// and slot) and the authored wave data stay what they were, and it takes a share of the wave's ordinary health: the ordinary animals give that share up
// (hpScale), so the wave's total health stays about what the data says.
export const visitorsOn = c => c.s.mode === 'story' && c.s.chapter >= VISITORS.first;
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
// The squad of wave `index`, or null: { enemy, path, count, interval, hp, keep, at }.
//   enemy    the debut stage's newcomer in its debut wave, otherwise one of the species that have debuted (a hash)
//   path     an open ground road with a burrow (a hash): the wave's own groups use every open road, so which one gets the squad is told only by the forecast
//   count    the species' size range (a hash)
//   hp       the squad's health as it stands (count bodies at their stage health); keep: the share of the wave's ordinary health left to the wave's own
//            animals (1 - hp / total), the squad's health being taken out of theirs
//   at       how far through the wave's schedule it leaves the burrow (scheduledGroups turns it into seconds)
// `mod` and `lane` are the wave's modifier and surge lane, as the caller (the forecast or the spawner) has them: they change the wave's own bodies.
export function visitOf(c, index, wave = waveSpec(c, index), mod = null, lane = null) {
  if (!visitorsOn(c)) return null;
  const first = firstGlobal(c), local = index - first;
  if (!eligible(local, wave)) return null;
  const seed = c.s.run.seed, stage = c.s.chapter, debut = debutIn(stage);
  const forced = debut !== null && debutWave(c, first) === local;
  if (!forced && !(mix(seed, index, VISIT_SALT.wave) < VISITORS.chance)) return null;
  const pool = visitorsIn(stage), roads = groundRoads(c).filter(id => c.mouthIds.has(id)).sort();
  if (!pool.length || !roads.length) return null;
  const enemy = forced ? debut : pool[Math.floor(mix(seed, index, VISIT_SALT.kind) * pool.length)];
  const path = roads[Math.floor(mix(seed, index, VISIT_SALT.road) * roads.length)], row = VISITORS.species[enemy];
  const total = ordinaryHp(c, index, wave.groups, mod, lane);
  const count = row.size[0] + Math.floor((row.size[1] - row.size[0] + 1) * mix(seed, index, VISIT_SALT.size));
  const hp = count * enemyHp(c, enemy, path, index, false, mod, 1);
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
