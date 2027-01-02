// 6.0.0 까치밥 감나무 (2부 앵두나무): birds sit down to eat; he runs into the trunk (data/v6/wild/tree.js; docs/V6.md section 20.4).
// Row (s.wild.tree): { spot, pathId, d, rx, rz (its metre of the road), yaw (the road's), x, z (the trunk), face (it looks at the road), skin 'persimmon'|'cherry', fruit (left), birds
// (sitting now), shaken }. trick: 'perch' (a bird that sits in it), 'fall' (on its way down).
// Events: treeSit { id (the bird), n, x, z, pathId, cherry }, treeLeave { id, n, fruit, x, z } (it has eaten and flies on; the fruit that is left), treeRustle { x, z } (he bumped it with too few in it: nothing is used up),
// treeRam { x, z, by: 'hero'|'log'|'tiger', fx, fz (from where), birds, fruit, honey, drops: [[x, z, s]] (where each fruit comes down, and when) }, treeDrop { id, x, z, fell } (a bird has
// come down), treeSplat { x, z, n } (a fruit has, on n of them).
import { DT } from '../../data/constants.js';
import { PERCHES } from '../../data/v6/wild/tree.js';
import { dist2, sampleRoute } from '../world.js';
import { status } from '../enemies.js';
import { settle } from '../dust.js';
import { T, blow, down, pays } from './common.js';
import { findPlace, own, rows, rule } from './index.js';

