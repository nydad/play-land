// 대왕 고래(src/whale.js)의 그림: 고래(정점 색 한 덩어리 + 꼬리 관절 하나), 물기둥(8각 원뿔), 밧줄(인스턴스 마디), 밧줄 발판 고리(인스턴스),
// 다리 난간 소라 줄(인스턴스), 5단계에서 해금하는 고래 감개(나무 틀과 도는 북)를 그린다.
// 그리기 예산에 맞춰 빛·패스·투명 재질을 더하지 않는다: 보통 메시는 정점 색 MeshStandard 하나(숲·소품과 같은 셰이더), 인스턴스 셋(밧줄·고리·소라)은
// 인스턴스 색 MeshStandard 하나(파티클과 같은 셰이더). 두 재질은 서로 나눠 쓰지 않는다(three가 프레임마다 프로그램을 다시 고른다). 그림자 없음.
// three는 uuid를 Math.random으로 짓는다: 부르는 쪽(whale.js)이 전부 quiet 안에서 부른다(게임 난수 차례를 밀지 않게)
import * as THREE from 'three';
import { vcolor, mergeVC, mixHex } from './props.js';

// 고래 몸통 옆모습(반지름, 길이 축 자리): 꼬리 관절(-1.9)에서 코끝(+1.7)까지. 머리가 크고 둥근 아기 고래 꼴(몸 길이의 절반이 머리)
const PROF = [[0.3, -1.9], [0.44, -1.6], [0.66, -1.15], [0.86, -0.6], [1.0, -0.1], [1.07, 0.35], [1.06, 0.78], [0.97, 1.12], [0.8, 1.38], [0.55, 1.58], [0.28, 1.68], [0.0, 1.71]];
const NP = PROF.length;
const SEG = 14;
// 단면: 옆으로 조금 넓고 배는 납작하다(물에 떠 있을 때 둥근 등만 보이게)
const SX = 1.06;
const SY_TOP = 0.92;
const SY_BELLY = 0.76;

// 고래 자리(몸 기준): 입(밧줄을 무는 곳), 숨구멍(물기둥이 솟는 곳), 꼬리 관절
export const WHALE_LOCAL = {
  mouth: new THREE.Vector3(0, -0.2, 1.68),
  blow: new THREE.Vector3(0, 0.98, 0.45),
  tail: new THREE.Vector3(0, 0, -1.9),
};

// 색: 보통(짙은 남색 등 · 하늘빛 옆구리 · 흰 배)과 황금. 눈·볼은 같다
// 바다(#4a74b2~#5a8cc6)와 갈리게 등은 짙은 남보라, 옆구리는 밝은 하늘빛, 배·턱은 흰색(위에서 내려다봐도 머리 앞이 밝게 읽힌다)
const BLUE = { back: '#2b3f8c', top: '#3a58b4', side: '#78aef0', belly: '#f4f8fd', pleat: '#cfe0f3', fin: '#33509f', blow: '#1a2350', mouth: '#1c2340', low: '#9fd4f5', high: '#ffffff' };
const GOLD = { back: '#c47f0e', top: '#e09d1f', side: '#ffd364', belly: '#fff7da', pleat: '#f7df98', fin: '#d49018', blow: '#6e4208', mouth: '#5a3408', low: '#ffd463', high: '#fffbe6' };
const EYE = '#1b2030';
const BLUSH = '#ff9fb4';

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// 길이 축 자리 a에서 몸통 반지름(옆모습 표를 곧게 잇는다)
function radAt(a) {
  if (a <= PROF[0][1]) return PROF[0][0];
  for (let i = 1; i < NP; i++) {
    const [r1, a1] = PROF[i];
    const [r0, a0] = PROF[i - 1];
    if (a <= a1) return r0 + ((r1 - r0) * (a - a0)) / (a1 - a0);
  }
  return 0;
}

// 몸통 겉면의 한 점: a 길이 축 자리, phi 둘레 각(0 = 등 꼭대기, ±π/2 = 옆, π = 배), k 겉면에서 바깥으로 민 비율
function surf(a, phi, k, out) {
  const r = radAt(a) * k;
  const y = Math.cos(phi) * r;
  return out.set(Math.sin(phi) * r * SX, y * (y > 0 ? SY_TOP : SY_BELLY), a);
}

