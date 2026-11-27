// 대왕 고래(3단계부터 다리에 놀러 오는 사건, src/whale.js): 문턱(왕국 전에는 없다, 23마디 전에는 안 온다: 왕실 만족은
// 문턱이 아니다, 다른 큰 사건·대왕 참치·단계 끝 축하 중에는 기다린다), 상태 기계 전부(예고 → 쫓기 → 줄다리기 → 이김 · 밧줄 풀림 · 놓침), 황금 고래
// 규칙(셋째로 이기는 고래·이긴 수·금빛 물결·보통 고래 수·물결 당김·가짜 거품), 그린 판과 머리 없는 판이 같다(같은 씨앗 → 같은 발판·시각·돈),
// 보물 값과 고래 감개, 줄다리기 숫자 가림(ui.floatMute)·말풍선 맨 위, 소라 상한, 상태마다 저장·불러오기(일찍 다시 오지 않는다: 그냥 기다린 것보다도,
// 보물이 두 번 들어오거나 사라지지 않는다, 손댄 보물은 MONEY_MAX까지), 배너·딱지 글, 봇, 배웅 손님(배웅 잔치 패드가 뜨면 조건과 따로 → 황금 고래 20초 안, 쉼이 끝나면 다른 큰 사건보다
// 먼저, 판에 한 번, 패드를 막지 않는다), 고래 자신이 끝난 뒤의 쉼, 줄다리기 동안 알림 붙잡기(다리 위에서만·버리지 않기·배너는 뜰 때 울린다), 콘솔 에러.
// 한 구역만: OFFLINE=1 ONLY=Z6 node tests/regress.mjs
import { DECK_Y, ECON, STAGE_IDS, MONEY_MAX } from '../../src/config.js';

export const title = 'Z6. 대왕 고래';

const W = ECON.whale;
const G = W.gold;

// 씨앗 난수(부른 수를 센다) + 프레임 루프 세우기 + 소리 끄기
const seeded = (seed) => `(() => { let a = ${seed} >>> 0; Math.random = () => { window.__rng = (window.__rng || 0) + 1; a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => (n++ === 0 ? raf(fn) : 0); try { localStorage.setItem('tuna-dock-muted', '1'); } catch {} })();`;

// n단계 시작 상태로 건너뛰고(카드는 닫고), 다른 사건은 오지 않게 멀리 미룬다(__calm). 손잡이:
// __step(초, 매 걸음 fn) · __until(조건, 'bot'|null, 최대 초) · __stand(x, z) · __play()(사람 흉내: 봇이 고른 고래 자리로 순간 이동)
// __clear()(배너 줄을 비운다) · __noCollect(on)(보물 더미를 밟아도 줍지 않게: 금액을 그대로 재려고)
const SETUP = (n) => `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  // 사람 흉내(__play·__stand)는 입력 없이 자리를 옮긴다: 자리 비움이 되면 보물 더미를 줍지 않는다
  g.alwaysPresent = true;
  T.start();
  T.jump(${n});
  for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }
  g.paused = false;
  g.finaleSeen = true;
  g.expoSeen = !!g.expoDone;
  g.coroSeen = !!g.coroDone;
  const calm = () => {
    if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
    if (g.giant) g.giant.t = 1e9;
    if (g.tide) g.tide.t = 1e9;
    // 4~6단계 큰 사건(파티 타임·바다 건너 손님 배·임금님 시식회, src/stages.js EVENT_DIRECTORS)도: 와 있으면 고래가 기다린다
    for (const m of Object.values(g.mods || {})) for (const k of ['partyTime', 'fleet', 'tasting']) if (m[k]) m[k].t = 1e9;
  };
  calm();
  window.__calm = calm;
  window.__stand = (x, z) => {
    g.player.x = x;
    g.player.z = z;
    g.player.vx = 0;
    g.player.speed = 0;
    g.player.vz = 0;
  };
  window.__play = () => {
    const j = g.whale && g.whale.botJob();
    if (j) window.__stand(j.x, j.z);
  };
  window.__step = (sec, fn) => {
    for (let i = 0; i < Math.round(sec * 30); i++) {
      if (fn) fn();
      g.update(1 / 30);
      g.ui.endFrame();
    }
  };
  window.__until = (cond, act, max = 120) => {
    for (let i = 0; i < max * 30; i++) {
      if (cond()) return true;
      if (act === 'bot') window.__play();
      g.update(1 / 30);
      g.ui.endFrame();
    }
    return cond();
  };
  window.__clear = () => {
    const ui = g.ui;
    ui.bannerQueue.length = 0;
    for (let k = 0; k < 2 && ui.bannerPhase; k++) {
      ui.bannerLeft = 0;
      ui.tickBanner();
    }
  };
  window.__noCollect = (on) => {
    const P = g.whale.ensurePile(Math.max(0, g.whale.spot));
    if (on) P.update = () => {};
    else delete P.update;
  };
})()`;

