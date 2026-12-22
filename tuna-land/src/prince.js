// 꼬마 왕자(뼈대): 왕실 행차가 기다리는 동안 썰매에서 뛰어내려 광장을 돌아다닌다. 데려오면 목말을 타고 와 황금 대뱃살 셋을 바친다
import * as THREE from 'three';

export class Prince {
  constructor(game, royal) {
    this.game = game;
    this.royal = royal;
    this.state = 'off';
    this.position = new THREE.Vector3();
  }

  // 썰매 밖에 있다(뛰어다니거나 목말을 탔다)
  get out() {
    return this.state === 'loose' || this.state === 'carried';
  }

  // 데리러 갈 수 있다
  get loose() {
    return this.state === 'loose';
  }

  update(dt, t) {
    void dt;
    void t;
  }

  reset() {
    this.state = 'off';
  }
}
