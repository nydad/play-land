// 화면: 렌더러, 장면, 빛(해 그림자가 슝달이를 따라다닌다), 하늘, 코스, 썰매 탄 친구들, 자국, 효과, 후처리, 따라가는 카메라.
import * as THREE from 'three';
import { LOOK } from './look.js';
import { Fx } from './fx.js';
import { RiderView, riderMaterials } from './riders.js';
import { Sky } from './sky.js';
import { Trails } from './trail.js';
import { World } from './world.js';
import { PostFX } from './postfx.js';
import { dotTexture } from './tex.js';

const COLOR_KEYS = ['skyTop', 'skyMid', 'horizon', 'below', 'fog', 'hemiSky', 'hemiGround', 'sun', 'sunDisc', 'mountain', 'mountainFar', 'cap', 'cloud'];
const NUM_KEYS = ['fogNear', 'fogFar', 'hemi', 'sunI', 'stars', 'aurora', 'clouds', 'exposure', 'sparkle'];
const looks = LOOK.map((l) => {
  const o = { sunDir: l.sunDir.slice() };
  for (const k of COLOR_KEYS) o[k] = new THREE.Color(l[k]);
  for (const k of NUM_KEYS) o[k] = l[k];
  return o;
});
const P = [0, 0, 0];
const SH = 46; // 그림자 상자 반폭

