// 6.0.0 떼의 걸음, 날아가는 몸, 대장의 휘청 (view/crowd-lanes.js, enemies.js, crowd.js, numbers.js): what can be told without eyes. View only, a run with v6 only.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MARCH, EASE, TURN, THROW, laneOf, marchAt, shadeOf, sizeOf, throwOf } from '../src/view/crowd-lanes.js';
import { Enemies, GRAND } from '../src/view/enemies.js';
import { CrowdFx } from '../src/view/crowd.js';
import { CROWD_FX } from '../src/view/crowd-look.js';
import { Numbers, hudBoxes } from '../src/view/numbers.js';
import { PRELOAD } from '../src/view/glyphs.js';
import { effects } from '../src/audio/effects.js';
import { makeBoss } from '../src/art/index.js';
import { OVERLAY } from '../src/data/v6/waves.js';
import { createSim } from '../src/sim/index.js';

// A road: 30 m east, then 20 m north.
const seg = (x, z, dx, dz, start, end) => ({ x, z, dx, dz, start, end, yaw: Math.atan2(dx, dz) });
const road = { length: 50, segments: [seg(0, 0, 1, 0, 0, 30), seg(30, 0, 0, -1, 30, 50)] };
const body = (id, d, more = {}) => {
  const s = road.segments[d < 30 ? 0 : 1];
  return { id, type: 'mouse', pathId: 'N', d, x: s.x + s.dx * (d - s.start), z: s.z + s.dz * (d - s.start), y: 0, yaw: s.yaw, size: 0.55, hitX: 0, hitZ: 0, hp: 5, maxHp: 5, spawnT: 9, ...more };
};
const at = e => ({ ...marchAt(e, road, {}) });

test('6.0.0 every horde of both campaigns is a marching species', () => {
  const kinds = new Set();
  for (const story of Object.values(OVERLAY)) for (const stage of Object.values(story)) for (const wave of Object.values(stage))
    for (const g of [...(wave.add ?? []), ...(wave.replace ?? [])]) if (g.horde) kinds.add(g.enemy);
  assert.ok(kinds.size >= 2);
  for (const k of kinds) assert.ok(MARCH[k], k + ' walks across the whole road');
});

test('6.0.0 a horde fills the road: ninety mice in every sixth of its width, out of the burrow\'s mouth, each in its own place for good', () => {
  const sixths = Array(6).fill(0), half = MARCH.mouse.half;
  for (let id = 1000; id < 1090; id++) {
    const d = 8 + (id - 1000) * 0.07, p = at(body(id, d));
    assert.ok(Math.abs(p.z) <= half + 1e-9 && Math.abs(p.x - d) <= MARCH.mouse.ahead + 1e-9);
    sixths[Math.min(5, Math.floor((p.z + half) / (2 * half) * 6))]++;
    assert.equal(at(body(id, d + 3)).z, p.z, 'the same lane further on');
    assert.ok(Math.abs(at(body(id, 0)).z) < 1e-9, 'it comes out of the middle of the mouth');
    assert.ok(Math.abs(at(body(id, EASE / 2)).z) <= Math.abs(p.z) + 1e-9);
  }
  for (const n of sixths) assert.ok(n >= 10 && n <= 20, sixths.join(' '));
  const sizes = Array.from({ length: 90 }, (_, id) => sizeOf('mouse', id));
  assert.ok(Math.min(...sizes) < 0.93 && Math.max(...sizes) > 1.07 && Math.max(...sizes) <= 1.1 + 1e-9);
  assert.ok(new Set(Array.from({ length: 12 }, (_, id) => shadeOf(id))).size >= 3);
  assert.equal(sizeOf('boar', 3), 1);
});

