// play land 허브 카드의 배너 public/logo.webp(1120×550, 배경 투명)를 굽는다.
// 게임에서 슝달이와 뒤쫓는 맞수 둘을 3D로 찍고, 그 위에 글자(Jua)와 눈송이를 얹는다.
// 사용: npm run build && node scripts/make-logo.mjs   (python3와 Pillow가 PNG를 WebP로 바꾼다)
// 크로미움은 AG_CHROMIUM(없으면 /opt/pw-browsers/chromium, 그것도 없으면 playwright 것).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist/index.html');
if (!fs.existsSync(dist)) throw new Error('dist/index.html이 없어요. 먼저 npm run build');
const font = fs.readFileSync(path.join(root, '../acorn-guard/public/jua.woff2')).toString('base64');
const executablePath = process.env.AG_CHROMIUM || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

// 1. 슝달이 사진(투명 배경)
const game = await browser.newPage({ viewport: { width: 600, height: 600 } });
await game.goto(pathToFileURL(dist).href);
await game.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 60000 });
await game.waitForTimeout(500);
const otter = await game.evaluate(() => {
  const g = window.__swoosh, v = g.view;
  const rs = g.titleRace.riders;
  const W = 900, H = 760;
  const canvas = document.createElement('canvas');
  const r = new v.renderer.constructor({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(W, H, false);
  r.setClearColor(0x000000, 0);
  r.toneMapping = v.renderer.toneMapping;
  r.toneMappingExposure = 1.05;
  const scene = new v.scene.constructor();
  const hemi = v.hemi.clone();
  hemi.color.set('#eef6ff');
  hemi.groundColor.set('#a9b8d8');
  hemi.intensity = 2.2;
  const sun = v.sun.clone();
  sun.castShadow = false;
  sun.color.set('#fff4e0');
  sun.intensity = 2.6;
  sun.position.set(-3, 6, -4);
  scene.add(hemi, sun, sun.target);
  // 슝달이(오른쪽 앞, 만세)와 왼쪽 뒤에서 쫓아오는 펭펭·여울. 자리는 카메라 기준(r: 화면 오른쪽, d: 안쪽)으로 잡는다
  const at = (rr, d) => [-0.8 * rr + 0.6 * d, 0.6 * rr + 0.8 * d];
  const pose = [
    { rd: rs[0], r: 0, d: 0, y: 0, yaw: 0.95, tilt: [-0.1, 0, -0.1], cheer: true },
    { rd: rs.find((x) => x.info?.kind === 'penguin'), r: -1.6, d: 2.1, y: -0.2, yaw: 0.85, tilt: [-0.05, 0, 0.15] },
    { rd: rs.find((x) => x.info?.kind === 'fox'), r: -3.0, d: 4.3, y: -0.4, yaw: 0.9, tilt: [-0.05, 0, -0.15] },
  ];
  for (const p of pose) {
    const hv = v.viewOf(p.rd);
    if (!hv) continue;
    v.scene.remove(hv.root);
    scene.add(hv.root);
    const [x, z] = at(p.r, p.d);
    hv.root.position.set(x, p.y, z);
    hv.root.rotation.set(0, p.yaw, 0);
    hv.tilt.rotation.set(...p.tilt);
    hv.body.rotation.set(0, 0, 0);
    hv.body.scale.set(1, 1, 1);
    hv.body.position.set(0, 0, 0);
    const [aL, aR] = hv.arms;
    if (p.cheer) { aL.rotation.set(-2.75, 0, -0.5); aR.rotation.set(-2.45, 0, 0.55); }
    else { aL.rotation.set(0.6, 0, -0.5); aR.rotation.set(0.5, 0, 0.5); }
    if (hv.flap) hv.flap.rotation.set(0.5, 0, 0);
  }
  const cam = v.camera.clone();
  cam.fov = 32;
  cam.aspect = W / H;
  const [cx, cz] = at(0, -5.2), [lx, lz] = at(-1.0, 1.2);
  cam.position.set(cx, 2.4, cz);
  cam.lookAt(lx, 0.6, lz);
  cam.updateProjectionMatrix();
  r.render(scene, cam);
  return canvas.toDataURL('image/png');
});
await game.close();

// 2. 배너
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Jua; src: url(data:font/woff2;base64,${font}) format('woff2'); }
html, body { margin: 0; background: transparent; }
.b { position: relative; width: 1120px; height: 550px; font-family: Jua; overflow: hidden; }
.otter { position: absolute; right: -8px; top: -58px; width: 620px; filter: drop-shadow(0 10px 6px rgba(20, 40, 90, 0.28)); }
.ribbon { position: absolute; left: 70px; top: 120px; padding: 10px 34px 14px; background: linear-gradient(#ffe27a, #ffbf2e);
  border: 6px solid #1e2a5a; border-radius: 22px; transform: rotate(-5deg); font-size: 50px; color: #1e2a5a; box-shadow: 0 8px 0 #1e2a5a; }
.title { position: absolute; left: 34px; bottom: 34px; display: flex; gap: 18px; align-items: flex-end; }
.title span { position: relative; display: block; font-size: 236px; line-height: 0.9; color: #fff8ea;
  -webkit-text-stroke: 26px #1e2a5a; paint-order: stroke fill;
  text-shadow: 0 16px 0 #1e2a5a, 0 24px 18px rgba(10, 20, 60, 0.35); }
.title span.y { color: #ffd86b; transform: rotate(-3deg) translateY(-6px); }
.title span::after { content: attr(data-t); position: absolute; inset: 0; color: transparent;
  background: linear-gradient(#ffffff 0 22%, transparent 22.5%); -webkit-background-clip: text; background-clip: text; -webkit-text-stroke: 0; text-shadow: none; opacity: 0.95; }
.flake { position: absolute; width: var(--s); height: var(--s); }
</style><div class="b">
<img class="otter" src="${otter}">
<div class="ribbon">눈썰매 레이스!</div>
<div class="title"><span data-t="슝달">슝달</span><span class="y" data-t="썰매">썰매</span></div>
${[[520, 44, 46, 10], [1010, 470, 58, -12], [560, 210, 34, 20], [44, 40, 52, 8], [300, 60, 30, -20], [1070, 56, 36, 30]].map(([x, y, s, a]) => `
<svg class="flake" style="left:${x}px;top:${y}px;--s:${s}px;transform:rotate(${a}deg)" viewBox="-12 -12 24 24"><g stroke="#1e2a5a" stroke-width="5.4" stroke-linecap="round">${[0, 60, 120].map((d) => `<line x1="0" y1="-10" x2="0" y2="10" transform="rotate(${d})"/>`).join('')}</g><g stroke="#ffffff" stroke-width="2.6" stroke-linecap="round">${[0, 60, 120].map((d) => `<line x1="0" y1="-10" x2="0" y2="10" transform="rotate(${d})"/>`).join('')}</g></svg>`).join('')}
</div>`;
const page = await browser.newPage({ viewport: { width: 1120, height: 550 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(200);
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'swoosh-logo-')), 'logo.png');
await page.locator('.b').screenshot({ path: tmp, omitBackground: true });
await browser.close();
const out = path.join(root, 'public/logo.webp');
const py = spawnSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=88, method=6)', tmp, out], { stdio: 'inherit' });
if (py.status !== 0) throw new Error('WebP 변환 실패(python3 + Pillow)');
console.log(`public/logo.webp ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