// 머리 앞면에서 (x, y) 자리의 겉면 길이 자리 z(코끝 쪽 옆모습이 줄어드는 구간에서 반지름이 맞는 곳을 반으로 나눠 찾는다)
function frontZ(x, y) {
  const r = Math.hypot(x / SX, y / (y > 0 ? SY_TOP : SY_BELLY));
  let lo = 0.8;
  let hi = PROF[NP - 1][1];
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (radAt(mid) > r) lo = mid;
    else hi = mid;
  }
  return lo;
}

let MAT = null;
let INST_MAT = null;
// 보통 메시(고래·꼬리·물기둥·감개)가 같이 쓰는 정점 색 재질
function whaleMaterial() {
  return MAT || (MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
}
// 인스턴스 묶음(밧줄·고리·소라)이 같이 쓰는 재질: 색은 인스턴스 색으로만
function instMaterial() {
  return INST_MAT || (INST_MAT = new THREE.MeshStandardMaterial({ roughness: 0.55 }));
}

function bodyParts(P) {
  const parts = [];
  // 몸통: 옆모습을 길이 축으로 돌린 판(Y로 짓고 Z가 앞이 되게 눕힌다)
  const lathe = new THREE.LatheGeometry(PROF.map(([r, a]) => new THREE.Vector2(r, a)), SEG);
  lathe.rotateX(Math.PI / 2);
  // rotateX(π/2)는 길이 축(y)을 +z로, 둘레의 z를 -y로 보낸다: 단면을 납작하게 다듬는다
  const pos = lathe.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setXYZ(i, x * SX, y * (y > 0 ? SY_TOP : SY_BELLY), pos.getZ(i));
  }
  lathe.computeVertexNormals();
  vcolor(lathe, (p, n, i) => {
    // 배: 아래를 보는 면은 흰 배, 길이로 난 주름은 둘레 칸마다 번갈아(LatheGeometry는 둘레 칸마다 옆모습 점을 차례로 둔다)
    if (n.y < -0.42) return [Math.floor(i / NP) % 2 ? P.pleat : P.belly, 1];
    // 턱과 코끝 아래(앞을 보는 아랫면)는 흰색: 웃는 입 둘레가 밝아 얼굴이 읽힌다
    if (p.z > 1.2 && n.y < 0.05 && n.z > 0.35) return [P.belly, 1];
    const side = mixHex(P.side, P.back, smooth(-0.1, 0.7, n.y));
    // 등 꼭대기는 조금 밝게(위에서 내려다볼 때 몸이 둥글게 읽힌다)
    const top = n.y > 0.8 ? mixHex(side, P.top, smooth(0.8, 0.98, n.y)) : side;
    // 배와 옆구리 사이는 부드럽게
    return [n.y < -0.2 ? mixHex(top, P.belly, smooth(-0.2, -0.42, n.y)) : top, 1];
  });
  parts.push(lathe);
  const p = new THREE.Vector3();
  // 눈(검은 구슬 + 흰 반짝임): 머리 옆 앞쪽 위(내려다보는 화면에서도 둘 다 보이게)
  for (const s of [-1, 1]) {
    surf(1.08, s * 0.98, 0.95, p);
    const eye = new THREE.SphereGeometry(0.155, 10, 7);
    eye.scale(0.85, 1.15, 0.85);
    eye.translate(p.x, p.y, p.z);
    parts.push(vcolor(eye, () => [EYE, 1]));
    const shine = new THREE.SphereGeometry(0.058, 6, 4);
    shine.translate(p.x + s * 0.07, p.y + 0.09, p.z + 0.07);
    parts.push(vcolor(shine, () => ['#ffffff', 1]));
    // 볼(분홍): 눈 아래 앞
    surf(1.18, s * 1.42, 0.96, p);
    const blush = new THREE.SphereGeometry(0.15, 8, 4);
    blush.scale(0.5, 0.62, 1.0);
    blush.translate(p.x, p.y, p.z);
    parts.push(vcolor(blush, () => [P.blush || BLUSH, 1]));
    // 지느러미: 옆구리 아래에서 뒤로 비스듬히
    const fin = new THREE.SphereGeometry(1, 8, 4);
    fin.scale(0.6, 0.08, 0.28);
    fin.rotateY(s * 0.55);
    fin.rotateZ(-s * 0.4);
    surf(0.1, s * 1.9, 0.9, p);
    fin.translate(p.x + s * 0.34, p.y, p.z);
    parts.push(vcolor(fin, (q, n) => [n.y > 0 ? P.fin : P.belly, 1]));
  }
  // 웃는 입: 머리 앞면을 가로지르는 U자 가는 관(양 볼에서 코 밑으로). 앞면 위의 점은 그 높이·옆자리에서 겉면 반지름이 맞는 길이 자리를 찾는다
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 4 - 1;
    const x = t * 0.56;
    const y = -0.05 - 0.17 * (1 - t * t);
    pts.push(new THREE.Vector3(x, y, frontZ(x, y) + 0.02));
  }
  const smile = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.034, 4, false);
  parts.push(vcolor(smile, () => [P.mouth, 1]));
  // 숨구멍(머리 꼭대기의 짙은 타원)
  const hole = new THREE.SphereGeometry(0.11, 6, 3);
  hole.scale(1.35, 0.32, 0.75);
  hole.translate(WHALE_LOCAL.blow.x, WHALE_LOCAL.blow.y - 0.02, WHALE_LOCAL.blow.z);
  parts.push(vcolor(hole, () => [P.blow, 1]));
  // 등지느러미(작은 세모)
  const dor = new THREE.ConeGeometry(0.14, 0.32, 4);
  dor.rotateX(-0.55);
  surf(-1.15, 0, 0.98, p);
  dor.translate(p.x, p.y + 0.1, p.z);
  parts.push(vcolor(dor, () => [P.fin, 1]));
  return parts;
}

