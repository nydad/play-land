// 2단계 항구의 그림: 나무 부두(돌 끝단·계선주·방현재·말뚝·밧줄 난간), 수출선(배 밑·뱃전·선실·굴뚝), 포장대(파란 기계·쟁반·선반),
// 항구 크레인(노란 기둥·도는 팔·줄·갈고리), 등대, 상자(아이템 층으로 그리는 납작한 생선 상자).
// 바닥 높이(DECK_Y)는 부르는 쪽이 root를 놓을 때 정한다. 여기서는 바닥 = y 0이다(부두만 월드 좌표로 짓는다). 배는 물 높이 = y 0.
// 정적인 부품은 재질별로 합친다(mergeStatic). 재질은 부품끼리 나눠 쓴다(폰에서 그리기 횟수·셰이더 수를 늘리지 않게)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DECK_Y } from '../config.js';
import { PAL } from './palette.js';
import { STEAK_H } from './items.js';
import { FONT, makeCanvas, canvasTexture, roundRect } from '../textures.js';
import { mergeStatic } from './merge.js';
import { instancedDepth } from '../fx.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();
const _c = new THREE.Color();

// 재질은 처음 부를 때 한 번 만들어 모든 항구 부품이 같이 쓴다
const MAT = {};
function mats() {
  if (MAT.ready) return MAT;
  const std = (color, rough = 0.75, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  MAT.wood = std(PAL.wood, 0.8);
  MAT.woodDark = std(PAL.woodDark, 0.85);
  MAT.plank = std('#ffffff', 0.82);
  MAT.stone = std('#ffffff', 0.9);
  MAT.bollard = std(PAL.bollard, 0.45, 0.5);
  MAT.tyre = std(PAL.tyre, 0.95);
  MAT.rope = std(PAL.rope, 0.9);
  MAT.hullRed = std(PAL.hullRed, 0.6);
  MAT.hullNavy = std(PAL.hullNavy, 0.55);
  MAT.white = std(PAL.cabin, 0.6);
  MAT.deck = std('#c9b79c', 0.85);
  MAT.dark = std('#24324a', 0.5);
  MAT.crane = std(PAL.craneYellow, 0.55, 0.1);
  MAT.craneDark = std(PAL.craneDark, 0.6, 0.1);
  MAT.steel = std(PAL.steel, 0.4, 0.6);
  MAT.steelDark = std(PAL.steelDark, 0.45, 0.5);
  MAT.blue = std(PAL.packerBlue, 0.55, 0.05);
  MAT.blueDark = std(PAL.packerBlueDark, 0.6, 0.05);
  MAT.glass = std('#ffe9a8', 0.3, 0, { emissive: '#ffcf5a', emissiveIntensity: 1.25 });
  MAT.lampOn = std('#ffd36b', 0.4, 0, { emissive: '#ffb347', emissiveIntensity: 1.1 });
  MAT.ready = true;
  return MAT;
}

const cast = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};
const rbox = (w, h, d, r, mat) => cast(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, r), mat));
const cyl = (r0, r1, h, seg, mat) => cast(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat));

// ───────────── 상자(아이템) ─────────────
// 두께는 스테이크와 같다(STEAK_H): 품·썰매·일꾼의 탑 배치를 그대로 쓴다. 납작한 송판 생선 상자, 뚜껑 가운데 파란 참치 딱지.
// 황금 상자(스테이크 6장 중 셋 이상이 황금)는 금빛 송판에 붉은 딱지
const CRATE_W = 0.82;
const CRATE_D = 0.6;
export const CRATE_H = STEAK_H;
const TOP = 0.8;

