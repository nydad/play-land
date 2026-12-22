// 스테이크·지폐 모델과, 수백 개를 인스턴스 몇 개로 그리는 아이템 층(ItemLayer).
// 게임 쪽은 Object3D 대리 객체를 쌓고 날린다. 층은 보이는 물건을 한꺼번에 그린다.
import * as THREE from 'three';
import { PAL } from './palette.js';
import { sendPrefix, inView, boundsOf, instancedDepth } from '../fx.js';

const hex = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// ───────────── 스테이크(말굽 모양 생선 단면) ─────────────
// 크고 두껍다: 지름이 캐릭터 몸통보다 넓고, 열일곱 장이면 키의 두 배가 넘는다.
// 윗면: 주황 살 + 연한 결 + 푸르스름한 흰 껍질 테 + 홈 가장자리 검붉은 살. 홈 벽은 검붉다(탑을 쌓으면 세로 줄이 된다).
const PHI = 0.23; // 바깥 홈 반각(라디안): 좁은 열쇠 구멍 모양
const N_Y = -0.4; // 홈 벽이 둥근 끝으로 바뀌는 높이
const N_W = 0.155; // 그 높이에서 홈 반폭
const N_TIP = 0.07; // 홈 끝
const STEAK_D = 0.84; // 월드 지름
export const STEAK_H = 0.2; // 월드 두께
const DEPTH = 0.2;
const BEVEL = 0.12;
const THICK = DEPTH + BEVEL * 2;

// 높이 y에서 홈의 반폭(홈 밖이면 0)
function notchW(y) {
  const yb = -Math.cos(PHI);
  if (y <= N_Y) return N_W + ((N_Y - y) / (N_Y - yb)) * (Math.sin(PHI) - N_W);
  if (y <= N_TIP) return N_W * Math.sqrt(Math.max(0, (N_TIP - y) / (N_TIP - N_Y)));
  return 0;
}

function steakShape() {
  const s = new THREE.Shape();
  const a0 = -Math.PI / 2 + PHI;
  const a1 = -Math.PI / 2 - PHI + Math.PI * 2;
  s.moveTo(Math.cos(a0), Math.sin(a0));
  s.absarc(0, 0, 1, a0, a1, false);
  s.lineTo(-N_W, N_Y);
  s.quadraticCurveTo(0, 2 * N_TIP - N_Y, N_W, N_Y);
  s.closePath();
  return s;
}

