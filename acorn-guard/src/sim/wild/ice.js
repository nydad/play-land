// 6.0.0 살얼음: six metres of road that hold twice (data/v6/wild/ice.js; ANIMALS.md section 7). It lies on a straight stretch of its road.
// Row (s.wild.ice): { spot, wave (the one that laid it: it melts when that one is off the field), pathId, d (its near edge), len, x, z, yaw (its middle), cracks, of, open (the hole is there), n (bodies on it now), splash (s he still splashes about in it) }.
// trick (a small body that nobody else moves): 'skate' (it slides over the ice and a while past it, on its bottom), 'dunk' (it is in the water), null.
// Events: iceCrack { spot, n (cracks now), by: 'hero'|'heavy'|'ball', x, z (where: under him, or its middle) }, iceSlide { spot, x, z } (the first of a crowd slips),
//   iceBreak { spot, n (who went in), by, hero (he is in it too), d, len, pathId, x, z }. Whoever is in the water carries e.wet.
import { DT } from '../../data/constants.js';
import { dist2, nearestOnRoute, sampleRoute } from '../world.js';
import { status } from '../enemies.js';
import { settle } from '../dust.js';
import { T, blow, down, isSmall, metreOn, pays } from './common.js';
import { findPlace, own, rows, rule } from './index.js';

// The private record of a row: its road, who is on it, his crossing so far (from: the metre he ran on at; 'done': it has cracked already), who has cracked it by his weight.
const book = c => own(c, 'ice').book ??= new Map();
const heavy = (R, e) => e.boss || R.hard.includes(e.type);

function crack(c, row, g, R, by, x = row.x, z = row.z) {
  row.cracks++;
  if (row.cracks > row.of) plunge(c, row, g, R, by);
  else c.emit('iceCrack', { spot: row.spot, n: row.cracks, by, x, z });
}
// It goes, with everybody on it.
function plunge(c, row, g, R, by) {
  const h = c.s.hero, at = nearestOnRoute(g.route, h.x, h.z), list = [...g.on];
  // (At a run he is over it before it has sunk.)
  const hero = h.speed < R.run && at.dist < R.half && at.at > row.d && at.at < row.d + row.len;
  row.open = true;
  for (const e of list) {
    const m = c.mob.get(e);
    if (!e.boss) pays(c, m, R.plunge.down + 1);
    blow(c, e, e.boss ? R.plunge.boss : R.plunge.share, row.x, row.z);
    if (e.hp <= 0) continue;
    if (!e.wet) status(c, e, 'wet', true);
    e.wet = Math.max(e.wet, R.plunge.wet);
    down(c, e, m, R.plunge.down);
    if (m.wild === 'ice' && isSmall(e)) { e.trick = 'dunk'; m.w.till = c.tick + T(R.plunge.down); }
  }
  if (hero) { row.splash = R.hero; g.hx = h.x; g.hz = h.z; }
  c.emit('iceBreak', { spot: row.spot, n: list.length, by, hero, x: row.x, z: row.z, d: row.d, len: row.len, pathId: row.pathId });
}
// A crossing: at a run, `cross` metres of it one way. It gives under his heels.
function crossing(c, row, g, R) {
  const h = c.s.hero, at = nearestOnRoute(g.route, h.x, h.z);
  if (at.dist >= R.half || at.at < row.d - 0.2 || at.at > row.d + row.len + 0.2) { g.from = null; return; }
  if (h.speed < R.run || g.from === 'done') return;
  if (g.from === null) g.from = at.at;
  else if (Math.abs(at.at - g.from) >= R.cross) { g.from = 'done'; crack(c, row, g, R, 'hero', h.x, h.z); }
}