const part = (i, k) => (i * k) % 1;
// Its private record by row, c.wild.own.tree: { n (how many have sat), sit: [], fall: [], rain: [], rest }. m.w of a bird: { row, eat (s left), slot, t, from, to, at, land }.
const book = c => own(c, 'tree').book ??= new Map();
const walker = e => e.hp > 0 && !e.flying && !e.slick && (!e.hidden || e.dusty) && e.trick !== 'perch' && e.trick !== 'fall';
// Perch `slot` of the tree, in the world.
function perch(row, slot) {
  const [x, y, z] = PERCHES[slot % PERCHES.length], c = Math.cos(row.face), s = Math.sin(row.face);
  return { x: row.x + x * c + z * s, y, z: row.z - x * s + z * c };
}
export const tree = {
  spot(c, s) {
    const R = rule(c, 'tree'), route = c.paths.get(s.pathId), free = findPlace(c, route, s.d, { side: R.side, on: s.side ?? 1, clear: R.clear });
    if (!free) return;
    const o = sampleRoute(route, free.d, {}), side = free.on, x = o.x + side * R.side * Math.cos(o.yaw), z = o.z - side * R.side * Math.sin(o.yaw);
    const row = { spot: s.spot, pathId: s.pathId, d: free.d, rx: o.x, rz: o.z, yaw: o.yaw, x, z, face: Math.atan2(o.x - x, o.z - z), fruit: R.fruit, birds: 0, shaken: false,
      skin: R.skin[c.s.run.campaign] ?? 'persimmon' };
    // (The same tree in the next wave, with new fruit: whoever sits in it stays there.)
    const g = { n: 0, sit: [], fall: [], rain: [], rest: 0 };
    for (const [old, b] of book(c)) if (old.spot === row.spot) { Object.assign(g, b); for (const e of b.sit) c.mob.get(e).w.row = row; book(c).delete(old); }
    rows(c, 'tree').push(row);
    book(c).set(row, g);
  },
  tick(c) {
    const R = rule(c, 'tree'), h = c.s.hero;
    for (const [row, g] of book(c)) if (!c.s.wild.tree?.includes(row)) {
      // The wave that had it is over: whoever sat flies on, whoever falls comes down.
      for (const e of g.sit) { const w = c.mob.get(e).w; if (e.hp > 0 && w?.row === row && w.eat > 0) w.eat = Math.min(w.eat, DT); }
      g.sit = [];
      if (g.fall.length) falls(c, row, g, R);
      if (g.rain.length) splats(c, g, R);
      if (!g.fall.length && !g.rain.length) book(c).delete(row);
    }
    for (const row of c.s.wild.tree ?? []) {
      const g = book(c).get(row);
      g.sit = g.sit.filter(e => e.hp > 0 && c.mob.get(e).w?.row === row && c.mob.get(e).w.eat > 0);
      if (!row.shaken && row.fruit > 0) seat(c, row, g, R);
      row.birds = g.sit.length;
      if (g.fall.length) falls(c, row, g, R);
      if (g.rain.length) splats(c, g, R);
      g.rest = Math.max(0, g.rest - DT);
      const d = dist2(h, row);
      if (d >= R.trunk ** 2) continue;
      if (!row.shaken && !g.rest && h.speed >= R.bump) {
        if (g.sit.length < R.least && c.grid.near(row.rx, row.rz, R.rain.span / 2, []).filter(walker).length < R.under) { g.rest = 0.6; c.emit('treeRustle', { x: row.x, z: row.z }); }
        else ram(c, row, g, R, 'hero', h);
      }
      // The trunk is solid: he slides round it.
      if (d < R.solid ** 2) {
        const l = Math.sqrt(d), ux = l > 1e-6 ? (h.x - row.x) / l : Math.sin(row.face), uz = l > 1e-6 ? (h.z - row.z) / l : Math.cos(row.face);
        h.x = row.x + ux * R.solid; h.z = row.z + uz * R.solid;
      }
    }
  },
  pace(c, e, m, route, n) {
    const w = m.w;
    if (w.at) return 0;
    if (w.eat > 0) {
      if ((w.eat -= DT) <= 0) {
        w.row.fruit = Math.max(0, w.row.fruit - 1 / rule(c, 'tree').per);
        e.flying = true;
        e.trick = null;
        c.emit('treeLeave', { id: e.id, n: w.row.birds - 1, fruit: w.row.fruit, x: w.row.x, z: w.row.z });
      }
      return 0;
    }
    return n * rule(c, 'tree').fast;
  },
  place(c, e, m) {
    const w = m.w;
    if (w.at) { settleDown(c, e, m, w); return; }
    if (!(w.eat > 0)) return;
    w.t += DT;
    const p = perch(w.row, w.slot), k = Math.min(1, w.t / 0.45), q = k * k * (3 - 2 * k);
    e.x += (p.x - e.x) * q;
    e.z += (p.z - e.z) * q;
    e.y = w.y + (p.y - w.y) * q + 0.5 * Math.sin(Math.PI * k);
  },
  log(c, log) {
    for (const row of c.s.wild.tree ?? []) if (!row.shaken && dist2(log, { x: row.rx, z: row.rz }) < 2.2) ram(c, row, book(c).get(row), rule(c, 'tree'), 'log', log);
  },
};
// Whoever flies by and likes fruit sits down.
function seat(c, row, g, R) {
  for (const e of c.grid.near(row.x, row.z, R.reach, [])) {
    if (!e.flying || e.hp <= 0 || e.boss || g.sit.length >= Math.ceil(row.fruit - 1e-6) * R.per || !R.birds.includes(e.type)) continue;
    const m = c.mob.get(e);
    if (m.wild !== undefined || m.grounded > 0 || m.fed) continue;
    m.fed = true;
    m.wild = 'tree';
    m.w = { row, eat: R.eat, slot: g.n++, t: 0, y: Math.max(1, Math.min(4, e.y)) };
    e.flying = false;
    e.trick = 'perch';
    g.sit.push(e);
    c.emit('treeSit', { id: e.id, n: g.sit.length, x: row.x, z: row.z, pathId: row.pathId, cherry: row.skin === 'cherry' });
  }
}
// The tiger came down on the trunk (tiger.js): the whole tree comes down on its head. True if it was a persimmon with fruit on it.
export function tigerRam(c, x, z, r) {
  for (const row of c.s.wild.tree ?? []) if (!row.shaken && row.fruit > 0 && dist2(row, { x, z }) < r * r) {
    ram(c, row, book(c).get(row), rule(c, 'tree'), 'tiger', { x, z });
    return row.skin === 'persimmon';
  }
  return false;
}
function ram(c, row, g, R, by, from) {
  row.shaken = true;
  const birds = g.sit.filter(e => e.hp > 0), fruit = Math.ceil(row.fruit - 1e-6), honey = c.s.pools.some(p => dist2(p, row) < (p.r + 1.5) ** 2), route = c.paths.get(row.pathId);
  const spot = i => {
    const d = Math.max(0, row.d + (part(i + 1, 0.618) - 0.5) * R.rain.span), o = sampleRoute(route, d, {}), s = (part(i + 1, 0.7549) - 0.5) * 1.9;
    return { d, x: o.x + s * Math.cos(o.yaw), z: o.z - s * Math.sin(o.yaw) };
  };
  birds.forEach((e, i) => {
    const w = c.mob.get(e).w, to = spot(i), { hop, fall, over } = R.drop, y = Math.max(0.5, e.y);
    w.eat = 0;
    w.at = c.tick + T(0.02 + over * part(i + 1, 0.4142));
    w.land = w.at + T((hop + Math.sqrt(hop * hop + 2 * fall * y)) / fall);
    w.from = { x: e.x, y: e.y, z: e.z };
    w.to = to;
    w.honey = honey;
    w.hurt = Math.min(R.drop.most, R.drop.share + R.drop.each * birds.length);
    e.trick = 'fall';
    g.fall.push(e);
  });
  const drops = [];
  for (let i = 0; i < fruit; i++) {
    const to = spot(i * 1.7 + 0.5), s = 0.3 + 0.5 * part(i + 1, 0.382);
    g.rain.push({ x: to.x, z: to.z, at: c.tick + T(s) });
    drops.push([to.x, to.z, s]);
  }
  g.sit = [];
  row.fruit = row.birds = 0;
  c.emit('treeRam', { by, x: row.x, z: row.z, fx: from.x, fz: from.z, birds: birds.length, fruit, honey, drops });
}
// Each bird comes down in its own arc and hits the ground.
function falls(c, row, g, R) {
  let n = 0;
  for (const e of g.fall) {
    const m = c.mob.get(e), w = m.w;
    if (e.hp <= 0 || !w?.at) continue;
    if (c.tick < w.land) { g.fall[n++] = e; continue; }
    const time = R.drop.ground + (w.honey ? R.sap.time : 0), lie = R.drop.down + (w.honey ? R.sap.lie : 0);
    e.trick = null;
    e.y = 0;
    e.d = Math.max(0, w.to.d);
    m.grounded = time;
    if (!e.grounded) { e.grounded = true; status(c, e, 'grounded', true); }
    pays(c, m, lie + 1);
    blow(c, e, w.hurt, e.x, e.z);
    if (e.hp > 0) down(c, e, m, lie);
    w.up = 0;
    c.emit('treeDrop', { id: e.id, x: w.to.x, z: w.to.z, fell: e.hp <= 0 });
  }
  g.fall.length = n;
}
// Where a bird is that has been shaken out: still on its bough, in the air, on the ground where it fell, and back on its way.
function settleDown(c, e, m, w) {
  if (c.tick < w.land || e.trick === 'fall') {
    const { hop, fall } = rule(c, 'tree').drop, k = Math.max(0, Math.min(1, (c.tick - w.at) / (w.land - w.at))), t = k * (w.land - w.at) * DT;
    e.x = w.from.x + (w.to.x - w.from.x) * k;
    e.z = w.from.z + (w.to.z - w.from.z) * k;
    e.y = Math.max(0, w.from.y + hop * t - 0.5 * fall * t * t);
    return;
  }
  if (!e.stunned) w.up += DT / 0.5;
  const k = Math.min(1, w.up);
  e.x = w.to.x + (e.x - w.to.x) * k;
  e.z = w.to.z + (e.z - w.to.z) * k;
  if (k >= 1) m.wild = m.w = undefined;
}
function splats(c, g, R) {
  let n = 0;
  for (const f of g.rain) {
    if (c.tick < f.at) { g.rain[n++] = f; continue; }
    let hit = 0;
    for (const e of c.grid.near(f.x, f.z, R.rain.r, [])) if (walker(e)) {
      if (e.dusty) settle(c, e, 'fruit');
      blow(c, e, e.boss ? 0.005 : R.rain.share, f.x, f.z);
      if (e.hp > 0 && !e.boss) down(c, e, c.mob.get(e), R.rain.daze);
      hit++;
    }
    c.emit('treeSplat', { x: f.x, z: f.z, n: hit });
  }
  g.rain.length = n;
}
