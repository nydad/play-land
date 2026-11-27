// makeTuna()가 돌려주는 참치 대리 객체다. 그림은 장면마다 보통·황금 인스턴스 묶음 둘이 맡는다.
// root(+x가 머리) → pose → body(모델 +z를 +x로 돌린 인스턴스 대리)
// userData: { tail(rotation.y로 꼬리 휨), pose, kind:'tuna', scale, gold }
import * as THREE from 'three';
import { TunaBatch } from './tuna.js';

export const HERO_LEN = 3.4; // 크기 1일 때 월드 길이(캐릭터 키의 약 2.3배)
// 꼬리자루(매다는 점)에서 몸 중심까지, 매다는 점에서 주둥이까지
export const TUNA_HANG = HERO_LEN * 0.4;
export const TUNA_FULL = HERO_LEN * 0.9;

let BATCH = null;
let GOLD = null;

// goldCapacity는 황금 참치 묶음의 크기다. 금빛 물결에는 그물 참치 셋 중 하나가 황금이다.
// 묶음이 차면 황금 참치가 더 그려지지 않아 레이저가 빈 고리를 써는 것처럼 보인다.
export function initHeroTunas(scene, capacity = 64, goldCapacity = 16) {
  BATCH = new TunaBatch(scene, capacity);
  GOLD = new TunaBatch(scene, goldCapacity, { gold: true });
  // fresh: Game.render가 장면 행렬을 막 갱신했다(TunaBatch.update)
  return { update: (fresh = false) => { BATCH.update(fresh); GOLD.update(fresh); } };
}

class TailProxy {
  constructor(d) {
    const rot = { x: 0, z: 0 };
    Object.defineProperty(rot, 'y', {
      get: () => d.angle,
      set: (v) => {
        d.angle = v;
      },
    });
    rot.set = (x, y, z) => {
      d.angle = y;
    };
    this.rotation = rot;
  }
}

export function makeTuna(scale = 1, gold = false) {
  const batch = gold ? GOLD : BATCH;
  const root = new THREE.Object3D();
  const pose = new THREE.Object3D();
  root.add(pose);
  const body = batch.add(HERO_LEN, { speed: 9, amp: 0.35 });
  body.rotation.y = Math.PI / 2;
  pose.add(body);
  root.scale.setScalar(scale);
  root.userData = { tail: new TailProxy(body.userData.tuna), pose, kind: 'tuna', scale, gold, body, batch };
  return root;
}

// 다 쓴 참치(썰어 없어짐 등): 묶음에서 빼고 장면에서 뗀다
export function disposeTuna(root) {
  const d = root.userData;
  if (d.batch && d.body) d.batch.remove(d.body);
  root.removeFromParent();
}

