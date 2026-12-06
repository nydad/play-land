// 3.4.0 자라는 끝없는 숲, drawn (the owner: "끝없는 숲모드에서 맵 모양이 바뀌었으면해 길도 늘어나고", "끝없는숲 모드에서는 숲모양 변형을 좀 주고
// 주기적으로 구멍 위치도"): the endless forest's board in the view. Its lane mask paints all eighteen roads (the story's own mask stays 3.3.0's
// byte for byte), its reveal fronts dig and close, its clearings open behind falling gates, its groves follow groveOn, its burrow flags fly
// their own road's colour, and the camera keeps to the ground open now.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { MAP } from '../src/data/map.js';
import { ENDLESS, DT } from '../src/data/constants.js';
import { ENDLESS_MAP, ENDLESS_BOUNDS, CLEARINGS, GROVES, forestLayout, groveOn } from '../src/data/endless-forest.js';
import { routes as routesOf } from '../src/sim/world.js';
import { createSim } from '../src/sim/index.js';
import { Terrain, lanePixels, LANE_FRAME } from '../src/view/terrain.js';
import { ForestView, SHUT, TIMES, dugBy } from '../src/view/forest.js';
import { CameraFollow } from '../src/view/camera.js';
import { meadow, forestMeadow } from '../src/view/ambient.js';
import { burrowFlagColor, makeProp } from '../src/art/props.js';
import { MAT } from '../src/art/geo.js';

const OFF = ENDLESS.offset;
const fixture = name => JSON.parse(readFileSync(new URL('./_fixtures/endless-330-' + name + '.json', import.meta.url), 'utf8'));
// The k37 start (a 3.3.0 save) moved on to the start of endless wave k (as tests/endless-forest.test.mjs does).
function movedTo(save, k) {
  const out = structuredClone(save), cp = out.checkpoints.wave;
  Object.assign(cp.wave, { latest: OFF + k - 1, latestIndex: k - 2, next: OFF + k });
  cp.waveStart = { called: false, bonus: 0 }; cp.skippedCountdown = 0;
  cp.endless = { current: k - 1, wave: k - 1 }; out.run.endlessBest = Math.max(out.run.endlessBest, k - 1);
  cp.tick += (k - 37) * 3600; cp.t = cp.tick * DT;
  return out;
}

