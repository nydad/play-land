// 땅의 결. 바닥은 셰이더가 월드 좌표로 그린다: 어느 해상도에서도 또렷하고, 바닥을 넓혀도 무늬가 이어진다.
//   camp    캠프: 통나무를 켠 판자. 줄마다 이음매가 어긋나고 가장자리 판자는 들쭉날쭉 끊겨 눈에 묻힌다
//   market  시장: 햇볕에 바랜 돌바닥(둥근 벽돌을 어긋나게)
//   kingdom 왕국: 마름모로 깐 대리석 바둑판과 금줄
//   park    참치랜드: 별 박힌 밤 광장(짙은 돌 + 물결 고리)
// 캔버스(camp.js makeFloor)는 큰 얼룩과 가장자리 알파만 맡는다. 물체도 난수도 만들지 않는다.
const COMMON = /* glsl */ `
float gH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), f.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + 1.0), f.x), f.y);
}
// 잡음의 기울기(값은 gN과 같은 잡음). 옆자리를 두 번 더 재지 않고 한 번에 얻는다
vec2 gNd(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); vec2 du = 6.0 * f * (1.0 - f);
  float a = gH(i); float b = gH(i + vec2(1.0, 0.0)); float c = gH(i + vec2(0.0, 1.0)); float d = gH(i + 1.0);
  return du * vec2(mix(b - a, d - c, u.y), mix(c - a, d - b, u.x));
}
// 칸 안의 자리 e(0~1)에서 테두리까지의 거리로 줄눈을 긋는다. x: 줄눈, y·z: 모서리 기울기
vec3 gSeam(vec2 e, vec2 size, float w, float bevel) {
  vec2 q = min(e, 1.0 - e) * size;
  float d = min(q.x, q.y);
  float aa = max(fwidth(d), 1e-4);
  float s = 1.0 - smoothstep(w - aa, w + aa, d);
  float b = 1.0 - smoothstep(w, w + bevel, d);
  vec2 dir = q.x < q.y ? vec2(e.x < 0.5 ? -1.0 : 1.0, 0.0) : vec2(0.0, e.y < 0.5 ? -1.0 : 1.0);
  return vec3(s, dir * b);
}
`;

