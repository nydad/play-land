// 4단계 「참치 파티」 그림(src/party.js가 짓는다, 모두 quiet 안에서 부른다: 그림만 짓는 물체라 1~3단계 난수 차례를 건드리지 않는다).
// 물건(참치김밥·참치 모둠), 설비(김밥 말이대·모둠 접시대·냉동 창고·참치 어선·초밥 레일), 간판·귀빈석·고깔모자·끝 꾸밈(등롱 줄·왕관 깃발·꽃가루 아치),
// 패드 아이콘. 덩어리는 정점 색 한 묶음으로 합친다(그리기 수: 설비 하나가 대개 한두 번).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PAL } from './palette.js';
import { STEAK_H } from './items.js';
import { vcolor, mergeVC, propMaterial } from './props.js';
import { keepGroups, CYL_SIDE_TOP, CYL_TOP, BOX_NO_BOTTOM } from './geo.js';
import { makeCanvas, canvasTexture, drawIcon } from '../textures.js';

const HALF = STEAK_H / 2;
const vmat = (o = {}) => propMaterial({ roughness: 0.6, ...o });

// 정점 색 조각 모음: add(기하, 색, 밝기 함수?) → done()이 한 기하로 합친다
function parts() {
  const list = [];
  return {
    add(geo, color, shade = null) {
      list.push(vcolor(geo, (p, n) => [color, shade ? shade(p, n) : 1]));
      return geo;
    },
    done() {
      return mergeVC(list);
    },
  };
}
const box = (w, h, d, x = 0, y = 0, z = 0, r = 0.02, seg = 2) => {
  const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  g.translate(x, y, z);
  return g;
};
// 모서리 없는 작은 판(물건 위 고명·장식: 삼각형 12개)
const flat = (w, h, d, x = 0, y = 0, z = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
};
const cyl = (rt, rb, h, x = 0, y = 0, z = 0, seg = 14) => {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.translate(x, y, z);
  return g;
};
const top = (n) => 0.82 + 0.18 * Math.max(0, n.y);

// ───────────── 물건: 참치김밥(나무 도마 위 김밥 다섯 조각) ─────────────
// 두께는 스테이크와 같다(품·진열대·손님 머리 위 쌓기 배치를 그대로 쓴다). look: { up 색 · mayo 참치마요 · rim 금테 · leaf 금박 }
const KB = { w: 0.84, d: 0.44, board: 0.06 };
function kimbapGeometry(look = {}) {
  const P = parts();
  const by = -HALF + KB.board / 2;
  const boardCol = look.up ? '#b8453a' : '#c99468';
  P.add(box(KB.w, KB.board, KB.d, 0, by, 0, 0.02, 1), boardCol, top);
  if (look.rim) P.add(flat(KB.w + 0.02, KB.board * 0.6, KB.d + 0.02, 0, by - 0.006, 0), '#f2c14e', top);
  const sy = -HALF + KB.board;
  const r = 0.072;
  const h = STEAK_H - KB.board - 0.012;
  for (let i = 0; i < 5; i++) {
    const x = -0.3 + i * 0.15;
    const z = (i % 2 ? 0.03 : -0.03);
    // 김(검은 테) · 밥(흰 고리) · 속(참치 분홍·단무지 노랑·시금치 초록).
    // 보이는 면만(삼각형 줄이기, 같은 정점): 김은 옆·윗면(밑면은 도마 윗면에 붙어 있다), 밥·속은 김 통 안에 묻혀 윗면만 보인다
    P.add(keepGroups(cyl(r, r, h, x, sy + h / 2, z, 12), CYL_SIDE_TOP), '#1f2a22', top);
    P.add(keepGroups(cyl(r * 0.86, r * 0.86, h + 0.004, x, sy + h / 2, z, 12), CYL_TOP), '#fbf8f1', top);
    P.add(keepGroups(cyl(0.026, 0.026, h + 0.008, x - 0.012, sy + h / 2, z - 0.01, 6), CYL_TOP), look.mayo ? '#f6e7b8' : '#e8818f', top);
    P.add(keepGroups(cyl(0.014, 0.014, h + 0.008, x + 0.022, sy + h / 2, z + 0.012, 5), CYL_TOP), '#f2c94c', top);
    P.add(keepGroups(cyl(0.012, 0.012, h + 0.008, x + 0.004, sy + h / 2, z + 0.03, 5), CYL_TOP), '#4f9a4a', top);
    if (look.mayo) P.add(keepGroups(flat(0.07, 0.016, 0.05, x, sy + h + 0.008, z), BOX_NO_BOTTOM), '#fff3cf', top);
    if (look.leaf && i % 2 === 0) P.add(keepGroups(flat(0.05, 0.006, 0.04, x + 0.01, sy + h + 0.012, z - 0.01), BOX_NO_BOTTOM), '#f6d36a', top);
  }
  // 생강 한 점(도마 오른쪽 앞)
  P.add(keepGroups(flat(0.07, 0.02, 0.05, 0.36, sy + 0.01, 0.15), BOX_NO_BOTTOM), '#f7b3b9', top);
  const g = P.done();
  g.computeBoundingBox();
  return g;
}

