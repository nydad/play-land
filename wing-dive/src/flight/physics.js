import { axes, foldWing, incidence } from './spatial.js';
// new Flight(world, { assist = true } = {}), start(), update(dt,axis,pitch)
// dt seconds, axis +1 right, pitch +1 lift/-1 dive. roll(sign=1), boost()
// return true on success. ahead(seconds=.4) returns a reused
// {x,y,s,danger,kind} point, clipped to the predicted impact. popEvents() drains an array of {type,...}:
// 'go','boost','roll' (sign), 'trick' or 'knife' (points, kind), 'near' (points), 'crash'
// (kind), 'recover', 'gate' (id, perfect, bonus, low, points, combo), 'miss' (id),
// 'swoop' (points), 'graze', 'thread' (id,points) for a bridge/arch underpass, 'finish' (time,points).
// flight.me { x, y, s, v, yaw, pitch, bank, tuck, flare, spin, boost, clearance }
// in m, m/s, radians (+right, +up, +right, spin also +right), normalized
// tuck & flare, boost in seconds, clearance above terrain water/deck in metres.
// flight.time, score, combo, bestCombo, charge (0..1), done, finishTime,
// started, passed, perfect, missed, nextGate (index), crashes, proximity (m),
// maxSpeed, bonuses, rolls, knives, swoops, threads, progress (0..1), recovering (seconds remaining).

import { clamp, damp, lerp, smooth, TAU } from '../math.js';

const DT = 1 / 120;
const GRAVITY = 22; // The velocity scale and forces are tuned together for a short arcade flight.
const MAX_SPEED = 96;
const BOOST = 0.35;
const ROLL_TIME = 0.67;
const LOW = 16;
const NO_EVENTS = Object.freeze([]);
const LEFT = -1;
const RIGHT = 1;
const signed = (x) => clamp(x, -1, 1);

// The wing span changes with bank, dive and the barrel-roll animation.
// The wrists sweep aft as the arms fold. Their projected locations also
// control the contact envelope while rolling edge-on through an opening.
// Scratch space lives outside the state copied for each forecast.
const basis = {},
  wrists = {};
function envelope(p) {
  const m = axes(p.yaw, incidence(p), p.spin + p.bank, basis);
  const w = foldWing(p, wrists);
  p.rootX = m.rx * w.cx + m.ux * w.cy - m.fx * w.cz;
  p.rootS = -m.rz * w.cx - m.uz * w.cy + m.fz * w.cz;
  p.rootY = m.ry * w.cx + m.uy * w.cy - m.fy * w.cz;
  p.tipX = m.rx * w.hx + m.ux * w.hy - m.fx * w.hz;
  p.tipZ = m.rz * w.hx + m.uz * w.hy - m.fz * w.hz;
  p.tipY = -m.ry * w.hx - m.uy * w.hy + m.fy * w.hz;
  // The gloves extend slightly beyond the binding. Keep head, pack and
  // boots inside the hull even at full tuck or a 90-degree bank.
  p.rx = Math.max(0.27 + 0.88 * Math.abs(m.fx), Math.abs(p.tipX) + Math.abs(p.rootX) + 0.094);
  p.ry = Math.max(0.22 + 0.82 * Math.abs(m.fy), Math.abs(p.tipY) + Math.abs(p.rootY) + 0.085);
  p.rs = Math.max(0.22 + 0.79 * Math.abs(m.fz), Math.abs(p.tipZ) + Math.abs(p.rootS) + 0.077);
}

// Clip a segment in metres against an extruded slab. The entering time is
// retained on the flight, so even with boost we stop at the face, not in it.
function sweep(f, a, b) {
  if (a > b) {
    if (a < f.lo || b > f.hi) return false;
    f.lo = Math.max(f.lo, b);
    f.hi = Math.min(f.hi, a);
  } else {
    if (b < f.lo || a > f.hi) return false;
    f.lo = Math.max(f.lo, a);
    f.hi = Math.min(f.hi, b);
  }
  return true;
}

