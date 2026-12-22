// 4단계 참치랜드: 문 앞에는 아무것도 없고, 출항 뒤 첫 줄, 부두 끝에 서면 배가 나가고(항해 한 번을 끝까지), 친구를 사귀면 그 친구가 태워 와 놀이기구가 서고,
// 첫 친구부터 공원에 걸어 들어가고, 셋이 차면 광장의 끝 패드가 떠서 단계가 끝난다. 항해 결과(돈·하트·먹이·강화·이야기·깊은 바다), 저장 → 불러오기
// (기다리는 친구, 손댄 저장), 문 뒤의 왕실 행차(총애·간격·값), 폰 상태 딱지 두 줄, 문 뒤 패드 자리, 콘솔 에러
import { ECON, PARK, STAGES, STAGE_IDS, UNLOCKS } from '../../src/config.js';
import { BAIT, HEARTS } from '../../src/config/sail.js';

export const title = 'Z4. 4단계 참치랜드';

const S4 = STAGES.at(-1);
const RIDES = UNLOCKS.filter((u) => STAGE_IDS[4].has(u.id) && u.by === 'play').map((u) => u.id);

// n단계 시작 판: 카드를 닫고 사건을 멀리 미룬다(이 구역은 때를 직접 정한다)
const SETUP = (n) => `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  g.tut = 4;
  ${n ? `T.jump(${n});` : ''}
  g.alwaysPresent = true;
  window.__calm = () => {
    for (const x of [g.whale, g.tide, g.giant, g.kingdom && g.kingdom.royal, g.orders, g.market && g.market.tour]) if (x) x.t = 1e9;
    if (g.whale) g.whale.gated = false;
  };
  window.__calm();
  for (const el of document.querySelectorAll('.screen[id^="finale"]')) el.hidden = true;
  g.paused = false;
  g.simulate(0.3);
})()`;

// 걸어서 닿나: 0.25 격자, 반지름 0.38로 플레이어 자리에서 번진다(페이지 안에서 돈다)
const REACH = `((x, z) => {
  const g = window.tunaDock.game;
  const cs = 0.25;
  const key = (i, j) => i * 4096 + j;
  const at = (v) => Math.round(v / cs);
  const seen = new Set([key(at(g.player.x) + 512, at(g.player.z) + 512)]);
  const q = [[at(g.player.x), at(g.player.z)]];
  const [ti, tj] = [at(x), at(z)];
  while (q.length) {
    const [i, j] = q.pop();
    if (Math.abs(i - ti) <= 1 && Math.abs(j - tj) <= 1) return true;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(i + di + 512, j + dj + 512);
      if (seen.has(k) || !g.walkable((i + di) * cs, (j + dj) * cs, 0.38)) continue;
      seen.add(k);
      q.push([i + di, j + dj]);
    }
  }
  return false;
})`;

