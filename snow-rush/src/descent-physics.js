// Distances are metres. The runner moves towards -Z (station s = -z).
// Side speed is measured relative to the curving street, while Y, VY and
// all collision queries are in world space. A jump keeps its actual height
// as the street drops away instead of following an invisible roller coaster.
const STEP = 1 / 120,
  G = 34,
  MAX = 53,
  COST = 0.35,
  TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const damper = (a, b, hz, dt) => a + (b - a) * (1 - Math.exp(-hz * dt));
const ease = (t) => t * t * (3 - 2 * t);
const between = (v, h, s, x) => Math.abs(x - v.deckX(h, s)) <= h.w * 0.5;
const spring = (h) => h?.kind === 'awning' || h?.kind === 'sail';
const height = (v, h, x, s) => (h ? v.deckY(h, x, s) : v.ground(x, -s));

export class Descent {
  constructor(world) {
    this.village = world;
    this.descent = true;
    this.me = {
      ...world.start,
      id: 0,
      s: 0,
      v: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      lateral: 0,
      pitch: 0,
      roll: 0,
      yaw: 0,
      carve: 0,
      kind: world.houses[world.start.houseId].kind,
      air: 0,
      hang: 0,
      land: 0,
      boost: 0,
      boostEase: 0,
      rush: false,
      rushEase: 0,
      bump: 0,
      bumpSide: 0,
      edge: 0,
      burst: 0,
      turn: 0,
      trick: 0,
      tilt: 0,
      spin: 0,
      kickReady: false,
      flight: '',
      takeoff: null,
      onRamp: 0,
      finish: Infinity,
      winner: false,
      spring: 0,
      drift: 0,
      grade: 0,
      cross: 0,
      manual: false,
    };
    this.time = this.finishTime = this.clock = this.warp = this.shake = 0;
    this.aiming = true;
    this.done = false;
    this.sling = { power: 0, direction: 0 };
    this.events = [];
    this.charge = 0.7;
    this.taken = new Uint8Array(world.pickups.length);
    this.visited = new Uint8Array(world.houses.length);
    this.visited[world.start.houseId] = 1;
    this.sparks = this.cranes = this.nextPickup = this.score = 0;
    this.combo = this.bestCombo = this.transfers = this.topSpeed = this.airTime = this.tricks = this.perfects = 0;
    this.groundTime = this.jumpBuffer = 0;
    this.prediction = null;
    this.estimate = {};
    this.probe = {};
    this.aim();
  }
  get progress() {
    return clamp(this.me.s / this.village.length);
  }
  get flight() {
    return this.me.flight;
  }
  popEvents() {
    const queue = this.events;
    this.events = [];
    return queue;
  }
  aim(power = 0, direction = 0) {
    if (!this.aiming) return;
    const v = this.village,
      p = this.me;
    // A held or fully drawn sling is sampled by both touch and render
    // events. Reuse the same arc while the band is still.
    if (this.prediction && power === this.sling.power && direction === this.sling.direction) return;
    power = this.sling.power = clamp(power);
    direction = this.sling.direction = clamp(direction, -1, 1);
    p.s = -3.6 * power;
    p.z = -p.s;
    p.x = v.start.x - 1.12 * power * direction;
    p.y = v.surface(p.x, p.z);
    p.yaw = direction * 0.55;
    p.carve = 0.31 * direction;
    this.tilt(p, STEP, true);
    this.prediction = power > 0.035 ? this.forecast(0, 0) : null;
  }
  propel(p) {
    const { power, direction } = this.sling,
      v = this.village;
    p.v = 19 + 16.4 * power;
    p.vz = -p.v;
    // A diagonal pull can reach either the low terrace or the spring
    // canopy. The three launch arcs blend continuously as the band turns.
    const reach = 26.5 + power * 13.5;
    const t = (reach - p.s) / p.v;
    const drop = v.surface(v.center(reach), -reach) - p.y;
    let vx = direction * (11.5 + power * 5.4),
      vy = G * t * 0.5 + drop / t;
    const blend = ease(clamp((Math.abs(direction) - 0.51) / 0.44));
    if (blend) {
      const h = v.near(0).find((h) => h.a > 0 && h.a < 23 && v.deckX(h, h.a) * direction > 0);
      if (h) {
        const target = h.a + (h.b - h.a) * (0.57 + 0.14 * power);
        const x = v.deckX(h, target),
          span = (target - p.s) / p.v;
        const time = (target - p.s) / damper(p.v, 31.5, 0.14, span);
        const drift = -Math.expm1(-0.28 * time) / 0.28;
        vx += ((x - p.x) / drift - vx) * blend;
        vy += (G * time * 0.5 + (v.deckY(h, x, target) - p.y) / time - vy) * blend;
      }
    }
    p.vx = p.lateral = vx;
    p.yaw = Math.atan2(vx, p.v);
    this.fly(p, 'sling', vy);
  }
  release(power = 0.76, direction = 0) {
    if (!this.aiming) return;
    this.aim(power, direction);
    this.aiming = false;
    this.propel(this.me);
    this.topSpeed = this.me.v;
    this.warp = this.sling.power * 0.95;
    this.events.push({ type: 'go', perfect: this.sling.power >= 0.9 });
    this.prediction = this.forecast(0, 0);
  }
  inputJump() {
    if (!this.aiming && !this.done) this.jumpBuffer = 0.14;
  }
  inputBoost() {
    if (this.done || this.aiming || this.me.boost > 0) return;
    if (this.charge + 1e-6 < COST) {
      this.events.push({ type: 'low' });
      return;
    }
    this.charge = Math.max(0, this.charge - COST);
    const p = this.me;
    p.rush = this.combo >= 4;
    p.boost = p.rush ? 1.42 : 1.14;
    p.v = Math.min(MAX, p.v + (p.rush ? 8.6 : 6.6));
    this.warp = 1;
    this.prediction = null;
    this.events.push({ type: 'boost', rush: p.rush });
  }
  fly(p, kind, vy) {
    if (!p.air) {
      p.takeoff = p.houseId;
      p.air = 0.0001;
      p.kickReady = true;
      p.manual = false;
    }
    if (p === this.me) this.prediction = null;
    p.flight = kind;
    p.kind = 'air';
    p.houseId = null;
    p.spring = 0;
    p.vy = vy;
    const rel = vy + p.v * this.village.grade;
    const drop = Math.max(0, p.y - this.village.ground(p.x, -p.s));
    p.hang = p.air + (rel + Math.sqrt(rel * rel + 2 * G * drop)) / G;
  }
  jump() {
    const p = this.me;
    if (!p.air || ((p.flight === 'hop' || p.flight === 'drop') && p.air < 0.115)) {
      const launch = p.kind === 'street' ? 19.4 : spring(this.village.houses[p.houseId]) ? 20.1 : 14.4;
      this.fly(p, 'jump', launch + clamp(p.grade * p.v, -10.5, 4));
      p.manual = true;
      this.events.push({ type: 'jump' });
    } else if (p.kickReady) {
      const up = clamp(Math.max(15.55 - p.v * this.village.grade, p.vy + 5.2), 7.5, 19.2);
      this.fly(p, 'kick', up);
      p.kickReady = false;
      p.manual = true;
      p.trick = Math.abs(p.lateral) > 7 ? 3 : 1;
      p.turn = 0.51;
      p.sign = p.lateral < -0.5 ? -1 : 1;
      this.events.push({ type: 'jump', kick: true }, { type: 'trick', trick: p.trick });
    } else return;
    this.jumpBuffer = 0;
  }
  tilt(p, dt, instant = false) {
    const v = this.village,
      h = v.houses[p.houseId],
      s = p.s;
    if (!p.air) {
      // Sample only the current support, never the road below its lip.
      const a = h ? Math.max(h.a, s - 0.28) : s - 0.28,
        b = h ? Math.min(h.b, s + 0.28) : s + 0.28;
      const off = p.x - v.center(s);
      p.grade = (height(v, h, v.center(b) + off, b) - height(v, h, v.center(a) + off, a)) / (b - a);
      p.cross = (height(v, h, p.x + 0.31, s) - height(v, h, p.x - 0.31, s)) / 0.62;
    }
    const pitch = p.air ? -0.04 : Math.atan(p.grade + (p.cross * p.lateral) / Math.max(1, p.v));
    const roll = p.air ? 0 : Math.atan(p.cross);
    p.pitch = instant ? pitch : damper(p.pitch, pitch, p.air ? 6 : 21, dt);
    p.roll = instant ? roll : damper(p.roll, roll, p.air ? 7 : 18, dt);
  }
  // Start the leap before a tall facade, just as the street approaches
  // its base. Look only along the current line. The stick always has the
  // final say in which opening to take, including after takeoff.
  ahead(p, distance) {
    const v = this.village,
      s = p.s,
      off = p.x - v.center(s);
    for (const h of v.near(s)) {
      const d = h.a - s;
      if (d < 0.01 || d > distance) continue;
      const x = v.center(h.a) + off + (p.lateral * d) / p.v;
      if (Math.abs(x - v.deckX(h, h.a)) <= h.w * 0.5 + 0.4) return h;
    }
    return null;
  }
  vault(p, h, dt, depth) {
    const v = this.village;
    const t = (h.a - p.s) / p.v;
    const x = v.center(h.a) + p.x - v.center(p.s) + p.lateral * t;
    const front = v.deckY(h, x, h.a);
    const rise = front - p.y + 0.28;
    const needed = rise / t + 0.5 * (G + 12 * Math.max(0, depth)) * t;
    if (p.air) {
      if (t > 0.415 || needed <= p.vy) return;
      if (p.vy < 0) {
        const under = v.houseAt(p.x, -p.s);
        if (under) {
          const span = Math.min(0.22, (under.b - p.s) / p.v),
            u = p.s + p.v * span;
          const cx = v.center(u) + p.x - v.center(p.s) + p.lateral * span;
          if (between(v, under, u, cx) && p.y + (p.vy - 0.5 * G * span) * span < v.deckY(under, cx, u)) return;
        }
      }
      // Redirect only the vertical component on a short transfer. Spread
      // the assist over the approach so the nose glides over the lip.
      const lift = (needed - p.vy) * Math.min(1, (dt * 2.8) / t);
      p.vy = Math.min(28, p.vy + Math.min(285 * dt, lift));
    } else {
      if (h.a - p.s > p.v * 0.49 || rise - p.grade * (h.a - p.s) < 0.48) return;
      const lift = Math.max(needed, 10.8 - p.v * v.grade);
      this.fly(p, 'vault', Math.min(lift + 1.25, 28));
      if (p === this.me) this.events.push({ type: 'launch', kind: 'vault' });
    }
    // If the player turns towards a much taller building at the last
    // moment, bank up its face. Keep moving along Z during the climb.
    if (rise > 0.36 && t < 0.36) {
      // Time to clear the edge under capped lift acceleration, then
      // constant climbing speed if the cap is reached.
      const accel = 240,
        clearance = rise - 0.18;
      const speed = Math.min(28, Math.sqrt(p.vy * p.vy + 2 * accel * clearance));
      const rampHeight = (speed * speed - p.vy * p.vy) / (2 * accel);
      const climb = (speed - p.vy) / accel + (clearance - rampHeight) / speed;
      if (climb > t) p.bank = clamp(t / climb, 0.08, 1);
    }
  }
  leave(p, h) {
    const ramp = h.kind === 'ramp';
    let vy = p.grade * p.v + p.cross * p.lateral;
    const end = p.s >= h.b;
    if (end && ramp) vy = Math.max(9, 17.3 - p.v * this.village.grade);
    else if (end) {
      const next = this.ahead(p, Math.min(26, p.v * 0.7));
      if (next) {
        const v = this.village;
        const span = Math.min(next.a - p.s + Math.min((next.b - next.a) * 0.43, 12.5), p.v * 0.82);
        const t = span / p.v,
          x = v.center(p.s + span) + p.x - v.center(p.s) + p.lateral * t;
        const y = v.deckY(next, x, p.s + span);
        vy = clamp(0.5 * G * t + (y - p.y) / t, vy, 12);
      } else vy += 2.65;
    }
    const kind = end ? (ramp ? 'ramp' : 'hop') : 'drop';
    this.fly(p, kind, clamp(vy, -13.2, 16.5));
    if (ramp && end) {
      p.v = Math.min(MAX, p.v + 1.5);
      if (p === this.me) this.events.push({ type: 'launch', kind: 'ramp' });
    }
  }
  springboard(p) {
    const v = this.village;
    this.fly(p, 'bounce', Math.max(9.1, 18.25 - p.v * v.grade));
    p.v = Math.min(MAX, p.v + 1.8);
    if (p === this.me) {
      this.warp = Math.max(this.warp, 0.38);
      this.events.push({ type: 'launch', kind: 'bounce' });
    }
  }
  steer(p, dt, axis, depth) {
    const v = this.village,
      off = p.x - v.center(p.s);
    const boost = p.boost > 0;
    const bias = clamp(depth, -1, 1),
      steer = clamp(axis, -1, 1);
    const aero = boost ? (p.rush ? 19 : 15) : 0;
    const base = p.air ? 31.5 : p.houseId == null ? 28.7 : 32;
    const desired = base + aero + (p.burst > 0 ? 3 : 0) - bias * (bias < 0 ? 4 : 8) - Math.abs(steer) * 1.21;
    const drive = boost ? 2.6 : p.air ? 0.28 : p.v < desired ? 1.16 : 0.76;
    const gravity = p.air ? 0 : clamp(-p.grade - v.grade, -0.36, 0.25) * 26;
    p.v = clamp(damper(p.v, desired, drive, dt) + gravity * dt, 16, MAX);
    const lateral = steer * (11.3 + p.v * 0.172) * (1 - 0.17 * Math.max(0, bias));
    p.drift = Math.abs(steer) > 0.035 ? 0 : p.drift + dt;
    const coasting = p.flight === 'sling' && Math.abs(steer) < 0.02;
    const drift = coasting ? 0 : clamp((p.drift - 0.32) * 2);
    const settle = clamp(-off * 0.94, -8, 8) * drift;
    // A short, gentle bank returns the bowl to the centre of the street
    // after a missed branch. No attraction to a particular building.
    const side = lateral + settle - (p.air ? 0 : clamp(p.cross * 3.1, -1.45, 1.45));
    const rate = p.air ? (coasting ? 0.28 : 6.05) : 9.8;
    p.lateral = damper(p.lateral, side, rate, dt);
  }
  hit(p, side, speed) {
    if (p.edge > 0 || speed < 4.1) return;
    p.edge = 0.46;
    p.bump = clamp(speed / 18);
    p.bumpSide = side;
    p.v = Math.max(16, p.v * (1 - 0.064 * p.bump));
    if (p === this.me) {
      this.shake = p.bump * 0.26;
      this.events.push({ type: 'bump', side, strength: p.bump });
    }
  }
  sideContact(p, side, distance, speed) {
    p.x += side * distance;
    this.hit(p, side, -speed * side);
    if (side * speed < 0) p.lateral -= 1.18 * speed;
  }
  // A grounded approach can always continue around an eave. On a jump
  // the rounded bottom of the bowl may just clear it. Narrow arches use
  // a smaller contact margin than the wider boulevard boundaries.
  walls(p, x0, s0, y0) {
    const v = this.village,
      s = p.s;
    const center = v.center(s),
      edge = v.width(s) - 0.82;
    if (p.x > center + edge) this.sideContact(p, -1, p.x - center - edge, p.lateral);
    if (p.x < center - edge) this.sideContact(p, 1, center - edge - p.x, p.lateral);
    for (const h of v.near(s)) {
      if (h.id === p.houseId || s < h.a || s > h.b) continue;
      const c = v.deckX(h, s),
        half = h.w * 0.5;
      if (Math.abs(p.x - c) > half + 0.64) continue;
      const side = p.x < c ? -1 : 1;
      const gap = side * (p.x - c) - half;
      const top = v.deckY(h, clamp(p.x, c - half, c + half), s);
      const below = top - p.y;
      if (below < 0.045) continue;
      const previous = x0 - v.deckX(h, s0);
      if (Math.abs(previous) < half && s0 >= h.a) continue;
      if (s0 < h.a && gap < 0) {
        // When a very late turn meets the front below the roof, slow
        // forward travel only as much as needed to bank up the face.
        if (below < 0.27) continue;
        if (gap < -0.21) {
          if (!p.air) this.fly(p, 'vault', 18);
          p.vy = Math.max(21, p.vy);
          p.s = s0 + 0.3 * (h.a - s0);
          p.z = -p.s;
          p.x = x0 + v.center(p.s) - v.center(s0);
          p.y = Math.max(p.y, y0);
          p.v = Math.max(16, p.v * 0.987);
          return;
        }
      }
      const margin = clamp(below - 0.045, 0, 0.35);
      if (gap < margin) {
        const speed = p.lateral - ((v.deckX(h, s) - v.deckX(h, s0) - center + v.center(s0)) / (s - s0)) * p.v;
        this.sideContact(p, side, Math.min(margin - gap, Math.max(0.04, 0.18 - gap)), speed);
      }
    }
  }
  land(p, h, y) {
    const v = this.village;
    const big = p.vy < -18.3;
    const trick = p.trick && p.turn <= 0 ? p.trick : 0;
    const unique = h && !this.visited[h.id];
    const precision = !!(unique && p.manual && Math.abs(p.x - v.deckX(h, p.s)) < h.w * 0.245);
    const transfer = !!(unique && p.takeoff != null);
    const air = p.air;
    p.land = clamp(-p.vy / 18, 0.24, 1);
    p.y = y;
    p.kind = h ? h.kind : 'street';
    p.houseId = h?.id ?? null;
    p.vy = p.air = p.hang = p.spin = p.tilt = p.turn = p.trick = 0;
    p.manual = p.kickReady = false;
    p.flight = '';
    p.spring = spring(h) ? 0.085 : 0;
    if (p !== this.me) return;
    this.prediction = null;
    if (unique) {
      this.visited[h.id] = 1;
      this.transfers++;
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const points = 80 + 10 * Math.min(9, this.combo - 1) + (precision ? 230 : 0);
      this.score += points;
      if (precision) this.perfects++;
      const charge = 0.045 + (precision ? 0.092 : 0);
      this.charge = clamp(this.charge + charge);
      p.v = Math.min(MAX, p.v + (precision ? 3.6 : transfer ? 0.96 : 0.66));
      if (precision) {
        this.warp = 0.68;
        p.burst = 0.68;
      }
      this.events.push({
        type: 'roof',
        kind: h.kind,
        id: h.id,
        transfer,
        combo: this.combo,
        perfect: precision,
        points,
        charge,
      });
    } else if (!h && p.takeoff != null) this.events.push({ type: 'return' });
    const trickPoints = trick ? 180 : 0;
    if (trick) {
      this.tricks++;
      this.score += trickPoints;
      this.charge = clamp(this.charge + 0.067);
      p.v = Math.min(MAX, p.v + 1.7);
      p.burst = 0.46;
    }
    if (air > 0) this.events.push({ type: 'land', big, trick, perfect: precision, points: trickPoints });
  }
  advance(p, dt, axis, depth) {
    const v = this.village;
    p.boost = Math.max(0, p.boost - dt);
    p.burst = Math.max(0, p.burst - dt);
    p.edge = Math.max(0, p.edge - dt);
    if (!p.boost) p.rush = false;
    if (p.spring > 0) {
      p.spring = Math.max(0, p.spring - dt);
      if (!p.spring) this.springboard(p);
    }
    p.bank = 1;
    if (!p.spring && !this.done) {
      const h = this.ahead(p, Math.min(26, p.v * 0.5));
      if (h) this.vault(p, h, dt, depth);
    }
    this.steer(p, dt, axis, depth);
    const s0 = p.s,
      x0 = p.x,
      y0 = p.y,
      off = p.x - v.center(s0);
    const old = v.houses[p.houseId];
    p.s += p.v * dt * p.bank;
    p.z = -p.s;
    p.x = v.center(p.s) + off + p.lateral * dt;
    if (p.air) {
      p.air += dt;
      const g = G + Math.max(0, depth) * 12;
      p.y += dt * (p.vy - 0.5 * g * dt);
      p.vy -= g * dt;
      p.hang = Math.max(p.hang, p.air);
      if (p === this.me) this.airTime += dt;
    }
    this.walls(p, x0, s0, y0);
    const h = v.houseAt(p.x, p.z),
      floor = height(v, h, p.x, p.s);
    if (p.air) {
      if (p.y <= floor) this.land(p, h, floor);
    } else if (h === old || (!h && !old)) {
      p.y = floor;
    } else if (p.y - floor > 0.22 && old) {
      this.leave(p, old);
    } else {
      p.takeoff = old?.id ?? null;
      this.land(p, h, floor);
    }
    p.vx = (p.x - x0) / dt;
    p.vz = -(p.s - s0) / dt;
    p.yaw = Math.atan2(p.vx, -p.vz);
  }
  collect(s0, x0, y0) {
    const p = this.me,
      v = this.village;
    while (this.nextPickup < v.pickups.length) {
      const q = v.pickups[this.nextPickup];
      if (q.s > p.s) break;
      this.nextPickup++;
      if (s0 > q.s) continue;
      const t = clamp((q.s - s0) / Math.max(0.0001, p.s - s0));
      const dx = x0 + (p.x - x0) * t - q.x,
        dy = y0 + (p.y - y0) * t + 1.04 - q.y;
      const crane = q.kind === 'crane';
      if (Math.abs(dx) > (crane ? 2.55 : 1.92) || Math.abs(dy) > (crane ? 2.48 : 1.94)) continue;
      this.taken[q.id] = 1;
      const points = crane ? 750 : 25;
      this.score += points;
      if (crane) {
        this.cranes |= 1 << q.index;
      } else {
        this.sparks++;
      }
      this.charge = clamp(this.charge + (crane ? 0.18 : 0.027));
      this.events.push({ type: q.kind, index: q.index, id: q.id, combo: this.combo, points });
    }
  }
  rotate(p) {
    if (p.turn > 0) {
      p.turn = Math.max(0, p.turn - STEP);
      const turn = ease(clamp(1 - p.turn / 0.51));
      p.spin = turn * TAU * p.sign;
      p.tilt = p.trick === 3 ? Math.sin(turn * Math.PI) * 0.98 * p.sign : 0;
    }
  }
  step(axis, depth) {
    const p = this.me;
    p.land *= 0.905;
    p.bump *= 0.918;
    this.shake *= 0.939;
    this.warp *= 0.972;
    p.boostEase = damper(p.boostEase, p.boost || p.burst ? 1 : 0, 8, STEP);
    p.rushEase = damper(p.rushEase, p.rush ? 1 : 0, 6, STEP);
    if (this.done) {
      this.finishTime += STEP;
      p.boost = p.burst = 0;
      p.rush = false;
      const oldX = p.x;
      p.s += p.v * STEP;
      p.vz = -p.v;
      p.v *= 0.977;
      p.x = damper(p.x, this.village.center(p.s), 2.4, STEP);
      p.z = -p.s;
      p.vx = (p.x - oldX) / STEP;
      p.lateral *= 0.96;
      p.yaw = damper(p.yaw, this.village.heading(p.s), 4, STEP);
      this.rotate(p);
      if (p.air) {
        p.air += STEP;
        p.y += p.vy * STEP - G * STEP * STEP * 0.5;
        p.vy -= G * STEP;
      }
      const y = this.village.ground(p.x, p.z);
      if (!p.air || p.y <= y) {
        p.y = y;
        p.vy = p.air = p.hang = p.spin = p.tilt = p.turn = p.trick = 0;
        p.manual = p.kickReady = false;
        p.flight = '';
        p.kind = 'street';
        p.houseId = null;
      }
      p.carve *= 0.95;
      this.tilt(p, STEP);
      return;
    }
    this.time += STEP;
    if (this.jumpBuffer > 0) {
      this.jump();
      this.jumpBuffer = Math.max(0, this.jumpBuffer - STEP);
    }
    const s0 = p.s,
      x0 = p.x,
      y0 = p.y;
    this.advance(p, STEP, axis, depth);
    this.tilt(p, STEP);
    p.carve = damper(p.carve, clamp(p.lateral / 16, -1, 1), 10, STEP);
    this.rotate(p);
    if (!p.boost) this.charge = clamp(this.charge + 0.026 * STEP);
    if (p.houseId != null) this.groundTime = 0;
    else if (!p.air) {
      this.groundTime += STEP;
      if (this.groundTime > 0.28) this.combo = 0;
    }
    this.collect(s0, x0, y0);
    this.topSpeed = Math.max(this.topSpeed, p.v);
    if (p.s >= this.village.length) {
      this.time -= (STEP * (p.s - this.village.length)) / (p.s - s0);
      this.done = true;
      p.finish = this.time;
      p.winner = true;
      this.events.push({ type: 'finish', time: this.time });
    }
  }
  // Run the same airborne forces and contact solver ahead on a scratch
  // copy. No events, score, collectibles or timers on the real run change.
  forecast(axis, depth) {
    const p = Object.assign(this.probe, this.me);
    if (this.aiming) this.propel(p);
    this.forecastAxis = axis;
    this.forecastDepth = depth;
    for (let i = 1; i <= 480; i++) {
      this.advance(p, STEP, axis, depth);
      if (!p.air) {
        const q = this.estimate;
        q.x = p.x;
        q.y = p.y;
        q.z = p.z;
        q.s = p.s;
        q.houseId = p.houseId;
        q.kind = p.kind;
        q.t = i * STEP;
        this.touchdown = this.time + q.t;
        return q;
      }
    }
    return null;
  }
  update(dt, axis = 0, depth = 0) {
    if (this.aiming || !(dt > 0) || !Number.isFinite(dt)) return;
    this.clock += Math.min(0.25, dt);
    axis = Number.isFinite(axis) ? clamp(axis, -1, 1) : 0;
    depth = Number.isFinite(depth) ? clamp(depth, -1, 1) : 0;
    while (this.clock >= STEP - 1e-10) {
      this.step(axis, depth);
      this.clock -= STEP;
    }
    // With unchanged controls the simulated trajectory is exact. Reuse it
    // across frames until the next stick change, jump, boost or touchdown.
    if (!this.me.air || this.done) this.prediction = null;
    else if (!this.prediction || axis !== this.forecastAxis || depth !== this.forecastDepth)
      this.prediction = this.forecast(axis, depth);
    else this.prediction.t = this.touchdown - this.time;
  }
}
