// 참치랜드(4단계)의 세 거인: 엄마 고래 달님이 · 대왕 문어 먹돌이 · 산갈치 은비. 그림과 자세만 맡고, 싸움(src/giants.js)과 놀이기구(src/rides.js)가 자세를 정한다.
//
// 몸은 "등뼈"를 따라 휜다: JS가 프레임마다 등뼈 마디(자리·옆·위·굵기)를 텍스처 한 장에 쓰고 정점 셰이더가 읽는다. 그래서 고래 꼬리·문어 다리 여덟·
// 긴 띠 몸이 저마다 그리기 한 번이고, 같은 셈으로 JS도 몸 위의 자리(약점·좌석)를 정확히 안다.
// 얼굴은 몸 겉면에 붙인 얇은 판에 셰이더로 그린다: 멀리서도 또렷하고, 눈꺼풀·웃는 눈·소용돌이 눈이 부드럽게 섞인다. 표정이 이 단계의 이야기를 끌고 간다.
//
// 재질은 전부 여기서만 쓰는 것이라 onBeforeCompile을 달아도 다른 재질과 합치는 일(art/merge.js)과 부딪치지 않는다.
// 툰 명암·테두리 빛·등불·안개는 render/shade.js가 MeshStandardMaterial 전체에 걸어 둔 것이 그대로 온다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { aside } from '../fx.js';
import { seaHeight } from '../render/sea.js';

const { sin, cos, abs, min, max, hypot, atan2, sqrt, floor, exp, PI, sign } = Math;
const TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = (hex) => new THREE.Color(hex);
// 그림만의 난수(눈 깜빡임 때, 다리마다 조금씩 다른 길이): 게임 난수를 건드리지 않는다
function lcg(seed) {
  let s = seed >>> 0 || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const hash = (n) => {
  const x = sin(n * 127.1 + 31.7) * 43758.5453;
  return x - floor(x);
};

// ───────────── 등뼈: 마디 n개짜리 줄 rows개를 텍스처 한 장에 ─────────────
// 마디마다 세 칸: [자리 xyz, 굵기] [옆 xyz, 0] [위 xyz, 빛남]
class Spine {
  constructor(rows, n) {
    this.n = n;
    this.data = new Float32Array(rows * n * 12);
    this.tex = new THREE.DataTexture(this.data, n * 3, rows, THREE.RGBAFormat, THREE.FloatType);
    this.tex.needsUpdate = true;
  }

  put(row, i, p, s, u, r = 1, glow = 0) {
    const d = this.data;
    const o = (row * this.n + i) * 12;
    d[o] = p.x;
    d[o + 1] = p.y;
    d[o + 2] = p.z;
    d[o + 3] = r;
    d[o + 4] = s.x;
    d[o + 5] = s.y;
    d[o + 6] = s.z;
    d[o + 8] = u.x;
    d[o + 9] = u.y;
    d[o + 10] = u.z;
    d[o + 11] = glow;
  }

  // 줄 row의 s(0~1) 자리에서 칸 c(0 자리, 1 옆, 2 위)를 읽는다. 셰이더(spineAt)와 같은 셈이다
  read(row, s, c, out) {
    const f = clamp(s) * (this.n - 1);
    const i = min(floor(f), this.n - 2);
    const k = f - i;
    const d = this.data;
    const a = (row * this.n + i) * 12 + c * 4;
    const b = a + 12;
    return out.set(lerp(d[a], d[b], k), lerp(d[a + 1], d[b + 1], k), lerp(d[a + 2], d[b + 2], k));
  }

  upload() {
    this.tex.needsUpdate = true;
  }

  get pars() {
    return /* glsl */ `
uniform sampler2D uSpine;
void spineAt(float row, float s, out vec4 P, out vec3 S, out vec4 U) {
  float f = clamp(s, 0.0, 1.0) * ${(this.n - 1).toFixed(1)};
  float i = min(floor(f), ${(this.n - 2).toFixed(1)});
  float k = f - i;
  ivec2 a = ivec2(int(i) * 3, int(row + 0.5));
  P = mix(texelFetch(uSpine, a, 0), texelFetch(uSpine, a + ivec2(3, 0), 0), k);
  S = normalize(mix(texelFetch(uSpine, a + ivec2(1, 0), 0), texelFetch(uSpine, a + ivec2(4, 0), 0), k).xyz);
  U = mix(texelFetch(uSpine, a + ivec2(2, 0), 0), texelFetch(uSpine, a + ivec2(5, 0), 0), k);
  U.xyz = normalize(U.xyz);
}
`;
  }
}

// ───────────── 거인 재질 ─────────────
// pars: 정점 선언과 void rig(inout vec3 p, inout vec3 n), frag: 조각 선언, paint: diffuseColor를 고치는 줄, lit: 법선을 안 뒤의 줄, glow: 스스로 빛나는 줄
// near: 화면 자리는 그대로 두고 카메라 쪽으로 당기는 거리(겉면에 붙인 그림이 울퉁불퉁한 살에 파묻히지 않게)
function giantMaterial(key, { uniforms = {}, pars = '', frag = '', paint = '', lit = '', glow = '', near = 0, ...opts }) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...opts });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    if (pars) {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${pars}`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 rigP = position;\nrig(rigP, objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed = rigP;');
    }
    if (near) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nmvPosition.xyz *= 1.0 - ${near.toFixed(2)} / length(mvPosition.xyz);\ngl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${frag}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${paint}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${lit}\n${glow}`);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}
// 그림자도 같은 등뼈로 휜다
function giantDepth(key, uniforms, pars) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${pars}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 rigN = vec3(0.0, 1.0, 0.0);\nrig(transformed, rigN);');
  };
  mat.customProgramCacheKey = () => `${key}-depth`;
  return mat;
}
function solid(geo, mat, depth) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (depth) {
    m.customDepthMaterial = depth;
    // 셰이더가 휘게 하니 기하의 경계 구로는 화면 밖인지 알 수 없다
    m.frustumCulled = false;
  }
  return m;
}

// ───────────── 기하 도우미 ─────────────
// 칸 (nu+1)×(nv+1) 판. f(u, v, 자리) → { c: 색, r: aRig 넷 }. 법선은 겉면의 기울기로 잰다
const _a = V();
const _b = V();
const _d = V();
function sheet(nu, nv, f, { flip = false } = {}) {
  const n = (nu + 1) * (nv + 1);
  const P = new Float32Array(n * 3);
  const C = new Float32Array(n * 3);
  const R = new Float32Array(n * 4);
  const c = new THREE.Color();
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const k = j * (nu + 1) + i;
      const o = f(i / nu, j / nv, _a, i, j);
      P[k * 3] = _a.x;
      P[k * 3 + 1] = _a.y;
      P[k * 3 + 2] = _a.z;
      c.set(o.c);
      if (o.k !== undefined) c.multiplyScalar(o.k);
      C[k * 3] = c.r;
      C[k * 3 + 1] = c.g;
      C[k * 3 + 2] = c.b;
      R.set(o.r || [0, 0, 0, 0], k * 4);
    }
  }
  const idx = [];
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + 1;
      const d = a + nu + 1;
      const e = d + 1;
      const tri = (x, y, z) => {
        _a.fromArray(P, x * 3);
        _b.fromArray(P, y * 3).sub(_a);
        _d.fromArray(P, z * 3).sub(_a);
        if (_b.cross(_d).lengthSq() > 1e-12) idx.push(...(flip ? [x, z, y] : [x, y, z]));
      };
      tri(a, b, d);
      tri(b, e, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('aRig', new THREE.BufferAttribute(R, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// 겹친 정점(판의 이음매)의 법선을 하나로 고른다: 두 판이 만나는 줄이 꺾여 보이지 않는다
function weld(geo, eps = 1e-3) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const at = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v / eps)).join();
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(i);
  }
  for (const list of at.values()) {
    if (list.length < 2) continue;
    _a.set(0, 0, 0);
    for (const i of list) _a.add(_b.fromBufferAttribute(n, i));
    _a.normalize();
    for (const i of list) n.setXYZ(i, _a.x, _a.y, _a.z);
  }
  return geo;
}
// 보통 기하(원기둥·공·상자)에 색과 aRig를 붙인다. fn(p, n) → 색 또는 [색, 밝기], rig: 넷 배열 또는 fn(p)
function dress(geo, fn, rig = [0, 0, 0, 0]) {
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  const C = new Float32Array(p.count * 3);
  const R = new Float32Array(p.count * 4);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    _a.fromBufferAttribute(p, i);
    _b.fromBufferAttribute(n, i);
    const o = fn(_a, _b, i);
    c.set(Array.isArray(o) ? o[0] : o);
    if (Array.isArray(o)) c.multiplyScalar(o[1]);
    C[i * 3] = c.r;
    C[i * 3 + 1] = c.g;
    C[i * 3 + 2] = c.b;
    R.set(typeof rig === 'function' ? rig(_a, _b, i) : rig, i * 4);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('aRig', new THREE.BufferAttribute(R, 4));
  geo.deleteAttribute('uv');
  if (!geo.index) geo.setIndex([...Array(p.count).keys()]);
  return geo;
}
const join = (list) => {
  const g = mergeGeometries(list, false);
  if (!g) throw new Error('거인 조각의 속성이 서로 다르다');
  return g;
};
const triCount = (g) => g.index.count / 3;
const mixc = (a, b, k) => col(a).lerp(col(b), clamp(k)).getHex();

