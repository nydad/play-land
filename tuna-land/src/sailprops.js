// 항해의 물건을 항해의 셈(Voyage)에 맞춰 놓는다: 배, 문, 상자 부표, 얼음 덩어리, 해파리, 소용돌이.
// 그림은 src/art/boat.js의 것을 쓰고, 그 파일이 없으면 여기 있는 소박한 것으로 대신한다. sail.js는 어느 쪽인지 모른다.
import * as THREE from 'three';
import { paint, merge, sphere, torus, at } from './art/geo.js';
import { quiet, sendPrefix } from './fx.js';
import { seaHeight } from './render/sea.js';
import { GATE } from './config/sail.js';

// 그림 파일이 있으면 저절로 들어온다(없으면 빈 묶음이다)
const ART = Object.values(import.meta.glob('./art/boat.js', { eager: true }))[0] || {};

const solid = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o });
const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _s = new THREE.Vector3();

// ───────────── 배 ─────────────
export function boatView() {
  return quiet(() => (ART.makeBoat ? ART.makeBoat() : plainBoat()));
}

// 통통한 장난감 배. 앞은 +z, 물 높이가 y 0
function plainBoat() {
  const root = new THREE.Group();
  const parts = [];
  const add = (g, color, shade) => parts.push(paint(g, { color, shade }));
  const L = [-1.15, -0.8, -0.3, 0.3, 0.8, 1.15, 1.36];
  const W = [0.5, 0.64, 0.7, 0.68, 0.52, 0.28, 0.04];
  const T = [0.52, 0.48, 0.44, 0.46, 0.56, 0.7, 0.78];
  // 옆구리: 위는 빨강, 아래는 크림
  const side = (rows, color) => {
    const p = [];
    const idx = [];
    for (let i = 0; i < L.length; i++) for (const [w, y] of rows) for (const s of [1, -1]) p.push(s * W[i] * w, typeof y === 'function' ? y(i) : y, L[i] * (0.86 + 0.14 * w));
    const n = rows.length * 2;
    for (let i = 0; i < L.length - 1; i++) for (let r = 0; r < rows.length - 1; r++) for (let s = 0; s < 2; s++) {
      const a = i * n + r * 2 + s;
      const b = a + n;
      if (s) idx.push(a, a + 2, b, b, a + 2, b + 2);
      else idx.push(a, b, a + 2, b, b + 2, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, color);
  };
  side([[0.55, -0.25], [0.9, 0.12]], '#fff0d2');
  side([[0.9, 0.12], [1.0, (i) => T[i]]], '#e8573f');
  side([[1.0, (i) => T[i]], [0.86, (i) => T[i]], [0.84, 0.2]], '#ffe6ba');
  add(at(new THREE.BoxGeometry(1.14, 0.06, 1.8), 0, 0.2, -0.15), '#c98a52');
  add(at(new THREE.BoxGeometry(1.0, 0.36, 0.08), 0, 0.32, -1.1), '#e8573f');
  // 뱃머리의 두 눈
  for (const s of [1, -1]) {
    add(at(sphere(0.13, 10, 8), s * 0.36, 0.5, 0.98), '#ffffff');
    add(at(sphere(0.075, 8, 6), s * 0.41, 0.52, 1.07), '#1b2740');
  }
  // 등불 대
  add(at(new THREE.CylinderGeometry(0.03, 0.04, 1.2, 6), 0.42, 0.8, -0.95), '#8a5434');
  add(at(sphere(0.13, 10, 8), 0.42, 1.44, -0.95), '#ffd98a', () => 1.6);
  // 밧줄 얼레
  const reel = new THREE.CylinderGeometry(0.2, 0.2, 0.5, 12);
  reel.rotateZ(Math.PI / 2);
  add(at(reel, 0, 0.42, -0.86), '#f0cf8d');
  const hull = new THREE.Mesh(merge(parts), solid());
  hull.castShadow = hull.receiveShadow = true;
  root.add(hull);
  const gun = new THREE.Object3D();
  gun.position.set(0, 0.62, 0.72);
  const barrel = paint(new THREE.CylinderGeometry(0.1, 0.13, 0.5, 10), { color: '#2fb5b0' });
  barrel.rotateX(Math.PI / 2);
  barrel.translate(0, 0.1, 0.12);
  const gunMesh = new THREE.Mesh(merge([barrel, paint(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 10), { color: '#f6c344' })]), hull.material);
  gunMesh.castShadow = true;
  gun.add(gunMesh);
  root.add(gun);
  // 갑판의 물고기 더미
  const pile = new THREE.InstancedMesh(paint(sphere(0.2, 8, 6).scale(0.75, 0.6, 1.5), { color: '#4f74c4', shade: (p) => (p.y < 0 ? 1.9 : 1) }), hull.material, 12);
  for (let i = 0; i < 12; i++) {
    _m.compose(_v.set(((i % 3) - 1) * 0.3, 0.32 + Math.floor(i / 3) * 0.13, 0.34 + ((i * 7) % 5) * 0.05), _q.setFromEuler(_e.set(0, i * 1.9, 0)), _s.set(1, 1, 1));
    pile.setMatrixAt(i, _m);
  }
  pile.count = 0;
  pile.visible = false;
  root.add(pile);
  const lamp = new THREE.Object3D();
  lamp.position.set(0.42, 1.44, -0.95);
  root.add(lamp);
  let kick = 0;
  return {
    root,
    deck: new THREE.Vector3(0, 0.23, -0.4),
    bow: new THREE.Vector3(0, 0.3, 1.36),
    stern: new THREE.Vector3(0, 0.42, -1.2),
    lamp,
    flash: 0,
    set() {},
    ride(x, z, h, lean = 0, lift = 0, dip = 0) {
      const s = Math.sin(h);
      const c = Math.cos(h);
      const f = seaHeight(x + s * 1.1, z + c * 1.1);
      const b = seaHeight(x - s * 1.1, z - c * 1.1);
      root.position.set(x, (f + b) / 2 - dip, z);
      root.rotation.set(-Math.atan2(f - b, 2.2) - lift, h, lean, 'YXZ');
    },
    aim(i, a) {
      gun.rotation.y = a;
    },
    fire() {
      kick = 1;
    },
    muzzle(i, out) {
      return gun.localToWorld(out.set(0, 0.13, 0.5));
    },
    setUpgrade() {},
    setPile(k) {
      pile.count = Math.ceil(k * 12);
      pile.visible = pile.count > 0;
    },
    update(dt) {
      kick = Math.max(0, kick - dt * 6);
      gun.scale.set(1 + kick * 0.15, 1, 1 - kick * 0.3);
    },
  };
}

