// 치비 생존자: 둥근 머리, 퀼팅 파카, 털 칼라, 니트 모자, 벙어리장갑, 부츠.
// 부위(part)마다 관절을 정점 셰이더에서 돌려서, 몇 명이든 인스턴스 하나로 걷고 들고 응원한다.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PAL, H } from './palette.js';
import { paint, merge, lathe, smoothProfile, fluff, sphere, capsule, torus, at } from './geo.js';
import { sendPrefix, inView, boundsOf } from '../fx.js';

export const PART = { body: 0, head: 1, armL: 2, armR: 3, legL: 4, legR: 5, foreL: 6, foreR: 7 };
// blink: 눈꺼풀이 감기는 것(눈·눈 반짝임), smile: 환호할 때 크게 벌어지는 입
export const SLOT = { fixed: 0, coat: 1, hat: 2, pants: 3, skin: 4, blink: 5, smile: 6 };

// 관절 위치(모델 공간: 발바닥 0, 모자 꼭대기 ≈ 0.94, 방울 끝 ≈ 1.02)
// 비율: 머리(모자 포함)가 키의 1/3, 어깨 너비가 머리의 1.7배, 코트 아래로 다리와 부츠가 보인다.
const SHOULDER_X = 0.165;
const SHOULDER_Y = 0.6;
const UPPER = 0.155; // 위팔(어깨 → 팔꿈치)
const FORE = 0.125; // 아래팔(팔꿈치 → 손목)
const HIP_X = 0.074;
// 3단계 대관식 왕관(kingdom.js)이 몸이 기우는 축(HIP_Y)과 머리가 끄덕이는 축(NECK_Y)으로 쓴다
export const HIP_Y = 0.3;
export const NECK_Y = 0.655;
const HEAD_Y = 0.778;
const HEAD_R = 0.132;
const EYE_Y = HEAD_Y - 0.002;
const MOUTH_Y = HEAD_Y - 0.05;
// 자세 셰이더와 게임 쪽 받침 위치가 같이 쓰는 값
const HOLD_UPPER = 0.5; // 품에 안을 때 위팔을 앞으로 내미는 각
const HOLD_BEND = 0.36; // 그때 팔꿈치 굽힘
const sm = THREE.MathUtils.smoothstep;

const ribs = (count, depth) => (p) => {
  const a = Math.atan2(p.x, p.z);
  return 1 - depth + depth * (0.5 + 0.5 * Math.cos(a * count));
};

// 요리사 뒤집개를 쉬는 자세에서 팔 축보다 끝을 뒤로 기울이는 각. 칼질 자세(어깨 −1.3, 팔꿈치 0.55)에서
// 도구 각이 −1.3 − 0.55 + 0.35 = −1.5가 되어 날이 앞으로 판판하게 눕는다(석쇠 위를 누르고 들어 올리는 꼴)
const TOOL_TILT = 0.35;
const LOBES = 8; // 요리사 모자 꼭대기의 주름 덩이 수

// 돌려 깎은 기하는 첫 열과 끝 열이 같은 자리의 다른 정점이라, 법선을 다시 구하면 이음매에 금이 간다.
// 두 열의 법선을 평균하고 꼭짓점(반지름 0)은 위를 보게 맞춘다
function weldLathe(geo, segs, points) {
  const n = geo.attributes.normal;
  const last = segs * points;
  for (let j = 0; j < points; j++) {
    const x = n.getX(j) + n.getX(last + j);
    const y = n.getY(j) + n.getY(last + j);
    const z = n.getZ(j) + n.getZ(last + j);
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(j, x / l, y / l, z / l);
    n.setXYZ(last + j, x / l, y / l, z / l);
  }
  for (let i = 0; i <= segs; i++) n.setXYZ(i * points + points - 1, 0, 1, 0);
  return geo;
}

