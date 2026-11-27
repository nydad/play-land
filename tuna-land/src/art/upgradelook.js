// 1~3단계 강화의 장식이다. 털장화, 기계 속도 띠, 양념 단지, 강철 작살 날, 쾌속 썰매의 붉은 날과 깃발을 짓는다.
// 그림만 짓는다. three는 물체·재질·기하를 만들 때 Math.random으로 uuid를 지으니 부르는 쪽(src/upgradelook.js)이 quiet 안에서 부른다.
// 같은 모양은 한 번만 굽고(기하·재질 공용) 메시만 새로 만든다
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAL } from './palette.js';
import { paint, lathe, smoothProfile, fluff, sphere, torus, at } from './geo.js';
import { PART } from './survivor.js';
import { vcolor, mergeVC, propMaterial } from './props.js';

const sm = THREE.MathUtils.smoothstep;

// ───────────── 털장화 ─────────────
// 장화 조각을 다리 부위(PART.legL·legR)로 칠해 두면 걷는 자세를 몸과 같은 셰이더가 준다. 원래 부츠(발목 통·앞코·밑창·털 테)를
// 크게 감싸 덮고, 두 발이 서로 파고들지 않게 장화 가운데(BOOT.x)를 다리 관절(survivor.js HIP_X 0.074)보다 조금 바깥에 둔다
export const BOOT = { x: 0.082, z: 0.04, fur: '#c98a55', cuff: '#fbf4e8', sole: '#4a3026', pom: PAL.playerHat };

// 플레이어 묶음 기하(buildSurvivor 'player')에 더할 조각들. geo.js paint로 color·part·slot이 붙어 있다(merge로 합친다)
export function furBootParts() {
  const parts = [];
  for (const s of [-1, 1]) {
    const part = s > 0 ? PART.legL : PART.legR;
    const x = s * BOOT.x;
    // 털 목: 발목에서 정강이까지 볼록한 통(털결이 일어서 울퉁불퉁하다). 바지 밑단을 덮는다
    const shaft = lathe(
      smoothProfile(
        [
          [0.07, 0.022],
          [0.081, 0.05],
          [0.085, 0.1],
          [0.082, 0.135],
          [0.068, 0.158],
          [0.0, 0.163],
        ],
        10,
      ),
      16,
    );
    fluff(shaft, 0.0045, 11, 3 + s);
    parts.push(paint(at(shaft, x, 0, 0.002), { part, color: BOOT.fur, shade: (p) => 0.74 + 0.26 * sm(p.y, 0.02, 0.12) }));
    // 앞코
    const toe = sphere(1, 14, 10);
    toe.scale(0.084, 0.06, 0.112);
    fluff(toe, 0.003, 13, 7 + s);
    parts.push(paint(at(toe, x, 0.056, 0.05), { part, color: BOOT.fur, shade: (p) => 0.72 + 0.28 * sm(p.y, 0.0, 0.09) }));
    // 밑창
    const sole = new RoundedBoxGeometry(0.15, 0.028, 0.232, 2, 0.012);
    parts.push(paint(at(sole, x, 0.014, 0.044), { part, color: BOOT.sole }));
    // 정강이를 두르는 두툼한 흰 털 테(외투 밑단 털과 붙지 않게 조금 아래). 안쪽 발과 맞닿는 쪽은 좁힌다
    const cuff = torus(0.076, 0.032, 8, 22);
    cuff.scale(0.88, 1, 1);
    fluff(cuff, 0.009, 9, 5 + s);
    parts.push(paint(at(cuff, x, 0.152, 0.004), { part, color: BOOT.cuff, shade: (p) => 0.84 + 0.16 * sm(p.y, 0.125, 0.18) }));
    // 바깥 앞쪽에 매단 빨간 털방울(모자 색)
    const pom = sphere(0.028, 10, 8);
    fluff(pom, 0.004, 14, 9 + s);
    parts.push(paint(at(pom, x + s * 0.058, 0.108, 0.078), { part, color: BOOT.pom }));
  }
  return parts;
}

