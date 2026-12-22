// 참치랜드 놀이공원의 그림: 문의 전구 글자, 고래 나루, 매표소와 튀는 동전, 등 줄, 풍선 수레와 야시장 노점, 꽃·얼음 조각, 달 모양 사진 자리,
// 회전그네 무대, 하늘열차 역·궤도·열차, 물기둥·튜브 자리, 별 등, 눈 위의 홈.
//
// 그리기 수를 아낀다: 움직이지 않는 것은 정점 색 한 덩어리(Kit → 메시 하나), 전구는 전부 인스턴스 한 묶음(Bulbs)이다.
// 이 파일은 난수를 쓰지 않는다. three의 uuid 난수는 부르는 쪽(rides.js)이 quiet 안에서 부른다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DECK_Y } from '../config.js';
import { frameAt, makeFrame } from '../track.js';
import { MOOD, MOOD_PARS } from '../render/shade.js';
import { merge, lathe, smoothProfile, sphere, capsule } from './geo.js';
import { vcolor, mixHex, propMaterial } from './props.js';
import { PAL } from './palette.js';

// 자리. 광장은 캠프 울타리(z 14.5) 남쪽, 문은 x -4.0..-1.2
export const PARK = {
  rect: { x0: -10, x1: 15, z0: 14.5, z1: 36 },
  plaza: [1, 24],
  gate: { x0: -4, x1: -1.2, z: 14.5 },
  letters: [[-8.2, 17.2], [-6.0, 17.2], [0.8, 17.2], [3.0, 17.2]],
  whale: [-17.5, 26.5],
  jetty: { x0: -13.1, x1: -9.6, z0: 25.4, z1: 27.6 },
  swing: [6.2, 23.8],
  station: { x0: -1.6, x1: 6.6, z0: 34.0, z1: 35.7 },
  booths: [[-7.6, 23.6], [0.4, 20.4], [-3.4, 33.2]],
  photo: [-2, 30.4],
};

export const TONE = {
  coral: '#ff6a5e',
  amber: '#ffb938',
  mint: '#2fc4ae',
  violet: '#8d72ff',
  sky: '#5cc4ff',
  pink: '#ff94c2',
  cream: '#fff2d8',
  navy: '#2c3570',
  night: '#3c4688',
  wood: PAL.wood,
  woodDark: PAL.woodDark,
  snow: '#eef3fb',
  gold: '#ffcf4a',
};
const BULB_TONES = ['#ff6d62', '#ffd152', '#63d6ff', '#86ffa8', '#ff9ade'];

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

const box = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r1, r0, h, n);

// ───────────── 조각 모음 ─────────────
// 조각 하나하나를 정점 색으로 칠해 모으고 마지막에 메시 하나로 합친다. 전구·등불·막는 자리도 같은 자리 변환을 거쳐 같이 모은다
export class Kit {
  constructor() {
    this.geos = [];
    this.bulbs = [];
    this.lamps = [];
    this.blocks = [];
    this.starts = [];
    this.base = new THREE.Matrix4();
    this.scale = 1;
  }

  place(x, y, z, ry = 0, s = 1) {
    this.base.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.setScalar(s));
    this.scale = s;
    this.starts.push([this.geos.length, x, z]);
    return this;
  }

  // 자리(place)마다 나눈 조각들: 하나씩 튀어나오게 할 때 쓴다. 원점이 그 자리의 바닥이다
  parts() {
    return this.starts.flatMap(([from, x, z], i) => {
      const to = i + 1 < this.starts.length ? this.starts[i + 1][0] : this.geos.length;
      if (to === from) return [];
      const k = new Kit();
      k.geos = this.geos.slice(from, to).map((g) => g.clone().translate(-x, 0, -z));
      k.origin = [x, z];
      return [k];
    });
  }

  // color: 색 하나, 또는 (p, n) → [색, 밝기]
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    vcolor(geo, typeof color === 'function' ? color : () => [color, 1]);
    geo.applyMatrix4(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.setScalar(1)));
    geo.applyMatrix4(this.base);
    this.geos.push(geo);
    return this;
  }

  bulb(x, y, z, r, color, o = {}) {
    _v.set(x, y, z).applyMatrix4(this.base);
    this.bulbs.push({ x: _v.x, y: _v.y, z: _v.z, r: r * this.scale, c: color, ...o });
    return this;
  }

  lamp(x, y, z, o = {}) {
    _v.set(x, y, z).applyMatrix4(this.base);
    this.lamps.push({ x: _v.x, y: _v.y, z: _v.z, ...o });
    return this;
  }

  block(x, z, r) {
    _v.set(x, 0, z).applyMatrix4(this.base);
    this.blocks.push({ x: _v.x, z: _v.z, r });
    return this;
  }

  geometry() {
    const g = merge(this.geos);
    g.deleteAttribute('uv');
    return g;
  }
}

const solid = (geo) => {
  const m = new THREE.Mesh(geo, propMaterial({ roughness: 0.72 }));
  m.castShadow = m.receiveShadow = true;
  return m;
};
export const kitMesh = (kit) => solid(kit.geometry());

// 두 점 사이의 막대(줄·난간·기둥)
function rod(kit, a, b, r, color, n = 6) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const g = cyl(r, r, len, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  kit.add(g, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

// 별(두께 있는 다섯 꼭짓점): 표지·등·장식이 같이 쓴다. 바깥 반지름 r, 앞은 +z
function starGeometry(r = 1, depth = 0.4, inner = 0.52) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const q = i % 2 ? r * inner : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: depth * 0.4, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: r * 0.13, bevelOffset: -r * 0.1, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -depth * 0.2);
  return g;
}

// 통통한 물고기 한 마리(앞이 +x, 길이 2). 간판·얼음 조각·열차 머리가 같이 쓴다
function fishParts(kit, tint, x, y, z, s, { ry = 0, rz = 0, belly = tint, fin = tint, eye = true } = {}) {
  const hold = kit.base.clone();
  const held = kit.scale;
  kit.base.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)));
  const body = lathe(smoothProfile([[0.02, -0.86], [0.16, -0.7], [0.36, -0.2], [0.42, 0.2], [0.34, 0.62], [0.16, 0.92], [0.0, 1.0]], 14), 12);
  body.rotateZ(-Math.PI / 2);
  body.scale(1, 1, 0.74);
  kit.add(body, (p) => [mixHex(belly, tint, THREE.MathUtils.smoothstep(p.y, -0.16, 0.1)), 1]);
  for (const k of [1, -1]) {
    const f = new THREE.SphereGeometry(0.36, 8, 5);
    f.scale(1, 0.4, 0.22);
    kit.add(f, fin, -1.0, k * 0.2, 0, 0, 0, k * -0.85);
  }
  const top = new THREE.ConeGeometry(0.2, 0.4, 4);
  top.scale(1, 1, 0.3);
  kit.add(top, fin, 0.0, 0.5, 0, 0, 0, 0.5);
  if (eye) for (const k of [1, -1]) kit.add(sphere(0.075, 8, 6), '#1b2030', 0.6, 0.1, k * 0.2);
  kit.base.copy(hold);
  kit.scale = held;
}

