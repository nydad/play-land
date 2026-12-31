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

// ---- 5.1.0 떼를 보는 눈 (src/view/crowd.js) ----
import { CrowdEye, hordeLane, hordeAlong, showsNumber, tossAt } from '../src/view/crowd.js';
import { masses, statureOf } from '../src/view/v5-grow.js';
const horde = n => ({ hero: { x: 0, z: 0 }, enemies: Array.from({ length: n }, (_, i) => ({ id: i, x: 6 + (i % 5) * 0.4, z: -6 })) });
const watch = (eye, s, seconds, thumb = false) => { for (let i = 0; i < seconds * 60; i++) eye.update(s, 1 / 60, thumb); return eye; };
test('떼가 열다섯을 넘으면 카메라가 물러나고, 떼 쪽으로 5m 안에서 기울고, 손가락이 닿은 동안은 멈춘다', () => {
  const eye = new CrowdEye();
  watch(eye, horde(15), 3); assert.equal(eye.k, 0, '열다섯까지는 그대로'); assert.equal(eye.width(1), 14.5); assert.equal(eye.width(4), 16);
  watch(eye, horde(60), 5, true); assert.equal(eye.k, 0, '손가락이 닿아 있으면 물러나지 않는다'); assert.equal(eye.x, 0);
  watch(eye, horde(60), 6); assert.ok(eye.width(1) > 17.3 && eye.width(1) <= 17.5, String(eye.width(1))); assert.ok(eye.x > 1 && eye.z < -1 && Math.hypot(eye.x, eye.z) <= 5);
  const held = [eye.k, eye.x, eye.z]; watch(eye, horde(0), 2, true); assert.deepEqual([eye.k, eye.x, eye.z], held, '떼가 사라져도 손가락을 뗄 때까지 그 자리');
  watch(eye, horde(0), 12); assert.ok(eye.k < 0.01);
  let last = 0; const slow = new CrowdEye(); for (let i = 0; i < 300; i++) { slow.update(horde(110), 1 / 60, false); assert.ok(slow.k - last < 0.03, '한 프레임에 툭 튀지 않는다'); last = slow.k; }
});
test('떼는 ±1.1m 안에서 대여섯이 나란하고, 숫자는 큰 것만, 튕긴 몸은 땅으로 돌아온다', () => {
  const lanes = Array.from({ length: 240 }, (_, i) => hordeLane(i + 1)), used = new Set(lanes.map(v => Math.floor((v + 1.1) / 2.2 * 5.999)));
  assert.ok(lanes.every(v => Math.abs(v) <= 1.1)); assert.equal(used.size, 6);
  assert.ok(Array.from({ length: 240 }, (_, i) => hordeAlong(i)).every(v => Math.abs(v) <= 0.6));
  assert.equal(showsNumber(59, false, false), false); assert.ok(showsNumber(60, false, false)); assert.ok(showsNumber(3, true, false)); assert.ok(showsNumber(3, false, true));
  for (const n of [0, 0.3, 0.99]) { const a = { ...tossAt(0, n, {}) }, mid = { ...tossAt(0.5, n, {}) }, end = { ...tossAt(1, n, {}) }; assert.equal(a.far, 0); assert.ok(mid.up > 0.9); assert.equal(end.up, 0); assert.ok(end.far >= 1.8 && end.size < 0.1); }
});
test('대장은 레벨마다 4%씩, 1.35배까지 큰다', () => {
  assert.equal(statureOf(1), 1); assert.equal(statureOf(2).toFixed(2), '1.04'); assert.equal(statureOf(9).toFixed(2), '1.32'); assert.equal(statureOf(30), 1.35);
});
test('첫 한 방은 떼가 뭉친 곳부터 셋까지, 서로 떨어져 떨어진다', () => {
  const heap = (x, n) => Array.from({ length: n }, (_, i) => ({ x: x + 0.1 * (i % 5), z: 0.1 * (i % 7) })), spots = masses([...heap(0, 6), ...heap(9, 30), ...heap(18, 12), ...heap(27, 3)], 3);
  assert.deepEqual(spots.map(p => Math.round(p.x / 9)), [1, 2, 0]); assert.deepEqual(masses([], 3), []);
  assert.equal(masses(heap(4, 1), 3).length, 1);
});
test('떼가 쏟아질 굴이 보이게 먼저 기울고, 멀면 두고, 손가락이 닿으면 멈춘다', () => {
  const run = (mouth, thumb) => { const eye = new CrowdEye(); for (let i = 0; i < 360; i++) eye.update(horde(0), 1 / 60, thumb, false, mouth); return eye; };
  const eye = run({ x: -14, z: 0 }, false); assert.ok(eye.x < -4.5 && eye.x >= -5, String(eye.x)); assert.ok(eye.k > 0.6);
  assert.equal(run({ x: -40, z: 0 }, false).k, 0); assert.equal(run({ x: -14, z: 0 }, true).x, 0);
});
