// 요리: 참치 구이(도마 위에 겉을 바싹 구운 둥근 살), 참치 덮밥(남색 사발에 밥과 구운 살 네 점), 참치 꼬치(나무 접시에 꼬치 셋).
// 스테이크와 같은 아이템 층(ItemLayer)으로 그린다: 기하 하나 + 텍스처 한 장.
// 텍스처 왼쪽 80%는 위에서 내려다본 그림, 오른쪽 20%는 옆면 색 견본이다(steakTexture와 같은 방식).
// 두께를 스테이크와 같게(DISH_H = STEAK_H) 맞춰 품·썰매·일꾼·손님 머리 위의 쌓기 배치를 하나도 안 고친다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAL } from './palette.js';
import { STEAK_H } from './items.js';
import { quiet } from '../fx.js';

export const DISH_H = STEAK_H;
const W = 256;
const TOP = 0.8; // 텍스처 가로에서 윗면 그림이 차지하는 몫
const SPAN = 0.84; // 윗면 그림이 덮는 월드 폭(x·z 모두 ±0.42, 스테이크 지름과 같다)
const NCOL = 3; // 옆면 견본 칸 수(부품마다 칸을 골라 옆면 색이 서로 번지지 않게)
const HALF = DISH_H / 2;

const hex = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sm = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 칸마다 흔들리는 값(0~1): 국물 건더기 자리를 고르게 흩뿌린다
const hash = (i, j, s) => {
  const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

// ───────────── 기하 준비: 삼각형마다 위/옆을 갈라 uv를 붙인다 ─────────────
// 인덱스를 풀어 삼각형 단위로 고른다: 둥근 모서리에서 한 삼각형이 윗면 그림과 견본 사이를 가로질러 번지지 않게.
// col: 옆면 견본 칸 번호, 또는 (법선, 무게중심) → 칸 번호
const _n = new THREE.Vector3();
const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
function prep(geo, col = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const pos = g.attributes.position;
  const nrm = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 3) {
    _n.set(0, 0, 0);
    _p.set(0, 0, 0);
    for (let j = i; j < i + 3; j++) {
      _n.add(_t.fromBufferAttribute(nrm, j));
      _p.add(_t.fromBufferAttribute(pos, j));
    }
    _n.normalize();
    _p.multiplyScalar(1 / 3);
    const top = _n.y > 0.55;
    const c = typeof col === 'function' ? col(_n, _p) : col;
    const u = TOP + ((c + 0.5) * (1 - TOP)) / NCOL;
    for (let j = i; j < i + 3; j++) {
      if (top) {
        uv[j * 2] = clamp((pos.getX(j) / SPAN + 0.5) * TOP, 0.002, TOP - 0.004);
        uv[j * 2 + 1] = clamp(0.5 - pos.getZ(j) / SPAN, 0.002, 0.998);
      } else {
        uv[j * 2] = u;
        uv[j * 2 + 1] = clamp((pos.getY(j) + HALF) / DISH_H, 0.01, 0.99);
      }
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function finish(parts) {
  const geo = mergeGeometries(parts, false);
  if (!geo) throw new Error('요리 기하 합치기 실패: 속성 구성이 다름');
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}

// 위에서 본 그림(fnTop(x, z))과 옆면 견본(fnSide(칸, y))을 픽셀마다 칠한다
function paint(fnTop, fnSide) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = W;
  const g = c.getContext('2d');
  const img = g.createImageData(W, W);
  const topW = W * TOP;
  const colW = (W - topW) / NCOL;
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      let cc;
      if (px < topW) {
        const x = ((px + 0.5) / topW - 0.5) * SPAN;
        const z = ((py + 0.5) / W - 0.5) * SPAN;
        cc = fnTop(x, z);
      } else {
        const col = Math.min(NCOL - 1, Math.floor((px - topW) / colW));
        cc = fnSide(col, HALF - ((py + 0.5) / W) * DISH_H);
      }
      const i = (py * W + px) * 4;
      img.data[i] = cc[0];
      img.data[i + 1] = cc[1];
      img.data[i + 2] = cc[2];
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ───────────── 강화한 요리의 겉모습 ─────────────
// 보통 요리(황금 아님) 한 종류의 모양 표시: up(강화 Lv.1: 그 요리의 '특별' 색), sauce(양념 비법: 구이·덮밥에 양념 줄),
// rim(강화 Lv.3: 접시·도마·사발 테와 옆 띠가 금빛 '금테'), leaf(강화 Lv.5: 살 위에 금박 두어 장).
// 같은 종류의 요리는 다 같은 텍스처를 쓰니 한 장만 바꾼다
const STYLE = {};
export const dishStyle = (kind) => STYLE[kind] || (STYLE[kind] = { up: false, sauce: false, rim: false, leaf: false });
const GOLD = { rim: hex('#f2c14e'), hi: hex('#fff1b0'), dark: hex('#b8862a') };
// 금빛 한 점(c 위에 k만큼): 비스듬한 결로 밝고 어둡게 일렁인다(폰 화면에서 '금'으로 읽히게)
const gilt = (c, k, x, z) => (k > 0 ? mix(c, mix(GOLD.rim, GOLD.hi, 0.5 + 0.5 * Math.sin((x * 0.8 + z) * 70)), k) : c);
// 금박 한 장: (cx, cz) 둘레 r의 들쭉날쭉한 조각
function leafAt(c, x, z, cx, cz, r, seed) {
  const a = Math.atan2(z - cz, x - cx);
  const rr = r * (0.78 + 0.22 * Math.sin(a * 3 + seed) + 0.12 * Math.sin(a * 7 + seed * 2.3));
  const d = Math.hypot(x - cx, z - cz);
  if (d > rr) return c;
  return mix(GOLD.dark, GOLD.hi, 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((x - z) * 140 + seed)) * sm(rr, rr * 0.4, d));
}
// 네모 접시(w × d) 가장자리까지의 거리
const rectInset = (x, z, w, d) => Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z));
// 종류마다 위 그림·옆 견본에 덧칠한다(st가 없거나 다 꺼져 있으면 그대로)
function dress(kind, top, side, st) {
  if (!st || !(st.sauce || st.rim || st.leaf)) return [top, side];
  const D = DRESS[kind];
  if (!D) return [top, side];
  return [(x, z) => D.top(top(x, z), x, z, st), (col, y) => D.side(side(col, y), col, y, st)];
}
const DRESS = {
  gui: {
    top(c, x, z, st) {
      const dm = Math.hypot(x - MEAT.x, z - MEAT.z) - MEAT.r;
      if (dm < -0.02) {
        // 양념 비법: 살을 가로지르는 진한 양념 두 줄(물결)
        if (st.sauce) {
          const w = z - MEAT.z - 0.045 * Math.sin((x - MEAT.x) * 26);
          for (const off of [-0.075, 0.07]) {
            const d = Math.abs(w - off);
            if (d < 0.016) c = mix(c, mix(SAUCE.dark, SAUCE.hi, sm(0.016, 0.0, d) * 0.55), sm(0.016, 0.008, d) * 0.95);
          }
        }
        if (st.leaf) {
          c = leafAt(c, x, z, MEAT.x + 0.07, MEAT.z - 0.08, 0.055, 1.3);
          c = leafAt(c, x, z, MEAT.x - 0.11, MEAT.z + 0.08, 0.034, 4.1);
        }
        return c;
      }
      if (st.rim && dm > 0.004) {
        const inset = rectInset(x, z, PLANK.w, PLANK.d);
        if (inset > 0) c = gilt(c, sm(0.05, 0.032, inset) * 0.95, x, z);
      }
      return c;
    },
    side(c, col, y, st) {
      if (st.rim && col === 0) c = gilt(c, sm(PLANK_TOP - 0.03, PLANK_TOP - 0.012, y) * 0.95, y, 0);
      return c;
    },
  },
  jeon: {
    top(c, x, z, st) {
      const r = Math.hypot(x, z);
      if (st.rim && r > BOWL.inner - 0.004 && r < BOWL.r) return gilt(c, 0.9, x, z);
      if (r > BOWL.inner) return c;
      if (st.sauce && r < 0.29) {
        // 양념 비법: 간장 소스 위에 진한 양념 한 줄 더(살 위를 지나는 물결)
        const d = Math.abs(z - SLICE.z - 0.085 - Math.sin(x * 14 + 1) * 0.045);
        if (d < 0.016) c = mix(c, mix(SAUCE.dark, SAUCE.hi, sm(0.016, 0.0, d) * 0.5), sm(0.016, 0.008, d) * 0.95);
      }
      if (st.leaf) {
        c = leafAt(c, x, z, -0.06, -0.01, 0.045, 2.2);
        c = leafAt(c, x, z, 0.09, 0.05, 0.03, 5.4);
      }
      return c;
    },
    side(c, col, y, st) {
      // 사발 바깥: 테 밑 흰 띠 자리와 테 둘레가 금빛
      if (st.rim && col === 0) c = gilt(c, Math.max(Math.exp(-(((y - 0.04) / 0.008) ** 2)), Math.exp(-(((y - BOWL.rimY) / 0.01) ** 2))) * 0.95, y, 0);
      return c;
    },
  },
  sushi: {
    top(c, x, z, st) {
      if (st.leaf) {
        c = leafAt(c, x, z, SU_XS[1], SU_Z - 0.01, 0.03, 0.7);
        c = leafAt(c, x, z, SU_XS[2] + 0.01, SU_Z + 0.012, 0.024, 3.3);
      }
      if (st.rim) c = gilt(c, sm(0.042, 0.026, rectInset(x, z, SU_PLATE.w, SU_PLATE.d)) * 0.95, x, z);
      return c;
    },
    side(c, col, y, st) {
      if (st.rim && col === 0) c = gilt(c, sm(SU_TOP - 0.028, SU_TOP - 0.012, y) * 0.95, y, 0);
      return c;
    },
  },
  otoro: {
    top(c, x, z, st) {
      if (st.leaf) {
        c = leafAt(c, x, z, 0.0, -0.06, 0.04, 1.9);
        c = leafAt(c, x, z, 0.19, 0.02, 0.026, 4.8);
      }
      if (st.rim) c = gilt(c, sm(0.045, 0.028, rectInset(x, z, OT_PLATE.w, OT_PLATE.d)) * 0.95, x, z);
      return c;
    },
    side(c, col, y, st) {
      if (st.rim && col === 0) c = gilt(c, sm(OT_TOP - 0.028, OT_TOP - 0.012, y) * 0.95, y, 0);
      return c;
    },
  },
};
const SAUCE = { dark: hex('#4a1208'), hi: hex('#c8572e') };

