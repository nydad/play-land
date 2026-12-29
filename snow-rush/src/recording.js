// Exact played inputs, with a small simulation checkpoint every 0.75 s.
// No canvases, WebGL geometry, sound or video are copied to the tape.
import { capturePose } from './ghost.js';
export const STEP = 1 / 120;
const INTERVAL = 90;
const state = [
  'time',
  'place',
  'charge',
  'combo',
  'comboTime',
  'highCombo',
  'shake',
  'flash',
  'warp',
  'finishTime',
  'finishPlace',
  'finishOrder',
  'jumps',
  'turboPressed',
  'startPress',
  'buffer',
  'sector',
  'started',
  'lights',
];
export class Recording {
  constructor(id, seed, day = 0) {
    this.day = day;
    this.id = id;
    this.seed = seed;
    this.axes = [];
    this.presses = [];
    this.index = [];
    this.marks = [];
    this.poses = [];
    this.rushes = 0;
    this.takeoff = -1;
  }
  press(kind) {
    this.presses.push({ tick: this.axes.length, kind });
  }
  frame(r, axis) {
    const tick = this.axes.push(axis);
    if (tick % 6 === (this.sling ? 1 : 0) && r.time > -1e-7 && !r.done) capturePose(this.poses, r.me);
    if (!r.started) return;
    if (r.me.hang > 1.04 && r.me.air && this.takeoff !== r.me.jumpTime) {
      this.takeoff = r.me.jumpTime;
      this.marks.push({ tick, kind: 'jump' });
    }
    if (r.stats.rushes > this.rushes) {
      this.rushes = r.stats.rushes;
      this.marks.push({ tick, kind: 'rush' });
    }
    if (tick % INTERVAL !== 0) return;
    const data = {};
    for (const k of state) data[k] = r[k];
    this.index.push({
      tick,
      next: this.presses.length,
      data,
      riders: r.riders.map((a) => ({ ...a })),
      stats: { ...r.stats },
      splits: r.splits.slice(),
      used: Uint8Array.from(r.course.items, (o) => (o.used ? 1 : 0)),
    });
  }
  get ticks() {
    return this.axes.length;
  }
}
