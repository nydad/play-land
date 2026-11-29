import * as THREE from 'three';
import { FEEL } from './feel.js';
import { TRAP } from '../data/constants.js';
import { Layers, place } from './instances.js';

// v2.1 leaf trap piles by the owner's branch.
const PILES = { flip: 'trapFlip', carpet: 'trapCarpet' };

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
    this.crates = new Map();
    this.frame = 0;
    this.params = {};
    this.drops = [];
    this.coinStamp = new WeakMap();
    this.arcs = [];
    this.trapOwners = new Map();
  }
  // A laid trap flies from the arm's cup to its spot as a leaf bundle over TRAP.arm s (it arms when it lands).
  leafArc(e, muzzle) {
    if (!Number.isFinite(e.tx) || !Number.isFinite(e.tz)) return;
    this.arcs.push({ sx: muzzle?.x ?? e.x, sy: muzzle?.y ?? 1.2, sz: muzzle?.z ?? e.z, tx: e.tx, tz: e.tz, age: 0 });
  }
  traps(s, dt, t) {
    const owners = this.trapOwners;
    owners.clear();
    for (const tower of s.towers) if (tower.type === 'trap') owners.set(tower.id, tower);
    for (const q of s.traps ?? []) {
      const g = this.terrain.height(q.x, q.z), owner = owners.get(q.owner);
      const scale = q.armT > 0 ? 0.4 + 0.6 * (1 - q.armT / TRAP.arm) : 1 + 0.04 * Math.sin(4 * t + q.id);
      this.layer(PILES[owner?.branchId] ?? 'trap').add(place(q.x, g + 0.02, q.z, scale, scale, scale, q.id * 2.4));
      // A live-trap ring, so an armed pile never reads as scenery.
      if (!(q.armT > 0)) this.fx.mark(q.x, g + 0.04, q.z, 0.55, 0xe0592f, 0.35, 0.82);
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
  update(s, dt, t) {
    this.frame++;
    const heroY = this.terrain.height(s.hero.x, s.hero.z) + 0.6;
    for (const c of s.coins) {
      this.lastCoins.set(c.id, c);
      this.coinStamp.set(c, this.frame);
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
    for (const q of s.projectiles) {
      const bug = q.kind === 'bee' || q.kind === 'hornet',
        jet = q.kind === 'jet',
        ult = q.kind === 'ultCone';
      const yaw = Math.atan2(q.vx, q.vz),
        pitch = -Math.atan2(q.vy, Math.hypot(q.vx, q.vz));
      const wobble = bug ? 0.074 * Math.sin(t * 28 + q.id) : 0;
      const k = ult ? FEEL.coneScale : 1.5 * (jet ? 0.2 : 1);
      this.layer(q.kind).add(
        place(q.x + wobble, q.y + wobble, q.z, k, k, jet ? 1.23 : k, yaw, pitch, bug ? wobble * 4 : 0),
      );
      if (ult) {
        this.fx.beam(q.x, q.y + 0.2, q.z, q.x, q.y + 1.17, q.z, 0.13, 0xffcc67);
        this.fx.glow(q.x, q.y + 0.25, q.z, 0.41, 0xffb645);
      }
    }
    this.traps(s, dt, t);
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
      if (c.landed) {
        this.fx.mark(c.x, g + 0.051, c.z, 0.77, 0xffcf60, 0.54, 0.91);
        this.fx.glow(c.x, g + 0.42, c.z, 0.46, 0xffd968);
      }
    }
    for (const [id, r] of this.crates)
      if (r.frame !== this.frame) {
        this.batches.remove(r);
        this.crates.delete(id);
      }
    this.layers.flush();
  }
  reset() {
    for (const c of this.crates.values()) this.batches.remove(c);
    this.crates.clear();
    this.currentCoins.clear();
    this.lastCoins.clear();
    this.goldDrops.clear();
    this.drops.length = 0;
    this.arcs.length = 0;
    this.layers.clear();
    this.frame = 0;
  }
  dispose() {
    this.reset();
    this.layers.dispose();
  }
}