const STYLES = {
  camp: /* glsl */ `
    float row = floor(gw.y / 0.46);
    float shift = gH(vec2(row, 3.0)) * 3.1;
    float len = 2.6 + 1.1 * gH(vec2(row, 9.0));
    float col = floor((gw.x + shift) / len);
    vec2 e = vec2(fract((gw.x + shift) / len), fract(gw.y / 0.46));
    vec2 id = vec2(col, row);
    vec3 sm = gSeam(e, vec2(len, 0.46), 0.011, 0.035);
    float h1 = gH(id + 1.7);
    float h2 = gH(id + 8.3);
    vec3 wood = mix(vec3(0.545, 0.315, 0.175), vec3(0.735, 0.475, 0.275), h1);
    wood = mix(wood, vec3(0.62, 0.45, 0.33), step(0.82, h2) * 0.8);
    float grain = gN(vec2(gw.x * 1.5 + h1 * 37.0, gw.y * 34.0 + h2 * 11.0)) * 0.6 + (uMood[6].x > 0.5 ? 0.2 : gN(vec2(gw.x * 4.0 + h2 * 17.0, gw.y * 80.0)) * 0.4);
    // 옹이
    vec2 kn = vec2((e.x - 0.2 - 0.6 * h2) * len, (e.y - 0.5) * 0.46);
    float kr = length(kn * vec2(1.0, 1.7));
    float knot = step(0.55, h1) * (1.0 - smoothstep(0.03, 0.15, kr));
    wood *= 0.86 + 0.26 * grain;
    wood *= 1.0 - knot * (0.28 + 0.2 * sin(kr * 120.0));
    // 못 두 개
    vec2 nl = vec2(min(e.x, 1.0 - e.x) * len - 0.09, (abs(e.y - 0.5) - 0.27) * 0.46);
    float nail = 1.0 - smoothstep(0.013, 0.013 + fwidth(gw.x) * 1.4, length(nl));
    wood = mix(wood, vec3(0.16, 0.12, 0.12), nail * 0.75);
    wood = mix(wood, vec3(0.12, 0.055, 0.045), sm.x * 0.82);
    gTilt = sm.yz * 0.42;
    float cut = gEdge(vec2(gw.x, (row + 0.5) * 0.46));
    gAlpha = smoothstep(-0.03, 0.03, cut - (0.30 + 0.42 * h2));
    gColor = wood;
    gRough = 0.74 + 0.16 * grain;
`,
  market: /* glsl */ `
    float row = floor(gw.y / 0.52);
    float sh = mod(row, 2.0) * 0.42 + gH(vec2(row, 4.0)) * 0.12;
    vec2 e = vec2(fract((gw.x + sh) / 0.84), fract(gw.y / 0.52));
    vec2 id = vec2(floor((gw.x + sh) / 0.84), row);
    vec3 sm = gSeam(e, vec2(0.84, 0.52), 0.017, 0.055);
    float h1 = gH(id + 2.1);
    float h2 = gH(id + 6.4);
    vec3 st = mix(vec3(0.640, 0.520, 0.400), vec3(0.800, 0.690, 0.550), h1);
    st = mix(st, vec3(0.700, 0.470, 0.350), step(0.80, h2) * 0.75);
    st = mix(st, vec3(0.560, 0.610, 0.620), step(h2, 0.13) * 0.7);
    float gr = gN(gw * 9.0) * 0.5 + gN(gw * 27.0) * 0.5;
    st *= 0.88 + 0.22 * gr;
    vec2 q = min(e, 1.0 - e) * vec2(0.84, 0.52);
    float corner = 1.0 - smoothstep(0.05, 0.07, q.x + q.y);
    st = mix(st, vec3(0.36, 0.27, 0.22), max(sm.x, corner) * 0.72);
    gTilt = sm.yz * 0.34;
    float cut = gEdge((id * vec2(0.84, 0.52)) + vec2(0.42 - sh, 0.26));
    gAlpha = smoothstep(-0.03, 0.03, cut - (0.26 + 0.44 * h2));
    gColor = st;
    gRough = 0.8;
`,
  kingdom: /* glsl */ `
    vec2 r = vec2(gw.x + gw.y, gw.x - gw.y) * 0.70711 / 1.05;
    vec2 id = floor(r);
    vec2 e = fract(r);
    vec3 sm = gSeam(e, vec2(1.05), 0.014, 0.03);
    float h1 = gH(id + 5.1);
    float ck = mod(id.x + id.y, 2.0);
    vec3 st = mix(vec3(0.735, 0.660, 0.730), vec3(0.420, 0.315, 0.520), ck);
    // 대리석 결
    float v = gN(gw * 1.3 + h1 * 9.0) * 0.6 + gN(gw * 3.4 - h1 * 5.0) * 0.4;
    float vein = 1.0 - smoothstep(0.0, 0.055, abs(v - 0.5));
    st = mix(st, ck > 0.5 ? vec3(0.62, 0.50, 0.70) : vec3(0.60, 0.50, 0.63), vein * 0.5);
    st *= 0.94 + 0.12 * h1;
    st = mix(st, vec3(0.86, 0.60, 0.22), sm.x * 0.9);
    // 만나는 자리의 금 단추
    vec2 q = min(e, 1.0 - e) * 1.05;
    float dot4 = 1.0 - smoothstep(0.10, 0.10 + fwidth(gw.x) * 1.5, q.x + q.y);
    st = mix(st, vec3(0.95, 0.70, 0.28), dot4);
    gTilt = (sm.y * vec2(0.707, 0.707) + sm.z * vec2(0.707, -0.707)) * 0.18;
    gAlpha = smoothstep(0.30, 0.36, gEdge(gw));
    gColor = st;
    gRough = mix(0.42, 0.3, max(sm.x, dot4));
`,
  park: /* glsl */ `
    float row = floor(gw.y / 0.6);
    float sh = mod(row, 2.0) * 0.45;
    vec2 e = vec2(fract((gw.x + sh) / 0.9), fract(gw.y / 0.6));
    vec2 id = vec2(floor((gw.x + sh) / 0.9), row);
    vec3 sm = gSeam(e, vec2(0.9, 0.6), 0.015, 0.05);
    float h1 = gH(id + 3.3);
    float h2 = gH(id + 7.9);
    vec3 st = mix(vec3(0.330, 0.330, 0.480), vec3(0.470, 0.440, 0.600), h1);
    // 광장 가운데에서 퍼지는 물결 고리
    float rr = length(gw - uPlaza);
    float ringA = smoothstep(0.62, 0.70, 0.5 + 0.5 * sin(rr * 1.45)) * (1.0 - smoothstep(13.0, 17.0, rr));
    st = mix(st, vec3(0.300, 0.560, 0.660), ringA * 0.75);
    st = mix(st, vec3(0.850, 0.640, 0.330), step(0.955, h2) * 0.85);
    st *= 0.90 + 0.18 * gN(gw * 14.0);
    st = mix(st, vec3(0.13, 0.13, 0.24), sm.x * 0.8);
    gTilt = sm.yz * 0.3;
    float cut = gEdge(id * vec2(0.9, 0.6) + vec2(0.45 - sh, 0.3));
    gAlpha = smoothstep(-0.03, 0.03, cut - (0.26 + 0.44 * h2));
    gColor = st;
    gRough = 0.62;
`,
};

