// 5단계 참치 나라(src/nation.js·harbor.js·whale.js·tide.js): 문(나라 깃발·새 부두·왕관 등대·통조림 공장·고래 부두), 통조림 공장(스테이크 6 → 참치캔),
// 화물선은 문 뒤로 물러난다(대 있던 배만 마저), 고래 → 고래고기(천막) → 화덕(고기 1 → 스테이크 1, 발판·졸음), 바다 건너 손님 배(배마다 한 종류 · 따로 싣는 칸 ·
// 성공 ×2 + 팁 · 실패는 실은 만큼), 고래 부두(칸 사이 ≥ 2.5 m · 칸마다 음식 깃발), 할 일 줄, 저장·다시 열기(돈이 늘지 않는다 · 옛 저장 돌려받기),
// 동작 줄이기, 콘솔 에러
import { ECON, HARBOR, NATION, STAGES, UNLOCKS } from '../../src/config.js';

export const title = 'Z5. 5단계 참치 나라';

const E = ECON.nation;
const N = NATION;
// 5단계 해금(문 다음부터 끝 앞까지: UNLOCKS 배열 차례)
const S5 = UNLOCKS.slice(UNLOCKS.findIndex((u) => u.id === 'nationgate') + 1, UNLOCKS.findIndex((u) => u.id === 'nationday')).map((u) => u.id);
const RETIRED = ['liner', 'liner2', 'canbelt', 'trawler2', 'trawler3', 'bigrope', 'crownlight', 'nationstand', 'nationdiner', 'nationsushi', 'nationport'];

// 5단계 시작(4단계까지 다 산 판: tunaDock.jump(5)). 다른 큰 사건(왕실 행차·파티 타임·대왕 참치)과 대왕 고래·금빛 물결은 멀리 둔다. 알림을 적어 둔다
const TO5 = `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  g.tut = 4;
  T.jump(5);
  if (g.whale) {
    g.whale.gated = false;
    g.whale.t = 1e9;
  }
  if (g.tide) g.tide.t = 1e9;
  if (g.giant) g.giant.t = 1e9;
  if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
  const P = g.mods.party;
  if (P && P.partyTime) P.partyTime.t = 1e9;
  if (g.orders) g.orders.t = 1e9;
  g.firsts.add('choice');
  g.simulate(0.5);
  window.__toasts = [];
  const ui = g.ui;
  const toast = ui.toast.bind(ui);
  ui.toast = (...a) => (window.__toasts.push([a[0], a[1]]), toast(...a));
  const ann = g.announce.bind(g);
  g.announce = (...a) => (window.__toasts.push([a[0], a[1]]), ann(...a));
  window.__sales = {};
  g.on('sale', (k, v) => (window.__sales[k] = (window.__sales[k] || 0) + v));
  // 손님 배·화덕 발판은 '움직이고 있을 때'만: 검사 판은 조이스틱이 없으니 매번 0으로 둔다
  window.__move = () => (g.idleT = 0);
})()`;

