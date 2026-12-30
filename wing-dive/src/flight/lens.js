import { setBoom } from './quarter.js';
import { skim } from './draft.js';
import { smooth, clamp, lerp, damp } from '../math.js';
import { wingtip } from './pilot-canvas.js';

import { axes, incidence } from './spatial.js';
export { project } from './spatial.js';

export class Chase {
  constructor() {
    this.pilot = {};
    this.cam = {};
    this.tip = {};
    this.banks = 0;
    this.speed = 0;
    this.dash = 0;
    this.clock = 0;
    this.bump = 0;
    this.wave = 0;
    this.flash = 0;
    this.fx = 0;
    this.blink = 0;
    this.thread = 0;
    this.gold = false;
    this.seam = 0;
    this.rollTime = 0;
    this.lastStarted = false;
  }
  advance(j, dt, width, height, opt, events) {
    const p = j.me,
      w = j.world;
    const motion = opt.motion,
      first = !!opt.first && !j.done,
      quarter = opt.quarter === true && !opt.first;
    this.clock += dt;
    const t = this.clock;
    const flying = j.started;
    const go = flying && !this.lastStarted;
    this.lastStarted = flying;
    const wide = clamp((width / height - 0.45) / 1.27);
    const upright = 1 - wide;
    const impact = events.find((e) => e.type === 'crash');
    let reset = this.cam.x === undefined;
    for (const e of events) {
      switch (e.type) {
        case 'go':
          this.wave = 0.86;
          break;
        case 'boost':
          this.wave = 1;
          this.bump = 0.08;
          break;
        case 'graze':
          this.bump = 0.42;
          break;
        case 'gate':
          this.flash = e.perfect || e.bonus ? 1 : 0.61;
          this.gold = e.bonus;
          break;
        case 'swoop':
          this.wave = 0.55;
          break;
        case 'thread':
          this.thread = 0.82;
          break;
        case 'recover':
          this.bump = 0.15;
          this.blink = 1;
          reset = true;
          this.seam++;
          break;
        case 'roll':
          this.rollTime = t;
          this.rollSign = e.sign;
          break;
        case 'finish':
          this.flash = 1;
          this.gold = true;
          this.wave = 0.72;
          break;
      }
    }
    if (impact) {
      this.bump = 1;
      this.wave = this.dash = this.flash = 0;
      this.seam++;
    }
    this.flash = Math.max(0, this.flash - dt * 2.36);
    this.bump = Math.max(0, this.bump - dt * 3.75);
    this.wave = Math.max(0, this.wave - dt * 1.66);
    this.blink = Math.max(0, this.blink - dt * 3.8);
    this.thread = Math.max(0, this.thread - dt * 2.8);
    this.speed = damp(this.speed, clamp((p.v - 41) / 47), 5, dt);
    this.dash = damp(this.dash, p.boost > 0 ? 1 : 0, p.boost ? 14 : 4.6, dt);
    const end = smooth(j.finishTime / 1.37);
    const release = flying ? smooth(j.time / 0.9) : 0;
    const start = 1 - release;
    const pace = motion ? Math.min(1.32, this.speed * 0.66 + this.dash * 0.48 + 0.32 * this.wave) : 0.1;
    const body = this.pilot,
      cam = this.cam;
    const dive = p.pitch;
    const viewH = Math.max(1, height),
      ar = Math.max(0.23, width / viewH);
    // Narrow portrait viewports need a wider vertical field. The chase boom
    // is lengthened separately so it never hides the approach to a gate.
    const baseFov = 59.8 + 22 * upright + 5 * clamp(0.8 - ar) + clamp((ar - 2) * -5, -13, 0);
    // Retain a fixed point on the athlete during the transition. Helmet
    // cuts are immediate, to avoid passing through the pilot on the way.
    const cut = reset || !motion || first || cam.first || !dt;
    const amount = quarter ? 1 : 0;
    const mix = cut ? amount : damp(cam.qMix, amount, 11, dt);
    const orbit = (cam.qMix = Math.abs(mix - amount) < 0.002 ? amount : mix);
    cam.quarter = quarter;
    const target = baseFov + pace * 12.7 + (first ? 5.2 : 0) - 2.5 * start;
    const angle = (cam.fov = reset ? target : damp(cam.fov, target, 9.5, dt));
    cam.focal = 0.5 / Math.tan((angle * Math.PI) / 360);
    cam.aspect = ar;
    cam.first = first;
    const terrain = w.heading(Math.min(p.s + 37, w.length));
    const neutral = Math.atan((w.base(p.s + 43) - w.base(p.s)) / 43);
    const bankSense = (motion ? 1 : 0.18) * (first ? 0.46 : 0.245);
    const chaseBank = p.bank * bankSense + (motion ? Math.sin(p.spin) * (first ? 0.52 : 0.18) : 0);
    const yaw = first ? p.yaw * 0.86 + terrain * 0.14 : lerp(terrain, p.yaw, 0.64);
    const track = lerp(neutral, dive, first ? 0.8 : 0.49);
    // Anticipate the initial drop, then let the horizon tilt with the bank.
    const vangle = lerp(track - 0.012, first ? -0.41 : -0.417, start) + end * 0.073;
    const vibration = motion ? this.bump * 0.034 + (j.near < 6 && j.started ? 0.0025 : 0) + this.wave * 0.0018 : 0;
    const seek = reset || go;
    const cyaw = seek ? yaw : damp(cam.followX, yaw, 10.5, dt);
    const ctilt = seek ? vangle : damp(cam.followY, vangle, 10, dt);
    const cbank = seek ? chaseBank : damp(cam.followZ, chaseBank, 11, dt);
    cam.followX = cyaw;
    cam.followY = ctilt;
    cam.followZ = cbank;
    const head = cyaw + vibration * Math.sin(t * 172);
    const tilt = ctilt + vibration * Math.cos(136 * t);
    axes(head, tilt, cbank, cam);
    const incline = incidence(p) + start * 0.08;
    axes(p.yaw, incline, p.bank + p.spin, body);
    body.x = p.x;
    body.y = p.y;
    body.z = -p.s;
    const rest = motion ? Math.sin(t * 1.17) * 0.14 : 0;
    let distance = first
      ? 0.155
      : 4.22 +
        0.55 * upright +
        Math.max(0, 0.44 / ar - 1) * 4.4 +
        start * (1.28 + rest) +
        end * 2.58 +
        this.dash * 0.31;
    let elevation = first
      ? 0.16
      : distance * ((0.19 + 0.017 * upright + 0.054 * start) / cam.focal) + (0.15 + rest * 0.25) * start;
    let offset = first ? 0 : clamp(p.bank, -1, 1) * 0.16;
    if (orbit) {
      // Save the ordinary chase sightline so the reticle can compensate
      // for the camera's displacement without steering the pilot.
      cam.lineX = cam.fx;
      cam.lineY = cam.fy;
      cam.lineZ = cam.fz;
      cam.eyeX = p.x - distance * cam.fx + elevation * cam.ux + offset * cam.rx;
      cam.eyeY = p.y - distance * cam.fy + elevation * cam.uy + offset * cam.ry;
      cam.eyeZ = -p.s - distance * cam.fz + elevation * cam.uz + offset * cam.rz;
      axes(
        head - (0.27 - 0.137 * upright) * orbit,
        tilt - (0.28 + 0.086 * upright) * orbit,
        cbank * (1 - 0.7 * orbit),
        cam,
      );
      const back =
        7.05 + 0.55 * upright + Math.max(0, 0.44 / ar - 1) * 4.4 + start * 0.83 + end * 1.2 + this.dash * 0.48;
      const side = (back * Math.min(0.3, ar * (0.147 + 0.017 * upright))) / cam.focal;
      const high = (back * (0.165 - 0.015 * upright)) / cam.focal;
      distance = lerp(distance, back, orbit);
      offset = lerp(offset, side, orbit);
      elevation = lerp(elevation, high, orbit);
    }
    cam.x = p.x - distance * cam.fx + elevation * cam.ux + offset * cam.rx;
    cam.y = p.y - distance * cam.fy + elevation * cam.uy + offset * cam.ry;
    cam.z = -p.s - distance * cam.fz + elevation * cam.uz + offset * cam.rz;
    cam.distance = distance;
    if (orbit) setBoom(w, p, cam, dt, reset || cut);
    else {
      cam.arm = 1;
      cam.y = Math.max(cam.y, w.ground(cam.x, -cam.z) + 0.23);
      // Do not let a ceiling or a wall cut between the camera and the pilot
      // on an exceptionally close pass. Push the boom in only as far as needed.
      let k = 1;
      if (!cam.first) {
        for (const b of w.spans) {
          if (b.s - b.d / 2 > p.s + 2) break;
          if (b.s + b.d / 2 < -cam.z - 0.8) continue;
          const top = w.crown(b, cam.x);
          if (p.y > top && cam.y > top) continue;
          if (cam.y < w.underside(b, cam.x) - 0.3) continue;
          if (b.s + b.d / 2 < p.s) k = Math.min(k, clamp((p.s - b.s - b.d / 2 - 0.27) / Math.max(0.1, p.s + cam.z)));
          else if (cam.y >= w.underside(b, cam.x) - 0.28 && p.y < top) {
            const ceiling = w.underside(b, cam.x);
            if (Number.isFinite(ceiling)) cam.y = Math.min(cam.y, ceiling - 0.28);
            else k = Math.min(k, 0.6);
          }
        }
        // Sample the short moving boom against the same tapered contours
        // used by the swept body test. This also covers the blind side of a
        // tall rock when the pilot pulls up and turns off the corner.
        for (const q of w.solids) {
          if (q.s - q.d * 0.5 > p.s + 2) break;
          if (q.s + q.d * 0.5 < -cam.z - 0.5 || Math.min(p.y, cam.y) > q.y + 0.25) continue;
          for (let i = 1; i <= 8; i++) {
            const u = i / 8;
            if (u > k) break;
            const y = lerp(p.y, cam.y, u);
            if (y > q.y + 0.25) continue;
            const x = ((lerp(p.x, cam.x, u) - q.x) * 2) / (q.w + 0.65);
            const z = ((lerp(p.s, -cam.z, u) - q.s) * 2) / (q.d + 0.65);
            if (q.kind === 'spire' ? x * x + z * z < w.spireScale(q, y) ** 2 : Math.max(Math.abs(x), Math.abs(z)) < 1) {
              k = (i - 1) / 8;
              break;
            }
          }
        }
      }
      cam.hide = !first && k < 0.5;
      if (k < 1) {
        cam.x = lerp(p.x, cam.x, Math.max(0.03, k));
        cam.y = lerp(p.y, cam.y, Math.max(0.03, k));
        cam.z = lerp(-p.s, cam.z, Math.max(0.03, k));
      }
    }
    body.theta = p.bank + p.spin - cam.bank;
    body.head = first || cam.hide;
    const q = this.tip;
    for (const side of [-1, 1]) {
      wingtip(p, side, motion ? t : 0, q);
      const a = side < 0 ? (body.left ??= {}) : (body.right ??= {});
      a.x = p.x + body.rx * q.x + body.ux * q.y - body.fx * q.z;
      a.y = p.y + body.ry * q.x + body.uy * q.y - body.fy * q.z;
      a.z = -p.s + body.rz * q.x + body.uz * q.y - body.fz * q.z;
    }
    const f = (this.frame ??= {});
    f.time = t;
    f.sim = j.time;
    f.cam = cam;
    f.pilot = body;
    f.me = p;
    f.start = start;
    f.speed = this.speed;
    f.dash = this.dash;
    f.flash = this.flash;
    f.bump = this.bump;
    f.wave = this.wave;
    f.blink = this.blink;
    f.gold = this.gold;
    f.thread = this.thread;
    f.near = flying && !j.recovering ? clamp((16 - j.near) / 16) : 0;
    f.next = j.nextGate;
    f.recover = j.recovering;
    f.end = j.finishTime;
    f.motion = motion;
    f.seam = this.seam;
    f.cool = !!j.done;
    skim(w, j, f);
    return f;
  }
}