// ───────────── 얼굴 ─────────────
// 표정마다 눈꺼풀(0 뜸~1 감음) · 웃는 눈 · 소용돌이 · 놀람 · 눈꺼풀 기울기(+면 안쪽이 낮아 다부지고, -면 바깥이 처져 순하다)와
// 입[벌림, 휨(+면 웃는다), 너비, 동그라미]
const FEEL = {
  open: { eye: [0, 0, 0, 0], tilt: 0, lips: [0, 0.34, 0.8, 0] },
  sleepy: { eye: [0.74, 0, 0, 0], tilt: -0.62, lips: [0, 0.16, 0.42, 0] },
  asleep: { eye: [1, 0, 0, 0], tilt: -0.05, lips: [0, 0.2, 0.42, 0] },
  happy: { eye: [0, 1, 0, 0], tilt: 0, lips: [0.72, 0.36, 0.92, 0] },
  dizzy: { eye: [0, 0, 1, 0], tilt: 0, lips: [0.12, -0.2, 0.62, 0.35] },
  surprised: { eye: [0, 0, 0, 1], tilt: 0, lips: [0.3, 0, 0.4, 1] },
  focus: { eye: [0.3, 0, 0, 0], tilt: 0.34, lips: [0, 0.22, 0.6, 0] },
};
const FACE_FRAG = /* glsl */ `
uniform vec4 uFeel;
uniform vec2 uWink;
uniform vec4 uLook;
uniform vec4 uLips;
uniform vec4 uEyeK;
uniform vec4 uFaceT;
uniform vec3 uIrisA;
uniform vec3 uIrisB;
uniform vec3 uWhite;
uniform vec3 uLid;
uniform vec3 uLine;
uniform vec3 uBlush;
varying vec4 vFace;
// 지금 그리는 눈의 표정: 윙크하는 눈만 웃는 눈으로 감긴다
vec4 feel;
float edge(float d, float w) { return 1.0 - smoothstep(-w, w, d); }
void over(inout vec4 base, vec3 c, float a) {
  float o = a + base.a * (1.0 - a);
  base.rgb = o > 0.0 ? (c * a + base.rgb * base.a * (1.0 - a)) / o : c;
  base.a = o;
}
// 위아래 눈꺼풀 선의 높이(x는 바깥쪽이 +)
vec2 lids(float x) {
  float x2 = min(x * x, 1.0);
  float arc = sqrt(1.0 - x2);
  float shut = -0.36 + 0.34 * x2;
  float joy = 0.36 - 0.80 * x2;
  // 반쯤 감긴 눈은 가운데가 볼록하다(째려보지 않는다)
  float top = mix(arc, shut, feel.x) + 1.15 * feel.x * (1.0 - feel.x) * (1.0 - x2) + uFaceT.y * x * arc * smoothstep(0.0, 0.25, feel.x) * (1.0 - feel.x * 0.7);
  float low = mix(-arc, shut, feel.x * feel.x * feel.x);
  return vec2(mix(min(top, arc), joy, feel.y), mix(low, joy, feel.y));
}
vec4 drawEye(vec2 uv, float side, vec2 look, out vec3 shine) {
  shine = vec3(0.0);
  feel = uFeel;
  feel.y = max(feel.y, side < 0.0 ? uWink.x : uWink.y);
  vec2 p = uv * 1.46 / (1.0 + 0.09 * feel.w);
  float w = max(fwidth(p.x), fwidth(p.y)) * 0.8;
  float x = p.x * side;
  float r = length(p);
  vec2 L = lids(x);
  float t = uFaceT.x;
  vec4 o = vec4(uLine, 0.0);
  // 눈꺼풀(살갗보다 짙은 색): 졸린 눈이 멀리서도 읽힌다
  float lid = max(feel.x, 0.0);
  over(o, uLid * (0.86 + 0.2 * p.y), edge(max(r - 1.1, L.x - p.y), w) * smoothstep(0.02, 0.2, lid) * uFaceT.z);
  // 속눈썹 셋: 뿌리는 두껍고 끝은 가늘다(눈꺼풀을 따라 내려온다)
  if (uEyeK.w > 0.0) {
    float d = 9.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float fx = 0.56 + 0.20 * fi;
      vec2 a = vec2(fx, lids(fx).x);
      vec2 dir = vec2(0.24 + 0.13 * fi, mix(0.40 - 0.11 * fi, -0.20 + 0.05 * fi, max(feel.x, feel.y * 0.5))) * uEyeK.w * (1.0 - 0.35 * feel.y);
      vec2 q = vec2(x, p.y) - a;
      float along = clamp(dot(q, dir) / dot(dir, dir), 0.0, 1.0);
      d = min(d, length(q - dir * along) - mix(0.12, 0.02, along));
    }
    over(o, uLine, edge(d, w) * uFaceT.z);
  }
  // 눈가 선: 위가 두껍다. 눈을 감으면 이 선만 남는다
  vec2 R = lids(x / 1.1) * 1.1;
  float fat = max(0.03, max(feel.x * 0.10, feel.y * 0.15));
  over(o, uLine, edge(max(r - mix(1.055, 1.12, smoothstep(-0.5, 0.35, p.y)), max(p.y - R.x - fat, R.y - fat - p.y)), w) * uFaceT.z);
  // 다 감으면 선만 남는다(가운데로 흰자가 새지 않게)
  float open = edge(max(r - 1.0, max(p.y - L.x, L.y - p.y)), w) * (1.0 - smoothstep(0.86, 0.98, max(feel.x, feel.y)));
  if (open > 0.002) {
    vec3 c = uWhite * (1.0 - 0.16 * smoothstep(0.2, 1.0, p.y));
    vec2 q = p - look * vec2(0.27, 0.22);
    float ri = uEyeK.y * (1.0 - 0.34 * feel.w);
    vec2 e = q / ri;
    float rr = length(e);
    float wi = w / ri;
    vec3 iris = mix(uIrisA, uIrisB, smoothstep(0.65, -0.95, e.y));
    iris *= 1.0 - 0.55 * smoothstep(0.70, 0.98, rr);
    // 아래쪽에 고이는 빛(젖은 눈)
    iris += uIrisB * 0.75 * smoothstep(0.52, 0.0, length((e - vec2(0.0, -0.56)) * vec2(0.72, 1.35)));
    float bar = length(vec2(max(abs(e.x) - 0.34 * (1.0 - 0.4 * feel.w), 0.0), e.y)) - 0.25;
    float pupil = mix(rr - 0.50, bar, uEyeK.x);
    iris = mix(iris, uLine * 0.55, edge(pupil, wi));
    c = mix(c, iris, edge(rr - 1.0, wi) * (1.0 - feel.z));
    // 소용돌이 눈
    float th = atan(p.y, p.x * side);
    float spin = abs(fract((th / 6.2831853) + r * 1.55 - t * 0.9) - 0.5);
    c = mix(c, uLine, smoothstep(0.17, 0.11, spin) * smoothstep(0.05, 0.16, r) * feel.z);
    // 눈꺼풀이 드리운 그늘
    c *= 1.0 - 0.38 * smoothstep(0.34, 0.0, L.x - p.y) * (1.0 - feel.z);
    // 반짝임 둘: 두 눈 모두 같은 쪽 위. 물기 때문에 아주 조금 흔들린다
    vec2 g = look * vec2(0.17, 0.14) + 0.018 * vec2(sin(t * 2.3), cos(t * 1.9));
    float hi = edge(length((p - g - vec2(-0.29, 0.37) * (2.0 - uEyeK.z)) * vec2(1.0, 0.92)) - 0.27 * uEyeK.z * (1.0 + 0.2 * feel.w), w);
    hi = max(hi, edge(length(p - g - vec2(0.31, -0.33) * (2.0 - uEyeK.z)) - 0.135 * uEyeK.z, w) * 0.92);
    hi *= 1.0 - feel.z;
    c = mix(c, vec3(1.0), hi);
    // 흰자는 스스로 조금 밝다: 푸른 밤에도 눈이 가장 먼저 보인다
    shine = (vec3(hi * 0.24) + c * 0.09 * (1.0 - hi)) * open;
    shine += iris * uFaceT.w * edge(rr - 1.0, wi) * (1.0 - feel.z) * open;
    over(o, c, open);
  }
  return o;
}
vec4 drawMouth(vec2 uv) {
  vec2 p = uv * 1.3;
  float w = max(fwidth(p.x), fwidth(p.y)) * 0.8;
  float wide = uLips.z;
  float x = p.x / wide;
  float x2 = min(x * x, 1.0);
  // 웃는 입(위 선이 휜 초승달)과 동그란 입을 섞는다
  float up = uLips.y * (x2 - 0.45);
  float lo = up - uLips.x * 1.35 * sqrt(1.0 - x2);
  up = mix(up, 0.42 * sqrt(1.0 - x2), uLips.w);
  lo = mix(lo, -0.55 * sqrt(1.0 - x2) - uLips.x * 0.2, uLips.w);
  float slope = 1.0 / sqrt(1.0 + pow(2.0 * uLips.y * x / wide, 2.0));
  float d = max(p.y - up, lo - p.y) * slope;
  float end = length(vec2(max(abs(p.x) - wide * 0.97, 0.0), d > 0.0 ? d : 0.0));
  vec4 o = vec4(uLine, 0.0);
  over(o, uLine, edge(max(d, end) - 0.105, w));
  float in1 = edge(max(d + 0.03, abs(p.x) - wide), w);
  vec3 c = vec3(0.24, 0.025, 0.05);
  c = mix(c, vec3(0.95, 0.30, 0.34), edge(length(vec2(p.x / wide * 0.72, (p.y - lo) * 1.1)) - 0.46, w));
  over(o, c, in1);
  return o;
}
`;
const FACE_TILT = 0.72; // 얼굴을 내려다보는 각(플레이 화면 45°와 놀이기구의 낮은 카메라 사이)
// 얼굴 판을 겉면에 붙인다. patch: { kind(0 눈, 1 입, 2 볼), side, o(몸속 한 점), az, el(바깥을 보는 방향, 도), w, h(반 크기), lift }
const _ray = new THREE.Ray();
const _t0 = V();
const _t1 = V();
const _t2 = V();
const _hit = V();
function castOn(geos, origin, dir, out) {
  _ray.origin.copy(origin);
  _ray.direction.copy(dir);
  let best = Infinity;
  for (const g of geos) {
    const p = g.attributes.position;
    const ix = g.index;
    for (let i = 0; i < ix.count; i += 3) {
      _t0.fromBufferAttribute(p, ix.getX(i));
      _t1.fromBufferAttribute(p, ix.getX(i + 1));
      _t2.fromBufferAttribute(p, ix.getX(i + 2));
      if (!_ray.intersectTriangle(_t0, _t1, _t2, false, _hit)) continue;
      const d = _hit.distanceToSquared(origin);
      if (d < best) {
        best = d;
        out.copy(_hit);
      }
    }
  }
  return best < Infinity;
}
class Face {
  // skin: 얼굴을 붙일 기하들, style: 색과 눈 꼴, rig: 몸과 같이 휘게 하는 정점 코드({ key, uniforms, pars, at(자리) → aRig })
  constructor(skin, patches, style, rig, seed) {
    this.eyes = [];
    const parts = patches.map((q) => {
      const N = V(sin(q.az * PI / 180) * cos(q.el * PI / 180), sin(q.el * PI / 180), cos(q.az * PI / 180) * cos(q.el * PI / 180));
      const c = V();
      castOn(skin, q.o.clone().addScaledVector(N, 12), N.clone().negate(), c);
      // 판을 내려다보는 쪽으로 반쯤 돌려 씌운다: 비스듬한 면의 동그란 눈이 화면에서 기울어진 타원으로 눌리지 않게
      N.lerp(V(0, sin(FACE_TILT), cos(FACE_TILT)), q.face ?? 0.45).normalize();
      const back = N.clone().negate();
      // 눈의 가로줄은 땅이 아니라 화면에 나란하다: 둥근 머리를 위에서 내려다보면 땅에 나란한 두 눈은 안쪽이 처져 화난 얼굴이 된다
      const U = V(0, cos(FACE_TILT), -sin(FACE_TILT)).cross(N).normalize();
      const Up = N.clone().cross(U).normalize();
      if (q.kind === 0) this.eyes.push({ c: c.clone(), U: U.clone(), V: Up.clone(), N: N.clone() });
      const nu = q.kind === 2 ? 5 : 8;
      const from = V();
      const hit = V();
      const last = c.clone();
      const uv = [];
      const g = sheet(nu, nu, (u, v, out) => {
        const x = u * 2 - 1;
        const y = v * 2 - 1;
        uv.push(q.kind, q.side, x, y);
        from.copy(c).addScaledVector(U, x * q.w).addScaledVector(Up, y * q.h).addScaledVector(N, 6);
        if (castOn(skin, from, back, hit)) last.copy(hit);
        else last.copy(from).addScaledVector(N, -6.4);
        out.copy(last).addScaledVector(N, q.lift ?? 0.035);
        return { c: '#ffffff', r: rig && rig.at ? rig.at(out) : undefined };
      });
      g.setAttribute('aFace', new THREE.BufferAttribute(new Float32Array(uv), 4));
      return g;
    });
    const geo = join(parts);
    const u = {
      uFeel: { value: new THREE.Vector4() },
      uWink: { value: new THREE.Vector2() },
      uLook: { value: new THREE.Vector4() },
      uLips: { value: new THREE.Vector4(0, 0.34, 0.8, 0) },
      // 눈동자 꼴(0 둥글, 1 가로 막대) · 홍채 크기 · 반짝임 크기 · 속눈썹
      uEyeK: { value: new THREE.Vector4(style.bar ? 1 : 0, style.iris ?? 0.84, style.spark ?? 1, style.lash ?? 0) },
      // 시각 · 눈꺼풀 기울기 · 선의 진하기 · 눈빛(밤에 스스로 내는 빛)
      uFaceT: { value: new THREE.Vector4(0, 0, 1, style.shine ?? 0.05) },
      uIrisA: { value: col(style.irisA) },
      uIrisB: { value: col(style.irisB) },
      uWhite: { value: col(style.white || '#ffffff') },
      uLid: { value: col(style.lid) },
      uLine: { value: col(style.line) },
      uBlush: { value: col(style.blush) },
      ...(rig ? rig.uniforms : {}),
    };
    this.u = u;
    const move = rig ? rig.pars : 'void rig(inout vec3 p, inout vec3 n) {}';
    this.mesh = new THREE.Mesh(
      geo,
      giantMaterial(`giant-face-${rig ? rig.key : 'plain'}`, {
        uniforms: u,
        pars: `attribute vec4 aFace;\nvarying vec4 vFace;\n${move.replace('void rig(', 'void rigBody(')}\nvoid rig(inout vec3 p, inout vec3 n) { vFace = aFace; rigBody(p, n); }`,
        frag: FACE_FRAG,
        paint: /* glsl */ `
  vec3 fShine = vec3(0.0);
  vec4 fc;
  if (vFace.x < 0.5) fc = drawEye(vFace.zw, vFace.y, vFace.y < 0.0 ? uLook.xy : uLook.zw, fShine);
  else if (vFace.x < 1.5) fc = drawMouth(vFace.zw);
  else fc = vec4(uBlush, 0.78 * (1.0 - smoothstep(0.25, 1.0, length(vFace.zw))));
  if (fc.a < 0.004) discard;
  diffuseColor = vec4(fc.rgb, fc.a);`,
        glow: 'totalEmissiveRadiance += fShine;',
        near: 0.22,
        transparent: true,
        depthWrite: false,
        vertexColors: false,
        roughness: 0.55,
      }),
    );
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.rand = lcg(seed);
    this.name = 'open';
    this.rest = style.rest || 0; // 평소 눈꺼풀(순한 얼굴은 조금 내려와 있다)
    this.restTilt = style.tilt || 0;
    this.cur = [...FEEL.open.eye, FEEL.open.tilt, ...FEEL.open.lips];
    this.target = null;
    this.blinkT = 1.5 + this.rand() * 3;
    this.blink = 0;
    this.winkT = 0;
    this.gaze = [0, 0, 0, 0];
    this.idleT = 0;
    this.idle = [0, 0];
    this.speed = 9;
  }

  get tris() {
    return triCount(this.mesh.geometry);
  }

  // 표정을 바꾼다: sleepy · asleep · open · happy · dizzy · surprised · focus. speed는 바뀌는 빠르기(1/초)
  mood(name, speed = 9) {
    if (!FEEL[name]) return;
    this.name = name;
    this.speed = speed;
  }

  // 바라볼 곳(월드). 넘긴 Vector3를 들고 있으니 움직이면 눈이 따라간다. null이면 혼자 두리번거린다
  look(v) {
    this.target = v;
  }

  // 한쪽 눈을 찡긋한다. side: 화면 오른쪽 눈이 1
  wink(side = 1, sec = 0.7) {
    this.winkS = side;
    this.winkD = this.winkT = sec;
  }

  // toFace(v): 월드 자리를 얼굴이 만들어진 자리(휘기 전)로 옮긴다
  update(dt, t, toFace) {
    const F = FEEL[this.name];
    const k = 1 - exp(-dt * this.speed);
    const c = this.cur;
    for (let i = 0; i < 4; i++) c[i] += (F.eye[i] - c[i]) * k;
    c[4] += (F.tilt - c[4]) * k;
    for (let i = 0; i < 4; i++) c[5 + i] += (F.lips[i] - c[5 + i]) * k;
    // 깜빡임: 3~6초에 한 번, 가끔 두 번 잇는다
    this.blinkT -= dt;
    if (this.blinkT <= 0) {
      this.blink = 1;
      this.blinkT = this.rand() < 0.22 ? 0.28 : 3 + this.rand() * 3;
    }
    this.blink = max(0, this.blink - dt / 0.19);
    const b = sin(PI * clamp(this.blink));
    const u = this.u;
    this.winkT = max(0, this.winkT - dt);
    const wk = this.winkT > 0 ? smooth(0, 0.18, 1 - this.winkT / this.winkD) * smooth(0, 0.22, this.winkT / this.winkD) : 0;
    u.uWink.value.set(this.winkS < 0 ? wk : 0, this.winkS > 0 ? wk : 0);
    const own = this.rest * (1 - max(c[1], c[2], c[3]));
    u.uFeel.value.set(clamp(max(c[0], own, b * (1 - c[1]) * (1 - c[2]))), c[1], c[2], c[3]);
    u.uFaceT.value.x = t % 1000;
    u.uFaceT.value.y = c[4] + this.restTilt * (1 - abs(c[4]) * 2);
    u.uLips.value.set(c[5], c[6], c[7], c[8]);
    // 눈길
    this.idleT -= dt;
    if (this.idleT <= 0) {
      this.idleT = 0.9 + this.rand() * 2.2;
      this.idle[0] = (this.rand() - 0.5) * 1.1;
      this.idle[1] = (this.rand() - 0.35) * 0.6;
    }
    const g = this.gaze;
    const kg = 1 - exp(-dt * 10);
    if (this.target) toFace(_hit.copy(this.target));
    for (let i = 0; i < 2; i++) {
      const e = this.eyes[i];
      let x = this.idle[0];
      let y = this.idle[1];
      if (this.target && e) {
        _t0.copy(_hit).sub(e.c).normalize();
        x = _t0.dot(e.U) * 1.25;
        y = _t0.dot(e.V) * 1.25;
        // 등 뒤에 있으면 그쪽 눈꼬리로 본다
        if (_t0.dot(e.N) < 0) x = sign(x) || 1;
        const l = hypot(x, y);
        if (l > 1) {
          x /= l;
          y /= l;
        }
      }
      g[i * 2] += (x - g[i * 2]) * kg;
      g[i * 2 + 1] += (y - g[i * 2 + 1]) * kg;
    }
    u.uLook.value.set(g[0], g[1], g[2], g[3]);
  }

  api() {
    return { look: (v) => this.look(v), mood: (name, speed) => this.mood(name, speed), wink: (side, sec) => this.wink(side, sec) };
  }
}

