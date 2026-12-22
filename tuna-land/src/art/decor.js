// 화면을 채우는 소품: 나무 상자, 생선 상자, 통, 랜턴 기둥, 밧줄 더미, 얼음 덩어리, 눈사람, 손님 길.
// 전부 정적이라 재질별로 한 덩어리씩 합쳐 그린다(그리기 몇 번).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DECK_Y } from '../config.js';
import { mergeStatic } from './merge.js';
import { tunaGeometry, tunaMaterials } from './tuna.js';
import { quiet } from '../fx.js';

// 손님 길: 다져진 눈. 가장자리는 자로 그은 듯한 직선이 아니라 눈 속으로 스며든다.
const ROAD_LEN = 40;
function roadTexture() {
  const W = 1024;
  const Hh = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Hh;
  const g = c.getContext('2d');
  const img = g.createImageData(W, Hh);
  const sm = (e0, e1, v) => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let py = 0; py < Hh; py++) {
    const v = (py + 0.5) / Hh;
    for (let px = 0; px < W; px++) {
      const x = ((px + 0.5) / W) * ROAD_LEN;
      const wob = 0.04 * Math.sin(x * 1.7 + Math.sin(x * 0.6) * 2) + 0.022 * Math.sin(x * 4.3 + 1);
      const e = Math.min(v - wob, 1 - v - wob * 0.7);
      const a = sm(0.02, 0.24, e) * sm(0.0, 1.4, x) * sm(ROAD_LEN, ROAD_LEN - 6, x);
      // 발자국으로 다져진 얼룩
      const n = 0.5 + 0.5 * Math.sin(x * 2.3 + v * 9) * Math.sin(x * 0.9 - v * 5);
      const i = (py * W + px) * 4;
      img.data[i] = 211 - n * 12;
      img.data[i + 1] = 222 - n * 10;
      img.data[i + 2] = 235 - n * 6;
      img.data[i + 3] = Math.round(255 * a);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const M = {};
function mats() {
  if (M.ready) return M;
  M.wood = new THREE.MeshStandardMaterial({ color: '#d3a077', roughness: 0.8 });
  M.woodLight = new THREE.MeshStandardMaterial({ color: '#e6c29c', roughness: 0.8 });
  M.woodDark = new THREE.MeshStandardMaterial({ color: '#96624a', roughness: 0.85 });
  M.iron = new THREE.MeshStandardMaterial({ color: '#4a5260', roughness: 0.45, metalness: 0.6 });
  M.ice = new THREE.MeshStandardMaterial({ color: '#d9f1fb', roughness: 0.12, metalness: 0.05 });
  M.rope = new THREE.MeshStandardMaterial({ color: '#e3d2ab', roughness: 0.95 });
  M.snow = new THREE.MeshStandardMaterial({ color: '#e6eaf1', roughness: 1 });
  M.glow = new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffb347', emissiveIntensity: 1.4, roughness: 0.4 });
  M.red = new THREE.MeshStandardMaterial({ color: '#cf5a4e', roughness: 0.7 });
  M.carrot = new THREE.MeshStandardMaterial({ color: '#e08a48', roughness: 0.6 });
  M.coal = new THREE.MeshStandardMaterial({ color: '#2b2b33', roughness: 0.6 });
  M.road = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 1, transparent: true, depthWrite: false });
  M.lane = new THREE.MeshStandardMaterial({ color: '#f4f6fa', roughness: 0.8 });
  const t = tunaMaterials();
  M.tuna = new THREE.MeshStandardMaterial({ map: t.map, roughness: 0.28, metalness: 0.4 });
  M.ready = true;
  return M;
}

const box = (w, h, d, r, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), m);

