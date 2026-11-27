// 얼음 바다 옆 캠프의 움직이지 않는 세계: 빛, 바다, 눈 지형, 전나무·얼음 절벽·눈 식물.
import * as THREE from 'three';
import * as W from './winter.js';
import { DECK_Y, CAMERA, CAMP, ICEBERGS, KINGDOM, ISLAND, ISLAND_SHIFT, FISH_ZONES, landSdf, terrainSdf, islandOn } from './config.js';
import { fbm2 } from './noise.js';
import { PAL } from './art/palette.js';
import { setupLighting } from './render/lighting.js';
import { pineGeometry, iceGeometry, plantGeometry, propMaterial, mergeVC } from './art/props.js';
import { quiet, ease } from './fx.js';

// 해안선 거리장을 텍스처로 구워 셰이더와 공유한다
const SDF_RES = 512;
const SDF_X0 = -60;
const SDF_Z0 = -60;
const SDF_SIZE = 120;
const SDF_RANGE = 10;
// 지형이 수면(y=0)을 지나는 곳 = 거리장 0에서 이만큼 바다 쪽
const SHORE_OFFSET = 0.17;
// 해 그림자 맵 해상도와 PCF 반경. 반경은 텍셀 단위(셰이더가 radius / mapSize로 UV를 잡는다)라
// 해상도와 반경을 같이 반으로 줄이면 월드에서 번지는 폭은 그대로다.
// 깊이·색 버퍼를 매 프레임 지우고 다시 그리는 양은 1/4로 준다.
const SHADOW_MOBILE = { size: 1024, radius: 4.5 };
const SHADOW_DESKTOP = { size: 1536, radius: 4.5 };

// 부팅 때 구운 해안선 거리장(Uint8). 참치 떼 회피처럼 매끈한 근삿값이면 되는 곳이 fbm 대신 읽는다
let BAKED = null;

// 구운 거리장을 이중선형으로 읽는다: 셰이더와 같은 텍셀 중심 배치, 범위 밖은 가장자리 값(ClampToEdge).
// 양자화 간격 2·SDF_RANGE/255 ≈ 0.08, 범위 ±SDF_RANGE에서 잘린다. 굽기 전이면 원래 함수를 쓴다
export function bakedLandSdf(x, z) {
  const D = BAKED;
  if (!D) return landSdf(x, z);
  const u = Math.max(0, Math.min(SDF_RES - 1, ((x - SDF_X0) / SDF_SIZE) * SDF_RES - 0.5));
  const v = Math.max(0, Math.min(SDF_RES - 1, ((z - SDF_Z0) / SDF_SIZE) * SDF_RES - 0.5));
  const i = Math.min(SDF_RES - 2, Math.floor(u));
  const j = Math.min(SDF_RES - 2, Math.floor(v));
  const fx = u - i;
  const fz = v - j;
  const k = j * SDF_RES + i;
  const a = D[k] + (D[k + 1] - D[k]) * fx;
  const b = D[k + SDF_RES] + (D[k + SDF_RES + 1] - D[k + SDF_RES]) * fx;
  return ((a + (b - a) * fz) / 255) * 2 * SDF_RANGE - SDF_RANGE;
}

const WATER_VS = /* glsl */ `
uniform float uTime;
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float wave = sin(w.x * 0.32 + uTime * 1.05) * 0.035
             + sin(w.z * 0.41 - uTime * 0.85) * 0.035
             + sin((w.x + w.z) * 0.9 + uTime * 1.9) * 0.012;
  w.y += wave;
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const WATER_FS = /* glsl */ `
uniform float uTime;
uniform sampler2D uSdf;
uniform vec4 uSdfRect;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uSunDir;
uniform vec2 uRight;
varying vec3 vWorld;

float landDist(vec2 p) {
  vec2 uv = (p - uSdfRect.xy) / uSdfRect.z;
  return texture2D(uSdf, uv).r * uSdfRect.w * 2.0 - uSdfRect.w - ${SHORE_OFFSET.toFixed(3)};
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }

