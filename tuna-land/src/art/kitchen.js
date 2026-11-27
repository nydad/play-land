// 요리 마당 설비 모델: 돌 화덕 그릴, 삼발이 덮밥 솥(가마솥), 남쪽 울타리 쪽문, 칠판 메뉴판, 주문 썰매.
// 움직이지 않는 부품은 정점 색으로 칠해 한 덩어리로 굽는다(설비 하나 = 그리기 한 번 + 그림자 한 번).
// 움직이는 부품(솥뚜껑, 쪽문)은 따로 둔 그룹 안에서만 합치고, 불빛은 발광·가산 재질로만 낸다(새 광원 없음).
// 모든 모델의 원점 = 바닥 높이의 발자국 가운데. 호출하는 쪽이 position.set(x, DECK_Y, z)로 놓는다.
//
// 쌓는 자리(anchors): Stack의 부모 Group. 판매대(makeBench)·썰매와 같은 약속으로 받침 윗면에 있고,
// 호출 쪽이 position.y += STEAK_H / 2(= DISH_H / 2) 해서 얹는다.
// 좁은 자리는 anchor 자체를 줄여(scale) 물건과 배치 간격이 같이 작아진다(anchor를 떠나면 제 크기로 돌아간다). 줄인 만큼(ITEM_HALF × (1 - scale)) 미리 낮춰
// 반 두께를 더해도 물건 바닥이 받침에 닿는다.
// 예외: 솥 안(pan)은 내려앉자마자 숨기는 자리라 반 두께를 더하지 않는다(밥 면 밑, 다 된 덮밥이 여기서 떠오른다).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAL } from './palette.js';
import { vcolor, mergeVC, propMaterial, mixHex, makeSled } from './props.js';
import { STEAK_H } from './items.js';
import { FONT, roundRect } from '../textures.js';
import { mergeStatic } from './merge.js';

const DEG = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const ITEM_HALF = STEAK_H / 2; // 요리도 같은 두께(DISH_H = STEAK_H)

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
const sm = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// 설비 몸체가 함께 쓰는 정점 색 재질(모델마다 새로 만들지 않는다: 재질 전환이 준다)
let KIT_MAT = null;
function kitMat() {
  if (!KIT_MAT) KIT_MAT = propMaterial({ roughness: 0.8 });
  return KIT_MAT;
}

// geo를 칠해 parts에 넣는다. color: 색 하나, 또는 (p, n) → [색, 밝기]
function put(parts, geo, color, k = 1) {
  parts.push(vcolor(geo, typeof color === 'function' ? color : () => [color, k]));
  return geo;
}

function bodyMesh(parts) {
  const m = new THREE.Mesh(mergeVC(parts), kitMat());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// 위치에 따라 정해지는 울퉁불퉁함(같은 자리의 정점은 같은 만큼 움직여 틈이 안 생긴다)
function lumpy(g, seed, amt = 0.012) {
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = Math.sin(x * 17 + seed * 1.7) * Math.sin(y * 13 + seed) * Math.sin(z * 19 + seed * 2.3);
    pos.setXYZ(i, x * (1 + k * amt * 4), y * (1 + k * amt * 2), z * (1 + k * amt * 4));
  }
  return g;
}

// 두 점 사이에 원기둥(통나무·쇠막대)을 놓는다
function rod(a, b, r0, r1 = r0, seg = 8) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

// 통나무: a → b 원기둥. 옆은 껍질(결 따라 줄), 잘린 끝은 나이테색, 위를 보는 껍질에는 눈(snow: 그 이상 n.y면 눈, 2면 눈 없음)
function log(parts, a, b, r0, r1 = r0, seg = 8, snow = 0.75) {
  const axis = new THREE.Vector3().subVectors(b, a).normalize();
  const g = rod(a, b, r0, r1, seg);
  return put(parts, g, (p, n) => {
    if (Math.abs(n.dot(axis)) > 0.8) return [PAL.logTop, 1];
    if (n.y > snow) return [PAL.snow, 1];
    const streak = Math.sin(Math.atan2(n.z, n.x) * 9 + p.y * 3) > 0.55 ? 0.86 : 1;
    return [PAL.logSide, streak * (0.8 + 0.2 * Math.max(0, n.y + 0.5))];
  });
}

// 무쇠·함석 색: 위를 보는 쪽이 밝다
const ironColor = (base = PAL.iron, light = PAL.ironLight) => (p, n) => [mixHex(base, light, Math.max(0, n.y) * 0.6), 1];
const woodColor = (base = PAL.wood, dark = PAL.woodDark) => (p, n) => [n.y > 0.6 ? mixHex(base, PAL.woodLight, 0.25) : mixHex(base, dark, 0.35), n.y < -0.5 ? 0.7 : 1];

// 정점 색 화염: 아래는 흰 노랑, 위로 갈수록 빨강(가산 혼합이라 겹치면 더 밝아진다)
function flameGeometry(list) {
  const prof = [[0, 0], [0.05, 0.03], [0.065, 0.085], [0.048, 0.16], [0.022, 0.23], [0, 0.3]].map(([r, y]) => new THREE.Vector2(r, y));
  const geos = list.map(([x, z, s, sy = 1]) => {
    // 10각: 6각이면 가까이서 불꽃이 각진 주황 가시로 보인다
    const g = new THREE.LatheGeometry(prof, 10);
    g.scale(s, s * sy, s);
    g.translate(x, 0, z);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(1, pos.getY(i) / (0.3 * s * sy));
      col[i * 3] = 2.6 - t * 0.9;
      col[i * 3 + 1] = 1.5 - t * 1.15;
      col[i * 3 + 2] = 0.45 - t * 0.38;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    return g;
  });
  return mergeGeometries(geos, false);
}

function flameMaterial() {
  return new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
}

// 숯불: 설비마다 따로 만든다(그릴과 솥이 서로 다르게 깜빡여야 한다. 공용 재질이면 나중에 쓴 쪽이 이긴다)
function emberMaterial() {
  return new THREE.MeshStandardMaterial({ color: PAL.ember, emissive: PAL.emberGlow, emissiveIntensity: 1.4, roughness: 0.7 });
}

function emberGeometry(rx, h, rz, seed) {
  const g = new THREE.SphereGeometry(1, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(rx, h, rz);
  return lumpy(g, seed, 0.02);
}

// 타원 둘레를 길이로 고르게 나눈 자리(돌 쌓기용): [{ x, z, yaw }] (yaw: 돌의 x축이 둘레를 따라간다)
function ellipseSpots(rx, rz, n, phase = 0) {
  const N = 720;
  const cum = [0];
  for (let i = 1; i <= N; i++) {
    const a = ((i - 1) / N) * Math.PI * 2;
    const b = (i / N) * Math.PI * 2;
    cum.push(cum[i - 1] + Math.hypot(rx * (Math.cos(b) - Math.cos(a)), rz * (Math.sin(b) - Math.sin(a))));
  }
  const L = cum[N];
  const out = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const s = ((k + phase) / n) * L;
    while (j < N && cum[j + 1] < s) j++;
    const t = (j / N) * Math.PI * 2;
    const tx = -rx * Math.sin(t);
    const tz = rz * Math.cos(t);
    out.push({ x: rx * Math.cos(t), z: rz * Math.sin(t), yaw: Math.atan2(-tz, tx) });
  }
  return out;
}

