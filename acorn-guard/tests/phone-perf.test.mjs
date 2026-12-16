import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { TOWERS } from '../src/data/towers.js';
import { BatchedMesh, BoxGeometry, Color, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Scene } from 'three';
import { Enemies } from '../src/view/enemies.js';
import { Numbers } from '../src/view/numbers.js';
import { readFileSync } from 'node:fs';
import { Layer } from '../src/view/instances.js';
import { steadyIndirect, RigBatches } from '../src/view/art.js';
import { makePan } from '../src/ui/pan.js';
import { enemyMemory, towerMemory, shotMemory, coinMemory } from '../src/sim/world.js';
import { MAX_BIRDS, MAX_BUTTERFLIES, MAX_FIREFLIES, WISPS } from '../src/view/world-life.js';

test('instance colors survive growth, skipped uploads and a mutable beam tint',()=>{
  const geometry=new BoxGeometry(), material=new MeshBasicMaterial();
  const layer=new Layer(new Scene(),geometry,material,1), matrix=new Matrix4();
  const tint=new Color(0xff0000);
  layer.add(matrix,0xffffff);
  layer.add(matrix,tint);
  layer.flush();
  const attr=layer.mesh.instanceColor;
  // A hidden layer can submit a shorter prefix before the renderer uploads it.
  layer.add(matrix,0x00ff00);
  layer.flush();
  assert.equal(attr.updateRanges[0].count,6);
  attr.clearUpdateRanges();
  const version=attr.version;
  layer.add(matrix,0x00ff00);
  layer.flush();
  assert.equal(attr.version,version);
  tint.setHex(0x0000ff);
  layer.add(matrix,0x00ff00);
  layer.add(matrix,tint);
  layer.flush();
  const result=new Color();
  layer.mesh.getColorAt(1,result);
  assert.equal(result.getHex(),0x0000ff);
  layer.dispose();geometry.dispose();material.dispose();
});

test('phone loop loads once, caps catch-up and high refresh, and holds covered or hidden scenes',()=>{
  execFileSync(process.execPath,['--no-warnings','--experimental-vm-modules',fileURLToPath(new URL('./phone-loop.mjs',import.meta.url))]);
});
test('light tower tags and single-family comparisons match the full panel at every level',()=>{
  const save=practiceSim(5,{seed:17}).save(), cp=save.checkpoints.wave;
  for (let level=1;level<=5;level++) {
    for (const tower of cp.towers) {
      tower.level=level;
      if (level<5) { delete tower.levelRoll; tower.starUps=[]; tower.ordinary=0; }
      tower.branch=level>=4?'A':null;
      tower.branchId=tower.branch ? TOWERS[tower.type].branches[tower.branch].id : null;
    }
    const sim=createSim({save});
    assert.equal(sim.state.towers.length,cp.towers.length);
    for (const t of sim.state.towers) {
      const tag=sim.towerTag(t.id), info=sim.towerInfo(t.id);
      for (const field of ['level','family','dps','nextCost','paid','starCost','starDue','starLevel','yieldPerWave'])
        assert.equal(tag[field],info[field],t.type+' '+level+' '+field);
      assert.equal(tag.branchPending,!!info.branchChoice);
      for (const field of ['dps','dpsGain','yieldPerWave']) assert.equal(tag.next?.[field],info.next?.[field]);
      for (const o of sim.buildOptions(t.plotId)) assert.equal(sim.buildPerHundred(t.plotId,o.family),o.perHundred);
    }
  }
});

test('animals off the screen cost a frustum test: no pose, no shadow mark, no instance', () => {
  const camera = new PerspectiveCamera(34, 390 / 844, 0.25, 600);
  camera.position.set(0, 20, 12);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const marks = [];
  const fx = new Proxy({}, { get: (_, name) => (...args) => { if (name === 'mark') marks.push(args); } });
  const assets = { geometry: (name) => name === 'makeEnemyGeometry' ? { geometry: new BoxGeometry(), height: 1, size: .5 } : new BoxGeometry(),
    rig: () => ({ root: {} }) };
  const batches = { remove() {}, attach: () => ({}), sync() {} };
  const terrain = { map: { decor: [] }, routes: new Map(), height: () => 0 };
  const enemies = new Enemies(new Scene(), assets, batches, terrain, fx, camera, { flash: 1 });
  const animal = (id, x, z) => ({ id, type: 'beetle', x, y: 0, z, size: .5, hp: 5, maxHp: 5, hitX: 0, hitZ: 0, yaw: 0, d: id, hidden: false, spawnT: 1 });
  const field = n => ({ enemies: Array.from({ length: n }, (_, i) => animal(i + 1, 300 + i, 300)), bosses: [], openPaths: [], phase: 'wave', t: 1 });
  const near = field(0);
  near.enemies.push(animal(1000, 0, 0));
  const count = state => {
    marks.length = 0;
    enemies.index(state);
    enemies.update(state, 1 / 60, state.t, 1 / 60);
    return { marks: marks.length, instances: [...enemies.layers.map.values()].reduce((n, l) => n + l.mesh.count, 0) };
  };
  assert.deepEqual(count(near), { marks: 1, instances: 1 }, 'an animal on the screen is drawn');
  const crowd = field(300);
  crowd.enemies.push(animal(1000, 0, 0));
  assert.deepEqual(count(crowd), { marks: 1, instances: 1 }, 'three hundred animals far from the camera add no work');
});