function crateTexture(gold) {
  const W = 256;
  const [c, g] = makeCanvas(W, W);
  const top = W * TOP;
  const wood = gold ? '#f3c14e' : PAL.crateWood;
  const seam = gold ? '#b98320' : PAL.crateWoodDark;
  g.fillStyle = wood;
  g.fillRect(0, 0, top, W);
  // 송판 셋(가로로 길게), 판 사이 줄눈과 나뭇결
  for (let i = 0; i < 3; i++) {
    const y = (i * W) / 3;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(120,70,30,0.06)';
    g.fillRect(0, y, top, W / 3);
    g.fillStyle = seam;
    g.fillRect(0, y, top, 5);
    g.strokeStyle = 'rgba(120,70,30,0.18)';
    g.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(6, y + 16 + k * 22);
      g.bezierCurveTo(top * 0.3, y + 10 + k * 22, top * 0.6, y + 26 + k * 22, top - 6, y + 14 + k * 22);
      g.stroke();
    }
  }
  g.fillStyle = seam;
  g.fillRect(0, 0, 8, W);
  g.fillRect(top - 8, 0, 8, W);
  g.fillRect(0, W - 6, top, 6);
  // 못 자국
  g.fillStyle = 'rgba(60,40,30,0.55)';
  for (const y of [W / 6, W / 2, (W * 5) / 6]) for (const x of [16, top - 16]) {
    g.beginPath();
    g.arc(x, y, 3.2, 0, 7);
    g.fill();
  }
  // 가운데 딱지: 둥근 네모에 흰 참치 한 마리
  const lw = 96;
  const lh = 64;
  g.fillStyle = gold ? '#c8463c' : '#2f6fa8';
  roundRect(g, top / 2 - lw / 2, W / 2 - lh / 2, lw, lh, 14);
  g.fill();
  g.strokeStyle = '#fff8ea';
  g.lineWidth = 4;
  roundRect(g, top / 2 - lw / 2 + 5, W / 2 - lh / 2 + 5, lw - 10, lh - 10, 10);
  g.stroke();
  g.fillStyle = '#fff8ea';
  g.beginPath();
  g.ellipse(top / 2 - 6, W / 2, 26, 12, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.moveTo(top / 2 + 16, W / 2);
  g.lineTo(top / 2 + 34, W / 2 - 13);
  g.lineTo(top / 2 + 34, W / 2 + 13);
  g.closePath();
  g.fill();
  g.fillStyle = gold ? '#c8463c' : '#2f6fa8';
  g.beginPath();
  g.arc(top / 2 - 22, W / 2 - 3, 3, 0, 7);
  g.fill();
  // 옆면 견본(오른쪽 20%): 위는 뚜껑 띠, 아래는 옆 송판
  g.fillStyle = seam;
  g.fillRect(top, 0, W - top, W);
  g.fillStyle = wood;
  g.fillRect(top, W * 0.22, W - top, W * 0.7);
  g.fillStyle = 'rgba(120,70,30,0.25)';
  g.fillRect(top, W * 0.55, W - top, 4);
  return canvasTexture(c);
}

