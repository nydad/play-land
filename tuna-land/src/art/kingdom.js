// 3단계 참치 왕국의 그림: 다리·부잔교(나무 마루), 성문과 얼음 궁전, 가두리(뜬 고리·그물·부표), 정어리 상자, 해체대(큰 도마와 긴 칼),
// 왕실 썰매(왕좌 썰매), 대관식 얼음 왕좌, 정어리 배. 대뱃살 카운터는 초밥 카운터(market.js)를 왕실 색으로 다시 칠해 쓴다.
// 바닥 높이(DECK_Y)는 부르는 쪽이 root를 놓을 때 정한다(다리·부잔교만 월드 좌표로 짓는다). 가두리·배는 물 높이 = y 0.
// 정적인 부품은 재질별로 합친다(mergeStatic). 재질은 부품끼리 나눠 쓴다
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DECK_Y } from '../config.js';
import { PAL } from './palette.js';
import { makeOrderSled } from './kitchen.js';
import { makeCanvas, canvasTexture, FONT, roundRect } from '../textures.js';
import { mergeStatic } from './merge.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();
const _c = new THREE.Color();

const MAT = {};
function mats() {
  if (MAT.ready) return MAT;
  const std = (color, rough = 0.7, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  MAT.wood = std(PAL.wood, 0.8);
  MAT.woodDark = std(PAL.woodDark, 0.85);
  MAT.plank = std('#ffffff', 0.82);
  MAT.rope = std(PAL.rope, 0.9);
  MAT.ice = std('#d6effa', 0.18, 0.05, { emissive: '#5aa9d6', emissiveIntensity: 0.12 });
  MAT.iceDeep = std('#9fd0ea', 0.22, 0.05, { emissive: '#3d86b8', emissiveIntensity: 0.1 });
  MAT.snowWall = std('#eef8fd', 0.55);
  MAT.purple = std('#6b3fa0', 0.6);
  MAT.purpleDark = std('#4b2a6e', 0.65);
  MAT.gold = std('#f2c14e', 0.32, 0.75);
  // 왕관 고리처럼 안쪽이 보이는 얇은 금
  MAT.goldBand = std('#f2c14e', 0.32, 0.75, { side: THREE.DoubleSide });
  MAT.goldDark = std('#c9971f', 0.4, 0.7);
  MAT.gem = std('#4fd1ff', 0.15, 0.2, { emissive: '#2a9bd6', emissiveIntensity: 0.4 });
  MAT.ruby = std('#ff5f9e', 0.2, 0.2, { emissive: '#b8306a', emissiveIntensity: 0.3 });
  MAT.window = new THREE.MeshStandardMaterial({ color: '#ffe7a3', emissive: '#ffcf5a', emissiveIntensity: 0.9, roughness: 0.5 });
  MAT.door = std('#25305a', 0.5);
  MAT.float = std('#2e3a4a', 0.55, 0.1);
  MAT.float.name = 'penFloat';
  MAT.rail = std('#f6c344', 0.45, 0.2);
  MAT.buoy = std('#ff7a3d', 0.5);
  MAT.white = std('#fbfbf6', 0.6);
  MAT.red = std('#c9413b', 0.6);
  MAT.navy = std('#2f4b6e', 0.6);
  MAT.steel = std('#dfe6ee', 0.25, 0.85);
  MAT.board = std('#ecd2a6', 0.7);
  MAT.cushion = std('#8b3fbf', 0.85);
  MAT.ready = true;
  return MAT;
}

const cast = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// ───────────── 다리 얼음길 ─────────────
// 다리 가운데를 따라 깔린 얼음 썰매길: 옅은 하늘색 띠에 양쪽으로 가는 갈매기표(≫ ≪)와 반짝이는 결. 판자 위로 살짝 떠 있다(그림자 없음).
// 위에서는 더 빨리 달린다(game.laneMult). rect는 다리 바닥, 띠 폭은 다리 폭의 반쯤
export function makeIceLane({ x0, x1, z0, z1 }) {
  const L = x1 - x0 - 0.6;
  const W = Math.min(1.1, (z1 - z0) * 0.5);
  const [c, g2] = makeCanvas(512, 64);
  const grad = g2.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(214,240,255,0.0)');
  grad.addColorStop(0.18, 'rgba(214,240,255,0.85)');
  grad.addColorStop(0.5, 'rgba(236,250,255,0.95)');
  grad.addColorStop(0.82, 'rgba(214,240,255,0.85)');
  grad.addColorStop(1, 'rgba(214,240,255,0.0)');
  g2.fillStyle = grad;
  g2.fillRect(0, 0, 512, 64);
  // 얼음 결(가는 흰 줄)
  g2.strokeStyle = 'rgba(255,255,255,0.75)';
  g2.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 14 + ((i * 37) % 36);
    const xs = (i * 113) % 512;
    g2.beginPath();
    g2.moveTo(xs, y);
    g2.lineTo(xs + 70, y + 3);
    g2.stroke();
  }
  // 갈매기표: 양쪽으로(섬 ≪ · ≫ 캠프)
  // 옅은 색은 흰 띠에 묻히므로 폰 화면에서도 빠른 길로 보이게 진한 하늘색을 쓴다.
  g2.strokeStyle = 'rgba(64,132,205,0.95)';
  g2.lineWidth = 7;
  g2.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const cx = 64 + k * 128;
    const dir = k % 2 ? 1 : -1;
    g2.beginPath();
    g2.moveTo(cx - 10 * dir, 20);
    g2.lineTo(cx + 6 * dir, 32);
    g2.lineTo(cx - 10 * dir, 44);
    g2.stroke();
  }
  const tex = canvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, Math.round(L / 3.5)), 1);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(L, W), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((x0 + x1) / 2, DECK_Y + 0.075, (z0 + z1) / 2);
  mesh.renderOrder = 2;
  mesh.userData.noShadow = true;
  return mesh;
}

