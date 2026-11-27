// 이미지 파일 없이 캔버스로 그리는 텍스처들.
import * as THREE from 'three';
import { moneyNum } from './money.js';
import { ECON } from './config.js';

export const FONT = '"Jua", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function canvasTexture(c, { repeat = null, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// 바닥 칸 그림(zoneTexture)의 꼴: 넣는 곳은 흰 테, 꺼내는 곳은 금빛 테, 싣는 칸(주문 썰매·수출선)은 주황 점선,
// 4단계 ㄷ자 가판 받는 칸(어느 창의 물건이든 받는다)은 민트 테
export const DECAL = {
  in: { color: 'rgba(255,255,255,0.95)', fill: 'rgba(120,84,66,0.26)', dash: false },
  counter: { color: 'rgba(120,230,200,0.95)', fill: 'rgba(90,200,170,0.18)', dash: false },
  out: { color: 'rgba(255,214,120,0.95)', fill: 'rgba(255,196,90,0.16)', dash: false },
  load: { color: 'rgba(255,160,70,0.95)', fill: 'rgba(255,140,60,0.18)', dash: true },
};

export function zoneTexture(w, h, { color = 'rgba(255,255,255,0.9)', fill = 'rgba(255,255,255,0.10)', dash = true } = {}) {
  const k = 128;
  const [c, g] = makeCanvas(Math.round(w * k), Math.round(h * k));
  const lw = 10;
  g.fillStyle = fill;
  roundRect(g, lw, lw, c.width - lw * 2, c.height - lw * 2, 34);
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = lw;
  if (dash) g.setLineDash([34, 22]);
  roundRect(g, lw, lw, c.width - lw * 2, c.height - lw * 2, 34);
  g.stroke();
  return canvasTexture(c);
}

function badge(g, text) {
  g.save();
  g.fillStyle = '#f6c344';
  g.font = `30px ${FONT}`;
  const w = g.measureText(text).width;
  g.beginPath();
  if (w > 34) {
    // 동그라미에 안 들어가는 글(×1.6)은 글자를 줄이고 알약 모양으로 늘린다(오른쪽 끝은 동그라미와 같은 자리)
    g.font = `26px ${FONT}`;
    const hw = Math.min(g.measureText(text).width, 60) / 2 + 9;
    roundRect(g, 56 - hw * 2, -54, hw * 2, 40, 20);
  } else g.arc(36, -34, 20, 0, 7);
  g.fill();
  g.fillStyle = '#17324d';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (w > 34) {
    const hw = Math.min(g.measureText(text).width, 60) / 2 + 9;
    g.fillText(text, 56 - hw, -31, 60);
  } else g.fillText(text, 36, -31);
  g.restore();
}

// 오른쪽 위 금 동그라미에 보라 왕관(3단계 왕실 등급: 그 설비 그림에 붙인다)
function crownBadge(g) {
  g.save();
  g.fillStyle = '#f6c344';
  g.beginPath();
  g.arc(34, -34, 22, 0, 7);
  g.fill();
  g.fillStyle = '#5a2d82';
  g.beginPath();
  g.moveTo(21, -24);
  g.lineTo(19, -43);
  g.lineTo(27.5, -34);
  g.lineTo(34, -47);
  g.lineTo(40.5, -34);
  g.lineTo(49, -43);
  g.lineTo(47, -24);
  g.closePath();
  g.fill();
  g.restore();
}

// 왕실 등급 해금 → 바탕 그림(그 설비의 그림)
const ROYAL_ICON = { royalstand: 'skewer', royaldiner: 'grill', royalsushi: 'sushi', royalport: 'ship' };

// 4~6단계 아이콘은 각 모듈을 불러올 때 name → draw(g, kit)로 등록한다. 그림판은 가운데가 0,0이고 ±50이 끝이다(흰 선 9, 둥근 끝).
// kit: { drawIcon, badge, crownBadge, roundRect, dark }. 이미 있는 그림 위에 딱지를 얹을 때는 kit.drawIcon(g, '바탕', 0, 0, 100)
const ICON_EXTRA = new Map();
export function registerIcon(name, draw) {
  ICON_EXTRA.set(name, draw);
}

