import { axes } from '../flight/spatial.js';
import { sweepSpans } from './vaults.js';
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
    this.close = 0;
    this.dive = 0;
    this.overhead = 0;
    this.speed = 0;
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
    const snap = this.first !== first || !this.alive || !dt || dt > 0.48 || waiting;
    // Optical flow only grows close to a surface at speed. Bridge undersides
    // and vertical cliffs count even when the valley floor is well below.
    const gap = Math.min(f.terrainDistance ?? 32, f.clearance ?? 32);
    const flow = motion && !end ? smooth((f.v - 17) / 26) * (1 - open) : 0;
    const close = smooth((24 - gap) / 22) * flow;
    const dive = clamp(f.tuck || 0) * flow;
    const speed = smooth((f.v - 9) / 61);
    // A quick catch, then a long release as the wall falls away. Filter the
    // 24 Hz proximity samples rather than coupling the lens to mesh changes.
    this.close = snap || !motion ? close : damp(this.close, close, close > this.close ? 7 : 3.5, dt);
    this.dive = snap || !motion ? dive : damp(this.dive, dive, 5, dt);
    this.speed = snap ? speed : damp(this.speed, speed, end ? 4 : 9, dt);
    const rush = this.speed;
    const skim = this.close;
    const tuck = this.dive;
    const exit = smooth((f.time - 0.05) / 1.45);
    const bank = f.bank;
    const gaze = look?.x || 0,
      raise = look?.y || 0;
    const portrait = 1 - smooth((aspect - 0.52) / 0.92);
    const jump = Math.sin(Math.PI * clamp(f.time / 0.77));
    const buffeting = motion
      ? (rush * 0.0008 + skim * 0.0014) * (0.6 + 0.5 * tuck + Math.abs(pull) + 0.34 * Math.abs(bank))
      : 0;
    const sway = motion ? Math.sin(t * 1.55) * 0.004 * (1 - exit) : 0;
    const headbob = buffeting * (Math.sin(t * 21.3) + 0.5 * Math.sin(t * 38.6)) + sway;
    const arch = clamp(lerp(-0.695, lerp(f.airPath + 0.057, f.pitch - 0.087, 0.39), exit), -1.38, 0.59);
    const canopyLook = -0.385 + 0.12 * smooth((23 - f.clearance) / 22);
    const jolt = motion ? Math.sin(open * Math.PI) * 0.082 : 0;
    let targetPitch = lerp(arch, canopyLook, open) + jump * 0.102 + jolt;
    if (first) targetPitch -= lerp(0.425, 0.344, portrait) * (1 - smooth((f.time - 0.09) / 0.75));
    // Look into the carve a fraction before the heading catches up. Roll
    // rate anticipates the weight shift, with the horizon steadier in chase.
    const lead = clamp((f.rollRate || 0) * 0.36, -1, 1) * flow;
    let targetBank = bank * (first ? 0.68 : 0.37) * (1 - open * 0.43) + lead * (0.016 + 0.019 * skim);
    if (!motion) targetBank = bank * (first ? 0.48 : 0.2) * (1 - open * 0.43);
    let goal = f.yaw + flow * bank * (first ? 0.067 : 0.092);
    // Head settles against the harness while pulling out. The centre of
    // rotation stays at the helmet even when looking over a shoulder.
    targetPitch -= flow * pull * 0.061 + tuck * 0.023;
    if (!first) {
      // Follow the heading with an inertial lag. Offset by the right shoulder
      // rather than tying the camera to the centre of a predefined route.
      goal -= lerp(0.5, 0.22 - 0.087 * flow - 0.078 * skim, exit) * (1 - open * 0.63);
      targetPitch = lerp(-0.351, clamp(targetPitch - 0.126 + 0.04 * skim, -1.27, -0.12), exit);
      targetPitch = lerp(targetPitch, -0.232, open);
    }
    if (end) {
      targetBank *= 1 - smooth(age / 0.47);
      targetPitch = lerp(targetPitch, first ? -0.225 : -0.395, smooth(age / 0.67));
    }
    if (snap) {
      this.tilt = targetPitch;
      this.angle = goal;
      this.roll = targetBank;
      this.alive = true;
    } else {
      const a = goal - this.angle;
      this.angle = damp(this.angle, this.angle + Math.atan2(Math.sin(a), Math.cos(a)), first ? 19 : 8.7, dt);
      this.tilt = damp(this.tilt, targetPitch, first ? 13 : 8.1, dt);
      this.roll = damp(this.roll, targetBank, first ? 14 : 9.8, dt);
    }
    this.first = first;
    let cameraYaw = this.angle + gaze;
    const rest = landed ? smooth(age / 1.8) : 0;
    let cameraPitch = clamp(this.tilt + raise + headbob, -1.5, 1.33);
    const roll = this.roll + buffeting * Math.sin(23.1 * t);
    const spread = (6.4 * skim + 3.8 * tuck * (1 - 0.58 * skim)) * (1 - 0.16 * portrait);
    let fov;
    if (first) {
      fov = lerp(72.5, 88, portrait) + (motion ? 12.5 : 4) * rush + spread + 2 * open;
      c.x = eye.x;
      c.y = eye.y;
      c.z = eye.z;
      if (end) c.y = Math.max(c.y, world.height(c.x, c.z) + 0.35);
    } else {
      cameraYaw -= 0.72 * rest;
      fov = lerp(62.5, 78, portrait) + (motion ? 12 : 5) * rush + spread + 3 * open;
      const zoom = look?.zoom || 1;
      // Keep the suit legible as the peripheral field opens. A tighter
      // shoulder view puts the lens close to the pilot's actual ground track.
      const track = 0.54 * flow + 0.92 * skim + 0.38 * tuck;
      const distance =
        lerp(lerp(3.86, 4.95, exit) + 0.74 * portrait + 0.28 * rush - track, 10.72 + 2.09 * portrait, open) * zoom;
      // In the preflight pose the lens, shoulders and drop form a triangle.
      let framing = lerp(0.05 + 0.045 * portrait, 0.128 + 0.043 * flow + 0.043 * skim, exit) * (1 - open * 0.72);
      // The boom rides above the pilot's trajectory. Test its headroom a
      // fraction of a second ahead, so threading a low arch doesn't pull the
      // lens abruptly into the suit. The normal collision sweep still runs.
      if (world.spanHulls && f.phase === 'flight' && f.v > 12) {
        const high = f.y + 1.7;
        this.block.t = 2;
        sweepSpans(
          world.spanHulls,
          f.x,
          high,
          f.z,
          f.x + f.vx * 0.36,
          high + f.vy * 0.36,
          f.z + f.vz * 0.36,
          0.12,
          this.block,
        );
        const low = smooth((1 - this.block.t) / 0.48);
        this.overhead = snap ? low : damp(this.overhead, low, low > this.overhead ? 13 : 4, dt);
        const duck = this.overhead * (1 - smooth((Math.abs(gaze) + Math.abs(raise)) / 0.45));
        cameraPitch = lerp(cameraPitch, f.path + 0.064 + raise, duck);
        framing = lerp(framing, 0.064, duck);
      } else this.overhead = 0;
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
      if (snap || !this.arm || safe < this.arm) this.arm = safe;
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