export default async function ({ open, check }) {
  // ───── 1~8. 한 판에서: 문 → 통조림 공장 → 화물선 물러남 → 고래·화덕 → 손님 배 → 고래 부두 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.evaluate(TO5);
    // 1. 문
    const d = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const before = { walk: g.walkRects.length, lh: g.harbor.lighthouse.root.visible, bridge: g.kingdom && g.kingdom.bridge };
      g.addMoney(1e9);
      g.unlock('nationgate', true);
      g.simulate(0.2);
      const M = g.mods.nation;
      const H = g.harbor;
      // 사건 자리는 단계마다 하나: 5단계 문을 사면 파티 타임은 물러난다(시계가 다 돼도 안 오고 짧은 간격 위로 붙잡힌다)
      const PT = g.mods.party && g.mods.party.partyTime;
      let party = null;
      if (PT) {
        const t0 = PT.t;
        PT.t = 0.5;
        g.simulate(1.0);
        party = { retired: PT.retired, state: PT.state, held: PT.t >= PT.gap()[0], fleet: M && M.fleet ? M.fleet.retired : null };
        PT.t = t0;
      }
      const K = g.kingdom;
      return {
        party,
        mod: !!M,
        walk: g.walkRects.length - before.walk,
        oldLh: H.lighthouse.root.visible,
        newLh: !!M && M.light.root.parent === g.scene,
        kind: H.kind,
        cannery: !!(H.packer && H.packer.cannery),
        flag: !!(H.ship && H.ship.flag),
        flags: M ? M.flags.n : 0,
        oven: !!(M && M.oven),
        heap: !!(M && M.heap),
        deck: !!(M && M.deck && M.deck.parent === g.scene),
        bridge: !!K && K.bridge !== before.bridge && K.bridge.parent === g.scene && !before.bridge.parent && K.bridge.userData.pierGap === true,
        doorBoat: !!(M && M.doorBoat),
        toasts: window.__toasts.map((t) => t.join(' / ')),
      };
    });
    check('Z5 문: 나라 모듈 · 새 부두와 고래 부두 바닥(3) · 옛 등대 → 왕관 등대 · 통조림 공장(참치캔) · 화물선 깃발 · 마을 깃발 · 고래 부두(천막·화덕·마루) · 다리 남쪽 난간 틈 · 첫 배', d.mod && d.walk === 3 && !d.oldLh && d.newLh && d.kind === 'canbox' && d.cannery && d.flag && d.flags >= 8 && d.oven && d.heap && d.deck && d.bridge && d.doorBoat, JSON.stringify(d));
    check('Z5 문: 사건 자리는 단계마다 하나 — 5단계 문을 사면 파티 타임이 물러난다(시계가 다 돼도 안 온다)', !!d.party && d.party.retired === true && d.party.state === 'off' && d.party.held, JSON.stringify(d.party));
    check('Z5 문: 바다 건너 마을 알림 · 첫 화면 한 줄이 고래 부두를 말하고 손님 배는 약속하지 않는다(손님 배 패드를 사야 온다) · 한 줄(21자 안)', d.toasts.some((t) => /바다 건너/.test(t)) && /고래 부두/.test(STAGES[4].first) && !/손님 배/.test(STAGES[4].first) && STAGES[4].first.length <= 21, d.toasts.join(' | '));
    check(`Z5 해금: 5단계 패드 ${S5.length + 2}개(문 · ${S5.join(' · ')} · 끝) · 없앤 해금 ${RETIRED.length}개는 해금표에 없고 ECON.retired에 값이 있다`, S5.join() === 'fleet,whalewinch,whalecook,whalewatch,whalecart,whalelane' && RETIRED.every((id) => !UNLOCKS.some((u) => u.id === id) && ECON.retired[id] > 0) && ECON.retired.liner === 3500000 && ECON.retired.crownlight === 11500000 && ECON.retired.nationport === 5600000, JSON.stringify({ S5, retired: RETIRED.map((id) => [id, ECON.retired[id]]) }));
    check('Z5 끝 조건: 손님 배 만족 5 · 왕실 행차 2 · 고래 강화 Lv.2(주문 배 없음)', JSON.stringify(UNLOCKS.find((u) => u.id === 'nationday').needs) === JSON.stringify({ fleets: 5, royals: 2, whaleLv: 2 }), JSON.stringify(UNLOCKS.find((u) => u.id === 'nationday').needs));

    // 첫 배가 3번 줄 앞바다에 와서 레일에 참치를 건다(해안 큰길)
    const b0 = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const caught = g.stats.caught;
      for (let i = 0; i < 40 && M.boatTuna < 3; i++) g.simulate(0.5);
      return { tuna: M.boatTuna, caught: g.stats.caught - caught };
    });
    check('Z5 첫 배: 왕관 등대를 지나 3번 줄 레일에 참치를 건다', b0.tuna >= 3 && b0.caught >= 3, JSON.stringify(b0));

    // 2. 통조림 공장: 스테이크 6 → 참치캔 1
    const c = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const P = g.harbor.packer;
      P.in.clear((m) => g.pools.release(m));
      P.out.clear((m) => g.pools.release(m));
      for (let i = 0; i < 6; i++) {
        const m = g.pools.steak(false);
        g.scene.add(m);
        P.feed(m);
      }
      g.simulate(3.5);
      return { out: P.out.count, kind: P.out.items[0] && P.out.items[0].userData.kind, src: P.source.kind, flag: P.source.flag };
    });
    check('Z5 통조림 공장: 스테이크 6장 → 참치캔(선반에서 집는 것도 참치캔 · 참치캔 깃발)', c.out >= 1 && c.kind === 'canbox' && c.src === 'canbox' && c.flag === 'canbox', JSON.stringify(c));

    // 3. 화물선은 문 뒤로 물러난다: 대 있던 배는 마저 싣고 떠나고(주문 배 통계 없음), 그 뒤로는 시계가 다 돼도 오지 않는다
    const cargo = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const H = g.harbor;
      const S = H.ship;
      S.state = 'off';
      S.root.visible = false;
      S.restore({ next: 30, open: { want: 4, tLeft: 30, aboard: [0] } });
      const moored = S.state === 'moored';
      const boats = g.stats.boats || 0;
      const rev = g.stats.revenue;
      for (let i = S.bed.count; i < S.want; i++) {
        const m = g.pools.take('canbox');
        g.scene.add(m);
        S.load(m);
      }
      const left = S.state;
      const paid = g.stats.revenue - rev;
      for (let i = 0; i < 80 && S.state !== 'off'; i++) g.simulate(0.25);
      S.t = 0;
      for (let i = 0; i < 40; i++) g.simulate(0.5);
      return { moored, left, paid, boats: (g.stats.boats || 0) - boats, state: S.state, visible: S.root.visible, want: H.crateWant() };
    });
    check('Z5 화물선: 문 때 대 있던 배는 마저 싣고 값을 내고 떠난다(주문 배 통계는 안 센다)', cargo.moored && cargo.left === 'leave' && cargo.paid > 0 && cargo.boats === 0, JSON.stringify(cargo));
    check('Z5 화물선: 5단계 문 뒤로는 시계가 다 돼도 다시 오지 않는다 · 선반에서 참치캔을 바라는 배가 없다', cargo.state === 'off' && !cargo.visible && cargo.want === 0, JSON.stringify(cargo));

    // 4. 고래 → 고래고기(천막) → 화덕(고기 1 → 스테이크 1, 발판) · 졸음
    const wh = await page.evaluate(([meat]) => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const W = g.whale;
      W.forceStart(false);
      // 다 이긴 것으로(줄다리기는 Z6이 본다): 이기는 순간을 바로 부른다
      W.state = 'tug';
      const whales = g.stats.whales;
      const money = g.money;
      const rev = g.stats.revenue;
      const heap0 = M.heap.count;
      W.beginSpout();
      g.simulate(3);
      const r = {
        meat: M.heap.count - heap0,
        whales: g.stats.whales - whales,
        pile: W.pile ? W.pile.total : 0,
        rev: g.stats.revenue - rev,
        money: g.money - money,
        catches: M.whaleCatches,
        trophy: W.trophy ? W.trophy.count : 0,
        plain: !!(W.view && W.view.w.plain),
        banner: window.__toasts.slice(-3).map((t) => t.join(' / ')),
      };
      // 화덕: 고기 3덩이를 넣고 발판에 서 있으면 스테이크 3
      const O = M.oven;
      for (let i = 0; i < 3; i++) O.sink.push(M.heap.stack.take());
      return r;
    }, [E.whaleMeat.meat]);
    check(`Z5 고래: 이기면 보물 대신 고래고기 ${E.whaleMeat.meat}덩이가 천막으로 · 보물 더미 없음 · 고기잡이 말('잡았어요') · 웃는 얼굴·소라 없음`, wh.meat === E.whaleMeat.meat && wh.whales === 1 && wh.pile === 0 && wh.catches === 1 && wh.trophy === 0 && wh.plain && wh.banner.some((t) => /잡았어요/.test(t) && /잡은 고래/.test(t)), JSON.stringify(wh));
    const ov = await page.evaluate(([px, pz]) => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const O = M.oven;
      const out0 = O.out.count;
      window.tunaDock.teleport(px, pz);
      for (let i = 0; i < 25; i++) {
        window.__move();
        g.simulate(0.2);
      }
      const made = O.out.count - out0;
      // 졸음: 조이스틱이 45초 동안 안 움직였으면 발판이 멈춘다
      for (let i = 0; i < 2; i++) O.sink.push(M.heap.stack.take());
      g.idleT = 60;
      const out1 = O.out.count;
      g.simulate(3);
      const dozed = O.out.count - out1;
      window.__move();
      for (let i = 0; i < 20; i++) {
        window.__move();
        g.simulate(0.2);
      }
      return { made, dozed, woke: O.out.count - out1, kind: O.out.items[0] && O.out.items[0].userData.kind };
    }, [N.press.x, N.press.z]);
    check('Z5 화덕: 발판에 서면 고기 1 → 고래 스테이크 1 · 45초 넘게 가만히 있으면 졸고 멈춘다', ov.made === 3 && ov.kind === 'whalesteak' && ov.dozed === 0 && ov.woke === 2, JSON.stringify(ov));
    // 발판은 한 번에 handPer접시(발판 1초 ≥ 요리사 1초) · 봇은 배가 고래 스테이크를 바라는데 꺼내는 칸에 모자라면 화덕 손일부터
    const hp = await page.evaluate(([px, pz, ix, iz]) => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const O = M.oven;
      const bot = g.autopilot;
      O.out.clear((m) => g.pools.release(m));
      for (let i = 0; i < 4; i++) O.sink.push(M.heap.stack.take());
      g.simulate(0.5);
      window.tunaDock.teleport(ix, iz);
      const prep = M.ovenPrep(bot, 4);
      const enough = M.ovenPrep(bot, 0);
      window.tunaDock.teleport(px, pz);
      const out0 = O.out.count;
      for (let i = 0; i < 15; i++) {
        window.__move();
        g.simulate(0.2);
      }
      const made = O.out.count - out0;
      window.tunaDock.teleport(ix, iz);
      g.simulate(0.3);
      return { prep: prep && prep.why, enough, made, cookless: !O.cook };
    }, [N.press.x, N.press.z, N.ovenInStand[0], N.ovenInStand[1]]);
    check('Z5 화덕(F18): 손과 요리사 모두 초당 1.5접시', hp.made === 4 && E.grill.handPer === 1.5 && E.grill.cookPer === 1.5, JSON.stringify(hp));
    check('Z5 봇(F18): 배가 고래 스테이크를 바라는데 꺼내는 칸이 비었으면 화덕 발판부터(요리사 전)', hp.cookless && hp.prep === 'nPress' && hp.enough === null, JSON.stringify(hp));

    // 5. 바다 건너 손님 배: 배마다 한 종류 · 그 배의 칸에서만 실린다 · 성공(×2 + 팁) · 실패(실은 만큼)
    const fl = await page.evaluate(([N_HUB, loadStand, bStand, cStand, warn]) => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const H = g.harbor;
      g.unlock('fleet', false);
      const F = M.fleet;
      const O = M.oven;
      // 고래 스테이크가 넉넉하면 배 B도 온다
      while (O.out.count < 12) O.out.add(g.pools.take('whalesteak'), { instant: true });
      M.everMeat = true;
      g.eventEnd.key = null;
      window.tunaDock.teleport(N_HUB[0], N_HUB[1]);
      F.t = 0;
      for (let i = 0; i < 30 && F.state === 'off'; i++) {
        window.__move();
        g.simulate(0.2);
      }
      const warned = F.state === 'warn';
      for (let i = 0; i < (warn + 2) * 5 && F.state !== 'live'; i++) g.simulate(0.2);
      const live = F.state === 'live';
      const need = F.need;
      const kinds = F.ships.map((s) => Object.keys(s.order).join('+'));
      const ships = F.ships.filter((s) => s.md.root.visible).length;
      const zones = F.sinks.map((s) => [s.zone.x0, s.zone.z0, s.stand[0], s.stand[1]]);
      const flags = F.sinks.map((s) => (typeof s.flag === 'function' ? s.flag() : s.flag).join('+'));
      const rev = g.stats.revenue;
      const pile0 = M.pierCash.total;
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      // 참치캔을 들고 배 B 칸(고래 스테이크)에 서면 안 실리고, 배 A 칸(옛 화물선 싣는 칸)에 서면 배 A로 실린다
      const can = g.pools.take('canbox');
      c.add(can, { instant: true });
      window.tunaDock.teleport(...bStand);
      for (let i = 0; i < 4; i++) g.interact(0.1);
      const wrongZone = c.count === 1 && !(F.ships[0].got.canbox > 0);
      window.tunaDock.teleport(...loadStand);
      const step = M.eventStep();
      const targeted = step.at[0] === loadStand[0] && step.at[1] === loadStand[1];
      const staged = H.pallet ? H.pallet.stack.count : 0;
      g.interact(0.2);
      const loaded = F.ships[0].got.canbox === 1 && (H.pallet ? H.pallet.stack.count : 0) === staged && c.count === 0;
      // 고래 스테이크는 배 B 칸에서 배 B로
      const st = O.out.take();
      g.scene.add(st);
      c.add(st, { instant: true });
      window.tunaDock.teleport(...bStand);
      g.interact(0.2);
      const loadedB = F.ships[1].got.whalesteak === 1 && c.count === 0;
      window.tunaDock.teleport(...N_HUB);
      let base = g.dishPrice(can) + g.dishPrice(st);
      for (const s of F.ships) for (const k of Object.keys(s.order)) for (let i = s.got[k] || 0; i < s.order[k]; i++) {
        const m = g.pools.take(k);
        g.scene.add(m);
        base += g.dishPrice(m);
        F.load(m);
      }
      g.simulate(0.5);
      const paid = g.stats.revenue - rev;
      const ok = { warned, live, need, kinds, ships, paid, base, port: g.tierMult('port'), fleets: g.stats.fleets, pile: M.pierCash.total - pile0, state: F.state, zones, flags };
      // 둘째: 고래 스테이크가 없으면 배 B는 오지 않고, 조금만 싣고 시간을 넘기면 실은 만큼 제값
      for (let i = 0; i < 100 && F.state !== 'off'; i++) g.simulate(0.2);
      O.out.clear((m) => g.pools.release(m));
      M.heap.stack.clear((m) => g.pools.release(m));
      M.heap.backlog = 0;
      O.in.clear((m) => g.pools.release(m));
      g.eventEnd.key = null;
      F.t = 0;
      for (let i = 0; i < 30 && F.state === 'off'; i++) {
        window.__move();
        g.simulate(0.2);
      }
      for (let i = 0; i < (warn + 2) * 5 && F.state !== 'live'; i++) g.simulate(0.2);
      const noB = { came: F.ships.map((s) => s.came), visible: F.ships.map((s) => s.md.root.visible), need: F.need, flags: F.sinks.map((x) => x.flag().join()), refuse: F.sinks[1].refuse('whalesteak') };
      const rev2 = g.stats.revenue;
      const pile2 = M.pierCash.total;
      let base2 = 0;
      for (let i = 0; i < 2; i++) {
        const m = g.pools.take('canbox');
        g.scene.add(m);
        base2 += g.dishPrice(m);
        F.load(m);
      }
      F.tLeft = 0.15;
      g.ui.headless = false;
      g.simulate(0.25);
      g.ui.headless = true;
      const sub = document.querySelector('#ebanner span');
      const leaveSub = sub.hidden ? null : sub.textContent;
      const miss = { paid: g.stats.revenue - rev2, pile: M.pierCash.total - pile2, expect: base2 * g.tierMult('port'), missed: g.stats.fleetsMissed || 0, state: F.state, leaveSub, payAgain: F.serialize().bed !== undefined };
      return { ok, noB, miss, wrongZone, targeted, loaded, loadedB };
    }, [N.hub, HARBOR.loadStand, N.fleetB.stand, N.fleetC.stand, E.fleet.warn]);
    const flExpect = fl.ok.base * fl.ok.port * E.fleet.payMult + E.fleet.tip;
    check(`Z5 손님 배: 허브 곁에서 움직이면 예고 ${E.fleet.warn}초 → 배 셋(참치캔 · 고래 스테이크 · 모둠, 배마다 한 종류)이 와서 머문다`, fl.ok.warned && fl.ok.live && fl.ok.ships === 3 && fl.ok.kinds.join(',') === 'canbox,whalesteak,moduum' && fl.ok.need === E.fleet.wants.canbox[0] + E.fleet.wants.whalesteak[0] + E.fleet.wants.moduum[0], JSON.stringify(fl.ok));
    check('Z5 손님 배: 싣는 칸이 셋으로 따로(배 A는 옛 화물선 싣는 칸) · 칸마다 그 배의 음식 깃발', fl.ok.zones[0][2] === HARBOR.loadStand[0] && fl.ok.zones[1][2] === N.fleetB.stand[0] && fl.ok.zones[2][2] === N.fleetC.stand[0] && fl.ok.flags.join(',') === 'canbox,whalesteak,moduum', JSON.stringify(fl.ok));
    check('Z5 손님 배: 그 배의 칸에서만 실린다(참치캔은 배 B 칸에서 안 실리고 배 A 칸에서 실린다 · 고래 스테이크는 배 B 칸) · 안내가 배 A 칸을 가리킨다', fl.wrongZone && fl.targeted && fl.loaded && fl.loadedB, JSON.stringify({ wrongZone: fl.wrongZone, targeted: fl.targeted, loaded: fl.loaded, loadedB: fl.loadedB }));
    check(`Z5 손님 배: 다 채우면 ×${E.fleet.payMult} + 팁(왕실 항구 등급만, 왕관 등대 빛 없음) · 부두 돈다발 · 손님 배 만족 +1`, fl.ok.fleets === 1 && Math.abs(fl.ok.pile - flExpect) <= Math.max(2, flExpect * 0.01) && fl.ok.paid >= fl.ok.pile - 2, JSON.stringify({ ...fl.ok, flExpect }));
    check('Z5 손님 배: 고래 스테이크를 마련할 수 없으면 배 B는 오지 않는다(온 배만 센다 · 배 B 칸 깃발 없음 · "이번에는 배 B가 안 왔어요")', fl.noB.came.join(',') === 'true,false,true' && fl.noB.visible[1] === false && fl.noB.need === E.fleet.wants.canbox[1] + E.fleet.wants.moduum[1] && fl.noB.flags.join('|') === 'canbox||moduum' && fl.noB.refuse === '이번에는 배 B가 안 왔어요', JSON.stringify(fl.noB));
    check('Z5 손님 배: 못 채우면 실은 만큼 제값 · 놓친 손님 배 +1 · 떠나는 배 짐은 다시 저장하지 않는다', fl.miss.missed === 1 && !fl.miss.payAgain && Math.abs(fl.miss.pile - fl.miss.expect) <= Math.max(2, fl.miss.expect * 0.01), JSON.stringify(fl.miss));
    check("Z5 손님 배: 놓치면 배너가 무엇이 모자랐는지 말한다('참치캔 n개가 모자랐어요')", /^(참치캔|모둠|고래 스테이크) \d+개가 모자랐어요/.test(fl.miss.leaveSub || ''), JSON.stringify(fl.miss.leaveSub));

    // 5-2. 손님 배 pity · 고래 스테이크 몫 · 고래 수레 · 손 운반 · 화덕 요리사
    const kp = await page.evaluate(([hub, keepMin, pityAfter]) => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const F = M.fleet;
      const O = M.oven;
      const P = g.mods.party;
      const c = g.player.carry;
      const release = (m) => g.pools.release(m);
      const fill = (stack, n, kind = 'whalesteak') => {
        while (stack.count < n) stack.add(g.pools.take(kind), { instant: true });
      };
      const came = () => F.ships.map((s) => s.came);
      for (const s of [M.heap.stack, O.in, O.out, c]) s.clear(release);
      M.heap.backlog = 0;
      O.state = 'idle';
      O.batch = 0;
      const ever = M.everMeat;
      M.everMeat = false;
      F.needFor();
      const before = came();
      M.everMeat = true;
      F.needFor();
      const empty = came();
      fill(O.in, 4, 'whalemeat');
      M.heap.add(20, null, true);
      const soon = M.steakAvailable(0.1);
      F.needFor();
      const after = came();
      O.in.clear(release);
      M.heap.stack.clear(release);
      M.heap.backlog = 0;

      // pity: 손님 배 만족 1번 뒤 내리 pityAfter번 놓치면 사다리 한 칸 아래(참치캔·모둠), 첫 칸 아래로는 안 내린다
      const fl0 = g.stats.fleets;
      const mr0 = F.missRun;
      const ladder = () => [F.ships[0].order.canbox, F.ships[2].order.moduum];
      g.stats.fleets = 1;
      F.missRun = 0;
      F.needFor();
      const plain1 = ladder();
      F.missRun = pityAfter;
      F.needFor();
      const pity1 = ladder();
      g.stats.fleets = 0;
      F.needFor();
      const pity0 = ladder();
      g.stats.fleets = fl0;
      F.missRun = mr0;
      M.everMeat = ever;
      for (const s of F.ships) {
        s.order = {};
        s.got = {};
        s.came = false;
      }
      for (let i = 0; i < 80 && F.state !== 'off'; i++) g.simulate(0.25);
      F.t = 1e9;
      window.tunaDock.teleport(hub[0], hub[1]);
      const drop = P.whaleSink();
      const win = drop.key;
      // 다음 손님 배 몫(쉬는 동안 늘 남긴다: 첫 고래 전에는 0)
      const fn = M.fleetNext();
      M.everMeat = false;
      const fn0 = M.fleetNext();
      M.everMeat = true;
      // 손님 배 몫을 남겨도 꽉 찬 화덕에서는 수레가 출발한다(고래 부두 → 다리 → 캠프 문 → 왕의 길)
      win.clear(release);
      fill(O.out, O.out.capacity);
      const k0 = M.steakKeep();
      const push = drop.push;
      let moved = 0;
      drop.push = (m) => { push(m); moved++; };
      g.unlock('whalecart', false);
      g.simulate(30);
      drop.push = push;
      const kept = O.out.count;
      // 예고(오는 동안)부터 배 B 몫을 센다(그때는 다음 배 몫 대신 실을 수): 하나만 바라도 적어도 keepMin
      const st = F.state;
      F.state = 'warn';
      F.ships[1].order = { whalesteak: 4 };
      F.ships[1].came = true;
      const kw = M.steakKeep();
      F.ships[1].order = { whalesteak: 1 };
      const k1 = M.steakKeep();
      F.ships[1].order = {};
      F.ships[1].came = false;
      F.state = st;
      // 수레 받는 곳 바꾸기: setCartTarget(fn)이 정한 곳이 먼저, null이면 ㄷ 동쪽 막대
      const tray = { kind: 'whalesteak', key: win, zone: drop.zone, stand: [1, 1], canAccept: () => true, push: () => {} };
      M.setCartTarget(() => tray);
      const target = M.cartSink() === tray;
      M.setCartTarget(() => null);
      const back = M.cartSink() === drop;
      M.setCartTarget(null);

      // 가판이 가득 차면 집지 않고, 두 자리만 나면 두 접시를 든다. 그 사이 가판과 화덕이 차도 여분을 돌려놓는다.
      const cart = M.cart;
      M.cart = null;
      window.tunaDock.teleport(...O.source.stand);
      c.clear(release);
      const interact = () => { for (let i = 0; i < 12; i++) g.interact(0.1); };
      fill(O.out, O.out.capacity);
      fill(win, win.capacity);
      interact();
      const full = c.countOf('whalesteak');
      release(win.take());
      release(win.take());
      interact();
      const picked = c.countOf('whalesteak');
      fill(win, win.capacity);
      fill(O.out, O.out.capacity);
      interact();
      const returned = c.countOf('whalesteak') === 0 && O.out.count === O.out.capacity + picked;
      while (O.out.count > k0) release(O.out.take());
      win.clear(release);
      interact();
      const reserved = c.countOf('whalesteak') === 0 && O.out.count === k0;
      c.clear(release);
      M.cart = cart;

      // 화덕 요리사: 사람 없이 고기 깔판 → 넣는 칸 → 굽기. 꺼내는 칸을 비우고 잰다.
      window.tunaDock.teleport(...hub);
      O.out.clear(release);
      const outStart = O.out.count;
      g.unlock('whalecook', false);
      g.simulate(0.3);
      win.clear(release);
      M.heap.add(30, null, true);
      const made0 = M.made;
      const heap0 = M.heap.count;
      g.simulate(60);
      return { before, empty, after, soon, plain1, pity1, pity0, fn, fn0, k0, kept, moved, kw, k1, target, back, full, picked, returned, reserved, outStart, cook: !!O.cook, baked: M.made - made0, heapUsed: heap0 - M.heap.count, keepMin };
    }, [N.hub, E.grill.keepMin, E.fleet.pity.after]);
    const W = E.fleet.wants;
    check(`Z5 손님 배 pity: 내리 ${E.fleet.pity.after}번 놓치면 참치캔·모둠 사다리 ${E.fleet.pity.less}칸 아래(${W.canbox[1]} → ${W.canbox[0]}), 첫 칸 아래로는 안 내린다`, kp.plain1[0] === W.canbox[1] && kp.plain1[1] === W.moduum[1] && kp.pity1[0] === W.canbox[1 - E.fleet.pity.less] && kp.pity1[1] === W.moduum[1 - E.fleet.pity.less] && kp.pity0[0] === W.canbox[0] && kp.pity0[1] === W.moduum[0], JSON.stringify(kp));
    check('Z5 배 B: 첫 고래 전·재고 소진 후에는 오지 않고, 시간 안에 구울 고기가 있으면 온다', [kp.before, kp.empty].every((r) => r[0] && !r[1] && r[2]) && kp.after[1] && kp.soon === 0, JSON.stringify({ before: kp.before, empty: kp.empty, after: kp.after, soon: kp.soon }));
    // 수레가 남기는 수 = 손님 배 몫 + 가득 찬 화덕에서 한 짐 뒤 남는 자리만큼의 여분(E.cart.buffer까지)
    const cartKeep = kp.k0 + Math.min(E.cart.buffer, Math.max(0, E.grill.outCap - E.cart.carry - kp.k0));
    check('Z5 고래 수레: 가득 찬 화덕에서 출발해 ㄷ 동쪽 막대로 나르고 다음 손님 배 몫을 남긴다 · 예고부터는 배 B 몫(적어도 keepMin)', kp.fn === W.whalesteak[1] && kp.fn0 === 0 && kp.k0 === kp.fn && kp.kept === cartKeep && kp.moved === E.grill.outCap - kp.kept && kp.kw === 4 && kp.k1 === kp.keepMin, JSON.stringify({ ...kp, cartKeep }));
    check('Z5 고래 수레(계약 C5): setCartTarget이 정한 곳이 먼저, null이면 ㄷ 동쪽 막대', kp.target && kp.back, JSON.stringify({ target: kp.target, back: kp.back }));
    check('Z5 고래 스테이크 손 운반: 가판 빈자리만큼만 들고, 여분은 화덕에 반환하며, 배 몫은 남긴다', kp.full === 0 && kp.picked === 2 && kp.returned && kp.reserved, JSON.stringify({ full: kp.full, picked: kp.picked, returned: kp.returned, reserved: kp.reserved }));
    check('Z5 화덕 요리사(F18): 손 없이 고기 깔판에서 넣는 칸을 채워 1분에 고래 한 마리(고기 30) 넘게 굽는다(꺼내는 칸을 비우고 잰다)', kp.cook && kp.outStart === 0 && kp.baked >= 30 && kp.heapUsed >= 30, JSON.stringify(kp));

    // 6. 남은 5단계 해금을 다 사도 예외 없음 · 끝 꾸밈 · 참치 나라의 날 · 고래 감개가 고기를 더 준다
    const fin = await page.evaluate((ids) => {
      const g = window.tunaDock.game;
      const bad = [];
      for (const id of ids.filter((x) => !g.unlocked.has(x))) {
        try {
          g.unlock(id, true);
          g.simulate(0.3);
        } catch (e) {
          bad.push(id + ':' + e.message);
        }
      }
      g.simulate(3);
      const M = g.mods.nation;
      const h0 = M.heap.count;
      M.whaleMeat(false, null);
      const meat = M.heap.count - h0;
      M.whaleCatches--;
      const r = { bad, hook: g.hookErrors || 0, cook: !!M.oven.cook, cart: !!M.cart, tower: !!M.tower, winch: g.unlocked.has('whalewinch'), meat, flags: M.flags.n };
      g.unlock('nationday', false);
      g.simulate(1);
      r.decor = M.decorK;
      r.gold = M.goldTo;
      r.done = g.stageDone(5);
      return r;
    }, S5);
    check('Z5 해금: 남은 5단계 해금을 사도 예외 없음 · 요리사·수레·망루·감개 · 참치 나라의 날 꾸밈(등대 금빛)', fin.bad.length === 0 && fin.hook === 0 && fin.cook && fin.cart && fin.tower && fin.winch && fin.decor === 3 && fin.gold === 1 && fin.done, JSON.stringify(fin));
    check(`Z5 고래 감개: 고래고기 ${E.whaleMeat.meat} → ${Math.round(E.whaleMeat.meat * E.whaleMeat.rope)}덩이(큰 밧줄을 합쳤다)`, fin.meat === Math.round(E.whaleMeat.meat * E.whaleMeat.rope), JSON.stringify(fin));
    // 7. 고래 부두: 왕의 길에서 다리를 건너 고기 칸·화덕 넣는 칸·화덕 발판(가운데에도 선다)·꺼내는 칸까지 걸어서 닿는다(화덕 요리사를 써도).
    // 칸 사이(서는 자리)는 2.5 m 넘게, 발판은 넣는 칸·꺼내는 칸에서 2 m 넘게. 칸마다 음식 깃발이 선다. 옛 고래 마당 자리는 빈 바닥
    const reach = await page.evaluate(([N]) => {
      const g = window.tunaDock.game;
      const cs = 0.25;
      const [X0, X1, Z0, Z1] = [-23, 4, -6, 6.5];
      const nx = Math.round((X1 - X0) / cs) + 1;
      const nz = Math.round((Z1 - Z0) / cs) + 1;
      const seen = new Uint8Array(nx * nz);
      const ok = (i, j) => g.walkable(X0 + i * cs, Z0 + j * cs, 0.38);
      const si = Math.round((-2 - X0) / cs);
      const sj = Math.round((0 - Z0) / cs);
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
      const near = (x, z, rad = 0.3) => {
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (seen[j * nx + i] && Math.hypot(X0 + i * cs - x, Z0 + j * cs - z) <= rad) return true;
        return false;
      };
      const M = g.mods.nation;
      g.simulate(0.5);
      const F = g.foodFlags;
      const flagOf = (o) => {
        const f = F.list.find((x) => x.src === o);
        return f ? f.kinds.join('+') : null;
      };
      const oldYard = g.walkable(-7.0, -2.8, 0.38);
      return {
        cook: !!M.oven.cook,
        start: ok(si, sj),
        heap: near(...N.heapStand),
        ovenIn: near(...N.ovenInStand),
        press: near(N.press.x, N.press.z),
        pressMid: g.walkable(N.press.x, N.press.z, 0.38),
        ovenOut: near(...N.ovenOutStand),
        oldYard,
        flags: { meat: flagOf(M.heap.source), ovenIn: flagOf(M.oven.sink), ovenOut: flagOf(M.oven.source), fleet: M.fleet.sinks.map(flagOf) },
      };
    }, [N]);
    const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const P5 = [N.press.x, N.press.z];
    const gaps = { meatIn: gap(N.heapStand, N.ovenInStand), inOut: gap(N.ovenInStand, N.ovenOutStand), meatOut: gap(N.heapStand, N.ovenOutStand), pressIn: gap(P5, N.ovenInStand), pressOut: gap(P5, N.ovenOutStand), AB: gap(HARBOR.loadStand, N.fleetB.stand), BC: gap(N.fleetB.stand, N.fleetC.stand) };
    check('Z5 고래 부두: 왕의 길에서 다리를 건너 고기 칸·화덕 넣는 칸·화덕 발판(가운데에도 선다)·꺼내는 칸까지 걸어서 닿는다(요리사를 써도) · 옛 고래 마당은 빈 바닥', reach.cook && reach.start && reach.heap && reach.ovenIn && reach.press && reach.pressMid && reach.ovenOut && reach.oldYard, JSON.stringify(reach));
    check('Z5 고래 부두: 서는 자리 사이 2.5 m 넘게(고기·넣는 칸·꺼내는 칸, 손님 배 칸) · 발판은 2 m 넘게', gaps.meatIn >= 2.5 && gaps.inOut >= 2.5 && gaps.meatOut >= 2.5 && gaps.AB >= 2.5 && gaps.BC >= 2.5 && gaps.pressIn >= 2 && gaps.pressOut >= 2, JSON.stringify(gaps));
    check('Z5 음식 깃발: 고기 칸 고래고기 · 화덕 넣는 칸 고래고기 · 꺼내는 칸 고래 스테이크 · 손님 배 칸 셋(참치캔·고래 스테이크·모둠)', reach.flags.meat === 'whalemeat' && reach.flags.ovenIn === 'whalemeat' && reach.flags.ovenOut === 'whalesteak' && reach.flags.fleet.join(',') === 'canbox,whalesteak,moduum', JSON.stringify(reach.flags));
    // 8. 봇이 배 주문을 모을 종류(fetchPick): 꺼내는 칸이 빈 종류(고래 스테이크)는 건너뛰고 쌓인 종류(모둠)를, 둘 다 있으면 한 번에 많이 실을 쪽을
    const pick = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const F = M.fleet;
      const T = g.mods.party && g.mods.party.table;
      if (!T) return { table: false };
      const put = (st, k, n) => {
        while (st.count < n) {
          const m = g.pools.take(k, false);
          g.scene.add(m);
          st.add(m, { instant: true });
        }
      };
      const prev = { state: F.state, s: F.ships.map((s) => ({ order: s.order, got: s.got })) };
      F.state = 'live';
      F.ships[0].order = {};
      F.ships[1].order = { whalesteak: 4 };
      F.ships[2].order = { moduum: 4 };
      for (const s of F.ships) s.got = {};
      M.oven.out.clear((m) => g.pools.release(m));
      T.out.clear((m) => g.pools.release(m));
      put(T.out, 'moduum', 3);
      const a = M.fetchPick(F);
      put(M.oven.out, 'whalesteak', 6);
      const b = M.fetchPick(F);
      F.state = prev.state;
      prev.s.forEach((x, i) => Object.assign(F.ships[i], x));
      return { table: true, empty: a && a.k, both: b && b.k };
    });
    check('Z5 봇: 배 주문은 꺼내는 칸이 빈 종류를 건너뛰고(고래 스테이크 0 → 모둠), 둘 다 있으면 한 번에 많이 실을 쪽(고래 스테이크 4 > 모둠 3)', pick.table && pick.empty === 'moduum' && pick.both === 'whalesteak', JSON.stringify(pick));
    // 9. 할 일 줄: 손님 배가 머무는 동안 배마다 남은 수와 그 음식 · 대왕 고래는 다리 · 고기가 있으면 고래 부두 · 할 것이 없으면 다음 고래·다음 손님 배 시각
    const todo = await page.evaluate((loadStand) => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const F = M.fleet;
      const O = M.oven;
      const W = g.whale;
      const rel = (m) => g.pools.release(m);
      for (const s of [M.heap.stack, O.in, O.out, g.player.carry]) s.clear(rel);
      M.heap.backlog = 0;
      const snap = () => M.todo().map((r) => `${r.kind || '-'}:${r.state}:${r.text}`);
      const prev = { state: F.state, tLeft: F.tLeft, s: F.ships.map((s) => ({ order: s.order, got: s.got, came: s.came })) };
      W.t = 95;
      F.t = 50;
      const idle = snap();
      F.state = 'live';
      F.tLeft = 40;
      F.ships[0].order = { canbox: 6 };
      F.ships[0].got = { canbox: 2 };
      F.ships[0].came = true;
      F.ships[1].order = {};
      F.ships[1].came = false;
      F.ships[2].order = { moduum: 4 };
      F.ships[2].got = {};
      F.ships[2].came = true;
      const live = M.todo();
      // 같은 말이 네댓 번 뜨지 않게: 상태 딱지는 시계만, 띠는 할 것만(수는 막대), 할 일 줄은 배마다 남은 수만
      const chip = F.statusText();
      const band = M.eventStep();
      const bandText = band ? band.text : null;
      const H = g.harbor;
      H.promote(false);
      const pallet = H.pallet;
      const shelf = H.packer.out;
      F.ships[2].order = {};
      shelf.clear(rel);
      pallet.stack.clear(rel);
      const empty = M.eventStep().at;
      pallet.stack.add(g.pools.take('canbox'), { instant: true });
      const staged = { ...M.eventStep() };
      shelf.add(g.pools.take('canbox'), { instant: true });
      const shelfFirst = M.eventStep().at === H.packer.source.stand;
      shelf.clear(rel);
      H.kind = 'crate';
      const wrongKind = M.eventStep().at;
      H.kind = 'canbox';
      window.tunaDock.teleport(...loadStand);
      pallet.update(0.1);
      const loaded = F.ships[0].got.canbox === 3 && pallet.stack.empty;
      F.ships[0].bed.clear(rel);
      F.state = prev.state;
      F.tLeft = prev.tLeft;
      prev.s.forEach((x, i) => Object.assign(F.ships[i], x));
      M.heap.add(12, null, true);
      const meat = snap();
      M.heap.stack.clear(rel);
      M.heap.backlog = 0;
      W.t = 1e9;
      F.t = 1e9;
      return { idle, chip, bandText, live: live.map((r) => ({ kind: r.kind, text: r.text, at: r.at, state: r.state, ratio: r.ratio })), meat, empty, staged, shelfFirst, wrongKind, loaded };
    }, HARBOR.loadStand);
    check('Z5 할 일 줄: 손님 배가 머무는 동안 온 배마다 한 줄(그 음식 · 남은 수 · 채운 몫)', todo.live.length === 2 && todo.live[0].kind === 'canbox' && /참치캔 4개 남음/.test(todo.live[0].text) && Math.abs(todo.live[0].ratio - 2 / 6) < 1e-6 && todo.live[1].kind === 'moduum' && todo.live.every((r) => r.state === 'event' && Array.isArray(r.at)), JSON.stringify(todo.live));
    check('Z5 손님 배 화면: 딱지는 남은 시간만(0:40) · 띠는 할 것만(수 없음) · 할 일 줄은 남은 수만(시계 없음)', todo.chip === '손님 배 0:40 남음' && !!todo.bandText && !/\d\/\d/.test(todo.bandText) && todo.live.every((r) => !/\d:\d\d/.test(r.text)), JSON.stringify({ chip: todo.chip, band: todo.bandText, rows: todo.live.map((r) => r.text) }));
    check('Z5 손님 배 A: 선반이 비고 깔판에 참치캔이 있으면 띠가 배 A 칸을 가리킨다', todo.empty === null && todo.wrongKind === null && todo.shelfFirst && todo.staged.at?.join() === HARBOR.loadStand.join() && /깔판 참치캔 · 배 A/.test(todo.staged.text) && todo.loaded, JSON.stringify(todo.staged));
    check("Z5 할 일 줄: 고기가 있으면 '고래 부두 · 고기 n덩이 → 화덕'(요리사가 있으면 흐린 줄) · 할 것이 없으면 '다음 고래 m:ss · 다음 손님 배 m:ss'", todo.meat.some((t) => /^whalemeat:(go|run):/.test(t) && /12덩이/.test(t)) && todo.idle.length === 1 && /다음 고래 1:35/.test(todo.idle[0]) && /다음 손님 배/.test(todo.idle[0]), JSON.stringify(todo));
    // 판 고래 스테이크·참치캔 수는 물건 수: 판매 소식의 셋째 값(연회 한 코스 = 상의 접시 수), 없으면 1, 팁(0)은 안 센다
    const cnt = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const w0 = g.stats.whalesteak || 0;
      const c0 = g.stats.canbox || 0;
      g.emit('sale', 'whalesteak', 1000, 8);
      g.emit('sale', 'whalesteak', 1000);
      g.emit('sale', 'whalesteak', 500, 0);
      g.emit('sale', 'canbox', 1000);
      g.emit('sale', 'canbox', 500, 0);
      return { whalesteak: (g.stats.whalesteak || 0) - w0, canbox: (g.stats.canbox || 0) - c0 };
    });
    check('Z5 통계: 판 고래 스테이크·참치캔은 판매 소식 수가 아니라 물건 수(한 상 8접시 = 8, 팁은 0)', cnt.whalesteak === 9 && cnt.canbox === 1, JSON.stringify(cnt));
    // 9-2. 손님 배가 미뤄지는 까닭(stagekit waitWhy): 어디서든 시작 · 안 움직이면 'idle' · 시계가 다 된 대왕 고래가 먼저('busy')
    const hold = await page.evaluate(([oven, movedIn]) => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const F = M.fleet;
      const W = g.whale;
      const T = window.tunaDock;
      const strip = () => M.todo().map((r) => r.text).join(' | ');
      W.t = 1e9;
      g.eventEnd.key = null;
      // 고래 부두(항구 허브에서 40 m 넘게)에서 움직이며 일해도 손님 배가 온다
      T.teleport(...oven);
      F.state = 'off';
      F.t = 0;
      for (let i = 0; i < 10 && F.state === 'off'; i++) {
        window.__move();
        g.simulate(0.2);
      }
      const far = F.state;
      F.toOff();
      g.simulate(0.1);
      g.eventEnd.key = null;
      // 안 움직이면 미뤄지고, 띠와 할 일 줄이 까닭을 말한다
      M.heap.add(3, null, true);
      g.idleT = movedIn;
      F.t = 0;
      g.simulate(0.2);
      const idle = { state: F.state, why: F.waitWhy(), todo: strip(), need: (M.finaleNeeds({ fleets: 4 }) || {}).text };
      const S = g.harbor.ship;
      const shipState = S.state;
      S.state = 'moored';
      const berth = strip();
      S.state = shipState;
      // 시계가 다 된 대왕 고래라도 큰 사건·쉼이 아닌 것(단계 끝 축하)에 막혀 있으면 손님 배는 기다리지 않는다(끝없이 밀리지 않게)
      g.idleT = 0;
      W.finalePending = () => true;
      W.t = 0;
      F.t = 0;
      for (let i = 0; i < 3 && F.state === 'off'; i++) {
        window.__move();
        g.simulate(0.2);
      }
      const stuck = { fleet: F.state, whale: W.state };
      F.toOff();
      g.simulate(0.1);
      // 시계가 다 된 대왕 고래가 쉼을 기다리면 손님 배도 기다리고, 쉼이 끝나면 고래가 먼저 온다(검사 판은 앞 단계 축하를 건너뛰어 그 막음을 끈다)
      W.finalePending = () => false;
      g.eventEnd.key = 'royal';
      g.eventEnd.at = g.stats.time - 20;
      W.t = 0;
      F.t = 0;
      window.__move();
      g.simulate(0.2);
      const busy = { why: F.waitWhy(), on: F.waitOn(), todo: strip() };
      for (let i = 0; i < 80 && W.state === 'off'; i++) {
        window.__move();
        g.simulate(0.2);
      }
      const after = { whale: W.state, fleet: F.state, stuck, todo: strip() };
      delete W.finalePending;
      // 4단계 문부터 2단계 화물선은 배너 없이 온다(뱃고동·딱지만)
      const H = g.harbor;
      let shipToast = null;
      if (H.ship) {
        const n0 = window.__toasts.length;
        const st0 = H.ship.state;
        H.ship.open();
        shipToast = window.__toasts.slice(n0).filter((t) => /선이 왔어요/.test(t[0])).length;
        H.ship.state = st0;
      }
      // 참치캔 선반에도 음식 깃발이 선다(손님 배 A 칸 깃발과 짝)
      g.simulate(0.3);
      const canFlag = (g.foodFlags.list.find((x) => x.src === H.packer.source) || { kinds: [] }).kinds.join('+');
      return { far, idle, berth, busy, after, shipToast, canFlag };
    }, [N.ovenOutStand, E.fleet.movedIn]);
    check('Z5 손님 배: 허브에서 멀리(고래 부두) 있어도 움직이고 있으면 온다', hold.far === 'warn', JSON.stringify(hold));
    check("Z5 손님 배: 안 움직이면 미뤄지고(waitWhy 'idle') 할 일 줄·끝 조건 띠가 '움직이면 손님 배가 와요'", hold.idle.state === 'off' && hold.idle.why === 'idle' && /움직이면 손님 배가 와요/.test(hold.idle.todo) && hold.idle.need === '움직이면 손님 배가 와요', JSON.stringify(hold.idle));
    check('Z5 할 일 줄: 화덕 요리사가 굽고 있어도 손님 배가 기다리는 까닭(움직임·화물선)을 말한다', /움직이면 손님 배가 와요.*화덕 요리사/.test(hold.idle.todo) && /화물선이 떠나면 손님 배가 와요.*화덕 요리사/.test(hold.berth), JSON.stringify([hold.idle.todo, hold.berth]));
    check("Z5 손님 배: 시계가 다 된 대왕 고래가 사건 자리를 먼저 갖는다(waitWhy 'busy' · '대왕 고래가 끝나면 손님 배가 와요' · 쉼 뒤 고래가 오고 배는 기다린다)", hold.busy.why === 'busy' && hold.busy.on === 'whale' && /대왕 고래가 끝나면 손님 배가 와요/.test(hold.busy.todo) && hold.after.whale !== 'off' && hold.after.fleet === 'off', JSON.stringify({ busy: hold.busy, after: hold.after }));
    check('Z5 할 일 줄: 고래 사냥 중에는 대왕 고래 때문에 기다린다는 말을 겹치지 않는다', /대왕 고래/.test(hold.after.todo) && !/끝나면 손님 배/.test(hold.after.todo) && hold.after.todo.split(' | ').length <= 3, hold.after.todo);
    check('Z5 손님 배: 대왕 고래가 사건 밖의 까닭(단계 끝 축하)으로 못 오면 손님 배는 기다리지 않는다', hold.after.stuck.fleet === 'warn' && hold.after.stuck.whale === 'off', JSON.stringify(hold.after.stuck));
    check('Z5 화물선: 4단계 문부터는 배너 없이 온다(뱃고동·딱지만)', hold.shipToast === null || hold.shipToast === 0, JSON.stringify(hold.shipToast));
    check('Z5 음식 깃발: 참치캔 선반(통조림 공장 꺼내는 칸)에 참치캔 깃발', hold.canFlag === 'canbox', JSON.stringify(hold.canFlag));
    check('Z5-1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 저장 → 다시 열기: 고기 더미·화덕 칸·손님 배가 그대로, 돈이 늘지 않는다. 옛 저장(없앤 해금·대 있던 여객선)은 값을 한 번 돌려받는다 ─────
  {
    const { ctx, page, errors } = await open('?nofx&fixed');
    await page.evaluate(() => localStorage.removeItem('tuna-camp-save-v1'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(TO5);
    const before = await page.evaluate(({ retired, perCrate, goldMult }) => {
      const g = window.tunaDock.game;
      const H = g.harbor;
      const S = H.ship;
      S.bed.clear((m) => g.pools.release(m));
      S.restore({ open: { want: 5, tLeft: 30, aboard: [0, 1] } });
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      const steak = g.pools.steak();
      const gui = g.pools.gui(true);
      for (const m of [steak, g.pools.crate(true), g.pools.crate(), gui]) c.add(m, { instant: true });
      H.packhand.carry.add(g.pools.crate(), { instant: true });
      H.crane.hold.add(g.pools.crate(), { instant: true });
      H.packer.out.add(g.pools.crate(), { instant: true });
      H.pallet.stack.add(g.pools.crate(true), { instant: true });
      g.addMoney(1e9);
      const value = H.cash.total;
      const money = g.money;
      g.unlock('nationgate', false);
      const settled = [H.cash.total - value, g.money - money, H.packhand.carry.countOf('crate'), H.crane.hold.countOf('crate'), H.pallet.stack.items.at(-1).userData.kind];
      const carry = c.items.map((m) => [m.userData.kind, m.userData.gold]);
      const carryInPlace = c.items[0] === steak && c.items[1] === gui && c.items.every((m) => m.parent === c.parent);
      const can = H.packer.out.take();
      const crateItem = { userData: { kind: 'crate' } };
      const crateBase = g.salePrice(crateItem, perCrate) + g.salePrice(crateItem, perCrate * goldMult);
      const oldCargoPay = Math.round(crateBase * g.tierMult('port'));
      const cargoPay = can ? Math.round((crateBase + g.dishPrice(can)) * g.tierMult('port')) : 0;
      if (can) S.sink.push(can);
      g.unlock('fleet', false);
      g.simulate(0.3);
      const M = g.mods.nation;
      M.whaleMeat(false, null);
      const O = M.oven;
      for (let i = 0; i < 4; i++) O.sink.push(M.heap.stack.take());
      // 새 부두 돈다발에 든 돈도 저장에 남는다(다시 열어도 사라지지 않는다)
      M.pierCash.addBill(250000, M.pierCash.group.position, 0, true);
      const piles = g.cashPiles().reduce((s, p) => s + p.total, 0);
      const saved = g.save();
      g.saveBlocked = true;
      // 옛 저장 꼴: 없앤 해금 넷과 대 있던 여객선(참치캔 3 · 고래 스테이크 1을 실었다)을 덧붙인 사본
      const d = JSON.parse(localStorage.getItem('tuna-camp-save-v1'));
      const old = JSON.parse(JSON.stringify(d));
      old.unlocked = [...old.unlocked, ...retired];
      old.harbor.ship.open.aboard = [0, 1];
      old.mods.nation.liners = [{ next: 12, open: { order: { canbox: 4, whalesteak: 2 }, got: { canbox: 3, whalesteak: 1, kimbap: 9 }, tLeft: 30 } }, null];
      old.mods.nation.boats = { trawler2: { s: 4, n: 10 } };
      old.mods.nation.ld = 3;
      const price = { canbox: g.dishPrice({ userData: { kind: 'canbox', gold: false } }), whalesteak: g.dishPrice({ userData: { kind: 'whalesteak', gold: false } }) };
      return { saved, old: JSON.stringify(old), heap: M.heap.count, inn: O.in.count + (O.state === 'bake' ? O.batch : 0), out: O.out.count, money: g.money, piles, pier: M.pierCash.total, price, fleet: !!M.fleet, carry, carryInPlace, settled, cargoPay, oldCargoPay };
    }, { retired: ['liner', 'canbelt', 'trawler3', 'nationport'], perCrate: ECON.ship.perCrate, goldMult: ECON.ship.goldMult });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const read = () => page.evaluate(() => {
      const g = window.tunaDock.game;
      g.ui.headless = true;
      const M = g.mods.nation;
      if (!M) return { mod: false };
      const O = M.oven;
      const piles = g.cashPiles().reduce((s, p) => s + p.total, 0);
      const bits = (stack) => stack.items.map((m) => [m.userData.kind, m.userData.gold]);
      return { mod: true, heap: M.heap.count, inn: O.in.count, out: O.out.count, money: g.money, piles, kind: g.harbor.kind, fleet: !!M.fleet, pier: M.pierCash.total, unlocked: [...g.unlocked], retired: g.retired, liners: M.liners === undefined, aboard: bits(g.harbor.ship.bed), carry: bits(g.player.carry) };
    });
    const after = await read();
    const cargoPaid = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const rev = g.stats.revenue;
      g.harbor.ship.finish(false);
      return g.stats.revenue - rev;
    });
    // 옛 저장을 넣고 다시 연다
    await page.evaluate((raw) => localStorage.setItem('tuna-camp-save-v1', raw), before.old);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const old = await read();
    const oldCargo = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const H = g.harbor;
      const S = H.ship;
      const cash = g.money + H.cash.total;
      const rev = g.stats.revenue;
      S.tLeft = 0.1;
      S.update(0.1, g.stats.time);
      return { state: S.state, paid: g.money + H.cash.total - cash, revenue: g.stats.revenue - rev };
    });
    const overflow = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const H = g.harbor;
      H.ship.bed.clear((m) => g.pools.release(m));
      const shelf = H.packer.out.count;
      const crates = g.pools.layers.gcrate.items.size;
      H.ship.restore({ open: { want: 1, tLeft: 30, aboard: [['crate', 1]] } });
      return { empty: H.ship.bed.empty, shelfSame: H.packer.out.count === shelf, released: g.pools.layers.gcrate.items.size === crates };
    });
    await page.evaluate(() => localStorage.removeItem('tuna-camp-save-v1'));
    check('Z5 저장: 다시 열면 고기 더미·화덕 칸·통조림 공장·손님 배가 그대로', before.saved && after.mod && after.heap === before.heap && after.inn === before.inn && after.out === before.out && after.kind === 'canbox' && after.fleet, JSON.stringify({ before: { ...before, old: undefined }, after }));
    check('Z5 저장: 다시 열어도 돈이 늘지 않는다(지갑 + 돈다발)', after.money + after.piles <= before.money + before.piles + 1, JSON.stringify({ b: [before.money, before.piles], a: [after.money, after.piles] }));
    check('Z5 저장: 다시 열어도 돈이 줄지 않는다(새 부두 돈다발 $250,000이 그대로)', after.money + after.piles >= before.money + before.piles - 1 && before.pier >= 250000 && after.pier === before.pier, JSON.stringify({ pier: [before.pier, after.pier], b: [before.money, before.piles], a: [after.money, after.piles] }));
    const settled = Math.round((3 + ECON.ship.goldMult) * ECON.ship.perCrate * ECON.kingdom.supply.port);
    check('Z5 문: 나르던 상자는 황금·왕실 항구 배율로 한 번 정산하고 선반·깔판 상자는 참치캔으로', before.carryInPlace && before.settled.join() === [settled, 0, 0, 0, 'canbox'].join() && JSON.stringify(before.carry) === '[["steak",false],["gui",true]]' && JSON.stringify(after.carry) === JSON.stringify(before.carry), JSON.stringify([before.settled, before.carry, after.carry]));
    check('Z5 화물선 저장: 다시 열어도 먼저 실은 상자와 나중에 실은 참치캔이 제값을 낸다', JSON.stringify(after.aboard) === '[["crate",false],["crate",true],["canbox",false]]' && cargoPaid === before.cargoPay, JSON.stringify({ aboard: after.aboard, cargoPaid, expected: before.cargoPay }));
    check('Z5 화물선 저장: 문 뒤의 옛 황금 표시는 상자로 읽고 시간이 다 되면 상자 값만 낸다', JSON.stringify(old.aboard) === '[["crate",false],["crate",true]]' && oldCargo.state === 'leave' && oldCargo.paid === before.oldCargoPay && oldCargo.revenue === before.oldCargoPay, JSON.stringify({ aboard: old.aboard, oldCargo, expected: before.oldCargoPay }));
    check('Z5 화물선 저장: 다 실은 배에서 선반이 받지 않는 상자는 버린다', overflow.empty && overflow.shelfSame && overflow.released, JSON.stringify(overflow));
    const refund = ECON.retired.liner + ECON.retired.canbelt + ECON.retired.trawler3 + ECON.retired.nationport;
    const linerPay = 3 * before.price.canbox + 1 * before.price.whalesteak;
    check('Z5 옛 저장: 없앤 해금(여객선·캔 컨베이어·어선 3호·나라 항구)은 값을 한 번 돌려받고 빠진다', old.mod && RETIRED.every((id) => !old.unlocked.includes(id)) && !!old.retired && old.retired.refund === refund && Math.abs(old.money - Math.min(after.money + refund, 1e15)) <= 1, JSON.stringify({ refund, money: [after.money, old.money], retired: old.retired }));
    check('Z5 옛 저장: 대 있던 여객선이 실은 것(참치캔 3 · 고래 스테이크 1)은 제값으로 한 번 부두 돈다발에 · 주문보다 많은 것·없는 종류는 버린다', Math.abs(old.pier - (after.pier + linerPay)) <= 1 && old.liners, JSON.stringify({ pier: [after.pier, old.pier], linerPay }));
    check('Z5-2: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  {
    const { ctx, page, errors } = await open('?nofx&fixed');
    await page.evaluate(TO5);
    const before = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.addMoney(1e9);
      g.unlock('nationgate', false);
      g.unlock('fleet', false);
      const M = g.mods.nation;
      const F = M.fleet;
      const shelf = g.harbor.packer.out;
      g.harbor.ship.state = 'off';
      F.start();
      const warnBed = F.serialize().bed;
      F.goLive();
      shelf.clear((m) => g.pools.release(m));
      const can = g.pools.take('canbox', true);
      shelf.add(can, { instant: true });
      F.load(shelf.take());
      const expected = Math.round(g.dishPrice(can) * g.tierMult('port'));
      const saved = g.save();
      g.saveBlocked = true;
      return { saved, hasWarnBed: warnBed !== undefined, expected, money: g.money, pier: M.pierCash.total, revenue: g.stats.revenue, sold: g.stats.canbox || 0, missed: g.stats.fleetsMissed || 0 };
    });
    const reload = async () => {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    };
    const read = () => page.evaluate(() => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const F = M.fleet;
      return { money: g.money, pier: M.pierCash.total, revenue: g.stats.revenue, sold: g.stats.canbox || 0, missed: g.stats.fleetsMissed || 0, shelf: g.harbor.packer.out.count, aboard: F.ships[0].bed.count, state: F.state };
    });
    await reload();
    const paid = await read();
    const saved = await page.evaluate(() => {
      const T = window.tunaDock;
      T.start();
      const saved = T.game.save();
      T.game.saveBlocked = true;
      return saved;
    });
    await reload();
    const again = await read();
    check('Z5 손님 배 저장: 예고에는 짐 칸을 적지 않고 실은 황금 참치캔은 다시 열면 제값으로 정산한다', before.saved && !before.hasWarnBed && paid.money === before.money && paid.pier === before.pier + before.expected && paid.revenue === before.revenue + before.expected && paid.sold === before.sold + 1 && paid.missed === before.missed + 1 && paid.state === 'off' && paid.aboard === 0 && paid.shelf === 0, JSON.stringify({ before, paid }));
    check('Z5 손님 배 저장: 정산하고 저장한 판은 다시 열어도 돈과 통계가 그대로다', saved && JSON.stringify(again) === JSON.stringify(paid), JSON.stringify({ paid, again }));
    const invalid = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const F = M.fleet;
      const start = M.pierCash.total;
      F.restore({ cut: true });
      F.restore({ cut: false, bed: { canbox: [1] } });
      const ignored = M.pierCash.total === start;
      const cap = F.orderCount('canbox', 0);
      const flags = ['1', ...Array(cap + 10).fill(1)];
      F.restore({ cut: true, miss: 0, bed: { canbox: flags, bogus: [1] } });
      const each = g.dishPrice({ userData: { kind: 'canbox', gold: true } });
      return { ignored, paid: M.pierCash.total - start, expected: Math.round((cap - 1) * each * g.tierMult('port')) };
    });
    check('Z5 손님 배 저장: 옛 저장과 이미 끝난 배에 돈을 얹지 않고 잘못된 짐과 주문을 넘는 짐은 버린다', invalid.ignored && invalid.paid === invalid.expected, JSON.stringify(invalid));
    const stock = await page.evaluate(({ meat, overflow, heapCap, pack }) => {
      const g = window.tunaDock.game;
      const M = g.mods.nation;
      const H = g.harbor;
      const P = H.packer;
      const fill = (s, kind) => s.refill(Array(s.space()).fill(0), kind);
      fill(P.in, 'steak');
      fill(P.out, 'canbox');
      fill(H.pallet.stack, 'canbox');
      const steaks = P.in.count;
      P.update(2);
      const blocked = P.in.count === steaks && steaks >= pack && P.state === 'idle';
      const R = g.kingdom.royal;
      const L = H.pallet;
      const release = (m) => g.pools.release(m);
      P.out.clear(release);
      L.stack.clear(release);
      P.out.refill([0, 0, 0], 'canbox');
      H.ship.state = M.fleet.state = 'off';
      g.eventNow = g.eventEnd.key = null;
      R.t = 0;
      R.update(0.1, 0);
      const waited = R.state === 'off' && R.t > 0;
      const prep = g.royalStep();
      const shortage = prep?.text === '왕실 행차 준비 · 참치캔 3/6' && prep?.at === P.source.stand;
      fill(P.out, 'canbox');
      fill(L.stack, 'canbox');
      const money = g.money;
      const cash = M.pierCash.total;
      M.restore({ meat: 120 });
      const loaded = [M.heap.stack.count, M.heap.backlog, g.money - money];
      g.unlocked.delete('whalewinch');
      M.whaleMeat(false, null);
      const paid = M.pierCash.total - cash;
      const wallet = g.money - money;
      const expected = Math.round(meat * overflow * g.dishPrice({ userData: { kind: 'whalesteak', gold: false } }));
      R.update(5, 0);
      const started = R.state === 'come';
      R.update(4, 0);
      const T = window.tunaDock;
      const c = g.player.carry;
      c.clear((m) => g.pools.release(m));
      H.pallet = null;
      const srcI = g.sources.indexOf(L.source);
      g.sources.splice(srcI, 1);
      const shelf = g.royalStep()?.at?.join() === H.packer.source.stand.join();
      g.alwaysPresent = true;
      g.autopilot.buyable = () => [];
      const bot = g.autopilot.decide();
      const botShelf = bot.x === H.packer.source.stand[0] && bot.z === H.packer.source.stand[1];
      const owed = R.owed('canbox');
      const F = M.fleet;
      const A = F.ships[0];
      A.order = { canbox: owed + 4 };
      A.got = {};
      A.bed.clear(release);
      c.refill(Array(owed + 2).fill(0), 'canbox');
      F.state = 'live';
      T.teleport(...F.sinks[0].stand);
      for (let i = 0; i < 3; i++) g.dropOne();
      const fleetKept = A.bed.count === 2 && c.countOf('canbox') === owed;
      F.state = 'off';
      const S = H.ship;
      S.bed.clear(release);
      S.want = owed + 4;
      S.state = 'moored';
      c.refill([0, 0], 'canbox');
      T.teleport(...S.sink.stand);
      for (let i = 0; i < 3; i++) g.dropOne();
      const cargoKept = S.bed.count === 2 && c.countOf('canbox') === owed;
      S.state = 'off';
      c.clear(release);
      H.pallet = L;
      g.sources.splice(srcI, 0, L.source);
      T.teleport(...L.source.stand);
      for (let i = 0; i < 15; i++) g.interact(0.1);
      const fromPallet = c.countOf('canbox');
      T.teleport(...H.packer.source.stand);
      for (let i = 0; i < 15; i++) g.interact(0.1);
      const held = c.countOf('canbox');
      T.teleport(...g.kingdom.serveSpot());
      for (let i = 0; i < held; i++) R.update(0.26, 0);
      return { blocked, loaded, paid, expected, wallet, cap: M.heap.stack.count, backlog: M.heap.backlog, heapCap,
        royal: { waited, shortage, started, shelf, botShelf, fleetKept, cargoKept, fromPallet, held, delivered: R.got } };
    }, { ...E.whaleMeat, pack: ECON.packer.pack });
    check('Z5: 선반·깔판이 차면 공장이 스테이크를 쓰지 않는다', stock.blocked, JSON.stringify(stock));
    check('Z5: 옛 고기는 돈 없이 밀린 몫으로, 새 고래의 넘친 고기만 바로 판매한다',
      stock.loaded.join() === `${stock.heapCap},${120 - stock.heapCap},0` && stock.cap === stock.heapCap && stock.backlog === 120 - stock.heapCap && stock.paid === stock.expected && stock.wallet === 0, JSON.stringify(stock));
    const royal = stock.royal;
    check('Z5: 부족한 참치캔 수와 선반을 안내하고, 깔판이 없어도 봇이 선반을 찾는다',
      royal.waited && royal.shortage && royal.started && royal.shelf && royal.botShelf, JSON.stringify(royal));
    check('Z5: 두 배는 왕실 몫을 남기고, 깔판과 선반의 캔은 왕에게 배달된다',
      royal.fleetKept && royal.cargoKept && royal.fromPallet === ECON.core.pallet.cap && royal.held === ECON.kingdom.royalMenus[5].dishes.canbox && royal.delivered === royal.held,
      JSON.stringify(royal));
    check('Z5 손님 배 저장: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 10. 동작 줄이기: 문을 사도 화면이 비추지 않는다(쇼케이스 없음), 에러 없음 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.evaluate(TO5);
    const r = await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.reduceMotion = true;
      g.showcase = null;
      g.addMoney(1e9);
      g.unlock('nationgate', true);
      g.simulate(2);
      return { show: g.showcase, mod: !!g.mods.nation, hook: g.hookErrors || 0 };
    });
    check('Z5 동작 줄이기: 문을 사도 화면을 끌어가지 않는다 · 모듈 오류 없음', !r.show && r.mod && r.hook === 0, JSON.stringify(r));
    check('Z5-3: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // ───── 11. 문 뒤 첫 줄: 4·5·6단계 문을 산 뒤 20초 동안 띠에 그 단계 첫 줄(STAGES first)이 큰 글씨로 뜨고, 돈이 넉넉해도
  // 1분까지는 첫 손일 안내가 '…설치하러 가요'보다 먼저, 그 뒤로는 보통 안내(살 패드)로 돌아간다. 화살표가 새 돈 자리를 가리킨다 ─────
  for (const n of [4, 5, 6]) {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const S = STAGES[n - 1];
    const r = await page.evaluate(
      ({ n, door }) => {
        const T = window.tunaDock;
        const g = T.game;
        g.ui.headless = true;
        T.start();
        g.tut = 4;
        T.jump(n);
        g.alwaysPresent = true;
        // 주문 썰매는 4단계 문부터 쉰다(이 검사는 띠만 본다)
        for (const x of [g.whale, g.tide, g.giant, g.kingdom && g.kingdom.royal, g.orders]) if (x) x.t = 1e9;
        if (g.whale) g.whale.gated = false;
        for (const m of g.modList()) for (const d of [m.partyTime, m.fleet, m.tasting]) if (d) d.t = 1e9;
        g.firsts.add('choice');
        g.simulate(0.5);
        g.addMoney(1e9);
        g.unlock(door, true);
        // 5단계 문은 40초 뒤 첫 고래를 부른다: 이 검사는 띠만 본다(고래 안내가 앞선다)
        if (g.whale) g.whale.t = 1e9;
        const row = () => {
          const a = g.arrow;
          return { t: +(g.stats.time - t0).toFixed(1), text: g.ui.goalShown, teach: !!g.ui.goalTeach, arrow: a.visible ? [+a.position.x.toFixed(1), +a.position.z.toFixed(1)] : null };
        };
        const t0 = g.stats.time;
        const out = {};
        for (const [at, k] of [[3, 'a'], [15, 'b'], [35, 'c'], [55, 'd'], [75, 'e']]) {
          g.simulate(at - (g.stats.time - t0));
          out[k] = row();
        }
        return out;
      },
      { n, door: S.door },
    );
    const buy = (x) => /설치하러 가요|패드에 멈춰 서요/.test(x.text || '');
    check(`Z5 첫 줄 ${n}단계: 문 뒤 3초·15초 띠가 첫 줄(큰 글씨)`, r.a.text === S.first && r.a.teach && r.b.text === S.first && r.b.teach, JSON.stringify([r.a, r.b]));
    check(`Z5 첫 줄 ${n}단계: 문 뒤 1분까지는 돈이 넉넉해도 '설치하러 가요'가 아닌 첫 손일 안내(큰 글씨), 화살표가 있다`, !buy(r.c) && !buy(r.d) && r.c.teach && !!r.a.arrow && !!r.c.arrow, JSON.stringify([r.c, r.d]));
    check(`Z5 첫 줄 ${n}단계: 1분 뒤에는 보통 안내(살 패드)로 돌아간다`, buy(r.e), JSON.stringify(r.e));
    check(`Z5 첫 줄 ${n}단계: 콘솔 에러 없음`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // ───── 12. 폰 HUD: 4~6단계 판(late)은 딱지가 많아도 두 줄까지, '1분에 $'와 사건·화물선 딱지는 보이는 두 줄 안. 1~3단계 판(late 없음)은 그대로 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate(async () => {
      const T = window.tunaDock;
      const g = T.game;
      T.start();
      T.freeze(true);
      if (document.fonts) await document.fonts.ready;
      const st = document.getElementById('status');
      const all = { rate: '1분에 $5,413,400', order: '주문 0/40 · 3:41', gourmet: '미식가 1명 · 덮밥!', tide: '참치 떼 0:12', giant: '대왕 참치가 와요', tour: '관광객이 몰려와요 · 0:33', ship: '화물선 3/14 · 1:13', ev5: '손님 배 9/26 · 1:02', whale: '대왕 고래가 와요' };
      const measure = async (late) => {
        g.ui.setStatus({ ...all, late });
        await new Promise((res) => setTimeout(res, 120));
        const box = st.getBoundingClientRect();
        const seen = (id) => {
          const b = document.getElementById(id).getBoundingClientRect();
          return b.height > 0 && b.top >= box.top - 1 && b.bottom <= box.bottom + 1;
        };
        const rows = new Set([...st.children].filter((c) => !c.hidden).map((c) => Math.round(c.getBoundingClientRect().top))).size;
        return { h: Math.round(box.height), w: window.innerWidth, rows, rate: seen('rate'), ev: seen('chip-ev5'), ship: seen('chip-ship'), order: seen('chip-order') };
      };
      const late = await measure(true);
      const old = await measure(false);
      T.freeze(false);
      return { late, old };
    });
    check('Z5 폰 HUD: 4~6단계 판은 딱지 아홉이어도 두 줄 높이 안(돈·사건·화물선·주문 딱지가 보인다)', r.late.h <= 48 && r.late.rate && r.late.ev && r.late.ship && r.late.order, JSON.stringify(r.late));
    check('Z5 폰 HUD: 1~3단계 판(late 없음)은 예전 그대로 줄을 접는다(높이 제한 없음)', r.old.h > r.late.h && r.old.rows >= 3, JSON.stringify(r.old));
    check('Z5-12: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  void UNLOCKS;
}
