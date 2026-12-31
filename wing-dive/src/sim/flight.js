// SI world coordinates. North = -z, altitude = +y, yaw positive to the right.
// Input axes [-1,1]: x banks right; positive y pulls up, negative y dives.
// Terminal poses persist until a new flight or an explicit checkpoint restore.
import { clamp, lerp, smooth } from '../math.js';
import { STEP, TRIM_AOA, air, accelerate } from './aero.js';
import { axes, foldWing } from '../flight/spatial.js';
import { initProximity, sampleProximity } from './proximity.js';
import { crossSpan } from './vaults.js';
import { canopyAt } from './aviator-canopy-frame.js';

const AUTO_HEIGHT = 170;
const EXIT_TIME = 0.85;
const NONE = Object.freeze([]);
const poseFields = [
  'x',
  'y',
  'z',
  'yaw',
  'pitch',
  'bank',
  'airPath',
  'path',
  'rollRate',
  'g',
  'v',
  'tuck',
  'flare',
  'brake',
  'opening',
  'time',
  'phaseTime',
];

// DEM cells are split along u + v = 1. X, northing (-z), and their
// sum are therefore the three families of triangle boundaries.
function nextEdge(origin, delta, t, step) {
  if (Math.abs(delta) < 1e-10) return 1;
  const position = (origin + delta * t) / step;
  const edge = delta > 0 ? Math.floor(position) + 1 : Math.ceil(position) - 1;
  return Math.max(t, (edge * step - origin) / delta);
}

// Between two consecutive triangle edges the height field is affine. Even
// if both endpoints clear a sharp ridge, the edge itself may be a collision.
// Water is a second plane, so the same interval test covers the shoreline.
function surfaceHit(w, ax, ay, az, x, y, z, endHeight) {
  const dx = x - ax,
    dy = y - ay,
    dz = z - az;
  let lo = 0,
    hi = 1;
  if (w.relief) {
    while (lo < 1) {
      const t = lo + 1e-7;
      const step = w.relief.tile(ax + dx * t, -az - dz * t).step;
      hi = Math.min(1, nextEdge(ax, dx, t, step), nextEdge(az, dz, t, step), nextEdge(ax - az, dx - dz, t, step));
      const elevation = hi === 1 ? endHeight : w.height(ax + dx * hi, az + dz * hi);
      if (ay + dy * hi <= elevation) break;
      if (hi >= 1) return 2;
      lo = hi;
    }
  } else {
    // Analytic scenes supply only a continuous height function. Each 120 Hz
    // segment is short enough to refine by bisection after a midpoint probe.
    if (0.5 * (ay + y) <= w.height(0.5 * (ax + x), 0.5 * (az + z))) hi = 0.5;
    else if (y <= endHeight) lo = 0.5;
    else return 2;
  }
  for (let i = 0; i < 11; i++) {
    const m = (lo + hi) * 0.5;
    if (ay + dy * m <= w.height(ax + dx * m, az + dz * m)) hi = m;
    else lo = m;
  }
  return hi;
}

function onWater(world, x, z) {
  if (world.wet) return world.wet(x, z);
  if (!Number.isFinite(world.water)) return false;
  return world.ground ? world.ground(x, z) < world.water : world.height(x, z) <= world.water;
}

export class Flight {
  constructor(world, options = {}) {
    this.world = world;
    this.autoDeploy = options.autoDeploy !== false;
    this.assist = options.assist !== false;
    const exit = world.exit;
    this.x = exit.x;
    this.y = exit.y + 1;
    this.z = exit.z;
    this.yaw = exit.yaw || 0;
    this.pitch = this.bank = this.path = this.airPath = this.rollRate = 0;
    this.airForward = this.slip = 0;
    this.airYaw = this.yaw;
    this.vx = this.vy = this.vz = this.v = this.vertical = this.horizontal = this.glide = 0;
    this.ax = this.ay = this.az = this.ux = this.uy = this.uz = 0;
    this.wind = { x: 0, y: 0, z: 0 };
    this.phase = 'ready';
    this.phaseTime = this.time = this.airTime = this.distance = this.heightLoss = this.maxSpeed = 0;
    this.clearance = 1;
    this.minClearance = Infinity;
    this.tuck = this.flare = this.opening = this.brake = this.separation = this.pressure = 0;
    this.aoa = TRIM_AOA;
    this.suitLift = this.suitDrag = 0;
    this.stalled = false;
    this.g = 1;
    this.landing = this.impact = null;
    this._events = [];
    this._fraction = 0;
    this._previousPose = {};
    this._visiblePose = Object.create(this);
    this._solid = {};
    this._hit = {};
    this._points = Array.from({ length: 12 }, () => ({ active: false, x: 0, y: 0, z: 0, r: 0 }));
    this._canopyPoint = {};
    this._basis = {};
    this._wing = {};
    this.passMask = this._entered = this.passes = this.bestPass = this.passSpeed = this.passTime = 0;
    initProximity(this);
  }