// ───────────── 참치 구이 ─────────────
// 밝은 도마(0.84 × 0.58) 왼쪽에 둥근 살, 오른쪽에 레몬 한 조각. 스테이크(말굽 원판)와 실루엣부터 다르다:
// 네모난 판 위에 작은 원이 얹힌 모양이고, 윗면에는 석쇠 자국 세 줄이 대각으로 지난다.
const PLANK = { w: 0.84, d: 0.58, h: 0.068 };
const PLANK_TOP = -HALF + PLANK.h; // -0.032
const MEAT = { x: -0.1, z: 0.0, r: 0.27 };
const LEMON = { x: 0.27, z: 0.035, yaw: 0.45, r: 0.062, len: 0.15 };

function guiGeometry() {
  const plank = new RoundedBoxGeometry(PLANK.w, PLANK.h, PLANK.d, 1, 0.024);
  plank.translate(0, -HALF + PLANK.h / 2, 0);
  // 둥근 살: 위가 살짝 볼록하고 옆은 곧다. 둘레를 조금 울퉁불퉁하게(통살을 썬 모양)
  const prof = [
    [MEAT.r, PLANK_TOP - 0.004],
    [MEAT.r + 0.004, 0.03],
    [MEAT.r - 0.006, 0.066],
    [MEAT.r - 0.03, 0.086],
    [MEAT.r - 0.1, 0.096],
    [0, 0.1],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const meat = new THREE.LatheGeometry(prof, 18);
  const pos = meat.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + Math.sin(a * 3 + 0.7) * 0.025 + Math.sin(a * 5 + 2.1) * 0.012;
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
  }
  meat.computeVertexNormals();
  meat.translate(MEAT.x, 0, MEAT.z);
  // 레몬 반달: 반원기둥을 눕혀 자른 면을 도마에 댄다(자른 면은 안 보여서 만들지 않는다)
  const lemon = new THREE.CylinderGeometry(LEMON.r, LEMON.r, LEMON.len, 7, 1, false, 0, Math.PI);
  lemon.rotateX(Math.PI / 2);
  lemon.rotateZ(Math.PI / 2);
  lemon.scale(1, 0.85, 1);
  lemon.rotateY(LEMON.yaw);
  lemon.translate(LEMON.x, PLANK_TOP - 0.002, LEMON.z);
  return finish([prep(plank, 0), prep(meat, 1), prep(lemon, 2)]);
}

const GUI_COLORS = {
  plank: PAL.guiPlank,
  grain: PAL.guiPlankGrain,
  side: PAL.guiPlankSide,
  sear: PAL.guiSear,
  searLight: PAL.guiSearLight,
  mark: PAL.guiMark,
  rare: PAL.guiRare,
  herb: PAL.guiHerb,
  lemon: PAL.guiLemon,
  pith: '#fbf3d0',
};
// 황금 구이: 판까지 꿀빛 금색이라 쌓여 있어도 한눈에 황금으로 읽힌다(모양은 같다)
const GUI_GOLD = {
  plank: '#f0c468',
  grain: '#d39a3c',
  side: '#c4862f',
  sear: '#f2a92c',
  searLight: '#ffd76a',
  mark: '#a8561a',
  rare: '#ffe39a',
  herb: '#e8d070',
  lemon: '#fff2a8',
  pith: '#fffbe6',
};

// 강화 패드 '구이 강화' Lv.1부터: 붉은 양념을 발라 구운 겉(윤기 반점도 더 밝게)
const GUI_GLAZE = { ...GUI_COLORS, sear: '#7a2614', searLight: '#c4502a', mark: '#3a1208', herb: '#3f9a3a' };