// The story mask of 3.3.0 (276668e's terrain.js lanePixels over MAP.bounds + 30 m), both layers.
const STORY_MASK = 'b18d37fa5dbc720cc12f8ca0e8ab18ddd6826220152fbc198f22741dd787b877';
test('the lane mask: the story map paints 3.3.0\'s texels byte for byte, the catalogue never more than two roads a texel', () => {
  const { x0, z0, w, h } = LANE_FRAME;
  assert.deepEqual(LANE_FRAME, { x0: MAP.bounds.minX - 30, z0: MAP.bounds.minZ - 30, w: 109, h: 104 });
  const [first, second] = lanePixels(routesOf(MAP), x0, z0, w, h);
  assert.equal(createHash('sha256').update(first).update(second).digest('hex'), STORY_MASK);
  // The endless board shares the frame: its eighteen roads (the four story roads first, in catalogue order) at the story's texel density.
  const counts = new Uint8Array(1024 * 1024), routes = routesOf(ENDLESS_MAP);
  const [a, b] = lanePixels(routes, x0, z0, w, h, counts);
  assert.deepEqual([...routes.values()].map(r => r.slot), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.ok(counts.every(n => n <= 2), 'a texel painted by three roads would lose one');
  // Every road owns texels of its own (its head at least), and every painted texel names a slot.
  const owners = new Set();
  for (let t = 0; t < counts.length; t++) {
    if (a[t * 4 + 2]) owners.add(a[t * 4]);
    if (b[t * 4 + 2]) owners.add(b[t * 4]);
  }
  assert.deepEqual([...owners].sort((p, q) => p - q), Array.from({ length: 18 }, (_, i) => i + 1));
  // The endless board lies inside the frame (x -24..25, z -44..24 in x -54..55, z -62..42).
  assert.ok(ENDLESS_BOUNDS.minZ > z0 && ENDLESS_BOUNDS.maxZ < z0 + h && ENDLESS_BOUNDS.minX > x0 && ENDLESS_BOUNDS.maxX < x0 + w);
});

// The terrain's endless board without WebGL: Terrain's own prop motion and fronts, a reveal array for the ground, props as bare roots.
function forestBoard(k, seed = 1) {
  const routes = routesOf(ENDLESS_MAP);
  let slot = 0;
  for (const r of routes.values()) r.slot = ++slot;
  const reveal = new Float32Array(256 * 4), source = { forestK: k };
  const terrain = Object.assign(Object.create(Terrain.prototype), {
    batches: { portable: true, sync() {} },
    fx: { burst() {}, ring() {}, mark() {}, room: () => 99 },
    props: [], version: 0, source,
    ground: {
      front(slot, r, g0 = SHUT, g1 = SHUT, a = SHUT) { reveal.set([r, g0, g1, a], slot * 4); },
      uniforms: { clearOpen: { value: new THREE.Vector4() } },
    },
  });
  terrain.prop = (d, v = 0, list = terrain.props) => {
    const root = new THREE.Object3D(), s = d.s ?? 1;
    root.position.set(d.x, 0, d.z);
    root.scale.set((d.sx ?? 1) * s, s, s);
    const p = { d, record: { rig: { root } }, scale: root.scale.clone(), gone: 0 };
    list.push(p);
    return p;
  };
  for (const d of MAP.decor) terrain.prop(d);
  terrain.shared = terrain.props;
  const board = { map: ENDLESS_MAP, routes, props: [] };
  const forest = terrain.forest = new ForestView(terrain, board);
  terrain.props = [...terrain.shared, ...board.props];
  const s = { mode: 'endless', run: { seed }, enemies: [], wave: { next: OFF + k }, openPaths: forestLayout(seed, k).open };
  forest.reset(s);
  const run = (seconds, dt = 0.05) => {
    for (let t = 0; t < seconds - 1e-9; t += dt) { forest.update(s, dt); terrain.stepProps(dt); }
  };
  const to = next => { source.forestK = next; s.openPaths = forestLayout(seed, next).open; s.wave.next = OFF + next; };
  const front = id => [...reveal.subarray(routes.get(id).slot * 4, routes.get(id).slot * 4 + 4)];
  return { terrain, forest, routes, reveal, s, run, to, front };
}
const shown = p => p.record.rig.root.visible;
const kept = (routes, id, open) => {
  const route = routes.get(id), best = Math.max(0, ...open.filter(o => o !== id).map(o => route.shared.get(o) ?? 0));
  return best > 0 ? Math.fround(1 - best / route.length) : Math.fround(SHUT);
};
// A slot's fronts as the ground reads them: open (or all of it kept) is one way, a kept stretch from g another.
const fronts = g => g <= 0 ? [SHUT, SHUT, SHUT, SHUT].map(Math.fround) : [-1, Math.fround(SHUT), Math.fround(SHUT), g];

test('a scripted opening: the new road digs from its mouth to the join, the gate falls, the band trees sink, the floor brightens', () => {
  const board = forestBoard(24), { forest, routes, front, run, to } = board, S = Math.fround(SHUT);
  // Wave 24: the story four are open; 솔숲's road is shut and keeps only the trunk it shares with the east road.
  for (const id of ['N', 'E', 'W', 'S']) assert.deepEqual(front(id), [S, S, S, S], id);
  const shutNE = kept(routes, 'NE', ['N', 'E', 'W', 'S']);
  assert.deepEqual(front('NE'), [-1, S, S, shutNE]);
  assert.ok(shutNE > 0.15 && shutNE < 0.6, 'NE joins the east road part way: ' + shutNE);
  assert.ok(forest.gates[0].length >= 5 && forest.gates[0].every(shown), 'the 솔숲 gate stands while it is shut');
  assert.ok(forest.band[0].length > 20 && forest.band[0].every(shown), 'the 솔숲 band forest stands');
  assert.ok(forest.decor[0].every(p => !shown(p)));
  assert.equal(forest.clearOpen.x, 0);
  assert.ok(forest.closedAt(8, -40) && !forest.closedAt(0, -10));
  // The wave that changes the forest ends on a card pick: the change waits for the field to be in sight, the camera's look with it.
  const looks = [];
  board.terrain.onForestChange = sites => looks.push(sites);
  board.s.phase = 'perk';
  to(25);
  run(1);
  assert.deepEqual(front('NE'), [-1, S, S, shutNE]);
  assert.ok(forest.gates[0].every(shown) && looks.length === 0 && forest.k === 24);
  board.s.phase = 'countdown';
  run(TIMES.dig / 2);
  assert.deepEqual(looks, [['NE']]);
  // Half way: the band [0, g1] has run from the burrow about half way to the join; beyond the join the trunk was always there.
  const [r, g0, g1, a] = front('NE');
  assert.equal(r, -1);
  assert.equal(g0, 0);
  assert.ok(g1 > 0.3 * shutNE && g1 < 0.7 * shutNE, 'the dig front half way: ' + g1);
  assert.equal(a, shutNE);
  assert.ok(forest.gates[0].every(p => !shown(p)), 'the gate has fallen');
  run(TIMES.open + 1.5);
  assert.deepEqual(front('NE'), [S, S, S, S], 'dug to the barn');
  assert.ok(forest.band[0].every(p => !shown(p)), 'the band trees sank');
  assert.ok(forest.decor[0].every(shown), '솔숲 decor stands');
  assert.equal(forest.clearOpen.x, 1);
  assert.ok(!forest.closedAt(8, -40));
  // The other clearings are untouched.
  for (const i of [1, 2, 3]) assert.ok(forest.gates[i].every(shown) && forest.band[i].every(shown) && forest.clearOpen.getComponent(i) === 0);
  // Groves follow the epoch's roll.
  GROVES.forEach((_, i) => assert.ok(forest.groves[i].every(p => shown(p) === groveOn(1, 25, i)), 'grove ' + i));
  // The NE burrow pool rig stands at the new mouth.
  const rig = forest.pool[4];
  assert.equal(rig.site, 'NE');
  assert.ok(rig.mounds.every(shown));
});

// 3.4.0 review: a retry to wave 1 keeps every bought tower, so a clearing can hold one before its wave. The sim keeps that clearing ground
// (sim.openRegions); the board shows it open too (no gate, no dark floor, the hero not walking through a fence), and its real opening later
// plays no second gate fall.
test('a clearing the sim keeps open under a tower shows open before its wave, and its opening does not fall a second gate', () => {
  const board = forestBoard(1), { forest, terrain, s, run, to } = board;
  assert.ok(forest.gates[0].every(shown) && forest.closedAt(8, -40));
  terrain.source.openRegions = [...MAP.regions, CLEARINGS[0]];
  forest.reset(s);
  assert.equal(forest.clearOpen.x, 1);
  assert.ok(forest.gates[0].every(p => !shown(p)) && forest.band[0].every(p => !shown(p)) && forest.decor[0].every(shown));
  assert.ok(!forest.closedAt(8, -40));
  for (const i of [1, 2, 3]) assert.ok(forest.gates[i].every(shown) && forest.clearOpen.getComponent(i) === 0);
  // Wave 25 opens 솔숲 for real: its road digs, but the clearing is already open, so nothing falls or sinks again.
  s.phase = 'countdown';
  to(25);
  run(0.1);
  assert.equal(forest.k, 25);
  assert.equal(forest.opening.length, 0);
  assert.ok(forest.gates[0].every(p => !shown(p)) && forest.decor[0].every(shown));
  run(TIMES.dig + TIMES.open + 1.5);
  assert.equal(forest.clearOpen.x, 1);
  assert.ok(forest.gates[0].every(p => !shown(p)) && forest.band[0].every(p => !shown(p)) && forest.decor[0].every(shown));
});

test('a scripted move: the old road closes to grass from its burrow, held while an animal still walks it; groves reshuffle', () => {
  const board = forestBoard(37), { forest, routes, front, run, to, s } = board, S = Math.fround(SHUT);
  assert.deepEqual(front('NE'), [S, S, S, S]);
  const after = forestLayout(1, 43).open, closedTo = kept(routes, 'NE', after), dugFrom = kept(routes, 'NEb', forestLayout(1, 37).open);
  assert.ok(closedTo > 0 && closedTo < 1);
  s.enemies.push({ hp: 5, pathId: 'NE' });
  to(43);
  run(TIMES.close + 0.5);
  // An animal is still on the old road: its pavement stays (the meadow keeps off it too); the new one is dug meanwhile.
  assert.deepEqual(front('NE'), [-1, S, S, 0]);
  assert.ok(forest.paved.has('NE') && forest.paved.has('NEb'));
  assert.deepEqual(front('NEb'), [S, S, S, S]);
  assert.ok(dugFrom < 1);
  assert.equal(forest.pool[4].site, 'NEb');
  s.enemies.length = 0;
  run(TIMES.close / 2);
  const mid = front('NE')[3];
  assert.ok(mid > 0.2 * closedTo && mid < 0.8 * closedTo, 'the grass front half way: ' + mid);
  run(TIMES.close / 2 + 0.6);
  assert.deepEqual(front('NE'), [-1, S, S, closedTo]);
  assert.deepEqual([...forest.paved].sort(), [...after].sort(), 'grass again: the meadow may come back');
  GROVES.forEach((_, i) => assert.ok(forest.groves[i].every(p => shown(p) === groveOn(1, 43, i)), 'grove ' + i));
  // A third change in a row settles the second first.
  to(49);
  run(0.05);
  to(55);
  run(3);
  for (const route of routes.values()) {
    const g = kept(routes, route.id, forestLayout(1, 55).open), f = front(route.id);
    assert.deepEqual(f, forestLayout(1, 55).open.includes(route.id) ? [S, S, S, S] : fronts(g), route.id);
  }
});

test('saplings stand on abandoned spurs, off open pavement; story decor steps aside for a new road and comes back', () => {
  const board = forestBoard(55), { forest, routes, terrain } = board;
  const open = forestLayout(1, 55).open, up = forest.saplings.filter(x => shown(x.p));
  assert.ok(up.length >= 4, 'saplings on the spurs of Nx and S: ' + up.length);
  assert.ok(dugBy(1, 'Nx', 55) && !dugBy(1, 'NW', 55) && !dugBy(1, 'Nn', 54));
  const near = (p, route, r) => route.points.some((q, i) => i && segment(p.d.x, p.d.z, route.points[i - 1], q) < r);
  for (const { p } of up) for (const id of open) assert.ok(!near(p, routes.get(id), 2.05), 'a sapling on ' + id);
  // At wave 1 nothing of the story steps aside; at 97 every story prop too close to an open new road's pavement or mouth is down.
  const k1 = forestBoard(1).forest, k97 = forestBoard(97);
  assert.equal(k1.hidden(new Set(forestLayout(1, 1).open)).size, 0);
  const hidden = k97.forest.hidden(new Set(forestLayout(1, 97).open));
  assert.ok(hidden.size > 20);
  for (const p of hidden) assert.ok(!shown(p));
  assert.ok(terrain.shared.length === MAP.decor.length);
});
function segment(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * u, z - az - dz * u);
}