function crateGeometry() {
  const geo = new RoundedBoxGeometry(CRATE_W, CRATE_H, CRATE_D, 1, 0.03).toNonIndexed();
  for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 3) {
    let ny = 0;
    for (let j = i; j < i + 3; j++) ny += nrm.getY(j);
    const top = ny / 3 > 0.55;
    for (let j = i; j < i + 3; j++) {
      if (top) {
        uv[j * 2] = Math.min(TOP - 0.004, Math.max(0.002, (pos.getX(j) / CRATE_W + 0.5) * TOP));
        uv[j * 2 + 1] = Math.min(0.998, Math.max(0.002, 0.5 - pos.getZ(j) / CRATE_D));
      } else {
        uv[j * 2] = TOP + (1 - TOP) / 2;
        // 옆면 위쪽이 견본 위쪽(뚜껑 띠). 캔버스 텍스처는 위아래가 뒤집혀 올라가서 v 1이 캔버스 맨 위다
        uv[j * 2 + 1] = Math.min(0.99, Math.max(0.01, (pos.getY(j) + CRATE_H / 2) / CRATE_H));
      }
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeBoundingSphere();
  return geo;
}

let CRATE = null;
export function crateAssets() {
  if (CRATE) return CRATE;
  CRATE = {
    geo: crateGeometry(),
    mat: new THREE.MeshStandardMaterial({ map: crateTexture(false), roughness: 0.75 }),
    goldMat: new THREE.MeshStandardMaterial({ map: crateTexture(true), roughness: 0.4, metalness: 0.2, emissive: '#5a3a00', emissiveIntensity: 0.25 }),
  };
  return CRATE;
}

// ───────────── 부두 ─────────────
// rect는 걸을 수 있는 바닥 그대로(월드 좌표). 남쪽 끝(z1)은 시장 바닥에 붙는다. 북쪽 끝은 배가 대는 자리라 돌 끝단·계선주·방현재,
// 서·동쪽 끝은 낮은 밧줄 난간(45°로 내려다봐도 부두 칸을 가리지 않는 키). 물속 말뚝이 북·서·동쪽 가장자리를 받친다.
// eastTo: 동쪽 난간이 북쪽으로 어디까지 오는지, bollardTo: 계선주가 동쪽으로 어디까지 서는지(그 너머 북동쪽 모서리에는 등대가 선다).
// 계선주 자리를 userData.bollards로 돌려준다
export function makeQuay({ x0, x1, z0, z1 }, { eastTo = z0, bollardTo = x1 - 0.9, seed = 5 } = {}) {
  const M = mats();
  const g = new THREE.Group();
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // 판자: 남북으로 길게, 동서로 나란히(북쪽 끝은 돌 끝단 밑으로 조금 들어간다)
  const pitch = 0.36;
  const n = Math.max(1, Math.round((x1 - x0) / pitch));
  const depth = z1 - z0 + 0.1;
  const planks = new THREE.InstancedMesh(new RoundedBoxGeometry((x1 - x0) / n - 0.035, 0.08, depth, 1, 0.025), M.plank, n);
  const tones = ['#b98b60', '#ad7f56', '#c39467', '#a77750'];
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * ((x1 - x0) / n);
    _q.setFromEuler(_e.set((rnd() - 0.5) * 0.008, (rnd() - 0.5) * 0.01, (rnd() - 0.5) * 0.008));
    // 윗면이 DECK_Y + 0.01: 바닥 패드(+0.025)와 칸 그림(+0.018)이 판자 위로 보인다
    _m.compose(_t.set(x, DECK_Y - 0.03 + (rnd() - 0.5) * 0.004, z0 + depth / 2 - 0.1 + (rnd() - 0.5) * 0.04), _q, _s.set(1, 1, 1));
    planks.setMatrixAt(i, _m);
    planks.setColorAt(i, _c.set(tones[Math.floor(rnd() * tones.length)]));
  }
  planks.instanceMatrix.needsUpdate = true;
  planks.instanceColor.needsUpdate = true;
  planks.receiveShadow = true;
  g.add(planks);
  // 북쪽 돌 끝단: 회색 돌덩이 줄(살짝 높아 배 대는 끝이 읽힌다)
  const sl = 0.8;
  const sn = Math.round((x1 - x0) / sl);
  const stones = new THREE.InstancedMesh(new RoundedBoxGeometry((x1 - x0) / sn - 0.04, 0.26, 0.34, 1, 0.04), M.stone, sn);
  const stoneTones = [PAL.quayStone, '#b4bac6', '#9ea6b4'];
  for (let i = 0; i < sn; i++) {
    _q.identity();
    _m.compose(_t.set(x0 + (i + 0.5) * ((x1 - x0) / sn), DECK_Y - 0.08, z0 - 0.09 + (rnd() - 0.5) * 0.02), _q, _s.set(1, 1, 1));
    stones.setMatrixAt(i, _m);
    stones.setColorAt(i, _c.set(stoneTones[i % 3]));
  }
  stones.instanceMatrix.needsUpdate = true;
  stones.instanceColor.needsUpdate = true;
  stones.castShadow = true;
  stones.receiveShadow = true;
  // 그림자 패스에서 보통 메시와 깊이 재질을 같이 쓰지 않게(fx.js instancedDepth)
  stones.customDepthMaterial = instancedDepth();
  g.add(stones);
  // 판자 밑 가로대 둘
  for (const z of [z0 + 0.3, z1 - 0.3]) {
    const b = rbox(x1 - x0, 0.12, 0.18, 0.03, M.woodDark);
    b.castShadow = false;
    b.position.set((x0 + x1) / 2, DECK_Y - 0.1, z);
    g.add(b);
  }
  // 물속 말뚝: 북쪽은 1.6마다, 서·동쪽은 1.4마다
  const pile = new THREE.CylinderGeometry(0.12, 0.14, 2.4, 8);
  const pileAt = (x, z) => {
    const p = cast(new THREE.Mesh(pile, M.woodDark));
    p.position.set(x, DECK_Y - 1.28, z);
    g.add(p);
  };
  const np = Math.max(1, Math.round((x1 - x0) / 1.6));
  for (let i = 0; i <= np; i++) pileAt(x0 + 0.12 + (i * (x1 - x0 - 0.24)) / np, z0 - 0.2);
  const nz = Math.max(1, Math.round((z1 - z0) / 1.4));
  for (let i = 1; i < nz; i++) {
    const z = z0 - 0.2 + (i * (z1 - z0)) / nz;
    pileAt(x0 - 0.08, z);
    pileAt(x1 + 0.08, z);
  }
  // 계선주(쇠 기둥 + 둥근 머리)와 그 사이 방현재(검은 타이어, 북쪽 벽에 매달림)
  const bollards = [];
  const nb = 5;
  const bBase = new THREE.CylinderGeometry(0.12, 0.15, 0.3, 10);
  const bHead = new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const tyreGeo = new THREE.TorusGeometry(0.2, 0.075, 8, 14);
  const bStep = (bollardTo - x0 - 0.9) / (nb - 1);
  for (let i = 0; i < nb; i++) {
    const x = x0 + 0.9 + i * bStep;
    const z = z0 + 0.12;
    const b = cast(new THREE.Mesh(bBase, M.bollard));
    b.position.set(x, DECK_Y + 0.15, z);
    g.add(b);
    const h = cast(new THREE.Mesh(bHead, M.bollard));
    h.position.set(x, DECK_Y + 0.28, z);
    h.scale.y = 0.7;
    g.add(h);
    bollards.push([x, z]);
    if (i < nb - 1) {
      const tx = x + bStep / 2;
      const t = cast(new THREE.Mesh(tyreGeo, M.tyre));
      t.position.set(tx, DECK_Y - 0.28, z0 - 0.3);
      g.add(t);
    }
  }
  // 서·동쪽 밧줄 난간(낮은 말뚝 + 두 줄)
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.95, 8);
  const capGeo = new THREE.SphereGeometry(0.075, 8, 6);
  const ropeGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 5);
  const rail = (x, za, zb) => {
    const m = Math.max(1, Math.round(Math.abs(zb - za) / 1.4));
    const zs = [];
    for (let i = 0; i <= m; i++) zs.push(za + ((zb - za) * i) / m);
    for (const z of zs) {
      const p = cast(new THREE.Mesh(postGeo, M.woodDark));
      p.position.set(x, DECK_Y + 0.27, z);
      g.add(p);
      const c = new THREE.Mesh(capGeo, M.woodDark);
      c.position.set(x, DECK_Y + 0.76, z);
      g.add(c);
    }
    for (const y of [0.4, 0.64]) {
      for (let i = 0; i < zs.length - 1; i++) {
        const r = new THREE.Mesh(ropeGeo, M.rope);
        r.scale.y = Math.abs(zs[i + 1] - zs[i]);
        r.rotation.x = Math.PI / 2;
        r.position.set(x, DECK_Y + y - 0.025, (zs[i] + zs[i + 1]) / 2);
        g.add(r);
      }
    }
  };
  rail(x0 + 0.08, z1 - 0.15, z0 + 0.25);
  rail(x1 - 0.08, z1 - 0.15, eastTo);
  mergeStatic(g);
  g.userData.bollards = bollards;
  return g;
}

