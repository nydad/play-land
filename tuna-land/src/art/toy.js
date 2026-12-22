// 바다에 뜨는 장난감(배·부표·얼음)이 함께 쓰는 조각 모으개와 재질.
// 조각마다 색·빛남·거칠기를 정점에 적어 한 덩어리로 합친다: 물건 하나가 그리기 한 번이다.
// 움직이는 부품(키·얼레·꼬리)도 따로 그리지 않고 정점 셰이더에서 제 축으로 돌린다.
// three의 물체를 만드는 함수는 모두 부르는 쪽이 quiet()/aside()(fx.js) 안에서 부른다.
import * as THREE from 'three';

const _c = new THREE.Color();
const _c2 = new THREE.Color();
const _p = new THREE.Vector3();
const _n = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, k) => _c2.set(a).lerp(_c.set(b), clamp01(k)).getHex();
// 보이는 것에만 쓰는 난수. 게임 난수를 건드리지 않는다
export function lcg(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
// 살짝 넘쳤다 돌아오는 커짐
export const backOut = (k) => {
  const u = clamp01(k) - 1;
  return 1 + 2.7 * u * u * u + 1.7 * u * u;
};

// ───────────── 꼴 ─────────────
// 모서리를 한 번 깎은 상자(삼각형 44개). RoundedBoxGeometry는 가장 성긴 것도 108개라 판자가 많으면 무겁다
export function chamfer(w, h, d, b = 0.02) {
  const X = w / 2;
  const Y = h / 2;
  const Z = d / 2;
  const pos = [];
  const quad = (a, b2, c, e) => pos.push(...a, ...b2, ...c, ...a, ...c, ...e);
  const S = [-1, 1];
  for (const s of S) {
    const f = (list) => (s > 0 ? quad(...list) : quad(...list.reverse()));
    f([[s * X, -Y + b, Z - b], [s * X, -Y + b, -Z + b], [s * X, Y - b, -Z + b], [s * X, Y - b, Z - b]]);
    f([[-X + b, s * Y, Z - b], [X - b, s * Y, Z - b], [X - b, s * Y, -Z + b], [-X + b, s * Y, -Z + b]]);
    f([[-X + b, -Y + b, s * Z], [X - b, -Y + b, s * Z], [X - b, Y - b, s * Z], [-X + b, Y - b, s * Z]]);
  }
  const at = (list, flip) => (flip ? quad(...list.reverse()) : quad(...list));
  for (const s of S) {
    for (const u of S) {
      at([[s * X, -Y + b, u * (Z - b)], [s * X, Y - b, u * (Z - b)], [s * (X - b), Y - b, u * Z], [s * (X - b), -Y + b, u * Z]], s * u < 0);
      at([[s * X, u * (Y - b), Z - b], [s * X, u * (Y - b), -Z + b], [s * (X - b), u * Y, -Z + b], [s * (X - b), u * Y, Z - b]], s * u < 0);
      at([[X - b, s * Y, u * (Z - b)], [-X + b, s * Y, u * (Z - b)], [-X + b, s * (Y - b), u * Z], [X - b, s * (Y - b), u * Z]], s * u < 0);
      for (const v of S) {
        const tri = [[s * X, u * (Y - b), v * (Z - b)], [s * (X - b), u * Y, v * (Z - b)], [s * (X - b), u * (Y - b), v * Z]];
        if (s * u * v < 0) tri.reverse();
        pos.push(...tri[0], ...tri[1], ...tri[2]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
// 점을 잇는 관. pts: [[x, y, z], …]
export function tube(pts, r, segs = 12, radial = 6, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), segs, r, radial, closed);
}
export const ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h);
export const cyl = (rt, rb, h, n = 10, open = false) => new THREE.CylinderGeometry(rt, rb, h, n, 1, open);
// [반지름, 높이] 점들을 돌린다(아래에서 위로)
export const turn = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), n);
// 평면 꼴을 두께 있게. pts: [x, y] 또는 [굽는 점 x, y, 끝 x, y]
export function slab(pts, depth, bevel = 0.02, curve = 4) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.length === 4) s.quadraticCurveTo(...p);
    else s.lineTo(p[0], p[1]);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: curve });
  g.translate(0, 0, -depth / 2);
  return g;
}
// 두 면이 다 보이는 얇은 천: p(u, v) → [x, y, z]
export function cloth(p, nu, nv) {
  const pos = [];
  const idx = [];
  for (const side of [0, 1]) {
    const o = pos.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...p(i / nu, j / nv));
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = o + i * (nv + 1) + j;
        const b = a + nv + 1;
        if (side) idx.push(a, b, a + 1, b, b + 1, a + 1);
        else idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ───────────── 조각 모으개 ─────────────
// add(꼴, 색, { at, rot, scale, glow, rough, id, mod, tag, flat, chunk })
//   색: '#rrggbb' | 수 | (p, n) → 색. 자리를 잡은 뒤(물건 좌표) 부른다
//   glow 빛남(색 × glow), rough 거칠기, id 관절 또는 종류 번호, mod 셰이더에 건네는 값(수 또는 (p) → 수)
//   tag: 켜고 끄는 묶음(showTags), chunk [x, y, z, s]: 조각의 가운데와 순서(부서지는 눈더미·깔리는 판자)
export class Kit {
  constructor() {
    this.parts = [];
    this.o = {};
  }

  // 이어지는 add가 함께 쓰는 값
  with(o, fn) {
    const old = this.o;
    this.o = { ...old, ...o };
    fn();
    this.o = old;
    return this;
  }

  add(geo, color, opts = {}) {
    const o = { ...this.o, ...opts };
    if (o.at || o.rot || o.scale) {
      const s = o.scale == null ? [1, 1, 1] : Array.isArray(o.scale) ? o.scale : [o.scale, o.scale, o.scale];
      _m.compose(_t.set(...(o.at || [0, 0, 0])), _q.setFromEuler(_e.set(...(o.rot || [0, 0, 0]))), _s.set(...s));
      geo.applyMatrix4(_m);
    }
    if (o.after) geo.applyMatrix4(o.after);
    if (o.flat) {
      if (geo.index) geo = geo.toNonIndexed();
      geo.computeVertexNormals();
    }
    this.parts.push({ geo, color, o });
    return this;
  }

  build() {
    let nv = 0;
    let ni = 0;
    let chunks = false;
    for (const { geo, o } of this.parts) {
      nv += geo.attributes.position.count;
      ni += geo.index ? geo.index.count : geo.attributes.position.count;
      if (o.chunk) chunks = true;
    }
    const P = new Float32Array(nv * 3);
    const N = new Float32Array(nv * 3);
    const C = new Float32Array(nv * 3);
    const S = new Float32Array(nv * 4);
    const K = chunks ? new Float32Array(nv * 4) : null;
    const tags = new Map();
    let v = 0;
    for (const { geo, color, o } of this.parts) {
      const pos = geo.attributes.position;
      const nrm = geo.attributes.normal;
      P.set(pos.array.subarray(0, pos.count * 3), v * 3);
      N.set(nrm.array.subarray(0, pos.count * 3), v * 3);
      const fn = typeof color === 'function' ? color : null;
      if (!fn) _c.set(color);
      for (let i = 0; i < pos.count; i++) {
        const j = v + i;
        _p.fromBufferAttribute(pos, i);
        if (fn) _c.set(fn(_p, _n.fromBufferAttribute(nrm, i)));
        C[j * 3] = _c.r;
        C[j * 3 + 1] = _c.g;
        C[j * 3 + 2] = _c.b;
        S[j * 4] = typeof o.glow === 'function' ? o.glow(_p) : o.glow || 0;
        S[j * 4 + 1] = o.rough ?? 0.6;
        S[j * 4 + 2] = o.id || 0;
        S[j * 4 + 3] = typeof o.mod === 'function' ? o.mod(_p) : o.mod || 0;
        if (K) K.set(o.chunk || [0, 0, 0, 0], j * 4);
      }
      const tag = o.tag || '';
      if (!tags.has(tag)) tags.set(tag, []);
      const list = tags.get(tag);
      if (geo.index) for (let i = 0; i < geo.index.count; i++) list.push(v + geo.index.getX(i));
      else for (let i = 0; i < pos.count; i++) list.push(v + i);
      v += pos.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(P, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    out.setAttribute('color', new THREE.BufferAttribute(C, 3));
    out.setAttribute('aSurf', new THREE.BufferAttribute(S, 4));
    if (K) out.setAttribute('aChunk', new THREE.BufferAttribute(K, 4));
    out.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), 1));
    out.computeBoundingSphere();
    out.userData.tags = tags;
    showTags(out, [...tags.keys()]);
    return out;
  }
}

