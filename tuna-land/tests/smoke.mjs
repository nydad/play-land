// HTTP 호스트에서 아이콘, 매니페스트, 미리보기와 게임의 첫 진행을 확인한다.
// 사용: node tests/smoke.mjs <url> [--headers]
// Firebase에서는 --headers를 붙인다. GitHub Pages나 vite preview에서는 옵션을 생략한다.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const url = (process.argv[2] || 'http://127.0.0.1:5000').replace(/\/$/, '');
const headers = process.argv.slice(3).includes('--headers');
let fails = 0;
const check = (name, ok, detail = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// 동작 줄이기: 숨 쉬듯 움직이는 시작 버튼을 Playwright가 멈춘 요소로 보지 않아 클릭을 끝없이 기다린다
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
const page = await ctx.newPage();
page.setDefaultTimeout(240000);
const errors = [];
const rtdbRequests = [];
page.on('request', (r) => {
  const host = new URL(r.url()).hostname;
  if (host === 'firebasedatabase.app' || host.endsWith('.firebasedatabase.app')) rtdbRequests.push(r.url());
});
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`[console] ${m.text()}`);
});
page.on('requestfailed', (r) => errors.push(`[requestfailed] ${r.url()} ${r.failure() ? r.failure().errorText : ''}`));

const res = await page.goto(`${url}/?nosave&fixed`, { waitUntil: 'domcontentloaded' });
check('문서가 200으로 온다', res.status() === 200, res.status());

for (const f of ['icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest', 'og.jpg', 'logo.webp']) {
  const r = await ctx.request.get(`${url}/${f}`);
  check(`/${f}`, r.status() === 200, `${r.status()} ${r.headers()['content-type'] || ''}`);
}
const head = await page.evaluate(() => ({
  icon: !!document.querySelector('link[rel="icon"]'),
  manifest: !!document.querySelector('link[rel="manifest"]'),
  csp: document.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content || '',
  ogUrl: document.querySelector('meta[property="og:url"]')?.content,
  ogImage: document.querySelector('meta[property="og:image"]')?.content,
  title: document.title,
}));
check('아이콘·매니페스트가 문서에 연결돼 있다', head.icon && head.manifest);
check('미리보기 주소·문서 제목이 맞다', head.ogUrl === 'https://tuna-land.web.app/' && head.ogImage === 'https://tuna-land.web.app/og.jpg' && head.title === '참치랜드');
check('메타 CSP가 연결을 같은 출처로 제한한다', /(^|;)\s*connect-src 'self'\s*(;|$)/.test(head.csp) && !/firebasedatabase/i.test(head.csp), head.csp);
if (headers) {
  const h = res.headers();
  check('CSP 헤더에 메타 정책과 frame-ancestors가 들어 있다', !!head.csp && h['content-security-policy'] === `${head.csp}; frame-ancestors 'self'`, h['content-security-policy']);
  check('nosniff·referrer 정책이 붙어 있다', h['x-content-type-options'] === 'nosniff' && !!h['referrer-policy']);
  check('문서는 매번 재검증한다(no-cache)', (h['cache-control'] || '').includes('no-cache'), h['cache-control']);
}

await page.waitForFunction(() => window.tunaDock, null, { timeout: 180000 });
await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 60000 });
await page.click('#btn-start');
await page.waitForTimeout(1500);
const state = await page.evaluate(() => {
  const T = window.tunaDock;
  T.teleport(1.7, -6.85);
  T.game.simulate(12);
  return { started: T.game.started, caught: T.game.stats.caught, font: document.fonts ? document.fonts.check('20px Jua') : null };
});
check('시작하고 참치를 잡는다', state.started && state.caught > 0, JSON.stringify(state));
await page.waitForTimeout(1000);
check('RTDB 요청 없음', rtdbRequests.length === 0, rtdbRequests.join(' | '));
check('콘솔 에러·CSP 위반·실패한 요청 없음', errors.length === 0, errors.slice(0, 5).join(' | '));
await browser.close();
console.log(fails ? `FAIL ${fails}` : 'PASS');
process.exit(fails ? 1 : 0);
