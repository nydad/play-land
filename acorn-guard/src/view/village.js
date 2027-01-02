import * as THREE from 'three';
import { FEEL } from './feel.js';
import { FOOTPRINT, HILL } from '../data/constants.js';
import { isFinal } from '../data/late.js';
import { snowing } from './weather.js';
import { tierAt } from '../data/abilities.js';
import { awakenAt, v6Of } from '../data/v6/index.js';
import { wardOf } from './status-cues.js';
import { gearAt } from '../data/gear.js';
import { stateForestK } from './forest.js';
import { restingSites } from '../data/campaigns.js';
import { heroPin } from '../ui/hero-looks.js';
import { towerStep } from './tower-steps.js';
// 3.7.0 솔숲: what gearAt reads ({ s, forestK }), one object for every frame.
const GEAR_ASK = { s: null, forestK: null };

const NEAR_RING = FOOTPRINT.nearRadius;

// v2.1 rally horn: the warm gold every tower wears while the horn's buff lasts.
export const RALLY_TINT = 0xffab2e, RALLY_LIGHT = 0xfff0b8;
// 3.6.0 손맛 한 방: the note a cheered tower sends up (the hero within his auraR), lighter than the old teal (0x80ddd7, lost on the grass) and thrown a
// little harder (the burst's speed, 0.65 before), so the cheer reads beside the faint circle at the edge of his reach (view/hand-feel.js).
export const CHEER_NOTE = Object.freeze({ tint: 0xb8f0ec, speed: 0.85 });
const RALLY_GLOW = 0xa8691f, RALLY_WARM = 0xfff1cf, RALLY_RIM = 0x7a4210, RALLY_BEAT = 2;
const warm = new THREE.Color(0xfff6bb),
  hot = new THREE.Color(0xff741e),
  beamColor = new THREE.Color();
