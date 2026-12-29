// Exercise the real Three.js chase camera without creating a WebGL context.
// Include the first launch, both alleys, steep descents, repeated mid-air
// steering and a player trying to skim the very outside of the course.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { COURSE } from '../src/course.js';
import { RaceView } from '../src/renderer.js';
import { Race } from '../src/race.js';
import { drive } from './drive.mjs';

const sizes = [
  [320, 920],
  [390, 844],
  [1280, 720],
  [844, 390],
];
const dt = 1 / 30;
function follow(race, w, h) {
  return {
    w,
    h,
    race,
    aim: {},
    settings: { motion: true },
    camera: new PerspectiveCamera(58, w / h, 0.05, 500),
    sky: { position: new Vector3(), material: { uniforms: { seconds: {} } } },
  };
}

let frames = 0;
const focus = new Vector3(),
  sample = new Vector3();
function check(view, mode) {
  const { race: r, camera: cam } = view;
  const p = r.me,
    c = r.course;
  RaceView.prototype.pose.call(view, dt);
  focus.set(c.center(p.s) + p.x, c.y(p.s, p.x) + p.deck + p.y + p.onRamp + 0.8, -p.s);
  sample.copy(focus).project(cam);
  const context = () => [c.data.name, view.w, view.h, 'mode', mode, 'm', p.s.toFixed(2)].join(' ');
  if (!(Math.abs(sample.x) < 0.83 && sample.y > -0.68 && sample.y < 0.56 && Math.abs(sample.z) < 1)) {
    assert.fail('Player outside the safe area at ' + context());
  }
  for (let i = 1; i <= 6; i++) {
    sample.copy(cam.position).lerp(focus, i / 7);
    const s = -sample.z,
      x = sample.x - c.center(s);
    if (c.floor(s, x) + c.ramp(s, x) > sample.y) assert.fail('Chase view blocked at ' + context());
  }
  frames++;
}
for (const { city, id } of COURSE) {
  if (!city) continue;
  for (let mode = 0; mode <= 4; mode++) {
    const r = new Race(id, 0, false);
    const views = sizes.map(([w, h]) => follow(r, w, h));
    r.release(1, 0);
    for (let i = 0; !r.done && i < 3700; i++) {
      const axis =
        mode === 0
          ? drive(r, 2, true)
          : mode === 1
            ? 0
            : mode === 2
              ? Math.sin(r.time * 3)
              : mode === 3
                ? Math.sin(r.time * 2.15)
                : Math.cos(r.time * 0.7);
      if (mode > 2 && i % 39 === 20) r.inputJump();
      if (mode > 1 && r.charge > 0.79) r.inputBoost();
      r.update(dt, axis);
      r.popEvents();
      for (const view of views) check(view, mode);
    }
    assert.ok(r.done);
  }
}
console.log('Chase camera OK across', frames, 'projected frames and', sizes.length, 'viewports');
