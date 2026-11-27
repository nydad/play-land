// 정적인 부품들을 재질별로 한 덩어리씩 합쳐 그리기 횟수를 줄인다.
// keep(mesh) → true면 그대로 둔다(움직이는 부품, 투명 재질 등)
// exact를 켜면 그림자를 드리우고 받는 설정(castShadow·receiveShadow)까지 같은 메시만 합쳐 그림자를 보존한다.
// 기본값(false)은 재질별로 묶고, 하나라도 그림자를 드리우면 덩어리 전체가 드리운다.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sendPrefix, inView, boundsOf, instancedDepth } from '../fx.js';

const _inv = new THREE.Matrix4();
const _m = new THREE.Matrix4();

export function mergeStatic(root, keep = () => false, { exact = false } = {}) {
  root.updateWorldMatrix(true, true);
  _inv.copy(root.matrixWorld).invert();
  const groups = new Map();
  const victims = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || keep(o)) return;
    // 움직이는 부모(이름표 붙은 관절) 아래는 건드리지 않는다
    for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.dynamic) return;
    if (Array.isArray(o.material)) return;
    const key = exact ? `${o.material.uuid}:${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}` : o.material.uuid;
    if (!groups.has(key)) groups.set(key, { mat: o.material, geos: [], cast: false, recv: false });
    const g = groups.get(key);
    let geo = o.geometry.clone();
    _m.multiplyMatrices(_inv, o.matrixWorld);
    geo.applyMatrix4(_m);
    if (geo.index) geo = geo.toNonIndexed();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    geo.clearGroups();
    g.geos.push(geo);
    g.cast ||= o.castShadow;
    g.recv ||= o.receiveShadow;
    victims.push(o);
  });
  for (const o of victims) o.removeFromParent();
  for (const g of groups.values()) {
    // 색 속성 유무가 섞이면 합칠 수 없으니 없는 쪽에 흰색을 채운다
    const hasColor = g.geos.some((x) => x.attributes.color);
    if (hasColor) for (const x of g.geos) if (!x.attributes.color) x.setAttribute('color', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 3).fill(1), 3));
    const merged = mergeGeometries(g.geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, g.mat);
    mesh.castShadow = g.cast;
    mesh.receiveShadow = g.recv;
    root.add(mesh);
  }
  return root;
}

// ───────────── 대리 메시 여럿을 인스턴스 하나로 ─────────────
// 같은 모양과 재질 값의 메시를 각각 지어 uuid 난수 차례를 지킨다. 메시는 숨긴 채 자리와 움직임을 맡기고
// 층(InstancedMesh 하나)이 보이는 대리들을 한꺼번에 그린다.
// 대리의 matrixWorld를 그대로 인스턴스 행렬로 쓴다(Game.render가 장면 행렬을 갱신한 뒤 update). 층은 그리기만 하니 따로 도는 난수(fx.js aside) 안에서 짓는다.
// color: 재질 색만 다른 것끼리(깃발 천) 인스턴스 색으로 나눈다(재질 색은 흰색: 흰색 × 인스턴스 색 = 원래 색)