// ───────────── 전구 ─────────────
// 전구 하나 = 카메라를 보는 판 하나. 가운데는 유리알(낮에도 색이 읽힌다), 둘레는 더하기로 번지는 빛(밤에 커진다: MOOD의 빛 배율을 따른다).
// 모양 셈이 전부 셰이더라 수백 개도 그리기 한 번, 삼각형 둘씩이다. 멀리서 점이 깜빡이지 않게 화면에서 한 화소보다 작아지지 않는다
export const BULB = { steady: 0, twinkle: 1, chase: 2, halo: 3 };
const BULB_VS = /* glsl */ `
attribute vec4 iPos;
attribute vec4 iCol;
attribute vec2 iFx;
uniform vec4 uMood[${MOOD.length / 4}];
varying vec2 vQ;
varying vec3 vCol;
varying vec3 vK;
void main() {
  float t = uMood[0].z;
  float w = 1.0;
  if (iFx.y > 0.5 && iFx.y < 1.5) w = 0.7 + 0.3 * sin(t * 2.4 + iFx.x * 6.28);
  if (iFx.y > 1.5 && iFx.y < 2.5) w = 0.45 + 0.55 * smoothstep(-0.2, 0.3, sin(iFx.x * 6.28 - t * 5.0));
  vec4 mv = modelViewMatrix * vec4(iPos.xyz, 1.0);
  float d = -mv.z;
  float r = max(iPos.w, d * 0.0011) * step(0.001, iPos.w);
  float halo = 6.0;
  mv.xyz += normalize(-mv.xyz) * iPos.w * 1.1;
  mv.xy += position.xy * r * halo;
  vQ = position.xy * halo;
  vCol = iCol.rgb;
  float fog = smoothstep(uMood[3].x, uMood[3].y, d) * uMood[2].w;
  vK = vec3(iCol.a * w, fog, iFx.y > 2.5 ? 1.0 : 0.0);
  gl_Position = projectionMatrix * mv;
}`;
const BULB_FS = /* glsl */ `
uniform vec4 uMood[${MOOD.length / 4}];
varying vec2 vQ;
varying vec3 vCol;
varying vec3 vK;
void main() {
  float q = length(vQ);
  float aa = fwidth(q);
  float glow = clamp((uMood[0].y - 0.7) * 0.62, 0.1, 1.15);
  float core = (1.0 - smoothstep(1.0 - aa, 1.0 + aa, q)) * (1.0 - vK.z);
  float n = sqrt(max(0.0, 1.0 - q * q));
  vec3 glass = vCol * mix(0.42, 0.95, n) * uMood[3].z;
  glass += vec3(0.75) * (1.0 - smoothstep(0.12, 0.34, length(vQ - vec2(-0.32, 0.38)))) * uMood[3].z;
  vec3 col = glass * mix(0.35, 1.0, vK.x) + (vCol * 1.5 + 0.55 * n) * vK.x * glow;
  col = mix(col, uMood[2].rgb, vK.y);
  float h = max(0.0, 1.0 - q / 6.0);
  vec3 halo = vCol * (h * h * h * 0.62) * vK.x * glow * (1.0 - vK.y * 0.7) * (1.0 - core);
  gl_FragColor = vec4(col * core + halo, core);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Bulbs {
  constructor(scene, cap = 900) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.fx = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2);
    g.setAttribute('iPos', this.pos);
    g.setAttribute('iCol', this.col);
    g.setAttribute('iFx', this.fx);
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: BULB_VS,
        fragmentShader: BULB_FS,
        uniforms: { uMood: { value: MOOD } },
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.cap = cap;
    this.n = 0;
    this.free = [];
    scene.add(this.mesh);
  }

  // 전구 하나를 달고 번호를 돌려준다. { x, y, z, r, c, on, phase, mode }
  add(b) {
    const i = this.free.length ? this.free.pop() : this.n < this.cap ? this.n++ : -1;
    if (i < 0) return -1;
    this.move(i, b.x, b.y, b.z, b.r);
    _c.set(b.c);
    this.col.setXYZW(i, _c.r, _c.g, _c.b, b.on ?? 1);
    this.fx.setXY(i, b.phase ?? 0, b.mode ?? BULB.steady);
    this.fx.needsUpdate = true;
    this.mesh.geometry.instanceCount = this.n;
    return i;
  }

  move(i, x, y, z, r = this.pos.getW(i)) {
    if (i < 0) return;
    this.pos.setXYZW(i, x, y, z, r);
    this.pos.needsUpdate = true;
  }

  setOn(i, on) {
    if (i < 0) return;
    this.col.setW(i, on);
    this.col.needsUpdate = true;
  }

  drop(i) {
    if (i < 0) return;
    this.move(i, 0, -50, 0, 0);
    this.free.push(i);
  }
}

// ───────────── 문의 글자 ─────────────
// 획을 [-1, 1] 네모 안의 꺾은선으로 적는다. 간판은 획마다 통통한 크림색 관 + 관 위의 전구 줄
const GLYPH = {
  참: [[[-0.34, 0.96], [-0.34, 0.8]], [[-0.8, 0.62], [0.12, 0.62]], [[-0.34, 0.6], [-0.42, 0.34], [-0.82, 0.08]], [[-0.3, 0.36], [0.1, 0.08]], [[0.5, 0.98], [0.5, -0.02]], [[0.5, 0.48], [0.88, 0.48]], [[-0.52, -0.26], [0.62, -0.26], [0.62, -0.92], [-0.52, -0.92], [-0.52, -0.26]]],
  치: [[[-0.34, 0.92], [-0.34, 0.7]], [[-0.86, 0.46], [0.2, 0.46]], [[-0.32, 0.44], [-0.44, -0.1], [-0.88, -0.72]], [[-0.3, -0.06], [0.2, -0.72]], [[0.66, 0.96], [0.66, -0.92]]],
  랜: [[[-0.86, 0.88], [-0.14, 0.88], [-0.14, 0.5], [-0.84, 0.5], [-0.84, 0.1], [-0.08, 0.1]], [[0.24, 0.94], [0.24, -0.04]], [[0.24, 0.46], [0.66, 0.46]], [[0.7, 0.98], [0.7, -0.16]], [[-0.52, -0.3], [-0.52, -0.88], [0.76, -0.88]]],
  드: [[[0.66, 0.84], [-0.66, 0.84], [-0.66, 0.0], [0.7, 0.0]], [[-0.92, -0.6], [0.92, -0.6]]],
};
export const LETTERS = ['참', '치', '랜', '드'];
const PLATE = [TONE.coral, TONE.amber, TONE.mint, TONE.violet];
const SIGN = { y: 3.18, half: 0.92, tilt: -0.42, turn: -0.2 };

// 글자 기둥 하나. lit이면 색과 불이 들어온 간판, 아니면 아직 잠든 간판(남빛 판에 희미한 획). 기둥 밑동이 원점
export function letterKit(i, lit) {
  const kit = new Kit();
  const tone = lit ? PLATE[i] : '#56608f';
  // 사탕 지팡이 기둥: 나선 줄무늬
  kit.add(new THREE.CylinderGeometry(0.1, 0.12, 2.5, 12, 16), (p) => [Math.sin(Math.atan2(p.z, p.x) * 2 + p.y * 7) > 0 ? TONE.cream : tone, 1], 0, 1.25, 0);
  kit.add(cyl(0.42, 0.3, 0.26, 12), TONE.night, 0, 0.13, 0);
  const cap = sphere(0.36, 12, 6);
  cap.scale(1, 0.32, 1);
  kit.add(cap, TONE.snow, 0, 0.27, 0);
  // 판은 뒤로 눕히고 화면 쪽(남서)으로 조금 돌린다: 내려다보는 화면에서 글자가 눌려 보이지 않는다
  kit.base.multiply(_m.compose(_v.set(0, SIGN.y, 0.06), _q.setFromEuler(_e.set(SIGN.tilt, SIGN.turn, 0, 'YXZ')), _s.setScalar(1)));
  const w = SIGN.half * 2 + 0.5;
  kit.add(box(w, w, 0.16, 0.34), lit ? TONE.gold : '#6d76a4', 0, 0, -0.03);
  kit.add(box(w - 0.2, w - 0.2, 0.2, 0.3), tone, 0, 0, 0);
  const r = 0.125;
  let run = 0;
  for (const line of GLYPH[LETTERS[i]]) {
    const pts = line.map(([x, y]) => [x * SIGN.half, y * SIGN.half]);
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1];
      const [bx, by] = pts[k];
      const len = Math.hypot(bx - ax, by - ay);
      const g = capsule(r, len, 3, 8);
      g.scale(1, 1, 0.7);
      kit.add(g, lit ? TONE.cream : '#8791bd', (ax + bx) / 2, (ay + by) / 2, 0.12, 0, 0, Math.atan2(by - ay, bx - ax) - Math.PI / 2);
      const n = Math.max(1, Math.round(len / 0.2));
      for (let j = k === 1 ? 0 : 1; j <= n; j++) {
        const f = j / n;
        kit.bulb(ax + (bx - ax) * f, ay + (by - ay) * f, 0.22, 0.052, lit ? '#ffd989' : '#9aa6d8', { on: lit ? 1 : 0, phase: run, mode: BULB.steady });
        run += 0.07;
      }
    }
  }
  // 테두리를 도는 불
  const e = w / 2 - 0.06;
  const rim = 28;
  for (let k = 0; k < rim; k++) {
    const a = (k / rim) * Math.PI * 2;
    // 둥근 네모(초타원)를 따라
    const c = Math.cos(a);
    const s = Math.sin(a);
    const q = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (-1 / 5) * e;
    kit.bulb(c * q, s * q, 0.08, 0.05, lit ? mixHex(PLATE[i], '#ffffff', 0.35) : '#7d88ba', { on: lit ? 1 : 0, phase: k / 4, mode: BULB.chase });
  }
  if (lit) kit.lamp(0, 0, 1.3, { w: 0.8, r: 5.5, c: [1, 0.7, 0.4] });
  kit.base.identity();
  kit.block(0, 0, 0.42);
  return kit;
}

// ───────────── 광장 소품 ─────────────
const POST_H = 3.5;
function lampPost(kit, [x, z]) {
  const h = POST_H;
  kit.place(x, 0, z);
  kit.add(cyl(0.22, 0.16, 0.22, 10), TONE.navy, 0, 0.11, 0);
  kit.add(cyl(0.075, 0.055, h, 8), TONE.night, 0, h / 2, 0);
  kit.add(new THREE.TorusGeometry(0.13, 0.035, 5, 12), TONE.gold, 0, h * 0.62, 0, Math.PI / 2);
  kit.add(cyl(0.05, 0.2, 0.14, 10), TONE.navy, 0, h + 0.02, 0);
  kit.add(cyl(0.2, 0.03, 0.18, 10), TONE.navy, 0, h + 0.52, 0);
  kit.bulb(0, h + 0.27, 0, 0.21, '#ffcf7d', { mode: BULB.steady });
  // 빛 자리는 등보다 낮게: 발밑에 따뜻한 웅덩이가 진다
  kit.lamp(0, 2.3, 0, { w: 1.2, r: 7, c: [1, 0.62, 0.28] });
  kit.block(0, 0, 0.24);
}

// 두 등 기둥 [x, z] 사이에 늘어진 등 줄
function festoon(kit, a, b, sag = 0.7) {
  kit.place(0, 0, 0);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(4, Math.round(len / 1.1));
  const at = (t) => [a[0] + (b[0] - a[0]) * t, POST_H - 0.1 - sag * 4 * t * (1 - t), a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i < n; i++) rod(kit, at(i / n), at((i + 1) / n), 0.02, '#4a4460', 4);
  const m = Math.round(len / 0.52);
  for (let i = 1; i < m; i++) {
    const p = at(i / m);
    kit.bulb(p[0], p[1] - 0.1, p[2], 0.088, BULB_TONES[i % 5], { mode: BULB.twinkle, phase: i * 0.37 });
  }
}

// 매표소: 줄무늬 고깔 지붕의 작은 창구. 동전은 앞의 쟁반에 쌓인다(Coins)
export const TRAY = [0, 0.86, 0.72];
function ticketBooth(kit, x, z, tone, ry) {
  kit.place(x, 0, z, ry);
  kit.add(box(1.5, 0.24, 1.4, 0.06), TONE.navy, 0, 0.12, 0);
  kit.add(box(1.34, 0.7, 1.16, 0.08), tone, 0, 0.55, 0);
  // 창구 안쪽은 따뜻한 불빛
  kit.add(box(1.16, 0.86, 0.9, 0.04), '#ffd995', 0, 1.28, -0.06);
  kit.add(box(1.34, 0.1, 1.16, 0.04), TONE.cream, 0, 0.93, 0);
  for (const k of [-1, 1]) for (const q of [-1, 1]) kit.add(box(0.13, 0.95, 0.13, 0.03), TONE.cream, k * 0.6, 1.36, q * 0.5);
  kit.add(box(0.8, 0.08, 0.5, 0.03), TONE.gold, TRAY[0], TRAY[1] - 0.06, TRAY[2]);
  // 지붕: 물결 처마를 두른 고깔
  const roof = lathe([[1.06, 1.76], [1.1, 1.84], [0.72, 2.16], [0.3, 2.62], [0.05, 3.0]], 16);
  roof.computeVertexNormals();
  const stripe = (p) => [Math.floor(((Math.atan2(p.z, p.x) + Math.PI) / (Math.PI * 2)) * 16 - 0.001) % 2 ? tone : TONE.cream, 1];
  kit.add(roof.index ? roof.toNonIndexed() : roof, stripe);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    const f = cyl(0.19, 0.19, 0.05, 10);
    f.rotateX(Math.PI / 2);
    kit.add(f, i % 2 ? TONE.cream : tone, Math.cos(a) * 1.04, 1.74, Math.sin(a) * 1.04, 0, Math.PI / 2 - a);
    if (i % 2) kit.bulb(Math.cos(a) * 1.12, 1.62, Math.sin(a) * 1.12, 0.06, '#ffd27a', { mode: BULB.chase, phase: i / 4 });
  }
  kit.add(starGeometry(0.26, 0.16), TONE.gold, 0, 3.16, 0);
  kit.bulb(0, 3.16, 0, 0.12, '#ffd76a', { mode: BULB.halo });
  // 표: 창구 위에 비스듬히 붙은 표 한 장
  kit.add(box(0.74, 0.34, 0.06, 0.05), TONE.cream, 0, 1.62, 0.56, -0.25, 0, 0.12);
  kit.add(starGeometry(0.12, 0.08), tone, 0, 1.62, 0.6, -0.25);
  kit.lamp(0, 1.9, 1.2, { w: 0.55, r: 3.6, c: [1, 0.72, 0.4] });
  kit.block(0, 0, 0.92);
}

// 풍선 수레: 색색의 풍선 다발이 광장 어디서나 보인다
function balloonCart(kit, x, z, ry) {
  kit.place(x, 0, z, ry);
  kit.add(box(1.25, 0.5, 0.8, 0.1), TONE.sky, 0, 0.62, 0);
  kit.add(box(1.32, 0.1, 0.88, 0.04), TONE.cream, 0, 0.9, 0);
  for (const k of [-1, 1]) {
    const w = cyl(0.3, 0.3, 0.08, 14);
    w.rotateX(Math.PI / 2);
    kit.add(w, TONE.woodDark, -0.3, 0.3, k * 0.45);
    const hub = cyl(0.1, 0.1, 0.12, 8);
    hub.rotateX(Math.PI / 2);
    kit.add(hub, TONE.gold, -0.3, 0.3, k * 0.45);
  }
  rod(kit, [0.62, 0.7, 0.3], [1.1, 0.95, 0.3], 0.04, TONE.woodDark);
  rod(kit, [0.62, 0.7, -0.3], [1.1, 0.95, -0.3], 0.04, TONE.woodDark);
  rod(kit, [1.1, 0.95, -0.34], [1.1, 0.95, 0.34], 0.045, TONE.woodDark);
  const cols = [TONE.coral, TONE.amber, TONE.mint, TONE.violet, TONE.pink, TONE.sky, '#fff2d8', TONE.coral, TONE.amber, TONE.mint];
  const spots = [[0, 3.5, 0], [0.52, 3.2, 0.1], [-0.5, 3.24, 0.16], [0.1, 3.05, 0.52], [-0.08, 3.12, -0.5], [0.36, 2.74, 0.42], [-0.42, 2.72, -0.3], [-0.36, 2.68, 0.5], [0.46, 2.7, -0.36], [0.02, 2.58, 0.02]];
  spots.forEach(([bx, by, bz], i) => {
    const b = sphere(0.31, 12, 9);
    b.scale(1, 1.16, 1);
    kit.add(b, (p, n) => [mixHex(cols[i], '#ffffff', Math.max(0, n.y * 0.5 + n.x * -0.3 - 0.35) * 0.9), 1], bx, by, bz);
    rod(kit, [bx, by - 0.36, bz], [0, 1.0, 0], 0.011, '#8a86a8', 3);
  });
  kit.block(0.1, 0, 0.8);
}

// 야시장 노점: 물결 차양 아래 따뜻한 전구 줄, 지붕 위에 파는 것이 크게 앉아 있다. 앞은 +z
const STALLS = { fish: TONE.coral, cone: TONE.pink, cocoa: TONE.mint, candy: TONE.violet };
function stall(kit, kind, x, z, ry) {
  const tone = STALLS[kind];
  kit.place(x, 0, z, ry);
  kit.add(box(2.1, 0.82, 0.8, 0.07), TONE.wood, 0, 0.41, 0.1);
  for (const k of [-0.7, 0, 0.7]) kit.add(box(0.56, 0.56, 0.06, 0.04), tone, k, 0.42, 0.52);
  kit.add(box(2.24, 0.1, 0.96, 0.04), TONE.cream, 0, 0.86, 0.12);
  kit.add(box(2.1, 1.1, 0.1, 0.04), '#a8674e', 0, 1.3, -0.72);
  for (const k of [-1, 1]) {
    rod(kit, [k * 1.0, 0, -0.68], [k * 1.0, 2.36, -0.68], 0.055, TONE.woodDark);
    rod(kit, [k * 1.0, 0.8, 0.5], [k * 1.0, 2.0, 0.5], 0.05, TONE.woodDark);
  }
  // 차양: 뒤가 높은 줄무늬 천, 앞자락은 물결
  for (let i = 0; i < 8; i++) {
    const cx = -1.05 + i * 0.3;
    const col = i % 2 ? TONE.cream : tone;
    kit.add(box(0.31, 0.07, 1.62, 0.02), col, cx, 2.17, 0.02, 0.27);
    const f = cyl(0.152, 0.152, 0.05, 10);
    f.rotateX(Math.PI / 2);
    kit.add(f, col, cx, 1.93, 0.82);
    if (i % 2) kit.bulb(cx, 1.76, 0.8, 0.066, '#ffcf7a', { mode: BULB.twinkle, phase: i * 0.21 });
  }
  const snow = sphere(1, 12, 6);
  snow.scale(0.62, 0.12, 0.4);
  kit.add(snow, TONE.snow, -0.5, 2.38, -0.4, 0.27);
  if (kind === 'fish') {
    fishParts(kit, '#e09a4a', 0.1, 2.86, 0, 0.66, { rz: 0.12, belly: '#ffc879', fin: '#c9782f' });
    for (let i = 0; i < 4; i++) fishParts(kit, '#d98f3f', -0.72 + i * 0.46, 1.0, 0.2, 0.2, { belly: '#f6bd6c', fin: '#c47a34', eye: false });
  } else if (kind === 'cone') {
    kit.add(cyl(0.05, 0.36, 0.8, 12), '#e6ad64', 0.05, 2.76, 0);
    kit.add(sphere(0.38, 12, 9), '#ffd3e4', 0.05, 3.24, 0);
    kit.add(sphere(0.29, 12, 9), '#bff0e2', 0.05, 3.66, 0);
    kit.add(sphere(0.1, 8, 6), TONE.coral, 0.05, 3.98, 0);
    for (let i = 0; i < 4; i++) kit.add(sphere(0.13, 8, 6), ['#ffd3e4', '#bff0e2', '#fff2c4', '#d9c8ff'][i], -0.66 + i * 0.42, 1.02, 0.2);
  } else if (kind === 'cocoa') {
    kit.add(cyl(0.3, 0.4, 0.68, 14), TONE.cream, 0, 2.8, 0);
    kit.add(cyl(0.35, 0.35, 0.05, 14), '#7a4630', 0, 3.13, 0);
    for (const [a, b] of [[-0.12, 0.08], [0.14, -0.04], [0.02, 0.17]]) kit.add(box(0.17, 0.12, 0.17, 0.05), '#ffffff', a, 3.19, b);
    kit.add(new THREE.TorusGeometry(0.18, 0.055, 6, 12), TONE.cream, 0.42, 2.8, 0);
    kit.add(starGeometry(0.17, 0.08), TONE.coral, 0, 2.8, 0.36);
    for (let i = 0; i < 4; i++) kit.add(cyl(0.1, 0.13, 0.24, 10), i % 2 ? TONE.coral : TONE.cream, -0.66 + i * 0.42, 1.02, 0.2);
  } else {
    rod(kit, [0, 2.2, 0], [0, 2.8, 0], 0.045, TONE.cream);
    for (const [a, b, c, r] of [[0, 3.16, 0, 0.42], [-0.3, 3.02, 0.06, 0.28], [0.3, 3.04, 0.04, 0.29], [0.06, 3.46, 0.02, 0.28], [0, 2.94, 0.2, 0.26]]) kit.add(sphere(r, 12, 9), '#ffb3da', a, b, c);
    for (let i = 0; i < 4; i++) {
      rod(kit, [-0.66 + i * 0.42, 0.9, 0.2], [-0.66 + i * 0.42, 1.1, 0.2], 0.02, TONE.cream, 4);
      kit.add(sphere(0.16, 8, 6), ['#ffb3da', '#b9d8ff', '#fff0b8', '#ffb3da'][i], -0.66 + i * 0.42, 1.24, 0.2);
    }
  }
  kit.lamp(0, 1.7, 1.0, { w: 0.85, r: 5, c: [1, 0.68, 0.36] });
  kit.block(-0.55, 0, 0.62).block(0.55, 0, 0.62);
}

// 꽃밭: 눈 속에 핀 동백. 둥근 돌테 안에 큼직한 꽃송이가 소복하다. 색 점이 광장 바닥을 살린다
function flowerBed(kit, x, z, r, tones) {
  kit.place(x, 0, z);
  const n = Math.round(r * 12);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const st = sphere(0.2, 7, 5);
    st.scale(1, 0.8, 0.8);
    kit.add(st, i % 3 ? '#b9c3dc' : TONE.snow, Math.cos(a) * r, 0.12, Math.sin(a) * r, 0, -a + Math.PI / 2);
  }
  const bush = sphere(1, 16, 7);
  bush.scale(r * 0.94, 0.42, r * 0.94);
  kit.add(bush, (p, q) => [mixHex('#1f6b52', '#4fae74', THREE.MathUtils.clamp(q.y, 0, 1)), 1], 0, 0.08, 0);
  const m = Math.round(r * r * 15);
  for (let i = 0; i < m; i++) {
    const q = Math.sqrt((i + 0.4) / m) * r * 0.84;
    const a = i * 2.39996;
    const y = 0.08 + 0.42 * Math.sqrt(Math.max(0, 1 - (q / (r * 0.94)) ** 2)) + 0.05;
    const tone = tones[i % tones.length];
    const f = sphere(0.17, 8, 5);
    f.scale(1, 0.62, 1);
    kit.add(f, (p) => [mixHex(tone, '#ffffff', THREE.MathUtils.clamp(p.y * 4 - 0.1, 0, 0.45)), 1], Math.cos(a) * q, y, Math.sin(a) * q);
    kit.add(sphere(0.06, 6, 4), TONE.gold, Math.cos(a) * q, y + 0.1, Math.sin(a) * q);
  }
  kit.block(0, 0, r + 0.1);
}

// 얼음 조각: 받침 위로 뛰어오르는 참치
const iceTone = (p, n) => [mixHex('#7fc0ea', '#e9fbff', THREE.MathUtils.clamp(n.y * 0.5 + 0.55, 0, 1)), 1];
function iceTuna(kit, x, z) {
  kit.place(x, 0, z, -0.3);
  kit.add(cyl(0.95, 0.8, 0.3, 8), TONE.snow, 0, 0.15, 0);
  kit.add(cyl(0.62, 0.5, 0.5, 8), iceTone, 0, 0.52, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    kit.add(new THREE.ConeGeometry(0.2, 0.8, 5), iceTone, Math.cos(a) * 0.42, 0.95, Math.sin(a) * 0.36, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
  }
  const from = kit.geos.length;
  fishParts(kit, '#8fd0f4', 0, 1.95, 0, 0.98, { rz: 0.75, belly: '#f0fcff', fin: '#6fb6e6' });
  for (let i = from; i < kit.geos.length - 2; i++) kit.geos[i].computeVertexNormals();
  kit.bulb(0, 0.9, 0.2, 0.3, '#7fe0ff', { mode: BULB.halo });
  kit.lamp(0, 1.2, 0.9, { w: 0.5, r: 4, c: [0.35, 0.8, 1] });
  kit.block(0, 0, 0.95);
}

// 초승달 사진 자리: 달님이를 닮은 달 걸상. 둘레의 전구가 밤에 달 모양으로 떠 있다
function moonSeat(kit, x, z, ry) {
  kit.place(x, 0, z, ry);
  kit.add(cyl(1.35, 1.2, 0.26, 20), TONE.navy, 0, 0.13, 0);
  kit.add(cyl(1.18, 1.14, 0.06, 20), TONE.violet, 0, 0.28, 0);
  // 바깥 원과 안쪽 원 사이의 초승달(열린 쪽이 오른쪽 위)
  const R = 1.35;
  const s = new THREE.Shape();
  const outer = [];
  const N = 30;
  const a0 = 0.95;
  const a1 = a0 + Math.PI * 1.34;
  for (let i = 0; i <= N; i++) outer.push([Math.cos(a0 + ((a1 - a0) * i) / N) * R, Math.sin(a0 + ((a1 - a0) * i) / N) * R]);
  const [ex, ey] = outer[N];
  const [sx, sy] = outer[0];
  // 안쪽 호: 두 끝을 잇는 더 큰 원
  const mx = (ex + sx) / 2;
  const my = (ey + sy) / 2;
  const half = Math.hypot(ex - sx, ey - sy) / 2;
  const nx = mx / Math.hypot(mx, my);
  const ny = my / Math.hypot(mx, my);
  const off = 0.18;
  const r2 = Math.hypot(half, off);
  const cx = mx + nx * off;
  const cy = my + ny * off;
  outer.forEach(([px, py], i) => s[i ? 'lineTo' : 'moveTo'](px, py));
  const b0 = Math.atan2(ey - cy, ex - cx);
  let b1 = Math.atan2(sy - cy, sx - cx);
  if (b1 > b0) b1 -= Math.PI * 2;
  for (let i = 1; i < 20; i++) {
    const b = b0 + ((b1 - b0) * i) / 20;
    s.lineTo(cx + Math.cos(b) * r2, cy + Math.sin(b) * r2);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelOffset: -0.06, bevelSegments: 2, curveSegments: 1 });
  g.translate(0, 0, -0.18);
  kit.add(g, (p) => [mixHex('#ffd257', '#fff3bf', THREE.MathUtils.clamp((p.y + 1.3) / 2.4, 0, 1)), 1], 0, 1.62, 0);
  // 졸린 눈과 볼
  kit.add(new THREE.TorusGeometry(0.1, 0.028, 5, 10, Math.PI), '#6b4a2c', -0.86, 1.68, 0.3, 0, 0, Math.PI);
  kit.add(sphere(0.09, 8, 5), TONE.pink, -0.78, 1.46, 0.27);
  for (let i = 1; i < N; i += 1) kit.bulb(outer[i][0] * 1.06, 1.62 + outer[i][1] * 1.06, 0.16, 0.06, '#ffe59a', { mode: BULB.chase, phase: i / 5 });
  rod(kit, [0.72, 2.75, 0], [0.72, 2.2, 0], 0.014, TONE.cream, 4);
  kit.add(starGeometry(0.24, 0.16), TONE.gold, 0.72, 2.02, 0);
  kit.bulb(0.72, 2.02, 0.1, 0.13, '#ffe08a', { mode: BULB.halo });
  kit.lamp(0.2, 1.8, 1.1, { w: 0.8, r: 5, c: [1, 0.8, 0.45] });
  kit.block(0, 0, 1.2);
}

function bench(kit, x, z, ry) {
  kit.place(x, 0, z, ry);
  for (let i = 0; i < 2; i++) kit.add(box(1.7, 0.09, 0.24, 0.03), i ? TONE.wood : PAL.woodLight, 0, 0.5, -0.13 + i * 0.27);
  kit.add(box(1.7, 0.3, 0.08, 0.03), TONE.wood, 0, 0.84, -0.3, -0.15);
  for (const k of [-0.68, 0.68]) kit.add(box(0.1, 0.5, 0.5, 0.03), TONE.navy, k, 0.25, 0);
  kit.block(-0.5, 0, 0.42).block(0.5, 0, 0.42);
}

// ── 묶음: 친구가 하나 늘 때마다 이 순서로 선다 ──
// 등 기둥 자리. 등 줄은 두 글자로 잇는다
const POSTS = { a: [-9.2, 20.4], b: [-4.9, 19.2], c: [-0.8, 18.2], d: [-9.2, 30.2], e: [-4.6, 27.4], f: [0.6, 28.2], g: [12.0, 18.6], h: [11.8, 24.6], i: [12.0, 30.4], j: [6.4, 30.8], k: [-8.6, 35.0], l: [9.8, 34.8] };
// 문 안쪽 뜰과 고래 나루
function kitWest() {
  const k = new Kit();
  for (const p of ['a', 'b', 'c', 'd', 'e', 'f']) lampPost(k, POSTS[p]);
  for (const [p, q] of ['ab', 'bc', 'ad', 'de', 'ef', 'be']) festoon(k, POSTS[p], POSTS[q]);
  ticketBooth(k, ...PARK.booths[0], TONE.coral, -0.35);
  balloonCart(k, -6.4, 30.4, 0.5);
  bench(k, -8.4, 22.0, 0.9);
  bench(k, -2.2, 23.4, 0.3);
  flowerBed(k, -2.4, 26.6, 0.85, [TONE.coral, TONE.pink, '#fff2d8']);
  iceTuna(k, -2.9, 20.9);
  // 나루: 판자, 물에 박힌 말뚝, 밧줄 난간, 끝의 별 등
  const J = PARK.jetty;
  k.place(0, 0, 0);
  const n = Math.round((J.x1 - J.x0) / 0.36);
  for (let i = 0; i < n; i++) {
    const w = (J.x1 - J.x0) / n;
    k.add(box(w - 0.04, 0.12, J.z1 - J.z0 + ((i * 7) % 3) * 0.06, 0.03), i % 3 ? TONE.wood : PAL.woodLight, J.x0 + w * (i + 0.5), 0.03, (J.z0 + J.z1) / 2);
  }
  for (const z of [J.z0 + 0.05, J.z1 - 0.05]) {
    const tops = [];
    for (const x of [J.x0 + 0.1, (J.x0 + J.x1) / 2, J.x1 - 0.1]) {
      k.add(cyl(0.12, 0.12, 2.6, 8), TONE.woodDark, x, -0.44, z);
      k.add(sphere(0.15, 8, 6), TONE.snow, x, 0.88, z);
      tops.push([x, 0.68, z]);
    }
    for (let i = 1; i < 3; i++) {
      const mid = [(tops[i - 1][0] + tops[i][0]) / 2, 0.5, z];
      rod(k, tops[i - 1], mid, 0.04, PAL.rope, 5);
      rod(k, mid, tops[i], 0.04, PAL.rope, 5);
    }
    k.add(starGeometry(0.26, 0.16), TONE.gold, J.x0 + 0.1, 1.24, z, 0, -0.6);
    k.bulb(J.x0 + 0.1, 1.24, z, 0.15, '#ffdf8a', { mode: BULB.halo });
    k.blocks.push({ x0: J.x0, x1: J.x1, z0: z - 0.1, z1: z + 0.1 });
  }
  k.lamp(J.x0 + 0.4, 1.4, (J.z0 + J.z1) / 2, { w: 0.8, r: 6, c: [1, 0.74, 0.4] });
  return k;
}

// 회전그네 무대와 야시장
function kitEast() {
  const k = new Kit();
  const [sx, sz] = PARK.swing;
  k.place(sx, 0, sz);
  k.add(cyl(3.0, 2.9, 0.22, 40), TONE.navy, 0, 0.11, 0);
  const top = new THREE.CylinderGeometry(2.76, 2.82, 0.12, 40, 1).toNonIndexed();
  k.add(top, (p) => [Math.floor(((Math.atan2(p.z, p.x) + Math.PI) / (Math.PI * 2)) * 16) % 2 ? TONE.mint : '#ffe9c4', 1], 0, 0.28, 0);
  k.add(new THREE.TorusGeometry(2.88, 0.09, 6, 48), TONE.gold, 0, 0.26, 0, Math.PI / 2);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    k.bulb(Math.cos(a) * 2.98, 0.3, Math.sin(a) * 2.98, 0.085, i % 2 ? '#ffd76a' : '#7dffd8', { mode: BULB.chase, phase: i / 5 });
  }
  k.lamp(0, 1.2, 3.4, { w: 0.8, r: 7, c: [0.45, 1, 0.8] });
  k.block(0, 0, 3.0);
  for (const p of ['g', 'h', 'i', 'j']) lampPost(k, POSTS[p]);
  for (const [p, q] of ['gh', 'hi', 'ij', 'cg', 'fj']) festoon(k, POSTS[p], POSTS[q], 0.85);
  ticketBooth(k, ...PARK.booths[1], TONE.mint, 0.1);
  stall(k, 'fish', 13.6, 20.6, -Math.PI / 2 + 0.25);
  stall(k, 'cone', 13.8, 23.8, -Math.PI / 2 + 0.2);
  stall(k, 'cocoa', 13.8, 27.0, -Math.PI / 2 + 0.2);
  stall(k, 'candy', 13.5, 30.2, -Math.PI / 2 + 0.3);
  bench(k, 10.6, 27.6, -0.9);
  flowerBed(k, 9.4, 31.2, 0.95, [TONE.violet, TONE.pink, '#fff2d8']);
  return k;
}

// 역과 사진 자리
function kitSouth() {
  const k = new Kit();
  const S = PARK.station;
  const cx = (S.x0 + S.x1) / 2;
  const cz = (S.z0 + S.z1) / 2;
  const w = S.x1 - S.x0;
  k.place(cx, 0, cz);
  k.add(box(w, 0.5, S.z1 - S.z0, 0.08), TONE.navy, 0, 0.25, 0);
  for (let i = 0; i < 10; i++) k.add(box(w / 10 - 0.05, 0.1, S.z1 - S.z0 - 0.1, 0.03), i % 2 ? '#ffd9b0' : TONE.cream, -w / 2 + (w / 10) * (i + 0.5), 0.53, 0);
  k.add(box(2.2, 0.26, 0.5, 0.05), TONE.violet, 0, 0.13, -1.0);
  // 물결 지붕: 비늘이 겹친 듯한 차양
  const posts = [-w / 2 + 0.3, 0, w / 2 - 0.3];
  for (const x of posts) {
    k.add(cyl(0.1, 0.08, 2.9, 8), TONE.cream, x, 1.95, -0.62);
    k.add(sphere(0.13, 8, 6), TONE.gold, x, 0.66, -0.62);
  }
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 12; i++) {
      const sx2 = -w / 2 + (w / 12) * (i + 0.5 + (r % 2 ? 0.25 : -0.25));
      const g = sphere(0.46, 10, 5);
      g.scale(0.94, 0.2, 1);
      k.add(g, [TONE.violet, '#b49cff', TONE.pink][r], sx2, 3.46 - r * 0.13, -0.74 + r * 0.52, 0.24);
    }
  }
  for (let i = 0; i < 15; i++) k.bulb(-w / 2 + (w * (i + 0.5)) / 15, 2.98, 0.78, 0.08, i % 2 ? '#ffd76a' : '#ff9ade', { mode: BULB.chase, phase: i / 4 });
  // 간판: 지붕 위의 긴 산갈치
  fishParts(k, '#dfe8f6', -0.4, 4.0, -0.4, 0.62, { belly: '#ffffff', fin: TONE.coral });
  k.add(starGeometry(0.3, 0.18), TONE.gold, 1.2, 4.06, -0.4);
  k.bulb(1.2, 4.06, -0.3, 0.14, '#ffe08a', { mode: BULB.halo });
  k.lamp(-1.8, 2.6, 0.6, { w: 0.85, r: 6, c: [1, 0.6, 0.75] });
  k.lamp(2.2, 2.6, 0.6, { w: 0.85, r: 6, c: [1, 0.72, 0.4] });
  for (const x of posts) k.block(x, -0.62, 0.2);
  ticketBooth(k, ...PARK.booths[2], TONE.violet, 0.15);
  moonSeat(k, ...PARK.photo, -0.25);
  for (const p of ['k', 'l']) lampPost(k, POSTS[p]);
  for (const [p, q] of ['dk', 'jl', 'il']) festoon(k, POSTS[p], POSTS[q]);
  bench(k, -7.2, 33.4, 0.3);
  flowerBed(k, 12.2, 33.8, 0.9, [TONE.coral, TONE.amber, '#fff2d8']);
  return k;
}

export const KITS = [kitWest, kitEast, kitSouth];

// ───────────── 동전 ─────────────
// 매표소 쟁반에 쌓인 동전. 놀이기구가 한 바퀴 돌 때마다 몇 닢이 튀어 올라 쌓인다
export class Coins {
  constructor(scene, trays, cap = 60) {
    const g = cyl(0.12, 0.12, 0.045, 12);
    vcolor(g, (p, n) => [Math.abs(n.y) > 0.5 ? '#ffd455' : '#e29a1f', 1]);
    g.deleteAttribute('uv');
    this.mesh = new THREE.InstancedMesh(g, propMaterial({ roughness: 0.35, metalness: 0.25 }), cap);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.trays = trays;
    this.list = [];
    this.cap = cap;
    this.per = Math.floor(cap / 3);
  }

  // n번 쟁반에 k닢
  pop(n, k = 4) {
    const T = this.trays[n];
    if (!T) return;
    for (let i = 0; i < k; i++) {
      const c = { n, t: -i * 0.09, x: T[0], y: T[1], z: T[2], up: 0.9 + (i % 3) * 0.18, spin: i * 1.7 };
      this.list.push(c);
    }
    // 쟁반이 차면 묵은 동전부터 치운다(금고로 갔다)
    let have = this.list.filter((c) => c.n === n).length;
    for (let i = 0; i < this.list.length && have > this.per; i++) {
      if (this.list[i].n !== n) continue;
      this.list.splice(i--, 1);
      have--;
    }
    this.seat();
  }

  // 쌓인 자리: 쟁반 위 다섯 무더기
  seat() {
    const at = [0, 0, 0];
    for (const c of this.list) {
      const k = at[c.n]++;
      const s = k % 5;
      c.sx = [-0.26, 0, 0.26, -0.13, 0.13][s];
      c.sz = s < 3 ? 0.06 : -0.12;
      c.sy = Math.floor(k / 5) * 0.05;
    }
    this.moving = true;
  }

  update(dt) {
    if (!this.moving) return;
    this.moving = false;
    this.list.forEach((c, i) => {
      c.t += dt;
      const k = Math.max(0, Math.min(1, c.t / 0.55));
      if (k < 1) this.moving = true;
      const y = c.sy + c.up * 4 * k * (1 - k) + (k <= 0 ? -0.5 : 0);
      _e.set(k < 1 ? c.spin + k * 14 : 0, 0, 0);
      _m.compose(_v.set(c.x + c.sx, c.y + y, c.z + c.sz), _q.setFromEuler(_e), _s.setScalar(k <= 0 ? 0.001 : 1));
      this.mesh.setMatrixAt(i, _m);
    });
    this.mesh.count = this.list.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ───────────── 별 등 ─────────────
// 놀이기구 길에 떠 있는 별 등. 지나가며 주우면 차례로 높아지는 소리가 난다(rides.js)
export class Lanterns {
  constructor(scene, bulbs, cap = 24) {
    const g = merge([
      vcolor(starGeometry(0.42, 0.2), (p, n) => [n.z > 0.5 || n.z < -0.5 ? '#ffe27a' : '#ffb52e', 1]),
      vcolor(cyl(0.05, 0.05, 0.16, 6).translate(0, 0.47, 0), () => ['#fff2d8', 1]),
    ]);
    g.deleteAttribute('uv');
    const mat = propMaterial({ roughness: 0.4, emissive: '#ff9a1e', emissiveIntensity: 0.4 });
    this.mesh = new THREE.InstancedMesh(g, mat, cap);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.bulbs = bulbs;
    this.cap = cap;
    this.items = [];
  }

  // spots: [{ x, y, z }]
  set(spots) {
    this.clear();
    this.items = spots.slice(0, this.cap).map((p, i) => ({ ...p, i, got: 0, halo: this.bulbs.add({ ...p, r: 0.26, c: '#9c7426', mode: BULB.halo, phase: i }) }));
    this.mesh.count = this.items.length;
    this.mesh.visible = this.items.length > 0;
  }

  clear() {
    for (const l of this.items) this.bulbs.drop(l.halo);
    this.items = [];
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  // (x, y, z)에서 r 안에 든 등을 주워 돌려준다(없으면 null)
  touch(x, y, z, r) {
    for (const l of this.items) {
      if (l.got) continue;
      if ((l.x - x) ** 2 + ((l.y - y) * 0.7) ** 2 + (l.z - z) ** 2 > r * r) continue;
      l.got = 1e-6;
      return l;
    }
    return null;
  }

  // eye: 보는 눈의 자리. 별은 늘 얼굴을 이쪽으로 두고 까딱이다가 주우면 핑 돈다(옆으로 서면 네모 조각으로 보인다)
  update(dt, t, eye) {
    if (!this.items.length) return;
    for (const l of this.items) {
      if (l.got) l.got += dt;
      const k = Math.min(1, l.got / 0.4);
      const s = l.got ? (1 + k * 0.9) * (1 - k) : 1;
      const y = l.y + Math.sin(t * 2 + l.i) * 0.1 + k * 0.9;
      _e.set(0, Math.atan2(eye.x - l.x, eye.z - l.z) + Math.sin(t * 1.9 + l.i) * 0.45 + k * 9, Math.sin(t * 1.3 + l.i) * 0.14);
      _m.compose(_v.set(l.x, y, l.z), _q.setFromEuler(_e), _s.setScalar(Math.max(0.001, s)));
      this.mesh.setMatrixAt(l.i, _m);
      this.bulbs.move(l.halo, l.x, y, l.z, 0.26 * s);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ───────────── 놀이기구 발판 ─────────────
// 바닥에서 도는 별 고리. 서 있으면 테두리가 찬다. 놀이기구 셋이 그리기 한 번을 나눠 쓴다
export class RidePads {
  constructor(scene, cap = 3) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iPos', this.pos);
    g.setAttribute('iCol', this.col);
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: { uMood: { value: MOOD } },
        vertexShader: /* glsl */ `
