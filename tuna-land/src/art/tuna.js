// 참치: 로프트 몸통 + 초승달 꼬리 + 등·뒷지느러미 + 노란 토막지느러미 + 큰 눈.
// 모델 공간: 길이 1, 머리가 +z, 등이 +y. 텍스처 한 장(몸 그림 + 오른쪽 색 견본)으로 한 번에 그린다.
import * as THREE from 'three';
import { PAL } from './palette.js';
import { merge } from './geo.js';
import { sendPrefix, inView, boundsOf, quiet } from '../fx.js';

const Z0 = -0.36; // 꼬리자루 끝
const Z1 = 0.5; // 주둥이 끝
const LEN = Z1 - Z0;
let NU = 44;
let NV = 26;

// 몸 단면 반높이·반너비 (u: 0 꼬리자루 → 1 주둥이)
const PROF = [
  [0.0, 0.03, 0.034],
  [0.08, 0.036, 0.036],
  [0.2, 0.066, 0.052],
  [0.35, 0.108, 0.088],
  [0.55, 0.134, 0.11],
  [0.7, 0.128, 0.104],
  [0.82, 0.104, 0.086],
  [0.91, 0.07, 0.054],
  [0.965, 0.036, 0.03],
  [1.0, 0.0, 0.0],
];
function prof(u) {
  for (let i = 1; i < PROF.length; i++) {
    if (u <= PROF[i][0]) {
      const [u0, h0, w0] = PROF[i - 1];
      const [u1, h1, w1] = PROF[i];
      const k = (u - u0) / (u1 - u0);
      const s = k * k * (3 - 2 * k);
      return [h0 + (h1 - h0) * s, w0 + (w1 - w0) * s];
    }
  }
  return [0, 0];
}

// 색 견본(텍스처 오른쪽 띠)의 uv
const SW = { fin: 0, finlet: 1, eyeRing: 2, pupil: 3, white: 4, finLight: 5 };
const swatchUV = (k) => [0.97, 1 - (k + 0.5) / 8];

function bodyGeometry() {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const z = Z0 + u * LEN;
    let [h, w] = prof(u);
    if (i === NU) {
      h = 0.0005;
      w = 0.0005;
    }
    // 배 쪽이 조금 더 불룩하고 등은 곧게
    for (let j = 0; j <= NV; j++) {
      const th = (j / NV) * Math.PI * 2;
      const cy = Math.cos(th);
      const sx = Math.sin(th);
      const y = cy * h * (cy < 0 ? 1.06 : 0.97) - 0.006 * (1 - cy * cy) * u;
      const x = sx * w * (1 - 0.08 * cy * cy);
      pos.push(x, y, z);
      // uv.x: 몸 길이(0~0.92), uv.y: 둘레
      uv.push(u * 0.92, 1 - j / NV);
    }
  }
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NV; j++) {
      const a = i * (NV + 1) + j;
      const b = a + NV + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// 2D 모양 → 얇은 지느러미. 모양은 (뒤쪽 거리, 높이) 평면
let FIN_SEG = 8;
let FIN_BEVEL = true;
function fin(points, thick, swatch, { curve = true } = {}) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    if (curve && p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else s.lineTo(p[0], p[1]);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: FIN_BEVEL, bevelThickness: thick * 0.4, bevelSize: thick * 0.5, bevelSegments: 1, curveSegments: FIN_SEG });
  g.translate(0, 0, -thick / 2);
  // 뒤쪽 거리 → -z, 두께 → x
  g.rotateY(Math.PI / 2);
  setUV(g, swatch);
  return g;
}

function setUV(g, swatch) {
  const [u, v] = swatchUV(swatch);
  const a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, u, v);
  return g;
}

function sphereAt(r, x, y, z, swatch, sx = 1, sy = 1, sz = 1, seg = 12) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4));
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return setUV(g, swatch);
}

