// 구역 L2: 규칙 7 저장 옮기기(옛 4·5단계 접기).
// 규칙 6까지의 판이 옛 4·5단계(거인 밥상·금빛 바다)에 들어서 있으면 3단계 끝(새 4단계 문 앞)으로 접고, 옛 4·5단계 해금(산 값·나눠 낸 돈)과
// 옛 강화 줄(주먹밥·진주)의 단계 값·나눠 낸 돈을 다 돌려준다. 그 판은 예전 판(기록 제외)이다(game.js foldOld45).
// 규칙 6의 1~3단계 판은 그대로 이어 간다(1~3단계는 규칙 6과 같다: 지금 판). 첫 공개판(규칙 5) 저장은 이어 하되 예전 판.
// 옛 이 기기 기록(tuna-camp-best4-v1·best5-v1)은 새 4·5단계 기록 칸이 읽지 않고, 옛 배웅 잔치 수(tuna-camp-farewells-v1)는 시작 화면 금빛 참치에 그대로 든다.
// 저장은 지금 빌드로 3단계 끝(jump(4))과 2단계 가운데 판을 만들어 규칙 6 꼴(v3, 모듈 칸이 맨 위: feast·nursery)로 바꿔 짓는다
import { OLD_STAGE45, STAGES, ECON, trackCost } from '../../src/config.js';

export const title = 'L2. 규칙 7 저장 옮기기(옛 4·5단계 접기)';

const O = OLD_STAGE45;
// 옛 4단계 해금(규칙 6 표의 차례: 마디 29~36)과 옛 5단계 해금(37~43)
const OLD4 = ['feastgate', 'onimold', 'bigport', 'snack', 'bigstand', 'whalewinch', 'omaster', 'twingrill', 'bigsushi', 'oserver', 'bigpot', 'bigbasket', 'jcart', 'mayo', 'bigdiner', 'bigtable', 'bigfeast'];
const OLD5_MID = ['nursegate', 'feedtub', 'releasegate', 'pearltill', 'pondkeeper', 'goldbridge', 'greet'];

// 규칙 6 저장 꼴로: v3, 모듈 칸은 맨 위(feast·nursery), 단계 카드 본 표시는 feastSeen·farewellSeen
function asRule6(d, patch) {
  const out = { ...JSON.parse(JSON.stringify(d)), v: 3, rules: 6, ...patch };
  delete out.mods;
  delete out.stageSeen;
  return out;
}