// ───────────── 물가 거품 ─────────────
// 큰 몸이 물에 잠긴 줄을 따라 도는 흰 거품 띠(고리 여러 개를 한 번에 그린다). 물결 높이를 그대로 따라가고 바다보다 나중에 그린다.
// 몸과 물이 만나는 자리가 있어야 거인이 물 위에 붙인 그림이 아니라 물에 잠긴 덩어리로 보인다
class Foam {
  constructor(counts) {
    this.rings = [];
    let n = 0;
    const idx = [];
    const uv = [];
    for (const c of counts) {
      this.rings.push({ at: n, n: c });
      // 작은 고리(다리)는 바깥 물결 줄 없이 안쪽 거품만 두른다: 각진 줄이 겹쳐 지저분해진다
      const far = c < 12 ? 0.56 : 1;
      for (let i = 0; i <= c; i++) {
        uv.push(this.rings.length * 3.7 + i * 0.42, 0, this.rings.length * 3.7 + i * 0.42, far);
        if (i < c) {
          const a = n + i * 2;
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      n += (c + 1) * 2;
    }
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    const nr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) nr[i * 3 + 1] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
    g.setAttribute('aFoam', new THREE.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    this.u = { uT: { value: 0 }, uK: { value: 1 } };
    const mat = giantMaterial('giant-foam', {
      uniforms: this.u,
      pars: 'attribute vec2 aFoam;\nvarying vec2 vFoam;\nvoid rig(inout vec3 p, inout vec3 n) { vFoam = aFoam; }',
      frag: 'varying vec2 vFoam;\nuniform float uT;\nuniform float uK;',
      paint: /* glsl */ `
  float fa = vFoam.x;
  float fn = sin(fa * 2.1 + uT * 0.9) * 0.5 + sin(fa * 4.7 - uT * 1.3) * 0.3 + sin(fa * 9.3 + uT * 0.7) * 0.2;
  float fr = vFoam.y;
  float fin = 1.0 - smoothstep(0.30 + 0.13 * fn, 0.38 + 0.15 * fn, fr);
  float fring = smoothstep(0.07, 0.03, abs(fr - 0.70 - 0.07 * fn - 0.06 * sin(uT * 1.1))) * smoothstep(-0.3, 0.3, sin(fa * 1.7 + uT * 0.5));
  diffuseColor = vec4(0.90, 0.97, 1.0, max(fin * 0.9, fring * 0.55) * uK);
  if (diffuseColor.a < 0.01) discard;`,
      vertexColors: false,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      roughness: 0.9,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.renderOrder = 3;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
  }

  // 고리 q의 i번째 점: 안쪽 (x, z)와 바깥 방향 (nx, nz), 띠의 폭 w(거인 기준 좌표)
  put(q, i, x, z, nx, nz, w) {
    const k = (this.rings[q].at + i * 2) * 3;
    const a = this.pos.array;
    a[k] = x - nx * w * 0.12;
    a[k + 2] = z - nz * w * 0.12;
    a[k + 3] = x + nx * w;
    a[k + 5] = z + nz * w;
  }

  // root의 자리·방향·크기로 물결 높이를 읽어 띠를 물 면에 눕힌다. k: 진하기
  settle(root, t, k) {
    this.mesh.visible = k > 0.01;
    if (!this.mesh.visible) return;
    this.u.uT.value = t % 1000;
    this.u.uK.value = k;
    const a = this.pos.array;
    const e = root.matrixWorld.elements;
    const inv = 1 / max(1e-3, hypot(e[4], e[5], e[6]));
    for (let i = 0; i < a.length; i += 3) a[i + 1] = (seaHeight(e[0] * a[i] + e[8] * a[i + 2] + e[12], e[2] * a[i] + e[10] * a[i + 2] + e[14]) + 0.035 - e[13]) * inv;
    this.pos.needsUpdate = true;
  }
}
const triFoam = (f) => triCount(f.mesh.geometry);

// ───────────── 달님이: 엄마 고래 ─────────────
// 3단계의 고래(art/whale.js)를 세 배로 키운 같은 얼굴이다: 큰 둥근 머리, 웃는 입, 분홍 볼, 흰 턱. 빛깔만 달처럼 희고 이마에 초승달이 있다.
// 길이 축 z(코 +8, 꼬리지느러미 -8). 등뼈가 앞뒤로 휘고, 등 위의 물건은 제 자리 마디에 통째로 붙어 간다
const W_LEN = 16;
const W_K = 41;
const W_PROF = [[0.62, -6.6], [0.86, -5.6], [1.35, -4.2], [2.05, -2.6], [2.72, -1.0], [3.18, 0.6], [3.42, 2.2], [3.46, 3.7], [3.3, 5.0], [2.92, 6.1], [2.32, 7.0], [1.5, 7.62], [0.7, 7.92], [0, 8]];
const W_SX = 1.05;
const W_TOP = 0.92;
const W_LOW = 0.8;
const W_Y = 1.5; // 물 위로 올라온 몸 축의 높이
const W_CORNER = 4.7; // 입꼬리(턱의 경첩) 자리
function wRad(z) {
  if (z <= W_PROF[0][1]) return W_PROF[0][0];
  for (let i = 1; i < W_PROF.length; i++) {
    if (z > W_PROF[i][1]) continue;
    // 이웃 점까지 넣은 부드러운 곡선(Catmull-Rom): 옆모습이 각지지 않는다
    const q = (j) => W_PROF[clamp(j, 0, W_PROF.length - 1)];
    const [r1, z1] = q(i - 1);
    const [r2, z2] = q(i);
    const u = (z - z1) / (z2 - z1);
    const m1 = i > 1 ? ((r2 - q(i - 2)[0]) / (z2 - q(i - 2)[1])) * (z2 - z1) : r2 - r1;
    const m2 = i < W_PROF.length - 2 ? ((q(i + 1)[0] - r1) / (q(i + 1)[1] - z1)) * (z2 - z1) : (r2 - r1) * 1.5;
    const u2 = u * u;
    const u3 = u2 * u;
    return max(0, (2 * u3 - 3 * u2 + 1) * r1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * r2 + (u3 - u2) * m2);
  }
  return 0;
}
// 머리 쪽 축은 조금 내려간다: 이마가 둥글게 솟고 입이 낮아 순한 얼굴이 된다
const wAxis = (z) => -0.45 * smooth(3.2, 8, z) - 0.25 * smooth(-3, -6.5, z);
// 입 줄(뒤쪽은 등빛과 배빛의 경계)의 둘레 각: 0 등 꼭대기, π 배. 입꼬리가 올라가 웃는다
const wSeam = (z) => {
  const r = max(0.02, wRad(z));
  const y = lerp(0.95, 0.12, smooth(W_CORNER, 7.5, z)) * smooth(8, 7.5, z);
  const mouth = Math.acos(clamp(y / (r * W_TOP), -1, 1));
  return lerp(1.95, mouth, smooth(2.4, W_CORNER, z));
};
function wSurf(z, phi, out, lift = 0) {
  const r = wRad(z) + lift;
  const y = cos(phi) * r;
  return out.set(sin(phi) * r * W_SX, wAxis(z) + y * (y > 0 ? W_TOP : W_LOW), z);
}
const MOON = { back: '#f1f5ff', saddle: '#a9c1f2', side: '#a9bff0', deep: '#7f9de0', belly: '#ffffff', pleat: '#86aee6', tip: '#5f9cf0', snow: '#ffffff', snowSide: '#cfdcf2', line: '#2a3560', rose: '#c9566a', tongue: '#ff9aa6' };
// aRig: [부위, 몫, 등뼈 자리 z, 덤]. 부위 0 살갗 위쪽 · 1 턱 · 2 입천장 · 3 입바닥 · 4 물건 · 5 나무 · 6 깃발 · 7 가슴지느러미 · 8 눈
const W_PARS = /* glsl */ `
attribute vec4 aRig;
uniform vec4 uMove;
varying vec4 vRig;
varying vec3 vRest;
void turnX(inout vec3 p, float a, vec2 c) { float s = sin(a); float k = cos(a); vec2 q = p.yz - c; p.yz = c + vec2(q.x * k - q.y * s, q.x * s + q.y * k); }
void rig(inout vec3 p, inout vec3 n) {
  vRig = aRig;
  vRest = p;
  float kind = floor(aRig.x + 0.5);
  if (kind == 1.0 || kind == 3.0) {
    float a = uMove.x * aRig.y;
    turnX(p, a, vec2(0.45, ${W_CORNER.toFixed(2)} - 0.5));
    turnX(n, a, vec2(0.0));
  } else if (kind == 5.0) {
    p.x += sin(uMove.z * 1.5 + aRig.z * 2.3) * aRig.y * aRig.y * 0.022;
  } else if (kind == 6.0) {
    float f = aRig.y;
    float w = uMove.z * 6.0 - f * 5.5;
    p.z += sin(w) * 0.20 * f;
    p.y += cos(w * 0.8) * 0.06 * f - f * f * 0.12;
    n = normalize(vec3(-cos(w) * 0.5 * f, 0.0, 1.0)) * sign(n.z + 1e-4);
  } else if (kind == 7.0) {
    float sd = sign(aRig.y);
    float a = uMove.y * sd;
    vec2 c = vec2(2.6 * sd, -1.0);
    float s = sin(a);
    float k = cos(a);
    vec2 q = p.xy - c;
    p.xy = c + vec2(q.x * k - q.y * s, q.x * s + q.y * k);
    n.xy = vec2(n.x * k - n.y * s, n.x * s + n.y * k);
  }
  vec4 P;
  vec3 S;
  vec4 U;
  spineAt(0.0, (aRig.z + 8.0) / 16.0, P, S, U);
  vec3 T = cross(S, U.xyz);
  p = P.xyz + S * p.x + U.xyz * p.y + T * (p.z - aRig.z);
  n = S * n.x + U.xyz * n.y + T * n.z;
}
`;

function whaleSkin() {
  const M = MOON;
  const NZ = 26;
  const zs = [];
  for (let j = 0; j <= NZ; j++) {
    // 코 쪽을 촘촘히
    const v = j / NZ;
    zs.push(-6.6 + 14.6 * (1 - (1 - v) ** 1.55));
  }
  // 위쪽: 등빛에서 옆구리 하늘빛으로
  const up = sheet(18, NZ, (u, v, out, i, j) => {
    const z = zs[j];
    const m = wSeam(z);
    const phi = lerp(-m, m, u);
    wSurf(z, phi, out);
    const h = cos(phi);
    const low = smooth(0.62, -0.25, h);
    // 등은 아기 고래의 남색이 달빛에 바랜 하늘빛이고 얼굴로 갈수록 희어진다: 흰 눈·흰 얼굴과 몸이 갈린다
    const back = mixc(M.back, M.saddle, smooth(5.0, 2.2, z));
    const c = mixc(mixc(back, M.side, low), M.deep, smooth(0.1, -0.5, h) * 0.55 + smooth(-3.6, -6.6, z) * 0.35);
    return { c: mixc(c, M.belly, smooth(4.6, 7.4, z) * smooth(0.55, 0.05, h) * 0.55), r: [0, 0, z, (m - abs(phi)) * max(0.02, wRad(z))] };
  }, { flip: true });
  // 아래쪽(턱과 배): 희고 푸른 주름이 진다(주름은 셰이더가 긋는다)
  const low = sheet(16, NZ, (u, v, out, i, j) => {
    const z = zs[j];
    const m = wSeam(z);
    const phi = lerp(m, TAU - m, u);
    wSurf(z, phi, out);
    const s = min(phi - m, TAU - m - phi) * max(0.02, wRad(z));
    const c = mixc(mixc(M.deep, M.side, smooth(-6, -1, z)), M.belly, smooth(-3.5, 1.5, z) * lerp(smooth(0.1, 1.5, s), 1, smooth(1.5, 4.5, z)));
    return { c, r: [1, smooth(W_CORNER - 0.6, W_CORNER + 0.5, z), z, s] };
  }, { flip: true });
  // 입속: 위턱에 붙은 입천장과 아래턱에 붙은 혀
  const inside = (jaw) => sheet(10, 9, (u, v, out) => {
    const z = lerp(W_CORNER - 0.35, 7.96, v);
    const m = wSeam(z);
    const x = (u * 2 - 1);
    wSurf(z, m, out, -0.05);
    const w = abs(out.x);
    const y = out.y;
    const deep = (1 - x ** 4) * smooth(8, 6.6, z);
    const tongue = exp(-((x / 0.55) ** 2)) * smooth(W_CORNER, 5.4, z) * smooth(7.9, 7.0, z);
    out.set(x * w, jaw ? y - deep * 0.85 + tongue * 0.62 : y + deep * 0.75, z);
    return { c: jaw ? mixc(M.rose, M.tongue, tongue * 1.3) : mixc('#8c2f48', '#5a1c34', deep), r: [jaw ? 3 : 2, jaw ? smooth(W_CORNER - 0.6, W_CORNER + 0.5, z) : 0, z, 9] };
  }, { flip: !jaw });
  const parts = [weld(join([up, low])), inside(false), inside(true)];
  return { parts, face: [up, low] };
}

function whaleFins() {
  const M = MOON;
  const out = [];
  // 가슴지느러미: 길고 둥근 노. 끝은 아기 고래의 하늘빛이다
  for (const s of [-1, 1]) {
    for (const top of [1, -1]) {
      out.push(sheet(10, 4, (u, v, p) => {
        const x = u * 3.4;
        const wide = 1.45 * sqrt(max(0, 1 - abs(u * 1.5 - 0.5) ** 2.6)) + 0.02;
        const c = (v * 2 - 1) * wide;
        const th = 0.3 * (1 - u * 0.6) * sqrt(max(0, 1 - (v * 2 - 1) ** 2));
        p.set(s * (2.5 + x * 0.86), -1.0 + top * th - 0.16 * u * u, 1.9 - x * 0.72 + c * 0.86 - 0.3 * u * u);
        return { c: top > 0 ? mixc(mixc(M.side, M.back, smooth(0, 0.3, u) * 0.6), M.tip, smooth(0.3, 0.95, u)) : mixc(M.belly, M.tip, smooth(0.6, 1, u) * 0.6), r: [7, s, 1.9, 9] };
      }, { flip: (s > 0) === (top > 0) ? true : false }));
    }
  }
  // 꼬리지느러미: 하트처럼 벌어진 두 잎
  for (const top of [1, -1]) {
    out.push(sheet(20, 5, (u, v, p) => {
      const x = u * 2 - 1;
      const a = abs(x);
      const lead = -6.05 - 1.5 * a ** 1.7;
      const chord = (1.75 - 0.75 * exp(-((a / 0.16) ** 2))) * sqrt(max(0, 1 - a ** 3.2)) + 0.03;
      const th = (0.34 * (1 - a) + 0.08) * sqrt(max(0, 1 - (v * 2 - 1) ** 2));
      p.set(x * 3.7, -0.25 + top * th + a * a * 0.22, lead - v * chord);
      return { c: top > 0 ? mixc(mixc(M.side, M.back, 0.35 + 0.4 * smooth(0, 0.5, a)), M.tip, smooth(0.35, 1, v * 0.55 + a * 0.55)) : mixc(M.belly, M.pleat, 0.35), r: [0, 0, p.z, 9] };
    }, { flip: top < 0 }));
  }
  // 등지느러미: 뒤로 누운 작은 돌기
  const dor = new THREE.SphereGeometry(1, 8, 6);
  dor.scale(0.2, 0.62, 0.62);
  dor.rotateX(-0.6);
  dor.translate(0, wAxis(-3.7) + wRad(-3.7) * W_TOP + 0.1, -3.7);
  out.push(dress(dor, (p, n) => mixc(M.side, M.tip, smooth(-0.2, 0.8, n.y)), [4, 0, -3.7, 9]));
  return out;
}

// 등 위의 섬: 눈, 전나무 다섯, 부러진 돛대와 찢긴 깃발, 갈매기 둥지, 바위
function whaleIsland() {
  const M = MOON;
  const out = [];
  const top = (x, z) => {
    const r = wRad(z);
    return wAxis(z) + W_TOP * sqrt(max(0, r * r - (x / W_SX) ** 2));
  };
  // 눈: 가장자리가 울퉁불퉁한 두툼한 이불
  out.push(sheet(18, 14, (u, v, p) => {
    const a = u * 2 - 1;
    const z = lerp(-4.3, 3.3, v);
    const e = v * 2 - 1;
    const wob = 1 + 0.12 * sin(z * 2.3 + 1) + 0.09 * sin(z * 4.9 + a * 2);
    const half = 1.02 * sqrt(max(0.02, 1 - abs(e) ** 3)) * wob;
    const zz = z + 0.3 * sin(a * 6.5 + 0.7) * (1 - abs(a) * 0.3) * abs(e) ** 2 * sign(e);
    const rim = min(1, (1 - a * a) * 3.2) * min(1, (1 - e * e) * 3.6);
    const th = -0.12 + 0.5 * sqrt(max(0, rim)) + 0.13 * sin(a * 5 + z * 1.7) * rim;
    wSurf(zz, a * half, p, th);
    return { c: mixc(M.snowSide, M.snow, smooth(0.05, 0.75, rim)), r: [4, 0, zz, 9] };
  }, { flip: true }));
  // 머리에 얹힌 눈 한 줌은 이마 초승달을 가리지 않게 숨구멍 뒤에만
  const pine = (x, z, h, seed) => {
    const y = top(x, z) + 0.2;
    const trunk = new THREE.CylinderGeometry(0.09 * h, 0.12 * h, 0.5 * h, 6, 1, true);
    trunk.translate(x, y + 0.1 * h, z);
    out.push(dress(trunk, () => '#7d5a43', [4, 0, z, 9]));
    for (let k = 0; k < 3; k++) {
      const r = (0.62 - k * 0.16) * h * 0.62;
      const hh = (0.62 - k * 0.07) * h * 0.72;
      const y0 = (0.22 + k * 0.27) * h;
      const c = new THREE.ConeGeometry(r, hh, 8, 1);
      c.rotateY(seed + k * 0.5);
      c.translate(x, y + y0 + hh / 2, z);
      out.push(dress(c, (q, n) => (n.y < -0.5 ? '#1d4552' : mixc('#1f6a66', '#3f9a86', (q.y - y - y0) / hh)), (q, n) => [5, q.y - y, z, n.y < -0.5 ? 0 : 1 + (q.y - y - y0) / hh]));
    }
  };
  pine(-1.95, 1.1, 2.5, 0.3);
  pine(1.95, 0.5, 2.1, 1.7);
  pine(-1.8, -1.7, 2.0, 2.9);
  pine(1.45, -2.0, 2.45, 4.1);
  pine(-0.25, -3.35, 1.7, 5.2);
  // 돛대: 조금 기울었다. 가로대와 삭구, 찢긴 깃발
  const wood = '#9a6a4a';
  const mz = 0.95;
  const mx = 0.55;
  const my = top(mx, mz) + 0.1;
  const rod = (a, b, r0, r1, c) => {
    const d = _d.copy(b).sub(a);
    const len = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, 6, 1);
    g.translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    g.translate(a.x, a.y, a.z);
    out.push(dress(g, (p, n) => mixc(c, '#ffffff', smooth(0.6, 1, n.y) * 0.6), [4, 0, mz, 9]));
  };
  const head = V(mx + 0.42, my + 3.7, mz - 0.1);
  rod(V(mx, my - 0.3, mz), head, 0.15, 0.09, wood);
  rod(V(mx - 0.75, my + 2.42, mz + 0.05), V(mx + 1.4, my + 2.66, mz - 0.1), 0.075, 0.06, wood);
  rod(V(mx - 0.72, my + 2.42, mz), V(mx - 1.1, my + 0.1, mz + 0.5), 0.025, 0.025, '#d8c39a');
  rod(V(mx + 1.34, my + 2.6, mz), V(mx + 1.5, my + 0.05, mz + 0.4), 0.025, 0.025, '#d8c39a');
  out.push(sheet(9, 4, (u, v, p) => {
    const torn = u > 0.6 ? 1 - 0.55 * abs(((v * 2.0) % 1) - 0.5) * 2 * (u - 0.6) * 2.5 : 1;
    p.set(head.x + 0.05 + u * 1.75 * torn, head.y - 0.08 - v * 1.0 * (1 - 0.15 * u), head.z);
    return { c: v < 0.34 || v > 0.67 ? '#e8505a' : '#fff4e2', r: [6, u, mz, 9] };
  }));
  // 갈매기 둥지: 둥근 짚 바구니와 앉은 갈매기, 알 둘
  const nx = 1.5;
  const nz = 3.75;
  const ny = top(nx, nz) + 0.32;
  const nest = new THREE.TorusGeometry(0.46, 0.2, 6, 12);
  nest.rotateX(PI / 2);
  nest.translate(nx, ny + 0.08, nz);
  out.push(dress(nest, (p, n) => mixc('#8f6536', '#dcb277', 0.5 + 0.5 * sin(p.x * 31 + p.z * 27 + p.y * 19)), [4, 0, nz, 9]));
  const ball = (r, sx, sy, sz, x, y, z, c, ws = 8, hs = 6) => {
    const g = new THREE.SphereGeometry(r, ws, hs);
    g.scale(sx, sy, sz);
    g.translate(nx + x, ny + y, nz + z);
    out.push(dress(g, typeof c === 'function' ? c : () => c, [5, 0.4, nz, 9]));
  };
  ball(0.36, 0.95, 0.85, 1.25, 0, 0.32, -0.05, (p, n) => (n.y > 0.35 && p.z < nz + 0.1 ? '#9fb0c8' : '#ffffff'));
  ball(0.23, 1, 1, 1, 0, 0.72, 0.24, '#ffffff');
  ball(0.09, 0.8, 0.7, 1.9, 0, 0.68, 0.5, '#ffb03a', 6, 4);
  for (const s of [-1, 1]) ball(0.045, 1, 1, 1, s * 0.14, 0.78, 0.41, '#1b2030', 5, 4);
  // 따개비 바위: 섬일 때는 바위, 깨어나면 따개비로 읽힌다
  for (const [x, z, r, sd] of [[-2.5, 2.9, 0.5, 1], [2.75, 1.7, 0.42, 2], [-2.45, -0.4, 0.4, 3], [2.55, -0.9, 0.5, 4], [0.7, -4.6, 0.32, 5]]) {
    const g = new THREE.CylinderGeometry(r * 0.52, r, r * 0.95, 7, 1);
    g.rotateY(sd);
    g.rotateZ(-x * 0.26);
    g.translate(x, top(x, z) + 0.12, z);
    out.push(dress(g, (p, n) => (n.y > 0.8 ? '#eef3fb' : mixc('#7c89a8', '#a9b6d2', 0.5 + 0.5 * sin(p.y * 9 + p.x * 7))), [4, 0, z, 9]));
  }
  // 숨구멍
  const hole = new THREE.SphereGeometry(0.34, 8, 5);
  hole.scale(1.35, 0.35, 0.8);
  hole.translate(0, wAxis(W_BLOW) + wRad(W_BLOW) * W_TOP - 0.02, W_BLOW);
  out.push(dress(hole, () => '#6f86bd', [4, 0, W_BLOW, 9]));
  return out;
}
const W_BLOW = 4.45;

// 얼음 덩이 셋(목·등·꼬리 뿌리)을 한 번에 그린다: 덩이마다 크기와 빛남을 따로 준다. aRig: [순번, 밑 높이, 등뼈 자리, 가운데 x]
const ICE_AT = [[-0.55, 2.75, 1.0], [-0.6, -0.55, 1.1], [0, -5.15, 0.95]];
function whaleIce() {
  const r = lcg(77);
  const out = [];
  ICE_AT.forEach(([cx, z, size], q) => {
    const rz = wRad(z);
    const base = wAxis(z) + W_TOP * sqrt(max(0, rz * rz - (cx / W_SX) ** 2)) - (q === 2 ? 0.55 : 0.25);
    const n = q === 2 ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1)) * TAU + 0.5;
      const big = i === n - 1;
      const w = (big ? 0.95 : 0.52 + r() * 0.22) * size;
      const h = (big ? 2.3 : 1.05 + r() * 0.7) * size;
      const d = big ? 0 : (q === 2 ? 1.15 : 1.0) * size;
      const g = new THREE.CylinderGeometry(w * 0.55, w, h, 6, 1);
      // 윗면을 비스듬히 깎고 바깥으로 눕힌다
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setY(k, p.getY(k) + p.getX(k) * 0.55 + p.getZ(k) * 0.2);
      g.translate(0, h / 2 - 0.2, 0);
      g.rotateY(r() * 6);
      if (!big) g.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V(sin(a), 0, -cos(a)), -0.55));
      g.translate(cx + cos(a) * d, base, z + sin(a) * d);
      out.push(dress(g, (v) => mixc('#3f9df0', '#dff7ff', smooth(base, base + 2.0 * size, v.y)), [q, base, z, cx]));
    }
  });
  return join(out);
}
const ICE_RIG = (spine) => /* glsl */ `
attribute vec4 aRig;
uniform vec3 uIce;
uniform vec3 uHeat;
varying float vHeat;
${spine}
void rig(inout vec3 p, inout vec3 n) {
  int q = int(aRig.x + 0.5);
  vec3 c = vec3(aRig.w, aRig.y, aRig.z);
  p = c + (p - c) * uIce[q];
  vHeat = uHeat[q];
  vec4 P;
  vec3 S;
  vec4 U;
  spineAt(0.0, (aRig.z + 8.0) / 16.0, P, S, U);
  vec3 T = cross(S, U.xyz);
  p = P.xyz + S * p.x + U.xyz * p.y + T * (p.z - aRig.z);
  n = S * n.x + U.xyz * n.y + T * n.z;
}
`;