// glaze: 양념 바른 구이(강화 패드, upgradeDish)
function guiTexture(gold, glaze = false, st = null) {
  const C = Object.fromEntries(Object.entries(gold ? GUI_GOLD : glaze ? GUI_GLAZE : GUI_COLORS).map(([k, v]) => [k, hex(v)]));
  const ca = Math.cos(LEMON.yaw);
  const sa = Math.sin(LEMON.yaw);
  const top = (x, z) => {
    // 도마: 가로 나뭇결 + 가장자리를 따라 도는 즙 홈 + 고기 둘레의 그늘
    const grain = 0.5 + 0.5 * Math.sin(z * 92 + Math.sin(x * 6.5) * 1.6 + Math.sin(x * 23) * 0.25);
    let c = mix(C.plank, C.grain, sm(0.55, 1.0, grain) * 0.45);
    const ex = PLANK.w / 2 - 0.05 - Math.abs(x);
    const ez = PLANK.d / 2 - 0.05 - Math.abs(z);
    const inset = Math.min(ex, ez);
    c = mix(c, C.side, Math.exp(-((inset / 0.008) ** 2)) * 0.55);
    // 판 가장자리(둥근 모서리)는 살짝 밝게
    c = mix(c, [255, 244, 228], sm(0.03, -0.01, Math.min(ex, ez) + 0.03) * 0.25);
    const dm = Math.hypot(x - MEAT.x, z - MEAT.z) - MEAT.r;
    if (dm > 0) {
      c = mix(c, C.side, sm(0.07, 0.0, dm) * 0.5);
      // 레몬 옆 풀잎 두 장
      for (const [lx, lz, ang] of [[0.2, -0.17, 0.6], [0.31, -0.13, -0.5]]) {
        const u = (x - lx) * Math.cos(ang) + (z - lz) * Math.sin(ang);
        const v = -(x - lx) * Math.sin(ang) + (z - lz) * Math.cos(ang);
        const leaf = (u / 0.05) ** 2 + (v / 0.022) ** 2;
        // 잎맥(가운데 줄)만 조금 밝게
        if (leaf < 1) c = mix(C.herb, [255, 255, 255], sm(0.006, 0.0, Math.abs(v)) * 0.25);
      }
      // 레몬 윗면(껍질): 노랗고 가운데 줄이 밝다
      const lu = (x - LEMON.x) * ca - (z - LEMON.z) * sa;
      const lv = (x - LEMON.x) * sa + (z - LEMON.z) * ca;
      if (Math.abs(lu) < LEMON.r * 1.05 && Math.abs(lv) < LEMON.len / 2 + 0.01) {
        c = mix(C.lemon, C.pith, sm(0.7, 0.0, Math.abs(lu) / LEMON.r) * 0.35);
      }
      return c;
    }
    // 둥근 살 윗면: 가운데는 윤기 나는 밝은 갈색, 가장자리로 갈수록 바싹 탄 겉
    const rr = (dm + MEAT.r) / MEAT.r;
    c = mix(C.searLight, C.sear, sm(0.25, 0.95, rr));
    c = mix(c, C.mark, sm(0.86, 1.0, rr) * 0.35);
    // 가장자리 띠에 깨 몇 알(참치 겉구이 표시: 소고기 패티처럼 보이지 않게)
    {
      const a = Math.atan2(z - MEAT.z, x - MEAT.x);
      const k = Math.floor((a + Math.PI) / (Math.PI / 11));
      const ac = -Math.PI + (k + 0.5) * (Math.PI / 11);
      const rc = (0.74 + hash(k, 3, 5) * 0.12) * MEAT.r;
      const sx = MEAT.x + Math.cos(ac) * rc - x;
      const sz = MEAT.z + Math.sin(ac) * rc - z;
      const sd = Math.hypot(sx * 1.4, sz * 1.4 * (1 + hash(k, 1, 2)));
      if (hash(k, 4, 4) < 0.75) c = mix(c, C.pith, sm(0.016, 0.009, sd) * 0.9);
    }
    // 석쇠 자국 세 줄(대각): 굵고 진하게 그어야 폰 화면 거리에서도 보인다
    const lx = x - MEAT.x;
    const lz = z - MEAT.z;
    const s = lx * 0.62 + lz * 0.78;
    for (const off of [-0.12, 0, 0.12]) {
      const d = Math.abs(s - off);
      c = mix(c, C.mark, sm(0.03, 0.017, d) * 0.92 * (1 - sm(0.86, 0.98, rr)));
    }
    // 양념 윤기: 위쪽(북서)에 밝은 반점
    const gl = Math.hypot(lx + 0.08, lz + 0.09);
    c = mix(c, [255, 236, 200], sm(glaze ? 0.12 : 0.09, 0.0, gl) * (glaze ? 0.6 : 0.35));
    return c;
  };
  const side = (col, y) => {
    if (col === 0) {
      // 도마 옆: 아래로 갈수록 어둡다
      return mix(C.side, C.plank, sm(-HALF, PLANK_TOP, y) * 0.55);
    }
    if (col === 1) {
      // 살 옆: 위아래는 구운 겉, 가운데는 덜 익은 분홍 띠(참치 타다키처럼)
      const crustTop = sm(0.05, 0.072, y);
      const crustBot = sm(-0.012, -0.03, y);
      let c = mix(C.rare, mix(C.rare, [255, 255, 255], 0.18), sm(-0.01, 0.045, y));
      c = mix(c, C.sear, Math.max(crustTop, crustBot));
      return mix(c, C.mark, sm(0.075, 0.1, y) * 0.4);
    }
    // 레몬 옆과 끝면: 노란 껍질, 위쪽은 흰 속껍질
    return mix(C.lemon, C.pith, sm(0.0, 0.03, y - PLANK_TOP) * 0.5);
  };
  return paint(...dress('gui', top, side, st));
}

// ───────────── 참치 덮밥(저장·통계에 쓰는 내부 종류 이름은 jeon이다) ─────────────
// 남색 사발(지름 0.74)에 흰 밥을 담고, 겉을 구운 참치 네 점을 부채꼴로 얹은 뒤 간장 소스와 파·깨를 뿌린다.
// 위에서 보면 남색 테 + 흰 밥 + 갈색 테를 두른 분홍 살 넷: 나무 판의 구이·주황 원판의 스테이크·나무 접시의 꼬치와 색부터 다르다.
// 맨 위(살 윗면)가 DISH_H/2를 넘지 않게 담는다: 쌓으면 윗그릇 바닥에 닿는다.
// 굽을 밥 둘레에 가깝게 두어, 45°로 내려다봐도 윗사발 굽이 아랫사발의 밥을 가려 유약 무늬 한 줄만 보인다.
const BOWL = { r: 0.37, inner: 0.338, foot: 0.33, rimY: 0.074 };
const RICE = { y0: 0.05, top: 0.064 };
// 살 네 점: 가운데 줄을 따라 0.1 간격, 대각선(-0.5라디안)으로 눕혀 서로 조금씩 겹친다(뒤의 것이 0.002씩 위). 살 윗면은 0.098 안
const SLICE = { w: 0.11, d: 0.25, h: 0.026, yaw: -0.5, xs: [-0.15, -0.05, 0.05, 0.15], z: 0.015 };
const riceH = (r) => RICE.y0 + (RICE.top - RICE.y0) * Math.max(0, 1 - (r / BOWL.inner) ** 2);