function tailParts(P) {
  const parts = [];
  // 꼬리자루: 관절(0)에서 뒤(-z)로
  const stock = new THREE.CylinderGeometry(0.31, 0.14, 0.95, 8, 1, true);
  stock.rotateX(-Math.PI / 2);
  stock.translate(0, 0, -0.44);
  parts.push(vcolor(stock, (p, n) => [n.y > 0.1 ? P.back : n.y < -0.4 ? P.belly : P.side, 1]));
  // 꼬리지느러미 두 쪽(하트 꼴로 벌어진다: 들면 물 위로 크게 보인다)
  for (const s of [-1, 1]) {
    const f = new THREE.SphereGeometry(1, 10, 4);
    f.scale(0.74, 0.08, 0.34);
    f.rotateY(s * 0.45);
    f.translate(s * 0.55, 0, -1.08);
    parts.push(vcolor(f, (p, n) => [n.y > 0 ? P.back : P.pleat, 1]));
  }
  return parts;
}

function spoutParts(P) {
  const parts = [];
  // 기둥: 밑이 뾰족하고 위로 벌어지는 8각 원뿔(높이 1, 밑이 0). 부르는 쪽이 y로 늘인다
  const cone = new THREE.ConeGeometry(0.2, 1, 8, 1, true);
  cone.rotateX(Math.PI);
  cone.translate(0, 0.5, 0);
  parts.push(vcolor(cone, (p) => [mixHex(P.low, P.high, smooth(0.1, 0.9, p.y)), 1]));
  // 꼭대기 물보라: 작은 구름 하나와 둘레로 흩어지는 물방울 여섯(위에서 봐도 덩어리가 아니라 터지는 꼴로 읽힌다)
  const cap = new THREE.SphereGeometry(0.22, 8, 5);
  cap.scale(1, 0.8, 1);
  cap.translate(0, 1.02, 0);
  parts.push(vcolor(cap, () => [P.high, 1]));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const r = 0.3 + (i % 2) * 0.12;
    const d = new THREE.SphereGeometry(0.1 - (i % 2) * 0.02, 6, 4);
    d.translate(Math.cos(a) * r, 0.92 - (i % 2) * 0.16, Math.sin(a) * r);
    parts.push(vcolor(d, (p) => [i % 2 ? P.low : P.high, 1]));
  }
  return parts;
}

