// 트윈, 파티클, 물결 링. 손맛의 8할은 여기서 나온다.
import * as THREE from 'three';

export const ease = {
  linear: (k) => k,
  outQuad: (k) => 1 - (1 - k) * (1 - k),
  outCubic: (k) => 1 - Math.pow(1 - k, 3),
  inOutCubic: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  outBack: (k) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
  },
  outElastic: (k) => (k === 0 ? 0 : k === 1 ? 1 : Math.pow(2, -10 * k) * Math.sin(((k * 10 - 0.75) * (2 * Math.PI)) / 3) + 1),
};

// 각도 a에서 b 쪽으로 k만큼(짧은 쪽으로 돈다)
export const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export class Tweens {
  constructor() {
    this.flights = [];
    this.anims = [];
    this.squashed = 0;
  }

  // 부모 로컬 좌표 기준으로 포물선 비행. 부모가 움직여도(플레이어 품) 따라간다.
  fly(obj, to, { dur = 0.32, arc = 0.8, delay = 0, toQuat = null, scaleTo = null, onDone = null } = {}) {
    this.cancel(obj);
    const f = {
      obj,
      from: obj.position.clone(),
      to: to.clone(),
      fromQ: obj.quaternion.clone(),
      toQ: toQuat ? toQuat.clone() : null,
      fromS: obj.scale.x,
      toS: scaleTo,
      t: -delay,
      dur,
      arc,
      onDone,
      dead: false,
    };
    this.flights.push(f);
    obj.userData._flight = f;
    return f;
  }

  cancel(obj, snap = false) {
    // 내려앉아 눌리던 것은 제 크기로 돌려놓고 다음 일을 한다(fly가 지금 크기를 출발 크기로 읽는다)
    const q = obj.userData._squash;
    if (q) {
      q.dead = true;
      obj.userData._squash = null;
      obj.scale.setScalar(1);
      this.squashed--;
    }
    const f = obj.userData._flight;
    if (!f) return;
    f.dead = true;
    obj.userData._flight = null;
    if (snap) {
      obj.position.copy(f.to);
      if (f.toQ) obj.quaternion.copy(f.toQ);
      if (f.toS != null) obj.scale.setScalar(f.toS);
    }
  }

  // 더미에 내려앉은 물건이 살짝 눌렸다 펴진다(그림만. 한꺼번에 너무 많이 돌리지 않는다)
  squash(obj, amp = 0.24) {
    if (this.squashed >= 14 || obj.userData._squash) return;
    this.squashed++;
    obj.userData._squash = this.animate(0.17, (k) => {
      const s = Math.sin(k * Math.PI) * amp;
      obj.scale.set(1 + s * 0.45, 1 - s, 1 + s * 0.45);
    }, {
      onDone: () => {
        obj.userData._squash = null;
        obj.scale.setScalar(1);
        this.squashed--;
      },
    });
  }

  animate(dur, fn, { delay = 0, onDone = null, ease: e = ease.linear } = {}) {
    const a = { t: -delay, dur, fn, onDone, e, dead: false };
    this.anims.push(a);
    return a;
  }

  update(dt) {
    let w = 0;
    for (let i = 0; i < this.flights.length; i++) {
      const f = this.flights[i];
      if (f.dead) continue;
      f.t += dt;
      if (f.t >= 0) {
        if (f.t < dt && f.t >= 0 && f.delayedStart !== true) {
          // 지연 비행은 출발 순간의 위치에서 시작
          f.delayedStart = true;
          f.from.copy(f.obj.position);
        }
        const k = Math.min(1, f.t / f.dur);
        const e = ease.outQuad(k);
        f.obj.position.lerpVectors(f.from, f.to, e);
        f.obj.position.y += f.arc * 4 * k * (1 - k);
        if (f.toQ) f.obj.quaternion.slerpQuaternions(f.fromQ, f.toQ, e);
        if (f.toS != null) f.obj.scale.setScalar(f.fromS + (f.toS - f.fromS) * e);
        if (k >= 1) {
          f.dead = true;
          f.obj.userData._flight = null;
          if (f.onDone) f.onDone(f.obj);
        }
      }
      if (!f.dead) this.flights[w++] = f;
    }
    this.flights.length = w;

    w = 0;
    const n = this.anims.length;
    for (let i = 0; i < n; i++) {
      const a = this.anims[i];
      if (a.dead) continue;
      a.t += dt;
      if (a.t >= 0) {
        const k = Math.min(1, a.t / a.dur);
        a.fn(a.e(k), k);
        if (k >= 1) {
          a.dead = true;
          if (a.onDone) a.onDone();
        }
      }
      if (!a.dead) this.anims[w++] = a;
    }
    // 콜백 중에 추가된 애니메이션 보존
    for (let i = n; i < this.anims.length; i++) this.anims[w++] = this.anims[i];
    this.anims.length = w;
  }
}

