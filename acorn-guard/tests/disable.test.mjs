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

// ---- 3.1.2 boss disable colours (docs/CONTENT-3.2.md section 1) ----
import { DISABLE_LOOK, ICONS, DisableBook, lookFor, lookOf } from '../src/view/disable-looks.js';
import { DisableMarks, paintIcons } from '../src/view/disable-marks.js';
import { Layers } from '../src/view/instances.js';
import { ENEMIES } from '../src/data/enemies.js';
import { Frustum, Matrix4 } from 'three';

test('every boss has its signature colour, icon and way out (the spec table), nine of them', () => {
  const spec = {
    boar: { stun: [0xff9a3c, 'star'] },
    moleking: { bury: [0xb8814a, 'dirt'] },
    crowking: { stun: [0xa77bff, 'feather'] },
    kingbeetle: { stun: [0xffe14d, 'bolt'] },
    bear: { stun: [0xff5c5c, 'star'], bury: [0xdff1ff, 'snow'] },
    antking: { stun: [0x8be04a, 'drop'] },
    frostfox: { bury: [0x9fe9ff, 'flake'] },
    owl: { dark: [0x6f6cff, 'moon'] },
    hedgeking: { stun: [0xff6fb5, 'thorn'] },
  };
  assert.deepEqual(Object.keys(DISABLE_LOOK).sort(), Object.keys(spec).sort());
  for (const [boss, rows] of Object.entries(spec)) {
    assert.deepEqual(Object.keys(DISABLE_LOOK[boss]).sort(), Object.keys(rows).sort(), boss + ' rows');
    for (const [kind, [color, icon]] of Object.entries(rows)) {
      const look = DISABLE_LOOK[boss][kind];
      assert.equal(look.color, color, boss + ' ' + kind + ' colour');
      assert.equal(look.icon, icon, boss + ' ' + kind + ' icon');
      assert.ok(ICONS.includes(look.icon), icon + ' is painted');
      assert.match(look.css, /^#[0-9a-f]{6}$/);
      assert.ok(look.fix && look.name && look.label, boss + ' says what it is and what to do');
    }
  }
  // Each boss that ever exists must come with a row: the next boss added to ENEMIES fails here until it has one.
  for (const [id, row] of Object.entries(ENEMIES)) if (row.boss) assert.ok(DISABLE_LOOK[id], id + ' has a disable look');
  // The bear's two states do not share a colour; every stun colour of a boss is its own.
  const stuns = Object.values(DISABLE_LOOK).flatMap(rows => Object.values(rows).map(l => l.color));
  assert.equal(new Set(stuns).size, stuns.length, 'ten different colours');
});

test('lookFor resolves the boss behind an event; a boss with no row stops towers the way the boar does', () => {
  const types = new Map([[7, 'bear'], [8, 'kingbeetle'], [9, 'moleking']]);
  assert.equal(lookFor({ type: 'stun', towerIds: [1], dur: 4, by: 7 }, types), DISABLE_LOOK.bear.stun);
  assert.equal(lookFor({ type: 'disable', towerId: 1, dur: 8, by: 7 }, types), DISABLE_LOOK.bear.bury);
  assert.equal(lookFor({ type: 'bossStunWarn', id: 8, x: 0, z: 0, r: 8, remaining: 1.5 }, types), DISABLE_LOOK.kingbeetle.stun);
  assert.equal(lookFor({ type: 'disable', towerId: 1, by: 9 }, [{ id: 9, type: 'moleking' }]), DISABLE_LOOK.moleking.bury, 'a list of live bosses answers too');
  assert.equal(lookFor({ type: 'stun', towerIds: [1], by: 99 }, types).color, 0xffa447, 'unknown boss: the old orange');
  // A boss that has the other row only (the frost fox's ice is a burial, the ant king's acid a stun) uses what it has.
  assert.equal(lookOf('frostfox', 'stun'), DISABLE_LOOK.frostfox.bury);
  assert.equal(lookOf('antking', 'bury'), DISABLE_LOOK.antking.stun);
  assert.equal(lookOf('owl', 'stun'), DISABLE_LOOK.owl.dark);
});

test('the book keeps a look per stopped tower and lets go when the sim says the tower works again', () => {
  const book = new DisableBook();
  book.see({ type: 'spawn', id: 5, enemy: 'bear', boss: true });
  book.see({ type: 'spawn', id: 6, enemy: 'ant', boss: false });
  assert.equal(book.typeOf(5), 'bear');
  assert.equal(book.typeOf(6), undefined, 'only bosses');
  assert.equal(book.note({ type: 'stun', towerIds: [1, 2], dur: 4, by: 5 }, [], 10), DISABLE_LOOK.bear.stun);
  book.note({ type: 'disable', towerId: 2, dur: 8, by: 5 }, [], 11);
  const t1 = { id: 1, stunned: 4, disabled: 0 }, t2 = { id: 2, stunned: 3, disabled: 7 }, t3 = { id: 3, stunned: 0, disabled: 0 };
  assert.equal(book.stateOf(t1), DISABLE_LOOK.bear.stun);
  assert.equal(book.stateOf(t2), DISABLE_LOOK.bear.bury, 'a buried tower shows its burial first');
  assert.equal(book.stateOf(t3), null);
  assert.equal(book.left(t1), 1);
  t1.stunned = 1;
  assert.equal(book.left(t1), 0.25);
  assert.equal(book.age(t2, 12), 1);
  t2.disabled = 0;
  assert.equal(book.stateOf(t2), DISABLE_LOOK.bear.stun, 'the burial is dug out: the stun record is still there');
  t1.stunned = 0; t2.stunned = 0;
  assert.equal(book.stateOf(t1), null);
  assert.equal(book.stateOf(t2), null);
  assert.equal(book.towers.size, 0, 'records of towers that work again are dropped');
  // A state no event started (a forced state, a restored one) wears the fallback and is never "young".
  assert.equal(book.stateOf({ id: 9, stunned: 5, disabled: 0 }).color, 0xffa447);
  assert.equal(book.age({ id: 9, stunned: 5, disabled: 0 }, 50), Infinity);
  // A warning is looked up in the boss that holds it.
  const burial = { towerIds: [1], remaining: 1 }, ring = { x: 0, z: 0, r: 6, remaining: 1 };
  const bosses = [{ id: 1, type: 'moleking', burial }, { id: 2, type: 'kingbeetle', stunWarnings: [ring] }];
  assert.equal(book.warningLook(bosses, burial), DISABLE_LOOK.moleking.bury);
  assert.equal(book.warningLook(bosses, ring), DISABLE_LOOK.kingbeetle.stun);
  book.clear();
  assert.equal(book.typeOf(5), undefined);
});

function stubMarks() {
  const camera = new PerspectiveCamera(34, 1, 0.25, 600);
  camera.position.set(0, 20, 12);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const scene = new Scene(), layers = new Layers(scene), marks = [], glows = [], bursts = [];
  const fx = { layers, camera, feel: { motion: 1 }, mark: (...a) => marks.push(a), glow: (...a) => glows.push(a), burst: (...a) => bursts.push(a) };
  const pen = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  const makeCanvas = () => ({ getContext: () => pen });
  const book = new DisableBook();
  const dm = new DisableMarks(fx, { height: () => 0 }, book, frustum, makeCanvas);
  return { dm, book, layers, marks, glows, bursts };
}
const towerRec = { lift: 0, starHeight: 2.5, rig: { root: { position: { y: 0 }, scale: { y: 1.2 } } } };

test('a stopped tower gets its ring, glow, three icons and, buried, a mound or ice; a working one costs nothing', () => {
  const { dm, book, layers, marks, glows } = stubMarks();
  const count = key => layers.map.get(key).count;
  const tower = { id: 4, x: 0, z: 0, stunned: 4, disabled: 0, wakeDwell: 0 };
  dm.tower(tower, towerRec, book.stateOf(tower), 1, 1);
  assert.equal(count('disableIcons'), 3, 'three icons over a stunned tower');
  assert.equal(count('disableMound') + count('disableIce'), 0, 'a stun has no mound');
  assert.ok(marks.length >= 3 && glows.length === 1);
  book.see({ type: 'spawn', id: 5, enemy: 'bear', boss: true });
  book.note({ type: 'disable', towerId: 4, dur: 8, by: 5 }, [], 0);
  Object.assign(tower, { stunned: 0, disabled: 8 });
  dm.clock = 1;
  dm.tower(tower, towerRec, book.stateOf(tower), 1, 1);
  assert.equal(count('disableMound'), 1, 'buried by the bear: a snow mound');
  book.see({ type: 'spawn', id: 6, enemy: 'frostfox', boss: true });
  book.note({ type: 'disable', towerId: 4, dur: 5, by: 6 }, [], 0);
  tower.disabled = 5;
  dm.tower(tower, towerRec, book.stateOf(tower), 1, 1);
  assert.equal(count('disableIce'), 1, 'frozen by the fox: an ice block');
  layers.flush();
  assert.equal(layers.map.get('disableIcons').mesh.visible, true);
  assert.equal(layers.map.get('disableIce').mesh.count, 1);
  // The icons come from one atlas painted once: nine icons, none of them an emoji or a text glyph.
  const painted = [];
  const pen = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { painted.push(k); }, set: (t, k, v) => { t[k] = v; return true; } });
  paintIcons({ getContext: () => pen });
  assert.ok(painted.every(k => k !== 'fillText' && k !== 'strokeText'));
  assert.ok(painted.filter(k => k === 'stroke').length >= ICONS.length, 'each icon is outlined');
});