// ───────────── 물건: 참치 모둠(옻칠 접시에 구이 한 점 + 초밥 두 점 + 깻잎) ─────────────
// look: { up 붉은 옻칠 · negi 파 참치(Lv.2) · rim 금테(Lv.3) · aburi 불맛 뱃살(Lv.4) · leaf 금박(Lv.5) }
function moduumGeometry(look = {}) {
  const P = parts();
  const ph = 0.05;
  const py = -HALF + ph / 2;
  const plateCol = look.up ? '#9e2a2f' : '#2a2125';
  // 접시 셋(바깥·테·안). 보이는 면만(같은 정점): 바깥 접시 밑면은 테 원통 안에 묻혔고, 안 접시는 테 원통 안에 묻혀 윗면만 보인다
  P.add(keepGroups(cyl(0.42, 0.38, ph, 0, py, 0, 20), CYL_SIDE_TOP), plateCol, top);
  P.add(cyl(0.4, 0.4, ph + 0.004, 0, py, 0, 20), look.rim ? '#f2c14e' : look.up ? '#c8453a' : '#5b4a52', top);
  P.add(keepGroups(cyl(0.36, 0.36, ph + 0.008, 0, py, 0, 20), CYL_TOP), plateCol, top);
  const sy = -HALF + ph;
  // 깻잎(바닥에 깐 초록 잎, 밑면은 접시 속)
  P.add(keepGroups(flat(0.3, 0.008, 0.2, -0.04, sy + 0.004, -0.02), BOX_NO_BOTTOM), '#5aa04a', top);
  // 구이 한 점(둥근 살, 겉은 구운 갈색). 밑면은 접시 속, 안쪽 살은 겉 통 안에 묻혀 윗면만 보인다
  P.add(keepGroups(cyl(0.13, 0.14, 0.09, -0.15, sy + 0.045, 0.05, 14), CYL_SIDE_TOP), '#9b5a33', top);
  P.add(keepGroups(cyl(0.11, 0.11, 0.094, -0.15, sy + 0.047, 0.05, 14), CYL_TOP), '#c47a49', top);
  // 초밥 두 점(밥 + 빨간 살)
  for (const [x, z, a] of [[0.12, -0.1, 0.2], [0.17, 0.08, -0.25]]) {
    const rice = box(0.15, 0.07, 0.09, 0, 0, 0, 0.03, 1);
    rice.rotateY(a);
    rice.translate(x, sy + 0.035, z);
    P.add(rice, '#fbf8f1', top);
    const fish = box(0.17, 0.03, 0.11, 0, 0, 0, 0.012, 1);
    fish.rotateY(a);
    fish.translate(x, sy + 0.083, z);
    P.add(fish, '#d8364a', top);
  }
  if (look.negi) {
    // 파 참치: 분홍 무더기에 초록 파
    P.add(keepGroups(cyl(0.05, 0.075, 0.07, -0.02, sy + 0.035, -0.2, 10), CYL_SIDE_TOP), '#f08a94', top);
    for (const [dx, dz] of [[-0.02, -0.02], [0.02, 0.01], [0.0, 0.025]]) P.add(keepGroups(flat(0.025, 0.01, 0.018, -0.02 + dx, sy + 0.075, -0.2 + dz), BOX_NO_BOTTOM), '#7cc44f', top);
  }
  if (look.aburi) {
    // 불맛 뱃살: 겉을 그을린 분홍 살 한 점
    const t = box(0.16, 0.035, 0.08, 0, 0, 0, 0.012, 1);
    t.rotateY(0.6);
    t.translate(0.0, sy + 0.04, 0.2);
    P.add(t, '#f2a3a5', top);
    const s = flat(0.15, 0.008, 0.07);
    s.rotateY(0.6);
    s.translate(0.0, sy + 0.06, 0.2);
    P.add(s, '#7a3a22', top);
  }
  if (look.leaf) for (const [x, z] of [[-0.15, 0.05], [0.14, -0.1], [0.17, 0.08]]) P.add(flat(0.05, 0.006, 0.04, x, sy + 0.1, z), '#f6d36a', top);
  const g = P.done();
  g.computeBoundingBox();
  return g;
}