// surface: 받침 윗면 높이. 줄인 anchor는 호출 쪽이 더할 반 두께(ITEM_HALF)와 실제 반 두께(ITEM_HALF × scale)의 차이만큼 낮춘다
function anchor(root, x, surface, z, scale = 1) {
  const a = new THREE.Group();
  a.position.set(x, surface - ITEM_HALF * (1 - scale), z);
  a.scale.setScalar(scale);
  root.add(a);
  return a;
}

// ───────────── 그릴(돌 화덕 + 무쇠 석쇠, 지붕 없음) ─────────────
// 발자국 2.0(x) × 1.5(z), 높이 0.56(재료 받침) · 굴뚝만 1.9. 요리사는 몸체 안 북쪽(0, -0.45)에 남쪽을 보고 서서
// 낮은 화덕 너머로 몸과 모자가 다 보인다. 앞(남)에는 구이가 나가는 낮은 선반, 동쪽에는 생고기를 올려 두는 그루터기 판.
// 카메라는 남쪽 위에서 내려다본다: 앞돌과 선반을 낮게(0.26 / 0.28) 둬야 구이가 세 층 쌓여도 석쇠와 불이 보인다.
export const GRILL = {
  hearth: { x: 0, z: 0.15, rx: 0.56, rz: 0.25 },
  grateY: 0.535,
  shelfY: 0.28,
  frontY: 0.26,
  shelfZ: 0.61,
  trayY: 0.56,
  chimney: { x: -0.8, z: -0.6, top: 1.9 },
  cook: [0, -0.45],
};

