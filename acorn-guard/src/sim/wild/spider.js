// 6.0.0 왕거미와 새끼 거미: a thread over the road; run through it and she swings behind him on it (data/v6/wild/spider.js; ANIMALS.md section 3).
// Row (s.wild.spider, the big one's while she is not walking): { id, pathId, d, x, z, yaw (where the thread hangs), state 'warn'|'hang'|'drag'|'whirl'|'sling', t (s in it), y (her height), out (young
//   down so far), of, fidget (she is about to come down by herself), left 1..0 (the drag's time), hits (tangled), strung (how many of them hang on her rope), mx, mz (where she swings), v (how fast) }.
// trick: 'thread' (she hangs on it), 'swing' (behind him), 'dizzy' (on her back); a young one 'slide' (on its way down), 'chase' (runs back to its mother), 'huddle' (beside her);
// anybody 'strung' (on her rope), 'fling' (let go of it, on its way to the road); null.
// Events: threadWarn { id, x, z, pathId } (the shadow), threadWhirl { id, n, x, z } (he stopped: once round him, x, z: where he stands), threadDown, spiderling { id, n, x, z }, threadSnatch { id, x, z, out }, tangle { id (the body), n, x, z }, threadSling { id, n, x, z, dx, dz, mown (by the whirl) },
// threadEnd { id, n, flung, x, z }, threadUp (she is on her feet again), threadWalk (all her young are down: she walks), threadGone (shot down on her thread).
import { DT } from '../../data/constants.js';
import { dist2, nearestOnRoute, sampleRoute, position } from '../world.js';
import { enemyHp, spawn } from '../enemies.js';
import { groupCount } from '../waves.js';
import { ENEMIES, platedWeight } from '../../data/enemies.js';
import { settle } from '../dust.js';
import { T, blow, down, isSmall, pays } from './common.js';
import { rows, rule } from './index.js';

const drop = (c, row) => { const list = c.s.wild.spider, i = list.indexOf(row); if (i >= 0) list.splice(i, 1); };
// She is off the road's rules: on her thread, or behind him.
const away = row => row.state !== 'walk';
// A body that can be caught in the silk or bowled over.
const meets = (o, e) => o !== e && o.hp > 0 && !o.flying && !o.slick && (!o.hidden || o.dusty);

// ---- the swing: a weight on a rope ----
// She keeps the way she has, the rope only ever pulls: he turns and she swings wide, he runs in a circle and she whirls round him.
function swing(c, g, R) {
  const { row } = g, h = c.s.hero, ox = row.mx, oz = row.mz, keep = Math.exp(-R.drag.grip * DT);
  row.mx += g.vx * DT; row.mz += g.vz * DT;
  const dx = row.mx - h.x, dz = row.mz - h.z, l = Math.sqrt(dx * dx + dz * dz);
  if (l > R.drag.rope) { const k = R.drag.rope / l; row.mx = h.x + dx * k; row.mz = h.z + dz * k; }
  g.vx = (row.mx - ox) / DT * keep; g.vz = (row.mz - oz) / DT * keep;
  row.v = Math.sqrt(g.vx * g.vx + g.vz * g.vz);
  if (row.v > R.drag.top) { const k = R.drag.top / row.v; g.vx *= k; g.vz *= k; row.v = R.drag.top; }
  trail(row, g);
}
// Where she has been, a mark every 0.25 m, for those who hang on her rope.
function trail(row, g) {
  const last = g.trail.at(-1);
  if (last && (last.x - row.mx) ** 2 + (last.z - row.mz) ** 2 < 0.0625) return;
  g.trail.push({ x: row.mx, z: row.mz });
  if (g.trail.length > 48) g.trail.shift();
}
// The place `back` metres behind her on that trail.
const SPOT = { x: 0, z: 0 };
function behind(g, back) {
  let left = back, x = g.row.mx, z = g.row.mz;
  for (let i = g.trail.length - 1; i >= 0; i--) {
    const q = g.trail[i], l = Math.sqrt((q.x - x) ** 2 + (q.z - z) ** 2);
    if (l >= left) { const k = l ? left / l : 0; SPOT.x = x + (q.x - x) * k; SPOT.z = z + (q.z - z) * k; return SPOT; }
    left -= l; x = q.x; z = q.z;
  }
  SPOT.x = x; SPOT.z = z;
  return SPOT;
}
// Whoever she touches is wound in silk; the first `string` of the small ones come along on her rope.
function tangle(c, g, R) {
  const { row, e } = g;
  for (const o of c.grid.near(row.mx, row.mz, R.drag.r, [])) {
    if (!meets(o, e) || o.boss || g.hit.has(o.id) || g.hit.size >= R.drag.most) continue;
    if (o.dusty) settle(c, o, 'silk');
    g.hit.add(o.id);
    row.hits = g.hit.size;
    const m = c.mob.get(o);
    if (isSmall(o)) {
      down(c, o, m, R.drag.tangle);
      c.emit('tangle', { id: o.id, n: row.hits, x: o.x, z: o.z });
      if (g.string.length < R.drag.string && (m.wild === undefined || m.wild === 'spider' && !m.w?.g?.row)) {
        o.trick = 'strung'; m.wild = 'spider';
        m.w = { ...m.w, on: g, slot: g.string.length, slide: 0 };
        g.string.push(o); row.strung = g.string.length;
      }
    } else {
      blow(c, o, R.drag.big, row.mx, row.mz);
      if (o.hp > 0) down(c, o, m, R.drag.trip);
    }
  }
}
// The rope's end: whoever hangs on it lies where he was let go, and no nearer to the door than he had come by himself.
function loose(c, g) {
  for (const o of g.string) {
    if (o.hp <= 0) continue;
    const m = c.mob.get(o), at = nearestOnRoute(m.route, o.x, o.z);
    m.w.on = null; m.w.fx = o.x; m.w.fz = o.z; m.w.fly = c.tick + T(FLING);
    o.trick = 'fling';
    o.d = Math.max(1, Math.min(o.d, at.at));
  }
  g.string.length = 0;
}
const FLING = 0.45;

