// 브라우저로 게임을 열어 화면 흐름(시작·지도·가게·출발 신호·경주·멈춤·결과·별·끝없는 비탈·옛 저장 옮기기)과 봇 한 판을 확인한다.
// 사용: node tests/smoke.mjs [url]
//   주소가 없으면 dist/를 vite preview로 띄운다(먼저 npm run build).
//   SHOTS=<폴더>면 화면을 찍어 둔다. 크로미움은 AG_CHROMIUM(없으면 /opt/pw-browsers/chromium, 그것도 없으면 playwright 것).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const KEY = 'swoosh-otter-save-v1';
const shots = process.env.SHOTS || '';
if (shots) mkdirSync(shots, { recursive: true });

let fails = 0;
const check = (name, ok, detail = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
};

// 서버
let server = null;
let url = (process.argv[2] || '').replace(/\/$/, '');
if (!url) {
  if (!existsSync(join(root, 'dist/index.html'))) {
    console.error('dist/index.html이 없어요. 먼저 npm run build');
    process.exit(2);
  }
  const port = 4391;
  server = spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(port), '--strictPort'], { cwd: root, stdio: 'ignore' });
  url = `http://127.0.0.1:${port}`;
  for (let k = 0; k < 100; k++) {
    try { if ((await fetch(`${url}/`)).ok) break; } catch { /* 아직 */ }
    await new Promise((r) => setTimeout(r, 150));
  }
}

const executablePath = process.env.AG_CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const browser = await chromium.launch({ executablePath, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [];
const watch = (page, tag) => {
  page.on('pageerror', (e) => errors.push(`[${tag} pageerror] ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${tag} console] ${m.text()}`); });
  page.on('requestfailed', (r) => errors.push(`[${tag} requestfailed] ${r.url()} ${r.failure()?.errorText || ''}`));
};
const shot = async (page, name) => { if (shots) await page.screenshot({ path: join(shots, `${name}.png`) }); };
const visible = (page, id) => page.evaluate((i) => {
  const el = document.getElementById(i);
  if (!el || el.hidden) return false;
  const cs = getComputedStyle(el), r = el.getBoundingClientRect();
  return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
}, id);
const waitShown = (page, id, timeout = 20000) => page.waitForFunction((i) => { const el = document.getElementById(i); return el && !el.hidden; }, id, { timeout, polling: 100 });
const game = (page, fn, arg) => page.evaluate(fn, arg);
const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);