// 나무 상자: 판자 몸통 + 진한 모서리 띠
export function crate(w = 0.9, h = 0.72, d = 0.72) {
  const m = mats();
  const g = new THREE.Group();
  const body = box(w, h, d, 0.04, m.wood);
  body.position.y = h / 2;
  g.add(body);
  for (const y of [h * 0.33, h * 0.66]) {
    const seam = box(w + 0.012, 0.025, d + 0.012, 0.01, m.woodDark);
    seam.position.y = y;
    g.add(seam);
  }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const p = box(0.08, h + 0.02, 0.08, 0.02, m.woodDark);
    p.position.set((x * (w - 0.06)) / 2, h / 2, (z * (d - 0.06)) / 2);
    g.add(p);
  }
  const lid = box(w + 0.04, 0.06, d + 0.04, 0.025, m.woodLight);
  lid.position.y = h + 0.02;
  g.add(lid);
  return g;
}

// 생선 상자: 뚜껑 없는 상자에 얼음과 참치 두세 마리
function fishCrate(n = 2, seed = 1) {
  const m = mats();
  const g = new THREE.Group();
  const w = 1.25;
  const d = 0.85;
  const h = 0.42;
  const base = box(w, 0.08, d, 0.03, m.woodDark);
  base.position.y = 0.04;
  g.add(base);
  for (const [sx, sz, ww, dd] of [[0, d / 2, w, 0.07], [0, -d / 2, w, 0.07], [w / 2, 0, 0.07, d], [-w / 2, 0, 0.07, d]]) {
    const side = box(ww, h, dd, 0.025, m.wood);
    side.position.set(sx, h / 2, sz);
    g.add(side);
  }
  const ice = box(w - 0.12, 0.08, d - 0.12, 0.03, m.ice);
  ice.position.y = h * 0.62;
  g.add(ice);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const geo = tunaGeometry(0.6);
  for (let i = 0; i < n; i++) {
    const f = new THREE.Mesh(geo, m.tuna);
    f.scale.setScalar(1.05);
    f.rotation.set(0, Math.PI / 2 + (r() - 0.5) * 0.3, Math.PI / 2 * (i % 2 ? 1 : -1) * 0.92);
    f.position.set((r() - 0.5) * 0.15, h * 0.75 + i * 0.1, -0.2 + i * 0.22);
    g.add(f);
  }
  return g;
}

export function barrel() {
  const m = mats();
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new THREE.Vector2(0.3 + Math.sin(t * Math.PI) * 0.06, t * 0.9));
  }
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), m.wood);
  g.add(body);
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.3, 18), m.woodLight);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.9;
  g.add(top);
  for (const y of [0.16, 0.74]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.022, 6, 22), m.iron);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
  }
  return g;
}

function lanternPost() {
  const m = mats();
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 8), m.woodDark);
  post.position.y = 1.15;
  g.add(post);
  const arm = box(0.5, 0.07, 0.07, 0.02, m.woodDark);
  arm.position.set(0.2, 2.15, 0);
  g.add(arm);
  const lamp = box(0.22, 0.3, 0.22, 0.04, m.glow);
  lamp.position.set(0.38, 1.92, 0);
  g.add(lamp);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 4), m.iron);
  cap.rotation.y = Math.PI / 4;
  cap.position.set(0.38, 2.12, 0);
  g.add(cap);
  return g;
}

function ropeCoil() {
  const m = mats();
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.3 - i * 0.04, 0.055, 8, 22), m.rope);
    t.rotation.x = Math.PI / 2;
    t.position.y = 0.055 + i * 0.1;
    g.add(t);
  }
  return g;
}

export function iceBlock(s = 1) {
  const m = mats();
  const b = box(0.7 * s, 0.55 * s, 0.6 * s, 0.08 * s, m.ice);
  b.position.y = 0.27 * s;
  const g = new THREE.Group();
  g.add(b);
  return g;
}

function snowman() {
  const m = mats();
  const g = new THREE.Group();
  for (const [r, y] of [[0.48, 0.42], [0.36, 1.05], [0.27, 1.55]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), m.snow);
    b.position.y = y;
    g.add(b);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 8), m.carrot);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.56, 0.36);
  g.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), m.coal);
    eye.position.set(s * 0.1, 1.64, 0.24);
    g.add(eye);
  }
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 20), m.red);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.32;
  g.add(scarf);
  return g;
}