function steakTexture(gold) {
  const W = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = W;
  const g = c.getContext('2d');
  const img = g.createImageData(W, W);
  const meat = hex(gold ? '#f7b733' : PAL.steakMeat);
  const stripe = hex(gold ? '#fff0a8' : PAL.steakStripe);
  const skin = hex(gold ? '#fff8e0' : PAL.steakSkin);
  const skinShade = hex(gold ? '#e6c36a' : PAL.steakSkinShade);
  const dark = hex(gold ? '#b8611f' : PAL.steakDark);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const sm = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      const i = (py * W + px) * 4;
      let cc;
      if (px >= W * 0.8) {
        // 옆면 견본: 위 절반은 껍질(위가 밝다), 아래 절반은 홈 벽의 검붉은 살
        if (py < W / 2) cc = mix(skinShade, mix(skinShade, skin, 0.5), sm(0.12 * W, 0.36 * W, py));
        else cc = dark;
      } else {
        const x = ((px + 0.5) / (W * 0.8)) * 2 - 1;
        const y = 1 - ((py + 0.5) / W) * 2;
        const r = Math.hypot(x, y);
        // 살결: 홈 끝을 감싸며 도는 가는 크림색 줄 세 가닥(연어 단면의 지방 줄)
        const rr = Math.hypot(x, y - N_TIP * 0.4);
        const ang = Math.atan2(y, x);
        const ring = Math.abs(((rr * 3.25 + 0.2 + Math.sin(ang * 2.0) * 0.07 + Math.sin(ang * 5.0 + 1.0) * 0.025) % 1) - 0.5);
        cc = mix(meat, stripe, sm(0.5, 0.2, ring) * 0.22);
        cc = mix(cc, hex(gold ? '#fff6cc' : '#edcdb9'), sm(0.075, 0.03, ring) * 0.85);
        cc = mix(cc, [236, 200, 176], sm(0.0, 0.9, y) * 0.08);
        // 뼈 자리: 홈 끝 바로 너머의 흰 점
        const bone = Math.hypot(x, y - (N_TIP + 0.2));
        cc = mix(cc, hex(gold ? '#fffbe8' : '#ece4f2'), sm(0.095, 0.06, bone));
        // 홈 가장자리의 검붉은 살
        const dn = y < N_TIP ? Math.abs(x) - notchW(y) : Math.hypot(x, y - N_TIP);
        cc = mix(cc, dark, sm(0.17, 0.035, dn) * 0.92);
        // 푸르스름한 흰 껍질 테(홈 쪽에는 없다)
        const rim = sm(0.82, 0.87, r);
        cc = mix(cc, mix(skin, skinShade, sm(0.9, 1.0, r) * 0.55), rim);
        cc = mix(cc, skinShade, Math.exp(-(((r - 0.845) / 0.014) ** 2)) * 0.55);
      }
      img.data[i] = cc[0];
      img.data[i + 1] = cc[1];
      img.data[i + 2] = cc[2];
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function steakGeometry() {
  const geo = new THREE.ExtrudeGeometry(steakShape(), {
    depth: DEPTH,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: 0.09,
    bevelOffset: -0.09,
    bevelSegments: 3,
    curveSegments: 8,
  });
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const caps = geo.groups[0];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const inCap = i >= caps.start && i < caps.start + caps.count;
    if (inCap) uv.setXY(i, ((x + 1) / 2) * 0.8, (y + 1) / 2);
    else {
      // 옆면: 바깥 둘레는 껍질, 홈 쪽 벽은 검붉은 살
      const onNotch = y < N_TIP + 0.1 && Math.abs(x) < notchW(Math.min(y, N_TIP)) + 0.07 && Math.hypot(x, y) < 0.985;
      const t = (pos.getZ(i) + BEVEL) / THICK;
      uv.setXY(i, 0.9, onNotch ? 0.25 : 0.86 - t * 0.22);
    }
  }
  geo.clearGroups();
  geo.translate(0, 0, -DEPTH / 2);
  geo.rotateX(-Math.PI / 2);
  // 윗면 높이 = STEAK_H/2, 지름 = STEAK_D. 홈은 +z를 본다.
  geo.scale(STEAK_D / 2, STEAK_H / THICK, STEAK_D / 2);
  geo.computeVertexNormals();
  return geo;
}

// ───────────── 지폐 ─────────────
export const BILL = { w: 0.82, h: 0.085, d: 0.44 };

