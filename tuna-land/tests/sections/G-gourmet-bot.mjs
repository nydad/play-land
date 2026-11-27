// G. 봇 주방: 다 하는 봇(full)이 덮밥 솥을 굶기지 않고 창구에 덮밥을 미리 올려 미식가를 받는다.
// 덮밥 솥은 구이 한 판을 받는다: 봇은 그릴 출구에서 구이를 받아 솥 받침에 올린다.
// 그리고 주방 규칙: 줄에 미식가 자리를 떼어 둔다, 서빙 일꾼은 솥이 있으면 그릴 출구에 솥 몫 구이(3판)를 남기고
// 솥이 없으면 남김없이 나른다, 판매대가 하나뿐인 동안에는 다 채운 주문 뒤에 다음 썰매가 곧 온다.
import { UNLOCKS, LAST_STEP1, ECON } from '../../src/config.js';

export const title = 'G. 봇 주방·미식가';

export default async function ({ open, check }) {
  const { ctx, page, errors } = await open('?nosave&nofx&fixed');
  const r = await page.evaluate((stage2) => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    g.tut = 4;
    // 축제·황금 레이저·2단계만 빼고 배열 순서대로 연다(돈은 0에서 시작: 봇이 패드를 사러 다니지 않는다)
    for (const p of g.pads) if (p.def.id !== 'premium' && p.def.id !== 'festival' && !stage2.includes(p.def.id)) g.unlock(p.def.id, false);
    T.bot(true, 'full');
    const K = g.kitchen;
    let potIn = 0;
    const push = K.pot.sink.push;
    K.pot.sink.push = (m) => {
      potIn++;
      return push(m);
    };
    let shelfMax = 0;
    let shelfAt = null;
    for (let i = 0; i < 36; i++) {
      g.simulate(5);
      const j = K.counter.jeonCount();
      if (j > shelfMax) shelfMax = j;
      if (shelfAt == null && j >= 2) shelfAt = (i + 1) * 5;
    }
    T.bot(false);
    const st = g.stats;
    return { potIn, potted: st.potted, shelfMax, shelfAt, gourmets: st.gourmets, missed: st.gourmetsMissed, cooked: st.cooked, server: !!K.server, kinds: [...new Set(K.pot.in.items.map((m) => m.userData.kind))] };
  }, UNLOCKS.filter((u) => u.step > LAST_STEP1).map((u) => u.id));
  check('봇이 그릴 출구의 구이를 덮밥 솥에 올려 덮밥을 짓는다', r.server && r.potIn >= 4 && r.potted >= 4 && r.kinds.every((k) => k === 'gui'), JSON.stringify(r));
  // 줄에 미식가 자리를 떼어 두므로 미식가가 제때 와서 올리는 족족 사 가 창구에 그릇이 쌓일 틈이 없다:
  // 쌓인 그릇 수가 아니라 대접한 수를 본다
  check('봇이 창구에 덮밥을 올리고 미식가를 대접한다(3분에 4명 이상)', r.shelfMax >= 1 && r.gourmets >= 4, JSON.stringify(r));
  check('G: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();

  // ── 규칙 셋(봇 없이, 상태를 직접 세워서)
  const second = await open('?nosave&nofx&fixed');
  const rules = await second.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    g.tut = 4;
    const out = {};

    // (1) 주문 간격: 판매대가 하나뿐일 때 다 채운 주문 뒤에만 짧다
    for (const id of ['armA', 'orders']) g.unlock(id, false);
    const O = g.orders;
    const many = (full) => {
      const v = [];
      for (let i = 0; i < 20; i++) {
        O.finish(full);
        v.push(O.gapNext);
      }
      return [Math.min(...v), Math.max(...v)];
    };
    const st0 = { orders: g.stats.orders, missed: g.stats.ordersMissed };
    out.singleFull = many(true);
    out.singleMiss = many(false);
    for (const id of ['expand1', 'tableB']) g.unlock(id, false);
    out.twoFull = many(true);
    // 검사가 센 주문 수는 되돌리고, 남은 검사 동안 썰매는 오지 않게 한다
    g.stats.orders = st0.orders;
    g.stats.ordersMissed = st0.missed;
    O.gapNext = 1e9;

    const putGui = (stack, n) => {
      for (let k = 0; k < n && !stack.full; k++) {
        const m = g.pools.item('gui', false);
        g.scene.add(m);
        stack.add(m, { instant: true });
      }
    };
    const settle = (sec) => {
      for (let i = 0; i < sec * 2; i++) g.simulate(0.5);
    };

    // (2) 솥이 없을 때의 서빙 일꾼: 그릴 출구의 구이를 남김없이 나른다
    for (const id of ['yard', 'cook', 'server']) g.unlock(id, false);
    const K = g.kitchen;
    const sh = K.counter.shop;
    putGui(K.grill.out, 5);
    settle(20);
    out.noPot = { left: K.grill.out.count, carry: K.server.carry.count };

    // (3) 미식가 자리. 구이는 더 올리지 않는다(그릴에 고기를 넣는 사람이 없다): 보통 손님이 일곱 자리를 다 채우고 선다
    const regulars = () => sh.queue.filter((c) => !c.gourmet).length;
    for (let i = 0; i < 240 && regulars() < sh.cfg.maxQueue; i++) g.simulate(0.5);
    const jam = regulars();
    // 그 상태에서 솥을 산다: 맨 뒤의 보통 손님 둘이 자리를 비우고, 미식가가 와서 창구의 덮밥을 사 간다
    g.unlock('pot', false);
    const G = sh.cfg.gourmet;
    for (let k = 0; k < 4; k++) {
      const m = g.pools.item('jeon', false);
      g.scene.add(m);
      K.counter.stacks.jeon.add(m, { instant: true });
    }
    let maxRegular = 0;
    let maxQueue = 0;
    let sawGourmet = false;
    const before = g.stats.gourmets;
    for (let i = 0; i < 240; i++) {
      g.simulate(0.5);
      const gq = sh.queue.length - regulars();
      maxRegular = Math.max(maxRegular, regulars());
      maxQueue = Math.max(maxQueue, sh.queue.length);
      if (gq > 0) sawGourmet = true;
    }
    // 미식가 수(max)는 덮밥 강화로 늘지만 보통 손님 자리를 떼어 두는 수(reserve)는 바탕 2 그대로다
    out.seats = { cap: sh.cfg.maxQueue, gMax: sh.reserve(), max: typeof G.max === 'function' ? G.max() : G.max, jam, maxRegular, maxQueue, sawGourmet, served: g.stats.gourmets - before, stuck: regulars() };

    // (4) 덮밥 솥이 있으면 서빙 일꾼은 그릴 출구에 솥 몫 구이(3판)를 남기고 나머지를 나른다(솥은 구이를 받는다)
    putGui(K.grill.out, 5);
    settle(20);
    out.withPot = { left: K.grill.out.count, potIn: K.pot.in.count, accepts: { steak: K.pot.sink.accepts('steak'), gui: K.pot.sink.accepts('gui') } };

    // (5) 덮밥 강화 Lv.4: 미식가가 줄에 2 + ⌊4/2⌋ = 4명까지 함께 선다(창구에 덮밥이 없어 기다리는 동안 쌓인다). 보통 손님 자리는 그대로
    // (구이를 채워 두면 보통 손님은 사 가고, 줄에는 늘 보통 손님 자리가 남는다)
    K.setDonLevel(4);
    const gq = () => sh.queue.filter((c) => c.gourmet).length;
    const ch0 = G.chance;
    G.chance = () => 1;
    for (const st of [K.counter.stacks.jeon, K.pot.out]) st.clear((m) => g.pools.release(m));
    K.pot.in.clear((m) => g.pools.release(m));
    K.pot.in.capacity = 0;
    let most = 0;
    let mostReg = 0;
    for (let i = 0; i < 60; i++) {
      g.simulate(0.5);
      if (K.counter.stacks.gui.count < 8) putGui(K.counter.stacks.gui, 16);
      most = Math.max(most, gq());
      mostReg = Math.max(mostReg, regulars());
    }
    G.chance = ch0;
    out.lv4 = { max: G.max(), reserve: sh.reserve(), most, mostReg, cap: sh.cfg.maxQueue };
    K.setDonLevel(0);
    return out;
  });
  const within = (v, lo, hi) => v[0] >= lo && v[1] <= hi;
  check('G: 판매대가 하나뿐일 때 다 채운 주문 뒤에는 다음 썰매가 14~24초 뒤에 온다', within(rules.singleFull, 14, 24), JSON.stringify(rules.singleFull));
  check('G: 놓친 주문 뒤와 2번 판매대를 산 뒤에는 평소 간격(55~90초)이다', within(rules.singleMiss, 55, 90) && within(rules.twoFull, 55, 90), JSON.stringify({ miss: rules.singleMiss, two: rules.twoFull }));
  check('G: 솥이 없으면 서빙 일꾼은 그릴 출구의 구이를 남김없이 나른다', rules.noPot.left === 0 && rules.noPot.carry === 0, JSON.stringify(rules.noPot));
  const s = rules.seats;
  check('G: 솥을 사면 줄을 꽉 채우고 있던 보통 손님 가운데 맨 뒤 둘이 미식가 자리를 비운다(7 → 5)', s.jam === s.cap && s.maxRegular === s.cap - s.gMax && s.maxQueue <= s.cap, JSON.stringify(s));
  check('G: 구이가 떨어져 보통 손님 줄이 막혀 있어도 미식가는 와서 덮밥을 사 간다(2분에 2명 이상)', s.sawGourmet && s.served >= 2 && s.stuck >= 1, JSON.stringify(s));
  check(`G: 덮밥 솥이 있으면 서빙 일꾼은 그릴 출구에 솥 몫 구이 ${ECON.pot.share}판을 남긴다(솥은 구이만 받는다)`, rules.withPot.left === ECON.pot.share && rules.withPot.potIn === 0 && !rules.withPot.accepts.steak && rules.withPot.accepts.gui, JSON.stringify(rules.withPot));
  check(`G: 덮밥 강화 Lv.4이면 미식가가 줄에 ${ECON.core.don.gourmetMaxBase + 2}명까지 선다(넘지 않는다), 보통 손님 자리를 떼어 두는 수는 ${ECON.core.don.gourmetMaxBase} 그대로`, rules.lv4.max === ECON.core.don.gourmetMaxBase + 2 && rules.lv4.reserve === ECON.core.don.gourmetMaxBase && rules.lv4.most === rules.lv4.max && rules.lv4.mostReg <= rules.lv4.cap - rules.lv4.reserve, JSON.stringify(rules.lv4));
  check('G: 콘솔 에러 없음(규칙)', second.errors.length === 0, second.errors.slice(0, 3).join(' | '));
  await second.ctx.close();
}
