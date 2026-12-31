import { clamp, lerp } from '../math.js';
import { knife, KnifeCue } from './knife.js';
import { TowerCue } from './tower-cue.js';
import { insideTunnel } from './sandstone.js';
import { applyCheckpoint, saveCheckpoint } from './recovery.js';

// Flight times are seconds since takeoff. All bounds are northing (-z) in m.
export const LINES = [
  { ...knife, id: 'knife', side: 0.58 },
  {
    id: 'towers',
    site: 3,
    start: 44.3,
    finish: 2410,
    goal: 20,
    right: [2006, 2106],
    left: [2280, 2380],
    side: 0.55,
  },
  { id: 'mesa', site: 1, start: 29.5, finish: 1515, goal: 200, mouth: 1340, exit: 1440 },
];

// One full-precision entry per loaded world. A new site, contact field or
// glide setting requires a new run-in. A retry reuses the exact same pose.
const entries = new WeakMap();
function approach(f, line) {
  const { world, assist, autoDeploy } = f;
  const { contacts } = world;
  const saved = entries.get(world);
  if (
    saved?.line === line &&
    saved.assist === assist &&
    saved.autoDeploy === autoDeploy &&
    saved.contacts === contacts
  ) {
    applyCheckpoint(f, saved.snapshot);
    return;
  }
  if (f.phase === 'ready') f.start();
  for (const [begin, end, x, y] of line.setup ?? []) {
    f.update(begin - f.time);
    f.update(end - f.time, x, y);
  }
  f.update(line.start - f.time);
  f.popEvents();
  if (f.phase === 'flight') entries.set(world, { line, assist, autoDeploy, contacts, snapshot: saveCheckpoint(f) });
}

const neutral = { x: 0, y: 0, left: null, analog: true };

// The pilot still needs to dive and pull up. These times include a quarter
// second of reaction time and the stick travel or keyboard pressure ramp.
class MesaCue {
  update(f) {
    // Without glide assistance the same exit reaches this canyon about
    // half a second sooner. Move only the instrument's timings.
    const t = f.time + (f.assist ? 0 : 0.5) + 1e-7;
    if (t < 31.1) {
      this.remaining = (31.1 - t) / 1.6;
      return 'ready';
    }
    if (t < 35.02) {
      this.remaining = (35.02 - t) / 3.92;
      return 'up';
    }
    if (t < 37.12) {
      this.remaining = (37.12 - t) / 2.1;
      return 'down';
    }
    this.remaining = 0;
    return t < 37.92 ? 'release' : '';
  }
}

function meters(from, to, bounds) {
  return Math.max(0, Math.min(to, bounds[1]) - Math.max(from, bounds[0]));
}

export class Section {
  constructor(line) {
    this.line = line;
    this.tick = this.observe.bind(this);
    this.reset();
  }

  reset() {
    const id = this.line.id;
    this.cue = id === 'knife' ? new KnifeCue() : id === 'towers' ? new TowerCue() : new MesaCue();
    this.done = this.won = this.timedOut = false;
    this.markA = this.markB = this.entered = false;
    this.advice = '';
    this.remaining = this.missed = this.right = this.left = this.peak = this.score = 0;
    this.gap = this.rightGap = this.leftGap = this.boreGap = Infinity;
    this.tight = false;
  }

  enter(f) {
    if (f.world.theme !== this.line.site || f.time !== 0)
      throw new Error('Expected a fresh flight on the selected site');
    this.reset();
    approach(f, this.line);
    this.entry = this.north = -f.z;
    this.x = f.x;
    this.y = f.y;
    this.peak = f.v * 3.6;
    this.gap = f.terrainDistance;
    if (f.phase !== 'flight') this.done = true;
    else this.prompt(f, neutral);
    return this;
  }

  prompt(f, input) {
    this.advice = this.cue.update(f, input);
    this.remaining = this.advice ? clamp(this.cue.remaining) : 0;
  }

  step(f, dt, input = neutral) {
    if (this.done) return;
    if (f.phase === 'flight') f.update(dt, input.x, input.y, this.tick);
    if (f.phase !== 'flight') this.done = true;
    if (!this.done) this.prompt(f, input);
    else {
      this.advice = '';
      this.remaining = 0;
    }
  }

  crosses(f, n, plane) {
    if (this.north >= plane || n < plane) return false;
    const t = (plane - this.north) / (n - this.north);
    return insideTunnel(lerp(this.x, f.x, t), lerp(this.y, f.y, t), plane);
  }

  observe(f) {
    const line = this.line;
    this.timedOut = f.time - line.start >= 30 - 1e-8;
    if (f.phase !== 'flight' || this.timedOut) {
      this.done = true;
      return true;
    }
    const n = -f.z;
    this.peak = Math.max(this.peak, f.v * 3.6);
    this.gap = Math.min(this.gap, f.terrainDistance);
    if (n <= this.north) return false;
    if (line.id === 'mesa') {
      if (n >= 1310 && n <= 1470) this.boreGap = Math.min(this.boreGap, f.terrainDistance);
      if (this.crosses(f, n, line.mouth)) this.right = 1;
      if (this.right && this.crosses(f, n, line.exit)) this.left = 1;
    } else if (f.terrainDistance <= 10) {
      // Only the inward-facing glass counts, never the opposite side of
      // the street or a roof crossed above the building.
      const city = line.id === 'towers';
      if (f.terrainSide > line.side && (!city || (f.x >= -4 && f.x <= 6 && f.y <= 1345))) {
        const length = meters(this.north, n, line.right);
        this.right += length;
        if (length) this.rightGap = Math.min(this.rightGap, f.terrainDistance);
      }
      if (f.terrainSide < -line.side && (!city || (f.x >= -39 && f.x <= -29 && f.y <= 1232))) {
        const length = meters(this.north, n, line.left);
        this.left += length;
        if (length) this.leftGap = Math.min(this.leftGap, f.terrainDistance);
      }
    }
    // Count only newly reached northing. A turn back through a gate can't
    // earn the same metres twice.
    this.north = n;
    this.x = f.x;
    this.y = f.y;
    if (n < line.finish) return false;

    this.done = true;
    if (line.id === 'mesa') this.missed = !this.right ? 1 : !this.left || this.peak < line.goal ? 2 : 0;
    else this.missed = this.right < line.goal ? 1 : this.left < line.goal ? 2 : 0;
    this.won = this.missed === 0;
    if (this.won) {
      this.tight =
        line.id === 'mesa' ? this.peak >= 220 && this.boreGap <= 4 : this.rightGap <= 3 && this.leftGap <= 3;
      const value = line.id === 'mesa' ? this.peak : this.right + this.left;
      this.score = Math.round(value * 10) / 10;
    }
    return true;
  }
}