attribute vec4 iPos; attribute vec4 iCol; varying vec2 vQ; varying vec4 vC;
void main() { vQ = position.xz; vC = iCol; gl_Position = projectionMatrix * viewMatrix * vec4(iPos.xyz + position * iPos.w, 1.0); }`,
        fragmentShader: /* glsl */ `
${MOOD_PARS}
varying vec2 vQ; varying vec4 vC;
void main() {
  float r = length(vQ);
  float aa = fwidth(r);
  float t = uMood[0].z;
  float ring = smoothstep(0.80 - aa, 0.80, r) * (1.0 - smoothstep(0.94, 0.94 + aa, r));
  float a = atan(vQ.x, vQ.y) / 6.28318 + 0.5;
  float fill = step(a, vC.a);
  float s = t * 0.5;
  vec2 q = mat2(cos(s), -sin(s), sin(s), cos(s)) * vQ;
  float an = atan(q.x, q.y);
  float sec = 1.25664;
  float w = abs(mod(an + sec * 0.5, sec) - sec * 0.5) / (sec * 0.5);
  float star = 1.0 - smoothstep(-aa, aa, r - mix(0.46, 0.215, w));
  float disc = 1.0 - smoothstep(0.80 - aa, 0.80, r);
  float wave = smoothstep(0.35, 0.0, abs(fract(t * 0.5) * 0.9 - r)) * disc;
  vec3 c = mix(vC.rgb * 0.42, vC.rgb, wave * 0.6);
  c = mix(c, mix(vC.rgb, vec3(1.0, 0.95, 0.75), fill), ring);
  c = mix(c, vec3(1.0, 0.95, 0.80), star);
  float al = max(max(ring, star), disc * 0.72);
  gl_FragColor = vec4(moodFog(c * uMood[3].z * (1.0 + 0.25 * uMood[0].y * max(star, ring))), al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
  }

  set(i, x, y, z, r, color) {
    this.pos.setXYZW(i, x, y, z, r);
    _c.set(color);
    this.col.setXYZW(i, _c.r, _c.g, _c.b, 0);
    this.pos.needsUpdate = this.col.needsUpdate = true;
    this.mesh.geometry.instanceCount = Math.max(this.mesh.geometry.instanceCount, i + 1);
  }

  size(i, r) {
    this.pos.setW(i, r);
    this.pos.needsUpdate = true;
  }

  charge(i, k) {
    if (Math.abs(this.col.getW(i) - k) < 0.004) return;
    this.col.setW(i, k);
    this.col.needsUpdate = true;
  }
}

