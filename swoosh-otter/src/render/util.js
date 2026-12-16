// 그림 도우미: 꼭짓점 색 칠하기, 합치기, 캔버스로 만든 무늬(텍스처)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tmpColor = new THREE.Color();

// 기하에 한 색(또는 높이에 따라 두 색)을 꼭짓점 색으로 입힌다
export function paint(geo, color, { top = null, from = 0, to = 1, jitter = 0, seed = 1, flat = false } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (flat) g.computeVertexNormals(); // 면마다 다른 빛(깎은 느낌)
  const pos = g.attributes.position;
  const n = pos.count;
  const col = new Float32Array(n * 3);
  const a = new THREE.Color(color);
  const b = top ? new THREE.Color(top) : null;
  let r = seed * 9301 + 49297;
  for (let i = 0; i < n; i++) {
    tmpColor.copy(a);
    if (b) {
      const y = pos.getY(i);
      const t = Math.min(1, Math.max(0, (y - from) / (to - from || 1)));
      tmpColor.lerp(b, t);
    }
    if (jitter) {
      // 삼각형마다 조금씩 다른 밝기(손으로 칠한 느낌)
      if (i % 3 === 0) r = (r * 9301 + 49297) % 233280;
      const k = 1 + ((r / 233280) - 0.5) * jitter;
      tmpColor.multiplyScalar(k);
    }
    col[i * 3] = tmpColor.r;
    col[i * 3 + 1] = tmpColor.g;
    col[i * 3 + 2] = tmpColor.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

// 여러 조각을 한 기하로(위치·회전·크기를 먼저 굽는다)
export function part(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, ...opts } = {}) {
  const g = geo.clone();
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
    new THREE.Vector3(sx, sy, sz),
  );
  g.applyMatrix4(m);
  return paint(g, color, opts);
}

export function merge(list) {
  const clean = list.map((g) => {
    const out = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(out.attributes)) if (!['position', 'normal', 'color'].includes(name)) out.deleteAttribute(name);
    return out;
  });
  const m = mergeGeometries(clean, false);
  m.computeBoundingSphere();
  return m;
}

// 캔버스 텍스처
function canvasTex(w, h, draw, { repeat = false, srgb = true } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// 눈 바닥의 잔무늬: 흰 바탕에 아주 옅은 알갱이와 썰매 자국
export function snowTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    let r = 7;
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 1400; i++) {
      const v = 226 + Math.floor(rnd() * 24);
      ctx.fillStyle = `rgb(${v},${v + 2 > 255 ? 255 : v + 2},255)`;
      const s = 1 + rnd() * 2.5;
      ctx.fillRect(rnd() * w, rnd() * h, s, s);
    }
    // 길게 난 자국 몇 줄
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#b9c9e6';
    for (let i = 0; i < 7; i++) {
      const x = rnd() * w;
      ctx.lineWidth = 1 + rnd() * 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 12, h * 0.3, x - 10, h * 0.7, x + 4, h);
      ctx.stroke();
    }
    // 반짝이
    ctx.globalAlpha = 1;
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
  }, { repeat: true });
}

// 가속 패드: 노란 바탕에 앞을 가리키는 꺾쇠(텍스처 v가 앞쪽)
export function chevronTexture(gold = false) {
  return canvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = gold ? '#ffb300' : '#ffcf2e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = gold ? '#fff1a8' : '#ff8a1f';
    for (let k = 0; k < 2; k++) {
      const y0 = k * (h / 2);
      ctx.beginPath();
      ctx.moveTo(w * 0.08, y0 + h * 0.4);
      ctx.lineTo(w * 0.5, y0 + h * 0.12);
      ctx.lineTo(w * 0.92, y0 + h * 0.4);
      ctx.lineTo(w * 0.92, y0 + h * 0.48 + 6);
      ctx.lineTo(w * 0.5, y0 + h * 0.22 + 4);
      ctx.lineTo(w * 0.08, y0 + h * 0.48 + 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = gold ? '#c98200' : '#e0a400';
    ctx.lineWidth = 8;
    ctx.strokeRect(0, -10, w, h + 20);
  }, { repeat: true });
}

// 점프대: 빨강·하양 줄무늬 판자
export function rampTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = k % 2 ? '#ffffff' : '#ff5a4f';
      ctx.fillRect(0, (k * h) / 4, w, h / 4);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let x = 0; x < w; x += 16) ctx.fillRect(x, 0, 2, h);
  }, { repeat: true });
}

// 배수 칸 바닥 글씨
export function multTexture(mult, color) {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.font = 'bold 150px Jua, "Arial Rounded MT Bold", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.strokeText(`x${mult}`, w / 2, h / 2 + 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`x${mult}`, w / 2, h / 2 + 8);
  });
}

// 글씨 판(결승 문, 표지판)
export function labelTexture(text, { bg = '#ff5a4f', fg = '#ffffff', w = 512, h = 128, size = 84 } = {}) {
  return canvasTex(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.font = `bold ${size}px Jua, "Arial Rounded MT Bold", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.fillText(text, w / 2, h / 2 + 6);
  });
}

// 부드러운 동그라미(입자)
export function dotTexture() {
  return canvasTex(64, 64, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  }, { srgb: false });
}

// 반짝이 별(입자)
export function starTexture() {
  return canvasTex(64, 64, (ctx, w) => {
    ctx.translate(w / 2, w / 2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.2, 'rgba(255,255,255,0.7)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const r = k % 2 ? w * 0.12 : w * 0.5;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }, { srgb: false });
}

// 물결
export function waterTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    let r = 3;
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    ctx.strokeStyle = 'rgba(170,215,240,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 60; i++) {
      const x = rnd() * w, y = rnd() * h, l = 10 + rnd() * 26;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + l / 2, y - 4, x + l, y);
      ctx.stroke();
    }
  }, { repeat: true });
}

export function lerpColor(out, a, b, t) {
  out.r = a.r + (b.r - a.r) * t;
  out.g = a.g + (b.g - a.g) * t;
  out.b = a.b + (b.b - a.b) * t;
  return out;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
