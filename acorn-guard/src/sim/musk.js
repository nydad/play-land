import { ENEMIES } from '../data/enemies.js';
import { DT } from '../data/constants.js';
import { dist2 } from './world.js';

// 3.3.0 스컹크 (data/enemies.js): its cloud, a field on the sim's list (c.fields, with the awakened towers' embers and ice sheets: never saved, cleared at every
// wave start and every restore). A leaf module so combat.js can call it without a cycle.
const MUSK_CAP = 6, MAX_FIELDS = 64;
// A tower's shot hit skunk `e` and it lives: it sprays (the hero's boomerang, venom and fire do not make it; `by` 'tower' is what a tower's shot, an awakened
// ability and a trap carry). At most once every `every` s per skunk. The cloud is a field on the sim's list (never saved, cleared at every wave start).
export function spray(c, e, m) {
  if (c.tick < m.sprayAt) return;
  const a = ENEMIES.skunk.ability, list = c.fields;
  m.sprayAt = c.tick + Math.round(a.every / DT);
  let clouds = 0, oldest = -1;
  for (let i = 0; i < list.length; i++) if (list[i].kind === 'musk') { clouds++; if (oldest < 0) oldest = i; }
  if (clouds >= MUSK_CAP) list.splice(oldest, 1);
  else if (list.length >= MAX_FIELDS) list.shift();
  list.push({ kind: 'musk', owner: e.id, x: e.x, z: e.z, r: a.r, t: a.time, clock: 0, period: Infinity, p: null, slow: 0, freeze: 0 });
  c.emit('musk', { id: e.id, x: e.x, z: e.z, r: a.r, t: a.time });
}
// The speed a tower fires at inside the clouds (1 outside every cloud): the weakest of the clouds that hold it, not their product.
export function muskRate(c, t) {
  const list = c.fields;
  let rate = 1;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (f.kind === 'musk' && dist2(t, f) <= f.r * f.r) rate = Math.min(rate, ENEMIES.skunk.ability.rate);
  }
  return rate;
}