// 소품 배치표: [종류, x, z, 회전, 장애물 반지름]
const LAYOUT = [
  // 1번 라인 북서쪽 구석: 상자 더미. 'nw': 대관식 때 치운다(그 자리에 4단계 문 패드 '출항'이 뜬다)
  ['crate', -9.2, -7.15, 0.1, 0.55, 'nw'],
  ['crate', -8.35, -7.3, -0.2, 0.55, 'nw'],
  ['crateTop', -9.0, -7.2, 0.25, 0, 'nw'],
  ['barrel', -9.35, -6.25, 0, 0.4, 'nw'],
  // 서쪽 울타리 안쪽: 생선 상자, 통, 밧줄. 'w': 3단계 참치 왕국을 열 때 치운다(그 자리가 섬으로 가는 다리 어귀다)
  ['fishCrate', -9.1, -3.9, Math.PI / 2, 0.7],
  ['barrel', -9.35, -2.7, 0, 0.4, 'w'],
  ['barrel', -8.75, -2.45, 0, 0.4, 'w'],
  ['fishCrate', -9.1, -0.8, Math.PI / 2 + 0.1, 0.7, 'w'],
  ['rope', -9.35, 0.35, 0, 0.35],
  // 작살 발판 옆 동쪽 구석. 'ne': 축제 때 치운다(그 자리가 부두 어귀로 가는 길이다). 순번(씨앗)은 그대로 둔다
  ['fishCrate', 3.05, -5.65, Math.PI / 2, 0.7, 'ne'],
  // 밧줄 더미는 작살 발판 남쪽 길(→ 1번 판매대·돈·주문 칸)과 1번 더미 북동쪽 모서리 길(→ 그물 발판)을 비켜 북서쪽에:
  // 두 길의 폭 1.48·1.50을 확보한다. 동쪽 끝은 로봇팔 자리 패드 가장자리에 닿는다.
  ['rope', 0.55, -5.25, 0, 0.35],
  // 판매대 남쪽 끝은 비워 둔다(주문 썰매 패드, 산 뒤에는 싣는 칸 x 2.3~3.3, z 0.95~2.55)
  // 랜턴 기둥(본 캠프 네 모서리). 남쪽 마당을 넓힌 뒤에도 그 자리에 서서 두 마당의 경계를 짚는다
  ['lantern', -9.75, -7.75, Math.PI / 4, 0.15],
  ['lantern', 3.75, -7.75, Math.PI * 0.75, 0.15],
  ['lantern', -9.75, 2.75, -Math.PI / 4, 0.15],
  ['lantern', 3.75, 2.75, -Math.PI * 0.75, 0.15],
  // 울타리 밖 남서쪽 눈밭(요리 마당 남쪽 울타리 z 14.5에서 3 넘게 떨어뜨린다: 바로 뒤에 서면 화면에서 마당 남쪽 끝을 가린다)
  // 남쪽 배경 전나무 사이(카메라 쪽 앞을 나무가 가리지 않는 자리)
  // 'park': 4단계 공원 터를 고를 때 치운다
  ['snowman', -7.5, 18.0, -0.3, 0, 'park'],
];

// 부두 시장이 열린 뒤 보이는 소품: 북동쪽 구석(초밥 재료 칸 북쪽)의 상자·통, 시장 모서리 랜턴.
// 남서쪽 막다른 구석에는 생선 노점이 선다(market.js)
const MARKET_PROPS = [
  ['barrel', 29.45, -7.55, 0, 0.4],
  ['crate', 28.75, -7.62, -0.1, 0.55],
  ['lantern', 29.75, -2.15, -Math.PI * 0.75, 0.15],
  ['lantern', 12.25, -2.15, -Math.PI / 4, 0.15],
];

