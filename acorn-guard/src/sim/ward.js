// 3.4.0 짚 허수아비 (owner: "초소 2종류 발굴해봐"): the scarecrow's ward. A standing scarecrow (t.straw 0) shelters the `cover` towers
// nearest it within `guard` m (never another scarecrow, ties by id). When a leader's stop is aimed at one of them (a roar, a screech, a
// shell's shock, a burial, the frost fox's freeze, acid, thorns, the owl's darkness) the scarecrow takes it instead: the sheltered tower
// keeps working and the scarecrow falls for its `restraw` s (t.straw counts them down in towers.wake; the hero beside it or the rally
// horn stands it up at once). A fallen scarecrow shelters nothing. A scarecrow is never a leader's target and never stunned or buried
// itself: a stop that comes to it only knocks it down (the owl's circle lands on it to fell it). The hooks are in sim/enemies.js; its
// rattle is in sim/combat.js.
// Deterministic without a draw: the scarecrows are scanned in id order and the towers they shelter are ranked by distance, then id.
// Nothing here is saved: t.straw is rebuilt as 0 on restore (checkpoint.js) and at every stage start (waves.js).
import { WARD } from '../data/constants.js';
import { ENEMIES } from '../data/enemies.js';
import { dist2 } from './world.js';
import { towerMemory } from './towers.js';
import { markFor } from './combat.js';
import { strawTwin } from './awaken.js';
import { shareMark } from './v5-grow.js';

export const isScarecrow = t => t.type === 'scarecrow';
export const standing = t => t.type === 'scarecrow' && !(t.straw > 0);
const byId = (a, b) => a.id - b.id;
// A leader whose ability stops towers (a stun, a burial or freeze, the owl's darkness; 3.9.0 the 꽃사마귀 여왕's stop).
export const stopsTowers = type => { const a = ENEMIES[type]; return !!a?.boss && !!(a.ability?.stun || a.ability?.disable || a.ability?.darkEvery || a.ability?.stop); };

