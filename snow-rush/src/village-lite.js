import { picture } from './gfx.js';
import { FrameBudget, handheld } from './quality.js';
import { VillageCanvas } from './village-canvas.js';
import { pictures } from './village-party.js';

// Low graphics still uses the physical camera and solid roof planes.
// Transfer just the moving characters and camera per frame, and only
// when the worker has finished the previous frame.
export class VillageLite {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.settings = settings;
    this.touch = handheld();
    this.budget = new FrameBudget();
    this.scale = 1;
    this.generation = 0;
    this.ready = false;
    this.callbacks = [];
    this.resize();
  }
  resize() {
    const budget = this.touch ? 408000 : 690000;
    const d = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(budget / (innerWidth * innerHeight))) * this.scale;
    this.w = Math.max(1, Math.round(innerWidth * d));
    this.h = Math.max(1, Math.round(innerHeight * d));
  }
  clear() {
    this.ready = false;
    this.stop();
    this.source = this.race = this.painter = null;
    this.flush();
  }
  reset(journey) {
    this.generation++;
    this.budget.reset();
    this.race = journey;
    this.dirty = true;
    this.draw();
  }
  get workerSource() {
    return typeof __VILLAGE_WORKER__ === 'undefined' ? null : __VILLAGE_WORKER__;
  }
  async init(journey, progress = () => {}) {
    this.clear();
    this.theme = journey.village.theme;
    this.kit = journey.kit || 0;
    const [sky, trees, riders] = await Promise.all([
      picture(pictures[this.theme]),
      picture('firs.webp'),
      picture(this.kit ? 'riders-' + this.kit + '.webp' : 'riders.webp'),
    ]);
    this.source = { sky, trees, riders };
    progress(0.42);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    if (
      typeof Worker !== 'undefined' &&
      typeof OffscreenCanvas !== 'undefined' &&
      typeof createImageBitmap === 'function' &&
      this.canvas.transferControlToOffscreen &&
      (navigator.hardwareConcurrency || 4) > 1 &&
      (!__TEST__ || !window.forceSync) &&
      this.workerSource
    ) {
      try {
        await this.boot();
      } catch {
        this.stop();
      }
    }
    progress(0.84);
    if (!this.worker) this.direct();
    this.resize();
    this.reset(journey);
    this.ready = true;
    progress(0.96);
  }
  direct() {
    const { sky, trees, riders } = this.source;
    this.painter = new VillageCanvas(this.canvas, this.theme, sky, trees, riders);
  }
  stop() {
    this.worker?.terminate();
    this.worker = null;
    this.busy = false;
    this.dirty = false;
    this.elapsed = 0;
    // A surface used for either a worker or a 2D context cannot be
    // transferred again, even if the previous worker was terminated.
    if (this.transferred || this.painter) {
      this.painter = null;
      const replacement = this.canvas.cloneNode(false);
      this.canvas.replaceWith(replacement);
      this.canvas = replacement;
      this.transferred = false;
    }
  }
  async boot() {
    const url = URL.createObjectURL(new Blob([this.workerSource], { type: 'text/javascript' }));
    try {
      const { sky, trees, riders } = this.source;
      const [s, f, p] = await Promise.all([
        createImageBitmap(sky),
        createImageBitmap(trees),
        createImageBitmap(riders),
      ]);
      const canvas = this.canvas.transferControlToOffscreen();
      this.transferred = true;
      const worker = (this.worker = new Worker(url));
      const good = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => resolve(false), 7000);
        const finish = (ok) => {
          clearTimeout(timer);
          resolve(ok);
        };
        worker.onmessage = ({ data }) => {
          if (this.worker !== worker) return;
          if (data.type === 'ready') finish(true);
          else if (data.type === 'present') this.present(data);
        };
        worker.onerror = (e) => {
          e.preventDefault();
          finish(false);
          if (this.worker !== worker) return;
          this.stop();
          if (this.ready && this.race) {
            this.direct();
            this.reset(this.race);
          }
        };
        try {
          worker.postMessage({ type: 'init', canvas, theme: this.theme, sky: s, trees: f, riders: p }, [
            canvas,
            s,
            f,
            p,
          ]);
        } catch (e) {
          clearTimeout(timer);
          reject(e);
        }
      });
      if (!good) this.stop();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  adaptive(ms) {
    if (this.worker && !this.elapsed) return;
    const interval = this.worker ? Math.max(ms, this.elapsed) : ms;
    this.elapsed = 0;
    if (!this.budget.sample(interval)) return;
    this.scale = [1, 0.89, 0.775, 0.662, 0.55][this.budget.level];
    this.resize();
  }
  project(x, y, z) {
    return this.race.lens.project(x, y, z);
  }
  slingProjection() {
    return this.race.lens.slingProjection(this.race);
  }
  update() {
    this.dirty = true;
  }
  draw() {
    if (!this.dirty || this.busy || !this.race) return;
    this.dirty = false;
    const { me, lens, companions, treasures, found, tracking, highlight, seconds, trail, aiming, done } = this.race;
    const { eye, forward, up, right, yaw, pitch, focal, h } = lens;
    const frame = {
      type: 'draw',
      generation: this.generation,
      lens: { eye, forward, up, right, yaw, pitch, focal, h },
      me,
      companions,
      treasures,
      found,
      tracking,
      highlight,
      time: seconds,
      trail,
      aiming,
      done,
      motion: this.settings.motion,
      w: this.w,
      h: this.h,
    };
    if (this.worker) {
      this.busy = true;
      this.worker.postMessage(frame);
    } else {
      this.painter.render(frame);
      this.flush();
    }
  }
  present({ generation, ms }) {
    if (generation === this.generation) this.elapsed = ms;
    this.busy = false;
    if (this.dirty) this.draw();
    else this.flush();
  }
  flush() {
    for (const callback of this.callbacks) callback();
    this.callbacks.length = 0;
  }
  settled() {
    return this.busy ? new Promise((resolve) => this.callbacks.push(resolve)) : Promise.resolve();
  }
}
