// 항해 바다 위에 그리는 것들: 그물 줄과 등불 찌, 배가 지나온 물길, 묶인 동그라미의 빛, 물 위의 표식(예고·점선·빛무리), 물방울, 작살과 줄.
// 저마다 메시 하나로 그린다. 물 위의 것은 바다와 같은 너울 식을 타므로 파도가 높아도 물에 붙어 보인다.
// 물은 깊이를 쓰지 않으니(render/sea.js) 바다 다음 차례(renderOrder)로 덮어 그리면 된다.
// 무늬에 쓰는 난수는 이 파일의 rnd다. 게임 난수는 건드리지 않는다.
import * as THREE from 'three';
import { WAVES, seaHeight } from './sea.js';
import { paint, merge, sphere } from '../art/geo.js';
import { sendPrefix } from '../fx.js';

let seed = 0x51f15e;
export const rnd = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
export const spread = (a, b) => a + rnd() * (b - a);

const f3 = (v) => v.toFixed(4);
const SWELL = /* glsl */ `
uniform float uTime;
uniform float uSwell;
float seaY(vec2 p) {
  float h = sin(p.x * 0.32 + uTime * 1.05) * 0.035 + sin(p.y * 0.41 - uTime * 0.85) * 0.035;
  float s = uSwell * smoothstep(0.0, 1.0, clamp((-26.0 - p.y) / 12.0, 0.0, 1.0));
${WAVES.map(([dx, dz, k, w, a]) => `  h += s * ${f3(a)} * sin(dot(p, vec2(${f3(dx)}, ${f3(dz)})) * ${f3(k)} + uTime * ${f3(w)});`).join('\n')}
  return h;
}
`;
const OUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
const NOISE = /* glsl */ `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

// 물 위에 덧그리는 재질의 공통 꼴. sea: 바다 재질(시각과 너울 유니폼을 같은 물체로 나눠 쓴다)
function overlay(sea, { vs, fs, uniforms = {}, add = false }) {
  return new THREE.ShaderMaterial({
    vertexShader: vs,
    fragmentShader: fs,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: sea.uniforms.uTime, uSwell: sea.uniforms.uSwell, ...uniforms },
  });
}

const dyn = (n, size) => {
  const a = new THREE.BufferAttribute(new Float32Array(n * size), size);
  a.setUsage(THREE.DynamicDrawUsage);
  return a;
};

// ───────────── 물 위의 표식 ─────────────
// 네모 한 장을 인스턴스로 깔고 모양은 셰이더가 그린다. begin → put… → end를 프레임마다 부른다
export const MARK = { strip: 0, disc: 1, ring: 2, arc: 3, lane: 4, dots: 5, glow: 6, dot: 7, ripple: 8, whirl: 9 };
const MARK_VS = /* glsl */ `
attribute vec4 a0;
attribute vec4 a1;
attribute vec4 a2;
attribute vec4 a3;
attribute vec3 a4;
varying vec2 vP;
varying vec4 v1;
varying vec4 v2;
varying vec4 v3;
varying vec3 vC;
varying float vKind;
${SWELL}
void main() {
  vP = position.xz * a1.xy;
  float c = cos(a0.z);
  float s = sin(a0.z);
  // 네모의 +y(화면 식으로 v)가 방향 rot을 본다
  vec2 w = a0.xy + vec2(vP.y * s + vP.x * c, vP.y * c - vP.x * s);
  v1 = a1;
  v2 = a2;
  v3 = a3;
  vC = a4;
  vKind = a0.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w.x, seaY(w) + 0.05, w.y, 1.0);
}
`;
const MARK_FS = /* glsl */ `
uniform float uTime;
varying vec2 vP;
varying vec4 v1;
varying vec4 v2;
varying vec4 v3;
varying vec3 vC;
varying float vKind;
${NOISE}
float wrapA(float a) { return atan(sin(a), cos(a)); }
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 p = vP;
  float len = length(p);
  float ang = atan(p.x, p.y);
  float px = max(fwidth(p.x) + fwidth(p.y), 0.0001) * 0.7;
  float k = v2.x;
  float r = v1.z;
  float w = v1.w;
  int kind = int(vKind + 0.5);
  vec3 col = vC;
  float a = 0.0;
  if (kind <= 4) {
    // 예고: d는 테두리까지의 거리(안이 음수), f는 다 차기까지 남은 몫(0 아래면 찬 곳)
    float d;
    float f;
    float hot = 0.0;
    if (kind == 0 || kind == 4) {
      vec2 b = vec2(w, v1.y - 0.6);
      d = box(p, b, min(w, 0.55));
      f = (p.y + b.y) / (2.0 * b.y) - k;
      if (kind == 4) {
        // 물수제비: 닿는 자리마다 타원, 그 사이는 옅은 길
        float n = v2.z;
        float cell = 2.0 * b.y / n;
        float y = mod(p.y + b.y, cell) - cell * 0.5;
        hot = 1.0 - smoothstep(0.8, 1.0, length(vec2(p.x / w, y / (cell * 0.36))));
      }
    } else if (kind == 1) {
      d = len - r;
      f = len / r - k;
    } else if (kind == 2) {
      d = abs(len - r) - w;
      f = abs(len - r) / w - k;
      float g = min(abs(wrapA(ang - v2.z)) - v2.w, abs(wrapA(ang - v3.x)) - v3.y);
      d = max(d, -g * r);
    } else {
      d = max(len - r, (abs(ang) - w) * len);
      f = len / r - k;
    }
    float in0 = 1.0 - smoothstep(-px, px, d);
    float rim = 1.0 - smoothstep(0.07, 0.07 + px * 2.0, abs(d + 0.09));
    float full = 1.0 - smoothstep(-0.015, 0.015, f);
    float edge = (1.0 - smoothstep(0.0, 0.07, abs(f))) * step(0.01, k);
    // 빗금이 흘러 멈춘 그림이 아니라 '곧 온다'로 읽힌다
    float bars = smoothstep(0.42, 0.5, abs(fract((p.x + p.y) * 0.55 - uTime * 0.9 * v3.w) - 0.5) * 2.0);
    a = in0 * (0.58 + 0.10 * bars + full * 0.26 + hot * 0.12);
    col = mix(vC, vC * 1.35 + 0.12, full * 0.7);
    col = mix(col, vec3(1.0, 0.95, 0.82), edge * in0 * 0.8);
    float late = smoothstep(0.9, 1.0, k);
    col = mix(col, vec3(1.0, 0.92, 0.75) * 1.25, late * 0.65);
    a = mix(a, 0.95, max(rim, edge * in0 * 0.7));
    col = mix(col, vec3(1.0), rim);
    a = max(a, (1.0 - smoothstep(0.0, 0.5, d)) * (1.0 - in0) * 0.22);
  } else if (kind == 5) {
    // 점선 고리: 천천히 돌고 숨 쉰다. v2.z: 앞서 도는 빛의 각(-9면 없다)
    float n = max(8.0, floor(6.2832 * r / 0.78));
    float s = (ang - uTime * 0.35 * v3.w) / 6.2832 * n;
    float cell = abs(fract(s) - 0.5) / n * 6.2832 * r;
    float dd = length(vec2(cell, len - r));
    float lead = 0.0;
    if (v2.z > -8.0) {
      // 빛이 지나간 자리는 밝게 남는다
      float u = mod(v2.z - ang + 6.2832, 6.2832);
      lead = exp(-u * 1.1);
    }
    float R = 0.15 * (1.0 + 0.12 * sin(uTime * 4.0) * v3.w) * (1.0 + lead * 0.55);
    a = 1.0 - smoothstep(R - px, R + px, dd);
    float dotA = a;
    col = mix(vC, vec3(1.0, 0.98, 0.9), lead * dotA);
    float halo = exp(-abs(len - r) * 3.2) * (0.16 + 0.3 * lead * smoothstep(3.0, 1.0, abs(len - r)));
    // k: 바닥을 채우는 옅은 빛(거인의 빛나는 자리)
    float fill = k * 0.42 * (1.0 - smoothstep(r - 0.1, r, len)) * (0.45 + 0.55 * len / r);
    a = max(a, max(halo, fill));
  } else if (kind == 6) {
    float q = saturate(1.0 - len / r);
    a = q * q * (3.0 - 2.0 * q);
  } else if (kind == 7) {
    a = 1.0 - smoothstep(r - px, r + px, len);
    float inn = 1.0 - smoothstep(r * 0.62 - px, r * 0.62 + px, len);
    col = mix(vec3(1.0), vC, inn);
  } else if (kind == 8) {
    // 퍼지는 물결: 가늘어지며 끊긴다
    float R = r * k;
    float th = mix(0.34, 0.05, k) * w;
    // 둘레를 따라 굵었다 가늘었다 하다가 토막토막 녹는다(각이 아니라 자리로 뽑아 이음매가 없다)
    vec2 rim = p / max(len, 0.01) * (2.0 + r * 0.8) + v3.z * 17.0;
    float br = vn(rim) * 0.6 + vn(rim * 2.7) * 0.4;
    th *= 0.45 + br;
    a = (1.0 - smoothstep(th * 0.6 - px, th + px, abs(len - R))) * smoothstep(k * 0.62 - 0.12, k * 0.62 + 0.16, br);
    a = max(a, (1.0 - smoothstep(0.0, R + 0.01, len)) * 0.18 * (1.0 - k));
  } else if (kind == 9) {
    // 소용돌이: 안으로 감기는 거품 팔, 가운데로 갈수록 깊은 물빛. k: 열린 정도
    float q = len / r;
    float sp = ang * 3.0 + log(q + 0.06) * 5.5 + uTime * 5.0;
    float n = vn(vec2(sp * 0.9, q * 6.0 - uTime * 1.5)) * 0.5;
    float arm = smoothstep(0.25, 0.95, sin(sp) * 0.5 + 0.5 + n - 0.35 * q);
    float in0 = 1.0 - smoothstep(0.86 * k, 1.0 * k + 0.001, q);
    float hole = 1.0 - smoothstep(0.0, 0.55, q);
    col = mix(vC, vC * 0.22, hole);
    col = mix(col, vec3(0.96, 1.0, 1.0), arm * (0.35 + 0.65 * smoothstep(0.12, 0.5, q)));
    a = in0 * max(arm * 0.95, 0.35 + 0.6 * hole);
  } else {
    // 거품 자국
    float n = vn(p * 1.9 + v3.z * 13.0) * 0.6 + vn(p * 4.3 - v3.z * 7.0) * 0.4;
    float e = saturate(1.0 - len / r);
    a = smoothstep(0.62, 0.9, n + e * (1.15 - k) - k * 0.55);
  }
  a *= v2.y;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  ${OUT}
}
`;

export class Marks {
  constructor(scene, sea, cap = 160) {
    const g = new THREE.InstancedBufferGeometry();
    // 너울을 타게 잘게 나눈 네모
    const q = new THREE.PlaneGeometry(2, 2, 10, 10).rotateX(-Math.PI / 2);
    g.index = q.index;
    g.setAttribute('position', q.attributes.position);
    this.a = [4, 4, 4, 4, 3].map((size, i) => {
      const at = new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size);
      at.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(`a${i}`, at);
      return at;
    });
    this.mesh = new THREE.Mesh(g, overlay(sea, { vs: MARK_VS, fs: `#define saturate(a) clamp(a, 0.0, 1.0)\n${MARK_FS}` }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.cap = cap;
    this.n = 0;
    this.still = false; // 동작 줄이기: 흐르거나 깜빡이지 않는다
  }

  begin() {
    this.n = 0;
  }

  // k: 채움 0~1, c: THREE.Color, p·q: 모양마다 쓰는 값 둘씩
  put(kind, x, z, { rot = 0, hx, hz, r = 1, w = 0.5, k = 0, a = 1, c, p0 = -9, p1 = 0, q0 = -9, q1 = 0, s = 0 }) {
    const i = this.n;
    if (i >= this.cap || a <= 0.004) return;
    this.n++;
    const e = r + 0.6;
    const [A, B, C, D, E] = this.a;
    A.setXYZW(i, x, z, rot, kind);
    B.setXYZW(i, hx ?? e, hz ?? e, r, w);
    C.setXYZW(i, k, a, p0, p1);
    D.setXYZW(i, q0, q1, s, this.still ? 0 : 1);
    E.setXYZ(i, c.r, c.g, c.b);
  }

  end() {
    this.mesh.visible = this.n > 0;
    this.mesh.geometry.instanceCount = this.n;
    for (const a of this.a) sendPrefix(a, this.n);
  }
}

