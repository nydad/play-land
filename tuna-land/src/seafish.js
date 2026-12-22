// 항해 바다의 물고기 떼. 앞은 떼의 움직임(Schools: 그림 없이 돈다), 뒤는 그리기(FishView)다.
//
// 떼의 규칙은 하나다: 뱃머리 앞에 있으면 달아나고, 옆에 있으면 느려지며 뭉친다. 줄은 넘지 못한다.
// 그래서 곧장 쫓으면 작살 몇 마리, 옆으로 한 바퀴 돌면 떼가 통째로 잡힌다.
import * as THREE from 'three';
import { SEA, FISH, SCHOOL, MIX } from './config/sail.js';
import { TunaBatch, tunaMaterials } from './art/tuna.js';
import { paint, merge } from './art/geo.js';
import { sendPrefix, inView } from './fx.js';
import { seaHeight } from './render/sea.js';

export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const R = () => Math.random();

// 화면의 오른쪽과 위쪽(카메라는 늘 -20도다)
const RIGHT = { x: Math.cos(-0.349), z: 0.342 };
const UP = { x: 0.342, z: -Math.cos(-0.349) };

// 선분 (ax, az)-(bx, bz)가 줄의 한 마디를 넘으면 true
function crosses(p, ax, az, bx, bz) {
  for (let i = 1; i < p.length; i++) {
    const c = p[i - 1];
    const d = p[i];
    if (Math.abs(c.x - ax) > 1 || Math.abs(c.z - az) > 1) continue;
    const r1 = (bx - ax) * (c.z - az) - (bz - az) * (c.x - ax);
    const r2 = (bx - ax) * (d.z - az) - (bz - az) * (d.x - ax);
    if (r1 * r2 >= 0) continue;
    const r3 = (d.x - c.x) * (az - c.z) - (d.z - c.z) * (ax - c.x);
    const r4 = (d.x - c.x) * (bz - c.z) - (d.z - c.z) * (bx - c.x);
    if (r3 * r4 < 0) return true;
  }
  return false;
}

export class Schools {
  // v: 항해(sailcore.js Voyage). halfW: 화면에 보이는 바다의 반폭(세로 화면은 좁다: 새 떼를 그 안에 띄운다)
  constructor(v, halfW = 14) {
    this.v = v;
    this.halfW = halfW;
    this.list = [];
    this.goldT = 20;
    this.flyT = 11;
    this.waitT = 0;
  }

  *all() {
    for (const s of this.list) yield* s.fish;
  }

  clear() {
    this.list.length = 0;
  }

  take(f) {
    f.gone = true;
    const s = f.s;
    const i = s.fish.indexOf(f);
    if (i >= 0) s.fish.splice(i, 1);
    if (!s.fish.length) this.list.splice(this.list.indexOf(s), 1);
  }

  add(k, x, z, o = {}) {
    const F = FISH[k];
    const s = { k, x, z, h: R() * 6.28, vx: 0, vz: 0, mill: 0, spin: R() * 6.28, bunch: 1, t: 0, scare: 0, hits: 0, still: !!o.still, fish: [] };
    for (let i = 0; i < F.n; i++) {
      // 해바라기 씨처럼 고르게 놓고 조금씩 흔든다(겹쳐 보이지 않게)
      const a = i * 2.4 + R() * 0.5;
      const r = F.r * Math.sqrt((i + 0.4) / F.n) * (0.92 + R() * 0.16);
      s.fish.push({ k, s, a, r, x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, vx: 0, vz: 0, hp: F.hp, ph: R() * 6.28, aim: 0, hurt: 0 });
    }
    this.list.push(s);
    return s;
  }