// ───────────── 고래 물기둥 ─────────────
// 밑동이 넓고 허리가 가는 물기둥과 꼭대기에서 우산처럼 떨어지는 물. set(높이)로 솟고 가라앉는다
export function makeColumn() {
  const R = [[0.95, 0], [0.62, 0.08], [0.5, 0.3], [0.52, 0.6], [0.66, 0.86], [0.92, 1]];
  const col = lathe(R, 20);
  const crown = lathe([[0.9, 0], [1.5, 0.22], [2.05, 0.02], [2.35, -0.55], [2.45, -1.2]], 26);
  const tag = (g, k) => {
    g.setAttribute('aCrown', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1));
    return g;
  };
  tag(col, 0);
  tag(crown, 1);
  const n0 = col.attributes.position.count;
  const g = new THREE.BufferGeometry();
  for (const [k, s] of [['position', 3], ['uv', 2], ['aCrown', 1]]) {
    const a = new Float32Array((n0 + crown.attributes.position.count) * s);
    a.set(col.attributes[k].array, 0);
    a.set(crown.attributes[k].array, n0 * s);
    g.setAttribute(k, new THREE.BufferAttribute(a, s));
  }
  g.setIndex([...col.index.array, ...Array.from(crown.index.array, (i) => i + n0)]);
  const u = { uMood: { value: MOOD }, uH: { value: 0.01 }, uK: { value: 0 } };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: u,
      vertexShader: /* glsl */ `
attribute float aCrown; varying vec2 vUv; varying float vCr; varying float vY; varying vec3 vN; uniform float uH; uniform float uK; uniform vec4 uMood[${MOOD.length / 4}];
void main() {
  vUv = uv; vCr = aCrown; vec3 p = position;
  float t = uMood[0].z;
  if (aCrown > 0.5) { p.xz *= 0.35 + 0.65 * uK; p.y = p.y * uK + uH; }
  else { float a = atan(p.x, p.z); p.xz *= (1.0 + 0.09 * sin(a * 5.0 + p.y * uH * 1.3 - t * 9.0)) * mix(0.6, 1.0, uK); p.y *= uH; }
  vY = p.y;
  vN = normalize(normalMatrix * vec3(position.x, 0.3, position.z));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: /* glsl */ `