// ───────────── 예고 ─────────────
// 거인의 공격이 닿을 자리. 채움이 테두리에 닿는 순간이 부딪히는 순간이다.
//   strip { x, z(가운데), w(폭), l(길이), rot(길이가 뻗는 방향) } · lane 은 strip에 n(튀는 수)
//   disc { r } · ring { r, w(띠 폭), gaps: [[가운데 각, 폭], …둘까지] } · arc { r, w(벌어진 각), rot }
//   각은 월드 방향이다(0 = +z, π/2 = +x). 값은 손잡이에서 바로 바꿔도 된다(퍼지는 고리의 r 따위)
// 손잡이: k(0~1), done(다 찼다), kill(), hits(x, z, r): 그 자리의 반지름 r짜리 몸이 닿나
const TELL = new THREE.Color('#ff7a3d').multiplyScalar(1.15);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

class Tell {
  constructor(o) {
    Object.assign(this, { x: 0, z: 0, w: 1, l: 4, r: 2, rot: 0, gaps: null, n: 4, dur: 1.2, linger: 0.16, color: null }, o);
    this.t = 0;
    this.k = 0;
    this.done = false;
    this.dead = false;
  }

  kill() {
    this.dead = true;
  }

  hits(x, z, r = 0.7) {
    const dx = x - this.x;
    const dz = z - this.z;
    const d = Math.hypot(dx, dz);
    const s = Math.sin(this.rot);
    const c = Math.cos(this.rot);
    if (this.kind === 'disc') return d < this.r + r;
    if (this.kind === 'arc') return d < this.r + r && Math.abs(wrap(Math.atan2(dx, dz) - this.rot)) * d < (this.w / 2) * d + r;
    if (this.kind === 'ring') {
      if (Math.abs(d - this.r) > this.w / 2 + r) return false;
      const a = Math.atan2(dx, dz);
      return !(this.gaps || []).some(([g, w]) => Math.abs(wrap(a - g)) * d < (w / 2) * d - r * 0.5);
    }
    const along = dx * s + dz * c;
    const side = dx * c - dz * s;
    return Math.abs(along) < this.l / 2 + r && Math.abs(side) < this.w / 2 + r;
  }
}

