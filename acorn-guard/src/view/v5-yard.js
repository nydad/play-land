// 5.2.0 판 안의 곳간 마당 (docs/V5-GROWTH.md §2.2, §3): 곳간의 단계는 village.js가 세우고, 여기는 그 옆의 팻말이다.
// 기록은 저장에 있다: view.setYard({ step, best })로 화면이 건넨다 (growth.barn, growth.climb(stage)). 버티는 동안에는 막은 웨이브가 그 위로 자란다.
import { SIGN_STEPS } from '../art/v5-yard.js';

export const signOf = best => SIGN_STEPS.reduce((n, at) => best >= at ? at : n, 0);
// 남서쪽 앞마당: 길은 남쪽으로 안 온다. 5판의 말뚝담과 화로의 안쪽이다.
export const SIGN_AT = Object.freeze({ x: -3.05, z: 3.35, yaw: 0.34, s: 1.12 });

export class YardSign {
  constructor({ assets, batches, terrain, fx }) { Object.assign(this, { assets, batches, terrain, fx }); this.best = 0; this.n = 0; this.rec = null; this.age = 9; }
  clear() { if (this.rec) this.batches.remove(this.rec); this.rec = null; this.n = 0; this.age = 9; }
  // quiet: 판이 열릴 때. 그 뒤로 바뀌면 새 팻말이 박히는 것이 보인다.
  update(s, dt, on, quiet = false) {
    const n = on ? signOf(Math.max(this.best, s.grow?.climb?.best ?? 0)) : 0;
    if (n !== this.n) {
      const grown = n > this.n && !quiet;
      this.clear(); this.n = n;
      if (n) {
        const rig = this.assets.rig('makeClimbSign', n), { x, z, yaw, s: k } = SIGN_AT;
        rig.root.position.set(s.barn.x + x, this.terrain.height(x, z), s.barn.z + z); rig.root.rotation.y = yaw; rig.root.scale.setScalar(k);
        this.rec = this.batches.attach(rig, 'sign5/' + n);
        if (grown) { this.age = 0; this.told = false; }
      }
    }
    if (!this.rec) return false;
    this.age += dt;
    this.rec.rig.update({ t: s.t, pop: this.age });
    this.batches.sync(this.rec);
    if (this.told !== false || this.age < 0.26) return false;
    this.told = true;
    const x = s.barn.x + SIGN_AT.x, z = s.barn.z + SIGN_AT.z, y = this.terrain.height(x, z);
    this.fx.burst('dust', x, y + 0.2, z, 12, 0xc2a27c, 2, true); this.fx.burst('star', x, y + 1.8, z, 9, 0xffcf6e, 2.2, true); this.fx.ring(x, z, 2.1, 0xffcf6e, 0.5, 0.9, y + 0.07);
    return true;
  }
}