export class ProxyLayer {
  constructor(scene, geometry, material, cap, { cast = false, receive = false, color = false } = {}) {
    // 재질은 사본(같은 재질 객체를 보통 메시와 같이 쓰면 three가 프로그램을 번갈아 다시 고른다)
    const mat = material.clone();
    if (color) mat.color.set(0xffffff);
    this.mesh = new THREE.InstancedMesh(geometry, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (color) {
      this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
    this.mesh.castShadow = cast;
    this.mesh.receiveShadow = receive;
    // 색 층(인스턴스 색)은 깊이 재질을 따로 쓴다: 같이 쓰는 instancedDepth()를 인스턴스 색이 없는 묶음(물건 층·울타리)과 번갈아 쓰면
    // three가 그림자 패스에서 프로그램을 프레임마다 두 번 다시 고른다(instancingColor가 바뀐다)
    this.mesh.customDepthMaterial = color ? new THREE.MeshDepthMaterial() : instancedDepth();
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.scene = scene;
    this.cap = cap;
    this.color = color;
    this.sphere = boundsOf(geometry);
    this.items = [];
    this.slots = [];
  }

  // 대리 메시를 넣는다(숨긴다). 색 층이면 그 메시 재질의 색을 인스턴스 색으로
  add(mesh) {
    mesh.visible = false;
    this.items.push({ mesh, color: this.color ? mesh.material.color.clone() : null });
  }

  // 장면에 붙어 있고 부모·조상이 다 보이면 그린다(대리 메시 자신은 숨겼으니 부모부터 본다)
  live(o) {
    for (let p = o.parent; p; p = p.parent) {
      if (!p.visible) return false;
      if (p === this.scene) return true;
    }
    return false;
  }

  update() {
    const mesh = this.mesh;
    let n = 0;
    let colors = false;
    for (const it of this.items) {
      if (n >= this.cap || !this.live(it.mesh)) continue;
      const m = it.mesh.matrixWorld;
      if (!inView(m, this.sphere)) continue;
      mesh.setMatrixAt(n, m);
      if (this.color && this.slots[n] !== it) {
        this.slots[n] = it;
        mesh.setColorAt(n, it.color);
        colors = true;
      }
      n++;
    }
    mesh.count = n;
    mesh.visible = n > 0;
    sendPrefix(mesh.instanceMatrix, n);
    if (colors) sendPrefix(mesh.instanceColor, n);
  }
}

// ───────────── 색·거칠기·금속성만 다른 재질끼리 한 덩어리로 ─────────────
// group 바로 아래 메시 가운데 맵 없는 불투명 MeshStandardMaterial을, 그림자 드리움·받음과 면·빛남이 같은 것끼리 하나로 합친다.
// 색은 정점 색으로, 거칠기·금속성은 정점 값으로 옮겨 셰이더의 색·거칠기·금속성 계산을 보존한다.
// 색과 거칠기만 다른 나무 받침·테·쟁반 같은 부품을 한 번에 그린다.
// uuid 난수 차례를 지키도록 기존 메시는 각각 지은 뒤 떼고, 합친 덩어리는 부르는 쪽이 aside(fx.js) 안에서 짓는다.
// 움직이는 부품(이름 붙은 관절)은 그 Group마다 따로 부른다
const PBR_MATS = new Map();
function pbrMaterial(m) {
  const key = [m.side, m.flatShading, m.emissive.getHex(), m.emissiveIntensity, m.envMapIntensity, m.fog].join();
  if (PBR_MATS.has(key)) return PBR_MATS.get(key);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: m.side, flatShading: m.flatShading, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, envMapIntensity: m.envMapIntensity, fog: m.fog });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec2 pbr;\nvarying vec2 vPbr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvPbr = pbr;');
    s.fragmentShader = 'varying vec2 vPbr;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPbr.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPbr.y;');
  };
  mat.customProgramCacheKey = () => 'pbr-vertex';
  PBR_MATS.set(key, mat);
  return mat;
}
const BASE_OBC = THREE.Material.prototype.onBeforeCompile;
const plainStd = (m) =>
  !!m &&
  m.isMeshStandardMaterial &&
  !m.isMeshPhysicalMaterial &&
  !m.vertexColors &&
  !m.transparent &&
  !(m.alphaTest > 0) &&
  m.opacity === 1 &&
  !m.map &&
  !m.normalMap &&
  !m.bumpMap &&
  !m.roughnessMap &&
  !m.metalnessMap &&
  !m.emissiveMap &&
  !m.alphaMap &&
  !m.aoMap &&
  !m.lightMap &&
  !m.displacementMap &&
  !m.envMap &&
  !m.wireframe &&
  m.depthTest &&
  m.depthWrite &&
  !m.polygonOffset &&
  m.blending === THREE.NormalBlending &&
  m.onBeforeCompile === BASE_OBC;
export function mergePBR(group) {
  const buckets = new Map();
  for (const o of group.children) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !plainStd(o.material) || !o.visible || o.renderOrder !== 0) continue;
    if (o.customDepthMaterial || (o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length)) continue;
    const m = o.material;
    const key = [o.castShadow, o.receiveShadow, m.side, m.flatShading, m.emissive.getHex(), m.emissiveIntensity, m.envMapIntensity, m.fog].join();
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  }
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = list.map((o) => {
      o.updateMatrix();
      let geo = o.geometry.clone();
      geo.applyMatrix4(o.matrix);
      if (geo.index) geo = geo.toNonIndexed();
      for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
      geo.clearGroups();
      const n = geo.attributes.position.count;
      const col = new Float32Array(n * 3);
      const pbr = new Float32Array(n * 2);
      const c = o.material.color;
      for (let i = 0; i < n; i++) {
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
        pbr[i * 2] = o.material.roughness;
        pbr[i * 2 + 1] = o.material.metalness;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('pbr', new THREE.BufferAttribute(pbr, 2));
      return geo;
    });
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, pbrMaterial(list[0].material));
    mesh.castShadow = list[0].castShadow;
    mesh.receiveShadow = list[0].receiveShadow;
    for (const o of list) o.removeFromParent();
    group.add(mesh);
  }
  return group;
}
