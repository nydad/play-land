// 6.0.0 호랑이 대장: it leaves the road for HIM, follows his footprints and leaps where he stood (data/v6/wild/tiger.js; docs/V6.md section 20.4).
// Row (s.wild.tiger): { id, state, t (s in it), x, z (the ring's middle), ring 0|1 (it follows him)|2 (it stays: step off now), n (small ones in the ring now),
//   at (the time of the footprint it has come to), leaps, flat (small ones it has flattened), visit (a guest), loot (s it still runs for the barn with his acorns in its mouth) }.
// state: 'road' → 'sniff' (in his footprints) → 'crouch' → 'leap' → 'slide' → 'lie' (on its chin) or 'sit' (on his bag) → 'home' → 'road'; 'scared' (곶감) → 'road'.
// It has caught him: the towers round it hold their breath while it eats, then it runs for the barn with what it took, and every time it takes more. What it took falls out of its
// mouth when it next lies on its chin, when it reels (휘청) and when it falls.
// e.trick: the same word, null on the road. On small ones 'hush' (the ring has stopped over it: stiff with fright until it is down) and 'flat' (it came down on it; it pops a moment later).
// Events: tigerSmell { id, x, z, tree (a persimmon tree stands near) }, tigerGive (it gives up), tigerCrouch { id, x, z }, tigerLock { id, n, x, z }, tigerLeap { id, x, z }, tigerCaught { id, amount, x, z } (it sits on his bag),
// tigerLand { id, n, big, caught, x, z, left }, tigerLie { id, n, time, x, z }, tigerUp, tigerLoot { id, x, z } (it runs for the barn), tigerSpit { id, amount, x, z } (his acorns are back), tigerScared { id, x, z } (곶감: the persimmon tree), stun { towerIds, dur, by } as from any leader.
import { DT } from '../../data/constants.js';
import { visitingBoss } from '../enemies.js';
import { dist2, nearestOnRoute, position, sampleRoute, walkable } from '../world.js';
import { settle } from '../dust.js';
import { T, blow, down, isSmall, pays } from './common.js';
import { footprints, own, rows, rule } from './index.js';
import { tigerRam } from './tree.js';

// Its private record, m.w: off (it has left its road and stands at x, z, y up), yaw, rest, from (the metre it left the road at), at (its footprint's time), hit (whom this leap has met),
// n, big, sx, sz (where it leapt from), ux, uz (which way), slid, lie, to (the metre it goes home to), run, fed (how often it has caught him), ate (the acorns in its mouth), full (they are there), looting (it runs for the barn once it is back on its road), gives (how
// often in a row he has got away).
const STEADY = new Set(['crouch', 'leap', 'slide', 'scared']);   // nothing stops it now: a quarter of its health breaks when it has come down (sim/stagger.js)
const OPEN = new Set(['slide', 'lie']), DOWN = new Set(['slide', 'lie', 'sit']);   // its guard is down; it is off its feet

