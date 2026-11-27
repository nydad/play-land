// 3단계 참치 왕국: 박람회 뒤 '참치 왕국' 패드(보통 패드, 장난 창은 뺐다) → 왕국,
// 섬 사슬(정어리 → 가두리 → 해체 → 오마카세), 일손·제자리 업그레이드, 왕실 행차(만족·놓침), 대관식과 3단계 완성 카드,
// 저장·불러오기, 옛 판에서 장난 창을 본 저장
import { UNLOCKS, ECON, KINGDOM, STAGE3_IDS, LAST_STEP2, STAGE_READY } from '../../src/config.js';

// 4단계가 다 지어졌나(갈래 B가 끝내기 전에는 대관식 뒤에 4단계 문이 뜨지 않는다)
const READY4 = !!STAGE_READY[4];

export const title = 'Y. 3단계 참치 왕국';

// 1·2단계를 다 산 판(박람회까지): 조건은 손으로 채운다. 강화는 2단계 셋(구이·덮밥·초밥)만 Lv.2(박람회 조건 6, 대뱃살 강화는 0)
const UPTO_EXPO = `(() => {
  const T = window.tunaDock;
  const g = T.game;
  g.ui.headless = true;
  T.start();
  g.tut = 4;
  Object.assign(g.stats, { gourmets: 99, orders: 99, sushi: 999, shows: 9, ships: 9 });
  for (const p of g.mastery.pads) if (p.track.id !== 'otoro') p.level = 2;
  for (const p of g.pads) if (p.def.step <= ${LAST_STEP2} && !g.unlocked.has(p.def.id)) g.unlock(p.def.id, false);
  g.finaleSeen = true;
  g.expoSeen = true;
  g.simulate(1);
})()`;