test('number and star labels are instanced glyph quads in the game canvas: no 2D canvas over the game, no text painted per frame', () => {
  const counts = {};
  const makeCanvas = () => ({ width: 1, height: 1, getContext: () => ({ clearRect() {}, measureText: text => ({ width: text.length * 12 }),
    beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, closePath() {}, stroke() {}, fill() {},
    strokeText() { counts.text = (counts.text ?? 0) + 1; }, fillText() { counts.text = (counts.text ?? 0) + 1; },
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) });
  let wobble = 0;
  const camera = { project: (x, y, z, out) => Object.assign(out, { x: x + wobble, y, onScreen: true }) };
  const ns = new Numbers(null, camera, false, makeCanvas);
  ns.resize(390, 844);
  ns.setBudget(true);
  ns.starMarks.push({ x: 100, y: 200, z: 0, count: 7 });
  const painted = counts.text;
  assert.ok(painted > 0, 'the atlas is painted once, when it is made');
  for (let i = 0; i < 60; i++) { wobble += 0.37; ns.draw(); }
  assert.equal(counts.text, painted, 'sixty moving frames paint no text');
  assert.equal(ns.glyphs, 4, 'one star label is two glyphs, each an outline and a fill');
  // Damage numbers: every digit is a glyph; the draw order is every outline, then every fill.
  ns.add(1, 4821, 0, 1, 0, 'normal');
  ns.update(0.016); ns.draw();
  const q = ns.quads, rows = q.data, stride = 13, n = ns.glyphs;
  assert.equal(n, 4 + 8, 'the star label and the four digits');
  assert.ok(Array.from({ length: n / 2 }, (_, i) => rows[i * stride + 12]).every(pass => pass === 1), 'outlines first');
  assert.ok(Array.from({ length: n / 2 }, (_, i) => rows[(n / 2 + i) * stride + 12]).every(pass => pass === 0), 'then the fills');
  assert.equal(counts.text, painted, 'a new number paints nothing either (its digits are in the atlas)');
  assert.equal(q.geometry.instanceCount, n);
});

test('the HUD asks the browser no :has() question outside the overlay panels', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8') + readFileSync(new URL('../src/ui/pointers.css', import.meta.url), 'utf8');
  // A :has() whose argument names [hidden] is re-tested on every hidden flip anywhere in the HUD (ui/index.js relate()).
  // A rule's selector is the text just before its own '{', also for the first rule inside an @media or @container (comments left out).
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, '').split('}')) {
    const selector = rule.split('{').at(-2) ?? '';
    if (/:has\(/.test(selector)) assert.match(selector, /\.ag-panel/, rule.trim().slice(0, 80));
  }
  const ui = readFileSync(new URL('../src/ui/index.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/ui/tray.js', import.meta.url), 'utf8');
  for (const cls of ['ag-boss-visible', 'ag-reel-visible', 'ag-has-event', 'ag-has-leaders', 'ag-has-call', 'ag-tray-up', 'ag-hint-open', 'ag-idle', 'ag-has-speed', 'ag-tray-open', 'ag-has-summary', 'ag-has-branches', 'ag-has-builds'])
    assert.ok(css.includes(cls) && ui.includes(cls), cls + ' is set by the UI and read by the style sheet');
});