export class Tells {
  constructor(marks) {
    this.marks = marks;
    this.list = [];
  }

  add(o) {
    const t = new Tell(o);
    this.list.push(t);
    return t;
  }

  clear() {
    this.list.length = 0;
  }

  update(dt) {
    let w = 0;
    for (const t of this.list) {
      t.t += dt;
      t.k = t.dur > 0 ? Math.min(1, t.t / t.dur) : 1;
      if (t.k >= 1) t.done = true;
      if (t.t > t.dur + t.linger) t.dead = true;
      if (!t.dead) this.list[w++] = t;
    }
    this.list.length = w;
  }

  draw() {
    for (const t of this.list) {
      const over = Math.max(0, t.t - t.dur) / Math.max(0.01, t.linger);
      const o = { rot: t.rot, r: t.r, w: t.w / 2, k: t.k, a: Math.min(1, t.t * 9) * (1 - over), c: t.color || TELL };
      if (t.kind === 'strip' || t.kind === 'lane') {
        o.hx = t.w / 2 + 0.6;
        o.hz = t.l / 2 + 0.6;
        o.p0 = t.n;
      } else if (t.kind === 'ring') {
        o.rot = 0;
        o.hx = o.hz = t.r + t.w / 2 + 0.6;
        const g = t.gaps || [];
        if (g[0]) [o.p0, o.p1] = [g[0][0], g[0][1] / 2];
        if (g[1]) [o.q0, o.q1] = [g[1][0], g[1][1] / 2];
      }
      this.marks.put(MARK[t.kind], t.x, t.z, o);
    }
  }
}