void main() {
  vec2 p = vWorld.xz;
  float d = landDist(p);
  // 해안에서 멀어질수록: 청록 → 파랑 → 짙은 파랑
  vec3 col = mix(uShallow, uMid, smoothstep(0.4, 5.5, d));
  col = mix(col, uDeep, smoothstep(6.0, 20.0, d));
  float n = fbm(p * 0.06 + vec2(uTime * 0.012, uTime * 0.009));
  col *= 0.93 + n * 0.14;
  // 물결 결(밝은 띠가 천천히 흐른다)
  float ripple = noise(vec2(dot(p, uRight) * 0.5, dot(p, vec2(-uRight.y, uRight.x)) * 1.6) + vec2(uTime * 0.18, uTime * 0.05));
  col += smoothstep(0.62, 0.9, ripple) * 0.05;
  // 바람 결: 가늘고 긴 흰 획
  vec2 sp = vec2(dot(p, uRight) * 0.32, dot(p, vec2(-uRight.y, uRight.x)) * 3.4) + vec2(uTime * 0.35, uTime * 0.04);
  float streak = smoothstep(0.78, 0.86, noise(sp)) * smoothstep(0.35, 0.7, noise(p * 0.07 + vec2(7.0, 3.0) + uTime * 0.02));
  col = mix(col, vec3(1.0), streak * 0.55 * smoothstep(1.2, 3.0, d));
  // 해 반짝임
  float e = 0.12;
  vec2 q = p * 0.75 + vec2(uTime * 0.32, uTime * 0.21);
  float h0 = noise(q);
  vec3 nrm = normalize(vec3((h0 - noise(q + vec2(e, 0.0))) * 1.6, 1.0, (h0 - noise(q + vec2(0.0, e))) * 1.6));
  vec3 viewDir = normalize(cameraPosition - vWorld);
  vec3 hv = normalize(uSunDir + viewDir);
  col += pow(max(dot(nrm, hv), 0.0), 300.0) * 0.9;
  // 해안 거품: 하얀 테두리 + 나란한 흰 물결선 세 줄(살짝 밀려왔다 빠진다)
  float wob = (noise(p * 1.6 + uTime * 0.5) - 0.5) * 0.3;
  float shore = 1.0 - smoothstep(0.0, 0.22, d + wob);
  float lines = 0.0;
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float c = 0.42 + fk * 0.58 + sin(uTime * 0.9 - fk * 0.8) * 0.09;
    float w = 0.05 - fk * 0.008;
    float l = 1.0 - smoothstep(w * 0.5, w, abs(d + wob * 0.6 - c));
    l *= smoothstep(0.25, 0.55, noise(p * (0.9 + fk * 0.3) + vec2(fk * 13.0, uTime * 0.12)));
    lines += l * (1.0 - fk * 0.22);
  }
  float foam = clamp(shore + lines, 0.0, 1.0);
  col = mix(col, uFoam, foam * 0.92);
  float alpha = mix(0.62, 0.86, smoothstep(0.3, 4.0, d));
  alpha = max(alpha, foam * 0.95);
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// 평평하게 다질 곳: 캠프 바닥 전체(나중에 열리는 요리 마당까지)와 손님·구경꾼이 서는 동쪽 눈밭.
// 땅은 부팅 때 한 번만 굽는다: 요리 마당 자리도 처음부터 다져 둬야 마당이 열릴 때 바닥이 눈 둔덕에 묻히지 않는다
const FLAT_RECTS = [
  [CAMP.base.x0, CAMP.base.x1, CAMP.base.z0, CAMP.yard2.z1],
  [CAMP.base.x1, 34, -8.4, 18.0],
];
// 섬이 솟을 때만 마루 자리를 다져 눈 둔덕에 묻히지 않게 한다. 섬이 솟기 전에는 바다라 땅을 그대로 둔다.
const ISLAND_FLAT = [KINGDOM.floor.x0, KINGDOM.floor.x1, KINGDOM.floor.z0, KINGDOM.floor.z1];

function walkDist(x, z) {
  let d = Infinity;
  for (const [x0, x1, z0, z1] of FLAT_RECTS) {
    const dx = Math.max(x0 - x, 0, x - x1);
    const dz = Math.max(z0 - z, 0, z - z1);
    d = Math.min(d, Math.hypot(dx, dz));
  }
  if (islandOn()) {
    const [x0, x1, z0, z1] = ISLAND_FLAT;
    d = Math.min(d, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)));
  }
  return d;
}

