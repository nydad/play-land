// 자리 비움(켜 놓고 딴짓하다 돈을 모으는 판): 돈 자리는 제 벌이의 capMin분어치에서 찬다(cash.js CashPile.full),
// 찬 돈다발에 내는 계산대는 기다린다(shop.js payable · harbor.js 배), 자리 비움(game.away, ECON.core.idle.awaySec초 입력 없음)
// 동안 금고는 지갑 대신 제 안에 모으고 돌아오면 쏟는다(game.welcomeBack), 딱지, 봇은 늘 자리에 있다, 저장(상한을 넘는 옛 돈다발·금고에
// 든 돈·쌓인 시간), 같은 씨앗 두 판이 같다.
// 한 구역만: OFFLINE=1 ONLY=I node tests/regress.mjs
import { ECON, ZONES, UNLOCKS } from '../../src/config.js';

export const title = 'I. 자리 비움';

const I = ECON.core.idle;
const CAP = I.capMin * 60;
const STEP = Object.fromEntries(UNLOCKS.map((u) => [u.id, u.step]));
const MIXED = '3단계 도중';

// 씨앗 난수(부른 수를 센다) + 프레임 루프 세우기 + 소리 끄기
const seeded = (seed) => `(() => { let a = ${seed} >>> 0; Math.random = () => { window.__rng = (window.__rng || 0) + 1; a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => (n++ === 0 ? raf(fn) : 0); try { localStorage.setItem('tuna-dock-muted', '1'); } catch {} })();`;
// 뷰어의 hot 저장으로 그 판을 불러 연다(main.js boot: 진짜 다시 열기와 같은 game.restore 길)
const hot = (save) => `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`;

// 플레이어가 서 있으면 일이 생기는 칸(돈다발·발판·받는 곳): 빈자리는 여기서 떨어진 곳
const BUSY = [];
for (const v of Object.values(ZONES)) {
  if (!v || typeof v !== 'object') continue;
  if (['x', 'z', 'r'].every((k) => typeof v[k] === 'number')) BUSY.push([v.x, v.z, v.r + 1.6]);
  else if (['x0', 'x1', 'z0', 'z1'].every((k) => typeof v[k] === 'number')) BUSY.push([(v.x0 + v.x1) / 2, (v.z0 + v.z1) / 2, Math.hypot(v.x1 - v.x0, v.z1 - v.z0) / 2 + 1.6]);
}

// 시작하고(n이 있으면 n단계로 건너뛰고, step이 있으면 그 마디까지, 그 뒤로 extra를 산다) 카드를 닫는다. 손잡이:
// __step(초) · __bot(초): 봇(아무것도 사지 않는 순서 [])으로 흘린다 · __free(): 돈다발·패드·받는 곳 밖 빈자리에 선다 · __stand(x, z)
// __sum(): { money, piles(돈다발 합), held(금고가 든 돈) } · __watch(): 돈 자리마다 들어온 돈과 가장 큰 한 번(addBill)을 센다
const SETUP = (n, step = 0, extra = []) => `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  ${n ? `T.jump(${n});` : ''}
  for (const p of g.pads) if (p.def.step <= ${step} && !g.unlocked.has(p.def.id)) g.unlock(p.def.id, false);
  for (const id of ${JSON.stringify(extra)}) g.unlock(id, false);
  const cards = () => {
    for (const el of document.querySelectorAll('.screen[id^="finale"]')) el.hidden = true;
    g.paused = false;
    g.finaleSeen = true;
    g.expoSeen = !!g.expoDone;
    g.coroSeen = !!g.coroDone;
    for (const n of Object.keys(g.lateDone)) g.lateSeen[n] = !!g.lateDone[n];
  };
  cards();
  window.__stand = (x, z) => {
    g.player.x = x;
    g.player.z = z;
    g.player.vx = 0;
    g.player.vz = 0;
    g.player.root.position.set(x, g.player.root.position.y, z);
  };
  window.__step = (sec) => {
    for (let i = 0; i < Math.round(sec * 30); i++) {
      if (g.paused) cards();
      g.update(1 / 30);
      g.ui.endFrame();
    }
  };
  window.__bot = (sec) => {
    T.bot(true, 'full', []);
    window.__step(sec);
    T.bot(false);
    g.input.override = null;
  };
  window.__free = () => {
    const busy = ${JSON.stringify(BUSY)};
    const pads = (g.allPads || g.pads).filter((p) => p.visible && !p.done).map((p) => [p.x, p.z, 2.2]);
    const piles = g.cashPiles().map((cp) => [cp.group.position.x, cp.group.position.z, 2.4]);
    const bad = [...busy, ...pads, ...piles];
    const ok = (x, z) => bad.every(([bx, bz, r]) => Math.hypot(x - bx, z - bz) > r) && g.walkable(x, z, 0.45);
    for (let r = 0; r < 16; r += 0.5)
      for (let k = 0; k < 16; k++) {
        const x = g.player.x + Math.cos((k / 16) * Math.PI * 2) * r;
        const z = g.player.z + Math.sin((k / 16) * Math.PI * 2) * r;
        if (ok(x, z)) {
          window.__stand(x, z);
          return [x, z];
        }
      }
    return null;
  };
  window.__sum = () => {
    let piles = 0;
    let held = 0;
    for (const cp of g.cashPiles()) {
      piles += cp.total;
      held += cp.held || 0;
    }
    return { money: g.money, piles, held };
  };
  window.__watch = () => {
    const W = (window.__W = new Map());
    for (const cp of g.cashPiles()) {
      if (cp.__w) continue;
      cp.__w = true;
      const add = cp.addBill;
      cp.addBill = function (v, ...a) {
        const o = W.get(this) || { in: 0, max: 0, n: 0 };
        o.in += v;
        o.n++;
        o.max = Math.max(o.max, v);
        W.set(this, o);
        return add.call(this, v, ...a);
      };
    }
    return W;
  };
})()`;

