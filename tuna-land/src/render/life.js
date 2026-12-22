// 화면에 숨을 불어넣는 얇은 층들: 내리는 눈·꽃잎·불티, 등불 둘레의 빛무리, 지나간 자리의 발자국과 썰매 자국, 플레이어 발밑 고리.
// 전부 그림이다. 게임 난수(Math.random)도 벽시계도 쓰지 않고(제 난수와 dt만), 한 층이 그리기 하나다.
import * as THREE from 'three';
import { DECK_Y } from '../config.js';
import { MOOD, MOOD_PARS } from './shade.js';

const lcg = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const quad = () => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};
const layer = (geo, mat, order) => {
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = order;
  return m;
};

// ───────────── 하늘에서 내리는 것 ─────────────
// 카메라 과녁 둘레의 상자 안에서 돈다: 상자를 벗어난 알은 셰이더가 반대쪽에서 다시 들인다(CPU는 유니폼만 쓴다)
const FALL_VS = /* glsl */ `
attribute vec4 iSeed;
uniform float uTime;
uniform vec3 uCenter;
uniform vec3 uBox;
uniform vec4 uFall;   // x 양(0~1), y 떨어지는 속도, z 흔들림, w 줄기 길이(비)
uniform float uSize;
varying vec2 vP;
varying float vA;
void main() {
  float sp = 0.7 + 0.6 * iSeed.w;
  vec3 p = iSeed.xyz * uBox;
  p.y -= uTime * uFall.y * sp;
  p.x += uTime * 0.55 * sp + sin(uTime * (0.5 + iSeed.w) + iSeed.x * 40.0) * uFall.z;
  p.z += uTime * 0.25 * sp + cos(uTime * (0.4 + iSeed.y) + iSeed.z * 40.0) * uFall.z;
  p = uCenter + mod(p - uCenter, uBox) - uBox * 0.5;
  vec4 v = viewMatrix * vec4(p, 1.0);
  float on = step(fract(iSeed.x * 7.31 + iSeed.z * 3.7), uFall.x);
  float s = uSize * (0.55 + 0.9 * iSeed.y) * on;
  vec2 q = position.xy;
  vP = q;
  if (uFall.w > 0.0) {
    v.xyz += (viewMatrix * vec4(0.05, 1.0, 0.02, 0.0)).xyz * q.y * uFall.w * on + vec3(q.x * s * 0.35, 0.0, 0.0);
  } else {
    float a = uTime * (1.0 + iSeed.w * 2.0) + iSeed.y * 6.28;
    v.xy += vec2(q.x * cos(a) - q.y * sin(a) * 0.7, q.x * sin(a) + q.y * cos(a) * 0.7) * s;
  }
  // 바닥과 상자 천장에서 스르르 사라진다
  vA = smoothstep(0.0, 0.6, p.y) * smoothstep(0.5, 0.36, abs(p.y - uCenter.y) / uBox.y) * smoothstep(7.0, 13.0, -v.z);
  gl_Position = projectionMatrix * v;
}`;
const FALL_FS = /* glsl */ `
uniform vec4 uColor;
uniform vec4 uFall;
varying vec2 vP;
varying float vA;
void main() {
  float r = length(uFall.w > 0.0 ? vec2(vP.x, vP.y * 0.9) : vP);
  float a = smoothstep(1.0, 0.25, r) * vA * uColor.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor.rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ───────────── 등불의 빛무리 ─────────────
const HALO_VS = /* glsl */ `
attribute vec4 iPos;
attribute vec4 iCol;
varying vec2 vP;
varying vec4 vC;
void main() {
  vP = position.xy;
  vC = iCol;
  vec4 v = viewMatrix * vec4(iPos.xyz, 1.0);
  v.xy += position.xy * iPos.w;
  v.z += 0.35;
  gl_Position = projectionMatrix * v;
}`;
const HALO_FS = /* glsl */ `
varying vec2 vP;
varying vec4 vC;
void main() {
  float r = length(vP);
  float a = pow(max(0.0, 1.0 - r), 2.4) * 0.6 + pow(max(0.0, 1.0 - r * 2.6), 2.0) * 0.8;
  gl_FragColor = vec4(vC.rgb * a * vC.a, 1.0);
  #include <colorspace_fragment>
}`;
const HALOS = 40;

// ───────────── 발자국과 썰매 자국 ─────────────
const TRACK_VS = /* glsl */ `
attribute vec4 iPos;  // x, z, 방향(라디안), 태어난 시각
attribute vec4 iKind; // x 종류(0 발, 1 썰매 날), y 반길이, z 반너비, w 눈밭이면 1
uniform float uTime;
varying vec2 vP;
varying vec3 vK;
void main() {
  float age = uTime - iPos.w;
  float life = mix(7.0, 11.0, iKind.w);
  float k = 1.0 - clamp(age / life, 0.0, 1.0);
  vP = position.xy;
  vK = vec3(iKind.x, iKind.w, k);
  float c = cos(iPos.z), s = sin(iPos.z);
  vec2 q = position.xy * iKind.zy * step(0.001, k);
  vec3 p = vec3(iPos.x + q.x * c + q.y * s, ${(DECK_Y + 0.012).toFixed(3)}, iPos.y - q.x * s + q.y * c);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const TRACK_FS = /* glsl */ `
varying vec2 vP;
varying vec3 vK;
${MOOD_PARS}
void main() {
  float a;
  if (vK.x > 0.5) a = smoothstep(1.0, 0.55, abs(vP.x)) * smoothstep(1.0, 0.86, abs(vP.y)) * 0.75;
  else {
    float toe = length(vec2(vP.x * 1.05, (vP.y - 0.34) * 1.6));
    float heel = length(vec2(vP.x * 1.35, (vP.y + 0.6) * 2.6));
    a = max(smoothstep(1.0, 0.7, toe), smoothstep(1.0, 0.7, heel));
  }
  a *= smoothstep(0.0, 0.5, vK.z);
  // 나무 바닥에는 묻혀 온 흰 눈이, 눈밭에는 푸른 그늘이 남는다
  vec3 c = mix(vec3(0.93, 0.96, 1.0), vec3(0.42, 0.52, 0.78), vK.y);
  gl_FragColor = vec4(c * uMood[3].z, a * mix(0.34, 0.3, vK.y));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ───────────── 플레이어 발밑 ─────────────
const RING_FS = /* glsl */ `
uniform float uPulse;
varying vec2 vP;
void main() {
  float r = length(vP);
  float ring = smoothstep(0.075, 0.03, abs(r - 0.74));
  float blob = smoothstep(0.72, 0.05, r) * 0.3;
  float wave = smoothstep(0.06, 0.0, abs(r - 0.74 - uPulse * 0.26)) * (1.0 - uPulse) * 0.7;
  float a = max(ring * 0.78, wave);
  vec3 c = mix(vec3(0.03, 0.04, 0.12), vec3(1.0, 0.93, 0.62), a / max(a + blob, 1e-3));
  gl_FragColor = vec4(c, max(a, blob) * smoothstep(1.0, 0.95, r));
  #include <colorspace_fragment>
}`;

export class Life {
  constructor(game) {
    this.g = game;
    const small = game.mobile;
    const r = lcg(0x51ed270b);
    // 눈·꽃잎·비
    const n = small ? 150 : 340;
    const fall = quad();
    const seed = new Float32Array(n * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = r();
    fall.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seed, 4));
    fall.instanceCount = n;
    this.fall = layer(
      fall,
      new THREE.ShaderMaterial({
        vertexShader: FALL_VS,
        fragmentShader: FALL_FS,
        uniforms: {
          uTime: { value: 0 },
          uCenter: { value: new THREE.Vector3() },
          uBox: { value: new THREE.Vector3(34, 15, 34) },
          uFall: { value: new THREE.Vector4(0, 0.8, 0.4, 0) },
          uColor: { value: new THREE.Vector4(1, 1, 1, 0.9) },
          uSize: { value: 0.07 },
        },
        transparent: true,
        depthWrite: false,
      }),
      6,
    );
    // 빛무리
    const halo = quad();
    this.haloPos = new THREE.InstancedBufferAttribute(new Float32Array(HALOS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.haloCol = new THREE.InstancedBufferAttribute(new Float32Array(HALOS * 4), 4).setUsage(THREE.DynamicDrawUsage);
    halo.setAttribute('iPos', this.haloPos);
    halo.setAttribute('iCol', this.haloCol);
    halo.instanceCount = 0;
    this.halo = layer(halo, new THREE.ShaderMaterial({ vertexShader: HALO_VS, fragmentShader: HALO_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 5);
    // 자국
    this.cap = small ? 320 : 900;
    const track = quad();
    this.tPos = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4).fill(-1e4), 4).setUsage(THREE.DynamicDrawUsage);
    this.tKind = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    track.setAttribute('iPos', this.tPos);
    track.setAttribute('iKind', this.tKind);
    track.instanceCount = 0;
    this.track = layer(
      track,
      new THREE.ShaderMaterial({ vertexShader: TRACK_VS, fragmentShader: TRACK_FS, uniforms: { uTime: { value: 0 }, uMood: { value: MOOD } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      1,
    );
    this.cursor = 0;
    this.used = 0;
    // 발밑 고리
    this.ring = layer(
      quad().rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vP;\nvoid main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: RING_FS,
        uniforms: { uPulse: { value: 1 } },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      }),
      2,
    );
    this.ring.geometry.instanceCount = 1;
    this.ring.scale.setScalar(0.62);
    game.scene.add(this.fall, this.halo, this.track, this.ring);
    this.pulse = 1;
    this.sledAt = null;
    this.haloT = 0;
  }

  mark(x, z, yaw, kind, half, wide) {
    const i = this.cursor;
    this.cursor = (i + 1) % this.cap;
    this.used = Math.min(this.cap, this.used + 1);
    this.tPos.setXYZW(i, x, z, yaw, this.g.t);
    this.tKind.setXYZW(i, kind, half, wide, this.g.inUnion(x, z) ? 0 : 1);
    this.dirty = true;
  }

  // 사람의 한 걸음(art/survivor.js가 부른다). 화면 가까운 사람만 남긴다
  step(root, phase, size) {
    const e = root.matrixWorld.elements;
    const x = e[12];
    const z = e[14];
    const T = this.g.camTarget;
    if (Math.abs(x - T.x) > 13 || Math.abs(z - T.z) > 13) return;
    const yaw = Math.atan2(e[8], e[0]);
    const side = Math.floor(phase / Math.PI) & 1 ? 0.075 : -0.075;
    this.mark(x + Math.cos(yaw) * side * size, z - Math.sin(yaw) * side * size, yaw, 0, 0.13 * size * 0.6, 0.075 * size * 0.6);
  }

  // 썰매 날 자국: 네 뼘 지날 때마다 두 줄
  sled(pos, yaw) {
    const a = this.sledAt;
    if (!a || Math.hypot(pos.x - a.x, pos.z - a.z) > 1.4) {
      this.sledAt = { x: pos.x, z: pos.z };
      return;
    }
    const dx = pos.x - a.x;
    const dz = pos.z - a.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.3) return;
    const y = Math.atan2(dx, dz);
    for (const s of [-0.27, 0.27]) this.mark(a.x + dx / 2 + Math.cos(yaw) * s, a.z + dz / 2 - Math.sin(yaw) * s, y, 1, d * 0.56, 0.035);
    a.x = pos.x;
    a.z = pos.z;
  }

  // 발밑 고리를 한 번 튕긴다(패드를 샀을 때, 새로 태어났을 때)
  ping() {
    this.pulse = 0;
  }

  update(dt, t) {
    const g = this.g;
    const c = g.mood.cur;
    const U = this.fall.material.uniforms;
    // 눈·꽃잎·비
    const amount = g.reduceMotion ? 0 : c.fall[0];
    this.fall.visible = amount > 0.01;
    if (this.fall.visible) {
      U.uTime.value = t;
      U.uCenter.value.set(g.camTarget.x, 6.2, g.camTarget.z);
      U.uFall.value.set(amount, c.fall[1], c.fall[2], c.fall[3]);
      U.uColor.value.set(c.fallC[0], c.fallC[1], c.fallC[2], c.fall[3] > 0 ? 0.4 : 0.92);
      U.uSize.value = c.fallS[0];
    }
    // 빛무리: 켜진 등불마다 하나
    const gain = c.lamp[0];
    this.halo.visible = gain > 0.02;
    this.haloT -= dt;
    if (this.halo.visible && this.haloT <= 0) {
      this.haloT = 0.1;
      let k = 0;
      const T = g.camTarget;
      for (const l of g.mood.lamps) {
        if (k >= HALOS) break;
        if (Math.abs(l.x - T.x) > 30 || Math.abs(l.z - T.z) > 40 || (l.on && !l.on())) continue;
        const f = 0.94 + 0.06 * Math.sin(t * 7 + l.x * 3 + l.z);
        this.haloPos.setXYZW(k, l.x, l.y, l.z, (l.halo ?? 1.15) * f);
        this.haloCol.setXYZW(k, l.c[0], l.c[1], l.c[2], Math.min(1.3, l.w) * gain * 0.85 * g.mood.lit(l.x, l.z));
        k++;
      }
      this.halo.geometry.instanceCount = k;
      this.haloPos.needsUpdate = this.haloCol.needsUpdate = true;
    }
    // 자국
    this.track.material.uniforms.uTime.value = g.t;
    if (this.dirty) {
      this.dirty = false;
      this.tPos.needsUpdate = this.tKind.needsUpdate = true;
      this.track.geometry.instanceCount = this.used;
    }
    this.track.visible = this.used > 0;
    // 발밑 고리: 걷는 동안만. 배나 놀이기구 위에서는 쉰다
    const p = g.player;
    this.ring.visible = g.started && !g.pilot && p.root.visible;
    this.ring.position.set(p.x, DECK_Y + 0.02, p.z);
    this.pulse = Math.min(1, this.pulse + dt / 0.55);
    this.ring.material.uniforms.uPulse.value = this.pulse;
  }
}
