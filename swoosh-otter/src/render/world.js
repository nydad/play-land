// 코스를 그린다. 길을 따라 48m 조각(chunk)으로 나눠, 카메라 앞쪽만 만들고 지나간 것은 치운다.
// 조각 하나 = 땅(몽글 눈) + 나무·장애물(같은 모양끼리 인스턴싱) + 블록(지붕·다리·점프대·유빙·얼음판) + 패드 + 조개.
import * as THREE from 'three';
import { OBST, SURF, THEME } from '../sim/constants.js';
import { blockTop, HILL_U } from '../sim/course.js';
import { moverU } from '../sim/rider.js';
import { customModel, propModel, shellModel } from './models.js';
import { checkerTexture, chevronTexture, facadeTexture, labelTexture, multTexture, plankTexture, powderNormal, snowNormal, waveNormal } from './tex.js';

const CH = 48;
const AHEAD = 430, BEHIND = 50;
const N_IN = 44, N_OUT = 18;
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), YAXIS = new THREE.Vector3(0, 1, 0);
const P3 = [0, 0, 0];
const col = new THREE.Color();

// 눈 재질: 노멀 맵 + 반짝이(시선이 바뀌면 반짝반짝)
function snowMaterial(normalMap, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, normalMap, normalScale: new THREE.Vector2(1, 1), ...extra });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.sparkle = World.sparkle;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWp;
uniform float sparkle;
float hsh(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace('#include <dithering_fragment>', `
  {
    vec3 cell = floor(vWp * 16.0);
    float h = hsh(cell);
    vec3 vd = normalize(cameraPosition - vWp);
    float tw = hsh(cell + floor(vd * 7.0));
    float d = length(cameraPosition - vWp);
    float g = step(0.982, h) * step(0.55, tw) * (1.0 - smoothstep(18.0, 55.0, d));
    gl_FragColor.rgb += g * sparkle * vec3(1.3, 1.35, 1.45);
  }
#include <dithering_fragment>`);
  };
  m.customProgramCacheKey = () => 'snow-sparkle';
  return m;
}