const go = (row, e, state) => { row.state = state; row.t = 0; e.trick = state === 'road' ? null : state; };
const stand = (w, e) => { e.x = w.x; e.z = w.z; };
// One step of v metres toward p; true once it is there.
function step(w, p, v) {
  const dx = p.x - w.x, dz = p.z - w.z, l = Math.hypot(dx, dz);
  if (l > 1e-6) w.yaw = Math.atan2(dx, dz);
  if (l <= v) { w.x = p.x; w.z = p.z; return true; }
  w.x += dx / l * v; w.z += dz / l * v;
  return false;
}
// Whoever its weight can meet: on the ground, not a leader, not under the earth (a body in its dust is on it).
const under = o => o.hp > 0 && !o.flying && !o.boss && !o.slick && (!o.hidden || o.dusty || o.trick === 'fake') && o.trick !== 'flat';
const inRing = (c, R, x, z) => { let n = 0; for (const o of c.grid.near(x, z, R.ring, [])) if (under(o) && isSmall(o)) n++; return n; };
// It comes down on everybody within r m of it. soft (it sat on his bag instead): they only fall over.
function crush(c, w, e, r, R, soft = false) {
  for (const o of c.grid.near(e.x, e.z, r, [])) {
    if (o === e || !under(o) || w.hit.has(o.id)) continue;
    if (o.dusty) settle(c, o, 'tiger');
    w.hit.add(o.id);
    const m = c.mob.get(o);
    pays(c, m, R.down + 1);
    if (soft) { down(c, o, m, R.down); continue; }
    if (isSmall(o)) { w.n++; press(c, o, m, Math.min(R.flat.most, R.flat.wait + R.flat.out * Math.sqrt(dist2(o, e)))); }
    else { w.big++; blow(c, o, R.big, e.x, e.z); if (o.hp > 0) down(c, o, m, R.down); }
  }
}
// The ring has stopped: the small ones in it see what is coming and stand stiff with fright until it is down, so he gets what he has waited for.
function hush(c, R, x, z) {
  for (const o of c.grid.near(x, z, R.ring, [])) {
    const m = c.mob.get(o);
    if (!under(o) || !isSmall(o) || m.wild !== undefined) continue;
    if (o.dusty) settle(c, o, 'tiger');
    take(c, o, m, 'hush', R.lock + R.leap + 0.2);
  }
}
// A small one is flat: it lies where it is and pops `wait` s later. (A body another thing moves, a carrier of the ball say, is felled at once.)
function press(c, o, m, wait) {
  if (m.wild === undefined) take(c, o, m, 'flat', wait);
  else if (o.trick === 'hush') { o.trick = m.w.small = 'flat'; m.w.at = c.tick + T(wait); }
  else blow(c, o, 2, o.x, o.z);
}
// m.w of a small one: what it is ('hush' | 'flat'), where, and until which tick.
function take(c, o, m, small, s) {
  m.wild = 'tiger';
  m.w = { small, x: o.x, z: o.z, at: c.tick + T(s) };
  o.trick = small;
  own(c, 'tiger').small.push(o);
}
function small(c) {
  const list = own(c, 'tiger').small;
  let n = 0;
  for (const o of list) {
    if (o.hp <= 0) continue;
    const m = c.mob.get(o), flat = m.w.small === 'flat';
    if (m.w.at > c.tick) { list[n++] = o; continue; }
    if (flat) blow(c, o, 2, o.x, o.z);
    if (o.hp > 0) { o.trick = null; m.wild = m.w = undefined; if (flat) down(c, o, m, rule(c, 'tiger').down); }
  }
  list.length = n;
}
function goHome(c, w, e, m, row, R) {
  // (With his acorns, or when he only runs away from it, it loses no road.)
  const fed = row.state === 'sit' && w.full, back = fed || w.gives ? 0 : R.back[Math.min(row.leaps, R.back.length - 1)], at = nearestOnRoute(m.route, e.x, e.z);
  const d = Math.min(w.from + (fed ? R.loot.ahead : R.ahead), Math.max(w.from - back, at.at, 0), Math.max(w.from, m.route.length - R.door)), p = sampleRoute(m.route, d, {});
  w.looting = fed;
  w.to = { x: p.x, z: p.z, d };
  w.y = 0;
  row.ring = row.n = 0;
  go(row, e, 'home');
}
function onRoad(c, w, e, m, row, d) {
  w.off = false;
  w.y = 0;
  const R = rule(c, 'tiger');
  w.rest = row.visit ? R.visit.rest : R.rest;
  if (w.gives >= R.bold.n) { w.gives = 0; w.rest = R.bold.time; }
  e.d = d;
  go(row, e, 'road');
  position(e, m.route, m);
  if (w.looting) { w.looting = false; row.loot = R.loot.time; c.emit('tigerLoot', { id: e.id, x: e.x, z: e.z }); }
}
// What it took from him falls out of its mouth.
function spit(c, w, e, row) {
  row.loot = 0;
  w.full = w.looting = false;
  if (!w.ate) return;
  c.s.money += w.ate;
  c.emit('tigerSpit', { id: e.id, amount: w.ate, x: e.x, z: e.z });
  w.ate = 0;
}
// It has come down where he stood.
function land(c, w, e, m, row, R) {
  const h = c.s.hero, l = Math.hypot(row.x - w.sx, row.z - w.sz) || 1;
  w.y = 0;
  w.ux = (row.x - w.sx) / l; w.uz = (row.z - w.sz) / l;
  w.slid = w.n = w.big = 0;
  w.hit.clear();
  row.ring = row.n = 0;
  row.leaps++;
  const caught = w.caught = dist2(h, e) < R.hero ** 2;
  crush(c, w, e, R.ring, R, caught);
  w.pool = c.s.pools.some(p => dist2(p, e) <= p.r ** 2);
  const towerIds = [], { r, stun } = caught ? R.hush : R.tower;
  for (const t of c.s.towers) if (dist2(t, e) < r ** 2) { t.stunned = Math.max(t.stunned ?? 0, stun); towerIds.push(t.id); }
  if (towerIds.length) c.emit('stun', { towerIds, dur: stun, by: e.id });
  if (caught) {
    const amount = Math.round(c.s.money * R.toll[Math.min(w.fed++, R.toll.length - 1)]);
    c.s.money -= amount;
    w.ate += amount;
    w.full = true;
    c.emit('tigerCaught', { id: e.id, amount, x: e.x, z: e.z });
  }
  go(row, e, 'slide');
  w.scared = tigerRam(c, w.x, w.z, R.scared.near);
  c.emit('tigerLand', { id: e.id, n: w.n, big: w.big, caught, x: e.x, z: e.z, left: c.s.enemies.filter(o => isSmall(o) && o.trick !== 'flat').length });
}