// 남쪽 마당이 열린 뒤 보이는 소품
const YARD = [
  ['barrel', 3.45, 4.25, 0, 0.4],
  ['rope', -9.4, 6.75, 0, 0.35],
  ['lantern', -9.75, 9.75, -Math.PI / 4, 0.15],
  ['lantern', 3.75, 9.75, -Math.PI * 0.75, 0.15],
];

// 요리 마당이 열린 뒤 보이는 소품: 새 남쪽 울타리 모서리의 랜턴 둘
const YARD2 = [
  ['lantern', -9.75, 14.25, -Math.PI / 4, 0.15],
  ['lantern', 3.75, 14.25, -Math.PI * 0.75, 0.15],
];

function make(kind, seed) {
  switch (kind) {
    case 'crate':
    case 'crateOut':
      return crate();
    case 'crateTop': {
      const c = crate(0.7, 0.55, 0.6);
      c.position.y = 0.74;
      const g = new THREE.Group();
      g.add(c);
      return g;
    }
    case 'fishCrate':
      return fishCrate(2 + (seed % 2), seed + 3);
    case 'barrel':
      return barrel();
    case 'rope':
      return ropeCoil();
    case 'ice':
      return iceBlock(1 + (seed % 3) * 0.15);
    case 'lantern':
      return lanternPost();
    case 'snowman':
      return snowman();
    default:
      return new THREE.Group();
  }
}

// pick(줄): 이 줄을 세울지(없으면 다). 순번은 목록 전체의 순번 그대로라 골라 세워도 모양(씨앗)이 같다
// game을 주면 등불 기둥의 불을 분위기(render/mood.js)에 등록한다: 노을부터 둘레를 비춘다
function build(list, obstacles, pick = null, game = null) {
  const root = new THREE.Group();
  list.forEach((row, i) => {
    if (pick && !pick(row)) return;
    const [kind, x, z, ry, r] = row;
    const o = make(kind, i + 1);
    o.position.set(x, DECK_Y, z);
    o.rotation.y = ry;
    root.add(o);
    if (r) obstacles.push({ x, z, r });
    if (game && kind === 'lantern') game.mood.addLamp({ x: x + Math.cos(ry) * 0.38, y: DECK_Y + 1.92, z: z - Math.sin(ry) * 0.38, w: 1.1, r: 5.8 });
  });
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  mergeStatic(root, (o) => o.material === mats().glow);
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = o.material !== mats().glow;
      o.receiveShadow = true;
    }
  });
  return root;
}

// 손님이 오가는 동쪽 눈길 두 줄(판매대 앞, 발로 다져진 눈)
// 판매대 하나의 손님 길(판매대가 생길 때 같이 깐다)
// x0: 길이 시작하는 울타리 바깥(판매대·창구는 4.3, 2단계 초밥 바는 그 카운터 바깥)
export function addRoad(scene, t, { x0 = 4.3 } = {}) {
  const m = mats();
  // 손님이 여러 줄로 서면 바깥 줄까지 길로 덮는다
  const half = (((t.queue.lanes || 1) - 1) / 2) * (t.queue.laneGap || 0);
  const z0 = Math.min(t.queue.start[1] - half, t.approachZ, t.exit[0][1]) - 0.75;
  const z1 = Math.max(t.queue.start[1] + half, t.approachZ, t.exit[0][1]) + 0.75;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_LEN, z1 - z0 + 0.9), m.road);
  road.rotation.x = -Math.PI / 2;
  road.position.set(x0 + ROAD_LEN / 2, DECK_Y + 0.006, (z0 + z1) / 2);
  road.receiveShadow = true;
  road.renderOrder = -1;
  scene.add(road);
  return road;
}

