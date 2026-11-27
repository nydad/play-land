// 시장 조 일판: 일꾼 3호·포장 일꾼이 여러 일을 고르고(market.js wireCrew, helpers.js 일판),
// 시장 조 승진(promo2)이 둘을 반장으로 만든다(품 ×1.5·별 모자·먼 더미·부두 깔판). 잰 값: 쉰 몫(일 없이 서 있거나 빈 더미·막힌 받는 곳에서
// 기다린 시간의 몫, market.js crewIdle)과 고른 일의 차례(crewStats). 같은 씨앗이면 같은 일을 같은 차례로 고른다
export const title = 'J. 시장 조 일판·부두 깔판';

// 씨앗 난수(그리기 틀은 첫 프레임만): 같은 씨앗·같은 빌드면 같은 판
const seedScript = (seed) =>
  `(() => { let a = ${seed} >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (fn) => (n++ === 0 ? raf(fn) : 0); try { localStorage.setItem('tuna-dock-muted', '1'); } catch {} })();`;
const SEED = 7;

// 페이지 안 손잡이(window.J0)
const INSTALL = () => {
  const T = window.tunaDock;
  const g = T.game;
  const J0 = {
    // 2단계 판: 박람회 앞 해금을 다 사고(박람회는 빼고) 사람은 어느 칸에도 안 걸리는 자리에. 화면 프레임은 멈추고 simulate로만 흐른다
    world2() {
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      g.tutorialDone();
      T.freeze(true);
      const ids = g.pads.map((p) => p.def.id);
      for (const id of ids.slice(0, ids.indexOf('expo'))) if (!g.unlocked.has(id)) g.unlock(id, false);
      g.money = 0;
      // 일꾼만 도는 판(아무도 돈다발을 줍지 않는다): 돈 자리가 차서 계산대·배가 멈추지 않게(자리 비움의 시험용 스위치)
      g.alwaysPresent = true;
      J0.away();
    },
    away() {
      T.teleport(0.4, -0.2);
    },
    // 큰 사건(대왕 참치·금빛 물결)을 멈춘다: 대왕 참치가 1번 더미에 24장을 쏟으면 일꾼이 고르는 일이 흔들린다
    calm() {
      if (g.giant) {
        g.giant.state = 'off';
        g.giant.t = 1e9;
      }
      if (g.tide && g.tide.state === 'off') g.tide.t = 1e9;
    },
    // 일꾼 일 목록을 제 일(primary)만 남긴다: 한 줄 일꾼(1:1 배선)을 흉내 내 일판과 견준다
    solo() {
      const M = g.market;
      for (const h of [M.worker3, g.harbor.packhand]) g.helperJobs(h, h.planner.jobs.filter((j) => j.primary), { rest: h.rest });
    },
    // 일판을 다시 짠다(설비 모양을 잊혀서)
    rewire() {
      g.market.crewSig = '';
      g.market.wireCrew();
    },
    jobs: (h) => h.planner.jobs.map((j) => `${j.id}${j.primary ? '*' : ''}`).join(','),
    // 판의 지문(같은 씨앗 두 판을 견준다): 두 일꾼이 고른 일 차례·쉰 초·자리, 더미·쟁반 수
    trace() {
      const M = g.market;
      const H = g.harbor;
      const st = M.crewStats();
      const pos = (h) => [h.root.position.x.toFixed(3), h.root.position.z.toFixed(3), h.state];
      return {
        log: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.log])),
        idle: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v.idle.toFixed(4)])),
        pos: [pos(M.worker3), pos(H.packhand)],
        heaps: g.lines.map((l) => l.source.stack.count),
        trays: [M.sushi.in.count, H.packer.in.count, H.packer.out.count],
      };
    },
    put(stack, kind, golds) {
      for (const v of golds) {
        const m = g.pools.item(kind, !!v);
        g.scene.add(m);
        stack.add(m, { instant: true });
      }
    },
    drop(stack) {
      stack.clear((m) => g.pools.release(m));
    },
    flags: (st) => st.items.map((m) => (m.userData.gold ? 1 : 0)),
    // 배를 멀리 보낸다(다음 배는 아주 나중)
    shipAway() {
      const S = g.harbor.ship;
      J0.drop(S.bed);
      S.state = 'off';
      S.t = 1e9;
      S.root.visible = false;
    },
    // 배를 대 둔다(살 상자 want개, 남은 시간 tLeft초)
    moor(want, tLeft) {
      const S = g.harbor.ship;
      J0.drop(S.bed);
      S.state = 'moored';
      S.want = want;
      S.tLeft = tLeft;
      S.root.visible = true;
      S.place(26.0, -13.75, -1, 0, 0);
    },
    // sec초를 every프레임(1/30초)씩 흘리며 매번 fn()을 부른다(simulate는 1/30초 단위로 반올림한다: 0.05초는 두 프레임이다)
    run(sec, fn, every = 3) {
      const n = Math.round((sec * 30) / every);
      for (let i = 0; i < n; i++) {
        g.simulate(every / 30);
        if (fn) fn();
      }
    },
    // 일꾼이 막힌 자리(장애물·바닥 밖)에 서 있었던 횟수(반지름 r로 본다)
    blocked(h, r = 0.12) {
      const p = h.root.position;
      return g.walkable(p.x, p.z, r) ? 0 : 1;
    },
    // 지금 판에 있는 상자 수(선반·깔판·배 짐칸·포장 일꾼 품·크레인 갈고리·사람 품)
    crates() {
      const H = g.harbor;
      const c = g.player.carry;
      const ph = H.packhand;
      return (
        H.packer.out.count +
        (H.pallet ? H.pallet.stack.count : 0) +
        (H.ship ? H.ship.bed.count : 0) +
        (ph && ph.carry.kind === 'crate' ? ph.carry.count : 0) +
        (H.crane ? H.crane.hold.count : 0) +
        (c.count && c.kind === 'crate' ? c.count : 0)
      );
    },
  };
  window.J0 = J0;
};