export const ice = {
  // It lies as long as anybody of its own wave walks.
  stays: () => true,
  spot(c, s, index) {
    const R = rule(c, 'ice'), route = c.paths.get(s.pathId), free = route && findPlace(c, route, s.d, { len: R.len, clear: R.clear });
    if (!free) return;
    const o = sampleRoute(route, free.d + R.len / 2, {});
    const row = { spot: s.spot, wave: index, pathId: s.pathId, d: free.d, len: R.len, x: o.x, z: o.z, yaw: o.yaw, cracks: s.cracks ?? 0, of: R.cracks, open: false, n: 0, splash: 0 };
    rows(c, 'ice').push(row);
    book(c).set(row, { route, on: [], from: null, hard: new Set(), slid: 0, hx: 0, hz: 0 });
  },
  tick(c) {
    const R = rule(c, 'ice'), h = c.s.hero;
    for (const row of [...(c.s.wild.ice ?? [])]) {
      const g = book(c).get(row);
      if (!c.s.wave.running.some(w => w.globalIndex === row.wave)) { c.s.wild.ice.splice(c.s.wild.ice.indexOf(row), 1); continue; }
      g.on.length = 0;
      for (const e of c.grid.near(row.x, row.z, R.len / 2 + 0.8, [])) {
        if (e.hp <= 0 || e.flying || e.airborne || e.slick) continue;
        const d = metreOn(c, g.route, e);
        if (d === null || d < row.d || d > row.d + row.len) continue;
        if (e.dusty) settle(c, e, 'ice');   // (Nobody runs in a cloud on ice.)
        g.on.push(e);
        const m = c.mob.get(e);
        if (m.wild === undefined) { m.wild = 'ice'; m.w = { row, till: 0, free: false, was: undefined }; }
        if (m.wild === 'ice' && !row.open) m.w.till = c.tick + T(R.out.time);
        if (!row.open && row.cracks < row.of && e.wave === row.wave && heavy(R, e) && !g.hard.has(e.id)) { g.hard.add(e.id); crack(c, row, g, R, 'heavy', e.x, e.z); }
      }
      // A ball is as heavy as a badger: carried over it or rolled over it, it cracks the ice once each way it comes. (Carried it leaves the last crack to him.)
      if (!row.open) for (const b of c.s.wild.ball ?? []) {
        const key = b.id + b.state + b.kicks;
        if ((b.state !== 'carried' && b.state !== 'roll') || g.hard.has(key) || (b.state === 'carried' && row.cracks >= row.of) || dist2(b, row) > (row.len / 2) ** 2) continue;
        g.hard.add(key);
        crack(c, row, g, R, 'ball', b.x, b.z);
        if (row.open) break;
      }
      row.n = g.on.length;
      if (!row.open && row.n >= 6 && c.tick > g.slid) c.emit('iceSlide', { spot: row.spot, x: row.x, z: row.z });
      if (row.n) g.slid = c.tick + T(4);
      if (row.splash) {
        // He went in himself: he splashes about where he stood.
        row.splash = Math.max(0, row.splash - DT);
        h.x = g.hx; h.z = g.hz; h.speed = 0; h.moving = false;
      }
      if (!row.open) crossing(c, row, g, R);
    }
  },
  // While it is whole it is on their side: over it, and a good way past it, they slide faster than they can run, and nobody stops them at its edge.
  pace(c, e, m, route, n) {
    const w = m.w, R = rule(c, 'ice'), { row } = w, d = metreOn(c, book(c).get(row)?.route ?? route, e), on = d !== null && d >= row.d && d <= row.d + row.len;
    if (e.trick === 'dunk') { if (e.stunned > 0 && c.tick < w.till) return n; e.trick = null; }
    if (row.open && on) return n * R.water;
    if (!on && c.tick > w.till) { e.trick = null; m.wild = undefined; m.w = undefined; return n; }
    // (Held, it has to push like the rest and no longer slides.)
    if (!e.trick && m.held !== 1 && isSmall(e) && !e.dusty && !e.hidden) e.trick = 'skate';
    // (sim/hands.js holdCap lets a body by that has had its turn: for this one step it has.)
    if (m.held !== 1 && c.tick <= w.till - T(R.out.time - R.past)) { w.free = true; w.was = m.held; m.held = 2; }
    return n * (on ? R.glide : R.out.mul);
  },
  place(c, e, m) { if (m.w?.free) { m.held = m.w.was; m.w.free = false; } if (m.held === 1 && e.trick === 'skate') e.trick = null; },
  lost(c, e) { if (e.trick === 'skate' || e.trick === 'dunk') e.trick = null; },
};
