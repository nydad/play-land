// 3.3.0 detail: the small lives and cues of the view (view/animal-fx.js, world-life.js, the evening of mood.js, the cloth of the flags, the leader's
// sting and the camera's nudge). View and audio only: the simulation is untouched, and RULES_VERSION stays where it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ENEMIES } from '../src/data/enemies.js';
import { PARTICLE_PROFILE } from '../src/view/feel.js';
import { HIT_TIME, fidget, hitPose, deathOf, FAMILIES, DEATH_FAMILY } from '../src/view/animal-fx.js';
import { WorldLife, MAX_BIRDS, MAX_BUTTERFLIES, MAX_FIREFLIES, WISPS } from '../src/view/world-life.js';
import { DAY, Mood, dayOf } from '../src/view/mood.js';
import { GRADE } from '../src/data/winter.js';
import { effects } from '../src/audio/effects.js';
import { CameraFollow, routesOf } from '../src/view/camera.js';
import { MAP } from '../src/data/map.js';
import { MAT } from '../src/art/geo.js';
import { makeProp, makeTower, makePlotBase, makeBarn } from '../src/art/index.js';
import { clothMaterial } from '../src/view/wind.js';

test('a hit squashes, stretches past upright, hops and leans the way it was pushed, and is over at HIT_TIME', () => {
  const start = { ...hitPose(0, 1, 0, 0, 1) };
  assert.ok(start.sy < 0.85 && start.sx > 1.05 && start.hop === 0, 'the instant of the blow is the lowest squash, still on the ground');
  const squash = { ...hitPose(0.02, 1, 0, 0, 1) };
  assert.ok(squash.sy < 1 && squash.sx > 1, 'low and wide first');
  let tallest = 0, widest = 0, highest = 0, lean = 0;
  for (let age = 0; age < HIT_TIME; age += 0.005) {
    const p = hitPose(age, 0, 1, 0, 1);
    tallest = Math.max(tallest, p.sy);
    widest = Math.max(widest, p.sx);
    highest = Math.max(highest, p.hop);
    lean = Math.max(lean, p.rx);
    assert.ok(p.sy > 0.8 && p.sy < 1.15 && p.sx > 0.9 && p.sx < 1.12 && p.hop >= 0 && p.hop <= 0.2, 'a small, bounded pose at ' + age);
  }
  assert.ok(tallest > 1.03, 'then tall and thin: ' + tallest);
  assert.ok(highest > 0.05 && highest <= 0.2, 'it hops: ' + highest);
  assert.ok(lean > 0.15 && lean < 0.35, 'it leans forward when pushed forward: ' + lean);
  const done = hitPose(HIT_TIME, 0, 1, 0, 1);
  assert.deepEqual([done.sx, done.sy, done.hop, done.rx, done.rz], [1, 1, 0, 0, 0]);
  assert.deepEqual({ ...hitPose(-1, 0, 1, 0, 1) }, { sx: 1, sy: 1, hop: 0, rx: 0, rz: 0 }, 'before the hit: nothing');
  // The lean follows the body's own heading: a push along +x leans it sideways (a roll, with the sign of the push), and a body that looks along +x
  // (yaw pi/2) takes the same push as a forward lean.
  const side = { ...hitPose(0.1, 1, 0, 0, 1) };
  assert.ok(side.rz < 0 && Math.abs(side.rx) < 1e-9, 'sideways push, a roll');
  const turned = { ...hitPose(0.1, 1, 0, Math.PI / 2, 1) };
  assert.ok(turned.rx > 0.1 && Math.abs(turned.rz) < 1e-9, 'the same push from the front of a turned body');
  const none = hitPose(0.1, 0, 0, 0, 1);
  assert.ok(none.rx === 0 && none.rz === 0, 'no push direction, no lean');
  // The hop scales with the body's height but a big animal does not leap.
  assert.ok(hitPose(0.1, 0, 1, 0, 0.3).hop < hitPose(0.1, 0, 1, 0, 1).hop);
  assert.ok(hitPose(0.1, 0, 1, 0, 9).hop <= 0.2);
  // One shared object: calling it for every body in sight allocates nothing.
  assert.equal(hitPose(0.05, 1, 1, 0.3, 1), hitPose(0.1, 1, 0, 0, 1));
});

