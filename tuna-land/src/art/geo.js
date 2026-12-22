// 절차적 모델링 도우미: 정점 색·부위·칸 속성을 붙이고 하나로 합친다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const _c = new THREE.Color();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();

// geo에 color(선형)·part·slot 속성을 붙인다. shade(p, n) → 밝기 배수
export function paint(geo, { color = '#ffffff', part = 0, slot = 0, shade = null } = {}) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const n = pos.count;
  const col = new Float32Array(n * 3);
  const prt = new Float32Array(n);
  const slt = new Float32Array(n);
  _c.set(color);
  for (let i = 0; i < n; i++) {
    let k = 1;
    if (shade) {
      _v.fromBufferAttribute(pos, i);
      if (nrm) _n.fromBufferAttribute(nrm, i);
      k = shade(_v, _n, i);
    }
    col[i * 3] = _c.r * k;
    col[i * 3 + 1] = _c.g * k;
    col[i * 3 + 2] = _c.b * k;
    prt[i] = part;
    slt[i] = slot;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('part', new THREE.BufferAttribute(prt, 1));
  geo.setAttribute('slot', new THREE.BufferAttribute(slt, 1));
  return geo;
}

// 모든 조각을 같은 속성 구성(인덱스, uv 포함)으로 맞춘 뒤 합친다
export function merge(list) {
  const fixed = list.map((g) => {
    let geo = g.index ? g : indexify(g);
    if (!geo.attributes.uv) {
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    }
    for (const k of Object.keys(geo.attributes)) {
      if (!['position', 'normal', 'uv', 'color', 'part', 'slot'].includes(k)) geo.deleteAttribute(k);
    }
    geo.clearGroups();
    return geo;
  });
  const out = mergeGeometries(fixed, false);
  if (!out) throw new Error('merge 실패: 속성 구성이 다름');
  return out;
}

function indexify(g) {
  const n = g.attributes.position.count;
  const idx = new Uint32Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

// (반지름, 높이) 점들을 돌려 깎는다. 점은 아래에서 위로.
export function lathe(points, segs = 20, phiStart = 0, phiLength = Math.PI * 2) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)),
    segs,
    phiStart,
    phiLength,
  );
}

// 제어점을 부드럽게 이어 n개로 촘촘히 뽑는다
export function smoothProfile(ctrl, n = 32) {
  const curve = new THREE.SplineCurve(ctrl.map(([r, y]) => new THREE.Vector2(r, y)));
  return curve.getSpacedPoints(n).map((p) => [p.x, p.y]);
}

// 법선 방향으로 털처럼 울퉁불퉁하게
export function fluff(geo, amount = 0.01, freq = 9, seed = 1) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    _v.fromBufferAttribute(pos, i);
    _n.fromBufferAttribute(nrm, i);
    const k =
      Math.sin(_v.x * freq * 7.1 + seed) * Math.sin(_v.y * freq * 6.3 + seed * 2.1) * Math.sin(_v.z * freq * 5.7 + seed * 0.7) * 0.6 +
      Math.sin((_v.x + _v.z) * freq * 13 + seed * 3) * 0.4;
    _v.addScaledVector(_n, k * amount);
    pos.setXYZ(i, _v.x, _v.y, _v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function sphere(r, ws = 16, hs = 12) {
  return new THREE.SphereGeometry(r, ws, hs);
}

export function capsule(r, len, cap = 5, radial = 12) {
  return new THREE.CapsuleGeometry(r, len, cap, radial);
}

export function torus(R, r, radial = 8, tubular = 20) {
  const g = new THREE.TorusGeometry(R, r, radial, tubular);
  g.rotateX(Math.PI / 2);
  return g;
}

export function at(geo, x, y, z) {
  geo.translate(x, y, z);
  return geo;
}
