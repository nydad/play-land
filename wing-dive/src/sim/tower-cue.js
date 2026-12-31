import { clamp } from '../math.js';
import { predict } from './carve.js';

// City Crest's short flight. These are projections used by the sign only.
// Keep the real trajectory, wingtip contacts and accumulated distance in Flight.
const east = { target: 2056 };
const west = { target: 2330 };
const exit = { target: 2450 };
const horizon = [east, west, exit];

// Estimate where horizontal motion will reverse if the next bank starts
// after a short reaction and roll delay. A held key builds up more quickly
// than a half stick. On touch use the pilot's actual previous deflection.
function secondsToBank(f, stage, key, gain, strength) {
  const north = -f.z;
  const speed = -f.vz;
  if (!stage) return (1803 - north) / speed;
  const v = Math.abs(f.vx);
  const delay = key ? 0.655 + v / (17 * gain ** 0.21) : 0.465 + v / (20 * Math.max(0.2, strength));
  const peak = f.x + f.vx * delay;
  if (stage === 1) {
    // Avoid crossing the glass façade too early on a strong bank.
    const until = ((key ? 2.35 : 0) - peak) / Math.max(0.5, f.vx);
    const latest = key ? 2062 : strength < 0.33 ? 1960 : 1982;
    return clamp(until, ((key ? 1943 : 1956) - north) / speed, (latest - north) / speed);
  }
  return (peak + (key ? 33.1 : 32.4)) / Math.max(0.5, -f.vx);
}

// The first two strokes lead the turn that follows them. The last one
// straightens the exit along the west face. Values are projected world X.
function releaseX(stage, key, gain, deflection) {
  if (stage === 0) return key ? -0.25 : 3.8 - 25 * clamp(0.31 - deflection, 0, 0.09);
  if (stage === 1) return key ? -31.5 : -42 + clamp((0.308 - deflection) * 135, 0, 8.5);
  return key ? -42.4 - Math.max(0, gain - 1) * 3 : -34.5;
}

export class TowerCue {
  constructor() {
    this.reset();
  }
  reset() {
    this.time = this.released = -Infinity;
    this.stage = this.remaining = this.strength = this.peak = 0;
    this.start = null;
  }
  update(f, input) {
    if (f.time < this.time) this.reset();
    this.time = f.time;
    this.remaining = 0;
    if (!input || f.world.theme !== 3 || f.phase !== 'flight' || f.stalled) return '';
    if (f.time - this.released < 0.68) return 'release';
    const stage = this.stage;
    if (stage >= 3) return '';
    const north = -f.z;
    const side = stage === 1 ? -1 : 1;
    const x = side * input.x;
    const key = input.left == null && !(input.analog ?? input.touched);
    const gain = input.options?.sensitivity ?? 1;

    // A skipped turn, manual dive or different line must not fire a late cue.
    if (
      north > 2380 ||
      -f.vz < 32 ||
      Math.abs(input.y) > 0.33 ||
      Math.abs(f.yaw) > 0.4 ||
      (this.start === null && north > [1830, 2095, 2310][stage])
    ) {
      this.stage = 3;
      return '';
    }
    if (this.start === null) {
      const wait = secondsToBank(f, stage, key, gain, this.strength);
      if (wait > 1.25) return '';
      if (wait > 0) {
        this.remaining = wait / 1.25;
        return 'bank';
      }
      this.start = f.time;
      const goal = releaseX(stage, key, gain, this.strength || 0.37);
      this.span = Math.max(1, side * (goal - predict(f, input, horizon[stage])));
    }
    const elapsed = f.time - this.start;
    this.peak = Math.max(this.peak, x);
    if (x < -0.12 || (this.peak < 0.04 && elapsed > 0.85)) {
      this.stage = 3;
      return '';
    }
    const goal = releaseX(stage, key, gain, this.peak || 0.37);
    const delta = side * (goal - predict(f, input, horizon[stage]));
    const limit = key ? 1.6 : [2.5, 6, 4][stage];
    if (this.peak < 0.04 || (x > 0.02 && delta > 0 && elapsed < limit)) {
      this.remaining = clamp(Math.min(1 - elapsed / limit, delta / this.span));
      return side > 0 ? 'right' : 'left';
    }
    this.released = f.time;
    this.strength = stage ? (this.strength + this.peak) * 0.5 : this.peak;
    this.stage++;
    this.start = null;
    this.peak = 0;
    return 'release';
  }
}
