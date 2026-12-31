import { clamp } from '../math.js';

// Only the instruments use this table. A nearly straight glide after the
// last span leaves a short opening for a voluntary bank beside a landmark.
// begin/target use northing (-f.z), goal/key/base are world x, h0 is world y.
// mark and tgt are expected elapsed flight seconds for manually checking cues.
// trigger > release timing is a recommendation, never a command to physics.
export const routes = [
  { side: 1, mark: 46, begin: 1859, target: 2059, goal: 21.6, base: 12.8, h0: 1859, tgt: 50.3 },
  { side: 1, mark: 38.5, begin: 1487, target: 1648, goal: -9.25, base: -15.8, h0: 1527, tgt: 42.0 },
  { side: -1, mark: 53.25, begin: 2098, target: 2250, goal: 21.5, base: 26.9, h0: 489, tgt: 56.7 },
  {
    side: -1,
    mark: 55.25,
    begin: 2240,
    target: 2495,
    goal: -34.8,
    key: -30.9,
    base: -16.9,
    h0: 1196,
    tgt: 60.9,
    limit: 2.55,
  },
  { side: 1, mark: 53.75, begin: 2209, target: 2339, goal: 9.1, base: 5.4, h0: 2209, tgt: 56.5 },
  { side: 1, mark: 44, begin: 1631, target: 1830, goal: -13.25, key: -14.5, base: -24.3, h0: 532, tgt: 48.5 },
  { side: -1, mark: 42, begin: 1589, target: 1748, goal: 7.2, base: 15.4, h0: 1688, tgt: 45.7 },
  { side: 1, mark: 47, begin: 1845, target: 2058, goal: -11.6, key: -13, base: -22.5, h0: 1541, tgt: 51.75 },
];
// Touch pilots can follow the first left shoulder and return to the
// second landmark. A skipped entry retains the ordinary single approach.
const shoulder = { side: -1, mark: 35.5, begin: 1369, target: 1659, goal: 0.15, base: 9.8, h0: 2033, tgt: 41.7 };
// Leave less coasting distance on the stronger stick curve.
const shorter = { ...shoulder, mark: 36.5, begin: 1415, h0: 2017 };
const returnLine = {
  side: 1,
  mark: 42,
  begin: 1672,
  target: 2059,
  goal: 21.25,
  base: -12.4,
  h0: 1925,
  tgt: 50.3,
  limit: 3.8,
};
const margins = [7, 1.5, 7, 7, 7, 1.5, 2.4, 7];
export function notice(f, route, preview = false) {
  const speed = -f.vz;
  if (
    f.phase !== 'flight' ||
    f.passes !== f.world.spans.length ||
    Math.abs(f.time + (f.z + route.begin) / speed - route.mark) > 0.55 ||
    Math.abs(f.z + route.begin) > (preview ? 68 : 2) ||
    speed < 39 ||
    speed > 49 ||
    f.vy < -21 ||
    f.vy > -12 ||
    Math.abs(f.bank) > 0.08 ||
    Math.abs(f.yaw) > (route === returnLine ? 0.075 : 0.045) ||
    Math.abs(f.vx) > (route === returnLine ? 2.8 : 1.1)
  )
    return false;
  const x0 = f.x + (f.vx * (route.target + f.z)) / speed;
  const y0 = f.y + (f.vy * (route.begin + f.z)) / speed;
  if (route === returnLine) {
    const x = f.x + (f.vx * (route.begin + f.z)) / speed;
    return f.vx < -0.45 && x >= -6.5 && x <= 5 && Math.abs(y0 - route.h0) < 8;
  }
  return Math.abs(x0 - route.base) <= 2 && y0 <= route.h0 + 7 && y0 >= route.h0 - (margins[f.world.theme] ?? 2);
}
// Allow for roll inertia and the distance travelled between the cue and
// a typical thumb release. Keyboard input ramps as the key is held.
export function predict(f, c, r) {
  const dt = Math.max(0, (r.target + f.z) / Math.max(-f.vz, 10));
  const key = c.left === null && c.x !== 0;
  const act = c.x + (key ? Math.sign(c.x) * Math.min(0.119, 1 - Math.abs(c.x)) : 0);
  const extra = 1.36 * f.bank + 0.1 * f.rollRate + 2.95 * act * (0.75 + 0.25 * Math.abs(act));
  return f.x + f.vx * dt + extra * Math.max(dt - 0.24, 0);
}
export function showRelease(f, c, route, started, correction = 0) {
  const goal = c.left === null && c.x !== 0 && route.key !== undefined ? route.key : route.goal;
  const margin =
    route === shoulder
      ? Math.max(0, Math.abs(c.x) - 0.37) * 8
      : route === shorter
        ? Math.max(0, Math.abs(c.x) - 0.43) * 5
        : route === returnLine
          ? Math.max(0, Math.abs(c.x) - 0.35) * 16 + correction
          : 0;
  return route.side * (predict(f, c, route) - goal) + margin >= 0 || f.time - started >= (route.limit || 1.9);
}

