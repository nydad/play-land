// 6.0.0 까치밥 감나무 (2부 앵두나무): birds sit down to eat; he runs into the trunk (data/v6/wild/tree.js; ANIMALS.md section 6).
// Row (s.wild.tree): { spot, pathId, d, rx, rz (its metre of the road), yaw, x, z (the trunk), skin 'persimmon'|'cherry', fruit (left), birds (sitting now), shaken }.
// trick: 'perch' (a bird that sits in it). Events: treeSit { id (the bird), n, x, z }, treeRustle { x, z } (he bumped it with too few in it: nothing is used up),
// treeRam { x, z, by: 'hero'|'log'|'tiger', birds, fruit, hits, honey }.
// The body below is the lead's first rough one: its rules and numbers are proven (tools/wild/run.mjs), its form is not. Whoever owns the thing rewrites it.
import { DT, GROUNDED } from '../../data/constants.js';
import { dist2, mix, sampleRoute } from '../world.js';
import { status } from '../enemies.js';
import { settle } from '../dust.js';
import { T, blow, down, pays } from './common.js';
import { findPlace, rows, rule } from './index.js';
const part = (i, k) => (i * k) % 1;
export const tree = {
  spot(c, s) {
    const R = rule(c, 'tree'),
      route = c.paths.get(s.pathId),
      free = findPlace(c, route, s.d, { side: R.side, on: s.side ?? 1, clear: R.clear });
    if (!free) return;
    const o = sampleRoute(route, free.d, {}),
      side = free.on,
      row = {
        spot: s.spot,
        pathId: s.pathId,
        d: free.d,
        rx: o.x,
        rz: o.z,
        yaw: o.yaw,
        x: o.x + side * R.side * Math.cos(o.yaw),
        z: o.z - side * R.side * Math.sin(o.yaw),
        fruit: R.fruit,
        birds: 0,
        shaken: false,
        skin: c.s.run.campaign === 'spring' ? 'cherry' : 'persimmon',
      };
    rows(c, 'tree').push(row);
    (c.wild.own.tree ??= new Map()).set(row, { sit: [], eaten: 0, log: {} });
  },
  tick(c) {
    const R = rule(c, 'tree'),
      h = c.s.hero;
    for (const row of c.s.wild.tree ?? []) {
      const g = c.wild.own.tree.get(row);
      g.sit = g.sit.filter(e => e.hp > 0 && c.mob.get(e).w?.row === row && c.mob.get(e).w.eat > 0);
      row.birds = g.sit.length;
      g.most = Math.max(g.most ?? 0, row.birds);
      c.wild.own.treeLog = g;
      if (!row.shaken && row.fruit > 0)
        for (const e of c.grid.near(row.x, row.z, R.reach, [])) {
          if (!e.flying || e.hp <= 0 || e.boss || g.sit.length >= Math.ceil(row.fruit) * R.per || !R.birds.includes(e.type)) continue;
          const m = c.mob.get(e);
          if (m.wild !== undefined || m.grounded > 0 || m.fed) continue;
          m.wild = 'tree';
          m.w = { row, eat: R.eat, k: (g.n = (g.n ?? 0) + 1), t: 0 };
          e.flying = false;
          e.trick = 'perch';
          g.sit.push(e);
          c.emit('treeSit', { id: e.id, n: g.sit.length, x: row.x, z: row.z });
        }
      g.rest = Math.max(0, (g.rest ?? 0) - DT);
      if (!row.shaken && !g.rest && h.speed >= R.bump && dist2(h, row) < R.trunk ** 2) {
        const under = c.grid.near(row.rx, row.rz, R.rain.span / 2, []).filter(e => e.hp > 0 && !e.flying && !e.slick && (!e.hidden || e.dusty)).length;
        if (g.sit.length < R.least && under < R.under) {
          g.rest = 0.6;
          c.emit('treeRustle', { x: row.x, z: row.z });
        } else ram(c, row, g, R, 'hero');
      }
    }
  },
  pace(c, e, m, route, n) {
    const w = m.w,
      R = rule(c, 'tree');
    if (w.eat > 0) {
      if ((w.eat -= DT) <= 0) {
        w.row.fruit -= 1 / R.per;
        e.flying = true;
        e.trick = null;
        w.fast = true;
      }
      return 0;
    }
    return w.fast ? n * R.fast : n;
  },
  place(c, e, m) {
    const w = m.w;
    if (!(w.eat > 0)) return;
    w.t += DT;
    const a = w.k * 2.39996,
      r = 0.5 + 1.9 * part(w.k, 0.618),
      k = Math.min(1, w.t / 0.4);
    e.x += (w.row.x + r * Math.sin(a) - e.x) * k;
    e.z += (w.row.z + r * Math.cos(a) - e.z) * k;
    e.y = 2.2 - 0.9 * k + 0.8 * part(w.k, 0.7549);
  },
  log(c, log) {
    for (const row of c.s.wild.tree ?? []) if (!row.shaken && dist2(log, { x: row.rx, z: row.rz }) < 2.2) ram(c, row, c.wild.own.tree.get(row), rule(c, 'tree'), 'log');
  },
};
// The tiger came down on the trunk (tiger.js): the whole tree comes down on its head. True if it was a persimmon with fruit on it.
export function tigerRam(c, x, z, r) {
  for (const row of c.s.wild.tree ?? [])
    if (!row.shaken && row.fruit > 0 && dist2(row, { x, z }) < r * r) {
      const scares = row.skin === 'persimmon';
      ram(c, row, c.wild.own.tree.get(row), rule(c, 'tree'), 'tiger');
      return scares;
    }
  return false;
}
function ram(c, row, g, R, by) {
  row.shaken = true;
  const fruit = Math.ceil(row.fruit),
    birds = g.sit.filter(e => c.mob.get(e).w.eat > 0),
    honey = c.s.pools.some(p => dist2(p, row) < (p.r + 1.5) ** 2);
  let fruits = 0,
    felled = 0;
  for (const e of birds) {
    const m = c.mob.get(e);
    m.w = undefined;
    m.wild = undefined;
    m.fed = true;
    e.trick = null;
    e.flying = false;
    m.grounded = honey ? R.drop.ground + R.sap.time : R.drop.ground;
    if (!e.grounded) {
      e.grounded = true;
      status(c, e, 'grounded', true);
    }
    pays(c, m, R.drop.down + 1);
    blow(c, e, Math.min(R.drop.most, R.drop.share + R.drop.each * birds.length), row.x, row.z);
    if (e.hp > 0) down(c, e, m, honey ? R.drop.down + 1.4 : R.drop.down);
    else felled++;
  }
  for (let i = 0; i < fruit; i++) {
    const o = sampleRoute(c.paths.get(row.pathId), Math.max(0, row.d + (part(i + 1, 0.618) - 0.5) * R.rain.span), {}),
      s = (part(i + 1, 0.755) - 0.5) * 1.8,
      x = o.x + s * Math.cos(o.yaw),
      z = o.z - s * Math.sin(o.yaw);
    for (const e of c.grid.near(x, z, R.rain.r, []))
      if (e.hp > 0 && !e.flying && !e.slick && (!e.hidden || e.dusty)) {
        if (e.dusty) settle(c, e, 'fruit');
        blow(c, e, e.boss ? 0.005 : R.rain.share, x, z);
        fruits++;
      }
  }
  row.fruit = 0;
  g.ram = { birds: birds.length, felled, fruit, fruits, honey, t: +c.s.t.toFixed(1) };
  c.emit('treeRam', { by, birds: birds.length, fruit, hits: fruits, honey, x: row.x, z: row.z });
}
