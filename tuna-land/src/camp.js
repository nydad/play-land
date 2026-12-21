// 캠프: 복숭아빛 바닥, 통나무 말뚝 울타리, 판매 벤치. 확장하면 울타리가 밀려나고 바닥이 넓어진다.
// 남쪽 마당(expand1) 다음에는 요리 마당(yard)이 또 붙는다: 남쪽 울타리의 쪽문 자리가 그 입구다.
import * as THREE from 'three';
import { CAMP, DECK_Y, TABLES, YARD_GATE, KITCHEN, MARKET, KINGDOM } from './config.js';
import { PAL } from './art/palette.js';
import { logGeometry, logMaterial, makeBench, makeGate } from './art/props.js';
import { makeWicket } from './art/kitchen.js';
import { ease, instancedDepth } from './fx.js';
import { dressFloor } from './render/ground.js';

const GAP = 0.49;
// 부두 가장자리 말뚝 키(보통 울타리 대비). 까닭은 openGate 주석
const DOCK_LOW = 0.5;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();

// 판매 벤치: 길이 방향이 z(동쪽 울타리에 걸침)
export function makeSaleTable() {
  const outer = new THREE.Group();
  const b = makeBench(3.3);
  b.root.rotation.y = Math.PI / 2;
  outer.add(b.root);
  return { root: outer, anchor: b.anchor };
}

// 바닥: 울타리 밖으로 조금 번져 나가다 눈 속으로 사라진다. 캔버스는 큰 얼룩과 가장자리(알파)만 맡고, 판자·돌 같은 결은
// 셰이더가 월드 좌표로 그린다(render/ground.js). style: 'camp' | 'market' | 'kingdom' | 'park'
const PX = 16; // 텍스처 해상도(픽셀/월드 단위)
const MARGIN = { n: 0.55, s: 1.15, w: 1.15, e: 1.15 };
function makeFloor(r, style = 'camp') {
  const x0 = r.x0 - MARGIN.w;
  const x1 = r.x1 + MARGIN.e;
  const z0 = r.z0 - MARGIN.n;
  const z1 = r.z1 + MARGIN.s;
  const W = Math.round((x1 - x0) * PX);
  const Hh = Math.round((z1 - z0) * PX);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Hh;
  const g = c.getContext('2d');
  g.fillStyle = PAL.floor;
  g.fillRect(0, 0, W, Hh);
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < (W * Hh) / 260; i++) {
    const x = rnd() * W;
    const y = rnd() * Hh;
    const rad = 6 + rnd() * 26;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, rnd() < 0.5 ? 'rgba(255,236,224,0.10)' : 'rgba(170,110,90,0.07)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // 가장자리: 안쪽 사각형에서 멀어질수록 옅어지고(울퉁불퉁하게) 살짝 밝아진다
  const img = g.getImageData(0, 0, W, Hh);
  const sm = (e0, e1, v) => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  for (let py = 0; py < Hh; py++) {
    const z = z0 + (py + 0.5) / PX;
    for (let px = 0; px < W; px++) {
      const x = x0 + (px + 0.5) / PX;
      const dx = Math.max(r.x0 - x, x - r.x1, 0);
      const dz = Math.max(r.z0 - z, z - r.z1, 0);
      if (dx === 0 && dz === 0) continue;
      const mx = x < r.x0 ? MARGIN.w : MARGIN.e;
      const mz = z < r.z0 ? MARGIN.n : MARGIN.s;
      const d = Math.hypot(dx / mx, dz / mz);
      const wob = 0.72 + 0.28 * Math.sin(x * 1.9 + Math.sin(z * 1.3) * 1.7) * Math.sin(z * 2.3 + Math.sin(x * 0.9) * 1.4);
      const a = 1 - sm(0.12, 0.92 * wob, d);
      const i = (py * W + px) * 4;
      const lift = sm(0.0, 0.7, d) * 0.5;
      img.data[i] += (255 - img.data[i]) * lift;
      img.data[i + 1] += (244 - img.data[i + 1]) * lift;
      img.data[i + 2] += (238 - img.data[i + 2]) * lift;
      img.data[i + 3] = Math.round(255 * a);
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, transparent: true, depthWrite: false });
  dressFloor(mat, style, { x0, z0, w: x1 - x0, h: z1 - z0 }, r.plaza);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set((x0 + x1) / 2, DECK_Y + 0.002, (z0 + z1) / 2);
  floor.receiveShadow = true;
  floor.renderOrder = -2;
  return floor;
}