export default async function ({ open, check }) {
  // ───── 1. 문 앞 → 출항 → 항해 한 번 → 친구 셋 → 개장의 밤 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.evaluate(SETUP(4));
    const r = await page.evaluate(`(({ rides, park, door, finale }) => {
      const T = window.tunaDock;
      const g = T.game;
      const reach = ${REACH};
      const seen = () => g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id);
      const plaza = park.plaza;
      const out = { before: { mod: !!g.mods.land, late: g.isLate(), pads: seen(), plaza: reach(...plaza) } };
      g.addMoney(1e7);
      g.unlock(door, true);
      window.__calm();
      g.simulate(3);
      const L = g.mods.land;
      const a = g.arrow;
      out.door = { mod: !!L, late: g.isLate(), pads: seen(), plaza: reach(...plaza), text: g.ui.goalShown, teach: !!g.ui.goalTeach, arrow: a.visible, pier: L.pier.on, todo: L.todo() };
      const dock = L.navSpots()[0];
      out.dock = [reach(dock.x, dock.z), L.navSpots().length];
      g.simulate(25);
      out.after = g.ui.goalShown;

      // 부두 끝에 서면 배가 나가고, 봇이 몬 항해 한 번이 끝까지 돈다. 배에 있는 동안은 큰 사건이 온 것으로 치고, 돌아오면 다시 걷는다
      T.teleport(dock.x, dock.z);
      const m0 = g.money;
      const states = new Set();
      let t = 0;
      for (; t < 4 && !g.pilot; t += 0.25) g.simulate(0.25);
      out.board = { on: !!g.pilot, busy: L.busy(), wait: t };
      for (t = 0; t < 200 && g.pilot; t += 0.25) {
        if (g.pilot.v) states.add(g.pilot.v.state);
        g.simulate(0.25);
      }
      out.voyage = { sec: Math.round(t), states: [...states], money: Math.round(g.money - m0), voyages: L.voyages, isle: L.isle, friends: L.friends, walk: g.walkable(g.player.x, g.player.z, 0.3), pilot: !!g.pilot, busy: L.busy(), next: L.nextVoyage() };

      // 친구가 되면 그 친구가 태워 와 놀이기구가 선다
      out.friends = [];
      for (let n = 1; n <= rides.length; n++) {
        let hop = 0;
        L.met(n, { aboard: (then) => (hop++, then()) });
        const owed = L.owed;
        const early = L.friends;
        let s = 0;
        for (; s < 90 && (g.pilot || L.friends < n); s += 0.25) g.simulate(0.25);
        g.simulate(0.5);
        out.friends.push({ hop, owed, early, sec: Math.round(s), n: L.friends, left: L.owed, rides: rides.filter((id) => g.unlocked.has(id)).length, plaza: reach(...plaza), pads: seen().join(), walk: g.walkable(g.player.x, g.player.z, 0.3), sea: JSON.stringify(L.nextVoyage()) });
      }
      // 되돌아가거나 넘치지 않는다
      L.befriend(0);
      L.befriend(99);
      out.clamp = g.stats.friends;
      out.spots = L.navSpots().filter((p) => !reach(p.x, p.z)).map((p) => p.name);
      // 울타리 줄에서 못 서는 폭: 한 걸음(가장 느린 프레임에서도 0.6 m 아래)에 건너뛸 수 없게 0.9 m가 넘는다
      const blocked = (x) => {
        let n = 0;
        for (let z = park.z0 - 1; z <= park.z0 + 1; z += 0.05) if (!g.walkable(x, z, 0.38)) n++;
        return n * 0.05 >= 0.9;
      };
      out.gap = [reach(park.gate.x0 + 1.4, park.z0), blocked(park.gate.x0 - 1.5), blocked(park.gate.x1 + 1.5), blocked(2.5), blocked(park.gate.x0 + 1.4)];
      out.todo = L.todo();
      const p = g.padById.get(finale);
      out.pad = [p.visible, p.x, p.z, reach(p.x, p.z)];
      out.card0 = !!g.lateDone[4];
      T.teleport(p.x, p.z);
      for (let i = 0; i < 30 * 20 && !g.unlocked.has(finale); i++) g.update(1 / 30);
      out.end = [g.unlocked.has(finale), !!g.lateDone[4], g.hookErrors || 0];
      return out;
    })(${JSON.stringify({ rides: RIDES, park: PARK, door: S4.door, finale: S4.finale })})`);
    check('Z4: 문을 사기 전에는 단계 모듈도 공원 길도 없고, 보이는 패드는 출항 하나', !r.before.mod && !r.before.late && r.before.pads.join() === S4.door && !r.before.plaza, JSON.stringify(r.before));
    check(`Z4: 출항 뒤 첫 줄 '${S4.first}'(큰 글씨·화살표), 부두가 서고 놀이기구 패드는 뜨지 않으며 공원은 아직 닫혀 있다`,
      r.door.mod && r.door.late && r.door.text === S4.first && r.door.teach && r.door.arrow && r.door.pier && r.door.todo === null && r.door.pads.length === 0 && !r.door.plaza, JSON.stringify(r.door));
    check('Z4: 배 타는 자리까지 걸어간다', r.dock.join() === 'true,1', JSON.stringify(r.dock));
    check('Z4: 첫 줄이 끝난 뒤에는 돈이 많아도 설치하러 가라고 하지 않고 바다로 가라고 한다', /하트 0\/2/.test(r.after) && !/설치/.test(r.after), r.after);
    check('Z4: 부두 끝에 서면 배가 나가고, 그동안은 큰 사건이 와 있는 것으로 친다', r.board.on && r.board.busy, JSON.stringify(r.board));
    check('Z4: 첫 항해가 끝까지 돈다: 섬이 눈을 뜨고, 잡은 값을 받고, 걸을 수 있는 자리로 돌아온다',
      !r.voyage.pilot && !r.voyage.busy && r.voyage.walk && r.voyage.money > 0 && r.voyage.voyages === 1 && r.voyage.isle && r.voyage.friends === 0 && r.voyage.sec <= 150 && r.voyage.states.includes('reveal') && r.voyage.next.sea === 1 && !r.voyage.next.scene, JSON.stringify(r.voyage));
    check('Z4: 친구가 되면 배에서 옮겨 타고 와 놀이기구가 하나 선다: 오는 동안은 owed로 적히고, 내린 뒤에 해금된다',
      r.friends.every((f, i) => f.hop === 1 && f.owed === i + 1 && f.early === i && f.n === i + 1 && f.left === 0 && f.rides === i + 1 && f.walk && f.sec <= 60), JSON.stringify(r.friends));
    check('Z4: 첫 친구부터 공원 광장까지 걸어가고, 끝 패드는 셋이 다 서면 뜬다. 바다는 햇살 → 폭풍(왕관) → 별 → 깊은 바다',
      r.friends.every((f) => f.plaza) && r.friends.map((f) => f.pads).join('|') === `||${S4.finale}` && r.clamp === RIDES.length && r.friends.map((f) => f.sea).join() === '{"sea":2,"scene":"theft"},{"sea":3},{"sea":3,"deep":true}' && r.todo.length === 1, JSON.stringify([r.friends, r.todo]));
    check('Z4: 부두·끝 패드·놀이기구 발판에 다 걸어서 닿는다', r.spots.length === 0, r.spots.join());
    check('Z4: 울타리는 토막 난 자리로만 지나간다', r.gap.join() === 'true,true,true,true,false', JSON.stringify(r.gap));
    check('Z4: 끝 패드는 공원 광장에 있고 걸어서 닿으며, 밟고 서서 사면 4단계가 끝난다',
      r.pad.join() === `true,${PARK.plaza.join()},true` && !r.card0 && r.end.join() === 'true,true,0', JSON.stringify([r.pad, r.card0, r.end]));
    check('Z4-1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 2. 저장 → 불러오기: 바다의 진행(하트·먹이·강화·이야기·기다리는 친구·선로)이 그대로, 돈은 늘지도 줄지도 않는다. 계산 전 바구니의 스테이크는 판매대로 한 번만 ─────
  const SAVES = [
    { n: 0, d: { voyages: 2, hearts: [1, 0, 0], bait: [3, 0, 0], ups: { prow: 1 }, isle: true, theft: false, owed: 0 } },
    { n: 0, d: { voyages: 3, hearts: [HEARTS[1], 0, 0], bait: [0, 0, 0], ups: {}, isle: true, theft: false, owed: 1 } }, // 태워 오는 길에 창을 닫은 판
    { n: 2, d: { voyages: 7, hearts: [HEARTS[1], HEARTS[2], 1], bait: [0, 0, 2], ups: {}, isle: true, theft: true, owed: 0 } },
  ];
  for (const { n, d } of SAVES) {
    const tag = `친구 ${n}${d.owed ? ' · 하나 기다림' : ''}`;
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.evaluate(SETUP(4));
    const a = await page.evaluate(`(({ n, d }) => {
      const g = window.tunaDock.game;
      g.unlock('${S4.door}', false);
      window.__calm();
      const L = g.mods.land;
      L.befriend(n);
      Object.assign(L, JSON.parse(JSON.stringify(d)));
      L.wearCrown();
      g.simulate(5);
      const sh = g.tables[0].shop;
      const drop = (s) => s.clear((m) => g.pools.release(m));
      for (const c of sh.queue) drop(c.basket);
      if (!sh.queue.length) sh.spawn();
      drop(sh.stack);
      sh.stack.refill([0, 0], 'steak');
      const base = g.serialize().tables[0];
      sh.queue[0].basket.refill([1], 'steak');
      const save = JSON.parse(JSON.stringify(g.serialize()));
      return { base, save, crown: g.kingdom.playerCrown ? g.kingdom.playerCrown.visible : null, piles: g.cashPiles().map((p) => p.total), vaults: g.cashPiles().filter((p) => p.auto).length, money: g.money };
    })(${JSON.stringify({ n, d })})`);
    const want = JSON.stringify({ friends: n, ...d });
    const land = ({ track, ...o }) => JSON.stringify(o);
    check(`Z4 저장(${tag}): 바다의 진행을 다 적고, 계산 전 바구니의 황금 스테이크는 판매대 몫으로 적는다`, land(a.save.mods.land) === want && a.save.tables[0].join() === [...a.base, 1].join(), JSON.stringify([a.save.mods, a.base, a.save.tables[0]]));
    await ctx.close();
    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(a.save)} } } };`);
    const back = await b.page.evaluate(`(() => {
      const T = window.tunaDock;
      const g = T.game;
      const reach = ${REACH};
      const L = g.mods.land;
      const out = { friends: g.stats.friends, rides: ${JSON.stringify(RIDES)}.filter((id) => g.unlocked.has(id)).length, late: g.isLate(), plaza: reach(${PARK.plaza.join()}), piles: g.cashPiles().map((p) => p.total), vaults: g.cashPiles().filter((p) => p.auto).length, money: g.money, table: g.serialize().tables[0], mod: g.serialize().mods.land, crown: g.kingdom.playerCrown ? g.kingdom.playerCrown.visible : null };
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      for (const x of [g.whale, g.tide, g.giant, g.kingdom.royal, g.orders, g.market.tour]) if (x) x.t = 1e9;
      g.simulate(5);
      // 기다리는 친구가 있으면 부두에서 배 대신 그 친구가 태워 온다
      if (L.owed) {
        const dock = L.navSpots()[0];
        out.line = L.line();
        T.teleport(dock.x, dock.z);
        let t = 0;
        for (; t < 90 && (g.pilot || !L.friends); t += 0.25) g.simulate(0.25);
        out.owed = { sec: Math.round(t), friends: L.friends, left: L.owed, voyages: L.voyages, ride: g.unlocked.has('${RIDES[0]}') };
      }
      out.he = g.hookErrors || 0;
      return out;
    })()`);
    check(`Z4 불러오기(${tag}): 친구·놀이기구·공원 길·바다의 진행이 그대로고 돈·돈다발·금고도 그대로다`,
      back.friends === n && back.rides === n && back.late && back.plaza === n > 0 && land(back.mod) === want && back.money === Math.floor(a.money) && back.piles.join() === a.piles.join() && back.vaults === a.vaults && a.vaults > 0,
      JSON.stringify({ back, piles: a.piles, vaults: a.vaults, money: a.money }));
    check(`Z4 불러오기(${tag}): 문어가 가져간 동안만 왕관이 머리에 없다`, a.crown === back.crown && back.crown === (!d.theft || n >= 2), JSON.stringify([a.crown, back.crown]));
    check(`Z4 불러오기(${tag}): 바구니에 있던 스테이크는 판매대에 한 번만 돌아온다`, back.table.join() === a.save.tables[0].join(), JSON.stringify(back.table));
    if (d.owed) check(`Z4 불러오기(${tag}): 부두에 서면 배가 아니라 기다리던 친구가 태워 와 놀이기구가 선다`, /기다려요/.test(back.line) && back.owed.friends === 1 && back.owed.left === 0 && back.owed.ride && back.owed.voyages === d.voyages, JSON.stringify([back.line, back.owed]));
    check(`Z4-2(${tag}): 훅 오류·콘솔 에러 없음`, back.he === 0 && errors.length === 0 && b.errors.length === 0, [...errors, ...b.errors].slice(0, 3).join(' | '));
    await b.ctx.close();
  }

  // ───── 2-1. 항해가 돌려주는 것과 손댄 저장: 하트·먹이·강화는 상한까지만, 이야기는 잃지 않고, 깊은 바다 기록은 저장하는 판에서만 기기에 남는다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.evaluate(SETUP(4));
    const r = await page.evaluate(({ door }) => {
      const g = window.tunaDock.game;
      g.unlock(door, false);
      window.__calm();
      const L = g.mods.land;
      const crown = () => g.kingdom.playerCrown.visible;
      const out = {};
      const m0 = g.money;
      L.home({ money: 777, bait: 999 }, { sea: 1, scene: 'reveal' });
      out.home = [g.money - m0, L.bait[0], L.isle];
      L.home({ money: 0, bait: 0, seen: true }, { sea: 1, scene: 'reveal' });
      out.home.push(L.isle);
      L.befriend(1);
      const c0 = crown();
      L.home({ money: 0, bait: 0, seen: true }, { sea: 2, scene: 'theft' });
      out.theft = [c0, L.theft, crown()];
      L.owed = 2;
      L.wearCrown();
      out.given = crown(); // 돌려받은 뒤(태워 오는 길)부터 다시 쓴다
      L.befriend(3);
      L.home({ money: 5, depth: 812.4 }, { sea: 3, deep: true });
      L.home({ money: 5, depth: 300 }, { sea: 3, deep: true });
      out.deep = [L.deep, localStorage.getItem('tuna-camp-deep-v1'), L.todo()[0].text];
      const bad = [null, 7, { hearts: 'x', bait: [NaN, -3, 1e9], ups: { twin: 99, nope: 3, __proto__: { hook: 5 } }, voyages: 'a', owed: 2, isle: 1, theft: 'y', track: { p: 'no' } }];
      out.bad = bad.map((d) => {
        L.restore(d);
        const { hearts, bait, ups, voyages, owed, friends } = L;
        return { hearts, bait, ups, voyages, owed, friends };
      });
      // 하트는 다 찼는데 친구가 되는 장면을 끝내지 못한 저장: 부두에서 기다리는 친구가 태워 온다
      g.stats.friends = 0;
      L.restore({ hearts: [2, 0, 0], owed: 0, isle: 1, voyages: 3 });
      out.stuck = [L.friends, L.owed];
      g.simulate(2);
      out.he = g.hookErrors || 0;
      return out;
    }, { door: S4.door });
    check('Z4 항해 결과: 값은 받은 만큼, 먹이는 상한까지, 시작한 이야기 장면은 도중에 돌아와도 본 것이 되고, 시작하기 전이면 다시 온다', r.home.join() === `777,${BAIT[1]},false,true`, JSON.stringify(r.home));
    check('Z4 왕관: 문어가 가져가면 머리에서 사라지고, 친구가 된 순간부터 돌아온다', r.theft.join() === 'true,true,false' && r.given === true, JSON.stringify([r.theft, r.given]));
    check('Z4 깊은 바다: 가장 깊은 기록만 남고, 저장하지 않는 판은 기기에 적지 않는다', r.deep[0] === 812 && r.deep[1] === null && /812m/.test(r.deep[2]), JSON.stringify(r.deep));
    check('Z4 손댄 저장: 모르는 값은 버리고 상한 안으로 들인다', r.bad.every((b) => b.friends === 3 && b.owed === 0 && b.voyages === 0 && b.hearts.join() === '0,0,0' && b.bait.every((v, i) => v >= 0 && v <= BAIT[i + 1]) && !('nope' in b.ups) && !(b.ups.twin > 1)) && r.he === 0, JSON.stringify(r.bad));
    check('Z4 막힌 저장: 하트가 다 찼는데 친구가 없는 저장은 부두에서 친구를 만난다', r.stuck.join() === '0,1', JSON.stringify(r.stuck));
    check('Z4-2-1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 3. 문 뒤의 왕실 행차: 3단계 행차 그대로(간격·접시 수)이고, 만족할 때마다 총애가 하나 올라 값과 섬 장식이 커진다(상한 8) ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.evaluate(SETUP(4));
    const r = await page.evaluate(({ door }) => {
      const g = window.tunaDock.game;
      const KD = g.kingdom;
      const R = KD.royal;
      const cash = KD.bar.cash;
      const cap = 8;
      const visit = (win) => {
        R.update(4.1, 0);
        g.eventNow = null;
        g.eventEnd.key = null;
        R.t = 0;
        R.update(0.1, 0);
        R.update(4.1, 0);
        const before = cash.total;
        const state = R.state;
        if (win) {
          while (R.state === 'wait' && R.wants()) R.receive(g.pools.item('otoro', false));
        } else {
          R.tLeft = 0;
          R.update(0.1, 0);
        }
        const paid = cash.total - before;
        const need = R.need;
        R.update(4.1, 0);
        return { state, need, paid, gap: +R.t.toFixed(1), favor: KD.favor, sets: KD.favorDecor ? KD.favorDecor.userData.sets : 0 };
      };
      const out = { early: visit(true) };
      g.unlock(door, false);
      window.__calm();
      g.rate = () => 0;
      out.miss = visit(false);
      out.wins = [];
      for (let i = 0; i < cap + 1; i++) out.wins.push(visit(true));
      g.rate = () => 1e9;
      out.capped = visit(true);
      let meshes = 0;
      let shadows = 0;
      KD.favorDecor.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        shadows += Number(o.castShadow || o.receiveShadow);
      });
      out.decor = { meshes, shadows };
      out.save = JSON.parse(JSON.stringify(g.serialize()));
      return out;
    }, { door: S4.door });
    const { payStep, cap } = ECON.kingdom.royalFavor;
    const Q = ECON.kingdom.royal;
    const base = r.wins[0].paid;
    const inGap = (v) => v.gap >= Q.every[0] && v.gap <= Q.every[1];
    check('Z4 왕실: 3단계에서는 만족해도 총애가 없고, 문 뒤에는 놓치면 그대로·만족하면 하나씩 올라 상한에서 멈춘다',
      r.early.state === 'wait' && r.early.favor === 0 && r.early.paid > 0 && r.miss.favor === 0 && r.wins.every((w, i) => w.favor === Math.min(cap, i + 1) && w.sets === w.favor), JSON.stringify([r.early, r.miss, r.wins]));
    check('Z4 왕실: 문 뒤의 행차도 접시 수와 간격이 3단계 그대로다', [r.miss, ...r.wins].every((v, i) => v.state === 'wait' && v.need === Q.wants[Math.min(i + 1, Q.wants.length - 1)] && inGap(v)), JSON.stringify([r.miss, r.wins]));
    check('Z4 왕실: 총애 하나에 값이 한 칸씩 오르고(완료 직전 단계로 센다), 매출이 커도 바탕값의 몇 배까지만이다',
      base > 0 && r.wins.every((w, i) => Math.abs(w.paid - base * (1 + payStep * Math.min(cap, i))) <= 1) && Math.abs(r.capped.paid - base * ECON.rewardCap * (1 + payStep * cap)) <= ECON.rewardCap, JSON.stringify([base, r.wins.map((w) => w.paid), r.capped.paid]));
    check('Z4 왕실: 섬 장식은 메시 다섯까지, 그림자 없음', r.decor.meshes <= 5 && r.decor.shadows === 0, JSON.stringify(r.decor));
    await ctx.close();
    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(r.save)} } } };`);
    const back = await b.page.evaluate(() => {
      const KD = window.tunaDock.game.kingdom;
      return [KD.favor, KD.favorDecor ? KD.favorDecor.userData.sets : 0];
    });
    check('Z4 왕실: 다시 열어도 총애와 섬 장식이 그대로다', back.join() === `${cap},${cap}`, JSON.stringify(back));
    check('Z4-3: 콘솔 에러 없음', errors.length === 0 && b.errors.length === 0, [...errors, ...b.errors].slice(0, 3).join(' | '));
    await b.ctx.close();
  }

  // ───── 4. 자리: 문 뒤 패드(출항·끝 패드)는 집고 놓는 칸·돈다발·서는 자리에 걸치지 않고(서서 일하는 동안 패드가 돈을 빨아 간다) 걸어서 닿는다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.evaluate(SETUP(4));
    const r = await page.evaluate(`(({ rides, door }) => {
      const g = window.tunaDock.game;
      const reach = ${REACH};
      const near = (z, x, zz) => z.r != null
        ? Math.hypot(Math.max(0, Math.abs(z.x - x) - 1), Math.max(0, Math.abs(z.z - zz) - 1)) < z.r - 1e-6
        : z.x0 < x + 1 - 1e-6 && z.x1 > x - 1 + 1e-6 && z.z0 < zz + 1 - 1e-6 && z.z1 > zz - 1 + 1e-6;
      const out = { pads: [], hits: [], far: [] };
      const look = () => {
        const zones = [...g.sinks, ...g.sources].filter(Boolean).flatMap((s) => [s.zone, s.stand && { x: s.stand[0], z: s.stand[1], r: 0.01 }]).concat(g.cashPiles().map((p) => p.zone)).filter(Boolean);
        for (const p of g.pads) {
          if (!p.visible || p.done) continue;
          out.pads.push(p.def.id);
          for (const z of zones) if (near(z, p.x, p.z)) out.hits.push(p.def.id + ' × ' + JSON.stringify(z));
          if (!reach(p.x, p.z)) out.far.push(p.def.id);
        }
        // 다른 돈다발끼리도 겹치지 않는다
        const piles = g.cashPiles();
        piles.forEach((a, i) => piles.slice(i + 1).forEach((b) => Math.hypot(a.zone.x - b.zone.x, a.zone.z - b.zone.z) < a.zone.r + b.zone.r - 1e-6 && out.hits.push('돈다발 ' + a.zone.x + ',' + a.zone.z)));
      };
      look();
      g.unlock(door, false);
      window.__calm();
      g.mods.land.befriend(rides.length);
      g.simulate(0.5);
      look();
      return out;
    })(${JSON.stringify({ rides: RIDES, door: S4.door })})`);
    check('Z4 자리: 문 뒤 패드는 집고 놓는 칸·돈다발·서는 자리에 걸치지 않는다', r.pads.join() === `${S4.door},${S4.finale}` && r.hits.length === 0, JSON.stringify(r));
    check('Z4 자리: 문 뒤 패드에 걸어서 닿는다', r.far.length === 0, JSON.stringify(r.far));
    check('Z4-4: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 5. 폰 상태 딱지: 4단계 판(late)은 딱지가 많아도 두 줄까지고 '1분에 $'·사건·주문 딱지는 보이는 두 줄 안. 1~3단계 판은 그대로 접힌다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const r = await page.evaluate(async () => {
      const T = window.tunaDock;
      const g = T.game;
      T.start();
      T.freeze(true);
      if (document.fonts) await document.fonts.ready;
      const st = document.getElementById('status');
      const all = { rate: '1분에 $5,413,400', order: '주문 0/40 · 3:41', gourmet: '미식가 1명 · 덮밥!', tide: '참치 떼 0:12', giant: '대왕 참치가 와요', tour: '관광객이 몰려와요 · 0:33', ship: '화물선 3/14 · 1:13', royal: '왕실 행차 3/20 · 1:02', ev4: '출항 준비 · 1:02', whale: '대왕 고래가 와요' };
      const measure = async (late) => {
        g.ui.setStatus({ ...all, late });
        await new Promise((res) => setTimeout(res, 120));
        const box = st.getBoundingClientRect();
        const seen = (id) => {
          const b = document.getElementById(id).getBoundingClientRect();
          return b.height > 0 && b.top >= box.top - 1 && b.bottom <= box.bottom + 1;
        };
        const rows = new Set([...st.children].filter((c) => !c.hidden).map((c) => Math.round(c.getBoundingClientRect().top))).size;
        return { h: Math.round(box.height), rows, rate: seen('rate'), ev: seen('chip-ev4'), order: seen('chip-order') };
      };
      const late = await measure(true);
      const old = await measure(false);
      T.freeze(false);
      return { late, old };
    });
    check('Z4 폰 HUD: 4단계 판은 딱지 열이어도 두 줄 높이 안(돈·사건·주문 딱지가 보인다)', r.late.h <= 48 && r.late.rate && r.late.ev && r.late.order, JSON.stringify(r.late));
    check('Z4 폰 HUD: 1~3단계 판은 예전 그대로 줄을 접는다(높이 제한 없음)', r.old.h > r.late.h && r.old.rows >= 3, JSON.stringify(r.old));
    check('Z4-5: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}