// ───────────── 모델 ─────────────
// headDetail: 머리·모자 윤곽만 따로 촘촘하게(위에서 내려다보면 모자 테가 실루엣이라 각이 제일 눈에 띈다)
export function buildSurvivor(variant = 'beanie', detail = 1, headDetail = detail) {
  const S = (n) => Math.max(5, Math.round(n * detail));
  const SH = (n) => Math.max(5, Math.round(n * Math.max(detail, headDetail)));
  const lo = detail < 0.6;
  const parts = [];
  const add = (geo, opts) => parts.push(paint(geo, opts));
  const fur = PAL.fur;

  // ── 몸통: 밑단이 살짝 퍼지는 퍼퍼 파카. 가로 누빔 홈 세 줄 사이가 볼록하다 ──
  const grooves = [0.37, 0.465, 0.555];
  const base = smoothProfile(
    [
      [0.0, 0.245],
      [0.15, 0.247],
      [0.188, 0.262],
      [0.192, 0.3],
      [0.178, 0.4],
      [0.164, 0.5],
      [0.152, 0.57],
      [0.126, 0.63],
      [0.07, 0.666],
      [0.0, 0.674],
    ],
    S(48),
  );
  const groove = (y) => grooves.reduce((a, g) => a + Math.exp(-(((y - g) / 0.011) ** 2)), 0);
  const puff = (y) => 0.007 * Math.sin(((y - 0.275) / 0.0925) * Math.PI) ** 2 * sm(y, 0.275, 0.3) * (1 - sm(y, 0.6, 0.64));
  const torso = lathe(
    base.map(([r, y]) => [r + (puff(y) - groove(y) * 0.011) * Math.min(1, r / 0.1), y]),
    SH(20),
  );
  torso.scale(1, 1, 0.86);
  add(torso, {
    part: PART.body,
    slot: SLOT.coat,
    // 홈은 어둡게, 밑단과 칼라 밑은 그늘지게(구워 넣은 앰비언트 오클루전)
    shade: (p) => (1 - groove(p.y) * 0.2) * (0.8 + 0.2 * sm(p.y, 0.25, 0.4)) * (0.86 + 0.14 * (1 - sm(p.y, 0.6, 0.66))),
  });

  // 털 칼라: 어깨를 덮는 두툼한 고리
  const collar = torus(0.106, 0.058, S(10), SH(30));
  collar.scale(1, 0.8, 0.93);
  fluff(collar, 0.011, 6, 3);
  at(collar, 0, NECK_Y - 0.002, 0.004);
  add(collar, { part: PART.body, color: fur, shade: (p) => 0.82 + 0.18 * sm(p.y, NECK_Y - 0.05, NECK_Y + 0.03) });

  if (variant === 'player') {
    // 허리띠 + 버클 + 멜빵 + 등짐(덮개·잠금쇠·침낭) + 밑단 털
    const belt = lathe(
      [
        [0.181, 0.35],
        [0.189, 0.355],
        [0.187, 0.39],
        [0.178, 0.395],
      ],
      S(26),
    );
    belt.scale(1, 1, 0.86);
    add(belt, { part: PART.body, color: PAL.strap });
    const buckle = new RoundedBoxGeometry(0.05, 0.042, 0.018, 1, 0.007);
    add(at(buckle, 0, 0.372, 0.158), { part: PART.body, color: '#e3c26a' });
    for (const s of [-1, 1]) {
      const front = new RoundedBoxGeometry(0.036, 0.25, 0.016, 1, 0.007);
      front.rotateX(-0.12);
      front.rotateZ(s * 0.1);
      add(at(front, s * 0.08, 0.51, 0.136), { part: PART.body, color: PAL.strap });
      const back = new RoundedBoxGeometry(0.036, 0.2, 0.016, 1, 0.007);
      back.rotateX(0.12);
      back.rotateZ(-s * 0.1);
      add(at(back, s * 0.08, 0.535, -0.132), { part: PART.body, color: PAL.strap });
    }
    const pack = new RoundedBoxGeometry(0.21, 0.2, 0.1, 2, 0.04);
    add(at(pack, 0, 0.475, -0.178), { part: PART.body, color: '#8f5f47', shade: (p) => 0.82 + 0.18 * sm(p.y, 0.38, 0.56) });
    const flap = new RoundedBoxGeometry(0.2, 0.075, 0.108, 1, 0.028);
    add(at(flap, 0, 0.551, -0.18), { part: PART.body, color: '#a8755a' });
    const clasp = new RoundedBoxGeometry(0.032, 0.036, 0.012, 1, 0.005);
    add(at(clasp, 0, 0.513, -0.232), { part: PART.body, color: '#e3c26a' });
    const roll = capsule(0.038, 0.17, 4, S(10));
    roll.rotateZ(Math.PI / 2);
    add(at(roll, 0, 0.612, -0.168), { part: PART.body, color: '#c9584c', shade: (p) => 0.84 + 0.16 * sm(p.y, 0.58, 0.645) });
    const hem = torus(0.184, 0.031, S(8), SH(30));
    hem.scale(1, 1, 0.86);
    fluff(hem, 0.008, 7, 5);
    add(at(hem, 0, 0.262, 0), { part: PART.body, color: fur, shade: (p) => 0.84 + 0.16 * sm(p.y, 0.24, 0.285) });
  }

  if (variant === 'cook') {
    // 앞치마: 몸통 앞쪽만 감싸는 조각(치마 + 가슴받이 + 허리끈). 누빔 홈 위로 판판하게 걸치게
    // 몸통 기본 윤곽에 부풂 최대치(0.007)와 여유를 더한다. 몸통처럼 z를 0.86배
    const rAt = (y) => {
      for (let i = 1; i < base.length; i++) {
        if (base[i][1] < y) continue;
        const [r0, y0] = base[i - 1];
        const [r1, y1] = base[i];
        return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1);
      }
      return 0;
    };
    const sheet = (ys, half, lift) => {
      const g = lathe(
        ys.map((y) => [rAt(y) + lift, y]),
        S(12),
        -half,
        half * 2,
      );
      g.scale(1, 1, 0.86);
      return g;
    };
    const apron = PAL.cookApron;
    // 밑단 쪽이 조금 어둡다(무릎 그늘)
    add(sheet([0.272, 0.3, 0.34, 0.38, 0.42, 0.446], 0.86, 0.013), { part: PART.body, color: apron, shade: (p) => 0.86 + 0.14 * sm(p.y, 0.27, 0.36) });
    add(sheet([0.43, 0.47, 0.51, 0.55, 0.578], 0.5, 0.012), { part: PART.body, color: apron, shade: (p) => 0.92 + 0.08 * sm(p.y, 0.45, 0.56) });
    const tie = lathe(
      [
        [rAt(0.424) + 0.013, 0.424],
        [rAt(0.43) + 0.02, 0.43],
        [rAt(0.448) + 0.02, 0.448],
        [rAt(0.454) + 0.013, 0.454],
      ],
      S(28),
    );
    tie.scale(1, 1, 0.86);
    add(tie, { part: PART.body, color: apron, shade: () => 0.8 });
  }

  // ── 머리 ──
  const head = sphere(HEAD_R, SH(26), S(20));
  head.scale(1.03, 0.98, 0.97);
  at(head, 0, HEAD_Y, 0);
  add(head, {
    part: PART.head,
    slot: SLOT.skin,
    // 턱 밑은 칼라 그늘, 이마는 모자 그늘
    shade: (p) => (0.8 + 0.2 * sm(p.y, HEAD_Y - 0.125, HEAD_Y - 0.03)) * (0.9 + 0.1 * (1 - sm(p.y, HEAD_Y + 0.005, HEAD_Y + 0.05))),
  });
  // 얼굴: 크고 까만 눈과 반짝임 둘, 볼, 코, 웃는 입. 화면에서 머리가 스무 픽셀 남짓이라 눈이 크게 읽혀야 표정이 산다
  const fz = HEAD_R * 0.97;
  for (const s of [-1, 1]) {
    const eye = sphere(1, S(12), S(9));
    eye.scale(0.0255, 0.0355, 0.0115);
    eye.rotateY(s * 0.4);
    add(at(eye, s * 0.051, EYE_Y, fz * 0.905), { part: PART.head, slot: SLOT.blink, color: PAL.eye });
    const hl = sphere(0.0098, lo ? 4 : 7, lo ? 3 : 5);
    add(at(hl, s * 0.049 + 0.009, EYE_Y + 0.0135, fz * 0.905 + 0.0095), { part: PART.head, slot: SLOT.blink, color: '#ffffff' });
    if (!lo) {
      const low = sphere(0.0048, 5, 4);
      add(at(low, s * 0.052 - 0.008, EYE_Y - 0.0145, fz * 0.905 + 0.0095), { part: PART.head, slot: SLOT.blink, color: '#d8e6ff' });
      const brow = capsule(0.0042, 0.021, 2, 5);
      brow.rotateZ(Math.PI / 2 + s * 0.16);
      brow.rotateY(s * 0.4);
      add(at(brow, s * 0.053, EYE_Y + 0.043, fz * 0.905 + 0.002), { part: PART.head, color: '#5b4136' });
    }
    const cheek = sphere(1, S(10), S(6));
    cheek.scale(0.026, 0.0165, 0.008);
    cheek.rotateY(s * 0.7);
    add(at(cheek, s * 0.086, HEAD_Y - 0.04, fz * 0.745), { part: PART.head, color: PAL.cheek });
  }
  const nose = sphere(0.0125, S(10), S(8));
  add(at(nose, 0, HEAD_Y - 0.026, fz + 0.003), { part: PART.head, slot: SLOT.skin, shade: () => 0.84 });
  const mouth = new THREE.TorusGeometry(0.0155, lo ? 0.0044 : 0.0036, lo ? 3 : 5, lo ? 5 : 12, Math.PI);
  mouth.rotateZ(Math.PI);
  add(at(mouth, 0, MOUTH_Y, fz * 0.925), { part: PART.head, slot: SLOT.smile, color: '#8a3b3e' });

  // 머리카락: 모자 밑으로 보이는 뒤통수와 옆머리(맨살이 드러나지 않게)
  const hair = new THREE.SphereGeometry(HEAD_R * 1.035, SH(22), S(10), Math.PI * 0.9, Math.PI * 1.2, Math.PI * 0.3, Math.PI * 0.4);
  hair.scale(1.03, 0.98, 0.97);
  add(at(hair, 0, HEAD_Y, -0.002), { part: PART.head, color: '#5b4136', shade: (p) => 0.8 + 0.2 * sm(p.y, HEAD_Y - 0.09, HEAD_Y + 0.03) });

  // ── 모자 ──
  const HAT_Y = HEAD_Y + 0.03;
  if (variant === 'earflap') {
    const dome = new THREE.SphereGeometry(0.145, SH(24), S(12), 0, Math.PI * 2, 0, Math.PI * 0.5);
    dome.scale(1, 0.9, 1);
    add(at(dome, 0, HAT_Y, -0.003), { part: PART.head, slot: SLOT.hat, shade: ribs(18, 0.1) });
    const brim = torus(0.142, 0.029, S(8), SH(26));
    fluff(brim, 0.006, 8, 7);
    add(at(brim, 0, HAT_Y + 0.008, -0.003), { part: PART.head, color: fur });
    for (const s of [-1, 1]) {
      const flapG = new RoundedBoxGeometry(0.046, 0.118, 0.098, 1, 0.02);
      add(at(flapG, s * 0.138, HEAD_Y - 0.03, -0.008), { part: PART.head, slot: SLOT.hat, shade: (p) => 0.88 + 0.12 * sm(p.y, HEAD_Y - 0.08, HEAD_Y + 0.02) });
      const tip = sphere(0.027, 8, 6);
      fluff(tip, 0.004, 12, 2 + s);
      add(at(tip, s * 0.141, HEAD_Y - 0.097, -0.006), { part: PART.head, color: fur });
    }
  } else if (variant === 'cook') {
    // 높은 요리사 모자: 머리띠 + 위로 부푼 주름 꼭대기. 그릴(≤ 1.2) 너머로 늘 보이는 높이다.
    // 이음매는 뒤통수 쪽(phiStart π)에 둔다
    const band = lathe(
      smoothProfile(
        [
          [0.133, HAT_Y - 0.026],
          [0.149, HAT_Y - 0.018],
          [0.152, HAT_Y + 0.002],
          [0.153, HAT_Y + 0.042],
          [0.151, HAT_Y + 0.07],
          [0.143, HAT_Y + 0.078],
        ],
        8,
      ),
      SH(28),
      Math.PI,
    );
    add(at(band, 0, 0, -0.003), { part: PART.head, slot: SLOT.hat, shade: (p) => 0.8 + 0.08 * sm(p.y, HAT_Y - 0.02, HAT_Y + 0.02) });
    const prof = smoothProfile(
      [
        [0.144, HAT_Y + 0.064],
        [0.152, HAT_Y + 0.085],
        [0.172, HAT_Y + 0.117],
        [0.188, HAT_Y + 0.157],
        [0.19, HAT_Y + 0.187],
        [0.18, HAT_Y + 0.222],
        [0.148, HAT_Y + 0.25],
        [0.084, HAT_Y + 0.265],
        [0.0, HAT_Y + 0.269],
      ],
      20,
    );
    const segs = LOBES * Math.max(3, Math.round(4 * Math.max(detail, headDetail)));
    const puff = lathe(prof, segs, Math.PI);
    // 주름: 가장자리를 덩이 수만큼 물결지게 민다(띠와 맞닿는 밑동과 꼭짓점은 그대로)
    const pp = puff.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i);
      const y = pp.getY(i);
      const z = pp.getZ(i);
      const w = sm(y, HAT_Y + 0.08, HAT_Y + 0.13) * (1 - sm(y, HAT_Y + 0.22, HAT_Y + 0.265));
      const k = 1 + 0.05 * w * Math.cos(Math.atan2(x, z) * LOBES);
      pp.setXYZ(i, x * k, y, z * k);
    }
    puff.computeVertexNormals();
    weldLathe(puff, segs, prof.length);
    // 띠 바로 위 밑동은 그늘지고, 덩이 사이 골은 어둡다
    const lobe = ribs(LOBES, 0.1);
    add(at(puff, 0, 0, -0.004), { part: PART.head, slot: SLOT.hat, shade: (p) => (0.8 + 0.2 * sm(p.y, HAT_Y + 0.08, HAT_Y + 0.17)) * lobe(p) });
  } else {
    // 니트 비니: 골지 돔 + 접은 밴드 + 방울
    const dome = new THREE.SphereGeometry(0.143, SH(26), S(12), 0, Math.PI * 2, 0, Math.PI * 0.5);
    dome.scale(1, 0.98, 1);
    add(at(dome, 0, HAT_Y, -0.003), { part: PART.head, slot: SLOT.hat, shade: ribs(22, 0.12) });
    const band = lathe(
      smoothProfile(
        [
          [0.133, HAT_Y - 0.022],
          [0.15, HAT_Y - 0.014],
          [0.155, HAT_Y + 0.01],
          [0.15, HAT_Y + 0.034],
          [0.138, HAT_Y + 0.042],
        ],
        8,
      ),
      SH(28),
    );
    add(at(band, 0, 0, -0.003), { part: PART.head, slot: SLOT.hat, shade: (p) => 0.86 * ribs(40, 0.14)(p) });
    const pom = sphere(0.048, S(14), S(10));
    fluff(pom, 0.009, 9, 11);
    const py = HAT_Y + 0.143 * 0.98 + 0.028;
    add(at(pom, 0, py, -0.006), { part: PART.head, color: fur, shade: (p) => 0.86 + 0.14 * sm(p.y, py - 0.04, py + 0.04) });
  }

  // ── 팔: 어깨 볼 + 위팔 / 아래팔 + 털 소맷부리 + 벙어리장갑 ──
  // 곧게 내린 자세로 깎는다(벌림·굽힘은 셰이더가 한다). 위팔과 아래팔의 둥근 끝이 팔꿈치에서 겹쳐 굽혀도 틈이 없다.
  for (const s of [-1, 1]) {
    const up = s > 0 ? PART.armL : PART.armR;
    const lw = s > 0 ? PART.foreL : PART.foreR;
    const sx = s * SHOULDER_X;
    const inner = (p) => 0.84 + 0.16 * sm(s * (p.x - sx), -0.05, 0.02);
    const ball = sphere(0.066, S(14), S(10));
    add(at(ball, sx, SHOULDER_Y - 0.002, 0), { part: up, slot: SLOT.coat, shade: inner });
    const upper = capsule(0.057, UPPER, S(5), S(10));
    add(at(upper, sx, SHOULDER_Y - UPPER / 2, 0), { part: up, slot: SLOT.coat, shade: inner });
    const fore = capsule(0.054, FORE, S(5), S(10));
    add(at(fore, sx, SHOULDER_Y - UPPER - FORE / 2, 0), { part: lw, slot: SLOT.coat, shade: inner });
    const wy = SHOULDER_Y - UPPER - FORE;
    const cuff = torus(0.05, 0.025, S(8), S(18));
    fluff(cuff, 0.005, 9, 4 + s);
    add(at(cuff, sx, wy + 0.004, 0), { part: lw, color: fur });
    const mitt = sphere(0.05, S(14), S(10));
    mitt.scale(0.94, 1.12, 0.9);
    add(at(mitt, sx, wy - 0.038, 0.003), { part: lw, slot: SLOT.hat, shade: (p) => 0.8 + 0.14 * sm(p.y, wy - 0.09, wy - 0.01) });
    if (!lo) {
      const thumb = sphere(0.021, 8, 6);
      add(at(thumb, sx - s * 0.028, wy - 0.026, 0.032), { part: lw, slot: SLOT.hat, shade: () => 0.84 });
    }
  }

  if (variant === 'cook') {
    // 뒤집개: 오른손 벙어리장갑 속에서 시작해 PART.foreR로 굽는다. 자세는 셰이더가 만들어서 손에 매달 뼈대가 없다.
    // 아래팔과 같이 돌아야 그림자·외곽선까지 손에 붙어 다닌다. 날은 쉬는 자세에서 앞을 보게 얇은 쪽을 z로 둔다
    const wy = SHOULDER_Y - UPPER - FORE;
    const grip = (g) => at(g.rotateX(TOOL_TILT), -SHOULDER_X, wy - 0.038, 0.003);
    const handle = capsule(0.013, 0.085, 3, S(8));
    add(grip(at(handle, 0, -0.045, 0)), { part: PART.foreR, color: PAL.woodDark, shade: (p) => 0.86 + 0.14 * sm(p.y, wy - 0.15, wy - 0.04) });
    const neck = capsule(0.0065, 0.03, 2, 6);
    add(grip(at(neck, 0, -0.113, 0)), { part: PART.foreR, color: PAL.steelDark });
    const blade = new RoundedBoxGeometry(0.07, 0.085, 0.012, 1, 0.005);
    add(grip(at(blade, 0, -0.166, 0)), { part: PART.foreR, color: PAL.steel, shade: (p, n) => 0.88 + 0.12 * Math.abs(n.z) });
  }

  // ── 다리: 바지 + 통통한 부츠(발목 통·앞코·밑창·털) ──
  for (const s of [-1, 1]) {
    const part = s > 0 ? PART.legL : PART.legR;
    const x = s * HIP_X;
    const leg = capsule(0.06, 0.17, S(5), S(10));
    add(at(leg, x, 0.2, 0), { part, slot: SLOT.pants, shade: (p) => 0.72 + 0.28 * (1 - sm(p.y, 0.16, 0.27)) });
    const shaft = capsule(0.066, 0.03, S(5), S(10));
    add(at(shaft, x, 0.088, 0.002), { part, color: PAL.boot });
    const toe = sphere(1, S(14), S(10));
    toe.scale(0.069, 0.052, 0.098);
    add(at(toe, x, 0.052, 0.04), { part, color: PAL.boot, shade: (p) => 0.78 + 0.22 * sm(p.y, 0.01, 0.085) });
    const sole = new RoundedBoxGeometry(0.118, 0.022, 0.198, 1, 0.01);
    add(at(sole, x, 0.012, 0.036), { part, color: PAL.bootSole });
    if (!lo) {
      const bootFur = torus(0.064, 0.021, S(6), S(16));
      fluff(bootFur, 0.004, 9, 9 + s);
      add(at(bootFur, x, 0.13, 0.0), { part, color: fur });
    }
  }

  const geo = merge(parts);
  geo.computeBoundingSphere();
  return geo;
}

