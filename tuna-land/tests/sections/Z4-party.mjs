// 4단계 참치 파티: 1~3단계는 그대로(문 전에는 아무것도 없다),
// 문(가판이 7 m 밀림·파티 마당·왕의 길·김밥 말이대·김밥을 바라는 첫 물결·일꾼 품·옛 꼬치·덮밥·썰매가 쉼·더미 상한), ㄷ 접힘(창 5·북동 쪽문),
// 두 요리(김밥·모둠, 남 팔이 둘째 모둠 창), 초밥 레일(+3번 줄 큰 그물), 참치 어선, 파티 타임(대성공 ×2 + 팁 · 실패는 받은 만큼),
// 음식 깃발·할 일 줄, 졸고 있어요(45초), 강화 겉모양·끝 꾸밈, 새 상태마다 저장 → 불러오기(옛 해금 값 돌려받기), 동작 줄이기, 콘솔 에러
import { ECON, MARKET, PARTY, UNLOCKS, STAGES, STAGE_IDS } from '../../src/config.js';

export const title = 'Z4. 4단계 참치 파티';

// 4단계 시작 상태(1~3단계를 다 산 판, 대관식까지): 카드는 닫고, 알림을 적어 둔다. 왕실 행차·대왕 고래는 오지 않게(사건 돌림)
const JUMP4 = `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  T.jump(4);
  for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }
  g.paused = false;
  window.__banners = [];
  const announce = g.announce.bind(g);
  g.announce = (...a) => (window.__banners.push({ title: a[0], sub: a[1], compact: !!(a[3] && a[3].compact) }), announce(...a));
  if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
  if (g.whale) g.whale.t = 1e9;
  g.simulate(0.5);
})()`;

// 마디 차례대로 산다(animate: 산 순간처럼). upTo 해금까지(그것 포함). 페이지 안에서 도는 함수(바깥 변수를 못 본다: 해금 차례는 window.__ids)
const BUY = ([upTo, animate]) => {
  const g = window.tunaDock.game;
  const ids = window.__ids;
  for (const id of ids) {
    if (!g.unlocked.has(id)) g.unlock(id, animate);
    if (id === upTo) break;
  }
  g.simulate(animate ? 2.5 : 0.2);
};

