import { Wake } from './wake.js';
import { Ghost } from './ghost.js';
import * as T from 'three';
import { FrameBudget, handheld } from '../quality.js';
import { Landscape, TERRAIN_FILES, LIGHTS } from './landscape.js';
import { Air, horizon, Portals } from './airspace.js';
import { Pilot } from './pilot.js';
import { regions, pictures } from './regions.js';

export class RidgeView {
  static async create(canvas, w, kit, opt, progress, onLost) {
    const adaptive = opt.quality === 'auto';
    const args = {
      alpha: false,
      antialias: true,
      depth: true,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: adaptive,
    };
    const gl = canvas.getContext('webgl2', args);
    if (!gl) throw Error('WebGL2 unavailable');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (
      adaptive &&
      ext &&
      /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
    ) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      throw Error('Software GPU');
    }
    const a = new RidgeView();
    try {
      const assets = await pictures([regions[w.theme].file, ...TERRAIN_FILES]);
      if (!canvas.isConnected) throw Error('View removed');
      progress(0.38);
      await new Promise(requestAnimationFrame);
      a.canvas = canvas;
      a.settings = opt;
      a.gl = new T.WebGLRenderer({ canvas, context: gl, ...args });
      a.gl.debug.onShaderError = (ctx, program, vs, fs) => {
        const error =
          ctx.getProgramInfoLog(program) + '\n' + ctx.getShaderInfoLog(vs) + '\n' + ctx.getShaderInfoLog(fs);
        a.shaderError = Error(error);
        if (__TEST__) console.error(error);
      };
      a.size = 0;
      a.touch = handheld();
      a.budget = new FrameBudget(3);
      if (a.touch && adaptive) a.budget.level = 1;
      if (a.touch && adaptive && (navigator.hardwareConcurrency || 4) < 4) a.budget.level = 2;
      a.world = w;
      a.kit = kit;
      a.camera = new T.PerspectiveCamera(61, 1, 0.12, 2600);
      a.scene = new T.Scene();
      const sun = LIGHTS[w.theme];
      a.sky = horizon(w, assets[regions[w.theme].file], sun);
      a.scene.add(a.sky.mesh);
      a.runner = new Pilot(kit, a.budget.level >= 2);
      a.runner.light(sun.sun, sun.sky);
      a.scene.add(a.runner.group);
      a.scene.add(new T.HemisphereLight(sun.sky, sun.ground, 1.78));
      const light = new T.DirectionalLight(sun.sunColor, 2.2);
      light.position.fromArray(sun.sun);
      a.scene.add(light);
      a.portals = new Portals(a.scene, w);
      a.ghost = new Ghost(a.scene);
      a.wake = new Wake(a.scene);
      a.air = new Air(a.scene, kit);
      a.resize();
      progress(0.53);
      await new Promise(requestAnimationFrame);
      if (!canvas.isConnected) throw Error('View removed');
      a.land = new Landscape(a.scene, w, assets, a.budget.level, a.sky.mesh.material.uniforms);
      progress(0.75);
      await new Promise(requestAnimationFrame);
      a.fault = (e) => {
        e.preventDefault();
        onLost(a);
      };
      canvas.addEventListener('webglcontextlost', a.fault);
      if (gl.isContextLost()) throw Error('GPU unavailable');
      return a;
    } catch (e) {
      if (!a.gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
      a.dispose();
      throw e;
    }
  }
  resize() {
    const w = Math.max(1, this.canvas.clientWidth),
      h = Math.max(1, this.canvas.clientHeight);
    const factor = [1, 0.86, 0.72, 0.56][this.budget.level] || 1;
    const max = this.settings.quality === 'high' ? (this.touch ? 1470000 : 2950000) : this.touch ? 970000 : 1920000;
    const r = Math.min(devicePixelRatio || 1, 2.25, Math.sqrt(max / (w * h))) * factor;
    this.w = Math.max(1, Math.round(w * r));
    this.h = Math.max(1, Math.round(h * r));
    this.gl.setSize(this.w, this.h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  draw(f) {
    const r = f.cam,
      p = f.pilot,
      c = this.camera;
    if (Math.abs(c.fov - r.fov) > 0.012) {
      c.fov = r.fov;
      c.updateProjectionMatrix();
    }
    c.position.set(r.x, r.y, r.z);
    c.rotation.set(r.pitch, -r.yaw, -r.bank, 'YXZ');
    this.sky.update(f);
    this.portals.update(f);
    const hero = this.runner.group;
    hero.position.set(p.x, p.y, p.z);
    hero.rotation.set(p.pitch, -p.yaw, -p.bank, 'YXZ');
    hero.visible = !p.head;
    if (hero.visible) this.runner.update(f.me, f.time, f.motion);
    this.land.update(f.me.s, f.time, c, this.budget.level);
    this.ghost.update(f);
    this.wake.update(f);
    this.air.update(f, this.budget.level);
    this.gl.render(this.scene, c);
    if (this.shaderError) throw this.shaderError;
  }
  adaptive(ms) {
    if (this.settings.quality === 'high') return;
    if (this.budget.sample(ms)) this.resize();
    return this.budget.unplayable;
  }
  dispose() {
    if (this.fault) this.canvas.removeEventListener('webglcontextlost', this.fault);
    for (const obj of [this.land, this.sky, this.runner, this.portals, this.air, this.ghost, this.wake]) obj?.dispose();
    this.gl?.dispose();
    this.gl?.forceContextLoss();
    this.scene?.clear();
  }
}