// twin: 4단계 '쌍화덕'(제자리 업그레이드). 발자국은 같고 화덕이 둘로 갈라진다(돌 고리 둘·석쇠 둘·불꽃 두 무리), 굴뚝은 돌로 쌓은
// 높은 굴뚝(2.3)이 된다. 석쇠 자리(grate)는 그대로 하나: 두 장이 한 장씩 두 석쇠 위에 놓인다(배치 간격이 석쇠 사이와 같다)
const TWIN = { cx: 0.32, rx: 0.3, chimneyTop: 2.3 };
export function makeGrill({ twin = false } = {}) {
  const root = new THREE.Group();
  const parts = [];
  const r = rng(11);
  const H = GRILL.hearth;

  // ring: 화덕 돌(윗면 바깥은 눈, 불 쪽 안은 그을음). 아니면 연기 길·굴뚝 받침돌(꼭대기에만 눈)
  const stoneColor = (seed, ring = true) => (p, n) => {
    const e = ring ? Math.hypot((p.x - H.x) / H.rx, (p.z - H.z) / H.rz) : 2;
    const tone = mixHex(PAL.stone, PAL.stoneDark, 0.15 + 0.45 * Math.abs(Math.sin(seed * 2.3)));
    if (n.y > (ring ? 0.62 : 0.86)) return e > 1.05 ? [PAL.snow, 1] : [mixHex(tone, PAL.soot, 0.55), 1];
    if (!ring) return [tone, 0.72 + 0.28 * sm(0, 0.45, p.y)];
    const inner = (p.x - H.x) * n.x / H.rx + (p.z - H.z) * n.z / H.rz < 0;
    return [inner ? mixHex(tone, PAL.soot, 0.6) : tone, 0.72 + 0.28 * sm(0, 0.45, p.y)];
  };
  // 화덕 돌: 뒤·양끝은 석쇠를 받치게 높고, 앞은 낮아 숯불이 보인다.
  // 쌍화덕은 고리 둘(x ±TWIN.cx)에 일곱씩, 가운데 칸막이 돌은 두 고리가 같이 쓴다(겹치는 자리는 하나만)
  const rings = twin ? [[-TWIN.cx, TWIN.rx, 7], [TWIN.cx, TWIN.rx, 7]] : [[0, H.rx, 10]];
  let si = 0;
  for (const [ox, rx, cnt] of rings) {
    ellipseSpots(rx, H.rz, cnt, 0).forEach((s) => {
      if (twin && ((ox < 0 && s.x > rx * 0.7) || (ox > 0 && s.x < -rx * 0.95))) return;
      const i = si++;
      const front = s.z > 0.05;
      const h = (front ? GRILL.frontY : 0.5) + (r() - 0.5) * 0.03;
      const g = new RoundedBoxGeometry((twin ? 0.24 : 0.3) + r() * 0.04, h, 0.2, 2, 0.07);
      lumpy(g, i + 1);
      g.translate(0, h / 2, 0);
      g.rotateY(s.yaw);
      g.translate(H.x + ox + s.x, 0, H.z + s.z);
      put(parts, g, stoneColor(i));
    });
  }
  // 숯 덩이: 빛나는 숯불 위에 반쯤 덮여 "불 위의 숯"으로 읽힌다
  for (let i = 0; i < 7; i++) {
    const g = new THREE.IcosahedronGeometry(0.055 + r() * 0.025, 0);
    g.scale(1.3, 0.7, 1);
    g.translate(H.x + (r() - 0.5) * 0.75, 0.13 + r() * 0.03, H.z + (r() - 0.5) * 0.18);
    put(parts, g, PAL.coal);
  }

  // 무쇠 석쇠: 양끝 돌 위에 걸친다(쌍화덕은 가운데 0.08 틈을 둔 둘). 앞 테두리가 선반의 구이와 닿지 않게 깊이는 ±0.15
  const gy = GRILL.grateY - 0.016;
  for (const [x0, x1] of twin ? [[-0.6, -0.04], [0.04, 0.6]] : [[-0.6, 0.6]]) {
    for (const dz of [-0.11, -0.055, 0, 0.055, 0.11]) put(parts, rod(new THREE.Vector3(x0, gy, H.z + dz), new THREE.Vector3(x1, gy, H.z + dz), 0.014, 0.014, 6), ironColor());
    for (const dz of [-0.15, 0.15]) put(parts, rod(new THREE.Vector3(x0 - 0.03, gy, H.z + dz), new THREE.Vector3(x1 + 0.03, gy, H.z + dz), 0.02, 0.02, 6), ironColor());
    for (const dx of [x0 - 0.02, x1 + 0.02]) put(parts, rod(new THREE.Vector3(dx, gy, H.z - 0.16), new THREE.Vector3(dx, gy, H.z + 0.16), 0.02, 0.02, 6), ironColor());
  }

  // 앞(남) 선반: 낮은 앞돌 위와 통나무 다리 둘에 걸친 판자. 구이가 여기 쌓인다
  {
    const g = new RoundedBoxGeometry(1.64, 0.05, 0.32, 1, 0.02);
    g.translate(0, GRILL.shelfY - 0.025, GRILL.shelfZ);
    put(parts, g, woodColor());
    for (const x of [-0.7, 0.7]) log(parts, new THREE.Vector3(x, 0, 0.68), new THREE.Vector3(x, GRILL.shelfY - 0.05, 0.68), 0.05, 0.045, 8, 2);
  }
  // 동쪽 재료 받침: 그루터기 둘 위에 긴 판(동쪽 끝 화덕 돌에도 걸친다)
  {
    const g = new RoundedBoxGeometry(0.42, 0.06, 1.0, 1, 0.025);
    g.translate(0.77, GRILL.trayY - 0.03, -0.1);
    put(parts, g, woodColor(mixHex(PAL.wood, PAL.woodLight, 0.2)));
    for (const z of [-0.42, 0.24]) log(parts, new THREE.Vector3(0.8, 0, z), new THREE.Vector3(0.8, GRILL.trayY - 0.06, z), 0.14, 0.12, 10, 2);
  }
  // 요리사가 서는 나무 발판(눈 위에 깐 널빤지)
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BoxGeometry(0.8, 0.025, 0.1);
    g.translate(0, 0.0125, -0.7 + i * 0.13);
    put(parts, g, woodColor(mixHex(PAL.wood, PAL.woodDark, 0.15)));
  }
  // 서쪽 연기 길(낮은 돌담) + 굴뚝 받침돌 + 함석 굴뚝(빗물 모자 위에 눈)
  {
    const C = GRILL.chimney;
    const flue = new RoundedBoxGeometry(0.26, 0.34, 0.5, 1, 0.06);
    lumpy(flue, 21);
    flue.translate(-0.76, 0.17, -0.22);
    put(parts, flue, stoneColor(3, false));
    const base = new RoundedBoxGeometry(0.36, 0.46, 0.34, 1, 0.07);
    lumpy(base, 23);
    base.translate(C.x, 0.23, C.z);
    put(parts, base, stoneColor(5, false));
    if (twin) {
      // 쌍화덕: 돌을 쌓아 올린 높은 굴뚝(돌 다섯 켜, 위로 갈수록 좁다)과 눈 얹은 갓
      for (let k = 0; k < 5; k++) {
        const w = 0.3 - k * 0.025;
        const st = new RoundedBoxGeometry(w, 0.36, w, 1, 0.06);
        lumpy(st, 60 + k);
        st.rotateY(k * 0.5);
        st.translate(C.x, 0.46 + 0.18 + k * 0.34, C.z);
        put(parts, st, stoneColor(7 + k, false));
      }
      const lid = new RoundedBoxGeometry(0.3, 0.06, 0.3, 1, 0.02);
      lid.translate(C.x, TWIN.chimneyTop - 0.03, C.z);
      put(parts, lid, (p, n) => (n.y > 0.5 ? [PAL.snow, 1] : [PAL.stoneDark, 0.85]));
    } else {
      const pipe = new THREE.CylinderGeometry(0.085, 0.095, 1.34, 12, 4);
      pipe.translate(C.x, 0.43 + 0.67, C.z);
      // 함석: 위로 갈수록 그을음
      put(parts, pipe, (p, n) => [mixHex(mixHex(PAL.tin, PAL.tinDark, n.x < 0 ? 0.4 : 0), PAL.soot, sm(1.3, 1.78, p.y) * 0.6), 1]);
      for (const y of [0.75, 1.3]) {
        const band = new THREE.TorusGeometry(0.097, 0.014, 4, 10);
        band.rotateX(Math.PI / 2);
        band.translate(C.x, y, C.z);
        put(parts, band, PAL.tinDark);
      }
      const neck = new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6);
      neck.translate(C.x, 1.8, C.z);
      put(parts, neck, PAL.tinDark);
      const cap = new THREE.ConeGeometry(0.19, 0.1, 12);
      cap.translate(C.x, C.top - 0.05, C.z);
      put(parts, cap, (p, n) => (n.y > 0.5 ? [PAL.snow, 1] : [PAL.tinDark, 0.85]));
    }
  }
  // 서남쪽 장작 셋
  for (const [x, y] of [[-0.94, 0.06], [-0.82, 0.06], [-0.88, 0.17]]) log(parts, new THREE.Vector3(x, y, 0.3), new THREE.Vector3(x, y, 0.7), 0.06, 0.06, 8, 0.93);

  root.add(bodyMesh(parts));

  // 숯불(이 그릴만의 재질)과 불꽃(가산 혼합: 외곽선·그림자 없음)
  const emberMat = emberMaterial();
  const embers = new THREE.Mesh(emberGeometry(0.44, 0.14, 0.15, 5), emberMat);
  embers.position.set(H.x, 0.02, H.z);
  root.add(embers);
  const flameMat = flameMaterial();
  const flames = new THREE.Mesh(
    flameGeometry(
      twin
        ? [[-0.44, 0.03, 0.9, 1.0], [-0.26, -0.03, 1.05, 1.1], [-0.16, 0.03, 0.7, 0.95], [0.18, 0.02, 0.9, 1.0], [0.34, -0.03, 1.05, 1.1], [0.46, 0.03, 0.75, 0.95]]
        : [[-0.3, 0.03, 1, 1.0], [-0.06, -0.03, 1.15, 1.1], [0.18, 0.03, 1.05, 1.0], [0.36, -0.02, 0.85, 0.95], [0.06, 0.03, 0.6, 1.25]],
    ),
    flameMat,
  );
  flames.position.set(H.x, 0.11, H.z);
  flames.renderOrder = 3;
  root.add(flames);

  const anchors = {
    // 생고기 받침(0.6배로 줄인 자리: 판이 좁다). 권장 배치 layouts.grid(1, 3, 0, 0.8, STEAK_H, 0.25)
    in: anchor(root, 0.77, GRILL.trayY, -0.1, 0.6),
    // 석쇠 위 두 장(0.62배). 권장 배치 layouts.grid(2, 1, 0.9, 0, STEAK_H, 0.15)
    grate: anchor(root, 0, GRILL.grateY, H.z, 0.62),
    // 앞 선반(제 크기). 권장 배치 layouts.grid(2, 1, 0.9, 0, DISH_H, 0.06): 뒤 끝이 석쇠 앞 테두리에 안 닿는다
    out: anchor(root, 0, GRILL.shelfY, GRILL.shelfZ + 0.04),
  };
  const chimneyTop = new THREE.Group();
  chimneyTop.position.set(GRILL.chimney.x, twin ? TWIN.chimneyTop : 1.78, GRILL.chimney.z);
  root.add(chimneyTop);

  // k: 0(꺼짐) ~ 1(활활). t를 넘기면 불꽃이 일렁인다
  const setHeat = (k, t = 0) => {
    const f = 1 + Math.sin(t * 17) * 0.09 + Math.sin(t * 29 + 1) * 0.06;
    flames.visible = k > 0.02;
    flames.scale.set(1 + Math.sin(t * 11) * 0.04, Math.max(0.05, (0.35 + 0.75 * k) * f), 1);
    flameMat.opacity = Math.min(1, k * 1.3) * 0.85;
    emberMat.emissiveIntensity = 0.45 + 1.25 * k * (0.93 + 0.07 * f);
  };
  setHeat(0.3);
  return { root, anchors, chimneyTop, setHeat };
}