// 같은 꼴을 두 색(보통·황금)으로 지어 정점 색 배열 둘을 든다: 고래가 올 때 색 배열만 바꿔 쓴다(다시 짓지 않는다)
function twoTone(build) {
  const geo = mergeVC(build(BLUE));
  const gold = mergeVC(build(GOLD)).attributes.color.array.slice();
  const blue = geo.attributes.color.array.slice();
  geo.computeBoundingSphere();
  return { geo, blue, gold };
}

function paint(t, gold, plain = false) {
  const c = t.geo.attributes.color;
  c.array.set(plain && t.plainBlue ? (gold ? t.plainGold : t.plainBlue) : gold ? t.gold : t.blue);
  c.needsUpdate = true;
}

// 5단계(참치 나라)부터 잡는 고래는 웃는 입·분홍 볼을 둘레 색으로 덮는다. 같은 꼴에 색 배열만 바꿔 쓴다.
// 처음 부를 때 한 번 짓는다(3·4단계 판은 짓지 않는다)
function plainTone(t) {
  if (t.plainBlue) return;
  t.plainBlue = mergeVC(bodyParts({ ...BLUE, mouth: BLUE.belly, blush: BLUE.side })).attributes.color.array.slice();
  t.plainGold = mergeVC(bodyParts({ ...GOLD, mouth: GOLD.belly, blush: GOLD.side })).attributes.color.array.slice();
}

