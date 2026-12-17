// 무늬(텍스처)를 코드로 만든다: 몽글몽글 눈(노멀 맵), 물결, 구름, 패드 화살표, 건물 벽, 나무 판자, 숫자 칸.
import * as THREE from 'three';

const cache = new Map();
const once = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

export function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 높이 표 → 노멀 맵(가장자리가 이어지게 감는다)
function heightToNormal(H, N, strength) {
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const l = H[y * N + ((x - 1 + N) % N)], r = H[y * N + ((x + 1) % N)];
      const d = H[((y - 1 + N) % N) * N + x], u = H[((y + 1) % N) * N + x];
      let nx = (l - r) * strength, ny = (d - u) * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len; nz /= len;
      const i = (y * N + x) * 4;
      data[i] = (nx * 0.5 + 0.5) * 255;
      data[i + 1] = (ny * 0.5 + 0.5) * 255;
      data[i + 2] = (nz * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// 눈밭: 부드러운 작은 둔덕을 겹쳐 쌓은 높이(바람에 다져진 눈) + 잔 알갱이
export function snowNormal(N = 512) {
  return once(`snow${N}`, () => {
    const H = new Float32Array(N * N);
    const r = rand(77);
    const bump = (cx, cy, rad, hgt, max) => {
      const x0 = Math.floor(cx - rad), x1 = Math.ceil(cx + rad), y0 = Math.floor(cy - rad), y1 = Math.ceil(cy + rad);
      for (let y = y0; y <= y1; y++) {
        const yy = ((y % N) + N) % N;
        const dy = y - cy;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          const q = 1 - (dx * dx + dy * dy) / (rad * rad);
          if (q <= 0) continue;
          const i = yy * N + (((x % N) + N) % N);
          const h = hgt * q * q;
          if (max) H[i] = Math.max(H[i], h); else H[i] += h;
        }
      }
    };
    const k = N / 512;
    for (let n = 0; n < 900; n++) bump(r() * N, r() * N, (10 + r() * 22) * k, 3 + r() * 4, false);
    for (let n = 0; n < 2600; n++) bump(r() * N, r() * N, (3 + r() * 6) * k, 1.2 + r() * 1.5, false);
    for (let i = 0; i < N * N; i++) H[i] += r() * 0.5;
    return heightToNormal(H, N, 0.09 * (512 / N));
  });
}
// 파우더(썰매 자국 둑): 작은 공을 겹친 콜리플라워
export function powderNormal(N = 256) {
  return once(`powder${N}`, () => {
    const H = new Float32Array(N * N);
    const r = rand(91);
    const blobs = Math.round(N * N / 60);
    for (let n = 0; n < blobs; n++) {
      const cx = r() * N, cy = r() * N;
      const rad = (2.5 + r() * 6) * (N / 256);
      const hgt = rad * (0.6 + r() * 0.3);
      const x0 = Math.floor(cx - rad), x1 = Math.ceil(cx + rad), y0 = Math.floor(cy - rad), y1 = Math.ceil(cy + rad);
      for (let y = y0; y <= y1; y++) {
        const yy = ((y % N) + N) % N;
        const dy = y - cy;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx;
          const q = rad * rad - dx * dx - dy * dy;
          if (q <= 0) continue;
          const h = hgt * Math.sqrt(q) / rad;
          const i = yy * N + (((x % N) + N) % N);
          if (h > H[i]) H[i] = h;
        }
      }
    }
    for (let i = 0; i < N * N; i++) H[i] += r() * 0.25;
    return heightToNormal(H, N, 0.22 * (256 / N));
  });
}

// 잔잔한 물결(물·얼음 반사에)
export function waveNormal(N = 256) {
  return once(`wave${N}`, () => {
    const H = new Float32Array(N * N);
    const r = rand(5);
    const waves = Array.from({ length: 14 }, () => ({ kx: Math.round((r() - 0.5) * 10), ky: Math.round((r() - 0.5) * 10), a: 0.5 + r(), p: r() * 6.28 }));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let h = 0;
      for (const w of waves) h += w.a * Math.sin(((w.kx * x + w.ky * y) / N) * Math.PI * 2 + w.p);
      H[y * N + x] = h;
    }
    return heightToNormal(H, N, 1.6);
  });
}