// ───────────── 꼬치 화로(판매대 손님 쪽 긴 숯불 화로) ─────────────
// 판매대 길이를 따라 눕힌 무쇠 화로: 달군 숯 위 석쇠에 꼬치 넷이 늘 올라가 있다.
// setHeat(t): 숯이 일렁인다(시간 값을 넘겨야 움직인다)
export function makeGrillTrough(len = 3.0) {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#373b46', roughness: 0.55, metalness: 0.35 });
  const ironLight = new THREE.MeshStandardMaterial({ color: '#6d7688', roughness: 0.4, metalness: 0.5 });
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.2, len, 2, 0.04), iron);
  box.position.y = 0.72;
  box.castShadow = box.receiveShadow = true;
  g.add(box);
  for (const z of [-len / 2 + 0.18, len / 2 - 0.18]) {
    for (const x of [-0.12, 0.12]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.62, 6), iron);
      leg.position.set(x, 0.31, z);
      leg.castShadow = true;
      g.add(leg);
    }
  }
  const coalMat = new THREE.MeshStandardMaterial({ color: '#ff6a2a', emissive: '#ff3f10', emissiveIntensity: 1.2, roughness: 0.85 });
  const coal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, len - 0.12), coalMat);
  coal.position.y = 0.815;
  g.add(coal);
  // 석쇠: 가로 막대(화로 폭 방향)
  const bars = [];
  for (let z = -len / 2 + 0.1; z <= len / 2 - 0.1; z += 0.11) {
    const b = new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4);
    b.rotateZ(Math.PI / 2);
    b.translate(0, 0.845, z);
    bars.push(b);
  }
  const grate = new THREE.Mesh(mergeGeometries(bars), ironLight);
  g.add(grate);
  // 꼬치: 막대 + 토막 셋
  const stickMat = new THREE.MeshStandardMaterial({ color: '#e6cf9f', roughness: 0.8 });
  const meatMat = new THREE.MeshStandardMaterial({ color: '#c0622e', roughness: 0.6 });
  for (let i = 0; i < 4; i++) {
    const z = -len / 2 + 0.45 + i * ((len - 0.9) / 3);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.46, 5), stickMat);
    stick.rotation.z = Math.PI / 2;
    stick.position.set(0.04, 0.87, z);
    g.add(stick);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.06, 0.07, 1, 0.015), meatMat);
      c.position.set(-0.07 + k * 0.08, 0.875, z);
      c.castShadow = true;
      g.add(c);
    }
  }
  // 양념 단지(2단계 '양념 꼬치'를 사면 보인다): 화로 북쪽 끝 위에 붉은 양념 단지와 붓. 합치지 않고 숨겨 둔다
  const sauce = new THREE.Group();
  sauce.userData.dynamic = true;
  {
    const jarMat = new THREE.MeshStandardMaterial({ color: '#7a2a14', roughness: 0.45 });
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 12), jarMat);
    jar.position.y = 0.07;
    jar.castShadow = true;
    sauce.add(jar);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 5, 14), new THREE.MeshStandardMaterial({ color: '#e8d7b4', roughness: 0.6 }));
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.14;
    sauce.add(lip);
    const glaze = new THREE.Mesh(new THREE.CircleGeometry(0.062, 12), new THREE.MeshStandardMaterial({ color: '#c0391c', roughness: 0.2 }));
    glaze.rotation.x = -Math.PI / 2;
    glaze.position.y = 0.135;
    sauce.add(glaze);
    const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 5), stickMat);
    brush.position.set(0.03, 0.2, 0.0);
    brush.rotation.z = -0.45;
    sauce.add(brush);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 6), new THREE.MeshStandardMaterial({ color: '#b5341a', roughness: 0.7 }));
    tip.position.set(-0.025, 0.09, 0.0);
    tip.rotation.z = -0.45 + Math.PI;
    sauce.add(tip);
  }
  sauce.position.set(0, 0.82, -len / 2 + 0.12);
  sauce.visible = false;
  g.add(sauce);
  // 숯의 일렁임은 재질(coalMat)을 바꾸니 합쳐도 된다. 고기 재질(meatMat)은 양념 꼬치를 사면 붉게 칠한다
  mergeStatic(g);
  return {
    root: g,
    meatMat,
    sauce,
    setHeat(t) {
      coalMat.emissiveIntensity = 1.0 + Math.sin(t * 7.1) * 0.18 + Math.sin(t * 13.3 + 1.2) * 0.1;
    },
  };
}

// ───────────── 덮밥 솥(삼발이 + 넓적한 무쇠 가마솥 + 장작불) ─────────────
// 반지름 0.8 원 안, 삼발이 꼭대기 1.1 이하. 앞 두 다리를 비스듬히 벌려 카메라에서 솥이 보인다.
// 솥(지름 0.82, 나무 뚜껑)은 다 된 덮밥 사발(지름 0.74, 남색)보다 커서 설비와 요리가 섞여 보이지 않는다.
// 다리 셋이 솥 위에서 모여 뚜껑을 젖힐 자리가 없다(0.1라디안에서 다리에 닿는다): 뚜껑은 테 안쪽에 얹혀 곧장 위로 들린다.
// 남쪽에는 덮밥이 나가는 판자 선반, 동북동쪽에는 구이를 받는 작은 판(구이를 밥 위에 올린다).
const POT = {
  apexY: 1.02,
  footR: 0.745,
  legs: [30, 150, 270],
  panR: 0.41,
  rimY: 0.36,
  brothY: 0.312,
  lidY: 0.345,
  lidR: 0.355,
  lidLift: 0.08,
  shelf: { z: 1.05, y: 0.55 },
  tray: { r: 0.6, a: -20, y: 0.4 },
};

// big: 4단계 '큰 가마솥'(제자리 업그레이드). 발자국은 같고 솥이 넓어지며 뚜껑·김 자리가 둘(번갈아 들썩인다),
// 구이 받침은 넓어진 솥을 비켜 밖으로, 덮밥 선반은 두 줄이다(부르는 쪽이 선반 배치를 두 줄로 바꾼다)
const BIG_POT = { k: 1.22, footR: 0.78, apexY: 1.1, lidX: 0.25, lidK: 0.6, trayR: 0.76, shelfZ: 1.3, shelfD: 0.9 };

// ── 덮밥 선반 모양(덮밥 강화에 따라 사발 탑이 늘어난다) ──
// cols: 탑 줄 수(kitchen.js donStats가 정한다). 사발은 0.8배 자리에 탑마다 쌓는다.
//   2줄은 보통 판(1.3 × 0.5). 3줄은 판을 서쪽으로만(덮밥 강화 패드 앞까지) 넓힌다: 덮밥 일꾼이 솥 받침에서 선반 앞으로 곧게 걷는 길을 비킨다.
//   4줄은 판 앞에 한 칸 낮은 디딤판과 탑 하나를 더한다(낮아서 뒷줄 탑을 가리지 않고, 서쪽 절반에만 있어 일꾼 길을 막지 않는다).
//   큰 가마솥: 두 줄 선반에 2 × 2, 3줄부터 넓힌 판에 3 × 2.
// 판(planks)과 탑(towers)은 솥 가운데 기준 [x, z, 받침 윗면 높이]. 부르는 쪽(kitchen.js Pot)이 판마다 막는 칸을 세운다
const SHELF = { scale: 0.8, gap: 0.58, wideW: 1.75, wideX: -0.175, stepX: -0.465, stepY: 0.36, stepW: 0.72, stepD: 0.5 };
export function potShelf({ big = false, cols = 2 } = {}) {
  const y = POT.shelf.y;
  const wide = cols >= 3;
  const xs = wide ? [-1, 0, 1].map((k) => SHELF.wideX + k * SHELF.gap) : [-0.32, 0.32];
  const plank = (z, d) => ({ x: wide ? SHELF.wideX : 0, z, w: wide ? SHELF.wideW : 1.3, d, y });
  if (big) {
    const z = BIG_POT.shelfZ;
    const towers = [];
    for (const dz of [-0.205, 0.205]) for (const x of xs) towers.push([x, z + dz, y]);
    return { cols, big, planks: [plank(z, BIG_POT.shelfD)], towers };
  }
  const z = POT.shelf.z;
  const towers = xs.map((x) => [x, z, y]);
  const planks = [plank(z, 0.5)];
  if (cols >= 4) {
    const fz = z + 0.25 + SHELF.stepD / 2;
    planks.push({ x: SHELF.stepX, z: fz, w: SHELF.stepW, d: SHELF.stepD, y: SHELF.stepY });
    towers.push([SHELF.stepX, fz, SHELF.stepY]);
  }
  return { cols, big, planks, towers };
}

