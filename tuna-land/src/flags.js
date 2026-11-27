// 음식 깃발(game.foodFlags: game.flags는 레이저 상태다): 집는 곳·놓는 곳 위에 그곳의 음식 그림 깃발을 세워, 무엇을 어디서 집고 어디에 놓는지 그림만 보고 맞춘다.
// game.sources·sinks의 물체가 flag를 달면 선다: flag = 'kimbap' | ['gui','sushi'] | () => 종류[] (빈 배열이면 숨김),
// flagAt = [x, z](없으면 칸 북쪽 가장자리 가운데), flagGold = () => 황금 그림인가.
// 같은 칸(zone 물체)에는 깃발 하나(집는 곳과 되돌리는 곳이 칸을 같이 쓴다: 먼저 깃발을 단 쪽). 장대 층·천 층 InstancedMesh 둘(그리기 +2).
// 4단계 문(partygate)을 사기 전에는 아무것도 짓지 않는다: 1~3단계 그림과 난수 차례가 그대로다. 그리는 물체는 aside 안에서 짓는다.
import * as THREE from 'three';
import { CAMERA, DECK_Y } from './config.js';
import { aside } from './fx.js';
import { foodAtlas, foodCell, cellUV, ATLAS } from './art/foodflags.js';

const POLE_CAP = 32;
const BANNER_CAP = 48;
const BANNER = 0.62;
const STEP = 0.66;
// 천 아래 끝 높이: 낮은 줄 · 겹치면 올리는 높은 줄
const LOW = DECK_Y + 1.75;
const HIGH = DECK_Y + 2.55;
const TILT = -0.3;
const POLE_H = 2.6;
const SCAN = 0.2;

const RIGHT = new THREE.Vector3(Math.cos(CAMERA.yaw), 0, -Math.sin(CAMERA.yaw));
const FWD = new THREE.Vector3(-Math.sin(CAMERA.yaw), 0, -Math.cos(CAMERA.yaw));
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);
const _e = new THREE.Euler(TILT, CAMERA.yaw, 0, 'YXZ');
const BANNER_Q = new THREE.Quaternion().setFromEuler(_e);

// 깃발이 세울 종류 목록(최대 3, 같은 것은 한 번). 모르는 음식은 'mix' 칸으로 그린다
function kindsOf(o) {
  let v = o.flag;
  if (typeof v === 'function') v = v();
  if (typeof v === 'string') v = [v];
  if (!Array.isArray(v)) return null;
  const out = [];
  for (const k of v) if (typeof k === 'string' && !out.includes(k) && out.length < 3) out.push(k);
  return out;
}

export class FoodFlags {
  constructor(game) {
    this.game = game;
    // 지금 선 깃발 [{ src, kinds, cells, gold, x, z, y }] (검사·안내가 읽는다)
    this.list = [];
    this.pole = null;
    this.banner = null;
    // 음식 그림판(foodflags.js foodAtlas: 처음 깃발이 설 때 짓는다)
    this.atlas = null;
    this.uTime = { value: 0 };
    this.scanT = 0;
    this.errors = 0;
  }

  get on() {
    return this.game.unlocked.has('partygate');
  }

