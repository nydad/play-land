import { Race } from '../src/race.js';
import { RaceView } from '../src/renderer.js';
window.launch = async (id, quality) => {
  const canvas = document.createElement('canvas');
  document.body.appendChild(canvas);
  canvas.style = 'display:block;width:100vw;height:100vh';
  const race = new Race(id),
    view = new RaceView(canvas, { quality, motion: true });
  const now = performance.now();
  await view.init(race);
  console.log('Init ms', Math.round(performance.now() - now));
  window.view = view;
  window.race = race;
  window.testFrame = (s, options = {}) => {
    race.time = options.time ?? Math.max(0, s / 40);
    for (const [i, p] of race.riders.entries()) {
      p.s = s + (i ? [0, 5.3, 8.5, 13, 19, 27][i] : 0);
      p.v = race.time <= 0 ? 0 : 39;
      p.x = [0, -4, 4.5, -1.3, 7, -7][i];
      p.steer = 0;
      p.onRamp = race.course.ramp(p.s, p.x);
      p.deck = race.course.deck(p.s, p.x);
      p.y = p.air = p.boostEase = p.vy = p.spin = p.carve = p.boost = 0;
    }
    Object.assign(race.me, options);
    race.aiming = false;
    if (race.time === -0.001) race.aim();
    view.update(0, []);
    view.draw();
    console.log('Render', JSON.stringify(view.gl.info.render));
    return canvas.toDataURL('image/jpeg', 0.95);
  };
  window.bench = async (frames) => {
    const start = performance.now();
    for (let i = 0; i < frames; i++) {
      await new Promise(requestAnimationFrame);
      race.update(1 / 60, 0.2);
      view.update(1 / 60, race.popEvents());
      view.draw();
    }
    return { ms: (performance.now() - start) / frames, gpu: view.gl.info.memory };
  };
};