export class Flight {
  constructor(world, { assist = true, response = 'normal' } = {}) {
    this.world = world;
    this.assist = assist;
    this.response = response;
    this.me = {
      ...world.start,
      v: 0,
      vx: 0,
      vy: 0,
      vs: 0,
      yaw: 0,
      pitch: -0.06,
      bank: 0,
      tuck: 0,
      flare: 0,
      spin: 0,
      boost: 0,
      rollWait: 0,
      grace: 0,
      clearance: world.start.y - world.base(0),
    };
    envelope(this.me);
    this.events = [];
    this.started = this.done = false;
    this.time = this.finishTime = this.clock = this.recovering = 0;
    this.score = this.combo = this.bestCombo = this.maxSpeed = 0;
    this.passed = this.perfect = this.bonuses = this.missed = this.nextGate = 0;
    this.crashes = this.rolls = this.knives = this.threads = this.swoops = this.proximity = 0;
    this.charge = 0.55;
    this.nextSpan = this.nextSolid = 0;
    this.turn = this.rise = this.idle = 0;
    this.steerHold = this.pitchHold = 0;
    this.rolling = this.brush = this.lowDist = this.lowPoints = this.lowCharge = 0;
    this.skim = this.high = 0;
    this.near = this.me.clearance;
    this.diveReady = true;
    this.nadir = Infinity;
    this.pullTime = 0;
    this.axis = this.pitch = 0;
    this.guide = {};
    this.aim = {};
    // Forecast scratch space. No references to score or events.
    this.probe = Object.assign(Object.create(Flight.prototype), { world, guide: {}, me: {} });
    this.award = 0;
  }
  get progress() {
    return clamp(this.me.s / this.world.length);
  }
  popEvents() {
    if (!this.events.length) return NO_EVENTS;
    const events = this.events;
    this.events = [];
    return events;
  }
  start() {
    if (this.started) return false;
    this.started = true;
    const p = this.me;
    p.v = this.maxSpeed = 47;
    p.tuck = 0.18;
    this.moveVector();
    this.events.push({ type: 'go' });
    return true;
  }
  boost() {
    const p = this.me;
    if (!this.started || this.done || this.recovering || p.boost > 0 || this.charge + 1e-8 < BOOST) return false;
    this.charge = Math.max(0, this.charge - BOOST);
    p.boost = 1.27;
    p.v = Math.min(MAX_SPEED, p.v + 12.8);
    this.maxSpeed = Math.max(p.v, this.maxSpeed);
    this.moveVector();
    this.events.push({ type: 'boost' });
    return true;
  }
  roll(sign = 1) {
    const p = this.me;
    if (!this.started || this.done || this.recovering || p.grace || p.rollWait > 0) return false;
    p.rollWait = 1.36;
    this.rolling = ROLL_TIME;
    this.sign = Math.sign(sign) === LEFT ? LEFT : RIGHT;
    this.trick = this.edgeTime = 0;
    this.knife = false;
    this.events.push({ type: 'roll', sign: this.sign });
    return true;
  }
  moveVector() {
    const p = this.me;
    const right = Math.sin(p.yaw),
      forward = Math.cos(p.yaw);
    const rise = Math.sin(p.pitch),
      flat = Math.cos(p.pitch);
    let run = p.v * flat,
      side = 0;
    p.vy = p.v * rise;
    if (this.rolling && !p.grace) {
      // A real corkscrew about the flight axis. The time derivative of
      // smoothstep gives zero lateral velocity at both ends. Resolve the
      // spiral into the suit's local axes, conserving total speed.
      const t = 1 - this.rolling / ROLL_TIME;
      const omega = (this.sign * TAU * 6 * t * (1 - t)) / ROLL_TIME;
      side = 0.71 * omega * Math.cos(p.spin);
      const up = 0.49 * omega * Math.sin(p.spin);
      const speed = Math.sqrt(p.v * p.v - side * side - up * up);
      run = flat * speed - rise * up;
      p.vy = rise * speed + flat * up;
    }
    p.vx = right * run + forward * side;
    p.vs = forward * run - right * side;
  }
  rotate(dt) {
    this.rolling = Math.max(0, this.rolling - dt);
    this.me.spin = this.rolling ? TAU * this.sign * smooth(1 - this.rolling / ROLL_TIME) : 0;
  }

  // At recovery only, seek a clear position between nearby rings. The route
  // is checked against every solid by simulation. The same physical collision
  // tests continue during stabilization, without ghosting through a bridge.
  recoveryLine(s) {
    const v = this.world,
      q = this.guide;
    const i = v.gates.findIndex((g) => g.s > s);
    const first = v.gates[i < 0 ? v.gates.length - 1 : Math.max(0, i - 1)];
    const second = v.gates[i];
    const amount = clamp((s - first.s) / Math.max(1, (second?.s ?? v.length) - first.s));
    const t = lerp(amount, smooth(amount), 0.72);
    const x = lerp(first.x - v.center(first.s), second ? second.x - v.center(second.s) : 0, t);
    const y = lerp(first.y - v.base(first.s), second ? second.y - v.base(second.s) : 24, t);
    q.x = v.center(s) + x;
    q.y = v.base(s) + y;
    return q;
  }