export default async function ({ open, check }) {
  // ───── 1. 왕국 전에는 없다 · 문턱 · 사건 돌림 · 대왕 참치 · 단계 끝 축하 · 발판 고리 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(SETUP(3));
    const pre = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const s = g.serialize();
      return { whale: g.whale, kingdom: !!g.kingdom, whaleIn: s.events.whaleIn, sinceGold: s.events.whaleSinceGold, save: s.whale, whales: s.stats.whales, chip: document.getElementById('chip-whale').hidden };
    });
    check('Z6 고래: 왕국 전에는 고래가 없다(물체·저장 칸 없음, 딱지 숨김)', pre.whale === null && !pre.kingdom && pre.whaleIn === null && pre.sinceGold === null && pre.save === undefined && pre.whales === 0 && pre.chip === true, JSON.stringify(pre));
    const gate = await page.evaluate((first) => {
      const g = window.tunaDock.game;
      g.unlock('kingdom', false);
      window.__calm();
      const W = g.whale;
      const out = { made: !!W, gated: W && W.gated, view: W && !!W.view, step: g.stepNow() };
      window.__step(90);
      out.after90 = { state: W.state, gated: W.gated, view: !!W.view };
      // 왕실 만족은 문턱이 아니다
      g.stats.royals = 1;
      window.__step(1);
      out.royalOnly = { state: W.state, gated: W.gated };
      g.stats.royals = 0;
      // 22마디(정어리 그물·가두리 1호·시장 조 승진)를 다 사면 23마디가 열린다: 그때부터 firstDelay초 뒤 첫 고래
      for (const id of ['sardine', 'pen', 'promo2']) if (!g.unlocked.has(id)) g.unlock(id, false);
      out.step2 = g.stepNow();
      window.__step(0.1);
      out.opened = { gated: W.gated, t: +W.t.toFixed(2) };
      window.__step(first - 0.5);
      out.atBefore = W.state;
      window.__step(1);
      out.atAfter = W.state;
      window.__until(() => W.state === 'off', 'bot', 120);
      out.firstWon = g.stats.whales;
      return out;
    }, W.firstDelay);
    check(`Z6 고래: 왕국을 사면 고래 감독이 서고, ${W.gateStep}마디 전에는 안 온다(왕실 만족도 문턱이 아니다, 그림도 아직 안 짓는다)`, gate.made && gate.gated && !gate.view && gate.step < W.gateStep && gate.after90.state === 'off' && gate.after90.gated && !gate.after90.view && gate.royalOnly.state === 'off' && gate.royalOnly.gated, JSON.stringify(gate));
    check(`Z6 고래: ${W.gateStep}마디가 열리면(정어리 그물·가두리 1호를 산 뒤) ${W.firstDelay}초 뒤 첫 고래(예고)`, W.gateRoyals === undefined && gate.step2 === W.gateStep && gate.opened.gated === false && Math.abs(gate.opened.t - (W.firstDelay - 0.1)) < 0.05 && gate.atBefore === 'off' && gate.atAfter === 'warn' && gate.firstWon === 1, JSON.stringify(gate));
    const block = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      // 왕실 행차가 서야 사건 돌림을 볼 수 있다(가두리 → 대뱃살 바 → 왕실 행차)
      for (const id of ['pen', 'omakase', 'royal']) g.unlock(id, false);
      window.__calm();
      // 앞 검사의 고래가 남긴 큰 사건 사이 쉼(game.js EVENT_REST 25초)이 지나게
      window.__step(25);
      const R = g.kingdom.royal;
      const out = { busyWhileOff: g.eventBusy('royal') };
      // 왕실 행차가 와 있으면 기다린다(난수 없이 매 프레임 다시 본다)
      R.state = 'wait';
      R.tLeft = 1e9;
      W.t = 0.05;
      window.__step(3);
      out.royal = { state: W.state, t: +W.t.toFixed(2) };
      R.state = 'off';
      R.t = 1e9;
      window.__step(0.1);
      // 큰 사건 사이 쉼(game.js EVENT_REST 25초): 행차가 끝나고 25초는 고래도 쉰다
      out.rest = { state: W.state, left: +g.eventRestLeft('whale').toFixed(1) };
      window.__step(25);
      out.afterRoyal = W.state;
      out.busyRoyal = g.eventBusy('royal');
      out.busySelf = g.eventBusy('whale');
      window.__until(() => W.state === 'off', 'bot', 120);
      // 큰 사건 사이 쉼은 고래 자신에게도: 고래가 끝나고 25초 안에는 다음 고래 차례가 와도 기다린다
      const endAt = g.stats.time;
      out.selfRest = { left: +g.eventRestLeft().toFixed(1), busy: g.eventBusy('whale') };
      W.t = 0.05;
      window.__step(3);
      out.selfRest.state = W.state;
      window.__until(() => W.state !== 'off', null, 40);
      out.selfRest.came = W.state;
      out.selfRest.gap = +(g.stats.time - endAt).toFixed(2);
      window.__until(() => W.state === 'off', 'bot', 120);
      // 대왕 참치가 곧 온다(20초 안): 기다린다
      g.giant.t = 15;
      W.t = 0.05;
      window.__step(2);
      out.giantSoon = W.state;
      // 대왕 참치가 왔다(예고 → 맴돌기): 기다리고, 다 돌아가면(다음 대왕 참치가 넉넉히 뒤) 온다. 첫 출몰 기다림(첫 주문 썰매 뒤)은 건너뛴다
      g.giant.gated = false;
      g.giant.t = 0;
      window.__step(0.2);
      out.giantCame = g.giant.state;
      window.__step(2);
      out.giantOn = W.state;
      window.__until(() => g.giant.state === 'off', null, 60);
      window.__step(0.1);
      out.giantFar = W.state;
      // 고래가 와 있는 동안 대왕 참치는 기다린다(giant.js 한 줄)
      g.giant.t = 0;
      window.__step(2);
      out.giantWhileWhale = g.giant.state;
      window.__until(() => W.state === 'off', 'bot', 120);
      window.__step(0.2);
      out.giantAfter = g.giant.state;
      window.__until(() => g.giant.state === 'off', null, 60);
      g.giant.t = 1e9;
      // 앞 고래가 끝난 뒤 쉼(25초, 고래 자신도 쉰다)이 지나게
      window.__step(25);
      // 단계 끝 축하(카드를 아직 안 봤다) 동안은 기다린다(이 판은 3단계 시작 상태라 박람회 카드로 본다)
      g.expoSeen = false;
      W.t = 0.05;
      window.__step(2);
      out.finale = W.state;
      g.expoSeen = true;
      window.__step(0.1);
      out.afterFinale = W.state;
      window.__until(() => W.state === 'off', 'bot', 120);
      return out;
    });
    check('Z6 고래: 왕실 행차가 와 있으면 고래가 기다리고, 끝나고 쉼(25초) 뒤에 온다(eventBusy: 고래도 큰 사건, 고래 자신은 빼고 묻는다)', block.busyWhileOff === false && block.royal.state === 'off' && block.rest.state === 'off' && block.rest.left > 24 && block.afterRoyal === 'warn' && block.busyRoyal === true && block.busySelf === false, JSON.stringify(block));
    check('Z6 고래: 고래 자신이 끝난 뒤에도 쉼 25초를 기다린다(같은 사건도 쉰다: U3), 쉼이 끝나면 온다', block.selfRest.left > 24 && block.selfRest.busy === true && block.selfRest.state === 'off' && block.selfRest.came === 'warn' && block.selfRest.gap >= 25 && block.selfRest.gap < 25.5, JSON.stringify(block.selfRest));
    check(`Z6 고래: 대왕 참치가 와 있거나 ${W.giantGap}초 안에 오면 기다리고, 고래가 와 있으면 대왕 참치가 기다린다`, block.giantSoon === 'off' && block.giantCame === 'warn' && block.giantOn === 'off' && block.giantFar === 'warn' && block.giantWhileWhale === 'off' && block.giantAfter === 'warn', JSON.stringify(block));
    check('Z6 고래: 단계 끝 축하(카드를 아직 안 봤다) 동안은 오지 않는다', block.finale === 'off' && block.afterFinale === 'warn', JSON.stringify(block));
    // 발판 고리는 패드가 아니다(서 있어도 돈이 빠지지 않는다), 5단계 다리 패드(x -21.9 · -19.8 · -13.9)에서 1.5 넘게, 부잔교 들머리(x -18.4~-15.4)는 비운다
    const rings = await page.evaluate((spots) => {
      const g = window.tunaDock.game;
      const out = [];
      for (const [x, z] of spots) {
        window.__stand(x, z);
        const m0 = g.money;
        window.__step(1.5);
        out.push({ pay: g.payPad ? g.payPad.def.id : null, money: g.money - m0 });
      }
      return out;
    }, W.spots);
    // 5단계 다리 패드(2×2: 그 안에 서 있으면 돈이 빠진다)와 고리(반지름 spotR)·보물 더미(1.9칸)가 닿지 않는다: 줄다리기 내내 고리에 서 있고, 더미는 밟아 줍는다
    const S5 = [[-21.9, -1.6], [-19.8, -1.6], [-13.9, -1.6]];
    const boxGap = (x, z, a, b) => Math.hypot(Math.max(0, Math.abs(x - a) - 1), Math.max(0, Math.abs(z - b) - 1));
    const ringGap = W.spots.map(([x, z]) => +(Math.min(...S5.map(([a, b]) => boxGap(x, z, a, b))) - W.spotR).toFixed(3));
    const pileGap = W.pileX.map((x) => +Math.min(...S5.map(([a, b]) => Math.max(Math.abs(x - a) - 1.95, Math.abs(W.pileZ - b) - 1.95))).toFixed(3));
    check('Z6 고래: 밧줄 발판 고리는 패드가 아니고(서 있어도 돈을 받지 않는다), 고리와 보물 더미가 5단계 다리 패드(x -21.9 · -19.8 · -13.9)에 닿지 않는다', rings.length === 3 && rings.every((r) => r.pay === null) && ringGap.every((d) => d > 0) && pileGap.every((d) => d > 0), JSON.stringify({ rings, ringGap, pileGap }));
    check('Z6 고래-1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 2. 상태 기계 · 밧줄 풀림 · 놓침 · 황금 규칙 · 보물 · 감개 · 소라 · 배너 · 딱지 · 그림 예산 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(SETUP(4));
    // 이기는 한 판: 예고 6초 → 쫓기(발판마다 0.5초) → 줄다리기(쉬기 → 예고 → 버둥대기) → 이김
    const win = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      g.ui.headless = false;
      window.__clear();
      window.__stand(-6, -1.5);
      const out = { log: [] };
      W.forceStart(false);
      out.warnAt = g.stats.time;
      g.update(1 / 30);
      out.banner = { title: document.querySelector('#ebanner b').textContent, sub: document.querySelector('#ebanner span').textContent, cls: document.getElementById('ebanner').className, ico: !!document.querySelector('#ebanner .eb-ico img') };
      window.__noCollect(true);
      window.__step(0.3);
      const chip = document.getElementById('chip-whale');
      out.chipWarn = { text: chip.textContent, warn: chip.classList.contains('warn'), hidden: chip.hidden };
      out.teach = { text: document.getElementById('goal-text').textContent, teach: document.getElementById('goal').classList.contains('teach') };
      let last = '';
      const spots = [];
      let tugAt = null;
      for (let i = 0; i < 30 * 70 && W.state !== 'off'; i++) {
        window.__play();
        const was = W.state;
        g.update(1 / 30);
        g.ui.endFrame();
        if (was === 'warn' && W.state === 'chase') {
          const p = g.player;
          let best = 0;
          [[-11.9, -2.2], [-16.9, -2.2], [-23.55, -2.2]].forEach(([x, z], i2, arr) => {
            if (Math.hypot(p.x - x, p.z - z) < Math.hypot(p.x - arr[best][0], p.z - arr[best][1])) best = i2;
          });
          out.firstNearest = best;
        }
        const s = `${W.state}:${W.sub}:${W.phase}`;
        if (s !== last) {
          last = s;
          out.log.push([+g.stats.time.toFixed(2), W.state, W.state === 'chase' ? W.sub : W.state === 'tug' ? W.phase : '', W.spot, W.hooks]);
          if (W.state === 'chase' && W.sub === 'rise') spots.push(W.spot);
          if (W.state === 'chase' && W.sub === 'up' && !out.chipChase) out.chipChase = chip.textContent;
          if (W.state === 'tug' && !tugAt) tugAt = { spot: W.spot, hooks: W.hooks, need: W.need() };
          if (W.state === 'tug' && W.phase === 'tell') out.chipTug = chip.textContent;
          if (W.state === 'spout' && !out.winBanner) {
            const B = g.ui.bannerCur && g.ui.bannerCur.title === '대왕 고래를 이겼어요!' ? [g.ui.bannerCur.title, g.ui.bannerCur.sub] : g.ui.bannerQueue.find((x) => x[0] === '대왕 고래를 이겼어요!');
            out.winBanner = B ? B[1] : null;
            out.reward = W.pile.total;
          }
        }
      }
      out.spots = spots;
      out.tugAt = tugAt;
      out.stats = { whales: g.stats.whales, golds: g.stats.whaleGolds, misses: g.stats.whaleMisses };
      out.trophy = W.trophy ? W.trophy.count : 0;
      out.firsts = g.firsts.has('whale1');
      g.ui.headless = true;
      return out;
    });
    const L = win.log;
    const t = (st) => (L.find((r) => r[1] === st) || [])[0];
    const warnAt = win.warnAt;
    check('Z6 고래: 예고 배너(그림 동그라미) · 딱지 · 처음 오는 고래는 큰 글씨 안내', win.banner.title === '대왕 고래가 놀러 왔어요!' && win.banner.sub === '다리로 가요 · 물기둥 발판에서 밧줄을 걸어요' && /t-whale/.test(win.banner.cls) && win.banner.ico && win.chipWarn.text === '대왕 고래가 와요' && win.chipWarn.warn && !win.chipWarn.hidden && win.teach.text === '물기둥이 솟는 발판으로 달려가요' && win.teach.teach, JSON.stringify({ banner: win.banner, chip: win.chipWarn, teach: win.teach }));
    check(`Z6 고래: 예고 ${W.warn}초 뒤 쫓기, 밧줄 ${W.hooks}개를 걸면 마지막에 건 발판에서 줄다리기, 이기면 뿜고 쉰다`, Math.abs(t('chase') - warnAt - W.warn) < 0.08 && win.tugAt && win.tugAt.hooks === W.hooks && win.tugAt.need === W.hooks && win.tugAt.spot === win.spots[win.spots.length - 1] && L.some((r) => r[1] === 'spout') && L[L.length - 1][1] === 'off', JSON.stringify(L));
    check('Z6 고래: 첫 물기둥은 플레이어와 가장 가까운 발판, 다음 물기둥은 늘 다른 발판', win.spots[0] === win.firstNearest && win.spots.every((s, i) => i === 0 || s !== win.spots[i - 1]), JSON.stringify({ spots: win.spots, first: win.firstNearest }));
    check('Z6 고래: 딱지 글: 대왕 고래 밧줄 n/3 · 남은 시간, 줄다리기 n% · 남은 시간', /^대왕 고래 밧줄 [0-3]\/3 · \d:\d\d$/.test(win.chipChase || '') && /^줄다리기 \d{1,3}% · \d:\d\d$/.test(win.chipTug || ''), JSON.stringify([win.chipChase, win.chipTug]));
    const reward0 = W.reward[3];
    check(`Z6 고래: 이기면 보물 더미에 $${reward0.toLocaleString('en-US')}(3단계, 고래 친구 0마리), 고래 친구 1마리, 소라 하나, 첫 안내 끝`, win.reward === reward0 && win.stats.whales === 1 && win.stats.misses === 0 && win.trophy === 1 && win.firsts, JSON.stringify({ reward: win.reward, stats: win.stats, trophy: win.trophy }));
    check('Z6 고래: 이긴 배너: 보물 금액 · 고래 친구 수', win.winBanner === `고래가 보물 $${reward0.toLocaleString('en-US')}어치를 뿜었어요 · 고래 친구 1마리`, JSON.stringify(win.winBanner));
    // 보물 더미는 돈다발 길(cashPiles)로 줍는다
    const pick = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      window.__noCollect(false);
      const pile = W.pile;
      const inList = g.cashPiles().includes(pile);
      const total = pile.total;
      let got = 0;
      const add = g.addMoney.bind(g);
      g.addMoney = (v) => {
        got += v;
        add(v);
      };
      const z = pile.zone;
      window.__stand((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2);
      window.__step(3);
      window.__stand(-6, -1.5);
      window.__step(0.5);
      delete g.addMoney;
      return { inList, total, got, left: pile.total, visible: pile.group.visible };
    });
    check('Z6 고래: 보물 더미는 돈다발 목록에 있고 밟으면 다 들어온다(빈 더미는 숨긴다)', pick.inList && pick.total === reward0 && pick.got >= pick.total && pick.left === 0 && pick.visible === false, JSON.stringify(pick));
    // 밧줄 풀림: 버둥대는 동안 발판에서 1초 버티면 하나가 풀리고(실패가 아니다) 쫓기로 돌아가 하나 더 걸면 줄다리기가 이어진다(게이지 그대로)
    const slip = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      window.__stand(-6, -1.5);
      W.forceStart(false);
      window.__until(() => W.state === 'tug', 'bot', 80);
      const ring = [-11.9, -16.9, -23.55][W.spot];
      const out = {};
      window.__until(() => W.state !== 'tug' || W.phase === 'thrash', null, 20);
      out.at = W.state;
      for (let i = 0; i < 60 && W.state === 'tug'; i++) {
        window.__stand(ring, -2.2);
        g.update(1 / 30);
      }
      out.after = { state: W.state, sub: W.sub, hooks: W.hooks, gauge: +W.gauge.toFixed(3), misses: g.stats.whaleMisses, fm: g.ui.floatMute || null };
      window.__until(() => W.state === 'tug', 'bot', 30);
      out.back = { state: W.state, hooks: W.hooks, gauge: +W.gauge.toFixed(3) };
      window.__until(() => W.state === 'off', 'bot', 80);
      out.end = { whales: g.stats.whales, misses: g.stats.whaleMisses };
      return out;
    });
    check('Z6 고래: 버둥댈 때 1초 버티면 밧줄 하나가 풀리고(놓침이 아니다, 숫자 가림도 걷힌다) 다시 하나 걸면 줄다리기가 이어진다(게이지 그대로)', slip.at === 'tug' && slip.after.state === 'chase' && slip.after.sub === 'dive' && slip.after.hooks === W.hooks - 1 && slip.after.misses === 0 && slip.after.fm === null && slip.back.state === 'tug' && slip.back.hooks === W.hooks && slip.back.gauge === slip.after.gauge && slip.end.whales === 2, JSON.stringify(slip));
    // 놓침: 아무도 안 오면 사건 시계(예고 뒤 50초)가 다 돼서 놀다 돌아간다. 두 번 내리 놓치면 다음 고래는 10초 더, 이기면 그 몫이 없어진다
    const miss = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      g.ui.headless = false;
      window.__clear();
      window.__stand(-3, -1.5);
      const out = {};
      const t0 = g.stats.time;
      W.forceStart(false);
      window.__until(() => W.state === 'chase', null, 10);
      out.dur = W.clock;
      window.__until(() => W.state === 'leave', null, 70);
      out.leaveAt = +(g.stats.time - t0).toFixed(2);
      out.leaveBanner = g.ui.bannerCur && g.ui.bannerCur.title === '대왕 고래가 놀다 갔어요' ? g.ui.bannerCur.sub : (g.ui.bannerQueue.find((x) => x[0] === '대왕 고래가 놀다 갔어요') || [])[1];
      window.__until(() => W.state === 'off', null, 5);
      out.misses = g.stats.whaleMisses;
      out.nextT = +W.t.toFixed(1);
      g.ui.headless = true;
      for (const k of [2, 3, 4]) {
        W.forceStart(false);
        window.__until(() => W.state === 'chase', null, 10);
        out[`dur${k}`] = W.clock;
        window.__until(() => W.state === 'off', k === 3 ? 'bot' : null, 80);
      }
      W.forceStart(false);
      window.__until(() => W.state === 'chase', null, 10);
      out.dur5 = W.clock;
      window.__until(() => W.state === 'off', 'bot', 80);
      return out;
    });
    check(`Z6 고래: 아무도 안 오면 예고 ${W.warn}초 + ${W.dur}초 뒤 놀다 돌아가고(놀리지 않는 배너), 다음 고래는 ${W.every[0]}~${W.every[1]}초 뒤`, Math.abs(miss.dur - W.dur) < 0.05 && Math.abs(miss.leaveAt - W.warn - W.dur) < 0.15 && miss.leaveBanner === '다음에 또 와요' && miss.misses === 1 && miss.nextT >= W.every[0] - 0.1 && miss.nextT <= W.every[1], JSON.stringify(miss));
    check(`Z6 고래: 두 번 내리 놓치면 다음 고래는 ${W.pityDur}초 더 받고, 이기면 그 몫이 없어진다`, Math.abs(miss.dur2 - W.dur) < 0.05 && Math.abs(miss.dur3 - W.dur - W.pityDur) < 0.05 && Math.abs(miss.dur4 - W.dur) < 0.05 && Math.abs(miss.dur5 - W.dur) < 0.05, JSON.stringify(miss));
    // 황금 규칙(난수 없이): 이긴 고래가 2마리인데 아직 황금을 못 이겼으면 다음 고래는 늘 황금(셋째로 이기는 고래, 놓치면 또 황금).
    // 황금을 한 번 이긴 뒤로는 이긴 고래 2마리 이상이고, 금빛 물결이 와 있거나 지난 황금 뒤 보통 고래가 4번 이상 왔다. 물결 당김. 배너 아랫줄은 온 까닭대로
    const gold = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      const out = {};
      const keep = g.stats.whales;
      const banner = () => {
        const ui = g.ui;
        const b = ui.bannerCur && /황금 대왕 고래/.test(ui.bannerCur.title) ? [ui.bannerCur.title, ui.bannerCur.sub] : ui.bannerQueue.find((x) => /황금 대왕 고래/.test(x[0]));
        return b ? b[1] : null;
      };
      const tryOne = (whales, golds, tide, since) => {
        g.stats.whales = whales;
        g.stats.whaleGolds = golds;
        g.tide.state = tide;
        W.sinceGold = since;
        g.ui.headless = false;
        window.__clear();
        W.start(null);
        const r = { golden: W.golden, since: W.sinceGold, sub: W.golden ? banner() : null };
        g.ui.headless = true;
        W.rest();
        g.tide.state = 'off';
        g.tide.t = 1e9;
        return r;
      };
      out.oneTide = tryOne(1, 0, 'on', 0);
      // 셋째로 이기는 고래: 물결이 없고 보통 고래 수가 모자라도 황금, 놓쳐서 아직 2마리면 다음도 황금
      out.third = tryOne(2, 0, 'off', 0);
      out.thirdAgain = tryOne(2, 0, 'off', 1);
      // 황금을 이긴 뒤: 물결이 오거나 보통 고래가 4번 지나야
      out.twoTide = tryOne(2, 1, 'warn', 1);
      out.twoNo3 = tryOne(3, 1, 'off', 3);
      out.twoNo4 = tryOne(3, 1, 'off', 4);
      // 물결 당김: 물결 예고가 뜨는 순간 다음 고래까지 40초 안이면 지금 온다(황금), 41초면 그대로
      // (고래가 물결 'off'를 한 번 본 뒤에: 예고로 바뀌는 순간을 센다)
      g.stats.whales = 3;
      g.stats.whaleGolds = 1;
      W.sinceGold = 0;
      W.t = 1e9;
      // 앞 고래(놓침 검사)가 끝난 뒤 쉼(25초, 고래 자신도 쉰다)이 지나게
      window.__step(25.1);
      W.t = 39;
      g.tide.t = 0.01;
      window.__step(0.2);
      out.pull = { state: W.state, golden: W.golden, tide: g.tide.state };
      W.rest();
      g.tide.state = 'off';
      g.tide.t = 1e9;
      W.t = 1e9;
      window.__step(0.1);
      g.tide.t = 0.01;
      W.t = 41;
      window.__step(0.2);
      out.noPull = { state: W.state, t: +W.t.toFixed(1), tide: g.tide.state };
      g.tide.state = 'off';
      g.tide.t = 1e9;
      W.t = 1e9;
      // 황금 고래 한 판: 밧줄 4개, 물기둥 4초, 거품은 늘 두 발판(하나는 가짜), 줄다리기 150, 예고 0.55초 · 버둥대기 1.8초, 보물 3배, 황금 소라
      g.ui.headless = false;
      window.__clear();
      g.stats.whales = 2;
      g.stats.whaleGolds = 0;
      window.__stand(-6, -1.5);
      W.forceStart(true);
      g.update(1 / 30);
      out.banner = { title: document.querySelector('#ebanner b').textContent, sub: document.querySelector('#ebanner span').textContent, cls: document.getElementById('ebanner').className };
      g.ui.headless = true;
      window.__noCollect(true);
      out.need = W.need();
      const decoys = [];
      const ups = [];
      let tug = null;
      let reward = 0;
      for (let i = 0; i < 30 * 80 && W.state !== 'off'; i++) {
        window.__play();
        const wasSub = W.sub;
        const wasState = W.state;
        g.update(1 / 30);
        if (W.state === 'chase' && W.sub === 'rise' && (wasSub !== 'rise' || wasState !== 'chase')) decoys.push([W.spot, W.decoy]);
        if (W.state === 'chase' && W.sub === 'up' && wasSub !== 'up') ups.push(W.subLen);
        if (W.state === 'tug' && !tug) tug = { need: W.tugNeed(), phases: [] };
        if (tug && W.state === 'tug' && (tug.phases.length === 0 || tug.phases[tug.phases.length - 1][0] !== W.phase)) tug.phases.push([W.phase, +W.phaseLen.toFixed(2)]);
        if (W.state === 'spout' && !reward) reward = W.pile.total;
      }
      window.__noCollect(false);
      out.decoys = decoys;
      out.ups = ups;
      out.tug = tug;
      out.reward = reward;
      out.stats = { whales: g.stats.whales, golds: g.stats.whaleGolds };
      const c = W.trophy.instanceColor.array;
      out.conch0 = [c[0], c[1], c[2]].map((v) => +v.toFixed(2));
      out.conch1 = [c[3], c[4], c[5]].map((v) => +v.toFixed(2));
      g.stats.whales = keep;
      // 보물 더미는 주워 둔다(다음 검사가 빈 더미에서 시작하게)
      const z = W.pile.zone;
      window.__stand((z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2);
      window.__step(3);
      window.__stand(-6, -1.5);
      return out;
    });
    check(`Z6 고래: 셋째로 이기는 고래는 늘 황금(이긴 고래 ${G.firstAt}마리 · 황금 0마리면 물결 없이도, 놓쳐도 다음 고래가 또 황금), 배너 아랫줄은 할 일`, !gold.oneTide.golden && gold.third.golden && gold.third.since === 0 && gold.thirdAgain.golden && gold.third.sub === `다리로 가요 · 밧줄 ${G.hooks}개를 걸어요`, JSON.stringify({ oneTide: gold.oneTide, third: gold.third, again: gold.thirdAgain }));
    check('Z6 고래: 황금을 이긴 뒤로는 이긴 고래 2마리부터, 금빛 물결이 와 있거나(배너: 금빛 물결을 타고 왔어요) 보통 고래가 4번 지났을 때(난수 없이)', gold.twoTide.golden && gold.twoTide.since === 0 && gold.twoTide.sub === '금빛 물결을 타고 왔어요 · 다리로 가요' && !gold.twoNo3.golden && gold.twoNo3.since === 4 && gold.twoNo4.golden, JSON.stringify({ twoTide: gold.twoTide, twoNo3: gold.twoNo3, twoNo4: gold.twoNo4 }));
    check(`Z6 고래: 금빛 물결 예고가 뜨는 순간 다음 고래까지 ${G.tidePull}초 안이면 지금 온다(황금), 넘으면 그대로`, gold.pull.state === 'warn' && gold.pull.golden && gold.pull.tide === 'warn' && gold.noPull.state === 'off' && gold.noPull.t > 40 && gold.noPull.tide === 'warn', JSON.stringify({ pull: gold.pull, noPull: gold.noPull }));
    const decoyOk = gold.decoys.length >= G.hooks && gold.decoys.every(([s, d]) => d >= 0 && d !== s);
    check(`Z6 고래: 황금 고래: 밧줄 ${G.hooks}개, 물기둥 ${G.up}초, 거품은 늘 두 발판(하나는 가짜), 줄다리기 ${G.tug.need}(예고 ${G.tug.tell}초 · 버둥대기 ${G.tug.thrash}초)`, gold.need === G.hooks && decoyOk && gold.ups.length >= G.hooks && gold.ups.every((u) => u === G.up) && !!gold.tug && gold.tug.need === G.tug.need && gold.tug.phases.some(([p, l]) => p === 'tell' && l === G.tug.tell) && gold.tug.phases.some(([p, l]) => p === 'thrash' && l === G.tug.thrash), JSON.stringify({ need: gold.need, decoys: gold.decoys, ups: gold.ups, tug: gold.tug }));
    const goldReward = Math.round(W.reward[3] * (1 + W.friendBonus * 2) * G.mult);
    check(`Z6 고래: 황금 고래 배너(금빛)·보물 3배($${goldReward.toLocaleString('en-US')}: 고래 친구 2마리)·황금 소라`, gold.banner.title === '황금 대왕 고래예요!' && gold.banner.sub === `다리로 가요 · 밧줄 ${G.hooks}개를 걸어요` && /t-goldwhale/.test(gold.banner.cls) && gold.reward === goldReward && gold.stats.golds === 1 && gold.conch0[2] < 0.3 && gold.conch1[2] > 0.4, JSON.stringify({ banner: gold.banner, reward: gold.reward, stats: gold.stats, conch: [gold.conch0, gold.conch1] }));
    // 보물 값: 단계(가장 늦게 연 문)마다, 고래 친구 10마리까지 5%씩. 고래 감개: 밧줄 2개(황금 3개), 당기기 1.5배
    const econ = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      const keep = g.stats.whales;
      const r = (whales, golden, door) => {
        g.stats.whales = whales;
        W.golden = golden;
        if (door) g.unlocked.add(door);
        return W.reward();
      };
      g.rate = () => 0;
      const out = { s3: r(0, false), s3f4: r(4, false), s3f12: r(12, false), s3gold: r(10, true), s4: r(0, false, 'partygate'), s5: r(0, false, 'nationgate'), s5gold: r(10, true) };
      g.rate = () => 400000;
      out.scaled = [r(0, false), r(0, true)];
      g.rate = () => 1e9;
      out.capped = r(0, false);
      delete g.rate;
      W.forceStart(false);
      W.beginChase();
      W.updateChase(16);
      out.untouched = W.state;
      W.rest();
      g.unlocked.delete('partygate');
      g.unlocked.delete('nationgate');
      W.golden = false;
      g.stats.whales = keep;
      out.needBefore = W.need();
      g.unlock('whalewinch', false);
      out.winch = !!W.winch && !!W.winch.root.parent;
      out.needWinch = W.need();
      W.golden = true;
      out.needWinchGold = W.need();
      W.golden = false;
      // 당기는 빠르기: 줄다리기 쉬는 동안 1초 발판에 서 있기
      window.__stand(-6, -1.5);
      W.forceStart(false);
      window.__until(() => W.state === 'tug', 'bot', 80);
      const g0 = W.gauge;
      const ring = [-11.9, -16.9, -23.55][W.spot];
      window.__step(1, () => window.__stand(ring, -2.2));
      out.pull = +(W.gauge - g0).toFixed(2);
      out.phase = W.phase;
      window.__until(() => W.state === 'off', 'bot', 80);
      g.unlocked.delete('whalewinch');
      return out;
    });
    const E = W.reward;
    const usd = (v) => `$${v.toLocaleString('en-US')}`;
    // 5단계(참치 나라 문) 뒤 고래는 보물 대신 고래고기를 쏟는다(whale.js beginSpout → nation.whaleMeat, Z5가 본다). 그래서 설정에 5단계
    // 보물 칸이 없고, 보물 값(rewardStage)은 값이 있는 단계 문만 보므로 5단계 문을 열어도 4단계 문 값에 머문다(나라 모듈이 있으면 쓰이지 않는다)
    check(`Z6 고래: 보물 값(재미 점검 A3, 규칙 7: 5단계부터 고래고기는 5단계 갈래): 3단계 ${usd(E[3])} × (1 + 5% × 고래 친구, 10마리까지) · 황금 3배 · 4단계 문 뒤 ${usd(E[4])} · 5단계 보물 칸 없음(5단계 문을 열어도 4단계 값)`, E[3] === 60000 && E[4] === 300000 && !(5 in E) && econ.s3 === E[3] && econ.s3f4 === Math.round(E[3] * 1.2) && econ.s3f12 === Math.round(E[3] * 1.5) && econ.s3gold === Math.round(E[3] * 1.5 * 3) && econ.s4 === E[4] && econ.s5 === E[4] && econ.s5gold === E[4] * 3, JSON.stringify(econ));
    check('Z6 고래: 4단계부터 분당 매출로 보물을 올리고, 15초 동안 밧줄을 걸지 않으면 떠난다',
      econ.scaled.join() === '600000,900000' && econ.capped === E[4] * ECON.rewardCap && econ.untouched === 'leave', JSON.stringify(econ));
    check(`Z6 고래: 고래 감개: 다리 어귀에 감개가 서고, 밧줄 ${W.hooksWinch}개(황금 ${G.hooksWinch}개), 줄다리기가 ${W.tug.winchMult}배 빨리`, econ.needBefore === W.hooks && econ.winch && econ.needWinch === W.hooksWinch && econ.needWinchGold === G.hooksWinch && Math.abs(econ.pull - W.tug.pull * W.tug.winchMult) < 0.6 && econ.phase === 'rest', JSON.stringify(econ));
    // 줄다리기 동안 플레이어 둘레의 떠오르는 숫자를 가린다(ui.floatMute): 둘레는 플레이어를 따라가고, 줄다리기가 끝나면(놓침·이김·밧줄 풀림·
    // 불러오기) 걷힌다. 둘레 안의 판매 숫자는 안 뜨고 force 글(고래 자신의 글)은 뜬다. 줄다리기 말풍선은 라벨 층 맨 위(z-index)
    const mute = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      const ui = g.ui;
      const out = {};
      window.__stand(-6, -1.5);
      W.forceStart(false);
      out.before = ui.floatMute || null;
      window.__until(() => W.state === 'tug', 'bot', 80);
      window.__step(0.1, () => window.__play());
      const fm = ui.floatMute;
      out.tug = fm ? { same: fm === W.mute, r: fm.r, dx: +(fm.x - g.player.x).toFixed(3), dz: +(fm.z - g.player.z).toFixed(3) } : null;
      window.__stand(g.player.x + 0.3, g.player.z + 0.1);
      g.update(1 / 30);
      out.follow = ui.floatMute ? { dx: +(ui.floatMute.x - g.player.x).toFixed(3), dz: +(ui.floatMute.z - g.player.z).toFixed(3) } : null;
      ui.headless = false;
      window.__step(0.1, () => window.__play());
      const labels = document.getElementById('labels');
      const at = g.player.root.position.clone();
      at.x += 1;
      at.y = 1;
      const n0 = labels.querySelectorAll('.float').length;
      ui.floatText(at, '+$10', 'money');
      const n1 = labels.querySelectorAll('.float').length;
      ui.floatText(at, '+$10', 'money', true);
      const n2 = labels.querySelectorAll('.float').length;
      const bub = document.querySelector('.bubble.whale-tug');
      out.dom = { muted: n1 - n0, forced: n2 - n1, bubble: !!bub, z: bub ? getComputedStyle(bub).zIndex : null };
      ui.headless = true;
      // 사건 시계가 다 되면(놓침) 걷힌다
      W.clock = 0.02;
      g.update(1 / 30);
      out.leave = { state: W.state, fm: ui.floatMute || null };
      window.__until(() => W.state === 'off', null, 5);
      // 이기면 걷힌다
      W.forceStart(false);
      window.__until(() => W.state === 'tug', 'bot', 80);
      out.tug2 = ui.floatMute === W.mute;
      window.__until(() => W.state !== 'tug', 'bot', 60);
      out.win = { state: W.state, fm: ui.floatMute || null };
      window.__until(() => W.state === 'off', null, 5);
      // 불러오기는 늘 걷는다(줄다리기 중에 불러와도)
      ui.floatMute = W.mute;
      W.restore(undefined, { whaleIn: W.t, whaleSinceGold: W.sinceGold });
      out.load = ui.floatMute || null;
      return out;
    });
    check(`Z6 고래: 줄다리기 동안 플레이어 둘레 ${W.muteR}칸의 떠오르는 숫자를 가리고(ui.floatMute, 플레이어를 따라간다) 고래 글은 force로 뜬다, 말풍선은 맨 위, 놓침·이김·불러오기에 걷힌다`, mute.before === null && !!mute.tug && mute.tug.same && mute.tug.r === W.muteR && mute.tug.dx === 0 && mute.tug.dz === 0 && !!mute.follow && mute.follow.dx === 0 && mute.follow.dz === 0 && mute.dom.muted === 0 && mute.dom.forced === 1 && mute.dom.bubble && Number(mute.dom.z) >= 3 && mute.leave.state === 'leave' && mute.leave.fm === null && mute.tug2 && mute.win.state === 'spout' && mute.win.fm === null && mute.load === null, JSON.stringify(mute));
    // 줄다리기 말풍선은 품의 돈다발 위로 뜨고(머리·돈다발을 덮지 않게), 버둥대기 예고에 내려설 자리 화살표는 바닥 고리 안에 작게 선다
    const x4 = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      const P = g.player;
      const out = {};
      window.__stand(-6, -1.5);
      g.money = Math.max(g.money, 100000);
      if (W.state !== 'off') window.__until(() => W.state === 'off', 'bot', 120);
      g.eventEnd.key = null;
      W.forceStart(false);
      window.__until(() => W.state === 'tug' && W.phase === 'rest', 'bot', 80);
      g.ui.headless = false;
      // 가진 돈만큼 품에 돈다발이 쌓인다(24장까지)
      window.__step(1.2, () => window.__play());
      const deck = P.root.position.y;
      const b1 = g.ui.bubbles.get('whale-tug');
      out.rest = { state: W.state, phase: W.phase, cash: P.cash.count, carry: P.carry.count, sled: !!P.sled, y: b1 ? +(b1._pos.y - deck).toFixed(2) : null };
      window.__until(() => W.phase === 'tell', null, 20);
      window.__step(2 / 30);
      const b2 = g.ui.bubbles.get('whale-tug');
      out.tell = { phase: W.phase, y: b2 ? +(b2._pos.y - deck).toFixed(2) : null, arrow: g.arrow.visible, ay: +(g.arrow.position.y - deck).toFixed(2), as: +g.arrow.scale.x.toFixed(2), d: +Math.hypot(g.arrow.position.x - P.x, g.arrow.position.z - P.z).toFixed(2) };
      g.ui.headless = true;
      window.__until(() => W.state === 'off', 'bot', 120);
      out.after = { state: W.state, as: +g.arrow.scale.x.toFixed(2) };
      return out;
    });
    check(
      'X4: 줄다리기 말풍선은 품의 돈다발 위로 뜨고(썰매에 실린 요리 더미는 세지 않는다), 버둥대기 예고의 내려설 자리 화살표는 바닥 고리 안에 작게 선다(플레이어 머리·돈다발을 덮지 않는다)',
      x4.rest.y !== null && x4.rest.cash >= 20 && x4.rest.y >= 1.6 + x4.rest.cash * 0.085 - 0.01 && x4.rest.y <= 1.6 + Math.max(x4.rest.cash * 0.085, x4.rest.sled ? 0 : x4.rest.carry * 0.2) + 0.01 && x4.tell.phase === 'tell' && x4.tell.y !== null && x4.tell.y >= 2.25 && x4.tell.arrow && x4.tell.ay < 0.5 && x4.tell.as < 0.7 && x4.tell.d < 2.5,
      JSON.stringify(x4),
    );
    // 소라 상한 · 그림 예산(고래 1,800삼각형 안쪽, 그림자 없음, 투명 재질 없음, 재질 둘)
    const art = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      g.stats.whales = 14;
      g.stats.whaleGolds = 3;
      W.syncTrophy();
      const m = W.trophy;
      const c = m.instanceColor.array;
      let golds = 0;
      for (let i = 0; i < m.count; i++) if (c[i * 3 + 2] < 0.3) golds++;
      const v = W.view;
      const mats = new Set();
      const meshes = [];
      for (const o of [v.w.root, v.sp.mesh, v.ropes, v.rings, W.trophy, W.winch && W.winch.root]) {
        if (!o) continue;
        o.traverse((x) => {
          if (x.isMesh) {
            mats.add(x.material.uuid);
            meshes.push({ cast: x.castShadow, transparent: x.material.transparent });
          }
        });
      }
      return { count: m.count, golds, shadow: m.castShadow, instanced: !!m.isInstancedMesh, tris: v.w.tris, mats: mats.size, meshes: meshes.length, cast: meshes.some((x) => x.cast), transparent: meshes.some((x) => x.transparent) };
    });
    check(`Z6 고래: 소라는 다리 난간에 ${W.conches}개까지(인스턴스 하나, 그림자 없음), 황금 소라는 황금 고래 수만큼`, art.count === W.conches && art.golds === 3 && art.instanced && art.shadow === false, JSON.stringify(art));
    check('Z6 고래: 고래는 1,800삼각형 안쪽, 그림자를 드리우지 않고 투명 재질이 없다, 재질은 둘을 나눠 쓴다', art.tris <= 1800 && !art.cast && !art.transparent && art.mats === 2, JSON.stringify(art));
    check('Z6 고래-2: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 3. 그린 판과 머리 없는 판이 같다(같은 씨앗 → 같은 발판 차례·상태 시각·게이지·돈·게임 난수 수) ─────
  // 그리기(render)가 처음 그릴 때 three가 짓는 것의 uuid는 게임 난수와 떼어 둔다: 고래 코드가 화면에 따라 난수를 쓰는지만 본다
  {
    const run = async (render) => {
      const { ctx, page, errors } = await open('?nosave&nofx&fixed', seeded(11));
      await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
      await page.evaluate(SETUP(4));
      const r = await page.evaluate((render) => {
        const g = window.tunaDock.game;
        const W = g.whale;
        const draw = g.render;
        const gl = g.renderer.getContext();
        let rs = 0x51ed27;
        const renderRandom = () => {
          rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0;
          return rs / 4294967296;
        };
        g.ui.headless = !render;
        window.__stand(-15.5, -1.5);
        W.gated = false;
        W.t = 3;
        const log = [];
        let last = '';
        const rng0 = window.__rng;
        for (let i = 0; i < 30 * 150; i++) {
          // 사람 흉내: 첫 고래는 이기고(그동안 봇 자리로), 둘째 고래는 놓친다(다리 밖에 서 있다)
          if (g.stats.whales === 0) window.__play();
          else window.__stand(-3, -1.5);
          if (render) {
            g.update(1 / 30);
            // 열 걸음에 한 번, 그리고 상태가 바뀐 걸음마다 그리고 gl.finish()로 다 그릴 때까지 기다린다. 소프트웨어 그리기(SwiftShader)는
            // 그릴 일을 GPU 프로세스의 줄에 쌓아 두고 먼저 돌아온다: 4,500장을 그렇게 맡기면 페이지를 닫은 뒤에도 수십 분을 그리느라
            // 다음 구역의 새 창(newContext)이 열리지 않았다(그림이 게임 난수를 먹는지는 띄엄띄엄 그려도 똑같이 드러난다)
            if (i % 10 === 0 || `${W.state}:${W.sub}:${W.phase}:${W.spot}` !== last) {
              const r0 = Math.random;
              Math.random = renderRandom;
              try {
                draw.call(g, 1 / 30);
              } finally {
                Math.random = r0;
              }
              gl.finish();
            }
          } else g.simulate(1 / 30);
          const s = `${W.state}:${W.sub}:${W.phase}:${W.spot}`;
          if (s !== last) {
            last = s;
            log.push(`${g.stats.time.toFixed(3)} ${s} ${W.hooks} ${W.gauge.toFixed(3)}`);
          }
          if (g.stats.whaleMisses >= 1 && W.state === 'off') break;
          if (g.stats.whales === 1 && W.state === 'off' && W.t > 10) W.t = 2;
        }
        return { log, money: g.money, pile: W.pile ? W.pile.total : 0, whales: g.stats.whales, misses: g.stats.whaleMisses, t: +W.t.toFixed(4), rng: window.__rng - rng0 };
      }, render);
      await ctx.close();
      return { r, errors };
    };
    const a = await run(false);
    const b = await run(true);
    const same = JSON.stringify(a.r) === JSON.stringify(b.r);
    let diff = '';
    if (!same) {
      const i = a.r.log.findIndex((l, k) => l !== b.r.log[k]);
      diff = `머리 없음 ${a.r.log[i]} / 그림 ${b.r.log[i]} · 돈 ${a.r.money}/${b.r.money} · 난수 ${a.r.rng}/${b.r.rng}`;
    }
    check('Z6 고래: 그린 판과 머리 없는 판이 같다(발판 차례·상태 시각·게이지·돈·다음 고래 시각·게임 난수 수)', same && a.r.whales === 1 && a.r.misses === 1 && a.r.log.length > 12, same ? `상태 ${a.r.log.length}번 바뀜 · 돈 ${a.r.money} · 다음 고래 ${a.r.t}초 · 난수 ${a.r.rng}번` : diff);
    check('Z6 고래-3: 콘솔 에러 없음', a.errors.length === 0 && b.errors.length === 0, [...a.errors, ...b.errors].slice(0, 3).join(' | '));
  }

  // ───── 4. 저장 칸: 상태마다 다음 고래 시각, 보물 더미, 다시 세우기(범위·옛 저장·손댄 값) ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(SETUP(4));
    const sv = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      const out = {};
      const snap = () => {
        const d = g.serialize();
        return { in: d.events.whaleIn, since: d.events.whaleSinceGold, save: d.whale, whales: d.stats.whales };
      };
      W.gated = false;
      W.t = 200;
      out.off = snap();
      window.__stand(-6, -1.5);
      W.forceStart(false);
      window.__step(2);
      out.warn = { ...snap(), t: W.t };
      window.__until(() => W.state === 'chase' && W.sub === 'up', null, 10);
      out.chase = { ...snap(), clock: W.clock };
      window.__until(() => W.state === 'tug', 'bot', 60);
      window.__step(1, () => window.__play());
      out.tug = { ...snap(), clock: W.clock };
      window.__noCollect(true);
      window.__until(() => W.state === 'spout', 'bot', 60);
      window.__stand(-6, -1.5);
      window.__step(0.2);
      out.spout = { ...snap(), t: W.t, pile: W.pile.total, statsWhales: g.stats.whales };
      // 그냥 두면(다시 열지 않으면) 다음 고래까지: 이 고래가 끝날 때까지 걸린 초 + 그때 굴린 간격
      const natural = () => {
        let i = 0;
        for (; i < 30 * 90 && W.state !== 'off'; i++) {
          g.update(1 / 30);
          g.ui.endFrame();
        }
        return W.state === 'off' ? i / 30 + W.t : NaN;
      };
      out.spout.N = natural();
      out.after = snap();
      window.__noCollect(false);
      // 놓치고 돌아가는 중
      window.__stand(-6, -1.5);
      W.forceStart(false);
      window.__until(() => W.state === 'leave', null, 70);
      out.leave = { ...snap(), t: W.t };
      out.leave.N = natural();
      // 같은 판을 새 고래 감독으로 다시 세워 본다(game.restore가 부르는 것과 같은 꼴: 저장 칸 whale과 events)
      const D = W.constructor;
      const re = (s) => {
        const w = new D(g);
        w.restore(s.save, { whaleIn: s.in, whaleSinceGold: s.since });
        const r = { gated: w.gated, t: +w.t.toFixed(1), state: w.state, since: w.sinceGold, pile: w.pile ? w.pile.total : 0, pileAt: w.pileAt, trophy: w.trophy ? w.trophy.count : 0 };
        if (w.pile) w.pile.group.removeFromParent();
        if (w.trophy) w.trophy.removeFromParent();
        return r;
      };
      out.re = { off: re(out.off), warn: re(out.warn), chase: re(out.chase), tug: re(out.tug), spout: re(out.spout), leave: re(out.leave), old: re({}), junk: re({ in: 'x', since: -3, save: { pile: 'lots', at: 9 } }), tiny: re({ in: 1, since: 2.7, save: { pile: 12345, at: 2 } }), huge: re({ in: 100, since: 0, save: { pile: 1e308, at: 1 } }) };
      return out;
    });
    // 와 있던 고래(예고·쫓기·줄다리기·뿜기·돌아가기)를 저장하면 그 고래가 가장 늦게 끝날 때(이기면 뿜는 2.5초, 놓치면 돌아가는 2.2초: 긴 쪽) + 간격의 긴 끝
    // (짧은 끝을 적으면 다시 열 때마다 일찍 온다). 불러올 때 위 끝은 그 가장 긴 값까지 받는다
    const ev1 = W.every[1];
    const tail = Math.max(W.leave, W.spout);
    const hi = Math.max(W.resumeClamp[1], W.warn + W.dur + W.pityDur + tail + ev1);
    const near = (a, b) => Math.abs(a - b) < 0.25;
    check(`Z6 고래: 저장의 다음 고래 시각: 쉬는 동안은 남은 시간, 예고·쫓기·줄다리기 중이면 남은 사건 시간 + 뿜거나 돌아가는 ${tail}초 + 간격의 긴 끝 ${ev1}초, 뿜는 중·돌아가는 중이면 남은 초 + ${ev1}초`, near(sv.off.in, 200) && near(sv.warn.in, sv.warn.t + W.dur + tail + ev1) && near(sv.chase.in, sv.chase.clock + tail + ev1) && near(sv.tug.in, sv.tug.clock + tail + ev1) && near(sv.spout.in, sv.spout.t + ev1) && near(sv.leave.in, sv.leave.t + ev1), JSON.stringify({ off: sv.off.in, warn: [sv.warn.in, sv.warn.t], chase: [sv.chase.in, sv.chase.clock], tug: [sv.tug.in, sv.tug.clock], spout: [sv.spout.in, sv.spout.t], leave: [sv.leave.in, sv.leave.t] }));
    check('Z6 고래: 뿜는 중(이긴 순간) 저장하면 보물이 더미 금액과 통계에 이미 들어 있다(두 번도 사라지지도 않는다)', sv.spout.whales === sv.spout.statsWhales && !!sv.spout.save && sv.spout.save.pile === sv.spout.pile && sv.spout.pile === W.reward[3] && !!sv.after.save && sv.after.save.pile === sv.spout.pile && sv.after.whales === sv.spout.whales, JSON.stringify({ spout: sv.spout, after: sv.after }));
    const R = sv.re;
    const a = W.resumeClamp[0];
    check('Z6 고래: 불러오면 다음 고래까지 그 시각(범위로 자르되 와 있던 고래가 가장 늦게 끝나는 값까지는 받는다), 진행 중이던 고래는 끝난 것으로(일찍 다시 오지 않는다)', R.off.t === 200 && !R.off.gated && near(R.warn.t, Math.min(hi, sv.warn.in)) && near(R.chase.t, Math.min(hi, sv.chase.in)) && near(R.tug.t, Math.min(hi, sv.tug.in)) && near(R.leave.t, Math.min(hi, sv.leave.in)) && R.chase.t > ev1 && [R.off, R.warn, R.chase, R.tug, R.spout, R.leave].every((r) => r.state === 'off' && !r.gated), JSON.stringify(R));
    check('Z6 고래: 뿜는 중·돌아가는 중(이미 끝난 고래)에 다시 열어도 다음 고래가 그냥 기다린 것(끝날 때까지 + 그때 굴린 간격)보다 일찍 오지 않는다(적대적 리뷰 A4)', Number.isFinite(sv.spout.N) && Number.isFinite(sv.leave.N) && R.spout.t >= sv.spout.N - 0.1 && R.leave.t >= sv.leave.N - 0.1, JSON.stringify({ spout: [R.spout.t, +sv.spout.N.toFixed(2)], leave: [R.leave.t, +sv.leave.N.toFixed(2)] }));
    check(`Z6 고래: 손댄 저장의 보물 더미 1e308은 MONEY_MAX(${MONEY_MAX})까지만 받는다(적대적 리뷰 A3)`, R.huge.pile === MONEY_MAX && R.huge.pileAt === 1, JSON.stringify(R.huge));
    check('Z6 고래: 불러오면 보물 더미(금액 그대로)와 소라 줄(통계로), 황금 차례가 돌아온다', R.spout.pile === sv.spout.pile && R.spout.pileAt >= 0 && R.spout.trophy === sv.spout.whales && R.spout.since === sv.spout.since, JSON.stringify(R.spout));
    check('Z6 고래: 예전 저장(칸 없음)·손댄 값도 불러온다(문턱부터 · 범위로 자른다 · 엉뚱한 더미는 버린다)', R.old.gated && R.old.pile === 0 && R.junk.gated && R.junk.since >= 0 && R.junk.pile === 0 && R.tiny.t === a && R.tiny.since === 2 && R.tiny.pile === 12345 && R.tiny.pileAt === 2, JSON.stringify({ old: R.old, junk: R.junk, tiny: R.tiny }));
    check('Z6 고래-4: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 5. 진짜 저장으로 다시 열기(쫓는 중에 저장 → 다시 열면 쉬는 고래, 보물 더미·통계·돈 그대로) ─────
  {
    // 다시 열기 직전 pagehide 저장까지 사이에 실제 프레임이 돌아 판매가 들어오지 않게 한다.
    const { ctx, page, errors } = await open('?nofx&fixed', seeded(13));
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(() => localStorage.removeItem('tuna-camp-save-v1'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(SETUP(4));
    const before = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      // 한 마리 이겨 보물 더미를 두고(줍지 않는다), 다음 고래를 쫓는 도중에 저장한다
      window.__stand(-6, -1.5);
      W.forceStart(false);
      window.__noCollect(true);
      window.__until(() => W.state === 'spout', 'bot', 80);
      window.__stand(-6, -1.5);
      window.__until(() => W.state === 'off', null, 5);
      W.forceStart(false);
      window.__until(() => W.state === 'chase' && W.hooks === 1, 'bot', 40);
      window.__stand(-6, -1.5);
      const clock = W.clock;
      const saved = g.save();
      return { saved, clock, pile: W.pile.total, whales: g.stats.whales, money: g.money };
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    const after = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      return { has: !!W, state: W && W.state, gated: W && W.gated, t: W && +W.t.toFixed(1), pile: W && W.pile ? W.pile.total : 0, whales: g.stats.whales, trophy: W && W.trophy ? W.trophy.count : 0, money: g.money };
    });
    const tail = Math.max(W.leave, W.spout);
    const hi = Math.max(W.resumeClamp[1], W.warn + W.dur + W.pityDur + tail + W.every[1]);
    const expectIn = Math.min(hi, before.clock + tail + W.every[1]);
    check(`Z6 고래: 쫓는 중에 저장하고 다시 열면 쉬는 고래(남은 시간 + ${tail}초 + ${W.every[1]}초 뒤), 보물 더미·고래 친구·소라·돈 그대로`, before.saved && after.has && after.state === 'off' && !after.gated && Math.abs(after.t - expectIn) < 0.3 && after.pile === before.pile && after.pile > 0 && after.whales === before.whales && after.trophy === before.whales && Math.abs(after.money - before.money) < 1, JSON.stringify({ before, after, expectIn }));
    await page.evaluate(() => localStorage.removeItem('tuna-camp-save-v1'));
    check('Z6 고래-5: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 6. 봇(대왕 참치 규칙 곁): 보통 고래를 이기고(why 'whale'), 보물 더미를 줍고, lazy도 간다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', seeded(5));
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(SETUP(4));
    const bot = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const W = g.whale;
      T.bot(true, 'full', []);
      const out = { whys: {} };
      window.__stand(-3, 2);
      for (let n = 0; n < 3; n++) {
        W.forceStart(false);
        for (let i = 0; i < 30 * 70 && W.state !== 'off'; i++) {
          g.update(1 / 30);
          const w = g.autopilot.goal ? g.autopilot.goal.why : '?';
          out.whys[w] = (out.whys[w] || 0) + 1;
        }
      }
      out.wins = g.stats.whales;
      out.misses = g.stats.whaleMisses;
      // 보물 더미를 주우러 간다(돈다발 규칙)
      for (let i = 0; i < 30 * 40 && W.pile && W.pile.total > 0; i++) g.update(1 / 30);
      out.pileLeft = W.pile ? W.pile.total : -1;
      // lazy도 간다
      T.bot(true, 'lazy', []);
      W.forceStart(false);
      for (let i = 0; i < 30 * 70 && W.state !== 'off'; i++) g.update(1 / 30);
      out.lazyWins = g.stats.whales - out.wins;
      T.bot(false);
      return out;
    });
    check('Z6 고래: 봇이 보통 고래 셋을 다 이기고(why whale), 보물 더미를 줍고, lazy도 고래에 간다', bot.wins === 3 && bot.misses === 0 && bot.whys.whale > 0 && bot.pileLeft === 0 && bot.lazyWins === 1, JSON.stringify(bot));
    check('Z6 고래-6: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 7. 배웅 손님(마지막 단계 끝 = 6단계 대연회): 대연회 패드가 뜨면(조건과 따로: 아직 살 수 없어도)
  //          다음 고래가 황금이고 20초 안에 온다.
  //          패드가 뜨기 전에는 조건을 채워도 오지 않는다('마지막 줄다리기예요'는 패드가 뜬 뒤에만). 손님을 기다리는 동안 다른 큰 사건은 시작하지 않아
  //          사건 사이 쉼이 끝나면 손님 고래가 기다리던 왕실 행차보다 먼저 온다. 판에 한 번(올 때 저장에 적는다: 와 있는 동안 저장하고 다시 열어도
  //          또 오지 않는다), 이기지 않아도 되고 배웅 잔치 패드를 막지 않는다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(SETUP(6));
    const fw = await page.evaluate(([S6, wait]) => {
      const g = window.tunaDock.game;
      const W = g.whale;
      const ui = g.ui;
      const R = g.kingdom.royal;
      const pad = g.padById.get('banquet');
      const out = {};
      // 6단계 패드를 대연회 마디 앞까지 산다: 통구이 장인 하나를 남겨 대연회 패드는 아직 안 뜬다
      for (const id of S6) if (id !== 'banquet' && id !== 'roastmaster') g.unlock(id, false);
      window.__calm();
      W.gated = false;
      W.t = 200;
      window.__stand(-6, -1.5);
      window.__step(1);
      out.before = { t: +W.t.toFixed(1), due: W.guestDue, step: g.stepNow(), pad: pad.visible };
      // 대연회 조건을 채우고 비운다.
      const n = g.needsOf('banquet');
      const fill = (on) => {
        for (const [k, v] of Object.entries(n)) g.stats[k === 'royals' ? 'royals6' : k] = on ? v : 0;
      };
      // 패드가 없으면 조건을 채워도 손님을 부르지 않는다(패드도 없는데 '마지막 줄다리기예요'가 오지 않게)
      fill(true);
      out.met = g.needsMet(n);
      window.__step(0.6);
      out.noPad = { due: W.guestDue, t: +W.t.toFixed(1), claim: g.eventBusy('royal') };
      // 그때 오는 고래는 보통 고래다(손님이 아니고 '마지막' 글이 없다). 다리에 아무도 없어 놀다 간다
      ui.headless = false;
      window.__clear();
      W.t = 0.05;
      window.__step(0.2);
      const banners = [ui.bannerCur ? [ui.bannerCur.title, ui.bannerCur.sub] : null, ...ui.bannerQueue.map((x) => [x[0], x[1]])].filter(Boolean);
      out.plain = { state: W.state, guest: W.guest, banners, last: banners.some((b) => /마지막|배웅/.test(`${b[0]} ${b[1]}`)) };
      ui.headless = true;
      window.__until(() => W.state === 'off', null, 80);
      // 조건을 비우고, 왕실 행차가 와 있다가 돌아간다(그 뒤 25초 쉼)
      fill(false);
      R.state = 'wait';
      R.tLeft = 1e9;
      window.__step(2);
      R.state = 'off';
      R.t = 0.05;
      window.__step(15);
      out.restMid = { royal: R.state, whale: W.state, left: +g.eventRestLeft().toFixed(1) };
      // 쉼 도중에 통구이 장인을 사면 대연회 패드가 뜬다: 조건을 하나도 못 채웠어도(아직 살 수 없어도) 손님을 부른다(20초 안)
      g.unlock('roastmaster', false);
      window.__step(0.6);
      out.due = { pad: pad.visible, open: g.padOpen(pad), met: g.needsMet(n), due: W.guestDue, t: +W.t.toFixed(2) };
      // 쉼이 끝났다(행차는 다시 올 차례): 손님 고래가 오려고 기다리는 동안 다른 큰 사건은 시작하지 않는다. 고래 자신은 막지 않는다
      window.__step(10.4);
      const restEndAt = g.stats.time;
      out.restEnd = { left: g.eventRestLeft(), royal: R.state, whale: W.state, t: +W.t.toFixed(2), busy: ['royal', 'party', 'fest', 'whale'].map((k) => g.eventBusy(k)), wait: ['party', 'fest', 'whale'].map((k) => +g.eventRestLeft(k).toFixed(2)) };
      const fest = g.mods.fest;
      const tasting = fest.tasting;
      const GT = g.giant;
      const [x, z, still, whaleT, tastingT] = [g.player.x, g.player.z, fest.stillT, W.t, tasting.t];
      window.__stand(7.5, 5.25);
      fest.stillT = 0;
      GT.state = 'warn';
      W.t = 0;
      tasting.t = 0;
      tasting.update(0.1, g.stats.time);
      out.tasting = { whale: W.guestWaiting(), busy: g.eventBusy('fest'), due: tasting.whaleDue(), block: tasting.startBlock(), state: tasting.state, wait: tasting.waitOn(), line: tasting.waitLine()?.text };
      GT.state = 'off';
      W.t = whaleT;
      tasting.t = tastingT;
      tasting.held = 0;
      fest.stillT = still;
      window.__stand(x, z);
      ui.headless = false;
      window.__clear();
      window.__until(() => W.state !== 'off', null, wait + 2);
      const held = [tasting.t, tasting.held];
      tasting.t = tasting.held = 5;
      out.tasting.active = [tasting.waitOn(), tasting.waitLine()?.text];
      [tasting.t, tasting.held] = held;
      const b = ui.bannerCur && /배웅/.test(ui.bannerCur.title) ? [ui.bannerCur.title, ui.bannerCur.sub] : ui.bannerQueue.find((x) => /배웅/.test(x[0]));
      out.came = { state: W.state, golden: W.golden, guest: W.guest, done: W.guestDone, banner: b ? [b[0], b[1]] : null, royal: R.state, since: +(g.stats.time - restEndAt).toFixed(1) };
      ui.headless = true;
      // 손님이 와 있으면 행차는 그 뒤로(고래가 끝나고 쉼 뒤). 이 검사에서는 이제 오지 않게
      R.t = 1e9;
      // 와 있는 동안 저장: 왔다고 적힌다
      out.save = g.serialize().whale || null;
      // 대연회 패드를 막지 않는다: 손님이 와 있어도 패드가 뜨고, 조건을 채우면 돈을 낼 수 있다
      fill(true);
      out.pad = { visible: pad.visible, open: g.padOpen(pad), busy: W.busy() };
      // 이기지 않아도 된다: 손님이 놀다 돌아가도(시간 끝) 다음 고래는 손님이 아니다(패드는 그대로 떠 있다).
      // 그동안 봇이 서려는 자리(가짜 거품·잠수 동안의 가운데 포함)는 뜬 해금 패드(대연회) 위가 아니다
      window.__stand(-6, -1.5);
      out.wait = { jobs: 0, onPad: 0 };
      for (let i = 0; i < 30 * 80 && W.state !== 'off'; i++) {
        const j = W.botJob();
        if (j) {
          out.wait.jobs++;
          if (g.pads.some((p) => p.visible && !p.done && Math.abs(j.x - p.x) < 1 && Math.abs(j.z - p.z) < 1)) out.wait.onPad++;
        }
        g.update(1 / 30);
        g.ui.endFrame();
      }
      out.missed = { misses: g.stats.whaleMisses, golds: g.stats.whaleGolds };
      window.__step(1);
      out.after = { t: +W.t.toFixed(1), due: W.guestDue, ready: W.farewellReady(), claim: g.eventBusy('royal') };
      // 새 감독으로 다시 세워도(불러오기) 손님은 다시 오지 않는다. 칸이 없는 저장은 아직 안 온 것으로
      const D = W.constructor;
      const w2 = new D(g);
      w2.restore(out.save, { whaleIn: 100, whaleSinceGold: 0 });
      out.reload = { done: w2.guestDone, ready: w2.farewellReady() };
      const w3 = new D(g);
      w3.restore(undefined, { whaleIn: 100, whaleSinceGold: 0 });
      out.fresh = { done: w3.guestDone, ready: w3.farewellReady() };
      for (const w of [w2, w3]) {
        if (w.trophy) w.trophy.removeFromParent();
        if (w.winch) w.winch.root.removeFromParent();
      }
      // 대연회를 사도 된다(고래가 와 있어도): 고래는 그대로 돈다
      W.forceStart(false);
      window.__step(7);
      g.unlock('banquet', false);
      window.__step(1);
      out.bought = { farewell: g.unlocked.has('banquet'), state: W.state, ready: W.farewellReady() };
      window.__until(() => W.state === 'off', 'bot', 80);
      return out;
    }, [[...STAGE_IDS[6]], G.farewellIn]);
    check('Z6 고래: 대연회 패드가 뜨기 전에는 조건을 다 채워도 손님을 부르지 않고, 그때 오는 고래는 보통 고래다(배웅·마지막 글 없음: S1)', !fw.before.pad && !fw.before.due && fw.before.t > G.farewellIn && fw.met && !fw.noPad.due && fw.noPad.t > G.farewellIn && fw.noPad.claim === false && fw.plain.state === 'warn' && !fw.plain.guest && fw.plain.banners.length > 0 && !fw.plain.last, JSON.stringify({ before: fw.before, met: fw.met, noPad: fw.noPad, plain: fw.plain }));
    check('Z6 고래: 시식회는 배웅 고래를 기다리는 때와 고래가 온 때를 구분한다',
      fw.tasting.whale && fw.tasting.busy && !fw.tasting.due && fw.tasting.block === null && fw.tasting.state === 'off' && fw.tasting.wait === 'guest' &&
      fw.tasting.line === '배웅 고래가 지나가면 시식회' && fw.tasting.active.join() === 'whale,대왕 고래가 끝나면 시식회', JSON.stringify(fw.tasting));
    check(`Z6 고래: 대연회 패드가 뜨면 조건을 못 채웠어도(아직 살 수 없어도) 손님을 부른다: 다음 고래가 ${G.farewellIn}초 안에(S1)`, fw.due.pad && !fw.due.open && !fw.due.met && fw.due.due && fw.due.t <= G.farewellIn && fw.due.t > G.farewellIn - 1, JSON.stringify(fw.due));
    check('Z6 고래: 손님 고래를 기다리는 동안 다른 큰 사건(왕실 행차·파티 타임·임금님 시식회)은 시작하지 않는다(4~6단계 사건은 손님이 올 때까지 한 번에 미룬다: eventRestLeft): 쉼이 끝나면 기다리던 행차보다 손님 고래가 먼저(L1)', fw.restMid.royal === 'off' && fw.restMid.left > 0 && fw.restEnd.left === 0 && fw.restEnd.royal === 'off' && fw.restEnd.whale === 'off' && fw.restEnd.t > 0 && fw.restEnd.busy.join() === 'true,true,true,false' && fw.restEnd.wait[0] === fw.restEnd.t && fw.restEnd.wait[1] === fw.restEnd.t && fw.restEnd.wait[2] === 0 && fw.came.royal === 'off', JSON.stringify({ restMid: fw.restMid, restEnd: fw.restEnd, royal: fw.came.royal }));
    check("Z6 고래: 배웅 손님은 황금 고래, 배너 '황금 대왕 고래가 배웅하러 왔어요!' / '다리로 가요 · 마지막 줄다리기예요'(금빛)", fw.came.state === 'warn' && fw.came.golden && fw.came.guest && fw.came.done && !!fw.came.banner && fw.came.banner[0] === '황금 대왕 고래가 배웅하러 왔어요!' && fw.came.banner[1] === '다리로 가요 · 마지막 줄다리기예요' && fw.came.since > 0 && fw.came.since <= G.farewellIn, JSON.stringify(fw.came));
    check('Z6 고래: 배웅 손님은 판에 한 번(와 있는 동안 저장에 적고, 놓쳐도·다시 불러와도 또 오지 않는다, 칸이 없는 저장은 아직 안 온 것)', !!fw.save && fw.save.fw === 1 && fw.missed.misses >= 2 && fw.after.t > G.farewellIn && !fw.after.due && !fw.after.ready && fw.reload.done && !fw.reload.ready && !fw.fresh.done && fw.fresh.ready, JSON.stringify({ save: fw.save, missed: fw.missed, after: fw.after, reload: fw.reload, fresh: fw.fresh }));
    check('Z6 고래: 배웅 손님이 와 있어도 대연회 패드는 뜨고 돈을 낼 수 있고, 고래가 와 있는 동안 사도 된다', fw.pad.visible && fw.pad.open && fw.pad.busy && fw.bought.farewell && fw.bought.state !== 'off' && !fw.bought.ready, JSON.stringify({ pad: fw.pad, bought: fw.bought }));
    check('Z6 고래: 봇이 고래를 기다리는 자리(가운데 포함)는 뜬 해금 패드 위가 아니다(6단계 다리 패드·대연회에 돈을 흘리지 않게)', fw.wait.jobs > 100 && fw.wait.onPad === 0, JSON.stringify(fw.wait));
    check('Z6 고래-7: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 8. 줄다리기 동안 알림 붙잡기: 다리 위에서 줄다리기하는 동안만 붙잡고, 다리를 떠나면 그 프레임부터 풀린다
  //          (떠오르는 숫자 가리기도 다리 위에서만). 붙잡는 동안 알림을 버리지 않는다(넷째·다섯째도). 배너 소리·진동은 배너가 실제로 뜰 때 난다.
  //          고래 update가 예외를 던지면 그 프레임부터 붙잡지 않는다(다시 열 때까지 붙잡혀 있지 않게) ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(SETUP(4));
    const h = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const W = g.whale;
      const ui = g.ui;
      const out = {};
      // 배너 소리(audio.alert)와 배너 진동([25, 40, 25])을 센다
      const rang = [];
      const alert = g.audio.alert.bind(g.audio);
      g.audio.alert = (k) => {
        rang.push(`alert ${ui.bannerCur ? ui.bannerCur.title : '-'}`);
        return alert(k);
      };
      const buzz = g.buzz.bind(g);
      g.buzz = (p) => {
        if (JSON.stringify(p) === '[25,40,25]') rang.push('buzz');
        return buzz(p);
      };
      const frame = () => {
        g.update(1 / 30);
        ui.endFrame();
      };
      window.__stand(-6, -1.5);
      W.forceStart(false);
      window.__until(() => W.state === 'tug', 'bot', 80);
      window.__step(0.2, () => window.__play());
      ui.headless = false;
      window.__clear();
      ui.toastQueue.length = 0;
      out.on = { hold: ui.alertHold, fm: ui.floatMute === W.mute, bridge: W.onBridge(), state: W.state };
      // 붙잡는 동안: 알림 다섯과 배너 하나 → 알림은 하나도 버리지 않고 줄에서 기다리고, 배너는 줄에서 기다리며 아직 울리지 않는다
      const ok = [];
      for (let i = 1; i <= 5; i++) ok.push(ui.toast(`붙잡기 ${i}`, '시험'));
      const r0 = rang.length;
      const okB = g.announce('붙잡기 배너', '시험', 'whale');
      window.__play();
      frame();
      out.held = { ok, okB, toastNow: ui.toastNow, q: ui.toastQueue.map((x) => x[0]), banner: ui.bannerCur ? ui.bannerCur.title : null, bq: ui.bannerQueue.map((x) => x[0]), rang: rang.slice(r0) };
      // 다리를 떠난다(캠프로): 그 프레임부터 붙잡지 않고 숫자 가리기도 걷힌다(줄다리기는 그대로). 기다리던 배너가 그때 뜨며 한 번 울린다
      window.__stand(-6, -1.5);
      frame();
      const titles = [ui.toastNow, ...ui.toastQueue.map((x) => x[0])];
      out.off = { hold: ui.alertHold, fm: ui.floatMute || null, state: W.state, banner: ui.bannerCur ? ui.bannerCur.title : null, rang: rang.slice(r0), kept: [1, 2, 3, 4, 5].every((i) => titles.includes(`붙잡기 ${i}`)) };
      // 다리 위(발판)로 돌아오면 다시 붙잡는다(떠 있던 배너는 걷혀 줄 맨 앞에서 기다린다: 다시 떠도 또 울리지 않는다)
      window.__step(0.3, () => window.__play());
      out.back = { hold: ui.alertHold, fm: ui.floatMute === W.mute, state: W.state, bq: ui.bannerQueue.map((x) => x[0]) };
      // 고래 update가 예외를 던지면 그 프레임부터 붙잡지 않는다(검사가 콘솔 에러를 세니 그 한 프레임만 막는다)
      const err = console.error;
      console.error = () => {};
      W.updateTug = () => {
        throw new Error('시험 예외');
      };
      try {
        window.__play();
        frame();
      } finally {
        delete W.updateTug;
        console.error = err;
      }
      out.thrown = { hold: ui.alertHold, state: W.state };
      window.__step(0.2, () => window.__play());
      out.again = { hold: ui.alertHold, state: W.state };
      // 끝까지 이긴다: 붙잡기가 풀리고, 기다리던 배너는 다시 뜰 때 또 울리지 않는다
      window.__until(() => W.state === 'off', 'bot', 80);
      for (let i = 0; i < 3; i++) frame();
      out.end = { hold: ui.alertHold, fm: ui.floatMute || null, rang: rang.slice(r0) };
      ui.headless = true;
      return out;
    });
    check('Z6 고래: 다리 위에서 줄다리기하는 동안 알림을 붙잡는다(알림 다섯이 다 줄에서 기다린다: 넷째부터도 버리지 않는다, U1)', h.on.state === 'tug' && h.on.bridge && h.on.hold && h.on.fm && h.held.ok.every(Boolean) && h.held.toastNow === null && h.held.q.join() === '붙잡기 1,붙잡기 2,붙잡기 3,붙잡기 4,붙잡기 5', JSON.stringify({ on: h.on, held: h.held }));
    check('Z6 고래: 줄에서 기다리는 배너는 아직 울리지 않고(소리·진동 없음), 실제로 뜰 때 한 번 울린다(U2)', h.held.okB && h.held.banner === null && h.held.bq.includes('붙잡기 배너') && h.held.rang.length === 0 && h.off.banner === '붙잡기 배너' && h.off.rang.join() === 'alert 붙잡기 배너,buzz', JSON.stringify({ held: h.held.rang, off: h.off.rang, end: h.end.rang, banner: h.off.banner }));
    check('Z6 고래: 고래를 걸어 놓고 다리를 떠나면 그 프레임부터 붙잡지 않고 떠오르는 숫자 가리기도 걷힌다(알림 다섯은 그대로, U1), 돌아오면 다시 붙잡는다', h.off.state === 'tug' && h.off.hold === false && h.off.fm === null && h.off.kept && h.back.state === 'tug' && h.back.hold && h.back.fm, JSON.stringify({ off: h.off, back: h.back }));
    check('Z6 고래: 줄다리기 도중 고래 update가 예외를 던지면 그 프레임부터 붙잡지 않는다(U8), 다음 프레임이 돌면 다시 붙잡고 끝나면 풀린다', h.thrown.hold === false && h.again.state === 'tug' && h.again.hold === true && h.end.hold === false && h.end.fm === null && h.end.rang.filter((x) => x.startsWith('alert 붙잡기')).length === 1, JSON.stringify({ thrown: h.thrown, again: h.again, end: h.end }));
    check('Z6 고래-8: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 9. 밑밥과 미끼: 해금·손 운반·등급·보상·실제 사건 시계 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', seeded(29));
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await page.evaluate(SETUP(4));
    const L = ECON.ladder;
    const r = await page.evaluate(({ W, L, giant, speed, deck }) => {
      const g = window.tunaDock.game;
      const wh = g.whale;
      const GT = g.giant;
      const out = {};
      g.stats.whales = 0;
      const old = g.serialize();
      const plain = wh.reward();
      wh.golden = true;
      out.before = { barrel: !!g.bait, save: old.bait, lure: old.events.whaleLure, plain, gold: wh.reward() };
      wh.golden = false;
      g.unlock('partygate', false);
      out.door = !!g.bait;
      g.unlock('trawler', false);
      const B = g.bait;
      const S = B.navSpots()[0];
      const b = B.root.position;
      const sink = g.sinks.find((s) => s.zone.x0 <= S.x && s.zone.x1 >= S.x && s.zone.z0 <= S.z && s.zone.z1 >= S.z && s.fullText);
      const zone = sink.zone;
      out.nav = {
        walk: g.walkable(S.x, S.z, 0.38),
        pads: g.pads.filter((p) => !p.done && (zone.x0 < p.x + 1 && zone.x1 > p.x - 1 && zone.z0 < p.z + 1 && zone.z1 > p.z - 1 ||
          Math.abs(p.x - b.x) < 1.36 && Math.abs(p.z - b.z) < 1.36)).map((p) => p.def.id),
        harpoon: Math.hypot(g.harpoon.zone.x - S.x, g.harpoon.zone.z - S.z),
      };
      const put = (gold) => {
        window.__stand(S.x, S.z);
        const c = g.player.carry;
        c.add(g.pools.steak(gold), { instant: true });
        // 지나가며 넣지 않는다: 가만히 선 시간(0.3초)이 지나야 통이 받는다
        g.interact(1);
        out.walkBy = out.walkBy ?? c.count;
        B.update(0.5);
        g.interact(1);
        const kept = c.count;
        c.clear((m) => g.pools.release(m));
        return [B.n, kept];
      };
      out.fill = [put(false), put(true)];
      B.restore(L.bait.cap - 1);
      out.cap = [put(true), put(false), put(false)];

      const titles = [];
      const announce = g.announce.bind(g);
      g.announce = (title, ...args) => {
        titles.push(title);
        return announce(title, ...args);
      };
      const piles = () => g.lines.flatMap((l) => [...l.laser.heap.goldFlags(), ...l.backlog]);
      const show = g.market.stage;
      const sum = (bills) => (Array.isArray(bills) ? bills : bills.pile).reduce((n, v) => n + v, bills.vault || 0);
      const showMoney = () => g.money + sum(show.cash.serialize());
      const tuna = (stage, bait, steel) => {
        for (const l of g.lines) l.laser.heap.clear((m) => g.pools.release(m));
        if (steel) g.unlocked.add('harpoon2');
        else g.unlocked.delete('harpoon2');
        wh.lures = 0;
        B.restore(bait);
        GT.gated = false;
        GT.t = 0;
        titles.length = 0;
        const rng = window.__rng;
        const rate = g.rate(false);
        GT.update(1 / 30, 0);
        const spent = B.n;
        const snapshot = g.serialize();
        const t = { stage, rate, tier: GT.tier?.name || null, spent, refund: snapshot.bait, need: GT.need(), banner: titles.slice(), rng: window.__rng - rng };
        if (!GT.tier) {
          GT.rest();
          return t;
        }
        if (bait === L.bait.cap) t.reserved = put(false);
        const before = piles();
        const roastIdle = g.mods.fest?.roast?.state === 'idle';
        const cash = showMoney();
        const tips = show.tips();
        const cur = g.stats.caught;
        GT.update(giant.warn, 0);
        t.dur = GT.t;
        window.__stand(g.harpoon.zone.x, g.harpoon.zone.z);
        g.harpoon.state = 'idle';
        for (let i = 0; GT.state === 'on' && i < giant.dur * 30; i++) {
          g.harpoon.update(1 / 30, i / 30);
          GT.update(1 / 30, i / 30);
        }
        const won = g.serialize();
        t.won = [GT.state, won.bait, won.events.whaleLure, won.stats[GT.tier.stat]];
        t.savedBounty = sum(won.market.stageCash) - sum(snapshot.market.stageCash) - (roastIdle ? 0 : tips);
        GT.update(1.2, 0);
        GT.update(1.1, 0);
        const after = piles();
        t.spill = [after.length - before.length, after.filter((v) => !v).length - before.filter((v) => !v).length];
        // 6단계 통구이 무대가 비어 있었으면 해체하지 않고 황금 통구이로 굽는다(해체쇼가 없으니 구경 팁도 없다)
        t.roast = roastIdle && g.mods.fest.roast.state !== 'idle' && g.mods.fest.roast.gold;
        t.payout = showMoney() - cash - (t.roast ? 0 : tips);
        t.caught = g.stats.caught - cur;
        t.lures = wh.lures;
        return t;
      };
      const whale = (stage, winch, lures = L.lureCap) => {
        if (winch && stage === 4) g.unlocked.add('whalewinch');
        else if (winch) g.unlock('whalewinch', false);
        else g.unlocked.delete('whalewinch');
        wh.lures = 0;
        wh.addLure(lures + (lures === L.lureCap ? 1 : 0));
        window.__noCollect(true);
        window.__stand(W.spots[1][0], W.offZ);
        titles.length = 0;
        const cash = wh.pile.total;
        const revenue = g.stats.revenue;
        const meat = g.stats.whalemeat || 0;
        const rng = window.__rng;
        const rate = g.rate(false);
        wh.forceStart(false);
        const d = { stage, winch, rate, golden: wh.golden, tier: wh.tier?.name, hooks: wh.need(), need: wh.tugNeed(), scale: wh.view.w.root.scale.x, rng: window.__rng - rng,
          left: wh.lures, refund: g.serialize().events.whaleLure, banner: titles.slice(), crown: !!wh.view.crown?.visible };
        const elapsed = () => wh.phaseLen - wh.phaseT;
        let tips = true;
        let maxRopes = 0;
        for (let i = 0; i < 80 * 30 && !['spout', 'leave'].includes(wh.state); i++) {
          const [x, z] = W.spots[wh.spot];
          let tx = x;
          let tz = z;
          if (wh.state === 'chase' && (wh.sub === 'dive' || wh.sub === 'rise' && wh.decoy >= 0)) {
            const a = wh.sub === 'dive' ? (wh.spot + 1) % W.spots.length : wh.spot;
            const b = wh.sub === 'dive' ? (wh.spot + 2) % W.spots.length : wh.decoy;
            tx = (W.spots[a][0] + W.spots[b][0]) / 2;
          }
          if (wh.state === 'tug' && (wh.phase === 'thrash' || wh.phase === 'tell' && elapsed() >= 0.15)) tz = W.offZ;
          const dx = tx - g.player.x;
          const dz = tz - g.player.z;
          const f = Math.min(1, speed / 30 / (Math.hypot(dx, dz) || 1));
          window.__stand(g.player.x + dx * f, g.player.z + dz * f);
          wh.update(1 / 30, i / 30);
          if (wh.state === 'chase') tips &&= !!wh.step()?.text;
          maxRopes = Math.max(maxRopes, wh.view.ropes.count);
        }
        Object.assign(d, { state: wh.state, time: wh.clock, payout: wh.pile.total - cash, revenue: g.stats.revenue - revenue,
          meat: (g.stats.whalemeat || 0) - meat, saved: g.serialize().events.whaleLure, tips, maxRopes });
        if (d.scale > 1) {
          wh.state = 'chase';
          wh.sub = 'up';
          wh.subLen = W.up;
          wh.subT = W.up - 1;
          const point = wh.wp.clone();
          d.clear = W.spots.every((_, i) => {
            wh.spot = i;
            wh.animate(0, 0);
            const root = wh.view.w.root;
            root.updateMatrixWorld(true);
            let clear = true;
            root.traverse((o) => {
              const pos = o.geometry?.attributes.position;
              if (!pos) return;
              for (let j = 0; j < pos.count && clear; j++) {
                point.fromBufferAttribute(pos, j).applyMatrix4(o.matrixWorld);
                if (point.y >= deck && g.inUnion(point.x, point.z)) clear = false;
              }
            });
            return clear;
          });
        }
        wh.rest();
        return d;
      };
      out.tuna = [tuna(4, L.giant[1].bait - 1, true), tuna(4, L.bait.cap, true)];
      out.whales = [whale(4, false), whale(4, true)];
      g.unlock('nationgate', false);
      out.tuna.push(tuna(5, L.giant[2].bait, false), tuna(5, L.giant[2].bait, true));
      out.whales.push(whale(5, false), whale(5, true), whale(5, true, 2));
      g.unlock('festgate', false);
      g.unlock('roaststage', false);
      out.tuna.push(tuna(6, L.giant[1].bait, true));
      g.mods.fest.roast.left = 1;
      out.tuna.push(tuna(6, L.giant[2].bait, true));
      out.whales.push(whale(6, false), whale(6, true));
      wh.lures = L.whale[3].lure;
      wh.forceStart(false);
      wh.beginChase();
      wh.updateChase(W.untouched + 0.1);
      out.lurePaid = [wh.state, wh.tier?.lure, wh.lures];
      wh.rest();
      return out;
    }, { W, L, giant: ECON.giant, speed: ECON.playerSpeed, deck: DECK_Y });
    const detail = (v) => JSON.stringify(v);
    check('Z6 밑밥: 참치 어선까지 통과 저장 칸이 없고 3단계 고래의 보물은 그대로', !r.before.barrel && r.before.save === undefined && r.before.lure === undefined && !r.door && r.before.plain === 60000 && r.before.gold === 180000, detail(r.before));
    check('Z6 밑밥: 보통 1·황금 2, 상한 120, 한 칸 남으면 황금도 한 칸만 채운다, 서자마자는 넣지 않는다', r.walkBy === 1 && detail(r.fill) === '[[1,0],[3,0]]' && detail(r.cap) === '[[120,0],[120,1],[120,1]]', detail({ walkBy: r.walkBy, cap: r.cap }));
    check('Z6 밑밥: 통과 넣는 자리가 패드를 비켜 있고 걸어갈 수 있다', r.nav.walk && !r.nav.pads.length && r.nav.harpoon > 1.5, detail(r.nav));
    const tunas = r.tuna.slice(1);
    const scaled = (base, rate, k) => Math.round(Math.min(base * ECON.rewardCap, Math.max(base, rate * k)));
    const rates = ECON.whale.rewardRate;
    const tunaTiers = [L.giant[1], L.giant[2], L.giant[2], L.giant[1], L.giant[2]];
    check('Z6 밑밥: 가장 높은 등급을 뽑고 맴도는 각도 외의 난수를 쓰지 않는다', r.tuna[0].tier === null && r.tuna[0].spent === L.giant[1].bait - 1 && tunas.every((v, i) => v.tier === tunaTiers[i].name && v.banner.includes(`${v.tier}!`) && v.rng === 1), detail(r.tuna));
    check('Z6 밑밥: 예고 중 저장하면 환불, 빈자리는 예약, 끌어올리는 중 저장은 보상만 접는다', tunas.every((v, i) => v.refund - v.spent === tunaTiers[i].bait && v.won[0] === 'haul' && v.won[1] === v.spent && v.won[2] === tunaTiers[i].lure && v.won[3] > 0) && detail(tunas[0].reserved) === detail([L.bait.cap - L.giant[1].bait, 1]), detail(tunas));
    check('Z6 밑밥: 기본·강철 작살로 시간 안에 잡고 전량 황금으로 쏟아(6단계 빈 통구이 무대면 황금 통구이로) 현상금과 미끼를 받는다', tunas.every((v, i) => v.need === [2, 5, 4, 2, 4][i] && v.dur === ECON.giant.dur + (tunaTiers[i].dur || 0) && (v.roast ? v.stage === 6 && v.spill[0] === 0 && v.caught === 0 : v.spill[0] === tunaTiers[i].steaks && v.caught === 1) && v.spill[1] === 0 && v.payout === scaled(tunaTiers[i].bounty[v.stage], v.rate, rates.giant[tunaTiers[i].tier]) && v.savedBounty === v.payout && v.lures === tunaTiers[i].lure) && tunas.some((v) => v.roast), detail(tunas));
    const whaleTiers = [L.whale[1], L.whale[1], L.whale[2], L.whale[2], L.whale[1], L.whale[3], L.whale[3]];
    check('Z6 미끼: 난수 없이 단계별 등급을 고르고, 예고 저장에만 미끼가 돌아온다', r.whales.every((v, i) => v.tier === whaleTiers[i].name && v.banner.includes(`${v.tier}!`) && v.rng === 0 && v.refund === (i === 4 ? 2 : L.lureCap) && v.saved === v.left && v.refund - v.left === whaleTiers[i].lure), detail(r.whales));
    check('Z6 미끼: 감개 없이도 시간 안에 제 몫의 밧줄과 줄다리기를 끝내고 보물을 받는다', r.whales.every((v, i) => {
      const tier = whaleTiers[i];
      const hooks = (v.winch ? tier.hooksWinch || G.hooksWinch : tier.hooks || G.hooks);
      return v.state === 'spout' && v.time > 0 && v.hooks === hooks && v.need === (tier.need || G.tug.need) && v.maxRopes === hooks * 10 && v.tips &&
        v.payout === scaled(tier.treasure[v.stage] || 0, v.rate, v.golden ? rates.gold : rates.normal) && v.payout <= v.revenue && v.scale === (tier.scale || 1) && v.crown === !!tier.scale &&
        v.meat === (v.stage < 5 ? 0 : Math.round((i === 4 ? ECON.nation.whaleMeat.goldMeat : ECON.nation.whaleMeat.meat) * (v.winch ? ECON.nation.whaleMeat.rope : 1)));
    }), detail(r.whales));
    check('Z6 미끼: 미끼를 쓴 고래는 밧줄을 걸지 않아도 15초에 떠나지 않는다', r.lurePaid.join() === ['chase', L.whale[3].lure, 0].join(), detail(r.lurePaid));
    check('Z6 미끼: 초대왕 고래가 뜨는 세 자리에서 덱과 다리를 비켜 간다', r.whales.filter((v) => v.scale > 1).every((v) => v.clear), detail(r.whales.map((v) => v.clear)));
    check('Z6 밑밥·미끼: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  {
    const { ctx, page, errors } = await open('?nofx&fixed', seeded(91));
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await page.evaluate(SETUP(6));
    const before = await page.evaluate(({ warn, cap, goldBait }) => {
      const g = window.tunaDock.game;
      const GT = g.giant;
      const flags = () => g.lines.map((l) => l.backlog.length);
      g.unlock('festgate', false);
      g.unlock('roaststage', false);
      const R = g.mods.fest.roast;
      for (const l of g.lines) {
        const h = l.laser.heap;
        h.refill(Array(h.capacity - h.count).fill(0), 'steak');
        l.backlog = Array(cap - 1).fill(0);
      }
      const cash = () => g.cashPiles().reduce((n, p) => n + p.total, 0);
      const money = g.money;
      const pile = cash();
      const revenue = g.stats.revenue;
      GT.spill(GT.land);
      const overflow = [cash() - pile, g.stats.revenue - revenue, g.money - money];
      const first = flags();
      GT.spill(GT.land);
      const second = flags();
      g.unlocked.delete('partygate');
      GT.spill(GT.land);
      g.unlocked.add('partygate');
      const early = flags();
      for (const l of g.lines) {
        l.backlog.length = 0;
        l.laser.heap.clear((m) => g.pools.release(m));
      }
      R.shelf.refill([1, 0], 'roast');
      const catchTuna = (bait) => {
        g.bait.restore(bait);
        GT.t = 0;
        GT.gated = false;
        GT.update(0.01, 0);
        GT.update(warn, 0);
        for (let i = 0; i < GT.need(); i++) GT.hit();
      };
      const summary = (d) => ({
        roast: d.mods.fest.roast, cash: (d.market.stageCash.pile || d.market.stageCash).reduce((sum, v) => sum + v, 0), money: d.money, bait: d.bait, lure: d.events.whaleLure,
        stats: ['giants', 'caught', 'gold', 'shows', 'showRevenue', 'revenue'].map((k) => d.stats[k]),
        steaks: [...d.heaps, ...d.backlog].reduce((sum, a) => sum + a.length, 0),
      });
      const start = summary(g.serialize());
      catchTuna(0);
      GT.update(1.2, 0);
      const cut = GT.state;
      const plain = summary(g.serialize());
      GT.update(1.1, 0);
      const live = summary(g.serialize());
      R.left = 1;
      catchTuna(0);
      const busySaved = GT.state === 'haul' && g.save();
      const busyRaw = localStorage.getItem('tuna-camp-save-v1');
      const busy = summary(JSON.parse(busyRaw));
      GT.update(1.2, 0);
      GT.update(1.1, 0);
      const busyLive = summary(g.serialize());
      R.dropFish();
      R.state = 'idle';
      R.left = 0;
      catchTuna(goldBait);
      const haul = GT.state;
      const tier = GT.tier;
      const saved = g.save();
      const d = JSON.parse(localStorage.getItem('tuna-camp-save-v1'));
      const key = tier.stat;
      const bounty = tier.bounty[6];
      return { first, second, early, overflow, start, cut, plain, live, busySaved, busyRaw, busy, busyLive, haul, saved, gold: summary(d), key, tierCount: g.stats[key], tierSaved: d.stats[key], bounty, lure: tier.lure };
    }, { warn: ECON.giant.warn, cap: 1200, goldBait: ECON.ladder.giant[1].bait });
    const overflow = Array.from({ length: ECON.giant.steaks }, (_, i) =>
      Math.round(ECON.steakPrice * ECON.party.heapOverflow * (i % ECON.giant.goldEvery === 0 ? ECON.goldMult : 1))).reduce((n, v) => n + v, 0);
    check('Z6 대왕 참치: 파티 문부터 꽉 찬 더미의 초과분은 돈다발로 팔고, 문 전에는 밀린 몫으로 남긴다',
      before.first.length === 3 && [before.first, before.second].every((rows) => rows.every((n) => n === 1199)) &&
      before.early.reduce((n, x) => n + x - 1199, 0) === ECON.giant.steaks && before.overflow.join() === [overflow, overflow, 0].join(),
      JSON.stringify({ first: before.first, second: before.second, early: before.early, overflow: before.overflow }));
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    check('Z6 통구이: 일반 대왕 참치는 해체 도중 저장해도 실제처럼 통구이만 남는다',
      before.cut === 'cut' && same(before.plain, before.live) && before.plain.roast.state === 'roast' && before.plain.roast.gold === 0 &&
      before.plain.roast.left === ECON.fest.roast.plates && before.plain.roast.shelf.join() === '1,0' &&
      before.plain.steaks === before.start.steaks && same(before.plain.stats, before.start.stats.map((v, i) => v + (i === 0 ? 1 : 0))), JSON.stringify(before.plain));
    check('Z6 통구이: 황금 대왕 참치를 끌어올릴 때 저장하면 통구이·대왕 참치 통계·현상금과 미끼가 들어간다',
      before.haul === 'haul' && before.saved && before.gold.roast.state === 'roast' && before.gold.roast.gold === 1 && before.gold.roast.left === ECON.fest.roast.plates &&
      before.gold.roast.shelf.join() === '1,0' && before.gold.steaks === before.busyLive.steaks && before.gold.cash - before.busyLive.cash === before.bounty &&
      before.gold.money === before.busyLive.money && before.gold.lure - before.busyLive.lure === before.lure && before.tierSaved === before.tierCount + 1 &&
      same(before.gold.stats, before.busyLive.stats.map((v, i) => v + (i === 0 ? 1 : i === 5 ? before.bounty : 0))), JSON.stringify(before.gold));

    const reopened = [];
    for (let i = 0; i < 2; i++) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { polling: 100 });
      reopened.push(await page.evaluate((key) => {
        const T = window.tunaDock;
        const g = T.game;
        const d = g.serialize();
        T.start();
        const saved = g.save();
        return {
          saved, state: g.giant.state, roast: d.mods.fest.roast, cash: (d.market.stageCash.pile || d.market.stageCash).reduce((sum, v) => sum + v, 0), money: d.money,
          bait: d.bait, lure: d.events.whaleLure, giants: d.stats.giants, tier: d.stats[key], revenue: d.stats.revenue,
        };
      }, before.key));
    }
    check('Z6 통구이: 두 번 다시 열어도 통구이와 미끼는 그대로, 현상금은 무대 돈다발에 한 번만 남는다',
      reopened.every((d) => d.saved && d.state === 'off' && same(d.roast, before.gold.roast) && d.cash === before.gold.cash &&
        d.money === Math.floor(before.gold.money) && d.bait === before.gold.bait && d.lure === before.gold.lure && d.giants === before.gold.stats[0] &&
        d.tier === before.tierSaved && d.revenue === before.gold.stats[5]), JSON.stringify(reopened));
    await page.evaluate((raw) => {
      window.tunaDock.game.opts.noSave = true;
      localStorage.setItem('tuna-camp-save-v1', raw);
    }, before.busyRaw);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { polling: 100 });
    const busyBack = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const d = g.serialize();
      return {
        state: g.giant.state, roast: d.mods.fest.roast, money: d.money, cash: d.market.stageCash.pile || d.market.stageCash,
        stats: ['giants', 'caught', 'gold', 'shows', 'showRevenue', 'revenue'].map((k) => d.stats[k]),
        steaks: [...d.heaps, ...d.backlog].reduce((sum, a) => sum + a.length, 0),
      };
    });
    check('Z6 통구이: 굽는 중에 잡은 일반 참치는 다시 열어도 기존 통구이와 해체 고기만 남는다',
      before.busySaved && same(before.busy, before.busyLive) && before.busy.steaks === before.live.steaks + ECON.giant.steaks &&
      busyBack.state === 'off' && same(busyBack.roast, before.busy.roast) && busyBack.steaks === before.busy.steaks &&
      busyBack.money === Math.floor(before.live.money) && busyBack.cash.reduce((sum, v) => sum + v, 0) === before.live.cash &&
      same(busyBack.stats, before.live.stats.map((v, i) => v + (i < 3 ? 1 : 0))), JSON.stringify({ busy: before.busy, busyLive: before.busyLive, busyBack }));
    check('Z6 통구이: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}
