// 여러 곳이 함께 쓰는 그림 조각: 레일(lane.js), 등롱 줄 · 왕관 깃발 · 만국기 줄(kingdom.js 총애 장식, 4단계 공원).
// 덩어리는 정점 색 한 묶음으로 합친다(그리기 수: 하나가 대개 한두 번). 부르는 쪽이 quiet 안에서 짓는다(fx.js: 그림만 짓는 난수)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DECK_Y } from '../config.js';
import { PAL } from './palette.js';
import { STEAK_H } from './items.js';
import { vcolor, mergeVC, propMaterial } from './props.js';

const HALF = STEAK_H / 2;
const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();
const _c = new THREE.Color();
const vmat = (o = {}) => propMaterial({ roughness: 0.6, ...o });

// 정점 색 조각 모음: add(기하, 색, 밝기 함수?) → done()이 한 기하로 합친다
function parts() {
  const list = [];
  return {
    add(geo, color, shade = null) {
      list.push(vcolor(geo, (p, n) => [color, shade ? shade(p, n) : 1]));
      return geo;
    },
    done() {
      return mergeVC(list);
    },
  };
}
const box = (w, h, d, x = 0, y = 0, z = 0, r = 0.02, seg = 2) => {
  const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  g.translate(x, y, z);
  return g;
};
const flat = (w, h, d, x = 0, y = 0, z = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
};
const cyl = (rt, rb, h, x = 0, y = 0, z = 0, seg = 14) => {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.translate(x, y, z);
  return g;
};
const top = (n) => 0.82 + 0.18 * Math.max(0, n.y);

// ───────────── 레일(기둥 위로 도는 벨트) ─────────────
// path: [[x, z], …], h: 벨트 높이, gap: 기둥 사이. 돌려주는 것: { root, at(s, out): 길이 s의 자리, len }
export function makeRail(path, h, gap = 1.9, { supports, shadow = true } = {}) {
  const root = new THREE.Group();
  const P = parts();
  const segs = [];
  let len = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i];
    const [bx, bz] = path[i + 1];
    const l = Math.hypot(bx - ax, bz - az);
    segs.push({ ax, az, bx, bz, l, s0: len });
    len += l;
    const yaw = Math.atan2(bx - ax, bz - az);
    const belt = box(0.44, 0.08, l + 0.4, 0, 0, 0, 0.03);
    belt.rotateY(yaw);
    belt.translate((ax + bx) / 2, h, (az + bz) / 2);
    P.add(belt, '#3d4a5c', top);
    for (const s of [-1, 1]) {
      const rim = box(0.05, 0.12, l + 0.4, s * 0.24, 0, 0, 0.02);
      rim.rotateY(yaw);
      rim.translate((ax + bx) / 2, h + 0.04, (az + bz) / 2);
      P.add(rim, '#e6b84a', top);
    }
    const n = supports ? -1 : Math.max(1, Math.round(l / gap));
    for (let k = 0; k <= n; k++) {
      if (i > 0 && k === 0) continue;
      const x = ax + ((bx - ax) * k) / n;
      const z = az + ((bz - az) * k) / n;
      P.add(cyl(0.06, 0.08, h, x, h / 2, z, 8), '#8a6a52', top);
    }
  }
  for (const [x, z] of supports || []) P.add(cyl(0.06, 0.08, h, x, h / 2, z, 8), '#8a6a52', top);
  const mesh = new THREE.Mesh(P.done(), vmat({ roughness: 0.5 }));
  mesh.castShadow = shadow;
  root.add(mesh);
  const at = (s, out) => {
    s = Math.max(0, Math.min(len, s));
    for (const g of segs) {
      if (s <= g.s0 + g.l + 1e-6) {
        const k = g.l > 0 ? (s - g.s0) / g.l : 0;
        return out.set(g.ax + (g.bx - g.ax) * k, h + 0.04 + HALF, g.az + (g.bz - g.az) * k);
      }
    }
    const g = segs[segs.length - 1];
    return out.set(g.bx, h + 0.04 + HALF, g.bz);
  };
  const offsetAt = (x, z) => {
    let best = Infinity;
    let s = 0;
    for (const g of segs) {
      const dx = g.bx - g.ax;
      const dz = g.bz - g.az;
      const k = Math.max(0, Math.min(1, ((x - g.ax) * dx + (z - g.az) * dz) / (g.l * g.l)));
      const d = (x - g.ax - dx * k) ** 2 + (z - g.az - dz * k) ** 2;
      if (d < best) {
        best = d;
        s = g.s0 + g.l * k;
      }
    }
    return s;
  };
  return { root, at, len, offsetAt };
}

