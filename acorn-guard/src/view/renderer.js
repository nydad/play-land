import * as THREE from 'three';
import { setupLighting } from './lighting.js';
import { PostFX } from './postfx.js';
import { FieldCache } from './field-cache.js';

const LAST_AUTO_TIER = 6;
export class Stage {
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
    this.scene.fog = new THREE.FogExp2('#f7ceb4', 0.0026);
    this.lights = setupLighting(this.scene, this.renderer);
    this.camera = camera;
    this.sceneryUniforms = sceneryUniforms;
    this.hdr = this.renderer.extensions.has('EXT_color_buffer_float');
    this.noFx = options.noFx;
    this.post = null;
    this.frameBins = new Uint16Array(65);
    this.qualityKey = 'acorn-guard-auto-tier-2-' + (this.mobile ? 'mobile' : 'desktop');
    try {
      const saved = Number(sessionStorage.getItem(this.qualityKey));
      if (Number.isInteger(saved) && saved >= 0 && saved <= LAST_AUTO_TIER) this.autoLevel = saved;
    } catch { /* Storage is optional in embedded/private sessions. */ }
    this.lightRay = new THREE.Vector3();
    this.lightCorner = new THREE.Vector3();
    const { sun, sunOffset } = this.lights;
    sun.target.position.set(0, 0, 0);
    sun.position.copy(sunOffset).multiplyScalar(2.8);
    sun.shadow.camera.far = 180;
    sun.updateMatrixWorld();
    sun.target.updateMatrixWorld();
    sun.shadow.updateMatrices(sun);
    this.renderSize = new THREE.Vector2();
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
    const cheap = quality === 'low' || (quality === 'auto' && this.mobile);
    this.mobileEconomy = this.mobile && cheap;
    this.renderer.shadowMap.enabled = !this.mobileEconomy;
    if (this.mobileEconomy && this.post) {
      this.post.dispose();
      this.post = null;
    }
    this.renderer.toneMapping = this.mobileEconomy ? THREE.NeutralToneMapping : THREE.NoToneMapping;
    const floatTargets = this.hdr && !cheap;
    if (!this.mobileEconomy && !this.noFx && (!this.post || this.post.floatTargets !== floatTargets || this.cheapAA !== cheap)) {
      this.post?.dispose();
      this.cheapAA = cheap;
      this.post = new PostFX(this.renderer, this.scene, this.camera, {
        mobile: this.mobile, floatTargets, cheapAA: cheap, sceneryUniforms: this.sceneryUniforms,
      });
    }
    this.floor = cheap || !floatTargets ? 2 : 0;
    this.quality = quality;
    this.samples = this.missed = this.elapsed = this.good = 0;
    this.frameBins.fill(0);
    this.restored = false;
    this.failedRestores = new Uint8Array(LAST_AUTO_TIER+1);
    this.restoreAfter = 20;
    this.apply(quality === 'low' ? 5 : quality === 'auto' ? Math.max(this.floor, this.autoLevel ?? 0) : this.floor);
  }
  apply(level) {
    this.level = level;
    if (this.quality === 'auto' && this.autoLevel !== level) {
      this.autoLevel = level;
      try { sessionStorage.setItem(this.qualityKey, String(level)); } catch {}
    }
    this.economy = this.quality === 'low' || (this.quality === 'auto' && (this.mobile || level >= 2));
    this.post?.setLevel(level);
    const shadow = this.lights.sun.shadow;
    const size = this.economy ? 512 : this.mobile ? 1024 : 2048;
    if (size !== shadow.mapSize.x) {
      shadow.mapSize.set(size, size);
      shadow.map?.dispose();
      shadow.map = null;
      shadow.needsUpdate = true;
    }
    let cap = this.mobile && this.quality === 'auto' ? 1.25 : this.mobile ? 1.5 : 2;
    if (level >= 4 || (this.mobileEconomy && level >= 3)) cap = 1;
    else if (this.quality === 'auto' && level >= 2) cap = Math.min(cap, 1.5);
    this.crowded = level === LAST_AUTO_TIER;
    this.renderer.domElement.ownerDocument.getElementById('ui')?.classList.toggle('ag-lean',this.mobileEconomy && level>=4);
    const dpr = this.dpr ?? Math.min(window.devicePixelRatio || 1, this.crowded ? .85 : cap);
    if (this.renderer.getPixelRatio() !== dpr) this.renderer.setPixelRatio(dpr);
    this.resize(this.w, this.h);
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    const old = this.renderer.getSize(this.renderSize);
    if (old.x !== w || old.y !== h) this.renderer.setSize(w, h, false);
    this.post?.setSize(w, h);
  }
  watchPerf(dt) {
    if (this.quality !== 'auto' || dt <= 0 || document.hidden) return;
    this.frameBins[Math.min(64, Math.round(dt * 1000))]++;
    this.elapsed += dt;
    this.samples++;
    if (dt > 1 / 48) this.missed++;
    if (this.elapsed < 2) return;
    let count = 0, p95 = 0;
    const cutoff = Math.ceil(this.samples * 0.95);
    for (; p95 < 64; p95++) {
      count += this.frameBins[p95];
      if (count >= cutoff) break;
    }
    const miss = this.missed / this.samples;
    if (this.mobileEconomy) {
      // A phone that settles at two display intervals can hold its current art.
      // Remember a downshift through quiet waves and the next chapter.
      if (this.level < LAST_AUTO_TIER && (p95 > 34 || (this.level === this.floor && miss > .08)))
        this.apply(this.level + 1);
    } else if (p95 > 21 || miss > 0.08) {
      if (this.restored) {
        this.failedRestores[this.level]++;
        this.restoreAfter = Math.min(120, this.restoreAfter * 2);
      }
      // Keep the regular low art at 30 Hz. The last rung is for a field
      // still missing the 33 ms budget after shadows, AO and SMAA stepped down.
      if (this.level < 5 || (this.level === 5 && p95 > 35)) this.apply(this.level + 1);
      this.good = 0;
      this.restored = false;
    } else if (p95 <= 18 && miss < 0.02) {
      this.restored = false;
      this.good += this.elapsed;
      if (this.level > this.floor && this.failedRestores[this.level - 1] < 2 && this.good >= this.restoreAfter) {
        this.apply(this.level - 1);
        this.restored = true;
        this.good = 0;
      }
    } else this.good = 0;
    this.samples = this.elapsed = this.missed = 0;
    this.frameBins.fill(0);
  }
  lightAt() {
    const c = this.camera, shadow = this.lights.sun.shadow, sc = shadow.camera;
    // Fit the visible ground and roofs in light space. The projected extent also includes
    // offscreen casters whose shadows reach these receivers.
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    for (let x = -1; x <= 1; x += 2) for (let y = -1; y <= 1; y += 2) {
      const ray = this.lightRay.set(x, y, .5).unproject(c).sub(c.position);
      for (let h = 0; h <= 6; h += 6) {
        const t = Math.max(0, (h - c.position.y) / ray.y);
        const p = this.lightCorner.copy(c.position).addScaledVector(ray, t).applyMatrix4(sc.matrixWorldInverse);
        left = Math.min(left, p.x); right = Math.max(right, p.x);
        bottom = Math.min(bottom, p.y); top = Math.max(top, p.y);
      }
    }
    const w = 2 * Math.ceil((right - left + 3) / 2), h = 2 * Math.ceil((top - bottom + 3) / 2);
    const tx = w / shadow.mapSize.x, ty = h / shadow.mapSize.y;
    left = Math.round(((left + right - w) / 2) / tx) * tx;
    bottom = Math.round(((bottom + top - h) / 2) / ty) * ty;
    if (sc.left !== left || sc.bottom !== bottom || sc.right !== left + w || sc.top !== bottom + h) {
      sc.left = left; sc.right = left + w;
      sc.bottom = bottom; sc.top = bottom + h;
      sc.updateProjectionMatrix();
    }
  }
  async warmup() {
    const r = this.renderer, target = r.getRenderTarget();
    let ready;
    try {
      r.setRenderTarget(this.post?.composer.inputBuffer ?? null);
      ready = r.compileAsync(this.scene, this.camera);
    } finally {
      r.setRenderTarget(target);
    }
    await ready;
    if (this.post && this.quality === 'auto') {
      // Ink has a separate output-color variant when SMAA is bypassed. Warm both under the cover.
      this.post.setLevel(this.level < 3 ? 3 : this.floor);
      this.render(0);
      this.post.setLevel(this.level);
    }
    this.render(0);
  }
  render(dt) {
    // Share a shadow map across frames. At 30 Hz, a 30 Hz refresh alone saves no draws.
    const shadow = this.lights.sun.shadow;
    shadow.autoUpdate = this.level < 5;
    this.shadowAge = (this.shadowAge ?? 0) + dt;
    if (!shadow.autoUpdate && (this.shadowAge >= (this.crowded ? 1/8 : 1/30) || dt === 0)) {
      shadow.needsUpdate = true;
      this.shadowAge = 0;
    }
    if (this.stats) this.renderer.info.reset();
    if (this.cacheField) {
      this.field ??= new FieldCache(this.scene,this.hdr);
      this.field.render(this.renderer,this.scene,this.camera,dt);
    } else if (this.post) this.post.render(dt);
    else this.renderer.render(this.scene, this.camera);
    if (this.stats) {
      const { calls, triangles } = this.renderer.info.render;
      this.stats.textContent = `그리기 ${calls} · 삼각형 ${triangles.toLocaleString()}`;
    }
  }
  dispose() {
    this.stats?.remove();
    this.field?.dispose();
    this.post?.dispose();
    this.lights.sun.shadow.dispose();
    this.lights.env?.dispose();
    this.renderer.dispose();
    this.scene.clear();
  }
}
