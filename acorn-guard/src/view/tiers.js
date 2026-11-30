// Automatic graphics as a plain policy, so a phone's choice can be tested without WebGL.
//
// A rung is [level, hz]. The level is the Stage's cost level (renderer.js apply): 0 ambient occlusion, bloom and
// anti-aliasing, 1 no occlusion, 2 no bloom, 3 no anti-aliasing, 4 pixel ratio 1, 5 shadows at 30 Hz, 6 the crowded
// field (fewer particles, labels and leaves). hz is how often a frame is presented. A device that cannot hold 60 Hz at
// level 4 presents at a steady 30 Hz before the art gets any cheaper: an even 33 ms reads as smoother than a mix of 17,
// 33 and 50 ms frames, and it halves the HUD, scene and canvas work per second.
export const RUNGS = [[0, 60], [1, 60], [2, 60], [3, 60], [4, 60], [4, 30], [5, 30], [6, 30]];
export const LAST_RUNG = RUNGS.length - 1;
// Rungs a phone starts on: a low-end phone (four cores or fewer, or 4 GB or less) goes straight to pixel ratio 1.
export const PHONE_START = 2, LOW_END_START = 4;

const SPAN = 32;                // histogram bins per nominal frame interval
const BINS = 3 * SPAN + 1;      // frames longer than three intervals share the last bin
const DOWN = 1.26;              // p95 past 21 ms at 60 Hz (the old rule), measured in intervals
const UP = 1.08;                // p95 within 18 ms at 60 Hz
const LATE = 1.25;              // a frame later than 20.8 ms at 60 Hz missed its deadline
const WINDOW = 2;               // seconds per decision

// A device that comes back starts one rung better than the rung its last session ended on. That rung is where the busiest
// moment of the session pushed the governor, not what the device holds all the time, and the two directions are not
// symmetric: measured on the throttled phone (tools/bench-player.mjs --tier --early), a rung too high is given up within one
// two-second window (0.4 s to 4.4 s for one to three rungs), while a rung too low is climbed back at 20 s a rung at best
// (a failed climb doubles the wait). So the lift costs a heavy window at worst and saves the slow climb.
export const RETURN_LIFT = 1;
export function startRung({ mobile = false, saved = null, lowEnd = false, floor = 0 } = {}) {
  const wanted = Number.isInteger(saved) && saved >= 0 && saved <= LAST_RUNG ? saved - RETURN_LIFT :
    mobile ? (lowEnd ? LOW_END_START : PHONE_START) : floor;
  return Math.max(floor, Math.min(LAST_RUNG, wanted));
}

export class Governor {
  constructor({ floor = 0, start = floor, restoreAfter = 20 } = {}) {
    this.floor = floor;
    this.rung = Math.max(floor, Math.min(LAST_RUNG, start));
    this.firstRestore = restoreAfter;
    this.bins = new Uint16Array(BINS);
    this.failedRestores = new Uint8Array(LAST_RUNG + 1);
    this.restoreAfter = restoreAfter;
    this.clear();
    this.restored = false;
    this.good = 0;
  }
  get level() { return RUNGS[this.rung][0]; }
  get hz() { return RUNGS[this.rung][1]; }
  clear() {
    this.samples = this.missed = this.elapsed = 0;
    this.bins.fill(0);
  }
  // dt: seconds this presentation took, never less than one interval. Returns true when the rung changed.
  sample(dt) {
    if (!(dt > 0)) return false;
    const nominal = 1 / this.hz;
    this.bins[Math.min(BINS - 1, Math.round(dt / nominal * SPAN))]++;
    this.elapsed += dt;
    this.samples++;
    if (dt > LATE * nominal) this.missed++;
    if (this.elapsed < WINDOW) return false;
    let count = 0, p95 = 0;
    const cutoff = Math.ceil(this.samples * 0.95);
    for (; p95 < BINS - 1; p95++) {
      count += this.bins[p95];
      if (count >= cutoff) break;
    }
    const ratio = p95 / SPAN, miss = this.missed / this.samples;
    let changed = false;
    if (ratio > DOWN || miss > 0.08) {
      if (this.restored) {
        this.failedRestores[this.rung]++;
        this.restoreAfter = Math.min(120, this.restoreAfter * 2);
      }
      if (this.rung < LAST_RUNG) { this.rung++; changed = true; }
      this.good = 0;
      this.restored = false;
    } else if (ratio <= UP && miss < 0.02) {
      this.restored = false;
      this.good += this.elapsed;
      if (this.rung > this.floor && this.failedRestores[this.rung - 1] < 2 && this.good >= this.restoreAfter) {
        this.rung--;
        changed = true;
        this.restored = true;
        this.good = 0;
      }
    } else this.good = 0;
    this.clear();
    return changed;
  }
}

// What a graphics setting means at start. Only 'auto' hands the rung to a governor; 'low' and 'high' never move.
export function planQuality({ quality = 'auto', mobile = false, saved = null, lowEnd = false, floor = 0 } = {}) {
  if (quality === 'low') return { level: 5, hz: 60, governor: null };
  if (quality !== 'auto') return { level: floor, hz: 60, governor: null };
  const governor = new Governor({ floor, start: startRung({ mobile, saved, lowEnd, floor }) });
  return { level: governor.level, hz: governor.hz, governor };
}
