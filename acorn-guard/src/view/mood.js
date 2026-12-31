import * as THREE from 'three';
import { CHAPTERS } from '../data/chapters.js';
import { OMENS, TWIST, TWIST_ON, twistPhase } from '../data/omens.js';
import { GRADE, LOOKS } from '../data/winter.js';
import { setEnamelGlow } from '../art/rig.js';
import { snowing } from './weather.js';
import { ZONE_PALETTES, builtZoneAt, winterOmen } from '../data/forest-year.js';
import { campaignOf, rulesOf } from '../data/campaigns.js';
import { springAct } from '../data/spring/chapters.js';
import { HOURS, HOUR_LOOKS, hourOf } from './v5-hours.js';

// 3.2.0 arc: the world shows the rules that rule. Every omen rule of the stage (its opening omen from the stage's start, its twist from the wave
// it joins at) has a look in data/winter.js; this blends the looks in over TWIST.blend s when a rule starts and out when it ends, and writes
// them to parameters the scene already has: the fog and the sky colour, the hemisphere and sun light, the picture's saturation, the ground
// shader's mood uniforms, the lamps' emission, and the numbers weather.js and ambient.js read from `out`. Nothing here adds geometry,
// a light, a material or a particle, and a stage with no rule (1-8, endless outside a built zone) leaves every parameter exactly where it was made.
// `out.rich` is false on the phone tier (the automatic graphics of a phone, the low setting): there the looks are light and colour only,
// and the extra glow sprites of the lamps stay off.
// 3.7.0 숲의 한 해: the endless forest's built zones have a look too (data/forest-year.js ZONE_PALETTES, keyed 'zone:<id>'), blended like a rule's
// while the zone is played, and 겨울숲's omen of the epoch adds its rule's look on top. Every other endless wave stays as it was made.
// 3.8.0 봄숲: 2부's act looks, keyed 'spring:<act>' (target). Act 1 (눈 녹는 개울, docs/SEQUEL.md F2 봄 꾸밈): the ground about 12% greener off the
// roads (`green`, the ground shader's moodB.y), a light warm sun and a fresh, slightly brighter picture; light and colour only, so a phone pays nothing.
const SPRING_LOOKS = Object.freeze({
  'spring:1': Object.freeze({ green: 1, fog: '#e6f3dc', fogAmount: 0.2, hemi: '#fff7e4', hemiGround: '#a9cf8e', hemiAmount: 0.28, sun: '#fff0cf',
    sunAmount: 0.32, sunI: 1.05, sat: 0.05 }),
  // 4.0.0 풍차 언덕: act 4 and the last stage (on the same hill) take the endless 풍차 언덕's look (data/forest-year.js ZONE_PALETTES).
  'spring:4': ZONE_PALETTES.windmill.look,
  'spring:5': ZONE_PALETTES.windmill.look,
});
// The one-stage trial's evening (data/campaigns.js look): colours only.
const HOARD_LOOKS = Object.freeze({ 'hoard:dusk': Object.freeze({ fog: '#d98a5c', fogAmount: 0.5, density: 1.3, hemi: '#c9a8d8', hemiGround: '#7d5a78', hemiAmount: 0.55, hemiI: 0.8,
  sun: '#ff9a4e', sunAmount: 0.6, sunI: 0.86, sat: -0.06, dusk: 0.3, lamp: 0.6 }) });