test('a body held still fidgets: the frozen shiver, the stunned sway and turn their heads, the held struggle, a flipped one kicks', () => {
  const idle = { ...fidget({ id: 3 }, false, 1.7) };
  assert.deepEqual(idle, { sx: 1, sy: 1, yaw: 0, rz: 0, hop: 0 }, 'a walking animal does not fidget');
  let shiver = 0, sway = 0, turn = 0, hop = 0, kick = 0;
  for (let t = 0; t < 3; t += 0.01) {
    shiver = Math.max(shiver, Math.abs(fidget({ id: 4, frozen: 2 }, false, t).sx - 1));
    const s = fidget({ id: 4, stunned: 2 }, false, t);
    sway = Math.max(sway, Math.abs(s.rz));
    turn = Math.max(turn, Math.abs(s.yaw));
    hop = Math.max(hop, fidget({ id: 4 }, true, t).hop);
    kick = Math.max(kick, Math.abs(fidget({ id: 4, stunned: 2, bare: 1 }, false, t).rz));
  }
  assert.ok(shiver > 0.02 && shiver < 0.05, 'a shiver: ' + shiver);
  assert.ok(sway > 0.1 && sway < 0.2 && turn > 0.2 && turn < 0.4, 'a sway and a turn: ' + sway + ', ' + turn);
  assert.ok(hop > 0.03 && hop < 0.06, 'a struggle: ' + hop);
  assert.ok(kick > 0.2, 'legs kicking on its back: ' + kick);
  // Different bodies are out of step.
  assert.notEqual(fidget({ id: 1, stunned: 2 }, false, 1).rz, fidget({ id: 2, stunned: 2 }, false, 1).rz);
});

test('every species falls with a family of pieces, a new one falls back to the leaf puff, and the pieces are particle kinds the effects own', () => {
  for (const type of Object.keys(ENEMIES)) {
    const f = deathOf(type);
    assert.ok(Object.values(FAMILIES).includes(f) || f.kind, type);
    assert.ok(PARTICLE_PROFILE[f.kind], type + ' throws a particle kind with a profile: ' + f.kind);
    assert.ok(f.tints.length >= 3 && f.bits >= 2 && f.big > f.bits, type);
  }
  assert.equal(deathOf('crow').kind, 'feather', 'birds shed feathers');
  assert.equal(deathOf('butterfly').kind, 'feather');
  for (const type of ['beetle', 'snail', 'ladybug', 'kingbeetle']) assert.equal(deathOf(type).kind, 'chip', type + ' breaks into shell bits');
  for (const type of ['mouse', 'weasel', 'raccoon', 'mole', 'hedgehog']) assert.equal(deathOf(type).kind, 'leaf', type + ' bursts into a leaf puff');
  assert.equal(deathOf('someNewAnimal'), FAMILIES.leaf, 'a species added later needs no entry');
  assert.equal(deathOf('ladybug').tints[0] >> 16 > 0xc0, true, 'the ladybug\'s shell is red');
  for (const family of Object.values(DEATH_FAMILY)) assert.ok(FAMILIES[family], family);
  assert.ok(PARTICLE_PROFILE.feather[2] < PARTICLE_PROFILE.confetti[2], 'a feather sinks slower than paper');
});