// 인스턴스 버퍼는 앞에서부터 n개만 그리니 그만큼만 GPU로 올린다(범위가 없으면 three가 배열 전체를 매번 올린다).
// n = 0이면 아예 표시하지 않는다: 길이 0 범위는 WebGL2 bufferSubData에서 '끝까지'라는 뜻이라 오히려 전부 올라간다.
// 처음 한 번은 three가 범위와 상관없이 배열 전체로 버퍼를 만든다(WebGLAttributes.createBuffer).
export function sendPrefix(attr, n) {
  if (n <= 0) return;
  attr.clearUpdateRanges();
  attr.addUpdateRange(0, n * attr.itemSize);
  attr.needsUpdate = true;
}

// ───────────── 화면 밖 인스턴스 거르기 ─────────────
// 인스턴스 묶음(사람·참치·물건)은 묶음 하나가 캠프 곳곳에 흩어져 있어 three의 물체 단위 거르기를 끄고 그린다(frustumCulled = false).
// 그대로면 화면 밖 인스턴스도 정점 셰이더(사람은 자세 계산까지)를 다 돈다. Game.render()가 프레임마다 카메라 절두체를 맞춰 두면
// 묶음이 버퍼를 채울 때 화면 밖 인스턴스를 뺀다(앞으로 당겨 채우니 정점 일도 그만큼 준다).
// 같은 버퍼로 그림자도 그리니 물체만이 아니라 그 그림자가 떨어지는 자리까지 본다(sweptInView): 화면 밖 물체라도 그림자가
// 화면에 닿으면 그린다. 절두체를 맞추지 않은 화면(머리 없는 simulate 등)은 거르지 않는다
// 정점 셰이더가 경계 구 밖으로 움직이는 만큼(사람 팔·참치 꼬리)과 한 프레임 어긋남의 여유
const VIEW_MARGIN = 1;
// 그림자를 받는 가장 낮은 면: 얕은 바다 밑(해저)도 물 너머로 비쳐 그림자가 보인다(world.js 지형은 -2.4까지 내려간다)
const FLOOR_Y = -2.5;
// 그림자가 높이 1당 옆으로 밀리는 양(x, z). setShadowDir이 해 자리로 맞춘다(그 전에는 0: 물체 자리만 본다)
let stepX = 0;
let stepZ = 0;
let stepLen = 0;
const _frustum = new THREE.Frustum();
const _pv = new THREE.Matrix4();
const _sph = new THREE.Sphere();
let viewOn = false;

// sunOffset: 과녁에서 해까지(world.js). 빛은 그 반대 방향으로 내려오니 높이 h의 점은 바닥에서 (-x/y, -z/y)·h만큼 옆에 그림자를 떨군다
export function setShadowDir(sunOffset) {
  stepX = -sunOffset.x / sunOffset.y;
  stepZ = -sunOffset.z / sunOffset.y;
  stepLen = Math.hypot(stepX, stepZ);
}

