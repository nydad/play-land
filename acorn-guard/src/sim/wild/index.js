// 6.0.0 새 동물과 숲의 장난감, the one door (data/v6/wild, docs/V6.md section 20). Every call is made only in a flagged run (c.v6); a thing whose table is off is never asked.
// Nothing here draws from c.rng (a place or a side comes from mix(seed, index, salt)) and nothing is saved: a checkpoint is a wave's start, and wildReset clears it all.
//
// A thing is one file that exports an object of hooks, each of them optional. W is c.wild, own(c, key) its private record, rows(c, key) its public list.
//   spot(c, row, index)        a wave starts and this place of the stage is in it (data/v6/wild/places.js spots; row.pathId is the real road)
//   stays(c, live, index)      another wave starts that does not lay it again: true if what the last one laid stays (then it goes when it likes, by its own tick)
//   join(c, e, m, h)           a body of a horde of its `trick` left the burrow (h: its record in s.hordes)
//   born(c, e, m)              a body of its species was made (row.wild of data/enemies.js), by the wave or by spawn()
//   tick(c)                    every tick once everybody has walked, before the logs, the shots and the deaths; only while there is something of it on the field
//   pace(c, e, m, route, n)    the metres a second body e walks this tick (n: what it would), before the tail's run; only for a body with m.wild === key
//   place(c, e, m)             e stands on its road: put it where it really is (e.x, e.z, e.y, e.yaw)
//   take(c, e, m, p, x, z)     the share of hit p that reaches it
//   lost(c, e, m, fell)        it fell (true) or went through the door (false)
//   log(c, log, lo, hi)        a log rolled from lo to hi metres of its road (log.x, log.z: where it is)
//   pot(c, pool)               a honey pot landed
// m.wild is the thing that moves the body now; a thing may take a body that is not its own (a bird in the tree) and lets it go with m.wild = undefined. m.w is the
// thing's own record of the body. e.trick, a word, is what the view reads of a body (null: nothing; the words are in each file's head).
// c.s.wild (absent until a thing is on the field): { ball: [], plank: [], ... }, the live rows the view, the sound and the scripted hands read.
import { THINGS, wildOn } from '../../data/v6/wild/index.js';
import { DT } from '../../data/constants.js';
import { springBoard } from '../forest.js';
import { nearestOnRoute, sampleRoute } from '../world.js';
import { ball } from './ball.js';
import { plank } from './plank.js';
import { spider } from './spider.js';
import { fox } from './fox.js';
import { tiger } from './tiger.js';
import { tree } from './tree.js';
import { ice } from './ice.js';

const HOOKS = { ball, plank, spider, fox, tiger, tree, ice };

// ---- what a thing's file uses ----
// The live record of the run's things, made by the first of them.
const world = c => c.wild ??= { live: [], own: {}, trail: [], openTill: 0 };
export const own = (c, key) => world(c).own[key] ??= {};
export function rows(c, key) {
  const W = world(c);
  if (!W.live.includes(key)) { W.live.push(key); W.live.sort((a, b) => THINGS.indexOf(a) - THINGS.indexOf(b)); }   // (always asked in one order)
  return (c.s.wild ??= {})[key] ??= [];
}
export const rule = (c, key) => c.v6.wild[key];
// His last footprints, the newest last: { x, z, t (the run's seconds) } every 0.3 m, TRAIL of them. Kept while anything is on the field.
const TRAIL = 90, PRINT = 0.3;
export const footprints = c => c.wild?.trail ?? [];
// The barn's door stands open until tick `till`: nobody gnaws, whoever arrives bites (sim/hands.js doorHolds).
export const openDoor = (c, seconds) => { const W = world(c); W.openTill = Math.max(W.openTill, c.tick + Math.round(seconds / DT)); };
export const doorOpen = c => c.wild !== undefined && c.wild !== null && c.wild.openTill > c.tick;
// The road an authored path means in this stage (2부's are opening slots).
export const roadOf = (c, path) => c.rules?.deal ? springBoard(c, c.s.chapter).heads[path] ?? path : path;