// ───────────── 띠(줄·물길)의 공통 ─────────────
// 점마다 정점 둘. u: 가로(-1~1), s: 길이, k: 세기 두 칸
function ribbonGeo(n) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', dyn(n * 2, 3));
  g.setAttribute('uvw', dyn(n * 2, 4));
  const idx = new Uint16Array((n - 1) * 6);
  for (let i = 0; i < n - 1; i++) idx.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

function sendRibbon(mesh, n) {
  const g = mesh.geometry;
  mesh.visible = n > 1;
  if (n < 2) return;
  g.setDrawRange(0, (n - 1) * 6);
  sendPrefix(g.attributes.position, n * 2);
  sendPrefix(g.attributes.uvw, n * 2);
}

const RIBBON_VS = /* glsl */ `
attribute vec4 uvw;
varying vec4 vU;
varying vec2 vW;
void main() {
  vU = uvw;
  vW = position.xz;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

// ── 배가 지나온 물길: 가운데는 부글거리는 흰 물, 양옆은 벌어지는 물결 ──
const WAKE_FS = /* glsl */ `
uniform float uTime;
uniform float uGlow;
varying vec4 vU;
varying vec2 vW;
${NOISE}
void main() {
  float u = abs(vU.x);
  float age = vU.z;
  float n = vn(vW * 2.6 + vec2(uTime * 0.25, 0.0)) * 0.6 + vn(vW * 6.1) * 0.4;
  // 가운데 거품: 갓 나온 곳은 꽉 차고 늙을수록 그물처럼 풀어진다
  float core = 1.0 - smoothstep(0.10, 0.52, u);
  float foam = smoothstep(0.35 + age * 0.55, 0.62 + age * 0.45, n + core * (0.62 - age * 0.5));
  foam *= core;
  // 양옆 물결
  float side = 1.0 - smoothstep(0.03, 0.15, abs(u - 0.78 + (n - 0.5) * 0.16));
  float a = max(foam * 0.92, side * 0.62 * (0.35 + 0.65 * n)) * vU.w * (1.0 - smoothstep(0.55, 1.0, age));
  // 별 바다의 물벼룩 빛
  vec3 col = mix(vec3(0.95, 1.0, 1.0), vec3(0.35, 1.0, 0.86) * 1.5, uGlow * (0.35 + 0.65 * age));
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  ${OUT}
}
`;
const WAKE_SEC = 1.7;

export class Wake {
  constructor(scene, sea) {
    this.n = 88;
    this.glow = { value: 0 };
    this.mesh = new THREE.Mesh(ribbonGeo(this.n), overlay(sea, { vs: RIBBON_VS, fs: WAKE_FS, uniforms: { uGlow: this.glow } }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.p = [];
    this.s = 0;
  }

  clear() {
    this.p.length = 0;
  }

  // 배꼬리 (x, z), 방향 h, 세기 k(0~1: 빠르고 세게 돌수록)
  update(dt, x, z, h, k) {
    const p = this.p;
    for (const q of p) q.t += dt;
    while (p.length && p[0].t > WAKE_SEC) p.shift();
    const l = p[p.length - 1];
    const d = l ? Math.hypot(x - l.x, z - l.z) : 9;
    if (d > 0.16) {
      this.s += Math.min(d, 1);
      if (d > 4) p.length = 0;
      p.push({ x, z, h, t: 0, k, s: this.s });
      if (p.length >= this.n) p.shift();
    }
    const P = this.mesh.geometry.attributes.position;
    const U = this.mesh.geometry.attributes.uvw;
    let n = 0;
    const put = (q, t) => {
      const age = t / WAKE_SEC;
      const w = 0.42 + age * 1.25;
      const cx = Math.cos(q.h) * w;
      const cz = -Math.sin(q.h) * w;
      const y = seaHeight(q.x, q.z) + 0.035;
      P.setXYZ(n * 2, q.x - cx, y, q.z - cz);
      P.setXYZ(n * 2 + 1, q.x + cx, y, q.z + cz);
      U.setXYZW(n * 2, -1, q.s, age, q.k);
      U.setXYZW(n * 2 + 1, 1, q.s, age, q.k);
      n++;
    };
    for (const q of p) put(q, q.t);
    if (p.length) put({ x, z, h, k, s: this.s }, 0);
    sendRibbon(this.mesh, n);
  }
}

// ── 그물 줄 ──
const ROPE_FS = /* glsl */ `
uniform float uTime;
uniform float uLit;
varying vec4 vU;
void main() {
  float u = vU.x * 0.5;
  float s = vU.y;
  float fade = vU.w;
  float px = fwidth(u) * 1.2;
  // 꼬인 밧줄 한 가닥 + 짙은 테두리 + 물에 번지는 등불빛
  float d = abs(u);
  float body = 1.0 - smoothstep(0.085, 0.085 + px, d);
  float line = 1.0 - smoothstep(0.125, 0.125 + px, d);
  float twist = 0.5 + 0.5 * sin((s * 2.4 + u * 3.2) * 6.2832);
  // 묶을 자리가 보이면 오래된 쪽부터 차례로 밝아진다(uLit: 0~1)
  float lit = uLit * (0.55 + 0.45 * sin(s * 1.6 - uTime * 14.0));
  vec3 col = mix(vec3(0.86, 0.56, 0.26), vec3(1.0, 0.88, 0.62), twist);
  col = mix(vec3(0.30, 0.16, 0.10), col, body);
  col = mix(col, vec3(1.35, 1.12, 0.62), lit * body * 0.85);
  float glow = exp(-d * 6.5) * (0.30 + 0.6 * uLit) * (1.0 - line);
  float a = max(line * 0.96, glow) * fade;
  col = mix(vec3(1.0, 0.74, 0.34), col, line);
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  ${OUT}
}
`;

// 찌: 위는 등불, 아래는 붉은 띠를 두른 흰 공
function floatGeo() {
  const ball = paint(sphere(0.17, 10, 8), { color: '#fff4e0', shade: (p) => (p.y > 0.05 ? 1.25 : 1) });
  const band = paint(sphere(0.176, 10, 4), { color: '#ff6a4a' });
  band.scale(1, 0.34, 1);
  band.translate(0, -0.015, 0);
  const cap = paint(new THREE.CylinderGeometry(0.045, 0.06, 0.09, 6), { color: '#8a5434' });
  cap.translate(0, 0.19, 0);
  return merge([ball, band, cap]);
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _a = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const FWD = new THREE.Vector3(0, 0, 1);
const FLOAT_GAP = 1.5;

export class RopeView {
  constructor(scene, sea) {
    this.n = 300;
    this.lit = { value: 0 };
    this.mesh = new THREE.Mesh(ribbonGeo(this.n), overlay(sea, { vs: RIBBON_VS, fs: ROPE_FS, uniforms: { uLit: this.lit } }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.cap = 72;
    this.floats = new THREE.InstancedMesh(floatGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ff9a3c', emissiveIntensity: 0.32 }), this.cap);
    this.floats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.floats.frustumCulled = false;
    this.floats.count = 0;
    this.floats.visible = false;
    scene.add(this.floats);
    this.pops = []; // 묶인 줄에서 튀어 오르는 찌
    this.shown = [];
  }

  clear() {
    this.pops.length = 0;
  }

  // 줄이 묶이거나 끊겼다: 떠 있던 찌가 저마다 튀어 오르며 작아진다
  pop(cx, cz, inward) {
    for (const f of this.shown) {
      const d = Math.hypot(f.x - cx, f.z - cz) || 1;
      const v = inward ? -spread(1.5, 3) : spread(1, 2.5);
      this.pops.push({ x: f.x, y: f.y, z: f.z, vx: ((f.x - cx) / d) * v, vy: spread(3, 5), vz: ((f.z - cz) / d) * v, t: 0, r: rnd() * 6 });
    }
    if (this.pops.length > this.cap) this.pops.splice(0, this.pops.length - this.cap);
  }

  // p: 줄의 점들(Rope.p), (sx, sz): 배꼬리(줄이 풀려나오는 곳), lit: 0~1
  update(dt, t, rope, sx, sz, lit) {
    this.lit.value += (lit - this.lit.value) * Math.min(1, dt * 12);
    const p = rope.p;
    const P = this.mesh.geometry.attributes.position;
    const U = this.mesh.geometry.attributes.uvw;
    let n = 0;
    let fl = 0;
    this.shown.length = 0;
    // 배 밑의 마지막 몇 점은 배꼬리로 모은다
    let end = p.length;
    while (end > 0 && rope.s - p[end - 1].s < 1.15) end--;
    const at = (i) => (i < end ? p[i] : { x: sx, z: sz, s: rope.s - 1.15 });
    const count = end > 0 ? end + 1 : 0;
    let next = count ? Math.ceil(p[0].s / FLOAT_GAP) * FLOAT_GAP : 0;
    for (let i = 0; i < count && n < this.n; i++) {
      const q = at(i);
      const a = at(Math.max(0, i - 1));
      const b = at(Math.min(count - 1, i + 1));
      let dx = b.x - a.x;
      let dz = b.z - a.z;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      const y = seaHeight(q.x, q.z) + 0.07;
      // 꼬리 2칸은 옅어진다
      const fade = Math.min(1, (q.s - p[0].s) / 2 + (rope.s - p[0].s < rope.len - 0.6 ? 1 : 0));
      P.setXYZ(n * 2, q.x - dz * 0.5, y, q.z + dx * 0.5);
      P.setXYZ(n * 2 + 1, q.x + dz * 0.5, y, q.z - dx * 0.5);
      U.setXYZW(n * 2, -1, q.s, 0, fade);
      U.setXYZW(n * 2 + 1, 1, q.s, 0, fade);
      n++;
      if (q.s >= next && fl < this.cap) {
        next += FLOAT_GAP;
        const born = Math.min(1, (rope.s - 1.15 - q.s) * 2.5);
        const k = Math.max(0, Math.min(fade, born)) * (1 + this.lit.value * 0.3 * (0.5 + 0.5 * Math.sin(q.s * 1.6 - t * 14)));
        this.shown.push({ x: q.x, y: y + 0.02, z: q.z });
        this.put(fl++, q.x, y + 0.03, q.z, Math.sin(t * 2.3 + q.s) * 0.22, q.s, Math.cos(t * 1.9 + q.s) * 0.22, k * 1.05);
      }
    }
    sendRibbon(this.mesh, n);
    let w = 0;
    for (const o of this.pops) {
      o.t += dt;
      if (o.t > 0.55) continue;
      this.pops[w++] = o;
      o.vy -= 16 * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.z += o.vz * dt;
      if (fl < this.cap) this.put(fl++, o.x, o.y, o.z, o.t * 9, o.r, 0, (1 - o.t / 0.55) * 1.35);
    }
    this.pops.length = w;
    this.floats.count = fl;
    this.floats.visible = fl > 0;
    sendPrefix(this.floats.instanceMatrix, fl);
  }

  put(i, x, y, z, rx, ry, rz, k) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.setScalar(k));
    this.floats.setMatrixAt(i, _m);
  }
}

// ───────────── 묶인 동그라미의 빛 ─────────────
// 줄을 따라 빛이 한 바퀴 달리고, 안쪽 물이 환하게 차올랐다가 물결로 퍼진다
const LOOP_FS = /* glsl */ `
uniform float uTime;
uniform float uT;
uniform float uBig;
uniform vec3 uTint;
uniform vec3 uMid;
varying vec4 vU;
varying vec2 vW;
${NOISE}
void main() {
  // vU.x: 가운데 0 → 줄 1 → 바깥 1.4, vU.y: 줄을 따라 0~1
  float e = vU.x;
  float run = saturate(uT * 3.4);
  float past = smoothstep(0.0, 0.05, run - vU.y);
  float head = exp(-abs(vU.y - run) * 22.0) * step(uT, 0.36);
  float out1 = saturate((uT - 0.10) * 1.9);
  float rimAt = 1.0 + out1 * 0.32;
  float rim = exp(-abs(e - rimAt) * mix(26.0, 12.0, out1)) * past * (1.0 - out1);
  // 안쪽: 줄에서 가운데로 밀려드는 빛 물결
  float n = vn(vW * 1.7 + uTime * 0.6);
  float wave = 1.0 - saturate(uT * 2.6);
  float inner = (1.0 - smoothstep(0.92, 1.02, e)) * smoothstep(0.0, 0.12, uT);
  float swell = inner * (exp(-abs(e - wave) * 5.0) * 0.8 + 0.42 + 0.25 * n) * (1.0 - smoothstep(0.18, 0.75, uT));
  // 빈 동그라미는 옅게만 일렁인다: 잡았을 때의 환함과 헷갈리지 않게
  swell *= 0.4 + 0.6 * step(0.01, uBig);
  // 가운데에서 뻗는 빛살(많이 잡았을 때)
  float ray = pow(0.5 + 0.5 * sin(vU.y * 6.2832 * 14.0 + uT * 3.0), 3.0) * inner * uBig * (1.0 - smoothstep(0.1, 0.6, uT));
  float a = saturate(rim * 1.25 + head * 1.3 * exp(-abs(e - 1.0) * 12.0) + swell * 0.72 + ray * 0.45);
  // 안쪽은 물빛 그대로 환해지고, 금빛은 줄과 빛살에만 둔다(파란 물에 노란 빛을 얇게 펴면 탁해진다)
  // 폭풍과 밤의 물은 어두워서 물빛만 올리면 잿빛이 된다: 떼를 비추는 청록까지는 밝힌다
  vec3 water = mix(max(uMid * 1.9, vec3(0.04, 0.40, 0.48)) + vec3(0.10, 0.20, 0.18), uTint, 0.16);
  vec3 col = mix(water, mix(uTint, vec3(1.25, 1.2, 1.0), saturate(rim + head)), saturate(rim * 1.4 + head + ray));
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  ${OUT}
}
`;
const LOOP_SEC = 0.85;
const RINGS = [0, 0.55, 0.85, 1, 1.4];

export class LoopFx {
  constructor(scene, sea) {
    this.n = 96; // 둘레를 이만큼으로 고르게 나눈다
    this.items = [0, 1].map(() => {
      const nv = this.n * RINGS.length;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', dyn(nv, 3));
      g.setAttribute('uvw', dyn(nv, 4));
      const idx = [];
      const R = RINGS.length;
      for (let i = 0; i < this.n - 1; i++) for (let j = 0; j < R - 1; j++) {
        const a = i * R + j;
        const b = (i + 1) * R + j;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      g.setIndex(idx);
      const u = { uT: { value: 0 }, uBig: { value: 0 }, uTint: { value: new THREE.Color() }, uMid: sea.uniforms.uMid };
      const mesh = new THREE.Mesh(g, overlay(sea, { vs: RIBBON_VS, fs: `#define saturate(a) clamp(a, 0.0, 1.0)\n${LOOP_FS}`, uniforms: u }));
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, u, t: LOOP_SEC };
    });
    this.cursor = 0;
  }

  // poly: 닫힌 다각형, big: 0~1, tint: 빛깔
  show(poly, big, tint) {
    const it = this.items[(this.cursor = 1 - this.cursor)];
    it.t = 0;
    it.u.uBig.value = big;
    it.u.uTint.value.set(tint);
    let cx = 0;
    let cz = 0;
    for (const q of poly) {
      cx += q.x / poly.length;
      cz += q.z / poly.length;
    }
    // 둘레를 고르게 다시 뽑는다
    const seg = [];
    let L = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      seg.push({ a, b, l, s: L });
      L += l;
    }
    const P = it.mesh.geometry.attributes.position;
    const U = it.mesh.geometry.attributes.uvw;
    let k = 0;
    let j = 0;
    for (let i = 0; i < this.n; i++) {
      const s = (i / (this.n - 1)) * L * 0.9999;
      while (j < seg.length - 1 && s > seg[j].s + seg[j].l) j++;
      const { a, b, l, s: s0 } = seg[j];
      const f = l ? (s - s0) / l : 0;
      const x = a.x + (b.x - a.x) * f;
      const z = a.z + (b.z - a.z) * f;
      for (const e of RINGS) {
        // 바깥 고리는 가운데에서 늘 1.2칸만큼 더 나간다(길쭉한 동그라미에서도 폭이 같게)
        const d = Math.hypot(x - cx, z - cz) || 1;
        const m = e <= 1 ? e : 1 + ((e - 1) * 3) / d;
        const wx = cx + (x - cx) * m;
        const wz = cz + (z - cz) * m;
        P.setXYZ(k, wx, seaHeight(wx, wz) + 0.09, wz);
        U.setXYZW(k, e, i / (this.n - 1), 0, 1);
        k++;
      }
    }
    P.needsUpdate = U.needsUpdate = true;
    it.mesh.visible = true;
  }

  update(dt) {
    for (const it of this.items) {
      if (!it.mesh.visible) continue;
      it.t += dt;
      it.u.uT.value = it.t / LOOP_SEC;
      if (it.t >= LOOP_SEC) it.mesh.visible = false;
    }
  }
}

