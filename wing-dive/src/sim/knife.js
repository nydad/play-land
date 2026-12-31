import { clamp } from '../math.js';

// Times are elapsed flight seconds. Gate bounds use northing (-z) in metres.
// Before handover, replay a short bank using [begin, end, x, y] and neutral
// input elsewhere. Never overwrite orientation, velocity or contact history.
export const knife = {
  site: 0,
  start: 6,
  finish: 485,
  goal: 30,
  right: [145, 282],
  left: [282, 430],
  setup: [[4.25, 5.25, 0.033, 0]],
};

const first = { at: 7, side: -1, target: 220, goal: -1.45 };
const stick = { at: 9.45, side: 1, target: 363, goal: 4.15 };
const keys = { at: 10.15, side: 1, target: 363, goal: 3.15 };
const early = { ...keys, at: 9.65, goal: 2.35 };

// Estimate the lateral position after a typical release delay. Use the
// existing roll velocity and the growing keyboard input in the prediction.
// This only controls the prompt. The pilot can ignore it or switch devices.
function estimate(f, c, r) {
  const left = r === first;
  const t = (r.target + f.z) / Math.max(10, 0.7 * -f.vz + 0.3 * (left ? 40 : 43));
  const ramp = c.analog ? 0 : Math.sign(c.x) * Math.min(0.105, 1 - Math.abs(c.x));
  const x = c.x + ramp;
  const turn = x * (0.75 + 0.25 * Math.abs(x));
  const impulse = (left ? 11.6 : 10.55) * (0.14 * f.bank + 0.0104 * f.rollRate + 0.305 * turn);
  return f.x + f.vx * t * 1.04 + impulse * Math.max(t - 0.22, 0);
}

export class KnifeCue {
  constructor() {
    this.reset();
  }
  reset() {
    this.index = 0;
    this.last = this.released = this.remaining = 0;
    this.route = null;
    this.used = false;
  }
  update(f, input) {
    if (!input || f.phase !== 'flight' || f.world.theme !== knife.site || f.time < knife.start - 1e-6) return '';
    if (f.time < this.last) this.reset();
    this.last = f.time;
    if (this.index >= 2) return '';
    if (this.released) {
      if (f.time - this.released <= 0.45) return 'release';
      this.index++;
      this.released = 0;
      this.route = null;
      this.used = false;
      return '';
    }
    // Leave room to switch back to a low-gain stick after a late key release.
    const keyTurn = input.options?.sensitivity < 1 && f.vx < -1.95 ? early : keys;
    const r = this.route || (this.index === 0 ? first : input.analog ? stick : keyTurn);
    if (f.time < r.at - 1e-7) {
      this.remaining = clamp((r.at - f.time) / 1.1);
      return f.time >= r.at - 1.1 ? 'bank' : '';
    }
    if (!this.route) {
      this.route = r;
      this.range = Math.max(0.1, r.side * (r.goal - estimate(f, input, r)));
    }
    const command = r.side * input.x;
    if (command > 0.04) this.used = true;
    if (!this.used && f.time - r.at > 1) {
      this.index++;
      this.route = null;
      this.remaining = 0;
      return '';
    }
    const goal = r === first ? first.goal : input.analog ? stick.goal : r === stick ? keys.goal : r.goal;
    const error = r.side * (goal - estimate(f, input, r));
    if (this.used && (command < 0.03 || error <= 0 || f.time - r.at >= 3.8)) {
      this.remaining = 0;
      this.released = f.time;
      return 'release';
    }
    this.remaining = clamp(error / this.range);
    return r.side < 0 ? 'left' : 'right';
  }
}