export function drawIcon(g, name, cx, cy, s) {
  g.save();
  g.translate(cx, cy);
  g.scale(s / 100, s / 100);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  g.lineWidth = 9;
  const dark = 'rgba(23,50,77,0.85)';
  switch (name) {
    case 'crane': {
      roundRect(g, -36, 30, 44, 14, 5);
      g.fill();
      g.fillRect(-20, -22, 12, 54);
      g.beginPath();
      g.moveTo(-14, -24);
      g.lineTo(34, -36);
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(32, -35);
      g.lineTo(32, -2);
      g.stroke();
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(21, 12);
      g.quadraticCurveTo(32, -6, 43, 12);
      g.stroke();
      break;
    }
    case 'boots': {
      g.beginPath();
      g.moveTo(-20, -40);
      g.lineTo(6, -40);
      g.lineTo(6, 14);
      g.quadraticCurveTo(36, 14, 40, 34);
      g.lineTo(40, 42);
      g.lineTo(-20, 42);
      g.closePath();
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-20, -30, 26, 7);
      g.lineWidth = 6;
      g.strokeStyle = '#fff';
      for (const y of [-12, 0]) {
        g.beginPath();
        g.moveTo(-44, y);
        g.lineTo(-30, y);
        g.stroke();
      }
      break;
    }
    case 'sign': {
      roundRect(g, -44, -40, 88, 52, 8);
      g.fill();
      g.fillRect(-30, 12, 8, 34);
      g.fillRect(22, 12, 8, 34);
      g.fillStyle = dark;
      g.beginPath();
      g.ellipse(-4, -14, 22, 11, 0, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(14, -14);
      g.lineTo(28, -26);
      g.lineTo(28, -2);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(-16, -16, 3, 0, 7);
      g.fill();
      break;
    }
    case 'gui': {
      // 참치 구이(강화 패드): 도마 위 둥근 구운 살(석쇠 자국 셋)과 레몬 한 조각. 살은 짙은 테로 도마와 갈라 읽힌다
      roundRect(g, -46, 6, 92, 32, 9);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-38, 29, 76, 4);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(34, 4, 12, Math.PI, 0);
      g.fill();
      g.beginPath();
      g.ellipse(-8, -6, 33, 25, 0, 0, 7);
      g.lineWidth = 7;
      g.strokeStyle = dark;
      g.stroke();
      g.fill();
      g.lineWidth = 6;
      for (const o of [-14, 0, 14]) {
        g.beginPath();
        g.moveTo(-8 + o - 8, -6 - 13);
        g.lineTo(-8 + o + 8, -6 + 13);
        g.stroke();
      }
      break;
    }
    case 'sushi': {
      roundRect(g, -46, 14, 92, 14, 5);
      g.fill();
      g.fillRect(-36, 28, 10, 14);
      g.fillRect(26, 28, 10, 14);
      for (const x of [-22, 22]) {
        g.fillStyle = '#fff';
        roundRect(g, x - 18, -2, 36, 16, 8);
        g.fill();
        g.fillStyle = dark;
        roundRect(g, x - 20, -14, 40, 14, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.fillRect(x - 4, -14, 8, 28);
      }
      break;
    }
    case 'belt': {
      // 회전 초밥은 둥근 띠 위에 초밥 접시 셋과 띠가 도는 방향의 화살표를 그린다.
      g.lineWidth = 8;
      roundRect(g, -46, -6, 92, 40, 20);
      g.stroke();
      for (const x of [-25, 0, 25]) {
        g.fillStyle = '#fff';
        g.beginPath();
        g.ellipse(x, -6, 13, 7, 0, 0, 7);
        g.fill();
        g.fillStyle = dark;
        roundRect(g, x - 9, -20, 18, 10, 4);
        g.fill();
      }
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(-14, 26);
      g.lineTo(6, 14);
      g.lineTo(6, 38);
      g.closePath();
      g.fill();
      break;
    }
    case 'turbo': {
      g.beginPath();
      g.moveTo(8, -46);
      g.lineTo(-26, 6);
      g.lineTo(-2, 6);
      g.lineTo(-10, 46);
      g.lineTo(28, -8);
      g.lineTo(4, -8);
      g.closePath();
      g.fill();
      break;
    }
    case 'saw': {
      g.beginPath();
      for (let i = 0; i <= 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const rad = i % 2 ? 33 : 44;
        g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      g.fill();
      g.fillStyle = dark;
      g.beginPath();
      g.arc(0, 0, 11, 0, 7);
      g.fill();
      badge(g, '×2');
      break;
    }
    case 'truck': {
      roundRect(g, -46, -24, 56, 44, 6);
      g.fill();
      roundRect(g, 14, -8, 32, 28, 6);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(22, -2, 16, 10);
      for (const x of [-28, 28]) {
        g.fillStyle = dark;
        g.beginPath();
        g.arc(x, 26, 11, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(x, 26, 4, 0, 7);
        g.fill();
      }
      break;
    }
    case 'premium': {
      g.beginPath();
      g.moveTo(-18, 14);
      g.lineTo(-30, 46);
      g.lineTo(-14, 38);
      g.lineTo(-6, 52);
      g.lineTo(2, 20);
      g.moveTo(18, 14);
      g.lineTo(30, 46);
      g.lineTo(14, 38);
      g.lineTo(6, 52);
      g.lineTo(-2, 20);
      g.fill();
      g.beginPath();
      g.arc(0, -6, 34, 0, 7);
      g.fill();
      g.fillStyle = dark;
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        const rad = i % 2 ? 9 : 21;
        g.lineTo(Math.cos(a) * rad, -6 + Math.sin(a) * rad);
      }
      g.closePath();
      g.fill();
      break;
    }
    case 'lighthouse': {
      g.beginPath();
      g.moveTo(-16, 46);
      g.lineTo(-10, -12);
      g.lineTo(10, -12);
      g.lineTo(16, 46);
      g.closePath();
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-13, 8, 26, 9);
      g.fillRect(-15, 28, 30, 9);
      g.fillStyle = '#fff';
      g.fillRect(-12, -30, 24, 16);
      g.beginPath();
      g.moveTo(-15, -30);
      g.lineTo(0, -44);
      g.lineTo(15, -30);
      g.closePath();
      g.fill();
      g.lineWidth = 6;
      for (const [x1, y1, x2, y2] of [[20, -26, 44, -34], [20, -20, 44, -14], [-20, -26, -44, -34], [-20, -20, -44, -14]]) {
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
      }
      break;
    }
    case 'arm':
    case 'arm2':
    case 'twin': {
      roundRect(g, -34, 30, 40, 14, 5);
      g.fill();
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(-14, 30);
      g.lineTo(-14, -6);
      g.lineTo(22, -30);
      g.stroke();
      g.beginPath();
      g.arc(-14, -6, 9, 0, 7);
      g.fill();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(14, -30);
      g.lineTo(24, -10);
      g.moveTo(30, -34);
      g.lineTo(38, -14);
      g.stroke();
      if (name === 'arm2') badge(g, '2');
      // 쌍집게 로봇팔: 배율 딱지
      if (name === 'twin') badge(g, `×${ECON.twinMult}`);
      break;
    }
    case 'skewer':
    case 'skewer2':
    case 'sauce': {
      // 꼬치 둘(대각선) + 토막 셋씩
      g.lineWidth = 6;
      for (const off of [-14, 14]) {
        g.beginPath();
        g.moveTo(-40, 28 + off);
        g.lineTo(40, -22 + off);
        g.stroke();
        for (let i = 0; i < 3; i++) {
          const x = -22 + i * 20;
          const y = 17 + off - i * 12.5;
          g.save();
          g.translate(x, y);
          g.rotate(-0.56);
          roundRect(g, -10, -9, 20, 18, 5);
          g.fill();
          g.restore();
        }
      }
      if (name === 'skewer2') badge(g, '2');
      // 양념 꼬치(2단계): 오른쪽 위에 양념 방울(짙은 테 흰 방울)
      if (name === 'sauce') {
        g.save();
        g.translate(30, -26);
        g.beginPath();
        g.moveTo(0, -22);
        g.bezierCurveTo(10, -8, 16, 0, 16, 8);
        g.arc(0, 8, 16, 0, Math.PI);
        g.bezierCurveTo(-16, 0, -10, -8, 0, -22);
        g.closePath();
        g.lineWidth = 6;
        g.strokeStyle = dark;
        g.stroke();
        g.fill();
        g.restore();
      }
      break;
    }
    case 'sled3':
    case 'sled':
    case 'sled2': {
      roundRect(g, -40, -10, 72, 18, 6);
      g.fill();
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(-40, 22);
      g.lineTo(30, 22);
      g.quadraticCurveTo(46, 22, 44, 6);
      g.stroke();
      g.beginPath();
      g.moveTo(-26, 8);
      g.lineTo(-26, 22);
      g.moveTo(14, 8);
      g.lineTo(14, 22);
      g.stroke();
      for (let i = 0; i < 3; i++) {
        g.fillStyle = dark;
        g.beginPath();
        g.ellipse(-22 + i * 20, -18, 9, 5, 0, 0, 7);
        g.fill();
      }
      badge(g, String(name === 'sled3' ? ECON.carryBag3 : name === 'sled2' ? ECON.carryBag2 : ECON.carryBag));
      break;
    }
    case 'worker':
    case 'worker2':
    case 'worker3':
    case 'prep':
    case 'bowl': {
      g.beginPath();
      g.arc(0, -16, 16, 0, 7);
      g.fill();
      roundRect(g, -24, 4, 48, 34, 14);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-18, -32, 36, 8);
      g.fillStyle = '#fff';
      if (name === 'bowl') {
        // 덮밥 일꾼에는 더하기 자리에 봉긋한 밥과 띠 한 줄이 있는 작은 사발을 그린다.
        g.beginPath();
        g.moveTo(16, -22);
        g.lineTo(48, -22);
        g.quadraticCurveTo(47, -4, 32, -3);
        g.quadraticCurveTo(17, -4, 16, -22);
        g.closePath();
        g.fill();
        g.beginPath();
        g.ellipse(32, -22, 14, 8, 0, Math.PI, 0);
        g.fill();
        g.fillStyle = dark;
        g.fillRect(20, -15, 24, 4);
        break;
      }
      if (name === 'prep') {
        // 주방 보조(2단계): 더하기 대신 불꽃 하나(그릴을 맡는다)
        g.beginPath();
        g.moveTo(31, -46);
        g.bezierCurveTo(44, -32, 44, -14, 31, -6);
        g.bezierCurveTo(18, -14, 18, -28, 25, -36);
        g.bezierCurveTo(25, -28, 29, -24, 31, -46);
        g.closePath();
        g.fill();
        break;
      }
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(30, -30);
      g.lineTo(30, -6);
      g.moveTo(18, -18);
      g.lineTo(42, -18);
      g.stroke();
      if (name !== 'worker') badge(g, name.slice(6));
      break;
    }
    case 'net':
    case 'net2': {
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(0, -8, 38, 26, 0, 0, 7);
      g.stroke();
      g.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(i * 14, -30);
        g.lineTo(i * 10, 18);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(-34, 4);
      g.quadraticCurveTo(0, 30, 34, 4);
      g.stroke();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(30, 12);
      g.lineTo(44, 40);
      g.stroke();
      if (name === 'net2') badge(g, '2');
      break;
    }
    case 'laser': {
      g.lineWidth = 9;
      g.beginPath();
      g.ellipse(0, 4, 36, 14, 0, 0, 7);
      g.stroke();
      g.fillRect(-4, -44, 8, 40);
      g.lineWidth = 5;
      for (const a of [-0.5, 0, 0.5]) {
        g.beginPath();
        g.moveTo(Math.sin(a) * 6, 4);
        g.lineTo(Math.sin(a) * 40, 4 + Math.cos(a) * 30);
        g.stroke();
      }
      badge(g, `×${ECON.laserMult}`);
      break;
    }
    case 'expand': {
      g.lineWidth = 8;
      const arrow = (dx, dy) => {
        g.beginPath();
        g.moveTo(dx * 8, dy * 8);
        g.lineTo(dx * 38, dy * 38);
        g.stroke();
        g.beginPath();
        g.moveTo(dx * 38 + dy * 12, dy * 38 + dx * 12);
        g.lineTo(dx * 46, dy * 46);
        g.lineTo(dx * 38 - dy * 12, dy * 38 - dx * 12);
        g.fill();
      };
      arrow(1, 0);
      arrow(-1, 0);
      arrow(0, 1);
      arrow(0, -1);
      break;
    }
    case 'harpoon': {
      // 작살: 비스듬한 자루와 미늘 달린 날, 반짝이 둘
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(-40, 36);
      g.lineTo(22, -26);
      g.stroke();
      g.beginPath();
      g.moveTo(40, -44);
      g.lineTo(12, -30);
      g.lineTo(26, -16);
      g.closePath();
      g.fill();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(14, -18);
      g.lineTo(4, -30);
      g.stroke();
      g.fillStyle = '#f6c344';
      for (const [x, y, r] of [[-30, -26, 7], [34, 18, 5]]) {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
      break;
    }
    case 'line3':
    case 'line': {
      g.fillRect(-42, -36, 84, 9);
      g.fillRect(-36, -36, 8, 70);
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(14, -27);
      g.lineTo(14, -12);
      g.stroke();
      g.beginPath();
      g.ellipse(14, 2, 7, 16, 0, 0, 7);
      g.fill();
      g.lineWidth = 7;
      g.beginPath();
      g.ellipse(14, 26, 26, 9, 0, 0, 7);
      g.stroke();
      badge(g, name === 'line3' ? '3' : '2');
      break;
    }
    case 'table': {
      roundRect(g, -44, -16, 88, 14, 5);
      g.fill();
      g.fillRect(-36, -2, 9, 34);
      g.fillRect(27, -2, 9, 34);
      g.fillStyle = dark;
      for (const x of [-22, 0, 22]) {
        g.beginPath();
        g.ellipse(x, -22, 9, 6, 0, 0, 7);
        g.fill();
      }
      badge(g, '2');
      break;
    }
    case 'flag': {
      g.fillRect(-26, -40, 7, 82);
      g.beginPath();
      g.moveTo(-19, -38);
      g.lineTo(36, -24);
      g.lineTo(-19, -8);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(-19, -4);
      g.lineTo(26, 8);
      g.lineTo(-19, 20);
      g.closePath();
      g.fill();
      break;
    }
    case 'festival': {
      g.lineWidth = 6;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        g.beginPath();
        g.moveTo(Math.cos(a) * 10, -6 + Math.sin(a) * 10);
        g.lineTo(Math.cos(a) * 36, -6 + Math.sin(a) * 36);
        g.stroke();
      }
      g.beginPath();
      g.arc(0, -6, 8, 0, 7);
      g.fill();
      break;
    }
    case 'order': {
      // 썰매 옆모습에 상자를 싣고, 시간 안에 채우는 주문이라 작은 시계를 단다
      roundRect(g, -44, 0, 70, 12, 5);
      g.fill();
      roundRect(g, -36, -34, 46, 32, 5);
      g.fill();
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(-44, 24);
      g.lineTo(24, 24);
      g.quadraticCurveTo(42, 24, 40, 6);
      g.moveTo(-30, 12);
      g.lineTo(-30, 24);
      g.moveTo(10, 12);
      g.lineTo(10, 24);
      g.stroke();
      // 상자 널빤지: 가위표를 그으면 편지 봉투로 읽혀서 가로 널 두 줄로 나눈다
      g.strokeStyle = dark;
      g.lineWidth = 4;
      g.beginPath();
      for (const y of [-24, -13]) {
        g.moveTo(-31, y);
        g.lineTo(5, y);
      }
      g.stroke();
      g.fillStyle = '#f6c344';
      g.beginPath();
      g.arc(32, -30, 17, 0, 7);
      g.fill();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(32, -40);
      g.lineTo(32, -30);
      g.lineTo(40, -25);
      g.stroke();
      break;
    }
    case 'grill': {
      // 돌을 쌓은 화덕 위 석쇠와 불꽃 셋(속불은 노랗게 넣어야 바닥에서 불로 읽힌다)
      const flame = (x, y, h, w) => {
        g.beginPath();
        g.moveTo(x, y - h);
        g.bezierCurveTo(x + w * 0.6, y - h * 0.55, x + w, y - h * 0.4, x + w, y - w);
        g.arc(x, y - w, w, 0, Math.PI);
        g.bezierCurveTo(x - w, y - h * 0.4, x - w * 0.6, y - h * 0.55, x, y - h);
        g.fill();
      };
      flame(-22, 4, 34, 11);
      flame(0, 4, 46, 13);
      flame(22, 4, 34, 11);
      g.fillStyle = '#f6c344';
      flame(-22, 2, 17, 5.5);
      flame(0, 2, 23, 6.5);
      flame(22, 2, 17, 5.5);
      g.fillStyle = '#fff';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(-46, 8);
      g.lineTo(46, 8);
      g.stroke();
      roundRect(g, -42, 14, 84, 28, 9);
      g.fill();
      g.strokeStyle = dark;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-39, 28);
      g.lineTo(39, 28);
      for (const x of [-14, 14]) {
        g.moveTo(x, 17);
        g.lineTo(x, 28);
      }
      for (const x of [-28, 0, 28]) {
        g.moveTo(x, 28);
        g.lineTo(x, 39);
      }
      g.stroke();
      break;
    }
    case 'cook': {
      // 일꾼 모양에 높은 요리사 모자를 씌우고 뒤집개를 든다(서빙 일꾼의 접시와 구별되게)
      g.beginPath();
      g.arc(0, -6, 14, 0, 7);
      g.fill();
      roundRect(g, -24, 12, 48, 30, 14);
      g.fill();
      roundRect(g, -14, -30, 28, 12, 3);
      g.fill();
      for (const [x, y, r] of [[-10, -38, 11], [10, -38, 11], [0, -43, 13]]) {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
      g.fillStyle = dark;
      g.fillRect(-14, -21, 28, 4);
      g.fillStyle = '#fff';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(29, 34);
      g.lineTo(35, 2);
      g.stroke();
      roundRect(g, 26, -18, 18, 22, 4);
      g.fill();
      g.strokeStyle = dark;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(32, -13);
      g.lineTo(32, -2);
      g.moveTo(38, -13);
      g.lineTo(38, -2);
      g.stroke();
      break;
    }
    case 'pot': {
      // 덮밥 사발을 옆에서 본 모양: 김 세 줄기, 봉긋한 밥 위에 구운 살 두 점(짙게), 사발 몸통에 띠 한 줄
      g.lineWidth = 6;
      for (const x of [-18, 0, 18]) {
        g.beginPath();
        g.moveTo(x, -24);
        g.quadraticCurveTo(x - 8, -32, x, -40);
        g.quadraticCurveTo(x + 8, -48, x, -54);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(-44, 4);
      g.lineTo(44, 4);
      g.quadraticCurveTo(42, 40, 0, 42);
      g.quadraticCurveTo(-42, 40, -44, 4);
      g.closePath();
      g.fill();
      g.beginPath();
      g.ellipse(0, 4, 40, 18, 0, Math.PI, 0);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-36, 16, 72, 5);
      for (const [x, rot] of [[-12, -0.45], [12, -0.3]]) {
        g.save();
        g.translate(x, -4);
        g.rotate(rot);
        roundRect(g, -13, -6, 26, 12, 5);
        g.fill();
        g.restore();
      }
      break;
    }
    case 'server': {
      // 일꾼이 한 손을 들어 접시를 받쳐 든다
      g.beginPath();
      g.arc(-8, -12, 15, 0, 7);
      g.fill();
      roundRect(g, -32, 8, 48, 34, 14);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-24, -28, 32, 7);
      g.fillStyle = '#fff';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(10, 16);
      g.lineTo(30, -8);
      g.stroke();
      g.beginPath();
      g.ellipse(32, -14, 17, 5, 0, 0, 7);
      g.fill();
      g.fillStyle = dark;
      g.beginPath();
      g.ellipse(32, -19, 10, 6, 0, Math.PI, 0);
      g.fill();
      break;
    }
    case 'spice': {
      // 양념 비법: 굽은 고추 한 개(꼭지는 짙게)와 그 뒤 잎이 마주 난 허브 가지
      const [sx, sy, ex, ey] = [-36, 30, -26, -34];
      const ang = Math.atan2(ey - sy, ex - sx);
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(ex, ey);
      g.stroke();
      for (const [t, side] of [[0.38, -1], [0.38, 1], [0.7, -1], [0.7, 1], [1, 0]]) {
        const a = ang + side * 0.85;
        const r = side ? 11 : 10;
        g.beginPath();
        g.ellipse(sx + (ex - sx) * t + Math.cos(a) * r * 0.8, sy + (ey - sy) * t + Math.sin(a) * r * 0.8, r, 5, a, 0, 7);
        g.fill();
      }
      g.beginPath();
      g.moveTo(-2, -20);
      g.quadraticCurveTo(6, -30, 20, -26);
      g.bezierCurveTo(40, -10, 26, 26, -30, 42);
      g.bezierCurveTo(-6, 22, -6, 0, -2, -20);
      g.fill();
      g.fillStyle = dark;
      g.beginPath();
      g.moveTo(-5, -18);
      g.quadraticCurveTo(8, -36, 23, -24);
      g.quadraticCurveTo(9, -16, -5, -18);
      g.fill();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(9, -26);
      g.quadraticCurveTo(8, -38, 16, -46);
      g.stroke();
      break;
    }
    // ── 2단계 항구 ──
    // 항구: 닻(고리·막대·가로대·갈고리 둘)
    case 'anchor': {
      g.lineWidth = 8;
      g.beginPath();
      g.arc(0, -36, 9, 0, 7);
      g.stroke();
      g.fillRect(-5, -27, 10, 66);
      roundRect(g, -26, -18, 52, 9, 4);
      g.fill();
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(-36, 6);
      g.quadraticCurveTo(-30, 38, 0, 40);
      g.quadraticCurveTo(30, 38, 36, 6);
      g.stroke();
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 44, 12);
        g.lineTo(s * 30, 0);
        g.lineTo(s * 28, 18);
        g.closePath();
        g.fill();
      }
      break;
    }
    // 포장대: 납작한 상자 둘을 쌓고 위에 스테이크 한 장
    case 'crate': {
      for (const [y, w] of [[18, 84], [-2, 76]]) {
        roundRect(g, -w / 2, y, w, 18, 5);
        g.fill();
        g.fillStyle = dark;
        g.fillRect(-w / 2 + 6, y + 8, w - 12, 3);
        g.fillStyle = '#fff';
      }
      g.fillStyle = dark;
      roundRect(g, -12, 21, 24, 12, 3);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.ellipse(0, -18, 24, 13, 0, 0, 7);
      g.fill();
      g.fillStyle = dark;
      g.beginPath();
      g.arc(0, -15, 4, 0, 7);
      g.fill();
      break;
    }
    // 수출선: 배 밑·선실·굴뚝, 물결 한 줄
    case 'ship': {
      g.beginPath();
      g.moveTo(-46, 4);
      g.lineTo(42, 4);
      g.lineTo(30, 26);
      g.lineTo(-36, 26);
      g.closePath();
      g.fill();
      roundRect(g, 4, -20, 30, 24, 4);
      g.fill();
      g.fillRect(-36, -8, 34, 12);
      g.fillStyle = dark;
      g.fillRect(8, -14, 22, 7);
      g.fillStyle = '#fff';
      g.fillRect(18, -40, 11, 22);
      g.fillStyle = dark;
      g.fillRect(18, -40, 11, 6);
      g.strokeStyle = '#fff';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(-46, 40);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(-34 + i * 24, 32, -22 + i * 24, 40);
      g.stroke();
      break;
    }
    // 포장 일꾼: 일꾼 그림에 상자 딱지
    case 'packhand': {
      g.beginPath();
      g.arc(-6, -16, 16, 0, 7);
      g.fill();
      roundRect(g, -30, 4, 48, 34, 14);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-24, -32, 36, 8);
      g.fillStyle = '#fff';
      roundRect(g, 14, -34, 32, 14, 4);
      g.fill();
      roundRect(g, 16, -18, 28, 12, 4);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(18, -28, 24, 3);
      break;
    }
    // ── 3단계 참치 왕국 ──
    // 왕관(왕국 열기)·대관식(왕관 위 반짝이)
    case 'crown':
    case 'coronation': {
      g.beginPath();
      g.moveTo(-40, 30);
      g.lineTo(-46, -24);
      g.lineTo(-20, 0);
      g.lineTo(0, -38);
      g.lineTo(20, 0);
      g.lineTo(46, -24);
      g.lineTo(40, 30);
      g.closePath();
      g.fill();
      roundRect(g, -42, 28, 84, 16, 6);
      g.fill();
      g.fillStyle = dark;
      g.beginPath();
      g.arc(0, 14, 8, 0, 7);
      g.fill();
      g.beginPath();
      g.arc(-24, 18, 5, 0, 7);
      g.arc(24, 18, 5, 0, 7);
      g.fill();
      if (name === 'coronation') {
        g.fillStyle = '#f6c344';
        for (const [x, y, r] of [[-34, -40, 7], [36, -42, 6], [0, -56, 5]]) {
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4;
            const rr = i % 2 ? r * 0.4 : r;
            g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
          }
          g.closePath();
          g.fill();
        }
      }
      break;
    }
    // 정어리 셋(위아래로 엇갈린 작은 물고기)
    case 'sardine': {
      for (const [x, y] of [[-6, -22], [6, 2], [-6, 26]]) {
        g.save();
        g.translate(x, y);
        g.beginPath();
        g.moveTo(-34, 0);
        g.quadraticCurveTo(-4, -16, 26, 0);
        g.quadraticCurveTo(-4, 16, -34, 0);
        g.fill();
        g.beginPath();
        g.moveTo(22, 0);
        g.lineTo(40, -11);
        g.lineTo(36, 0);
        g.lineTo(40, 11);
        g.closePath();
        g.fill();
        g.fillStyle = dark;
        g.beginPath();
        g.arc(-24, -2, 3.5, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.restore();
      }
      break;
    }
    // 가두리: 물에 뜬 고리 안에 참다랑어(2호·황금은 딱지)
    case 'pen':
    case 'pen2':
    case 'goldpen': {
      g.lineWidth = 10;
      g.beginPath();
      g.ellipse(0, 10, 44, 24, 0, 0, 7);
      g.stroke();
      g.beginPath();
      g.moveTo(-26, 8);
      g.quadraticCurveTo(0, -12, 22, 6);
      g.quadraticCurveTo(0, 22, -26, 8);
      g.fill();
      g.beginPath();
      g.moveTo(18, 6);
      g.lineTo(32, -6);
      g.lineTo(30, 18);
      g.closePath();
      g.fill();
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(-46, 46);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(-34 + i * 24, 38, -22 + i * 24, 46);
      g.stroke();
      if (name === 'pen2') badge(g, '2');
      if (name === 'goldpen') badge(g, '★');
      break;
    }
    // 대뱃살 바·대뱃살 강화: 네모 접시에 비스듬한 대뱃살 세 점
    case 'omakase':
    case 'otoro': {
      roundRect(g, -46, 10, 92, 26, 9);
      g.fill();
      g.fillStyle = dark;
      for (const x of [-26, 0, 26]) {
        g.save();
        g.translate(x, -4);
        g.rotate(-0.35);
        roundRect(g, -10, -22, 20, 40, 7);
        g.fill();
        g.restore();
      }
      g.fillStyle = '#fff';
      for (const x of [-26, 0, 26]) {
        g.save();
        g.translate(x, -4);
        g.rotate(-0.35);
        g.fillRect(-7, -10, 14, 3);
        g.fillRect(-7, 2, 14, 3);
        g.restore();
      }
      if (name === 'otoro') badge(g, '★');
      break;
    }
    // 해체 장인: 요리사 그림에 긴 칼
    case 'cutter': {
      drawIcon(g, 'cook', 0, 0, 100);
      g.fillStyle = '#fff';
      g.save();
      g.translate(30, 10);
      g.rotate(-0.7);
      roundRect(g, -4, -34, 10, 46, 4);
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-4, 10, 10, 16);
      g.restore();
      break;
    }
    // 3단계 왕실 등급: 판매대(꼬치)·식당(그릴)·초밥 바·수출선 그림에 왕관 딱지
    case 'royalstand':
    case 'royaldiner':
    case 'royalsushi':
    case 'royalport': {
      drawIcon(g, ROYAL_ICON[name], 0, 0, 100);
      crownBadge(g);
      break;
    }
    // 쾌속 썰매(id dogsled): 화물 썰매 그림에 '32'
    case 'sled4': {
      drawIcon(g, 'sled3', 0, 0, 100);
      badge(g, String(ECON.kingdom.carryBag4));
      break;
    }
    // 황금 그물: 큰 그물 그림에 별
    case 'goldnet': {
      drawIcon(g, 'net', 0, 0, 100);
      badge(g, '★');
      break;
    }
    // 플라즈마 레이저: 레이저 그림에 배율
    case 'plasma': {
      drawIcon(g, 'laser', 0, 0, 100);
      badge(g, `×${ECON.kingdom.laserMult}`);
      break;
    }
    // 먹이 일꾼: 일꾼 그림에 작은 물고기
    case 'feeder': {
      drawIcon(g, 'worker', 0, 0, 100);
      g.fillStyle = '#fff';
      g.save();
      g.translate(30, -30);
      g.beginPath();
      g.moveTo(-16, 0);
      g.quadraticCurveTo(0, -10, 14, 0);
      g.quadraticCurveTo(0, 10, -16, 0);
      g.fill();
      g.beginPath();
      g.moveTo(12, 0);
      g.lineTo(22, -8);
      g.lineTo(22, 8);
      g.closePath();
      g.fill();
      g.restore();
      break;
    }
    // 얼음 궁전: 가운데 높은 탑과 양옆 탑(뾰족 지붕), 아치 문
    case 'palace': {
      g.fillRect(-36, -2, 72, 42);
      g.fillRect(-12, -30, 24, 30);
      for (const [x, w, top] of [[-40, 18, -14], [22, 18, -14]]) {
        g.fillRect(x, top, w, 54);
        g.beginPath();
        g.moveTo(x - 4, top);
        g.lineTo(x + w / 2, top - 22);
        g.lineTo(x + w + 4, top);
        g.closePath();
        g.fill();
      }
      g.beginPath();
      g.moveTo(-16, -30);
      g.lineTo(0, -56);
      g.lineTo(16, -30);
      g.closePath();
      g.fill();
      g.fillStyle = dark;
      g.beginPath();
      g.moveTo(-9, 40);
      g.lineTo(-9, 22);
      g.arc(0, 22, 9, Math.PI, 0);
      g.lineTo(9, 40);
      g.closePath();
      g.fill();
      break;
    }
    // 왕실 행차: 썰매 위 왕관
    case 'royal': {
      roundRect(g, -40, 6, 80, 22, 8);
      g.fill();
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(-46, 40);
      g.lineTo(40, 40);
      g.quadraticCurveTo(52, 40, 50, 30);
      g.stroke();
      g.fillRect(-30, 26, 7, 14);
      g.fillRect(20, 26, 7, 14);
      g.beginPath();
      g.moveTo(-24, 0);
      g.lineTo(-28, -28);
      g.lineTo(-12, -14);
      g.lineTo(0, -34);
      g.lineTo(12, -14);
      g.lineTo(28, -28);
      g.lineTo(24, 0);
      g.closePath();
      g.fill();
      break;
    }
    // 정어리 배: 배 밑·선실·돛대
    case 'boat': {
      g.beginPath();
      g.moveTo(-46, 6);
      g.lineTo(46, 6);
      g.lineTo(32, 30);
      g.lineTo(-38, 30);
      g.closePath();
      g.fill();
      roundRect(g, -30, -18, 28, 24, 4);
      g.fill();
      g.fillRect(14, -46, 7, 52);
      g.beginPath();
      g.moveTo(21, -42);
      g.lineTo(44, -6);
      g.lineTo(21, -6);
      g.closePath();
      g.fill();
      g.fillStyle = dark;
      g.fillRect(-25, -12, 18, 8);
      g.strokeStyle = '#fff';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(-46, 44);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(-34 + i * 24, 36, -22 + i * 24, 44);
      g.stroke();
      break;
    }
    // 대왕 고래(이벤트 배너 그림)와 고래 감개(4단계 패드: 고래에 감개 북 딱지). 오른쪽을 보는 둥근 고래, 머리 위 물기둥 두 줄기
    case 'whale':
    case 'whalewinch': {
      const winch = name === 'whalewinch';
      // 감개는 고래를 조금 작게 왼쪽 위로(오른쪽 아래에 딱지 자리)
      g.save();
      if (winch) {
        g.translate(-6, -6);
        g.scale(0.86, 0.86);
      }
      // 몸통: 둥근 머리(오른쪽)에서 꼬리자루(왼쪽)로
      g.beginPath();
      g.moveTo(-30, 10);
      g.bezierCurveTo(-26, -18, 6, -26, 30, -12);
      g.bezierCurveTo(46, -2, 46, 22, 28, 27);
      g.bezierCurveTo(8, 33, -18, 30, -30, 10);
      g.closePath();
      g.fill();
      // 꼬리: 자루가 왼쪽 위로 올라가 두 갈래 지느러미
      g.beginPath();
      g.moveTo(-26, 12);
      g.quadraticCurveTo(-40, 6, -40, -8);
      g.quadraticCurveTo(-52, -12, -50, -24);
      g.quadraticCurveTo(-42, -18, -36, -16);
      g.quadraticCurveTo(-34, -26, -22, -30);
      g.quadraticCurveTo(-28, -14, -22, 0);
      g.closePath();
      g.fill();
      // 물기둥 두 줄기와 물방울
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(20, -24);
      g.quadraticCurveTo(14, -38, 4, -42);
      g.stroke();
      g.beginPath();
      g.moveTo(25, -24);
      g.quadraticCurveTo(30, -38, 40, -42);
      g.stroke();
      g.beginPath();
      g.arc(22, -46, 5, 0, 7);
      g.fill();
      // 눈·웃는 입·배 줄
      g.fillStyle = dark;
      g.beginPath();
      g.arc(27, 4, 4.6, 0, 7);
      g.fill();
      g.strokeStyle = dark;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(30, 11, 8, 0.35, 1.9);
      g.stroke();
      g.beginPath();
      g.moveTo(-14, 22);
      g.quadraticCurveTo(8, 30, 22, 25);
      g.stroke();
      g.restore();
      if (winch) {
        // 감개 북 딱지(오른쪽 아래 금 동그라미: 밧줄 감은 북과 손잡이)
        g.fillStyle = '#f6c344';
        g.beginPath();
        g.arc(30, 30, 21, 0, 7);
        g.fill();
        g.fillStyle = '#7a4a2c';
        roundRect(g, 17, 22, 26, 16, 5);
        g.fill();
        g.strokeStyle = '#f2dcb0';
        g.lineWidth = 2.6;
        for (const x of [23, 29, 35]) {
          g.beginPath();
          g.moveTo(x, 23);
          g.lineTo(x, 37);
          g.stroke();
        }
        g.strokeStyle = '#7a4a2c';
        g.lineWidth = 3.4;
        g.beginPath();
        g.moveTo(43, 30);
        g.lineTo(48, 30);
        g.lineTo(48, 22);
        g.stroke();
      }
      break;
    }
    default: {
      const f = ICON_EXTRA.get(name);
      if (f) f(g, { drawIcon, badge, crownBadge, roundRect, dark });
      break;
    }
  }
  g.restore();
}

