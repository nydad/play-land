// 밤하늘의 불꽃놀이. 꼬리를 끌며 솟았다가 하늘에서 터진다: 둥근 것·고리·별·하트·참치.
// 불꽃 열여섯 발을 점 사천 개로 미리 깔아 두고 터질 자리·때·색만 바꿔 쓴다(그리기 한 번, 움직임은 전부 셰이더).
//   new SkyFire(scene) · launch({ x, y, z, from, kind, a, b, size, rise }) · update(dt, renderer) · light(방금 터진 빛) · clear()
import * as THREE from 'three';
import { aside } from '../fx.js';

export const FIRE = { ball: 0, ring: 1, star: 2, heart: 3, tuna: 4 };
const SHELLS = 16;
const RAYS = 84;
// 불티 하나가 세 점이다: 머리와 두 꼬리
const TAIL = 3;
const LIFE = 2.6;

const VS = /* glsl */ `
attribute vec3 aBall;
attribute vec4 aShapeA; // 별 xy, 하트 xy
attribute vec4 aShapeB; // 참치 xy, 발 번호, 꼬리 차례
attribute vec3 aRnd;
uniform float uTime;
uniform float uRes;
uniform vec4 uAt[${SHELLS}];   // 터지는 자리, 쏜 때
uniform vec4 uFrom[${SHELLS}]; // 쏘는 자리, 크기
uniform vec4 uA[${SHELLS}];    // 색, 모양
uniform vec4 uB[${SHELLS}];    // 끝 색, 솟는 시간
varying vec4 vC;
void main() {
  int i = int(aShapeB.z);
  float lag = aShapeB.w;
  vec4 at = uAt[i];
  float rise = uB[i].w;
  float age = uTime - at.w;
  float size = uFrom[i].w;
  vec3 p = at.xyz;
  float s = 0.0;
  vC = vec4(0.0);
  if (age > 0.0 && age < rise) {
    // 솟는 꼬리: 점의 셋에 하나만 쓴다
    float u = age / rise - aRnd.y * 0.22;
    if (aRnd.x < 0.34 && u > 0.0) {
      float k = 1.0 - (1.0 - u) * (1.0 - u);
      p = mix(uFrom[i].xyz, at.xyz, k);
      p.xz += (aRnd.yz - 0.5) * 0.35 * aRnd.y;
      s = 0.8 * (1.0 - aRnd.y * 0.75);
      vC = vec4(mix(vec3(1.0, 0.93, 0.7), vec3(1.0, 0.5, 0.18), aRnd.y), 0.9 - aRnd.y * 0.7);
    }
  } else if (age >= rise && age < rise + ${LIFE.toFixed(1)}) {
    float life = ${LIFE.toFixed(1)} * (0.72 + 0.28 * aRnd.x);
    float t = max(0.0, age - rise - lag * 0.045 * (1.0 + age - rise));
    float r = 1.0 - exp(-3.1 * t);
    int kind = int(uA[i].w);
    vec3 d;
    vec2 f = vec2(1.0);
    if (kind == 0) d = aBall * (0.72 + 0.28 * aRnd.y);
    else {
      f = kind == 1 ? normalize(aBall.xy + 1e-4) : kind == 2 ? aShapeA.xy : kind == 3 ? aShapeA.zw : aShapeB.xy;
      // 모양은 보는 쪽을 향해 편다. 고리만 조금 눕힌다
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 up = kind == 1 ? normalize(vec3(-right.z * 0.75, 0.66, right.x * 0.75)) : vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      d = (right * f.x + up * f.y) * (kind == 1 ? 1.0 : 0.94 + 0.06 * aRnd.y);
    }
    p += d * size * r;
    p.y -= t * t * 0.42;
    float k = clamp((age - rise) / life, 0.0, 1.0);
    // 끝에는 한 알씩 깜빡이며 사그라든다
    float blink = mix(1.0, step(0.42, fract(aRnd.z * 9.0 + uTime * 7.0)), smoothstep(0.5, 0.75, k));
    float fade = (1.0 - smoothstep(0.62, 1.0, k)) * blink * (1.0 - lag * 0.3);
    vec3 c = mix(uA[i].rgb, uB[i].rgb, smoothstep(0.25, 0.7, k));
    if ((kind == 2 || kind == 3) && length(f) < 0.56) c = uB[i].rgb;
    c = mix(vec3(1.0, 0.98, 0.92), c, smoothstep(0.0, 0.2, age - rise));
    s = (0.95 - lag * 0.2) * (0.6 + 0.4 * smoothstep(0.0, 0.18, age - rise)) * (1.0 - 0.45 * k);
    vC = vec4(c, fade);
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = s > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = max(1.6, s * uRes * projectionMatrix[1][1] / max(0.1, -mv.z));
}`;
const FS = /* glsl */ `
varying vec4 vC;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float g = max(0.0, 1.0 - d);
  float core = smoothstep(0.42, 0.18, d);
  gl_FragColor = vec4((vC.rgb * (g * g * 1.1 + core * 1.5) + core * 0.35) * vC.a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// 모양의 테두리를 고르게 나눈 점들. 크기는 반지름 1 안팎
function along(points, n) {
  const seg = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const len = seg.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, k) => {
    let s = (k / n) * len;
    let i = 0;
    while (i < seg.length - 1 && s > seg[i]) s -= seg[i++];
    const u = s / seg[i];
    return [points[i][0] + (points[i + 1][0] - points[i][0]) * u, points[i][1] + (points[i + 1][1] - points[i][1]) * u];
  });
}
const turn = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i / n) * Math.PI * 2, i));
const STAR = turn(10, (a, i) => [Math.sin(a) * (i % 2 ? 0.46 : 1.05), Math.cos(a) * (i % 2 ? 0.46 : 1.05)]);
const HEART = turn(40, (a) => [0.95 * Math.sin(a) ** 3, (0.82 * Math.cos(a) - 0.34 * Math.cos(2 * a) - 0.13 * Math.cos(3 * a) - 0.05 * Math.cos(4 * a)) * 0.95 + 0.08]);
// 참치: 도톰한 몸과 초승달 꼬리, 등지느러미
const TUNA = [[1.15, 0], [0.85, 0.24], [0.45, 0.4], [0.2, 0.44], [0.0, 0.72], [-0.12, 0.4], [-0.5, 0.22], [-0.82, 0.07], [-1.2, 0.55], [-1.06, 0], [-1.2, -0.55], [-0.82, -0.07], [-0.5, -0.22], [-0.1, -0.38], [0.1, -0.62], [0.24, -0.4], [0.6, -0.32], [0.9, -0.18], [1.15, 0]];

export class SkyFire {
  constructor(scene) {
    let seed = 0x5eed51;
    const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const n = SHELLS * RAYS * TAIL;
    const ball = new Float32Array(n * 3);
    const A = new Float32Array(n * 4);
    const B = new Float32Array(n * 4);
    const R = new Float32Array(n * 3);
    const star = along(STAR, RAYS);
    const heart = along(HEART, RAYS);
    const tuna = along(TUNA, RAYS - 1);
    tuna.push([0.72, 0.1]); // 눈
    // 별과 하트는 셋에 하나를 안쪽에 겹쳐 두 겹으로 핀다(안쪽은 끝 색)
    const inner = (p, i) => (i % 3 ? p : [p[0] * 0.5, p[1] * 0.5]);
    let k = 0;
    for (let s = 0; s < SHELLS; s++) {
      for (let i = 0; i < RAYS; i++) {
        // 공 겉에 고르게(황금각)
        const y = 1 - (2 * (i + 0.5)) / RAYS;
        const q = Math.sqrt(1 - y * y);
        const a = i * 2.39996 + s;
        const r = [rnd(), rnd(), rnd()];
        for (let j = 0; j < TAIL; j++, k++) {
          ball.set([Math.cos(a) * q, y, Math.sin(a) * q], k * 3);
          A.set([...inner(star[i], i), ...inner(heart[i], i)], k * 4);
          B.set([...tuna[i], s, j], k * 4);
          R.set(r, k * 3);
        }
      }
    }
    this.at = Array.from({ length: SHELLS }, () => new THREE.Vector4(0, 0, 0, -99));
    const four = () => Array.from({ length: SHELLS }, () => new THREE.Vector4());
    this.u = { uTime: { value: 0 }, uRes: { value: 400 }, uAt: { value: this.at }, uFrom: { value: four() }, uA: { value: four() }, uB: { value: four() } };
    aside(() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(ball, 3));
      g.setAttribute('aBall', new THREE.BufferAttribute(ball, 3));
      g.setAttribute('aShapeA', new THREE.BufferAttribute(A, 4));
      g.setAttribute('aShapeB', new THREE.BufferAttribute(B, 4));
      g.setAttribute('aRnd', new THREE.BufferAttribute(R, 3));
      this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.mesh.frustumCulled = false;
      this.mesh.renderOrder = 7;
      this.mesh.visible = false;
      scene.add(this.mesh);
    });
    this.next = 0;
    this.t = 0;
    this.end = 0;
    this.light = { k: 0, c: [1, 1, 1], x: 0, z: 0 };
    this.queue = [];
  }

  // 한 발. from에서 솟아 (x, y, z)에서 터진다. onBurst: 터지는 순간(소리)
  launch({ x, y, z, from, kind = FIRE.ball, a = '#ffd34d', b = '#ff6a5e', size = 6, rise = 0.9, onBurst = null }) {
    const i = this.next;
    this.next = (i + 1) % SHELLS;
    const U = this.u;
    const ca = new THREE.Color(a);
    const cb = new THREE.Color(b);
    this.at[i].set(x, y, z, this.t);
    U.uFrom.value[i].set(...from, size);
    U.uA.value[i].set(ca.r, ca.g, ca.b, kind);
    U.uB.value[i].set(cb.r, cb.g, cb.b, rise);
    this.end = Math.max(this.end, this.t + rise + LIFE);
    this.queue.push({ t: this.t + rise, x, z, c: [ca.r, ca.g, ca.b], onBurst });
    this.mesh.visible = true;
  }

  update(dt, renderer) {
    if (!this.mesh.visible) return;
    this.t += dt;
    this.u.uTime.value = this.t;
    this.u.uRes.value = renderer.domElement.height / 2;
    const L = this.light;
    L.k *= Math.exp(-dt * 3.4);
    this.queue = this.queue.filter((q) => {
      if (q.t > this.t) return true;
      L.k = 1;
      L.c = q.c;
      L.x = q.x;
      L.z = q.z;
      if (q.onBurst) q.onBurst();
      return false;
    });
    if (this.t > this.end) this.clear();
  }

  clear() {
    this.mesh.visible = false;
    this.queue.length = 0;
    this.light.k = 0;
    for (const p of this.at) p.w = -99;
  }
}
