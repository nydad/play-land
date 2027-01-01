// 6.0.0 흙먼지 떼 (data/v6/dust.js DUST; owner: THREAT; docs/V6.md section 12). Skeleton: every call site stands, every answer is the neutral one.
// Every call is made only in a flagged run (c.v6), may read c.v6.dust (null: answer as here) and never draws from c.rng. Nothing here is saved.
// A dusty body: e.hidden and e.dusty are both true. `hidden` keeps every aim, card and awakening off it; `dusty` names the exceptions.

// waves.js scheduledGroups: the slots of the wave's own groups, before the crowns are laid on them. The hush moves `at`, the weight sets `hpScale` of the
// horde's slots. `local` is the wave's place in its stage (0..5). The forecast, the damage price and the live spawner all read this one list.
export function dustSchedule(c, groups, schedule, local) {}
// damage-forecast.js: the metres of this road a file of group g walks before anything can hurt it.
export const dustFrom = (c, g, route) => 0;
// horde.js hordeSpawned, each body of a horde as it leaves the burrow (c.mob.get(e).horde is set). Sets e.mass, and e.hidden and e.dusty on a dusty one.
// true: it runs in dust, and the horde's `hordeStart` says dust: true.
export function dustSpawn(c, e) { return false; }
// enemies.js moveEnemies: the pace of body e for this tick, after every rule but the slows. Also where the road and the water settle it.
export const dustPace = (c, e, m, route, nominal) => nominal;
// The dust falls off e: by 'road' | 'hold' | 'pot' | 'log' | 'water'. Called for a dusty body only. HANDS and combat.js call it too.
export function settle(c, e, by) {}
// combat.js hit: what a dusty body takes of any hit.
export const dustGuard = (c, e) => 1;
// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function dustReset(c) {}