// 품에 안았을 때 손이 놓이는 자리(모델 공간): 게임 쪽이 탑 받침 위치를 여기서 구한다
function holdHand() {
  const a = HOLD_UPPER;
  const b = HOLD_UPPER + HOLD_BEND;
  const hand = FORE + 0.04;
  return {
    y: SHOULDER_Y - UPPER * Math.cos(a) - hand * Math.cos(b),
    z: UPPER * Math.sin(a) + hand * Math.sin(b),
  };
}
// 머리 위로 들 때 짐 바닥이 놓이는 높이(모자 꼭대기 바로 위)
export const HEAD_TOP = HEAD_Y + 0.03 + 0.143 * 0.98 + 0.012;

// ───────────── 셰이더(자세) ─────────────
// 부위: 0 몸통 1 머리 2·3 위팔 4·5 다리 6·7 아래팔. 아래팔은 팔꿈치에서 한 번 굽힌 뒤 위팔과 함께 어깨에서 돈다.
const f3 = (n) => n.toFixed(3);
const POSE_PARS = /* glsl */ `
attribute float part;
attribute float slot;
attribute vec4 iAnim;   // x 걸음 위상, y 걸음 세기(0~2), z 들기(0~1 품에 안기, 1~2 머리 위로 번쩍), w 응원(0~1)
attribute vec4 iAnim2;  // x 시간, y 오른팔 덮어쓰기 각, z 덮어쓰기 세기, w 앞으로 기울기
attribute vec3 iCoat;
attribute vec3 iHat;
attribute vec3 iPants;
attribute vec3 iSkin;
mat3 rX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
mat3 poseR;
vec3 posePiv;
mat3 elbowR;
vec3 elbowPiv;
vec3 poseOff;
mat3 bodyR;
float isFore;
float upperBody;
void computePose() {
  float ph = iAnim.x;
  float walk = clamp(iAnim.y, 0.0, 1.0);
  float run = clamp(iAnim.y - 1.0, 0.0, 1.0);
  float lift = clamp(iAnim.z - 1.0, 0.0, 1.0);
  float carry = clamp(iAnim.z, 0.0, 1.0) * (1.0 - lift);
  float cheer = iAnim.w * (1.0 - lift);
  float t = iAnim2.x;
  float sw = sin(ph);
  poseR = mat3(1.0);
  posePiv = vec3(0.0);
  elbowR = mat3(1.0);
  elbowPiv = vec3(0.0);
  isFore = step(5.5, part);
  bool arm = (part > 1.5 && part < 3.5) || part > 5.5;
  upperBody = (part < 3.5 || part > 5.5) ? 1.0 : 0.0;
  if (arm) {
    float side = (part < 2.5 || (part > 5.5 && part < 6.5)) ? 1.0 : -1.0;
    posePiv = vec3(side * ${f3(SHOULDER_X)}, ${f3(SHOULDER_Y)}, 0.0);
    elbowPiv = vec3(side * ${f3(SHOULDER_X)}, ${f3(SHOULDER_Y - UPPER)}, 0.0);
    float swing = sw * side * (0.58 * walk + 0.3 * run);
    float hold = -${f3(HOLD_UPPER)} + sin(t * 2.6 + side) * 0.02 + sw * 0.03 * walk;
    float fx = mix(swing, hold, carry) * (1.0 - lift);
    // 머리 위로 번쩍: 두 팔을 곧게 올려 머리 위 짐을 받친다
    float raise = cheer * (2.3 + sin(t * 10.0 + side * 1.3) * 0.32) + lift * (2.8 + sin(t * 2.6 + side) * 0.02);
    float spread = (0.19 + 0.05 * walk) * (1.0 - lift) * (1.0 - 0.75 * carry);
    // 팔꿈치: 걸을 때 앞으로 나가는 팔이 더 굽고, 안을 때는 받치고, 환호할 때는 흔든다
    float bend = 0.14 + 0.2 * walk + 0.34 * (walk + run) * max(0.0, -sw * side);
    bend = mix(bend, ${f3(HOLD_BEND)} + sw * 0.03 * walk, carry);
    bend = mix(bend, 0.12, lift);
    bend += cheer * (0.42 + 0.3 * sin(t * 10.0 + side * 2.1));
    if (side < 0.0) {
      fx = mix(fx, iAnim2.y, iAnim2.z);
      bend = mix(bend, 0.55, iAnim2.z);
    }
    poseR = rZ(side * (raise + spread)) * rX(fx);
    elbowR = rX(-bend);
  } else if (part > 3.5) {
    float side = part < 4.5 ? 1.0 : -1.0;
    posePiv = vec3(side * ${f3(HIP_X)}, ${f3(HIP_Y)}, 0.0);
    poseR = rX(-sw * side * (0.6 * walk + 0.26 * run));
  } else if (part > 0.5) {
    posePiv = vec3(0.0, ${f3(NECK_Y)}, 0.0);
    poseR = rX(sin(t * 1.7) * 0.035 + cheer * sin(t * 10.0) * 0.07 - carry * 0.05 + lift * 0.06) * rZ(sin(t * 1.1) * 0.03) * rY(sw * 0.05 * walk);
  }
  float bob = abs(sw) * (0.026 * walk + 0.018 * run);
  float jump = cheer * max(0.0, sin(t * 10.0)) * 0.05;
  float breath = sin(t * 2.4) * 0.0035;
  poseOff = vec3(0.0, bob + jump + upperBody * breath, 0.0);
  float lean = iAnim2.w + 0.13 * run + 0.045 * walk - 0.04 * carry;
  // 걸을 때 상체가 좌우로 살짝 뒤뚱인다
  bodyR = upperBody > 0.5 ? rX(lean) * rZ(sw * 0.035 * walk) : mat3(1.0);
}
vec3 poseP(vec3 p) {
  // 눈 깜빡임(사람마다 시각이 달라 같이 감지 않는다), 환호할 때 활짝 벌어지는 입
  if (slot > 5.5) p.y = ${f3(MOUTH_Y)} + (p.y - ${f3(MOUTH_Y)}) * (1.0 + 1.1 * iAnim.w);
  else if (slot > 4.5) {
    float b = fract(iAnim2.x * 0.23);
    p.y = mix(p.y, ${f3(EYE_Y)} - 0.004 + (p.y - ${f3(EYE_Y)}) * 0.12, step(0.965, b) + step(0.9, b) * step(b, 0.93) * step(0.5, fract(iAnim2.x * 0.0575)));
  }
  if (isFore > 0.5) p = elbowR * (p - elbowPiv) + elbowPiv;
  p = poseR * (p - posePiv) + posePiv;
  p = bodyR * (p - vec3(0.0, ${f3(HIP_Y)}, 0.0)) + vec3(0.0, ${f3(HIP_Y)}, 0.0);
  p += poseOff;
  // 통통: 떠 있을 때 살짝 늘어나고 발이 닿을 때 눌린다. 품에 든 짐은 CPU가 정한 높이에 있으니 4% 안쪽만
  float q = 1.0 + 0.55 * poseOff.y - 0.03 * clamp(iAnim.y, 0.0, 1.0) * (1.0 - abs(sin(iAnim.x)));
  p.y *= q;
  p.xz *= inversesqrt(q);
  return p;
}
vec3 poseN(vec3 n) {
  if (isFore > 0.5) n = elbowR * n;
  return bodyR * (poseR * n);
}
vec3 slotTint() {
  if (slot < 0.5) return vec3(1.0);
  if (slot < 1.5) return iCoat;
  if (slot < 2.5) return iHat;
  if (slot < 3.5) return iPants;
  return slot < 4.5 ? iSkin : vec3(1.0);
}
`;

