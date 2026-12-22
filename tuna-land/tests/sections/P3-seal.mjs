// 낮잠 물범(src/seal.js): 오는 때(시장 뒤 · 플레이어가 멀리 · 두둑한 더미 · 큰 사건과 대왕 참치·금빛 물결이 없을 때 · 금고는 아니다 · 4단계에는 안 온다),
// 돈더미가 오늘과 똑같이 다 플레이어에게 가는지, 여섯 더미(2단계 다섯과 섬)에서 흘린 동전이 다 걸어서 닿는 자리에 있고(살 패드 위는 아니다) 합이 정한 값인지,
// 안 주우면 조용히 사라지는지, 사건·금고·배에 그냥 물러나는지, 난수를 안 쓰고 그린 판과 머리 없는 판이 같은지, 그림 예산, 끄면(?nofun) 없는지.
// 한 구역만: OFFLINE=1 ONLY=P3 node tests/regress.mjs
export const title = 'P3. 낮잠 물범';

// 씨앗 난수(부른 수를 센다) + 프레임 루프 세우기 + 소리 끄기
const seeded = (seed) => `(() => { let a = ${seed} >>> 0; Math.random = () => { window.__rng = (window.__rng || 0) + 1; a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => (n++ === 0 ? raf(fn) : 0); try { localStorage.setItem('tuna-dock-muted', '1'); } catch {} })();`;

// n단계로 건너뛰어 돈더미가 다 있는 판을 만든다. 다른 사건은 멀리 미루고 분당 매출은 $6,000으로 둔다. 손잡이:
// __step(초, 매 걸음 fn) · __fill(더미, 장 수): 더미를 다 비우고 그 더미에만 $40짜리를 쌓는다(손님 돈은 받지 않는다) · __add: 더 쌓는다 · __far(더미): 멀리 세운다 ·
// __sleep(더미, 최대 초): 물범이 올라올 때까지 · __walk(x, z): 스틱으로 그쪽을 민다(null이면 놓는다)
const SETUP = (n) => `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  g.alwaysPresent = true;
  T.start();
  T.jump(${n});
  for (const id of ${n === 2 ? "['market', 'sushi', 'stage', 'harbor']" : "['kingdom', 'sardine', 'pen', 'omakase']"}) if (!g.unlocked.has(id)) g.unlock(id, false);
  for (const el of document.querySelectorAll('.screen[id^="finale"]')) el.hidden = true;
  g.paused = false;
  g.finaleSeen = true;
  g.expoSeen = !!g.expoDone;
  if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
  if (g.giant) g.giant.t = 1e9;
  if (g.tide) g.tide.t = 1e9;
  if (g.whale) g.whale.t = 1e9;
  g.stats.time += 100;
  g.rate = () => 6000;
  window.__step = (sec, fn) => {
    for (let i = 0; i < Math.round(sec * 30); i++) {
      if (fn) fn();
      g.update(1 / 30);
      g.ui.endFrame();
    }
  };
  const bill = Object.getPrototypeOf(g.cashPiles()[0]).addBill;
  window.__add = (cp, bills) => {
    for (let i = 0; i < bills; i++) bill.call(cp, 40, cp.group.position, 0, true);
  };
  window.__fill = (cp, bills) => {
    for (const q of g.cashPiles()) {
      while (q.stack.count) g.pools.release(q.stack.take());
      q.addBill = () => {};
    }
    window.__add(cp, bills);
  };
  window.__far = (cp) => T.teleport(...(cp.group.position.x < -20 || cp.group.position.x > 15 ? [0, 0] : [24, -5]));
  window.__sleep = (cp, max = 8) => {
    for (let i = 0; i < max * 30 && g.seal.state !== 'sleep'; i++) window.__step(1 / 30);
    return g.seal.state === 'sleep' && g.seal.pile === cp;
  };
  window.__walk = (x, z) => {
    if (x === null) return void (g.input.override = { x: 0, y: 0 });
    const dx = x - g.player.x;
    const dz = z - g.player.z;
    const l = Math.hypot(dx, dz) || 1;
    const m = Math.min(1, l / 0.5) / l;
    g.input.override = { x: (dx * g.camRight.x + dz * g.camRight.z) * m, y: (dx * g.camForward.x + dz * g.camForward.z) * m };
  };
})()`;