// ───────────── 나무 마루(다리·부잔교) ─────────────
// rect: 걸을 수 있는 바닥(월드 좌표). along: 걷는 방향('x' 다리, 'z' 부잔교). 판자는 걷는 방향에 가로로 놓인다.
// rails: 양옆 말뚝과 두 줄 밧줄 난간. 말뚝은 물속까지(postDown)
// gaps: 난간을 걷는 구간 [{ side, from, to }] (side 0 = z0·x0 쪽, 1 = z1·x1 쪽, from·to는 걷는 방향 좌표). 그 구간의 말뚝과 밧줄을 빼고 가장자리(from·to)에 말뚝을 세운다
export function makeDeck({ x0, x1, z0, z1 }, { along = 'x', rails = true, seed = 1, postDown = 2.2, ends = true, gaps = [] } = {}) {
  const m = mats();
  const g = new THREE.Group();
  const ax = along === 'x';
  const a0 = ax ? x0 : z0;
  const a1 = ax ? x1 : z1;
  const b0 = ax ? z0 : x0;
  const b1 = ax ? z1 : x1;
  const L = a1 - a0;
  const W = b1 - b0;
  const pitch = 0.33;
  const n = Math.max(1, Math.round(L / pitch));
  const geo = new RoundedBoxGeometry(pitch - 0.035, 0.08, W + 0.18, 1, 0.025);
  const planks = new THREE.InstancedMesh(geo, m.plank, n);
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const tones = ['#c08f62', '#b5845a', '#c99a6c', '#ad7b52'];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + 0.5) * (L / n);
    const b = (b0 + b1) / 2 + (rnd() - 0.5) * 0.04;
    _q.setFromEuler(_e.set((rnd() - 0.5) * 0.008, (ax ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.015, (rnd() - 0.5) * 0.008));
    _m.compose(_t.set(ax ? a : b, DECK_Y - 0.03 + (rnd() - 0.5) * 0.004, ax ? b : a), _q, _s.set(1, 1, 1));
    planks.setMatrixAt(i, _m);
    planks.setColorAt(i, _c.set(tones[Math.floor(rnd() * tones.length)]));
  }
  planks.instanceMatrix.needsUpdate = true;
  planks.instanceColor.needsUpdate = true;
  planks.receiveShadow = true;
  g.add(planks);
  // 판자 밑 세로대 둘(판자 사이로 살짝 보인다)
  for (const b of [b0 + 0.18, b1 - 0.18]) {
    const beam = new THREE.Mesh(new RoundedBoxGeometry(ax ? L : 0.16, 0.12, ax ? 0.16 : L, 1, 0.03), m.woodDark);
    beam.position.set(ax ? (a0 + a1) / 2 : b, DECK_Y - 0.12, ax ? b : (a0 + a1) / 2);
    g.add(beam);
  }
  if (rails) {
    const sides = [b0 - 0.02, b1 + 0.02];
    const k = Math.max(1, Math.round(L / 1.7));
    const at = (a, b, y) => (ax ? [a, y, b] : [b, y, a]);
    for (const [si, b] of sides.entries()) {
      const mine = gaps.filter((q) => q.side === si);
      const open = (a) => mine.some((q) => a > q.from && a < q.to);
      // 틈 가장자리에도 말뚝을 세운다(난간이 걷는 바닥 끝에서 끝나게). 그 곁 0.35 m 안의 고른 말뚝은 뺀다
      const edges = mine.flatMap((q) => [q.from, q.to]).filter((a) => a >= a0 + 0.15 && a <= a1 - 0.15);
      const slots = [];
      for (let i = 0; i <= k; i++) {
        const a = a0 + 0.15 + (i * (L - 0.3)) / k;
        if (open(a) || edges.some((e) => Math.abs(e - a) < 0.35)) continue;
        slots.push({ a, gold: ends && (i === 0 || i === k) });
      }
      for (const a of edges) slots.push({ a, gold: false });
      slots.sort((p, q) => p.a - q.a);
      const posts = [];
      for (const { a, gold } of slots) {
        const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.8 + postDown, 8), m.woodDark));
        p.position.set(...at(a, b, DECK_Y + 0.8 - (0.8 + postDown) / 2));
        g.add(p);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), gold ? m.gold : m.woodDark);
        cap.position.set(...at(a, b, DECK_Y + 0.82));
        g.add(cap);
        posts.push(a);
      }
      for (const y of [0.4, 0.66]) {
        for (let i = 0; i < posts.length - 1; i++) {
          const p0 = posts[i];
          const p1 = posts[i + 1];
          const mid = (p0 + p1) / 2;
          if (open(mid)) continue;
          for (const [p, q, y0, y1] of [
            [p0, mid, y, y - 0.06],
            [mid, p1, y - 0.06, y],
          ]) {
            const len = Math.hypot(q - p, y1 - y0);
            const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 5), m.rope);
            r.position.set(...at((p + q) / 2, b, DECK_Y + (y0 + y1) / 2));
            if (ax) r.rotation.z = Math.PI / 2 - Math.atan2(y1 - y0, q - p);
            else r.rotation.x = -(Math.PI / 2 - Math.atan2(y1 - y0, q - p));
            g.add(r);
          }
        }
      }
    }
  }
  return mergeStatic(g);
}

