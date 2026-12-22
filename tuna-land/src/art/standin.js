// 거인 친구들의 임시 몸. 진짜 거인(art/giants.js)이 오면 이 파일을 지우고 rides.js의 GIANTS 한 줄만 바꾼다.
// 손잡이는 진짜와 같다: 고래 setPose·spots, 문어 arm·armPoint·setHead, 산갈치 setPath·at. 모두 { root, tris, eyes, update }
import * as THREE from 'three';
import { makeWhale } from './whale.js';
import { vcolor, mixHex, propMaterial } from './props.js';
import { merge, sphere } from './geo.js';

const _v = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _t = new THREE.Vector3();
const EYES = { look() {}, mood() {} };

const count = (root) => {
  let n = 0;
  root.traverse((o) => {
    if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return n;
};

// 엄마 고래: 물에 뜬 자리가 원점, 머리가 +z, 길이 16
export function makeMotherWhale() {
  const root = new THREE.Group();
  const w = makeWhale();
  const S = 3.5;
  w.root.scale.setScalar(S);
  w.root.position.set(0, 0.4, 0);
  root.add(w.root);
  let tail = 0;
  return {
    root,
    tris: count(root),
    eyes: EYES,
    spots: { back: new THREE.Vector3(0, 3.55, -1.6), blow: new THREE.Vector3(0, 3.75, 1.5), head: new THREE.Vector3(0, 3.2, 4), tail: new THREE.Vector3(0, 0, -6.6) },
    setPose(p) {
      if (p.tail !== undefined) tail = p.tail;
    },
    setIsland() {},
    update(dt, t) {
      if (w.tail) w.tail.rotation.x = Math.sin(t * 2.2) * 0.16 + tail * 0.5;
    },
  };
}

// 줄기 하나(팔·몸통)를 자리 셈으로 다시 짓는 관. at(s, 자리, 방향)과 굵기 r(s)
class Tube {
  constructor(rings, sides, color) {
    this.rings = rings;
    this.sides = sides;
    const n = rings * sides;
    const g = (this.geo = new THREE.BufferGeometry());
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('normal', this.nor);
    const c = new Float32Array(n * 3);
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      col.set(color(Math.floor(i / sides) / (rings - 1), (i % sides) / sides));
      col.toArray(c, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const idx = [];
    for (let r = 0; r < rings - 1; r++) {
      for (let k = 0; k < sides; k++) {
        const a = r * sides + k;
        const b = r * sides + ((k + 1) % sides);
        idx.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, propMaterial({ roughness: 0.5 }));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
  }

  // wide: 옆으로 늘린 배수(납작한 몸)
  shape(at, r, wide = 1) {
    for (let i = 0; i < this.rings; i++) {
      const s = i / (this.rings - 1);
      at(s, _a, _t);
      const side = _b.set(_t.z, 0, -_t.x).normalize();
      if (!side.lengthSq()) side.set(1, 0, 0);
      const up = _v.crossVectors(_t, side).normalize();
      const q = r(s);
      for (let k = 0; k < this.sides; k++) {
        const an = (k / this.sides) * Math.PI * 2;
        const c = Math.cos(an) * wide;
        const u = Math.sin(an);
        const j = i * this.sides + k;
        this.pos.setXYZ(j, _a.x + (side.x * c + up.x * u) * q, _a.y + (side.y * c + up.y * u) * q, _a.z + (side.z * c + up.z * u) * q);
        this.nor.setXYZ(j, side.x * c + up.x * u, side.y * c + up.y * u, side.z * c + up.z * u);
      }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
}

// 큰 문어: 머리 밑동이 원점. 팔 여덟은 밑동 → 가운데 → 끝을 잇는 굽은 줄기, 끝에 컵 자리
export function makeOctopus() {
  const root = new THREE.Group();
  const head = new THREE.Group();
  const skin = (p, n) => [mixHex('#e0506a', '#ff9c84', THREE.MathUtils.clamp(n.y * 0.6 + 0.4, 0, 1)), 1];
  const dome = sphere(1.5, 24, 16);
  dome.scale(1, 1.12, 0.96);
  const parts = [vcolor(dome, skin)];
  for (const s of [-1, 1]) {
    parts.push(vcolor(sphere(0.34, 12, 9).translate(s * 0.62, -0.1, 1.22), () => ['#ffffff', 1]));
    parts.push(vcolor(sphere(0.22, 10, 8).translate(s * 0.64, -0.06, 1.42), () => ['#1b2030', 1]));
    parts.push(vcolor(sphere(0.07, 6, 5).translate(s * 0.58, 0.08, 1.6), () => ['#ffffff', 1]));
    parts.push(vcolor(sphere(0.24, 8, 6).scale(1, 0.6, 0.5).translate(s * 1.02, -0.52, 1.02), () => ['#ffb0c0', 1]));
  }
  parts.push(vcolor(new THREE.TorusGeometry(0.2, 0.045, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, -0.42, 1.38), () => ['#7c2740', 1]));
  const hm = new THREE.Mesh(merge(parts), propMaterial({ roughness: 0.45 }));
  hm.castShadow = true;
  head.add(hm);
  head.position.y = 1.7;
  root.add(head);
  const crown = new THREE.Group();
  crown.position.y = 1.6;
  head.add(crown);
  const seats = new THREE.InstancedMesh(
    merge([vcolor(new THREE.CylinderGeometry(0.62, 0.42, 0.6, 16, 1, true).translate(0, -0.1, 0), (p) => [p.y > 0.05 ? '#ffd152' : '#fff2d8', 1]), vcolor(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 16).translate(0, -0.36, 0), () => ['#ffb938', 1])]),
    propMaterial({ roughness: 0.6, side: THREE.DoubleSide }),
    8,
  );
  seats.frustumCulled = false;
  seats.castShadow = true;
  seats.visible = false;
  root.add(seats);
  const arms = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    const tube = new Tube(14, 8, (s, k) => (Math.sin(k * Math.PI * 2) < -0.5 ? '#ffc7b8' : mixHex('#d8476a', '#ff8f7f', s)));
    root.add(tube.mesh);
    const c = Math.cos(a);
    const q = Math.sin(a);
    return { tube, base: new THREE.Vector3(c * 1.0, 0.7, q * 1.0), mid: new THREE.Vector3(c * 2.6, 1.6, q * 2.6), tip: new THREE.Vector3(c * 3.6, 0.1, q * 3.6), curl: 0, dirty: true };
  });
  const armAt = (A, s, out, tan) => {
    const u = 1 - s;
    out.set(0, 0, 0).addScaledVector(A.base, u * u).addScaledVector(A.mid, 2 * u * s).addScaledVector(A.tip, s * s);
    if (tan) tan.set(0, 0, 0).addScaledVector(A.base, -2 * u).addScaledVector(A.mid, 2 * u - 2 * s).addScaledVector(A.tip, 2 * s).normalize();
    return out;
  };
  const m = new THREE.Matrix4();
  return {
    root,
    tris: count(root),
    eyes: EYES,
    crownSlot: crown,
    arm(i, p) {
      const A = arms[i];
      for (const k of ['base', 'mid', 'tip']) if (p[k]) A[k].copy(p[k]);
      A.dirty = true;
    },
    armPoint: (i, s, out) => armAt(arms[i], s, out),
    setHead({ y = 1.7, squash = 0, tilt = 0 }) {
      head.position.y = y;
      head.scale.set(1 + squash * 0.18, 1 - squash * 0.2, 1 + squash * 0.18);
      head.rotation.z = tilt;
    },
    setSeats(on) {
      seats.visible = on;
    },
    update() {
      arms.forEach((A, i) => {
        if (A.dirty) {
          A.dirty = false;
          A.tube.shape((s, o, t) => armAt(A, s, o, t), (s) => 0.46 - s * 0.3);
        }
        if (seats.visible) seats.setMatrixAt(i, m.makeTranslation(A.tip.x, A.tip.y, A.tip.z));
      });
      if (seats.visible) seats.instanceMatrix.needsUpdate = true;
    },
  };
}

// 산갈치 은비: 머리부터 뒤로 이어진 길(점 목록)을 따라 눕는 긴 리본. 길이 18
export function makeRibbon() {
  const root = new THREE.Group();
  const LEN = 18;
  const R = 40;
  const tube = new Tube(R, 8, (s, k) => {
    const up = Math.sin(k * Math.PI * 2);
    if (up > 0.9) return '#ff7d8c';
    return mixHex(Math.floor(s * 26) % 2 ? '#dbe7f7' : '#f5fbff', '#b7c8e6', Math.max(0, -up));
  });
  root.add(tube.mesh);
  const face = [];
  for (const s of [-1, 1]) {
    face.push(vcolor(sphere(0.26, 10, 8).translate(s * 0.4, 0.2, 0.1), () => ['#ffffff', 1]));
    face.push(vcolor(sphere(0.17, 9, 7).translate(s * 0.52, 0.23, 0.2), () => ['#1b2030', 1]));
  }
  for (let i = 0; i < 5; i++) face.push(vcolor(new THREE.CapsuleGeometry(0.06, 0.8 - i * 0.08, 2, 6).rotateX(-0.5 - i * 0.2).translate(0, 0.9, 0.0 - i * 0.24), () => [i % 2 ? '#ff94c2' : '#ff6a5e', 1]));
  const head = new THREE.Mesh(merge(face), propMaterial({ roughness: 0.4 }));
  root.add(head);
  let P = null;
  let n = 0;
  const at = (s, out, tan) => {
    const u = Math.max(0, Math.min(1, s)) * (n - 1);
    const i = Math.min(n - 2, Math.floor(u));
    const k = u - i;
    const o = i * 3;
    out.set(P[o] + (P[o + 3] - P[o]) * k, P[o + 1] + (P[o + 4] - P[o + 1]) * k, P[o + 2] + (P[o + 5] - P[o + 2]) * k);
    if (tan) tan.set(P[o] - P[o + 3], P[o + 1] - P[o + 4], P[o + 2] - P[o + 5]).normalize();
    return out;
  };
  return {
    root,
    tris: count(root),
    eyes: EYES,
    length: LEN,
    glow: 0,
    crest: 0,
    // 점 목록(xyz * n): 0번이 머리, 뒤로 갈수록 꼬리
    setPath(points, k) {
      P = points;
      n = k;
    },
    at,
    update(dt, t) {
      if (!P) return;
      tube.shape((s, o, d) => {
        at(s, o, d);
        o.y += Math.sin(s * 9 - t * 5) * 0.12 * s;
      }, (s) => (s < 0.04 ? 0.3 + s * 9 : 0.66 * (1 - (s * 0.92) ** 2)), 0.62);
      at(0.02, _a, _t);
      head.position.copy(_a);
      head.lookAt(_a.x + _t.x, _a.y + _t.y, _a.z + _t.z);
    },
  };
}
