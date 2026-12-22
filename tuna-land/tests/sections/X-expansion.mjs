// 개편: 1단계(꼬치 화로·덮밥 솥·화물 썰매·대왕 참치·추천 띠·마디 공개)와 2단계(부두 시장 → 박람회, 제자리 업그레이드)
import { UNLOCKS, STAGE2_IDS, STAGE_PADS, STEPS, LAST_STEP2, ECON } from '../../src/config.js';

export const title = 'X. 1단계 개편과 2단계 부두 시장';

// 2단계 해금(표의 차례대로). 규칙 5부터 줄기마다 늘어서(덮밥 일꾼·회전 초밥, 항구 등) 표에서 읽는다
const STAGE2 = [...STAGE2_IDS];
// 어떤 패드를 산 다음 마디에 뜨는 패드들(마디표에서 읽는다)
const nextOf = (id) => STEPS[UNLOCKS.find((u) => u.id === id).step];
// 3단계부터(박람회 뒤) 해금: 1단계 판을 만들 때 뺀다(4단계 해금도 함께)
const STAGE3 = UNLOCKS.filter((u) => u.step > LAST_STEP2).map((u) => u.id);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default async function ({ open, check }) {
  // ───── 1단계 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    // 마디 공개와 추천: 로봇팔 뒤 바닥에는 다음 마디 셋(주문 썰매·일꾼·썰매)만 뜨고, '추천' 띠와 안내 줄은 그중 주문 썰매
    const rec = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      g.tutorialDone();
      const first = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id);
      g.unlock('armA', false);
      g.refreshPads(false);
      g.simulate(0.5);
      const vis = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id);
      const tags = g.pads.filter((p) => g.padTag(p)).map((p) => `${p.def.id}:${g.padTag(p)}`);
      const st = g.treeState().filter((s) => s.rec).map((s) => s.id);
      return { first, vis, tags, st, goal: document.getElementById('goal-text').textContent, total: g.unlockTotal(), n: g.pads.length, step: g.stepNow() };
    });
    check('X: 튜토리얼 뒤 바닥에는 로봇팔 하나만, 로봇팔을 사면 다음 마디 셋(주문 썰매·일꾼·썰매)만 뜬다', rec.first.join() === 'armA' && rec.vis.sort().join() === 'orders,sled,worker1' && rec.step === 2, JSON.stringify(rec));
    check('X: 추천 띠는 바닥에 하나, 계획 화면 추천 칸과 같은 패드(주문 썰매)', rec.tags.length === 1 && rec.tags[0] === 'orders:추천' && rec.st.join() === 'orders', JSON.stringify(rec));
    check(`X: 축제 전 해금 칩의 전체는 1단계 패드 수 ${STAGE_PADS[1]}(2단계 ${STAGE_PADS[2]}개는 축제 뒤에, 3단계 ${STAGE_PADS[3]}개는 박람회 뒤에 더한다. 묶여 오는 해금은 세지 않는다)`, rec.total === STAGE_PADS[1], JSON.stringify(rec));
    // 꼬치 화로: 진열대의 스테이크가 그 자리에서 꼬치가 되고, 일꾼은 하던 대로 스테이크를 나른다
    const sk = await ev(() => {
      const g = window.tunaDock.game;
      const sh = g.tables[0].shop;
      for (let i = 0; i < 6; i++) sh.push(g.pools.steak(i === 0));
      g.unlock('worker1', false);
      const before = sh.stack.items.map((m) => m.userData.kind).join();
      g.unlock('skewerA', false);
      const after = sh.stack.items.map((m) => m.userData.kind);
      const helperOk = sh.accepts('steak') && sh.canAccept();
      const price = { steak: g.priceOf({ userData: { kind: 'steak', gold: false } }), skewer: g.priceOf({ userData: { kind: 'skewer', gold: false } }) };
      // 일꾼이 스테이크를 올리면 꼬치가 된다
      const m = g.pools.steak(false);
      g.scene.add(m);
      sh.push(m);
      return { before, after, last: sh.stack.items[sh.stack.count - 1].userData.kind, helperOk, price, q: sh.cfg.queue.start[0] };
    });
    check('X: 꼬치 화로를 사면 진열대의 스테이크가 꼬치가 되고, 올라오는 스테이크도 꼬치가 된다', sk.after.length === 6 && sk.after.every((k) => k === 'skewer') && sk.last === 'skewer' && sk.helperOk, JSON.stringify(sk));
    check('X: 꼬치 한 접시는 스테이크 값의 두 배, 손님 줄은 화로만큼 물러선다', sk.price.skewer === sk.price.steak * 2 && sk.q > 5.2, JSON.stringify(sk));
    // 덮밥 솥: 구이 한 판을 밥 위에 올려 덮밥 한 그릇(생 스테이크는 안 받는다). 서빙 일꾼은 솥 몫 구이를 그릴 출구에 남긴다
    const pot = await ev(() => {
      const g = window.tunaDock.game;
      for (const id of ['expand1', 'tableB', 'lineB', 'yard', 'cook', 'server', 'pot']) g.unlock(id, false);
      const K = g.kitchen;
      const P = K.pot;
      const sink = P.sink;
      const okGui = sink.accepts('gui') && sink.canAccept('gui');
      const okSteak = sink.accepts('steak');
      for (let i = 0; i < 2; i++) {
        const m = g.pools.gui(i === 0);
        g.scene.add(m);
        sink.push(m);
      }
      const j0 = P.out.count;
      g.simulate(9);
      const golds = P.out.items.map((m) => !!m.userData.gold);
      return { okGui, okSteak, made: P.out.count - j0, golds, potted: g.stats.potted, share: K.potShare(), price: g.dishPrice({ userData: { kind: 'jeon', gold: false } }), keep: K.server.source.keep() };
    });
    check('X: 덮밥 솥은 구이 한 판으로 덮밥 한 그릇을 낸다(황금 구이면 황금 덮밥, 생 스테이크는 안 받는다)', pot.okGui && !pot.okSteak && pot.made === 2 && pot.golds.filter(Boolean).length === 1, JSON.stringify(pot));
    check('X: 서빙 일꾼은 덮밥 솥 몫 구이(3판)를 그릴 출구에 남긴다', pot.share === 3 && pot.keep === 3, JSON.stringify(pot));
    // 화물 썰매: 대형 썰매와 같은 자리, 24개
    const sled = await ev(() => {
      const g = window.tunaDock.game;
      g.unlock('sled', false);
      g.unlock('sled2', false);
      const a = g.pads.find((p) => p.def.id === 'sled2');
      const b = g.pads.find((p) => p.def.id === 'sled3');
      g.unlock('sled3', false);
      return { same: a.x === b.x && a.z === b.z, cap: g.player.carry.capacity };
    });
    check('X: 화물 썰매는 대형 썰매 자리에 뜨는 마지막 썰매(24개)', sled.same && sled.cap === 24, JSON.stringify(sled));
    // 대왕 참치: 작살 발판에 서 있으면 세 번 맞혀 끌어올리고, 스테이크 24장이 모자란 더미들로 쏟아진다(조각마다 가장 덜 찬 더미,
    // 다 찼으면 밀린 몫). 지어진 더미를 다 합쳐 센다
    const gi = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const total = () => g.lines.reduce((a, l) => a + (l ? l.laser.heap.count + l.backlog.length : 0), 0);
      const h0 = total();
      g.giant.state = 'off';
      // 첫 대왕 참치는 첫 주문이 끝날 때까지 기다린다(giant.gated): 검사에서는 바로 오게 문을 연다
      g.giant.gated = false;
      g.giant.t = 0.01;
      g.simulate(5.6);
      const chip = g.giant.statusText();
      T.teleport(1.7, -6.85);
      g.simulate(9);
      return { chip, giants: g.stats.giants, got: total() - h0, state: g.giant.state, next: g.giant.t };
    });
    // 더미에서 일꾼이 그사이 집어 가니 받은 몫은 넉넉히 본다
    check('X: 대왕 참치가 오면 상태 딱지가 뜨고, 작살 발판에 서면 잡혀 스테이크 24장이 된다', /대왕 참치/.test(gi.chip || '') && gi.giants === 1 && gi.got >= 12 && gi.state === 'off' && gi.next > 60, JSON.stringify(gi));
    // 축제는 1단계 패드를 다 산 뒤에야 뜬다: 하나라도 남으면 안 뜨고, 마지막 하나를 사는 순간 혼자 뜬다
    const fest = await ev(() => {
      const g = window.tunaDock.game;
      const ids = g.pads.map((p) => p.def.id);
      const stage1 = ids.slice(0, ids.indexOf('festival'));
      for (const id of stage1) if (id !== 'premium') g.unlock(id, false);
      g.refreshPads(false);
      const before = { vis: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id), fest: g.pads.find((p) => p.def.id === 'festival').visible };
      // 마지막 하나는 사는 순간을 그리며 산다. 축제 조건(미식가·주문)을 이미 채운 판이면 알림 아랫줄이 '이제 축제를 열 수 있어요'이고,
      // 0.25초 뒤의 '축제 준비 완료!' 알림은 따로 뜨지 않는다(같은 말을 두 번 하지 않는다)
      g.stats.gourmets = 6;
      g.stats.orders = 3;
      const hl = g.ui.headless;
      g.ui.headless = false;
      g.ui.toastQueue.length = 0;
      g.ui.toastNow = null;
      g.unlock('premium', true);
      const marked = g.firsts.has('needs');
      const shown = () => {
        const t = document.getElementById('toast');
        return [[t.querySelector('b') ? t.querySelector('b').textContent : '', t.querySelector('span') ? t.querySelector('span').textContent : ''], ...g.ui.toastQueue.map((x) => [x[0], x[1]])];
      };
      const toasts = shown();
      g.simulate(0.6);
      const dup = shown().some((x) => x[0] === '축제 준비 완료!');
      g.ui.headless = hl;
      const name = g.pads.find((p) => p.def.id === 'premium').def.name;
      const toast = toasts.find((x) => x[0] === `${name} 완료!`) || null;
      const after = { vis: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id), sub: g.stepSub(), step: g.stepNow(), toast, marked, dup };
      return { before, after };
    });
    check('X: 축제 패드는 1단계 패드를 하나라도 남기면 안 뜨고, 마지막 하나를 사면 혼자 뜬다', !fest.before.fest && fest.before.vis.join() === 'premium' && fest.after.vis.join() === 'festival' && /이제 축제를 열 수 있어요/.test(fest.after.sub), JSON.stringify(fest));
    check('X: 마디를 다 사서 다음 마디가 뜨는 순간의 알림 아랫줄이 그 마디를 말하고, 조건을 이미 채웠으면 바로 열 수 있다고 한 번만 말한다', !!fest.after.toast && /1단계 설비를 다 지었어요 · 이제 축제를 열 수 있어요/.test(fest.after.toast[1]) && fest.after.marked && !fest.after.dup, JSON.stringify(fest.after));
    check('X: 1단계: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 옛 저장의 솥 입구: 규칙 2 이하는 구이(지금 솥에 그대로), 규칙 3은 생 스테이크(그릴 입구로) ─────
  // 상한이 지금보다 컸던 저장(규칙 2 이하 솥 입구 9, 규칙 3 그릴 입구 24 + 솥 입구의 생 스테이크 9)도 하나도 버리지 않는다:
  // 넘친 구이는 그릴 출구·창구로, 넘친 스테이크는 더미의 밀린 몫으로 간다(황금 포함)
  const POT_CASES = [
    { rules: 2, kitchen: { grillIn: [], grillOut: [], potIn: [0, 1, 0], potOut: [], counterGui: [0], counterJeon: [] } },
    { rules: 3, kitchen: { grillIn: [], grillOut: [], potIn: [0, 1, 0], potOut: [], counterGui: [0], counterJeon: [] } },
    { rules: 2, over: true, kitchen: { grillIn: [], grillOut: [], potIn: [0, 1, 0, 0, 1, 0, 0, 0, 1], potOut: [], counterGui: [0], counterJeon: [] } },
    { rules: 3, over: true, kitchen: { grillIn: Array.from({ length: 24 }, (_, i) => (i % 6 === 0 ? 1 : 0)), grillOut: [], potIn: [1, 0, 0, 0, 1, 0, 0, 0, 0], potOut: [], counterGui: [], counterJeon: [] } },
  ];
  for (const pc of POT_CASES) {
    const { rules } = pc;
    const { ctx, page, errors } = await open('?nofx&fixed');
    await page.evaluate((pc) => {
      const d = {
        v: 3,
        rules: pc.rules,
        money: 500,
        unlocked: ['armA', 'expand1', 'tableB', 'yard', 'cook', 'pot'],
        tut: 4,
        stats: { time: 400 },
        kitchen: pc.kitchen,
        run: { id: 'a1b2c3d4e5f6a7b8', taint: false, sent: false, legacy: false },
      };
      localStorage.setItem('tuna-camp-save-v1', JSON.stringify(d));
    }, pc);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
    const k = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const K = g.kitchen;
      const F = (st) => st.items.map((m) => (m.userData.gold ? 1 : 0));
      return {
        potIn: K.pot.in.count,
        kinds: K.pot.in.items.map((m) => m.userData.kind),
        grillIn: K.grill.in.count,
        gui: K.counter.stacks.gui.count,
        guiAll: [...F(K.pot.in), ...F(K.pot.pan), ...F(K.grill.out), ...F(K.counter.stacks.gui)],
        steakAll: [...F(K.grill.in), ...F(K.grill.grate), ...g.lines.flatMap((l) => [...F(l.laser.heap), ...l.backlog])],
        legacy: g.run.legacy,
      };
    });
    const sum = (a) => a.reduce((x, y) => x + y, 0);
    // 규칙 6: 솥 받침이 6판 → ECON.pot.inCap(8)판. 받침에 다 못 넣는 몫만 그릴 출구·창구로
    if (pc.over && rules === 2) check(`X: 규칙 2 저장의 솥 입구 구이 9판(예전 상한)은 받침 ${ECON.pot.inCap}판에 넣고 남은 ${9 - ECON.pot.inCap}판은 그릴 출구·창구로 옮긴다(황금 포함 하나도 안 버린다)`, k.potIn === ECON.pot.inCap && k.guiAll.length === 10 && sum(k.guiAll) === 3, JSON.stringify(k));
    else if (pc.over) check('X: 규칙 3 저장의 그릴 입구 24장 + 솥 입구 생 스테이크 9장은 그릴 입구 24장과 더미의 밀린 몫 9장이 된다(황금 포함 하나도 안 버린다)', k.grillIn === 24 && k.potIn === 0 && k.steakAll.length === 33 && sum(k.steakAll) === 6, JSON.stringify({ ...k, guiAll: k.guiAll.length }));
    else if (rules === 2) check('X: 규칙 2 저장의 솥 입구 구이 3판은 덮밥 솥 받침에 그대로 들어간다(예전 판이라 기록 제외)', k.potIn === 3 && k.kinds.every((x) => x === 'gui') && k.gui === 1 && k.legacy === true, JSON.stringify(k));
    else check('X: 규칙 3 저장의 솥 입구 생 스테이크 3장은 그릴 입구로 옮긴다(솥은 비운다)', k.potIn === 0 && k.grillIn === 3 && k.legacy === true, JSON.stringify(k));
    check(`X: 예전 저장(규칙 ${rules}${pc.over ? ', 예전 상한' : ''}): 콘솔 에러 없음`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await page.evaluate(() => localStorage.clear());
    await ctx.close();
  }

  // ───── 주문 도중 저장: 다시 열면 같은 주문이 남은 시간·실은 짐째로 이어진다 ─────
  {
    const { ctx, page, errors } = await open('?nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const before = await ev(() => {
      localStorage.clear();
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      g.tutorialDone();
      g.unlock('armA', false);
      g.unlock('orders', false);
      const O = g.orders;
      O.t = 0.01;
      for (let i = 0; i < 40 && O.state !== 'waiting'; i++) g.simulate(0.5);
      // 스테이크 둘을 싣고 10초 흘린다
      for (let i = 0; i < 2; i++) {
        const m = g.pools.steak(i === 0);
        g.scene.add(m);
        O.load(m);
      }
      g.simulate(10);
      g.save();
      return { state: O.state, need: { ...O.need }, got: { ...O.got }, tLeft: O.tLeft, cash: g.tables[0].cash.total, rev: g.stats.orderRevenue };
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
    const after = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      const O = g.orders;
      const r = { state: O.state, need: { ...O.need }, got: { ...O.got }, tLeft: O.tLeft, bed: O.bed.count, gold: O.bed.items.filter((m) => m.userData.gold).length, cash: g.tables[0].cash.total, rev: g.stats.orderRevenue };
      T.start();
      g.simulate(1);
      r.stillWaiting = O.state === 'waiting' && O.tLeft < r.tLeft;
      return r;
    });
    check(
      'X: 주문 도중 저장하면 다시 열어도 같은 주문이 남은 시간·실은 짐째로 기다린다(새로 고침으로 주문을 넘길 수 없다)',
      before.state === 'waiting' && after.state === 'waiting' && same(after.need, before.need) && same(after.got, before.got) && after.bed === 2 && after.gold === 1 && after.tLeft <= before.tLeft && before.tLeft - after.tLeft < 0.5 && after.cash === before.cash && after.rev === before.rev && after.stillWaiting,
      JSON.stringify({ before, after }),
    );
    check('X: 주문 저장: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await page.evaluate(() => localStorage.clear());
    await ctx.close();
  }

  // ───── 2단계 ─────
  {
    const { ctx, page, errors } = await open('?nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    await ev(([STAGE2, STAGE3]) => {
      localStorage.clear();
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      g.tutorialDone();
      for (const p of g.pads) if (p.def.id !== 'festival' && !STAGE2.includes(p.def.id) && !STAGE3.includes(p.def.id)) g.unlock(p.def.id, false);
      g.stats.gourmets = 6;
      g.stats.orders = 3;
      g.unlock('festival', true);
      g.simulate(3);
    }, [STAGE2, STAGE3]);
    await page.waitForSelector('#finale:not([hidden])', { timeout: 60000 });
    const btn = await ev(() => document.getElementById('btn-continue').textContent);
    await page.click('#btn-continue');
    const s1 = await ev(() => {
      const g = window.tunaDock.game;
      g.simulate(1);
      return {
        vis: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id),
        landing: g.walkable(5.2, -6.7, 0.38) && g.walkable(4.0, -6.2, 0.38),
        crowd0: g.crowd.filter((c) => c.block === 0).length,
        moved: g.crowd.filter((c) => c.block === 4).length,
        wharf: g.crowd.filter((c) => c.block === 5).length,
        rec: g.recPad() && g.recPad().def.id,
        toast: g.firsts.has('stage2'),
        total: g.unlockTotal(),
        n: g.pads.length,
      };
    });
    check('X: 축제 뒤 완성 카드 단추가 2단계로 안내하고, 닫으면 2단계 알림이 뜬다', /2단계/.test(btn) && s1.toast, JSON.stringify({ btn, s1 }));
    check('X: 축제 뒤 북동쪽 문이 열려 부두 어귀에 부두 시장 패드 하나만 뜨고 추천된다', s1.vis.join() === 'market' && s1.landing && s1.rec === 'market' && s1.total === STAGE_PADS[1] + STAGE_PADS[2], JSON.stringify(s1));
    check('X: 부두 자리의 구경꾼은 시장 동쪽으로 옮기고, 부두 남쪽은 무대 전까지 비워 둔다(부두 패드 값표를 안 가린다)', s1.crowd0 === 0 && s1.moved > 20 && s1.wharf === 0, JSON.stringify(s1));
    const s2 = await ev(() => {
      const g = window.tunaDock.game;
      const hl = g.ui.headless;
      g.ui.headless = false;
      g.ui.toastQueue.length = 0;
      g.ui.toastNow = null;
      // 이 판은 1단계를 알림 없이 열어 와서 '살 것 3개가 생겼어요'(choice)를 아직 안 봤다: 본 것으로 치고 마디 알림을 본다
      g.firsts.add('choice');
      g.unlock('market', true);
      const tb = document.querySelector('#toast b');
      const ts = document.querySelector('#toast span');
      const mtoast = [tb ? tb.textContent : '', ts ? ts.textContent : ''];
      g.ui.headless = hl;
      g.simulate(2);
      const vis = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id);
      // 걸어서 가는 길: 본 캠프 → 문 → 부두 → 시장 동쪽 끝(봇 길찾기)
      const ap = g.autopilot;
      // 길찾기 지도만 짓는다(update는 조이스틱 입력을 남기니 바로 지운다)
      if (!ap.nav) ap.update(0);
      g.input.override = null;
      ap.nav.rebuild();
      const path = ap.nav.find(0.4, 0.1, 27.0, -6.5);
      return {
        vis,
        mtoast,
        walk: [g.walkable(9, -6.5, 0.38), g.walkable(20, -6, 0.38), g.walkable(26.9, -6.5, 0.38)],
        path: !!path && path.length > 3,
        spawn: g.tables[0].shop.cfg.spawn[0],
        early: !!g.kitchen.prep || !!g.kitchen.bowl,
      };
    });
    check('X: 시장을 사면 부두·시장을 걸을 수 있고 본 캠프에서 시장 끝까지 길이 난다', s2.walk.every(Boolean) && s2.path, JSON.stringify(s2));
    const afterMarket = nextOf('market');
    check(`X: 시장 뒤에는 다음 마디(${afterMarket.join('·')})만 뜨고, 초밥 바에 묶인 마당 일손 둘은 아직 없다`, s2.vis.sort().join() === [...afterMarket].sort().join() && !s2.early && s2.spawn >= 40, JSON.stringify(s2));
    check('X: 첫 안내가 있는 설비(부두 시장)로 마디를 끝내도 알림 아랫줄이 새로 뜬 설비 수를 함께 말한다', s2.mtoast[0] === '부두 시장 완료!' && s2.mtoast[1] === `부두를 따라 오른쪽으로 가요 · 새 설비 ${afterMarket.length}개`, JSON.stringify(s2.mtoast));
    // 초밥 바를 사는 순간 주방 보조와 덮밥 일꾼이 마당 곁에서 걸어 나온다
    const hands = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K = g.kitchen;
      const at = (h) => (h ? [h.root.position.x, h.root.position.z] : null);
      const pad = (id) => g.padById.get(id).def.pad;
      T.teleport(20, -6);
      g.unlock('sushi', true);
      const out = { prep: at(K.prep), bowl: at(K.bowl), prepPad: pad('prep'), bowlPad: pad('bowl'), shown: ['prep', 'bowl'].map((id) => g.padById.get(id).visible) };
      // 주방 보조: 2번 더미 스테이크를 그릴 입구로(플레이어는 그 자리에 없다). 더미를 미리 채우지 않는다: 레이저가 한 장씩
      // 놓는 족족 일꾼 2호도 집어 가니, 둘이 번갈아 받아야 둘 다 나른다(한쪽에 늘 먼저 주면
      // 다른 쪽이 0장이 된다)
      const w2 = g.helpers.find((h) => h.label === 'worker2') || null;
      const c0 = g.stats.cooked;
      let prepGot = 0;
      let w2Got = 0;
      let pPrev = K.prep.carry.count;
      let wPrev = w2 ? w2.carry.count : 0;
      // 2번 더미 탑 자리(x -3.5~-0.5, z 6.3~8.3): 보조는 처음 걸어 나올 때도 이 안을 지나지 않는다
      let crossedHeap = false;
      for (let i = 0; i < 160; i++) {
        g.simulate(0.25);
        const pp = K.prep.root.position;
        if (pp.x > -3.5 && pp.x < -0.5 && pp.z > 6.3 && pp.z < 8.3) crossedHeap = true;
        const p = K.prep.carry.count;
        const w = w2 ? w2.carry.count : 0;
        if (p > pPrev) prepGot += p - pPrev;
        if (w > wPrev) w2Got += w - wPrev;
        pPrev = p;
        wPrev = w;
      }
      const ps = K.prep.source.stand;
      const ws = w2 ? w2.source.stand : [99, 99];
      return { ...out, crossedHeap, standGap: Math.hypot(ps[0] - ws[0], ps[1] - ws[1]), prepGot, w2Got, w2: !!w2, cooked: g.stats.cooked - c0 };
    });
    check('X: 초밥 바를 사면 주방 보조·덮밥 일꾼이 패드 없이 마당 곁(제 자리)에서 같이 나온다', same(hands.prep, hands.prepPad) && same(hands.bowl, hands.bowlPad) && !hands.shown.some(Boolean), JSON.stringify(hands));
    check('X: 주방 보조: 일꾼이 2번 더미의 스테이크를 그릴에 넣어 플레이어 없이도 구이가 나온다', hands.cooked >= 4, JSON.stringify(hands));
    check('X: 주방 보조와 일꾼 2호가 2번 더미를 번갈아 받는다(40초 동안 둘 다 8장 넘게 나른다)', hands.w2 && hands.prepGot >= 8 && hands.w2Got >= 8, JSON.stringify(hands));
    check('X: 주방 보조는 2번 더미 탑을 가로지르지 않고(마당 북쪽 길로 돈다), 일꾼 2호와 다른 자리에 선다', !hands.crossedHeap && hands.standGap >= 0.5, JSON.stringify(hands));
    const s3 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const M = g.market;
      // 장인 전: 재료를 놓고 도마 발판에 서야 썬다
      for (let i = 0; i < 4; i++) M.sushi.sink.push(g.pools.steak(false));
      T.teleport(10, -6.6);
      g.simulate(3);
      const idle = M.sushi.made;
      T.teleport(27.2, -4.85);
      g.simulate(5);
      const self = M.sushi.made;
      for (const id of ['stage', 'lineC']) g.unlock(id, false);
      const skewer = () => g.priceOf({ userData: { kind: 'skewer', gold: false } });
      const speeds = () => g.arms.map((a) => a.speed);
      // 초밥 장인에는 양념 꼬치가, 강철 작살에는 쌍집게 로봇팔이 묶여 온다: 사기 앞뒤의 꼬치 값과 로봇팔 빠르기
      const up = { sk0: skewer(), speed0: speeds() };
      g.unlock('chef', true);
      up.sk1 = skewer();
      up.speedMid = speeds();
      g.unlock('harpoon2', true);
      up.speed1 = speeds();
      up.troughs = g.tables.map((t) => !!(t.trough && t.trough.sauced && t.trough.sauce.visible));
      up.twin = g.arms.every((a) => a.twin);
      // 시장 마디의 마지막 설비(관광 썰매): 사는 순간 항구 패드가 뜬다
      // (박람회는 항구 마디 뒤. 항구 쪽은 맨 아래 '2단계 항구' 구역이 따로 본다)
      const hl = g.ui.headless;
      g.ui.headless = false;
      g.ui.toastQueue.length = 0;
      g.ui.toastNow = null;
      g.unlock('tour', true);
      const text = (q) => (document.querySelector(q) ? document.querySelector(q).textContent : '');
      up.tourToast = [text('#toast b'), text('#toast span')];
      g.ui.headless = hl;
      g.refreshPads(false);
      up.vis = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id);
      for (let i = 0; i < 12; i++) M.sushi.sink.push(g.pools.steak(i % 4 === 0));
      T.teleport(20, -6);
      g.simulate(40);
      const wharf = g.crowd.filter((c) => c.block === 5);
      return {
        up,
        idle,
        self,
        made: M.sushi.made,
        sold: g.stats.sushi,
        cash: M.sushi.cash.total,
        lines: g.lines.length,
        w3: !!M.worker3,
        chef: M.sushi.chefHired,
        price: g.dishPrice({ userData: { kind: 'sushi', gold: false } }),
        wharf: wharf.length,
        wharfX: Math.max(...wharf.map((c) => c.a.root.position.x)),
      };
    });
    check('X: 해체쇼 무대를 지으면 부두 남쪽에 구경꾼 일곱이 모인다(강철 작살 패드 앞은 비운다)', s3.wharf === 7 && s3.wharfX < 9.2, JSON.stringify(s3));
    check('X: 초밥 바: 장인 전에는 도마 발판에 서 있을 때만 썬다', s3.idle === 0 && s3.self >= 3, JSON.stringify(s3));
    check('X: 장인·일꾼 3호·3번 손질대가 서고, 초밥 손님이 사 가 돈이 초밥 바 돈다발에 쌓인다', s3.chef && s3.w3 && s3.lines === 3 && s3.sold > 0 && s3.cash > 0 && s3.price >= 50, JSON.stringify(s3));
    // 제자리 업그레이드: 1단계 설비가 그 자리에서 올라간다(양념 꼬치·쌍집게 로봇팔)
    const { up } = s3;
    check('X: 양념 꼬치(초밥 장인과 같이 온다): 두 판매대 화로에 양념 단지가 서고 꼬치 값이 1.5배', up.sk1 === up.sk0 * 1.5 && up.troughs.every(Boolean) && up.troughs.length === 2, JSON.stringify(up));
    check('X: 쌍집게 로봇팔(강철 작살과 같이 온다): 로봇팔 셋이 모두 1.5배 빨라진다', up.twin && up.speed1.length === 3 && same(up.speed0, up.speedMid) && up.speed1.every((s, i) => Math.abs(s - up.speed0[i] * 1.5) < 1e-9), JSON.stringify(up));
    check('X: 시장 마디 마지막 설비(관광 썰매)를 사는 순간 알림 아랫줄이 새 설비(항구) 하나가 생겼다고 말한다', up.tourToast[0] === '관광 썰매 완료!' && up.tourToast[1] === '관광 썰매가 곧 와요 · 새 설비 1개' && up.vis.join() === 'harbor', JSON.stringify(up));
    const s4 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.giant.state = 'off';
      // 첫 대왕 참치는 첫 주문이 끝날 때까지 기다린다(giant.gated): 검사에서는 바로 오게 문을 연다
      g.giant.gated = false;
      g.giant.t = 0.01;
      g.simulate(5.6);
      T.teleport(1.7, -6.85);
      g.simulate(8);
      return { shows: g.stats.shows, cash: g.market.stage.cash.total, land: [g.giant.land.x, g.giant.land.z], next: g.giant.t };
    });
    check('X: 해체쇼 무대: 강철 작살 두 방이면 대왕 참치가 무대로 끌려가 팁이 부두 돈다발에 쌓인다(다음은 더 일찍 온다)', s4.shows === 1 && s4.cash >= 1500 && s4.land[1] < -9 && s4.next <= 141, JSON.stringify(s4));
    const s5 = await ev(() => {
      const g = window.tunaDock.game;
      const tour = g.market.tour;
      tour.state = 'off';
      tour.rushing = false;
      tour.sled.visible = false;
      tour.t = 0.01;
      g.simulate(4);
      const st = { state: tour.state, chip: tour.statusText(), spawn: g.market.sushi.shop.cfg.spawn[0] };
      g.simulate(26);
      st.tourists = g.stats.tourists;
      // 러시 길이(ECON.tour.dur, 40초)가 다 지나도록 넉넉히
      g.simulate(22);
      st.after = tour.state;
      st.spawnAfter = g.market.sushi.shop.cfg.spawn[0];
      return st;
    });
    check('X: 관광 썰매가 서면 러시가 시작되고(관광객은 썰매에서 내린다) 관광객이 초밥을 산다', s5.state === 'rush' && /몰려와요/.test(s5.chip || '') && s5.spawn < 40 && s5.tourists > 0 && s5.spawnAfter >= 40, JSON.stringify(s5));
    const s6 = await ev((STEP_EXPO) => {
      const g = window.tunaDock.game;
      // 항구 마디를 다 사야 박람회가 뜬다(3단계 해금은 박람회 뒤라 사지 않는다)
      g.unlock('harbor', false);
      g.unlock('ship', false);
      // 할 일이 따로 없는 설비(회전 초밥)로 마디를 끝내면 아랫줄은 다음 설비 수만 말한다
      const hl = g.ui.headless;
      g.ui.headless = false;
      g.ui.toastQueue.length = 0;
      g.ui.toastNow = null;
      g.unlock('belt', true);
      const text = (q) => (document.querySelector(q) ? document.querySelector(q).textContent : '');
      const beltToast = [text('#toast b'), text('#toast span')];
      g.ui.headless = hl;
      for (const p of g.pads) if (p.def.id !== 'expo' && p.def.step < STEP_EXPO && !g.unlocked.has(p.def.id)) g.unlock(p.def.id, false);
      g.refreshPads(false);
      const expo = g.pads.find((p) => p.def.id === 'expo');
      const vis = expo.visible;
      const locked = !g.padOpen(expo);
      g.stats.sushi = Math.max(g.stats.sushi, expo.def.needs.sushi);
      g.stats.shows = Math.max(g.stats.shows, expo.def.needs.shows);
      // 강화 단계(규칙 5): 통계가 아니라 강화 패드 단계의 합이다. 세 패드에 돌아가며 채운다
      for (let i = 0; g.mastery.total() < (expo.def.needs.mastery || 0); i++) {
        const mp = g.mastery.pads[i % g.mastery.pads.length];
        mp.setLevel(mp.level + 1);
      }
      g.stats.ships = Math.max(g.stats.ships, expo.def.needs.ships || 0);
      g.simulate(1);
      const open = g.padOpen(expo);
      g.addMoney(expo.def.cost);
      g.unlock('expo', true);
      return { vis, locked, open, toast: g.firsts.has('needs-expo'), beltToast };
    }, LAST_STEP2);
    check('X: 할 일이 따로 없는 설비(회전 초밥)로 마디를 끝내면 알림 아랫줄이 다음 설비(크레인) 하나가 생겼다고 말한다', s6.beltToast[0] === '회전 초밥 완료!' && s6.beltToast[1] === '다음 설비 1개 · 화살표를 따라가요', JSON.stringify(s6.beltToast));
    await page.waitForSelector('#finale2:not([hidden])', { timeout: 60000 });
    const card = await ev(() => {
      const el = document.getElementById('finale2');
      const q = (k) => el.querySelector(`[data-k="${k}"]`).textContent;
      return { time2: q('time2'), sushi: q('sushi'), paused: window.tunaDock.game.paused, best: localStorage.getItem('tuna-camp-best-v5') };
    });
    // 순간 이동을 쓴 판(디버그 손잡이)이라 최고 기록(박람회까지의 시간)은 남기지 않는다
    check('X: 박람회는 2단계 패드를 다 산 뒤 뜨고, 조건(초밥·해체쇼)을 채워야 열리고, 열면 2단계 완성 카드가 뜬다', s6.vis && s6.locked && s6.open && s6.toast && card.paused && card.time2 !== '-' && /접시/.test(card.sushi) && card.best === null, JSON.stringify({ s6, card }));
    await page.click('#btn-continue2');
    // 저장 → 다시 열기: 시장·초밥 바·장인·박람회·제자리 업그레이드가 그대로, 본 카드는 다시 안 뜬다
    const saved = await ev(() => {
      const g = window.tunaDock.game;
      g.simulate(0.5);
      g.save();
      return { n: g.unlocked.size, sushi: g.stats.sushi };
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
    const back = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.simulate(2);
      return {
        n: g.unlocked.size,
        market: !!g.market && !!g.market.sushi && g.market.sushi.chefHired && !!g.market.stage && !!g.market.tour && !!g.market.worker3,
        lines: g.lines.length,
        expo: !!g.expoDone,
        card: !document.getElementById('finale2').hidden,
        walk: g.walkable(20, -6, 0.38),
        sushi: g.stats.sushi,
        rank: g.stageResult(2).time,
        fest: g.stats.festTime,
        expoT: g.stats.expoTime,
        clock: document.getElementById('run-clock').textContent,
        upgrades: { prep: !!g.kitchen.prep, twin: g.arms.length === 3 && g.arms.every((a) => a.twin), sauce: g.tables.every((t) => t.trough && t.trough.sauced) },
        vis: g.pads.filter((p) => p.visible && !p.done).length,
      };
    });
    check('X: 2단계 저장을 다시 열면 시장 설비·제자리 업그레이드가 그대로 서고 박람회 카드는 다시 안 뜬다', back.n === saved.n && back.market && back.lines === 3 && back.expo && !back.card && back.walk && back.sushi === saved.sushi && back.upgrades.prep && back.upgrades.twin && back.upgrades.sauce && back.vis === 1, JSON.stringify({ back, saved }));
    // 기록 시간은 처음부터 박람회(2단계 끝)까지의 전체 시간이고, 시계도 그 시간에서 멈춰 있다
    const clockOf = (sec) => {
      const t = Math.floor(sec);
      const h = Math.floor(t / 3600);
      const m = Math.floor((t % 3600) / 60);
      const s = String(t % 60).padStart(2, '0');
      return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
    };
    check('X: 기록 시간은 박람회까지의 전체 시간이고(축제 시간보다 길다), 다시 열어도 시계는 그 시간에서 멈춰 있다', back.rank === back.expoT && Number.isFinite(back.rank) && back.rank > back.fest && back.clock === clockOf(back.expoT), JSON.stringify(back));
    check('X: 2단계: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await page.evaluate(() => localStorage.clear());
    await ctx.close();
  }

  // ───── 2단계 항구(두 번째 지도 확장): 포장대 → 상자 → 수출선, 크레인·포장 일꾼, 저장 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const h1 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      const ids = g.pads.map((p) => p.def.id);
      for (const id of ids.slice(0, ids.indexOf('harbor'))) g.unlock(id, false);
      g.refreshPads(false);
      const lone = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id);
      g.unlock('harbor', false);
      g.refreshPads(false);
      const next = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id).sort();
      // 부두 위(가운데·서북쪽)는 걷고, 부두 북쪽 끝 너머(바다)는 못 걷는다
      return { lone, next, packer: !!g.harbor.packer, walk: [g.walkable(25, -10, 0.38), g.walkable(21, -11.5, 0.38), g.walkable(25, -12.5, 0.38)], zb: g.view.bounds.zHarbor };
    });
    check('X 항구: 시장 마디 뒤 항구 패드가 혼자 뜨고, 사면 부두를 걸을 수 있고 포장대가 같이 서며 다음 마디(수출선·회전 초밥)가 뜬다', h1.lone.join() === 'harbor' && h1.packer && h1.next.join() === [...nextOf('harbor')].sort().join() && h1.walk[0] && h1.walk[1] && !h1.walk[2] && h1.zb < -10, JSON.stringify(h1));
    const h2 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.unlock('ship', false);
      const H = g.harbor;
      const P = H.packer;
      // 쟁반에 12장(나중에 넣은 셋이 황금): 쟁반은 맨 위(나중에 넣은 것)부터 꺼내 2.5초마다 한 상자. 첫 상자는 황금 셋이 든 황금 상자
      for (let i = 0; i < 12; i++) {
        const m = g.pools.steak(i >= 9);
        g.scene.add(m);
        P.sink.push(m);
      }
      T.teleport(15, -6);
      g.simulate(6);
      const shelf = P.out.items.map((m) => (m.userData.gold ? 'G' : 'c')).join('');
      // 수출선이 대면 칩·알림, 싣는 칸에서 상자가 날아간다(처음은 6개)
      const S = H.ship;
      S.state = 'off';
      S.t = 0.01;
      g.simulate(8.5);
      const moored = S.state === 'moored';
      const want = S.want;
      const chip = S.statusText();
      for (let i = 0; i < 6; i++) P.out.add(g.pools.crate(false), { instant: true });
      T.teleport(...P.source.stand);
      g.simulate(1.5);
      const held = g.player.carry.count;
      T.teleport(...[26.0, -11.4]);
      const c0 = H.cash.total;
      g.simulate(3);
      return { shelf, moored, want, chip, held, ships: g.stats.ships, crates: g.stats.crates, cash: H.cash.total - c0, state: S.state, first: g.firsts.has('ship1') };
    });
    check('X 항구: 포장대가 6장씩 상자 하나로 싼다(셋 이상 황금이면 황금 상자)', h2.shelf === 'Gc', JSON.stringify(h2));
    check('X 항구: 수출선이 대면 상자 6개를 사고, 싣는 칸에서 가득 실으면 돈이 부두 돈다발에 쌓이고 떠난다', h2.moored && h2.want === 6 && /수출선/.test(h2.chip || '') && h2.held >= 6 && h2.ships === 1 && h2.crates === 6 && h2.cash >= 6 * 1800 * 1.5 && h2.state === 'leave' && h2.first, JSON.stringify(h2));
    const h3 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.unlock('crane', false);
      const H = g.harbor;
      const P = H.packer;
      const S = H.ship;
      // 크레인: 대 있는 배에 선반 상자를 ECON.crane.cycle초에 하나씩(사람은 멀리)
      while (P.out.count < 8) P.out.add(g.pools.crate(false), { instant: true });
      S.bed.clear((m) => g.pools.release(m));
      S.state = 'moored';
      S.want = 8;
      S.tLeft = 60;
      S.root.visible = true;
      T.teleport(15, -6);
      g.simulate(14);
      const craned = g.stats.ships;
      // 포장 일꾼과 일꾼 3호가 3번 더미를 번갈아 받는다(30초 동안 둘 다 나른다)
      const w3 = g.market.worker3;
      let ph = 0;
      let w = 0;
      let pp = H.packhand.carry.count;
      let wp = w3.carry.count;
      for (let i = 0; i < 120; i++) {
        g.simulate(0.25);
        if (H.packhand.carry.count > pp) ph += H.packhand.carry.count - pp;
        if (w3.carry.count > wp) w += w3.carry.count - wp;
        pp = H.packhand.carry.count;
        wp = w3.carry.count;
      }
      return { craned, ph, w, packed: g.stats.packed };
    });
    check('X 항구: 항구 크레인이 선반 상자를 대 있는 배에 실어 가득 채운다', h3.craned === 2, JSON.stringify(h3));
    check('X 항구: 포장 일꾼과 일꾼 3호가 3번 더미를 번갈아 받는다(30초 동안 둘 다 6장 넘게)', h3.ph >= 6 && h3.w >= 6, JSON.stringify(h3));
    // 저장: 대 있던 배(실은 상자·남은 시간), 쟁반·선반, 손에 든 상자, 해체 중이던 대왕 참치의 해체쇼
    const saved = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const H = g.harbor;
      const S = H.ship;
      S.bed.clear((m) => g.pools.release(m));
      S.state = 'moored';
      S.want = 10;
      S.tLeft = 40;
      for (let i = 0; i < 3; i++) S.bed.add(g.pools.crate(i === 0), { instant: true });
      if (!g.unlocked.has('stage')) g.unlock('stage', false);
      g.giant.state = 'cut';
      const before = { shows: g.stats.shows, aboard: S.bed.count, tray: H.packer.in.count, shelf: H.packer.out.count };
      const d = g.serialize();
      g.giant.state = 'off';
      return { before, d: JSON.stringify(d) };
    });
    const back = await ev((raw) => {
      const d = JSON.parse(raw);
      return { shows: d.stats.shows, giantIn: d.events.giantIn, ship: d.harbor.ship, tray: d.harbor.tray.length, shelf: d.harbor.shelf.length, stageCash: d.market.stageCash.reduce((a, b) => a + b, 0) };
    }, saved.d);
    check('X 항구: 저장은 대 있던 배를 실은 상자·남은 시간째로 적는다', back.ship.open && back.ship.open.aboard.length === saved.before.aboard && back.ship.open.want === 10 && back.ship.open.tLeft > 30, JSON.stringify(back.ship));
    check('X 대왕 참치: 해체 중 저장해도 해체쇼(해체쇼 수·팁)가 한 번 들어가고, 다음 출몰은 보통 간격의 짧은 끝', back.shows === saved.before.shows + 1 && back.stageCash >= 1500 && back.giantIn >= 95, JSON.stringify(back));
    const pw = await ev(() => {
      const g = window.tunaDock.game;
      g.prepWaived = true;
      const expo = g.pads.find((p) => p.def.id === 'expo');
      const s = g.stats.sushi;
      g.stats.sushi = 0;
      const open = g.padOpen(expo);
      g.stats.sushi = s;
      g.prepWaived = false;
      return { open };
    });
    check('X 항구: 예전 저장의 축제 면제는 박람회 조건을 건너뛰지 않는다', pw.open === false, JSON.stringify(pw));
    check('X 항구: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}
