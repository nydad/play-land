// 6.0.0 흉내쟁이 여우: a tower too many, with a tail; it shoots whatever is nearest (data/v6/wild/fox.js; ANIMALS.md section 4). The species is mimicFox.
// Row (s.wild.fox): { id, pathId, x, z, yaw, state 'road'|'hop'|'fake'|'dizzy', t, left 1..0 (until it is bored), copy: { type, level, branch, stars, id } (the tower it copies),
//   shots, shot: { x, z, t, tower }, hit (animals it has shot) }. trick: 'fake', 'dizzy', 'run', null.
// Events: foxFake { id, x, z, copy, level }, foxShot { id, type, tower (true: at one of his), x, z, fx, fz }, foxOut { id, why: 'pop'|'bored', x, z, hit }.
// The body below is the lead's first rough one: its rules and numbers are proven (tools/wild/run.mjs), its form is not. Whoever owns the thing rewrites it.
import { DT } from '../../data/constants.js';
import { dist2, nearestOnRoute, position, sampleRoute } from '../world.js';
import { payload, hit } from '../combat.js';
import { T, blow, down, isSmall } from './common.js';
import { rows, rule } from './index.js';
const FIGHT = new Set(['cannon', 'sling', 'shroom', 'hive', 'dandelion', 'mirror', 'trap', 'fountain']);
function seat(c, route) {
  const R = rule(c, 'fox');
  let best = null,
    top = -1;
  for (let d = R.from * route.length; d <= R.to * route.length; d += 1)
    for (const s of [1, -1]) {
      const o = sampleRoute(route, d, {}),
        x = o.x + s * R.side * Math.cos(o.yaw),
        z = o.z - s * R.side * Math.sin(o.yaw);
      let ok = true;
      for (const p of c.s.plots) if ((p.x - x) ** 2 + (p.z - z) ** 2 < R.site ** 2 || (p.padX - x) ** 2 + (p.padZ - z) ** 2 < 1) ok = false;
      for (const id of c.s.openPaths) {
        const r = c.paths.get(id);
        if (!r.air && nearestOnRoute(r, x, z).dist < 1.5) ok = false;
      }
      if (!ok) continue;
      let n = 0;
      for (const t of c.s.towers) {
        const q = dist2(t, { x, z });
        if (q < 36) n += 6 - Math.sqrt(q);
      }
      if (n > top) {
        top = n;
        best = { d, x, z, yaw: o.yaw };
      }
    }
  return best;
}
export const fox = {
  born(c, e, m) {
    const s = seat(c, m.route),
      row = { id: e.id, pathId: e.pathId, x: 0, z: 0, yaw: 0, state: 'road', t: 0, left: 1, copy: null, shot: null, shots: 0, hit: 0 };
    rows(c, 'fox').push(row);
    m.w = { row, seat: s, cd: 0, take: 0, off: false, log: { tower: 0, animals: 0, kills: 0 } };
  },
  tick(c) {
    const R = rule(c, 'fox'),
      h = c.s.hero;
    for (const row of [...(c.s.wild.fox ?? [])]) {
      const e = c.enemyById.get(row.id),
        m = e && c.mob.get(e),
        w = m?.w,
        out = () => c.s.wild.fox.splice(c.s.wild.fox.indexOf(row), 1);
      if (!e || e.hp <= 0) {
        out();
        continue;
      }
      row.t += DT;
      c.wild.own.foxLog = w.log;
      if (row.state === 'road') {
        if (w.seat && e.d >= w.seat.d - 0.5) {
          row.state = 'hop';
          row.t = 0;
          w.off = true;
          w.fx = e.x;
          w.fz = e.z;
        }
        continue;
      }
      if (row.state === 'hop') {
        const k = Math.min(1, row.t / R.hop);
        w.x = w.fx + (w.seat.x - w.fx) * k;
        w.z = w.fz + (w.seat.z - w.fz) * k;
        w.y = 1.4 * Math.sin(Math.PI * k);
        if (k >= 1) {
          let best = null,
            top = -1;
          for (const t of c.s.towers)
            if (FIGHT.has(t.type)) {
              const v = t.level * 10 + t.starUps.length * 3 - Math.sqrt(dist2(t, e)) * 0.5;
              if (v > top) {
                top = v;
                best = t;
              }
            }
          row.copy = best
            ? { type: best.type, level: best.level, branch: best.branch, stars: best.starUps.length, id: best.id }
            : { type: 'sling', level: 1, branch: null, stars: 0, id: null };
          row.state = 'fake';
          row.t = 0;
          row.x = w.seat.x;
          row.z = w.seat.z;
          row.yaw = w.seat.yaw;
          e.hidden = true;
          e.trick = 'fake';
          w.cd = R.settle;
          c.emit('foxFake', { id: e.id, x: row.x, z: row.z, copy: row.copy.type, level: row.copy.level });
        }
        continue;
      }
      if (row.state !== 'fake') {
        if (w.take <= c.tick) {
          e.trick = null;
          out();
        }
        continue;
      }
      row.left = 1 - row.t / R.stay;
      const leave = why => {
        e.hidden = false;
        e.trick = why === 'pop' ? 'dizzy' : 'run';
        e.d = w.seat.d;
        w.off = false;
        position(e, m.route, m);
        c.emit('foxOut', { id: e.id, why, x: row.x, z: row.z, hit: row.hit });
      };
      if (h.speed >= R.bump.v && row.t > 0.3 && dist2(h, row) < R.bump.r ** 2) {
        for (const o of c.grid.near(row.x, row.z, R.smoke.r, []))
          if (o !== e && o.hp > 0 && !o.boss && !o.flying && !o.hidden) {
            const om = c.mob.get(o);
            if (!om.firm) o.d = Math.max(0, o.d - R.smoke.back);
            down(c, o, om, R.smoke.down);
          }
        leave('pop');
        down(c, e, m, R.dizzy);
        w.take = c.tick + T(R.dizzy);
        row.state = 'dizzy';
        continue;
      }
      if (row.t >= R.stay) {
        leave('bored');
        out();
        continue;
      }
      if ((w.cd -= DT) > 0) continue;
      w.cd = R.every;
      let best = null,
        near = R.reach ** 2,
        tower = false;
      for (const o of c.grid.near(row.x, row.z, R.reach, []))
        if (o !== e && o.hp > 0 && !o.flying && !o.slick && (!o.hidden || o.dusty)) {
          const q = dist2(o, row);
          if (q < near) {
            near = q;
            best = o;
          }
        }
      for (const t of c.s.towers) {
        const q = dist2(t, row);
        if (!(t.stunned > 0.3) && !t.disabled && q < near) {
          near = q;
          best = t;
          tower = true;
        }
      }
      if (!best) continue;
      row.shots++;
      row.shot = { x: best.x, z: best.z, t: c.s.t, tower };
      c.emit('foxShot', { id: e.id, type: row.copy.type, tower, x: best.x, z: best.z, fx: row.x, fz: row.z });
      if (tower) {
        w.log.tower++;
        best.stunned = Math.max(best.stunned ?? 0, R.knock);
        continue;
      }
      w.log.animals++;
      const list = c.grid
        .near(best.x, best.z, R.splash, [])
        .filter(o => o !== e && o.hp > 0 && !o.flying)
        .sort((a, b) => dist2(a, best) - dist2(b, best))
        .slice(0, R.most);
      for (const o of list) {
        const om = c.mob.get(o);
        if (!o.boss) {
          om.held = 2;
          om.holdPaid = Math.max(om.holdPaid ?? 0, c.tick + 90);
        }
        blow(c, o, o.boss ? R.boss : isSmall(o) ? R.small : R.other, best.x, best.z);
        row.hit++;
        if (o.hp <= 0) w.log.kills++;
      }
    }
  },
  pace(c, e, m, route, n) {
    return m.w.off ? 0 : n;
  },
  place(c, e, m) {
    const w = m.w;
    if (!w.off) return;
    if (w.row.state === 'fake') {
      e.x = w.row.x;
      e.z = w.row.z;
      e.y = 0;
    } else {
      e.x = w.x ?? e.x;
      e.z = w.z ?? e.z;
      e.y = w.y ?? 0;
    }
  },
  take(c, e, m) {
    return m.w.take > c.tick ? rule(c, 'fox').take : m.w.row.state === 'road' || m.w.row.state === 'hop' ? rule(c, 'fox').guard : 1;
  },
};