test('the endless meadow: wave 1 draws the story meadow clump for clump; clumps keep off roads on the ground and come up in open clearings', () => {
  const store = { own: x => x }, scene = new THREE.Scene(), clock = { value: 0 };
  const story = meadow(scene, MAP, store, clock), forest = forestMeadow(scene, ENDLESS_MAP, store, clock);
  const show = (paved, k, open = [0, 0, 0, 0]) => {
    forest.userData.show({ paved: new Set(paved), k, clearOpen: new THREE.Vector4(...open) });
    const out = [];
    for (let i = 0; i < forest.count; i++) out.push(new THREE.Matrix4().fromArray(forest.instanceMatrix.array, i * 16));
    return out;
  };
  const at = m => new THREE.Vector3().setFromMatrixPosition(m);
  const k1 = show(forestLayout(1, 1).open, 1);
  assert.equal(k1.length, story.count);
  assert.deepEqual(forest.instanceMatrix.array.slice(0, story.count * 16), story.instanceMatrix.array.slice(0, story.count * 16));
  // Wave 97 (8 roads, every clearing open): no clump within the lane of an open road, clumps in every clearing.
  const layout = forestLayout(1, 97), clumps = show(layout.open, 97, [1, 1, 1, 1]).map(at);
  const lane = (path, p) => path.points.some((q, j) => j && (() => {
    const [ax, az] = path.points[j - 1], [bx, bz] = q, dx = bx - ax, dz = bz - az;
    const u = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p.x - ax - u * dx, p.z - az - u * dz) < 1.6;
  })());
  for (const id of layout.open) assert.ok(!clumps.some(p => lane(ENDLESS_MAP.paths.find(x => x.id === id), p)), id);
  CLEARINGS.forEach(c => assert.ok(clumps.filter(p => p.x > c.rect[0] && p.x < c.rect[2] && p.z > c.rect[1] && p.z < c.rect[3]).length > 40, c.id));
  // A shut clearing grows none; a spur back to grass grows its lane again.
  assert.ok(!show(layout.open, 97).some(p => at(p).z < -32.5));
  const spur = ENDLESS_MAP.paths.find(x => x.id === 'N');
  assert.ok(show(['Nn', 'E', 'W', 'S'], 60).map(at).some(p => lane(spur, p) && !lane(ENDLESS_MAP.paths.find(x => x.id === 'Nn'), p)));
});

