// 게임 규칙·화면·저장이 그대로인지 보는 회귀 검사. 헤드리스 크롬 하나로 순서대로 돈다.
// 사용: npm run build && node tests/regress.mjs        (DIST=다른/index.html 로 대상 변경, ONLY=A,B 로 구역 선택)
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { quietNet } from './offline.mjs';
import { ECON } from '../src/config.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = pathToFileURL(path.resolve(process.env.DIST || 'dist/index.html')).href;
const browser = quietNet(await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }));

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
};

// 화면은 CPU로 그린다: 후반 장면은 한 프레임이 초 단위라 대기를 넉넉히 잡고 화면도 작게 쓴다
async function open(query, init) {
  // 동작 줄이기를 켠다: 숨 쉬듯 커졌다 작아지는 노란 버튼은 Playwright가 "멈춘 요소"로 보지 않아 클릭을 끝없이 기다린다
  const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    // 헤드리스 브라우저가 기계의 오디오 장치를 못 열 때 내는 줄(게임 오류가 아니다)
    if (m.type() === 'error' && !/AudioContext encountered an error from the audio device/.test(m.text())) errors.push(m.text());
  });
  if (init) await page.addInitScript(init);
  // load 이벤트는 외부 글꼴 스타일시트까지 기다린다: 망 사정에 테스트가 걸리지 않게 DOM까지만 본다
  await page.goto(base + query, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.tunaDock, null, { timeout: 240000, polling: 100 });
  return { ctx, page, errors };
}
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const section = async (name, fn) => {
  // ONLY=A,B 처럼 구역 첫 글자로, ONLY=Z4·Z6 처럼 머리(마침표 앞)로도 골라 돌린다: ONLY=Z는 Z4·Z5·Z6 모두, ONLY=Z4는 4단계 구역만
  if (only.length && !only.some((o) => name.startsWith(o))) return;
  console.log(`\n── ${name}`);
  try {
    await fn();
  } catch (e) {
    check(`${name}: 검사가 끝까지 돌았다`, false, e.message.split('\n')[0]);
  }
};

