// 구역 L: 예전 규칙의 저장과 기록 자격(규칙 번호).
// 정해진 순서로 사던 옛 일자 트리 판이 쓴 v3 저장과 그 전의 v2 저장은
// 하나도 잃지 않고 열려야 하고, 다른 규칙으로 달린 판이라 기록에서 제외한다(저장에 규칙 번호가 없으면 예전 판).
// 지금 판이 쓴 저장에는 규칙 번호가 있고, 새로 시작한 판은 기록이 남는다.
// 규칙 5 저장(첫 공개판 포함)도 이어 하되 예전 판이다(아래 끝 구역).
import { MASTERY, UNLOCKS, trackCost } from '../../src/config.js';
import { withBundles } from '../bundles.mjs';

// 마디 수는 설정에서 읽는다(해금 마디가 바뀌어도 따라간다)
const STEP = Object.fromEntries(UNLOCKS.map((u) => [u.id, u.step]));

export const title = 'L. 예전 저장과 규칙 번호';

// 옛 일자 트리 판의 해금 순서와 선행 조건(그 판의 config.js 그대로)
const INTERIM = [
  ['armA', []], ['sled', ['armA']], ['worker1', ['armA']], ['netA', ['worker1']], ['laserA', ['worker1']], ['boots', ['sled']],
  ['expand1', ['laserA', 'netA']], ['tableB', ['expand1']], ['lineB', ['expand1']], ['armB', ['lineB']], ['worker2', ['lineB', 'tableB']],
  ['flags', ['tableB']], ['orders', ['flags']], ['netB', ['armB', 'flags']], ['yard', ['flags', 'armB']], ['cook', ['yard']], ['pot', ['cook']],
  ['server', ['cook']], ['sled2', ['sled', 'netB']], ['turbo', ['netB', 'worker2']], ['recipe', ['pot', 'server']], ['premium', ['turbo', 'sled2']],
  ['festival', ['premium', 'boots']],
];
const RUN_A = '0123456789abcdef01234567';
const stats = (o = {}) => ({ caught: 120, gold: 6, sold: 600, stocked: 700, collected: 9000, revenue: 9500, time: 400, cooked: 0, potted: 0, dishes: 0, jeongol: 0, gourmets: 0, gourmetsMissed: 0, orders: 0, ordersMissed: 0, dishRevenue: 0, orderRevenue: 0, tides: 0, ...o });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 씨앗 난수(검사가 돌 때마다 같은 판을 만든다)
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 옛 일자 트리 판 규칙으로 살 수 있던 해금 묶음 하나(선행이 갖춰진 것 가운데 아무거나 n개)
function interimSet(seed, n) {
  const r = rng(seed);
  const owned = [];
  while (owned.length < n) {
    const can = INTERIM.filter(([id, req]) => !owned.includes(id) && id !== 'festival' && req.every((q) => owned.includes(q)));
    if (!can.length) break;
    owned.push(can[Math.floor(r() * can.length)][0]);
  }
  return owned;
}

