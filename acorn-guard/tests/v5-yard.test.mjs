// 5.2.0 what stays after a run, as it looks and sounds (docs/V5-GROWTH.md §2.2, §3): the barn's five steps, the climb's sign, its sky, its two ends, the worn clothes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as art from '../src/art/index.js';
import { SIGN_STEPS, BARN_STEP_MAX } from '../src/art/v5-yard.js';
import { BARN_STEPS, WEARS } from '../src/data/v5/shop.js';
import { SECRET_ORDER } from '../src/data/v5/secrets.js';
import { V5_GROW } from '../src/data/v5/grow.js';
import { signOf, YardSign } from '../src/view/v5-yard.js';
import { HOURS, HOUR_LOOKS, hourOf } from '../src/view/v5-hours.js';
import { isBarn } from '../src/view/scenery-fade.js';
import { LogRollPlayback } from '../src/view/log-roll.js';
import { GrowView } from '../src/view/v5-grow.js';
import { Siege } from '../src/view/siege.js';
import { UI_CUES } from '../src/audio/v5.js';
import { v5effects } from '../src/audio/v5-effects.js';

const size = root => { let meshes = 0, tris = 0; root.updateMatrixWorld(true); root.traverse(o => { assert.ok(o.matrixWorld.elements.every(Number.isFinite)); if (o.isMesh) { meshes++; tris += o.geometry.index.count / 3; } }); return { meshes, tris }; };
// Takes any call and any field: what a frame asks of the effects layer is only counted.
const sink = calls => new Proxy(function () {}, { get: (_, k) => k === 'feel' ? { motion: 1, flash: 1, bump: () => {} } : k === 'economy' ? false : k === 'pieces' ? new Proxy({}, { get: () => ({ add: () => { calls.piece = (calls.piece ?? 0) + 1; } }) }) : (...a) => { calls[k] = (calls[k] ?? 0) + 1; assert.ok(a.every(v => typeof v !== 'number' || Number.isFinite(v)), String(k) + ' ' + a); } });