// ───────────── 물방울 ─────────────
// 가는 쪽으로 늘어나는 둥근 방울. 배의 물보라, 물고기가 뛰는 자리, 왕관 모양 물기둥이 다 이것이다
export class Drops {
  // geo를 넘기면 그 꼴이 카메라 쪽을 보며 떠오른다(하트)
  constructor(scene, cap = 240, geo = null) {
    this.cap = cap;
    this.face = !!geo;
    this.mesh = new THREE.InstancedMesh(geo || new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: geo ? '#ff5f86' : '#bfeaf5', emissiveIntensity: geo ? 0.55 : 0.28 }), cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.list = [];
  }

  // 방울 하나. g: 중력(음수면 떠오른다: 하트·불티)
  add(x, y, z, vx, vy, vz, r, life, color = '#ffffff', g = 13) {
    if (this.list.length >= this.cap) this.list.shift();
    this.list.push({ x, y, z, vx, vy, vz, r, t: 0, life, g, c: new THREE.Color(color) });
  }

  // 왕관: 둘레로 고르게 튄다
  crown(x, z, n, r, up, size = 0.12, color = '#ffffff') {
    const y = seaHeight(x, z);
    const a0 = rnd() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * 6.283;
      const v = r * spread(0.7, 1.25);
      this.add(x + Math.sin(a) * 0.2, y + 0.05, z + Math.cos(a) * 0.2, Math.sin(a) * v, up * spread(0.65, 1.15), Math.cos(a) * v, size * spread(0.6, 1.2), spread(0.5, 0.8), color);
    }
  }

  update(dt) {
    let n = 0;
    for (const d of this.list) {
      d.t += dt;
      d.vy -= d.g * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.t >= d.life || (d.g > 0 && d.vy < 0 && d.y < -0.12)) continue;
      this.list[n] = d;
      const k = 1 - d.t / d.life;
      const v = Math.hypot(d.vx, d.vy, d.vz);
      const long = d.g > 0 ? 1 + Math.min(1.1, v * 0.13) : 1;
      if (this.face) _q.setFromEuler(_e.set(-0.75, -0.35 + Math.sin(d.t * 5 + d.r * 40) * 0.35, 0, 'YXZ'));
      else _q.setFromUnitVectors(UP, _a.set(d.vx, d.vy, d.vz).normalize());
      const s = d.r * Math.min(1, k * 2.2) * (this.face ? Math.min(1, d.t * 7) : 1);
      _m.compose(_p.set(d.x, d.y, d.z), _q, _s.set(s / Math.sqrt(long), s * long, s / Math.sqrt(long)));
      this.mesh.setMatrixAt(n, _m);
      this.mesh.setColorAt(n, d.c);
      n++;
    }
    this.list.length = n;
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    sendPrefix(this.mesh.instanceMatrix, n);
    sendPrefix(this.mesh.instanceColor, n);
  }

  clear() {
    this.list.length = 0;
  }
}

