// 6.0.0 살얼음: six metres of road that hold twice (data/v6/wild/ice.js; ANIMALS.md section 7). It lies on a straight stretch of its road.
// Row (s.wild.ice): { spot, pathId, d (its near edge), len, x, z, yaw (its middle), cracks, of, open (the hole is there), n (bodies on it now) }.
// Events: iceCrack { spot, n (cracks now), by: 'hero'|'heavy'|'ball', x, z }, iceBreak { spot, n (who went in), by, d, len, pathId, x, z }. Whoever is in the water carries e.wet.
// The body below is the lead's first rough one: its rules and numbers are proven (tools/wild/run.mjs), its form is not. Whoever owns the thing rewrites it.
import { DT } from '../../data/constants.js';
import { dist2, nearestOnRoute, sampleRoute } from '../world.js';
import { status } from '../enemies.js';
import { settle } from '../dust.js';
import { T, blow, down, metreOn, pays } from './common.js';
import { findPlace, rows, rule } from './index.js';
export const ice = {
  spot(c, s) {
    const R = rule(c, 'ice'),
      route = c.paths.get(s.pathId),
      free = findPlace(c, route, s.d, { len: R.len, clear: R.clear });
    if (!free) return;
    const o = sampleRoute(route, free.d + R.len / 2, {}),
      row = { spot: s.spot, pathId: s.pathId, d: free.d, len: R.len, x: o.x, z: o.z, yaw: o.yaw, cracks: s.cracks ?? 0, of: R.cracks, open: false, n: 0 };
    rows(c, 'ice').push(row);
    (c.wild.own.ice ??= new Map()).set(row, { route, on: [], from: null, ran: 0, hard: new Set(), log: [] });
  },
  tick(c) {
    const R = rule(c, 'ice'),
      h = c.s.hero;
    for (const row of c.s.wild.ice ?? []) {
      const g = c.wild.own.ice.get(row);
      c.wild.own.iceLog = g;
      g.on.length = 0;
      for (const e of c.grid.near(row.x, row.z, R.len / 2 + 0.8, [])) {
        if (e.hp <= 0 || e.flying || e.airborne || e.slick) continue;
        const d = metreOn(c, g.route, e);
        if (d === null || d < row.d || d > row.d + row.len) continue;
        g.on.push(e);
        const m = c.mob.get(e);
        if (m.wild === undefined) {
          m.wild = 'ice';
          m.w = { row, till: 0 };
        }
        if (m.wild === 'ice') m.w.till = c.tick + T(R.out.time);
        if (!row.open && (e.boss || R.hard.includes(e.type)) && !g.hard.has(e.id)) {
          g.hard.add(e.id);
          crack(c, row, g, R, 'heavy');
        }
      }
      // A ball is as heavy as a badger: carried over it or rolled over it, it cracks the ice once each way it comes.
      if (!row.open)
        for (const b of c.s.wild.ball ?? []) {
          const key = b.id + b.state + b.kicks;
          if ((b.state !== 'carried' && b.state !== 'roll') || g.hard.has(key) || dist2(b, row) > (row.len / 2) ** 2) continue;
          g.hard.add(key);
          crack(c, row, g, R, 'ball');
          if (row.open) break;
        }
      row.n = g.on.length;
      g.most = Math.max(g.most ?? 0, row.n);
      if (row.open) continue;
      const at = nearestOnRoute(g.route, h.x, h.z),
        on = at.dist < R.half && at.at > row.d - 0.2 && at.at < row.d + row.len + 0.2;
      if (!on || h.speed < R.run) {
        if (!on) {
          g.from = null;
          g.ran = 0;
        }
        continue;
      }
      if (g.from === null) {
        g.from = at.at;
        g.ran = 0;
      } else if (g.from !== 'done' && Math.abs(at.at - g.from) >= R.cross) {
        g.from = 'done';
        crack(c, row, g, R, 'hero');
      }
    }
  },
  pace(c, e, m, route, n) {
    const w = m.w,
      R = rule(c, 'ice');
    const d = metreOn(c, c.wild.own.ice.get(w.row)?.route ?? route, e),
      on = d !== null && d >= w.row.d && d <= w.row.d + w.row.len;
    if (w.row.open) {
      if (on) return n * R.water;
      m.wild = undefined;
      m.w = undefined;
      return n;
    }
    if (on) return n * R.glide;
    if (c.tick > w.till) {
      m.wild = undefined;
      m.w = undefined;
      return n;
    }
    return n * R.out.mul;
  },
};
function crack(c, row, g, R, by) {
  row.cracks++;
  if (row.cracks <= R.cracks) {
    c.emit('iceCrack', { spot: row.spot, n: row.cracks, by, x: row.x, z: row.z });
    return;
  }
  row.open = true;
  const list = [...g.on];
  for (const e of list) if (e.dusty) settle(c, e, 'ice');
  let felled = 0;
  for (const e of list) {
    const m = c.mob.get(e);
    if (!e.boss) pays(c, m, R.plunge.down + 1);
    blow(c, e, e.boss ? R.plunge.boss : R.plunge.share, row.x, row.z);
    if (e.hp <= 0) {
      felled++;
      continue;
    }
    if (!e.wet) status(c, e, 'wet', true);
    e.wet = Math.max(e.wet, R.plunge.wet);
    down(c, e, m, R.plunge.down);
  }
  g.log.push(by + list.length + 'x' + felled + '@' + c.s.t.toFixed(1));
  c.emit('iceBreak', { spot: row.spot, n: list.length, by, x: row.x, z: row.z, d: row.d, len: row.len, pathId: row.pathId });
}
