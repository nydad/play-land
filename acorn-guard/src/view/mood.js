import * as THREE from 'three';
import { CHAPTERS } from '../data/chapters.js';
import { OMENS, TWIST, TWIST_ON, twistPhase } from '../data/omens.js';
import { GRADE, LOOKS } from '../data/winter.js';
import { setEnamelGlow } from '../art/rig.js';

// 3.2.0 arc: the world shows the rules that rule. Every omen rule of the stage (its opening omen from the stage's start, its twist from the wave
// it joins at) has a look in data/winter.js; this blends the looks in over TWIST.blend s when a rule starts and out when it ends, and writes
// them to parameters the scene already has: the fog and the sky colour, the hemisphere and sun light, the picture's saturation, the ground
// shader's mood uniforms, the lamps' emission, and the numbers weather.js and ambient.js read from `out`. Nothing here adds geometry,
// a light, a material or a particle, and a stage with no rule (1-8, endless) leaves every parameter exactly where it was made.
// `out.rich` is false on the phone tier (the automatic graphics of a phone, the low setting): there the looks are light and colour only,
// and the extra glow sprites of the lamps stay off.
const IDS = Object.keys(LOOKS);
// The look's colours as THREE colours, made once.
const PREPARED = IDS.map(id => {
  const look = LOOKS[id], c = hex => (hex ? new THREE.Color(hex) : null);
  return { id, look, fog: c(look.fog), hemi: c(look.hemi), hemiGround: c(look.hemiGround), sun: c(look.sun) };
});
const EPS = 0.002;
export class Mood {
  constructor(stage, terrain) {
    this.stage = stage;
    this.terrain = terrain;
    this.uniforms = terrain.ground.uniforms;
    const { scene, lights } = stage;
    // What the scene was made with: every frame's write starts from it.
    this.base = {
      fog: scene.fog.color.clone(), density: scene.fog.density, sky: scene.background.clone(),
      hemi: lights.hemi.color.clone(), hemiGround: lights.hemi.groundColor.clone(), hemiI: lights.hemi.intensity,
      sun: lights.sun.color.clone(), sunI: lights.sun.intensity,
    };
    this.weight = Object.fromEntries(IDS.map(id => [id, 0]));
    this.goal = Object.fromEntries(IDS.map(id => [id, 0]));
    this.ready = false;
    this.applied = false;
    // What weather.js (the snow) and ambient.js (the leaves and the lamps) read.
    this.out = { drift: 0, fall: 1, gold: 0, lamp: 0, rich: true };
    this.tmp = { fog: new THREE.Color(), sky: new THREE.Color(), hemi: new THREE.Color(), hemiGround: new THREE.Color(), sun: new THREE.Color() };
  }
  // Which rules rule now: the stage's opening omen from its start, its twist once the wave it joins at has begun (data/omens.js twistPhase, from the wave record).
  target(s) {
    const goal = this.goal;
    for (const id of IDS) goal[id] = 0;
    if (s.mode !== 'story') return;
    const ch = CHAPTERS[s.chapter - 1];
    if (!ch?.omen || !OMENS[ch.omen]) return;
    for (const rule of OMENS[ch.omen].rules) if (rule in goal) goal[rule] = 1;
    if (ch.twist && twistPhase(ch, s.wave) === TWIST_ON && OMENS[ch.twist]) for (const rule of OMENS[ch.twist].rules) if (rule in goal) goal[rule] = 1;
  }
  // dt: real seconds since the last frame; overview: the camera looks at the whole map. The first frame after a load takes the goal whole (a saved stage does not fade in from nothing).
  update(s, dt, overview = false) {
    this.overview = overview;
    this.target(s);
    const k = this.ready ? 1 - Math.exp(-dt * 3 / TWIST.blend) : 1;
    this.ready = true;
    let any = false;
    for (const id of IDS) {
      const w = this.weight[id] += (this.goal[id] - this.weight[id]) * k;
      if (Math.abs(w - this.goal[id]) < EPS) this.weight[id] = this.goal[id];
      if (this.weight[id] > 0) any = true;
    }
    this.out.rich = !this.stage.economy;
    if (!any && !this.applied) return;
    this.apply();
    this.applied = any;
  }
  apply() {
    const { scene, lights, post } = this.stage, b = this.base, t = this.tmp, u = this.uniforms, out = this.out;
    t.fog.copy(b.fog); t.sky.copy(b.sky); t.hemi.copy(b.hemi); t.hemiGround.copy(b.hemiGround); t.sun.copy(b.sun);
    let density = 1, hemiI = 1, sunI = 1, sat = 0, ice = 0, frost = 0, grey = 0, dusk = 0, thaw = 0, drift = 0, fall = 1, gold = 0, lamp = 0;
    for (const p of PREPARED) {
      const w = this.weight[p.id];
      if (w <= 0) continue;
      const look = p.look;
      if (p.fog) { t.fog.lerp(p.fog, look.fogAmount * w); t.sky.lerp(p.fog, look.fogAmount * w); }
      if (p.hemi) { t.hemi.lerp(p.hemi, look.hemiAmount * w); t.hemiGround.lerp(p.hemiGround, look.hemiAmount * w); }
      if (p.sun) t.sun.lerp(p.sun, look.sunAmount * w);
      density *= 1 + w * ((look.density ?? 1) - 1);
      hemiI *= 1 + w * ((look.hemiI ?? 1) - 1);
      sunI *= 1 + w * ((look.sunI ?? 1) - 1);
      sat += w * (look.sat ?? 0);
      ice += w * (look.ice ?? 0); frost += w * (look.frost ?? 0); grey += w * (look.grey ?? 0); dusk += w * (look.dusk ?? 0); thaw += w * (look.thaw ?? 0);
      drift += w * (look.drift ?? 0);
      fall *= 1 + w * ((look.fall ?? 1) - 1);
      gold += w * (look.gold ?? 0); lamp += w * (look.lamp ?? 0);
    }
    // The overview looks from far away: a thicker fog would blank the map, so the fog rules weigh a third as much there.
    if (this.overview) density = 1 + (density - 1) * 0.35;
    scene.fog.color.copy(t.fog); scene.fog.density = b.density * density; scene.background.copy(t.sky);
    lights.hemi.color.copy(t.hemi); lights.hemi.groundColor.copy(t.hemiGround); lights.hemi.intensity = b.hemiI * hemiI;
    lights.sun.color.copy(t.sun); lights.sun.intensity = b.sunI * sunI;
    if (post?.grade) post.grade.saturation = GRADE.saturation + sat;
    // The ground shader: an icy road, a frosty sheen, a cold grey, a violet dusk, a thawed road (the snow thins with it).
    u.moodA.value.set(Math.min(1, ice), Math.min(1, frost), Math.min(1, grey), Math.min(1, dusk));
    u.moodB.value.set(Math.min(1, thaw), 0);
    u.snow.value = this.terrain.snow * (1 - 0.5 * Math.min(1, thaw));
    out.drift = drift; out.fall = fall; out.gold = Math.min(1, gold); out.lamp = Math.min(1, lamp);
    setEnamelGlow(1 + 0.7 * out.lamp);
  }
  dispose() {
    setEnamelGlow(1);
  }
}