// 구 (cx, cy, cz, r)에서 빛을 따라 바닥(FLOOR_Y)까지 내려간 캡슐이 절두체에 걸치면 true(물체와 그 그림자 어디든 화면에 닿을 수 있다).
// 그림자 쪽 끝의 구는 비스듬히 눌린 만큼 키운다(r·(1 + 밀림)). three의 구 시험처럼 평면마다 보수적으로: 두 끝이 같은 평면 바깥일 때만 거른다
function sweptInView(cx, cy, cz, r) {
  const h = Math.max(0, cy - FLOOR_Y);
  const bx = cx + stepX * h;
  const by = cy - h;
  const bz = cz + stepZ * h;
  const R = r * (1 + stepLen) + VIEW_MARGIN;
  for (const p of _frustum.planes) {
    const n = p.normal;
    if (n.x * cx + n.y * cy + n.z * cz + p.constant < -R && n.x * bx + n.y * by + n.z * bz + p.constant < -R) return false;
  }
  return true;
}
// camera가 null이면 거르기를 끈다. 카메라의 matrixWorldInverse가 이번 프레임 자리여야 한다(부르는 쪽이 updateMatrixWorld)
export function setCullCamera(camera) {
  if (!camera) {
    viewOn = false;
    return;
  }
  _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _frustum.setFromProjectionMatrix(_pv);
  viewOn = true;
}

// 월드 점 (x, y, z) 둘레 반지름 r의 구(와 그 그림자)가 화면에 닿을 수 있으면 true. 거르기를 끈 동안은 늘 true
export function nearView(x, y, z, r) {
  if (!viewOn) return true;
  return sweptInView(x, y, z, r);
}

// m: 인스턴스의 월드 행렬, sphere: 기하의 경계 구(모델 좌표). 인스턴스(와 그 그림자)가 화면에 닿을 수 있으면 true
export function inView(m, sphere) {
  if (!viewOn) return true;
  _sph.copy(sphere).applyMatrix4(m);
  return sweptInView(_sph.center.x, _sph.center.y, _sph.center.z, _sph.radius);
}

// 그림자를 드리우지 않는 인스턴스 묶음용: 구가 카메라 절두체에 걸칠 때만 true(그림자 쪽으로 늘이지 않는다)
export function inCamera(m, sphere) {
  if (!viewOn) return true;
  _sph.copy(sphere).applyMatrix4(m);
  return _frustum.intersectsSphere(_sph);
}

// 그림자 패스도 그림자가 화면에 닿지 않는 물체를 뺀다. three는 그림자 카메라 상자로만 거르는데 그 상자가 화면보다 넓어서(세로 화면은
// 그림자를 넓게 떨어뜨리려고 상자를 키운다, game.js fitCamera) 화면에 닿지 않는 그림자도 그린다.
// three가 쓰는 것과 같은 경계 구(Frustum.intersectsObject)에서 빛을 따라 바닥까지 내린 캡슐로 본다(sweptInView). Game 생성자가 한 번 부른다
let shadowPass = false;
export function cullShadows(renderer) {
  const sm = renderer.shadowMap;
  const render = sm.render;
  sm.render = function (...args) {
    shadowPass = true;
    try {
      return render.apply(this, args);
    } finally {
      shadowPass = false;
    }
  };
  const test = THREE.Mesh.prototype.intersectsFrustum;
  THREE.Mesh.prototype.intersectsFrustum = function (frustum) {
    if (shadowPass && viewOn && !objectInView(this)) return false;
    return test.call(this, frustum);
  };
}

function objectInView(o) {
  let bs;
  if (o.boundingSphere !== undefined) {
    if (o.boundingSphere === null) o.computeBoundingSphere();
    bs = o.boundingSphere;
  } else bs = boundsOf(o.geometry);
  _sph.copy(bs).applyMatrix4(o.matrixWorld);
  return sweptInView(_sph.center.x, _sph.center.y, _sph.center.z, _sph.radius);
}