// ───────────── 작은 왕관(장식) ─────────────
// 고리 + 다섯 뾰족 끝 + 보석. root는 왕관 밑 가운데, r: 반지름
export function crownMesh(r = 0.3, h = 0.24) {
  const m = mats();
  const g = new THREE.Group();
  const band = cast(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 18, 1, true), m.goldBand));
  band.position.y = h / 2;
  g.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = cast(new THREE.Mesh(new THREE.ConeGeometry(r * 0.24, h * 1.1, 6), m.gold));
    spike.position.set(Math.cos(a) * r * 0.92, h + h * 0.5, Math.sin(a) * r * 0.92);
    g.add(spike);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 8, 6), m.gold);
    ball.position.set(Math.cos(a) * r * 0.92, h * 2.08, Math.sin(a) * r * 0.92);
    g.add(ball);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 8, 6), i % 2 ? m.ruby : m.gem);
    gem.position.set(Math.cos(a + 0.63) * r * 0.97, h * 0.5, Math.sin(a + 0.63) * r * 0.97);
    g.add(gem);
  }
  return g;
}

// 세로 깃발 천(보라 바탕에 금 왕관, 아래 끝은 제비 꼬리). w × h, 위쪽 끝이 y 0. 재질은 하나를 같이 쓴다
let BANNER_MAT = null;
function bannerMaterial() {
  if (BANNER_MAT) return BANNER_MAT;
  const [c, ctx] = makeCanvas(64, 128);
  ctx.fillStyle = '#5a2d82';
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = '#f6c344';
  ctx.fillRect(0, 0, 64, 8);
  ctx.beginPath();
  ctx.moveTo(14, 70);
  ctx.lineTo(10, 44);
  ctx.lineTo(22, 56);
  ctx.lineTo(32, 36);
  ctx.lineTo(42, 56);
  ctx.lineTo(54, 44);
  ctx.lineTo(50, 70);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(32, 108);
  ctx.lineTo(64, 128);
  ctx.closePath();
  ctx.fillStyle = '#000';
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  BANNER_MAT = new THREE.MeshStandardMaterial({ map: canvasTexture(c), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  return BANNER_MAT;
}
export function royalBanner(w = 0.55, h = 1.1) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bannerMaterial());
  mesh.position.y = -h / 2;
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}