// ───────────── A. 한 판 안에서 확인하는 것들 ─────────────
await section('A. 입력·안내·패드·누수', async () => {
  const { ctx, page, errors } = await open('?nosave&nofx&fixed');
  const ev = (fn, arg) => page.evaluate(fn, arg);

  check('시작 전에는 저장하지 않는다(save() === false)', (await ev(() => window.tunaDock.game.save())) === false);

  // 시작 화면에서 스피커를 누르면 게임이 시작되지 않고 소리만 꺼진다
  await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { polling: 100 });
  await page.click('#btn-sound');
  const pre = await ev(() => ({ started: window.tunaDock.game.started, pressed: document.getElementById('btn-sound').getAttribute('aria-pressed'), muted: window.tunaDock.game.audio.muted }));
  check('시작 화면의 소리 버튼은 소리만 끈다', pre.started === false && pre.pressed === 'true' && pre.muted === true, JSON.stringify(pre));

  await ev(() => window.tunaDock.start());
  await page.waitForTimeout(700);
  const goal = await ev(() => ({ text: document.getElementById('goal-text').textContent, step: document.getElementById('goal-step').textContent, hidden: document.getElementById('goal').hidden }));
  check('튜토리얼 동안 목표 띠가 보이고 n/23 칩은 없다', !goal.hidden && goal.text.length > 0 && goal.step === '', JSON.stringify(goal));

  // 소리 버튼을 마우스로 누른 뒤에도 WASD가 먹어야 한다
  const z0 = await ev(() => window.tunaDock.game.player.z);
  await page.click('#btn-sound');
  await page.keyboard.down('KeyW');
  // 벽시계 1.5초 대신 0.2 넘게 움직일 때까지(최대 8초) 누르고 있는다: 소프트웨어 그리기에 다른 검사가 겹치면 1.5초에 0.14만 걸었다
  await page.waitForFunction((z0) => Math.abs(window.tunaDock.game.player.z - z0) > 0.2, z0, { timeout: 8000 }).catch(() => {});
  await page.keyboard.up('KeyW');
  const z1 = await ev(() => window.tunaDock.game.player.z);
  check('버튼을 누른 뒤에도 키보드로 움직인다', Math.abs(z1 - z0) > 0.2, `z ${z0.toFixed(2)} → ${z1.toFixed(2)}`);

  // 토스트는 덮어쓰지 않고 줄을 선다
  await ev(() => {
    const ui = window.tunaDock.game.ui;
    ui.toast('첫째', '하나');
    ui.toast('둘째', '둘');
  });
  const t1 = await ev(() => document.querySelector('#toast b').textContent);
  // 알림 시계(2.7초)는 그린 프레임마다 흐른다: 소프트웨어 렌더링에서 프레임이 1초 가까이 걸리면 3.6초 안에 못 넘어가서
  // 이 검사가 가끔 깨졌다. 정해진 시간 대신 글이 바뀔 때까지(최대 15초) 기다리고, 바뀐 글이 둘째인지 본다
  const t2 = await page
    .waitForFunction(() => {
      const b = document.querySelector('#toast b');
      return b && b.textContent !== '첫째' ? b.textContent : false;
    }, null, { timeout: 15000 })
    .then((h) => h.jsonValue())
    .catch(() => '첫째');
  check('토스트가 줄을 선다(첫째 → 둘째)', t1 === '첫째' && t2 === '둘째', `${t1} → ${t2}`);

  // 메뉴를 연 채로 완성 화면이 뜬 경우: "계속 장사하기"를 눌러도 메뉴가 열려 있으면 멈춰 있어야 한다
  await page.click('#btn-menu');
  await ev(() => window.tunaDock.game.showFinale());
  await page.keyboard.press('Escape'); // 완성 카드가 떠 있는 동안에는 메뉴를 여닫지 않는다
  await page.click('#btn-continue');
  const p1 = await ev(() => ({ paused: window.tunaDock.game.paused, menu: !document.getElementById('menu').hidden }));
  await page.click('#btn-resume');
  const p2 = await ev(() => window.tunaDock.game.paused);
  check('메뉴가 열려 있는 동안은 게임이 멈춰 있다', p1.menu && p1.paused === true && p2 === false, JSON.stringify({ ...p1, afterResume: p2 }));

  // 소문: 해금할수록 손님 간격이 줄고, 깃발 뒤에는 깃발 설정을 쓴다
  const rumor = await ev(() => {
    const g = window.tunaDock.game;
    g.ui.headless = true;
    g.tut = 4;
    const a = g.customerCfg().interval[0];
    g.unlock('armA', false);
    const b = g.customerCfg().interval[0];
    return { a, b };
  });
  check('해금하면 손님이 조금 더 자주 온다', rumor.b < rumor.a, `${rumor.a.toFixed(3)} → ${rumor.b.toFixed(3)}`);

  const order = await ev(() => window.tunaDock.game.pads.map((p) => p.def.id));
  check('2번 판매대가 2번 레이저보다 먼저 안내된다', order.indexOf('tableB') < order.indexOf('lineB'));

  // 꼬치 화로·털장화(마디 3)를 건너뛴 채 후반까지: 바닥에는 지금 마디(가장 앞의 덜 산 마디)만 뜨고 축제는 뜨지 않는다.
  // 겹친 패드는 가까운 쪽만 돈을 받는다
  const pads = await ev(() => {
    const T = window.tunaDock;
    const g = T.game;
    const pad = (id) => g.pads.find((p) => p.def.id === id);
    // 요리 마당·주문 썰매 패드도 먼저 사 둔다: 남겨 두면 아래 지오메트리 검사 도중 봇이 사서 설비가 새로 선다
    for (const id of ['sled', 'worker1', 'netA', 'laserA', 'expand1', 'tableB', 'lineB', 'armB', 'worker2', 'flags', 'orders', 'netB', 'yard', 'cook', 'pot', 'server', 'sled2', 'turbo', 'recipe']) g.unlock(id, false);
    const vis = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id);
    const out = { step: g.stepNow(), vis, festivalVisible: pad('festival').visible, premiumVisible: pad('premium').visible };
    g.money = 0;
    g.addMoney(200);
    // 한 마디 안의 패드는 겹치지 않는다(tests/tree.mjs). 가까운 쪽만 받는 규칙은 그대로 남아 있으니
    // 꼬치 화로 패드를 (-3.0, 2.2)에 잠깐 옮겨 같은 마디의 털장화 패드와 겹치게 만들어 본다
    const sk = pad('skewerA');
    const home = [sk.x, sk.z];
    sk.x = -3.0;
    sk.z = 2.2;
    T.teleport(-2.2, 1.3); // 털장화 패드와 꼬치 화로 패드가 겹치는 자리(털장화 쪽이 가깝다)
    g.simulate(1.2);
    out.bootsPaid = pad('boots').paid;
    out.skewerPaid = pad('skewerA').paid;
    [sk.x, sk.z] = home;
    T.teleport(0.4, 0.1);
    g.unlock('skewerA', false);
    g.unlock('boots', false);
    g.unlock('premium', false);
    out.flagsCfg = g.customerCfg().interval[0];
    return out;
  });
  check('겹친 패드는 가까운 쪽만 돈을 받는다', pads.vis.includes('boots') && pads.vis.includes('skewerA') && pads.bootsPaid > 0 && pads.skewerPaid === 0, JSON.stringify(pads));
  check(
    '바닥에는 덜 산 첫 마디의 패드만 뜬다(꼬치 화로·털장화) · 축제와 뒤 마디(황금 레이저)는 안 뜬다',
    pads.step === 3 && pads.vis.length === 2 && !pads.festivalVisible && !pads.premiumVisible,
    JSON.stringify(pads),
  );
  check('깃발 뒤에는 깃발 손님 설정을 쓴다', Math.abs(pads.flagsCfg - 1.1) < 1e-9, pads.flagsCfg);

  // 레일 갈고리: 참치를 계속 잡아도 지오메트리 수가 따라 늘지 않는다(그려야 GPU에 올라가므로 사이사이 그린다)
  // 처음 화면에 들어올 때 한 번 올라가는 버퍼는 쌓이는 것이 아니다: 요리 마당까지 넓어진 캠프를 먼 카메라로 한 번 다 그려 둔다
  await ev(() => window.tunaDock.cam({ x: -3, z: 2, dist: 75, yaw: -20, pitch: 62 }));
  await ev(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(res)))));
  await ev(() => window.tunaDock.cam(null));
  await ev(() => {
    const g = window.tunaDock.game;
    g.ui.headless = true;
    // 아무것도 사지 않는 봇(빈 순서): 새로 산 설비(꼬치 화로 등)가 처음 그려지며 올라가는 버퍼는 쌓이는 것이 아니다
    window.tunaDock.bot(true, 'full', []);
  });
  const sample = () => ev(() => ({ geo: window.tunaDock.game.renderer.info.memory.geometries, caught: window.tunaDock.game.stats.caught }));
  const spin = async (rounds) => {
    for (let i = 0; i < rounds; i++) {
      await ev(() => window.tunaDock.game.simulate(4));
      await page.waitForTimeout(350);
    }
  };
  // 미리 올리기 뒤에도 처음 보이는 물체(대왕 참치 때 숨은 작살·밧줄·몸, 덮밥 층, 2번 레이저 빛, 기계 터보 김)는 처음 쓰일 때 한 번 올라간다:
  // 한 창에 몰려 올라가므로 데우기 뒤 같은 크기의 창 둘을 재서, 둘째 창도 늘 때만 쌓이는 것으로 본다
  // (새는 것은 잡는 만큼 두 창 다 늘고, 처음 올리는 것은 한 창에만 있다. 처음 올리는 것을 다 더해도 두 창이 다 8을 넘지는 않는다).
  // 창의 크기는 시간이 아니라 잡은 수(CATCH마리)다: 더미가 차면 봇이 덜 잡으니, 시간으로 자르면 둘째 창이 작아져
  // 참치 넷에 하나씩 새는 누수도 8을 넘지 못하고 지나간다
  const CATCH = 60;
  const catchWindow = async (from) => {
    for (let i = 0; i < 60; i++) {
      await spin(1);
      const s = await sample();
      if (s.caught - from.caught >= CATCH) return s;
    }
    return sample();
  };
  await spin(8);
  const g0 = await sample();
  const g1 = await catchWindow(g0);
  const g2 = await catchWindow(g1);
  await ev(() => window.tunaDock.bot(false));
  const geoA = g1.geo - g0.geo;
  const geoB = g2.geo - g1.geo;
  check(`참치를 잡아도 지오메트리가 쌓이지 않는다(${CATCH}마리씩 잡는 창 둘이 다 8 넘게 늘 때만 실패)`, g1.caught - g0.caught >= CATCH && g2.caught - g1.caught >= CATCH && !(geoA > 8 && geoB > 8), `잡은 참치 +${g1.caught - g0.caught} · +${g2.caught - g1.caught}, 지오메트리 ${g0.geo} → ${g1.geo} → ${g2.geo}(+${geoA} · +${geoB})`);

  check('A: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ── A-late: 4·5단계 끝의 안내·카드·알림. 게임 루프는 첫 프레임만 돌린다: 게임 시계는 simulate로만 흐른다
  //    (벽시계로 재던 카드 지연을 가려낸다)
  const STOP = `(() => { const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => (n++ === 0 ? raf(fn) : 0); try { localStorage.setItem('tuna-dock-muted', '1'); } catch {} })();`;
  const late = await open('?nosave&nofx&fixed', STOP);
  await late.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
  const L = await late.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    T.jump(6);
    for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    }
    g.paused = false;
    // 큰 사건·대왕 참치·물결은 오지 않게
    if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
    if (g.giant) g.giant.t = 1e9;
    if (g.tide) g.tide.t = 1e9;
    if (g.whale) g.whale.t = 1e9;
    // 6단계 패드를 대연회만 빼고 다 산다(표 차례: 선행이 앞에 있다)
    const S6 = g.pads.filter((p) => !g.unlocked.has(p.def.id) && p.def.id !== 'banquet').map((p) => p.def.id);
    for (const id of S6) g.unlock(id, false);
    // 4~6단계 사건 감독(src/stages.js EVENT_DIRECTORS)은 오지 않게
    for (const m of Object.values(g.mods || {})) for (const k of ['partyTime', 'fleet', 'tasting']) if (m[k]) m[k].t = 1e9;
    g.simulate(0.5);
    const out = {};
    // 코스 강화 알림은 대연회 조건(코스 강화 Lv.2)까지 그 줄 말로('대연회까지 코스 강화 Lv.1/2': 패드와 같은 말), 그 뒤로는 오른 값. 강화 합 n/24 글은 없다
    g.firsts.add('mastery');
    const toasts = [];
    const toast = g.ui.toast.bind(g.ui);
    g.ui.toast = (...a) => (toasts.push([a[0], a[1]]), toast(...a));
    const course = g.mastery.byId.course;
    course.setLevel(0);
    for (let i = 0; i < 3; i++) g.mastery.levelUp(course);
    delete g.ui.toast;
    out.b2 = toasts;
    // 강화 줄 하나의 단계('courseLv')가 섞인 끝 조건의 목표 막대는 칸마다 채운 몫의 평균(연회 손님 60 · 시식회 만점 3을 채우고 코스 강화 0단계면 2/3)
    const n = g.needsOf('banquet');
    Object.assign(g.stats, { roastFed: n.roastFed, tastings: n.tastings });
    course.setLevel(0);
    const r0 = g.needsRatio(n);
    course.setLevel(1);
    const r1 = g.needsRatio(n);
    course.setLevel(n.courseLv);
    out.u5 = { r0: +r0.toFixed(3), r1: +r1.toFixed(3), r2: +g.needsRatio(n).toFixed(3), met: g.needsMet(n) };
    // 대연회를 연출과 함께 열면 완성 카드는 게임 시계로 cardSpec.delay(8초) 뒤. 메뉴를 연 동안(게임이 멈춘 동안)은 게임 시계가 서 있다
    const t0 = g.stats.time;
    window.__t0 = t0;
    // 끝 패드를 산 순간 '대연회 완료! · …' 같은 할 일 알림이 없고, 축하 동안(카드를 닫을 때까지) 목표 띠와 화살표가 쉰다
    const fin = [];
    g.ui.toast = (...a) => (fin.push(a[0]), toast(...a));
    g.unlock('banquet', true);
    delete g.ui.toast;
    g.simulate(2);
    out.x2 = { toasts: fin, rest: g.goalRest, goal: document.getElementById('goal').hidden, arrow: g.arrow.visible };
    out.u6a = { due: (g.cardsDue || []).map((c) => [c.n, +(c.at - t0).toFixed(2)]), shown: !document.getElementById('finale6').hidden, paused: g.paused, t: +(g.stats.time - t0).toFixed(2) };
    document.getElementById('btn-menu').click();
    g.simulate(10);
    out.u6b = { paused: g.paused, menu: !document.getElementById('menu').hidden, t: +(g.stats.time - t0).toFixed(2), shown: !document.getElementById('finale6').hidden };
    out.outfit = g.outfit.list();
    return out;
  });
  // 벽시계로 8초 넘게 기다린다(게임 루프가 서 있으니 숨은 탭·멈춘 게임과 같다): 카드는 아직 안 뜬다
  await late.page.waitForTimeout(8600);
  const L2 = await late.page.evaluate(() => {
    const g = window.tunaDock.game;
    const t0 = window.__t0;
    const card = () => !document.getElementById('finale6').hidden;
    const out = { wall: { shown: card(), t: +(g.stats.time - t0).toFixed(2) } };
    document.getElementById('btn-resume').click();
    g.simulate(5.5);
    out.before = { shown: card(), paused: g.paused, t: +(g.stats.time - t0).toFixed(2) };
    g.simulate(1);
    out.after = { shown: card(), paused: g.paused, t: +(g.stats.time - t0).toFixed(2), seen: g.stageSeen(6), goal: document.getElementById('goal').hidden };
    // 카드를 닫으면 목표 띠가 다시 뜬다
    document.getElementById('btn-continue6').click();
    g.simulate(0.5);
    out.closed = { paused: g.paused, rest: g.goalRest || 0, goal: document.getElementById('goal').hidden, text: document.getElementById('goal-text').textContent };
    return out;
  });
  const b2 = L.b2;
  check('A-late: 코스 강화 알림은 대연회까지 그 줄 말로(코스 강화 Lv.1/2 · Lv.2/2: 패드와 같은 말, X7), 조건을 넘으면 오른 값, 강화 합(n/24) 글은 없다(B2)', b2.length === 3 && b2[0][0] === '코스 강화 Lv.1!' && b2[0][1] === '대연회까지 코스 강화 Lv.1/2' && b2[1][1] === '대연회까지 코스 강화 Lv.2/2' && /→/.test(b2[2][1]) && !b2.some((x) => /\/24|강화 \d+\/\d+$|단계$/.test(x[1])), JSON.stringify(b2));
  check('A-late: 대연회를 산 순간 할 일 알림이 없고, 축하·카드 동안 목표 띠와 화살표가 쉬다가 카드를 닫으면 다시 뜬다(X2)', !L.x2.toasts.some((t) => /완료!$/.test(t)) && L.x2.rest === 6 && L.x2.goal && !L.x2.arrow && L2.after.goal && !L2.closed.paused && L2.closed.rest === 0 && !L2.closed.goal && L2.closed.text.length > 0, JSON.stringify({ x2: L.x2, after: L2.after, closed: L2.closed }));
  check('A-late: 강화 단계 칸이 섞인 끝 조건의 목표 막대는 칸마다 채운 몫의 평균(코스 강화 0단계면 2/3, 1단계면 5/6: U5)', Math.abs(L.u5.r0 - 2 / 3) < 0.002 && Math.abs(L.u5.r1 - 5 / 6) < 0.002 && L.u5.r2 === 1 && L.u5.met, JSON.stringify(L.u5));
  check('A-late: 참치 왕 차림이 단계마다 하나씩(4 리본 · 5 망토 · 6 왕홀: 끝을 열면)', L.outfit.join() === 'ribbon,cape,sceptre', JSON.stringify(L.outfit));
  const { STAGES } = await import('../src/config.js');
  const delay6 = STAGES[5].cardSpec.delay / 1000;
  check(`A-late: 대연회 카드는 게임 시계로 ${delay6}초 뒤: 메뉴를 연 동안·게임 루프가 선 채 벽시계 8.6초가 지나도 안 뜨고, 이어서 게임 시계가 ${delay6}초를 넘으면 뜬다(U6)`, delay6 === 8 && L.u6a.due.length === 1 && L.u6a.due[0][0] === 6 && L.u6a.due[0][1] === delay6 &&!L.u6a.shown && !L.u6a.paused && L.u6b.paused && L.u6b.menu && L.u6b.t === L.u6a.t && !L.u6b.shown && !L2.wall.shown && L2.wall.t === L.u6a.t && !L2.before.shown && !L2.before.paused && L2.after.shown && L2.after.paused && L2.after.seen, JSON.stringify({ u6a: L.u6a, u6b: L.u6b, ...L2 }));
  check('A-late: 콘솔 에러 없음(6단계 끝)', late.errors.length === 0, late.errors.slice(0, 3).join(' | '));
  await late.ctx.close();

  // 머리 없이 봇이 모는 판도 사람 판과 같이 4·5단계 카드를 게임 시계로 띄운다: 검사용 갈래(본 것으로만 치기)는 없다.
  // 카드를 닫을 사람이 없는 판은 스스로 닫고, T 구역은 단계 끝을 연출 없이 연다
  const botRun = await open('?nosave&nofx&fixed', STOP);
  await botRun.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
  const B = await botRun.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    T.jump(4);
    for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    }
    g.paused = false;
    for (const p of g.pads) if (p.def.step <= g.padById.get('kingparty').def.step && !g.unlocked.has(p.def.id) && p.def.id !== 'kingparty') g.unlock(p.def.id, false);
    T.bot(true, 'full', []);
    const t0 = g.stats.time;
    g.unlock('kingparty', true);
    g.simulate(6);
    const out = { shown: !document.getElementById('finale4').hidden, paused: g.paused, seen: g.stageSeen(4), due: (g.cardsDue || []).length, wait: +(g.stats.time - t0).toFixed(2) };
    T.bot(false);
    return out;
  });
  const delay4 = STAGES[3].cardSpec.delay / 1000;
  check(`A-late: 머리 없이 봇이 모는 판도 4단계 카드를 사람 판과 같이 게임 시계 ${delay4}초 뒤에 띄우고 멈춘다(검사용 갈래 없음: F2·Q2)`, B.shown && B.paused && B.seen && B.due === 0 && Math.abs(B.wait - delay4) < 0.1, JSON.stringify(B));
  check('A-late: 콘솔 에러 없음(봇 판)', botRun.errors.length === 0, botRun.errors.slice(0, 3).join(' | '));
  await botRun.ctx.close();

  // '왕의 파티·참치 나라의 날 준비 완료'를 본 저장(needs-party·needs-nation)은 지금 조건을 못 채웠으면 불러올 때 그 열쇠를 지운다
  // (채웠으면 둔다). 4단계 판: 모둠 접시대까지 사고 모둠 120 · 파티 대성공 2, 김밥 240줄(채움) / 239줄(못 채움)
  const mk = await open('?nosave&nofx&fixed');
  await mk.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
  const saves = await mk.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    T.jump(4);
    for (const id of ['partygate', 'ucounter', 'sushirail', 'platter']) if (!g.unlocked.has(id)) g.unlock(id, false);
    const n = g.needsOf('kingparty');
    Object.assign(g.stats, { moduum: n.moduum, parties: n.parties });
    const one = (kimbap) => {
      g.stats.kimbap = kimbap;
      g.firsts.add('needs-party');
      g.firsts.add('needs-nation');
      const d = JSON.parse(JSON.stringify(g.serialize()));
      return d;
    };
    return { met: one(n.kimbap), unmet: one(n.kimbap - 1) };
  });
  await mk.ctx.close();
  const loaded = {};
  for (const k of ['met', 'unmet']) {
    const o = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(saves[k])} } } };`);
    await o.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    loaded[k] = await o.page.evaluate(() => {
      const g = window.tunaDock.game;
      return { feast: g.firsts.has('needs-party'), farewell: g.firsts.has('needs-nation'), met: g.needsMet(g.needsOf('kingparty')), kimbap: g.stats.kimbap, inSave: true };
    });
    loaded[k].errors = o.errors.length;
    await o.ctx.close();
  }
  check('A-late: 불러올 때 왕의 파티·참치 나라의 날 조건을 못 채웠으면 예전 "준비 완료" 열쇠를 지운다(채운 것은 둔다: S5)', saves.met.firsts.includes('needs-party') && saves.unmet.firsts.includes('needs-party') && loaded.met.met && loaded.met.feast && !loaded.met.farewell && !loaded.unmet.met && !loaded.unmet.feast && !loaded.unmet.farewell && loaded.met.errors + loaded.unmet.errors === 0, JSON.stringify(loaded));

  // ── A-core6: 규칙 6 일판·승진·화물 썰매 섞어 싣기 ──
  // 손님·주문·사건이 판을 흔들지 않게 시계를 멀리 두고, 일판은 진짜 일꾼(일꾼 1·2호)에게 가짜 일 목록을 붙여 plan(h)를 직접 부른다
  const core = await open('?nosave&nofx&fixed');
  await core.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
  const C6 = await core.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    g.tut = 4;
    const out = {};
    const calm = () => {
      if (g.orders) g.orders.t = 1e9;
      if (g.giant) g.giant.t = 1e9;
      if (g.tide) g.tide.t = 1e9;
      if (g.market && g.market.tour) g.market.tour.t = 1e9;
    };
    for (const id of ['armA', 'orders', 'worker1', 'sled', 'skewerA', 'laserA', 'boots', 'expand1', 'netA', 'tableB', 'lineB', 'armB', 'skewerB', 'worker2']) g.unlock(id, false);
    calm();
    const w1 = g.crew.get('worker1');
    const w2 = g.crew.get('worker2');
    out.wired = { w1: w1.planner.jobs.map((j) => j.id), w2: w2.planner.jobs.map((j) => j.id), rest1: w1.rest };
    // 가짜 일: 집는 곳·받는 곳이 진짜 더미 자리(걸음 셈)지만 수는 손으로 정한다
    const st = (x, z) => [x, z];
    const fake = (id, o) => ({ id, tier: 1, source: { stack: o.stack || { count: 0 }, stand: o.from || st(0, 0), kind: 'steak' }, sink: { key: o.key || id, stand: o.to || st(1, 0), canAccept: () => true, push: () => {}, kind: 'steak' }, want: () => o.want ?? 6, stock: () => o.stock ?? 6, primary: !!o.primary });
    const at = (h, x, z) => h.root.position.set(x, h.root.position.y, z);
    const P = g.helperJobs(w1, [fake('a', { from: [2, 0], to: [3, 0] }), fake('b', { from: [2, 0], to: [3, 0], primary: true })]);
    at(w1, 0, 0);
    w1.lastJob = null;
    const pick1 = [0, 1, 2].map(() => {
      P.release(w1);
      w1.lastJob = null;
      const j = P.plan(w1);
      return j && j.id;
    });
    // 같은 점수면 목록 앞(난수 없음): 순서를 바꾸면 다른 일이 뽑힌다
    const twin = (a, b) => {
      const Q = g.helperJobs(w1, [fake(a, { from: [2, 0], to: [3, 0] }), fake(b, { from: [2, 0], to: [3, 0] })]);
      w1.lastJob = null;
      const j = Q.plan(w1);
      Q.release(w1);
      return j && j.id;
    };
    const tie = [twin('x', 'y'), twin('y', 'x')];
    // 문턱: 한 장뿐인데 멀면(걸음 20 → −0.5) 아무 일도 안 고른다. 지난번과 같은 일이면 0.1 더한다
    const Far = g.helperJobs(w1, [fake('far', { from: [12, 0], to: [20, 0], stock: 1 })]);
    w1.lastJob = null;
    const far = Far.plan(w1);
    // 점수 = min(want, stock, 품)/품 + 0.25 제 일 + 0.1 지난 일 − 걸음/40: 반 짐(3/6)인 제 일과 꽉 찬 짐(6/6)인 남의 일 견주기
    const Mix = g.helperJobs(w1, [fake('half', { from: [1, 0], to: [2, 0], stock: 3, primary: true }), fake('full', { from: [1, 0], to: [2, 0] })]);
    w1.lastJob = 'half';
    const mixPick = Mix.plan(w1);
    Mix.release(w1);
    out.plan = { pick1, tie, far: far ? far.id : null, mix: mixPick && mixPick.id };
    // 몫 잡기: 같은 더미(8장)·같은 받는 곳(자리 8)을 두 일꾼이 고르면 둘째는 남은 2장만 잡는다. 놓으면 풀린다
    const heap = { count: 8 };
    const shared = (h) => g.helperJobs(h, [fake('s', { stack: heap, key: 'sink-s', from: [2, 0], to: [3, 0], want: 8, stock: 8, primary: true })]);
    const P1 = shared(w1);
    const P2 = shared(w2);
    at(w1, 0, 0);
    at(w2, 0, 0);
    const j1 = P1.plan(w1);
    const n1 = P1.units(w1, j1);
    const j2 = P2.plan(w2);
    const n2 = j2 ? P2.units(w2, j2) : 0;
    const left2 = P1.units(w1, j1);
    P1.release(w1);
    const free2 = P2.units(w2, j2);
    P2.release(w2);
    out.claims = { j1: j1 && j1.id, n1, j2: j2 && j2.id, n2, left2, free2 };
    // 가짜 더미에서 집으러 가지 않게 일꾼 2호는 빈 일판으로 쉬게 한다(아래에서 진짜 일판으로 되돌린다)
    g.helperJobs(w2, [], { rest: [3.6, -6.4] });
    // 쉬는 자리와 다시 고르기: 할 일이 없으면 rest로 가서 서 있고, 일이 생기면 0.5초 안에 고른다
    let want = 0;
    const R = g.helperJobs(w1, [{ ...fake('later', { from: [2, -2.4], to: [2.6, -3] }), want: () => want }], { rest: [-2.5, -0.8] });
    w1.carry.clear((m) => g.pools.release(m));
    w1.state = 'toSource';
    w1.planned = false;
    w1.via = [];
    w1.route = [];
    g.simulate(3);
    const restAt = Math.hypot(w1.root.position.x + 2.5, w1.root.position.z + 0.8);
    const idlePlanned = w1.planned;
    want = 6;
    g.simulate(0.6);
    out.rest = { restAt: +restAt.toFixed(3), idlePlanned, planned: w1.planned, job: w1.job && w1.job.id, rest: R.rest };
    // 진짜 일판으로 되돌린다(설비가 바뀌면 다시 짠다: crewSig를 지워 바로)
    g.crewSig = '';
    g.wireCrew(false);
    // 요리 마당·주방 보조·덮밥 일꾼: 주방 보조는 그릴 쟁반(제 일) → 2번 판매대, 덮밥 일꾼을 산 뒤 서빙·덮밥 일꾼은 마당 일 셋을 나눈다
    for (const id of ['flags', 'yard', 'netB', 'cook', 'server', 'sled2', 'pot', 'turbo', 'recipe', 'premium']) g.unlock(id, false);
    calm();
    out.serverBefore = g.crew.get('server').planner ? 'board' : 'single';
    out.preSled3 = { mixed: g.player.carry.mixed };
    // 서서 싣기(ECON.core.carry.pick): 섞어 싣기 전에는 다른 종류를 못 집는다('한 종류만' 말풍선 시계), 화물 썰매 뒤에도 어느 종류든 0.25초 서 있어야 싣는다
    const K = g.kitchen;
    const c = g.player.carry;
    const heapA = g.lines[0].laser.heap;
    for (const h of g.helpers) g.helperJobs(h, [], { rest: [-8, -6] });
    const srvSpeed = K.server.walkSpeed;
    K.server.walkSpeed = 0;
    const zc = (z) => (z.r != null ? [z.x, z.z] : [(z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2]);
    const go = (z) => T.teleport(...zc(z));
    // 어느 칸·패드에도 안 걸리는 자리(본 캠프 서쪽 가운데)
    const away = () => {
      T.teleport(-6.5, 2.6);
      g.simulate(0.1);
    };
    const fill = () => {
      while (heapA.count < 20) heapA.add(g.pools.steak(false), { instant: true });
      while (K.grill.out.count < 12) K.grill.out.add(g.pools.gui(false), { instant: true });
    };
    const runs = () => JSON.stringify(c.runs());
    fill();
    go(g.lines[0].source.zone);
    g.simulate(0.5);
    go(K.grill.source.zone);
    g.simulate(1.0);
    out.single = { runs: runs(), mixT: +g.mixT.toFixed(2) };
    away();
    g.unlock('sled3', false);
    calm();
    out.mixed = c.mixed;
    fill();
    const s0 = runs();
    go(K.grill.source.zone);
    g.simulate(0.2);
    const g02 = runs();
    g.simulate(0.3);
    const g05 = runs();
    // 같은 종류도 0.25초 서면: 더미로 돌아가 0.4초면 스테이크가 스테이크 줄에 끼고(종류 띠 그대로), 구이 줄은 위에 남는다
    go(g.lines[0].source.zone);
    g.simulate(0.4);
    const back = runs();
    // 섞은 탑의 띠: 스테이크 줄의 물건이 모두 구이 줄 아래 칸에 있다(탑 배치 차례 = 줄 차례)
    const idx = c.items.map((m) => m.userData.kind);
    const banded = idx.lastIndexOf('steak') < idx.indexOf('gui');
    out.gate = { s0, g02, g05, back, banded };
    // 받는 곳: 판매대 칸은 스테이크만 받고 구이는 남는다(말풍선 없음: 받는 종류가 있다). 구이만 남으면 판매대 칸에서 '안 받는' 말풍선 시계가 돈다
    // 식당 창구는 구이·덮밥만 받는다: 스테이크도 들고 있으면 구이를 받으니 '안 받는' 말풍선이 없고, 구이를 다 내려놓은 뒤 스테이크만 남으면 돈다.
    // 판매대 칸은 스테이크를 받는다
    away();
    // 구이를 넉넉히(초당 약 30개 내려놓으니 0.2초 뒤에도 구이가 남게)
    for (let i = 0; i < 8; i++) c.add(g.pools.gui(false), { instant: true });
    go(K.counter.zone);
    g.simulate(0.2);
    const refuseMixed = g.refuseT;
    g.simulate(1.2);
    const afterCounter = runs();
    g.simulate(0.6);
    const refuseOnly = +g.refuseT.toFixed(2);
    while (g.tables[0].shop.stack.count) g.pools.release(g.tables[0].shop.stack.take());
    go(g.tables[0].shop.zone);
    g.simulate(1.6);
    out.drop = { refuseMixed, afterCounter, refuseOnly, afterTable: runs() };
    // A-pick: 걸어서 지나가면 0개, 서면 0.25초 뒤부터 싣는다(발밑 고리가 찬다), 옮기는 빠르기는 프레임 길이와 상관없이 초당 약 30개
    {
      away();
      c.clear((m) => g.pools.release(m));
      const hz = g.lines[0].source.zone;
      while (heapA.count < 60) heapA.add(g.pools.steak(false), { instant: true });
      const notice0 = g.canNotifyOnce('pickStand');
      T.teleport(hz.x0 - 0.6, -0.9);
      g.input.override = { x: g.camRight.x, y: g.camForward.x };
      let inside = 0;
      let maxN = 0;
      for (let i = 0; i < 36; i++) {
        g.simulate(1 / 30);
        if (g.player.x >= hz.x0 && g.player.x <= hz.x1 && g.player.z >= hz.z0 && g.player.z <= hz.z1) inside++;
        maxN = Math.max(maxN, c.count);
      }
      g.input.override = null;
      const walk = { inside, maxN, endX: +g.player.x.toFixed(2), x1: hz.x1, notice: notice0 && !g.canNotifyOnce('pickStand') };
      away();
      T.teleport(...g.lines[0].source.stand);
      g.simulate(0.1);
      const ring1 = { n: c.count, visible: !!g.pickRing && g.pickRing.visible };
      // 반쯤 찬 채 멈추면(카드·메뉴) 고리는 숨는다
      g.paused = true;
      g.simulate(1 / 30);
      ring1.pausedHidden = !g.pickRing.visible;
      g.paused = false;
      g.simulate(0.1);
      const n02 = c.count;
      g.simulate(0.3);
      const stand = { ring1, n02, n05: c.count, ringAfter: !!g.pickRing && g.pickRing.visible };
      // 같은 0.5초(서기 문턱을 넘긴 뒤)에 30·60·120fps로 옮긴 수
      const rate = [1 / 30, 1 / 60, 1 / 120].map((dt) => {
        away();
        c.clear((m) => g.pools.release(m));
        while (heapA.count < 60) heapA.add(g.pools.steak(false), { instant: true });
        T.teleport(...g.lines[0].source.stand);
        g.simulate(0.3, dt);
        const n0 = c.count;
        g.simulate(0.5, dt);
        return c.count - n0;
      });
      away();
      c.clear((m) => g.pools.release(m));
      out.pick = { walk, stand, rate };
    }
    // 주문 썰매는 모자란 종류를 한 번 서서 다 받는다(스테이크 4 · 구이 2 · 덮밥 1), 남는 것은 품에 남는다
    away();
    c.clear((m) => g.pools.release(m));
    for (const [k, n] of [['steak', 6], ['gui', 3], ['jeon', 2]]) for (let i = 0; i < n; i++) c.add(g.pools.item(k, false), { instant: true });
    const O = g.orders;
    O.restore(30, { need: { steak: 4, gui: 2, jeon: 1 }, tLeft: 50, tTotal: 60, first: false, bed: [] });
    const done0 = g.stats.orders;
    go(O.zone);
    g.simulate(1.0);
    out.order = { runs: runs(), orders: g.stats.orders - done0, state: O.state };
    // 승진(캠프 조): 18마디까지 사고 캠프 조 승진. 품 ×1.5, 일꾼 1·2호에 그릴 쟁반 일, 옷(앞치마·머리띠)이 일꾼 몸에 붙는다
    away();
    c.clear((m) => g.pools.release(m));
    g.crewSig = '';
    g.wireCrew(false);
    K.server.walkSpeed = srvSpeed;
    for (const id of ['festival', 'market', 'sushi', 'prep', 'bowl', 'chef', 'stage', 'sauce', 'lineC', 'harpoon2', 'hauler', 'worker3', 'tour', 'twin', 'harbor', 'packer', 'ship']) g.unlock(id, false);
    calm();
    out.yard = ['server', 'bowl', 'prep'].map((l) => [l, g.crew.get(l).planner ? g.crew.get(l).planner.jobs.map((j) => j.id).join('+') : '-']);
    out.hauler = !!g.hauler && typeof g.hauler.update === 'function';
    const capsBefore = ['worker1', 'worker2', 'prep'].map((l) => g.crew.get(l).carry.capacity);
    g.unlock('promo1', false);
    const crew = ['worker1', 'worker2', 'prep'].map((l) => g.crew.get(l));
    out.promo = {
      before: capsBefore,
      after: crew.map((h) => h.carry.capacity),
      dressed: crew.map((h) => !!h.promo && h.promo.root.parent === h.root),
      jobs: crew.map((h) => h.planner.jobs.map((j) => j.id).join('+')),
      camp: g.promoted('camp'),
      market: g.promoted('market'),
      w3: g.crew.get('worker3').carry.capacity,
    };
    // 값 먼저: 1번 더미 30장, 그릴 쟁반이 비었으면(윗 등급이 바란다) 승진한 일꾼 1호의 판매대 일은 한 장도 못 집고(36장을 남긴다),
    // 더미가 50장이면 그 위 14장만. 그릴 쟁반이 꽉 차면(바라지 않으면) 30장을 다 본다. 일꾼이 남길 때 '요리 몫은 남겨요' 시계가 돈다
    const h1 = crew[0];
    const tj = h1.planner.jobs.find((j) => j.id === 'table0');
    const setHeap = (n) => {
      while (heapA.count > n) g.pools.release(heapA.take());
      while (heapA.count < n) heapA.add(g.pools.steak(false), { instant: true });
    };
    // 일꾼들이 잡아 둔 몫을 풀고 잰다(윗 등급 몫이 그 몫으로도 바뀐다)
    const freeAll = () => g.crew.forEach((h) => h.planner && h.planner.release(h));
    freeAll();
    while (K.grill.in.count) g.pools.release(K.grill.in.take());
    setHeap(30);
    const s30 = tj.stock(h1);
    setHeap(50);
    const s50 = tj.stock(h1);
    while (!K.grill.in.full) K.grill.in.add(g.pools.steak(false), { instant: true });
    freeAll();
    setHeap(30);
    const sFull = tj.stock(h1);
    while (K.grill.in.count) g.pools.release(K.grill.in.take());
    setHeap(30);
    // 판매대에 자리를 내고 다시 고르게 한다
    while (g.tables[0].shop.stack.count) g.pools.release(g.tables[0].shop.stack.take());
    h1.carry.clear((m) => g.pools.release(m));
    h1.state = 'toSource';
    h1.planned = false;
    h1.keepT = 0;
    h1.keepGap = 0;
    h1.planT = 0;
    g.simulate(0.2);
    out.reserve = { s30, s50, sFull, held: h1.planner.held, keepT: +h1.keepT.toFixed(2), job: h1.job && h1.job.id };
    // 시장 조 승진(22마디): 왕국까지 산 뒤. 일꾼 3호·포장 일꾼 품 ×1.5와 별 모자 띠
    for (const id of ['packhand', 'crane', 'belt', 'expo', 'kingdom', 'sardine', 'pen']) g.unlock(id, false);
    calm();
    const m3 = ['worker3', 'packhand'].map((l) => g.crew.get(l).carry.capacity);
    g.unlock('promo2', false);
    out.promo2 = { before: m3, after: ['worker3', 'packhand'].map((l) => g.crew.get(l).carry.capacity), dressed: ['worker3', 'packhand'].map((l) => !!g.crew.get(l).promo), market: g.promoted('market') };
    // 주먹밥 틀 전에는 그릴(2)이 초밥(3)·포장대(4) 아래, 틀을 사면 4.5로 포장대 위. 2번 더미에 초밥·포장대 등급 일(시장 조가
    // 먼 더미에서 집을 때의 꼴: 남길 몫은 game.tierKeep)을 붙여 본다. 일꾼 1·2호는 쉬게 해서 그릴 일은 주방 보조(2번 더미)의 것만 남긴다
    const heapB = g.lines[1].laser.heap;
    const heapC = g.lines[2].laser.heap;
    const setN = (st, n) => {
      while (st.count > n) g.pools.release(st.take());
      while (st.count < n) st.add(g.pools.steak(false), { instant: true });
    };
    const w3 = g.crew.get('worker3');
    const tj2 = crew[1].planner.jobs.find((j) => j.id === 'table1');
    g.helperJobs(crew[0], [], { rest: [-8, -6] });
    g.helperJobs(crew[1], [], { rest: [3.6, -6.4] });
    const fakeSink = (key) => ({ key, stand: [27, -6.5], canAccept: () => true, push: () => {}, kind: 'steak' });
    const srcOf = (i) => ({ stack: g.lines[i].laser.heap, stand: g.lines[i].source.stand, kind: 'steak' });
    const tierJob = (id, tier, src) => ({ id, tier, source: src, sink: fakeSink(id), want: () => 6, stock: (h) => Math.max(0, src.stack.count - g.tierKeep(src.stack, tier, h)) });
    const sj = tierJob('sushiB', g.tierOf('sushi'), srcOf(1));
    g.helperJobs(w3, [sj, tierJob('packC', g.tierOf('packer'), srcOf(2))], { rest: [19, -1] });
    const emptyGrill = () => {
      while (K.grill.in.count) g.pools.release(K.grill.in.take());
    };
    const fillGrill = () => {
      while (!K.grill.in.full) K.grill.in.add(g.pools.steak(false), { instant: true });
    };
    const clearClaims = () => {
      freeAll();
      g.board.release(g.hauler);
    };
    // 포장 일꾼도 쉬게 한다: 시장 조 승진(위에서 산 promo2) 뒤 포장 일꾼은 가장 많은 먼 더미(여기서는 50장인 2번 더미)에서 포장대로 나르는
    // 포장대 등급 일(market.js 반장 '먼 길')을 얻는다. 그 일이 2번 더미를 바라면 초밥 등급 일은 규칙대로 36장을 남겨(14) 그릴과 견주는 이 검사가
    // 흐려진다. 일판은 설비가 바뀌면 다시 짜이므로(틀까지 산 뒤에도) 볼 때마다 비운다
    const idlePackhand = () => {
      // (시장 조 승진의 먼 더미 일은 market.js crewJobs '반장' 줄)
      const ph = g.crew.get('packhand');
      if (ph) g.helperJobs(ph, [], { rest: [ph.root.position.x, ph.root.position.z] });
    };
    const tierLook = () => {
      const o = { grill: g.tierOf('grill'), sushi: g.tierOf('sushi'), packer: g.tierOf('packer'), hauler: g.tierOf('hauler') };
      idlePackhand();
      clearClaims();
      setN(heapB, 50);
      // 그릴 쟁반이 꽉 차도(그릴이 안 바란다) 초밥·포장대 일이 바라면 승진한 판매대 일은 36장을 남긴다
      fillGrill();
      o.tableKeep = tj2.stock(crew[1]);
      o.sushiGrillFull = sj.stock(w3);
      // 그릴 쟁반이 굶으면: 초밥·포장대 일이 그릴에 양보하나(틀 전에는 아니다, 틀 뒤에는 36장을 남긴다)
      emptyGrill();
      o.sushiGrillHungry = sj.stock(w3);
      // 포장대 등급 일이 이 더미에서 남길 몫(game.tierKeep)
      o.packKeep = g.tierKeep(heapB, g.tierOf('packer'), w3);
      o.abovePacker = g.board.wantAbove(heapB, g.tierOf('packer'));
      // 나눔 일꾼: 1번 더미 100, 2번 더미 46(그릴이 굶는다), 3번 더미 40(포장대 등급 일이 굶는다). 받는 쪽은 틀 전에는 덜 찬 3번, 틀 뒤에는 그릴이 굶는 2번
      setN(heapA, 100);
      setN(heapB, 46);
      setN(heapC, 40);
      clearClaims();
      const p = g.hauler.plan();
      o.haul = p ? [p.from, p.to] : null;
      o.top = g.heapNeed().map((r) => r.top);
      return o;
    };
    const tier0 = tierLook();
    // 4단계 문(참치 파티)을 산 뒤에도 일 등급은 그대로다(helpers.js tierOf)
    for (const p of g.pads) if (p.def.step <= g.padById.get('partygate').def.step && !g.unlocked.has(p.def.id)) g.unlock(p.def.id, false);
    calm();
    if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
    if (g.whale) g.whale.t = 1e9;
    out.tiers = { before: tier0, after: tierLook(), door4: g.unlocked.has('partygate') };
    clearClaims();
    g.simulate(2);
    return out;
  });
  check('A-core6: 일판이 일꾼 1·2호에 붙는다(제 판매대가 제 일, 다른 판매대), 쉬는 자리는 제 더미', C6.wired.w1.join() === 'table0,table1' && C6.wired.w2.join() === 'table1,table0' && Array.isArray(C6.wired.rest1), JSON.stringify(C6.wired));
  check('A-core6: 일 고르기는 늘 같다(제 일 0.25가 이긴다, 같은 점수면 목록 앞, 걸음이 멀면 문턱 0.34 아래라 안 고른다, 반 짐 제 일(0.5+0.25+0.1)이 꽉 찬 남의 일(1.0)을 못 이긴다)', C6.plan.pick1.join() === 'b,b,b' && C6.plan.tie.join() === 'x,y' && C6.plan.far === null && C6.plan.mix === 'full', JSON.stringify(C6.plan));
  check('A-core6: 몫 잡기 — 같은 더미 8장을 둘이 고르면 첫째 6장(품), 둘째는 남은 2장만, 첫째가 놓으면 둘째가 품만큼(6) 본다', C6.claims.j1 === 's' && C6.claims.n1 === 6 && C6.claims.j2 === 's' && C6.claims.n2 === 2 && C6.claims.left2 === 6 && C6.claims.free2 === 6, JSON.stringify(C6.claims));
  check('A-core6: 할 일이 없으면 쉬는 자리에서 기다리고(고른 일 없음), 일이 생기면 0.5초마다 다시 골라 0.6초 안에 간다', C6.rest.restAt < 0.2 && C6.rest.idlePlanned === false && C6.rest.planned === true && C6.rest.job === 'later', JSON.stringify(C6.rest));
  check('A-core6: 서빙 일꾼은 덮밥 일꾼 전에는 예전 한 길, 덮밥 일꾼 뒤에는 서빙·덮밥 일꾼이 마당 일 셋(구이→창구·구이→솥·덮밥→창구)을 나눈다, 주방 보조는 그릴 쟁반 → 2번 판매대', C6.serverBefore === 'single' && C6.yard.every(([l, j]) => (l === 'prep' ? j === 'grill+table1' : j === 'counter+pot+jeon')), JSON.stringify({ before: C6.serverBefore, yard: C6.yard }));
  check('A-core6: 화물 썰매 전에는 한 종류만(구이 칸에 1초 서도 안 실리고 "한 종류만" 시계가 돈다), 화물 썰매부터 섞어 싣기', C6.preSled3.mixed === false && /^\[\["steak",\d+\]\]$/.test(C6.single.runs) && C6.single.mixT > 0.4 && C6.mixed === true, JSON.stringify({ pre: C6.preSled3, single: C6.single, mixed: C6.mixed }));
  {
    const n0 = /"steak",(\d+)/.exec(C6.gate.s0);
    const gN = /"gui",(\d+)/.exec(C6.gate.g05);
    const bN = /"steak",(\d+)/.exec(C6.gate.back);
    check('A-core6: 새 종류는 그 칸에 0.25초 서 있어야 싣는다(0.2초 0개, 0.5초면 실린다), 같은 종류도 0.25초 서면 제 줄에 끼고 탑은 종류 띠로 나뉜다', C6.gate.g02 === C6.gate.s0 && !!gN && +gN[1] >= 1 && C6.gate.g05.startsWith(C6.gate.s0.slice(0, -1)) && !!bN && +bN[1] > +n0[1] && /\["gui",\d+\]\]$/.test(C6.gate.back) && C6.gate.banded, JSON.stringify(C6.gate));
  }
  {
    const P = C6.pick;
    check('A-pick: 더미 칸을 걸어서 지나가면 한 개도 안 실리고 "잠깐 서면 실려요" 알림이 한 번 뜬다', P.walk.inside >= 10 && P.walk.maxN === 0 && P.walk.endX > P.walk.x1 && P.walk.notice, JSON.stringify(P.walk));
    check('A-pick: 서면 발밑 고리가 차고(0.1초 고리 보임 · 0개, 멈추면 숨음, 0.2초 0개) 0.25초 뒤부터 싣는다(0.5초 5개 넘게, 고리는 숨는다)', P.stand.ring1.visible && P.stand.ring1.pausedHidden && P.stand.ring1.n === 0 && P.stand.n02 === 0 && P.stand.n05 >= 5 && !P.stand.ringAfter, JSON.stringify(P.stand));
    check('A-pick: 옮기는 빠르기는 프레임과 상관없다(0.5초에 30·60·120fps 모두 14~17개)', P.rate.every((n) => n >= 14 && n <= 17), JSON.stringify(P.rate));
  }
  check('A-core6: 받는 곳마다 맨 위부터 받는 줄을 내려놓는다(창구는 구이, 판매대는 스테이크), "안 받는" 말풍선은 품의 어느 종류도 안 받을 때만', C6.drop.refuseMixed === 0 && /^\[\["steak",\d+\]\]$/.test(C6.drop.afterCounter) && C6.drop.refuseOnly > 0.4 && C6.drop.afterTable === '[]', JSON.stringify(C6.drop));
  check('A-core6: 주문 썰매는 모자란 종류(스테이크 4·구이 2·덮밥 1)를 한 번 서서 다 받고 남는 것은 품에 남는다', C6.order.orders === 1 && C6.order.runs === '[["steak",2],["gui",1],["jeon",1]]', JSON.stringify(C6.order));
  check('A-core6: 나눔 일꾼 해금이 game.hauler(자리 표시)를 짓는다', C6.hauler === true, String(C6.hauler));
  check('A-core6: 캠프 조 승진 — 일꾼 1·2호·주방 보조 품 6 → 9, 앞치마·머리띠가 몸에 붙고, 일꾼 1·2호에 그릴 쟁반 일, promoted(camp)만 참', C6.promo.before.join() === '6,6,6' && C6.promo.after.join() === '9,9,9' && C6.promo.dressed.every(Boolean) && C6.promo.jobs[0] === 'table0+table1+grill' && C6.promo.jobs[1] === 'table1+table0+grill' && C6.promo.jobs[2] === 'grill+table1' && C6.promo.camp && !C6.promo.market && C6.promo.w3 === 12, JSON.stringify(C6.promo));
  // 남기는 수는 설정(ECON.core.promo.reserve)에서 읽는다
  const RSV = ECON.core.promo.reserve;
  check(`A-core6: 값 먼저 — 그릴 쟁반이 바라는 동안 승진 일꾼의 판매대 일은 더미에 reserve ${RSV}장을 남긴다(30장 → ${Math.max(0, 30 - RSV)}, 50장 → ${50 - RSV}), 쟁반이 꽉 차면 30장 다, 남기면 "요리 몫은 남겨요"`, C6.reserve.s30 === Math.max(0, 30 - RSV) && C6.reserve.s50 === 50 - RSV && C6.reserve.sFull === 30 && C6.reserve.held > 0 && C6.reserve.keepT > 0, JSON.stringify(C6.reserve));
  check('A-core6: 시장 조 승진 — 일꾼 3호·포장 일꾼 품 ×1.5(12 → 18, 6 → 9)와 별 모자 띠, promoted(market)', C6.promo2.before.join() === '12,6' && C6.promo2.after.join() === '18,9' && C6.promo2.dressed.every(Boolean) && C6.promo2.market, JSON.stringify(C6.promo2));
  {
    const t0 = C6.tiers.before;
    const t1 = C6.tiers.after;
    check(`A-core6 H5: 4단계 문(참치 파티) 전 등급은 그릴 2 < 초밥 3 < 포장대 4 — 승진한 판매대 일은 초밥·포장대 일이 바라면 reserve ${RSV}장을 남기고(예전 그대로), 초밥·포장대 일은 굶는 그릴에 양보하지 않는다`, t0.grill === 2 && t0.sushi === 3 && t0.packer === 4 && t0.tableKeep === 50 - RSV && t0.sushiGrillFull === 50 && t0.sushiGrillHungry === 50 && t0.packKeep === 0 && t0.abovePacker === 0, JSON.stringify(t0));
    check(`A-core6 H5: 4단계 문(참치 파티)을 사도 그릴 등급은 2 그대로 — 초밥·포장대 일은 굶는 그릴에 양보하지 않고, 승진한 판매대 일은 예전처럼 reserve ${RSV}장을 남긴다(4단계 일꾼은 모자란 곳으로 고른다: party.js crewJobs)`, C6.tiers.door4 && t1.grill === 2 && t1.sushi === 3 && t1.packer === 4 && t1.tableKeep === 50 - RSV && t1.sushiGrillFull === 50 && t1.sushiGrillHungry === 50 && t1.packKeep === 0 && t1.abovePacker === 0, JSON.stringify(t1));
    check('A-core6 H5: 나눔 일꾼의 받는 쪽 — 4단계 문 전·뒤 모두 덜 찬 3번 더미(40, 포장대 등급 일이 굶는다)를 가장 모자라게 본다(heapNeed top 그대로)', !!t0.haul && t0.haul.join() === '0,2' && !!t1.haul && t1.haul.join() === '0,2' && t0.top[1] === 3 && t1.top[1] === 3 && t1.top[2] === 4, JSON.stringify({ before: [t0.haul, t0.top], after: [t1.haul, t1.top] }));
  }
  check('A-core6: 콘솔 에러 없음', core.errors.length === 0, core.errors.slice(0, 3).join(' | '));
  await core.ctx.close();
});

// ───────────── B. 저장 → 불러오기 ─────────────
await section('B. 저장·불러오기', async () => {
  const first = await open('?nosave&nofx&fixed');
  const snap = await first.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    g.tut = 4;
    for (const id of ['armA', 'sled', 'worker1', 'netA', 'laserA', 'boots', 'expand1']) g.unlock(id, false);
    T.bot(true);
    g.simulate(70);
    T.bot(false);
    // 그물 발판에 세워 상자와 레일을 채운 채로 저장한다
    T.teleport(g.nets[0].zone.x, g.nets[0].zone.z);
    g.simulate(9);
    const line = g.lines[0];
    const pipeline = line.hoist.items.length + (line.hoist.tub ? line.hoist.tub.count : 0);
    // 이 순간 캠프에 있는 스테이크(아직 참치인 것은 여섯 조각으로 친다)를 저장 코드와 따로 센다
    let n = 0;
    let gold = 0;
    const add = (m, k = 1) => {
      if (!m) return;
      n += k;
      if (m.userData.gold) gold += k;
    };
    for (const l of g.lines) {
      l.laser.heap.items.forEach((m) => add(m));
      if (l.hoist.tub) l.hoist.tub.fish.forEach((m) => add(m, 6));
      l.hoist.items.forEach((it) => add(it.fish, 6));
      if (l.laser.fish) add(l.laser.fish, l.laser.state === 'cut' ? 6 - l.laser.cuts : 6);
      n += l.backlog.length;
      gold += l.backlog.filter(Boolean).length;
    }
    g.nets.forEach((nt) => nt.caught.forEach((m) => add(m, 6)));
    g.arms.forEach((a) => add(a.mesh, 6));
    add(g.harpoon.fishMesh, 6);
    for (const tb of g.tables) {
      tb.shop.stack.items.forEach((m) => add(m));
      tb.shop.queue.forEach((c) => c.basket.items.forEach((m) => add(m)));
    }
    g.helpers.forEach((h) => h.carry.items.forEach((m) => add(m)));
    g.player.carry.items.forEach((m) => add(m));
    const save = JSON.parse(JSON.stringify(g.serialize()));
    return { save, pipeline, stock: { n, gold }, heap: line.laser.heap.count, money: g.money, unlocked: [...g.unlocked], player: [g.player.x, g.player.z] };
  });
  // 아직 썰지 않은 참치는 스테이크로 바꾸지 않고 마릿수로 적는다(다시 열어 레이저 시간을 건너뛰지 못하게)
  check('손질 중이던 참치는 마릿수 그대로 저장된다(스테이크로 미리 바꾸지 않는다)', snap.pipeline > 0 && Array.isArray(snap.save.tuna) && snap.save.tuna[0].length >= snap.pipeline, `레일·상자 ${snap.pipeline}마리 → 저장 ${snap.save.tuna && snap.save.tuna[0].length}마리`);
  const lists = [...snap.save.heaps, ...snap.save.backlog, ...snap.save.tables, snap.save.carry];
  const tunaN = snap.save.tuna.reduce((a, l) => a + l.length, 0);
  const tunaGold = snap.save.tuna.reduce((a, l) => a + l.filter(Boolean).length, 0);
  const saved = { n: lists.reduce((a, l) => a + l.length, 0) + tunaN * 6, gold: lists.reduce((a, l) => a + l.filter(Boolean).length, 0) + tunaGold * 6 };
  check('저장된 스테이크 수(참치는 여섯 장으로)가 그 순간 캠프에 있던 것과 같다(황금 포함)', saved.n === snap.stock.n && saved.gold === snap.stock.gold, `캠프 ${snap.stock.n}(황금 ${snap.stock.gold}) → 저장 ${saved.n}(황금 ${saved.gold}), 참치 ${tunaN}마리`);
  await first.ctx.close();

  const second = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(snap.save)} } } };`);
  await second.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 60000 });
  const back = await second.page.evaluate(() => {
    const g = window.tunaDock.game;
    const h = g.helpers[0];
    const stand = g.lines[0].source.stand;
    const all = [...g.lines.map((l) => l.laser.heap.items), ...g.tables.map((tb) => tb.shop.stack.items), g.player.carry.items];
    const waiting = g.lines.reduce((a, l) => a + l.backlog.length, 0);
    // 되살린 참치(얼음 통·레일)는 여섯 장으로 친다
    const fish = g.lines.flatMap((l) => [...(l.hoist.tub ? l.hoist.tub.fish : []), ...l.hoist.items.map((it) => it.fish)]);
    return {
      total: all.reduce((a, l) => a + l.length, 0) + waiting + fish.length * 6,
      gold: all.reduce((a, l) => a + l.filter((m) => m.userData.gold).length, 0) + g.lines.reduce((a, l) => a + l.backlog.filter(Boolean).length, 0) + fish.filter((m) => m.userData.gold).length * 6,
      fish: fish.length,
      backlog: waiting,
      money: g.money,
      unlocked: [...g.unlocked],
      heap: g.lines[0].laser.heap.count,
      rootOff: Math.hypot(g.player.root.position.x - g.player.x, g.player.root.position.z - g.player.z),
      player: [g.player.x, g.player.z],
      helperOff: h ? Math.hypot(h.root.position.x - stand[0], h.root.position.z - stand[1]) : -1,
      label: document.getElementById('btn-start').textContent,
    };
  });
  check('돈·해금이 그대로 돌아온다', back.money === snap.money && back.unlocked.join() === snap.unlocked.join(), `$${back.money}, ${back.unlocked.length}개`);
  check('더미가 저장한 만큼(상한 108) 돌아온다', back.heap === Math.min(108, snap.save.heaps[0].length), `${back.heap}`);
  check('불러온 뒤에도 스테이크가 하나도 줄지 않는다(황금 포함, 참치는 통·레일로 돌아온다)', back.total === snap.stock.n && back.gold === snap.stock.gold && back.fish === tunaN, `${back.total}(황금 ${back.gold}) / ${snap.stock.n}(황금 ${snap.stock.gold}), 참치 ${back.fish}/${tunaN}마리`);
  check('이어하기 화면에서 캐릭터가 저장한 자리에 서 있다', back.rootOff < 1e-6 && Math.hypot(back.player[0] - snap.player[0], back.player[1] - snap.player[1]) < 1e-6, `어긋남 ${back.rootOff.toFixed(3)}`);
  check('불러온 일꾼은 더미 옆에서 시작한다(탑을 뚫고 걷지 않는다)', back.helperOff >= 0 && back.helperOff < 0.2, `어긋남 ${back.helperOff.toFixed(2)}`);
  check('시작 버튼이 "이어서 장사하기"', back.label.includes('이어서'), back.label);
  const drain = await second.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    const heap = g.lines[0].laser.heap;
    for (let k = 0; k < 30; k++) g.pools.release(heap.take());
    // 밀린 몫이 없는 판이면(참치가 다 통으로 돌아갔다) 하나 넣어 흐름을 본다
    if (!g.lines[0].backlog.length) g.lines[0].backlog.push(0, 0, 0);
    const before = g.lines.reduce((a, l) => a + l.backlog.length, 0);
    g.simulate(6);
    return { before, after: g.lines.reduce((a, l) => a + l.backlog.length, 0) };
  });
  check('더미에 다 못 올린 몫은 자리가 나는 대로 마저 나온다', drain.after < drain.before, `${drain.before} → ${drain.after}`);
  check('B: 콘솔 에러 없음', first.errors.length + second.errors.length === 0, [...first.errors, ...second.errors].slice(0, 3).join(' | '));
  await second.ctx.close();

  // 깨진 저장본이 게임을 벽돌로 만들지 않는다
  const bad = { v: 2, unlocked: ['armB', 'nope'], money: 50, tut: 99, paid: { armA: { toString: null }, sled: 'x' }, stats: { time: 'x', sold: 3, caught: { toString: null }, revenue: [1] }, run: 'oops', player: 'oops', heaps: 'x', cash: [[5, 'a']] };
  const third = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(bad)} } } };`);
  await third.page.waitForTimeout(1500);
  const st = await third.page.evaluate(() => {
    const g = window.tunaDock.game;
    return { disabled: document.getElementById('btn-start').disabled, fatal: !document.getElementById('fatal').hidden, unlocked: g.unlocked.size, money: g.money, tut: g.tut, time: g.stats.time };
  });
  check('선행 해금이 빠진 저장본도 예외 없이 열린다', !st.disabled && !st.fatal && st.unlocked === 0 && st.money === 50 && st.tut >= 0 && st.tut <= 4 && Number.isFinite(st.time) && third.errors.length === 0, `${JSON.stringify(st)} ${third.errors.slice(0, 2).join(' | ')}`);
  await third.ctx.close();

  // 숫자 칸에 묶음 값이 든 저장본: 그 칸만 기본값으로 두고 나머지는 살린다(예외가 나면 부팅이 저장을 통째로 버린다)
  const odd = { v: 2, unlocked: ['armA'], money: { toString: null }, tut: { toString: null }, paid: 'x', stats: { time: 12.5, sold: 3 }, player: [0, 0] };
  const fourth = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(odd)} } } };`);
  await fourth.page.waitForTimeout(1500);
  const st4 = await fourth.page.evaluate(() => {
    const g = window.tunaDock.game;
    return { disabled: document.getElementById('btn-start').disabled, fatal: !document.getElementById('fatal').hidden, unlocked: [...g.unlocked], money: g.money, tut: g.tut, time: g.stats.time, id: g.run.id };
  });
  check('숫자 칸에 묶음 값이 든 저장본도 예외 없이 열리고 멀쩡한 칸은 살아 있다', !st4.disabled && !st4.fatal && st4.unlocked.join() === 'armA' && st4.money === 0 && st4.tut === 0 && st4.time === 12.5 && /^[0-9a-f]{24}$/.test(st4.id) && fourth.errors.length === 0, `${JSON.stringify(st4)} ${fourth.errors.slice(0, 2).join(' | ')}`);
  await fourth.ctx.close();

  // 손댄 숫자: 음수·터무니없는 통계는 버리고, 터무니없는 돈과 환불은 상한에서 멈춘다(무한대·NaN이 되지 않는다)
  const wild = { v: 3, rules: 5, unlocked: ['armA'], money: 1e308, tut: 4, paid: { orders: 1e308 }, stats: { time: 30, gourmets: -1e100, orders: 2.7, sold: 1e300 }, player: [0.4, 0.1] };
  const fifth = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(wild)} } } };`);
  await fifth.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 60000 });
  const st5 = await fifth.page.evaluate(() => {
    const g = window.tunaDock.game;
    return { money: g.money, gourmets: g.stats.gourmets, orders: g.stats.orders, sold: g.stats.sold, legacy: g.run.legacy };
  });
  check(
    '손댄 숫자: 음수·터무니없는 통계는 0으로, 돈은 상한에서 멈추고(유한), 세는 칸은 정수, run 칸이 없는 저장은 예전 판이다(기록 제외)',
    st5.gourmets === 0 && st5.orders === 2 && st5.sold === 0 && Number.isFinite(st5.money) && st5.money <= 1e12 && st5.money > 0 && st5.legacy === true && fifth.errors.length === 0,
    `${JSON.stringify(st5)} ${fifth.errors.slice(0, 2).join(' | ')}`,
  );
  const ids = await fifth.page.evaluate(() => {
    const G = window.tunaDock.game.constructor;
    return [
      G.savedRunId({ v: 2, run: 'oops', stats: { festTime: '900' } }),
      G.savedRunId({ v: 2, run: { id: 12 } }),
      G.savedRunId(null),
    ];
  });
  check('손댄 저장값으로도 이름표가 예외 없이 나온다', ids.every((id) => /^[0-9a-f]{24}$/.test(id)), JSON.stringify(ids));
  await fifth.ctx.close();

  const oddNick = await open('?nofx&fixed');
  await oddNick.page.evaluate(() => localStorage.setItem('tuna-camp-name-v1', '{"toString":null}'));
  await oddNick.page.reload();
  await oddNick.page.click('#btn-start');
  await oddNick.page.click('#btn-menu');
  const name = await oddNick.page.inputValue('#nick-menu-name');
  check('닉네임 저장값이 글자가 아니어도 예외 없이 빈 칸이 보인다', name === '' && oddNick.errors.length === 0, JSON.stringify({ name, errors: oddNick.errors }));
  await oddNick.ctx.close();

  // 두 탭: 같은 브라우저(같은 저장 칸)에서 A가 시작해 저장한 뒤 B가 이어 하며 저장하면, A는 더는 저장하지 않고 안내를 띄운다
  {
    const KEY = 'tuna-camp-save-v1';
    const ctx2 = await browser.newContext({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
    const errs = [];
    const tab = async () => {
      const p = await ctx2.newPage();
      p.setDefaultTimeout(240000);
      p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(base + '?nofx&fixed', { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
      return p;
    };
    const A = await tab();
    const a1 = await A.evaluate((KEY) => {
      const g = window.tunaDock.game;
      window.tunaDock.start();
      g.ui.headless = true;
      g.money = 111;
      const ok = g.save();
      // 숨은 탭처럼 멈춰 둔다: 브라우저는 가려진 탭의 프레임을 멈추지만 헤드리스 탭은 계속 돌아서, B가 켜지는 사이(바쁘면 10초 넘게)
      // A가 5초마다 자동 저장하면 B가 처음 읽은 저장이 낡아 B 쪽이 막힌다(CPU 사정에 따라 결과가 달라진다)
      g.paused = true;
      return { ok, money: JSON.parse(localStorage.getItem(KEY)).money };
    }, KEY);
    const B = await tab();
    const b1 = await B.evaluate((KEY) => {
      const g = window.tunaDock.game;
      window.tunaDock.start();
      g.ui.headless = true;
      g.money = 222;
      const ok = g.save();
      return { ok, money: JSON.parse(localStorage.getItem(KEY)).money };
    }, KEY);
    const a2 = await A.evaluate((KEY) => {
      const g = window.tunaDock.game;
      g.money = 333;
      const ok = g.save();
      return { ok, money: JSON.parse(localStorage.getItem(KEY)).money, fatal: !document.getElementById('fatal').hidden, title: document.getElementById('fatal-title').textContent, paused: g.paused };
    }, KEY);
    const b2 = await B.evaluate((KEY) => {
      const g = window.tunaDock.game;
      g.money = 444;
      const ok = g.save();
      return { ok, money: JSON.parse(localStorage.getItem(KEY)).money };
    }, KEY);
    check(
      '두 탭: 뒤에 이어 한 탭의 저장을 앞 탭이 덮지 않는다(앞 탭은 멈추고 "다른 탭에서 이어 하고 있어요"), 뒤 탭은 계속 저장한다',
      a1.ok && a1.money === 111 && b1.ok && b1.money === 222 && !a2.ok && a2.money === 222 && a2.fatal && a2.title.includes('다른 탭') && a2.paused && b2.ok && b2.money === 444 && errs.length === 0,
      JSON.stringify({ a1, b1, a2, b2, errs: errs.slice(0, 2) }),
    );
    await ctx2.close();
  }

  // ── B-core6: 화물 썰매에 섞어 실은 품의 저장·불러오기(규칙 6: carryKinds) ──
  // 5단계를 배웅 잔치만 빼고 다 지은 판(쾌속 썰매 32칸, 플레이어가 드는 종류가 다 있다: 스테이크·구이·덮밥·상자·정어리·왕주먹밥·알)에서
  // 품을 손으로 채워 저장한다. carryKinds 흔들기: 씨앗 난수로 줄(종류·수·황금)을 40번 만들어 저장 → 불러오기(restore가 쓰는 restoreCarry) →
  // 같은지 본다. 손댄 저장의 '진주'(받는 곳이 없는 종류)는 스테이크로. 돈은 MONEY_MAX에서 멈추고 저장의
  // 통계는 사본이다
  const mixA = await open('?nosave&nofx&fixed');
  await mixA.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
  const MX = await mixA.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    T.jump(6);
    for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    }
    g.paused = false;
    for (const p of g.pads) if (!g.unlocked.has(p.def.id) && p.def.id !== 'banquet') g.unlock(p.def.id, false);
    for (const k of ['orders', 'giant', 'tide', 'whale']) if (g[k]) g[k].t = 1e9;
    if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
    for (const m of Object.values(g.mods || {})) for (const k of ['partyTime', 'fleet', 'tasting']) if (m[k]) m[k].t = 1e9;
    const c = g.player.carry;
    const put = (runs, flags) => {
      c.clear((m) => g.pools.release(m));
      let i = 0;
      for (const [k, n] of runs) for (let j = 0; j < n; j++) c.add(g.pools.item(k, !!flags[i++]), { instant: true });
    };
    const read = () => ({ runs: JSON.stringify(c.runs()), gold: c.goldFlags().join('') });
    // 이 판에서 들 수 있는 종류(받는 곳이 있는 종류). 옛 5단계 진주는 없는 종류다. 4~6단계 종류(pools.js KINDS6)는 그 단계 모듈이 받는 곳을 지으면 든다.
    // 규칙 7: 5단계 문(참치 나라)부터 포장대가 통조림 공장이 되어 상자(crate) 대신 참치캔(canbox)이다(harbor.js setNation). 옛 상자는 화물선이
    // 대 있을 때만 받아 주므로(ship.wants) 배 상태에 따라 바뀐다: 흔들기 후보에서 빼고, 손으로 만든 품의 넷째 줄은 참치캔으로 본다
    const KINDS = ['steak', 'gui', 'jeon', 'sardine', 'kimbap', 'moduum', 'canbox', 'whalemeat', 'whalesteak', 'roast', 'pearl'].filter((k) => g.carryKindOk({ v: 4 }, k));
    const out = { mixed: c.mixed, cap: c.capacity, kinds: KINDS };
    // 돈은 MONEY_MAX(1조)에서 멈추고 무한대·NaN은 더하지 않는다. 저장의 통계는 사본
    g.money = 0;
    g.addMoney(1e308);
    const m1 = g.money;
    g.addMoney(Infinity);
    g.addMoney(NaN);
    const sv0 = g.serialize();
    out.money = { m1, m2: g.money, saved: JSON.parse(JSON.stringify(sv0)).money, collected: JSON.parse(JSON.stringify(sv0)).stats.collected, copy: sv0.stats !== g.stats };
    g.money = 5e6;
    // 손으로 만든 품 하나: 스테이크 5(황금 둘) · 구이 4 · 덮밥 3(황금 하나) · 참치캔 2
    put([['steak', 5], ['gui', 4], ['sardine', 3], ['canbox', 2]], [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]);
    const want = read();
    const d = JSON.parse(JSON.stringify(g.serialize()));
    out.save = { carryKinds: d.carryKinds, carryKind: d.carryKind, carry: d.carry, rules: d.rules };
    out.want = want;
    // 흔들기(씨앗 LCG: 게임 난수를 안 쓴다)
    let seed = 20261117;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    let bad = 0;
    const fails = [];
    const seen = new Set();
    for (let n = 0; n < 40; n++) {
      const runs = [];
      let total = 0;
      let slots = 0;
      const R = 1 + Math.floor(rnd() * 4);
      for (let r = 0; r < R && slots < c.capacity; r++) {
        const k = KINDS[Math.floor(rnd() * KINDS.length)];
        if (runs.some(([q]) => q === k)) continue;
        const m = Math.min(Math.floor((c.capacity - slots) / c.slotsOf(k)), 1 + Math.floor(rnd() * 8));
        if (m < 1) continue;
        runs.push([k, m]);
        total += m;
        slots += m * c.slotsOf(k);
        seen.add(k);
      }
      const flags = Array.from({ length: total }, () => (rnd() < 0.3 ? 1 : 0));
      put(runs, flags);
      const before = read();
      const sv = JSON.parse(JSON.stringify(g.serialize()));
      c.clear((m) => g.pools.release(m));
      g.restoreCarry(sv);
      const after = read();
      if (before.runs !== after.runs || before.gold !== after.gold || before.runs !== JSON.stringify(runs) || JSON.stringify(sv.carryKinds) !== JSON.stringify(runs)) {
        bad++;
        if (fails.length < 3) fails.push({ runs, before, after });
      }
    }
    out.fuzz = { bad, fails, kinds: [...seen].sort() };
    // 손댄 저장: 모르는 종류는 스테이크로, 줄 수의 합이 carry와 다르거나 모양이 틀리면 carryKinds를 버리고 carryKind 하나로, v2는 스테이크
    const tamper = (patch) => {
      const sv = { ...JSON.parse(JSON.stringify(d)), ...patch };
      c.clear((m) => g.pools.release(m));
      g.restoreCarry(sv);
      return JSON.stringify(c.runs());
    };
    out.tamper = {
      unknown: tamper({ carryKinds: [['steak', 5], ['nope', 4], ['sardine', 3], ['canbox', 2]] }),
      sum: tamper({ carryKinds: [['steak', 5], ['gui', 4]] }),
      shape: tamper({ carryKinds: [['steak', 2.5], ['gui', 11.5]] }),
      old: tamper({ carryKinds: undefined, carryKind: 'gui' }),
      v2: tamper({ v: 2 }),
      pearl: tamper({ carryKinds: undefined, carryKind: 'pearl' }),
      pearlRun: tamper({ carryKinds: [['steak', 5], ['pearl', 4], ['sardine', 3], ['canbox', 2]] }),
    };
    put([['steak', 5], ['gui', 4], ['sardine', 3], ['canbox', 2]], [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]);
    return out;
  });
  check('B-core6: 섞어 실은 품은 carry(황금 여부)·carryKind(맨 위)·carryKinds(아래 줄부터 [종류, 수])로 저장되고 규칙 번호는 7', MX.mixed && JSON.stringify(MX.save.carryKinds) === '[["steak",5],["gui",4],["sardine",3],["canbox",2]]' && MX.save.carryKind === 'canbox' && MX.save.carry.join('') === MX.want.gold && MX.save.rules === 7, JSON.stringify(MX.save));
  check('B-core6: 이 판에서 드는 종류는 받는 곳이 있는 것(스테이크·구이·정어리 + 4~6단계(덮밥은 4단계 문부터 받는 곳이 없다) 모듈이 받는 곳을 지은 종류: 5단계 뒤 상자 자리는 참치캔), 옛 진주는 아니다', MX.kinds.slice(0, 3).join() === 'steak,gui,sardine' && !MX.kinds.includes('jeon') && ['kimbap', 'moduum', 'canbox', 'whalemeat', 'whalesteak', 'roast'].every((k) => MX.kinds.includes(k)) && !MX.kinds.includes('pearl'), MX.kinds.join());
  check('B-core6: carryKinds 흔들기 40번(줄 1~4개, 드는 종류·수·황금 무작위) — 저장 → 불러오기가 줄·황금 차례까지 같다(9절 A7)', MX.fuzz.bad === 0 && MX.fuzz.kinds.length === MX.kinds.length, JSON.stringify(MX.fuzz));
  check('B-core6: 돈은 MONEY_MAX(1조)에서 멈추고 무한대·NaN은 더하지 않아 저장의 돈이 null이 되지 않는다(9절 A3), 저장의 통계는 사본이다(A8)', MX.money.m1 === 1e12 && MX.money.m2 === 1e12 && MX.money.saved === 1e12 && MX.money.collected <= 1e12 && Number.isFinite(MX.money.collected) && MX.money.copy, JSON.stringify(MX.money));
  check(
    'B-core6: 손댄 carryKinds — 모르는 종류·받는 곳이 없는 진주는 스테이크(그 줄은 스테이크 줄에 붙는다: 9절 A6), 수의 합이 다르거나 정수가 아니면 carryKind 하나로, carryKinds가 없으면 예전 길(carryKind), v2는 스테이크',
    MX.tamper.unknown === '[["steak",9],["sardine",3],["canbox",2]]' && MX.tamper.sum === '[["canbox",14]]' && MX.tamper.shape === '[["canbox",14]]' && MX.tamper.old === '[["gui",14]]' && MX.tamper.v2 === '[["steak",14]]' && MX.tamper.pearl === '[["steak",14]]' && MX.tamper.pearlRun === '[["steak",9],["sardine",3],["canbox",2]]',
    JSON.stringify(MX.tamper),
  );
  const mixSave = await mixA.page.evaluate(() => JSON.parse(JSON.stringify(window.tunaDock.game.serialize())));
  check('B-core6: 콘솔 에러 없음(저장 쪽)', mixA.errors.length === 0, mixA.errors.slice(0, 3).join(' | '));
  await mixA.ctx.close();
  // 다시 열기: 섞어 실은 품이 줄·황금 그대로 돌아오고, 섞어 싣기가 켜져 있고, 받는 곳에서 줄대로 내려놓는다
  const mixB = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(mixSave)} } } };`);
  await mixB.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
  const MB = await mixB.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    const c = g.player.carry;
    const out = { runs: JSON.stringify(c.runs()), gold: c.goldFlags().join(''), mixed: c.mixed, legacy: g.run.legacy, hauler: !!g.hauler, promo: g.promoted('camp'), onimold: g.unlocked.has('partygate'), tiers: ['grill', 'sushi', 'packer', 'hauler'].map((k) => g.tierOf(k)), grillJob: g.crew.get('prep').planner.jobs.find((j) => j.id === 'grill').tier };
    g.ui.headless = true;
    T.start();
    for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    }
    g.paused = false;
    if (g.orders) g.orders.t = 1e9;
    const K = g.kitchen;
    while (K.counter.stacks.gui.count) g.pools.release(K.counter.stacks.gui.take());
    while (K.counter.stacks.jeon.count) g.pools.release(K.counter.stacks.jeon.take());
    // 창구는 비어 있으니 덮밥 강화 단계의 칸 수(don.counter)만큼 받는다
    out.jeonRoom = K.don.counter;
    out.counterKinds = (K.counter.shop && K.counter.shop.kinds) || null;
    const z = K.counter.zone;
    T.teleport((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2);
    g.simulate(1.2);
    out.afterCounter = JSON.stringify(c.runs());
    return out;
  });
  // 4단계 문 뒤 창구(D)는 구이만 받고(덮밥은 없다), 모둠 접시대부터는 모둠 창이라 구이도 받지 않는다(구이는 접시대 구이 칸으로).
  // 정어리·스테이크·참치캔은 늘 남는다
  const guiAtD = Array.isArray(MB.counterKinds) && MB.counterKinds.includes('gui');
  const wantAfter = JSON.stringify(guiAtD ? [['steak', 5], ['sardine', 3], ['canbox', 2]] : [['steak', 5], ['gui', 4], ['sardine', 3], ['canbox', 2]]);
  check('B-core6: 다시 열면 섞어 실은 품이 줄·황금 그대로(스테이크 5·구이 4·정어리 3·참치캔 2), 섞어 싣기 켜짐, 승진·나눔 일꾼도 선다', MB.runs === '[["steak",5],["gui",4],["sardine",3],["canbox",2]]' && MB.gold === MX.want.gold && MB.mixed && MB.hauler && MB.promo, JSON.stringify(MB));
  check('B-core6: 불러온 섞인 품도 창구(D)가 받는 줄만 내려놓는다(구이 창이면 구이만, 모둠 창이면 아무것도: 스테이크·정어리·참치캔은 남는다)', MB.afterCounter === wantAfter && Array.isArray(MB.counterKinds), JSON.stringify({ got: MB.afterCounter, want: wantAfter, kinds: MB.counterKinds }));
  check('B-core6 H5: 4단계 문(참치 파티)이 있는 저장을 다시 열어도 일 등급은 그대로다(그릴 2 < 초밥 3 < 포장대 4 < 나눔 일꾼 5, 그릴 쟁반 일의 등급도 2)', MB.onimold && MB.tiers.join() === '2,3,4,5' && MB.grillJob === 2, JSON.stringify({ tiers: MB.tiers, job: MB.grillJob }));
  check('B-core6: 콘솔 에러 없음(불러오기 쪽)', mixB.errors.length === 0, mixB.errors.slice(0, 3).join(' | '));
  await mixB.ctx.close();
});