test('a burrow flag flies its own road\'s colour: 솔숲 (NE) lime, not the east road\'s pink', () => {
  assert.equal(burrowFlagColor('burrowFlag:NE'), '#b6e35a');
  assert.equal(parseInt(burrowFlagColor('burrowFlag:NE').slice(1), 16), 0xb6e35a);
  assert.equal(burrowFlagColor('burrowFlag:E'), '#ff6fae');
  assert.equal(burrowFlagColor('burrowFlagE'), '#ff6fae', 'the 3.3.0 form still reads');
  // The banner's cloth (its vertex colours, a little shaded) is lime and has no pink in it.
  const near = (kind, hex) => {
    let n = 0;
    const want = new THREE.Color(hex), c = new THREE.Color();
    makeProp(kind).traverse(o => {
      const colors = o.isMesh && o.material === MAT.cloth && o.geometry.attributes.color;
      if (colors) for (let i = 0; i < colors.count; i++) {
        c.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i));
        if (Math.abs(c.r - want.r) + Math.abs(c.g - want.g) + Math.abs(c.b - want.b) < 0.12) n++;
      }
    });
    return n;
  };
  assert.ok(near('burrowFlag:NE', 0xb6e35a) > 2 && near('burrowFlag:NE', 0xff6fae) === 0, 'the 솔숲 banner is lime');
  assert.ok(near('burrowFlag:E', 0xff6fae) > 2 && near('burrowFlag:E', 0xb6e35a) === 0, 'the east banner is pink');
  for (const kind of ['sapling', 'moleMound']) assert.ok(makeProp(kind).children.length || makeProp(kind).isMesh, kind);
});