// 물기둥: 기둥은 높이만큼 늘고, 꼭대기에서 다섯 줄기가 야자수처럼 둥글게 말려 떨어지고, 물방울이 튄다.
// aRig: [기둥 0 · 줄기 1 · 물방울 2, 길이 몫, 둘레 각(물방울은 위상), 물방울 크기]
function spoutGeometry() {
  const parts = [sheet(10, 6, (u, v, out) => {
    const a = u * TAU;
    out.set(cos(a), v, sin(a));
    return { c: mixc('#bfe6ff', '#ffffff', v), r: [0, v, a, 0] };
  }, { flip: true })];
  for (let q = 0; q < 5; q++) {
    const a0 = (q / 5) * TAU + 0.3;
    const big = 1 - (q % 2) * 0.16;
    const path = (v) => [0.1 + 1.75 * v ** 0.85 * big, (0.1 + 2.7 * v - 3.0 * v * v) * big];
    parts.push(sheet(6, 6, (u, v, out) => {
      const [r, y] = path(v);
      const [r2, y2] = path(v + 0.01);
      const l = hypot(r2 - r, y2 - y);
      const tr = (r2 - r) / l;
      const ty = (y2 - y) / l;
      const b = u * TAU;
      // 끝이 물방울처럼 통통하게 맺힌다
      const w = (0.36 - 0.14 * v + 0.22 * smooth(0.45, 0.8, v)) * sqrt(max(0, 1 - clamp((v - 0.66) / 0.34) ** 2));
      const er = r - ty * cos(b) * w;
      const ey = y + tr * cos(b) * w;
      const side = sin(b) * w;
      out.set(cos(a0) * er - sin(a0) * side, ey, sin(a0) * er + cos(a0) * side);
      return { c: mixc('#ffffff', '#bfe4ff', smooth(0.3, 1, v) * (0.5 - 0.5 * cos(b))), r: [1, v, a0, 0] };
    }));
  }
  const dome = new THREE.SphereGeometry(0.46, 8, 5);
  dome.translate(0, 0.28, 0);
  parts.push(dress(dome, () => '#ffffff', [1, 0, 0, 0]));
  for (let i = 0; i < 12; i++) {
    const d = new THREE.OctahedronGeometry(1, 0);
    parts.push(dress(d, () => (i % 3 ? '#e6f6ff' : '#ffffff'), [2, hash(i + 3), (i / 12) * TAU + hash(i) * 0.4, 0.09 + hash(i + 9) * 0.09]));
  }
  return join(parts);
}
function makeSpoutMesh() {
  const u = { uJet: { value: new THREE.Vector4(0, 1, 0, 0) } }; // 높이, 굵기, 시각
  const pars = /* glsl */ `
attribute vec4 aRig;
uniform vec4 uJet;
varying vec4 vJet;
void rig(inout vec3 p, inout vec3 n) {
  vJet = aRig;
  float a = aRig.z;
  float v = aRig.y;
  float t = uJet.z;
  float k = uJet.y;
  vec2 d = vec2(cos(a), sin(a));
  if (aRig.x < 0.5) {
    float r = (0.44 - 0.14 * v + 0.04 * sin(v * 9.0 - t * 11.0 + a * 2.0)) * k;
    p = vec3(d.x * r, v * uJet.x, d.y * r);
    n = vec3(d.x, 0.0, d.y);
  } else if (aRig.x < 1.5) {
    p *= k * (1.0 + 0.05 * sin(t * 7.0 + a * 2.0));
    p.y += uJet.x + 0.10 * v * sin(t * 8.0 + a * 3.0) * k;
  } else {
    float f = fract(t * 0.9 + v);
    float r = 0.5 + 2.1 * f;
    p = p * aRig.w * (1.0 - f * f) * k + vec3(d.x * r, uJet.x / k + 0.6 + 2.2 * f - 4.6 * f * f, d.y * r) * k;
  }
}
`;
  const mat = giantMaterial('giant-spout', {
    uniforms: u,
    pars,
    frag: 'varying vec4 vJet;\nuniform vec4 uJet;',
    paint: /* glsl */ `
  if (vJet.x < 1.5) {
    // 물살 무늬가 흘러 올라간다
    float jl = vJet.x < 0.5 ? vJet.y * max(uJet.x, 1.0) * 0.8 : vJet.y * 2.2;
    float js = vJet.x < 0.5 ? sin(vJet.z * 4.0 + sin(jl * 2.0) * 0.8) : 0.4;
    float jf = sin(jl * 4.2 - uJet.z * 13.0 + js * 1.8);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.72, 1.0), smoothstep(0.25, 0.55, jf) * 0.42);
  }`,
    glow: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.8, 0.95, 1.0) * 0.34;',
    roughness: 0.4,
  });
  const mesh = new THREE.Mesh(spoutGeometry(), mat);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.visible = false;
  return { mesh, u };
}

const WHALE_FRAG = /* glsl */ `
varying vec4 vRig;
varying vec3 vRest;
uniform vec4 uMark;
`;
const WHALE_PAINT = /* glsl */ `
  float wk = floor(vRig.x + 0.5);
  if (wk == 1.0) {
    // 턱과 배의 주름: 코끝으로 모이는 부드러운 푸른 줄
    float ang = atan(vRest.x, -(vRest.y + 0.35)) * 7.6;
    float gf = abs(fract(ang) - 0.5);
    float gw = fwidth(ang) * 0.8;
    float gl = smoothstep(0.17 + gw, 0.11 - gw * 0.5, gf) * smoothstep(-1.5, 2.0, vRest.z) * smoothstep(0.32, 0.62, vRig.w) * smoothstep(7.98, 7.6, vRest.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.38, 0.86), gl * 0.72);
  }
  if (wk < 1.5) {
    // 입 줄: 웃는 입꼬리까지. 끝은 볼우물처럼 둥글게 맺힌다
    float lw = 0.085 * smoothstep(${(W_CORNER - 0.25).toFixed(2)}, ${(W_CORNER + 0.5).toFixed(2)}, vRest.z);
    float ld = abs(vRig.w);
    float le = fwidth(vRig.w);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.035, 0.115), (1.0 - smoothstep(lw - le, lw + le, ld)) * step(0.001, lw) * uMark.y);
  }
  if (wk == 5.0 && vRig.w > 1.0) {
    // 가지마다 얹힌 눈
    float sf = vRig.w - 1.0 + 0.07 * sin(vRest.x * 9.0) + 0.07 * cos(vRest.z * 11.0 + vRest.x * 4.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.97, 1.0), smoothstep(0.36, 0.42, sf));
  }
  if (wk < 1.5 && uMark.z > 0.0) {
    // 섬일 때: 살갗이 눈밭으로 보인다(바람결 줄무늬와 푸른 그늘)
    float dr = sin(vRest.x * 1.9 + sin(vRest.z * 1.4) * 1.3) * sin(vRest.z * 2.3 + vRest.x * 0.7);
    vec3 sn = mix(vec3(0.70, 0.79, 0.93), vec3(0.95, 0.97, 1.0), smoothstep(-0.45, 0.1, dr));
    // 물에 잠긴 아래쪽은 빙산 밑동 같은 맑은 청록이다
    sn = mix(vec3(0.20, 0.72, 0.86), sn, smoothstep(0.7, 1.7, vRest.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, sn, uMark.z);
  }
  if (wk == 0.0 && vRest.y > 0.0) {
    // 이마의 초승달
    vec2 q = vec2(vRest.x, (vRest.z - 6.05) * 1.22);
    q = mat2(0.88, 0.47, -0.47, 0.88) * q;
    float me = fwidth(q.x) + fwidth(q.y);
    float m = max(length(q) - 0.66, 0.60 - length(q - vec2(0.33, 0.10)));
    moonMark = (1.0 - smoothstep(-me, me, m)) * uMark.x;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.72, 0.20), moonMark);
  }`;

