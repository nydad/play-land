// Threat classification shared by previews, build cards, hints, bots and probes (§20.1 with §20.D D1/D10).
// The forecast includes future flight. Impact checks use the animal's current flight state.
import { ENEMIES } from '../data/enemies.js';
import { ROLE_TAGS, towerRoles } from '../data/towers.js';
import { MATCHUP } from '../data/constants.js';

export { ROLE_TAGS };
function speciesTags(type) {
  const a = ENEMIES[type], t = a.traits, tags = new Set();
  if (t.includes('swarm')) tags.add('swarm');
  for (const tag of ['fast', 'rolling', 'healer']) if (t.includes(tag)) tags.add(tag);
  if (t.includes('armored')) tags.add('armored');
  if (t.includes('flying') || t.includes('glide') || type === 'caterpillar') tags.add('flying');
  if (t.includes('hidden')) tags.add('hidden');
  if (a.boss) tags.add('tank');
  return ROLE_TAGS.filter(tag => tags.has(tag));
}
const SPECIES = new Map(Object.keys(ENEMIES).map(type => [type, speciesTags(type)]));
// Damage multiplier of a damage type against a species (product over its archetypes).
const MATCH = new Map(Object.keys(ENEMIES).map(type => {
  const row = { ...ENEMIES[type].resist };
  for (const tag of SPECIES.get(type).filter(tag => tag !== 'flying')) for (const [dtype, mul] of Object.entries(MATCHUP[tag] ?? {}))
    row[dtype] = (row[dtype] ?? 1) * mul;
  return [type, row];
}));
const groundMatch = (type, dtype) => MATCH.get(type)?.[dtype] ?? 1;
export const matchup = (type, dtype) => groundMatch(type, dtype) *
  (ENEMIES[type]?.traits.includes('flying') ? MATCHUP.flying[dtype] ?? 1 : 1);
// A branch special `hunt: { mul, tags }` hits animals carrying one of its threat tags harder: the rapid
// sling runners and flyers, the sniper elites, bosses and armour. Flying counts only while airborne (a
// walking caterpillar is not yet prey), tank for a crowned elite as well as a boss.
const SPECIES_TAGS = new Map([...SPECIES].map(([type, tags]) => [type, new Set(tags)]));
export const huntable = (e, tags) => tags.some(tag =>
  tag === 'flying' ? !!e.flying :
  tag === 'tank' ? !!e.elite || SPECIES_TAGS.get(e.type)?.has('tank') :
  SPECIES_TAGS.get(e.type)?.has(tag));
// A live animal: species matchups, plus the tank row for a crowned elite (bosses carry it already).
export const matchupOf = (e, dtype) => groundMatch(e.type, dtype) *
  (e.flying ? MATCHUP.flying[dtype] ?? 1 : 1) *
  (e.elite && !ENEMIES[e.type]?.boss ? MATCHUP.tank?.[dtype] ?? 1 : 1);

// enemy: a live enemy, `{ type, elite }`, or a species id. state is accepted for the shared
// signature (threatsOf(enemy, state)); archetypes never depend on chapter speed.
export function threatsOf(enemy, state) {
  const type = typeof enemy === 'string' ? enemy : enemy?.type;
  const base = SPECIES.get(type);
  if (!base) return [];
  const elite = typeof enemy === 'object' && (enemy.elite || enemy.boss);
  // A king beetle that took off also counts as flying.
  const flying = typeof enemy === 'object' && enemy.flying && !base.includes('flying');
  if (!elite && !flying) return [...base];
  return ROLE_TAGS.filter(tag => base.includes(tag) || (tag === 'tank' && elite) || (tag === 'flying' && flying));
}
// Does this family (at this level/branch) list the tag among its strengths?
export function counters(family, tag, level = 1, key = null) {
  return towerRoles(family, level, key).strong.includes(tag);
}