// 선반 탑 배치(Stack 배치 함수, anchor 단위): 한 층을 탑마다 하나씩 채우고 올라간다.
// 칸마다 0.012씩 높여 테가 맞닿는 사발 윗면이 한 평면에서 깜빡이지 않게 한다. at: anchor의 솥 기준 [x, z, 높이]
function shelfLayout(shape, at) {
  const k = 1 / SHELF.scale;
  const T = shape.towers;
  const n = T.length;
  return (i) => {
    const t = T[i % n];
    const layer = Math.floor(i / n);
    const r = Math.sin(i * 12.9898) * 43758.5453;
    const rot = (r - Math.floor(r) - 0.5) * 0.16;
    return [(t[0] - at[0]) * k, (t[2] - at[2]) * k + layer * ITEM_HALF * 2 + (i % n) * 0.012, (t[1] - at[1]) * k, 0, rot, 0];
  };
}

// 다 쓴 설비 모형을 치운다(솥을 새 선반 모형으로 갈아 끼울 때): 기하와 그 모형만의 재질(숯불·불꽃)을 놓는다. 설비가 같이 쓰는 재질은 그대로
export function disposeModel(root) {
  root.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) if (m !== KIT_MAT) m.dispose();
  });
}

export function makePot({ big = false, cols = 2 } = {}) {
  const root = new THREE.Group();
  const parts = [];
  // 큰 가마솥이면 솥 반지름을 kp배(옆 모양은 그대로)
  const kp = big ? BIG_POT.k : 1;
  const apex = new THREE.Vector3(0, big ? BIG_POT.apexY : POT.apexY, 0);
  for (const a of POT.legs) {
    const footR = big ? BIG_POT.footR : POT.footR;
    const foot = new THREE.Vector3(Math.cos(a * DEG) * footR, 0, Math.sin(a * DEG) * footR);
    const dir = new THREE.Vector3().subVectors(apex, foot).normalize();
    // 꼭대기에서 조금 더 뻗어 셋이 엇갈린다(끝이 1.1을 넘지 않게)
    log(parts, foot, apex.clone().addScaledVector(dir, 0.06), 0.052, 0.04, 8, 0.8);
  }
  // 꼭대기 동여맨 밧줄
  for (const [rx, rz] of [[Math.PI / 2, 0], [Math.PI / 2 - 0.5, 0.4]]) {
    const g = new THREE.TorusGeometry(0.058, 0.02, 5, 12);
    g.rotateX(rx);
    g.rotateZ(rz);
    g.translate(0, POT.apexY - 0.02, 0);
    put(parts, g, PAL.rope);
  }
  // 꼭대기에 매단 나무 밥주걱: 뚜껑이 다 들려도 닿지 않는 높이(넓적한 머리가 카메라 쪽을 본다)
  put(parts, rod(new THREE.Vector3(0, POT.apexY - 0.04, 0), new THREE.Vector3(0.02, 0.9, 0.04), 0.006, 0.006, 4), PAL.ropeDark);
  {
    const handle = new THREE.CylinderGeometry(0.012, 0.014, 0.14, 6);
    handle.translate(0.02, 0.83, 0.04);
    put(parts, handle, woodColor(mixHex(PAL.wood, PAL.woodLight, 0.4)));
    const head = new THREE.CylinderGeometry(0.045, 0.045, 0.014, 10);
    head.scale(1, 1, 1.25);
    head.rotateX(Math.PI / 2);
    head.translate(0.02, 0.73, 0.04);
    put(parts, head, woodColor(mixHex(PAL.wood, PAL.woodLight, 0.55)));
  }
  // 불 받침돌 여섯(냄비 바닥 가장자리를 받친다)
  const panBottom = 0.24;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const g = new RoundedBoxGeometry(0.2, panBottom, 0.15, 1, 0.05);
    lumpy(g, i + 40);
    g.translate(0, panBottom / 2, 0);
    g.rotateY(-a + Math.PI / 2);
    g.translate(Math.cos(a) * 0.36 * kp, 0, Math.sin(a) * 0.36 * kp);
    put(parts, g, (p, n) => [n.y > 0.65 ? mixHex(PAL.stone, PAL.soot, 0.5) : mixHex(PAL.stone, PAL.stoneDark, 0.2 + 0.2 * Math.sin(i * 1.7)), 0.75 + 0.25 * sm(0, panBottom, p.y)]);
  }
  // 장작 두 개(받침돌 사이로 삐져나온다)
  for (const a of [0.9, 2.3]) {
    const d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    log(parts, d.clone().multiplyScalar(-0.2).setY(0.05), d.clone().multiplyScalar(0.5).setY(0.05), 0.045, 0.045, 7, 2);
  }
  // 넓적한 무쇠 가마솥: 바깥 벽 → 테 → 안쪽 벽 → 밥 면(흰 밥에 낱알 결)
  {
    const prof = [
      [0, panBottom],
      [0.29, panBottom],
      [0.357, 0.255],
      [0.391, 0.29],
      [0.4, 0.33],
      [POT.panR, 0.348],
      [0.404, POT.rimY],
      [0.384, 0.358],
      [0.375, 0.332],
      [0.36, POT.brothY],
      [0, POT.brothY],
    ].map(([x, y]) => new THREE.Vector2(x * kp, y));
    const pan = new THREE.LatheGeometry(prof, big ? 30 : 24);
    put(parts, pan, (p, n) => {
      const rr = Math.hypot(p.x, p.z) / kp;
      if (p.y < POT.brothY + 0.004 && rr < 0.362 && n.y > 0.8) return [mixHex('#f7f2e6', '#e3dbc8', 0.3 + 0.3 * Math.sin(p.x * 61) * Math.sin(p.z * 47)), 1];
      if (rr < 0.386 && p.y > POT.brothY - 0.004) return [PAL.jeonIronDark, 0.9];
      return [mixHex(PAL.iron, PAL.ironLight, sm(0.3, POT.rimY, p.y) * 0.7), 0.8 + 0.2 * Math.max(0, n.y)];
    });
    // 밥 면 가운데가 살짝 봉긋하다(뚜껑이 들릴 때 보인다)
    const mound = new THREE.SphereGeometry(0.26 * kp, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    mound.scale(1, 0.12, 1);
    mound.translate(0, POT.brothY - 0.004, 0);
    put(parts, mound, (p) => [mixHex('#faf6ec', '#e6dfcd', 0.25 + 0.25 * Math.sin(p.x * 70) * Math.sin(p.z * 53)), 1]);
  }
  // 동북동쪽 구이 받침: 그루터기 위 작은 판(냄비 테와 다리 사이)
  const T = POT.tray;
  const tr = big ? BIG_POT.trayR : T.r;
  const tx = Math.cos(T.a * DEG) * tr;
  const tz = Math.sin(T.a * DEG) * tr;
  {
    const g = new RoundedBoxGeometry(0.3, 0.05, 0.5, 1, 0.02);
    g.rotateY(-T.a * DEG);
    g.translate(tx, T.y - 0.025, tz);
    put(parts, g, woodColor(mixHex(PAL.wood, PAL.woodLight, 0.2)));
    log(parts, new THREE.Vector3(tx, 0, tz), new THREE.Vector3(tx, T.y - 0.05, tz), 0.1, 0.09, 9, 2);
  }
  // 남쪽 덮밥 선반(potShelf): 판자 + 받침 둘. 사발이 판 끝에 걸쳐 보이지 않게 장애물보다 양끝이 0.05 길다
  const shelf = potShelf({ big, cols });
  for (const pl of shelf.planks) {
    const g = new RoundedBoxGeometry(pl.w, 0.06, pl.d, 1, 0.025);
    g.translate(pl.x, pl.y - 0.03, pl.z);
    put(parts, g, woodColor());
    for (const s of [-1, 1]) {
      const leg = new RoundedBoxGeometry(0.09, pl.y - 0.06, pl.d - 0.12, 1, 0.02);
      leg.translate(pl.x + s * (pl.w / 2 - 0.15), (pl.y - 0.06) / 2, pl.z);
      put(parts, leg, woodColor(PAL.woodDark, PAL.logSideDark));
    }
    // 큰 가마솥: 두 줄 선반(판 가운데 줄에 낮은 칸막이)
    if (big) {
      const div = new RoundedBoxGeometry(pl.w - 0.06, 0.04, 0.04, 1, 0.012);
      div.translate(pl.x, pl.y + 0.02, pl.z);
      put(parts, div, woodColor(PAL.woodDark, PAL.logSideDark));
    }
    // 판 양끝에 쌓인 눈
    for (const s of [-1, 1]) {
      const g2 = new THREE.SphereGeometry(0.07, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      g2.scale(1.1, 0.45, pl.d > 0.6 ? 4.6 : 2.6);
      g2.translate(pl.x + s * (pl.w / 2 - 0.08), pl.y, pl.z);
      put(parts, g2, PAL.snow);
    }
  }
  root.add(bodyMesh(parts));

  // 뚜껑(움직이는 부품): 무쇠 테를 두른 나무 뚜껑 + 고리 손잡이. 큰 가마솥은 작은 뚜껑 둘(lids)
  const makeLid = () => {
  const lid = new THREE.Group();
  lid.userData.dynamic = true;
  {
    const lp = [];
    const dome = new THREE.LatheGeometry(
      [[POT.lidR, 0], [POT.lidR - 0.004, 0.014], [POT.lidR - 0.04, 0.028], [POT.lidR - 0.17, 0.044], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)),
      22,
    );
    put(lp, dome, (p, n) => {
      if (p.y < 0.016) return [PAL.iron, 0.9];
      // 널빤지 결: 동서로 난 줄무늬
      const plank = Math.floor((p.x + 0.4) / 0.13) % 2 ? mixHex(PAL.wood, PAL.woodLight, 0.25) : PAL.wood;
      return [plank, 0.85 + 0.15 * Math.max(0, n.y)];
    });
    // 손잡이는 무쇠 고리 둘에 곧은 나무 막대를 끼워 위에서 볼 때 웃는 입처럼 보이지 않게 한다.
    const bar = new RoundedBoxGeometry(0.22, 0.036, 0.05, 1, 0.014);
    bar.translate(0, 0.078, 0);
    put(lp, bar, woodColor(PAL.woodDark, PAL.logSideDark));
    for (const x of [-0.075, 0.075]) {
      const post = new THREE.CylinderGeometry(0.014, 0.018, 0.04, 6);
      post.translate(x, 0.058, 0);
      put(lp, post, ironColor());
    }
    lid.add(bodyMesh(lp));
  }
  lid.position.y = POT.lidY;
  root.add(lid);
  return lid;
  };
  const lids = big ? [-1, 1].map((sx) => {
    const l = makeLid();
    l.scale.setScalar(BIG_POT.lidK);
    l.position.x = sx * BIG_POT.lidX;
    l.rotation.y = sx * 0.3;
    return l;
  }) : [makeLid()];
  const lid = lids[0];

  // 장작불: 냄비 밑에서만 보인다
  const emberMat = emberMaterial();
  const embers = new THREE.Mesh(emberGeometry(0.21, 0.08, 0.21, 9), emberMat);
  embers.position.y = 0.01;
  root.add(embers);
  const flameMat = flameMaterial();
  const flames = new THREE.Mesh(flameGeometry(big ? [[-0.16, 0.02, 0.62, 1], [0.0, -0.04, 0.7, 1.05], [0.16, 0.03, 0.62, 1], [0.04, 0.09, 0.5, 1.1]] : [[-0.08, 0.02, 0.62, 1], [0.08, -0.03, 0.66, 1], [0.0, 0.07, 0.5, 1.1]]), flameMat);
  flames.position.y = 0.05;
  flames.renderOrder = 3;
  root.add(flames);

  const anchors = {
    // 구이 받침(0.5배로 줄인 자리, 판 방향으로 돌려 둠). 권장 배치 layouts.grid(1, 2, 0, 0.6, DISH_H, 0.15)
    in: anchor(root, tx, T.y, tz, 0.5),
    // 솥 안(0.32배): 반 두께를 더하지 않는 자리. 물건 가운데가 밥 면 밑이라 내려앉으면 잠긴다
    pan: anchor(root, 0, 0.274 + ITEM_HALF * (1 - 0.32), 0, 0.32),
    // 남쪽 선반(0.8배: 제 크기 그릇 둘이면 판 밖으로 반 그릇씩 매달린다). 배치는 shelf.layout
    out: anchor(root, 0, POT.shelf.y, shelf.planks[0].z, SHELF.scale),
  };
  shelf.layout = shelfLayout(shelf, [0, shelf.planks[0].z, POT.shelf.y]);
  anchors.in.rotation.y = -T.a * DEG;
  const steamTop = new THREE.Group();
  steamTop.position.set(big ? -BIG_POT.lidX : 0, POT.rimY + 0.2, 0);
  root.add(steamTop);
  // 김이 오르는 자리(큰 가마솥은 두 뚜껑 위)
  const steamTops = [steamTop];
  if (big) {
    const s2 = new THREE.Group();
    s2.position.set(BIG_POT.lidX, POT.rimY + 0.2, 0);
    root.add(s2);
    steamTops.push(s2);
  }

  // k: 0 ~ 1 불 세기. t를 넘기면 일렁인다
  const setSimmer = (k, t = 0) => {
    const f = 1 + Math.sin(t * 15) * 0.1 + Math.sin(t * 23 + 2) * 0.06;
    flames.visible = k > 0.02;
    flames.scale.set(1, Math.max(0.05, (0.4 + 0.7 * k) * f), 1);
    flameMat.opacity = Math.min(1, k * 1.3) * 0.85;
    emberMat.emissiveIntensity = 0.45 + 1.2 * k * (0.93 + 0.07 * f);
  };
  // open: 0(닫힘) ~ 1(곧장 위로 0.08 들림). wobble: -1 ~ 1(끓을 때 덜컹, 닫혀 있을 때만 기운다)
  const setLid = (open, wobble = 0) => {
    const o = Math.max(0, Math.min(1, open));
    const w = Math.max(-1, Math.min(1, wobble)) * (1 - o);
    // 큰 가마솥의 두 뚜껑은 번갈아 들썩인다
    lids.forEach((l, i) => {
      const wi = i ? -w : w;
      l.position.y = POT.lidY + POT.lidLift * o + 0.012 * Math.abs(wi);
      l.rotation.set(0.06 * wi, big ? (i ? 0.3 : -0.3) : 0, 0.04 * wi);
    });
  };
  setSimmer(0.3);
  return { root, lid, anchors, shelf, steamTop, steamTops, setSimmer, setLid };
}