// 고른 묶음만 그린다: 색인만 다시 채우니 그리기 수가 늘지 않는다. 이름 없는 조각은 늘 보인다. 돌려주는 값은 삼각형 수
export function showTags(geo, on) {
  const a = geo.index.array;
  let n = 0;
  for (const [tag, list] of geo.userData.tags) {
    if (tag && !on.includes(tag)) continue;
    a.set(list, n);
    n += list.length;
  }
  geo.setDrawRange(0, n);
  geo.index.needsUpdate = true;
  return n / 3;
}

// ───────────── 재질 ─────────────
const VARY = 'varying vec2 vToy;\n';
// 정점에 적은 빛남과 거칠기를 셰이더에 잇는다. 빛남은 시간대의 등불 세기(render/shade.js)를 그대로 탄다
function surface(s, extra = '') {
  s.fragmentShader = (VARY + extra + s.fragmentShader)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vToy.y;')
    .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += vColor.rgb * vToy.x;${extra ? '\n\ttotalEmissiveRadiance += toyFlash();' : ''}`);
}
function make(key, vert, { uniforms = {}, flash = false } = {}) {
  const hook = (color) => (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VARY}attribute vec4 aSurf;\n${vert.pars}`);
    if (color) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${vert.normal || ''}`);
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert.position}\nvToy = aSurf.xy;`);
    if (!color) return;
    if (vert.color) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>\n${vert.color}`);
    surface(s, flash ? 'uniform vec4 uToy;\nvec3 toyFlash() { return vec3(1.0, 0.98, 0.9) * uToy.z; }\n' : '');
  };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true });
  mat.onBeforeCompile = hook(true);
  mat.customProgramCacheKey = () => `toy-${key}`;
  const depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = hook(false);
  depth.customProgramCacheKey = () => `toy-${key}-depth`;
  return { mat, depth, uniforms };
}

// 관절 있는 물건(배). id 1..JOINTS-1은 제 축으로 돌고, 그 뒤 셋은 깃발·돛(천)과 깜빡이는 눈이다
const JOINTS = 8;
export const FLAG = JOINTS;
export const SAIL = JOINTS + 1;
export const EYE = JOINTS + 2;
const JOINT_VERT = {
  pars: /* glsl */ `uniform vec4 uPiv[${JOINTS}];
