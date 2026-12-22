// 물 위의 효과: 물가 거품 자국 · 뱃길 · 왕관 물보라 · 닫힌 밧줄 고리의 빛 · 하트·꽃종이·얼음 조각.
// 종류마다 풀 하나, 그리기 한 번이다. 움직임은 태어난 때만 적어 두고 셰이더가 셈한다(CPU는 자국과 뱃길의 자리만 옮긴다).
// 비면 스스로 꺼지고, 시각은 update(dt)로만 간다. 색은 바다 셰이더의 색(uniform)을 그대로 함께 써서 하늘이 바뀌면 같이 바뀐다.
// 배(항해)와 상관없이 쓸 수 있다: 캠프의 물보라도 Splashes 하나만 지으면 된다. 모두 quiet()/aside() 안에서 짓는다.
import * as THREE from 'three';
import { CAMERA } from '../config.js';
import { slab, lcg } from '../art/toy.js';
import { sendPrefix } from '../fx.js';
import { seaPattern, seaHeight } from './sea.js';
import { MOOD, MOOD_PARS } from './shade.js';

// 바다 색을 함께 쓴다. sea = game.world.sea. 없으면(바다를 짓지 않은 점검 화면) 맑은 날 색
export function seaColors(sea) {
  const u = sea && sea.mat ? sea.mat.uniforms : null;
  const c = (k, hex) => (u && u[k]) || { value: new THREE.Color(hex) };
  return { uDeep: c('uDeep', '#0b6fb0'), uMid: c('uMid', '#16a4cc'), uShallow: c('uShallow', '#6ff0dc'), uFoam: c('uFoam', '#ffffff'), uPat: { value: seaPattern() }, uMood: { value: MOOD } };
}
const SEA_PARS = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform sampler2D uPat;
#ifndef saturate
#ifndef saturate
#define saturate(a) clamp(a, 0.0, 1.0)
#endif
#endif
${MOOD_PARS}`;
const OUT = `#include <tonemapping_fragment>
  #include <colorspace_fragment>`;
// 색을 알파로 미리 곱해 섞는다: 한 번 그리면서 덮는 거품(알파 1)과 더하는 빛(알파 0)을 같이 낼 수 있다
const PREMULT = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

const _m4 = new THREE.Matrix4();
const inst = (n, size) => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage);
function pooled(geo, mat, cap, order) {
  const m = new THREE.InstancedMesh(geo, mat, cap);
  for (let i = 0; i < cap; i++) m.setMatrixAt(i, _m4);
  m.count = 0;
  m.visible = false;
  m.frustumCulled = false;
  m.renderOrder = order;
  return m;
}
const free = (mesh) => {
  mesh.removeFromParent();
  mesh.geometry.dispose();
  mesh.material.dispose();
  mesh.dispose?.();
};
const slope = (x, z) => [(seaHeight(x + 0.6, z) - seaHeight(x - 0.6, z)) / 1.2, (seaHeight(x, z + 0.6) - seaHeight(x, z - 0.6)) / 1.2];