// 고래 한 마리. root: 머리 가운데(물에 뜬 높이는 부르는 쪽이 정한다), 앞이 +z. tail: 꼬리 관절(rotation.x가 +면 꼬리가 든다)
export function makeWhale() {
  const mat = whaleMaterial();
  const body = twoTone(bodyParts);
  const tailT = twoTone(tailParts);
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(body.geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  root.add(mesh);
  const tail = new THREE.Group();
  tail.position.copy(WHALE_LOCAL.tail);
  const tm = new THREE.Mesh(tailT.geo, mat);
  tm.castShadow = false;
  tm.receiveShadow = true;
  tail.add(tm);
  root.add(tail);
  return {
    root,
    tail,
    tris: (body.geo.attributes.position.count + tailT.geo.attributes.position.count) / 3,
    setGold(gold) {
      this.gold = !!gold;
      paint(body, gold, this.plain);
      paint(tailT, gold);
    },
    // 5단계부터 색 배열을 바꿔 웃는 입과 분홍 볼을 덮는다.
    setPlain(on) {
      this.plain = !!on;
      if (on) plainTone(body);
      paint(body, this.gold, this.plain);
    },
    gold: false,
    plain: false,
  };
}

// 물기둥: 숨구멍에 세우고 scale.y로 키운다
export function makeSpout() {
  const t = twoTone(spoutParts);
  const mesh = new THREE.Mesh(t.geo, whaleMaterial());
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return { mesh, setGold: (gold) => paint(t, gold) };
}

// 밧줄: 가는 원기둥 마디(길이 1, 가운데가 0)를 인스턴스로. 부르는 쪽이 마디마다 자리·방향·길이를 쓴다
export function makeRopes(cap) {
  const geo = new THREE.CylinderGeometry(0.045, 0.045, 1, 6, 1, true);
  const m = new THREE.InstancedMesh(geo, instMaterial(), cap);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  // 다리 난간 밧줄(옅은 삼베색)과 갈리게 진한 금빛 줄
  const c = new THREE.Color('#f0a83a');
  for (let i = 0; i < cap; i++) m.setColorAt(i, c);
  m.count = 0;
  m.castShadow = false;
  m.receiveShadow = false;
  // 다리 위 여기저기로 늘어나서 경계 구를 매번 잴 수 없다: 화면 밖 거르기를 끈다(보일 때만 켜 둔다)
  m.frustumCulled = false;
  return m;
}

// 밧줄 발판 고리(바닥 고리, 반지름 r): n개 인스턴스. 색은 인스턴스 색(상태마다 바꾼다)
export function makeRings(n, r) {
  const geo = new THREE.RingGeometry(r * 0.66, r, 28, 1);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, instMaterial(), n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = false;
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

// 소라 한 개(꼭지가 위, 뾰족한 탑에 혹이 돋은 꼴): 옆모습을 돌리고 둘레를 비틀어 나선 결을 낸다
function conchGeometry() {
  const prof = [[0.0, -0.2], [0.05, -0.16], [0.1, -0.08], [0.145, 0.0], [0.15, 0.05], [0.12, 0.1], [0.09, 0.14], [0.06, 0.18], [0.035, 0.21], [0.0, 0.25]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 8);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const a = Math.atan2(v.z, v.x);
    const r = Math.hypot(v.x, v.z);
    // 나선 결: 높이에 따라 둘레를 비틀고 혹(둘레 네 개)을 낸다
    const k = 1 + 0.18 * Math.max(0, Math.sin(a * 4 + v.y * 26)) * smooth(-0.05, 0.12, v.y);
    const tw = a + v.y * 2.4;
    pos.setXYZ(i, Math.cos(tw) * r * k, v.y, Math.sin(tw) * r * k);
  }
  g.computeVertexNormals();
  // 입술(나팔처럼 벌어진 앞쪽): 납작한 반구 하나
  const lip = new THREE.SphereGeometry(0.1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  lip.scale(0.9, 1.4, 0.45);
  lip.rotateX(Math.PI / 2);
  lip.translate(0, -0.03, 0.11);
  const out = mergeVC([vcolor(g, () => ['#ffffff', 1]), vcolor(lip, () => ['#ffffff', 1])]);
  out.deleteAttribute('color');
  // 줄에 매단 꼴: 살짝 기울인다
  out.rotateZ(0.35);
  return out;
}

// 다리 난간 소라 줄: n개(인스턴스). 색은 인스턴스 색(보통 소라 · 황금 소라)
export function makeConches(n) {
  const m = new THREE.InstancedMesh(conchGeometry(), instMaterial(), n);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  m.count = 0;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

// 5단계에서 해금하는 고래 감개다. 다리 어귀 북쪽 난간 곁에 나무 틀과 손잡이를 두고 밧줄을 감은 북을 x축으로 돌린다. root는 틀 밑 가운데다.
export function makeWinch() {
  const mat = whaleMaterial();
  const wood = '#c98d5e';
  const dark = '#8a5638';
  const parts = [];
  const box = (w, h, d, x, y, z, col) => {
    const b = new THREE.BoxGeometry(w, h, d);
    b.translate(x, y, z);
    parts.push(vcolor(b, (p, n) => [n.y > 0.5 ? mixHex(col, '#ffffff', 0.12) : col, 1]));
  };
  // 받침 판과 양쪽 기둥(위가 둥근 받침), 기둥 사이 가로대
  box(0.95, 0.1, 0.62, 0, 0.05, 0, dark);
  for (const x of [-0.36, 0.36]) {
    box(0.12, 0.72, 0.16, x, 0.46, 0, wood);
    box(0.16, 0.1, 0.36, x, 0.12, 0, dark);
  }
  box(0.84, 0.07, 0.08, 0, 0.2, -0.24, dark);
  // 손잡이(동쪽): 바깥 팔과 쥐는 막대
  box(0.05, 0.3, 0.06, 0.47, 0.66, 0.08, dark);
  box(0.16, 0.06, 0.06, 0.53, 0.53, 0.08, '#e3c27a');
  const frame = new THREE.Mesh(mergeVC(parts), mat);
  frame.castShadow = false;
  frame.receiveShadow = true;
  // 북: 감은 밧줄 줄무늬(정점 색)
  const drum = new THREE.CylinderGeometry(0.17, 0.17, 0.6, 10, 6);
  drum.rotateZ(Math.PI / 2);
  vcolor(drum, (p) => [Math.abs(p.x) > 0.27 ? dark : Math.floor((p.x + 0.3) * 20) % 2 ? '#e2c48d' : '#cfa86a', 1]);
  const dm = new THREE.Mesh(mergeVC([drum]), mat);
  dm.position.set(0, 0.66, 0);
  dm.castShadow = false;
  dm.receiveShadow = true;
  const root = new THREE.Group();
  root.add(frame);
  root.add(dm);
  return { root, drum: dm };
}