test('6.0.0 a crowd wheels round a corner: no jump in place or heading, where the sim turns in one step', () => {
  for (let id = 0; id < 40; id++) {
    let last = at(body(id, 30 - 2 * TURN));
    for (let d = 30 - 2 * TURN; d < 30 + 2 * TURN; d += 0.05) {
      const p = at(body(id, d));
      assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 0.25, id + ' at ' + d.toFixed(2));
      assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw - last.yaw), Math.cos(p.yaw - last.yaw))) < 0.3);
      last = p;
    }
  }
});

test('6.0.0 a blast throws bodies out from its middle, the nearest the furthest, and its front reaches the far ones later', () => {
  const blast = { x: 0, z: 0, r: 2.4 }, out = {};
  for (let id = 0; id < 60; id++) {
    const a = id * 0.7, r = 0.3 + (id % 6) * 0.45, x = r * Math.cos(a), z = r * Math.sin(a);
    throwOf(id, x, z, blast, 0, 0, out);
    assert.ok(Math.hypot(x + out.dx, z + out.dz) > r + 1, 'it lands well outside where it stood');
    assert.ok(out.dx * x + out.dz * z > 0, 'outward');
    assert.ok(out.wait <= THROW.most && out.time < 0.9 && out.high > 0.3);
  }
  const mean = r => { let s = 0; for (let id = 0; id < 50; id++) { throwOf(id, r, 0, blast, 0, 0, out); s += Math.hypot(out.dx, out.dz); } return s / 50; };
  assert.ok(mean(0.4) > mean(1.5) && mean(1.5) > mean(3));
  const front = r => throwOf(1, r, 0, blast, 0, 0, out).wait;
  assert.ok(front(2) > front(1));
  throwOf(7, 5, 5, null, 1, 0, out);
  assert.ok(Math.hypot(out.dx, out.dz) < 1.5 && out.dx > 0, 'a plain shot only knocks it back, the way it flew');
});

// The real Enemies on a bare scene: only what it asks of its neighbours is stood in for.
function field() {
  const calls = {}, note = new Proxy({}, { get: (_, k) => k === 'pieces' ? new Proxy({}, { get: () => ({ add() {} }) }) : k === 'economy' || k === 'crowded' ? false : (...a) => { (calls[k] ??= []).push(a); } });
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const assets = { geometry: name => name === 'makeEnemyGeometry' ? { geometry, height: 0.8, size: 0.5 } : geometry, rig: (_, type) => makeBoss(type) };
  const batches = { attach: rig => ({ rig }), sync() {}, remove(r) { if (r) calls.removed = (calls.removed ?? 0) + 1; } };
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
  camera.position.set(15, 40, 30); camera.lookAt(15, 0, 0); camera.updateMatrixWorld();
  const feel = { motion: 1, flash: 1, bossDeath() { calls.slow = true; }, hitStop() {} };
  const e = new Enemies(new THREE.Scene(), assets, batches, { height: () => 0, map: { barn: { x: 0, z: 0, doors: {} }, decor: [] }, routes: new Map([['N', road]]) }, note, camera, feel);
  e.routes = new Map([['N', road]]);
  return { e, calls };
}
const state = (enemies, v6 = true) => ({ t: 1, phase: 'wave', chapter: 1, mode: 'story', run: v6 ? { v6: true } : {}, openPaths: ['N'], enemies, bosses: enemies.filter(b => b.boss), barn: { x: 0, z: 0 } });
const frame = (view, s, dt = 1 / 60) => { s.t += dt; view.index(s); view.update(s, dt, s.t, dt); };
const placed = (view, type, i = 0) => { const m = new THREE.Matrix4(); view.layers.map.get(type).mesh.getMatrixAt(i, m); return new THREE.Vector3().setFromMatrixPosition(m); };