uniform vec3 uAxis[${JOINTS}];
uniform vec4 uToy; // x 시각, y 눈 뜸(1~0), z 번쩍임, w 바람
uniform vec3 uEye; // 눈의 높이와 기운 축
vec3 toyTurn(vec3 p, vec3 a, float r) { float c = cos(r); return p * c + cross(a, p) * sin(r) + a * dot(a, p) * (1.0 - c); }
`,
  normal: `int jId = int(aSurf.z + 0.5);\nif (jId > 0 && jId < ${JOINTS}) objectNormal = toyTurn(objectNormal, uAxis[jId], uPiv[jId].w);`,
  position: /* glsl */ `int kId = int(aSurf.z + 0.5);
if (kId > 0 && kId < ${JOINTS}) transformed = uPiv[kId].xyz + toyTurn(transformed - uPiv[kId].xyz, uAxis[kId], uPiv[kId].w);
else if (kId == ${FLAG}) {
  float w = aSurf.w;
  transformed.x += sin(uToy.x * 7.0 - w * 5.0) * 0.09 * w * (0.4 + uToy.w);
  transformed.y -= 0.10 * w * w * (1.0 - uToy.w);
} else if (kId == ${SAIL}) {
  transformed.x += (sin(uToy.x * 2.3 + transformed.y * 2.0) * 0.035 + 0.10 * uToy.w) * aSurf.w;
} else if (kId == ${EYE}) transformed.y = uEye.x + (transformed.y - uEye.x) * uToy.y;`,
};
export function jointMaterial() {
  const piv = Array.from({ length: JOINTS }, () => new THREE.Vector4());
  const axis = Array.from({ length: JOINTS }, () => new THREE.Vector3(0, 1, 0));
  const uniforms = { uPiv: { value: piv }, uAxis: { value: axis }, uToy: { value: new THREE.Vector4(0, 1, 0, 0) }, uEye: { value: new THREE.Vector3() } };
  return make('joint', JOINT_VERT, { uniforms, flash: true });
}

// 인스턴스로 여럿 그리는 물건(문·부표·얼음·해파리). id: 종류(0은 늘 보인다. 다른 종류는 한 점으로 접는다)
// mod: 1 화면을 보는 표(아이콘), 2 인스턴스 색으로 물들임, 3 둘 다, 4 해파리(숨 쉬듯 오므라들고 인스턴스 색으로 물든다. 정점 색의 빨강 = 흰 정도), 4.5 해파리의 얼굴(물들지 않는다), 5 물결에 흔들리는 잎
// iFx: x 종류, y 표를 돌릴 각, z 위상, w 표의 높이
const TOY_T = { value: 0 };
export const toyTime = (t) => {
  TOY_T.value = t;
};
// 표(아이콘 판)는 카메라 쪽으로 이만큼 눕는다(내려다보는 화면에서 동그랗게 보이게)
const ICON_TILT = -0.72;
const INST_VERT = {
  pars: /* glsl */ `attribute vec4 iFx;