export default async function ({ open, check }) {
  const start = async (n, query = '?nosave&nofx&fixed') => {
    const o = await open(query, seeded(7));
    await o.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await o.page.evaluate(SETUP(n));
    return o;
  };

  // ───── 1. 오는 때와 물러나는 때 ─────
  {
    const { ctx, page, errors } = await start(2);
    const r = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const S = g.seal;
      const [A, B] = g.cashPiles();
      const out = {};
      // 막는 것을 하나씩 걸고 8초를 둔다: 모두 오지 않아야 한다. 마지막에 다 풀면 온다
      const blocked = (on, off) => {
        S.reset();
        S.rest = 0;
        window.__fill(A, 40);
        window.__far(A);
        on();
        const came = window.__sleep(A);
        off();
        return came;
      };
      out.near = blocked(() => window.tunaDock.teleport(A.group.position.x - 6, A.group.position.z), () => {});
      out.poor = blocked(() => window.__fill(A, 22), () => {});
      out.vault = blocked(() => (A.auto = true, A.chest = { lid: { rotation: {} }, root: { position: A.group.position }, top: A.group.position }), () => (A.auto = false));
      out.event = blocked(() => (g.eventLive = () => 'royal'), () => delete g.eventLive);
      out.giant = blocked(() => (g.giant.state = 'gone', g.giant.t = 1e9), () => (g.giant.state = 'off'));
      out.tide = blocked(() => (g.tide.state = 'warn', g.tide.t = 1e9), () => (g.tide.state = 'off', g.tide.t = 1e9));
      out.market = blocked(() => g.unlocked.delete('market'), () => g.unlocked.add('market'));
      out.late = blocked(() => (g.isLate = () => true), () => delete g.isLate);
      out.free = blocked(() => {}, () => {});
      // 가장 두둑한 더미를 고른다
      S.reset();
      S.rest = 0;
      window.__fill(A, 40);
      window.__add(B, 60);
      out.rich = window.__sleep(B);
      // 자는 동안 큰 사건이 오면 동전 없이 물러나고 돈은 그대로다. 그 뒤 55초는 쉰다
      const before = B.total;
      g.eventLive = () => 'royal';
      window.__step(2);
      delete g.eventLive;
      out.shoo = { state: S.state, coins: S.coins.length, same: B.total === before };
      window.__step(50);
      out.rests = S.state;
      window.__step(10);
      out.again = S.state;
      // 자는 더미가 금고가 되면 물러난다
      B.setAuto(false);
      window.__step(0.1);
      out.toVault = [S.state, S.coins.length];
      // 배에 오르면 바로 치운다
      S.reset();
      S.rest = 0;
      window.__fill(A, 40);
      out.pilotSleep = window.__sleep(A);
      g.setPilot({ drive() {} });
      window.__step(1);
      out.pilot = S.state;
      g.setPilot(null);
      return out;
    });
    const no = ['near', 'poor', 'vault', 'event', 'giant', 'tide', 'market', 'late'].filter((k) => r[k]);
    check('P3 물범: 가까이 있거나 · 더미가 얇거나 · 금고거나 · 큰 사건·대왕 참치·금빛 물결 중이거나 · 시장 전이거나 · 4단계면 안 온다', no.length === 0 && r.free, `온 것: ${no.join(' ')} · 다 풀었을 때 ${r.free}`);
    check('P3 물범: 가장 두둑한 더미에 온다', r.rich, r.rich);
    check('P3 물범: 자는 동안 큰 사건이 오면 동전 없이 물러나고 돈은 그대로, 55초 쉬고 다시 온다', r.shoo.state !== 'sleep' && r.shoo.coins === 0 && r.shoo.same && r.rests === 'off' && r.again === 'sleep', JSON.stringify([r.shoo, r.rests, r.again]));
    check('P3 물범: 더미가 금고가 되거나 배에 오르면 물러난다', r.toVault[0] === 'leave' && r.toVault[1] === 0 && r.pilotSleep && r.pilot === 'off', JSON.stringify([r.toVault, r.pilotSleep, r.pilot]));
    check('P3 물범-1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 2. 여섯 더미: 돈은 그대로 다, 동전은 덤 ─────
  for (const [stage, piles] of [[2, [0, 1, 2, 3, 4]], [3, [5]]]) {
    const { ctx, page, errors } = await start(stage);
    const rows = await page.evaluate((piles) => {
      const g = window.tunaDock.game;
      const S = g.seal;
      return piles.map((i) => {
        const cp = g.cashPiles()[i];
        const { x, z } = cp.group.position;
        S.reset();
        S.rest = 0;
        window.__fill(cp, 40);
        window.__far(cp);
        const slept = window.__sleep(cp);
        // 돈더미가 준 돈과 동전이 준 돈(과 매출)을 따로 잰다
        const got = { pile: 0, seal: 0, rev: 0 };
        const tap = (o, name, key) => {
          const fn = o[name];
          o[name] = (dt) => {
            const [m, r] = [g.money, g.stats.revenue];
            fn.call(o, dt);
            got[key] += g.money - m;
            if (key === 'seal') got.rev += g.stats.revenue - r;
          };
          return () => delete o[name];
        };
        const undo = [tap(cp, 'update', 'pile'), tap(S, 'pickUp', 'seal')];
        // 더미 곁(걸을 수 있는 자리)에 내려서 스틱으로 밟고, 다 주운 뒤 동전을 따라간다
        let from = [x, z];
        for (let k = 0; k < 24; k++) {
          const a = (k * Math.PI) / 12;
          if (g.walkable(x + Math.sin(a) * 2.5, z + Math.cos(a) * 2.5, 0.4)) from = [x + Math.sin(a) * 2.5, z + Math.cos(a) * 2.5];
        }
        window.tunaDock.teleport(...from);
        let coins = [];
        let t = 0;
        for (; t < 12 && !(S.state === 'off' || (S.state === 'leave' && !S.coins.length)); t += 1 / 30) {
          if (S.coins.length > coins.length) coins = S.coins.map((c) => ({ x: c.x, z: c.z, v: c.v }));
          const c = S.target();
          if (S.state === 'sleep' || cp.total > 0) window.__walk(x, z);
          else if (c) window.__walk(c.x, c.z);
          else window.__walk(null);
          window.__step(1 / 30);
        }
        window.__walk(null);
        for (const f of undo) f();
        const reach = coins.every((c) => g.walkable(c.x, c.z, 0.38) && !g.allPads.some((p) => p.visible && !p.done && p.inside(c.x, c.z)));
        return { i, slept, left: cp.total, pile: got.pile, seal: got.seal, rev: got.rev, n: coins.length, sum: coins.reduce((s, c) => s + c.v, 0), got: S.got, reach, gap: Math.min(...coins.slice(1).map((c, k) => Math.hypot(c.x - coins[k].x, c.z - coins[k].z))), t };
      });
    }, piles);
    for (const r of rows) {
      // 40장 × $40 = $1,600: 동전 합은 그 10%, 분당 매출 $6,000의 8%(480)보다 작다
      const ok = r.slept && r.left === 0 && r.pile === 1600 && r.n === 6 && r.sum === 160 && r.got === 6 && r.seal === 160 && r.rev === 160 && r.reach && r.gap > 0.5;
      check(`P3 물범: ${stage}단계 ${r.i + 1}번 돈더미는 $1,600을 그대로 다 주고, 동전 여섯($160)은 걸어서 닿고 살 패드 위가 아니다`, ok, JSON.stringify(r));
    }
    check(`P3 물범-2(${stage}단계): 콘솔 에러 없음`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 3. 안 주우면 · 동전 값의 천장 · 난수 · 그린 판과 머리 없는 판 · 그림 예산 ─────
  {
    const run = async (render) => {
      const { ctx, page, errors } = await start(2);
      const r = await page.evaluate((render) => {
        const g = window.tunaDock.game;
        const S = g.seal;
        const cp = g.cashPiles()[1];
        const { x, z } = cp.group.position;
        g.ui.headless = !render;
        const out = { log: [], rng: 0, tris: 0, hidden: true };
        const up = S.update;
        S.update = (...a) => {
          const n = window.__rng;
          up.apply(S, a);
          out.rng += window.__rng - n;
        };
        // 셋이 차례로 온다: 다 줍기 · 둘만 줍고 서 있기 · 하나도 안 줍기
        for (const take of [6, 2, 0]) {
          S.rest = 0;
          window.__fill(cp, take ? 40 : 240);
          window.__far(cp);
          window.__sleep(cp);
          if (render) {
            g.render(0);
            out.shown = S.art.seal.mesh.visible && !S.art.coins.visible;
          }
          window.tunaDock.teleport(x - 2, z);
          const m0 = g.money;
          for (let i = 0; i < 30 * 20 && S.state !== 'off'; i++) {
            const c = S.target();
            if (S.state === 'sleep' || cp.total > 0) window.__walk(x, z);
            else if (c && S.got < take) window.__walk(c.x, c.z);
            else if (!take && S.state === 'slide' && !S.dropped) window.tunaDock.teleport(x - 7, z);
            else window.__walk(null);
            window.__step(1 / 30);
            if (!render || i % 10) continue;
            g.render(1 / 30);
            out.tris = Math.max(out.tris, S.art.seal.mesh.geometry.attributes.position.count / 3);
          }
          window.__walk(null);
          window.__step(16);
          out.log.push([take, S.got, S.pay.reduce((a, b) => a + b, 0), S.coins.length, +S.x.toFixed(4), +S.z.toFixed(4), S.path.length, g.money - m0]);
          if (render) out.hidden = out.hidden && !S.art.seal.mesh.visible && !S.art.coins.visible;
        }
        return out;
      }, render);
      await ctx.close();
      return { r, errors };
    };
    const a = await run(false);
    const b = await run(true);
    const [all, some, none] = a.r.log;
    check('P3 물범: 다 주우면 여섯, 가만히 있으면 남은 동전은 조용히 사라진다', all[1] === 6 && some[1] >= 2 && some[1] < 6 && none[1] === 0 && a.r.log.every((l) => l[3] === 0), JSON.stringify(a.r.log));
    check('P3 물범: 큰 더미($9,600)의 동전은 분당 매출의 8%($480)에서 멈춘다', none[2] === 480, none[2]);
    check('P3 물범: 게임 난수를 쓰지 않고, 그린 판과 머리 없는 판이 같다(동전·자리·길·돈)', a.r.rng === 0 && b.r.rng === 0 && JSON.stringify(a.r.log) === JSON.stringify(b.r.log), JSON.stringify([a.r.rng, b.r.rng, a.r.log, b.r.log]));
    check('P3 물범: 세모 700개 안쪽, 자는 동안 동전은 감추고 가고 나면 둘 다 감춘다', b.r.tris <= 700 && b.r.shown && b.r.hidden, JSON.stringify([b.r.tris, b.r.shown, b.r.hidden]));
    check('P3 물범-3: 콘솔 에러 없음', a.errors.length === 0 && b.errors.length === 0, [...a.errors, ...b.errors].slice(0, 3).join(' | '));
  }

  // ───── 4. 끈 판(?nofun)에는 없다 ─────
  {
    const { ctx, page, errors } = await start(2, '?nosave&nofx&fixed&nofun');
    const r = await page.evaluate(() => {
      window.__step(5);
      return window.tunaDock.game.seal;
    });
    check('P3 물범: ?nofun이면 물범이 없다', r === null && errors.length === 0, JSON.stringify([r, errors.slice(0, 2)]));
    await ctx.close();
  }
}