test('6.0.0 bodies, hits and falls share one drawn place; an old run keeps its file down the middle', () => {
  const mouse = body(1007, 12), { e } = field(), s = state([mouse]);
  frame(e, s);
  const seen = placed(e, 'mouse'), shown = { ...e.shown(mouse) };
  assert.ok(Math.abs(seen.z - shown.z) < 1e-5 && Math.abs(seen.x - shown.x) < 1e-5 && Math.abs(shown.z) > 0.05);
  assert.equal(e.nearest(mouse.x, mouse.z).z, shown.z, 'a spark finds it');
  e.blow = { from: { x: 12, z: 0, r: 2 }, many: true };
  e.kill({ id: 1007, enemy: 'mouse', x: mouse.x, y: 0, z: mouse.z });
  assert.ok(Math.abs(e.dead[0].x - shown.x) < 1e-9 && Math.abs(e.dead[0].z - shown.z) < 1e-9 && e.dead[0].fly);
  let popped = null;
  e.onPop = (x, y, z) => { popped = { x, z }; };
  s.enemies = [];
  for (let i = 0; i < 90 && !popped; i++) frame(e, s);
  assert.ok(Math.hypot(popped.x - 12, popped.z) > Math.hypot(shown.x - 12, shown.z) + 0.9, 'thrown outward, popped there');
  for (let i = 0; i < 60; i++) frame(e, s);
  assert.equal(e.dead.length, 0);
  const old = field(), before = body(1007, 12), t = state([before], false);
  frame(old.e, t);
  assert.ok(Math.abs(placed(old.e, 'mouse').z) < 1e-6);
  assert.equal(old.e.art('mouse', false, 1007), 1.6);
  old.e.kill({ id: 1007, enemy: 'mouse', x: 12, y: 0, z: 0 });
  assert.equal(old.e.dead[0].fly, false); assert.equal(old.e.dead[0].grand, false);
});

test('6.0.0 휘청: a leader sits down dazed for as long as it is told or its staggerT lasts, then gets up; every rig has the pose', () => {
  for (const type of ['boar', 'moleking', 'crowking', 'kingbeetle', 'bear', 'antking', 'frostfox', 'owl', 'hedgeking', 'eagle', 'otterking', 'mantis', 'stag']) {
    const rig = makeBoss(type), pose = { speed: 0, hpFrac: 0.5, hitT: 99, t: 2 };
    for (let i = 0; i < 20; i++) rig.update(1 / 60, pose);
    const y = rig.parts.body.position.y, roll = rig.parts.head.rotation.z;
    rig.update(1 / 60, { ...pose, daze: 1 });
    assert.ok(rig.parts.body.position.y < y - 0.2, type + ' sits');
    for (let i = 0; i < 5; i++) rig.update(1 / 60, pose);
    assert.ok(Math.abs(rig.parts.head.rotation.z - roll) < 1e-9, type + ' holds its head up again');
  }
  const { e } = field(), boar = body(5, 10, { type: 'boar', boss: true, size: 1.4 }), s = state([boar]);
  frame(e, s);
  e.stumble(5, 0.8);
  for (let i = 0; i < 20; i++) frame(e, s);
  assert.ok(e.bosses.get(5).daze > 0.9);
  for (let i = 0; i < 80; i++) frame(e, s);
  assert.equal(e.bosses.get(5).daze, 0);
  boar.staggerT = 1;
  for (let i = 0; i < 20; i++) frame(e, s);
  assert.ok(e.bosses.get(5).daze > 0.9, 'the sim\'s own clock holds it too');
});

test('6.0.0 a leader down takes its time: it topples, the ground jumps once, it bursts once', () => {
  const { e, calls } = field(), boar = body(5, 10, { type: 'boar', boss: true, size: 1.4 }), s = state([boar]);
  let thuds = 0, bursts = 0, at = 0;
  e.onThud = () => thuds++; e.onBurst = () => bursts++;
  frame(e, s);
  s.enemies = []; s.bosses = [];
  e.kill({ id: 5, enemy: 'boar', boss: true, x: 10, y: 0, z: 0 });
  while (!bursts && at < 3) { frame(e, s); at += 1 / 60; }
  assert.deepEqual([thuds, bursts, e.dead.length, calls.removed], [1, 1, 0, 1]);
  assert.ok(Math.abs(at - GRAND.totter - GRAND.topple - GRAND.lie) < 0.06 && at > 0.7, at.toFixed(2));
  assert.ok(calls.slow, 'the slow beat of a leader\'s death stays');
});