// 섬이 솟을 때 다시 셈하는 땅 범위: 섬 둘레 이만큼(섬 해안의 바다 비탈은 해안에서 3.6쯤에서 바닥(-2.4)에 닿고, 마루 다짐·둔덕은 마루에서 3.5까지)
const ISLAND_LAND_PAD = 6;
// 다시 굽는 거리장 범위: 섬 둘레 이만큼(거리장은 ±SDF_RANGE에서 잘리고 섬 해안은 fbm으로 0.45까지 나온다)
const ISLAND_SDF_PAD = SDF_RANGE + 1;
// 섬이 솟는 시간(초), 거리장(해안 거품·물빛)이 따라오기 시작하는 때(솟는 정도 0~1)
const RISE_TIME = 1.8;
const RISE_SDF_FROM = 0.55;
// 넷째 얼음 덩어리가 새 자리로 떠밀려 가는 시간(초)
const BERG_TIME = 2.4;
// 섬 가장자리(서·북쪽)의 전나무 [x, z, 크기, 순번]: 섬이 솟을 때 따로 구워 같이 올린다. 순번은 모양(씨앗)·방향이다
// 모양과 방향이 달라지지 않게 순번을 지킨다. 바로 마루를 깔 자리에는 나무를 올리지 않는다.
const ISLAND_TREES = [
  [-39.0, 0.6, 1.1, 27],
  [-38.9, -4.6, 1.25, 28],
  [-35.0, -9.0, 1.0, 29],
  [-24.0, -8.9, 0.95, 30],
];
// 섬이 솟을 때 물보라가 튀는 해안 자리(동쪽 다리 어귀에서 시작해 섬을 한 바퀴)
const ISLAND_SPLASH = [[-22.4, -2.0], [-22.8, 3.5], [-26.5, 7.3], [-32.0, 7.4], [-37.6, 6.2], [-40.3, 0.0], [-39.6, -7.2], [-34.0, -10.3], [-28.0, -10.3], [-23.2, -8.4]];

function smooth(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// 눈 지형 높이(바다 밑은 음수). 지형 메시와 그 위에 심는 나무·식물이 같이 쓴다.
function groundY(x, z) {
  const d = terrainSdf(x, z);
  const wd = walkDist(x, z);
  let h;
  if (d >= 0) h = Math.max(-2.4, 0.1 - d * 0.55 - d * d * 0.015);
  else h = 0.1 + 0.39 * smooth(0, 1.1, -d);
  const mound = fbm2(x * 0.11 + 5, z * 0.11 - 2);
  if (d < 0) h += Math.max(0, mound - 0.42) * 3.0 * smooth(0.5, 3.5, wd) * smooth(0.3, 2.2, -d);
  if (wd < 0.25) h = DECK_Y - 0.012;
  return h;
}

// 정점색 소품들을 월드 위치째로 한 덩어리로 합친다(그리기 한 번)
function bake(items) {
  const parts = [];
  const m = new THREE.Matrix4();
  for (const { geo, x, y = DECK_Y, z, s = 1, ry = 0, sx, sz } of items) {
    const g = geo.clone();
    m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sx || s, s, sz || s));
    g.applyMatrix4(m);
    parts.push(g);
  }
  return mergeVC(parts);
}