  // 배에서 from~to 떨어진 빈자리. 뱃머리 쪽과 화면 안을 먼저 고르고, 다른 떼·장애물과 gap만큼 떨어진 곳만 쓴다
  spot(from, to, gap = 5.5) {
    const v = this.v;
    const b = v.boat;
    const B = SEA.box;
    let best = null;
    let low = Infinity;
    for (let i = 0; i < 9; i++) {
      const a = i === 8 ? Math.atan2(SEA.center.x - b.x, SEA.center.z - b.z) : b.h + (R() * 2 - 1) * SCHOOL.spread * (1 + i * 0.3);
      const d = from + R() * (to - from);
      const x = b.x + Math.sin(a) * d;
      const z = b.z + Math.cos(a) * d;
      if (x < B.x0 + 6 || x > B.x1 - 6 || z < B.z0 + 5 || z > B.z1 - 2) continue;
      let ok = true;
      for (const s of this.list) if (Math.hypot(s.x - x, s.z - z) < gap) ok = false;
      for (const o of [...v.floes, ...v.jellies, ...v.whirls]) if (Math.hypot(o.x - x, o.z - z) < 3.2) ok = false;
      if (v.isle && Math.hypot(v.isle.x - x, v.isle.z - z) < 9) ok = false;
      if (v.fight && v.fight.spot && Math.hypot(v.fight.spot.x - x, v.fight.spot.z - z) < 6) ok = false;
      if (!ok) continue;
      const side = Math.abs((x - b.x) * RIGHT.x + (z - b.z) * RIGHT.z);
      const up = (x - b.x) * UP.x + (z - b.z) * UP.z;
      const cost = Math.max(0, side - this.halfW + 1.5) * 1.5 + (up < 0 ? -up * 0.5 : 0) + i * 0.35;
      if (cost < low) {
        low = cost;
        best = { x, z };
      }
    }
    return best;
  }

