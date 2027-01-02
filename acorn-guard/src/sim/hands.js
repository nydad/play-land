// 6.0.0 길막, 꿀범벅, 문 앞 3초 (data/v6/hands.js HANDS; owner: HANDS; docs/V6.md section 14). Every call is made only in a flagged run (c.v6); a part of the table
// that is null answers as 4.0.0 did. Nothing here draws from c.rng and nothing is saved: a checkpoint is a wave's start, and handsReset clears it all.
// Events: holdStart, holdBeat, holdEnd; doorStart, doorSaved; `honey` gains n and refund (sim/combat.js); `kill` gains paid (sim/economy.js).
import { DT, HONEY } from '../data/constants.js';
import { dec, dist2, nearestOnRoute } from './world.js';
import { status } from './enemies.js';
import { honeyRadius } from './combat.js';
import { biteOf } from './economy.js';
import { settle } from './dust.js';
import { doorOpen } from './wild/index.js';

const ticks = s => Math.round(s / DT);

// ---- 길막 ----
// c.hold (made by holdTick): on: his feet are planted in the road; held: the bodies he stops, the front one first; left: his strength, 1 to 0; stop: road id ->
// the metre of that road he stands at; ax, az: where he planted them; still, rest: clocks. A body's m.held is absent or 0, 1 (held now) or 2 (had its turn,
// never again), m.holdSlot its place in the queue, m.holdPaid and m.holdRun the ticks until which it pays double and runs.
const small = e => (e.type === 'ant' || e.type === 'mouse' || e.type === 'spiderling') && !e.flying && !e.decoy;
// The top of enemies.js moveEnemies.
export function holdTick(c) {
  if (c.door?.length) doorTick(c);
  const R = c.v6.hands?.hold;
  if (!R) return;
  const h = c.s.hero;
  const b = c.hold ??= { on: false, held: [], left: 1, peak: 0, t: 0, still: 0, rest: 0, ax: 0, az: 0, stop: new Map(), beat: 0, told: 0, silent: 0 };
  b.rest = dec(b.rest, DT);
  const fight = c.s.phase === 'wave' && c.s.enemies.length > 0;
  if (!b.on) {
    b.left = Math.min(1, b.left + R.refill * DT);
    b.still = fight && h.speed < R.slow ? b.still + DT : 0;
    if (b.still >= R.still) plant(c, b, R);
    return;
  }
  const list = b.held;
  let n = 0;
  for (const e of list) if (e.hp > 0) { c.mob.get(e).holdSlot = n; list[n++] = e; }
  list.length = n;
  if (!fight || (h.x - b.ax) ** 2 + (h.z - b.az) ** 2 > R.slip ** 2) { letGo(c, b, R, false); return; }
  if (!n) { b.left = Math.min(1, b.left + R.refill * DT); return; }
  b.peak = Math.max(b.peak, n);
  b.t += DT;
  b.left -= DT * (R.base + R.each * n);
  if (b.left <= 0) { letGo(c, b, R, true); return; }
  // What is heard and felt while it lasts: a knock as the crowd grows, a quicker one in the last quarter.
  const last = b.left < 0.25;
  if (c.tick - b.beat >= (last ? 12 : 8) && (last || n > b.told) && b.peak >= R.min) { b.beat = c.tick; b.told = n; c.emit('holdBeat', { n, left: b.left, x: h.x, z: h.z }); }
}
// His feet are planted: where he stands on every open road under him. Nobody is held near a burrow or at the door.
function plant(c, b, R) {
  const h = c.s.hero;
  b.stop.clear();
  for (const id of c.s.openPaths) {
    const road = c.paths.get(id);
    if (!road || road.air) continue;
    const at = nearestOnRoute(road, h.x, h.z);
    if (at.dist <= R.road && at.at > R.mouth && at.at < road.length - R.door) b.stop.set(id, at.at);
  }
  b.on = b.stop.size > 0 && !b.rest;
  if (b.on) { b.ax = h.x; b.az = h.z; b.peak = b.t = b.told = 0; b.beat = c.tick; }
}
// The crowd is free again: he stepped away, or it bowled him over.
function letGo(c, b, R, over) {
  const h = c.s.hero, n = b.held.length, late = 1 - Math.max(0, b.left), real = b.peak >= R.min && (over || late >= R.least);
  for (const e of b.held) {
    const m = c.mob.get(e);
    m.held = real || over ? 2 : 0;
    if (!real) continue;
    if (over) { m.holdRun = c.tick + ticks(R.burstT); continue; }
    m.holdPaid = c.tick + ticks(R.payFor);
    const time = R.topple * late;
    if (!e.stunned) status(c, e, 'stun', true);
    e.stunned = Math.max(e.stunned, time);
  }
  if (real) {
    c.emit('holdEnd', { n, peak: b.peak, late, over, t: b.t, x: h.x, z: h.z, ids: b.held.map(e => e.id) });
    if (over) b.silent = c.tick + ticks(R.silent);
  }
  // (A few that got past him cost a short breath and no more; a passer-by keeps what strength he had.)
  if (real || over) { b.rest = real && over ? R.overRest : R.rest; b.left = 1; }
  b.held.length = 0; b.on = false; b.still = 0;
}
// Body e would walk to `to` metres of its road this tick: where the hold lets it go. Asked only while c.hold?.on.
export function holdCap(c, e, m, to) {
  const b = c.hold, stop = b.stop.get(e.pathId);
  if (stop === undefined || m.held === 2 || !small(e)) return to;
  const R = c.v6.hands.hold;
  if (m.held !== 1) {
    // (One that is already at his feet has passed.)
    if (e.d > stop - 0.3 || to < stop - R.gap - b.held.length / R.perMetre) return to;
    if (!b.held.length && !b.t) c.emit('holdStart', { x: c.s.hero.x, z: c.s.hero.z });
    m.held = 1; m.holdSlot = b.held.length;
    b.held.push(e);
    if (e.dusty) settle(c, e, 'hold');
  }
  return Math.max(e.d, Math.min(to, stop - R.gap - m.holdSlot / R.perMetre));
}
// The pace of a body that was held (m.held), after dustPace: the run after an over-hold.
export const holdPace = (c, e, m, nominal) => m.holdRun > c.tick ? nominal * c.v6.hands.hold.burst : nominal;
// economy.js deaths: how many times its acorns a body that was held (m.held) pays.
export const holdPay = (c, m) => m.held === 1 || m.holdPaid >= c.tick ? c.v6.hands.hold.pay : 1;
// Is somebody held at this moment? (CARDS: no gift opens then.)
export const holding = c => !!c.hold?.held.length;
// combat.js act: his boomerang rests (he was bowled over).
export const heroSilent = c => c.hold?.silent > c.tick;
// What the screen reads (sim.hold): { on, left, n, peak, x, z, held (the bodies, the front one first) } while he is planted in a road; { on: false, tired: seconds } while he stands in one and has to catch
// his breath first; null otherwise.
export function holdState(c) {
  const b = c.hold, h = c.s.hero;
  if (!b) return null;
  if (b.on) return { on: true, left: b.left, n: b.held.length, peak: b.peak, x: h.x, z: h.z, held: b.held };
  return b.rest && b.still >= c.v6.hands.hold.still && b.stop.size ? { on: false, tired: b.rest, left: 1, n: 0, peak: 0, x: h.x, z: h.z } : null;
}