// ---- the throw ----
// Whoever her round or her flight meets at (x, z), once a throw.
function mow(c, g, R, x, z, r) {
  for (const o of c.grid.near(x, z, r, [])) {
    if (!meets(o, g.e) || g.flung.has(o.id) || o.trick === 'strung') continue;
    if (o.dusty) settle(c, o, 'silk');
    g.flung.add(o.id);
    const m = c.mob.get(o);
    if (!o.boss) pays(c, m, 1);
    blow(c, o, o.boss ? R.sling.boss : o.elite ? R.sling.share / 2 : R.sling.share, x, z);
    if (o.hp > 0) down(c, o, m, 1);
  }
}
// The way she is going (at a near standstill the way he ran), turned to the side where most of them stand in her way.
function aimed(c, g, R) {
  const { row, e } = g, h = c.s.hero, v = row.v;
  if (v > 2) { g.ux = g.vx / v; g.uz = g.vz / v; }
  const at = Math.atan2(g.ux, g.uz), near = c.grid.near(h.x, h.z, R.sling.run + 2, []).filter(o => meets(o, e) && o.trick !== 'strung');
  let best = at, top = -1;
  for (const turn of [0, 15, -15, 30, -30, 45, -45, 60, -60]) if (Math.abs(turn) <= R.sling.aim) {
    const a = at + turn * Math.PI / 180, x = Math.sin(a), z = Math.cos(a);
    let n = 0;
    for (const o of near) { const dx = o.x - h.x, dz = o.z - h.z, on = dx * x + dz * z; if (on > 0 && Math.abs(dx * z - dz * x) < R.sling.r) n++; }
    if (n > top) { top = n; best = a; }
  }
  g.ux = Math.sin(best); g.uz = Math.cos(best);
}
// He stops: the hammer thrower's turn. She leaves the rope where her way is the one she flies, and so the round is as long as it has to be (half a turn more or less).
function whirl(c, g, R) {
  const { row, e } = g, h = c.s.hero, TURN = 2 * Math.PI;
  aimed(c, g, R);
  const from = Math.atan2(row.mx - h.x, row.mz - h.z);
  let way = 1, all = Infinity;
  for (const s of [1, -1]) {
    const end = Math.atan2(-s * g.uz, s * g.ux), turn = ((end - from) * s % TURN + TURN) % TURN, full = turn < Math.PI ? turn + TURN : turn;
    if (Math.abs(full - TURN) < Math.abs(all - TURN) - 1e-9) { all = full; way = s; }
  }
  Object.assign(g, { from, way, all, flung: new Set(), run: 0 });
  row.state = 'whirl'; row.t = 0; row.left = 0;
  c.emit('threadWhirl', { id: e.id, n: row.hits, x: h.x, z: h.z });
}
function round(c, g, R) {
  const { row } = g, h = c.s.hero, k = Math.min(1, row.t / R.whirl.time), a = g.from + g.way * g.all * k, L = R.drag.rope;
  row.x = h.x; row.z = h.z;
  row.mx = h.x + L * Math.sin(a); row.mz = h.z + L * Math.cos(a); row.v = g.all * L / R.whirl.time;
  trail(row, g);
  // (The rope mows too: her end of it and its middle.)
  mow(c, g, R, row.mx, row.mz, R.whirl.r);
  mow(c, g, R, h.x + 0.45 * L * Math.sin(a), h.z + 0.45 * L * Math.cos(a), R.whirl.r);
  if (k >= 1) letFly(c, g);
}
function letFly(c, g) {
  const { row, e } = g;
  row.state = 'sling'; row.t = 0;
  loose(c, g);
  c.emit('threadSling', { id: e.id, n: row.hits, x: row.mx, z: row.mz, dx: g.ux, dz: g.uz, mown: g.flung.size });
}
function fly(c, g, R) {
  const { row } = g, v = R.sling.v * DT;
  row.mx += g.ux * v; row.mz += g.uz * v; row.v = R.sling.v;
  g.run += v;
  mow(c, g, R, row.mx, row.mz, R.sling.r);
  if (g.run >= R.sling.run) land(c, g, R);
}
function land(c, g, R) {
  const { e, m, row } = g, at = nearestOnRoute(m.route, row.mx, row.mz);
  c.emit('threadEnd', { id: e.id, n: row.hits, flung: g.flung.size, x: row.mx, z: row.mz });
  e.d = Math.max(1, Math.min(row.d, at.at));
  e.flying = false; e.y = 0;
  position(e, m.route, m);
  // (She lies where she fell and crawls back to her road once she is up.)
  m.w.ox = row.mx - e.x; m.w.oz = row.mz - e.z;
  e.x = row.mx; e.z = row.mz;
  row.state = 'walk';
  m.w.off = false;
  e.trick = 'dizzy';
  down(c, e, m, R.dizzy);
  m.w.take = c.tick + T(R.dizzy);
  drop(c, row);
  blow(c, e, R.sling.self, row.mx, row.mz);
}
// All her young are down: she follows them on foot.
function walks(c, g) {
  const { row, e, m } = g;
  row.state = 'walk';
  e.flying = false; e.y = 0; e.trick = null;
  m.w.off = false;
  drop(c, row);
  c.emit('threadWalk', { id: e.id, x: row.x, z: row.z });
}
function hang(c, g, R) {
  const { row, e } = g, h = c.s.hero;
  if (h.speed >= R.snatch.v && dist2(h, row) < R.snatch.r ** 2) {
    row.state = 'drag'; row.t = 0; row.left = 1; row.v = h.speed;
    row.mx = row.x; row.mz = row.z;
    e.trick = 'swing';
    g.ux = Math.sin(h.yaw); g.uz = Math.cos(h.yaw);
    g.vx = g.ux * h.speed * 0.5; g.vz = g.uz * h.speed * 0.5;
    g.still = 0; g.trail = [];
    c.emit('threadSnatch', { id: e.id, x: row.x, z: row.z, out: row.out });
    return;
  }
  if (row.out < R.young && row.t >= g.next) {
    g.next += R.every;
    const b = spawn(c, 'spiderling', e.pathId, e.wave, false, row.d, ((row.out % 3) - 1) * 0.35, 'young') ?? c.s.enemies.at(-1), bm = c.mob.get(b);
    b.hp = b.maxHp = (g.brood ??= brood(c, e, R)) || b.maxHp * R.tough;
    b.trick = 'slide';
    bm.w.slide = T(R.slide) + c.tick;
    bm.w.mother = g;
    row.out++;
    c.emit('spiderling', { id: e.id, n: row.out, x: row.x, z: row.z });
  }
  if (row.out < R.young) return;
  // All of them are down. She waits for the crowd, lets it by, and comes after it.
  const since = row.t - g.next;
  if (since % 0.1 < DT) {
    let n = 0;
    for (const o of c.grid.near(row.x, row.z, 4, [])) if (o.hp > 0 && isSmall(o) && o.type !== 'spiderling') n++;
    g.most = Math.max(g.most, n);
    if (!row.fidget && since > 0.5 && (since >= R.linger - R.fidget && (n < R.crowd || since >= R.linger + 4) || g.most >= R.crowd && n < g.most * 0.3)) { row.fidget = true; g.goes = row.t + R.fidget; }
  }
  if (row.fidget && row.t >= g.goes) walks(c, g);
}
function drag(c, g, R) {
  const { row } = g, h = c.s.hero;
  row.left = Math.max(0, 1 - row.t / R.drag.time);
  row.x = h.x; row.z = h.z;
  swing(c, g, R);
  tangle(c, g, R);
  if (h.speed > 1) { g.ux = Math.sin(h.yaw); g.uz = Math.cos(h.yaw); }
  g.still = h.speed < 0.8 ? g.still + DT : 0;
  // He stops dead, the silk is used up or the rope gives: round him she goes and away.
  if (g.still > 0.1 && row.t > 0.4 || !row.left || g.hit.size >= R.drag.most) whirl(c, g, R);
}

