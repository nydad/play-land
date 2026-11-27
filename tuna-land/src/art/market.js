// 2단계 부두 시장의 그림: 나무 부두, 깃발 간판(세로 천), 해체쇼 무대, 초밥 카운터 지붕, 도마대, 관광 썰매.
// 바닥 높이(DECK_Y)는 부르는 쪽이 root를 놓을 때 정한다. 여기서는 바닥 = y 0이다(부두만 월드 좌표로 짓는다)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DECK_Y } from '../config.js';
import { PAL } from './palette.js';
import { makeBench } from './props.js';
import { makeOrderSled } from './kitchen.js';
import { FONT, makeCanvas, canvasTexture, roundRect } from '../textures.js';
import { mergeStatic } from './merge.js';

// 2단계 설비의 정적인 부품은 재질별로 합쳐(mergeStatic) 폰에서 그리기 횟수를 줄인다.

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _t = new THREE.Vector3();
const _c = new THREE.Color();

const wood = (color = PAL.wood, rough = 0.78) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 });
const cast = (m) => {
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

// ───────────── 나무 부두 ─────────────
// 걷는 방향(동서)에 가로로 놓인 판자. 북쪽 끝은 물 위로 조금 나가고, 그 끝에 말뚝과 밧줄 난간을 세운다.
// rect는 걸을 수 있는 바닥 그대로(월드 좌표). rail: 북쪽 난간을 세울지(시장 쪽 부두 끝처럼 다른 바닥과 붙는 곳은 false)
export function makeBoardwalk({ x0, x1, z0, z1 }, { rail = true, seed = 1 } = {}) {
  const g = new THREE.Group();
  const over = 0.45;
  const depth = z1 - z0 + over;
  const pitch = 0.33;
  const n = Math.max(1, Math.round((x1 - x0) / pitch));
  const geo = new RoundedBoxGeometry(pitch - 0.035, 0.08, depth, 1, 0.025);
  const mat = wood('#ffffff', 0.82);
  const planks = new THREE.InstancedMesh(geo, mat, n);
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const tones = ['#c08f62', '#b5845a', '#c99a6c', '#ad7b52'];
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * ((x1 - x0) / n);
    _q.setFromEuler(_e.set((rnd() - 0.5) * 0.008, (rnd() - 0.5) * 0.015, (rnd() - 0.5) * 0.008));
    // 윗면이 DECK_Y + 0.01: 바닥 패드(+0.025)와 돈다발 깔개가 판자 위로 보인다
    _m.compose(_t.set(x, DECK_Y - 0.03 + (rnd() - 0.5) * 0.004, z0 - over + depth / 2 + (rnd() - 0.5) * 0.05), _q, _s.set(1, 1, 1));
    planks.setMatrixAt(i, _m);
    planks.setColorAt(i, _c.set(tones[Math.floor(rnd() * tones.length)]));
  }
  planks.instanceMatrix.needsUpdate = true;
  planks.instanceColor.needsUpdate = true;
  planks.receiveShadow = true;
  planks.castShadow = false;
  g.add(planks);
  // 판자 밑 가로대 둘(판자 사이로 살짝 보인다)
  const beamMat = wood(PAL.woodDark, 0.85);
  for (const z of [z0 - over + 0.25, z1 - 0.25]) {
    const b = new THREE.Mesh(new RoundedBoxGeometry(x1 - x0, 0.1, 0.16, 1, 0.03), beamMat);
    b.position.set((x0 + x1) / 2, DECK_Y - 0.05, z);
    g.add(b);
  }
  if (rail) {
    // 북쪽 끝 말뚝(물속까지)과 두 줄 밧줄
    const postMat = wood(PAL.woodDark, 0.8);
    const zp = z0 - over + 0.12;
    const posts = [];
    const m = Math.max(1, Math.round((x1 - x0) / 1.6));
    for (let i = 0; i <= m; i++) {
      const x = x0 + 0.15 + (i * (x1 - x0 - 0.3)) / m;
      const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.2, 8), postMat));
      p.position.set(x, DECK_Y - 0.35, zp);
      g.add(p);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), postMat);
      cap.position.set(x, DECK_Y + 0.76, zp);
      g.add(cap);
      posts.push(x);
    }
    const ropeMat = new THREE.MeshStandardMaterial({ color: PAL.rope || '#e6d3a1', roughness: 0.9 });
    for (const y of [0.42, 0.68]) {
      for (let i = 0; i < posts.length - 1; i++) {
        const a = posts[i];
        const b = posts[i + 1];
        // 살짝 처진 밧줄: 가운데가 0.06 내려간 두 토막
        const mid = (a + b) / 2;
        for (const [p, q, y0, y1] of [
          [a, mid, y, y - 0.06],
          [mid, b, y - 0.06, y],
        ]) {
          const len = Math.hypot(q - p, y1 - y0);
          const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 5), ropeMat);
          r.position.set((p + q) / 2, DECK_Y + (y0 + y1) / 2, zp);
          r.rotation.z = Math.PI / 2 - Math.atan2(y1 - y0, q - p);
          g.add(r);
        }
      }
    }
  }
  return mergeStatic(g);
}

