import * as THREE from 'three';
import { setupLighting } from './lighting.js';
import { PostFX } from './postfx.js';
import { planQuality } from './tiers.js';

// Automatic graphics remember their rung for a device class (a phone or a desktop) between sessions, so a slow phone
// does not spend its first ten seconds finding the rung it settled on last time. A week-old note is not trusted.
const TIER_KEY = 'acorn-guard-tier-3-';
const TIER_TTL = 7 * 864e5;
function savedRung(key) {
  try {
    const note = JSON.parse(localStorage.getItem(key));
    if (Number.isInteger(note?.rung) && Date.now() - note.at < TIER_TTL) return note.rung;
  } catch { /* Storage is optional in embedded/private sessions. */ }
  return null;
}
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
    this.scene.background = new THREE.Color('#d9a47c');
    this.scene.fog = new THREE.FogExp2('#d8a888', 0.0030);
    this.lights = setupLighting(this.scene, this.renderer);
    this.camera = camera;
    this.sceneryUniforms = sceneryUniforms;
    this.hdr = this.renderer.extensions.has('EXT_color_buffer_float');
    this.noFx = options.noFx;
    this.post = null;
    this.qualityKey = TIER_KEY + (this.mobile ? 'mobile' : 'desktop');
    this.hz = 60;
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
    const floatTargets = this.hdr && !cheap;
    if (!this.noFx && (!this.post || this.post.floatTargets !== floatTargets || this.cheapAA !== cheap)) {
      this.post?.dispose();
      this.cheapAA = cheap;
      this.post = new PostFX(this.renderer, this.scene, this.camera, {
        mobile: this.mobile, floatTargets, cheapAA: cheap, sceneryUniforms: this.sceneryUniforms,
      });
    }
    this.floor = cheap || !floatTargets ? 2 : 0;
    this.quality = quality;
    const saved = savedRung(this.qualityKey), memory = navigator.deviceMemory, cores = navigator.hardwareConcurrency;
    // A phone picks its light rung before the first frame; the governor then moves it with the frames it measures.
    const plan = planQuality({ quality, mobile: this.mobile, saved, floor: this.floor,
      lowEnd: (memory > 0 && memory <= 4) || (cores > 0 && cores <= 4) });
    this.gov = plan.governor;
    this.apply(plan.level, plan.hz);
  }
  apply(level, hz = 60) {
    this.level = level;
    this.hz = hz;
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
    if (level >= 4) cap = 1;
    else if (this.quality === 'auto' && level >= 2) cap = Math.min(cap, 1.5);
    // 3.6.0: the HUD's 777 show drops its fewest coins on the crowded rung too (ui/luck.js makeSlot reads .ag-crowded); set only when it changes.
    const crowded = level === 6;
    if (crowded !== this.crowded) globalThis.document?.documentElement?.classList.toggle('ag-crowded', crowded);
    this.crowded = crowded;
    // A phone that presents at 30 Hz, or the low setting, also drops the HUD's decorative loops (style.css .ag-lean):
    // each is a style recalculation and a repaint every frame.
    const lean = this.quality === 'low' || (this.quality === 'auto' && this.mobile && hz < 60);
    if (lean !== this.lean) {
      this.lean = lean;
      globalThis.document?.documentElement?.classList.toggle('ag-lean', lean);
    }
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
  // dt: seconds since the last presentation (at least one nominal interval). The governor (tiers.js) decides.
  watchPerf(dt) {
    if (!this.gov || dt <= 0 || document.hidden) return;
    if (!this.gov.sample(dt)) return;
    this.apply(this.gov.level, this.gov.hz);
    try { localStorage.setItem(this.qualityKey, JSON.stringify({ rung: this.gov.rung, at: Date.now() })); } catch {}
  }
  // 5.0.0: where the key light stands on this board (view/v5-faces.js sun), or back where every other board has it.
  aimSun(from = null, dark = 1) {
    const { sun, sunOffset, sunHome } = this.lights;
    if (from) sunOffset.set(...from); else sunOffset.copy(sunHome);
    sun.position.copy(sunOffset).multiplyScalar(2.8);
    sun.shadow.intensity = dark;
    sun.updateMatrixWorld();
    sun.shadow.updateMatrices(sun);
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
    if (this.post) this.post.render(dt);
    else this.renderer.render(this.scene, this.camera);
    if (this.stats) {
      const { calls, triangles } = this.renderer.info.render;
      this.stats.textContent = `그리기 ${calls} · 삼각형 ${triangles.toLocaleString()}`;
    }
  }
  // The glyph quads of damage numbers and star labels: one draw into the finished frame, no clear, no depth.
  drawOverlay(scene, camera) {
    const r = this.renderer, clear = r.autoClear;
    r.autoClear = false;
    r.setRenderTarget(null);
    r.render(scene, camera);
    r.autoClear = clear;
  }
  dispose() {
    globalThis.document?.documentElement?.classList.remove('ag-lean', 'ag-crowded');
    this.stats?.remove();
    this.post?.dispose();
    this.lights.sun.shadow.dispose();
    this.lights.env?.dispose();
    this.renderer.dispose();
    this.scene.clear();
  }
}