let ITEMS = null;
// 두 물건의 { geo, mat, goldMat }과 겉모양 바꾸기. 황금은 같은 기하에 금빛 재질(스테이크·요리와 같은 방식)
export function partyItemAssets() {
  if (ITEMS) return ITEMS;
  const mat = vmat({ roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c14e', roughness: 0.3, metalness: 0.4, emissive: '#5a3a00', emissiveIntensity: 0.25 });
  ITEMS = {
    kimbap: { geo: kimbapGeometry(), mat, goldMat },
    moduum: { geo: moduumGeometry(), mat, goldMat },
    looks: { kimbap: '', moduum: '' },
  };
  return ITEMS;
}

// 강화 단계 → 겉모양(문턱에서만 바뀐다): 김밥 Lv.1 색 · Lv.2 참치마요 · Lv.3 금테 · Lv.5 금박, 모둠 Lv.1 색 · Lv.2 파 참치 · Lv.3 금테 · Lv.4 불맛 뱃살 · Lv.5 금박
function lookOf(kind, lv) {
  if (kind === 'kimbap') return { up: lv >= 1, mayo: lv >= 2, rim: lv >= 3, leaf: lv >= 5 };
  return { up: lv >= 1, negi: lv >= 2, rim: lv >= 3, aburi: lv >= 4, leaf: lv >= 5 };
}

// 아이템 층(pools.layers[kind])의 기하를 그 단계 모양으로 바꾼다(바뀐 게 있으면 true). 층 둘(보통·황금)이 같은 기하를 쓴다
export function setItemLook(pools, kind, lv) {
  const A = partyItemAssets();
  const look = lookOf(kind, lv);
  const key = JSON.stringify(look);
  if (A.looks[kind] === key) return false;
  A.looks[kind] = key;
  const geo = kind === 'kimbap' ? kimbapGeometry(look) : moduumGeometry(look);
  for (const k of [kind, `g${kind}`]) {
    const L = pools.layers[k];
    if (L) {
      const old = L.mesh.geometry;
      L.mesh.geometry = geo;
      if (L.line) L.line.geometry = geo;
      if (old !== A[kind].geo) old.dispose();
    }
  }
  return true;
}

// ───────────── 김밥 말이대(나무 받침 위 대나무 발과 밀대) ─────────────
export function makeRoller(w, d) {
  const root = new THREE.Group();
  const P = parts();
  P.add(box(w, 0.72, d, 0, 0.36, 0, 0.05), PAL.woodDark, top);
  P.add(box(w + 0.06, 0.08, d + 0.06, 0, 0.76, 0, 0.03), PAL.wood, top);
  // 대나무 발(초록 줄무늬)
  for (let i = 0; i < 9; i++) P.add(box(0.07, 0.03, d * 0.78, -w * 0.38 + i * (w * 0.76 / 8), 0.815, 0, 0.012), i % 2 ? '#8fc46a' : '#6ea24f', top);
  // 김 한 장과 밥(말기 전)
  P.add(box(w * 0.5, 0.012, d * 0.6, -w * 0.12, 0.84, 0, 0.004), '#1f2a22', top);
  P.add(box(w * 0.42, 0.02, d * 0.5, -w * 0.12, 0.85, 0, 0.006), '#fbf8f1', top);
  // 김밥 간판 띠(앞)
  P.add(box(w * 0.7, 0.18, 0.04, 0, 0.5, d / 2 + 0.02, 0.02), '#c8453a', top);
  const body = new THREE.Mesh(P.done(), vmat());
  body.castShadow = body.receiveShadow = true;
  root.add(body);
  // 밀대(누를 때 굴러간다)
  const pin = new THREE.Mesh(cyl(0.07, 0.07, d * 0.9, 0, 0, 0, 12), new THREE.MeshStandardMaterial({ color: '#e6c79a', roughness: 0.6 }));
  pin.rotation.x = Math.PI / 2;
  pin.position.set(w * 0.22, 0.92, 0);
  pin.castShadow = true;
  root.add(pin);
  return { root, pin };
}

// ───────────── 모둠 접시대(옻칠 상 위 큰 쟁반과 초밥 받침) ─────────────
export function makePlateTable(w, d) {
  const root = new THREE.Group();
  const P = parts();
  P.add(box(w, 0.74, d, 0, 0.37, 0, 0.05), '#6b2a2a', top);
  P.add(box(w + 0.08, 0.07, d + 0.08, 0, 0.775, 0, 0.03), '#2a2125', top);
  // 금 띠
  P.add(box(w + 0.1, 0.03, d + 0.1, 0, 0.74, 0, 0.012), '#e6b84a', top);
  // 쟁반(큰 접시 셋)
  for (const [x, z] of [[-w * 0.28, 0], [0.02, 0], [w * 0.3, 0]]) P.add(cyl(0.2, 0.18, 0.04, x, 0.83, z, 18), '#f4efe6', top);
  const body = new THREE.Mesh(P.done(), vmat({ roughness: 0.4 }));
  body.castShadow = body.receiveShadow = true;
  root.add(body);
  const anchor = new THREE.Group();
  anchor.position.y = 0.86;
  root.add(anchor);
  return { root, anchor };
}

// ───────────── 참치 어선(빨강·흰 배, 조타실, 깃대, 배 창고) ─────────────
export function makeTunaBoat() {
  const root = new THREE.Group();
  const P = parts();
  // 배 길이 방향은 x
  P.add(box(3.6, 0.5, 1.4, 0, 0.0, 0, 0.18), '#c8453a', (p, n) => 0.8 + 0.2 * Math.max(0, n.y));
  P.add(box(3.3, 0.18, 1.2, 0, 0.3, 0, 0.08), '#f4f1ea', top);
  P.add(box(0.9, 0.7, 0.9, 1.05, 0.72, 0, 0.08), '#f4f1ea', top);
  P.add(box(1.0, 0.1, 1.0, 1.05, 1.12, 0, 0.04), '#2d5a78', top);
  P.add(box(0.75, 0.2, 0.05, 1.05, 0.85, 0.46, 0.02), '#9fd2ee', top);
  // 배 창고(어두운 칸)
  P.add(box(1.4, 0.06, 0.9, -0.55, 0.4, 0, 0.03), '#3a2e2a', top);
  // 깃대
  P.add(cyl(0.03, 0.03, 1.5, -1.4, 1.1, 0, 6), PAL.woodDark, top);
  const body = new THREE.Mesh(P.done(), vmat({ roughness: 0.55 }));
  body.castShadow = true;
  root.add(body);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshStandardMaterial({ color: '#f6c344', side: THREE.DoubleSide, roughness: 0.7 }));
  flag.position.set(-1.15, 1.7, 0);
  root.add(flag);
  // 배 창고 안 참치(수만큼 보인다)
  const hold = new THREE.Group();
  hold.position.set(-0.55, 0.45, 0);
  root.add(hold);
  return { root, hold, flag };
}

// ───────────── 초밥 레일(기둥 위로 도는 벨트) ─────────────
// path: [[x, z], …], h: 벨트 높이, gap: 기둥 사이. 돌려주는 것: { root, at(s, out): 길이 s의 자리, len }
export function makeRail(path, h, gap = 1.9, { supports, shadow = true } = {}) {
  const root = new THREE.Group();
  const P = parts();
  const segs = [];
  let len = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i];
    const [bx, bz] = path[i + 1];
    const l = Math.hypot(bx - ax, bz - az);
    segs.push({ ax, az, bx, bz, l, s0: len });
    len += l;
    const yaw = Math.atan2(bx - ax, bz - az);
    const belt = box(0.44, 0.08, l + 0.4, 0, 0, 0, 0.03);
    belt.rotateY(yaw);
    belt.translate((ax + bx) / 2, h, (az + bz) / 2);
    P.add(belt, '#3d4a5c', top);
    for (const s of [-1, 1]) {
      const rim = box(0.05, 0.12, l + 0.4, s * 0.24, 0, 0, 0.02);
      rim.rotateY(yaw);
      rim.translate((ax + bx) / 2, h + 0.04, (az + bz) / 2);
      P.add(rim, '#e6b84a', top);
    }
    const n = supports ? -1 : Math.max(1, Math.round(l / gap));
    for (let k = 0; k <= n; k++) {
      if (i > 0 && k === 0) continue;
      const x = ax + ((bx - ax) * k) / n;
      const z = az + ((bz - az) * k) / n;
      P.add(cyl(0.06, 0.08, h, x, h / 2, z, 8), '#8a6a52', top);
    }
  }
  for (const [x, z] of supports || []) P.add(cyl(0.06, 0.08, h, x, h / 2, z, 8), '#8a6a52', top);
  const mesh = new THREE.Mesh(P.done(), vmat({ roughness: 0.5 }));
  mesh.castShadow = shadow;
  root.add(mesh);
  const at = (s, out) => {
    s = Math.max(0, Math.min(len, s));
    for (const g of segs) {
      if (s <= g.s0 + g.l + 1e-6) {
        const k = g.l > 0 ? (s - g.s0) / g.l : 0;
        return out.set(g.ax + (g.bx - g.ax) * k, h + 0.04 + HALF, g.az + (g.bz - g.az) * k);
      }
    }
    const g = segs[segs.length - 1];
    return out.set(g.bx, h + 0.04 + HALF, g.bz);
  };
  const offsetAt = (x, z) => {
    let best = Infinity;
    let s = 0;
    for (const g of segs) {
      const dx = g.bx - g.ax;
      const dz = g.bz - g.az;
      const k = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / (g.l * g.l)));
      const d = (x - g.ax - dx * k) ** 2 + (z - g.az - dz * k) ** 2;
      if (d < best) {
        best = d;
        s = g.s0 + g.l * k;
      }
    }
    return s;
  };
  return { root, at, len, offsetAt };
}