// 5.0.0 다섯 판의 하늘 (docs/V5.md §3): 갈림목 황금 노을, 능선 맑은 주황, 늪길 안개, 솔밭 푸른 저녁, 곳간 잉걸불 밤. 색과 빛뿐이라 폰도 값이 같다.
const V5_LOOKS = Object.freeze({
  'v5:1': Object.freeze({ fog: '#e0a06a', fogAmount: 0.4, sun: '#ffc27a', sunAmount: 0.5, sunI: 1.16, hemi: '#c9b8d8', hemiGround: '#5d4a3c', hemiAmount: 0.4, hemiI: 1.12, sat: -0.16 }),
  'v5:2': Object.freeze({ fog: '#d9a07c', fogAmount: 0.55, density: 0.8, hemi: '#cdd4ee', hemiGround: '#6b5a58', hemiAmount: 0.55, hemiI: 1.34, sun: '#ffb27a', sunAmount: 0.6, sunI: 1.3, sat: -0.2 }),
  'v5:3': Object.freeze({ fog: '#93a69a', fogAmount: 0.9, density: 1.9, hemi: '#c2d4c8', hemiGround: '#4d5f54', hemiAmount: 0.7, hemiI: 1.42, sun: '#e8e6c0', sunAmount: 0.7, sunI: 0.72, sat: -0.2, lamp: 0.35 }),
  'v5:4': Object.freeze({ fog: '#51678a', fogAmount: 0.9, density: 1.3, hemi: '#a9bfe6', hemiGround: '#3f4a66', hemiAmount: 0.7, hemiI: 1.5, sun: '#b9ccff', sunAmount: 0.8, sunI: 0.86, sat: -0.42, lamp: 0.7 }),
  'v5:5': Object.freeze({ fog: '#4c2f3a', fogAmount: 0.9, density: 1.25, hemi: '#b9b2b4', hemiGround: '#6a4a40', hemiAmount: 0.85, hemiI: 1.55, sun: '#ff8748', sunAmount: 0.7, sunI: 1.25, sat: -0.4, lamp: 1 }),
  // 밤 판(s.night): 그 판의 색 위에 한 겹 식고 가라앉는다. 길과 동물은 여전히 읽힌다.
  'v5:night': Object.freeze({ fog: '#26304c', fogAmount: 0.55, hemi: '#9fb2e0', hemiGround: '#39405c', hemiAmount: 0.5, hemiI: 0.92, sun: '#a9bcf2', sunAmount: 0.6, sunI: 0.6, sat: -0.1, lamp: 0.8 }),
});
const ALL = Object.freeze({ ...V5_LOOKS, ...HOUR_LOOKS, ...LOOKS, ...HOARD_LOOKS, ...Object.fromEntries(Object.entries(ZONE_PALETTES).map(([id, p]) => ['zone:' + id, p.look])), ...SPRING_LOOKS });
const IDS = Object.keys(ALL);
// The look's colours as THREE colours, made once.
const PREPARED = IDS.map(id => {
  const look = ALL[id], c = hex => (hex ? new THREE.Color(hex) : null);
  return { id, look, fog: c(look.fog), hemi: c(look.hemi), hemiGround: c(look.hemiGround), sun: c(look.sun) };
});
const EPS = 0.002;
// 3.3.0 a slow day across a stage's waves: the first wave is the scene as it was made (nothing applied), and the light turns toward evening
// with the waves: the sun and sky warm to peach (on a snow stage, a cold violet), the light dims a little and the lit lamps glow stronger. It
// glides over about DAY.glide seconds after each wave starts; the victory scene stands at dusk. The endless forest cycles through it every
// DAY.cycle waves. `out.dusk` (0-1) is what the fireflies and butterflies of view/world-life.js read; colours only, so the phone tier costs the same.
export const DAY = Object.freeze({ glide: 9, from: 0.4, cycle: 12, sunI: 0.88, hemiI: 0.9, density: 0.12, lamp: 0.35 });
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
const EVENING = { warm: { fog: new THREE.Color('#f2b98c'), hemi: new THREE.Color('#ffd2b4'), ground: new THREE.Color('#c18d93'), sun: new THREE.Color('#ff8e4a') },
  cold: { fog: new THREE.Color('#c3b2de'), hemi: new THREE.Color('#d6c8f0'), ground: new THREE.Color('#8f86b6'), sun: new THREE.Color('#ffb9a0') } };
