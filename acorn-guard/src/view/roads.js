import * as THREE from 'three';
import { Layers, place, pose } from './instances.js';
import { sampleRoute } from './camera.js';
import { mergeAt } from '../sim/world.js';

// v2.1 road colours (북 blue, 동 pink, 서 mint, 남 violet; playtest: "어느 쪽에서 오는지"). The ground
// chevrons, the burrow markers, the minimap and the edge arrows paint a road the same colour, so "the blue
// road" means one thing everywhere.
export const ROAD_TINTS = Object.freeze({ N: 0x4db8ff, E: 0xff6fae, W: 0x3fd6a8, S: 0xa98bff });
const ROAD_CSS = Object.fromEntries(Object.entries(ROAD_TINTS).map(([id, c]) => [id, '#' + c.toString(16).padStart(6, '0')]));
// The CSS colour of a road (the minimap redraws it several times a second: no new strings).
export const roadColor = id => ROAD_CSS[id] ?? '#fff1cd';
// The chevrons run over the last CHEVRON_RUN m of a road's own branch: before the barn door, or (v2.2) before the
// junction where it meets another open road (the terrain's own march arrows stop there).
export const CHEVRON_RUN = 10.5;
// v2.2: a stretch that several roads share after they meet wears chevrons of this colour (no single road's).
export const SHARED_TINT = 0xfff1cd;

// v2.2 (playtest: "Y자가 이런의미가 아닌데"): the roads merge before the barn, so the open ground roads form a tree of
// legs: each road's own branch, from its burrow to where it meets another open road, and every stretch two or more
// roads share after that, listed once (by the first of its roads in `open` order). A leg { route, roads, from, to,
// head } runs over route distances [from, to] of `route`; `head`: a shared leg that starts where own branches end.
// `routes`: view routes (camera.js routesOf). Cached per open set.
const legMemo = new WeakMap();
export function roadLegs(routes, open) {
  const memo = legMemo.get(routes);
  if (memo && memo.open.length === open.length && memo.open.every((id, i) => id === open[i])) return memo.legs;
  const ids = open.filter(id => routes.get(id) && !routes.get(id).air), legs = [];
  for (const id of ids) {
    const route = routes.get(id);
    let leg = null;
    for (let i = 1; i < route.points.length; i++) {
      const from = route.lengths[i - 1], to = route.lengths[i], before = route.length - from;
      // The roads that walk this segment: those that share at least the way left from its start. The set only grows
      // toward the barn, and once an earlier road walks it, that road lists the rest of the way.
      const roads = ids.filter(o => o === id || (route.shared.get(o) ?? 0) >= before - 1e-6);
      if (roads[0] !== id) break;
      if (leg && leg.roads.length === roads.length) leg.to = to;
      else legs.push(leg = { route, roads, from, to, head: !!leg && leg.roads.length === 1 });
    }
  }
  legMemo.set(routes, { open: [...open], legs });
  return legs;
}
// Where a road's own branch ends among the open roads (route distance): its length when it meets none.
export const ownEnd = mergeAt;

// v2.1: the roads in play. `forecast` gets the roads of the next wave while it is on its way (build,
// countdown, the briefing, or its countdown running during a fight); `live` the roads animals are on now
// (the gold toad is a bonus, not a threat). Both are caller-owned Sets, refilled on every call.
export function roadsInPlay(s, forecast, live) {
  forecast.clear();
  live.clear();
  const phase = s.phase === 'perk' ? s.suspended?.phase : s.phase, w = s.wave;
  if (phase === 'build' || phase === 'countdown' || phase === 'chapterIntro' || (phase === 'wave' && w.nextIn != null))
    for (const row of w.preview) forecast.add(row.pathId);
  if (phase === 'wave' || phase === 'countdown')
    for (const e of s.enemies) if (e.hp > 0 && e.type !== 'toad') live.add(e.pathId);
}