// 잠긴 패드의 오른쪽 위 자물쇠 딱지
function lockBadge(g, x, y) {
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(34,36,42,0.92)';
  g.beginPath();
  g.arc(0, 0, 21, 0, 7);
  g.fill();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-7, 0);
  g.lineTo(-7, -4);
  g.arc(0, -4, 7, Math.PI, 0);
  g.lineTo(7, 0);
  g.stroke();
  g.fillStyle = '#f6c344';
  roundRect(g, -11, -1, 22, 16, 4);
  g.fill();
  g.fillStyle = 'rgba(34,36,42,0.92)';
  g.beginPath();
  g.arc(0, 6, 2.6, 0, 7);
  g.fill();
  g.restore();
}

// 잠금 문구가 한 줄에 다 들어가지 않으면 가운데에 가까운 ' · '에서 두 줄로 나눈다
function lockLines(g, text, max) {
  g.font = `28px ${FONT}`;
  if (g.measureText(text).width <= max) return [text];
  const parts = text.split(' · ');
  if (parts.length < 2) return [text];
  let best = 1;
  let diff = Infinity;
  for (let i = 1; i < parts.length; i++) {
    const d = Math.abs(g.measureText(parts.slice(0, i).join(' · ')).width - g.measureText(parts.slice(i).join(' · ')).width);
    if (d < diff) {
      diff = d;
      best = i;
    }
  }
  return [parts.slice(0, best).join(' · '), parts.slice(best).join(' · ')];
}

