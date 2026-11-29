// view/index.js forwards village.upgradeRoll({towerId, grade, level, granted}, numbers)
// and village.traitChosen({towerId, traitId}). granted contains the auto-awarded trait rows.
// Pass the view's Numbers instance here for the level label and drop the old 'upgrade' label.
// The next village update resolves both events against the new tower rig.
import * as THREE from 'three';
import { levelCost } from '../data/towers.js';
import { towerForm } from '../art/star-forms.js';
import { towerStarHeight } from './art.js';
import { upgradeDiscount } from './reward-cues.js';
import { FEEL } from './feel.js';
import { ORCHARD_IDS } from '../data/map.js';

const warm = new THREE.Color(0xfff6bb),
  hot = new THREE.Color(0xff741e),
  beamColor = new THREE.Color();
const towerScale = 1.2;
function turn(from, to, k) {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
}
function pop(age) {
  const k = age / FEEL.buildTime;
  if (k >= 1) return 1;
  if (k < 0.38) return FEEL.buildStart + (FEEL.buildPeak - FEEL.buildStart) * (1 - (1 - k / 0.38) ** 2);
  return 1 + (FEEL.buildPeak - 1) * Math.cos((k - 0.38) * 11) * (1 - (k - 0.38) / 0.62) ** 2;
}
export class Village {
  constructor(assets, batches, terrain, fx, enemies) {
    this.assets = assets;
    this.batches = batches;
    this.terrain = terrain;
    this.fx = fx;
    this.enemies = enemies;
    this.towers = new Map();
    this.plots = new Map();
    this.towerById = new Map();
    this.upgradeEvents = [];
    this.params = {};
    this.tip = new THREE.Vector3();
    this.frame = 0;
    this.step = 0;
    this.lastTime = 0;
    this.padModel = assets.rig('makePad').root;
    this.baseModel = assets.rig('makePlotBase').root;
    this.orchardModel = assets.rig('makeOrchardBase').root;
    this.hillModel = assets.rig('makeHillBase').root;
  }
  clear() {
    this.batches.remove(this.hero);
    this.batches.remove(this.barn);
    for (const r of this.towers.values()) this.batches.remove(r);
    for (const r of this.plots.values()) {
      this.batches.remove(r.pad);
      this.batches.remove(r.base);
      if (r.hill) this.batches.remove(r.hill);
    }
    this.hero = this.barn = null;
    this.towers.clear();
    this.towerById.clear();
    this.upgradeEvents.length = 0;
    this.plots.clear();
    this.recommend = null;
    this.wake = 0;
    this.step = 0;
    this.lastTime = 0;
    this.frame = 0;
  }
  reset(s) {
    this.clear();
    this.hero = this.batches.attach(this.assets.rig('makeHero'), 'hero');
    this.barn = this.batches.attach(this.assets.rig('makeBarn'), 'barn');
    this.hero.rig.root.rotation.y = s.hero.yaw;
    this.hero.rig.root.scale.setScalar(1.35);
    this.barn.rig.root.position.set(s.barn.x, 0, s.barn.z);
  }
  tower(t, dt, time, periodic) {
    let rec = this.towers.get(t.id);
    if (!rec || rec.level !== t.level || rec.branch !== t.branch || rec.family !== t.type) {
      const form = towerForm({family:t.type, level:t.level, branch:t.branch});
      if (rec?.formKey !== form.key) {
        this.batches.remove(rec);
        rec = this.batches.attach(this.assets.rig('makeTower', t.type, t.level, form.branch), 'tower/' + form.key);
        rec.formKey = form.key;
        rec.pinTimes = new Map();
        this.towers.set(t.id, rec);
      }
      Object.assign(rec, { level: t.level, branch: t.branch, family: t.type, yaw: t.yaw });
    }
    const rig = rec.rig,
      root = rig.root;
    root.position.set(t.x, 0, t.z);
    root.scale.setScalar(towerScale * pop(t.buildT));
    rec.yaw = turn(rec.yaw, t.yaw, 1 - Math.exp(-dt * 16));
    const p = this.params;
    p.yaw = rec.yaw;
    p.fireT = t.fireT;
    p.active = t.targetId != null || t.fireT < 0.22;
    p.stunned = t.stunned;
    p.disabled = t.disabled;
    p.heat = t.beams[0]?.heat ?? 0;
    p.t = time;
    rig.update(dt, p);
    this.batches.sync(rec, t.stunned ? 0xacacb7 : 0xffffff, 0, t.stunned ? 0.78 : 0);
    for (const e of this.upgradeEvents) {
      if (e.towerId !== t.id) continue;
      // buildT resets on purchase. Clear the full-size roof as the new rig springs up.
      const y = towerStarHeight(rec) + rec.starHeight * Math.max(0, towerScale - root.scale.y);
      if (e.traitId) {
        rec.pinTimes.set(e.traitId, time);
        this.fx.traitChosen(t.x, y, t.z);
      } else {
        for (const trait of e.granted) rec.pinTimes.set(trait.id, time);
        this.fx.upgradeRoll(t.x, y, t.z, e.grade);
        e.numbers.upgrade(t.id, e.level, t.x, y, t.z, e.grade, this.fx.feel.motion < 1);
      }
    }
    if (t.traits?.length && rig.parts.traitPins) {
      const rim = this.tip.setFromMatrixPosition(rig.parts.traitPins.matrixWorld);
      for (let i = 0; i < t.traits.length; i++) {
        const age = time - (rec.pinTimes.get(t.traits[i].id) ?? -Infinity);
        this.fx.traitPin(t.x, rim.y, t.z, rim.z - t.z, i, t.traits.length, Math.max(0, 1 - age / 0.6));
      }
    }
    if (t.buffed) {
      // The muzzle follows the head height on every branch. Keep the orbit centered on the tower.
      const height = rig.parts.muzzle ? this.tip.setFromMatrixPosition(rig.parts.muzzle.matrixWorld).y : 1.8;
      const radius = 0.87 * root.scale.x;
      for (let i = 0; i < 3; i++) {
        const angle = time * 1.8 + t.id + i * Math.PI * 2 / 3;
        this.fx.glow(t.x + radius * Math.cos(angle), height + 0.18 * Math.sin(2 * angle),
          t.z + radius * Math.sin(angle), 0.18, 0xeaff79, 1);
      }
    }
    if (!periodic && !t.beams.length) return;
    if (t.disabled && periodic && (this.step + t.id) % 4 === 0)
      this.fx.burst('dust', t.x, 0.12, t.z, 2, 0xb8a48b, 0.8);
    if (t.cheered && periodic && (this.step + t.id) % 12 === 0)
      this.fx.burst('note', t.x + 0.4, 1.65, t.z, 1, 0x80ddd7, 0.65);
    if (!t.beams.length || t.disabled || t.stunned) return;
    const tip = this.tip;
    if (rig.parts.muzzle) rig.parts.muzzle.getWorldPosition(tip);
    else tip.set(t.x, 1.8, t.z);
    for (const b of t.beams) {
      const e = this.enemies.byId.get(b.targetId);
      if (!e) continue;
      const q = Math.min(1, Math.max(0, b.heat)),
        r = (0.065 + 0.11 * q) * (1 + FEEL.beamFlicker * this.fx.feel.flash * Math.sin(time * 60 + e.id));
      const y = e.y + this.enemies.headHeight(e) * 0.58 + this.terrain.height(e.x, e.z);
      beamColor.copy(warm).lerp(hot, q).multiplyScalar(1.3);
      this.fx.lightBeam(tip.x, tip.y, tip.z, e.x, y, e.z, r, beamColor);
      this.fx.glow(e.x, y, e.z, 0.29 + q * 0.37, 0xffb335);
      if (periodic && (this.step + e.id) % 2 === 0) this.fx.burst('star', e.x, y, e.z, 1, 0xffc553, 1.35);
    }
  }
  plot(p, t, h, time, discount) {
    let rec = this.plots.get(p.id);
    if (!p.open && !rec) return;
    if (!rec) {
      // v2: empty orchard plots show a fenced sapling instead of the build marker.
      const orchard = ORCHARD_IDS.has(p.id),
        pad = { root: this.padModel.clone() },
        base = { root: (orchard ? this.orchardModel : this.baseModel).clone() };
      pad.root.position.set(p.padX, 0, p.padZ);
      base.root.position.set(p.x, 0, p.z);
      rec = {
        pad: this.batches.attach(pad, 'pad', false),
        base: this.batches.attach(base, orchard ? 'orchard' : 'empty', false),
        wasOpen: null,
        empty: null,
      };
      // v2.1: high ground keeps its mound and pennant under the tower.
      if (p.high) {
        const hill = { root: this.hillModel.clone() };
        hill.root.position.set(p.x, 0, p.z);
        rec.hill = this.batches.attach(hill, 'hill', false);
      }
      this.plots.set(p.id, rec);
    }
    const empty = p.open && !t;
    if (rec.wasOpen !== p.open) {
      rec.pad.rig.root.visible = p.open;
      this.batches.sync(rec.pad);
      if (rec.hill) {
        rec.hill.rig.root.visible = p.open;
        this.batches.sync(rec.hill);
      }
      rec.wasOpen = p.open;
    }
    if (rec.empty !== empty) {
      rec.base.rig.root.visible = empty;
      this.batches.sync(rec.base);
      rec.empty = empty;
    }
    if (!p.open) return;
    const on = h.padPlotId === p.id;
    if (t) {
      const paid = p.paid > 0 ? Math.min(1, p.paid / levelCost(t.type, t.level + 1, discount)) : 0;
      this.fx.mark(p.padX, 0.265, p.padZ, 0.639, 0x694e3c, 0.4, 0.875);
      this.fx.mark(
        p.padX,
        0.272,
        p.padZ,
        0.642 + 0.023 * paid,
        on ? 0xffdb57 : 0xf4b853,
        on ? 0.95 : 0.78,
        0.86,
        paid,
      );
    }
    if (on) {
      this.fx.mark(p.padX, 0.05, p.padZ, 1.12, 0x92ecff, 0.61, 0.93);
      if (t) {
        this.fx.mark(p.padX, 0.28, p.padZ, 0.775, 0xa5edff, 0.95, 0.92, h.armT / 0.8);
        if (t.range > 0) this.fx.mark(t.x, 0.055, t.z, t.range, 0x93c9ee, 0.24, 0.985);
        if (t.type === 'lantern') {
          this.fx.mark(t.x, 0.06, t.z, t.detect, 0xffd369, 0.37, 0.985);
          if (t.buffR > 0) this.fx.mark(t.x, 0.06, t.z, t.buffR, 0xeaff79, 0.23, 0.99);
        }
      }
    }
    if (this.recommend === p.id) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4);
      this.fx.mark(p.padX, 0.065, p.padZ, 1.12 + 0.13 * pulse, 0xffcc36, 0.53 + 0.35 * pulse, 0.92);
    }
  }
  update(s, dt, time, overview) {
    this.frame++;
    const step = Math.floor(time * 12),
      periodic = step !== this.step;
    this.step = step;
    let cheering = false;
    for (const t of s.towers) {
      this.towerById.set(t.id, t);
      this.tower(t, dt, time, periodic);
      if (s.hero.rallyT>0) {
        const pulse=.5+.5*Math.sin(s.hero.rallyT*4), y=this.terrain.height(t.x,t.z);
        this.fx.mark(t.x,y+.09,t.z,1.18+.09*pulse,0xffcc59,.23+.12*pulse,.76);
        this.fx.glow(t.x,y+.95,t.z,1.55+.24*pulse,0xffd268,.7*this.fx.feel.flash);
      }
      this.towers.get(t.id).frame = this.frame;
      if (t.cheered) cheering = true;
    }
    for (const [id, r] of this.towers)
      if (r.frame !== this.frame) {
        this.batches.remove(r);
        this.towers.delete(id);
        this.towerById.delete(id);
      }
    this.upgradeEvents.length = 0;
    const discount = upgradeDiscount(s);
    const h = s.hero,
      ground = this.terrain.height(h.x, h.z);
    for (const p of s.plots)
      this.plot(p, this.towerById.get(p.towerId), h, time, discount);
    const root = this.hero.rig.root,
      p = this.params;
    root.position.set(h.x, ground + (h.padPlotId != null ? 0.22 : 0), h.z);
    root.rotation.y = turn(root.rotation.y, h.yaw, 1 - Math.exp(-dt * 19));
    p.speed = h.speed;
    p.throwT = h.throwT;
    p.cheering = cheering && !h.moving && h.throwT > 0.24;
    p.onPad = h.padPlotId != null;
    p.t = time;
    if (s.phase === 'victory') {
      p.t = this.fx.festivalAge;
      root.position.set(s.barn.x - 0.5, 0, s.barn.z + 5.1);
      root.rotation.y = 1.95;
      p.speed = 0;
      p.cheering = true;
      p.onPad = false;
    } else {
      const r = 0.84 + 0.035 * Math.sin(time * 3);
      this.fx.mark(h.x, root.position.y + 0.051, h.z, r + 0.05, 0x144e98, 0.89, 0.84);
      this.fx.mark(h.x, root.position.y + 0.054, h.z, r, 0x4edfff, 0.98, 0.88);
      this.fx.mark(
        h.x,
        ground + 0.04,
        h.z,
        h.auraR,
        0x87ccea,
        0.085 + 0.42 * this.wake * this.fx.feel.flash,
        0.988,
      );
    }
    this.hero.rig.update(dt, p);
    this.fx.locateHero(root.position, overview);
    this.batches.sync(this.hero);
    this.wake = Math.max(0, this.wake - dt * 2.2);
    if (h.moving && periodic && step % 2 === 0)
      this.fx.burst(
        'dust',
        h.x - 0.22 * Math.sin(h.yaw),
        ground + 0.06,
        h.z - 0.22 * Math.cos(h.yaw),
        1,
        0xc5a974,
        0.45,
      );
    p.hpFrac = s.barn.hp / s.barn.maxHp;
    p.hitT = s.phase === 'victory' || s.phase === 'perk' ? 99 : (s.barn.hitT ?? 99);
    this.barn.rig.update(dt, p);
    this.batches.sync(this.barn, 0xffffff, Math.max(0, 1 - p.hitT / FEEL.flash) * this.fx.feel.flash);
  }
  upgradeRoll({towerId, grade, level, granted = []}, numbers) {
    this.upgradeEvents.push({towerId, grade, level, granted, numbers});
  }
  traitChosen({towerId, traitId}) {
    this.upgradeEvents.push({towerId, traitId});
  }
  wakeAt(t) {
    this.wake = 1;
    if (t) {
      this.fx.ring(t.x, t.z, 2.2, 0xa7ebff, 0.4);
      this.fx.burst('star', t.x, 1.6, t.z, 6, 0xffe274, 1.8);
    }
  }
  muzzle(owner) {
    const part = owner === 'hero' ? this.hero.rig.parts.sling : this.towers.get(owner)?.rig.parts.muzzle;
    return part ? part.getWorldPosition(this.tip) : null;
  }
}
