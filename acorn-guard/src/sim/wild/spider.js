// 6.0.0 왕거미와 새끼 거미: a thread over the road; run through it and she swings behind him (data/v6/wild/spider.js; ANIMALS.md section 3).
// Row (s.wild.spider, the big one's while she is not walking): { id, pathId, d, x, z, yaw (where the thread hangs), state 'warn'|'hang'|'drag'|'sling', t (s in it), y (her
//   height), out (young down so far), of, left 1..0 (the drag's time), hits (tangled), mx, mz (where she swings) }. trick: 'thread' (she is on it), 'swing' (behind him), 'dizzy';
// 'slide' (one of the young on its way down), null.
// Events: threadWarn { id, x, z, pathId } (the shadow), threadDown, spiderling { id, n, x, z }, threadSnatch { id, x, z, out }, tangle { id (the body), n, x, z },
// threadSling { id, n, x, z, dx, dz }, threadEnd { id, n, flung, x, z }, threadWalk (all her young are down: she walks), threadGone (shot down on her thread).
// The body below is the lead's first rough one: its rules and numbers are proven (tools/wild/run.mjs), its form is not. Whoever owns the thing rewrites it.
import { DT } from '../../data/constants.js';
import { dist2, nearestOnRoute, sampleRoute, position } from '../world.js';
import { spawn } from '../enemies.js';
import { settle } from '../dust.js';
import { T, blow, down, isSmall, pays } from './common.js';
import { footprints, rows, rule } from './index.js';
function land(c, g, x, z) {
  const R = rule(c, 'spider'),
    { e, m, row } = g,
    at = nearestOnRoute(m.route, x, z);
  e.d = Math.max(1, Math.min(row.d, at.at));
  e.flying = false;
  e.y = 0;
  position(e, m.route, m);
  row.state = 'walk';
  e.trick = 'dizzy';
  m.w.off = false;
  down(c, e, m, R.dizzy);
  m.w.take = c.tick + T(R.dizzy);
  c.s.wild.spider.splice(c.s.wild.spider.indexOf(row), 1);
}
export const spider = {
  born(c, e, m) {
    if (e.type !== 'spider') {
      m.w = { slide: 0 };
      return;
    }
    const R = rule(c, 'spider'),
      L = m.route.length,
      at = Math.max(4, Math.min(R.at * L, L - R.door)),
      o = sampleRoute(m.route, at, {});
    const row = {
      id: e.id,
      pathId: e.pathId,
      d: at,
      x: o.x,
      z: o.z,
      yaw: o.yaw,
      state: 'warn',
      t: 0,
      out: 0,
      of: R.young,
      hits: 0,
      left: 0,
      mx: o.x,
      mz: o.z,
      y: R.high + 6,
    };
    rows(c, 'spider').push(row);
    m.w = { g: { row, e, m, next: 0.6, hit: new Set() }, off: true, take: 0 };
    e.d = at;
    e.hidden = true;
    e.flying = true;
    e.trick = 'thread';
    c.emit('threadWarn', { id: e.id, x: o.x, z: o.z, pathId: e.pathId });
  },
  tick(c) {
    const R = rule(c, 'spider'),
      h = c.s.hero;
    for (const row of [...(c.s.wild.spider ?? [])]) {
      const e = c.enemyById.get(row.id),
        m = e && c.mob.get(e),
        g = m?.w.g;
      if (!e || e.hp <= 0) {
        c.s.wild.spider.splice(c.s.wild.spider.indexOf(row), 1);
        c.emit('threadGone', { id: row.id, x: row.x, z: row.z });
        continue;
      }
      row.t += DT;
      if (row.state === 'warn') {
        if (row.t >= R.warn + R.fall) {
          row.state = 'hang';
          row.t = 0;
          row.y = R.high;
          e.hidden = false;
          c.emit('threadDown', { id: e.id, x: row.x, z: row.z });
        } else if (row.t > R.warn) row.y = R.high + 6 * (1 - (row.t - R.warn) / R.fall);
        continue;
      }
      if (row.state === 'hang') {
        if (h.speed >= R.snatch.v && dist2(h, row) < R.snatch.r ** 2) {
          row.state = 'drag';
          e.trick = 'swing';
          row.t = 0;
          row.left = 1;
          row.from = row.out;
          g.still = 0;
          c.emit('threadSnatch', { id: e.id, x: row.x, z: row.z, out: row.out });
          continue;
        }
        if (row.out < R.young && row.t >= g.next) {
          g.next += R.every;
          const b = spawn(c, 'spiderling', e.pathId, e.wave, false, row.d, ((row.out % 3) - 1) * 0.35, 'young') ?? c.s.enemies.at(-1);
          b.hp = b.maxHp *= R.tough;
          b.trick = 'slide';
          c.mob.get(b).w.slide = T(R.slide) + c.tick;
          row.out++;
          c.emit('spiderling', { id: e.id, n: row.out, x: row.x, z: row.z });
        }
        if (row.out >= R.young && row.t > g.next + 0.5) {
          row.state = 'walk';
          e.flying = false;
          e.y = 0;
          m.w.off = false;
          e.trick = null;
          c.s.wild.spider.splice(c.s.wild.spider.indexOf(row), 1);
          c.emit('threadWalk', { id: e.id, x: row.x, z: row.z });
        }
        continue;
      }
      if (row.state === 'drag') {
        row.left = Math.max(0, 1 - row.t / R.drag.time);
        let left = R.drag.rope,
          p = h,
          tr = footprints(c);
        for (let i = tr.length - 1; i >= 0 && left > 0; i--) {
          const q = tr[i],
            l = Math.sqrt(dist2(p, q));
          if (l >= left) {
            const k = left / l;
            p = { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k };
            left = 0;
          } else {
            left -= l;
            p = q;
          }
        }
        row.mx += (p.x - row.mx) * 0.35;
        row.mz += (p.z - row.mz) * 0.35;
        row.x = h.x;
        row.z = h.z;
        for (const o of c.grid.near(row.mx, row.mz, R.drag.r, [])) {
          if (o === e || o.hp <= 0 || o.flying || o.boss || o.slick || (o.hidden && !o.dusty) || g.hit.has(o.id) || g.hit.size >= R.drag.most) continue;
          if (o.dusty) settle(c, o, 'silk');
          g.hit.add(o.id);
          row.hits = g.hit.size;
          const om = c.mob.get(o);
          if (isSmall(o)) {
            down(c, o, om, R.drag.tangle);
            c.emit('tangle', { id: o.id, n: row.hits, x: o.x, z: o.z });
          } else {
            blow(c, o, R.drag.big, row.mx, row.mz);
            if (o.hp > 0) down(c, o, om, R.drag.trip);
          }
        }
        if (h.speed > 1) {
          g.ux = Math.sin(h.yaw);
          g.uz = Math.cos(h.yaw);
        }
        g.still = h.speed < 0.8 ? g.still + DT : 0;
        if (g.still > 0.12 && row.t > 0.4) {
          row.state = 'sling';
          row.t = 0;
          g.run = 0;
          g.flung = new Set();
          row.mx = h.x;
          row.mz = h.z;
          c.emit('threadSling', { id: e.id, n: row.hits, x: h.x, z: h.z, dx: g.ux, dz: g.uz });
        } else if (row.t >= R.drag.time || g.hit.size >= R.drag.most) {
          c.emit('threadEnd', { id: e.id, n: row.hits, x: row.mx, z: row.mz });
          (c.wild.own.spiderLog ??= []).push('drag' + row.hits);
          land(c, g, row.mx, row.mz);
        }
        continue;
      }
      if (row.state === 'sling') {
        const v = 15 * DT;
        row.mx += (g.ux ?? 0) * v;
        row.mz += (g.uz ?? 1) * v;
        g.run += v;
        for (const o of c.grid.near(row.mx, row.mz, R.sling.r, [])) {
          if (o === e || o.hp <= 0 || o.flying || o.slick || (o.hidden && !o.dusty) || g.flung.has(o.id)) continue;
          if (o.dusty) settle(c, o, 'silk');
          g.flung.add(o.id);
          const om = c.mob.get(o);
          if (!o.boss) pays(c, om, 1);
          blow(c, o, o.boss ? R.sling.boss : o.elite ? R.sling.share / 2 : R.sling.share, row.mx, row.mz);
          if (o.hp > 0) down(c, o, om, 1);
        }
        if (g.run >= R.sling.run) {
          c.emit('threadEnd', { id: e.id, n: row.hits, flung: g.flung.size, x: row.mx, z: row.mz });
          (c.wild.own.spiderLog ??= []).push('drag' + row.hits + 'sling' + g.flung.size);
          land(c, g, row.mx, row.mz);
        }
      }
    }
  },
  pace(c, e, m, route, n) {
    if (e.trick === 'slide' && m.w.slide <= c.tick) e.trick = null;
    if (e.trick === 'dizzy' && m.w.take <= c.tick) e.trick = null;
    return m.w.off || m.w.slide > c.tick ? 0 : n;
  },
  place(c, e, m) {
    const g = m.w.g;
    if (!g) {
      e.y = m.w.slide > c.tick ? rule(c, 'spider').high * (m.w.slide - c.tick) * DT / rule(c, 'spider').slide : 0;
      return;
    }
    if (!m.w.off) return;
    const r = g.row;
    e.x = r.state === 'drag' || r.state === 'sling' ? r.mx : r.x;
    e.z = r.state === 'drag' || r.state === 'sling' ? r.mz : r.z;
    e.y = r.state === 'hang' || r.state === 'warn' ? r.y : 0.5;
  },
  take(c, e, m) {
    return m.w.take > c.tick ? rule(c, 'spider').take : 1;
  },
};
