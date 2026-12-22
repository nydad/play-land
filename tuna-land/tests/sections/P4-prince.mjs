// 꼬마 왕자(src/prince.js): 왕자와 놀아도 접시를 잃지 않는다(데리러 가는 손 · 발판만 지키는 손 · 왕자가 없는 판을 첫 세 행차에서 견준다),
// 내버려 둬도 제 발로 와서 접시를 바친다, 마지막 접시를 왕자가 바쳐 receive 안에서 행차가 끝나도 한 번만 끝난다,
// 행차가 어떻게 끝나든(다 받음 · 시간 끝 · 섬을 떠남 · 배를 탐) 썰매로 돌아간다, 장인 전과 자리가 꽉 찬 판에는 나오지 않는다,
// 곧 끝날 행차에는 내리지 않는다, 쉬어 가는 자리 사이가 뚫려 있고 패드에서 떨어져 있다, 게임 난수를 쓰지 않는다, 그린 판과 머리 없는 판이 같다, 콘솔 에러.
// 한 구역만: OFFLINE=1 ONLY=P4 node tests/regress.mjs
import { ECON, KINGDOM, MASTERY, UNLOCKS } from '../../src/config.js';
import { SPOTS } from '../../src/prince.js';

export const title = 'P4. 꼬마 왕자';

const WANTS = ECON.kingdom.royal.wants;
const PAD = KINGDOM.royalServe;

// 씨앗 난수(부른 수를 센다) + 프레임 루프 세우기 + 소리 끄기(소리도 난수를 쓴다)
const SEEDED = `(() => { let a = 11; Math.random = () => { window.__rng = (window.__rng || 0) + 1; a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => (n++ === 0 ? raf(fn) : 0); try { localStorage.setItem('tuna-dock-muted', '1'); } catch {} })();`;

// 왕실 행차까지 연 3단계 판. 해체대는 멈추고 검사가 __feed 초에 한 접시씩 해체대가 내듯이 낸다(왕을 모시는 중이면 왕에게, 아니면 카운터로):
// 두 손을 같은 접시로 견준다. 손잡이:
// __call() 행차를 부른다 · __step(초, 매 걸음 fn) · __until(조건, 최대 초, fn) · __walk(x, z) 조이스틱으로 걷는다 · __hand('pad'|'fetch')
// __said 떠오른 글 · __bubble 왕자 머리 위 안내가 떴나
const SETUP = (cutter = true) => `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  g.alwaysPresent = true;
  T.start();
  T.jump(3);
  for (const id of ['kingdom', 'sardine', 'pen', 'omakase', 'dogsled', 'royalport', ${cutter ? "'cutter', " : ''}'royal']) if (!g.unlocked.has(id)) g.unlock(id, false);
  for (const x of [g.giant, g.tide, g.whale]) if (x) x.t = 1e9;
  const R = g.kingdom.royal;
  const bar = g.kingdom.bar;
  const { stack } = bar.shop;
  R.t = 1e9;
  bar.canPlate = () => false;
  while (stack.count) g.pools.release(stack.take());
  T.teleport(${PAD.x}, ${PAD.z});
  window.__R = R;
  window.__feed = 0;
  window.__said = [];
  window.__bubble = false;
  const say = g.ui.floatText.bind(g.ui);
  g.ui.floatText = (p, text, ...a) => (window.__said.push(text), say(p, text, ...a));
  const bubble = g.ui.bubble.bind(g.ui);
  g.ui.bubble = (key, ...a) => {
    if (key === 'prince') window.__bubble = true;
    return bubble(key, ...a);
  };
  let fed = 0;
  window.__tick = () => {
    fed += 1 / 30;
    if (window.__feed && fed >= window.__feed && R.wants()) {
      fed = 0;
      const m = g.pools.otoro(false);
      g.scene.add(m);
      if (R.serving()) R.receive(m);
      else bar.shop.push(m);
    }
    g.update(1 / 30);
    g.ui.endFrame();
  };
  window.__until = (cond, max, fn) => {
    for (let i = 0; i < max * 30; i++) {
      if (cond()) return i / 30;
      if (fn) fn();
      window.__tick();
    }
    return null;
  };
  window.__step = (sec, fn) => window.__until(() => false, sec, fn);
  window.__call = () => {
    window.__until(() => R.state === 'off', 90);
    g.eventEnd.key = null;
    R.t = 0;
    window.__tick();
    R.t = 1e9;
  };
  window.__walk = (x, z) => {
    const q = g.player;
    const dx = x - q.x;
    const dz = z - q.z;
    const d = Math.hypot(dx, dz);
    const m = d < 0.15 ? 0 : Math.min(1, d / 0.5) / d;
    const F = g.camForward;
    const S = g.camRight;
    g.input.override = { x: (dx * S.x + dz * S.z) * m, y: (dx * F.x + dz * F.z) * m };
  };
  window.__hand = (hand) => {
    const P = R.prince;
    if (hand === 'fetch' && P.loose) window.__walk(P.position.x, P.position.z);
    else window.__walk(${PAD.x}, ${PAD.z});
  };
})()`;