export class Camp {
  constructor(game) {
    this.game = game;
    this.logGeo = logGeometry();
    this.logMat = logMaterial();
    this.fences = {};
    this.floors = {};
    this.wicket = null;
    const B = CAMP.base;
    const S = CAMP.south;
    this.full = { x0: B.x0, x1: B.x1, z0: B.z0, z1: S.z1 };
    this.floors.base = makeFloor(B);
    game.scene.add(this.floors.base);
    this.fences.baseWest = this.fence([[B.x0, B.z0 + 0.55], [B.x0, B.z1]], false);
    this.fences.baseSouth = this.fence([[B.x0, B.z1], [B.x1, B.z1]], false, { gate: true });
    this.fences.baseEast = this.fence(this.eastSegments(B, TABLES[0]), false);
  }

  // 동쪽 울타리: 판매대 자리는 비워 둔다(판매대가 울타리 노릇)
  eastSegments(r, table) {
    const x = r.x1;
    const t0 = table.pos[1] - 1.85;
    const t1 = table.pos[1] + 1.85;
    return [[x, r.z0 + 0.55], [x, t0], null, [x, t1], [x, r.z1]];
  }

  // 점 목록(null은 끊김)을 따라 통나무를 세운다. gate: 가운데에 자물쇠 문. low: 통나무 키 비율(부두 가장자리 말뚝).
  // delay: animate일 때 이만큼(초) 숨겨 두었다가 솟는다(3단계 섬 울타리: 섬이 바다에서 다 솟은 뒤)
  fence(points, animate, { gate = false, low = 1, delay = 0 } = {}) {
    const spots = [];
    let rnd = 7;
    const r = () => {
      rnd = (rnd * 16807) % 2147483647;
      return rnd / 2147483647;
    };
    let gateAt = null;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      if (!a || !b) continue;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(len / GAP));
      const mid = gate ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : null;
      for (let k = 0; k <= n; k++) {
        if (k === n && i < points.length - 2 && points[i + 2]) continue;
        const x = a[0] + ((b[0] - a[0]) * k) / n;
        const z = a[1] + ((b[1] - a[1]) * k) / n;
        if (mid && Math.hypot(x - mid[0], z - mid[1]) < 1.75) continue;
        spots.push([x, z, (0.69 + r() * 0.1) * low, (r() - 0.5) * 0.04, r() * 6.28, 1]);
      }
      if (mid) gateAt = { x: mid[0], z: mid[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2 };
    }
    const inst = new THREE.InstancedMesh(this.logGeo, this.logMat, spots.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    // 그림자 패스에서 보통 메시와 깊이 재질을 같이 쓰지 않게(fx.js instancedDepth)
    inst.customDepthMaterial = instancedDepth();
    const place = (s) => {
      spots.forEach(([x, z, h, tilt, rot, keep], i) => {
        _q.setFromEuler(_e.set(tilt, rot, tilt * 0.7));
        const k = Math.max(0.0001, keep);
        _m.compose(_t.set(x, DECK_Y - 0.05, z), _q, _s.set(0.9 * Math.min(1, k * 3), h * s * k, 0.9 * Math.min(1, k * 3)));
        inst.setMatrixAt(i, _m);
      });
      inst.instanceMatrix.needsUpdate = true;
    };
    place(1);
    this.game.scene.add(inst);
    if (animate && delay > 0) {
      inst.visible = false;
      this.game.tweens.animate(
        0.8,
        (k) => {
          inst.visible = true;
          place(Math.max(0.01, k));
        },
        { ease: ease.outBack, delay },
      );
    } else if (animate) this.game.tweens.animate(0.8, (k) => place(Math.max(0.01, k)), { ease: ease.outBack });
    inst.userData.place = place;
    inst.userData.spots = spots;
    if (gateAt) {
      const g = makeGate(3.2);
      g.position.set(gateAt.x, DECK_Y, gateAt.z);
      g.rotation.y = gateAt.yaw;
      this.game.scene.add(g);
      inst.userData.gate = g;
      if (animate) this.game.popIn(g);
    }
    return inst;
  }

  // 따로 떨어진 바닥 한 장(2단계 시장). y: 바닥 높이(1번 판매대 손님 길 그림보다 위에 깔 때)
  addArea(key, r, animate, y = null, style = 'market') {
    const f = makeFloor(r, style);
    if (y !== null) f.position.y = y;
    this.game.scene.add(f);
    this.floors[key] = f;
    if (animate) {
      f.material.opacity = 0;
      this.game.tweens.animate(0.6, (k) => (f.material.opacity = k));
    }
    return f;
  }

