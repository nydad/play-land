// 6.0.0 보고 듣는 것 다시 손보기 (docs/V6.md section 17): what the picture, the words and the sound got wrong and may not get wrong again.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Numbers, SWEEP_LOOK, WORDS } from '../src/view/numbers.js';
import { PRELOAD, GLYPH } from '../src/view/glyphs.js';
import { DustFx } from '../src/view/dust.js';
import { CrowdFx } from '../src/view/crowd.js';
import { CROWD_FX } from '../src/view/crowd-look.js';
import { ThrowHold } from '../src/view/hand-feel.js';
import { spentSoon } from '../src/view/danger.js';
import { createAudio } from '../src/audio/index.js';
import { effects } from '../src/audio/effects.js';
import { TOWERS } from '../src/data/towers.js';
import { CARDS } from '../src/data/v6/cards.js';
import { cardCode, cardWord } from '../src/data/v6/combine.js';
import { HANDS } from '../src/data/v6/hands.js';
import { batchim, ro } from '../src/data/units.js';
import { BOSS_GIMMICK, LOSS_TEXT, MOUSE6 } from '../src/data/text.js';
import { ENEMIES } from '../src/data/enemies.js';
import { briefCounter, chapterBrief, counterLine, matchup } from '../src/ui/briefing.js';
import { createSim } from '../src/sim/index.js';

const pen = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? () => ({ width: 30 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}, set: (t, k, v) => (t[k] = v, true) });
const camera = { project: (x, y, z, out) => Object.assign(out, { x: 195 + 10 * x, y: 400 + 10 * z, onScreen: true, behind: false }) };
const field = () => { const n = new Numbers(null, camera, false, () => ({ getContext: () => pen })); n.resize(390, 844); return n; };

test('6.0.0 a retry sets the numbers back whole: the next sweep is drawn at its size, the tags stand, a card says its word', () => {
  const n = field(), put = n.quads.put.bind(n.quads);
  n.calmCrowd(10);
  n.update(240);
  n.sweepAt(44, 2, 0, 0, 0); n.add('a', 0, 0, 0, 0, 'topple'); n.add('b', cardCode('popcorn'), 0, 0, 0, 'cardName'); n.draw();
  n.reset();
  for (const [key, v] of Object.entries(n)) if (/(At|Till|Word|Link|Pong)$/.test(key)) assert.ok(!(v > 0), key + ' stays in the old time: ' + v);
  n.update(1 / 60); n.calmCrowd(10);
  assert.ok(n.clock >= (n.loudTill ?? 0), 'the field\'s tags are whole again');
  assert.equal(n.add('c', cardCode('popcorn'), 0, 0, 0, 'cardName'), true, 'a card\'s word is said');
  n.reset(); n.update(1 / 60);
  let most = 0;
  n.quads.put = (layout, x, y, unit, ...rest) => { most = Math.max(most, unit * GLYPH.font); return put(layout, x, y, unit, ...rest); };
  n.sweepAt(12, 0, 0, 0, 0); n.draw();
  assert.ok(most > 10 && most < 1.6 * SWEEP_LOOK.size[0], most + ' px');
});
test('6.0.0 every sign the field writes is painted before the first wave, with room to spare in the sheet', () => {
  const all = new Set(PRELOAD);
  const said = [...Object.values(WORDS).filter(w => typeof w === 'string'), WORDS.potBig(40), WORDS.saved(3), WORDS.chained(8), ...SWEEP_LOOK.words,
    ...CARDS.filter(r => r.rule).flatMap(c => [cardWord(cardCode(c.id)), cardWord(cardCode(c.id, true))])];
  for (const ch of new Set(said.join(''))) assert.ok(all.has(ch), ch + ' is painted in mid-fight');
  assert.ok(all.size + 8 <= GLYPH.columns * GLYPH.rows, all.size + ' signs');
});
test('6.0.0 a count grows in words too: no two sizes of a sweep say the same', () => {
  assert.equal(new Set(SWEEP_LOOK.words).size, SWEEP_LOOK.words.length);
});