test('the barn grows in five steps: each adds to the last, none costs a draw call more', () => {
  assert.equal(BARN_STEP_MAX, BARN_STEPS.length);
  let last = 0; const plain = size(art.makeBarnV5().root);
  for (let step = 0; step <= BARN_STEP_MAX; step++) {
    const barn = art.makeBarnV5(step); barn.update(.016, { t: 1, shake: .4, lamps: 5 });
    const m = size(barn.root); assert.equal(m.meshes, plain.meshes, 'step ' + step); assert.ok(m.tris > last, 'step ' + step + ' adds something'); last = m.tris;
    assert.equal(!!barn.parts.vane, step >= 4);
    assert.ok(isBarn(step ? 'barn5/' + step : 'barn5'), 'it fades out of the way like the barn');
  }
  assert.ok(last <= plain.tris + 12000, 'all five: ' + last);
  const vane = art.makeBarnV5(5); vane.update(.016, { t: 0 }); const a = vane.parts.vane.rotation.y; vane.update(.016, { t: 3 }); assert.notEqual(vane.parts.vane.rotation.y, a, 'the wind turns it');
  assert.equal(size(art.makeBarnV5(99).root).tris, last);
});
test('the sign: nothing under ten, a bigger one at 10, 15, 20 and 25, and it lands once', () => {
  assert.deepEqual([undefined, 0, 9, 10, 14, 15, 19, 20, 24, 25, 80].map(signOf), [0, 0, 0, 10, 10, 15, 15, 20, 20, 25, 25]);
  let last = 0;
  for (const n of SIGN_STEPS) { const s = art.makeClimbSign(n); for (const pop of [0, .1, .3, 9]) s.update({ t: 1, pop }); const m = size(s.root); assert.equal(m.meshes, 1); assert.ok(m.tris > last); last = m.tris; }
  assert.throws(() => art.makeClimbSign(12));
  const calls = {}, up = [], fx = sink(calls), sign = new YardSign({ fx, terrain: { height: () => 0 }, assets: { rig: (name, n) => art[name](n) }, batches: { attach: (rig, key) => { up.push(key); return { rig }; }, remove: () => up.push('-'), sync: () => {} } });
  const s = { t: 0, barn: { x: 0, z: 0 }, grow: { climb: { best: 9 } } };
  sign.best = 7; sign.update(s, .016, true, true); assert.deepEqual(up, []);
  s.grow.climb.best = 10; let landed = 0; for (let i = 0; i < 60; i++) landed += sign.update(s, .016, true); assert.deepEqual(up, ['sign5/10']); assert.equal(landed, 1); assert.ok(calls.ring > 0);
  sign.clear(); sign.best = 21; for (let i = 0; i < 60; i++) landed += sign.update(s, .016, true, i === 0); assert.equal(landed, 1, 'an old record just stands there'); assert.equal(up.at(-1), 'sign5/20');
});
test('the sky says how far the climb went', () => {
  const at = (n, climb = {}) => hourOf({ grow: { climb }, wave: { latestIndex: n - 1 } });
  assert.equal(at(5, null), null); assert.equal(hourOf({ wave: { latestIndex: 3 } }), null, 'an old campaign has none');
  assert.deepEqual([8, 10, 11, 14, 15, 19, 20, 24, 25, 29, 30, 35, 40, 45, 50].map(n => at(n)), ['red', 'red', 'moon', 'moon', 'gale', 'gale', 'snow', 'snow', 'dawn', 'dawn', 'moon', 'gale', 'snow', 'dawn', 'moon']);
  assert.equal(at(7), 'red', 'the breather before the eighth already glows');
  assert.deepEqual(Object.keys(HOUR_LOOKS), HOURS.map(h => 'climb:' + h.id));
  for (const look of Object.values(HOUR_LOOKS)) assert.ok((look.hemiI ?? 1) >= .9 && (look.sunI ?? 1) >= .55, 'dark, but the animals can be read');
});
test('a log that comes back is seen going there and coming back', () => {
  const play = new LogRollPlayback(), log = { id: 1, d: 20, dir: -1, end: 10 }, seen = []; let live = [log], ended = 0;
  play.start({ id: 1, d: 20, end: 10, dir: -1, pathId: 'N' });
  for (let f = 0; f < 400 && play.rolls.size; f++) {
    if (live.length) { log.d += log.dir * .3; if (log.dir < 0 && log.d <= 10) { log.d = 10; log.dir = 1; } else if (log.dir > 0 && log.d >= 20) { live = []; play.end({ id: 1, d: 20 }); } }
    play.frame(live, 1 / 60, l => seen.push(l.d), () => ended++);
  }
  assert.equal(ended, 1); const low = seen.indexOf(Math.min(...seen)); assert.ok(Math.abs(seen[low] - 10) < 1e-6); assert.ok(Math.abs(seen.at(-1) - 20) < 1e-6);
  for (let i = 1; i < seen.length; i++) assert.ok(i <= low ? seen[i] <= seen[i - 1] + 1e-9 : seen[i] >= seen[i - 1] - 1e-9, 'one way, then the other');
  assert.ok(seen.every((d, i) => !i || Math.abs(d - seen[i - 1]) < 3), 'no jump');
});
test('the six secrets of 5.2.0 each draw, and what stays on the ground fades', () => {
  const calls = {}, fx = sink(calls), beats = [], siege = { fx, calm: false, feel: { bump: () => {} }, camera: {}, village: { lastTime: 0, towers: new Map(), pops: new Map() }, terrain: { height: () => 0, map: { links: [] } }, links: {}, top: () => 0, after: (t, f) => beats.push(f),
    enemies: { standing: () => [{ id: 2, x: 1, z: 1 }, { id: 3, x: 2, z: 0 }], find: id => ({ id, x: 1, z: 1 }) }, director: { ask: () => {} } };
  const g = new GrowView(siege), s = { t: 0, hero: { x: 0, z: 0, level: 1, stage: 0 }, towers: [{ id: 1, plotId: 'A', type: 'sling', x: 3, z: 3, buildT: 9 }], enemies: [], pools: [], grow: { held: [], spots: [] } };
  g.reset(s, 1);
  for (const id of SECRET_ORDER.slice(-6)) { const was = JSON.stringify(calls); assert.equal(g.event({ type: 'secret', id, x: 3, z: 3, r: 1.4, hits: 2 }, s), true); assert.notEqual(JSON.stringify(calls), was, id + ' shows'); }
  assert.equal(g.hops.length, 2); for (let i = 0; i < 60; i++) g.update(s, 1 / 60, 1 / 60); assert.equal(g.hops.length, 0);
  assert.equal(g.event({ type: 'latched', id: 1, x: 0, z: 2 }, s), true);
  const drawn = () => { for (const k in calls) delete calls[k]; g.spots(s); return Object.values(calls).reduce((a, b) => a + b, 0); };
  assert.equal(drawn(), 0); s.grow.spots = [{ id: 5, kind: 'spores', x: 1, z: 1, r: 1.4, t: 1, dur: 2 }, { id: 6, kind: 'afterglow', x: 2, z: 1, r: 1, t: 1, dur: 2 }]; assert.ok(drawn() > 6); assert.ok(calls.cloud && calls.flame);
  const few = drawn(); s.grow.spots = Array.from({ length: 24 }, (_, i) => ({ id: i, kind: i % 2 ? 'spores' : 'afterglow', x: i, z: 1, r: 1, t: 1, dur: 2 })); assert.ok(drawn() < few * 12, 'a crowded ground is drawn thinner');
  assert.deepEqual(V5_GROW.hero.stages.length, 6); s.hero.stage = 4; for (const k in calls) delete calls[k]; g.halo(s); assert.deepEqual(calls, {}); s.hero.stage = 5; g.halo(s); const five = calls.glow; s.hero.stage = 6; g.halo(s); assert.ok(calls.glow - five > five);
});
test('a climb that is over is not a loss, and staying takes the win back', () => {
  const asked = [], cancelled = [], siege = Object.create(Siege.prototype);
  Object.assign(siege, { stage5: 1, calm: false, ending: null, pending: null, beats: [], tells: [], fx: sink({}), feel: { bump: () => {} }, terrain: { height: () => 0 }, village: { settled: new Map([[1, 0]]), pops: new Map(), quiet: false, lastTime: 0 }, ambient: { air: { snow: 1, blaze: 1 } }, enemies: { pushed: new Map() },
    grow: { event: () => false, dust: () => {}, fountain: () => {} }, director: { ask: r => asked.push(r), cancel: k => cancelled.push(k) }, top: () => 0 });
  const s = { barn: { x: 0, z: 0, hp: 0, maxHp: 100 }, towers: [{ id: 1, x: 1, z: 1 }], enemies: [], grow: { climb: { best: 12, over: true } } };
  siege.event({ type: 'chapterClear' }, s); assert.equal(siege.endingLeft(), Infinity); siege.end('win', s); assert.equal(siege.village.quiet, true);
  siege.event({ type: 'stay', wave: 8 }, s); assert.equal(siege.endingLeft(), 0); assert.equal(siege.ending, null); assert.equal(siege.village.quiet, false); assert.equal(siege.village.settled.size, 0); assert.deepEqual(cancelled, ['win']);
  siege.finale(s, 1); assert.equal(siege.ambient.air.snow, .5); siege.finale(s, 9); assert.equal(siege.ambient.air.snow, 0);
  siege.event({ type: 'climbOver', wave: 12, reached: 13 }, s); siege.event({ type: 'phase', phase: 'lost', prev: 'wave' }, s);
  assert.equal(siege.ending.kind, 'held'); assert.ok(siege.endingLeft() > 0); assert.equal(asked.at(-1).key, 'held'); assert.ok(!asked.at(-1).dim);
  siege.ending = null; s.grow.climb = null; siege.event({ type: 'phase', phase: 'lost', prev: 'wave' }, s); assert.equal(siege.ending.kind, 'loss');
});
test('all five clothes are on the squirrel; in the workshop each pops on, on the field it is simply worn', () => {
  const PART = { pin: 'acornPin', boots: 'bootL', feather: 'featherPad', basket: 'basket', pinwheel: 'pinwheel' };
  assert.deepEqual(Object.keys(PART).sort(), [...WEARS].sort());
  for (const [id, part] of Object.entries(PART)) for (const dress of [true, false]) {
    const h = art.makeHero(), scale = () => h.parts[part].scale.x, on = { t: 0, dress, [id]: true };
    h.update(.016, { t: 0, dress }); h.update(1.5, { t: 0, dress }); assert.ok(scale() < .01, id + ' starts off');
    h.update(.016, on); const first = scale(); h.update(.2, on); h.update(1, on); const full = scale(); assert.ok(full > .5, id);
    if (id !== 'boots') assert.equal(first < full * .6, dress, id);
    h.update(.016, { t: 0, dress }); assert.ok(scale() < .01, id + ' comes off');
  }
});
test('the workshop has its sounds', () => {
  const play = (name, a) => { const out = []; v5effects[name]({ tone: (f, d, g, o) => out.push([f, d, o?.at ?? 0]), noise: (f, d, g, o) => out.push([-f, d, o?.at ?? 0]) }, { key: 0, lv: 1, n: 2, ...a }); assert.ok(out.flat().every(Number.isFinite), name); return JSON.stringify(out); };
  const names = ['made', 'wear', 'takeOff', 'barnUp', 'record']; for (const n of names) assert.equal(UI_CUES[n], n);
  assert.equal(new Set([...names, 'stay', 'climbOver', 'latched', 'secretSpores', 'secretAfterglow', 'secretBackroll', 'secretLone', 'secretMarks', 'secretTrapjam'].map(n => play(n))).size, 14);
  assert.ok(play('climbOver', { wave: 16 }).length > play('climbOver', { wave: 9 }).length, 'a longer climb ends wider');
});
test('the painted ground: a seamless tile with the four things the shader reads, and five kinds of empty site', async () => {
  const { groundTile, V5_GROUND, V5_RELIEF } = await import('../src/view/v5-ground.js'), { makeSocket, makeV5Prop } = await import('../src/view/v5-props.js');
  const n = 128, t = groundTile(n), stat = k => { let lo = 255, hi = 0, sum = 0; for (let i = k; i < t.length; i += 4) { lo = Math.min(lo, t[i]); hi = Math.max(hi, t[i]); sum += t[i]; } return { lo, hi, mean: sum / (n * n) }; };
  assert.equal(t.length, n * n * 4); for (let k = 0; k < 4; k++) { const s = stat(k); assert.ok(s.hi - s.lo > 90, 'channel ' + k); }
  assert.deepEqual(t, groundTile(n), 'the same every time');
  // The soft blotches (a) meet across the seam: the step over it is like any other step.
  const step = (x0, x1) => { let m = 0; for (let y = 0; y < n; y++) m = Math.max(m, Math.abs(t[(y * n + x0) * 4 + 3] - t[(y * n + x1) * 4 + 3])); return m; }; assert.ok(step(n - 1, 0) <= 2 * Math.max(step(20, 21), step(63, 64), step(90, 91), 8));
  for (const code of [V5_GROUND, V5_RELIEF]) { assert.equal(code.split('{').length, code.split('}').length); assert.equal(code.split('(').length, code.split(')').length); }
  const tris = root => { let k = 0; root.traverse(o => { if (o.isMesh) k += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); return k; }, seen = [1, 2, 3, 4, 5].map(s => tris(makeSocket(s)));
  assert.equal(new Set(seen).size, 5); assert.ok(seen.every(k => k > 60 && k < 700), seen.join());
  for (let v = 0; v < 3; v++) assert.ok(tris(makeV5Prop('v5maple', v)) < 1300);
});