// ───────────── 물 위의 것들 ─────────────
// 지금 열려 있는 소용돌이들 { x, z, r, k(열린 정도 0~1) }
export function holes(v) {
  const list = v.whirls.map((w) => ({ x: w.x, z: w.z, r: 3.3, k: Math.max(0, Math.min(1, w.t * 1.6, (14 - w.t) * 1.6)) }));
  if (v.pit) list.push({ x: v.pit.x, z: v.pit.z, r: 3.8, k: Math.min(1, v.pit.t * 1.4) });
  return list;
}

// 공통: update(v, dt, t), hide(), whirls(소용돌이도 그리나), tagY(문·상자의 이름표 높이)
export function seaProps(scene, sea) {
  return ART.makeGates ? new ArtProps(scene, sea) : new PlainProps(scene);
}

// 문이 솟고 사라지는 정도 0~1
const gateK = (G, q) => (G.took ? Math.max(0, 1 - (G.t - G.took) * (q.took ? 2.2 : 3)) : Math.min(1, G.t * 2.2, Math.max(0, (GATE.sec - G.t) * 2.5)));
const pickK = (v, P) => (P.done ? Math.max(0, 1 - (v.st - P.at) * 2.5) : Math.min(1, v.st * 2));

// 강화 이름 → 그림 이름(art/boat.js GATE_ICONS·PICK_ICONS)
const ICON = { quick: 'rapid', rope: 'net', fast: 'swift', lure: 'bait', guard: 'shield', glass: 'sand', reel: 'net', rudder: 'helm' };
const icon = (id) => ICON[id] || id;

class ArtProps {
  constructor(scene, sea) {
    this.gates = ART.makeGates({ sea });
    this.buoys = ART.makeCrateBuoys({ sea });
    this.floes = ART.makeFloes(6, { sea });
    this.jellies = ART.makeJellies(9, { sea });
    this.pits = [0, 1].map(() => ART.makeWhirl({ sea }));
    this.all = [this.gates, this.buoys, this.floes, this.jellies, ...this.pits];
    for (const o of this.all) scene.add(o.root);
    this.whirls = true;
    this.tagY = [0.2, -0.3];
  }