test('field tags ride one panning layer and are rewritten only when they drift a pixel', () => {
  let nodeWrites = 0;
  const counted = () => ({ style: { value: undefined, set translate(v) { nodeWrites++; this.value = v; }, get translate() { return this.value; } } });
  const layer = { style: {} }, tags = Array.from({ length: 9 }, counted);
  const pan = makePan(layer);
  const parse = style => (style.translate ?? '0px 0px').split(' ').map(parseFloat);
  const shown = n => { const [lx, ly] = parse(layer.style), [x, y] = parse(n.style); return [lx + x, ly + y]; };
  let worst = 0;
  // The camera follows the hero: the whole field slides about two pixels a frame, the nearer tags a little faster.
  for (let frame = 0; frame < 240; frame++) {
    tags.forEach((n, i) => pan.put(n, 40 + 30 * i - 2.3 * (1 + 0.012 * i) * frame, 300 + 20 * i + 1.1 * (1 + 0.012 * i) * frame));
    pan.flush();
    tags.forEach((n, i) => {
      const [x, y] = shown(n);
      worst = Math.max(worst, Math.abs(x - Math.round(40 + 30 * i - 2.3 * (1 + 0.012 * i) * frame)), Math.abs(y - Math.round(300 + 20 * i + 1.1 * (1 + 0.012 * i) * frame)));
    });
  }
  assert.ok(worst <= 1, 'a tag is never more than a pixel from where it belongs (' + worst + ')');
  // Nine tags over 240 frames used to be 2160 writes; now each is placed once and rewritten when it drifts.
  assert.ok(nodeWrites < 2160 / 4, 'tag writes: ' + nodeWrites);
  // A tag that was hidden for a frame is placed outright and does not steer the layer.
  const before = layer.style.translate;
  const stray = tags[0];
  tags.slice(1).forEach((n, i) => pan.put(n, 40 + 30 * (i + 1) - 2.3 * (1 + 0.012 * (i + 1)) * 240, 300 + 20 * (i + 1) + 1.1 * (1 + 0.012 * (i + 1)) * 240));
  pan.flush();
  pan.put(stray, 1000, 1000);
  tags.slice(1).forEach((n, i) => pan.put(n, 40 + 30 * (i + 1) - 2.3 * (1 + 0.012 * (i + 1)) * 241, 300 + 20 * (i + 1) + 1.1 * (1 + 0.012 * (i + 1)) * 241));
  pan.flush();
  const [x, y] = shown(stray);
  assert.deepEqual([x, y], [1000, 1000]);
  assert.ok(Math.abs(parse(layer.style)[0] - parse({ translate: before })[0]) < 10, 'a tag placed from nowhere does not drag the layer (the camera moved two frames, about 5 px)');
});

test('a rig batch uploads its list of drawn instances only when the list changes, and idle parts upload no matrix', () => {
  const material = new MeshBasicMaterial(), box = new BoxGeometry(1, 1, 1);
  const mesh = new BatchedMesh(8, 64, 128, material);
  const geometry = mesh.addGeometry(box), ids = [mesh.addInstance(geometry), mesh.addInstance(geometry)];
  ids.forEach((id, i) => mesh.setMatrixAt(id, new Matrix4().makeTranslation(i * 3 - 1.5, 0, -10)));
  steadyIndirect(mesh);
  const camera = new PerspectiveCamera(40, 1, 0.1, 100);
  camera.updateMatrixWorld(true);
  const pass = () => mesh.onBeforeRender(null, null, camera, mesh.geometry, material);
  const texture = mesh._indirectTexture, v0 = texture.version;
  pass();
  assert.ok(texture.version > v0, 'the first list is uploaded');
  const v1 = texture.version;
  for (let i = 0; i < 5; i++) pass();
  assert.equal(texture.version, v1, 'five identical passes upload nothing');
  assert.equal(mesh._multiDrawCount, 2);
  mesh.setMatrixAt(ids[1], new Matrix4().makeTranslation(500, 0, -10));
  pass();
  assert.ok(texture.version > v1, 'a part leaving the view changes the list');
  assert.equal(mesh._multiDrawCount, 1);
  const v2 = texture.version;
  pass();
  assert.equal(texture.version, v2);
  // A batch that outgrows its capacity (RigBatches doubles it) swaps in a new texture: the guard follows it, from its first list on.
  mesh.setInstanceCount(32);
  const grown = mesh._indirectTexture;
  assert.notEqual(grown, texture, 'setInstanceCount made a new texture');
  pass();
  assert.ok(grown.version > 0, 'the new texture uploads its first list');
  const v3 = grown.version;
  for (let i = 0; i < 5; i++) pass();
  assert.equal(grown.version, v3, 'and then stays steady');
  // RigBatches.sync leaves the matrix texture alone for a part that did not move.
  const scene = new Scene(), batches = new RigBatches(scene, null);
  const root = new Group(), part = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ vertexColors: true }));
  part.geometry.setAttribute('color', part.geometry.attributes.position.clone());
  root.add(part);
  const record = batches.attach({ root, parts: {}, update() {} }, 'tower/test/1', true);
  const matrices = record.nodes[0].mesh._matricesTexture, before = matrices.version;
  for (let i = 0; i < 4; i++) batches.sync(record);
  assert.equal(matrices.version, before, 'an idle rig writes no matrix');
  root.position.x = 2;
  batches.sync(record);
  assert.ok(matrices.version > before, 'a moved part writes its matrix');
});