export default async function ({ open, check }) {
  const ids4 = [...STAGE_IDS[4]].filter((id) => id !== 'kingparty');
  const E = ECON.party;
  const PARTY_SUSHI_CAP = E.platter.sushiCap;
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', `(() => {
      let seed = 4102;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const raf = requestAnimationFrame.bind(window);
      let frames = 0;
      window.requestAnimationFrame = (fn) => frames++ === 0 ? raf(fn) : 0;
    })()`);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    const fill = await page.evaluate((ids) => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      T.jump(4);
      g.unlock('partygate', false);
      g.alwaysPresent = true;
      g.giant.t = g.whale.t = g.kingdom.royal.t = 1e9;
      T.teleport(3.9, 0);
      const sample = (stacks) => {
        const counts = stacks.map(() => 0);
        const full = stacks.map(() => 0);
        const workers = ['worker2', 'bowl'].map((label) => g.crew.get(label));
        const idle = workers.map(() => 0);
        for (let i = 0; i < 30; i++) {
          g.simulate(2, 1 / 20);
          stacks.forEach((stack, j) => {
            counts[j] += stack.count;
            full[j] += Number(stack.full);
          });
          workers.forEach((worker, j) => {
            idle[j] += Number(!worker.job && worker.carry.empty);
          });
        }
        return { mean: counts.map((n) => Math.round(n * 10 / 30) / 10), full, idle, samples: 30 };
      };
      const heaps = g.lines.map((l) => l.laser.heap);
      const beforePlatter = sample([...heaps, g.kitchen.grill.out]);
      for (const id of ids) if (!g.unlocked.has(id)) g.unlock(id, false);
      const P = g.mods.party;
      P.partyTime.t = 1e9;
      g.simulate(20, 1 / 20);
      const built = sample([...heaps, g.kitchen.grill.out, P.table.ins.gui]);
      const save = g.serialize();
      const parked = (label, kind, press) => {
        const carry = g.crew.get(label).carry;
        carry.clear((m) => g.pools.release(m));
        carry.refill([1], kind);
        return g.serialize().mods.party[press].out.at(-1) === 1;
      };
      const cargo = parked('worker2', 'kimbap', 'roller') && parked('bowl', 'moduum', 'table');
      const folded = g.serialize();
      const countGold = (d) => [...d.heaps[1], ...d.backlog[1]].filter(Boolean).length;
      const bowl = g.crew.get('bowl').carry;
      bowl.clear((m) => g.pools.release(m));
      bowl.refill([1], 'steak');
      const bowlSteak = countGold(g.serialize()) - countGold(folded);
      const roller = P.roller;
      const dst = P.windowStack('kimbap');
      dst.clear((m) => g.pools.release(m));
      roller.out.clear((m) => g.pools.release(m));
      roller.out.refill([0, 0], 'kimbap');
      const slide = P.crewHas('serve-kimbap') && P.slidesTo(roller, dst);
      return { beforePlatter, built, moduum: g.stats.moduum, kimbap: g.stats.kimbap,
        cargo: cargo && save.tables[1].length >= folded.tables[1].length, bowlSteak, slide };
    }, ids4);
    check('Z4 재고 표본: 문 뒤 60초와 장인 고용 뒤 60초(더미 A/B/C, 그릴 출구, 접시대 구이)', fill.built.full.every((n) => n === 0) && fill.moduum > 0 && fill.kimbap > 0 && errors.length === 0, JSON.stringify(fill));
    check('Z4: 나르던 김밥·모둠은 저장하면 꺼내는 칸으로 돌아간다', fill.cargo, JSON.stringify(fill.cargo));
    check('Z4: 덮밥 일꾼의 스테이크 한 장은 저장에서 더미로 한 번 돌아간다', fill.bowlSteak === 1, fill.bowlSteak);
    check('Z4: 일꾼이 있어도 김밥 두 줄은 빈 창으로 바로 밀린다', fill.slide);
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', `(() => {
      let seed = 4103;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const raf = requestAnimationFrame.bind(window);
      let frames = 0;
      window.requestAnimationFrame = (fn) => frames++ === 0 ? raf(fn) : 0;
    })()`);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await page.evaluate(JUMP4);
    await page.evaluate((ids) => { window.__ids = ids; }, ids4);
    await page.evaluate(BUY, ['platmaster', false]);
    const waves = await page.evaluate(([x, z]) => {
      const T = window.tunaDock;
      const g = T.game;
      const W = g.mods.party.partyTime;
      g.alwaysPresent = true;
      g.giant.t = 1e9;
      return [false, true, true].map((active) => {
        T.teleport(3.9, 0);
        if (W.state === 'leave') g.simulate(W.cfg.leave + 0.2, 1 / 15);
        const wins = g.stats.parties;
        W.t = W.cfg.stockLead;
        for (let i = 0; i < 180 && W.state === 'off'; i++) g.simulate(1, 1 / 15);
        while (W.state === 'warn') g.simulate(1, 1 / 15);
        const ins = g.mods.party.table.ins;
        const bar = g.market.sushi;
        const plated = bar.made;
        const stocked = [g.kitchen.grill.out.count, ins.gui.count, ins.sushi.count, bar.in.count];
        if (active) T.teleport(x, z);
        let dryGui = 0;
        let drySushi = 0;
        for (let i = 0; i < 50 && W.live; i++) {
          dryGui += Number(ins.gui.empty);
          drySushi += Number(ins.sushi.count < 2);
          g.simulate(1, 1 / 15);
        }
        return { active, stocked, dryGui, drySushi, sushiMade: bar.made - plated, made: W.madeN, served: W.got(), need: W.need, won: g.stats.parties > wins };
      });
    }, [PARTY.table.spot.x, PARTY.table.spot.z]);
    check('Z4 파티 표본: 재료를 비축하고 발판에서 거든 두 파도는 이기고 장인만 일한 파도는 놓친다',
      waves.map((w) => w.won).join() === 'false,true,true' && waves[0].made < waves[0].need && errors.length === 0,
      JSON.stringify({ waves, errors }));
    await ctx.close();
  }
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed', `(() => {
      let seed = 41;
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    })()`);
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const run = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      T.jump(4);
      g.autopilot.set(true, 'full');
      const waves = [];
      let last = 0;
      for (let i = 0; i < 120 && !g.unlocked.has('kingparty'); i++) {
        g.simulate(10, 1 / 15);
        const w = g.mods.party?.partyTime;
        const count = g.stats.parties + g.stats.partiesMissed;
        if (w && count > last) waves.push([w.got(), w.need, w.madeN]);
        last = count;
      }
      return { wins: g.stats.parties, royals: g.stats.royals4, moduum: g.stats.moduum,
        finale: g.unlocked.has('kingparty'), pad: g.stepNow(), time: Math.round(g.stats.time), waves };
    });
    check('Z4: 문 앞부터 일반 봇이 재료를 대고 파티를 이겨 왕의 파티까지 진행한다',
      run.wins >= 3 && run.finale, JSON.stringify(run));
    check('Z4: 봇 진행 중 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  {
    const spawns = [];
    for (const { n } of STAGES) {
      const { ctx, page, errors } = await open('?nosave&nofx&fixed', `(() => {
        const raf = requestAnimationFrame.bind(window);
        let frames = 0;
        window.requestAnimationFrame = (fn) => frames++ === 0 ? raf(fn) : 0;
      })()`);
      await page.waitForFunction(() => !document.getElementById('btn-admin').disabled);
      const stand = await page.evaluate((stage) => {
        const g = window.tunaDock.game;
        g.ui.headless = true;
        document.getElementById('btn-admin').click();
        const pw = document.getElementById('admin-password');
        pw.value = '0512';
        pw.form.requestSubmit();
        document.querySelectorAll('#admin-stages button')[stage - 1].click();
        const { x, z } = g.player;
        const clear = g.walkable(x, z, 0.38) && !g.allPads.some((p) => p.inside(x, z));
        const money = g.money;
        const t = g.stats.time;
        const spend = g.spend.bind(g);
        let spent = 0;
        g.spend = (n) => (spent += n, spend(n));
        g.simulate(3);
        return { started: g.started, clear, spent, money, end: g.money, elapsed: g.stats.time - t,
          x, z, royals: [g.stats.royals4, g.stats.royals5], jobs: ['worker2', 'bowl'].map((k) => g.crew.get(k)?.planner?.jobs.map((j) => j.id)) };
      }, n);
      spawns.push({ n, ...stand });
      check(`Z4 관리자: ${n}단계 시작 자리는 패드를 비우고 3초 동안 돈을 받지 않는다`,
        stand.started && stand.clear && stand.spent === 0 && stand.end >= stand.money && stand.elapsed >= 2.99 && errors.length === 0,
        JSON.stringify({ stand, errors }));
      await ctx.close();
    }
    check('Z4 관리자: 지난 단계의 왕실 행차 조건은 문을 열고 나서도 채워져 있다',
      spawns[4].royals[0] === 2 && spawns[5].royals.join() === '2,2', JSON.stringify(spawns.map((s) => s.royals)));
    check('Z4: 4~6단계 문 뒤에도 일꾼 2호와 덮밥 일꾼에게 새 납품 일이 있다',
      spawns[3].jobs[0].includes('rollHeap') && spawns[3].jobs[1].includes('counter') &&
      spawns.slice(4).every((s) => s.jobs[0].includes('serve-kimbap') && s.jobs[1].includes('serve-moduum')), JSON.stringify(spawns.map((s) => s.jobs)));
  }
  // ───── 1. 문 전(1~3단계 그대로) · 문 · 첫 물결 · 일꾼 품 · 동작 줄이기 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(`window.__ids = ${JSON.stringify(ids4)}`);
    const startCrowd = await page.evaluate(() => window.tunaDock.game.crowd.length);
    await page.evaluate(JUMP4);
    const pre = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const spots = Object.values(g.camp.fences).filter(Boolean).flatMap((f) => f.userData.spots.filter((s) => Math.abs(s[0] - 4) < 0.05 && s[1] > 0.2 && s[1] < 10.3 && s[5] > 0));
      const dp = g.padById.get('partygate');
      return { crowd: g.crowd.length, mod: !!g.mods.party, yard: g.walkable(7, 5, 0.38), fence: spots.length, A: [...g.tables[0].cfg.pos], D: g.kitchen ? [g.kitchen.counter.root.position.x, g.kitchen.counter.root.position.z] : null, pad: [dp.x, dp.z], visible: dp.visible, cost: dp.def.cost, step: g.stepNow() };
    });
    check('Z1: 문 전(3단계 끝)에는 파티 모듈·마당이 없고 동쪽 울타리(x 4, z 0~10.5)와 판매대·식당 자리가 그대로다', !pre.mod && !pre.yard && pre.fence > 10 && pre.A.join() === '4,-3' && pre.D && pre.D.join() === '4,12.3', JSON.stringify(pre));
    check('Z1: 4단계 문 패드는 다리 캠프 쪽 끝(−8.6, −1.6)에 값이 있는 보통 패드로 뜬다(마디 29)', pre.visible && pre.pad.join() === '-8.6,-1.6' && pre.cost === 650000 && pre.step === 29, JSON.stringify(pre));
    const door = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const w1 = g.crew.get('worker1');
      const before = { w1: w1 ? w1.carry.capacity : null, server: g.kitchen && g.kitchen.server ? g.kitchen.server.carry.capacity : null };
      let trimRolls = 0;
      const trim = g.trimCrowd.bind(g);
      g.trimCrowd = () => {
        const random = Math.random;
        Math.random = () => { trimRolls++; return random(); };
        try { trim(); } finally { Math.random = random; }
      };
      const dp = g.padById.get('partygate');
      T.teleport(dp.x, dp.z);
      for (let i = 0; i < 100 && !g.unlocked.has('partygate'); i++) g.simulate(0.1);
      const P = g.mods.party;
      const reduce = g.reduceMotion;
      const sc = g.showcase;
      // 동작 줄이기: 가판이 미끄러지지 않고 바로 새 자리
      const A = P.units.A.root.position;
      const atOnce = [A.x, A.z];
      g.simulate(1.5);
      const spots = Object.values(g.camp.fences).filter(Boolean).flatMap((f) => f.userData.spots.filter((s) => Math.abs(s[0] - 4) < 0.05 && s[1] > 0.2 && s[1] < 10.3 && s[5] > 0.01));
      const H = P.hello;
      const guests = [...P.units.A.shop.queue].filter((c) => c.party).map((c) => c.kind);
      const O = g.orders;
      return {
        bought: g.unlocked.has('partygate'),
        crowd: g.crowd.length, trimRolls,
        reduce,
        showcase: sc,
        atOnce,
        fence: spots.length,
        yard: g.walkable(7, 5, 0.38),
        A: [...g.tables[0].cfg.pos],
        B: [...g.tables[1].cfg.pos],
        D: [g.kitchen.counter.root.position.x, g.kitchen.counter.root.position.z],
        roller: !!P.roller,
        hello: H ? { n: H.n, kind: H.kind } : null,
        guests,
        before,
        after: { w1: w1 ? w1.carry.capacity : null, server: g.kitchen.server ? g.kitchen.server.carry.capacity : null },
        sled: O ? [...O.stand] : null,
        lane: g.laneMult(-4, 0),
        windows: P.totalWindows(),
        first: g.firsts.has('pt1'),
        // 옛 장사가 쉰다: 북 팔은 김밥만(화로를 걷는다), 옛 B는 쉬는 창, 남 팔은 구이만, 솥·미식가가 쉰다, 더미 상한, 구이·덮밥·대뱃살 강화 패드를 걷는다
        aKinds: P.units.A.shop.kinds.join(),
        trough: !!g.tables[0].trough,
        bClosed: P.closedFace('B'),
        bText: P.closedText('B'),
        dKinds: g.kitchen.counter.shop.kinds.join(),
        pot: g.sources.some((sr) => sr.kind === 'jeon') || g.sinks.includes(g.kitchen.pot && g.kitchen.pot.sink),
        gourmet: !!(g.kitchen.counter.shop.cfg.gourmet && g.kitchen.counter.shop.cfg.gourmet.active()),
        heapCap: g.lines.map((l) => l.laser.heap.capacity),
        heapMax: Math.max(...g.lines.map((l) => l.laser.heap.count)),
        mastery: ['gui', 'don', 'otoro'].map((id) => g.mastery.byId[id].visible),
        masteryLv: g.mastery.byId.gui.level >= 0,
      };
    });
    check('Z1: 문을 사면 동쪽 울타리 토막을 걷고 파티 마당(x 4~11)이 걷는 바닥이 되며 판매대 A·B·식당 D가 x 11로 밀려 한 줄 가판(창 3)', door.bought && door.fence === 0 && door.yard && door.A.join() === '11,2' && door.B.join() === '11,5.6' && door.D[0] === 11 && door.windows === 3, JSON.stringify(door));
    check('Z1: 1단계 구경꾼 52명, 3단계까지 기존 인원, 파티 문에서 난수 없이 총 20명으로', startCrowd === 52 && pre.crowd === 104 && door.crowd === 20 && door.trimRolls === 0, JSON.stringify([startCrowd, pre.crowd, door.crowd, door.trimRolls]));
    check('Z1: 동작 줄이기면 화면 비추기 없이 가판이 바로 새 자리에 선다', door.reduce === true && !door.showcase && door.atOnce.join() === '11,2', JSON.stringify(door));
    check('Z1: 문에 김밥 말이대가 들고(10절 1), 첫 작은 물결은 김밥을 바라는 파티 손님이다', door.roller && door.hello && door.hello.kind === 'kimbap' && door.guests.length > 0 && door.guests.every((k) => k === 'kimbap'), JSON.stringify(door));
    check('Z1: 문에서 판매대 일꾼 품 6 → 12, 서빙 일꾼 3 → 6(10절 3), 썰매는 마당 북쪽 가장자리, 왕의 길 1.6배', door.after.w1 >= E.helpers.table && (door.after.server === null || door.after.server >= E.helpers.server) && door.sled.join() === PARTY.sled.line.stand.join() && door.lane === ECON.kingdom.bridgeSpeed, JSON.stringify(door));
    check('Z1: 문부터 북 팔은 김밥만 팔고(꼬치 화로를 걷는다), 옛 B는 쉬는 창, 남 팔은 구이만, 덮밥 솥·미식가가 쉰다', door.aKinds === 'kimbap' && !door.trough && door.bClosed && door.bText === '쉬는 창이에요' && door.dKinds === 'gui' && !door.pot && !door.gourmet, JSON.stringify(door));
    check(`Z1: 문부터 스테이크 더미 상한 ${E.heapCap}, 구이·덮밥 강화 패드는 걷고 대뱃살 강화는 남긴다`, door.heapCap.every((c) => c === E.heapCap) && door.heapMax <= E.heapCap && door.mastery.join() === 'false,false,true' && door.masteryLv, JSON.stringify(door));
    const hud = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const ui = g.ui;
      const W = g.whale;
      const out = {};
      ui.headless = false;
      const onScreen = g.onScreen;
      g.onScreen = () => false;
      g.updateGoal(0);
      const goal = ui.goalShown;
      const arrow = [g.arrow.position.x, g.arrow.position.z].join();
      W.state = 'warn';
      g.updateGoal(0);
      const pin = ui.bubbles.get('goal-edge');
      out.pin = [ui.goalStage, goal === ui.goalShown, arrow === [g.arrow.position.x, g.arrow.position.z].join(), pin?.textContent,
        !!pin && [pin._pos.x, pin._pos.z].join() === W.step().at.join()];
      ui.endFrame();
      g.onScreen = () => true;
      g.updateGoal(0);
      ui.endFrame();
      out.onScreen = ui.bubbles.has('goal-edge');
      g.onScreen = () => false;
      g.goalRest = 6;
      g.updateGoal(0);
      ui.endFrame();
      out.rest = ui.bubbles.has('goal-edge');
      g.goalRest = 0;
      g.onScreen = onScreen;
      W.state = 'off';

      const pos = g.market.sushi.boardTop;
      const project = ui.project;
      const late = ui.statusLate;
      const [x, z] = [g.player.x, g.player.z];
      const warn = () => ui.bubble('sushi-warn', pos, '재료가 없어요', 'warn');
      ui.project = (_pos, p = {}) => Object.assign(p, { x: -100, y: g.height / 2, ok: true });
      g.unlocked.delete('partygate');
      ui.statusLate = false;
      warn();
      ui.endFrame();
      const el = ui.bubbles.get('sushi-warn');
      out.before = [el._old, el._fold, ui.edged.includes(el)];
      g.unlocked.add('partygate');
      ui.statusLate = true;
      warn();
      ui.endFrame();
      out.after = [el === ui.bubbles.get('sushi-warn'), el._old, el.classList.contains('mini'), ui.edged.includes(el)];
      [g.player.x, g.player.z] = [pos.x, pos.z];
      warn();
      out.near = el.classList.contains('mini');
      [g.player.x, g.player.z] = [x, z];
      ui.project = project;
      ui.statusLate = late;
      ui.headless = true;
      return out;
    });
    check('Z1: 문 첫 안내와 화살표를 둔 채 화면 밖 고래에만 핀을 단다(축하 중에는 숨긴다)', hud.pin.join() === 'pt1,true,true,이쪽!,true' && !hud.onScreen && !hud.rest, JSON.stringify(hud));
    check('Z1: 문을 사도 떠 있던 초밥 경고는 같은 말풍선으로 접히고 가장자리에서 사라진다(가까이 가면 펼친다)', hud.before.join() === 'false,false,true' && hud.after.join() === 'true,true,true,false' && !hud.near, JSON.stringify(hud));
    // 주문 썰매·관광 썰매는 문부터 오지 않는다(시계를 다 됐게 해도 떠나 있다)
    const quiet4 = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const O = g.orders;
      const tour = g.market && g.market.tour;
      if (O && O.state === 'away') O.t = 0.05;
      if (tour && tour.state === 'off') tour.t = 0.05;
      g.simulate(3);
      return { order: O ? O.state : null, tour: tour ? tour.state : null };
    });
    check('Z1: 문부터 주문 썰매·관광 썰매가 오지 않는다(시계가 다 돼도)', quiet4.order === 'away' && quiet4.tour === 'off', JSON.stringify(quiet4));
    check('Z1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 2. ㄷ 접힘 · 쪽문 · 두 요리 · 레일 · 졸고 있어요 · 어선 · 그물 · 깃발 · 할 일 줄 · 파티 타임 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(`window.__ids = ${JSON.stringify(ids4)}`);
    await page.evaluate(JUMP4);
    await page.evaluate(BUY, ['sushirail', true]);
    const fold = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const P = g.mods.party;
      const u = P.units;
      const r = (x) => Math.round(x * 100) / 100;
      return {
        A: [r(u.A.root.position.x), r(u.A.root.position.z), r(u.A.root.rotation.y)],
        B: [r(u.B.root.position.x), r(u.B.root.position.z)],
        D: [r(u.D.root.position.x), r(u.D.root.position.z), r(u.D.root.rotation.y)],
        phase: P.phase,
        windows: P.totalWindows(),
        sled: [...g.orders.stand],
        door: g.walkable(11.0, 0.3, 0.3) && g.walkable(11.8, -1.3, 0.3) && g.walkable(13.0, -1.4, 0.3) && g.walkable(13.8, -2.4, 0.3),
        rail: !!P.rail,
        net: !!P.net,
        Aq: u.A.shop.cfg.queue.face,
        Dq: u.D.shop.cfg.queue.face,
      };
    });
    check('Z2: ㄷ자 가판: 옛 A가 북 팔(z 0, 손님은 북쪽), 옛 D가 남 팔(z 10.5, 손님은 남쪽)로 접히고 옛 B는 동쪽 막대(쉬는 창), 창 5', fold.phase === 'fold' && fold.A[1] === 0 && Math.abs(fold.A[2] - Math.PI / 2) < 0.02 && fold.D[1] === 10.5 && Math.abs(fold.D[2] + Math.PI / 2) < 0.02 && fold.B[0] === 11 && fold.windows === 5 && fold.Aq === 0 && Math.abs(fold.Dq - Math.PI) < 1e-6, JSON.stringify(fold));
    check('Z2: 북동 쪽문으로 시장 남서 모서리까지 걸어간다, 초밥 레일과 3번 줄 큰 그물이 함께 선다', fold.door && fold.rail && fold.net, JSON.stringify(fold));
    await page.evaluate(BUY, ['platter', true]);
    // 첫 안내: 모둠 접시대를 샀으면 말이대 첫 안내(pt1)는 끝(접시대 안내가 잇는다), 문 다음 설비를 샀으면 첫 1분 안내가 패드 안내를 막지 않는다
    const teach = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const P = g.mods.party;
      const R = P.roller;
      const keep = { master: R.master, made: R.made, pt1: g.firsts.has('pt1') };
      R.master = false;
      R.made = 0;
      g.firsts.delete('pt1');
      const said = P.teach();
      const out = { pt1: g.firsts.has('pt1'), must: !!P.mustNow, key: said ? said.key : null };
      R.master = keep.master;
      R.made = keep.made;
      if (keep.pt1) g.firsts.add('pt1');
      return out;
    });
    check('Z2 첫 안내: 모둠 접시대를 산 뒤에는 말이대 첫 안내(pt1)가 남지 않고, 문 다음 설비를 샀으면 첫 1분 안내(must)가 패드 안내를 막지 않는다', teach.pt1 && !teach.must && teach.key !== 'pt1', JSON.stringify(teach));
    // 3번 줄 큰 그물·모둠 창을 산 뒤에도 북동 쪽문 디딤에서 ㄷ 안(허브·마당)과 시장 북쪽 해안 길 → 시장 안이 이어진다(캠프·서쪽 부두로 돌지 않게 x 7 동쪽만 본다)
    const nav = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const cs = 0.25;
      const X0 = 7;
      const X1 = 30;
      const Z0 = -12;
      const Z1 = 11;
      const nx = Math.round((X1 - X0) / cs) + 1;
      const nz = Math.round((Z1 - Z0) / cs) + 1;
      const seen = new Uint8Array(nx * nz);
      const ok = (i, j) => g.walkable(X0 + i * cs, Z0 + j * cs, 0.38);
      const cell = (x, z) => [Math.round((x - X0) / cs), Math.round((z - Z0) / cs)];
      const [si, sj] = cell(12.5, -1.3);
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
      const reach = (x, z) => {
        const [i, j] = cell(x, z);
        return !!seen[j * nx + i];
      };
      const B = g.mods.party.net.zone;
      return { net: !!g.mods.party.net, M: !!g.mods.party.M, start: ok(si, sj), hub: reach(7.5, 5.25), yard: reach(8.0, 7.5), market: reach(21.5, -4.0), heapC: reach(21.0, -3.5), button: reach(B.x, B.z), sushiIn: reach(27.0, -6.5) };
    });
    check('Z2: 3번 줄 큰 그물·모둠 창을 사도 북동 쪽문 → ㄷ 안(허브·마당), 북동 쪽문 → 시장 북쪽 해안 길 → 시장 안(3번 더미·그물 발판·초밥 재료 칸)까지 걸어간다', nav.net && nav.M && nav.start && nav.hub && nav.yard && nav.market && nav.heapC && nav.button && nav.sushiIn, JSON.stringify(nav));
    const dish = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const P = g.mods.party;
      const R = P.roller;
      const out = {};
      const kimbap0 = g.stats.kimbap || 0;
      // 김밥: 스테이크 1 → 김밥 2(장인이 있으면 저절로). 김밥 장인 전처럼 발판으로 재려고 장인을 잠깐 쉬게 한다.
      // 일꾼 1호는 김밥이 모자라면 말이대에 스테이크를 대니(party.js crewJobs) 재는 동안 쉬게 하고 넣는 칸을 비운다
      R.master = false;
      const w1 = g.crew.get('worker1');
      const w1Update = w1 && w1.update;
      if (w1) w1.update = () => {};
      while (R.ins.steak.count) g.pools.release(R.ins.steak.take());
      for (let i = 0; i < 3; i++) {
        const m = g.pools.steak(false);
        g.scene.add(m);
        R.ins.steak.add(m, { instant: true });
      }
      const made0 = R.made;
      T.teleport(R.cfg.spot.x, R.cfg.spot.z);
      for (let i = 0; i < 40; i++) {
        g.idleT = 0;
        g.simulate(0.1);
      }
      out.kimbap = { made: R.made - made0, in: R.ins.steak.count };
      // 졸고 있어요: 조이스틱을 45초 넘게 안 움직이면 발판이 멈춘다
      for (let i = 0; i < 2; i++) {
        const m = g.pools.steak(false);
        g.scene.add(m);
        R.ins.steak.add(m, { instant: true });
      }
      const made1 = R.made;
      g.idleT = 60;
      const ap = g.autopilot.enabled;
      for (let i = 0; i < 20; i++) {
        g.idleT = 60;
        g.simulate(0.1);
      }
      out.doze = { made: R.made - made1, doze: R.doze, ap };
      g.idleT = 0;
      R.master = true;
      if (w1) w1.update = w1Update;
      // 모둠: 구이 1 + 초밥 2 → 모둠 1(발판), 꺼내는 칸에서 모둠 창으로 미끄러진다
      const Tb = P.table;
      for (let i = 0; i < 2; i++) {
        const m = g.pools.gui(false);
        g.scene.add(m);
        Tb.ins.gui.add(m, { instant: true });
      }
      for (let i = 0; i < 4; i++) {
        const m = g.pools.sushi(false);
        g.scene.add(m);
        Tb.ins.sushi.add(m, { instant: true });
      }
      const tm0 = Tb.made;
      const st0 = { m: g.stats.moduum || 0, k: g.stats.kimbap || 0 };
      // 두 접시를 서로 다른 손님이 집어도 이 검사에서 바로 계산할 수 있게 한다.
      const shop = P.M.shop;
      const customer = shop.cfg.customer;
      shop.cfg.customer = () => ({ ...customer(), want: [1, 1] });
      for (const buyer of shop.queue) if (buyer.kind === 'moduum') buyer.want = Math.max(1, buyer.got);
      // 모둠 값은 모둠 창 돈다발(동쪽 M) · 옛 B 돈다발(남 팔 D, 금고면 지갑)로 간다
      const paidM = () => P.M.cash.total + g.tables[1].cash.total + g.money;
      const cash0 = paidM();
      T.teleport(Tb.cfg.spot.x, Tb.cfg.spot.z);
      for (let i = 0; i < 30; i++) {
        g.idleT = 0;
        g.simulate(0.1);
      }
      out.moduum = { made: Tb.made - tm0, gui: Tb.ins.gui.count, sushi: Tb.ins.sushi.count, M: P.M.stack.count + P.M.shop.queue.reduce((n, c) => n + c.basket.countOf('moduum'), 0), D: P.units.D.shop.stacks.moduum.count };
      // 손님이 사 간다(모둠 창 · 북 팔 김밥). 플레이어는 돈다발을 밟지 않는 자리에서 기다린다
      T.teleport(6.0, 7.8);
      g.simulate(25);
      out.sold = { moduum: (g.stats.moduum || 0) - st0.m, kimbap: (g.stats.kimbap || 0) - kimbap0, cashM: paidM() - cash0 };
      shop.cfg.customer = customer;
      // 첫 물결이 끝난 뒤에도 창마다 손님 간격이 숫자다(마지막 물결 손님 순간 dur/0으로 창이 멎지 않는다)
      out.spawn = [P.units.A.shop, P.units.B.shop, P.units.D.shop, P.M.shop].map((sh) => Number.isFinite(sh.spawnT));
      out.hello = !!P.hello;
      // 값: 김밥 한 줄 ≥ $5k(손 1초 ≥ 저절로 1초)
      out.price = { kimbap: g.dishPrice({ userData: { kind: 'kimbap', gold: false } }), moduum: g.dishPrice({ userData: { kind: 'moduum', gold: false } }) };
      // 초밥 레일: 초밥 바 카운터의 초밥을 접시대로
      const S = g.market.sushi.shop.stack;
      while (!S.full) {
        const m = g.pools.sushi(false);
        g.scene.add(m);
        S.add(m, { instant: true });
      }
      const su0 = Tb.ins.sushi.count;
      let most = 0;
      for (let i = 0; i < 50; i++) {
        g.simulate(0.4);
        most = Math.max(most, P.rail.items.length);
        if (S.count < 10) {
          for (let k = 0; k < 6; k++) {
            const m = g.pools.sushi(false);
            g.scene.add(m);
            S.add(m, { instant: true });
          }
        }
      }
      out.rail = { most, sushi: Tb.ins.sushi.count - su0, items: P.rail.items.length };
      return out;
    });
    check('Z3: 김밥 말이대: 발판에 서 있으면 스테이크 1장이 김밥 2줄이 되고(북 팔 진열대로), 45초 안 움직이면 "졸고 있어요"로 멈춘다', dish.kimbap.made === 6 && dish.kimbap.in === 0 && dish.doze.made === 0 && dish.doze.doze === true, JSON.stringify(dish));
    check('Z3: 모둠 접시대: 구이 1 + 초밥 2 → 모둠 1(구이 칸은 마당 일꾼이 다시 채운다), 모둠 창(동쪽·남 팔)으로 미끄러져 파티 손님이 사 간다(모둠 통계·돈)', dish.moduum.made === 2 && dish.moduum.sushi === 0 && dish.sold.moduum >= 1 && dish.sold.cashM > 0, JSON.stringify(dish));
    check('Z3: 첫 물결이 끝나도 ㄷ 세 면·모둠 창의 손님 간격이 숫자다(창이 멎지 않는다)', dish.spawn && dish.spawn.every(Boolean) && dish.hello === false, JSON.stringify({ spawn: dish.spawn, hello: dish.hello }));
    check('Z3: 북 팔 손님이 김밥을 사 가고, 김밥 한 줄은 $5k 넘게(10절 4), 모둠은 김밥보다 비싸다', dish.sold.kimbap >= 1 && dish.price.kimbap >= 5000 && dish.price.moduum > dish.price.kimbap, JSON.stringify(dish));
    check('Z3: 초밥 레일이 초밥 바 카운터의 초밥을 접시대 초밥 칸으로 나른다(손 0 m)', dish.rail.most > 0 && dish.rail.sushi > 0, JSON.stringify(dish));
    // 한 가판: ㄷ자 가판 받는 칸은 어느 창의 물건이든 받아 그 물건을 파는 창으로 보낸다. 창 칸이 커지고, 김밥을 들고 갈 곳이 없어 서 있지 않는다.
    // 똑똑한 일꾼: 모둠이 모자라면 구이를 접시대로 먼저, 플레이어가 선 집는 칸에서는 집지 않는다. 빈 창 띠에 바라는 물건 그림. 덮밥 2.5배
    const one = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const P = g.mods.party;
      const K = g.kitchen;
      const R = P.roller;
      const Tb = P.table;
      const c = g.player.carry;
      const out = {};
      const give = (stack, k, n) => {
        for (let i = 0; i < n; i++) {
          const m = g.pools.take(k, false);
          g.scene.add(m);
          stack.add(m, { instant: true });
        }
      };
      const empty = (st) => {
        while (st.count) g.pools.release(st.take());
      };
      const mid = (z) => [(z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2];
      const away = () => T.teleport(6.0, 7.8);
      const A = P.units.A.shop;
      out.caps = { kimbap: A.stacks.kimbap.capacity, sushi: !!A.stacks.sushi, moduum: P.M.stack.capacity, D: P.units.D.shop.stacks.moduum.capacity, dKinds: P.units.D.shop.kinds.join(), twin: !!K.grill.twin };
      // ③ 빈 모둠 창: 띠 가운데에 모둠 그림
      Tb.master = false;
      empty(P.M.stack);
      empty(Tb.out);
      away();
      for (let i = 0; i < 40 && !(P.blinks.M && P.blinks.M.userData.icon && P.blinks.M.userData.icon.visible); i++) g.simulate(0.25);
      const bM = P.blinks.M;
      out.blink = bM ? { kind: bM.userData.iconKind, op: bM.userData.icon ? bM.userData.icon.material.opacity : 0, child: !!bM.userData.icon && bM.userData.icon.parent === bM } : null;
      // ② 모둠이 모자라고(창·꺼내는 칸 0) 그릴에 구이가 있으면 마당 일꾼은 접시대에 먼저 나른다(남 팔 구이 칸은 guiShelf 넘게 있고 덮밥도 있다)
      empty(Tb.ins.gui);
      empty(Tb.out);
      empty(P.M.stack);
      empty(K.grill.out);
      give(K.grill.out, 'gui', 10);
      const yard = [K.server, K.bowl].filter((h) => h && h.planner);
      const firstPick = (h) => {
        h.carry.clear((m) => g.pools.release(m));
        h.via = [];
        h.route = [];
        h.state = 'toSource';
        h.planned = false;
        h.job = null;
        h.lastJob = null;
        const j = h.planner.plan(h);
        h.planner.release(h);
        h.lastJob = null;
        return j ? j.id : null;
      };
      out.short = P.moduumShort();
      out.pick = yard.map(firstPick);
      // 플레이어가 그릴 꺼내는 칸에 서 있으면 일꾼은 그 칸에서 집지 않는다
      T.teleport(...mid(K.grill.source.zone));
      const plateJob = K.server.planner.jobs.find((j) => j.id === 'plate');
      out.yield = plateJob ? K.server.planner.units(K.server, plateJob) : -1;
      c.clear((m) => g.pools.release(m));
      away();
      const free = K.server.planner.units(K.server, plateJob);
      give(c, 'gui', Tb.ins.gui.capacity);
      P.update(1 / 30, g.t);
      out.playerGui = { free, held: K.server.planner.units(K.server, plateJob) };
      c.clear((m) => g.pools.release(m));
      const g0 = { plate: Tb.ins.gui.count };
      g.simulate(6);
      out.fed = { plate: Tb.ins.gui.count - g0.plate };
      out.speed = { server: K.server.walkSpeed, carry: K.server.carry.capacity };
      // ① 남 팔(D, 둘째 모둠 창) 받는 칸에 김밥·모둠·덮밥을 내려놓으면 김밥은 북 팔, 모둠은 남 팔 진열대, 덮밥은 어느 창도 안 받는다
      const log = [];
      const faces = P.faces();
      const pushes = faces.map((f) => f.shop.push);
      faces.forEach((f, i) => (f.shop.push = (m, o) => (log.push(`${f.key}:${m.userData.kind}`), pushes[i].call(f.shop, m, o))));
      empty(A.stacks.kimbap);
      empty(P.M.stack);
      empty(P.units.D.shop.stacks.moduum);
      c.clear((m) => g.pools.release(m));
      give(c, 'kimbap', 3);
      give(c, 'moduum', 2);
      give(c, 'jeon', 2);
      T.teleport(...mid(P.units.D.zone));
      g.simulate(1.5);
      // (일꾼이 같은 때 진열대에 올리는 스테이크·구이는 빼고 본다)
      out.route = { left: c.count, jeon: c.countOf('jeon'), log: [...new Set(log.filter((e) => /kimbap|moduum|jeon/.test(e)))].sort().join() };
      // 모둠을 북 팔(A) 받는 칸에 들고 서면 0.3초 머문 뒤에야 모둠 창으로 간다(지나가기만 하면 안 내려간다)
      log.length = 0;
      c.clear((m) => g.pools.release(m));
      give(c, 'moduum', 2);
      T.teleport(...mid(P.units.A.zone));
      g.simulate(0.1);
      out.dwell = { early: c.countOf('moduum') };
      g.simulate(1.0);
      out.dwell.late = c.countOf('moduum');
      out.dwell.log = [...new Set(log.filter((e) => /moduum/.test(e)))].join();
      faces.forEach((f, i) => (f.shop.push = pushes[i]));
      // A 칸 안을 걸어 지나는 동안에는 다른 창 물건(모둠)을 놓지 않고 제 물건(김밥)은 바로 놓는다. 멈추면 다른 창 물건도 놓는다
      c.clear((m) => g.pools.release(m));
      give(c, 'moduum', 2);
      give(c, 'kimbap', 2);
      const Az = P.units.A.zone;
      const p = g.player;
      const step = () => {
        P.updateDrops(0.1);
        g.interact(0.1);
      };
      for (let i = 0; i < 6; i++) {
        T.teleport(Az.x0 + 0.2 + 0.4 * i, mid(Az)[1]);
        p.vx = p.speed = 5;
        step();
      }
      out.walk = { moduum: c.countOf('moduum'), kimbap: c.countOf('kimbap'), dwell: P.drops.A.inT };
      p.vx = p.speed = 0;
      for (let i = 0; i < 7; i++) step();
      out.walk.stopped = c.count;
      // 쉬는 옛 B 칸은 아무것도 받지 않는다('쉬는 창이에요')
      c.clear((m) => g.pools.release(m));
      give(c, 'kimbap', 2);
      T.teleport(...mid(P.units.B.zone));
      for (let i = 0; i < 7; i++) step();
      out.walk.b = c.countOf('kimbap');
      p.vx = p.vz = p.speed = 0;
      // 어느 창도 안 파는 것(대뱃살)은 ㄷ자 가판 말로 거절한다
      const inA = g.sinks.filter((sk) => sk.zone === P.units.A.zone);
      const rA = inA.map((sk) => (typeof sk.refuse === 'function' ? sk.refuse('otoro') : sk.refuse)).find(Boolean) || null;
      out.refuse = { text: rA, accepts: inA.some((sk) => (sk.accepts ? sk.accepts('otoro') : false)) };
      c.clear((m) => g.pools.release(m));
      // ①b 김밥 창이 꽉 차고 바라는 손 주문이 없으면 말이대 꺼내는 칸에서 집지 않고, 든 김밥은 꺼내는 칸에 되돌린다. 창에 자리가 나면 그만큼만 집는다
      // 손님이 사 가 창에 자리가 나지 않게 북 팔 손님은 잠깐 멈춘다
      const hk = P.handKeep;
      const aUpdate = A.update;
      const runner = g.crew.get('worker2');
      const runnerUpdate = runner.update;
      A.update = runner.update = () => {};
      P.handKeep = () => 0;
      R.master = false;
      R.slideT = 1e9;
      while (!A.stacks.kimbap.full) give(A.stacks.kimbap, 'kimbap', 1);
      empty(R.out);
      give(R.out, 'kimbap', 6);
      T.teleport(...mid(R.cfg.out));
      g.simulate(1.0);
      out.strand = { picked: c.countOf('kimbap'), hold: R.source.hold() };
      away();
      give(c, 'kimbap', 10);
      const o0 = R.out.count;
      const bot = g.autopilot;
      out.strand.bot = [bot.dropSpot('kimbap', K, null, true), bot.modJob('carry', 'kimbap', true, null)?.why];
      T.teleport(...mid(R.cfg.out));
      g.simulate(1.5);
      out.strand.back = { carried: c.countOf('kimbap'), out: R.out.count - o0 };
      const snap = R.serialize();
      const flags = snap.out.concat([1, 0, 1]);
      empty(R.out);
      R.restore({ out: flags });
      out.restoreReturn = { count: snap.out.length, same: R.out.goldFlags().join() === flags.join() };
      for (let i = 0; i < 4; i++) g.pools.release(A.stacks.kimbap.take());
      g.simulate(1.0);
      out.strand.room = c.countOf('kimbap');
      away();
      c.clear((m) => g.pools.release(m));
      // 받는 칸에 자리가 없을 때 엔진 공통 말풍선을 띄운다.
      const grill = K.grill;
      give(grill.in, 'steak', grill.in.space());
      give(c, 'steak', 1);
      T.teleport(...grill.sink.stand);
      const texts = [];
      const bubble = g.ui.bubble;
      g.ui.bubble = (key, at, msg) => texts.push(msg);
      g.interact(0.1);
      const early = texts.length;
      for (let i = 0; i < 6; i++) g.interact(0.1);
      g.ui.bubble = bubble;
      out.fullBubble = { early, texts, held: c.countOf('steak') };
      c.clear((m) => g.pools.release(m));
      P.handKeep = hk;
      A.update = aUpdate;
      runner.update = runnerUpdate;
      R.slideT = 0;
      R.master = true;
      Tb.master = true;
      // 남 팔은 모둠 창: 미식가·덮밥 손님이 없다
      const D = P.units.D.shop.cfg;
      out.don = { gourmet: !!D.gourmet, extra: !!D.extra };
      return out;
    }).catch((e) => ({ err: e.message }));
    const F = E.window.fold;
    const RK = E.crew;
    check('Z3 한 가판: ㄷ자 가판 창 칸이 커진다(김밥·모둠 = window.fold), 북 팔에 초밥 칸이 없고 모둠 접시대에 남 팔이 둘째 모둠 창·그릴이 쌍화덕', one.caps && one.caps.kimbap === F.kimbapCap && !one.caps.sushi && one.caps.moduum === F.moduumCap && one.caps.D === F.moduumCap && one.caps.dKinds === 'moduum' && one.caps.twin, JSON.stringify(one));
    check('Z3 한 가판: 남 팔 받는 칸에 김밥·모둠·덮밥을 내려놓으면 김밥은 북 팔, 모둠은 남 팔 진열대로 가고 덮밥은 손에 남는다', one.route && one.route.left === 2 && one.route.jeon === 2 && one.route.log === 'A:kimbap,D:moduum', JSON.stringify(one.route || one));
    check(`Z3 한 가판: 다른 창 물건(모둠)은 북 팔 받는 칸에 ${E.counter.dwell}초 머문 뒤에야 모둠 창으로 간다, 어느 창도 안 파는 대뱃살은 ㄷ자 가판 말로 거절`, one.dwell && one.dwell.early === 2 && one.dwell.late === 0 && /^(M|D):moduum$/.test(one.dwell.log) && one.refuse && !one.refuse.accepts && /ㄷ자 가판은 대뱃살을 안 팔아요/.test(one.refuse.text || ''), JSON.stringify({ dwell: one.dwell, refuse: one.refuse }));
    check('Z3 한 가판: 김밥 창이 꽉 찼으면 말이대 꺼내는 칸에서 집지 않고(까닭 말), 든 김밥은 꺼내는 칸에 되돌리며, 창에 4칸이 나면 4줄만 집는다(들고 갈 곳 없이 서 있지 않는다)', one.strand && one.strand.picked === 0 && one.strand.hold === '김밥 창이 가득 찼어요' && one.strand.back.carried === 0 && one.strand.back.out === 10 && one.strand.room === 4, JSON.stringify(one.strand || one));
    check('Z4: 말이대에 돌려둔 김밥과 예전 저장의 넘친 황금 김밥은 그대로 돌아온다', one.restoreReturn && one.restoreReturn.count > E.roller.outCap && one.restoreReturn.same, JSON.stringify(one.restoreReturn));
    check('Z4: 김밥 창이 가득 차면 봇은 말이대 꺼내는 칸을 되돌리는 자리로 고른다', one.strand?.bot[0]?.join() === PARTY.roller.outStand.join() && one.strand.bot[1] === 'kimbapBack', JSON.stringify(one.strand?.bot));
    check('Z4: A 창을 걸어서 지나면 다른 창 물건(모둠)은 든 채 지나고 제 물건(김밥)은 놓는다, 멈추면 모둠도 놓는다. 쉬는 B는 받지 않는다', one.walk?.moduum === 2 && one.walk.kimbap === 0 && one.walk.dwell === 0 && one.walk.stopped === 0 && one.walk.b === 2, JSON.stringify(one.walk));
    check('Z4: 다른 곳에서 구이를 들어도 접시대 일감은 줄지 않는다', one.playerGui?.free > 0 && one.playerGui.free === one.playerGui.held, JSON.stringify(one.playerGui));
    check('Z4: 꽉 찬 그릴 앞에서 잠시 서 있으면 기본 말풍선이 뜨고 든 스테이크가 남는다', one.fullBubble?.early === 0 && one.fullBubble.held === 1 && one.fullBubble.texts.some((t) => /가득 찼어요/.test(t)), JSON.stringify(one.fullBubble));
    check('Z3 일꾼: 모둠이 모자라고 그릴에 구이가 있으면 마당 일꾼(서빙·덮밥)은 접시대 일만 고르고 접시대 구이 칸이 찬다', one.short === true && one.pick && one.pick.length > 0 && one.pick.every((id) => id === 'plate') && one.fed.plate > 0, JSON.stringify(one));
    check('Z3 일꾼: 플레이어가 그릴 꺼내는 칸에 서 있으면 일꾼은 그 칸에서 집지 않는다, 서빙 일꾼 걸음 ×speedMul·품 crew.carry.server', one.yield === 0 && one.speed.server >= ECON.server.speed * RK.speedMul - 1e-6 && one.speed.carry >= RK.carry.server, JSON.stringify({ yield: one.yield, speed: one.speed }));
    check('Z3 빈 창 띠: 손님이 기다리는 모둠 창이 비면 붉은 띠 가운데에 모둠 그림이 뜬다', one.blink && one.blink.kind === 'moduum' && one.blink.op > 0.5 && one.blink.child, JSON.stringify(one.blink));
    check('Z3 남 팔 모둠 창: 미식가·덮밥 손님이 없다', one.don && !one.don.gourmet && !one.don.extra, JSON.stringify(one.don));
    await page.evaluate(BUY, ['partytime', true]);
    const wave = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const P = g.mods.party;
      const W = P.partyTime;
      const out = { windows: P.totalWindows() };
      // 파티 타임 1: 모둠을 넉넉히 진열해 두면 대성공(받은 값 ×2 + 팁이 모둠 창 돈다발로). 플레이어는 허브 안, 돈다발 밖
      // (모둠 장인 전 파티: 장인이 있으면 masterWant판을 바란다, 아래 따로 본다). 남 팔 둘째 모둠 창에도 진열한다
      P.table.master = false;
      T.teleport(6.0, 7.8);
      const Dm = P.units.D.shop.stacks.moduum;
      for (const st of [P.M.stack, Dm]) {
        for (let i = 0; i < 40; i++) {
          const m = g.pools.take('moduum', false);
          g.scene.add(m);
          if (!st.full) st.add(m, { instant: true });
          else g.pools.release(m);
        }
      }
      W.t = 0.05;
      const cash0 = P.M.cash.total;
      const parties0 = g.stats.parties || 0;
      const D = P.units.D.shop;
      const intervalD = D.cfg.customer().interval.join();
      let warned = false;
      let need = 0;
      for (let i = 0; i < 140 && (g.stats.parties || 0) === parties0 && (g.stats.partiesMissed || 0) === 0; i++) {
        g.idleT = 0;
        for (const st of [P.M.stack, Dm]) {
          if (st.count >= 6) continue;
          for (let k = 0; k < 8; k++) {
            const m = g.pools.take('moduum', false);
            g.scene.add(m);
            st.add(m, { instant: true });
          }
        }
        g.simulate(0.5);
        if (W.state === 'warn') warned = true;
        if (W.state === 'live') out.intervalD = D.cfg.customer().interval.join() !== intervalD;
        if (W.need) need = W.need;
      }
      const winB = window.__banners.filter((b) => b.title === '파티 대성공!').pop();
      out.win = { warned, need, parties: (g.stats.parties || 0) - parties0, bonus: P.M.cash.total - cash0, banner: window.__banners.map((b) => b.title), sub: winB ? winB.sub : null, goal: g.needGoal('parties'), k: g.stats.parties || 0 };
      // 파티 타임 2: 모둠이 없으면 못 채우고 받은 만큼 제값(덤 없음)
      while (P.M.stack.count) g.pools.release(P.M.stack.take());
      while (Dm.count) g.pools.release(Dm.take());
      P.table.master = false;
      for (const k of ['gui', 'sushi']) while (P.table.ins[k].count) g.pools.release(P.table.ins[k].take());
      while (P.table.out.count) g.pools.release(P.table.out.take());
      for (let i = 0; i < 80 && W.state !== 'off'; i++) g.simulate(0.5);
      g.simulate(30);
      W.t = 0.05;
      const miss0 = g.stats.partiesMissed || 0;
      const cash1 = P.M.cash.total;
      for (let i = 0; i < 140 && (g.stats.partiesMissed || 0) === miss0; i++) {
        g.idleT = 0;
        g.simulate(0.5);
      }
      out.miss = { missed: (g.stats.partiesMissed || 0) - miss0, bonus: P.M.cash.total - cash1, last: window.__banners.length ? window.__banners[window.__banners.length - 1].title : null };
      // 섬에서도 예고하고, 움직이지 않으면 다음 사건을 미룬다.
      g.simulate(30);
      W.state = 'off';
      W.t = 0.05;
      T.teleport(-20, -1.6);
      g.idleT = 0;
      g.simulate(0.5);
      out.far = W.state;
      out.farWarn = W.tLeft;
      W.state = 'off';
      g.eventNow = null;
      g.eventEnd.key = null;
      T.teleport(6.0, 7.8);
      g.idleT = 40;
      W.t = 0.05;
      g.simulate(0.3);
      out.idle = W.state;
      T.teleport(P.roller.cfg.spot.x, P.roller.cfg.spot.z);
      out.pressReady = W.canStart();
      g.idleT = 60;
      out.pressDoze = W.canStart();
      g.idleT = 0;
      return out;
    });
    check('Z4: 파티 타임: 12초 예고 배너 뒤 모둠 창 파티 손님이 모둠 12판을 바라고, 다 채우면 대성공(대성공 +1, 받은 값 ×2 + 팁이 모둠 창 돈다발로)', wave.win.warned && wave.win.need === E.partyTime.wants[0] && wave.win.parties === 1 && wave.win.bonus >= E.partyTime.tip && wave.win.banner.includes('12초 뒤 파티 손님!') && wave.win.banner.includes('파티 대성공!'), JSON.stringify(wave));
    check('Z4: 파티 대성공 배너는 다른 큰 사건처럼 왕의 파티까지 몇 번인지 말한다("왕의 파티까지 1/2")', wave.win.sub && wave.win.sub.startsWith(`왕의 파티까지 ${wave.win.k}/${wave.win.goal} · `), JSON.stringify(wave.win));
    check('Z4: 못 채운 파티는 놓친 것으로 세고 덤이 없다(받은 만큼 제값, "다음 파티에 또 와요")', wave.miss.missed === 1 && wave.miss.bonus === 0 && wave.miss.last === '다음 파티에 또 와요', JSON.stringify(wave));
    check('Z4: 섬에서 움직이면 12초 예고, 30초 넘게 서 있으면 파티 타임은 미뤄진다', wave.far === 'warn' && wave.farWarn >= E.partyTime.warn - 0.5 && wave.idle === 'off' && wave.windows === 6, JSON.stringify(wave));
    check('Z4: 파티 손님은 남 팔 모둠 창에도 오고, 작업 발판은 졸기 전까지 움직임으로 친다', wave.intervalD && wave.pressReady && !wave.pressDoze, JSON.stringify(wave));
    // 모둠 장인 뒤 파티: masterWant판을 바라고, 파도 동안 접시대가 새로 차린 판만 센다(진열대에 미리 쌓아 둔 모둠은 안 센다)
    const hands = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const P = g.mods.party;
      const W = P.partyTime;
      for (let i = 0; i < 80 && W.state !== 'off'; i++) g.simulate(0.5);
      const keep = { master: P.table.master, missRun: W.missRun, parties: g.stats.parties, missed: g.stats.partiesMissed };
      P.table.master = true;
      W.missRun = 0;
      T.teleport(6.0, 7.8);
      let rail = null;
      for (let i = 0; i < 200 && W.state !== 'live'; i++) {
        if (W.state === 'off') W.t = Math.min(W.t, 0.05);
        g.idleT = 0;
        g.simulate(0.5);
        if (W.state === 'warn' && !rail) rail = { max: P.railMax(), line: P.railLine(), dst: P.railDst() === P.table.ins.sushi, step: P.eventStep()?.text, todo: P.todo()[0]?.text };
      }
      // 파도가 시작할 때 진열대에 미리 쌓아 둔 모둠 20판(팔려도 진행도에 안 든다)
      while (P.M.stack.count) g.pools.release(P.M.stack.take());
      for (let i = 0; i < 20; i++) {
        const m = g.pools.take('moduum', false);
        g.scene.add(m);
        P.M.stack.add(m, { instant: true });
      }
      const out = { state: W.state, rail, windowsM: P.moduumWindows(), need: W.need, fresh: W.fresh, hands: W.hands, sub: (window.__banners.filter((b) => b.title === '12초 뒤 파티 손님!').pop() || {}).sub };
      // 돈 자리가 차서 계산이 멈추지 않게(앞 시험이 모둠 창 돈다발을 쌓아 두었다)
      const present = g.alwaysPresent;
      g.alwaysPresent = true;
      for (let i = 0; i < 20; i++) {
        g.idleT = 0;
        g.simulate(0.5);
      }
      g.alwaysPresent = present;
      Object.assign(out, { gotN: W.gotN, madeN: W.madeN, got: W.got() });
      W.made(1);
      out.got1 = W.got();
      for (const [k, n] of [['gui', 1], ['sushi', 2]]) {
        for (let i = P.table.ins[k].count; i < n; i++) {
          const m = g.pools.take(k, false);
          g.scene.add(m);
          P.table.ins[k].add(m, { instant: true });
        }
      }
      g.player.carry.clear((m) => g.pools.release(m));
      out.hint = P.finaleNeeds(g.padById.get('kingparty').def.needs)?.text;
      // 재료가 비어 갈 곳이 없어도 '모둠 창을 채워요'(미리 쌓은 모둠: 안 센다) 대신 접시대 발판으로
      const makeStep = P.makeStep;
      P.makeStep = () => null;
      out.wait = P.liveStep();
      out.waitLine = P.eventStep()?.text;
      P.makeStep = makeStep;
      const ui = g.ui;
      ui.headless = false;
      ui.bannerQueue.length = 0;
      for (let i = 0; i < 2 && ui.bannerPhase; i++) {
        ui.bannerLeft = 0;
        ui.tickBanner();
      }
      W.finish(false);
      const sub = document.querySelector('#ebanner span');
      out.fail = !sub.hidden ? sub.textContent : '';
      ui.headless = true;
      out.after = { max: P.railMax(), line: P.railLine() };
      for (let i = 0; i < 20 && W.state !== 'off'; i++) g.simulate(0.5);
      P.table.master = keep.master;
      W.missRun = keep.missRun;
      g.stats.parties = keep.parties;
      g.stats.partiesMissed = keep.missed;
      // masterWant는 수 하나 또는 줄(다 채운 파티 수로 고르고 끝 값 되풀이). 줄과 수 둘 다, pity는 바라는 수에서 pity.less 적게
      const C = W.cfg;
      const mw0 = C.masterWant;
      P.table.master = true;
      const ask = (mw, parties, miss) => {
        C.masterWant = mw;
        g.stats.parties = parties;
        W.missRun = miss;
        return W.needFor();
      };
      out.ladder = { arr: [0, 1, 2, 5].map((k) => ask([30, 38, 46], k, 0)), pity: ask([30, 38, 46], 1, C.pity.after), easiest: ask(mw0, 0, C.pity.after), scalar: [0, 3].map((k) => ask(33, k, 0)), big: ask(999, 0, 0), parties0: keep.parties || 0 };
      C.masterWant = mw0;
      g.stats.parties = keep.parties;
      W.missRun = 0;
      out.ladder.now = W.needFor();
      P.table.master = keep.master;
      W.missRun = keep.missRun;
      W.t = 999;
      return out;
    });
    const cwM = E.customerM.want;
    const capM = Math.floor(0.9 * E.partyTime.dur * E.partyTime.rate * (hands.windowsM || 1) * ((cwM[0] + cwM[1]) / 2));
    const MW = E.partyTime.masterWant;
    const mwList = Array.isArray(MW) ? MW : [MW];
    // 그때까지의 대성공 수로 사다리 칸이 정해진다(앞 검사들이 대성공을 남길 수 있다): 사다리 값 하나(창 몫 0.9까지)면 맞다
    const wantOk = mwList.map((v) => Math.min(v, capM)).includes(hands.need);
    check(`Z4: 모둠 장인 뒤 파티는 masterWant판(${mwList.join('→')}, 모둠 창 손님 몫의 0.9까지)을 바라고, 파도 동안 새로 차린 판만 센다(미리 쌓아 둔 모둠은 안 센다)`,
      hands.state === 'live' && wantOk && hands.fresh && hands.hands && /새로 차리면/.test(hands.sub || '') && hands.gotN > hands.madeN && hands.got === Math.min(hands.gotN, hands.madeN) && hands.got1 === hands.got + 1 && /접시대/.test(hands.hint || ''),
      JSON.stringify(hands));
    // 가장 큰 바람도 플레이어가 발판에서 내내 차리면(selfTime 빠르기) 닿는다
    check(`Z4: 장인 뒤 가장 큰 바람(${Math.min(Math.max(...mwList), capM)}판)도 발판에서 ${E.partyTime.dur}초 내내 차리면 닿는다(dur / selfTime ${Math.floor(E.partyTime.dur / E.platter.selfTime)}판)`,
      E.partyTime.dur / E.platter.selfTime > Math.min(Math.max(...mwList), capM), JSON.stringify({ mwList, capM }));
    check('Z4: 한 번 놓쳐 쉬워진 파도도 장인 혼자서는 새 모둠을 다 차리지 못한다',
      hands.ladder.easiest > Math.ceil(E.partyTime.dur / E.platter.masterTime), JSON.stringify(hands.ladder));
    const LD = hands.ladder;
    const cl = (v) => Math.min(v, capM);
    check('Z4: masterWant는 줄([30,38,46]: 대성공 수로 고르고 끝 값 되풀이)이든 수 하나든 되고, 한 번 놓치면 pity.less 적게, 창 손님 몫의 0.9를 넘지 않는다',
      JSON.stringify(LD.arr) === JSON.stringify([30, 38, 46, 46].map(cl)) && LD.pity === cl(38) - E.partyTime.pity.less && JSON.stringify(LD.scalar) === JSON.stringify([cl(33), cl(33)]) && LD.big === capM && LD.now === Math.min(mwList[Math.min(LD.parties0 ?? 0, mwList.length - 1)], capM),
      JSON.stringify({ LD, capM }));
    check('Z4: 장인 뒤 파티 예고에는 남은 초와 "접시대에 구이를 채워요"(구이 칸이 차 있으면 "접시대 발판에서 기다려요"), 재료가 비어도 "모둠 창을 채워요" 대신 접시대 발판, 놓치면 이길 길을 말한다',
      /^파티 \d+초 전 · (접시대에 구이를 채워요|접시대 발판에서 기다려요|초밥 바 재료 칸에 스테이크를)$/.test(hands.rail?.step || '') && hands.rail.todo === hands.rail.step && hands.wait?.text === '접시대 발판에서 재료를 기다려요' && !/모둠 창을 채워요/.test(hands.waitLine || '') && /^모둠 \d+\/\d+ · 예고 때 구이를 채우고 발판에서 거들어요$/.test(hands.fail || ''),
      JSON.stringify({ rail: hands.rail, wait: hands.wait, waitLine: hands.waitLine, fail: hands.fail }));
    check(`Z4: 장인 뒤 파티 예고부터 초밥 레일이 접시대 초밥 칸을 끝까지 채우고 ${E.rail.maxParty}접시까지 싣는다(끝나면 되돌아간다)`,
      hands.rail && hands.rail.max === E.rail.maxParty && hands.rail.line === E.platter.sushiCap && hands.after.max === E.rail.max && hands.after.line === E.stock.sushi,
      JSON.stringify({ rail: hands.rail, after: hands.after }));
    await page.evaluate(BUY, ['platmaster', true]);
    const supply = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const P = g.mods.party;
      const out = {};
      // 장인 곁 일꾼: 김밥 장인은 말이대 스테이크, 모둠 장인은 접시대 구이를 제 일로(면 일꾼 패드는 없다)
      out.hands = (P.faceHands || []).map((h) => `${h.label}:${h.planner.jobs.filter((j) => j.primary).map((j) => j.id).join('+')}`).sort().join();
      // 참치 어선: 1번 로봇팔이 배 창고에서 집는다
      const B = P.boat;
      B.hold = 10;
      const picked0 = B.picked || 0;
      const caught0 = g.stats.caught;
      g.simulate(12);
      out.boat = { hold: B.hold, picked: (B.picked || 0) - picked0, caught: g.stats.caught - caught0, arm: !!B.arm };
      // 3번 줄 큰 그물(시장 해안, 초밥 레일과 함께)
      out.net = !!P.net && !!g.lines[2].hoist.tub;
      return out;
    }).catch((e) => ({ err: e.message }));
    check('Z5: 장인 곁 일꾼: 김밥 장인 곁은 말이대 스테이크(rollHeap), 모둠 장인 곁은 접시대 구이(plate)를 나른다', supply.hands === 'guihand:plate,rollhand:rollHeap', JSON.stringify(supply));
    check('Z5: 참치 어선: 1번 로봇팔이 배 창고에서 바로 집는다(배 창고가 준다), 3번 줄 큰 그물이 3번 레일 상자에 붓는다', supply.boat && supply.boat.arm && supply.boat.picked > 0 && supply.boat.caught > 0 && supply.net, JSON.stringify(supply));
    // 음식 깃발·할 일 줄·왕의 파티 조건 한 줄·다른 단계가 받아 갈 곳(setOutlet)
    const misc = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const P = g.mods.party;
      const out = {};
      g.simulate(0.5);
      out.flags = [...new Set(g.foodFlags.list.flatMap((f) => f.kinds))].sort().join();
      const keep = { t: P.partyTime.t, state: P.partyTime.state };
      P.partyTime.state = 'off';
      P.partyTime.t = 100;
      const R = P.roller;
      while (R.ins.steak.count) g.pools.release(R.ins.steak.take());
      // 할 일 줄은 막힌 것만: 일꾼(장인 곁 일꾼 rollHeap·plate)이 나르는 동안은 '스테이크 → 말이대'·'그릴 구이 → 접시대'가 뜨지 않는다
      const T4 = P.table;
      while (T4.ins.gui.count) g.pools.release(T4.ins.gui.take());
      const K4 = g.kitchen;
      if (!K4.grill.out.count) {
        const m = g.pools.item('gui', false);
        g.scene.add(m);
        K4.grill.out.add(m, { instant: true });
      }
      out.todoCrew = P.todo().map((r) => r.kind).join();
      const crewHas = P.crewHas;
      P.crewHas = () => false;
      out.todo = P.todo().map((r) => `${r.kind}:${r.state}:${r.text}`);
      P.crewHas = crewHas;
      // 시계가 붙잡혀 있으면(held) 파티 줄이 까닭을 말한다: 다른 큰 사건이 와 있으면 그 이름, 마당 밖이면 마당으로(화살표도)
      const D4 = P.partyTime;
      const held0 = D4.held;
      D4.held = 5;
      D4.t = 5;
      g.eventLive = (ex) => (ex === 'party' ? 'whale' : null);
      out.busyRow = P.todo().find((r) => r.state === 'run')?.text;
      const n4 = g.padById.get('kingparty').def.needs;
      const sv = { m: g.stats.moduum, r: g.stats.royals4, p: g.stats.parties };
      Object.assign(g.stats, { moduum: n4.moduum, royals4: n4.royals, parties: 0 });
      out.busyNeed = P.finaleNeeds(n4)?.text;
      Object.assign(g.stats, { moduum: sv.m, royals4: sv.r, parties: sv.p });
      delete g.eventLive;
      const p0 = [g.player.x, g.player.z];
      window.tunaDock.teleport(-20, -1.6);
      g.idleT = 60;
      const yr = P.todo().find((r) => r.state === 'run');
      out.yardRow = yr ? { text: yr.text, at: !!yr.at } : null;
      Object.assign(g.stats, { moduum: n4.moduum, royals4: 0, parties: 0 });
      const two = P.finaleNeeds(n4);
      out.two = two.text;
      out.yardNeed = !two.at;
      g.idleT = 0;
      Object.assign(g.stats, { moduum: sv.m, royals4: sv.r, parties: sv.p });
      window.tunaDock.teleport(p0[0], p0[1]);
      D4.held = 0;
      out.freeRow = P.todo().find((r) => r.state === 'run')?.text;
      D4.held = held0;
      D4.t = 100;
      const st = g.stats;
      const s0 = { m: st.moduum, r: st.royals4, p: st.parties };
      st.moduum = 30;
      st.royals4 = 1;
      st.parties = 1;
      out.need = P.finaleNeeds(g.padById.get('kingparty').def.needs);
      g.ui.setGoal(out.need.text, g.unlocked.size, g.unlockTotal(), 'needs-kingparty');
      const goal = document.getElementById('goal-text');
      out.fits = goal.clientWidth > 0 && goal.scrollWidth <= goal.clientWidth;
      Object.assign(st, { moduum: s0.m, royals4: s0.r, parties: s0.p });
      Object.assign(P.partyTime, keep);
      // setOutlet: 자리가 있으면 그쪽이 먼저, 차면 창으로
      const box = { full: false };
      P.setOutlet('moduum', () => box);
      out.outlet = P.windowStack('moduum') === box;
      box.full = true;
      out.outletFull = P.windowStack('moduum') === P.M.stack || P.windowStack('moduum') === P.units.D.shop.stacks.moduum;
      P.setOutlet('moduum', null);
      out.kimbapTo = P.windowStack('kimbap') === P.units.A.shop.stacks.kimbap;
      return out;
    }).catch((e) => ({ err: e.message }));
    check('Z5: 4단계 음식 깃발: 김밥·모둠·구이·스테이크·초밥 칸에 깃발이 선다', ['gui', 'kimbap', 'moduum', 'steak', 'sushi'].every((k) => (misc.flags || '').split(',').includes(k)), JSON.stringify(misc));
    check('Z5: 할 일 줄: 말이대가 비면 "스테이크 → 말이대"(low), 파티 시계(run)', misc.todo && misc.todo.includes('steak:low:스테이크 → 말이대') && misc.todo.some((r) => /^moduum:run:파티 \d+:\d\d 뒤$/.test(r)), JSON.stringify(misc.todo));
    check('Z5: 할 일 줄은 막힌 것만: 장인 곁 일꾼이 말이대 스테이크·접시대 구이를 나르면 그 줄이 뜨지 않는다(일손이 없을 때만 "그릴 구이 → 접시대")', misc.todoCrew === 'moduum' && misc.todo.some((r) => r.startsWith('gui:low:')), JSON.stringify({ crew: misc.todoCrew, free: misc.todo }));
    const N4 = UNLOCKS.find((u) => u.id === 'kingparty').needs;
    check('Z5: 왕의 파티 조건은 남은 것만 한 줄, 화살표는 가장 덜 찬 조건으로',
      misc.need?.text === `모둠 30/${N4.moduum}·대성공 1/${N4.parties}·왕실 행차 1/${N4.royals}` && !!misc.need.at && misc.fits &&
      misc.two === `대성공 0/${N4.parties} · 왕실 행차 0/${N4.royals}` && misc.busyNeed === `왕의 파티 준비 · 대성공 0/${N4.parties}`, JSON.stringify(misc));
    check('Z5: 막힌 파티는 고래와 움직임을 기다리는 까닭을 보여 준다',
      misc.busyRow === '대왕 고래가 끝나면 파티' && misc.yardRow?.text === '움직이면 파티 타임' && !misc.yardRow.at && misc.yardNeed && /^파티 \d+:\d\d 뒤$/.test(misc.freeRow || ''),
      JSON.stringify({ busy: misc.busyRow, yard: misc.yardRow, free: misc.freeRow }));
    check('Z5: setOutlet(계약 C5): 받아 갈 곳에 자리가 있으면 접시대 모둠이 거기로, 차면 모둠 창으로. 김밥은 북 팔로', misc.outlet && misc.outletFull && misc.kimbapTo, JSON.stringify(misc));
    const sushi = await page.evaluate(({ stand, per }) => {
      const g = window.tunaDock.game;
      const P = g.mods.party;
      const { table: T, partyTime: W, rail } = P;
      const M = g.market;
      const h = M.worker3;
      const c = g.player.carry;
      const clear = (s) => s.clear((m) => g.pools.release(m));
      for (const s of [c, T.ins.gui, T.ins.sushi, M.sushi.in, h.carry]) clear(s);
      for (const it of rail.items.splice(0)) g.pools.release(it.m);
      W.state = 'warn';
      T.state = 'idle';
      const out = { gui: P.liveStep().text };
      T.ins.gui.refill(Array(T.ins.gui.capacity).fill(0), 'gui');
      const target = (s, at) => s?.at?.join() === at.join();
      out.pick = target(P.liveStep(), M.steakSource().stand);
      out.warn = P.eventStep()?.text;
      c.refill([0], 'steak');
      W.state = 'live';
      const needs = g.padById.get('kingparty').def.needs;
      out.wave = P.eventStep()?.text;
      out.drop = [P.eventStep(), P.todo()[0], P.finaleNeeds(needs)].every((s) => target(s, stand));
      rail.items.push(...Array.from({ length: per }, () => ({ m: g.pools.item('sushi', false) })));
      out.rail = P.liveStep().text;
      for (const it of rail.items.splice(0)) g.pools.release(it.m);
      h.sink = M.sushiSink(stand);
      h.carry.refill([0], 'steak');
      out.worker = P.liveStep().text;
      return out;
    }, { stand: MARKET.sushi.inStand, per: E.platter.sushi });
    check('Z5: 파티 초밥이 모자라면 스테이크 더미나 초밥 바로, 레일과 일꾼이 채우면 접시대로',
      sushi.gui === '접시대에 구이를 채워요' && sushi.pick && sushi.warn?.includes('초밥 바 재료 칸에 스테이크를') && sushi.wave?.includes('초밥 바 재료 칸에 스테이크를') && sushi.drop &&
      [sushi.rail, sushi.worker].every((s) => s === '접시대 발판에서 재료를 기다려요'), JSON.stringify(sushi));
    check('Z5: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    const baskets = await page.evaluate((ids) => {
      const g = window.tunaDock.game;
      for (const id of ids) if (!g.unlocked.has(id)) g.unlock(id, false);
      const P = g.mods.party;
      for (const [face, kind] of [['A', 'kimbap'], ['B', 'whalesteak']]) {
        const sh = P.units[face].shop;
        sh.stacks[kind].clear((m) => g.pools.release(m));
        for (const c of sh.queue) c.basket.clear((m) => g.pools.release(m));
        if (!sh.queue.length) sh.spawn();
        sh.stacks[kind].refill([0], kind);
      }
      const before = g.serialize();
      P.units.A.shop.queue[0].basket.refill([1, 0], 'kimbap');
      P.units.B.shop.queue[0].basket.refill([1], 'whalesteak');
      const after = g.serialize();
      P.units.A.shop.queue[0].basket.refill([1], 'steak');
      const base = g.serialize().tables[0];
      return { before: { tables: before.tables, heaps: before.heaps, backlog: before.backlog, money: before.money }, after, base };
    }, [...STAGE_IDS[4], 'nationgate']);
    await ctx.close();
    const { before, after, base } = baskets;
    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(after)} } } };`);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    const back = await b.page.evaluate(() => {
      const g = window.tunaDock.game;
      const { A, B } = g.mods.party.units;
      const d = g.serialize();
      return { A: A.shop.stacks.kimbap.goldFlags(), B: B.shop.stacks.whalesteak.goldFlags(), money: d.money, savedA: d.mods.party.A.kimbap, savedB: d.mods.party.Bw };
    });
    check('Z5: 계산 전 김밥·고래 스테이크는 황금 그대로 각 창에 한 번만 돌아온다',
      ['tables', 'heaps', 'backlog'].every((k) => JSON.stringify(after[k]) === JSON.stringify(before[k])) &&
      back.A.join() === '0,1,0' && back.B.join() === '0,1' && back.savedA.join() === back.A.join() && back.savedB.join() === back.B.join() &&
      back.money === Math.floor(before.money), JSON.stringify(back));
    check('Z5: 꼬치로 바뀐 판매대도 계산 전 스테이크는 기존 판매대 몫으로 저장한다',
      base.join() === [...before.tables[0], 1].join(), JSON.stringify(base));
    await b.ctx.close();
  }

  // ───── 3. 새 상태마다 저장 → 불러오기(돈이 생기지 않는다), 파도 중 저장은 놓친 것으로 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(`window.__ids = ${JSON.stringify(ids4)}`);
    await page.evaluate(JUMP4);
    await page.evaluate(BUY, ['platmaster', false]);
    const saved = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const P = g.mods.party;
      const put = (st, kind, n, gold = 0) => {
        for (let i = 0; i < n; i++) {
          const m = g.pools.item(kind, i < gold);
          g.scene.add(m);
          st.add(m, { instant: true });
        }
      };
      P.roller.master = false;
      P.table.master = false;
      for (const h of P.faceHands || []) h.update = () => {};
      put(P.roller.ins.steak, 'steak', 5, 1);
      put(P.roller.out, 'kimbap', 3);
      put(P.table.ins.gui, 'gui', 2);
      put(P.table.ins.sushi, 'sushi', 3);
      put(P.table.out, 'moduum', 2, 1);
      while (P.M.stack.count) g.pools.release(P.M.stack.take());
      put(P.M.stack, 'moduum', 4);
      put(P.units.A.shop.stacks.kimbap, 'kimbap', 6);
      const Dm = P.units.D.shop.stacks.moduum;
      while (Dm.count) g.pools.release(Dm.take());
      put(Dm, 'moduum', 3);
      P.M.cash.addBill(23456, P.M.cash.group.position, 0, true);
      P.boat.hold = 7;
      // 파도 중에 저장
      P.partyTime.state = 'live';
      P.partyTime.tLeft = 20;
      P.partyTime.need = 16;
      P.partyTime.missRun = 1;
      g.stats.moduum = 33;
      g.stats.kimbap = 44;
      g.stats.parties = 1;
      g.stats.partiesMissed = 2;
      const d = g.serialize();
      return {
        d,
        want: {
          rin: P.roller.ins.steak.count, rgold: P.roller.ins.steak.goldFlags().filter(Boolean).length, rout: P.roller.out.count,
          tg: P.table.ins.gui.count, ts: P.table.ins.sushi.count, tout: P.table.out.count,
          M: P.M.stack.count, cash: P.M.cash.total, Ak: P.units.A.shop.stacks.kimbap.count, D: Dm.count + P.units.D.shop.queue.reduce((n, c) => n + c.basket.countOf('moduum'), 0),
          hold: 7, missed: 2, money: g.money,
        },
      };
    });
    await ctx.close();
    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(saved.d)} } } };`);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const back = await b.page.evaluate(() => {
      const g = window.tunaDock.game;
      const P = g.mods.party;
      if (!P) return { mod: false };
      const r = (x) => Math.round(x * 100) / 100;
      return {
        mod: true,
        phase: P.phase,
        A: [r(P.units.A.root.position.x), r(P.units.A.root.position.z)],
        yard: g.walkable(7, 5, 0.38),
        rin: P.roller.ins.steak.count, rgold: P.roller.ins.steak.goldFlags().filter(Boolean).length, rout: P.roller.out.count,
        tg: P.table.ins.gui.count, ts: P.table.ins.sushi.count, tout: P.table.out.count,
        M: P.M.stack.count, cash: P.M.cash.total, Ak: P.units.A.shop.stacks.kimbap.count, D: P.units.D.shop.stacks.moduum.count + P.units.D.shop.queue.reduce((n, c) => n + c.basket.countOf('moduum'), 0),
        dKinds: P.units.D.shop.kinds.join(), hold: P.boat.hold,
        wave: P.partyTime.state, missRun: P.partyTime.missRun, missed: g.stats.partiesMissed, moduum: g.stats.moduum, kimbap: g.stats.kimbap, parties: g.stats.parties,
        money: g.money, dinerCash: g.tables[1].cash.total, sled: [...g.orders.stand], windows: P.totalWindows(), net: !!P.net,
        heap: Math.max(...g.lines.map((l) => l.laser.heap.capacity)),
      };
    });
    const w = saved.want;
    check(`Z6: 불러온 판: ㄷ 가판·파티 마당·썰매 문·창 6·그물이 그대로 서고 남 팔은 모둠 창, 더미 상한 ${E.heapCap}`, back.mod && back.phase === 'fold' && back.A[1] === 0 && back.yard && back.sled.join() === PARTY.sled.fold.stand.join() && back.windows === 6 && back.net && back.dKinds === 'moduum' && back.heap === E.heapCap, JSON.stringify(back));
    check('Z6: 말이대·접시대(넣는 칸·꺼내는 칸, 황금 그대로)·북 팔 김밥·모둠 창 둘·돈다발·배 창고가 저장한 그대로', back.rin === w.rin && back.rgold === w.rgold && back.rout === w.rout && back.tg === w.tg && back.ts === w.ts && back.tout === w.tout && back.M === w.M && back.cash === w.cash && back.Ak === w.Ak && back.D === w.D && back.hold === w.hold, JSON.stringify({ back, w }));
    check('Z6: 파도 중 저장은 다시 열면 놓친 것으로 세고(내리 놓친 수 +1) 쉬는 시계로, 통계(모둠·김밥·대성공) 그대로, 돈이 생기지 않는다', back.wave === 'off' && back.missRun === 2 && back.missed === w.missed + 1 && back.moduum === 33 && back.kimbap === 44 && back.parties === 1 && back.money <= w.money, JSON.stringify({ back, w }));
    check('Z6: 콘솔 에러 없음', errors.length === 0 && b.errors.length === 0, [...errors, ...b.errors].slice(0, 3).join(' | '));
    await b.ctx.close();

    // 옛 저장(쉬는 해금 9개를 산 판): 값만큼 한 번 돌려받고(ECON.retired), 냉동 창고 재고는 1번 더미로(상한까지), 옛 꼬치·구이·덮밥은 제자리로 가거나 제값에 팔린다
    const oldSave = JSON.parse(JSON.stringify(saved.d));
    const retiredIds = ['partystand', 'partydiner', 'partysushi', 'freezer', 'partysled', 'facehands', 'feastkitchen', 'window7', 'netC'];
    const R0 = oldSave;
    R0.unlocked = [...new Set([...(R0.unlocked || []), ...retiredIds])];
    const pm = R0.mods && R0.mods.party;
    // 1번 더미를 비우고 냉동 창고 20장(황금 2)만: 창고 재고가 더미로 옮겨 오는지 개수로 본다
    R0.heaps[0] = [];
    R0.backlog[0] = [];
    if (pm) {
      pm.store = { stock: 18, gold: 2, tray: [0, 0] };
      // 옛 북 팔 초밥 칸(접시대 초밥 칸으로)
      pm.A = { ...(pm.A || {}), sushi: [1, 0, 0] };
    }
    // 옛 솥 선반·식당 창구의 덮밥(문 뒤에는 바탕값으로 팔린다), 쉬는 덮밥 강화에 넣다 만 돈(돌려받는다)
    if (R0.kitchen) {
      R0.kitchen.potOut = [0, 0];
      R0.kitchen.counterJeon = [1, 0, 0];
    }
    if (R0.mastery && R0.mastery.don) R0.mastery.don.paid = 3000;
    const oldJeon = 4 * ECON.jeon.price + ECON.jeon.price * ECON.jeon.goldMult;
    const oldDon = R0.mastery && R0.mastery.don ? 3000 : 0;
    const c = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(oldSave)} } } };`);
    await c.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const old = await c.page.evaluate((ids) => {
      const g = window.tunaDock.game;
      const P = g.mods.party;
      const heap = g.lines[0].laser.heap;
      return {
        mod: !!P,
        money: g.money,
        dinerCash: g.tables[1].cash.total,
        left: ids.filter((id) => g.unlocked.has(id)),
        heap: heap.count,
        heapGold: heap.goldFlags().filter(Boolean).length,
        backlog: g.lines[0].backlog.length,
        ts: P ? P.table.ins.sushi.count : -1,
        jeon: g.kitchen ? g.kitchen.counter.stacks.jeon.count + g.kitchen.pot.out.count : -1,
        donPaid: g.mastery.pads.find((p) => p.track.id === 'don').paid,
        cap: heap.capacity,
        aKinds: P ? P.units.A.shop.kinds.join() : null,
        again: JSON.stringify(g.serialize()).includes('"partysled"'),
      };
    }, retiredIds);
    let refund = 0;
    for (const id of retiredIds) refund += ECON.retired[id] || 0;
    check(`Z6 옛 저장: 쉬는 해금 9개는 값(${refund})만큼 돌려받고 판에서 빠진다(다시 저장해도 없다). 옛 덮밥 5그릇은 바탕값($${oldJeon}), 쉬는 덮밥 강화에 넣다 만 돈($${oldDon})도 돌려받는다`, old.mod && old.left.length === 0 && Math.abs(old.money - (back.money + refund + oldDon)) <= 1 && old.dinerCash === back.dinerCash + oldJeon && old.jeon === 0 && old.donPaid === 0 && !old.again, JSON.stringify({ old, want: [back.money + refund + oldDon, back.dinerCash + oldJeon] }));
    check(`Z6 옛 저장: 냉동 창고 재고 20장(황금 2)은 비운 1번 더미로 그대로 옮겨 오고(상한 ${E.heapCap}), 옛 북 팔 초밥 3은 접시대 초밥 칸으로, 북 팔은 김밥만`, old.cap === E.heapCap && old.heap === 20 && old.heapGold === 2 && old.backlog === 0 && old.ts === Math.min(PARTY_SUSHI_CAP, w.ts + 3) && old.aKinds === 'kimbap', JSON.stringify(old));
    check('Z6 옛 저장: 콘솔 에러 없음', c.errors.length === 0, c.errors.slice(0, 3).join(' | '));
    await c.ctx.close();
  }

  // ───── 4. 등급·강화 겉모양·끝 꾸밈(25·50·75%)·왕의 파티 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(`window.__ids = ${JSON.stringify(ids4)}`);
    await page.evaluate(JUMP4);
    await page.evaluate(BUY, ['platmaster', true]);
    const fin = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const P = g.mods.party;
      const out = {};
      out.kitchen = { twin: !!g.kitchen.grill.twin };
      // 모둠 강화 Lv.2 · Lv.4: 그림과 간판이 바뀐다
      const mp = g.mastery.byId.moduum;
      const geo0 = g.pools.layers.moduum.mesh.geometry;
      mp.setLevel(2);
      g.mastery.apply('moduum');
      const geo2 = g.pools.layers.moduum.mesh.geometry;
      mp.setLevel(4);
      g.mastery.apply('moduum');
      out.look = { changed: geo0 !== geo2, sign: P.signs.M ? P.signs.M.text : null };
      // 끝 패드 25·50·75%: 등롱 줄 → 왕관 깃발 → 꽃가루 아치
      const fp = g.padById.get('kingparty');
      g.finaleStep('kingparty', 1, false);
      const k1 = P.deco ? P.deco.k : 0;
      g.finaleStep('kingparty', 3, false);
      out.deco = { k1, k3: P.deco ? P.deco.k : 0, pad: !!fp };
      // 왕의 파티: 조건을 채우고 연다
      g.stats.moduum = 200;
      g.stats.parties = 5;
      g.unlock('kingparty', true);
      g.simulate(1);
      out.done = { stage: g.stageDone(4), deco: P.deco.k };
      // 6단계와의 고리: 모둠·김밥 값을 종류 이름으로 묻는다(연회 코스 값), 모둠 꺼내는 칸은 kind 'moduum'인 집는 곳이다,
      // 6단계 문을 사면 동쪽 줄(옛 B·모둠 창)이 연회 상 자리를 비운다(새 손님 없음·서 있던 손님은 돌아간다·귀빈석을 걷는다·파티 타임은 쉰다)
      out.hook = { moduum: P.dishPrice('moduum'), kimbap: P.dishPrice('kimbap'), src: g.sources.some((s) => s.kind === 'moduum' && s.stack === P.table.out) };
      g.simulate(5);
      // 5단계와의 고리: 참치 나라 문 뒤 동쪽 막대 옛 B 창이 고래 스테이크를 받고(고래 수레 whaleSink) 판다
      g.unlock('nationgate', false);
      g.simulate(1);
      const ws = P.whaleSink();
      out.whale = { sink: !!ws && ws.canAccept('whalesteak'), accepts: P.units.B.shop.accepts('whalesteak'), kinds: P.units.B.shop.kinds.join() };
      // 손으로 집어 갈 몫(handKeep): 5단계 손님 배가 모둠 4를 바라면 접시대 꺼내는 칸이 그만큼 남기고 모둠 창으로 미끄러뜨린다(하나만 바라도 2)
      const N = g.mods.nation;
      const fleet0 = N.fleet;
      const T4 = P.table;
      T4.master = false;
      while (T4.out.count) g.pools.release(T4.out.take());
      N.fleet = { left: (k) => (k === 'moduum' ? 4 : 0), owed: (k) => (k === 'moduum' ? 4 : 0) };
      for (let i = 0; i < 6; i++) {
        const m = g.pools.take('moduum', false);
        g.scene.add(m);
        T4.out.add(m, { instant: true });
      }
      g.simulate(4);
      const left = g.orders && g.orders.left ? g.orders.left('moduum') : 0;
      out.keep = { moduum: P.handKeep('moduum'), out: T4.out.count, left };
      N.fleet = { left: (k) => (k === 'moduum' ? 1 : 0), owed: (k) => (k === 'moduum' ? 1 : 0) };
      out.keep.one = P.handKeep('moduum');
      N.fleet = null;
      out.keep.none = P.handKeep('moduum') === Math.max(left > 0 ? 2 : 0, left);
      N.fleet = fleet0;
      // 6단계 문: 닫히는 동쪽 창(모둠 창 M · 옛 B 고래 스테이크)에 남은 요리는 연회 차림대 쟁반으로 간다(잃지 않는다)
      const Bw = P.units.B.shop.stacks.whalesteak;
      const fill = (st, kind, n) => {
        while (st.count) g.pools.release(st.take());
        for (let i = 0; i < n; i++) {
          const m = g.pools.item(kind, i === 0);
          g.scene.add(m);
          st.add(m, { instant: true });
        }
      };
      fill(P.M.stack, 'moduum', 5);
      fill(Bw, 'whalesteak', 3);
      g.unlock('festgate', false);
      const ST = g.mods.fest && g.mods.fest.station;
      out.drain = { M: P.M.stack.count, B: Bw.count, moduum: ST ? ST.trays.moduum.count : -1, whale: ST ? ST.trays.whalesteak.count : -1, gold: ST ? ST.trays.moduum.goldFlags().filter(Boolean).length : -1 };
      // 받아 갈 곳(setOutlet)이 있는 모둠은 손님 배가 바라도 꺼내는 칸에 남기지 않는다(다 차림대로)
      N.fleet = { left: (k) => (k === 'moduum' ? 4 : 0), owed: (k) => (k === 'moduum' ? 4 : 0) };
      out.drain.keep = P.handKeep('moduum');
      N.fleet = fleet0;
      g.simulate(6);
      out.whale.after = !!ws && ws.canAccept('whalesteak');
      out.east = { open: P.eastOpen, B: P.units.B.shop.queue.length, M: P.M.shop.queue.length, vip: P.vip.root.visible, rest: !Number.isFinite(P.partyTime.t) };
      return out;
    });
    check('Z7: 모둠 접시대 뒤 그릴이 쌍화덕, 모둠 강화 단계마다 모둠 그림이 바뀌고 Lv.4부터 창 간판이 "뱃살 모둠"', fin.kitchen.twin && fin.look.changed && fin.look.sign === '뱃살 모둠', JSON.stringify(fin));
    check('Z7: 왕의 파티 끝 패드 25·50·75%마다 꾸밈이 한 칸씩(등롱 줄 → 왕관 깃발 → 꽃가루 아치), 열면 4단계 끝', fin.deco.k1 === 1 && fin.deco.k3 === 3 && fin.done.stage && fin.done.deco === 3, JSON.stringify(fin));
    check('Z7: 6단계 고리: dishPrice(종류 이름)가 모둠·김밥 값을 주고 모둠 꺼내는 칸이 kind moduum 집는 곳, 6단계 문에서 동쪽 줄이 비고 귀빈석을 걷고 파티 타임이 쉰다', fin.hook.moduum > fin.hook.kimbap && fin.hook.kimbap > 0 && fin.hook.src && fin.east.open === false && fin.east.B === 0 && fin.east.M === 0 && fin.east.vip === false && fin.east.rest === true, JSON.stringify(fin));
    check('Z7: 5단계 고리: 참치 나라 문 뒤 동쪽 막대 옛 B 창이 고래 스테이크를 받고 판다(whaleSink), 6단계 문 뒤에는 받지 않는다', fin.whale.sink && fin.whale.accepts && /whalesteak/.test(fin.whale.kinds) && fin.whale.after === false, JSON.stringify(fin.whale));
    check('Z7: 6단계 문에 닫히는 모둠 창·옛 B 창의 요리(모둠 5·고래 스테이크 3)는 연회 차림대 쟁반으로 옮겨 가고, 그 뒤 모둠은 꺼내는 칸에 남기지 않는다(handKeep 0)', fin.drain && fin.drain.M === 0 && fin.drain.B === 0 && fin.drain.moduum >= 5 && fin.drain.whale >= 3 && fin.drain.gold >= 1 && fin.drain.keep === 0, JSON.stringify(fin.drain));
    check('Z7: handKeep: 5단계 손님 배가 모둠 4를 바라면 모둠 접시대 꺼내는 칸이 4 넘게 남고(창으로 다 미끄러지지 않는다), 하나만 바라도 2, 바라는 곳이 없으면 썰매 몫뿐', fin.keep && fin.keep.moduum >= 4 && fin.keep.out >= 4 && fin.keep.one >= 2 && fin.keep.none, JSON.stringify(fin.keep));
    const closed = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const P = g.mods.party;
      const c = g.player.carry;
      const test = (zone, kind) => {
        c.clear((m) => g.pools.release(m));
        c.add(g.pools.take(kind, false), { instant: true });
        T.teleport((zone.x0 + zone.x1) / 2, (zone.z0 + zone.z1) / 2);
        const texts = [];
        const bubble = g.ui.bubble;
        g.ui.bubble = (key, at, msg) => texts.push(msg);
        P.updateDrops(1);
        for (let i = 0; i < 8; i++) g.interact(0.1);
        g.ui.bubble = bubble;
        return { held: c.countOf(kind), refused: texts.includes('이 창은 닫혔어요') };
      };
      const B = P.units.B.shop;
      return {
        steak: test(B.zone, 'steak'),
        other: test(B.zone, 'kimbap'),
        moduum: test(P.M.zone, 'moduum'),
        worker: g.tableSink(1).canAccept(),
      };
    });
    check('Z4: 닫힌 B·M 창은 자기 종류와 다른 창 물건을 모두 거절하고 까닭을 알린다. 일꾼도 닫힌 B에 놓지 않는다', [closed.steak, closed.other, closed.moduum].every((r) => r.held === 1 && r.refused) && !closed.worker, JSON.stringify(closed));
    check('Z7: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // ───── 8. 문에서 쉬는 옛 장사 정리: 솥(Pot.retire)·든 덮밥·옛 꼬치·강화 낸 돈. 문 뒤 더미 저장(상한 30 + 밀린 몫) ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(JUMP4);
    const ret = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const K = g.kitchen;
      const put = (st, kind, n, gold = 0) => {
        for (let i = 0; i < n; i++) {
          const m = g.pools.item(kind, i < gold);
          g.scene.add(m);
          st.add(m, { instant: true });
        }
      };
      const empty = (st) => {
        while (st.count) g.pools.release(st.take());
      };
      for (const st of [K.pot.in, K.pot.pan, K.pot.out, K.counter.stacks.jeon, K.grill.out, K.server.carry, K.bowl.carry, g.player.carry, g.lines[0].laser.heap, g.tables[0].shop.stack, g.tables[1].shop.stack]) empty(st);
      K.pot.state = 'idle';
      // 1번 더미 100장(상한 30으로 준다), 꼬치 24꼬치씩(황금 2) 두 판매대, 플레이어가 든 덮밥 6(황금 1), 솥으로 가던 덮밥 일꾼의 구이 4, 덮밥 강화에 낸 돈 5,000
      put(g.lines[0].laser.heap, 'steak', 100);
      put(g.tables[0].shop.stack, 'skewer', 24, 2);
      put(g.tables[1].shop.stack, 'skewer', 24, 2);
      put(g.player.carry, 'jeon', 6, 1);
      put(K.bowl.carry, 'gui', 4);
      const don = g.mastery.pads.find((p) => p.track.id === 'don');
      don.paid = 5000;
      const item = { userData: { kind: 'otoro', gold: false } };
      const bar = g.kingdom.bar;
      const early = bar.shop.priceOf(item);
      const money0 = g.money;
      const islandBalance = bar.cash.total;
      const diner = g.tables[1].cash;
      const diner0 = diner.total;
      const stageCash = g.market.stage.cash;
      stageCash.held = 4321;
      stageCash.heldAway = 180;
      const notices = [];
      const toast = g.ui.toast.bind(g.ui);
      g.ui.toast = (...args) => (notices.push(args[0]), toast(...args));
      g.unlock('partygate', true);
      const toastFit = [];
      const notify = g.notifyOnce;
      g.notifyOnce = (key, title, sub) => {
        g.ui.showToast(title, sub, '');
        const el = g.ui.el.toast;
        const head = el.querySelector('b');
        const lh = parseFloat(getComputedStyle(head).lineHeight);
        toastFit.push([el.offsetWidth, el.scrollWidth, Math.round(head.offsetHeight / lh)]);
      };
      for (const door of ['partygate', 'nationgate', 'festgate']) g.mastery.announceRetirement(door);
      g.notifyOnce = notify;
      const out = {
        notices,
        toastFit,
        retired: ['gui', 'don', 'sushi', 'otoro'].map((id) => g.mastery.pads.find((p) => p.track.id === id).visible),
        islandBalance,
        steakOverflow: g.mods.party.overflowCash.total,
        overflowManual: !g.mods.party.overflowCash.auto,
        heap: g.lines[0].laser.heap.count,
        fade: [early, bar.shop.priceOf(item), g.dishPrice(item)],
        money: g.money - money0,
        dinerMoney: diner.total - diner0,
        vault: [g.tables[0].cash, diner, g.market.sushi.cash, g.harbor.cash, bar.cash].every((p) => p.auto),
        carryJeon: g.player.carry.countOf('jeon'),
        bowlGui: K.bowl.carry.countOf('gui'),
        grillOut: K.grill.out.count,
        sink: K.pot.sink.canAccept('gui') || K.pot.back.canAccept('jeon'),
        don: { paid: don.paid, visible: don.visible, level: don.level },
      };
      put(g.player.carry, 'jeon', 2);
      out.spotJeon = g.handsSpot('jeon');
      empty(g.player.carry);
      // 문 뒤 더미: 옛 더미 60장 + 밀린 30장 → 저장이 30 / 60으로 나눠 적는다
      const l = g.lines[0];
      empty(l.laser.heap);
      put(l.laser.heap, 'steak', 60);
      l.backlog.length = 0;
      for (let i = 0; i < 30; i++) l.backlog.push(i < 3 ? 1 : 0);
      const d = g.serialize();
      out.save = [d.heaps[0].length, d.backlog[0].length];
      // 옛 저장처럼 더미 칸에 100장을 적은 2번 라인
      d.heaps[1] = Array(100).fill(0);
      d.backlog[1] = [];
      d.kingdom.bar.cash = [123456];
      d.market.stageCash = [12345];
      d.unlocked.push('guilane');
      d.mastery.kimbap.lv = 8;
      delete d.idle;
      return { out, d };
    });
    const r = ret.out;
    const skewers = 2 * (22 * ECON.skewer.price + 2 * ECON.skewer.price * ECON.skewer.goldMult);
    const jeon = 5 * ECON.jeon.price + ECON.jeon.price * ECON.jeon.goldMult;
    check(`Z8: 문에서 자리가 없는 옛 꼬치는 바탕값으로 팔리고(꼬치 $${skewers}) 든 덮밥 6그릇도 바탕값($${jeon}), 덮밥 강화에 낸 $5,000은 돌려받는다(단계는 남는다)`, r.heap === E.heapCap && r.money === 5000 + r.islandBalance && r.dinerMoney === skewers + jeon && r.carryJeon === 0 && r.don.paid === 0 && !r.don.visible && r.don.level > 0, JSON.stringify(r));
    check('Z8: 쉬는 솥은 일꾼도 더 넣지 못하고, 솥으로 가던 덮밥 일꾼의 구이는 그릴 꺼내는 칸으로, 문 뒤 덮밥을 들어도 창구를 가리키지 않는다', r.sink === false && r.bowlGui === 0 && r.grillOut === 4 && r.spotJeon === null, JSON.stringify(r));
    check(`Z8: 문 뒤 저장은 더미를 지금 상한(${E.heapCap})까지 적고 나머지는 밀린 몫으로(30 + 60)`, r.save[0] === E.heapCap && r.save[1] === 90 - E.heapCap, JSON.stringify(r.save));
    check('Z8: 예전 왕실 금고는 파티에서도 자동이며 새 스테이크 초과 몫은 돈다발이다', r.vault && r.overflowManual && r.steakOverflow === (100 - E.heapCap) * Math.round(ECON.steakPrice * E.heapOverflow), JSON.stringify(r));
    check('Z8: 파티 문에서 덮밥 솥과 쉬는 강화를 알리고 대뱃살 강화는 남긴다',
      r.retired.join() === 'false,false,false,true' && r.notices.some((n) => n === '덮밥 솥과 구이·덮밥·초밥 강화는 이제 쉬어요'), JSON.stringify(r.notices));
    check('Z8: 쉬는 시설 안내 세 줄 모두 320px 화면에서 가로로 넘치지 않고 두 줄 안에 든다',
      r.toastFit.length === 3 && r.toastFit.every(([w, scroll, lines]) => w > 0 && w <= 320 && scroll <= w && lines <= 2), JSON.stringify(r.toastFit));
    check('Z8: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
    check('Z8: 대뱃살 바는 파티 문을 열어도 제값이다', r.fade[0] === r.fade[2] && r.fade[1] === r.fade[2], JSON.stringify(r.fade));
    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(ret.d)} } } };`);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const back = await b.page.evaluate(() => {
      const g = window.tunaDock.game;
      return g.lines.slice(0, 2).map((l) => ({ heap: l.laser.heap.count, cap: l.laser.heap.capacity, backlog: l.backlog.length, gold: l.laser.heap.goldFlags().filter(Boolean).length + l.backlog.filter(Boolean).length }));
    });
    check(`Z8: 다시 열면 1번 더미 30 + 밀린 60이 그대로, 상한보다 많이 적힌 2번 더미(100)는 ${E.heapCap}만 두고 나머지는 밀린 몫으로(잃지 않는다)`, back[0].heap === E.heapCap && back[0].heap + back[0].backlog === 90 && back[0].gold === 3 && back[1].heap === E.heapCap && back[1].heap + back[1].backlog >= 100, JSON.stringify(back));
    const royal = await b.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const KD = g.kingdom;
      const oldFavor = [KD.favor, KD.favorDecor];
      const cash = KD.bar.cash;
      const saved = g.serialize();
      const kimbap = g.mastery.pads.find((p) => p.track.id === 'kimbap');
      const oldCash = [cash.auto, cash.manualFull, cash.total, g.money, saved.kingdom.bar.cash];
      const oldLane = [g.unlocked.has('guilane'), g.retired.refund, saved.unlocked.includes('guilane')];
      const capped = [kimbap.level, kimbap.visible];
      const wallet = g.money;
      cash.addBill(555, cash.group.position, 0, true);
      const autoSale = [g.money - wallet, cash.held, cash.total, cash.manualCap];
      g.unlock('platter', false);
      g.unlock('partytime', false);
      const P = g.mods.party;
      const W = P.partyTime;
      const R = KD.royal;
      const oldVault = [g.cashPiles().some((p) => p.auto), g.market.stage.cash.total, g.crowd.length];
      R.t = 0;
      R.update(0.1, 0);
      const waitingForFood = R.state === 'off';
      const prep = g.royalStep()?.text;
      P.roller.made = P.table.made = 1;
      R.t = 0;
      W.state = 'warn';
      R.update(0.1, 0);
      const blocked = R.state;
      W.state = 'off';
      R.t = 0;
      g.eventNow = null;
      g.eventEnd.key = null;
      R.update(0.1, 0);
      W.t = 0;
      W.update(0.1);
      const wait = g.mods.party.waitLine()?.text;
      const orders = { ...R.remaining };
      R.update(4, 0);
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      c.add(g.pools.item('moduum', true), { instant: true });
      T.teleport(-20, -1.6);
      R.update(0.26, 0);
      const away = R.got === 0 && c.countOf('moduum') === 1;
      T.teleport(...KD.serveSpot());
      R.update(0.26, 0);
      const open = KD.serialize().royal;
      R.tray.clear((m) => g.pools.release(m));
      R.got = 0;
      R.state = 'off';
      R.restore(open);
      const restored = R.got === 1 && R.tray.items[0]?.userData.gold === true;
      const prior = g.stats.royals;
      const before = cash.total;
      const base = R.menu.base;
      g.rate = () => base * 10;
      for (const [kind, n] of Object.entries(R.remaining)) {
        for (let i = 0; i < n; i++) {
          c.add(g.pools.item(kind, false), { instant: true });
          R.update(0.26, 0);
        }
      }
      const paid = cash.total;
      R.finish(true);
      return { oldCash, oldVault, oldFavor, oldLane, capped, autoSale, waitingForFood, prep, blocked, wait, orders, away, restored, before, pay: cash.total - before, base, state: R.state,
        counts: [g.stats.royals, prior, g.stats.royals4], favor: KD.favor, sets: KD.favorDecor?.userData.sets, once: cash.total === paid };
    });
    check('Z8: 옛 금고에 든 돈은 섬 돈다발에 한 번만 남고, 지갑에 넣지 않는다', JSON.stringify(royal.oldCash) === JSON.stringify([true, true, 123456, ret.d.money + 1500000, { pile: [123456], vault: 0 }]), JSON.stringify(royal.oldCash));
    check('Z8: 옛 무대 금고 잔액도 다시 열면 돈다발로 한 번만 복원되고 구경꾼은 20명', royal.oldVault.join() === 'true,12345,20', JSON.stringify(royal.oldVault));
    check('Z8: 파티와 왕실 행차가 서로 기다리고, 섬 발판에서만 납품해 4단계 행차와 상한 보상을 받는다',
      royal.waitingForFood && royal.prep === '왕실 행차 준비 · 모둠 0/6' && royal.blocked === 'off' && royal.wait === '왕실 행차가 끝나면 파티' && JSON.stringify(royal.orders) === JSON.stringify(ECON.kingdom.royalMenus[4].dishes) && royal.away && royal.restored && royal.state === 'leave' && royal.pay === 4 * royal.base && royal.counts[0] === royal.counts[1] && royal.counts[2] === 1, JSON.stringify(royal));
    check('Z8 총애: 옛 저장은 0에서 시작하고 완료한 행차당 한 번만 오르며 보상 상한을 지킨다',
      royal.oldFavor.join() === '0,' && royal.favor === 1 && royal.sets === 1 && royal.once && royal.pay === 4 * royal.base, JSON.stringify(royal));
    check('Z8: 없앤 구이 레인은 150만 달러만 돌려주고 저장에서 지운다', royal.oldLane.join() === 'false,1500000,false', JSON.stringify(royal.oldLane));
    check('Z8: Lv.6을 넘은 옛 강화는 유지하고 패드를 숨긴다', royal.capped.join() === '8,false', JSON.stringify(royal.capped));
    check('Z8: 옛 돈다발은 그대로 두고 새 금고 매출만 자동 수금한다', royal.autoSale.join() === '555,0,123456,300', JSON.stringify(royal.autoSale));
    const favorCap = ECON.kingdom.royalFavor.cap;
    const favor = await b.page.evaluate((cap) => {
      const g = window.tunaDock.game;
      const KD = g.kingdom;
      const R = KD.royal;
      const c = g.player.carry;
      const base = R.menu.base;
      const cash = KD.bar.cash;
      const toasts = [];
      const toast = g.ui.toast.bind(g.ui);
      g.ui.toast = (...args) => (toasts.push(args.slice(0, 2)), toast(...args));
      delete g.rate;
      g.rateT0 = g.stats.time - 20;
      g.revenueLog = [{ t: g.stats.time, v: base * 1.5 }];
      const rates = [g.rate(), g.rateReward(base, 1)];
      g.rate = () => base * 1.5;
      const next = () => {
        R.update(4, 0);
        g.eventNow = null;
        g.eventEnd.key = null;
        R.t = 0;
        R.update(0.1, 0);
        R.update(4, 0);
      };
      next();
      R.tLeft = 0;
      R.update(0.1, 0);
      const missed = KD.favor;
      const missSave = g.serialize().kingdom.royal;
      R.update(4, 0);
      const missGap = R.t;
      R.restore(missSave);
      const restoredGap = R.t;
      const sizes = [];
      const size = () => {
        let n = 0;
        KD.favorDecor.traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count * (o.isInstancedMesh ? o.count : 1); });
        return n;
      };
      sizes.push(size());
      const wins = [];
      const disposed = [0, 0];
      for (let i = 1; i <= cap; i++) {
        next();
        if (i === 4) {
          const root = KD.favorDecor;
          const owned = new Set(root.userData.ownedMaterials);
          root.traverse((o) => {
            if (o.isMesh) o.material.addEventListener('dispose', () => disposed[owned.has(o.material) ? 0 : 1]++);
          });
        }
        const before = cash.total;
        const hint = R.padHtml();
        for (const [kind, n] of Object.entries(R.remaining)) {
          for (let j = 0; j < n; j++) {
            c.add(g.pools.item(kind, false), { instant: true });
            R.update(0.26, 0);
          }
        }
        wins.push([KD.favor, KD.favorDecor.userData.sets, cash.total - before, hint.includes(`총애 Lv.${i}`)]);
        sizes.push(size());
      }
      const winGap = R.gap();
      g.rate = () => base * 10;
      const cappedFavor = g.rateReward(base, 1, 1.3);
      const save = g.serialize();
      const tray = Object.entries(R.menu.dishes).flatMap(([kind, n]) => Array.from({ length: n }, () => [kind, 0]));
      tray.at(-1)[1] = 1;
      save.kingdom.royal.open = { stage: 4, perDish: R.menu.dishes.moduum, state: 'wait', left: 60, k: 1, tray };
      save.carry = Array(c.capacity).fill(0);
      save.carryKinds = [['steak', c.capacity]];
      return { save, missed, missGap, restoredGap, winGap, rates, wins, sizes, toasts, cappedFavor, disposed };
    }, favorCap);
    const step = ECON.kingdom.royalFavor.payStep;
    const { everyLate, everyParty } = ECON.kingdom.royal;
    check('Z8 행차: 성공과 놓침의 간격, 놓친 직후 저장한 간격을 지킨다',
      favor.winGap.join() === everyParty.join() && favor.missGap >= everyLate[0] && favor.missGap <= everyLate[1] && favor.restoredGap === everyLate[1],
      JSON.stringify([favor.winGap, favor.missGap, favor.restoredGap]));
    check('Z8 보상: 접속 20초에 표시 매출은 환산하지만 보상은 지난 분의 실제 매출만 읽는다',
      favor.rates.join() === [royal.base * 4.5, royal.base * 1.5].join(), JSON.stringify(favor.rates));
    check('Z8 총애: 완료 직전 레벨을 보상에 쓰고, 완료마다 장식 하나가 생겨 Lv.8에서 멈춘다',
      favor.missed === 1 && favor.wins.every(([lv, sets, paid, hint], i) => {
        const expected = Math.min(favorCap, i + 2);
        return lv === expected && sets === expected && hint && paid === Math.round(royal.base * 1.5 * (1 + step * Math.min(favorCap, i + 1)))
          && (i + 1 < favorCap ? favor.sizes[i + 1] > favor.sizes[i] : favor.sizes[i + 1] === favor.sizes[i]);
      }) && favor.toasts.filter(([title, sub]) => title.startsWith('왕실 총애') && sub.startsWith('섬이 더 화려해졌어요')).length === favorCap - 1,
      JSON.stringify({ missed: favor.missed, wins: favor.wins, sizes: favor.sizes }));
    check('Z8 총애: 상한 뒤 총애를 곱하고 장식을 다시 지을 때 전용 재질 셋만 해제한다',
      favor.cappedFavor === Math.round(royal.base * ECON.rewardCap * 1.3) && favor.disposed.join() === '3,0', JSON.stringify([favor.cappedFavor, favor.disposed]));
    check('Z8 불러오기: 콘솔 에러 없음', b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
    await b.ctx.close();
    const f = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(favor.save)} } } };`);
    await f.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const savedFavor = await f.page.evaluate(() => {
      const g = window.tunaDock.game;
      const KD = g.kingdom;
      const D = KD.favorDecor;
      let meshes = 0;
      let shadows = 0;
      let size = 0;
      D.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        shadows += Number(o.castShadow || o.receiveShadow);
        size += o.geometry.attributes.position.count * (o.isInstancedMesh ? o.count : 1);
      });
      const c = g.player.carry;
      const saved = g.serialize();
      const returned = [KD.royal.got, KD.royal.owed('kimbap'), saved.kingdom.royal.open.tray.length,
        c.count - c.capacity, c.countOf('kimbap'), +c.items.at(-1).userData.gold];
      c.clear((m) => g.pools.release(m));
      g.restoreCarry(saved);
      returned.push(c.count - c.capacity, c.countOf('kimbap'), +c.items.at(-1).userData.gold);
      return { lv: KD.favor, sets: D.userData.sets, meshes, shadows, size, scale: D.scale.x, returned, refundedAgain: !!g.retired };
    });
    check('Z8 총애: 다시 열면 같은 장식이 바로 서고 최대 메시 다섯과 그림자 없음',
      savedFavor.lv === favorCap && savedFavor.sets === favorCap && savedFavor.size === favor.sizes.at(-1) && savedFavor.meshes <= 5 &&
        savedFavor.shadows === 0 && savedFavor.scale === 1 && f.errors.length === 0, JSON.stringify(savedFavor));
    check('Z8 행차: 마지막 접시를 가득 찬 품에 한 번 돌려주고 재저장해도 잃지 않는다',
      savedFavor.returned.join() === '11,1,11,1,1,1,1,1,1', JSON.stringify(savedFavor.returned));
    check('Z8: 구이 레인 값을 돌려받은 저장은 다시 환불하지 않는다', !savedFavor.refundedAgain);
    await f.ctx.close();
  }
  void STAGES;


}
