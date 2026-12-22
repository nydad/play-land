// 참치 왕 차림은 3단계 대관식의 왕관(kingdom.js crownPlayer)과 4단계 개장의 밤의 왕홀이다.
// game은 단계의 끝 해금을 적용할 때 wear를 부른다. 불러온 판도 해금을 다시 적용해 같은 차림을 입는다.
// 아바타는 셰이더로 움직인다(art/survivor.js): 왕홀은 몸(엉덩이 축으로 기울고 뒤뚱이는 윗몸)을 따라간다(Kingdom.followCrown과 같은 셈).
// 장식은 quiet 안에서 지어 1~3단계 난수 차례를 지킨다.
import * as THREE from 'three';
import { HIP_Y } from './art/survivor.js';
import { quiet } from './fx.js';

// 단계 n의 끝을 열면 입는 것
export const OUTFIT_BY_STAGE = { 4: 'sceptre' };

const _e = new THREE.Euler(0, 0, 0, 'XZY');
const _q = new THREE.Quaternion();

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

const MAKE = { sceptre: sceptreMesh };

export class Outfit {
  constructor(game) {
    this.game = game;
    // 입은 것 이름 → 물체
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
    const make = MAKE[piece];
    if (!make) return;
    const o = quiet(make);
    g.player.avatar.root.add(o);
    this.parts[piece] = o;
    this.follow();
    if (animate) g.popIn(o, 0.8);
  }

  // 몸을 따라간다(Kingdom.followCrown의 몸 쪽 셈): 엉덩이(HIP_Y)를 축으로 앞으로 기울고 좌우로 뒤뚱인다
  follow() {
    const g = this.game;
    const sc = this.parts.sceptre;
    if (!sc) return;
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
    sc.position.set(0.27, 0.08, 0.05).applyQuaternion(_q);
    sc.position.y += HIP_Y;
    sc.position.multiplyScalar(k);
    sc.quaternion.copy(_q);
    sc.rotateZ(-0.18 + Math.sin(a.t * 1.3) * 0.04);
    sc.scale.setScalar(k);
  }

  update() {
    this.follow();
  }
}
