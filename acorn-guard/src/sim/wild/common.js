// 6.0.0 what several of the new things use (sim/wild). Owned by the hub: a builder who needs more adds it to its own file.
// what several things use
import { DT } from '../../data/constants.js';
import { status } from '../enemies.js';
import { hit, payload } from '../combat.js';
export const T = s => Math.round(s / DT);
export const SMALL = new Set(['ant', 'mouse', 'spiderling']);
export const isSmall = e => SMALL.has(e.type);
// Felled within `time` s (or while it lies) it pays as after a 길막.
export const pays = (c, m, time) => {
  m.held = 2;
  m.holdPaid = Math.max(m.holdPaid ?? 0, c.tick + T(time));
};
export function down(c, e, m, time) {
  if (e.boss) return;
  if (!e.stunned) status(c, e, 'stun', true);
  e.stunned = Math.max(e.stunned, time);
  pays(c, m, time);
}
// A blow of the forest's: a share of full health, through armour, the hero's.
export const blow = (c, e, share, x, z) => hit(c, e, { ...payload(c, 'hero', 'hero', null, e.maxHp * share, 'crush', e.flying, 'wild'), armorPierce: 1 }, x, z, 1, true);
// Metres of `route` a body of any road stands at (merged stretches included), or null.
export function metreOn(c, route, e) {
  if (e.pathId === route.id) return e.d;
  const own = c.paths.get(e.pathId),
    way = own.length - e.d;
  return way <= (route.shared?.get(e.pathId) ?? -1) + 1e-6 ? route.length - way : null;
}