// ───────────── 남쪽 울타리 쪽문(요리 마당 자리) ─────────────
// 기둥 둘(0.9) 사이에 낮은 판자 문(0.8 이하). root의 x축이 울타리를 따라간다.
// 문(door)은 바닥 쪽 경첩선으로 돈다: door.rotation.x를 +π/2로 돌리면 남쪽(+z)으로 넘어진다.
export function makeWicket(len = 2.0) {
  const root = new THREE.Group();
  const posts = [];
  for (const s of [-1, 1]) {
    const x = s * (len / 2);
    log(posts, new THREE.Vector3(x, 0, 0), new THREE.Vector3(x, 0.84, 0), 0.15, 0.13, 10, 0.8);
    const cap = new THREE.SphereGeometry(0.14, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    cap.scale(1, 0.4, 1);
    cap.translate(x, 0.84, 0);
    put(posts, cap, PAL.snow);
  }
  root.add(bodyMesh(posts));
  const door = new THREE.Group();
  door.userData.dynamic = true;
  {
    const dp = [];
    const w = len - 0.34;
    const plank = mixHex(PAL.wood, PAL.woodLight, 0.15);
    [0.2, 0.44, 0.68].forEach((y, i) => {
      const g = new RoundedBoxGeometry(w, 0.15, 0.05, 1, 0.02);
      g.translate(0, y, 0);
      put(dp, g, (p, n) => (n.y > 0.7 && i === 2 ? [PAL.snow, 1] : [i % 2 ? plank : PAL.wood, n.z > 0.5 ? 1 : 0.85]));
    });
    for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) {
      const g = new RoundedBoxGeometry(0.1, 0.72, 0.05, 1, 0.02);
      g.translate(x, 0.44, -0.04);
      put(dp, g, woodColor(PAL.woodDark, PAL.logSideDark));
    }
    // Z 버팀대
    const br = rod(new THREE.Vector3(-w / 2 + 0.12, 0.2, 0.035), new THREE.Vector3(w / 2 - 0.12, 0.68, 0.035), 0.03, 0.03, 6);
    put(dp, br, woodColor(PAL.woodDark, PAL.logSideDark));
    // 무쇠 고리 손잡이
    const ring = new THREE.TorusGeometry(0.05, 0.012, 5, 12);
    ring.translate(w / 2 - 0.2, 0.45, 0.05);
    put(dp, ring, ironColor());
    door.add(bodyMesh(dp));
  }
  root.add(door);
  return { root, door };
}

