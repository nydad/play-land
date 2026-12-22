// 모든 재질이 함께 쓰는 셰이딩 한 겹: 살짝 끊긴 명암(툰 램프) + 뒤에서 드는 테두리 빛 + 흐르는 구름 그늘 + 등불 여덟 + 바람막 같은 먼 안개.
//
// 재질마다 onBeforeCompile을 달지 않고 three의 셰이더 조각(ShaderChunk)을 한 번 고친다. 재질별 훅은 clone()에서 떨어져 나가고
// mergePBR(art/merge.js)이 합치지 못해 그리기 수가 는다. 값은 MOOD 배열 하나에 있고 모든 재질이 같은 배열을 참조하므로
// (UniformsUtils.clone은 형식 배열을 복사하지 않는다) 여기 쓰면 화면 전체가 한꺼번에 바뀐다. 빛을 더하지 않아 셰이더를 다시 짜지도 않는다.
//
// 이 파일은 three 물체를 만들지 않는다(uuid 난수를 쓰지 않는다).
import * as THREE from 'three';

export const LAMPS = 8;
export const POOLS = 5;
const SLOTS = 8 + LAMPS * 2 + POOLS;
export const MOOD = new Float32Array(SLOTS * 4);

// 칸 이름. 한 칸은 vec4다
export const M_BASE = 0; //  x: 툰 램프 세기, y: 스스로 빛나는 재질의 배율, z: 시각(초), w: 구름 그늘 세기
export const M_RIM = 4; //   rgb: 테두리 빛 색, w: 세기
export const M_FOG = 8; //   rgb: 안개 색, w: 가장 짙을 때
export const M_FOGR = 12; // x: 시작 거리, y: 끝 거리, z: 빛을 안 받는 재질(표식)의 밝기, w: 켠 등불 수
export const M_SHADE = 16; // rgb: 그늘에 섞는 색, w: 세기
export const M_SUN = 20; //  xyz: 해 방향(월드), w: 눈 반짝임 세기
export const M_LITE = 24; //  x: 1이면 가벼운 그림(가장 낮은 화질: 구름 그늘·눈의 잔결과 반짝임을 뺀다)
export const M_DARK = 25; // y: 온 땅의 불이 꺼진 정도(개장의 밤). 그래도 밝은 자리는 M_POOL
export const M_LAMP = 32; // 등불 여덟: xyz 자리, w 세기
export const M_LAMPC = 32 + LAMPS * 4; // 등불 색 rgb, w 1/반경²(나눗셈과 제곱근을 픽셀마다 하지 않게 미리 셈해 둔다)
export const M_POOL = M_LAMPC + LAMPS * 4; // 불이 꺼진 땅에서 밝은 둥근 자리: x, z, 반경, 세기

// 월드 자리 w에 남은 빛(0~1). 하늘 높이 뜬 것은 별빛을 받아 늘 보인다. uMood를 선언한 셰이더에 끼워 쓴다
export const MOOD_LIT = /* glsl */ `
float moodLit(vec3 w) {
  float lit = smoothstep(6.0, 10.0, w.y);
  for (int i = 0; i < ${POOLS}; i++) {
    vec4 q = uMood[${M_POOL / 4} + i];
    lit = max(lit, q.w * (1.0 - smoothstep(q.z * 0.66, q.z + 0.01, distance(w.xz, q.xy))));
  }
  return 1.0 - uMood[${M_DARK >> 2}].y * (1.0 - lit);
}
`;

const PARS = /* glsl */ `uniform vec4 uMood[${SLOTS}];
float moodCloud(vec2 p) {
  float t = uMood[0].z;
  vec2 q = p * 0.085 + vec2(t * 0.035, t * 0.018);
  float a = sin(q.x * 1.7 + sin(q.y * 1.3 + 1.0) * 1.6) * sin(q.y * 1.9 + sin(q.x * 1.1) * 1.4);
  float b = sin(q.x * 3.9 + q.y * 2.3 + a * 1.5);
  return smoothstep(-0.15, 0.75, a + b * 0.28);
}
vec3 moodFog(vec3 c) {
  float z = 1.0 / gl_FragCoord.w;
  return mix(c, uMood[2].rgb, smoothstep(uMood[3].x, uMood[3].y, z) * uMood[2].w);
}
${MOOD_LIT}`;

