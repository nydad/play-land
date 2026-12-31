import * as THREE from 'three';
import { FEEL } from './feel.js';
import { HILL, TRAP } from '../data/constants.js';
import { Layers, place } from './instances.js';
import { LOG, impactLook, shotLook, trapLook } from '../art/index.js';
import { THROW_ARC, arcPeak, arcPoint } from './hand-feel.js';
import { EVENT } from '../data/events.js';

// v2.1 log roll: the drop onto the road and the break-up at the end of the run, in seconds.
const LOG_DROP = 0.18, LOG_BREAK = 0.3;

// 3.2.3 the hero's acorn boomerangs (one look per hero stage): flat, spinning about the vertical.
const BOOMERANGS = new Set(['boomerang', 'boomerang2', 'boomerang3']);
// The burning log's own colours (the flames are the ember patch's, warmer: view/awaken-fx.js).
const LOG_CHAR = 0xe09a6c, FIRE_OUT = 0xff8e66, FIRE_CORE = 0xffd36a;
// 3.6.0 손맛 한 방: the embers the thrown log trails, alternating.
const EMBER = 0xffb347, EMBER_DEEP = 0xff7a2a;

// v2.1 leaf trap piles by the owner's branch.
const PILES = { flip: 'trapFlip', carpet: 'trapCarpet' };
// 3.4.0 the dandelion's seed puffs: they rise a little (PUFF_ARC m at the middle of the flight) and turn slowly as they float.
export const PUFFS = new Set(['puff', 'fluff', 'seednet']);
const PUFF_ARC = 0.5;
// 3.8.0 봄숲 아기 다람쥐: its drawn size, where its timer ring lies (the hero's reach: sim/events.js), how long it takes to walk home or hop to
// the hero, and its ring's tints (cream, then coral for its last SQUIRREL_LATE s).
const SQUIRREL_SCALE = 1.9, SQUIRREL_RING = EVENT.squirrel.catchR + EVENT.squirrel.size, SQUIRREL_HOME = 1.6, SQUIRREL_HOP = 0.4, SQUIRREL_LATE = 5;

