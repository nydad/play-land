import { STEP } from './recording.js';
import { Race, START_TIME } from './race.js';
import { clamp } from './course.js';

// Use the original physics clock even at half or double playback speed.
// Checkpoints are taken after launch, when all seeded AI choices are known.
export class Replay {
  constructor(run) {
    this.tape = run.tape;
    this.kit = run.kit || 0;
    this.trail = run.trail || 0;
    this.start = this.tape.sling ? 0 : Math.min(this.tape.ticks, Math.round((START_TIME - 0.22) / STEP));
    this.duration = (this.tape.ticks - this.start) * STEP;
    this.init();
    this.seek(0);
  }
  init() {
    this.race = new Race(this.tape.id, this.tape.seed, false, this.tape.day);
    this.race.kit = this.kit;
    this.race.trail = this.trail;
    if (this.tape.sling) this.race.release(this.tape.sling.power, this.tape.sling.direction);
    this.tick = 0;
    this.next = 0;
    this.acc = 0;
  }
  restore(point) {
    const r = this.race;
    Object.assign(r, point.data);
    // Immutable steering plans can be shared. Position and launch state cannot.
    r.riders = point.riders.map((o) => ({ ...o }));
    r.me = r.riders[0];
    r.stats = { ...point.stats };
    r.splits = point.splits.slice();
    for (let i = 0; i < point.used.length; i++) r.course.items[i].used = !!point.used[i];
    this.tick = point.tick;
    this.next = point.next;
    r.messages.length = 0;
  }
  advance(end) {
    const a = this.tape,
      r = this.race;
    while (this.tick < end) {
      while (this.next < a.presses.length && a.presses[this.next].tick === this.tick) {
        if (a.presses[this.next++].kind === 1) r.inputJump();
        else r.inputBoost();
      }
      r.step(STEP, a.axes[this.tick++]);
    }
  }
  go(tick) {
    const a = this.tape;
    this.acc = 0;
    const end = clamp(Math.round(tick), 0, a.ticks);
    let k = a.index.length - 1;
    while (k >= 0 && a.index[k].tick > end) k--;
    if (k >= 0) this.restore(a.index[k]);
    else this.init();
    this.advance(end);
    this.race.popEvents();
  }
  seek(seconds) {
    this.go(this.start + clamp(seconds, 0, this.duration) / STEP);
  }
  update(dt) {
    this.acc += dt;
    const n = Math.floor(this.acc / STEP + 1e-9);
    this.acc -= n * STEP;
    this.advance(Math.min(this.tick + n, this.tape.ticks));
    return this.race.popEvents();
  }
  get position() {
    return (this.tick - this.start) * STEP;
  }
  get ended() {
    return this.tick >= this.tape.ticks;
  }
}