// ───────────── 성문(왕국을 열 때) ─────────────
// 얼음 기둥 둘과 둥근 아치, 꼭대기 왕관, 기둥 앞 보라 깃발, 양옆 낮은 얼음 담. 문은 남쪽(+z)을 본다. root = 문 가운데 바닥
export const GATE = { half: 1.15, pillarR: 0.3, h: 2.5 };
export function makeIceGate() {
  const m = mats();
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(GATE.pillarR, GATE.pillarR * 1.15, GATE.h, 6), m.ice));
    p.position.set(s * GATE.half, GATE.h / 2, 0);
    g.add(p);
    const cap = cast(new THREE.Mesh(new THREE.ConeGeometry(GATE.pillarR * 1.15, 0.55, 6), m.purple));
    cap.position.set(s * GATE.half, GATE.h + 0.27, 0);
    g.add(cap);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m.gold);
    ball.position.set(s * GATE.half, GATE.h + 0.6, 0);
    g.add(ball);
    const wall = cast(new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.9, 0.42, 2, 0.08), m.snowWall));
    wall.position.set(s * (GATE.half + 0.75), 0.45, 0);
    g.add(wall);
    const ban = royalBanner(0.42, 0.95);
    ban.position.set(s * GATE.half, GATE.h - 0.2, GATE.pillarR + 0.03);
    g.add(ban);
  }
  const arch = cast(new THREE.Mesh(new THREE.TorusGeometry(GATE.half, 0.17, 8, 24, Math.PI), m.iceDeep));
  arch.position.set(0, GATE.h - 0.25, 0);
  g.add(arch);
  const crown = crownMesh(0.3, 0.24);
  crown.position.set(0, GATE.h + GATE.half - 0.2, 0);
  g.add(crown);
  return mergeStatic(g);
}