// ───────────── 칠판 메뉴판 ─────────────
// 기둥 하나에 1.2 × 0.5 칠판(전체 높이 약 1.6). 칠판 면이 로컬 +z를 본다: 호출 쪽에서 rotation.y = CAMERA.yaw로 카메라를 보게 한다.
// 기둥·테두리·눈까지 한 장의 캔버스 텍스처(오른쪽 아래 색 견본)로 칠해 그리기 한 번이다.
const MENU = { cw: 512, ch: 256, faceH: 206, w: 1.14, h: 0.46, y: 1.31 };
const SWATCH = { wood: 0, woodDark: 1, snow: 2, slate: 3 };

export function makeMenuBoard() {
  const c = document.createElement('canvas');
  c.width = MENU.cw;
  c.height = MENU.ch;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const swU = (k) => (k + 0.5) / 4;
  const swV = 1 - (MENU.faceH + (MENU.ch - MENU.faceH) / 2) / MENU.ch;
  const swatch = (geo, k) => {
    const g2 = geo.index ? geo.toNonIndexed() : geo;
    const uv = new Float32Array(g2.attributes.position.count * 2);
    for (let i = 0; i < uv.length; i += 2) {
      uv[i] = swU(k);
      uv[i + 1] = swV;
    }
    g2.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g2;
  };
  const geos = [];
  const face = new THREE.PlaneGeometry(MENU.w, MENU.h);
  {
    const uv = face.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (1 - uv.getY(i)) * (MENU.faceH / MENU.ch));
  }
  face.translate(0, MENU.y, 0.032);
  geos.push(face.toNonIndexed());
  const frame = new RoundedBoxGeometry(MENU.w + 0.1, MENU.h + 0.1, 0.06, 1, 0.025);
  frame.translate(0, MENU.y, 0);
  geos.push(swatch(frame, SWATCH.wood));
  const post = new THREE.CylinderGeometry(0.06, 0.075, MENU.y, 8);
  post.translate(0, MENU.y / 2, -0.07);
  geos.push(swatch(post, SWATCH.woodDark));
  const snow = new RoundedBoxGeometry(MENU.w + 0.08, 0.045, 0.1, 1, 0.02);
  snow.translate(0, MENU.y + MENU.h / 2 + 0.07, 0.0);
  geos.push(swatch(snow, SWATCH.snow));
  const foot = new THREE.CylinderGeometry(0.16, 0.22, 0.08, 10);
  foot.translate(0, 0.04, -0.07);
  geos.push(swatch(foot, SWATCH.snow));
  for (const x of geos) for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k);
  const geo = mergeGeometries(geos, false);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const root = new THREE.Group();
  root.add(mesh);

  let last = [45, 160];
  // jeonPrice가 null이면(솥이 없을 때) 구이 한 줄만 크게. 인자 없이 부르면 마지막 값으로 다시 그린다(글꼴이 늦게 왔을 때)
  const redraw = (guiPrice = last[0], jeonPrice = last[1]) => {
    last = [guiPrice, jeonPrice];
    const W = MENU.cw;
    const FH = MENU.faceH;
    g.clearRect(0, 0, W, MENU.ch);
    // 색 견본 줄
    [PAL.wood, PAL.woodDark, PAL.snow, PAL.slate].forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect((i * W) / 4, FH, W / 4, MENU.ch - FH);
    });
    // 칠판: 짙은 녹청 바탕에 분필 얼룩
    g.fillStyle = PAL.slate;
    g.fillRect(0, 0, W, FH);
    for (let i = 0; i < 9; i++) {
      const x = ((i * 97) % 480) + 16;
      const y = ((i * 61) % 170) + 18;
      const gr = g.createRadialGradient(x, y, 0, x, y, 60);
      gr.addColorStop(0, 'rgba(255,255,255,0.06)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(x - 60, y - 60, 120, 120);
    }
    g.strokeStyle = 'rgba(244,241,230,0.55)';
    g.lineWidth = 5;
    g.setLineDash([16, 10]);
    roundRect(g, 12, 12, W - 24, FH - 24, 18);
    g.stroke();
    g.setLineDash([]);
    const rows = jeonPrice == null ? [['gui', '구이', guiPrice]] : [['gui', '구이', guiPrice], ['jeon', '덮밥', jeonPrice]];
    const size = rows.length === 1 ? 96 : 74;
    const step = FH / rows.length;
    rows.forEach(([icon, name, price], i) => {
      const cy = step * (i + 0.5) + 2;
      drawMenuIcon(g, icon, 92, cy, size * 1.05);
      g.font = `${size}px ${FONT}`;
      g.textBaseline = 'middle';
      g.textAlign = 'left';
      g.fillStyle = PAL.chalk;
      g.fillText(name, 160, cy + 4);
      const nw = g.measureText(name).width;
      g.fillStyle = '#ffd45a';
      g.fillText(`$${Number(price).toLocaleString('en-US')}`, 160 + nw + 22, cy + 4);
    });
    tex.needsUpdate = true;
  };
  redraw();
  return { root, mesh, texture: tex, redraw };
}

