// Threat classification shared by previews, build cards, hints, bots and probes (§20.1 with §20.D D1/D10).
// Archetypes are stable per species: swarm (ants), fast = the "runner" archetype (weasel, rolling
// hedgehog), armored (snail, beetle, king beetle, bear), flying (incl. a caterpillar's butterflies),
// hidden; tank comes from crowns (elites/champions) and bosses.
import { ENEMIES, flies } from '../data/enemies.js';
import { ROLE_TAGS, towerRoles } from '../data/towers.js';
import { MATCHUP } from '../data/constants.js';

export { ROLE_TAGS };
function speciesTags(type) {
  const a = ENEMIES[type], t = a.traits, tags = new Set();
  if (t.includes('swarm')) tags.add('swarm');
  if (!a.boss && (t.includes('fast') || t.includes('rolling'))) tags.add('fast');
  if (t.includes('armored')) tags.add('armored');
  if (flies(type)) tags.add('flying');
  if (t.includes('hidden')) tags.add('hidden');
  if (a.boss) tags.add('tank');
  return ROLE_TAGS.filter(tag => tags.has(tag));
}
const SPECIES = new Map(Object.keys(ENEMIES).map(type => [type, speciesTags(type)]));
// Damage multiplier of a damage type against a species (product over its archetypes).
const MATCH = new Map(Object.keys(ENEMIES).map(type => {
  const row = Object.create(null);
  for (const tag of SPECIES.get(type)) for (const [dtype, mul] of Object.entries(MATCHUP[tag] ?? {}))
    row[dtype] = (row[dtype] ?? 1) * mul;
  // A species can carry matchups of its own (`resist`: damage type -> multiplier), on top of its archetypes.
  for (const [dtype, mul] of Object.entries(ENEMIES[type].resist ?? {})) row[dtype] = (row[dtype] ?? 1) * mul;
  return [type, row];
}));
export const matchup = (type, dtype) => MATCH.get(type)?.[dtype] ?? 1;
// A branch special `hunt: { mul, tags }` hits animals carrying one of its threat tags harder: the rapid
// sling runners and flyers, the sniper elites, bosses and armour. Flying counts only while airborne (a
// walking caterpillar is not yet prey), tank for a crowned elite as well as a boss.
// v34 balance: a bird the seednet glued to the road (e.grounded) is still a flyer for every hunt. Reach and targeting treat it as a
// ground body (so the storm, the cannon and the traps can hit it), but before this the rapid sling lost its 3.6x and the fluff its 2x on
// every bird the seednet brought down: beside a seednet the rapid dealt 0.60x of its damage alone, the fluff 0.71x.
const SPECIES_TAGS = new Map([...SPECIES].map(([type, tags]) => [type, new Set(tags)]));
// Besides the archetypes: 'runner' is a fast animal that keeps its feet (the weasel, not the rolling hedgehog),
// 'rolling' the hedgehog and 'healer' the ladybug (hunts may name them; the card chips keep the six archetypes).
// 3.7.0 솔숲: a swallow in its dip (e.dipped) is a flyer for every hunt too, like a glued bird.
export const huntable = (e, tags) => tags.some(tag =>
  tag === 'flying' ? !!e.flying || !!e.grounded || e.dipped === true :
  tag === 'tank' ? !!e.elite || SPECIES_TAGS.get(e.type)?.has('tank') :
  tag === 'runner' ? SPECIES_TAGS.get(e.type)?.has('fast') && !ENEMIES[e.type].traits.includes('rolling') :
  tag === 'rolling' || tag === 'healer' ? ENEMIES[e.type]?.traits.includes(tag) :
  SPECIES_TAGS.get(e.type)?.has(tag));
// The multiplier a branch's `hunt` gives against this body. A boss takes `hunt.boss` when it has one (the new
// type bonuses of 3.0.7 leave the stage bosses where the stage tuning put them; only the rapid sling's old 2.4x stays).
export const preyMul = (e, hunt, boss = e.boss) => hunt && huntable(e, hunt.tags) ? (boss && hunt.boss !== undefined ? hunt.boss : hunt.mul) : 1;
// 6.0.0 (data/v6/branches.js MATCH, `soft`): the class rows of the new rules per species (made once per table), and what brings the product of the class
// rows and the branch's hunt back between soft.floor and soft.cap (exactly 1 when it is inside, and without a v6 table).
const SOFT = new WeakMap();
function softMatch(rows, type, dtype) {
  let table = SOFT.get(rows);
  if (!table) {
    SOFT.set(rows, table = new Map());
    for (const id of Object.keys(ENEMIES)) {
      const row = Object.create(null);
      for (const tag of SPECIES.get(id)) for (const [d, mul] of Object.entries(rows[tag] ?? {})) row[d] = (row[d] ?? 1) * mul;
      for (const [d, mul] of Object.entries(ENEMIES[id].resist ?? {})) row[d] = (row[d] ?? 1) * mul;
      table.set(id, row);
    }
  }
  return table.get(type)?.[dtype] ?? 1;
}
export function softening(soft, match, prey) {
  if (!soft) return 1;
  const k = match * prey, held = Math.min(soft.cap, Math.max(soft.floor, k));
  return held === k || !k ? 1 : held / k;
}
// A live animal: species matchups, plus the tank row for a crowned elite (bosses carry it already).
export const matchupOf = (e, dtype, soft = null) => (soft ? softMatch(soft.rows, e.type, dtype) : matchup(e.type, dtype)) *
  (e.elite && !ENEMIES[e.type]?.boss ? (soft ? soft.rows : MATCHUP).tank?.[dtype] ?? 1 : 1);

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