export default async function ({ open, check }) {
  const boot = async (save, query = '?nosave&nofx&fixed') => {
    const r = await open(query, `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`);
    await r.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 120000 });
    return r;
  };
  const read = (page) =>
    page.evaluate(() => {
      const g = window.tunaDock.game;
      const pad = (id) => g.pads.find((p) => p.def.id === id);
      return {
        fatal: !document.getElementById('fatal').hidden,
        unlocked: [...g.unlocked],
        money: g.money,
        legacy: g.run.legacy,
        fair: g.stageResult(2).fair,
        prepWaived: g.prepWaived,
        paid: Object.fromEntries(g.pads.filter((p) => p.paid > 0).map((p) => [p.def.id, p.paid])),
        ordersCost: pad('orders').def.cost,
        saved: g.serialize(),
      };
    });

  // ───────────── 중간 공개판 v3(규칙 번호 없음): 사던 도중의 판 ─────────────
  {
    // 그 판의 규칙으로 살 수 있던 묶음 여섯 가지: 지금 표의 선행도 다 갖고 있어야 하나도 안 빠진다
    const lost = [];
    const notLegacy = [];
    let errs = 0;
    for (const [seed, n] of [[11, 3], [12, 7], [13, 11], [14, 15], [15, 19], [16, 22]]) {
      const unlocked = interimSet(seed, n);
      const save = { v: 3, money: 777, unlocked, paid: {}, tut: 4, stats: stats(), finale: false, finaleSeen: false, run: { id: RUN_A, taint: false, sent: false, legacy: false }, player: [0.4, 0.1], carry: [], heaps: [[], []], backlog: [[], []], tables: [[], []], cash: [[], []], events: { orderIn: 30, tideIn: 100 }, firsts: [], prepWaived: false };
      const b = await boot(save);
      const r = await read(b.page);
      // 묶인 해금의 host를 가진 판에는 같이 오는 것이 더 선다(가진 것은 그대로)
      if (r.fatal || !same([...r.unlocked].sort(), withBundles(unlocked).sort())) lost.push({ seed, want: withBundles(unlocked), got: r.unlocked });
      if (r.legacy !== true || r.fair !== false) notLegacy.push({ seed, legacy: r.legacy });
      errs += b.errors.length;
      await b.ctx.close();
    }
    check('중간 공개판에서 사던 판(여섯 가지 묶음)은 해금을 하나도 잃지 않고 열린다(더 생기는 것은 host에 묶여 오는 것뿐이다)', lost.length === 0, JSON.stringify(lost).slice(0, 400));
    check('규칙 번호가 없는 v3 저장은 끝내기 전이라도 예전 판으로 본다(기록 제외)', notLegacy.length === 0, JSON.stringify(notLegacy));
    check('중간 공개판 저장들: 콘솔 에러 없음', errs === 0, String(errs));
  }

  // ───────────── 값이 내린 패드에 옛 값으로 나눠 낸 돈 ─────────────
  {
    // 옛 일자 트리 판의 주문 썰매는 $1,200이었다. 거기에 $1,000을 내 둔 판: 지금 값을 넘는 몫은 돈으로 돌아와야 한다.
    // 기계 터보에 $4,000을 내 둔 판도 있을 수 있다: 이제 덮밥 솥에 묶여 패드가 없으니 다 돌아온다
    const unlocked = ['armA', 'sled', 'worker1', 'netA', 'laserA', 'expand1', 'tableB', 'flags'];
    const save = { v: 3, money: 300, unlocked, paid: { orders: 1000, lineB: 500, turbo: 4000 }, tut: 4, stats: stats(), finale: false, finaleSeen: false, run: { id: RUN_A, taint: false, sent: false, legacy: false }, player: [0.4, 0.1], carry: [], heaps: [[]], backlog: [[]], tables: [[], []], cash: [[], []], events: {}, firsts: [], prepWaived: false };
    const b = await boot(save);
    const r = await read(b.page);
    const kept = r.paid.orders || 0;
    check(
      '값이 내린 패드(주문 썰매)에 더 내 둔 돈과 패드가 없어진 해금(기계 터보)에 낸 돈은 불러올 때 돌려준다(낸 돈 + 가진 돈의 합이 그대로)',
      kept === r.ordersCost - 1 && !('turbo' in r.paid) && !r.unlocked.includes('turbo') && r.money === 300 + (1000 - kept) + 4000 && r.paid.lineB === 500,
      JSON.stringify({ paid: r.paid, money: r.money, ordersCost: r.ordersCost }),
    );
    check('나눠 낸 돈 돌려주기: 콘솔 에러 없음', b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
    await b.ctx.close();
  }

  // ───────────── 지금 판의 저장: 규칙 번호가 있고, 다시 열어도 기록이 남는 판이다 ─────────────
  {
    const a = await open('?nofx&fixed');
    await a.page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    const fresh = await a.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      T.start();
      g.ui.headless = true;
      // 디버그 손잡이(give·simulate)는 판에 표시를 남긴다: 여기서는 게임 함수를 직접 부른다
      g.tut = 4;
      g.unlock('armA', false);
      g.unlock('orders', false);
      g.save();
      const d = JSON.parse(localStorage.getItem('tuna-camp-save-v1'));
      return { rules: d.rules, v: d.v, legacy: g.run.legacy, id: g.run.id };
    });
    // 지금 판은 규칙 번호 8, 저장 꼴 v5(4단계가 새로 바뀐 판)로 쓴다
    check('지금 판의 저장에는 규칙 번호가 있다(v5, rules 8)', fresh.v === 5 && fresh.rules === 8 && fresh.legacy === false, JSON.stringify(fresh));
    await a.page.reload();
    await a.page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
    const again = await a.page.evaluate(() => {
      const g = window.tunaDock.game;
      return { legacy: g.run.legacy, fair: g.stageResult(2).fair, id: g.run.id, unlocked: [...g.unlocked] };
    });
    check('그 저장을 다시 열어도 예전 판이 되지 않는다(같은 판, 기록이 남는 판)', again.legacy === false && again.fair === true && again.id === fresh.id && again.unlocked.includes('orders'), JSON.stringify(again));
    // 예전 판으로 표시된 저장은 지금 판이 다시 써도(규칙 번호가 붙어도) 예전 판으로 남는다
    const kept = await a.page.evaluate(() => {
      const d = JSON.parse(localStorage.getItem('tuna-camp-save-v1'));
      delete d.rules;
      localStorage.setItem('tuna-camp-save-v1', JSON.stringify(d));
      return true;
    });
    await a.page.reload();
    await a.page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
    const old = await a.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const before = g.run.legacy;
      T.start();
      g.ui.headless = true;
      g.save();
      const d = JSON.parse(localStorage.getItem('tuna-camp-save-v1'));
      return { before, rules: d.rules, savedLegacy: d.run.legacy };
    });
    await a.page.reload();
    await a.page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
    const after = await a.page.evaluate(() => window.tunaDock.game.run.legacy);
    check('규칙 번호 없이 열린 판은 다시 저장한 뒤에도 예전 판이다', kept && old.before === true && old.rules === 8 && old.savedLegacy === true && after === true, JSON.stringify({ old, after }));
    check('규칙 번호: 콘솔 에러 없음', a.errors.length === 0, a.errors.slice(0, 3).join(' | '));
    await a.ctx.close();
  }
  // ───────────── 규칙 5 저장과 첫 공개판 저장(규칙 5)은 이어 하되 예전 판이다 ─────────────
  // 규칙 5와 지금은 1·2단계가 다르다(일꾼 일판·나눔 일꾼·승진·섞어 싣기·덮밥). 규칙 5로 달린 시간은 새 2단계 판(s2)에 섞이면 안 된다.
  // 2단계 끝 앞(박람회만 남긴 판, 나눔 일꾼·캠프 조 승진은 그때 없었다)에서 구이 6개를 들고 저장한 판을 지금 빌드로 만들고,
  // 규칙 5 저장은 규칙 번호를 5로 하고 그때 없던 두 해금을 빼며, 첫 공개판 저장은 그 판에 없던 칸(carryKinds·hauler·고래·왕국·사건 쉼 등)도 지운다
  {
    const mk = await open('?nosave&nofx&fixed');
    await mk.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const base = await mk.page.evaluate((expoStep) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      for (const p of g.pads) if (p.def.step < expoStep) g.unlock(p.def.id, false);
      if (g.orders) g.orders.t = 1e9;
      g.simulate(5);
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      for (let i = 0; i < 6; i++) c.add(g.pools.gui(i === 2), { instant: true });
      const d = JSON.parse(JSON.stringify(g.serialize()));
      return { d, unlocked: [...g.unlocked].sort() };
    }, STEP.expo);
    await mk.ctx.close();
    const LATER = ['hauler', 'promo1'];
    const HOSTS = LATER.map((id) => UNLOCKS.find((u) => u.id === id).in);
    // 지금 빌드는 v4로 쓴다: 규칙 5 저장은 그때의 꼴(v3, 모듈 칸 없음)로
    const r5 = { ...base.d, v: 3, rules: 5, unlocked: base.d.unlocked.filter((id) => !LATER.includes(id)) };
    delete r5.mods;
    delete r5.stageSeen;
    delete r5.carryKinds;
    const v100 = { ...r5 };
    for (const k of ['hauler', 'whale', 'kingdom', 'coroSeen', 'stageSeen', 'mods']) delete v100[k];
    v100.events = { orderIn: base.d.events.orderIn, order: base.d.events.order, tideIn: base.d.events.tideIn, giantIn: base.d.events.giantIn, tourIn: base.d.events.tourIn };
    const look = async (save) => {
      const b = await boot(save);
      const r = await b.page.evaluate(() => {
        const T = window.tunaDock;
        const g = T.game;
        const out = {
          fatal: !document.getElementById('fatal').hidden,
          unlocked: [...g.unlocked].sort(),
          legacy: g.run.legacy,
          fair: g.stageResult(2).fair,
          runs: JSON.stringify(g.player.carry.runs()),
          gold: g.player.carry.goldFlags().join(''),
          step: g.stepNow(),
          money: g.money,
          hauler: !!g.hauler,
          promo1: g.promoted('camp'),
          visible: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id),
          crew: ['worker1', 'worker2', 'prep', 'server', 'bowl'].map((l) => (g.crew.get(l) && g.crew.get(l).planner ? 1 : 0)).join(''),
          // 주먹밥 틀이 없는 저장은 그릴 등급이 바탕 그대로(2: 초밥·포장대 아래)
          grillTier: g.tierOf('grill'),
        };
        // 이어서 장사한다: 시작해서 30초
        g.ui.headless = true;
        T.start();
        if (g.orders) g.orders.t = 1e9;
        g.simulate(30);
        const d2 = JSON.parse(JSON.stringify(g.serialize()));
        out.resave = { rules: d2.rules, legacy: d2.run.legacy };
        // 덮밥 강화 Lv.4에서 다음 단계 값을 본다. 박람회 전에도 costLate 배율이 붙는다.
        const don = g.mastery.byId.don;
        don.setLevel(4);
        out.donLv5 = { cost: don.def.cost, expo: !!g.expoDone };
        return out;
      });
      r.errors = b.errors.length;
      r.errText = b.errors.slice(0, 3).join(' | ');
      await b.ctx.close();
      return r;
    };
    const donTrack = MASTERY.tracks.find((track) => track.id === 'don');
    const donLv5Cost = trackCost(donTrack, 5, false);
    for (const [name, save] of [['규칙 5', r5], ['v1.0.0', v100]]) {
      const r = await look(save);
      check(
        `${name} 저장(2단계 박람회 앞까지, 구이 6개를 든 판)은 해금·품을 그대로 열고, 예전 판(기록 제외)이다`,
        !r.fatal && JSON.stringify(r.unlocked) === JSON.stringify(base.unlocked) && r.legacy === true && r.fair === false && r.runs === '[["gui",6]]' && r.gold === '001000' && r.crew === '11111' && r.grillTier === 2,
        JSON.stringify(r),
      );
      check(
        `${name} 저장: 그때 없던 나눔 일꾼·캠프 조 승진은 ${HOSTS.join('·')}에 묶여 값 없이 서고, 지금 마디는 박람회(${STEP.expo})다. 다시 저장하면 규칙 8이지만 예전 판으로 남는다, 콘솔 에러 없음`,
        LATER.every((id, i) => !save.unlocked.includes(id) && save.unlocked.includes(HOSTS[i]) && r.unlocked.includes(id)) && r.hauler && r.promo1 && r.step === STEP.expo && r.visible.join() === 'expo' && r.money === save.money && r.resave.rules === 8 && r.resave.legacy === true && r.errors === 0,
        JSON.stringify({ step: r.step, hauler: r.hauler, promo1: r.promo1, visible: r.visible, money: [save.money, r.money], resave: r.resave, errors: r.errText }),
      );
      if (name === '규칙 5') check(`박람회 전에도 덮밥 강화 Lv.5 값에 늦은 배율 ×${donTrack.costLate[1]}이 붙는다($${donLv5Cost.toLocaleString('en-US')})`, r.donLv5.cost === donLv5Cost && r.donLv5.expo === false, JSON.stringify(r.donLv5));
    }
  }
}
