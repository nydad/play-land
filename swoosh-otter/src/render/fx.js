// 효과: 점 입자(눈보라, 반짝이, 물보라, 색종이, 부서진 조각)와 빠를 때 스치는 속도선.
import * as THREE from 'three';
import { dotTexture, starTexture } from './tex.js';
import { SURF } from '../sim/constants.js';

const MAX = 900;

const VERT = `
attribute float size;
attribute vec4 rgba;
varying vec4 vC;
uniform float scale;
uniform float maxPx;
void main() {
  vC = rgba;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = -mv.z;
  // 카메라 코앞의 입자는 옅게(화면을 덮지 않게), 크기도 상한
  vC.a *= smoothstep(1.6, 4.5, d);
  gl_PointSize = min(size * scale / max(0.5, d), maxPx);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
uniform sampler2D map;
varying vec4 vC;
void main() {
  vec4 t = texture2D(map, gl_PointCoord);
  gl_FragColor = vec4(vC.rgb, vC.a * t.a);
  if (gl_FragColor.a < 0.01) discard;
}`;

class Pool {
  constructor(scene, tex, blending) {
    this.n = 0;
    this.p = [];
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAX * 3);
    this.size = new Float32Array(MAX);
    this.rgba = new Float32Array(MAX * 4);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('rgba', new THREE.BufferAttribute(this.rgba, 4).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, scale: { value: 400 }, maxPx: { value: 90 } },
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
  }
  add(o) {
    if (this.p.length >= MAX) this.p.shift();
    this.p.push(o);
  }
  update(dt) {
    let k = 0;
    const out = [];
    for (const q of this.p) {
      q.age += dt;
      if (q.age >= q.life) continue;
      q.vy -= q.grav * dt;
      const drag = Math.max(0, 1 - q.drag * dt);
      q.vx *= drag; q.vy *= drag; q.vz *= drag;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (q.floor !== undefined && q.y < q.floor) { q.y = q.floor; q.vy *= -0.3; }
      const t = q.age / q.life;
      this.pos[k * 3] = q.x; this.pos[k * 3 + 1] = q.y; this.pos[k * 3 + 2] = q.z;
      this.size[k] = q.size * (q.grow ? 1 + t * q.grow : 1) * (q.twinkle ? 0.7 + 0.3 * Math.sin(q.age * 30 + q.x) : 1);
      this.rgba[k * 4] = q.r; this.rgba[k * 4 + 1] = q.g; this.rgba[k * 4 + 2] = q.b;
      this.rgba[k * 4 + 3] = q.a * (t < 0.15 && q.fadeIn ? t / 0.15 : 1) * (1 - t * t);
      out.push(q);
      k++;
    }
    this.p = out;
    const g = this.points.geometry;
    g.setDrawRange(0, k);
    g.attributes.position.needsUpdate = true;
    g.attributes.size.needsUpdate = true;
    g.attributes.rgba.needsUpdate = true;
  }
}

const C = new THREE.Color();
const rand = (a, b) => a + Math.random() * (b - a);

export class Fx {
  constructor(scene, camera) {
    this.scene = scene;
    this.soft = new Pool(scene, dotTexture(), THREE.NormalBlending);
    this.shine = new Pool(scene, starTexture(), THREE.AdditiveBlending);
    this.camera = camera;
    this.speed = this.makeSpeedLines();
    camera.add(this.speed);
    this.sprayAcc = 0;
  }

  setScale(px, screenPx = 1600) {
    for (const pool of [this.soft, this.shine]) {
      pool.mat.uniforms.scale.value = px;
      pool.mat.uniforms.maxPx.value = Math.max(24, screenPx * 0.09);
    }
  }

