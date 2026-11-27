// 참치 왕 차림은 3단계 대관식의 왕관, 4단계 왕의 파티의 리본, 5단계 참치 나라의 날의 망토, 6단계 대연회의 왕홀로 늘어난다.
// game은 각 단계의 끝 해금을 적용할 때 wear를 부른다. 불러온 판도 해금을 다시 적용해 같은 차림을 입는다.
// 아바타는 셰이더로 움직인다(art/survivor.js): 리본은 왕관 테에 달아 머리를 따라가고, 망토·왕홀은 몸(엉덩이 축으로 기울고 뒤뚱이는 윗몸)을 따라간다
// (Kingdom.followCrown과 같은 셈). 장식은 quiet 안에서 지어 1~3단계 난수 차례를 지킨다.
import * as THREE from 'three';
import { HIP_Y, NECK_Y } from './art/survivor.js';
import { quiet, aside } from './fx.js';
import { mergeStatic } from './art/merge.js';

// 단계 n의 끝을 열면 입는 것
export const OUTFIT_BY_STAGE = { 4: 'ribbon', 5: 'cape', 6: 'sceptre' };

const _e = new THREE.Euler(0, 0, 0, 'XZY');
const _q = new THREE.Quaternion();

function ribbonMesh() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#ff5d8f', roughness: 0.5 });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat);
  g.add(knot);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 8), mat);
    loop.rotation.z = (s * Math.PI) / 2;
    loop.position.x = s * 0.075;
    g.add(loop);
  }
  // 같은 재질인 매듭과 고리 셋을 한 덩어리로 그린다. 합친 덩어리는 따로 도는 난수(fx.js aside) 안에서 짓는다.
  aside(() => mergeStatic(g, () => false, { exact: true }));
  return g;
}

function capeMesh() {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.16, 0.3, 0.5, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8);
  geo.translate(0, -0.25, 0);
  const cape = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#b3202e', roughness: 0.7, side: THREE.DoubleSide }));
  cape.castShadow = true;
  g.add(cape);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 16), new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.9 }));
  trim.rotation.x = Math.PI / 2;
  g.add(trim);
  return g;
}

function sceptreMesh() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c14e', roughness: 0.3, metalness: 0.5, emissive: '#5a3a00', emissiveIntensity: 0.2 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.5, 8), gold);
  rod.position.y = 0.25;
  g.add(rod);
  const gem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: '#4fc3ff', roughness: 0.2, metalness: 0.2, emissive: '#0b4a7a', emissiveIntensity: 0.4 }));
  gem.position.y = 0.53;
  g.add(gem);
  return g;
}

export class Outfit {
  constructor(game) {
    this.game = game;
    // 입은 것: { ribbon, cape, sceptre } → 물체
    this.parts = {};
  }

  has(piece) {
    return !!this.parts[piece];
  }

  // 입은 것의 목록(검사·차림 확인)
  list() {
    return Object.keys(this.parts);
  }

  wear(piece, animate = false) {
    const g = this.game;
    if (this.parts[piece] || !g.player) return;
    const make = piece === 'ribbon' ? ribbonMesh : piece === 'cape' ? capeMesh : piece === 'sceptre' ? sceptreMesh : null;
    if (!make) return;
    const o = quiet(make);
    // 리본은 머리를 따라가는 왕관 테 옆에 단다. 왕관이 없으면 아바타에 바로
    const crown = g.kingdom && g.kingdom.playerCrown;
    if (piece === 'ribbon' && crown) {
      o.position.set(0.2, 0.09, 0.06);
      o.rotation.y = 0.5;
      crown.add(o);
    } else g.player.avatar.root.add(o);
    this.parts[piece] = o;
    this.follow();
    if (animate) g.popIn(o, 0.8);
  }

  // 몸을 따라간다(Kingdom.followCrown의 몸 쪽 셈): 엉덩이(HIP_Y)를 축으로 앞으로 기울고 좌우로 뒤뚱인다
  follow() {
    const g = this.game;
    const cape = this.parts.cape;
    const sc = this.parts.sceptre;
    if (!cape && !sc) return;
    const a = g.player.avatar;
    const cl = (v) => Math.min(1, Math.max(0, v));
    const walk = cl(a.walk);
    const run = cl(a.walk - 1);
    const lift = cl(a.carryW - 1);
    const carry = cl(a.carryW) * (1 - lift);
    const sw = Math.sin(a.phase);
    const lean = a.lean + 0.13 * run + 0.045 * walk - 0.04 * carry;
    _q.setFromEuler(_e.set(lean, 0, sw * 0.035 * walk));
    const k = a.size;
    if (cape) {
      // 어깨(목 조금 아래) 뒤쪽에 걸고(엉덩이 축으로 몸과 같이 돈다), 달릴수록 뒤로 날린다
      cape.position.set(0, (NECK_Y - HIP_Y) * 0.92, -0.02).applyQuaternion(_q);
      cape.position.y += HIP_Y;
      cape.position.multiplyScalar(k);
      cape.quaternion.copy(_q);
      cape.rotateX(-0.12 - 0.35 * run - 0.15 * walk);
      cape.scale.setScalar(k);
    }
    if (sc) {
      sc.position.set(0.27, 0.08, 0.05).applyQuaternion(_q);
      sc.position.y += HIP_Y;
      sc.position.multiplyScalar(k);
      sc.quaternion.copy(_q);
      sc.rotateZ(-0.18 + Math.sin(a.t * 1.3) * 0.04);
      sc.scale.setScalar(k);
    }
  }

  update() {
    this.follow();
  }
}