export const makeMotherWhale = () => aside(buildMotherWhale);
function buildMotherWhale() {
  const spine = new Spine(1, W_K);
  const u = {
    uSpine: { value: spine.tex },
    uMove: { value: new THREE.Vector4() }, // 턱 벌림(라디안), 지느러미, 시각, 숨
    uMark: { value: new THREE.Vector4(1, 1, 0, 0) }, // 초승달, 입 줄
  };
  const pars = spine.pars + W_PARS;
  const skin = whaleSkin();
  const geo = join([...skin.parts, ...whaleFins(), ...whaleIsland()]);
  const root = new THREE.Group();
  const body = solid(
    geo,
    giantMaterial('giant-whale', {
      uniforms: u,
      pars,
      frag: WHALE_FRAG,
      paint: `float moonMark = 0.0;${WHALE_PAINT}`,
      // 달처럼 희미하게 스스로 빛난다(밤 바다에서 등불 배율만큼 밝아진다)
      glow: 'totalEmissiveRadiance += vec3(1.0, 0.66, 0.2) * moonMark * 0.12 + diffuseColor.rgb * vec3(0.8, 0.88, 1.0) * (vRig.x < 4.5 ? 0.085 : 0.02);',
      side: THREE.DoubleSide,
      roughness: 0.5,
    }),
    giantDepth('giant-whale', u, pars),
  );
  root.add(body);
  const eyeAt = V(0, 0.05, 4.3);
  const face = new Face(
    skin.face,
    [
      ...[-1, 1].map((s) => ({ kind: 0, side: s, o: eyeAt, az: 50 * s, el: 24, w: 1.12, h: 1.3, lift: 0.045 })),
      ...[-1, 1].map((s) => ({ kind: 2, side: s, o: V(0, -0.2, 4.4), az: 57 * s, el: 1, w: 0.66, h: 0.44, lift: 0.04 })),
    ],
    { irisA: '#1c2c63', irisB: '#5fa8ff', white: '#ffffff', lid: '#b9c8f0', line: '#1a2148', blush: '#ff9db4', iris: 0.9, lash: 1, rest: 0.08, tilt: -0.1, shine: 0.05 },
    { key: 'whale', uniforms: u, pars, at: (p) => [8, 0, p.z, 0] },
    101,
  );
  root.add(face.mesh);
  const iceU = { uSpine: u.uSpine, uIce: { value: V(1, 1, 1) }, uHeat: { value: V() } };
  const icePars = ICE_RIG(spine.pars);
  const ice = solid(
    whaleIce(),
    giantMaterial('giant-ice', {
      uniforms: iceU,
      pars: icePars,
      frag: 'varying float vHeat;',
      lit: /* glsl */ `
  float iRim = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  diffuseColor.a = mix(0.62, 0.96, smoothstep(0.15, 0.75, iRim));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.98, 1.0), smoothstep(0.45, 0.95, iRim) * 0.7);`,
      glow: 'totalEmissiveRadiance += vec3(0.16, 0.55, 0.95) * (0.10 + iRim * 0.25) + vec3(1.0, 0.86, 0.45) * vHeat * (0.35 + iRim * 0.9);',
      transparent: true,
      flatShading: true,
      roughness: 0.18,
    }),
    giantDepth('giant-ice', iceU, icePars),
  );
  ice.castShadow = false;
  ice.renderOrder = 1;
  root.add(ice);
  const spout = makeSpoutMesh();
  root.add(spout.mesh);
  const foam = new Foam([60]);
  root.add(foam.mesh);

  const pose = { tail: 0.2, mouth: 0, chin: 0, spout: 0, breath: 0, arch: 0, turn: 0, fin: 0 };
  let island = 0;
  const iceK = [1, 1, 1];
  const heat = [0, 0, 0];
  const spots = { tail: V(), head: V(), back: V(), blow: V(), mouth: V(), ride: V(), ice: [V(), V(), V()] };
  const P = V();
  const S = V();
  const N = V();
  const T = V();
  const cent = Array.from({ length: W_K }, () => V());
  // 휘기 전 몸의 자리 (x, y, z) → 지금 자세의 root 기준 자리
  const at = (x, y, z, out) => {
    const s = (z + 8) / 16;
    spine.read(0, s, 0, out);
    spine.read(0, s, 1, S);
    spine.read(0, s, 2, N);
    return out.addScaledVector(S, x).addScaledVector(N, y);
  };
  const crown = (z) => wAxis(z) + wRad(z) * W_TOP;
  const rise = 3.0; // 섬일 때 가라앉는 깊이
  let time = 0;
  function solve() {
    const p = pose;
    const wake = 1 - island;
    const br = sin(time * 0.85) * 0.5 + 0.5;
    const y0 = W_Y - island * rise - p.chin * 0.3 + (0.09 * sin(time * 0.7) + p.breath * 0.35) * (1 - island * 0.7);
    const swim = 0.05 * wake;
    const pitch = (z) =>
      0.19 * smooth(-2, -6, z) -
      p.tail * (1.5 * smooth(-0.9, -5.6, z) + 0.45 * smooth(-5.4, -7, z)) +
      swim * sin(time * 1.15 + z * 0.42) * smooth(-1, -6, z) -
      (p.chin * 0.3 + island * 0.2) * smooth(1.2, 5.5, z) +
      island * 0.12 * smooth(-2, -6, z) +
      p.mouth * 0.19 * smooth(0.5, 5.5, z) +
      (0.15 + 0.025 * sin(time * 0.7 + 0.6)) * wake * smooth(1.5, 5.5, z) -
      p.arch * 0.085 * z;
    const yaw = (z) => p.turn * 0.075 * z + 0.02 * wake * sin(time * 0.6) * smooth(-1, -7, z);
    const ds = W_LEN / (W_K - 1);
    const c0 = Math.round((1.2 + 8) / ds);
    const put = (i) => {
      const z = -8 + i * ds;
      const a = pitch(z);
      const b = yaw(z);
      S.set(cos(b), 0, -sin(b));
      N.set(-sin(a) * sin(b), cos(a), -sin(a) * cos(b));
      spine.put(0, i, cent[i], S, N);
    };
    const step = (i, d) => {
      const z = -8 + (i + d * 0.5) * ds;
      const a = pitch(z);
      const b = yaw(z);
      T.set(sin(b) * cos(a), sin(a), cos(b) * cos(a));
      cent[i + d].copy(cent[i]).addScaledVector(T, d * ds);
    };
    cent[c0].set(0, y0, -8 + c0 * ds);
    for (let i = c0; i < W_K - 1; i++) step(i, 1);
    for (let i = c0; i > 0; i--) step(i, -1);
    for (let i = 0; i < W_K; i++) put(i);
    spine.upload();
    u.uMove.value.set(p.mouth * 0.6, -0.1 + 0.16 * sin(time * 0.8) * wake + p.fin * 0.8 - island * 0.5, time % 1000, br * 0.5 + p.breath);
    u.uMark.value.set(1 - island, 1 - island * 0.85, island, 0);
    face.u.uFaceT.value.z = 1 - island * 0.72;
    iceU.uIce.value.set(max(1e-3, iceK[0]), max(1e-3, iceK[1]), max(1e-3, iceK[2]));
    const beat = 0.65 + 0.35 * sin(time * 4.2);
    iceU.uHeat.value.set(heat[0] * beat, heat[1] * beat, heat[2] * beat);
    ice.visible = iceK[0] + iceK[1] + iceK[2] > 0.01;
    at(0, 0.3, -5.9, spots.tail);
    at(0, crown(5.4), 5.4, spots.head);
    at(0, crown(-0.6), -0.6, spots.back);
    at(0, crown(W_BLOW), W_BLOW, spots.blow);
    at(0, wAxis(7.6), 7.8, spots.mouth);
    at(0, crown(3.0) + 0.15, 3.0, spots.ride);
    ICE_AT.forEach(([x, z], i) => at(x, crown(z) + 0.6, z, spots.ice[i]));
    const h = p.spout;
    spout.mesh.visible = h > 0.02;
    if (spout.mesh.visible) {
      spout.mesh.position.copy(spots.blow);
      spout.u.uJet.value.set(h * 4.6, 0.55 + 0.45 * min(1, h), time % 1000, 0);
    }
  }
  // 몸이 물 면과 만나는 줄. 물 위로 다 나온 마디는 폭이 0이 되어 거품이 저절로 닫힌다
  function shoreline() {
    const half = 30;
    for (let i = 0; i <= 60; i++) {
      const right = i <= half;
      const v = right ? i / half : (60 - i) / half;
      const z = -7.6 + 15.55 * (0.5 - 0.5 * cos(PI * v));
      const f = ((z + 8) / 16) * (W_K - 1);
      const k = min(floor(f), W_K - 2);
      P.copy(cent[k]).lerp(cent[k + 1], f - k);
      const r = wRad(z);
      const h = -(P.y + wAxis(z));
      const q = 1 - (h / max(0.05, r * (h > 0 ? W_TOP : W_LOW))) ** 2;
      const x = q > 0 ? r * W_SX * sqrt(q) : 0;
      const sx = right ? 1 : -1;
      const nose = smooth(4.5, 7.9, z);
      const l = hypot(1 - nose, nose);
      foam.put(0, i, P.x + sx * x, P.z, (sx * (1 - nose)) / l, nose / l, q > 0 ? 1.15 : 0);
    }
  }
  const inv = new THREE.Matrix4();
  const toFace = (v) => {
    inv.copy(root.matrixWorld).invert();
    v.applyMatrix4(inv);
    const s = 13.4 / 16;
    spine.read(0, s, 0, P);
    spine.read(0, s, 1, S);
    spine.read(0, s, 2, N);
    T.crossVectors(S, N);
    v.sub(P);
    return v.set(v.dot(S), v.dot(N), v.dot(T) + 5.4);
  };
  solve();
  return {
    root,
    tris: triCount(geo) + face.tris + triCount(ice.geometry) + triCount(spout.mesh.geometry) + triFoam(foam),
    eyes: face.api(),
    spots,
    at,
    length: W_LEN,
    // tail 0 물 위에 눕힘 ~ 1 하늘로 듦(-0.3이면 물속), mouth 입, chin 턱을 물에 괸다, spout 물기둥 높이(1 = 4.6칸, 더 크게도 된다),
    // ice 얼음 셋을 한꺼번에, breath 들이마셔 부풂, arch 뛰어오를 때 몸이 휨(+면 등이 둥글다), turn 옆으로 휨, fin 가슴지느러미를 듦
    setPose(o) {
      for (const k in pose) if (o[k] !== undefined) pose[k] = o[k];
      if (o.ice !== undefined) iceK.fill(o.ice);
    },
    // 얼음 하나(0 목, 1 등, 2 꼬리)의 크기(0~1)와 빛남(0~1)
    setIce(i, k, glow = 0) {
      iceK[i] = k;
      heat[i] = glow;
    },
    // 1이면 눈 덮인 섬으로 보인다: 몸이 가라앉고 입 줄·초승달·얼굴 선이 옅어진다(눈은 eyes.mood('asleep')로 감긴다)
    setIsland(k) {
      if (k > 0.5 && island <= 0.5) face.mood('asleep');
      island = clamp(k);
    },
    foam: foam.mesh,
    update(dt, t) {
      time = t;
      if (!root.visible) return;
      solve();
      face.update(dt, t, toFace);
      shoreline();
      foam.settle(root, t, clamp(1 - (root.position.y - 1.2)));
    },
  };
}

// ───────────── 먹돌이: 대왕 문어 ─────────────
// 포도주빛 둥근 머리에 크림색 주근깨, 금빛 눈(가로 막대 눈동자). 반짝이는 것을 좋아하는 장난꾸러기라 볼이 통통하고 입이 작다.
// 다리 여덟은 등뼈 텍스처의 여덟 줄이고 그리기 한 번이다. 다리 자세는 뿌리·가운데(지나가는 점)·끝 셋으로 정한다
const O_ARMS = 8;
const O_K = 23; // 다리 하나의 마디 수
const O_R = 0.84; // 다리 뿌리 굵기
const WINE = { top: '#bb2340', mid: '#d83a4e', low: '#ff8a78', web: '#8a1a3c', line: '#3a0a1c' };
// 화면은 늘 이만큼 돌아가 있다(CAMERA.yaw): 얼굴이 카메라를 보고 앞다리 둘이 얼굴 양옆으로 갈라지게 다리와 머리를 미리 돌려 둔다
const O_FACE = -PI / 9;
const ARM_SPOTS = ['base', 'mid', 'tip'];
const ARM_DIALS = ['glow', 'curl', 'roll', 'life'];
const armRad = (s) => O_R * (1 - 0.74 * s ** 0.95);
// 머리 옆모습(반지름, 높이): 물속 치마 → 잘록한 얼굴 → 부푼 정수리
const O_PROF = [[2.55, -1.5], [2.3, -0.8], [2.0, 0.0], [1.95, 0.8], [2.1, 1.7], [2.42, 2.7], [2.64, 3.6], [2.52, 4.4], [2.04, 5.05], [1.2, 5.48], [0, 5.62]];
const O_EYE = 0.5; // 눈의 옆 각도(라디안)
const O_EYE_Y = 2.55;
// 머리 겉면의 한 점: a 둘레 각(0 = 얼굴 앞), y 높이. 정수리는 뒤로 기울고 눈두덩과 볼이 볼록하다
function octoSurf(a, r, y, out) {
  out.set(sin(a) * r, y, cos(a) * r);
  let push = 0;
  const turn = atan2(sin(a), cos(a));
  for (const q of [-1, 1]) {
    push += 0.4 * exp(-(((turn - q * O_EYE) / 0.4) ** 2) - ((y - O_EYE_Y) / 0.95) ** 2);
    push += 0.2 * exp(-(((turn - q * 0.62) / 0.42) ** 2) - ((y - 1.35) / 0.45) ** 2);
  }
  out.x += sin(a) * push;
  out.z += cos(a) * push - 0.42 * smooth(1.8, 5.6, y) ** 1.3;
  return out;
}
let O_CURVE = null;
function octoRad(y) {
  let best = O_CURVE[0];
  for (const p of O_CURVE) if (abs(p.y - y) < abs(best.y - y)) best = p;
  return max(0, best.x);
}
function octoHead() {
  const W = WINE;
  const curve = new THREE.SplineCurve(O_PROF.map(([r, y]) => new THREE.Vector2(r, y)));
  O_CURVE = curve.getSpacedPoints(200);
  const pts = curve.getSpacedPoints(18);
  pts[18].x = 0;
  return sheet(30, 18, (u, v, out, i, j) => {
    const a = u * TAU;
    const { x: r, y } = pts[j];
    octoSurf(a, max(0, r), y, out);
    const turn = atan2(sin(a), cos(a));
    // 눈가와 얼굴 아래는 밝은 산홋빛: 짙은 눈꺼풀 선과 입이 어두운 바다에서도 읽힌다
    let light = 0.62 * exp(-((turn / 0.95) ** 2) - ((y - 1.45) / 0.75) ** 2);
    for (const q of [-1, 1]) light = max(light, 0.95 * exp(-(((turn - q * O_EYE) / 0.46) ** 4) - ((y - O_EYE_Y) / 0.98) ** 4));
    const c = mixc(mixc(W.web, W.mid, smooth(-0.9, 1.0, y)), W.top, smooth(2.6, 5.0, y));
    return { c: mixc(c, W.low, light), r: [0, 0, 0, 0] };
  });
}
// 주근깨 [둘레 각, 높이, 반지름]: 정수리와 옆·뒤에 크고 작게. 얼굴에는 없다
const DOTS = [[-0.35, 5.05, 0.42], [0.5, 5.18, 0.26], [0.16, 4.5, 0.3], [-0.42, 4.24, 0.17], [0.62, 4.4, 0.17], [1.15, 4.4, 0.36], [-1.15, 4.5, 0.3], [-0.95, 3.5, 0.2], [1.12, 3.3, 0.2], [1.6, 3.3, 0.34], [-1.62, 3.3, 0.36], [2.3, 4.2, 0.36], [-2.4, 4.1, 0.34], [2.6, 2.7, 0.34], [-2.5, 2.7, 0.28], [3.14, 3.6, 0.4], [1.75, 2.0, 0.22], [-1.8, 1.95, 0.24]];
const HEAD_PAINT = /* glsl */ `
  vec3 skinGlow = vec3(0.0);
  {
    float dd = 9.0;
    for (int i = 0; i < ${DOTS.length}; i++) dd = min(dd, length(vHead - uDots[i].xyz) - uDots[i].w);
    float de = fwidth(dd);
    float dot1 = 1.0 - smoothstep(-de, de, dd);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.66, 0.38), dot1);
    // 살 속에서 비치는 붉은 기운과 주근깨의 옅은 빛: 푸른 밤빛에 갈색으로 죽지 않는다
    skinGlow = diffuseColor.rgb * mix(vec3(0.07, 0.05, 0.05), vec3(0.14), dot1);
  }`;

const ARM_PARS = /* glsl */ `
attribute vec4 aRig;
uniform vec4 uSeat;
varying vec4 vArm;
varying vec4 vLit;
void rig(inout vec3 p, inout vec3 n) {
  vec4 P;
  vec3 S;
  vec4 U;
  vArm = vec4(p.xy, aRig.w, aRig.y);
  vLit = vec4(0.0, aRig.x, aRig.z, 0.0);
  if (aRig.z < 0.5) {
    spineAt(aRig.x, aRig.y, P, S, U);
    vLit.x = U.w;
    vec3 T = cross(S, U.xyz);
    p = P.xyz + (S * p.x + U.xyz * p.y) * P.w + T * p.z;
    n = normalize(S * n.x + U.xyz * n.y + T * n.z);
  } else {
    // 그네 의자: 다리 끝에 매달려 늘 아래로 늘어지고, 돌면 바깥으로 벌어진다
    spineAt(aRig.x, 0.97, P, S, U);
    vec2 o = normalize(P.xz + 1e-4);
    vec3 up = normalize(vec3(-o.x * uSeat.y, 1.0, -o.y * uSeat.y));
    vec3 out3 = normalize(vec3(o.x, 0.0, o.y) - up * dot(vec3(o.x, 0.0, o.y), up));
    vec3 side = cross(up, out3);
    p = P.xyz + (side * p.x + up * p.y + out3 * p.z) * uSeat.x;
    n = side * n.x + up * n.y + out3 * n.z;
  }
}
`;
const ARM_FRAG = 'varying vec4 vArm;\nvarying vec4 vLit;\nuniform vec4 uSeat;\nuniform vec4 uArmT;';
// 다리 겉면: 위는 포도주빛, 배 쪽은 옅은 살구빛에 빨판 두 줄. 빨판 크기는 굵기를 따라 줄어든다(vArm.z는 굵기로 나눈 길이)
const ARM_PAINT = /* glsl */ `
  vec3 armGlow = vec3(0.0);
  if (vLit.z < 0.5) {
    float an = atan(vArm.x, -vArm.y);
    float aa = abs(an);
    float under = 1.0 - smoothstep(0.95, 1.12, aa);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.42, 0.30), under);
    float row = an < 0.0 ? 0.0 : 0.5;
    float cell = fract(vArm.z / 0.92 + row) - 0.5;
    float d = length(vec2((aa - 0.47) * 1.02, cell * 0.92)) / 0.42;
    float e = fwidth(d);
    float ring = (1.0 - smoothstep(1.0 - e, 1.0 + e, d)) * step(0.02, vArm.w) * step(vArm.w, 0.96);
    vec3 cup = mix(vec3(1.0, 0.82, 0.60), vec3(0.72, 0.16, 0.18), 1.0 - smoothstep(0.38, 0.50, d));
    diffuseColor.rgb = mix(diffuseColor.rgb, cup, ring);
    diffuseColor.rgb *= 1.0 - 0.35 * (1.0 - smoothstep(1.0, 1.35, d)) * (1.0 - ring) * under;
    // 등 쪽 주근깨
    float who = floor(vLit.y + 0.5);
    float id = floor(vArm.z / 1.7 + who * 0.37);
    float hs = fract(sin(id * 12.9898 + who * 78.233) * 437.585);
    float fd = length(vec2((3.14159 - aa) * sign(an) - (hs - 0.5) * 1.1, (fract(vArm.z / 1.7 + who * 0.37) - 0.5) * 1.7)) - 0.16 - 0.16 * hs;
    float fe = fwidth(fd);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.63, 0.36), (1.0 - smoothstep(-fe, fe, fd)) * step(0.34, hs) * step(1.5, aa) * (1.0 - smoothstep(0.55, 0.8, vArm.w)));
    // 약점: 다리 가운데가 안에서부터 달아오르고 빨판이 등불처럼 켜진다
    float mid = exp(-pow((vArm.w - 0.55) / 0.17, 2.0));
    float beat = 0.72 + 0.28 * sin(uArmT.x * 5.0);
    armGlow = (vec3(1.0, 0.62, 0.22) * mid * 0.55 + vec3(1.0, 0.84, 0.42) * ring * (0.35 + mid) * smoothstep(0.35, 0.6, d)) * vLit.x * beat;
    // 놀이기구가 되면 등에 알전구가 줄지어 켜진다
    float bc = vArm.z / 1.25;
    float bd = length(vec2(3.14159 - aa, (fract(bc) - 0.5) * 1.25)) / 0.19;
    float bulb = (1.0 - smoothstep(0.85, 1.0, bd)) * uSeat.x * step(0.06, vArm.w);
    vec3 hue = 0.62 + 0.38 * cos(6.2831853 * (floor(bc) * 0.21 + who * 0.125 + vec3(0.0, 0.34, 0.67)));
    float tw = 0.65 + 0.35 * sin(uArmT.x * 3.0 - floor(bc) * 1.3);
    diffuseColor.rgb = mix(diffuseColor.rgb, hue, bulb);
    armGlow += hue * bulb * tw * 0.95;
  } else if (vLit.z > 1.5) {
    armGlow = diffuseColor.rgb * 0.75;
  }`;