  makeSpeedLines() {
    const n = 46;
    const pos = new Float32Array(n * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.lines = [];
    for (let k = 0; k < n; k++) this.lines.push(this.newLine({}, true));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false }));
    m.frustumCulled = false;
    m.renderOrder = 20;
    return m;
  }
  newLine(l, init = false) {
    const a = Math.random() * Math.PI * 2;
    const r = rand(2.2, 4.5);
    l.x = Math.cos(a) * r * 1.2;
    l.y = Math.sin(a) * r * 0.8;
    l.z = init ? rand(-30, -2) : rand(-34, -26);
    l.len = rand(1.2, 3.2);
    return l;
  }

  // 한 점에서 여러 알갱이
  burst(kind, p, opts = {}) {
    const [x, y, z] = p;
    switch (kind) {
      case 'shell': {
        for (let k = 0; k < 7; k++) this.shine.add({ x, y, z, vx: rand(-3, 3), vy: rand(1, 4), vz: rand(-3, 3), grav: 6, drag: 2, life: rand(0.3, 0.5), age: 0, size: rand(0.25, 0.45), r: 1, g: 0.8, b: 0.35, a: 0.9, twinkle: true });
        break;
      }
      case 'pearl': {
        for (let k = 0; k < 40; k++) {
          C.setHSL(Math.random(), 0.8, 0.8);
          this.shine.add({ x, y, z, vx: rand(-6, 6), vy: rand(-2, 7), vz: rand(-6, 6), grav: 3, drag: 1.5, life: rand(0.7, 1.3), age: 0, size: rand(0.6, 1.3), r: C.r, g: C.g, b: C.b, a: 1, twinkle: true });
        }
        break;
      }
      case 'fish': {
        for (let k = 0; k < 24; k++) {
          C.setHSL(0.55 + Math.random() * 0.15, 0.9, 0.65);
          this.shine.add({ x, y, z, vx: rand(-5, 5), vy: rand(0, 6), vz: rand(-5, 5), grav: 5, drag: 1.2, life: rand(0.5, 0.9), age: 0, size: rand(0.6, 1.1), r: C.r, g: C.g, b: C.b, a: 1, twinkle: true });
        }
        break;
      }
      case 'smash': {
        const c = new THREE.Color(opts.color || '#ffffff');
        for (let k = 0; k < 22; k++) this.soft.add({ x, y: y + rand(0.3, 1.5), z, vx: rand(-6, 6), vy: rand(2, 8), vz: rand(-8, 2), grav: 18, drag: 0.8, life: rand(0.6, 1.0), age: 0, size: rand(0.35, 0.8), r: c.r, g: c.g, b: c.b, a: 1, floor: y });
        for (let k = 0; k < 10; k++) this.soft.add({ x, y: y + 0.6, z, vx: rand(-3, 3), vy: rand(0, 2), vz: rand(-3, 3), grav: 0, drag: 2, life: rand(0.6, 1), age: 0, size: rand(1.4, 2.4), grow: 1, r: 1, g: 1, b: 1, a: 0.7 });
        break;
      }
      case 'splash': {
        for (let k = 0; k < 40; k++) this.soft.add({ x, y, z, vx: rand(-4, 4), vy: rand(4, 10), vz: rand(-4, 4), grav: 22, drag: 0.5, life: rand(0.6, 1.1), age: 0, size: rand(0.3, 0.7), r: 0.55, g: 0.8, b: 1, a: 0.95 });
        for (let k = 0; k < 8; k++) this.soft.add({ x, y, z, vx: rand(-1, 1), vy: 0, vz: rand(-1, 1), grav: 0, drag: 1, life: 1.2, age: 0, size: rand(2, 3), grow: 1.5, r: 0.9, g: 0.97, b: 1, a: 0.8 });
        break;
      }
      case 'land': {
        const n = Math.round(10 + 14 * Math.min(1, opts.k ?? 0.5));
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          this.soft.add({ x, y: y + 0.1, z, vx: Math.cos(a) * rand(2, 5), vy: rand(0.5, 2.5), vz: Math.sin(a) * rand(2, 5), grav: 4, drag: 2.5, life: rand(0.5, 0.8), age: 0, size: rand(0.8, 1.4), grow: 1.2, r: 1, g: 1, b: 1, a: 0.85 });
        }
        break;
      }
      case 'pad': {
        const c = new THREE.Color(opts.gold ? '#ffd23f' : '#ffcf2e');
        for (let k = 0; k < 16; k++) this.shine.add({ x: x + rand(-0.8, 0.8), y: y + rand(0, 0.6), z: z + rand(-0.8, 0.8), vx: rand(-1, 1), vy: rand(1, 4), vz: rand(-1, 1), grav: 2, drag: 1, life: rand(0.4, 0.7), age: 0, size: rand(0.5, 1), r: c.r, g: c.g, b: c.b, a: 1, twinkle: true });
        break;
      }
      case 'confetti': {
        for (let k = 0; k < (opts.n || 120); k++) {
          C.setHSL(Math.random(), 0.85, 0.6);
          this.soft.add({ x: x + rand(-6, 6), y: y + rand(4, 9), z: z + rand(-6, 6), vx: rand(-4, 4), vy: rand(2, 9), vz: rand(-4, 4), grav: 7, drag: 1.6, life: rand(1.8, 3.2), age: 0, size: rand(0.25, 0.45), r: C.r, g: C.g, b: C.b, a: 1 });
        }
        break;
      }
      case 'wall': {
        for (let k = 0; k < 8; k++) this.soft.add({ x, y: y + 0.5, z, vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), grav: 6, drag: 2, life: 0.5, age: 0, size: rand(0.6, 1.1), grow: 1, r: 1, g: 1, b: 1, a: 0.8 });
        break;
      }
      default:
    }
  }

  // 매 틱: 썰매 뒤 눈보라(views: [[RiderView, rider]]), 부스트 불꽃, 속도선
  update(dt, views, player, view) {
    this.soft.update(dt);
    this.shine.update(dt);
    for (const [hv, rd] of views) {
      if (rd.state !== 'ride' || rd.air) continue;
      const near = hv.pos.distanceToSquared(this.camera.position) < 60 * 60;
      if (!near) continue;
      const mine = rd === player;
      const rate = Math.min(mine ? 80 : 30, rd.v * (mine ? 2 : 0.8) + Math.abs(rd.vU) * 4);
      hv.sprayAcc = (hv.sprayAcc || 0) + rate * dt;
      const fwd = hv.fwd, right = hv.right;
      const iceLike = rd.surf === SURF.ICE || rd.surf === SURF.WOOD || rd.surf === SURF.ROOF;
      while (hv.sprayAcc >= 1) {
        hv.sprayAcc -= 1;
        const side = Math.random() < 0.5 ? -1 : 1;
        const bx = hv.pos.x - fwd.x * 0.7 + right.x * side * 0.55, bz = hv.pos.z - fwd.z * 0.7 + right.z * side * 0.55;
        const out = rand(0.8, 2.6) + Math.abs(rd.vU) * 0.2;
        this.soft.add({
          x: bx, y: hv.pos.y + 0.12, z: bz,
          vx: right.x * side * out - fwd.x * rand(0.5, 2.5) + rd.vU * right.x * 0.25,
          vy: rand(0.8, 2.8),
          vz: right.z * side * out - fwd.z * rand(0.5, 2.5) + rd.vU * right.z * 0.25,
          grav: 6, drag: 2.0, life: rand(0.35, 0.6), age: 0, size: rand(0.25, 0.5), grow: 1.4,
          r: iceLike ? 0.86 : 0.98, g: iceLike ? 0.95 : 0.99, b: 1, a: iceLike ? 0.4 : 0.75,
        });
      }
      // 부스트: 뒤로 노란 불꽃
      if (rd.boostT > 0 && mine) {
        for (let k = 0; k < 2; k++) this.shine.add({ x: hv.pos.x - fwd.x * 0.8 + rand(-0.3, 0.3), y: hv.pos.y + rand(0.2, 0.6), z: hv.pos.z - fwd.z * 0.8 + rand(-0.3, 0.3), vx: -fwd.x * 3, vy: rand(0, 1), vz: -fwd.z * 3, grav: 0, drag: 2, life: 0.4, age: 0, size: rand(0.5, 0.9), r: 1, g: 0.8, b: 0.3, a: 0.85 });
      }
    }
    // 속도선: 기준보다 빠를수록 짙게
    const rd = player;
    const fast = rd ? Math.max(0, Math.min(1, (rd.v - rd.c.base - 4) / 12)) + (rd.boostT > 0 ? 0.3 : 0) : 0;
    const op = Math.min(0.5, fast * 0.55);
    const mat = this.speed.material;
    mat.opacity += (op - mat.opacity) * Math.min(1, dt * 6);
    this.speed.visible = mat.opacity > 0.02;
    if (this.speed.visible) {
      const pos = this.speed.geometry.attributes.position;
      const vz = (rd?.v ?? 20) * 1.6;
      this.lines.forEach((l, k) => {
        l.z += vz * dt;
        if (l.z > -1) this.newLine(l);
        pos.setXYZ(k * 2, l.x, l.y, l.z);
        pos.setXYZ(k * 2 + 1, l.x, l.y, l.z - l.len * (0.5 + fast));
      });
      pos.needsUpdate = true;
    }
    void view;
  }
}