  // 축제: 본 캠프 동쪽 울타리의 북쪽 토막을 걷고, 그 앞 부두 어귀(나무 발판)에 낮은 울타리를 두른다(동쪽 끝은 부두 시장을 사면 걷힌다).
  // 부두 가장자리 말뚝은 보통 울타리의 반 키(DOCK_LOW): 45°로 내려다보면 보통 키 말뚝이 부두 패드(부두 시장·해체쇼 무대·강철 작살) 아랫단의 값을 가린다
  openGate(animate) {
    const G = MARKET.gate;
    const L = MARKET.landing;
    this.openGap(G.x - 0.1, G.x + 0.1, G.z0, G.z1, animate);
    this.fences.landingSouth = this.fence([[L.x0 + 0.35, L.z1], [L.x1, L.z1]], animate, { low: DOCK_LOW });
    this.fences.landingEast = this.fence([[L.x1, L.z1], [L.x1, L.z0 + 0.4]], animate, { low: DOCK_LOW });
  }

  // 부두 시장: 어귀 동쪽 울타리를 걷고 부두 남쪽·시장 서·남·동쪽 울타리를 세운다. 북쪽은 바다다.
  // 동쪽은 초밥 바 카운터가 울타리 노릇을 하니 카운터 양옆만(판매대 자리와 같은 폭 ±1.85)
  marketFences(animate) {
    const W = CAMP.wharf;
    const M = CAMP.market;
    const L = MARKET.landing;
    this.removeFence(this.fences.landingEast, animate);
    this.fences.landingEast = null;
    this.fences.wharfSouth = this.fence([[L.x1, W.z1], [M.x0, W.z1]], animate, { low: DOCK_LOW });
    this.fences.marketWest = this.fence([[M.x0, W.z1], [M.x0, M.z1]], animate);
    this.fences.marketSouth = this.fence([[M.x0, M.z1], [M.x1, M.z1]], animate);
    const C = MARKET.sushi.counter;
    const c0 = C.pos[1] - C.len / 2 - 0.15;
    const c1 = C.pos[1] + C.len / 2 + 0.15;
    this.fences.marketEast = this.fence([[M.x1, M.z1], [M.x1, c1], null, [M.x1, c0], [M.x1, M.z0 + 0.55]], animate);
  }

  // 3단계 참치 왕국: 캠프 서쪽 울타리의 다리 어귀 토막을 걷고, 섬 마루 둘레에 울타리를 세운다.
  // 북서쪽 구석은 궁전 터(울타리 대신 성문·궁전), 동쪽은 다리 어귀만 비운다. 북쪽 그물 자리·남쪽 부잔교 자리는 그 설비를 살 때 걷는다.
  // delay: animate일 때 울타리가 솟고 다리 어귀가 걷히기까지(초). 울타리는 바로 지어 두니(숨김) 그사이 산 설비도 제 토막을 걷는다
  kingdomFences(animate, delay = 0) {
    const K = KINGDOM;
    const F = K.floor;
    const P = K.palace;
    const B = K.bridge;
    this.openGap(CAMP.base.x0 - 0.1, CAMP.base.x0 + 0.1, K.gap[0], K.gap[1], animate, delay);
    this.fences.islandN = this.fence([[P.x1, F.z0], [F.x1, F.z0]], animate, { delay });
    this.fences.islandE = this.fence([[F.x1, F.z0], [F.x1, B.z0 - 0.15], null, [F.x1, B.z1 + 0.15], [F.x1, F.z1]], animate, { delay });
    this.fences.islandS = this.fence([[F.x1, F.z1], [F.x0, F.z1]], animate, { delay });
    this.fences.islandW = this.fence([[F.x0, F.z1], [F.x0, P.z1]], animate, { delay });
  }

  // 울타리 한 토막을 걷어 낸다(그물 밧줄이 지나갈 자리 등). delay: animate일 때 걷기 시작하기까지(초)
  openGap(x0, x1, z0, z1, animate, delay = 0) {
    for (const inst of Object.values(this.fences)) {
      if (!inst) continue;
      const hit = inst.userData.spots.filter((s) => s[0] >= x0 && s[0] <= x1 && s[1] >= z0 && s[1] <= z1);
      if (!hit.length) continue;
      const set = (k) => {
        for (const s of hit) s[5] = k;
        inst.userData.place(1);
      };
      if (animate) this.game.tweens.animate(0.4, (k) => set(1 - k), { delay });
      else set(0);
    }
  }

