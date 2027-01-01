// 초소 각성 (tower awakening, 3.1.5): the sim's half of data/abilities.js. A tower's model() carries `ability` (the row of its branch
// at its bought star count, null before ★5); the hooks in combat.js, economy.js and waves.js call in here. Rules every ability
// keeps:
//  - Deterministic and aligned: no draw from c.rng (a crit or an angle comes from mix(seed, ...)), so the streams of towers that are
//    not awakened, and of every run saved before this patch, stay where they were.
//  - O(1) on the common path (a counter, a timer); a grid query only when an ability actually fires.
//  - Private state: counters on the tower memory (`m.ab`), ground fields on `c.fields`. None of it is saved; every wave start and
//    every restore clear it, so a reload plays a wave the way continuous play began it.
import { DT, FIRE, FLIGHT, STATUS } from '../data/constants.js';
import { addSlow, status } from './enemies.js';
import { hit, payload, select, launch, towerPayload, lightning, queenTargets, stopFor, frostResist, poison } from './combat.js';
import { towerMemory } from './towers.js';
import { mix, dec, sampleRoute } from './world.js';
import { resetRules, soak, hurry, halt } from './rulecards.js';

const RETRY = 0.4;         // seconds before a ready timed ability looks for a target again
const MAX_BURSTS = 3;      // kill bursts of one tower per tick
const PROJECTILE_CAP = 240;
const SPREAD_R = 2.5;      // how far from a poisoned body the legion's venom reaches
const MAX_FIELDS = 64;
const SHOWER = { bees: 16, air: true, minRange: 0 };
const SPIKE_BY = ['spike1', 'spike2', 'spike3'];   // the `by` of a burst's spikes, by generation
const ticks = seconds => Math.round(seconds / DT);

// The counters of one tower's ability. Created on first use (a fixed shape), cleared at every wave start (resetAbilities).
export function abState(m, ab) {
  return m.ab ??= { n: 0, t: ab.timed ? ab.every : 0, stack: 0, until: 0, last: 0, lastTick: -1e9, tick: -1, bursts: 0, cue: 0, sheet: null };
}
// Every wave starts clean, like the leaf traps' stocks (waves.js startWave); restore() clears the fields too. 3.4.0: a chime's haste
// (종소리 응원) ends with the wave too.
export function resetAbilities(c) {
  c.fields.length = 0;
  resetRules(c);
  for (const t of c.s.towers) { const m = towerMemory(c, t); m.ab = null; m.haste = 0; }
}
// A crit for a hit the ability makes by itself: the tower's chance against a hash of (seed, tick, tower, index).
const critFor = (c, t, b, index) => b.crit > 0 && mix(c.s.run.seed, c.tick, t.id * 64 + index) < b.crit;

// ---- timed abilities: the tower's own clock, run at the tower's speed (cheer, rally horn, overdrive and fever speed them too) ----
export function tickTimed(c, t, m, b, ab, speed) {
  const st = abState(m, ab);
  if (st.t > ab.every) st.t = ab.every;
  st.t -= DT * speed;
  if (st.t > 1e-9) return;
  st.t = fireTimed(c, t, b, ab) ? ab.every : RETRY;
}
function fireTimed(c, t, b, ab) {
  switch (ab.id) {
    case 'shower': {
      // One pinecone for each body in reach (the nearest to the barn first, at most ab.max), no flight: it lands at once.
      SHOWER.bees = ab.max;
      const list = queenTargets(c, t, SHOWER);
      if (!list.length) return false;
      const p = towerPayload(c, t, b, false), ids = [];
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        p.crit = critFor(c, t, b, i);
        ids.push(e.id);
        hit(c, e, p, t.x, t.z, ab.mul);
      }
      c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: t.x, z: t.z, ids });
      return true;
    }
    case 'tsunami': {
      const p = towerPayload(c, t, b, false);
      p.dmg = b.dmg * ab.dmg; p.knock = ab.push; p.bossPush = ab.boss; p.pierce = 1;
      let n = 0;
      const near = c.grid.near(t.x, t.z, t.range, c.area);
      for (let i = 0; i < near.length; i++) {
        const e = near[i];
        if (e.hp <= 0 || e.flying || (e.hidden && !e.revealed)) continue;
        n++; p.crit = critFor(c, t, b, i);
        hit(c, e, p, t.x, t.z, 1, true);
      }
      if (!n) return false;
      c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: t.x, z: t.z, r: t.range, n });
      return true;
    }
    case 'bolt': {
      const e = select(c, t, t.range * ab.reach, 'strong', false);
      if (!e) return false;
      const p = towerPayload(c, t, b, false);
      p.crit = critFor(c, t, b, 0);
      c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: t.x, z: t.z, tx: e.x, tz: e.z });
      lightning(c, t, b, p, e, ab.mul, true);
      return true;
    }
  }
  return false;
}

