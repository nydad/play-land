// 6.0.0 호랑이 대장: it leaves the road for HIM, follows his footprints and leaps where he stood (data/v6/wild/tiger.js; ANIMALS.md section 5).
// Row (s.wild.tiger): { id, state 'road'|'sniff'|'crouch'|'leap'|'slide'|'lie'|'home'|'scared', t, x, z (the ring's middle), ring 0|1 (it follows him)|2 (it stays: step off now),
//   leaps, flat (small ones it has flattened), visit }. trick: the same words, null on the road.
// Events: tigerSmell, tigerGive (it gives up), tigerCrouch { id, x, z }, tigerLock, tigerLeap { id, x, z }, tigerCaught { id, amount, x, z } (it sits on his bag),
// tigerLand { id, n, caught, x, z, left }, tigerLie { id, n, time, x, z }, tigerUp, tigerScared { id, x, z } (곶감: the persimmon tree).
// The body below is the lead's first rough one: its rules and numbers are proven (tools/wild/run.mjs), its form is not. Whoever owns the thing rewrites it.
import { DT } from '../../data/constants.js';
import { visitingBoss } from '../enemies.js';
import { dist2, nearestOnRoute, position, sampleRoute, walkable } from '../world.js';
import { settle } from '../dust.js';
import { T, blow, down, isSmall, pays } from './common.js';
import { footprints, rows, rule } from './index.js';
import { tigerRam } from './tree.js';
function crush(c, w, e, r, R, soft = false) {
  for (const o of c.grid.near(e.x, e.z, r, [])) {
    if (o === e || o.hp <= 0 || o.flying || o.boss || o.slick || (o.hidden && !o.dusty && o.trick !== 'fake') || w.hit.has(o.id)) continue;
    if (o.dusty) settle(c, o, 'tiger');
    w.hit.add(o.id);
    w.n++;
    const m = c.mob.get(o);
    pays(c, m, R.down);
    if (!soft) blow(c, o, isSmall(o) ? R.flat : R.big, e.x, e.z);
    else w.n--;
    if (o.hp > 0) down(c, o, m, R.down);
  }
}
const ground = (w, e) => {
  e.x = w.x;
  e.z = w.z;
};
export const tiger = {
  born(c, e, m) {
    const R = rule(c, 'tiger'),
      row = { id: e.id, state: 'road', t: 0, x: 0, z: 0, ring: 0, leaps: 0, flat: 0, visit: visitingBoss(c, e.wave) };
    rows(c, 'tiger').push(row);
    if (row.visit) e.hp = e.maxHp *= R.visit.hp;
    m.w = { row, off: false, x: 0, z: 0, rest: 1, leaps: 0, hit: new Set(), n: 0, best: 0, open: 0, log: [] };
  },
  tick(c) {
    const R = rule(c, 'tiger'),
      h = c.s.hero,
      trail = footprints(c);
    for (const row of [...(c.s.wild.tiger ?? [])]) {
      const e = c.enemyById.get(row.id),
        m = e && c.mob.get(e),
        w = m?.w;
      if (!e || e.hp <= 0) {
        c.s.wild.tiger.splice(c.s.wild.tiger.indexOf(row), 1);
        continue;
      }
      c.wild.own.tigerLog = w;
      row.t += DT;
      if (e.staggerT > 0 || e.frozen) {
        if (row.state !== 'road' && row.state !== 'lie') {
          home(c, w, e, m, R);
        }
        continue;
      }
      const far = Math.sqrt(dist2(e, h)),
        bar = Math.min(3, Math.floor(4 * (1 - e.hp / e.maxHp)));
      if (row.state === 'road') {
        w.rest = Math.max(0, w.rest - DT);
        if (w.rest > 0 || far > R.smell || h.speed === undefined) continue;
        let best = Infinity;
        w.i = trail.length - 1;
        trail.forEach((p, i) => {
          const q = dist2(p, e);
          if (q < best && c.s.t - p.t < 8) {
            best = q;
            w.i = i;
          }
        });
        w.off = true;
        w.x = e.x;
        w.z = e.z;
        w.from = e.d;
        row.state = 'sniff';
        row.t = 0;
        e.trick = 'sniff';
        c.emit('tigerSmell', { id: e.id, x: e.x, z: e.z });
        continue;
      }
      if (row.state === 'sniff') {
        const p = trail[Math.min(w.i, trail.length - 1)] ?? h,
          dx = p.x - w.x,
          dz = p.z - w.z,
          l = Math.hypot(dx, dz),
          v = R.sniff[Math.min(3, bar)] * DT;
        if (l <= v) {
          w.x = p.x;
          w.z = p.z;
          if (w.i < trail.length - 1) w.i++;
        } else {
          w.x += (dx / l) * v;
          w.z += (dz / l) * v;
          w.yaw = Math.atan2(dx, dz);
        }
        ground(w, e);
        if (trail.length >= 90 && w.i > 0 && c.tick % 3 === 0) {
          /* the trail shifts under it */ let b = Infinity;
          trail.forEach((q, i) => {
            const d = dist2(q, e);
            if (d < b) {
              b = d;
              w.i = Math.max(w.i - 1, i);
            }
          });
        }
        if (far < R.near) {
          row.state = 'crouch';
          row.t = 0;
          e.trick = 'crouch';
          row.x = h.x;
          row.z = h.z;
          row.ring = 1;
          c.emit('tigerCrouch', { id: e.id, x: h.x, z: h.z });
        } else if (row.t > R.give || far > R.far) {
          c.emit('tigerGive', { id: e.id, x: e.x, z: e.z });
          home(c, w, e, m, R);
        }
        continue;
      }
      if (row.state === 'crouch') {
        if (row.t < R.follow) {
          row.x = h.x;
          row.z = h.z;
        } else if (row.ring === 1) {
          row.ring = 2;
          c.emit('tigerLock', { id: e.id, x: row.x, z: row.z });
        }
        w.yaw = Math.atan2(row.x - w.x, row.z - w.z);
        if (row.t >= R.follow + R.lock) {
          row.state = 'leap';
          row.t = 0;
          w.sx = w.x;
          w.sz = w.z;
          e.trick = 'leap';
          c.emit('tigerLeap', { id: e.id, x: row.x, z: row.z });
        }
        continue;
      }
      if (row.state === 'leap') {
        const k = Math.min(1, row.t / R.leap);
        w.x = w.sx + (row.x - w.sx) * k;
        w.z = w.sz + (row.z - w.sz) * k;
        w.y = 2.2 * Math.sin(Math.PI * k);
        ground(w, e);
        if (k < 1) continue;
        w.y = 0;
        row.ring = 0;
        row.leaps = ++w.leaps;
        w.hit.clear();
        w.n = 0;
        const l = Math.hypot(row.x - w.sx, row.z - w.sz) || 1;
        w.ux = (row.x - w.sx) / l;
        w.uz = (row.z - w.sz) / l;
        const caught = dist2(h, e) < R.hero ** 2;
        w.caught = caught;
        crush(c, w, e, R.ring, R, caught);
        w.pool = c.s.pools.some(p => dist2(p, e) <= p.r ** 2);
        w.slid = 0;
        for (const t of c.s.towers) if (dist2(t, e) < R.tower.r ** 2) t.stunned = Math.max(t.stunned ?? 0, R.tower.stun);
        if (caught) {
          const toll = Math.round(c.s.money * R.toll);
          c.s.money -= toll;
          c.emit('tigerCaught', { id: e.id, amount: toll, x: e.x, z: e.z });
        }
        row.state = 'slide';
        row.t = 0;
        e.trick = 'slide';
        if (tigerRam(c, w.x, w.z, R.scared.near)) w.scared = true;
        c.emit('tigerLand', { id: e.id, n: w.n, caught, x: e.x, z: e.z, left: c.s.enemies.filter(o => isSmall(o)).length });
        continue;
      }
      if (row.state === 'slide') {
        const max = w.caught || w.pool ? 0 : R.slide,
          v = 9 * DT * (1 - (0.7 * w.slid) / (max || 1)),
          nx = w.x + w.ux * v,
          nz = w.z + w.uz * v;
        if (w.slid < max && walkable(c, nx, nz)) {
          w.x = nx;
          w.z = nz;
          w.slid += v;
          ground(w, e);
          crush(c, w, e, 1.5, R);
          continue;
        }
        row.flat += w.n;
        if (w.scared) {
          w.scared = false;
          const at = nearestOnRoute(m.route, e.x, e.z);
          w.run = { d: at.at, to: Math.max(0, at.at - R.scared.back) };
          w.hit.clear();
          w.n = 0;
          row.state = 'scared';
          row.t = 0;
          e.trick = 'scared';
          c.emit('tigerScared', { id: e.id, x: e.x, z: e.z });
          blow(c, e, R.scared.hp, e.x, e.z);
          continue;
        }
        w.best = Math.max(w.best, w.n);
        w.log.push((w.caught ? 'C' : '') + w.n);
        row.state = 'lie';
        row.t = 0;
        e.trick = 'lie';
        w.lie = w.caught ? R.eat : w.pool ? R.stuck : R.lie;
        c.emit('tigerLie', { id: e.id, n: w.n, time: w.lie, x: e.x, z: e.z });
        continue;
      }
      if (row.state === 'lie') {
        if (row.t >= w.lie) {
          c.emit('tigerUp', { id: e.id, x: e.x, z: e.z });
          home(c, w, e, m, R);
        }
        continue;
      }
      if (row.state === 'scared') {
        w.run.d = Math.max(w.run.to, w.run.d - R.scared.v * DT);
        const o = sampleRoute(m.route, w.run.d, (w.o ??= {}));
        w.x += (o.x - w.x) * 0.25;
        w.z += (o.z - w.z) * 0.25;
        w.yaw = o.yaw + Math.PI;
        ground(w, e);
        crush(c, w, e, R.scared.r, R);
        if (w.run.d > w.run.to) continue;
        row.flat += w.n;
        w.off = false;
        w.y = 0;
        row.state = 'road';
        e.d = w.run.to;
        e.trick = null;
        w.rest = R.rest;
        position(e, m.route, m);
        continue;
      }
      if (row.state === 'home') {
        const dx = w.to.x - w.x,
          dz = w.to.z - w.z,
          l = Math.hypot(dx, dz),
          v = 3.4 * DT;
        w.yaw = Math.atan2(dx, dz);
        if (l <= v) {
          w.off = false;
          row.state = 'road';
          e.d = w.to.d;
          e.trick = null;
          w.rest = R.rest;
          position(e, m.route, m);
        } else {
          w.x += (dx / l) * v;
          w.z += (dz / l) * v;
          ground(w, e);
        }
      }
    }
  },
  pace(c, e, m, route, n) {
    return m.w.off ? 0 : n;
  },
  place(c, e, m) {
    const w = m.w;
    if (!w.off) return;
    e.x = w.x;
    e.z = w.z;
    e.y = w.y ?? 0;
    if (w.yaw !== undefined) e.yaw = w.yaw;
  },
  take(c, e, m) {
    const R = rule(c, 'tiger');
    return m.w.row.state === 'lie' || m.w.row.state === 'slide' ? R.open : R.hide;
  },
};
function home(c, w, e, m, R) {
  const back = R.back[Math.min(w.leaps, R.back.length - 1)],
    at = nearestOnRoute(m.route, e.x, e.z),
    d = Math.min(w.from + R.ahead, Math.max(w.from - back, at.at, 0));
  const o = {};
  sampleRoute(m.route, d, o);
  w.to = { x: o.x, z: o.z, d };
  w.row.state = 'home';
  w.row.ring = 0;
  w.row.t = 0;
  w.y = 0;
  e.trick = 'home';
}