// This is a read-only instrument. Never move the pilot to fit the line.
// If the flight has changed, skip the suggestion rather than issuing a
// stale turn late. Latch the release so a centring stick can't re-arm it.
export class BankCue {
  constructor() {
    this.reset();
  }
  reset() {
    this.start = this.released = this.last = null;
    this.done = this.used = false;
    this.current = null;
    this.correction = 0;
    this.remaining = 0;
  }
  update(f, input) {
    const original = routes[f.world.theme];
    if (!original || !input || !f.assist || f.phase !== 'flight' || f.stalled) return '';
    if (this.last !== null && f.time < this.last) this.reset();
    if (!this.current) {
      // Decide just before the approach. A keyboard or a stick can be used
      // on the same device, so take the last steering input into account.
      if (original === routes[0] && -f.z < shoulder.begin - 68) {
        this.last = f.time;
        return '';
      }
      const entry = input.options?.sensitivity > 1 ? shorter : shoulder;
      this.current = f.world.theme === 0 && (input.analog ?? input.touched) && -f.z < entry.begin ? entry : original;
    }
    if (this.done && (this.current === shoulder || this.current === shorter)) {
      const next = this.used ? returnLine : original;
      this.reset();
      this.current = next;
    }
    const r = this.current;
    const previous = this.last;
    this.last = f.time;
    if (this.done) return '';
    const ahead = r.begin + f.z;
    if (ahead > 68) return '';
    if (ahead > 0) {
      if (ahead > -f.vz * 1.28 || !notice(f, r, true) || Math.abs(input.x) + Math.abs(input.y) > 0.12) return '';
      this.remaining = clamp(ahead / (-f.vz * 1.28));
      return 'bank';
    }
    if (this.start === null) {
      // Crossing time can fall between two rAFs. Check at the crossing
      // plane for slower displays, but never restart a cue on a late seek.
      if (
        previous === null ||
        f.time - previous > 0.15 ||
        ahead < Math.min(-2, f.vz * (f.time - previous) - 0.1) ||
        !notice(f, r, true) ||
        Math.abs(input.x) + Math.abs(input.y) > 0.15
      ) {
        this.done = true;
        return '';
      }
      this.start = f.time;
      // A late first release adds sideways drift. Shorten the return stroke
      // before its counter-bank can overshoot the far wall.
      if (r === returnLine) this.correction = Math.max(0, -f.vx - 2.15) * 12;
    }
    if (this.released === null) {
      const v = input.x * r.side;
      if (v > 0.04) this.used = true;
      const offAxis = v < -0.1 || Math.abs(input.y) > 0.17 || Math.abs(f.yaw) > 0.165;
      if (offAxis || showRelease(f, input, r, this.start, this.correction) || (this.used && v < 0.02)) {
        if (!this.used) {
          this.done = true;
          return '';
        }
        this.released = f.time;
      } else {
        this.remaining = clamp(
          Math.min(1 - (f.time - this.start) / (r.limit || 1.9), (r.goal - predict(f, input, r)) / (r.goal - r.base)),
        );
        return r.side < 0 ? 'left' : 'right';
      }
    }
    this.remaining = 0;
    if (f.time - this.released < 0.85) return 'release';
    this.done = true;
    return '';
  }
}