// ---- 급소 사격 (sniper): every n-th dart carries `line`, `big`; combat.impact calls vitalLine when the dart lands ----
export function vitalShot(m, ab, plain) {
  const st = abState(m, ab);
  if (++st.n % ab.every !== 0) return plain;
  return { ...plain, line: ab.line, big: ab.big };
}
const hold = [];   // scratch for the bodies along the line
export function vitalLine(c, m, p, e) {
  const dx = m.tx - m.sx, dz = m.tz - m.sz, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
  const first = e.boss || e.elite ? p.big : 1;
  hold.length = 0;
  for (const other of c.grid.near(m.sx, m.sz, m.reach, c.area)) {
    if (other === e || other.hp <= 0 || (other.flying && !p.air) || (other.hidden && !other.revealed)) continue;
    const ox = other.x - m.sx, oz = other.z - m.sz, along = ox * ux + oz * uz, side = ox * uz - oz * ux;
    if (along > 0 && along <= m.reach && Math.abs(side) <= other.size + 0.25) hold.push({ other, gap: Math.abs(along - len) });
  }
  hold.sort((a, b) => a.gap - b.gap || a.other.id - b.other.id);
  const rows = Math.min(p.line - 1, hold.length), tx = e.x, tz = e.z;
  // The cue's line runs from the dart's source through the farthest body it pierced.
  let lx = tx, lz = tz, far = len;
  hit(c, e, p, m.sx, m.sz, first);
  for (let i = 0; i < rows; i++) {
    const other = hold[i].other, along = (other.x - m.sx) * ux + (other.z - m.sz) * uz;
    if (along > far) { far = along; lx = other.x; lz = other.z; }
    hit(c, other, p, m.sx, m.sz, other.boss || other.elite ? p.big : 1);
  }
  c.emit('ability', { id: 'vital', towerId: p.owner, x: m.sx, z: m.sz, tx, tz, ex: lx, ez: lz, n: rows + 1 });
}

// ---- 홀씨 소나기 (3.4.0, fluff): every n-th puff carries the shower; combat.impact calls seedShower when it bursts ----
export function seedPuff(m, ab, plain) {
  const st = abState(m, ab);
  if (++st.n % ab.every !== 0) return plain;
  return { ...plain, shower: ab };
}
const seedNear = [], seedPick = [];
// The burst throws a small puff at each of the `seeds` other flyers nearest it within the tower's reach (by distance, then id): `mul` of
// the puff, no splash, landing at once (the view fans them out from the burst). Not the owl up in its high hunt, which no puff aims at.
export function seedShower(c, q, m, p) {
  const t = c.towerById.get(p.owner), ab = p.shower;
  if (!t) return;
  const near = c.grid.near(t.x, t.z, t.range, seedNear);
  seedPick.length = 0;
  for (let i = 0; i < near.length; i++) {
    const e = near[i];
    // v34 balance: a bird the seednet glued to the road is still a flyer here, as for every hunt (roles.huntable).
    if (e.id !== q.targetId && e.hp > 0 && (e.flying || e.grounded) && !e.high && !e.blur) seedPick.push(e);
  }
  if (!seedPick.length) return;
  const d2 = e => (e.x - m.tx) ** 2 + (e.z - m.tz) ** 2;
  seedPick.sort((a, b) => d2(a) - d2(b) || a.id - b.id);
  const b = towerMemory(c, t).base, part = { ...p, splash: 0, shower: null }, ids = [];
  for (let i = 0; i < Math.min(ab.seeds, seedPick.length); i++) {
    const e = seedPick[i];
    part.crit = critFor(c, t, b, i);
    ids.push(e.id);
    hit(c, e, part, m.tx, m.tz, ab.mul);
  }
  c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: m.tx, z: m.tz, ids });
}