let done = false;
export function installShade() {
  if (done) return;
  done = true;
  // 등불·표식 기본값: 아무도 분위기를 정하지 않아도 화면이 예전과 같게 나온다
  MOOD[M_BASE + 1] = 1;
  MOOD[M_FOGR] = 1e5;
  MOOD[M_FOGR + 1] = 2e5;
  MOOD[M_FOGR + 2] = 1;
  const C = THREE.ShaderChunk;
  const L = THREE.ShaderLib;
  L.physical.uniforms.uMood = { value: MOOD };
  L.basic.uniforms.uMood = { value: MOOD };
  const swap = (key, from, to) => {
    const s = C[key];
    if (!s.includes(from)) throw new Error(`셰이더 조각이 바뀌었다: ${key}`);
    C[key] = s.replace(from, to);
  };
  // 해: 명암을 살짝 두 단으로 모으고(만화 느낌), 해가 드는 곳에만 구름 그늘을 흘린다
  swap(
    'lights_physical_pars_fragment',
    'vec3 irradiance = dotNL * directLight.color;',
    /* glsl */ `float mRamp = 0.5 * smoothstep(0.0, 0.22, dotNL) + 0.5 * smoothstep(0.34, 0.72, dotNL);
	vec3 irradiance = mix(dotNL, mRamp, uMood[0].x) * directLight.color;
	if (uMood[0].w > 0.0) irradiance *= 1.0 - uMood[0].w * moodCloud((cameraPosition + geometryPosition * mat3(viewMatrix)).xz);`,
  );
  C.lights_physical_pars_fragment = PARS + C.lights_physical_pars_fragment;
  // 테두리 빛·등불은 간접광 뒤에 더한다
  C.lights_fragment_end += /* glsl */ `
#ifdef STANDARD
  {
    vec3 mW = cameraPosition + geometryPosition * mat3(viewMatrix);
    float mRim = 1.0 - saturate(dot(geometryNormal, geometryViewDir));
    mRim = mRim * mRim * mRim * (0.35 + 0.65 * saturate(geometryNormal.y * 0.8 + 0.4 - geometryNormal.x * 0.35));
    reflectedLight.indirectDiffuse += (diffuseColor.rgb * 0.75 + 0.06) * uMood[1].rgb * (mRim * uMood[1].w);
    // 그늘 쪽으로 돌아선 면에 하늘빛을 조금 더한다(까맣게 죽지 않게)
    vec3 mNw = geometryNormal * mat3(viewMatrix);
    reflectedLight.indirectDiffuse += diffuseColor.rgb * uMood[4].rgb * uMood[4].w * (1.0 - smoothstep(-0.3, 0.5, dot(mNw, uMood[5].xyz)));
    totalEmissiveRadiance *= uMood[0].y;
    // 등불: 픽셀마다 여덟 번 도는 자리라 제곱근 대신 거리의 제곱으로 잦아들게 하고, 방향은 월드에서 바로 견준다
    int mN = int(uMood[3].w);
    vec3 mGlow = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) {
      if (i >= mN) break;
      vec4 mP = uMood[8 + i];
      vec4 mC = uMood[${8 + LAMPS} + i];
      vec3 mL = mP.xyz - mW;
      float mD = dot(mL, mL);
      float mA = saturate(1.0 - mD * mC.w);
      mGlow += mC.rgb * (mP.w * mA * mA * (0.35 + 0.65 * saturate(dot(mNw, mL) * inversesqrt(mD + 1e-4))));
    }
    reflectedLight.directDiffuse += diffuseColor.rgb * mGlow;
  }
#endif`;
  // 안개: 톤 매핑 앞(빛의 세기 그대로)에서 섞는다. 빛을 안 받는 재질은 밤에 스티커처럼 뜨지 않게 밝기도 따라 낮춘다
  swap(
    'opaque_fragment',
    'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
    /* glsl */ `#ifdef STANDARD
if (uMood[${M_DARK >> 2}].y > 0.0) outgoingLight *= mix(vec3(0.09, 0.12, 0.23), vec3(1.0), moodLit(cameraPosition - vViewPosition * mat3(viewMatrix)));
gl_FragColor = vec4( moodFog( outgoingLight ), diffuseColor.a );
#elif defined( MOOD_BASIC )
gl_FragColor = vec4( moodFog( outgoingLight * uMood[3].z ), diffuseColor.a );
#else
gl_FragColor = vec4( outgoingLight, diffuseColor.a );
#endif`,
  );
  L.basic.fragmentShader = `#define MOOD_BASIC\n${PARS}${L.basic.fragmentShader}`;
}

// 직접 짠 셰이더(바다·하늘·물보라)가 같은 안개를 쓰게 내준다
export const MOOD_PARS = PARS;