test('warnings: a stun circle is a filled disc and ring in the boss colour, a burial rings each marked tower with a countdown arc', () => {
  const { dm, marks, layers } = stubMarks();
  const circle = { x: 3, z: -2, r: 7, remaining: 0.75 };
  const burial = { towerIds: [4, 5], remaining: 1 };
  const towers = [{ id: 4, x: 1, z: 1 }, { id: 5, x: -2, z: 3 }];
  const recs = new Map([[4, towerRec], [5, towerRec]]);
  dm.warnings({ bosses: [{ id: 1, type: 'kingbeetle', stunWarnings: [circle] }], towers }, recs, 1);
  const yellow = marks.filter(m => m[4] === 0xffe14d);
  assert.ok(yellow.some(m => m[3] === 7 && m[5] < 0.5 && m[6] < 0.01), 'a translucent filled disc of the full radius');
  assert.ok(yellow.some(m => m[3] === 7 && m[5] > 0.7 && m[6] === 0.9), 'and a bright ring');
  assert.equal(layers.map.get('disableIcons').count, 1, 'with the boss icon floating over the middle');
  marks.length = 0;
  dm.warnings({ bosses: [{ id: 2, type: 'moleking', burial }], towers }, recs, 1);
  const brown = marks.filter(m => m[4] === 0xb8814a);
  assert.equal(brown.filter(m => m[7] !== undefined && m[7] < 1).length, 2, 'one countdown arc on each marked tower');
  assert.equal(layers.map.get('disableIcons').count, 3, 'and one shovel icon over each');
});
