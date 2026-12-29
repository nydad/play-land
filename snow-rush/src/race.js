import { Course, clamp, damp, smooth, lerp, rng, TAU, rampY } from './course.js';

import { resolveContacts } from './contact.js';
import {
  GRAVITY,
  BASE_LIMIT,
  RUSH_LIMIT,
  speedLimit,
  airSpeed,
  airLateral,
  launchGuide,
  eave,
  predictLanding,
} from './flight.js';
import { elevation } from './rooftops.js';
import { Recording, STEP } from './recording.js';
export const RIDERS = [
  { name: '플레이어', scarf: 0xf11122, accent: 0xffdc08 },
  { name: '루미', scarf: 0x00decf, accent: 0x08eeed },
  { name: '네로', scarf: 0xbd57ff, accent: 0xba7eff },
  { name: '피코', scarf: 0xffab05, accent: 0xff8400 },
  { name: '나나', scarf: 0xff3795, accent: 0xf850ab },
  { name: '핀', scarf: 0x397aff, accent: 0x4375ff },
];
export const rankAtFinish = (riders) =>
  riders
    .slice()
    .sort((a, b) => a.finish - b.finish || b.s - a.s || a.id - b.id)
    .map((p) => p.id);
export { BASE_LIMIT, RUSH_LIMIT };
export const MIN_BOOST = 0.32;
export const canTrick = (p) => p.air > 0 && !p.trick && !p.trickReady && p.hang - p.air > 0.24;
const rider = (id, x, s) => ({
  id,
  x,
  s,
  v: 0,
  vx: 0,
  steer: 0,
  y: 0,
  deck: 0,
  axis: 0,
  guide: null,
  slopeV: 0,
  cruise: 0,
  lastRoof: -1,
  ridingRoof: false,
  trickQueued: false,
  kicker: false,
  bump: 0,
  bumpSide: 1,
  roofFrom: -1,
  dropped: false,
  vy: 0,
  hang: 0,
  air: 0,
  jumpTime: 0,
  turn: 0,
  spin: 0,
  tilt: 0,
  trick: 0,
  trickLength: 0,
  trickTime: 0,
  trickReady: false,
  lastFlatTrick: -Infinity,
  onRamp: 0,
  land: 0,
  boost: 0,
  boostLength: 0,
  rush: false,
  rushEase: 0,
  burst: 0,
  finish: Infinity,
  item: 0,
  boostEase: 0,
  carve: 0,
  edge: 0,
});
export const START_TIME = 3.3;
export class Race {
  constructor(id = 0, seed = 0, record = true, day = 0) {
    this.tape = record ? new Recording(id, seed, day) : null;
    this.course = new Course(id, day);
    this.id = id;
    this.time = -START_TIME;
    this.riders = [
      rider(0, 0, 0),
      rider(1, -5.4, 4.8),
      rider(2, 3.6, 5.9),
      rider(3, -1, 8.4),
      rider(4, 7, 1.3),
      rider(5, -8.3, 1.2),
    ];
    for (const p of this.riders) p.deck = this.course.deck(p.s, p.x);
    this.aiming = false;
    this.sling = null;
    this.me = this.riders[0];
    this.place = 6;
    this.stats = {
      maxSpeed: 0,
      tricks: 0,
      sparks: 0,
      jumps: 0,
      bumps: 0,
      roofs: 0,
      transfers: 0,
      returns: 0,
      drops: 0,
      edges: 0,
      airtime: 0,
      boosts: 0,
      rushes: 0,
      pads: 0,
    };
    this.charge = 0.54;
    this.combo = 0;
    this.comboTime = 0;
    this.highCombo = 0;
    this.shake = 0;
    this.warp = 0;
    this.finishTime = 0;
    this.finishPlace = 0;
    this.finishOrder = null;
    this.messages = [];
    this.startPress = -2;
    this.buffer = 0;
    this.sector = 0;
    this.rnd = rng(12049 + seed + id * 53);
    this.started = false;
    this.lights = 4;
    this.splits = [];
    this.physicsT = 0;
    this.prediction = {};
    const r = this.rnd;
    for (const a of this.riders.slice(1)) {
      a.skill = [0, 1, 0.87, 0.7, 0.52, 0.34][a.id] + (r() - 0.5) * 0.08;
      a.pace = 26.3 + a.skill * 9.36 + this.course.difficulty * (this.course.city ? 1.45 : 3.25) + (r() - 0.5) * 1.4;
      a.offset = r() * 6.28;
      a.plan = [];
      let target = a.x;
      for (const [s, type, x] of this.course.data.events) {
        if (a.plan.length && a.plan[a.plan.length - 1].s === s) continue;
        const takeLine = r() < (type === 'ramp' && this.course.city ? 0.56 : 0.27) + a.skill * 0.47;
        target = takeLine ? x + (r() - 0.5) * 2 : lerp(target, (r() - 0.5) * this.course.width(s) * 1.43, 0.82);
        // Break up the pack. Two rivals occasionally take the boost
        // line in the alley while the others aim for the next kicker.
        if (a.id >= 4 && this.course.city && type === 'ramp') {
          const next = this.course.roofs.find((r) => r.a > s);
          const lane = this.course.data.lanes?.[next?.idx];
          if (lane && (next.idx + a.id + seed) % 3 === 0) {
            a.plan.push({ s, x: lane[2] }, { s: lane[0], x: lane[2] });
            continue;
          }
        }
        a.plan.push({ s, x: clamp(target, -this.course.width(s) + 1.6, this.course.width(s) - 1.6) });
      }
      a.index = 0;
    }
  }
  get done() {
    return Number.isFinite(this.me.finish);
  }
  get progress() {
    return clamp(this.me.s / this.course.length);
  }
  event(type, info = {}) {
    if (type === 'bump') this.shake = Math.max(this.shake, 0.075 + 0.3 * info.strength);
    this.messages.push({ type, ...info });
  }
  popEvents() {
    const q = this.messages;
    this.messages = [];
    return q;
  }
  // The player actually pulls the sled back, storing spring energy before
  // the clock starts. Replays only need the two release parameters.
  aim(power = 0, direction = 0) {
    if (this.started) return;
    this.aiming = true;
    this.time = -0.001;
    power = clamp(power);
    direction = clamp(direction, -1, 1);
    this.sling = { power, direction };
    const p = this.me;
    p.s = -4.2 * power;
    p.x = -1.4 * direction;
    p.deck = this.course.deck(p.s, p.x);
    p.steer = p.carve = direction * 0.5;
  }
  release(power = 0.65, direction = 0) {
    if (this.started) return;
    this.aim(power, direction);
    this.aiming = false;
    this.time = -STEP;
    if (this.tape) this.tape.sling = { ...this.sling };
  }
  inputJump() {
    if (this.aiming) return;
    if (this.done || this.time < -0.22) return;
    this.tape?.press(1);
    const p = this.me;
    if (p.air > 0) {
      if (canTrick(p)) this.trick(p);
      else if (p.hang - p.air < 0.12) this.buffer = 0.18;
    } else if (
      p.onRamp > 0 &&
      this.course.ramps.some((r) => r.s >= p.s && r.s - p.s <= p.v * 0.1 && Math.abs(p.x - r.x) <= r.width * 0.5)
    ) {
      // Preserve the full launch arc when a trick tap arrives up to
      // 100 ms early. If the player steers off the lip, use a normal jump.
      p.trickQueued = true;
      this.buffer = 0.13;
    } else this.buffer = 0.17;
  }
  trick(p) {
    p.trickTime = 0;
    p.trickLength = Math.min(0.83, p.hang - p.air - 0.018);
    p.trick = p.hang > 1.05 ? (Math.abs(p.steer) > 0.32 ? 3 : 2) : 1;
    p.turn = p.steer < -0.08 ? -1 : 1;
    this.event('trick', { trick: p.trick });
  }
  inputBoost() {
    if (this.aiming) return;
    if (this.done) return;
    this.tape?.press(2);
    if (this.time < 0) {
      this.startPress = this.time;
      return;
    }
    if (this.me.boost > 0) return;
    if (this.charge < MIN_BOOST) {
      this.event('low');
      return;
    }
    const p = this.me;
    p.rush = this.charge >= 1;
    const cost = p.rush ? 1 : Math.min(0.66, this.charge);
    this.charge -= cost;
    if (p.rush) this.stats.rushes++;
    p.boost = p.boostLength = p.rush ? 2.72 : cost * 3.33 + 0.2;
    p.v = Math.min(speedLimit(p), p.v + (p.rush ? 12 : 7.5));
    this.stats.boosts++;
    this.warp = 1;
    this.shake = Math.max(this.shake, p.rush ? 0.23 : 0.13);
    this.event('boost', { rush: p.rush });
  }
  points(value) {
    this.charge = clamp(this.charge + value);
  }
  burst(p, duration, bump = 4) {
    p.burst = Math.max(p.burst, duration);
    p.v = Math.min(speedLimit(p), p.v + bump);
    if (!p.id) {
      this.warp = Math.max(this.warp, 0.74);
      this.shake = Math.max(this.shake, 0.09);
    }
  }
  jump(p, ramp = false, launchHeight = p.onRamp) {
    const c = this.course;
    p.roofFrom = p.ridingRoof || p.deck > 0.4 ? (c.roof(p.s - 0.64)?.idx ?? c.roof(p.s)?.idx ?? -1) : -1;
    const speed = clamp((p.v - 28) / 30);
    if (c.city) {
      if (ramp) {
        // At overdrive speed tuck into a flatter roof-to-roof arc. More
        // launch height would overshoot even a well aimed landing.
        if (p.roofFrom >= 0) {
          const next = c.roofs[p.roofFrom + 1];
          const rise = (next?.h || 0) - p.deck - launchHeight;
          p.vy = 14.5 - 1.7 * clamp((p.v - 32) / 36) + clamp(rise * 0.65, 0, 1.4);
        } else p.vy = 16 + 1.9 * speed;
      } else p.vy = p.roofFrom >= 0 ? 13.1 : 16.5 + speed * 0.8;
    } else p.vy = ramp ? 12.7 + clamp((p.v - 28) / 25) * 3.3 : 10.6;
    p.dropped = false;
    p.y = p.deck + launchHeight;
    p.deck = p.onRamp = 0;
    p.air = 0.0001;
    p.jumpTime = this.time;
    p.kicker = ramp;
    p.guide = launchGuide(c, p, ramp);
    if (!p.id) {
      this.buffer = 0;
      this.stats.jumps++;
      this.event(ramp ? 'launch' : 'jump');
      if (ramp) this.burst(p, 0.55, 3);
    }
    p.hang = (p.vy + Math.sqrt(p.vy * p.vy + 2 * GRAVITY * p.y)) / GRAVITY;
    if (c.city) {
      const projected = predictLanding(c, p, this.prediction);
      if (projected) p.hang = Math.max(0.27, projected.t);
    }
    if (!p.id && ramp && p.trickQueued) this.trick(p);
    p.trickQueued = false;
  }
  drop(p, from, height, landing) {
    p.roofFrom = this.course.roof(from)?.idx ?? -1;
    p.dropped = p.deck - landing > 0.4;
    if (!p.id && p.dropped) this.stats.drops++;
    p.kicker = false;
    p.y = height;
    p.onRamp = p.deck = 0;
    p.air = 0.0001;
    p.guide = null;
    p.vy = clamp(p.slopeV || 0, -5.5, 3.5);
    p.hang = (p.vy + Math.sqrt(p.vy * p.vy + 2 * GRAVITY * Math.max(0, height - landing))) / GRAVITY;
    p.jumpTime = this.time;
    p.trickQueued = false;
  }
  street(p) {
    if (!p.ridingRoof) return;
    p.ridingRoof = false;
    if (!p.id) {
      this.stats.returns++;
      const charge = 0.04;
      this.points(charge);
      this.burst(p, 0.43, 2.2);
      this.event('return', { count: this.stats.returns, charge });
    }
  }
  touchRoof(p, roof) {
    p.ridingRoof = true;
    if (p.lastRoof === roof.idx || p.roofFrom === roof.idx) return;
    const transfer = p.roofFrom >= 0;
    p.lastRoof = roof.idx;
    this.burst(p, p.id ? 0.35 : 0.62, p.id ? 1.35 : transfer ? 4.6 : 3.6);
    if (!p.id) {
      this.stats.roofs++;
      if (transfer) this.stats.transfers++;
      const charge = transfer ? 0.08 : 0.04;
      this.points(charge);
      this.event('roof', { count: this.stats.roofs, transfer, charge });
    }
  }
  rampContact(p, oldH) {
    const c = this.course;
    const lift = c.ramp(p.s, p.x);
    if (!lift || lift < 0.22) return lift;
    const top = c.deck(p.s, p.x) + lift;
    // Even at 270 km/h the incline rises at most 17 cm in one tick.
    // Larger steps at the sides are vertical panels. Slide past them
    // until the base clears the panel, including midair approaches.
    if (top <= Math.max(oldH, p.y) + 0.22) return lift;
    const o = c.ramps.find((r) => p.s >= r.s - 11 && p.s <= r.s && Math.abs(p.x - r.x) <= r.width * 0.5);
    if (!o) return lift;
    const side = p.x < o.x ? -1 : 1;
    const edge = o.x + side * (o.width * 0.5 + 0.012);
    if (Math.abs(edge - p.x) > 0.55) return lift;
    p.x = edge;
    if (p.vx * side < 0) p.vx *= -0.14;
    return 0;
  }
  // Sweep the travelled interval once so every pickup is handled even
  // when one display frame covers several physics steps.
  contacts(p, prev) {
    const all = this.course.items,
      hero = !p.id;
    while (p.item < all.length) {
      const o = all[p.item];
      if (p.s < o.s) break;
      ++p.item;
      if (prev > o.s) continue;
      const dx = Math.abs(p.x - o.x),
        dist = dx - o.width * 0.5;
      const height = p.y + p.onRamp + p.deck - this.course.deck(o.s, o.x);
      switch (o.type) {
        case 'spark':
          if (hero && dx < 1.65 && Math.abs(height + 0.96 - o.h) < 2.28) {
            o.used = true;
            this.stats.sparks++;
            this.combo++;
            this.comboTime = 1.45;
            this.highCombo = Math.max(this.highCombo, this.combo);
            this.points(this.course.city ? 0.016 : 0.046);
            p.v = Math.min(speedLimit(p), p.v + 0.52);
            this.event('spark', { x: o.x, s: o.s, y: o.h, combo: this.combo });
          }
          break;
        case 'pad':
          if (
            dist < 0.25 &&
            Math.abs(p.y + p.deck + p.onRamp - this.course.deck(o.s, p.x)) < 0.68 &&
            Math.abs(height) < 1.75
          ) {
            this.burst(p, hero ? 1.35 : 0.88, hero ? 7.6 : 4.4);
            if (hero) {
              this.points(this.course.city ? 0.065 : 0.145);
              this.stats.pads++;
              this.event('pad');
            }
          }
          break;
      }
    }
  }
  tickRider(p, axis, dt) {
    const c = this.course,
      hero = !p.id,
      coast = Number.isFinite(p.finish);
    const oldH = p.deck + p.y + p.onRamp,
      oldX = p.x;
    const bend = c.curvature(p.s),
      width = c.width(p.s) - 0.71;
    p.boost = Math.max(0, p.boost - dt);
    p.burst = Math.max(0, p.burst - dt);
    if (p.boost === 0 || coast) p.rush = false;
    p.rushEase = damp(p.rushEase, p.rush ? 1 : 0, 6, dt);
    p.land = Math.max(0, p.land - dt * 4);
    p.edge = Math.max(0, p.edge - dt);
    p.boostEase = damp(p.boostEase, p.boost || p.burst ? 1 : 0, 8, dt);
    if (!hero) {
      while (p.index < p.plan.length - 1 && p.plan[p.index].s < p.s - 3) p.index++;
      const pt = p.plan[p.index];
      let goal = pt.x + Math.sin(p.offset + p.s * 0.055) * 0.85;
      if (p.s < 35) goal = lerp(p.x, goal, smooth(p.s / 35));
      // Let faster riders pass alongside instead of driving through another sled.
      for (const rival of this.riders) {
        if (rival === p) continue;
        const z = rival.s - p.s,
          x = p.x - rival.x;
        if (z > -3 && z < 9 && Math.abs(x) < 2.5) {
          const f = smooth((9 - z) / 6);
          goal = lerp(goal, rival.x + (x > 0 ? 1 : -1) * (2.1 + f * 0.45), f * 0.94);
        }
      }
      axis = clamp((goal - p.x) * 0.36, -0.94, 0.94);
    }
    if (coast) axis = -p.x * 0.08;
    let vMax = hero ? 34.9 + c.difficulty * 0.65 : p.pace + Math.sin(this.time * 1.2 + p.offset) * 1.15;
    if (!hero && !coast) {
      // Rivals use more energy to hunt a breakaway early on. The last
      // quarter of the course is run on the rider's individual pace alone.
      const gap = this.me.s - p.s;
      const chase = 1 - smooth((p.s / c.length - (c.city ? 0.726 : 0.7)) / 0.118);
      const fast = smooth((this.me.v - 45) / 14);
      const hunt = smooth((gap + 8) / 30);
      vMax +=
        chase * (hunt * (4 + 5.84 * p.skill + fast * p.skill * (c.city ? 8.8 : 5.5)) - smooth((-gap - 13) / 51) * 5.97);
      if (c.city) {
        // Fast rivals charge on elevated shortcuts. Their illuminated tubs
        // telegraph the same physical overdrive window available to the hero.
        const hungry = smooth((gap + 12) / 48);
        if (p.heat === undefined) p.heat = 0.33 + p.skill * 0.3;
        p.heat = Math.min(
          1,
          p.heat + dt * ((0.052 + 0.04 * p.skill) * (p.deck > 1 ? 1.6 : 1) + chase * hungry * p.skill * 0.18),
        );
        if (!p.boost && p.heat >= 1 && p.v > 26 && (gap > -6 || c.length - p.s < 190)) {
          p.rush = true;
          p.heat = 0;
          p.boost = p.boostLength = 1.13 + 0.84 * p.skill;
          p.v = Math.min(RUSH_LIMIT, p.v + 9);
        }
        vMax += chase * (hungry * p.skill * 3.9 - smooth((-gap - 12) / 28) * (6.65 - p.skill * 1.8));
      }
      if (!p.rush && p.v > 26 && Math.cos(this.time * (1.72 + p.skill * 0.1) + p.offset) > 0.81) p.boost = 0.23;
    }
    const grade = clamp(-c.dy(p.s) * 28 - 4.6, -3.6, 5);
    const draft = this.riders.some((a) => a !== p && a.s > p.s + 1.7 && a.s < p.s + 13 && Math.abs(p.x - a.x) < 1.44);
    p.drafting = hero && draft;
    let target = vMax + grade + (draft ? 1.8 : 0) - Math.abs(axis) * 1.15;
    p.axis = axis;
    p.cruise = target - grade;
    if (c.city && !p.air) target += p.deck > 1 ? 2.4 : -1.35;
    if (p.boost > 0) target += p.rush ? 38 : 17;
    if (p.burst > 0) target += p.boost ? 6 : 13;
    if (coast) target = 0;
    let rate = p.boost || p.burst ? 2.05 : p.v < target ? 0.77 : 0.46;
    if (p.v < 19 && !coast) rate = 1.06;
    const limit = speedLimit(p);
    if (p.air && !coast) p.v = airSpeed(p, p.v, 0, dt, grade);
    else {
      p.v = damp(p.v, target, coast ? 0.77 : rate, dt);
      if (!p.rush && p.v > BASE_LIMIT) p.v = damp(p.v, BASE_LIMIT, 2.67, dt);
      p.v = clamp(p.v, 0, limit);
    }
    let pull = -bend * p.v * p.v * 0.086;
    if (p.ridingRoof && !p.air) {
      const roof = c.roof(p.s);
      if (roof && p.x > roof.lo && p.x < roof.hi) {
        const cross =
          (elevation(roof, p.s, Math.min(roof.hi, p.x + 0.3)) - elevation(roof, p.s, Math.max(roof.lo, p.x - 0.3))) /
          0.6;
        // Gravity pulls the tub gently away from the ridge on pitched tiles.
        pull -= clamp(cross * 2.7, -2.1, 2.1);
      }
    }
    let lateralTarget = clamp(axis, -1, 1) * (12.1 + p.v * 0.123) + pull;
    p.vx = p.air ? airLateral(c, p, p.x, p.v, p.vx, bend, axis, dt) : damp(p.vx, lateralTarget, 9.6, dt);
    p.steer = damp(p.steer, axis, p.air ? 5 : 10.1, dt);
    p.carve = damp(p.carve, clamp(p.vx / 17 + bend * p.v * 0.67, -1, 1), 8.4, dt);
    p.x += p.vx * dt;
    // A passage narrower than the hull is a parapet, not a path down.
    const terrace = c.roof(p.s);
    if (terrace && p.deck > 0.35 && !p.air) {
      if (terrace.lo < -width + 1.1) p.x = Math.max(terrace.lo + 0.03, p.x);
      if (terrace.hi > width - 1.1) p.x = Math.min(terrace.hi - 0.03, p.x);
    }
    if (Math.abs(p.x) > width) {
      const dir = Math.sign(p.x);
      p.x = width * dir;
      if (!coast && p.edge <= 0 && dir * p.vx > 6) {
        p.v *= 0.985;
        p.edge = 0.72;
        p.vx *= -0.14;
        if (hero) {
          this.stats.edges++;
          this.shake = 0.11;
          this.event('edge');
        }
      } else p.vx *= 0.36;
      p.v *= 1 - 0.06 * dt;
    }
    if (hero && !p.air && !coast) {
      if (this.buffer <= 0) p.trickQueued = false;
      else if (!p.trickQueued || !p.onRamp) this.jump(p, p.onRamp > 0.72);
    }
    const prev = p.s;
    p.s += p.v * dt;
    let lift = 0;
    if (!p.air) {
      const roof = c.roof(p.s);
      // A vertical side face stops an approach from the alley. A descending
      // player already above that same face can still land on the roof.
      if (roof) this.wall(p, roof, oldX, oldH);
      lift = this.rampContact(p, oldH);
      const deck = c.deck(p.s, p.x);
      if (
        p.onRamp > 1.46 &&
        c.ramps.some((o) => prev <= o.s && p.s >= o.s && Math.abs(p.x - o.x) <= o.width * 0.5 + 0.08)
      ) {
        this.jump(p, true, rampY(1));
      } else if (p.deck - deck > 0.4 || p.onRamp - lift > 0.36) {
        this.drop(p, prev, oldH, deck);
      } else {
        const rise = deck - p.deck;
        // Exchange a portion of kinetic energy with height on the slope.
        // The motor compensates for steep climbs, leaving the downhill
        // runout fast enough to carry momentum through the next launch.
        if (deck || p.deck) p.v = clamp(p.v - (rise * (rise > 0 ? 10 : 20)) / Math.max(10, p.v), 0, speedLimit(p));
        p.slopeV = damp(p.slopeV, rise / dt, 14, dt);
        p.deck = deck;
        if (deck > 1.15) p.ridingRoof = true;
        else if (deck < 0.02) this.street(p);
      }
    }
    if (p.air > 0) {
      p.y += p.vy * dt - GRAVITY * dt * dt * 0.5;
      p.vy -= GRAVITY * dt;
      p.air += dt;
      if (hero) this.stats.airtime += dt;
      else if (p.hang > 1.05 && p.air > 0.19 && !p.trick && Math.sin(p.jumpTime * 0.51 + p.offset) > -0.58) {
        p.trick = 1 + (p.id % 3);
        p.turn = p.steer < 0 ? -1 : 1;
        p.trickTime = 0;
        p.trickLength = Math.min(0.83, p.hang - p.air - 0.028);
      }
      if (p.trick && !p.trickReady) {
        p.trickTime += dt;
        const t = smooth(p.trickTime / p.trickLength);
        p.spin = p.trick !== 2 ? t * p.turn * TAU : 0;
        p.tilt = p.trick === 2 ? -TAU * t : p.trick === 3 ? Math.sin(t * Math.PI) * 1.1 * p.turn : 0;
        if (t >= 1) p.trickReady = true;
      }
      const roof = c.roof(p.s);
      if (roof) this.wall(p, roof, oldX, Math.max(oldH, p.y));
      lift = this.rampContact(p, oldH);
      const floor = c.deck(p.s, p.x);
      // Intercept the curved surface before the floor below it. At high
      // speed a rising jumper may briefly skim the lip, without landing.
      if (p.vy > 0 && p.y <= floor + lift) {
        p.y = floor + lift;
      } else if (p.y <= floor + lift) {
        p.deck = floor;
        p.guide = null;
        p.slopeV = 0;
        if (roof && floor > 0.55) this.touchRoof(p, roof);
        else if (floor < 0.02) this.street(p);
        p.air = 0;
        p.y = 0;
        p.vy = 0;
        p.land = 1;
        if (hero) {
          this.shake = Math.max(this.shake, p.hang > 1 ? 0.235 : 0.14);
          const big = p.hang > 1;
          // Rapid flat-ground hops count for trick goals. Restore the speed
          // reward after a short gap, or immediately on any ramp landing.
          const premium = c.city ? p.kicker : big;
          const bonus = p.trickReady && (premium || this.time - p.lastFlatTrick >= (c.city ? 2.4 : 1.4));
          const charge = bonus ? (c.city ? (premium ? 0.11 : 0.07) : big ? 0.35 : 0.18) : 0;
          this.event('land', { trick: p.trickReady ? p.trick : 0, big, bonus, charge });
          if (p.trickReady) {
            this.stats.tricks++;
            if (!premium) p.lastFlatTrick = this.time;
            if (bonus) {
              this.points(charge);
              this.burst(p, premium ? 0.97 : 0.52, premium ? 5 : 2.8);
            }
          }
        }
        if (!hero && p.trickReady) this.burst(p, 0.37, 2);
        p.spin = 0;
        p.tilt = 0;
        p.trick = 0;
        p.trickReady = false;
      }
    }
    p.onRamp = p.air ? 0 : lift;
    if (!coast) this.contacts(p, prev);
    if (hero && !coast) {
      const next = this.splits.length + 1,
        point = (c.length * next) / 10;
      if (next < 10 && p.s >= point) {
        const time = this.time - (dt * (p.s - point)) / Math.max(0.001, p.s - prev);
        this.splits.push(time);
        this.event('split', { next, time });
      }
    }
    if (!coast && p.s >= c.length) {
      p.finish = this.time - (dt * (p.s - c.length)) / Math.max(0.001, p.s - prev);
    }
    if (hero) this.stats.maxSpeed = Math.max(this.stats.maxSpeed, p.v * 3.6);
  }
  wall(p, roof, oldX, height) {
    const x = eave(this.course, roof, p.s, p.x, oldX, height);
    if (x === p.x) return;
    const side = x < p.x ? -1 : 1;
    p.x = x;
    if (p.vx * side < -5.5 && p.edge <= 0 && !Number.isFinite(p.finish)) {
      p.edge = 0.42;
      if (!p.id) {
        this.stats.edges++;
        this.shake = Math.max(0.085, this.shake);
        this.event('edge');
      }
    }
    if (p.vx * side < 0) p.vx *= -0.14;
  }
  // A contact is solved after the terrain step. Match the tub to its
  // new tile height now, or begin a continuous fall from the old edge.
  afterShove(p) {
    const c = this.course;
    const deck = c.deck(p.s, p.x),
      lift = c.ramp(p.s, p.x);
    if (p.air) {
      if (p.y < deck + lift) p.y = deck + lift;
    } else if (p.deck - deck > 0.4 || p.onRamp - lift > 0.36) {
      this.drop(p, p.s, p.deck + p.onRamp, deck);
    } else {
      p.deck = deck;
      p.onRamp = lift;
    }
  }
  step(dt, axis = 0) {
    if (this.aiming) return;
    this.time += dt;
    this.shake *= Math.exp(-dt * 6.3);
    this.warp *= Math.exp(-dt * 2.76);
    if (this.time < 0) {
      const n = Math.ceil(-this.time / 0.84);
      if (n !== this.lights && n <= 3) {
        this.lights = n;
        this.event('light', { n });
      }
      this.tape?.frame(this, axis);
      return;
    }
    if (!this.started) {
      this.started = true;
      const perfect = this.sling ? this.sling.power >= 0.9 : this.startPress >= -0.84;
      this.event('go', { perfect });
      for (const p of this.riders) {
        p.v = p.id ? 7 + this.rnd() * 6 : perfect ? 29 : 12;
        if (this.sling && p.id) p.v += this.course.city ? 8 + 5 * (1 - p.skill) : 5;
        if (p.id === 1 || (p.id === 2 && this.rnd() < 0.52)) {
          p.v += 12 + p.skill * 3;
          this.burst(p, 1.19, 2.5);
        }
      }
      if (this.sling) {
        const { power, direction } = this.sling;
        this.me.v = 13 + 37 * power;
        this.me.vx = (9 + 13 * power) * direction;
        this.burst(this.me, 0.16 + power * 0.89, perfect ? 2 : 0);
        this.warp = 0.4 + power * 0.6;
        this.shake = 0.075 + 0.14 * power;
      } else if (perfect) this.burst(this.me, 1.48, 4);
    }
    const wasDone = this.done;
    if (wasDone) this.finishTime += dt;
    for (const p of this.riders) this.tickRider(p, axis, dt);
    resolveContacts(this, dt);
    if (!wasDone) {
      this.place =
        1 + this.riders.slice(1).filter((p) => (this.done ? p.finish < this.me.finish : p.s > this.me.s)).length;
      if (this.done) {
        this.finishPlace = this.place;
        this.finishOrder = rankAtFinish(this.riders);
        this.me.winner = this.place === 1;
        this.event('finish', { place: this.place, time: this.me.finish });
      }
      if (this.comboTime > 0) this.comboTime -= dt;
      else this.combo = 0;
      if (this.me.drafting) this.points((this.course.city ? 0.025 : 0.046) * dt);
      this.points((0.016 + Math.abs(this.me.carve) * 0.019) * dt * (this.course.city ? 0.61 : 1));
      this.buffer -= dt;
      const sec = this.course.sector(this.me.s);
      if (this.sector !== sec[0]) {
        this.sector = sec[0];
        this.event('sector', { name: sec[1], style: sec[2] });
      }
    }
    this.tape?.frame(this, axis);
  }
  // Substep interval stays constant, independently of device refresh rate.
  update(delta, axis) {
    if (this.aiming) return;
    this.physicsT += delta;
    const step = STEP;
    while (this.physicsT >= step - 1e-10) {
      this.step(step, axis);
      this.physicsT -= step;
    }
    if (this.ghost) this.shadow = this.ghost.sample(this.time, this.me);
  }
}