// ---- 꿀범벅 ----
const living = e => e.hp > 0;
// Where a pot thrown now would fall: a dazed leader, a circle of crowdOverBoss and more, a leader, the animal asked for, the fullest circle. Writes n (bodies in the
// circle) and boss (the leader it is meant for) into `out`; returns the body, or null when nobody is in reach.
const pick = { n: 0, boss: false };
function aimPot(c, targetId, out) {
  const P = c.v6.hands.pot, h = c.s.hero, r = honeyRadius(c);
  const inReach = e => e && e.hp > 0 && !e.slick && dist2(e, h) <= (HONEY.reach + e.size) ** 2;
  let boss = null, dazed = null;
  for (const hud of c.s.bosses) {
    const e = c.enemyById.get(hud.id);
    if (!inReach(e)) continue;
    if (!boss || dist2(e, h) < dist2(boss, h)) boss = e;
    if (e.staggerT > 0 && (!dazed || dist2(e, h) < dist2(dazed, h))) dazed = e;
  }
  let best = null, n = 0;
  if (!dazed) {
    // The circle it had keeps the aim until another holds clearly more, so the ring on the ground does not jump about a crowd. In a big crowd every second or third
    // body is asked: its neighbour's circle is the same one.
    const list = c.grid.near(h.x, h.z, HONEY.reach, c.neighbors), step = 1 + Math.floor(list.length / 40), last = c.pot?.id;
    let kept = null, held = 0;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.hp <= 0 || (i % step && e.id !== last)) continue;
      const count = c.grid.count(e.x, e.z, r, living);
      if (e.id === last) { kept = e; held = count; }
      if (count > n || (count === n && best && e.id < best.id)) { best = e; n = count; }
    }
    if (kept && held * 1.15 + 1 >= n) { best = kept; n = held; }
  }
  const wanted = targetId === undefined ? null : c.enemyById.get(targetId);
  const e = dazed ?? (n >= P.crowdOverBoss ? best : boss ?? (inReach(wanted) ? wanted : best));
  out.boss = !!e?.boss;
  out.n = !e ? 0 : e === best ? n : c.grid.count(e.x, e.z, r, living);
  return e;
}
// combat.js startHoney: the body the pot is thrown at, or null for honeyCenter's own choice.
export const potTarget = (c, targetId) => c.v6.hands?.pot ? aimPot(c, targetId, pick) : null;
// startHoney: refuse the throw ('noTarget', nothing spent) when `center` is nobody.
export const potRefuses = (c, center) => !!c.v6.hands?.pot && !center;
// startHoney: seconds until the next pot when this one caught `n`; 0: the usual clock.
export function potRefund(c, n) {
  for (const [count, time] of c.v6.hands?.pot?.refund ?? []) if (n >= count) return time;
  return 0;
}
// index.js tick, after the log's preview: keeps the pot's preview fresh, only while the pot is ready and somebody walks.
export function potTick(c) {
  const P = c.v6.hands?.pot, s = c.s;
  if (!P) return;
  if (s.hero.honeyCd > 1e-9 || !s.enemies.length || (s.phase !== 'wave' && s.phase !== 'countdown')) { c.pot = null; return; }
  if (c.tick % P.ringEvery && c.pot) {
    // Between two looks the ring walks with its body.
    const e = c.enemyById.get(c.pot.id);
    if (e) { c.pot.x = e.x; c.pot.z = e.z; return; }
  } else if (c.tick % P.ringEvery) return;
  const e = aimPot(c, undefined, pick);
  c.pot = e ? { id: e.id, x: e.x, z: e.z, r: honeyRadius(c), n: pick.n, boss: pick.boss } : null;
}
// sim.potAim(): { x, z, r, n, boss } or null.
export const potAim = c => c.pot ?? null;

