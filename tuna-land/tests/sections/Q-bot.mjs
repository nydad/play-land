// 구역 Q: 봇(autopilot.js)의 놀이법 — 해금 차례, 나눔 일꾼과 안 싸우는 더미 고르기, 화물 썰매 묶음 길(주문 썰매 한 번에 셋).
// - 살 후보: 2단계 내내 지금 마디의 패드뿐이고, 다른 해금에 묶여 오는 것은 후보에 없다(host를 사면 같이 와 있다)
// - pickHeap: 나눔 일꾼이 채우는 더미(받는 쪽)는 가장 많아도 고르지 않는다, 일판에 잡힌 몫은 집을 수에서 뺀다, 서서 집던 더미는 마저
// - 화물 썰매(섞어 싣기): 덮밥·구이·스테이크를 바라는 주문 썰매에 셋을 한 길에 모아 한 번 서서 다 싣는다(걸음 기록의 3종류 길)
// - 4단계: 봇 판단(decide)이 멈추지 않고, 판단만으로는 바다 친구 수가 바뀌지 않는다
import { UNLOCKS, STEPS, BUNDLES, LAST_STEP1, LAST_STEP2 } from '../../src/config.js';

export const title = 'Q. 봇 규칙 6(해금 차례·더미·묶음 길)';

const STAGE1 = UNLOCKS.filter((u) => u.step <= LAST_STEP1 && u.id !== 'festival' && u.id !== 'premium').map((u) => u.id);
// 2단계 패드(차례대로)와, 항구 앞까지의 해금(3번 레이저·나눔 일꾼·관광 썰매까지)
const STAGE2 = STEPS.slice(LAST_STEP1, LAST_STEP2).flat();
const TO_HARBOR = UNLOCKS.filter((u) => u.step > LAST_STEP1 && u.step < UNLOCKS.find((v) => v.id === 'harbor').step).map((u) => u.id);

