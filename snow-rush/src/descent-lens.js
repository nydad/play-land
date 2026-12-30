import { clamp, damp, smooth } from './course.js';
const vec = () => ({ x: 0, y: 0, z: 0 });
const length2 = (x, y) => Math.sqrt(x * x + y * y);
export class DescentLens {
  constructor(r, w = 960, h = 540, motion = true) {
    this.eye = vec();
    this.target = vec();
    this.right = vec();
    this.up = vec();
    this.forward = vec();
    this.motion = motion;
    this.lift = this.charge = 0;
    this.yaw = this.roll = this.shake = this.hit = this.fall = this.fly = this.cruise = 0;
    this.fov = 60;
    this.resize(w, h);
    this.tick(r, 0);
  }
  resize(w, h) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.focal = this.h / (2 * Math.tan((this.fov * Math.PI) / 360));
  }
  tick(j, dt, events = []) {
    const p = j.me,
      v = j.village;
    for (const e of events) {
      if (e.type === 'land') this.hit = e.big ? 0.29 : 0.13;
      if (e.type === 'bump') this.shake = -e.side * e.strength;
    }
    const wide = clamp((this.w / this.h - 0.51) / 0.95),
      tall = clamp((0.83 - this.w / this.h) / 0.44);
    const move = this.motion ? 1 : 0;
    const start = j.aiming ? 0 : smooth(j.time / 0.67),
      finish = smooth(j.finishTime / 1.36),
      top = clamp((p.v - 21) / 29) * start,
      boost = p.boostEase || 0;
    // Only the height follows the jump directly. A rising camera lags behind
    // the bowl on take-off, looks over the edge at the apex and leads the fall.
    const s = p.s ?? -p.z;
    const target = v.center(s + 25) - v.center(s - 3);
    const turn = Math.atan2(target, 28);
    const ahead = Math.atan2(v.center(s + 52) - v.center(s + 16), 36);
    const steering = clamp(p.yaw - turn, -0.59, 0.59);
    const look = turn + steering * (0.18 + wide * 0.1) * start;
    if (dt) {
      this.yaw = damp(this.yaw, look, 9.6, dt);
      this.fly = damp(this.fly, p.air ? 1 : 0, p.air ? 5.5 : 7.2, dt);
      this.cruise = damp(this.cruise, top, 4.3, dt);
      this.fall = damp(this.fall, p.air ? clamp(-p.vy / 20, -0.4, 1) : 0, 5.7, dt);
      this.hit *= Math.exp(-9 * dt);
      this.shake *= Math.exp(-12 * dt);
      this.roll = damp(
        this.roll,
        move * start * (1 - finish) * clamp((ahead - turn) * 0.236 + steering * 0.082, -0.091, 0.091),
        6.9,
        dt,
      );
    }
    if (!this.motion) this.roll = 0;
    const sin = Math.sin(this.yaw),
      cos = Math.cos(this.yaw);
    // The sling stays large enough to grab in portrait. As the downhill
    // opens up, draw back so a second landing remains visible.
    if (j.aiming) this.charge = j.sling.power;
    const charge = this.charge * (1 - start);
    // The shoulder camera unwinds the sling as the rider clears the roof.
    // Hold its offset on the release frame, including on a quick launch.
    const reach =
      7.53 +
      1.18 * tall -
      0.54 * wide +
      charge * 1.31 +
      start * (1.66 + this.cruise * 0.8 + this.fly * 0.45 + move * boost * 0.59) -
      finish * 1.1;
    const height =
      4.15 +
      tall * 1.28 +
      charge * 0.83 +
      start * (2.47 + 0.45 * wide + this.cruise * 0.22) +
      this.fly * 0.85 +
      this.fall * 1.42 -
      finish * 2.11;
    const focus = p.y + 0.89;
    const desired = focus + height - this.hit * move;
    const spring = dt && this.follow != null ? damp(this.follow, desired, 13.3, dt) : desired;
    this.follow = clamp(spring, desired - 1.13, desired + 1.34);
    const shift = this.shake * 0.18 * move;
    const ax = p.x + cos * shift,
      az = p.z + sin * shift;
    const normal = Math.atan2(this.follow - focus, reach);
    // A side entrance may suddenly put an entire wall behind the bowl. Do
    // not snap to a bird's-eye view. Ease the camera above high eaves while
    // the renderer fades intervening surfaces close to the camera.
    let obstruction = 0;
    if (!j.aiming && (!p.air || p.vy < 0)) {
      for (let d = 1.5; d < reach + 0.5; d += 1.13) {
        const floor = v.surface(ax - d * sin, az + d * cos);
        obstruction = Math.max(obstruction, floor - focus - (d * (this.follow - focus)) / reach + 0.47);
      }
    }
    const need = clamp(obstruction * 0.055, 0, 0.148) * (this.motion ? 1 : 0.42);
    this.lift = dt ? damp(this.lift, need, need > this.lift ? 6 : 4, dt) : need;
    const wanted = normal + this.lift;
    const speed = (this.motion ? 1.18 : 0.81) * dt;
    const angle = (this.angle =
      !dt || this.angle == null
        ? wanted
        : clamp(damp(this.angle, wanted, 23, dt), this.angle - speed, this.angle + speed));
    const distance = length2(reach, this.follow - focus);
    const radius = (this.radius =
      !dt || this.radius == null
        ? distance
        : clamp(damp(this.radius, distance, 23, dt), this.radius - 13 * dt, this.radius + 13 * dt));
    const length = radius * Math.cos(angle);
    const eye = this.eye;
    eye.x = ax - sin * length;
    eye.z = az + cos * length;
    eye.y = focus + radius * Math.sin(angle);
    const fore = 0.115 + 0.034 * wide + 0.028 * start;
    const framing = fore * clamp((1.56 - angle) * 1.9, 0.28, 1);
    this.pitch = angle - framing - 0.005 * this.shake * move;
    this.fov = 54 + (1 - wide) * 10 + start * (6 + 4 * move * this.cruise) + boost * 5.3 * move - 5.5 * finish;
    this.resize(this.w, this.h);
    const cp = Math.cos(this.pitch),
      sp = Math.sin(this.pitch),
      cr = Math.cos(this.roll),
      sr = Math.sin(this.roll);
    const { forward: f, up: u, right: r, target: t } = this;
    f.x = sin * cp;
    f.y = -sp;
    f.z = -cos * cp;
    r.x = cos * cr + sin * sp * sr;
    r.y = cp * sr;
    r.z = sin * cr - cos * sp * sr;
    u.x = sin * sp * cr - cos * sr;
    u.y = cp * cr;
    u.z = -cos * sp * cr - sin * sr;
    t.x = eye.x + f.x * radius;
    t.y = eye.y + f.y * radius;
    t.z = eye.z + f.z * radius;
  }
  project(x, y, z, out = {}) {
    const { eye: e, right: r, up: u, forward: f } = this;
    x -= e.x;
    y -= e.y;
    z -= e.z;
    const d = (out.depth = x * f.x + y * f.y + z * f.z);
    out.visible = d > 0.04;
    out.k = out.visible ? this.focal / d : 0;
    out.x = this.w * 0.5 + (x * r.x + y * r.y + z * r.z) * out.k;
    out.y = this.h * 0.5 - (x * u.x + y * u.y + z * u.z) * out.k;
    return out;
  }
  slingProjection(j) {
    const p = j.me,
      z = -1.02;
    const width = clamp(2.81 * Math.pow(this.w / this.h, 0.35), 1.83, 2.89);
    const pole = (x) => this.project(x, j.village.surface(x, z), z);
    return { left: pole(-width), right: pole(width), rider: this.project(p.x, p.y, p.z) };
  }
}
