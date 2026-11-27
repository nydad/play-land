// 구역 Q: 봇(autopilot.js)의 놀이법 — 새 해금 차례, 나눔 일꾼과 안 싸우는 더미 고르기, 화물 썰매 묶음 길(주문 썰매 한 번에 셋).
// - 새 해금(RECOMMEND_CORE6)은 정한 해금 바로 뒤: 3번 레이저가 떠 있는 동안 나눔 일꾼을 사지 않고, 산 뒤에는 나눔 일꾼이 맨 앞
// - pickHeap: 나눔 일꾼이 채우는 더미(받는 쪽)는 가장 많아도 고르지 않는다, 일판에 잡힌 몫은 집을 수에서 뺀다, 서서 집던 더미는 마저
// - 화물 썰매(섞어 싣기): 덮밥·구이·스테이크를 바라는 주문 썰매에 셋을 한 길에 모아 한 번 서서 다 싣는다(걸음 기록의 3종류 길)
// - 4~6단계: 봇 판단(decide)이 어느 단계에서도 멈추지 않고, 손님 배 몫을 든 봇은 그 종류의 배 싣는 칸(배마다 따로)으로 간다
import { UNLOCKS, LAST_STEP1 } from '../../src/config.js';

export const title = 'Q. 봇 규칙 6(새 해금 차례·더미·묶음 길)';

const STAGE1 = UNLOCKS.filter((u) => u.step <= LAST_STEP1 && u.id !== 'festival' && u.id !== 'premium').map((u) => u.id);
// 2단계 14차례까지(15차례: 3번 레이저·강철 작살·나눔 일꾼이 뜬다)
const TO14 = UNLOCKS.filter((u) => u.step > LAST_STEP1 && u.step <= 14).map((u) => u.id);
const TO16 = UNLOCKS.filter((u) => u.step > LAST_STEP1 && u.step <= 16 && u.id !== 'hauler').map((u) => u.id);

export default async function ({ open, check }) {
  // ── 새 해금 차례
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate((ids) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      T.jump(2);
      for (const id of ids) g.unlock(id, false);
      T.bot(true, 'full');
      const ap = g.autopilot;
      const list = () => ap.buyablePads().map((p) => p.def.id);
      const before = list();
      g.unlock('lineC', false);
      const after = list();
      T.bot(false);
      return { step: g.stepNow(), before, after };
    }, TO14);
    check('Q1: 3번 레이저가 떠 있는 동안 나눔 일꾼은 미루고(살 후보에 없다), 3번 레이저를 산 뒤에는 나눔 일꾼이 맨 앞', !r.before.includes('hauler') && r.before.includes('lineC') && r.after[0] === 'hauler', JSON.stringify(r));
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
      g.unlock('hauler', false);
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
    }, TO16);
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
  // ── 4~6단계: 문을 사고 30초씩 봇을 돌려도 판단이 던지지 않는다 · 손님 배 몫은 그 배의 싣는 칸으로
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      const out = { runs: {}, fleet: {} };
      for (const n of [4, 5, 6]) {
        T.jump(n);
        T.bot(true, 'full');
        const whys = new Set();
        let err = null;
        try {
          for (let i = 0; i < 300; i++) {
            g.simulate(0.1);
            if (g.autopilot.goal) whys.add(g.autopilot.goal.why);
          }
          for (let i = 0; i < 20; i++) g.autopilot.decide();
        } catch (e) {
          err = String((e && e.stack) || e).slice(0, 300);
        }
        T.bot(false);
        out.runs[n] = { err, mods: g.modList().length, whys: [...whys] };
        if (n === 5) {
          if (!g.unlocked.has('nationgate')) g.unlock('nationgate', false);
          if (!g.unlocked.has('fleet')) g.unlock('fleet', false);
          const NA = g.mods.nation;
          const F = NA && NA.fleet;
          if (!F) {
            out.fleet.missing = true;
            continue;
          }
          const c = g.player.carry;
          for (const s of F.ships) {
            while (c.count) g.pools.release(c.take());
            F.start();
            F.goLive();
            F.tLeft = 10;
            for (const o of F.ships) {
              o.came = o === s;
              o.order = o === s ? { [o.kind]: 3 } : {};
              o.got = {};
            }
            for (let k = 0; k < 3; k++) {
              const m = g.pools.take(s.kind, false);
              g.scene.add(m);
              c.add(m, { instant: true });
            }
            g.money = 0;
            T.bot(true, 'full');
            const d = g.autopilot.decide();
            T.bot(false);
            out.fleet[s.kind] = { why: d.why, ok: Math.hypot(d.x - s.stand[0], d.z - s.stand[1]) < 0.01, at: [d.x, d.z], stand: s.stand };
          }
          while (c.count) g.pools.release(c.take());
          F.finish(false);
        }
      }
      return out;
    });
    for (const n of [4, 5, 6]) check(`Q4: ${n}단계 봇이 30초 동안 판단을 멈추지 않는다(던지지 않는다)`, r.runs[n] && !r.runs[n].err && r.runs[n].mods >= n - 3 && r.runs[n].whys.length > 0, JSON.stringify(r.runs[n]));
    const fk = Object.keys(r.fleet);
    check('Q4: 손님 배 몫을 든 봇은 그 종류의 배 싣는 칸(배 A 참치캔 · B 고래 스테이크 · C 모둠)으로 간다', fk.length === 3 && fk.every((k) => r.fleet[k].ok && r.fleet[k].why === 'nFleet'), JSON.stringify(r.fleet));
    check('Q4: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}
