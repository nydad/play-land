// 6.0.0 호박 멘 개미 떼: a ball on sixteen heads, kicked back through the crowd behind it (data/v6/wild/ball.js; ANIMALS.md section 1).
// It goes round and round until somebody spoils it: carried, lying (they get their hands under it), wobble (it is up on their shoulders but not steady), carried again.
// Row (s.wild.ball): { id (the horde's), pathId, skin 'pumpkin'|'snow'|'melon', d, x, z, yaw, r, state 'carried'|'lying'|'wobble'|'roll', crew (hands on it now), of,
//   rolled (metres, for its turning), v (signed m/s along the road), kicks, hits (bodies this roll), great, lift 0..1 (how far they have their hands under it), held (he
//   stands in their way) }.
// trick: 'carry' (a carrier), 'bowled' (the ball went over it and it lives), null. Events: ballDrop { id, skin, x, z, by: 'crew'|'topple'|'pot'|'log' }, ballLift { id, x, z, time }
// (it wobbles: the great kick's moment), ballUp { id, x, z }, ballKick { id, skin, great, up, x, z }, ballBounce { id, x, z } (off his own door, or the burrow), ballStop { id, n, great, prize (acorns shaken
//   out of it by a great one that went through more than a plain one can), x, z }, ballBurst { id, skin, x, z }, ballRam { id, skin, x, z, time } (the door stands open so long), ballRot { id, x, z } (nobody came back for it).
import { strengthOf } from '../../data/campaigns.js';
import { DT } from '../../data/constants.js';
import { dist2, newId, sampleRoute } from '../world.js';
import { settle } from '../dust.js';
import { drop } from '../economy.js';
import { blow, down, pays } from './common.js';
import { openDoor, own, rows, rule } from './index.js';
import { ballPush } from './plank.js';

