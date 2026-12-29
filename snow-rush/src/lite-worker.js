import { Course } from './course.js';
import { Powder } from './powder.js';
import { TrackPainter } from './track2d.js';

const view = new TrackPainter();
let generation = -1;
self.onmessage = ({ data }) => {
  const { type } = data;
  if (type === 'load') {
    view.canvas = data.canvas;
    view.g = view.canvas.getContext('2d', { alpha: false, desynchronized: true, willReadFrequently: true });
    if (!view.g) throw Error('No offscreen 2D context');
    view.riders = data.riders;
    view.sprites = data.sprites;
    view.ground = Object.assign(Object.create(Powder.prototype), data.ground);
    view.configure(new Course(data.id, data.day));
    self.postMessage({ type: 'ready' });
    return;
  }
  if (type !== 'render') return;
  const t = performance.now(),
    race = data.race;
  view.settings = data.settings;
  race.course = view.course;
  race.me = race.riders[0];
  if (generation !== data.generation) {
    generation = data.generation;
    view.resetState(race);
  }
  // Only the newest positional state is drawn. The camera and effects keep
  // the full elapsed time, even if the simulation ran several input steps.
  view.race = race;
  if (view.w !== data.w || view.h !== data.h) view.size(data.w, data.h);
  view.update(data.dt, data.events);
  view.draw();
  self.postMessage({ type: 'present', generation, roll: view.roll, sling: view.sling, ms: performance.now() - t });
};