function buildTuna({ detail = 1 } = {}) {
  // 떼(멀리)용은 단면·지느러미를 줄인다
  const tiny = detail < 0.45; // 수백 마리 떼용: 몸통·꼬리·낫지느러미·눈만
  NU = Math.max(12, Math.round(44 * detail));
  NV = Math.max(8, Math.round(26 * detail));
  FIN_SEG = tiny ? 2 : detail < 0.8 ? 3 : 8;
  FIN_BEVEL = detail >= 0.8;
  const finlets = tiny ? 0 : detail < 0.8 ? 4 : 7;
  const parts = [bodyGeometry()];
  // 꼬리: 초승달
  const tail = fin(
    [
      [0, 0.03],
      [0.06, 0.08, 0.17, 0.215],
      [0.13, 0.1, 0.105, 0.0],
      [0.13, -0.1, 0.17, -0.215],
      [0.06, -0.08, 0, -0.03],
    ],
    0.014,
    SW.fin,
  );
  tail.translate(0, 0, Z0 + 0.012);
  parts.push(tail);
  // 둘째 등지느러미와 뒷지느러미(낫 모양)
  for (const s of [1, -1]) {
    const f = fin(
      [
        [0, 0],
        [0.0, 0.055 * s, 0.075, 0.105 * s],
        [0.07, 0.05 * s, 0.1, 0],
      ],
      0.012,
      SW.finLight,
    );
    f.translate(0, s * (s > 0 ? 0.118 : 0.122), 0.075);
    parts.push(f);
  }
  // 첫째 등지느러미(낮고 긴 가시)
  const d1 = tiny ? null : fin(
    [
      [0, 0],
      [0.015, 0.05],
      [0.06, 0.04, 0.15, 0.0],
    ],
    0.01,
    SW.fin,
  );
  if (d1) {
    d1.translate(0, 0.128, 0.28);
    parts.push(d1);
  }
  // 토막지느러미(노랑) 위아래 7개씩
  for (let k = 0; k < finlets; k++) {
    const u = 0.42 - k * (0.385 / finlets);
    const z = Z0 + u * LEN;
    const [h] = prof(u);
    for (const s of [1, -1]) {
      const f = fin(
        [
          [0, 0],
          [0.0, 0.032 * s],
          [0.03, 0],
        ],
        0.008,
        SW.finlet,
        { curve: false },
      );
      f.translate(0, s * (h * 0.94), z + 0.012);
      parts.push(f);
    }
  }
  // 가슴지느러미: 몸통 옆에서 뒤로 길게
  for (const s of tiny ? [] : [1, -1]) {
    const f = fin(
      [
        [0, 0.018],
        [0.07, 0.026, 0.16, -0.026],
        [0.08, -0.026, 0, -0.018],
      ],
      0.01,
      SW.fin,
    );
    f.rotateZ(s * 0.25);
    f.rotateY(-s * 0.32);
    f.translate(s * 0.085, -0.01, 0.31);
    parts.push(f);
  }
  // 눈: 금빛 테 + 검은 눈동자 + 반짝임
  const eu = 0.9;
  const ez = Z0 + eu * LEN;
  const [, ew] = prof(eu);
  for (const s of [1, -1]) {
    if (!tiny) parts.push(sphereAt(0.03, s * (ew * 0.82), 0.018, ez, SW.eyeRing, 0.55, 1, 1, Math.round(14 * detail) + 4));
    parts.push(sphereAt(tiny ? 0.026 : 0.021, s * (ew * 0.82 + 0.008), 0.019, ez + 0.002, SW.pupil, 0.55, 1, 1, tiny ? 6 : Math.round(12 * detail) + 4));
    if (!tiny) parts.push(sphereAt(0.0065, s * (ew * 0.82 + 0.0135), 0.026, ez + 0.008, SW.white, 1, 1, 1, 6));
  }
  for (const g of parts) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('slot', new THREE.BufferAttribute(new Float32Array(n), 1));
  }
  const geo = merge(parts);
  geo.deleteAttribute('part');
  geo.deleteAttribute('slot');
  geo.deleteAttribute('color');
  geo.computeBoundingSphere();
  return geo;
}

