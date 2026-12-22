// 캠프에 놀러 오는 동물: 낮잠 물범(seal.js)과 그 물범이 흘리는 동전.
// 물범은 자세마다 통짜 기하 하나를 짓고 메시의 기하만 갈아 끼운다: 눈을 감고 뜨는 것도 손뼉도 그리기 한 번이다
import * as THREE from 'three';
import { vcolor, mergeVC, mixHex, propMaterial } from './props.js';
import { sphere, torus } from './geo.js';

const BACK = '#b3c1d3';
const BELLY = '#faf6ee';
const FLIP = '#8e9db5';
const DARK = '#1d2030';
const CHEEK = '#f0a9a4';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const sm = THREE.MathUtils.smoothstep;

const RINGS = 9;
const SEGS = 12;
// 목(0)에서 꼬리까지 몸 굵기
const GIRTH = [0, 0.27, 0.35, 0.4, 0.41, 0.38, 0.31, 0.22, 0.13, 0];

// 몸통: 목 · 허리 · 꼬리의 [y, z]를 지나는 등뼈에 둥근 단면을 두르고, 바닥에 닿는 배는 눌러 편다. 배 쪽은 희다(belly: 배가 아래면 1, 위면 -1)
function torso([neck, waist, tail], fat = 1, belly = 1) {
  const g = sphere(1, SEGS, RINGS);
  const pos = g.attributes.position;
  for (let i = 0; i <= RINGS; i++) {
    const u = i / RINGS;
    const at = (q) => (1 - u) ** 2 * neck[q] + 2 * u * (1 - u) * waist[q] + u * u * tail[q];
    const to = (q) => (1 - u) * (neck[q] - waist[q]) + u * (waist[q] - tail[q]);
    const l = Math.hypot(to(0), to(1));
    for (let j = 0; j <= SEGS; j++) {
      const a = (j / SEGS - 0.25) * Math.PI * 2;
      const h = Math.sin(a) * GIRTH[i] * 0.92;
      pos.setXYZ(i * (SEGS + 1) + j, Math.cos(a) * GIRTH[i] * 1.08 * fat, Math.max(0.015, at(0) + (h * to(1)) / l), at(1) - (h * to(0)) / l);
    }
  }
  g.computeVertexNormals();
  // 배 한가운데의 이음매가 금으로 보이지 않게 그 법선을 가운데로 맞춘다
  for (let i = 0; i < pos.count; i++) if (i % (SEGS + 1) % SEGS === 0) g.attributes.normal.setX(i, 0);
  g.normalizeNormals();
  return vcolor(g, (p, n, i) => {
    const up = Math.sin(((i % (SEGS + 1)) / SEGS - 0.25) * Math.PI * 2) * belly;
    return [mixHex(BELLY, BACK, sm(up, -0.55, 0.1)), n.y < -0.4 ? 0.8 : 1];
  });
}

// 납작한 지느러미발 하나: 뿌리(from)에서 끝(to)까지, 끝이 넓다
function flipper(from, to, w = 0.13, segs = 6) {
  const g = sphere(1, segs, 4).rotateX(Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (1 + 0.45 * pos.getZ(i)));
  _a.set(...from);
  _b.set(...to);
  const l = _a.distanceTo(_b);
  _q.setFromRotationMatrix(_m.lookAt(_b, _a, UP));
  g.applyMatrix4(_m.compose(_a.add(_b).multiplyScalar(0.5), _q, _s.set(w, w * 0.42, l * 0.62)));
  return vcolor(g, (p, n) => [FLIP, 0.9 + 0.15 * Math.max(0, n.y)]);
}

// 머리: 둥근 이마, 흰 주둥이 둘, 까만 코와 큰 눈, 발그레한 볼. mood: sleep(감은 눈) · oh(놀란 입) · 없으면 뜬 눈
function face(at, tilt, mood) {
  const parts = [];
  const add = (g, color, x, y, z, sx = 1, sy = 1, sz = 1) => parts.push(vcolor(g.scale(sx, sy, sz).translate(x, y, z), () => [color]));
  add(sphere(0.32, 11, 8), BACK, 0, 0, 0, 1.08, 0.95, 1);
  for (const s of [-1, 1]) {
    add(sphere(0.125, 6, 4), BELLY, s * 0.082, -0.09, 0.265, 1.05, 0.82, 0.8);
    add(new THREE.CircleGeometry(0.062, 5).rotateY(s * 0.75), CHEEK, s * 0.243, -0.045, 0.232);
    if (mood === 'sleep') add(new THREE.TorusGeometry(0.076, 0.021, 3, 5, Math.PI * 0.9).rotateZ(Math.PI * 1.05).rotateY(s * 0.45), DARK, s * 0.155, 0.1, 0.27);
    else {
      add(sphere(0.085, 7, 4), DARK, s * 0.155, 0.065, 0.25, 0.92, 1.1, 0.7);
      add(sphere(0.03, 4, 2), '#ffffff', s * 0.155 - 0.025, 0.108, 0.305);
    }
  }
  add(sphere(0.058, 5, 3), DARK, 0, -0.02, 0.35, 1.25, 0.8, 0.8);
  if (mood === 'oh') add(sphere(0.055, 5, 3), '#8e3f45', 0, -0.175, 0.31, 0.9, 1.25, 0.6);
  _m.compose(_a.set(...at), _q.setFromEuler(_e.set(...tilt, 'YXZ')), _s.set(1, 1, 1));
  return parts.map((g) => g.applyMatrix4(_m));
}

