import * as THREE from 'three';
import { roadGuide } from './framing.js';
import { Layers, place, pose } from './instances.js';
import { roadLegs, sampleRoute } from '../sim/world.js';
import { BURROW_GROWTH, burrowLevel } from '../data/burrows.js';
import { rulesOf } from '../data/campaigns.js';
import { slotOnStage } from '../data/spring/layout.js';
import { LEVEL_MARKS, eyeFlash } from '../data/burrow-looks.js';
import { ROAD_TINTS, SHARED_TINT, roadsInPlay } from '../data/road-cues.js';
export const CHEVRON_RUN = 10.5;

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
  // Both faces of a flat sign cover the same plane. One sided pass has no
  // fragments, but Three still switches programs and submits it for every layer.
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: !overlay,
    side: THREE.DoubleSide, forceSinglePass:true });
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
    this.fxBounds = new THREE.Sphere();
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
    this.spots = []; // 5.0.0: where this frame's quiet chevrons lie (x, z)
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
    if (this.calm) return this.calmMarch(route, level, t, 0, end);
    const last = end - 0.9, start = Math.max(0, end - CHEVRON_RUN), gap = 2.15;
    for (let d = start + (t * 1.5) % gap; d <= last; d += gap) {
      const a = level * Math.min(1, (d - start) / 1.8, (last - d) / 1.2);
      if (a >= 0.02) this.chevronAt(route, d, tint, a);
    }
  }
  // v2.2: a shared leg. Its chevrons sit on one lattice counted from the barn door, so legs that meet run on into
  // each other; they fade in where own branches end (head) and out before the door.
  trunk(leg, level, t) {
    if (this.calm) return this.calmMarch(leg.route, level, t, leg.from, leg.to);
    const route = leg.route, gap = 2.15, offset = gap - (t * 1.5) % gap, door = route.length - 0.9;
    const last = Math.min(leg.to, door);
    for (let k = Math.ceil((route.length - last - offset) / gap); ; k++) {
      const d = route.length - offset - k * gap;
      if (d < leg.from) break;
      const a = level * Math.min(1, leg.head ? (d - leg.from) / 1.8 : 1, (door - d) / 1.2);
      if (a >= 0.02) this.chevronAt(route, d, SHARED_TINT, a);
    }
  }
  // 5.0.0 v5 판 (docs/V5-DIRECTION.md E9): 길 표시는 드문드문한 작은 상아색 꺾쇠다. 어느 굴에서 나오는지는 굴 둘레의 불씨색 가는 고리가 말하고, 화살표는 전체 보기에만 뜬다.
  calmMarch(route, level, t, from, end) {
    // 곳간 문에서 잰 한 격자라 길이 만나는 곳에서도 겹치지 않는다.
    // 만나는 곳 앞에서 흐려지고, 이미 놓인 것 곁에는 놓지 않는다 (spots).
    const meets = end < route.length - 0.5, gap = 3.4, last = Math.min(meets ? end - 1.2 : end, route.length - 2.6), start = Math.max(from, end - CHEVRON_RUN), offset = gap - (t * 1.2) % gap;
    for (let k = Math.ceil((route.length - last - offset) / gap); ; k++) {
      const d = route.length - offset - k * gap;
      if (d < start) break;
      const a = level * Math.min(1, (d - start) / 2, (last - d) / 1.5);
      if (a < 0.02) continue;
      const v = this.sample, spots = this.spots;
      sampleRoute(route, d, v);
      let near = 9;
      for (let i = 0; i < spots.length; i += 2) near = Math.min(near, Math.hypot(spots[i] - v.x, spots[i + 1] - v.z));
      const clear = Math.min(1, (near - 1.5) / 0.9);
      if (clear < 0.05) continue;
      spots.push(v.x, v.z);
      this.add(this.chevron, place(v.x, this.terrain.height(v.x, v.z) + 0.075, v.z, 0.52, 1, 0.62, v.yaw), 0xf4e8cd, 0.36 * a * clear);
    }
  }
  calmBurrow(route, level, t, size) {
    const [x, z] = route.points[0], y = this.terrain.height(x, z), k = (t * 0.45) % 1;
    this.fx.mark(x, y + 0.062, z, 1.25 + 1.1 * k, 0xff6a3c, 0.5 * level * (1 - k), 0.93);
    if (size > 1.7) this.markerAt(x, y, z, 0xff6a3c, level, t, size * 0.8);
  }
  burrow(route, tint, level, t, size) {
    if (this.calm) return this.calmBurrow(route, level, t, size);
    const [x, z] = route.points[0], ground = this.terrain.height(x, z), fx = this.fx;
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.75 + i * 0.5) % 1;
      fx.mark(x, ground + 0.062, z, 0.9 + 2.4 * k, tint, 0.8 * level * (1 - k), 0.8);
    }
    this.markerAt(x,ground,z,tint,level,t,size);
  }
  markerAt(x, ground, z, tint, level, t, size) {
    const fx=this.fx, y = ground + 2.0 + size * 0.65 + 0.18 * Math.sin(t * 3.4);
    fx.glow(x, y, z, 0.9 * size, tint, 0.75 * level * fx.feel.flash);
    pose.quaternion.copy(this.camera.quaternion);
    pose.position.set(x, y, z);
    pose.scale.setScalar(1.35 * size);
    pose.updateMatrix();
    this.add(this.markerEdge, pose.matrix, INK, 0.75 * level);
    this.add(this.marker, pose.matrix, tint, level);
  }
  // Level 2 and up (3.1.4: the ring's colour and the arrow's size grow with the level; burrow-looks.js).
  grownBurrow(route,tint,level,t,size,lvl) {
    const first=route.segments[0], width=BURROW_GROWTH.laneOffset, mark=LEVEL_MARKS[lvl];
    const pulse=0.5+0.5*this.fx.feel.flash*Math.sin(t*2.8);
    for (let side=-1;side<=1;side+=2) {
      const x=first.x+side*width*first.dz, z=first.z-side*width*first.dx;
      const y=this.terrain.height(x,z);
      this.fx.mark(x,y+0.12,z,(1.2+0.18*pulse)*mark.grow,mark.ring,0.44+0.26*pulse,0.78);
      if (level) this.markerAt(x,y+0.35,z,tint,level,t,size*0.83*mark.grow);
    }
  }
  // The living parts of a level-3+ mouth, drawn every frame whether or not its road is in play: the skull's eyes flash in the road's
  // colour (level 3), the totem's eyes and coals flicker and it breathes black smoke (level 5). The middle piece stands 1.25 m behind
  // the mouth (terrain.js); glows are camera-facing, so nothing here depends on the mouth's yaw.
  levelFx(route,lvl,tint,t,dt,frustum) {
    const fx=this.fx, first=route.segments[0], x=first.x-first.dx*1.25, z=first.z-first.dz*1.25, y=this.terrain.height(x,z);
    // A mouth off screen draws nothing (the sphere holds the skull, the coals and the smoke's first metres).
    if (frustum) {
      const b=this.fxBounds;
      b.center.set(x,y+2.5,z); b.radius=6;
      if (!frustum.intersectsSphere(b)) return;
    }
    const phase=Math.abs((first.x*0.173+first.z*0.291)%1), k=eyeFlash(t,phase)*fx.feel.flash;
    if (lvl===3) {
      for (let side=-1;side<=1;side+=2) {
        fx.glow(x+side*0.2,y+2.2,z+0.46,0.34,tint,k);
        fx.glow(x+side*0.2,y+2.2,z+0.46,0.14,0xffffff,k*0.8);
      }
    } else if (lvl===5) {
      for (let side=-1;side<=1;side+=2) {
        fx.glow(x+side*0.24,y+3.58,z+0.5,0.42,0xff8a2a,k);
        fx.glow(x+side*0.85,y+0.6,z+0.38,0.5,0xff7b3a,0.7+0.3*Math.sin(t*9+side*2+phase*5));
      }
      // Black smoke from the skull, twice a second a mouth.
      const rate=2.2, now=Math.floor(t*rate+phase*3), before=Math.floor((t-dt)*rate+phase*3);
      if (dt>0 && now!==before && fx.room(false)>20) fx.burst('smoke',x,y+4.6,z,1,0x1d1819,0.45);
    }
  }
  // size: how large the burrow arrow stands (the overview camera is far away).
  // frustum: the camera's view (the last frame's is fine), so the living parts of mouths out of sight are skipped.
  update(s, dt, t, size = 1, frustum = null) {
    roadsInPlay(s, this.forecast, this.live);
    const k = 1 - Math.exp(-dt * 3.5);
    const guide = this.guide ?? 1;
    this.guide = guide + ((roadGuide(s) ? 1 : 0) - guide) * k;
    if (this.guide < 0.02) this.guide = 0;
    this.terrain.guide = this.guide;
    this.calm = !!rulesOf(s).v5;
    this.spots.length = 0;
    const rules = rulesOf(s), deal = rules.deal && s.chapter <= rules.built;
    for (const route of this.routes.values()) {
      if (route.air) continue;
      const on = (this.forecast.has(route.id) || this.live.has(route.id)) && s.openPaths.includes(route.id);
      let level = this.levels.get(route.id) ?? 0;
      level += ((on ? 1 : 0) - level) * k;
      if (!on && level < 0.02) level = 0;
      this.levels.set(route.id, level);
      const tint=ROAD_TINTS[route.id] ?? SHARED_TINT;
      // 3.4.0: every burrow site of the endless forest wears 3.3.0 endless's level-2 twin mouths (terrain's burrow pool), new roads' included.
      // 3.9.0 솔숲: a 2부 board's burrows grow by opening slot, as its twin lanes do (sim/waves.js).
      const lvl=!s.openPaths.includes(route.id) || this.calm ? 1 : deal ? burrowLevel(slotOnStage(s.run.seed,s.chapter,route.id),s.chapter) : this.terrain.forest ? 2 : burrowLevel(route.id,s.chapter);
      if (lvl>=2) {
        this.grownBurrow(route,tint,level,t,size,lvl);
        if (lvl>=3) this.levelFx(route,lvl,tint,t,dt,frustum);
      } else if (level) this.burrow(route,tint,level,t,size);
    }
    this.digCue(s, dt, t);
    // A road the chapter intro is still drawing in gets its chevrons once it reaches the barn.
    for (const leg of roadLegs(this.routes, s.openPaths)) {
      let level = 0;
      for (const id of leg.roads) if (!this.terrain.opening.has(this.routes.get(id))) level = Math.max(level, this.levels.get(id) ?? 0);
      level *= this.guide;
      if (level < 0.02) continue;
      if (leg.roads.length === 1) this.march(leg.route, ROAD_TINTS[leg.route.id] ?? SHARED_TINT, level, t, leg.to);
      else this.trunk(leg, level, t);
    }
    this.layers.flush();
  }
  // 3.4.0 the dig cue: from two waves before the forest changes (w.forestNext, sim/waves.js), a mole mound heaves at each mouth about to be
  // dug (terrain's forest places it), puffs dust and wears a faint ring in its road's colour. Off the endless forest's board, nothing.
  digCue(s, dt, t) {
    const forest = this.terrain.forest;
    if (!forest) return;
    const next = s.wave.forestNext, sites = this.cueSites ??= [];
    sites.length = 0;
    if (next && next.in <= 2) for (const id of next.to) if (!s.openPaths.includes(id) && this.routes.has(id)) sites.push(id);
    forest.cue(sites);
    const fx = this.fx;
    for (let i = 0; i < sites.length; i++) {
      const [x, z] = this.routes.get(sites[i]).points[0], tint = ROAD_TINTS[sites[i]] ?? SHARED_TINT, phase = i * 0.37;
      const k = (t * 0.5 + phase) % 1;
      fx.mark(x, 0.06, z, 1.1 + 1.6 * k, tint, 0.5 * (1 - k), 0.8);
      if (dt > 0 && Math.floor(t / 1.1 + phase) !== Math.floor((t - dt) / 1.1 + phase) && fx.room(false) > 12)
        fx.burst('dust', x, 0.45, z, 4, 0xb38a60, 1.5);
    }
  }
  reset() {
    this.guide = 1;
    this.levels.clear();
    this.layers.clear();
  }
  dispose() {
    this.layers.dispose();
  }
}