  // 떼를 n개로 지킨다. 황금 참치와 날치 줄은 따로 시간을 재서 끼어든다
  keep(n, dt) {
    const v = this.v;
    const b = v.boat;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i];
      const d = Math.hypot(s.x - b.x, s.z - b.z);
      if (s.k === 'gold' && s.t > FISH.gold.life && d > 3) this.list.splice(i, 1);
      else if (s.k === 'flyer' ? s.t > 5.5 : d > SCHOOL.reach && !s.still) this.list.splice(i, 1);
    }
    this.waitT -= dt;
    const count = this.list.reduce((c, s) => c + (s.k === 'flyer' || s.k === 'gold' ? 0 : 1), 0);
    if (count < n && this.waitT <= 0) {
      const p = this.spot(SCHOOL.from, SCHOOL.to);
      const mix = v.grand ? ['shine'] : MIX[v.deep ? 3 : v.sea];
      if (p) this.add(mix[Math.floor(R() * mix.length)], p.x, p.z);
      this.waitT = 0.25;
    }
    if (n < SCHOOL.keep || v.grand) return;
    this.goldT -= dt;
    if (this.goldT <= 0) {
      this.goldT = 24 + R() * 8;
      const p = this.spot(9, 13, 3);
      if (p) {
        this.add('gold', p.x, p.z);
        v.on('gold', p);
      }
    }
    this.flyT -= dt;
    if (this.flyT <= 0) {
      this.flyT = 15 + R() * 6;
      this.flight();
    }
  }

  // 날치 줄: 뱃머리 6칸 앞을 가로질러 달린다
  flight() {
    const b = this.v.boat;
    const F = FISH.flyer;
    const side = R() < 0.5 ? 1 : -1;
    const a = b.h + (side * Math.PI) / 2;
    const cx = b.x + Math.sin(b.h) * 7 - Math.sin(a) * 11;
    const cz = b.z + Math.cos(b.h) * 7 - Math.cos(a) * 11;
    const B = SEA.box;
    if (cx < B.x0 || cx > B.x1 || cz < B.z0 || cz > B.z1) return;
    const s = { k: 'flyer', x: cx, z: cz, h: a, t: 0, vx: Math.sin(a) * F.v, vz: Math.cos(a) * F.v, x0: cx, z0: cz, fish: [], hits: 0 };
    for (let i = 0; i < F.n; i++) s.fish.push({ k: 'flyer', s, i, x: cx, z: cz, y: 0, vx: s.vx, vz: s.vz, hp: F.hp, ph: R() * 6.28, aim: 0, hurt: 0 });
    this.list.push(s);
    this.v.on('flyers', s);
  }

  step(dt, b, rope) {
    const v = this.v;
    const flee = v.run.lure ? 1 - 0.35 : 1;
    const swift = v.twist === 'swift' ? 1.25 : 1;
    const p = rope.p;
    // 줄의 갓 풀린 끝(2칸)은 밀지 않는다: 배에 붙어 있어 떼를 앞으로 튕겨 낸다
    let tail = p.length;
    while (tail > 0 && rope.s - p[tail - 1].s < 2) tail--;
    for (const s of this.list) {
      s.t += dt;
      if (s.k === 'flyer') this.fly(s);
      else this.swim(s, dt, b, p, tail, flee, swift);
    }
  }

  swim(s, dt, b, p, tail, flee, swift) {
    const F = FISH[s.k];
    const dx = s.x - b.x;
    const dz = s.z - b.z;
    const d = Math.hypot(dx, dz) || 1;
    const off = Math.abs(wrap(Math.atan2(dx, dz) - b.h));
    const near = d < SCHOOL.near;
    const scared = !s.still && d < F.fear && off < SCHOOL.cone && b.v > 1.5;
    if (s.k === 'gold') {
      s.veer = (s.veer || 0) - dt;
      if (s.veer <= 0) {
        s.veer = F.veer;
        s.h += (R() - 0.5) * 2.4;
      }
    } else s.h += (R() - 0.5) * dt * 3;
    let k = s.still ? 0 : F.cruise * swift;
    let tx = Math.sin(s.h) * k;
    let tz = Math.cos(s.h) * k;
    if (scared) {
      k = F.flee * flee * swift;
      tx = (dx / d) * k;
      tz = (dz / d) * k;
      s.h = Math.atan2(tx, tz);
    } else if (near) {
      tx *= SCHOOL.slow;
      tz *= SCHOOL.slow;
    }
    s.scare += ((scared ? 1 : 0) - s.scare) * Math.min(1, dt * 6);
    // 줄이 떼를 안으로 민다
    let close = 99;
    for (let i = 0; i < tail; i += 2) {
      const ex = s.x - p[i].x;
      const ez = s.z - p[i].z;
      const e = Math.hypot(ex, ez);
      if (e < close) close = e;
      if (e < F.r + 0.8 && e > 0.01) {
        tx += (ex / e) * 1.2;
        tz += (ez / e) * 1.2;
      }
    }
    // 얼음 덩어리는 비켜 간다(밑에 숨어 보이지 않게)
    for (const o of this.v.floes) {
      const ex = s.x - o.x;
      const ez = s.z - o.z;
      const e = Math.hypot(ex, ez) || 1;
      const k = clamp((F.r + o.r + 0.6 - e) * 1.6, 0, 3);
      tx += (ex / e) * k;
      tz += (ez / e) * k;
    }
    // 바다 끝에서는 안쪽으로 돈다
    const B = SEA.box;
    if (s.x < B.x0 + 4) tx += 2;
    if (s.x > B.x1 - 4) tx -= 2;
    if (s.z < B.z0 + 3) tz += 2;
    if (s.z > B.z1 - 1) tz -= 2;
    const L = Math.hypot(tx, tz);
    const top = F.flee * swift;
    if (L > top) {
      tx *= top / L;
      tz *= top / L;
    }
    const g = Math.min(1, 4 * dt);
    s.vx += (tx - s.vx) * g;
    s.vz += (tz - s.vz) * g;
    const nx = s.x + s.vx * dt;
    const nz = s.z + s.vz * dt;
    if (close < 1.5 && crosses(p, s.x, s.z, nx, nz)) {
      s.vx *= -0.6;
      s.vz *= -0.6;
      s.h += Math.PI;
    } else {
      s.x = nx;
      s.z = nz;
    }
    // 배가 옆을 돌면 떼도 같은 쪽으로 돌며 공처럼 뭉친다
    const calm = near && !scared;
    const way = Math.sign(-dx * b.vz + dz * b.vx) || 1;
    s.mill += ((calm ? -way * 1.5 : 0) - s.mill) * Math.min(1, dt * 2.2);
    s.bunch += ((calm ? SCHOOL.bunch : scared ? 1.12 : 1) - s.bunch) * Math.min(1, dt * 3);
    s.spin += s.mill * dt;
    const hx = Math.sin(s.h);
    const hz = Math.cos(s.h);
    const long = 1 + 0.35 * (1 - Math.min(1, Math.abs(s.mill)));
    for (const f of s.fish) {
      f.hurt = Math.max(0, f.hurt - dt * 4);
      if (F.r === 0) {
        f.x = s.x;
        f.z = s.z;
        f.vx = s.vx;
        f.vz = s.vz;
        continue;
      }
      f.ph += dt * 3;
      // 자리: 떼 가운데에서 저마다의 칸. 헤엄칠 때는 가는 쪽으로 길쭉하다
      const a = f.a + s.spin;
      let ox = Math.sin(a) * f.r * s.bunch;
      let oz = Math.cos(a) * f.r * s.bunch;
      const al = (ox * hx + oz * hz) * (long - 1);
      ox += hx * al + Math.sin(f.ph) * 0.16;
      oz += hz * al + Math.cos(f.ph * 0.8) * 0.16;
      const ex = s.x + ox - f.x;
      const ez = s.z + oz - f.z;
      const e = Math.hypot(ex, ez) || 1;
      const w = Math.min(F.dart, e * 4.5);
      const mx = (ex / e) * w;
      const mz = (ez / e) * w;
      if (close < F.r + 2.5 && crosses(p, f.x, f.z, f.x + mx * dt, f.z + mz * dt)) continue;
      f.x += mx * dt;
      f.z += mz * dt;
      f.vx += (mx - f.vx) * Math.min(1, dt * 10);
      f.vz += (mz - f.vz) * Math.min(1, dt * 10);
    }
  }

  fly(s) {
    const F = FISH.flyer;
    s.x = s.x0 + s.vx * s.t;
    s.z = s.z0 + s.vz * s.t;
    const ux = s.vx / F.v;
    const uz = s.vz / F.v;
    for (const f of s.fish) {
      const u = F.v * s.t - f.i * F.gap;
      const weave = Math.sin(u * 0.5) * 0.35;
      f.x = s.x0 + ux * u - uz * weave;
      f.z = s.z0 + uz * u + ux * weave;
      f.y = Math.abs(Math.sin((u / F.hop) * Math.PI)) * 0.95 - 0.12;
    }
  }
}