// ───────────── 포장대 ─────────────
// 파란 기계(위에 깔때기와 누르개), 남쪽에 스테이크 쟁반, 동쪽에 상자 선반. root는 본체 가운데 바닥(HARBOR.packer.pos).
// 로컬 좌표: 기계 x -1.2~0.35 · z -0.85~0.15, 쟁반 z 0.2~0.85(남쪽), 선반 x 0.5~1.25(동쪽). 막는 자리는 HARBOR.packer.body
export function makePacker() {
  const M = mats();
  const root = new THREE.Group();
  const cx = -0.425;
  const cz = -0.35;
  // 받침과 본체
  const plinth = rbox(1.65, 0.12, 1.1, 0.04, M.blueDark);
  plinth.position.set(cx, 0.06, cz);
  root.add(plinth);
  const body = rbox(1.55, 0.88, 1.0, 0.08, M.blue);
  body.position.set(cx, 0.56, cz);
  root.add(body);
  // 앞(남쪽) 띠와 손잡이 판, 옆 점검 문
  const band = rbox(1.57, 0.12, 1.02, 0.03, M.blueDark);
  band.position.set(cx, 0.86, cz);
  root.add(band);
  for (const x of [-0.95, 0.1]) {
    const door = rbox(0.42, 0.42, 0.04, 0.02, M.blueDark);
    door.position.set(x, 0.45, cz + 0.51);
    root.add(door);
  }
  // 깔때기(서쪽 위): 스테이크가 이리로 들어간다(윗면 가운데 어두운 구멍)
  const funnel = cyl(0.38, 0.18, 0.4, 12, M.steel);
  funnel.position.set(-0.75, 1.2, cz);
  root.add(funnel);
  const rim = cast(new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 6, 16), M.steelDark));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-0.75, 1.4, cz);
  root.add(rim);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), M.dark);
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(-0.75, 1.405, cz);
  root.add(hole);
  const hopper = new THREE.Group();
  hopper.position.set(-0.75, 1.15, cz);
  root.add(hopper);
  // 누르개(동쪽 위): 상자를 쌀 때 오르내린다
  const pressBase = rbox(0.5, 0.1, 0.6, 0.03, M.steelDark);
  pressBase.position.set(0.0, 1.05, cz);
  root.add(pressBase);
  for (const z of [cz - 0.24, cz + 0.24]) {
    const rod = cyl(0.025, 0.025, 0.7, 6, M.steel);
    rod.position.set(0.0, 1.4, z);
    root.add(rod);
  }
  const press = new THREE.Group();
  press.userData.dynamic = true;
  press.position.set(0.0, 1.55, cz);
  const head = rbox(0.44, 0.16, 0.56, 0.04, M.crane);
  press.add(head);
  root.add(press);
  // 신호등(일할 때 초록): 재질을 따로 둔다(색을 바꾼다)
  const lampMat = new THREE.MeshStandardMaterial({ color: '#8fd16a', emissive: '#4fbf3a', emissiveIntensity: 0.2, roughness: 0.4 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lampMat);
  lamp.position.set(-1.1, 1.06, cz + 0.4);
  root.add(lamp);
  // 남쪽 쟁반: 다리 넷 + 테두리 있는 나무 판
  const trayW = 1.55;
  const trayD = 0.62;
  const tz = 0.52;
  const top = rbox(trayW, 0.06, trayD, 0.02, M.wood);
  top.position.set(cx, 0.55, tz);
  root.add(top);
  for (const [x, z, w, d] of [[cx, tz + trayD / 2, trayW, 0.04], [cx - trayW / 2, tz, 0.04, trayD], [cx + trayW / 2, tz, 0.04, trayD]]) {
    const r = rbox(w, 0.12, d, 0.012, M.woodDark);
    r.position.set(x, 0.6, z);
    root.add(r);
  }
  for (const x of [cx - trayW / 2 + 0.08, cx + trayW / 2 - 0.08]) {
    const leg = cyl(0.04, 0.04, 0.52, 6, M.woodDark);
    leg.position.set(x, 0.26, tz + trayD / 2 - 0.08);
    root.add(leg);
  }
  const tray = new THREE.Group();
  tray.position.set(cx, 0.58 + STEAK_H / 2, tz - 0.02);
  root.add(tray);
  // 동쪽 선반: 다리 넷, 송판 받침 둘, 뒤(동쪽) 난간. 상자는 두 줄로 네 층까지
  const sx = 0.875;
  const sd = 1.66;
  for (const x of [sx - 0.33, sx + 0.33]) for (const z of [-sd / 2 + 0.06, sd / 2 - 0.06]) {
    const leg = cyl(0.035, 0.035, 0.36, 6, M.woodDark);
    leg.position.set(x, 0.18, z);
    root.add(leg);
  }
  for (const x of [sx - 0.18, sx + 0.18]) {
    const slat = rbox(0.26, 0.05, sd, 0.015, M.wood);
    slat.position.set(x, 0.34, 0);
    root.add(slat);
  }
  const back = rbox(0.05, 0.08, sd, 0.015, M.woodDark);
  back.position.set(sx + 0.36, 0.5, 0);
  root.add(back);
  for (const z of [-sd / 2 + 0.06, sd / 2 - 0.06]) {
    const post = cyl(0.03, 0.03, 0.34, 6, M.woodDark);
    post.position.set(sx + 0.36, 0.5, z);
    root.add(post);
  }
  // 기계와 선반 사이 굴림대 셋(상자가 굴러 나오는 길)
  for (let i = 0; i < 3; i++) {
    const r = cyl(0.045, 0.045, 0.62, 8, M.steel);
    r.rotation.x = Math.PI / 2;
    r.position.set(0.38 + i * 0.07, 0.72 - i * 0.05, cz);
    root.add(r);
  }
  const shelf = new THREE.Group();
  shelf.position.set(sx, 0.37 + CRATE_H / 2, 0);
  root.add(shelf);
  // 상자가 기계에서 나오는 자리(동쪽 굴림대 위)
  const outlet = new THREE.Group();
  outlet.position.set(0.45, 0.8, cz);
  root.add(outlet);
  mergeStatic(root, (o) => o === lamp);
  return { root, tray, hopper, shelf, outlet, press, lampMat };
}

