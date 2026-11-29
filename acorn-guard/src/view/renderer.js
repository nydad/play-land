import * as THREE from 'three';
import { setupLighting } from './lighting.js';
import { PostFX } from './postfx.js';

const HAZE = 0.146; // Fog density times the map's longer side: the far edge of any map is as hazy.
const SHADE_RIM = 24; // Metres of shadow beyond the map's corners, for the treeline around it.

export class Stage {
  // options.bounds: the map's bounds ({ minX, maxX, minZ, maxZ }); the fog and the widest shadow follow them.
  constructor(canvas, camera, options, sceneryUniforms) {
    this.mobile = !!options.mobile;
    this.dpr = options.dpr;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = true;
    // r186 maps the retired PCFSoftShadowMap to PCF, which supports a configurable radius.
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#ffd7ac');
    const b = options.bounds,
      wide = b.maxX - b.minX,
      deep = b.maxZ - b.minZ;
    this.scene.fog = new THREE.FogExp2('#f7ceb4', HAZE / Math.max(wide, deep));
    this.shadeReach = Math.hypot(wide, deep) / 2 + SHADE_RIM;
    this.look = null;
    this.lights = setupLighting(this.scene, this.renderer, { shadowSize: this.mobile ? 1024 : 2048 });
    this.camera = camera;
    this.sceneryUniforms = sceneryUniforms;
    this.hdr = this.renderer.extensions.has('EXT_color_buffer_float');
    this.post = options.noFx ? null : new PostFX(this.renderer, this.scene, camera, {
      mobile: this.mobile,
      floatTargets: this.hdr && options.quality !== 'low',
      sceneryUniforms,
    });
    this.w = canvas.clientWidth || 1;
    this.h = canvas.clientHeight || 1;
    this.level = 0;
    if (new URLSearchParams(location.search).has('stats')) {
      this.renderer.info.autoReset = false;
      this.stats = document.createElement('output');
      this.stats.id = 'view-stats';
      this.stats.setAttribute('aria-live', 'off');
      this.stats.style.cssText = 'position:fixed;bottom:6px;left:6px;z-index:8;pointer-events:none;padding:4px 7px;border-radius:5px;background:#241d2de6;color:white;font:12px monospace';
      canvas.after(this.stats);
    }
    this.setQuality(options.quality || 'auto');
  }
  setQuality(quality) {
    if (this.post && quality !== 'low' && this.hdr && !this.post.floatTargets) {
      this.post.dispose();
      this.post = new PostFX(this.renderer, this.scene, this.camera, {
        mobile: this.mobile, floatTargets: true, sceneryUniforms: this.sceneryUniforms,
      });
    }
    this.floor = this.post?.floatTargets ? 0 : 3;
    this.quality = quality;
    this.samples = 0;
    this.elapsed = 0;
    this.good = 0;
    this.locked = 0;
    this.probe = false;
    this.probeFrom = this.floor;
    this.cap30 = false;
    this.restored = false;
    this.restoreAfter = 20;
    this.apply(quality === 'low' ? 5 : this.floor);
  }
  apply(level) {
    this.level = level;
    const p = this.post;
    if (p) {
      while (p.level < Math.min(3, level)) p.degrade();
      p.restore(Math.max(this.floor, Math.min(3, level)));
    }
    const cap = Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 2);
    this.renderer.setPixelRatio(this.dpr ?? (level === 5 ? Math.min(1, cap * 0.75) : level === 4 ? cap * 0.8 : cap));
    this.resize(this.w, this.h);
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.post?.setSize(w, h);
  }
  watchPerf(dt) {
    if (this.quality !== 'auto' || dt <= 0 || document.hidden) return;
    this.elapsed += dt;
    this.samples++;
    if (dt >= 0.03 && dt <= 0.037) this.locked++;
    if (this.elapsed < 3 || (this.samples < 90 && this.elapsed < 5)) return;
    const mean = this.elapsed / this.samples,
      locked = this.locked / this.samples > 0.88;
    if (locked && this.probe) {
      // Still a steady 30 fps after a cheaper step: a big horde may need AO and bloom off too, so try
      // those before deciding the screen itself is capped at 30 and giving the quality back.
      if (this.level < 3) this.apply(this.level + 1);
      else {
        this.apply(Math.max(this.floor, this.probeFrom));
        this.cap30 = true;
      }
    } else if (mean > 1 / 38 && !(locked && this.cap30)) {
      if (locked && !this.probe) this.probeFrom = this.level;
      this.probe = locked && this.level < 5;
      if (this.level < 5) this.apply(this.level + 1);
      if (this.restored) this.restoreAfter = Math.min(120, this.restoreAfter * 2);
      this.restored = false;
      this.good = 0;
    } else if (mean < 1 / 50) {
      this.good += this.elapsed;
      this.probe = false;
      this.cap30 = false;
      if (this.good >= this.restoreAfter && this.level > this.floor) {
        this.apply(this.level - 1);
        this.good = 0;
        this.restored = true;
      }
    } else {
      this.good = 0;
    }
    if (locked && this.cap30) this.probe = false;
    this.elapsed = 0;
    this.samples = 0;
    this.locked = 0;
  }
  lightAt(point, distance) {
    const { sun, sunOffset } = this.lights;
    const extent = Math.max(18, Math.min(this.shadeReach, distance * 0.7));
    if (Math.abs(extent - sun.shadow.camera.right) > 1) {
      const c = sun.shadow.camera;
      c.left = c.bottom = -extent;
      c.right = c.top = extent;
      c.far = 90 + extent;
      c.updateProjectionMatrix();
    }
    // Quantize the sun's motion to reduce sub-texel shimmer while walking.
    const grid = (2 * extent) / sun.shadow.mapSize.x;
    sun.target.position.set(Math.round(point.x / grid) * grid, 0, Math.round(point.z / grid) * grid);
    sun.position.copy(sun.target.position).addScaledVector(sunOffset, Math.max(1, extent / 34));
  }
  // The light of the stage's season (season.js), eased over a couple of seconds; dt = Infinity snaps.
  season(look, dt) {
    const k = this.look ? 1 - Math.exp(-dt * 1.5) : 1;
    this.look = look;
    const { sun, hemi, sunOffset } = this.lights, scene = this.scene;
    sun.color.lerp(look.sun, k);
    sun.intensity += (look.sunPower - sun.intensity) * k;
    sunOffset.lerp(look.offset, k);
    hemi.color.lerp(look.sky, k);
    hemi.groundColor.lerp(look.soil, k);
    hemi.intensity += (look.skyPower - hemi.intensity) * k;
    scene.environmentIntensity += (look.env - scene.environmentIntensity) * k;
    scene.fog.color.lerp(look.fog, k);
    scene.background.lerp(look.back, k);
    const vignette = this.post?.vignette;
    if (vignette) vignette.darkness += (look.vignette - vignette.darkness) * k;
  }
  render(dt) {
    if (this.stats) this.renderer.info.reset();
    if (this.post) this.post.render(dt);
    else this.renderer.render(this.scene, this.camera);
    if (this.stats) {
      const { calls, triangles } = this.renderer.info.render;
      this.stats.textContent = `그리기 ${calls} · 삼각형 ${triangles.toLocaleString()}`;
    }
  }
  dispose() {
    this.stats?.remove();
    this.post?.dispose();
    this.lights.sun.shadow.dispose();
    this.lights.env?.dispose();
    this.renderer.dispose();
    this.scene.clear();
  }
}