function donGeometry() {
  const prof = [
    [0, -HALF],
    [BOWL.foot, -HALF],
    [BOWL.foot + 0.01, -HALF + 0.012],
    [0.352, -0.04],
    [0.364, 0.02],
    [BOWL.r, BOWL.rimY - 0.006],
    [BOWL.r - 0.008, BOWL.rimY],
    [BOWL.inner, BOWL.rimY - 0.01],
    [BOWL.inner - 0.004, RICE.y0],
    [0, RICE.y0 - 0.004],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(prof, 22);
  // 밥: 테 안쪽에 낮은 돔
  const dome = [];
  for (let i = 0; i <= 6; i++) {
    const r = BOWL.inner * (1 - i / 6);
    dome.push(new THREE.Vector2(r, riceH(r)));
  }
  const rice = new THREE.LatheGeometry(dome, 22);
  const parts = [prep(body, 0), prep(rice, 1)];
  SLICE.xs.forEach((x, i) => {
    const s = new RoundedBoxGeometry(SLICE.w, SLICE.h, SLICE.d, 1, 0.011);
    // 돔을 따라 바깥쪽 살은 조금 기운다
    s.rotateZ(-x * 0.4);
    s.rotateY(SLICE.yaw);
    s.translate(x, riceH(Math.hypot(x, SLICE.z)) + SLICE.h / 2 + 0.002 + i * 0.002, SLICE.z);
    parts.push(prep(s, 2));
  });
  return finish(parts);
}

const DON_COLORS = {
  glaze: '#2c4f8a',
  glazeLight: '#5c86c4',
  glazeDark: '#1b3157',
  clay: '#caa27c',
  rice: '#faf6ee',
  riceShade: '#e2dccf',
  sear: '#8f4320',
  searLight: '#c9693a',
  rare: '#cf4f4f',
  rareLight: '#f08a86',
  mark: '#4a1f10',
  sauce: '#5b2a12',
  sauceLight: '#a5582c',
  scallion: '#5fb24a',
  sesame: '#f3e3b5',
};
// 황금 덮밥: 놋쇠 사발, 금빛으로 구운 살
const DON_GOLD = {
  glaze: '#c48a2a',
  glazeLight: '#ffe08a',
  glazeDark: '#8a5a14',
  clay: '#d9b06a',
  rice: '#fff6d8',
  riceShade: '#f1dfa8',
  sear: '#b8661c',
  searLight: '#f0a040',
  rare: '#ffc070',
  rareLight: '#ffe0a0',
  mark: '#7a3e0c',
  sauce: '#9a5410',
  sauceLight: '#e0a040',
  scallion: '#e8d070',
  sesame: '#fff6cc',
};

// 강화 패드 '덮밥 강화' Lv.1부터: 붉은 옻칠 사발에 파를 듬뿍(남색 사발과 한눈에 다르다)
const DON_SPECIAL = { ...DON_COLORS, glaze: '#a32c25', glazeLight: '#e06a52', glazeDark: '#661712' };

// special: 강화한 덮밥(강화 패드, upgradeDish)
function donTexture(gold, special = false, st = null) {
  const C = Object.fromEntries(Object.entries(gold ? DON_GOLD : special ? DON_SPECIAL : DON_COLORS).map(([k, v]) => [k, hex(v)]));
  // 기하는 살을 rotateY(yaw)로 돌린다: 그림은 역회전으로 살 안 좌표를 구해 살 무늬를 맞춘다
  const cy = Math.cos(SLICE.yaw);
  const sy = Math.sin(SLICE.yaw);
  // (x, z)가 i번째 살 위면 살 안 좌표(lx: 폭, lz: 길이), 아니면 null. 뒤의 살이 위에 있다
  const onSlice = (x, z) => {
    for (let i = SLICE.xs.length - 1; i >= 0; i--) {
      const dx = x - SLICE.xs[i];
      const dz = z - SLICE.z;
      const lx = dx * cy - dz * sy;
      const lz = dx * sy + dz * cy;
      if (Math.abs(lx) <= SLICE.w / 2 && Math.abs(lz) <= SLICE.d / 2) return { lx, lz, i };
    }
    return null;
  };
  const top = (x, z) => {
    const r = Math.hypot(x, z);
    if (r > BOWL.inner) {
      // 사발 테: 남색 유약, 북서쪽에 반짝임
      let c = mix(C.glaze, C.glazeLight, Math.exp(-(((r - 0.356) / 0.008) ** 2)) * 0.6);
      c = mix(c, C.glazeLight, sm(0.22, 0, Math.hypot(x + 0.22, z + 0.24)) * 0.35);
      return mix(c, C.glazeDark, sm(0.37, 0.4, r) * 0.6);
    }
    // 간장 소스: 살 위를 지나는 물결 한 줄
    const sz = SLICE.z - 0.01 + Math.sin(x * 17) * 0.05;
    const ds = Math.abs(z - sz);
    const sauce = r < 0.27 && ds < 0.012;
    const sl = onSlice(x, z);
    let c;
    if (sl) {
      // 살(참치 타다키): 가운데 붉은 속살이 길게 비치고, 가장자리 0.02는 바싹 구운 갈색. 석쇠 자국은 옅게 두 줄
      const edge = Math.min(SLICE.w / 2 - Math.abs(sl.lx), SLICE.d / 2 - Math.abs(sl.lz));
      c = mix(C.rare, C.rareLight, sm(0.032, 0.0, Math.abs(sl.lx)) * 0.45);
      c = mix(c, C.sear, sm(0.024, 0.01, edge));
      c = mix(c, C.searLight, sm(0.01, 0.0, edge) * 0.35);
      for (const m of [-0.05, 0.05]) c = mix(c, C.mark, sm(0.012, 0.004, Math.abs(sl.lz - m)) * 0.35 * sm(0.006, 0.02, edge));
      // 앞 살이 뒤 살에 드리운 그늘(살 아래쪽 가장자리)
      if (sl.i > 0 && sl.lx < -SLICE.w / 2 + 0.012) c = mix(c, C.mark, 0.22);
    } else {
      // 밥: 흰 바탕에 낱알 결(낮은 대비의 물결 둘을 겹친 고운 결), 테 가까이는 그늘
      const grain = 0.5 + 0.25 * Math.sin(x * 210 + Math.sin(z * 170) * 2.2) + 0.25 * Math.sin(z * 190 + Math.sin(x * 150) * 2.0);
      c = mix(C.rice, C.riceShade, sm(0.55, 1.0, grain) * 0.45);
      c = mix(c, C.riceShade, sm(0.24, BOWL.inner, r) * 0.55);
      // 살 둘레의 그늘(빛이 북서쪽에서 온다)
      if (onSlice(x - 0.012, z - 0.012)) c = mix(c, C.riceShade, 0.55);
    }
    if (sauce) c = mix(C.sauce, C.sauceLight, sm(0.012, 0.0, ds) * 0.35 * (0.5 + 0.5 * Math.sin(x * 40)));
    // 파(초록 고리)와 깨(크림색 점): 칸마다 하나씩, 소스 위에도
    const ci = Math.floor((x + 1) / 0.05);
    const cj = Math.floor((z + 1) / 0.05);
    const hh = hash(ci, cj, gold ? 12 : 11);
    const bx = (ci + 0.3 + hash(ci, cj, 13) * 0.4) * 0.05 - 1;
    const bz = (cj + 0.3 + hash(ci, cj, 14) * 0.4) * 0.05 - 1;
    const d = Math.hypot(x - bx, z - bz);
    if (r < 0.31 && hh < (special ? 0.36 : 0.22)) c = mix(c, C.scallion, sm(0.0045, 0.0015, Math.abs(d - 0.009)));
    else if (r < 0.31 && hh > 0.8) c = mix(c, C.sesame, sm(0.006, 0.003, d));
    return c;
  };
  const side = (col, y) => {
    if (col === 1) return mix(C.riceShade, C.rice, sm(RICE.y0 - 0.01, RICE.top, y));
    if (col === 2) return mix(C.sear, C.searLight, sm(-0.01, 0.012, y - RICE.top) * 0.6);
    // 사발 바깥: 굽은 유약 없는 흙빛, 몸은 남색 유약, 테 아래 흰 띠 한 줄(쌓으면 띠가 층마다 한 줄씩 보인다)
    let c = mix(C.clay, C.glazeDark, sm(-HALF + 0.014, -HALF + 0.026, y));
    c = mix(c, C.glaze, sm(-0.07, 0.0, y));
    c = mix(c, [246, 241, 230], Math.exp(-(((y - 0.04) / 0.006) ** 2)) * 0.85);
    return mix(c, C.glazeLight, Math.exp(-(((y - BOWL.rimY) / 0.008) ** 2)) * 0.5);
  };
  return paint(...dress('jeon', top, side, st));
}

// ───────────── 참치 꼬치(꼬치 판매대) ─────────────
// 좁은 나무 접시(0.84 × 0.48) 위에 꼬치 셋. 꼬치마다 겉을 구운 참치 네 토막이 꽂혀 있다.
// 위에서 보면 밝은 접시 위에 진한 갈색 토막이 세 줄로 늘어선 모양이라, 주황 원판(스테이크)·둥근 살 하나(구이)와 실루엣부터 다르다
const SK_PLATE = { w: 0.84, d: 0.48, h: 0.055 };
const SK_TOP = -HALF + SK_PLATE.h;
const SK_ROWS = [-0.138, 0, 0.138];
const SK_XS = [-0.255, -0.085, 0.085, 0.255];
const SK_CUBE = { w: 0.13, d: 0.106, h: 0.092 };
// 토막마다 살짝 다른 기울기(위에서 본 그림이 토막 자리를 넉넉히 덮어 모서리가 접시 색으로 비지 않게 작게만)
const skYaw = (r, i) => (hash(r, i, 3) - 0.5) * 0.12;

function skewerGeometry() {
  const plate = new RoundedBoxGeometry(SK_PLATE.w, SK_PLATE.h, SK_PLATE.d, 1, 0.02);
  plate.translate(0, -HALF + SK_PLATE.h / 2, 0);
  const parts = [prep(plate, 0)];
  SK_ROWS.forEach((z, r) => {
    // 꼬치 막대: 접시 위에 눕힌 가는 원기둥(양끝이 토막 밖으로 나온다)
    const stick = new THREE.CylinderGeometry(0.012, 0.012, 0.78, 5);
    stick.rotateZ(Math.PI / 2);
    stick.translate(0, SK_TOP + SK_CUBE.h * 0.45, z);
    parts.push(prep(stick, 2));
    SK_XS.forEach((x, i) => {
      const c = new RoundedBoxGeometry(SK_CUBE.w, SK_CUBE.h, SK_CUBE.d, 1, 0.024);
      c.rotateY(skYaw(r, i));
      c.translate(x, SK_TOP + SK_CUBE.h / 2 - 0.002, z);
      parts.push(prep(c, 1));
    });
  });
  return finish(parts);
}

const SKEWER_COLORS = {
  plate: '#ecd0a2',
  grain: '#d2a473',
  side: '#b98552',
  sear: '#b9582a',
  searLight: '#e98d4c',
  mark: '#4d2214',
  rare: '#ea8378',
  glaze: '#ffd9a0',
  stick: '#ead7ae',
  sesame: '#fbf3d0',
};
// 황금 꼬치: 꿀빛 양념을 바른 금색 토막(판은 그대로라 쌓여 있어도 꼬치로 읽힌다)
const SKEWER_GOLD = {
  plate: '#f2cf86',
  grain: '#d9a14a',
  side: '#c4862f',
  sear: '#e39a22',
  searLight: '#ffd261',
  mark: '#8a4a12',
  rare: '#ffe39a',
  glaze: '#fff3c0',
  stick: '#fbe7b0',
  sesame: '#fffbe6',
};

// 양념 꼬치(2단계): 붉은 양념을 발라 윤이 나는 토막. 해금하면 보통 꼬치 재질의 그림만 바꾼다(glazeSkewers)
const SKEWER_SAUCE = { ...SKEWER_COLORS, sear: '#8f2f18', searLight: '#d0502c', mark: '#3c120a', rare: '#c84a33', glaze: '#ffb08a' };

function skewerTexture(gold, sauce = false) {
  const C = Object.fromEntries(Object.entries(gold ? SKEWER_GOLD : sauce ? SKEWER_SAUCE : SKEWER_COLORS).map(([k, v]) => [k, hex(v)]));
  const top = (x, z) => {
    // 토막: 둘레는 바싹 구운 겉, 가운데는 밝은 갈색. 석쇠 자국 두 줄과 양념 윤기, 깨 몇 알
    for (let r = 0; r < SK_ROWS.length; r++) {
      for (let i = 0; i < SK_XS.length; i++) {
        const a = skYaw(r, i);
        const ux = (x - SK_XS[i]) * Math.cos(a) - (z - SK_ROWS[r]) * Math.sin(a);
        const uz = (x - SK_XS[i]) * Math.sin(a) + (z - SK_ROWS[r]) * Math.cos(a);
        const ex = SK_CUBE.w / 2 + 0.012 - Math.abs(ux);
        const ez = SK_CUBE.d / 2 + 0.012 - Math.abs(uz);
        if (ex < 0 || ez < 0) continue;
        const edge = Math.min(ex / (SK_CUBE.w / 2), ez / (SK_CUBE.d / 2));
        let c = mix(C.sear, C.searLight, sm(0.05, 0.6, edge));
        for (const off of [-0.03, 0.025]) c = mix(c, C.mark, sm(0.013, 0.006, Math.abs(ux - off + uz * 0.35)) * 0.85 * sm(0.0, 0.25, edge));
        c = mix(c, C.glaze, sm(0.03, 0.0, Math.hypot(ux + 0.025, uz + 0.02)) * 0.45);
        if (hash(r, i, 8) < 0.7) c = mix(c, C.sesame, sm(0.009, 0.004, Math.hypot(ux - 0.03 + hash(r, i, 1) * 0.02, uz - 0.02)) * 0.9);
        return c;
      }
    }
    // 막대(토막 사이와 양끝)
    for (const zr of SK_ROWS) {
      if (Math.abs(z - zr) < 0.015 && Math.abs(x) < 0.39) return mix(C.stick, [255, 255, 255], sm(0.015, 0.0, Math.abs(z - zr)) * 0.2);
    }
    // 접시: 가로 나뭇결 + 테두리 홈 + 토막 그늘
    const grain = 0.5 + 0.5 * Math.sin(z * 86 + Math.sin(x * 7) * 1.5);
    let c = mix(C.plate, C.grain, sm(0.55, 1.0, grain) * 0.4);
    const inset = Math.min(SK_PLATE.w / 2 - 0.045 - Math.abs(x), SK_PLATE.d / 2 - 0.045 - Math.abs(z));
    c = mix(c, C.side, Math.exp(-((inset / 0.008) ** 2)) * 0.5);
    let shade = 0;
    for (const zr of SK_ROWS) shade = Math.max(shade, sm(0.09, 0.05, Math.abs(z - zr)) * sm(0.36, 0.3, Math.abs(x)));
    return mix(c, C.side, shade * 0.28);
  };
  const side = (col, y) => {
    if (col === 0) return mix(C.side, C.plate, sm(-HALF, SK_TOP, y) * 0.55);
    if (col === 1) {
      // 토막 옆: 위아래는 구운 겉, 가운데는 덜 익은 분홍 띠(참치 꼬치를 반쯤 익힌 모양)
      const yy = y - SK_TOP;
      const crust = Math.max(sm(0.06, 0.085, yy), sm(0.02, 0.0, yy));
      return mix(mix(C.rare, C.searLight, 0.25), C.sear, crust);
    }
    return C.stick;
  };
  return paint(top, side);
}

// ───────────── 참치 초밥(초밥 바) ─────────────
// 검은 칠 접시(0.84 × 0.5) 위에 쥔 밥 넷과 빨간 참치 살 넷, 오른쪽 앞에 생강과 와사비.
// 위에서 보면 검은 판 위에 빨강·흰 줄무늬 살 네 점이라, 꼬치(밝은 판에 갈색 토막)·구이(둥근 살)와 실루엣부터 다르다
const SU_PLATE = { w: 0.84, d: 0.5, h: 0.05 };
const SU_TOP = -HALF + SU_PLATE.h;
const SU_XS = [-0.27, -0.09, 0.09, 0.27];
const SU_Z = -0.035;
const SU_RICE = { w: 0.145, h: 0.07, d: 0.092 };
const SU_FISH = { w: 0.172, h: 0.03, d: 0.118 };
const suTilt = (i) => (i % 2 ? 1 : -1) * 0.05;

function sushiGeometry() {
  const plate = new RoundedBoxGeometry(SU_PLATE.w, SU_PLATE.h, SU_PLATE.d, 1, 0.02);
  plate.translate(0, -HALF + SU_PLATE.h / 2, 0);
  const parts = [prep(plate, 0)];
  SU_XS.forEach((x, i) => {
    const rice = new RoundedBoxGeometry(SU_RICE.w, SU_RICE.h, SU_RICE.d, 2, 0.032);
    rice.translate(x, SU_TOP + SU_RICE.h / 2, SU_Z);
    parts.push(prep(rice, 1));
    const fish = new RoundedBoxGeometry(SU_FISH.w, SU_FISH.h, SU_FISH.d, 2, 0.013);
    fish.rotateY(suTilt(i));
    fish.translate(x, SU_TOP + SU_RICE.h + SU_FISH.h / 2 - 0.008, SU_Z);
    parts.push(prep(fish, 2));
  });
  // 생강: 접시 오른쪽 앞 모서리
  const ginger = new RoundedBoxGeometry(0.1, 0.026, 0.064, 1, 0.012);
  ginger.translate(0.29, SU_TOP + 0.013, 0.168);
  parts.push(prep(ginger, 2));
  return finish(parts);
}

const SUSHI_COLORS = {
  plate: '#2a2125',
  gloss: '#5b4a52',
  rim: '#b8353d',
  fish: '#d8364a',
  fishDeep: '#a51f35',
  fat: '#ffd3d6',
  shine: '#fff1f1',
  rice: '#fbf8f1',
  riceShade: '#e2dac9',
  ginger: '#f7b3b9',
  wasabi: '#86c24f',
};
// 황금 초밥: 금박 접시 위의 대뱃살(분홍빛 살에 금가루)
const SUSHI_GOLD = {
  plate: '#c9971f',
  gloss: '#ffe28a',
  rim: '#fff3c0',
  fish: '#f2a3a5',
  fishDeep: '#e07d86',
  fat: '#fff6e0',
  shine: '#ffffff',
  rice: '#fffbea',
  riceShade: '#ecdcae',
  ginger: '#ffd27a',
  wasabi: '#b6d86a',
};

// 강화 패드 '초밥 강화' Lv.1부터: 검은 칠 접시의 안쪽 테가 금빛
const SUSHI_SPECIAL = { ...SUSHI_COLORS, rim: '#f6c344', gloss: '#7a6470' };

// special: 강화한 초밥(강화 패드, upgradeDish)
function sushiTexture(gold, special = false, st = null) {
  const C = Object.fromEntries(Object.entries(gold ? SUSHI_GOLD : special ? SUSHI_SPECIAL : SUSHI_COLORS).map(([k, v]) => [k, hex(v)]));
  const top = (x, z) => {
    // 살: 비스듬한 지방 줄무늬 셋과 윤기 한 점
    for (let i = 0; i < SU_XS.length; i++) {
      const a = suTilt(i);
      const ux = (x - SU_XS[i]) * Math.cos(a) - (z - SU_Z) * Math.sin(a);
      const uz = (x - SU_XS[i]) * Math.sin(a) + (z - SU_Z) * Math.cos(a);
      const ex = SU_FISH.w / 2 + 0.008 - Math.abs(ux);
      const ez = SU_FISH.d / 2 + 0.008 - Math.abs(uz);
      if (ex < 0 || ez < 0) continue;
      const edge = Math.min(ex / (SU_FISH.w / 2), ez / (SU_FISH.d / 2));
      let c = mix(C.fishDeep, C.fish, sm(0.0, 0.35, edge));
      const band = Math.abs(((ux * 1.0 + uz * 0.8) / 0.045) % 1);
      c = mix(c, C.fat, sm(0.42, 0.5, band) * sm(0.58, 0.5, band) * 0.75);
      c = mix(c, C.shine, sm(0.03, 0.0, Math.hypot(ux + 0.035, uz + 0.02)) * 0.55);
      if (gold && hash(i, Math.floor((ux + 0.1) * 60), Math.floor((uz + 0.1) * 60)) > 0.93) c = mix(c, [255, 214, 90], 0.8);
      return c;
    }
    // 생강·와사비(접시 오른쪽 앞)
    if (Math.abs(x - 0.29) < 0.052 && Math.abs(z - 0.168) < 0.034) return mix(C.ginger, [255, 255, 255], sm(0.006, 0.0, Math.abs(((x - 0.29) / 0.02) % 1)) * 0.25);
    if (Math.hypot(x - 0.19, z - 0.17) < 0.028) return mix(C.wasabi, [255, 255, 255], sm(0.028, 0.0, Math.hypot(x - 0.183, z - 0.164)) * 0.25);
    // 접시: 검은 칠과 붉은 안쪽 테, 비스듬한 윤기 한 줄기
    const inset = Math.min(SU_PLATE.w / 2 - 0.04 - Math.abs(x), SU_PLATE.d / 2 - 0.04 - Math.abs(z));
    let c = mix(C.plate, C.rim, Math.exp(-((inset / 0.007) ** 2)) * 0.9);
    c = mix(c, C.gloss, sm(0.05, 0.0, Math.abs(x * 0.6 + z - 0.1)) * 0.35);
    let shade = 0;
    for (const sx of SU_XS) shade = Math.max(shade, sm(0.11, 0.07, Math.abs(x - sx)) * sm(0.09, 0.06, Math.abs(z - SU_Z)));
    return mix(c, [0, 0, 0], shade * 0.25);
  };
  const side = (col, y) => {
    if (col === 0) return mix(C.plate, C.gloss, sm(-HALF, SU_TOP, y) * 0.4);
    if (col === 1) return mix(C.riceShade, C.rice, sm(SU_TOP, SU_TOP + SU_RICE.h, y));
    return mix(C.fishDeep, C.fish, 0.5);
  };
  return paint(...dress('sushi', top, side, st));
}

// ───────────── 3단계: 정어리 상자 ─────────────
// 얕은 나무 상자(0.84 × 0.5, 벽 높이 0.15)에 얼음을 깔고 정어리 셋을 옆으로 눕힌다(머리가 +x). 품·상자·일꾼 탑에 스테이크처럼 쌓인다.
// 항구 상자(뚜껑 덮인 송판 상자에 파란 딱지)와 달리 위가 열려 은빛 생선이 보인다
const SD_BOX = { w: 0.84, d: 0.5, h: 0.15, wall: 0.045, floor: 0.035 };
const SD_ZS = [-0.13, 0.0, 0.13];
const SD_FISH = { w: 0.66, h: 0.05, d: 0.11 };

function sardineGeometry() {
  const B = SD_BOX;
  const base = new RoundedBoxGeometry(B.w, B.floor, B.d, 1, 0.012);
  base.translate(0, -HALF + B.floor / 2, 0);
  const parts = [prep(base, 0)];
  const wy = -HALF + B.h / 2;
  for (const [w, d, x, z] of [
    [B.w, B.wall, 0, -B.d / 2 + B.wall / 2],
    [B.w, B.wall, 0, B.d / 2 - B.wall / 2],
    [B.wall, B.d - 2 * B.wall, -B.w / 2 + B.wall / 2, 0],
    [B.wall, B.d - 2 * B.wall, B.w / 2 - B.wall / 2, 0],
  ]) {
    const wall = new RoundedBoxGeometry(w, B.h, d, 1, 0.012);
    wall.translate(x, wy, z);
    parts.push(prep(wall, 0));
  }
  SD_ZS.forEach((z, i) => {
    const f = new RoundedBoxGeometry(SD_FISH.w, SD_FISH.h, SD_FISH.d, 2, 0.022);
    f.rotateY((i - 1) * 0.04);
    f.translate(0.01, -HALF + B.floor + SD_FISH.h / 2, z);
    parts.push(prep(f, 1));
  });
  return finish(parts);
}

function sardineTexture() {
  const C = {
    wood: hex('#d8b07a'), woodDark: hex('#a77a4c'), ice: hex('#e4f4fb'), iceShade: hex('#b9dcec'),
    back: hex('#2d5a78'), mid: hex('#6fa3c2'), belly: hex('#eef5f9'), spot: hex('#1d2f3f'), eye: hex('#ffffff'), pupil: hex('#141c24'), fin: hex('#4b7896'),
  };
  const B = SD_BOX;
  const top = (x, z) => {
    // 벽 윗면(나무)
    if (Math.abs(x) > B.w / 2 - B.wall || Math.abs(z) > B.d / 2 - B.wall) return mix(C.woodDark, C.wood, sm(0, 0.02, Math.min(B.w / 2 - Math.abs(x), B.d / 2 - Math.abs(z))));
    for (let i = 0; i < SD_ZS.length; i++) {
      const u = x - 0.01;
      const v0 = z - SD_ZS[i];
      // 몸 반폭: 꼬리(-x) 쪽으로 가늘어지고 머리(+x)는 둥글다
      const t = (u + 0.31) / 0.62;
      const half = 0.05 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t)) * 0.92 + 0.12)));
      // 꼬리지느러미(V)
      if (u < -0.27 && u > -0.34 && Math.abs(v0) < (-0.27 - u) * 0.9 + 0.008) return mix(C.fin, C.back, 0.3);
      if (t < 0 || t > 1 || Math.abs(v0) > half) continue;
      const v = v0 / Math.max(half, 1e-3);
      // 등(-z 쪽)은 짙은 청록, 배(+z 쪽)는 은빛
      let c = mix(C.back, C.mid, sm(-0.9, -0.1, v));
      c = mix(c, C.belly, sm(-0.05, 0.6, v));
      // 옆줄 점무늬(정어리의 검은 점)
      const k = Math.floor((u + 0.31) / 0.07);
      const sx = -0.31 + (k + 0.5) * 0.07;
      if (k >= 1 && k <= 6 && Math.hypot(u - sx, v0 + 0.006) < 0.011) c = mix(c, C.spot, 0.85);
      // 눈
      const ed = Math.hypot(u - 0.25, v0 + 0.008);
      if (ed < 0.016) c = ed < 0.009 ? C.pupil : C.eye;
      // 아가미 선
      if (Math.abs(u - 0.2 + v0 * 0.4) < 0.004 && Math.abs(v) < 0.8) c = mix(c, C.back, 0.5);
      return c;
    }
    // 얼음 깔개
    const n = hash(Math.floor(x * 40), Math.floor(z * 40), 3);
    return mix(C.iceShade, C.ice, 0.55 + n * 0.45);
  };
  const side = (col, y) => (col === 1 ? mix(C.mid, C.belly, sm(-HALF, -HALF + 0.1, y)) : mix(C.woodDark, C.wood, sm(-HALF, -HALF + B.h, y) * 0.6 + 0.2));
  return paint(top, side);
}