function injectPose(shader, { normals = true, color = true, outline = 0 } = {}) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${POSE_PARS}`);
  if (normals) {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      '#include <beginnormal_vertex>\ncomputePose();\nobjectNormal = poseN(objectNormal);',
    );
  }
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>\n${normals ? '' : 'computePose();'}\ntransformed = poseP(transformed${outline ? ` + normal * ${outline.toFixed(4)}` : ''});`,
  );
  if (color) {
    shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= slotTint();');
  }
}

let MATS = null;
function materials() {
  if (MATS) return MATS;
  const body = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  body.onBeforeCompile = (s) => injectPose(s);
  body.customProgramCacheKey = () => 'survivor-body';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (s) => injectPose(s, { normals: false, color: false });
  depth.customProgramCacheKey = () => 'survivor-depth';
  const line = new THREE.MeshBasicMaterial({ color: PAL.outline, side: THREE.BackSide });
  line.onBeforeCompile = (s) => injectPose(s, { normals: false, color: false, outline: 0.011 });
  line.customProgramCacheKey = () => 'survivor-outline';
  MATS = { body, depth, line };
  return MATS;
}

// ───────────── 묶음 렌더러 ─────────────
// 같은 생김새(변형)끼리 InstancedMesh 하나로 그린다. 배우(Survivor)는 위치·자세 값만 들고 있다.
const GEO_CACHE = new Map();