  removeFence(inst, animate) {
    if (!inst) return;
    const gate = inst.userData.gate;
    if (!animate) {
      inst.removeFromParent();
      if (gate) gate.removeFromParent();
      return;
    }
    this.game.tweens.animate(0.5, (k) => inst.userData.place(Math.max(0.01, 1 - k)), { onDone: () => inst.removeFromParent() });
    if (gate) {
      // 자물쇠가 툭 떨어지고 문이 사라진다
      const lock = gate.userData.lock;
      const y0 = lock.position.y;
      this.game.tweens.animate(0.35, (k) => {
        lock.position.y = y0 - k * 0.9;
        lock.rotation.z = k * 1.2;
      }, { onDone: () => this.game.tweens.animate(0.35, (k) => gate.scale.setScalar(Math.max(0.01, 1 - k)), { onDone: () => gate.removeFromParent() }) });
    }
  }

  // 남쪽 울타리를 걷어 내고 마당을 붙인다
  expandSouth(animate) {
    const S = CAMP.south;
    this.removeFence(this.fences.baseSouth, animate);
    this.fences.baseSouth = null;
    // 전체 바닥으로 바꾼다(새 바닥이 스르르 나타난 뒤 옛 바닥을 걷는다)
    const full = makeFloor(this.full);
    const old = this.floors.base;
    this.game.scene.add(full);
    this.floors.base = full;
    if (animate) {
      full.material.opacity = 0;
      this.game.tweens.animate(0.6, (k) => (full.material.opacity = k), { onDone: () => old.removeFromParent() });
    } else old.removeFromParent();
    this.fences.southWest = this.fence([[S.x0, S.z0], [S.x0, S.z1]], animate);
    // 남쪽 울타리는 두 토막: 가운데 낮은 쪽문(나중에 요리 마당으로 열릴 자리)을 두고, 통나무 간격(GAP)만큼 띄워 쪽문 기둥과 박자를 맞춘다
    const G = YARD_GATE;
    this.fences.southSouth = this.fence([[S.x0, S.z1], [G.x0 - GAP, S.z1], null, [G.x1 + GAP, S.z1], [S.x1, S.z1]], animate);
    this.wicket = makeWicket(G.x1 - G.x0);
    this.wicket.root.position.set((G.x0 + G.x1) / 2, DECK_Y, G.z);
    this.game.scene.add(this.wicket.root);
    if (animate) this.game.popIn(this.wicket.root);
    this.fences.southEast = this.fence(this.eastSegments(S, TABLES[1]), animate);
  }

  // 쪽문: 문짝이 남쪽(마당 쪽)으로 털썩 넘어진 뒤 쪽문째 작아져 사라진다
  removeWicket(animate) {
    const w = this.wicket;
    if (!w) return;
    this.wicket = null;
    if (!animate) {
      w.root.removeFromParent();
      return;
    }
    const tw = this.game.tweens;
    tw.animate(0.35, (k) => (w.door.rotation.x = (k * Math.PI) / 2), {
      ease: (k) => k * k,
      onDone: () => tw.animate(0.3, (k) => w.root.scale.setScalar(Math.max(0.01, 1 - k)), { delay: 0.15, onDone: () => w.root.removeFromParent() }),
    });
  }

  // 요리 마당: 남쪽 울타리와 쪽문을 걷고, 바닥을 z 14.5까지 넓히고, 마당 울타리를 세운다.
  // 동쪽은 식당 창구(카운터 D)가 울타리 노릇을 하니 창구 양옆만 세운다(판매대 자리와 같은 폭 ±1.85)
  expandYard2(animate) {
    const Y = CAMP.yard2;
    this.removeFence(this.fences.southSouth, animate);
    this.fences.southSouth = null;
    this.removeWicket(animate);
    this.full.z1 = Y.z1;
    const full = makeFloor(this.full);
    const old = this.floors.base;
    this.game.scene.add(full);
    this.floors.base = full;
    if (animate) {
      full.material.opacity = 0;
      this.game.tweens.animate(0.6, (k) => (full.material.opacity = k), { onDone: () => old.removeFromParent() });
    } else old.removeFromParent();
    const cz = KITCHEN.counter.pos[1];
    this.fences.yardWest = this.fence([[Y.x0, Y.z0], [Y.x0, Y.z1]], animate);
    this.fences.yardSouth = this.fence([[Y.x0, Y.z1], [Y.x1, Y.z1]], animate);
    this.fences.yardEast = this.fence([[Y.x1, Y.z0], [Y.x1, cz - 1.85], null, [Y.x1, cz + 1.85], [Y.x1, Y.z1]], animate);
  }
}