// He stands before a crowd and holds it (sim/hands.js): the one thing it cannot resist.
const tempting = (c, R) => c.hold?.on === true && c.hold.held.length >= R.hold.n;

// A persimmon tree with fruit on it, within r m.
const fears = (c, e, r) => !!c.s.wild.tree?.some(o => !o.shaken && o.fruit > 0 && o.skin === 'persimmon' && dist2(o, e) < r * r);
// Its nose finds the nearest of his last footprints; with none of them fresh it goes straight to him.
function sniffs(c, e, w, row) {
  let best = Infinity;
  w.at = c.s.t;
  for (const p of footprints(c)) { const q = dist2(p, e); if (c.s.t - p.t < 8 && q < best) { best = q; w.at = p.t - 1e-6; } }
  row.at = w.at;
  go(row, e, 'sniff');
  c.emit('tigerSmell', { id: e.id, x: e.x, z: e.z, tree: fears(c, e, 18) });
}

const DO = {
  road(c, w, e, m, row, R, far) {
    // (With its mouth full it smells nothing.)
    if (row.loot > 0) { row.loot = Math.max(0, row.loot - DT); return; }
    w.rest = Math.max(0, w.rest - DT);
    const now = tempting(c, R);
    if (w.rest > 0 && !(now && row.t > 0.8) || far > (now ? R.hold.smell : R.smell) || e.d > m.route.length - R.door) return;
    w.off = true;
    w.x = e.x; w.z = e.z; w.y = 0;
    w.from = e.d;
    sniffs(c, e, w, row);
  },
  sniff(c, w, e, m, row, R, far) {
    // The next print of his; one that lies beside it already is a loop he ran, and the loop is cut.
    const trail = footprints(c);
    let p = null;
    for (const q of trail) if (q.t > w.at) { if (!p) p = q; else if (dist2(q, w) < 1.1 ** 2) { p = q; w.at = q.t - 1e-6; } }
    const quarter = Math.min(3, Math.floor(4 * (1 - e.hp / e.maxHp)));
    if (step(w, p ?? c.s.hero, (tempting(c, R) ? R.hold.v : R.sniff[quarter]) * DT) && p) w.at = p.t;
    row.at = w.at;
    stand(w, e);
    if (far < R.near) {
      row.x = c.s.hero.x; row.z = c.s.hero.z;
      row.ring = 1;
      w.gives = 0;
      go(row, e, 'crouch');
      c.emit('tigerCrouch', { id: e.id, x: row.x, z: row.z });
    } else if (row.t > R.give || far > Math.max(R.far, R.hold.smell)) {
      w.gives++;
      c.emit('tigerGive', { id: e.id, x: e.x, z: e.z });
      goHome(c, w, e, m, row, R);
    }
  },
  crouch(c, w, e, m, row, R) {
    if (row.ring === 1) { row.x = c.s.hero.x; row.z = c.s.hero.z; }
    row.n = inRing(c, R, row.x, row.z);
    if (row.ring === 1 && row.t >= R.follow) { row.ring = 2; hush(c, R, row.x, row.z); c.emit('tigerLock', { id: e.id, n: row.n, x: row.x, z: row.z }); }
    w.yaw = Math.atan2(row.x - w.x, row.z - w.z);
    if (row.t < R.follow + R.lock) return;
    w.sx = w.x; w.sz = w.z;
    go(row, e, 'leap');
    c.emit('tigerLeap', { id: e.id, x: row.x, z: row.z });
  },
  leap(c, w, e, m, row, R) {
    const k = Math.min(1, row.t / R.leap);
    w.x = w.sx + (row.x - w.sx) * k;
    w.z = w.sz + (row.z - w.sz) * k;
    w.y = 2.2 * Math.sin(Math.PI * k);
    stand(w, e);
    if (k >= 1) land(c, w, e, m, row, R);
  },
  slide(c, w, e, m, row, R) {
    const far = w.caught || w.pool || w.scared ? 0 : R.slide, v = 9 * DT * (1 - 0.7 * w.slid / (far || 1)), x = w.x + w.ux * v, z = w.z + w.uz * v;
    if (w.slid < far && walkable(c, x, z)) {
      w.x = x; w.z = z;
      w.slid += v;
      stand(w, e);
      crush(c, w, e, 1.5, R);
      return;
    }
    row.flat += w.n;
    if (w.scared) {
      w.run = { d: nearestOnRoute(m.route, e.x, e.z).at };
      w.run.to = Math.max(0, w.run.d - R.scared.back);
      w.hit.clear();
      w.n = 0;
      go(row, e, 'scared');
      c.emit('tigerScared', { id: e.id, x: e.x, z: e.z });
      spit(c, w, e, row);
      blow(c, e, R.scared.hp, e.x, e.z);
      return;
    }
    w.lie = w.caught ? R.eat : (w.pool ? R.stuck : R.lie) + Math.min(R.heap.most, R.heap.each * w.n);
    go(row, e, w.caught ? 'sit' : 'lie');
    c.emit('tigerLie', { id: e.id, n: w.n, time: w.lie, x: e.x, z: e.z });
    if (!w.caught) spit(c, w, e, row);
  },
  lie(c, w, e, m, row, R) {
    if (row.t < w.lie) return;
    c.emit('tigerUp', { id: e.id, x: e.x, z: e.z });
    goHome(c, w, e, m, row, R);
  },
  home(c, w, e, m, row, R, far) {
    if (row.t > 0.4 && far < R.hold.smell && tempting(c, R)) { sniffs(c, e, w, row); return; }
    if (step(w, w.to, R.home * DT)) onRoad(c, w, e, m, row, w.to.d);
    else stand(w, e);
  },
  scared(c, w, e, m, row, R) {
    w.run.d = Math.max(w.run.to, w.run.d - R.scared.v * DT);
    const o = sampleRoute(m.route, w.run.d, (w.o ??= {}));
    w.x += (o.x - w.x) * 0.25;
    w.z += (o.z - w.z) * 0.25;
    w.yaw = o.yaw + Math.PI;
    stand(w, e);
    crush(c, w, e, R.scared.r, R);
    if (w.run.d > w.run.to) return;
    row.flat += w.n;
    onRoad(c, w, e, m, row, w.run.to);
  },
};
DO.sit = DO.lie;