export class View {
  constructor(canvas, { noFx = false } = {}) {
    this.canvas = canvas;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.mobile = coarse || Math.min(window.innerWidth, window.innerHeight) < 600;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, this.mobile ? 2 : 2);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.setPixelRatio(this.maxDpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1600);
    this.scene.add(this.camera);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#8899bb', 1);
    this.sun = new THREE.DirectionalLight('#ffffff', 2);
    this.sun.castShadow = true;
    const ss = this.mobile ? 1024 : 2048;
    this.sun.shadow.mapSize.set(ss, ss);
    const sc = this.sun.shadow.camera;
    sc.left = -SH; sc.right = SH; sc.top = SH; sc.bottom = -SH; sc.near = 1; sc.far = 260;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.radius = 3;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog('#ffffff', 100, 450);
    this.sky = new Sky(this.scene);
    this.world = new World(this.scene);
    this.trails = new Trails(this.scene, this.world.mat.trail);
    this.fx = new Fx(this.scene, this.camera);
    this.riderMats = riderMaterials();
    this.views = new Map();
    this.look = { sunDir: [0, 1, 0] };
    for (const k of COLOR_KEYS) this.look[k] = new THREE.Color();
    for (const k of NUM_KEYS) this.look[k] = 0;
    this.lookTheme = -1;
    this.envTheme = -1;
    this.cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), init: false, y: 0, fov: 60, shake: 0, h: 0, orbit: 0 };
    this.avalanche = this.makeAvalanche();
    this.post = null;
    if (!noFx) {
      const ext = this.renderer.extensions;
      const floatTargets = ext.has('EXT_color_buffer_float');
      try {
        if (!floatTargets && !ext.has('EXT_color_buffer_half_float')) throw new Error('no float targets');
        this.post = new PostFX(this.renderer, this.scene, this.camera, { mobile: this.mobile, floatTargets });
      } catch (e) {
        console.warn('후처리 없이 그립니다', e);
        this.post = null;
      }
    }
    if (!this.post) this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.perf = { t: 0, slow: 0, n: 0, steps: 0 };
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(this.maxDpr, window.devicePixelRatio || 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // 세로 화면에서도 길 폭이 다 보이게 가로 시야를 지킨다
    const hFov = 70 * (Math.PI / 180);
    const vFov = 2 * Math.atan(Math.tan(hFov / 2) / this.camera.aspect) * (180 / Math.PI);
    this.baseFov = Math.max(52, Math.min(80, vFov));
    this.camera.updateProjectionMatrix();
    if (this.post) this.post.setSize(w, h);
    this.fx.setScale((h * dpr) / 2 / Math.tan((this.baseFov * Math.PI) / 360), h * dpr);
  }

  // 새 판: 코스 + 탈 사람들(race.riders). sled: 슝달이 썰매
  setRace(course, riders, { sled = 'belly', theme = null } = {}) {
    this.course = course;
    this.world.setCourse(course, theme ?? course.theme[0]);
    for (const v of this.views.values()) v.dispose(this.scene);
    this.views.clear();
    for (const rd of riders) {
      const info = rd.info || { kind: 'otter' };
      const v = new RiderView(this.scene, this.riderMats, info.kind, info.kind === 'otter' ? sled : null, info.kind === 'otter' ? null : info.sled);
      this.views.set(rd, v);
    }
    this.riders = riders;
    this.trails.reset();
    this.cam.init = false;
    this.lookTheme = -1;
    this.player = riders[0];
  }
  setSled(id) {
    const v = this.views.get(this.player);
    if (v && v.sledId !== id) v.setSled(id);
  }
  viewOf(rd) { return this.views.get(rd); }
  shake(k) { this.cam.shake = Math.max(this.cam.shake, k); }

  blendLook(theme, dt) {
    const target = looks[theme];
    const k = this.lookTheme === -1 ? 1 : Math.min(1, dt * 0.8);
    this.lookTheme = theme;
    for (const key of COLOR_KEYS) this.look[key].lerp(target[key], k);
    for (const key of NUM_KEYS) this.look[key] += (target[key] - this.look[key]) * k;
    for (let i = 0; i < 3; i++) this.look.sunDir[i] += (target.sunDir[i] - this.look.sunDir[i]) * k;
    const L = this.look;
    this.scene.fog.color.copy(L.fog);
    this.scene.fog.near = L.fogNear;
    this.scene.fog.far = L.fogFar;
    this.hemi.color.copy(L.hemiSky);
    this.hemi.groundColor.copy(L.hemiGround);
    this.hemi.intensity = L.hemi;
    this.sun.color.copy(L.sun);
    this.sun.intensity = L.sunI;
    this.renderer.toneMappingExposure = L.exposure;
    World.sparkle.value = L.sparkle;
    this.sky.apply(L);
    // 반사 하늘빛: 세계가 바뀔 때 한 번
    if (this.envTheme !== theme && (k === 1 || Math.abs(L.hemi - target.hemi) < 0.01)) {
      this.envTheme = theme;
      if (this.envRT) this.envRT.dispose();
      this.envRT = this.sky.envMap(this.renderer);
      this.scene.environment = this.envRT.texture;
      this.scene.environmentIntensity = theme === 3 ? 0.3 : 0.45;
    }
  }

  // 끝없는 비탈의 눈사태: 길을 가로지르는 하얀 눈구름 벽
  makeAvalanche() {
    const n = 180;
    const pos = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTexture(), size: 7, color: '#f4f8ff', transparent: true, opacity: 0.95, depthWrite: false }));
    m.frustumCulled = false;
    m.visible = false;
    this.scene.add(m);
    this.avSeeds = Array.from({ length: n }, (_, k) => [Math.random(), Math.random(), Math.random(), k]);
    return m;
  }
  updateAvalanche(av, t) {
    const m = this.avalanche;
    m.visible = !!av;
    if (!av) return;
    const c = this.course;
    const pos = m.geometry.attributes.position;
    for (const [a, b, d, k] of this.avSeeds) {
      const W = c.halfWidth(Math.max(0, av.s)) + 6;
      const u = (a * 2 - 1) * W;
      const s = av.s - b * 9 + Math.sin(t * 3 + k) * 0.8;
      const y = c.terrain(Math.max(0, s), u) + d * 7 * (1 - b * 0.5) + Math.abs(Math.sin(t * 2 + k * 1.7)) * 1.2;
      c.toWorld(Math.max(0, s), u, y, P);
      pos.setXYZ(k, P[0], P[1], P[2]);
    }
    pos.needsUpdate = true;
  }

  // 따라가는 카메라. mode: 'ride' | 'title' | 'count' | 'finish'
  updateCamera(dt, mode, t) {
    const c = this.course;
    const cam = this.cam;
    const rd = this.player;
    const hv = this.views.get(rd);
    const s = rd.s;
    const h = c.headingAt(Math.min(c.length, s + 10)) * 0.65 + c.headingAt(s) * 0.35;
    cam.h = cam.init ? cam.h + (h - cam.h) * Math.min(1, dt * 3) : h;
    const fx = Math.sin(cam.h), fz = -Math.cos(cam.h), rx = Math.cos(cam.h), rz = Math.sin(cam.h);
    const p = hv.pos;
    if (mode === 'title') {
      // 시작 화면: 슝달이 앞쪽에서 비스듬히 천천히 돈다
      cam.orbit += dt * 0.12;
      const a = Math.sin(cam.orbit) * 0.6 + 0.35;
      const want = new THREE.Vector3(p.x + (fx * Math.cos(a) + rx * Math.sin(a)) * 5.4, p.y + 2.1, p.z + (fz * Math.cos(a) + rz * Math.sin(a)) * 5.4);
      cam.pos.lerp(want, cam.init ? Math.min(1, dt * 2) : 1);
      cam.look.set(p.x + fx * 0.5, p.y + 0.9, p.z + fz * 0.5);
      cam.init = true;
      this.camera.position.copy(cam.pos);
      this.camera.lookAt(cam.look);
      this.camera.fov = this.baseFov - 4;
      this.camera.updateProjectionMatrix();
      cam.y = rd.y;
      return;
    }
    const speed = Math.max(0, rd.v - c.base);
    // 높이 뒤에서 내려다본다(앞길이 넓게 보이게)
    let back = 6.8 + Math.min(1.8, speed * 0.1), up = 6.0 + Math.min(1, speed * 0.05);
    const ahead = 7;
    if (rd.air) { back += Math.min(2.5, rd.airT * 2); up += Math.min(1.8, rd.airT * 1.5); }
    if (mode === 'count') { back = 6.4; up = 5.4; }
    if (rd.state === 'done') { back += 2; up += 1.4; }
    // 높이는 땅을 따라가되 점프할 때는 천천히(멀미 안 나게)
    const g = c.groundAt(s, rd.u);
    const baseY = rd.air ? Math.max(g, rd.y - 3) : rd.y;
    if (rd.state === 'fall') cam.y += (Math.max(rd.y, c.elevAt(s) - 4) - cam.y) * Math.min(1, dt * 2);
    else cam.y = cam.init ? cam.y + (baseY - cam.y) * Math.min(1, dt * (rd.air ? 2.5 : 8)) : baseY;
    const uc = rd.u * 0.2;
    const want = new THREE.Vector3(p.x - fx * back - rx * uc, cam.y + up, p.z - fz * back - rz * uc);
    // 앞이 내리막이면 앞쪽 땅을 보게
    const gAhead = c.elevAt(Math.min(c.length, s + ahead));
    const lookY = cam.y - 1.2 + Math.max(-4, (gAhead - c.elevAt(s)) * 0.35) + (rd.air ? (rd.y - cam.y) * 0.4 : 0);
    const lookAt = new THREE.Vector3(p.x + fx * ahead - rx * uc * 0.4, lookY, p.z + fz * ahead - rz * uc * 0.4);
    if (!cam.init) { cam.pos.copy(want); cam.look.copy(lookAt); cam.init = true; }
    cam.pos.lerp(want, Math.min(1, dt * 6));
    cam.look.lerp(lookAt, Math.min(1, dt * 8));
    cam.shake = Math.max(0, cam.shake - dt * 2.5);
    const sh = cam.shake * cam.shake * 0.4;
    this.camera.position.set(cam.pos.x + (Math.random() - 0.5) * sh, cam.pos.y + (Math.random() - 0.5) * sh, cam.pos.z + (Math.random() - 0.5) * sh);
    this.camera.lookAt(cam.look);
    const fov = this.baseFov + Math.min(9, speed * 0.4) + (rd.boostT > 0 ? 4 : 0);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 3);
    this.camera.fov = cam.fov;
    this.camera.updateProjectionMatrix();
    void t;
  }

  render(dt, { mode = 'ride', t = 0, avalanche = null } = {}) {
    if (!this.course) return;
    const c = this.course;
    const rd = this.player;
    const theme = c.theme[Math.max(0, Math.min(c.n - 1, Math.floor(rd.s)))];
    this.blendLook(theme, dt);
    this.world.clock = rd.t;
    this.world.update(rd.s, dt, t);
    for (const [r, v] of this.views) v.update(dt, r, c, t);
    this.trails.update(c, this.riders);
    this.updateCamera(dt, mode, t);
    this.updateAvalanche(avalanche, t);
    // 해: 슝달이 둘레(그림자 상자가 따라온다, 텍셀 단위로 맞춰 떨림 없이)
    const L = this.look;
    const hv = this.views.get(rd);
    const center = hv.pos.clone();
    const f = this.camera.getWorldDirection(new THREE.Vector3());
    center.addScaledVector(f.setY(0).normalize(), SH * 0.55);
    const texel = (2 * SH) / this.sun.shadow.mapSize.x;
    center.x = Math.round(center.x / texel) * texel;
    center.z = Math.round(center.z / texel) * texel;
    const sd = new THREE.Vector3(L.sunDir[0], L.sunDir[1], L.sunDir[2]).normalize();
    this.sun.position.copy(center).addScaledVector(sd, 120);
    this.sun.target.position.copy(center);
    this.sky.update(dt, this.camera);
    const views = [];
    for (const [r, v] of this.views) views.push([v, r]);
    this.fx.update(dt, views, mode === 'ride' ? rd : null, this);
    if (this.post) this.post.render(dt);
    else this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
  }

  // 느린 기기: 2초 넘게 버거우면 후처리 → 해상도 순으로 한 단계씩 낮춘다
  adapt(dt) {
    if (dt <= 0 || dt > 0.25) return;
    const p = this.perf;
    p.slow = dt > 1 / 45 ? p.slow + dt : Math.max(0, p.slow - dt * 0.5);
    if (p.slow < 2) return;
    p.slow = 0;
    if (this.post && this.post.level < 3) this.post.degrade();
    else if (this.maxDpr > 1) {
      this.maxDpr = Math.max(1, this.maxDpr - 0.35);
      this.resize();
    } else if (this.sun.castShadow && this.sun.shadow.mapSize.x > 1024) {
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  // 세계 좌표 → 화면(px). 뒤에 있으면 null
  screenOf(v3) {
    const p = v3.clone().project(this.camera);
    if (p.z > 1) return null;
    return { x: (p.x * 0.5 + 0.5) * window.innerWidth, y: (-p.y * 0.5 + 0.5) * window.innerHeight };
  }
}