// The ids of the towers scarecrow s shelters while it stands: up to b.cover non-scarecrow towers within b.guard m, nearest first.
export function keeps(c, s, b = towerMemory(c, s).base) {
  const r2 = b.guard * b.guard, near = [];
  for (const t of c.s.towers) if (!isScarecrow(t) && dist2(t, s) <= r2) near.push(t);
  near.sort((p, q) => dist2(p, s) - dist2(q, s) || p.id - q.id);
  return near.slice(0, b.cover).map(t => t.id);
}
// A leader's stop reaches the towers of `towers` that `inReach` accepts. hit: the ones it still stops (never a scarecrow), in the order
// of `towers`. spent: the standing scarecrows that take it, in id order, each with the ids of the towers it spared ({s, spared}); a
// scarecrow that would spare nothing is not spent. spared: every spared id.
export function shelter(c, towers, inReach = () => true) {
  const hit = [], spent = [], spared = [];
  for (const t of towers) if (!isScarecrow(t) && inReach(t)) hit.push(t);
  if (!hit.length) return { hit, spent, spared };
  const guards = c.s.towers.filter(standing).sort(byId);
  for (const s of guards) {
    const mine = keeps(c, s), ids = [];
    for (const t of hit) if (mine.includes(t.id) && !spared.includes(t.id)) ids.push(t.id);
    if (!ids.length) continue;
    ids.sort((p, q) => p - q);
    spent.push({ s, spared: ids }); spared.push(...ids);
  }
  return spared.length ? { hit: hit.filter(t => !spared.includes(t.id)), spent, spared } : { hit, spent, spared };
}
// Scarecrow s takes leader e's stop for the towers `spared`. A decoy marks the leader it fooled (`taunt` more damage for WARD.tauntTime s,
// longer with 짚 분신; the stronger mark counts, none adds: combat.js markFor). It falls for its restraw, unless its awakening (짚 분신,
// sim/awaken.js) has its twin left this wave to take the stop standing (3.4.0 review: once a wave, so the leader's next stop always
// lands). Returns whether it fell; the 'decoy' event says so (the view's topple and the gold links to the towers it spared).
export function fall(c, s, e, spared) {
  const m = towerMemory(c, s), b = m.base, ab = b.ability, twin = ab !== null && ab.id === 'strawTwin' ? ab : null;
  if (b.taunt > 0 && e) { markFor(c.mob.get(e), b.taunt, twin?.tauntTime ?? WARD.tauntTime); if (c.rules?.v5) shareMark(c, e, b.taunt, twin?.tauntTime ?? WARD.tauntTime); }
  // 5.1.0: 등불까지 덧댄 허수아비는 대신 맞고도 안 쓰러진다. 그림은 짚 분신의 것이다.
  if (s.brace >= 3) { c.emit('ability', { id: 'strawTwin', tier: 1, towerId: s.id, x: s.x, z: s.z, left: 0, spared }); return false; }
  if (twin && strawTwin(c, s, m, twin, spared)) return false;
  s.straw = b.restraw; // never below WARD.minStraw (towers.js model)
  c.emit('decoy', { tower: s.id, enemy: e?.id ?? null, spared, x: s.x, z: s.z, straw: s.straw });
  return true;
}
// Every scarecrow named in `spent` falls (shelter's list).
export function fallAll(c, spent, e) {
  for (const g of spent) fall(c, g.s, e, g.spared);
}
// A burial's or a stun mark's targets: the `count` nearest non-scarecrow towers within `radius` of e, where a sheltered one is swapped
// for its scarecrow, so the warning ring is drawn on the scarecrow before it lands. ward: {id: spared ids} of each swapped scarecrow.
// free (5.1.0): the towers no leader may stop at all; null for none.
export function markTargets(c, e, radius, count, free = null) {
  const r2 = radius * radius, near = [];
  for (const t of c.s.towers) if (!isScarecrow(t) && dist2(t, e) <= r2 && !free?.(t)) near.push(t);
  near.sort((a, b) => dist2(a, e) - dist2(b, e) || a.id - b.id);
  const targets = near.slice(0, count), { hit, spent } = shelter(c, targets);
  if (!spent.length) return { towerIds: targets.map(t => t.id) };
  const ward = {};
  for (const g of spent) ward[g.s.id] = g.spared;
  return { towerIds: [...hit.map(t => t.id), ...spent.map(g => g.s.id)], ward };
}
// At the impact of a marked burial or stun: the marked towers are `stop`ped, a marked scarecrow falls if it still stands (one that fell
// meanwhile is passed over: the tower it covered is spared all the same). Returns the ids that were stopped, in the order of c.s.towers.
export function landMarks(c, e, burial, stop) {
  const hit = [];
  for (const t of c.s.towers) {
    if (!burial.towerIds.includes(t.id)) continue;
    if (!isScarecrow(t)) { stop(t); hit.push(t.id); }
    else if (standing(t)) fall(c, t, e, burial.ward?.[t.id] ?? []);
  }
  return hit;
}

// ---- 풍경 허수아비 (chime): the ring its rattle reaches ----
// A tower inside the chime's ring that a leader has stopped (a stun or a burial)?
export function ringStopped(c, t, r) {
  const r2 = r * r;
  for (const o of c.s.towers) if (o !== t && (o.stunned > 0 || o.disabled > 0) && dist2(o, t) <= r2) return true;
  return false;
}
// The chime rings: inside b.ring m every stunned tower wakes, a buried one is dug b.dig s out, and the skunks' clouds whose centre is
// inside blow away. Returns the towers it got running again (in the order of c.s.towers), each with a 'wake' event.
export function chime(c, t, b) {
  const r2 = b.ring * b.ring, woken = [];
  for (const o of c.s.towers) {
    if (o === t || !(o.stunned > 0 || o.disabled > 0) || dist2(o, t) > r2) continue;
    o.stunned = 0;
    if (o.disabled > 0) o.disabled = Math.max(0, o.disabled - b.dig);
    if (!o.disabled) { o.wakeDwell = 0; woken.push(o); c.emit('wake', { towerId: o.id, what: 'chime', by: t.id }); }
  }
  const list = c.fields;
  let keep = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (f.kind === 'musk' && dist2(f, t) <= r2) c.emit('muskClear', { x: f.x, z: f.z, r: f.r, by: t.id });
    else list[keep++] = f;
  }
  list.length = keep;
  return woken;
}