// ───────────── 3단계: 대뱃살(오토로) 접시 ─────────────
// 짙은 남색 칠 접시(금테)에 시소 잎을 깔고 마블링 가득한 대뱃살 세 점을 부채꼴로. 황금 대뱃살은 금박 접시
const OT_PLATE = { w: 0.84, d: 0.56, h: 0.05 };
const OT_TOP = -HALF + OT_PLATE.h;
const OT_SLICES = [
  { x: -0.2, z: 0.0, a: 0.32 },
  { x: 0.0, z: -0.03, a: 0.0 },
  { x: 0.2, z: 0.0, a: -0.32 },
];
const OT_SLICE = { w: 0.19, h: 0.065, d: 0.3 };

function otoroGeometry() {
  const plate = new RoundedBoxGeometry(OT_PLATE.w, OT_PLATE.h, OT_PLATE.d, 1, 0.022);
  plate.translate(0, -HALF + OT_PLATE.h / 2, 0);
  const parts = [prep(plate, 0)];
  const leaf = new RoundedBoxGeometry(0.62, 0.012, 0.34, 1, 0.005);
  leaf.translate(0, OT_TOP + 0.006, -0.01);
  parts.push(prep(leaf, 2));
  for (const s of OT_SLICES) {
    const f = new RoundedBoxGeometry(OT_SLICE.w, OT_SLICE.h, OT_SLICE.d, 2, 0.024);
    f.rotateY(s.a);
    f.translate(s.x, OT_TOP + 0.012 + OT_SLICE.h / 2, s.z);
    parts.push(prep(f, 1));
  }
  return finish(parts);
}

