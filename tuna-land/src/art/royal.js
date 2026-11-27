// 3단계 왕실 등급(royal.js)의 그림: 돈다발 자리에 서는 작은 왕실 금고, 설비에 서는 왕실 깃발(금 기둥 + 보라 깃발 + 왕관),
// 메뉴판 위 왕관 받침, 떼어 쓰는 작은 왕관. 바닥 높이는 부르는 쪽이 root를 놓을 때 정한다(여기서는 바닥 = y 0).
// three는 물체·재질·기하를 만들 때 Math.random으로 uuid를 짓는다: 게임 난수 순서를 밀지 않게 전부 quiet 안에서 짓는다(fx.js).
// 정적인 부품은 재질별로 합친다(mergeStatic). 재질은 이 파일 안에서 나눠 쓴다(금고·깃발·왕관이 같은 금·보라)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { quiet } from '../fx.js';
import { royalBanner } from './kingdom.js';
import { mergeStatic } from './merge.js';

const MAT = {};
function mats() {
  if (MAT.ready) return MAT;
  const std = (color, rough, metal) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  // art/kingdom.js의 왕실 색과 같은 보라·금
  MAT.purple = std('#6b3fa0', 0.6, 0);
  MAT.purpleDark = std('#4b2a6e', 0.65, 0);
  MAT.gold = std('#f2c14e', 0.32, 0.75);
  MAT.ready = true;
  return MAT;
}

const cast = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// 작은 왕관(금 한 가지): 낮은 고리 + 다섯 뾰족 끝과 끝 구슬. root는 왕관 밑 가운데. 합치지 않은 묶음을 돌려준다(부르는 쪽이 합친다)
function crownParts(r, h) {
  const m = mats();
  const g = new THREE.Group();
  const band = cast(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 14), m.gold));
  band.position.y = h / 2;
  g.add(band);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = cast(new THREE.Mesh(new THREE.ConeGeometry(r * 0.26, h * 1.15, 5), m.gold));
    spike.position.set(Math.cos(a) * r * 0.86, h + h * 0.55, Math.sin(a) * r * 0.86);
    g.add(spike);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r * 0.12, 6, 4), m.gold);
    ball.position.set(Math.cos(a) * r * 0.86, h * 2.15, Math.sin(a) * r * 0.86);
    g.add(ball);
  }
  return g;
}

// 떼어 쓰는 작은 왕관(수출선 조타실 위 등)
export function makeRoyalCrown(r = 0.25) {
  return quiet(() => mergeStatic(crownParts(r, r * 0.75)));
}

// 떼어 쓰는 왕실 깃발 천 한 장(수출선 돛대 등). 위쪽 끝이 y 0, 면은 +z를 본다
export function makeRoyalPennant(w = 0.4, h = 0.55) {
  return quiet(() => royalBanner(w, h));
}