export function buildWorld(game) {
  const { scene, renderer } = game;

  // ── 빛 ──
  const S = game.mobile ? SHADOW_MOBILE : SHADOW_DESKTOP;
  const L = setupLighting(scene, renderer, { shadowSize: S.size, shadowRadius: S.radius, extent: 12 });
  scene.background = new THREE.Color(PAL.seaMid);
  const { sun, sunOffset } = L;

  // ── 해안선 거리장 ──
  const sdfData = new Uint8Array(SDF_RES * SDF_RES);
  for (let j = 0; j < SDF_RES; j++) {
    for (let i = 0; i < SDF_RES; i++) {
      const x = SDF_X0 + ((i + 0.5) / SDF_RES) * SDF_SIZE;
      const z = SDF_Z0 + ((j + 0.5) / SDF_RES) * SDF_SIZE;
      const d = landSdf(x, z);
      sdfData[j * SDF_RES + i] = Math.round(Math.max(0, Math.min(1, (d + SDF_RANGE) / (2 * SDF_RANGE))) * 255);
    }
  }
  BAKED = sdfData;
  const sdfTex = new THREE.DataTexture(sdfData, SDF_RES, SDF_RES, THREE.RedFormat, THREE.UnsignedByteType);
  sdfTex.magFilter = THREE.LinearFilter;
  sdfTex.minFilter = THREE.LinearFilter;
  sdfTex.wrapS = sdfTex.wrapT = THREE.ClampToEdgeWrapping;
  sdfTex.needsUpdate = true;

  // ── 바다 ──
  const waterGeo = new THREE.PlaneGeometry(240, 240, 150, 150);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VS,
    fragmentShader: WATER_FS,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSdf: { value: sdfTex },
      uSdfRect: { value: new THREE.Vector4(SDF_X0, SDF_Z0, SDF_SIZE, SDF_RANGE) },
      uDeep: { value: new THREE.Color(PAL.seaDeep) },
      uMid: { value: new THREE.Color(PAL.seaMid) },
      uShallow: { value: new THREE.Color(PAL.seaShallow) },
      uFoam: { value: new THREE.Color(PAL.foam) },
      uSunDir: { value: sunOffset.clone().normalize() },
      uRight: { value: new THREE.Vector2(Math.cos(CAMERA.yaw), -Math.sin(CAMERA.yaw)) },
    },
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.renderOrder = 2;
  scene.add(water);

  // ── 눈 지형 + 해저(한 장의 높이장) ──
  const T = 150;
  const SEG = 210;
  const tg = new THREE.PlaneGeometry(T, T, SEG, SEG);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  const tc = new Float32Array(tp.count * 3);
  const cSnow = new THREE.Color(PAL.snow);
  const cShade = new THREE.Color(PAL.snowShade);
  const cIce = new THREE.Color(PAL.ice);
  const cSand = new THREE.Color('#8fc4d2');
  const cTeal = new THREE.Color('#6a9ac6');
  const cDeep = new THREE.Color('#4f76ad');
  const tmp = new THREE.Color();
  // 높이 h인 땅 한 점의 색(섬이 솟는 동안 raiseIsland도 같은 셈으로 칠한다)
  const groundColor = (x, z, h, d, mound, out) => {
    if (h > 0.02) {
      // 눈: 둔덕 아래쪽과 그늘은 푸르스름하게
      const shade = smooth(0.0, 0.5, mound - 0.3) * 0.45 + (fbm2(x * 0.9, z * 0.9, 2) - 0.5) * 0.18;
      out.copy(cSnow).lerp(cShade, Math.max(0, Math.min(1, shade)));
      if (d > -0.35) out.lerp(cIce, smooth(-0.35, 0.1, d));
    } else {
      const depth = -h;
      if (depth < 0.5) out.copy(cIce).lerp(cSand, depth / 0.5);
      else if (depth < 1.3) out.copy(cSand).lerp(cTeal, (depth - 0.5) / 0.8);
      else out.copy(cTeal).lerp(cDeep, Math.min(1, (depth - 1.3) / 0.9));
    }
    return out;
  };
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i);
    const z = tp.getZ(i);
    const d = terrainSdf(x, z);
    const mound = fbm2(x * 0.11 + 5, z * 0.11 - 2);
    const h = groundY(x, z);
    tp.setY(i, h);
    groundColor(x, z, h, d, mound, tmp);
    tc[i * 3] = tmp.r;
    tc[i * 3 + 1] = tmp.g;
    tc[i * 3 + 2] = tmp.b;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  tg.computeVertexNormals();
  const snowN = W.snowNormalTexture();
  snowN.repeat.set(T / 3, T / 3);
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, normalMap: snowN, normalScale: new THREE.Vector2(0.35, 0.35) }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // ── 소품: 전나무 숲, 얼음 절벽, 눈 식물, 눈 둔덕 ──
  const obstacles = [];
  const pines = [];
  // 나무·둔덕·식물은 전부 땅 위에(서쪽·북쪽은 바로 바다라 남쪽과 동쪽에만), 손님 길과 인파 자리는 피한다.
  // [x, z, 크기, 요리 마당 자리(1) / -1(뺐다)]: 요리 마당 자리의 나무는 따로 구워 두었다가(yard2) 마당을 열 때 치운다.
  // 순번이 모양(씨앗)과 방향을 정하니 지우거나 순서를 바꾸지 않는다(뺀 것도 자리를 남긴다).
  // 마당 남쪽 울타리(z 14.5) 너머는 배경일 뿐이다: 카메라가 남쪽에서 내려다보니 울타리 바로 뒤의 큰 나무는 화면 아래쪽(폰에서는 엄지 자리)을
  // 다 덮는다. 그래서 바로 뒤 줄은 빼고, 한 줄만 울타리에서 4.5 넘게 떨어진 곳에 작게(키 약 2.2) 둔다: 화면 맨 아래에 꼭대기만 걸쳐
  // 숲 어귀로 읽히고 마당 남쪽 끝은 안 가린다. 동쪽 나무는 식당 손님 길과 새 구경꾼 자리를 비켜 둔다
  const trees = [
    [-9.0, 12.5, 0.9, 1], [-6.1, 13.1, 1.0, 1], [-2.9, 12.6, 0.85, 1], [0.5, 13.3, 1.0, 1], [3.5, 12.8, 0.9, 1],
    [-7.6, 16.3, 1.2, -1], [-4.2, 15.85, 1.1, -1], [-1.0, 15.9, 1.25, -1], [2.2, 15.9, 1.15, -1], [5.2, 15.8, 1.2, -1],
    [-9.4, 19.0, 0.85], [-5.6, 19.5, 0.8], [-1.9, 19.1, 0.85], [1.7, 19.6, 0.8], [5.0, 19.2, 0.85],
    [17.2, -6.6, 1.2, 2], [18.8, 3.9, 1.1], [18.7, 16.9, 1.2], [19.8, -4.9, 1.4, 2], [20.4, 4.2, 1.3], [20.2, 17.4, 1.45],
    // 부팅 때 짓는 물체 수(uuid 차례)를 지키려고 섬 전나무(ISLAND_TREES)는 섬이 솟을 때 짓는다.
  ];
  // 태그 2: 2단계 시장 자리(부두 시장을 사면 치운다)
  const yard2Items = [];
  const marketItems = [];
  const bin = (tag, rest) => (tag === 2 ? marketItems : tag ? yard2Items : rest);
  trees.forEach(([x, z, s, tag], i) => {
    if (tag === -1) return;
    bin(tag, pines).push({ geo: pineGeometry(i * 7 + 3, s > 1.22 ? 4 : 3), x, y: groundY(x, z) - 0.04, z, s, ry: i * 1.7 });
  });
  const iceItems = ICEBERGS.map(([x, z, s], i) => ({ geo: iceGeometry(i * 5 + 1, 3), x, y: -0.3, z, s, ry: i * 1.3 }));
  // [x, z, 1(요리 마당 자리) / -1(뺐다: 주문 썰매 길과 구경꾼 자리)]. 뺀 것도 자리를 남겨 다른 식물의 모양이 그대로다
  // 끝의 넷: 요리 마당 남쪽 눈밭의 낮은 눈 식물(나무를 뺀 자리가 맨눈으로만 보이지 않게, 울타리에서 2 넘게 떨어뜨린다)
  const plants = [
    [-8.4, 11.3, 1], [-1.0, 11.5, 1], [2.2, 11.2, 1], [-4.6, 14.2, 1], [0.8, 14.6, 1], [16.4, 2.6, -1], [16.6, 12.2], [18.9, -7.4, 2],
    [-7.0, 16.9], [-3.6, 17.3], [-0.2, 16.7], [2.8, 17.4],
  ];
  const plantItems = [];
  plants.forEach(([x, z, tag], i) => {
    if (tag === -1) return;
    bin(tag, plantItems).push({ geo: plantGeometry(i + 2), x, y: groundY(x, z) - 0.02, z, s: 1.1 + (i % 3) * 0.25, ry: i });
  });
  const vm = propMaterial();
  const forest = new THREE.Mesh(bake([...pines, ...iceItems, ...plantItems]), vm);
  forest.castShadow = true;
  forest.receiveShadow = true;
  scene.add(forest);
  // 넷째 얼음 덩어리가 합친 숲 기하에서 차지하는 꼭짓점(bake → mergeVC는 색인 없는 기하를 차례로 잇는다).
  // 섬이 솟으면 이 꼭짓점만 옮긴다. 물체를 새로 만들지 않아 uuid 차례가 섬 전 판과 같고 같은 씨앗의 판이 그대로다.
  const vcount = (it) => (it.geo.index ? it.geo.index.count : it.geo.attributes.position.count);
  let bergAt = 0;
  for (const it of pines) bergAt += vcount(it);
  for (let i = 0; i < ISLAND_SHIFT.berg; i++) bergAt += vcount(iceItems[i]);
  const bergN = vcount(iceItems[ISLAND_SHIFT.berg]);

  // 확장 전 남쪽 빈터: 어린 전나무·눈 식물·둔덕이 있다가 확장하면 치워진다
  const yardItems = [
    { geo: pineGeometry(41, 3), x: -7.2, z: 6.2, s: 1.1, ry: 0.4 },
    { geo: pineGeometry(43, 3), x: -1.2, z: 8.2, s: 1.05, ry: 1.2 },
    { geo: pineGeometry(47, 3), x: 2.0, z: 5.0, s: 0.95, ry: 2.2 },
    { geo: pineGeometry(49, 3), x: -8.6, z: 8.8, s: 1.0, ry: 0.9 },
    { geo: pineGeometry(53, 3), x: -4.4, z: 7.6, s: 0.9, ry: 1.9 },
    { geo: pineGeometry(57, 3), x: 0.4, z: 5.4, s: 0.8, ry: 0.3 },
    { geo: plantGeometry(31), x: -5.6, z: 8.6, s: 1.2 },
    { geo: plantGeometry(33), x: -2.8, z: 4.6, s: 1.0 },
    { geo: plantGeometry(35), x: 2.8, z: 8.8, s: 1.1 },
  ];
  const yardMesh = new THREE.Mesh(bake(yardItems), vm);
  yardMesh.castShadow = true;
  yardMesh.receiveShadow = true;
  scene.add(yardMesh);
  const yard = [yardMesh];
  // 요리 마당 자리(울타리 남쪽 z 10~14.5)의 전나무·눈 식물: 요리 마당을 열면 치운다
  const yard2Mesh = new THREE.Mesh(bake(yard2Items), vm);
  yard2Mesh.castShadow = true;
  yard2Mesh.receiveShadow = true;
  scene.add(yard2Mesh);
  const yard2 = [yard2Mesh];
  // 2단계 시장 자리의 전나무·눈 식물: 부두 시장을 열면 치운다
  const marketMesh = new THREE.Mesh(bake(marketItems), vm);
  marketMesh.castShadow = true;
  marketMesh.receiveShadow = true;
  scene.add(marketMesh);
  const market = [marketMesh];
  // 3단계 섬 마루 자리에 치울 소품(kingdom.js가 clearProps로 부른다). 섬이 솟자마자 마루를 까니 마루 자리에는 아무것도 없다
  const kingdom = [];

  // 거리장 한 칸(텍셀 i, j)을 굽는다
  const bakeTexel = (i, j) => {
    const x = SDF_X0 + ((i + 0.5) / SDF_RES) * SDF_SIZE;
    const z = SDF_Z0 + ((j + 0.5) / SDF_RES) * SDF_SIZE;
    return Math.round(Math.max(0, Math.min(1, (landSdf(x, z) + SDF_RANGE) / (2 * SDF_RANGE))) * 255);
  };
  // 월드 x(또는 z) 범위 a~b → 텍셀 번호 범위(양 끝 포함). o: 거리장 그 축의 시작(SDF_X0 / SDF_Z0)
  const texelSpan = (a, b, o) => [Math.max(0, Math.floor(((a - o) / SDF_SIZE) * SDF_RES - 0.5)), Math.min(SDF_RES - 1, Math.ceil(((b - o) / SDF_SIZE) * SDF_RES - 0.5))];

  // 지형 격자(PlaneGeometry SEG×SEG, rotateX 뒤 행 = z, 열 = x)의 꼭짓점 법선을 범위 [ix0..ix1]×[iy0..iy1] 안에서만 다시 셈한다.
  // 그 꼭짓점에 닿는 삼각형을 다 더하니 computeVertexNormals와 같은 값이다(더하는 차례만 다르다)
  const GX = SEG + 1;
  const tn = tg.attributes.normal;
  const tIdx = tg.index;
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _c = new THREE.Vector3();
  const _n = new THREE.Vector3();
  const _e1 = new THREE.Vector3();
  function localNormals(ix0, ix1, iy0, iy1) {
    const w = ix1 - ix0 + 1;
    const acc = new Float32Array(w * (iy1 - iy0 + 1) * 3);
    const add = (v, n) => {
      const ix = v % GX;
      const iy = (v - ix) / GX;
      if (ix < ix0 || ix > ix1 || iy < iy0 || iy > iy1) return;
      const k = ((iy - iy0) * w + (ix - ix0)) * 3;
      acc[k] += n.x;
      acc[k + 1] += n.y;
      acc[k + 2] += n.z;
    };
    // 칸(cx, cy)마다 삼각형 둘: PlaneGeometry 색인 순서 그대로(a, b, d)와 (b, c, d)
    for (let cy = Math.max(0, iy0 - 1); cy <= Math.min(SEG - 1, iy1); cy++) {
      for (let cx = Math.max(0, ix0 - 1); cx <= Math.min(SEG - 1, ix1); cx++) {
        const q = (cy * SEG + cx) * 6;
        for (let t = 0; t < 2; t++) {
          const va = tIdx.getX(q + t * 3);
          const vb = tIdx.getX(q + t * 3 + 1);
          const vc = tIdx.getX(q + t * 3 + 2);
          _a.fromBufferAttribute(tp, va);
          _b.fromBufferAttribute(tp, vb);
          _c.fromBufferAttribute(tp, vc);
          _n.subVectors(_c, _b).cross(_e1.subVectors(_a, _b));
          add(va, _n);
          add(vb, _n);
          add(vc, _n);
        }
      }
    }
    for (let iy = iy0; iy <= iy1; iy++) {
      for (let ix = ix0; ix <= ix1; ix++) {
        const k = ((iy - iy0) * w + (ix - ix0)) * 3;
        _n.set(acc[k], acc[k + 1], acc[k + 2]).normalize();
        tn.setXYZ(iy * GX + ix, _n.x, _n.y, _n.z);
      }
    }
    tn.clearUpdateRanges();
    tn.addUpdateRange(iy0 * GX * 3, (iy1 - iy0 + 1) * GX * 3);
    tn.needsUpdate = true;
  }

  // ── 3단계: 섬이 바다에서 솟는다(game.applyUnlock 'kingdom'. 섬을 켠 뒤에 부른다: config setIsland) ──
  // 섬 둘레 땅의 높이·색·법선을 다시 셈하고, 거리장(해안 거품·물빛·배경 참치 떼 비키기)을 다시 굽고, 섬 가장자리 전나무를 세우고,
  // 넷째 얼음 덩어리를 새 자리로 민다. animate면 RISE_TIME초에 걸쳐 바다 밑에서 올라오며 해안에 물보라가 튀고, 아니면(불러온 판) 바로.
  // 돌려주는 값: 땅이 다 솟기까지 남은 초(animate가 아니면 0). 새로 짓는 물체(전나무)는 quiet 안에서 짓는다(fx.js)
  let raised = false;
  function raiseIsland(animate) {
    if (raised || !islandOn()) return 0;
    raised = true;
    // 땅: 섬 둘레 범위 안의 꼭짓점 가운데 높이나 색이 바뀌는 것만 옮긴다
    const LP = ISLAND_LAND_PAD;
    const verts = [];
    let ix0 = Infinity;
    let ix1 = -1;
    let iy0 = Infinity;
    let iy1 = -1;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i);
      const z = tp.getZ(i);
      if (x < ISLAND.x0 - LP || x > ISLAND.x1 + LP || z < ISLAND.z0 - LP || z > ISLAND.z1 + LP) continue;
      const d = terrainSdf(x, z);
      const mound = fbm2(x * 0.11 + 5, z * 0.11 - 2);
      const h1 = groundY(x, z);
      groundColor(x, z, h1, d, mound, tmp);
      const h0 = tp.getY(i);
      if (Math.fround(h1) === h0 && Math.fround(tmp.r) === tc[i * 3] && Math.fround(tmp.g) === tc[i * 3 + 1] && Math.fround(tmp.b) === tc[i * 3 + 2]) continue;
      verts.push({ i, x, z, h0, h1, d, mound });
      const ix = i % GX;
      const iy = (i - ix) / GX;
      ix0 = Math.min(ix0, ix);
      ix1 = Math.max(ix1, ix);
      iy0 = Math.min(iy0, iy);
      iy1 = Math.max(iy1, iy);
    }
    const tcol = tg.attributes.color;
    const setLand = (e) => {
      for (const v of verts) {
        const h = e >= 1 ? v.h1 : v.h0 + (v.h1 - v.h0) * e;
        tp.setY(v.i, h);
        groundColor(v.x, v.z, h, v.d, v.mound, tmp);
        tcol.setXYZ(v.i, tmp.r, tmp.g, tmp.b);
      }
      if (!verts.length) return;
      const r0 = iy0 * GX * 3;
      const rn = (iy1 - iy0 + 1) * GX * 3;
      for (const a of [tp, tcol]) {
        a.clearUpdateRanges();
        a.addUpdateRange(r0, rn);
        a.needsUpdate = true;
      }
      // 법선은 바뀐 꼭짓점과 그 둘레 한 칸까지
      localNormals(Math.max(0, ix0 - 1), Math.min(SEG, ix1 + 1), Math.max(0, iy0 - 1), Math.min(SEG, iy1 + 1));
    };
    // 거리장: 섬 둘레 범위의 텍셀 가운데 바뀌는 것만(섬 전 값 → 섬 뒤 값)
    const SP = ISLAND_SDF_PAD;
    const [ti0, ti1] = texelSpan(ISLAND.x0 - SP, ISLAND.x1 + SP, SDF_X0);
    const [tj0, tj1] = texelSpan(ISLAND.z0 - SP, ISLAND.z1 + SP, SDF_Z0);
    const texels = [];
    for (let j = tj0; j <= tj1; j++) {
      for (let i = ti0; i <= ti1; i++) {
        const k = j * SDF_RES + i;
        const to = bakeTexel(i, j);
        if (to !== sdfData[k]) texels.push(k, sdfData[k], to);
      }
    }
    // 거리장은 땅이 거의 다 올라올 때(RISE_SDF_FROM부터) 따라온다: 해안 거품이 아직 물속인 땅 위에 먼저 그려지지 않게
    let sdfAt = -1;
    const setSdf = (e) => {
      const s = Math.max(0, Math.min(1, (e - RISE_SDF_FROM) / (1 - RISE_SDF_FROM)));
      if (s === sdfAt) return;
      sdfAt = s;
      for (let n = 0; n < texels.length; n += 3) sdfData[texels[n]] = s >= 1 ? texels[n + 2] : Math.round(texels[n + 1] + (texels[n + 2] - texels[n + 1]) * s);
      if (s > 0 && texels.length) sdfTex.needsUpdate = true;
    };
    // 섬 가장자리 전나무는 quiet 안에서 지어 같은 씨앗 판의 난수 차례가 달라지지 않게 한다.
    const trees = quiet(() => {
      const items = ISLAND_TREES.map(([x, z, s, n]) => ({ geo: pineGeometry(n * 7 + 3, s > 1.22 ? 4 : 3), x, y: groundY(x, z) - 0.04, z, s, ry: n * 1.7 }));
      const m = new THREE.Mesh(bake(items), vm);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    });
    scene.add(trees);
    // 넷째 얼음 덩어리: 합친 숲 기하의 그 꼭짓점만 민다. 엉뚱한 꼭짓점을 밀지 않게 가운데가 예전 자리인지 먼저 본다
    const fp = forest.geometry.attributes.position;
    const [fx0, fz0] = ISLAND_SHIFT.bergFrom;
    const [fx1, fz1] = ISLAND_SHIFT.bergTo;
    const bergXZ = new Float32Array(bergN * 2);
    let cx = 0;
    let cz = 0;
    for (let v = 0; v < bergN; v++) {
      bergXZ[v * 2] = fp.getX(bergAt + v);
      bergXZ[v * 2 + 1] = fp.getZ(bergAt + v);
      cx += bergXZ[v * 2] / bergN;
      cz += bergXZ[v * 2 + 1] / bergN;
    }
    const bergOk = bergN > 0 && bergAt + bergN <= fp.count && Math.hypot(cx - fx0, cz - fz0) < 1.5;
    if (!bergOk) console.warn('넷째 얼음 덩어리를 숲 기하에서 찾지 못해 옮기지 않아요', cx, cz);
    // 참치(fish.js·shoal.js)가 피해 가는 자리(config ICEBERGS)도 얼음과 같이 옮긴다. 끝에서는 정확히 새 자리(setIsland와 같은 값)
    const B = ICEBERGS[ISLAND_SHIFT.berg];
    const setBerg = (e) => {
      const dx = (fx1 - fx0) * e;
      const dz = (fz1 - fz0) * e;
      B[0] = e >= 1 ? fx1 : fx0 + dx;
      B[1] = e >= 1 ? fz1 : fz0 + dz;
      if (!bergOk) return;
      for (let v = 0; v < bergN; v++) {
        fp.setX(bergAt + v, bergXZ[v * 2] + dx);
        fp.setZ(bergAt + v, bergXZ[v * 2 + 1] + dz);
      }
      fp.clearUpdateRanges();
      fp.addUpdateRange(bergAt * 3, bergN * 3);
      fp.needsUpdate = true;
      if (e >= 1) forest.geometry.computeBoundingSphere();
    };
    // 전나무는 바다 밑(땅이 오르는 만큼 아래)에서 같이 오른다
    const setTrees = (e) => (trees.position.y = (e - 1) * 2.6);
    const step = (e) => {
      setLand(e);
      setSdf(e);
      setTrees(e);
    };
    if (!animate) {
      step(1);
      setBerg(1);
      return 0;
    }
    step(0);
    setBerg(0);
    // 마지막 부름의 e는 늘 1이다(ease.inOutCubic(1) = 1)
    game.tweens.animate(RISE_TIME, (e) => step(e), { ease: ease.inOutCubic });
    game.tweens.animate(BERG_TIME, (e) => setBerg(e), { ease: ease.inOutCubic });
    // 해안을 돌며 물보라(섬이 물을 밀어 올린다)
    ISLAND_SPLASH.forEach(([x, z], n) => game.after(0.2 + n * 0.12, () => game.splash(x, z, 1.25)));
    return RISE_TIME;
  }

  return {
    sun,
    sunOffset,
    env: L.env,
    hemi: L.hemi,
    water,
    waterMat,
    obstacles,
    yard,
    yard2,
    market,
    kingdom,
    raiseIsland,
    // 섬이 솟았나(raiseIsland를 불렀다)
    islandRaised: () => raised,
    // 검사용(tests/sections/Y-kingdom.mjs): 해안선까지의 거리(config)와 구운 거리장, 지금 지도의 섬·참치 구역·넷째 얼음 덩어리
    landAt: (x, z) => landSdf(x, z),
    bakedAt: (x, z) => bakedLandSdf(x, z),
    mapState: () => ({ island: islandOn(), raised, fishWestX0: FISH_ZONES[ISLAND_SHIFT.zone].x0, berg: ICEBERGS[ISLAND_SHIFT.berg].slice(0, 2) }),
    update(dt, t) {
      waterMat.uniforms.uTime.value = t;
    },
  };
}