// ───────────── 등롱 줄 ─────────────
// 기둥 둘 사이에 건 줄과 붉은·노란 등롱. runs: [[a, b], …], h: 줄 높이. userData.lit: 등롱 재질(emissiveIntensity로 켠다)
export function makeLanternRuns(runs, h = 2.3) {
  const root = new THREE.Group();
  const P = parts();
  const lanterns = parts();
  for (const [[ax, az], [bx, bz]] of runs) {
    for (const [x, z] of [[ax, az], [bx, bz]]) P.add(cyl(0.05, 0.06, h + 0.2, x, (h + 0.2) / 2, z, 8), PAL.woodDark, top);
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(2, Math.round(len / 0.9));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const y = h - Math.sin(t * Math.PI) * 0.22;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      if (k < n) {
        const seg = box(0.02, 0.02, len / n, 0, 0, 0, 0.005);
        seg.rotateY(Math.atan2(bx - ax, bz - az));
        seg.translate(x + (bx - ax) / n / 2, y, z + (bz - az) / n / 2);
        P.add(seg, '#3b2b22');
      }
      if (k > 0 && k < n) lanterns.add(cyl(0.11, 0.11, 0.22, x, y - 0.16, z, 10), k % 2 ? '#e8574a' : '#f6c344');
    }
  }
  const wire = new THREE.Mesh(P.done(), vmat());
  wire.castShadow = true;
  root.add(wire);
  const lit = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ff9a4a', emissiveIntensity: 0.0, roughness: 0.4 });
  const lamps = new THREE.Mesh(lanterns.done(), lit);
  root.add(lamps);
  root.userData.lit = lit;
  return root;
}

// ───────────── 왕관 깃발 ─────────────
// spots마다 기둥 위 왕관과 보라 깃발(금 띠). 기둥·왕관·깃발을 정점 색 한 묶음으로(그리기 한 번)
export function makeCrownFlags(spots, h = 2.6) {
  const root = new THREE.Group();
  const P = parts();
  const gold = '#f2c14e';
  for (const [x, z] of spots) {
    P.add(cyl(0.05, 0.06, h, x, h / 2, z, 8), '#e6b84a', top);
    // 왕관: 낮은 고리 + 다섯 뾰족 끝
    const r = 0.22;
    const ch = r * 0.75;
    P.add(cyl(r, r * 0.92, ch, x, h + 0.05 + ch / 2, z, 12), gold, top);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.ConeGeometry(r * 0.26, ch * 1.15, 5);
      spike.translate(x + Math.cos(a) * r * 0.86, h + 0.05 + ch * 1.55, z + Math.sin(a) * r * 0.86);
      P.add(spike, gold, top);
    }
    // 깃발 천(기둥 동쪽으로, 면은 +z) + 금 띠
    P.add(flat(0.5, 0.7, 0.03, x + 0.3, h - 0.6, z), '#6b3fa0', top);
    P.add(flat(0.5, 0.08, 0.035, x + 0.3, h - 0.9, z), gold, top);
  }
  const m = new THREE.Mesh(P.done(), vmat({ roughness: 0.4, metalness: 0.2 }));
  m.castShadow = true;
  root.add(m);
  return root;
}

// ───────────── 만국기 줄 ─────────────
// segments: [[[ax, az], [bx, bz]], …] 구간마다 처진 밧줄과 세모 깃발(오방색 + 금빛). y: 줄 높이(local이면 그대로, 아니면 DECK_Y 위),
// poles: 구간 끝마다 기둥을 세운다. 깃발은 인스턴스 하나(색은 인스턴스 색), 밧줄은 합친 관
const FLAG_COLORS = ['#d9564c', '#f2c14e', '#3f7fd0', '#58b38a', '#f4f1ea', '#ee9cb4'];
export function makeFlagLine(segments, { y = 2.4, sag = 0.3, size = 0.26, gap = 0.42, poles = false, local = false, knobs = false } = {}) {
  const root = new THREE.Group();
  const base = local ? 0 : DECK_Y;
  const ropes = [];
  const flags = [];
  const P = parts();
  for (const [[ax, az], [bx, bz]] of segments) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.2) continue;
    const N = Math.max(4, Math.round(len * 3));
    const pts = [];
    for (let j = 0; j <= N; j++) {
      const t = j / N;
      pts.push(new THREE.Vector3(ax + (bx - ax) * t, base + y - Math.sin(t * Math.PI) * sag, az + (bz - az) * t));
    }
    ropes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, 0.014, 4));
    const n = Math.max(1, Math.floor(len / gap));
    const yaw = Math.atan2(-(bz - az), bx - ax);
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      flags.push({ x: ax + (bx - ax) * t, y: base + y - Math.sin(t * Math.PI) * sag, z: az + (bz - az) * t, yaw, c: FLAG_COLORS[(flags.length * 5 + j) % FLAG_COLORS.length] });
    }
    if (poles) {
      for (const [px, pz] of [[ax, az], [bx, bz]]) {
        P.add(cyl(0.035, 0.04, y + 0.12, px, base + (y + 0.12) / 2, pz, 6), PAL.woodDark);
        if (knobs) P.add(new THREE.SphereGeometry(0.07, 8, 6).translate(px, base + y + 0.18, pz), '#f2c14e');
      }
    }
  }
  // 밧줄(금빛 관)과 기둥은 정점 색 한 덩어리(그리기 한 번)
  for (const r of ropes) P.add(r, '#e8b84c');
  if (ropes.length) {
    const m = new THREE.Mesh(P.done(), vmat({ roughness: 0.78 }));
    m.receiveShadow = true;
    root.add(m);
  }
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, -1.2, 0], 3));
  tri.computeVertexNormals();
  const im = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide }), Math.max(1, flags.length));
  flags.forEach((f, i) => {
    _q.setFromAxisAngle(UP, f.yaw);
    _m.compose(_t.set(f.x, f.y, f.z), _q, _s.set(size, size, size));
    im.setMatrixAt(i, _m);
    im.setColorAt(i, _c.set(f.c));
  });
  im.count = flags.length;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = true;
  root.add(im);
  return { root, flags: im, n: flags.length };
}
