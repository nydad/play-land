// 바다와 하늘. 바다는 물결 무늬 한 장(법선·높이·그물 거품)을 세 겹 흘려 그린다: 얕은 물의 그물빛, 하늘 비침, 해 반짝임, 밀려오는 거품,
// 밤에는 오로라 비침. 물결 높이는 셰이더와 똑같은 셈을 seaHeight()로도 내준다(배가 파도를 탄다).
// 하늘 돔은 카메라가 낮아져 지평선이 보일 때만 그린다.
import * as THREE from 'three';
import { CAMERA } from '../config.js';
import { aside } from '../fx.js';
import { MOOD, MOOD_PARS } from './shade.js';

// ── 물결 무늬 한 장(이어 붙는 256²): RG 법선, B 높이, A 그물(세포 경계까지의 거리) ──
const N = 256;
function hash2(ix, iy, m, s) {
  const x = ((ix % m) + m) % m;
  const y = ((iy % m) + m) % m;
  let h = Math.imul(x * 374761393 + y * 668265263 + s * 1274126177, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// 기울기 노이즈(-1~1쯤): 값 노이즈와 달리 격자가 네모로 비치지 않는다
function vnoise(x, y, m, s) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = x - i;
  const fy = y - j;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const g = (di, dj) => {
    const a = hash2(i + di, j + dj, m, s) * Math.PI * 2;
    return Math.cos(a) * (fx - di) + Math.sin(a) * (fy - dj);
  };
  const a = g(0, 0) + (g(1, 0) - g(0, 0)) * u;
  const b = g(0, 1) + (g(1, 1) - g(0, 1)) * u;
  return (a + (b - a) * v) * 1.5;
}
let PATTERN = null;
export function seaPattern() {
  if (PATTERN) return PATTERN;
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const v = y / N;
      let s = 0;
      let a = 0.5;
      for (let o = 0, m = 5; o < 4; o++, m *= 2) {
        // 마루가 뾰족한 물결(1 - |n|)과 둥근 물결을 섞는다
        const n = vnoise(u * m, v * m, m, 11 + o);
        s += a * (0.55 * (1 - Math.abs(n)) + 0.45 * (0.5 + 0.5 * n));
        a *= 0.5;
      }
      h[y * N + x] = s;
    }
  }
  const G = 7; // 한 장에 세포 7×7
  const pts = [];
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) pts.push([i + 0.15 + 0.7 * hash2(i, j, G, 71), j + 0.15 + 0.7 * hash2(i, j, G, 72)]);
  const data = new Uint8Array(N * N * 4);
  const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const k = (y * N + x) * 4;
      const nx = (at(x - 1, y) - at(x + 1, y)) * 9;
      const ny = (at(x, y - 1) - at(x, y + 1)) * 9;
      data[k] = Math.max(0, Math.min(255, 127.5 + nx * 127.5));
      data[k + 1] = Math.max(0, Math.min(255, 127.5 + ny * 127.5));
      data[k + 2] = Math.max(0, Math.min(255, at(x, y) * 255));
      const px = (x / N) * G;
      const py = (y / N) * G;
      const ci = Math.floor(px);
      const cj = Math.floor(py);
      let f1 = 9;
      let f2 = 9;
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          const p = pts[(((cj + dj) % G) + G) % G * G + ((((ci + di) % G) + G) % G)];
          const d = Math.hypot(Math.floor((ci + di) / G) * G + p[0] - px, Math.floor((cj + dj) / G) * G + p[1] - py);
          if (d < f1) {
            f2 = f1;
            f1 = d;
          } else if (d < f2) f2 = d;
        }
      }
      data[k + 3] = Math.max(0, Math.min(255, (f2 - f1) * 255));
    }
  }
  const tex = aside(() => new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  PATTERN = tex;
  return tex;
}