// 기하의 경계 구(없으면 한 번 잰다). 자세·헤엄으로 경계 구 밖으로 나가는 정점은 VIEW_MARGIN이 덮는다
export function boundsOf(geo) {
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  return geo.boundingSphere;
}

// 그림자를 드리우는 인스턴스 묶음 가운데 제 깊이 재질이 없는 것(물건 층·울타리 통나무)이 같이 쓰는 깊이 재질.
// 그대로 두면 three의 그림자 패스가 재질 하나(_depthMaterial)를 인스턴스 묶음과 보통 메시에 번갈아 써서, 바뀔 때마다
// 프로그램을 다시 고른다(getParameters + 캐시 열쇠 문자열 짓기). 그림자 맵은 깊이 텍스처라
// 깊이 재질의 색 출력은 쓰이지 않는다: three의 기본값과 같은 new MeshDepthMaterial()이면 그림이 같다
let INST_DEPTH = null;
export function instancedDepth() {
  return INST_DEPTH || (INST_DEPTH = quiet(() => new THREE.MeshDepthMaterial()));
}

// three는 물체·재질·기하를 만들 때 uuid를 Math.random으로 짓는다. 그리기만 위한 것을 하나 더 만들어도 게임의 난수 순서가 밀려
// 같은 씨앗의 판이 통째로 달라진다. 그런 것은 이 안에서 따로 도는 난수로 짓는다
// (이 난수는 이어지므로 uuid끼리 겹치지 않는다)
let quietSeed = 0x2545f491;
const quietRandom = () => {
  quietSeed = (Math.imul(quietSeed, 1664525) + 1013904223) >>> 0;
  return quietSeed / 4294967296;
};
export function quiet(make) {
  const r = Math.random;
  Math.random = quietRandom;
  try {
    return make();
  } finally {
    Math.random = r;
  }
}