// ---- 불씨 포탄 (mortar): the shell's landing spot burns ----
export function addEmber(c, x, z, p) {
  const ab = p.ember, list = c.fields;
  let f = null;
  // A shell landing in the owner's own burning patch renews it instead of piling up another one.
  for (let i = 0; i < list.length; i++) {
    const g = list[i];
    if (g.kind === 'ember' && g.owner === p.owner && (g.x - x) ** 2 + (g.z - z) ** 2 < (ab.r * 0.6) ** 2) { f = g; break; }
  }
  if (f === null) {
    if (list.length >= MAX_FIELDS) list.shift();
    list.push(f = { kind: 'ember', owner: p.owner, x, z, r: ab.r, t: 0, clock: 0, period: 0.5, p: null, slow: 0, freeze: 0 });
  }
  f.t = ab.time; f.x = x; f.z = z; f.r = ab.r;
  // The burn is ab.burn of the shell per second, struck every half second.
  f.p = payload(c, p.owner, 'cannon', 'mortar', p.dmg * ab.burn * f.period, 'blast', false, 'dot');
  c.emit('ability', { id: 'ember', tier: ab.tier, towerId: p.owner, x, z, r: ab.r, t: ab.time });
}

// ---- 바닥에 불 (3.2.3, the burning log): a patch of fire on the road ----
// The ember patch's list and tick, with a payload of damage type 'fire' (no matchup, no armour) and a burn of a share of each body's health: a
// patch is laid by the log every FIRE.spacing m and lasts `time` s. `flat`: the least burn of one tick (a share of the log's own hit).
export function addFire(c, x, z, p, r, time, flat) {
  const list = c.fields;
  if (list.length >= MAX_FIELDS) list.shift();
  list.push({ kind: 'fire', owner: 'hero', x, z, r, t: time, clock: 0, period: FIRE.period, p, slow: 0, freeze: 0, flat });
}
const BURN_GAP = Math.round(FIRE.period / DT) - 2;
// A body in two patches at once burns once a period, not twice: it keeps the tick of its last burn.
function burn(c, f, e) {
  const m = c.mob.get(e);
  if (c.tick - (m.burnAt ?? -1e9) < BURN_GAP) return;
  m.burnAt = c.tick;
  // (6.0.0 꿀불 burns by its own shares: f.pct, f.bossPct)
  f.p.dmg = Math.max(f.flat, e.maxHp * (e.boss ? f.bossPct ?? FIRE.bossPct : f.pct ?? FIRE.pct) * f.period);
  hit(c, e, f.p, f.x, f.z, 1, true);
}

// ---- 빙결 지대 (freeze fountain): an ice sheet lies on the road just ahead of the front animal ----
const spot = {};
export function iceSheet(c, t, m, ab, e) {
  const st = abState(m, ab), route = c.paths.get(e.pathId);
  sampleRoute(route, Math.min(route.length, e.d + 1.2), spot);
  if (st.sheet !== null) st.sheet.t = 0;
  const f = { kind: 'ice', owner: t.id, x: spot.x, z: spot.z, r: ab.r, t: ab.time, clock: 0, period: 0.25, p: null, slow: ab.slow, freeze: ab.freeze };
  if (c.fields.length >= MAX_FIELDS) c.fields.shift();
  c.fields.push(f); st.sheet = f;
  c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: f.x, z: f.z, r: f.r, t: f.t });
}
// Every tick, after the poison ticks and before the deaths are counted.
export function fieldsTick(c) {
  const list = c.fields;
  if (!list.length) return;
  let keep = 0;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    f.clock += DT;
    if (f.clock >= f.period - 1e-9) { f.clock = 0; touch(c, f); }
    f.t = dec(f.t, DT);
    if (f.t) list[keep++] = f;
  }
  list.length = keep;
}
function touch(c, f) {
  const near = c.grid.near(f.x, f.z, f.r, c.area);
  for (let i = 0; i < near.length; i++) {
    const e = near[i];
    if (e.hp <= 0 || e.flying) continue;
    if (e.airborne && f.kind === 'ice') continue;   // a hare in the air of a leap feels no ice
    if (f.kind === 'ember') { hit(c, e, f.p, f.x, f.z, 1, true); continue; }
    if (f.kind === 'puddle') { if (!e.airborne) soak(c, f, e); continue; }   // 6.0.0 물웅덩이
    if (f.kind === 'fire') { if (!e.hidden || e.revealed) burn(c, f, e); continue; }
    const m = c.mob.get(e), slow = e.boss ? f.slow * STATUS.bossSlow : f.slow;
    addSlow(m, slow, 0.5); e.slow = Math.max(e.slow, slow);
    // Tier II: whatever steps on the sheet freezes at once (a boss only slows), under the usual rest after a freeze.
    if (f.freeze && !e.boss && !e.frozen && !m.controlImmune) {
      const time = stopFor(c, e, m, f.freeze * frostResist(e, c));
      if (time > 0) { status(c, e, 'frozen', true); e.frozen = Math.max(e.frozen, time); m.sheetStop = true; }
    }
  }
}