// ───────────── 기계 속도 띠 ─────────────
// 줄 두 개씩을 한 기하로(그 부위의 가운데가 원점: 산 순간 위아래로 펼쳐지며 나타난다). 모든 기계가 같은 기하·재질을 쓴다.
// at: 부모(레이저·윈치 몸, 로봇팔 위팔·아래팔) 안에서 그 원점의 높이
let TURBO = null;
export function turboParts() {
  if (TURBO) return TURBO;
  const mat = new THREE.MeshStandardMaterial({ color: '#ff8a1c', roughness: 0.42, metalness: 0.12, emissive: '#ff5a00', emissiveIntensity: 0.16 });
  const pair = (make, gap) => mergeGeometries([make().translate(0, -gap / 2, 0), make().translate(0, gap / 2, 0)]);
  // 레이저 기둥 둘(x ±1.05, 반지름 0.11~0.13) 윗부분: 링 팔(1.25)과 빛나는 머리(2.05~) 사이
  const band = () => new THREE.CylinderGeometry(0.128, 0.128, 0.075, 18);
  const laser = mergeGeometries([-1.05, 1.05].flatMap((x) => [band().translate(x, -0.09, 0), band().translate(x, 0.09, 0)]));
  // 로봇팔 위팔(단면 0.34)·아래팔(0.26)을 두르는 띠
  const upper = pair(() => new RoundedBoxGeometry(0.375, 0.08, 0.375, 2, 0.03), 0.2);
  const fore = pair(() => new RoundedBoxGeometry(0.29, 0.07, 0.29, 2, 0.026), 0.18);
  // 그물 윈치: 나무 받침(3.0 × 0.34 × 1.6, 높이 0~0.34)을 두르는 띠 둘 + 밧줄 드럼 양옆 판(반지름 0.58, 드럼 가운데 (1.12, 0.78)에서
  // x ±0.4)의 테두리. 드럼 판은 축 둘레로 둥글어서 테두리가 돌지 않아도 같이 도는 것처럼 보인다
  const netY = 0.21;
  const rim = (x) => new THREE.TorusGeometry(0.585, 0.032, 6, 36).rotateY(Math.PI / 2).translate(x, 0.78 - netY, 0).toNonIndexed();
  const net = mergeGeometries([pair(() => new RoundedBoxGeometry(3.05, 0.065, 1.65, 2, 0.028), 0.12), rim(1.12 - 0.4), rim(1.12 + 0.4)]);
  TURBO = { mat, laser, upper, fore, net, at: { laser: 1.75, upper: 1.5, fore: 1.0, net: netY } };
  return TURBO;
}

// ───────────── 속도 띠의 색 사다리(보이는 성장) ─────────────
// 기계가 빨라지면 띠가 노랑, 주황, 진홍 순으로 바뀐다. 따뜻한 띠 색은 파랑·남색 몸체와 갈려 폰 화면에서도 또렷하다.
// 단계마다 모든 기계가 재질 하나를 같이 쓴다. spark는 산 순간 튀는 불꽃의 둘째 색이다.
export const SPEED_BAND = [
  { color: '#ffd23a', emissive: '#b88a00', spark: '#fff3b0' },
  { color: '#ff8a1c', emissive: '#ff5a00', spark: '#ffd2a0' },
  { color: '#ff4a5a', emissive: '#b8102a', spark: '#ffc2c8' },
];
const BAND_MATS = [];
export function speedBandMat(tier) {
  const i = Math.max(0, Math.min(SPEED_BAND.length, tier) - 1);
  if (i === 1) return turboParts().mat;
  if (!BAND_MATS[i]) {
    const c = SPEED_BAND[i];
    BAND_MATS[i] = new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.42, metalness: 0.12, emissive: c.emissive, emissiveIntensity: 0.2 });
  }
  return BAND_MATS[i];
}