// ───────────── 물가 자국 ─────────────
// 떠 있는 것이 물에 '박혀' 보이게 하는 것: 둘레 거품, 해 반대쪽 그늘, 얼음의 푸른 밑동, 등불·해파리의 빛 웅덩이.
// slot(kind)으로 자리를 빌려 x·z·rx·rz·rot·k를 옮기면 된다. pop(x, z, size)은 퍼지고 사라지는 거품 고리다.
export const MARK = { foam: 0, ice: 1, glow: 2, ring: 3, jelly: 4 };
const MARK_VS = /* glsl */ `
attribute vec4 iA; // x, y, z, 각
attribute vec4 iB; // rx, rz, 종류, k
attribute vec4 iC; // 나이(0~1), 씨앗, 물 기울기 x, z
attribute vec3 iD; // 색
varying vec2 vP;
varying vec2 vW;
varying vec4 vB;
varying vec4 vC;
varying vec3 vTint;
void main() {
  vP = position.xz * 1.7;
  vec2 q = vP * iB.xy;
  float c = cos(iA.w), s = sin(iA.w);
  q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y);
  vec3 w = vec3(iA.x + q.x, iA.y + 0.02 + dot(q, iC.zw), iA.z + q.y);
  vW = w.xz;
  vB = iB;
  vC = iC;
  vTint = iD;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;
const MARK_FS = /* glsl */ `
uniform float uTime;
varying vec2 vP;
varying vec2 vW;
varying vec4 vB;
varying vec4 vC;
varying vec3 vTint;
${SEA_PARS}
void main() {
  float l = length(vP);
  if (l > 1.69) discard;
  float kind = vB.z, k = vB.w, seed = vC.y;
  vec4 a = texture2D(uPat, vW * 0.19 + uTime * vec2(0.012, -0.009));
  float web = texture2D(uPat, vW * 0.23 + a.rg * 0.06 - uTime * vec2(0.010, 0.006)).a;
  vec3 col = vec3(0.0);
  float al = 0.0;
  if (kind < 1.5) {
    // 그늘: 해 반대쪽으로 조금 밀린다
    vec2 sd = -uMood[5].xz / max(0.3, uMood[5].y) * 0.32;
    vec2 sw = vec2(dot(sd, vec2(1.0, 0.0)), sd.y);
    float sh = (1.0 - smoothstep(0.62, 1.32, length(vP - sw))) * 0.5;
    col = uDeep * 0.42 * sh;
    al = sh;
    if (kind > 0.5) {
      // 물속으로 비치는 얼음 밑동: 가까울수록 밝은 하늘빛
      float d = l + (a.b - 0.5) * 0.5;
      float ice = 1.0 - smoothstep(0.95, 1.5, d);
      vec3 ic = mix(uShallow * 0.9 + 0.03, uFoam, 0.35 * smoothstep(1.3, 0.95, d)) * vec3(0.78, 0.98, 1.08);
      col = mix(col, ic, ice * 0.88);
      al = mix(al, 1.0, ice * 0.88);
    }
    // 둘레에 붙은 거품과 풀어지는 거품 그물, 천천히 퍼지는 잔물결
    float wob = (a.b - 0.5) * 0.42 + 0.05 * sin(uTime * 1.4 + seed * 6.3);
    float gap = texture2D(uPat, vP * 0.21 + seed + uTime * 0.012).b;
    float edge = smoothstep(0.84, 0.93, l) * (1.0 - smoothstep(0.95 + wob * 0.3 + (gap - 0.5) * 0.45, 1.03 + wob * 0.5 + (gap - 0.5) * 0.5, l));
    float lace = smoothstep(0.24, 0.05, web) * smoothstep(0.86, 1.0, l) * (1.0 - smoothstep(1.0, 1.45, l)) * 0.5;
    float q = fract(uTime * 0.32 + seed);
    float rip = (1.0 - smoothstep(0.012, 0.05, abs(l - 1.05 - q * 0.5 + (a.b - 0.5) * 0.24))) * (1.0 - q) * 0.45 * smoothstep(0.46, 0.62, gap);
    float foam = saturate(max(edge, lace) + rip);
    col = mix(col, uFoam, foam * 0.95);
    al = mix(al, 1.0, foam * 0.95);
  } else if (kind < 2.5) {
    // 등불이 물에 떨군 빛: 물결에 잘게 끊긴다
    float g = pow(max(0.0, 1.0 - l / 1.68), 1.7);
    // 낮에는 거의 보이지 않는다(빛나는 재질의 배율이 곧 밤의 깊이)
    col = vTint * g * (0.55 + 0.9 * smoothstep(0.35, 0.8, a.b)) * mix(0.14, 0.85, smoothstep(1.1, 2.4, uMood[0].y));
  } else if (kind < 3.5) {
    // 퍼지는 거품 고리: 두꺼운 띠가 그물로 풀어지며 사라진다
    float t = vC.x;
    float r = 0.35 + 1.15 * (1.0 - pow(1.0 - t, 2.4));
    float w = 0.27 * (1.0 - t) + 0.05;
    float rag = (texture2D(uPat, vP * 0.20 + seed * 3.0).b - 0.5) * (0.35 + 0.5 * t);
    float band = 1.0 - smoothstep(w * 0.7, w, abs(l - r + rag));
    float inner = (1.0 - smoothstep(r * 0.6, r, l)) * (1.0 - smoothstep(0.05, 0.5, t)) * 0.8;
    float keep = smoothstep(1.0 - t * 1.05, 1.12 - t * 1.05, 1.0 - web);
    float foam = saturate(band * mix(1.0, keep, smoothstep(0.15, 0.6, t)) + inner * smoothstep(0.55, 0.2, web)) * (1.0 - smoothstep(0.72, 1.0, t));
    col = uFoam * foam;
    al = foam;
  } else {
    // 해파리: 숨 쉬는 빛 웅덩이와 물속에서 흔들리는 촉수
    float pu = fract(uTime * 0.5 + seed);
    float beat = smoothstep(0.0, 0.22, pu) * (1.0 - smoothstep(0.22, 0.95, pu));
    float g = pow(max(0.0, 1.0 - l / 1.68), 1.6);
    float an = atan(vP.y, vP.x);
    float arms = smoothstep(0.62, 0.95, sin(an * 7.0 + seed * 9.0 + sin(l * 5.0 - uTime * 2.2 + seed * 7.0) * 0.8));
    arms *= smoothstep(0.5, 0.7, l) * (1.0 - smoothstep(0.85 + 0.35 * sin(an * 3.0 + seed * 20.0), 1.45 + 0.2 * sin(an * 2.0 + seed * 9.0), l));
    float ring = (1.0 - smoothstep(0.0, 0.16, abs(l - 0.7 - pu * 0.9))) * (1.0 - pu) * (1.0 - pu) * 0.45;
    col = vTint * (g * (0.65 + 0.75 * beat) + arms * 0.75 + ring);
  }
  vec4 o = vec4(moodFog(col / max(al, 0.001)) * al, al);
  if (al < 0.001) o = vec4(col, 0.0);
  gl_FragColor = o * k;
  ${OUT}
}`;

export class WaterMarks {
  constructor(cap = 40, { sea = null } = {}) {
    const geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.a = { iA: inst(cap, 4), iB: inst(cap, 4), iC: inst(cap, 4), iD: inst(cap, 3) };
    for (const k in this.a) geo.setAttribute(k, this.a[k]);
    this.uTime = { value: 0 };
    const mat = new THREE.ShaderMaterial({ ...PREMULT, vertexShader: MARK_VS, fragmentShader: MARK_FS, uniforms: { ...seaColors(sea), uTime: this.uTime } });
    this.mesh = pooled(geo, mat, cap, 3);
    this.cap = cap;
    this.slots = [];
    this.pops = [];
    this.rand = lcg(77);
  }

  slot(kind = MARK.foam, o = {}) {
    const s = { x: 0, z: 0, rx: 1, rz: 1, rot: 0, k: 0, kind, seed: this.rand(), color: [1, 0.62, 0.26], ...o };
    this.slots.push(s);
    return s;
  }

  drop(s) {
    const i = this.slots.indexOf(s);
    if (i >= 0) this.slots.splice(i, 1);
  }

  pop(x, z, size = 1, dur = 1.5) {
    if (this.pops.length >= 14) this.pops.shift();
    this.pops.push({ x, z, rx: size, rz: size, rot: this.rand() * 6.28, k: 1, kind: MARK.ring, seed: this.rand(), color: [1, 1, 1], age: 0, dur });
  }

  update(dt, t) {
    this.uTime.value = t;
    let w = 0;
    for (const p of this.pops) {
      p.age += dt;
      if (p.age < p.dur) this.pops[w++] = p;
    }
    this.pops.length = w;
    const { iA, iB, iC, iD } = this.a;
    let n = 0;
    const put = (s) => {
      if (n >= this.cap || s.k <= 0.004) return;
      const [gx, gz] = slope(s.x, s.z);
      iA.setXYZW(n, s.x, s.y ?? seaHeight(s.x, s.z), s.z, s.rot);
      iB.setXYZW(n, s.rx, s.rz, s.kind, Math.min(1, s.k));
      iC.setXYZW(n, s.dur ? s.age / s.dur : 0, s.seed, gx, gz);
      iD.setXYZ(n, ...s.color);
      n++;
    };
    for (const s of this.slots) put(s);
    for (const s of this.pops) put(s);
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    for (const k in this.a) sendPrefix(this.a[k], n);
  }

  clear() {
    this.pops.length = 0;
    this.mesh.visible = false;
  }

  dispose() {
    free(this.mesh);
  }
}

// ───────────── 뱃길 ─────────────
// 배가 지난 자리를 따라가는 띠 한 장. 고물에서는 짙은 거품, 멀어질수록 두 갈래로 벌어지며 그물로 풀린다.
const WAKE_N = 54;
const WAKE_LIFE = 2.7;
const WAKE_VS = /* glsl */ `
attribute vec4 aW; // 가로(-1~1), 나이(0~1), 지나온 길이, 세기
varying vec4 vWk;
varying vec2 vPos;
void main() {
  vWk = aW;
  vPos = position.xz;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;
const WAKE_FS = /* glsl */ `
uniform float uTime;
varying vec4 vWk;
varying vec2 vPos;
${SEA_PARS}
void main() {
  float v = abs(vWk.x), a = vWk.y;
  vec4 p = texture2D(uPat, vPos * 0.24 + uTime * vec2(0.01, 0.008));
  vec4 big = texture2D(uPat, vPos * 0.085 + 0.3);
  float web = texture2D(uPat, vPos * 0.30 + p.rg * 0.07).a;
  float n = p.b - 0.5, m = big.b - 0.5;
  // 두 갈래 물마루: 굵었다 가늘었다 끊기고, 바깥으로 술이 난다
  float w = (0.13 + 0.16 * m) * (1.0 - 0.6 * a) * smoothstep(0.0, 0.05, a);
  float arm = smoothstep(w, w * 0.35, abs(v - 0.80 + n * 0.34)) * step(0.004, w);
  // 바깥 뒤로 누운 깃털 같은 토막으로 끊긴다: 이어진 줄 둘이면 찻길처럼 보인다
  float feather = sin(vWk.z * 2.6 + (v - 0.8) * 7.0 + m * 5.0) + 0.75 - a * 2.0;
  arm *= smoothstep(-0.12, 0.12, feather + n * 0.9);
  // 고물 뒤의 들끓는 물: 몽글몽글한 덩이로 끊어지며 가늘어진다
  float mid = smoothstep(0.0, 0.07, 0.44 - v + n * 0.95 + m * 1.1 * smoothstep(0.08, 0.4, a) - a * 1.15);
  // 사이에 남는 거품 그물
  float lace = smoothstep(0.30 - 0.18 * a, 0.08, web) * (1.0 - smoothstep(0.55, 0.92, v)) * (1.0 - smoothstep(0.15, 0.7, a)) * 0.7;
  float f = saturate(max(max(arm, mid), lace));
  f *= (1.0 - smoothstep(0.55, 1.0, a)) * vWk.w;
  // 띠 안쪽 물은 한 톤 밝다: 거품이 섞여 우윳빛이 된 물
  float milk = (1.0 - smoothstep(0.35, 0.95, v + n * 0.4)) * (1.0 - a) * (1.0 - a) * 0.36 * vWk.w;
  float al = f + milk * (1.0 - f);
  vec3 col = mix(uShallow, uFoam, saturate(f / max(al, 0.001)));
  gl_FragColor = vec4(moodFog(col) * al, al);
  ${OUT}
}`;
export class Wake {
  // width: 고물에서의 반너비, back: 가운데에서 고물까지
  constructor({ sea = null, width = 0.4, spread = 1.2, back = 0.95 } = {}) {
    const n = WAKE_N * 2;
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.val = new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('aW', this.val);
    const idx = [];
    for (let i = 0; i < WAKE_N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    geo.setIndex(idx);
    this.uTime = { value: 0 };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...PREMULT, side: THREE.DoubleSide, vertexShader: WAKE_VS, fragmentShader: WAKE_FS, uniforms: { ...seaColors(sea), uTime: this.uTime } }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    this.o = { width, spread, back };
    this.path = []; // 새 것이 앞. { x, z, nx, nz(옆), age, s, w }
    this.len = 0;
  }

  // 배의 자리와 뱃머리 각(h: 앞 = (sin h, cos h)), 빠르기 0~1을 프레임마다 알린다
  follow(x, z, h, speed) {
    const sx = x - Math.sin(h) * this.o.back;
    const sz = z - Math.cos(h) * this.o.back;
    const P = this.path;
    const head = P[1];
    const here = { x: sx, z: sz, nx: Math.cos(h), nz: -Math.sin(h), age: 0, s: this.len, w: Math.min(1, speed * 1.25) };
    if (!head) {
      P.length = 0;
      P.push(here, { ...here });
      return;
    }
    const d = Math.hypot(sx - head.x, sz - head.z);
    // 순간 이동(새 항해)이면 끊고 새로 긋는다
    if (d > 4) {
      P.length = 0;
      return;
    }
    here.s = head.s + d;
    this.len = here.s;
    if (d >= 0.3) {
      P[0] = here;
      P.unshift({ ...here });
      if (P.length > WAKE_N) P.length = WAKE_N;
    } else P[0] = here;
  }

  update(dt, t) {
    this.uTime.value = t;
    const P = this.path;
    let n = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (i > 0) p.age += dt;
      if (p.age > WAKE_LIFE) {
        P.length = i;
        break;
      }
      const wide = this.o.width + this.o.spread * (1 - Math.exp(-p.age * 1.5)) * (0.35 + 0.65 * p.w);
      for (const s of [-1, 1]) {
        const vx = p.x + p.nx * wide * s;
        const vz = p.z + p.nz * wide * s;
        this.pos.setXYZ(n, vx, seaHeight(vx, vz) + 0.03, vz);
        this.val.setXYZW(n, s, p.age / WAKE_LIFE, p.s, p.w);
        n++;
      }
    }
    const show = n > 4 && P.some((p) => p.w > 0.05);
    this.mesh.visible = show;
    if (!show) return;
    this.mesh.geometry.setDrawRange(0, (n / 2 - 1) * 6);
    sendPrefix(this.pos, n);
    sendPrefix(this.val, n);
  }

  clear() {
    this.path.length = 0;
    this.mesh.visible = false;
  }

  dispose() {
    free(this.mesh);
  }
}