// ───────────── 세로 깃발 간판 ─────────────
// 장대에 매단 세로 천에 두 글자(꼬치·초밥·해체쇼…). 글꼴이 늦게 오면 redraw()로 다시 그린다. sway(t)로 천이 흔들린다
export function makeShopBanner(text, { bg = '#d9564c', fg = '#fff8ea', edge = '#f6c344', h = 2.5, w = 0.56, len = 1.5 } = {}) {
  const g = new THREE.Group();
  const poleMat = wood(PAL.woodDark, 0.7);
  const pole = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, h, 8), poleMat));
  pole.position.y = h / 2;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, w + 0.12, 6), poleMat);
  arm.rotation.z = Math.PI / 2;
  arm.position.set((w + 0.12) / 2, h - 0.06, 0);
  g.add(arm);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({ color: edge, roughness: 0.4, metalness: 0.3 }));
  knob.position.y = h + 0.02;
  g.add(knob);
  const [c, ctx] = makeCanvas(128, Math.round((128 * len) / w));
  const tex = canvasTexture(c);
  const draw = () => {
    const W = c.width;
    const H = c.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, 10);
    ctx.fillRect(0, H - 14, W, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(10, 18, 6, H - 40);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = [...text];
    const step = (H - 50) / chars.length;
    const size = Math.min(92, step * 0.86);
    ctx.font = `${size}px ${FONT}`;
    chars.forEach((ch, i) => ctx.fillText(ch, W / 2 + 4, 22 + step * (i + 0.5)));
    tex.needsUpdate = true;
  };
  draw();
  // 글을 바꾼다(6단계 통구이 무대: '해체쇼' → '통구이')
  g.userData.setText = (t) => {
    text = t;
    draw();
  };
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(w, len, 1, 6), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }));
  cloth.position.set(w / 2 + 0.08, h - 0.08 - len / 2, 0);
  cloth.castShadow = true;
  g.add(cloth);
  const base = cloth.geometry.attributes.position.array.slice();
  g.userData.redraw = draw;
  // 천 아래쪽만 바람에 흔들린다(위는 장대에 묶여 있다)
  g.userData.sway = (t) => {
    const p = cloth.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = base[i * 3 + 1];
      const k = (len / 2 - y) / len;
      p.array[i * 3 + 2] = Math.sin(t * 2.3 + y * 2.1) * 0.06 * k * k;
    }
    p.needsUpdate = true;
  };
  // 천은 꼭짓점을 매 프레임 움직이니 합치지 않는다
  return mergeStatic(g, (o) => o === cloth);
}