test('the camera keeps to the open ground: the story map at wave 1, 12 m further north at 25, the whole board at 97', () => {
  const at = save => {
    const sim = createSim({ save }), camera = new CameraFollow(sim.map, routesOf(sim.map));
    assert.equal(sim.map, ENDLESS_MAP);
    camera.regions = sim.openRegions;
    const box = camera.bounds();
    // Walk the hero far north and watch where the camera stops.
    const s = { ...sim.state, hero: { ...sim.state.hero, x: 0, z: -80, moving: false }, enemies: [] };
    camera.update(s, 1 / 60, { x: 0, z: 0, roll: 0, level: 0 });
    return { box, z: camera.point.z };
  };
  const k1 = at(fixture('k1-build')), k25 = at(movedTo(fixture('k37-start'), 25)), k97 = at(movedTo(fixture('k37-start'), 97));
  const { minX, maxX, minZ, maxZ } = MAP.bounds;
  assert.deepEqual(k1.box, { minX, minZ, maxX, maxZ });
  assert.equal(k1.z, MAP.bounds.minZ);
  assert.deepEqual(k25.box, { minX, minZ: -44, maxX, maxZ });
  assert.equal(k25.z, -44);
  assert.deepEqual(k97.box, { minX: ENDLESS_BOUNDS.minX, minZ: ENDLESS_BOUNDS.minZ, maxX: ENDLESS_BOUNDS.maxX, maxZ: ENDLESS_BOUNDS.maxZ });
  // A story board keeps its own bounds (no open regions from the sim).
  const story = new CameraFollow(MAP, routesOf(MAP));
  assert.equal(story.bounds(), MAP.bounds);
  assert.equal(CLEARINGS.length, 4);
});