// 몸 그림: 남색 등 → 금속성 파란 띠 → 은빛 옆구리 → 흰 배, 아가미 선, 입 선, 배의 옅은 줄무늬
function tunaTexture(gold = false) {
  const W = 512;
  const Hh = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Hh;
  const g = c.getContext('2d');
  const img = g.createImageData(W, Hh);
  const col = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const back = col(gold ? '#b8740f' : PAL.tunaBack);
  const blue = col(gold ? '#f2be3c' : PAL.tunaBlue);
  const silver = col(gold ? '#ffe9a6' : PAL.tunaSilver);
  const belly = col(gold ? '#fff8de' : PAL.tunaBelly);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const sm = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let py = 0; py < Hh; py++) {
    const v = 1 - (py + 0.5) / Hh; // 1 위(등) … 0.5 아래(배) … 0 위
    const th = (1 - v) * Math.PI * 2;
    const y = Math.cos(th); // 1 등, -1 배
    for (let px = 0; px < W; px++) {
      const i = (py * W + px) * 4;
      const ux = (px + 0.5) / W;
      if (ux > 0.94) {
        // 색 견본
        const k = Math.floor((py / Hh) * 8);
        const sw = (gold ? ['#c98a1a', '#fff1a8', '#ffe27a', '#101320', '#ffffff', '#e0a32a', '#ffffff', '#ffffff'] : [PAL.tunaFin, PAL.tunaFinlet, '#d9b44a', '#101320', '#ffffff', '#3a4a78', '#ffffff', '#ffffff'])[k];
        const cc = col(sw);
        img.data[i] = cc[0];
        img.data[i + 1] = cc[1];
        img.data[i + 2] = cc[2];
        img.data[i + 3] = 255;
        continue;
      }
      const u = ux / 0.92;
      // 등과 옆구리 경계가 살짝 물결친다
      const wave = Math.sin(u * 40) * 0.025 + Math.sin(u * 13 + 1) * 0.03;
      let cc;
      const bd = 0.28 + wave - (u > 0.8 ? (u - 0.8) * 0.6 : 0);
      if (y > bd + 0.12) cc = mix(back, blue, sm(0.95, bd + 0.12, y) * 0.35);
      else if (y > bd) cc = mix(blue, back, sm(bd, bd + 0.12, y));
      else if (y > -0.25) cc = mix(silver, blue, sm(bd - 0.2, bd, y));
      else cc = mix(belly, silver, sm(-0.75, -0.25, y));
      // 배 쪽 옅은 세로 점줄
      if (y < bd - 0.05 && y > -0.85) {
        const stripe = Math.max(0, Math.sin(u * 120)) ** 6 * Math.max(0, Math.sin((y + 1) * 30)) ** 2;
        cc = mix(cc, [255, 255, 255], stripe * 0.35);
      }
      // 금속성 하이라이트 띠
      cc = mix(cc, gold ? [255, 236, 170] : [124, 152, 198], Math.exp(-(((y - (bd - 0.04)) / 0.05) ** 2)) * 0.4);
      // 아가미 덮개 선
      const gill = 0.83 + (1 - y * y) * 0.02;
      if (Math.abs(u - gill) < 0.006 && y < 0.6 && y > -0.7) cc = mix(cc, [25, 35, 60], 0.65);
      // 입 선
      if (u > 0.93 && Math.abs(y + 0.08) < 0.035 + (1 - u) * 0.1) cc = mix(cc, [30, 30, 45], 0.7 * sm(0.93, 0.95, u));
      // 꼬리자루는 어둡게
      if (u < 0.06) cc = mix(cc, back, 0.5);
      img.data[i] = cc[0];
      img.data[i + 1] = cc[1];
      img.data[i + 2] = cc[2];
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// 헤엄 셰이더: 꼬리 쪽으로 갈수록 크게 휜다. iSwim = (속도, 위상, 세기, 크기 배수)
const SWIM_PARS = /* glsl */ `
attribute vec4 iSwim;
attribute float iClip;
varying float vCutY;
uniform float uTime;
vec3 swim(vec3 p) {
  float k = smoothstep(0.32, -0.62, p.z);
  float wv = sin(uTime * iSwim.x + iSwim.y - p.z * 4.5);
  p.x += wv * iSwim.z * (k * k * 0.075 + 0.006) + iSwim.w * 0.2 * k * k;
  return p;
}
`;
function injectSwim(shader, uniforms, outline = 0) {
  shader.uniforms.uTime = uniforms.uTime;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${SWIM_PARS}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed = swim(transformed${outline ? ` + normal * ${outline.toFixed(4)}` : ''});`)
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
#ifdef USE_INSTANCING
  vCutY = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y - iClip;
#else
  vCutY = 1.0;
#endif`,
    );
  // 레이저 고리 아래로 내려간 부분은 그리지 않는다(썰려 나간 것처럼)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vCutY;')
    .replace('#include <clipping_planes_fragment>', 'if (vCutY < 0.0) discard;\n#include <clipping_planes_fragment>');
}

// 물 위 그림자: 물 위로 뜬 높이만큼 해 반대쪽으로 밀린 납작한 실루엣.
// 겹쳐도 한 번만 어두워지도록 MIN 블렌딩으로 물색을 남색까지만 눌러 준다.
function injectShade(shader, uniforms) {
  shader.uniforms.uTime = uniforms.uTime;
  shader.uniforms.uShadeDir = uniforms.uShadeDir;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${SWIM_PARS}\nuniform vec2 uShadeDir;\nvarying float vLift;`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = swim(transformed);')
    .replace(
      '#include <project_vertex>',
      `vec4 wp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wp = instanceMatrix * wp;
#endif
wp = modelMatrix * wp;
vLift = wp.y;
vCutY = wp.y - iClip;
wp.xz += uShadeDir * max(wp.y, 0.0);
wp.y = 0.014;
vec4 mvPosition = viewMatrix * wp;
gl_Position = projectionMatrix * mvPosition;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vLift;\nvarying float vCutY;')
    .replace('#include <clipping_planes_fragment>', 'if (vLift < 0.0 || vCutY < 0.0) discard;\n#include <clipping_planes_fragment>')
    // 높이 뜬 것(갈고리에 걸린 참치 등)은 그림자가 옅어지다 사라진다
    .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(1.0), smoothstep(1.4, 2.6, vLift));\n#include <opaque_fragment>');
}