// 그리기 수를 줄이려고 더 짓는 것(합친 덩어리·인스턴스 층)과 화질 바꿈은 quiet와도 따로 도는 난수로 한다. quiet 난수는 장식이 이어 쓴다
// (일꾼 걸음 위상·김 덩이 자리처럼 quiet 안에서 짓는 것의 Math.random): 거기서 몇 개만 더 꺼내도 그 뒤 장식이 달라져 그림이 바뀐다.
// 이 난수도 이어지므로 uuid끼리 겹치지 않는다
let asideSeed = 0x6a09e667;
const asideRandom = () => {
  asideSeed = (Math.imul(asideSeed, 1664525) + 1013904223) >>> 0;
  return asideSeed / 4294967296;
};
export function aside(make) {
  const r = Math.random;
  Math.random = asideRandom;
  try {
    return make();
  } finally {
    Math.random = r;
  }
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

// cap: 최대 개수.
// basic: 빛을 받지 않고 톤 매핑도 안 하는 재질. 색에 1보다 큰 THREE.Color를 넘기면 블룸 임계(휘도 0.92)를 넘어
// 불씨처럼 빛난다(새 광원 없이). 축제 폭죽이 고리 버퍼를 덮어쓰지 않게 불씨는 따로 하나 만든다
export class Particles {
  constructor(scene, { basic = false, cap = 700 } = {}) {
    const max = cap;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = basic ? new THREE.MeshBasicMaterial({ toneMapped: false }) : new THREE.MeshStandardMaterial({ roughness: 0.55 });
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.max = max;
    this.pool = [];
    for (let i = 0; i < max; i++) {
      this.pool.push({ alive: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Vector3(), spin: new THREE.Vector3(), color: new THREE.Color(), life: 0, max: 1, size: 0.1, flat: false, gravity: -9, drag: 0, floor: -99 });
    }
    this.cursor = 0;
  }

  emit(pos, o = {}) {
    const {
      count = 10,
      colors = ['#ffffff'],
      speed = 3,
      up = 3,
      spread = 1,
      size = 0.08,
      sizeVar = 0.5,
      life = 0.8,
      gravity = -9,
      drag = 0.4,
      flat = false,
      floor = -99,
      dir = null,
    } = o;
    for (let n = 0; n < count; n++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.max;
      p.alive = true;
      p.pos.copy(pos);
      p.pos.x += (Math.random() - 0.5) * 0.2 * spread;
      p.pos.z += (Math.random() - 0.5) * 0.2 * spread;
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.6);
      p.vel.set(Math.cos(a) * sp * spread, up * (0.6 + Math.random() * 0.6), Math.sin(a) * sp * spread);
      if (dir) p.vel.addScaledVector(dir, speed);
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.spin.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
      p.color.set(colors[Math.floor(Math.random() * colors.length)]);
      p.max = p.life = life * (0.7 + Math.random() * 0.6);
      p.size = size * (1 - sizeVar / 2 + Math.random() * sizeVar);
      p.flat = flat;
      p.gravity = gravity;
      p.drag = drag;
      p.floor = floor;
    }
  }

  update(dt) {
    let n = 0;
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      p.vel.y += p.gravity * dt;
      p.vel.multiplyScalar(Math.max(0, 1 - p.drag * dt));
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < p.floor) {
        p.pos.y = p.floor;
        p.vel.set(p.vel.x * 0.3, 0, p.vel.z * 0.3);
        p.spin.multiplyScalar(0.8);
      }
      p.rot.addScaledVector(p.spin, dt);
      const k = p.life / p.max;
      const s = p.size * Math.min(1, k * 2.5);
      _q.setFromEuler(_e.set(p.rot.x, p.rot.y, p.rot.z));
      if (p.flat) _s.set(s * 1.6, s * 0.12, s);
      else _s.set(s, s, s);
      _m.compose(p.pos, _q, _s);
      this.mesh.setMatrixAt(n, _m);
      this.mesh.setColorAt(n, _c.copy(p.color));
      n++;
    }
    this.mesh.count = n;
    // 살아 있는 조각이 없으면 메시를 끈다: count 0인 인스턴스 메시도 three는 셰이더·유니폼을 다 맞춘 뒤 마지막 draw만 건너뛴다
    this.mesh.visible = n > 0;
    sendPrefix(this.mesh.instanceMatrix, n);
    if (this.mesh.instanceColor) sendPrefix(this.mesh.instanceColor, n);
  }
}

// 연기·김: 불투명한 둥근 덩이가 부풀며 떠올랐다가 줄어들며 사라진다.
// 투명도로 사라지는 연기는 정렬이 꼬이고 잉크 외곽선·AO가 안 붙는다. 불투명 덩이는 둘 다 붙어 만화 연기로 읽힌다.
// 공용 Particles와 따로 둔다: 축제 폭죽(한 번에 70개씩)이 고리 버퍼를 돌며 연기를 지워 버리지 않게
const PUFF_DRAG = 1.5;
// 부력: 끌림과 맞서 거의 일정한 속도(up의 0.6배)로 오른다
const PUFF_LIFT = 0.9;

export class Puffs {
  constructor(scene, cap = 96) {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.max = cap;
    this.pool = [];
    for (let i = 0; i < cap; i++) {
      this.pool.push({ alive: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Vector3(), spin: new THREE.Vector3(), color: new THREE.Color(), life: 0, max: 1, size: 0.1, up: 1 });
    }
    this.cursor = 0;
  }