const OTORO_COLORS = { plate: '#1f2440', gloss: '#4a5280', rim: '#e0b23c', fish: '#f08a94', fishDeep: '#d4606f', fat: '#fff0ee', leaf: '#4f9a3c', leafVein: '#8fd06a', gold: '#ffd25a' };
const OTORO_GOLD = { plate: '#c9971f', gloss: '#ffe28a', rim: '#fff3c0', fish: '#f7b0b4', fishDeep: '#e98a93', fat: '#fffaf0', leaf: '#7fb24a', leafVein: '#d6f09a', gold: '#fff2a6' };
// 강화 패드 '대뱃살 강화' Lv.1부터: 접시 테가 두 겹 금빛
const OTORO_SPECIAL = { ...OTORO_COLORS, plate: '#2b1f40', gloss: '#6a5290' };

function otoroTexture(gold, special = false, st = null) {
  const C = Object.fromEntries(Object.entries(gold ? OTORO_GOLD : special ? OTORO_SPECIAL : OTORO_COLORS).map(([k, v]) => [k, hex(v)]));
  const top = (x, z) => {
    for (let i = OT_SLICES.length - 1; i >= 0; i--) {
      const s = OT_SLICES[i];
      const ux = (x - s.x) * Math.cos(s.a) - (z - s.z) * Math.sin(s.a);
      const uz = (x - s.x) * Math.sin(s.a) + (z - s.z) * Math.cos(s.a);
      const ex = OT_SLICE.w / 2 + 0.006 - Math.abs(ux);
      const ez = OT_SLICE.d / 2 + 0.006 - Math.abs(uz);
      if (ex < 0 || ez < 0) continue;
      const edge = Math.min(ex / (OT_SLICE.w / 2), ez / (OT_SLICE.d / 2));
      let c = mix(C.fishDeep, C.fish, sm(0.0, 0.3, edge));
      // 마블링: 촘촘한 흰 지방 줄(대뱃살)
      const band = Math.abs(((uz * 1.0 + ux * 0.35) / 0.03) % 1);
      c = mix(c, C.fat, sm(0.36, 0.5, band) * sm(0.64, 0.5, band) * 0.85);
      c = mix(c, [255, 255, 255], sm(0.025, 0.0, Math.hypot(ux + 0.04, uz + 0.07)) * 0.5);
      if (gold && hash(i, Math.floor((ux + 0.2) * 70), Math.floor((uz + 0.2) * 70)) > 0.92) c = mix(c, C.gold, 0.85);
      return c;
    }
    // 시소 잎(살 밑으로 삐져나온 초록 잎 끝)
    if (Math.abs(x) < 0.31 && Math.abs(z + 0.01) < 0.17 * Math.sqrt(Math.max(0, 1 - (x / 0.31) ** 2))) {
      return mix(C.leaf, C.leafVein, sm(0.006, 0.0, Math.abs(z + 0.01)) * 0.6 + sm(0.004, 0.0, Math.abs(((x / 0.06) % 1) - 0.5) * 0.06) * 0.3);
    }
    // 와사비·금박(접시 오른쪽 앞)
    if (Math.hypot(x - 0.31, z - 0.19) < 0.03) return mix(hex('#86c24f'), [255, 255, 255], sm(0.03, 0.0, Math.hypot(x - 0.303, z - 0.184)) * 0.25);
    if (Math.abs(x + 0.31) < 0.025 && Math.abs(z - 0.19) < 0.025) return C.gold;
    // 접시: 짙은 칠과 금테, 비스듬한 윤기
    const inset = Math.min(OT_PLATE.w / 2 - 0.035 - Math.abs(x), OT_PLATE.d / 2 - 0.035 - Math.abs(z));
    let c = mix(C.plate, C.rim, Math.exp(-((inset / 0.008) ** 2)) * 0.95);
    if (special) c = mix(c, C.rim, Math.exp(-(((inset - 0.03) / 0.006) ** 2)) * 0.8);
    c = mix(c, C.gloss, sm(0.05, 0.0, Math.abs(x * 0.5 + z - 0.12)) * 0.35);
    return c;
  };
  const side = (col, y) => {
    if (col === 0) return mix(C.plate, C.gloss, sm(-HALF, OT_TOP, y) * 0.4);
    if (col === 1) return mix(C.fishDeep, C.fish, sm(OT_TOP, OT_TOP + OT_SLICE.h, y));
    return C.leaf;
  };
  return paint(...dress('otoro', top, side, st));
}