// A chevron pointing +Y (the march) before it is laid flat: tip `a` ahead of the origin, half-width `w`,
// wings sloping back 0.8 m per metre, stroke `t` measured along the march.
function chevron(w, a, t) {
  const s = 0.8, shape = new THREE.Shape();
  shape.moveTo(0, a);
  shape.lineTo(w, a - w * s);
  shape.lineTo(w, a - w * s - t);
  shape.lineTo(0, a - t);
  shape.lineTo(-w, a - w * s - t);
  shape.lineTo(-w, a - w * s);
  shape.closePath();
  return new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
}
// The burrow marker: a fat arrow pointing down at the burrow, in the camera's plane.
function downArrow(e) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.15 - e, 0.56 + e);
  shape.lineTo(0.15 + e, 0.56 + e);
  shape.lineTo(0.15 + e, 0.12 + e * 0.4);
  shape.lineTo(0.38 + e * 2.2, 0.12 + e * 0.4);
  shape.lineTo(0, -0.38 - e * 1.6);
  shape.lineTo(-0.38 - e * 2.2, 0.12 + e * 0.4);
  shape.lineTo(-0.15 - e, 0.12 + e * 0.4);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}
// Unlit and tinted per instance (instanceColor), faded per instance (aFade).
function fadeMaterial(overlay) {
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: !overlay, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute float aFade;varying float vFade;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade=aFade;');
    shader.fragmentShader = 'varying float vFade;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a*=vFade;\n#include <opaque_fragment>');
  };
  return m;
}
const INK = 0x2a1a10;

