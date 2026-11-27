// K. 요리 마당·주문 썰매·저장 v3와 불러오기·새 캠프 경로.
// 해금은 늘 UNLOCKS 배열 순서로 game.unlock(id, false)를 부른다: 자유 트리(다른 가지)로 requires가 바뀌어도
// 배열 순서는 위상 순서라 그대로 통한다. 개수(n/23)나 조건(미식가 6·주문 3)은 게임이 가진 값에서 읽는다.
// K14~K21 덮밥 강화: 단계마다 칸·솥 빠르기·선반 모형, 덮밥 손님이 미식가 몫을 남기나,
// 덮밥 일꾼 품, 강화 알림·말풍선, '1분 +$N' 셈, 단계마다 저장·불러오기, 상한을 넘는 저장
import { ECON, MASTERY } from '../../src/config.js';

export const title = 'K. 요리 마당·주문·저장 v3';

// 덮밥 강화 Lv L에서 기대하는 값(ECON.core.don으로 따로 셈한다: kitchen.js donStats와 견준다)
const DON = ECON.core.don;
const donWant = (L) => ({
  tray: Math.min(DON.trayMax, DON.tray + DON.trayPerLv * L),
  shelf: Math.min(DON.shelfMax, DON.shelf + DON.shelfPerLv * L),
  counter: Math.min(DON.counterMax, DON.counter + DON.counterPerLv * L),
  simmer: Math.max(DON.simmerMin, DON.simmer * DON.simmerMul ** L),
  diner: Math.min(DON.dinerMax, DON.dinerChance + DON.dinerPerLv * L),
  gMax: DON.gourmetMaxBase + Math.floor(L / 2),
  towers: L >= 4 ? 4 : L >= 2 ? 3 : 2,
});
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

// 옛 일자 트리 판의 해금 순서. 그 판의 v3 저장은 이 순서로 산 해금을 들고 온다:
// 자유 트리 판에서도 하나도 빠지지 않고 열려야 한다. 그래서 지금 설정이 아니라 그 판의 순서를 그대로 적는다
const INTERIM = ['armA', 'sled', 'worker1', 'netA', 'laserA', 'boots', 'expand1', 'tableB', 'lineB', 'armB', 'worker2', 'flags', 'orders', 'netB', 'yard', 'cook', 'pot', 'server', 'sled2', 'turbo', 'recipe', 'premium', 'festival'];
// v2 저장 판의 17개를 그 판이 산 순서로
const OLD17 = ['armA', 'sled', 'worker1', 'netA', 'laserA', 'boots', 'expand1', 'tableB', 'lineB', 'armB', 'worker2', 'flags', 'netB', 'sled2', 'turbo', 'premium', 'festival'];
const RUN_ID = 'abcdef0123456789abcdef01';
const SAVE_KEY = 'tuna-camp-save-v1';

