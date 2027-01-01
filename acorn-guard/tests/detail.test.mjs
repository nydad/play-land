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
import { createSim } from '../tools/rules4.mjs';
import { practiceSim } from '../tools/rules4.mjs';
import { position, routes } from '../src/sim/world.js';
import { FEEL, NUMBER_STYLE } from '../src/view/feel.js';
import { Numbers, PONG } from '../src/view/numbers.js';
import { PRELOAD } from '../src/view/glyphs.js';
import { pongStyle, PONG_BY } from '../src/view/number-style.js';
import { ThrowHold, THROW_ARC, CHEER_AURA, HOLD_MAX, arcPeak, arcPoint, drawCheerAura, throwRouting, pongFor } from '../src/view/hand-feel.js';
import { Enemies, HELD_MAX } from '../src/view/enemies.js';
import { AwakenFx } from '../src/view/awaken-fx.js';
import { TRANSFORMS } from '../src/data/enemies.js';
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

// ---- The throw on the sim's own batches, through the view's own routing: view/hand-feel.js throwRouting is what view/index.js runs as it is (its
// handle and its update's frame; the wiring is pinned below). The parts are the view's own (Items, LogRollPlayback, Enemies, AwakenFx, Numbers)
// without WebGL; the view's case of an event is a stand-in doing what the view's does for a throw: the log's start, a fall's '퐁!' (pongFor, the
// view's own) and its body, a push played.
const ROADS = routes(MAP);
// Stage 4, ten mice on one road and no towers; hurt as towers would have them, every other one to 22 % (the burst fells those) and the rest to
// 35 % (the rolling log fells those). The hero stands by the leading one, his log ready.
function throwBoard() {
  const stage = 4, open = practiceSim(stage, { seed: 19 }).state.openPaths;
  const road = MAP.paths.find(p => open.includes(p.id) && !p.air);
  const data = { WAVES: WAVES.map((waves, i) => i === stage - 1 ? [{ groups: [{ enemy: 'mouse', path: road.id, count: 10, interval: 0.25, delay: 0 }] }] : waves) };
  const save = practiceSim(stage, { seed: 19, data }).save(), cp = save.checkpoints.wave;
  cp.towers = []; for (const plot of cp.plots) plot.towerId = null; save.checkpoints.chapter = cp;
  const sim = createSim({ data, save }), s = sim.state, h = s.hero;
  if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
  assert.ok(sim.cmd({ type: 'ready' }).ok);
  for (let i = 0; i < 60 / DT && !(s.enemies.length >= 10 && s.enemies.every(e => e.d > 2)); i++) { Object.assign(h, { x: 30, z: 30 }); sim.step(DT); }
  s.enemies.forEach((e, i) => { e.hp = e.maxHp * (i % 2 ? 0.22 : 0.35); });
  const lead = s.enemies.reduce((a, b) => (a.d > b.d ? a : b));
  Object.assign(h, { x: lead.x + 3, z: lead.z, ult: 1, ultReady: true, casting: 0 });
  sim.drainEvents();
  for (let i = 0; i < Math.ceil(0.1 / DT) && !h.logPreview; i++) sim.step(DT);
  sim.drainEvents();
  return sim;
}
const label = e => e.type + (e.by ? ':' + e.by : '');
function enemiesView(fx = fxStub()) {
  const camera = new THREE.PerspectiveCamera(34, 390 / 844, 0.25, 600);
  camera.position.set(0, 20, 12); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const efx = new Proxy({}, { get: (_, name) => (...a) => { (fx.calls['enemies.' + name] ??= []).push(a); } });
  const assets = { geometry: name => name === 'makeEnemyGeometry' ? { geometry: new THREE.BoxGeometry(), height: 1, size: 0.5 } : new THREE.BoxGeometry(),
    rig: () => ({ root: new THREE.Object3D(), parts: {} }) };
  const batches = { attach: rig => ({ rig: { root: rig.root, parts: rig.parts, update() {} } }), remove() {}, sync() {} };
  const terrain = { map: { decor: [] }, routes: new Map(), height: () => 0 };
  const feel = { flash: 1, deaths: 0, stops: 0, bossDeath() { this.deaths++; }, hitStop() { this.stops++; } };
  return { enemies: new Enemies(new THREE.Scene(), assets, batches, terrain, efx, camera, feel), feel, fx };
}
function throwView(sim) {
  const s = sim.state, { enemies, fx } = enemiesView();
  const items = new Items(new THREE.Scene(), { geometry: () => new THREE.BoxGeometry() }, null, { height: () => 0 }, fx);
  const logPlayback = new LogRollPlayback(), ns = numbers(), awaken = new AwakenFx(fx, { height: () => 0 }, enemies, ns);
  const hold = new ThrowHold(), pending = [], locations = new Map(), played = [], landed = [], gilded = [];
  const v = { enemies, items, logPlayback, awaken, ns, hold, played, landed, gilded, frames: 0, stops: 0, clock: 0 };
  function event(e, st, i) {
    played.push({ k: (i < 0 ? 'rolled ' : '') + label(e), id: e.id, frame: v.frames, pong: e.type === 'kill' ? pongFor(ns, e, 1) : false });
    if (e.type === 'logRoll') logPlayback.start(e, hold.waiting && hold.logId === e.id && items.logArc(e));
    else if (e.type === 'kill' && !e.decoy && !TRANSFORMS[e.enemy]) enemies.kill(e, false);
    else if (e.type === 'knock' && enemies.pushed.size) enemies.pushed.delete(e.id);
  }
  v.throws = throwRouting({ hold, pending, locations, enemies, items, logPlayback, awaken, event,
    gild: (e, i) => gilded.push({ id: e.id, by: e.by, drop: pending[i - 1]?.type === 'coinSpawn' && pending[i - 1].x === e.x && pending[i - 1].z === e.z }),
    restart() {}, onLand: batch => landed.push(batch), stop: () => v.stops++ });
  // One of the view's frames, in its order (view/index.js update): the bodies are indexed, the fire of a log in the air is known, the frame's
  // events and the landing play, then the dead, the logs and the acorns are drawn and the numbers age.
  v.frame = dt => {
    v.frames++; v.clock += dt;
    enemies.index(s);
    locations.clear();
    for (const e of pending) if (e.type === 'spawn' || e.type === 'kill') locations.set(e.id, e);
    if (hold.waiting) awaken.holdFire(sim.fields, hold.x, hold.z);
    awaken.mark(sim.fields, s.enemies);
    v.throws.frame(s, dt);
    enemies.updateDead(dt, s.t, s);
    const logs = logPlayback.frame(s.logs, dt, log => position(log, ROADS.get(log.pathId), { segment: 0 }), () => {}, e => event(e, s, -1));
    items.update(s, dt, v.clock, null, logs);
    v.logsDrawn = logs.length;
    ns.update(dt);
  };
  v.pongsUp = () => ns.pool.filter(n => n.active && n.style === 'pong').length;
  v.coinsDrawn = () => items.layers.map.get('acornCoin')?.mesh.count ?? 0;
  return v;
}