  build() {
    aside(() => {
      const A = (this.atlas = foodAtlas());
      const pg = new THREE.CylinderGeometry(0.035, 0.045, POLE_H, 6, 1, true);
      pg.translate(0, POLE_H / 2, 0);
      const fin = new THREE.OctahedronGeometry(0.09);
      fin.translate(0, POLE_H + 0.05, 0);
      const poleGeo = mergeTwo(pg, fin);
      const poleMat = new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.6 });
      this.pole = new THREE.InstancedMesh(poleGeo, poleMat, POLE_CAP);
      const bg = new THREE.PlaneGeometry(BANNER, BANNER, 4, 1);
      // 천 아래 끝이 원점(장대 높이 LOW·HIGH에 바로 맞춘다)
      bg.translate(0, BANNER / 2, 0);
      const cell = new THREE.InstancedBufferAttribute(new Float32Array(BANNER_CAP * 2), 2);
      cell.setUsage(THREE.DynamicDrawUsage);
      bg.setAttribute('aCell', cell);
      const bm = new THREE.MeshBasicMaterial({ map: A.tex, alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide });
      const uTime = this.uTime;
      const sx = (1 / ATLAS.cols).toFixed(6);
      const sy = (1 / ATLAS.rows).toFixed(6);
      bm.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = uTime;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec2 aCell;\nuniform float uTime;')
          .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = vMapUv * vec2(${sx}, ${sy}) + aCell;`)
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += sin(uTime * 2.2 + aCell.x * 31.0 + aCell.y * 17.0) * 0.03 * uv.x;');
      };
      bm.customProgramCacheKey = () => 'foodflag';
      this.banner = new THREE.InstancedMesh(bg, bm, BANNER_CAP);
      this.cellAttr = cell;
      for (const m of [this.pole, this.banner]) {
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.castShadow = false;
        m.receiveShadow = false;
        m.frustumCulled = false;
        m.count = 0;
        m.visible = false;
        m.name = m === this.pole ? 'foodFlagPoles' : 'foodFlagBanners';
        this.game.scene.add(m);
      }
    });
  }

  update(dt, t) {
    if (!this.on) {
      if (this.pole && this.pole.visible) this.hide();
      return;
    }
    if (!this.pole) this.build();
    if (!this.game.reduceMotion) this.uTime.value = t;
    this.scanT -= dt;
    if (this.scanT > 0) return;
    this.scanT = SCAN;
    this.scan();
  }

  hide() {
    this.list = [];
    for (const m of [this.pole, this.banner]) {
      m.count = 0;
      m.visible = false;
    }
  }

  // 집는 곳·놓는 곳을 훑어 깃발 자리와 칸을 다시 적는다(0.2초마다: 칸이 옮겨 가도 따라간다)
  scan() {
    const g = this.game;
    const seen = new Set();
    const list = [];
    const boxes = [];
    let np = 0;
    let nb = 0;
    for (const arr of [g.sources, g.sinks]) {
      for (const o of arr) {
        if (!o || o.flag === undefined || o.flag === null) continue;
        const key = o.zone || o;
        if (seen.has(key)) continue;
        let kinds;
        let gold = false;
        try {
          kinds = kindsOf(o);
          gold = typeof o.flagGold === 'function' ? !!o.flagGold() : false;
        } catch (e) {
          if (++this.errors <= 5) console.error('[음식 깃발]', e);
          continue;
        }
        if (!kinds || !kinds.length) continue;
        const z = o.zone;
        const at = Array.isArray(o.flagAt) ? o.flagAt : z ? [(z.x0 + z.x1) / 2, z.z0 - 0.08] : null;
        if (!at || !Number.isFinite(at[0]) || !Number.isFinite(at[1])) continue;
        if (np >= POLE_CAP || nb + kinds.length > BANNER_CAP) break;
        seen.add(key);
        const [x, zz] = at;
        // 화면 위 상자(가로 u, 세로 v): 앞서 선 깃발 천과 겹치면 높은 줄로 올린다
        const u0 = x * RIGHT.x + zz * RIGHT.z;
        const u1 = u0 + kinds.length * STEP;
        const vg = (x * FWD.x + zz * FWD.z) * Math.sin(CAMERA.pitch);
        const box = (y) => [u0, vg + y * Math.cos(CAMERA.pitch), u1, vg + (y + BANNER) * Math.cos(CAMERA.pitch)];
        const hits = (b) => boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
        let y = LOW;
        let b = box(LOW);
        if (hits(b)) {
          y = HIGH;
          b = box(HIGH);
        }
        boxes.push(b);
        const poleH = y - DECK_Y + BANNER;
        _p.set(x, DECK_Y, zz);
        _s.set(1, poleH / (LOW - DECK_Y + BANNER), 1);
        _m.compose(_p, _q.identity(), _s);
        this.pole.setMatrixAt(np++, _m);
        _s.set(1, 1, 1);
        const cells = [];
        kinds.forEach((k, i) => {
          const c = foodCell(k, gold);
          const off = 0.04 + BANNER / 2 + i * STEP;
          _p.set(x + RIGHT.x * off, y, zz + RIGHT.z * off);
          _m.compose(_p, BANNER_Q, _s);
          this.banner.setMatrixAt(nb, _m);
          const [cu, cv] = cellUV(c);
          this.cellAttr.setXY(nb, cu, cv);
          nb++;
          cells.push(c);
        });
        list.push({ src: o, kinds, cells, gold, x, z: zz, y });
      }
    }
    this.list = list;
    this.pole.count = np;
    this.banner.count = nb;
    this.pole.visible = np > 0;
    this.banner.visible = nb > 0;
    this.pole.instanceMatrix.needsUpdate = true;
    this.banner.instanceMatrix.needsUpdate = true;
    this.cellAttr.needsUpdate = true;
  }

  // 검사용: 그 종류의 깃발이 서 있나
  has(kind) {
    return this.list.some((f) => f.kinds.includes(kind));
  }
}

// 위치·법선·uv만 가진 기하 둘을 하나로(장대 + 꼭지 구슬)
function mergeTwo(a, b) {
  const A = a.index ? a.toNonIndexed() : a;
  const B = b.index ? b.toNonIndexed() : b;
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const x = A.getAttribute(name);
    const y = B.getAttribute(name);
    const arr = new Float32Array(x.array.length + y.array.length);
    arr.set(x.array, 0);
    arr.set(y.array, x.array.length);
    out.setAttribute(name, new THREE.BufferAttribute(arr, x.itemSize));
  }
  return out;
}
