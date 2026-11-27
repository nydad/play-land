// 음식 색과 그림 한 벌: 말풍선·창 그림·바닥 깃발이 같은 색, 같은 그림을 쓴다.
// FOOD[kind] = { color, name }. 깃발 그림판(아틀라스)은 1024×512 캔버스에 128px 칸 8×4: 0~1줄 보통 14칸 + 'mix'(아직 바라는 것이 없는 곳),
// 2~3줄 황금 12칸. 칸마다 둥근 네모(음식 색) · 흰 원 · 그 음식의 SVG(ICON) · 눈 위에서도 보이는 짙은 테. 황금은 금빛 테와 오른쪽 위 작은 왕관.
// 색과 원은 바로 칠하고 SVG는 이미지가 뜨면 얹는다(한 프레임쯤 비어 보여도 색은 맞다). 그림판은 처음 깃발이 설 때 aside 안에서 짓는다.
import * as THREE from 'three';
import { ICON } from '../ui.js';
import { aside } from '../fx.js';

export const FOOD = {
  steak: { color: '#e04b2a', name: '스테이크' },
  gui: { color: '#8c4a22', name: '구이' },
  jeon: { color: '#7a55b0', name: '덮밥' },
  skewer: { color: '#d4b106', name: '꼬치' },
  sushi: { color: '#22a6b3', name: '초밥' },
  crate: { color: '#b98a58', name: '상자' },
  otoro: { color: '#f08a94', name: '대뱃살' },
  sardine: { color: '#6f9fc0', name: '정어리' },
  kimbap: { color: '#2f4f3a', name: '김밥' },
  moduum: { color: '#58b38a', name: '모둠' },
  canbox: { color: '#2f62b8', name: '참치캔' },
  whalemeat: { color: '#5b7c99', name: '고래고기' },
  whalesteak: { color: '#a84a4a', name: '고래 스테이크' },
  roast: { color: '#e0962f', name: '통구이' },
};
const FOOD_KINDS = Object.keys(FOOD);
// 황금이 있는 음식(그림판 2~3줄)
export const FOOD_GOLD = ['steak', 'gui', 'jeon', 'skewer', 'sushi', 'crate', 'otoro', 'kimbap', 'moduum', 'canbox', 'whalesteak', 'roast'];

export const ATLAS = { w: 1024, h: 512, cols: 8, rows: 4, cell: 128 };
const MIX = FOOD_KINDS.length;
const GOLD0 = 2 * ATLAS.cols;

// 그 음식의 그림판 칸 번호(0부터, 줄마다 8칸). 모르는 종류는 'mix' 칸, 황금이 없는 음식의 황금은 보통 칸
export function foodCell(kind, gold = false) {
  if (gold) {
    const g = FOOD_GOLD.indexOf(kind);
    if (g >= 0) return GOLD0 + g;
  }
  const i = FOOD_KINDS.indexOf(kind);
  return i >= 0 ? i : MIX;
}

// 칸의 UV 왼쪽 아래(캔버스 텍스처는 위아래를 뒤집어 올린다: 캔버스 0줄이 v 맨 위)
export function cellUV(cell) {
  const c = cell % ATLAS.cols;
  const r = Math.floor(cell / ATLAS.cols);
  return [c / ATLAS.cols, (ATLAS.rows - 1 - r) / ATLAS.rows];
}

// 할 일 줄·말풍선용 작은 그림(이모지 없이 SVG). 음식 색 동그라미 위에 그 음식 그림
export function foodIconHTML(kind) {
  const f = FOOD[kind];
  const svg = ICON[kind] || '';
  if (!f) return svg;
  return `<b class="food-ico" style="--food:${f.color}">${svg}</b>`;
}

const svgURL = (svg) => `data:image/svg+xml,${encodeURIComponent(svg.includes('xmlns=') ? svg : svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// SVG를 (cx, cy) 가운데 size px 상자에 비율을 지켜 그린다
function drawSvg(ctx, img, cx, cy, size) {
  const w = img.naturalWidth || img.width || 1;
  const h = img.naturalHeight || img.height || 1;
  const k = size / Math.max(w, h);
  ctx.drawImage(img, cx - (w * k) / 2, cy - (h * k) / 2, w * k, h * k);
}

let atlas = null;

// 그림판 텍스처(처음 부를 때 짓는다). 그림판 칸: cells[i] = { kind, gold }
export function foodAtlas() {
  if (atlas) return atlas;
  return aside(() => {
    const S = ATLAS.cell;
    const canvas = document.createElement('canvas');
    canvas.width = ATLAS.w;
    canvas.height = ATLAS.h;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const cells = [];
    FOOD_KINDS.forEach((kind) => (cells[foodCell(kind)] = { kind, gold: false }));
    cells[MIX] = { kind: 'mix', gold: false };
    FOOD_GOLD.forEach((kind) => (cells[foodCell(kind, true)] = { kind, gold: true }));
    const at = (i) => [(i % ATLAS.cols) * S, Math.floor(i / ATLAS.cols) * S];
    const later = [];
    cells.forEach((c, i) => {
      if (!c) return;
      const [x, y] = at(i);
      const pad = 6;
      roundRect(ctx, x + pad, y + pad, S - 2 * pad, S - 2 * pad, 22);
      ctx.fillStyle = c.kind === 'mix' ? '#ffffff' : FOOD[c.kind].color;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(23,50,77,0.85)';
      ctx.stroke();
      if (c.gold) {
        roundRect(ctx, x + pad + 8, y + pad + 8, S - 2 * pad - 16, S - 2 * pad - 16, 16);
        ctx.lineWidth = 10;
        ctx.strokeStyle = '#f6c344';
        ctx.stroke();
      }
      const cx = x + S / 2;
      const cy = y + S / 2;
      if (c.kind === 'mix') {
        ctx.fillStyle = '#17324d';
        ctx.font = 'bold 76px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', cx, cy + 4);
        return;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, c.gold ? 42 : 46, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      if (ICON[c.kind]) later.push({ svg: ICON[c.kind], cx, cy, size: c.gold ? 66 : 76 });
      if (c.gold && ICON.crown) later.push({ svg: ICON.crown, cx: x + S - 30, cy: y + 28, size: 36 });
    });
    tex.needsUpdate = true;
    const state = { tex, canvas, cells, pending: later.length };
    // 같은 SVG는 한 번만 읽는다
    const imgs = new Map();
    for (const job of later) {
      let entry = imgs.get(job.svg);
      if (!entry) {
        const img = new Image();
        entry = { img, jobs: [], ok: false };
        imgs.set(job.svg, entry);
        img.onload = () => {
          entry.ok = true;
          for (const j of entry.jobs) drawSvg(ctx, img, j.cx, j.cy, j.size);
          state.pending -= entry.jobs.length;
          tex.needsUpdate = true;
        };
        img.onerror = () => {
          state.pending -= entry.jobs.length;
        };
        img.src = svgURL(job.svg);
      }
      entry.jobs.push(job);
    }
    atlas = state;
    return atlas;
  });
}