// ───────────── 수출선 ─────────────
// 이물이 서쪽(-x)을 본다. root는 배 가운데 물 높이(y 0). 붉은 배 밑, 흰 띠, 남색 뱃전, 갑판, 고물(동쪽)에 흰 선실과 굴뚝.
// 갑판 가운데가 짐칸이다(bed: 상자를 3 × 2로 층층이). 남쪽 뱃전에 배 이름판(글꼴이 늦게 오면 redraw)
export const SHIP = { len: 7.6, beam: 2.5, deck: 0.92 };
export function makeCargoShip() {
  const M = mats();
  const root = new THREE.Group();
  const hull = new THREE.Group();
  root.add(hull);
  const L = SHIP.len / 2;
  const B = SHIP.beam / 2;
  const plan = (k = 1) => {
    const s = new THREE.Shape();
    s.moveTo(L * k, B * k);
    s.lineTo(L * k, -B * k);
    s.lineTo(-L * 0.58 * k, -B * k);
    s.quadraticCurveTo(-L * 0.92 * k, -B * 0.85 * k, -L * k, 0);
    s.quadraticCurveTo(-L * 0.92 * k, B * 0.85 * k, -L * 0.58 * k, B * k);
    s.closePath();
    return s;
  };
  // 모양(x, y)을 눕혀 y 방향으로 세운다: 모양의 y → 월드 -z, 뽑는 깊이 → 월드 y
  const slab = (k, y0, h, mat) => {
    const geo = new THREE.ExtrudeGeometry(plan(k), { depth: h, bevelEnabled: false, curveSegments: 6 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, y0, 0);
    const m = cast(new THREE.Mesh(geo, mat));
    hull.add(m);
    return m;
  };
  slab(0.96, -0.5, 0.78, M.hullRed);
  slab(0.985, 0.28, 0.06, M.white);
  // 뱃전: 옆은 남색, 윗면은 갑판색(재질 둘이라 합치지 않고 그대로 둔다)
  const upper = slab(1, 0.34, SHIP.deck - 0.34, M.hullNavy);
  upper.material = [M.deck, M.hullNavy];
  // 짐칸 덮개 테(갑판 가운데 낮은 테두리)
  const hatch = rbox(2.9, 0.06, 1.7, 0.02, M.woodDark);
  hatch.position.set(-0.6, SHIP.deck + 0.02, 0);
  root.add(hatch);
  // 고물 선실: 흰 몸통 + 창 띠 + 지붕, 그 위 조타실과 굴뚝
  const cab = rbox(1.8, 1.0, 1.9, 0.06, M.white);
  cab.position.set(2.5, SHIP.deck + 0.5, 0);
  root.add(cab);
  const win = rbox(1.82, 0.22, 1.92, 0.02, M.dark);
  win.position.set(2.5, SHIP.deck + 0.68, 0);
  root.add(win);
  const roof = rbox(2.0, 0.08, 2.1, 0.03, M.hullNavy);
  roof.position.set(2.5, SHIP.deck + 1.04, 0);
  root.add(roof);
  const bridge = rbox(0.9, 0.5, 1.2, 0.05, M.white);
  bridge.position.set(2.2, SHIP.deck + 1.33, 0);
  root.add(bridge);
  const bwin = rbox(0.92, 0.14, 1.22, 0.02, M.dark);
  bwin.position.set(2.2, SHIP.deck + 1.42, 0);
  root.add(bwin);
  const broof = rbox(1.05, 0.06, 1.35, 0.02, M.hullNavy);
  broof.position.set(2.2, SHIP.deck + 1.61, 0);
  root.add(broof);
  const funnel = cyl(0.26, 0.3, 0.95, 14, M.hullRed);
  funnel.position.set(3.05, SHIP.deck + 1.5, 0);
  root.add(funnel);
  const ftop = cyl(0.265, 0.265, 0.18, 14, M.dark);
  ftop.position.set(3.05, SHIP.deck + 1.92, 0);
  root.add(ftop);
  const funnelTop = new THREE.Object3D();
  funnelTop.position.set(3.05, SHIP.deck + 2.1, 0);
  root.add(funnelTop);
  // 구명 튜브(선실 남쪽 벽)
  const buoy = cast(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 14), M.hullRed));
  buoy.position.set(2.0, SHIP.deck + 0.45, 0.97);
  root.add(buoy);
  // 이물 돛대와 작은 깃발
  const mast = cyl(0.04, 0.05, 1.7, 6, M.steelDark);
  mast.position.set(-2.55, SHIP.deck + 0.85, 0);
  root.add(mast);
  const yard = cyl(0.025, 0.025, 0.9, 5, M.steelDark);
  yard.rotation.x = Math.PI / 2;
  yard.position.set(-2.55, SHIP.deck + 1.35, 0);
  root.add(yard);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshStandardMaterial({ color: '#f6c344', side: THREE.DoubleSide, roughness: 0.8 }));
  flag.position.set(-2.33, SHIP.deck + 1.58, 0);
  root.add(flag);
  // 이물 쪽 난간(갑판 가장자리 낮은 쇠 테). 이물 끝은 좁아지니 배 폭이 그대로인 곳(x -2.5 ~ -1.3)에만
  for (const z of [-B + 0.14, B - 0.14]) {
    const r = cyl(0.025, 0.025, 1.2, 5, M.steel);
    r.rotation.z = Math.PI / 2;
    r.position.set(-1.9, SHIP.deck + 0.32, z);
    root.add(r);
    for (const x of [-2.45, -1.9, -1.35]) {
      const post = cyl(0.02, 0.02, 0.32, 5, M.steel);
      post.position.set(x, SHIP.deck + 0.16, z);
      root.add(post);
    }
  }
  // 배 이름판(남쪽 뱃전, 카메라 쪽)
  const [c, ctx] = makeCanvas(256, 64);
  const tex = canvasTexture(c);
  // 배 이름(5단계에 '화물선'으로 바뀐다: setName)
  let label = '참치 1호';
  const draw = () => {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = '#fff8ea';
    ctx.font = `44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 34);
    tex.needsUpdate = true;
  };
  draw();
  const name = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, depthWrite: false }));
  name.position.set(-1.3, 0.62, B + 0.012);
  root.add(name);
  const bed = new THREE.Group();
  bed.position.set(-0.6, SHIP.deck + 0.05 + CRATE_H / 2, 0);
  root.add(bed);
  mergeStatic(root, (o) => o === name || o === upper);
  const setName = (t) => {
    label = t;
    draw();
  };
  return { root, bed, funnelTop, redraw: draw, setName };
}

// ───────────── 항구 크레인 ─────────────
// 노란 기둥 위에서 팔(jib)이 돈다. 팔을 따라 수레(trolley)가 오가고, 수레에서 줄과 갈고리가 내려온다.
// root는 기둥 밑(바닥 y 0). 팔은 로컬 +x로 뻗는다: jib.rotation.y = atan2(-dz, dx)면 (dx, dz) 쪽을 본다.
// setHook(d, y): 수레를 기둥에서 d만큼, 갈고리를 바닥에서 y 높이에. grip: 상자를 매다는 자리(갈고리 밑)
const CRANE = { mast: 3.3, jib: 3.7 };
export function makeHarborCrane() {
  const M = mats();
  const root = new THREE.Group();
  const plinth = rbox(0.95, 0.3, 0.95, 0.05, M.stone);
  plinth.position.y = 0.15;
  root.add(plinth);
  const H = CRANE.mast;
  // 기둥: 노란 몸통에 진한 가로 띠(격자 탑처럼 읽히게)
  const mast = rbox(0.32, H - 0.3, 0.32, 0.03, M.crane);
  mast.position.y = 0.3 + (H - 0.3) / 2;
  root.add(mast);
  for (let y = 0.7; y < H - 0.2; y += 0.5) {
    const b = rbox(0.36, 0.05, 0.36, 0.01, M.craneDark);
    b.position.y = y;
    root.add(b);
  }
  for (const s of [-1, 1]) {
    const brace = rbox(0.04, 0.7, 0.04, 0.01, M.craneDark);
    brace.position.set(s * 0.17, 0.75, 0.17);
    brace.rotation.z = s * 0.55;
    root.add(brace);
  }
  const ring = cyl(0.3, 0.3, 0.16, 14, M.steelDark);
  ring.position.y = H + 0.08;
  root.add(ring);
  mergeStatic(root);
  // 도는 팔
  const jib = new THREE.Group();
  jib.position.y = H + 0.16;
  jib.userData.dynamic = true;
  root.add(jib);
  const parts = new THREE.Group();
  jib.add(parts);
  const cab = rbox(0.55, 0.45, 0.55, 0.05, M.crane);
  cab.position.set(0.05, 0.22, 0.3);
  parts.add(cab);
  const cwin = rbox(0.57, 0.16, 0.4, 0.02, M.dark);
  cwin.position.set(0.12, 0.3, 0.3);
  parts.add(cwin);
  const arm = rbox(CRANE.jib, 0.2, 0.24, 0.03, M.crane);
  arm.position.set(CRANE.jib / 2, 0.1, 0);
  parts.add(arm);
  const counter = rbox(1.2, 0.18, 0.22, 0.03, M.crane);
  counter.position.set(-0.6, 0.1, 0);
  parts.add(counter);
  const weight = rbox(0.45, 0.42, 0.46, 0.04, M.stone);
  weight.position.set(-1.0, -0.05, 0);
  parts.add(weight);
  const peak = rbox(0.12, 0.8, 0.12, 0.02, M.craneDark);
  peak.position.set(0, 0.6, 0);
  parts.add(peak);
  // 꼭대기(0, 1.0)에서 팔 끝·뒤 끝(x, 0.2)으로 당기는 쇠줄: 원기둥 축(y)을 (-x, 0.8) 쪽으로 눕힌다
  const tie = (x) => {
    const len = Math.hypot(x, 0.8);
    const r = cyl(0.018, 0.018, len, 5, M.steelDark);
    r.position.set(x / 2, 0.6, 0);
    r.rotation.z = Math.atan2(x, 0.8);
    parts.add(r);
  };
  tie(CRANE.jib - 0.1);
  tie(-1.15);
  mergeStatic(parts);
  // 수레·줄·갈고리
  const trolley = new THREE.Group();
  trolley.position.set(2, -0.04, 0);
  jib.add(trolley);
  const tb = rbox(0.32, 0.12, 0.3, 0.03, M.steelDark);
  trolley.add(tb);
  const cableGeo = new THREE.CylinderGeometry(0.016, 0.016, 1, 5);
  cableGeo.translate(0, -0.5, 0);
  const cable = new THREE.Mesh(cableGeo, M.dark);
  trolley.add(cable);
  const hook = new THREE.Group();
  trolley.add(hook);
  const block = rbox(0.2, 0.16, 0.14, 0.03, M.crane);
  hook.add(block);
  const crook = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 10, Math.PI * 1.4), M.steelDark);
  crook.position.y = -0.14;
  crook.rotation.z = Math.PI * 0.8;
  hook.add(crook);
  const grip = new THREE.Group();
  grip.position.y = -0.24 - CRATE_H / 2;
  hook.add(grip);
  const setHook = (d, y) => {
    trolley.position.x = d;
    // 줄 길이: 수레 밑(팔 높이)에서 갈고리 머리까지
    const len = Math.max(0.1, jib.position.y - 0.04 - y);
    cable.scale.y = len;
    hook.position.y = -len;
  };
  setHook(2, 1.6);
  return { root, jib, trolley, hook, grip, setHook };
}

// ───────────── 부두 깔판(시장 조 승진) ─────────────
// 싣는 칸 서쪽 끝에 놓는 나무 깔판: 밑받침 셋(남북으로 길게) 위에 송판 다섯. 상자는 길게 남북으로 눕혀 두 줄씩 층층이(anchor).
// root는 깔판 가운데 바닥. 크기 PALLET.w(x) × PALLET.d(z), 윗면 높이 PALLET.h. 부품 둘(송판·받침)이 재질 둘로 합쳐진다
export const PALLET = { w: 1.3, d: 0.9, h: 0.14 };
export function makePallet() {
  const M = mats();
  const root = new THREE.Group();
  const { w, d, h } = PALLET;
  for (const x of [-w / 2 + 0.1, 0, w / 2 - 0.1]) {
    const runner = rbox(0.16, h - 0.04, d, 0.02, M.woodDark);
    runner.position.set(x, (h - 0.04) / 2, 0);
    root.add(runner);
  }
  const n = 5;
  for (let i = 0; i < n; i++) {
    const slat = rbox(w / n - 0.05, 0.04, d + 0.02, 0.012, M.wood);
    slat.position.set(-w / 2 + (i + 0.5) * (w / n), h - 0.02, 0);
    root.add(slat);
  }
  mergeStatic(root);
  const anchor = new THREE.Group();
  anchor.position.y = h + CRATE_H / 2;
  root.add(anchor);
  return { root, anchor };
}

// ───────────── 등대 ─────────────
// 돌 받침 위 흰 탑에 붉은 띠 둘, 난간, 노랗게 빛나는 등 방, 붉은 지붕. 등 방에서 빛줄기 둘이 천천히 돈다(beam.rotation.y).
// root는 받침 밑 바닥
export function makeLighthouse() {
  const M = mats();
  const root = new THREE.Group();
  const base = cyl(0.62, 0.7, 0.3, 16, M.stone);
  base.position.y = 0.15;
  root.add(base);
  const r0 = 0.42;
  const r1 = 0.3;
  const h = 2.6;
  const tower = cyl(r1, r0, h, 18, M.white);
  tower.position.y = 0.3 + h / 2;
  root.add(tower);
  // 붉은 띠: 탑보다 0.012 두껍게, 탑과 같은 기울기로
  const rAt = (y) => r0 + ((r1 - r0) * (y - 0.3)) / h + 0.012;
  for (const y of [0.95, 1.95]) {
    const band = cyl(rAt(y + 0.18), rAt(y - 0.18), 0.36, 18, M.hullRed);
    band.position.y = y;
    root.add(band);
  }
  const door = rbox(0.24, 0.4, 0.06, 0.02, M.hullNavy);
  door.position.set(0, 0.52, r0 - 0.02);
  root.add(door);
  const gallery = cyl(0.5, 0.5, 0.08, 16, M.dark);
  gallery.position.y = 0.3 + h + 0.04;
  root.add(gallery);
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.02, 5, 20), M.dark);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 0.3 + h + 0.28;
  root.add(railRing);
  const lampRoom = cyl(0.24, 0.24, 0.42, 12, M.glass);
  lampRoom.position.y = 0.3 + h + 0.29;
  root.add(lampRoom);
  const cap = cyl(0.02, 0.34, 0.36, 12, M.hullRed);
  cap.position.y = 0.3 + h + 0.68;
  root.add(cap);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.dark);
  knob.position.y = 0.3 + h + 0.9;
  root.add(knob);
  mergeStatic(root);
  // 빛줄기: 십자로 엇갈린 두 장(더하기 섞기라 바다 위에서 은은히 빛난다)
  const beam = new THREE.Group();
  beam.position.y = 0.3 + h + 0.29;
  const bm = new THREE.MeshBasicMaterial({ color: '#fff2b0', transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  // 양면 투명 재질은 three가 뒷면·앞면을 두 번에 나눠 그린다. 더하기 섞기에 깊이를 안 쓰는 무조명 단색이라 한 번에 그려도 같다
  bm.forceSinglePass = true;
  const bg = new THREE.PlaneGeometry(3.4, 0.34);
  bg.translate(1.7, 0, 0);
  for (const a of [0, Math.PI]) {
    const p = new THREE.Mesh(bg, bm);
    p.rotation.y = a;
    p.renderOrder = 3;
    beam.add(p);
  }
  root.add(beam);
  return { root, beam };
}
