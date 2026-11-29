// The run walks from a late-autumn afternoon into winter. A look is what the light, the ground and the
// air read for one stage; the stage decides it, never a fixed number of stages.
import * as THREE from 'three';
import { CHAPTERS } from '../data/chapters.js';

function look(o) {
  return Object.freeze({
    ...o,
    sun: new THREE.Color(o.sun),
    sky: new THREE.Color(o.sky),
    soil: new THREE.Color(o.soil),
    fog: new THREE.Color(o.fog),
    back: new THREE.Color(o.back),
    offset: new THREE.Vector3(...o.offset),
  });
}
// sun / sunPower / offset: the key light and where it stands. sky / soil / skyPower: the fill from above
// and below. frost + drift: how white the ground is when the stage starts and how much its waves add;
// rime + cap: the same on roofs and tree tops. snowfall: flakes a second around the camera.
export const SEASONS = {
  autumn: look({ sun: '#ffe3ae', sunPower: 2.32, offset: [-19, 32, 14], sky: '#ece5ff', soil: '#c2a2c4', skyPower: 1.34,
    env: 0.2, fog: '#f7ceb4', back: '#ffd7ac', vignette: 0.2, frost: 0, drift: 0, rime: 0, cap: 0, snowfall: 0 }),
  // First frost: a pale clear day, rime on the grass and the roofs.
  frost: look({ sun: '#fff1d8', sunPower: 2.26, offset: [-19, 32, 14], sky: '#e8edff', soil: '#c3aed0', skyPower: 1.4,
    env: 0.2, fog: '#f4d8c8', back: '#fbdfc6', vignette: 0.2, frost: 0.13, drift: 0.05, rime: 0.2, cap: 0.06, snowfall: 0 }),
  // Late-autumn evening: a lower, redder sun and lilac shade. About four fifths of the daylight, so the
  // road and the animals still read on a phone.
  dusk: look({ sun: '#ffb47c', sunPower: 1.9, offset: [-24, 26, 14], sky: '#d2c8f4', soil: '#aa90b8', skyPower: 1.22,
    env: 0.16, fog: '#e2ab97', back: '#e7a78c', vignette: 0.33, frost: 0.13, drift: 0.04, rime: 0.2, cap: 0.05, snowfall: 0 }),
  // The snow day: it falls from the first wave and lies deeper with every wave.
  snow: look({ sun: '#ffe9c8', sunPower: 2.24, offset: [-19, 32, 14], sky: '#eef1ff', soil: '#cbb8d6', skyPower: 1.42,
    env: 0.2, fog: '#f6dccf', back: '#fde2cc', vignette: 0.2, frost: 0.14, drift: 0.3, rime: 0.26, cap: 0.3, snowfall: 15 }),
};
const AUTUMN = 4; // The stages that keep the autumn afternoon.
const SETTLE = 12; // Waves until the snow lies fully where a stage has no last wave (the endless forest).

// The stage whose scenery shows: the endless forest is the whole map on its last day.
export const stageOf = (s) => (s.mode === 'endless' ? Math.max(s.chapter, CHAPTERS.length) : s.chapter);
// The last stage (and the endless forest) is the snow day, the stage after the autumn ones the first
// frost, whatever lies between the evening. A stage may name its own look (`season`) in the data.
export function seasonOf(s) {
  const stage = stageOf(s);
  const named = SEASONS[CHAPTERS[stage - 1]?.season];
  if (named) return named;
  return stage >= CHAPTERS.length ? SEASONS.snow : stage <= AUTUMN ? SEASONS.autumn
    : stage === AUTUMN + 1 ? SEASONS.frost : SEASONS.dusk;
}
// 0..1 through the waves of the stage.
export function stageProgress(s) {
  return Math.min(1, Math.max(0, (s.wave?.latestIndex ?? -1) + 1) / Math.max(1, s.wave?.total ?? SETTLE));
}