// 메뉴판 그림: 판자 위 구운 살(석쇠 자국) / 김 나는 덮밥 사발(밥 위 살 두 점). 분필 그림처럼 흰 테를 두른다
function drawMenuIcon(g, kind, cx, cy, s) {
  g.save();
  g.translate(cx, cy);
  g.scale(s / 100, s / 100);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (kind === 'gui') {
    g.fillStyle = PAL.guiPlank;
    roundRect(g, -44, -18, 88, 44, 8);
    g.fill();
    g.strokeStyle = PAL.chalk;
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = PAL.guiSear;
    g.beginPath();
    g.ellipse(-6, 2, 28, 20, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = PAL.guiMark;
    g.lineWidth = 5;
    for (const o of [-12, 0, 12]) {
      g.beginPath();
      g.moveTo(-6 + o - 9, 2 - 10);
      g.lineTo(-6 + o + 9, 2 + 10);
      g.stroke();
    }
    g.fillStyle = PAL.guiLemon;
    g.beginPath();
    g.arc(30, 4, 9, Math.PI, 0);
    g.fill();
  } else {
    g.strokeStyle = PAL.chalk;
    g.lineWidth = 5;
    for (const x of [-16, 0, 16]) {
      g.beginPath();
      g.moveTo(x, -26);
      g.bezierCurveTo(x + 8, -34, x - 8, -40, x, -48);
      g.stroke();
    }
    // 사발: 남색 반달 몸통 + 흰 띠
    g.fillStyle = '#2c4f8a';
    g.beginPath();
    g.moveTo(-42, 0);
    g.lineTo(42, 0);
    g.quadraticCurveTo(40, 34, 0, 36);
    g.quadraticCurveTo(-40, 34, -42, 0);
    g.closePath();
    g.fill();
    g.strokeStyle = PAL.chalk;
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = '#f2eee6';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-36, 12);
    g.lineTo(36, 12);
    g.stroke();
    // 밥 봉우리와 구운 살 두 점
    g.fillStyle = '#faf6ee';
    g.beginPath();
    g.ellipse(0, 0, 38, 14, 0, Math.PI, 0);
    g.fill();
    for (const [x, rot] of [[-12, -0.5], [10, -0.35]]) {
      g.save();
      g.translate(x, -6);
      g.rotate(rot);
      g.fillStyle = '#8f4320';
      roundRect(g, -11, -6, 22, 12, 5);
      g.fill();
      g.fillStyle = '#e9857a';
      roundRect(g, -7, -3, 14, 6, 3);
      g.fill();
      g.restore();
    }
  }
  g.restore();
}

// ───────────── 주문 썰매 ─────────────
// 큰 썰매(makeSled(true))를 1.25배로 키워 눕히고(앞 고리가 서쪽, 캠프 쪽을 본다), 네 귀퉁이 기둥에 밧줄을 두른 짐틀과
// 뒤(동쪽)에서 미는 손잡이를 단다. 발자국 x ±1.2, z ±0.5, 높이 1.0 이하.
// bed: 짐을 쌓는 Stack 부모(짐판 윗면, 호출 쪽이 STEAK_H/2를 더한다). 0.6배로 줄인 자리라 주문 64개도 밧줄 짐틀 안에 든다
const ORDER_SLED = { scale: 1.25, bedY: 0.306, half: [1.0, 0.44], handleX: 1.12 };

export function makeOrderSled() {
  const root = new THREE.Group();
  const sled = makeSled(true);
  sled.scale.setScalar(ORDER_SLED.scale);
  sled.rotation.y = -Math.PI / 2;
  root.add(sled);
  const parts = [];
  const [hx, hz] = ORDER_SLED.half;
  const by = ORDER_SLED.bedY;
  // 귀퉁이 기둥 넷 + 앞(서쪽) 낮은 판
  for (const x of [-hx, hx]) {
    for (const z of [-hz, hz]) {
      const g = new RoundedBoxGeometry(0.07, 0.42, 0.07, 1, 0.02);
      g.translate(x, by + 0.21, z);
      put(parts, g, woodColor(PAL.woodDark, PAL.logSideDark));
    }
  }
  {
    const g = new RoundedBoxGeometry(0.05, 0.2, hz * 2, 1, 0.02);
    g.translate(-hx, by + 0.1, 0);
    put(parts, g, woodColor());
  }
  // 기둥 사이 밧줄 두 줄(짐이 비집고 나와도 판자처럼 부딪쳐 보이지 않게 가는 줄)
  const corners = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
  for (const y of [by + 0.2, by + 0.38]) {
    for (let i = 0; i < 4; i++) {
      const [ax, az] = corners[i];
      const [bx, bz] = corners[(i + 1) % 4];
      put(parts, rod(new THREE.Vector3(ax, y, az), new THREE.Vector3(bx, y - 0.025, bz), 0.016, 0.016, 5), PAL.rope);
    }
  }
  // 앞에 감아 둔 끄는 밧줄 한 사리
  {
    const g = new THREE.TorusGeometry(0.13, 0.03, 6, 16);
    g.rotateX(Math.PI / 2);
    g.translate(-hx + 0.22, by + 0.04, 0.2);
    put(parts, g, PAL.rope);
  }
  // 뒤(동쪽) 미는 손잡이: 기둥 둘 + 가로대(썰매꾼 허리 높이)
  for (const z of [-0.36, 0.36]) put(parts, rod(new THREE.Vector3(hx - 0.02, by, z), new THREE.Vector3(ORDER_SLED.handleX, 0.92, z), 0.03, 0.028, 6), woodColor(PAL.woodDark, PAL.logSideDark));
  put(parts, rod(new THREE.Vector3(ORDER_SLED.handleX, 0.92, -0.42), new THREE.Vector3(ORDER_SLED.handleX, 0.92, 0.42), 0.035, 0.035, 8), woodColor());
  // 기둥 머리 눈
  for (const [x, z] of corners) {
    const g = new THREE.SphereGeometry(0.05, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(1, 0.6, 1);
    g.translate(x, by + 0.42, z);
    put(parts, g, PAL.snow);
  }
  root.add(bodyMesh(parts));
  const bed = anchor(root, 0, by, 0, 0.6);
  return { root, bed };
}
