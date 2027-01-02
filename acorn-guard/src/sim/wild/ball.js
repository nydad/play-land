// 6.0.0 호박 멘 개미 떼: a ball on sixteen heads, kicked back through the crowd behind it (data/v6/wild/ball.js; ANIMALS.md section 1).
// Row (s.wild.ball): { id (the horde's), pathId, skin 'pumpkin'|'snow'|'melon', d, x, z, yaw, r, state 'carried'|'lying'|'wobble'|'roll', crew (hands on it now), of,
//   rolled (metres, for its turning), v (signed m/s along the road), kicks, hits (bodies this roll), great, lift 0..1 (how far they have their hands under it) }.
// trick: 'carry' (a carrier), null. Events: ballDrop { id, skin, x, z, by: 'crew'|'topple'|'pot'|'log' }, ballLift { id, x, z, time } (it wobbles: the great kick's
// moment), ballUp, ballKick { id, skin, great, up, x, z }, ballBounce (off his own door), ballStop { id, n, x, z }, ballBurst { id, skin, x, z }, ballRam { id, skin, x, z, time }
// (the door stands open so long), ballRot (nobody came back for it).
// The body below is the lead's first rough one: its rules and numbers are proven (tools/wild/run.mjs), its form is not. Whoever owns the thing rewrites it.
import { DT } from '../../data/constants.js';
import { dist2, mix, nearestOnRoute, sampleRoute, newId } from '../world.js';
import { settle } from '../dust.js';
import { drop } from '../economy.js';
import { T, blow, down, pays } from './common.js';
import { openDoor, rows, rule } from './index.js';
import { ballPush } from './plank.js';
const standing = e => e && e.hp > 0 && !e.stunned && !e.frozen;
const spot = (g, at) => {
  const o = sampleRoute(g.route, at, g.o);
  g.d = at;
  g.row.d = at;
  g.row.x = o.x;
  g.row.z = o.z;
  g.row.yaw = o.yaw;
};
function make(c, e, m, h) {
  const R = rule(c, 'ball'),
    row = {
      id: h.id,
      pathId: h.pathId,
      skin: h.skin ?? 'pumpkin',
      d: 0,
      x: e.x,
      z: e.z,
      yaw: 0,
      r: R.r,
      state: 'carried',
      crew: 0,
      of: R.crew,
      rolled: 0,
      v: 0,
      kicks: 0,
      hits: 0,
      great: false,
      lift: 0,
    };
  const g = {
    row,
    h,
    route: m.route,
    o: {},
    d: 0,
    places: Array(R.crew).fill(null),
    list: [],
    relay: 0,
    lie: 0,
    hands: 0,
    left: 0,
    struck: new Set(),
    formed: false,
    log: {},
  };
  rows(c, 'ball').push(row);
  (c.wild.own.ball ??= {})[h.id] = g;
  return g;
}
const say = (g, k, n = 1) => {
  g.log[k] = (g.log[k] ?? 0) + n;
};
const free = (g, e) => {
  const i = g.places.indexOf(e);
  if (i >= 0) g.places[i] = null;
};
function fall(c, g, by) {
  const R = rule(c, 'ball'),
    row = g.row;
  row.state = 'lying';
  g.lie = 0;
  g.hands = 0;
  row.v = 0;
  row.lift = 0;
  for (const e of g.places)
    if (e) {
      e.trick = null;
    }
  g.places.fill(null);
  row.crew = 0;
  say(g, 'drop');
  g.at ??= +(g.d / g.route.length).toFixed(2);
  c.emit('ballDrop', { id: row.id, skin: row.skin, x: row.x, z: row.z, by });
}
function gone(c, g, why) {
  g.row.state = 'gone';
  for (const e of g.list)
    if (e.hp > 0) {
      e.trick = null;
    }
  say(g, why);
  const list = c.s.wild.ball;
  list.splice(list.indexOf(g.row), 1);
}
function kick(c, g, along) {
  const R = rule(c, 'ball'),
    row = g.row,
    great = row.state === 'wobble',
    K = great ? R.great : R.roll;
  if (great) {
    for (const e of g.places)
      if (e) {
        e.trick = null;
        down(c, e, c.mob.get(e), K.down);
      }
    g.places.fill(null);
  }
  row.state = 'roll';
  row.great = great;
  row.v = K.v * (along >= 0 ? 1 : -1);
  g.left = K.run * (row.skin === 'snow' ? 1.15 : 1);
  row.kicks++;
  row.hits = 0;
  g.struck.clear();
  say(g, great ? 'great' : 'kick');
  c.emit('ballKick', { id: row.id, skin: row.skin, great, up: row.v < 0, x: row.x, z: row.z });
}
function roll(c, g) {
  const R = rule(c, 'ball'),
    row = g.row,
    K = row.great ? R.great : R.roll,
    full = K.run,
    step = Math.min(g.left, Math.abs(row.v) * Math.min(1, 0.35 + g.left / full) * DT);
  g.left -= step;
  row.rolled += step;
  if (row.skin === 'snow') row.r = Math.min(R.r * 1.5, row.r + 0.012 * step);
  let at = g.d + Math.sign(row.v) * step;
  if (at >= g.route.length - 1) {
    at = g.route.length - 1;
    row.v = -Math.abs(row.v);
    g.left = Math.min(R.back.run, Math.max(g.left, R.back.near));
    g.struck.clear();
    say(g, 'bounce');
    c.emit('ballBounce', { id: row.id, x: row.x, z: row.z });
  }
  spot(g, Math.max(0.5, at));
  const wide = (K.hit * row.r) / R.r;
  for (const e of c.grid.near(row.x, row.z, wide, [])) {
    if (g.struck.size >= K.most) break;
    if (e.hp <= 0 || e.flying || e.airborne || e.slick || g.struck.has(e.id) || (e.hidden && !e.dusty)) continue;
    if (e.dusty) settle(c, e, 'ball');
    g.struck.add(e.id);
    const m = c.mob.get(e);
    if (m.wild === 'plank') ballPush(c, e, Math.sign(row.v));
    if (!e.boss) pays(c, m, K.down);
    blow(c, e, e.boss ? K.boss : e.elite ? K.elite : K.share, row.x, row.z);
    if (e.hp > 0) down(c, e, m, K.down);
    else say(g, 'dead');
    say(g, 'hit');
    row.hits = g.struck.size;
  }
  if (g.left <= 1e-6 || g.d <= 0.5) {
    c.emit('ballStop', { id: row.id, n: row.hits, x: row.x, z: row.z });
    (g.runs ??= []).push((row.great ? 'G' : '') + row.hits);
    if (row.kicks >= R.kicks) {
      burst(c, g);
      return;
    }
    row.state = 'lying';
    g.lie = g.hands = 0;
    row.v = 0;
  }
}
function burst(c, g) {
  const row = g.row;
  c.emit('ballBurst', { id: row.id, skin: row.skin, x: row.x, z: row.z });
  if (row.skin === 'snow')
    for (const e of c.grid.near(row.x, row.z, 3, [])) {
      if (e.hp > 0 && !e.flying && !e.slick) {
        blow(c, e, e.boss ? 0.03 : 0.4, row.x, row.z);
        if (e.hp > 0) down(c, e, c.mob.get(e), 1.2);
      }
    }
  else if (row.skin === 'melon') c.s.pools.push({ id: newId(c), x: row.x, z: row.z, r: 2.2, t: 4, dur: 4 });
  else drop(c, row.x, row.z, 12 + 4 * c.s.chapter, 0);
  gone(c, g, 'burst');
}
export const ball = {
  join(c, e, m, h) {
    const g = c.wild?.own.ball?.[h.id] ?? make(c, e, m, h);
    g.list.push(e);
    m.w = { g, k: g.list.length - 1, rank: 0 };
    if (g.row.state === 'carried' && !g.formed) {
      const i = g.places.indexOf(null);
      if (i >= 0) {
        g.places[i] = e;
        e.trick = 'carry';
      }
    }
  },
  tick(c) {
    const R = rule(c, 'ball'),
      h = c.s.hero;
    for (const g of Object.values(c.wild.own.ball ?? {})) {
      const row = g.row;
      if (row.state === 'gone') continue;
      if (g.h.spawned >= Math.min(g.h.count, R.crew)) g.formed = true;
      // The ones behind, in the order they walk in, four times a second.
      if (c.tick % 15 === 0) {
        g.list = g.list.filter(e => e.hp > 0);
        const back = g.list.filter(e => e.trick !== 'carry').sort((a, b) => b.d - a.d || a.id - b.id);
        back.forEach((e, i) => {
          c.mob.get(e).w.rank = i;
        });
        g.back = back;
      }
      if (row.state === 'carried') {
        for (let i = 0; i < g.places.length; i++) if (g.places[i] && g.places[i].hp <= 0) g.places[i] = null;
        const up = g.places.filter(standing),
          dusty = g.places.some(e => e?.dusty);
        row.crew = up.length;
        if (!up.length && !g.formed) continue;
        if (dusty || !g.formed) {
          const all = g.places
            .filter(Boolean)
            .map(e => e.d)
            .sort((a, b) => a - b);
          spot(g, Math.max(g.d, all[all.length >> 1] ?? 0));
          continue;
        }
        if (g.places.length - up.length >= Math.min(R.drop + R.more * (g.log.up ?? 0), R.most)) {
          fall(c, g, g.places.some(e => e?.stunned) ? 'topple' : 'crew');
          continue;
        }
        g.relay += DT;
        if (g.relay >= R.relay) {
          const i = g.places.findIndex(e => !e);
          if (i < 0) g.relay = R.relay;
          else {
            let best = null;
            for (const e of g.back ?? [])
              if (standing(e) && !e.dusty && e.trick !== 'carry' && g.d - e.d < R.reach && Math.abs(c.mob.get(e).held ?? 0) !== 1) {
                best = e;
                break;
              }
            if (best) {
              g.relay = 0;
              g.places[i] = best;
              best.trick = 'carry';
              say(g, 'relay');
            }
          }
        }
        // Held: it waits on their shoulders.
        const stuck = g.places.some(e => e && c.mob.get(e).held === 1);
        if (!stuck) spot(g, Math.min(g.route.length, g.d + DT * (g.nominal ?? 1.5) * R.pace * (R.tired + ((1 - R.tired) * up.length) / R.crew)));
        else say(g, 'heldT', DT);
        if (g.d >= g.route.length - 0.8) {
          openDoor(c, R.ram);
          c.emit('ballRam', { id: row.id, skin: row.skin, x: row.x, z: row.z, time: R.ram });
          gone(c, g, 'ram');
        }
      } else if (row.state === 'roll') roll(c, g);
      else {
        // Lying, or wobbling on their shoulders.
        g.lie += DT;
        const o = g.o,
          along = Math.sin(h.yaw) * Math.sin(row.yaw) + Math.cos(h.yaw) * Math.cos(row.yaw);
        if (h.speed >= R.kick.v && dist2(h, row) < R.kick.r ** 2) {
          kick(c, g, along);
          continue;
        }
        if (row.state === 'lying') {
          const by = g.list.filter(e => standing(e) && !e.dusty && dist2(e, row) < R.hands ** 2);
          g.hands = by.length >= R.lift ? g.hands + DT : 0;
          row.lift = Math.min(1, g.hands / R.wait);
          if (by.length) g.alone = 0;
          else if ((g.alone = (g.alone ?? 0) + DT) > R.rot) {
            c.emit('ballRot', { id: row.id, x: row.x, z: row.z });
            gone(c, g, 'rot');
            continue;
          }
          if (g.hands >= R.wait) {
            row.state = 'wobble';
            g.wob = 0;
            by.slice(0, R.crew).forEach((e, i) => {
              g.places[i] = e;
              e.trick = 'carry';
            });
            say(g, 'wobble');
            c.emit('ballLift', { id: row.id, x: row.x, z: row.z, time: R.wobble });
          }
        } else if ((g.wob += DT) >= R.wobble) {
          row.state = 'carried';
          row.lift = 0;
          say(g, 'up');
          c.emit('ballUp', { id: row.id, x: row.x, z: row.z });
        }
      }
    }
  },
  pace(c, e, m, route, n) {
    const { g } = m.w,
      R = rule(c, 'ball'),
      row = g.row;
    if (e.dusty) return n;
    if (m.holdRun > c.tick || row.state === 'gone') return n;
    g.nominal = n;
    if (e.trick === 'carry') {
      const i = g.places.indexOf(e),
        want = g.d + 0.85 * Math.cos(((i + 0.5) / R.crew) * Math.PI * 2);
      return Math.max(0, Math.min(n * 2.5, (want - e.d) / DT));
    }
    if (e.d > g.d) return n;
    // (A ball on its way up pushes nobody forward: who is behind it stands and stares.)
    const want = g.d - R.behind - R.each * m.w.rank;
    return Math.max(0, Math.min(n * 1.8, (want - e.d) / DT));
  },
  place(c, e, m) {
    const { g } = m.w;
    if (e.trick !== 'carry') return;
    const i = g.places.indexOf(e),
      a = ((i + 0.5) / g.places.length) * Math.PI * 2,
      r = g.row.r * 0.8 * Math.sin(a);
    e.x += r * Math.cos(e.yaw);
    e.z -= r * Math.sin(e.yaw);
  },
  take(c, e, m, p) {
    const { g } = m.w,
      R = rule(c, 'ball');
    if (e.trick === 'carry' && g.row.state !== 'roll') return R.under;
    if (g.row.state !== 'carried' || e.d > g.d || p.by === 'dot') return 1;
    const t = c.towerById.get(p.owner) ?? (p.owner === 'hero' ? c.s.hero : null);
    if (!t) return 1;
    const dx = t.x - e.x,
      dz = t.z - e.z,
      n = Math.hypot(dx, dz) || 1;
    return (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / n > 0 ? R.shield : 1;
  },
  lost(c, e, m) {
    free(m.w.g, e);
  },
  pot(c, pool) {
    for (const g of Object.values(c.wild.own.ball ?? {}))
      if (g.row.state === 'carried' && !g.places.some(e => e?.dusty) && dist2(g.row, pool) < pool.r ** 2) fall(c, g, 'pot');
  },
  log(c, log) {
    for (const g of Object.values(c.wild.own.ball ?? {}))
      if (g.row.state !== 'gone' && g.row.state !== 'roll' && !g.places.some(e => e?.dusty) && dist2(g.row, log) < 2) {
        if (g.row.state === 'carried') fall(c, g, 'log');
        g.row.state = 'wobble';
        kick(c, g, log.dir);
      }
  },
};