export const tiger = {
  born(c, e, m) {
    const R = rule(c, 'tiger'), visit = visitingBoss(c, e.wave), row = { id: e.id, state: 'road', t: 0, x: 0, z: 0, ring: 0, n: 0, at: 0, leaps: 0, flat: 0, visit, loot: 0 };
    rows(c, 'tiger').push(row);
    own(c, 'tiger').small ??= [];
    if (visit) {
      e.hp = e.maxHp *= R.visit.hp[c.s.run.campaign === 'spring' ? 'spring' : 'winter'][c.s.chapter] ?? 1;
      if (m.staggers !== undefined) m.staggers = Math.max(m.staggers, (c.v6.stagger?.lines.length ?? 0) - R.visit.lines);
    }
    else e.hp = e.maxHp *= R.seat.hp;
    m.w = { row, off: false, x: 0, z: 0, y: 0, rest: 1.5, at: 0, hit: new Set(), n: 0, big: 0, slid: 0, lie: 0, fed: 0, ate: 0, gives: 0 };
  },
  tick(c) {
    const R = rule(c, 'tiger'), list = c.s.wild.tiger;
    small(c);
    for (let i = list.length - 1; i >= 0; i--) {
      const row = list[i], e = c.enemyById.get(row.id), m = e && c.mob.get(e), w = m?.w;
      if (!e || e.hp <= 0) { list.splice(i, 1); continue; }
      if (STEADY.has(row.state)) m.staggerGap = Math.max(m.staggerGap ?? 0, 2.5 * DT);
      else if (e.staggerT > 0) {
        // 휘청: on its chin it stays down for as long as that lasts; whatever else it was about is forgotten.
        if (DOWN.has(row.state)) row.t = Math.max(row.t, w.lie); else if (row.state === 'sniff') goHome(c, w, e, m, row, R);
        spit(c, w, e, row);
        continue;
      } else if (e.frozen || e.stunned) continue;
      row.t += DT;
      DO[row.state](c, w, e, m, row, R, Math.sqrt(dist2(e, c.s.hero)));
    }
  },
  pace(c, e, m, route, n) {
    if (m.w.small || m.w.off) return 0;
    const R = rule(c, 'tiger'), v = m.w.row.loot > 0 ? R.loot.v : m.w.row.visit ? R.visit.v : 0;
    return v ? n * v / (m.species.speed * m.bossPace) : n;
  },
  place(c, e, m) {
    const w = m.w;
    if (w.small) { e.x = w.x; e.z = w.z; return; }
    if (!w.off) return;
    stand(w, e);
    e.y = w.y;
    if (w.yaw !== undefined) e.yaw = w.yaw;
  },
  take(c, e, m) {
    if (m.w.small) return 1;
    const R = rule(c, 'tiger'), row = m.w.row;
    return OPEN.has(row.state) ? R.open : e.staggerT > 0 ? 1 : row.loot > 0 ? R.loot.hide : R.hide;
  },
  lost(c, e, m, fell) { if (fell && !m.w.small) spit(c, m.w, e, m.w.row); },
};