// ───────────── 해체쇼 무대 ─────────────
// 부두 북쪽 물 위에 말뚝으로 띄운 나무 무대. 가운데 커다란 도마(통나무 단면), 뒤(북쪽)에 줄무늬 차양과 간판, 양옆 등불.
// 대왕 참치는 도마 위(top)에 내려앉아 해체된다. root는 무대 가운데 바닥(y = DECK_Y)에 놓는다
export const STAGE = { w: 3.4, d: 2.6, top: 0.34 };
export function makeShowStage() {
  const g = new THREE.Group();
  const { w, d, top } = STAGE;
  const deck = cast(new THREE.Mesh(new RoundedBoxGeometry(w, 0.24, d, 2, 0.05), wood('#b98552', 0.8)));
  deck.position.y = top - 0.12;
  g.add(deck);
  // 판자 줄눈(위에서 보면 무대가 판자로 읽히게)
  const lineMat = wood('#8a5b37', 0.9);
  for (let i = 1; i < 8; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, d - 0.12), lineMat);
    l.position.set(-w / 2 + (i * w) / 8, top + 0.002, 0);
    g.add(l);
  }
  const postMat = wood(PAL.woodDark, 0.85);
  for (const x of [-w / 2 + 0.2, 0, w / 2 - 0.2]) {
    for (const z of [-d / 2 + 0.2, d / 2 - 0.2]) {
      const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.0, 8), postMat));
      p.position.set(x, top - 1.1, z);
      g.add(p);
    }
  }
  // 부두로 건너오는 짧은 다리(남쪽)
  const plank = wood('#c08f62', 0.85);
  for (let i = 0; i < 5; i++) {
    const b = cast(new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.06, 0.26, 1, 0.02), plank));
    b.position.set(0, top - 0.02 - i * 0.07, d / 2 + 0.16 + i * 0.27);
    g.add(b);
  }
  // 커다란 도마: 통나무 단면(나이테는 캔버스)
  const [rc, rctx] = makeCanvas(128, 128);
  rctx.fillStyle = '#e8c79a';
  rctx.fillRect(0, 0, 128, 128);
  rctx.strokeStyle = 'rgba(150,100,60,0.45)';
  rctx.lineWidth = 2;
  for (let r = 8; r < 64; r += 7) {
    rctx.beginPath();
    rctx.arc(64, 64, r, 0, Math.PI * 2);
    rctx.stroke();
  }
  const ringTex = canvasTexture(rc);
  const block = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.42, 24), [wood('#9c6a42', 0.85), new THREE.MeshStandardMaterial({ map: ringTex, roughness: 0.8 }), wood('#9c6a42', 0.85)]));
  block.position.set(0, top + 0.21, 0.05);
  g.add(block);
  // 도마(재질이 여럿이라 합치지 않고 그대로 남는다): 6단계 통구이 무대가 숨긴다(festival.js RoastStage)
  g.userData.board = block;
  // 뒤쪽 차양: 기둥 둘 + 빨강·흰 줄무늬 천 + 간판
  const [sc, sctx] = makeCanvas(256, 64);
  for (let i = 0; i < 8; i++) {
    sctx.fillStyle = i % 2 ? '#fff4e6' : '#d9564c';
    sctx.fillRect(i * 32, 0, 32, 64);
  }
  const stripe = canvasTexture(sc);
  for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) {
    const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.4, 8), postMat));
    p.position.set(x, top + 1.2, -d / 2 + 0.2);
    g.add(p);
    // 등불: 빨간 종이 등(은은히 빛난다)
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshStandardMaterial({ color: '#e8473b', emissive: '#ff5a2a', emissiveIntensity: 0.55, roughness: 0.6 }));
    lamp.scale.y = 1.25;
    lamp.position.set(x, top + 1.75, -d / 2 + 0.45);
    g.add(lamp);
  }
  const awning = cast(new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.06, 0.9), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.85 })));
  awning.position.set(0, top + 2.38, -d / 2 + 0.55);
  awning.rotation.x = 0.28;
  g.add(awning);
  const [bc, bctx] = makeCanvas(320, 96);
  const btex = canvasTexture(bc);
  // 간판 글(6단계 통구이 무대가 setSign으로 바꾼다: festival.js RoastStage)
  let signText = '대왕 해체쇼';
  const drawSign = () => {
    bctx.clearRect(0, 0, 320, 96);
    bctx.fillStyle = '#5a3a26';
    roundRect(bctx, 4, 4, 312, 88, 18);
    bctx.fill();
    bctx.fillStyle = '#f6c344';
    roundRect(bctx, 12, 12, 296, 72, 13);
    bctx.fill();
    bctx.fillStyle = '#5a2a1a';
    bctx.font = `56px ${FONT}`;
    bctx.textAlign = 'center';
    bctx.textBaseline = 'middle';
    bctx.fillText(signText, 160, 50);
    btex.needsUpdate = true;
  };
  drawSign();
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.63), new THREE.MeshStandardMaterial({ map: btex, roughness: 0.7 }));
  sign.position.set(0, top + 2.0, -d / 2 + 0.16);
  g.add(sign);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 0.05), wood(PAL.woodDark));
  signBack.position.set(0, top + 2.0, -d / 2 + 0.12);
  g.add(signBack);
  g.userData.redraw = drawSign;
  g.userData.setSign = (t) => {
    signText = t;
    drawSign();
  };
  g.userData.top = top + 0.42;
  return mergeStatic(g);
}