const WORLD = 'vec3 gPos = cameraPosition - vViewPosition * mat3(viewMatrix);\n  vec2 gw = gPos.xz;';

// 바닥 재질에 결을 입힌다. rect: 캔버스가 덮는 월드 범위 { x0, z0, w, h }
export function dressFloor(mat, style, rect, plaza = [0, 0]) {
  const body = STYLES[style] || STYLES.camp;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uFloor = { value: [rect.x0, rect.z0, 1 / rect.w, 1 / rect.h] };
    s.uniforms.uPlaza = { value: plaza };
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec4 uFloor;
uniform vec2 uPlaza;
${COMMON}
vec2 gTilt; float gAlpha; vec3 gColor; float gRough;`,
      )
      .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nfloat gEdge(vec2 w) { return texture2D(map, vec2((w.x - uFloor.x) * uFloor.z, 1.0 - (w.y - uFloor.y) * uFloor.w)).a; }')
      .replace(
        '#include <map_fragment>',
        `${WORLD}
  gTilt = vec2(0.0); gAlpha = 1.0; gColor = vec3(1.0); gRough = 0.8;
  {${body}}
  // 캔버스의 큰 얼룩은 밝기로만 얹고, 가장자리로 갈수록 눈가루가 쌓인다
  vec4 gm = texture2D(map, vMapUv);
  gColor *= mix(0.86, 1.14, smoothstep(0.32, 0.62, dot(gm.rgb, vec3(0.333))));
  // 가장자리에서 먼 안쪽(대부분)은 눈가루가 없으니 셈도 하지 않는다
  float gSnow = 0.0;
  if (gm.a < 0.999) gSnow = smoothstep(0.42, 0.78, gN(gw * 1.7) * 0.55 + gN(gw * 6.0) * 0.25 + (1.0 - gm.a) * 0.85) * smoothstep(1.0, 0.75, gm.a) * 0.9;
  gColor = mix(gColor, vec3(0.80, 0.85, 0.93), gSnow);
  gRough = mix(gRough, 0.95, gSnow);
  gTilt *= 1.0 - gSnow;
  diffuseColor = vec4(gColor, opacity * gAlpha);`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + (viewMatrix * vec4(gTilt.x, 0.0, gTilt.y, 0.0)).xyz);');
  };
  mat.customProgramCacheKey = () => `floor-${style}`;
  mat.userData.floorStyle = style;
}

// 눈: 바람이 빗은 잔결 두 겹 + 햇빛을 받아 톡톡 튀는 알갱이 + 그늘은 푸르게. 물 아래는 어른거리는 그물빛
export function dressSnow(mat) {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${COMMON}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  ${WORLD}
  float gUp = step(0.02, gPos.y);
  // 넓은 둔덕 그늘과 바람 자국
  float gDune = gN(gw * 0.35 + 4.0) * 0.6 + gN(vec2(gw.x * 0.9 + gw.y * 0.35, gw.y * 2.4 - gw.x * 0.5)) * 0.4;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(vec3(0.84, 0.90, 1.02), vec3(1.05, 1.04, 1.02), gDune), gUp);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  if (uMood[6].x < 0.5) {
    vec2 gd = gNd(vec2(gw.x * 0.95 + gw.y * 0.3, gw.y * 2.7 - gw.x * 0.55)) * 0.12;
    normal = normalize(normal - (viewMatrix * vec4(gd.x, 0.0, gd.y, 0.0)).xyz * 1.15 * gUp);
  }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `if (uMood[6].x < 0.5) {
    // 알갱이마다 제 면이 있다: 해와 눈길 사이의 방향을 스치는 것만 반짝인다
    vec2 gc = gw * 17.0;
    vec2 gi = floor(gc);
    float gr = gH(gi + 0.5);
    vec3 gv = normalize(vViewPosition);
    vec3 gf = normalize(vec3(gH(gi + 3.1) - 0.5, 0.9, gH(gi + 5.7) - 0.5));
    float gs = dot(gf, normalize(uMood[5].xyz + gv * mat3(viewMatrix)));
    float gl = smoothstep(0.985, 0.999, gs) * step(0.62, gr) * smoothstep(0.42, 0.10, length(fract(gc) - 0.5));
    float gLit = smoothstep(0.35, 0.8, dot(outgoingLight, vec3(0.333)));
    outgoingLight += vec3(1.0, 0.97, 0.92) * gl * uMood[5].w * gUp * (0.35 + gLit) * 1.6;
  }
  #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'snow-ground';
}