export default async function ({ open, check }) {
  const seeded = (seed = SEED) => open('?nosave&nofx&fixed', seedScript(seed));
  const ready = (page) => page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
  const quiet = (errors) => errors.filter((e) => !/ERR_FILE_NOT_FOUND|favicon/.test(e));

  // ───── J1·J2: 같은 씨앗의 2단계 판 둘(제 일만 대 일판)으로 쉰 몫을 견준다. 셋째 판(J7)은 같은 일판을 한 번 더 돌려 차례가 같은지 본다 ─────
  const SEC = 180;
  const measure = async (mode, sec) => {
    const r = await seeded();
    await ready(r.page);
    await r.page.evaluate(INSTALL);
    const out = await r.page.evaluate(
      ({ mode, sec }) => {
        const g = window.tunaDock.game;
        const J0 = window.J0;
        J0.world2();
        J0.calm();
        if (mode === 'solo') J0.solo();
        const M = g.market;
        M.crewStats(true);
        g.simulate(60);
        const at60 = J0.trace();
        g.simulate(sec - 60);
        const st = M.crewStats();
        return { at60, st, ships: g.stats.ships, sushi: g.stats.sushi, packed: g.stats.packed };
      },
      { mode, sec },
    );
    return { ...r, out };
  };

  const A = await measure('solo', SEC);
  const before = A.out.st;
  // ── J1: 일 목록(일판을 다시 짠 판) ──
  const j1 = await A.page.evaluate(() => {
    const g = window.tunaDock.game;
    const J0 = window.J0;
    J0.rewire();
    const M = g.market;
    const H = g.harbor;
    return { w3: J0.jobs(M.worker3), ph: J0.jobs(H.packhand), rest: [M.worker3.rest, H.packhand.rest], cap: [M.worker3.carry.capacity, H.packhand.carry.capacity], promo: [!!M.worker3.promo, !!H.packhand.promo] };
  });
  check('J1: 일꾼 3호는 초밥 재료 칸(제 일) → 포장대 쟁반, 포장 일꾼은 쟁반(제 일) → 초밥 재료 칸 → 선반 → 배 일을 든다(승진 전 깔판·먼 더미 일은 없다)', j1.w3 === 'sushi*,pack' && j1.ph === 'pack*,sushi,ship' && j1.cap.join() === '12,6' && j1.promo.join() === 'false,false', JSON.stringify(j1));

  // ── J3: 선반 → 배 일은 배가 대 있고(크레인이 없거나 ECON.ship.almost초 안일 때)만 ──
  const j3 = await A.page.evaluate(() => {
    const g = window.tunaDock.game;
    const J0 = window.J0;
    const H = g.harbor;
    const M = g.market;
    const S = H.ship;
    const ph = H.packhand;
    const out = {};
    // 문(조건) 자체: 배가 없으면 닫힘, 대 있고 크레인이 있으면 almost초 안에서만, 크레인이 없으면 대 있는 동안
    J0.shipAway();
    out.gateOff = H.shipLegOpen();
    J0.moor(10, 60);
    out.gateCrane60 = H.shipLegOpen();
    S.tLeft = 14;
    out.gateCrane14 = H.shipLegOpen();
    const crane = H.crane;
    H.crane = null;
    S.tLeft = 60;
    out.gateNoCrane = H.shipLegOpen();
    H.crane = crane;
    // 배가 없는 30초: 3번 더미·쟁반 일이 없게 해 두어도 포장 일꾼은 상자를 들지 않는다
    J0.shipAway();
    while (H.packer.out.count < 8) J0.put(H.packer.out, 'crate', [0]);
    J0.drop(M.lineC.laser.heap);
    M.crewStats(true);
    let crateHeld = 0;
    J0.run(30, () => {
      if (ph.carry.count && ph.carry.kind === 'crate') crateHeld++;
    });
    out.off = { held: crateHeld, trips: M.crewStats(true).packhand.trips };
    // 배가 대 있고 크레인이 있으면 60초 남은 동안은 크레인 몫(포장 일꾼은 배 일을 안 고른다)
    J0.moor(10, 60);
    J0.run(8, null, 6);
    out.crane60 = { trips: M.crewStats(true).packhand.trips, aboard: S.bed.count };
    // 14초 남았는데 아직 모자라면 포장 일꾼도 선반 상자를 실어 나른다(한 번에 4개까지). 3번 더미는 비우고 쟁반은 채워 둔다(다른 일이 없게)
    J0.moor(10, 14);
    while (H.packer.out.count < 8) J0.put(H.packer.out, 'crate', [0]);
    J0.drop(M.lineC.laser.heap);
    while (H.packer.in.count < 24) J0.put(H.packer.in, 'steak', [0]);
    let most = 0;
    J0.run(10, () => {
      if (ph.carry.kind === 'crate') most = Math.max(most, ph.carry.count);
    });
    out.late = { trips: M.crewStats(true).packhand.trips, most, aboard: S.bed.count, state: S.state };
    return out;
  });
  check('J3: 선반 → 배 일의 문: 배가 없으면 닫히고, 크레인이 있으면 ECON.ship.almost초 안에서만, 크레인이 없으면 대 있는 동안 열린다', !j3.gateOff && !j3.gateCrane60 && j3.gateCrane14 && j3.gateNoCrane, JSON.stringify(j3));
  check('J3: 배가 없는 30초 동안 포장 일꾼은 상자를 한 번도 들지 않는다(배 일 0번)', j3.off.held === 0 && !j3.off.trips.ship, JSON.stringify(j3.off));
  check('J3: 배가 대 있어도 크레인이 있고 시간이 넉넉하면 포장 일꾼은 배 일을 안 한다', !j3.crane60.trips.ship, JSON.stringify(j3.crane60));
  check('J3: 남은 시간이 ECON.ship.almost초 안이면 포장 일꾼이 선반 상자를 배로 나른다(한 번에 4개까지)', (j3.late.trips.ship || 0) >= 1 && j3.late.most >= 1 && j3.late.most <= 4, JSON.stringify(j3.late));
  // ── J2(막힌 제 일): 장인이 멈춰 초밥 재료 칸이 가득하면, 일판의 일꾼 3호는 포장대 쟁반을 채우러 간다(제 일만이면 서 있다) ──
  const j2b = await A.page.evaluate(() => {
    const g = window.tunaDock.game;
    const J0 = window.J0;
    const M = g.market;
    const H = g.harbor;
    const B = M.sushi;
    const w3 = M.worker3;
    const block = () => {
      J0.shipAway();
      // 장인이 잠깐 손을 놓아(재료 칸이 줄지 않는다) 재료 칸이 가득, 포장대 쟁반은 비우고 3번 더미에 넉넉히
      B.chefHired = false;
      while (B.in.count < B.in.capacity) J0.put(B.in, 'steak', [0]);
      J0.drop(H.packer.in);
      const heap = M.lineC.laser.heap;
      while (heap.count < 40) J0.put(heap, 'steak', [0]);
    };
    // 8초만 본다: 포장대 쟁반(24장)은 두 일꾼이 몇 번 나르면 차서 그 뒤로는 둘 다 할 일이 없다
    const run = () => {
      M.crewStats(true);
      g.simulate(8);
      return M.crewStats(true).worker3;
    };
    J0.solo();
    block();
    const solo = run();
    J0.rewire();
    block();
    const board = run();
    B.chefHired = true;
    return { solo: { share: solo.share, trips: solo.trips }, board: { share: board.share, trips: board.trips }, cap: w3.carry.capacity };
  });
  check('J2: 제 일(초밥 재료 칸)이 가득하면 일판의 일꾼 3호는 포장대 쟁반 일을 하고 덜 쉰다(제 일만이면 서 있는다)', (j2b.board.trips.pack || 0) >= 1 && !j2b.solo.trips.pack && j2b.board.share < j2b.solo.share - 0.15, JSON.stringify(j2b));
  // ── J10(섞어 싣기): 화물 썰매에 스테이크를 든 채로도 선반에서 배가 살 만큼 상자를 집고, 배는 상자만 받고, 선반이 상자를 되가져가지 않는다 ──
  const j10 = await A.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    const J0 = window.J0;
    const H = g.harbor;
    const P = H.packer;
    const S = H.ship;
    const c = g.player.carry;
    const CR = H.crane;
    CR.hold.clear((m) => g.pools.release(m));
    CR.state = 'parked';
    J0.drop(P.out);
    J0.put(P.out, 'crate', [0, 0, 0, 0, 0, 0, 0, 0]);
    J0.moor(5, 60);
    c.clear((m) => g.pools.release(m));
    J0.put(c, 'steak', [0, 0, 0]);
    const out = { mixed: !!c.mixed, want: H.crateWant() };
    // 선반 칸: 스테이크 3장을 든 채 상자 5개(배가 살 만큼)를 집는다. 더 서 있어도 되돌아가지 않는다
    T.teleport(24.25, -9.0);
    J0.run(1.5, null, 1);
    out.shelf = { crates: c.countOf('crate'), steaks: c.countOf('steak') };
    J0.run(1.0, null, 1);
    out.stay = { crates: c.countOf('crate'), steaks: c.countOf('steak') };
    // 싣는 칸: 배가 상자 5개를 받아 가득 떠나고 스테이크는 품에 남는다
    const ships0 = g.stats.ships;
    T.teleport(26.0, -11.4);
    J0.run(1.5, null, 1);
    out.ship = { crates: c.countOf('crate'), steaks: c.countOf('steak'), full: g.stats.ships - ships0, state: S.state };
    CR.state = 'idle';
    CR.t = 0;
    c.clear((m) => g.pools.release(m));
    J0.away();
    return out;
  });
  check('J10: 섞어 싣는 썰매에 스테이크를 든 채 선반에서 배가 살 만큼(crateWant) 상자를 집고, 서 있어도 선반이 되가져가지 않는다', j10.mixed && j10.want === 5 && j10.shelf.crates === 5 && j10.shelf.steaks === 3 && j10.stay.crates === 5 && j10.stay.steaks === 3, JSON.stringify(j10));
  check('J10: 싣는 칸에서 배는 상자만 받아 가득 떠나고 스테이크는 품에 남는다', j10.ship.crates === 0 && j10.ship.steaks === 3 && j10.ship.full === 1 && j10.ship.state === 'leave', JSON.stringify(j10));
  check('J: 제 일만 판(A): 콘솔 에러 없음', quiet(A.errors).length === 0, quiet(A.errors).slice(0, 3).join(' | '));
  await A.ctx.close();

  // ── J2: 같은 씨앗, 일판 그대로(B) ──
  const B = await measure('board', SEC);
  const after = B.out.st;
  const mean = (st) => (st.worker3.share + st.packhand.share) / 2;
  const pct = (v) => `${Math.round(v * 1000) / 10}%`;
  const line = `제 일만: 일꾼 3호 ${pct(before.worker3.share)} · 포장 일꾼 ${pct(before.packhand.share)} → 일판: ${pct(after.worker3.share)} · ${pct(after.packhand.share)}`;
  console.log(`   J2 쉰 몫(${SEC}초, 씨앗 ${SEED}): ${line}`);
  check('J2: 일판이 두 일꾼의 쉰 몫(평균)을 제 일만 할 때보다 늘리지 않는다', mean(after) <= mean(before) + 0.02, line);
  check('J2: 일판에서 두 일꾼 다 일을 한다(3번 더미를 번갈아: 둘 다 3번 넘게 나른다)', Object.values(after.worker3.trips).reduce((a, b) => a + b, 0) > 3 && Object.values(after.packhand.trips).reduce((a, b) => a + b, 0) > 3, JSON.stringify({ w3: after.worker3.trips, ph: after.packhand.trips }));

  // ── J8: 승진 전에는 배 주문이 바탕 목록(ECON.ship.wants)이다. 대 있는 배를 두고 승진을 사 본다 ──
  const WANTS = [8, 12, 14];
  const p3a = await B.page.evaluate((WANTS) => {
    const T = window.tunaDock;
    const g = T.game;
    const J0 = window.J0;
    const S = g.harbor.ship;
    let ship = null;
    let orig;
    // 깔판 주문 목록을 검사용으로 넣는다(값이 이미 있어도 검사 동안은 이 값으로). 떠난 배 수는 셋으로(목록의 끝 값을 본다)
    T.tune(({ ECON }) => {
      ship = [...ECON.ship.wants];
      orig = ECON.core.pallet.wants;
      ECON.core.pallet.wants = [...WANTS];
    });
    window.J8 = { orig };
    g.stats.ships = Math.max(g.stats.ships, 3);
    J0.moor(10, 60);
    return { ship, had: orig !== undefined, next: S.nextWant(), want: S.want, promoted: g.promoted('market') };
  }, WANTS);
  check('J8: 승진 전에는 깔판 주문 목록이 있어도 다음 배가 예전 목록(ECON.ship.wants)대로 산다', !p3a.promoted && p3a.next === p3a.ship[p3a.ship.length - 1] && p3a.want === 10, JSON.stringify(p3a));

  // ── J4·J5: 시장 조 승진(같은 판 B에서 promo2) ──
  const j5 = await B.page.evaluate(() => {
    const g = window.tunaDock.game;
    const J0 = window.J0;
    const M = g.market;
    const H = g.harbor;
    const w3 = M.worker3;
    const ph = H.packhand;
    const cap0 = [w3.carry.capacity, ph.carry.capacity];
    g.unlock('promo2', false);
    const def = g.pads.find((p) => p.def.id === 'promo2').def;
    const star = (h) => {
      let n = 0;
      if (h.promo) h.promo.root.traverse((o) => (n += o.isMesh ? 1 : 0));
      return n;
    };
    return {
      cap0,
      cap1: [w3.carry.capacity, ph.carry.capacity],
      promoted: g.promoted('market'),
      crews: [w3.promo && w3.promo.crew, ph.promo && ph.promo.crew],
      star: [star(w3), star(ph)],
      pallet: !!H.pallet,
      palletCap: H.pallet ? H.pallet.stack.capacity : 0,
      desc: def.desc,
      w3: J0.jobs(w3),
      ph: J0.jobs(ph),
    };
  });
  check('J5: 시장 조 승진: 두 일꾼 품 ×1.5(12 → 18, 6 → 9), 별 모자(시장 조 옷), 부두 깔판(ECON.core.pallet.cap), 패드 설명', j5.cap0.join() === '12,6' && j5.cap1.join() === '18,9' && j5.promoted && j5.crews.join() === 'market,market' && j5.star.every((n) => n > 0) && j5.pallet && j5.palletCap === 6 && j5.desc === '상자를 미리 쌓아 두고 · 배가 더 많이 실어요', JSON.stringify(j5));
  check('J5: 반장 일 목록에 먼 더미(1·2번 → 제 쟁반) 일과 깔판 일(깔판 → 배, 선반 → 깔판)이 붙는다', j5.w3 === 'sushi*,pack,sushiFar1,sushiFar2' && j5.ph === 'pack*,sushi,ship,palletShip,stage,packFar1,packFar2', JSON.stringify({ w3: j5.w3, ph: j5.ph }));

  // ── J8: 승진 뒤. 대 있던 배의 주문은 그대로, 다음 배부터 깔판 목록대로. 목록이 없으면(키 없음) 바탕 목록 ──
  const p3b = await B.page.evaluate((WANTS) => {
    const T = window.tunaDock;
    const g = T.game;
    const J0 = window.J0;
    const H = g.harbor;
    const S = H.ship;
    const out = { kept: S.want, state: S.state, next: S.nextWant() };
    // 배가 떠나고 다음 배가 실제로 대면 그 주문(상자가 하나도 없어야 기다린다: 선반·깔판을 비워 둔다)
    J0.drop(H.packer.out);
    J0.drop(H.packer.in);
    J0.drop(H.pallet.stack);
    J0.shipAway();
    S.t = 0.05;
    g.simulate(7.6);
    out.arrived = { state: S.state, want: S.want };
    // 키가 없으면 바탕 목록
    let ship = null;
    T.tune(({ ECON }) => {
      ship = [...ECON.ship.wants];
      delete ECON.core.pallet.wants;
    });
    out.noKey = S.nextWant();
    out.ship = ship;
    // 원래 값으로 되돌린다(없었으면 없는 채로)
    T.tune(({ ECON }) => {
      if (window.J8.orig !== undefined) ECON.core.pallet.wants = window.J8.orig;
    });
    J0.shipAway();
    return out;
  }, WANTS);
  check('J8: 승진을 사도 이미 대 있던 배의 주문은 그대로(10개)고, 다음 배부터 깔판 목록(ECON.core.pallet.wants)대로 산다', p3b.kept === 10 && p3b.state === 'moored' && p3b.next === WANTS[2] && p3b.arrived.state === 'moored' && p3b.arrived.want === WANTS[2], JSON.stringify(p3b));
  check('J8: 깔판 주문 목록이 없으면(키 없음) 승진 뒤에도 예전 목록대로 산다', p3b.noKey === p3b.ship[p3b.ship.length - 1], JSON.stringify(p3b));

  // ── J9(값 먼저, game.tierKeep): 4단계 문(참치 파티, partygate) 뒤에도 그릴 등급은 그대로(포장대 아래)다. 4단계 일꾼은 등급이 아니라 모자란 곳(party.js crewJobs)으로 고른다.
  //    그래서 그릴 쟁반이 굶어도 반장은 먼 더미에 donorMin장만 남기고 다 집는다(문 전·문 뒤·쟁반이 찬 뒤 모두 같다) ──
  const j9 = await B.page.evaluate(() => {
    const g = window.tunaDock.game;
    const J0 = window.J0;
    const M = g.market;
    const H = g.harbor;
    const K = g.kitchen;
    const w3 = M.worker3;
    const ph = H.packhand;
    const heapA = g.lines[0].source.stack;
    J0.drop(heapA);
    J0.put(heapA, 'steak', Array.from({ length: 60 }, () => 0));
    J0.drop(K.grill.in);
    const job = (h, id) => h.planner.jobs.find((j) => j.id === id);
    const read = () => [job(ph, 'packFar1').stock(ph), job(w3, 'sushiFar1').stock(w3), M.crewKeep(M.lineC.source.stack, ph), g.board.topAbove(heapA, g.tierOf('packer'))];
    const before = read();
    // 4단계 문을 산 것처럼(4단계 설비는 짓지 않고 해금 표시만: 그릴 일의 등급은 살아 있게 읽힌다)
    g.unlocked.add('partygate');
    const hungry = read();
    while (!K.grill.in.full) J0.put(K.grill.in, 'steak', [0]);
    const fed = read();
    g.unlocked.delete('partygate');
    J0.drop(K.grill.in);
    const back = read();
    // 값은 설정에서 읽는다(조정 값: 먼 더미 바닥 = 나눔 일꾼 donorMin, 윗 등급 몫 = 승진 reserve)
    let farKeep = 0;
    let reserve = 0;
    window.tunaDock.tune(({ ECON }) => {
      farKeep = ECON.core.hauler.donorMin;
      reserve = ECON.core.promo.reserve;
    });
    return { before, hungry, fed, back, grillTier: [g.tierOf('grill')], farKeep, reserve };
  });
  const j9Plain = 60 - j9.farKeep;
  check(`J9: 4단계 문 전에는 반장의 먼 더미 일이 그 더미에 donorMin(${j9.farKeep})장만 남긴다(60장 → ${j9Plain}장 집는다), 3번 더미 일도 그대로`, j9.before[0] === j9Plain && j9.before[1] === j9Plain && j9.before[2] === 0 && j9.before[3] === 0 && j9.back[0] === j9Plain && j9.back[1] === j9Plain, JSON.stringify(j9));
  check(`J9: 4단계 문 뒤에도 그릴 등급은 2이고, 그릴 쟁반이 굶어도 초밥·포장대 일이 그릴 몫을 남기지 않는다(${j9Plain}장 집는다, 값 먼저 등급 뒤집기 없음)`, j9.hungry[0] === j9Plain && j9.hungry[1] === j9Plain && j9.hungry[3] === 0 && j9.grillTier[0] === 2 && j9.fed[0] === j9Plain && j9.fed[1] === j9Plain && j9.hungry[2] === 0, JSON.stringify(j9));

  // J5 먼 더미: 3번 더미가 비고 1번 더미가 가득이면 반장이 1번 더미까지 가서 날라 온다(막힌 자리를 지나지 않는다)
  const far = await B.page.evaluate(() => {
    const g = window.tunaDock.game;
    const J0 = window.J0;
    const M = g.market;
    const H = g.harbor;
    const w3 = M.worker3;
    J0.calm();
    J0.shipAway();
    const heapA = g.lines[0].source.stack;
    while (heapA.count < 100) J0.put(heapA, 'steak', [0]);
    // 3번 더미에 새 참치가 안 오게(로봇팔 3호가 쉬게) 하지 않고 그냥 비운다: 일판은 품 절반이 없으면 멀리 간다
    J0.drop(M.lineC.laser.heap);
    J0.drop(M.sushi.in);
    M.crewStats(true);
    let minX = 99;
    let bad = 0;
    let delivered = 0;
    const in0 = M.sushi.in.count + H.packer.in.count;
    const where = [];
    const look = (h, name) => {
      if (!J0.blocked(h)) return;
      bad++;
      if (where.length < 6) where.push([name, Math.round(h.root.position.x * 100) / 100, Math.round(h.root.position.z * 100) / 100, h.state, h.job && h.job.id]);
    };
    J0.run(40, () => {
      minX = Math.min(minX, w3.root.position.x);
      look(w3, 'w3');
      look(H.packhand, 'ph');
      const n = M.sushi.in.count + H.packer.in.count;
      if (n > in0) delivered = Math.max(delivered, n - in0);
    });
    const st = M.crewStats(true);
    return { minX: Math.round(minX * 10) / 10, bad, where, delivered, w3: st.worker3.trips, ph: st.packhand.trips, heapA: heapA.count, back: Math.round(w3.root.position.x * 10) / 10 };
  });
  const farTrips = (t) => Object.entries(t).filter(([k]) => /Far1$/.test(k)).reduce((a, [, v]) => a + v, 0);
  check('J5: 3번 더미가 비고 1번 더미가 가득이면 반장이 1번 더미까지 가서(시장 → 아치 → 부두 → 어귀) 날라 온다', far.minX < 2 && farTrips(far.w3) + farTrips(far.ph) >= 1 && far.delivered >= 9, JSON.stringify(far));
  check('J5: 먼 길을 오가는 동안 두 일꾼이 막힌 자리(울타리·기계)를 지나지 않는다', far.bad === 0, JSON.stringify(far));

  // J4 깔판: 배가 없는 동안 선반 상자를 깔판에 미리 쌓고(포장대는 계속 싼다), 배가 대면 크레인이 깔판부터, 싣는 칸에 선 사람도 깔판부터
  const j4 = await B.page.evaluate(() => {
    const g = window.tunaDock.game;
    const J0 = window.J0;
    const M = g.market;
    const H = g.harbor;
    const P = H.packer;
    const L = H.pallet;
    const S = H.ship;
    const out = {};
    J0.shipAway();
    J0.drop(L.stack);
    while (P.out.count < 8) J0.put(P.out, 'crate', [0]);
    // 쟁반에 스테이크를 넉넉히(포장대가 쉬지 않을 만큼)
    while (P.in.count < 24) J0.put(P.in, 'steak', [0]);
    const packed0 = g.stats.packed;
    const crates0 = J0.crates();
    M.crewStats(true);
    J0.run(45, null, 6);
    out.stage = { pallet: L.stack.count, shelf: P.out.count, packed: g.stats.packed - packed0, trips: M.crewStats(true).packhand.trips, crates: J0.crates() - crates0 };
    // 포장 일꾼은 빈손으로 쉬게, 포장대는 멈추게(아래 셈이 그 둘에 흔들리지 않게)
    const ph = H.packhand;
    // 포장 일꾼은 쉬는 자리(3번 더미 북쪽)로 데려다 놓는다: 앞 검사에서 먼 더미로 가던 중이면 돌아오는 데만 10초가 걸린다
    const settle = () => {
      ph.carry.clear((m) => g.pools.release(m));
      ph.dropJob();
      ph.state = 'toSource';
      ph.route.length = 0;
      ph.root.position.x = ph.rest[0];
      ph.root.position.z = ph.rest[1];
      ph.steerTo = null;
      ph.steerFor = null;
      J0.drop(P.box);
      J0.drop(P.in);
      P.state = 'idle';
    };
    // 크레인 먼저: 깔판 6 · 선반 8, 배가 10개를 산다. 크레인이 두 번 싣는 동안 선반은 그대로
    settle();
    J0.drop(L.stack);
    J0.put(L.stack, 'crate', [1, 0, 0, 0, 0, 0]);
    J0.drop(P.out);
    J0.put(P.out, 'crate', [0, 0, 0, 0, 0, 0, 0, 0]);
    J0.moor(10, 60);
    // 두 개를 실은 프레임까지(크레인 한 바퀴는 ECON.crane.cycle초: 조정하는 값이라 시간으로 자르지 않는다)
    for (let i = 0; i < 300 && S.bed.count < 2; i++) g.simulate(1 / 30);
    out.crane ={ pallet: L.stack.count, shelf: P.out.count, aboard: S.bed.count, gold: S.bed.items.some((m) => m.userData.gold) };
    // 사람 먼저: 크레인을 잠깐 세워 두고(팔이 안 돈다: 포장 일꾼의 배 일도 닫힌 채), 깔판 3 · 사람 품 상자 2, 배가 4개를 산다
    // → 깔판 3개가 먼저 실리고 사람 것은 1개만, 배가 떠나면 남은 1개는 깔판으로
    const CR = H.crane;
    CR.hold.clear((m) => g.pools.release(m));
    CR.state = 'parked';
    settle();
    J0.drop(L.stack);
    J0.put(L.stack, 'crate', [0, 0, 0]);
    J0.drop(P.out);
    J0.moor(4, 60);
    const c = g.player.carry;
    c.clear((m) => g.pools.release(m));
    J0.put(c, 'crate', [1, 1]);
    const ships0 = g.stats.ships;
    window.tunaDock.teleport(26.0, -11.4);
    // 프레임마다 [깔판 수, 든 수]: 깔판에 상자가 남은 동안은 든 상자가 그대로(2)여야 한다
    const seq = [];
    J0.run(1.5, () => seq.push([L.stack.count, c.count]), 1);
    out.player = {
      pallet: L.stack.count,
      held: c.count,
      aboard: S.bed.count,
      full: g.stats.ships - ships0,
      gold: S.bed.items.filter((m) => m.userData.gold).length,
      state: S.state,
      // 깔판이 처음 빌 때까지(그 뒤 깔판의 1개는 떠난 배 대신 내려놓은 사람 상자다)
      firstWait: seq.slice(0, Math.max(0, seq.findIndex(([l]) => l === 0))).every(([, h]) => h === 2),
      emptied: seq.findIndex(([l]) => l === 0),
      seq: seq.map(([l, h]) => `${l}${h}`).join(' '),
    };
    J0.away();
    // 반장의 깔판 → 배: 크레인이 서 있고 14초 남았으면(3번 더미에 스테이크가 넉넉해도) 반장이 깔판 상자를 배에 싣는다(한 번에 6개까지)
    settle();
    J0.drop(L.stack);
    J0.put(L.stack, 'crate', [0, 0, 0, 0, 0, 0]);
    J0.drop(P.out);
    while (M.lineC.laser.heap.count < 30) J0.put(M.lineC.laser.heap, 'steak', [0]);
    J0.moor(6, 14);
    const ships1 = g.stats.ships;
    M.crewStats(true);
    let most = 0;
    J0.run(9, () => {
      if (ph.carry.kind === 'crate') most = Math.max(most, ph.carry.count);
    });
    out.palletShip = { trips: M.crewStats(true).packhand.trips, most, pallet: L.stack.count, full: g.stats.ships - ships1, state: S.state };
    CR.state = 'idle';
    CR.t = 0;
    // 깔판 사람 칸: 배가 안 받을 때 싣는 칸에서 든 상자를 내려놓으면 깔판에 얹힌다
    J0.shipAway();
    settle();
    J0.drop(L.stack);
    c.clear((m) => g.pools.release(m));
    J0.put(c, 'crate', [0, 0]);
    window.tunaDock.teleport(26.0, -11.4);
    J0.run(0.6, null, 1);
    out.drop = { pallet: L.stack.count, held: c.count };
    J0.away();
    return out;
  });
  check('J4: 배가 없는 동안 반장이 선반 상자를 깔판에 쌓아(깔판 가득) 선반이 비고 포장대가 계속 싼다', j4.stage.pallet === 6 && (j4.stage.trips.stage || 0) >= 1 && j4.stage.packed >= 1 && j4.stage.crates === j4.stage.packed, JSON.stringify(j4.stage));
  check('J4: 배가 대면 크레인은 깔판 상자부터 싣는다(선반은 그대로)', j4.crane.pallet === 4 && j4.crane.shelf === 8 && j4.crane.aboard === 2, JSON.stringify(j4.crane));
  check('J4: 싣는 칸에 선 사람도 깔판 상자부터 싣는다(깔판 3개 → 그다음 든 상자 1개로 가득, 남은 1개는 떠난 배 대신 깔판에)', j4.player.full === 1 && j4.player.held === 0 && j4.player.pallet === 1 && j4.player.aboard === 4 && j4.player.gold === 1 && j4.player.firstWait && j4.player.emptied > 0 && j4.player.state === 'leave', JSON.stringify(j4.player));
  check('J4: 남은 시간이 almost초 안이면 반장이 깔판 상자를 배에 실어 가득 채운다(한 번에 6개까지, 3번 더미 일보다 먼저)', (j4.palletShip.trips.palletShip || 0) >= 1 && j4.palletShip.full === 1 && j4.palletShip.pallet === 0 && j4.palletShip.most >= 1 && j4.palletShip.most <= 6, JSON.stringify(j4.palletShip));
  check('J4: 배가 안 받을 때 싣는 칸에서 든 상자는 깔판에 얹힌다', j4.drop.pallet === 2 && j4.drop.held === 0, JSON.stringify(j4.drop));

  // 승진 뒤 쉰 몫(같은 판 B에서 120초 더): 먼 더미·깔판 일이 붙어 일판보다 덜 쉰다
  const promoIdle = await B.page.evaluate(() => {
    const g = window.tunaDock.game;
    const M = g.market;
    // 배는 5초 뒤부터 다시 저절로 오간다
    const S = g.harbor.ship;
    S.state = 'off';
    S.t = 5;
    M.crewStats(true);
    g.simulate(120);
    return M.crewStats(true);
  });
  const pline = `일판 ${pct(after.worker3.share)} · ${pct(after.packhand.share)} → 반장 ${pct(promoIdle.worker3.share)} · ${pct(promoIdle.packhand.share)}`;
  console.log(`   J5 쉰 몫(승진 뒤 120초): ${pline}`);
  check('J5: 반장(승진 뒤)은 일판일 때보다 덜 쉰다(먼 더미·깔판 일)', mean(promoIdle) < mean(after), pline);
  const demand = await B.page.evaluate(() => {
    const g = window.tunaDock.game;
    const J0 = window.J0;
    g.unlock('partygate', false);
    const P = g.mods.party;
    const K = g.kitchen;
    const A = P.units.A.shop;
    const D = K.counter.shop;
    const worker = g.crew.get('worker1');
    for (const h of g.crew.values()) g.board.release(h);
    for (const st of [A.stack, K.grill.in, D.stacks.gui, P.roller.ins.steak]) J0.drop(st);
    for (const line of g.lines.slice(0, 2)) J0.put(line.source.stack, 'steak', Array(20).fill(0));
    const aQueue = A.queue;
    const dQueue = D.queue;
    A.queue = [{ ready: true, kind: 'kimbap', got: 0, want: 1 }];
    D.queue = [{ ready: true, kind: 'gui', got: 0, want: 1 }];
    const plan = (h) => {
      h.lastJob = null;
      const pick = h.planner.plan(h);
      h.planner.release(h);
      return pick?.id;
    };
    const out = { hungry: P.grillShort(), kimbap: plan(worker), prep: plan(K.prep), tableJobs: worker.planner.jobs.filter((j) => /^table/.test(j.id)).length };
    A.queue = aQueue;
    out.grill = plan(worker);
    J0.put(K.grill.in, 'steak', Array(K.grill.in.capacity).fill(0));
    D.queue = dQueue;
    out.fed = P.grillShort();
    return out;
  });
  check('J9: 파티 문 뒤 A는 김밥만 팔아(말이대가 채운다) 1호에게 판매대 일이 없고, 구이 수요에 그릴이 비면 1호와 주방 보조는 그릴 먼저', demand.hungry && demand.tableJobs === 0 && demand.kimbap === 'grill' && demand.grill === 'grill' && demand.prep === 'grill' && !demand.fed, JSON.stringify(demand));
  check('J: 일판 판(B): 콘솔 에러 없음', quiet(B.errors).length === 0, quiet(B.errors).slice(0, 3).join(' | '));
  const log60 = B.out.at60;
  await B.ctx.close();

  // ── J7: 같은 씨앗·같은 빌드면 일꾼이 같은 일을 같은 차례로 고른다(난수 없음) ──
  {
    const C = await seeded();
    await ready(C.page);
    await C.page.evaluate(INSTALL);
    const c60 = await C.page.evaluate(() => {
      const g = window.tunaDock.game;
      const J0 = window.J0;
      J0.world2();
      J0.calm();
      const M = g.market;
      M.crewStats(true);
      g.simulate(60);
      return J0.trace();
    });
    const same = JSON.stringify(c60) === JSON.stringify(log60);
    check('J7: 같은 씨앗의 두 판에서 60초 동안 두 일꾼이 고른 일의 차례·쉰 초·자리, 더미·쟁반이 똑같다', same && (log60.log.worker3 || []).length > 2 && (log60.log.packhand || []).length > 2, JSON.stringify({ b: log60, c: c60 }).slice(0, 700));
    // 같은 점수면 목록 앞: 같은 일 둘(id만 다름)을 붙이면 늘 앞의 것
    const tie = await C.page.evaluate(() => {
      const g = window.tunaDock.game;
      const M = g.market;
      const ph = g.harbor.packhand;
      const base = ph.planner.jobs.find((j) => j.id === 'pack');
      const heap = M.lineC.laser.heap;
      while (heap.count < 30) window.J0.put(heap, 'steak', [0]);
      window.J0.drop(g.harbor.packer.in);
      const P = g.helperJobs(ph, [{ ...base, id: 'b', primary: false }, { ...base, id: 'a', primary: false }], { rest: ph.rest });
      const picks = [];
      for (let i = 0; i < 3; i++) {
        P.release(ph);
        const j = P.plan(ph);
        picks.push(j && j.id);
      }
      P.release(ph);
      window.J0.rewire();
      return picks;
    });
    check('J7: 점수가 같으면 목록 앞의 일을 고른다(몇 번을 골라도 같다)', tie.join() === 'b,b,b', JSON.stringify(tie));
    check('J: 셋째 판(C): 콘솔 에러 없음', quiet(C.errors).length === 0, quiet(C.errors).slice(0, 3).join(' | '));
    await C.ctx.close();
  }

  // ───── J6: 저장(3단계 판: 왕국·시장 조 승진). 깔판·포장 일꾼 품·크레인 갈고리의 상자는 한 칸에만, 다시 열어도 늘지 않는다 ─────
  let save1 = null;
  let before6 = null;
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await ready(page);
    await page.evaluate(INSTALL);
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const J0 = window.J0;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      T.freeze(true);
      T.jump(3);
      g.unlock('kingdom', false);
      g.unlock('promo2', false);
      J0.calm();
      J0.away();
      const H = g.harbor;
      const P = H.packer;
      const L = H.pallet;
      const ph = H.packhand;
      // 선반 5(황금 하나), 깔판 4(황금 둘), 포장 일꾼이 상자 3개를 들고 배로 가는 중, 배는 대 있다(실은 상자 2개)
      J0.drop(P.out);
      J0.put(P.out, 'crate', [0, 1, 0, 0, 0]);
      J0.drop(L.stack);
      J0.put(L.stack, 'crate', [1, 0, 1, 0]);
      J0.moor(10, 40);
      J0.put(H.ship.bed, 'crate', [0, 0]);
      ph.carry.clear((m) => g.pools.release(m));
      J0.put(ph.carry, 'crate', [0, 0, 1]);
      ph.state = 'toSink';
      const live = J0.crates();
      // 관광 썰매 러시 도중(20초 남음): 다음 썰매가 보통보다 빨리 오지 않게 적는다
      const tour = g.market.tour;
      tour.state = 'rush';
      tour.t = 20;
      tour.rushing = true;
      const d = g.serialize();
      tour.state = 'off';
      tour.rushing = false;
      tour.t = 1e9;
      return { live, d: JSON.stringify(d), harbor: d.harbor, tourIn: d.events.tourIn, gold: { shelf: J0.flags(P.out), pallet: J0.flags(L.stack) } };
    });
    save1 = JSON.parse(r.d);
    before6 = r;
    const h = r.harbor;
    // 저장에는 배에 실은 2개가 배 칸(open.aboard)에, 나머지(선반 5 + 일꾼 품 3 = 8, 깔판 4)는 선반·깔판 칸에 한 번씩
    const saved = h.shelf.length + (h.pallet || []).length + (h.ship && h.ship.open ? h.ship.open.aboard.length : 0);
    check('J6: 저장의 항구 칸: 깔판(황금 여부 그대로)·선반(포장 일꾼 품의 상자까지)·배에 실은 상자가 한 번씩만 적힌다', JSON.stringify(h.pallet) === '[1,0,1,0]' && h.shelf.length === 8 && saved === r.live, JSON.stringify({ shelf: h.shelf, pallet: h.pallet, aboard: h.ship && h.ship.open && h.ship.open.aboard, live: r.live }));
    const T = { drive: 3.2, every0: 150 };
    check('J6: 관광 썰매 러시 도중 저장하면 다음 썰매까지 남은 러시 + 떠나기 + 보통 간격의 짧은 끝을 적는다(다시 열어도 더 빨리 안 온다, A2)', r.tourIn >= 20 + T.drive + T.every0 - 0.01, `tourIn ${r.tourIn}`);
    check('J6: 저장 판: 콘솔 에러 없음', quiet(errors).length === 0, quiet(errors).slice(0, 3).join(' | '));
    await ctx.close();
  }

  // 다시 열기: 깔판·선반·배가 그대로, 포장 일꾼 품은 비고(선반으로 접혔다) 상자 수가 늘지 않는다
  const reload = async (save) => {
    const r = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`);
    await r.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 240000, polling: 100 });
    await r.page.evaluate(INSTALL);
    const s = await r.page.evaluate(() => {
      const g = window.tunaDock.game;
      const J0 = window.J0;
      const H = g.harbor;
      return {
        fatal: !document.getElementById('fatal').hidden,
        pallet: H && H.pallet ? J0.flags(H.pallet.stack) : null,
        shelf: H ? H.packer.out.count : -1,
        aboard: H && H.ship ? H.ship.bed.count : -1,
        moored: H && H.ship ? H.ship.state : null,
        want: H && H.ship ? H.ship.want : null,
        // 깔판 주문 목록을 넣어도 불러온 배의 주문은 다시 굴리지 않는다(다음 배의 주문만 달라진다)
        wantAfter: (() => {
          if (!H || !H.ship) return null;
          let orig;
          window.tunaDock.tune(({ ECON }) => {
            orig = ECON.core.pallet.wants;
            ECON.core.pallet.wants = [8, 12, 14];
          });
          const r = [H.ship.want, H.ship.nextWant()];
          window.tunaDock.tune(({ ECON }) => {
            if (orig === undefined) delete ECON.core.pallet.wants;
            else ECON.core.pallet.wants = orig;
          });
          return r;
        })(),
        carry: H && H.packhand ? H.packhand.carry.count : -1,
        crates: H ? J0.crates() : -1,
        promoted: g.promoted('market'),
        tourT: g.market && g.market.tour ? g.market.tour.t : null,
        jobs: H && H.packhand && H.packhand.planner ? J0.jobs(H.packhand) : '',
      };
    });
    return { ...r, s };
  };
  {
    const E = await reload(save1);
    const s = E.s;
    check('J6: 다시 열면 깔판 상자(황금 여부)·선반·대 있던 배가 그대로 서고, 포장 일꾼 품의 상자는 선반으로 접혀 상자가 늘지 않는다', !s.fatal && JSON.stringify(s.pallet) === '[1,0,1,0]' && s.shelf === 8 && s.aboard === 2 && s.moored === 'moored' && s.carry === 0 && s.crates === before6.live && s.promoted, JSON.stringify({ ...s, live: before6.live }));
    check('J6: 다시 연 판의 관광 썰매는 러시가 끝나고 보통 간격이 지나기 전에는 오지 않는다(A2)', s.tourT >= 20 + 3.2 + 150 - 0.01, `tour.t ${s.tourT}`);
    check('J6: 다시 연 판의 포장 일꾼은 반장 일 목록 그대로', s.jobs === 'pack*,sushi,ship,palletShip,stage,packFar1,packFar2', s.jobs);
    check('J8: 다시 열어도 대 있던 배의 주문은 저장한 그대로(10개: 승진한 판의 다음 배 주문 14개로 다시 굴리지 않는다)', s.want === 10 && s.wantAfter[0] === 10 && s.wantAfter[1] === 14, JSON.stringify({ want: s.want, after: s.wantAfter }));
    check('J6: 다시 연 판: 콘솔 에러 없음', quiet(E.errors).length === 0, quiet(E.errors).slice(0, 3).join(' | '));
    await E.ctx.close();
  }
  {
    // 옛 저장 모양(pallet 칸 없음): 깔판이 빈 채로 서고 나머지는 그대로
    const old = JSON.parse(JSON.stringify(save1));
    delete old.harbor.pallet;
    const F = await reload(old);
    const s = F.s;
    check('J6: pallet 칸이 없는 저장도 열린다(깔판은 비고 선반·배는 그대로)', !s.fatal && JSON.stringify(s.pallet) === '[]' && s.shelf === 8 && s.aboard === 2, JSON.stringify(s));
    check('J6: pallet 칸 없는 저장: 콘솔 에러 없음', quiet(F.errors).length === 0, quiet(F.errors).slice(0, 3).join(' | '));
    await F.ctx.close();
  }
  {
    // 손댄 저장: 깔판 몫은 있는데 승진이 없다 → 깔판 상자는 선반으로(선반 상한 + 4까지, 넘치면 스테이크로 3번 더미 몫)
    const odd = JSON.parse(JSON.stringify(save1));
    odd.unlocked = odd.unlocked.filter((id) => id !== 'promo2');
    const G = await reload(odd);
    const s = G.s;
    check('J6: 승진 없는 판에 온 깔판 상자는 선반으로 접힌다(깔판 없음, 선반 상한 + 4까지)', !s.fatal && s.pallet === null && s.shelf === 12 && !s.promoted && s.jobs === 'pack*,sushi,ship', JSON.stringify(s));
    check('J6: 승진 없는 저장: 콘솔 에러 없음', quiet(G.errors).length === 0, quiet(G.errors).slice(0, 3).join(' | '));
    await G.ctx.close();
  }
}