// ───────────── 초밥 카운터 ─────────────
// 판매대와 같은 긴 벤치(손님 쪽이 동쪽) 위에 지붕과 노렌(짧은 천 가림막)을 얹는다. 진열은 벤치 anchor에 쌓는다.
// root를 카운터 가운데 바닥에 놓는다(길이 방향이 z).
// 색·글자(3단계 대뱃살 카운터는 보라 지붕·보라 노렌 '오마카세'): 안 주면 초밥 바 그대로
export function makeSushiCounter(len = 3.4, { roof: roofColor = '#2f4b6e', ridge: ridgeColor = '#f6c344', cloth = '#26466d', text = ['초', '밥', '바'] } = {}) {
  const outer = new THREE.Group();
  const b = makeBench(len);
  b.root.rotation.y = Math.PI / 2;
  outer.add(b.root);
  const postMat = wood(PAL.woodDark, 0.75);
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.7 });
  for (const z of [-len / 2 + 0.1, len / 2 - 0.1]) {
    for (const x of [-0.42, 0.42]) {
      const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.15, 8), postMat));
      p.position.set(x, 1.07, z);
      outer.add(p);
    }
  }
  // 지붕: 손님 쪽(동쪽, +x)으로 기운 판
  const roof = cast(new THREE.Mesh(new RoundedBoxGeometry(1.35, 0.09, len + 0.4, 2, 0.03), roofMat));
  roof.position.set(0.12, 2.22, 0);
  roof.rotation.z = -0.22;
  outer.add(roof);
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len + 0.5, 8), wood(ridgeColor, 0.5));
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(-0.52, 2.38, 0);
  outer.add(ridge);
  // 노렌: 손님 쪽 지붕 끝에 짧은 남색 천 다섯 폭, 가운데 세 폭에 '초·밥·바'(패드 이름 '초밥 바'와 같게)
  const [c, ctx] = makeCanvas(512, 128);
  const tex = canvasTexture(c);
  const draw = () => {
    ctx.clearRect(0, 0, 512, 128);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = cloth;
      ctx.fillRect(i * 102.4 + 3, 0, 96, 128);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(i * 102.4 + 3, 0, 96, 12);
    }
    ctx.fillStyle = '#fff8ea';
    ctx.font = `78px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // 다섯 폭 가운데에 글자를 고르게 둔다. 세 글자면 2~4폭에 놓인다.
    const start = (5 - text.length) / 2;
    text.forEach((ch, i) => ctx.fillText(ch, (start + i) * 102.4 + 51, 70));
    tex.needsUpdate = true;
  };
  draw();
  const noren = new THREE.Mesh(new THREE.PlaneGeometry(len * 0.92, 0.55, 5, 1), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9, transparent: false }));
  noren.rotation.y = Math.PI / 2;
  noren.position.set(0.74, 1.86, 0);
  outer.add(noren);
  outer.userData.redraw = draw;
  mergeStatic(outer);
  return { root: outer, anchor: b.anchor };
}

// ───────────── 회전 초밥 띠 ─────────────
// 카운터 서쪽에 붙이는 낮은 띠. 길이 방향이 z, 윗면 높이 top. 검은 칠 몸통 + 은빛 난간 둘 + 다리 셋 + 둥근 양끝(합친 정적 메시)과,
// 그 위를 흐르는 연회색 마디 무늬 띠(메시 하나, 무늬만 setRun으로 민다). 띠에 탄 접시는 부르는 쪽(SushiBar)이 옮긴다
const BELT_SLAT = 0.12;
export function makeSushiBelt(len = 3.3, top = 0.86) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#2a2125', roughness: 0.45 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.3, metalness: 0.7 });
  const w = 0.34;
  const body = cast(new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, len), bodyMat));
  body.position.set(0, top - 0.055, 0);
  g.add(body);
  for (const z of [-len / 2, len / 2]) {
    const cap = cast(new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.1, 10, 1, false, z < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), bodyMat));
    cap.position.set(0, top - 0.055, z);
    g.add(cap);
  }
  for (const x of [-w / 2 + 0.012, w / 2 - 0.012]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.035, len), railMat);
    rail.position.set(x, top + 0.012, 0);
    g.add(rail);
  }
  for (const z of [-len / 2 + 0.25, 0, len / 2 - 0.25]) {
    const leg = cast(new THREE.Mesh(new THREE.BoxGeometry(0.07, top - 0.1, 0.07), bodyMat));
    leg.position.set(0, (top - 0.1) / 2, z);
    g.add(leg);
  }
  // 흐르는 띠: 마디 한 칸을 그린 작은 캔버스를 길이만큼 되풀이한다
  const [c, ctx] = makeCanvas(32, 32);
  ctx.fillStyle = '#c9d1d8';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#8e99a3';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, 5, 32, 3);
  const tex = canvasTexture(c, { repeat: [1, len / BELT_SLAT] });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, len), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.2 }));
  surf.rotation.x = -Math.PI / 2;
  surf.position.y = top + 0.001;
  surf.receiveShadow = true;
  g.add(surf);
  mergeStatic(g, (o) => o === surf);
  // phase: 띠가 남쪽(+z)으로 돈 거리. 평면의 v는 북쪽(-z)으로 늘어서, 무늬를 v 쪽으로 밀면 남쪽으로 흐른다
  const setRun = (phase) => {
    tex.offset.y = (phase / BELT_SLAT) % 1;
  };
  return { root: g, setRun };
}

// ───────────── 도마대 ─────────────
// 짧은 벤치 위에 커다란 도마와 칼. 북쪽 끝에 재료(스테이크) 쟁반. 길이 방향이 z
export function makeSushiBoard(len = 1.6) {
  const outer = new THREE.Group();
  const b = makeBench(len);
  b.root.rotation.y = Math.PI / 2;
  outer.add(b.root);
  const board = cast(new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.07, 0.9, 2, 0.02), wood('#ecd2a6', 0.7)));
  board.position.set(0, 0.95, 0.2);
  outer.add(board);
  // 칼: 손잡이 + 넓은 날
  const knife = new THREE.Group();
  const handle = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.04, 0.22, 1, 0.015), wood('#3b2a20', 0.6));
  handle.position.z = -0.17;
  knife.add(handle);
  const blade = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.012, 0.36, 1, 0.005), new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.25, metalness: 0.85 }));
  blade.position.z = 0.12;
  knife.add(blade);
  knife.position.set(0.2, 1.0, 0.25);
  knife.rotation.y = 0.5;
  outer.add(knife);
  // 재료 쟁반(북쪽 끝): 낮은 나무 상자
  const tray = new THREE.Group();
  const trayMat = wood('#a7744a', 0.8);
  const base = cast(new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.05, 0.62, 1, 0.02), trayMat));
  tray.add(base);
  for (const [x, z, w, d] of [
    [0, -0.3, 0.72, 0.04],
    [0, 0.3, 0.72, 0.04],
    [-0.35, 0, 0.04, 0.62],
    [0.35, 0, 0.04, 0.62],
  ]) {
    const rim = new THREE.Mesh(new RoundedBoxGeometry(w, 0.1, d, 1, 0.012), trayMat);
    rim.position.set(x, 0.05, z);
    tray.add(rim);
  }
  tray.position.set(0, 0.94, -len / 2 + 0.38);
  outer.add(tray);
  const anchor = new THREE.Group();
  anchor.position.set(0, 0.98, -len / 2 + 0.38);
  outer.add(anchor);
  // 칼은 썰 때마다 움직이고, 도마는 초밥 바가 그 자리를 읽는다: 둘은 그대로 둔다
  knife.userData.dynamic = true;
  mergeStatic(outer, (o) => o === board);
  return { root: outer, knife, board, anchor, boardTop: new THREE.Vector3(0, 1.0, 0.2) };
}

// ───────────── 시장 입구 아치 ─────────────
// 기둥 둘과 가로 간판('부두 시장'). 길이 방향이 z(서쪽에서 들어온다). root는 아치 가운데 바닥
export function makeArch(width = 2.6, text = '부두 시장') {
  const g = new THREE.Group();
  const postMat = wood(PAL.woodDark, 0.7);
  const h = 2.7;
  for (const z of [-width / 2, width / 2]) {
    const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, h, 10), postMat));
    p.position.set(0, h / 2, z);
    g.add(p);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: '#f6c344', roughness: 0.4, metalness: 0.3 }));
    cap.position.set(0, h + 0.05, z);
    g.add(cap);
  }
  const beam = cast(new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.16, width + 0.5, 1, 0.04), postMat));
  beam.position.set(0, h - 0.2, 0);
  g.add(beam);
  const [c, ctx] = makeCanvas(512, 128);
  const tex = canvasTexture(c);
  const draw = () => {
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = '#5a3a26';
    roundRect(ctx, 4, 4, 504, 120, 26);
    ctx.fill();
    ctx.fillStyle = '#2f6fa8';
    roundRect(ctx, 14, 14, 484, 100, 20);
    ctx.fill();
    ctx.fillStyle = '#fff8ea';
    ctx.font = `70px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 68);
    tex.needsUpdate = true;
  };
  draw();
  // 간판은 동서 양쪽에서 읽히게 두 장(서쪽에서 들어오며 보는 쪽이 앞)
  for (const s of [-1, 1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.92, (width * 0.92) / 4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    sign.position.set(s * 0.09, h - 0.62, 0);
    sign.rotation.y = s < 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(sign);
  }
  const back = cast(new THREE.Mesh(new THREE.BoxGeometry(0.14, (width * 0.92) / 4 + 0.08, width * 0.92 + 0.08), postMat));
  back.position.set(0, h - 0.62, 0);
  g.add(back);
  g.userData.redraw = draw;
  return mergeStatic(g);
}

