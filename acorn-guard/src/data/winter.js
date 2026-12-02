// 3.2.0 arc: how the world shows the winter. View-only numbers: the simulation never reads this file.
//
//   SNOW   the depth of the snow on the ground (the ground shader's `snow`, 0 bare to 1 white): stages 1-4 stay autumn, stage 5 builds it up
//          from `open` to `hold` over its waves (as before), stages 6-8 keep `hold`, and stages 9-20 deepen it in a straight line to `deep`.
//          The endless forest keeps the stage-5 build-up it always had.
//   LOOKS  what each omen rule does to the light and the ground while it rules (view/mood.js blends the looks in over TWIST.blend s when a
//          rule starts, the twist at wave 4 included, and out when it ends). Only existing parameters move: the fog and the sky colour, the
//          hemisphere and sun light, the picture's saturation, the ground shader (an icy road, a frosty sheen, a cold grey, a violet dusk, a thawed
//          road), the falling snow's sideways drift and speed, the ambient leaves' colour, the lamps' glow. No look adds geometry.
//   On the phone tier (view/mood.js: `rich` false) the looks use light and colour only (no extra glow sprites), as docs/PERFORMANCE.md asks.
import { AUTHORED_STAGES, STORY_STAGES } from './late.js';
// The picture's colour grade as the post pass makes it (view/postfx.js); the mood adds to its saturation and takes it back.
export const GRADE = Object.freeze({ saturation: 0.075 });
export const SNOW = Object.freeze({ from: 5, open: 0.09, hold: 0.4, holdTo: AUTHORED_STAGES, deep: 0.75, deepAt: STORY_STAGES });
// The snow depth of a story stage (`progress`: how far through its waves the stage is, 0-1) or of the endless forest (stage 5's build-up).
export function snowDepth(stage, progress, endless = false) {
  if (endless || stage === SNOW.from) return SNOW.open + (SNOW.hold - SNOW.open) * Math.min(1, Math.max(0, progress));
  if (stage < SNOW.from) return 0;
  if (stage <= SNOW.holdTo) return SNOW.hold;
  return SNOW.hold + (SNOW.deep - SNOW.hold) * Math.min(1, (stage - SNOW.holdTo) / (SNOW.deepAt - SNOW.holdTo));
}

// One look per rule id (data/omens.js RULES). Colours are CSS hex; `amount` is how far the colour pulls its target at full weight (0-1);
// `x` multipliers scale the light or the fog density; `sat` is added to the picture's saturation; the ground fields are the shader's amounts.
//   fog/sky  the fog colour (the sky behind the far forest follows it)       hemi / sun   the two lights' colours
//   density  × the fog's density                                              hemiI / sunI × the lights' intensity
//   ice      a pale-blue road          frost  a white sheen on the ground     grey  a cold grey on the ground     dusk  a violet shade
//   thaw     the road turns dark and wet, and the snow thins                  drift  the snow's sideways speed (m/s)     fall  × its fall speed
//   gold     the ambient leaves turn gold and grow                            lamp   the lamps glow warmer (amount)
export const LOOKS = Object.freeze({
  night: Object.freeze({ fog: '#1f2a55', fogAmount: 0.9, density: 1.6, hemi: '#6075d8', hemiGround: '#2e3060', hemiAmount: 0.85, hemiI: 0.45,
    sun: '#7088ff', sunAmount: 0.9, sunI: 0.36, sat: -0.18, lamp: 1 }),
  iceroad: Object.freeze({ fog: '#d3eaf6', fogAmount: 0.3, hemi: '#cfe8ff', hemiGround: '#aab9d8', hemiAmount: 0.3, ice: 0.85, sat: -0.04 }),
  gale: Object.freeze({ drift: 3.4, fall: 1.7, density: 1.1, fog: '#e3ecf3', fogAmount: 0.18 }),
  hoarfrost: Object.freeze({ frost: 0.7, fog: '#e6f1fa', fogAmount: 0.3, hemi: '#e1efff', hemiGround: '#b8c6e0', hemiAmount: 0.35 }),
  ironsnow: Object.freeze({ frost: 0.5, fog: '#b9c6d3', fogAmount: 0.35, hemi: '#bccbe0', hemiGround: '#8e98b4', hemiAmount: 0.4, hemiI: 0.92, sat: -0.06 }),
  skyfog: Object.freeze({ fog: '#d9e1ea', fogAmount: 0.8, density: 4.5, hemi: '#dfe6f4', hemiGround: '#b9bdd0', hemiAmount: 0.4, sunI: 0.72, sat: -0.05 }),
  harvest: Object.freeze({ gold: 1, sun: '#ffd27a', sunAmount: 0.45, hemi: '#fff0cf', hemiGround: '#d6a76a', hemiAmount: 0.35, fog: '#f7d9a0', fogAmount: 0.22, sat: 0.05 }),
  famine: Object.freeze({ grey: 0.8, sat: -0.4, fog: '#c7ccd4', fogAmount: 0.5, sun: '#e6e9f0', sunAmount: 0.5, sunI: 0.9, hemi: '#cfd4e0', hemiGround: '#9a9aaa', hemiAmount: 0.4 }),
  swarmnight: Object.freeze({ dusk: 0.9, fog: '#7c6aa6', fogAmount: 0.55, density: 1.25, hemi: '#a592df', hemiGround: '#5d4c88', hemiAmount: 0.55, hemiI: 0.78,
    sun: '#c7a5ff', sunAmount: 0.45, sunI: 0.72, sat: -0.05, lamp: 0.5 }),
  meltroad: Object.freeze({ thaw: 1, fog: '#dcebd2', fogAmount: 0.38, hemi: '#e8f6dc', hemiGround: '#a8b890', hemiAmount: 0.3, sat: 0.02 }),
});