// ── 물결 높이 ──
// 잔물결은 어디나, 너울(uSwell)은 난바다(z < -30)에만 인다. 셰이더와 seaHeight가 같은 식이다
export const WAVES = [
  // 방향 x, z / 파수 / 빠르기 / 몫
  [0.35, 0.94, 0.27, 1.05, 1.0],
  [-0.75, 0.66, 0.43, 1.4, 0.55],
  [0.98, 0.2, 0.71, 1.9, 0.26],
];
const swellAt = (z) => {
  const t = Math.max(0, Math.min(1, (-26 - z) / 12));
  return t * t * (3 - 2 * t);
};
let SWELL = 0;
let TIME = 0;
export function seaHeight(x, z) {
  let h = Math.sin(x * 0.32 + TIME * 1.05) * 0.035 + Math.sin(z * 0.41 - TIME * 0.85) * 0.035;
  const s = SWELL * swellAt(z);
  if (s > 0) for (const [dx, dz, k, w, a] of WAVES) h += s * a * Math.sin((x * dx + z * dz) * k + TIME * w);
  return h;
}

const VS = /* glsl */ `
uniform float uTime;
uniform float uSwell;
varying vec3 vWorld;
varying vec3 vSlope;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float h = sin(w.x * 0.32 + uTime * 1.05) * 0.035 + sin(w.z * 0.41 - uTime * 0.85) * 0.035;
  vec2 g = vec2(0.0);
  float s = uSwell * smoothstep(0.0, 1.0, clamp((-26.0 - w.z) / 12.0, 0.0, 1.0));
  if (s > 0.0) {
${WAVES.map(
  ([dx, dz, k, w, a]) => `    { vec2 dd = vec2(${dx.toFixed(3)}, ${dz.toFixed(3)}); float ph = dot(w.xz, dd) * ${k.toFixed(3)} + uTime * ${w.toFixed(3)};
      h += s * ${a.toFixed(3)} * sin(ph); g += dd * (s * ${(a * k).toFixed(4)} * cos(ph)); }`,
).join('\n')}
  }
  w.y += h;
  vWorld = w.xyz;
  vSlope = vec3(g, h);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FS = (shore) => /* glsl */ `