function octoArms() {
  const W = WINE;
  const parts = [];
  // 굵기로 나눈 길이: 빨판이 뿌리에서는 크고 끝에서는 작게 고르게 늘어선다
  const along = [0];
  for (let j = 1; j < O_K; j++) along[j] = along[j - 1] + 9 / (O_K - 1) / armRad((j - 0.5) / (O_K - 1));
  for (let i = 0; i < O_ARMS; i++) {
    parts.push(sheet(10, O_K, (u, v, out, q, j) => {
      const tip = j === O_K;
      const s = tip ? 1 : j / (O_K - 1);
      const a = u * TAU;
      const r = tip ? 0 : armRad(s) * (j === O_K - 1 ? 0.72 : 1);
      // 마지막 고리는 둥근 끝마개
      out.set(sin(a) * r, cos(a) * r * 0.94, tip ? 0.12 : 0);
      return { c: mixc(mixc(W.web, W.mid, smooth(0, 0.25, s)), '#ff5f5c', smooth(0.5, 1, s) * 0.85), r: [i, s, 0, along[min(j, O_K - 1)]] };
    }, { flip: true }));
  }
  // 등뼈가 휘게 하니 원기둥 법선을 그대로 쓴다
  const hue = ['#ff5d6c', '#ffc23d', '#4ed6a8', '#5aa9ff'];
  for (let i = 0; i < O_ARMS; i++) {
    const c = hue[i % 4];
    const put = (g, f, kind) => parts.push(dress(g, f, [i, 0.97, kind, 0]));
    // 찻잔 같은 의자: 세 줄에 매달리고 테두리에 알전구가 켜진다
    const cup = new THREE.LatheGeometry([[0.06, -1.95], [0.55, -1.85], [0.72, -1.3], [0.58, -1.34], [0.45, -1.66], [0, -1.7]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
    put(cup, (p) => (hypot(p.x, p.z) < 0.6 && p.y > -1.72 ? '#fff0d8' : p.y > -1.4 ? '#fff4e0' : c), 1);
    for (let k = 0; k < 3; k++) {
      const x = sin((k / 3) * TAU) * 0.66;
      const z = -cos((k / 3) * TAU) * 0.66;
      const rope = new THREE.CylinderGeometry(0.035, 0.035, 1, 3, 1, true);
      rope.translate(0, -0.5, 0);
      const q = rope.attributes.position;
      for (let m = 0; m < q.count; m++) {
        const w = -q.getY(m);
        q.setXYZ(m, q.getX(m) + x * w, -1.32 * w, q.getZ(m) + z * w);
      }
      put(rope, () => '#ffe2a0', 1);
    }
    for (let k = 0; k < 5; k++) {
      const b = new THREE.OctahedronGeometry(0.12, 0);
      b.translate(cos((k / 5) * TAU) * 0.74, -1.3, sin((k / 5) * TAU) * 0.74);
      put(b, () => hue[(i + k) % 4], 2);
    }
  }
  return join(parts);
}

export const makeOctopus = () => aside(buildOctopus);
function buildOctopus() {
  const spine = new Spine(O_ARMS, O_K);
  const u = {
    uSpine: { value: spine.tex },
    uSeat: { value: new THREE.Vector4(0, 0, 0, 0) }, // 의자 크기(0이면 없다), 벌어짐
    uArmT: { value: new THREE.Vector4() },
  };
  const root = new THREE.Group();
  const armPars = spine.pars + ARM_PARS;
  const armGeo = octoArms();
  const arms = solid(
    armGeo,
    giantMaterial('giant-arm', { uniforms: u, pars: armPars, frag: ARM_FRAG, paint: ARM_PAINT, glow: 'totalEmissiveRadiance += armGlow + diffuseColor.rgb * vec3(0.11, 0.06, 0.06);', roughness: 0.42, side: THREE.DoubleSide }),
    giantDepth('giant-arm', u, armPars),
  );
  root.add(arms);
  const head = new THREE.Group();
  root.add(head);
  const headGeo = weld(octoHead());
  const dots = DOTS.map(([a, y, r]) => {
    const c = octoSurf(a, octoRad(y), y, V());
    return new THREE.Vector4(c.x, c.y, c.z, r);
  });
  const dome = solid(
    headGeo,
    giantMaterial('giant-octo', {
      uniforms: { uDots: { value: dots } },
      pars: 'varying vec3 vHead;\nvoid rig(inout vec3 p, inout vec3 n) { vHead = p; }',
      frag: `varying vec3 vHead;\nuniform vec4 uDots[${DOTS.length}];`,
      paint: HEAD_PAINT,
      glow: 'totalEmissiveRadiance += skinGlow;',
      roughness: 0.4,
    }),
  );
  head.add(dome);
  const face = new Face(
    [headGeo],
    [
      ...[-1, 1].map((q) => ({ kind: 0, side: q, o: V(0, O_EYE_Y - 0.25, 0), az: 29 * q, el: 12, w: 1.24, h: 1.3, lift: 0.09, face: 0.6 })),
      { kind: 1, side: 1, o: V(0, 1.62, 0), az: 0, el: 10, w: 0.78, h: 0.66, lift: 0.06 },
      ...[-1, 1].map((q) => ({ kind: 2, side: q, o: V(0, 1.5, 0), az: 46 * q, el: 4, w: 0.56, h: 0.38, lift: 0.04 })),
    ],
    { irisA: '#d98a12', irisB: '#ffd84a', white: '#fff3d6', lid: '#c22f4a', line: '#33081a', blush: '#ff4f66', iris: 0.96, bar: true, spark: 0.8, rest: 0.05, tilt: -0.05, shine: 0.1 },
    null,
    202,
  );
  head.add(face.mesh);
  const crownSlot = new THREE.Object3D();
  root.add(crownSlot);
  const foam = new Foam([32, ...Array(O_ARMS).fill(9)]);
  root.add(foam.mesh);

  const HV = { y: 0, squash: 1, tilt: 0, lean: 0, turn: O_FACE };
  // 다리 하나의 지금 값과 갈 값. ease가 0이면 바로, 크면 초당 그만큼 다가간다
  const A = Array.from({ length: O_ARMS }, (_, i) => {
    const a = ((i + 0.5) / O_ARMS) * TAU + O_FACE;
    const mk = () => ({ base: V(sin(a) * 1.5, -0.45, cos(a) * 1.5), mid: V(sin(a) * 3.6, 0.7, cos(a) * 3.6), tip: V(sin(a) * 6.3, 0.1, cos(a) * 6.3), glow: 0, curl: 0.6, roll: 0, life: 1 });
    return { a, now: mk(), to: mk(), ease: 0, long: 0.94 + hash(i + 40) * 0.12, seed: hash(i + 7) * TAU };
  });
  const dirOf = (i, turn = 0) => A[i].a + turn;
  let time = 0;
  let seatK = 0;
  let seatTo = 0;
  let seatSway = 0;
  const c = Array.from({ length: O_K }, () => V());
  const P = V();
  const Q = V();
  const T = V();
  const S = V();
  const N = V();
  const UP = V(0, 1, 0);

  // 다리 곡선: 뿌리에서 mid를 지나 tip까지(2차 곡선)를 고르게 나누고, 살아 있는 흔들림과 끝 말림을 얹는다
  function bend(i) {
    const q = A[i];
    const { base, mid, tip } = q.now;
    P.copy(mid).multiplyScalar(2).addScaledVector(base, -0.5).addScaledVector(tip, -0.5); // 조절점
    let len = 0;
    for (let k = 0; k < O_K; k++) {
      const t = k / (O_K - 1);
      const w = 1 - t;
      c[k].set(0, 0, 0).addScaledVector(base, w * w).addScaledVector(P, 2 * w * t).addScaledVector(tip, t * t);
      if (k) len += c[k].distanceTo(c[k - 1]);
    }
    // 옆 방향: 뿌리→끝을 품은 세로 면에 수직. 다리가 비틀리지 않게 마디마다 접선에서 다시 뺀다
    Q.copy(tip).sub(base);
    S.crossVectors(UP, Q);
    if (S.lengthSq() < 0.05) S.set(cos(q.a), 0, -sin(q.a));
    S.normalize();
    const { curl, roll, life, glow } = q.now;
    const cr = cos(roll);
    const sr = sin(roll);
    let turned = 0;
    let px = c[0].x;
    let py = c[0].y;
    let pz = c[0].z;
    const seg = V();
    for (let k = 0; k < O_K; k++) {
      const t = k / (O_K - 1);
      if (k) {
        seg.copy(c[k]).sub(Q.set(px, py, pz));
        px = c[k].x;
        py = c[k].y;
        pz = c[k].z;
        // 말림: 끝 40%가 옆 축을 따라 점점 더 돈다(+면 위로 말린다)
        turned -= curl * smooth(0.55, 1, t) * 0.42;
        seg.applyAxisAngle(S, turned);
        c[k].copy(c[k - 1]).add(seg);
        T.copy(seg).normalize();
      } else T.copy(c[1]).sub(c[0]).normalize();
      N.crossVectors(T, S).normalize();
      T.crossVectors(N, T).normalize(); // 접선에 수직으로 다듬은 옆
      // 흔들림(끝으로 갈수록 크게): 옆과 위로 다른 빠르기
      const amp = life * t * t;
      const w1 = sin(time * 1.15 + q.seed - t * 4.2) * 0.34 * amp;
      const w2 = sin(time * 0.9 + q.seed * 1.7 - t * 3.4) * 0.22 * amp;
      Q.copy(c[k]).addScaledVector(T, w1).addScaledVector(N, w2);
      // 비틀림: 1이면 π(빨판이 하늘을 본다)
      P.copy(T).multiplyScalar(cr).addScaledVector(N, sr);
      N.multiplyScalar(cr).addScaledVector(T, -sr);
      spine.put(i, k, Q, P, N, 1, glow);
    }
  }

  // 물에 있을 때 다리는 너울을 탄다: 물 면 가까운 마디일수록 그 자리의 물 높이를 따라간다(높은 파도에 잠겨 사라지지 않게)
  function ride() {
    if (root.position.y > 1.5 || seatK === 1) return;
    const e = root.matrixWorld.elements;
    const d = spine.data;
    for (let k = 0; k < O_ARMS * O_K; k++) {
      const o = k * 12;
      const w = (1 - smooth(0.6, 4, d[o + 1])) * (1 - seatK);
      if (w > 0) d[o + 1] += (seaHeight(e[0] * d[o] + e[8] * d[o + 2] + e[12], e[2] * d[o] + e[10] * d[o + 2] + e[14]) - e[13]) * w;
    }
  }

  function step(dt) {
    for (let i = 0; i < O_ARMS; i++) {
      const q = A[i];
      const k = q.ease > 0 ? 1 - exp(-dt * q.ease) : 1;
      for (const key of ARM_SPOTS) q.now[key].lerp(q.to[key], k);
      for (const key of ARM_DIALS) q.now[key] += (q.to[key] - q.now[key]) * k;
      bend(i);
    }
    ride();
    spine.upload();
  }

  // 머리: 숨 쉬고, squash(1보다 작으면 납작)만큼 부피를 지키며 눌린다
  const vq = new THREE.Quaternion();
  const e = new THREE.Euler();
  function pose() {
    const br = 1 + 0.018 * sin(time * 1.6);
    const sy = HV.squash * br;
    const sx = 1 / sqrt(max(0.3, sy));
    head.position.y = HV.y + 0.05 * sin(time * 1.1);
    head.rotation.set(HV.tilt + 0.02 * sin(time * 0.8), HV.turn, HV.lean + 0.025 * sin(time * 0.95 + 1));
    head.scale.set(sx, sy, sx);
    head.updateMatrix();
    // 왕관은 찌그러지지 않게 자리와 기울기만 따라간다
    crownSlot.position.set(0, 5.5, -0.42).applyMatrix4(head.matrix);
    crownSlot.quaternion.copy(head.quaternion).multiply(vq.setFromEuler(e.set(-0.1, 0, -0.12)));
  }

  function shore() {
    const w = -HV.y;
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * TAU;
      const r = 1.98 * head.scale.x + 0.05 * sin(a * 5 + time);
      const on = w > -1.4 && w < 3 ? 1 : 0;
      foam.put(0, i, sin(a) * r * on, cos(a) * r * on, sin(a), cos(a), on * 1.15);
    }
    // 다리가 물을 뚫고 나오는 자리마다 작은 고리(물 높이는 0으로 본다)
    for (let q = 0; q < O_ARMS; q++) {
      let hit = -1;
      for (let k = O_K - 1; k > 2; k--) {
        const y0 = spine.data[(q * O_K + k) * 12 + 1];
        const y1 = spine.data[(q * O_K + k - 1) * 12 + 1];
        if ((y0 > 0.02) !== (y1 > 0.02)) {
          hit = k - y0 / (y0 - y1 || 1);
          break;
        }
      }
      const s = max(0, hit) / (O_K - 1);
      if (hit > 0) spine.read(q, s, 0, P);
      const r = hit > 0 ? armRad(s) * 1.05 : 0;
      for (let i = 0; i <= 9; i++) {
        const a = (i / 9) * TAU;
        foam.put(q + 1, i, P.x + sin(a) * r, P.z + cos(a) * r, sin(a), cos(a), hit > 0 ? 0.42 : 0);
      }
    }
  }

  const m = new THREE.Matrix4();
  const toFace = (v) => v.applyMatrix4(m.multiplyMatrices(root.matrixWorld, head.matrix).invert());
  const toLocal = (v) => v.applyMatrix4(m.copy(root.matrixWorld).invert());

  // 다리 하나를 정한다. 안 넘긴 값은 그대로다
  //   base 뿌리, mid 지나가는 가운데 점, tip 끝(root 기준), glow 약점 빛, curl 끝 말림(+위로), roll 비틀림(π면 빨판이 하늘), life 흔들림, ease 다가가는 빠르기(0이면 바로)
  function arm(i, o) {
    const q = A[i];
    for (const key of ARM_SPOTS) if (o[key]) q.to[key].copy(o[key]);
    for (const key of ARM_DIALS) if (o[key] !== undefined) q.to[key] = o[key];
    q.ease = o.ease ?? 0;
  }
  const polar = (a, r, y, out) => out.set(sin(a) * r, y, cos(a) * r);
  const b = V();
  const d = V();
  const f = V();
  const root0 = (a, y = -0.45, r = 1.5) => polar(a, r, y, b);

  // 얼굴 앞 다리를 들 때는 옆으로 비켜 든다: 표정이 다리에 가리면 안 된다
  const clear = (a, k = 1) => {
    const off = atan2(sin(a - HV.turn), cos(a - HV.turn));
    return a + (off < 0 ? -1 : 1) * max(0, 0.95 - abs(off)) * k;
  };

  // ── 자세 모음. 부르는 쪽이 프레임마다 부른다 ──
  const poses = {
    // 쉼: 다리가 물 위로 둥글게 솟았다 잠긴다. i를 주면 그 다리만
    rest(i = -1, ease = 4) {
      for (let k = 0; k < O_ARMS; k++) {
        if (i >= 0 && k !== i) continue;
        const a = dirOf(k);
        const h = hash(k + 3);
        const L = A[k].long;
        // 얼굴 앞의 두 다리는 낮고 넓게 벌려 입을 가리지 않는다
        const near = smooth(0.7, 0.95, cos(A[k].a - O_FACE));
        const open = near * 0.2 * sign(sin(A[k].a - O_FACE));
        arm(k, { base: root0(a), mid: polar(a + (h - 0.5) * 0.24 * (1 - near) + open, 3.9 * L, (1.5 + h * 1.1) * (1 - near * 0.62), d), tip: polar(a + (h - 0.5) * 0.6 * (1 - near) + open, 7.0 * L, 0.1, f), glow: 0, curl: 1.0 + h * 0.5, roll: 0, life: 1, ease });
      }
    },
    // 내려치기: (x, z)는 끝이 닿을 자리(root 기준). k 0~0.6 들어 올려 뒤로 젖힘(예고) · 0.6~1 내려침 · 1~2 물 위에 누워 어질어질 뒤집힌다
    slam(i, x, z, k, glow = 0) {
      const a = atan2(x, z);
      const r = min(9.2, hypot(x, z));
      const up = smooth(0, 0.6, k);
      const hit = smooth(0.6, 1, k) ** 2;
      const flat = clamp(k - 1);
      const back = up * (1 - hit);
      root0(a);
      const side = clear(a, up);
      polar(side, lerp(3.7, 3.6, up), lerp(1.2, 4.0, up), d).lerp(polar(a, r * 0.5, 0.34, T), hit);
      polar(side, lerp(6.8, 4.9, up), lerp(0.2, 8.4, up), f).lerp(polar(a, r, 0.16, T), hit);
      arm(i, { base: b, mid: d, tip: f, curl: lerp(0.7, -0.9, back) * (1 - hit) + flat * 0.45, roll: flat * PI * 0.86, life: 1 - hit * 0.85, glow, ease: 0 });
    },
    // 뻗기: 끝이 (x, y, z)에 닿는다(왕관을 집거나, 배를 안거나, 손뼉을 마주친다). k 0 쉼 ~ 1 닿음
    reach(i, x, y, z, k = 1, ease = 0) {
      const a = atan2(x, z);
      const r = hypot(x, z);
      polar(a, lerp(3.7, r * 0.5, k), lerp(1.2, y * 0.5 + 1.9, k), d);
      polar(a, 6.3, 0.2, f).lerp(T.set(x, y, z), k);
      arm(i, { base: root0(a), mid: d, tip: f, curl: lerp(0.75, -0.25, k), roll: 0, life: 1 - k * 0.7, ease });
    },
    // 손 흔들기: 앞다리 하나를 들어 좌우로 크게
    wave(i, t, ease = 8) {
      const a = dirOf(i);
      const w = sin(t * 5.2);
      const side = clear(a);
      polar(side, 4.0, 2.7, d);
      polar(side + w * 0.35, 5.6, 7.4 - abs(w) * 0.5, f);
      arm(i, { base: root0(a), mid: d, tip: f, curl: 0.5 + w * 0.5, roll: 0, life: 0.4, glow: 0, ease });
    },
    // 춤: 다리들이 번갈아 솟았다 내려오며 물결친다. 머리도 같이 까딱인다
    dance(t, ease = 9) {
      for (let k = 0; k < O_ARMS; k++) {
        const ph = t * 3.4 + k * PI * 0.5;
        const y = 0.5 + 0.5 * sin(ph);
        const a = dirOf(k) + 0.16 * sin(t * 1.7);
        polar(a, 3.9 - y * 0.2, 0.8 + y * 2.0, d);
        polar(a + 0.25 * cos(ph), 6.4 - y * 0.6, 0.4 + y * 5.0, f);
        arm(k, { base: root0(a), mid: d, tip: f, curl: 0.5 + y * 0.6, roll: 0, life: 0.5, glow: 0, ease });
      }
      HV.squash = 1 + 0.06 * sin(t * 6.8);
      HV.lean = 0.12 * sin(t * 3.4);
    },
    // 회전: 다리 여덟이 바큇살처럼 펴져 돈다. turn 돈 각(라디안), y 높이, r 길이, drag 뒤로 끌리는 휨. 얼굴은 돌지 않는다
    spin(turn, y = 0.35, r = 7, drag = 0.35, ease = 0) {
      for (let k = 0; k < O_ARMS; k++) {
        const a = dirOf(k, turn);
        polar(a - drag * 0.45, r * 0.55, y + 0.55, d);
        polar(a - drag, r, y, f);
        arm(k, { base: root0(a), mid: d, tip: f, curl: 0.35, roll: 0, life: 0.35, ease });
      }
    },
    // 회전그네: 다리가 높이 들려 끝에 의자를 매단다. lift[i](0~1) 다리마다의 높이
    swing(turn, lift, r = 4.2, ease = 0) {
      for (let k = 0; k < O_ARMS; k++) {
        const a = dirOf(k, turn);
        const h = Array.isArray(lift) || ArrayBuffer.isView(lift) ? lift[k] : lift;
        // 바깥으로 낮게 나갔다가 솟는다: 앞을 지나는 다리가 웃는 입을 가리지 않는다
        polar(a - 0.1, r * 0.9, 1.4 + h * 1.1, d);
        polar(a - 0.22, r * 1.12, 3.2 + h * 2.2, f);
        arm(k, { base: root0(a), mid: d, tip: f, curl: -0.55, roll: 0, life: 0.15, ease });
      }
    },
    // 풀 죽은 다리: 어질어질할 때 물 위에 축 늘어진다
    flop(ease = 5) {
      for (let k = 0; k < O_ARMS; k++) {
        const a = dirOf(k) + (hash(k + 21) - 0.5) * 0.4;
        polar(a, 3.8, 0.3, d);
        polar(a + (hash(k + 5) - 0.5) * 0.9, 6.6, 0.12, f);
        arm(k, { base: root0(a), mid: d, tip: f, curl: 0.1, roll: hash(k + 11) * 1.6, life: 0.5, ease });
      }
    },
  };

  // ── 걷기 ── 발은 디딘 자리에 붙어 있고(월드), 차례가 된 다리만 들려 다음 자리로 간다
  const feet = A.map(() => ({ from: V(), at: V(), to: V(), air: false, g: 0 }));
  let walkOn = false;
  let lastPhase = 0;
  const lastAt = V();
  const drift = V();
  // phase: 걸음 차례(한 걸음에 1씩 는다. 1초에 0.7쯤이 느긋하다). opt:
  //   reach 발을 벌리는 반지름, lift 발 드는 높이, ground(x, z) → 땅 높이, free(v) 디딜 자리를 빈 땅으로 옮긴다(월드 Vector3를 고친다),
  //   land(i, v) 발이 닿을 때
  poses.walk = (phase, opt = {}) => {
    const { reach: R = 4.4, lift = 2.0, ground = () => 0, free = null, land = null } = opt;
    const mw = root.matrixWorld;
    P.setFromMatrixPosition(mw);
    const dp = phase - lastPhase;
    if (!walkOn || dp < 0 || dp > 0.6) {
      walkOn = true;
      drift.set(0, 0, 0);
      feet.forEach((q, i) => {
        polar(dirOf(i), R, 0, q.at).applyMatrix4(mw);
        if (free) free(q.at);
        q.at.y = ground(q.at.x, q.at.z);
        q.from.copy(q.at);
        q.to.copy(q.at);
        q.air = false;
      });
    } else if (dp > 1e-6) drift.lerp(Q.copy(P).sub(lastAt).divideScalar(dp), min(1, dp * 9));
    lastPhase = phase;
    lastAt.copy(P);
    for (let i = 0; i < O_ARMS; i++) {
      const q = feet[i];
      // 대각선끼리 넷이 번갈아 든다(늘 넷은 땅에 있다)
      const g = (phase + (i % 2) * 0.5 + (i >> 1) * 0.06) % 1;
      const AIR = 0.42;
      if (g < AIR) {
        if (!q.air) {
          q.air = true;
          q.from.copy(q.at);
        }
        // 다음 자리: 디디고 있을 동안의 한가운데에 제자리가 오도록 앞을 내다본다
        polar(dirOf(i), R, 0, q.to).applyMatrix4(mw).addScaledVector(drift, AIR - g + (1 - AIR) * 0.5);
        if (free) free(q.to);
        q.to.y = ground(q.to.x, q.to.z);
        const k = g / AIR;
        const s = smooth(0, 1, k);
        q.at.copy(q.from).lerp(q.to, s);
        q.at.y += sin(PI * k) * lift;
      } else if (q.air) {
        q.air = false;
        q.at.copy(q.to);
        if (land) land(i, q.at);
      }
      toLocal(f.copy(q.at));
      f.y += 0.14;
      const a = atan2(f.x, f.z);
      const r = hypot(f.x, f.z);
      const air = q.air ? sin(PI * (g / AIR)) : 0;
      // 무릎이 몸 가까이에서 높이 솟는다
      polar(a, r * 0.74, f.y * 0.36 + 1.1 + air * 0.9, d);
      arm(i, { base: root0(a, -0.35, 1.45), mid: d, tip: f, curl: 0.12, roll: 0, life: 0.08, glow: 0, ease: 0 });
    }
    // 디딜 때마다 몸이 살짝 눌렸다 편다
    HV.squash = 1 + 0.045 * sin(phase * TAU * 2);
    HV.lean = 0.05 * sin(phase * TAU);
  };

  poses.rest(-1, 0);
  step(0);
  pose();
  return {
    root,
    tris: triCount(armGeo) + triCount(headGeo) + face.tris + triFoam(foam),
    eyes: face.api(),
    crownSlot,
    arm,
    poses,
    // 다리 i의 s(0 뿌리~1 끝) 자리(root 기준)
    armPoint: (i, s, out) => spine.read(i, s, 0, out),
    // 의자 가운데(앉을 자리, root 기준)
    seatPoint(i, out) {
      spine.read(i, 0.97, 0, out);
      const l = hypot(out.x, out.z) || 1;
      const k = 1 / hypot(1, seatSway);
      out.x += (out.x / l) * seatSway * k * 1.3;
      out.z += (out.z / l) * seatSway * k * 1.3;
      out.y -= k * 1.3;
      return out;
    },
    // y 높이, squash 눌림(1 그대로), tilt 앞뒤 기울기, lean 옆 기울기, turn 얼굴이 보는 방향(라디안)
    setHead(o) {
      for (const k in HV) if (o[k] !== undefined) HV[k] = o[k];
    },
    // 회전그네 의자와 알전구를 켠다(스르르 자란다). sway: 도는 빠르기만큼 바깥으로 벌어짐(0~1)
    setSeats(on, sway = seatSway) {
      seatTo = on ? 1 : 0;
      seatSway = sway;
    },
    foam: foam.mesh,
    update(dt, t) {
      time = t;
      if (!root.visible) return;
      seatK += (seatTo - seatK) * (1 - exp(-dt * 5));
      if (abs(seatTo - seatK) < 0.004) seatK = seatTo;
      u.uSeat.value.set(seatK, seatSway, 0, 0);
      u.uArmT.value.x = t % 1000;
      step(dt);
      pose();
      face.update(dt, t, toFace);
      if (foam.mesh.visible || root.position.y + HV.y < 2) {
        shore();
        foam.settle(root, t, clamp(1 - (root.position.y - 0.6) * 2));
      }
    },
  };
}

// ───────────── 은비: 산갈치 ─────────────
// 은빛 띠 18칸. 지나온 길(가운데 줄)을 따라 몸이 눕고, 등에는 붉은 볏, 머리에는 긴 붉은 깃. 옆줄을 따라 등불 점이 켜진다.
// 등뼈는 머리(s 0)에서 꼬리(s 1)까지 한 줄이다. 머리는 만화처럼 크다: 멀리서도 표정이 읽혀야 한다
const R_LEN = 18;
const R_K = 73;
const R_HEAD = 0.075; // 머리가 붙는 자리(코끝에서 1.35칸)
const R_SEATS = [0.17, 0.285, 0.4, 0.515, 0.63];
const SILK = { body: '#f6f9ff', back: '#c3d2f2', belly: '#fff4fa', crest: '#ff3b52', crestLow: '#b3173c', petal: '#ff8a7a', gold: '#ffc94a', line: '#2a1838' };
// 몸의 반 높이와 반 너비. 목은 머리 폭에서 부드럽게 좁아진다(머리가 막대 끝의 공처럼 보이지 않게)
const neck = (s) => exp(-((max(0, s - R_HEAD) / 0.075) ** 2));
const ribH = (s) => 0.7 * (1 - s) ** 0.42 * (1 - 0.22 * smooth(0.2, 0.9, s)) + 0.03 + 0.14 * neck(s);
const ribW = (s) => 0.36 * (1 - s) ** 0.5 + 0.02 + 0.36 * neck(s);
// aRig: [부위, s 또는 흔들림 몫, 덤, 덤]. 부위 0 몸 · 1 볏 · 2 머리 · 3 깃(머리에 붙어 나부낀다) · 4 의자 · 5 의자 등불
const R_PARS = /* glsl */ `
attribute vec4 aRig;
uniform vec4 uFlow;
uniform vec4 uTrain;
varying vec4 vRib;
varying vec3 vSkin;
void rig(inout vec3 p, inout vec3 n) {
  vRib = aRig;
  vSkin = p;
  float kind = floor(aRig.x + 0.5);
  float t = uFlow.x;
  float s = aRig.y;
  vec4 P;
  vec3 S;
  vec4 U;
  // 몸과 볏은 곧게 편 모양으로 만들어 두고(법선이 바르다), 길이 방향 자리는 등뼈가 정한다
  if (kind < 1.5) p.z = 0.0;
  if (kind == 1.0) {
    // 볏: 물결이 머리에서 꼬리로 흐른다. 의자를 얹으면 등 가운데 볏은 눕는다
    float v = aRig.z;
    float seat = uTrain.x * smoothstep(0.10, 0.14, s) * (1.0 - smoothstep(0.66, 0.70, s));
    p.y -= v * aRig.w * (1.0 - uFlow.y * (1.0 - 0.8 * seat));
    p.x += v * v * (0.16 + 0.10 * uFlow.y) * sin(t * 3.4 - s * 46.0) * aRig.w * 1.3;
  } else if (kind == 2.0 || kind == 3.0) {
    s = ${R_HEAD.toFixed(3)};
    if (kind == 3.0) {
      float v = aRig.y;
      p.x += v * v * 0.42 * sin(t * 2.2 - v * 3.6 + aRig.w * 2.1) * aRig.z;
      p.y += v * v * 0.26 * sin(t * 1.7 - v * 3.0 + aRig.w * 1.3) * aRig.z;
    }
  } else if (kind > 3.5) {
    p *= uTrain.x;
  }
  spineAt(0.0, s, P, S, U);
  vec3 T = cross(S, U.xyz);
  // 의자는 등 위에 얹힌다
  float lift = kind > 3.5 ? aRig.z : 0.0;
  p = P.xyz + S * p.x + U.xyz * (p.y + lift) + T * p.z;
  n = normalize(S * n.x + U.xyz * n.y + T * n.z);
}
`;

function ribbonParts() {
  const C = SILK;
  const parts = [];
  // 몸
  const NB = 52;
  parts.push(sheet(8, NB, (u, v, out) => {
    const s = lerp(R_HEAD + 0.01, 1, v);
    const a = u * TAU;
    const cx = sin(a);
    const cy = cos(a);
    out.set(sign(cx) * abs(cx) ** 0.8 * ribW(s), sign(cy) * abs(cy) ** 0.8 * ribH(s), -s * R_LEN);
    return { c: mixc(mixc(C.body, C.back, smooth(0.25, 0.95, cy)), C.belly, smooth(-0.3, -0.9, cy)), r: [0, s, cy, 0] };
  }, { flip: true }));
  // 볏: 이마에서 꼬리 끝까지. 꼬리 끝은 잎처럼 넓어진다
  parts.push(sheet(2, NB - 4, (u, v, out) => {
    const s = lerp(R_HEAD - 0.045, 1, v);
    const h = (0.95 * (1 - s) ** 0.7 + 0.22) * smooth(R_HEAD - 0.05, R_HEAD + 0.05, s) + 0.45 * exp(-(((s - 0.955) / 0.03) ** 2));
    const y = s < R_HEAD + 0.03 ? lerp(0.62, ribH(R_HEAD + 0.03), smooth(R_HEAD - 0.045, R_HEAD + 0.03, s)) : ribH(s);
    out.set(0, y - 0.05 + u * h, -s * R_LEN);
    return { c: mixc(C.crestLow, C.crest, u), r: [1, s, u, h] };
  }));
  // 머리: 둥근 이마와 짧은 주둥이
  const HP = [[-0.75, 0.52, 0.72, 0], [-0.32, 0.76, 0.84, 0.03], [0.12, 0.94, 0.92, 0.06], [0.55, 0.98, 0.9, 0.04], [0.95, 0.85, 0.74, -0.04], [1.25, 0.62, 0.52, -0.12], [1.45, 0.37, 0.31, -0.16], [1.54, 0, 0, -0.17]];
  const head = sheet(16, 14, (u, v, out) => {
    const f = v * (HP.length - 1);
    const i = min(floor(f), HP.length - 2);
    const k = f - i;
    const q = (j, c) => HP[clamp(j, 0, HP.length - 1)][c];
    const cr = (c) => {
      const [a0, a1, a2, a3] = [q(i - 1, c), q(i, c), q(i + 1, c), q(i + 2, c)];
      return a1 + 0.5 * k * (a2 - a0 + k * (2 * a0 - 5 * a1 + 4 * a2 - a3 + k * (3 * (a1 - a2) + a3 - a0)));
    };
    const a = u * TAU;
    const w = max(0, cr(1));
    const h = max(0, cr(2));
    out.set(sin(a) * w, cos(a) * h + cr(3), min(1.54, cr(0)));
    const c = mixc(mixc(C.body, C.back, smooth(0.35, 0.95, cos(a)) * smooth(0.7, -0.2, out.z)), C.belly, smooth(-0.1, -0.7, cos(a)));
    return { c: mixc(c, '#ffe9f2', smooth(0.75, 1.2, out.z) * 0.8), r: [2, 0, 0, 0] };
  });
  parts.push(weld(head));
  // 깃: 끝에 꽃잎이 달린 가는 줄. [뿌리, 가는 방향(처음), 휘는 방향, 길이, 흔들림]
  const plume = (root, d0, d1, len, sway, id, w0 = 0.085, w1 = 0.24) => {
    const at = (v) => root.clone().addScaledVector(d0, len * (v - 0.45 * v * v)).addScaledVector(d1, len * 0.62 * v * v);
    parts.push(sheet(4, 8, (u, vv, out, q, j) => {
      const v = [0, 0.3, 0.6, 0.76, 0.82, 0.88, 0.94, 0.98, 1][j];
      const p = at(v);
      const T0 = at(min(1, v + 0.02)).sub(at(max(0, v - 0.02))).normalize();
      const X = V(1, 0, 0).addScaledVector(T0, -T0.x).normalize();
      const Y = T0.clone().cross(X);
      const w = lerp(w0, w0 * 0.5, v) + w1 * sqrt(max(0, 1 - ((v - 0.88) / 0.125) ** 2));
      const a = u * TAU;
      const end = j === 8 ? 0.15 : 1;
      out.copy(p).addScaledVector(X, sin(a) * w * end).addScaledVector(Y, cos(a) * w * 0.45 * end);
      return { c: mixc(mixc(C.crestLow, C.crest, v * 1.6), C.petal, smooth(0.7, 0.92, v)), r: [3, v, sway, id] };
    }));
  };
  for (const [i, x, l] of [[0, 0, 3.7], [1, -0.3, 3.2], [2, 0.3, 3.2], [3, -0.58, 2.5], [4, 0.58, 2.5]]) plume(V(x * 0.8, 0.88 - abs(x) * 0.22, 0.3 - abs(x) * 0.3), V(x * 0.55, 0.95, 0.12).normalize(), V(x * 0.9, -0.1, -1.1), l, 1, i);
  for (const q of [-1, 1]) {
    // 배 쪽의 긴 노(산갈치의 배지느러미)와 작은 가슴지느러미
    plume(V(q * 0.5, -0.56, -0.1), V(q * 0.75, -0.1, -0.5).normalize(), V(q * 0.25, -0.12, -0.8), 2.9, 0.9, 5 + q, 0.06, 0.24);
    parts.push(sheet(4, 3, (u, v, out) => {
      const a = lerp(-0.5, 0.75, u);
      const r = v * 0.8;
      out.set(q * (0.76 + r * cos(a) * 0.78), -0.18 - r * 0.22, -0.12 - r * sin(a) - r * 0.35);
      return { c: mixc(C.crest, C.petal, v), r: [3, v * 0.6, 0.6, 9 + q] };
    }));
  }
  // 의자 다섯: 금테 두른 붉은 통 의자와 등받이의 별등
  for (const [i, s] of R_SEATS.entries()) {
    const y = ribH(s);
    const put = (g, f, kind = 4) => parts.push(dress(g, f, [kind, s, y, i]));
    const tub = new THREE.CylinderGeometry(0.62, 0.42, 0.62, 8, 1, true);
    tub.scale(1, 1, 1.05);
    tub.translate(0, 0.2, 0);
    put(tub, (p) => (p.y > 0.3 ? '#ff5a5f' : '#c02c4c'));
    const floorG = new THREE.CircleGeometry(0.5, 8);
    floorG.rotateX(-PI / 2);
    floorG.translate(0, 0.14, 0);
    put(floorG, () => '#fff0d8');
    const rim = new THREE.TorusGeometry(0.62, 0.08, 3, 8);
    rim.rotateX(PI / 2);
    rim.scale(1, 1, 1.05);
    rim.translate(0, 0.52, 0);
    put(rim, () => C.gold);
    const back = new THREE.SphereGeometry(0.46, 6, 3, 0, TAU, 0, PI / 2);
    back.scale(1, 1.25, 0.3);
    back.translate(0, 0.42, -0.56);
    put(back, () => '#ff6a6a');
    const lamp = new THREE.OctahedronGeometry(0.13, 0);
    lamp.translate(0, 1.12, -0.58);
    put(lamp, () => '#ffe08a', 5);
  }
  return { parts, head };
}
const R_PAINT = /* glsl */ `
  float rk = floor(vRib.x + 0.5);
  vec3 ribGlow = vec3(0.0);
  float t = uFlow.x;
  if (rk == 0.0) {
    float s = vRib.y;
    // 비스듬한 푸른 무늬와 잔비늘
    float bar = fract(s * 15.0 + vRib.z * 0.10);
    float be = fwidth(s * 15.0) * 1.2;
    float band = smoothstep(0.0, be + 0.03, bar) * (1.0 - smoothstep(0.13, 0.13 + be + 0.03, bar));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.44, 0.86), band * 0.50 * smoothstep(-0.55, 0.2, vRib.z));
    // 옆줄의 등불 점: 빛이 머리에서 꼬리로 흘러간다
    float cell = s * ${(R_LEN / 0.6).toFixed(2)};
    float h = 0.7 * pow(1.0 - s, 0.42);
    float r = mix(0.13, 0.07, s);
    float dd = length(vec2((fract(cell) - 0.5) * 0.6, vSkin.y - 0.12 * h)) - r;
    float de = fwidth(dd);
    float dot1 = 1.0 - smoothstep(-de, de, dd);
    float run = 0.55 + 0.45 * sin(t * 3.0 - floor(cell) * 0.42);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.95, 1.0), dot1);
    ribGlow = vec3(0.32, 0.92, 1.0) * dot1 * (0.10 + 0.8 * uFlow.z * run) + vec3(0.30, 0.75, 1.0) * uFlow.z * 0.05 * exp(-max(dd, 0.0) * 6.0);
  } else if (rk == 1.0) {
    // 볏의 살과 톱니 끝
    float ray = abs(fract(vRib.y * 64.0) - 0.5) * 2.0;
    if (vRib.z > 0.99 - 0.24 * ray * ray) discard;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.36, 0.30), smoothstep(0.45, 0.0, ray) * 0.6 * vRib.z);
    ribGlow = diffuseColor.rgb * (0.08 + 0.16 * uFlow.z * vRib.z);
  } else if (rk == 3.0) {
    ribGlow = diffuseColor.rgb * (0.08 + 0.25 * uFlow.z * smoothstep(0.6, 0.95, vRib.y));
  } else if (rk == 5.0) {
    ribGlow = diffuseColor.rgb * 0.9;
  }
`;
// 보는 각도에 따라 분홍·하늘·금빛으로 도는 비단 광택
const R_SHEEN = /* glsl */ `
  if (vRib.x < 0.5 || abs(vRib.x - 2.0) < 0.5) {
    float sv = saturate(dot(normal, normalize(vViewPosition)));
    vec3 hue = 0.5 + 0.5 * cos(6.2831853 * (sv * 0.9 + vRib.y * 2.2 + vSkin.y * 0.35 + vec3(0.02, 0.36, 0.68)));
    diffuseColor.rgb *= mix(vec3(1.0), 0.78 + 0.6 * hue, 0.42);
    ribGlow += hue * pow(1.0 - sv, 2.0) * (0.03 + 0.05 * uFlow.z);
  }
`;

export const makeRibbon = () => aside(buildRibbon);
function buildRibbon() {
  const spine = new Spine(1, R_K);
  const u = {
    uSpine: { value: spine.tex },
    uFlow: { value: new THREE.Vector4(0, 1, 0.5, 0) }, // 시각, 볏 높이, 빛
    uTrain: { value: new THREE.Vector4() }, // 의자 크기
  };
  const pars = spine.pars + R_PARS;
  const { parts, head } = ribbonParts();
  const geo = join(parts);
  const root = new THREE.Group();
  root.add(
    solid(
      geo,
      giantMaterial('giant-ribbon', {
        uniforms: u,
        pars,
        frag: 'varying vec4 vRib;\nvarying vec3 vSkin;\nuniform vec4 uFlow;',
        paint: R_PAINT,
        lit: R_SHEEN,
        glow: 'totalEmissiveRadiance += ribGlow + diffuseColor.rgb * vec3(0.85, 0.92, 1.0) * 0.07;',
        side: THREE.DoubleSide,
        roughness: 0.3,
        metalness: 0.12,
      }),
      giantDepth('giant-ribbon', u, pars),
    ),
  );
  const face = new Face(
    [head],
    [
      ...[-1, 1].map((q) => ({ kind: 0, side: q, o: V(0, 0.08, 0.32), az: 44 * q, el: 22, w: 0.68, h: 0.76, lift: 0.04 })),
      { kind: 1, side: 1, o: V(0, -0.2, 0.6), az: 0, el: 12, w: 0.42, h: 0.35, lift: 0.04 },
      ...[-1, 1].map((q) => ({ kind: 2, side: q, o: V(0, -0.36, 0.5), az: 40 * q, el: 8, w: 0.3, h: 0.2, lift: 0.045 })),
    ],
    { irisA: '#4a2a96', irisB: '#e58cff', white: '#ffffff', lid: '#c9b6ee', line: '#2a1540', blush: '#ff7fa6', iris: 0.8, lash: 0.7, rest: 0.06, tilt: -0.1, shine: 0.08 },
    { key: 'ribbon', uniforms: u, pars, at: () => [2, 0, 0, 0] },
    303,
  );
  root.add(face.mesh);

  const P = Array.from({ length: R_K }, () => V());
  const S = V();
  const N = V();
  const T = V();
  const Q = V();
  const last = V(0, 1, 0);
  let time = 0;
  let seatK = 0;
  let seatTo = 0;
  // 지나온 길(머리가 맨 앞). follow()가 채우고 setPath()가 통째로 바꾼다
  const MAX = 160;
  const path = new Float32Array(MAX * 3);
  let pn = 0;

  const self = {
    root,
    tris: triCount(geo) + face.tris,
    length: R_LEN,
    eyes: face.api(),
    glow: 0.5, // 등불 점의 밝기(0 꺼짐 ~ 1 활짝, 1보다 커도 된다)
    crest: 1, // 볏(0 누움 ~ 1 섬)
    life: 1, // 헤엄치는 잔물결의 세기
    bank: 0.55, // 도는 쪽으로 몸을 눕히는 정도

    // 가운데 줄: 머리에서 꼬리 쪽으로 이은 점 n개(root 기준 xyz). 길이가 달라도 앞에서부터 18칸만 쓰고, 모자라면 끝을 곧게 잇는다
    setPath(points, n) {
      pn = min(n, MAX);
      path.set(points.subarray ? points.subarray(0, pn * 3) : points.slice(0, pn * 3));
    },
    // 머리를 (x, y, z)로 옮기고 몸은 지나온 길을 따라간다. fresh면 그 자리에서 dir(몸이 뻗을 방향)으로 곧게 편다
    follow(x, y, z, fresh = false, dir = null) {
      if (fresh || !pn) {
        const d = dir || V(0, 0, -1);
        pn = 64;
        for (let i = 0; i < pn; i++) {
          path[i * 3] = x + d.x * i * 0.3;
          path[i * 3 + 1] = y + d.y * i * 0.3;
          path[i * 3 + 2] = z + d.z * i * 0.3;
        }
        return;
      }
      path[0] = x;
      path[1] = y;
      path[2] = z;
      // 머리와 첫 점 사이가 벌어지면 점을 하나 끼운다
      if (hypot(x - path[3], y - path[4], z - path[5]) > 0.3) {
        pn = min(MAX, pn + 1);
        path.copyWithin(3, 0, (pn - 1) * 3);
      }
    },
    // s(0 코 ~ 1 꼬리) 자리와, 머리 쪽을 보는 접선
    at(s, out, tan = null) {
      spine.read(0, s, 0, out);
      if (tan) {
        spine.read(0, s, 1, S);
        spine.read(0, s, 2, N);
        tan.crossVectors(S, N).normalize();
      }
      return out;
    },
    // 의자를 켠다(하늘열차)
    setSeats(on) {
      seatTo = on ? 1 : 0;
    },
    seats: R_SEATS.length,
    // i번째 의자의 앉을 자리와 방향(root 기준)
    seat(i, out, quat = null) {
      const s = R_SEATS[i];
      spine.read(0, s, 1, S).normalize();
      spine.read(0, s, 2, N).normalize();
      spine.read(0, s, 0, out).addScaledVector(N, ribH(s) + 0.2);
      if (quat) quat.setFromRotationMatrix(m.makeBasis(S, N, T.crossVectors(S, N)));
      return out;
    },
    update(dt, t) {
      time = t;
      if (!root.visible) return;
      seatK += (seatTo - seatK) * (1 - exp(-dt * 5));
      if (abs(seatTo - seatK) < 0.004) seatK = seatTo;
      u.uFlow.value.set(t % 1000, this.crest, this.glow, 0);
      u.uTrain.value.x = seatK;
      lay();
      face.update(dt, t, toFace);
    },
  };

  // 길을 길이로 고르게 나누어 마디에 놓고, 마디마다 위 방향을 정한다
  function lay() {
    const ds = R_LEN / (R_K - 1);
    let seg = 0;
    let acc = 0; // seg 시작점까지의 길이
    let sx = path[3] - path[0];
    let sy = path[4] - path[1];
    let sz = path[5] - path[2];
    let sl = hypot(sx, sy, sz);
    for (let i = 0; i < R_K; i++) {
      const want = i * ds;
      while (want > acc + sl && seg < pn - 2) {
        acc += sl;
        seg++;
        const o = seg * 3;
        sx = path[o + 3] - path[o];
        sy = path[o + 4] - path[o + 1];
        sz = path[o + 5] - path[o + 2];
        sl = hypot(sx, sy, sz);
      }
      const k = sl > 1e-6 ? (want - acc) / sl : 0;
      const o = seg * 3;
      P[i].set(path[o] + sx * k, path[o + 1] + sy * k, path[o + 2] + sz * k);
    }
    for (let i = 0; i < R_K; i++) {
      const a = P[max(0, i - 2)];
      const b = P[min(R_K - 1, i + 2)];
      T.copy(a).sub(b).normalize();
      // 위: 하늘 쪽이 기본. 곧추설 때는 앞 마디의 위를 이어받아 뒤집히지 않는다
      N.set(0, 1, 0).addScaledVector(T, -T.y);
      const free = N.length();
      last.addScaledVector(T, -last.dot(T)).normalize();
      if (free > 1e-4) N.divideScalar(free);
      const w = smooth(0.12, 0.5, free);
      N.lerp(last, 1 - w).normalize();
      last.copy(N);
      // 도는 쪽으로 눕는다
      if (self.bank > 0) {
        Q.copy(a).add(b).addScaledVector(P[i], -2).multiplyScalar(self.bank / (4 * ds * ds));
        const l = Q.length();
        if (l > 1) Q.divideScalar(l);
        N.add(Q).addScaledVector(T, -N.dot(T)).normalize();
      }
      S.crossVectors(N, T).normalize();
      const s = i / (R_K - 1);
      const amp = self.life * (0.05 + 0.2 * s) * smooth(0, 0.12, s);
      Q.copy(P[i]).addScaledVector(S, sin(time * 2.4 - s * 15) * amp).addScaledVector(N, sin(time * 1.5 - s * 9) * amp * 0.35);
      spine.put(0, i, Q, S, N);
    }
    spine.upload();
  }

  const m = new THREE.Matrix4();
  const toFace = (v) => {
    v.applyMatrix4(m.copy(root.matrixWorld).invert());
    spine.read(0, R_HEAD, 0, Q);
    spine.read(0, R_HEAD, 1, S);
    spine.read(0, R_HEAD, 2, N);
    T.crossVectors(S, N);
    v.sub(Q);
    return v.set(v.dot(S), v.dot(N), v.dot(T));
  };
  self.follow(0, 0.3, 9, true);
  lay();
  return self;
}

// 은비의 몸이 그리는 줄(root 기준, 머리부터). kind:
//   swim 물 위를 구불구불(phase로 앞으로 흐른다) · arch 물수제비 아치(h 높이, wave 한 아치의 길이) · curl 똬리(머리를 가운데 얹고 쉰다)
//   knot 매듭(어질어질) · ring 반지름 r로 둘러싼 고리(마지막은 열려 있다)
// o: { x, y, z 머리 자리나 가운데, dir 머리가 보는 방향(라디안, 0이면 +z), phase, a 흔들림 폭, wave 물결 길이, h, r }
const LINE = new Float32Array(72 * 3);
export function ribbonLine(kind, o = {}) {
  const { x = 0, y = 0.25, z = 0, dir = 0, phase = 0, a = 1.1, wave = 7, h = 3, r = 2.3 } = o;
  const n = 72;
  const sd = sin(dir);
  const cd = cos(dir);
  const put = (i, lx, ly, lz) => {
    LINE[i * 3] = x + lx * cd + lz * sd;
    LINE[i * 3 + 1] = ly;
    LINE[i * 3 + 2] = z - lx * sd + lz * cd;
  };
  for (let i = 0; i < n; i++) {
    const v = i / (n - 1);
    if (kind === 'curl') {
      // 바깥에서 안으로 감아 들고 머리는 똬리 위에 얹는다
      const ang = v * 10.6;
      const q = lerp(0.95, r + 0.25, smooth(0, 1, v) * 0.5 + v * 0.5);
      put(i, sin(ang) * q, y + 1.15 * (1 - smooth(0.04, 0.34, v)), cos(ang) * q);
    } else if (kind === 'knot') {
      // 옭매듭: 겹치는 세 자리마다 위아래로 엇갈리고, 두 끝은 앞으로 풀려 나온다
      const q = lerp(2.08, -2.08, v);
      const c = r * 0.46;
      put(i, (3 * q - q ** 3) * c, y + 0.75 + clamp((q ** 5 - 10 * q) / 9, -1, 1) * 0.75, (q ** 4 - 4 * q * q + 1.6) * c);
    } else if (kind === 'ring') {
      const ang = v * min(5.4, R_LEN / r);
      put(i, sin(ang) * r, y, cos(ang) * r);
    } else {
      const back = v * 21;
      const p = phase - (back / wave) * TAU;
      if (kind === 'arch') put(i, 0, y - 0.6 + max(0, sin(p * 0.5) ** 2) * h, -back);
      else put(i, sin(p) * a * smooth(0, 3, back) * 0.95, y, -back);
    }
  }
  return LINE;
}
export const RIBBON_POINTS = 72;