${MOOD_PARS}
varying vec2 vUv; varying float vCr; varying float vY; varying vec3 vN;
float cH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float cN(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float w = 20.0;
  return mix(mix(cH(vec2(mod(i.x, w), i.y)), cH(vec2(mod(i.x + 1.0, w), i.y)), f.x), mix(cH(vec2(mod(i.x, w), i.y + 1.0)), cH(vec2(mod(i.x + 1.0, w), i.y + 1.0)), f.x), f.y); }
void main() {
  float t = uMood[0].z;
  float n = vCr > 0.5 ? cN(vec2(vUv.x * 20.0, vUv.y * 2.6 - t * 3.0)) : cN(vec2(vUv.x * 20.0, vY * 0.8 - t * 7.0));
  float hole = vCr > 0.5 ? smoothstep(0.35, 1.0, vUv.y) * 0.95 : 0.0;
  if (n < hole * 0.72) discard;
  vec3 c = mix(vec3(0.10, 0.52, 0.80), vec3(0.42, 0.86, 0.95), step(0.34, n));
  c = mix(c, vec3(0.95, 1.0, 1.0), step(0.55, n));
  c *= 0.72 + 0.34 * vN.y + 0.22 * abs(vN.z);
  c *= mix(0.55, 1.0, uMood[3].z) + 0.05 * uMood[0].y;
  gl_FragColor = vec4(moodFog(c), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  return {
    mesh,
    set(h) {
      mesh.visible = h > 0.05;
      u.uH.value = Math.max(0.01, h);
      u.uK.value = Math.min(1, h / 2.5);
    },
  };
}

// 물기둥 위의 튜브 자리(여덟 자리). 한가운데 그물에 앉는다. 자리 반지름 SEAT_R
export const SEAT_R = 1.02;
export function makeTube() {
  const k = new Kit();
  // 줄무늬는 조각을 따로 이어 붙인다: 꼭짓점 색을 섞으면 경계가 번져 때처럼 보인다
  for (let i = 0; i < 12; i++) {
    const arc = new THREE.TorusGeometry(1.42, 0.4, 14, 5, Math.PI / 6);
    arc.rotateX(Math.PI / 2);
    k.add(arc, i % 2 ? TONE.cream : TONE.coral, 0, 0, 0, 0, (i * Math.PI) / 6);
  }
  k.add(cyl(1.2, 1.2, 0.08, 24), TONE.cream, 0, -0.16, 0);
  k.add(starGeometry(0.72, 0.06), TONE.mint, 0, -0.1, 0, -Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    k.add(new THREE.TorusGeometry(0.16, 0.045, 5, 10, Math.PI), TONE.navy, Math.cos(a) * 1.42, 0.36, Math.sin(a) * 1.42, 0, -a);
  }
  k.add(starGeometry(0.3, 0.2), TONE.gold, 0, 0.12, 1.9, -0.6);
  return kitMesh(k);
}

// ───────────── 하늘열차 궤도 ─────────────
// 레일 둘·등뼈·받침목·기둥을 길이 순서로 짠다: 그리는 범위(reveal)만 늘리면 앞에서부터 착착 놓이는 것처럼 보인다
const RAIL = { half: 0.38, r: 0.085, spine: 0.16, drop: 0.32 };
export function makeTrack(track, ground = () => DECK_Y) {
  const { path, posts } = track;
  const n = Math.round(path.length / 0.5 / 2) * 2;
  const P = [];
  const N = [];
  const C = [];
  const I = [];
  const cuts = [0];
  const f = makeFrame();
  const g0 = makeFrame();
  const tone = (s) => _c.set(TONE.coral).lerp(new THREE.Color(s < 0.5 ? TONE.amber : TONE.violet), s < 0.5 ? s * 2 : 1).lerp(new THREE.Color(TONE.mint), s < 0.5 ? 0 : (s - 0.5) * 2);
  const cream = new THREE.Color('#fff4e2');
  // 단면 k각형 관의 한 마디(a 틀에서 b 틀까지)
  const tube = (a, b, off, down, r, k, col) => {
    const base = P.length / 3;
    for (const q of [a, b]) {
      for (let i = 0; i < k; i++) {
        const an = (i / k) * Math.PI * 2;
        const cx = Math.cos(an);
        const cy = Math.sin(an);
        for (const c of ['x', 'y', 'z']) {
          P.push(q.p[c] + q.r[c] * (off + cx * r) + q.u[c] * (cy * r - down));
          N.push(q.r[c] * cx + q.u[c] * cy);
        }
        C.push(col.r, col.g, col.b);
      }
    }
    for (let i = 0; i < k; i++) {
      const j = (i + 1) % k;
      I.push(base + i, base + k + i, base + j, base + j, base + k + i, base + k + j);
    }
  };
  const bar = (q, w, h, d, down, col) => {
    const at = [];
    for (const [x, y, z] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) at.push(['x', 'y', 'z'].map((c) => q.p[c] + q.r[c] * x * w + q.u[c] * (y * h - down) + q.d[c] * z * d));
    for (const [ids, ax, sg] of [[[3, 2, 6, 7], 'u', 1], [[0, 4, 5, 1], 'u', -1], [[4, 7, 6, 5], 'd', 1], [[0, 1, 2, 3], 'd', -1], [[1, 5, 6, 2], 'r', 1], [[0, 3, 7, 4], 'r', -1]]) {
      const base = P.length / 3;
      for (const i of ids) {
        P.push(...at[i]);
        N.push(q[ax].x * sg, q[ax].y * sg, q[ax].z * sg);
        C.push(col.r, col.g, col.b);
      }
      I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  };
  const poles = posts.map((p) => ({ x: p[0], z: p[1], y: p[2], s: p[3] }));
  let next = 0;
  const lamps = [];
  frameAt(track, 0, g0);
  for (let i = 0; i < n; i++) {
    const s0 = (i / n) * path.length;
    const s1 = ((i + 1) / n) * path.length;
    const a = i % 2 ? f : g0;
    const b = i % 2 ? g0 : f;
    frameAt(track, s1, b);
    const col = tone(i / n).clone();
    tube(a, b, -RAIL.half, 0, RAIL.r, 5, cream);
    tube(a, b, RAIL.half, 0, RAIL.r, 5, cream);
    tube(a, b, 0, RAIL.drop, RAIL.spine, 6, col);
    // 받침목은 한 칸씩 띄우고 등뼈보다 밝게: 촘촘하고 어두우면 외곽선에 묻혀 검은 띠로 보인다
    if (i % 2 === 0) bar(a, 0.6, 0.05, 0.13, 0.12, _c.copy(col).lerp(cream, 0.55).clone());
    while (next < poles.length && poles[next].s < s1) {
      const q = poles[next++];
      const y0 = ground(q.x, q.z);
      const y1 = q.y - RAIL.drop;
      const pole = { p: { x: q.x, y: (y0 + y1) / 2 - 0.05, z: q.z }, r: { x: 1, y: 0, z: 0 }, u: { x: 0, y: 0, z: 1 }, d: { x: 0, y: 1, z: 0 } };
      const lo = { ...pole, p: { ...pole.p, y: y0 - 0.3 } };
      const hi = { ...pole, p: { ...pole.p, y: y1 } };
      tube(lo, hi, 0, 0, 0.1, 7, cream);
      const foot = { ...pole, p: { ...pole.p, y: y0 - 0.05 } };
      const foot2 = { ...pole, p: { ...pole.p, y: y0 + 0.14 } };
      tube(foot, foot2, 0, 0, 0.24, 8, col);
      // 등은 굽이 바깥쪽 레일 옆에
      const side = b.bank > 0 ? 1 : -1;
      lamps.push({ x: b.p.x + b.r.x * side * 0.62, y: b.p.y + b.r.y * side * 0.62 - 0.02, z: b.p.z + b.r.z * side * 0.62, s: s0 });
    }
    cuts.push(I.length);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setIndex(I);
  const mesh = solid(geo);
  return {
    mesh,
    lamps: lamps.map((l, i) => ({ ...l, r: 0.105, c: BULB_TONES[i % 5], mode: BULB.twinkle, phase: i * 0.29 })),
    // 앞에서부터 k(0~1)만큼 보인다
    reveal(k) {
      geo.setDrawRange(0, cuts[Math.round(Math.max(0, Math.min(1, k)) * n)]);
    },
    dispose() {
      mesh.removeFromParent();
      geo.dispose();
      mesh.material.dispose();
    },
  };
}

// ───────────── 하늘열차 ─────────────
// 은비를 닮은 열차: 은빛 얼굴과 붉은 볏의 머리 칸, 비늘 무늬 몸 칸 셋. 앞이 +z, 레일 위가 원점
export const CAR = { gap: 1.62, seatY: 0.34, n: 4 };
function carKit(head) {
  const k = new Kit();
  const silver = (p, n) => [mixHex('#a9bcdc', '#ffffff', THREE.MathUtils.clamp(n.y * 0.6 + 0.55, 0, 1)), 1];
  const hull = lathe(smoothProfile(head ? [[0.02, -0.78], [0.42, -0.72], [0.56, -0.3], [0.6, 0.2], [0.5, 0.72], [0.28, 1.06], [0.0, 1.18]] : [[0.02, -0.76], [0.4, -0.72], [0.54, -0.3], [0.54, 0.3], [0.4, 0.7], [0.02, 0.76]], 14), 16);
  hull.rotateX(Math.PI / 2);
  // 위를 파서 앉는 칸을 만든다
  const p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    const y = p.getY(i);
    const open = head ? z < 0.36 : true;
    if (open && y > 0.2 && Math.abs(z) < 0.66) p.setY(i, Math.max(0.2 - (y - 0.2) * 0.7, -0.05));
  }
  hull.computeVertexNormals();
  k.add(hull, silver, 0, 0.36, 0);
  // 옆구리의 분홍 물결과 창
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const d = sphere(0.12, 8, 5);
      d.scale(0.4, 1, 1);
      k.add(d, [TONE.pink, TONE.violet, TONE.sky][i], s * 0.55, 0.32, -0.42 + i * 0.36);
    }
    k.add(box(0.08, 0.1, 1.1, 0.04), TONE.coral, s * 0.5, 0.6, -0.08);
  }
  // 등받이
  k.add(box(0.76, 0.6, 0.12, 0.05), TONE.coral, 0, 0.72, -0.52, -0.12);
  for (const s of [-0.3, 0.3]) k.add(cyl(0.1, 0.1, 0.1, 8), TONE.navy, s, 0.02, 0.4, 0, 0, Math.PI / 2);
  if (head) {
    for (const s of [-1, 1]) {
      k.add(sphere(0.2, 12, 9), '#ffffff', s * 0.36, 0.72, 0.66);
      k.add(sphere(0.135, 10, 8), '#1b2030', s * 0.42, 0.75, 0.74);
      k.add(sphere(0.045, 6, 5), '#ffffff', s * 0.47, 0.83, 0.83);
      const ch = sphere(0.11, 8, 5);
      ch.scale(0.6, 0.7, 1);
      k.add(ch, TONE.pink, s * 0.42, 0.42, 0.88);
    }
    const smile = new THREE.TorusGeometry(0.17, 0.03, 5, 12, Math.PI);
    k.add(smile, '#5a4468', 0, 0.42, 1.1, 0.25, 0, Math.PI);
    // 볏: 앞에서 뒤로 넘어가는 붉은 깃
    for (let i = 0; i < 5; i++) {
      const c = capsule(0.055, 0.42 - i * 0.03, 3, 6);
      k.add(c, i % 2 ? TONE.pink : TONE.coral, 0, 1.02 + i * 0.03, 0.78 - i * 0.12, -0.35 - i * 0.22);
      k.add(sphere(0.085, 7, 5), TONE.gold, 0, 1.24 + i * 0.0, 0.7 - i * 0.2);
    }
  } else {
    for (let i = 0; i < 2; i++) k.add(new THREE.ConeGeometry(0.1, 0.24, 4), TONE.coral, 0, 0.98, -0.66 - i * 0.1, -0.5);
  }
  return k;
}
export function makeTrain(scene) {
  const head = kitMesh(carKit(true));
  const body = new THREE.InstancedMesh(carKit(false).geometry(), head.material, CAR.n - 1);
  body.castShadow = true;
  body.frustumCulled = false;
  scene.add(head, body);
  return { head, body };
}