// ───────────── P. 후처리를 켠 화면 ─────────────
await section('P. 후처리·화질 단계', async () => {
  const { ctx, page, errors } = await open('?nosave&fixed');
  const frames = (k) =>
    page.evaluate(
      (k) =>
        new Promise((res) => {
          let i = 0;
          const f = () => (++i >= k ? res() : requestAnimationFrame(f));
          requestAnimationFrame(f);
        }),
      k,
    );
  await page.evaluate(() => {
    const T = window.tunaDock;
    T.game.ui.headless = true;
    T.start();
    T.game.tut = 4;
    T.game.unlock('armA', false);
  });
  await frames(3);
  const p0 = await page.evaluate(() => {
    const post = window.tunaDock.game.post;
    return post ? { level: post.level, aware: post.ao.configuration.transparencyAware, extra: !!post.ao.transparencyRenderTargetDWTrue } : null;
  });
  check('후처리가 켜져 있고 AO는 장면을 한 번만 그린다', !!p0 && p0.level === 0 && p0.aware === false && p0.extra === false, JSON.stringify(p0));
  // 화질 조절 판정을 실제 후처리와 함께 돌려 본다: 30Hz에 묶인 것 같은 프레임을 먹이면 내려 봤다가 되돌려야 한다
  // (테스트는 ?fixed로 자동 조절을 꺼 두므로 여기서만 잠깐 켜고 프레임 시간을 직접 넣는다)
  const pw = await page.evaluate(() => {
    const g = window.tunaDock.game;
    g.opts.fixedQuality = false;
    const feed = (sec, dt) => {
      for (let t = 0; t < sec; t += dt) g.watchPerf(dt);
    };
    feed(40, 1 / 30);
    const out = { level: g.post.level, capped: g.perfCapped, probing: !!g.perfProbe, ao: g.post.ao.enabled, dpr: g.maxDpr };
    g.opts.fixedQuality = true;
    return out;
  });
  await frames(3);
  check('30Hz에 묶인 화면에서는 화질을 내려 봤다가 되돌린다', pw.level === 0 && pw.capped === true && pw.probing === false && pw.ao === true && pw.dpr === 2, JSON.stringify(pw));
  const p1 = await page.evaluate(() => {
    const post = window.tunaDock.game.post;
    post.degrade();
    post.degrade();
    const down = { level: post.level, ao: post.ao.enabled };
    post.restore(0);
    return { down, level: post.level, ao: post.ao.enabled, halfRes: post.ao.configuration.halfRes === post.baseHalfRes };
  });
  await frames(3);
  check('시험 삼아 내린 AO 단계를 되돌릴 수 있다', p1.down.level === 2 && p1.down.ao === false && p1.level === 0 && p1.ao === true && p1.halfRes, JSON.stringify(p1));
  const p2 = await page.evaluate(() => {
    const g = window.tunaDock.game;
    const post = g.post;
    post.degrade();
    post.degrade();
    post.degrade();
    g.resize();
    const order = () => post.fxPass.effects.map((e) => e.name).join(',');
    const down = { level: post.level, bloom: post.fxPass.effects.includes(post.bloom), order: order() };
    // 블룸 버퍼는 남겨 둔다(되돌릴 때 다시 짓지 않게): 되돌리면 처음 차례 그대로 다시 들어간다
    const restored = post.restore(0);
    return { down, restored, bloom: post.fxPass.effects.includes(post.bloom), order: order(), want: post.fxList.map((e) => e.name).join(','), ao: post.ao.enabled };
  });
  await frames(4);
  check('3단계는 블룸을 실제로 빼고, 되돌리면 처음 차례 그대로 다시 넣는다(그 뒤에도 그려진다)', p2.down.level === 3 && p2.down.bloom === false && p2.restored === 0 && p2.bloom === true && p2.order === p2.want && p2.ao === true, JSON.stringify(p2));
  // 화질 사다리를 가짜 프레임 간격·JS 시간으로 돌린다(dt, js, raw: 초). 기기 배율은 이 페이지에서 1이라 렌더 배율 계단은 건너뛴다
  const lad = await page.evaluate(() => {
    const g = window.tunaDock.game;
    const post = g.post;
    g.opts.fixedQuality = false;
    const reset = () => {
      post.restore(0);
      if (g.lowGeo) g.lowestTier(false);
      g.maxDpr = 2;
      g.perfSteps.length = 0;
      g.perfProbe = null;
      g.perfCapped = false;
      g.goodT = 0;
      g.upNeed = 20;
      g.upFails = 0;
      g.upOpen = false;
      g.perfWindow();
    };
    // 화질을 바꿔도 게임 난수를 먹지 않는다(quiet): 부른 수를 센다
    const rnd = Math.random;
    let calls = 0;
    let counting = false;
    Math.random = () => {
      if (counting) calls++;
      return rnd();
    };
    const frames = (n, dt, js, raw = dt) => {
      counting = true;
      try {
        for (let i = 0; i < n; i++) g.watchPerf(dt, js, raw);
      } finally {
        counting = false;
      }
    };
    const snap = () => ({ level: post.level, ao: post.ao.enabled, bloom: post.fxPass.effects.includes(post.bloom), dpr: g.maxDpr, low: !!g.lowGeo, steps: g.perfSteps.map((s) => s.kind).join(','), bound: g.perfBound, fails: g.upFails, need: g.upNeed });
    const out = {};
    try {
      // CPU 쪽: 45ms 간격 가운데 JS 40ms(그리기 호출이 무거운 판을 CPU가 느린 폰에서). 창 다섯 번(90프레임씩) 내내 느리다
      reset();
      frames(450, 0.045, 0.04);
      out.cpu = snap();
      // 30Hz에 묶인 CPU 쪽(JS 30ms / 33ms): 30Hz 시험(AO·배율)을 하지 않고 마지막 단계만
      reset();
      frames(450, 1 / 30, 0.03);
      out.cpu30 = snap();
      out.cpu30probe = !!g.perfProbe || g.perfCapped;
      // GPU 쪽: 같은 간격에 JS 8ms. 창마다 한 계단: AO 반해상도 → AO 끔 → 블룸 끔 → (배율 1이라) 마지막 단계
      reset();
      out.gpu = [];
      for (let k = 0; k < 4; k++) {
        frames(90, 0.045, 0.008);
        out.gpu.push(snap());
      }
      // 넉넉한 창(16.7ms)이 20초 넘게 이어지면 마지막에 내린 것부터 하나씩 되돌린다(창 3초 + 20초 = 1,380프레임)
      frames(1400, 1 / 60, 0.004);
      out.up1 = snap();
      frames(1400, 1 / 60, 0.004);
      out.up2 = snap();
      // 넉넉하지만 1/50초를 넘는 간격(22ms)은 되돌리지 않는다(문턱 1/38초와 사이의 띠)
      frames(3000, 0.022, 0.004);
      out.mid = snap();
      out.rndUp = calls;
      // 오르내림: 되돌린 뒤 다시 느려지면 그 되돌림은 실패. 다음 되돌림은 두 배 오래 기다리고, 세 번 실패하면 더는 되돌리지 않는다
      out.flap = [];
      for (let k = 0; k < 6; k++) {
        // 빈 창에서 느린 창 하나(90프레임): 한 계단만 내린다
        g.perfWindow();
        frames(90, 0.045, 0.008);
        const d = snap();
        frames(12000, 1 / 60, 0.004);
        out.flap.push([d.level, snap().level, g.upFails, g.upNeed]);
      }
      out.rnd = calls;
    } finally {
      Math.random = rnd;
      reset();
      g.opts.fixedQuality = true;
    }
    return out;
  });
  await frames(3);
  check('화질 사다리: CPU 쪽 느림(JS가 간격의 3/4 넘게)이면 AO·블룸·렌더 배율을 그대로 두고 CPU를 줄이는 마지막 단계만 쓴다', lad.cpu.level === 0 && lad.cpu.ao && lad.cpu.bloom && lad.cpu.dpr === 2 && lad.cpu.low && lad.cpu.steps === 'low' && lad.cpu.bound === 'cpu', JSON.stringify(lad.cpu));
  check('화질 사다리: 30Hz에 묶였어도 CPU 쪽이면 30Hz 시험 없이 마지막 단계만', lad.cpu30.level === 0 && lad.cpu30.low && lad.cpu30.steps === 'low' && !lad.cpu30probe, JSON.stringify(lad.cpu30));
  check('화질 사다리: GPU 쪽 느림은 예전 차례 그대로(AO 반해상도 → AO 끔 → 블룸 끔 → 마지막 단계, 창 하나에 한 계단)', lad.gpu.map((s) => `${s.level}${s.ao ? 'a' : ''}${s.bloom ? 'b' : ''}${s.low ? 'l' : ''}`).join(' ') === '1ab 2b 3 3l' && lad.gpu[3].steps === 'post,post,post,low' && lad.gpu[3].bound === 'gpu', JSON.stringify(lad.gpu));
  check('화질 사다리: 넉넉한 창이 20초 넘게 이어지면 한 계단씩 되돌린다(마지막 단계 → 블룸 다시)', !lad.up1.low && lad.up1.level === 3 && lad.up2.level === 2 && lad.up2.bloom && !lad.up2.ao, JSON.stringify([lad.up1, lad.up2]));
  check('화질 사다리: 1/50초를 넘는 창(22ms)은 되돌리지 않는다(내리는 문턱과 사이의 띠)', lad.mid.level === 2 && lad.mid.steps === 'post,post', JSON.stringify(lad.mid));
  check('화질 사다리: 되돌린 뒤 다시 느려지면 기다림이 두 배, 세 번 실패하면 더 되돌리지 않는다(오르내림이 끝없이 되풀이되지 않는다)', JSON.stringify(lad.flap.map((f) => f.slice(2))) === JSON.stringify([[1, 40], [2, 80], [3, 160], [3, 160], [3, 160], [3, 160]]) && lad.flap[5][0] === lad.flap[5][1] && lad.flap[4][0] === lad.flap[4][1], JSON.stringify(lad.flap));
  check('화질 사다리: 화질을 바꾸고 되돌려도 게임 난수를 먹지 않는다(fx.js aside)', lad.rnd === 0 && lad.rndUp === 0, JSON.stringify({ up: lad.rndUp, all: lad.rnd }));
  check('P: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
});

// ───────────── C. 최고 기록·소리(실제 저장소와 실제 클릭) ─────────────
await section('C. 최고 기록·탭 숨김', async () => {
  const { ctx, page, errors } = await open('?nofx&fixed');
  await page.click('#btn-start');
  await page.waitForTimeout(600);
  const audio0 = await page.evaluate(() => (window.tunaDock.game.audio.ctx ? window.tunaDock.game.audio.ctx.state : null));
  if (audio0) {
    const flip = (hidden) =>
      page.evaluate((h) => {
        Object.defineProperty(document, 'hidden', { value: h, configurable: true });
        Object.defineProperty(document, 'visibilityState', { value: h ? 'hidden' : 'visible', configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await flip(true);
    await page.waitForTimeout(500);
    const s1 = await page.evaluate(() => window.tunaDock.game.audio.ctx.state);
    await flip(false);
    await page.waitForTimeout(500);
    const s2 = await page.evaluate(() => window.tunaDock.game.audio.ctx.state);
    check('탭을 숨기면 소리가 멈추고, 돌아오면 다시 난다', s1 === 'suspended' && s2 === 'running', `${audio0} → ${s1} → ${s2}`);
  } else console.log('skip 소리 검사: 이 환경에는 AudioContext가 없다');

  await page.evaluate(() => {
    const g = window.tunaDock.game;
    g.tut = 4;
    // 1단계 해금만(UNLOCKS 순서에서 축제 뒤는 2단계다)
    for (const u of g.pads.map((p) => p.def.id)) {
      if (u === 'festival') break;
      g.unlock(u, false);
    }
    g.stats.time = 600;
    g.unlock('festival', true);
  });
  await page.waitForSelector('#finale:not([hidden])', { timeout: 60000 });
  // 축제(1단계 끝)는 구간이다: 기록은 박람회(2단계 끝)까지의 전체 시간이라 여기서는 최고 기록을 적지 않는다
  const card1 = await page.evaluate(() => ({
    title: document.getElementById('finale-title').textContent,
    kicker: document.querySelector('#finale [data-k="kicker"]').textContent,
    time: document.querySelector('#finale [data-k="time"]').textContent,
    best: localStorage.getItem('tuna-camp-best-v5'),
    share: !!document.querySelector('#finale .share-btn'),
    fest: window.tunaDock.game.stats.festTime,
    note: document.querySelector('#finale [data-k="note"]').textContent,
  }));
  check(
    '축제 카드는 "1단계 완성!"과 1단계 시간, "다음 기록은 2단계 참치 박람회" 줄과 기록 자랑하기 단추가 보이고, 최고 기록은 아직 안 남는다',
    card1.title === '1단계 완성!' && card1.time.includes('10분') && !card1.kicker.includes('새 기록') && card1.best === null && card1.share && card1.fest === 600 && card1.note === '시계는 계속 가요 · 다음 기록은 2단계 참치 박람회예요',
    JSON.stringify(card1),
  );
  await page.click('#btn-continue');
  // 시계는 축제를 지나도 간다
  const clock1 = await page.evaluate(() => {
    const g = window.tunaDock.game;
    g.stats.time = 700;
    g.updateGoal(g.t, 0);
    return document.getElementById('run-clock').textContent;
  });
  check('축제를 지나도 시계는 멈추지 않는다', clock1 === '11:40', clock1);
  await page.evaluate(() => window.tunaDock.game.save());

  await page.reload();
  await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
  const startLine0 = await page.evaluate(() => document.getElementById('best-line').hidden);
  await page.click('#btn-start');
  await page.waitForTimeout(900);
  const again = await page.evaluate(() => ({ finale: !document.getElementById('finale').hidden, goal: document.getElementById('goal-text').textContent }));
  // 축제 뒤에는 2단계가 시작된다: 안내 줄은 부두 시장(축제 때 열린 부두 어귀의 패드)을 가리킨다
  check('이미 본 완성 화면은 다시 뜨지 않고, 축제 뒤 안내 줄이 2단계 부두 시장을 가리킨다(축제만 연 판은 시작 화면에 최고 기록이 없다)', !again.finale && again.goal.includes('부두 시장') && startLine0, JSON.stringify({ again, startLine0 }));

  // 박람회(2단계 끝)를 열면 그때까지의 전체 시간이 최고 기록이다
  await page.evaluate(() => {
    const g = window.tunaDock.game;
    const defs = g.pads.map((p) => p.def);
    const s1 = defs.find((d) => d.id === 'festival').step;
    const s2 = defs.find((d) => d.id === 'expo').step;
    // 2단계 해금(박람회 마디 앞까지)
    for (const d of defs) if (d.step > s1 && d.step < s2) g.unlock(d.id, false);
    g.stats.time = 1500;
    g.unlock('expo', true);
  });
  await page.waitForSelector('#finale2:not([hidden])', { timeout: 60000 });
  const card = await page.evaluate(() => {
    const q = (k) => document.querySelector(`#finale2 [data-k="${k}"]`).textContent;
    return {
      kicker: q('kicker'),
      total: q('total'),
      time1: q('time1'),
      bestLine: q('best'),
      rumor: q('rumor'),
      best: JSON.parse(localStorage.getItem('tuna-camp-best-v5') || 'null'),
      static: window.tunaDock.game.constructor.loadBest(),
    };
  });
  check('박람회를 열면 전체 시간이 최고 기록으로 남고(그 판의 1단계 시간과 함께) 카드 아래 줄에 최고 기록이 보인다(처음 끝낸 판의 머리글은 이야기 줄, 소문 줄)', card.best && Math.abs(card.best.time - 1500) < 2 && card.best.fest === 600 && card.best.prev === null && card.kicker === '부두 시장에 박람회가 열렸어요' && card.bestLine.startsWith('최고 기록') && card.rumor.includes('임금님') && card.total.includes('25분') && card.time1.includes('10분') && card.static && Math.abs(card.static.time - card.best.time) < 1e-9 && card.static.fest === 600, JSON.stringify(card));
  await page.click('#btn-continue2');
  const clock2 = await page.evaluate(() => {
    const g = window.tunaDock.game;
    g.stats.time = 1600;
    g.updateGoal(g.t, 0);
    return document.getElementById('run-clock').textContent;
  });
  check('박람회를 연 뒤 시계는 기록(전체 시간)에서 멈춘다', clock2 === '25:00', clock2);
  await page.evaluate(() => window.tunaDock.game.save());

  await page.reload();
  await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
  const startLine = await page.evaluate(() => {
    const el = document.getElementById('best-line');
    return { hidden: el.hidden, text: el.textContent };
  });
  check('시작 화면에 최고 기록(박람회까지의 시간)이 보인다', !startLine.hidden && startLine.text.includes('25분'), JSON.stringify(startLine));
  await page.click('#btn-start');
  await page.waitForTimeout(900);
  const again2 = await page.evaluate(() => ({ finale: !document.getElementById('finale').hidden, finale2: !document.getElementById('finale2').hidden }));
  check('이미 본 박람회 카드는 다시 뜨지 않는다', !again2.finale && !again2.finale2, JSON.stringify(again2));
  const kept = await page.evaluate(() => {
    window.tunaDock.game.constructor.clearSave();
    return !!localStorage.getItem('tuna-camp-best-v5') && !localStorage.getItem('tuna-camp-save-v1');
  });
  check('처음부터 다시 해도 최고 기록은 남는다', kept);
  const taint = await page.evaluate(() => {
    const T = window.tunaDock;
    const before = T.game.stageResult(2).fair;
    T.give(1);
    T.game.showStageCardFor(1);
    return { before, after: T.game.stageResult(2).fair, note: document.querySelector('#finale [data-k="note"]').textContent };
  });
  check('디버그 손잡이를 쓴 판은 연습 판이 된다', taint.before === true && taint.after === false && taint.note === '연습 판이라 기록이 남지 않아요', JSON.stringify(taint));
  check('C: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
});

// ───────────── 구역 파일: tests/sections/<글자>-<이름>.mjs ─────────────
// 여러 사람이 동시에 구역을 더해도 이 파일에서 부딪히지 않게, 새 구역은 파일 하나씩으로 둔다(쓰는 법: tests/sections/README.md)
{
  const fs = await import('node:fs');
  const dir = new URL('./sections/', import.meta.url);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort() : [];
  for (const f of files) {
    const head = f.split('-', 1)[0];
    // ONLY는 구역 이름 머리로 고른다: 고르지 않은 구역 파일은 불러오지도 않는다(깨진 파일이 다른 구역을 막지 않게)
    if (only.length && !only.some((o) => `${head}.`.startsWith(o) || o.startsWith(`${head}.`))) continue;
    try {
      const mod = await import(new URL(f, dir).href);
      if (typeof mod.title !== 'string' || typeof mod.default !== 'function') throw new Error('구역 이름이나 검사 함수가 없어요');
      await section(mod.title, () => mod.default({ open, check, base, browser }));
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      check(`${f}: 구역 파일을 불러왔다`, false, message);
    }
  }
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} 통과${failed.length ? ` — 실패: ${failed.map((f) => f.name).join(' / ')}` : ''}`);
process.exit(failed.length ? 1 : 0);