// ───────────── 면 간판(카메라를 보는 나무판, 글씨는 캔버스) ─────────────
function signTexture(text, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(6, 6, 500, 148, 34);
  g.fill();
  g.lineWidth = 10;
  g.strokeStyle = '#fff4dc';
  g.stroke();
  g.fillStyle = '#ffffff';
  g.font = '800 76px "Jua", "Pretendard", system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 84, 470);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function makeFaceSign(text, color = '#c8453a') {
  const root = new THREE.Group();
  const post = new THREE.Mesh(cyl(0.05, 0.06, 1.8, 0, 0.9, 0, 8), new THREE.MeshStandardMaterial({ color: PAL.woodDark, roughness: 0.8 }));
  post.castShadow = true;
  root.add(post);
  const mat = new THREE.MeshBasicMaterial({ map: signTexture(text, color), transparent: true, toneMapped: false });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.53), mat);
  board.position.y = 2.0;
  root.add(board);
  const sign = {
    root,
    text,
    color,
    set(t, col = sign.color) {
      if (t === sign.text && col === sign.color) return false;
      sign.text = t;
      sign.color = col;
      const old = mat.map;
      mat.map = signTexture(t, col);
      mat.needsUpdate = true;
      old.dispose();
      return true;
    },
    redraw() {
      const old = mat.map;
      mat.map = signTexture(sign.text, sign.color);
      mat.needsUpdate = true;
      old.dispose();
    },
  };
  return sign;
}