  update(v, dt, t) {
    for (const o of this.all) o.hide();
    const G = v.gates;
    if (G) G.list.forEach((q, i) => this.gates.set(i, { x: q.x, z: q.z, yaw: G.h, icon: icon(q.id), k: gateK(G, q) }));
    const P = v.state === 'home' && v.picks;
    if (P) P.list.forEach((q, i) => this.buoys.set(i, { x: q.x, z: q.z, icon: icon(q.id), k: pickK(v, P) }));
    v.floes.slice(0, 6).forEach((f, i) => this.floes.place(i, f.x, f.z, f.r, f.h + (f.wob > 0 ? Math.sin(f.wob * 22) * f.wob * 0.2 : 0)));
    v.jellies.slice(0, 9).forEach((j, i) => this.jellies.place(i, j.x, j.z, 1.15 + Math.sin(t * 3.4 + j.ph) * 0.06));
    holes(v).slice(0, 2).forEach((h, i) => this.pits[i].set(h));
    for (const o of this.all) o.update(dt, t);
  }

  hide() {
    for (const o of this.all) {
      o.hide();
      o.update(0, 0);
    }
  }
}

function gateGeo() {
  // 튜브 문: 흰색과 산호색 줄무늬 아치, 두 발에 둥근 부표
  const arch = new THREE.TorusGeometry(1.75, 0.2, 9, 26, Math.PI);
  paint(arch, { color: '#ffffff' });
  const c = arch.attributes.color;
  const p = arch.attributes.position;
  const red = new THREE.Color('#ff7a55');
  for (let i = 0; i < p.count; i++) {
    if (Math.floor((Math.atan2(p.getY(i), p.getX(i)) / Math.PI) * 7.001) % 2 === 0) c.setXYZ(i, red.r, red.g, red.b);
  }
  const foot = (x) => at(paint(sphere(0.4, 12, 8).scale(1, 0.62, 1), { color: '#ffd04f' }), x, 0.05, 0);
  const plate = at(paint(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 20).rotateX(Math.PI / 2), { color: '#fff6df' }), 0, 1.95, 0);
  const rim = at(paint(new THREE.TorusGeometry(0.62, 0.08, 6, 22), { color: '#ffb52e' }), 0, 1.95, 0);
  return merge([arch, foot(1.75), foot(-1.75), plate, rim]);
}

function buoyGeo() {
  const box = at(paint(new THREE.BoxGeometry(1.15, 0.8, 1.15, 1, 1, 1), { color: '#d99757', shade: (p) => (p.y > 0 ? 1.12 : 0.85) }), 0, 0.42, 0);
  const bands = [-0.4, 0.4].map((x) => at(paint(new THREE.BoxGeometry(0.16, 0.84, 1.2), { color: '#ffd04f' }), x, 0.42, 0));
  const ring = at(paint(torus(0.95, 0.2, 8, 20), { color: '#ff6a4a' }), 0, 0.12, 0);
  return merge([box, ...bands, ring]);
}

// 모난 얼음 조각: 삐뚤빼뚤한 여덟모 판 둘을 비껴 얹는다
function floeGeo() {
  const slab = (r, h, seed, x, y, z) => {
    const g = new THREE.CylinderGeometry(r * 0.88, r, h, 9, 1).toNonIndexed();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.round((Math.atan2(p.getX(i), p.getZ(i)) / Math.PI) * 4.5 + 9) % 9;
      const k = 0.8 + 0.34 * Math.abs(Math.sin(a * 2.3 + seed));
      p.setXYZ(i, p.getX(i) * k, p.getY(i) + (p.getY(i) > 0 ? p.getX(i) * 0.09 : 0), p.getZ(i) * k);
    }
    g.computeVertexNormals();
    paint(g, { color: '#f2fcff', shade: (q, n) => (n.y > 0.5 ? 1.12 : 0.66 + 0.16 * n.x + (q.y > 0 ? 0.18 : 0)) });
    return at(g, x, y, z);
  };
  return merge([slab(1.02, 0.5, 0.4, 0, 0.06, 0), slab(0.55, 0.42, 1.9, -0.3, 0.46, -0.24)]);
}