let SHARED = null;
let ENV = null;
export function tunaMaterials(envMap = null) {
  if (envMap) ENV = envMap;
  if (SHARED) return SHARED;
  const uniforms = { uTime: { value: 0 }, uShadeDir: { value: new THREE.Vector2(0.625, 0.125) } };
  const map = tunaTexture(false);
  const body = new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.18, envMap: ENV, envMapIntensity: 0.6 });
  body.onBeforeCompile = (s) => injectSwim(s, uniforms);
  body.customProgramCacheKey = () => 'tuna-body';
  const goldBody = new THREE.MeshStandardMaterial({ map: tunaTexture(true), roughness: 0.2, metalness: 0.6, envMap: ENV, envMapIntensity: 1.5, emissive: '#6b4200', emissiveIntensity: 0.25 });
  goldBody.onBeforeCompile = (s) => injectSwim(s, uniforms);
  goldBody.customProgramCacheKey = () => 'tuna-gold';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (s) => injectSwim(s, uniforms);
  depth.customProgramCacheKey = () => 'tuna-depth';
  const line = new THREE.MeshBasicMaterial({ color: PAL.tunaOutline, side: THREE.BackSide });
  line.onBeforeCompile = (s) => injectSwim(s, uniforms, 0.0065);
  line.customProgramCacheKey = () => 'tuna-line';
  const shade = new THREE.MeshBasicMaterial({
    color: PAL.seaShade,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MinEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    toneMapped: false,
  });
  shade.onBeforeCompile = (s) => injectShade(s, uniforms);
  shade.customProgramCacheKey = () => 'tuna-shade';
  // 인스턴스 묶음(TunaBatch)용 body 쌍둥이: 보통 메시(간판·좌판의 한 마리)와 한 재질을 번갈아 쓰면 three가 프로그램을 다시 고른다.
  // 셰이더 캐시 열쇠가 같아 새로 컴파일하지 않는다. 게임 난수 순서를 밀지 않게 quiet 안에서 만든다(fx.js)
  const instBody = quiet(() => body.clone());
  instBody.onBeforeCompile = body.onBeforeCompile;
  instBody.customProgramCacheKey = body.customProgramCacheKey;
  SHARED = { uniforms, map, body, instBody, goldBody, depth, line, shade };
  return SHARED;
}

const GEO = new Map();
export function tunaGeometry(detail = 1) {
  if (!GEO.has(detail)) GEO.set(detail, buildTuna({ detail }));
  return GEO.get(detail);
}

