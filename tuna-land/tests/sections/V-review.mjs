// 깨지기 쉬운 자리(뒤에 선 미식가·저장 접기·주문 도중 저장·?bot 저장·소리를 끈 판)가 그대로인지 본다
export const title = 'V. 리뷰에서 고친 결함';

const KITCHEN = ['armA', 'sled', 'worker1', 'netA', 'laserA', 'boots', 'expand1', 'tableB', 'lineB', 'armB', 'worker2', 'flags', 'orders', 'netB', 'yard', 'cook', 'pot'];

export default async function ({ open, check }) {
  // ── 한 판: 뒤에 선 미식가, 저장 접기, 주문 도중 저장의 매출
  const { ctx, page, errors } = await open('?nosave&nofx&fixed');
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const q = await ev((ids) => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    g.tut = 4;
    for (const id of ids) g.unlock(id, false);
    const sh = g.kitchen.counter.shop;
    // 구이 손님 셋을 앞(0~2)에, 미식가 하나를 4번째 자리에 세운다. 구이는 없다(그릴에 고기를 넣는 사람이 없다)
    const R = Math.random;
    try {
      Math.random = () => 0.99;
      for (let k = 0; k < 3; k++) sh.spawn();
      Math.random = () => 0.01;
      sh.spawn();
    } finally {
      Math.random = R;
    }
    sh.spawnT = 1e9;
    // 넷 다 자리에 설 때까지: 뒷자리일수록 걸어올 길이 짧아 4번째가 먼저 선다
    for (let k = 0; k < 60 && !(sh.queue.length >= 4 && sh.queue.slice(0, 4).every((c) => c.ready)); k++) g.simulate(0.5);
    return sh.queue.map((c) => ({ gourmet: c.gourmet, ready: c.ready, wait: +c.waitT.toFixed(1) }));
  }, KITCHEN);
  const setup = q.length >= 4 && q.slice(0, 3).every((c) => !c.gourmet && c.ready) && q[3].gourmet && q[3].ready;
  check('V: 줄 4번째 자리에 미식가가 섰다(앞의 셋은 구이를 못 산 손님)', setup, JSON.stringify(q));
  const served = await ev(() => {
    const g = window.tunaDock.game;
    const K = g.kitchen;
    const before = g.stats.gourmets;
    for (let k = 0; k < 2; k++) {
      const m = g.pools.item('jeon', false);
      g.scene.add(m);
      K.counter.stacks.jeon.add(m, { instant: true });
    }
    g.simulate(3);
    return { gourmets: g.stats.gourmets - before, jeon: K.counter.stacks.jeon.count, missed: g.stats.gourmetsMissed };
  });
  check('V: 줄 뒤쪽의 미식가도 진열대의 덮밥을 사 간다(앞의 구이 손님에 막혀 그냥 떠나지 않는다)', setup && served.gourmets === 1 && served.jeon === 1, JSON.stringify(served));

  // 후반에 흔한 상태: 창구 구이 24/24, 그릴 출구 16/16, 솥 입구 생 스테이크 9/9에 솥 안 3(그중 황금 하나).
  // 저장·불러오기로 구이가 줄면 안 된다(덮밥 솥은 구이를 받는다. 솥 받침·솥 안의 구이도 센다)
  const fold = await ev(() => {
    const g = window.tunaDock.game;
    const K = g.kitchen;
    const put = (st, n, kind, gold = () => false) => {
      for (let k = 0; st.count < n; k++) {
        const m = g.pools.item(kind, gold(k));
        g.scene.add(m);
        st.add(m, { instant: true });
      }
    };
    put(K.counter.stacks.gui, K.counter.stacks.gui.capacity, 'gui');
    put(K.grill.out, K.grill.out.capacity, 'gui', (k) => k === 5);
    put(K.pot.in, K.pot.in.capacity, 'gui', (k) => k === 1);
    put(K.pot.pan, K.pot.pan.capacity, 'gui', (k) => k === 0);
    const tally = { gui: [0, 0], steak: [0, 0] };
    const count = (items) => items.forEach((m) => {
      const t = tally[m.userData.kind];
      if (!t) return;
      t[0]++;
      if (m.userData.gold) t[1]++;
    });
    // 솥 안(짓는 중) 몫은 저장 때 솥 받침으로 접히고, 받침 상한을 넘는 구이는 그릴 출구·창구로 간다: 구이는 네 곳을 다 센다
    for (const st of [K.counter.stacks.gui, K.grill.out, K.pot.in, K.pot.pan, K.grill.in, K.grill.grate]) count(st.items);
    K.counter.shop.queue.forEach((c) => count(c.basket.items));
    const save = JSON.parse(JSON.stringify(g.serialize()));
    const k = save.kitchen;
    const sum = (lists) => ({ n: lists.reduce((a, l) => a + l.length, 0), gold: lists.reduce((a, l) => a + l.filter(Boolean).length, 0) });
    return { save, camp: { n: tally.gui[0], gold: tally.gui[1], steak: tally.steak[0], steakGold: tally.steak[1] }, saved: sum([k.grillOut, k.counterGui, k.potIn]), savedSteak: sum([k.grillIn]) };
  });
  check(
    'V: 창구·그릴 출구·덮밥 솥이 다 찬 채 저장해도 구이가 하나도 줄지 않는다(황금 포함, 솥 받침·솥 안 몫 포함)',
    fold.saved.n === fold.camp.n && fold.saved.gold === fold.camp.gold && fold.savedSteak.n === fold.camp.steak && fold.savedSteak.gold === fold.camp.steakGold,
    `구이 ${fold.camp.n}(황금 ${fold.camp.gold}) → ${fold.saved.n}(황금 ${fold.saved.gold}), 그릴 스테이크 ${fold.camp.steak}(황금 ${fold.camp.steakGold}) → ${fold.savedSteak.n}(황금 ${fold.savedSteak.gold})`,
  );

  // 주문 도중 저장: 실은 몫은 돈(1번 돈 자리)이 되고 매출에도 들어간다. 지금 판의 stats는 그대로다
  const ord = await ev(() => {
    const g = window.tunaDock.game;
    const o = g.orders;
    const orig = o.serialize;
    o.serialize = () => ({ ...orig.call(o), bill: 450 });
    try {
      const live = { revenue: g.stats.revenue, orderRevenue: g.stats.orderRevenue };
      const s = g.serialize();
      return { live, saved: { revenue: s.stats.revenue, orderRevenue: s.stats.orderRevenue }, cash: s.cash[0].includes(450), after: { revenue: g.stats.revenue, orderRevenue: g.stats.orderRevenue } };
    } finally {
      o.serialize = orig;
    }
  });
  check(
    'V: 주문 도중 저장하면 돈으로 바꾼 몫이 저장된 매출·주문 매출에 들어간다(지금 판의 stats는 안 바뀐다)',
    ord.cash && ord.saved.revenue === ord.live.revenue + 450 && ord.saved.orderRevenue === ord.live.orderRevenue + 450 && ord.after.revenue === ord.live.revenue && ord.after.orderRevenue === ord.live.orderRevenue,
    JSON.stringify(ord),
  );
  check('V: 콘솔 에러 없음(한 판)', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ── 불러온 판: 저장에 적힌 구이가 그대로 다시 선다
  const second = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(fold.save)} } } };`);
  await second.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
  const back = await second.page.evaluate(() => {
    const K = window.tunaDock.game.kitchen;
    const items = [K.counter.stacks.gui, K.grill.out, K.pot.in, K.pot.pan, K.grill.in, K.grill.grate].flatMap((st) => st.items);
    const gui = items.filter((m) => m.userData.kind === 'gui');
    const steak = items.filter((m) => m.userData.kind === 'steak');
    return { n: gui.length, gold: gui.filter((m) => m.userData.gold).length, steak: steak.length, steakGold: steak.filter((m) => m.userData.gold).length };
  });
  check(
    'V: 불러온 판에도 그 구이가 다 있다(황금 포함)',
    back.n === fold.camp.n && back.gold === fold.camp.gold && back.steak === fold.camp.steak && back.steakGold === fold.camp.steakGold,
    `구이 ${back.n}(황금 ${back.gold}) / ${fold.camp.n}(황금 ${fold.camp.gold}), 그릴 스테이크 ${back.steak}(황금 ${back.steakGold}) / ${fold.camp.steak}(황금 ${fold.camp.steakGold})`,
  );
  check('V: 콘솔 에러 없음(불러온 판)', second.errors.length === 0, second.errors.slice(0, 3).join(' | '));
  await second.ctx.close();

  // ── ?bot은 진짜 저장을 불러오지도 덮어쓰지도 않는다. ?dpr에 엉뚱한 값을 줘도 그림 배율은 양수다
  const KEY = 'tuna-camp-save-v1';
  const real = { v: 3, money: 777, unlocked: ['armA'], tut: 4, stats: { time: 300 }, run: { id: 'r0-real-run', taint: false } };
  const third = await open('?bot&nofx&fixed&dpr=-1', `try { localStorage.setItem(${JSON.stringify(KEY)}, ${JSON.stringify(JSON.stringify(real))}); } catch {}`);
  await third.page.waitForFunction(() => window.tunaDock.game.started, null, { timeout: 120000 });
  // 자동 저장(5초)이 한 번은 돌 만큼 기다린다
  await third.page.waitForTimeout(6500);
  const bot = await third.page.evaluate((key) => {
    const g = window.tunaDock.game;
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(key));
    } catch {
      /* 무시 */
    }
    return { runId: g.run.id, time: g.stats.time, noSave: !!g.opts.noSave, stored, maxDpr: g.maxDpr, ratio: g.renderer.getPixelRatio() };
  }, KEY);
  const untouched = bot.stored && bot.stored.money === 777 && bot.stored.run && bot.stored.run.taint === false && bot.stored.stats && bot.stored.stats.time === 300;
  check('V: ?bot은 진짜 저장을 불러오지 않고(새 판), 그 저장에 봇 표시를 남기지 않는다', bot.noSave && bot.runId !== 'r0-real-run' && bot.time < 200 && untouched, JSON.stringify({ ...bot, stored: bot.stored && { money: bot.stored.money, run: bot.stored.run, time: bot.stored.stats && bot.stored.stats.time } }));
  check('V: ?dpr=-1이어도 그림 배율은 양수다', bot.maxDpr > 0 && bot.ratio > 0, `maxDpr ${bot.maxDpr}, ratio ${bot.ratio}`);
  check('V: 콘솔 에러 없음(?bot)', third.errors.length === 0, third.errors.slice(0, 3).join(' | '));
  await third.ctx.close();

  // ── 소리를 끈 채 다시 들어온 판: 오디오 엔진이 한 번도 안 깬다(ctx가 없다). 그 상태로 소리 함수를 불러도 게임이 서면 안 된다.
  // 엔진이 없을 때 소리를 거르지 않으면, 음소거한 사람이 한 번에 $5,000 넘게 주울 때 매 프레임 예외가 나서
  // 1초 뒤 '문제가 생겼어요' 화면으로 간다
  const fourth = await open('?nosave&nofx&fixed', `try { localStorage.setItem('tuna-dock-muted', '1'); } catch {}`);
  const mute = await fourth.page.evaluate((ids) => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    g.tut = 4;
    for (const id of ids) g.unlock(id, false);
    // 축제 준비 알림은 축제 패드가 바닥에 떠 있어야 뜬다(1단계 설비를 다 산 뒤 마지막 차례): 1단계를 마저 산다
    for (const p of g.pads) {
      if (p.def.id === 'festival') break;
      g.unlock(p.def.id, false);
    }
    const a = g.audio;
    const asleep = a.muted === true && !a.ctx;
    // 밖에서 부르는 소리 함수를 전부 한 번씩 불러 본다. 엔진이 깬 뒤에만 불리는 안쪽 함수는 뺀다
    const INNER = new Set(['constructor', 'init', 'setMuted', 'now', 'startOcean', 'startMusic', 'scheduleMusic', 'pluck', 'musicStep', 'startSizzle']);
    const threw = [];
    let called = 0;
    for (const name of Object.getOwnPropertyNames(Object.getPrototypeOf(a))) {
      if (INNER.has(name) || typeof a[name] !== 'function') continue;
      called++;
      try {
        a[name](1, 2, 3);
      } catch (e) {
        threw.push(`${name}: ${e.message}`);
      }
    }
    // 큰돈 줍기: 1번 돈 자리에 $6,000을 쌓고 밟았다가 나온다
    const cash = g.tables[0].cash;
    const from = cash.group.position.clone();
    for (let k = 0; k < 12; k++) cash.addBill(500, from, 0, true);
    const before = g.money;
    let err = '';
    try {
      T.teleport(cash.zone.x, cash.zone.z);
      for (let k = 0; k < 40 && cash.total > 0; k++) g.simulate(0.25);
      T.teleport(cash.zone.x - 4, cash.zone.z);
      g.simulate(0.5);
      // 축제 준비가 끝난 순간의 알림 소리
      g.stats.gourmets = 6;
      g.stats.orders = 3;
      g.simulate(1);
    } catch (e) {
      err = e.message;
    }
    return { asleep, called, threw, picked: g.money - before, left: cash.total, got: cash.got, needs: g.firsts.has('needs'), err };
  }, KITCHEN);
  check('V: 소리를 끈 채 다시 들어온 판은 오디오 엔진이 잠든 채다(검사 전제)', mute.asleep, JSON.stringify({ asleep: mute.asleep }));
  check('V: 엔진이 잠든 채로 소리 함수를 다 불러도 예외가 없다', mute.asleep && mute.called >= 30 && mute.threw.length === 0, `${mute.called}개 불러 봄${mute.threw.length ? ` · ${mute.threw.slice(0, 3).join(' | ')}` : ''}`);
  check('V: 그 판에서 한 번에 $6,000을 주워도, 축제 준비 알림이 떠도 게임이 서지 않는다', mute.err === '' && mute.picked === 6000 && mute.left === 0 && mute.got === 0 && mute.needs, JSON.stringify({ picked: mute.picked, left: mute.left, got: mute.got, needs: mute.needs, err: mute.err }));
  check('V: 콘솔 에러 없음(소리를 끈 판)', fourth.errors.length === 0, fourth.errors.slice(0, 3).join(' | '));
  await fourth.ctx.close();
}