// ---- the small lives of the map ----
function fakeAmbient(rung = 0, props, mood = {}) {
  const calls = { round: 0, wings: 0, glow: 0, mark: 0, particle: [] };
  const fx = {
    crowded: rung === 2, economy: rung >= 1, feel: { motion: 1, flash: 1 },
    glow() { calls.glow++; }, mark() { calls.mark++; }, particle(kind, ...rest) { calls.particle.push([kind, ...rest]); },
  };
  const terrain = { props: props.map(([kind, x, z]) => ({ d: { kind, x, z, s: 1 } })), map: { bounds: { minX: -24, maxX: 25, minZ: -32, maxZ: 12 } } };
  return { calls, ambient: { terrain, fx, mood, round: { add() { calls.round++; } }, wings: { add() { calls.wings++; } } } };
}
const SPOTS = [['rock', -10, -5], ['fence', -3, -20], ['bush', 12, 4], ['rock', 14, -12], ['fence', -18, 6], ['bush', 0, -28], ['rock', 5, 5], ['rock', 5.5, 5.2],
  ['flowers', 1, 1], ['pine', -2, -2], ['rock', 40, 40]];
const hero = { x: 0, z: 0 };

test('birds perch on rocks, fences and bushes inside the field, at least 8 m apart, the same ones every time, and the rung caps how many are drawn', () => {
  const draws = rung => {
    // A night mood: no butterflies to count with the birds.
    const { ambient, calls } = fakeAmbient(rung, SPOTS, { lamp: 1 }), life = new WorldLife(ambient);
    life.update({ mode: 'story', chapter: 1 }, 1, { x: 0, z: 0 }, hero, []);
    return { life, calls };
  };
  const full = draws(0), phone = draws(1), crowded = draws(2);
  const spots = full.life.birds;
  assert.ok(spots.length >= 3 && spots.length <= MAX_BIRDS[0], 'some birds: ' + spots.length);
  for (const b of spots) {
    assert.ok(b.x > -21 && b.x < 22 && b.z > -29 && b.z < 9, 'inside the field');
    assert.ok(SPOTS.some(([kind, x, z]) => ['rock', 'fence', 'bush'].includes(kind) && x === b.x && z === b.z), 'on a perch');
  }
  for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++)
    assert.ok(Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z) >= 8, 'spaced');
  assert.deepEqual(spots.map(b => b.key), draws(0).life.birds.map(b => b.key), 'deterministic');
  // A perched bird is five instances of the round layer.
  assert.equal(full.calls.round, 5 * spots.length);
  assert.equal(phone.calls.round, 5 * Math.min(MAX_BIRDS[1], spots.length));
  assert.equal(crowded.calls.round, 0);
  assert.deepEqual([MAX_BIRDS, MAX_BUTTERFLIES, MAX_FIREFLIES, WISPS].map(a => a[0] >= a[1] && a[1] > a[2] && a[2] === 0), [true, true, true, true]);
});

test('a cannon shot or a blast sends the perched birds near it away, and they come back to the perch once nothing is near', () => {
  const { ambient, calls } = fakeAmbient(0, SPOTS), life = new WorldLife(ambient), s = { mode: 'story', chapter: 1 };
  life.update(s, 0, { x: 0, z: 0 }, { x: 40, z: 40 }, []);
  const bird = life.birds[0], other = life.birds.find(b => Math.hypot(b.x - bird.x, b.z - bird.z) > 14);
  assert.ok(other, 'two birds far apart');
  life.disturb(bird.x + 3, bird.z, 10);
  assert.equal(other.state, 0, 'a far bird stays');
  assert.equal(bird.state, 1, 'a near bird takes off');
  assert.ok(Math.hypot(bird.dx, bird.dz) > 0.99 && (bird.x - (bird.x + 3)) * bird.dx + 0 * bird.dz > 0, 'away from the shot');
  // It flies, drawn as a body and two wings, then is away (not drawn), then returns and sits again.
  calls.round = calls.wings = 0;
  let t = 0;
  const step = n => { for (let i = 0; i < n; i++) life.update(s, t += 1 / 60, { x: 0, z: 0 }, { x: 40, z: 40 }, []); };
  step(60);
  assert.ok(calls.wings >= 2 * 40 && calls.wings <= 2 * 60, 'two wings a frame while it flies (after a start delay of up to 0.3 s): ' + calls.wings);
  step(60 * 3);
  assert.equal(bird.state, 2, 'gone after ' + t.toFixed(1) + ' s');
  step(60 * 20);
  assert.equal(bird.state, 0, 'back on its perch');
  assert.equal(other.state, 0);
  // The hero walking up to a perch scares it too; an animal walking by as well, a flier overhead does not.
  life.update(s, t += 1 / 60, { x: 0, z: 0 }, { x: other.x + 1, z: other.z }, []);
  assert.equal(other.state, 1, 'the hero close by');
  const second = life.birds.find(b => b !== other && b.state === 0);
  life.update(s, t += 1 / 60, { x: 0, z: 0 }, { x: 40, z: 40 }, [{ x: second.x + 1, z: second.z, flying: true }]);
  assert.equal(second.state, 0, 'a crow overhead does not scare it');
  life.update(s, t += 1 / 60, { x: 0, z: 0 }, { x: 40, z: 40 }, [{ x: second.x + 1, z: second.z, flying: false }]);
  assert.equal(second.state, 1, 'a walking animal does');
});