// 통통한 하트
export function heartGeo() {
  const h = new THREE.Shape();
  h.moveTo(0, -0.95);
  h.bezierCurveTo(-0.5, -0.5, -1.05, -0.1, -1.05, 0.38);
  h.bezierCurveTo(-1.05, 0.95, -0.3, 1.05, 0, 0.5);
  h.bezierCurveTo(0.3, 1.05, 1.05, 0.95, 1.05, 0.38);
  h.bezierCurveTo(1.05, -0.1, 0.5, -0.5, 0, -0.95);
  const g = new THREE.ExtrudeGeometry(h, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.14, bevelSegments: 2, curveSegments: 5 });
  g.translate(0, 0, -0.15);
  return g;
}

// ───────────── 작살과 줄 ─────────────
function spearGeo() {
  const shaft = paint(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6), { color: '#c98f5c' });
  const tip = paint(new THREE.ConeGeometry(0.1, 0.3, 6), { color: '#eaf3fb' });
  tip.translate(0, 0.6, 0);
  const tuft = paint(new THREE.ConeGeometry(0.09, 0.22, 5), { color: '#ff6a4a' });
  tuft.rotateX(Math.PI);
  tuft.translate(0, -0.46, 0);
  const g = merge([shaft, tip, tuft]);
  g.rotateX(Math.PI / 2);
  return g;
}