// ───────────── 얼음 궁전(얼음 궁전 해금) ─────────────
// 큰 홀(얼음 벽·금 테), 네 귀퉁이 탑과 가운데 높은 탑(보라 원뿔 지붕·금 꼭지·깃발), 남쪽 가운데 아치 문, 노란 불빛 창.
// root = 궁전 터 가운데 바닥. 크기 w × d(터를 꽉 채운다)
export function makeIcePalace(w = 3.8, d = 4.4) {
  const m = mats();
  const g = new THREE.Group();
  const base = cast(new THREE.Mesh(new RoundedBoxGeometry(w, 0.3, d, 2, 0.06), m.iceDeep));
  base.position.y = 0.15;
  g.add(base);
  const hw = w * 0.74;
  const hd = d * 0.66;
  const hall = cast(new THREE.Mesh(new RoundedBoxGeometry(hw, 2.5, hd, 2, 0.08), m.snowWall));
  hall.position.set(0, 0.3 + 1.25, -0.1);
  g.add(hall);
  // 홀 위 톱니 담
  for (let i = 0; i < 7; i++) {
    for (const z of [-0.1 - hd / 2 + 0.1, -0.1 + hd / 2 - 0.1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.2), m.snowWall);
      b.position.set(-hw / 2 + 0.2 + (i * (hw - 0.4)) / 6, 2.93, z);
      g.add(b);
    }
  }
  const trim = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.04, 0.1, hd + 0.04), m.gold);
  trim.position.set(0, 2.78, -0.1);
  g.add(trim);
  // 문: 아치 테(금) + 짙은 남색 문짝 + 문 위 왕관
  const doorZ = -0.1 + hd / 2 + 0.01;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.3), m.door);
  door.position.set(0, 0.3 + 0.65, doorZ);
  g.add(door);
  const doorTop = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16, 0, Math.PI), m.door);
  doorTop.position.set(0, 0.3 + 1.3, doorZ);
  g.add(doorTop);
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 18, Math.PI), m.gold);
  frame.position.set(0, 0.3 + 1.3, doorZ + 0.02);
  g.add(frame);
  for (const s of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 0.08), m.gold);
    jamb.position.set(s * 0.5, 0.3 + 0.65, doorZ + 0.02);
    g.add(jamb);
  }
  const dc = crownMesh(0.18, 0.14);
  dc.position.set(0, 0.3 + 1.86, doorZ + 0.04);
  g.add(dc);
  // 창(홀 남쪽 면 넷)
  for (const x of [-0.95, -0.55, 0.55, 0.95]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.42), m.window);
    win.position.set(x, 0.3 + 1.6, doorZ);
    g.add(win);
  }
  // 네 귀퉁이 탑
  const tw = w / 2 - 0.38;
  const td = d / 2 - 0.42;
  for (const [x, z] of [[-tw, -td], [tw, -td], [-tw, td], [tw, td]]) {
    const front = z > 0;
    const th = front ? 3.3 : 3.9;
    const t = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, th, 12), m.ice));
    t.position.set(x, 0.3 + th / 2, z);
    g.add(t);
    const roof = cast(new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.2, 12), m.purple));
    roof.position.set(x, 0.3 + th + 0.6, z);
    g.add(roof);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.05, 6, 16), m.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.3 + th, z);
    g.add(ring);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m.gold);
    tip.position.set(x, 0.3 + th + 1.25, z);
    g.add(tip);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.34), m.window);
    win.position.set(x, 0.3 + th - 0.8, z + 0.43);
    g.add(win);
  }
  // 가운데 높은 탑(뒤쪽)과 깃발
  const kh = 4.9;
  const keep = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, kh, 14), m.ice));
  keep.position.set(0, 0.3 + kh / 2, -0.75);
  g.add(keep);
  const kroof = cast(new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.9, 14), m.purpleDark));
  kroof.position.set(0, 0.3 + kh + 0.95, -0.75);
  g.add(kroof);
  const kring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.07, 6, 20), m.gold);
  kring.rotation.x = Math.PI / 2;
  kring.position.set(0, 0.3 + kh, -0.75);
  g.add(kring);
  for (const y of [3.4, 4.3]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.42), m.window);
    win.position.set(0, 0.3 + y, -0.75 + 0.8);
    g.add(win);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), m.gold);
  pole.position.set(0, 0.3 + kh + 2.3, -0.75);
  g.add(pole);
  const flag = royalBanner(0.5, 0.5);
  flag.rotation.z = Math.PI / 2;
  flag.position.set(0.02, 0.3 + kh + 2.7, -0.75);
  g.add(flag);
  const kc = crownMesh(0.24, 0.18);
  kc.position.set(0, 0.3 + kh + 1.85, -0.75);
  g.add(kc);
  return mergeStatic(g);
}

// ───────────── 가두리 ─────────────
// 물에 뜬 검은 고리(지름 2R), 그 위 노란 난간 고리와 기둥, 물속 그물 자루, 둘레 주황 부표. root = 가두리 가운데 수면(y 0)
let NET_TEX = null;
function netTexture() {
  if (NET_TEX) return NET_TEX;
  const [c, ctx] = makeCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(30,40,52,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(64, 64);
  ctx.moveTo(64, 0);
  ctx.lineTo(0, 64);
  ctx.stroke();
  NET_TEX = canvasTexture(c, { repeat: [14, 3] });
  return NET_TEX;
}
export function makePen(R = 1.5) {
  const m = mats();
  const g = new THREE.Group();
  const ring = cast(new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 8, 40), m.float));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);
  const ring2 = cast(new THREE.Mesh(new THREE.TorusGeometry(R + 0.22, 0.09, 8, 44), m.float));
  ring2.rotation.x = Math.PI / 2;
  ring2.position.y = 0.04;
  g.add(ring2);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R + 0.11, 0.035, 6, 44), m.rail);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 0.62;
  g.add(rail);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 5), m.rail);
    st.position.set(Math.cos(a) * (R + 0.11), 0.33, Math.sin(a) * (R + 0.11));
    g.add(st);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const b = cast(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), m.buoy));
    b.position.set(Math.cos(a) * (R + 0.45), 0.05, Math.sin(a) * (R + 0.45));
    g.add(b);
  }
  // 그물 자루: 물속으로 늘어진 열린 원통(수면이 반투명이라 흐릿하게 비친다)
  const net = new THREE.Mesh(
    new THREE.CylinderGeometry(R - 0.02, R - 0.35, 1.5, 32, 1, true),
    new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.9 }),
  );
  net.position.y = -0.72;
  const out = mergeStatic(g);
  out.add(net);
  return out;
}