// ---- 거대 덫 / 지뢰밭 (traps) ----
// The flip's n-th pop is a giant trap: it tosses everything in its radius, hits `mul` times as hard, stuns an ordinary animal at
// least `stun` s and turns a boss over `bare` s. Sets the payload; the caller widens the victims.
export function giantTrap(om, ab, p) {
  const st = abState(om, ab);
  if (++st.n % ab.every !== 0) return false;
  p.dmg *= ab.mul; p.stun = Math.max(p.stun, ab.stun); p.bossBare = ab.bare;
  return true;
}
// The carpet arms a popped trap again `again` times.
export function mineAgain(q, ab) {
  const used = q.mines ?? 0;
  if (used >= ab.again) return false;
  q.mines = used + 1;
  return true;
}

// ---- 벌떼 군단 (queen): a sting that poisons a new body passes one stack on to the nearest bodies beside it ----
export function spreadPoison(c, e, p) {
  const near = c.grid.near(e.x, e.z, SPREAD_R, c.spread);
  let tx = e.x, tz = e.z, n = 0;
  for (let pass = 0; pass < p.spread; pass++) {
    let best = null, bestD = Infinity;
    for (let i = 0; i < near.length; i++) {
      const o = near[i];
      if (o === e || o.hp <= 0 || o.poison) continue;
      const d = (o.x - e.x) ** 2 + (o.z - e.z) ** 2;
      if (d < bestD || (d === bestD && o.id < best.id)) { best = o; bestD = d; }
    }
    if (best === null) break;
    poison(c, best, 1, p.poison, p.poisonMax, p.shred, p.owner, p.melt);
    tx = best.x; tz = best.z; n++;
  }
  if (n) c.emit('ability', { id: 'legion', towerId: p.owner, x: e.x, z: e.z, tx, tz, n });
}

// ---- 치명 독 (hornet): a melted body dies and its venom runs on ----
// 3.2.0: the hornet is the one whose venom is on the pool (`pool.lethal`), not the last stinger: a queen's sting on top no longer drops it.
// v34 balance: one generation. The venom it passes on carries no hornet (no `lethal` on the new pools), so a body that caught it spreads
// nothing when it dies, unless the hornet stung it itself. Before, the chain ran through a whole pack: tier I added +1822 % on a swarm,
// +575 % on stage-like mouse packs, and a lone hornet Lv5 held stages 3-7 for the single-tower control.
const caught = [];   // scratch: the bodies one death passes the venom on to
export function lethalVenom(c, e, m) {
  const owner = c.towerById.get(m.pool.lethal);
  if (!owner) return;
  const ab = towerMemory(c, owner).base.ability;
  if (ab === null || ab.id !== 'lethal') return;
  const pool = m.pool, near = c.grid.near(e.x, e.z, ab.r, c.spread);
  // v34 balance: the `bodies` nearest (by distance, then id), not every body within r: in a packed horde one death poisoned hundreds.
  caught.length = 0;
  for (let pass = 0; pass < ab.bodies; pass++) {
    let best = null, bestD = Infinity;
    for (let i = 0; i < near.length; i++) {
      const o = near[i];
      if (o === e || o.hp <= 0 || caught.includes(o)) continue;
      const d = (o.x - e.x) ** 2 + (o.z - e.z) ** 2;
      if (d < bestD || (d === bestD && o.id < best.id)) { best = o; bestD = d; }
    }
    if (best === null) break;
    caught.push(best);
  }
  for (let i = 0; i < caught.length; i++) poison(c, caught[i], 1, pool.dps, pool.max, pool.shred, pool.owner, pool.melt, ab.time);
  const n = caught.length;
  caught.length = 0;
  if (n) c.emit('ability', { id: ab.id, tier: ab.tier, towerId: owner.id, x: e.x, z: e.z, r: ab.r, n });
}