const standing = e => e && e.hp > 0 && !e.stunned && !e.frozen;
const games = c => Object.values(own(c, 'ball'));
const dusty = g => g.places.some(e => e?.dusty);
const AT = {};
// The ball stands at metre d of its road.
function put(g, d) {
  const o = sampleRoute(g.route, d, AT), row = g.row;
  g.d = row.d = d; row.x = o.x; row.z = o.z; row.yaw = o.yaw;
}
// A game: one horde and its ball. places: who carries at each of the `crew` places; list: everybody of the horde, back: those who walk behind, the front one first;
// joined: how many have left the burrow, full: the crew's places have all been taken once, few: not enough of them are left to lift it; hands, lie, wob, alone: seconds; left: metres this roll still has; struck: whom it has hit.
function make(c, e, m, h) {
  const R = rule(c, 'ball');
  const row = { id: h.id, pathId: h.pathId, skin: h.skin ?? 'pumpkin', d: 0, x: e.x, z: e.z, yaw: e.yaw, r: R.r, state: 'carried', crew: 0, of: R.crew, rolled: 0, v: 0, kicks: 0, hits: 0, great: false, lift: 0, held: false };
  const g = { row, h, route: m.route, d: 0, places: Array(R.crew).fill(null), list: [], back: [], joined: 0, full: false, few: false, lifted: 0, relay: 0, hands: 0, wob: 0, alone: 0, left: 0, struck: new Set(), pace: 1.5 };
  rows(c, 'ball').push(row);
  return own(c, 'ball')[h.id] = g;
}
function letGo(g) { for (const e of g.places) if (e && e.trick === 'carry') e.trick = null; g.places.fill(null); g.row.crew = 0; }
function lies(g) { const row = g.row; row.state = 'lying'; row.v = 0; row.lift = 0; row.held = false; g.hands = g.alone = 0; }
function fall(c, g, by) {
  letGo(g); lies(g);
  c.emit('ballDrop', { id: g.row.id, skin: g.row.skin, x: g.row.x, z: g.row.z, by });
}
function gone(c, g) {
  letGo(g);
  g.row.state = 'gone';
  const list = c.s.wild.ball;
  list.splice(list.indexOf(g.row), 1);
}
// Who can get his hands under a lying ball.
const under = (c, g) => g.list.filter(e => standing(e) && !e.dusty && dist2(e, g.row) < rule(c, 'ball').hands ** 2);
// dir: 1 down the road, -1 back up it. The ring has closed (or is a hair from it): the great one.
function kick(c, g, dir, great = g.row.lift >= rule(c, 'ball').early) {
  const R = rule(c, 'ball'), K = great ? R.great : R.roll, row = g.row;
  // (The great one goes out from under their hands: whoever had them there goes down with it.)
  if (great) for (const e of row.state === 'lying' ? under(c, g) : g.places) if (standing(e)) { down(c, e, c.mob.get(e), K.down); e.trick = 'bowled'; }
  letGo(g);
  row.state = 'roll'; row.great = great; row.v = K.v * dir; row.hits = 0; row.lift = 0; row.kicks++;
  g.left = K.run * (row.skin === 'snow' ? 1.15 : 1);
  g.struck.clear();
  c.emit('ballKick', { id: row.id, skin: row.skin, great, up: dir < 0, x: row.x, z: row.z });
}
function strike(c, g, e, K) {
  const row = g.row, m = c.mob.get(e);
  if (e.dusty) settle(c, e, 'ball');
  g.struck.add(e.id);
  if (m.wild === 'plank') ballPush(c, e, Math.sign(row.v));
  if (!e.boss) pays(c, m, K.down);
  blow(c, e, e.boss ? K.boss : e.elite ? K.elite : K.share, row.x, row.z);
  if (e.hp > 0) { down(c, e, m, K.down); if (m.wild === 'ball') e.trick = 'bowled'; }
  row.hits = g.struck.size;
}
function roll(c, g) {
  const R = rule(c, 'ball'), row = g.row, K = row.great ? R.great : R.roll;
  // It is fastest as it leaves his foot and dies down at the end.
  const step = Math.min(g.left, Math.abs(row.v) * Math.min(1, 0.35 + g.left / K.run) * DT);
  g.left -= step; row.rolled += step;
  if (row.skin === 'snow') row.r = Math.min(R.r * 1.5, row.r + 0.012 * step);
  let to = g.d + Math.sign(row.v) * step;
  if (to >= g.route.length - 1) {
    to = g.route.length - 1;
    row.v = -Math.abs(row.v);
    g.left = Math.min(R.back.run, Math.max(g.left, R.back.near));
    g.struck.clear();
    c.emit('ballBounce', { id: row.id, x: row.x, z: row.z });
  }
  // (Off the burrow's rim as well, back into them.)
  if (to <= 0.5 && row.v < 0) {
    to = 0.5; row.v = -row.v;
    g.left = Math.min(R.back.run, Math.max(g.left, R.back.near));
    c.emit('ballBounce', { id: row.id, x: row.x, z: row.z });
  }
  put(g, to);
  // (One after another, the nearest first: a packed crowd goes over like a drum roll and not like a light switch.)
  const met = c.grid.near(row.x, row.z, K.hit * row.r / R.r, []).filter(e => e.hp > 0 && !e.flying && !e.airborne && !e.slick && !g.struck.has(e.id) && (!e.hidden || e.dusty));
  met.sort((a, b) => dist2(a, row) - dist2(b, row) || a.id - b.id).length = Math.min(met.length, K.tick, K.most - g.struck.size);
  for (const e of met) strike(c, g, e, K);
  // (So many bodies stop it: a plain kick gets stuck half way through the crowd, a great one goes out at its other end.)
  if (g.struck.size >= K.most) g.left = Math.min(g.left, R.stuck);
  if (g.left > 1e-6) return;
  const prize = row.great && row.hits > R.roll.most ? drop(c, row.x, row.z, R.prize.base + R.prize.stage * c.s.chapter, 0) : 0;
  c.emit('ballStop', { id: row.id, n: row.hits, great: row.great, x: row.x, z: row.z, ...(prize && { prize }) });
  if (row.kicks >= R.kicks) burst(c, g); else lies(g);
}
function burst(c, g) {
  const row = g.row, B = rule(c, 'ball').burst;
  c.emit('ballBurst', { id: row.id, skin: row.skin, x: row.x, z: row.z });
  if (row.skin === 'snow') {
    for (const e of c.grid.near(row.x, row.z, B.snow.r, [])) if (e.hp > 0 && !e.flying && !e.slick) {
      blow(c, e, e.boss ? B.snow.boss : B.snow.share, row.x, row.z);
      if (e.hp > 0) down(c, e, c.mob.get(e), B.snow.down);
    }
  } else if (row.skin === 'melon') c.s.pools.push({ id: newId(c), x: row.x, z: row.z, r: B.melon.r, t: B.melon.time, dur: B.melon.time });
  else drop(c, row.x, row.z, B.pumpkin.base + B.pumpkin.stage * c.s.chapter, 0);
  gone(c, g);
}
// On their heads: free places are taken from behind, one at a time; with too many empty it falls.
function carried(c, g) {
  const R = rule(c, 'ball'), row = g.row, P = g.places;
  for (let i = 0; i < P.length; i++) if (P[i] && P[i].hp <= 0) P[i] = null;
  // (A frozen one stands there with it on his head.)
  const walk = P.filter(standing).length, up = P.filter(e => e && !e.stunned).length, dead = P.filter(e => !e).length, late = strengthOf(c.s) >= R.sturdy.from;
  row.crew = up;
  if (!g.full || dusty(g)) {
    // (In the dust it goes with the middle one of them.)
    const at = P.filter(Boolean).map(e => e.d).sort((a, b) => a - b);
    if (at.length) put(g, Math.max(g.d, at[at.length >> 1]));
    return;
  }
  // (Later on a place somebody was shot out of counts for less than one that lies toppled: the ball comes down by his hand, not ten times by the towers'.)
  if (P.length - up - (late ? dead * (1 - R.sturdy.dead) : 0) >= Math.min(R.drop + R.more * g.lifted, R.most) || up <= (late ? R.sturdy.left : 0)) { fall(c, g, P.some(e => e?.stunned) ? 'topple' : 'crew'); return; }
  if ((g.relay += DT) >= R.relay) {
    const i = P.indexOf(null), next = i < 0 ? null : g.back.find(e => standing(e) && !e.dusty && e.trick === null && g.d - e.d < R.reach && c.mob.get(e).held !== 1);
    if (next) { g.relay = late ? R.relay * (1 - R.sturdy.relay) : 0; P[i] = next; next.trick = 'carry'; } else g.relay = R.relay;
  }
  // Somebody stands in their way: it waits on their shoulders.
  row.held = P.some(e => e && c.mob.get(e).held === 1);
  if (!row.held && walk) put(g, Math.min(Math.max(g.d, g.end), g.d + DT * g.pace * R.pace * (R.tired + (1 - R.tired) * walk / R.crew)));
  if (g.d < g.route.length - 0.8) return;
  openDoor(c, R.ram);
  c.emit('ballRam', { id: row.id, skin: row.skin, x: row.x, z: row.z, time: R.ram });
  gone(c, g);
}
// He ran into it: it goes away from him, the way he ran.
function kicked(c, g) {
  const K = rule(c, 'ball').kick, h = c.s.hero, row = g.row, far = Math.sqrt(dist2(h, row));
  if (h.speed < K.v || far >= K.r) return false;
  const fx = Math.sin(row.yaw), fz = Math.cos(row.yaw), ran = Math.sin(h.yaw) * fx + Math.cos(h.yaw) * fz, from = ((row.x - h.x) * fx + (row.z - h.z) * fz) / (far || 1);
  // (He runs at it, not past it: whoever goes round it to its other side brushes it and nothing more.)
  if (Math.sin(h.yaw) * (row.x - h.x) + Math.cos(h.yaw) * (row.z - h.z) < K.aim * far) return false;
  kick(c, g, ran + from >= 0 ? 1 : -1);
  return true;
}
function lying(c, g) {
  const R = rule(c, 'ball'), row = g.row, by = under(c, g), need = strengthOf(c.s) >= R.sturdy.from ? R.sturdy.lift : R.lift;
  g.few = g.h.spawned >= g.h.count && g.list.filter(e => e.hp > 0).length < need;
  g.hands = by.length >= need ? g.hands + DT : Math.max(0, g.hands - 2 * DT);
  row.lift = Math.min(1, g.hands / R.wait);
  if (by.length && !g.few) g.alone = 0;
  else if ((g.alone += DT) > R.rot) { c.emit('ballRot', { id: row.id, x: row.x, z: row.z }); gone(c, g); return; }
  if (g.hands < R.wait) return;
  row.state = 'wobble'; g.wob = 0;
  by.sort((a, b) => dist2(a, row) - dist2(b, row) || a.id - b.id).slice(0, R.crew).forEach((e, i) => { g.places[i] = e; e.trick = 'carry'; });
  c.emit('ballLift', { id: row.id, x: row.x, z: row.z, time: R.wobble });
}
export const ball = {
  join(c, e, m, h) {
    const g = own(c, 'ball')[h.id] ?? make(c, e, m, h), i = g.full ? -1 : g.places.indexOf(null);
    g.list.push(e);
    m.w = { g, rank: 0 };
    if (i >= 0 && g.row.state === 'carried') { g.places[i] = e; e.trick = 'carry'; }
    if (++g.joined >= Math.min(h.count, rule(c, 'ball').crew)) g.full = true;
  },
  tick(c) {
    for (const g of games(c)) {
      const row = g.row;
      for (const e of g.list) if (e.trick === 'bowled' && !e.stunned) e.trick = null;
      if (row.state === 'gone') continue;
      // (A file of boards before them on the same road, sim/wild/plank.js: nobody gets past it.)
      g.end = g.route.length;
      for (const q of c.s.wild.plank ?? []) if (q.pathId === row.pathId && q.back.d > g.d) g.end = Math.min(g.end, q.back.d - rule(c, 'ball').train);
      // The ones behind, in the order they walk in, four times a second.
      if (c.tick % 15 === 0) {
        g.list = g.list.filter(e => e.hp > 0);
        g.back = g.list.filter(e => e.trick !== 'carry').sort((a, b) => b.d - a.d || a.id - b.id);
        g.back.forEach((e, i) => { c.mob.get(e).w.rank = i; });
      }
      if (row.state === 'roll') roll(c, g);
      else if (row.state === 'carried') carried(c, g);
      else if (kicked(c, g)) continue;
      else if (row.state === 'lying') lying(c, g);
      else if ((g.wob += DT) >= rule(c, 'ball').wobble) {
        row.state = 'carried'; row.lift = 0; g.lifted++; g.relay = 0;
        c.emit('ballUp', { id: row.id, x: row.x, z: row.z });
      }
    }
  },
  pace(c, e, m, route, n) {
    const { g, rank } = m.w, R = rule(c, 'ball');
    // (Too few to lift it again: they leave it where it lies.)
    if (m.holdRun > c.tick || g.row.state === 'gone' || g.few) return n;
    if (e.dusty) return g.end < g.route.length ? Math.max(0, Math.min(n, (g.end - e.d) / DT)) : n;
    g.pace = n;
    // (Somebody stands in their way: they all press up against him, sim/hands.js holdCap stops each of them.)
    if (g.row.held) return n;
    if (e.trick === 'carry') return Math.max(0, Math.min(n * 2.5, (g.d + 0.85 * Math.cos((g.places.indexOf(e) + 0.5) / R.crew * Math.PI * 2) - e.d) / DT));
    if (e.d > g.d) return n;
    // (A ball on its way up the road pushes nobody forward: who is behind it stands and stares.)
    return Math.max(0, Math.min(n * 1.8, (g.d - R.behind - R.each * rank - e.d) / DT));
  },
  // A carrier stands at its place round the ball. (From the road's middle, for a toppled one is not put on its road again this tick.)
  place(c, e, m) {
    if (e.trick !== 'carry') return;
    const { g } = m.w, o = sampleRoute(m.route, e.d, AT), r = g.row.r * 0.8 * Math.sin((g.places.indexOf(e) + 0.5) / g.places.length * Math.PI * 2);
    e.x = o.x + r * Math.cos(o.yaw); e.z = o.z - r * Math.sin(o.yaw);
  },
  take(c, e, m, p) {
    const { g } = m.w, R = rule(c, 'ball');
    if (e.trick === 'carry') return strengthOf(c.s) >= R.sturdy.from ? R.sturdy.under : R.under;
    if (g.row.state !== 'carried' || e.d > g.d || p.by === 'dot') return 1;
    const t = c.towerById.get(p.owner) ?? (p.owner === 'hero' ? c.s.hero : null);
    return t && Math.sin(e.yaw) * (t.x - e.x) + Math.cos(e.yaw) * (t.z - e.z) > 0 ? R.shield : 1;
  },
  lost(c, e, m) { const P = m.w.g.places, i = P.indexOf(e); if (i >= 0) P[i] = null; },
  pot(c, pool) { for (const g of games(c)) if (g.row.state === 'carried' && !dusty(g) && dist2(g.row, pool) < pool.r ** 2) fall(c, g, 'pot'); },
  // A log that reaches it is the great kick.
  log(c, log) {
    for (const g of games(c)) {
      if (g.row.state === 'gone' || g.row.state === 'roll' || dusty(g) || dist2(g.row, log) >= 2) continue;
      if (g.row.state === 'carried') fall(c, g, 'log');
      kick(c, g, log.dir, true);
    }
  },
};
