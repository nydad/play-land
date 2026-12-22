// 부딪침의 그림: 물기둥·먼지·빛기둥·번쩍임·충격 고리. 부드러운 조각을 그리기 두 번(바닥에 눕는 것, 화면을 보는 것)에 다 담는다.
// 전부 그림이다. 게임 난수를 쓰지 않고(제 난수) 게임이 읽는 값도 만들지 않는다. 머리 없는 판에서는 아무 일도 하지 않는다.
// 조각의 움직임은 셰이더가 태어난 시각만 보고 셈한다(CPU는 낳을 때 한 번 쓴다).
import * as THREE from 'three';
import { DECK_Y } from '../config.js';
import { MOOD, MOOD_PARS } from './shade.js';

const VS = (flat) => /* glsl */ `
attribute vec4 iPos;   // 자리, 태어난 시각
attribute vec4 iVel;   // 속도, 사는 시간
attribute vec4 iShape; // 종류, 처음 크기, 끝 크기, 세로 비(누운 것은 안 쓴다)
attribute vec4 iCol;   // 색, 더하기 비율(1이면 빛, 0이면 덮는 색)
attribute vec2 iMore;  // 중력, 진하기
uniform float uTime;
varying vec2 vP;
varying vec4 vC;
varying vec3 vK;
void main() {
  float age = uTime - iPos.w;
  float k = clamp(age / iVel.w, 0.0, 1.0);
  float on = step(0.0, age) * step(age, iVel.w);
  float e = 1.0 - (1.0 - k) * (1.0 - k) * (1.0 - k);
  // 빛기둥은 가늘어지며 꺼지고, 나머지는 커지며 흩어진다
  float s = mix(iShape.y, iShape.z, iShape.x > 2.5 && iShape.x < 3.5 ? k * k : e) * on;
  vec3 p = iPos.xyz + iVel.xyz * (iVel.w * (1.0 - exp(-2.2 * age / iVel.w)) / 2.2);
  p.y += 0.5 * iMore.x * age * age;
  vP = position.xy;
  vC = iCol;
  vK = vec3(iShape.x, k, iMore.y);
${
  flat
    ? `  vec3 w = p + vec3(position.x * s, 0.0, position.y * s);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);`
    : `  vec4 v = viewMatrix * vec4(p, 1.0);
  if (iShape.x > 1.5) {
    // 물기둥·빛기둥: 바닥에 서서 위로만 자란다
    float up = iShape.x > 2.5 ? 1.0 : sin(min(1.0, k * 1.25) * 3.14159);
    v = viewMatrix * vec4(p + vec3(0.0, (position.y * 0.5 + 0.5) * iShape.w * up * on, 0.0), 1.0);
    v.x += position.x * s;
  } else v.xy += position.xy * s;
  gl_Position = projectionMatrix * v;`
}
}`;
const FS = (flat) => /* glsl */ `
varying vec2 vP;
varying vec4 vC;
varying vec3 vK;
${MOOD_PARS}
void main() {
  float r = length(vP);
  float k = vK.y;
  float a;
  vec3 c = vC.rgb;
${
  flat
    ? `  if (vK.x < 0.5) {
    // 충격 고리: 바깥으로 갈수록 가늘어진다
    float w = mix(0.34, 0.05, k);
    a = smoothstep(w, 0.0, abs(r - (1.0 - w))) * (1.0 - k) * (1.0 - k);
  } else if (vK.x < 1.5) a = pow(max(0.0, 1.0 - r), 1.8) * (1.0 - k);
  else {
    // 물거품 자리: 속이 성기게 풀린다
    float n = sin(vP.x * 9.0 + vP.y * 4.0) * sin(vP.y * 11.0 - vP.x * 5.0);
    a = smoothstep(1.0, 0.72, r) * smoothstep(k * 1.25 - 0.25, k * 1.25 + 0.2, 0.62 + 0.38 * n - r * 0.25) * (1.0 - k) * 0.85;
  }`
    : `  if (vK.x < 0.5) {
    // 솜뭉치: 위가 밝고 아래가 그늘진다
    a = smoothstep(1.0, 0.35, r) * (1.0 - k) * (1.0 - k * 0.4);
    c *= 0.82 + 0.18 * smoothstep(-0.7, 0.5, vP.y);
  } else if (vK.x < 1.5) {
    // 번쩍임: 네 갈래 별
    vec2 q = abs(vP);
    a = (pow(max(0.0, 1.0 - r), 3.0) + 0.9 * smoothstep(0.06, 0.0, min(q.x, q.y) * (1.0 + 3.0 * r)) * (1.0 - r)) * (1.0 - k);
    a *= step(r, 1.0);
  } else if (vK.x < 2.5) {
    // 물기둥: 위로 갈수록 갈라진다
    float y = vP.y * 0.5 + 0.5;
    float jag = 0.62 + 0.3 * sin(vP.x * 14.0 + vC.r * 7.0) * y + 0.18 * sin(vP.x * 31.0) * y;
    a = smoothstep(1.0, 0.55, abs(vP.x) * (1.0 + 0.5 * y)) * smoothstep(jag, jag - 0.22, y) * (1.0 - k * k);
    c = mix(c, vec3(1.0), 0.55 * y);
  } else {
    // 빛기둥: 발치가 진하고 위로 풀린다
    float y = vP.y * 0.5 + 0.5;
    a = smoothstep(1.0, 0.0, abs(vP.x)) * (1.0 - y) * (1.0 - y * 0.3) * (1.0 - k);
  }`
}
  a = clamp(a * vK.z, 0.0, 1.0);
  if (a < 0.004) discard;
  // 덮는 색은 하늘빛의 세기를 따르고(밤에 흰 먼지가 떠 보이지 않게) 빛은 제 밝기 그대로다
  c *= mix(uMood[3].z, 1.0, vC.a);
  gl_FragColor = vec4(c * a, a * (1.0 - vC.a));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const _c = new THREE.Color();
const rgb = new Map();
const col = (h) => {
  let v = rgb.get(h);
  if (!v) rgb.set(h, (v = _c.set(h).toArray()));
  return v;
};

class Layer {
  constructor(flat, cap, order) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = {};
    for (const [k, n] of [['iPos', 4], ['iVel', 4], ['iShape', 4], ['iCol', 4], ['iMore', 2]]) {
      this.a[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n).setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, this.a[k]);
    }
    for (let i = 0; i < cap; i++) this.a.iPos.setW(i, -1e4);
    g.instanceCount = 0;
    this.cap = cap;
    this.cur = 0;
    this.used = 0;
    this.till = -1;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: VS(flat),
        fragmentShader: FS(flat),
        uniforms: { uTime: { value: 0 }, uMood: { value: MOOD } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        // 미리 곱한 색: 한 층에서 덮기와 더하기를 같이 한다
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        polygonOffset: flat,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    this.mesh.visible = false;
  }

  add(t, x, y, z, kind, s0, s1, dur, color, { vx = 0, vy = 0, vz = 0, h = 1, add = 0, grav = 0, a = 1 } = {}) {
    const i = this.cur;
    this.cur = (i + 1) % this.cap;
    this.used = Math.min(this.cap, this.used + 1);
    const c = col(color);
    this.a.iPos.setXYZW(i, x, y, z, t);
    this.a.iVel.setXYZW(i, vx, vy, vz, dur);
    this.a.iShape.setXYZW(i, kind, s0, s1, h);
    this.a.iCol.setXYZW(i, c[0], c[1], c[2], add);
    this.a.iMore.setXY(i, grav, a);
    this.till = Math.max(this.till, t + dur);
    this.dirty = true;
  }

  sync(t) {
    this.mesh.visible = t <= this.till;
    if (!this.mesh.visible) return;
    this.mesh.material.uniforms.uTime.value = t;
    if (this.dirty) {
      this.dirty = false;
      for (const k in this.a) this.a[k].needsUpdate = true;
      this.mesh.geometry.instanceCount = this.used;
    }
  }
}

const [RING, GLOW, FOAM] = [0, 1, 2];
const [PUFF, STAR, JET, PILLAR] = [0, 1, 2, 3];

export class Juice {
  constructor(game) {
    this.g = game;
    const small = game.mobile;
    this.flat = new Layer(true, small ? 48 : 96, 3);
    this.up = new Layer(false, small ? 120 : 260, 7);
    game.scene.add(this.flat.mesh, this.up.mesh);
    this.seed = 0x3c6ef372;
  }

  r() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  // 그릴 일이 없으면 true(머리 없는 판, 화면에서 먼 자리)
  off(x, z) {
    const g = this.g;
    if (g.ui.headless) return true;
    const T = g.camTarget;
    return Math.abs(x - T.x) > 26 || Math.abs(z - T.z) > 30;
  }

  ring(x, y, z, r, color = '#ffffff', { dur = 0.45, add = 0, a = 1 } = {}) {
    if (this.off(x, z)) return;
    this.flat.add(this.g.t, x, y + 0.03, z, RING, r * 0.25, r, dur, color, { add, a });
  }

  glow(x, y, z, r, color, { dur = 0.35, a = 1 } = {}) {
    if (this.off(x, z)) return;
    this.flat.add(this.g.t, x, y + 0.03, z, GLOW, r, r * 1.15, dur, color, { add: 1, a });
  }

  star(x, y, z, r, color = '#ffffff', { dur = 0.22, a = 1 } = {}) {
    if (this.off(x, z)) return;
    this.up.add(this.g.t, x, y, z, STAR, r * 0.5, r, dur, color, { add: 1, a });
  }

  // 먼지·눈가루가 둘레로 밀려난다
  puffs(x, y, z, { n = 8, r = 0.5, size = 0.3, color = '#ffffff', dur = 0.6, out = 2.2, up = 0.5, a = 0.7 } = {}) {
    if (this.off(x, z) || this.g.reduceMotion) return;
    const t = this.g.t;
    const turn = this.r() * 6.283;
    for (let i = 0; i < n; i++) {
      const h = turn + (i / n) * 6.283 + (this.r() - 0.5) * 0.5;
      const c = Math.cos(h);
      const s = Math.sin(h);
      const v = out * (0.7 + 0.6 * this.r());
      const q = size * (0.7 + 0.6 * this.r());
      this.up.add(t, x + c * r, y + q * 0.4, z + s * r, PUFF, q * 0.45, q, dur * (0.75 + 0.5 * this.r()), color, { vx: c * v, vy: up * (0.5 + this.r()), vz: s * v, a });
    }
  }

  pillar(x, y, z, { r = 0.9, h = 5, color = '#ffe08a', dur = 0.55, a = 0.9 } = {}) {
    if (this.off(x, z)) return;
    this.up.add(this.g.t, x, y, z, PILLAR, r, r * 0.12, dur, color, { h, add: 1, a });
  }

  // 물기둥: 가운데 솟는 물, 옆으로 튀는 물, 가라앉는 거품
  spray(x, z, size = 1, y = 0.02) {
    if (this.off(x, z)) return;
    const t = this.g.t;
    const q = Math.min(2.4, size);
    this.flat.add(t, x, y, z, FOAM, 0.35 * q, 1.25 * q, 1.5, '#f2fbff', { a: 0.9 });
    this.flat.add(t, x, y + 0.01, z, RING, 0.3 * q, 1.7 * q, 0.7, '#ffffff', { a: 0.8 });
    if (this.g.reduceMotion) return;
    this.up.add(t, x, y - 0.1, z, JET, 0.36 * q, 0.6 * q, 0.62, '#d9f4fb', { h: 1.9 * q, a: 0.95 });
    for (let i = 0; i < 2; i++) this.up.add(t, x + (i ? 0.34 : -0.34) * q, y - 0.1, z + (this.r() - 0.5) * 0.3, JET, 0.2 * q, 0.34 * q, 0.5, '#bfeaf5', { vx: (i ? 0.7 : -0.7) * q, h: (0.8 + 0.5 * this.r()) * q, a: 0.85 });
    for (let i = 0; i < 6; i++) {
      const h = (i / 6) * 6.283 + this.r();
      const v = (1.4 + this.r() * 1.2) * q;
      this.up.add(t, x, y + 0.1, z, PUFF, 0.1 * q, 0.26 * q, 0.55, '#f4fdff', { vx: Math.cos(h) * v, vy: (3 + this.r() * 2) * q, vz: Math.sin(h) * v, grav: -9, a: 0.8 });
    }
  }

  // 무거운 것이 바닥에 앉는다: 고리와 먼지. r: 그 물건의 반지름
  land(x, z, r = 0.8, y = DECK_Y) {
    if (this.off(x, z)) return;
    this.ring(x, y, z, r * 1.9, '#fff6e0', { dur: 0.5, a: 0.75 });
    this.puffs(x, y, z, { n: Math.min(16, 7 + Math.round(r * 4)), r: r * 0.8, size: 0.24 + r * 0.16, out: 1.6 + r, color: '#f7f3ea' });
  }

  update() {
    const t = this.g.t;
    this.flat.sync(t);
    this.up.sync(t);
  }
}
