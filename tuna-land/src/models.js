// 코드로 깎은 작은 모델: 공용 재질·메시 도우미, 목표 화살표, 작살, 밧줄.
import * as THREE from 'three';

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0, ...opts }));
  }
  return matCache.get(key);
}

export function mesh(geo, material, { cast = true, receive = false } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

function cyl(rt, rb, h, seg, color, opts) {
  return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === 'string' ? mat(color, opts) : color);
}

export function makeArrow() {
  const root = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.5, 0.5);
  s.lineTo(0.2, 0.5);
  s.lineTo(0.2, 1.0);
  s.lineTo(-0.2, 1.0);
  s.lineTo(-0.2, 0.5);
  s.lineTo(-0.5, 0.5);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
  geo.translate(0, 0, -0.07);
  const fill = mesh(geo, new THREE.MeshStandardMaterial({ color: '#ff7a2f', emissive: '#ff5a00', emissiveIntensity: 0.45, roughness: 0.3 }), { cast: false });
  root.add(fill);
  const rim = mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.BackSide }), { cast: false });
  rim.scale.setScalar(1.12);
  rim.position.y = -0.04;
  root.add(rim);
  return root;
}

export function makeHarpoon() {
  const root = new THREE.Group();
  const shaft = cyl(0.03, 0.03, 1.2, 6, '#7a4a26');
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = -0.5;
  root.add(shaft);
  const tip = mesh(new THREE.ConeGeometry(0.08, 0.3, 6), mat('#c9d3dc', { metalness: 0.7, roughness: 0.25 }));
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 0.2;
  root.add(tip);
  for (const s of [-1, 1]) {
    const barb = mesh(new THREE.ConeGeometry(0.03, 0.14, 4), mat('#c9d3dc', { metalness: 0.7 }));
    barb.rotation.z = Math.PI / 2 + s * 0.6;
    barb.position.set(0.02, s * 0.05, 0);
    root.add(barb);
  }
  return root;
}

export function makeRope(color = '#e8d9b0', radius = 0.025) {
  const g = new THREE.CylinderGeometry(radius, radius, 1, 6);
  g.translate(0, 0.5, 0);
  g.rotateX(Math.PI / 2);
  const m = mesh(g, mat(color, { roughness: 0.9 }), { cast: false });
  const _d = new THREE.Vector3();
  m.userData.span = (a, b) => {
    _d.subVectors(b, a);
    const len = _d.length();
    m.position.copy(a);
    m.scale.set(1, 1, Math.max(0.001, len));
    m.lookAt(b);
  };
  return m;
}