  popEvents() {
    if (!this._events.length) return NONE;
    const out = this._events;
    this._events = [];
    return out;
  }

  _event(type, data) {
    this._events.push({ type, time: this.time, ...data });
  }

  _phase(phase) {
    this.phase = phase;
    this.phaseTime = 0;
  }

  start() {
    if (this.phase !== 'ready') return false;
    this._phase('exit');
    this.vx = Math.sin(this.yaw) * 5.4;
    this.vz = -Math.cos(this.yaw) * 5.4;
    this.vy = 0.52;
    this._sample();
    this._event('exit');
    return true;
  }

  deploy(auto = false) {
    if (this.phase !== 'flight') return false;
    this._phase('opening');
    if (!Number.isFinite(this.minClearance)) this.minClearance = this.clearance;
    this.tuck = this.flare = 0;
    this.stalled = false;
    this._event('deploy', { auto, altitude: this.clearance, speed: this.v });
    return true;
  }

  update(dt, x = 0, y = 0, afterTick = null) {
    if (!(dt > 0) || !Number.isFinite(dt) || this.phase === 'ready') return;
    if (this.landing || this.impact) {
      this.phaseTime += dt;
      return;
    }
    // Accumulate fractional steps, including on displays faster than 120 Hz.
    // A tiny tolerance avoids dropped ticks at frame boundaries.
    const elapsed = this._fraction + dt / STEP;
    const count = Math.floor(elapsed + 1e-10);
    this._fraction = elapsed - count;
    x = clamp(x, -1, 1);
    y = clamp(y, -1, 1);
    for (let tick = 0; tick < count; tick++) {
      if (tick === count - 1) {
        const prev = this._previousPose;
        prev.phase = this.phase;
        for (const key of poseFields) prev[key] = this[key];
      }
      this._step(x, y);
      // A short challenge can end between display frames. Score each
      // committed physics tick and stop on the first terminal sample.
      if (afterTick && afterTick(this)) {
        this._fraction = 0;
        this._previousPose.phase = null;
        break;
      }
      if (this.landing || this.impact) {
        this.phaseTime += (elapsed - tick - 1) * STEP;
        this._fraction = 0;
        break;
      }
    }
  }

  // Cameras and the rig share the same sub-tick pose on 60, 90, 120 and
  // variable refresh displays. Never extrapolate through an unseen contact.
  // Instruments, sweep probes and flight logs read the committed state.
  display(alpha = this._fraction) {
    const prev = this._previousPose;
    if (prev.phase !== this.phase || this.impact || this.landing) return this;
    const out = this._visiblePose;
    const t = clamp(alpha);
    for (const key of poseFields) out[key] = lerp(prev[key], this[key], t);
    out.clearance = out.y - this.world.height(out.x, out.z);
    return out;
  }

  _sample() {
    this.world.wind?.(this.x, this.y, this.z, this.time, this.wind);
    air(this);
    this.horizontal = Math.sqrt(this.vx * this.vx + this.vz * this.vz);
    this.vertical = -this.vy;
    this.path = Math.atan2(this.vy, this.horizontal);
    this.glide = this.vertical > 0 ? this.horizontal / this.vertical : 0;
    this.maxSpeed = Math.max(this.maxSpeed, this.v);
    this.heightLoss = this.world.exit.y + 1 - this.y;
  }

  _auto() {
    const w = this.world,
      lz = w.lz;
    if (!this.autoDeploy || !lz || this.y > lz.y + AUTO_HEIGHT + 24 || this.clearance > AUTO_HEIGHT || this.vy >= 0)
      return false;
    // Only arm over the low, locally level valley floor. The launch cliff and
    // sloping high terrain never trigger a proximity-based emergency opening.
    const ground = this.y - this.clearance;
    if (Math.abs(ground - lz.y) > 26 || onWater(w, this.x, this.z)) return false;
    const { x, z } = this;
    // Exiting a low arch trades some of the remaining gliding range for
    // speed. Delay the auto pull on a shallow, unobstructed final towards
    // the LZ if the neutral canopy would fall short. No course correction.
    const h = this.y - lz.y;
    if (this.passes && h > 88 && this.clearance > 88 && this.vertical < 22 && Math.abs(this.bank) < 0.25) {
      const dx = lz.x - x,
        dz = lz.z - z,
        forward = (dx * this.vx + dz * this.vz) / Math.max(this.horizontal, 1);
      const side = Math.abs(dx * this.vz - dz * this.vx) / Math.max(this.horizontal, 1);
      if (
        side < 115 &&
        forward < 570 &&
        Math.hypot(dx, dz) > 1.88 * h + 52 &&
        forward > 100 &&
        Math.abs(w.height(x + this.vx, z + this.vz) - ground) < 12
      )
        return false;
    }
    return (
      Math.abs(w.height(x + 9, z) - ground) < 2.1 &&
      Math.abs(w.height(x - 9, z) - ground) < 2.1 &&
      Math.abs(w.height(x, z + 9) - ground) < 2.1 &&
      Math.abs(w.height(x, z - 9) - ground) < 2.1
    );
  }