// ───────────── 귀빈석(섬 임금님이 앉는 붉은 의자와 깔개) ─────────────
export function makeVipSeat() {
  const root = new THREE.Group();
  const P = parts();
  P.add(box(1.6, 0.03, 1.2, 0, 0.015, 0, 0.01), '#b8323a', top);
  P.add(box(1.5, 0.02, 1.1, 0, 0.03, 0, 0.01), '#e6b84a', top);
  P.add(box(0.7, 0.42, 0.62, 0, 0.21, 0, 0.06), '#8b3fbf', top);
  P.add(box(0.74, 0.9, 0.12, 0, 0.75, 0.3, 0.05), '#8b3fbf', top);
  P.add(box(0.8, 0.08, 0.16, 0, 1.22, 0.3, 0.03), '#e6b84a', top);
  const body = new THREE.Mesh(P.done(), vmat({ roughness: 0.5 }));
  body.castShadow = body.receiveShadow = true;
  root.add(body);
  return root;
}

// ───────────── 고깔모자(파티 손님 머리 위, 인스턴스 한 묶음) ─────────────
export function makeHatLayer(cap) {
  const geo = new THREE.ConeGeometry(0.11, 0.3, 10);
  geo.translate(0, 0.15, 0);
  const cols = ['#ff5d8f', '#ffd84a', '#5fd1ff', '#7dff9a', '#c58ae6'];
  const P = parts();
  P.add(geo, '#ffffff');
  const g = P.done();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.5, vertexColors: true }), cap);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  const c = new THREE.Color();
  for (let i = 0; i < cap; i++) mesh.setColorAt(i, c.set(cols[i % cols.length]));
  return mesh;
}