test('3.6.0 a thrown log flies for 0.18 s and all it made waits for the landing: the burst, its falls and their 퐁, the acorns, the ×N, the fire, the pushes, the crushes', () => {
  // Two shapes of delivery: the throw's batch in a frame of its own with no tick (its falls come in the next batch: finding 1), and the throw's
  // batch with its first tick's.
  for (const shape of ['alone', 'with its tick']) {
    const sim = throwBoard(), s = sim.state, v = throwView(sim);
    v.frame(DT);
    assert.ok(sim.cmd({ type: 'ult' }).ok);
    const made = [], heard = [];
    // main.js deliver: the view's handle first; the HUD and the audio read what it left in the batch.
    const deliver = () => { const events = sim.drainEvents(); made.push(...events); v.throws.handle(events); heard.push(...events); };
    if (shape === 'with its tick') sim.step(DT);
    deliver();
    const thrown = made.find(e => e.type === 'logRoll' && e.from);
    assert.ok(thrown && v.hold.waiting && v.hold.logId === thrown.id, shape + ': the log leaves the hands');
    const flight = Math.ceil(FEEL.throwFlight / DT - 1e-9);
    let landedAt = null, landing = null, firePatches = 0, pushedInAir = 0, heldBodies = 0;
    for (let f = 1; f <= 40; f++) {
      if (f > 1 || shape === 'with its tick') { if (f > 1) sim.step(DT); deliver(); }
      const before = v.stops;
      v.frame(DT);
      if (v.stops > before) { landedAt = f; landing = v.frames; }
      if (landedAt !== null) continue;
      // In the air: nothing of the landing shows, sounds or is said.
      assert.ok(!v.played.some(p => /^(ult|hit:ult|kill:ult|hit:log|kill:log|multiKill|knock|rolled )/.test(p.k)), shape + ' frame ' + f + ': ' + v.played.map(p => p.k));
      assert.ok(!heard.some(e => ['ult', 'multiKill', 'knock'].includes(e.type) || e.by === 'ult' || e.by === 'log'), 'the HUD and the audio hear none of it');
      assert.equal(v.pongsUp(), 0, 'no 퐁 before the landing');
      assert.ok(v.items.flying(thrown.id), 'in the air');
      assert.equal(v.logsDrawn, 0, 'the log is not on the road');
      // What the sim already shows waits too: a felled mouse stands where it fell, its acorns are not drawn, its fire is not lit, a pushed one
      // stands where it stood.
      const held = v.enemies.dead.filter(d => d.held);
      assert.ok(held.every(d => d.age === 0));
      heldBodies = Math.max(heldBodies, held.length);
      assert.equal(v.enemies.dead.length, held.length, 'no body tumbles yet');
      assert.equal(v.coinsDrawn(), s.coins.filter(c => !v.items.heldCoins.has(c.id)).length);
      const fire = sim.fields.filter(x => x.kind === 'fire');
      if (fire.length) {
        assert.ok(v.awaken.heldFire !== null && fire.every(x => x.p === v.awaken.heldFire), 'the fire is the log\'s');
        assert.ok(!v.awaken.embers.some(x => x.kind === 'fire'), 'not lit');
        firePatches = fire.length;
      }
      pushedInAir = Math.max(pushedInAir, v.enemies.pushed.size);
    }
    assert.equal(landedAt, flight, shape + ': it lands on the frame its 0.18 s are up');
    assert.equal(v.stops, 1, 'one held breath');
    assert.ok(heldBodies >= 3 && firePatches >= 1 && pushedInAir >= 3, [heldBodies, firePatches, pushedInAir].join());
    // The landing: what was held, in the sim's order, as one batch for the HUD and the audio.
    assert.equal(v.landed.length, 1);
    const batch = v.landed[0], kinds = batch.map(label);
    assert.equal(kinds[0], 'ult', 'the burst first');
    const fells = kinds.filter(k => k === 'kill:ult').length;
    assert.ok(fells >= 3 && kinds.includes('multiKill') && kinds.includes('hit:log'), kinds.join(' '));
    batch.forEach((e, i) => { if (e.type === 'kill') assert.equal(batch[i - 1].type, 'coinSpawn', 'each fall with its acorns'); });
    assert.ok(kinds.indexOf('multiKill') > kinds.lastIndexOf('kill:ult'));
    // Nothing is lost or said twice: every event the sim made reaches the HUD and the audio once, in a batch or with the landing.
    const count = list => list.reduce((m, e) => m.set(e, (m.get(e) ?? 0) + 1), new Map());
    const all = count(made), got = count([...heard, ...batch]);
    assert.equal(got.size, all.size);
    for (const [e, n] of all) assert.equal(got.get(e), n);
    // The view played it on the landing frame: the burst's falls with a 퐁 (one each PONG.gap s: the first), gilded from their own acorns.
    const atLanding = v.played.filter(p => p.frame === landing);
    assert.ok(atLanding.some(p => p.k === 'kill:ult' && p.pong), 'a 퐁 over the burst\'s first fall, at the landing');
    assert.equal(v.played.find(p => p.k === 'kill:ult').frame, landing);
    assert.ok(v.gilded.filter(g => g.by === 'ult').length === fells && v.gilded.every(g => g.drop), 'each fall finds its acorns before it');
    assert.equal(v.items.heldCoins.size, 0, 'the acorns show');
    assert.equal(v.awaken.heldFire, null, 'the fire is lit');
    // The rolling log's falls come as the log reaches them, each after its own crush.
    const crushes = v.played.filter(p => p.k === 'rolled hit:log');
    const logFalls = v.played.filter(p => /kill:log$/.test(p.k));
    assert.ok(logFalls.length >= 2, v.played.map(p => p.k).join(' '));
    for (const fall of logFalls) {
      const crush = v.played.findIndex(p => p.k === 'rolled hit:log' && p.id === fall.id);
      assert.ok(crush >= 0 && crush < v.played.indexOf(fall), 'mouse ' + fall.id + ' falls after its crush');
      assert.ok(fall.frame >= landing);
    }
    assert.ok(crushes.every(p => p.frame >= landing));
    // Every body fell, once; no push is left over.
    for (let i = 0; i < 120; i++) { sim.step(DT); deliver(); v.frame(DT); }
    assert.equal(v.enemies.dead.filter(d => d.held).length, 0);
    assert.equal(v.enemies.pushed.size, 0);
    const fallen = v.played.filter(p => /kill:/.test(p.k)).map(p => p.id);
    assert.equal(new Set(fallen).size, fallen.length);
    assert.ok(v.pongsUp() <= PONG.alive);
  }
});