// 바닥 해금 패드: 네 귀퉁이 괄호 + 아이콘 + 남은 가격, 돈이 들어가면 아래부터 채워진다
// look(생략 가능): { bg, edge } 살 수 없을 때의 바탕색과 귀퉁이 괄호 색(강화 패드: 사라지지 않는 패드라 보통 패드와 다르게 칠한다)
export class PadSkin {
  constructor(icon, look = null) {
    this.icon = icon;
    this.look = look;
    [this.canvas, this.g] = makeCanvas(256, 256);
    this.texture = canvasTexture(this.canvas);
    this.last = '';
  }

  // lock: 조건이 남아 아직 돈을 받지 않는 패드면 가격 밑에 보일 한 줄(예: '미식가 2/6 · 주문 1/3'), 아니면 null.
  // 잠긴 패드는 돈이 넉넉해도 초록으로 칠하지 않는다(살 수 있는 것처럼 보이면 아이가 그 위에서 기다린다)
  // tag: 패드 위쪽 띠 글('추천'·'목표'), 없으면 null
  draw(progress, remaining, affordable, lock = null, tag = null) {
    const locked = lock !== null && lock !== undefined;
    const key = `${Math.round(progress * 200)}|${remaining}|${affordable}|${locked ? `L${lock}` : '-'}|${tag || ''}`;
    if (key === this.last) return;
    this.last = key;
    const g = this.g;
    const open = affordable && !locked;
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = open ? 'rgba(46,112,74,0.58)' : this.look ? this.look.bg : 'rgba(66,64,70,0.52)';
    roundRect(g, 22, 22, 212, 212, 30);
    g.fill();
    if (progress > 0) {
      g.save();
      roundRect(g, 26, 26, 204, 204, 30);
      g.clip();
      g.fillStyle = 'rgba(79,209,124,0.9)';
      const hh = 204 * progress;
      g.fillRect(26, 230 - hh, 204, hh);
      g.restore();
    }
    // 귀퉁이 괄호: 짙은 테두리 위에 흰 선을 겹쳐 밝은 바닥에서도 어두운 바닥에서도 또렷하게
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const L = 54;
    const P = 15;
    for (const [w, col] of [[24, 'rgba(34,36,42,0.92)'], [13, open ? '#dfffe9' : this.look ? this.look.edge : '#ffffff']]) {
      g.strokeStyle = col;
      g.lineWidth = w;
      for (const [x, y, sx, sy] of [[P, P, 1, 1], [256 - P, P, -1, 1], [P, 256 - P, 1, -1], [256 - P, 256 - P, -1, -1]]) {
        g.beginPath();
        g.moveTo(x, y + sy * L);
        g.lineTo(x, y + sy * 16);
        g.quadraticCurveTo(x, y, x + sx * 16, y);
        g.lineTo(x + sx * L, y);
        g.stroke();
      }
    }
    // 잠금 문구가 있으면 아이콘과 가격을 줄여 위로 올리고, 남는 아래 칸에 문구를 한두 줄 쓴다
    const lines = locked && String(lock) ? lockLines(g, String(lock), 196) : [];
    const lay = !locked ? { iy: 96, is: 100, py: 200, pf: 58 } : lines.length > 1 ? { iy: 74, is: 72, py: 142, pf: 46 } : { iy: 84, is: 84, py: 160, pf: 50 };
    drawIcon(g, this.icon, 128, lay.iy, lay.is);
    if (locked) lockBadge(g, 203, 57);
    // 추천·목표 띠: 위쪽 가운데 금색 리본(처음 하는 사람이 바닥에서 '이것부터'를 바로 찾게)
    if (tag) {
      // 폰에서 패드가 70~90px로 보여서 띠 글씨는 패드 높이의 1/7쯤(34px)은 돼야 읽힌다
      g.save();
      g.font = `34px ${FONT}`;
      const tw = g.measureText(tag).width;
      const rw = tw + 60;
      g.fillStyle = 'rgba(40,24,20,0.88)';
      roundRect(g, 128 - rw / 2 - 5, 0, rw + 10, 54, 24);
      g.fill();
      g.fillStyle = '#f6c344';
      roundRect(g, 128 - rw / 2, 4, rw, 46, 21);
      g.fill();
      g.fillStyle = '#17324d';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      // 별
      g.beginPath();
      const sx = 128 - rw / 2 + 25;
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 7 : 15;
        g.lineTo(sx + Math.cos(a) * r, 27 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      g.fillText(tag, sx + 21, 28);
      g.restore();
    }
    // 가격은 지폐 아이콘과 숫자로 그린다. 4~6단계의 큰 값도 멀리서 읽히게 백만 달러부터 줄여 쓴다.
    const label = moneyNum(remaining, true);
    g.font = `${lay.pf}px ${FONT}`;
    g.textBaseline = 'middle';
    let w = g.measureText(label).width;
    // 칸(196)보다 긴 값은 글자를 줄인다
    if (w > 196) {
      g.font = `${Math.max(28, Math.floor((lay.pf * 196) / w))}px ${FONT}`;
      w = g.measureText(label).width;
    }
    const bx = 128 - (w + 40) / 2;
    g.save();
    g.translate(bx + 14, lay.py - 4);
    g.rotate(-0.2);
    g.fillStyle = '#2f8a4b';
    roundRect(g, -16, -11, 32, 22, 4);
    g.fill();
    g.fillStyle = '#7fe08f';
    roundRect(g, -14, -9, 28, 18, 3);
    g.fill();
    g.restore();
    g.textAlign = 'left';
    g.lineWidth = 10;
    g.strokeStyle = 'rgba(40,24,20,0.85)';
    g.strokeText(label, bx + 38, lay.py);
    g.fillStyle = '#ffffff';
    g.fillText(label, bx + 38, lay.py);
    if (lines.length) {
      g.textAlign = 'center';
      g.lineWidth = 8;
      const ys = lines.length > 1 ? [184, 214] : [210];
      lines.forEach((line, i) => {
        // 이름이 긴 문구는 칸 폭(196)에 맞춰 글자를 줄인다(16px 아래로는 줄이지 않는다)
        g.font = `28px ${FONT}`;
        const lw = g.measureText(line).width;
        const size = Math.max(16, Math.min(28, Math.floor((28 * 196) / Math.max(1, lw))));
        g.font = `${size}px ${FONT}`;
        g.strokeStyle = 'rgba(40,24,20,0.85)';
        g.strokeText(line, 128, ys[i]);
        g.fillStyle = '#ffe08a';
        g.fillText(line, 128, ys[i]);
      });
    }
    this.texture.needsUpdate = true;
  }
}