// ---- 3.4.0 짚 분신 (decoy): the first `twins` stops of each wave the second figure takes standing ----
// Called by sim/ward.js fall() each time the decoy takes a leader's stop. Returns true while a twin takes it standing (an `ability`
// event says how many are left this wave), else false: the decoy falls. The count lives on m.ab, so every wave starts with them all.
// 3.4.0 review: once per wave, not every other stop. Two stops per fall put three of a leader's beats between the stops that land
// (31.5 s for the ant king's and the hedgehog king's 10.5 s marks), past the lead's gate of one stop in each 30 s.
export function strawTwin(c, s, m, ab, spared) {
  const st = abState(m, ab);
  if (st.n >= ab.twins) return false;
  st.n++;
  c.emit('ability', { id: ab.id, tier: ab.tier, towerId: s.id, x: s.x, z: s.z, left: ab.twins - st.n, spared });
  return true;
}
// ---- 3.4.0 종소리 응원 (chime): the towers its ring woke fire `haste` times as fast for `time` s ----
// The haste is the woken tower's (m.haste: the tick it ends, m.hasteMul), read by combat.actTower's speed; the faster of two chimes wins.
export function bellCheer(c, t, ab, woken) {
  const until = c.tick + ticks(ab.time), ids = [];
  for (const o of woken) {
    const m = towerMemory(c, o);
    m.hasteMul = m.haste > c.tick ? Math.max(m.hasteMul, ab.haste) : ab.haste;
    m.haste = Math.max(m.haste, until);
    ids.push(o.id);
  }
  c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: t.x, z: t.z, ids, haste: ab.haste, time: ab.time });
}
export const hasteOf = m => m.hasteMul;

// ---- kills of an awakened tower: 연쇄 가시 (burst) and 무지개 분광 (prism) ----
export function onKill(c, t, m, ab, e, em) {
  if (ab.id === 'rainbow') {
    const st = abState(m, ab);
    if (c.tick >= st.until) st.stack = 0;
    st.stack = Math.min(ab.max, st.stack + 1); st.until = c.tick + ticks(ab.time);
    c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: t.x, z: t.z, stack: st.stack });
    return;
  }
  if (ab.id !== 'chainSpike') return;
  // What the tower itself killed bursts into the full count; what a burst kills bursts again with half as many (ab.chain more times,
  // each generation halving); then it stops. The spikes' own `by` carries the generation.
  const by = em.lastBy, gen = by === 'tower' ? 0 : by.startsWith('spike') ? +by.slice(5) || 1 : -1;
  if (gen < 0 || gen > ab.chain || c.s.projectiles.length >= PROJECTILE_CAP) return;
  const st = abState(m, ab), b = m.base;
  if (st.tick !== c.tick) { st.tick = c.tick; st.bursts = 0; }
  if (++st.bursts > MAX_BURSTS) return;
  const count = Math.max(2, ab.spikes >> gen);
  const p = payload(c, t.id, 'cannon', 'burst', b.burst.dmg * ab.dmg, 'blast', false, SPIKE_BY[gen]);
  p.splash = b.burst.splash;
  const seed = c.s.run.seed, phase = mix(seed, e.id, 1) * Math.PI * 2, from = { x: e.x, z: e.z };
  for (let i = 0; i < count; i++) {
    const angle = phase + 2 * Math.PI * i / count, radius = (FLIGHT.shardMinR + mix(seed, e.id, 2 + i) * FLIGHT.shardSpread) * b.splash;
    launch(c, 'spike', from, { x: e.x + Math.cos(angle) * radius, z: e.z + Math.sin(angle) * radius }, p, 0.65).impactKind = 'spike';
  }
  c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: e.x, z: e.z, n: count, gen });
}

