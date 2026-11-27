// 정적 빌드를 하위 경로와 로컬 파일로 열어 첫 진행과 공유 링크를 확인한다.
// 사용: npx vite build && OFFLINE=1 FONT_CACHE=<dir> node tests/pages.mjs [distDir]
import { once } from 'node:events';
import { readFile, realpath } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { quietNet } from './offline.mjs';

const subpath = '/tuna-land/';
const query = '?nosave&fixed';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
};
let fails = 0;
const check = (name, ok, detail = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
};

async function checkBuild(index) {
  const html = await readFile(index, 'utf8');
  const firebase = JSON.parse(await readFile(new URL('../firebase.json', import.meta.url), 'utf8'));
  const header = firebase.hosting.headers.flatMap((rule) => rule.headers).find(({ key }) => key.toLowerCase() === 'content-security-policy')?.value;
  const metas = [...html.matchAll(/<meta\b[^>]*\bhttp-equiv\s*=\s*["']content-security-policy["'][^>]*>/gi)];
  const meta = metas[0]?.[0].match(/\bcontent\s*=\s*(["'])(.*?)\1/i)?.[2];
  const firstAsset = html.search(/<(link|script)\b/i);

  check('정적 빌드에 루트 기준 리소스 경로 없음', !/\b(?:href|src)\s*=\s*["']\/[^/]|url\(\s*["']?\//i.test(html));
  check('정적 빌드에 예전 호스트·프로젝트 이름 없음', !/firebasedatabase|tuna-camp\.web\.app|jev-playground/i.test(html));
  check('메타 CSP 하나가 첫 link·script보다 앞에 있다', metas.length === 1 && firstAsset !== -1 && metas[0].index < firstAsset);
  check('메타 CSP 지시어와 Firebase 헤더가 맞다', !!meta && !/frame-ancestors|report-uri|report-to|sandbox/i.test(meta) && header === `${meta}; frame-ancestors 'self'`);
}

function serve(dist, outside) {
  return http.createServer(async (req, res) => {
    const reject = () => {
      outside.push(req.url);
      res.writeHead(404).end();
    };
    let pathname;
    try {
      pathname = decodeURIComponent(req.url.split('?')[0]);
    } catch {
      return reject();
    }
    if (req.method === 'GET' && pathname === subpath.slice(0, -1)) {
      return res.writeHead(301, { Location: subpath }).end();
    }
    if (!pathname.startsWith(subpath) || /[\\:\0]/.test(pathname) || pathname.split('/').includes('..')) return reject();

    try {
      const file = await realpath(path.join(dist, pathname.slice(subpath.length) || 'index.html'));
      const relative = path.relative(dist, file);
      if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return reject();
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
}

async function leg(browser, name, run) {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
  const errors = [];
  const violations = [];
  const readCsp = async (page) => {
    const events = await page.evaluate(() => window.__csp ?? ['CSP 감시 코드가 실행되지 않았다']).catch((e) => [e.message]);
    violations.push(...events);
  };
  const closePage = async (page) => {
    await readCsp(page);
    await page.close();
  };
  await ctx.addInitScript(() => {
    window.__csp = [];
    window.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.effectiveDirective} ${e.blockedURI}`));
  });
  ctx.on('page', (page) => {
    page.setDefaultTimeout(240000);
    page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/AudioContext encountered an error from the audio device/.test(m.text())) errors.push(`[console] ${m.text()}`);
    });
  });

  try {
    await run(ctx, { errors, closePage });
  } catch (e) {
    check(`${name} 검사가 끝까지 돌았다`, false, e.message.split('\n')[0]);
  } finally {
    await Promise.all(ctx.pages().map(readCsp));
    check(`${name} CSP 위반 없음`, violations.length === 0, violations.slice(0, 5).join(' | '));
    check(`${name} 콘솔 에러 없음`, errors.length === 0, errors.slice(0, 5).join(' | '));
    await ctx.close();
  }
}

async function startAndCatch(page, name) {
  await page.waitForFunction(() => window.tunaDock, null, { timeout: 180000 });
  await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 60000 });
  await page.click('#btn-start');
  const state = await page.evaluate(() => {
    const T = window.tunaDock;
    T.teleport(1.7, -6.85);
    T.game.simulate(12);
    return { started: T.game.started, caught: T.game.stats.caught };
  });
  check(`${name} 시작하고 참치를 잡는다`, state.started && state.caught > 0, JSON.stringify(state));
}

// 1단계 카드의 '기록 자랑하기'가 게임 코드로 만든 링크(공유 창 대신 클립보드로 받는다). 닉네임 QE가 링크에 든다
async function shareFromCard(page) {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { window.__copied = text; } }, configurable: true });
    localStorage.setItem('tuna-camp-name-v1', JSON.stringify('QE'));
    localStorage.setItem('tuna-camp-name-ok-v1', '1');
    const g = window.tunaDock.game;
    g.stats.festTime = 780;
    g.showStageCardFor(1);
  });
  await page.locator('#finale .share-btn').click();
  await page.waitForFunction(() => window.__copied);
  return (await page.evaluate(() => window.__copied)).split('\n')[1] || '';
}

// 받은 링크를 새 탭에서 연다: 기록 카드가 뜨고, Enter로 시작하지 않고, '나도 해 보기'가 해시를 지우고 시작 버튼에 초점을 둔다
async function receive(ctx, name, link, home) {
  const shared = await ctx.newPage();
  await shared.goto(link, { waitUntil: 'domcontentloaded' });
  await shared.locator('#shared').waitFor({ state: 'visible' });
  check(`${name} 공유 카드에 QE가 표시된다`, (await shared.locator('#shared-title').textContent()).includes('QE'));
  await shared.locator('#btn-shared-play').evaluate((button) => button.blur());
  await shared.keyboard.press('Enter');
  check(`${name} 공유 카드를 보는 동안 Enter로 시작하지 않는다`, await shared.evaluate(() => window.tunaDock?.game.started === false));
  await shared.click('#btn-shared-play');
  const closed = await shared.evaluate(() => ({
    hidden: document.querySelector('#shared').hidden,
    home: location.href.replace(/[?#].*$/, ''),
    hash: location.hash,
    active: document.activeElement.id,
  }));
  check(`${name} 공유 카드를 닫으면 해시를 지우고 시작 버튼에 초점을 둔다`, closed.hidden && closed.home === home && closed.hash === '' && closed.active === 'btn-start', JSON.stringify(closed));
  await shared.waitForLoadState('load');
  return shared;
}

async function checkHttp(browser, server, outside) {
  const origin = `http://127.0.0.1:${server.address().port}`;
  const root = origin + subpath;
  await leg(browser, 'A', async (ctx, { errors, closePage }) => {
    const requests = [];
    const badResponses = [];
    ctx.on('request', (r) => requests.push(r.url()));
    ctx.on('response', (r) => {
      if (r.status() >= 400) badResponses.push(`${r.status()} ${r.url()}`);
    });
    ctx.on('requestfailed', (r) => errors.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));

    const page = await ctx.newPage();
    const res = await page.goto(root + query);
    check('A 하위 경로가 CSP 헤더 없이 200으로 온다', res.status() === 200 && !('content-security-policy' in res.headers()));
    const head = await page.evaluate(() => ({
      canvas: !!document.querySelector('canvas#game'),
      logo: document.body.classList.contains('has-logo') && document.querySelector('#logo-art')?.naturalWidth > 0,
      manifest: document.querySelector('link[rel="manifest"]')?.href,
      ogUrl: document.querySelector('meta[property="og:url"]')?.content,
      ogImage: document.querySelector('meta[property="og:image"]')?.content,
      title: document.title,
    }));
    check('A 캔버스와 로고가 뜬다', head.canvas && head.logo);
    check('A 미리보기 주소·문서 제목이 맞다', head.ogUrl === 'https://tuna-land.web.app/' && head.ogImage === 'https://tuna-land.web.app/og.jpg' && head.title === '참치랜드');

    const manifestUnderRoot = head.manifest?.startsWith(root);
    check('A 매니페스트가 하위 경로에 있다', manifestUnderRoot, head.manifest);
    if (manifestUnderRoot) {
      const { status, manifest } = await page.evaluate(async (url) => {
        const res = await fetch(url);
        return { status: res.status, manifest: res.ok ? await res.json() : null };
      }, head.manifest);
      check('A 매니페스트가 200으로 온다', status === 200, status);
      check('A 매니페스트 시작 주소와 범위가 하위 경로에 맞다', !!manifest && new URL(manifest.start_url, head.manifest).href === root && new URL(manifest.scope, head.manifest).href === root);
      const icons = await Promise.all((manifest?.icons || []).map(async ({ src }) => {
        const url = new URL(src, head.manifest).href;
        if (!url.startsWith(root)) return url;
        const status = await page.evaluate(async (url) => (await fetch(url)).status, url);
        return status === 200 ? null : `${status} ${url}`;
      }));
      check('A 매니페스트 아이콘이 모두 200으로 온다', icons.length > 0 && icons.every((icon) => icon === null), icons.filter(Boolean).join(' | '));
    }

    await startAndCatch(page, 'A');
    const link = await shareFromCard(page);
    check('A 기록 자랑하기 링크가 하위 경로 주소다', link.startsWith(root + '#r='), link);
    await closePage(page);
    const shared = await receive(ctx, 'A', link, root);
    check('A 공유 주소가 하위 경로를 유지한다', (await shared.evaluate(() => location.origin + location.pathname)) === root);

    const redirect = await ctx.request.get(root.slice(0, -1), { maxRedirects: 0 });
    check('A 끝에 슬래시가 없으면 301로 이동한다', redirect.status() === 301 && redirect.headers().location === subpath);
    const unexpected = requests.filter((url) => !url.startsWith(root) && !/^(data:|blob:|https:\/\/fonts\.(googleapis|gstatic)\.com\/)/.test(url));
    check('A 허용 범위를 벗어난 요청·400 이상 응답 없음', unexpected.length === 0 && outside.length === 0 && badResponses.length === 0, [...unexpected, ...outside, ...badResponses].join(' | '));
  });
}

async function checkFile(browser, fileUrl) {
  const dir = fileUrl.slice(0, fileUrl.lastIndexOf('/') + 1);
  await leg(browser, 'B', async (ctx, { closePage }) => {
    const requests = [];
    ctx.on('request', (r) => requests.push(r.url()));
    const page = await ctx.newPage();
    await page.goto(fileUrl + query);
    const head = await page.evaluate(() => ({ canvas: !!document.querySelector('canvas#game'), logo: document.body.classList.contains('has-logo') }));
    check('B 로컬 파일에서 캔버스와 로고가 뜬다', head.canvas && head.logo, JSON.stringify(head));
    await startAndCatch(page, 'B');
    const link = await shareFromCard(page);
    check('B 기록 자랑하기 링크가 이 파일 주소다', link.startsWith(fileUrl + '#r='), link);
    await closePage(page);
    await receive(ctx, 'B', link, fileUrl);
    const unexpected = requests.filter((url) => !url.startsWith(dir) && !/^(data:|blob:|https:\/\/fonts\.(googleapis|gstatic)\.com\/)/.test(url));
    check('B 빌드 폴더·글꼴 밖으로 나간 요청 없음', unexpected.length === 0, unexpected.join(' | '));
  });
}

let browser;
let server;
try {
  const dist = await realpath(path.resolve(process.argv[2] || 'dist'));
  const index = path.join(dist, 'index.html');
  await checkBuild(index);
  if (fails === 0) {
    browser = quietNet(await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));
    const outside = [];
    server = serve(dist, outside);
    await once(server.listen(0, '127.0.0.1'), 'listening');
    await checkHttp(browser, server, outside);
    await checkFile(browser, pathToFileURL(index).href);
  }
} catch (e) {
  check('검사가 끝까지 돌았다', false, e.message);
} finally {
  if (browser) await browser.close();
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
}
console.log(fails ? `FAIL ${fails}` : 'PASS');
process.exitCode = fails ? 1 : 0;