  _step(x, y) {
    if (this.phase === 'flight' && this._auto()) this.deploy(true);
    if (this.phase === 'opening') {
      this.opening = smooth((this.phaseTime - 0.35) / 1.95);
      if (this.opening >= 1) {
        this._phase('canopy');
        this._event('canopy', { altitude: this.clearance, speed: this.v });
      }
    }
    accelerate(this, x, y);
    const nx = this.x + (this.vx + 0.5 * this.ax * STEP) * STEP;
    const ny = this.y + (this.vy + 0.5 * this.ay * STEP) * STEP;
    const nz = this.z + (this.vz + 0.5 * this.az * STEP) * STEP;
    const hit = this._sweep(nx, ny, nz);
    const t = hit ? hit.t : 1;
    const dt = STEP * t;
    this.time += dt;
    this.phaseTime += dt;
    this.airTime += this.phase === 'flight' || this.phase === 'exit' ? dt : 0;
    const dx = (nx - this.x) * t,
      dz = (nz - this.z) * t;
    this.distance += Math.sqrt(dx * dx + dz * dz);
    this.x += dx;
    this.y += (ny - this.y) * t;
    this.z += dz;
    this.vx += this.ax * dt;
    this.vy += this.ay * dt;
    this.vz += this.az * dt;
    this._sample();
    this.clearance = this.y - (hit ? this.world.height(this.x, this.z) : this._floor);
    if (hit) {
      this._touch(hit);
      this.phaseTime += STEP - dt;
      return;
    }
    if (this.phase === 'exit' && this.time >= EXIT_TIME - 1e-9) {
      this._phase('flight');
      this._event('flight');
    }
    if (this.phase === 'flight') {
      crossSpan(this, this.z - dz);
      sampleProximity(this);
      if (this.time > 2.5) this.minClearance = Math.min(this.minClearance, this.clearance);
      if (!this.stalled && this.separation > 0.49) {
        this.stalled = true;
        this._event('stall');
      } else if (this.stalled && this.separation < 0.18) {
        this.stalled = false;
        this._event('recover');
      }
    }
  }

  // Sweep the actual moving tips as well as the centre. These points cache
  // their previous ends, including movement due to roll or canopy rotation.
  // The contact with the smallest fraction of this step wins.
  _sweep(nx, ny, nz) {
    this._hit.t = 2;
    this._dx = nx - this.x;
    this._dy = ny - this.y;
    this._dz = nz - this.z;
    const level = Math.max(1 - smooth(this.time / EXIT_TIME), smooth((this.opening - 0.035) / 0.82));
    this._floor = this.world.height(nx, nz);
    const near = !!this.world.relief || ny - this._floor < 80;
    this._probe(0, 'pilot', nx, ny, nz, lerp(0.345, 1, level), true);
    if (level < 1) {
      const b = axes(this.yaw, this.pitch, this.bank, this._basis);
      const fold = foldWing(this, this._wing);
      const prone = 1 - level;
      // The helmet is slightly above the longitudinal axis. For the wing
      // tips use the rig's actual folds in the body's reference frame.
      this._probe(
        1,
        'head',
        nx + (0.762 * b.fx + 0.16 * b.ux) * prone,
        ny + (0.762 * b.fy + 0.16 * b.uy) * prone + 0.72 * level,
        nz + (0.762 * b.fz + 0.16 * b.uz) * prone,
        0.19,
        near,
      );
      this._probe(
        2,
        'feet',
        nx - 0.77 * b.fx * prone,
        ny - 0.77 * b.fy * prone - 0.74 * level,
        nz - 0.77 * b.fz * prone,
        0.2,
        near,
      );
      for (let side = -1; side <= 1; side += 2) {
        const right = (fold.cx + side * fold.hx) * prone;
        const up = (fold.cy + side * fold.hy) * prone;
        const nose = -(fold.cz + side * fold.hz) * prone;
        const dx = right * b.rx + up * b.ux + nose * b.fx;
        const dy = right * b.ry + up * b.uy + nose * b.fy;
        const dz = right * b.rz + up * b.uz + nose * b.fz;
        const part = side === 1 ? 'right' : 'left';
        this._probe(side === 1 ? 3 : 4, part, nx + dx, ny + dy, nz + dz, 0.115, near);
        this._probe(side === 1 ? 10 : 11, part, nx + 0.55 * dx, ny + 0.55 * dy, nz + 0.55 * dz, 0.188, near);
      }
    } else {
      this._probe(1, 'head', nx, ny + 0.72, nz, 0.19, false);
      this._probe(2, 'feet', nx, ny - 0.74, nz, 0.2, false);
    }
    if (this.opening > 0.12) {
      const r = 0.28 + 0.87 * smooth(this.opening / 0.54);
      for (let i = 0; i < 5; i++) {
        const p = canopyAt(this, (i - 2) * 0.4, this._canopyPoint);
        this._probe(5 + i, 'canopy', p.x + this._dx, p.y + this._dy, p.z + this._dz, r, true);
      }
    }
    return this._hit.t <= 1 ? this._hit : null;
  }