// ───────────── 그리기 ─────────────
// 바다는 깊이를 쓰지 않는 반투명 한 장이라, 물속 물고기는 바다 다음에 그려야 보인다. 물 밑으로 잠긴 만큼 물빛을 섞어
// '물속에 있다'로 읽히게 한다. 캠프의 참치 묶음과 재질을 나눠 쓰면 그 그림까지 달라지므로 쌍둥이 재질을 따로 둔다.
// 칸마다 iSea = (그 자리의 물 높이, 빛, 맞은 번쩍임, 은빛 몫)
function seaMaterial(gold, sea) {
  const M = tunaMaterials();
  const base = gold ? M.goldBody : M.instBody;
  const mat = base.clone();
  mat.transparent = true;
  mat.onBeforeCompile = (s) => {
    base.onBeforeCompile(s);
    s.uniforms.uMid = sea.uniforms.uMid;
    s.uniforms.uDeep = sea.uniforms.uDeep;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 iSea;\nvarying vec4 vSea;\nvarying float vUnder;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvSea = iSea;\nvUnder = iSea.x - (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vSea;\nvarying float vUnder;\nuniform vec3 uMid;\nuniform vec3 uDeep;')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
  float under = smoothstep(-0.02, 0.10, vUnder) * (0.16 + 0.62 * smoothstep(0.1, 0.95, vUnder));
  // 위에서 내려다보면 남색 등이 물에 묻힌다: 은빛을 섞어 떼가 반짝이는 덩어리로 읽히게 한다
  float up = saturate(dot(normal, normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0))));
  outgoingLight = mix(outgoingLight, vec3(0.62, 0.92, 1.0) * (0.55 + 0.6 * up), vSea.w);
  outgoingLight += vec3(0.05, 0.12, 0.15);
  outgoingLight = mix(outgoingLight, mix(uMid, uDeep, smoothstep(0.2, 0.9, vUnder)), under);
  // 물 위로 나온 등에 물가 거품이 한 줄 걸린다
  outgoingLight += vec3(0.75, 0.95, 1.0) * (1.0 - smoothstep(0.0, 0.05, abs(vUnder - 0.005))) * 0.7;
  float fr = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
  outgoingLight = mix(outgoingLight, vec3(1.25, 1.02, 0.55), vSea.y * (0.42 + 0.5 * fr));
  outgoingLight = mix(outgoingLight, vec3(1.4), vSea.z);
  diffuseColor.a = 1.0 - 0.3 * smoothstep(0.15, 0.75, vUnder);
#include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => `sea-${gold ? 'gold' : 'tuna'}`;
  return mat;
}

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _s = new THREE.Vector3();
const _w = new THREE.Matrix4();