// 돈다발 하나 위에 서서 다 주울 때까지(최대 sec초). 돌려주는 값: 주운 뒤 남은 금액
const PICK = `(pile, sec) => {
  const g = window.tunaDock.game;
  const z = pile.zone;
  const c = z.r != null ? [z.x, z.z] : [(z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2];
  window.__stand(c[0], c[1]);
  for (let i = 0; i < sec * 30 && (pile.stack.count > 0 || pile.overflow > 0); i++) {
    g.update(1 / 30);
    g.ui.endFrame();
  }
  return pile.total;
}`;

// 페이지 안: 손을 놓은 sec초. 돌려주는 값: 번 돈(지갑 + 돈다발 + 금고가 든 돈의 Δ), 돈 자리마다 끝 금액·든 분·꽉 찬 초
const AFK = (sec) => `(() => {
  const g = window.tunaDock.game;
  const W = window.__watch();
  const s0 = window.__sum();
  const full = new Map();
  for (let t = 0; t < ${sec}; t += 1) {
    window.__step(1);
    for (const cp of g.cashPiles()) if (cp.full || cp.manualFull) full.set(cp, (full.get(cp) || 0) + 1);
  }
  const s1 = window.__sum();
  const piles = g.cashPiles().map((cp) => {
    const w = W.get(cp) || { in: 0, max: 0, n: 0 };
    return { auto: !!cp.auto, whale: !!g.whale && cp === g.whale.pile, total: Math.round(cp.total), held: Math.round(cp.held || 0), min: +cp.heldMin().toFixed(3), manualSec: cp.heldSec, full: !!cp.full, fullSec: full.get(cp) || 0, in: Math.round(w.in), max: Math.round(w.max) };
  });
  // 든 분이 capMin분(+ 한 걸음 1/30초)을 넘는 돈 자리
  const cap = g.isLate() ? ${I.lateCapMin} : ${I.capMin};
  const over = piles.filter((p) => p.min > (p.auto ? ${I.capMin} : cap) + 1 / 1800 || p.manualSec > cap * 60).length;
  return { gain: Math.round(s1.money - s0.money + s1.piles - s0.piles + s1.held - s0.held), dMoney: Math.round(s1.money - s0.money), held: Math.round(s1.held), over, piles, away: g.away, awayT: g.awayT, chip: g.awayChip() };
})()`;