// How far through its day a state is (0 the first wave, 1 the last): a story stage by its waves, the endless forest on a cycle, the victory at dusk.
export function dayOf(s) {
  if (s.phase === 'victory') return 1;
  const i = Math.max(0, s.wave?.latestIndex ?? 0), total = s.wave?.total ?? 6;
  if (s.mode === 'endless') return (i % DAY.cycle) / (DAY.cycle - 1);
  return total > 1 ? Math.min(1, i / (total - 1)) : 0;
}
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
    this.out = { drift: 0, fall: 1, gold: 0, lamp: 0, rich: true, day: 0, dusk: 0 };
    // 5.2.0 더 버티기: how much of each hour of the climb is up (view/v5-air.js).
    this.hours = Object.fromEntries(HOURS.map(h => [h.id, 0]));
    this.day = 0;
    this.appliedDay = 0;
    this.anyBefore = false;
    this.tmp = { fog: new THREE.Color(), sky: new THREE.Color(), hemi: new THREE.Color(), hemiGround: new THREE.Color(), sun: new THREE.Color(), haze: new THREE.Color() };
  }
  // Which rules rule now: the stage's opening omen from its start, its twist once the wave it joins at has begun (data/omens.js twistPhase, from the wave record).
  target(s) {
    const goal = this.goal;
    for (const id of IDS) goal[id] = 0;
    if (s.mode === 'endless') {
      const k = s.endless?.current, zone = builtZoneAt(k), omen = zone && winterOmen(s.run?.seed, k);
      if (zone) goal['zone:' + zone.id] = 1;
      if (omen) for (const rule of OMENS[omen].rules) if (rule in goal) goal[rule] = 1;
      return;
    }
    if (s.mode !== 'story') return;
    if (s.run?.campaign === 'v5') {
      const key = 'v5:' + (s.stage5 ?? 1); if (key in goal) goal[key] = 1; if (s.night) goal['v5:night'] = 1;
      // 5.2.0 더 버티기: the hour of the climb over the stage's own sky (view/v5-hours.js); the day breaks on a night board too.
      const hour = hourOf(s);
      if (hour) { goal['climb:' + hour] = 1; if (s.night && hour === 'dawn') goal['v5:night'] = 0.3; }
      return;
    }
    // 3.8.0 봄숲: a 2부 stage blends its act's look ('spring:<act>', once a look by that key is in ALL) and never reads a 1부 omen row.
    if (campaignOf(s) === 'spring') {
      const key = 'spring:' + springAct(s.chapter).id;
      if (key in goal) goal[key] = 1;
      return;
    }
    const look = rulesOf(s).look;
    if (look in goal) { goal[look] = 1; return; }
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
    for (const h of HOURS) this.hours[h.id] = this.weight['climb:' + h.id];
    this.out.rich = !this.stage.economy;
    // The day glides toward the wave's hour (a saved stage takes it whole on the first frame).
    const goal = dayOf(s);
    this.day = k === 1 ? goal : this.day + (goal - this.day) * (1 - Math.exp(-dt / DAY.glide));
    if (Math.abs(goal - this.day) < 0.001) this.day = goal;
    const dusk = smooth(DAY.from, 1, this.day), dayChanged = Math.abs(this.day - this.appliedDay) > 0.0015 || (this.day === goal && this.day !== this.appliedDay);
    this.out.day = this.day;
    this.out.dusk = dusk;
    const need = any || this.anyBefore || dayChanged;
    this.anyBefore = any;
    if (!need) return;
    this.apply(dusk, snowing(s));
    this.appliedDay = this.day;
  }
  apply(evening = 0, cold = false) {
    const { scene, lights, post } = this.stage, b = this.base, t = this.tmp, u = this.uniforms, out = this.out;
    t.fog.copy(b.fog); t.sky.copy(b.sky); t.hemi.copy(b.hemi); t.hemiGround.copy(b.hemiGround); t.sun.copy(b.sun);
    let density = 1, hemiI = 1, sunI = 1, sat = 0, ice = 0, frost = 0, grey = 0, dusk = 0, thaw = 0, drift = 0, fall = 1, gold = 0, lamp = 0, green = 0;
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
      gold += w * (look.gold ?? 0); lamp += w * (look.lamp ?? 0); green += w * (look.green ?? 0);
    }
    // 3.3.0 the evening: a rule that already darkens the world (the night) takes its share of the hour away, so the two never stack into mud.
    if (evening > 0) {
      const e = (cold ? EVENING.cold : EVENING.warm), w = evening * (1 - Math.min(1, lamp));
      t.fog.lerp(e.fog, 0.3 * w); t.sky.lerp(e.fog, 0.3 * w);
      t.hemi.lerp(e.hemi, 0.26 * w); t.hemiGround.lerp(e.ground, 0.22 * w);
      t.sun.lerp(e.sun, 0.5 * w);
      density *= 1 + DAY.density * w; hemiI *= 1 - (1 - DAY.hemiI) * w; sunI *= 1 - (1 - DAY.sunI) * w;
      sat += 0.03 * w;
    }
    // 5.0.0: the ground is dark on its own now, so a night keeps enough light to read the animals by.
    hemiI = Math.max(hemiI, 0.74); sunI = Math.max(sunI, 0.46);
    // The overview looks from far away: a thicker fog would blank the map, so the fog rules weigh a third as much there.
    if (this.overview) density = 0.45 + (density - 1) * 0.35;
    scene.fog.color.copy(t.fog); scene.fog.density = b.density * density; scene.background.copy(t.sky);
    lights.hemi.color.copy(t.hemi); lights.hemi.groundColor.copy(t.hemiGround); lights.hemi.intensity = b.hemiI * hemiI;
    lights.sun.color.copy(t.sun); lights.sun.intensity = b.sunI * sunI;
    if (post?.grade) post.grade.saturation = GRADE.saturation + sat;
    // The haze over the far end of the field is the air's own colour, thicker in a fog.
    if (post?.haze) { const h = t.haze.copy(t.fog).convertLinearToSRGB(); post.haze.set(h.r, h.g, h.b, this.overview ? 0.08 : Math.min(0.42, 0.14 + 0.05 * density)); }
    // The ground shader: an icy road, a frosty sheen, a cold grey, a violet dusk, a thawed road (the snow thins with it).
    u.moodA.value.set(Math.min(1, ice), Math.min(1, frost), Math.min(1, grey), Math.min(1, dusk));
    u.moodB.value.set(Math.min(1, thaw), Math.min(1, green));
    u.snow.value = this.terrain.snow * (1 - 0.5 * Math.min(1, thaw));
    out.drift = drift; out.fall = fall; out.gold = Math.min(1, gold); out.lamp = Math.min(1, lamp);
    setEnamelGlow(1 + 0.7 * out.lamp + DAY.lamp * evening);
  }
  dispose() {
    setEnamelGlow(1);
  }
}
