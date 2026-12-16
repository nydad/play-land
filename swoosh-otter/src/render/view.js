// 화면: 렌더러, 장면, 따라가는 카메라, 빛과 하늘(세계마다 다른 빛깔을 부드럽게 섞는다), 화질 조절.
import * as THREE from 'three';
import { LOOK } from './look.js';
import { Fx } from './fx.js';
import { Hero } from './hero.js';
import { Sky } from './sky.js';
import { World } from './world.js';

const COLOR_KEYS = ['skyTop', 'skyMid', 'horizon', 'below', 'fog', 'hemiSky', 'hemiGround', 'sun', 'sunDisc', 'mountain', 'cap'];
const NUM_KEYS = ['fogNear', 'fogFar', 'hemi', 'sunI', 'stars', 'aurora'];
const looks = LOOK.map((l) => {
  const o = { sunDir: l.sunDir.slice() };
  for (const k of COLOR_KEYS) o[k] = new THREE.Color(l[k]);
  for (const k of NUM_KEYS) o[k] = l[k];
  return o;
});

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 2.5, powerPreference: 'high-performance' });
    this.maxRatio = dpr;
    this.ratio = dpr;
    this.renderer.setPixelRatio(this.ratio);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1400);
    this.scene.add(this.camera);
    this.hemi = new THREE.HemisphereLight('#ffffff', '#8899bb', 1);
    this.sun = new THREE.DirectionalLight('#ffffff', 1.5);
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.scene.fog = new THREE.Fog('#ffffff', 80, 360);
    this.sky = new Sky(this.scene);
    this.fx = new Fx(this.scene, this.camera);
    this.look = { sunDir: [0, 1, 0] };
    for (const k of COLOR_KEYS) this.look[k] = new THREE.Color();
    for (const k of NUM_KEYS) this.look[k] = 0;
    this.lookTheme = -1;
    this.world = null;
    this.hero = null;
    this.forward = new THREE.Vector3(0, 0, -1);
    this.right = new THREE.Vector3(1, 0, 0);
    this.cam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), init: false, y: 0, fov: 62, shake: 0, h: 0 };
    this.frames = [];
    this.lowTimer = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // 세로 화면에서도 길 폭이 다 보이게 가로 시야를 지킨다
    const hFov = 64 * (Math.PI / 180);
    const vFov = 2 * Math.atan(Math.tan(hFov / 2) / this.camera.aspect) * (180 / Math.PI);
    this.baseFov = Math.max(58, Math.min(84, vFov));
    this.camera.updateProjectionMatrix();
    this.fx.setScale((h * this.ratio) / 2 / Math.tan((this.baseFov * Math.PI) / 360), h * this.ratio);
  }

  // 새 코스(스테이지·끝없는 비탈·시작 화면)
  setCourse(course, { sled = 'belly', theme = null } = {}) {
    if (this.world) this.world.dispose();
    this.world = new World(this.scene, course, { theme });
    if (!this.hero) this.hero = new Hero(this.scene, sled);
    else if (this.hero.sledId !== sled) this.hero.setSled(sled);
    this.course = course;
    this.cam.init = false;
    this.lookTheme = -1;
  }

  setSled(id) { if (this.hero) this.hero.setSled(id); }

  shake(k) { this.cam.shake = Math.max(this.cam.shake, k); }

  blendLook(theme, dt) {
    const target = looks[theme];
    const k = this.lookTheme === -1 ? 1 : Math.min(1, dt * 1.2);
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
    this.renderer.setClearColor(L.horizon);
    this.sky.apply(L);
  }

  // 따라가는 카메라. mode: 'ride' | 'title' | 'result'
  updateCamera(dt, rider, mode) {
    const c = this.course;
    const cam = this.cam;
    const s = rider.s;
    // 앞을 조금 내다본 길 방향(굽은 길에서 미리 돈다)
    const h = c.headingAt(Math.min(c.length, s + 8)) * 0.6 + c.headingAt(s) * 0.4;
    cam.h = cam.init ? cam.h + (h - cam.h) * Math.min(1, dt * 4) : h;
    this.forward.set(Math.sin(cam.h), 0, -Math.cos(cam.h));
    this.right.set(Math.cos(cam.h), 0, Math.sin(cam.h));
    const p = this.hero.pos;
    const speed = Math.max(0, rider.v - c.base);
    let back = 5.7 + Math.min(2, speed * 0.1), up = 3.0 + Math.min(1, speed * 0.05), ahead = 10;
    if (rider.state === 'flying') { back += 3; up += 2.2; }
    if (rider.state === 'done') { back += 1.5; up += 1.2; }
    if (mode === 'title') {
      // 시작 화면: 슝달이 둘레를 천천히 돈다
      const a = performance.now() / 1000 * 0.25;
      const want = new THREE.Vector3(p.x + Math.sin(a) * 4.8, p.y + 1.6, p.z - Math.cos(a) * 4.8 + 1.0);
      cam.pos.lerp(want, cam.init ? Math.min(1, dt * 2) : 1);
      cam.look.set(p.x, p.y + 0.5, p.z);
      cam.init = true;
      this.camera.position.copy(cam.pos);
      this.camera.lookAt(cam.look);
      this.camera.fov = this.baseFov - 6;
      this.camera.updateProjectionMatrix();
      return;
    }
    // 땅 높이를 따라가되 점프할 때는 천천히(멀미 안 나게)
    const g = c.groundAt(s, rider.u) ?? rider.y;
    const baseY = rider.air ? Math.max(g, rider.y - 2.5) : rider.y;
    if (rider.state === 'fall') cam.y += (Math.max(rider.y, c.elevAt(s) - 3) - cam.y) * Math.min(1, dt * 2);
    else cam.y = cam.init ? cam.y + (baseY - cam.y) * Math.min(1, dt * (rider.air ? 3 : 9)) : baseY;
    const uc = rider.u * 0.55;
    const want = new THREE.Vector3(
      p.x - this.forward.x * back - this.right.x * uc * 0.8,
      cam.y + up,
      p.z - this.forward.z * back - this.right.z * uc * 0.8,
    );
    const lookAt = new THREE.Vector3(
      p.x + this.forward.x * ahead - this.right.x * uc * 0.5,
      cam.y + 0.6 + (rider.air ? (rider.y - cam.y) * 0.4 : 0),
      p.z + this.forward.z * ahead - this.right.z * uc * 0.5,
    );
    if (!cam.init) { cam.pos.copy(want); cam.look.copy(lookAt); cam.init = true; }
    cam.pos.lerp(want, Math.min(1, dt * 7));
    cam.look.lerp(lookAt, Math.min(1, dt * 9));
    // 흔들림
    cam.shake = Math.max(0, cam.shake - dt * 2.2);
    const sh = cam.shake * cam.shake * 0.5;
    this.camera.position.set(cam.pos.x + (Math.random() - 0.5) * sh, cam.pos.y + (Math.random() - 0.5) * sh, cam.pos.z + (Math.random() - 0.5) * sh);
    this.camera.lookAt(cam.look);
    // 빠를수록 넓게
    const fov = this.baseFov + Math.min(10, speed * 0.45) + (rider.boostT > 0 ? 3 : 0) + (rider.feverT > 0 ? 3 : 0);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 3);
    this.camera.fov = cam.fov;
    this.camera.updateProjectionMatrix();
  }

  render(dt, rider, mode = 'ride') {
    if (!this.world) return;
    const theme = this.world.themeAt(rider.s);
    this.blendLook(theme, dt);
    this.world.update(dt, rider.s, rider);
    this.hero.update(dt, rider, this.course);
    this.updateCamera(dt, rider, mode);
    this.world.fadeBanners(this.camera.position);
    const L = this.look;
    // 해는 카메라 둘레의 같은 방향에서(그림자 대신 밝기만)
    this.sun.position.set(this.hero.pos.x + L.sunDir[0] * 50, this.hero.pos.y + L.sunDir[1] * 50, this.hero.pos.z + L.sunDir[2] * 50);
    this.sun.target.position.copy(this.hero.pos);
    this.sky.update(dt, this.camera);
    this.fx.update(dt, mode === 'ride' ? this.hero : null, mode === 'ride' ? rider : null, this);
    this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
  }

  // 느린 기기: 2초 동안 45fps 아래면 해상도를 한 단계 낮춘다
  adapt(dt) {
    if (dt <= 0 || dt > 0.25) return;
    this.lowTimer = 1 / dt < 45 ? this.lowTimer + dt : Math.max(0, this.lowTimer - dt * 0.5);
    if (this.lowTimer > 2 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - 0.35);
      this.renderer.setPixelRatio(this.ratio);
      this.resize();
      this.lowTimer = 0;
    }
  }
}