export class SurvivorBatch {
  constructor(scene, variant, capacity, { detail = 1, headDetail = detail, outline = false, shadow = true } = {}) {
    const key = `${variant}:${detail}:${headDetail}`;
    if (!GEO_CACHE.has(key)) GEO_CACHE.set(key, buildSurvivor(variant, detail, headDetail));
    // 인스턴스 속성은 묶음마다 따로라서 기하를 얕게 복제한다
    const geo = GEO_CACHE.get(key).clone();
    this.capacity = capacity;
    this.attrs = {
      iAnim: new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4),
      iAnim2: new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4),
      iCoat: new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3),
      iHat: new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3),
      iPants: new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3),
      iSkin: new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3),
    };
    for (const [k, a] of Object.entries(this.attrs)) {
      a.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(k, a);
    }
    const M = materials();
    this.mesh = new THREE.InstancedMesh(geo, M.body, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = false;
    this.mesh.customDepthMaterial = M.depth;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    scene.add(this.mesh);
    if (outline) {
      this.line = new THREE.InstancedMesh(geo, M.line, capacity);
      this.line.instanceMatrix = this.mesh.instanceMatrix;
      this.line.frustumCulled = false;
      this.line.count = 0;
      scene.add(this.line);
    }
    this.actors = [];
    // 버퍼 칸마다 지금 그 칸의 옷 색을 쓴 배우. 그리는 배우만 앞으로 당겨 채우니 칸의 주인이 바뀐 프레임에만 옷 색을 다시 쓴다
    this.slots = [];
    this.sphere = boundsOf(geo);
  }

  add(actor) {
    if (this.actors.length >= this.capacity) throw new Error('SurvivorBatch 가득 참');
    actor.batch = this;
    this.actors.push(actor);
    return actor;
  }

  remove(actor) {
    const i = this.actors.indexOf(actor);
    if (i < 0) return;
    const last = this.actors.pop();
    if (last !== actor) this.actors[i] = last;
    actor.batch = null;
  }

  writeLook(i, a) {
    const L = a.look;
    this.attrs.iCoat.setXYZ(i, L.coat.r, L.coat.g, L.coat.b);
    this.attrs.iHat.setXYZ(i, L.hat.r, L.hat.g, L.hat.b);
    this.attrs.iPants.setXYZ(i, L.pants.r, L.pants.g, L.pants.b);
    this.attrs.iSkin.setXYZ(i, L.skin.r, L.skin.g, L.skin.b);
  }

  // fresh: 부르는 쪽(Game.render)이 이번 프레임 장면 행렬을 막 갱신했다. 장면에 붙은 배우는 matrixWorld가 이미 맞으니 조상까지
  // 다시 짜지 않는다. 화면에 보이지만 장면에서 떨어진 배우는 제 행렬로 짠다.
  update(fresh = false) {
    const n = this.actors.length;
    const A = this.attrs.iAnim.array;
    const B = this.attrs.iAnim2.array;
    // k는 이번 프레임에 그리는 수다. 숨은 배우와 화면 밖 배우(fx.js inView)는 칸을 차지하지 않는다.
    let k = 0;
    let looks = false;
    for (let i = 0; i < n; i++) {
      const a = this.actors[i];
      if (!a.visible) continue;
      if (!fresh || !inScene(a.root)) a.root.updateWorldMatrix(true, false);
      _m.copy(a.root.matrixWorld).multiply(_s.makeScale(a.size, a.size, a.size));
      if (!inView(_m, this.sphere)) continue;
      this.mesh.setMatrixAt(k, _m);
      A[k * 4] = a.phase;
      A[k * 4 + 1] = a.walk;
      A[k * 4 + 2] = a.carryW;
      A[k * 4 + 3] = a.cheerW;
      B[k * 4] = a.t;
      B[k * 4 + 1] = a.armX;
      B[k * 4 + 2] = a.armW;
      B[k * 4 + 3] = a.lean;
      if (this.slots[k] !== a) {
        this.slots[k] = a;
        this.writeLook(k, a);
        looks = true;
      }
      k++;
    }
    this.mesh.count = k;
    if (this.line) this.line.count = k;
    // 그릴 것이 없으면 메시를 끈다: count 0인 인스턴스 메시도 three는 셰이더·유니폼을 다 맞춘 뒤 마지막 draw만 건너뛴다
    this.mesh.visible = k > 0;
    if (this.line) this.line.visible = k > 0;
    // 그리는 앞부분만 올린다(외곽선 메시는 같은 instanceMatrix·기하를 쓰니 한 번만). 옷 색은 칸 주인이 바뀐 프레임에만
    sendPrefix(this.mesh.instanceMatrix, k);
    sendPrefix(this.attrs.iAnim, k);
    sendPrefix(this.attrs.iAnim2, k);
    if (looks) for (const key of ['iCoat', 'iHat', 'iPants', 'iSkin']) sendPrefix(this.attrs[key], k);
  }
}