export class Items {
  constructor(scene, assets, batches, terrain, fx) {
    this.assets = assets;
    this.batches = batches;
    this.terrain = terrain;
    this.fx = fx;
    this.layers = new Layers(scene);
    this.material = this.layers.own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }));
    this.lastCoins = new Map();
    this.currentCoins = new Set();
    this.goldDrops = new Set();
    // 3.6.0 손맛 한 방: the acorns of a fall the thrown log made while it was still in the air are not drawn before it lands (view/hand-feel.js).
    this.heldCoins = new Set();
    this.crates = new Map();
    this.frame = 0;
    this.params = {};
    this.drops = [];
    this.coinStamp = new WeakMap();
    this.coinBounds = new THREE.Sphere();
    // v2.1: rolling logs (id -> where it was last drawn, for the drop-in and the break-up), spent logs
    // breaking apart, and towers standing on high ground (Village.raised).
    this.rolling = [];
    this.spent = [];
    this.logFrame = 0;
    this.logTick = 0;
    this.raised = null;
    this.arcs = [];
    this.logParts = { layer: null, outline: null };
    this.trapOwners = new Map();
    // 3.4.0 where each seed puff was last drawn (id -> record, pooled), so its burst (the 'explode' event, which has no height) happens
    // at the height the puff reached; bodies: the view's Enemies (byId), for how far a puff still has to go to its target.
    this.puffs = new Map();
    this.freePuffs = [];
    this.bodies = null;
    // 5.0.0 a v5 board's own shots, traps and what they leave: whose shot each was (id -> where it was last drawn), and the impacts standing now.
    this.v5 = false;
    this.owners = new Map();
    this.shots = new Map();
    this.impacts = [];
    this.pops = new Map(); // 전복 함정: pops since its last great one. After two, the next to go is the great one, so every pile it has laid shows it.
    // 3.6.0 손맛 한 방: the thrown log in the air (view/hand-feel.js THROW_ARC), one at a time (the sim refuses a throw while the last log still
    // rolls), in a record reused for every throw; `landed` once the view says it is down, until rollLogs takes it over. arc: a scratch point.
    this.flight = { on: false, landed: false, id: null, sx: 0, sy: 0, sz: 0, tx: 0, ty: 0, tz: 0, peak: 0, yaw: 0, wide: false, age: 0, spin: 0 };
    this.arc = { x: 0, y: 0, z: 0 };
    // 3.8.0 봄숲 아기 다람쥐: the one squirrel on show. mode: 'wait' (s.event), 'home' (it walks off after eventLost), 'saved' (it hops to the hero).
    this.squirrel = { on: false, mode: 'wait', x: 0, z: 0, yaw: 0, age: 0, dx: 0, dz: 0, tx: 0, tz: 0 };
  }
  // 3.8.0 봄숲: the squirrel nobody reached walks off the road, away from the barn, and is gone (view only: the sim deleted it).
  squirrelHome(e) {
    const q = this.squirrel, d = Math.hypot(e.x, e.z) || 1;
    Object.assign(q, { on: true, mode: 'home', x: e.x, z: e.z, age: 0, dx: e.x / d, dz: e.z / d, yaw: Math.atan2(e.x, e.z) });
  }
  // The squirrel the hero reached hops into his arms.
  squirrelSaved(e, hero) {
    Object.assign(this.squirrel, { on: true, mode: 'saved', x: e.x, z: e.z, age: 0, tx: hero.x, tz: hero.z });
  }
  // The waiting squirrel (s.event) sits up at its spot, looks about and hops now and then; a ring on the ground at the hero's reach empties as its
  // time runs out. Instanced with the items (the 'squirrel' item geometry).
  drawSquirrel(s, dt, t) {
    const q = this.squirrel, ev = s.event, fx = this.fx;
    if (ev) Object.assign(q, { on: true, mode: 'wait', x: ev.x, z: ev.z });
    else if (q.mode === 'wait') q.on = false;
    if (!q.on) return;
    q.age += dt;
    let x = q.x, z = q.z, y = 0, yaw = q.yaw, k = SQUIRREL_SCALE;
    const motion = fx.feel.motion;
    if (q.mode === 'wait') {
      // It turns to look about, and gives a small double hop every couple of seconds.
      const beat = (t * 0.55) % 1;
      yaw = q.yaw = Math.atan2(s.hero.x - x, s.hero.z - z) + Math.sin(t * 1.3) * 0.9 * motion;
      y = beat < 0.2 ? 0.16 * Math.abs(Math.sin(beat * Math.PI * 10)) * motion : 0;
      const g = this.terrain.height(x, z), left = Math.max(0, Math.min(1, ev.until / EVENT.squirrel.stay));
      const late = ev.until < SQUIRREL_LATE, blink = late && fx.feel.flash > 0 && Math.floor(t * 4) % 2 === 0;
      fx.mark(x, g + 0.05, z, SQUIRREL_RING, 0xfff1cf, 0.22, 0.86);
      fx.mark(x, g + 0.052, z, SQUIRREL_RING, late ? 0xff8f6a : 0xffd56a, blink ? 0.5 : 0.85, 0.82, left);
      fx.glow(x, g + 0.55, z, 0.55, 0xfff3cf, 0.45 * fx.feel.flash);
    } else if (q.mode === 'home') {
      const u = q.age / SQUIRREL_HOME;
      if (u >= 1) { q.on = false; return; }
      const run = 3.2 * u;
      x += q.dx * run; z += q.dz * run;
      y = 0.2 * Math.abs(Math.sin(u * Math.PI * 5)) * motion;
      k *= u < 0.75 ? 1 : 1 - (u - 0.75) * 4;
    } else {
      const u = q.age / SQUIRREL_HOP;
      if (u >= 1) { q.on = false; return; }
      x += (q.tx - x) * u; z += (q.tz - z) * u;
      y = 0.9 * 4 * u * (1 - u);
      yaw = Math.atan2(q.tx - q.x, q.tz - q.z);
      k *= 1 - 0.6 * u;
    }
    this.layer('squirrel').add(place(x, this.terrain.height(x, z) + y, z, k, k, k, yaw));
  }
  // 3.6.0 the log the hero threw (a 'logRoll' with `from`: where he stood) flies from his hands to its spot on the road over FEEL.throwFlight s,
  // spinning, until landLog(id); the log on the road stays hidden until then (rollLogs).
  logArc(e) {
    if (!e.from || !Number.isFinite(e.x) || !Number.isFinite(e.z)) return false;
    const fl = this.flight, sx = e.from.x, sz = e.from.z;
    fl.on = true; fl.landed = false; fl.id = e.id; fl.age = 0; fl.spin = 0;
    fl.sx = sx; fl.sz = sz; fl.sy = this.terrain.height(sx, sz) + THROW_ARC.hand;
    fl.tx = e.x; fl.tz = e.z; fl.ty = this.terrain.height(e.x, e.z) + LOG.radius;
    fl.peak = arcPeak(Math.hypot(e.x - sx, e.z - sz));
    fl.yaw = e.yaw ?? 0; fl.wide = !!e.wide;
    return true;
  }
  // The view's hold says the log is down (hand-feel.js throwRouting land): the next rollLogs draws it on the road, already landed, with the thump.
  landLog(id) {
    const fl = this.flight;
    if (fl.on && fl.id === id) fl.landed = true;
  }
  // Is log `id` still in the air?
  flying(id) {
    const fl = this.flight;
    return fl.on && !fl.landed && fl.id === id;
  }
  // The log in the air: the log itself (its outline through a canopy too), turning THROW_ARC.turns times about its length, growing to its size on
  // the road, with a warm glow and the trail of embers behind it (glows: no particles, nothing allocates).
  flyLog(dt) {
    const fl = this.flight, fx = this.fx;
    if (!fl.on) return;
    fl.age += dt;
    // A flight the view never landed (a reset, a lost frame) ends on its own half a second late.
    if (fl.landed || fl.age > FEEL.throwFlight + 0.5) {
      if (fl.age > FEEL.throwFlight + 0.5) fl.on = false;
      return;
    }
    const f = Math.min(1, fl.age / FEEL.throwFlight), p = arcPoint(fl, f, this.arc);
    const { layer, outline } = this.logLayers();
    fl.spin = THROW_ARC.turns * 2 * Math.PI * f;
    const size = (0.9 + 0.3 * f) * (fl.wide ? LOG.wide : 1);
    const pose = place(p.x, p.y, p.z, size, size, size, fl.yaw, fl.spin);
    layer.add(pose, LOG_CHAR); outline.add(pose);
    fx.glow(p.x, p.y, p.z, 1.1 * size, 0xff5a22, 0.38);
    const embers = fx.crowded ? THROW_ARC.crowdedEmbers : THROW_ARC.embers;
    for (let i = 1; i <= embers; i++) {
      const k = f - i * THROW_ARC.trail;
      if (k <= 0) break;
      const q = arcPoint(fl, k, this.arc);
      fx.glow(q.x, q.y, q.z, 0.42 * (1 - i / (embers + 1)), i % 2 ? EMBER : EMBER_DEEP, 0.9);
    }
  }
  // The rolling log's two layers (the log, and its outline seen through what stands in front of it), made the first time a log shows.
  logLayers() {
    let layer = this.layers.map.get('log'), outline = this.layers.map.get('logOutline');
    if (!layer) {
      const geometry=this.assets.geometry('makeLogGeometry');
      layer = this.layers.layer('log', geometry, this.material, 4);
      // Show the obscured portion through a packed column or a tree canopy.
      const tint=this.layers.own(new THREE.MeshBasicMaterial({color:0xffcc83,transparent:true,opacity:0.42,
        depthFunc:THREE.GreaterDepth,depthWrite:false}));
      outline=this.layers.layer('logOutline',geometry,tint,4);
      outline.mesh.renderOrder=4;
    }
    this.logParts.layer = layer; this.logParts.outline = outline;
    return this.logParts;
  }
  // 5.0.0 which model a v5 tower's shot, trap or blast wears: { id, builder } of art/v5-shots.js, or null for the old one.
  own(look, builder, room = 64) {
    if (!look) return null;
    const key = builder + '/' + look;
    return this.layers.map.get(key) ?? this.layers.layer(key, this.assets.geometry(builder, look), this.matt5 ??= this.layers.own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, flatShading: true })), room);
  }
  // A blast carries no owner: it is the nearest shot of its kind seen in the last frame (an 'explode' before the shot was ever drawn has none).
  impact(e) {
    if (!this.v5 || !(e.r > 0)) return;
    let best = null, near = 9;
    for (const q of this.shots.values()) {
      const d = (q.x - e.x) ** 2 + (q.z - e.z) ** 2;
      if (d < near && (e.kind === undefined || q.kind === e.kind)) { near = d; best = q; }
    }
    const look = best && impactLook(best.form);
    if (!look) return;
    if (this.impacts.length >= 10) this.impacts.shift();
    this.impacts.push({ look, x: e.x, z: e.z, r: Math.min(2.6, e.r), age: 0, yaw: (e.x * 7.3 + e.z * 3.1) % 6.28 });
  }
  popped(e) { this.pops.set(e.towerId, e.giant ? 0 : Math.min(2, (this.pops.get(e.towerId) ?? 0) + 1)); }
  // Up in 80 ms, and down into the ground over 350.
  drawImpacts(dt) {
    let n = 0;
    for (const q of this.impacts) {
      q.age += dt;
      const up = Math.min(1, q.age / 0.08), down = Math.max(0, (q.age - 0.12) / 0.35);
      if (down >= 1) continue;
      this.impacts[n++] = q;
      const w = q.r * (0.55 + 0.45 * up), h = q.r * up * (1 - down * down);
      this.own(q.look, 'makeImpactGeometry', 16).add(place(q.x, this.terrain.height(q.x, q.z) - 0.25 * down, q.z, w, Math.max(0.02, h), w, q.yaw));
    }
    this.impacts.length = n;
  }
  ownShot(q, look, t) {
    const puff = PUFFS.has(q.kind), bug = q.kind === 'bee' || q.kind === 'hornet', hill = this.raised?.get(q.owner);
    const lift = hill ? HILL.top * Math.max(0, 1 - ((q.x - hill.x) ** 2 + (q.z - hill.z) ** 2) / 36) : 0, wobble = bug ? 0.074 * Math.sin(t * 28 + q.id) : 0;
    const y = puff ? this.puffArc(q, this.frame) : q.y + lift + wobble, yaw = Math.atan2(q.vx, q.vz), pitch = puff ? 0 : -Math.atan2(q.vy, Math.hypot(q.vx, q.vz));
    this.own(look, 'makeShotGeometry').add(place(q.x + wobble, y, q.z, 1.5, 1.5, 1.5, yaw, pitch, puff ? t * 2.4 + q.id : bug ? wobble * 4 : 0));
  }
  // 3.4.0 the puff that burst at (e.x, e.z): the nearest one of e.kind last drawn within 2.5 m. Returns {y, owner} (the record, which
  // is then let go) or null when no puff of it was ever drawn (one launched and burst between two frames).
  puffAt(e) {
    let best = null, d = 6.25;
    for (const r of this.puffs.values()) {
      if (r.kind !== e.kind) continue;
      const dd = (r.x - e.x) ** 2 + (r.z - e.z) ** 2;
      if (dd < d) { d = dd; best = r; }
    }
    if (best) best.spent = true;
    return best;
  }
  puffArc(q, frame) {
    let r = this.puffs.get(q.id);
    if (!r) {
      r = this.freePuffs.pop() ?? {};
      r.sx = q.x; r.sz = q.z; r.kind = q.kind; r.owner = q.owner; r.spent = false;
      this.puffs.set(q.id, r);
    }
    const target = q.targetId != null ? this.bodies?.byId.get(q.targetId) : null;
    const gone = Math.hypot(q.x - r.sx, q.z - r.sz), left = target ? Math.hypot(target.x - q.x, target.z - q.z) : 0;
    const f = gone + left > 0.01 ? gone / (gone + left) : 1;
    r.x = q.x; r.z = q.z; r.y = q.y + PUFF_ARC * 4 * f * (1 - f); r.frame = frame;
    return r.y;
  }
  // A laid trap flies from the arm's cup to its spot as a leaf bundle over TRAP.arm s (it arms when it lands).
  leafArc(e, muzzle) {
    if (!Number.isFinite(e.tx) || !Number.isFinite(e.tz)) return;
    this.arcs.push({ sx: muzzle?.x ?? e.x, sy: muzzle?.y ?? 1.2, sz: muzzle?.z ?? e.z, tx: e.tx, tz: e.tz, age: 0 });
  }
  traps(s, dt, t) {
    const owners = this.trapOwners;
    if (s.traps?.length) {
      owners.clear();
      for (const tower of s.towers) if (tower.type === 'trap') owners.set(tower.id, tower);
    }
    for (const q of s.traps ?? []) {
      const g = this.terrain.height(q.x, q.z), owner = owners.get(q.owner);
      const scale = q.armT > 0 ? 0.4 + 0.6 * (1 - q.armT / TRAP.arm) : 1 + 0.04 * Math.sin(4 * t + q.id);
      (this.v5 && owner ? this.own(trapLook(owner.form, this.pops.get(owner.id) === 2), 'makeTrapGeometry') : this.layer(PILES[owner?.branchId] ?? 'trap')).add(place(q.x, g + 0.02, q.z, scale, scale, scale, q.id * 2.4));
      // A live-trap ring, so an armed pile never reads as scenery.
      if (!(q.armT > 0)) this.fx.mark(q.x, g + 0.04, q.z, 0.55, this.v5 ? 0x2a1a14 : 0xe0592f, this.v5 ? 0.5 : 0.35, this.v5 ? 0 : 0.82);
    }
    let keep = 0;
    for (const a of this.arcs) {
      a.age += dt;
      const f = Math.min(1, a.age / TRAP.arm), ty = this.terrain.height(a.tx, a.tz) + 0.1;
      if (f >= 1) {
        this.fx.burst('leaf', a.tx, ty + 0.05, a.tz, 3, 0xee8a2a, 0.8);
        continue;
      }
      const y = a.sy + (ty - a.sy) * f + 1.2 * 4 * f * (1 - f);
      this.layer('leafBundle').add(place(a.sx + (a.tx - a.sx) * f, y, a.sz + (a.tz - a.sz) * f, 1, 1, 1, f * 9, f * 4));
      this.arcs[keep++] = a;
    }
    this.arcs.length = keep;
  }
  fallingCone(e, s) {
    for (const q of s.projectiles) if (q.kind === 'ultCone' && q.x === e.x && q.z === e.z) return;
    // A vertical shot can resolve within a single sim tick. Retain its short flight
    // across presented frames and synchronize the visual impact with its landing.
    this.drops.push({ x: e.tx, z: e.tz, y: e.y, age: 0, life: FEEL.ultimateFall, impact: null });
  }
  deferImpact(e) {
    if (e.kind !== 'ult') return false;
    for (const d of this.drops)
      if (d.x === e.x && d.z === e.z && !d.impact) {
        d.impact = e;
        return true;
      }
    return false;
  }
  layer(kind) {
    let l = this.layers.map.get(kind);
    if (!l) l = this.layers.layer(kind, this.assets.geometry('makeProjectileGeometry', kind), this.material, 64);
    return l;
  }
  gildDrop(ids) {
    for (const id of ids) this.goldDrops.add(id);
  }
  holdCoins(ids) {
    for (const id of ids) this.heldCoins.add(id);
  }
  steal(e, thief, s) {
    if (!thief) return;
    this.currentCoins.clear();
    for (const c of s.coins) this.currentCoins.add(c.id);
    let n = 0;
    for (const c of this.lastCoins.values()) {
      if (n >= e.count) break;
      if (!this.currentCoins.has(c.id) && c.state === 'rest' && Math.hypot(c.x - thief.x, c.z - thief.z) < 8.3) {
        this.fx.zip(c.x, 0.24, c.z, thief.x, thief.y + 0.62, thief.z, n * 0.025, thief);
        n++;
        this.lastCoins.delete(c.id);
      }
    }
    // A newly settled coin can be stolen between two presented frames.
    while (n < Math.min(e.count, 12)) {
      const a = n * 2.4 + thief.yaw;
      this.fx.zip(
        thief.x + Math.sin(a) * 0.85,
        0.23,
        thief.z + Math.cos(a) * 0.85,
        thief.x,
        thief.y + 0.6,
        thief.z,
        n * 0.025,
        thief,
      );
      n++;
    }
  }
  // v2.1 log roll: each log drops across its road with a thump, then rolls toward the burrow, spinning by
  // the distance it has covered (log.d shrinks as it goes), with a small bounce and dust kicked up behind it.
  // A log the sim no longer lists has reached the end of its run (logEnd): it sinks and shrinks for
  // LOG_BREAK s under the splinters. At most two logs exist, so the records live in short arrays.
  rollLogs(logs, dt, t) {
    const fx = this.fx, r = LOG.radius, frame = ++this.logFrame;
    const { layer, outline } = this.logLayers();
    const tick = Math.floor(t * 22), emit = tick !== this.logTick;
    this.logTick = tick;
    for (const log of logs) {
      // 3.6.0 a thrown log is not on the road before it lands (flyLog draws it in the air).
      if (this.flying(log.id)) continue;
      let rec = null;
      for (const row of this.rolling) if (row.id === log.id) rec = row;
      if (!rec) {
        this.rolling.push(rec = { id: log.id, age: 0, x: 0, z: 0, yaw: log.yaw, d: log.d, spin: 0, frame });
        // 3.6.0 one that flew in lands on the road where its arc ends: no drop from above, the same turn it had in the air, and the thump now.
        const fl = this.flight;
        if (fl.on && fl.landed && fl.id === log.id) {
          fl.on = false;
          rec.age = LOG_DROP;
          rec.spin = fl.spin;
          this.thump(log);
        }
      }
      // At a bend the road turns a quarter: the log swings round in a moment instead of snapping. It reads the
      // same end for end, so it swings the short way (mod π) and rolls by the cosine of its lag, which keeps
      // the roll the right way round and continuous through the swing.
      let lag = log.yaw - rec.yaw;
      lag -= Math.PI * Math.round(lag / Math.PI);
      rec.yaw += lag * Math.min(1, dt * 14);
      rec.spin += Math.cos(log.yaw - rec.yaw) * (log.d - rec.d) / r;
      rec.d = log.d; rec.x = log.x; rec.z = log.z; rec.frame = frame;
      const k = Math.min(1, rec.age / LOG_DROP), fall = (1 - k) ** 2;
      const ground = this.terrain.height(log.x, log.z);
      if (rec.age < LOG_DROP && rec.age + dt >= LOG_DROP) this.thump(log);
      rec.age += dt;
      // a: along the log as drawn; b: the march (toward the barn), where the dust it kicks up goes.
      const ax = Math.cos(rec.yaw), az = -Math.sin(rec.yaw), bx = Math.sin(log.yaw), bz = Math.cos(log.yaw);
      const y = ground + r + 1.5 * fall + 0.09 * Math.abs(Math.sin(log.d * 1.7)) * k;
      // 3.2.0 Lv25: the evolved log is a thicker one.
      const size = (0.9 + 0.3 * k) * (log.wide ? LOG.wide : 1);
      const pose=place(log.x, y, log.z, size, size, size, rec.yaw, rec.spin);
      // 3.2.3 the burning log: scorched bark, flames along its back and a glow on the road under it.
      layer.add(pose, log.fire ? LOG_CHAR : 0xffffff); outline.add(pose);
      if (log.fire && k >= 1) this.burn(log, rec, size, tick);
      for (let i = -1; i <= 1; i++)
        fx.mark(log.x + ax * i * 0.72, ground + 0.036, log.z + az * i * 0.72, 0.95 * size, 0x33213c, 0.5 * (1 - 0.6 * fall), 0);
      if (!emit || k < 1) continue;
      const side = ((tick + log.id) % 3 - 1) * 0.78;
      // The dust it kicks up goes out behind it, whichever way it rolls.
      const behind = log.dir < 0 ? 1 : -1;
      fx.particle('dust', log.x + behind * bx * 0.6 + ax * side, ground + 0.2, log.z + behind * bz * 0.6 + az * side,
        behind * bx * 1.3, 0.7, behind * bz * 1.3, 0xf3e3c4, 0.42, 0.7, -0.5);
      if (tick % 2 === 0)
        fx.particle(tick % 4 ? 'leaf' : 'chip', log.x + ax * side, ground + 0.35, log.z + az * side,
          behind * bx * 2.2 + ax * side, 3, behind * bz * 2.2 + az * side, tick % 4 ? 0xf08a2c : 0x9b6a43, 0.16, 0.6, 8);
    }
    let keep = 0;
    for (const rec of this.rolling) {
      if (rec.frame === frame) this.rolling[keep++] = rec;
      else {
        rec.age = 0;
        this.spent.push(rec);
      }
    }
    this.rolling.length = keep;
    keep = 0;
    for (const rec of this.spent) {
      const k = rec.age / LOG_BREAK;
      rec.age += dt;
      if (k >= 1) continue;
      this.spent[keep++] = rec;
      const ground = this.terrain.height(rec.x, rec.z), size = (1 - k) ** 2;
      layer.add(place(rec.x, ground + r * size, rec.z, size, size, size, rec.yaw, rec.spin + k));
    }
    this.spent.length = keep;
  }
  // The thump as a log lands on the road.
  thump(log) {
    const fx = this.fx, ground = this.terrain.height(log.x, log.z);
    fx.burst('dust', log.x, ground + 0.15, log.z, 9, 0xd2b48a, 1.9);
    fx.ring(log.x, log.z, 1.7, 0xf2d9b1, 0.34, 0.84, ground + 0.07);
    fx.feel.bump(0.1);
  }
  // 3.2.3 the flames of a burning log: three tongues along its back with a lighter core each, a hot glow and now and then a spark that rises.
  burn(log, rec, size, tick) {
    const fx = this.fx, ground = this.terrain.height(log.x, log.z), top = ground + LOG.radius * size * 1.75, ax = Math.cos(rec.yaw), az = -Math.sin(rec.yaw);
    for (let i = -1; i <= 1; i++) {
      const lick = 0.5 + 0.5 * Math.abs(Math.sin(tick * 0.9 + i * 2.1 + log.id)), h = (0.55 + 0.6 * lick) * size, w = 0.34 * size;
      const x = log.x + ax * i * 0.72 * size, z = log.z + az * i * 0.72 * size;
      fx.flame(x, top, z, w, h, FIRE_OUT, 0.12 * Math.sin(tick * 0.7 + i), 0.1 * Math.cos(tick * 0.6 + i), i * 1.9);
      fx.flame(x, top, z, w * 0.55, h * 0.64, FIRE_CORE, 0, 0, i * 1.9);
    }
    fx.glow(log.x, top, log.z, 1.5 * size, 0xff5a22, 0.38);
  }
  update(s, dt, t, frustum, logs = s.logs) {
    this.frame++;
    const heroY = this.terrain.height(s.hero.x, s.hero.z) + 0.6;
    for (const c of s.coins) {
      this.lastCoins.set(c.id, c);
      this.coinStamp.set(c, this.frame);
      // Keep theft bookkeeping even for hidden coins. The sphere includes the mound, toss, glint and magnet trail.
      this.coinBounds.center.set(c.x, c.y + 1, c.z);
      this.coinBounds.radius = 3;
      if (frustum && !frustum.intersectsSphere(this.coinBounds)) continue;
      if (this.heldCoins.size && this.heldCoins.has(c.id)) continue;
      const rest = c.state === 'rest',
        magnet = c.state === 'magnet';
      const golden = c.golden || this.goldDrops.has(c.id);
      const bob = rest ? 0.081 * (0.5 + 0.5 * Math.sin(t * 3.8 + c.id)) : 0;
      // v2.1: acorns never expire (no blink); a pile that other pieces joined looks bigger.
      const scale = 1.6 * (golden ? 1.24 : 1) * Math.min(1.9, 1 + 0.15 * Math.log2(Math.max(1, c.value / 6)));
      // Accentuate the first airborne arc. The lift returns to zero before
      // resting and carries continuously into an early magnet pickup.
      const u = Math.min(1,c.age/.56);
      const fountain = 4*u*(1-u)*(.77+.21*Math.sin(c.id));
      const y = Math.max(c.y, 0.135 * scale) + bob + fountain + this.terrain.height(c.x, c.z);
      this.layer(golden ? 'goldCoin' : 'acornCoin').add(
        place(c.x, y, c.z, scale, scale, scale, t * 2.8 + c.id, 0, Math.sin(c.id) * 0.18),
        0xffffff,
      );
      if (golden) {
        const glint = Math.max(0, Math.sin(t * FEEL.twinkleRate * this.fx.feel.motion + c.id));
        this.fx.glow(c.x, y + 0.16, c.z, 0.25 + glint * 0.15, 0xffc43c);
        if (glint > 0.35 && this.fx.feel.flash)
          this.fx.facingStar(c.x + 0.16, y + 0.29, c.z, 0.15 * glint * this.fx.feel.flash, 0xffeda2);
      }
      if (magnet) {
        const dx = s.hero.x - c.x,
          dz = s.hero.z - c.z,
          dy = heroY - y,
          d = Math.hypot(dx, dy, dz) || 1;
        const tail = Math.min(FEEL.magnetTail, 0.54 + 0.12 / d) * this.fx.feel.motion;
        this.fx.beam(
          c.x,
          y + 0.11,
          c.z,
          c.x - (dx / d) * tail,
          y + 0.1 - (dy / d) * tail,
          c.z - (dz / d) * tail,
          golden ? 0.055 : 0.04,
          golden ? 0xffca39 : 0xffdc96,
        );
        if ((this.frame + c.id) % 5 === 0) this.fx.burst('star', c.x, y, c.z, 1, 0xffe8a0, 0.35);
      }
    }
    for (const c of this.lastCoins.values()) if (this.coinStamp.get(c) !== this.frame) this.lastCoins.delete(c.id);
    for (const id of this.goldDrops) if (!this.lastCoins.has(id)) this.goldDrops.delete(id);
    if (this.v5) {
      this.owners.clear();
      for (const t of s.towers) this.owners.set(t.id, t.form ?? t.type);
      for (const [id, q] of this.shots) if (q.frame < this.frame - 1) this.shots.delete(id);
    }
    for (const q of s.projectiles) {
      if (this.v5 && q.owner !== 'hero') {
        const form = this.owners.get(q.owner), rec = this.shots.get(q.id) ?? {};
        rec.x = q.x; rec.z = q.z; rec.kind = q.kind; rec.form = form; rec.frame = this.frame;
        this.shots.set(q.id, rec);
        const look = shotLook(form, q.kind);
        if (look) { this.ownShot(q, look, t); continue; }
      }
      if (BOOMERANGS.has(q.kind)) {
        // 3.2.3 도토리 부메랑: it spins flat, with a warm glow and a short streak behind it.
        const y = q.y + this.terrain.height(q.x, q.z);
        this.layer(q.kind).add(place(q.x, y, q.z, 1.45, 1.45, 1.45, t * 24 + q.id * 1.7));
        this.fx.glow(q.x, y, q.z, 0.75, 0xffe3a0, 0.5);
        this.fx.beam(q.x, y, q.z, q.x - q.vx * 0.05, y - q.vy * 0.05, q.z - q.vz * 0.05, 0.03, 0xfff0c2);
        continue;
      }
      if (PUFFS.has(q.kind)) {
        const y = this.puffArc(q, this.frame), k = 1.5;
        this.layer(q.kind).add(place(q.x, y, q.z, k, k, k, Math.atan2(q.vx, q.vz), 0, t * 2.4 + q.id));
        continue;
      }
      const bug = q.kind === 'bee' || q.kind === 'hornet',
        jet = q.kind === 'jet',
        ult = q.kind === 'ultCone';
      const yaw = Math.atan2(q.vx, q.vz),
        pitch = -Math.atan2(q.vy, Math.hypot(q.vx, q.vz));
      const wobble = bug ? 0.074 * Math.sin(t * 28 + q.id) : 0;
      const k = ult ? FEEL.coneScale : 1.5 * (jet ? 0.2 : 1);
      // A tower on high ground stands HILL.top above the sim's muzzle: its shots ease down over 6 m.
      const hill = this.raised?.get(q.owner);
      const lift = hill ? HILL.top * Math.max(0, 1 - ((q.x - hill.x) ** 2 + (q.z - hill.z) ** 2) / 36) : 0;
      this.layer(q.kind).add(
        place(q.x + wobble, q.y + lift + wobble, q.z, k, k, jet ? 1.23 : k, yaw, pitch, bug ? wobble * 4 : 0),
      );
      if (ult) {
        this.fx.beam(q.x, q.y + 0.2, q.z, q.x, q.y + 1.17, q.z, 0.13, 0xffcc67);
        this.fx.glow(q.x, q.y + 0.25, q.z, 0.41, 0xffb645);
      }
    }
    if (this.puffs.size) for (const [id, r] of this.puffs) if (r.frame !== this.frame || r.spent) { this.puffs.delete(id); this.freePuffs.push(r); }
    if (this.flight.on) this.flyLog(dt);
    if (logs?.length || this.rolling.length || this.spent.length) this.rollLogs(logs, dt, t);
    this.traps(s, dt, t);
    if (this.impacts.length) this.drawImpacts(dt);
    this.params.t = t;
    let keep = 0;
    for (const d of this.drops) {
      const k = Math.min(1, d.age / d.life);
      d.age += dt;
      if (k === 1) {
        if (d.impact) this.fx.explode(d.impact);
        continue;
      }
      const y = 0.08 + d.y * (1 - k * k),
        x = d.x + 0.32 * (1 - k);
      this.layer('ultCone').add(place(x, y, d.z, FEEL.coneScale, FEEL.coneScale, FEEL.coneScale, k * 2, k * 1.4));
      this.fx.beam(x, y + 0.28, d.z, x + 0.13, y + 1.36, d.z, 0.13, 0xffca65);
      this.fx.glow(x, y + 0.37, d.z, 0.43, 0xffad43);
      this.drops[keep++] = d;
    }
    this.drops.length = keep;
    for (const c of s.crates) {
      let rec = this.crates.get(c.id);
      if (!rec) {
        rec = this.batches.attach(this.assets.rig('makeCrate'), 'crate', false);
        rec.rig.root.scale.setScalar(1.3);
        rec.id = c.id;
        rec.landed = false;
        rec.collapse = 1;
        this.crates.set(c.id, rec);
      }
      rec.frame = this.frame;
      const rig = rec.rig,
        root = rig.root,
        g = this.terrain.height(c.x, c.z);
      if (c.landed && !rec.landed) {
        this.fx.ring(c.x, c.z, 1.42, 0xf2d9b1);
        this.fx.burst('dust', c.x, 0.12, c.z, 8, 0xc5a47f, 1.4);
        // 3.0.9: it lands with a gold shock ring and a spray of stars, then the light pillar stays.
        this.fx.ring(c.x, c.z, 3.4, 0xffd15c, 0.7, 0.8, g + 0.07);
        this.fx.sparkles(c.x, g + 0.5, c.z, 14, 2.6, false, 0, true);
      }
      rec.landed = c.landed;
      root.position.set(c.x, g + c.y + (c.landed ? 0.055 * (1 + Math.sin(t * 4)) : 0), c.z);
      rig.update(dt, this.params);
      if (rig.parts.chute) {
        rec.collapse = c.landed ? Math.max(0, rec.collapse - dt * 3.4) : 1;
        if (rec.collapse === 0) rig.parts.chute.scale.setScalar(0);
        else rig.parts.chute.scale.set(1, rec.collapse, 1);
        rig.parts.chute.visible = rec.collapse > 0;
      }
      this.batches.sync(rec);
      if (c.landed) this.beacon(c, rec, g, dt, t);
    }
    for (const r of this.crates.values())
      if (r.frame !== this.frame) {
        this.batches.remove(r);
        this.crates.delete(r.id);
      }
    this.drawSquirrel(s, dt, t);
    this.layers.flush();
  }
  // 3.0.9: a supply crate cannot be missed. A tall pillar of light (it flickers in its last seconds, a red ring then), two
  // rings (one beating, one spreading), a glow above and stars drifting up. Reduced motion or no flashes keep the pillar and
  // the rings still; the pillar itself is information, never turned off.
  beacon(c, rec, g, dt, t) {
    const fx = this.fx, calm = !(fx.feel.flash > 0) || fx.feel.motion < 1, late = c.ttl < 6;
    const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 6), spread = calm ? 0.5 : (t * 0.9) % 1;
    const tint = late ? 0xff8a64 : 0xffd968;
    const lit = !late || calm || Math.floor(t * 7) % 2 === 0;
    fx.mark(c.x, g + 0.051, c.z, 0.77 + 0.16 * beat, late ? 0xff9a72 : 0xffcf60, 0.62, 0.9);
    fx.mark(c.x, g + 0.052, c.z, 1.2 + 2.4 * spread, tint, 0.62 * (1 - spread), 0.82);
    fx.glow(c.x, g + 0.5, c.z, 0.62 + 0.14 * beat, tint);
    if (lit) {
      fx.glowShaft(c.x, g + 0.1, c.z, c.x, g + 15, c.z, 0.2 + 0.04 * beat, tint);
      fx.glow(c.x, g + 2.7, c.z, 1.1 + 0.3 * beat, tint);
    }
    rec.spark = (rec.spark ?? 0) + dt;
    if (rec.spark >= 0.13 && !calm) {
      rec.spark = 0;
      const a = (Math.sin(c.id * 12.9898 + t * 3.1) * 43758.5453) % 1, ring = 0.35 + 0.45 * Math.abs(a);
      fx.particle('star', c.x + Math.cos(a * 40) * ring, g + 0.25, c.z + Math.sin(a * 40) * ring, 0, 1.7 + Math.abs(a), 0,
        late ? 0xffb090 : 0xfff0a8, 0.2, 1.2, -0.3, true);
    }
  }
  reset() {
    for (const c of this.crates.values()) this.batches.remove(c);
    this.crates.clear();
    this.currentCoins.clear();
    this.lastCoins.clear();
    this.goldDrops.clear();
    this.heldCoins.clear();
    this.rolling.length = this.spent.length = 0;
    this.flight.on = this.flight.landed = false;
    this.drops.length = 0;
    this.arcs.length = 0;
    this.shots.clear();
    this.owners.clear();
    this.pops.clear();
    this.impacts.length = 0;
    this.squirrel.on = false;
    for (const r of this.puffs.values()) this.freePuffs.push(r);
    this.puffs.clear();
    this.layers.clear();
    this.frame = 0;
  }
  dispose() {
    this.reset();
    this.layers.dispose();
  }
}