// ---- 무지개 분광 / 태양 집광 (mirror) ----
// Beams a prism has beyond its own for as long as its kills keep the stack alive.
export function extraBeams(c, m, ab) {
  const st = abState(m, ab);
  return c.tick < st.until ? st.stack : 0;
}
// Full heat: the lens' beam runs on through the bodies behind its target (up to ab.pierce m past it, a handful of them).
export function pierceLine(c, t, p, e, ab, st, scale) {
  const dx = e.x - t.x, dz = e.z - t.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
  let n = 0, lx = e.x, lz = e.z;
  const near = c.grid.near(e.x, e.z, ab.pierce + 1, c.area);
  for (let i = 0; i < near.length && n < 8; i++) {
    const o = near[i];
    if (o === e || o.hp <= 0 || (o.hidden && !o.revealed)) continue;
    const ox = o.x - t.x, oz = o.z - t.z, along = ox * ux + oz * uz, side = ox * uz - oz * ux;
    if (along <= len || along > len + ab.pierce || Math.abs(side) > o.size + 0.35) continue;
    hit(c, o, p, t.x, t.z, scale * (ab.share ?? 1)); n++;
    lx = o.x; lz = o.z;
  }
  if (n && c.tick >= st.cue) {
    st.cue = c.tick + ticks(0.4);
    c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: t.x, z: t.z, tx: e.x, tz: e.z, ex: lx, ez: lz, n });
  }
}

// ---- 6.0.0 G4: the moment a tower awakens (towers.js applySpin; data/v6/awaken.js `surge`) ----
// It shoots `haste` times as fast for `time` s, a timed ability is ready at once, and the animals in its reach are startled (slowed for a moment).
export function wakeSurge(c, t) {
  const rule = c.v6.awaken.surge;
  if (!rule) return {};
  const m = towerMemory(c, t), ab = m.base.ability, ids = [];
  hurry(c, t, rule.haste, rule.time);
  if (ab?.timed) abState(m, ab).t = 0;
  for (const e of c.grid.near(t.x, t.z, t.range, c.area)) if (e.hp > 0 && !e.boss && !e.slick) {
    addSlow(c.mob.get(e), rule.slow, rule.startle); e.slow = Math.max(e.slow, rule.slow);
    if (ids.length < 24) ids.push(e.id);
  }
  return { r: t.range, time: rule.time, ids };
}

// 6.0.0: the two scarecrows have work in an ordinary wave too (rows with `beat`, data/v6/awaken.js): every `beat`-th rattle the chime cheers the towers
// around it (bellCheer), and the decoy's straw twin makes the animals in reach stop and stare for `gawk` s (ability 'strawTwin' with gawk: true).
export function showBeat(c, t, m, b, ab) {
  const st = abState(m, ab);
  if (++st.stack % ab.beat !== 0) return;
  if (ab.id === 'bellCheer') {
    const list = c.s.towers.filter(o => o !== t && o.type !== 'scarecrow' && !o.stunned && !o.disabled && (o.x - t.x) ** 2 + (o.z - t.z) ** 2 <= b.ring ** 2);
    if (list.length) bellCheer(c, t, ab, list);
    return;
  }
  const ids = [];
  for (const e of c.grid.near(t.x, t.z, t.range, c.area)) {
    if (ids.length >= ab.most) break;
    if (e.hp > 0 && !e.flying && !e.airborne && !(e.hidden && !e.revealed) && halt(c, e, ab.gawk, 'stunned')) ids.push(e.id);
  }
  if (ids.length) c.emit('ability', { id: ab.id, tier: ab.tier, towerId: t.id, x: t.x, z: t.z, left: ab.twins - st.n, gawk: true, ids, time: ab.gawk });
}
