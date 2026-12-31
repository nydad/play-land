import { clamp, lerp } from '../math.js';
import { SUITS } from '../flight/pilot-canvas.js';
import { SITES } from './world.js';

const preferences = 'wing.dive.pilot.v2';
const log = 'wing.dive.log.v2';
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* Private windows can disable storage. */
  }
}
export const defaults = {
  site: 0,
  kit: 0,
  first: false,
  assist: true,
  autoDeploy: true,
  guide: true,
  challenges: true,
  motion: true,
  sound: true,
  music: false,
  hud: true,
  fps: false,
  sensitivity: 1,
  reverse: false,
};
export function loadPreferences() {
  const src = read(preferences, {});
  const opt = { ...defaults };
  for (const k in defaults) if (typeof src[k] === typeof opt[k] && typeof opt[k] === 'boolean') opt[k] = src[k];
  if (Number.isInteger(src.site) && src.site >= 0 && src.site < SITES.length) opt.site = src.site;
  if (Number.isInteger(src.kit) && src.kit >= 0 && src.kit < SUITS.length) opt.kit = src.kit;
  if ([0.65, 1, 1.35].includes(src.sensitivity)) opt.sensitivity = src.sensitivity;
  return opt;
}
export const storePreferences = (opt) => save(preferences, opt);
function logBook() {
  const value = read(log, {});
  return typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export function siteLog(id, book = logBook()) {
  const s = book[id] || {};
  const records = { jumps: 0, landings: 0, precision: null, distance: 0, peak: 0, duration: 0, near: 0 };
  for (const k in records) {
    if (!Number.isFinite(s[k]) || s[k] < 0) continue;
    if ((k === 'jumps' || k === 'landings') && !Number.isSafeInteger(s[k])) continue;
    records[k] = s[k];
  }
  return records;
}

export function logFlight(id, f, continued = false) {
  const book = logBook();
  const data = siteLog(id, book);
  if (!continued) data.jumps++;
  let improved = false;
  if (f.landing) {
    data.landings++;
    if (data.precision == null || data.precision > f.landing.error) {
      data.precision = f.landing.error;
      improved = true;
    }
    data.distance = Math.max(data.distance, f.distance);
    data.duration = Math.max(data.duration, f.airTime);
    if (Number.isFinite(f.nearDistance)) data.near = Math.max(data.near, f.nearDistance);
    data.peak = Math.max(data.peak, f.maxSpeed);
  }
  book[id] = data;
  save(log, book);
  return { data, improved };
}

// Samples are stored in one reusable block. Interpolate the unwrapped heading
// and attitude, never re-simulate a replay from keyboard or pointer timings.
const channels = [
  'x',
  'y',
  'z',
  'vx',
  'vy',
  'vz',
  'v',
  'vertical',
  'horizontal',
  'glide',
  'pitch',
  'yaw',
  'bank',
  'path',
  'airPath',
  'phaseTime',
  'time',
  'clearance',
  'terrainDistance',
  'terrainSide',
  'nearDistance',
  'passes',
  'passMask',
  'passSpeed',
  'passTime',
  'g',
  'tuck',
  'flare',
  'rollRate',
  'opening',
  'aoa',
  'airTime',
  'distance',
  'heightLoss',
  'maxSpeed',
  'minClearance',
  'brake',
  'slip',
  'separation',
];
const phases = ['ready', 'exit', 'flight', 'opening', 'canopy', 'landed', 'crashed'];
const passIndex = channels.indexOf('passes'),
  lastPass = channels.indexOf('passTime');
const width = channels.length + 5;
const capacity = 8192;
export class Trace {
  constructor() {
    // A rounded-up Float32 timestamp can postpone a phase change by one
    // frame when seeking directly to an event. Keep timestamps separately.
    this.times = new Float64Array(capacity);
    this.data = new Float32Array(width * capacity);
    this.reset();
  }
  reset() {
    this.length = 0;
    this.duration = 0;
    this.next = 0;
    this.gap = 1 / 60;
    this.track = [];
    this.trackTime = 0;
    this.last = null;
    this.lastPass = 0;
    this.impact = null;
  }
  // Keep both sides of phase changes when thinning a long canopy flight.
  compact() {
    const { data, times } = this;
    let to = 1;
    for (let i = 1; i < this.length; i++) {
      const from = i * width;
      if (
        i % 2 &&
        i < this.length - 1 &&
        data[from] === data[from - width] &&
        data[from] === data[from + width] &&
        data[from + 5 + passIndex] === data[from - width + 5 + passIndex]
      )
        continue;
      data.copyWithin(to * width, from, from + width);
      times[to++] = times[i];
    }
    this.length = to;
    this.gap *= 2;
  }

  push(f, force = false) {
    const stop = f.phase === 'landed' || f.phase === 'crashed';
    const when = f.time + (stop ? f.phaseTime : 0);
    if (when < this.duration || !Number.isFinite(when)) return;
    const changed = this.last !== f.phase || this.lastPass !== f.passes;
    if (!changed && !force && when + 1e-8 < this.next) return;
    // A manual deploy can arrive between frames, at the same simulation
    // time. Replace the last sample so the exact seek shows the pull.
    if (this.length && when === this.duration) {
      this.length--;
      if (this.track.length && this.track[this.track.length - 1].time === f.time && !stop) this.track.pop();
    }
    if (this.length === capacity) this.compact();
    this.last = f.phase;
    this.lastPass = f.passes;
    if (f.impact) this.impact = f.impact;
    const data = this.data;
    this.times[this.length] = this.duration = when;
    const i = this.length++ * width;
    data[i] = phases.indexOf(f.phase);
    data[i + 1] = f.stalled ? 1 : 0;
    data[i + 2] = f.wind.x;
    data[i + 3] = f.wind.y;
    data[i + 4] = f.wind.z;
    for (let j = 0; j < channels.length; j++) {
      const value = f[channels[j]];
      data[i + j + 5] = Number.isFinite(value) ? value : 0;
    }
    this.next = (changed || when > this.next + this.gap ? when : this.next) + this.gap;
    if (when >= this.trackTime || force || changed) {
      this.track.push({ x: f.x, y: f.y, z: f.z, time: f.time });
      this.trackTime = when + 0.45;
    }
  }

  // The next samples replace the missed attempt, even when a long
  // parachute ride has already compacted the previous recording.
  branch(f) {
    while (this.length && this.times[this.length - 1] >= f.time - 1e-9) this.length--;
    while (this.track.length && this.track[this.track.length - 1].time >= f.time - 1e-9) this.track.pop();
    this.duration = this.length ? this.times[this.length - 1] : 0;
    this.impact = null;
    this.last = null;
    this.next = this.trackTime = f.time;
    this.push(f, true);
  }

  sample(time, out = {}) {
    if (!this.length) return null;
    const { data, times } = this;
    time = clamp(time, times[0], this.duration);
    let l = 0,
      r = this.length - 1;
    while (l + 1 < r) {
      const p = (l + r) >> 1;
      if (times[p] > time) r = p;
      else l = p;
    }
    if (time >= times[r]) l = r;
    const a = l * width,
      b = r * width;
    const t = l === r ? 0 : (time - times[l]) / (times[r] - times[l]);
    out.phase = phases[data[a]];
    out.stalled = !!data[a + 1];
    out.impact = out.phase === 'crashed' ? this.impact : null;
    const wind = out.wind || (out.wind = {});
    wind.x = lerp(data[a + 2], data[b + 2], t);
    wind.y = lerp(data[a + 3], data[b + 3], t);
    wind.z = lerp(data[a + 4], data[b + 4], t);
    for (let j = 0; j < channels.length; j++) {
      const field = channels[j];
      out[field] =
        j >= passIndex && j <= lastPass
          ? data[a + j + 5]
          : field === 'phaseTime' && data[a] !== data[b]
            ? data[a + j + 5] + time - times[l]
            : lerp(data[a + j + 5], data[b + j + 5], t);
    }
    return out;
  }
}

// Durations are in milliseconds. The live meter reports its recent window,
// the benchmark provides enough space for an entire pass at once.
export class Cadence {
  constructor(size = 240) {
    this.work = new Float32Array(size);
    this.times = new Float64Array(size);
    this.sortable = new Float64Array(size);
    this.reset();
  }
  reset() {
    this.last = null;
    this.index = 0;
    this.count = 0;
    this.frames = 0;
  }
  sample(now, work = 0) {
    if (!Number.isFinite(now) || (this.last !== null && now <= this.last)) return;
    if (this.last !== null) {
      this.work[this.index] = Number.isFinite(work) && work > 0 ? work : 0;
      this.times[this.index] = now - this.last;
      this.index = (this.index + 1) % this.work.length;
      this.count = Math.min(this.count + 1, this.times.length);
    }
    this.last = now;
    this.frames++;
  }
  summary() {
    if (!this.count) return { hz: 0, p95: 0, cpu: 0, long: 0, count: 0 };
    let ms = 0,
      cpu = 0,
      long = 0;
    for (let i = 0; i < this.count; i++) {
      ms += this.times[i];
      cpu += this.work[i];
      // Avoid labeling a 25 ms frame long due to fractional rAF roundoff.
      long += this.times[i] > 25 + 1e-7 ? 1 : 0;
      this.sortable[i] = this.times[i];
    }
    const sorted = this.sortable.subarray(0, this.count).sort();
    return {
      hz: (1000 * this.count) / ms,
      p95: sorted[Math.ceil(this.count * 0.95) - 1],
      cpu: cpu / this.count,
      long,
      count: this.count,
    };
  }
}