// 페이지 안 도우미(window.K0). 페이지마다 한 번 깐다
const INSTALL = () => {
  const T = window.tunaDock;
  const g = T.game;
  const ids = g.pads.map((p) => p.def.id); // UNLOCKS 배열 순서
  const K0 = {
    ids,
    // id 앞까지 배열 순서로 다 산다(이미 산 것은 건너뛴다)
    before(id) {
      for (const u of ids) {
        if (u === id) break;
        g.unlock(u, false);
      }
    },
    upTo(id) {
      K0.before(id);
      g.unlock(id, false);
    },
    // 더미에 물건을 바로 얹는다(golds: 황금 여부 0/1 목록)
    put(stack, kind, golds) {
      for (const v of golds) {
        const m = g.pools.item(kind, !!v);
        g.scene.add(m);
        stack.add(m, { instant: true });
      }
    },
    flags: (st) => st.items.map((m) => (m.userData.gold ? 1 : 0)),
    drop(stack) {
      stack.clear((m) => g.pools.release(m));
    },
    // 어느 칸·패드·돈 자리에도 걸리지 않는 자리
    away() {
      T.teleport(0.4, -0.2);
    },
    pad: (id) => g.pads.find((p) => p.def.id === id),
  };
  window.K0 = K0;
};

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export default async function ({ open, check }) {
  const boot = async (save, query = '?nosave&nofx&fixed') => {
    const r = await open(query, `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`);
    await r.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 120000 });
    await r.page.evaluate(INSTALL);
    return r;
  };
  const shown = (page) => page.evaluate(() => ({ fatal: !document.getElementById('fatal').hidden, disabled: document.getElementById('btn-start').disabled, label: document.getElementById('btn-start').textContent }));

  // ───────────── 한 판 안에서(K1–K8, K11, K12, 주문 썰매와 일꾼) ─────────────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await ev(INSTALL);
    // 화면 프레임은 게임을 굴리지 않게 멈춰 두고(freeze), 시간은 simulate로만 흘린다: 검사 사이에 판이 저절로 움직이지 않게
    await ev(() => {
      const T = window.tunaDock;
      T.start();
      T.game.tut = 4;
      T.game.ui.headless = true;
      T.freeze(true);
    });

    // K7 패드 머뭇거림: 일꾼 2호 패드(돌아오는 길 위)를 잠깐 밟고 지나가면 돈이 안 나간다
    const k7 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      K0.before('worker2');
      K0.away();
      const pad = K0.pad('worker2');
      g.addMoney(5000);
      const m0 = g.money;
      T.teleport(pad.x, pad.z);
      g.simulate(0.35);
      K0.away();
      g.simulate(0.1);
      const pass = { visible: pad.visible, paid: pad.paid, spent: m0 - g.money };
      T.teleport(pad.x, pad.z);
      g.simulate(1.0);
      const stay = { paid: pad.paid, done: pad.done };
      K0.away();
      g.simulate(0.1);
      return { pass, stay, dwell: pad.dwell };
    });
    check('K7 일꾼 2호 패드를 0.35초 밟고 지나가면 돈이 안 나가고, 1초 서 있으면 낸다', k7.pass.visible && k7.pass.paid === 0 && k7.pass.spent === 0 && k7.stay.paid > 0 && !k7.stay.done, JSON.stringify(k7));

    // K1 요리 마당 열기
    const k1 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      K0.before('yard');
      // 주문 썰매는 K6까지 오지 않게 붙잡아 둔다(첫 주문이 그 전에 시간이 다 되지 않게)
      if (g.orders && g.orders.state === 'away') g.orders.t = 1e6;
      K0.away();
      const wicket = g.camp.wicket ? g.camp.wicket.root : null;
      const count = (b) => g.crowd.filter((c) => c.block === b).length;
      const n2 = count(2);
      const n3 = count(3);
      const walk0 = g.walkable(0, 13.5, 0.38);
      T.teleport(-2, 14.2);
      const cam0 = g.camTarget.z;
      K0.away();
      g.unlock('yard', false);
      T.teleport(-2, 14.2);
      const cam1 = g.camTarget.z;
      K0.away();
      g.simulate(0.5);
      return { kitchen: !!g.kitchen, hadWicket: !!wicket, wicketGone: !g.camp.wicket && !!wicket && !wicket.parent, n2, n3, b2: count(2), b3: count(3), walk0, walk1: g.walkable(0, 13.5, 0.38), cam0, cam1 };
    });
    check('K1 요리 마당을 열면 주방이 서고 마당 바닥을 걸을 수 있다', k1.kitchen && !k1.walk0 && k1.walk1, JSON.stringify(k1));
    check('K1 요리 마당을 열면 남쪽 쪽문이 사라진다', k1.hadWicket && k1.wicketGone, JSON.stringify(k1));
    check('K1 2번 판매대 남쪽 구경꾼이 식당 손님 줄 밖(3번 자리)으로 옮겨 간다', k1.n2 > 0 && k1.n3 === 0 && k1.b2 === 0 && k1.b3 === k1.n2, JSON.stringify(k1));
    check('K1 카메라가 식당 창구 쪽까지 내려간다', k1.cam1 > k1.cam0 + 2, `${k1.cam0.toFixed(2)} → ${k1.cam1.toFixed(2)}`);

    // K2 한 번에 한 종류
    const k2 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      const c = g.player.carry;
      const C = g.kitchen.counter;
      K0.drop(c);
      K0.put(c, 'steak', [0, 1, 0, 0]);
      T.teleport(C.stand[0], C.stand[1]);
      g.simulate(1);
      const steakAtCounter = { carry: c.count, kind: c.kind, gui: C.stacks.gui.count, jeon: C.stacks.jeon.count };
      K0.drop(c);
      K0.put(c, 'gui', [0, 0, 1, 0]);
      const tb = g.tables[1];
      T.teleport(tb.cfg.stand[0], tb.cfg.stand[1]);
      g.simulate(1);
      const guiAtBench = { carry: c.count, kind: c.kind, foreign: tb.shop.stack.items.filter((m) => m.userData.kind !== 'steak').length };
      const line = g.lines[g.lines.length - 1];
      // 일꾼이 같은 자리에서 더미를 집어 간다: 0.8초 안에 비지 않을 만큼 얹는다(비면 "섞임"이 아니라서 시계가 0으로 돌아간다)
      K0.put(line.laser.heap, 'steak', Array(40).fill(0));
      g.ui.headless = false;
      T.teleport(line.source.stand[0], line.source.stand[1]);
      g.simulate(0.8);
      const el = g.ui.bubbles.get('mix');
      const mix = { carry: c.count, kind: c.kind, bubble: !!el, text: el ? el.textContent : '', heap: line.laser.heap.count, mixT: g.mixT };
      g.ui.headless = true;
      K0.away();
      K0.drop(c);
      g.simulate(0.1);
      return { steakAtCounter, guiAtBench, mix };
    });
    check('K2 스테이크를 든 채 식당 창구 칸에 서도 아무것도 내려가지 않는다', k2.steakAtCounter.carry === 4 && k2.steakAtCounter.kind === 'steak' && k2.steakAtCounter.gui === 0 && k2.steakAtCounter.jeon === 0, JSON.stringify(k2.steakAtCounter));
    check('K2 구이를 든 채 2번 판매대 칸에 서도 아무것도 내려가지 않는다', k2.guiAtBench.carry === 4 && k2.guiAtBench.kind === 'gui' && k2.guiAtBench.foreign === 0, JSON.stringify(k2.guiAtBench));
    check('K2 구이를 든 채 스테이크 더미 칸에 머물면 "한 종류만" 말풍선이 뜨고 집지 않는다', k2.mix.carry === 4 && k2.mix.kind === 'gui' && k2.mix.bubble && k2.mix.text.includes('한 종류'), JSON.stringify(k2.mix));

    // K3 그릴: 요리사 전에는 발판을 밟아야, 요리사를 쓰면 손을 떼도 굽는다
    const k3 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      const G = g.kitchen.grill;
      K0.put(G.in, 'steak', [0, 0, 0, 0]);
      K0.away();
      const c0 = g.stats.cooked;
      const o0 = G.out.count;
      g.simulate(3);
      const away = { cooked: g.stats.cooked - c0, out: G.out.count - o0, in: G.in.count };
      const spot = g.kitchen.stands.cookSpot;
      T.teleport(spot[0], spot[1]);
      const c1 = g.stats.cooked;
      const o1 = G.out.count;
      g.simulate(3);
      const self = { cooked: g.stats.cooked - c1, out: G.out.count - o1 };
      K0.away();
      g.simulate(0.2);
      K0.upTo('cook');
      K0.put(G.in, 'steak', [0, 0, 0, 0]);
      const c2 = g.stats.cooked;
      const o2 = G.out.count;
      g.simulate(3);
      return { away, self, cook: { hired: G.cookHired, footpad: !!G.btn, cooked: g.stats.cooked - c2, out: G.out.count - o2 } };
    });
    check('K3 요리사 없이 손을 떼면 그릴이 굽지 않는다', k3.away.cooked === 0 && k3.away.out === 0 && k3.away.in === 4, JSON.stringify(k3.away));
    check('K3 그릴 뒤 발판에 서 있으면 직접 굽는다', k3.self.cooked >= 1 && k3.self.out >= 1, JSON.stringify(k3.self));
    check('K3 요리사를 고용하면 손을 떼도 굽고 발판은 사라진다', k3.cook.hired && !k3.cook.footpad && k3.cook.cooked >= 1 && k3.cook.out >= 1, JSON.stringify(k3.cook));

    // K4 덮밥 솥: 구이 한 판씩 밥 위에 올려 simmer초(ECON.core.don)마다 덮밥 한 그릇
    const k4 = await ev(() => {
      const g = window.tunaDock.game;
      const K0 = window.K0;
      K0.upTo('pot');
      K0.away();
      const P = g.kitchen.pot;
      const sim = P.simmerTime();
      const o0 = P.out.count;
      const p0 = g.stats.potted;
      K0.put(P.in, 'gui', [0, 1, 0]);
      g.simulate(sim - 0.5);
      const early = { out: P.out.count - o0, state: P.state, pan: P.pan.count };
      g.simulate(2 * sim + 2.5);
      const made = P.out.items.slice(o0);
      return { sim, early, out: P.out.count - o0, potted: g.stats.potted - p0, kinds: made.map((m) => m.userData.kind), golds: made.map((m) => !!m.userData.gold), pan: P.pan.count, state: P.state };
    });
    check(`K4 구이 3판을 솥 받침에 올리면 한 판씩 짓어 ${k4.sim.toFixed(1)}초(ECON.core.don.simmer)마다 덮밥이 나온다(황금 구이는 황금 덮밥)`, k4.early.out === 0 && k4.early.state === 'simmer' && k4.early.pan === 1 && k4.out === 3 && k4.potted === 3 && k4.kinds.every((k) => k === 'jeon') && k4.golds.join() === 'false,true,false' && k4.pan === 0, JSON.stringify(k4));

    // K13 덮밥은 식당 창구(8칸, 덮밥 강화로 더)·주문 썰매 말고 받는 곳이 없고 썰매에는 한 종류만 실린다: 솥 선반에서는 받을 수 있는
    // 만큼만 집히고(창구에 두 칸 남으면 2그릇), 창구가 꽉 차면 집히지 않고 말풍선이 뜨며, 그보다 많이 든 덮밥은 선반에 서면 되돌아간다(화살표도 선반으로)
    const k13 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      const K = g.kitchen;
      const P = K.pot;
      const C = K.counter;
      const S = C.shop;
      const c = g.player.carry;
      // 재는 동안 창구의 덮밥이 팔리지 않게: 새 손님은 오지 않고 줄의 손님은 구이만 기다린다. 쉬는 주문 썰매는 오지 않는다
      const spawn0 = S.spawnT;
      S.spawnT = 1e9;
      for (const q of S.queue) {
        q.gourmet = false;
        q.kind = 'gui';
      }
      const O = g.orders;
      const ot0 = O ? O.t : 0;
      if (O && O.state === 'away') O.t = 1e9;
      const left = () => (O ? O.left('jeon') : 0);
      const [sx, sz] = P.source.stand;
      const cap = C.stacks.jeon.capacity;
      K0.away();
      K0.drop(c);
      K0.drop(C.stacks.jeon);
      K0.drop(P.out);
      K0.put(C.stacks.jeon, 'jeon', Array(cap - 2).fill(0));
      K0.put(P.out, 'jeon', [0, 0, 0, 0, 0, 0]);
      T.teleport(sx, sz);
      g.simulate(1.5);
      const pick = { cap, carry: c.count, kind: c.kind, shelf: P.out.count, want: K.jeonWant(), expect: Math.min(6, 2 + left()) };
      // 창구를 꽉 채운다: 빈손으로 선반에 서도 집히지 않고 말풍선
      K0.away();
      K0.drop(c);
      K0.drop(C.stacks.jeon);
      K0.put(C.stacks.jeon, 'jeon', Array(cap).fill(0));
      g.ui.headless = false;
      T.teleport(sx, sz);
      g.simulate(0.8);
      const el = g.ui.bubbles.get('hold');
      const full = { carry: c.count, want: K.jeonWant(), left: left(), bubble: !!el && !el.hidden, text: el ? el.textContent : '' };
      g.ui.headless = true;
      // 창구가 꽉 찬 채 덮밥 3그릇을 들었다: 화살표는 솥 선반, 선반에 서면 되돌아간다(꽉 찬 선반 위에도 얹는다)
      K0.away();
      K0.put(c, 'jeon', [0, 1, 0]);
      const spot = g.handsSpot('jeon');
      // 봇도 사람처럼: 주문 썰매도 창구도 못 받는 덮밥은 솥 선반으로 되돌리러 간다(꽉 찬 창구 앞에 서 있지 않는다). decide()는 게임을 바꾸지 않는다
      const m0 = g.money;
      g.money = 0;
      const d = g.autopilot.decide();
      g.money = m0;
      const bot = { why: d.why, at: [d.x, d.z], expect: P.back.canAccept('jeon') && !(O && O.state === 'waiting' && O.wants('jeon')) };
      const shelf0 = P.out.count;
      T.teleport(sx, sz);
      g.simulate(1.2);
      const back = { carry: c.count, shelf0, shelf: P.out.count, want: K.jeonWant(), spot, stand: [sx, sz], bot };
      K0.away();
      K0.drop(c);
      K0.drop(C.stacks.jeon);
      K0.drop(P.out);
      S.spawnT = Math.min(spawn0, 0.5);
      if (O && O.t === 1e9) O.t = Math.min(ot0, 5);
      g.simulate(0.1);
      return { pick, full, back };
    });
    check('K13 창구에 두 칸 남으면 솥 선반에서 덮밥이 받을 수 있는 만큼(2그릇)만 집힌다', k13.pick.kind === 'jeon' && k13.pick.carry === k13.pick.expect && k13.pick.shelf === 6 - k13.pick.carry, JSON.stringify(k13.pick));
    check('K13 창구가 꽉 차면 빈손으로 솥 선반에 서도 집히지 않고 "식당 창구가 꽉 찼어요" 말풍선이 뜬다', k13.full.left > 0 || (k13.full.carry === 0 && k13.full.bubble && k13.full.text.includes('꽉 찼')), JSON.stringify(k13.full));
    check('K13 창구가 꽉 찬 채 든 덮밥은 화살표가 솥 선반을 가리키고, 선반에 서면 되돌아간다(꽉 찬 선반 위에도)', k13.back.carry === Math.min(3, k13.back.want) && k13.back.shelf === k13.back.shelf0 + 3 - k13.back.carry && (k13.back.want > 0 || JSON.stringify(k13.back.spot) === JSON.stringify(k13.back.stand)), JSON.stringify(k13.back));
    check('K13 봇도 창구·주문 썰매가 못 받는 덮밥은 솥 선반으로 되돌리러 간다', !k13.back.bot.expect || (k13.back.bot.why === 'jeonBack' && same(k13.back.bot.at, k13.back.stand)), JSON.stringify(k13.back.bot));

    // K5 건너뛰어 받기: 덮밥을 기다리는 미식가가 맨 앞이어도 구이 손님이 먼저 받는다
    const k5 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      const C = g.kitchen.counter;
      const S = C.shop;
      K0.away();
      // 창구가 비어 있어 아무도 사지 못한다: 손님 둘이 자리에 설 때까지 기다린다
      for (let i = 0; i < 80 && !(S.queue.length >= 2 && S.queue[0].ready && S.queue[1].ready); i++) g.simulate(0.5);
      const q = S.queue;
      if (q.length < 2 || !q[0].ready || !q[1].ready) return { setup: false, n: q.length };
      const gm = q[0];
      const dn = q[1];
      gm.gourmet = true;
      gm.kind = 'jeon';
      gm.want = 1;
      gm.got = 0;
      gm.waitT = 0;
      dn.gourmet = false;
      dn.kind = 'gui';
      dn.want = 1;
      dn.got = 0;
      const shelf = { gui: C.stacks.gui.count, jeon: C.stacks.jeon.count };
      K0.put(g.player.carry, 'gui', [0, 0, 0]);
      T.teleport(C.stand[0], C.stand[1]);
      g.simulate(2);
      K0.away();
      const out = { setup: true, shelf, dinerGot: dn.got, dinerLeft: !q.includes(dn) && !dn.missed, gourmetIn: q.includes(gm), gourmetGot: gm.got, gourmetMissed: gm.missed };
      K0.drop(g.player.carry);
      return out;
    });
    check('K5 맨 앞 미식가가 덮밥을 기다려도 그 뒤 구이 손님이 2초 안에 받고, 미식가는 계속 기다린다', k5.setup && k5.shelf.gui === 0 && k5.shelf.jeon === 0 && k5.dinerGot >= 1 && k5.gourmetIn && k5.gourmetGot === 0 && !k5.gourmetMissed, JSON.stringify(k5));

    const partial = await ev(() => {
      const g = window.tunaDock.game;
      const K0 = window.K0;
      const S = g.kitchen.counter.shop;
      const gm = S.queue.find((c) => c.gourmet && c.ready && c.got === 0);
      if (!gm) return null;
      gm.want = 3;
      gm.waitT = 0;
      K0.drop(gm.basket);
      K0.put(S.stacks.jeon, 'jeon', [0]);
      const expected = S.priceOf(S.stacks.jeon.items[0]) + S.cfg.gourmet.tip;
      S.update(0.1, g.t);
      const bowls = gm.basket.count;
      gm.waitT = S.cfg.gourmet.patience - 0.15;
      let paid = 0;
      const onPaid = S.cfg.onPaid;
      S.cfg.onPaid = (c, total) => {
        if (c === gm) paid += total;
        onPaid(c, total);
      };
      S.update(0.1, g.t);
      const waiting = S.queue.includes(gm);
      for (let i = 0; i < 6; i++) S.update(0.1, g.t);
      S.cfg.onPaid = onPaid;
      return { waiting, paid, expected, bowls, got: gm.got, left: !S.queue.includes(gm), missed: gm.missed };
    });
    check('K5 여러 그릇을 바라는 미식가는 한 그릇만 받아도 기다리다가 기한이 지나면 받은 몫을 계산하고 떠난다', partial?.waiting && partial.left && !partial.missed && partial.got === 1 && partial.bowls === 1 && partial.paid === partial.expected, JSON.stringify(partial));

    // K6 주문 썰매: 다 채우면 1.8배 이상이 1번 돈 자리로, 시간이 다 되면 실은 만큼 제값
    // 값이 어느 돈 자리로 가는지 보려고 썰매가 값을 치르는 동안 두 돈 자리에 얹히는 지폐를 센다(검사용 감시, 제품 코드는 그대로)
    const k6a = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      K0.upTo('server');
      const O = g.orders;
      const rec = { a: 0, b: 0, on: false };
      const cA = g.tables[0].cash;
      const cB = g.tables[1].cash;
      const addA = cA.addBill.bind(cA);
      const addB = cB.addBill.bind(cB);
      cA.addBill = (v, ...r) => {
        if (rec.on) rec.a += v;
        return addA(v, ...r);
      };
      cB.addBill = (v, ...r) => {
        if (rec.on) rec.b += v;
        return addB(v, ...r);
      };
      const fin = O.finish.bind(O);
      O.finish = (full) => {
        rec.on = true;
        try {
          fin(full);
        } finally {
          rec.on = false;
        }
      };
      K0.rec = rec;
      K0.unwrap = () => {
        delete cA.addBill;
        delete cB.addBill;
        delete O.finish;
      };
      if (O.state === 'away') O.t = 0.01;
      for (let i = 0; i < 20 && O.state !== 'waiting'; i++) g.simulate(0.5);
      const first = O.first;
      const need = { ...O.need };
      const c = g.player.carry;
      K0.away();
      K0.drop(c);
      const o0 = g.stats.orders;
      const rev0 = g.stats.orderRevenue;
      let rounds = 0;
      while (O.state === 'waiting' && rounds < 6) {
        rounds++;
        const n = Math.max(0, Math.min(c.capacity - c.count, O.need.steak - O.got.steak));
        K0.put(c, 'steak', Array(n).fill(0));
        T.teleport(O.stand[0], O.stand[1]);
        g.simulate(0.8);
        K0.away();
      }
      // 떠나는 동안은 짐칸에 실은 것이 그대로 있다: 그 바탕값
      const base = O.base();
      return { first, need, rounds, state: O.state, base, pay: g.stats.orderRevenue - rev0, orders: g.stats.orders - o0, billsA: rec.a, billsB: rec.b, gold: g.flags.gold };
    });
    check(
      'K6 첫 주문을 다 채우면 바탕값의 1.8배 이상을 1번 돈 자리로 받고 주문 1건이 된다',
      k6a.first && k6a.need.steak > 0 && k6a.state === 'departing' && k6a.orders === 1 && k6a.base > 0 && k6a.pay >= Math.round(k6a.base * 1.8) && k6a.billsA === k6a.pay && k6a.billsB === 0 && !k6a.gold,
      JSON.stringify(k6a),
    );

    // 일꾼(일꾼 1·2호, 서빙 일꾼)은 주문 썰매에 아무것도 싣지 않는다
    const k6b = await ev(() => {
      const g = window.tunaDock.game;
      const K0 = window.K0;
      const O = g.orders;
      for (let i = 0; i < 20 && O.state !== 'away'; i++) g.simulate(0.5);
      O.t = 0.01;
      for (let i = 0; i < 20 && O.state !== 'waiting'; i++) g.simulate(0.5);
      K0.away();
      K0.drop(g.player.carry);
      // 요리사·서빙 일꾼이 쉬지 않게 그릴에 고기를 넣어 둔다
      K0.put(g.kitchen.grill.in, 'steak', Array(12).fill(0));
      const helpers = [...g.helpers, g.kitchen.server].filter(Boolean);
      const sinkFree = helpers.every((h) => h.sink !== O.sink);
      const st0 = g.stats.stocked;
      const got0 = { ...O.got };
      const bed0 = O.bed.count;
      g.simulate(40);
      return { state: O.state, need: O.need, got0, got: { ...O.got }, bed0, bed: O.bed.count, helpers: helpers.length, sinkFree, stocked: g.stats.stocked - st0 };
    });
    check(
      '주문 썰매는 일꾼에게서 아무것도 받지 않는다(40초 동안 일꾼 셋이 나르는 사이 실린 것 0)',
      k6b.state === 'waiting' && Object.values(k6b.got0).every((v) => v === 0) && Object.values(k6b.got).every((v) => v === 0) && k6b.bed0 === 0 && k6b.bed === 0 && k6b.helpers >= 3 && k6b.sinkFree && k6b.stocked > 0,
      JSON.stringify(k6b),
    );

    const k6c = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      const O = g.orders;
      const c = g.player.carry;
      K0.put(c, 'steak', [0, 1, 0]);
      T.teleport(O.stand[0], O.stand[1]);
      g.simulate(0.5);
      K0.away();
      const loaded = { ...O.got };
      const base = O.base();
      const m0 = g.stats.ordersMissed;
      const o0 = g.stats.orders;
      const rev0 = g.stats.orderRevenue;
      K0.rec.a = 0;
      K0.rec.b = 0;
      g.simulate(O.tLeft + 0.5);
      const out = { loaded, base, state: O.state, missed: g.stats.ordersMissed - m0, orders: g.stats.orders - o0, pay: g.stats.orderRevenue - rev0, billsA: K0.rec.a, billsB: K0.rec.b };
      K0.unwrap();
      return out;
    });
    check(
      'K6 시간이 다 된 주문은 실은 만큼 제값(1배)을 1번 돈 자리로 주고 놓친 주문 1건이 된다',
      k6c.loaded.steak === 3 && k6c.state !== 'waiting' && k6c.missed === 1 && k6c.orders === 0 && k6c.pay === Math.round(k6c.base) && k6c.billsA === k6c.pay && k6c.billsB === 0,
      JSON.stringify(k6c),
    );

    // K11 사람 묶음이 다 찬 채로 손님 80명을 불러도 예외 없이 건너뛴다
    const k11 = await ev(() => {
      const g = window.tunaDock.game;
      const P = g.people;
      const fillers = [];
      for (let i = 0; i < 400; i++) {
        const a = P.makeCustomer();
        if (!a) break;
        fillers.push(a);
      }
      let nulls = 0;
      let made = 0;
      let thrown = null;
      const orig = P.makeCustomer;
      P.makeCustomer = function (...a) {
        const r = orig.apply(this, a);
        if (r) made++;
        else nulls++;
        return r;
      };
      const shops = [g.tables[0].shop, g.tables[1].shop, g.kitchen.counter.shop];
      const q0 = shops.map((s) => s.queue.length);
      try {
        for (let i = 0; i < 80; i++) shops[i % shops.length].spawn();
        const q1 = shops.map((s) => s.queue.length);
        const spawned = { nulls, made };
        // 묶음이 찬 채로 몇 초 굴려도 예외가 없고, 자리를 비우면 다시 손님이 만들어진다
        g.simulate(3);
        for (const a of fillers) a.dispose();
        const made0 = made;
        g.simulate(6);
        // 줄이 다 차 있으면 6초 동안 아무 가게도 손님을 부르지 않을 수 있다: 묶음에 자리가 났는지는 한 번 직접 불러 본다
        const probe = P.makeCustomer();
        if (probe) probe.dispose();
        delete P.makeCustomer;
        return { filled: fillers.length, spawned, madeAfter: made - made0, q0, q1, thrown };
      } catch (e) {
        thrown = e.message;
        delete P.makeCustomer;
        return { filled: fillers.length, nulls, made, thrown };
      }
    });
    // 판매대 둘은 부를 때마다 사람을 만들려다 null을 받는다(80번 중 54번). 식당 창구는 보통 손님 자리(일곱 중 다섯)가 찼으면
    // 미식가가 뽑힌 때에만 만들려 한다(미식가 자리 떼어 두기): 그래서 80번을 다 세지 않고 판매대 몫만 본다
    check('K11 사람 묶음이 다 찬 채로 손님 80명을 불러도 예외 없이 건너뛰고(null), 자리가 나면 다시 온다', !k11.thrown && k11.filled > 0 && k11.spawned.nulls >= 54 && k11.spawned.made === 0 && same(k11.q0, k11.q1) && k11.madeAfter > 0, JSON.stringify(k11));

    // K12 칩·HUD: 튜토리얼 뒤 n/N 칩, 판매가 이어지면 1분에 $
    const k12 = await ev(() => {
      const g = window.tunaDock.game;
      g.ui.headless = false;
      g.simulate(1);
      const rate = document.getElementById('rate');
      const out = { step: document.getElementById('goal-step').textContent, want: `${g.unlocked.size}/${g.unlockTotal()}`, rateHidden: rate.hidden, rate: rate.textContent, value: g.rate() };
      g.ui.headless = true;
      return out;
    });
    check('K12 튜토리얼 뒤 목표 칩이 해금 수/전체 수를 보인다', k12.step === k12.want, JSON.stringify(k12));
    check('K12 판매가 이어지면 돈 아래에 1분에 $가 뜬다', !k12.rateHidden && /^1분에 \$[0-9,]+$/.test(k12.rate) && k12.value > 0, JSON.stringify(k12));

    // K8 축제 조건: 돈이 있어도 미식가·주문이 모자라면 잠겨 있고, 채우면 돈을 받는다
    const k8 = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      K0.before('festival');
      K0.away();
      const pad = K0.pad('festival');
      const s = g.stats;
      const n = pad.def.needs;
      const gm0 = s.gourmets;
      const or0 = s.orders;
      g.money = 30000;
      g.ui.headless = false;
      T.teleport(pad.x, pad.z);
      g.simulate(2);
      const locked = { visible: pad.visible, paid: pad.paid, lock: pad.lockText, bubble: g.ui.bubbles.has('lock-festival'), money: g.money, prepWaived: g.prepWaived };
      s.gourmets = Math.max(s.gourmets, n.gourmets);
      s.orders = Math.max(s.orders, n.orders);
      g.simulate(0.8);
      const opened = { paid: pad.paid, lock: pad.lockText, done: pad.done };
      g.ui.headless = true;
      K0.away();
      g.simulate(0.1);
      return { locked, opened, needs: n, want: `미식가 ${Math.min(gm0, n.gourmets)}/${n.gourmets}`, wantOrders: `주문 ${Math.min(or0, n.orders)}/${n.orders}` };
    });
    check(
      'K8 축제 패드는 조건이 모자라면 돈이 있어도 받지 않고 남은 조건을 보인다',
      !!k8.needs && k8.locked.visible && k8.locked.paid === 0 && k8.locked.money === 30000 && !k8.locked.prepWaived && typeof k8.locked.lock === 'string' && k8.locked.lock.includes(k8.want) && k8.locked.lock.includes(k8.wantOrders) && k8.locked.bubble,
      JSON.stringify(k8),
    );
    check('K8 미식가·주문을 채우면 축제 패드가 돈을 받는다', k8.opened.paid > 0 && k8.opened.lock === null && !k8.opened.done, JSON.stringify(k8.opened));

    check('K: 한 판 검사 중 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───────────── K14~K21 덮밥 강화: 칸·빠르기·선반·덮밥 손님·덮밥 일꾼·알림·셈·저장 ─────────────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await ev(INSTALL);
    await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      T.start();
      g.tut = 4;
      g.ui.headless = true;
      T.freeze(true);
      window.K0.upTo('bowl');
      window.K0.away();
      // 단계를 바로 맞춘다(Lv.0은 Mastery.apply가 건너뛰므로 요리 마당에도 직접)
      window.K0.lv = (L) => {
        g.mastery.byId.don.setLevel(L);
        g.mastery.apply('don', false);
        if (L === 0) g.kitchen.setDonLevel(0);
      };
    });

    // K14 단계마다 칸·짓는 초·선반 탑·덮밥 손님 확률·미식가 수
    const lvs = await ev(() => {
      const g = window.tunaDock.game;
      const K = g.kitchen;
      const out = [];
      const read = () => {
        const P = K.pot;
        const sh = P.md.shelf;
        return {
          lv: K.donLv,
          tray: P.in.capacity,
          shelf: P.out.capacity,
          counter: K.counter.stacks.jeon.capacity,
          simmer: P.simmerTime(),
          towers: sh.towers.length,
          layers: Math.ceil(P.out.capacity / sh.towers.length),
          planks: sh.planks.length,
          obs: P.shelfObs.length,
          obsLive: P.shelfObs.every((o) => g.obstacles.includes(o)),
          diner: K.counter.shop.cfg.extra.chance(),
          gMax: K.counter.shop.cfg.gourmet.max(),
          reserve: K.counter.shop.reserve(),
          inScene: P.root.parent === g.scene,
          desc: g.mastery.byId.don.def.desc,
        };
      };
      out.push(read());
      for (let L = 1; L <= 8; L++) {
        g.mastery.byId.don.setLevel(L);
        g.mastery.apply('don', false);
        out.push(read());
      }
      // 솥 모형은 하나만 장면에 있다(갈아 끼운 옛 모형은 치웠다)
      const pots = g.scene.children.filter((o) => o.userData && o === K.pot.root).length;
      return { out, pots };
    });
    const bad14 = [];
    for (const r of lvs.out) {
      const w = donWant(r.lv);
      const ok = r.tray === w.tray && r.shelf === w.shelf && r.counter === w.counter && near(r.simmer, w.simmer) && r.towers === w.towers && r.layers <= 5 && r.obs === r.planks && r.obsLive && near(r.diner, w.diner) && r.gMax === w.gMax && r.reserve === DON.gourmetMaxBase && r.inScene;
      if (!ok) bad14.push(JSON.stringify({ got: r, want: w }));
    }
    check('K14 덮밥 강화 Lv.0~8: 받침 8+L(14까지)·선반·창구 8+2L(20까지)·솥 3.0×0.9^L초(1.6까지)·덮밥 손님 0.10+0.05L(0.40까지)·미식가 2+⌊L/2⌋', lvs.out.length === 9 && bad14.length === 0, bad14.slice(0, 2).join(' | '));
    check('K14 선반 사발 탑이 Lv.2·4에 한 줄씩 늘고(2 → 3 → 4) 탑은 다섯 층을 넘지 않으며, 판마다 막는 칸이 있다', lvs.out.map((r) => r.towers).join() === '2,2,3,3,4,4,4,4,4' && lvs.out.every((r) => r.layers <= 5 && r.obs === r.planks), lvs.out.map((r) => `${r.lv}:${r.towers}t/${r.layers}층/${r.planks}판`).join(' '));
    check('K14 덮밥 강화 패드 설명이 솥·선반을 말한다', lvs.out[0].desc.includes('값·팁이 오르고 솥이 빨라지고 선반이 넓어져요'), lvs.out[0].desc);

    // K15 짓는 빠르기: 받침에 구이를 채우면 그릇 사이가 그 단계의 짓는 초다(Lv.0·2·4)
    const speeds = await ev(() => {
      const g = window.tunaDock.game;
      const K0 = window.K0;
      const K = g.kitchen;
      const P = K.pot;
      const res = [];
      for (const L of [0, 2, 4]) {
        K0.lv(L);
        K0.drop(P.out);
        K0.drop(P.pan);
        K0.drop(P.in);
        P.state = 'idle';
        P.t = 0;
        K0.put(P.in, 'gui', Array(Math.min(P.in.capacity, 6)).fill(0));
        const at = [];
        let n0 = g.stats.potted;
        const sim = P.simmerTime();
        for (let i = 0; i < Math.ceil((4 * sim + 1) * 60) && at.length < 4; i++) {
          g.simulate(1 / 60, 1 / 60);
          if (g.stats.potted > n0) {
            at.push(g.stats.time);
            n0 = g.stats.potted;
          }
          // 덮밥 일꾼·솥이 선반을 비우는 동안에도 짓기만 본다(선반이 차서 멈추지 않게)
          if (P.out.count > 2) K0.drop(P.out);
        }
        const gaps = at.slice(1).map((t, k) => t - at[k]);
        res.push({ L, sim, gaps: gaps.map((v) => Math.round(v * 1000) / 1000) });
      }
      return res;
    });
    check(`K15 솥 짓는 빠르기: 그릇 사이가 ${[0, 2, 4].map((L) => `Lv.${L} ${donWant(L).simmer.toFixed(2)}초`).join(' · ')}(한 프레임 안)`, speeds.every((s) => near(s.sim, donWant(s.L).simmer) && s.gaps.length >= 2 && s.gaps.every((d) => d >= s.sim - 1e-6 && d <= s.sim + 2.5 / 60)), JSON.stringify(speeds));

    // K16 덮밥 손님: 보통 손님이 덮밥을 더 사도 창구에는 미식가 몫 dinerKeep그릇이 늘 남는다. 값만 내고(팁 없음) 덮밥으로 센다.
    // 그 남긴 그릇은 미식가가 사 간다
    const diner = await ev((keep) => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      const K = g.kitchen;
      const C = K.counter;
      const S = C.shop;
      const G = S.cfg.gourmet;
      const P = K.pot;
      K0.lv(4);
      // 확률을 1로(덮밥 손님 셈은 kitchen.don.diner를 그때그때 읽는다), 미식가는 잠깐 오지 않게
      const don0 = K.don;
      K.don = { ...K.don, diner: 1 };
      const ch0 = G.chance;
      G.chance = () => 0;
      for (const q of S.queue) {
        if (!q.gourmet) continue;
        // 줄에 있던 미식가는 구이 손님으로 바꾼다(막 집은 덮밥은 내려놓는다: 아래에서 세는 덮밥 판매에 섞이지 않게)
        K0.drop(q.basket);
        q.got = 0;
        q.gourmet = false;
        q.kind = 'gui';
        q.want = 1;
      }
      // 새 덮밥이 오지 않게 솥·선반·일꾼 품을 비우고 솥 받침을 잠깐 막는다(덮밥 일꾼이 구이를 올리지 않게). 창구 구이는 넉넉히
      K0.drop(P.in);
      K0.drop(P.pan);
      P.state = 'idle';
      P.in.capacity = 0;
      K0.drop(P.out);
      if (K.bowl) K0.drop(K.bowl.carry);
      if (K.server) K0.drop(K.server.carry);
      K0.drop(C.stacks.jeon);
      K0.drop(C.stacks.gui);
      K0.put(C.stacks.gui, 'gui', Array(C.stacks.gui.capacity).fill(0));
      K0.put(C.stacks.jeon, 'jeon', Array(keep + 3).fill(0));
      const sales = [];
      const on = (kind, v) => kind === 'jeon' && sales.push(v);
      g.on('sale', on);
      const j0 = g.stats.jeongol;
      const d0 = g.stats.dishes;
      let low = C.stacks.jeon.count;
      for (let i = 0; i < 400; i++) {
        g.simulate(0.1);
        low = Math.min(low, C.stacks.jeon.count);
        if (C.stacks.gui.count < 6) K0.put(C.stacks.gui, 'gui', Array(12).fill(0));
      }
      const price = g.dishPrice({ userData: { kind: 'jeon', gold: false } });
      const regular = { left: C.stacks.jeon.count, low, bought: g.stats.jeongol - j0, sales: [...sales], price, gui: g.stats.dishes - d0 };
      // 미식가가 남긴 몫을 사 간다
      G.chance = () => 1;
      const gm0 = g.stats.gourmets;
      for (let i = 0; i < 600 && g.stats.gourmets === gm0; i++) g.simulate(0.1);
      const gourmet = { served: g.stats.gourmets - gm0, left: C.stacks.jeon.count };
      G.chance = ch0;
      K.don = don0;
      P.in.capacity = K.don.tray;
      g.listeners.sale.splice(g.listeners.sale.indexOf(on), 1);
      return { regular, gourmet };
    }, DON.dinerKeep);
    check(`K16 덮밥 손님은 창구에 미식가 몫(dinerKeep)을 늘 남긴다: ${DON.dinerKeep + 3}그릇이면 셋만 사 가고 ${DON.dinerKeep}그릇은 남는다`, diner.regular.low === DON.dinerKeep && diner.regular.left === DON.dinerKeep && diner.regular.bought === 3 && diner.regular.gui > 0, JSON.stringify(diner.regular));
    check('K16 덮밥 손님은 덮밥 값만 낸다(덮밥 몫 팁 없음)', diner.regular.sales.length === 3 && diner.regular.sales.every((v) => v === diner.regular.price), JSON.stringify(diner.regular.sales));
    check('K16 남겨 둔 덮밥은 미식가가 사 간다', diner.gourmet.served >= 1 && diner.gourmet.left < DON.dinerKeep, JSON.stringify(diner.gourmet));

    // K17 덮밥 일꾼은 한 번에 덮밥 4그릇을 나른다
    const bowl = await ev(() => {
      const g = window.tunaDock.game;
      const K0 = window.K0;
      const K = g.kitchen;
      const C = K.counter;
      const S = C.shop;
      const G = S.cfg.gourmet;
      const ch0 = G.chance;
      G.chance = () => 0;
      K0.drop(C.stacks.jeon);
      K0.drop(K.pot.out);
      K0.drop(K.pot.in);
      K0.put(K.pot.out, 'jeon', Array(K.pot.out.capacity).fill(0));
      let most = 0;
      for (let i = 0; i < 300; i++) {
        g.simulate(0.1);
        const B = K.bowl.carry;
        if (B.count && B.kind === 'jeon') most = Math.max(most, B.count);
      }
      G.chance = ch0;
      return { cap: K.bowl.carry.capacity, most, counter: C.stacks.jeon.count };
    });
    check(`K17 덮밥 일꾼 품은 ${DON.bowlCarry}(ECON.core.don.bowlCarry, 규칙 6: 3 → 4)이고 솥 선반의 덮밥을 한 번에 ${DON.bowlCarry}그릇씩 창구로 나른다`, bowl.cap === DON.bowlCarry && bowl.most === DON.bowlCarry, JSON.stringify(bowl));

    // K18 강화 패드로 한 단계 올리면 솥 위에 '선반 +2 · 솥이 빨라졌어요'가 뜨고, Lv.2·4에는 선반 모형이 넓어진다
    const up = await ev(() => {
      const g = window.tunaDock.game;
      const K0 = window.K0;
      const K = g.kitchen;
      const pad = g.mastery.byId.don;
      K0.lv(1);
      K0.drop(K.pot.out);
      K0.put(K.pot.out, 'jeon', Array(K.pot.out.capacity).fill(0));
      const root0 = K.pot.root;
      const towers0 = K.pot.md.shelf.towers.length;
      g.ui.headless = false;
      g.mastery.levelUp(pad);
      const kept = K.pot.out.count;
      const items = K.pot.out.items.every((m) => m.parent === K.pot.md.anchors.out);
      g.simulate(0.2);
      const el = g.ui.bubbles.get('pot');
      const two = { lv: pad.level, text: K.pot.upText, upT: K.pot.upT, bubble: !!el && !el.hidden ? el.textContent : null, towers: K.pot.md.shelf.towers.length, swapped: K.pot.root !== root0 && !root0.parent, kept, cap: K.pot.out.capacity, items };
      g.simulate(4);
      const gone = !g.ui.bubbles.get('pot') || g.ui.bubbles.get('pot').textContent !== two.text;
      g.mastery.levelUp(pad);
      const three = { lv: pad.level, text: K.pot.upText, towers: K.pot.md.shelf.towers.length };
      g.mastery.levelUp(pad);
      const four = { lv: pad.level, text: K.pot.upText, towers: K.pot.md.shelf.towers.length, planks: K.pot.md.shelf.planks.length, obs: K.pot.shelfObs.length };
      g.ui.headless = true;
      return { towers0, two, gone, three, four };
    });
    check('K18 Lv.2로 올리면 솥 위에 "선반 +2 · 솥이 빨라졌어요"가 뜨고(3초쯤 뒤 사라진다) 선반이 탑 3줄 모형으로 바뀐다(사발은 그대로 옮겨 간다)', up.towers0 === 2 && up.two.lv === 2 && up.two.text === '선반 +2 · 솥이 빨라졌어요' && up.two.bubble === up.two.text && up.two.towers === 3 && up.two.swapped && up.two.kept === donWant(1).shelf && up.two.cap === donWant(2).shelf && up.two.items && up.gone, JSON.stringify(up));
    check('K18 Lv.4에는 낮은 디딤판 위에 탑이 하나 더(4줄, 판 둘·막는 칸 둘)', up.three.towers === 3 && up.four.lv === 4 && up.four.towers === 4 && up.four.planks === 2 && up.four.obs === 2 && up.four.text === '선반 +2 · 솥이 빨라졌어요', JSON.stringify({ three: up.three, four: up.four }));

    // K19 '한 단계 더 올리면 1분 +$N': 값 오름 몫에, 요리 마당 기록으로 적게 잡은 '더 팔 덮밥'(더 지을 수 있는 수와 더 살 사람 가운데 작은 것)을 더한다
    const gain = await ev(() => {
      const g = window.tunaDock.game;
      const K0 = window.K0;
      const K = g.kitchen;
      const M = g.mastery;
      const track = M.byId.don.track;
      K0.lv(2);
      // 덮밥 판매 기록(170초)을 새로 채운다: 1분에 $3,000
      M.sales.delete('jeon');
      M.logSale('jeon', 1);
      const s = M.sales.get('jeon');
      s.sum.fill(0);
      s.at.fill(-1);
      s.first = g.stats.time - 170;
      M.logSale('jeon', (3000 * 170) / 60);
      const price = M.priceNow(track);
      const fresh = (vals) => {
        K.log = new K.log.constructor(g);
        K.log.add('made', 0);
        K.log.first = g.stats.time - 120;
        for (const [k, v] of Object.entries(vals)) K.log.add(k, v);
        return { x: K.donExtra(), gain: M.gainPerMin(track), text: M.gainText(track) };
      };
      // 덮밥 강화가 값만 올렸다면
      const base = (() => {
        K.log = new K.log.constructor(g);
        return M.gainPerMin(track);
      })();
      return {
        L: K.donLv,
        price,
        base,
        // 선반이 꽉 차 솥이 쉰다(파는 쪽이 막혔다): 덮밥을 볼 수 있던 보통 손님 1분 20명 × 늘어나는 확률 0.05 = 1그릇
        demand: fresh({ block: 60, reg: 40 }),
        // 솥이 굶는다(구이가 모자라다): 더 빨라져도 더 못 판다
        starved: fresh({ reg: 40 }),
        // 받침에 구이가 밀려 솥이 쉬지 않고 덮밥이 모자라 놓친 손님이 있다: 빨라진 만큼만
        speed: fresh({ backlog: 108, unmet: 10 }),
      };
    });
    {
      const w = donWant(gain.L);
      const n = donWant(gain.L + 1);
      const next = gain.price * ((1 + MASTERY.step * (gain.L + 1)) / (1 + MASTERY.step * gain.L));
      const rateA = 60 / w.simmer;
      const rateB = 60 / n.simmer;
      const sp = Math.min(0.9 * (rateB - rateA), 5);
      const ok = gain.base > 0 && near(gain.demand.x.bowls, 1, 1e-9) && near(gain.demand.gain - gain.base, next, 1e-6) && gain.starved.x.bowls === 0 && near(gain.starved.gain, gain.base, 1e-9) && near(gain.speed.x.bowls, sp, 1e-9) && near(gain.speed.gain - gain.base, sp * next, 1e-6) && /^한 단계 더 올리면 1분 \+\$[0-9,]+쯤$/.test(gain.demand.text);
      check('K19 덮밥 강화 "1분 +$N": 값 오름 몫 + 더 팔 덮밥 × 다음 단계 한 그릇 값(파는 쪽이 막히면 늘어나는 손님만, 솥이 굶으면 0, 구이가 밀리면 빨라진 만큼)', ok, JSON.stringify({ gain, next, sp }));
    }

    check('K14~K23: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───────────── K21 단계마다 저장 → 불러오기(칸이 먼저 넓어지고 든 것은 그대로), 상한을 넘는 저장도 잃지 않는다 ─────────────
  {
    const first = await open('?nosave&nofx&fixed');
    await first.page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await first.page.evaluate(INSTALL);
    const saves = await first.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      T.start();
      g.tut = 4;
      g.ui.headless = true;
      T.freeze(true);
      K0.upTo('bowl');
      K0.away();
      const K = g.kitchen;
      const P = K.pot;
      const C = K.counter;
      const S = C.shop;
      const F = K0.flags;
      const out = [];
      for (const L of [0, 2, 4, 6]) {
        g.mastery.byId.don.setLevel(L);
        g.mastery.apply('don', false);
        if (L === 0) K.setDonLevel(0);
        // 손님이 바구니에 든 것·일꾼 품은 저장이 창구로 접는다: 비워 두고 칸만 꽉 채운다(황금 몇 개)
        for (const c of S.queue) K0.drop(c.basket);
        for (const h of [K.bowl, K.server, K.prep]) if (h) K0.drop(h.carry);
        K0.drop(P.pan);
        P.state = 'idle';
        for (const [st, kind] of [[P.in, 'gui'], [P.out, 'jeon'], [C.stacks.jeon, 'jeon']]) {
          K0.drop(st);
          K0.put(st, kind, Array.from({ length: st.capacity }, (_, i) => (i % 3 === 1 ? 1 : 0)));
        }
        const save = JSON.parse(JSON.stringify(g.serialize()));
        out.push({ L, save, caps: { tray: P.in.capacity, shelf: P.out.capacity, counter: C.stacks.jeon.capacity }, lists: { potIn: F(P.in), potOut: F(P.out), counterJeon: F(C.stacks.jeon) } });
      }
      return out;
    });
    await first.ctx.close();
    const errs = [...first.errors];
    const bad21 = [];
    for (const s of saves) {
      const w = donWant(s.L);
      const b = await boot(s.save);
      const back = await b.page.evaluate(() => {
        const g = window.tunaDock.game;
        const F = window.K0.flags;
        const K = g.kitchen;
        return { lv: g.mastery.byId.don.level, donLv: K.donLv, caps: { tray: K.pot.in.capacity, shelf: K.pot.out.capacity, counter: K.counter.stacks.jeon.capacity }, towers: K.pot.md.shelf.towers.length, lists: { potIn: F(K.pot.in), potOut: F(K.pot.out), counterJeon: F(K.counter.stacks.jeon) } };
      });
      errs.push(...b.errors);
      const ok = back.lv === s.L && back.donLv === s.L && back.caps.tray === w.tray && back.caps.shelf === w.shelf && back.caps.counter === w.counter && back.towers === w.towers && same(back.lists, s.lists) && same(s.save.kitchen.potOut, s.lists.potOut) && same(s.save.kitchen.counterJeon, s.lists.counterJeon);
      if (!ok) bad21.push(JSON.stringify({ L: s.L, back, saved: { caps: s.caps, kitchen: s.save.kitchen } }));
      await b.ctx.close();
    }
    check('K21 덮밥 강화 Lv.0·2·4·6에서 칸을 꽉 채워 저장하고 다시 열면 단계·칸·선반 탑·든 덮밥과 구이(황금 포함)가 그대로다', saves.length === 4 && bad21.length === 0, bad21.slice(0, 1).join(' | '));

    // 지금 상한보다 많이 든 저장(손댄 저장·단계가 깎인 저장): Lv.0 판에 솥 받침 구이 14 · 선반 20 · 창구 덮밥 20 → 하나도 잃지 않는다
    // (넘친 덮밥은 창구에 상한을 넘겨 두고 손님이 사 갈 때까지 둔다, 넘친 구이는 그릴 출구·창구 구이 칸으로)
    const over = JSON.parse(JSON.stringify(saves[0].save));
    over.kitchen = { ...over.kitchen, potIn: Array(14).fill(0), potOut: [1, ...Array(19).fill(0)], counterJeon: Array(20).fill(0), grillOut: [], counterGui: [] };
    const o = await boot(over);
    const ob = await o.page.evaluate(() => {
      const g = window.tunaDock.game;
      const K = g.kitchen;
      const C = K.counter;
      const n = (st) => st.count;
      const gold = (st) => st.items.filter((m) => m.userData.gold).length;
      return { lv: K.donLv, potIn: n(K.pot.in), potOut: n(K.pot.out), counterJeon: n(C.stacks.jeon), grillOut: n(K.grill.out), counterGui: n(C.stacks.gui), goldJeon: gold(K.pot.out) + gold(C.stacks.jeon), capJeon: C.stacks.jeon.capacity };
    });
    errs.push(...o.errors);
    await o.ctx.close();
    check('K21 상한을 넘는 저장도 열면 덮밥 40그릇·구이 14판을 하나도 잃지 않는다(넘친 덮밥은 창구에 두고 사 가면 준다)', ob.lv === 0 && ob.potOut + ob.counterJeon === 40 && ob.goldJeon === 1 && ob.potIn + ob.grillOut + ob.counterGui === 14 && ob.potIn === donWant(0).tray && ob.counterJeon > ob.capJeon, JSON.stringify(ob));
    check('K21: 콘솔 에러 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  }

  // ───────────── K9 v3 저장 → 불러오기(기계 속은 앞 단계로, 서빙 품·안 낸 바구니는 창구로) ─────────────
  {
    const first = await open('?nosave&nofx&fixed');
    await first.page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await first.page.evaluate(INSTALL);
    const snap = await first.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      T.start();
      g.tut = 4;
      g.ui.headless = true;
      T.freeze(true);
      // 마디 차례(UNLOCKS 순서)로 덮밥 솥까지: 서빙 일꾼(마디 8)은 솥(마디 9)보다 앞이다
      K0.upTo('pot');
      K0.away();
      const K = g.kitchen;
      K0.put(K.grill.in, 'steak', [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0]);
      K0.put(K.pot.in, 'gui', [0, 1, 0, 0]);
      K0.put(K.grill.out, 'gui', [1, 0, 0, 1, 0]);
      K0.put(K.pot.out, 'jeon', [1, 0]);
      K0.put(K.counter.stacks.gui, 'gui', [0, 0, 1, 0, 0, 0, 1]);
      K0.put(K.counter.stacks.jeon, 'jeon', [1]);
      K0.drop(g.player.carry);
      K0.put(g.player.carry, 'gui', [1, 0, 1, 0]);
      // 요리사가 석쇠에 두 장을 올리고, 솥이 구이 한 판을 밥에 얹어 짓기 시작하고, 서빙 일꾼이 집기 시작할 만큼만
      g.simulate(0.3);
      const F = K0.flags;
      const S = K.server;
      const baskets = (kind) => K.counter.shop.queue.flatMap((c) => c.basket.items.filter((m) => m.userData.kind === kind).map((m) => (m.userData.gold ? 1 : 0)));
      const expect = {
        grillIn: [...F(K.grill.in), ...F(K.grill.grate)],
        grillOut: F(K.grill.out),
        potIn: [...F(K.pot.in), ...F(K.pot.pan)],
        potOut: F(K.pot.out),
        counterGui: [...F(K.counter.stacks.gui), ...F(S.carry), ...baskets('gui')],
        counterJeon: [...F(K.counter.stacks.jeon), ...baskets('jeon')],
      };
      const live = { grate: K.grill.grate.count, grill: K.grill.state, pan: K.pot.pan.count, pot: K.pot.state, server: S.carry.count };
      const save = JSON.parse(JSON.stringify(g.serialize()));
      return { save, expect, live, carry: F(g.player.carry), carryKind: g.player.carry.kind, money: g.money, unlocked: [...g.unlocked] };
    });
    check('K9 저장 직전: 석쇠 위 2장이 굽는 중이고 덮밥 솥이 구이 한 판으로 짓는 중', snap.live.grate === 2 && snap.live.grill === 'cook' && snap.live.pan === 1 && snap.live.pot === 'simmer', JSON.stringify(snap.live));
    const k = snap.save.kitchen || {};
    const folded = ['grillIn', 'grillOut', 'potIn', 'potOut', 'counterGui', 'counterJeon'].every((key) => same(k[key], snap.expect[key]));
    // 지금 저장 꼴은 v4(모듈 칸이 mods 아래: game.js SAVE_V). 요리 마당 칸(kitchen)의 꼴은 v3과 같다
    check('K9 저장(v4)은 석쇠·솥 안을 앞 단계로, 서빙 품·안 낸 바구니를 창구로 접는다(황금 포함)', snap.save.v === 4 && folded && snap.save.carryKind === 'gui' && same(snap.save.carry, [1, 0, 1, 0]), JSON.stringify({ kitchen: k, expect: snap.expect, carryKind: snap.save.carryKind }));
    await first.ctx.close();

    const second = await boot(snap.save);
    const back = await second.page.evaluate(() => {
      const g = window.tunaDock.game;
      const F = window.K0.flags;
      const K = g.kitchen;
      return {
        lists: K
          ? { grillIn: F(K.grill.in), grillOut: F(K.grill.out), potIn: K.pot ? F(K.pot.in) : null, potOut: K.pot ? F(K.pot.out) : null, counterGui: F(K.counter.stacks.gui), counterJeon: F(K.counter.stacks.jeon) }
          : null,
        empty: K ? { grate: K.grill.grate.count, pan: K.pot ? K.pot.pan.count : -1, server: K.server ? K.server.carry.count : -1, cook: K.grill.cookHired } : null,
        carry: F(g.player.carry),
        carryKind: g.player.carry.kind,
        carryKinds: [...new Set(g.player.carry.items.map((m) => m.userData.kind))],
        money: g.money,
        unlocked: [...g.unlocked],
      };
    });
    const st2 = await shown(second.page);
    check('K9 다시 열면 요리 마당 더미가 접은 그대로(개수·황금) 돌아오고 기계와 서빙 품은 비어 있다', !!back.lists && same(back.lists, k) && back.empty.grate === 0 && back.empty.pan === 0 && back.empty.server === 0 && back.empty.cook, JSON.stringify({ back: back.lists, saved: k, empty: back.empty }));
    check('K9 다시 열면 플레이어가 구이를 그대로 들고 있다(스테이크로 바뀌지 않는다)', back.carryKind === 'gui' && same(back.carryKinds, ['gui']) && same(back.carry, snap.carry), JSON.stringify({ carry: back.carry, kinds: back.carryKinds }));
    check('K9 돈·해금이 그대로이고 예외 없이 열린다', back.money === snap.money && same(back.unlocked, snap.unlocked) && !st2.fatal && st2.label.includes('이어서'), JSON.stringify({ money: back.money, n: back.unlocked.length, st2 }));
    check('K9: 콘솔 에러 없음', first.errors.length + second.errors.length === 0, [...first.errors, ...second.errors].slice(0, 3).join(' | '));
    await second.ctx.close();
  }

  // ───────────── v2 저장(옛 판) ─────────────
  {
    // 황금 레이저 전의 중간 판: 조건 면제 없이, 해금·돈·나눠 낸 돈이 그대로
    const mid = {
      v: 2,
      money: 1234,
      unlocked: OLD17.slice(0, 9),
      paid: { armB: 700, flags: 300 },
      tut: 4,
      stats: { time: 400, caught: 30, sold: 100, revenue: 1500, collected: 1600 },
      finale: false,
      player: [0.4, 0.1],
      heaps: [[0, 0, 1], [0]],
      tables: [[0], [0]],
      cash: [[10], []],
      carry: [0, 0],
    };
    const a = await boot(mid);
    const r = await a.page.evaluate(() => {
      const g = window.tunaDock.game;
      const pad = window.K0.pad;
      // 축제 패드는 돈을 못 낸다(1단계 패드를 다 산 판도 아니고 조건을 면제받지 않은 판이다)
      return { unlocked: [...g.unlocked], money: g.money, prepWaived: g.prepWaived, armB: pad('armB').paid, flags: pad('flags').paid, festival: g.padOpen(pad('festival')), kitchen: !!g.kitchen };
    });
    const sa = await shown(a.page);
    check('v2 중간 저장(황금 레이저 전)은 조건 면제 없이 해금·돈·나눠 낸 돈이 그대로 열린다', !sa.fatal && same(r.unlocked, mid.unlocked) && r.money === 1234 && r.prepWaived === false && r.armB === 700 && r.flags === 300 && !r.festival && !r.kitchen, JSON.stringify(r));
    check('v2 중간 저장: 콘솔 에러 없음', a.errors.length === 0, a.errors.slice(0, 3).join(' | '));
    await a.ctx.close();

    // K10 황금 레이저까지 산 v2 판: 축제 조건을 면제하고, 축제 패드가 보이고 돈을 받는다(요리 마당이 없어도)
    const late = {
      v: 2,
      money: 20000,
      unlocked: OLD17.slice(0, 16),
      paid: { festival: 5000 },
      tut: 4,
      stats: { time: 1300, caught: 700, sold: 4000, revenue: 60000, collected: 60000 },
      finale: false,
      player: [0.4, 0.1],
      heaps: [[0, 1], [0]],
      tables: [[], []],
      cash: [[], []],
      carry: [],
    };
    const b = await boot(late);
    const r10 = await b.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const pad = window.K0.pad('festival');
      const loaded = { unlocked: [...g.unlocked], prepWaived: g.prepWaived, visible: pad.visible, paid: pad.paid, kitchen: !!g.kitchen };
      T.start();
      g.ui.headless = true;
      T.freeze(true);
      T.teleport(pad.x, pad.z);
      g.simulate(0.8);
      return { loaded, after: { paid: pad.paid, lock: pad.lockText, done: pad.done } };
    });
    const sb = await shown(b.page);
    check('K10 황금 레이저까지 산 v2 저장은 해금을 하나도 잃지 않고 축제 조건이 면제된다', !sb.fatal && same(r10.loaded.unlocked, late.unlocked) && r10.loaded.prepWaived === true && !r10.loaded.kitchen, JSON.stringify(r10.loaded));
    check('K10 그 판의 축제 패드가 보이고 나눠 낸 $5,000이 남아 있으며 돈을 더 받는다', r10.loaded.visible && r10.loaded.paid === 5000 && r10.after.paid > 5000 && r10.after.lock === null, JSON.stringify(r10));
    check('K10: 콘솔 에러 없음', b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
    await b.ctx.close();
  }

  // ───────────── v3 저장: 깨진 새 칸 ─────────────
  {
    const bad = {
      v: 3,
      money: 777,
      unlocked: INTERIM.slice(0, INTERIM.indexOf('yard') + 1),
      paid: { cook: 200 },
      tut: 4,
      stats: { time: 300, sold: 50, orders: 2, gourmets: { toString: null } },
      finale: false,
      finaleSeen: false,
      run: { id: RUN_ID, taint: false, sent: false, legacy: false },
      player: [0.4, 0.1],
      carryKind: { toString: null },
      carry: [1, 0, 0],
      heaps: [[0, 1], [1]],
      backlog: [[], []],
      tables: [[0], []],
      cash: [[20], []],
      kitchen: 'x',
      events: [],
      firsts: 5,
      prepWaived: false,
    };
    const c = await boot(bad);
    const r = await c.page.evaluate(() => {
      const g = window.tunaDock.game;
      const F = window.K0.flags;
      const K = g.kitchen;
      return {
        unlocked: [...g.unlocked],
        money: g.money,
        time: g.stats.time,
        sold: g.stats.sold,
        statOrders: g.stats.orders,
        gourmets: g.stats.gourmets,
        carry: F(g.player.carry),
        carryKinds: [...new Set(g.player.carry.items.map((m) => m.userData.kind))],
        heapA: F(g.lines[0].laser.heap),
        kitchen: K ? [K.grill.in.count, K.grill.out.count, K.counter.stacks.gui.count, K.counter.stacks.jeon.count] : null,
        orders: g.orders ? { state: g.orders.state, t: g.orders.t } : null,
        tide: g.tide ? g.tide.state : null,
        // 숫자 firsts는 버려진다. 그 뒤 안내가 통계(주문 2건)를 보고 끝낸 단계를 스스로 적는 것은 맞다
        firsts: [...g.firsts],
        prepWaived: g.prepWaived,
        cookPaid: window.K0.pad('cook').paid,
        id: g.run.id,
      };
    });
    const sc = await shown(c.page);
    check(
      '새 칸이 깨진 v3 저장(kitchen 글자, events 배열, firsts 숫자, 묶음 carryKind·미식가 수)도 예외 없이 열린다',
      !sc.fatal && !sc.disabled && c.errors.length === 0 && !!r.kitchen && same(r.kitchen, [0, 0, 0, 0]) && r.firsts.every((k) => typeof k === 'string' && ['orders', 'yard', 'k1', 'k2', 'k3', 'p1', 'p2', 'gourmet', 'needs'].includes(k)) && r.gourmets === 0 && r.orders && r.orders.state === 'away' && Number.isFinite(r.orders.t) && r.tide === 'off' && r.prepWaived === false,
      `${JSON.stringify({ sc, r })} ${c.errors.slice(0, 2).join(' | ')}`,
    );
    check(
      '깨진 v3 저장의 멀쩡한 칸(해금·돈·통계·품·더미·나눠 낸 돈·판 이름표)은 그대로 산다',
      same(r.unlocked, bad.unlocked) && r.money === 777 && r.time === 300 && r.sold === 50 && r.statOrders === 2 && r.cookPaid === 200 && r.id === RUN_ID && same(r.carry, [1, 0, 0]) && same(r.carryKinds, ['steak']) && same(r.heapA, [0, 1]),
      JSON.stringify(r),
    );
    await c.ctx.close();
  }

  // ───────────── v3 저장: 옛 일자 트리 판이 남긴 저장 ─────────────
  {
    // 모든 해금을 그 판의 순서로 산 v3(축제까지 끝낸 판)
    const full = {
      v: 3,
      money: 4321,
      unlocked: INTERIM,
      paid: {},
      tut: 4,
      stats: { caught: 900, gold: 60, sold: 5000, stocked: 6000, collected: 90000, revenue: 90000, time: 1500, festTime: 1400, cooked: 300, potted: 40, dishes: 200, jeongol: 30, gourmets: 30, gourmetsMissed: 4, orders: 8, ordersMissed: 1, dishRevenue: 20000, orderRevenue: 9000, tides: 6 },
      finale: true,
      finaleSeen: true,
      run: { id: RUN_ID, taint: false, sent: false, legacy: false },
      player: [0.4, 0.1],
      carryKind: 'gui',
      carry: [1, 0],
      heaps: [[0], [1]],
      backlog: [[], []],
      tables: [[0], [0]],
      cash: [[50], [60]],
      kitchen: { grillIn: [0, 1, 0], grillOut: [1], potIn: [0], potOut: [1, 0], counterGui: [0, 0, 1], counterJeon: [1] },
      events: { orderIn: 30, tideIn: 100 },
      firsts: ['orders', 'yard', 'k1', 'k2', 'k3', 'p1', 'p2', 'gourmet', 'needs'],
      prepWaived: false,
    };
    const e = await boot(full);
    const r = await e.page.evaluate(() => {
      const g = window.tunaDock.game;
      const F = window.K0.flags;
      const K = g.kitchen;
      return {
        unlocked: [...g.unlocked],
        money: g.money,
        finale: g.finale,
        prepWaived: g.prepWaived,
        gourmets: g.stats.gourmets,
        orders: g.stats.orders,
        lists: K ? { grillIn: F(K.grill.in), grillOut: F(K.grill.out), potIn: K.pot ? F(K.pot.in) : null, potOut: K.pot ? F(K.pot.out) : null, counterGui: F(K.counter.stacks.gui), counterJeon: F(K.counter.stacks.jeon) } : null,
        staff: K ? { cook: K.grill.cookHired && !!K.cook, pot: !!K.pot, server: !!K.server } : null,
        desk: g.orders ? { state: g.orders.state, t: g.orders.t } : null,
        tide: g.tide ? { state: g.tide.state, t: g.tide.t } : null,
        carry: F(g.player.carry),
        carryKind: g.player.carry.kind,
        firsts: [...g.firsts],
        festTree: !!g.festLights && !g.festTree,
        pads: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id),
        id: g.run.id,
      };
    });
    const se = await shown(e.page);
    // 그 판 뒤에 생긴 패드는 마디 차례로 뜬다: 덜 산 첫 마디(마디 3)의 꼬치 화로 하나. 꼬치 화로 2호·화물 썰매를 마저 사야
    // 축제를 끝낸 판의 2단계(부두 시장)가 뜬다
    const NEW_PADS = ['skewerA'];
    check('중간 공개판의 v3 저장(모든 해금을 그 판의 순서로 산 판)이 해금을 하나도 잃지 않고 열린다(그 뒤에 생긴 패드만 뜬다)', !se.fatal && same(r.unlocked, INTERIM) && same(r.pads, NEW_PADS) && r.finale && r.festTree && r.money === 4321 && r.prepWaived === false && r.id === RUN_ID, JSON.stringify({ se, unlocked: r.unlocked.length, pads: r.pads, finale: r.finale }));
    // 규칙 3 전의 저장이라 솥 입구는 구이였다: 지금 덮밥 솥도 구이를 받으니 그대로 돌아온다
    const lists3 = { ...full.kitchen };
    check('그 판의 요리 마당·요리사·솥·서빙·주문 썰매·물때·품·통계·안내 기록이 그대로 돌아온다(솥 입구 구이도 그대로)', same(r.lists, lists3) && r.staff && r.staff.cook && r.staff.pot && r.staff.server && r.desk && r.desk.state === 'away' && r.desk.t === 30 && r.tide && r.tide.state === 'off' && r.tide.t === 100 && r.carryKind === 'gui' && same(r.carry, [1, 0]) && r.gourmets === 30 && r.orders === 8 && same(r.firsts, full.firsts), JSON.stringify(r));
    check('중간 공개판 v3 저장: 콘솔 에러 없음', e.errors.length === 0, e.errors.slice(0, 3).join(' | '));
    await e.ctx.close();

    // v2(황금 레이저까지)에서 넘어와 조건 면제로 요리 마당 없이 축제를 연 v3 판
    const waived = {
      v: 3,
      money: 900,
      unlocked: [...OLD17.slice(0, 12), 'orders', ...OLD17.slice(12)],
      paid: {},
      tut: 4,
      stats: { caught: 800, sold: 4500, revenue: 70000, collected: 70000, time: 1600, festTime: 1550, orders: 1 },
      finale: true,
      finaleSeen: true,
      run: { id: RUN_ID, taint: false, sent: false, legacy: false },
      player: [0.4, 0.1],
      carryKind: 'steak',
      carry: [0, 0, 1],
      heaps: [[0], [0]],
      backlog: [[], []],
      tables: [[], []],
      cash: [[], []],
      events: { orderIn: 40, tideIn: 120 },
      firsts: ['orders'],
      prepWaived: true,
    };
    const w = await boot(waived);
    const rw = await w.page.evaluate(() => {
      const g = window.tunaDock.game;
      return { unlocked: [...g.unlocked], prepWaived: g.prepWaived, finale: g.finale, festTree: !!g.festLights && !g.festTree, kitchen: !!g.kitchen, desk: g.orders ? g.orders.state : null, tide: g.tide ? g.tide.state : null, carry: g.player.carry.count };
    });
    const sw = await shown(w.page);
    check('조건 면제로 요리 마당 없이 축제를 연 v3 저장도 해금을 하나도 잃지 않고 열린다', !sw.fatal && same(rw.unlocked, waived.unlocked) && rw.prepWaived === true && rw.finale && rw.festTree && !rw.kitchen && rw.desk === 'away' && rw.tide === 'off' && rw.carry === 3, JSON.stringify(rw));
    check('조건 면제 v3 저장: 콘솔 에러 없음', w.errors.length === 0, w.errors.slice(0, 3).join(' | '));
    await w.ctx.close();
  }

  // ───────────── 축제 뒤 "처음부터": 요리 마당·주문·물때가 하나도 남지 않는다 ─────────────
  {
    // 실제 저장소를 쓰는 판(?nosave 없음)이어야 지우는 길이 실제로 돈다
    const { ctx, page, errors } = await open('?nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await page.click('#btn-start');
    await page.waitForTimeout(600);
    await ev(INSTALL);
    const before = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      const K0 = window.K0;
      g.tut = 4;
      K0.before('festival');
      // 주문 썰매를 세우고, 금빛 물결 예고를 당기고, 그릴이 굽게 한 채로
      g.orders.t = 0.01;
      g.tide.t = 0.01;
      K0.put(g.kitchen.grill.in, 'steak', Array(10).fill(0));
      K0.put(g.kitchen.pot.in, 'gui', [0, 0, 0]);
      const st = g.kitchen.stands.grillIn;
      T.teleport(st[0], st[1]);
      const c0 = g.stats.cooked;
      g.simulate(5);
      const hid = (id) => document.getElementById(id).hidden;
      return { order: g.orders.state, tide: g.tide.state, cooked: g.stats.cooked - c0, chipOrder: !hid('chip-order'), chipTide: !hid('chip-tide'), saved: !!localStorage.getItem('tuna-camp-save-v1') };
    });
    check('새 캠프 검사 준비: 주문 썰매가 서 있고 금빛 물결가 오고 그릴이 굽는다', before.order === 'waiting' && before.tide !== 'off' && before.cooked > 0 && before.chipOrder && before.chipTide && before.saved, JSON.stringify(before));
    await ev(() => window.tunaDock.game.unlock('festival', true));
    await page.waitForSelector('#finale:not([hidden])', { timeout: 60000 });
    await page.click('#btn-retry');
    await page.waitForSelector('#btn-reset-yes', { state: 'visible', timeout: 60000 });
    await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 240000 }), page.click('#btn-reset-yes')]);
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const fresh = await ev((key) => {
      const g = window.tunaDock.game;
      const s = g.stats;
      return {
        save: localStorage.getItem(key),
        label: document.getElementById('btn-start').textContent,
        kitchen: g.kitchen !== null,
        orders: g.orders !== null,
        tide: g.tide !== null,
        unlocked: g.unlocked.size,
        money: g.money,
        finale: g.finale,
        prepWaived: g.prepWaived,
        firsts: g.firsts.size,
        sinks: g.sinks.length,
        sources: g.sources.length,
        stats: [s.cooked, s.potted, s.dishes, s.jeongol, s.gourmets, s.orders, s.ordersMissed, s.tides],
        yardFloor: g.walkable(0, 13.5, 0.38),
      };
    }, SAVE_KEY);
    check(
      '축제 뒤 처음부터 다시 하면 저장이 지워지고 요리 마당·주문 썰매·물때가 하나도 없다',
      fresh.save === null && fresh.label === '캠프 열기' && !fresh.kitchen && !fresh.orders && !fresh.tide && fresh.unlocked === 0 && fresh.money === 0 && !fresh.finale && !fresh.prepWaived && fresh.firsts === 0 && fresh.sinks === 1 && fresh.sources === 1 && fresh.stats.every((v) => v === 0) && !fresh.yardFloor,
      JSON.stringify(fresh),
    );
    await page.click('#btn-start');
    await page.waitForTimeout(3200);
    const live = await ev(() => {
      const g = window.tunaDock.game;
      g.simulate(3);
      const hid = (id) => document.getElementById(id).hidden;
      const labels = [...document.querySelectorAll('#labels .bubble')].map((b) => b.className);
      return {
        chips: { order: hid('chip-order'), gourmet: hid('chip-gourmet'), tide: hid('chip-tide') },
        kitchenBubbles: labels.filter((c) => /order-sled|gourmet/.test(c)),
        keys: [...g.ui.bubbles.keys()].filter((k) => k === 'grill' || k === 'order-sled' || k === 'empty-D'),
        sizzle: !!g.audio.sz,
        finale: !document.getElementById('finale').hidden,
        toast: document.querySelector('#toast b').textContent,
        kitchen: g.kitchen !== null,
        orders: g.orders !== null,
        tide: g.tide !== null,
      };
    });
    check(
      '새 캠프를 시작해도 주문·미식가·물때 딱지, 요리 말풍선, 지글 소리, 지난 완성 카드가 남지 않는다',
      live.chips.order && live.chips.gourmet && live.chips.tide && live.kitchenBubbles.length === 0 && live.keys.length === 0 && !live.sizzle && !live.finale && !/물결|물때|주문|미식가/.test(live.toast) && !live.kitchen && !live.orders && !live.tide,
      JSON.stringify(live),
    );
    check('새 캠프 검사: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}
