import { axes } from '../flight/spatial.js';
import { smooth, clamp, lerp, damp } from '../math.js';

const rad = Math.PI / 180;
// Head axes are independent of the aerodynamic axes. The athlete looks a few
// degrees beyond the velocity vector, then looks down under an open canopy.
export class FlightCamera {
  constructor() {
    this.frame = {};
    this.block = {};
    this.reset();
  }
  reset() {
    this.angle = 0;
    this.tilt = 0;
    this.roll = 0;
    this.alive = false;
    this.arm = 0;
    this.first = null;
    this.airtime = 0;
  }
  follow(world, f, eye, dt, aspect, first, look, t, motion = true) {
    const c = this.frame,
      open = f.opening;
    const waiting = f.phase === 'ready';
    const crash = f.phase === 'crashed',
      landed = f.phase === 'landed';
    const end = crash || landed;
    const age = f.phaseTime;
    const pull = clamp((f.g - 1) * 0.15, -0.3, 0.32);
    const rush = smooth((f.v - 9) / 61);
    const exit = smooth((f.time - 0.05) / 1.45);
    const bank = f.bank;
    const gaze = look?.x || 0,
      raise = look?.y || 0;
    const portrait = 1 - smooth((aspect - 0.52) / 0.92);
    const jump = Math.sin(Math.PI * clamp(f.time / 0.77));
    const buffeting = motion
      ? (rush * 0.0013 + 0.0006) * (0.55 + Math.abs(f.tuck) + Math.abs(pull) + 0.65 * Math.abs(bank))
      : 0;
    const sway = motion ? Math.sin(t * 1.55) * 0.004 * (1 - exit) : 0;
    const headbob = buffeting * (Math.sin(t * 21.3) + 0.5 * Math.sin(t * 38.6)) + sway;
    const arch = clamp(lerp(-0.695, lerp(f.airPath + 0.057, f.pitch - 0.087, 0.39), exit), -1.38, 0.59);
    const canopyLook = -0.385 + 0.12 * smooth((23 - f.clearance) / 22);
    const jolt = motion ? Math.sin(open * Math.PI) * 0.082 : 0;
    let targetPitch = lerp(arch, canopyLook, open) + jump * 0.102 + jolt;
    if (first) targetPitch -= lerp(0.425, 0.344, portrait) * (1 - smooth((f.time - 0.09) / 0.75));
    let targetBank = bank * (first ? 0.72 : 0.29) * (1 - open * 0.43);
    if (!motion) targetBank *= 0.68;
    let goal = f.yaw;
    if (!first) {
      // Follow the heading with an inertial lag. Offset by the right shoulder
      // rather than tying the camera to the centre of a predefined route.
      goal -= lerp(0.5, 0.22, exit) * (1 - open * 0.63);
      targetPitch = lerp(-0.351, clamp(targetPitch - 0.126, -1.27, -0.12), exit);
      targetPitch = lerp(targetPitch, -0.232, open);
    }
    if (end) {
      targetBank *= 1 - smooth(age / 0.47);
      targetPitch = lerp(targetPitch, first ? -0.225 : -0.395, smooth(age / 0.67));
    }
    if (this.first !== first || !this.alive || !dt || dt > 0.48) {
      this.tilt = targetPitch;
      this.angle = goal;
      this.roll = targetBank;
      this.alive = true;
    } else {
      const a = goal - this.angle;
      this.angle = damp(this.angle, this.angle + Math.atan2(Math.sin(a), Math.cos(a)), first ? 18 : 6.2, dt);
      this.tilt = damp(this.tilt, targetPitch, first ? 11 : 7.1, dt);
      this.roll = damp(this.roll, targetBank, first ? 12 : 7.8, dt);
    }
    this.first = first;
    let cameraYaw = this.angle + gaze;
    const rest = landed ? smooth(age / 1.8) : 0;
    let cameraPitch = clamp(this.tilt + raise + headbob, -1.5, 1.33);
    const roll = this.roll + buffeting * Math.sin(23.1 * t);
    let fov;
    if (first) {
      fov = lerp(72.5, 88, portrait) + (motion ? 12.5 : 4) * rush + 2 * open;
      c.x = eye.x;
      c.y = eye.y;
      c.z = eye.z;
      if (end) c.y = Math.max(c.y, world.height(c.x, c.z) + 0.35);
    } else {
      cameraYaw -= 0.72 * rest;
      fov = lerp(62.5, 78, portrait) + (motion ? 12 : 5) * rush + 3 * open;
      const zoom = look?.zoom || 1;
      const distance =
        lerp(lerp(3.86, 4.95, exit) + 0.74 * portrait + 0.28 * rush, 10.72 + 2.09 * portrait, open) * zoom;
      // In the preflight pose the lens, shoulders and drop form a triangle.
      const framing = lerp(0.05 + 0.045 * portrait, 0.128, exit) * (1 - open * 0.72);
      const lift = (1 - exit) * 0.265 + open * 2.54 - 1.38 * rest;
      const origin = f.y + lift;
      const boomPitch = clamp(cameraPitch - framing, -1.549, 1.13);
      const cp = Math.cos(boomPitch),
        by = -Math.sin(boomPitch);
      const bx = -Math.sin(cameraYaw) * cp,
        bz = Math.cos(cameraYaw) * cp;
      // A spring arm shortens against terrain without swinging through it.
      let safe = distance;
      const samples = f.time < 2 || f.clearance < 20 ? Math.max(8, Math.ceil(distance * 2)) : 8;
      const spacing = distance / samples;
      for (let i = 1; i <= samples; i++) {
        const k = i * spacing;
        const terrain = world.height(f.x + bx * k, f.z + bz * k);
        if (terrain + 0.24 > origin + by * k) {
          safe = Math.max(0.24, k - 0.18 - spacing);
          break;
        }
      }
      if (
        world.sweep?.(
          f.x,
          origin,
          f.z,
          f.x + bx * distance,
          origin + by * distance,
          f.z + bz * distance,
          0.22,
          this.block,
        )
      ) {
        safe = Math.min(safe, Math.max(0.24, distance * this.block.t - 0.16));
      }
      if (!this.arm || safe < this.arm || !dt || waiting) this.arm = safe;
      else this.arm = damp(this.arm, safe, 6, dt);
      c.x = f.x + bx * this.arm;
      c.y = origin + by * this.arm;
      c.z = f.z + bz * this.arm;
      const floor = world.height(c.x, c.z) + 0.25;
      if (c.y < floor) {
        c.y = floor;
        cameraPitch = -Math.atan2(c.y - origin, this.arm * cp) + framing;
      }
    }
    axes(cameraYaw, cameraPitch, roll, c);
    // Cap horizontal coverage on ultrawide displays while preserving the
    // same vertical framing on the vast majority of phones and tablets.
    c.fov = Math.min(fov, (2 * Math.atan(2.45 / aspect)) / rad);
    c.hh = Math.tan(c.fov * 0.5 * rad);
    c.hw = c.hh * aspect;
    c.focal = 0.5 / c.hh;
    c.aspect = aspect;
    return c;
  }
}
