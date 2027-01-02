// 6.0.0 G5 the rule cards (data/v6/cards.js, docs/V6.md section 6): what each card does on the field. Only a run with c.v6 owns one.
// Rules every card keeps:
//  - It is seen: every effect says cardEffect(c, id, {...}), at most CARD_PLAY.cuesPerTick a tick and cuesPerSecond a second for one card.
//  - No endless chain: a body a card's own hit felled (`by` 'card') never sets off another card, and all cards together strike at most
//    CARD_PLAY.hitsPerTick bodies a tick.
//  - Nothing but 싹쓸이 잔치's falling acorns (economy.drop) draws from c.rng, and nothing is saved: c.rc is made anew at every wave start and after every restore, so a reload plays a wave as it began.
//  - The common path is a look at c.special (one property) or at c.ruled; a grid query only when a card really fires.
import { DT, TRAP } from '../data/constants.js';
import { CARD_PLAY as P } from '../data/v6/cards.js';
import { cardEffect } from './perks.js';
import { hit, payload, poison, stopFor, frostResist, slowFor, markFor } from './combat.js';
import { addSlow, status } from './enemies.js';
import { huntable } from './roles.js';
import { towerMemory } from './towers.js';
import { cratePurse, drop } from './economy.js';
import { formMarks, formOf, linkOpen } from './combine.js';
import { dist2, nearestOnRoute, position, sampleRoute, newId } from './world.js';

const ticks = seconds => Math.round(seconds / DT);
const of = (row, n) => Array.isArray(row) ? row[Math.min(row.length, n) - 1] : row;
const fresh = c => ({ gen: c.s.gen, tower: new Map(), tick: -1, hits: 0, cues: Object.create(null), said: Object.create(null), falls: [], popAt: -1e9, kicks: 0, rained: false, barn: c.s.barn.hp,
  angryAt: -1e9, rollers: [], key: null, src: null, depth: 0, linkAt: -1e9 });
// 6.0.0 합체 (sim/combine.js formOf): `big` is false or the card's row in its big form, and R the row the effect plays by; the cue then says form: true.
// Wave start (awaken.resetAbilities) and, by the generation, a restore.
export function resetRules(c) { c.rc = null; }
function memory(c) {
  let rc = c.rc;
  if (!rc || rc.gen !== c.s.gen) { rc = c.rc = fresh(c); if (c.s.cardMarks) marks(c, rc); }
  if (rc.tick !== c.tick) { rc.tick = c.tick; rc.hits = 0; rc.cues = Object.create(null); }
  return rc;
}
// The card whose blows follow now, and how deep in a chain (0: a tower set it off, 1: another card's fall did). Each body it strikes remembers both, so its
// fall knows what felled it (ruleKill, combine.js linkOpen).
function act(rc, card, depth = 0) { rc.src = card; rc.depth = depth; }
const mind = (c, rc, e) => { const m = c.mob.get(e); m.src = rc.src; m.depth = rc.depth; };
function counters(rc, id) {
  let row = rc.tower.get(id);
  if (!row) rc.tower.set(id, row = { split: 0, roll: 0, shot: 0, loud: -1e9, rattle: 0, five: -1e9, help: -1e9, pulses: 0 });
  return row;
}
function cue(c, rc, id, fields) {
  const n = rc.cues[id] = (rc.cues[id] ?? 0) + 1, sec = Math.floor(c.tick * DT);
  const row = rc.said[id]?.sec === sec ? rc.said[id] : rc.said[id] = { sec, n: 0 };
  if (n <= P.cuesPerTick && ++row.n <= P.cuesPerSecond) cardEffect(c, id, fields);
}
// A card's own blow: `share` of the body's full health (CARD_PLAY.elite of it on a crowned one, .boss on a leader), no matchup, no armour.
const part = e => e.boss ? P.boss : e.elite ? P.elite : 1;
function strike(c, rc, e, share, x, z, owner = null, dtype = 'crush') {
  if (e.hp <= 0 || e.slick || rc.hits >= P.hitsPerTick) return false;
  rc.hits++; mind(c, rc, e);
  hit(c, e, payload(c, owner, null, null, e.maxHp * share * part(e), dtype, true, 'card'), x, z, 1, true);
  return true;
}
// A card's blow that is a piece of a tower's own shot: its damage type, its prey, its credit.
function echo(c, rc, e, p, scale, x, z) {
  if (e.hp <= 0 || e.slick || rc.hits >= P.hitsPerTick) return false;
  rc.hits++; mind(c, rc, e);
  hit(c, e, { ...p, by: 'card', crit: false, splash: 0, burst: null, shards: 0, ember: null, shower: null, line: 0, poison: 0, stun: 0, knock: 0, spread: 0 }, x, z, scale, false);
  return true;
}
// A stop under the game's own rules (resistance, the rest after the last one).
export function halt(c, e, time, what) {
  const m = c.mob.get(e);
  if (e.boss || e.hp <= 0 || (m.controlImmune > 0 && !m.sheetStop && !e.frozen && !e.stunned)) return false;
  const t = stopFor(c, e, m, time * frostResist(e, c));
  if (t <= 0) return false;
  if (!e[what]) status(c, e, what === 'frozen' ? 'frozen' : 'stun', true);
  e[what] = Math.max(e[what], t); m.sheetStop = false;
  return true;
}
function shove(c, e, distance) {
  const m = c.mob.get(e), ox = e.x, oz = e.z, d = Math.min(e.d, distance);
  if (d <= 0) return;
  e.d -= d; position(e, c.paths.get(e.pathId), m); c.grid.moved(e, ox, oz);
  c.events.push({ type: 'knock', id: e.id, dist: d });
}
// The `n` bodies nearest a point that pass `ok`, by distance, then id.
const ground = e => e.hp > 0 && !e.flying && !e.airborne, seen = e => e.hp > 0 && !(e.hidden && !e.revealed) && !e.blur && !e.high;
function nearest(c, x, z, r, n, ok, out = []) {
  const near = c.grid.near(x, z, r, c.cardNear ??= []);
  for (const e of near) if (ok(e)) out.push(e);
  const d2 = e => (e.x - x) ** 2 + (e.z - z) ** 2;
  out.sort((a, b) => d2(a) - d2(b) || a.id - b.id);
  if (out.length > n) out.length = n;
  return out;
}
const ids = list => list.map(e => e.id);