test('6.0.0 while the count is up a popped body\'s acorn flies to the leader; the stagger\'s words and sounds are ready', () => {
  const said = [], note = new Proxy({}, { get: (_, k) => k === 'economy' || k === 'crowded' ? false : k === 'flights' ? { add() {} } : () => {} });
  const crowd = new CrowdFx({ fx: note, terrain: { height: () => 0, map: { barn: { r: 2 } } }, feel: { motion: 1, flash: 1, shake: 1, clock: 9, bump() {}, hitStop() {} }, camera: { kick() {} }, enemies: {}, village: { hop() {} }, calm: false,
    numbers: { sweepAt() {}, sweepEnd() {}, add: (...a) => said.push(a[5]) } });
  const hero = { x: 4, z: 4 }, s = t => ({ t, mode: 'story', phase: 'wave', enemies: [], barn: { x: 0, z: 0 }, hero, run: { v6: true } });
  crowd.update(s(1), 0.016, new Map(), 1);
  crowd.pop(0, 0, 0);
  assert.equal(crowd.acorns.length, 0, 'a lone pop keeps to the coins on the grass');
  for (let i = 0; i < CROWD_FX.show + 4; i++) crowd.fell({ x: i * 0.2, z: 0 }, 1.1, i * 0.2, 0, { x: 1, z: 0, r: 2 });
  assert.deepEqual([crowd.blow.from.x, crowd.blow.many], [1, true]);
  crowd.update(s(1.1), 0.016, new Map(), 1.1);
  for (let i = 0; i < 400; i++) crowd.pop(0, 0, 0);
  assert.ok(crowd.acorns.length > 50 && crowd.acorns.length <= CROWD_FX.air[0]);
  for (let i = 1; i < 90; i++) crowd.update(s(1.1 + i / 30), 1 / 30, new Map(), 1.1 + i / 30);
  assert.equal(crowd.acorns.length, 0);
  crowd.stagger({ id: 1, n: 2, time: 1.5 }, {}, 0, 0, 0, 2.5, hero); crowd.thud(0, 0, 0, 1.4);
  assert.deepEqual(said, ['stumble', 'fallen']);
  for (const ch of '휘청쿵!') assert.ok(PRELOAD.includes(ch), ch);
  for (const name of ['bossStagger', 'bossThud']) {
    const v = []; effects[name]({ tone: (f, d, g) => v.push(g), noise: (f, d, g) => v.push(g) }, 3);
    assert.ok(v.length > 3 && v.every(g => g > 0 && g <= 0.5), name);
  }
});

test('6.0.0 the count keeps clear of the HUD: left of the chips, under what has no room beside it, on the screen', () => {
  const chips = { left: 281, right: 385, top: 130, bottom: 236 }, slot = { left: 80, right: 305, top: 135, bottom: 228 }, out = {};
  Numbers.clear(330, 240, 60, 50, 30, [chips], 390, 600, out);
  assert.ok(out.x + 60 < chips.left && out.y === 240);
  Numbers.clear(190, 200, 60, 50, 30, [slot, chips], 390, 600, out);
  assert.ok(out.y - 50 > slot.bottom && out.x - 60 >= 0);
  Numbers.clear(200, 400, 60, 50, 30, [slot, chips], 390, 600, out);
  assert.deepEqual([out.x, out.y], [200, 400]);
  assert.deepEqual(hudBoxes({}, [1]), []);
});

test('6.0.0 the flag that turns the march on is the run\'s own: new stories have it, endless and old runs do not', () => {
  assert.equal(createSim({ seed: 1 }).state.run.v6, true);
  assert.notEqual(createSim({ seed: 1, v6: false }).state.run.v6, true);
  assert.ok(laneOf(0) >= -1 && laneOf(undefined) === laneOf(0), 'a body without a number still has a place');
});