function jellyGeo() {
  const dome = paint(new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), { color: '#ff9ed0', shade: (p) => 0.85 + p.y * 0.6 });
  dome.scale(1, 0.8, 1);
  const rim = at(paint(torus(0.6, 0.09, 6, 18), { color: '#ffd3ea' }), 0, 0, 0);
  const eyes = [0.2, -0.2].map((x) => at(paint(sphere(0.075, 8, 6), { color: '#3a2140' }), x, 0.26, 0.5));
  const cheeks = [0.34, -0.34].map((x) => at(paint(sphere(0.07, 6, 5).scale(1, 0.6, 0.5), { color: '#ff5f9d' }), x, 0.16, 0.5));
  return merge([dome, rim, ...eyes, ...cheeks]);
}

class PlainProps {
  constructor(scene) {
    this.whirls = false;
    this.tagY = [3.6, 2.5];
    const make = (geo, n, mat = solid()) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.visible = false;
      m.count = 0;
      scene.add(m);
      return m;
    };
    this.gates = make(gateGeo(), 2, solid({ emissive: '#ffffff', emissiveIntensity: 0.12 }));
    this.buoys = make(buoyGeo(), 2);
    this.floes = make(floeGeo(), 6);
    this.jellies = make(jellyGeo(), 9, solid({ emissive: '#ff7fbf', emissiveIntensity: 0.35 }));
  }

  fill(mesh, list, put) {
    let n = 0;
    for (const o of list) {
      if (n >= mesh.instanceMatrix.count) break;
      put(o);
      mesh.setMatrixAt(n++, _m.compose(_v, _q.setFromEuler(_e), _s));
    }
    mesh.count = n;
    mesh.visible = n > 0;
    sendPrefix(mesh.instanceMatrix, n);
  }

  update(v, dt, t) {
    const G = v.gates;
    // 문은 물속에서 통 솟고, 하나를 지나면 그 문은 부풀며 사라지고 다른 문은 가라앉는다
    this.fill(this.gates, G ? G.list : [], (q) => {
      const rise = Math.min(1, G.t * 2.4);
      const pop = 1 - (1 - rise) ** 3 + Math.sin(rise * Math.PI) * 0.18;
      const after = G.took ? Math.min(1, (G.t - G.took) * 2.6) : 0;
      _v.set(q.x, seaHeight(q.x, q.z) - (1 - rise) * 1.6 - (q.took ? 0 : after * 2.4) + Math.sin(t * 2 + q.x) * 0.05, q.z);
      _e.set(0, G.h, Math.sin(t * 1.6 + q.z) * 0.04);
      const k = q.took ? (1 + after * 0.5) * (1 - after * after) : 1;
      _s.set(k, k * pop, k);
    });
    const P = v.state === 'home' && v.picks;
    this.fill(this.buoys, P ? P.list : [], (q) => {
      const after = P.done ? Math.min(1, (v.st - P.at) * 2) : 0;
      _v.set(q.x, seaHeight(q.x, q.z) + Math.sin(t * 2.3 + q.x) * 0.06 - (q.took ? 0 : after * 1.6), q.z);
      _e.set(Math.sin(t * 1.9 + q.x) * 0.07, 0.3 + (q.took ? after * 3 : 0), Math.cos(t * 1.7) * 0.07);
      const k = q.took ? (1 + after * 0.6) * (1 - after * after) : 1;
      _s.set(k, k, k);
    });
    this.fill(this.floes, v.floes, (f) => {
      const w = f.wob > 0 ? Math.sin(f.wob * 22) * f.wob * 0.4 : 0;
      _v.set(f.x, seaHeight(f.x, f.z) + 0.02, f.z);
      _e.set(w + Math.sin(t * 1.2 + f.h) * 0.05, f.h, w * 0.6);
      _s.set(f.r, 1 + f.r * 0.3, f.r);
    });
    this.fill(this.jellies, v.jellies, (j) => {
      const b = Math.sin(t * 3.4 + j.ph);
      _v.set(j.x, seaHeight(j.x, j.z) + 0.06 + b * 0.07, j.z);
      _e.set(-0.25, -0.35 + Math.sin(t * 0.8 + j.ph) * 0.3, b * 0.08);
      _s.set(1.15 + b * 0.09, 1.1 - b * 0.1, 1.15 + b * 0.09);
    });
  }

  hide() {
    for (const m of [this.gates, this.buoys, this.floes, this.jellies]) {
      m.visible = false;
      m.count = 0;
    }
  }
}
