// 6단계 참치 페스티벌: 문(연회 상·불꽃 무대 왕관·왕의 길 돌등·연회 차림대),
// 연회(상 하나가 한 코스를 함께 먹는다 · 코스 셋 = 모둠 → 고래 스테이크 → 통구이 · 기다리면 건너뛴다 · 요리가 어디에도 없으면 바로 거른다 ·
// 셋을 다 먹으면 +bonus · 통구이를 먹은 손님만 끝 조건), 통구이 무대(꼬치 · 돌리기 발판 · 시식회 몫 남기기 · 장인 · 대왕 참치 간격),
// 임금님 시식회(만점 · 놓침 · 최근 움직이면 시작 · 고래가 없으면 차림 둘), 없앤 해금(돌려받는 값 · 접시대·고래 수레가 차림대로),
// 할 일 줄·깃발, 대연회 끝 꾸밈·끝 연출·완성 카드, 동작 줄이기(화면 비추기 없음),
// 저장·불러오기(값을 안 낸 요리는 차림대로 · 굽던 통구이 · 끊긴 시식회는 놓친 것 · 옛 대뱃살·썰매 짐 · 없앤 해금 값), 콘솔 에러
import { ECON, FEST, PARTY, NATION, UNLOCKS, STAGES, MONEY_MAX, HARPOONS } from '../../src/config.js';
import { RETIRED_FEST } from '../../src/config/stage6.js';

// 마지막 카드의 통계 줄 이름(바탕 갈래가 정한다: config/stage6.js CARD_FEST.rows)
const CARD_ROWS = STAGES[5].cardSpec.rows.map((r) => r.label);

export const title = 'Z7. 6단계 참치 페스티벌';

// 6단계 시작 상태(1~5단계를 다 산 판): 카드는 닫고, 알림·배너를 적어 두고, 대왕 고래·대왕 참치는 이 검사에서 저절로 오지 않게 한다
const JUMP6 = `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  const unlock = g.unlock;
  g.unlock = function (id, animate) {
    if (id !== 'whalelane') unlock.call(this, id, animate);
  };
  try {
    T.jump(6);
  } finally {
    g.unlock = unlock;
  }
  for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }
  g.paused = false;
  window.__toasts = [];
  const toast = g.ui.toast.bind(g.ui);
  g.ui.toast = (...a) => (window.__toasts.push([a[0], a[1]]), toast(...a));
  window.__banners = [];
  const announce = g.announce.bind(g);
  g.announce = (...a) => (window.__banners.push({ title: a[0], sub: a[1] }), announce(...a));
  if (g.whale) g.whale.t = 1e9;
  if (g.giant) g.giant.t = 1e9;
  if (g.kingdom?.royal) g.kingdom.royal.t = 1e9;
  // 4·5단계 큰 사건(파티 타임·손님 배)도 오지 않게: 와 있으면 시식회가 그 뒤로 미뤄진다(사건 돌림)
  for (const m of g.modList()) for (const k in m) {
    const v = m[k];
    if (v && typeof v === 'object' && typeof v.needFor === 'function' && v.state === 'off') v.t = 1e9;
  }
  g.simulate(0.3);
})()`;

// 쟁반에 코스 요리를 채운다(4·5단계 사슬은 다른 갈래 몫이라 여기서는 물건을 바로 놓는다)
const FILL = `window.__fill = (n = 8) => {
  const g = window.tunaDock.game;
  const f = g.mods.fest;
  // 연회 돈다발이 가득 차면(자리 비움 규칙) 상이 기다린다: 이 검사에서는 늘 주운 것으로
  f.cash.heldSec = 0;
  for (const k of f.courses()) {
    const T = f.station.trays[k];
    while (T.count < Math.min(n, T.capacity)) {
      const m = g.pools.take(k, false);
      g.scene.add(m);
      T.add(m, { instant: true });
    }
  }
};`;