// 황금 가두리: 그 가두리의 뜬 고리를 금빛으로(고리 재질만 따로 떼어 칠한다)
export function setPenGold(root) {
  root.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.name !== 'penFloat') return;
    o.material = o.material.clone();
    o.material.name = 'penFloatGold';
    o.material.color.set('#d9a72c');
    o.material.metalness = 0.6;
    o.material.roughness = 0.35;
  });
}

// ───────────── 정어리 상자 ─────────────
// 얼음 깐 낮은 나무 상자(가로 1.7, 깊이 1.0). 정어리 상자 아이템은 anchor에 쌓인다. 앞(남쪽)에 '정어리' 패. root = 상자 가운데 바닥
export const SARDINE_BOX = { w: 1.7, d: 1.0, h: 0.5 };
export function makeSardineBox() {
  const m = mats();
  const g = new THREE.Group();
  const B = SARDINE_BOX;
  const floor = cast(new THREE.Mesh(new RoundedBoxGeometry(B.w, 0.1, B.d, 2, 0.03), m.woodDark));
  floor.position.y = 0.05;
  g.add(floor);
  for (const [w, d, x, z] of [[B.w, 0.09, 0, B.d / 2], [B.w, 0.09, 0, -B.d / 2], [0.09, B.d, B.w / 2, 0], [0.09, B.d, -B.w / 2, 0]]) {
    const p = cast(new THREE.Mesh(new RoundedBoxGeometry(w, B.h - 0.05, d, 2, 0.025), m.wood));
    p.position.set(x, 0.05 + (B.h - 0.05) / 2, z);
    g.add(p);
  }
  const ice = new THREE.Mesh(new RoundedBoxGeometry(B.w - 0.14, 0.1, B.d - 0.14, 2, 0.03), m.ice);
  ice.position.y = 0.16;
  g.add(ice);
  const [c, ctx] = makeCanvas(256, 96);
  roundRect(ctx, 4, 4, 248, 88, 18);
  ctx.fillStyle = '#2d5a78';
  ctx.fill();
  ctx.fillStyle = '#eef5f9';
  ctx.font = `60px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('정어리', 128, 52);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.26), new THREE.MeshStandardMaterial({ map: canvasTexture(c), roughness: 0.8 }));
  sign.position.set(0, 0.32, B.d / 2 + 0.05);
  g.add(sign);
  const out = mergeStatic(g, (o) => o === sign);
  const anchor = new THREE.Group();
  anchor.position.y = 0.21;
  out.add(anchor);
  return { root: out, anchor, redraw: () => {} };
}

// ───────────── 해체대 ─────────────
// 무거운 나무 탁자(길이 방향 z) 위에 큰 도마와 긴 칼(참치 칼). 참다랑어는 도마 위(fishAt)에 눕는다. root = 탁자 가운데 바닥
export function makeCuttingBlock(len = 2.0) {
  const m = mats();
  const g = new THREE.Group();
  const top = cast(new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.16, len, 2, 0.04), m.woodDark));
  top.position.y = 0.78;
  g.add(top);
  for (const [x, z] of [[-0.4, -len / 2 + 0.15], [0.4, -len / 2 + 0.15], [-0.4, len / 2 - 0.15], [0.4, len / 2 - 0.15]]) {
    const leg = cast(new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.72, 0.16, 1, 0.03), m.woodDark));
    leg.position.set(x, 0.36, z);
    g.add(leg);
  }
  const board = cast(new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.1, len - 0.12, 2, 0.03), m.board));
  board.position.y = 0.91;
  g.add(board);
  // 앞(동쪽) 금 띠: 왕실 해체대
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, len - 0.1), m.gold);
  band.position.set(0.535, 0.78, 0);
  g.add(band);
  const knife = new THREE.Group();
  const handle = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.05, 0.3, 1, 0.02), m.woodDark);
  handle.position.z = -0.32;
  knife.add(handle);
  const blade = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.012, 0.75, 1, 0.005), m.steel);
  blade.position.z = 0.22;
  knife.add(blade);
  knife.position.set(0.38, 0.99, 0.0);
  knife.rotation.y = 0.12;
  knife.userData.dynamic = true;
  g.add(knife);
  mergeStatic(g, (o) => o === knife || knife.children.includes(o));
  return { root: g, knife, fishAt: new THREE.Vector3(-0.05, 1.12, 0) };
}

// ───────────── 왕실 썰매 ─────────────
// 주문 썰매에 보라 방석 왕좌와 금 테, 차양 위 왕관. 왕은 seat에 앉힌다. 대뱃살 접시는 tray에 쌓인다. +x가 앞
export function makeRoyalSled() {
  const m = mats();
  const s = makeOrderSled();
  const base = s.root || s;
  const g = new THREE.Group();
  g.add(base);
  const throne = new THREE.Group();
  const seat = cast(new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.26, 0.62, 2, 0.08), m.cushion));
  seat.position.set(-0.35, 0.55, 0);
  throne.add(seat);
  const back = cast(new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.9, 0.7, 2, 0.05), m.gold));
  back.position.set(-0.7, 0.9, 0);
  throne.add(back);
  for (const z of [-0.33, 0.33]) {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.1, 0.08, 1, 0.03), m.gold);
    arm.position.set(-0.4, 0.78, z);
    throne.add(arm);
  }
  g.add(throne);
  const poleMat = m.gold;
  for (const x of [-1.0, 0.95]) {
    for (const z of [-0.5, 0.5]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.6, 6), poleMat);
      p.position.set(x, 1.15, z);
      g.add(p);
    }
  }
  const canopy = cast(new THREE.Mesh(new RoundedBoxGeometry(2.25, 0.08, 1.2, 1, 0.03), m.purple));
  canopy.position.set(0, 1.97, 0);
  g.add(canopy);
  const fringe = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 1.25), m.gold);
  fringe.position.set(0, 1.9, 0);
  g.add(fringe);
  const c = crownMesh(0.24, 0.18);
  c.position.set(0, 2.02, 0);
  g.add(c);
  // 접시 받침(썰매 앞쪽 짐칸)
  const tray = new THREE.Group();
  tray.position.set(0.55, 0.42, 0);
  g.add(tray);
  const seatAt = new THREE.Group();
  seatAt.position.set(-0.4, 0.42, 0);
  g.add(seatAt);
  mergeStatic(g, (o) => o === tray || o === seatAt || o === base || base.children.includes(o));
  return { root: g, tray, seat: seatAt };
}

// ───────────── 정어리 배 ─────────────
// 작은 빨간 고깃배: 배 밑·흰 선실·돛대와 그물 기둥. +x가 이물. root = 수면 가운데
export function makeSardineBoat() {
  const m = mats();
  const g = new THREE.Group();
  const hull = cast(new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.5, 0.95, 3, 0.18), m.red));
  hull.position.y = 0.12;
  g.add(hull);
  const bow = cast(new THREE.Mesh(new THREE.ConeGeometry(0.47, 0.8, 4, 1), m.red));
  bow.rotation.set(0, Math.PI / 4, -Math.PI / 2);
  bow.scale.set(1, 1, 0.75);
  bow.position.set(1.48, 0.15, 0);
  g.add(bow);
  const deck = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.06, 0.82, 1, 0.02), m.wood);
  deck.position.y = 0.39;
  g.add(deck);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.06, 0.97), m.white);
  stripe.position.y = 0.3;
  g.add(stripe);
  const cabin = cast(new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.55, 0.66, 2, 0.06), m.white));
  cabin.position.set(-0.55, 0.7, 0);
  g.add(cabin);
  const roof = cast(new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.08, 0.76, 1, 0.03), m.navy));
  roof.position.set(-0.55, 1.0, 0);
  g.add(roof);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.18), m.window);
  win.position.set(-0.19, 0.78, 0);
  win.rotation.y = Math.PI / 2;
  g.add(win);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 6), m.woodDark);
  mast.position.set(0.45, 1.1, 0);
  g.add(mast);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), m.woodDark);
  boom.rotation.z = Math.PI / 2 - 0.4;
  boom.position.set(0.9, 1.5, 0);
  g.add(boom);
  const flag = royalBanner(0.3, 0.3);
  flag.rotation.z = Math.PI / 2;
  flag.position.set(0.47, 1.85, 0);
  g.add(flag);
  return mergeStatic(g);
}
