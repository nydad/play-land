import { DriftGL } from './drift-gl.js';
import { LeadPilot } from './leader-gl.js';
import { addBridges } from './bridge-gl.js';
import * as T from 'three';
import { TileMesh, buildTerrain } from './mesh.js';
import { Aviator } from './aviator.js';
import { FlightCamera } from './camera.js';
import { detail } from './props.js';
import { optics } from './optics.js';
import { uploadSurvey } from './survey-vertices.js';

// Native high-density output with a fixed ceiling for very large displays.
// No feedback loop that changes pixel density, shadows, textures, pilot
// geometry or anti-aliasing in response to dropped frames.
export function bufferSize(w, h, dpr) {
  const factor = Math.min(3, dpr, Math.sqrt(3133440 / (w * h)));
  return [Math.max(1, Math.round(w * factor)), Math.max(1, Math.round(h * factor))];
}
// A translucent world-sized sheet used to cover the whole screen on exit.
// Only tiles with points below the water line can contain visible water.
// All LODs draw subsets of those same points, including shoreline edges.
export function waterSurface(patches, level) {
  const pos = [],
    index = [];
  for (const p of patches) {
    if (p.y - p.ry >= level) continue;
    const x = p.x - p.rx,
      b = p.x + p.rx,
      z = p.z + p.rz,
      n = p.z - p.rz,
      i = pos.length / 3;
    pos.push(x, level, z, b, level, z, x, level, n, b, level, n);
    index.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  }
  if (!index.length) return null;
  const surface = new T.BufferGeometry();
  surface.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  surface.setIndex(index);
  surface.computeBoundingSphere();
  return surface;
}
export class Viewport {
  constructor(canvas, onLost = () => {}) {
    this.canvas = canvas;
    const opts = {
      alpha: false,
      antialias: true,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    };
    const context = canvas.getContext('webgl2', opts);
    if (!context) throw Error('WebGL 2 unavailable');
    const driver = context.getExtension('WEBGL_debug_renderer_info');
    this.device = driver ? context.getParameter(driver.UNMASKED_RENDERER_WEBGL) : 'WebGL 2';
    const r = (this.renderer = new T.WebGLRenderer({ canvas, context, ...opts }));
    this.gl = context;
    this.transient = [context.DEPTH];
    r.autoClear = true;
    r.setClearColor(0x9bbadd, 1);
    this.lens = new T.PerspectiveCamera(75, 1, 0.062, 13200);
    this.follow = new FlightCamera();
    this.resize(innerWidth, innerHeight);
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      onLost(false);
    });
    canvas.addEventListener('webglcontextrestored', () => onLost(true));
  }
  resize(w, h) {
    this.aspect = w / h;
    const [width, height] = bufferSize(w, h, devicePixelRatio || 1);
    if (this.canvas.width !== width || this.canvas.height !== height) this.renderer.setSize(width, height, false);
  }
  pilotAt(kit) {
    if (this.pilot) {
      this.scene.remove(this.pilot.group);
      this.pilot.dispose();
    }
    const p = (this.pilot = new Aviator(kit, false));
    p.light(this.data.info.sun, this.data.info.haze);
    this.scene.add(p.group);
  }
  load(data, kit = 0) {
    this.clear();
    this.data = { world: data.world, info: data.info };
    const scene = (this.scene = new T.Scene()),
      fx = (this.fx = optics(data));
    const { xyz, attrs, patches } = data.mesh || buildTerrain(data.world.relief, data.shade);
    const tiles = (this.tiles = new TileMesh(patches, xyz, { occlusion: true }));
    const land = new T.BufferGeometry();
    uploadSurvey(land, xyz, attrs);
    const index = new T.BufferAttribute(tiles.indices, 1);
    index.setUsage(T.DynamicDrawUsage);
    land.setIndex(index);
    land.setDrawRange(0, 0);
    const ground = (this.ground = new T.Mesh(land, fx.land));
    ground.frustumCulled = false;
    scene.add(ground);
    const sky = new T.Mesh(new T.PlaneGeometry(2, 2), fx.skyMaterial);
    sky.frustumCulled = false;
    sky.renderOrder = 110;
    scene.add(sky);
    const lake = waterSurface(patches, data.world.water);
    if (lake) scene.add(new T.Mesh(lake, fx.river));
    this.bridges = addBridges(scene, data, fx);
    this.detail = detail(data, fx, tiles.ridge);
    scene.add(...this.detail.batches);
    this.pilotAt(kit);
    this.leader = new LeadPilot(scene, data);
    this.drift = new DriftGL(scene, data.info.id);
    this.follow.reset();
    this.horizon = [0.492, 0.418, 0.441, 0.585, 0.545, 0.57, 0.401, 0.503][data.info.id];
  }
  clear() {
    if (!this.data) return;
    this.scene.remove(this.pilot.group);
    this.pilot.dispose();
    this.pilot = null;
    this.leader.dispose();
    this.leader = null;
    this.drift.obj.material.dispose();
    this.drift = null;
    for (const obj of this.scene.children) obj.geometry?.dispose();
    this.bridges.dispose();
    this.bridges = null;
    this.detail.dispose();
    this.detail = null;
    this.fx.dispose();
    this.data = null;
    this.scene = null;
    this.ground = null;
    this.tiles = null;
  }
  draw(f, dt, opt, t) {
    const first = opt.first;
    const motion = opt.motion;
    const world = this.data.world;
    // Let the opaque suit occlude terrain in the chase camera. Keep the
    // original tie order near rocks and whenever the pilot is on the ground.
    this.pilot.pilot.mesh.renderOrder =
      !first && f.phase === 'flight' && f.time > 2.6 && f.terrainDistance > 8 ? -0.5 : 0;
    const eye = this.pilot.update(f, first, t, motion, this.aspect);
    const c = this.follow.follow(world, f, eye, dt, this.aspect, first, opt.look, t, motion);
    const cam = this.lens;
    cam.position.set(c.x, c.y, c.z);
    cam.rotation.set(c.pitch, -c.yaw, -c.bank, 'YXZ');
    cam.fov = c.fov;
    cam.aspect = c.aspect;
    cam.near = first ? 0.062 : 0.16;
    cam.updateProjectionMatrix();
    if (this.tiles.refresh(c)) {
      const g = this.ground.geometry;
      g.index.clearUpdateRanges();
      g.index.addUpdateRange(0, this.tiles.used);
      g.index.needsUpdate = true;
      g.setDrawRange(0, this.tiles.used);
    }
    this.detail.refresh(c);
    const u = this.fx.uniforms;
    u.clock.value = t;
    u.horizon.value = this.horizon + (0.055 * (f.y - world.lz.y)) / world.site.drop;
    this.fx.project(f, this.pilot.pose, this.pilot.canopy.frame);
    this.leader.draw(f, opt, t);
    this.drift.draw(f, c, t, this.canvas.width, this.canvas.height);
    this.renderer.render(this.scene, cam);
    // This is the last pass on the default framebuffer. On tile-based GPUs
    // the driver may skip writing multisampled depth back to main memory.
    this.gl.invalidateFramebuffer(this.gl.FRAMEBUFFER, this.transient);
    return c;
  }
  dispose() {
    this.clear();
    this.renderer.dispose();
  }
}