function billTexture() {
  const W = 256;
  const Hh = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Hh;
  const g = c.getContext('2d');
  // 오른쪽 1/8은 옆면 견본(진초록)
  g.fillStyle = PAL.cashDark;
  g.fillRect(0, 0, W, Hh);
  const w = W * 0.875;
  g.fillStyle = PAL.cash;
  g.fillRect(0, 0, w, Hh);
  g.strokeStyle = PAL.cashLight;
  g.lineWidth = 6;
  g.strokeRect(8, 8, w - 16, Hh - 16);
  g.strokeStyle = 'rgba(30,80,30,0.35)';
  g.lineWidth = 2;
  g.strokeRect(16, 16, w - 32, Hh - 32);
  // 가운데 동그라미 + $
  g.fillStyle = PAL.cashLight;
  g.beginPath();
  g.arc(w / 2, Hh / 2, 34, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = PAL.cashDark;
  g.font = 'bold 50px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('$', w / 2, Hh / 2 + 3);
  for (const x of [34, w - 34]) {
    g.beginPath();
    g.arc(x, Hh / 2, 12, 0, Math.PI * 2);
    g.fillStyle = 'rgba(180,228,138,0.55)';
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function billGeometry() {
  const geo = new THREE.BoxGeometry(BILL.w, BILL.h, BILL.d);
  const uv = geo.attributes.uv;
  // BoxGeometry 면 순서: +x, -x, +y(윗면), -y, +z, -z (면마다 정점 4개)
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      if (f === 2 || f === 3) uv.setXY(i, uv.getX(i) * 0.875, uv.getY(i));
      else uv.setXY(i, 0.94, 0.5);
    }
  }
  geo.clearGroups();
  return geo;
}

// ───────────── 아이템 층 ─────────────
export class ItemLayer {
  constructor(scene, geometry, material, capacity, { shadow = true, outline = null } = {}) {
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = true;
    // 그림자 패스에서 보통 메시와 깊이 재질을 같이 쓰지 않게(fx.js instancedDepth)
    this.mesh.customDepthMaterial = instancedDepth();
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.sphere = boundsOf(geometry);
    scene.add(this.mesh);
    if (outline) {
      this.line = new THREE.InstancedMesh(geometry, outline, capacity);
      this.line.instanceMatrix = this.mesh.instanceMatrix;
      this.line.frustumCulled = false;
      this.line.count = 0;
      scene.add(this.line);
    }
    this.capacity = capacity;
    this.items = new Set();
    this.free = [];
  }

  // 대리 객체 하나 꺼내기(크기 1, 원점)
  take() {
    const o = this.free.pop() || new THREE.Object3D();
    o.position.set(0, 0, 0);
    o.quaternion.identity();
    o.scale.setScalar(1);
    o.visible = true;
    o.userData.layer = this;
    this.items.add(o);
    return o;
  }

  release(o) {
    if (!this.items.delete(o)) return;
    o.removeFromParent();
    this.free.push(o);
  }

  update() {
    // live는 붙어 있고 보이는 물건 수다. 층 용량을 넘으면 이 순서대로 그릴 물건을 고른다.
    // n: 그 가운데 화면(+여유) 안이라 실제로 그리는 수(fx.js inView)
    let live = 0;
    let n = 0;
    for (const o of this.items) {
      if (live >= this.capacity) break;
      if (!o.parent || !o.visible || !o.parent.visible) continue;
      live++;
      if (!inView(o.matrixWorld, this.sphere)) continue;
      this.mesh.setMatrixAt(n, o.matrixWorld);
      n++;
    }
    this.mesh.count = n;
    if (this.line) this.line.count = n;
    // 그릴 것이 없으면 메시를 끈다: count 0인 인스턴스 메시도 three는 셰이더·유니폼을 다 맞춘 뒤 마지막 draw만 건너뛴다
    this.mesh.visible = n > 0;
    if (this.line) this.line.visible = n > 0;
    // 외곽선(line)은 같은 instanceMatrix를 쓰니 한 번만 올린다
    sendPrefix(this.mesh.instanceMatrix, n);
  }
}

// 외곽선 재질(법선 방향으로 부풀린 뒷면)
function hullMaterial(width, color = PAL.outline) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${width.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => `hull-${width}`;
  return m;
}

let ITEM_ASSETS = null;
export function itemAssets() {
  if (ITEM_ASSETS) return ITEM_ASSETS;
  const steak = steakGeometry();
  const bill = billGeometry();
  ITEM_ASSETS = {
    steak,
    bill,
    steakMat: new THREE.MeshStandardMaterial({ map: steakTexture(false), roughness: 0.42, metalness: 0 }),
    goldMat: new THREE.MeshStandardMaterial({ map: steakTexture(true), roughness: 0.3, metalness: 0.15, emissive: '#5a3a00', emissiveIntensity: 0.25 }),
    billMat: new THREE.MeshStandardMaterial({ map: billTexture(), roughness: 0.65 }),
    steakLine: hullMaterial(0.012, '#5b2a22'),
    billLine: hullMaterial(0.008, '#1f4a1c'),
  };
  return ITEM_ASSETS;
}