export class Spears {
  constructor(scene, cap = 8) {
    this.cap = cap;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
    const make = (geo, n) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.visible = false;
      m.count = 0;
      scene.add(m);
      return m;
    };
    this.spears = make(spearGeo(), cap);
    const line = paint(new THREE.CylinderGeometry(0.028, 0.028, 1, 5, 1, true), { color: '#ffe9c4' });
    line.rotateX(Math.PI / 2);
    this.lines = make(merge([line]), cap * 2);
    this.n = this.m = 0;
  }

  begin() {
    this.n = this.m = 0;
  }

  // from → to 쪽을 보는 작살 한 자루(끝이 to)
  spear(x0, y0, z0, x1, y1, z1) {
    if (this.n >= this.cap) return;
    _a.set(x1 - x0, y1 - y0, z1 - z0).normalize();
    _q.setFromUnitVectors(FWD, _a);
    _m.compose(_p.set(x1, y1, z1).addScaledVector(_a, -0.7), _q, _s.set(1, 1, 1));
    this.spears.setMatrixAt(this.n++, _m);
  }

  line(x0, y0, z0, x1, y1, z1) {
    if (this.m >= this.cap * 2) return;
    _a.set(x1 - x0, y1 - y0, z1 - z0);
    const l = _a.length();
    if (l < 0.05) return;
    _q.setFromUnitVectors(FWD, _a.divideScalar(l));
    _m.compose(_p.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), _q, _s.set(1, 1, l));
    this.lines.setMatrixAt(this.m++, _m);
  }

  end() {
    for (const [mesh, n] of [[this.spears, this.n], [this.lines, this.m]]) {
      mesh.count = n;
      mesh.visible = n > 0;
      sendPrefix(mesh.instanceMatrix, n);
    }
  }
}

export const tint = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