// 자세(앞은 +z, 바닥은 0). arms·tail은 [뿌리, 끝]의 한쪽만 적고 거울로 하나 더 짓는다. wave는 오른손만 다른 자리로
const SIT = { spine: [[0.72, 0.1], [0.02, 0.08], [0.14, -0.66]], head: [0, 0.86, 0.17], tilt: [-0.3, 0, 0], tail: [[0.03, 0.12, -0.6], [0.17, 0.16, -0.92]] };
const ONBACK = { spine: [[0.24, 0.4], [0.32, -0.1], [0.14, -0.74]], fat: 1.1, belly: -1, head: [0, 0.34, 0.56], tail: [[0.03, 0.1, -0.68], [0.17, 0.2, -0.96]] };
const POSES = {
  // 배를 깔고 고개를 떨군 잠
  sleep: { spine: [[0.22, 0.42], [0.3, -0.1], [0.13, -0.74]], fat: 1.1, head: [0, 0.27, 0.56], tilt: [-0.42, 0, 0.14], mood: 'sleep', arms: [[0.36, 0.1, 0.22], [0.66, 0.04, 0.34]], tail: [[0.03, 0.09, -0.68], [0.17, 0.05, -0.98]] },
  // 배로 미끄러진다: 고개를 들고 지느러미발을 날개처럼 편다
  slide: { spine: [[0.42, 0.42], [0.2, -0.1], [0.16, -0.78]], head: [0, 0.56, 0.52], tilt: [-0.3, 0, 0], mood: 'oh', arms: [[0.34, 0.2, 0.2], [0.74, 0.34, 0.02]], tail: [[0.03, 0.15, -0.72], [0.17, 0.34, -0.98]] },
  // 누워서 배를 내놓은 잠 · 누운 채 미끄러진다(하늘을 본다)
  nap: { ...ONBACK, tilt: [-2.15, 0, Math.PI + 0.1], mood: 'sleep', arms: [[0.32, 0.5, 0.16], [0.08, 0.7, -0.08]] },
  flip: { ...ONBACK, tilt: [-1.75, 0, Math.PI], mood: 'oh', arms: [[0.34, 0.4, 0.2], [0.72, 0.62, 0.3]] },
  // 앉아서 바라본다 · 손을 흔든다 · 손뼉(벌림, 모음)
  sit: { ...SIT, arms: [[0.3, 0.4, 0.2], [0.46, 0.06, 0.36]] },
  wave: { ...SIT, arms: [[0.3, 0.4, 0.2], [0.46, 0.06, 0.36]], hand: [[0.3, 0.5, 0.18], [0.66, 0.86, 0.26]] },
  apart: { ...SIT, arms: [[0.3, 0.46, 0.2], [0.52, 0.56, 0.5]] },
  clap: { ...SIT, arms: [[0.3, 0.46, 0.2], [0.05, 0.56, 0.6]] },
};
function build({ spine, fat, belly, head, tilt, mood, arms, hand = arms, tail }) {
  const left = ([x, y, z]) => [-x, y, z];
  return mergeVC([
    torso(spine, fat, belly),
    ...face(head, tilt, mood),
    flipper(...arms.map(left)),
    flipper(...hand),
    flipper(...tail.map(left), 0.085, 5),
    flipper(...tail, 0.085, 5),
  ]);
}

// 물범: 메시 하나와 자세 갈아 끼우기 pose(이름)
export function makeSeal() {
  const geos = Object.fromEntries(Object.entries(POSES).map(([k, P]) => [k, build(P)]));
  const mesh = new THREE.Mesh(geos.sleep, propMaterial({ roughness: 0.62 }));
  mesh.castShadow = true;
  mesh.rotation.order = 'YXZ';
  return { mesh, pose: (k) => (mesh.geometry = geos[k]) };
}

// 물범이 흘린 동전: 세워서 돌리는 두툼한 금화 n닢(인스턴스 한 묶음)
export function makeTrailCoins(n) {
  const rim = vcolor(torus(0.24, 0.05, 5, 14), () => ['#f0a81e']);
  const disc = vcolor(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 14, 1), () => ['#ffd23a']);
  const mesh = new THREE.InstancedMesh(mergeVC([rim, disc]).rotateX(Math.PI / 2), propMaterial({ roughness: 0.35, metalness: 0.2, emissive: '#7a4a00', emissiveIntensity: 0.35 }), n);
  mesh.frustumCulled = false;
  return mesh;
}