// A place of the table on this run's own board (2부 deals its roads and its sites anew): the metre of `route` nearest to `want` where the thing can be.
//   len   metres of straight road it covers from there (ice), no site nearer than `clear` m to any of them
//   side  metres beside the road's middle it stands (a tree): on the side asked for (`on`, 1 or -1) if that is free, else on the other; no site nearer than `clear` m,
//         no open road nearer than 1.7 m
// { d, on }, or null: this board has no such place, and the thing stays away.
const ON = {}, TO = {};
export function findPlace(c, route, want, { len = 0, side = 0, on = 1, clear = 2 }) {
  const far = (x, z) => c.s.plots.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 >= clear * clear && (p.padX === undefined || (p.padX - x) ** 2 + (p.padZ - z) ** 2 >= 1.4 ** 2));
  const roads = side ? c.s.openPaths.map(id => c.paths.get(id)).filter(r => r && !r.air) : null;
  const fits = (d, s) => {
    if (d < 7 || d + len > route.length - 9) return false;
    const at = sampleRoute(route, d, ON);
    if (side) { const x = at.x + s * side * Math.cos(at.yaw), z = at.z - s * side * Math.sin(at.yaw); return far(x, z) && roads.every(r => nearestOnRoute(r, x, z).dist >= 1.7); }
    const yaw = at.yaw;
    for (let m = 0; m <= len; m += 0.5) { const o = sampleRoute(route, d + m, TO); if (Math.abs(Math.sin(o.yaw - yaw)) > 0.02 || !far(o.x, o.z)) return false; }
    return true;
  };
  for (let off = 0; off <= 14; off += 0.5) for (const way of off ? [off, -off] : [0]) for (const s of side ? [on, -on] : [1]) if (fits(want + way, s)) return { d: want + way, on: s };
  return null;
}

// ---- the call sites ----
// waves.js featuresReset: a restore, a stage's start and a wave that starts on an empty field.
export function wildReset(c) { c.wild = null; if (c.s.wild) delete c.s.wild; }
// waves.js startWave, after the hordes' records: the stage's places that are in this wave (local 0..5). What stood in the wave before goes first.
export function wildStart(c, index, local) {
  const stage = c.v6.wild?.places?.[c.s.run.campaign === 'spring' ? 'spring' : 'winter']?.[c.s.chapter], list = stage?.spots;
  if (!list) return;
  // (A wave whose own row waits for a thing that is off is the wave it was: no place of it is laid either.)
  const plays = !stage[local + 1]?.needs?.some(key => !wildOn(c.v6, key));
  list.forEach((row, i) => {
    if (!wildOn(c.v6, row.thing) || !HOOKS[row.thing].spot || row.needs?.some(key => !wildOn(c.v6, key))) return;
    const live = c.s.wild?.[row.thing], lays = plays && (!row.waves || row.waves.includes(local + 1));
    if (live) { const at = live.findIndex(o => o.spot === i); if (at >= 0 && (lays || !HOOKS[row.thing].stays?.(c, live[at], index))) live.splice(at, 1); }
    if (lays) HOOKS[row.thing].spot(c, { ...row, spot: i, pathId: roadOf(c, row.path) }, index);
  });
}
// horde.js hordeSpawned: a body of a horde whose group has a trick.
export function wildJoin(c, e, m, h) {
  if (!wildOn(c.v6, h.trick)) return;
  m.wild = h.trick;
  HOOKS[h.trick].join(c, e, m, h);
}
// enemies.js spawn: a body of a species whose rules are here.
export function wildBorn(c, e, m) {
  const key = m.species.wild;
  if (!wildOn(c.v6, key)) return;
  m.wild = key;
  HOOKS[key].born?.(c, e, m);
}
// index.js tick, after moveEnemies.
export function wildTick(c) {
  const W = c.wild;
  if (!W) return;
  const h = c.s.hero, last = W.trail.at(-1);
  if (!last || (h.x - last.x) ** 2 + (h.z - last.z) ** 2 > PRINT * PRINT) { W.trail.push({ x: h.x, z: h.z, t: c.s.t }); if (W.trail.length > TRAIL) W.trail.shift(); }
  for (const key of W.live) HOOKS[key].tick?.(c);
}
// enemies.js moveEnemies, for a body with m.wild: its pace, and its place once its road has put it somewhere.
export const wildPace = (c, e, m, route, nominal) => HOOKS[m.wild].pace?.(c, e, m, route, nominal) ?? nominal;
export const wildPlace = (c, e, m) => { HOOKS[m.wild].place?.(c, e, m); };
// combat.js hit, for a body with m.wild.
export const wildTake = (c, e, m, p, x, z) => HOOKS[m.wild].take?.(c, e, m, p, x, z) ?? 1;
// economy.js deaths and leaks, for a body with m.wild.
export const wildLost = (c, e, m, fell) => { HOOKS[m.wild].lost?.(c, e, m, fell); };
// combat.js logs and startHoney, while c.wild.
export const wildLog = (c, log, lo, hi) => { for (const key of c.wild.live) HOOKS[key].log?.(c, log, lo, hi); };
export const wildPot = (c, pool) => { for (const key of c.wild.live) HOOKS[key].pot?.(c, pool); };
