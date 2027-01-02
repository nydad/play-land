// 6.0.0 판자 든 들쥐 떼: two files behind boards taller than they are; push the last one and the whole file goes over (data/v6/wild/plank.js; ANIMALS.md section 2).
// Row (s.wild.plank): { id (the horde's), pathId, n (files still behind a board), of, chain (bodies over in the running chain), dir 1|-1, best, x, z, yaw (the first one),
//   back: { x, z, yaw } (the last one) }. trick: 'plank' (behind its board), 'under' (pushed from in front: it lies under its board), 'brace' (up again, braced against
// that), 'bare' (pushed from behind: its board is gone, it lies or runs bare), null. Events: plankPush { id, dir, by: 'hero'|'log'|'ball', x, z }, plankFall { id, body, k, dir, x, z }
// one a body, plankEnd { id, n, dir, felled, x, z }, plankBrace { id, x, z } (he ran against a braced front: nothing).
// The body below is the lead's first rough one: its rules and numbers are proven (tools/wild/run.mjs), its form is not. Whoever owns the thing rewrites it.
import { DT } from '../../data/constants.js';
import { dist2 } from '../world.js';
import { T, blow, down, pays } from './common.js';
import { rows, rule } from './index.js';
const say = (g, k, n = 1) => {
  g.log[k] = (g.log[k] ?? 0) + n;
};
const up = e => e.hp > 0 && !e.stunned && !e.frozen && !e.dusty;
function begin(c, g, e, dir, by) {
  g.fall = { dir, at: e.d, next: c.tick, n: 0, last: null };
  g.row.chain = 0;
  g.row.dir = dir;
  c.emit('plankPush', { id: g.row.id, dir, by, x: e.x, z: e.z });
}
// A ball that rolls into a board starts the chain the way it rolls (ball.js): a braced front is no match for it.
export function ballPush(c, e, dir) {
  const g = c.mob.get(e)?.w?.g;
  if (g && !g.fall && up(e) && (e.trick === 'plank' || e.trick === 'brace')) begin(c, g, e, dir, 'ball');
}
export const plank = {
  join(c, e, m, h) {
    const all = (rows(c, 'plank'), (c.wild.own.plank ??= {}));
    let g = all[h.id];
    if (!g) {
      const row = { id: h.id, pathId: h.pathId, n: 0, of: h.count, chain: 0, dir: 0, best: 0, x: e.x, z: e.z, yaw: 0, back: { x: e.x, z: e.z } };
      rows(c, 'plank').push(row);
      g = all[h.id] = { row, h, route: m.route, list: [], d: 0, fall: null, log: {} };
    }
    g.list.push(e);
    m.w = { g, rank: g.list.length - 1, side: g.list.length % 2 ? 1 : -1, bare: false, brace: 0, open: 0, under: 0 };
    e.trick = 'plank';
  },
  tick(c) {
    const R = rule(c, 'plank'),
      h = c.s.hero;
    for (const g of Object.values(c.wild.own.plank ?? {})) {
      g.list = g.list.filter(e => e.hp > 0);
      if (!g.list.length) {
        const l = c.s.wild.plank,
          i = l.indexOf(g.row);
        if (i >= 0 && g.h.spawned >= g.h.count) l.splice(i, 1);
        continue;
      }
      const files = g.list.filter(e => !c.mob.get(e).w.bare);
      if (c.tick % 15 === 0) {
        files.sort((a, b) => b.d - a.d || a.id - b.id);
        files.forEach((e, i) => {
          const w = c.mob.get(e).w;
          w.rank = i;
        });
      }
      for (const e of g.list) {
        const w = c.mob.get(e).w;
        if (e.trick === 'bare' && !e.stunned) e.trick = null;
        if (e.trick === 'under' && !e.stunned) {
          e.trick = 'brace';
          w.brace = c.tick + T(R.brace);
        }
        if (e.trick === 'brace' && c.tick >= w.brace) e.trick = 'plank';
      }
      g.row.n = files.length;
      if (!files.length) continue;
      let front = files[0],
        last = files[0];
      for (const e of files) {
        if (e.d > front.d) front = e;
        if (e.d < last.d) last = e;
      }
      g.row.x = front.x;
      g.row.z = front.z;
      g.row.yaw = front.yaw;
      g.row.back.x = last.x;
      g.row.back.z = last.z;
      g.row.back.yaw = last.yaw;
      if (front.dusty) g.d = front.d;
      else if (up(front) && c.mob.get(front).held !== 1) g.d = Math.min(front.d + 0.4, Math.max(g.d, front.d) + DT * (g.nominal ?? 1.4) * R.pace);
      else g.d = front.d;
      if (!g.fall && h.speed >= R.push.v)
        for (const e of files) {
          const w = c.mob.get(e).w;
          if (!up(e) || dist2(e, h) > R.push.r ** 2) continue;
          const dir = Math.sin(h.yaw) * Math.sin(e.yaw) + Math.cos(h.yaw) * Math.cos(e.yaw) >= 0 ? 1 : -1;
          if (dir < 0 && w.brace > c.tick) {
            if (c.tick - (g.told ?? -99) > 30) {
              g.told = c.tick;
              c.emit('plankBrace', { id: g.row.id, x: e.x, z: e.z });
            }
            continue;
          }
          begin(c, g, e, dir, 'hero');
          break;
        }
      const f = g.fall;
      if (!f) continue;
      while (f.next <= c.tick) {
        let best = null,
          bd = Infinity;
        for (const e of files) {
          if (e.hp <= 0 || c.mob.get(e).w.fell === f) continue;
          const q = (e.d - f.at) * f.dir;
          if (q >= -0.35 && q < bd) {
            bd = q;
            best = e;
          }
        }
        if (!best || bd > R.next) {
          say(g, f.dir > 0 ? 'fwd' : 'back', f.n);
          (g.runs ??= []).push(f.dir * f.n);
          g.row.best = Math.max(g.row.best, f.n);
          c.emit('plankEnd', { id: g.row.id, n: f.n, dir: f.dir, felled: f.felled ?? 0, x: f.last?.x ?? 0, z: f.last?.z ?? 0 });
          g.fall = null;
          break;
        }
        const m = c.mob.get(best),
          w = m.w;
        w.fell = f;
        f.n++;
        f.at = best.d;
        f.last = best;
        f.next += T(R.step);
        g.row.chain = f.n;
        c.emit('plankFall', { id: g.row.id, body: best.id, k: f.n, dir: f.dir, x: best.x, z: best.z });
        if (f.dir > 0) {
          w.bare = true;
          best.trick = 'bare';
          w.open = c.tick + T(R.down);
          pays(c, m, R.down);
          blow(c, best, Math.min(R.chain.most, R.chain.base + R.chain.more * f.n) / R.open2, best.x - Math.sin(best.yaw), best.z - Math.cos(best.yaw));
          if (best.hp > 0) down(c, best, m, R.down);
          else f.felled = (f.felled ?? 0) + 1;
        } else {
          best.trick = 'under';
          down(c, best, m, R.down);
        }
      }
    }
  },
  pace(c, e, m, route, n) {
    const w = m.w,
      g = w.g,
      R = rule(c, 'plank');
    if (e.dusty || w.bare || m.holdRun > c.tick) return n;
    g.nominal = n;
    const want = g.d - R.gap * (w.rank >> 1);
    return Math.max(0, Math.min(n * 1.8, (want - e.d) / DT));
  },
  place(c, e, m) {
    if (e.dusty || m.w.bare) return;
    const s = (m.w.rank % 2 ? 1 : -1) * 0.5;
    e.x += s * Math.cos(e.yaw);
    e.z -= s * Math.sin(e.yaw);
  },
  take(c, e, m, p) {
    const w = m.w,
      R = rule(c, 'plank');
    if (w.open > c.tick) return R.open2;
    if (w.bare || e.dusty || p.by === 'dot' || p.by === 'fire') return 1;
    if (e.trick === 'under') return R.guard;
    const t = c.towerById.get(p.owner) ?? (p.owner === 'hero' ? c.s.hero : null);
    if (!t) return 1;
    const dx = t.x - e.x,
      dz = t.z - e.z,
      n = Math.hypot(dx, dz) || 1,
      fr = (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / n;
    const k = fr > R.front;
    say(w.g, k ? 'front' : 'side');
    return k ? R.guard : 1;
  },
  log(c, log) {
    for (const g of Object.values(c.wild.own.plank ?? {}))
      if (!g.fall)
        for (const e of g.list)
          if (up(e) && !c.mob.get(e).w.bare && dist2(e, log) < 1.2) {
            begin(c, g, e, log.dir, 'log');
            break;
          }
  },
  lost() {},
};