// ───────────── 왕실 금고 ─────────────
// 돈다발 자리에 지폐 더미 대신 선다: 보라 상자에 금 띠, 앞(남쪽: 카메라 쪽) 자물쇠 판, 뚜껑 위 왕관. 들어오는 지폐가 뚜껑 위로 날아들면
// 뚜껑이 살짝 들썩인다(lid: 뒤쪽 윗모서리가 경첩). root = 금고 가운데 바닥. top: 지폐가 날아드는 자리(root 기준)
const CHEST = { w: 0.74, d: 0.5, h: 0.4 };
export function makeRoyalChest() {
  return quiet(() => {
    const m = mats();
    const C = CHEST;
    const root = new THREE.Group();
    const body = cast(new THREE.Mesh(new RoundedBoxGeometry(C.w, C.h, C.d, 2, 0.05), m.purple));
    body.position.y = C.h / 2;
    root.add(body);
    for (const x of [-0.22, 0.22]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, C.h + 0.02, C.d + 0.02), m.gold);
      b.position.set(x, C.h / 2, 0);
      root.add(b);
    }
    const foot = cast(new THREE.Mesh(new THREE.BoxGeometry(C.w + 0.04, 0.06, C.d + 0.04), m.gold));
    foot.position.y = 0.03;
    root.add(foot);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.03), m.gold);
    plate.position.set(0, C.h * 0.62, C.d / 2 + 0.012);
    root.add(plate);
    // 금화 더미(뚜껑이 들썩일 때 안이 금빛으로 보인다)
    const coins = new THREE.Mesh(new THREE.BoxGeometry(C.w - 0.12, 0.04, C.d - 0.12), m.gold);
    coins.position.y = C.h;
    root.add(coins);
    const lid = new THREE.Group();
    lid.position.set(0, C.h, -C.d / 2);
    const top = cast(new THREE.Mesh(new RoundedBoxGeometry(C.w + 0.03, 0.13, C.d + 0.03, 2, 0.05), m.purpleDark));
    top.position.set(0, 0.065, C.d / 2);
    lid.add(top);
    for (const x of [-0.22, 0.22]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.135, C.d + 0.05), m.gold);
      b.position.set(x, 0.065, C.d / 2);
      lid.add(b);
    }
    const cr = crownParts(0.11, 0.08);
    cr.position.set(0, 0.13, C.d / 2);
    lid.add(cr);
    mergeStatic(lid);
    // 뚜껑은 움직인다: 몸통과 합치지 않는다
    lid.userData.dynamic = true;
    root.add(lid);
    mergeStatic(root);
    return { root, lid, top: new THREE.Vector3(0, C.h + 0.16, 0) };
  });
}

// ───────────── 왕실 깃발 ─────────────
// 금 기둥(높이 h) 끝에 왕관, 가로대에 보라 왕실 깃발(art/kingdom.js royalBanner: 금 왕관 무늬, 제비 꼬리).
// root = 기둥 밑. 부르는 쪽이 rotation.y = CAMERA.yaw로 카메라 쪽에 깃발 면을 돌린다
export function makeRoyalCrest(h = 2.3) {
  return quiet(() => {
    const m = mats();
    const g = new THREE.Group();
    const pole = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, h, 8), m.gold));
    pole.position.y = h / 2;
    g.add(pole);
    const w = 0.46;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, w + 0.1, 6), m.gold);
    arm.rotation.z = Math.PI / 2;
    arm.position.set((w + 0.1) / 2, h - 0.1, 0);
    g.add(arm);
    const cr = crownParts(0.13, 0.1);
    cr.position.y = h;
    g.add(cr);
    const ban = royalBanner(w, Math.min(0.95, h * 0.42));
    ban.position.set(w / 2 + 0.06, h - 0.12, 0);
    g.add(ban);
    // 깃발 천은 투명 알파 재질이라 합치지 않는다(royalBanner가 재질 하나를 같이 쓴다)
    return mergeStatic(g, (o) => ban.children.includes(o));
  });
}

// ───────────── 왕관 받침(간판·메뉴판 위) ─────────────
// 폭 w의 금 막대 가운데 왕관, 양 끝에 작은 왕실 깃발이 판 앞으로 늘어진다. root = 막대 밑 가운데(간판처럼 카메라를 보게 돌린다)
export function makeRoyalTopper(w = 1.2) {
  return quiet(() => {
    const m = mats();
    const g = new THREE.Group();
    const bar = cast(new THREE.Mesh(new RoundedBoxGeometry(w, 0.07, 0.09, 1, 0.02), m.gold));
    bar.position.y = 0.035;
    g.add(bar);
    const cr = crownParts(0.17, 0.13);
    cr.position.y = 0.07;
    g.add(cr);
    const bans = [];
    for (const s of [-1, 1]) {
      const b = royalBanner(0.2, 0.34);
      // 판 앞면(간판 0.05, 메뉴판 0.03)보다 앞에
      b.position.set(s * (w / 2 - 0.12), 0.0, 0.08);
      g.add(b);
      bans.push(b);
    }
    return mergeStatic(g, (o) => bans.some((b) => b.children.includes(o)));
  });
}