// ───────────── 눈 위의 홈 ─────────────
// 은비가 지나간 자리: 가운데가 파인 푸른 골과 양쪽으로 밀려난 하얀 둔덕. 지나간 만큼 뒤에 붙는다
export class Groove {
  constructor(scene, ground, cap = 420) {
    this.ground = ground;
    this.cap = cap;
    this.n = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(cap * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.uv = new THREE.BufferAttribute(new Float32Array(cap * 2 * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('uv', this.uv);
    const idx = [];
    for (let i = 0; i < cap - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    g.setIndex(idx);
    this.u = { uMood: { value: MOOD }, uFade: { value: 1 } };
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -4,
        uniforms: this.u,
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: /* glsl */ `
${MOOD_PARS}
varying vec2 vUv; uniform float uFade;
void main() {
  float s = vUv.y;
  float x = vUv.x + 0.05 * sin(s * 5.0) + 0.03 * sin(s * 13.0 + 1.0);
  float a = abs(x);
  float trough = 1.0 - smoothstep(0.42, 0.60, a);
  float bank = smoothstep(0.50, 0.66, a) * (1.0 - smoothstep(0.74, 0.98, a));
  float lit = smoothstep(-0.6, 0.6, x);
  vec3 deep = mix(vec3(0.20, 0.42, 0.78), vec3(0.45, 0.66, 0.93), lit);
  deep = mix(deep, vec3(0.62, 0.86, 1.0), smoothstep(0.10, 0.0, abs(fract(s * 0.8) - 0.5) - 0.12) * 0.22);
  vec3 c = mix(vec3(1.0), deep, trough);
  float al = max(trough * 0.86, bank * 0.9) * uFade;
  float night = mix(0.40, 1.0, clamp((uMood[3].z - 0.8) * 5.0, 0.0, 1.0));
  c += vec3(0.25, 0.9, 1.0) * trough * (1.0 - night) * 0.55;
  gl_FragColor = vec4(moodFog(c * night), al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.clear();
  }

  clear() {
    this.n = 0;
    this.s = 0;
    this.last = null;
    this.u.uFade.value = 1;
    this.mesh.geometry.setDrawRange(0, 0);
    this.mesh.visible = false;
  }

  // 눈 위 (x, z)까지 홈을 잇는다
  push(x, z) {
    const L = this.last;
    if (!L) {
      this.last = [x, z];
      return;
    }
    const d = Math.hypot(x - L[0], z - L[1]);
    if (d < 0.28 || this.n >= this.cap) return;
    const nx = -(z - L[1]) / d;
    const nz = (x - L[0]) / d;
    this.s += d;
    const w = 0.95;
    for (let k = 0; k < 2; k++) {
      const q = k ? 1 : -1;
      const px = x + nx * w * q;
      const pz = z + nz * w * q;
      this.pos.setXYZ(this.n * 2 + k, px, this.ground(px, pz) + 0.05, pz);
      this.uv.setXY(this.n * 2 + k, q, this.s);
    }
    this.n++;
    this.last = [x, z];
    this.pos.needsUpdate = this.uv.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, Math.max(0, this.n - 1) * 6);
    this.mesh.visible = true;
  }

  fade(k) {
    this.u.uFade.value = k;
    this.mesh.visible = k > 0.01 && this.n > 1;
  }
}

// 눈밭에 선 별 고리. 지나가면 그 자리에 언덕이 선다
export function makeHoops(scene, n = 5) {
  const k = new Kit();
  k.add(new THREE.TorusGeometry(1.35, 0.11, 8, 30), (p) => [Math.floor(((Math.atan2(p.y, p.x) + Math.PI) / (Math.PI * 2)) * 15) % 2 ? TONE.cream : TONE.gold, 1], 0, 1.3, 0);
  k.add(starGeometry(0.34, 0.2), TONE.gold, 0, 2.86, 0);
  const mesh = new THREE.InstancedMesh(k.geometry(), propMaterial({ roughness: 0.6, emissive: '#ff9a1e', emissiveIntensity: 0.22 }), n);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.visible = false;
  scene.add(mesh);
  return mesh;
}

// ───────────── 먼 풍경 ─────────────
// 물기둥 위에서 처음 지평선이 보인다. 땅 격자(±75) 너머는 비어 있으니 눈벌판을 잇고, 그 끝에 산줄기를, 북쪽 바다에는 큰 빙산을 세운다.
// 안개에 반쯤 잠기는 자리라 면은 성기게 둔다. 놀이기구 화면에서만 켠다(그리기 한 번)
const RIDGE = { from: 74, to: 176, x0: -13, cell: 5.1 };
function ridgeHeight(x, z) {
  // 벌판이 끝나는 곳부터 솟는다. 물결을 겹쳐 봉우리마다 키가 다르고, 등성이는 뾰족하게 접는다
  const far = Math.max(x, z);
  const rise = THREE.MathUtils.smoothstep(far, 90, 122) * (1 - THREE.MathUtils.smoothstep(far, 150, 176));
  const w = Math.atan2(z - 26, x + 17) * 100;
  const fold = (q) => 1 - Math.abs(Math.sin(q));
  const peak = 0.18 + 0.5 * fold(w * 0.052 + 0.6) + 0.34 * fold(w * 0.121 + far * 0.03) + 0.2 * fold(w * 0.27 + far * 0.07 + 2);
  return 0.32 + rise * 21 * peak * peak;
}

export function makeFarLand() {
  const lit = new THREE.Color('#ffffff');
  const deep = new THREE.Color('#86a6e0');
  const { from, to, x0, cell } = RIDGE;
  const n = Math.ceil((to - x0) / cell);
  const jit = (i, j, k) => (((Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453) % 1) + 1) % 1;
  const P = [];
  const C = [];
  const I = [];
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      const x = x0 + i * cell;
      const z = x0 + j * cell;
      // 서쪽 가장자리는 바다로 비탈져 내려간다
      const y = i ? ridgeHeight(x, z) + THREE.MathUtils.smoothstep(Math.max(x, z), 92, 116) * jit(i, j, 3) * 1.6 : -0.6;
      P.push(x + (i ? 0 : 1.5), y, z);
      _c.copy(deep).lerp(lit, y < 1 ? 1 : THREE.MathUtils.smoothstep(y, 2, 11));
      C.push(_c.r, _c.g, _c.b);
      if (i === n || j === n || (x + cell < from && z + cell < from)) continue;
      const a = i * (n + 1) + j;
      I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  }
  const land = new THREE.BufferGeometry();
  land.setIndex(I);
  land.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  land.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  land.computeVertexNormals();
  // 빙산은 면이 또렷하다
  const Q = [];
  const D = [];
  const face = (a, b, c) => {
    Q.push(...a, ...b, ...c);
    const top = (a[1] + b[1] + c[1]) / 3;
    _c.copy(deep).lerp(lit, THREE.MathUtils.smoothstep(top, 2, 9));
    for (let k = 0; k < 3; k++) D.push(_c.r, _c.g, _c.b);
  };
  // 바다의 큰 빙산: 위가 평평한 덩어리에 봉우리를 하나 얹는다 [x, z, 크기, 높이]
  for (const [x, z, s, h] of [[-34, -84, 9, 7], [22, -78, 7, 10], [56, -92, 12, 8], [-78, -44, 10, 10], [-98, 4, 8, 6], [-88, 58, 10, 8], [-52, 96, 8, 7]]) {
    const ring = (y, r, k) => Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      const q = s * r * (0.72 + 0.5 * jit(x + i, z, k));
      return [x + Math.cos(a) * q, y * (0.8 + 0.4 * jit(i, x, k)), z + Math.sin(a) * q];
    });
    const R = [ring(-0.5, 1, 1), ring(h * 0.45, 0.86, 1), ring(h, 0.42, 2)];
    const top = [x + s * 0.1, h * 1.12, z];
    for (let k = 0; k < 7; k++) {
      const q = (k + 1) % 7;
      for (let l = 0; l < 2; l++) {
        face(R[l][k], R[l + 1][k], R[l + 1][q]);
        face(R[l][k], R[l + 1][q], R[l][q]);
      }
      face(R[2][k], top, R[2][q]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(D, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(merge([land, g]), propMaterial({ roughness: 0.95 }));
  m.visible = false;
  return m;
}