test('3.6.0 \'퐁!\' over the hero\'s falls, none over a tower\'s, on the sim\'s own kills through the view\'s routing', () => {
  const sim = practiceSim(2, { seed: 19 }), s = sim.state;
  if (s.phase === 'chapterIntro') sim.cmd({ type: 'skipIntro' });
  assert.ok(sim.cmd({ type: 'ready' }).ok);
  const v = throwView(sim);
  for (let i = 0; i < 20 / DT; i++) { sim.step(DT); v.throws.handle(sim.drainEvents()); v.frame(DT); }
  const falls = v.played.filter(p => p.k.startsWith('kill:'));
  const by = k => falls.filter(p => p.k === 'kill:' + k);
  assert.ok(by('tower').length > 20 && by('hero').length > 0, falls.map(p => p.k).join(' '));
  assert.ok(by('tower').every(p => !p.pong), 'a tower\'s fall keeps its poof');
  assert.ok(by('hero').some(p => p.pong), 'the hero\'s own get their 퐁');
  assert.equal(v.stops, 0, 'no throw, nothing held');
});

test('3.6.0 the hold: what waits for the landing, a full queue plays at once, a reset forgets it all', () => {
  const hold = new ThrowHold(6), take = (...events) => events.map((e, i) => hold.take(events, i));
  assert.deepEqual(take({ type: 'ult' }, { type: 'hit', by: 'ult' }), [false, false], 'nothing waits without a throw');
  assert.deepEqual(take({ type: 'logRoll', id: 3, x: 1, z: 2 }), [false], 'a log that only rolls (no `from`) does not fly');
  assert.equal(hold.waiting, false);
  assert.deepEqual(take({ type: 'logRoll', id: 4, x: 1, z: 2, from: { x: 0, z: 0 } }), [false], 'the throw plays itself now');
  assert.deepEqual([hold.waiting, hold.logId, hold.x, hold.z, hold.left], [true, 4, 1, 2, FEEL.throwFlight]);
  // The burst and its run (its hits and the pushes and broken shields they made); the run ends at the first event it did not make.
  assert.deepEqual(take({ type: 'ult', x: 1, z: 2 }, { type: 'hit', by: 'ult', id: 7 }, { type: 'knock', id: 7, dist: 1 }, { type: 'shieldBreak', id: 7 },
    { type: 'hit', by: 'tower', id: 8 }, { type: 'knock', id: 8, dist: 1 }), [true, true, true, true, false, false]);
  hold.clear();
  take({ type: 'logRoll', id: 5, x: 1, z: 2, from: { x: 0, z: 0 } });
  assert.deepEqual(take(
    { type: 'coinSpawn', x: 3, z: 3, ids: [1] }, { type: 'coinSpawn', x: 3, z: 3, ids: [2] }, { type: 'kill', by: 'ult', id: 9, x: 3, z: 3 },
    { type: 'jackpot', x: 3, z: 3 }), [true, true, true, true], 'a fall the burst made, its acorns before it and its jackpot after it');
  hold.clear();
  take({ type: 'logRoll', id: 6, x: 1, z: 2, from: { x: 0, z: 0 } });
  assert.deepEqual(take(
    { type: 'coinSpawn', x: 4, z: 4, ids: [3] }, { type: 'kill', by: 'hero', id: 10, x: 4, z: 4 }, { type: 'jackpot', x: 4, z: 4 },
    { type: 'kill', by: 'ult', id: 11, x: 5, z: 5, decoy: true }, { type: 'hit', by: 'log', logId: 6, id: 12 }, { type: 'knock', logId: 6, id: 12, dist: 1 },
    { type: 'kill', by: 'log', id: 12, x: 6, z: 6 }, { type: 'multiKill', count: 4 }),
    [false, false, false, false, true, true, true, true], 'the hero\'s own fall plays now; a look-alike is no fall; the rolling log\'s crushes and falls and every ×N wait');
  assert.equal(hold.list.length, 4);
  assert.deepEqual(take({ type: 'hit', by: 'ult', id: 1 }, { type: 'hit', by: 'ult', id: 2 }, { type: 'hit', by: 'ult', id: 3 }), [true, true, false], 'full: that one plays now');
  assert.equal(hold.tick(0.1), false);
  assert.equal(hold.tick(0.08), true, 'down after 0.18 s');
  assert.equal(hold.tick(0.1), false, 'once');
  assert.equal(hold.waiting, false);
  const batch = hold.release();
  assert.deepEqual(batch.map(e => e.type), ['hit', 'knock', 'kill', 'multiKill', 'hit', 'hit']);
  assert.deepEqual([hold.list.length, hold.bodies.length], [0, 0]);
  assert.deepEqual(take({ type: 'ult' }), [false], 'later batches play as they come');
  // The game stops for a card while the log is in the air (the view stands still on the perk screen): it lands at once, on the next frame.
  take({ type: 'logRoll', id: 8, x: 1, z: 2, from: { x: 0, z: 0 } });
  assert.deepEqual(take({ type: 'ult' }, { type: 'perkOffer' }), [true, false]);
  assert.equal(hold.tick(0), true);
  assert.deepEqual(hold.release().map(e => e.type), ['ult']);
  take({ type: 'logRoll', id: 7, x: 1, z: 2, from: { x: 0, z: 0 } }); take({ type: 'ult' }); hold.clear();
  assert.deepEqual([hold.list.length, hold.waiting, hold.logId], [0, false, null]);
  assert.equal(HOLD_MAX, 512);
});

