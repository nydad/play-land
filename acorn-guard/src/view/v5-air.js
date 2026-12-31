// 5.0.0 다섯 판의 날씨 (docs/V5-DIRECTION.md E10): 1 낙엽, 2 한쪽으로 흐르는 먼지, 3 낮은 안개 장, 4 반딧불, 5 오르는 불티와 모닥불. 이긴 5판에는 첫눈.
// 안개만 제 묶음(그리기 한 번)이고 나머지는 이미 그려지는 fx 묶음(잎, 연기, 빛)에 몇 개를 얹는다. 폰은 반, 붐비면 더 적게.
import * as THREE from 'three';
import { place } from './instances.js';
import { mix } from '../data/mix.js';

const TAU = Math.PI * 2, wrap = (v, w) => v - w * Math.floor(v / w + 0.5);
const LEAVES = [0xb5642f, 0x94492a, 0xc58c40, 0xa8562c], SHEETS = 6;
const BRAZIER = Object.freeze({ x: 4.72, y: 1.75, z: 2.06 });

export class Air {
  constructor(scene, fx, layers) {
    this.fx = fx;
    this.snow = 0;
    const geo = layers.own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
    this.clock = { value: 0 };
    this.tint = { value: new THREE.Color('#9fb2a6') };
    this.mist = new THREE.InstancedMesh(geo, layers.own(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { clock: this.clock, tint: this.tint },
      vertexShader: 'varying vec2 p;varying vec2 at;void main(){p=uv*2.-1.;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);at=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float clock;uniform vec3 tint;varying vec2 p;varying vec2 at;
        void main(){float edge=1.-smoothstep(.35,1.,length(p));
        float n=.5+.5*sin(at.x*.55+clock*.22+1.8*sin(at.y*.38-clock*.13))*sin(at.y*.71+1.4*sin(at.x*.29+clock*.1));
        gl_FragColor=vec4(tint,edge*(.10+.34*n));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    })), SHEETS);
    this.mist.frustumCulled = false;
    this.mist.renderOrder = 3;
    this.mist.visible = false;
    this.mist.count = 0;
    scene.add(this.mist);
  }
  update(s, stage, t, focus, crowded, map) {
    const fx = this.fx, thin = crowded ? 0.35 : fx.economy ? 0.55 : 1;
    this.clock.value = t;
    this.mist.visible = stage === 3;
    // 5.2.0 더 버티기: 때가 바뀌면 판의 제 날씨가 물러나고 그때의 것이 온다 (view/v5-hours.js).
    const h = this.hours, off = h ? Math.min(1, h.moon + h.gale + h.snow + h.dawn) : 0, own = thin * (1 - 0.75 * off);
    if (stage === 1) this.leaves(t, focus, Math.round(30 * own));
    else if (stage === 2) this.dust(t, focus, Math.round(12 * own));
    else if (stage === 3) this.sheets(t, focus, fx.economy ? 3 : SHEETS);
    else if (stage === 4) this.flies(t, map, Math.round(14 * thin));
    else if (stage === 5) this.embers(t, focus, Math.round(24 * own), s.barn);
    if (h) {
      if (h.moon > 0.05 && stage !== 4) this.flies(t, map, Math.round(16 * thin * h.moon));
      if (h.gale > 0.05) this.gale(t, focus, Math.round(72 * thin * h.gale));
      if (h.dawn > 0.05) this.motes(t, focus, Math.round(22 * thin * h.dawn));
    }
    const snow = Math.max(this.snow, h?.snow ?? 0);
    if (snow > 0.02) this.flakes(t, focus, Math.round((h?.snow > this.snow ? 62 : 46) * thin), snow, h?.snow ?? 0);
  }
  // 바람: 낮게 옆으로 내닫는 잎과, 땅을 핥는 먼지 줄.
  gale(t, focus, n) {
    for (let i = 0; i < n; i++) {
      const p = i * 2.4, speed = 9 + 4 * (i % 4) / 3, x = focus.x + wrap(i * 13.79 + t * speed - focus.x, 27), z = focus.z + wrap(i * i * 3.71 + t * 1.6 + 0.7 * Math.sin(t * 2.2 + p) - focus.z, 30);
      const size = 0.13 + 0.1 * (i % 3) / 2;
      this.fx.pieces.leaf.add(place(x, 0.5 + 2.2 * (0.5 + 0.5 * Math.sin(p * 1.7 + t * 1.9)), z, size, size, size, p + t * 7, 1.4 * Math.sin(p + t * 6), p + t * 5), LEAVES[i % 4]);
      if (i % 4 === 0) for (let k = 0; k < 3; k++) this.fx.cloud(x - k * 0.9, 0.3 + 0.1 * k, z + 1.4, 0.5 + 0.22 * k, 0xc2b48c, 0.15 - 0.035 * k);
    }
  }
  // 새벽: 햇살에 뜬 금빛 티끌.
  motes(t, focus, n) {
    for (let i = 0; i < n; i++) {
      const x = focus.x + wrap(i * 11.3 + 0.8 * Math.sin(t * 0.4 + i) + t * 0.3 - focus.x, 25), z = focus.z + wrap(i * i * 4.3 - focus.z, 28), y = 0.6 + wrap(i * 0.77 + t * 0.22, 4) + 2;
      this.fx.glow(x, y, z, 0.07 + 0.05 * Math.max(0, Math.sin(t * 1.1 + i * 2.1)), 0xffd98a, 0.8);
    }
  }
  leaves(t, focus, n) {
    for (let i = 0; i < n; i++) {
      const p = i * 2.4, x = focus.x + wrap(i * 13.79 + t * 1.1 + 0.6 * Math.sin(t * 1.5 + p) - focus.x, 25), z = focus.z + wrap(i * i * 3.71 + t * 0.35 - focus.z, 30);
      const y = 3.6 + wrap(i * 0.83 - t * (0.5 + 0.08 * Math.cos(i)), 7), size = (0.13 + 0.07 * Math.sin(i * 47.7) ** 2) * Math.min(1, y * 3, Math.max(0, 7.1 - y) * 2);
      if (size > 0) this.fx.pieces.leaf.add(place(x, y, z, size, size, size, p + t * 1.7, 0.7 * Math.sin(p + t * 2.3), p + 0.8 * t), LEAVES[i % 4]);
    }
  }
  dust(t, focus, n) {
    for (let i = 0; i < n; i++) {
      const u = wrap(i * 8.3 + t * (3.1 + 0.4 * (i % 3)) - focus.x, 28), x = focus.x + u, z = focus.z + wrap(i * i * 5.13 + 0.3 * Math.sin(t + i) - focus.z, 28);
      this.fx.cloud(x, 0.35 + 0.2 * Math.sin(i * 3 + t), z, 0.5 + 0.35 * (i % 3), 0xc9ab86, 0.17 * Math.max(0, 1 - Math.abs(u) / 14));
    }
  }
  sheets(t, focus, n) {
    for (let i = 0; i < n; i++) {
      const x = focus.x + wrap(i * 9.7 + t * 0.22 - focus.x, 34), z = focus.z + wrap(i * 7.3 + 3 * Math.sin(t * 0.05 + i) - focus.z, 34);
      this.mist.setMatrixAt(i, place(x, 0.45 + 0.22 * (i % 3), z, 17 + 4 * (i % 2), 1, 9 + 2 * (i % 3), i * 0.7));
    }
    this.mist.count = n;
    this.mist.instanceMatrix.needsUpdate = true;
  }
  flies(t, map, n) {
    const b = map.bounds;
    for (let i = 0; i < n; i++) {
      const x = b.minX + 2 + mix(4401, i, 1) * (b.maxX - b.minX - 4) + 1.3 * Math.sin(t * 0.5 + i * 1.7), z = b.minZ + 2 + mix(4401, i, 2) * (b.maxZ - b.minZ - 4) + 1.1 * Math.cos(t * 0.43 + i);
      const k = Math.max(0, Math.sin(t * 1.3 + i * 2.1)) ** 2;
      if (k > 0.03) { this.fx.glow(x, 0.9 + 0.5 * Math.sin(t * 0.8 + i), z, 0.3 * k, 0xc8f07a, 0.9); this.fx.glow(x, 0.9 + 0.5 * Math.sin(t * 0.8 + i), z, 0.09, 0xf4ffc8, k); }
    }
  }
  embers(t, focus, n, b) {
    for (let i = 0; i < n; i++) {
      const u = (t * (0.13 + 0.05 * mix(5501, i, 3)) + mix(5501, i, 4)) % 1, y = 0.2 + 6.4 * u;
      const x = focus.x + wrap(i * 11.3 + 1.1 * Math.sin(t * 0.8 + i) + 2.4 * u - focus.x, 24), z = focus.z + wrap(i * i * 4.3 - 0.8 * u - focus.z, 28);
      this.fx.glow(x, y, z, (0.075 + 0.06 * (i % 3)) * (0.75 + 0.25 * Math.sin(t * 13 + i * 4)) * Math.min(1, u * 9, (1 - u) * 3), i % 4 ? 0xff7a34 : 0xffb35a, 1);
    }
    // 불꽃은 명물 모형의 것이다 (makeLandmark(5)의 화로 둘과 타는 건초). 여기서는 화로 둘레에 어린 빛만 얹는다.
    const tall = 1 + 0.9 * (this.blaze ?? 0);
    for (const side of [-1, 1]) this.fx.glow(b.x + side * BRAZIER.x, BRAZIER.y, b.z + BRAZIER.z, 0.8 + 0.07 * Math.sin(t * 9 + side), 0xff7a2a, 0.4 * tall);
  }
  flakes(t, focus, n, snow = this.snow, blow = 0) {
    for (let i = 0; i < n; i++) {
      const x = focus.x + wrap(i * 7.7 + 0.5 * Math.sin(t * 0.9 + i) + 1.3 * blow * t - focus.x, 24), z = focus.z + wrap(i * i * 2.9 + 0.2 * t - focus.z, 28), y = 4 + wrap(i * 1.31 - t * (0.75 + 0.2 * (i % 3) / 2), 8);
      const k = 0.045 + 0.025 * (i % 3);
      this.fx.pieces.snow.add(place(x, y, z, k * snow, k * snow, k * snow), 0xe9eef5);
    }
  }
  dispose() { this.mist.removeFromParent(); this.mist.dispose(); }
}
