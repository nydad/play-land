import { FrameBudget, handheld } from './quality.js';
import { Powder } from './powder.js';
import { picture } from './gfx.js';
import { library } from './lite-art.js';
import { TrackPainter } from './track2d.js';

// Browsers without WebGL can still rasterize the terrain and animation on
// another core. The main thread never waits for a drawing operation. There
// is one job in flight and at most one pending frame, so inputs do not queue
// behind stale frames. An identical synchronous renderer is kept as fallback.
export class LiteView extends TrackPainter {
  constructor(canvas, settings) {
    super();
    this.canvas = canvas;
    this.settings = settings;
    this.g = null;
    this.scale = 1;
    this.touch = handheld();
    this.budget = new FrameBudget();
    this.generation = 0;
    this.resize();
  }
  stopWorker() {
    if (this.worker) this.worker.terminate();
    this.worker = this.waiting = null;
    this.busy = false;
    if (this.sent) {
      const next = this.canvas.cloneNode(false);
      this.canvas.replaceWith(next);
      this.canvas = next;
      this.sent = false;
    }
    this.g = null;
    this.onSettled?.();
    this.onSettled = null;
  }
  clear() {
    this.stopWorker();
    this.ready = false;
    this.race = this.sprites = this.items = this.props = this.course = this.ground = this.riders = null;
  }
  resize() {
    const target = this.touch ? 400000 : this.settings.quality === 'low' ? 610000 : 786432;
    const d = Math.min(Math.sqrt(target / (innerWidth * innerHeight)), devicePixelRatio || 1, 2) * this.scale;
    const w = Math.max(1, Math.round(innerWidth * d)),
      h = Math.max(1, Math.round(innerHeight * d));
    if (this.g) this.size(w, h);
    else {
      this.w = w;
      this.h = h;
    }
  }
  async init(race, progress = () => {}) {
    this.clear();
    const c = race.course;
    this.configure(c);
    this.kit = race.kit || 0;
    const [pano, fir, riders, rock] = await Promise.all(
      [c.data.sky + '.webp', 'firs.webp', this.kit ? 'riders-' + this.kit + '.webp' : 'riders.webp', 'rocks.webp'].map(
        picture
      )
    );
    await document.fonts.load('italic 800 24px Race');
    progress(0.4);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    this.riders = riders;
    this.sprites = library(c, fir, rock);
    progress(0.57);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    this.ground = new Powder(c, pano, this.sprites);
    for (const k of ['snow', 'fir', 'treesLow', 'treesSmall', 'cabin', 'ramp', 'pad']) this.sprites[k] = null;
    progress(0.75);
    // Small-screen presentation needs only a single copy of the full atlas.
    if (
      typeof Worker !== 'undefined' &&
      typeof OffscreenCanvas !== 'undefined' &&
      typeof createImageBitmap === 'function' &&
      this.canvas.transferControlToOffscreen &&
      (navigator.hardwareConcurrency || 4) > 1 &&
      (!__TEST__ || !window.forceSync)
    ) {
      try {
        await this.loadWorker();
      } catch {
        this.stopWorker();
      }
    }
    progress(0.95);
    this.resize();
    if (!this.worker) this.direct();
    this.reset(race);
    this.ready = true;
  }
  direct() {
    this.g = this.canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    this.size(this.w, this.h);
  }
  async loadWorker() {
    const blob = new Blob([__LITE_WORKER__], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    try {
      const worker = (this.worker = new Worker(url));
      const ready = new Promise((resolve) => {
        const timer = setTimeout(() => resolve(false), 4700);
        worker.onmessage = (e) => {
          if (e.data.type === 'ready') {
            clearTimeout(timer);
            resolve(true);
          } else this.present(e.data);
        };
        worker.onerror = (e) => {
          e.preventDefault();
          clearTimeout(timer);
          resolve(false);
          if (this.worker !== worker) return;
          this.stopWorker();
          if (this.race) {
            this.direct();
            this.reset(this.race);
          }
        };
      });
      const sprites = {},
        transfers = [];
      for (const [key, image] of Object.entries(this.sprites)) {
        if (image) {
          sprites[key] = await createImageBitmap(image);
          transfers.push(sprites[key]);
        }
      }
      const riders = await createImageBitmap(this.riders);
      const canvas = this.canvas.transferControlToOffscreen();
      this.sent = true;
      worker.postMessage(
        { type: 'load', id: this.id, day: this.course.day, sprites, riders, ground: this.ground, canvas },
        [canvas, riders, ...transfers]
      );
      if (!(await ready)) this.stopWorker();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  reset(race, seeking = false) {
    this.generation++;
    if (!seeking) this.budget.reset();
    this.resetState(race);
    this.waiting = null;
    this.update(0, []);
    this.draw();
  }
  adaptive(ms) {
    if (this.worker && !this.drawMs) return;
    const work = this.worker ? Math.max(ms, this.drawMs) : ms;
    this.drawMs = 0;
    if (!this.budget.sample(work)) return;
    this.scale = (this.touch ? [1, 0.91, 0.829, 0.75, 0.671] : [1, 0.849, 0.708, 0.586, 0.51])[this.budget.level];
    this.resize();
  }
  bank(roll) {
    const border = 1 + Math.min(0.19, Math.abs(roll) * Math.max(this.w / this.h, this.h / this.w));
    this.canvas.style.transform = 'scale(' + border + ') rotate(' + -roll + 'rad)';
  }
  update(dt, events) {
    if (!this.worker) return super.update(dt, events);
    if (!this.waiting) this.waiting = { dt: 0, events: [] };
    this.waiting.dt += dt;
    this.waiting.events.push(...events);
  }
  draw() {
    if (!this.worker) {
      this.bank(this.roll);
      super.draw();
      return;
    }
    if (this.busy || !this.waiting) return;
    this.busy = true;
    const r = this.race;
    const riders = r.riders.map(({ plan, ...p }) => p);
    const race = { riders, shadow: r.shadow, time: r.time, finishTime: r.finishTime, shake: r.shake, done: r.done };
    const { dt, events } = this.waiting;
    this.waiting = null;
    this.worker.postMessage({
      type: 'render',
      generation: this.generation,
      race,
      dt: Math.min(0.13, dt),
      events,
      settings: { motion: this.settings.motion },
      w: this.w,
      h: this.h,
    });
  }
  present({ generation, roll, ms }) {
    if (generation === this.generation) {
      this.bank(roll);
      this.drawMs = ms;
    }
    this.busy = false;
    if (this.waiting) this.draw();
    else if (this.onSettled) {
      this.onSettled();
      this.onSettled = null;
    }
  }
  settled() {
    if (!this.worker || !this.busy) return Promise.resolve();
    return new Promise((resolve) => {
      this.onSettled = resolve;
    });
  }
}