// ---- a tower's shot lands (combat.impact; the blast and the hit are done) ----
export function shotLanded(c, q, m, p) {
  const k = c.special, t = c.towerById.get(p.owner);
  if (!t) return;
  if (p.family === 'sling' && k.splitCone) {
    const rc = memory(c), row = counters(rc, t.id), big = formOf(c, t, 'splitCone'), R = big || P.splitCone;
    if (++row.split % of(R.every, k.splitCone) === 0) {
      const list = nearest(c, m.tx, m.tz, R.r, R.pieces, e => e.id !== q.targetId && seen(e));
      act(rc, 'splitCone');
      for (const e of list) echo(c, rc, e, p, R.of, m.tx, m.tz);
      if (list.length) cue(c, rc, 'splitCone', { x: m.tx, z: m.tz, r: R.r, towerId: t.id, ids: ids(list), ...(big && { form: true }) });
    }
  } else if (p.family === 'cannon' && q.kind !== 'spike') {
    if (k.honeyFire) lightHoney(c, m.tx, m.tz, p.splash);
    if (k.rollNut) {
      const rc = memory(c), row = counters(rc, t.id), big = formOf(c, t, 'rollNut'), R = big || P.rollNut;
      if (++row.roll % of(R.every, k.rollNut) === 0 && rc.rollers.length < R.most) {
        const road = roadAt(c, m.tx, m.tz);
        if (road) {
          const d1 = Math.max(0, road.d - of(R.length, k.rollNut)), end = sampleRoute(road.route, d1, {});
          rc.rollers.push({ route: road.route, d: road.d, end: d1, p, row: R, left: R.hits, hit: new Set() });
          cue(c, rc, 'rollNut', { x: m.tx, z: m.tz, r: R.width, towerId: t.id, pathId: road.route.id, d0: road.d, d1, time: (road.d - d1) / R.speed, tx: end.x, tz: end.z, ...(big && { form: true }) });
        }
      }
    }
  }
}
function roadAt(c, x, z) {
  let best = null, gap = 4;
  for (const id of c.s.openPaths) {
    const route = c.paths.get(id);
    if (!route || route.air) continue;
    const near = nearestOnRoute(route, x, z);
    if (near.dist < gap) { gap = near.dist; best = { route, d: near.at }; }
  }
  return best && best.d > 1 ? best : null;
}
// 꿀불: the first shell or beam that touches a pool of honey lights it for as long as the honey lasts (a 'fire' ground field, awaken.js).
function lightHoney(c, x, z, r) {
  for (const pool of c.s.pools) {
    if (pool.lit || (pool.x - x) ** 2 + (pool.z - z) ** 2 > (pool.r + r) ** 2) continue;
    pool.lit = true;
    const n = c.special.honeyFire, p = payload(c, 'hero', 'hero', null, 0, 'fire', false, 'fire');
    if (c.fields.length >= 64) c.fields.shift();
    c.fields.push({ kind: 'fire', owner: 'hero', x: pool.x, z: pool.z, r: pool.r, t: pool.t, clock: 0, period: 0.5, p, slow: 0, freeze: 0, flat: 0,
      pct: of(P.honeyFire.pct, n), bossPct: P.honeyFire.bossPct, honey: true });
    cue(c, memory(c), 'honeyFire', { x: pool.x, z: pool.z, r: pool.r, time: pool.t });
  }
}
// ---- a tower's hit (combat.hit; the body may be dead already) ----
const BIT = { sling: 1, cannon: 2, trap: 4, fountain: 8, hive: 16, shroom: 32, mirror: 64, dandelion: 128, scarecrow: 256 };
export function towerHit(c, e, m, p) {
  const k = c.special;
  if (k.threeHits && e.hp > 0) {
    const now = c.tick, bit = BIT[p.family] ?? 0;
    if (!(m.trio > 0) || now - m.trioAt > ticks(P.threeHits.window)) { m.trio = 0; m.trioAt = now; }
    if (!(m.trio & bit) && !(now < m.trioRest)) {
      m.trio |= bit;
      let n = 0;
      for (let b = m.trio; b; b &= b - 1) n++;
      if (n >= P.threeHits.families) {
        const rc = memory(c), families = Object.keys(BIT).filter(f => m.trio & BIT[f]);
        m.trio = 0; m.trioRest = now + ticks(P.threeHits.rest);
        act(rc, 'threeHits');
        if (strike(c, rc, e, of(P.threeHits.share, k.threeHits), e.x, e.z, p.owner)) cue(c, rc, 'threeHits', { x: e.x, z: e.z, r: 0, towerId: p.owner, id: e.id, families });
      }
    }
  }
  if (k.venomZap && p.dtype === 'elec' && !(c.tick < m.zapRest)) {
    const big = formOf(c, c.towerById.get(p.owner) ?? null, 'venomZap'), R = big || P.venomZap;
    // (찌릿찌릿 번짐: a bolt stings by itself, and the next one pops what it left.)
    if (!e.poison) { if (big && e.hp > 0) poison(c, e, 1, p.dmg * R.sting, R.max, 0, p.owner); return zapped(c, e, k, p); }
    m.zapRest = c.tick + ticks(R.rest);
    const rc = memory(c), pool = m.pool, power = pool.dps * pool.stacks * pool.t * of(R.of, k.venomZap), stacks = pool.stacks;
    const list = nearest(c, e.x, e.z, R.r, R.most, o => o !== e && o.hp > 0 && !(c.tick < c.mob.get(o).splashRest));
    const pop = payload(c, pool.owner, 'hive', null, e.boss ? power : Math.min(power, e.maxHp * R.own), 'poison', true, 'card');
    // (A woken hive's pool is many times an animal's health: on an ordinary one the pop is never more than a share of its own, as with every other card, and the splash
    // wets one body once every `rest` s: in a packed crowd everybody is everybody's neighbour.)
    const side = o => ({ ...pop, dmg: Math.min(power * R.side, o.maxHp * part(o) * R.cap) });
    act(rc, 'venomZap');
    if (e.hp > 0) { rc.hits++; mind(c, rc, e); hit(c, e, pop, e.x, e.z, 1, true); }
    for (const o of list) if (rc.hits < P.hitsPerTick) {
      rc.hits++; mind(c, rc, o); c.mob.get(o).splashRest = c.tick + ticks(R.rest); hit(c, o, side(o), e.x, e.z, 1, true);
      // (찌릿찌릿 번짐: what is left standing carries `again` stings of it on, for the next bolt.)
      if (R.again && o.hp > 0) poison(c, o, Math.min(stacks, R.again), pool.dps, pool.max, pool.shred, pool.owner, pool.melt);
    }
    cue(c, rc, 'venomZap', { x: e.x, z: e.z, r: R.r, towerId: p.owner, id: e.id, ids: ids(list), stacks, ...(big && { form: true }) });
  }
  zapped(c, e, k, p);
}
function zapped(c, e, k, p) { if (k.honeyFire && p.dtype === 'beam' && c.s.pools.length) lightHoney(c, e.x, e.z, 0); }
// ---- a tower's attack is made (combat.towerPayload): 외딴 초소 ----
export function lonerShot(c, t, p) {
  const rc = memory(c);
  if (!rc.alone?.has(t.id)) return;
  const row = counters(rc, t.id);
  if (++row.shot % of(P.loner.every, c.special.loner) !== 0) return;
  p.dmg *= P.loner.mul; if (p.burst) p.burst.dmg *= P.loner.mul;
  // (a beam strikes four times a second: one star a second says enough)
  if (c.tick - row.loud < ticks(1)) return;
  row.loud = c.tick; cue(c, rc, 'loner', { x: t.x, z: t.z, r: 0, towerId: t.id, id: t.targetId });
}
// ---- 허수아비 춤: every n-th rattle carries a push (combat.rattle) ----
export function danceRattle(c, t, p, near, ok) {
  const rc = memory(c), row = counters(rc, t.id), big = formOf(c, t, 'strawDance'), R = big || P.strawDance;
  if (++row.rattle % of(R.every, c.special.strawDance) !== 0) return;
  p.knock = R.push;
  const list = near.filter(e => ok(e) && !e.flying).slice(0, 24);
  cue(c, rc, 'strawDance', { x: t.x, z: t.z, r: t.range, towerId: t.id, push: R.push, ids: ids(list), ...(big && { form: true }) });
  act(rc, 'strawDance');
  // (the share once every `rest` s to one body, as the domino's; the push every time. One scarecrow did a third of a late board's whole damage without it.)
  const rest = ticks(R.rest), share = of(R.share, c.special.strawDance);
  for (const e of list) {
    const m = c.mob.get(e);
    if (c.tick >= (m.danceRest ?? 0)) { m.danceRest = c.tick + rest; strike(c, rc, e, share, t.x, t.z, t.id); }
    if (R.stun) halt(c, e, R.stun, 'stunned');
  }
}
// ---- 물웅덩이: every n-th pulse or jet leaves one on the road ahead of the front animal ----
export function leavePuddle(c, t, e) {
  const rc = memory(c), row = counters(rc, t.id), n = c.special.puddle, big = formOf(c, t, 'puddle'), R = big || P.puddle;
  if (!e || ++row.pulses % R.every !== 0) return;
  const route = c.paths.get(e.pathId), at = sampleRoute(route, Math.min(route.length - 1, e.d + R.ahead), {}), r = of(R.r, n), time = of(R.time, n);
  const old = c.fields.find(f => f.kind === 'puddle' && f.owner === t.id && (f.x - at.x) ** 2 + (f.z - at.z) ** 2 < r * r);
  if (old) { old.t = time; return; }
  if (c.fields.length >= 64) c.fields.shift();
  c.fields.push({ kind: 'puddle', owner: t.id, x: at.x, z: at.z, r, t: time, clock: 0, period: 0.25, p: null, slow: R.slow, freeze: 0, ...(big && { form: big }) });
  cue(c, rc, 'puddle', { x: at.x, z: at.z, r, towerId: t.id, time, ...(big && { form: true }) });
}
export function soak(c, f, e) {
  const m = c.mob.get(e), slow = slowFor(e, f.slow), R = f.form || P.puddle;
  addSlow(m, slow, 0.5); e.slow = Math.max(e.slow, slow);
  markFor(m, R.mark, 0.5);
  if (!e.wet) status(c, e, 'wet', true);
  e.wet = Math.max(e.wet, R.wet);
  // 꽁꽁 웅덩이: the first step on it freezes, once a body a puddle.
  if (R.freeze && !(f.iced ??= new Set()).has(e.id)) { f.iced.add(e.id); halt(c, e, R.freeze, 'frozen'); }
}
// ---- 덫 도미노 (combat.traps): the armed trap nearest a popped one that lies under an animal pops too. Returns it, marked with its place in the row. ----
export function domino(c, q) {
  const depth = (q.domino ?? 0) + 1, big = formOf(c, c.towerById.get(q.owner) ?? null, 'trapDomino'), R = big || P.trapDomino;
  if (depth > of(R.depth, c.special.trapDomino)) return;
  let best = null, gap = R.reach ** 2;
  for (const o of c.s.traps) {
    if (o === q || o.armT > 0 || o.domino || !c.towerById.has(o.owner)) continue;
    const d = (o.x - q.x) ** 2 + (o.z - q.z) ** 2;
    if (d > gap || (best && d === gap && o.id > best.id)) continue;
    if (!c.grid.scan(o.x, o.z, R.near, null, 1, ground)) continue;
    best = o; gap = d;
  }
  if (!best) return;
  best.domino = depth;
  cue(c, memory(c), 'trapDomino', { x: q.x, z: q.z, r: R.near, towerId: best.owner, id: best.id, tx: best.x, tz: best.z, n: depth, ...(big && { form: true }) });
}
export function dominoVictims(c, q, r) {
  const R = formOf(c, c.towerById.get(q.owner) ?? null, 'trapDomino') || P.trapDomino;
  const list = c.grid.near(q.x, q.z, Math.max(TRAP.trigger, R.near, r), c.area).filter(ground), rc = memory(c);
  if (list.length > R.most) list.length = R.most;
  // The share of its health is struck from a body once every `rest` s (all trap towers together): a road of carpets set off one another for ever and took
  // every animal, whatever its health, a fifth at a time. The trap's own hit and the toss land on everybody each time.
  const rest = ticks(R.rest), share = of(R.share, c.special.trapDomino);
  act(rc, 'trapDomino');
  for (const e of list) { const m = c.mob.get(e); if (c.tick < (m.dominoRest ?? 0)) continue; m.dominoRest = c.tick + rest; strike(c, rc, e, share, q.x, q.z, q.owner); }
  return list;
}
// ---- 동물 볼링 (combat.hit): a body pushed at least `min` m meets its neighbours ----
export function bowl(c, e, distance, p) {
  if (distance < P.bowling.min || p.by === 'card') return;
  const rc = memory(c);
  if (rc.hits >= P.hitsPerTick) return;
  const list = nearest(c, e.x, e.z, P.bowling.r, P.bowling.bodies, o => o !== e && ground(o));
  if (!list.length) return;
  const share = of(P.bowling.share, c.special.bowling), owner = typeof p.owner === 'number' ? p.owner : null;
  // One animal is bowled over once every `rest` s. Every shell of a mortar pushes its whole pack, so without a rest each shell took a share of everybody's health
  // ten times over: a board of mortars with this card was never touched again (a late stage's loss 65 with it, 1,600 without).
  const rest = ticks(P.bowling.rest), fresh = o => { const m = c.mob.get(o); if (c.tick < (m.bowlRest ?? 0)) return false; m.bowlRest = c.tick + rest; return true; };
  act(rc, 'bowling');
  if (fresh(e)) strike(c, rc, e, share, e.x, e.z, owner);
  for (const o of list) if (fresh(o)) { strike(c, rc, o, share, e.x, e.z, owner); halt(c, o, P.bowling.stun, 'stunned'); }
  cue(c, rc, 'bowling', { x: e.x, z: e.z, r: P.bowling.r, towerId: owner, id: e.id, ids: ids(list) });
}
// ---- a body fell (economy.deaths; it is off the grid already) ----
// A fall a tower made sets off every card that waits for one. 6.0.0 the link: a fall a card made (src, at depth 0) may set off ONE other card, never itself;
// what that one fells sets off nothing. 아기벌 대가족 alone goes on from its own: a baby bee's kill sends bees once more.
export function ruleKill(c, e, m) {
  const k = c.special, rc = memory(c), card = m.lastBy === 'card';
  if (k.acornRain) rc.last = { x: e.x, z: e.z };
  const src = card ? m.src : null, depth = card ? 1 : 0;
  const t = c.towerById.get(m.lastTower), owner = t?.id ?? null;
  const brood = card && src === 'babyBee' && !m.depth && k.babyBee && formOf(c, t, 'babyBee').again;
  let left = !card ? 99 : linkOpen(c, e, m) ? 1 : 0;
  if (!left && !brood) return;
  // (-> id: the card that follows; the field says so now and then.)
  const follow = id => {
    if (!card) return;
    left--;
    if (c.tick - rc.linkAt < ticks(c.v6.combine.link.every)) return;
    rc.linkAt = c.tick; c.emit('cardLink', { from: src, to: id, x: e.x, z: e.z });
  };
  if (k.popcorn && left && src !== 'popcorn') {
    const rows = rc.falls, span = ticks(P.popcorn.window);
    while (rows.length && (c.tick - rows[0].tick > span || rows.length > 80)) rows.shift();
    rows.push({ tick: c.tick, x: e.x, z: e.z, card });
    if (c.tick - rc.popAt >= ticks(P.popcorn.rest)) {
      let n = 0, x = 0, z = 0, fed = false;
      for (const f of rows) if ((f.x - e.x) ** 2 + (f.z - e.z) ** 2 <= P.popcorn.near ** 2) { n++; x += f.x; z += f.z; fed ||= f.card; }
      if (n >= of(P.popcorn.count, k.popcorn)) {
        x /= n; z /= n; rc.popAt = c.tick; rows.length = 0;
        const list = nearest(c, x, z, P.popcorn.r, P.popcorn.most, seen);
        act(rc, 'popcorn', fed ? 1 : 0);
        for (const o of list) strike(c, rc, o, of(P.popcorn.share, k.popcorn), x, z, owner);
        cue(c, rc, 'popcorn', { x, z, r: P.popcorn.r, towerId: owner, count: n, ids: ids(list) });
        follow('popcorn');
      }
    }
  }
  if (k.birdFall && left && src !== 'birdFall' && (e.flying || e.grounded) && !e.boss) {
    const big = formOf(c, t ?? null, 'birdFall'), R = big || P.birdFall, r = of(R.r, k.birdFall), list = nearest(c, e.x, e.z, r, R.most, ground);
    act(rc, 'birdFall', depth);
    for (const o of list) { strike(c, rc, o, of(R.share, k.birdFall), e.x, e.z, owner); if (R.stun) halt(c, o, R.stun, 'stunned'); }
    cue(c, rc, 'birdFall', { x: e.x, z: e.z, r, towerId: owner, enemy: e.type, ids: ids(list), ...(big && { form: true }) });
    follow('birdFall');
  }
  if (k.iceShards && left && src !== 'iceShards' && !m.sharded && (e.frozen > 0 || c.tick - (m.frozeAt ?? -1e9) < ticks(P.iceShards.thaw))) {
    const list = nearest(c, e.x, e.z, P.iceShards.r, of(P.iceShards.bodies, k.iceShards), o => seen(o) && !o.boss && !o.frozen);
    act(rc, 'iceShards', depth);
    for (const o of list) { strike(c, rc, o, P.iceShards.share, e.x, e.z, owner); if (halt(c, o, P.iceShards.time, 'frozen')) c.mob.get(o).sharded = true; }
    if (list.length) { cue(c, rc, 'iceShards', { x: e.x, z: e.z, r: P.iceShards.r, towerId: owner, ids: ids(list), time: P.iceShards.time }); follow('iceShards'); }
  }
  if (k.bigFall && left && src !== 'bigFall' && huntable(e, HEAVY)) {
    const r = of(P.bigFall.r, k.bigFall), time = of(P.bigFall.stun, k.bigFall), list = nearest(c, e.x, e.z, r, P.bigFall.most, ground);
    act(rc, 'bigFall', depth);
    for (const o of list) { strike(c, rc, o, P.bigFall.share, e.x, e.z, owner); halt(c, o, time, 'stunned'); }
    cue(c, rc, 'bigFall', { x: e.x, z: e.z, r, towerId: owner, enemy: e.type, ids: ids(list), time });
    follow('bigFall');
  }
  if (!t) return;
  if (k.babyBee && t.type === 'hive' && (brood || (left && src !== 'babyBee'))) {
    const b = towerMemory(c, t).base, big = formOf(c, t, 'babyBee'), R = big || P.babyBee, list = nearest(c, e.x, e.z, R.r, of(R.bees, k.babyBee), seen);
    act(rc, 'babyBee', depth);
    for (const o of list) {
      if (rc.hits >= P.hitsPerTick) break;
      rc.hits++; mind(c, rc, o);
      const p = payload(c, t.id, 'hive', b.id, b.dmg * R.of, 'poison', true, 'card');
      p.poison = b.poison; p.poisonMax = b.poisonMax; p.shred = b.shred; p.melt = b.melt;
      hit(c, o, p, e.x, e.z); strike(c, rc, o, R.share, e.x, e.z, t.id);
      cue(c, rc, 'babyBee', { x: e.x, z: e.z, r: 0, towerId: t.id, id: o.id, tx: o.x, tz: o.z, ...(big && { form: true }), ...(brood && { again: true }) });
    }
    if (list.length && !brood) follow('babyBee');
  }
  if (!card && k.neighbor && rc.beside) for (const id of rc.beside.get(t.id) ?? NONE) {
    const o = c.towerById.get(id);
    if (!o || o.stunned || o.disabled) continue;
    const row = counters(rc, id), om = towerMemory(c, o);
    if (c.tick < row.help || !(om.cooldown > 0.1)) continue;
    row.help = c.tick + ticks(of(P.neighbor.rest, k.neighbor)); om.cooldown = 0;
    cue(c, rc, 'neighbor', { x: o.x, z: o.z, r: 0, towerId: id, otherId: t.id });
  }
}
// 합체 (combine.js say): tower t's next attack comes as the moment ends (view/form-fx.js: 0.6 s) and is the one that carries its card, so what was made shows at once.
const CLOCK = { splitCone: 'split', rollNut: 'roll', strawDance: 'rattle', puddle: 'pulses' };
export function prime(c, t, card) {
  const m = towerMemory(c, t);
  if (m.cooldown > 0.6) m.cooldown = 0.6;
  if (CLOCK[card]) counters(memory(c), t.id)[CLOCK[card]] = of((formOf(c, t, card) || P[card]).every, c.special[card]) - 1;
}
const HEAVY = ['armored', 'tank'], NONE = [];
// ---- 통나무 되돌이 (combat.logs): the row and the memory of the log's way back, or null ----
export function logReturn(c, log, mem) {
  if (!c.special.logBack || log.back || Math.abs(log.d - mem.from) < 1) return null;
  const back = { ...log, id: newId(c), dir: -log.dir, end: mem.from, back: true };
  c.logMem.set(back, { ...mem, segment: 0, hit: new Set(), laid: log.d, from: log.d, dmg: mem.dmg * of(P.logBack.dmg, c.special.logBack) });
  cue(c, memory(c), 'logBack', { x: log.x, z: log.z, r: mem.width, logId: back.id });
  return back;
}
// ---- what the board's seats mean for 외딴 초소, 이웃사촌 and 거울 빛줄 (s.cardMarks; the view draws it) ----
function marks(c, rc) {
  const k = c.special, list = c.s.towers, forms = formMarks(c), on = k.loner || k.neighbor || k.mirrorLink || forms.length;
  if (!on) { if (c.s.cardMarks) delete c.s.cardMarks; rc.alone = rc.beside = null; return; }
  let key = (k.mirrorLink ?? 0) + 1;
  for (const t of list) key = Math.imul(key, 31) + t.id | 0;
  for (const [id, card] of forms) key = Math.imul(key, 31) + id * 7 + card.length * 131 + card.charCodeAt(0) | 0;
  if (rc.key === key && c.s.cardMarks) return;
  rc.key = key;
  const out = c.s.cardMarks = { loners: [], pairs: [], links: [], ...(forms.length && { forms }) };
  rc.alone = new Set(); rc.beside = new Map();
  if (k.loner) for (const t of list) if (!list.some(o => o !== t && dist2(o, t) < P.loner.alone ** 2)) { rc.alone.add(t.id); out.loners.push(t.id); }
  if (k.neighbor) for (const a of list) for (const b of list) if (a.id < b.id && a.type !== b.type && dist2(a, b) <= P.neighbor.near ** 2) {
    out.pairs.push([a.id, b.id]);
    for (const [x, y] of [[a.id, b.id], [b.id, a.id]]) rc.beside.set(x, [...rc.beside.get(x) ?? [], y]);
  }
  if (k.mirrorLink) {
    const mirrors = list.filter(t => t.type === 'mirror'), rows = [];
    for (const a of mirrors) for (const b of mirrors) if (a.id < b.id && dist2(a, b) <= P.mirrorLink.reach ** 2) rows.push({ a: a.id, b: b.id, x: a.x, z: a.z, tx: b.x, tz: b.z, d: dist2(a, b) });
    rows.sort((x, y) => y.d - x.d || x.a - y.a || x.b - y.b);   // the long lines first: they cross the most road
    out.links = rows.slice(0, of(P.mirrorLink.links, k.mirrorLink)).map(({ d, ...row }) => row);
  }
}
// ---- every tick, before the deaths are counted ----
export function rulesTick(c) {
  if (!c.ruled) { if (c.s.cardMarks) delete c.s.cardMarks; return; }
  const s = c.s, k = c.special, rc = memory(c), h = s.hero;
  if (k.loner || k.neighbor || k.mirrorLink || s.cardMarks || (c.v6.combine?.forms && c.tick % 6 === 0)) marks(c, rc);
  if (k.mirrorLink && c.tick % ticks(P.mirrorLink.period) === 0) for (const link of s.cardMarks.links) linkTick(c, rc, link);
  if (rc.rollers.length) rollersTick(c, rc);
  if (k.highFive && h.speed > P.highFive.pace) for (const t of s.towers) {
    if (dist2(t, h) > P.highFive.r ** 2) continue;
    const row = counters(rc, t.id);
    if (c.tick < row.five) continue;
    row.five = c.tick + ticks(P.highFive.rest); hurry(c, t, of(P.highFive.haste, k.highFive), P.highFive.time);
    cue(c, rc, 'highFive', { x: t.x, z: t.z, r: P.highFive.r, towerId: t.id, time: P.highFive.time });
  }
  if (s.barn.hp < rc.barn && k.angryBarn && c.tick - rc.angryAt >= ticks(P.angryBarn.rest)) {
    rc.angryAt = c.tick;
    for (const t of s.towers) hurry(c, t, of(P.angryBarn.haste, k.angryBarn), P.angryBarn.time);
    cue(c, rc, 'angryBarn', { x: s.barn.x, z: s.barn.z, r: 0, time: P.angryBarn.time });
  }
  rc.barn = s.barn.hp;
  // (Before the empty field's return: the sweep that leaves nobody standing is the one that earns it.)
  if (k.acornRain && !rc.rained && c.sweep?.rows.at(-1)?.tick === c.tick - 1 && c.sweep.n >= of(P.acornRain.count, k.acornRain)) {
    rc.rained = true;
    const { x, z } = rc.last ?? h, value = Math.round(cratePurse(c, s.wave.latest) * P.acornRain.purse);
    drop(c, x, z, value, 0, false, true);
    cue(c, rc, 'acornRain', { x, z, r: 2.5, count: c.sweep.n, value });
  }
  if (!s.enemies.length) return;
  if (k.iceShards) for (const e of s.enemies) if (e.frozen > 0) c.mob.get(e).frozeAt = c.tick;
  if (k.slipAcorn) slip(c, rc);
  if (k.barnKick && rc.kicks < of(P.barnKick.times, k.barnKick) && c.tick % 3 === 0) kick(c, rc);
}
// The faster of two hurries wins (종소리 응원 uses the same two fields, awaken.bellCheer).
function hurry(c, t, mul, time) {
  const m = towerMemory(c, t);
  m.hasteMul = m.haste > c.tick ? Math.max(m.hasteMul, mul) : mul;
  m.haste = Math.max(m.haste, c.tick + ticks(time));
}
export { hurry };
function linkTick(c, rc, link) {
  const a = c.towerById.get(link.a), b = c.towerById.get(link.b);
  if (!a || !b || a.stunned || a.disabled || b.stunned || b.disabled) return;
  const ba = towerMemory(c, a).base, bb = towerMemory(c, b).base, weak = ba.dmg <= bb.dmg ? ba : bb, owner = weak === ba ? a : b;
  const big = formOf(c, a, 'mirrorLink') || formOf(c, b, 'mirrorLink'), R = big || P.mirrorLink;
  const dx = link.tx - link.x, dz = link.tz - link.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
  const near = c.grid.near((link.x + link.tx) / 2, (link.z + link.tz) / 2, len / 2, c.cardNear ??= []);
  const p = payload(c, owner.id, 'mirror', weak.id, weak.dmg * of(R.of, c.special.mirrorLink), 'beam', true, 'card');
  p.hunt = weak.hunt;
  const list = [];
  for (const e of near) {
    if (list.length >= R.most) break;
    const ox = e.x - link.x, oz = e.z - link.z, along = ox * ux + oz * uz;
    if (seen(e) && along > 0 && along < len && Math.abs(ox * uz - oz * ux) <= R.width + e.size) list.push(e);
  }
  let n = 0;
  act(rc, 'mirrorLink');
  for (const e of list) if (rc.hits < P.hitsPerTick) { rc.hits++; n++; mind(c, rc, e); hit(c, e, p, e.x - uz, e.z + ux, 1, true); }
  if (n) cue(c, rc, 'mirrorLink', { x: link.x, z: link.z, r: 0, towerId: link.a, otherId: link.b, tx: link.tx, tz: link.tz, n, ...(big && { form: true }) });
}
const spot = {};
function rollersTick(c, rc) {
  let keep = 0;
  act(rc, 'rollNut');
  for (const q of rc.rollers) {
    q.d = Math.max(q.end, q.d - q.row.speed * DT);
    sampleRoute(q.route, q.d, spot);
    for (const e of c.grid.near(spot.x, spot.z, q.row.width, c.cardNear ??= []).slice()) {
      if (!q.left || !ground(e) || q.hit.has(e.id)) continue;
      q.hit.add(e.id); q.left--; echo(c, rc, e, q.p, q.row.of, spot.x, spot.z);
      if (q.row.push && e.hp > 0 && !e.boss && !c.mob.get(e).firm) shove(c, e, q.row.push * (e.elite ? 0.5 : 1));   // (눈덩이 밤송이 takes them along, once a body a ball)
    }
    if (q.left && q.d > q.end) rc.rollers[keep++] = q;
  }
  rc.rollers.length = keep;
}
// 도토리 미끄럼: a tenth of the lying acorns is looked at each tick, so a field full of them costs little.
function slip(c, rc) {
  const list = c.s.coins, rest = ticks(P.slipAcorn.rest), time = of(P.slipAcorn.time, c.special.slipAcorn);
  for (let i = c.tick % 10; i < list.length; i += 10) {
    const q = list[i];
    if (q.state !== 'rest') continue;
    for (const e of c.grid.near(q.x, q.z, P.slipAcorn.r, c.cardNear ??= [])) {
      const m = c.mob.get(e);
      if (!ground(e) || e.boss || e.hidden || c.tick < m.slipRest || !halt(c, e, time, 'stunned')) continue;
      act(rc, 'slipAcorn'); m.slipRest = c.tick + rest; strike(c, rc, e, of(P.slipAcorn.share, c.special.slipAcorn), q.x, q.z);
      cue(c, rc, 'slipAcorn', { x: q.x, z: q.z, r: 0, id: e.id, time });
      break;
    }
  }
}
function kick(c, rc) {
  const left = e => c.paths.get(e.pathId).length - e.d;
  let door = false;
  for (const e of c.s.enemies) if (e.hp > 0 && !e.boss && !e.slick && !e.breach && !e.decoy && left(e) <= P.barnKick.at) { door = true; break; }
  if (!door) return;
  rc.kicks++;
  const list = c.s.enemies.filter(e => e.hp > 0 && !e.slick && !e.breach && left(e) <= P.barnKick.reach), b = c.s.barn;
  act(rc, 'barnKick');
  for (const e of list) { shove(c, e, e.boss ? P.barnKick.bossPush : P.barnKick.push); strike(c, rc, e, P.barnKick.share, b.x, b.z); halt(c, e, P.barnKick.stun, 'stunned'); }
  cue(c, rc, 'barnKick', { x: b.x, z: b.z, r: P.barnKick.reach, ids: ids(list), push: P.barnKick.push, left: of(P.barnKick.times, c.special.barnKick) - rc.kicks });
}