// 첫 세 행차를 이어서 치른다: 행차마다 다 받기까지 걸린 초·받은 접시와 왕자가 한 일(gift: 왕자가 바친 접시. 검사가 내는 접시에는 황금이 없다)
const THREE = ([hand, feed]) => {
  const g = window.tunaDock.game;
  const R = window.__R;
  window.__feed = feed;
  const out = [];
  for (let v = 0; v < 3; v++) {
    window.__said.length = 0;
    window.__bubble = false;
    const royals = g.stats.royals;
    window.__call();
    window.__until(() => R.state === 'wait', 10, () => window.__hand(hand));
    const sec = window.__until(() => R.state !== 'wait', 90, () => window.__hand(hand));
    out.push({ sec: +sec.toFixed(2), got: R.got, need: R.need, full: g.stats.royals - royals, dodges: window.__said.filter((s) => s === '까르르!').length, ride: window.__said.includes('목말!'), gift: R.tray.items.filter((m) => m.userData.gold).length, bubble: window.__bubble });
    // 카운터에 남은 접시가 다음 행차로 넘어가지 않게 비운다
    const { stack } = g.kingdom.bar.shop;
    while (stack.count) g.pools.release(stack.take());
  }
  return out;
};

export default async function ({ open, check }) {
  const all = [];
  const start = async (query, cutter) => {
    const o = await open(`?nosave&nofx&fixed${query}`, SEEDED);
    all.push(o.errors);
    await o.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await o.page.evaluate(SETUP(cutter));
    return o;
  };

  // ───── 1. 왕자와 놀아도 접시를 잃지 않는다 ─────
  // 접시가 더디게 나는 판: 첫 행차에서도 왕자가 제 발로 올 때(6 + 14초)까지 끝나지 않는다
  const FEED = 3;
  const runs = {};
  for (const [name, query, hand] of [['none', '&nofun', 'pad'], ['pad', '', 'pad'], ['fetch', '', 'fetch']]) {
    const { ctx, page } = await start(query);
    runs[name] = await page.evaluate(THREE, [hand, FEED]);
    await ctx.close();
  }
  const { none, pad, fetch } = runs;
  const secs = (r) => r.map((v) => v.sec).join('·');
  check('P4: 첫 세 행차에서 셋 다 임금님이 바라는 만큼 다 받는다', [none, pad, fetch].every((r) => r.every((v, i) => v.got === WANTS[i] && v.need === WANTS[i] && v.full === 1)), JSON.stringify(runs));
  check('P4: 데리러 가는 손이 발판만 지키는 손보다 늦지 않다(첫 세 행차 모두)', fetch.every((v, i) => v.sec <= pad[i].sec + 0.1), `데리러 ${secs(fetch)}초 · 발판만 ${secs(pad)}초 · 왕자 없이 ${secs(none)}초`);
  check('P4: 발판만 지켜도 왕자가 제 발로 와서 접시를 바치고, 왕자 없는 판보다 빨리 끝난다', pad.every((v, i) => v.ride && v.gift > 0 && v.sec < none[i].sec), JSON.stringify(pad));
  check('P4: 데리러 가면 세 번 다 목말을 타고 황금 대뱃살 세 접시를 바친다', fetch.every((v) => v.ride && v.gift === 3), JSON.stringify(fetch));
  check('P4: 첫 만남에는 한 번, 그 뒤로는 두 번 달아난다. 안내 말풍선은 첫 만남에만 뜬다', fetch.map((v) => v.dodges).join() === '1,2,2' && fetch.map((v) => v.bubble).join() === 'true,false,false', JSON.stringify(fetch));
  check('P4: ?nofun이면 왕자가 없다', none.every((v) => !v.ride && !v.gift && !v.bubble), JSON.stringify(none));

  // ───── 2. 끝나는 길 전부 ─────
  {
    const { ctx, page } = await start('');
    const r = await page.evaluate(([PAD, LAST, SPOTS]) => {
      const T = window.tunaDock;
      const g = T.game;
      const R = window.__R;
      const P = R.prince;
      const root = P.avatar.root;
      const onSled = () => P.state === 'seated' && root.parent === R.sled && !P.out;
      const out = {};
      // 첫 만남을 마친 판으로 본다: 오는 썰매에서 먼저 뛰어내린다
      g.firsts.add('prince1');
      R.visits = 3;
      const loose = () => {
        window.__call();
        return window.__until(() => P.loose, 12) !== null;
      };
      const carried = () => loose() && window.__until(() => P.state === 'carried', 12, () => window.__hand('fetch')) !== null;

      // 쉬는 자리 사이와 뛰어내린 자리에서 쉬는 자리까지 곧게 뚫려 있다. 뛰어내리는 동안 게임 난수를 쓰지 않는다
      let rng = 0;
      let skip = 0;
      const hush = (o, k) => {
        const f = o[k];
        o[k] = function (...a) {
          const n = window.__rng;
          const v = f.apply(this, a);
          skip += window.__rng - n;
          return v;
        };
      };
      // 왕에게 접시를 건네는 일(접시 짓기·행차 끝)은 다른 접시와 같은 공용 길이라 뺀다
      hush(R, 'receive');
      hush(g.pools, 'otoro');
      const upd = P.update;
      P.update = function (...a) {
        const n = window.__rng;
        skip = 0;
        upd.apply(this, a);
        rng += window.__rng - n - skip;
      };

      // 목말: 플레이어 머리 위에 있다. 발판에 서면 썰매로 가서 바친다. 마지막 접시를 왕자가 바치면 receive 안에서 행차가 끝난다
      out.caught = carried();
      window.__step(0.6, () => window.__walk(-28, -2));
      const w = root.getWorldPosition(root.position.clone());
      out.shoulder = [+Math.hypot(w.x - g.player.x, w.z - g.player.z).toFixed(2), +(w.y - g.player.root.position.y).toFixed(2)];
      const royals = g.stats.royals;
      window.__until(() => R.state === 'wait', 6, () => window.__walk(-28, -2));
      R.need = R.got + LAST;
      window.__until(() => R.state === 'leave', 10, () => window.__hand('pad'));
      out.last = { got: R.got, need: R.need, royals: g.stats.royals - royals, state: R.state };
      window.__step(1.5, () => window.__hand('pad'));
      out.lastAfter = { sled: onSled(), royals: g.stats.royals - royals, got: R.got };
      window.__until(() => R.state === 'off', 8);
      window.__step(0.1);
      out.gone = { state: P.state, on: root.parent === R.sled, hidden: !R.sled.visible };
      out.rng = rng;

      // 시간이 다 됐다: 뛰어다니던 왕자도, 목말을 탄 왕자도 돌아간다
      g.input.override = null;
      T.teleport(PAD.x, PAD.z);
      out.timeout = [loose, carried].map((get) => {
        const ok = get();
        window.__until(() => R.state === 'wait', 6, () => window.__walk(-28, -2));
        R.tLeft = 0.01;
        window.__step(2);
        const back = onSled();
        window.__until(() => R.state === 'off', 8);
        window.__step(0.1);
        return ok && back && P.state === 'off' && root.parent === R.sled;
      });

      // 섬을 떠났다: 접시는 더 안 가고 왕자는 썰매로 돌아간다. 돌아오면 다시 나온다
      T.teleport(PAD.x, PAD.z);
      out.left = carried();
      T.teleport(0.4, 0.1);
      window.__until(onSled, 6, () => window.__walk(0.4, 0.1));
      window.__until(() => R.state === 'wait', 6, () => window.__walk(0.4, 0.1));
      window.__feed = 0.5;
      const got = R.got;
      window.__step(3, () => window.__walk(0.4, 0.1));
      window.__feed = 0;
      out.away = { sled: onSled(), tended: R.tended, more: R.got - got };
      T.teleport(PAD.x, PAD.z);
      out.again = window.__until(() => P.loose, 6, () => window.__hand('pad')) !== null;

      // 카운터 뒤에 있어 길이 막힌 채 내버려 두면 혼자 썰매로 가서 바친다
      T.teleport(-34, 4);
      const got2 = R.got;
      window.__until(() => P.done && P.state === 'seated', 40, () => window.__walk(-34, 4));
      out.alone = { more: R.got - got2, sled: onSled() };
      window.__until(() => R.state === 'off', 90);
      window.__step(0.1);

      // 세 접시만 더 받으면 끝나는 행차에는 내리지 않는다
      T.teleport(PAD.x, PAD.z);
      R.visits = 0;
      window.__call();
      window.__until(() => R.state === 'wait', 6);
      R.got = R.need - 3;
      out.late = window.__until(() => P.loose, 12, () => window.__hand('pad'));
      R.tLeft = 0.01;
      window.__until(() => R.state === 'off', 8);
      window.__step(0.1);
      R.visits = 3;

      // 배나 놀이기구를 타면 곧바로 썰매에 앉는다
      T.teleport(PAD.x, PAD.z);
      out.pilotOut = loose();
      g.setPilot({ drive() {}, camera: () => null });
      out.pilot = onSled();
      g.setPilot(null);
      R.tLeft = 0.01;
      window.__until(() => R.state === 'off', 8);

      // 손님 묶음이 꽉 찬 판에는 왕자가 없고, 행차는 그대로 돈다
      const civ = g.people.batches.civ;
      const cap = Object.getOwnPropertyDescriptor(civ, 'capacity');
      Object.defineProperty(civ, 'capacity', { value: civ.actors.length, configurable: true });
      const none = new P.constructor(g, R);
      Object.defineProperty(civ, 'capacity', cap);
      none.update(0.1, 1);
      none.reset();
      out.full = !none.avatar && !none.out && !none.loose;

      out.blocked = SPOTS.flatMap((a, i) => SPOTS.filter((b, j) => i < j && !P.clear(...a, ...b)).map((b) => `${a}→${b}`));
      return out;
    }, [PAD, 2, SPOTS]);
    check('P4: 목말을 타면 플레이어 어깨 위에 있다', r.caught && r.shoulder[0] < 0.4 && r.shoulder[1] > 0.7, JSON.stringify(r.shoulder));
    check('P4: 마지막 접시를 왕자가 바쳐도 행차는 한 번만 끝나고 바라는 접시를 넘지 않는다', r.last.got === r.last.need && r.last.royals === 1 && r.last.state === 'leave' && r.lastAfter.royals === 1 && r.lastAfter.got === r.last.need && r.lastAfter.sled, JSON.stringify([r.last, r.lastAfter]));
    check('P4: 썰매가 떠나면 왕자도 안 보인다', r.gone.state === 'off' && r.gone.on && r.gone.hidden, JSON.stringify(r.gone));
    check('P4: 데려다주기 전에 시간이 다 되면 썰매로 돌아간다(뛰어다니던 때 · 목말)', r.timeout.join() === 'true,true', JSON.stringify(r.timeout));
    check('P4: 목말을 태운 채 섬을 떠나면 왕자는 썰매로 돌아가고 왕은 더 받지 않는다. 섬으로 돌아오면 다시 나온다', r.left && r.away.sled && !r.away.tended && r.away.more === 0 && r.again, JSON.stringify([r.away, r.again]));
    check('P4: 배나 놀이기구를 타면 곧바로 썰매에 앉는다', r.pilotOut && r.pilot);
    check('P4: 카운터 뒤에서 내버려 두면 왕자 혼자 썰매로 가서 세 접시를 바친다', r.alone.more === 3 && r.alone.sled, JSON.stringify(r.alone));
    check('P4: 세 접시만 더 받으면 끝나는 행차에는 내리지 않는다', r.late === null, r.late);
    check('P4: 손님 자리가 꽉 찬 판에는 왕자가 없고 오류도 없다', r.full);
    check('P4: 쉬어 가는 자리 사이가 모두 곧게 뚫려 있다', r.blocked.length === 0, r.blocked.join(' '));
    // 쫓아가 잡는 거리(1)에 서도 살 것이 있는 자리를 밟지 않는다. 행차 전에 다 사는 것은 뺀다
    const pads = [...UNLOCKS.filter((u) => u.step >= 22 && !u.in), ...MASTERY.tracks];
    const close = SPOTS.flatMap((a) => pads.filter((d) => Math.hypot(a[0] - d.pad[0], a[1] - d.pad[1]) < 1.8).map((d) => `${a}: ${d.name}`));
    check('P4: 쉬어 가는 자리는 살 패드와 강화 패드에서 떨어져 있다', close.length === 0, close.join(' '));
    check('P4: 뛰어놀고 목말을 타는 동안 게임 난수를 쓰지 않는다', r.rng === 0, r.rng);
    await ctx.close();
  }

  // ───── 3. 장인 전에는 썰매에 앉아 있는다(플레이어가 직접 썰어야 한다) ─────
  {
    const { ctx, page } = await start('', false);
    const r = await page.evaluate(() => {
      const P = window.__R.prince;
      window.__R.visits = 3;
      const seen = new Set();
      window.__call();
      window.__until(() => window.__R.state === 'leave', 90, () => (window.__hand('pad'), seen.add(P.state)));
      return [...seen];
    });
    check('P4: 해체 장인이 오기 전에는 왕자가 썰매에서 내려오지 않는다', r.join() === 'seated', r.join());
    await ctx.close();
  }

  // ───── 4. 그린 판과 머리 없는 판이 같다 ─────
  {
    const run = async (render) => {
      const { ctx, page } = await start('');
      const r = await page.evaluate((render) => {
        const g = window.tunaDock.game;
        const R = window.__R;
        const P = R.prince;
        const gl = g.renderer.getContext();
        g.ui.headless = !render;
        g.firsts.add('prince1');
        R.visits = 1;
        window.__feed = 0.8;
        const log = [];
        const n0 = window.__rng;
        let last = '';
        let i = 0;
        window.__call();
        window.__until(() => R.state === 'off', 60, () => {
          window.__hand('fetch');
          const s = `${R.state}:${P.state}:${P.dodges}`;
          if (s !== last) log.push(`${i} ${s} ${P.position.x.toFixed(4)} ${P.position.z.toFixed(4)} ${R.got}`);
          // 처음 그릴 때 three가 짓는 것의 uuid는 게임 난수와 떼어 둔다
          if (render && (s !== last || i % 15 === 0)) {
            const n = window.__rng;
            const rnd = Math.random;
            Math.random = () => 0.5;
            g.render(1 / 30);
            Math.random = rnd;
            gl.finish();
            if (window.__rng !== n) log.push('그리기가 난수를 썼다');
          }
          last = s;
          i++;
        });
        return { log, money: g.money, revenue: g.stats.royalRevenue, rng: window.__rng - n0 };
      }, render);
      await ctx.close();
      return r;
    };
    const a = await run(false);
    const b = await run(true);
    const i = a.log.findIndex((l, k) => l !== b.log[k]);
    check('P4: 그린 판과 머리 없는 판이 같다(왕자의 상태·자리·접시·돈·게임 난수 수)', JSON.stringify(a) === JSON.stringify(b) && a.log.length > 8, i < 0 ? `상태 ${a.log.length}번 바뀜 · 값 ${a.revenue}/${b.revenue} · 난수 ${a.rng}/${b.rng}` : `머리 없음 ${a.log[i]} / 그림 ${b.log[i]}`);
  }
  check('P4: 콘솔 에러 없음', all.every((e) => e.length === 0), all.flat().slice(0, 3).join(' | '));
}