export default async function ({ open, check }) {
  // ── 해금 차례
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate((ids) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      T.jump(2);
      T.bot(true, 'full');
      const seen = [];
      for (const id of ids) {
        seen.push({ id, step: g.stepNow(), list: g.autopilot.buyablePads().map((p) => p.def.id) });
        g.unlock(id, false);
        seen.at(-1).got = [...g.unlocked];
      }
      T.bot(false);
      return seen;
    }, STAGE2);
    // 단계 끝(박람회)은 조건이 남아 있으면 후보가 아니다
    const locked = (id) => !!UNLOCKS.find((u) => u.id === id).needs;
    const odd = r.filter((s) => s.list.includes(s.id) === locked(s.id) || s.list.some((id) => !STEPS[s.step - 1].includes(id)));
    check(`Q1: 2단계 패드 ${STAGE2.length}개를 차례로 사는 동안 봇의 살 후보는 늘 지금 마디의 안 산 패드뿐이다(묶여 오는 해금은 없다)`, odd.length === 0, JSON.stringify(odd.slice(0, 3)));
    const late = r.filter((s) => (BUNDLES[s.id] || []).some((id) => !s.got.includes(id)));
    check('Q1: 묶음이 있는 패드를 차례대로 사면 그 자리에서 같이 오는 것이 다 서 있다(3번 레이저 → 나눔 일꾼·일꾼 3호)', late.length === 0 && r.some((s) => s.id === 'lineC' && s.got.includes('hauler') && s.got.includes('worker3')), JSON.stringify(late.map((s) => s.id)));
    check('Q1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── pickHeap과 나눔 일꾼
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate((ids) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      T.jump(2);
      for (const id of ids) g.unlock(id, false);
      const setHeap = (i, n) => {
        const h = g.lines[i].laser.heap;
        while (h.count > n) g.pools.release(h.take());
        while (h.count < n) {
          const m = g.pools.steak(false);
          g.scene.add(m);
          h.add(m, { instant: true });
        }
      };
      for (const l of g.lines) l.backlog.length = 0;
      const cap = g.lines[0].laser.heap.capacity;
      setHeap(0, Math.min(cap, 100));
      setHeap(1, 6);
      setHeap(2, 6);
      const H = g.hauler;
      const p = g.player;
      // 더미 칸 밖(주문 썰매 싣는 칸 곁)에 세운다
      p.x = 2.8;
      p.z = 1.75;
      const plan = H.plan();
      if (plan) H.start(plan);
      const recv = H.recvIndex();
      const donor = H.donorIndex();
      const ap = g.autopilot;
      const idx = (src) => (src ? g.lines.findIndex((l) => l.source === src) : -1);
      const out = { plan, recv, donor };
      // 받는 쪽을 가장 많게: 그래도 고르지 않는다
      setHeap(recv, cap);
      out.pickFull = idx(ap.pickHeap(1));
      // 주는 쪽에 나눔 일꾼이 잡아 둔 몫만 남기면 집을 수가 0: 고르지 않는다
      const claimed = g.board.onSource(g.lines[donor].laser.heap);
      setHeap(donor, claimed);
      const third = [0, 1, 2].find((i) => i !== recv && i !== donor);
      setHeap(third, 12);
      out.claimed = claimed;
      out.pickClaimed = idx(ap.pickHeap(1));
      // 주는 더미 칸에 서 있고 집을 수가 남았으면 거기서 마저
      setHeap(donor, claimed + 3);
      const z = g.lines[donor].source.zone;
      p.x = (z.x0 + z.x1) / 2;
      p.z = (z.z0 + z.z1) / 2;
      out.pickHere = idx(ap.pickHeap(5));
      return out;
    }, TO_HARBOR);
    check('Q2: 나눔 일꾼이 길을 떠났다(주는 쪽 1번, 받는 쪽 2·3번 가운데)', !!r.plan && r.donor === 0 && r.recv > 0, JSON.stringify(r));
    check('Q2: pickHeap은 나눔 일꾼이 채우는 더미를 가장 많아도 고르지 않는다', r.pickFull !== r.recv && r.pickFull >= 0, JSON.stringify(r));
    check('Q2: 일판에 잡힌 몫만 남은 더미는 고르지 않는다(남은 더미로)', r.claimed > 0 && r.pickClaimed !== r.donor && r.pickClaimed !== r.recv && r.pickClaimed >= 0, JSON.stringify(r));
    check('Q2: 서서 집던 더미에 집을 수가 남았으면 거기서 마저 집는다', r.pickHere === r.donor, JSON.stringify(r));
    check('Q2: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── 화물 썰매 묶음 길: 주문 썰매가 바라는 덮밥·구이·스테이크를 한 길에
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate((ids) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      for (const id of ids) g.unlock(id, false);
      const K = g.kitchen;
      const O = g.orders;
      const put = (stack, kind, n) => {
        for (let k = 0; k < n && !stack.full; k++) {
          const m = kind === 'steak' ? g.pools.steak(false) : g.pools.item(kind, false);
          g.scene.add(m);
          stack.add(m, { instant: true });
        }
      };
      put(K.grill.out, 'gui', 4);
      put(K.pot.out, 'jeon', 2);
      put(g.lines[0].laser.heap, 'steak', 24);
      O.first = false;
      O.open();
      O.need = { steak: 4, gui: 2, jeon: 1 };
      O.got = { steak: 0, gui: 0, jeon: 0 };
      O.tTotal = 240;
      O.tLeft = 240;
      const pushes = [];
      const push = O.sink.push;
      O.sink.push = (m) => {
        pushes.push([Math.round(g.stats.time * 10) / 10, m.userData.kind]);
        return push(m);
      };
      const before = g.stats.orders;
      T.bot(true, 'full', []);
      const c = g.player.carry;
      let all3 = false;
      let maxKinds = 0;
      for (let i = 0; i < 900 && g.stats.orders === before; i++) {
        g.simulate(0.1);
        const n = c.kinds().length;
        if (n > maxKinds) maxKinds = n;
        if (n === 3) all3 = true;
      }
      // 길은 빈손이 되면 닫힌다(지나며 하나 더 집은 구이가 있으면 창구에 내려놓을 때까지)
      const left = c.runs();
      for (let i = 0; i < 60 && c.count > 0; i++) g.simulate(0.5);
      g.simulate(0.2);
      const meter = JSON.parse(JSON.stringify(g.autopilot.meter));
      T.bot(false);
      // 서서 실은 차례(1초 넘게 띄면 다른 번)
      let stops = pushes.length ? 1 : 0;
      for (let i = 1; i < pushes.length; i++) if (pushes[i][0] - pushes[i - 1][0] > 1) stops++;
      return { mixed: c.mixed, done: g.stats.orders > before, all3, maxKinds, stops, kinds: [...new Set(pushes.map((q) => q[1]))], n: pushes.length, t: g.stats.time, left, meter };
    }, STAGE1);
    check('Q3: 화물 썰매 뒤 봇이 주문 썰매의 덮밥·구이·스테이크를 한 길에 모아 한 번 서서 다 싣는다', r.mixed && r.done && r.all3 && r.stops === 1 && r.kinds.length === 3, JSON.stringify(r));
    check('Q3: 걸음 기록에 세 종류 길(묶음 길)이 남는다', r.meter.combos >= 1 && (r.meter.kinds['3'] || 0) >= 1, JSON.stringify(r.meter));
    check('Q3: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // ── 4단계: 문을 사고 봇을 돌려도 판단이 던지지 않는다 · 판단만 되풀이해서는 바다 친구가 늘지 않는다(안내 힌트도 decide를 부른다)
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      T.jump(4);
      T.bot(true, 'full');
      const whys = new Set();
      let err = null;
      const run = (n) => {
        for (let i = 0; i < n; i++) {
          g.simulate(0.1);
          if (g.autopilot.goal) whys.add(g.autopilot.goal.why);
        }
      };
      const out = {};
      try {
        run(450);
        const L = g.mods.land;
        const at = () => JSON.stringify([L.serialize(), !!g.pilot, g.money]);
        const a = at();
        for (let i = 0; i < 300; i++) g.autopilot.decide();
        out.pure = at() === a;
        out.voyages = L.voyages;
      } catch (e) {
        err = String((e && e.stack) || e).slice(0, 300);
      }
      T.bot(false);
      return { ...out, err, mods: g.modList().length, whys: [...whys], hooks: g.hookErrors || 0 };
    });
    check('Q4: 4단계 봇이 45초 동안 판단을 멈추지 않는다(던지지 않는다)', !r.err && r.mods >= 1 && r.whys.length > 0, JSON.stringify(r));
    check('Q4: 봇은 걸어가 배를 타고, 판단(decide)만으로는 바다의 진행이 바뀌지 않는다', r.pure === true && r.voyages >= 1 && r.whys.includes('sail'), JSON.stringify(r));
    check('Q4: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}