attribute vec3 iTint;
uniform float uTime;
mat3 iconTurn() {
  float a = iFx.y + sin(uTime * 1.5 + iFx.z) * 0.2;
  float c = cos(a), s = sin(a), d = cos(${ICON_TILT.toFixed(3)}), e = sin(${ICON_TILT.toFixed(3)});
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * mat3(1.0, 0.0, 0.0, 0.0, d, e, 0.0, -e, d);
}
float jellyPulse() { float q = fract(uTime * 0.5 + iFx.z); return smoothstep(0.0, 0.22, q) * (1.0 - smoothstep(0.22, 0.95, q)); }
`,
  normal: 'float jMod = aSurf.w;\nif (jMod == 1.0 || jMod == 3.0) objectNormal = iconTurn() * objectNormal;',
  position: /* glsl */ `float kMod = aSurf.w;
if (aSurf.z > 0.5 && abs(aSurf.z - iFx.x) > 0.5) transformed = vec3(0.0, iFx.w, 0.0);
else if (kMod == 1.0 || kMod == 3.0) transformed = iconTurn() * transformed + vec3(0.0, iFx.w + sin(uTime * 1.9 + iFx.z) * 0.05, 0.0);
else if (kMod == 4.0 || kMod == 4.5) {
  float q = jellyPulse();
  transformed.xz *= 1.06 - 0.24 * q * smoothstep(0.55, 0.05, transformed.y);
  transformed.y = transformed.y * (1.0 + 0.16 * q) + 0.07 * q;
} else if (kMod == 5.0) transformed.y += sin(uTime * 1.6 + iFx.z + transformed.x * 2.1 + transformed.z * 1.7) * 0.05 * length(transformed.xz);`,
  color: 'if (aSurf.w == 2.0 || aSurf.w == 3.0) vColor.rgb *= iTint;\nif (aSurf.w == 4.0) vColor.rgb = mix(iTint, vec3(1.0), vColor.r);',
};
let INST = null;
export function instMaterial() {
  return INST || (INST = make('inst', INST_VERT, { uniforms: { uTime: TOY_T } }).mat);
}

// 조각으로 부서지거나(burst) 하나씩 돋는(grow) 물건: 눈더미와 부두
const CHUNK_VERT = {
  pars: /* glsl */ `attribute vec4 aChunk;
uniform vec2 uChunk; // x 부서짐, y 돋음
vec3 toyTurn(vec3 p, vec3 a, float r) { float c = cos(r); return p * c + cross(a, p) * sin(r) + a * dot(a, p) * (1.0 - c); }
float chunkSpin() { return max(uChunk.x - 0.3, 0.0) * (4.0 + aChunk.w * 5.0); }
vec3 chunkAxis() { return normalize(vec3(sin(aChunk.w * 40.0), 0.35, cos(aChunk.w * 31.0))); }
`,
  normal: 'objectNormal = toyTurn(objectNormal, chunkAxis(), chunkSpin());',
  position: /* glsl */ `if (uChunk.x > 0.0) {
  // 0.3까지는 금이 벌어지며 들썩이고, 그 뒤로 튀어 오르며 작아진다
  float crack = smoothstep(0.0, 0.3, uChunk.x);
  float fly = max(uChunk.x - 0.3, 0.0) / 0.7;
  vec3 out2 = normalize(vec3(aChunk.x, 0.001, aChunk.z));
  vec3 p = toyTurn((transformed - aChunk.xyz) * (1.0 - 0.10 * crack) * (1.0 - smoothstep(0.55, 1.0, fly)), chunkAxis(), chunkSpin());
  p += aChunk.xyz + out2 * (crack * 0.07 + fly * (2.2 + aChunk.w * 1.8));
  p.y += crack * 0.05 + sin(aChunk.w * 50.0 + uChunk.x * 60.0) * 0.03 * crack * (1.0 - step(0.0001, fly));
  p.y += fly * (4.6 + aChunk.w * 2.4) - fly * fly * (6.2 + aChunk.w * 1.5);
  transformed = p;
}
if (uChunk.y < 1.0) {
  float g = clamp((uChunk.y * 1.5 - aChunk.w) / 0.5, 0.0, 1.0);
  float u = g - 1.0;
  transformed = aChunk.xyz + (transformed - aChunk.xyz) * (1.0 + 2.7 * u * u * u + 1.7 * u * u);
  transformed.y -= (1.0 - g) * 0.7;
}`,
};
export function chunkMaterial() {
  return make('chunk', CHUNK_VERT, { uniforms: { uChunk: { value: new THREE.Vector2(0, 1) } } });
}