const fxStub = () => new Proxy({ layers: { own: r => r, layer: () => ({ add() {} }) }, cameraFollow: { project: () => ({ onScreen: true }), screenPoint: { x: 0 }, w: 390 } }, { get: (t, k) => k in t ? t[k] : () => {} });
const feelStub = log => ({ clock: 0, motion: 1, shake: 1, flash: 1, bump() {}, hitStop: s => log?.push(s) });
test('6.0.0 two kinds down one road have a cloud each, and the first burst of a herd stops the picture', () => {
  const stops = [], dust = new DustFx({ fx: fxStub(), terrain: { height: () => 0 }, numbers: {}, feel: feelStub(stops), camera: {}, enemies: { tumble() {} }, village: {}, calm: false });
  const route = { length: 40, points: [[0, -40], [0, 0]], lengths: [0, 40] }, routes = new Map([['N', { length: 40, points: [[0, -40], [0, 0]], lengths: [0, 40] }]]);
  const body = (id, type, d) => ({ id, type, d, dusty: 1, wave: 3, pathId: 'N', x: 0, z: d - 40, hp: 1 });
  const s = { enemies: [...Array.from({ length: 12 }, (_, i) => body(i, 'mouse', 20 + i / 10)), ...Array.from({ length: 6 }, (_, i) => body(20 + i, 'soldierAnt', 8 + i / 10))],
    hordes: [{ id: 1, wave: 3, pathId: 'N', enemy: 'mouse' }, { id: 2, wave: 3, pathId: 'N', enemy: 'soldierAnt' }] };
  try { dust.update(s, 1 / 30, routes, 1, null); } catch (e) { if (!/sampleRoute|undefined/.test(String(e))) throw e; }
  assert.equal(dust.balls.size, 2, [...dust.balls.keys()].join(' '));
  for (const b of dust.balls.values()) assert.ok(b.hi - b.lo < 2, 'no cloud spans both: ' + b.lo + '-' + b.hi);
  dust.event({ type: 'dustOpen', id: 1, by: 'tower', n: 12, k: 0, x: 0, z: -18 }, s, 1);
  assert.deepEqual([...dust.balls.values()].map(b => b.n), [6], 'the mice burst, the ants\' cloud rolls on');
  assert.equal(stops.length, 1);
});
test('6.0.0 a bigger tier of the same sweep has its own freeze; a smaller one does not', () => {
  const stops = [], feel = feelStub(stops);
  const crowd = new CrowdFx({ fx: fxStub(), terrain: { height: () => 0, map: { barn: { r: 2 } } }, numbers: field(), feel, camera: { kick() {} }, enemies: {}, village: { hop() {} }, calm: false });
  feel.clock = 10;
  for (const k of [0, 1, 2, 1]) { crowd.hitch(k, { x: 0, z: 0 }); feel.clock += 0.3; }
  assert.deepEqual(stops, CROWD_FX.stop.slice(0, 3));
  feel.clock += 2; crowd.hitch(0, { x: 0, z: 0 });
  assert.equal(stops.length, 4);
});
test('6.0.0 a log in flight keeps its own sweep\'s chord until it lands; another tower\'s sweep plays at once', () => {
  const sweep = { type: 'sweep', tier: 1, count: 24 }, kill = by => ({ type: 'kill', id: 5, by, x: 1, z: 1 });
  const hold = new ThrowHold();
  const events = [{ type: 'logRoll', id: 1, from: { x: 0, z: 0 }, x: 1, z: 1 }, { ...kill('log'), logId: 1 }, sweep];
  const took = events.map((_, i) => hold.take(events, i));
  assert.deepEqual(took, [false, true, true]);
  const other = new ThrowHold(), plain = [events[0], kill('tower'), sweep];
  assert.deepEqual(plain.map((_, i) => other.take(plain, i)), [false, false, false]);
});
test('6.0.0 길막: the dial turns in time whatever the crowd', () => {
  const row = HANDS.hold;
  assert.ok(spentSoon(row, 0.24, 10) && !spentSoon(row, 0.3, 10));
  for (const n of [8, 30, 60, 105, 160]) { let left = 1; while (!spentSoon(row, left, n)) left -= 0.001; assert.ok(left / (row.base + row.each * n) >= 0.98, n + ' bodies: ' + left / (row.base + row.each * n) + ' s to step away'); }
});

