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
import { readFileSync } from 'node:fs';
import { DT } from '../src/data/constants.js';
import { WAVES } from '../src/data/waves.js';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { position, routes } from '../src/sim/world.js';
import { FEEL, NUMBER_STYLE } from '../src/view/feel.js';
import { Numbers, PONG } from '../src/view/numbers.js';
import { PRELOAD } from '../src/view/glyphs.js';
import { pongStyle, PONG_BY } from '../src/view/number-style.js';
import { ThrowHold, THROW_ARC, CHEER_AURA, HOLD_MAX, arcPeak, arcPoint, drawCheerAura } from '../src/view/hand-feel.js';
import { LOG_AIM, drawLogAim } from '../src/view/log-aim.js';
import { Items } from '../src/view/items.js';
import { LogRollPlayback } from '../src/view/log-roll.js';
import { CHEER_NOTE } from '../src/view/village.js';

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

// ---- 3.6.0 손맛 한 방 (owner: "게임도 더 재밌게 해봐 재밌게"): the throw flies, the hero's kills go '퐁!', the cheer shows, the aim ring reads ----
// View and audio only: the sim, its events and saves are untouched (RULES_VERSION stays 14).
const stubCanvas = () => ({ width: 1, height: 1, getContext: () => ({ clearRect() {}, measureText: text => ({ width: text.length * 12 }),
  beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {}, stroke() {}, fill() {}, strokeText() {}, fillText() {},
  getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) });
const words = ns => { ns.update(0.016); ns.draw(); return ns.snapshot().filter(l => l.style !== 'star'); };
const numbers = () => { const ns = new Numbers(null, { project: (x, y, z, out) => Object.assign(out, { x: 100 + x, y: 300 + y * 10 - z, onScreen: true }) }, true, stubCanvas); ns.resize(390, 844); return ns; };
// An effects stand-in that counts what is asked of it.
function fxStub(crowded = false) {
  const calls = {};
  const fx = { crowded, economy: false, calls, feel: { motion: 1, flash: 1, bumps: [], bump(v) { this.bumps.push(v); } } };
  for (const name of ['burst', 'ring', 'mark', 'glow', 'particle', 'flame', 'facingStar', 'beam', 'sparkles', 'zip'])
    fx[name] = (...args) => (calls[name] ??= []).push(args);
  return fx;
}

test('3.6.0 손맛 한 방 pins: the flight and its freeze, the arc, the aim ring\'s colours and outline, the cheer circle and note, the 퐁 words', () => {
  assert.equal(FEEL.throwFlight, 0.18);
  assert.equal(FEEL.throwStop, 0.05);
  assert.deepEqual({ ...THROW_ARC }, { hand: 0.9, peak: 2.4, perMetre: 0.08, turns: 1.5, embers: 5, crowdedEmbers: 3, trail: 0.07 });
  assert.ok(Math.abs(arcPeak(10) - 3.2) < 1e-9, 'the arc peaks 2.4 + 0.08 × the distance m over its chord');
  const fl = { sx: 0, sy: 0.9, sz: 0, tx: 10, ty: 0.3, tz: 0, peak: arcPeak(10) }, p = { x: 0, y: 0, z: 0 };
  assert.deepEqual({ ...arcPoint(fl, 0, p) }, { x: 0, y: 0.9, z: 0 }, 'from the hands');
  assert.deepEqual({ ...arcPoint(fl, 1, p) }, { x: 10, y: 0.3, z: 0 }, 'to the spot');
  assert.ok(Math.abs(arcPoint(fl, 0.5, p).y - (0.6 + 3.2)) < 1e-9, 'its top');
  assert.deepEqual([LOG_AIM.ring, LOG_AIM.core, LOG_AIM.hot], [0xfff2d0, 0xffd27a, 0xffe08a]);
  assert.deepEqual([LOG_AIM.edge, LOG_AIM.edgeAlpha, LOG_AIM.edgeR, LOG_AIM.alpha], [0x3b2412, 0.55, 1.08, 0.7]);
  assert.ok(Math.abs(LOG_AIM.alpha + LOG_AIM.pulse - 0.92) < 1e-9, 'the ring breathes from 0.70 to 0.92');
  // The dark outline is drawn on every rung, the crowded one too, through the marks (no layer, no draw call of its own).
  for (const rung of ['crowded', 'economy', 'full']) {
    const fx = fxStub(rung === 'crowded');
    fx.economy = rung === 'economy';
    assert.ok(drawLogAim(fx, { ultReady: true, logPreview: { x: 1, z: 2, boss: false } }, () => 0, 0));
    assert.equal(fx.calls.mark[0][4], LOG_AIM.edge, rung);
    assert.equal(fx.calls.mark[1][4], LOG_AIM.ring, rung);
  }
  assert.deepEqual({ ...CHEER_AURA }, { color: 0xfff2d0, alpha: 0.18, inner: 0.93, lift: 0.046 });
  assert.deepEqual({ ...CHEER_NOTE }, { tint: 0xb8f0ec, speed: 0.85 });
  assert.deepEqual(NUMBER_STYLE.pong, ['#ffffff', 30]);
  assert.deepEqual(NUMBER_STYLE.pongBig, ['#ffd34b', 42]);
  assert.equal(NUMBER_STYLE.pongBig[1], Math.round(1.4 * NUMBER_STYLE.pong[1]), 'a leader\'s is 1.4 times the size');
  assert.deepEqual({ ...PONG }, { gap: 0.2, alive: 3, cheap: 2 });
  assert.ok(PRELOAD.includes('퐁'), '퐁 is painted with the rest, once');
});

// The view's own order for a throw (view/index.js, checked below): the 'logRoll' case starts the playback held and the flight, then arms the hold;
// the batch's burst and its hits wait; every frame the hold ticks, and on the landing frame plays them, lands the log and frees its playback.
test('3.6.0 a thrown log flies alone for 0.18 s: its burst ring and the burst\'s numbers wait for the landing, then it rolls on with one thump', () => {
  const stage = 4, open = practiceSim(stage, { seed: 19 }).state.openPaths;
  const road = MAP.paths.find(p => open.includes(p.id) && !p.air);
  const data = { WAVES: WAVES.map((waves, i) => i === stage - 1 ? [{ groups: [{ enemy: 'mouse', path: road.id, count: 6, interval: 0.35, delay: 0 }] }] : waves) };
  const save = practiceSim(stage, { seed: 19, data }).save(), cp = save.checkpoints.wave;
  cp.towers = []; for (const plot of cp.plots) plot.towerId = null; save.checkpoints.chapter = cp;
  const sim = createSim({ data, save }), s = sim.state, h = s.hero;
  if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
  assert.ok(sim.cmd({ type: 'ready' }).ok);
  for (let i = 0; i < 60 / DT && !(s.enemies.length >= 6 && s.enemies.every(e => e.d > 2)); i++) { Object.assign(h, { x: 30, z: 30 }); sim.step(DT); }
  const lead = s.enemies.reduce((a, b) => (a.d > b.d ? a : b));
  Object.assign(h, { x: lead.x + 3, z: lead.z, ult: 1, ultReady: true, casting: 0 });
  sim.drainEvents();
  for (let i = 0; i < Math.ceil(0.1 / DT) && !h.logPreview; i++) sim.step(DT);
  sim.drainEvents();
  assert.ok(sim.cmd({ type: 'ult' }).ok);
  const batch = sim.drainEvents();
  const kinds = batch.map(e => e.type + (e.by ? ':' + e.by : ''));
  const throwAt = kinds.indexOf('logRoll'), burstAt = kinds.indexOf('ult');
  assert.ok(throwAt >= 0 && batch[throwAt].from && burstAt > throwAt, 'the sim throws, then bursts, in one batch: ' + kinds);
  const burstHits = kinds.filter(k => k === 'hit:ult').length;
  assert.ok(burstHits >= 2, 'the burst hit several mice: ' + kinds);
  // The view's parts, without WebGL.
  const route = routes(MAP).get(batch[throwAt].pathId), fx = fxStub();
  const items = new Items(new THREE.Scene(), { geometry: () => new THREE.BoxGeometry() }, null, { height: () => 0 }, fx);
  const playback = new LogRollPlayback(), hold = new ThrowHold(), played = [];
  let stops = 0, clock = 0;
  const handle = events => {
    for (const e of events) {
      if (e.type === 'logRoll') {
        playback.start(e, !!e.from && items.logArc(e));
        if (items.flying(e.id)) hold.arm(e.id);
        played.push('logRoll');
        continue;
      }
      if (hold.wants(e) && hold.put(e)) continue;
      if (!e.logId || !playback.queue(e)) played.push(e.type + (e.by ? ':' + e.by : ''));
    }
    hold.close();
  };
  const scene = { hero: h, coins: [], projectiles: [], crates: [], traps: [], towers: [] };
  const frame = dt => {
    clock += dt;
    if (hold.tick(dt)) {
      const id = hold.logId;
      hold.drain(e => played.push('landed ' + e.type + (e.by ? ':' + e.by : '')));
      items.landLog(id); playback.release(id); stops++;
    }
    const logs = playback.frame(s.logs, dt, log => position(log, route, { segment: 0 }), () => {}, e => played.push('crush ' + e.by));
    items.update(scene, dt, clock, null, logs);
    return { drawn: items.layers.map.get('log').mesh.count, onRoad: logs.length };
  };
  handle(batch);
  assert.deepEqual(played.filter(k => k === 'ult' || k === 'hit:ult'), [], 'the ring and the burst\'s numbers wait');
  assert.equal(hold.count, 1 + burstHits);
  let frames = 0, landedAt = null;
  const dusts = () => (fx.calls.burst ?? []).filter(b => b[0] === 'dust' && b[4] === 9).length;
  for (let i = 0; i < 30; i++) {
    sim.step(DT); handle(sim.drainEvents());
    const before = stops, f = frame(DT);
    frames++;
    assert.equal(f.drawn, 1, 'one log at a time, frame ' + frames);
    if (stops > before) landedAt = frames;
    if (landedAt === null) {
      assert.equal(f.onRoad, 0, 'not on the road while in the air');
      assert.ok(items.flying(batch[throwAt].id));
      assert.ok(!played.some(k => k.startsWith('landed') || k.startsWith('crush')), 'nothing of the landing before it');
      assert.equal(dusts(), 0, 'no thump in the air');
    }
  }
  assert.equal(landedAt, Math.ceil(FEEL.throwFlight / DT - 1e-9), 'it lands on the frame its 0.18 s are up');
  assert.equal(stops, 1);
  const landed = played.filter(k => k.startsWith('landed'));
  assert.deepEqual(landed, ['landed ult', ...Array(burstHits).fill('landed hit:ult')], 'the ring first, then the burst\'s numbers, in the sim\'s order');
  assert.equal(dusts(), 1, 'one thump, on the road, as it lands');
  assert.ok(!items.flight.on, 'the road has it now');
  // Its flight drew the embers it trails: at most THROW_ARC.embers a frame (glows; no particles).
  assert.ok((fx.calls.glow ?? []).length > 0);
  // The hold is empty and plays later batches as they come.
  assert.equal(hold.count, 0);
  assert.equal(hold.wants({ type: 'ult' }), false);
});

test('3.6.0 the hold: a full queue plays at once, a deferred 퐁 (one white, one gold) shows at the landing, a reset forgets it all', () => {
  const hold = new ThrowHold(2);
  assert.equal(hold.wants({ type: 'ult' }), false, 'nothing waits without a throw');
  assert.equal(hold.deferPong(1, 0, 0, 0), false);
  hold.arm(7);
  assert.equal(hold.wants({ type: 'hit', by: 'tower' }), false, 'a tower\'s hit plays as it comes');
  assert.equal(hold.wants({ type: 'kill', by: 'ult' }), false, 'a fall plays as it comes (its body is gone from the sim)');
  assert.ok(hold.wants({ type: 'hit', by: 'ult' }) && hold.wants({ type: 'ult' }));
  assert.ok(hold.put({ type: 'ult' }) && hold.put({ type: 'hit', by: 'ult' }));
  assert.equal(hold.put({ type: 'hit', by: 'ult' }), false, 'full: that one plays now');
  assert.ok(hold.deferPong(3, 1, 2, 3));
  assert.equal(hold.deferPong(4, 1, 2, 3), false, 'one white 퐁 waits');
  assert.ok(hold.deferPong(5, 1, 2, 3, true), 'and one gold');
  hold.close();
  assert.equal(hold.deferPong(6, 1, 2, 3, true), false, 'only the throw\'s own batch');
  assert.equal(hold.tick(0.1), false);
  assert.equal(hold.tick(0.08), true);
  assert.equal(hold.tick(0.1), false, 'once');
  const ran = [], pongs = [];
  hold.drain(e => ran.push(e.type), (...a) => pongs.push(a));
  assert.deepEqual(ran, ['ult', 'hit']);
  assert.deepEqual(pongs, [[5, 1, 2, 3, true], [3, 1, 2, 3, false]]);
  hold.arm(8); hold.put({ type: 'ult' }); hold.deferPong(1, 0, 0, 0); hold.clear();
  assert.deepEqual([hold.count, hold.waiting, hold.pong.on], [0, false, false]);
  assert.equal(HOLD_MAX, 64);
});

test('3.6.0 \'퐁!\' over a fall the hero\'s hand made, none over a tower\'s; at most one each 0.2 s and three up (two on the phone rungs); a leader\'s in gold', () => {
  for (const by of ['hero', 'ult', 'log', 'fire']) assert.equal(pongStyle({ type: 'kill', by }), 'pong', by);
  for (const by of ['tower', 'dot', 'pop', undefined]) assert.equal(pongStyle({ type: 'kill', by }), null, String(by));
  assert.deepEqual([...PONG_BY].sort(), ['fire', 'hero', 'log', 'ult']);
  assert.equal(pongStyle({ type: 'kill', by: 'tower', boss: true }), 'pongBig', 'a leader\'s fall, whoever felled it');
  assert.equal(pongStyle({ type: 'kill', by: 'hero', boss: false, decoy: true }), null, 'a frost fox\'s look-alike is no kill');
  const ns = numbers();
  assert.equal(ns.pong(1, 0, 1, 0), true);
  assert.deepEqual(words(ns).map(l => [l.text, l.style, l.size]), [['퐁!', 'pong', 30]]);
  assert.equal(ns.pong(2, 3, 1, 0), false, 'not within 0.2 s of the last');
  ns.update(0.2); assert.equal(ns.pong(2, 3, 1, 0), true);
  ns.update(0.2); assert.equal(ns.pong(3, 6, 1, 0), true);
  ns.update(0.2); assert.equal(ns.pong(4, 9, 1, 0), false, 'three are up');
  assert.equal(words(ns).filter(l => l.text === '퐁!').length, 3);
  // A word, never summed into the damage over the same body.
  ns.add(3, 40, 6, 1, 0, 'normal', false, 50);
  assert.ok(words(ns).some(l => l.text === '40'));
  // A leader's gold one shows whatever the white ones are doing.
  assert.equal(ns.pong(9, 0, 4, 0, true), true);
  const gold = words(ns).find(l => l.style === 'pongBig');
  assert.deepEqual([gold.text, gold.size], ['퐁!', 42]);
  // Once the first has risen away (FEEL.numberLife), another may come.
  ns.update(0.3); words(ns);
  assert.equal(ns.pong(5, 12, 1, 0), true);
  // The economy and crowded rungs: two at most.
  const cheap = numbers();
  cheap.setBudget(true);
  assert.equal(cheap.pong(1, 0, 1, 0), true); cheap.update(0.21);
  assert.equal(cheap.pong(2, 3, 1, 0), true); cheap.update(0.21);
  assert.equal(cheap.pong(3, 6, 1, 0), false, 'two are up on the economy rung');
  cheap.reset();
  assert.equal(cheap.pong(1, 0, 1, 0), true, 'a reset forgets the last one');
});

test('3.6.0 the cheer circle: one faint ring at the edge of the hero\'s reach while a wave runs and he cheers a tower, none on the crowded rung', () => {
  const hero = { x: 3, z: -2, auraR: 5.1 }, towers = [{ cheered: false }, { cheered: true }];
  const at = (s, crowded = false) => { const fx = fxStub(crowded); return [drawCheerAura(fx, s, () => 0.5), fx.calls.mark ?? []]; };
  const [drew, marks] = at({ phase: 'wave', hero, towers });
  assert.equal(drew, true);
  assert.deepEqual(marks, [[3, 0.5 + CHEER_AURA.lift, -2, 5.1, 0xfff2d0, 0.18, CHEER_AURA.inner]]);
  assert.equal(at({ phase: 'countdown', hero, towers })[0], true);
  for (const phase of ['build', 'perk', 'chapterIntro', 'chapterClear']) assert.equal(at({ phase, hero, towers })[0], false, phase);
  assert.equal(at({ phase: 'wave', hero, towers: [{ cheered: false }] })[0], false, 'no tower cheered');
  assert.equal(at({ phase: 'wave', hero, towers: [] })[0], false);
  assert.equal(at({ phase: 'wave', hero, towers }, true)[0], false, 'not on the crowded rung');
});

test('3.6.0 the view wires the throw, the 퐁, the cheer and the quieter pops; the audio booms the burst as the log lands', () => {
  const view = readFileSync(new URL('../src/view/index.js', import.meta.url), 'utf8');
  assert.match(view, /logPlayback\.start\(e, !!e\.from && items\.logArc\(e\)\);/);
  assert.match(view, /if \(items\.flying\(e\.id\)\) hold\.arm\(e\.id\);/);
  assert.doesNotMatch(view, /2\.4 \* k \* \(1 - k\)/, 'the old line of stars along the throw is gone');
  assert.match(view, /if \(hold\.wants\(e\) && hold\.put\(e, e\.type === 'hit' \? enemies\.find\(e\.id\) \?\? null : null\)\) continue;\n\s*if \(!e\.logId \|\| !logPlayback\.queue\(e\)\) event\(e,s,i\);\n\s*\}\n\s*hold\.close\(\);/);
  assert.match(view, /if \(hold\.tick\(dt\)\) land\(s\);/);
  assert.match(view, /items\.landLog\(id\);\n\s*logPlayback\.release\(id\);\n\s*if \(!calm\) feel\.hitStop\(FEEL\.throwStop\);/);
  assert.match(view, /const word = pongStyle\(e\);/);
  assert.match(view, /if \(!\(e\.by === 'ult' && hold\.deferPong\(e\.id, e\.x, y, e\.z, big\)\)\) numbers\.pong\(e\.id, e\.x, y, e\.z, big\);/);
  assert.match(view, /drawCheerAura\(fx, s, groundAt\);/);
  assert.match(view, /hold\.clear\(\);/);
  // The cheer's note and the ×N rule (tests/ui.test.mjs) are the village's and the reward cues'.
  const village = readFileSync(new URL('../src/view/village.js', import.meta.url), 'utf8');
  assert.match(village, /rallied \? 0xffd66e : CHEER_NOTE\.tint, rallied \? 0\.65 : CHEER_NOTE\.speed/);
  // The audio: the whoosh at once, the boom FEEL.throwFlight later on its own clock; the burst's hits are the boom.
  const audio = readFileSync(new URL('../src/audio/index.js', import.meta.url), 'utf8');
  assert.match(audio, /\blogBurst: \[1, 0\.3\]/);
  assert.match(audio, /case 'logRoll': if \(e\.from\) thrown = true; break;/);
  assert.match(audio, /play\('ult', e, 6\);\n\s*play\('logBurst', e, 6, thrown \? FEEL\.throwFlight : 0\);/);
  assert.match(audio, /if \(thrown && e\.by === 'ult'\) break;/);
  const voices = [];
  const rec = { tone: (...a) => voices.push(['tone', ...a]), noise: (...a) => voices.push(['noise', ...a]) };
  effects.logBurst(rec, 0.18);
  assert.ok(voices.length >= 4 && voices.every(v => v[4].at >= 0.18 - 1e-9), 'every voice of the boom starts at the landing');
  voices.length = 0; effects.logBurst(rec);
  assert.ok(voices.some(v => !v[4]?.at), 'at once when nothing flies');
});