// 얼음판 재질: 구멍(물이 보이는 곳)은 그리지 않는다
function iceSheetMaterial(normalMap, holes) {
  const m = new THREE.MeshStandardMaterial({ color: '#d4f0ff', roughness: 0.16, metalness: 0, normalMap, normalScale: new THREE.Vector2(0.12, 0.12), transparent: true, opacity: 0.9, envMapIntensity: 1.3 });
  const n = Math.max(1, holes.length);
  const arr = holes.length ? holes : [{ x: 0, z: 0, rs: 0, r: 0, h: 0 }];
  m.onBeforeCompile = (sh) => {
    sh.uniforms.holeA = { value: arr.map((h) => new THREE.Vector4(h.x, h.z, h.rs, h.r)) };
    sh.uniforms.holeH = { value: arr.map((h) => h.h) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vWp;
uniform vec4 holeA[${n}];
uniform float holeH[${n}];`)
      .replace('void main() {', `void main() {
  for (int i = 0; i < ${n}; i++) {
    vec2 d = vWp.xz - holeA[i].xy;
    float h = holeH[i];
    float a = dot(d, vec2(sin(h), -cos(h))) / max(0.01, holeA[i].z);
    float b = dot(d, vec2(cos(h), sin(h))) / max(0.01, holeA[i].w);
    if (a * a + b * b < 1.0) discard;
  }`);
  };
  m.customProgramCacheKey = () => `ice-holes-${n}-${arr.map((h) => h.x.toFixed(1)).join(',')}`;
  return m;
}

export class World {
  static sparkle = { value: 1 };

  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.chunks = new Map();
    this.course = null;
    this.t = 0;
    const sn = snowNormal(512);
    const wave = waveNormal(256);
    const waterN = wave.clone();
    waterN.needsUpdate = true;
    this.mat = {
      snow: snowMaterial(sn),
      trail: snowMaterial(powderNormal(256), { normalScale: new THREE.Vector2(1.1, 1.1), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      prop: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.6, 1.6, 1.6) }),
      ice: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.86, emissive: '#3a8fd0', emissiveIntensity: 0.35, envMapIntensity: 1.6 }),
      water: new THREE.MeshStandardMaterial({ color: '#1f88cf', roughness: 0.05, metalness: 0, normalMap: waterN, normalScale: new THREE.Vector2(0.45, 0.45), envMapIntensity: 1.25 }),
      chasm: new THREE.MeshBasicMaterial({ color: '#2b4f9a', fog: true }),
      wood: new THREE.MeshStandardMaterial({ vertexColors: true, map: plankTexture(), roughness: 0.78 }),
      wet: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.0, normalMap: wave, normalScale: new THREE.Vector2(0.04, 0.04), envMapIntensity: 0.8 }),
      facade: [0, 1, 2, 3].map((k) => new THREE.MeshStandardMaterial({ map: facadeTexture(k), roughness: 0.85, emissive: '#ffffff', emissiveMap: facadeTexture(k), emissiveIntensity: 0 })),
      pad: new THREE.MeshStandardMaterial({ map: chevronTexture(false), emissive: '#ffffff', emissiveMap: chevronTexture(false), emissiveIntensity: 0.55, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      padGold: new THREE.MeshStandardMaterial({ map: chevronTexture(true), emissive: '#ffffff', emissiveMap: chevronTexture(true), emissiveIntensity: 0.9, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      decal: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false }),
      checker: new THREE.MeshStandardMaterial({ map: checkerTexture(), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
      mult: [1, 2, 3, 4, 5].map((m) => new THREE.MeshBasicMaterial({ map: multTexture(m), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })),
      banner: new Map(),
      shell: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.28, emissive: '#ff9a10', emissiveIntensity: 0.45, envMapIntensity: 1.6 }),
    };
    this.waterTex = waterN;
    this.shellGeo = shellModel().base;
    this.dynamic = []; // 움직이는 것(눈덩이, 풍차 날개)
    this.shellAt = new Map(); // 조개 id → [chunk, index]
    this.obstAt = new Map(); // 장애물 id → [instanced mesh, index]
    this.hiddenShells = new Set();
    this.hiddenObst = new Set();
  }

  setCourse(c, theme) {
    this.clear();
    this.course = c;
    this.theme = theme;
    // 조각마다 담을 것 미리 나누기
    const n = Math.max(1, Math.ceil(c.length / CH));
    this.lists = Array.from({ length: n }, () => ({ props: [], obst: [], blocks: [], pads: [], shells: [], voids: [], holes: [] }));
    const at = (s) => this.lists[Math.max(0, Math.min(n - 1, Math.floor(s / CH)))];
    for (const p of c.props) at(p.s).props.push(p);
    for (const o of c.obstacles) at(o.s).obst.push(o);
    for (const b of c.blocks) at((b.s0 + b.s1) / 2).blocks.push(b);
    for (const p of c.pads) at(p.s).pads.push(p);
    for (const p of c.shells) at(p.s).shells.push(p);
    for (const v of c.voids) at((v.s0 + v.s1) / 2).voids.push(v);
    for (const h of c.holes) at(h.s).holes.push(h);
    // 저녁·밤에는 창문 불빛
    const lit = theme === THEME.ROOF ? 0.9 : theme === THEME.AURORA ? 1.1 : 0;
    for (const m of this.mat.facade) m.emissiveIntensity = lit * 0.35;
    this.hiddenShells.clear();
    this.hiddenObst.clear();
  }

  clear() {
    for (const ch of this.chunks.values()) this.disposeChunk(ch);
    this.chunks.clear();
    this.dynamic = [];
    this.shellAt.clear();
    this.obstAt.clear();
  }
  disposeChunk(ch) {
    this.root.remove(ch.group);
    ch.group.traverse((o) => {
      if (o.geometry && !o.userData.shared) o.geometry.dispose();
      if (o.material && o.userData.ownMat) o.material.dispose();
    });
    this.dynamic = this.dynamic.filter((d) => d.chunk !== ch);
    for (const p of ch.shellIds) this.shellAt.delete(p);
    for (const id of ch.obstIds) this.obstAt.delete(id);
  }

  // 카메라가 있는 s 둘레 조각을 만들고 먼 것은 치운다(한 프레임에 하나씩 만들어 끊김을 줄인다)
  update(s, dt, t, force = false) {
    this.t = t;
    const c = this.course;
    if (!c) return;
    const a = Math.max(0, Math.floor((s - BEHIND) / CH)), b = Math.min(this.lists.length - 1, Math.floor((s + AHEAD) / CH));
    for (const [k, ch] of this.chunks) if (k < a || k > b) { this.disposeChunk(ch); this.chunks.delete(k); }
    let built = 0;
    // 가까운 것부터
    for (let k = Math.max(a, Math.floor(s / CH) - 1); k <= b && (force || built < 1); k++) if (!this.chunks.has(k)) { this.chunks.set(k, this.buildChunk(k)); built++; }
    for (let k = a; k <= b && (force || built < 1); k++) if (!this.chunks.has(k)) { this.chunks.set(k, this.buildChunk(k)); built++; }
    // 물결
    this.waterTex.offset.set(t * 0.012, t * 0.02);
    // 움직이는 것
    for (const d of this.dynamic) d.update(t, dt);
    // 조개는 빙글빙글
    const spin = t * 2.4;
    for (const ch of this.chunks.values()) {
      if (!ch.shells) continue;
      const m = ch.shells;
      for (let i = 0; i < ch.shellList.length; i++) {
        const p = ch.shellList[i];
        const hidden = this.hiddenShells.has(p.id);
        c.toWorld(p.s, p.u, p.y - 0.45 + 0.12 * Math.sin(t * 3 + p.id), P3);
        tmpQ.setFromAxisAngle(YAXIS, spin + p.id * 0.7);
        tmpS.setScalar(hidden ? 0.0001 : 1.15);
        tmpM.compose(tmpP.set(P3[0], P3[1], P3[2]), tmpQ, tmpS);
        m.setMatrixAt(i, tmpM);
      }
      m.instanceMatrix.needsUpdate = true;
    }
  }

  hideShell(id) { this.hiddenShells.add(id); }
  hideObstacle(o) {
    this.hiddenObst.add(o.id);
    const hit = this.obstAt.get(o.id);
    if (!hit) return;
    for (const [mesh, i] of hit) {
      mesh.getMatrixAt(i, tmpM);
      tmpM.decompose(tmpP, tmpQ, tmpS);
      tmpM.compose(tmpP, tmpQ, tmpS.setScalar(0.0001));
      mesh.setMatrixAt(i, tmpM);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // ── 조각 하나 만들기
  buildChunk(k) {
    const c = this.course;
    const L = this.lists[k];
    const s0 = k * CH, s1 = Math.max(s0 + 2, Math.min(c.length, s0 + CH));
    const group = new THREE.Group();
    const ch = { k, group, shellIds: [], obstIds: [], shells: null, shellList: [] };
    group.add(this.terrainMesh(s0, s1));
    this.placeThings(ch, L);
    this.blocks(ch, L);
    this.waters(ch, L);
    this.pads(ch, L);
    this.markings(ch, s0, s1);
    if (L.shells.length) {
      const m = new THREE.InstancedMesh(this.shellGeo, this.mat.shell, L.shells.length);
      m.userData.shared = true;
      m.castShadow = false;
      m.frustumCulled = false;
      ch.shells = m;
      ch.shellList = L.shells;
      for (const p of L.shells) { this.shellAt.set(p.id, ch); ch.shellIds.push(p.id); }
      group.add(m);
    }
    this.root.add(group);
    return ch;
  }

  // 땅: 길 안은 촘촘(0.8m), 바깥은 점점 성기게(언덕)
  terrainMesh(s0, s1) {
    const c = this.course;
    const rows = Math.ceil(s1 - s0) + 1;
    const cols = N_IN + 2 * N_OUT;
    const pos = new Float32Array(rows * cols * 3);
    const uv = new Float32Array(rows * cols * 2);
    const clr = new Float32Array(rows * cols * 3);
    const us = new Float32Array(cols);
    const snow = new THREE.Color('#f7faff'), snowB = new THREE.Color('#e9f0fa'), rockC = new THREE.Color('#8a909c');
    const bed = new THREE.Color('#5a7895'), street = new THREE.Color('#646a75');
    const theme = this.theme;
    for (let r = 0; r < rows; r++) {
      const s = Math.min(s1, s0 + r);
      const W = c.halfWidth(s) + 2.5;
      for (let q = 0; q < N_IN; q++) us[N_OUT + q] = -W + (2 * W * q) / (N_IN - 1);
      for (let q = 0; q < N_OUT; q++) {
        const d = W + (HILL_U - W) * ((q + 1) / N_OUT) ** 1.7;
        us[N_OUT - 1 - q] = -d;
        us[N_OUT + N_IN + q] = d;
      }
      for (let q = 0; q < cols; q++) {
        const u = us[q];
        let y = c.terrain(s, u);
        const au = Math.abs(u);
        // 보이기만 하는 잔 몽글함(바깥은 크게)
        const lump = Math.sin(s * 1.7 + u * 0.9) * Math.sin(u * 1.3 - s * 0.6);
        y += au < W ? lump * 0.03 : lump * 0.18;
        c.toWorld(s, u, y, P3);
        const i = r * cols + q;
        pos[i * 3] = P3[0];
        pos[i * 3 + 1] = P3[1];
        pos[i * 3 + 2] = P3[2];
        uv[i * 2] = u * 0.2;
        uv[i * 2 + 1] = s * 0.2;
        // 색: 눈(조금씩 얼룩), 물 밑·길바닥, 가파른 곳은 바위
        const lv = c.hazardLevel(s, u);
        col.copy(snow).lerp(snowB, 0.5 + 0.5 * Math.sin(s * 0.21 + u * 0.17) * Math.sin(u * 0.11 - s * 0.07));
        if (lv > -Infinity && y < lv + 0.3) col.copy(c.hazardKind(s, u) === 'alley' ? street : bed);
        if (theme === THEME.AURORA) col.lerp(new THREE.Color('#e8e6ff'), 0.3);
        clr[i * 3] = col.r;
        clr[i * 3 + 1] = col.g;
        clr[i * 3 + 2] = col.b;
      }
    }
    const idx = [];
    // 위에서 볼 때 반시계(앞면이 위)
    for (let r = 0; r < rows - 1; r++) for (let q = 0; q < cols - 1; q++) {
      const a = r * cols + q, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, b, d, b, e, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.BufferAttribute(clr, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // 가파른 면은 바위색
    const nrm = g.attributes.normal;
    for (let i = 0; i < nrm.count; i++) {
      const ny = nrm.getY(i);
      if (ny < 0.72) {
        col.fromBufferAttribute(g.attributes.color, i).lerp(rockC, Math.min(1, (0.72 - ny) * 3.2));
        g.attributes.color.setXYZ(i, col.r, col.g, col.b);
      }
    }
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, this.mat.snow);
    m.receiveShadow = true;
    return m;
  }

  // 나무·바위·장애물: 같은 모양끼리 한 번에(인스턴싱)
  placeThings(ch, L) {
    const c = this.course;
    const groups = new Map();
    const add = (kind, variant, s, u, y, rot, scale, obst) => {
      const key = `${kind}:${variant}`;
      if (!groups.has(key)) groups.set(key, { kind, variant, list: [] });
      groups.get(key).list.push({ s, u, y, rot, scale, obst });
    };
    for (const p of L.props) {
      if (['barn', 'startGate', 'finishGate'].includes(p.kind) || (p.kind === 'house' && p.w)) { this.custom(ch, p); continue; }
      if (p.kind === 'flagPair') { for (const side of [-1, 1]) add('flag', 0, p.s, p.u + side * (p.w || 4), p.y, 0, 1); continue; }
      if (p.kind === 'skates') continue;
      const variant = p.kind === 'tree' || p.kind === 'pine' || p.kind === 'rock' || p.kind === 'cliff' ? Math.floor((p.s * 7.3 + p.u * 3.1) % 3 + 3) % 3 : p.kind === 'flag' ? (p.k || 0) % 4 : 0;
      // 길에서 먼 나무는 가벼운 모양
      const far = p.kind === 'tree' && Math.abs(p.u) > c.halfWidth(p.s) + 20;
      add(far ? 'treeFar' : p.kind, variant, p.s, p.u, p.y - (p.kind === 'tree' || p.kind === 'pine' ? 0.25 : 0), p.rot ?? 0, p.scale ?? 1);
    }
    for (const o of L.obst) {
      if (o.skin === false) continue;
      const kind = o.look || o.kind;
      if (o.mover) { this.mover(ch, o); continue; }
      const variant = kind === 'tree' || kind === 'pine' || kind === 'rock' || kind === 'crystal' ? (o.id % 3) : kind === 'pumpkin' ? o.id % 2 : 0;
      add(kind, variant, o.s, o.u, o.y, o.rot ?? 0, o.scale ?? 1, o);
    }
    for (const gr of groups.values()) {
      const m = propModel(gr.kind, gr.variant);
      if (!m) continue;
      const parts = [[m.base, this.mat.prop, true], [m.glow, this.mat.glow, false], [m.ice, this.mat.ice, false]];
      for (const [geo, mat, shadow] of parts) {
        if (!geo) continue;
        const im = new THREE.InstancedMesh(geo, mat, gr.list.length);
        im.userData.shared = true;
        im.castShadow = shadow && gr.kind !== 'treeFar';
        im.receiveShadow = shadow;
        gr.list.forEach((it, i) => {
          c.toWorld(it.s, it.u, it.y, P3);
          tmpQ.setFromAxisAngle(YAXIS, -c.headingAt(it.s) + it.rot);
          const hidden = it.obst && this.hiddenObst.has(it.obst.id);
          tmpS.setScalar(hidden ? 0.0001 : it.scale);
          tmpM.compose(tmpP.set(P3[0], P3[1], P3[2]), tmpQ, tmpS);
          im.setMatrixAt(i, tmpM);
          if (it.obst) {
            if (!this.obstAt.has(it.obst.id)) { this.obstAt.set(it.obst.id, []); ch.obstIds.push(it.obst.id); }
            this.obstAt.get(it.obst.id).push([im, i]);
          }
        });
        im.computeBoundingSphere();
        ch.group.add(im);
      }
      // 풍차 날개
      if (m.spin) for (const it of gr.list) {
        const mesh = new THREE.Mesh(m.spin, this.mat.prop);
        mesh.userData.shared = true;
        c.toWorld(it.s, it.u, it.y, P3);
        const yaw = -c.headingAt(it.s) + it.rot;
        const holder = new THREE.Group();
        holder.position.set(P3[0], P3[1], P3[2]);
        holder.rotation.y = yaw;
        holder.scale.setScalar(it.scale);
        mesh.position.set(...m.spinAt);
        holder.add(mesh);
        ch.group.add(holder);
        this.dynamic.push({ chunk: ch, update: (t) => { mesh.rotation.z = t * 0.8; } });
      }
    }
  }

  mover(ch, o) {
    const c = this.course;
    const m = propModel(o.kind, 0);
    const mesh = new THREE.Mesh(m.base, this.mat.prop);
    mesh.userData.shared = true;
    mesh.castShadow = true;
    const holder = new THREE.Group();
    holder.add(mesh);
    holder.scale.setScalar(o.scale || 1);
    mesh.position.y = -1.1;
    holder.position.y = 1.1;
    const outer = new THREE.Group();
    outer.add(holder);
    ch.group.add(outer);
    let last = null;
    this.dynamic.push({
      chunk: ch,
      update: () => {
        const t = this.clock ?? 0;
        const u = moverU(o, t);
        const y = c.groundAt(o.s, u);
        c.toWorld(o.s, u, y, P3);
        outer.position.set(P3[0], P3[1], P3[2]);
        outer.rotation.y = -c.headingAt(o.s);
        if (last !== null) holder.rotation.z -= (u - last) / (1.1 * (o.scale || 1));
        last = u;
      },
    });
  }

  custom(ch, p) {
    const c = this.course;
    const m = customModel(p.kind === 'house' ? { ...p, h: p.y - (c.elevAt(p.s) - 13) } : p);
    if (!m) return;
    const y = p.kind === 'house' ? c.elevAt(p.s) - 13 : p.kind === 'barn' ? c.groundAt(p.s, p.u) - 0.05 : p.y;
    c.toWorld(p.s, p.u, y, P3);
    const g = new THREE.Group();
    g.position.set(P3[0], P3[1], P3[2]);
    g.rotation.y = -c.headingAt(p.s) + (p.rot || 0);
    for (const [geo, mat, sh] of [[m.base, this.mat.prop, true], [m.glow, this.mat.glow, false], [m.ice, this.mat.ice, false]]) {
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = sh;
      mesh.receiveShadow = sh;
      g.add(mesh);
    }
    if (p.kind === 'startGate' || p.kind === 'finishGate') {
      const label = p.kind === 'startGate' ? labelTexture('출발!', { bg: '#ff5a4f' }) : labelTexture('결승선', { bg: '#2f6fe0' });
      const ban = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2 * p.w, 14), 2.0), new THREE.MeshStandardMaterial({ map: label, side: THREE.DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveMap: label, emissiveIntensity: 0.25 }));
      ban.userData.ownMat = true;
      ban.position.set(0, 3.85, 0.1);
      g.add(ban);
    }
    ch.group.add(g);
  }

  // ── 블록: 얼음판, 유빙, 다리·부두, 점프대, 지붕(건물), 얼음 다리
  blocks(ch, L) {
    const c = this.course;
    const floes = [], woods = [], snowTops = [], wetTops = [], walls = [[], [], [], []], ices = [];
    for (const b of L.blocks) {
      if (b.kind === 'ice') this.iceSheet(ch, b);
      else if (b.kind === 'floe') floes.push(b);
      else if (b.kind === 'bridge' || b.kind === 'pier') woods.push(this.deckGeo(b));
      else if (b.kind === 'ramp' || b.kind === 'bigramp') woods.push(this.rampGeo(b));
      else if (b.kind === 'icebridge') ices.push(this.iceBridgeGeo(b));
      else if (b.kind === 'roof') this.building(b, b.surf === SURF.SNOW ? snowTops : wetTops, walls[b.style % 4]);
    }
    if (floes.length) ch.group.add(this.meshOf(mergeAll(floes.map((b) => this.floeGeo(b))), this.mat.snow, true));
    if (woods.length) ch.group.add(this.meshOf(mergeAll(woods), this.mat.wood, true));
    if (ices.length) ch.group.add(this.meshOf(mergeAll(ices), this.mat.ice, false));
    if (snowTops.length) ch.group.add(this.meshOf(mergeAll(snowTops), this.mat.snow, true));
    if (wetTops.length) ch.group.add(this.meshOf(mergeAll(wetTops), this.mat.wet, true));
    walls.forEach((list, k) => { if (list.length) ch.group.add(this.meshOf(mergeAll(list), this.mat.facade[k], true)); });
    void c;
  }
  meshOf(g, mat, shadow) {
    const m = new THREE.Mesh(g, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  }

  iceSheet(ch, b) {
    const c = this.course;
    const holes = (b.cuts || []).map((h) => {
      c.toWorld(h.s, h.u, 0, P3);
      return { x: P3[0], z: P3[2], rs: h.rs, r: h.r, h: c.headingAt(h.s) };
    });
    const mat = iceSheetMaterial(this.mat.wet.normalMap, holes);
    const u0 = Math.max(b.u0, -60), u1 = Math.min(b.u1, 60);
    const g = gridGeo(c, b.s0, b.s1, u0, u1, 2, 3, () => b.y0, 0.08);
    const m = new THREE.Mesh(g, mat);
    m.userData.ownMat = true;
    m.receiveShadow = true;
    m.renderOrder = 1;
    ch.group.add(m);
    // 구멍 테두리(하얀 얼음 턱)
    const rims = [];
    for (const h of b.cuts || []) {
      const n = 22;
      const pos = [], clr = [], idx = [];
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * Math.PI * 2;
        for (const [f, dy] of [[1.0, 0.0], [1.08, 0.12], [1.25, 0.02]]) {
          c.toWorld(h.s + Math.cos(a) * h.rs * f, h.u + Math.sin(a) * h.r * f, b.y0 + dy, P3);
          pos.push(P3[0], P3[1], P3[2]);
          col.set(dy > 0.05 ? '#ffffff' : '#cfe6f6');
          clr.push(col.r, col.g, col.b);
        }
      }
      for (let k = 0; k < n; k++) for (let q = 0; q < 2; q++) {
        const a = k * 3 + q, d = (k + 1) * 3 + q;
        idx.push(a, d, a + 1, a + 1, d, d + 1);
      }
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g2.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
      g2.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g2.setIndex(idx);
      g2.computeVertexNormals();
      rims.push(g2);
    }
    if (rims.length) ch.group.add(this.meshOf(mergeAll(rims), this.mat.snow, false));
  }

  floeGeo(b) {
    const c = this.course;
    const cs = (b.s0 + b.s1) / 2, cu = (b.u0 + b.u1) / 2, rs = (b.s1 - b.s0) / 2, ru = (b.u1 - b.u0) / 2;
    const n = 14;
    const seed = Math.abs(Math.sin(cs * 12.9 + cu * 7.1));
    const pos = [], clr = [], uv = [], idx = [];
    const top = b.y0, bot = b.y0 - 0.9;
    const ring = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const f = 0.86 + 0.14 * Math.abs(Math.sin(a * 3.1 + seed * 20));
      ring.push([cs + Math.cos(a) * rs * f, cu + Math.sin(a) * ru * f]);
    }
    const push = (s, u, y, color) => {
      c.toWorld(s, u, y, P3);
      pos.push(P3[0], P3[1], P3[2]);
      col.set(color);
      clr.push(col.r, col.g, col.b);
      uv.push(u * 0.2, s * 0.2);
      return pos.length / 3 - 1;
    };
    const center = push(cs, cu, top + 0.06, '#ffffff');
    const tops = ring.map(([s, u]) => push(s, u, top, '#f4f8ff'));
    for (let k = 0; k < n; k++) idx.push(center, tops[(k + 1) % n], tops[k]);
    // 옆면
    const sideTop = ring.map(([s, u]) => push(s, u, top, '#dcefff'));
    const sideBot = ring.map(([s, u]) => push(s + (s - cs) * 0.04, u + (u - cu) * 0.04, bot, '#7fc4e8'));
    for (let k = 0; k < n; k++) {
      const a = sideTop[k], b2 = sideTop[(k + 1) % n], d = sideBot[k], e = sideBot[(k + 1) % n];
      idx.push(a, b2, d, b2, e, d);
    }
    return geoOf(pos, clr, uv, idx);
  }

  deckGeo(b) {
    const c = this.course;
    const parts = [];
    const r = (k) => Math.abs(Math.sin(k * 91.7 + b.s0));
    const plank = 0.5;
    const top = (s, u) => blockTop(b, Math.min(b.s1, Math.max(b.s0, s)), Math.min(b.u1, Math.max(b.u0, u))) ?? b.y0;
    for (let s = b.s0, k = 0; s < b.s1 - 0.01; s += plank, k++) {
      const s2 = Math.min(b.s1, s + plank - 0.05);
      parts.push(boxSU(c, s, s2, b.u0, b.u1, (ss, uu) => top(ss, uu), 0.16, `hsl(28, 45%, ${38 + r(k) * 12}%)`, true));
    }
    // 기둥(물속으로)
    for (let s = b.s0 + 0.5; s < b.s1; s += 3.2) for (const u of [b.u0 + 0.15, b.u1 - 0.15]) {
      const y = top(s, u);
      parts.push(boxSU(c, s - 0.15, s + 0.15, u - 0.15, u + 0.15, () => y - 0.15, 3.2, '#5e3f2a', false));
      parts.push(boxSU(c, s - 0.18, s + 0.18, u - 0.18, u + 0.18, () => y + 0.55, 0.7, '#6e4a2f', false));
    }
    // 난간 대
    for (const u of [b.u0 + 0.15, b.u1 - 0.15]) parts.push(boxSU(c, b.s0, b.s1, u - 0.06, u + 0.06, (ss) => top(ss, u) + 0.95, 0.12, '#7a5233', false));
    return mergeAll(parts);
  }

  rampGeo(b) {
    const c = this.course;
    const parts = [];
    const n = Math.ceil((b.s1 - b.s0) / 0.5);
    const big = b.kind === 'bigramp';
    for (let k = 0; k < n; k++) {
      const s = b.s0 + (k * (b.s1 - b.s0)) / n, s2 = b.s0 + ((k + 1) * (b.s1 - b.s0)) / n;
      const stripe = big ? ['#ff5a4f', '#ffffff', '#3d9bff', '#ffcf3a'][k % 4] : k % 2 ? '#c58a52' : '#b07745';
      parts.push(boxSU(c, s, s2 + 0.02, b.u0, b.u1, (ss, uu) => blockTop(b, Math.min(ss, b.s1), uu) ?? b.y0, 0.14, stripe, true));
    }
    // 옆판(땅까지)
    for (const u of [b.u0, b.u1]) {
      const pos = [], clr = [], uv = [], idx = [];
      for (let k = 0; k <= n; k++) {
        const s = b.s0 + (k * (b.s1 - b.s0)) / n;
        const yt = blockTop(b, Math.min(s, b.s1 - 0.001), u) ?? b.y0;
        const yb = Math.min(yt - 0.1, c.terrain(s, u) - 0.3);
        for (const y of [yt, yb]) {
          c.toWorld(s, u, y, P3);
          pos.push(P3[0], P3[1], P3[2]);
          col.set(big ? '#e8eef8' : '#8a5a36');
          clr.push(col.r, col.g, col.b);
          uv.push(s * 0.25, y * 0.25);
        }
      }
      for (let k = 0; k < n; k++) idx.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3);
      parts.push(geoOf(pos, clr, uv, idx, u === b.u1));
    }
    // 앞 끝 판(입술)
    const lipY = blockTop(b, b.s1 - 0.001, (b.u0 + b.u1) / 2);
    parts.push(boxSU(c, b.s1 - 0.08, b.s1 + 0.1, b.u0, b.u1, () => lipY, Math.max(0.4, lipY - c.terrain(b.s1, (b.u0 + b.u1) / 2) + 0.3), big ? '#ffcf3a' : '#7a4c2c', false));
    return mergeAll(parts);
  }

  iceBridgeGeo(b) {
    const c = this.course;
    return boxSU(c, b.s0, b.s1, b.u0, b.u1, (s, u) => blockTop(b, Math.min(s, b.s1), u) ?? b.y0, 0.6, '#bfe6ff', true);
  }

  // 지붕 = 건물: 길바닥부터 지붕까지 벽, 지붕 위는 눈(하얀) 또는 젖은 콘크리트(반짝)
  building(b, tops, walls) {
    const c = this.course;
    const floorAt = (s) => c.elevAt(s) - 14;
    const g = gridGeo(c, b.s0, b.s1, b.u0, b.u1, 2, 2, () => b.y0, 0, b.surf === SURF.SNOW ? '#f7faff' : '#b4bcc6');
    tops.push(g);
    // 난간 턱(가장자리)
    const edge = b.surf === SURF.SNOW ? '#eef3fb' : '#9aa1aa';
    for (const u of [b.u0, b.u1]) tops.push(boxSU(c, b.s0, b.s1, u - 0.25, u + 0.25, () => b.y0 + 0.45, 0.6, edge, true));
    tops.push(boxSU(c, b.s0 - 0.1, b.s0 + 0.2, b.u0, b.u1, () => b.y0 + 0.02, 0.4, edge, true));
    tops.push(boxSU(c, b.s1 - 0.2, b.s1 + 0.1, b.u0, b.u1, () => b.y0 + 0.02, 0.4, edge, true));
    // 네 벽
    const wall = (pts) => {
      const pos = [], uv = [], idx = [];
      let dist = 0;
      for (let k = 0; k < pts.length; k++) {
        const [s, u] = pts[k];
        if (k > 0) dist += Math.hypot(s - pts[k - 1][0], u - pts[k - 1][1]);
        const yb = floorAt(s);
        for (const y of [b.y0, yb]) {
          c.toWorld(s, u, y, P3);
          pos.push(P3[0], P3[1], P3[2]);
          uv.push(dist / 8, (y - yb) / 8.5);
        }
      }
      for (let k = 0; k < pts.length - 1; k++) idx.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 2, k * 2 + 3, k * 2 + 1);
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g2.setIndex(idx);
      g2.computeVertexNormals();
      walls.push(g2);
    };
    const n = Math.max(2, Math.ceil((b.s1 - b.s0) / 3));
    const along = (u, rev) => {
      const pts = [];
      for (let k = 0; k <= n; k++) pts.push([b.s0 + ((rev ? n - k : k) * (b.s1 - b.s0)) / n, u]);
      return pts;
    };
    wall(along(b.u0, false));
    wall(along(b.u1, true));
    wall([[b.s0, b.u1], [b.s0, b.u0]]);
    wall([[b.s1, b.u0], [b.s1, b.u1]]);
  }

  // ── 물(호수·못)과 골짜기 바닥
  waters(ch, L) {
    const c = this.course;
    for (const v of L.voids) {
      if (v.kind === 'alley') continue;
      const s0 = v.s0 - v.wob - 3, s1 = v.s1 + v.wob + 3;
      const u0 = Math.max(-HILL_U, v.u0 - (v.uwob || 0) - 2), u1 = Math.min(HILL_U, v.u1 + (v.uwob || 0) + 2);
      if (v.kind === 'chasm') {
        const g = gridGeo(c, s0, s1, u0, u1, 2, 6, () => v.level - 8, 0);
        ch.group.add(new THREE.Mesh(g, this.mat.chasm));
        continue;
      }
      const g = gridGeo(c, s0, s1, u0, u1, 3, 6, () => v.level, 0.05);
      const m = new THREE.Mesh(g, this.mat.water);
      m.receiveShadow = true;
      ch.group.add(m);
    }
    for (const h of L.holes) {
      const g = gridGeo(c, h.s - h.rs - 1, h.s + h.rs + 1, h.u - h.r - 1, h.u + h.r + 1, 1.5, 1.5, () => h.level, 0.08);
      const m = new THREE.Mesh(g, this.mat.water);
      m.receiveShadow = true;
      ch.group.add(m);
    }
  }

  pads(ch, L) {
    const c = this.course;
    for (const p of L.pads) {
      const g = gridGeo(c, p.s - p.len / 2, p.s + p.len / 2, p.u - p.hw, p.u + p.hw, p.len / 4, p.hw, (s, u) => c.groundAt(s, u) + 0.03, 0, null, true);
      const m = new THREE.Mesh(g, p.gold ? this.mat.padGold : this.mat.pad);
      m.receiveShadow = true;
      ch.group.add(m);
    }
  }

  // 출발선, 결승선, 착지 칸(x1~x5)
  markings(ch, s0, s1) {
    const c = this.course;
    const f = c.finish;
    const strip = (s, w, mat, color = null) => {
      if (s < s0 || s >= s1) return;
      const W = c.halfWidth(s) + 0.6;
      const g = gridGeo(c, s - w / 2, s + w / 2, -W, W, w, 1.5, (ss, uu) => c.groundAt(ss, uu) + 0.04, 0, color, true);
      ch.group.add(new THREE.Mesh(g, mat));
    };
    strip(9, 0.6, this.mat.decal, '#ff5a4f');
    if (!f) return;
    strip(f.line, 1.4, this.mat.checker);
    const zs = [f.lip + 4, ...f.zones, f.zones[f.zones.length - 1] + 24];
    const colors = ['#8fb8ff', '#58d0ff', '#5be3a4', '#ffcf3a', '#ff6a8a'];
    for (let k = 0; k < zs.length - 1; k++) {
      const a = zs[k], b = zs[k + 1];
      if (k > 0) strip(a, 0.5, this.mat.decal, colors[k]);
      const mid = (a + b) / 2;
      if (mid < s0 || mid >= s1) continue;
      for (const u of [-5.5, 5.5]) {
        const g = gridGeo(c, mid - 1.6, mid + 1.6, u - 3.2, u + 3.2, 0.8, 1.6, (ss, uu) => c.groundAt(ss, uu) + 0.06, 0, null, true);
        ch.group.add(new THREE.Mesh(g, this.mat.mult[k]));
      }
    }
  }
}

// ── 기하 도우미
function geoOf(pos, clr, uv, idx, flip = false) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (clr) g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (flip) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function mergeAll(list) {
  // 위치·노멀·색·uv만 남겨 하나로
  let count = 0, icount = 0;
  for (const g of list) { count += g.attributes.position.count; icount += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(count * 3), nrm = new Float32Array(count * 3), clr = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  const idx = new Uint32Array(icount);
  let o = 0, io = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nrm.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) clr.set(g.attributes.color.array, o * 3); else clr.fill(1, o * 3, (o + n) * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    if (g.index) { for (let k = 0; k < g.index.count; k++) idx[io + k] = g.index.array[k] + o; io += g.index.count; } else { for (let k = 0; k < n; k++) idx[io + k] = o + k; io += n; }
    o += n;
    g.dispose();
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  m.setAttribute('color', new THREE.BufferAttribute(clr, 3));
  m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  m.setIndex(new THREE.BufferAttribute(idx, 1));
  m.computeBoundingSphere();
  return m;
}
// (s, u) 네모 격자: 길을 따라 휘는 평면
function gridGeo(c, s0, s1, u0, u1, ds, du, yf, ripple = 0, color = null, unitUV = false) {
  const ns = Math.max(1, Math.ceil((s1 - s0) / ds)), nu = Math.max(1, Math.ceil((u1 - u0) / du));
  const pos = [], uv = [], clr = [], idx = [];
  if (color) col.set(color);
  for (let i = 0; i <= ns; i++) {
    const s = s0 + ((s1 - s0) * i) / ns;
    for (let j = 0; j <= nu; j++) {
      const u = u0 + ((u1 - u0) * j) / nu;
      const y = yf(s, u) + (ripple ? ripple * Math.sin(s * 0.7 + u * 0.4) : 0);
      c.toWorld(s, u, y, P3);
      pos.push(P3[0], P3[1], P3[2]);
      if (unitUV) uv.push(j / nu, i / ns); else uv.push(u * 0.2, s * 0.2);
      if (color) clr.push(col.r, col.g, col.b); else clr.push(1, 1, 1);
    }
  }
  for (let i = 0; i < ns; i++) for (let j = 0; j < nu; j++) {
    const a = i * (nu + 1) + j, b = a + 1, d = a + nu + 1, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// (s, u) 상자: 윗면 높이는 yf(s, u), 두께 h
function boxSU(c, s0, s1, u0, u1, yf, h, color, top = false) {
  const pos = [], clr = [], uv = [], idx = [];
  col.set(color);
  const corners = [[s0, u0], [s0, u1], [s1, u1], [s1, u0]];
  const v = (s, u, y) => {
    c.toWorld(s, u, y, P3);
    pos.push(P3[0], P3[1], P3[2]);
    clr.push(col.r, col.g, col.b);
    uv.push((u - u0) * 0.5 + s * 0.02, (s - s0) * 0.5);
    return pos.length / 3 - 1;
  };
  const tops = corners.map(([s, u]) => v(s, u, yf(s, u)));
  const bots = corners.map(([s, u]) => v(s, u, yf(s, u) - h));
  idx.push(tops[0], tops[1], tops[2], tops[0], tops[2], tops[3]);
  for (let k = 0; k < 4; k++) {
    const a = k, b = (k + 1) % 4;
    // 옆면마다 꼭짓점을 따로(각진 빛)
    const p = [v(...corners[a], yf(...corners[a])), v(...corners[b], yf(...corners[b])), v(...corners[a], yf(...corners[a]) - h), v(...corners[b], yf(...corners[b]) - h)];
    idx.push(p[0], p[2], p[1], p[1], p[2], p[3]);
  }
  void bots;
  void top;
  // 위·옆 꼭짓점을 따로 두었으니 노멀이 각진다
  return geoOf(pos, clr, uv, idx);
}
export { OBST, CH };
