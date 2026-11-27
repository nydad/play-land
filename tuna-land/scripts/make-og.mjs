// 링크 미리보기 그림(public/og.jpg, 1200×630)을 실제 게임 화면으로 굽는다.
// 사용: npm run build && node scripts/make-og.mjs      (WebGL을 CPU로 그리니 한 번에 하나만 돌릴 것)
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
page.setDefaultTimeout(300000); // 후반 장면은 CPU 렌더링으로 한 프레임이 초 단위다
await page.goto(pathToFileURL(path.resolve('dist/index.html')).href + '?nosave&fixed', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.tunaDock, null, { timeout: 180000 });
await page.evaluate(async () => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  g.tut = 4;
  // 설비와 인파가 다 들어찬 후반 장면
  for (const id of ['armA', 'sled', 'worker1', 'netA', 'laserA', 'boots', 'expand1', 'tableB', 'lineB', 'armB', 'worker2', 'flags']) g.unlock(id, false);
  T.bot(true);
  g.simulate(45);
  T.bot(false);
  T.teleport(0.6, -1.2);
  g.simulate(0.2);
  g.paused = true;
  // 게임 화면 위에 제목만 얹는다
  document.getElementById('hud').style.display = 'none';
  document.getElementById('labels').style.display = 'none';
  const start = document.getElementById('start');
  start.hidden = false;
  start.querySelector('.start-bottom').style.display = 'none';
  start.querySelector('.logo').style.marginTop = '5vh';
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
});
await page.waitForTimeout(2500);
await page.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 88, timeout: 300000 });
await browser.close();
console.log('public/og.jpg');