// TunaBatch의 그릇에 대리 물체 없이 바로 써 넣는다. begin → put… → end
class SeaBatch extends TunaBatch {
  constructor(scene, cap, sea, gold = false) {
    super(scene, cap, { detail: 0.3, shadow: false, gold });
    this.sea = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.sea.setUsage(THREE.DynamicDrawUsage);
    this.mesh.geometry.setAttribute('iSea', this.sea);
    this.mesh.material = seaMaterial(gold, sea);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.renderOrder = 7;
    this.n = 0;
    this.above = 0;
  }

  begin() {
    this.n = this.above = 0;
  }

  // 물 위에 뜬 것부터 넣는다(물 그림자는 앞의 above마리만 그린다)
  put(x, y, z, yaw, pitch, roll, len, speed, phase, amp, water, glow, flash, k, up) {
    if (this.n >= this.capacity) return;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, roll)), _s.setScalar(len));
    if (!inView(_m, this.sphere)) return;
    const i = this.n++;
    this.mesh.setMatrixAt(i, _m);
    this.swim.setXYZW(i, speed, phase, amp, 0);
    this.sea.setXYZW(i, water, glow, flash, PALE[k]);
    this.mesh.setColorAt(i, COLOR[k]);
    if (up) this.above = this.n;
  }

  end() {
    const n = this.n;
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    this.shade.count = this.above;
    this.shade.visible = this.above > 0;
    for (const a of [this.mesh.instanceMatrix, this.mesh.instanceColor, this.swim, this.sea]) sendPrefix(a, n);
  }
}