function turn(from, to, k) {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
}
function pop(age) {
  const k = age / FEEL.buildTime;
  if (k >= 1) return 1;
  if (k < 0.38) return FEEL.buildStart + (FEEL.buildPeak - FEEL.buildStart) * (1 - (1 - k / 0.38) ** 2);
  return 1 + (FEEL.buildPeak - 1) * Math.cos((k - 0.38) * 11) * (1 - (k - 0.38) / 0.62) ** 2;
}
// 3.3.0 a shot kicks the whole tower (it squats a little as it fires: KICK_TIME s); a star or a lucky star makes it hop (POP_TIME s).
const KICK_TIME = 0.12, POP_TIME = 0.4;
// 6.0.0 how much taller an awakened tower stands a tier, and the warm blush of the barn while a crowd is at its door.
const AWAKEN_GROW = 0.05, BARN_ALARM = 0xffc4ae, BARN_WHITE = 0.6;
// 3.6.0 겨울 황금 두꺼비: the leader that catches a toad hops HERO_HOP[1] m in HERO_HOP[0] s with both arms up (hop()).
const HERO_HOP = [0.42, 0.32];
// 6.0.0 길막: seconds he rolls when the crowd bowls him over.
const ROLL = 0.72;
// 3.4.0 an idle dandelion lets a seed or two drift off its globe every SEED_DRIFT[0]..[1] s (view only: the view's own random).
const SEED_DRIFT = [3, 5];
// 3.4.0 the scarecrow's circles where the hero stands by it: its guard (dashed straw) and the chime's wake ring (pale sky blue).
export const GUARD_TINT = 0xffc23d, RING_TINT = 0xbfe8ff;
export class Village {
  constructor(assets, batches, terrain, fx, enemies, marks) {
    this.assets = assets;
    this.marks = marks;
    this.batches = batches;
    this.terrain = terrain;
    this.fx = fx;
    this.enemies = enemies;
    this.towers = new Map();
    this.plots = new Map();
    this.resting = [];
    this.towerById = new Map();
    this.params = {};
    this.tip = new THREE.Vector3();
    this.glowAt = new THREE.Vector3();
    this.frame = 0;
    this.step = 0;
    this.lastTime = 0;
    this.baseModel = assets.rig('makePlotBase').root;
    this.plannedModel = assets.rig('makePlotBase',true).root;
    // v2.1: plots on high ground, and the towers standing on them (id -> x,z) for the shots they launch.
    this.high = new Set();
    this.raised = new Map();
    this.rally = false;
    this.hornT = 0;
    this.cheerT = 0;
    this.hopT = 0;
    // 6.0.0 길막 (view/hands.js). brace: the pose's p.brace, 0 to 1 and up to 2 as his strength goes; face: the heading he holds against, or null; tumble: he was
    // bowled over: { t (seconds since), dx, dz (the side of the road) }, or null.
    this.brace = 0; this.face = null; this.tumble = null;
    // 3.8.0 봄숲: the boots stay off the hero from the stage-4 clear until the share beat brings them (view/index.js bootsFly). 3.9.0 솔숲:
    // the feather from the stage-8 clear, the same way.
    this.bootsHeld = this.featherHeld = false;
    this.pops = new Map();
    this.stepSide = 1;
    // 3.4.0 an awakened seednet (끈끈 홀씨) stands on the field this frame (the grounded birds glow amber: view/enemies.js).
    this.stickySeed = false;
  }
  clear() {
    this.batches.remove(this.hero);
    this.batches.remove(this.barn);
    for (const r of this.towers.values()) this.batches.remove(r);
    for (const r of this.plots.values()) {
      this.batches.remove(r.base);
      this.batches.remove(r.planned);
      if (r.hill) this.batches.remove(r.hill);
    }
    this.hero = this.barn = null;
    this.towers.clear();
    this.towerById.clear();
    this.plots.clear();
    this.high.clear();
    this.raised.clear();
    this.rally = false;
    this.hornT = 0;
    this.cheerT = 0;
    this.hopT = 0;
    this.face = this.tumble = null;
    this.bootsHeld = this.featherHeld = false;
    this.pops.clear();
    this.recommend = null;
    this.wake = 0;
    this.step = 0;
    this.lastTime = 0;
    this.frame = 0;
  }
  reset(s) {
    this.clear();
    this.awakenAt = awakenAt(v6Of(s));
    this.six = !!v6Of(s);
    this.alarm = 0;
    this.barnHopAt = this.barnWhite = -9;
    this.barnHit = 99;
    this.hero = this.batches.attach(this.assets.rig('makeHero'), 'hero');
    this.barn = this.batches.attach(this.assets.rig('makeBarn'), 'barn');
    this.hero.rig.root.rotation.y = s.hero.yaw;
    this.hero.rig.root.scale.setScalar(1.35);
    this.barn.rig.root.position.set(s.barn.x, 0, s.barn.z);
    for (const p of s.plots) if (p.high) this.high.add(p.id);
  }
  tower(t, dt, time, periodic) {
    let rec = this.towers.get(t.id);
    if (!rec || rec.level !== t.level || rec.branch !== t.branch || rec.family !== t.type) {
      this.batches.remove(rec);
      rec = this.batches.attach(
        // feel: a new run's towers wear a model of their own per level (art/towers.js `six`).
        this.assets.rig('makeTower', t.type, t.level, t.branch, !this.batches.portable, this.six),
        'tower/' + t.type + '/' + t.level + '/' + t.branch + (this.six ? '/six' : ''),
      );
      // High ground lifts the whole tower onto the mound (HILL.top).
      Object.assign(rec, { id: t.id, level: t.level, branch: t.branch, family: t.type, yaw: t.yaw,
        lift: this.high.has(t.plotId) ? HILL.top : 0 });
      this.towers.set(t.id, rec);
      if (rec.lift) this.raised.set(t.id, t);
    }
    const rig = rec.rig,
      root = rig.root,
      lift = rec.lift;
    // v3.1.2: a stopped tower wears its boss's colour (view/disable-looks.js).
    const look = t.stunned > 0 || t.disabled > 0 ? this.marks?.book.stateOf(t) ?? null : null;
    // v2.1 rally horn: while its buff lasts every working tower keeps the horn's beat (RALLY_BEAT a
    // second, all in step): it bounces, flashes warm and sends a gold ripple out from its base.
    const rallied = this.rally > 0 && !t.stunned && !t.disabled;
    const fade = rallied ? Math.min(1, this.rally / 0.8) : 0,
      kick = rallied ? Math.max(0, 1 - (time * RALLY_BEAT % 1) / 0.4) ** 2 : 0, beat = kick * fade;
    root.position.set(t.x, lift, t.z);
    // 3.1.5 gold trim of an awakened Lv5 tower (0 none, 1 각성, 2 각성 II). 6.0.0 and it stands a head taller at each (AWAKEN_GROW).
    const tier = t.level === 5 ? tierAt(t.starUps?.length ?? 0, this.awakenAt) : 0;
    const motion = this.fx.feel.motion, grow = 1.2 * pop(t.buildT) * (1 + 0.07 * beat * motion) * (1 + AWAKEN_GROW * tier) * (1 + (rec.form ?? 0));   // rec.form: 합체 (view/card-fx.js)
    // 3.3.0 the kick of a shot (squat and widen) and the hop of a new star.
    const shotKick = !t.disabled && !t.stunned && t.fireT < KICK_TIME ? (1 - t.fireT / KICK_TIME) ** 2 * motion : 0;
    let hop = 0;
    const popAt = this.pops.get(t.id);
    if (popAt !== undefined) {
      const u = (time - popAt) / POP_TIME;
      if (u >= 1 || u < 0) this.pops.delete(t.id);
      else hop = 0.14 * Math.sin(Math.PI * u) * (1 - u) * motion;
    }
    root.scale.set(grow * (1 + 0.035 * shotKick + hop * 0.6), grow * (1 - 0.05 * shotKick + hop), grow * (1 + 0.035 * shotKick + hop * 0.6));
    rec.yaw = turn(rec.yaw, t.yaw, 1 - Math.exp(-dt * 16));
    const p = this.params;
    p.yaw = rec.yaw;
    p.fireT = t.fireT;
    p.active = t.targetId != null || t.fireT < 0.22;
    p.stunned = t.stunned;
    p.disabled = t.disabled;
    p.heat = t.beams[0]?.heat ?? 0;
    p.awaken = tier;
    p.stars = this.six ? t.starUps?.length ?? 0 : 0;   // feel
    p.t = time;
    // 3.4.0 the scarecrow lies down while straw counts (and 짚 분신's second figure topples for a second when its charge takes a stop).
    p.straw = t.straw ?? 0;
    p.twinT = rec.twinAt === undefined ? Infinity : time - rec.twinAt;
    if (t.type === 'scarecrow') this.strawState(t, rec, time);
    else if (t.type === 'dandelion') this.drift(t, rec, time);
    if (tier && t.branchId === 'seednet') this.stickySeed = true;
    const quiet = (t.type === 'sling' || t.type === 'cannon' || (!p.active && (t.type === 'fountain' || t.type === 'mirror')))
      && !rallied && !t.stunned && !t.overdrive && t.buildT >= FEEL.buildTime && t.fireT >= Math.max(.22, FEEL.recoilTime)
      && Math.abs(rec.yaw - t.yaw) < 0.0001 && rec.restTier === tier && !(this.six && (tier > 1 || rec.restStars !== p.stars));   // feel: the crest turns
    if (!quiet || rec.restYaw !== t.yaw || rec.restDisabled !== t.disabled) {
      if (quiet) p.yaw = rec.yaw = t.yaw;
      rig.update(dt, p);
      if (t.fireT < FEEL.recoilTime && !t.disabled && !t.stunned) {
        const recoil = rec.recoil ??= rig.parts.head?.getObjectByName('recoil');
        if (recoil) recoil.position.z = -(t.type === 'cannon' ? .34 : .13)
          * (1 - t.fireT / FEEL.recoilTime) ** 2 * this.fx.feel.motion;
      }
      this.batches.sync(rec, look ? look.tint : rallied ? RALLY_WARM : 0xffffff,
        (0.02 * fade + 0.16 * beat) * this.fx.feel.flash);
      rec.restYaw = quiet ? t.yaw : null;
      rec.restDisabled = t.disabled;
      rec.restTier = tier; rec.restStars = p.stars;
    }
    if (rallied) {
      // An amber band with a dark rim (light gold alone vanishes on the sunny grass), just outside the
      // tower's footing; on the mound's flat top for a tower on high ground.
      const r = lift ? 1.12 : 1.5, y = lift + 0.06;
      this.fx.mark(t.x, y, t.z, r + 0.07, RALLY_RIM, 0.55 * fade, 0.95);
      this.fx.mark(t.x, y + 0.002, t.z, r, RALLY_TINT, 0.72 * fade + 0.28 * beat, 0.78);
      this.fx.mark(t.x, y + 0.004, t.z, r + 1.1 * (1 - kick), RALLY_LIGHT, 0.75 * beat, 0.9);
      this.fx.glow(t.x, lift + 1.4, t.z, (1.8 + 0.6 * beat) * fade, RALLY_GLOW, 0.4 + 0.6 * this.fx.feel.flash);
      for (let i = 0; i < 2; i++) {
        const a = time * 2.2 + t.id * 1.7 + i * Math.PI, rise = (time * 0.7 + t.id * 0.31 + i * 0.5) % 1;
        this.fx.facingStar(t.x + 1.05 * Math.cos(a), lift + 0.5 + 2.1 * rise, t.z + 1.05 * Math.sin(a),
          0.03 + 0.13 * Math.sin(Math.PI * rise) * fade, 0xffd34a);
      }
    }
    if (look) this.marks.tower(t, rec, look, time, periodic ? this.step + t.id : 1);
    else if (t.straw > 0) this.marks?.straw(t, rec, t.straw / (rec.strawTotal || t.straw), time);
    if (this.six) towerStep(this, t, rec, dt, time, periodic);
    if (!periodic && !t.beams.length && !t.overdrive) return;
    if (rallied ? periodic && (this.step + t.id) % 7 === 0 : t.cheered && periodic && (this.step + t.id) % 12 === 0)
      this.fx.burst('note', t.x + 0.4, lift + 1.65, t.z, 1, rallied ? 0xffd66e : CHEER_NOTE.tint, rallied ? 0.65 : CHEER_NOTE.speed);
    if (t.overdrive) {
      this.fx.mark(t.x, lift + 0.05, t.z, 1 + 0.06 * Math.sin(time * 6), 0xff872d, 0.48, 0.89);
      this.fx.glow(t.x, lift + 1.12, t.z, 0.48, 0xff842e);
    }
    if (!t.beams.length || t.disabled || t.stunned) return;
    const tip = this.tip;
    if (rig.parts.muzzle) rig.parts.muzzle.getWorldPosition(tip);
    else tip.set(t.x, lift + 1.8, t.z);
    for (const b of t.beams) {
      const e = this.enemies.byId.get(b.targetId);
      if (!e) continue;
      const q = Math.min(1, Math.max(0, b.heat)),
        r = (0.065 + 0.11 * q) * (this.six ? 0.62 + 0.14 * t.level + 0.12 * tier : 1) *   // feel: a beam as wide as its level
          (1 + FEEL.beamFlicker * this.fx.feel.flash * Math.sin(time * 60 + e.id));
      // (6.0.0: on the body where it is drawn.)
      const at = this.enemies.shown(e), ex = at.x, ez = at.z;
      const y = e.y + this.enemies.headHeight(e) * 0.58 + this.terrain.height(e.x, e.z);
      beamColor.copy(warm).lerp(hot, q).multiplyScalar(1.3);
      this.fx.lightBeam(tip.x, tip.y, tip.z, ex, y, ez, r, beamColor);
      this.fx.glow(ex, y, ez, 0.29 + q * 0.37, 0xffb335);
      if (periodic && (this.step + e.id) % 2 === 0) this.fx.burst('star', ex, y, ez, 1, 0xffc553, 1.35);
    }
  }
  plot(p, t, h, time, briefing) {
    let rec = this.plots.get(p.id);
    if (!rec) {
      // v2.1.1: no pad beside the plot any more; the hero opens a plot by standing next to it (FOOTPRINT.nearRadius).
      const base = {root:this.baseModel.clone()};
      base.root.position.set(p.x, p.high ? HILL.top : 0, p.z);
      const planned={root:this.plannedModel.clone()};
      planned.root.position.set(p.x,0,p.z);
      rec = {
        planned:this.batches.attach(planned,'planned-site',false),
        base: this.batches.attach(base, 'empty', false),
        wasOpen: null,
        empty: null,
      };
      // v2.1: high ground keeps its mound and pennant under the tower.
      if (p.high) {
        // Its step faces the pad (a quarter turn per side).
        const side = (Math.round(Math.atan2(p.padX - p.x, p.padZ - p.z) / (Math.PI / 2)) + 4) % 4;
        const hill = { root: this.assets.rig('makeHillBase', side).root };
        hill.root.position.set(p.x, 0, p.z);
        rec.hill = this.batches.attach(hill, 'hill/' + side, false);
      }
      this.plots.set(p.id, rec);
    }
    const empty = p.open && !t;
    // 3.8.0 봄숲: an empty site that rests on this 2부 stage's dealt board (쉬는 터) wears the grey planned look, not the open pad.
    const rests = empty && this.resting.includes(p.id);
    if (rec.wasOpen !== p.open || !!rec.rests !== rests) {
      rec.planned.rig.root.visible = !p.open || rests;
      this.batches.sync(rec.planned);
      if (rec.wasOpen===false && p.open) rec.revealPending=true;
      if (rec.hill) {
        rec.hill.rig.root.visible = p.open;
        this.batches.sync(rec.hill);
      }
      rec.wasOpen = p.open;
    }
    if (rec.empty !== empty || !!rec.rests !== rests) {
      rec.base.rig.root.visible = empty && !rests;
      this.batches.sync(rec.base);
      rec.empty = empty; rec.rests = rests;
    }
    if (!p.open) return;
    // Let the player see the reveal after dismissing the stage briefing.
    if(rec.revealPending && !briefing) {
      rec.revealAt=time;
      rec.revealPending=false;
    }
    if (rec.revealAt!=null) {
      const k=Math.min(1,Math.max(0,(time-rec.revealAt)/.75));
      rec.base.rig.root.scale.setScalar(1+.35*Math.sin(Math.PI*k)*this.fx.feel.motion);
      this.batches.sync(rec.base);
      this.fx.glow(p.x,(p.high?HILL.top:0)+.45,p.z,2*(1-k),0xffdc83,this.fx.feel.flash);
      if(k===1) rec.revealAt=null;
    }
    // The ring around the plot is where the hero stands to open it (FOOTPRINT.nearRadius). On a hill it lies on
    // the mound's apron at the height of the middle of its band (the slope eases out to the field there).
    const on = h.padPlotId === p.id,
      ring = NEAR_RING;
    if (rec.ringY === undefined) rec.ringY = p.high ? this.apron(p) : 0;
    const y = rec.ringY;
    if (on) {
      this.fx.mark(p.x, y + 0.05, p.z, ring, 0x92ecff, 0.61, 0.93);
      if (t) {
        this.fx.mark(p.x, y + 0.06, p.z, ring - 0.1, 0xa5edff, 0.95, 0.92, h.armT / 0.8);
        if (t.range > 0) this.fx.mark(t.x, 0.055, t.z, t.range, 0x93c9ee, 0.24, 0.985);
        // 3.4.0 a scarecrow also shows whom it shelters (its guard, dashed straw) and how far the chime's ring wakes towers (pale blue).
        const w = t.type === 'scarecrow' ? wardOf(t.type, t.level, t.branch) : null;
        if (w) wardCircles(this.fx, t.x, 0.06, t.z, w);
      }
    }
    if (this.recommend === p.id) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4);
      this.fx.mark(p.x, y + 0.065, p.z, ring + 0.13 * pulse, 0xffcc36, 0.53 + 0.35 * pulse, 0.92);
    }
  }
  // 6.0.0 the crowd bowled him over: head over heels to the side of the road and back up on his feet. The picture only: the player walks as he likes.
  tumbled(root, dt) {
    const u = this.tumble;
    root.rotation.x = 0; root.rotation.order = 'XYZ';
    if (!u) return;
    u.t += dt;
    const k = u.t / ROLL;
    if (k >= 1) { this.tumble = null; return; }
    const still = this.fx.feel.motion, out = Math.sin(Math.PI * Math.min(1, k * 1.15)) * still, spin = Math.min(1, k / 0.72);
    root.position.x += u.dx * out; root.position.z += u.dz * out;
    root.position.y += (0.45 * Math.abs(Math.sin(Math.PI * 2 * Math.min(1, k / 0.72))) + 0.5 * Math.sin(Math.PI * spin)) * still;
    if (still < 1) return;
    // (He turns about his middle, not about his feet.)
    const rx = Math.PI * 4 * spin, yaw = Math.atan2(u.dx, u.dz), mid = 0.85, slide = -mid * Math.sin(rx);
    root.rotation.order = 'YXZ'; root.rotation.x = rx; root.rotation.y = yaw;
    root.position.x += slide * Math.sin(yaw); root.position.z += slide * Math.cos(yaw);
    root.position.y += mid * (1 - Math.cos(rx));
  }
  // The ground under the middle of a hill plot's ring band (the mound is round: the highest of eight samples).
  apron(p) {
    let top = 0;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, r = NEAR_RING * 0.965;
      top = Math.max(top, this.terrain.height(p.x + r * Math.cos(a), p.z + r * Math.sin(a)));
    }
    return top;
  }
  update(s, dt, time, overview) {
    this.frame++;
    this.stickySeed = false;
    const step = Math.floor(time * 12),
      periodic = step !== this.step;
    this.step = step;
    let cheering = false;
    this.rally = s.hero.rallyT > 0 ? s.hero.rallyT : 0;
    this.hornT = Math.max(0, this.hornT - dt);
    for (const t of s.towers) {
      this.towerById.set(t.id, t);
      this.tower(t, dt, time, periodic);
      this.towers.get(t.id).frame = this.frame;
      if (t.cheered) cheering = true;
    }
    for (const r of this.towers.values())
      if (r.frame !== this.frame) {
        const id = r.id;
        this.batches.remove(r);
        this.towers.delete(id);
        this.towerById.delete(id);
        this.raised.delete(id);
      }
    const h = s.hero,
      ground = this.terrain.height(h.x, h.z);
    this.resting = restingSites(s);
    for (const p of s.plots)
      this.plot(p, this.towerById.get(p.towerId), h, time, s.phase==='chapterIntro');
    const root = this.hero.rig.root,
      p = this.params;
    this.hopT = Math.max(0, this.hopT - dt);
    root.position.set(h.x, ground + (this.hopT > 0 ? HERO_HOP[1] * Math.sin(Math.PI * this.hopT / HERO_HOP[0]) * this.fx.feel.motion : 0), h.z);
    root.rotation.y = turn(root.rotation.y, this.face !== null && !h.moving ? this.face : h.yaw, 1 - Math.exp(-dt * 19));
    this.tumbled(root, dt);
    p.speed = h.speed;
    p.throwT = h.throwT;
    p.brace = this.brace;
    this.cheerT = Math.max(0, this.cheerT - dt);
    p.cheering = (cheering && !h.moving && h.throwT > 0.24) || this.hornT > 0 || this.cheerT > 0;
    p.onPad = h.padPlotId != null;
    p.t = time;
    // 3.1.3 looks: the hero level's stage, snow weather (earmuffs), the last stage's snow cap, the fever's tail glow.
    p.heroStage = h.stage ?? 0;
    p.winter = snowing(s);
    p.snowCap = isFinal(s.chapter);
    p.fever = s.fever.t > 0;
    // 3.7.0 솔숲: the 깃털 어깨받이 from endless wave 49 (data/gear.js; the wave the board shows, as forest.js reads it). 3.8.0 봄숲: the 물장화
    // too, endless from k121 and 2부 from the stage-4 clear (gearAt's story branch), held off while the share beat flies them in; and the 1부 pin.
    GEAR_ASK.s = s;
    if (s.mode === 'endless') GEAR_ASK.forestK = this.terrain.source?.forestK ?? stateForestK(s);
    const gear = gearAt(GEAR_ASK);
    // 3.9.0 솔숲: and 2부 from the stage-8 clear (the endless-only guard is gone), held off like the boots.
    p.feather = gear.feather === true && !this.featherHeld;
    p.boots = gear.boots === true && !this.bootsHeld;
    p.pin = heroPin();
    // 3.9.0 꽃밭: the 꽃 바구니 (2부 from the stage-12 clear, endless from k193 with 꽃밭 built).
    p.basket = gear.basket === true;
    // 4.0.0 풍차 언덕: the 바람개비 (2부 from the stage-15 clear, endless from k97 with 풍차 언덕 built).
    p.pinwheel = gear.pinwheel === true;
    if (s.phase === 'victory') {
      p.t = this.fx.festivalAge;
      root.position.set(s.barn.x + 1.1, 0, s.barn.z + 7.6);
      root.rotation.y = 1.95;
      p.speed = 0;
      p.cheering = true;
      p.onPad = false;
    } else {
      const r = 0.84 + 0.035 * Math.sin(time * 3);
      this.fx.mark(h.x, ground + 0.051, h.z, r + 0.05, 0x144e98, 0.89, 0.84);
      this.fx.mark(h.x, ground + 0.054, h.z, r, 0x4edfff, 0.98, 0.88);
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
    // The tail tip's glow joint is a lit part of the hero's own mesh; this soft halo only shows it off.
    const glint = this.hero.rig.parts.tipGlow.scale.x;
    if (glint > 0.05) {
      const at = this.hero.rig.parts.tipGlow.getWorldPosition(this.glowAt);
      this.fx.glow(at.x, at.y, at.z, 0.62 * Math.min(1.3, glint), p.fever ? 0xffb727 : 0xffe28a);
    }
    this.wake = Math.max(0, this.wake - dt * 2.2);
    if (h.moving && periodic && (step % 2 === 0 || this.fx.feel.motion === 1 && !this.fx.economy)) {
      this.stepSide = -this.stepSide;
      this.fx.footstep(h.x, h.z, h.yaw, ground, p.winter, this.stepSide);
    }
    p.hpFrac = s.barn.hp / s.barn.maxHp;
    // (6.0.0: the bite that lost the run stops the clock, so its white flash stood behind the whole loss card.)
    p.hitT = s.phase === 'victory' || s.phase === 'perk' || (s.phase === 'lost' && s.run.v6) ? 99 : (s.barn.hitT ?? 99);
    this.barn.rig.update(dt, p);
    // 6.0.0 the barn hops (a card's kick, view/card-fx.js) and its boards rattle while a crowd stands at its door (view/danger.js).
    const u = (time - this.barnHopAt) / 0.4, up = u >= 0 && u < 1 ? Math.sin(Math.PI * u) : 0, barn = this.barn.rig.root, still = this.fx.feel.motion;
    barn.position.y = 0.55 * up * still;
    barn.scale.set(1 - 0.05 * up * still, 1 + 0.09 * up * still, 1 - 0.05 * up * still);
    barn.rotation.z = still < 1 ? 0 : 0.016 * this.alarm * Math.sin(time * 34);
    // 6.0.0 at the door the bites come one after another (up to seven a second): the whole barn goes white once in BARN_WHITE seconds, and a little
    // for the bites between.
    if (p.hitT < 0.05 && p.hitT <= this.barnHit && !(time - this.barnWhite < BARN_WHITE)) this.barnWhite = time;
    this.barnHit = p.hitT;
    const white = s.run.v6 && !(time - this.barnWhite < FEEL.flash) ? 0.25 : 1;
    this.batches.sync(this.barn, this.alarm > 0 ? BARN_ALARM : 0xffffff, Math.max(0, 1 - p.hitT / FEEL.flash) * white * this.fx.feel.flash);
  }
  // 3.4.0 짚 허수아비: the seconds it fell for (the most straw seen since it last stood, for the countdown ring's arc), and its getting up:
  // when straw runs back to 0 (by itself, the hero beside it or the horn) a puff of straw and a small ring as it springs up.
  strawState(t, rec, time) {
    const straw = t.straw ?? 0, was = rec.straw ?? 0;
    if (straw > was) rec.strawTotal = straw;
    if (was > 0 && !(straw > 0)) {
      const y = rec.lift + this.terrain.height(t.x, t.z);
      this.fx.burst('straw', t.x, y + 0.6, t.z, 5, 0xffffff, 1.4);
      this.fx.ring(t.x, t.z, 1.5, GUARD_TINT, 0.35, 0.86, y + 0.067);
      rec.strawTotal = 0;
    }
    rec.straw = straw;
  }
  // 짚 분신: the second figure took the stop in the scarecrow's place (the 'strawTwin' ability event).
  twin(id, time) {
    const rec = this.towers.get(id);
    if (rec) rec.twinAt = time;
  }
  // An idle dandelion: now and then a seed or two let go of the globe and drift off on the wind (not while it fires, not on the crowded rung).
  drift(t, rec, time) {
    if (rec.seedAt === undefined) rec.seedAt = time + SEED_DRIFT[0] + Math.random() * (SEED_DRIFT[1] - SEED_DRIFT[0]);
    if (time < rec.seedAt) return;
    rec.seedAt = time + SEED_DRIFT[0] + Math.random() * (SEED_DRIFT[1] - SEED_DRIFT[0]);
    const fx = this.fx;
    if (fx.crowded || t.fireT < 0.6 || t.disabled || t.stunned || !rec.rig.parts.muzzle) return;
    const at = rec.rig.parts.muzzle.getWorldPosition(this.tip);
    for (let i = 0, n = 1 + (Math.random() < 0.5 ? 1 : 0); i < n; i++)
      fx.particle('feather', at.x + 0.2 * (Math.random() - 0.5), at.y + 0.25, at.z + 0.2 * (Math.random() - 0.5),
        0.5 + 0.4 * Math.random(), 0.25 + 0.2 * Math.random(), 0.2 * (Math.random() - 0.5), 0xfffaf1, 0.09, 2.6, -0.05);
  }
  // The hero throws both arms up for the horn call.
  horn() {
    this.hornT = 0.9;
  }
  // 3.3.0 the same pose for a leader's fall or a stage's clear (`seconds`); a new star or lucky star on tower `id` makes it hop.
  cheer(seconds) {
    this.cheerT = Math.max(this.cheerT, seconds);
  }
  // 3.6.0 a short hop with both arms up (a caught toad).
  hop() {
    this.hopT = HERO_HOP[0];
    this.cheer(HERO_HOP[0] + 0.5);
  }
  pop(id, time) {
    this.pops.set(id, time);
  }
  wakeAt(t) {
    this.wake = 1;
    if (t) {
      const y = this.terrain.height(t.x, t.z);
      this.fx.ring(t.x, t.z, 2.2, 0xa7ebff, 0.4, 0.87, y + 0.067);
      this.fx.burst('star', t.x, y + 1.6, t.z, 6, 0xffe274, 1.8);
    }
  }
  muzzle(owner) {
    const part = owner === 'hero' ? this.hero.rig.parts.sling : this.towers.get(owner)?.rig.parts.muzzle;
    return part ? part.getWorldPosition(this.tip) : null;
  }
}
// 3.4.0 the scarecrow's guard circle (dashed straw) and, for the chime, its wake ring (pale sky blue), at (x, y, z) on the ground (the
// placement preview and the selection both draw them; w: status-cues wardOf).
export function wardCircles(fx, x, y, z, w) {
  // The ring first, as a soft band, then the dashes over it: the chime's guard and ring are both 7 m at Lv5, and the 3.4.0 screenshots
  // lost the dashes under a solid ring (and pale straw dashes on the grass): gold dashes, a band twice as thick.
  if (w.ring > 0) fx.mark(x, y + 0.004, z, w.ring, RING_TINT, 0.5, 0.92);
  if (w.guard > 0) fx.dashed(x, y + 0.008, z, w.guard, GUARD_TINT, 1, 0.955, Math.max(16, Math.round(w.guard * 5)));
}