// ───────────── 물보라 ─────────────
// 물 왕관 하나와 물방울 여럿이 인스턴스 하나다. 불투명하게 그려 만화 물처럼 잉크 선이 붙고, 사라질 때는 그물로 풀어진다.
const SPLASH_VS = /* glsl */ `
attribute vec4 aU; // 물줄기: 0, 각, 줄(0 밑 ~ 1 끝), 단면 각 / 물방울: 1, 각, 바깥 빠르기, 위 빠르기
attribute vec4 iA; // x, y, z, 크기
attribute vec4 iB; // 태어난 때, 길이(초), 씨앗, 종류(0 왕관, 1 물방울만)
attribute vec3 iC; // 밀린 쪽 x, z, 세기
uniform float uNow;
varying float vRow;
varying float vDrop;
varying vec3 vN;
float h11(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
void main() {
  float age = uNow - iB.x;
  float T = age / iB.y;
  float size = iA.w, seed = iB.z;
  vec3 p = vec3(0.0);
  vN = normal;
  vRow = 1.0;
  vDrop = aU.x;
  if (T >= 0.0 && T < 1.0) {
    if (aU.x < 0.5) {
      if (iB.w < 0.5) {
        float r = aU.z;
        float id = aU.y * 5.3 + seed * 17.0;
        // 줄기마다 키와 때가 조금씩 다르다. 솟는 것은 빠르고 내려앉는 것은 느리다
        float t2 = clamp(T * (1.0 + 0.35 * h11(id)), 0.0, 1.0);
        float hh = sin(pow(t2, 0.55) * 3.14159) * (0.62 + 0.62 * h11(id + 2.0));
        float g = 1.0 - pow(1.0 - min(T * 1.4, 1.0), 2.6);
        float an = aU.y + seed * 6.283 + (h11(id + 5.0) - 0.5) * 0.2;
        vec3 o = vec3(cos(an), 0.0, sin(an)), side = vec3(-sin(an), 0.0, cos(an));
        // 밑동은 이웃과 붙어 물벽이 되고, 끝은 둥근 물방울로 맺힌다
        float lean = 0.10 + 0.55 * T + 0.2 * h11(id + 4.0);
        float rad = 0.34 + 0.56 * g;
        vec3 c = o * (rad + lean * r * r) + vec3(0.0, 1.35 * hh * (r - 0.12 * r * r * T), 0.0);
        float fat = 1.0 - smoothstep(0.55, 1.0, T);
        float wide = mix(rad * SPREAD, 0.085, pow(smoothstep(0.0, 0.85, r), 0.8)) * fat;
        float thin = mix(0.15, 0.08, smoothstep(0.0, 0.5, r)) * fat;
        float bead = 1.0 + 0.35 * smoothstep(0.66, 0.88, r);
        float tip = sqrt(max(0.0, 1.0 - pow(max(r - 0.80, 0.0) / 0.20, 2.0)));
        float ca = cos(aU.w), sa = sin(aU.w);
        p = c + (o * ca * thin + side * sa * wide) * bead * tip;
        vN = normalize(o * ca * wide + side * sa * thin + vec3(0.0, 0.25 * wide + (1.0 - tip) * 0.2, 0.0));
        p *= size;
        vRow = r;
      }
    } else {
      // 물방울은 큰 물보라일수록 느긋하게 난다(중력이 같으니 시간은 크기의 제곱근)
      float id = aU.y * 7.7 + seed * 13.0;
      float an = aU.y + seed * 6.283;
      float st = age / sqrt(max(size, 0.2));
      float sp = aU.z * (0.75 + 0.5 * h11(id)), up = aU.w * (0.75 + 0.5 * h11(id + 3.0));
      vec3 v0 = vec3(cos(an) * sp, up, sin(an) * sp);
      if (iB.w > 0.5) v0 = vec3(cos(an) * sp * 0.45 + iC.x * iC.z, up * 0.72, sin(an) * sp * 0.45 + iC.y * iC.z);
      vec3 q = v0 * st + vec3(0.0, -4.9 * st * st, 0.0);
      vec3 vel = v0 + vec3(0.0, -9.8 * st, 0.0);
      float s = (0.45 + 0.95 * h11(id + 7.0)) * smoothstep(0.0, 0.06, T) * (1.0 - smoothstep(0.7, 1.0, T));
      vec3 dir = normalize(vel);
      float stretch = 1.0 + min(length(vel) * 0.10, 0.9);
      vec3 lp = position * s;
      lp += dir * dot(lp, dir) * (stretch - 1.0);
      if (q.y > -0.12) p = (q + lp) * size + vec3(cos(an), 0.0, sin(an)) * 0.3 * size * (1.0 - iB.w);
      vRow = 0.62 + 0.38 * h11(id + 1.0);
    }
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(p + iA.xyz, 1.0);
  if (p == vec3(0.0)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const SPLASH_FS = /* glsl */ `