export default async function ({ open, check }) {
  const E = ECON.fest;
  const roastSamples = [];
  for (const old of [true, false]) {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', `(() => {
      let seed = 40761;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const raf = requestAnimationFrame.bind(window);
      let frames = 0;
      window.requestAnimationFrame = (fn) => frames++ === 0 ? raf(fn) : 0;
    })()`);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await page.evaluate(JUMP6);
    const sample = await page.evaluate(({ old, share, plates }) => {
      const T = window.tunaDock;
      const g = T.game;
      for (const id of ['festgate', 'roaststage', 'tasting', 'roastmaster', 'banquetlane']) g.unlock(id, false);
      const F = g.mods.fest;
      const S = F.station;
      const R = F.roast;
      const G = g.giant;
      F.tasting.t = 1e9;
      g.alwaysPresent = true;
      T.teleport(3.9, 0);
      if (old) {
        G.everyRange = () => [55, 80];
        G.roastBlocked = () => false;
        const begin = R.begin.bind(R);
        R.begin = (gold) => begin(gold, 0, 20);
        R.shelf.capacity = 28;
        Object.assign(S.lane, { every: 0.35, speed: 3.4, max: 16 });
      }
      const targetShare = old ? 0.5 : share;
      let requested = 0;
      let served = 0;
      for (const table of F.tables) {
        const start = table.startCourse.bind(table);
        table.startCourse = (c) => {
          start(c);
          if (table.menu[c] === 'roast' && table.state === 'wait') table.need = Math.ceil(table.guests * targetShare);
        };
        const leave = table.leave.bind(table);
        table.leave = () => {
          if (table.menu.includes('roast')) {
            const seats = table.seats.filter((s) => s.guest);
            requested += Math.ceil(seats.length * targetShare);
            served += seats.filter((s) => s.roast).length;
          }
          leave();
        };
      }
      const fed = g.stats.roastFed || 0;
      const caught = g.stats.giants || 0;
      const started = g.stats.time;
      G.t = 0;
      let shelfTotal = 0;
      let shelfMax = 0;
      for (let i = 0; i < 600; i++) {
        if (G.state === 'on') for (let h = 0; h < G.need(); h++) G.hit();
        for (const kind of ['moduum', 'whalesteak']) {
          const dst = S.trays[kind];
          while (!dst.full) {
            const m = g.pools.take(kind, false);
            g.scene.add(m);
            dst.add(m, { instant: true });
          }
        }
        const room = S.trays.roast.space();
        if (room && R.shelf.count > R.reserve()) {
          T.teleport(...R.source.stand);
          for (let j = 0; j < room && g.pickOne(); j++) {}
          T.teleport(...S.stand);
          while (g.carryCount('roast') && g.dropOne()) {}
          T.teleport(3.9, 0);
        }
        F.cash.heldSec = 0;
        g.simulate(0.5, 1 / 20);
        shelfTotal += R.shelf.count;
        shelfMax = Math.max(shelfMax, R.shelf.count);
      }
      const minutes = (g.stats.time - started) / 60;
      return { fedMin: ((g.stats.roastFed || 0) - fed) / minutes,
        skip: requested ? (requested - served) / requested : 1,
        requested, served, giantsMin: ((g.stats.giants || 0) - caught) / minutes,
        shelfAvg: shelfTotal / 600, shelfMax, plates };
    }, { old, share: E.course.share.roast, plates: old ? 20 : E.roast.plates });
    check(`Z7 통구이 표본: ${old ? 'v4.0.0 설정' : '새 설정'}으로 5분`, sample.requested > 0 && errors.length === 0, JSON.stringify(sample));
    roastSamples.push(sample);
    await ctx.close();
  }
  const [before, after] = roastSamples;
  check('Z7: 통구이 소비는 빨라지고 새 통구이 몫은 거의 다 낸다',
    after.fedMin >= before.fedMin * 1.3 && after.skip <= 0.1 && after.shelfMax <= E.roast.shelfCap, JSON.stringify({ before, after }));
  {
    const { ctx, page } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await page.evaluate(JUMP6);
    const limit = E.roast.shelfCap - E.roast.plates;
    const bait = ECON.ladder.giant[1].bait;
    const held = await page.evaluate(({ limit, bait }) => {
      const g = window.tunaDock.game;
      g.unlock('festgate', false);
      g.unlock('roaststage', false);
      const F = g.mods.fest;
      const R = F.roast;
      const G = g.giant;
      g.stats.giants = 1;
      G.gated = false;
      g.bait.restore(bait);
      R.shelf.refill(Array(limit).fill(0), 'roast');
      R.begin(false, 0, 1);
      G.t = 0;
      G.update(1, 0);
      const rig = G.state;
      R.dropFish();
      R.state = 'idle';
      R.left = 0;
      g.mods.nation.cart.h.carry.refill([1], 'roast');
      G.t = 2;
      G.update(1, 0);
      const spacing = G.t;
      G.update(10, 0);
      const text = G.statusText();
      return { rig, spacing, state: G.state, text, todo: F.todo().some((r) => r.text === text),
        guide: F.chainOf('roast').text, bait: g.bait.n, save: g.serialize() };
    }, { limit, bait });
    check('Z7: 선반·꼬치·수레에 한 마리 몫을 더 못 두면 밑밥을 쓰지 않고 시계를 0초에 멈춘다',
      held.rig === 'off' && held.spacing === 1 && held.state === 'off' && !!held.text && held.todo &&
      held.guide === held.text && held.bait === bait && held.save.events.giantIn === 0, JSON.stringify({ ...held, save: undefined }));
    await ctx.close();
    const back = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(held.save)} } } };`);
    await back.page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    const next = await back.page.evaluate(() => {
      const g = window.tunaDock.game;
      const R = g.mods.fest.roast;
      const G = g.giant;
      const restored = [G.t, R.shelf.count, R.cartCount()];
      G.update(10, 0);
      const waiting = [G.state, G.t, g.bait.n];
      g.pools.release(R.shelf.take());
      G.update(0.01, 0);
      return { restored, waiting, state: G.state, tier: G.tier?.tier, bait: g.bait.n };
    });
    check('Z7: 기다리다 불러와도 시계·수레 접시는 그대로, 자리가 나면 황금 참치가 온다',
      next.restored.join() === [0, limit + 1, 0].join() && next.waiting.join() === ['off', 0, bait].join() &&
      next.state === 'warn' && next.tier === 'gold' && next.bait === 0 && back.errors.length === 0, JSON.stringify(next));
    await back.ctx.close();
  }
  // ───── 1. 문 · 연회 · 건너뛰기 · 통구이 · 시식회 · 썰매 · 코스 넷 · 대연회 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(JUMP6);
    await page.evaluate(FILL);
    const door = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const dp = g.padById.get('festgate');
      const pre = { vis: dp.visible && !dp.done, at: [dp.x, dp.z], cost: dp.def.cost, mod: !!g.mods.fest, step: g.stepNow() };
      T.teleport(dp.x, dp.z);
      for (let i = 0; i < 80 && !g.unlocked.has('festgate'); i++) g.simulate(0.1);
      const f = g.mods.fest;
      const showcase = g.showcase;
      g.simulate(5);
      const vis = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id).sort();
      // 첫 안내(ft0): 문에는 통구이 무대가 없다: 지금 할 수 있는 일(연회 돈다발)과 다음 패드를 말한다. 나를 것이 없으면 돈다발을 가리킨다
      const m0 = f.makeStep();
      const t0 = f.teach();
      // 문 뒤 첫 줄 시간이 지나면(ft1) 나를 것이 없을 때 통구이 무대 패드를 가리킨다
      const bought = g.boughtAt.get('festgate');
      g.boughtAt.set('festgate', g.stats.time - 25);
      const keep = f.makeStep;
      f.makeStep = () => null;
      const t1 = f.teach();
      f.makeStep = keep;
      g.boughtAt.set('festgate', bought);
      const rp = g.padById.get('roaststage');
      const teach = { m0: m0 ? m0.at : null, t0: t0 && [t0.key, t0.text, (t0.at || []).join()], t1: t1 && [t1.key, t1.text, (t1.at || []).join()], pad: [rp.x, rp.z].join() };
      return {
        teach,
        pre,
        opened: g.unlocked.has('festgate'),
        mod: !!f,
        courses: f && f.courses(),
        tables: f && f.tables.length,
        vip: f && f.vipSeats.length,
        fire: !!(f && f.fire.root.parent),
        crownY: f && f.fire.crown.position.y,
        lanterns: f && [f.litN, f.lanternPts.length],
        station: f && [f.station.md.root.position.x, f.station.md.root.position.z],
        showcase,
        reduce: g.reduceMotion,
        vis,
        sinks: g.sinks.filter((s) => s.kind === 'course').length,
      };
    });
    check('Z1: 5단계를 다 산 판은 6단계 첫 마디에 "참치 페스티벌" 문 패드가 ㄷ 입구에 뜬다(모듈은 아직 없다)', door.pre.vis && door.pre.at.join() === FEST.door.join() && door.pre.cost > 0 && !door.pre.mod && door.pre.step === UNLOCKS.find((u) => u.id === 'festgate').step, JSON.stringify(door.pre));
    check('Z1: 문을 사면 연회 상 둘 + 귀빈 상(넷), 불꽃 무대와 큰 왕관, 연회 차림대(동쪽 막대 안쪽)가 선다', door.opened && door.mod && door.tables === 2 && door.vip === 4 && door.fire && door.crownY > 3 && door.station.join() === FEST.courseTable.join() && door.sinks === 1, JSON.stringify(door));
    check('Z1: 왕의 길 돌등이 궁전부터 다 켜지고(5초 뒤), 동작 줄이기면 화면 비추기를 안 한다', door.lanterns[0] === door.lanterns[1] && door.lanterns[1] >= 20 && door.reduce === true && !door.showcase, JSON.stringify(door));
    const T0 = door.teach.t0 || [];
    check('Z1 첫 안내: 문 뒤 첫 줄은 할 수 있는 일(TEXT_FEST.first: 연회 돈다발 · 통구이 무대), 나를 것이 없으면 연회 돈다발을 가리킨다. 다음 줄(ft1)은 통구이 무대 패드', T0[0] === 'ft0' && T0[1] === STAGES[5].text.first && T0[2] === (door.teach.m0 || FEST.cash).join() && door.teach.t1 && door.teach.t1[0] === 'ft1' && door.teach.t1[1] === STAGES[5].text.course && door.teach.t1[2] === door.teach.pad, JSON.stringify(door.teach));
    check('Z1: 문에서는 코스가 모둠 → 고래 스테이크 둘(§10-12), 다음 마디 패드(통구이 무대)가 뜬다', door.courses.join() === 'moduum,whalesteak' && door.vis.includes('roaststage'), JSON.stringify({ c: door.courses, vis: door.vis }));
    // 없앤 6단계 해금 열둘은 해금표에 없고, 옛 저장에서 산 값을 돌려받는다(ECON.retired). 남은 줄은 마디마다 패드 하나
    const S6 = UNLOCKS.filter((u) => u.step > UNLOCKS.find((x) => x.id === 'nationday').step);
    const gone = Object.keys(RETIRED_FEST);
    check('Z1: 6단계 해금은 문 → 통구이 무대 → 시식회 → 통구이 장인 → 회전 레인 → 대연회, 없앤 열둘은 표에 없고 ECON.retired 값으로 돌려준다', S6.map((u) => u.id).join() === 'festgate,roaststage,tasting,roastmaster,banquetlane,banquet' && new Set(S6.map((u) => u.step)).size === 6 && gone.length === 12 && gone.every((id) => !UNLOCKS.some((u) => u.id === id) && ECON.retired[id] === RETIRED_FEST[id] && RETIRED_FEST[id] > 0) && ECON.fest.course.skip === 15, JSON.stringify({ s6: S6.map((u) => [u.id, u.step]), gone }));

    // 연회: 손님이 앉고 상마다 한 코스를 함께 받는다(간판 '1코스 모둠 0/8'), 차림대에 놓으면 상으로 날아가 함께 먹고 값을 낸다
    const meal2 = await page.evaluate(([eat, vip]) => {
      const T = window.tunaDock;
      const g = T.game;
      const f = g.mods.fest;
      // 이 검사에서는 손으로만 놓는다: 접시대·고래 수레가 차림대로 밀지 않게 끈다(4·5단계 갈래의 훅이 있으면)
      g.mods.party?.setOutlet?.('moduum', () => null);
      g.mods.nation?.setCartTarget?.(() => null);
      // 모둠은 손에(차림대 밖, 임금님 자리 발판 자리: 아무 칸에도 안 걸린다), 고래 스테이크 한 접시는 화덕 꺼내는 칸에: 두 코스 다 어딘가 있어 상이 기다린다
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      for (let i = 0; i < 16; i++) {
        const m = g.pools.take('moduum', false);
        g.scene.add(m);
        c.add(m, { instant: true });
      }
      const N = g.mods.nation;
      if (!N.oven.out.count) N.oven.out.add(g.pools.take('whalesteak', false), { instant: true });
      T.teleport(vip.x, vip.z);
      for (let i = 0; i < 60 && !f.tables.every((t) => t.state === 'wait'); i++) g.simulate(0.5);
      const seated = f.tables.map((t) => [t.state, t.guests, t.need, t.signKey]);
      const held = c.count;
      const cash0 = f.cash.total;
      T.teleport(f.station.stand[0], f.station.stand[1]);
      g.simulate(4.5);
      const left = c.count;
      g.simulate(eat + 1.5);
      const one = f.coursePrice({ userData: { kind: 'moduum', gold: false } });
      return { seated, held, left, shadow: g.people.batches.festGuests.mesh.castShadow, states: f.tables.map((t) => [t.state, t.c, t.need, t.got]), paid: f.cash.total - cash0, one, signs: f.tables.map((t) => t.signKey) };
    }, [E.course.eat, FEST.vipPad]);
    // 간판: 큰 줄 요리 이름, 아랫줄 '1코스 · 0/8'
    check('Z2: 손님 8명이 상마다 앉고 간판 하나가 "모둠 / 1코스 · 0/8"', meal2.seated.every(([s, n, need, key]) => s === 'wait' && n === 8 && need === 8 && /^모둠\|1코스 · 0\/8/.test(key)), JSON.stringify(meal2.seated));
    check('Z2: 연회 차림대에 모둠 16접시를 놓으면 두 상으로 날아가 함께 먹고 값을 연회 돈다발에 낸다(16 × 한 접시 값)', meal2.held === 16 && meal2.left === 0 && meal2.paid === meal2.one * 16 && meal2.states.every(([s, c]) => s === 'wait' && c === 1), JSON.stringify(meal2));
    check('Z2: 연회 손님은 그림자를 만들지 않는다', meal2.shadow === false);
    check('Z2: 다음 코스로 간판이 "고래 스테이크 / 2코스 · …"', meal2.signs.every((k) => /^고래 스테이크\|2코스 · /.test(k)), JSON.stringify(meal2.signs));

    // 건너뛰기: 고래 스테이크를 안 줘도 모둠을 먹은 손님은 연회 손님(feasted)으로 센다. 끝 조건(roastFed)은 통구이를 먹은 손님만.
    // 다 본 뒤 meal2가 끈 훅(접시대 · 고래 수레)을 되돌린다
    const skip = await page.evaluate(([skipT]) => {
      const g = window.tunaDock.game;
      const f = g.mods.fest;
      const fe0 = g.stats.feasted || 0;
      const rf0 = g.stats.roastFed || 0;
      const cash0 = f.cash.total;
      g.simulate(skipT + 1);
      const out = { states: f.tables.map((t) => t.state), feasted: (g.stats.feasted || 0) - fe0, roastFed: (g.stats.roastFed || 0) - rf0, paid: f.cash.total - cash0 };
      f.hookFeeds();
      out.hooked = g.mods.party.windowStack('moduum') === f.station.trays.moduum && g.mods.nation.cartSink() === f.station.cartSink;
      return out;
    }, [E.course.skip]);
    const ate2 = meal2.seated.reduce((n, r) => n + r[1], 0);
    check('Z3: 고래 스테이크를 기다리던 상은 skip초(15) 뒤 건너뛰고 일어나 떠난다(건너뛴 코스는 안 낸다), 모둠을 먹은 손님은 연회 손님(feasted)이고 끝 조건(roastFed)에는 안 센다, 훅은 되돌린다', skip.states.every((s) => s === 'leave' || s === 'empty' || s === 'arrive') && skip.feasted === ate2 && skip.roastFed === 0 && skip.paid === 0 && skip.hooked, JSON.stringify({ skip, ate2 }));
    // 고래가 어디에도 없으면(화덕·수레·손·쟁반) 고래 코스는 기다리지 않고 바로 거른다: '오늘은 고래가 없어요', 앉은 손님은 그 코스를 면한다(건너뛴 것이 아니다).
    const absent = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const f = g.mods.fest;
      const N = g.mods.nation;
      const clear = (st) => st && st.clear((m) => g.pools.release(m));
      for (let i = 0; i < 80 && !f.tables.some((t) => t.state === 'wait' && t.guests > 0); i++) {
        window.__fill(2);
        g.simulate(0.25);
      }
      const t = f.tables.find((x) => x.state === 'wait' && x.guests > 0);
      if (!t) return null;
      clear(N.oven.out);
      clear(N.oven.in);
      clear(N.heap.stack);
      clear(f.station.trays.whalesteak);
      if (N.cart) clear(N.cart.h.carry);
      g.player.carry.clear((m) => g.pools.release(m));
      const stock = f.stockOf('whalesteak');
      const floats = [];
      const ft = g.ui.floatText.bind(g.ui);
      g.ui.floatText = (at, text, ...r) => (floats.push(text), ft(at, text, ...r));
      t.menu = [t.menu[t.c], 'whalesteak'];
      t.startCourse(1);
      const sum = (k) => t.seats.reduce((n, s) => n + (s.guest ? s[k] : 0), 0);
      g.ui.floatText = ft;
      return { stock, state: t.state, floats, guests: t.guests, skipped: sum('skipped'), excused: sum('excused') };
    });
    check('Z3: 고래가 어디에도 없으면 고래 코스를 바로 거른다("오늘은 고래가 없어요", 건너뛴 손님 0, 앉은 손님은 면한다)', absent && absent.stock === 0 && absent.state === 'leave' && absent.floats.includes('오늘은 고래가 없어요') && absent.skipped === 0 && absent.guests > 0 && absent.excused === absent.guests, JSON.stringify(absent));

    // 통구이 무대: 대왕 참치가 꼬치로 와서 굽힌다. 돌리기 발판에 서 있으면 turnMult배 빨리, 다 익으면 plates접시가 선반으로.
    // 선반은 시식회 몫 reserve접시를 남긴다. 통구이 무대를 사면 코스가 하나 는다
    const roast2 = await page.evaluate(([R, shelfAt]) => {
      const T = window.tunaDock;
      const g = T.game;
      const f = g.mods.fest;
      if (!g.unlocked.has('roaststage')) g.unlock('roaststage', true);
      g.simulate(0.3);
      // 옛 해체쇼 무대가 통구이 무대로 차려졌나: 도마 숨김, 세로 천 글이 '통구이'
      const S2 = g.market.stage;
      const dressed = { board: S2.md.userData.board ? S2.md.userData.board.visible : null, banner: S2.banner.userData.setText ? true : null };
      const G = g.giant;
      const hooked = !!G.onCatch && Math.abs(G.land.x - f.roast.spitAt.x) < 1e-6 && Math.abs(G.land.z - f.roast.spitAt.z) < 1e-6;
      // 6단계 대왕 참치 배너는 통구이가 된다고 말한다(통구이 무대가 비어 있을 때). 배너만 보고 참치는 거둔다
      const nb = (window.__banners || []).length;
      G.state = 'off';
      G.t = 0;
      g.simulate(0.05);
      const giantBanner = (window.__banners || []).slice(nb).find((b) => /대왕 참치|!$/.test(b.title)) || null;
      G.dropMesh();
      G.state = 'off';
      G.t = 1e9;
      T.teleport(shelfAt[0], shelfAt[1] + 1.4);
      f.roast.shelf.clear((m) => g.pools.release(m));
      G.burst();
      G.t = 1e9;
      const st0 = f.roast.state;
      g.simulate(3);
      const off = f.roast.p;
      T.teleport(f.roast.btn.position.x, f.roast.btn.position.z);
      g.simulate(3);
      const on = f.roast.p - off;
      for (let i = 0; i < 80 && f.roast.state !== 'idle'; i++) g.simulate(0.5);
      const shelf = f.roast.shelf.count;
      const made = g.stats.roast || 0;
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      T.teleport(f.roast.source.stand[0], f.roast.source.stand[1]);
      g.simulate(4);
      const took = c.countOf('roast');
      const left = f.roast.shelf.count;
      // 가는 동안 차림대와 선반이 다시 찬 경우에도 접시를 되돌려 놓는다.
      const tray = f.station.trays.roast;
      while (!tray.full) tray.add(g.pools.take('roast', false), { instant: true });
      while (!f.roast.shelf.full) f.roast.shelf.add(g.pools.take('roast', false), { instant: true });
      const backHint = g.handsSpot('roast');
      g.simulate(2);
      return { giantBanner, hooked, st0, off, on, shelf, made, took, left, backHint, held: c.countOf('roast'), returned: f.roast.shelf.count, courses: f.courses(), dressed, every: G.everyRange() };
    }, [E.roast, FEST.roast.shelf]);
    check('Z4: 통구이 무대를 사면 옛 해체쇼 무대의 도마가 숨는다(간판은 통구이 무대 이름)', roast2.dressed.board === false && roast2.dressed.banner === true, JSON.stringify(roast2.dressed));
    check('Z4: 통구이 무대가 비어 있으면 대왕 참치 배너가 통구이가 된다고 말한다("통구이 n접시", 황금 참치는 "황금 통구이")', !!roast2.giantBanner && (roast2.giantBanner.sub.endsWith(` · 통구이 ${E.roast.plates}접시`) || roast2.giantBanner.sub.endsWith(' · 황금 통구이')), JSON.stringify(roast2.giantBanner));
    check('Z4: 통구이 무대를 사면 대왕 참치가 해체쇼 대신 꼬치로 온다(끌어올리는 자리 = 꼬치)', roast2.hooked && roast2.st0 === 'roast', JSON.stringify(roast2));
    check('Z4: 통구이 돌리기 발판에 서 있으면 turnMult배 빨리 익는다(§10-13)', roast2.on > roast2.off * (E.roast.turnMult - 0.3), JSON.stringify({ off: roast2.off, on: roast2.on }));
    check('Z4: 부두 선반에서는 시식회 몫을 빼고 차림대 빈자리까지만 집는다', roast2.shelf === E.roast.plates && roast2.made >= E.roast.plates && roast2.left >= E.roast.reserve && roast2.took === E.course.tray && roast2.left + roast2.took === roast2.shelf, JSON.stringify(roast2));
    check('Z4: 통구이 놓을 자리가 사라지면 선반을 가리키고, 가득 찬 선반에도 여분을 돌려놓는다', roast2.backHint.join() === FEST.roast.stand.join() && roast2.held === 0 && roast2.returned === E.roast.shelfCap + roast2.took, JSON.stringify(roast2));
    check('Z4: 통구이 무대를 사면 코스 끝에 통구이가 붙는다(모둠 → 고래 스테이크 → 통구이)', roast2.courses.join() === 'moduum,whalesteak,roast', JSON.stringify(roast2.courses));
    check('Z4: 통구이 무대를 사면 대왕 참치가 더 자주 온다(옛 참치 몰이배 간격 roast.giantEvery)', roast2.every.join() === E.roast.giantEvery.join(), JSON.stringify(roast2.every));
    // 통구이 무대를 산 뒤 통구이가 어디에도 없어 거른 코스는 면하지 않는다(건너뛴 것: 가만히 있는 판은 코스 덤이 없다). 고래가 없는 날은 그대로 면한다
    const owed = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const f = g.mods.fest;
      const R = f.roast;
      const clear = (st) => st && st.clear((m) => g.pools.release(m));
      for (let i = 0; i < 80 && !f.tables.some((t) => t.state === 'wait' && t.guests > 0); i++) {
        window.__fill(2);
        g.simulate(0.25);
      }
      const t = f.tables.find((x) => x.state === 'wait' && x.guests > 0);
      if (!t) return null;
      g.tweens.update(0.7);
      clear(R.shelf);
      clear(f.station.trays.roast);
      clear(f.station.trays.moduum);
      const P = g.mods.party.table;
      clear(P.out);
      P.state = 'idle';
      if (!f.stockOf('whalesteak')) f.station.trays.whalesteak.add(g.pools.take('whalesteak', false), { instant: true });
      clear(g.player.carry);
      R.state = 'idle';
      const floats = [];
      const ft = g.ui.floatText.bind(g.ui);
      g.ui.floatText = (at, text, ...r) => (floats.push(text), ft(at, text, ...r));
      const pays = [];
      const pay = f.pay.bind(f);
      f.pay = (total, from, kind, ...r) => (pays.push([kind, total]), pay(total, from, kind, ...r));
      const sum = (k) => t.seats.reduce((n, s) => n + (s.guest ? s[k] : 0), 0);
      const result = {};
      for (const kind of ['roast', 'moduum']) {
        floats.length = 0;
        pays.length = 0;
        for (const s of t.seats) Object.assign(s, { ate: s.guest ? 2 : 0, paid: s.guest ? 1000 : 0, skipped: 0, excused: 0 });
        t.menu = f.courses();
        const c = t.menu.indexOf(kind);
        const stock = f.stockOf(kind);
        t.startCourse(c);
        if (t.state !== 'leave') t.leave();
        result[kind] = { stock, guests: t.guests, skipped: sum('skipped'), excused: sum('excused'), floats: floats.slice(), bonus: pays.filter((p) => p[0] === 'course').length };
      }
      f.pay = pay;
      g.ui.floatText = ft;
      return result;
    });
    for (const [kind, name] of [['roast', '통구이'], ['moduum', '모둠']]) {
      const r = owed?.[kind];
      const line = kind === 'roast' ? '통구이가 아직 없어요' : '모둠이 아직 없어요';
      check(`Z4: ${name}이 없어 거른 코스는 건너뛴 것으로 세고 코스 덤이 없다`, r && r.stock === 0 && r.guests > 0 && r.skipped === r.guests && r.excused === 0 && r.bonus === 0 && r.floats.includes(line), JSON.stringify(r));
    }

    // 임금님 시식회: 허브 15 m 밖이거나 오래 가만히 있으면 시작하지 않는다. 열린 코스를 모두 내면 만점(×payMult + tip)
    const tasting = await page.evaluate(([ET, hub, vip]) => {
      const T = window.tunaDock;
      const g = T.game;
      g.unlock('tasting', true);
      g.simulate(0.3);
      const f = g.mods.fest;
      const TS = f.tasting;
      // 허브에서 멀리(섬)
      T.teleport(-30, -1.6);
      TS.t = 0.1;
      g.simulate(2);
      const far = TS.state;
      const farRow = f.todo()[0]?.state;
      const farWhy = TS.waitWhy();
      const started = TS.state;
      const canMove = TS.canStart();
      f.stillT = 1e3;
      const idleBlocked = !TS.canStart();
      T.teleport(hub[0], hub[1]);
      f.stillT = 0;
      // 허브 안, 방금 움직였다
      T.teleport(hub[0], hub[1]);
      g.simulate(0.2);
      T.teleport(hub[0] + 0.3, hub[1]);
      TS.t = Math.min(TS.t, 0.1);
      for (let i = 0; i < 40 && TS.state === 'off'; i++) g.simulate(0.25);
      const crown = TS.judges[0].a.root.children.at(-1);
      const geos = crown.children.map((o) => o.geometry);
      let disposed = 0;
      for (const geo of geos) geo.addEventListener('dispose', () => disposed++);
      // 봇: 예고 동안 코스에 없는 짐(스테이크)을 들었으면 사건 할 일이 없다(먼저 내려놓는다), 코스 요리만 들었거나 빈손이면 임금님 자리 발판
      const c = g.player.carry;
      const ap = g.autopilot;
      const bot = { state: TS.state, menu: TS.menu.slice(), carry: c.runs() };
      bot.related = f.botIntents(ap, 'urgent', null, true);
      for (let i = 0; i < 8 && c.fits('steak'); i++) {
        const m = g.pools.take('steak', false);
        g.scene.add(m);
        c.add(m, { instant: true });
      }
      bot.stray = f.botIntents(ap, 'urgent', 'steak', true);
      bot.strayNull = f.botIntents(ap, 'urgent', null, true);
      while (c.countOf('steak') > 0) g.pools.release(c.takeKind('steak'));
      const banner = (window.__banners || []).find((b) => /시식회/.test(b.title)) || null;
      // 오는 동안 임금님 자리 발판에 가서 선다
      T.teleport(vip.x, vip.z);
      for (let i = 0; i < 60 && TS.state !== 'live'; i++) g.simulate(0.25);
      const live = TS.state;
      const seated = TS.judges.filter((J) => J.seated).length;
      window.__fill(8);
      // 통구이 발판이 졸 만큼 오래 서 있어도 시식회에는 접시가 간다.
      f.stillT = 1e3;
      g.simulate(2);
      const servedStill = TS.judges.reduce((n, J) => n + J.served.size, 0);
      f.stillT = 0;
      T.teleport(vip.x + 0.1, vip.z);
      const cash0 = f.cash.total;
      for (let i = 0; i < 80 && TS.state === 'live'; i++) {
        window.__fill(8);
        g.simulate(0.5);
      }
      const paid = f.cash.total - cash0;
      for (let i = 0; i < 40 && TS.judges.length; i++) g.simulate(0.25);
      return { far, farWhy, farRow, canMove, idleBlocked, started, banner, live, seated, servedStill, menu: TS.menu, end: TS.state, tastings: g.stats.tastings || 0, paid, bot, geos: geos.length, disposed };
    }, [E.tasting, FEST.hub, FEST.vipPad]);
    const tb = tasting.bot || {};
    check('Z5 봇: 시식회 예고 동안 코스에 없는 짐(스테이크)을 들었으면 먼저 내려놓고(사건 할 일 없음), 코스 요리만 들었거나 빈손이면 임금님 자리 발판으로', tb.state === 'warn' && tb.related && tb.related.why === 'festVip' && tb.stray === null && tb.strayNull === null, JSON.stringify(tb));
    check('Z5: 시식회는 섬에서도 최근 움직임이 있으면 예고한다', tasting.far === 'warn' && tasting.farRow === 'event' && tasting.farWhy === null, JSON.stringify(tasting));
    check('Z5: 새 시식회는 30초 넘게 서 있으면 미룬다', tasting.canMove && tasting.idleBlocked, JSON.stringify(tasting));
    check('Z5: 허브 안에서 움직이면 시작한다(배너 "임금님 시식회"), 섬 임금님과 심사 셋이 귀빈 자리에 앉는다', tasting.started !== 'off' && !!tasting.banner && tasting.live === 'live' && tasting.seated === 4, JSON.stringify(tasting));
    check('Z5: 임금님 자리 발판은 45초 넘게 서 있어도 접시를 낸다', tasting.servedStill > 0, JSON.stringify(tasting.servedStill));
    check('Z5: 열린 코스를 다 내면 넷 다 만점: 시식회 만점 1번, 값 ×payMult + tip이 연회 돈다발로', tasting.end === 'off' && tasting.tastings === 1 && tasting.paid >= E.tasting.tip, JSON.stringify(tasting));
    check('Z5: 심사위원이 떠나면 임금님 왕관의 지오메트리를 모두 해제한다', tasting.geos > 0 && tasting.disposed === tasting.geos, JSON.stringify([tasting.disposed, tasting.geos]));
    // 고래 스테이크를 집을 곳이 비면 띠가 고래 사슬 시작을 가리킨다: 고기 깔판(천막) → 든 고기는 화덕 넣는 칸 → 고기가 없으면 '고래고기가 없어요'
    const chain = await page.evaluate((N5) => {
      const g = window.tunaDock.game;
      const f = g.mods.fest;
      const M = g.mods.nation;
      M.oven.out.clear((m) => g.pools.release(m));
      M.oven.in.clear((m) => g.pools.release(m));
      M.heap.stack.clear((m) => g.pools.release(m));
      const none = f.chainOf('whalesteak');
      for (let i = 0; i < 4; i++) M.heap.stack.add(g.pools.take('whalemeat', false), { instant: true });
      const heap = f.chainOf('whalesteak');
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      const m = g.pools.take('whalemeat', false);
      g.scene.add(m);
      c.add(m, { instant: true });
      const hand = f.chainOf('whalesteak');
      c.clear((x) => g.pools.release(x));
      return { none, heap, hand, cook: !!M.oven.cook, heapStand: N5.heapStand, inStand: N5.ovenInStand };
    }, NATION);
    const same = (a, b) => !!a && !!b && Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
    check('Z5 시식회 빈 사슬(ux8): 고기가 없으면 "고래고기가 없어요", 깔판에 고기가 있으면 천막, 고기를 들었으면 화덕 넣는 칸을 가리킨다', chain.none.text === '고래고기가 없어요' && (chain.cook || (same(chain.heap.at, chain.heapStand) && /천막/.test(chain.heap.text))) && same(chain.hand.at, chain.inStand), JSON.stringify(chain));
    const miss = await page.evaluate(([hub]) => {
      const T = window.tunaDock;
      const g = T.game;
      const f = g.mods.fest;
      const TS = f.tasting;
      g.simulate(30);
      T.teleport(hub[0], hub[1]);
      g.simulate(0.2);
      T.teleport(hub[0] + 0.4, hub[1]);
      TS.t = 0.1;
      for (let i = 0; i < 40 && TS.state === 'off'; i++) g.simulate(0.25);
      const s0 = TS.state;
      // 발판에 안 선다
      for (let i = 0; i < 400 && TS.state !== 'off'; i++) {
        g.simulate(0.5);
        T.teleport(hub[0] + (i % 2 ? 0.4 : 0), hub[1]);
      }
      return { s0, end: TS.state, missed: g.stats.tastingsMissed || 0, tastings: g.stats.tastings || 0, toast: (window.__toasts || []).find((x) => /돌아갔어요/.test(x[0])) || null };
    }, [FEST.hub]);
    check('Z5: 발판에 서지 않으면 시간이 다 돼 놓친 시식회(못 채운 시식회 +1, 만점은 그대로)', miss.s0 !== 'off' && miss.end === 'off' && miss.missed === 1 && miss.tastings === 1 && !!miss.toast, JSON.stringify(miss));

    // 할 일 줄과 깃발: 시식회가 없을 때 대왕 참치 → 작살, 선반에 통구이가 있으면 차림대로, 마지막 줄은 통구이 손님 n/끝 조건.
    // 차림대 놓는 칸 깃발은 손으로 들고 올 코스(고래 스테이크 · 통구이), 통구이 선반 깃발은 통구이
    const rows = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const f = g.mods.fest;
      const G = g.giant;
      const keep = G.state;
      G.state = 'on';
      const giant = f.todo();
      G.state = keep;
      const R = f.roast;
      R.shelf.clear((m) => g.pools.release(m));
      for (let i = 0; i < R.reserve() + 3; i++) R.shelf.add(g.pools.take('roast', false), { instant: true });
      f.station.trays.roast.clear((m) => g.pools.release(m));
      const ready = f.todo();
      // 무대가 비어 있으면 다음 대왕 참치 시계(통구이의 재료), 시식회 시계는 통구이 손님 수와 따로(만점 n/3)
      const gt = G.t;
      G.t = 42;
      const timer = f.todo();
      G.t = gt;
      const kinds = (o) => {
        const v = typeof o.flag === 'function' ? o.flag() : o.flag;
        return Array.isArray(v) ? v.join() : v;
      };
      return { giant, ready, timer, station: kinds(f.station.sink), shelf: kinds(R.source), cart: !g.sinks.includes(f.station.cartSink) };
    });
    const last = (r) => r[r.length - 1] || {};
    check('Z7 할 일: 대왕 참치가 오면 "대왕 참치 · 작살", 선반 통구이가 시식회 몫보다 많으면 "통구이 → 연회 차림대"(선반), 마지막 줄 "통구이 손님 n/끝 조건"(3줄까지)', rows.giant.length <= 3 && rows.giant[0].text === '대왕 참치 · 작살' && rows.ready.some((r) => r.text === '통구이 → 연회 차림대' && r.at.join() === FEST.roast.stand.join()) && /^통구이 손님 \d+\/\d+$/.test(last(rows.ready).text) && rows.ready.length <= 3, JSON.stringify(rows));
    check('Z7 할 일: 통구이 무대가 비어 있으면 "다음 대왕 참치 m:ss", 시식회 시계 "시식회 m:ss 뒤 · 만점 n/3"은 통구이 손님 수와 따로(3줄까지)', rows.timer.length <= 3 && rows.timer.some((r) => r.text === '다음 대왕 참치 0:42' && r.state === 'run') && rows.timer.some((r) => /^시식회 \d+:\d\d 뒤 · 만점 \d+\/\d+$/.test(r.text)), JSON.stringify(rows.timer));
    check('Z7 깃발: 연회 차림대 놓는 칸은 고래 스테이크·통구이, 통구이 선반은 통구이, 고래 수레 칸은 플레이어 칸(g.sinks)이 아니다', rows.station === 'whalesteak,roast' && rows.shelf === 'roast' && rows.cart, JSON.stringify(rows));

    // 코스 셋: 셋을 다 먹은 손님은 잔을 들고 낸 값의 +bonus(연회 코스 보너스)
    const four = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const f = g.mods.fest;
      f.hookFeeds();
      const pays = [];
      const pay = f.pay.bind(f);
      f.pay = (total, from, kind, n) => (pays.push([kind, total]), pay(total, from, kind, n));
      // 지금 상의 연회가 끝나기를 기다리고(새 손님은 코스 셋), 쟁반을 늘 채운다
      const menus = [];
      const whale = [];
      const roastNeed = [];
      const floats = [];
      const ft = g.ui.floatText.bind(g.ui);
      g.ui.floatText = (at, text, ...r) => (floats.push(text), ft(at, text, ...r));
      // 앞 검사에서 고래·통구이가 없어 거른 채 앉아 있던 손님의 덤은 세지 않는다: 상마다 새 손님이 앉을 때까지 기다린 뒤부터 센다
      const fresh = new Set();
      for (let i = 0; i < 200 && fresh.size < f.tables.length; i++) {
        window.__fill(8);
        g.simulate(0.5);
        for (const t of f.tables) if (t.state === 'arrive') fresh.add(t);
      }
      pays.length = 0;
      floats.length = 0;
      for (let i = 0; i < 400; i++) {
        window.__fill(8);
        g.simulate(0.5);
        for (const t of f.tables) if (t.state === 'wait' && !menus.includes(t.menu.join())) menus.push(t.menu.join());
        for (const t of f.tables) if (t.state === 'wait' && t.menu[t.c] === 'whalesteak' && t.menu.length === 3) whale.push([t.guests, t.need]);
        for (const t of f.tables) if (t.state === 'wait' && t.menu[t.c] === 'roast') roastNeed.push([t.guests, t.need]);
        if (pays.some((p) => p[0] === 'course') && ['moduum', 'whalesteak', 'roast'].every((k) => pays.some((p) => p[0] === k))) break;
      }
      f.pay = pay;
      g.ui.floatText = ft;
      return { courses: f.courses(), menus, whale: whale.slice(-1)[0], roast: roastNeed.slice(-1)[0], fulls: floats.filter((t) => /명 코스 다 먹었어요/.test(t)), bonus: pays.filter((p) => p[0] === 'course').map((p) => p[1]), kinds: [...new Set(pays.map((p) => p[0]))] };
    });
    check('Z7: 코스는 셋(모둠 → 고래 스테이크 → 통구이), 새 손님부터', four.courses.join() === 'moduum,whalesteak,roast' && four.menus.includes('moduum,whalesteak,roast'), JSON.stringify(four));
    check('Z7: 통구이 코스는 그 상에 앉은 모든 손님이 받는다', four.roast && four.roast[1] === four.roast[0] && E.course.share.roast === 1, JSON.stringify(four.roast));
    check('Z7: 셋을 다 먹은 손님은 코스 보너스(+bonus)를 낸다', four.bonus.length > 0 && four.bonus[0] > 0 && ['moduum', 'whalesteak', 'roast'].every((k) => four.kinds.includes(k)), JSON.stringify(four));
    check('Z7: 고래 스테이크 코스는 상의 80%를 받고(8명 → 7접시), 그 몫을 다 받으면 못 받은 손님도 코스 보너스를 낸다', four.whale && four.whale[1] === Math.ceil(four.whale[0] * E.course.share.whalesteak) && four.whale[1] < four.whale[0] && four.fulls.some((t) => t.startsWith(`${four.whale[0]}명`)), JSON.stringify({ whale: four.whale, fulls: four.fulls }));
    // 걷기(tests/navmap.mjs와 같은 셈): 남은 6단계 해금(통구이 장인 포함)을 다 산 판에서 허브에서 걸어서
    // 통구이 선반 집는 칸 · 돌리기 발판 자리 · 임금님 자리 발판에 닿고, 캠프 ↔ 부두 길(z -6.25 줄)이 선반·장인 곁에서도 1.4 m 넘게 비어 있다.
    // 임금님 자리 발판은 ㄷ 안에서 집는·놓는 칸·돈다발과 겹치지 않고(서 있으면 엉뚱한 칸이 집고 놓는다) 귀빈 상과 한 화면(동서 9.4 m)
    const walk = await page.evaluate(([F, P]) => {
      const g = window.tunaDock.game;
      const f = g.mods.fest;
      if (!g.unlocked.has('roastmaster')) g.unlock('roastmaster', false);
      g.simulate(0.5);
      const cs = 0.25;
      const [X0, X1, Z0, Z1] = [-2, 14, -9, 11];
      const nx = Math.round((X1 - X0) / cs) + 1;
      const nz = Math.round((Z1 - Z0) / cs) + 1;
      const seen = new Uint8Array(nx * nz);
      const ok = (i, j) => g.walkable(X0 + i * cs, Z0 + j * cs, 0.38);
      const si = Math.round((F.hub[0] - X0) / cs);
      const sj = Math.round((F.hub[1] - Z0) / cs);
      const q = [[si, sj]];
      seen[sj * nx + si] = 1;
      while (q.length) {
        const [i, j] = q.pop();
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di;
          const b = j + dj;
          if (a < 0 || b < 0 || a >= nx || b >= nz || seen[b * nx + a] || !ok(a, b)) continue;
          seen[b * nx + a] = 1;
          q.push([a, b]);
        }
      }
      const reached = (fn) => {
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (seen[j * nx + i] && fn(X0 + i * cs, Z0 + j * cs)) return true;
        return false;
      };
      const R = F.roast;
      const V = F.vipPad;
      const inBox = (b, x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
      // 부두 길: 캠프(x 3.6)에서 시장 아치 앞(x 11.8)까지 z -6.25 줄의 점마다 반지름 0.7이 걸을 수 있나
      let lane = null;
      for (let x = 3.6; x <= 11.8 + 1e-6; x += 0.1) if (!g.walkable(x, -6.25, 0.7)) {
        lane = x.toFixed(2);
        break;
      }
      // 임금님 자리 발판 둥근 칸과 겹치는 집는·놓는 칸·돈다발
      const hit = (zone) => {
        if (zone.r != null) return Math.hypot(zone.x - V.x, zone.z - V.z) < zone.r + V.r;
        const cx = Math.max(zone.x0, Math.min(V.x, zone.x1));
        const cz = Math.max(zone.z0, Math.min(V.z, zone.z1));
        return Math.hypot(cx - V.x, cz - V.z) < V.r;
      };
      const over = [...g.sources.map((s) => ['src ' + s.kind, s.zone]), ...g.sinks.map((s) => ['sink ' + s.kind, s.zone]), ...g.cashPiles().map((c) => ['cash', c.zone])].filter(([, z]) => z && hit(z)).map(([n]) => n);
      return {
        master: !!f.roast.master,
        start: ok(si, sj),
        shelf: reached((x, z) => inBox(R.zone, x, z)),
        turn: reached((x, z) => Math.hypot(x - R.turn.x, z - R.turn.z) <= Math.min(0.3, R.turn.r)),
        vip: reached((x, z) => Math.hypot(x - V.x, z - V.z) <= 0.3),
        lane,
        over,
        inYard: V.x - V.r >= P.yard.x0 && V.x + V.r <= P.yard.x1 && V.z - V.r >= P.yard.z0 && V.z + V.r <= P.yard.z1,
        screen: Math.abs(V.x - F.vipTable.x) <= 9.4 - 1,
      };
    }, [FEST, PARTY]);
    check('Z7 걷기: 통구이 장인을 써도 허브에서 통구이 선반 집는 칸·돌리기 발판 자리에 걸어서 닿고, 캠프 ↔ 부두 길이 1.4 m 넘게 비어 있다', walk.master && walk.start && walk.shelf && walk.turn && walk.lane === null, JSON.stringify(walk));
    check('Z7 걷기: 임금님 자리 발판은 ㄷ 안에서 걸어서 닿고, 집는·놓는 칸·돈다발과 겹치지 않으며 귀빈 상과 한 화면', walk.vip && walk.inYard && walk.screen && walk.over.length === 0, JSON.stringify(walk));

    // 대연회: 끝 패드는 1단계 축제 자리. 돈을 25·50·75% 넣으면 축제 고리(다리 → 마을 → 항구)에 만국기, 열면 행진·배·불꽃, 완성 카드
    const fin = await page.evaluate(([F, N]) => {
      const T = window.tunaDock;
      const g = T.game;
      const f = g.mods.fest;
      if (!g.unlocked.has('roastmaster')) g.unlock('roastmaster', false);
      g.unlock('banquetlane', false);
      g.simulate(0.5);
      const fp = g.padById.get('banquet');
      const need = fp.def.needs;
      g.stats.roastFed = Math.max(g.stats.roastFed || 0, need.roastFed);
      g.stats.tastings = Math.max(g.stats.tastings || 0, need.tastings);
      const mp = g.mastery.byId.course;
      // 뼈 국 그릇(Lv.2)도 함께 보도록 끝 조건이 Lv.1이어도 Lv.2까지 올린다
      mp.setLevel(2);
      g.stats.royals6 = need.royals;
      g.mastery.apply('course', false);
      g.simulate(0.3);
      // 6단계에는 시식회만 열린다. 대연회 뒤에는 손님 배도 돌아오고 파티 타임은 계속 쉰다.
      const dirs = () => [g.mods.party && g.mods.party.partyTime, g.mods.nation && g.mods.nation.fleet, f.tasting].map((D) => (D ? D.retired : null));
      const pre = { vis: fp.visible, at: [fp.x, fp.z], deco: Object.keys(f.deco).length, bowls: f.bowls.visible, lv: f.lv, ret: dirs() };
      const w = g.whale;
      const tray = f.station.trays.roast;
      const before = tray.count;
      const dispatchT = f.station.dispatchT;
      f.station.dispatchT = 1;
      w.start();
      const guest = w.guest;
      const guestSave = g.serialize();
      w.beginSpout();
      f.update(0, g.stats.time);
      const guestRoasts = tray.count - before;
      w.rest();
      w.start(true);
      w.beginSpout();
      f.update(0, g.stats.time);
      const laterRoasts = tray.count - before - guestRoasts;
      w.rest();
      w.t = 1e9;
      f.station.dispatchT = dispatchT;
      g.addMoney(fp.def.cost * 2);
      T.teleport(fp.x, fp.z);
      const seen = [];
      for (let i = 0; i < 400 && !g.unlocked.has('banquet'); i++) {
        g.simulate(0.05);
        const k = Object.keys(f.deco).length;
        if (!seen.includes(k)) seen.push(k);
      }
      const showcase = g.showcase;
      g.simulate(1);
      const now = { opened: g.unlocked.has('banquet'), parade: f.parade ? f.parade.length : 0, fleet: f.fleet ? f.fleet.boats.length : 0, fireworks: f.burstQ.length, sweep: !!f.sweep, showcase, ret: dirs() };
      g.simulate(8);
      const card = document.getElementById('finale6');
      const cardState = card ? { hidden: card.hidden, text: card.textContent.replace(/\s+/g, ' ') } : null;
      const cont = document.getElementById('btn-continue6');
      if (card && !card.hidden && cont) cont.click();
      const fleet = g.mods.nation.fleet;
      const clocks = [fleet, f.tasting].map((D) => ({ finite: Number.isFinite(D.t), retired: D.retired, state: D.state }));
      // 대연회 전까지 물러나 있던 손님 배가 실제로 다시 오는지 본다: 나라 허브 곁에 있는 셈 치고(alwaysPresent) 시계를 당긴다.
      f.tasting.t = 1e9;
      T.teleport(...N.hub);
      g.alwaysPresent = true;
      const fleetWasOff = fleet.state === 'off';
      fleet.t = Math.min(fleet.t, 1);
      for (let i = 0; i < 1200 && !fleet.live; i++) g.simulate(0.1);
      const fleetLive = fleetWasOff && fleet.live;
      g.alwaysPresent = false;
      const P = g.mods.party.partyTime;
      const resumed = { clocks, fleetLive, fleet: fleet.state, tasting: f.tasting.state, party: { retired: P.retired, state: P.state } };
      return { pre, seen, now, resumed, card: cardState, done: g.stageDone(6), atFestival: fp.x === F.finale[0] && fp.z === F.finale[1], guest, guestSave, guestRoasts, laterRoasts };
    }, [FEST, NATION]);
    check('Z8: 대연회 패드는 1단계 참치 축제 자리 (0.4, 1.6)에 뜬다', fin.pre.vis && fin.atFestival, JSON.stringify(fin.pre));
    check('Z8: 배웅 고래를 이긴 뒤 황금 통구이가 한 번만 온다', fin.guest && fin.guestRoasts === E.goldCourse && fin.laterRoasts === 0, JSON.stringify([fin.guest, fin.guestRoasts, fin.laterRoasts]));
    check('Z8: 6단계에는 시식회만 열리고, 대연회 뒤에는 손님 배도 돌아온다(파티 타임은 계속 쉰다)', fin.pre.ret.join() === 'true,true,false' && fin.now.ret.join() === 'true,false,false', JSON.stringify({ pre: fin.pre.ret, now: fin.now.ret }));
    check('Z8: 코스 강화 Lv.2면 자리마다 뼈 국 그릇', fin.pre.bowls && fin.pre.lv >= 2, JSON.stringify(fin.pre));
    const r = fin.resumed;
    check('Z8: 대연회 뒤 손님 배가 다시 오고 시식회 시계도 돈다(파티 타임은 계속 쉰다)', r.clocks.every((D) => D.finite && !D.retired) && r.fleetLive && r.party.retired === true && r.party.state === 'off', JSON.stringify(r));
    check('Z8: 끝 패드에 돈을 넣는 동안 25·50·75%마다 축제 고리에 만국기가 하나씩(다리 → 마을 → 항구)', fin.seen.join() === '0,1,2,3', JSON.stringify(fin.seen));
    check('Z8: 대연회를 열면 1~6단계 손님 행진, 만선기 배 셋, 불꽃(동작 줄이기면 화면이 왕의 길을 훑지 않는다)', fin.now.opened && fin.now.parade >= 12 && fin.now.fleet === 3 && fin.now.fireworks > 0 && !fin.now.sweep && !fin.now.showcase, JSON.stringify(fin.now));
    check('Z8: 6단계 끝: 완성 카드 "참치랜드 완성!"에 통구이 손님·시식 만점(config CARD_FEST 줄)', fin.done && fin.card && !fin.card.hidden && /참치랜드 완성/.test(fin.card.text) && CARD_ROWS.every((l) => fin.card.text.includes(l)), JSON.stringify(fin.card && fin.card.text.slice(0, 160)));
    const royal = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const R = g.kingdom.royal;
      const H = g.harbor;
      const canbox = H.packer.source;
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      R.setMenu(6);
      R.state = 'wait';
      const orders = { ...R.remaining };
      const sources = R.pickupSources();
      const prices = ['otoro', 'canbox', 'whalesteak', 'moduum'].map((kind) => {
        const m = { userData: { kind, gold: false } };
        return [g.salePrice(m), g.dishPrice(m)];
      });
      return { orders, shelf: sources.includes(canbox) && canbox.canTake(), pallet: sources.includes(H.pallet.source) && H.pallet.source.canTake(), prices };
    });
    check('Z8: 6단계 행차는 대뱃살·참치캔·고래 스테이크를 받고, 참치캔 선반과 깔판 양쪽에서 집을 수 있다',
      JSON.stringify(royal.orders) === JSON.stringify(ECON.kingdom.royalMenus[6].dishes) && royal.shelf && royal.pallet, JSON.stringify(royal));
    check('Z8: 6단계의 일반 판매에서만 단계 차이만큼 감가',
      royal.prices.every(([sold, full], i) => sold === Math.round(full * [0.35, 1, 1, 0.5][i])), JSON.stringify(royal.prices));
    const he = await page.evaluate(() => window.tunaDock.game.hookErrors || 0);
    check('Z9: 모듈 훅 오류 없음 · 콘솔 에러 없음', he === 0 && errors.length === 0, `${he} ${errors.slice(0, 3).join(' | ')}`);
    await ctx.close();

    const reload = await open('?nofx&fixed', `
      const key = 'tuna-camp-save-v1';
      if (!localStorage.getItem(key)) localStorage.setItem(key, ${JSON.stringify(JSON.stringify(fin.guestSave))});
    `);
    const winGold = () => {
      const g = window.tunaDock.game;
      g.ui.headless = true;
      const f = g.mods.fest;
      const w = g.whale;
      const resumed = w.state === 'off' && w.guestDone && !w.guest;
      const tray = f.station.trays.roast;
      const before = tray.count;
      f.station.dispatchT = 1;
      w.start(true);
      w.beginSpout();
      f.update(0, g.stats.time);
      w.rest();
      return { resumed, roasts: tray.count - before };
    };
    await reload.page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    const first = await reload.page.evaluate(winGold);
    const saved = await reload.page.evaluate(() => {
      const T = window.tunaDock;
      T.start();
      T.game.paused = true;
      return T.game.save();
    });
    await reload.page.reload({ waitUntil: 'domcontentloaded' });
    await reload.page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    const second = await reload.page.evaluate(winGold);
    check('Z8: 배웅 도중 다시 열면 다음 황금 고래만 통구이를 주고, 저장 뒤 다시 열어도 한 번뿐이다', saved && first.resumed && first.roasts === E.goldCourse && second.roasts === 0, JSON.stringify({ first, second }));
    await reload.ctx.close();
  }

  // ───── 2. 끝 조건(통구이 손님) · 시식회 차림 · 접시대·고래 수레 훅 ─────
  {
    const { ctx, page } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(JUMP6);
    const result = await page.evaluate(({ vip, ET }) => {
      const T = window.tunaDock;
      const g = T.game;
      // 고래 수레 훅이 받는 것을 본다: 문을 사며 Fest.hookFeeds가 건넨 함수
      const N = g.mods.nation;
      let cartFn = null;
      const setCart = N.setCartTarget;
      if (typeof setCart === 'function') N.setCartTarget = (fn) => ((cartFn = fn), setCart.call(N, fn));
      for (const id of ['festgate', 'roaststage', 'tasting']) g.unlock(id, false);
      if (typeof setCart === 'function') N.setCartTarget = setCart;
      const f = g.mods.fest;
      const P4 = g.mods.party;
      const feeds = {
        platterSource: !!(P4.table && P4.table.source),
        platterPick: !!(P4.table && g.sources.includes(P4.table.source)),
        outlet: typeof P4.setOutlet === 'function' && P4.windowStack('moduum') === f.station.trays.moduum,
        cart: typeof setCart === 'function' && !!cartFn && cartFn() === f.station.cartSink && N.cartSink() === f.station.cartSink,
        cartSink: f.station.cartSink.kind === 'whalesteak' && f.station.cartSink.key === f.station.trays.whalesteak,
      };
      const fill = (stack, kind, n) => {
        while (stack.count < n) stack.add(g.pools.take(kind, false), { instant: true });
      };
      const clear = (stack) => stack.clear((m) => g.pools.release(m));
      for (const stack of Object.values(f.station.trays)) clear(stack);
      for (let i = 0; i < 60 && !f.tables.every((t) => t.state === 'wait' && t.guests > 0); i++) g.simulate(0.25);
      const guests = f.tables.reduce((n, t) => n + t.guests, 0);
      const before = (g.stats.feasted || 0) + (g.stats.roastFed || 0);
      for (const t of f.tables) while (t.state === 'wait') t.skipCourse();
      const unserved = { guests, counted: (g.stats.feasted || 0) + (g.stats.roastFed || 0) - before };
      // 통구이를 먹은 손님만 끝 조건에 센다: 한 상은 모둠만, 한 상은 통구이 세 접시
      for (let i = 0; i < 80 && !f.tables.every((t) => t.state === 'wait' && t.guests > 0); i++) g.simulate(0.25);
      const [A, B] = f.tables;
      const fe0 = g.stats.roastFed || 0;
      const fa0 = g.stats.feasted || 0;
      for (const s of A.seats) if (s.guest) s.ate = 1;
      A.leave();
      const fe1 = g.stats.roastFed || 0;
      const fa1 = g.stats.feasted || 0;
      B.menu = ['roast'];
      B.c = 0;
      B.state = 'eat';
      B.need = 3;
      B.got = 0;
      for (const s of B.seats) {
        if (!s.guest || B.got >= 3) continue;
        s.dish = g.pools.take('roast', false);
        g.scene.add(s.dish);
        B.got++;
      }
      B.finishCourse();
      const roastEaters = { moduumOnly: fe1 - fe0, roast: (g.stats.roastFed || 0) - fe1, state: B.state, ateA: fa1 - fa0, guestsA: A.guests, ateB: (g.stats.feasted || 0) - fa1 };

      // 시식회 차림의 고래 스테이크는 심사위원 수만큼 있어야 넣는다.
      const TS = f.tasting;
      const R = f.roast;
      const whaleStacks = [N.oven.out, N.oven.in, N.heap.stack, f.station.trays.whalesteak];
      for (const st of whaleStacks) clear(st);
      if (N.cart) clear(N.cart.h.carry);
      clear(g.player.carry);
      clear(R.shelf);
      clear(f.station.trays.roast);
      // 차림만 보는 시작(심사위원을 부르지 않는다)
      const probe = () => {
        TS.state = 'off';
        TS.onWarn = () => {};
        TS.start();
        delete TS.onWarn;
        TS.state = 'off';
        return TS.menu.join();
      };
      const menuBare = probe();
      TS.state = 'off';
      TS.start();
      const menuNo = TS.menu.join();
      TS.goLive();
      for (const J of TS.judges) J.served.add('moduum');
      const G = g.giant;
      const giantT = G.t;
      G.t = 42;
      const waitHint = { ...f.eventStep() };
      const missed = g.stats.tastingsMissed;
      g.stats.tastingsMissed = 1;
      const clockRows = () => f.todo().filter((r) => r.text.includes('다음 대왕 참치'));
      const later = clockRows();
      G.t = -1;
      const overdue = clockRows();
      G.t = 600;
      const far = clockRows();
      g.stats.tastingsMissed = missed;
      G.state = 'warn';
      const harpoonHint = { ...f.eventStep() };
      G.state = 'off';
      G.t = giantT;
      for (const J of TS.judges) J.served.clear();
      fill(R.shelf, 'roast', f.vipSeats.length);
      for (const J of TS.judges) J.seated = true;
      T.teleport(vip.x, vip.z);
      for (const k of ['moduum', 'roast']) fill(f.station.trays[k], k, TS.judges.length);
      const readyHint = f.eventStep().at;
      const fullBefore = g.stats.tastings || 0;
      for (let i = 0; i < 60 && TS.live; i++) TS.update(0.2, i * 0.2);
      const full = (g.stats.tastings || 0) - fullBefore;
      const ready = TS.judges.map((J) => [...J.served].sort().join());
      fill(R.shelf, 'roast', f.vipSeats.length);
      fill(f.station.trays.whalesteak, 'whalesteak', 1);
      const menuShort = probe();
      fill(f.station.trays.whalesteak, 'whalesteak', f.vipSeats.length - 1);
      const flying = g.pools.take('whalesteak', false);
      f.station.flying.add(flying);
      const tableStock = f.stockOf('whalesteak');
      const menuFlying = probe();
      f.station.flying.delete(flying);
      g.pools.release(flying);
      fill(f.station.trays.whalesteak, 'whalesteak', f.vipSeats.length);
      TS.state = 'off';
      TS.start();
      const menuWhale = TS.menu.join();
      // 놓친 다음(pity.after번 내리)은 통구이를 뺀다: 배너가 미리 말한다
      const nb = (window.__banners || []).length;
      TS.missRun = ET.pity.after;
      const menuEased = probe();
      const easedSub = ((window.__banners || []).slice(nb).find((b) => /시식회/.test(b.title)) || {}).sub || null;
      TS.missRun = 0;
      // 놓친 알림 아랫줄: 처음 모자란 코스와 다음엔 어떻게 되나
      const keepJ = TS.judges;
      const keepM = TS.menu;
      TS.judges = [0, 1, 2, 3].map((i) => ({ served: new Set(i ? ['moduum'] : ['moduum', 'roast']) }));
      TS.menu = ['moduum', 'roast'];
      const missRoast = TS.missLine();
      TS.menu = ['moduum'];
      TS.judges = [0, 1, 2, 3].map(() => ({ served: new Set(['moduum']) }));
      const missTime = TS.missLine();
      TS.judges = keepJ;
      TS.menu = keepM;
      return { feeds, unserved, roastEaters, menuBare, menuNo, menuShort, menuFlying, tableStock, menuWhale, menuEased, easedSub, missRoast, missTime, ready, readyHint, waitHint, harpoonHint, clocks: { later, overdue, far }, full };
    }, { vip: FEST.vipPad, ET: E.tasting });
    const vipAt = [FEST.vipPad.x, FEST.vipPad.z].join();
    check('Z7: 한 접시도 못 받은 손님은 대연회 조건에 안 센다', result.unserved.guests > 0 && result.unserved.counted === 0, JSON.stringify(result.unserved));
    check('Z7: 대연회 조건(roastFed)은 통구이를 먹은 손님만 센다(모둠만 먹은 상 0, 통구이 세 접시 3), 연회 손님(feasted)은 한 접시라도 먹은 손님', result.roastEaters.moduumOnly === 0 && result.roastEaters.roast === 3 && result.roastEaters.state === 'leave' && result.roastEaters.ateA === result.roastEaters.guestsA && result.roastEaters.ateB === 3, JSON.stringify(result.roastEaters));
    check('Z7: 시식회 차림은 고래가 없으면 모둠·통구이 둘이고 그 둘을 다 내면 만점, 고래 스테이크가 넷이면 셋, 하나뿐이면 빼고, 통구이는 선반이 비어도 넣는다(시식회 동안 굽고 나른다)', result.menuBare === 'moduum,roast' && result.menuNo === 'moduum,roast' && result.ready.length === 4 && result.ready.every((r) => r === 'moduum,roast') && result.full === 1 && result.menuShort === 'moduum,roast' && result.menuWhale === 'moduum,whalesteak,roast', JSON.stringify(result));
    check('Z7: 연회 상으로 날아가는 네 번째 고래 스테이크는 시식회 차림에 세지 않는다', result.tableStock === E.tasting.wants[0] && result.menuFlying === 'moduum,roast', JSON.stringify([result.tableStock, result.menuFlying]));
    check('Z7: 놓친 다음 시식회(tasting.pity.after)는 통구이를 빼고 배너가 미리 말한다', result.menuEased === 'moduum,whalesteak' && /통구이 없이/.test(result.easedSub || ''), JSON.stringify({ menuEased: result.menuEased, easedSub: result.easedSub }));
    check('Z7: 놓친 시식회 알림은 처음 모자란 코스를 말하고, 통구이를 뺄 차례면 미리 말한다("통구이가 모자랐어요 · 다음엔 통구이를 빼요")', result.missRoast === '통구이가 모자랐어요 · 다음엔 통구이를 빼요' && result.missTime === '시간이 모자랐어요 · 다음 시식회를 기다려요', JSON.stringify({ missRoast: result.missRoast, missTime: result.missTime }));
    check('Z7: 시식회 안내는 준비된 요리가 있으면 임금님 자리 발판으로', result.readyHint.join() === vipAt, JSON.stringify(result.readyHint));
    check('Z7: 첫 시식회 통구이 안내에 대왕 참치 시계가 나오고, 대왕 참치가 오면 작살 발판을 가리킨다', result.waitHint.key === 'ft4' && result.waitHint.text.endsWith('다음 대왕 참치 0:42') && result.waitHint.at === null && result.harpoonHint.at?.join() === HARPOONS.main.pos.join(), JSON.stringify([result.waitHint, result.harpoonHint]));
    const { later, overdue, far } = result.clocks;
    check('Z7: 다음 시식회에도 대왕 참치 시계는 한 줄이고, 대기가 길거나 시계가 다 됐으면 숨긴다', later.length === 1 && later[0].state === 'event' && overdue.length === 0 && far.length === 0, JSON.stringify(result.clocks));
    check('Z7: 문을 사면 모둠 접시대 꺼내는 칸은 집는 곳이 아니고(지나가며 모둠이 실리지 않는다), 접시대는 모둠 쟁반으로·고래 수레는 차림대 고래 칸으로(C5 훅이 있으면)', result.feeds.platterSource && !result.feeds.platterPick && result.feeds.outlet && result.feeds.cart && result.feeds.cartSink, JSON.stringify(result.feeds));

    // 손님 배 예고 동안 깔판 · 시식회 고래 몫 · 떠날 때 정한 썰매 주문 · 봇 통구이 되돌리기
    const four = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const f = g.mods.fest;
      const N = g.mods.nation;
      const out = {};
      const fill = (stack, kind, n) => {
        while (stack.count < n) stack.add(g.pools.take(kind, false), { instant: true });
      };
      // 손님 배가 참치캔을 바라며 오는 중(예고)이면 부두 깔판이 참치캔을 받지 않는다
      const H = g.harbor;
      const FL = N.fleet;
      const keepFleet = { state: FL.state, ships: FL.ships.map((x) => [x.order, x.got]) };
      FL.ships[0].order = { canbox: 3 };
      FL.ships[0].got = {};
      FL.state = 'warn';
      out.pallet = { kind: H.kind, warn: H.pallet.sink.accepts('canbox'), cargo: !!H.ship && H.ship.wants() };
      FL.state = 'off';
      out.pallet.off = H.pallet.sink.accepts('canbox');
      FL.state = keepFleet.state;
      FL.ships.forEach((x, i) => ([x.order, x.got] = keepFleet.ships[i]));
      // 시식회는 아무 차례로나 먹는다: 모둠만 받은 심사위원도 화덕이 고래 스테이크 몫으로 남긴다
      const TS = f.tasting;
      const keepT = { state: TS.state, menu: TS.menu, served: TS.judges.map((J) => J.served), busy: TS.judges.map((J) => J.busy) };
      TS.state = 'off';
      const owed0 = N.steakOwed();
      TS.state = 'live';
      TS.menu = ['moduum', 'whalesteak', 'roast'];
      TS.judges.forEach((J, i) => {
        J.served = new Set(i === 0 ? ['moduum'] : i === 1 ? ['whalesteak'] : []);
        J.busy = false;
      });
      out.owed = { judges: TS.judges.length, extra: N.steakOwed() - owed0 };
      TS.state = keepT.state;
      TS.menu = keepT.menu;
      TS.judges.forEach((J, i) => {
        J.served = keepT.served[i];
        J.busy = keepT.busy[i];
      });
      // 봇: 놓을 곳 없는 통구이는 통구이 선반에 되돌린다
      const R = f.roast;
      const ca = R.back.canAccept;
      const cw = f.courseWanted;
      R.back.canAccept = () => true;
      f.courseWanted = () => false;
      out.bot = f.botIntents({ intent: null }, 'carry', 'roast', true);
      out.backStand = R.back.stand;
      R.back.canAccept = ca;
      f.courseWanted = cw;
      return out;
    });
    check('Z7: 손님 배가 참치캔을 바라며 오는 10초 동안 부두 깔판은 참치캔을 받지 않는다(배가 닿으면 화물선 칸에서 배로)', four.pallet.kind === 'canbox' && four.pallet.warn === false && four.pallet.off === !four.pallet.cargo, JSON.stringify(four.pallet));
    check('Z7: 시식회 고래 스테이크 몫은 아직 고래를 안 받은 심사위원 모두(모둠만 받은 심사위원도)', four.owed.extra === four.owed.judges - 1, JSON.stringify(four.owed));
    check('Z7: 봇은 놓을 곳 없는 통구이를 통구이 선반에 되돌린다', four.bot && four.bot.why === 'festRoastBack' && four.bot.x === four.backStand[0] && four.bot.z === four.backStand[1], JSON.stringify({ bot: four.bot, at: four.backStand }));
    await ctx.close();
  }

  // ───── 2b. 문을 살 때 달리던 사슬: 손님 배 C 모둠 주문 끊기 · 동쪽 막대로 가던 고래 수레 · 접시대와 수레가 차림대로 나른다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(JUMP6);
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const N = g.mods.nation;
      const P4 = g.mods.party;
      const O = N.oven;
      const h = N.cart && N.cart.h;
      const fill = (st, k, n) => {
        while (st.count < n) {
          const m = g.pools.take(k, false);
          g.scene.add(m);
          st.add(m, { instant: true });
        }
      };
      const clear = (st) => st && st.clear((m) => g.pools.release(m));
      const out = { cart: !!h };
      if (!h) return out;
      // 손님 배가 머무는 동안 문을 산다: 배 C의 모둠 주문은 실은 만큼으로 끊기고, 깃발이 내려가고, 접시대 꺼내는 칸이 그 몫을 붙들지 않는다
      const F = N.fleet;
      F.state = 'off';
      F.start();
      F.goLive();
      const C = F.ships[2];
      out.fleetPre = { came: C.came, owed: F.owed('moduum'), keep: P4.handKeep('moduum') };
      // 고래 수레가 ㄷ 동쪽 막대(B 창)로 스테이크를 싣고 떠난 뒤에 문을 산다
      const B = N.partySink();
      out.toB = !!B;
      if (B) clear(B.key);
      fill(O.out, 'whalesteak', O.out.capacity);
      for (let i = 0; i < 300 && !(h.state === 'toSink' && h.carry.count > 0); i++) g.simulate(0.1);
      out.loaded = h.carry.count;
      out.headed = B ? h.sink.stand === B.stand : false;
      g.unlock('festgate', false);
      const f = g.mods.fest;
      out.fleetPost = { owed: F.owed('moduum'), flag: F.sinks[2].flag().join(), keep: P4.handKeep('moduum'), need: F.need };
      F.state = 'off';
      F.t = 1e9;
      // 상이 쟁반을 비우는 것과 상관없이 세도록 놓는 수를 센다(수레는 차림대 고래 칸의 push, 접시대는 모둠 쟁반의 add)
      const whale = f.station.trays.whalesteak;
      const mod = f.station.trays.moduum;
      clear(whale);
      clear(mod);
      const adds = { whalesteak: 0, moduum: 0 };
      const push = f.station.cartSink.push;
      f.station.cartSink.push = (m) => (adds.whalesteak++, push(m));
      const add = mod.add.bind(mod);
      mod.add = (...a) => (adds.moduum++, add(...a));
      const B0 = B ? B.key.count : 0;
      for (let i = 0; i < 400 && h.carry.count > 0; i++) g.simulate(0.2);
      out.switched = { left: h.carry.count, tray: adds.whalesteak, toB: B ? B.key.count - B0 : 0, state: h.state };
      // 접시대 꺼내는 칸의 모둠은 모둠 쟁반으로 미끄러진다
      const Tb = P4.table;
      clear(Tb.out);
      fill(Tb.out, 'moduum', 4);
      for (let i = 0; i < 40 && Tb.out.count > 0; i++) g.simulate(0.25);
      out.platter = { left: Tb.out.count, tray: adds.moduum };
      // 받는 곳(차림대 고래 칸)이 계속 못 받으면 수레는 cart.stall초 뒤 든 접시를 화덕 꺼내는 칸에 되돌린다
      clear(O.out);
      fill(O.out, 'whalesteak', O.out.capacity);
      clear(whale);
      for (let i = 0; i < 600 && !(h.state === 'toSink' && h.carry.count > 0); i++) g.simulate(0.1);
      const carried = h.carry.count;
      const sk = f.station.cartSink;
      const can = sk.canAccept;
      sk.canAccept = () => false;
      clear(O.out);
      for (let i = 0; i < 600 && h.carry.count > 0; i++) g.simulate(0.2);
      sk.canAccept = can;
      out.stalled = { carried, left: h.carry.count, back: O.out.count };
      return out;
    });
    check('Z7 이음: 손님 배가 머무는 동안 6단계 문을 사면 배 C의 모둠 주문은 실은 만큼으로 끊기고(깃발 없음) 접시대 꺼내는 칸이 그 몫을 붙들지 않는다', r.cart && r.fleetPre.came && r.fleetPre.owed > 0 && r.fleetPre.keep > 0 && r.fleetPost.owed === 0 && r.fleetPost.flag === '' && r.fleetPost.keep === 0, JSON.stringify(r));
    check('Z7 이음: ㄷ 동쪽 막대로 스테이크를 싣고 가던 고래 수레는 문을 산 뒤 차림대 고래 칸으로 돌려 다 내려놓는다(닫힌 B 창에 놓지 않고 서 있지 않는다)', r.toB && r.headed && r.loaded > 0 && r.switched.left === 0 && r.switched.tray === r.loaded && r.switched.toB === 0, JSON.stringify(r));
    check('Z7 이음: 모둠 접시대 꺼내는 칸의 모둠은 차림대 모둠 쟁반으로 미끄러진다(C5 훅)', r.platter.left === 0 && r.platter.tray >= 4, JSON.stringify(r.platter));
    check('Z7 이음: 차림대가 계속 못 받으면 고래 수레는 든 스테이크를 화덕 꺼내는 칸에 되돌린다', r.stalled.carried > 0 && r.stalled.left === 0 && r.stalled.back >= r.stalled.carried, JSON.stringify(r.stalled));
    check('Z7 이음: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 3. 저장·불러오기 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(JUMP6);
    await page.evaluate(FILL);
    const saved = await page.evaluate(([hub, vip]) => {
      const T = window.tunaDock;
      const g = T.game;
      for (const id of ['festgate', 'roaststage', 'tasting']) g.unlock(id, false);
      g.simulate(0.3);
      const f = g.mods.fest;
      // 손님이 앉고 한 상에 접시가 놓인 채(값을 아직 안 냈다)
      for (let i = 0; i < 60 && !f.tables.every((t) => t.state === 'wait'); i++) g.simulate(0.5);
      window.__fill(3);
      g.simulate(1.5);
      // (상 위 접시는 저장 직전에 다시 센다)
      // 통구이를 굽는 중
      g.giant.onCatch(g.giant.land.clone());
      g.simulate(4);
      // 시식회가 와 있다(끊긴다)
      T.teleport(hub[0], hub[1]);
      g.simulate(0.2);
      T.teleport(hub[0] + 0.3, hub[1]);
      f.tasting.t = 0.1;
      for (let i = 0; i < 40 && f.tasting.state === 'off'; i++) g.simulate(0.25);
      const TS = f.tasting;
      TS.goLive();
      for (const J of TS.judges) J.seated = true;
      window.__fill(3);
      T.teleport(vip.x, vip.z);
      TS.pull();
      const eaten = f.coursePrice(TS.judges.find((J) => J.dish).dish);
      TS.update(TS.cfg.eat, g.stats.time);
      f.cash.addBill(23456, f.cash.group.position, 0, true);
      const trays = {};
      for (const k of f.courses()) trays[k] = f.station.trays[k].count;
      const d = JSON.parse(JSON.stringify(g.serialize()));
      const seated = f.tables.reduce((a, t) => a + t.seats.filter((s) => s.dish).length, 0);
      const pending = TS.judges.filter((J) => J.dish).length;
      return {
        d,
        want: { trays, onTables: seated + f.station.flying.size, pending, eaten, roast: [f.roast.state, Math.round(f.roast.p * 1000) / 1000, f.roast.left], shelf: f.roast.shelf.count, tasting: TS.state, missed: g.stats.tastingsMissed || 0, cash: f.cash.total, money: g.money, revenue: g.stats.revenue, festRevenue: g.stats.festRevenue || 0 },
      };
    }, [FEST.hub, FEST.vipPad]);
    await ctx.close();
    // 옛 저장(없앤 축제 썰매)의 값을 안 낸 요리: 기다리던 썰매 짐 가운데 모둠 2는 쟁반으로(김밥은 말이대 꺼내는 칸: 아래 old)
    const fm = saved.d.mods.fest;
    fm.sled = { t: 30, visits: 2, open: { need: { moduum: 3, kimbap: 2 }, tLeft: 40, gold: 0, bed: [['moduum', 0], ['moduum', 0], ['kimbap', 0]] } };
    const b = await open('?nofx&fixed', `
      const key = 'tuna-camp-save-v1';
      if (!localStorage.getItem(key)) localStorage.setItem(key, ${JSON.stringify(JSON.stringify(saved.d))});
    `);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const back = await b.page.evaluate(() => {
      const g = window.tunaDock.game;
      const f = g.mods.fest;
      if (!f) return { fest: false };
      const trays = {};
      for (const k of f.courses()) trays[k] = f.station.trays[k].count;
      const out = {
        fest: true,
        trays,
        roast: [f.roast.state, Math.round(f.roast.p * 1000) / 1000, f.roast.left],
        shelf: f.roast.shelf.count,
        tasting: f.tasting.state,
        missed: g.stats.tastingsMissed || 0,
        cash: f.cash.total,
        money: g.money,
        revenue: g.stats.revenue,
        festRevenue: g.stats.festRevenue || 0,
        lanterns: f.litN === f.lanternPts.length,
      };
      // 옛 저장 모듈 칸만 다시 읽는다(섬 카운터는 혼자 채워지므로 비우고 센다): 대뱃살 셋 → 섬 대뱃살 카운터, 썰매 짐 김밥 → 말이대 꺼내는 칸
      const release = (m) => g.pools.release(m);
      const bar = g.kingdom.bar.shop.stack;
      const ro = g.mods.party.roller.out;
      bar.clear(release);
      ro.clear(release);
      f.restore({ tray: [['otoro', 0], ['otoro', 1], ['otoro', 0]], sled: { open: { bed: [['kimbap', 0]] } } });
      out.old = { otoro: bar.count, kimbap: ro.count };
      return out;
    });
    const w = saved.want;
    const sumW = Object.values(w.trays).reduce((a, n) => a + n, 0) + w.onTables + w.pending + 2;
    const sumB = back.fest ? Object.values(back.trays).reduce((a, n) => a + n, 0) : -1;
    check('Z10: 다시 열면 6단계가 그대로 서고 값을 안 낸 요리(심사위원 앞 접시 포함)는 차림대로 돌아간다', back.fest && back.lanterns && w.pending === 1 && sumB === sumW, JSON.stringify({ back, w, sumW, sumB }));
    check('Z10: 굽던 통구이는 익은 정도째, 선반은 그대로', back.roast && back.roast.join() === w.roast.join() && back.shelf === w.shelf, JSON.stringify({ b: back.roast, w: w.roast }));
    check('Z10: 옛 저장의 대뱃살 코스 접시는 섬 대뱃살 카운터로, 썰매 짐 김밥은 말이대 꺼내는 칸으로 돌아간다', back.old && back.old.otoro === 3 && back.old.kimbap === 1, JSON.stringify(back.old));
    check('Z10: 끊긴 시식회는 놓친 것으로 세고 먹은 한 접시의 제값만 돈다발과 매출에 더한다', w.tasting === 'live' && w.eaten > 0 && back.tasting === 'off' && back.missed === w.missed + 1 && back.cash === w.cash + w.eaten && back.money === w.money && back.revenue === w.revenue + w.eaten && back.festRevenue === w.festRevenue + w.eaten, JSON.stringify({ back, w }));
    const savedAgain = await b.page.evaluate(() => {
      const T = window.tunaDock;
      T.game.ui.headless = true;
      T.start();
      T.game.paused = true;
      return T.game.save();
    });
    await b.page.reload({ waitUntil: 'domcontentloaded' });
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const again = await b.page.evaluate(() => {
      const g = window.tunaDock.game;
      const { cash, tasting } = g.mods.fest;
      const out = { cash: cash.total, money: g.money, missed: g.stats.tastingsMissed, revenue: g.stats.revenue };
      tasting.restore({ cut: true, eaten: Number.MAX_SAFE_INTEGER });
      return { ...out, invalidPaid: cash.total !== out.cash || g.stats.revenue !== out.revenue };
    });
    check('Z10: 시식회 보상은 저장하고 다시 열어도 한 번뿐이다', savedAgain && again.cash === back.cash && again.money === back.money && again.missed === back.missed && again.revenue === back.revenue, JSON.stringify(again));
    check('Z10: 시식회에서 낼 수 있는 값보다 큰 저장값은 받지 않는다', !again.invalidPaid, JSON.stringify(again));
    const run = await b.page.evaluate(() => {
      const T = window.tunaDock;
      T.game.ui.headless = true;
      T.start();
      const g = T.game;
      if (g.whale) g.whale.t = 1e9;
      g.simulate(10);
      return { he: g.hookErrors || 0 };
    });
    check('Z10: 불러온 판이 돌아도 훅 오류·콘솔 에러 없음', run.he === 0 && errors.length === 0 && b.errors.length === 0, [...errors, ...b.errors].slice(0, 3).join(' | '));
    await b.ctx.close();
    // 지금 규칙의 저장이 없앤 6단계 해금(축제 썰매·금빛 다리)을 가졌고 금빛 작살대에 나눠 냈다: 값을 한 번 돌려받고(옛 OLD_STAGE45 값이 아니라 지금 RETIRED_FEST),
    // id는 사라지고, 6단계 모듈이 오류 없이 선다
    const d2 = JSON.parse(JSON.stringify(saved.d));
    delete d2.mods.fest.tasting.eaten;
    d2.unlocked = [...d2.unlocked, 'festsled', 'goldbridge'];
    d2.paid = { ...(d2.paid || {}), launcher: 600000 };
    const ret = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(d2)} } } };`);
    await ret.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const rb = await ret.page.evaluate(() => {
      const g = window.tunaDock.game;
      return { money: g.money, ids: ['festsled', 'goldbridge', 'launcher'].filter((id) => g.unlocked.has(id) || g.padById.has(id)), fest: !!g.mods.fest, cash: g.mods.fest?.cash.total, revenue: g.stats.revenue, retired: g.retired, legacy: !!(g.run && g.run.legacy) };
    });
    const wantMoney = Math.min(MONEY_MAX, saved.want.money + RETIRED_FEST.festsled + RETIRED_FEST.goldbridge + 600000);
    check('Z10: 규칙 7 저장의 없앤 6단계 해금은 RETIRED_FEST 값을 한 번 돌려받고(나눠 낸 것은 낸 만큼), id가 사라지며 옛 판이 되지 않는다', rb.money === wantMoney && rb.ids.length === 0 && rb.fest && !rb.legacy && ret.errors.length === 0, JSON.stringify({ rb, wantMoney }));
    check('Z10: 먹은 값이 없는 옛 시식회 저장을 열어도 돈이 생기지 않는다', rb.cash === w.cash && rb.revenue === w.revenue, JSON.stringify(rb));
    await ret.ctx.close();
  }

  // ───── 3. 4~6단계 자리 검사(겹침·닿기) ─────
  // 4단계 시작 판에서 마디 차례대로 다 사며, 산 뒤마다 보이는 패드(해금·강화 2 × 2)·집고 놓는 칸(g.sources·g.sinks)·돈다발 원·발판 원·서는 자리를 모아
  // 패드가 칸·돈다발·발판·서는 자리에 걸치는지(서서 일하는 동안 패드가 돈을 빨아 간다), 다른 설비의 칸끼리·돈다발끼리 겹치는지(엉뚱한 곳에 놓이고
  // 집힌다), 4~6단계 칸이 걸어서(0.25 격자, 반지름 0.38) 닿는지, 봇 길 격자(0.4, navgrid.js NavGrid)가 서는 자리 칸에 닿는지 본다.
  // 일부러 겹친 것(LAYOUT_OK): 새 부두 싣는 칸은
  // 여객선·손님 배가 함께 쓰는 띠, 통구이 장인 패드는 그 장인이 대신할 돌리기 발판 위(설비가 서는 해금은 그 자리에)
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const lay = await page.evaluate(LAYOUT_AUDIT, { ok: LAYOUT_OK, gap: { b: [PARTY.fold.B.pos[0], PARTY.fold.B.pos[1] + 1.2], d: [PARTY.fold.D.pos[0] + PARTY.fold.D.len / 2 - 0.2, PARTY.fold.D.pos[1]] }, radius: { turn: FEST.roast.turn.r, vip: FEST.vipPad.r, press: NATION.press.r },
      lanes: { whalelane: NATION.whaleLane.supports, banquetlane: FEST.banquetLane.supports }, road: PARTY.road, coins: FEST.coins });
    check('Z11: 4~6단계 패드는 집고 놓는 칸·돈다발·발판·서는 자리에 걸치지 않고, 다른 설비의 칸·돈다발끼리 겹치지 않는다(일부러 함께 쓰는 칸만 빼고)', lay.steps === UNLOCKS.filter((u) => u.step > 28).length && lay.overlap.length === 0, `${lay.steps} · ${lay.overlap.slice(0, 6).join(' / ')}`);
    check('Z11: 4~6단계 칸은 걸어서 그 안에 서고, 봇 길 격자(0.4)도 서는 자리 칸에 닿는다', lay.reach.length === 0, lay.reach.slice(0, 6).join(' / '));
    check('Z11: 썰매 문(파티 썰매 싣는 칸)으로 드는 틈이 1.4 m 넘는다(남 팔 동쪽 끝 ↔ 동쪽 막대 남쪽 끝)', lay.sledGap >= 1.4, `${lay.sledGap}`);
    check('Z11: 고래 레인·회전 레인 기둥이 패드·설비·왕의 길·금화·손님 동선을 비킨다', lay.posts.length === 0, lay.posts.join(' / '));
    check('Z11: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const live = await page.evaluate(({ courseStand, vipPad }) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      T.jump(4);
      const release = (m) => g.pools.release(m);
      const buy = (id) => {
        const pad = g.padById.get(id);
        const bot = g.autopilot.buyablePads()[0] === pad;
        g.money += pad.def.cost;
        T.teleport(pad.x, pad.z);
        g.player.speed = 0;
        g.payPad = pad;
        pad.update(2.5, 0);
        return bot && g.unlocked.has(id) && pad.paid === pad.def.cost;
      };
      const unlockTo = (id) => {
        const step = g.padById.get(id).def.step;
        for (const pad of g.pads) if (pad.def.step < step) g.unlock(pad.def.id, false);
      };
      unlockTo('whalelane');
      const N = g.mods.nation;
      const oven = N.oven.out;
      const win = N.partySink().key;
      oven.clear(release);
      win.clear(release);
      oven.refill(Array(oven.capacity).fill(0), 'whalesteak');
      const cartJob = !!N.cart.h.plan();
      const buyWhale = buy('whalelane');
      while (oven.count > 2) release(oven.take());
      N.updateWhaleLane(0.6);
      const whaleFlight = N.whaleLane.items[0]?.fly && N.whaleLane.items[0].m.position.y < N.whaleLane.items[0].m.userData._flight.to.y;
      g.tweens.update(0.31);
      N.updateWhaleLane(0.2);
      const whaleRode = N.whaleLane.items.length === 1 && N.whaleLane.items[0].s > 0;
      N.updateWhaleLane(12);
      g.tweens.update(0.31);
      N.updateWhaleLane(12);
      const whaleDelivered = win.count;
      const cart = N.cart.h;
      const noDuplicate = !cart.plan(cart) && cart.carry.empty;
      const fleet = N.fleet;
      const ship = fleet.ships.find((s) => s.kind === 'whalesteak');
      fleet.state = 'live';
      ship.came = true;
      ship.order.whalesteak = 2;
      oven.clear(release);
      oven.refill([0, 1], 'whalesteak');
      let carriedWhale = false;
      for (let i = 0; i < 450 && fleet.left('whalesteak') > 0; i++) {
        N.updateCart(0.1, i * 0.1);
        carriedWhale ||= cart.speed > 0 && cart.carry.countOf('whalesteak') > 0;
      }
      const cartFleet = [carriedWhale, ship.got.whalesteak, oven.count];
      fleet.state = 'off';
      oven.clear(release);
      oven.refill([1], 'whalesteak');
      N.updateWhaleLane(0.7);
      const whale = [buyWhale, cartJob, noDuplicate, whaleRode, whaleDelivered, N.whaleLane.items.length];

      unlockTo('banquetlane');
      const f = g.mods.fest;
      const S = f.station;
      const shelf = f.roast.shelf;
      const reserve = f.roast.reserve();
      shelf.refill(Array(reserve + 2).fill(1), 'roast');
      let carriedRoast = false;
      for (let i = 0; i < 650 && S.count('roast') < 2; i++) {
        N.updateCart(0.1, i * 0.1);
        carriedRoast ||= cart.speed > 0 && cart.carry.countOf('roast') > 0;
      }
      const cartRoast = [carriedRoast, S.count('roast'), shelf.count, reserve];
      shelf.clear(release);
      S.trays.roast.clear(release);
      const table = f.tables[0];
      const seat = table.seats[0];
      seat.guest = { seated: true };
      table.state = 'wait';
      table.menu = ['roast'];
      table.need = 1;
      const buyLoop = buy('banquetlane');
      g.player.carry.clear(release);
      g.player.carry.refill([0], 'roast');
      T.teleport(...courseStand);
      g.xferT = 0;
      g.interact(0.2);
      const handDrop = S.count('roast') === 1 && g.player.carry.empty;
      S.update(0.4);
      g.tweens.update(0.4);
      const L = S.lane;
      const lap = L.md.len / L.speed + 0.2;
      const rode = L.items.length === 1 && S.flying.size === 0;
      table.state = 'empty';
      S.update(lap);
      const circled = L.items.length === 1 && L.items[0].s > 0;
      table.state = 'wait';
      S.update(lap);
      g.tweens.update(1);
      const served = table.got === 1 && seat.dish?.userData.kind === 'roast';
      release(seat.dish);
      seat.dish = null;
      seat.sent = false;
      table.sent = table.got = 0;
      f.roast.shelf.refill(Array(f.roast.shelf.capacity).fill(0), 'roast');
      const bot = { startPick: (intent, kind) => ({ intent, kind }) };
      const fetch = f.botIntents(bot, 'work', null, true)?.kind;
      for (let i = 0; i < 2; i++) L.load(g.pools.item('roast', false));
      const enough = f.botIntents(bot, 'work', null, true) === null && S.trays.roast.count === 0;
      f.roast.shelf.clear(release);

      const taste = f.tasting;
      for (const k of ['moduum', 'whalesteak', 'roast']) {
        S.trays[k].clear(release);
        for (let i = L.count(k); i < f.vipSeats.length; i++) L.load(g.pools.item(k, false));
      }
      taste.start();
      const selected = taste.menu.join();
      S.update(lap);
      const reserved = L.count('roast') === f.vipSeats.length && table.sent === 0;
      taste.goLive();
      for (const J of taste.judges) J.seated = true;
      T.teleport(...vipPad);
      const before = g.stats.tastings;
      for (let i = 0; i < taste.judges.length * taste.menu.length; i++) {
        taste.pull();
        const J = taste.judges.find((j) => j.busy);
        if (J) taste.eaten(J);
      }
      const judgesServed = taste.got();
      taste.update(0.01, 0);
      const tasting = [selected, reserved, judgesServed, L.items.length, g.stats.tastings - before];
      table.menu = ['roast'];
      S.dispatchT = 0;
      S.trays.roast.refill([1], 'roast');
      S.update(0.4);
      const noShadow = L.items[0]?.m.userData.laneView?.userData.layer.mesh.castShadow === false;
      const loop = [buyLoop, handDrop, rode, circled, served, noShadow, L.items.length];
      return { whale, loop, cartFleet, cartRoast, whaleFlight, bot: [fetch, enough], tasting, save: g.serialize() };
    }, { courseStand: FEST.courseStand, vipPad: [FEST.vipPad.x, FEST.vipPad.z] });
    await ctx.close();
    const reload = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(live.save)} } } };`);
    await reload.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const back = await reload.page.evaluate(() => {
      const g = window.tunaDock.game;
      const { nation, fest } = g.mods;
      return {
        whale: [nation.whaleLane.items.length, ...nation.oven.out.goldFlags()],
        loop: [fest.station.lane.items.length, ...fest.station.trays.roast.goldFlags()],
      };
    });
    check('Z12: 고래 레인은 창에 나르고 수레는 손님 배와 연회에 나르며, 레인 접시는 화덕에 한 번 돌아온다',
      live.whale.join() === 'true,true,true,true,2,1' && back.whale.join() === '0,1' && live.cartFleet.join() === 'true,2,0' && live.cartRoast.slice(0, 2).join() === 'true,2' && live.cartRoast[2] === live.cartRoast[3], JSON.stringify([live.whale, back.whale, live.cartFleet, live.cartRoast]));
    check('Z12: 회전 레인에서 접시가 돌다가 손님에게 가고, 남은 접시는 차림대에 한 번 돌아온다',
      live.loop.join() === 'true,true,true,true,true,true,1' && back.loop.join() === '0,1', JSON.stringify([live.loop, back.loop]));
    check('Z12: 고래 접시는 선반에서 레인 머리까지 떠오른다', live.whaleFlight);
    check('Z12: 봇은 차림대 재고에 레인 접시를 포함한다', live.bot.join() === 'roast,true', JSON.stringify(live.bot));
    check('Z12: 레인 접시만으로 시식회 코스를 고르고, 예고부터 몫을 남겨 시식 만점을 받는다',
      live.tasting.join() === 'moduum,whalesteak,roast,true,4,0,1', JSON.stringify(live.tasting));
    check('Z12: 콘솔 에러 없음', errors.length === 0 && reload.errors.length === 0, [...errors, ...reload.errors].slice(0, 3).join(' | '));
    await reload.ctx.close();
  }
}