test('6.0.0 words: every family takes its particle, the bear of a new run does not end it, mice are a mass', () => {
  for (const t of Object.values(TOWERS)) {
    const last = t.name.charCodeAt(t.name.length - 1) - 0xac00, jong = last % 28;
    assert.ok(LOSS_TEXT.swap('a', t.name).includes(t.name + (jong && jong !== 8 ? '으로 ' : '로 ')), LOSS_TEXT.swap('a', t.name));
  }
  assert.equal(ro('거울'), '거울로'); assert.equal(ro('새총'), '새총으로'); assert.equal(ro('대포'), '대포로'); assert.ok(batchim('거울'));
  const fresh = { run: { v6: true }, mode: 'story' }, old = { run: {}, mode: 'story' };
  assert.doesNotMatch(BOSS_GIMMICK.bear(ENEMIES.bear.ability, fresh), /져요/); assert.match(BOSS_GIMMICK.bear(ENEMIES.bear.ability, old), /곳간에 닿으면 져요/);
  assert.equal(counterLine('mouse', fresh), MOUSE6.counter); assert.equal(counterLine('mouse', old), ENEMIES.mouse.counter);
  assert.equal(matchup('mouse', undefined, fresh).family, 'cannon'); assert.equal(matchup('mouse', undefined, old).family, 'sling');
});
test('6.0.0 no stage card of a new run ends in a road and a name alone', () => {
  for (const campaign of ['winter', 'spring']) for (let chapter = 2; chapter <= (campaign === 'spring' ? 16 : 20); chapter++) {
    const s = { mode: 'story', chapter, towers: [], run: { v6: true, seed: 7, campaign }, unlocked: Object.keys(TOWERS) };
    const line = briefCounter(chapterBrief(s), s.unlocked, false, s);
    assert.ok(!line || line.text.split(' · ').filter(part => !/\u00a0길$/.test(part)).length > 1, campaign + ' ' + chapter + ': ' + line?.text);
    assert.doesNotMatch(line?.text ?? '', /추천/);
  }
});

test('6.0.0 on a wide low screen a loud word keeps whole: clear of the chips at the left, the notice in the middle and the map, and under the bar', () => {
  const rects = [{ left: 16, right: 136, top: 108, bottom: 158 }, { left: 16, right: 98, top: 164, bottom: 188 }, { left: 16, right: 92, top: 194, bottom: 226 },
    { left: 270, right: 500, top: 70, bottom: 104 }, { left: 628, right: 724, top: 68, bottom: 188 }], out = {};
  for (let x = 90; x <= 660; x += 30) for (let y = 80; y <= 280; y += 20) {
    Numbers.clear(x, y, 80, 30, 30, rects, 740, 288, out);
    for (const r of rects) assert.ok(out.x + 80 <= r.left || out.x - 80 >= r.right || out.y + 30 <= r.top || out.y - 30 >= r.bottom, x + ',' + y + ' ends under a box');
    assert.ok(out.x >= 80 && out.x <= 660 && out.y + 30 <= 288);
  }
  const n = new Numbers(null, { project: (x, y, z, o) => Object.assign(o, { x: 380, y: 90, onScreen: true, behind: false }) }, false, () => ({ getContext: () => pen }));
  n.resize(740, 360);
  n.boxes = list => { list.length = 0; list.roof = 62; };
  for (const style of ['awaken', 'formed', 'topple']) n.add(style, 0, 0, 0, 0, style);
  for (let i = 0; i < 12; i++) { n.update(1 / 60); n.draw(); }
  const words = n.pool.filter(q => q.active);
  assert.ok(words.length > 1);
  for (const w of words) assert.ok(w.top >= 50 && w.bottom <= 360, w.style + ' stands from ' + w.top + ' to ' + w.bottom);
});
