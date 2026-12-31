import test from 'node:test';
import assert from 'node:assert/strict';
import { Director, WAIT, RELEASE, FLOOR, SLOW_GAP } from '../src/view/director.js';

const run = (d, seconds, input = {}, each = () => {}) => { let o; for (let t = 0; t < seconds - 1e-9; t += 1 / 60) { o = d.update(1 / 60, input); each(o, d); } return o; };
const rig = (options = {}) => { const said = []; return { said, d: new Director({ onText: row => said.push(row), ...options }) }; };
const evolve = { grade: 3, key: 'evolve', ms: 1700, camera: { x: 5, z: -5, zoom: 0.93, in: 460, hold: 300, out: 450 }, slow: { to: 0.3, hold: 460 }, dim: { to: 0.32 }, text: { title: '폭풍노', ms: 1500 } };
const boss = { grade: 3, key: 'boss', ms: 1100, camera: { x: -9, z: -20 }, slow: { to: 0.3, hold: 400 }, text: { title: '멧돼지', ms: 1400 } };

test('five moments in one tick: one camera, one text', () => {
  const { d, said } = rig();
  assert.equal(d.ask(evolve), 'play');
  assert.equal(d.ask({ grade: 2, key: 'reso', ms: 500, camera: { x: 1, z: 1 }, text: { title: '공명', ms: 900 } }), 'play');
  assert.equal(d.ask(boss), 'wait');
  assert.equal(d.ask({ grade: 2, key: 'grab', slow: { to: 0.3, hold: 220 }, text: { title: '문턱에서 잡았다' } }), 'play');
  assert.equal(d.ask({ grade: 2, key: 'bell', text: { title: '마지막 종이 울린다' } }), 'play');
  const o = d.update(1 / 60);
  assert.equal(said.length, 1); assert.equal(said[0].title, '폭풍노');
  assert.equal(o.camera.x, 5);
  let owners = 0;
  run(d, 0.5, {}, () => { owners = Math.max(owners, d.live.filter(m => m.camera).length); });
  assert.equal(owners, 1);
});
test('the second grade 3 waits, and past the wait it comes out one grade lower, without a camera', () => {
  const { d, said } = rig();
  d.ask(evolve); d.ask(boss);
  assert.equal(d.ask({ ...boss, key: 'third' }), 'drop', 'the queue holds one');
  run(d, WAIT - 0.1); assert.equal(said.length, 1);
  run(d, 0.2); assert.equal(said.at(-1).title, '멧돼지'); assert.equal(said.at(-1).grade, 2);
  assert.equal(d.live.find(m => m.key === 'boss').camera, null);
});
test('a short lead gives the waiting one its full moment', () => {
  const { d, said } = rig();
  d.ask({ grade: 3, key: 'a', ms: 300 }); d.ask(boss);
  run(d, 0.4); assert.equal(said.at(-1).grade, 3); assert.ok(d.held.camera);
});
test('the thumb gets the camera back within 180 ms and keeps it', () => {
  const { d } = rig();
  d.ask(evolve); const before = run(d, 0.6); assert.ok(before.camera.w > 0.9);
  const o = run(d, RELEASE + 1 / 60, { thumb: true }); assert.equal(o.camera, null);
  assert.equal(run(d, 0.2).camera, null, 'letting go does not hand it back');
  d.ask({ grade: 2, key: 'x', ms: 500, camera: { x: 0, z: 0 } });
  const e = rig().d; e.update(1 / 60, { thumb: true }); e.ask(evolve); assert.equal(e.update(1 / 60, { thumb: true }).camera, null);
});
test('losing takes everything, empties the queue and is not taken back by the thumb', () => {
  const { d, said } = rig();
  d.ask(evolve); d.ask(boss);
  d.ask({ grade: 4, key: 'loss', force: true, camera: { x: 2, z: 2, in: 250, stay: true }, slow: { to: 0.01, hold: 400 }, dim: { to: 0.4, stay: true }, text: { title: '곳간이 비었다', at: 900 } });
  const o = run(d, 0.3, { thumb: true });
  assert.ok(o.camera.w > 0.99); assert.equal(o.slow, FLOOR); assert.equal(d.next, null);
  assert.equal(d.ask(boss), 'drop'); assert.equal(said.at(-1), null);
  run(d, 0.7, { thumb: true }); assert.equal(said.at(-1).title, '곳간이 비었다');
  assert.ok(run(d, 5).camera.w > 0.99, 'it stays until the run is left');
  d.clear(); assert.equal(d.update(1 / 60).camera, null);
});
test('time: never under a fifth, two slow beats of grade 2 stand eight seconds apart', () => {
  const { d } = rig(), grab = { grade: 2, key: 'grab', ms: 300, slow: { stop: 70, to: 0.3, hold: 220 } };
  d.ask(grab); assert.ok(d.update(1 / 60).slow < 0.1, 'a hit stop'); assert.equal(run(d, 0.1).slow, 0.3);
  run(d, 1); d.ask(grab); assert.equal(run(d, 0.1).slow, 1);
  run(d, SLOW_GAP); d.ask(grab); assert.equal(run(d, 0.1).slow, 0.3);
  const e = rig().d; e.ask({ grade: 3, key: 'long', ms: 3000, slow: { to: 0.3, hold: 3000 } });
  assert.equal(run(e, 0.72).slow, 1, 'no beat holds the clock longer than 700 ms');
});
test('a repeated key keeps its distance; grade 1 never talks over another line', () => {
  const { d, said } = rig();
  assert.equal(d.ask({ grade: 1, key: 'thief', every: 8000, text: { title: '도둑이다', ms: 1000 } }), 'play');
  assert.equal(d.ask({ grade: 1, key: 'thief', every: 8000 }), 'drop');
  d.ask({ grade: 1, key: 'wave', text: { title: '둘째 웨이브' } }); assert.equal(said.length, 1);
  d.ask({ grade: 2, key: 'bell', text: { title: '마지막 종이 울린다' } }); assert.equal(said.length, 2);
});
test('reduced motion: no camera, no slow time, half the dark, the same words', () => {
  const { d, said } = rig({ calm: true });
  d.ask(evolve); const o = run(d, 0.2);
  assert.equal(o.camera, null); assert.equal(o.slow, 1); assert.ok(Math.abs(o.dim - 0.16) < 1e-6); assert.equal(said.length, 1);
});
test('the opening shots hand over when the player starts', () => {
  const { d } = rig();
  d.ask({ grade: 3, key: 'opening', camera: { shots: [{ x: 0, z: -26, zoom: 0.72, ms: 800 }, { x: 8, z: -17, ms: 800 }, { x: 0, z: 0, ms: 800 }], out: 300 } });
  assert.equal(run(d, 0.3).camera.z, -26); assert.equal(run(d, 0.95).camera.x, 8);
  d.cancel('opening'); assert.equal(run(d, RELEASE + 0.03).camera, null);
});