export default async function ({ open, check }) {
  // ───── I1. 찬 돈다발 → 계산대가 기다린다 → 주우면 다시 돈다(2단계를 다 지은 판, 1번 판매대) ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', seeded(21));
    await page.evaluate(SETUP(3));
    const r = await page.evaluate(`(() => {
      const g = window.tunaDock.game;
      window.__bot(40);
      window.__free();
      const shop = g.tables[0].shop;
      const cp = g.tables[0].cash;
      // 바닥 위로 한 장 + capMin분을 쌓은 것으로: 가득 찬 돈다발
      cp.addBill(${I.floor + 500}, cp.group.position, 0, true);
      const below = cp.full;
      cp.heldSec = ${CAP};
      const W = window.__watch();
      const out = { below, full0: cp.full, min0: cp.heldMin(), total0: Math.round(cp.total), rev0: g.stats.revenue };
      // 진열대를 채워 둔다(손님이 집을 것은 있다)
      window.__step(20);
      const w = W.get(cp) || { in: 0 };
      out.inWhileFull = w.in;
      out.fullAfter = cp.full;
      out.waiting = shop.queue.filter((c) => c.ready && c.got >= c.want).length;
      out.stock = shop.stack.count;
      out.left = (${PICK})(cp, 8);
      out.fullPicked = cp.full;
      out.minPicked = cp.heldMin();
      window.__free();
      const before = (W.get(cp) || { in: 0 }).in;
      window.__step(8);
      out.inAfter = (W.get(cp) || { in: 0 }).in - before;
      // 시험용 스위치(일꾼만 도는 판): 돈 자리가 차지 않는다
      cp.addBill(${I.floor * 10}, cp.group.position, 0, true);
      cp.heldSec = ${CAP * 2};
      out.fullBig = cp.full;
      g.alwaysPresent = true;
      out.fullSwitch = cp.full;
      g.alwaysPresent = false;
      return out;
    })()`);
    check(`I1 돈다발: 비운 뒤 ${I.capMin}분을 쌓고 바닥($${I.floor}) 위면 가득 찬다(full)`, !r.below && r.full0 && r.min0 >= I.capMin && r.total0 >= I.floor, JSON.stringify(r));
    check('I1 가득 찬 동안 그 돈다발에 내는 계산대는 멈추고, 다 집은 손님이 카운터에서 기다린다(잃는 돈 없음)', r.inWhileFull === 0 && r.fullAfter && r.waiting >= 1, JSON.stringify({ in: r.inWhileFull, waiting: r.waiting, stock: r.stock }));
    check('I1 주우면 바로 다시 돈다(쌓인 시간 0, 기다리던 손님이 낸다)', r.left === 0 && !r.fullPicked && r.minPicked < 0.2 && r.inAfter > 0, JSON.stringify({ left: r.left, full: r.fullPicked, min: r.minPicked, in: r.inAfter }));
    check('I1 시험용 스위치 alwaysPresent면 돈 자리가 차지 않는다(일꾼만 도는 판)', r.fullBig === true && r.fullSwitch === false, JSON.stringify({ full: r.fullBig, switch: r.fullSwitch }));
    check('I1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── I2. 2단계 끝 판 · 3단계 도중(왕실 단골을 사기 전, 왕실 초밥만 제 패드로 산 옛 저장의 판: 시장 금고와 판매대·항구의 돈다발이 섞인다) · 4단계 끝 판(돈 자리가 다 금고):
  //       손을 놓은 10분은 상한(제 벌이의 capMin분어치)에서 멈춘다 ─────
  for (const [n, step, seed, key, extra] of [
    [3, 0, 22, '2단계', []],
    [3, STEP.sardine, 24, MIXED, ['omakase', 'dogsled', 'royalsushi']],
    [4, 99, 28, '4단계', []],
  ]) {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', seeded(seed));
    await page.evaluate(SETUP(n, step, extra));
    const pre = await page.evaluate(`(() => {
      const g = window.tunaDock.game;
      window.__bot(60);
      const s0 = window.__sum();
      window.__bot(180);
      const s1 = window.__sum();
      // 봇은 늘 자리에 있다(4분을 돌아도 자리 비움이 아니고, 금고는 지갑으로 바로)
      return { botGain: s1.money - s0.money + s1.piles - s0.piles + s1.held - s0.held, away: g.away, awayT: g.awayT, held: s1.held, park: window.__free() };
    })()`);
    const botMin = pre.botGain / 3;
    check(`I2 ${key}: 봇은 늘 자리에 있다(4분을 돌아도 자리 비움이 아니고 금고가 든 돈이 없다)`, pre.away === false && pre.awayT === 0 && pre.held === 0, JSON.stringify(pre));
    const r = await page.evaluate(AFK(600));
    const k = r.gain / Math.max(1, botMin);
    check(`I2 ${key}: 손을 놓은 10분 뒤 자리 비움이고 딱지가 뜬다`, r.away === true && r.awayT >= I.awaySec && r.chip === '자리 비움 · 움직이면 다시 돌아요', JSON.stringify({ away: r.away, chip: r.chip }));
    // 4단계의 긴 상한(lateCapMin)은 금고가 아닌 돈다발에만 있다: 다 금고인 판의 상한은 그대로 capMin이다
    const cap = n === 4 && r.piles.some((p) => !p.auto) ? I.lateCapMin : I.capMin;
    check(`I2 ${key}: 돈 자리마다 정해진 쌓임 시간 안(돈다발 ${cap}분)`, r.over === 0, JSON.stringify(r.piles.map((p) => p.min)));
    // 금고는 자리 비움 전 awaySec초 동안 지갑으로 바로 낸다(그동안은 자리에 있는 것): 그 몫을 더한 만큼까지
    const lim = cap + I.awaySec / 60;
    check(`I2 ${key}: 손을 놓은 10분에 번 돈은 봇의 ${lim}분어치 안`, k <= lim, `번 돈 $${r.gain.toLocaleString('en-US')} · 봇 1분 $${Math.round(botMin).toLocaleString('en-US')} → 봇의 ${k.toFixed(2)}분어치`);
    const fullMain = r.piles.filter((p) => p.fullSec > 0).length;
    check(`I2 ${key}: 돈 자리가 차서 계산대가 멈춘다(꽉 찬 돈 자리가 있다)`, fullMain >= 1, JSON.stringify(r.piles.map((p) => [p.auto ? 'auto' : 'pile', p.fullSec])));
    if (n === 4) check(`I2 ${key}: 섬 돈다발까지 가게의 돈 자리가 다 금고다(손으로 줍는 것은 고래 보물뿐)`, r.piles.filter((p) => !p.whale).length === 6 && r.piles.every((p) => p.auto !== p.whale), JSON.stringify(r.piles.map((p) => [p.auto, p.whale])));
    if (key === MIXED) {
      // 금고(왕실 초밥)가 지갑 대신 든 돈
      check(`I3 자리 비움 동안 금고는 지갑으로 보내지 않고 제 안에 모은다(${I.capMin}분어치까지)`, r.held > 0 && r.piles.some((p) => p.auto && p.held > 0 && p.full), JSON.stringify(r.piles.filter((p) => p.auto)));
      // 딱지(DOM): 머리 없는 판은 딱지를 안 쓰니 잠깐 켠다
      const chip = await page.evaluate(() => {
        const g = window.tunaDock.game;
        g.ui.headless = false;
        g.statusT = 0;
        g.updateStatus(0.01);
        const el = document.getElementById('chip-away');
        const on = { hidden: el ? el.hidden : null, text: el ? el.textContent : null };
        g.ui.headless = true;
        return on;
      });
      check('I3 딱지 #chip-away가 보이고 글이 맞다', chip.hidden === false && chip.text === '자리 비움 · 움직이면 다시 돌아요', JSON.stringify(chip));
      // 저장(돌아오기 전): 금고가 든 돈·가득 찬 돈다발·쌓인 시간
      const save = await page.evaluate(() => JSON.parse(JSON.stringify(window.tunaDock.game.serialize())));
      const caps = await page.evaluate(() => window.tunaDock.game.cashPiles().map((cp) => [cp.group.position.x, cp.group.position.z, cp.heldSec, cp.total, cp.full, !!cp.auto]));
      // 돌아온다: 키 하나(진짜 입력 길: 창의 keydown을 잡는 단계에서 듣는다)
      const s0 = await page.evaluate(() => window.__sum());
      await page.keyboard.press('ShiftLeft');
      const back = await page.evaluate(() => {
        const g = window.tunaDock.game;
        const wb = g.welcomeBack;
        let poured = null;
        g.welcomeBack = function () {
          poured = wb.call(this);
          return poured;
        };
        window.__step(1 / 30);
        g.welcomeBack = wb;
        const s = window.__sum();
        g.ui.headless = false;
        g.statusT = 0;
        g.updateStatus(0.01);
        const el = document.getElementById('chip-away');
        const chip = el ? el.hidden : null;
        g.ui.headless = true;
        return { away: g.away, poured, held: s.held, money: s.money, chip, chipText: g.awayChip() };
      });
      check('I3 돌아오면(키 하나) 금고가 든 돈을 한 번에 쏟고 딱지가 사라진다', back.away === false && back.held === 0 && Math.abs(back.poured - s0.held) < 1 && back.money - s0.money >= s0.held - 1 && back.chip === true && back.chipText === null, JSON.stringify({ ...back, heldBefore: s0.held }));
      check(`I3 돌아왔을 때 쏟는 돈은 작다(봇의 ${I.capMin}분어치 안)`, s0.held <= I.capMin * botMin, `$${Math.round(s0.held).toLocaleString('en-US')} · 봇 1분 $${Math.round(botMin).toLocaleString('en-US')}`);
      check(`I2·I3 ${key}: 콘솔 에러 없음`, errors.length === 0, errors.slice(0, 3).join(' | '));
      await ctx.close();

      // ───── I4. 저장: 가득 찬·상한을 넘는 돈다발, 금고가 든 돈, 쌓인 시간 ─────
      const sumArr = (a) => {
        if (Array.isArray(a)) return a.filter((v) => typeof v === 'number' && Number.isFinite(v) && v > 0).reduce((x, v) => x + v, 0);
        return a ? sumArr(a.pile) + (a.vault || 0) : 0;
      };
      const savedCash = (s) => {
        let v = 0;
        for (const a of s.cash || []) v += sumArr(a);
        if (s.market) v += sumArr(s.market.cash) + sumArr(s.market.stageCash);
        if (s.harbor) v += sumArr(s.harbor.cash);
        if (s.kingdom && s.kingdom.bar) v += sumArr(s.kingdom.bar.cash);
        // 4단계 모듈 칸의 돈다발: 'cash' 칸이 모듈 맨 위나 한 겹 안에 있을 수 있다
        const modCash = (o, depth) => {
          if (!o || typeof o !== 'object' || depth > 2) return 0;
          let n = 0;
          for (const [k, x] of Object.entries(o)) n += k === 'cash' && Array.isArray(x) ? sumArr(x) : Array.isArray(x) ? 0 : modCash(x, depth + 1);
          return n;
        };
        for (const m of Object.values(s.mods || {})) v += modCash(m, 0);
        if (s.whale && typeof s.whale.pile === 'number') v += s.whale.pile;
        return v;
      };
      check('I4 저장에 돈다발마다 쌓인 시간(idle)이 있다', save.idle && Object.keys(save.idle).length >= 2 && Object.values(save.idle).every((v) => typeof v === 'number'), JSON.stringify(save.idle).slice(0, 200));
      {
        const { ctx: c2, page: p2, errors: e2 } = await open('?nosave&nofx&fixed', seeded(25) + hot(save));
        await p2.evaluate(SETUP(0));
        const r2 = await p2.evaluate(() => {
          const g = window.tunaDock.game;
          return { sum: window.__sum(), away: g.away, caps: g.cashPiles().map((cp) => [cp.group.position.x, cp.group.position.z, cp.heldSec, cp.total, cp.full]) };
        });
        const want = save.money + savedCash(save);
        const got = r2.sum.money + r2.sum.piles + r2.sum.held;
        check('I4 다시 열면 돈이 늘지도 줄지도 않는다(금고가 든 돈은 지갑으로, 돈다발은 그대로)', Math.abs(got - want) < 1 && r2.sum.held === 0, JSON.stringify({ want: Math.round(want), got: Math.round(got), money: Math.round(r2.sum.money), saved: Math.round(save.money) }));
        // 금고는 든 돈이 지갑으로 갔으니 견주지 않는다(돈다발만: 쌓인 시간과 가득 참)
        const same = caps.every(([x, z, sec, total, full, auto]) => {
          if (auto) return true;
          // 빈 고래 보물 더미는 다시 열면 서지 않는다(그 저장에 보물이 없다)
          const q = r2.caps.find((c) => c[0] === x && c[1] === z);
          if (!q) return total === 0;
          return Math.abs(q[2] - Math.min(sec, CAP)) <= 0.002 && (q[4] === full || total !== q[3]);
        });
        check('I4 다시 열어도 쌓인 시간이 같고 가득 찬 돈다발은 가득 찬 채다(불러온 판은 자리에 있다)', same && r2.away === false, JSON.stringify({ before: caps.map((c) => [+c[2].toFixed(1), c[4]]), after: r2.caps.map((c) => [+c[2].toFixed(1), c[4]]) }));
        // 상한을 넘는 옛 돈다발: 그대로 받고(주울 수 있다) 가득 찬 채로, 다 주우면 그 돈이 다 지갑으로
        const r3 = await p2.evaluate(`(() => {
          const g = window.tunaDock.game;
          // 상한을 넘게 든 돈다발(1번 판매대: 아래 옛 저장 검사가 5백만 한 장을 얹는 곳과 같다)이 없으면 가장 많이 든 금고 아닌 돈다발
          const cps = g.cashPiles().filter((c) => !c.auto);
          const cp = cps.find((c) => c.full) || cps.sort((a, b) => b.total - a.total)[0];
          const total = cp.total;
          const m0 = g.money;
          const full = cp.full;
          const left = (${PICK})(cp, 20);
          return { total, full, left, gotMoney: g.money - m0 };
        })()`);
        check('I4 상한을 넘는 돈다발도 다 주울 수 있다(잃는 것 없음)', r3.full && r3.left === 0 && r3.gotMoney >= r3.total - 1, JSON.stringify(r3));
        check('I4: 콘솔 에러 없음', e2.length === 0, e2.slice(0, 3).join(' | '));
        await c2.close();
      }
      {
        // 쌓인 시간이 없는 옛 저장(이 칸 없음)과 손댄 칸: 깨지지 않고, 돈이 있는 돈다발은 이미 다 쌓인 것으로(플레이어 쪽으로 늘지 않는다)
        const old = JSON.parse(JSON.stringify(save));
        delete old.idle;
        // 금고가 아닌 돈다발(1번 판매대)에 상한을 훨씬 넘는 옛 넘침 한 장
        old.cash[0] = [...(old.cash[0] || []), 5e6];
        const { ctx: c3, page: p3, errors: e3 } = await open('?nosave&nofx&fixed', seeded(26) + hot(old));
        await p3.evaluate(SETUP(0));
        const r4 = await p3.evaluate(() => {
          const g = window.tunaDock.game;
          return g.cashPiles().map((cp) => [cp.heldMin(), Math.round(cp.total), cp.auto ? 1 : 0, cp.full]);
        });
        check('I4 예전 저장(쌓인 시간 없음): 돈이 있는 돈다발은 다 쌓인 것으로(바닥 위면 가득), 넘침은 그대로 받는다', r4.every(([m, total, auto, full]) => auto || (total > 0 ? m === I.capMin && full === total >= I.floor : m === 0)) && r4.some(([, total]) => total >= 5e6), JSON.stringify(r4));
        check('I4 예전 저장: 콘솔 에러 없음', e3.length === 0, e3.slice(0, 3).join(' | '));
        await c3.close();
        const bad = JSON.parse(JSON.stringify(save));
        const keys = Object.keys(bad.idle);
        bad.idle[keys[0]] = 'x';
        bad.idle[keys[1]] = 1e308 * 10;
        if (keys[2]) bad.idle[keys[2]] = { toString: null };
        bad.idle.nope = -5;
        const { ctx: c4, page: p4, errors: e4 } = await open('?nosave&nofx&fixed', seeded(27) + hot(bad));
        await p4.evaluate(SETUP(0));
        const r5 = await p4.evaluate(() => {
          const g = window.tunaDock.game;
          window.__step(2);
          return g.cashPiles().map((cp) => cp.heldSec);
        });
        check('I4 손댄 쌓인 시간: 유한한 값만 받고 깨지지 않는다', r5.every((v) => Number.isFinite(v) && v >= 0 && v <= CAP + 3), JSON.stringify(r5));
        check('I4 손댄 저장: 콘솔 에러 없음', e4.length === 0, e4.slice(0, 3).join(' | '));
        await c4.close();
      }
      continue;
    }
    check(`I2 ${key}: 콘솔 에러 없음`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── I5. 같은 씨앗 두 판이 같다(2단계 끝 판에서 손 놓은 4분) ─────
  {
    const runs = [];
    for (let k = 0; k < 2; k++) {
      const { ctx, page, errors } = await open('?nosave&nofx&fixed', seeded(28));
      await page.evaluate(SETUP(3));
      const r = await page.evaluate(`(() => {
        const g = window.tunaDock.game;
        window.__bot(30);
        window.__free();
        const a = ${AFK(240)};
        return [window.__rng, Math.round(g.money), a.gain, g.player.x.toFixed(4), g.player.z.toFixed(4), g.stats.time.toFixed(3), a.piles.map((p) => p.total).join('/')].join(',');
      })()`);
      runs.push(r);
      if (errors.length) runs.push('err:' + errors[0]);
      await ctx.close();
    }
    check('I5 같은 씨앗·같은 빌드 두 판이 같다(손 놓은 4분 포함)', runs.length === 2 && runs[0] === runs[1], runs.join(' | '));
  }
}