// 여러 마리를 인스턴스 하나로: add()가 돌려주는 대리 객체(Object3D)를 움직이면 된다
export class TunaBatch {
  constructor(scene, capacity, { detail = 1, outline = false, shadow = true, gold = false, waterShade = true } = {}) {
    const geo = tunaGeometry(detail).clone();
    this.swim = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.swim.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iSwim', this.swim);
    this.clip = new THREE.InstancedBufferAttribute(new Float32Array(capacity).fill(-1e4), 1);
    this.clip.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iClip', this.clip);
    const M = tunaMaterials();
    this.mesh = new THREE.InstancedMesh(geo, gold ? M.goldBody : M.instBody, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = shadow;
    this.mesh.customDepthMaterial = M.depth;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    if (outline) {
      this.line = new THREE.InstancedMesh(geo, M.line, capacity);
      this.line.instanceMatrix = this.mesh.instanceMatrix;
      this.line.frustumCulled = false;
      this.line.count = 0;
      scene.add(this.line);
    }
    if (waterShade) {
      this.shade = new THREE.InstancedMesh(geo, M.shade, capacity);
      this.shade.instanceMatrix = this.mesh.instanceMatrix;
      this.shade.frustumCulled = false;
      this.shade.count = 0;
      this.shade.renderOrder = 3;
      scene.add(this.shade);
    }
    this.capacity = capacity;
    this.items = [];
    this.sphere = boundsOf(geo);
  }

  // length: 월드 길이
  add(length = 3.6, { speed = 7, amp = 1 } = {}) {
    const o = new THREE.Object3D();
    o.userData.tuna = { length, speed, amp, phase: Math.random() * 6.28, angle: 0, clipY: -1e4 };
    this.items.push(o);
    return o;
  }

  remove(o) {
    const i = this.items.indexOf(o);
    if (i >= 0) this.items.splice(i, 1);
    o.removeFromParent();
  }

  // fresh: 부르는 쪽(Game.render)이 이번 프레임 장면 행렬을 막 갱신했다. 그러면 장면에 붙은(isLive) 대리의 matrixWorld가 이미 맞으니
  // 조상까지 다시 짜지 않는다. fresh가 없으면 행렬을 갱신한다.
  update(fresh = false) {
    // limit: 느린 기기에서 그리는 마릿수를 줄일 때 쓴다(앞에서부터 limit마리 가운데서 그린다)
    const total = Math.min(this.items.length, this.capacity, this.limit ?? Infinity);
    const A = this.swim.array;
    const C = this.clip.array;
    // 헤엄 값·자르는 높이는 거의 그대로다(배경 떼는 한 번도 안 바뀐다): 바뀐 칸이 있는 프레임에만 올린다.
    // 배열이 Float32라 바뀌었는지는 써 넣은 뒤 읽어서 비교한다
    let swimDirty = false;
    let clipDirty = false;
    // n은 이번 프레임에 그리는 수다. 숨은 것과 화면 밖의 것(fx.js inView)은 칸을 차지하지 않는다.
    let n = 0;
    for (let i = 0; i < total; i++) {
      const o = this.items[i];
      if (!o.visible || !isLive(o)) continue;
      const d = o.userData.tuna;
      if (!fresh) o.updateWorldMatrix(true, false);
      _m.copy(o.matrixWorld).multiply(_s.makeScale(d.length, d.length, d.length));
      if (!inView(_m, this.sphere)) continue;
      this.mesh.setMatrixAt(n, _m);
      if (put(A, n * 4, d.speed)) swimDirty = true;
      if (put(A, n * 4 + 1, d.phase)) swimDirty = true;
      if (put(A, n * 4 + 2, d.amp)) swimDirty = true;
      if (put(A, n * 4 + 3, d.angle)) swimDirty = true;
      if (put(C, n, d.clipY)) clipDirty = true;
      n++;
    }
    this.mesh.count = n;
    if (this.line) this.line.count = n;
    if (this.shade) this.shade.count = n;
    // 그릴 것이 없으면 메시를 끈다(이유는 items.js ItemLayer)
    this.mesh.visible = n > 0;
    if (this.line) this.line.visible = n > 0;
    if (this.shade) this.shade.visible = n > 0;
    // 몸·외곽선·물 그림자 메시가 instanceMatrix와 기하(iSwim·iClip)를 같이 쓰니 버퍼마다 한 번씩만
    sendPrefix(this.mesh.instanceMatrix, n);
    if (swimDirty) sendPrefix(this.swim, n);
    if (clipDirty) sendPrefix(this.clip, n);
  }
}

const _m = new THREE.Matrix4();
const _s = new THREE.Matrix4();

// 배열 칸에 써 넣고, 저장된 값(Float32로 반올림된 값)이 바뀌었으면 true
function put(arr, i, v) {
  const old = arr[i];
  arr[i] = v;
  return arr[i] !== old;
}

// 장면 그래프 맨 위까지 이어져 있고 중간에 숨긴 조상이 없나
function isLive(o) {
  let p = o;
  while (p) {
    if (!p.visible) return false;
    if (p.isScene) return true;
    p = p.parent;
  }
  return false;
}

// 정적인 한 마리(간판 등): 헤엄 속성을 0으로 채운 기하
export function staticTunaGeometry(detail = 1) {
  const g = tunaGeometry(detail).clone();
  g.setAttribute('iSwim', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4));
  g.setAttribute('iClip', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(-1e4), 1));
  return g;
}