// ───────────── 끝(왕의 파티) 꾸밈 ─────────────
// 1 등롱 줄: ㄷ 세 면 위(기둥 넷에 건 줄). runs: [[a, b], …]
export function makeLanternRuns(runs, h = 2.3) {
  const root = new THREE.Group();
  const P = parts();
  const lanterns = parts();
  for (const [[ax, az], [bx, bz]] of runs) {
    for (const [x, z] of [[ax, az], [bx, bz]]) P.add(cyl(0.05, 0.06, h + 0.2, x, (h + 0.2) / 2, z, 8), PAL.woodDark, top);
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(2, Math.round(len / 0.9));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const y = h - Math.sin(t * Math.PI) * 0.22;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      if (k < n) {
        const seg = box(0.02, 0.02, len / n, 0, 0, 0, 0.005);
        seg.rotateY(Math.atan2(bx - ax, bz - az));
        seg.translate(x + (bx - ax) / n / 2, y, z + (bz - az) / n / 2);
        P.add(seg, '#3b2b22');
      }
      if (k > 0 && k < n) lanterns.add(cyl(0.11, 0.11, 0.22, x, y - 0.16, z, 10), k % 2 ? '#e8574a' : '#f6c344');
    }
  }
  const wire = new THREE.Mesh(P.done(), vmat());
  wire.castShadow = true;
  root.add(wire);
  const lit = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ff9a4a', emissiveIntensity: 0.0, roughness: 0.4 });
  const lamps = new THREE.Mesh(lanterns.done(), lit);
  root.add(lamps);
  root.userData.lit = lit;
  return root;
}