// ───────────── 양념 단지 ─────────────
// 그릴 서쪽 면 굴뚝 곁(요리 마당, 그릴 몸통 x −3.6 바로 밖): 빨간 천을 끈으로 묶은 큰 옹기, 그 앞(남쪽)에 나무 숟가락을 꽂은
// 작은 고추장 단지, 그 앞 바닥에 마른 고추 셋. 정점 색 한 메시. 앞(+z)이 카메라를 보게 세운다(rotation.y = CAMERA.yaw).
// 셋은 걷는 길을 비켜 그릴 서쪽 면을 따라 한 줄(x −4.0 ~ −3.63)로 선다.
// 같은 씨앗의 판에서 걷는 길과 난수 차례가 그대로이게 막는 자리를 더하지 않는다.
export const SPICE_AT = [-3.82, 10.52];
let JAR = null;
function jarGeometry() {
  if (JAR) return JAR;
  const parts = [];
  // 큰 단지: 윤이 나는 고동색 몸, 어깨에 밝은 띠 한 줄
  const body = lathe(
    smoothProfile(
      [
        [0.0, 0.0],
        [0.12, 0.0],
        [0.16, 0.035],
        [0.19, 0.13],
        [0.185, 0.2],
        [0.155, 0.275],
        [0.115, 0.315],
        [0.1, 0.335],
        [0.108, 0.352],
      ],
      24,
    ),
    22,
  );
  parts.push(vcolor(body, (p) => [Math.abs(p.y - 0.235) < 0.013 ? '#b0703f' : '#6e3a22', 0.7 + 0.3 * sm(p.y, 0.0, 0.2)]));
  // 아가리를 덮은 빨간 천과 묶은 끈
  const cloth = lathe(
    smoothProfile(
      [
        [0.152, 0.302],
        [0.142, 0.345],
        [0.126, 0.376],
        [0.08, 0.398],
        [0.0, 0.405],
      ],
      10,
    ),
    20,
  );
  parts.push(vcolor(cloth, (p) => ['#c8392c', 0.78 + 0.22 * sm(p.y, 0.3, 0.4)]));
  parts.push(vcolor(at(torus(0.118, 0.011, 6, 22), 0, 0.338, 0), () => [PAL.rope, 0.9]));
  // 작은 고추장 단지(앞: 회전한 뒤 월드로 정남쪽 0.32)와 꽂힌 나무 숟가락
  const sx = 0.11;
  const sz = 0.3;
  const small = lathe(
    smoothProfile(
      [
        [0.0, 0.0],
        [0.085, 0.0],
        [0.105, 0.04],
        [0.11, 0.09],
        [0.095, 0.13],
        [0.08, 0.145],
        [0.086, 0.158],
      ],
      14,
    ),
    18,
  );
  parts.push(vcolor(at(small, sx, 0, sz), (p) => ['#8c3b25', 0.72 + 0.28 * sm(p.y, 0.0, 0.12)]));
  parts.push(vcolor(at(new THREE.CircleGeometry(0.082, 16).rotateX(-Math.PI / 2), sx, 0.15, sz), () => ['#a3200f', 1]));
  const handle = new THREE.CylinderGeometry(0.011, 0.013, 0.26, 6);
  handle.translate(0, 0.13, 0);
  handle.rotateZ(-0.42);
  handle.rotateY(0.5);
  parts.push(vcolor(at(handle, sx - 0.01, 0.1, sz - 0.01), () => ['#d9a066', 1]));
  // 마른 고추 셋(작은 단지 앞 바닥): 붉은 몸(끝이 −x) + 초록 꼭지(굵은 쪽 +x)
  [
    [0.16, 0.5, 0.4],
    [0.24, 0.44, 2.1],
    [0.2, 0.58, -0.9],
  ].forEach(([x, z, yaw]) => {
    const pod = new THREE.ConeGeometry(0.02, 0.12, 6);
    pod.rotateZ(Math.PI / 2);
    pod.rotateY(yaw);
    parts.push(vcolor(at(pod, x, 0.02, z), () => ['#d42a1c', 1]));
    const cap = new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6);
    cap.rotateZ(Math.PI / 2);
    cap.translate(0.07, 0, 0);
    cap.rotateY(yaw);
    parts.push(vcolor(at(cap, x, 0.02, z), () => ['#4f8a34', 1]));
  });
  JAR = mergeVC(parts);
  return JAR;
}

export function makeSpiceJar() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(jarGeometry(), propMaterial({ roughness: 0.4 }));
  // 마당 바닥 소품이라 그림자를 드리우고 받는다(그릴·굴뚝 그늘에 같이 잠긴다)
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return g;
}

// ───────────── 강철 작살 날 ─────────────
// 작살(models.js makeHarpoon)은 +x가 촉이다. 원래 촉(회색 원뿔)은 숨기고 그 자리에 납작한 잎 모양 은빛 날 + 뒤 꼬리 + 자루 고리.
// 환경맵을 세게 받아 멀리서도 반짝인다. 기하·재질은 거치대와 던지는 작살이 같이 쓴다
let STEEL = null;
export function steelHead(env = null) {
  if (STEEL) return STEEL;
  const flat = (g) => g.scale(0.55, 1, 1);
  // 꼭짓점이 +y인 4각뿔을 한쪽으로 눌러 날로 만든 뒤 +x로 눕힌다
  const blade = flat(new THREE.ConeGeometry(0.125, 0.42, 4));
  blade.rotateZ(-Math.PI / 2);
  blade.translate(0.3, 0, 0);
  const tail = flat(new THREE.ConeGeometry(0.125, 0.11, 4));
  tail.rotateZ(Math.PI / 2);
  tail.translate(0.035, 0, 0);
  const ring = new THREE.CylinderGeometry(0.045, 0.045, 0.06, 10);
  ring.rotateZ(Math.PI / 2);
  ring.translate(-0.05, 0, 0);
  const geo = mergeGeometries([blade.toNonIndexed(), tail.toNonIndexed(), ring.toNonIndexed()]);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: '#f1f5fa', metalness: 0.9, roughness: 0.16, envMap: env, envMapIntensity: 1.5, emissive: '#5f7085', emissiveIntensity: 0.28 });
  STEEL = { geo, mat, center: 0.22 };
  return STEEL;
}