// What all her young weigh together: a share of what the files of this wave weigh, as a horde does (sim/dust.js weigh), so that they are as much of a danger in stage 18 as in stage 4.
// 0 on a wave with nobody else in it: then it is `tough` times their own health.
function brood(c, e, R) {
  const row = c.waveById.get(e.wave), groups = c.schedules?.get(row)?.groups ?? [];
  let all = 0, mothers = 0;
  for (const g of groups) {
    if (g.enemy === 'spider') mothers++;
    if (!g.horde && !g.visitor && !ENEMIES[g.enemy].boss && !ENEMIES[g.enemy].wild) all += platedWeight(g, groupCount(c, g, row.mod, c.s.chapter)) * enemyHp(c, g.enemy, g.path, e.wave, g.elite, row.mod, g.hpScale);
  }
  return R.share * all / (Math.max(1, mothers) * R.young);
}
// ---- the young and their mother ----
// She was snatched, or lies on her back: every one of them that is out runs back to her.
const lost = g => g && g.e.hp > 0 && (g.row.state === 'drag' || g.row.state === 'whirl' || g.row.state === 'sling' || g.e.trick === 'dizzy');
const motherAt = (c, g, m) => g.row.state === 'walk' ? g.e.d : nearestOnRoute(m.route, g.row.mx, g.row.mz).at;