  emit(pos, { count = 1, size = 0.18, life = 1.6, up = 1.2, spread = 0.3, color = '#eef1f6' } = {}) {
    for (let n = 0; n < count; n++) {
      // 다 차면 가장 오래된 덩이를 덮어쓴다
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.max;
      p.alive = true;
      p.pos.copy(pos);
      p.pos.x += (Math.random() - 0.5) * spread;
      p.pos.z += (Math.random() - 0.5) * spread;
      p.vel.set((Math.random() - 0.5) * spread, up * (0.8 + Math.random() * 0.4), (Math.random() - 0.5) * spread);
      p.up = up;
      p.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      p.spin.set((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2);
      p.color.set(color);
      p.max = p.life = life * (0.8 + Math.random() * 0.4);
      p.size = size * (0.8 + Math.random() * 0.4);
    }
  }

  update(dt) {
    let n = 0;
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      p.vel.y += p.up * PUFF_LIFT * dt;
      p.vel.multiplyScalar(Math.max(0, 1 - PUFF_DRAG * dt));
      p.pos.addScaledVector(p.vel, dt);
      p.rot.addScaledVector(p.spin, dt);
      // 크기: 0.5배에서 1.7배까지 부풀고(수명의 70%) 남은 동안 0으로 줄어든다
      const u = 1 - p.life / p.max;
      const g = u < 0.7 ? 0.5 + 1.2 * ease.outQuad(u / 0.7) : 1.7 * (1 - ease.inOutCubic((u - 0.7) / 0.3));
      const s = p.size * g;
      _q.setFromEuler(_e.set(p.rot.x, p.rot.y, p.rot.z));
      _s.set(s, s, s);
      _m.compose(p.pos, _q, _s);
      this.mesh.setMatrixAt(n, _m);
      this.mesh.setColorAt(n, p.color);
      n++;
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    sendPrefix(this.mesh.instanceMatrix, n);
    sendPrefix(this.mesh.instanceColor, n);
  }
}

const WHITE = new THREE.Color('#ffffff');

// 물 위에 동그랗게 퍼진다. color를 주면 그 색(금빛 물결), 없으면 흰색으로 그린다.
export class Ripples {
  constructor(scene, max = 24) {
    const geo = new THREE.RingGeometry(0.8, 1, 40);
    geo.rotateX(-Math.PI / 2);
    this.items = [];
    for (let i = 0; i < max; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      m.renderOrder = 3;
      scene.add(m);
      this.items.push({ m, t: 1, dur: 1, size: 1 });
    }
    this.cursor = 0;
  }

  // grow: false면 퍼지지 않고 그 크기로 서서 옅어지기만 한다(동작 줄이기의 산 순간 바닥 고리: showoff.js)
  spawn(x, z, size = 1.4, dur = 0.9, y = 0.06, color = null, grow = true) {
    const it = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    // 고리는 돌려 쓰니 색을 매번 정한다(전에 금빛이던 고리가 흰 물결로 다시 나올 수 있다)
    if (color == null) it.m.material.color.copy(WHITE);
    else it.m.material.color.set(color);
    it.m.position.set(x, y, z);
    it.t = 0;
    it.dur = dur;
    it.size = size;
    it.grow = grow;
    it.m.visible = true;
  }