uniform float uTime;
uniform sampler2D uSdf;
uniform sampler2D uPat;
uniform vec4 uSdfRect;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uTop;
uniform vec3 uLow;
uniform float uAurora;
uniform float uSwell;
uniform vec2 uRight;
varying vec3 vWorld;
varying vec3 vSlope;
${MOOD_PARS}
float landDist(vec2 p) {
  vec2 uv = (p - uSdfRect.xy) / uSdfRect.z;
  // 구운 범위 밖은 난바다다(서북쪽 끝 줄에 섬 물가가 묻어 거품이 길게 끌리지 않게)
  float o = step(-0.0, uv.y) * step(0.0, uv.x);
  return mix(10.0, texture2D(uSdf, uv).r * uSdfRect.w * 2.0 - uSdfRect.w - ${shore.toFixed(3)}, o);
}
void main() {
  vec2 p = vWorld.xz;
  float d = landDist(p);
  float t = uTime;
  // 물결 세 겹
  vec4 a = texture2D(uPat, p * 0.034 + t * vec2(0.0055, 0.0040));
  vec4 b = texture2D(uPat, p.yx * vec2(0.088, -0.088) + t * vec2(-0.011, 0.008));
  vec4 c = texture2D(uPat, p * 0.21 + t * vec2(0.017, -0.021));
  vec2 g = (a.rg - 0.5) * 0.5 + (b.rg - 0.5) * 0.6 + (c.rg - 0.5) * 0.5;
  vec3 n = normalize(vec3(-vSlope.x * 1.4 + g.x * 0.62, 1.0, -vSlope.y * 1.4 + g.y * 0.62));
  vec3 v = normalize(cameraPosition - vWorld);
  float nv = saturate(dot(n, v));
  // 물빛: 얕은 청록 → 파랑 → 짙은 난바다. 경계는 물결로 흔든다
  float dd = d + (a.b - 0.5) * 2.2;
  vec3 col = mix(uShallow, uMid, smoothstep(0.1, 3.6, dd));
  col = mix(col, uDeep, smoothstep(3.0, 10.0, dd));
  // 빛을 머금은 마루: 높은 곳은 밝고 청록, 골은 짙다
  float crest = a.b * 0.55 + b.b * 0.45;
  col *= 0.8 + crest * 0.52;
  col = mix(col, uShallow, saturate(vSlope.z * 0.55 / max(0.12, uSwell)) * 0.22 * step(0.001, uSwell));
  // 그물빛(물 밑에서 어른거리는 햇살): 얕을수록 뚜렷하고 난바다에는 옅게
  float w1 = texture2D(uPat, p * 0.082 + g * 0.09 + t * vec2(0.008, 0.005)).a;
  float w2 = texture2D(uPat, p * 0.061 - g * 0.08 - t * vec2(0.006, 0.009) + 0.37).a;
  float web = smoothstep(0.20, 0.03, w1) * 0.65 + smoothstep(0.16, 0.02, w2) * 0.5;
  float shal = 1.0 - smoothstep(0.6, 5.0, d);
  col += (uFoam * 0.42 + uShallow * 0.4) * web * mix(0.085, 0.42, shal) * (0.5 + 0.5 * a.b);
  // 하늘 비침
  float fres = 0.05 + 0.95 * pow(1.0 - nv, 4.0);
  vec3 r = reflect(-v, n);
  vec3 sky = mix(uLow, uTop, pow(saturate(r.y), 0.55));
  if (uAurora > 0.0) {
    // 오로라가 물에 눕는다: 세로로 길게 끌리는 초록·보라 띠
    vec2 q = vec2(dot(p, uRight), dot(p, vec2(-uRight.y, uRight.x)));
    float s1 = texture2D(uPat, vec2(q.x * 0.018 + t * 0.006, q.y * 0.004 + t * 0.002) + g * 0.05).b;
    float s2 = texture2D(uPat, vec2(q.x * 0.031 - t * 0.008 + 0.4, q.y * 0.006) + g * 0.07).b;
    float band = smoothstep(0.42, 0.78, s1) + 0.7 * smoothstep(0.5, 0.82, s2);
    vec3 au = mix(vec3(0.08, 0.95, 0.55), vec3(0.50, 0.28, 1.0), smoothstep(0.35, 0.75, s2));
    col += au * band * uAurora * (0.10 + 0.5 * fres) * smoothstep(0.5, 3.0, d) * (0.6 + crest * 0.8);
  }
  col = mix(col, sky, saturate(fres * 1.15) * 0.85);
  // 해·달 길: 넓은 윤슬 + 잘게 튀는 반짝임
  vec3 hv = normalize(uSunDir + v);
  float nh = saturate(dot(n, hv));
  col += uSunCol * (pow(nh, 260.0) * 1.7 + pow(nh, 46.0) * 0.075);
  float tw = texture2D(uPat, p * 0.63 + t * vec2(0.03, 0.022)).b * texture2D(uPat, p.yx * 0.47 - t * vec2(0.026, 0.031)).b;
  col += uSunCol * smoothstep(0.50, 0.62, tw) * 0.55 * pow(nh, 14.0);
  // 파도 마루의 흰 물결(너울이 있을 때만)
  // 그물눈이 통째로 드러나면 벌집처럼 보여 물고기를 이긴다: 잔무늬로 끊어 옅은 조각만 남긴다
  float cap = smoothstep(0.7, 1.15, vSlope.z / max(0.2, uSwell) + (c.b - 0.5) * 0.9) * smoothstep(0.1, 0.4, uSwell);
  col = mix(col, uFoam, cap * smoothstep(0.26, 0.05, w1) * smoothstep(0.46, 0.68, b.b * 0.35 + c.b * 0.65) * 0.5);
  // 물가: 밀려왔다 빠지는 흰 거품 + 그물처럼 풀어지는 거품
  float wob = (b.b - 0.5) * 0.55 + (c.b - 0.5) * 0.3;
  float swash = 0.16 + 0.12 * sin(t * 0.9 + a.b * 5.0);
  float edge = 1.0 - smoothstep(swash - 0.04, swash + 0.10, d + wob * 0.5);
  float lace = smoothstep(0.30, 0.06, w1) * (1.0 - smoothstep(0.25, 1.5 + 0.3 * sin(t * 0.7 + a.b * 4.0), d + wob));
  float ring = (1.0 - smoothstep(0.03, 0.09, abs(d + wob * 0.8 - 0.85 - 0.22 * sin(t * 0.62)))) * smoothstep(0.45, 0.62, b.b);
  float foam = saturate(edge + lace * 0.8 + ring * 0.55);
  col = mix(col, uFoam, foam * 0.94);
  float alpha = mix(0.56, 0.9, smoothstep(0.2, 6.0, d));
  alpha = max(alpha, foam * 0.96);
  // 멀수록 물 밑을 가린다(해저 끝이 보이지 않게)
  float z = 1.0 / gl_FragCoord.w;
  alpha = mix(alpha, 1.0, smoothstep(uMood[3].x, uMood[3].y, z));
  gl_FragColor = vec4(moodFog(col), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const CELL = 1.6;
export function makeSea({ sdfTex, rect, shore, sunDir }) {
  // 기하·재질·메시 셋은 예전과 같은 차례로 게임 난수 안에서 짓는다(uuid 수가 그대로다)
  const geo = new THREE.PlaneGeometry(240, 240, 150, 150);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VS,
    fragmentShader: `#ifndef saturate\n#define saturate(a) clamp(a, 0.0, 1.0)\n#endif\n${FS(shore)}`,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSdf: { value: sdfTex },
      uPat: { value: null },
      uSdfRect: { value: rect },
      uDeep: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uShallow: { value: new THREE.Color() },
      uFoam: { value: new THREE.Color() },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunCol: { value: new THREE.Color() },
      uTop: { value: new THREE.Color() },
      uLow: { value: new THREE.Color() },
      uAurora: { value: 0 },
      uSwell: { value: 0 },
      uRight: { value: new THREE.Vector2(Math.cos(CAMERA.yaw), -Math.sin(CAMERA.yaw)) },
      uMood: { value: MOOD },
    },
  });
  mat.uniforms.uPat.value = seaPattern();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  // 난바다 밑바닥: 지형(150칸) 바깥까지 이어지는 넓은 판 한 장
  const bed = aside(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(520, 520).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4f76ad', roughness: 1 }));
    m.position.y = -2.46;
    m.matrixAutoUpdate = true;
    return m;
  });
  const u = mat.uniforms;
  return {
    mesh,
    mat,
    bed,
    setMood(c, flash, au = 0) {
      u.uDeep.value.setRGB(...c.deep);
      u.uMid.value.setRGB(...c.mid);
      u.uShallow.value.setRGB(...c.shallow);
      u.uFoam.value.setRGB(...c.foam);
      const k = Math.min(1.5, c.sunI[0] / 2.4) + flash;
      u.uSunCol.value.setRGB(c.sun[0] * k, c.sun[1] * k, c.sun[2] * k);
      u.uTop.value.setRGB(...c.high);
      u.uLow.value.setRGB(...c.low);
      u.uSunDir.value.set(...c.dir).normalize();
      u.uAurora.value = au;
      SWELL = u.uSwell.value = c.swell[0];
    },
    // 물결 시각. 물 면은 카메라를 따라 격자 칸만큼 옮겨 어디로 나가도 끝이 보이지 않는다
    update(t, x = 0, z = 0) {
      TIME = u.uTime.value = t;
      const far = Math.hypot(x, z) > 34;
      const mx = far ? Math.round(x / CELL) * CELL : 0;
      const mz = far ? Math.round(z / CELL) * CELL : 0;
      if (mesh.position.x !== mx || mesh.position.z !== mz) mesh.position.set(mx, 0, mz);
    },
  };
}