function canvasTex(w, h, draw, { repeat = false, srgb = true } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// 둥근 빛 점(입자)
export function dotTexture() {
  return once('dot', () => canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(255,255,255,0.75)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  }, { srgb: false }));
}
export function starTexture() {
  return once('star', () => canvasTex(64, 64, (g) => {
    g.translate(32, 32);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    for (let k = 0; k < 4; k++) {
      g.rotate(Math.PI / 4);
      g.beginPath();
      g.ellipse(0, 0, 30, k % 2 ? 3 : 5, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.arc(0, 0, 7, 0, Math.PI * 2);
    g.fill();
  }, { srgb: false }));
}
// 몽실 구름
export function cloudTexture() {
  return once('cloud', () => canvasTex(256, 128, (g) => {
    const r = rand(9);
    for (let k = 0; k < 26; k++) {
      const x = 40 + r() * 176, y = 70 - Math.sin(((x - 40) / 176) * Math.PI) * 30 + r() * 20;
      const rad = 18 + r() * 26;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)');
      gr.addColorStop(0.6, 'rgba(255,255,255,0.55)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
    }
  }, { srgb: false }));
}

// 가속 패드: 노란 바탕에 굵은 화살표 둘(앞이 v 위쪽)
export function chevronTexture(gold = false) {
  return once(`chev${gold}`, () => canvasTex(128, 256, (g, w, h) => {
    const base = gold ? '#ffcf3a' : '#ffc93c';
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.fillStyle = gold ? '#fff4b8' : '#ffe27a';
    g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = base;
    g.fillRect(14, 14, w - 28, h - 28);
    g.fillStyle = gold ? '#a0560a' : '#7a4a10';
    for (const y of [70, 150]) {
      g.beginPath();
      g.moveTo(18, y + 40);
      g.lineTo(w / 2, y);
      g.lineTo(w - 18, y + 40);
      g.lineTo(w - 18, y + 70);
      g.lineTo(w / 2, y + 30);
      g.lineTo(18, y + 70);
      g.closePath();
      g.fill();
    }
  }));
}

// 결승 착지 칸 숫자
export function multTexture(m) {
  const colors = { 1: '#8fb8ff', 2: '#58d0ff', 3: '#5be3a4', 4: '#ffcf3a', 5: '#ff6a8a' };
  return once(`mult${m}`, () => canvasTex(256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '900 96px Jua, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 14;
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.strokeText(`x${m}`, w / 2, h / 2 + 6);
    g.fillStyle = colors[m];
    g.fillText(`x${m}`, w / 2, h / 2 + 6);
  }));
}
export function labelTexture(text, { bg = '#ff5a4f', fg = '#ffffff', w = 512, h = 128, size = 80 } = {}) {
  return once(`label${text}${bg}`, () => canvasTex(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, 0, w, h * 0.45);
    g.font = `${size}px Jua, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = fg;
    g.fillText(text, w / 2, h / 2 + 4);
  }));
}
export function checkerTexture() {
  return once('checker', () => canvasTex(256, 64, (g, w, h) => {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? '#1d2233' : '#ffffff';
      g.fillRect(x * 32, y * 32, 32, 32);
    }
  }));
}

// 건물 벽: 벽돌·회반죽 + 창문(저녁이면 몇 개는 불이 켜진다). 한 장이 3층 × 4칸
export function facadeTexture(style = 0) {
  return once(`facade${style}`, () => canvasTex(256, 256, (g, w, h) => {
    const walls = ['#c9a27c', '#b5564a', '#d8cdb8', '#8fa7b8'];
    const r = rand(13 + style);
    g.fillStyle = walls[style % 4];
    g.fillRect(0, 0, w, h);
    // 벽돌 결
    if (style === 1) {
      for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < w; x += 16) {
        g.fillStyle = `rgba(${90 + r() * 40},${30 + r() * 20},${25 + r() * 15},${0.25 + r() * 0.2})`;
        g.fillRect(x + 1, y + 1, 14, 6);
      }
    } else {
      for (let k = 0; k < 400; k++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.05})`;
        g.fillRect(r() * w, r() * h, 2 + r() * 6, 2 + r() * 6);
      }
    }
    // 층 띠
    g.fillStyle = 'rgba(255,255,255,0.18)';
    for (let f = 0; f < 3; f++) g.fillRect(0, f * 85 + 80, w, 5);
    for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) {
      const x = c * 64 + 16, y = f * 85 + 20;
      const lit = r() < 0.35;
      g.fillStyle = '#efe6d8';
      g.fillRect(x - 4, y - 4, 40, 54);
      g.fillStyle = lit ? '#ffd27a' : '#3d4d63';
      g.fillRect(x, y, 32, 46);
      if (!lit) {
        g.fillStyle = 'rgba(180,215,255,0.35)';
        g.fillRect(x, y, 32, 14);
      }
      g.fillStyle = '#efe6d8';
      g.fillRect(x + 14, y, 4, 46);
      g.fillRect(x, y + 20, 32, 3);
    }
  }, { repeat: true }));
}
// 나무 판자(다리·점프대·헛간 문)
export function plankTexture() {
  return once('plank', () => canvasTex(128, 128, (g, w, h) => {
    const r = rand(3);
    for (let k = 0; k < 8; k++) {
      const y = k * 16;
      g.fillStyle = `hsl(${26 + r() * 8}, ${45 + r() * 12}%, ${38 + r() * 12}%)`;
      g.fillRect(0, y, w, 16);
      g.fillStyle = 'rgba(40,20,10,0.5)';
      g.fillRect(0, y + 15, w, 1);
      for (let q = 0; q < 6; q++) {
        g.fillStyle = `rgba(60,30,10,${0.1 + r() * 0.15})`;
        g.fillRect(r() * w, y + 2 + r() * 12, 10 + r() * 40, 1);
      }
    }
  }, { repeat: true }));
}