const _m = new THREE.Matrix4();
const _s = new THREE.Matrix4();
const _col = (c) => new THREE.Color(c);

// 장면(Scene)까지 이어져 있나(보임은 보지 않는다: 배우는 제 visible만 본다)
function inScene(o) {
  for (let p = o.parent; p; p = p.parent) if (p.isScene) return true;
  return false;
}

export function look({ coat, hat, pants, skin = PAL.skin } = {}) {
  return { coat: _col(coat), hat: _col(hat), pants: _col(pants), skin: _col(skin) };
}

export const SKINS = ['#f2c7a6', '#eebf9d', '#e3ae8c', '#f3cfb4', '#d3a07f', '#efc3a3'];
export function randomCivilianLook(r = Math.random) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const accent = r() < 0.08;
  return look({
    coat: accent ? pick(PAL.crowdAccents) : pick(PAL.crowdCoats),
    hat: pick(PAL.crowdHats),
    pants: pick(PAL.crowdPants),
    skin: pick(SKINS),
  });
}

// ───────────── 배우 ─────────────
// 계속하는 동작(setActivity). 오른팔 어깨 각만 덮어쓴다(셰이더의 덮어쓰기는 오른팔 X축 하나뿐이다)
const ACTIVITIES = new Set(['chop']);
// 칼질: 뒤집개로 석쇠 위를 찧는다(어깨 −1.3 ± 0.4, 초당 14라디안)
const chopArm = (t) => -1.3 + Math.sin(t * 14) * 0.4;