  update(dt) {
    for (const it of this.items) {
      if (!it.m.visible) continue;
      it.t += dt;
      const k = it.t / it.dur;
      if (k >= 1) {
        it.m.visible = false;
        continue;
      }
      const s = it.grow === false ? it.size : 0.2 + ease.outCubic(k) * it.size;
      it.m.scale.set(s, 1, s);
      it.m.material.opacity = 0.75 * (1 - k);
    }
  }
}

// ───────────── 장면 행렬은 바뀐 것만 다시 짠다 ─────────────
// Game.render는 프레임마다 장면 전체의 행렬을 갱신한다(scene.updateMatrixWorld). three는 물체마다 자리·회전·크기로 행렬을 다시 짜고(compose)
// 장면 꼭대기부터 강제로 부모 행렬과 곱한다(대부분 움직이지 않는 터 물건·쌓인 물건까지).
// 여기서는 같은 일을 하되 바뀐 것만 한다. 결과 행렬은 늘 three가 짰을 값과 같다:
// - 행렬(matrix): 마지막으로 짠 때의 자리·회전·크기(10개 수)를 적어 두고, 지금 값이 같으면 다시 짜지 않는다(같은 입력이면 같은 행렬).
//   updateMatrix를 누가 부르든(attach·updateWorldMatrix·applyMatrix4) 그때 값을 적으니 적은 값과 행렬이 늘 짝이 맞다. pivot이 있으면 늘 짠다
// - 월드 행렬(matrixWorld): 제 행렬을 다시 짰거나(matrixWorldNeedsUpdate) 부모가 바뀌었거나 부모의 월드 행렬이 그 뒤 다시 짜였으면(판 번호)
//   곱한다. 아니면 지난번에 같은 두 행렬로 곱한 값 그대로다
// 행렬을 손으로 쓰는 곳(player.js Lean: matrixAutoUpdate false)은 지금처럼 matrixWorldNeedsUpdate를 켠다. Game 생성자가 한 번 부른다
let MATRIX_CACHE = false;
export function cacheMatrices() {
  if (MATRIX_CACHE) return;
  MATRIX_CACHE = true;
  const P = THREE.Object3D.prototype;
  const compose = P.updateMatrix;
  P.updateMatrix = function () {
    compose.call(this);
    let c = this._mc;
    if (c === undefined) c = this._mc = new Float64Array(10);
    const p = this.position;
    const q = this.quaternion;
    const s = this.scale;
    c[0] = p.x;
    c[1] = p.y;
    c[2] = p.z;
    c[3] = q._x;
    c[4] = q._y;
    c[5] = q._z;
    c[6] = q._w;
    c[7] = s.x;
    c[8] = s.y;
    c[9] = s.z;
  };
  // 행렬을 다시 짜야 하나: 적어 둔 값이 없거나(처음) 하나라도 바뀌었거나 pivot을 쓴다
  const stale = (o) => {
    const c = o._mc;
    if (c === undefined || o.pivot) return true;
    const p = o.position;
    const q = o.quaternion;
    const s = o.scale;
    return c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q._x || c[4] !== q._y || c[5] !== q._z || c[6] !== q._w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z;
  };
  // 월드 행렬을 다시 곱해야 하나(three는 force로 늘 곱는다)
  const dirty = (o, force) => {
    const parent = o.parent;
    return o.matrixWorldNeedsUpdate || force || parent !== o._wp || (parent !== null && parent._wv !== o._wpv);
  };
  const world = (o) => {
    const parent = o.parent;
    if (o.matrixWorldAutoUpdate === true) {
      if (parent === null) o.matrixWorld.copy(o.matrix);
      else o.matrixWorld.multiplyMatrices(parent.matrixWorld, o.matrix);
    }
    o.matrixWorldNeedsUpdate = false;
    o._wv = (o._wv || 0) + 1;
    o._wp = parent;
    o._wpv = parent !== null ? parent._wv : 0;
  };
  P.updateMatrixWorld = function (force) {
    if (this.matrixAutoUpdate && stale(this)) this.updateMatrix();
    if (dirty(this, force)) {
      world(this);
      force = true;
    }
    const children = this.children;
    for (let i = 0, l = children.length; i < l; i++) children[i].updateMatrixWorld(force);
  };
  P.updateWorldMatrix = function (updateParents, updateChildren, force = false) {
    const parent = this.parent;
    if (updateParents === true && parent !== null) parent.updateWorldMatrix(true, false);
    if (this.matrixAutoUpdate && stale(this)) this.updateMatrix();
    if (dirty(this, force)) {
      world(this);
      force = true;
    }
    if (updateChildren === true) {
      const children = this.children;
      for (let i = 0, l = children.length; i < l; i++) children[i].updateWorldMatrix(false, true, force);
    }
  };
}