// 일부러 함께 쓰는 칸·자리(이름 둘이 다 맞으면 뺀다)
export const LAYOUT_OK = [
  ['^nation\\.(liners\\[\\d\\]\\.sink|fleet\\.sinks\\[\\d\\])$', '^nation\\.(liners\\[\\d\\]\\.sink|fleet\\.sinks\\[\\d\\])$'],
  ['^pad:roastmaster$', 'fest.roast.turn'],
];

// 페이지 안에서 도는 자리 검사(바깥 변수를 못 본다). 돌려주는 값: { steps, overlap: [글], reach: [글], sledGap }.
// 자리를 옮길 때 이 검사만 따로 돌릴 수 있게 내보낸다(page.evaluate(LAYOUT_AUDIT, { ok: LAYOUT_OK, gap, radius }): 위 구역 3과 같은 인자)
export const LAYOUT_AUDIT = ({ ok, gap, radius, lanes = {}, road, coins }) => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  const EPS = 1e-6;
  const r2 = (v) => Math.round(v * 100) / 100;
  const isC = (z) => z.r != null;
  const fmt = (z) => (isC(z) ? `(${r2(z.x)},${r2(z.z)} r${r2(z.r)})` : `[${r2(z.x0)}~${r2(z.x1)}, ${r2(z.z0)}~${r2(z.z1)}]`);
  const hit = (a, b) => {
    if (isC(a) && isC(b)) return Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r - EPS;
    if (isC(a) || isC(b)) {
      const c = isC(a) ? a : b;
      const r = isC(a) ? b : a;
      return Math.hypot(c.x - Math.max(r.x0, Math.min(c.x, r.x1)), c.z - Math.max(r.z0, Math.min(c.z, r.z1))) < c.r - EPS;
    }
    return a.x0 < b.x1 - EPS && b.x0 < a.x1 - EPS && a.z0 < b.z1 - EPS && b.z0 < a.z1 - EPS;
  };
  const inside = (z, x, zz) => (isC(z) ? (x - z.x) ** 2 + (zz - z.z) ** 2 <= z.r * z.r : x >= z.x0 && x <= z.x1 && zz >= z.z0 && zz <= z.z1);
  const allowed = (a, b) => ok.some(([p, q]) => (new RegExp(p).test(a) && new RegExp(q).test(b)) || (new RegExp(p).test(b) && new RegExp(q).test(a)));
  // 물체 → 이름(모듈·설비 칸을 얕게 훑는다): 'party.roller.sink', 'table0.shop' …
  const names = new Map();
  const walk = (o, path, depth, seen) => {
    if (!o || typeof o !== 'object' || seen.has(o) || o.isObject3D || o.isMaterial || o.isBufferGeometry || o === g || ArrayBuffer.isView(o) || o instanceof Map || o instanceof Set) return;
    seen.add(o);
    if (!names.has(o)) names.set(o, path);
    if (depth <= 0 || (Array.isArray(o) && o.length > 40)) return;
    for (const k of Object.keys(o)) if (!['game', 'party', 'mod', 'parent'].includes(k)) walk(o[k], Array.isArray(o) ? `${path}[${k}]` : `${path}.${k}`, depth - 1, seen);
  };
  const station = (n) => {
    const s = n.replace(/\[\d+\]$/, '').split('.');
    return s.length > 1 ? s.slice(0, -1).join('.') : n;
  };
  // 걷기 격자: 시작 자리에서 4방향으로 닿는 칸(cs 간격, 반지름 R). 봇 격자는 navgrid.js NavGrid와 같은 원점·칸(x −38.6 · z −12.6 · 0.4)
  const grid = (cs, R, x0, z0, nx, nz, sx, sz) => {
    const w = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) w[j * nx + i] = g.walkable(x0 + i * cs, z0 + j * cs, R) ? 1 : 0;
    const reach = new Uint8Array(nx * nz);
    const s = Math.round((sz - z0) / cs) * nx + Math.round((sx - x0) / cs);
    const q = [s];
    reach[s] = 1;
    while (q.length) {
      const k = q.pop();
      const i = k % nx;
      const j = Math.floor(k / nx);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di;
        const b = j + dj;
        if (a < 0 || b < 0 || a >= nx || b >= nz || !w[b * nx + a] || reach[b * nx + a]) continue;
        reach[b * nx + a] = 1;
        q.push(b * nx + a);
      }
    }
    const zoneIn = (z) => {
      const b = isC(z) ? { x0: z.x - z.r, x1: z.x + z.r, z0: z.z - z.r, z1: z.z + z.r } : z;
      for (let j = Math.max(0, Math.floor((b.z0 - z0) / cs)); j <= Math.min(nz - 1, Math.ceil((b.z1 - z0) / cs)); j++) {
        for (let i = Math.max(0, Math.floor((b.x0 - x0) / cs)); i <= Math.min(nx - 1, Math.ceil((b.x1 - x0) / cs)); i++) if (reach[j * nx + i] && inside(z, x0 + i * cs, z0 + j * cs)) return true;
      }
      return false;
    };
    // NavGrid.find의 목표 칸(idx → nearestWalkable)이 닿는 칸인가
    const target = (x, z) => {
      const i0 = Math.max(0, Math.min(nx - 1, Math.round((x - x0) / cs)));
      const j0 = Math.max(0, Math.min(nz - 1, Math.round((z - z0) / cs)));
      let k = w[j0 * nx + i0] ? j0 * nx + i0 : -1;
      for (let r = 1; r < 8 && k < 0; r++) {
        let bd = Infinity;
        for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
          const i = i0 + di;
          const j = j0 + dj;
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r || i < 0 || j < 0 || i >= nx || j >= nz || !w[j * nx + i] || di * di + dj * dj >= bd) continue;
          bd = di * di + dj * dj;
          k = j * nx + i;
        }
      }
      return k >= 0 && !!reach[k];
    };
    return { zoneIn, target };
  };
  const overlap = new Map();
  const posts = new Set();
  const reach = new Map();
  const base = new Map();
  const sig = (z) => fmt(z);
  const collect = () => {
    names.clear();
    const seen = new Set();
    g.tables.forEach((t, i) => walk(t, `table${i}`, 2, seen));
    g.lines.forEach((l) => walk(l, `line${l.id}`, 2, seen));
    for (const [k, v] of Object.entries({ party: g.mods.party, nation: g.mods.nation, fest: g.mods.fest, kitchen: g.kitchen, harbor: g.harbor, market: g.market, kingdom: g.kingdom, orders: g.orders, hauler: g.hauler })) if (v) walk(v, k, 4, seen);
    const zones = [];
    const seenZ = new Set();
    const put = (kind, obj, name, zone, stand) => {
      if (!zone || seenZ.has(zone)) return;
      seenZ.add(zone);
      zones.push({ kind, obj, name: names.get(obj) || name, zone, stand });
    };
    g.sinks.forEach((s, i) => s && put('놓는 칸', s, `sink#${i}`, s.zone, s.stand));
    g.sources.forEach((s, i) => s && put('집는 칸', s, `source#${i}`, s.zone, s.stand));
    g.cashPiles().forEach((p, i) => put('돈다발', p, `pile#${i}`, p.zone, [p.zone.x, p.zone.z]));
    const P = g.mods.party;
    if (P && P.roller) put('발판', null, 'party.roller.spot', P.roller.cfg.spot, null);
    if (P && P.table) put('발판', null, 'party.table.spot', P.table.cfg.spot, null);
    for (const m of g.modList()) {
      if (!m.navSpots) continue;
      for (const s of m.navSpots()) {
        if (s.name === '화덕 발판') put('발판', null, 'nation.oven.press', { x: s.x, z: s.z, r: radius.press }, null);
        if (s.name === 'fest roast turn') put('발판', null, 'fest.roast.turn', { x: s.x, z: s.z, r: radius.turn }, null);
        if (s.name === 'fest vip') put('발판', null, 'fest.vipPad', { x: s.x, z: s.z, r: radius.vip }, null);
      }
    }
    const stands = zones.filter((z) => z.stand).map((z) => ({ name: `${z.name} 서는 자리`, x: z.stand[0], z: z.stand[1] }));
    const pads = [];
    for (const p of g.pads) if (p.visible && !p.done && p.def.step > 28) pads.push({ name: `pad:${p.def.id}`, x: p.x, z: p.z });
    if (g.mastery) for (const p of g.mastery.pads) if (p.visible) pads.push({ name: `mastery:${p.track.id}`, x: p.x, z: p.z });
    return { zones, stands, pads };
  };
  const late = (z) => !z.obj || !base.has(z.obj) || base.get(z.obj) !== sig(z.zone);
  const check = (step) => {
    const c = collect();
    const fest = g.mods.fest;
    const seatPaths = fest ? [...fest.tables.flatMap((table) => table.seats), ...fest.vipSeats].map((s) => fest.pathToSeat(s)) : [];
    for (const [id, points] of Object.entries(lanes)) {
      if (!g.unlocked.has(id)) continue;
      for (const [x, z] of points) {
        const post = { x, z, r: 0.08 };
        const conflicts = [
          ...c.pads.filter((p) => hit(post, { x0: p.x - 1, x1: p.x + 1, z0: p.z - 1, z1: p.z + 1 })).map((p) => p.name),
          ...c.zones.filter(({ zone }) => hit(post, zone)).map(({ name }) => name),
          ...g.obstacles.filter((o) => hit(post, o)).map(fmt),
        ];
        if (road && hit(post, road)) conflicts.push('왕의 길');
        if (fest && coins && hit(post, { x: coins[0], z: coins[1], r: 0.3 })) conflicts.push('금화');
        for (const path of seatPaths) {
          const close = path.some(([bx, bz], i) => {
            if (!i) return false;
            const [ax, az] = path[i - 1];
            const dx = bx - ax;
            const dz = bz - az;
            const d2 = dx * dx + dz * dz;
            const t = d2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / d2)) : 0;
            return Math.hypot(x - ax - t * dx, z - az - t * dz) < 0.35;
          });
          if (close) {
            conflicts.push('손님 동선');
            break;
          }
        }
        if (conflicts.length) posts.add(`${id} (${x},${z}) × ${conflicts.join(', ')}`);
      }
    }
    for (const p of c.pads) {
      const sq = { x0: p.x - 1, x1: p.x + 1, z0: p.z - 1, z1: p.z + 1 };
      for (const z of c.zones) if (hit(sq, z.zone) && !allowed(p.name, z.name)) overlap.set(`${p.name}|${z.name}`, `${step}: ${p.name} (${r2(p.x)},${r2(p.z)}) × ${z.kind} ${z.name} ${fmt(z.zone)}`);
      for (const s of c.stands) if (Math.abs(s.x - p.x) < 1 - EPS && Math.abs(s.z - p.z) < 1 - EPS && !allowed(p.name, s.name)) overlap.set(`${p.name}|${s.name}`, `${step}: ${p.name} (${r2(p.x)},${r2(p.z)}) × ${s.name} (${r2(s.x)},${r2(s.z)})`);
    }
    const L = c.zones.filter(late);
    for (const A of L) {
      for (const B of c.zones) {
        if (A === B || (late(B) && c.zones.indexOf(B) < c.zones.indexOf(A))) continue;
        if (station(A.name) === station(B.name) && A.kind !== '돈다발' && B.kind !== '돈다발') continue;
        if (hit(A.zone, B.zone) && !allowed(A.name, B.name)) overlap.set(`${A.name}|${B.name}`, `${step}: ${A.kind} ${A.name} ${fmt(A.zone)} × ${B.kind} ${B.name} ${fmt(B.zone)}`);
      }
    }
    const nav = grid(0.25, 0.38, -38.5, -12.5, 311, 113, g.player.x, g.player.z);
    const bot = grid(0.4, 0.4, -38.6, -12.6, Math.ceil((38.9 + 38.6) / 0.4) + 1, Math.ceil((15.0 + 12.6) / 0.4) + 1, g.player.x, g.player.z);
    for (const p of c.pads) if (/^pad:.*lane$/.test(p.name) && !bot.target(p.x, p.z)) reach.set(`bot|${p.name}`, `${step}: ${p.name} 패드에 갈 수 없다`);
    for (const z of L) {
      if (!nav.zoneIn(z.zone)) reach.set(`nav|${z.name}`, `${step}: ${z.kind} ${z.name} ${fmt(z.zone)} 안에 걸어서 못 선다`);
      if (z.stand && !bot.target(z.stand[0], z.stand[1])) reach.set(`bot|${z.name}`, `${step}: ${z.kind} ${z.name} 서는 자리 (${r2(z.stand[0])},${r2(z.stand[1])})의 봇 격자 칸에 못 간다`);
    }
  };
  T.start();
  T.jump(4);
  for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }
  if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
  if (g.whale) g.whale.t = 1e9;
  g.simulate(0.2);
  for (const z of collect().zones) if (z.obj) base.set(z.obj, sig(z.zone));
  const DOORS = { partygate: 4, nationgate: 5, festgate: 6 };
  let steps = 0;
  for (const pad of g.pads) {
    const id = pad.def.id;
    if (pad.def.step <= 28 || g.unlocked.has(id)) continue;
    if (DOORS[id]) {
      if (DOORS[id] > 4) g.lateSeen[DOORS[id] - 1] = true;
      g.simulate(0.2);
      check(`(${id} 문)`);
    }
    g.unlock(id, false);
    // 걷기 격자의 시작: ㄷ 허브(마당이 생긴 뒤)
    if (g.walkable(7.5, 5.25, 0.38)) T.teleport(7.5, 5.25);
    g.simulate(0.2);
    check(id);
    steps++;
  }
  // 썰매 문 틈: 동쪽 막대 남쪽 끝(옛 B 막는 칸)과 남 팔 동쪽 끝(옛 D 막는 칸) 사이 가장 가까운 거리
  const boxesAt = ([x, z]) => g.obstacles.filter((o) => o.x0 != null && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
  let sledGap = Infinity;
  for (const a of boxesAt(gap.b)) for (const b of boxesAt(gap.d)) sledGap = Math.min(sledGap, Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1)));
  return { steps, overlap: [...overlap.values()], reach: [...reach.values()], sledGap: r2(sledGap), posts: [...posts] };
};