// 2 왕관 깃발: 모서리 기둥 위 왕관과 보라 깃발(금 띠). 기둥·왕관·깃발을 정점 색 한 묶음으로(그리기 한 번)
export function makeCrownFlags(spots, h = 2.6) {
  const root = new THREE.Group();
  const P = parts();
  const gold = '#f2c14e';
  for (const [x, z] of spots) {
    P.add(cyl(0.05, 0.06, h, x, h / 2, z, 8), '#e6b84a', top);
    // 왕관: 낮은 고리 + 다섯 뾰족 끝
    const r = 0.22;
    const ch = r * 0.75;
    P.add(cyl(r, r * 0.92, ch, x, h + 0.05 + ch / 2, z, 12), gold, top);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.ConeGeometry(r * 0.26, ch * 1.15, 5);
      spike.translate(x + Math.cos(a) * r * 0.86, h + 0.05 + ch * 1.55, z + Math.sin(a) * r * 0.86);
      P.add(spike, gold, top);
    }
    // 깃발 천(기둥 동쪽으로, 면은 +z) + 금 띠
    P.add(flat(0.5, 0.7, 0.03, x + 0.3, h - 0.6, z), '#6b3fa0', top);
    P.add(flat(0.5, 0.08, 0.035, x + 0.3, h - 0.9, z), gold, top);
  }
  const m = new THREE.Mesh(P.done(), vmat({ roughness: 0.4, metalness: 0.2 }));
  m.castShadow = true;
  root.add(m);
  return root;
}

// 3 꽃가루 아치(ㄷ 입구에 선 풍선 아치). w: 너비(남북), 가운데 [x, z]
export function makeConfettiArch(w = 3.6, h = 2.7) {
  const root = new THREE.Group();
  const P = parts();
  const cols = ['#ff5d8f', '#ffd84a', '#5fd1ff', '#7dff9a', '#c58ae6', '#ffffff'];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI;
    const z = -Math.cos(a) * (w / 2);
    const y = Math.sin(a) * h;
    const b = new THREE.SphereGeometry(0.17, 10, 8);
    b.translate(0, y + 0.1, z);
    P.add(b, cols[i % cols.length]);
  }
  const arch = new THREE.Mesh(P.done(), vmat({ roughness: 0.35 }));
  arch.castShadow = true;
  root.add(arch);
  return root;
}

// 나무 디딤(북동 쪽문): from → to, 너비 w
export function makePlank(from, to, w) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const P = parts();
  const n = Math.max(3, Math.round(len / 0.32));
  for (let i = 0; i < n; i++) P.add(box(w, 0.05, len / n - 0.05, 0, 0.025, -len / 2 + (i + 0.5) * (len / n), 0.015), i % 2 ? PAL.wood : PAL.woodLight, top);
  const m = new THREE.Mesh(P.done(), vmat());
  m.receiveShadow = true;
  m.position.set((from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2);
  m.rotation.y = Math.atan2(to[0] - from[0], to[1] - from[1]);
  return m;
}

// 빈 창 깜빡이(창 앞 바닥 띠: 손님이 기다리는데 진열대가 비면 붉게 깜빡인다)
export function makeBlink(w, d) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: '#ff4a3a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  return m;
}

// 빈 창 띠 가운데의 바라는 물건 그림(띠의 자식, 띠 면 위 0.01). userData.draw(그림 이름)로 다시 그린다
export function makeWantIcon(size) {
  const [c, g] = makeCanvas(128, 128);
  const tex = canvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  m.position.z = 0.01;
  m.renderOrder = 3;
  m.visible = false;
  m.userData.draw = (name) => {
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(23,50,77,0.85)';
    g.beginPath();
    g.arc(64, 64, 60, 0, Math.PI * 2);
    g.fill();
    drawIcon(g, name, 64, 64, 96);
    tex.needsUpdate = true;
  };
  return m;
}