let DISH_ASSETS = null;
// 구이·덮밥(jeon)·꼬치·초밥의 { geo, mat, goldMat }. 황금은 같은 기하에 금빛 텍스처를 쓰는 별도 층으로 그린다(gsteak과 같은 방식)
export function dishAssets() {
  if (DISH_ASSETS) return DISH_ASSETS;
  const gold = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.15, emissive: '#5a3a00', emissiveIntensity: 0.25 });
  DISH_ASSETS = {
    gui: {
      geo: guiGeometry(),
      mat: new THREE.MeshStandardMaterial({ map: plainTexture('gui'), roughness: 0.55, metalness: 0 }),
      goldMat: gold(guiTexture(true)),
    },
    jeon: {
      geo: donGeometry(),
      mat: new THREE.MeshStandardMaterial({ map: plainTexture('jeon'), roughness: 0.38, metalness: 0.05 }),
      goldMat: gold(donTexture(true)),
    },
    skewer: {
      geo: skewerGeometry(),
      mat: new THREE.MeshStandardMaterial({ map: plainTexture('skewer'), roughness: 0.5, metalness: 0 }),
      goldMat: gold(skewerTexture(true)),
    },
    sushi: {
      geo: sushiGeometry(),
      mat: new THREE.MeshStandardMaterial({ map: plainTexture('sushi'), roughness: 0.35, metalness: 0.05 }),
      goldMat: gold(sushiTexture(true)),
    },
  };
  return DISH_ASSETS;
}