varying float vRow;
varying float vDrop;
varying vec3 vN;
${SEA_PARS}
void main() {
  vec3 n = normalize(vN);
  // 그늘은 어두워지지 않고 바다 빛으로 물든다: 흰 물이 회색 종이가 되지 않는다
  float lit = smoothstep(-0.25, 0.55, dot(n, uMood[5].xyz) + 0.35 * n.y);
  float foam = mix(smoothstep(0.02, 0.42, vRow), vRow, vDrop);
  vec3 sea = mix(uShallow, uFoam, 0.25 + 0.2 * vRow);
  vec3 col = mix(sea, uFoam * 1.12, foam * mix(0.45, 1.0, lit));
  gl_FragColor = vec4(moodFog(col), 1.0);
  ${OUT}
}`;
export class Splashes {
  // marks: 거품 고리를 같이 그릴 WaterMarks(없으면 왕관과 물방울만)
  constructor({ sea = null, mobile = false, cap = 22, marks = null } = {}) {
    const jets = mobile ? 8 : 11;
    const drops = mobile ? 9 : 15;
    const ROWS = [0, 0.3, 0.6, 0.8, 0.93, 1];
    const SIDES = 5;
    const r = lcg(5);
    const pos = [];
    const nrm = [];
    const u = [];
    const idx = [];
    // 물줄기마다 닫힌 혀 모양. 자리는 모두 셰이더가 정한다
    for (let i = 0; i < jets; i++) {
      const o = i * ROWS.length * SIDES;
      ROWS.forEach((row, j) => {
        for (let q = 0; q < SIDES; q++) {
          pos.push(0, 0, 0);
          nrm.push(0, 1, 0);
          u.push(0, (i / jets) * Math.PI * 2, row, (q / SIDES) * Math.PI * 2);
          if (j === ROWS.length - 1) continue;
          const a = o + j * SIDES + q;
          const b = o + j * SIDES + ((q + 1) % SIDES);
          idx.push(a, a + SIDES, b, b, a + SIDES, b + SIDES);
        }
      });
    }
    const drop = new THREE.IcosahedronGeometry(0.105, 0);
    for (let d = 0; d < drops; d++) {
      const o = pos.length / 3;
      const an = ((d + r() * 0.7) / drops) * Math.PI * 2;
      const out = 1.0 + r() * 1.5;
      const up = 3.0 + r() * 2.6;
      const P = drop.attributes.position;
      for (let i = 0; i < P.count; i++) {
        pos.push(P.getX(i), P.getY(i), P.getZ(i));
        nrm.push(P.getX(i) / 0.105, P.getY(i) / 0.105, P.getZ(i) / 0.105);
        u.push(1, an, out, up);
        idx.push(o + i);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('aU', new THREE.Float32BufferAttribute(u, 4));
    geo.setIndex(idx);
    this.a = { iA: inst(cap, 4), iB: inst(cap, 4), iC: inst(cap, 3) };
    for (const k in this.a) geo.setAttribute(k, this.a[k]);
    this.uNow = { value: 0 };
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: { SPREAD: (4.6 / jets).toFixed(3) }, vertexShader: SPLASH_VS, fragmentShader: SPLASH_FS, uniforms: { ...seaColors(sea), uNow: this.uNow } });
    this.mesh = pooled(geo, mat, cap, 0);
    this.cap = cap;
    this.marks = marks;
    this.rand = lcg(913);
    this.cursor = 0;
    this.until = 0;
  }

  put(x, y, z, size, dur, kind, dx, dz, power) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.cap;
    this.a.iA.setXYZW(i, x, y, z, size);
    this.a.iB.setXYZW(i, this.uNow.value, dur, this.rand(), kind);
    this.a.iC.setXYZ(i, dx, dz, power);
    this.mesh.count = Math.max(this.mesh.count, i + 1);
    for (const k in this.a) sendPrefix(this.a[k], this.mesh.count);
    this.until = Math.max(this.until, this.uNow.value + dur);
    this.mesh.visible = true;
  }

  // 왕관 물보라. size 1 = 사람 하나가 뛰어든 크기
  splash(x, z, size = 1, y = seaHeight(x, z)) {
    this.put(x, y, z, size, 0.9 * Math.sqrt(Math.max(0.3, size)), 0, 0, 0, 0);
    if (this.marks) this.marks.pop(x, z, size * 1.15, 1.2 + 0.4 * size);
  }

  // 뱃머리에서 튀는 물방울: (dx, dz) 쪽으로 power만큼
  spray(x, z, dx, dz, power = 1, size = 0.5) {
    this.put(x, seaHeight(x, z) + 0.05, z, size, 0.6, 1, dx, dz, power);
  }

  update(dt) {
    if (!this.mesh.visible) return;
    this.uNow.value += dt;
    if (this.uNow.value < this.until) return;
    // 다 사라졌으면 처음 칸부터 다시 쓴다(시각도 0으로: 오래 켜 두어도 정밀도가 줄지 않는다)
    this.mesh.visible = false;
    this.mesh.count = this.cursor = 0;
    this.uNow.value = this.until = 0;
  }

  clear() {
    this.until = 0;
    this.update(0);
  }

  dispose() {
    free(this.mesh);
  }
}

// ───────────── 닫힌 밧줄 고리의 빛 ─────────────
// 고리를 따라 빛의 벽이 솟고, 밝은 점이 한 바퀴 달리고, 안쪽 물이 둥근 지붕처럼 빛난다. 0.9초.
const LOOP_N = 64;
const LOOP_CAP = 3;
const LOOP_DUR = 0.95;
const LOOP_ROWS = 6; // 가운데 · 안쪽 넷 가운데 하나 · 밧줄 · 바깥 번짐 · 벽 밑 · 벽 위
const LOOP_VS = /* glsl */ `
attribute vec4 aL; // 줄, 둘레(0~1), 태어난 때, 크기(반지름)
uniform float uNow;
varying vec4 vL;
void main() {
  vL = aL;
  vL.z = (uNow - aL.z) / ${LOOP_DUR.toFixed(2)};
  float t = vL.z;
  vec3 p = position;
  float up = sin(min(t * 1.25, 1.0) * 3.14159);
  if (aL.x < 1.5) p.y += up * min(aL.w * 0.42, 1.9) * (aL.x < 0.5 ? 1.0 : 0.72);
  if (aL.x > 4.5) p.y += up * (0.9 + 0.12 * aL.w) * (0.8 + 0.2 * sin(aL.y * 75.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  if (t < 0.0 || t > 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
const LOOP_FS = /* glsl */ `
uniform vec3 uColor;
varying vec4 vL;
void main() {
  float row = vL.x, t = vL.z;
  float fade = 1.0 - smoothstep(0.35, 1.0, t);
  // 달리는 빛: 0.45초에 한 바퀴
  float d = abs(fract(vL.y - t * 2.1 + 0.5) - 0.5);
  float run = exp(-d * 26.0) * (1.0 - smoothstep(0.5, 0.8, t));
  float a;
  if (row <= 1.0) a = mix(0.05, 0.26, row) * fade;
  else if (row <= 2.0) a = mix(0.26, 0.95, pow(row - 1.0, 3.0)) * fade;
  else if (row <= 3.0) a = 0.95 * pow(3.0 - row, 2.2) * fade;
  else a = pow(5.0 - row, 1.8) * 0.8 * fade;
  a += run * (row <= 3.0 ? smoothstep(1.4, 2.0, row) * (1.0 - smoothstep(2.0, 3.0, row)) : 5.0 - row) * 1.3;
  gl_FragColor = vec4(mix(uColor, vec3(1.0), run * 0.7 + 0.25 * fade) * a, 0.0);
  ${OUT}
}`;
export class LoopLight {
  constructor() {
    const n = LOOP_CAP * (LOOP_N + 1) * LOOP_ROWS;
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.val = new THREE.BufferAttribute(new Float32Array(n * 4).fill(-9), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('aL', this.val);
    const idx = [];
    for (let c = 0; c < LOOP_CAP; c++) {
      for (let i = 0; i < LOOP_N; i++) {
        const a = (c * (LOOP_N + 1) + i) * LOOP_ROWS;
        const b = a + LOOP_ROWS;
        for (const j of [0, 1, 2, 4]) idx.push(a + j, a + j + 1, b + j, b + j, a + j + 1, b + j + 1);
      }
    }
    geo.setIndex(idx);
    this.uNow = { value: 0 };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...PREMULT, side: THREE.DoubleSide, vertexShader: LOOP_VS, fragmentShader: LOOP_FS, uniforms: { uNow: this.uNow, uColor: { value: new THREE.Color('#ffd76a') } } }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.visible = false;
    this.cursor = 0;
    this.until = 0;
    this.px = new Float32Array(LOOP_N + 1);
    this.pz = new Float32Array(LOOP_N + 1);
  }

  // ring(점들) 또는 ring(x, z, 반지름). 점들: [{x, z}] · [[x, z]] · [x, z, x, z, …](앞에서 n개 점)
  ring(points, b, c) {
    const X = this.px;
    const Z = this.pz;
    if (typeof points === 'number') {
      for (let i = 0; i <= LOOP_N; i++) {
        const a = (i / LOOP_N) * Math.PI * 2;
        X[i] = points + Math.cos(a) * c;
        Z[i] = b + Math.sin(a) * c;
      }
    } else {
      const flat = typeof points[0] === 'number';
      const n = flat ? (b ?? points.length / 2) : points.length;
      if (n < 3) return;
      const at = (i) => (flat ? [points[(i % n) * 2], points[(i % n) * 2 + 1]] : Array.isArray(points[i % n]) ? points[i % n] : [points[i % n].x, points[i % n].z]);
      // 둘레를 같은 길이로 다시 나눈다
      let all = 0;
      for (let i = 0; i < n; i++) all += Math.hypot(at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1]);
      let i = 0;
      let s0 = 0;
      let seg = Math.hypot(at(1)[0] - at(0)[0], at(1)[1] - at(0)[1]);
      for (let j = 0; j <= LOOP_N; j++) {
        const s = (j / LOOP_N) * all;
        while (s > s0 + seg && i < n - 1) {
          s0 += seg;
          i++;
          seg = Math.hypot(at(i + 1)[0] - at(i)[0], at(i + 1)[1] - at(i)[1]);
        }
        const k = seg > 1e-6 ? Math.min(1, (s - s0) / seg) : 0;
        X[j] = at(i)[0] + (at(i + 1)[0] - at(i)[0]) * k;
        Z[j] = at(i)[1] + (at(i + 1)[1] - at(i)[1]) * k;
      }
    }
    let cx = 0;
    let cz = 0;
    for (let i = 0; i < LOOP_N; i++) {
      cx += X[i] / LOOP_N;
      cz += Z[i] / LOOP_N;
    }
    let r = 0;
    for (let i = 0; i < LOOP_N; i++) r += Math.hypot(X[i] - cx, Z[i] - cz) / LOOP_N;
    const o = this.cursor * (LOOP_N + 1) * LOOP_ROWS;
    this.cursor = (this.cursor + 1) % LOOP_CAP;
    const born = this.uNow.value;
    const IN = [0, 0.62, 1, 1, 1, 1];
    const OUT_W = [0, 0, 0, 0.75, 0, 0];
    for (let i = 0; i <= LOOP_N; i++) {
      const dx = X[i] - cx;
      const dz = Z[i] - cz;
      const l = Math.hypot(dx, dz) || 1;
      for (let j = 0; j < LOOP_ROWS; j++) {
        const x = cx + dx * IN[j] + (dx / l) * OUT_W[j];
        const z = cz + dz * IN[j] + (dz / l) * OUT_W[j];
        const v = o + i * LOOP_ROWS + j;
        this.pos.setXYZ(v, x, seaHeight(x, z) + 0.05, z);
        this.val.setXYZW(v, j, i / LOOP_N, born, r);
      }
    }
    this.pos.needsUpdate = this.val.needsUpdate = true;
    this.until = born + LOOP_DUR;
    this.mesh.visible = true;
  }

  update(dt) {
    if (!this.mesh.visible) return;
    this.uNow.value += dt;
    if (this.uNow.value < this.until) return;
    this.mesh.visible = false;
    this.cursor = 0;
    this.uNow.value = this.until = 0;
    this.val.array.fill(-9);
  }

  clear() {
    this.until = 0;
    this.update(0);
  }

  dispose() {
    free(this.mesh);
  }
}

// ───────────── 하트 · 꽃종이 · 얼음 조각 · 별 ─────────────
const KIND = { heart: 0, paper: 1, ice: 2, star: 3 };
const BIT_VS = /* glsl */ `
attribute float aKind;
attribute vec4 iA; // x, y, z, 태어난 때
attribute vec4 iV; // 속도, 수명
attribute vec4 iC; // 색, 종류
attribute vec4 iD; // 크기, 씨앗, 중력, 끌림
uniform float uNow;
varying vec3 vCol;
varying vec3 vN;
varying float vGlow;
mat3 spin(vec3 a, float r) {
  float c = cos(r), s = sin(r), o = 1.0 - c;
  return mat3(c + a.x * a.x * o, a.y * a.x * o + a.z * s, a.z * a.x * o - a.y * s, a.x * a.y * o - a.z * s, c + a.y * a.y * o, a.z * a.y * o + a.x * s, a.x * a.z * o + a.y * s, a.y * a.z * o - a.x * s, c + a.z * a.z * o);
}
void main() {
  float age = uNow - iA.w, T = age / iV.w;
  vCol = iC.rgb;
  vN = normal;
  vGlow = 0.0;
  if (T < 0.0 || T > 1.0 || abs(aKind - iC.w) > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float seed = iD.y, drag = iD.w;
  vec3 p = iA.xyz + iV.xyz * (1.0 - exp(-drag * age)) / drag;
  p.y += -0.5 * iD.z * age * age / (1.0 + drag * age * 0.6);
  float s = iD.x * smoothstep(0.0, 0.10, T) * (1.0 - smoothstep(0.72, 1.0, T));
  mat3 R;
  if (iC.w < 0.5 || iC.w > 2.5) {
    // 하트와 별은 늘 화면을 본다. 하트는 두근거리며 떠오르고 별은 돈다
    float a = ${CAMERA.yaw.toFixed(4)} + sin(age * 3.0 + seed * 20.0) * 0.45;
    R = spin(vec3(0.0, 1.0, 0.0), a) * spin(vec3(1.0, 0.0, 0.0), -0.72);
    if (iC.w > 2.5) R = R * spin(vec3(0.0, 0.0, 1.0), age * 4.0 + seed * 6.0);
    else {
      p.x += sin(age * 2.6 + seed * 15.0) * 0.16 * age;
      s *= 1.0 + 0.16 * sin(age * 11.0) * exp(-age * 1.6) + 0.35 * exp(-age * 9.0) * step(0.02, T);
    }
    vGlow = 0.30;
  } else {
    vec3 ax = normalize(vec3(sin(seed * 60.0), cos(seed * 37.0), sin(seed * 91.0) + 0.01));
    R = spin(ax, age * (5.0 + seed * 7.0) + seed * 20.0);
    if (iC.w < 1.5) p.xz += vec2(sin(age * 3.5 + seed * 30.0), cos(age * 3.1 + seed * 22.0)) * 0.22 * min(age, 1.2);
  }
  vN = R * normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(p + R * position * s, 1.0);
}`;
const BIT_FS = /* glsl */ `
varying vec3 vCol;
varying vec3 vN;
varying float vGlow;
${MOOD_PARS}
void main() {
  vec3 n = normalize(vN);
  float lit = 0.74 + 0.36 * abs(dot(n, uMood[5].xyz)) + 0.14 * n.y + vGlow;
  gl_FragColor = vec4(moodFog(vCol * lit * mix(1.0, uMood[3].z, 0.6)), 1.0);
  ${OUT}
}`;
const HEARTS = ['#ff5f7e', '#ff8aa0', '#ff4766', '#ffb0bd'];
const PAPERS = ['#ff6b5a', '#ffd34d', '#5cc8ff', '#7ee08a', '#ff9ad5', '#fff6e0'];
const SHARDS = ['#e9fbff', '#bdeeff', '#8fd8f5'];
const STARS = ['#ffe27a', '#fff4c8', '#ffc84a'];
export class Bits {
  constructor({ mobile = false, cap = mobile ? 70 : 130 } = {}) {
    const heart = slab([[0, -0.5], [-0.62, -0.02, -0.5, 0.3], [-0.36, 0.62, 0, 0.26], [0.36, 0.62, 0.5, 0.3], [0.62, -0.02, 0, -0.5]], 0.2, 0.08, 4);
    const paper = new THREE.PlaneGeometry(0.62, 1);
    const ice = new THREE.OctahedronGeometry(0.5, 0).scale(0.7, 1.2, 0.55);
    const st = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 ? 0.24 : 0.55;
      st.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    const parts = [heart, paper, ice, slab(st, 0.14, 0, 1)];
    const pos = [];
    const nrm = [];
    const kind = [];
    parts.forEach((g, k) => {
      const f = g.index ? g.toNonIndexed() : g;
      for (let i = 0; i < f.attributes.position.count; i++) {
        pos.push(f.attributes.position.getX(i), f.attributes.position.getY(i), f.attributes.position.getZ(i));
        nrm.push(f.attributes.normal.getX(i), f.attributes.normal.getY(i), f.attributes.normal.getZ(i));
        kind.push(k);
      }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
    this.a = { iA: inst(cap, 4), iV: inst(cap, 4), iC: inst(cap, 4), iD: inst(cap, 4) };
    for (const k in this.a) geo.setAttribute(k, this.a[k]);
    this.uNow = { value: 0 };
    this.mesh = pooled(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: BIT_VS, fragmentShader: BIT_FS, uniforms: { uNow: this.uNow, uMood: { value: MOOD } } }), cap, 0);
    this.cap = cap;
    this.few = mobile ? 0.6 : 1;
    this.rand = lcg(4021);
    this.cursor = 0;
    this.until = 0;
    this.c = new THREE.Color();
  }

  put(kind, x, y, z, vx, vy, vz, life, color, size, grav, drag, wait = 0) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.cap;
    const now = this.uNow.value + wait;
    this.a.iA.setXYZW(i, x, y, z, now);
    this.a.iV.setXYZW(i, vx, vy, vz, life);
    this.c.set(color);
    this.a.iC.setXYZW(i, this.c.r, this.c.g, this.c.b, kind);
    this.a.iD.setXYZW(i, size, this.rand(), grav, drag);
    this.mesh.count = Math.max(this.mesh.count, i + 1);
    this.until = Math.max(this.until, now + life);
    this.mesh.visible = true;
    this.fresh = true;
  }

  burst(kind, x, y, z, n, colors, { speed, up, life, size, grav, drag, wait = 0 }) {
    const r = this.rand;
    const m = Math.max(1, Math.round(n * this.few));
    for (let i = 0; i < m; i++) {
      const a = ((i + r() * 0.8) / m) * Math.PI * 2;
      const s = speed * (0.45 + r() * 0.75);
      this.put(kind, x + Math.cos(a) * 0.15, y, z + Math.sin(a) * 0.15, Math.cos(a) * s, up * (0.7 + r() * 0.6), Math.sin(a) * s, life * (0.75 + r() * 0.5), colors[Math.floor(r() * colors.length)], size * (0.7 + r() * 0.6), grav, drag, wait * r());
    }
  }

  // 떠오르는 하트들
  hearts(x, y, z, n = 8) {
    this.burst(KIND.heart, x, y, z, n, HEARTS, { speed: 1.5, up: 2.1, life: 1.7, size: 0.5, grav: -0.35, drag: 1.3, wait: 0.25 });
  }

  // 마음 하나를 얻었을 때의 큰 하트와 둘레의 별
  bigHeart(x, y, z, size = 1.7) {
    this.put(KIND.heart, x, y, z, 0, 1.5, 0, 1.9, '#ff5272', size, -0.2, 1.4);
    this.burst(KIND.star, x, y, z, 14, STARS, { speed: 5, up: 2.6, life: 1.0, size: 0.34, grav: 3, drag: 1.8 });
  }

  confetti(x, y, z, n = 40) {
    this.burst(KIND.paper, x, y, z, n, PAPERS, { speed: 3.4, up: 7.5, life: 2.4, size: 0.24, grav: 3.4, drag: 1.5 });
  }

  // 얼음 조각(유빙이 깨질 때)
  shards(x, y, z, n = 14, size = 0.4) {
    this.burst(KIND.ice, x, y, z, n, SHARDS, { speed: 3.6, up: 4.6, life: 0.95, size, grav: 13, drag: 0.5 });
  }

  stars(x, y, z, n = 10) {
    this.burst(KIND.star, x, y, z, n, STARS, { speed: 3, up: 3, life: 0.9, size: 0.3, grav: 4, drag: 1.4 });
  }

  update(dt) {
    if (!this.mesh.visible) return;
    if (this.fresh) for (const k in this.a) sendPrefix(this.a[k], this.mesh.count);
    this.fresh = false;
    this.uNow.value += dt;
    if (this.uNow.value < this.until) return;
    this.mesh.visible = false;
    this.mesh.count = this.cursor = 0;
    this.uNow.value = this.until = 0;
  }

  clear() {
    this.until = 0;
    this.update(0);
  }

  dispose() {
    free(this.mesh);
  }
}

// 항해가 쓰는 한 벌. root를 장면에 달고 update(dt, t)를 부르면 된다
export function makeSeaFx({ sea = null, mobile = false, marks = 64 } = {}) {
  const root = new THREE.Group();
  const M = new WaterMarks(marks, { sea });
  const S = new Splashes({ sea, mobile, marks: M });
  const W = new Wake({ sea });
  const L = new LoopLight();
  const B = new Bits({ mobile });
  const all = [M, S, W, L, B];
  for (const e of all) root.add(e.mesh);
  return {
    root,
    marks: M,
    wake: W,
    bits: B,
    splash: (x, z, size) => S.splash(x, z, size),
    spray: (x, z, dx, dz, power, size) => S.spray(x, z, dx, dz, power, size),
    ring: (...a) => L.ring(...a),
    hearts: (x, y, z, n) => B.hearts(x, y, z, n),
    bigHeart: (x, y, z, size) => B.bigHeart(x, y, z, size),
    confetti: (x, y, z, n) => B.confetti(x, y, z, n),
    shards: (x, y, z, n, size) => B.shards(x, y, z, n, size),
    stars: (x, y, z, n) => B.stars(x, y, z, n),
    update(dt, t) {
      for (const e of all) e.update(dt, t);
    },
    clear() {
      for (const e of all) e.clear();
    },
    dispose() {
      for (const e of all) e.dispose();
      root.removeFromParent();
    },
  };
}