// 게임 쪽은 root, carry, update(dt, speed, carrying), play(key), setActivity(name)을 쓴다.
export class Survivor {
  // 한 걸음마다 부르는 것(발자국: render/life.js). 그림만 남긴다
  static onStep = null;

  constructor(batch, lk, { size = H } = {}) {
    this.root = new THREE.Group();
    this.carry = new THREE.Group();
    // 품에 안은 물건 자리: 두 손이 받치는 높이, 몸 앞(첫 장의 가운데 높이)
    const hand = holdHand();
    this.carry.position.set(0, (hand.y + 0.05) * size + 0.1, hand.z * size + 0.3);
    this.root.add(this.carry);
    this.back = new THREE.Group();
    this.back.position.set(0, 0.5 * size, -0.25 * size - 0.12);
    this.root.add(this.back);
    this.size = size;
    this.scale = size;
    this.look = lk;
    this.visible = true;
    this.phase = Math.random() * 6;
    this.walk = 0;
    this.carryW = 0;
    this.cheerW = 0;
    this.t = Math.random() * 10;
    this.armX = 0;
    this.armW = 0;
    this.lean = 0;
    this.one = null;
    this.cheerHold = 0;
    this.activity = null;
    this.actW = 0;
    batch.add(this);
  }

  // 계속하는 동작: 'chop'(그릴 앞에서 뒤집개질) 또는 null(그만). 켜고 끌 때 팔이 서서히 옮겨 간다
  setActivity(name) {
    if (name != null && !ACTIVITIES.has(name)) throw new Error(`Survivor.setActivity: 모르는 동작 ${name}`);
    this.activity = name || null;
  }