// 얼음길(왕의 길): 다리 얼음길과 같은 하늘빛 띠
export function makeIceRoad(r) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), new THREE.MeshStandardMaterial({ color: '#cfe9f6', roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.85, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set((r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2);
  m.receiveShadow = true;
  m.renderOrder = -1;
  return m;
}

// ───────────── 패드 아이콘(textures.js registerIcon: 가운데 0,0 · ±50 · 흰 선 9) ─────────────
function kimbapIcon(g) {
  for (const x of [-26, 0, 26]) {
    g.beginPath();
    g.arc(x, 4, 13, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.fillStyle = 'rgba(23,50,77,0.85)';
    g.beginPath();
    g.arc(x, 4, 5, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  g.fillRect(-42, 22, 84, 8);
}
function plateIcon(g) {
  g.beginPath();
  g.ellipse(0, 12, 44, 18, 0, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.fillStyle = 'rgba(23,50,77,0.85)';
  g.beginPath();
  g.arc(-14, 4, 11, 0, Math.PI * 2);
  g.fill();
  g.fillRect(4, -2, 26, 10);
  g.restore();
}
export const PARTY_ICONS = {
  partygate: (g, kit) => {
    // 고깔모자 + 벤치
    g.beginPath();
    g.moveTo(0, -40);
    g.lineTo(22, 10);
    g.lineTo(-22, 10);
    g.closePath();
    g.fill();
    g.fillRect(-40, 22, 80, 10);
    g.fillRect(-34, 30, 8, 14);
    g.fillRect(26, 30, 8, 14);
    if (kit && kit.dark) {
      g.fillStyle = kit.dark;
      g.beginPath();
      g.arc(0, -4, 5, 0, Math.PI * 2);
      g.fill();
    }
  },
  kimbap: kimbapIcon,
  moduum: plateIcon,
  // 모둠 접시대: 받침 위 모둠 접시
  platter: (g) => {
    plateIcon(g);
    g.fillRect(-44, 36, 88, 8);
  },
  trawler: (g, kit) => kit.drawIcon(g, 'ship', 0, 0, 100),
  ucounter: (g) => {
    g.lineWidth = 14;
    g.beginPath();
    g.moveTo(-34, -32);
    g.lineTo(30, -32);
    g.lineTo(30, 32);
    g.lineTo(-34, 32);
    g.stroke();
  },
  sushirail: (g, kit) => {
    kit.drawIcon(g, 'sushi', 0, -8, 70);
    g.fillRect(-44, 30, 88, 8);
  },
  partytime: (g) => {
    for (const [x, s] of [[-24, 0.8], [0, 1], [24, 0.8]]) {
      g.beginPath();
      g.moveTo(x, -34 * s);
      g.lineTo(x + 14 * s, 18);
      g.lineTo(x - 14 * s, 18);
      g.closePath();
      g.fill();
    }
    g.fillRect(-40, 26, 80, 8);
  },
  rollmaster: (g, kit) => {
    kimbapIcon(g);
    kit.badge(g, '★');
  },
  platmaster: (g, kit) => {
    plateIcon(g);
    kit.badge(g, '★');
  },
  kingparty: (g, kit) => {
    kit.drawIcon(g, 'festival', 0, 4, 90);
    kit.crownBadge(g);
  },
};

// 말풍선용 작은 그림(ui.js ICON): 참치김밥, 참치 모둠
export const PARTY_SVG = {
  kimbap:
    '<svg viewBox="0 0 30 20" width="28" height="19" aria-hidden="true"><rect x="1" y="13" width="28" height="5" rx="2" fill="#c99468"/><g><circle cx="7" cy="9" r="5.5" fill="#1f2a22"/><circle cx="7" cy="9" r="4.4" fill="#fbf8f1"/><circle cx="7" cy="9" r="1.8" fill="#e8818f"/><circle cx="15" cy="9" r="5.5" fill="#1f2a22"/><circle cx="15" cy="9" r="4.4" fill="#fbf8f1"/><circle cx="15" cy="9" r="1.8" fill="#e8818f"/><circle cx="23" cy="9" r="5.5" fill="#1f2a22"/><circle cx="23" cy="9" r="4.4" fill="#fbf8f1"/><circle cx="23" cy="9" r="1.8" fill="#e8818f"/></g></svg>',
  moduum:
    '<svg viewBox="0 0 30 20" width="28" height="19" aria-hidden="true"><ellipse cx="15" cy="12" rx="14" ry="7" fill="#2a2125" stroke="#c8453a" stroke-width="1.2"/><circle cx="9" cy="11" r="4" fill="#c47a49"/><rect x="14" y="7" width="7" height="4" rx="1.5" fill="#d8364a"/><rect x="19" y="11" width="7" height="4" rx="1.5" fill="#d8364a"/></svg>',
};
