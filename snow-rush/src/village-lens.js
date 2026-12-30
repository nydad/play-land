import { clamp, damp, smooth, TAU } from './course.js';

// Both renderers use the same metre-to-pixel transform. World +Y is up,
// heading zero looks downhill (-Z) and a positive turn looks to the right.
const vec = () => ({ x: 0, y: 0, z: 0 });
export const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class VillageLens {
  constructor(journey, w = 960, h = 540, motion = true) {
    this.eye = vec();
    this.target = vec();
    this.forward = vec();
    this.right = vec();
    this.up = vec();
    this.yaw = this.facing = this.dragPitch = 0;
    this.motion = motion;
    this.w = w;
    this.h = h;
    this.lookAt = this.pending = null;
    this.assist = false;
    this.wait = 0;
    this.focus = 0;
    this.tick(journey, 0);
  }
  turn(dx, dy = 0) {
    this.lookAt = this.pending = null;
    this.assist = false;
    this.focus = 0;
    this.facing = (this.facing + dx) % TAU;
    this.dragPitch = clamp(this.dragPitch + dy, -0.18, 0.48);
  }
  guide(point) {
    if (!this.motion) return;
    this.pending = point;
    this.wait = 0;
  }
  intent(active) {
    this.steering = active;
    // Never change what "up" means while the player is steering.
    if (active && this.assist) {
      this.assist = false;
      this.facing = this.yaw;
      this.lookAt = null;
    }
  }
  face(point, assist = false) {
    this.lookAt = point;
    this.assist = assist;
    this.pending = null;
    this.focus = 1.7;
    this.dragPitch = 0;
  }
  resize(w, h) {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.focal = this.h / (2 * Math.tan((this.fov * Math.PI) / 360));
  }
  tick(journey, dt) {
    const p = journey.me,
      start = journey.aiming ? 0 : smooth(journey.time / 0.81);
    const portrait = clamp((1.25 - this.w / this.h) / 0.81);
    const speed = clamp(p.v / 19) * start;
    const boost = (p.boostEase || 0) * Number(this.motion);
    const air = clamp((p.air || 0) * 3) * start;
    const end = smooth(journey.finishTime / 1.7);
    this.focus = Math.max(0, this.focus - dt);
    if (this.pending) {
      this.wait += dt;
      if (!this.motion || this.wait > 2.35 || end) this.pending = null;
      else if (!this.steering && !p.air && p.v < 1.1 && this.wait > 0.54) {
        this.face(this.pending, true);
        journey.highlight = 2.1;
      }
    }
    if (this.lookAt) {
      this.facing = Math.atan2(this.lookAt.x - p.x, p.z - this.lookAt.z);
      if (Math.abs(angleDelta(this.yaw, this.facing)) < 0.016) this.lookAt = null;
    }
    if (journey.aiming) this.yaw = this.facing = this.dragPitch = 0;
    if (end) this.facing = p.yaw + 2.85;
    const change = angleDelta(this.yaw, this.facing);
    const cap = dt * (this.assist ? 2.55 : this.lookAt ? 4.35 : end ? 3.7 : 10);
    this.yaw += clamp(change * (1 - Math.exp(-dt * (this.lookAt ? 5.4 : end ? 3.2 : 17))), -cap, cap);
    if (!this.lookAt) this.assist = false;
    this.yaw %= TAU;
    const sin = Math.sin(this.yaw),
      cos = Math.cos(this.yaw);
    const widthFit = clamp((0.49 * this.h) / this.w, 1, 1.42);
    const pull = journey.sling?.power || 0;
    const reach =
      (8.25 +
        portrait * 1.8 +
        start * (0.53 + speed * 1.16) +
        0.55 * air +
        boost * 0.4 +
        pull * (1 - start) * 0.67 -
        end * 2.1) *
      widthFit;
    const baseHeight = 4.8 + portrait * 0.53 + start * (2.2 + 0.72 * speed) + air * 1.5 - end * 2.65;
    // Looking up and down also moves the camera on its arc so that the
    // penguin remains framed. Correct the pitch if a house backs the alley.
    let angle = Math.atan2(baseHeight, reach) + this.dragPitch;
    const radius = Math.hypot(reach, baseHeight);
    const v = journey.village;
    const nominalY = p.y + 0.73;
    this.follow =
      dt && Number.isFinite(this.follow)
        ? clamp(damp(this.follow, nominalY, 13, dt), nominalY - 0.87, nominalY + 0.75)
        : nominalY;
    const elevation = this.follow;
    let raise = angle;
    // A wall close behind us requires a high view, but its eave also
    // projects across the avatar. Choose the clearest sight ray first.
    const run = radius * Math.cos(angle);
    for (let d = 0.54; d <= run + 0.2; d += 0.32) {
      const y = v.surface(p.x - sin * d, p.z + cos * d);
      if (y > elevation + 0.05) raise = Math.max(raise, Math.atan2(y - elevation + 0.49, Math.max(0.15, d - 0.32)));
    }
    raise = clamp(raise, 0.13, 1.51);
    const a = (this.tilt = dt && this.tilt != null ? Math.max(raise, damp(this.tilt, raise, 6.8, dt)) : raise);
    const length = radius * Math.cos(a);
    const height = radius * Math.sin(a);
    this.eye.x = p.x - sin * length;
    this.eye.z = p.z + cos * length;
    this.eye.y = elevation + height;
    // A distant skyline on takeoff, then more room below the rider for
    // a precise landing. Keep this offset small when looking straight down.
    const offset =
      (0.108 + start * 0.051 - 0.046 * air - 0.073 * end + smooth(this.focus) * 0.059) *
      clamp((1.53 - a) * 1.28, 0.23, 1);
    this.pitch = a - offset;
    const cp = Math.cos(this.pitch),
      sp = Math.sin(this.pitch);
    const { forward: f, right: r, up: u, target: t, eye: e } = this;
    f.x = sin * cp;
    f.y = -sp;
    f.z = -cos * cp;
    r.x = cos;
    r.y = 0;
    r.z = sin;
    u.x = sin * sp;
    u.y = cp;
    u.z = -cos * sp;
    t.x = e.x + f.x * radius;
    t.y = e.y + f.y * radius;
    t.z = e.z + f.z * radius;
    this.fov = 54 + portrait * 12 + start * (3 + speed * 5) + boost * 4 - end * 6;
    this.resize(this.w, this.h);
  }
  project(x, y, z, out = {}) {
    x -= this.eye.x;
    y -= this.eye.y;
    z -= this.eye.z;
    const r = this.right,
      u = this.up,
      f = this.forward;
    const d = (out.depth = x * f.x + y * f.y + z * f.z);
    out.k = d > 0.04 ? this.focal / d : 0;
    out.visible = d > 0.04;
    out.x = this.w * 0.5 + (x * r.x + z * r.z) * out.k;
    out.y = this.h * 0.5 - (x * u.x + y * u.y + z * u.z) * out.k;
    return out;
  }
  slingProjection(journey) {
    const v = journey.village,
      p = journey.me,
      s = v.start;
    const z = s.z - 1.1;
    const side = Math.min(2.64, 2.55 * Math.pow(this.w / this.h, 0.31));
    const post = (x) => this.project(x, v.surface(x, z), z);
    return { left: post(s.x - side), right: post(s.x + side), rider: this.project(p.x, p.y, p.z) };
  }
}