export default async function ({ open, check }) {
  const boot = async (save, init = '') => {
    const r = await open('?nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };${init}`);
    await r.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 120000 });
    return r;
  };

  // ── 바탕 판 둘: 3단계 끝(대관식 카드를 본 판, 새 4단계 문 앞)과 2단계 가운데(규칙 6의 1~3단계 판) ──
  const mk = await open('?nosave&nofx&fixed');
  await mk.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
  const base = await mk.page.evaluate(() => {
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
    g.money = 1234567;
    g.run.taint = false;
    const end3 = JSON.parse(JSON.stringify(g.serialize()));
    const ids3 = [...g.unlocked].sort();
    return { end3, ids3, door: g.padById.get('partygate').def.step };
  });
  await mk.ctx.close();
  const mk2 = await open('?nosave&nofx&fixed');
  await mk2.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
  const base2 = await mk2.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    g.tut = 4;
    for (const p of g.pads) if (p.def.step <= 14 && p.def.id !== 'expo') g.unlock(p.def.id, false);
    if (g.orders) g.orders.t = 1e9;
    g.simulate(3);
    g.money = 4321;
    const d = JSON.parse(JSON.stringify(g.serialize()));
    return { d, ids: [...g.unlocked].sort() };
  });
  await mk2.ctx.close();
  // 규칙 7 판(6단계 시작, jump(6)): 없앤 해금을 든 저장을 만든다
  const mk6 = await open('?nosave&nofx&fixed');
  await mk6.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
  const base6 = await mk6.page.evaluate(() => {
    const T = window.tunaDock;
    const g = T.game;
    g.ui.headless = true;
    T.start();
    T.jump(6);
    for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    }
    g.paused = false;
    g.money = 7654321;
    g.run.taint = false;
    const d = JSON.parse(JSON.stringify(g.serialize()));
    return { d, ids: [...g.unlocked].sort() };
  });
  await mk6.ctx.close();

  // 옛 강화 줄 돌려줄 값: Lv.1~lv 값 + 나눠 낸 돈(다음 단계 값 - 1까지)
  const trackBack = (id, lv, paid) => {
    let v = 0;
    for (let k = 1; k <= lv; k++) v += trackCost(O.tracks[id], k, true);
    return v + Math.min(paid, trackCost(O.tracks[id], lv + 1, true) - 1);
  };
  const costOf = (ids) => ids.reduce((a, id) => a + O.costs[id], 0);
  const RUN = '0123456789abcdef76543210';

  // ── 옛 4단계 판(거인 잔치 전): 4단계 해금 여섯 + 나눠 낸 돈 둘, 주먹밥 강화 Lv.2와 나눠 낸 돈, 왕주먹밥을 든 품, 옛 4단계 통계·모듈 칸 ──
  const own4 = ['feastgate', 'onimold', 'bigport', 'snack', 'bigstand', 'whalewinch'];
  const part4 = { omaster: 250000, twingrill: 400000 };
  const s4 = asRule6(base.end3, {
    unlocked: [...base.end3.unlocked, ...own4],
    paid: { ...base.end3.paid, ...part4 },
    mastery: { ...base.end3.mastery, onigiri: { lv: 2, paid: 120000 } },
    stats: { ...base.end3.stats, onigiri: 30, onigiriMade: 40, fulls: 1, feastRevenue: 900000 },
    run: { id: RUN, taint: false, sent: false, legacy: false },
    carryKind: 'onigiri',
    carry: [0, 0],
    carryKinds: [['onigiri', 2]],
    feast: { table: [0, 0, 1], cash: [5000, 5000], mold: { in: [0], out: [0], made: 40 }, snack: { t: 30, miss: 0, cut: false } },
    feastSeen: false,
    firsts: [...(base.end3.firsts || []), 'stage4pad', 'goal4', 'f1', 'f2'],
    events: { ...base.end3.events, restIn: 12, restKey: 'feast' },
  });
  const want4 = costOf(own4) + part4.omaster + part4.twingrill + trackBack('onigiri', 2, 120000);
  // ── 옛 5단계 판(엄마 참치 마중 한가운데): 4단계 다 + 5단계 일곱, 금빛 작살대 나눠 낸 돈, 진주 강화 Lv.1, 알을 든 품, 마중 중(cut) 모듈 칸 ──
  const own5 = [...OLD4, ...OLD5_MID];
  const part5 = { launcher: 600000, eggnet: 10 };
  const s5 = asRule6(base.end3, {
    unlocked: [...base.end3.unlocked, ...own5],
    paid: { ...base.end3.paid, ...part5 },
    mastery: { ...base.end3.mastery, onigiri: { lv: 3, paid: 0 }, pearl: { lv: 1, paid: 5000 } },
    stats: { ...base.end3.stats, onigiri: 70, fulls: 3, feastTime: base.end3.stats.time - 900, eggs: 50, babies: 40, greets: 1, greetsMissed: 1 },
    run: { id: RUN, taint: false, sent: false, legacy: false },
    carryKind: 'egg',
    carry: [0, 0, 0],
    carryKinds: [['egg', 3]],
    feast: { table: [], cash: [], snack: { t: 100, miss: 0, cut: false } },
    nursery: { basket: 6, pond: { eggs: [1, 2], babies: [[0.5, 1]] }, greet: { t: 0, miss: 0, cut: true, visits: 1 } },
    feastSeen: true,
    farewellSeen: false,
    firsts: [...(base.end3.firsts || []), 'stage4pad', 'goal4', 'stage5pad', 'goal5', 'n1', 'n4', 'fulls3'],
    events: { ...base.end3.events, restIn: 20, restKey: 'nursery' },
  });
  const want5 = costOf(own5) + part5.launcher + part5.eggnet + trackBack('onigiri', 3, 0) + trackBack('pearl', 1, 5000);
  // ── 규칙 6의 2단계 판: 그대로 이어 간다(지금 판) ──
  const s2 = asRule6(base2.d, { run: { id: '00112233445566778899aabb', taint: false, sent: false, legacy: false } });
  // ── 첫 공개판(규칙 5) 저장: 이어 하되 예전 판 ──
  const v100 = { ...asRule6(base2.d, {}), rules: 5 };
  for (const k of ['hauler', 'whale', 'kingdom', 'coroSeen', 'carryKinds']) delete v100[k];

  const look = async (save, init = '') => {
    const b = await boot(save, init);
    const r = await b.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      const pad = (id) => g.padById.get(id);
      const out = {
        fatal: !document.getElementById('fatal').hidden,
        unlocked: [...g.unlocked].sort(),
        money: g.money,
        legacy: g.run.legacy,
        fair: g.stageResult(2).fair,
        step: g.stepNow(),
        folded: g.folded,
        coro: g.stageDone(3),
        late: [4, 5, 6].map((n) => g.stageDone(n)),
        stats: { feastTime: g.stats.feastTime, onigiri: g.stats.onigiri, time4: g.stats.time4 },
        mastery: Object.keys(g.mastery.serialize()).sort(),
        carry: JSON.stringify(g.player.carry.runs()),
        winchPaid: pad('whalewinch').paid,
        // 금빛 작살대(launcher)는 6단계에서 없앤 id다(ECON.retired): 패드도 해금도 없다
        launcherGone: !pad('launcher') && !g.unlocked.has('launcher'),
        retired: g.retired,
        mods: Object.keys(g.mods),
        rest: [g.eventEnd.key, g.eventRestLeft()],
        firsts: [...g.firsts].filter((k) => /^(stage[45]pad|goal[45]|f1|n1|fulls3)$/.test(k)),
      };
      g.ui.headless = true;
      const toasts = [];
      const toast = g.ui.toast.bind(g.ui);
      g.ui.toast = (...a) => (toasts.push([a[0], a[1]]), toast(...a));
      T.start();
      for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
      }
      g.paused = false;
      delete g.ui.toast;
      out.toasts = toasts;
      out.doorPad = pad('partygate').visible;
      if (g.orders) g.orders.t = 1e9;
      g.simulate(3);
      const d2 = JSON.parse(JSON.stringify(g.serialize()));
      out.resave = { v: d2.v, rules: d2.rules, legacy: d2.run.legacy, old: d2.unlocked.filter((id) => ['feastgate', 'nursegate', 'onimold', 'farewell', 'bigfeast'].includes(id)), money: d2.money, feast: d2.feast !== undefined, nursery: d2.nursery !== undefined };
      out.d2 = d2;
      out.titleTunas = g.titleTunas ? g.titleTunas().n : -1;
      out.best4 = T.game.constructor.loadBestN(4);
      return out;
    });
    r.errors = b.errors.length;
    r.errText = b.errors.slice(0, 3).join(' | ');
    await b.ctx.close();
    return r;
  };

  // 옛 이 기기 기록과 옛 배웅 잔치 수를 심어 둔다(새 칸이 읽지 않고, 금빛 참치는 옛 수도 센다)
  const OLDKEYS = `try { localStorage.setItem('tuna-camp-best4-v1', JSON.stringify({ time: 9668, prevEnd: 8768, split: 900, prev: null, at: 1 })); localStorage.setItem('tuna-camp-best5-v1', JSON.stringify({ time: 13267, prevEnd: 9668, split: 3599, prev: null, at: 1 })); localStorage.setItem('tuna-camp-farewells-v1', JSON.stringify({ n: 3, ids: ['a', 'b', 'c'] })); } catch {}`;
  const r4 = await look(s4, OLDKEYS);
  const ids3 = JSON.stringify(base.ids3);
  check(
    'L2 옛 4단계 저장: 3단계 끝으로 접힌다(해금은 1~3단계만, 지금 마디는 새 4단계 문, 문 패드가 뜬다), 예전 판(기록 제외)',
    !r4.fatal && JSON.stringify(r4.unlocked) === ids3 && r4.step === base.door && r4.doorPad && r4.coro && r4.late.every((v) => !v) && r4.legacy === true && r4.fair === false,
    JSON.stringify({ unlocked: r4.unlocked.length, step: r4.step, door: r4.doorPad, legacy: r4.legacy, late: r4.late }),
  );
  check(
    `L2 옛 4단계 저장: 옛 4단계에 낸 돈을 다 돌려준다(산 해금 여섯 + 나눠 낸 돈 둘 + 주먹밥 강화 Lv.2와 나눠 낸 돈 = $${want4.toLocaleString('en-US')})`,
    r4.money === 1234567 + want4 && r4.folded && r4.folded.refund === want4 && r4.winchPaid === 0 && r4.mastery.every((id) => id !== 'onigiri' && id !== 'pearl'),
    JSON.stringify({ money: r4.money, want: 1234567 + want4, folded: r4.folded, winchPaid: r4.winchPaid }),
  );
  check(
    "L2 옛 4단계 저장: 알림 한 번('4단계부터 새로 바뀌었어요!' · 돌려받은 돈), 옛 통계·모듈 칸·사건 쉼·왕주먹밥 품은 남지 않는다(품은 스테이크로)",
    r4.toasts.some((t) => t[0] === '4단계부터 새로 바뀌었어요!' && /돌려받았어요/.test(t[1])) && r4.stats.onigiri === undefined && r4.stats.feastTime === undefined && r4.carry === '[["steak",2]]' && r4.rest[0] === null && r4.mods.length === 0 && r4.firsts.length === 0,
    JSON.stringify({ toasts: r4.toasts, stats: r4.stats, carry: r4.carry, rest: r4.rest, mods: r4.mods, firsts: r4.firsts }),
  );
  check(
    'L2 옛 4단계 저장: 다시 저장하면 v4·규칙 7·예전 판 그대로, 옛 해금·모듈 칸이 없고, 다시 열어도 돈을 두 번 돌려주지 않는다',
    r4.resave.v === 4 && r4.resave.rules === 7 && r4.resave.legacy === true && r4.resave.old.length === 0 && !r4.resave.feast && !r4.resave.nursery,
    JSON.stringify(r4.resave),
  );
  const r4b = await look(r4.d2);
  check('L2 옛 4단계 저장을 접어 다시 저장한 판: 다시 열어도 접지 않는다(돈 그대로, 알림 없음)', !r4b.folded && r4b.money === r4.resave.money && !r4b.toasts.some((t) => /새로 바뀌었어요/.test(t[0])) && r4b.legacy === true && r4b.errors === 0, JSON.stringify({ money: [r4b.money, r4.resave.money], folded: r4b.folded, errors: r4b.errText }));
  check(
    'L2 옛 이 기기 기록: 새 4단계 기록 칸은 옛 best4-v1을 읽지 않고, 시작 화면 금빛 참치는 옛 배웅 잔치 수(farewells-v1)를 센다',
    r4.best4 === null && r4.titleTunas === 3 && STAGES[3].bestKey !== 'tuna-camp-best4-v1',
    JSON.stringify({ best4: r4.best4, tunas: r4.titleTunas }),
  );
  check('L2 옛 4단계 저장: 콘솔 에러 없음', r4.errors === 0, r4.errText);

  const r5 = await look(s5);
  check(
    'L2 옛 5단계 저장(엄마 참치 마중 중): 3단계 끝으로 접히고(지금 마디 = 새 4단계 문), 예전 판',
    !r5.fatal && JSON.stringify(r5.unlocked) === ids3 && r5.step === base.door && r5.doorPad && r5.late.every((v) => !v) && r5.legacy === true && r5.fair === false,
    JSON.stringify({ unlocked: r5.unlocked.length, step: r5.step, door: r5.doorPad, legacy: r5.legacy }),
  );
  check(
    `L2 옛 5단계 저장: 옛 4·5단계 해금 ${own5.length}개 값 + 나눠 낸 돈(금빛 작살대·알 그물) + 주먹밥 Lv.3·진주 Lv.1을 옛 값(OLD_STAGE45)으로 한 번만 돌려준다($${want5.toLocaleString('en-US')}): 금빛 다리·금빛 작살대는 없앤 해금(ECON.retired)으로 또 돌려주지 않고, 고래 감개에는 옛 돈이 안 들어간다`,
    r5.money === 1234567 + want5 && r5.folded && r5.folded.refund === want5 && r5.retired === null && r5.winchPaid === 0 && r5.launcherGone && !r5.toasts.some((t) => /정리된 시설/.test(t[0])),
    JSON.stringify({ money: r5.money, want: 1234567 + want5, folded: r5.folded, retired: r5.retired, winch: r5.winchPaid, launcherGone: r5.launcherGone }),
  );
  check('L2 옛 5단계 저장: 알을 든 품은 스테이크로, 옛 사건 쉼(nursery)은 없다, 다시 저장하면 v4·규칙 7·예전 판, 콘솔 에러 없음', r5.carry === '[["steak",3]]' && r5.rest[0] === null && r5.resave.v === 4 && r5.resave.rules === 7 && r5.resave.legacy === true && r5.resave.old.length === 0 && r5.errors === 0, JSON.stringify({ carry: r5.carry, rest: r5.rest, resave: r5.resave, errors: r5.errText }));

  // ── 규칙 7 판(v4)에 없앤 해금(ECON.retired)이 남은 저장: 금빛 작살대·금빛 다리·파티 판매대를 샀고 축제 썰매·여객선에 나눠 냈다(여객선은 값보다 많이) ──
  // 접지 않고(규칙 7) ECON.retired 값으로 한 번만 돌려준다: 산 것은 값, 나눠 낸 것은 낸 만큼(값까지). 예전 판이 되지 않는다
  const R = ECON.retired;
  const own7 = ['launcher', 'goldbridge', 'partystand'];
  const part7 = { festsled: 100000, liner: R.liner + 5000 };
  const s7 = { ...base6.d, unlocked: [...base6.d.unlocked, ...own7], paid: { ...(base6.d.paid || {}), ...part7 } };
  const want7 = own7.reduce((a, id) => a + R[id], 0) + part7.festsled + R.liner;
  const r7 = await look(s7);
  check(
    `L2 규칙 7 저장에 없앤 해금(금빛 작살대·금빛 다리·파티 판매대 + 나눠 낸 축제 썰매·여객선): 접지 않고 ECON.retired 값으로 돌려준다($${want7.toLocaleString('en-US')}), 해금은 6단계 시작 그대로, 지금 판`,
    !r7.fatal && !r7.folded && JSON.stringify(r7.unlocked) === JSON.stringify(base6.ids) && r7.money === 7654321 + want7 && r7.retired && r7.retired.refund === want7 && r7.launcherGone && r7.legacy === false && r7.errors === 0,
    JSON.stringify({ money: r7.money, want: 7654321 + want7, retired: r7.retired, folded: r7.folded, n: [r7.unlocked.length, base6.ids.length], legacy: r7.legacy, errors: r7.errText }),
  );
  check(
    "L2 규칙 7 저장의 없앤 해금: 알림 한 번('정리된 시설 값을 돌려받았어요' +$값), 다시 저장하면 없앤 id·나눠 낸 돈이 없다",
    r7.toasts.filter((t) => t[0] === '정리된 시설 값을 돌려받았어요').length === 1 && r7.toasts.some((t) => t[1] === `+$${want7.toLocaleString('en-US')}`) && !r7.d2.unlocked.some((id) => R[id]) && !Object.keys(r7.d2.paid || {}).some((id) => R[id]),
    JSON.stringify({ toasts: r7.toasts, old: r7.d2.unlocked.filter((id) => R[id]), paid: Object.keys(r7.d2.paid || {}).filter((id) => R[id]) }),
  );
  const r7b = await look(r7.d2);
  check('L2 규칙 7 저장을 돌려준 뒤 다시 저장한 판: 다시 열어도 또 돌려주지 않는다(돈 그대로, 알림 없음, 콘솔 에러 없음)', !r7b.fatal && r7b.retired === null && r7b.money === r7.d2.money && !r7b.toasts.some((t) => /정리된 시설/.test(t[0])) && r7b.errors === 0, JSON.stringify({ money: [r7b.money, r7.d2.money], retired: r7b.retired, errors: r7b.errText }));

  const r2 = await look(s2);
  check(
    'L2 규칙 6의 2단계 저장: 접지 않고 그대로 이어 간다(해금·돈 그대로), 1~3단계는 그대로라 지금 판(기록이 남는 판), 다시 저장하면 v4·규칙 7',
    !r2.fatal && JSON.stringify(r2.unlocked) === JSON.stringify(base2.ids) && r2.money === 4321 && !r2.folded && r2.legacy === false && r2.fair === true && r2.resave.v === 4 && r2.resave.rules === 7 && r2.resave.legacy === false && r2.errors === 0,
    JSON.stringify({ n: r2.unlocked.length, money: r2.money, legacy: r2.legacy, resave: r2.resave, errors: r2.errText }),
  );
  const rv = await look(v100);
  check(
    'L2 v1.0.0(규칙 5) 저장: 접지 않고 이어 하되 예전 판, 다시 저장해도 예전 판, 콘솔 에러 없음',
    !rv.fatal && JSON.stringify(rv.unlocked) === JSON.stringify(base2.ids) && !rv.folded && rv.legacy === true && rv.resave.legacy === true && rv.resave.rules === 7 && rv.errors === 0,
    JSON.stringify({ n: rv.unlocked.length, legacy: rv.legacy, resave: rv.resave, errors: rv.errText }),
  );
}