export function buildDecor(game) {
  // 같은 씨앗의 1~3단계 판이 그대로이게 짓는 차례와 묶음을 지킨다. three 물체의 uuid는 Math.random을 쓰고
  // 장애물 차례는 미끄러지는 길을 정한다. 'w'(3단계 다리 어귀) 소품도 처음에는 바탕 묶음에 넣는다.
  const baseObs = [];
  let base = build(LAYOUT, baseObs, (row) => row[5] !== 'ne', game);
  game.scene.add(base);
  game.obstacles.push(...baseObs);
  // 축제 때 치우는 북동쪽 구석 소품(생선 상자): 따로 세우고 장애물도 따로 들고 있다
  const neObs = [];
  const ne = build(LAYOUT, neObs, (row) => row[5] === 'ne');
  game.scene.add(ne);
  game.obstacles.push(...neObs);
  let neGone = false;
  // 바탕 묶음에서 이미 뺀 표시. 바탕 묶음은 하나로 합쳐져 있어 몇 개만 뺄 수 없다: 그것을 뺀 바탕을 새로 짓고, 뺀 것은 따로 지어
  // 제자리에서 줄어들며 사라지게 한다. 게임 난수 차례를 지키도록 새 묶음은 quiet 안에서 짓는다.
  const goneTags = new Set(['ne']);
  const strip = (tag, animate) => {
    if (goneTags.has(tag)) return;
    goneTags.add(tag);
    const rows = LAYOUT.filter((row) => row[5] === tag);
    const obs = baseObs.filter((o) => rows.some((row) => row[1] === o.x && row[2] === o.z));
    if (obs.length) game.obstacles = game.obstacles.filter((o) => !obs.includes(o));
    const fresh = quiet(() => build(LAYOUT, [], (row) => !goneTags.has(row[5])));
    game.scene.add(fresh);
    base.removeFromParent();
    base = fresh;
    if (!animate) return;
    // 뺀 것들의 가운데를 축으로 줄인다(묶음 원점이 월드 원점이라 그대로 줄이면 캠프 가운데로 끌려간다)
    const cx = rows.reduce((a, row) => a + row[1], 0) / rows.length;
    const cz = rows.reduce((a, row) => a + row[2], 0) / rows.length;
    const gone = quiet(() => {
      const g = build(LAYOUT, [], (row) => row[5] === tag);
      const pivot = new THREE.Group();
      pivot.position.set(cx, 0, cz);
      g.position.set(-cx, 0, -cz);
      pivot.add(g);
      return pivot;
    });
    game.scene.add(gone);
    game.tweens.animate(0.35, (k) => gone.scale.setScalar(Math.max(0.01, 1 - k)), { onDone: () => gone.removeFromParent() });
  };
  return {
    get base() {
      return base;
    },
    removeNE(animate) {
      if (neGone) return;
      neGone = true;
      game.obstacles = game.obstacles.filter((o) => !neObs.includes(o));
      if (!animate) {
        ne.removeFromParent();
        return;
      }
      game.tweens.animate(0.35, (k) => ne.scale.setScalar(Math.max(0.01, 1 - k)), { onDone: () => ne.removeFromParent() });
    },
    // 3단계: 서쪽 다리 어귀의 통 둘과 생선 상자
    removeW(animate) {
      strip('w', animate);
    },
    // 대관식: 북서쪽 구석의 상자 더미와 통(출항 패드 자리)
    removeNW(animate) {
      strip('nw', animate);
    },
    // 4단계: 공원 터의 눈사람
    removePark(animate) {
      strip('park', animate);
    },
    // 남쪽 마당이 열릴 때 소품을 붙인다
    addYard(animate) {
      const y = build(YARD, game.obstacles, null, game);
      game.scene.add(y);
      if (animate) game.popIn(y, 0.6);
      return y;
    },
    // 부두 시장이 열릴 때 구석에 상자·통·랜턴을 둔다
    addMarket(animate) {
      const y = build(MARKET_PROPS, game.obstacles, null, game);
      game.scene.add(y);
      if (animate) game.popIn(y, 0.6);
      return y;
    },
    // 요리 마당이 열릴 때 새 울타리 모서리에 랜턴을 세운다
    addYard2(animate) {
      const y = build(YARD2, game.obstacles, null, game);
      game.scene.add(y);
      if (animate) game.popIn(y, 0.6);
      return y;
    },
  };
}