// ── 하늘 돔 ──
const SKY_FS = /* glsl */ `
uniform sampler2D uPat;
uniform float uTime;
uniform vec3 uTop;
uniform vec3 uHigh;
uniform vec3 uLow;
uniform vec3 uFogC;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform float uAurora;
uniform float uStars;
uniform float uCloud;
varying vec3 vDir;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 col = mix(uLow, uHigh, smoothstep(0.0, 0.22, y));
  col = mix(col, uTop, smoothstep(0.12, 0.75, y));
  // 지평선은 바다 안개와 같은 색으로 녹는다
  col = mix(uFogC, col, smoothstep(-0.01, 0.075, y));
  float s = max(dot(d, uSunDir), 0.0);
  col += uSunCol * (pow(s, 900.0) * 6.0 + pow(s, 24.0) * 0.22 + pow(s, 5.0) * 0.07);
  vec2 az = vec2(atan(d.x, -d.z), y);
  if (uStars > 0.0) {
    vec2 q = vec2(az.x * 46.0, y * 62.0);
    vec2 i = floor(q);
    float r = h21(i);
    vec2 o = vec2(h21(i + 7.1), h21(i + 3.7)) * 0.7 + 0.15;
    float tw = 0.65 + 0.35 * sin(uTime * (1.0 + r * 3.0) + r * 40.0);
    col += vec3(0.9, 0.95, 1.0) * smoothstep(0.11, 0.0, length(fract(q) - o)) * step(0.80, r) * tw * uStars * smoothstep(0.03, 0.2, y) * 1.5;
  }
  if (uCloud > 0.0 && y > 0.0) {
    vec2 q = d.xz / (y + 0.16) * 0.11 + uTime * vec2(0.0016, 0.0008);
    float c = texture2D(uPat, q).b * 0.62 + texture2D(uPat, q * 2.3 + 0.3).b * 0.38;
    c = smoothstep(0.52, 0.74, c) * smoothstep(0.02, 0.16, y);
    col = mix(col, mix(uLow, vec3(1.0), 0.55) * (0.72 + 0.35 * s), c * uCloud * 0.72);
  }
  if (uAurora > 0.0) {
    vec3 au = vec3(0.0);
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      // 한 바퀴(az.x -π~π)에 무늬가 딱 떨어지게 되풀이해 남쪽 하늘에 이음매가 없다
      float x = az.x * 0.159155;
      float w = texture2D(uPat, vec2(x * (k < 2 ? 1.0 : 2.0) + fk * 0.27 + uTime * 0.0035 * (1.0 + fk), 0.2 + fk * 0.31)).b;
      float base = 0.10 + fk * 0.075 + (w - 0.5) * 0.34;
      float ray = texture2D(uPat, vec2(x * (9.0 + 2.0 * fk) + w * 0.6 + uTime * 0.008, 0.7 + fk * 0.13)).b;
      float up = y - base;
      float curtain = smoothstep(0.0, 0.028, up) * exp(-max(up, 0.0) * (6.5 - fk * 1.2)) * (0.35 + 1.1 * ray * ray);
      vec3 tint = mix(vec3(0.10, 1.0, 0.58), vec3(0.55, 0.25, 1.0), smoothstep(0.02, 0.30, up));
      au += tint * curtain * (0.62 - fk * 0.13);
    }
    col += au * uAurora;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
export function makeSky() {
  return aside(() => {
    const u = {
      uPat: { value: seaPattern() },
      uTime: { value: 0 },
      uTop: { value: new THREE.Color() },
      uHigh: { value: new THREE.Color() },
      uLow: { value: new THREE.Color() },
      uFogC: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color() },
      uAurora: { value: 0 },
      uStars: { value: 0 },
      uCloud: { value: 1 },
    };
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(180, 40, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        uniforms: u,
        vertexShader: 'varying vec3 vDir;\nvoid main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: SKY_FS,
      }),
    );
    mesh.renderOrder = -100;
    mesh.frustumCulled = false;
    mesh.visible = false;
    const fwd = new THREE.Vector3();
    return {
      mesh,
      setMood(c, flash, au = 0) {
        const f = 1 + flash * 2.5;
        u.uTop.value.setRGB(c.top[0] * f, c.top[1] * f, c.top[2] * f);
        u.uHigh.value.setRGB(c.high[0] * f, c.high[1] * f, c.high[2] * f);
        u.uLow.value.setRGB(...c.low);
        u.uFogC.value.setRGB(...c.fog);
        u.uSunDir.value.set(...c.dir).normalize();
        const k = Math.min(1.4, c.sunI[0] / 2.4);
        u.uSunCol.value.setRGB(c.sun[0] * k, c.sun[1] * k, c.sun[2] * k);
        u.uAurora.value = au;
        u.uStars.value = c.stars[0];
        u.uCloud.value = Math.max(0, 1 - c.aurora[0]);
      },
      // 화면 맨 위가 지평선 가까이 올라올 때만 그린다(캠프의 내려다보는 화면에서는 아무것도 안 그린다)
      update(t, camera) {
        camera.getWorldDirection(fwd);
        const top = Math.asin(Math.max(-1, Math.min(1, fwd.y))) + (camera.fov * Math.PI) / 360;
        mesh.visible = top > -0.06;
        if (!mesh.visible) return;
        u.uTime.value = t;
        mesh.position.copy(camera.position);
      },
    };
  });
}
