import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { TOWERS } from '../src/data/towers.js';
import { BoxGeometry, Color, Matrix4, MeshBasicMaterial, PerspectiveCamera, Scene } from 'three';
import { Enemies } from '../src/view/enemies.js';
import { Numbers } from '../src/view/numbers.js';
import { readFileSync } from 'node:fs';
import { Layer } from '../src/view/instances.js';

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
  // The page lays nothing over the game: the canvas and the HUD are the only full-screen layers.
  for (const file of ['../index.html', '../src/style.css', '../src/view/numbers.js']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.ok(!/fx2d/.test(text), file + ' has no #fx2d');
  }
  assert.ok(!/getContext\('2d'\)/.test(readFileSync(new URL('../src/view/numbers.js', import.meta.url), 'utf8')));
});

test('the HUD asks the browser no :has() question outside the overlay panels', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8') + readFileSync(new URL('../src/ui/pointers.css', import.meta.url), 'utf8');
  // A :has() whose argument names [hidden] is re-tested on every hidden flip anywhere in the HUD (ui/index.js relate()).
  for (const rule of css.split('}')) if (/:has\(/.test(rule.split('{')[0])) assert.match(rule.split('{')[0], /\.ag-panel/, rule.trim().slice(0, 80));
  const ui = readFileSync(new URL('../src/ui/index.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/ui/tray.js', import.meta.url), 'utf8');
  for (const cls of ['ag-boss-visible', 'ag-reel-visible', 'ag-has-event', 'ag-has-call', 'ag-idle', 'ag-has-speed', 'ag-tray-open', 'ag-has-summary', 'ag-has-branches', 'ag-has-builds'])
    assert.ok(css.includes(cls) && ui.includes(cls), cls + ' is set by the UI and read by the style sheet');
});

test('rig batches keep their per-instance culling (it halves the triangles a phone submits), and world tags move with one write', () => {
  // 3.0.10 tried switching it off: the throttled phone saved about 1.5 ms a frame, but each frame then submitted
  // 240-320k more triangles, which a GPU-bound phone pays for. The frame loop still skips them on screen.
  const art = readFileSync(new URL('../src/view/art.js', import.meta.url), 'utf8');
  assert.ok(!/perObjectFrustumCulled\s*=\s*false/.test(art));
  const world = readFileSync(new URL('../src/ui/world.js', import.meta.url), 'utf8');
  assert.match(world, /node\.style\.translate=/);
  assert.ok(!/setProperty\('--x'/.test(world));
  // The HUD boxes are read when the sheet opens or closes (it moves the skill row) and again once the glide has settled.
  assert.match(world, /let shown=tray\.classList\.contains\('open'\)/);
  assert.match(world, /measured=12/);
});