test('3.6.0 a held fall stands where it fell until it plays, then tumbles once; one left HELD_MAX s falls on its own; a held push is drawn where it stood', () => {
  const { enemies, feel, fx } = enemiesView();
  const field = { phase: 'wave', enemies: [], bosses: [], t: 1 };
  const leader = { type: 'kill', id: 5, enemy: 'mole', boss: false, elite: true, by: 'ult', x: 2, y: 0, z: 3 };
  enemies.kill(leader, false, true);
  assert.equal(enemies.dead.length, 1);
  assert.equal(feel.stops, 0, 'an elite\'s stop waits with its fall');
  for (let i = 0; i < 30; i++) enemies.updateDead(DT, 1, field);
  assert.deepEqual([enemies.dead[0].held, enemies.dead[0].age], [true, 0], 'upright, as it was');
  enemies.kill(leader, false, true);
  assert.equal(enemies.dead.length, 1, 'held again: nothing new');
  enemies.kill(leader, false);
  assert.deepEqual([enemies.dead.length, enemies.dead[0].held, feel.stops], [1, false, 1], 'it plays: the same body tumbles, its stop with it');
  enemies.updateDead(DT, 1, field);
  assert.ok(enemies.dead[0].age > 0);
  enemies.kill(leader, false);
  assert.equal(enemies.dead.length, 1, 'a body falls once');
  // A leader held, then lost (its fall never came unheld): it falls on its own after HELD_MAX s, its bursts with it, and once.
  const king = { type: 'kill', id: 6, enemy: 'moleking', boss: true, by: 'log', x: 0, y: 0, z: 0 };
  enemies.kill(king, false, true);
  assert.equal(feel.deaths, 0);
  let t = 0;
  while (enemies.dead.find(d => d.id === 6).held) { enemies.updateDead(DT, 1, field); t += DT; }
  assert.ok(Math.abs(t - HELD_MAX) < DT + 1e-9 && feel.deaths === 1, String(t));
  enemies.kill(king, false);
  assert.equal(enemies.dead.filter(d => d.id === 6).length, 1);
  assert.equal(feel.deaths, 1);
  assert.equal(HELD_MAX, 1.5);
  // A push the landing holds: the body is drawn that far ahead along its way (yaw 0: along +z), where it stood.
  const body = { id: 9, type: 'beetle', x: 0, y: 0, z: 0, size: 0.5, hp: 5, maxHp: 5, hitX: 0, hitZ: 0, yaw: 0, d: 4, hidden: false, spawnT: 1 };
  const s = { enemies: [body], bosses: [], openPaths: [], phase: 'wave', t: 1 };
  const shadow = () => {
    fx.calls['enemies.mark'] = [];
    enemies.index(s); enemies.update(s, DT, 1, DT);
    return fx.calls['enemies.mark'][0];
  };
  const at = shadow();
  enemies.pushed.set(9, 1.25);
  const back = shadow();
  assert.ok(Math.abs(back[2] - at[2] - 1.25) < 1e-9 && Math.abs(back[0] - at[0]) < 1e-9, [at, back].join(' | '));
  enemies.reset();
  assert.equal(enemies.pushed.size, 0);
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
  // A 퐁 the budget has no room for (every place taken by a word that ranks over it) is not shown and does not count as the last one.
  const full = numbers();
  assert.equal(full.pong(1, 0, 1, 0), true);
  full.update(0.2);
  full.setBudget(false, true);
  for (let i = 0; i < 8; i++) full.add(100 + i, 5, i, 1, 0, 'gold');
  assert.equal(full.pong(2, 3, 1, 0), false, 'no room');
  full.setBudget(false, false);
  full.update(0.05);
  assert.equal(full.pong(3, 6, 1, 0), true, 'room again: it shows, 0.05 s after the one that had none');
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

test('3.6.0 the view runs the throw\'s routing as it is; the HUD and the audio get what it held as it lands; the boom is the landing\'s', () => {
  const view = readFileSync(new URL('../src/view/index.js', import.meta.url), 'utf8');
  // The routing tested above on the sim's batches is the view's own: its handle and its frame, with its own parts.
  assert.match(view, /const throws = throwRouting\(\{ hold, pending, locations, enemies, items, logPlayback, awaken, event, gild, restart,\n\s*settle: \(\) => \{ blast = null; \}, onLand: batch => options\.onLand\?\.\(batch\), stop: \(\) => \{ if \(!calm\) feel\.hitStop\(FEEL\.throwStop\); \} \}\);/);
  assert.match(view, /function handle\(events\) \{\n\s*if \(disposed\) return;\n\s*throws\.handle\(events\);\n\s*\}/);
  assert.match(view, /if \(hold\.waiting\) awaken\.holdFire\(fields, hold\.x, hold\.z\);\n\s*awaken\.mark\(fields, s\.enemies\);/);
  assert.match(view, /throws\.frame\(s, dt\);/);
  assert.doesNotMatch(view, /for \(let i ?= ?0; ?i ?< ?pending\.length; ?i\+\+\) (?!throws)/, 'no other loop plays the frame\'s events');
  assert.match(view, /e=>event\(e,s,-1\)\);/, 'a crush (and a fall behind it) plays as the log reaches it');
  // The view's own cases the stand-in above copies: the log's start, a fall's 퐁 and body, a held push played.
  assert.match(view, /logPlayback\.start\(e, hold\.waiting && hold\.logId === e\.id && items\.logArc\(e\)\);/);
  assert.match(view, /pongFor\(numbers, e, \(e\.y \?\? 0\) \+ enemies\.headHeight\(enemies\.find\(e\.id\) \?\? locations\.get\(e\.id\)\) \+ terrain\.height\(e\.x, e\.z\) \+ 0\.2\);\n\s*if \(!TRANSFORMS\[e\.enemy\]\) enemies\.kill\(e, bearSits\(s\)\);/);
  assert.match(view, /case 'knock': \{\n(\s*\/\/.*\n)*\s*if \(enemies\.pushed\.size\) enemies\.pushed\.delete\(e\.id\);/);
  assert.doesNotMatch(view, /2\.4 \* k \* \(1 - k\)/, 'the old line of stars along the throw is gone');
  assert.match(view, /drawCheerAura\(fx, s, groundAt\);/);
  assert.match(view, /hold\.clear\(\);/);
  // main.js: the HUD and the audio hear what the view held with the landing (the audio as late: the stage may have ended meanwhile).
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  // 3.6.0 review: through ui.land, which hands the batch to ui.handle and then lets the boss HUD go of the leaders it kept for the landing.
  assert.match(main, /onLand: events => \{ if \(!sim\) return; ui\.land\(events\); if \(!paused\) audio\.handle\(events, sim\.state, true\); \},/);
  assert.match(main, /view\.handle\(events\);\n\s*ui\.handle\(events\);\n\s*if \(!paused\) audio\.handle\(events, sim\.state\);/, 'the view first');
  // The cheer's note and the ×N rule (tests/ui.test.mjs) are the village's and the reward cues'.
  const village = readFileSync(new URL('../src/view/village.js', import.meta.url), 'utf8');
  assert.match(village, /rallied \? 0xffd66e : CHEER_NOTE\.tint, rallied \? 0\.65 : CHEER_NOTE\.speed/);
  // The audio: the whoosh as the log leaves the hands; the boom with the burst, which comes with the landing (on the view's clock, whatever slows
  // it: no time of its own on the audio clock); the burst's hits are the boom; the ×N chime only with the pill (6.0.0: and not while a sweep's own scale climbs).
  const audio = readFileSync(new URL('../src/audio/index.js', import.meta.url), 'utf8');
  assert.match(audio, /\blogBurst: \[1, 0\.3\]/);
  assert.match(audio, /case 'logRoll': if \(e\.from\) play\('ult', e, 6\); break;/);
  assert.match(audio, /case 'ult': burst = true; play\('logBurst', e, 6\); break;/);
  assert.match(audio, /if \(burst && e\.by === 'ult'\) break;/);
  assert.match(audio, /case 'multiKill': if \(!sweeping && multiShows\(state, e\.count\)\) play\('multiKill', e, 4\); break;/);
  assert.doesNotMatch(audio, /throwFlight/, 'no flight time of its own');
  const voices = [];
  const rec = { tone: (...a) => voices.push(['tone', ...a]), noise: (...a) => voices.push(['noise', ...a]) };
  effects.logBurst(rec, 0.18);
  assert.ok(voices.length >= 4 && voices.some(v => !v[4]?.at), 'the boom starts at once: ' + JSON.stringify(voices));
  assert.ok(voices.every(v => (v[4]?.at ?? 0) <= 0.18 + 1e-9), 'its crackle within 0.18 s');
});