export default async function ({ open, check }) {
  const S3 = [...STAGE3_IDS];
  // ───── 1. 박람회 뒤 '참치 왕국' 패드가 3단계 문이다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    await page.evaluate(UPTO_EXPO);
    const door = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const kp = g.padById.get('kingdom');
      return {
        step: g.stepNow(),
        kingdomPad: kp.visible && !kp.done,
        at: [kp.x, kp.z],
        cost: kp.def.cost,
        total: g.unlockTotal(),
        // 3단계까지의 해금 수(4·5단계는 대관식·거인 잔치 뒤에 더한다)
        all: g.pads.filter((p) => p.def.step <= g.padById.get('coronation').def.step).length,
        money: g.money,
        goal: document.getElementById('goal-text').textContent,
      };
    });
    check('Y1: 박람회 뒤 2단계를 다 사면 21차례이고 시장 동쪽 끝에 "참치 왕국" 보통 패드가 뜬다(값이 있다, 장난 패드는 없다)', door.step === LAST_STEP2 + 1 && door.kingdomPad && door.cost > 0, JSON.stringify(door));
    check('Y1: 박람회 뒤 해금 칩의 전체는 3단계까지의 해금(4·5단계는 그 앞 단계 끝 뒤에 더한다)', door.total === door.all, JSON.stringify(door));
    // 섬은 왕국을 열 때 솟는다: 그 전의 지도(땅·구운 거리장·참치 서쪽 구역·넷째 얼음 덩어리·걸을 곳·화면 서쪽 끝)에는 섬이 없다
    const mapAt = () =>
      page.evaluate(() => {
        const g = window.tunaDock.game;
        const W = g.world;
        // 플레이어를 섬 가운데(x -30)에 세웠다고 치고 화면 과녁이 서쪽으로 어디까지 가는지 본 뒤 제자리로
        const P = g.player;
        const [px, pz] = [P.x, P.z];
        P.x = -30;
        P.z = -1.6;
        g.updateCamera(0, true);
        const camX = g.camTarget.x;
        P.x = px;
        P.z = pz;
        g.updateCamera(0, true);
        const K = g.kingdom;
        return {
          ...W.mapState(),
          land: W.landAt(-31, -1.5),
          baked: W.bakedAt(-31, -1.5),
          walk: g.walkable(-29, -2, 0.38),
          camX,
          x0: g.view.bounds.x0,
          xWest: g.view.bounds.xWest,
          bridge: K ? K.bridge.visible : null,
          floor: K ? !!K.floor : null,
          padScale: g.pads.filter((p) => p.visible && !p.done).map((p) => +p.mesh.scale.x.toFixed(2)),
          navX0: g.autopilot.nav ? g.autopilot.nav.x0 : null,
        };
      });
    const pre = await mapAt();
    check(
      'Y1: 왕국을 열기 전에는 섬이 없다(섬 가운데가 바다·구운 거리장도 바다, 참치 서쪽 구역 x -28, 넷째 얼음 덩어리 (-16.2, -1.6), 섬은 못 걷고 화면은 캠프 서쪽 끝에서 멈춘다)',
      !pre.island && !pre.raised && pre.land > 15 && pre.baked > 5 && pre.fishWestX0 === -28 && pre.berg.join() === '-16.2,-1.6' && !pre.walk && Math.abs(pre.camX - pre.x0) < 0.05,
      JSON.stringify(pre),
    );
    // 패드를 밟아 산다(보통 패드: 멈춰 서면 돈이 들어간다). 왕국을 여는 알림은 단계 이름으로(2단계의 '2단계: 부두 시장'처럼).
    // 알림을 가로챈다(headless는 띄우지 않고 적기만 한다)
    await page.evaluate(() => {
      const ui = window.tunaDock.game.ui;
      const toast = ui.toast.bind(ui);
      window.__toasts = [];
      ui.toast = (...a) => (window.__toasts.push([a[0], a[1]]), toast(...a));
    });
    const opened = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const kp = g.padById.get('kingdom');
      g.money = kp.def.cost + 5000;
      const before = g.money;
      T.teleport(kp.x, kp.z);
      for (let i = 0; i < 40 && !g.unlocked.has('kingdom'); i++) g.simulate(0.1);
      g.simulate(0.5);
      return {
        toast: window.__toasts.find((x) => /참치 왕국/.test(x[0])) || null,
        kingdom: g.unlocked.has('kingdom') && !!g.kingdom,
        paid: before - g.money,
        cost: kp.def.cost,
        step: g.stepNow(),
        vis: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id).sort(),
        bridge: g.walkable(-17, -1.6, 0.38) && g.walkable(-10.0, -1.6, 0.38),
        island: g.walkable(-29, -2, 0.38),
        gapClosedBefore: !g.walkable(-10, 1.6, 0.38),
        paused: g.paused,
      };
    });
    check('Y1: "참치 왕국" 패드에 멈춰 서면 값을 내고 왕국이 열린다(게임은 멈추지 않는다)', opened.kingdom && opened.paid >= opened.cost && !opened.paused, JSON.stringify(opened));
    // 22차례에는 규칙 6의 시장 조 승진(promo2: 왕국을 연 뒤에 뜬다)도 같이 뜬다
    check('Y1: 다리로 캠프 서쪽 울타리에서 섬까지 걸어가고(다리 밖 울타리는 그대로), 22차례 패드(정어리 그물·가두리 1호·시장 조 승진)가 뜬다', opened.bridge && opened.island && opened.gapClosedBefore && opened.step === LAST_STEP2 + 2 && opened.vis.join() === 'pen,promo2,sardine', JSON.stringify(opened));
    // 연 순간(0.5초 뒤): 섬은 켜졌고 솟는 중이다. 다리·마루·새 패드는 섬이 다 솟은 뒤에 차례로 선다
    const rising = await mapAt();
    check(
      'Y1: 왕국을 열면 섬이 켜지고(섬 가운데가 땅, 참치 서쪽 구역 x -21.5, 화면 서쪽 끝이 섬까지) 솟는 동안 다리·마루·새 패드는 아직 안 보인다',
      rising.island && rising.raised && rising.land < -5 && rising.fishWestX0 === -21.5 && rising.walk && rising.camX < -20 && rising.camX >= rising.xWest - 0.05 && rising.bridge === false && rising.floor === false && rising.padScale.every((s) => s < 0.05),
      JSON.stringify(rising),
    );
    await page.evaluate(() => window.tunaDock.game.simulate(3.5));
    const up = await mapAt();
    check(
      'Y1: 섬이 다 솟으면 구운 거리장도 땅이고, 넷째 얼음 덩어리는 (-17, -6.2)로 떠밀려 갔고, 다리·마루가 서고 새 패드가 다 튀어나왔다(봇 길찾기 격자도 섬까지)',
      up.baked < -5 && up.berg.join() === '-17,-6.2' && up.bridge === true && up.floor === true && up.padScale.length === 3 && up.padScale.every((s) => s > 0.95) && (up.navX0 === null || up.navX0 < -38),
      JSON.stringify(up),
    );
    check('Y1: 왕국을 열면 알림 제목이 "3단계: 참치 왕국!"(아랫줄은 그대로 할 일)', !!opened.toast && opened.toast[0] === '3단계: 참치 왕국!' && !!opened.toast[1], JSON.stringify(opened.toast));
    check('Y1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 2. 사슬: 정어리 → 가두리 → 레일 → 해체 → 오마카세 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    await page.evaluate(UPTO_EXPO);
    const chain = await page.evaluate(([K, E]) => {
      const g = window.tunaDock.game;
      const P = g.player;
      const put = (x, z) => {
        P.x = x;
        P.z = z;
        P.root.position.set(x, 0.5, z);
      };
      g.openKingdom();
      for (const id of ['sardine', 'pen', 'omakase']) g.unlock(id, false);
      const KD = g.kingdom;
      // 그물 발판에 서 있으면 정어리가 상자에 쌓인다(한 번에 catch마리)
      put(K.sardine.button[0], K.sardine.button[1]);
      g.simulate(12);
      const box = KD.net.tub.count;
      const sardines = g.stats.sardines;
      // 상자 칸에서 들고 먹이 칸에 놓는다
      put(K.sardine.boxStand[0], K.sardine.boxStand[1]);
      g.simulate(3);
      const carried = P.carry.count;
      const kind = P.carry.kind;
      put(K.pens[0].stand[0], K.pens[0].stand[1]);
      g.simulate(2.5);
      const fed = KD.pens[0].tray.count + KD.pens[0].food;
      // 먹고 자라서(grow초) 레일로 받침에 매달린다
      g.simulate(E.grow + 8);
      const pen = KD.pens[0];
      const r = { growing: pen.growing, ripe: pen.ripe.length, rail: pen.rail.state, onBoard: !!KD.bar.onBoard };
      // 해체 발판에 서 있으면 대뱃살이 카운터로, 귀족 손님이 사 간다
      const before = g.stats.revenue;
      put(K.spot.x, K.spot.z);
      g.simulate(10);
      return { box, sardines, carried, kind, fed, r, plates: KD.bar.made, otoro: g.stats.otoro, bluefin: g.stats.bluefin, revenue: g.stats.revenue - before, counter: KD.bar.shop.stack.count, queue: KD.bar.shop.queue.length };
    }, [KINGDOM, ECON.kingdom]);
    check('Y2: 그물 발판에 서 있으면 정어리를 퍼 와 상자에 쌓는다', chain.box >= ECON.kingdom.catch && chain.sardines === chain.box, JSON.stringify(chain));
    check('Y2: 상자 칸에서 정어리를 들고 가두리 먹이 칸에 놓는다', chain.kind === 'sardine' && chain.carried > 0 && chain.fed >= Math.min(chain.carried, ECON.kingdom.feedCap), JSON.stringify(chain));
    check('Y2: 가두리가 먹고 자란 참다랑어를 레일이 해체대로 나른다', chain.r.onBoard || chain.r.rail !== 'home' || chain.bluefin > 0, JSON.stringify(chain));
    check('Y2: 해체 발판에 서면 대뱃살이 카운터로 가고 귀족 손님이 사 간다(매출이 오른다)', chain.plates > 0 && chain.otoro > 0 && chain.revenue > 0, JSON.stringify(chain));
    // 값: 대뱃살 한 접시 = 바탕값 × 황금 레이저(1.5), 황금 참다랑어면 2배
    const price = await page.evaluate(() => {
      const g = window.tunaDock.game;
      return { plain: g.dishPrice({ userData: { kind: 'otoro', gold: false } }), gold: g.dishPrice({ userData: { kind: 'otoro', gold: true } }) };
    });
    check('Y2: 대뱃살 값은 바탕값 × 황금 레이저, 황금은 두 배', price.plain === Math.round(ECON.kingdom.price * ECON.premiumMult) && price.gold === Math.round(ECON.kingdom.price * ECON.kingdom.goldMult * ECON.premiumMult), JSON.stringify(price));
    // 정어리는 먹이 칸 말고 받는 곳이 없다(덮밥과 같은 규칙): 정어리 상자에서는 먹이 칸 빈자리만큼만 집히고, 먹이 칸이 꽉 차면 집히지 않고
    // 말풍선이 뜨며, 그새 먹이 칸이 차서 남게 된 정어리는 상자에 서면 되돌아간다(꽉 찬 상자 위에도). 두 조건이 겹치지 않아 깜빡이지 않는다
    const pick = await page.evaluate(([K, E]) => {
      const T = window.tunaDock;
      const g = T.game;
      const KD = g.kingdom;
      const c = g.player.carry;
      const pen = KD.pens[0];
      const fill = (st, n) => {
        st.clear((m) => g.pools.release(m));
        for (let i = 0; i < n; i++) {
          const m = g.pools.sardine();
          g.scene.add(m);
          st.add(m, { instant: true });
        }
      };
      // 재는 동안 가두리가 먹지 않게: 먹이 몫이 다 찼고 한 마리가 막 자라기 시작했다(자라는 동안은 먹지 않는다)
      pen.food = E.perFish;
      pen.growing = true;
      pen.growT = 0;
      T.teleport(0.4, 0.1);
      g.simulate(0.2);
      fill(c, 0);
      fill(KD.net.tub.stack, 20);
      fill(pen.tray, E.feedCap);
      g.ui.headless = false;
      T.teleport(...K.sardine.boxStand);
      g.simulate(0.8);
      const el = g.ui.bubbles.get('hold');
      const full = { carry: c.count, room: KD.feedRoom(), bubble: !!el && !el.hidden, text: el ? el.textContent : '' };
      g.ui.headless = true;
      // 먹이 칸 빈자리 3: 세 마리만 들고, 그대로 서 있어도 더 집히거나 되돌아가지 않는다
      fill(pen.tray, E.feedCap - 3);
      g.simulate(0.6);
      const some = { carry: c.count, kind: c.kind, box: KD.net.tub.count };
      g.simulate(1.0);
      const still = { carry: c.count, box: KD.net.tub.count };
      // 든 채로 먹이 칸이 꽉 찼다(상자도 꽉 찼다): 상자에 서 있으면 세 마리가 상자로 되돌아간다
      fill(pen.tray, E.feedCap);
      fill(KD.net.tub.stack, E.boxCap);
      const spot = g.handsSpot('sardine');
      g.simulate(0.8);
      const back = { carry: c.count, box: KD.net.tub.count, spot, stand: K.sardine.boxStand };
      pen.growing = false;
      pen.food = 0;
      T.teleport(0.4, 0.1);
      return { full, some, still, back };
    }, [KINGDOM, ECON.kingdom]);
    check('Y2: 먹이 칸이 꽉 차면 정어리 상자에서 집히지 않고 "먹이 칸이 꽉 찼어요" 말풍선이 뜬다', pick.full.carry === 0 && pick.full.room === 0 && pick.full.bubble && pick.full.text.includes('꽉 찼'), JSON.stringify(pick.full));
    check('Y2: 정어리 상자에서는 먹이 칸 빈자리만큼(3마리)만 집히고, 서 있어도 더 집히거나 되돌아가지 않는다(깜빡이지 않는다)', pick.some.kind === 'sardine' && pick.some.carry === 3 && pick.some.box === 17 && pick.still.carry === 3 && pick.still.box === 17, JSON.stringify(pick));
    check('Y2: 그새 먹이 칸이 차서 남은 정어리는 화살표가 정어리 상자를 가리키고, 상자에 서면 되돌아간다(꽉 찬 상자 위에도)', pick.back.carry === 0 && pick.back.box === ECON.kingdom.boxCap + 3 && JSON.stringify(pick.back.spot) === JSON.stringify(pick.back.stand), JSON.stringify(pick.back));
    // 섞어 싣기(화물 썰매부터): 스테이크와 정어리를 섞어 실은 품에서도 정어리 상자·먹이 칸은 정어리만 세고 정어리만 받는다
    // (든 수 전체로 세면 스테이크 5장을 들었을 때 먹이 칸 빈자리 3마리 몫이 집히지 않는다)
    const mixed = await page.evaluate(([K, E]) => {
      const T = window.tunaDock;
      const g = T.game;
      const KD = g.kingdom;
      const c = g.player.carry;
      const pen = KD.pens[0];
      const rel = (st) => st.clear((m) => g.pools.release(m));
      const put = (st, kind, n) => {
        for (let i = 0; i < n; i++) {
          const m = g.pools.item(kind, false);
          g.scene.add(m);
          st.add(m, { instant: true });
        }
      };
      const was = c.mixed;
      c.mixed = true;
      pen.food = E.perFish;
      pen.growing = true;
      pen.growT = 0;
      T.teleport(0.4, 0.1);
      g.simulate(0.2);
      rel(c);
      put(c, 'steak', 5);
      rel(KD.net.tub.stack);
      put(KD.net.tub.stack, 'sardine', 20);
      rel(pen.tray);
      put(pen.tray, 'sardine', E.feedCap - 3);
      T.teleport(...K.sardine.boxStand);
      g.simulate(1.6);
      const picked = { sardine: c.countOf('sardine'), steak: c.countOf('steak'), box: KD.net.tub.count };
      T.teleport(...K.pens[0].stand);
      g.simulate(1.2);
      const fed = { sardine: c.countOf('sardine'), steak: c.countOf('steak'), tray: pen.tray.count };
      // 되돌리기: 정어리 2마리를 든 채 먹이 칸이 꽉 찼다 → 상자에 서면 정어리만 되돌아간다
      put(c, 'sardine', 2);
      rel(pen.tray);
      put(pen.tray, 'sardine', E.feedCap);
      const box0 = KD.net.tub.count;
      T.teleport(...K.sardine.boxStand);
      g.simulate(1.2);
      const back = { sardine: c.countOf('sardine'), steak: c.countOf('steak'), box: KD.net.tub.count - box0 };
      rel(c);
      c.mixed = was;
      pen.growing = false;
      pen.food = 0;
      T.teleport(0.4, 0.1);
      return { picked, fed, back };
    }, [KINGDOM, ECON.kingdom]);
    check('Y2: 스테이크 5장을 실은 채로도 정어리 상자에서 먹이 칸 빈자리만큼(3마리) 집힌다(든 정어리만 센다: countOf)', mixed.picked.sardine === 3 && mixed.picked.steak === 5 && mixed.picked.box === 17, JSON.stringify(mixed.picked));
    check('Y2: 섞어 실은 품으로 먹이 칸에 서면 정어리만 놓이고 스테이크는 그대로다', mixed.fed.sardine === 0 && mixed.fed.steak === 5 && mixed.fed.tray === ECON.kingdom.feedCap, JSON.stringify(mixed.fed));
    check('Y2: 먹이 칸이 꽉 차 남은 정어리만 상자로 되돌아간다(스테이크는 그대로)', mixed.back.sardine === 0 && mixed.back.steak === 5 && mixed.back.box === 2, JSON.stringify(mixed.back));
    check('Y2: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 3. 일손·업그레이드·왕실 행차·대관식 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    await page.evaluate(UPTO_EXPO);
    const ups = await page.evaluate(([K, E]) => {
      const g = window.tunaDock.game;
      g.openKingdom();
      const cap0 = g.player.carry.capacity;
      const speed0 = g.player.speedMult;
      const plasma0 = g.lines.map((l) => l.laser.plasma || 1);
      for (const id of ['sardine', 'pen', 'omakase', 'dogsled', 'cutter', 'pen2', 'goldnet', 'feeder', 'palace', 'boat']) g.unlock(id, false);
      // 첫 고래가 23차례 뒤로 앞당겨져 이 판에서도 온다(왕실 행차를 붙잡는다): 이 블록은 왕국 일손만 본다
      if (g.whale) g.whale.t = 1e9;
      const KD = g.kingdom;
      // 플레이어는 캠프에 둔다: 섬은 일손이 돌린다
      g.simulate(70);
      const st = g.stats;
      return {
        cap: [cap0, g.player.carry.capacity],
        speed: [speed0, g.player.speedMult],
        netCatch: g.nets.map((n) => n.catchN()),
        gold: g.goldChanceNet(),
        tideOn: !!(g.tide && g.tide.active),
        auto: KD.net.auto,
        cutter: KD.bar.cutterHired,
        sardines: st.sardines,
        bluefin: st.bluefin,
        otoro: st.otoro,
        feederTrips: KD.pens.reduce((a, p) => a + p.tray.count + p.food + p.ripe.length, 0),
        palace: !!KD.palace,
        interval: KD.customerCfg().interval,
        plasma0,
      };
    }, [KINGDOM, ECON.kingdom]);
    check('Y3: 쾌속 썰매를 사면 32개 들고 털장화보다 더 빨리 달린다', ups.cap[0] === ECON.carryBag3 && ups.cap[1] === ECON.kingdom.carryBag4 && ups.speed[0] === ECON.bootsMult && ups.speed[1] === ECON.bootsMult * ECON.kingdom.dogSpeed, JSON.stringify({ cap: ups.cap, speed: ups.speed }));
    const goldWant = Math.min(ECON.kingdom.goldnet.cap, (ups.tideOn ? ECON.tide.goldChance : ECON.goldChance) * ECON.kingdom.goldnet.goldMult);
    check('Y3: 황금 그물: 큰 그물 둘이 8마리씩, 황금 확률 2.5배(금빛 물결 때는 상한까지)', ups.netCatch.every((n) => n === ECON.kingdom.goldnet.catch) && Math.abs(ups.gold - goldWant) < 1e-9, JSON.stringify({ ...ups, goldWant }));
    check('Y3: 정어리 배·먹이 일꾼·해체 장인이 있으면 플레이어 없이 섬이 돈다(정어리 → 참다랑어 → 대뱃살)', ups.auto && ups.cutter && ups.sardines > 0 && ups.bluefin > 0 && ups.otoro > 0, JSON.stringify(ups));
    check('Y3: 얼음 궁전을 사면 궁전이 서고 귀족 손님이 더 자주 온다', ups.palace && Math.abs(ups.interval[0] - ECON.kingdom.customer.interval[0] * ECON.kingdom.palaceMult) < 1e-9, JSON.stringify(ups));
    // 먹이 일꾼: 한 짐 12마리(먹이 칸 하나만큼), 걸음 4.2. 먹이 칸이 한 짐의 2/3(8칸) 이상 빈 가두리로만 간다(덜 빈 칸 앞에서 기다리지 않게)
    const feed = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const KD = g.kingdom;
      const F = KD.feeder;
      const fill = (st, n) => {
        st.clear((m) => g.pools.release(m));
        for (let i = 0; i < n; i++) {
          const m = g.pools.sardine();
          g.scene.add(m);
          st.add(m, { instant: true });
        }
      };
      if (!KD.net.tub.count) fill(KD.net.tub.stack, 8);
      const was = KD.pens.map((p) => p.tray.count);
      fill(KD.pens[0].tray, 5);
      fill(KD.pens[1].tray, 5);
      const none = F.plan(F);
      fill(KD.pens[1].tray, 4);
      const job = F.plan(F);
      KD.pens.forEach((p, i) => fill(p.tray, was[i]));
      return { carry: F.carry.capacity, speed: F.walkSpeed, none, jobPen: job ? KD.pens.findIndex((p) => p.sink === job.sink) : -1 };
    });
    check('Y3: 먹이 일꾼은 12마리씩 걸음 4.2로 나르고, 먹이 칸이 8칸 이상 빈 가두리로만 간다(7칸이면 쉰다)', feed.carry === ECON.kingdom.feeder.carry && feed.carry === 12 && feed.speed === ECON.kingdom.feeder.speed && feed.none === null && feed.jobPen === 1, JSON.stringify(feed));
    const plasma = await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.unlock('plasma', false);
      return g.lines.map((l) => l.laser.plasma);
    });
    check('Y3: 플라즈마 레이저: 레이저 셋이 1.5배', plasma.length === 3 && plasma.every((v) => v === ECON.kingdom.laserMult), JSON.stringify(plasma));
    // 왕실 행차: 플레이어가 임금님 발판에 서 있어야 대뱃살이 왕에게 간다. 캠프에 있으면 장인이 썰어도 접시는 카운터로 가고 왕은 기다린다.
    // 섬에서는 안내 띠·화살표가 임금님 발판을 가리키고(대왕 참치 안내보다 먼저), 발판에 서면 카운터의 대뱃살과 갓 썬 것이 왕에게 가서
    // 다 받으면 왕실 만족이 한 번 오른다
    const royal = await page.evaluate(([drive, S]) => {
      const T = window.tunaDock;
      const g = T.game;
      g.unlock('royal', false);
      const KD = g.kingdom;
      const R = KD.royal;
      const bar = KD.bar;
      T.teleport(0.4, 0.1);
      R.t = 0;
      g.simulate(0.5);
      const came = { state: R.state, pad: R.btn.visible };
      g.simulate(drive + 0.5);
      const waiting = R.state;
      const need = R.need;
      // 장인이 썰 참다랑어를 넉넉히(다 자란 것 둘을 가두리에), 카운터에는 자리를: 플레이어가 캠프에 있는 동안 접시는 카운터로 간다
      while (bar.shop.stack.count > 10) g.pools.release(bar.shop.stack.take());
      KD.pens[0].ripe.push(false, false);
      KD.pens[0].addSwimmer(false, false);
      KD.pens[0].addSwimmer(false, false);
      const made0 = bar.made;
      g.simulate(9);
      const away = { got: R.got, made: bar.made - made0, state: R.state, serving: R.serving() };
      // 섬 광장(발판 밖)에 서면: 안내 띠가 임금님 발판을 가리킨다(대왕 참치가 와도 섬에서는 행차가 먼저)
      g.stats.giants = Math.max(1, g.stats.giants);
      const gs = g.giant ? g.giant.state : null;
      if (g.giant) g.giant.state = 'warn';
      T.teleport(-28.4, -2.6);
      g.updateGoal(g.t, 0);
      const strip = { text: document.getElementById('goal-text').textContent, arrow: g.arrow.visible, ax: g.arrow.position.x, az: g.arrow.position.z };
      if (g.giant) g.giant.state = gs;
      // 임금님 발판에 선다
      T.teleport(S.x, S.z);
      const royals0 = g.stats.royals;
      g.simulate(0.6);
      const on = { got: R.got, serving: R.serving(), onPad: R.onPad };
      for (let i = 0; i < 160 && R.state === 'wait'; i++) g.simulate(0.5);
      const after = R.state;
      g.simulate(1);
      return { came, waiting, need, away, strip, on, state: after, padAfter: R.btn.visible, royals: g.stats.royals - royals0, missed: g.stats.royalsMissed, rev: g.stats.royalRevenue };
    }, [ECON.kingdom.royal.drive, KINGDOM.royalServe]);
    check('Y3: 왕실 행차가 오면 임금님 발판이 뜬다', royal.came.state === 'come' && royal.came.pad && royal.waiting === 'wait' && royal.need === ECON.kingdom.royal.wants[0], JSON.stringify(royal));
    check('Y3: 플레이어가 임금님 발판에 없으면 장인이 썰어도 왕은 받지 않는다(접시는 카운터로, 왕은 기다린다)', royal.away.got === 0 && royal.away.made > 0 && royal.away.state === 'wait' && !royal.away.serving, JSON.stringify(royal.away));
    check('Y3: 섬에서는 왕실 행차 안내가 대왕 참치 안내보다 먼저이고 화살표가 임금님 발판을 가리킨다', /임금님 발판/.test(royal.strip.text) && royal.strip.arrow && Math.hypot(royal.strip.ax - KINGDOM.royalServe.x, royal.strip.az - KINGDOM.royalServe.z) < 0.01, JSON.stringify(royal.strip));
    check('Y3: 임금님 발판에 서면 대뱃살이 왕에게 가고, 다 받으면 왕실 만족이 한 번 오르고 발판이 사라진다', royal.on.onPad && royal.on.got > 0 && royal.state === 'leave' && royal.royals === 1 && royal.rev > 0 && !royal.padAfter, JSON.stringify(royal));
    // 돌아가는 썰매(이미 값을 치렀다)를 저장하면 그 접시는 카운터로 접지 않는다(다시 열어 두 번 팔지 않게). 다음 행차는 다음 간격의 가장 긴 값 뒤
    // (새로 고침으로 간격을 줄이지 못하게): 대관식 조건(왕실 만족 3번)이 남았으니 짧은 간격(everyPre)의 끝 값
    const leaveSave = await page.evaluate(() => {
      const KD = window.tunaDock.game.kingdom;
      const R = KD.royal;
      const d = KD.serialize();
      return { state: R.state, tray: R.tray.count, extra: d.bar.counter.length - KD.bar.serialize([]).counter.length, t: d.royal.t, visits: d.royal.visits, live: R.visits };
    });
    check('Y3: 돌아가는 왕실 썰매를 저장해도 값을 치른 접시가 카운터로 돌아오지 않고, 다음 행차는 짧은 간격의 끝 값 뒤', leaveSave.state === 'leave' && leaveSave.tray > 0 && leaveSave.extra === 0 && leaveSave.t === ECON.kingdom.royal.everyPre[1] && leaveSave.visits === leaveSave.live, JSON.stringify(leaveSave));
    // 행차 간격: 대관식 조건의 왕실 만족이 남은 동안은 everyPre, 다 채우면 every. 불러올 때도 남은 판은 everyPre 끝 값보다 늦지 않다
    const gaps = await page.evaluate(([drive, need]) => {
      const g = window.tunaDock.game;
      const R = g.kingdom.royal;
      for (let i = 0; i < 20 && R.state !== 'off'; i++) g.simulate(drive / 4);
      const pre = { state: R.state, t: R.t, gap: R.gap() };
      const r0 = g.stats.royals;
      g.stats.royals = need;
      const done = R.gap();
      g.stats.royals = r0;
      const t0 = R.t;
      R.restore({ t: 125, visits: R.visits });
      const restored = R.t;
      R.t = t0;
      return { pre, done, restored };
    }, [ECON.kingdom.royal.drive, ECON.coronationNeeds.royals]);
    const RY = ECON.kingdom.royal;
    check('Y3: 왕실 만족이 대관식 조건보다 모자라면 다음 행차가 짧은 간격(everyPre)으로, 다 채우면 보통 간격(every)으로 온다', gaps.pre.state === 'off' && gaps.pre.t >= RY.everyPre[0] - 1 && gaps.pre.t <= RY.everyPre[1] && gaps.pre.gap.join() === RY.everyPre.join() && gaps.done.join() === RY.every.join() && gaps.restored === RY.everyPre[1], JSON.stringify(gaps));
    const miss = await page.evaluate(([wait, drive]) => {
      const T = window.tunaDock;
      const g = T.game;
      const KD = g.kingdom;
      const R = KD.royal;
      // 플레이어는 캠프에 있다(행차를 모른 척한다)
      T.teleport(0.4, 0.1);
      // 해체대를 멈춘다(장인이 썰 참다랑어를 다 치운다): 받을 대뱃살이 없다
      for (const p of KD.pens) {
        p.ripe.length = 0;
        p.tray.clear((m) => g.pools.release(m));
        p.food = 0;
        p.growing = false;
      }
      KD.net.auto = false;
      KD.feeder.source = { stack: { count: 0 }, stand: KD.feeder.source.stand };
      if (KD.bar.onBoard) {
        KD.bar.onBoard.fish.removeFromParent();
        KD.bar.onBoard = null;
      }
      for (let i = 0; i < 40 && R.state !== 'off'; i++) g.simulate(1);
      // 앞 행차가 방금 끝났다: 큰 사건 사이 쉼(25초, 같은 사건도 쉰다)은 건너뛰고 바로 부른다
      g.eventEnd.key = null;
      R.t = 0;
      g.simulate(0.5);
      // 이번 행차는 다 받을 수 없게(남은 접시가 아무리 와도 모자라게) 해서 시간이 다 되는 갈래를 본다
      R.need = 9999;
      // 기다리는 중에 저장하면: 썰매에 받은 접시(아직 값을 안 치렀다)는 카운터로 접고, 이 행차는 세지 않는다(다시 열면 같은 차례로)
      g.simulate(drive + 1);
      if (R.state === 'wait' && R.tray.count === 0) {
        const m = g.pools.otoro(false);
        g.scene.add(m);
        R.tray.add(m, { instant: true });
      }
      const d = KD.serialize();
      const ws = { state: R.state, tray: R.tray.count, extra: d.bar.counter.length - KD.bar.serialize([]).counter.length, t: d.royal.t, visits: d.royal.visits, live: R.visits, gapMax: R.gap()[1] };
      const missed0 = g.stats.royalsMissed;
      const royals0 = g.stats.royals;
      g.simulate(wait - drive - 1);
      return { missed: g.stats.royalsMissed - missed0, royals: g.stats.royals - royals0, got: R.got, state: R.state, ws };
    }, [ECON.kingdom.royal.drive + ECON.kingdom.royal.stay + 2, ECON.kingdom.royal.drive]);
    check('Y3: 행차를 모른 척하면(임금님 발판에 아무도 없다) 왕은 한 접시도 못 받고 시간이 다 되면 돌아간다(놓친 행차)', miss.missed === 1 && miss.royals === 0 && miss.got === 0 && miss.state === 'leave', JSON.stringify(miss));
    // 섬에서는 대왕 참치 안내가 안내 띠·화살표를 가져가지 않는다(처음 오는 대왕 참치만 띄운다). 캠프에서는 그대로 뜬다(행차는 돌아가는 중이다)
    const giantStrip = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const G = g.giant;
      if (!G) return null;
      const keep = { state: G.state, giants: g.stats.giants, first: g.firsts.has('giant') };
      const read = () => {
        g.updateGoal(g.t, 0);
        return document.getElementById('goal-text').textContent;
      };
      G.state = 'warn';
      g.firsts.delete('giant');
      g.stats.giants = 1;
      T.teleport(-28.4, -2.6);
      const isle = read();
      g.stats.giants = 0;
      const first = read();
      g.stats.giants = 1;
      T.teleport(0.4, 0.1);
      const camp = read();
      G.state = keep.state;
      g.stats.giants = keep.giants;
      if (keep.first) g.firsts.add('giant');
      return { isle, first, camp, royal: g.kingdom.royal.state };
    });
    check('Y3: 섬에서는 대왕 참치 안내가 띠를 가져가지 않고(처음 오는 대왕 참치만 띄운다), 캠프에서는 그대로 뜬다', !!giantStrip && !['come', 'wait'].includes(giantStrip.royal) && !/대왕 참치/.test(giantStrip.isle) && /대왕 참치/.test(giantStrip.first) && /대왕 참치/.test(giantStrip.camp), JSON.stringify(giantStrip));
    // 새로 고침으로 모자라는 행차를 다시 받지 못하게(기록 시간 이득): 그 행차는 놓친 것으로 세고, 다음 행차는 간격의 가장 긴 값 뒤에
    check('Y3: 기다리는 왕실 썰매를 저장하면 받은 접시는 카운터로 접고, 그 행차는 놓친 것으로 세며 다음 행차는 간격의 가장 긴 값 뒤에 온다', miss.ws.state === 'wait' && miss.ws.extra === miss.ws.tray && miss.ws.tray > 0 && miss.ws.visits === miss.ws.live && miss.ws.t === miss.ws.gapMax, JSON.stringify(miss.ws));
    // 대관식: 마지막 차례에 혼자 뜨고, 조건(대뱃살·왕실 만족·강화)을 채우면 열린다
    const coro = await page.evaluate((last2) => {
      const g = window.tunaDock.game;
      g.unlock('goldpen', false);
      // 남은 3단계 해금(왕실 등급 넷 등)도 다 산다: 대관식은 3단계를 다 산 뒤에 뜬다
      for (const p of g.pads) if (p.def.step > last2 && p.def.step < g.padById.get('coronation').def.step && !g.unlocked.has(p.def.id)) g.unlock(p.def.id, false);
      g.refreshPads(false);
      const pad = g.padById.get('coronation');
      const vis = pad.visible;
      const lockedOpen = g.padOpen(pad);
      const lockText = g.needsText(pad.def);
      g.stats.otoro = 9999;
      g.stats.royals = 9;
      for (const p of g.mastery.pads) p.level = 3;
      const open = g.padOpen(pad);
      g.money = 1e7;
      g.unlock('coronation', true);
      const pc = g.kingdom.playerCrown;
      return { vis, lockedOpen, lockText, open, coro: g.coroDone, coroTime: g.stats.coroTime, allBuilt: g.stageBuilt(3), crown: !!pc && pc.parent === g.player.avatar.root && pc.visible };
    }, LAST_STEP2);
    check('Y3: 대관식은 3단계를 다 산 뒤 혼자 뜨고, 조건이 남으면 잠긴다', coro.vis && !coro.lockedOpen && /대뱃살/.test(coro.lockText) && coro.open, JSON.stringify(coro));
    check('Y3: 대관식을 열면 3단계 끝(대관식 시각, 왕좌는 서지 않는다)', coro.coro && Number.isFinite(coro.coroTime) && coro.allBuilt, JSON.stringify(coro));
    check('Y3: 대관식을 열면 플레이어가 왕관을 쓴다', coro.crown, JSON.stringify(coro));
    // 왕관은 비니 밴드 바로 위(모델 높이 HEAD_TOP - 0.1 = 0.860)에 앉고, 셰이더의 머리 자세를 그대로 따른다: 걸으면 윗몸 뒤뚱(rZ)과
    // 머리 도리(rY)만큼 옆으로 기울고 돈다(앞으로 기우는 것만 따르면 걸을 때 머리가 테 안에서 흔들린다)
    const crownPose = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const KD = g.kingdom;
      const pc = KD.playerCrown;
      const a = g.player.avatar;
      const keep = { walk: a.walk, phase: a.phase, cheerW: a.cheerW, carryW: a.carryW, lean: a.lean, t: a.t };
      Object.assign(a, { walk: 0, phase: 0, cheerW: 0, carryW: 0, lean: 0, t: 0 });
      KD.followCrown();
      const rest = { y: pc.position.y / a.size, x: pc.position.x, z: pc.position.z };
      Object.assign(a, { walk: 1, phase: Math.PI / 2 });
      KD.followCrown();
      const walk = { x: pc.position.x / a.size, qy: pc.quaternion.y, qz: pc.quaternion.z };
      Object.assign(a, keep);
      KD.followCrown();
      return { rest, walk };
    });
    check(
      'Y3: 왕관은 비니 밴드 위(모델 높이 0.86)에 앉고, 걸을 때 머리 자세(윗몸 뒤뚱·머리 도리)를 따라 옆으로 기울고 돈다',
      Math.abs(crownPose.rest.y - 0.86) < 0.005 && Math.abs(crownPose.rest.x) < 1e-9 && Math.abs(crownPose.rest.z) < 1e-9 && Math.abs(crownPose.walk.x) > 0.01 && Math.abs(crownPose.walk.qy) > 0.01 && Math.abs(crownPose.walk.qz) > 0.01,
      JSON.stringify(crownPose),
    );
    await page.waitForFunction(() => !document.getElementById('finale3').hidden, null, { timeout: 8000 });
    const card = await page.evaluate(() => {
      const el = document.getElementById('finale3');
      const t = (k) => el.querySelector(`[data-k="${k}"]`).textContent;
      return { total: t('total'), otoro: t('otoro'), note: t('note'), paused: window.tunaDock.game.paused };
    });
    check('Y3: 3단계 완성 카드: 대관식까지 걸린 시간, 판 대뱃살, 연습 판 문구', /분|초/.test(card.total) && /접시/.test(card.otoro) && card.note === '연습 판이라 기록이 남지 않아요' && card.paused, JSON.stringify(card));
    // 다 지은 뒤 안내 띠: 다음 단계가 가장 싼 강화 패드를 살 돈이 있으면 '강화할 수 있어요 · 이름 Lv.n'(화살표는 가만히 서 있으면), 아니면 매출 줄
    const post = await page.evaluate(() => {
      const g = window.tunaDock.game;
      // 카드를 닫는다(축하·카드 동안은 목표 띠가 쉰다: regress.mjs A-late)
      document.getElementById('btn-continue3').click();
      const read = () => {
        g.updateGoal(g.t, 0);
        return { text: document.getElementById('goal-text').textContent, arrow: g.arrow.visible, ax: g.arrow.position.x, az: g.arrow.position.z };
      };
      const m0 = g.money;
      const idle0 = g.idleT;
      // 재는 동안 대왕 참치 안내(캠프에서는 먼저 뜬다)가 끼지 않게
      const G = g.giant;
      const gs = G ? G.state : null;
      if (G) G.state = 'off';
      window.tunaDock.teleport(0.4, 0.1);
      // 대관식 뒤에는 4단계 문(참치 파티 패드)이 뜨고 안내 띠가 그쪽을 가리킨다. 그다음 4~6단계까지 다 지은 판으로 잰다
      const door4 = g.padById.get('partygate').visible && !g.padById.get('partygate').done;
      g.money = 0;
      const next4 = read().text;
      for (const p of g.pads) if (!g.unlocked.has(p.def.id)) g.unlock(p.def.id, false);
      for (const n of [4, 5, 6]) g.lateSeen[n] = true;
      // 4~6단계 모듈의 첫 안내(파티 pt1·pt2, 페스티벌 ft1~ft3: 손님에게 처음 낸 판에서 끝난다)도 끝낸 것으로: 다 지은 판으로 건너뛴 이 판은
      // 연회 손님이 0명이라(대연회 조건 60명을 채운 진짜 판과 달리) '모둠을 연회 차림대에 놓아요'가 강화·매출 줄 앞에 선다
      for (const k of ['pt1', 'pt2', 'ft1', 'ft2', 'ft3']) g.firsts.add(k);
      const mp = g.mastery.cheapest();
      g.money = 0;
      const poor = read();
      g.money = 1e12;
      g.idleT = 0;
      const rich = read();
      g.idleT = 10;
      const idle = read();
      g.money = m0;
      g.idleT = idle0;
      if (G) G.state = gs;
      return { door4, next4, poor, rich, idle, want: mp ? `${mp.track.name} Lv.${mp.level + 1}` : null, at: mp ? [mp.x, mp.z] : null, all: g.allBuilt() };
    });
    check(
      'Y3: 대관식 뒤 안내 띠는 4단계 문(참치 파티)을 가리키고, 6단계까지 다 지은 뒤 강화할 돈이 있으면 "강화할 수 있어요 · 이름 Lv.n"(가만히 서 있으면 화살표가 그 패드를, 돈이 없으면 "참치랜드 장사 중" 매출 줄)',
      (READY4 ? post.door4 && /참치 파티/.test(post.next4) : !post.door4) && post.all && !!post.want && post.rich.text === `강화할 수 있어요 · ${post.want}` && /참치랜드 장사 중/.test(post.poor.text) && post.idle.arrow && Math.hypot(post.idle.ax - post.at[0], post.idle.az - post.at[1]) < 0.01,
      JSON.stringify(post),
    );
    // 대관식을 연 판은 불러와도 왕관을 쓴 채로 선다
    const crownSave = await page.evaluate(() => window.tunaDock.game.serialize());
    check('Y3: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
    const r = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(crownSave)} } } };`);
    await r.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const again = await r.page.evaluate(() => {
      const g = window.tunaDock.game;
      const pc = g.kingdom && g.kingdom.playerCrown;
      return { coro: g.coroDone, crown: !!pc && pc.parent === g.player.avatar.root, y: pc ? pc.position.y : null };
    });
    check('Y3: 대관식을 연 판을 불러오면 플레이어가 왕관을 쓴 채로 선다', again.coro && again.crown && again.y > 1, JSON.stringify(again));
    check('Y3: 콘솔 에러 없음(대관식 뒤 불러온 판)', r.errors.length === 0, r.errors.slice(0, 3).join(' | '));
    await r.ctx.close();
  }

  // ───── 4. 저장·불러오기와 옛 판에서 이미 속은 저장 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    await page.evaluate(UPTO_EXPO);
    const saved = await page.evaluate(([K]) => {
      const g = window.tunaDock.game;
      g.openKingdom();
      for (const id of ['sardine', 'pen', 'omakase', 'dogsled', 'cutter', 'pen2', 'feeder']) g.unlock(id, false);
      const KD = g.kingdom;
      for (let i = 0; i < 30; i++) KD.net.tub.stack.add(g.pools.sardine(), { instant: true });
      // 나르는 중인 정어리: 먹이 일꾼 품에 5마리(가두리로 가는 중), 그물 속에 3마리(던져서 끌어오는 중). 저장하면 상자로 접는다(상한 32 위로도)
      for (let i = 0; i < 5; i++) KD.feeder.carry.add(g.pools.sardine(), { instant: true });
      KD.feeder.state = 'toSink';
      // 그물 속 정어리는 그물이 만드는 헤엄치는 정어리(꼬리가 있다)다: 상자에 쌓는 정어리 접시를 넣으면 끌어오는 동안 꼬리를 못 찾아 터진다
      for (let i = 0; i < 3; i++) {
        const f = KD.net.makeFish();
        f.userData.id = i;
        g.scene.add(f);
        KD.net.caught.push(f);
      }
      KD.net.state = 'haul';
      for (let i = 0; i < 7; i++) KD.pens[0].tray.add(g.pools.sardine(), { instant: true });
      KD.pens[1].ripe.push(true);
      KD.pens[1].addSwimmer(true, false);
      KD.bar.pullFromRack();
      KD.bar.onBoard = { fish: KD.bar.onBoard ? KD.bar.onBoard.fish : null, gold: false, left: 4 };
      for (let i = 0; i < 5; i++) KD.bar.shop.stack.add(g.pools.otoro(i === 0), { instant: true });
      const d = g.serialize();
      return { d, want: { box: KD.net.tub.count + 5 + 3, sardines: g.stats.sardines + 3, tray0: KD.pens[0].tray.count, ripe1: KD.pens[1].ripe.length + (KD.pens[1].rail.load ? 1 : 0), left: 4, counter: KD.bar.shop.stack.count, gold0: 1 } };
    }, [KINGDOM]);
    await ctx.close();
    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(saved.d)} } } };`);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const back = await b.page.evaluate(() => {
      const g = window.tunaDock.game;
      const KD = g.kingdom;
      return {
        kingdom: !!KD,
        box: KD ? KD.net.tub.count : null,
        tray0: KD ? KD.pens[0].tray.count : null,
        ripe1: KD ? KD.pens[1].ripe.length : null,
        left: KD && KD.bar.onBoard ? KD.bar.onBoard.left : null,
        counter: KD ? KD.bar.shop.stack.count : null,
        gold0: KD ? KD.bar.shop.stack.goldFlags()[0] : null,
        cutter: KD ? KD.bar.cutterHired : null,
        cap: g.player.carry.capacity,
        speed: g.player.speedMult,
        step: g.stepNow(),
        // 불러온 판은 섬이 처음부터 다 솟아 있다(솟는 장면 없이): 땅·구운 거리장·얼음 덩어리·다리·마루가 바로
        map: { ...g.world.mapState(), land: g.world.landAt(-31, -1.5), baked: g.world.bakedAt(-31, -1.5), bridge: KD ? KD.bridge.visible && KD.bridge.scale.y === 1 : null, floor: KD ? !!KD.floor : null },
        sardines: g.stats.sardines,
        feeder: KD && KD.feeder ? KD.feeder.carry.count : null,
      };
    });
    const w = saved.want;
    check('Y4: 불러오면 왕국·정어리 상자·먹이 칸·다 자란 참다랑어·해체대 위 남은 접시·카운터 대뱃살·쾌속 썰매(32개·빠르기)가 그대로', back.kingdom && back.box === w.box && back.tray0 === w.tray0 && back.ripe1 === w.ripe1 && back.left === w.left && back.counter === w.counter && back.gold0 === 1 && back.cutter && back.cap === ECON.kingdom.carryBag4 && back.speed === ECON.bootsMult * ECON.kingdom.dogSpeed, JSON.stringify({ back, w }));
    const bm = back.map;
    check('Y4: 왕국을 연 저장을 불러오면 섬이 바로 다 솟아 있다(땅·구운 거리장·참치 구역·얼음 덩어리·다리·마루)', bm.island && bm.raised && bm.land < -5 && bm.baked < -5 && bm.fishWestX0 === -21.5 && bm.berg.join() === '-17,-6.2' && bm.bridge === true && bm.floor === true, JSON.stringify(bm));
    check('Y4: 나르던 정어리(먹이 일꾼 품·그물 속)는 저장하면 상자로 접혀 상자 상한 위로도 그대로 돌아오고, 그물 속 정어리는 잡은 수에 센다', w.box > ECON.kingdom.boxCap && back.box === w.box && back.feeder === 0 && back.sardines === w.sardines, JSON.stringify({ back, w }));
    check('Y4: 콘솔 에러 없음(불러온 판)', b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
    await b.ctx.close();
    // 옛 판에서 장난 창('뻥이야 · 아직 없음' 또는 '3단계는 공짜야!')을 본 저장(firsts stage3)도 그대로 이어진다: 21차례 '참치 왕국'
    // 보통 패드가 뜨고 '3단계가 열렸어요!'를 한 번 알리며 화살표가 패드를 잠깐 가리킨다. 패드를 사면 열린다
    const old = { ...saved.d, unlocked: saved.d.unlocked.filter((id) => !STAGE3_IDS_LIST.includes(id)), kingdom: undefined, firsts: [...saved.d.firsts.filter((k) => k !== 'goal3' && k !== 'stage3pad' && k !== 'stage3back'), 'stage3'] };
    const c = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(old)} } } };`);
    await c.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const fooled = await c.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      const seen = [];
      const toast = g.ui.toast.bind(g.ui);
      g.ui.toast = (...a) => (seen.push([a[0], a[1]]), toast(...a));
      T.start();
      g.simulate(0.5);
      const kp = g.padById.get('kingdom');
      const first = { pad: kp.visible && !kp.done, island: g.world.mapState().island, peek: g.peekUntil > g.stats.time, kingdom: g.unlocked.has('kingdom') };
      g.simulate(1);
      const notes = seen.filter((x) => x[0] === '3단계가 열렸어요!');
      g.money = kp.def.cost + 1000;
      T.teleport(kp.x, kp.z);
      for (let i = 0; i < 40 && !g.unlocked.has('kingdom'); i++) g.simulate(0.1);
      return { ...first, notes, opened: g.unlocked.has('kingdom') && !!g.kingdom };
    });
    check('Y4: 예전 판에서 장난 창을 본 저장(왕국 안 엶)을 불러오면 섬은 없고, "참치 왕국" 보통 패드가 떠서 "3단계가 열렸어요!"를 한 번 알리고 화살표가 가리킨다. 사면 열린다', fooled.pad && fooled.island === false && !fooled.kingdom && fooled.peek && fooled.notes.length === 1 && fooled.opened, JSON.stringify(fooled));
    check('Y4: 콘솔 에러 없음(예전 판)', c.errors.length === 0, c.errors.slice(0, 3).join(' | '));
    await c.ctx.close();
    check('Y4: 콘솔 에러 없음(저장한 판)', errors.length === 0, errors.slice(0, 3).join(' | '));
  }

  // ───── 5. 왕실 등급(옛 설비가 올라간다)과 제자리 업그레이드가 느껴지는가 ─────
  // 값 배율, 산 순간 쌓여 있던 돈이 지갑으로, 그 뒤 돈다발이 쌓이지 않는다(금고), 왕실 표시, 봇이 금고를 주우러 가지 않는다,
  // 황금 그물이 금빛 물결 때 혼자 던진다, 저장·불러오기가 금고를 되살리고 저장된 돈다발 몫을 지갑에 넣는다
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    await page.evaluate(UPTO_EXPO);
    const sup = await page.evaluate(([S]) => {
      const g = window.tunaDock.game;
      g.openKingdom();
      const P = (kind, gold = false) => g.dishPrice({ userData: { kind, gold } });
      const prices = () => ({ steak: P('steak'), skewer: P('skewer'), gskewer: P('skewer', true), gui: P('gui'), jeon: P('jeon'), sushi: P('sushi'), tip: g.gourmetTip(), otoro: P('otoro') });
      const before = prices();
      const piles = () => ({ A: g.tables[0].cash, B: g.tables[1].cash, sushi: g.market.sushi.cash, stage: g.market.stage.cash, harbor: g.harbor.cash });
      // 돈다발마다 $500을 쌓아 둔다: 왕실 등급을 산 순간 지갑으로 들어가야 한다
      for (const c of Object.values(piles())) c.addBill(500, c.group.position, 0, true);
      // 박람회까지 돌린 1초 동안 손님이 낸 돈도 쌓여 있을 수 있다: 산 순간 지갑에 들어갈 몫은 돈다발 합
      const pending = Object.values(piles()).reduce((s, c) => s + c.total, 0);
      const m0 = g.money;
      const col0 = g.stats.collected;
      const ids = ['sardine', 'pen', 'omakase', 'dogsled', 'cutter', 'pen2', 'royal', 'feeder', 'goldnet', 'palace', 'plasma', 'boat', 'goldpen'];
      for (const id of ids) g.unlock(id, false);
      // 왕실 등급 넷은 사는 순간처럼(튀어나오고 지폐가 금고로)
      for (const id of ['royalstand', 'royaldiner', 'royalsushi', 'royalport']) g.unlock(id, true);
      const paidIn = g.money - m0;
      const collected = g.stats.collected - col0;
      const after = prices();
      const autoNow = Object.fromEntries(Object.entries(piles()).map(([k, c]) => [k, { auto: !!c.auto, n: c.stack.count, total: c.total, chest: !!c.chest, decal: c.decal.visible }]));
      const marks = Object.fromEntries(Object.entries(g.supplyMarks || {}).map(([k, v]) => [k, v.length]));
      // 수출선: 상자 넷을 싣고 가득 찬 셈으로 떠나면 상자 값 × 왕실 항구 배율(가득 1.5배·황금 레이저 1.5배와 곱한다), 돈은 바로 지갑으로
      const ship = g.harbor.ship;
      ship.bed.clear((m) => g.pools.release(m));
      for (let i = 0; i < 4; i++) ship.bed.add(g.pools.crate(false), { instant: true });
      const sr0 = g.stats.shipRevenue;
      const sm0 = g.money;
      ship.finish(true);
      const shipV = g.stats.shipRevenue - sr0;
      const shipMoney = g.money - sm0;
      // 섬에 서서 2분: 옛 설비 손님은 계속 사 가고(일꾼이 나른다), 돈다발은 쌓이지 않고 매출만큼 지갑으로 들어온다
      const pl = g.player;
      pl.x = -30;
      pl.z = -2;
      pl.root.position.set(pl.x, 0.5, pl.z);
      const r0 = { sold: g.stats.sold, sushi: g.stats.sushi, dishes: g.stats.dishes, money: g.money };
      g.simulate(120);
      const run = { sold: g.stats.sold - r0.sold, sushi: g.stats.sushi - r0.sushi, dishes: g.stats.dishes - r0.dishes, money: g.money - r0.money, piles: Object.values(piles()).map((c) => c.stack.count + c.overflow) };
      // 봇은 금고를 주우러 가지 않는다(남은 돈다발은 섬의 대뱃살 바 돈다발뿐)
      const pick = g.autopilot.pickPile();
      return { before, after, pending, paidIn, collected, autoNow, marks, shipV, shipMoney, run, pick: pick ? (pick === g.kingdom.bar.cash ? 'kingdom' : 'old') : null, speed: g.player.speedMult };
    }, [ECON.kingdom.supply]);
    const S = ECON.kingdom.supply;
    const times = (a, b, m) => Math.abs(b - a * m) <= m;
    check('Y5: 왕국을 열기 전 값은 1·2단계 그대로(왕실 등급 배율 없음)', sup.before.steak === Math.round(ECON.steakPrice * ECON.premiumMult) && sup.before.sushi === Math.round(ECON.sushi.price * 1.5 * ECON.premiumMult), JSON.stringify(sup.before));
    check(
      'Y5: 왕실 판매대·식당·초밥 바: 스테이크·꼬치·구이·덮밥·미식가 팁·초밥 값이 배율만큼, 대뱃살은 그대로',
      times(sup.before.steak, sup.after.steak, S.stand) && times(sup.before.skewer, sup.after.skewer, S.stand) && times(sup.before.gskewer, sup.after.gskewer, S.stand) && times(sup.before.gui, sup.after.gui, S.diner) && times(sup.before.jeon, sup.after.jeon, S.diner) && times(sup.before.tip, sup.after.tip, S.diner) && times(sup.before.sushi, sup.after.sushi, S.sushi) && sup.after.otoro === sup.before.otoro,
      JSON.stringify({ before: sup.before, after: sup.after }),
    );
    check('Y5: 왕실 항구: 상자 값 × 배율(가득·황금 레이저와 곱한다), 대금은 바로 지갑으로', sup.shipV === Math.round(4 * ECON.ship.perCrate * ECON.ship.fullMult * S.port * ECON.premiumMult) && sup.shipMoney === sup.shipV, JSON.stringify({ shipV: sup.shipV, money: sup.shipMoney }));
    check('Y5: 왕실 등급을 산 순간 돈다발 다섯(판매대 둘·초밥 바·해체쇼·수출)에 쌓여 있던 돈이 지갑으로 들어오고 금고가 선다', sup.pending >= 2500 && sup.paidIn === sup.pending && sup.collected === sup.pending && Object.values(sup.autoNow).every((p) => p.auto && p.n === 0 && p.total === 0 && p.chest && !p.decal), JSON.stringify({ pending: sup.pending, paidIn: sup.paidIn, collected: sup.collected, piles: sup.autoNow }));
    check('Y5: 왕실 표시가 선다(판매대 간판 둘과 메뉴판에 왕관 받침, 초밥 바 지붕 깃발, 부두 깃발과 수출선 왕관·돛대 깃발)', sup.marks.royalstand === 2 && sup.marks.royaldiner === 1 && sup.marks.royalsushi === 1 && sup.marks.royalport === 3, JSON.stringify(sup.marks));
    check('Y5: 그 뒤 옛 설비가 팔아도 돈다발은 쌓이지 않고 돈이 지갑으로 들어온다(섬에 서 있는 2분)', sup.run.sold > 0 && sup.run.sushi > 0 && sup.run.money > 0 && sup.run.piles.every((n) => n === 0), JSON.stringify(sup.run));
    check('Y5: 봇은 금고를 주우러 가지 않는다(남는 돈다발은 섬의 대뱃살 바 돈다발뿐)', sup.pick === null || sup.pick === 'kingdom', JSON.stringify({ pick: sup.pick }));
    // 황금 그물: 금빛 물결 동안 발판을 안 밟아도 큰 그물 둘이 던진다(물결이 아니면 던지지 않는다)
    const net = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const T = g.tide;
      const idle = () => g.nets.map((n) => n.state);
      // 그물마다 상자에 쏟은 수를 센다(로봇팔이 건진 참치는 세지 않는다)
      const dumped = g.nets.map(() => 0);
      g.nets.forEach((n, i) => {
        const f = n.dumpFish.bind(n);
        n.dumpFish = (m) => {
          dumped[i]++;
          f(m);
        };
      });
      T.state = 'off';
      T.t = 999;
      g.simulate(6);
      const off = idle();
      const d0 = [...dumped];
      for (const n of g.nets) n.tub.fish.splice(0).forEach((m) => m.removeFromParent());
      T.state = 'on';
      T.t = 20;
      g.simulate(1.5);
      const on = idle();
      g.simulate(10);
      const caught = dumped.map((v, i) => v - d0[i]);
      for (const n of g.nets) delete n.dumpFish;
      return { off, on, caught, gold: g.nets.map((n) => !!n.goldNet), pressed: g.nets.map((n) => n.pressed) };
    });
    check('Y5: 황금 그물은 금빛 물결 때 혼자 던지고(발판을 안 밟아도), 물결이 아니면 쉰다', net.off.every((s) => s === 'idle') && net.on.every((s) => s !== 'idle') && net.caught.every((n) => n >= ECON.kingdom.goldnet.catch) && net.gold.every(Boolean) && net.pressed.every((p) => !p), JSON.stringify(net));
    // 저장 → 불러오기: 금고는 해금으로 되살아나고, 저장에 남은 돈다발 몫(손댄 저장이나 옛 저장)은 지갑으로 들어간다
    const saved = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const d = JSON.parse(JSON.stringify(g.serialize()));
      d.cash = [[300], [200]];
      d.market.cash = [150];
      d.market.stageCash = [50];
      d.harbor.cash = [100];
      return { d, money: d.money };
    });
    await ctx.close();
    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(saved.d)} } } };`);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const back = await b.page.evaluate(() => {
      const g = window.tunaDock.game;
      const piles = [g.tables[0].cash, g.tables[1].cash, ...g.market.cashPiles(), g.harbor.cash];
      return { money: g.money, piles: piles.map((c) => ({ auto: !!c.auto, n: c.stack.count + c.overflow, chest: !!c.chest })), marks: Object.keys(g.supplyMarks || {}).sort().join(), shown: g.ui.shown, steak: g.dishPrice({ userData: { kind: 'steak', gold: false } }) };
    });
    check('Y5: 불러오면 금고·표시·값이 그대로이고 저장에 남은 돈다발 몫($800)은 지갑으로 들어간다(바닥에 지폐가 서지 않는다)', back.money === saved.money + 800 && back.piles.every((p) => p.auto && p.n === 0 && p.chest) && back.marks === 'royaldiner,royalport,royalstand,royalsushi' && back.shown === back.money && back.steak === sup.after.steak, JSON.stringify({ back, saved: saved.money }));
    check('Y5: 콘솔 에러 없음', errors.length === 0 && b.errors.length === 0, [...errors, ...b.errors].slice(0, 3).join(' | '));
    await b.ctx.close();
  }
  // ───── 5. 문: 박람회 카드가 3단계를 가리키고, 카드를 닫으면 '참치 왕국' 패드를 알린다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    await page.evaluate(UPTO_EXPO);
    // 카드가 320×568 화면 안에 스크롤 없이 들어가는지(튀어나오는 움직임은 끝낸 크기로 잰다), 단추 글이 한 줄인지
    const expo = await page.evaluate(async () => {
      const g = window.tunaDock.game;
      g.showExpo();
      if (document.fonts) await document.fonts.ready;
      const card = document.querySelector('#finale2 .card');
      for (const a of card.getAnimations()) a.finish();
      const c = card.getBoundingClientRect();
      const btn = document.getElementById('btn-continue2');
      const r = document.createRange();
      r.selectNodeContents(btn);
      const lines = new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size;
      return { label: btn.textContent, lines, fits: c.top >= 0 && c.bottom <= innerHeight + 0.5 && card.scrollHeight <= card.clientHeight + 1 };
    });
    check('Y5: 2단계를 다 산 판의 박람회 카드는 계속 단추가 "3단계: 참치 왕국으로"(320×568에서 한 줄, 카드는 스크롤 없이 들어간다)', expo.label === '3단계: 참치 왕국으로' && expo.lines === 1 && expo.fits, JSON.stringify(expo));
    await page.click('#btn-continue2');
    // 카드를 닫으면 '3단계가 열렸어요!'를 한 번 알리고 화살표가 패드를 가리킨다. 패드를 사면 왕국이 열린다
    const door = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const seen = [];
      const toast = g.ui.toast.bind(g.ui);
      g.ui.toast = (...a) => (seen.push([a[0], a[1]]), toast(...a));
      g.firsts.delete('stage3pad');
      g.simulate(0.6);
      const kp = g.padById.get('kingdom');
      const note = seen.filter((x) => x[0] === '3단계가 열렸어요!');
      g.money = kp.def.cost + 1000;
      T.teleport(kp.x, kp.z);
      for (let i = 0; i < 40 && !g.unlocked.has('kingdom'); i++) g.simulate(0.1);
      return { note, sub: note.length ? note[0][1] : null, kingdom: g.unlocked.has('kingdom') && !!g.kingdom };
    });
    check('Y5: 박람회 카드를 닫으면 "3단계가 열렸어요! / 시장 동쪽 끝의 참치 왕국 패드를 밟아요"를 한 번, 패드를 사면 왕국이 열린다', door.note.length === 1 && /참치 왕국 패드/.test(door.sub) && door.kingdom, JSON.stringify(door));
    // 왕국을 연 뒤에 박람회 카드를 다시 띄우면(새로 고친 판) 계속 단추는 그대로
    const expo2 = await page.evaluate(() => {
      window.tunaDock.game.showExpo();
      return document.getElementById('btn-continue2').textContent;
    });
    await page.click('#btn-continue2');
    check('Y5: 왕국을 연 판의 박람회 카드는 계속 단추가 "계속 장사하기"', expo2 === '계속 장사하기', expo2);
    check('Y5: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 6. 대관식 기록: 3단계 구간 최고, 얼마나 빨라졌는지, 시작 화면·메뉴 ─────
  {
    // 실제 저장소를 쓴다(?nosave 없음). 옛 꼴 대관식 기록(3단계 칸 없음)과 박람회 기록을 먼저 둔다.
    const { ctx, page, errors } = await open('?nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const old3 = await page.evaluate(() => {
      localStorage.setItem('tuna-camp-best3-v1', JSON.stringify({ time: 3000, expo: 1700, at: 1 }));
      localStorage.setItem('tuna-camp-best-v5', JSON.stringify({ time: 1500, fest: 600, at: 1 }));
      return window.tunaDock.game.constructor.loadBest3();
    });
    check('Y6: 3단계 칸이 없던 예전 대관식 기록도 불러오고, 3단계 최고는 그 판의 3단계 시간으로 친다', !!old3 && old3.time === 3000 && old3.split === 1300 && old3.prev === null, JSON.stringify(old3));
    await page.evaluate(UPTO_EXPO);
    await page.evaluate((ids) => {
      const g = window.tunaDock.game;
      g.stats.expoTime = 1500;
      g.openKingdom();
      for (const id of ids) if (id !== 'coronation' && !g.unlocked.has(id)) g.unlock(id, false);
      g.refreshPads(false);
      g.stats.otoro = 9999;
      g.stats.royals = 9;
      for (const p of g.mastery.pads) p.level = 3;
      g.money = 1e7;
      g.stats.time = 2700;
      g.unlock('coronation', true);
    }, S3);
    await page.waitForFunction(() => !document.getElementById('finale3').hidden, null, { timeout: 8000 });
    const readCard = `async () => {
      if (document.fonts) await document.fonts.ready;
      const el = document.getElementById('finale3');
      const q = (k) => el.querySelector('[data-k="' + k + '"]');
      const t = (k) => q(k).textContent.replace(/\\u00a0/g, ' ');
      const lines = (n) => Math.round(n.offsetHeight / parseFloat(getComputedStyle(n).lineHeight));
      const card = el.querySelector('.card');
      for (const a of card.getAnimations()) a.finish();
      const c = card.getBoundingClientRect();
      const btns = ['btn-continue3', 'btn-retry3'].map((id) => document.getElementById(id).getBoundingClientRect());
      return {
        kicker: t('kicker'),
        best: t('best'),
        note: t('note'),
        kickerLines: lines(q('kicker')),
        bestLines: lines(q('best')),
        fits: c.top >= 0 && c.bottom <= innerHeight + 0.5 && card.scrollHeight <= card.clientHeight + 1 && btns.every((b) => b.top >= 0 && b.bottom <= innerHeight + 0.5),
        stored: JSON.parse(localStorage.getItem('tuna-camp-best3-v1') || 'null'),
      };
    }`;
    const c1 = await page.evaluate(`(${readCard})()`);
    check(
      'Y6: 새 대관식 기록: 같은 칸에 3단계 최고(대관식 - 박람회)와 깬 앞 기록이 남고, 카드 머리글이 얼마나 빨라졌는지, 아래 줄이 "대관식 최고 … · 3단계 최고 …". 안내 줄은 비어 있다',
      !!c1.stored && c1.stored.time === 2700 && c1.stored.split === 1200 && c1.stored.prev === 3000 && c1.kicker === '새 기록! 5분 00초 빨라졌어요' && c1.best === '대관식 최고 45분 00초 · 3단계 최고 20분 00초' && c1.note === '',
      JSON.stringify(c1),
    );
    check('Y6: 3단계 완성 카드는 320×568에서 스크롤 없이 단추 둘까지 들어가고, 머리글은 한 줄·기록 줄은 두 줄까지', c1.fits && c1.kickerLines === 1 && c1.bestLines <= 2, JSON.stringify(c1));
    // 전체는 느리지만 3단계가 더 빠른 판: 전체 기록은 그대로, 3단계 최고만 고친다. 둘 다 느리면 아무것도 안 적고 머리글은 '참치 왕이 되었어요!'
    const again = async (time, expoTime) => {
      await page.evaluate(
        ([time, expoTime]) => {
          const g = window.tunaDock.game;
          document.getElementById('btn-continue3').click();
          g.newRecord3 = false;
          g.newSplit3 = false;
          g.stats.time = time;
          g.stats.expoTime = expoTime;
          g.recordBest3();
          g.showCoronation();
        },
        [time, expoTime],
      );
      return page.evaluate(`(${readCard})()`);
    };
    const c2 = await again(2900, 1800);
    check('Y6: 전체는 느리고 3단계만 빠른 판: 전체 기록·깬 앞 기록은 그대로, 3단계 최고만 고치고 머리글은 "3단계 새 기록이에요!"', c2.stored.time === 2700 && c2.stored.expo === 1500 && c2.stored.prev === 3000 && c2.stored.split === 1100 && c2.kicker === '3단계 새 기록이에요!' && c2.best === '대관식 최고 45분 00초 · 3단계 최고 18분 20초', JSON.stringify(c2));
    const c3 = await again(3100, 1700);
    check('Y6: 둘 다 느린 판은 기록을 안 고치고 머리글은 "참치 왕이 되었어요!"', JSON.stringify(c3.stored) === JSON.stringify(c2.stored) && c3.kicker === '참치 왕이 되었어요!', JSON.stringify(c3));
    await page.click('#btn-continue3');
    await page.evaluate(() => window.tunaDock.game.save());
    // 시작 화면: 박람회 기록 줄 아래에 짧은 대관식 줄. 메뉴: 진행 줄 아래에 대관식 최고
    await page.reload();
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
    // 글 마디(<br>로 나뉜 글자 마디)마다 몇 줄로 그려졌는지와 오른쪽 끝
    const LINE_INFO = `window.__lineInfo = (el) => {
      const out = [];
      for (const n of el.childNodes) {
        if (n.nodeType !== 3) continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        const rects = [...r.getClientRects()].filter((b) => b.width > 0);
        out.push({ text: n.textContent, lines: new Set(rects.map((b) => Math.round(b.top))).size, right: Math.max(...rects.map((b) => b.right)) });
      }
      return out;
    }`;
    await page.evaluate(LINE_INFO);
    const start = await page.evaluate(async () => {
      if (document.fonts) await document.fonts.ready;
      const el = document.getElementById('best-line');
      return { hidden: el.hidden, parts: window.__lineInfo(el), w: innerWidth };
    });
    check(
      'Y6: 시작 화면에 "최고 기록 25분 00초" 아래 줄로 "대관식 45분 00초"(320px에서 줄마다 한 줄)',
      !start.hidden && start.parts.length === 2 && start.parts[0].text === '최고 기록 25분 00초' && start.parts[1].text === '대관식 45분 00초' && start.parts.every((p) => p.lines === 1 && p.right <= start.w),
      JSON.stringify(start),
    );
    const menu = await page.evaluate(async () => {
      const T = window.tunaDock;
      T.game.ui.headless = true;
      T.start();
      document.getElementById('btn-menu').click();
      if (document.fonts) await document.fonts.ready;
      const el = document.getElementById('menu-progress');
      const card = document.querySelector('#menu .card');
      for (const a of card.getAnimations()) a.finish();
      const c = card.getBoundingClientRect();
      return { parts: window.__lineInfo(el), fits: c.top >= 0 && c.bottom <= innerHeight + 0.5 && card.scrollHeight <= card.clientHeight + 1, h: Math.round(c.height) };
    });
    const last = menu.parts[menu.parts.length - 1];
    check('Y6: 메뉴의 진행 줄 아래에 "대관식 최고 45분 00초"가 한 줄로, 메뉴 카드는 320×568에 스크롤 없이 들어간다', menu.parts.length === 2 && /최고 기록 25분 00초$/.test(menu.parts[0].text) && last.text === '대관식 최고 45분 00초' && last.lines === 1 && menu.fits, JSON.stringify(menu));
    check('Y6: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 7. 3단계를 또렷하게: 섬 화면 시계·화살표, 왕실 등급 첫 알림, 섬 일손 알림, 행차 동안의 카운터 말풍선·섬 밖 안내·멀리 다는 이름표,
  // 기다리는 줄, 대관식 패드 이름표 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    await page.evaluate(UPTO_EXPO);
    await page.evaluate(() => {
      const ui = window.tunaDock.game.ui;
      const toast = ui.toast.bind(ui);
      window.__toasts = [];
      ui.toast = (...a) => (window.__toasts.push([a[0], a[1]]), toast(...a));
    });
    // 섬이 솟는 동안 화면이 섬을 비춘다(동작 줄이기를 끈 판). 시계는 this.t(anim: 섬이 솟는 tweens와 같다): 도중에 메뉴로 멈춰 있는 동안
    // 섬이 다 솟으면 돌아와서 화면 비추기도 끝나 있다(stats.time이면 멈춘 동안 시계가 서서 다 솟은 섬을 더 비췄다).
    // 새 패드가 늦게 뜨는 만큼(padHold) 화살표도 더 오래 가리킨다
    const rise = await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.reduceMotion = false;
      const t0 = g.stats.time;
      g.openKingdom();
      const sc = g.showcase ? { ...g.showcase } : null;
      const peek = g.peekUntil - t0;
      g.paused = true;
      const steps = sc ? Math.ceil((sc.t1 - sc.t0) / 0.1) + 3 : 0;
      for (let i = 0; i < steps; i++) {
        g.update(0.1);
        g.ui.endFrame();
      }
      const paused = { sc: !!g.showcase, time: +(g.stats.time - t0).toFixed(3) };
      g.paused = false;
      g.update(1 / 30);
      g.reduceMotion = true;
      return { sc, peek, steps, paused, after: g.showcase };
    });
    check('Y7: 섬을 비추는 화면은 this.t 시계로 돈다(anim): 섬이 솟는 동안 메뉴로 멈춰도 다 솟으면 비추기가 끝난다', !!rise.sc && rise.sc.anim === true && rise.steps > 0 && rise.paused.time === 0 && rise.after === null, JSON.stringify(rise));
    check('Y7: 왕국을 열면 화살표가 새 패드를 늦게 뜨는 만큼(padHold) 더 가리킨다(4초 + 섬이 솟는 시간)', rise.peek >= 6.5, JSON.stringify(rise));
    // 띠가 처음 옛 가게의 왕실 등급(왕실 항구)을 권할 때 한 번 '옛 가게도 왕실 가게로!'. 섬 일손의 해금 알림은 맡은 일과 손에 남는 일
    const subs = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.simulate(4);
      // 대왕 참치·고래가 띠를 가져가지 않게(검사 관례 t = 1e9)
      if (g.giant) g.giant.t = 1e9;
      if (g.whale) g.whale.t = 1e9;
      g.firsts.add('choice');
      g.firsts.add('orders');
      for (const id of ['sardine', 'pen', 'promo2', 'omakase']) g.unlock(id, false);
      T.teleport(0.4, 0.1);
      g.money = 1e8;
      window.__toasts.length = 0;
      const rec = g.recPad() ? g.recPad().def.id : null;
      g.simulate(0.3);
      const goalPad = g.goalPad ? g.goalPad.def.id : null;
      const tier = window.__toasts.filter((x) => x[0] === '옛 가게도 왕실 가게로!');
      g.simulate(0.3);
      const again = window.__toasts.filter((x) => x[0] === '옛 가게도 왕실 가게로!').length;
      const saved = g.serialize().firsts.includes('tier3');
      window.__toasts.length = 0;
      for (const id of ['royalport', 'dogsled']) g.unlock(id, false);
      g.unlock('pen2', true);
      g.unlock('cutter', true);
      g.unlock('royal', false);
      g.unlock('boat', false);
      g.unlock('feeder', true);
      const sub = (title) => (window.__toasts.find((x) => x[0] === title) || [null, null])[1];
      return { rec, goalPad, tier: tier.length, tierSub: tier.length ? tier[0][1] : null, again, saved, pen2: sub('가두리 2호 완료!'), cutter: sub('해체 장인 완료!'), feeder: sub('먹이 일꾼 완료!') };
    });
    check('Y7: 띠가 처음 왕실 등급(왕실 항구)을 권하면 한 번 "옛 가게도 왕실 가게로! / 임금님 단골이 돼요 · 가게 곁 왕실 패드를 밟아요"(firsts tier3, 저장된다)', subs.rec === 'royalport' && subs.goalPad === 'royalport' && subs.tier === 1 && subs.again === 1 && subs.tierSub === '임금님 단골이 돼요 · 가게 곁 왕실 패드를 밟아요' && subs.saved, JSON.stringify(subs));
    check(
      'Y7: 섬 일손 해금 알림: 가두리 2호 "새 가두리에도 정어리를 놓아요", 해체 장인 "장인이 대뱃살을 썰어요 · 가두리 먹이만 챙겨요", 먹이 일꾼(정어리 배 뒤) "일꾼이 가두리를 먹여요 · 섬 일이 저절로 돌아요"',
      subs.pen2 === '새 가두리에도 정어리를 놓아요' && subs.cutter === '장인이 대뱃살을 썰어요 · 가두리 먹이만 챙겨요' && subs.feeder === '일꾼이 가두리를 먹여요 · 섬 일이 저절로 돌아요',
      JSON.stringify(subs),
    );
    // 섬 광장의 멀리 다는 추천 이름표: 보통 섬 패드(26마디 추천 황금 가두리)는 달고, 대관식 패드는 뜬 순간(화살표가 가리키는 동안)과 지금 살 수 있을 때만
    const labels = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const R = g.kingdom.royal;
      R.t = 1e9;
      for (const id of ['goldnet', 'royalsushi']) g.unlock(id, false);
      const read = (x, z) => {
        T.teleport(x, z);
        g.simulate(1 / 30);
        const rp = g.recPad();
        return { rec: rp ? rp.def.id : null, label: g.recLabel ? g.recLabel.def.id : null, name: g.namePad ? g.namePad.def.id : null, onScreen: rp ? g.onScreen(rp.x, rp.z) : null };
      };
      // 추천 패드(26마디 황금 가두리)를 화면 위쪽에 두는 자리(그 패드 남쪽 3.6, 서쪽 1.5: 화면은 북쪽을 본다)
      const rp0 = g.recPad();
      const palace = read(rp0.x - 1.5, rp0.z + 3.6);
      for (const p of g.pads) if (p.def.step < g.padById.get('coronation').def.step && p.def.step > 21 && !g.unlocked.has(p.def.id)) g.unlock(p.def.id, false);
      g.peekUntil = -1;
      const coroLocked = read(-30.5, 0.3);
      g.peekUntil = g.stats.time + 4;
      const coroPeek = read(-30.5, 0.3);
      g.peekUntil = -1;
      const keep = { otoro: g.stats.otoro, royals: g.stats.royals, levels: g.mastery.pads.map((p) => p.level), money: g.money };
      g.stats.otoro = 9999;
      g.stats.royals = 9;
      for (const p of g.mastery.pads) p.level = 3;
      g.money = 1e8;
      const coroBuy = read(-30.5, 0.3);
      g.stats.otoro = keep.otoro;
      g.stats.royals = keep.royals;
      g.mastery.pads.forEach((p, i) => (p.level = keep.levels[i]));
      g.money = keep.money;
      return { palace, coroLocked, coroPeek, coroBuy };
    });
    check(
      'Y7: 섬 패드의 추천 이름표를 멀리서 단다(26마디 추천: 황금 가두리). 대관식 패드는 조건이 남으면 달지 않고, 뜬 순간(화살표가 가리키는 동안)과 살 수 있을 때만 단다',
      labels.palace.rec === 'goldpen' && labels.palace.label === labels.palace.rec && labels.coroLocked.rec === 'coronation' && labels.coroLocked.label === null && labels.coroPeek.label === 'coronation' && labels.coroBuy.label === 'coronation',
      JSON.stringify(labels),
    );
    // 왕실 행차: 기다리는 줄은 '왕관까지 n/m', 행차 동안(오는 중·기다리는 중·돌아가는 중)은 카운터에 '대뱃살이 떨어졌어요'를 띄우지 않고
    // 멀리서 다는 섬 패드 이름표도 쉰다. 섬 밖(캠프)에서는 띠·화살표가 섬으로 부른다(대관식에 왕실 만족이 모자랄 때만)
    const royal = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const KD = g.kingdom;
      const R = KD.royal;
      const bar = KD.bar;
      bar.made = Math.max(1, bar.made);
      g.stats.royals = 0;
      R.t = 45;
      const wait = KD.waitText(1, 3);
      const warnOff = bar.shop.cfg.warnReady();
      // 대관식 패드를 살 수 있게(이름표가 달리는 때) 해 두고 행차를 부른다
      g.money = 1e8;
      g.peekUntil = g.stats.time + 4;
      T.teleport(-30.5, 0.3);
      R.t = 0;
      g.simulate(0.5);
      const state = R.state;
      const warnOn = bar.shop.cfg.warnReady();
      const label = g.recLabel ? g.recLabel.def.id : null;
      const read = () => {
        g.updateGoal(g.t, 0);
        return { text: document.getElementById('goal-text').textContent, arrow: g.arrow.visible, ax: g.arrow.position.x, az: g.arrow.position.z };
      };
      T.teleport(0.4, 0.1);
      const camp = read();
      const at = KD.serveSpot();
      g.stats.royals = g.needGoal('royals');
      const enough = read();
      g.stats.royals = 0;
      return { wait, warnOff, state, warnOn, label, camp, enough, at, need: g.needGoal('royals') };
    });
    check('Y7: 왕실 행차를 기다리는 줄은 "왕실 행차 0:45 뒤 · 왕관까지 1/3"', royal.wait === '왕실 행차 0:45 뒤 · 왕관까지 1/3', JSON.stringify(royal.wait));
    check('Y7: 왕실 행차 동안에는 대뱃살 카운터에 "떨어졌어요"를 띄우지 않는다(평소에는 띄운다)', royal.warnOff === true && ['come', 'wait'].includes(royal.state) && royal.warnOn === false, JSON.stringify(royal));
    check('Y7: 왕실 행차 동안에는 섬 광장의 추천 이름표를 멀리서 달지 않는다(살 수 있는 대관식 패드도)', royal.label === null, JSON.stringify(royal));
    check(
      'Y7: 섬 밖(캠프)에서 왕실 행차가 오면 띠가 "… 섬으로 가요"이고 화살표가 임금님 발판을 가리킨다. 왕실 만족을 다 채웠으면 부르지 않는다',
      /섬으로 가요/.test(royal.camp.text) && royal.camp.arrow && Math.hypot(royal.camp.ax - royal.at[0], royal.camp.az - royal.at[1]) < 0.01 && !/섬으로 가요/.test(royal.enough.text) && royal.need > 0,
      JSON.stringify(royal),
    );
    const saved = await page.evaluate(() => window.tunaDock.game.serialize());
    check('Y7: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
    // tier3 알림을 본 저장을 불러와도 그 열쇠가 남는다(다시 뜨지 않는다)
    const r = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(saved)} } } };`);
    await r.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const back = await r.page.evaluate(() => {
      const g = window.tunaDock.game;
      return { tier3: g.firsts.has('tier3'), kingdom: !!g.kingdom, feeder: g.unlocked.has('feeder') };
    });
    check('Y7: tier3 알림을 본 저장을 불러오면 그 열쇠가 그대로 있다', back.tier3 && back.kingdom && back.feeder, JSON.stringify(back));
    check('Y7: 콘솔 에러 없음(불러온 판)', r.errors.length === 0, r.errors.slice(0, 3).join(' | '));
    await r.ctx.close();
  }
  void S3;
  void UNLOCKS;
}

const STAGE3_IDS_LIST = [...STAGE3_IDS];
