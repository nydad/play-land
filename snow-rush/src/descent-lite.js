import { VillageLite } from './village-lite.js';
import { DescentCanvas } from './descent-canvas.js';

// Keep graphics optional. The same world and camera drive the worker,
// an unthreaded 2D surface and recovery from a lost graphics context.
export class DescentLite extends VillageLite {
  get workerSource() {
    return typeof __DESCENT_WORKER__ === 'undefined' ? null : __DESCENT_WORKER__;
  }
  direct() {
    const { sky, trees, riders } = this.source;
    this.painter = new DescentCanvas(this.canvas, this.theme, sky, trees, riders);
  }
  draw() {
    if (!this.dirty || this.busy || !this.race) return;
    this.dirty = false;
    const { me, lens, seconds, trail, aiming, done, prediction, taken } = this.race;
    const { eye, forward, up, right, yaw, pitch, roll, focal, h } = lens;
    const frame = {
      type: 'draw',
      descent: true,
      village: true,
      warp: this.race.warp,
      finishTime: this.race.finishTime,
      generation: this.generation,
      lens: { eye, forward, up, right, yaw, pitch, roll, focal, h },
      me,
      time: seconds,
      taken,
      prediction,
      trail,
      aiming,
      done,
      motion: this.settings.motion,
      w: this.w,
      h: this.h,
      level: this.budget.level,
    };
    if (this.worker) {
      this.busy = true;
      this.worker.postMessage(frame);
    } else {
      this.painter.render(frame);
      this.flush();
    }
  }
}
