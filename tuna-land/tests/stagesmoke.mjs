// 모든 단계 빠른 연기 검사(몇 분): 가장 뒤의 준비된 단계 시작(tunaDock.jump) → 지금 바닥에 뜬 패드만 마디 차례로
// 다 사고(사람처럼: 준비 안 된 단계 패드는 뜨지 않아 사지 않는다) → 봇이 바다 친구 셋을 다 사귈 때까지(많아야 10분. 놀아서 여는 해금 by: 'play'는 패드가 없어 봇이 놀아서 연다)
// → 그사이 뜬 패드를 마저 사고 → 저장(serialize)을 새 페이지의 localStorage에 넣고 다시 연다.
// 기대: 다 지음(allBuilt), 준비된 단계 모두 끝, 산 패드 수 = 총수, 묶여 오는 것까지 해금이 다 있음, 모듈 훅 오류(hookErrors) 0, 페이지 에러 0, 다시 열어도 같은 해금 수.
// 사용: npx vite build && OFFLINE=1 node tests/stagesmoke.mjs [dist/index.html]
import { createRequire } from 'node:module';
import path from 'node:path';
import { STAGES, UNLOCKS } from '../src/config.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const dist = path.resolve(process.argv[2] || 'dist/index.html');
// game.js SAVE_KEY
const SAVE_KEY = 'tuna-camp-save-v1';

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const errors = [];
const watch = (page) => {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|Failed to load resource|ERR_INTERNET/.test(m.text()) && errors.push(m.text()));
};
const open = async (page) => {
  watch(page);
  page.setDefaultTimeout(900000);
  await page.route(/^https?:/, (r) => r.abort());
  await page.goto('file://' + dist + '?fixed', { timeout: 900000 });
  await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 900000 });
};

let fails = 0;
const check = (name, ok, detail = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const page = await ctx.newPage();
await open(page);
const NS = STAGES.map((s) => s.n);
const r = await page.evaluate((NS) => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  const ready = NS.filter((n) => g.stageReady(n));
  const last = Math.max(...ready);
  T.jump(last);
  const bought = [];
  const buyAll = () => {
    for (let round = 0; round < 80; round++) {
      g.simulate(0.2);
      const vis = g.pads.filter((p) => p.visible && !g.unlocked.has(p.def.id) && p.def.step).sort((a, b) => a.def.step - b.def.step);
      if (!vis.length) break;
      for (const p of vis) {
        try {
          g.unlock(p.def.id, false);
          bought.push(p.def.id);
        } catch (e) {
          bought.push(p.def.id + '!' + e.message);
        }
      }
    }
  };
  buyAll();
  T.bot(true, 'full');
  g.simulate(120);
  // 놀아서 여는 해금(바다 친구 셋)이 다 설 때까지: 봇은 항해 다섯 번에 셋을 다 사귄다(게임 시간 7분쯤)
  for (let i = 0; i < 48 && (g.pilot || g.mods.land.friends < 3); i++) g.simulate(10);
  buyAll();
  g.simulate(5);
  return {
    ready,
    last,
    bought: bought.length,
    boughtBad: bought.filter((b) => b.includes('!')),
    size: g.unlocked.size,
    pads: g.pads.filter((p) => !p.def.in && p.done).length,
    total: g.unlockTotal(),
    allBuilt: g.allBuilt(),
    done: ready.map((n) => g.stageDone(n)),
    hookErrors: g.hookErrors || 0,
    saved: JSON.stringify(g.serialize()),
  };
}, NS);
const { saved, ...show } = r;
console.log('RUN', JSON.stringify(show));
check('가장 뒤 단계까지 남은 패드를 사는 동안 예외 없음', r.boughtBad.length === 0, r.boughtBad.join(', '));
check('산 패드 수 = 총수, 묶여 오는 해금까지 다 있음, 다 지음', r.pads === r.total && r.size === UNLOCKS.length && r.allBuilt, `패드 ${r.pads}/${r.total} · 해금 ${r.size}/${UNLOCKS.length}`);
check('준비된 단계가 모두 끝', r.done.every(Boolean), JSON.stringify(r.done));
check('모듈 훅 오류 0', r.hookErrors === 0, String(r.hookErrors));
await page.close();

// 다시 열기: 같은 저장을 새 페이지의 localStorage에 넣고(첫 페이지는 닫아 제 저장으로 덮지 않게)
const page2 = await ctx.newPage();
await page2.addInitScript(([k, v]) => localStorage.setItem(k, v), [SAVE_KEY, saved]);
await open(page2);
const r2 = await page2.evaluate((NS) => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  g.simulate(10);
  return { size: g.unlocked.size, allBuilt: g.allBuilt(), done: NS.filter((n) => g.stageReady(n)).map((n) => g.stageDone(n)), hookErrors: g.hookErrors || 0 };
}, NS);
console.log('RELOAD', JSON.stringify(r2));
check('다시 열어도 같은 해금 수·다 지음·단계 끝', r2.size === r.size && r2.allBuilt && r2.done.every(Boolean), JSON.stringify(r2));
check('다시 연 판 모듈 훅 오류 0', r2.hookErrors === 0, String(r2.hookErrors));
check('페이지 에러 0', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(fails ? `${fails}개 실패` : '모두 통과');
process.exit(fails ? 1 : 0);