// ---- 문 앞 3초 ----
// c.door: the bodies that gnaw now (an ordinary one holds a seat). m.door: s left of its gnawing, m.doorAge: s it has stood at the door, m.doorOn: it is on the list.
function doorTick(c) {
  let keep = 0;
  for (const e of c.door) {
    const m = c.mob.get(e);
    // Felled, or knocked back from the door: its place is free, and it keeps the time it has used.
    if (e.hp > 0 && !m.dead && e.d >= m.route.length) c.door[keep++] = e;
    else { m.doorOn = false; if (!m.dead) e.gnaw = undefined; }   // (a felled one keeps its mark for the picture of its fall)
  }
  c.door.length = keep;
}
// economy.js leaks, a body at its road's end, before anything else is done with it. true: it gnaws (e.gnaw) and stays on the field this tick.
export function doorHolds(c, e, m) {
  const D = c.v6.hands?.door;
  // (wild: a door a ball has knocked open holds nobody; a baby spider slips in under it.)
  if (!D || doorOpen(c) || e.type === 'spiderling' || e.decoy || e.slick || e.breach || e.type === 'toad') return false;
  const time = e.boss ? D.boss : D.time, list = c.door ??= [];
  if (!m.doorOn) {
    if (!e.boss) {
      let seats = 0;
      for (const o of list) if (!o.boss) seats++;
      if (seats >= D.seats) return false;
    }
    m.doorOn = true;
    list.push(e);
    if (m.door === undefined) { m.door = time; m.doorAge = 0; c.emit('doorStart', { id: e.id, enemy: e.type, boss: e.boss, x: e.x, z: e.z, time }); }
  }
  m.doorAge += DT;
  const near = dist2(c.s.hero, e) <= (D.near + (e.boss ? 1 : 0)) ** 2;
  if (!e.frozen && !e.stunned && !(e.staggerT > 0)) m.door -= DT * (near ? D.ease : 1);
  if (m.door <= 1e-9 || m.doorAge >= (e.boss ? D.bossMost : D.most) - 1e-9) { m.doorOn = false; list.splice(list.indexOf(e), 1); return false; }
  e.gnaw = m.door / time;
  if (e.boss) m.doorBite = biteOf(c, e);   // (by the health it has: nothing is left of it when it falls)
  return true;
}
// economy.js deaths: a body that was gnawing (e.gnaw) fell before it bit.
export function doorSaved(c, e, m) {
  c.emit('doorSaved', { id: e.id, enemy: e.type, boss: e.boss, points: m.doorBite ?? biteOf(c, e), x: e.x, z: e.z });
}

// A restore, a stage's start and a wave that starts on an empty field (docs/V6.md section 12, 비우기).
export function handsReset(c) { c.hold = null; c.pot = null; if (c.door) c.door.length = 0; }
