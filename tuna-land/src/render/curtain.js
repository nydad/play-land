// 은비의 꼬리 뒤로 펼쳐지는 오로라 장막. 꼬리가 지난 자리를 따라 세로로 드리운 빛의 띠 한 장이다(그리기 한 번).
import * as THREE from 'three';
import { aside, sendPrefix } from '../fx.js';

const N = 90;
const TALL = 5.2;
const VS = /* glsl */ `
attribute vec3 aV; // 세로 자리(0 아래 ~ 1 위), 펼친 길이, 나이
varying vec3 vV;
uniform float uTime;
void main() {
  vV = aV;
  vec3 p = position;
  p.x += sin(aV.y * 0.9 + uTime * 1.3) * 0.35 * aV.x;
  p.z += cos(aV.y * 0.7 + uTime * 1.1) * 0.35 * aV.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FS = /* glsl */ `
varying vec3 vV;
uniform float uTime;
uniform float uK;
void main() {
  float y = vV.x;
  float ray = 0.55 + 0.45 * sin(vV.y * 5.3 + sin(vV.y * 1.7 + uTime * 0.8) * 2.0 + uTime * 0.6);
  ray *= 0.7 + 0.3 * sin(vV.y * 13.0 - uTime * 1.1);
  float body = smoothstep(0.0, 0.10, y) * pow(1.0 - y, 1.35);
  vec3 col = mix(vec3(0.20, 1.0, 0.62), vec3(0.62, 0.36, 1.0), smoothstep(0.12, 0.85, y));
  col = mix(col, vec3(0.75, 1.0, 0.9), smoothstep(0.16, 0.02, abs(y - 0.07)) * 0.7);
  float a = body * ray * uK * smoothstep(0.0, 0.35, vV.z) * (1.0 - smoothstep(4.2, 5.6, vV.z));
  gl_FragColor = vec4(col * a * 0.95, 1.0);
}`;

export class Curtain {
  constructor(scene) {
    this.path = [];
    this.len = 0;
    this.mesh = aside(() => {
      const g = new THREE.BufferGeometry();
      for (const k of ['position', 'aV']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage));
      const idx = [];
      for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      g.setIndex(idx);
      const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uTime: { value: 0 }, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      return new THREE.Mesh(g, mat);
    });
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 8;
    scene.add(this.mesh);
  }

  // 꼬리의 지금 자리
  add(x, y, z) {
    const l = this.path[0];
    const d = l ? Math.hypot(x - l.x, z - l.z) : 1;
    if (d < 0.35) return;
    this.len += d;
    this.path.unshift({ x, y, z, s: this.len, t: 0 });
    if (this.path.length > N) this.path.length = N;
  }

  update(dt, t) {
    const P = this.path;
    for (const p of P) p.t += dt;
    while (P.length && P[P.length - 1].t > 5.6) P.pop();
    const n = P.length;
    this.mesh.visible = n > 1;
    if (n < 2) return;
    this.mesh.material.uniforms.uTime.value = t % 1000;
    const { position, aV } = this.mesh.geometry.attributes;
    for (let i = 0; i < n; i++) {
      const p = P[i];
      for (const k of [0, 1]) {
        position.setXYZ(i * 2 + k, p.x, p.y + k * TALL, p.z);
        aV.setXYZ(i * 2 + k, k, p.s, p.t);
      }
    }
    sendPrefix(position, n * 2);
    sendPrefix(aV, n * 2);
    this.mesh.geometry.setDrawRange(0, (n - 1) * 6);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