// ───────────── 쾌속 썰매: 붉은 날과 작은 깃발 ─────────────
// 화물 썰매(props.js makeSled 2단: 길이 2.25, 날 간격 ±0.38, 옆 난간 x ±0.44 높이 0.42)의 남색 날과 옆 난간을 같은 자리에서
// 조금 굵게 감싸 붉게 칠하고(위에서 보는 화면에는 날이 판자에 가려 끝만 보여서 난간도 같이), 뒤 왼쪽 난간 기둥(높이 0.45) 위에
// 깃대와 금빛 꼭지, 뒤로 날리는 붉은 삼각 깃발. 깃발은 물결지게 휘어 썰매가 어느 쪽을 보든 위 카메라에 납작한 선으로만
// 보이지 않는다. 정점 색 한 메시
let TRIM = null;
// 깃대(z 0)에서 뒤(−z)로 뻗는 삼각 깃발 띠(길이 len, 깃대 쪽 높이 h, 꼭대기 y 0). 앞뒤 두 면, 두께 0.012
function wavyFlag(len, h, n = 8, amp = 0.05) {
  const pos = [];
  const pt = (u, top, side) => [amp * Math.sin(Math.PI * 1.5 * u) + side * 0.006, top ? -0.45 * h * u : -h + 0.55 * h * u, -len * u];
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [i / n, (i + 1) / n];
    // +x 면과 −x 면(감는 차례를 반대로)
    const [a, b, c, d] = [pt(u0, 1, 1), pt(u0, 0, 1), pt(u1, 0, 1), pt(u1, 1, 1)];
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const [e, f, g, k] = [pt(u0, 1, -1), pt(u1, 1, -1), pt(u1, 0, -1), pt(u0, 0, -1)];
    pos.push(...e, ...f, ...g, ...e, ...g, ...k);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function trimGeometry(len, half) {
  const parts = [];
  const red = '#d8392b';
  for (const x of [-half, half]) {
    const a = new THREE.Vector3(x, 0.04, -len / 2);
    const b = new THREE.Vector3(x, 0.04, len / 2 - 0.12);
    const c = new THREE.Vector3(x, 0.3, len / 2 + 0.06);
    const path = new THREE.CurvePath();
    path.add(new THREE.LineCurve3(a, b));
    path.add(new THREE.QuadraticBezierCurve3(b, new THREE.Vector3(x, 0.04, len / 2 + 0.12), c));
    parts.push(vcolor(new THREE.TubeGeometry(path, 24, 0.044, 8, false), () => [red, 1]));
    // 관 끝을 막는 동그란 마개(앞은 위로 휜 끝)
    for (const p of [a, c]) parts.push(vcolor(at(sphere(0.044, 8, 6), p.x, p.y, p.z), () => [red, 1]));
  }
  // 옆 난간(0.05 각, 길이 len − 0.3)
  for (const s of [-1, 1]) parts.push(vcolor(at(new RoundedBoxGeometry(0.064, 0.064, len - 0.28, 2, 0.02), s * (half + 0.06), 0.42, -0.05), () => [red, 1]));
  const px = -half - 0.06;
  const pz = -len / 2 + 0.2;
  const pole = new THREE.CylinderGeometry(0.017, 0.019, 0.86, 6);
  parts.push(vcolor(at(pole, px, 0.45 + 0.43, pz), () => ['#f4efe6', 1]));
  parts.push(vcolor(at(sphere(0.038, 8, 6), px, 1.33, pz), () => ['#e6c462', 1]));
  parts.push(vcolor(at(wavyFlag(0.4, 0.24), px, 1.29, pz), (p) => [red, 0.86 + 0.14 * sm(p.y, 1.05, 1.29)]));
  return mergeVC(parts);
}

export function makeSledTrim(len = 2.25, half = 0.38) {
  if (!TRIM) TRIM = { geo: trimGeometry(len, half), mat: propMaterial({ roughness: 0.45, metalness: 0.1 }) };
  // 작은 부품이라 그림자는 드리우지 않는다(썰매 몸과 원래 날이 이미 드리운다)
  return new THREE.Mesh(TRIM.geo, TRIM.mat);
}
