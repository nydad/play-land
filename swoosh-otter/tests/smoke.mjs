// 브라우저로 게임을 열어 화면 흐름(시작·지도·가게·멈춤·결과·실패·이어 타기·끝없는 비탈)과 봇 한 판을 확인한다.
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
  for (const f of ['icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest']) {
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
  await page.waitForTimeout(600);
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
  check('처음엔 배썰매를 타고 있다', (await page.$$eval('#shop-sleds .sled.sel', (b) => b.length)) === 1);
  await page.click('#shop-sleds .sled:nth-child(2)');
  await page.waitForTimeout(100);
  check('조개가 모자라면 알려 준다', (await page.textContent('#toast')).includes('더 있어야'));
  await shot(page, 'phone-shop');
  await page.click('.tab[data-tab="ups"]');
  check('강화 칸 넷', (await page.$$eval('#shop-ups .up', (b) => b.length)) === 4);
  await shot(page, 'phone-ups');
  await page.keyboard.press('Escape');
  await waitShown(page, 'title');
  check('Esc로 가게에서 시작 화면으로', await visible(page, 'title'));

  // 직접 한 판: 끌어서 출발, 멈춤, 이어서, 목록으로
  await page.click('#btn-play');
  await waitShown(page, 'hud');
  check('출발 안내가 뜬다', await visible(page, 'start-hint'));
  check('1-1부터', (await page.textContent('#hud-stage')).startsWith('1-1'));
  await page.mouse.move(195, 640);
  await page.mouse.down();
  await page.mouse.move(250, 640, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  check('밀면 출발한다', await game(page, () => window.__swoosh.run.rider.state === 'ride'));
  await page.waitForTimeout(1500);
  const s1 = await game(page, () => window.__swoosh.run.rider.s);
  check('앞으로 미끄러진다', s1 > 15, s1.toFixed(1));
  await shot(page, 'phone-play');
  await page.keyboard.press('Escape');
  await waitShown(page, 'pause');
  const sP = await game(page, () => window.__swoosh.run.rider.s);
  await page.waitForTimeout(500);
  check('멈춤이면 서 있다', (await game(page, () => window.__swoosh.run.rider.s)) === sP && (await game(page, () => window.__swoosh.state)) === 'pause');
  await shot(page, 'phone-pause');
  await page.click('#btn-resume');
  await page.waitForTimeout(500);
  check('계속 타기', (await game(page, () => window.__swoosh.run.rider.s)) > sP);
  await page.click('#btn-pause');
  await waitShown(page, 'pause');
  const runShells = await game(page, () => window.__swoosh.run.rider.shells);
  await page.click('#btn-quit');
  await waitShown(page, 'map');
  check('그만두면 모은 조개를 챙긴다', (await saved(page))?.shells === runShells, `${runShells}`);
  await ctx.close();

  // ── 2. 봇 한 판: 1-1을 끝까지, 결과 화면, 다음 스테이지, 실패와 이어 타기
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const p2 = await ctx2.newPage();
  watch(p2, 'bot');
  await p2.goto(`${url}/?bot=1&speed=8`);
  await p2.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 30000 });
  await game(p2, () => window.__swoosh.startStage(0));
  await waitShown(p2, 'result', 150000);
  await p2.waitForTimeout(1600);
  const sv = await saved(p2);
  const total = Number((await p2.textContent('#res-total')).replace(/[^0-9]/g, ''));
  const mult = await p2.textContent('#res-mult');
  check('1-1을 끝까지 탄다', sv?.cleared?.[0] === true, mult);
  check('받은 조개가 저장된다', total > 0 && sv.shells === total, `${total} / ${sv?.shells}`);
  check('배수가 x1~x5', /^x[1-5]$/.test(mult), mult);
  await shot(p2, 'phone-result');
  await p2.click('#btn-next');
  await waitShown(p2, 'hud');
  check('다음 스테이지는 1-2', (await p2.textContent('#hud-stage')).startsWith('1-2'));
  await p2.waitForTimeout(1500);
  const kill = () => game(p2, () => { const r = window.__swoosh.run.rider; r.hearts = 1; r.ghostT = 0; r.crash('hit'); });
  await kill();
  await waitShown(p2, 'fail', 20000);
  const rv = await p2.evaluate(() => { const b = document.getElementById('btn-revive'); return { hidden: b.hidden, disabled: b.disabled, text: b.textContent }; });
  const bank = (await saved(p2)).shells;
  const runSh = await game(p2, () => window.__swoosh.run.rider.shells);
  check('하트를 다 쓰면 실패 화면과 이어 타기 버튼', !rv.hidden && rv.text.includes('이어 타기'), rv.text.trim());
  check('이어 타기 값이 모자라면 버튼이 잠긴다', rv.disabled === (bank + runSh < 150), `${bank}+${runSh}`);
  await shot(p2, 'phone-fail');
  if (!rv.disabled) {
    await p2.click('#btn-revive');
    await p2.waitForTimeout(300);
    const st = await game(p2, () => ({ state: window.__swoosh.state, hearts: window.__swoosh.run.rider.hearts, rs: window.__swoosh.run.rider.state }));
    check('이어 타면 하트 하나로 다시 달린다', st.state === 'play' && st.hearts === 1 && st.rs === 'ride', JSON.stringify(st));
    // 판에서 모은 조개부터 쓰고 모자란 만큼만 통장에서
    check('이어 타기 값만큼 조개가 줄어든다', (await saved(p2)).shells === bank - (150 - Math.min(runSh, 150)), `${(await saved(p2)).shells}`);
    await kill();
    await waitShown(p2, 'fail', 20000);
  }
  const before = (await saved(p2)).shells;
  const left = await game(p2, () => window.__swoosh.run.rider.shells);
  await p2.click('#btn-fail-list');
  await waitShown(p2, 'map');
  check('실패해도 모은 조개는 챙긴다', (await saved(p2)).shells === before + left);
  check('1-2가 열려 있다', (await p2.$$eval('#worlds .stage.lock', (b) => b.length)) === 18);

  // 끝없는 비탈: 1-5를 깬 저장으로
  await p2.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)); s.cleared[4] = true; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await p2.goto(`${url}/?bot=1&speed=8`);
  await p2.waitForFunction(() => window.__swoosh?.state === 'title', null, { timeout: 30000 });
  check('1-5를 깨면 끝없는 비탈이 열린다', !(await p2.getAttribute('#btn-endless', 'class')).includes('lock'));
  await p2.click('#btn-endless');
  await waitShown(p2, 'hud');
  check('끝없는 비탈은 거리를 보여 준다', await visible(p2, 'hud-dist'));
  await p2.waitForTimeout(4000);
  await shot(p2, 'phone-endless');
  const dist = await game(p2, () => window.__swoosh.run.rider.s);
  await kill();
  await waitShown(p2, 'fail', 20000);
  const line = await p2.textContent('#fail-line');
  check('끝나면 달린 거리와 최고 기록', line.includes('m') && (await saved(p2)).endless >= Math.floor(dist), line);
  await ctx2.close();

  // ── 3. 넓은 화면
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
  await p3.keyboard.down('ArrowRight');
  await p3.waitForTimeout(500);
  await p3.keyboard.up('ArrowRight');
  check('키보드 ←→로 출발한다', await game(p3, () => window.__swoosh.run.rider.state === 'ride'));
  await p3.waitForTimeout(1500);
  await shot(p3, 'desktop-play');
  await ctx3.close();
} catch (e) {
  check('검사가 끝까지 돈다', false, e.stack || e.message);
} finally {
  await browser.close();
  if (server) server.kill();
}

check('페이지 오류가 없다', errors.length === 0, errors.slice(0, 5).join(' | '));
console.log(fails ? `\n${fails}개 실패` : '\n모두 통과');
process.exit(fails ? 1 : 0);