test('butterflies are for the day and the autumn stages, fireflies for the night and the dusk before the winter, and the rung caps them', () => {
  const run = (rung, mood, s) => {
    const { ambient, calls } = fakeAmbient(rung, SPOTS, mood), life = new WorldLife(ambient);
    life.update(s, 5, { x: 0, z: 0 }, { x: 40, z: 40 }, []);
    return calls;
  };
  const autumn = { mode: 'story', chapter: 2 }, winter = { mode: 'story', chapter: 6 };
  // Each butterfly is a body and two wings of the round layer; birds are five each.
  const birds = new WorldLife(fakeAmbient(0, SPOTS).ambient);
  birds.update(autumn, 5, { x: 0, z: 0 }, hero, []);
  const perched = birds.birds.length * 5;
  assert.equal(run(0, { lamp: 0, dusk: 0 }, autumn).round - perched, MAX_BUTTERFLIES[0] * 3, 'the full count by day');
  assert.equal(run(1, { lamp: 0, dusk: 0 }, autumn).round - Math.min(3, birds.birds.length) * 5, MAX_BUTTERFLIES[1] * 3);
  assert.equal(run(2, { lamp: 0, dusk: 0 }, autumn).round, 0, 'none on the crowded rung');
  assert.equal(run(0, { lamp: 0, dusk: 0 }, winter).round - perched, 0, 'no butterflies in the snow');
  assert.equal(run(0, { lamp: 1, dusk: 0 }, autumn).round - perched, 0, 'none at night');
  assert.equal(run(0, { lamp: 0, dusk: 1 }, autumn).round - perched, 0, 'nor at dusk');
  assert.equal(run(0, { lamp: 0, dusk: 0 }, autumn).glow, 0, 'no fireflies by day');
  const night = run(0, { lamp: 1, dusk: 0 }, winter).glow, dusk = run(0, { lamp: 0, dusk: 1 }, autumn).glow;
  assert.ok(night > 3 && night <= MAX_FIREFLIES[0], 'fireflies in the night omen, snow or not: ' + night);
  assert.ok(dusk > 3 && dusk <= MAX_FIREFLIES[0], 'and at the autumn dusk: ' + dusk);
  assert.equal(run(0, { lamp: 0, dusk: 1 }, winter).glow, 0, 'but not at a winter dusk');
  assert.ok(run(1, { lamp: 1, dusk: 0 }, autumn).glow <= MAX_FIREFLIES[1]);
  assert.equal(run(2, { lamp: 1, dusk: 0 }, autumn).glow, 0);
});