// 날치의 날개 한 쌍
function wingGeo() {
  const half = (side) => {
    const g = new THREE.BufferGeometry();
    const p = [0.08 * side, 0.03, 0.16, 0.62 * side, 0.12, -0.02, 0.5 * side, 0.1, -0.24, 0.08 * side, 0.03, -0.12];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
    g.setIndex(side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
    g.computeVertexNormals();
    return paint(g, { color: '#e8fbff', shade: (q) => 1.05 - Math.abs(q.x) * 0.55 });
  };
  return merge([half(1), half(-1)]);
}

const COLOR = {
  sardine: new THREE.Color('#d9f4ff').multiplyScalar(1.25),
  tuna: new THREE.Color('#ffffff'),
  gold: new THREE.Color('#ffffff'),
  shine: new THREE.Color('#ffffff'),
  flyer: new THREE.Color('#9fe6ff').multiplyScalar(1.2),
};
const PALE = { sardine: 0.48, tuna: 0.16, gold: 0, shine: 0, flyer: 0.45 };
const DEPTH = { sardine: 0.2, tuna: 0.26, gold: 0.3, shine: 0.16 };
const golden = (k) => k === 'gold' || k === 'shine';

export class FishView {
  // sea: 바다 재질(world.sea.mat)
  constructor(scene, sea) {
    this.batch = new SeaBatch(scene, 84, sea);
    this.gold = new SeaBatch(scene, 96, sea, true); // 여느 바다에는 한두 마리, 개장의 밤에는 떼와 기차
    this.wings = new THREE.InstancedMesh(wingGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide }), 20);
    this.wings.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wings.frustumCulled = false;
    this.wings.renderOrder = 7;
    scene.add(this.wings);
    this.hide();
  }

  hide() {
    for (const b of [this.batch, this.gold]) {
      b.begin();
      b.end();
    }
    this.wings.count = 0;
    this.wings.visible = false;
  }

  // v: 항해. deck(out): 물고기가 뛰어들 갑판 자리. extra: 하늘을 나는 것들(캠프로 가는 잡은 것) [{ x, y, z, yaw, pitch, len, ph, gold }]
  update(v, t, deck, extra) {
    const B = this.batch;
    const G = this.gold;
    B.begin();
    G.begin();
    let w = 0;
    const wing = () => {
      _w.makeScale(1, 1 + Math.sin(t * 38 + w) * 0.9, 1);
      if (w < 20) this.wings.setMatrixAt(w++, _m.multiply(_w));
    };
    for (const a of extra) (a.gold ? G : B).put(a.x, a.y, a.z, a.yaw, a.pitch, a.roll || 0, a.len, 16, a.ph, 1.5, -9, 0, 0, 'tuna', true);
    // 배로 뛰어오르는 것: 물에서 솟아 빙글 돌며 갑판으로. 떠나기 전에는 제자리에서 몸을 턴다
    for (const a of v.air) {
      const f = a.f;
      const F = FISH[f.k];
      const y0 = seaHeight(a.x, a.z);
      const k = clamp(a.t / a.dur, 0, 1);
      const len = F.len * (1 - 0.35 * k * k);
      const b = golden(f.k) ? G : B;
      if (k <= 0) {
        b.put(a.x, y0 - 0.12, a.z, f.yaw || 0, 0, Math.sin(t * 30 + (f.ph || 0)) * 0.4, len, 22, f.ph || 0, 1.8, y0, 0.8, 0, f.k, false);
        continue;
      }
      const dx = deck.x - a.x;
      const dz = deck.z - a.z;
      const top = a.loop ? 2.1 + ((f.ph || 0) % 1.4) : 1.3;
      const x = a.x + dx * k;
      const z = a.z + dz * k;
      const y = y0 + (deck.y - y0) * k + top * 4 * k * (1 - k);
      const vy = (deck.y - y0 + top * 4 * (1 - 2 * k)) / Math.max(1, Math.hypot(dx, dz));
      b.put(x, y, z, Math.atan2(dx, dz) + (a.loop ? k * k * 5 : 0), -Math.atan(vy), Math.sin(t * 24 + (f.ph || 0)) * 0.5, len, 26, f.ph || 0, 2.2, y0, 0.25, 0, f.k, true);
      if (f.k === 'flyer') wing();
    }
    for (const s of v.fish.list) {
      const F = FISH[s.k];
      for (const f of s.fish) {
        const y0 = seaHeight(f.x, f.z);
        const speed = Math.hypot(f.vx, f.vz);
        if (s.k === 'flyer') {
          const up = f.y > 0;
          const yaw = Math.atan2(f.vx, f.vz);
          B.put(f.x, y0 + f.y, f.z, yaw, up ? -0.55 + f.y * 0.4 : 0, 0, F.len, 24, f.ph, 1.2, y0, f.glow || 0, f.hurt, 'flyer', up);
          wing();
          continue;
        }
        // 천천히 돌 때도 앞을 보고, 도는 쪽으로 몸이 눕는다
        const goal = speed > 0.25 ? Math.atan2(f.vx, f.vz) : f.yaw || s.h;
        if (f.yaw === undefined) f.yaw = goal;
        const turn = wrap(goal - f.yaw);
        f.yaw = wrap(f.yaw + turn * 0.16);
        const wild = clamp(speed / F.dart, 0, 1);
        const bob = Math.sin(t * 2.2 + f.ph) * 0.05;
        // 가끔 옆구리가 햇빛을 되쏜다
        const glint = Math.max(0, Math.sin(t * 3.1 + f.a * 7)) ** 24;
        const y = y0 - DEPTH[s.k] + bob + (s.scare > 0.3 ? 0.06 : 0);
        (golden(s.k) ? G : B).put(f.x, y, f.z, f.yaw, 0, clamp(-turn, -0.6, 0.6), F.len, 7 + wild * 13, f.ph, 0.9 + wild * 0.9, y0, f.glow || 0, Math.max(f.hurt * f.hurt, glint * 0.6), s.k, false);
      }
    }
    // 쏟아져 떠 있는 것은 배를 뒤집고 까딱인다
    for (const f of v.floats) {
      const y0 = seaHeight(f.x, f.z);
      const blink = f.t > 3.6 && Math.sin(f.t * 18) > 0 ? 0.65 : 0.1;
      B.put(f.x, y0 + 0.04 + Math.sin(t * 5 + f.ph) * 0.05, f.z, f.ph, 0, 1.35 + Math.sin(t * 4 + f.ph) * 0.3, 1.25, 6, f.ph, 0.8, y0 - 0.1, blink, 0, 'tuna', false);
    }
    B.end();
    G.end();
    this.wings.count = w;
    this.wings.visible = w > 0;
    sendPrefix(this.wings.instanceMatrix, w);
  }
}