  // The stick controls angle of attack, not altitude. A flare cuts speed
  // and eventually loses lift; with the wing tucked the glider sinks faster,
  // converting height to speed. A short lift cushion forms over the surface.
  fly(axis, pitch, dt = DT) {
    const v = this.world,
      p = this.me;
    const s = p.s;
    const recovery = smooth(p.grace / 0.86);
    if (recovery) {
      axis *= 1 - recovery;
      pitch *= 1 - recovery;
    }
    const assist = this.assist ? 1 : recovery;
    const dive = !this.crashes ? 1 - smooth((s - 74) / 55) : 0;
    // The platform falls away while the suit opens. Lateral authority
    // increases with airspeed so a small early nudge is not a full turn.
    axis *= 1 - 0.58 * assist * (1 - smooth((s - 44) / 112));
    // Full deflection on a keyboard is otherwise a 14m lane change in a
    // third of a second. Ease in sustained turns while preserving the quick
    // response to taps around the centre of a small analogue thumbstick.
    this.steerHold = axis * this.turn > 0 ? this.steerHold + dt : 0;
    this.pitchHold = pitch * this.rise > 0 ? this.pitchHold + dt : 0;
    const fast = smooth((p.v - 50) / 25);
    const fine = assist * (0.24 + 0.14 * fast);
    axis *= 1 - fine * axis * axis * (1 - smooth(this.steerHold / 0.44));
    pitch *= 1 - fine * pitch * pitch * (1 - smooth(this.pitchHold / 0.38));
    // Keep full stick travel identical on every setting. Only the fine
    // movement near neutral and the first fraction of a key press vary.
    const gain = this.response === 'quick' ? 0.31 : this.response === 'fine' ? -0.32 : 0;
    if (gain) {
      axis = signed(axis * (1 + gain * (1 - Math.abs(axis) * smooth(this.steerHold / 0.44))));
      pitch = signed(pitch * (1 + gain * (1 - Math.abs(pitch) * smooth(this.pitchHold / 0.38))));
    }
    const offset = p.x - v.center(s);
    this.idle = Math.abs(axis) > 0.025 ? 0 : this.idle + dt;
    const settle = smooth((this.idle - 0.31) / 0.85);
    const edge = signed(Math.sign(offset) * smooth((Math.abs(offset) - v.width(s) + 6) / 19));
    const wind = assist * (0.006 * offset * settle + edge * 0.29);
    // Heading continues to change while the pilot rolls back to level.
    // Assist supplies broad valley turns but never chooses a gate.
    this.turn = damp(this.turn, axis, axis * this.turn <= 0 ? 15.6 : 12.2, dt);
    const aim = recovery ? this.recoveryLine(s + 16) : null;
    let yaw = assist * v.heading(s + p.v * 0.128) + 0.54 * this.turn - wind;
    if (aim) yaw = lerp(yaw, Math.atan((aim.x - p.x) / 16), recovery);
    const bend = (v.heading(s + 31) - v.heading(s)) * 1.75;
    // A ridge gust rolls the suit inward at the outer tree line. The
    // lookahead scales with speed, keeping a crossing within 1–2 spans of
    // the edge possible, including on the dry urban course. All lower rock
    // faces are still solid.
    const look = Math.max(12, p.v * 0.25);
    const mid = v.center(s + look) - p.x;
    const room = v.bound(s + look) - 2.3;
    const raw = yaw;
    yaw = clamp(yaw, Math.atan((mid - room) / look), Math.atan((mid + room) / look));
    const target = signed(0.99 * axis + (bend - wind) * assist + (yaw - raw) * 2.2);
    p.bank = damp(p.bank, target * 1.09, 8.2, dt);
    p.yaw = damp(p.yaw, clamp(yaw, -0.84, 0.84), 9.8, dt);

    const h = p.y - v.base(s);
    const neutral = (v.base(s + 11) - v.base(s - 11)) / 22;
    const idle = 1 - smooth(Math.abs(pitch) / 0.24);
    const autoPitch =
      Math.atan(lerp(-0.281, neutral * Math.cos(p.yaw), assist)) -
      assist * idle * clamp((h - 24) * 0.009, -0.13, 0.153);
    this.rise = damp(this.rise, pitch, pitch * this.rise <= 0 ? 16 : 12, dt);
    const stall = smooth((51 - p.v) / 15);
    const density = 1 - smooth((h - 55) / 38);
    const lift = 0.515 * (1 - stall) * density;
    const raise = Math.max(0, this.rise);
    const duck = Math.max(0, -this.rise);
    const bankLoss = 0.039 * this.turn * this.turn;
    // Ram air under the suit gives a forgiving ground skim. It does not
    // protect against a rock face. A steep high-speed dive still needs
    // a timely pull-up; the unassisted setting leaves only basic lift.
    const speed = smooth((p.v - 54) / 33);
    const basic = 0.268 * smooth((10 - p.clearance) / 8) * (1 - 0.7 * duck);
    const offsetY = 0.235 + duck * (0.445 - 0.072 * speed);
    const cushion = lerp(basic, offsetY * smooth((16 + 3 * speed - p.clearance) / (14 + 3 * speed)), assist);
    const opening = -0.35 - Math.atan(v.grade);
    const response = 0.62 + 0.38 * (1 - dive);
    const steer = response * (lift * raise - 0.56 * duck);
    let angle = lerp(autoPitch, opening, dive) + steer + cushion - 0.145 * stall - bankLoss;
    if (aim) angle = lerp(angle, Math.atan2(aim.y - p.y, Math.hypot(16, aim.x - p.x)), recovery);
    p.pitch = damp(p.pitch, clamp(angle, -0.91, 0.32), 7.4, dt);
    p.tuck = damp(p.tuck, Math.max(dive * 0.85 * (1 - raise), duck, p.boost ? 0.35 : 0), 10, dt);
    p.flare = damp(p.flare, Math.max(raise, Math.min(1, cushion * 1.3)), 9.3, dt);
    // Tangential force along the flight path. Banking and flaring increase
    // drag, while releasing the arms from a dive pulls the trajectory up.
    const drag = 0.00153 * p.v * p.v * (1 + 0.59 * p.flare + 0.12 * this.turn * this.turn - 0.3 * p.tuck);
    const compress = Math.max(0, p.v - 73);
    const accel = -GRAVITY * Math.sin(p.pitch) - drag - 0.017 * compress * compress + (p.boost > 0 ? 17 : 0);
    p.v = clamp(p.v + accel * dt, 35, MAX_SPEED);
    this.maxSpeed = Math.max(this.maxSpeed, p.v);
    if (this.rolling > 0) this.rotate(dt);
    this.moveVector();
    envelope(p);
  }
  // Predicted position with the stick held, for the in-flight reticle. A
  // coarser midpoint estimate follows the same auto-pitch, roll lag, ground
  // effect and changing speed. Probe against the same geometry as flight.
  // No damage, events or rewards are applied to the real pilot.
  ahead(seconds = 0.4) {
    const f = this.probe,
      p = this.me,
      u = f.me,
      out = this.aim;
    f.crashes = this.crashes;
    f.assist = this.assist;
    f.response = this.response;
    f.turn = this.turn;
    f.rise = this.rise;
    f.idle = this.idle;
    f.steerHold = this.steerHold;
    f.pitchHold = this.pitchHold;
    f.rolling = this.rolling;
    f.sign = this.sign;
    f.maxSpeed = this.maxSpeed;
    f.nextSolid = this.nextSolid;
    f.nextSpan = this.nextSpan;
    f.brush = this.brush;
    out.danger = false;
    out.kind = null;
    Object.assign(u, p);
    if (!this.started) {
      u.v = 47;
      f.moveVector();
    }
    const duration = Number.isFinite(seconds) ? clamp(seconds, 0, 1.4) : 0.4;
    // Contact prediction near the ground and roll phase need shorter
    // steps. The upper glide can be sampled less often on mobile.
    const rate = u.clearance < LOW || this.rolling ? 42 : 26;
    const n = Math.ceil(duration * rate);
    const dt = n ? duration / n : 0;
    for (let i = 0; i < n; i++) {
      const vx = u.vx,
        vy = u.vy,
        vs = u.vs,
        x = u.x,
        y = u.y,
        s = u.s;
      f.fly(this.axis, this.pitch, dt);
      u.x += dt * (0.54 * vx + 0.46 * u.vx);
      u.y += dt * (0.54 * vy + 0.46 * u.vy);
      u.s += dt * (0.54 * vs + 0.46 * u.vs);
      u.boost = Math.max(0, u.boost - dt);
      u.grace = Math.max(0, u.grace - dt);
      if (u.s >= this.world.length) break;
      const hit = f.contact(s, x, y, dt);
      if (hit) {
        out.danger = true;
        out.kind = hit;
        break;
      }
    }
    out.x = u.x;
    out.y = u.y;
    out.s = u.s;
    return out;
  }