  // speed: 월드 단위/초
  update(dt, speed, carrying) {
    this.t += dt;
    const target = speed < 0.3 ? 0 : speed < 3.6 ? Math.min(1, speed / 2.2) : 1 + Math.min(1, (speed - 3.6) / 2);
    this.walk += (target - this.walk) * Math.min(1, dt * 10);
    // 보폭: 키에 비례
    const foot = Math.floor(this.phase / Math.PI);
    this.phase += dt * (speed / (this.size * 0.55)) * 1.7;
    if (speed > 0.6 && Survivor.onStep && Math.floor(this.phase / Math.PI) !== foot) Survivor.onStep(this.root, this.phase, this.size);
    if (speed < 0.3) this.phase += (Math.round(this.phase / Math.PI) * Math.PI - this.phase) * Math.min(1, dt * 8);
    // 이어 가는 동작의 세기(act)는 동작을 시작하기 전까지 0이다.
    let act = 0;
    if (this.activity || this.actW > 0) {
      this.actW += ((this.activity ? 1 : 0) - this.actW) * Math.min(1, dt * 8);
      if (!this.activity && this.actW < 0.01) this.actW = 0;
      act = this.actW;
      // 조리대 위로 살짝 숙인다
      this.lean = 0.12 * act;
      if (!this.one) {
        if (this.activity === 'chop') this.armX = chopArm(this.t);
        this.armW = act;
      }
    }
    // carrying: true = 품에 안기, 'up' = 머리 위로 번쩍 들기. 칼질할 때는 왼팔을 품 자세로 앞에 내민다(석쇠를 붙잡는 손)
    const hold = carrying === 'up' ? 2 : carrying ? 1 : 0;
    this.carryW += ((act > hold ? act : hold) - this.carryW) * Math.min(1, dt * 10);
    const cheering = this.cheerHold > 0;
    this.cheerHold -= dt;
    this.cheerW += ((cheering ? 1 : 0) - this.cheerW) * Math.min(1, dt * 8);
    if (this.one) {
      const o = this.one;
      o.age += dt * o.speed;
      const k = o.age / o.dur;
      if (o.key === 'throw') {
        // 뒤로 젖혔다가 앞으로 내지른다
        const a = k < 0.45 ? THREE.MathUtils.lerp(0, 2.7, ease(k / 0.45)) : k < 0.7 ? THREE.MathUtils.lerp(2.7, -1.5, ease((k - 0.45) / 0.25)) : THREE.MathUtils.lerp(-1.5, -0.3, (k - 0.7) / 0.3);
        this.armX = a;
        this.armW = Math.min(1, Math.min(k * 6, (1 - k) * 4));
      } else if (o.key === 'interact') {
        this.armX = -1.2 + Math.sin(k * Math.PI * 2) * 0.3;
        this.armW = Math.sin(k * Math.PI);
      } else if (o.key === 'flip') {
        // 뒤집기: 낮춘 팔(−0.7)을 위로 퉁겼다가(−2.1) 내린다(−0.9). 칼질 중이면 시작은 지금 팔 각에서,
        // 끝은 칼질 자리로 이어 붙여 덮어쓰기가 끝나는 순간 팔이 튀지 않게 한다
        const end = this.activity === 'chop' ? chopArm(this.t) : -0.9;
        const u = Math.min(1, k);
        this.armX = u < 0.4 ? THREE.MathUtils.lerp(o.from, -2.1, ease(u / 0.4)) : THREE.MathUtils.lerp(-2.1, end, ease((u - 0.4) / 0.6));
        this.armW = Math.min(1, Math.min(k * 6, (1 - k) * 4));
      }
      // 계속하는 동작 위에 얹힌 한 번 동작은 덮어쓰기 세기를 그 동작 아래로 떨어뜨리지 않는다
      if (act > 0) this.armW = Math.max(this.armW, act);
      if (k >= 1) {
        this.one = null;
        this.armW = act;
      }
    }
  }

  play(key, speed = 1) {
    if (key === 'yes' || key === 'cheer') {
      this.cheerHold = 1.1 / speed;
      return;
    }
    const dur = key === 'throw' ? 0.75 : key === 'flip' ? 0.35 : 0.6;
    // from: 뒤집기를 시작할 팔 각(덮어쓰기가 켜져 있으면 지금 각에서 이어 간다)
    this.one = { key, age: 0, dur, speed, from: this.armW > 0.5 ? this.armX : -0.7 };
  }

  cheer(sec = 1.2) {
    this.cheerHold = Math.max(this.cheerHold, sec);
  }

  dispose() {
    if (this.batch) this.batch.remove(this);
    this.root.removeFromParent();
  }
}

function ease(x) {
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
}
