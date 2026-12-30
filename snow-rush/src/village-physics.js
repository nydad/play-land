import { roofY } from './village.js';

// Every impulse and contact uses the same 120 Hz clock. In particular a
// phone that paints at 30 Hz gets exactly the same jump as a desktop.
const STEP = 1 / 120;
const GRAVITY = 30;
const RADIUS = 0.89;
const MAX = 29;
const STEP_UP = 0.045;
const CRUISE = 14;
const BOOST_COST = 0.35;
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const approach = (a, b, rate) => a + (b - a) * (1 - Math.exp(-rate * STEP));
const arc = (speed, drop) => (speed + Math.sqrt(speed * speed + 2 * GRAVITY * Math.max(0, drop))) / GRAVITY;
const delta = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
function near(p, post, radius) {
  return Math.abs(p.y - post.y) < 2.5 && (p.x - post.x) ** 2 + (p.z - post.z) ** 2 <= radius ** 2;
}

export class Journey {
  constructor(village) {
    this.village = village;
    this.me = {
      ...village.start,
      id: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      v: 0,
      pitch: 0,
      yaw: 0,
      roll: 0,
      air: 0,
      hang: 0,
      carve: 0,
      kickReady: false,
      land: 0,
      boost: 0,
      boostEase: 0,
      rushEase: 0,
      bump: 0,
      bumpSide: 0,
      trick: 0,
      tilt: 0,
      spin: 0,
      onRamp: 0,
      finish: Infinity,
      winner: false,
    };
    this.found = [false, false, false];
    this.time = this.finishTime = this.clock = 0;
    this.aiming = true;
    this.sling = { power: 0, direction: 0 };
    this.done = false;
    this.charge = 1;
    this.events = [];
    this.lastHit = -1;
    this.jumpBuffer = this.turn = 0;
    this.takeoff = null;
    this.flight = '';
    this.activeBoost = false;
    this.gx = this.gz = 0;
    this.aim();
  }
  popEvents() {
    const result = this.events;
    this.events = [];
    return result;
  }
  aim(power = 0, direction = 0) {
    if (!this.aiming) return;
    power = this.sling.power = clamp(power);
    direction = this.sling.direction = clamp(direction, -1, 1);
    const p = this.me,
      start = this.village.start;
    p.x = start.x - 1.1 * direction * power;
    p.z = start.z + 2.8 * power;
    p.y = this.village.surface(p.x, p.z);
    p.yaw = direction * 0.73;
    p.carve = direction * 0.3;
    this.tilt(true);
  }
  release(power = 0.76, direction = 0) {
    if (!this.aiming) return;
    this.aim(power, direction);
    this.aiming = false;
    const p = this.me,
      v = this.village;
    ({ power, direction } = this.sling);
    if (power <= 0.035) return;
    // Short pull = first house, full pull = the first lost chick. Neutral
    // flight is ballistic. Any stick input can peel off into the side alleys.
    const long = power >= 0.9;
    const post = v.friends[0];
    // Even a light touch clears the gutter between the starting houses.
    const reach = 0.8 + 0.2 * Math.min(1, power / 0.59);
    const first = v.houses[1];
    const span = long ? p.z - post.z : (p.z - first.z) * reach;
    const aim = long ? Math.atan2(post.x - p.x, span) : 0;
    p.yaw = direction * 0.73 + aim * (1 - Math.abs(direction));
    const speed = long ? 26.4 + 2 * power : 11.38 + 8.86 * power;
    const t = span / speed;
    const drop = long ? post.y - p.y : roofY(first, 0, p.z - span) - p.y;
    p.vx = speed * Math.sin(p.yaw);
    p.vz = -speed * Math.cos(p.yaw);
    p.v = speed;
    this.fly('sling', Math.max(0.4, (drop + 0.5 * GRAVITY * t * t) / t));
    this.events.push({ type: 'go', perfect: long });
  }
  inputJump() {
    if (this.aiming || this.done) return;
    this.jumpBuffer = 0.16;
  }
  inputBoost() {
    if (this.aiming || this.done || this.me.boost > 0) return;
    if (this.charge + 1e-6 < BOOST_COST) {
      this.events.push({ type: 'low' });
      return;
    }
    this.activeBoost = true;
  }
  fly(kind, speed) {
    const p = this.me;
    if (!p.air) this.takeoff = p.houseId;
    this.flight = kind;
    p.air = 0.0001;
    p.hang = arc(speed, p.y - this.village.ground(p.x, p.z));
    p.houseId = null;
    p.vy = speed;
    p.kickReady = true;
  }
  jump() {
    const p = this.me;
    // A button press just after leaving a lip is still a deliberate jump
    // from that roof, not the player's one mid-air kick.
    if (!p.air || ((this.flight === 'hop' || this.flight === 'drop') && p.air < 0.115)) {
      const street = p.houseId == null && !p.air;
      this.fly('jump', street ? 21.7 : 14.6);
      this.events.push({ type: 'jump' });
    } else if (p.kickReady) {
      // Preserve the upward part of a very early double tap. Otherwise
      // launch from the current point so a late kick can save a fall.
      p.vy = Math.min(25.8, Math.max(16.95, p.vy + 6.8));
      p.hang = p.air + arc(p.vy, p.y - this.village.ground(p.x, p.z));
      p.kickReady = false;
      this.flight = 'kick';
      this.turn = 0.46;
      this.events.push({ type: 'jump', kick: true });
    } else return;
    this.jumpBuffer = 0;
  }
  leave(h, directed) {
    const p = this.me;
    // Walk off a roof slowly to explore underneath it. At speed the lip
    // gives a small lift if another roof is within a single gap.
    if (directed && p.v > 7.1 && !(h.hutch && p.vz < 0)) {
      const scale = Math.min(p.v * 0.66, 10.4) / p.v;
      const tx = p.x + p.vx * scale,
        tz = p.z + p.vz * scale;
      const next = this.village.houseAt(tx, tz);
      if (next && next !== h) {
        const t = Math.max(0.45, scale);
        const rise = roofY(next, tx, tz) - p.y;
        let speed = clamp(0.5 * GRAVITY * t + rise / t, 0.4, 17.65);
        // Entering a taller neighbour from a very narrow gap requires
        // more lift than simply targeting the middle of its ridge.
        const sx = Math.abs(p.vx) < 0.001 ? 0 : (next.x - (Math.sign(p.vx) * next.w) / 2 - p.x) / p.vx;
        const sz = Math.abs(p.vz) < 0.001 ? 0 : (next.z - (Math.sign(p.vz) * next.d) / 2 - p.z) / p.vz;
        const entry = Math.max(sx, sz);
        const clearance = roofY(next, p.x + p.vx * entry, p.z + p.vz * entry) - p.y;
        if (entry > 0.04 && clearance > 0) {
          const riseTime = Math.max(0.07, entry - 0.016);
          const high = 0.5 * GRAVITY * riseTime + (clearance + 0.115) / riseTime;
          speed = Math.max(speed, Math.min(18.5, high));
          if (high > speed) {
            const conserve = Math.max(0.24, speed / high - 0.15);
            p.vx *= conserve;
            p.vz *= conserve;
          }
        }
        this.fly('hop', speed);
        this.events.push({ type: 'launch' });
        return;
      }
    }
    this.fly('drop', clamp(this.gx * p.vx + this.gz * p.vz, -4, 3));
  }
  land(h, y) {
    const p = this.me;
    const big = p.vy < -18.4;
    p.land = clamp(-p.vy / 20, 0.3, 1);
    p.y = y;
    p.houseId = h?.id ?? null;
    p.vy = p.air = p.hang = p.spin = this.turn = 0;
    p.kickReady = false;
    this.flight = '';
    this.events.push({ type: 'land', big });
    if (p.houseId !== this.takeoff) {
      const transfer = h && this.takeoff !== null;
      this.charge = Math.min(1, this.charge + (transfer ? 0.19 : 0.09));
      this.events.push({ type: h ? 'roof' : 'return', transfer: !!transfer });
    }
  }
  hit(nx, nz) {
    const p = this.me;
    const normal = -(p.vx * nx + p.vz * nz);
    if (normal <= 0) return;
    // Retain the tangent velocity so a glancing hit carves around a
    // wall rather than freezing the rider. Only strong bumps rebound.
    const speed = normal * (normal > 5 ? 1.16 : 1);
    p.vx += nx * speed;
    p.vz += nz * speed;
    if (normal > 4.8 && this.time - this.lastHit > 0.25) {
      this.lastHit = this.time;
      p.bump = Math.min(1, normal / 18);
      p.bumpSide = Math.sign(nx * Math.cos(p.yaw) + nz * Math.sin(p.yaw)) || 1;
      this.events.push({ type: 'bump', strength: p.bump, side: p.bumpSide });
    }
  }
  walls(oldX, oldY, oldZ) {
    const p = this.me;
    const { minX, maxX, minZ, maxZ } = this.village.bounds;
    if (p.x < minX + RADIUS) {
      p.x = minX + RADIUS;
      this.hit(1, 0);
    }
    if (p.x > maxX - RADIUS) {
      p.x = maxX - RADIUS;
      this.hit(-1, 0);
    }
    if (p.z < minZ + RADIUS) {
      p.z = minZ + RADIUS;
      this.hit(0, 1);
    }
    if (p.z > maxZ - RADIUS) {
      p.z = maxZ - RADIUS;
      this.hit(0, -1);
    }
    for (const h of this.village.houses) {
      if (h.id === p.houseId || Math.abs(p.z - h.z) >= h.d / 2 + RADIUS || Math.abs(p.x - h.x) >= h.w / 2 + RADIUS)
        continue;
      const left = h.x - h.w / 2,
        right = h.x + h.w / 2;
      const back = h.z - h.d / 2,
        front = h.z + h.d / 2;
      let x = clamp(p.x, left, right),
        z = clamp(p.z, back, front);
      const dx = p.x - x,
        dz = p.z - z,
        d = Math.hypot(dx, dz);
      if (d >= RADIUS) continue;
      let nx, nz;
      if (d > 1e-8) {
        // Rounded contact with either a flat facade or an outside corner.
        nx = dx / d;
        nz = dz / d;
      } else {
        // The centre crossed a wall this tick. Resolve *at entry*, not
        // against the full height at the end of a downhill jump. An eave
        // may pass under the bowl while its centre is still above it.
        const a = oldX < left ? (left - oldX) / (p.x - oldX) : oldX > right ? (right - oldX) / (p.x - oldX) : -1;
        const b = oldZ < back ? (back - oldZ) / (p.z - oldZ) : oldZ > front ? (front - oldZ) / (p.z - oldZ) : -1;
        const at = Math.max(a, b);
        if (at < 0 || at > 1 || !Number.isFinite(at)) continue;
        const ex = oldX + (p.x - oldX) * at,
          ez = oldZ + (p.z - oldZ) * at;
        if (oldY + (p.y - oldY) * at + STEP_UP >= roofY(h, ex, ez)) continue;
        nx = a >= b ? Math.sign(oldX - h.x) : 0;
        nz = b > a ? Math.sign(oldZ - h.z) : 0;
        if (nx) x = h.x + (nx * h.w) / 2;
        else z = h.z + (nz * h.d) / 2;
      }
      // Near the rim, ease out along the curved lower bowl instead of
      // teleporting sideways almost a metre on the first tick below it.
      const depth = p.air ? roofY(h, x, z) - p.y - STEP_UP : RADIUS;
      if (d >= depth && d > 1e-8) continue;
      let pad = clamp(depth, 0.002, RADIUS);
      if (p.air && p.vy < 0 && depth > d && depth + d < 2 * RADIUS) {
        // The inclined lower lip of the bowl can ride along a gable edge.
        // Resolve the penetration in both Y and the outward normal. Sharing
        // this correction avoids an abrupt side kick when falling fast.
        const lift = Math.min(0.18, (depth - d) * 0.5);
        p.y += lift;
        pad = clamp(depth - lift, 0.002, RADIUS);
      }
      p.x = x + nx * pad;
      p.z = z + nz * pad;
      this.hit(nx, nz);
    }
  }
  tilt(fresh = false) {
    const p = this.me;
    const h = this.village.houses[p.houseId];
    this.gx = this.gz = 0;
    if (h) {
      if (h.axis === 'x') this.gz = (clamp((h.z - p.z) * 1.85, -1, 1) * 2 * h.h) / h.d;
      else this.gx = (clamp((h.x - p.x) * 1.85, -1, 1) * 2 * h.h) / h.w;
    } else if (!p.air) {
      const v = this.village;
      this.gx = v.ground(p.x + 0.5, p.z) - v.ground(p.x - 0.5, p.z);
      this.gz = v.ground(p.x, p.z + 0.5) - v.ground(p.x, p.z - 0.5);
    }
    const sin = Math.sin(p.yaw),
      cos = Math.cos(p.yaw);
    const pitch = Math.atan(sin * this.gx - cos * this.gz);
    const roll = Math.atan(cos * this.gx + sin * this.gz);
    p.pitch = fresh ? pitch : approach(p.pitch, pitch, 21);
    p.roll = fresh ? roll : approach(p.roll, roll, 21);
  }
  steer(x, z, mag) {
    const p = this.me;
    const dash = this.activeBoost;
    if (dash) {
      this.activeBoost = false;
      this.charge = Math.max(0, this.charge - BOOST_COST);
      p.boost = 0.73;
      this.events.push({ type: 'boost' });
    }
    const thrust = p.boost > 0;
    if (mag > 0.05 || thrust) {
      let top = thrust ? 25 : CRUISE;
      if (thrust) {
        // A boost is a committed dash. A light touch sets its direction
        // without accidentally reducing it to the speed of a normal walk.
        if (mag <= 0.05) {
          x = Math.sin(p.yaw);
          z = -Math.cos(p.yaw);
        } else {
          x /= mag;
          z /= mag;
        }
        if (dash) {
          p.vx += x * 11;
          p.vz += z * 11;
        }
      }
      if (p.air) top = Math.max(top, p.v);
      const rate = p.air ? 4.7 : 7.1;
      p.vx = approach(p.vx, top * x, rate);
      p.vz = approach(p.vz, top * z, rate);
      const incline = Math.min(1, p.v / 4 + mag);
      p.vx -= this.gx * 26 * incline * STEP;
      p.vz -= this.gz * 26 * incline * STEP;
    } else if (!p.air) {
      const friction = p.v > 0.12 ? Math.exp(-(4.8 + p.v * 0.092) * STEP) : 0;
      p.vx *= friction;
      p.vz *= friction;
    } else if (this.flight !== 'sling') {
      // Coasting in air keeps some momentum but releasing the stick can
      // still shorten a jump to land on the smaller annexes.
      const glide = this.flight === 'hop' && p.air < 0.45 ? 0.998 : 0.967;
      p.vx *= glide;
      p.vz *= glide;
    }
    const speed = Math.hypot(p.vx, p.vz);
    if (speed > MAX) {
      p.vx *= MAX / speed;
      p.vz *= MAX / speed;
    }
    p.v = Math.min(speed, MAX);
    if (mag > 0.05) {
      const angle = Math.atan2(x, -z);
      const turn = delta(angle - p.yaw);
      p.yaw = delta(p.yaw + approach(0, turn, 11));
      p.carve = approach(p.carve, clamp(turn * 1.6, -1, 1), 9);
    } else p.carve = approach(p.carve, 0, 8);
  }
  collect() {
    const p = this.me;
    for (let i = 0; i < this.found.length; i++) {
      if (this.found[i] || !near(p, this.village.friends[i], 2.45)) continue;
      this.charge = 1;
      this.found[i] = true;
      this.events.push({ type: 'rescue', index: i });
    }
    if (this.found.every(Boolean) && !p.air && near(p, this.village.goal, 3.05)) {
      this.done = p.winner = true;
      p.finish = this.time;
      this.events.push({ type: 'finish' });
    }
  }
  step(x, z, mag) {
    const p = this.me;
    this.time += STEP;
    p.land *= 0.91;
    p.bump *= 0.93;
    p.boost = Math.max(0, p.boost - STEP);
    p.boostEase = approach(p.boostEase, p.boost > 0 ? 1 : 0, 9);
    if (this.done) {
      this.finishTime += STEP;
      p.v = p.vx = p.vz = p.boost = 0;
      p.carve = approach(p.carve, 0, 8);
      return;
    }
    if (this.jumpBuffer > 0) {
      this.jump();
      this.jumpBuffer = Math.max(0, this.jumpBuffer - STEP);
    }
    if (p.boost <= 0) this.charge = Math.min(1, this.charge + 0.078 * STEP);
    this.steer(x, z, mag);
    const v = this.village,
      oldHouse = v.houses[p.houseId];
    const oldX = p.x,
      oldY = p.y,
      oldZ = p.z;
    p.x += p.vx * STEP;
    p.z += p.vz * STEP;
    if (p.air) {
      p.air += STEP;
      p.y += p.vy * STEP - 0.5 * GRAVITY * STEP * STEP;
      p.vy -= GRAVITY * STEP;
    }
    this.walls(oldX, oldY, oldZ);
    p.v = Math.hypot(p.vx, p.vz);
    const h = v.houseAt(p.x, p.z);
    const floor = h ? roofY(h, p.x, p.z) : v.ground(p.x, p.z);
    if (p.air) {
      if (p.y <= floor) this.land(h, floor);
      if (p.air) p.hang = Math.max(p.hang, p.air);
    } else if (oldHouse && oldHouse !== h) {
      this.leave(oldHouse, mag > 0.07 || p.boost > 0);
    } else {
      p.houseId = h?.id ?? null;
      p.y = floor;
    }
    if (this.turn > 0) {
      this.turn = Math.max(0, this.turn - STEP);
      p.spin = (1 - this.turn / 0.46) * Math.PI * 2;
      if (!this.turn) p.spin = 0;
    }
    this.tilt();
    this.collect();
  }
  update(dt, dirX = 0, dirZ = 0) {
    if (this.aiming || !Number.isFinite(dt) || dt <= 0) return;
    const mag = Math.hypot(dirX, dirZ);
    const size = Math.max(1, mag);
    this.clock += Math.min(0.25, dt);
    while (this.clock >= STEP - 1e-10) {
      this.step(dirX / size, dirZ / size, Math.min(mag, 1));
      this.clock -= STEP;
    }
  }
}