let DISH3_ASSETS = null;
// 3단계의 대뱃살 접시와 정어리 상자는 quiet 안에서 짓는다: uuid가 쓰는 Math.random 순서를 지켜 같은 씨앗의 판이 그대로이게.
// 지은 뒤에는 dishAssets()에서도 보인다
export function dishAssets3() {
  if (DISH3_ASSETS) return DISH3_ASSETS;
  const base = dishAssets();
  DISH3_ASSETS = quiet(() => {
    const gold = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.15, emissive: '#5a3a00', emissiveIntensity: 0.25 });
    return {
      otoro: {
        geo: otoroGeometry(),
        mat: new THREE.MeshStandardMaterial({ map: plainTexture('otoro'), roughness: 0.32, metalness: 0.05 }),
        goldMat: gold(otoroTexture(true)),
      },
      sardine: {
        geo: sardineGeometry(),
        mat: new THREE.MeshStandardMaterial({ map: sardineTexture(), roughness: 0.4, metalness: 0.1 }),
      },
    };
  });
  Object.assign(base, DISH3_ASSETS);
  return DISH3_ASSETS;
}

// 보통 요리 한 종류의 텍스처(지금 모양 표시 dishStyle로). 황금 요리는 바뀌지 않는다
const PLAIN = {
  gui: (st) => guiTexture(false, st.up, st),
  jeon: (st) => donTexture(false, st.up, st),
  sushi: (st) => sushiTexture(false, st.up, st),
  skewer: (st) => skewerTexture(false, st.up),
  otoro: (st) => otoroTexture(false, st.up, st),
};
function plainTexture(kind) {
  return PLAIN[kind](dishStyle(kind));
}
// 이미 지은 요리 재질, 없으면 null(지을 때 dishStyle을 읽는다). 여기서 짓지 않는다: 짓는 때가 바뀌면 uuid 난수 차례가 밀린다
function builtDish(kind) {
  return (DISH_ASSETS && DISH_ASSETS[kind]) || (DISH3_ASSETS && DISH3_ASSETS[kind]) || null;
}
function swapMap(D, map) {
  const old = D.mat.map;
  D.mat.map = map;
  D.mat.needsUpdate = true;
  if (old) old.dispose();
}
// 강화 Lv.1(또는 양념 꼬치)이 되거나 그 판을 불러오면 보통 요리의 그림을 한 번 바꾼다.
// 같은 씨앗의 판이 그대로이게 부르는 쪽의 난수로 짓는다(금테·금박·양념은 styleDish가 quiet 안에서 짓는다)
export function upgradeDish(kind) {
  const make = PLAIN[kind];
  const D = make ? dishAssets()[kind] || dishAssets3()[kind] : null;
  if (!D || D.upgraded) return;
  D.upgraded = true;
  dishStyle(kind).up = true;
  swapMap(D, plainTexture(kind));
}

// 모양 표시를 바꾼다(patch: { sauce, rim, leaf } 가운데 바뀐 것). 그림만이라 텍스처는 quiet 안에서 짓는다. 바뀐 게 있으면 true
export function styleDish(kind, patch) {
  if (!PLAIN[kind]) return false;
  const st = dishStyle(kind);
  let changed = false;
  for (const [k, v] of Object.entries(patch)) {
    if (k === 'up' || !(k in st) || st[k] === !!v) continue;
    st[k] = !!v;
    changed = true;
  }
  const D = builtDish(kind);
  if (changed && D) quiet(() => swapMap(D, plainTexture(kind)));
  return changed;
}

// 양념 꼬치를 사면(또는 산 판을 불러오면) 보통 꼬치의 그림을 양념 바른 것으로 바꾼다. 한 번만
export function glazeSkewers() {
  upgradeDish('skewer');
}