try {
  // ── 1. 휴대폰: 처음 여는 사람
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: false });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  watch(page, 'phone');
  const res = await page.goto(`${url}/`, { waitUntil: 'domcontentloaded' });
  check('문서가 200으로 온다', res.status() === 200, res.status());
  for (const f of ['icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest', 'logo.webp']) {
    const r = await ctx.request.get(`${url}/${f}`);
    check(`/${f}`, r.status() === 200, `${r.status()} ${r.headers()['content-type'] || ''}`);
  }
  const man = await (await ctx.request.get(`${url}/manifest.webmanifest`)).json().catch(() => null);
  check('매니페스트 이름과 아이콘', man?.name === '슝달 썰매' && man.icons?.length >= 2, man?.name);
  const head = await page.evaluate(() => ({
    title: document.title,
    csp: document.querySelector('meta[http-equiv="Content-Security-Policy" i]')?.content || '',
    manifest: document.querySelectorAll('link[rel="manifest"]').length,
    touch: document.querySelectorAll('link[rel="apple-touch-icon"]').length,
    appTitle: document.querySelectorAll('meta[name="apple-mobile-web-app-title"]').length,
  }));
  check('문서 제목', head.title === '슝달 썰매', head.title);
  check('CSP가 연결을 같은 출처로 묶는다', /connect-src 'self'/.test(head.csp), head.csp);
  check('허브가 바꿔 쓰는 머리 태그가 하나씩', head.manifest === 1 && head.touch === 1 && head.appTitle === 1);

  await waitShown(page, 'title');
  await page.waitForFunction(() => !document.body.classList.contains('boot') && window.__swoosh?.state === 'title');
  check('시작 화면이 뜬다', await visible(page, 'title'));
  check('혼자 열면 play land 버튼이 없다', (await page.$$('.hub-back')).length === 0);
  check('처음엔 별 0개', (await page.textContent('#title-stars')).trim().startsWith('0'), await page.textContent('#title-stars'));
  await page.waitForTimeout(800);
  await shot(page, 'phone-title');

  // 끝없는 비탈은 잠겨 있다
  await page.click('#btn-endless');
  await page.waitForTimeout(150);
  check('잠긴 끝없는 비탈을 누르면 알려 준다', (await page.textContent('#toast')).includes('1-5'));

  // 지도
  await page.click('#btn-map');
  await waitShown(page, 'map');
  const nStage = await page.$$eval('#worlds .stage', (b) => b.length);
  const nLock = await page.$$eval('#worlds .stage.lock', (b) => b.length);
  check('지도에 스테이지 20개, 처음엔 19개가 잠김', nStage === 20 && nLock === 19, `${nStage}/${nLock}`);
  await shot(page, 'phone-map');
  await page.click('#map [data-back]');
  await waitShown(page, 'title');

  // 가게
  await page.click('#btn-shop');
  await waitShown(page, 'shop');
  const nSled = await page.$$eval('#shop-sleds .sled', (b) => b.length);
  const pics = await page.$$eval('#shop-sleds img.pic', (im) => im.filter((i) => i.src.startsWith('data:image/png')).length);
  check('썰매 10개와 그림', nSled === 10 && pics === 10, `${nSled} / 그림 ${pics}`);
  check('처음엔 파랑 원반을 타고 있다', (await page.$$eval('#shop-sleds .sled.sel', (b) => b.length)) === 1);
  await page.click('#shop-sleds .sled:nth-child(2)');
  await page.waitForTimeout(100);
  check('조개가 모자라면 알려 준다', (await page.textContent('#toast')).includes('더 있어야'));
  await page.click('#shop-sleds .sled:nth-child(10)');
  await page.waitForTimeout(100);
  check('별 썰매는 별이 모자라면 알려 준다', (await page.textContent('#toast')).includes('별'));
  await shot(page, 'phone-shop');
  await page.click('.tab[data-tab="ups"]');
  check('강화 칸 넷', (await page.$$eval('#shop-ups .up', (b) => b.length)) === 4);
  await shot(page, 'phone-ups');
  await page.keyboard.press('Escape');
  await waitShown(page, 'title');
  check('Esc로 가게에서 시작 화면으로', await visible(page, 'title'));

  // 직접 한 판: 출발 신호, 끌어서 옆으로, 멈춤, 이어서, 목록으로
  await page.click('#btn-play');
  await waitShown(page, 'hud');
  check('출발 안내가 뜬다', await visible(page, 'start-hint'));
  check('1-1부터', (await page.textContent('#hud-stage')).startsWith('1-1'));
  check('출발 전엔 카운트다운', await game(page, () => window.__swoosh.run.race.state === 'countdown'));
  check('맞수 넷과 같이 선다', await game(page, () => window.__swoosh.run.race.riders.length === 5));
  await page.waitForFunction(() => !document.getElementById('count').hidden, null, { timeout: 30000, polling: 50 });
  check('3·2·1 숫자가 뜬다', /^[123]$/.test((await page.textContent('#count')).trim()), await page.textContent('#count'));
  await shot(page, 'phone-count');
  await page.waitForFunction(() => window.__swoosh.run.rider.state === 'ride', null, { timeout: 60000, polling: 100 });
  check('출발! 하면 달린다', true);
  check('등수 배지가 보인다', await visible(page, 'place'), await page.textContent('#place-n'));
  const u0 = await game(page, () => window.__swoosh.run.rider.u);
  await page.mouse.move(150, 640);
  await page.mouse.down();
  await page.mouse.move(300, 640, { steps: 8 });
  await page.waitForFunction((u) => window.__swoosh.run.rider.u > u + 1, u0, { timeout: 20000, polling: 100 }).catch(() => {});
  await page.mouse.up();
  const u1 = await game(page, () => window.__swoosh.run.rider.u);
  check('오른쪽으로 끌면 오른쪽으로 간다', u1 > u0 + 1, `${u0.toFixed(1)} → ${u1.toFixed(1)}`);
  await page.waitForFunction(() => window.__swoosh.run.rider.s > 15, null, { timeout: 60000, polling: 200 });
  check('앞으로 미끄러진다', true);
  check('출발 안내는 달리면 사라진다', !(await visible(page, 'start-hint')));
  await shot(page, 'phone-play');
  await page.keyboard.press('Escape');
  await waitShown(page, 'pause');
  const sP = await game(page, () => window.__swoosh.run.rider.s);
  await page.waitForTimeout(600);
  check('멈춤이면 서 있다', (await game(page, () => window.__swoosh.run.rider.s)) === sP && (await game(page, () => window.__swoosh.state)) === 'pause');
  await shot(page, 'phone-pause');
  await page.click('#btn-resume');
  await page.waitForFunction((s) => window.__swoosh.run.rider.s > s, sP, { timeout: 20000, polling: 100 });
  check('계속 타기', true);
  await page.click('#btn-pause');
  await waitShown(page, 'pause');
  const runShells = await game(page, () => window.__swoosh.run.rider.shells);
  await page.click('#btn-quit');
  await waitShown(page, 'map');
  check('그만두면 모은 조개만 챙긴다', (await saved(page))?.shells === runShells, `${runShells}`);
  check('한 판 센다', (await saved(page))?.plays === 1);

  // 결승까지 감아서(봇이 탄다) 결과 화면
  await page.click('#worlds .stage:not(.lock)');
  await waitShown(page, 'hud');
  await game(page, () => window.__swoosh.skipTo(1e9));
  await waitShown(page, 'result', 60000);
  await page.waitForTimeout(1400);
  const sv = await saved(page);
  const place = Number((await page.textContent('#res-place')).replace(/[^0-9]/g, ''));
  const total = Number((await page.textContent('#res-total')).replace(/[^0-9]/g, ''));
  const mult = (await page.textContent('#res-x')).trim();
  check('결과에 등수(1~5등)', place >= 1 && place <= 5, `${place}등`);
  check('배수가 x1~x5', /^x[1-5]$/.test(mult), mult);
  check('순위표에 다섯', (await page.$$eval('#res-standings li', (l) => l.length)) === 5);
  check('3등 안이면 깬 것으로, 별이 저장된다', (place <= 3) === !!sv?.cleared?.[0] && (place <= 3 ? (sv.stars[0] & 1) === 1 : true) && sv.best[0] === place,
    `cleared ${sv?.cleared?.[0]} stars ${sv?.stars?.[0]} best ${sv?.best?.[0]}`);
  check('켜진 별 수가 저장과 같다', (await page.$$eval('#res-stars i.on', (l) => l.length)) === [1, 2, 4].filter((b) => sv.stars[0] & b).length);
  check('받은 조개 = (조개 + 등수 보너스) × 배수, 저장된다', total > 0 && sv.shells === runShells + total, `${total} / ${sv?.shells}`);
  await shot(page, 'phone-result');
  if (place <= 3) {
    await page.click('#btn-next');
    await waitShown(page, 'hud');
    check('다음 스테이지는 1-2', (await page.textContent('#hud-stage')).startsWith('1-2'));
    await page.keyboard.press('Escape');
    await waitShown(page, 'pause');
    await page.click('#btn-quit');
    await waitShown(page, 'map');
    check('1-2가 열려 있다', (await page.$$eval('#worlds .stage.lock', (b) => b.length)) === 18);
  }
  await ctx.close();

  // ── 2. 봇이 처음부터 끝까지(?bot=1&speed=8): 실제 화면 흐름으로 1-1
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const p2 = await ctx2.newPage();
  watch(p2, 'bot');
  await p2.goto(`${url}/?bot=1&speed=8`);
  await p2.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 30000 });
  await game(p2, () => window.__swoosh.startStage(0));
  await p2.waitForFunction(() => window.__swoosh.run.race.state === 'race', null, { timeout: 60000, polling: 200 });
  await p2.waitForTimeout(2500);
  await shot(p2, 'phone-race');
  await waitShown(p2, 'result', 180000);
  await p2.waitForTimeout(1200);
  const sv2 = await saved(p2);
  check('봇이 1-1을 결승 점프까지 탄다', sv2?.bestMult?.[0] >= 1 && sv2.best[0] >= 1, `${sv2?.best?.[0]}등 x${sv2?.bestMult?.[0]}`);
  await shot(p2, 'phone-result-bot');

  // 끝없는 비탈: 1-5를 깬 저장으로
  await p2.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.cleared[4] = true; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await p2.goto(`${url}/`);
  await p2.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 30000 });
  check('1-5를 깨면 끝없는 비탈이 열린다', !(await p2.getAttribute('#btn-endless', 'class')).includes('lock'));
  await p2.click('#btn-endless');
  await waitShown(p2, 'hud');
  check('끝없는 비탈은 거리와 눈사태를 보여 준다', (await visible(p2, 'hud-dist')) && (await visible(p2, 'hud-aval')));
  check('끝없는 비탈은 혼자(맞수 없이)', await game(p2, () => window.__swoosh.run.race.riders.length === 1 && document.getElementById('place').hidden));
  await game(p2, () => window.__swoosh.skipTo(400));
  await p2.waitForTimeout(1500);
  await shot(p2, 'phone-endless');
  const dist = await game(p2, () => window.__swoosh.run.rider.s);
  await game(p2, () => { const r = window.__swoosh.run.race; r.avalanche.s = r.player.s - 0.1; });
  await waitShown(p2, 'fail', 30000);
  const line = await p2.textContent('#fail-line');
  check('눈사태에 잡히면 달린 거리와 최고 기록', line.includes('m') && (await saved(p2)).endless >= Math.floor(dist), `${line} / ${Math.round(dist)}`);
  await shot(p2, 'phone-endless-end');
  await ctx2.close();

  // ── 3. 1.x 저장을 가진 사람
  const ctx4 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx4.addInitScript((k) => {
    if (localStorage.getItem(k)) return;
    const cleared = Array(20).fill(false);
    cleared[0] = cleared[1] = true;
    localStorage.setItem(k, JSON.stringify({ shells: 100, cleared, best: [1200, 900], up: { magnet: 2, boost: 1, fever: 2, heart: 1 }, sled: 'sack', owned: ['belly', 'sack'], plays: 7 }));
  }, KEY);
  const p4 = await ctx4.newPage();
  watch(p4, 'old-save');
  await p4.goto(`${url}/`);
  await p4.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 30000 });
  const mig = await game(p4, () => { const s = window.__swoosh.save; return { v: s.v, shells: s.shells, stars: s.stars.slice(0, 3), best: s.best.slice(0, 2), up: s.up, sled: s.sled, plays: s.plays }; });
  check('옛 저장: 깬 스테이지는 별 하나씩', mig.stars.join() === '1,1,0', mig.stars.join());
  check('옛 저장: 없어진 강화는 조개로 돌려준다', mig.shells === 100 + 1200 + 2500, String(mig.shells));
  check('옛 저장: 자석·출발 부스트 단계와 썰매는 그대로', mig.up.magnet === 2 && mig.up.boost === 1 && mig.sled === 'sack' && mig.plays === 7, JSON.stringify(mig));
  check('옛 저장: 옛 기록(거리)은 등수로 읽지 않는다', mig.best.join() === '0,0', mig.best.join());
  check('옛 저장: 시작 화면 별 2개', (await p4.textContent('#title-stars')).trim().startsWith('2'), await p4.textContent('#title-stars'));
  await p4.click('#btn-map');
  await waitShown(p4, 'map');
  check('옛 저장: 1-3까지 열려 있다', (await p4.$$eval('#worlds .stage.lock', (b) => b.length)) === 17);
  await ctx4.close();

  // ── 4. 넓은 화면과 가로 휴대폰
  const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p3 = await ctx3.newPage();
  watch(p3, 'desktop');
  await p3.goto(`${url}/`);
  await p3.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 30000 });
  await p3.waitForTimeout(600);
  const over = await p3.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('넓은 화면에서 가로로 넘치지 않는다', over <= 0, over);
  await shot(p3, 'desktop-title');
  await p3.click('#btn-play');
  await waitShown(p3, 'hud');
  await p3.waitForFunction(() => window.__swoosh.run.rider.state === 'ride', null, { timeout: 60000, polling: 100 });
  const k0 = await game(p3, () => window.__swoosh.run.rider.u);
  await p3.keyboard.down('ArrowLeft');
  await p3.waitForFunction((u) => window.__swoosh.run.rider.u < u - 1, k0, { timeout: 20000, polling: 100 }).catch(() => {});
  await p3.keyboard.up('ArrowLeft');
  const k1 = await game(p3, () => window.__swoosh.run.rider.u);
  check('키보드 ←로 왼쪽으로 간다', k1 < k0 - 1, `${k0.toFixed(1)} → ${k1.toFixed(1)}`);
  await p3.waitForTimeout(1500);
  await shot(p3, 'desktop-play');
  await ctx3.close();

  const ctx5 = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
  const p5 = await ctx5.newPage();
  watch(p5, 'landscape');
  await p5.goto(`${url}/`);
  await p5.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 30000 });
  await p5.click('#btn-play');
  await waitShown(p5, 'hud');
  await game(p5, () => window.__swoosh.skipTo(1e9));
  await waitShown(p5, 'result', 60000);
  await p5.waitForTimeout(1400);
  const fit = await p5.evaluate(() => {
    const card = document.querySelector('#result .card') || document.getElementById('result');
    const btn = document.getElementById('btn-next').getBoundingClientRect();
    return { over: document.documentElement.scrollWidth - innerWidth, btn: btn.bottom <= innerHeight + 1 || card.scrollHeight > card.clientHeight };
  });
  check('가로 휴대폰: 결과 화면이 넘치지 않고 버튼에 닿는다', fit.over <= 0 && fit.btn, JSON.stringify(fit));
  await shot(p5, 'landscape-result');
  await ctx5.close();
} catch (e) {
  check('검사가 끝까지 돈다', false, e.stack || e.message);
} finally {
  await browser.close();
  if (server) server.kill();
}

check('페이지 오류가 없다', errors.length === 0, errors.slice(0, 5).join(' | '));
console.log(fails ? `\n${fails}개 실패` : '\n모두 통과');
process.exit(fails ? 1 : 0);
