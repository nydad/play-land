import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Object3D, PerspectiveCamera, Scene } from 'three';
import { Enemies, bearSits } from '../src/view/enemies.js';
import { STORY_STAGES } from '../src/data/late.js';

// A view of the enemies with stub art: the dead list and the rigs it hands back are what these tests watch.
function stubView() {
  const camera = new PerspectiveCamera(34, 390 / 844, 0.25, 600);
  camera.position.set(0, 20, 12);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const calls = [];
  const fx = new Proxy({}, { get: (_, name) => (...args) => { calls.push([name, ...args]); } });
  const assets = { geometry: (name) => name === 'makeEnemyGeometry' ? { geometry: new BoxGeometry(), height: 1, size: .5 } : new BoxGeometry(),
    rig: () => ({ root: new Object3D(), parts: { chute: new Object3D() } }) };
  const live = new Set();
  const batches = {
    attach: (rig) => { const rec = { rig: { root: rig.root, parts: rig.parts, update() {} } }; live.add(rec); return rec; },
    remove: (rec) => { if (rec) live.delete(rec); },
    sync() {},
  };
  const terrain = { map: { decor: [] }, routes: new Map(), height: () => 0 };
  const feel = { flash: 1, bossDeath() {}, hitStop() {} };
  return { enemies: new Enemies(new Scene(), assets, batches, terrain, fx, camera, feel), live, calls };
}
const bearKill = { id: 7, enemy: 'bear', boss: true, x: -14, y: 0, z: -20 };
const field = (phase, chapter = 8) => ({ phase, chapter, mode: 'story', enemies: [], bosses: [], barn: { x: 4, z: 12 }, t: 1 });

test('only the story\'s last stage seats the bear: stage 8 and an endless run do not', () => {
  assert.equal(STORY_STAGES, 20);
  assert.equal(bearSits({ mode: 'story', chapter: 8 }), false, 'stage 8 is not the last stage since 3.0.9');
  assert.equal(bearSits({ mode: 'story', chapter: 19 }), false);
  assert.equal(bearSits({ mode: 'story', chapter: STORY_STAGES }), true);
  assert.equal(bearSits({ mode: 'endless', chapter: STORY_STAGES }), false);
});

test('bug 3.1.2: the stage 8 bear does not sit on the road through the later stages', () => {
  const { enemies, live } = stubView();
  const s8 = field('wave', 8);
  enemies.kill(bearKill, bearSits(s8));
  assert.equal(enemies.dead.length, 1);
  assert.equal(enemies.dead[0].sit, false, 'an ordinary boss death, not the sitting pose');
  assert.equal(live.size, 1, 'the boss rig is held while it tumbles');
  // The stage clears and the next one starts: sixty seconds of the field going on.
  for (let i = 0; i < 60 * 60; i++) enemies.updateDead(1 / 60, i / 60, i < 600 ? s8 : field('wave', 9));
  assert.equal(enemies.dead.length, 0, 'the dead list is empty again');
  assert.equal(live.size, 0, 'the rig was released');
});

test('the retreating bear leaves a cloud of snow where it pops', () => {
  const { enemies, calls } = stubView();
  enemies.kill(bearKill, false);
  for (let i = 0; i < 90; i++) enemies.updateDead(1 / 60, i / 60, field('wave', 8));
  const snow = calls.filter(c => c[0] === 'burst' && c[1] === 'snow');
  assert.equal(snow.length, 1, 'one snow burst at the pop');
  const other = stubView();
  other.enemies.kill({ ...bearKill, enemy: 'boar' }, false);
  for (let i = 0; i < 90; i++) other.enemies.updateDead(1 / 60, i / 60, field('wave', 8));
  assert.equal(other.calls.filter(c => c[0] === 'burst' && c[1] === 'snow').length, 0, 'no other boss does');
});

test('a final stage victory still seats the bear, by the barn, and keeps it', () => {
  const { enemies, live } = stubView();
  const last = field('wave', STORY_STAGES);
  enemies.kill(bearKill, bearSits(last));
  assert.equal(enemies.dead[0].sit, true);
  last.phase = 'victory';
  for (let i = 0; i < 60 * 60; i++) enemies.updateDead(1 / 60, i / 60, last);
  assert.equal(enemies.dead.length, 1, 'the bear sits as long as the victory scene lasts');
  const [seat] = enemies.dead;
  assert.equal(seat.x, last.barn.x + 3.25);
  assert.equal(seat.z, last.barn.z + 6.7);
  assert.ok(seat.basket, 'with its basket');
  assert.equal(live.size, 2, 'the bear rig and the basket');
  // A view attached after the victory tick (no kill event to replay) seats a bear too.
  const late = stubView();
  late.enemies.updateDead(1 / 60, 0, last);
  assert.equal(late.enemies.dead.length, 1);
  assert.equal(late.enemies.dead[0].sit, true);
});

test('a chapterStart drops a seat left from before and releases its rig, unless it is the victory', () => {
  const { enemies, live } = stubView();
  enemies.kill(bearKill, true);
  enemies.updateDead(1 / 60, 0, field('wave', 8));
  assert.equal(live.size, 1);
  enemies.dropSeated();
  assert.equal(enemies.dead.length, 0);
  assert.equal(live.size, 0, 'the rig is released');
  // Other corpses are untouched.
  enemies.kill({ ...bearKill, enemy: 'boar', id: 9 }, false);
  enemies.kill(bearKill, true);
  enemies.dropSeated();
  assert.deepEqual(enemies.dead.map(d => d.type), ['boar']);
});