test('snow is blown along the ground on the winter stages only, never under reduced motion or on the crowded rung', () => {
  const wisps = (rung, s, motion = 1) => {
    const { ambient, calls } = fakeAmbient(rung, SPOTS, { drift: 0 }), life = new WorldLife(ambient);
    ambient.fx.feel.motion = motion;
    for (let i = 0; i < 120; i++) life.update(s, i / 60, { x: 0, z: 0 }, { x: 40, z: 40 }, []);
    return calls.particle.filter(p => p[0] === 'snow');
  };
  const winter = { mode: 'story', chapter: 6 }, autumn = { mode: 'story', chapter: 3 };
  const full = wisps(0, winter), phone = wisps(1, winter);
  assert.ok(full.length >= 8 && full.length <= 12, 'about five a second: ' + full.length);
  assert.ok(phone.length >= 3 && phone.length <= 5, 'two a second on the phone: ' + phone.length);
  assert.equal(wisps(2, winter).length, 0);
  assert.equal(wisps(0, winter, 0.5).length, 0, 'reduced motion');
  assert.equal(wisps(0, autumn).length, 0);
  for (const p of full) assert.ok(p[2] < 0.7 && p[4] > 1.2, 'low, and moving sideways');
});

// ---- the day across a stage (view/mood.js) ----
function fakeView(economy = false) {
  const stage = { economy, scene: { fog: { color: new THREE.Color('#f7ceb4'), density: 0.0026 }, background: new THREE.Color('#ffd7ac') },
    lights: { hemi: new THREE.HemisphereLight('#ece5ff', '#c2a2c4', 1.34), sun: new THREE.DirectionalLight('#ffe3ae', 2.32) },
    post: { grade: { saturation: GRADE.saturation } } };
  const terrain = { snow: 0.5, ground: { uniforms: { moodA: { value: new THREE.Vector4(0, 0, 0, 0) }, moodB: { value: new THREE.Vector2() }, snow: { value: 0.5 } } } };
  return { stage, terrain, mood: new Mood(stage, terrain) };
}
const rec = (chapter, latestIndex, extra = {}) => ({ mode: 'story', chapter, phase: 'wave', wave: { latestIndex, total: 6, next: 1, nextIn: null }, ...extra });
const sun = v => v.stage.lights.sun.color.clone();