export const spider = {
  born(c, e, m) {
    if (e.type !== 'spider') { m.w = { slide: 0 }; return; }
    const R = rule(c, 'spider'), L = m.route.length, at = Math.max(4, Math.min(R.at * L, L - R.door)), o = sampleRoute(m.route, at, {});
    const row = { id: e.id, pathId: e.pathId, d: at, x: o.x, z: o.z, yaw: o.yaw, state: 'warn', t: 0, out: 0, of: R.young, fidget: false, hits: 0, strung: 0, left: 0, mx: o.x, mz: o.z, v: 0, y: R.high + 6 };
    rows(c, 'spider').push(row);
    m.w = { g: { row, e, m, next: 0.6, hit: new Set(), string: [], trail: [], vx: 0, vz: 0, ux: 0, uz: 1, most: 0, goes: 0 }, off: true, take: 0, ox: 0, oz: 0 };
    e.d = at; e.hidden = true; e.flying = true; e.trick = 'thread';
    c.emit('threadWarn', { id: e.id, x: o.x, z: o.z, pathId: e.pathId });
  },
  tick(c) {
    const R = rule(c, 'spider');
    for (const row of [...(c.s.wild.spider ?? [])]) {
      const e = c.enemyById.get(row.id), g = e && c.mob.get(e)?.w.g;
      if (!g || e.hp <= 0) { if (g) loose(c, g); drop(c, row); c.emit('threadGone', { id: row.id, x: row.state === 'hang' ? row.x : row.mx, z: row.state === 'hang' ? row.z : row.mz }); continue; }
      row.t += DT;
      if (row.state === 'warn') {
        if (row.t >= R.warn + R.fall) { row.state = 'hang'; row.t = 0; row.y = R.high; e.hidden = false; c.emit('threadDown', { id: e.id, x: row.x, z: row.z }); }
        else if (row.t > R.warn) row.y = R.high + 6 * (1 - (row.t - R.warn) / R.fall);
      } else if (row.state === 'hang') hang(c, g, R);
      else if (row.state === 'drag') drag(c, g, R);
      else if (row.state === 'whirl') round(c, g, R);
      else fly(c, g, R);
    }
  },
  pace(c, e, m, route, n) {
    const w = m.w;
    if (w.g) {
      if (e.trick === 'dizzy' && w.take <= c.tick) { e.trick = null; c.emit('threadUp', { id: e.id, x: e.x, z: e.z }); }
      return w.off ? 0 : n;
    }
    if (e.trick === 'strung') return 0;
    if (e.trick === 'fling' && w.fly <= c.tick) { e.trick = null; if (!w.mother) { m.wild = undefined; m.w = undefined; return n; } }
    if (w.slide > c.tick) return 0;
    if (e.trick === 'slide') e.trick = null;
    if (e.trick === 'fling' || e.type !== 'spiderling') return n;
    if (!lost(w.mother)) { if (e.trick) e.trick = null; return n; }
    const gap = motherAt(c, w.mother, m) - e.d;
    e.trick = Math.abs(gap) < 1.2 ? 'huddle' : 'chase';
    e.back = gap < 0;
    return e.trick === 'huddle' ? 0 : Math.sign(gap) * n * rule(c, 'spider').chase;
  },
  place(c, e, m) {
    const w = m.w, g = w?.g, R = rule(c, 'spider');
    if (!w) return;
    if (g) {
      if (!w.off) {
        // (Nobody walks a dizzy body, so its place is the last tick's: first its road, then what it lies beside it.) Back to her road, once she has come round.
        if (w.ox || w.oz) { position(e, m.route, m); e.x += w.ox; e.z += w.oz; if (e.trick !== 'dizzy') { const k = Math.max(0, 1 - DT * 4 / Math.sqrt(w.ox * w.ox + w.oz * w.oz)); w.ox *= k; w.oz *= k; } }
        return;
      }
      const r = g.row, hung = r.state === 'hang' || r.state === 'warn';
      e.x = hung ? r.x : r.mx; e.z = hung ? r.z : r.mz; e.y = hung ? r.y : 0.5;
      return;
    }
    if (w.on) {
      const p = behind(w.on, 0.9 + 0.42 * w.slot);
      e.x = p.x; e.z = p.z;
      e.stunned = Math.max(e.stunned, 0.4);
      return;
    }
    if (e.trick === 'fling') {
      const k = Math.max(0, (w.fly - c.tick) / T(FLING));
      e.x += (w.fx - e.x) * k; e.z += (w.fz - e.z) * k; e.y = 1.1 * 4 * k * (1 - k);
      return;
    }
    if (e.trick === 'huddle') {
      // Round her in a ring.
      const r = w.mother.row, a = e.id * 2.39996, far = 0.75 + 0.2 * (e.id % 3), o = r.state === 'walk' ? w.mother.e : { x: r.mx, z: r.mz };
      if ((o.x - e.x) ** 2 + (o.z - e.z) ** 2 < 9) { e.x += (o.x + far * Math.sin(a) - e.x) * 0.8; e.z += (o.z + far * Math.cos(a) - e.z) * 0.8; }
    }
    e.y = w.slide > c.tick ? R.high * (w.slide - c.tick) * DT / R.slide : 0;
  },
  // On her thread she sways away from most shots, on his rope from all: the toy is not to be shot out of his hand.
  take(c, e, m, p) {
    const w = m.w, R = rule(c, 'spider');
    if (!w?.g) return 1;
    if (!w.off) return w.take > c.tick && p?.by !== 'wild' ? R.take : 1;
    return w.g.row.state === 'hang' || w.g.row.state === 'warn' ? R.hangs : 0;
  },
  // One of the rope's falls: the others close up.
  lost(c, e, m) {
    const g = m.w?.on;
    if (!g) return;
    g.string.splice(g.string.indexOf(e), 1);
    g.string.forEach((o, i) => { c.mob.get(o).w.slot = i; });
    g.row.strung = g.string.length;
  },
};
