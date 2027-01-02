import test from 'node:test';
import { readFileSync } from 'node:fs';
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

test('a kill that does not say it is the final stage never seats the bear, and the view passes the stage in', () => {
  const { enemies } = stubView();
  enemies.kill(bearKill);
  assert.equal(enemies.dead[0].sit, false, 'the default is the ordinary death');
  assert.equal(enemies.dead[0].snow, true, 'the bear retreats into the snow');
  // The only production caller is the view's kill event: it must ask bearSits, not guess from the mode.
  const view = readFileSync(new URL('../src/view/index.js', import.meta.url), 'utf8');
  assert.match(view, /enemies\.kill\(e, bearSits\(s\)\)/);
  assert.equal((view.match(/enemies\.kill\(/g) ?? []).length, 1, 'one place kills; it is the one above');
  // bearSits: only the story's last stage seats the bear; stage 8 (the last stage before 3.0.9) and an endless run do not.
  assert.equal(STORY_STAGES, 20);
  assert.equal(bearSits({ mode: 'story', chapter: 8 }), false, 'stage 8 is not the last stage since 3.0.9');
  assert.equal(bearSits({ mode: 'story', chapter: 19 }), false);
  assert.equal(bearSits({ mode: 'story', chapter: STORY_STAGES }), true);
  assert.equal(bearSits({ mode: 'endless', chapter: STORY_STAGES }), false);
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
    // 3.7.0 솔숲's master: a colour of its own (it stops no tower).
    eagle: { stun: [0x6fe3c4, 'feather'] },
    // 3.8.0 버섯 개울's master and 2부 act 1's leader: the brook's blue (it stops no tower).
    otterking: { stun: [0x4fb6e6, 'drop'] },
    // 3.9.0 꽃밭's master and 2부 act 3's leader: the green stop line.
    mantis: { stun: [0x3ccf6e, 'burst'] },
    // 4.0.0 풍차 언덕's 큰뿔 사슴: the antler's tan (it stops no tower).
    stag: { stun: [0xd8b46a, 'star'] },
    // 6.0.0 the tiger: a tower it lands beside stands still (data/v6/wild/tiger.js).
    tiger: { stun: [0xff7a1f, 'star'] },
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
  assert.equal(new Set(stuns).size, stuns.length, 'eleven different colours');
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

// ---- 3.1.2 review fixes: the minimap marks, the roar toast ----
import { register } from 'node:module';
import { stunBoss, stunLine } from '../src/ui/boss-hud.js';
import { createSim } from '../tools/rules4.mjs';

// ui/world.js pulls in a stylesheet (pointers.css) through the bundler; Node reads it as an empty module.
register('data:text/javascript,' + encodeURIComponent(`export async function load(url, context, next) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
  return next(url, context);
}`));
const { makeMap, markRadius, leaderPointers, LEADER_PINS } = await import('../src/ui/world.js');

// A canvas context that remembers what was painted, in order: each fill or stroke with the circles of its path, the style
// and the line width. Anything else it is asked to do is a no-op.
function recordingContext(log) {
  const state = { arcs: [], fillStyle: '', strokeStyle: '', lineWidth: 1 };
  return new Proxy(state, {
    get(target, key) {
      if (key in target) return target[key];
      switch (key) {
        case 'beginPath': return () => { target.arcs = []; };
        case 'arc': return (x, z, r) => { target.arcs.push({ x, z, r }); };
        case 'fill': return () => log.push({ op: 'fill', style: target.fillStyle, arcs: target.arcs.slice() });
        case 'stroke': return () => log.push({ op: 'stroke', style: target.strokeStyle, width: target.lineWidth, arcs: target.arcs.slice() });
        default: return () => {};
      }
    },
    set(target, key, value) { target[key] = value; return true; },
  });
}
// The map drawn at a size the canvas is shown at, with one tower and the boss state on it. Returns the paint log.
function paintMap(shown, mutate) {
  const log = [], terrain = { width: 0, height: 0, getContext: () => recordingContext([]) };
  const canvas = { width: 0, height: 0, clientWidth: shown, getContext: () => recordingContext(log) };
  const before = { ResizeObserver: globalThis.ResizeObserver, document: globalThis.document };
  globalThis.ResizeObserver = class { constructor(f) { this.f = f; } observe() { this.f(); } };
  globalThis.document = { createElement: () => terrain };
  try {
    const book = new DisableBook(), sim = createSim({ seed: 7 }), s = sim.state;
    const tower = { id: 11, type: 'sling', x: -3, z: -6, stunned: 0, disabled: 0 };
    s.towers.push(tower);
    mutate(s, tower, book);
    makeMap(canvas, book)(s);
    return { log, tower };
  } finally {
    for (const [key, value] of Object.entries(before)) if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
  }
}
// How much of the boss-colour disc at the tower still shows: its radius, less half its outline, less whatever is painted
// over it afterwards (the tower's own dot and that dot's outline, drawn later). A disc that nothing is painted around
// shows its whole body.
function exposedRing(log, tower, css) {
  const at = a => a.x === tower.x && a.z === tower.z;
  const mark = log.findIndex(p => p.op === 'fill' && p.style === css && p.arcs.some(at));
  assert.ok(mark >= 0, 'the tower has a ' + css + ' disc on the map');
  const disc = log[mark].arcs.find(at).r;
  const stroke = log[mark + 1];
  assert.equal(stroke.op, 'stroke', 'with its dark outline');
  let covered = 0;
  for (const p of log.slice(mark + 2)) for (const a of p.arcs) if (at(a)) covered = Math.max(covered, a.r + (p.op === 'stroke' ? p.width / 2 : 0));
  return disc - stroke.width / 2 - covered;
}

test('the minimap shows a warned and a stopped tower in the boss colour at every size the map is shown', () => {
  const warning = { x: -3, z: -6, r: 9, remaining: 1.5 };
  const kinds = [
    ['a stun circle over a tower', 'kingbeetle', DISABLE_LOOK.kingbeetle.stun, (s) => s.bosses.push({ id: 1, type: 'kingbeetle', stunWarnings: [warning] }), true],
    ['a marked burial', 'moleking', DISABLE_LOOK.moleking.bury, (s, t) => s.bosses.push({ id: 2, type: 'moleking', burial: { towerIds: [t.id], remaining: 1 } }), true],
    ['a stopped tower', 'bear', DISABLE_LOOK.bear.stun, (s, t, book) => { book.see({ type: 'spawn', id: 3, enemy: 'bear', boss: true }); book.note({ type: 'stun', towerIds: [t.id], dur: 4, by: 3 }); t.stunned = 4; }, false],
    ['a buried tower', 'bear', DISABLE_LOOK.bear.bury, (s, t, book) => { book.see({ type: 'spawn', id: 3, enemy: 'bear', boss: true }); book.note({ type: 'disable', towerId: t.id, dur: 8, by: 3 }); t.disabled = 8; }, false],
  ];
  // 40 is the smallest the map is taken to be shown (a phone), 84 the landscape phone, 108 a desktop.
  for (const shown of [40, 84, 108, 140]) for (const [what, , look, mutate, warned] of kinds) {
    const { log, tower } = paintMap(shown, mutate);
    const ring = exposedRing(log, tower, look.css);
    assert.ok(ring >= 1, what + ' at ' + shown + ' px: ' + ring.toFixed(2) + ' map metres of boss colour show around the tower dot');
  }
  assert.ok(markRadius(0, true) > markRadius(0, false) && markRadius(0, false) >= 3.7, 'the smallest a disc gets is a ring around the dot, the warning one bigger');
  // A working tower gets no disc.
  const { log } = paintMap(108, () => {});
  assert.ok(!log.some(p => p.op === 'fill' && p.style === DISABLE_LOOK.bear.stun.css));
});

test('the roar toast of a stun boss names its colour and, once the horn is unlocked, that the horn wakes every tower', () => {
  for (const id of ['boar', 'crowking', 'kingbeetle', 'bear']) {
    assert.ok(stunBoss(id), id + ' stops towers by a roar');
    const [title, early] = stunLine(id, 1), [, late] = stunLine(id, 2);
    assert.equal(title, DISABLE_LOOK[id].stun.title);
    assert.ok(early.includes(DISABLE_LOOK[id].stun.name + ' 초소') && early.includes('곁에 가서 깨워요'));
    assert.ok(!early.includes('나팔'), id + ': stage 1 has no horn yet');
    assert.ok(late.startsWith(early) && late.endsWith('응원 나팔은 모두 깨워요'), id + ': the horn hint follows once it is unlocked');
  }
  assert.ok(!stunBoss('moleking') && !stunBoss('frostfox'), 'a burier has no roar toast of this kind');
});

// ---- 3.2.0 round 2: the pointers of leaders that are off the screen ----
test('an off-screen leader\'s pointer: its colour and health, the first three of the HUD\'s order, none in the overview, none for a leader that is gone', () => {
  const pool = Array.from({ length: LEADER_PINS }, () => ({ obj: null, art: '', leader: true, frac: 1, color: '' }));
  const enemies = [10, 11, 12, 13, 14].map(id => ({ id, boss: true, x: id, z: 0 }));
  const order = [{ id: 12, type: 'antking', frac: 0.4 }, { id: 404, type: 'bear', frac: 1 }, { id: 10, type: 'owl', frac: 0.9 },
    { id: 11, type: 'boar', frac: 0.2 }, { id: 13, type: 'moleking', frac: 1 }];
  assert.equal(LEADER_PINS, 3);
  // the first three of the order that have a body on the field (a record whose body is gone is skipped), each in its own colour, with its health
  const n = leaderPointers(enemies, order, false, pool);
  assert.equal(n, 3);
  assert.deepEqual(pool.slice(0, n).map(t => [t.obj.id, t.art, t.frac, t.color]),
    [[12, 'antking', 0.4, '#8be04a'], [10, 'owl', 0.9, '#6f6cff'], [11, 'boar', 0.2, '#ff9a3c']]);
  // the overview shows the whole forest: none
  assert.equal(leaderPointers(enemies, order, true, pool), 0);
  // no order, or an order of leaders that are gone
  assert.equal(leaderPointers(enemies, null, false, pool), 0);
  assert.equal(leaderPointers(enemies, [{ id: 404, type: 'bear', frac: 1 }], false, pool), 0);
  // fewer than three alive: only those
  assert.equal(leaderPointers(enemies, [{ id: 11, type: 'boar', frac: 0.2 }], false, pool), 1);
  assert.equal(pool[0].obj.id, 11);
});