test('the day runs across a stage: its first wave is the scene as made, its last an evening that is warmer, dimmer and thicker; the victory stands at dusk', () => {
  assert.equal(dayOf(rec(1, 0)), 0);
  assert.equal(dayOf(rec(1, 5)), 1);
  assert.ok(Math.abs(dayOf(rec(1, 2)) - 0.4) < 1e-9);
  assert.equal(dayOf(rec(1, 0, { phase: 'victory' })), 1);
  const endless = i => dayOf({ mode: 'endless', phase: 'wave', wave: { latestIndex: i, total: 6 } });
  assert.deepEqual([endless(0), endless(DAY.cycle - 1), endless(DAY.cycle)], [0, 1, 0], 'the endless forest cycles');
  const v = fakeView(), base = new THREE.Color('#ffe3ae'), baseDensity = v.stage.scene.fog.density, baseHemiI = v.stage.lights.hemi.intensity;
  v.mood.update(rec(2, 0), 1 / 60);
  assert.ok(sun(v).equals(base) && v.stage.scene.fog.density === baseDensity, 'wave 1: nothing applied');
  assert.equal(v.mood.out.dusk, 0);
  // Wave 4 (day 0.6): the evening has begun but is slight; wave 6 (day 1): the full evening. The day glides, it never jumps.
  const steps = [];
  for (let i = 0; i < 60 * 60; i++) { v.mood.update(rec(2, 5), 1 / 60); if (i % 600 === 0) steps.push(v.mood.out.dusk); }
  assert.ok(steps.every((d, i) => !i || d >= steps[i - 1] - 1e-9) && steps[1] > 0 && steps[1] < 0.5, 'it glides in: ' + steps.map(d => d.toFixed(2)));
  assert.ok(Math.abs(v.mood.out.dusk - 1) < 1e-3, 'a full evening at the last wave: ' + v.mood.out.dusk);
  assert.ok(sun(v).r > base.r - 1e-6 && sun(v).b < base.b - 0.05, 'a warmer sun');
  assert.ok(v.stage.scene.fog.density > baseDensity * 1.05, 'a thicker haze');
  assert.ok(v.stage.lights.hemi.intensity < baseHemiI && v.stage.lights.hemi.intensity > 0.85 * baseHemiI, 'a little dimmer, never dark');
  // A new stage's first wave gives the morning back, exactly.
  for (let i = 0; i < 60 * 80; i++) v.mood.update(rec(3, 0), 1 / 60);
  assert.ok(sun(v).equals(base) && v.stage.scene.fog.density === baseDensity && v.stage.lights.hemi.intensity === baseHemiI, 'the morning again');
  // A saved stage takes its hour whole on the first frame.
  const loaded = fakeView();
  loaded.mood.update(rec(2, 5), 1 / 60);
  assert.equal(loaded.mood.out.dusk, 1);
  // The mood publishes the existing rules' parameters next to the evening's; the lamp rule stays the omens' alone.
  assert.deepEqual(Object.keys(loaded.mood.out).sort(), ['day', 'drift', 'dusk', 'fall', 'gold', 'lamp', 'rich']);
  assert.equal(loaded.mood.out.lamp, 0, 'the lamp rule is the omens\' alone');
  // A snow stage's evening is a cold violet, not peach: the sun is bluer than the warm stage's.
  const cold = fakeView(), warm = fakeView();
  cold.mood.update(rec(6, 5), 1 / 60);
  warm.mood.update(rec(2, 5), 1 / 60);
  assert.ok(sun(cold).b > sun(warm).b, 'violet over peach');
  // The phone tier takes the same colours (a tint is free), and a rule that already darkens the world (the night) takes the evening's share away.
  const phone = fakeView(true);
  phone.mood.update(rec(2, 5), 1 / 60);
  assert.ok(sun(phone).equals(sun(warm)));
});

// ---- the leader's entrance and the stage's cues ----
test('a leader walks in with a sting of its own, a champion with a bell pair, and the sting is rate limited', () => {
  const tones = [];
  const synth = { tone: (f, d, g, o) => tones.push(f), noise() {} };
  effects.sting(synth, 'boar');
  const boar = tones.splice(0);
  effects.sting(synth, 'owl');
  const owl = tones.splice(0);
  assert.ok(boar.length >= 4 && owl.length === boar.length, 'three brass notes and a bell');
  assert.ok(owl[0] > boar[0], 'the owl is pitched above the boar');
  effects.sting(synth, 'aNewLeader');
  assert.ok(tones.length >= 4, 'an unknown leader takes the default root');
  tones.length = 0;
  effects.champion(synth);
  assert.ok(tones.length >= 2 && tones.length < 6);
});

test('the camera steps toward a leader\'s entrance and pushes in, then settles; with the shake off it does not move', () => {
  const state = { mode: 'story', chapter: 1, phase: 'wave', hero: { x: 0, z: 2, moving: false, speed: 0 }, enemies: [], barn: MAP.barn, bosses: [], towers: [] };
  const feel = { x: 0, z: 0, roll: 0 };
  const make = () => { const c = new CameraFollow(MAP, routesOf(MAP)); c.resize(390, 844); for (let i = 0; i < 90; i++) c.update(state, 1 / 60, feel); return c; };
  const still = make(), kicked = make();
  kicked.kick(10, -10, 1);
  let far = 0, near = Infinity;
  for (let i = 0; i < 60; i++) {
    still.update(state, 1 / 60, feel);
    kicked.update(state, 1 / 60, feel);
    const d = kicked.camera.position.distanceTo(still.camera.position);
    far = Math.max(far, d);
    if (i > 50) near = Math.min(near, d);
  }
  assert.ok(far > 0.25 && far < 2.2, 'a small push: ' + far);
  assert.ok(near < 0.05, 'and it settles: ' + near);
  const quiet = make(), unkicked = make();
  quiet.kick(10, -10, 0);
  quiet.update(state, 1 / 60, feel);
  unkicked.update(state, 1 / 60, feel);
  assert.ok(quiet.camera.position.distanceTo(unkicked.camera.position) < 1e-9, 'power 0 (reduced motion) leaves the camera alone');
});