// ───────────── 생선 노점(장식) ─────────────
// 짧은 좌판 위 얼음 깔개와 작은 참치 셋, 기둥 넷에 줄무늬 차양. 길이 방향이 z
export function makeFishStall(tunaGeo, tunaMat, len = 1.8) {
  const g = new THREE.Group();
  const b = makeBench(len);
  b.root.rotation.y = Math.PI / 2;
  g.add(b.root);
  const ice = cast(new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.08, len - 0.2, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#d8f1fb', roughness: 0.25 })));
  ice.position.y = 0.96;
  g.add(ice);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(tunaGeo, tunaMat);
    f.scale.setScalar(0.42);
    f.rotation.set(0, Math.PI / 2 + (i - 1) * 0.12, Math.PI / 2);
    f.position.set((i - 1) * 0.2, 1.06, (i - 1) * 0.45);
    f.castShadow = true;
    g.add(f);
  }
  const postMat = wood(PAL.woodDark, 0.75);
  for (const x of [-0.45, 0.45]) {
    for (const z of [-len / 2 + 0.08, len / 2 - 0.08]) {
      const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.9, 6), postMat));
      p.position.set(x, 0.95, z);
      g.add(p);
    }
  }
  const [c, ctx] = makeCanvas(256, 64);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#fff4e6' : '#2f6fa8';
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const awning = cast(new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.06, len + 0.25, 1, 0.02), new THREE.MeshStandardMaterial({ map: canvasTexture(c), roughness: 0.85 })));
  awning.position.set(0.05, 1.95, 0);
  awning.rotation.z = -0.18;
  g.add(awning);
  return mergeStatic(g);
}