test('a phone presenting at 30 Hz drops the HUD loops that restyle every frame', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const renderer = readFileSync(new URL('../src/view/renderer.js', import.meta.url), 'utf8');
  const ui = readFileSync(new URL('../src/ui/index.js', import.meta.url), 'utf8');
  // The view marks the page lean for a 30 Hz phone or the low setting, and clears it when the rung climbs back.
  assert.match(renderer, /const lean = this\.quality === 'low' \|\| \(this\.quality === 'auto' && this\.mobile && hz < 60\)/);
  assert.match(renderer, /classList\.toggle\('ag-lean', lean\)/);
  // Every endless animation on the field HUD has a still twin under .ag-lean (rules about modal panels and the finale are not on the field).
  const loops = [...css.matchAll(/([^{}]+)\{[^{}]*animation:[^;{}]*infinite[^;{}]*;/g)].map(m => m[1].trim());
  const field = loops.filter(sel => /ag-skill|ag-ult|ag-fever\.near|ag-edge\.low|ag-barn-pill|ag-rally\.active|ag-alert\.crate|ag-pin\.crate/.test(sel));
  assert.ok(field.length >= 6, 'found the field loops: ' + field.length);
  const lean = css.split('.ag-lean').slice(1).join('.ag-lean');
  for (const selector of ['ag-skill.ready', 'ag-fever.near', 'ag-edge.low', 'ag-barn-pill.low', 'ag-rally.active', 'ag-alert.crate', 'ag-pin.crate'])
    assert.ok(lean.includes(selector), selector + ' has a lean override');
  // (The horn's beat sits after the first .ag-lean rule, so the check above cannot see its twin go: name it.)
  assert.match(css, /\.ag-lean #ui \.ag-rally\.active \.ag-icon/, 'the lean look stops the horn\'s beat');
  // The wallet's gain bounce (two animations every 160 ms while acorns come in) is skipped when lean.
  assert.match(ui, /kind==='gain' && document\.documentElement\?\.classList\.contains\('ag-lean'\)/);
});

test('each kind of simulated body reads its side memory through its own accessor', () => {
  const kinds = [enemyMemory, towerMemory, shotMemory, coinMemory];
  assert.equal(new Set(kinds).size, 4);
  assert.equal(new Set(kinds.map(k => k.get)).size, 4, 'four functions: one shared accessor sees every body shape and goes megamorphic');
  const body = {}; enemyMemory.set(body, { a: 1 });
  assert.equal(enemyMemory.get(body).a, 1);
  assert.deepEqual(Object.keys(body), [], 'the record stays out of snapshots and spreads');
});

test('3.3.0 detail is pooled and capped by the graphics rung: nothing allocates per frame, the crowded rung gets none of the ambient lives, the phone the cheap set', () => {
  const read = name => readFileSync(new URL('../src/' + name, import.meta.url), 'utf8');
  const life = read('view/world-life.js'), fx = read('view/effects.js'), css = read('style.css'), animal = read('view/animal-fx.js');
  // The per-frame paths of the small lives build no arrays, closures or objects (the birds are made once when the props appear).
  for (const method of ['update', 'birdsUpdate', 'perched', 'flying', 'butterflies', 'fireflies', 'wisps']) {
    const at = life.indexOf('\n  ' + method + '(');
    assert.ok(at > 0, method + ' exists');
    const body = life.slice(at, life.indexOf('\n  }\n', at));
    assert.ok(!/\bnew \w|=>|\.map\(|\.filter\(|\[\.\.\./.test(body), method + ' allocates nothing per frame');
  }
  assert.ok(!/\bnew \w/.test(animal.slice(animal.indexOf('export function hitPose'), animal.indexOf('// What an animal leaves'))), 'the hit and fidget poses reuse their objects');
  // The ambient lives: full, phone, crowded.
  assert.deepEqual([MAX_BIRDS, MAX_BUTTERFLIES, MAX_FIREFLIES, WISPS].map(a => a.join('/')), ['6/3/0', '8/4/0', '14/7/0', '5/2/0']);
  // The effects: the acorn pop, the confetti shower and the footstep's second particle are throttled by rung, and a death's pieces take the frame's room.
  assert.match(fx, /this\.acornPops >= \(this\.crowded \? 1 : this\.economy \? 2 : 4\)/);
  assert.match(fx, /\(this\.crowded \? 6 : this\.economy \? 14 : 34\)/);
  assert.match(fx, /if \(this\.economy && !winter\) return;/);
  assert.match(fx, /const bits = this\.crowded \? null : SHOT_BITS\[e\.family\]/);
  assert.match(fx, /const count = Math\.min\(big \? f\.big : f\.bits, this\.room\(false\)\)/);
  // The button press has no animation under the lean look or reduced motion.
  assert.match(css, /\.ag-lean #ui button\.ag-pressed \{ animation: none; \}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ #ui button\.ag-pressed \{ animation: none; \} \}/);
});

// ---- 3.4.0 the dandelion on a phone: six of them firing into a bat flock ----
import { MAP } from '../src/data/map.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';
import { DT } from '../src/data/constants.js';
import { initWorld } from '../src/sim/world.js';
import { spawn, moveEnemies } from '../src/sim/enemies.js';
import { act, projectiles } from '../src/sim/combat.js';
import { fieldsTick } from '../src/sim/awaken.js';
import { refresh } from '../src/sim/perks.js';
import { auras } from '../src/sim/towers.js';
import { Effects } from '../src/view/effects.js';
import { Items, PUFFS } from '../src/view/items.js';

function batArena() {
  const ones = Array(CHAPTERS.length).fill(1);
  const c = { data: { MAP, WAVES, CHAPTERS, TUNING: { ...TUNING, chapterHpMul: ones, bossHpMul: ones, coinMul: ones, speedMul: ones } }, foot: MAP.footprint,
    rng: 1, nextId: 1, tick: 0, revision: 0, seen: new Set(), mob: new WeakMap(), coinMem: new WeakMap(), shotMem: new WeakMap(),
    towerMem: new WeakMap(), events: [], deaths: [], killWindow: [], lastMultiKillTick: null, heroCooldown: 0, pickT: 0, streak: 0, autoCarry: 0, coinCarry: Object.create(null),
    rain: null, comboT: 0, schedules: new WeakMap(), emit(type, fields) { this.events.push({ type, ...fields }); } };
  c.s = { t: 0, chapter: 18, mode: 'story', difficulty: 'normal', run: { seenElite: false, seed: 3 }, money: 0, wave: { latest: 1, hpMul: 1, running: [] },
    fever: { gauge: 0, t: 0 }, crates: [], hero: { x: 0, z: 40, level: 1, xp: 0, ult: 0, casting: 0, throwT: 0, honeyCd: 0, rallyCd: 0, logCd: 0 }, perks: { owned: [] }, bosses: [],
    barn: { x: 0, z: 0, hp: 1e9, maxHp: 1e9, hitT: null }, towers: [], projectiles: [], coins: [], enemies: [], openPaths: ['N', 'E', 'W', 'S'], traps: [], logs: [], pools: [],
    stats: { dmgDealt: 0, kills: 0, leaks: 0, combo: 0, bestCombo: 0, stolen: 0, collected: 0, autoCollected: 0, chapterStats: { kills: 0, leaks: 0, dmgDealt: 0, collected: 0 } } };
  initWorld(c); refresh(c); c.waveById.set(1, { alive: 0, mod: null });
  c.phase = () => {};
  return c;
}

test('3.4.0 six dandelions firing into a bat flock stay inside the phone budget: pooled puffs, capped bursts', () => {
  const c = batArena();
  // Forty bats along the north road, six dandelions (two of each look: Lv3, fluff Lv5, seednet Lv5) standing beside them.
  const bats = Array.from({ length: 40 }, (_, i) => spawn(c, 'bat', 'N', 1, false, 6 + i * 0.6));
  for (const b of bats) { b.hp *= 50; b.maxHp *= 50; }
  const looks = [[3, null], [3, null], [5, 'A'], [5, 'A'], [5, 'B'], [5, 'B']];
  looks.forEach(([level, branch], i) => {
    const e = bats[i * 6];
    const t = { id: c.nextId++, plotId: 'unit' + i, type: 'dandelion', level, stars: 0, branch, branchId: branch ? (branch === 'A' ? 'fluff' : 'seednet') : null,
      x: e.x + (i % 2 ? 2 : -2), z: e.z, range: 12, targetMode: 'first', cheered: false, fireT: 0, buildT: 0, kills: 0, dmgDealt: 0, stunned: 0, disabled: 0,
      overdrive: 0, wakeDwell: 0, beams: [], straw: 0 };
    c.s.towers.push(t); c.towerById.set(t.id, t);
  });
  auras(c);
  // The view's pieces, driven as view/index.js drives them: Items keeps a pooled record per puff in flight; every puff that leaves the
  // list is drawn as a burst (the worst case: the sim's 'explode' may name fewer); Effects.puffBurst on the phone's economy rung.
  const items = Object.assign(Object.create(Items.prototype), { puffs: new Map(), freePuffs: [], bodies: { byId: c.enemyById }, frame: 0 });
  let made = 0, particles = 0, worstFrame = 0, worstFlight = 0, shots = 0;
  const fx = Object.assign(Object.create(Effects.prototype), { economy: true, crowded: false, feel: { flash: 1 }, transient() {}, glow() {}, burst() {}, sparkles() {},
    particle() { particles++; }, room: () => 40 });
  for (let tick = 0; tick < 8 / DT; tick++) {
    c.events.length = 0;
    moveEnemies(c); act(c); projectiles(c); fieldsTick(c); c.s.t += DT; c.tick++;
    items.frame++;
    let flight = 0;
    for (const q of c.s.projectiles) if (PUFFS.has(q.kind)) {
      if (!items.puffs.has(q.id) && !items.freePuffs.length) made++;
      items.puffArc(q, items.frame); flight++;
    }
    for (const [id, r] of items.puffs) if (r.frame !== items.frame) { items.puffs.delete(id); items.freePuffs.push(r); }
    worstFlight = Math.max(worstFlight, flight);
    particles = 0;
    for (const e of c.events) {
      if (e.type === 'shot' && PUFFS.has(e.kind)) shots++;
      if (e.type === 'explode' && PUFFS.has(e.kind)) fx.puffBurst(e.x, 1.5, e.z, e.r ?? 1.2, e.kind, false);
    }
    worstFrame = Math.max(worstFrame, particles);
  }
  assert.ok(shots > 20, 'the dandelions fired: ' + shots);
  assert.ok(made <= worstFlight + 6, 'puff records are pooled: ' + made + ' made for at most ' + worstFlight + ' in flight');
  assert.ok(worstFlight <= 40, 'puffs in flight stay few: ' + worstFlight);
  // A burst on the phone rung: at most 6 seeds, at most 4 when crowded, never past the frame's room.
  const count = (economy, crowded, room) => { particles = 0; Object.assign(fx, { economy, crowded, room: () => room }); fx.puffBurst(0, 1, 0, 2, 'fluff', true); return particles; };
  assert.deepEqual([count(false, false, 40), count(true, false, 40), count(true, true, 40), count(false, false, 3)], [12, 6, 4, 3]);
  assert.ok(worstFrame <= 6 * 4, 'a frame of bursts stays a handful of seeds: ' + worstFrame);
  // The pose update of the new rigs allocates nothing per frame (scalars on joints only).
  const towers = readFileSync(new URL('../src/art/towers.js', import.meta.url), 'utf8');
  for (const fn of ['function dandelionPose', 'function scarecrowPose']) {
    const at = towers.indexOf(fn), body = towers.slice(at, towers.indexOf('\n  }\n', at));
    assert.ok(at > 0 && !/\bnew \w|=>|\.map\(|\.filter\(|\[\.\.\.|of \[/.test(body), fn + ' allocates nothing');
  }
});

// ---- 3.5.0 다섯 손님 (owner: "몬스터 종류 4~6개 정도 특색있게 추가해줘") on a phone ----
import { routes as routesOf } from '../src/sim/world.js';

test('3.5.0 the guests stay inside the phone budget: one body layer each, at most 2 new layers a guest wave, capped plumes, dirt and dig marks', () => {
  const camera = new PerspectiveCamera(34, 390 / 844, 0.25, 600);
  camera.position.set(0, 26, 16);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  let marks = 0, particles = 0, bursts = 0;
  const own = { economy: true, crowded: false, room: () => 40, mark() { marks++; }, particle() { particles++; }, burst() { bursts++; } };
  const fx = new Proxy(own, { get: (o, name) => name in o ? o[name] : () => {} });
  const assets = { geometry: (name) => name === 'makeEnemyGeometry' ? { geometry: new BoxGeometry(), height: 1, size: .5 } : new BoxGeometry(),
    rig: () => ({ root: {} }) };
  const batches = { remove() {}, attach: () => ({}), sync() {} };
  const terrain = { map: { decor: [] }, routes: routesOf(MAP), height: () => 0 };
  const enemies = new Enemies(new Scene(), assets, batches, terrain, fx, camera, { flash: 1 });
  enemies.routes = terrain.routes;
  const body = (id, type, x, z, extra) => ({ id, type, x, y: 0, z, size: ENEMIES_SIZE[type], hp: 50, maxHp: 50, hitX: 0, hitZ: 0, yaw: 0, d: id * 0.7,
    hidden: false, spawnT: 1, pathId: 'N', rushWarn: false, ...extra });
  const grid = (n, from, type, extra) => Array.from({ length: n }, (_, i) => body(from + i, type, -6 + (i % 6) * 2.4, -6 + Math.floor(i / 6) * 2.4, extra(i)));
  const waves = {
    worm: grid(24, 1, 'worm', i => ({ gen: 1 + (i % 2), size: 0.6 * 0.8 ** (1 + (i % 2)) })),
    dungBeetle: grid(6, 100, 'dungBeetle', i => ({ ball: 0.35 + 0.25 * i })),
    waterDeer: grid(8, 200, 'waterDeer', i => ({ winded: i === 7 })),
    badger: grid(6, 300, 'badger', i => ({ digging: i < 5, dig: 0.2 * i })),
    treeFrog: grid(6, 400, 'treeFrog', i => ({ tint: i % 3 ? TOWER_ORDER[i] : null })),
  };
  const extra = { worm: [], dungBeetle: ['snowball'], waterDeer: [], badger: [], treeFrog: ['frogSac'] };
  for (const [type, list] of Object.entries(waves)) {
    const before = new Set(enemies.layers.map.keys());
    const state = { enemies: list, bosses: [], openPaths: ['N', 'E', 'W', 'S'], phase: 'wave', t: 1 };
    let worstParticles = 0, worstMarks = 0, instances = 0;
    for (let frame = 0; frame < 60; frame++) {
      marks = particles = 0;
      state.t = 1 + frame / 60;
      // A frog changes colour half-way: its sac pops (four drops of the old colour), drawn on the same layer.
      if (type === 'treeFrog' && frame === 30) list[0].tint = 'cannon';
      enemies.index(state);
      enemies.update(state, 1 / 60, state.t, 1 / 60);
      worstParticles = Math.max(worstParticles, particles);
      worstMarks = Math.max(worstMarks, marks);
      instances = [...enemies.layers.map.values()].reduce((n, l) => n + l.mesh.count, 0);
    }
    const made = [...enemies.layers.map.keys()].filter(k => !before.has(k));
    assert.deepEqual(made.sort(), [type, ...extra[type]].sort(), type + ': its body layer and what it carries, no more (' + made + ')');
    assert.ok(made.length <= 2, type + ' adds at most 2 layers');
    const carried = type === 'dungBeetle' || type === 'treeFrog' ? list.length : 0;
    assert.equal(instances, list.length + carried, type + ': one instance per body (and per ball or sac)');
    if (type === 'waterDeer') assert.ok(worstParticles > 0 && worstParticles <= 6, 'deer plumes are capped on the phone rung: ' + worstParticles);
    // Four of the five diggers draw a ring and a tunnel (dig 0, .2, .4, .6: 0+2+4+6 dashes) beside the six shadows.
    if (type === 'badger') assert.equal(worstMarks, list.length + 4 * 2 + 12, 'at most 4 diggers draw their ring and tunnel: ' + worstMarks);
    if (type === 'worm') assert.equal(worstParticles, 0, 'a crawling worm throws nothing');
  }
  assert.ok(bursts > 0, 'the dirt and the sac drops go through the pooled bursts');
  // The guests' per-frame helpers allocate nothing (scalars, the frog's record is made once per frog).
  const view = readFileSync(new URL('../src/view/enemies.js', import.meta.url), 'utf8');
  for (const fn of ['snowball(', 'sac(', 'breath(', 'digging(']) {
    const at = view.indexOf('\n  ' + fn), bodyText = view.slice(at, view.indexOf('\n  }\n', at));
    assert.ok(at > 0 && !/\bnew \w|=>|\.map\(|\.filter\(|\[\.\.\./.test(bodyText), fn + ' allocates nothing per frame');
  }
});
import { ENEMIES } from '../src/data/enemies.js';
import { TOWER_ORDER } from '../src/data/towers.js';
const ENEMIES_SIZE = Object.fromEntries(Object.entries(ENEMIES).map(([id, row]) => [id, row.size]));

// ---- 3.7.0 솔숲: the zones layer (view/zones.js) on a phone ----
import { ZoneMarks, ZONE_LOOK } from '../src/view/zones.js';
import { ZONE } from '../src/data/zones.js';
import { ENDLESS_MAP } from '../src/data/endless-forest.js';
import { resinSpots } from '../src/sim/zones.js';

test('3.7.0 the zones layer stays within ZONE.marks cones on one layer, the puddles are ring marks, the word floats once a zone, nothing allocates per frame', () => {
  const scene = new Scene(), material = new MeshStandardMaterial();
  let marks = 0, words = 0, bursts = 0;
  const fx = { mark() { marks++; }, burst() { bursts++; } };
  const terrain = { map: ENDLESS_MAP, routes: routesOf(ENDLESS_MAP), height: () => 0, source: { forestK: 25 } };
  const numbers = { add(id, value, x, y, z, style) { assert.equal(style, 'resin'); words++; return true; } };
  const zones = new ZoneMarks(scene, { geometry: () => new BoxGeometry() }, fx, terrain, numbers, material);
  const layers = scene.children.length;
  const s = { mode: 'endless', run: { seed: 4 }, phase: 'build' }, spots = resinSpots(4, 25).spots.length;
  for (let frame = 0; frame < 120; frame++) {
    if (frame === 60) s.phase = 'wave';
    marks = 0;
    zones.update(s, 1 / 60);
    assert.equal(marks, 3 * spots, 'three ring marks a puddle');
    assert.ok(zones.cones.mesh.count <= ZONE.marks && zones.cones.mesh.count === 2 * spots);
  }
  assert.equal(zones.cones.capacity, ZONE.marks, 'the cone layer never grows');
  assert.equal(scene.children.length, layers, 'no layer added after the first');
  assert.equal(words, spots, '송진 once over each spot, at the first wave frame');
  // Out of the zone (wave 73: 3.9.0 꽃밭 took 49-72) and in the story: nothing drawn, the cone layer hidden.
  terrain.source.forestK = 73;
  marks = 0; zones.update(s, 1 / 60);
  assert.equal(marks, 0); assert.equal(zones.cones.mesh.count, 0); assert.equal(zones.cones.mesh.visible, false);
  // The eagle's wind: marks down its stretch for the warning, a few leaves at the gust, gone after the fade; at most ZONE_LOOK.wind.cues at once.
  for (let i = 0; i < 6; i++) zones.cue({ kind: 'wind', path: 'N', d0: 10 + i, d1: 20 + i, t: 1 });
  assert.equal(zones.wind.filter(w => w.live).length, ZONE_LOOK.wind.cues);
  let worst = 0;
  for (let frame = 0; frame < 120; frame++) { marks = 0; zones.update(s, 1 / 60); worst = Math.max(worst, marks); }
  assert.ok(worst > 0 && worst <= ZONE_LOOK.wind.cues * (Math.ceil(10 / ZONE_LOOK.wind.step) + 1), 'wind marks are capped: ' + worst);
  assert.equal(bursts, ZONE_LOOK.wind.cues * ZONE_LOOK.wind.leaves);
  assert.equal(zones.wind.filter(w => w.live).length, 0);
  // The per-frame methods allocate nothing.
  const view = readFileSync(new URL('../src/view/zones.js', import.meta.url), 'utf8');
  for (const fn of ['update(', 'windMarks(', 'tableOf(', 'flowers(', 'slimeMarks(']) { // 3.9.0 꽃밭: the bushes and the slime too
    const at = view.indexOf('\n  ' + fn), bodyText = view.slice(at, view.indexOf('\n  }\n', at));
    assert.ok(at > 0 && !/\bnew \w|=>|\.map\(|\.filter\(|\.forEach\(|\[\.\.\.|of \[|\{ *\w+:/.test(bodyText), fn + ' allocates nothing per frame');
  }
  zones.dispose();
});