// ---- the flags ----
const clothMeshes = root => { const found = []; root.traverse(n => { if (n.isMesh && n.material === MAT.cloth) found.push(n); }); return found; };
test('the flags on the map and the barn are cloth that waves; the towers\' flags are not (a tower\'s cloth would cost a skinned draw call each)', () => {
  assert.equal(MAT.cloth.userData.cloth, true);
  for (const kind of ['burrowFlag1', 'bunting', 'stage']) {
    const meshes = clothMeshes(makeProp(kind, 0));
    assert.ok(meshes.length >= 1, kind + ' has cloth');
    for (const m of meshes) {
      const a = m.geometry.attributes.aFlutter;
      assert.ok(a && a.count === m.geometry.attributes.position.count, kind + ' marks every vertex');
      let max = 0, min = Infinity;
      for (let i = 0; i < a.count; i++) { max = Math.max(max, a.getX(i)); min = Math.min(min, a.getX(i)); }
      assert.ok(max > 0.03 && max < 0.35, kind + ' swings a little: ' + max);
      assert.equal(min, 0, kind + ' is held somewhere');
    }
  }
  assert.ok(clothMeshes(makePlotBase().root ?? makePlotBase()).length >= 1, 'the plot\'s pennant');
  const barn = makeBarn(), root = barn.root ?? barn;
  assert.ok(clothMeshes(root).length >= 1, 'the barn\'s bunting');
  for (const type of ['sling', 'cannon', 'fountain', 'hive', 'shroom', 'mirror', 'trap']) for (const level of [3, 5]) {
    const tower = makeTower(type, level, level > 3 ? 'A' : null), t = tower.root ?? tower;
    assert.equal(clothMeshes(t).length, 0, type + ' ' + level + ' keeps its static flag');
  }
});

test('the cloth shader moves a vertex by its own flutter and leaves the rest of the material alone', () => {
  const material = MAT.cloth.clone(), clock = { value: 3 };
  clothMaterial(material, clock);
  assert.ok(material.customProgramCacheKey().endsWith('/cloth'));
  const shader = { uniforms: {}, vertexShader: 'void main(){\n#include <project_vertex>\n}', fragmentShader: '' };
  material.onBeforeCompile(shader, null);
  assert.equal(shader.uniforms.windClock, clock);
  assert.ok(shader.vertexShader.includes('attribute float aFlutter') && shader.vertexShader.includes('aFlutter*clothWave'));
  assert.ok(!shader.vertexShader.includes('#include <project_vertex>'));
});

test('3.5.0 the guests (and 3.3.0\'s) fall in their own pieces: the beetle in shell bits, the bat in violet feathers, the rest in their colours', () => {
  assert.equal(deathOf('dungBeetle').kind, 'chip');
  assert.equal(deathOf('bat').kind, 'feather');
  assert.ok((deathOf('bat').tints[0] & 0xff) > (deathOf('bat').tints[0] >> 8 & 0xff), 'the bat\'s pieces are violet');
  for (const type of ['hare', 'skunk', 'worm', 'waterDeer', 'badger', 'treeFrog']) {
    assert.ok(DEATH_FAMILY[type], type + ' has its family');
    assert.equal(deathOf(type).kind, 'leaf', type);
  }
  for (const type of ['dungBeetle', 'worm', 'waterDeer', 'badger', 'treeFrog']) assert.notDeepEqual(deathOf(type).tints, FAMILIES.leaf.tints, type + ' wears its own colours');
});