// ───────────── 관광 썰매 ─────────────
// 주문 썰매와 같은 큰 썰매에 알록달록한 차양과 삼각 깃발 줄. root는 썰매 가운데 바닥(길이 방향이 x)
export function makeTourSled() {
  const s = makeOrderSled();
  const root = s.root || s;
  const g = new THREE.Group();
  g.add(root);
  const poleMat = wood(PAL.woodDark, 0.7);
  for (const x of [-1.05, 1.05]) {
    for (const z of [-0.5, 0.5]) {
      const p = cast(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.5, 6), poleMat));
      p.position.set(x, 1.05, z);
      g.add(p);
    }
  }
  const [c, ctx] = makeCanvas(256, 64);
  const cols = ['#f08a3c', '#fff4e6', '#3fb6d9', '#fff4e6'];
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = cols[i % 4];
    ctx.fillRect(i * 32, 0, 32, 64);
  }
  const canopy = cast(new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.07, 1.25, 1, 0.03), new THREE.MeshStandardMaterial({ map: canvasTexture(c), roughness: 0.85 })));
  canopy.position.set(0, 1.82, 0);
  g.add(canopy);
  // 깃발 줄: 차양 둘레에 작은 삼각 깃발
  const flagCols = ['#d9564c', '#f6c344', '#4a92d2', '#6aae9d'];
  const tri = new THREE.Shape();
  tri.moveTo(-0.08, 0);
  tri.lineTo(0.08, 0);
  tri.lineTo(0, -0.17);
  tri.closePath();
  const triGeo = new THREE.ShapeGeometry(tri);
  for (let i = 0; i < 12; i++) {
    const f = new THREE.Mesh(triGeo, new THREE.MeshStandardMaterial({ color: flagCols[i % 4], side: THREE.DoubleSide, roughness: 0.8 }));
    const x = -1.1 + (i % 6) * 0.44;
    f.position.set(x, 1.78, i < 6 ? 0.64 : -0.64);
    g.add(f);
  }
  return mergeStatic(g);
}
