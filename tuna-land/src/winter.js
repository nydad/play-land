// 눈 지형 노멀맵(잔물결 + 알갱이).
import * as THREE from 'three';
import { makeCanvas } from './textures.js';
import { fbm2 } from './noise.js';

// 높이 캔버스 → 노멀맵(선형 색공간)
function normalFromHeight(src, strength = 2) {
  const w = src.width;
  const h = src.height;
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, g] = makeCanvas(w, h);
  const out = g.createImageData(w, h);
  const H = (x, y) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      out.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      out.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function snowNormalTexture() {
  const N = 128;
  const [c, g] = makeCanvas(N, N);
  const img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      // 이어 붙는 알갱이: 원 둘(가로·세로)을 도는 fbm. 큰 결은 셰이더가 따로 그린다(render/ground.js dressSnow)
      const u = (x / N) * Math.PI * 2;
      const v = (y / N) * Math.PI * 2;
      const n = fbm2(Math.cos(u) * 7 + Math.cos(v) * 5 + 20, Math.sin(u) * 7 + Math.sin(v) * 5 + 20, 4) * 0.6 + fbm2(Math.cos(u + v) * 13 + 40, Math.sin(u - v) * 13 + 40, 2) * 0.4;
      const k = Math.max(0, Math.min(255, n * 255));
      const i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = k;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return normalFromHeight(c, 3.5);
}