  // Swept pilot vs terrain, high-rise boxes, tapered elliptical pinnacles and
  // arch cut-outs. At 120 Hz even the fastest dive moves less than 0.81m.
  // Geometry comes from FlightWorld, shared with both renderers.
  contact(s, x, y, dt = DT) {
    const p = this.me,
      v = this.world;
    const ds = p.s - s,
      dx = p.x - x,
      dy = p.y - y;
    let floor = v.ground(p.x, p.s);
    let closest = v.bound(p.s) - Math.abs(p.x - v.center(p.s));
    // The opposite banks can rise several metres over a wing length.
    // Measure the two wrists against their own ground samples near a
    // slope; the pilot's centre alone can skim past a protruding ledge.
    if (p.y - floor < 13 && closest < 41 && v.theme !== 3) {
      const x0 = p.x + p.rootX,
        s0 = p.s + p.rootS;
      const left = v.ground(x0 - p.tipX, s0 + p.tipZ) - p.tipY;
      const right = v.ground(x0 + p.tipX, s0 - p.tipZ) + p.tipY;
      floor = Math.max(floor, Math.max(left, right) - p.rootY - p.ry + 0.22);
    }
    let at = Infinity,
      kind;
    if (closest < p.rx) {
      at = 0;
      kind = 'ridge';
    }
    const spans = v.spans;
    for (let i = this.nextSpan; i < spans.length; i++) {
      const b = spans[i];
      const from = b.s - b.d * 0.5,
        to = b.s + b.d * 0.5;
      if (from > p.s + 17) break;
      // At full bank a wingtip can be a metre closer to the uneven crest
      // than the suit's centre. Include both the leading edge and trailing
      // samples; horizontal motion in one fixed tick is under .8m.
      let top = v.crown(b, p.x);
      if (b.kind === 'arch' && p.y > b.y) {
        top = Math.max(top, v.crown(b, p.x + p.rx), v.crown(b, p.x - p.rx), v.crown(b, x));
      }
      if (Math.abs(p.x - b.x) > b.extent + p.rx || s - p.rs > to) continue;
      const edge = Math.max(0, from - p.s, p.s - to);
      const side = p.x < b.x ? LEFT : RIGHT;
      const ceiling = v.underside(b, p.x + p.rx * side);
      const height = p.y > top ? p.y - top : Math.max(0, ceiling - p.y);
      closest = Math.min(closest, Math.hypot(height, edge));
      if (edge <= p.rs && p.y > top) floor = Math.max(floor, top);
      // A segment entirely in the concave opening is clear. Otherwise
      // bisect the first violation against the curved ceiling.
      this.lo = 0;
      this.hi = 1;
      if (!sweep(this, (from - p.rs - s) / ds, (to + p.rs - s) / ds)) continue;
      if (y - p.ry > top && p.y - p.ry > top) continue;
      if (dy) {
        const limit = (top + p.ry - y) / dy;
        if (dy > 0) this.hi = Math.min(this.hi, limit);
        else this.lo = Math.max(this.lo, limit);
        if (this.lo > this.hi) continue;
      }
      let enter = this.lo,
        leave = this.hi;
      if (this.inOpening(b, x + dx * enter, y + dy * enter)) {
        if (this.inOpening(b, x + dx * leave, y + dy * leave)) continue;
        for (let k = 0; k < 10; k++) {
          const mid = (enter + leave) * 0.5;
          if (this.inOpening(b, x + dx * mid, y + dy * mid)) enter = mid;
          else leave = mid;
        }
      }
      if (enter < at) {
        at = enter;
        kind = b.kind;
      }
    }

    const solids = v.solids;
    while (this.nextSolid < solids.length) {
      const b = solids[this.nextSolid];
      if (b.s + b.d * 0.5 + 18 >= p.s) break;
      this.nextSolid++;
    }
    for (let i = this.nextSolid; i < solids.length; i++) {
      const b = solids[i];
      if (b.s > p.s + 65) break;
      const w = b.w * 0.5,
        d = b.d * 0.5;
      const distZ = Math.abs(p.s - b.s),
        distX = Math.abs(p.x - b.x);
      if (distZ > d + 18 || distX > w + 18) continue;
      const spire = b.kind === 'spire';
      const scale = spire ? v.spireScale(b, p.y) : 1;
      const sep = spire
        ? Math.max(0, Math.hypot(distX / w, distZ / d) - scale) * Math.min(w, d)
        : Math.hypot(Math.max(0, distX - w), Math.max(0, distZ - d));
      closest = Math.min(closest, Math.hypot(Math.max(0, p.y - b.y), sep));
      if (p.y > b.y && sep <= 0.4) floor = Math.max(floor, b.y);
      if (distZ > d + p.rs + ds || distX > w + p.rx + Math.abs(dx)) continue;
      this.lo = 0;
      this.hi = 1;
      if (p.y > b.y + p.ry && y > b.y + p.ry) continue;
      if (dy) {
        if (!sweep(this, (b.y - b.h - p.ry - y) / dy, (b.y + p.ry - y) / dy)) continue;
      }
      if (!spire) {
        if (!sweep(this, (b.s - d - p.rs - s) / ds, (b.s + d + p.rs - s) / ds)) continue;
        if (!dx) {
          if (distX > w + p.rx) continue;
        } else if (!sweep(this, (b.x - w - p.rx - x) / dx, (b.x + w + p.rx - x) / dx)) continue;
      } else {
        this.lo = this.spireContact(b, x, s, y, dx, ds, dy);
      }
      if (this.lo < at) {
        at = this.lo;
        kind = b.kind;
      }
    }
    if (at <= 1) {
      p.s = s + ds * at;
      p.x = x + dx * at;
      p.y = y + dy * at;
      p.clearance = Math.max(0, p.y - v.ground(p.x, p.s));
      return kind;
    }
    const last = p.clearance;
    p.clearance = p.y - floor;
    if (p.clearance < p.ry) {
      const impact = (last - p.clearance) / dt;
      // At shallow angle, a wingtip skipping the stream causes a buffet and
      // a brief kick of lift. A head-on plunge or a cliff face stops flight.
      if (impact < 17 && p.clearance > -0.2) {
        p.y = floor + p.ry + 0.16;
        p.clearance = p.ry + 0.16;
        p.pitch = Math.max(0.018, p.pitch);
        p.flare = 0.74;
        if (!this.brush) {
          p.v = Math.max(35, p.v - 4);
          this.brush = 0.7;
          this.events?.push({ type: 'graze' });
        }
        this.moveVector();
      } else {
        p.y = floor + p.ry;
        p.clearance = p.ry;
        return 'ground';
      }
    }
    this.near = Math.min(closest, p.clearance);
  }
  // Each consecutive pair of rings is an elliptical frustum. Scale X and
  // s into a unit circle, then solve the quadratic for the first instant
  // when the moving centre overlaps its changing radius. Check all slices
  // touched by the wing's lower surface, including the thin stepped neck.
  spireContact(b, x, s, y, dx, ds, dy) {
    const profile = this.world.spireProfile(b),
      p = this.me;
    const w = b.w * 0.5,
      d = b.d * 0.5;
    const ox = (x - b.x) / w,
      oz = (s - b.s) / d;
    const ux = dx / w,
      uz = ds / d;
    const halfX = p.rx / w,
      halfS = p.rs / d;
    // Split when an edge crosses a principal axis. On each interval the
    // nearest point of the wing envelope is a single linear function.
    const x1 = ux ? (-halfX - ox) / ux : Infinity,
      x2 = ux ? (halfX - ox) / ux : Infinity;
    const s1 = (-halfS - oz) / uz,
      s2 = (halfS - oz) / uz;
    const bottom = 1 - (b.y - y + p.ry) / b.h,
      rise = dy / b.h;
    let hit = Infinity;
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1],
        z = profile[i];
      let lo = this.lo,
        hi = this.hi;
      if (rise) {
        const left = (a[0] - bottom) / rise,
          right = (z[0] - bottom) / rise;
        lo = Math.max(lo, Math.min(left, right));
        hi = Math.min(hi, Math.max(left, right));
        if (lo > hi || lo >= hit) continue;
      } else if (bottom < a[0] || bottom > z[0]) continue;
      const slope = (z[1] - a[1]) / (z[0] - a[0]);
      const r = a[1] + (bottom - a[0]) * slope,
        dr = rise * slope;
      do {
        const end = Math.min(hi, x1 > lo ? x1 : hi, x2 > lo ? x2 : hi, s1 > lo ? s1 : hi, s2 > lo ? s2 : hi);
        const t = (lo + end) * 0.5;
        const xNear = ox + ux * t,
          zNear = oz + uz * t;
        const xSide = Math.abs(xNear) > halfX ? Math.sign(xNear) : 0;
        const zSide = Math.abs(zNear) > halfS ? Math.sign(zNear) : 0;
        const px = xSide ? ox - xSide * halfX : 0,
          pz = zSide ? oz - zSide * halfS : 0;
        const vx = xSide ? ux : 0,
          vz = zSide ? uz : 0;
        const A = vx * vx + vz * vz - dr * dr;
        const B = px * vx + pz * vz - r * dr;
        const C = px * px + pz * pz - r * r;
        if (lo * (A * lo + 2 * B) + C <= 0) hit = Math.min(hit, lo);
        else {
          const disc = B * B - A * C;
          if (disc >= 0) {
            const enter = Math.abs(A) < 1e-12 ? (B < 0 ? -C / (2 * B) : Infinity) : (-B - Math.sqrt(disc)) / A;
            if (lo <= enter && enter <= end) hit = Math.min(hit, enter);
          }
        }
        lo = end;
      } while (lo < hi && lo < hit);
    }
    return hit;
  }
  inOpening(b, x, y) {
    const p = this.me;
    return y + p.ry < this.world.underside(b, x + (x < b.x ? -p.rx : p.rx));
  }

  // Turn a short low dive into a scored manoeuvre by actively raising
  // the nose and climbing six metres from the low point. Simply holding
  // the stick down, flaring over a tower or banking past it won't count.
  swoop(s, x, y, pitch) {
    const v = this.world,
      p = this.me;
    const clearance = p.y - v.ground(p.x, p.s);
    if (this.brush || p.grace) {
      this.diveReady = false;
      this.nadir = Infinity;
      return;
    }
    if (this.nadir < Infinity) {
      if (this.time - this.pullTime > 1.42) this.nadir = Infinity;
      else {
        if (clearance < this.nadir) this.nadir = clearance;
        if (pitch > 0.2) this.pulled = true;
        if (this.pulled && clearance > this.nadir + 6 && p.pitch > -0.21) {
          const points = 240 + Math.round(180 * (1 - this.nadir / 9));
          this.swoops++;
          p.v = Math.min(MAX_SPEED, p.v + 3.5);
          this.maxSpeed = Math.max(this.maxSpeed, p.v);
          this.moveVector();
          this.earn('swoop', points, 0.16);
          this.nadir = Infinity;
        }
      }
    } else if (clearance > 20) this.diveReady = true;
    else if (this.diveReady && clearance < 9 && this.rise < -0.21 && y - v.ground(x, s) > clearance + DT * 5) {
      this.nadir = clearance;
      this.diveReady = this.pulled = false;
      this.pullTime = this.time;
    }
  }
  crash(kind) {
    const p = this.me;
    this.crashes++;
    this.recovering = 0.43;
    this.exit = Math.min(this.world.length - 0.5, p.s + 8);
    this.combo = 0;
    this.charge = Math.max(0, this.charge - 0.18);
    this.lowDist = this.lowPoints = this.lowCharge = 0;
    this.skim = this.high = 0;
    p.boost = 0;
    // The suit stops at the first contact for the brief impact beat.
    // The instruments, wakes and sound all consume this same velocity.
    p.v = p.vx = p.vy = p.vs = 0;
    this.rolling = 0;
    const water = kind === 'ground' && this.world.river(p.s);
    const wet = !!water && Math.abs(p.x - water.x) <= water.half;
    this.events.push({ type: 'crash', kind, wet });
  }
  recover() {
    const v = this.world,
      p = this.me;
    const s = this.exit;
    p.s = s;
    const line = this.recoveryLine(s);
    p.x = line.x;
    p.y = line.y;
    const target = this.recoveryLine(s + 16);
    p.pitch = Math.atan2(target.y - p.y, Math.hypot(16, target.x - p.x));
    p.yaw = Math.atan((target.x - p.x) / 16);
    p.bank = p.spin = p.rollWait = p.tuck = p.flare = 0;
    this.turn = this.rise = this.idle = 0;
    this.steerHold = this.pitchHold = 0;
    p.grace = 1.08;
    p.clearance = p.y - v.ground(p.x, s);
    p.v = 47;
    this.moveVector();
    envelope(p);
    this.near = p.clearance;
    this.events.push({ type: 'recover' });
    while (this.nextSpan < v.spans.length) {
      const b = v.spans[this.nextSpan];
      if (b.s + b.d / 2 + p.rs >= s) break;
      this.nextSpan++;
    }
    while (v.gates[this.nextGate]?.s <= s) this.miss(this.nextGate++);
  }
  miss(id) {
    this.missed++;
    this.combo = 0;
    this.events.push({ type: 'miss', id });
  }
  earn(type, value, gain, details) {
    const points = Math.round(value);
    const charge = clamp(this.charge + gain) - this.charge;
    this.score += points;
    this.charge += charge;
    this.events.push({ type, points, charge, ...details });
  }
  // One payout per completed roll. A precision pass with the wing near
  // vertical beats a plain roll; a crash before the end forfeits both.
  stunt(kind, knife, points) {
    if (points <= this.trick) return;
    this.trick = points;
    this.trickKind = kind;
    this.knife = knife;
  }
  reward(s, x, y, rolling) {
    const v = this.world,
      p = this.me;
    const ds = p.s - s;
    const edge = rolling && Math.abs(Math.sin(p.spin + p.bank)) > 0.78 && Math.abs(Math.sin(p.spin)) > 0.24;
    let gate = v.gates[this.nextGate];
    if (gate && gate.s <= p.s) {
      this.nextGate++;
      const t = clamp((gate.s - s) / ds);
      const gx = lerp(x, p.x, t),
        gy = lerp(y, p.y, t);
      let d = Math.hypot(gx - gate.x, gy - gate.y);
      if (gate.low && d > gate.r) {
        gate = gate.low;
        d = Math.hypot(gx - gate.x, gy - gate.y);
      }
      if (d <= gate.r && !p.grace) {
        this.passed++;
        this.combo++;
        this.bestCombo = Math.max(this.combo, this.bestCombo);
        const perfect = d <= gate.r * 0.34;
        if (perfect) this.perfect++;
        if (gate.bonus) this.bonuses++;
        this.skim = 0;
        const streak = Math.min(10, this.combo - 1);
        const points = (gate.bonus ? 480 : 180) + (perfect ? 135 : 0) + 30 * streak;
        this.earn('gate', points, (gate.bonus ? 0.23 : 0.13) + (perfect ? 0.07 : 0), {
          id: gate.id,
          bonus: gate.bonus,
          low: !!gate.alternate,
          combo: this.combo,
          perfect,
        });
        if (rolling) this.stunt('gate', edge && perfect, edge && perfect ? 480 : 210);
      } else this.miss(gate.id);
    }
    const span = v.spans[this.nextSpan];
    if (span && span.s + 0.5 * span.d + p.rs < p.s) {
      this.nextSpan++;
      if (!p.grace && p.y < span.y && Math.abs(p.x - span.x) < span.w * 0.5) {
        this.threads++;
        this.earn('thread', 110 + Math.min(this.combo, 4) * 18, 0.07, { id: span.id });
        if (rolling) this.stunt('thread', edge, edge ? 390 : 175);
      }
    }
    if (this.near < LOW && !p.grace) {
      this.proximity += ds;
      this.skim += ds;
      this.high = 0;
      const risk = clamp((LOW - this.near) / LOW);
      const wind = risk * risk;
      // Diving back in or threading gates refreshes the risk multiplier.
      // Hanging on the air cushion indefinitely earns diminishing returns.
      const fresh = 1 - 0.81 * smooth((this.skim - 54) / 98);
      const gain = Math.min(0.0013 * ds * (wind + 0.36) * fresh, 1 - this.charge);
      const amount = ds * (0.42 + 2.66 * wind) * fresh;
      this.charge += gain;
      this.lowCharge += gain;
      this.lowDist += ds;
      this.award += amount;
      const tick = Math.floor(this.award);
      this.lowPoints += tick;
      this.score += tick;
      this.award -= tick;
      if (this.lowDist >= 55) {
        this.events.push({ type: 'near', points: this.lowPoints, charge: this.lowCharge });
        this.lowDist = this.lowPoints = this.lowCharge = 0;
      }
      if (rolling && this.near < 9 && this.skim < 98) {
        if (edge && this.near < 4) this.edgeTime += DT;
        const knife = this.edgeTime >= 0.075;
        this.stunt('skim', knife, knife ? 300 : 90);
      }
    } else if ((this.high += ds) > 32) this.skim = 0;
    if (rolling && !this.rolling) {
      this.rolls++;
      if (this.trick) {
        if (this.knife) this.knives++;
        this.earn(this.knife ? 'knife' : 'trick', this.trick, this.knife ? 0.14 : 0.055, { kind: this.trickKind });
      }
    }
  }
  step(axis, pitch) {
    const p = this.me;
    if (this.done) {
      this.finishTime += DT;
      p.boost = 0;
      p.v = damp(p.v, 32, 1.45, DT);
      p.pitch = damp(p.pitch, 0.23, 3.8, DT);
      p.yaw = damp(p.yaw, 0, 2.3, DT);
      p.bank = damp(p.bank, 0, 4.5, DT);
      if (this.rolling > 0) this.rotate(DT);
      p.tuck = damp(p.tuck, 0, 5, DT);
      p.flare = damp(p.flare, 0.95, 5, DT);
      this.moveVector();
      p.s += p.vs * DT;
      p.x += p.vx * DT;
      p.y += p.vy * DT;
      p.y = Math.max(p.y, 3);
      p.clearance = p.y;
      return;
    }
    this.time += DT;
    if (this.recovering > 0) {
      this.recovering = Math.max(0, this.recovering - DT);
      if (!this.recovering) this.recover();
      return;
    }
    const { s, x, y } = p;
    const rolling = this.rolling > 0;
    this.fly(axis, pitch);
    p.x += p.vx * DT;
    p.s += p.vs * DT;
    p.y += p.vy * DT;
    p.grace = Math.max(0, p.grace - DT);
    p.boost = Math.max(0, p.boost - DT);
    p.rollWait = Math.max(0, p.rollWait - DT);
    this.brush = Math.max(0, this.brush - DT);
    const hit = this.contact(s, x, y);
    if (hit) return this.crash(hit);
    this.swoop(s, x, y, pitch);
    this.reward(s, x, y, rolling);
    if (p.s >= this.world.length) {
      this.done = true;
      this.time -= (DT * (p.s - this.world.length)) / (p.s - s);
      const bonus = Math.max(0, (this.world.length / 52 - this.time) * 44) + (this.crashes ? 0 : 800);
      this.earn('finish', bonus, 0, { time: this.time });
    }
  }
  update(dt, axis = 0, pitch = 0) {
    if (!this.started || !Number.isFinite(dt) || dt <= 0) return;
    this.clock += Math.min(0.25, dt);
    axis = Number.isFinite(axis) ? signed(axis) : 0;
    pitch = Number.isFinite(pitch) ? signed(pitch) : 0;
    this.axis = axis;
    this.pitch = pitch;
    while (this.clock >= DT - 1e-10) {
      this.step(axis, pitch);
      this.clock -= DT;
    }
  }
}