// v2.1 road cues (TODO §4): on every road in play, coloured chevrons march toward the barn over its last
// CHEVRON_RUN m, and the burrow it starts from wears a bobbing arrow and a pulse ring. A road fades in and out
// as it comes into play and leaves it. Everything is drawn from four instance layers, so a cue costs no
// allocation and no draw call of its own. v2.2: the coloured chevrons end where a road meets another (they show
// which branch the animals come down); a stretch roads share after that wears cream chevrons, drawn once, at its
// brightest road's level.
export class RoadCues {
  constructor(scene, routes, terrain, fx, camera) {
    this.routes = routes;
    this.terrain = terrain;
    this.fx = fx;
    this.camera = camera;
    this.layers = new Layers(scene);
    const own = r => this.layers.own(r), fade = [['aFade', 1]];
    const ground = own(fadeMaterial(false)), overlay = own(fadeMaterial(true));
    this.chevronEdge = this.layers.layer('chevronEdge', own(chevron(0.8, 0.39, 0.5)), ground, 24, fade);
    this.chevron = this.layers.layer('chevron', own(chevron(0.72, 0.3, 0.29)), ground, 24, fade);
    this.markerEdge = this.layers.layer('markerEdge', own(downArrow(0.07)), overlay, 8, fade);
    this.marker = this.layers.layer('marker', own(downArrow(0)), overlay, 8, fade);
    // Under the ground decals (2), the marker above everything but the hero pin (9).
    this.chevronEdge.mesh.renderOrder = 1;
    this.chevron.mesh.renderOrder = 1.5;
    this.markerEdge.mesh.renderOrder = 8;
    this.marker.mesh.renderOrder = 8.5;
    this.levels = new Map();
    this.forecast = new Set();
    this.live = new Set();
    this.sample = {};
  }
  add(layer, matrix, tint, alpha) {
    // add() may grow the layer into a new mesh: read the attribute after it.
    const i = layer.add(matrix, tint);
    layer.mesh.geometry.attributes.aFade.setX(i, alpha);
  }
  chevronAt(route, d, tint, a) {
    const v = this.sample;
    sampleRoute(route, d, v);
    const y = this.terrain.height(v.x, v.z) + 0.075;
    this.add(this.chevronEdge, place(v.x, y, v.z, 1, 1, 1, v.yaw), INK, 0.42 * a);
    this.add(this.chevron, place(v.x, y + 0.003, v.z, 1, 1, 1, v.yaw), tint, 0.95 * a);
  }
  // A road's own branch: the last CHEVRON_RUN m before `end` (its junction, or the barn door).
  march(route, tint, level, t, end = route.length) {
    const last = end - 0.9, start = Math.max(0, end - CHEVRON_RUN), gap = 2.15;
    for (let d = start + (t * 1.5) % gap; d <= last; d += gap) {
      const a = level * Math.min(1, (d - start) / 1.8, (last - d) / 1.2);
      if (a >= 0.02) this.chevronAt(route, d, tint, a);
    }
  }
  // v2.2: a shared leg. Its chevrons sit on one lattice counted from the barn door, so legs that meet run on into
  // each other; they fade in where own branches end (head) and out before the door.
  trunk(leg, level, t) {
    const route = leg.route, gap = 2.15, offset = gap - (t * 1.5) % gap, door = route.length - 0.9;
    const last = Math.min(leg.to, door);
    for (let k = Math.ceil((route.length - last - offset) / gap); ; k++) {
      const d = route.length - offset - k * gap;
      if (d < leg.from) break;
      const a = level * Math.min(1, leg.head ? (d - leg.from) / 1.8 : 1, (door - d) / 1.2);
      if (a >= 0.02) this.chevronAt(route, d, SHARED_TINT, a);
    }
  }
  burrow(route, tint, level, t, size, hero) {
    const [x, z] = route.points[0], ground = this.terrain.height(x, z), fx = this.fx;
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.75 + i * 0.5) % 1;
      fx.mark(x, ground + 0.062, z, 0.9 + 2.4 * k, tint, 0.8 * level * (1 - k), 0.8);
    }
    // The arrow is for finding the burrow: it steps aside when the hero is beside it (drawn over the trees,
    // it would cover the fight there), unless the camera is far out (size > 1, the overview).
    const shown = level * (size > 1.3 ? 1 : Math.min(1, Math.max(0, (Math.hypot(hero.x - x, hero.z - z) - 7) / 8)));
    if (shown < 0.02) return;
    const y = ground + 2.5 * size + 0.22 * Math.sin(t * 3.4);
    fx.glow(x, y, z, 0.9 * size, tint, 0.75 * shown * fx.feel.flash);
    pose.quaternion.copy(this.camera.quaternion);
    pose.position.set(x, y, z);
    pose.scale.setScalar(1.35 * size);
    pose.updateMatrix();
    this.add(this.markerEdge, pose.matrix, INK, 0.75 * shown);
    this.add(this.marker, pose.matrix, tint, shown);
  }
  // size: how large the burrow arrow stands (the overview camera is far away).
  update(s, dt, t, size = 1) {
    roadsInPlay(s, this.forecast, this.live);
    const k = 1 - Math.exp(-dt * 3.5);
    for (const route of this.routes.values()) {
      if (route.air) continue;
      const on = (this.forecast.has(route.id) || this.live.has(route.id)) && s.openPaths.includes(route.id);
      let level = this.levels.get(route.id) ?? 0;
      level += ((on ? 1 : 0) - level) * k;
      if (!on && level < 0.02) level = 0;
      this.levels.set(route.id, level);
      if (level) this.burrow(route, ROAD_TINTS[route.id] ?? SHARED_TINT, level, t, size, s.hero);
    }
    // A road the chapter intro is still drawing in gets its chevrons once it reaches the barn.
    for (const leg of roadLegs(this.routes, s.openPaths)) {
      let level = 0;
      for (const id of leg.roads) if (!this.terrain.opening.has(this.routes.get(id))) level = Math.max(level, this.levels.get(id) ?? 0);
      if (!level) continue;
      if (leg.roads.length === 1) this.march(leg.route, ROAD_TINTS[leg.route.id] ?? SHARED_TINT, level, t, leg.to);
      else this.trunk(leg, level, t);
    }
    this.layers.flush();
  }
  reset() {
    this.levels.clear();
    this.layers.clear();
  }
  dispose() {
    this.layers.dispose();
  }
}