  _probe(index, part, x, y, z, r, terrain) {
    const p = this._points[index],
      w = this.world,
      other = this._solid,
      hit = this._hit;
    const ax = p.active ? p.x : x - this._dx,
      ay = p.active ? p.y : y - this._dy,
      az = p.active ? p.z : z - this._dz;
    const ar = p.active ? p.r : r;
    p.x = x;
    p.y = y;
    p.z = z;
    p.r = r;
    p.active = true;
    // At the foot of a deployed harness, test the ground at sole level
    // while keeping a narrower shape for trees, walls and boulders.
    const collisionRadius = index === 0 ? Math.min(r, 0.41) : r;
    if (w.sweep && w.sweep(ax, ay, az, x, y, z, collisionRadius, other) && other.t < hit.t) {
      hit.t = clamp(other.t);
      hit.kind = other.kind;
      hit.nx = other.nx;
      hit.ny = other.ny;
      hit.nz = other.nz;
      hit.part = part;
    }
    if (!terrain) return;
    const endHeight = index === 0 ? this._floor : w.height(x, z);
    const hi = surfaceHit(w, ax, ay - ar, az, x, y - r, z, endHeight);
    if (hi >= hit.t) return;
    const px = lerp(ax, x, hi),
      pz = lerp(az, z, hi);
    const gx = w.height(px - 0.25, pz) - w.height(px + 0.25, pz);
    const gz = w.height(px, pz - 0.25) - w.height(px, pz + 0.25);
    const scale = 1 / Math.sqrt(gx * gx + 0.25 + gz * gz);
    hit.kind = onWater(w, px, pz) ? 'water' : 'ground';
    hit.t = hi;
    hit.nx = gx * scale;
    hit.ny = 0.5 * scale;
    hit.nz = gz * scale;
    hit.part = part;
  }

  _touch(hit) {
    if (!Number.isFinite(this.minClearance)) this.minClearance = this.clearance;
    const { x, y, z, vertical, horizontal, bank } = this;
    const speed = Math.sqrt(horizontal * horizontal + vertical * vertical);
    const normalSpeed = -(this.vx * hit.nx + this.vy * hit.ny + this.vz * hit.nz);
    const good =
      this.phase === 'canopy' &&
      hit.part === 'pilot' &&
      hit.kind === 'ground' &&
      hit.ny > 0.94 &&
      Math.abs(bank) < 0.46 &&
      normalSpeed < 7.8 &&
      vertical < 7.6 &&
      horizontal < 17;
    if (good) {
      const lz = this.world.lz;
      const error = lz ? Math.hypot(x - lz.x, z - lz.z) : Infinity;
      this.landing = {
        x,
        y,
        z,
        error,
        onTarget: !!lz && error <= lz.r,
        speed,
        vertical,
        horizontal,
        hard: vertical > 6 || normalSpeed > 6.4,
      };
      this._phase('landed');
      this._event('landed', this.landing);
    } else {
      this.impact = { ...hit, x, y, z, speed, vertical, horizontal, stalled: this.stalled };
      this._phase('crashed');
      this._event('crash', this.impact);
    }
    this.vx = this.vy = this.vz = this.v = this.vertical = this.horizontal = this.glide = 0;
    this.g = 1;
    this.stalled = false;
  }
}
