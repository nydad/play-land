// 구역 O: 묶인 해금(config.js in·BUNDLES) — 제 패드 없이 host를 살 때 같이 오는 것들.
// O1 차례대로 사면 host마다 묶음이 그 자리에서 한 번만 서고, 알림은 host 것 하나뿐이다. 다시 불러도 아무 일도 없다
// O2 패드에 서서 사면 host 값만 나가고, 해금 칩은 하나만 오른다
// O3 host만 가진 옛 저장: 묶인 것이 값 없이 서고, 다시 저장해 열어도 그대로다
// O4 묶인 것만 가진 옛 저장: 잃지 않고, host는 제값에 남아 있고, 사도 이미 가진 것이 두 번 서지 않는다
// O5 묶인 패드에 나눠 낸 돈: 한 번만 돌려준다(host를 샀든 안 샀든). 패드가 남은 것에 낸 돈은 그 패드에 그대로 있다
import { UNLOCKS, BUNDLES, STEPS } from '../../src/config.js';

export const title = 'O. 묶인 해금(패드 하나에 같이 오는 것)';

const DEF = Object.fromEntries(UNLOCKS.map((u) => [u.id, u]));
const HOSTS = Object.keys(BUNDLES);
const BUNDLED = HOSTS.flatMap((h) => BUNDLES[h]);
// 놀아서 여는 4단계 앞까지의 패드(산 차례)
const ORDER = STEPS.slice(0, DEF.seagate.step - 1).flat();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (a) => [...a].sort();

export default async function ({ open, check }) {
  const boot = async (save) => {
    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 120000 });
    return b;
  };
  // 불러온 판을 읽고 sec초 굴린 뒤 다시 저장한다. buy: 불러온 뒤 살 해금 하나
  const look = async (save, { sec = 20, buy = null } = {}) => {
    const b = await boot(save);
    const r = await b.page.evaluate(([sec, buy]) => {
      const T = window.tunaDock;
      const g = T.game;
      const paid = () => Object.fromEntries(g.pads.filter((p) => !p.done && p.paid > 0).map((p) => [p.def.id, p.paid]));
      const crew = () => [...g.crew.keys()].sort();
      const out = {
        fatal: !document.getElementById('fatal').hidden,
        unlocked: [...g.unlocked],
        money: g.money,
        paid: paid(),
        visible: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id),
        crew: crew(),
        helpers: g.helpers.length,
        resume: document.getElementById('resume').textContent,
        saved: JSON.parse(JSON.stringify(g.serialize())),
      };
      g.ui.headless = true;
      T.start();
      if (buy) {
        const n0 = g.unlockLog.length;
        g.unlock(buy, true);
        out.bought = { got: g.unlockLog.slice(n0).map((u) => u.id), unlocked: [...g.unlocked], crew: crew(), helpers: g.helpers.length };
      }
      g.simulate(sec);
      out.end = { money: g.money, unlocked: [...g.unlocked], hookErrors: g.hookErrors || 0 };
      return out;
    }, [sec, buy]);
    r.errors = b.errors.slice(0, 3);
    await b.ctx.close();
    return r;
  };

  // ───── O1·O2: 새 판에서 차례대로 ─────
  // 옛 저장을 만들 바탕(항구 크레인까지 산 판)도 여기서 뜬다
  let base = null;
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const stand = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      g.tutorialDone();
      for (const id of ['armA', 'orders', 'worker1', 'sled', 'skewerA', 'laserA', 'boots']) g.unlock(id, false);
      T.freeze(true);
      T.teleport(0.4, -0.2);
      g.simulate(0.5);
      const pad = g.padById.get('expand1');
      const n0 = g.unlockLog.length;
      const chip = () => document.getElementById('goal-step').textContent;
      g.ui.headless = false;
      g.simulate(0.2);
      const chip0 = chip();
      g.money = pad.def.cost + 5;
      T.teleport(pad.x, pad.z);
      // 돈다발·판매 돈이 섞이지 않게 낸 돈은 패드 쪽에서 센다
      let spent = 0;
      const orig = g.money;
      for (let i = 0; i < 300 && !pad.done; i++) g.simulate(1 / 30);
      spent = orig - g.money;
      T.teleport(0.4, -0.2);
      g.simulate(0.5);
      const out = { done: pad.done, spent, cost: pad.def.cost, got: g.unlockLog.slice(n0).map((u) => u.id), tables: g.tables.length, chip0, chip: chip() };
      g.ui.headless = true;
      return out;
    });
    const [n0, n1] = [stand.chip0, stand.chip].map((t) => parseInt(t, 10));
    check('O2: 새 마당 패드에 서서 사면 host 값만 나가고 2번 판매대가 같이 서며, 해금 칩은 하나만 오른다', stand.done && stand.spent <= stand.cost && stand.spent >= stand.cost - 200 && same(stand.got, ['expand1', ...BUNDLES.expand1]) && stand.tables === 2 && n1 === n0 + 1, JSON.stringify(stand));

    const runs = await page.evaluate((order) => {
      const T = window.tunaDock;
      const g = T.game;
      const toasts = [];
      const orig = g.ui.toast;
      g.ui.toast = function (...a) {
        toasts.push(a[0]);
        return orig.apply(this, a);
      };
      const applied = [];
      const apply = g.applyUnlock;
      g.applyUnlock = function (id, ...a) {
        applied.push(id);
        return apply.call(this, id, ...a);
      };
      const out = [];
      let base = null;
      for (const id of order) {
        if (g.unlocked.has(id)) continue;
        toasts.length = applied.length = 0;
        const money = g.money;
        g.unlock(id, true);
        const first = { id, got: [...applied], toasts: [...toasts], spent: money - g.money };
        // 같은 것을 다시 불러도 아무 일도 없다
        g.unlock(id, true);
        for (const x of first.got) g.unlock(x, true);
        first.again = applied.length - first.got.length + toasts.length - first.toasts.length;
        first.names = first.got.map((x) => g.padById.get(x).def.name);
        first.pads = first.got.slice(1).filter((x) => g.padById.get(x).visible);
        out.push(first);
        for (const el of document.querySelectorAll('.screen[id^="finale"]')) el.hidden = true;
        g.paused = false;
        g.simulate(0.1);
        if (id === 'crane') base = JSON.parse(JSON.stringify(g.serialize()));
      }
      g.ui.toast = orig;
      return { out, base, log: g.unlockLog.map((u) => u.id) };
    }, ORDER);
    base = runs.base;
    const rows = Object.fromEntries(runs.out.map((r) => [r.id, r]));
    const rest = HOSTS.filter((h) => rows[h]);
    const wrong = rest.filter((h) => !same(sorted(rows[h].got), sorted([h, ...BUNDLES[h]])) || rows[h].got[0] !== h);
    check(`O1: host를 사면 묶인 것이 그 자리에서 다 같이 선다(${rest.length}개 host)`, rest.length === HOSTS.length - 1 && wrong.length === 0, JSON.stringify(wrong.map((h) => rows[h])));
    // 해금 알림은 'OO 완료!'(3단계 문은 '3단계: 참치 왕국!') 하나. 묶여 온 것의 이름으로는 뜨지 않는다
    const loud = rest.filter((h) => rows[h].toasts.filter((t) => rows[h].names.some((n) => String(t).includes(n))).length !== 1 || !String(rows[h].toasts.find((t) => String(t).includes(rows[h].names[0])) || '').length);
    check('O1: 알림은 host마다 하나뿐이고 host 이름이다', loud.length === 0, JSON.stringify(loud.map((h) => [h, rows[h].toasts])));
    check('O1: 같은 해금을 다시 불러도 다시 서거나 알리지 않고, 해금 기록에 한 번씩만 있다', runs.out.every((r) => r.again === 0) && new Set(runs.log).size === runs.log.length && BUNDLED.every((id) => runs.log.includes(id)), JSON.stringify(runs.out.filter((r) => r.again)));
    check('O1: 묶인 것의 패드는 한 번도 바닥에 뜨지 않는다', runs.out.every((r) => r.pads.length === 0), JSON.stringify(runs.out.filter((r) => r.pads.length)));
    check('O1·O2: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // 4.1.0까지의 저장 꼴(v4, 규칙 7)로 되돌린 판: 해금 목록과 나눠 낸 돈만 바꾼다
  const old = (unlocked, paid = {}) => ({ ...base, v: 4, rules: 7, money: 5000, unlocked, paid });
  const inBase = BUNDLED.filter((id) => base.unlocked.includes(id));
  const total = (d) => d.money + Object.values(d.paid).reduce((a, v) => a + v, 0);

  // ───── O3: host만 가진 저장 ─────
  {
    // 옛 규칙으로 실제로 있을 수 있던 판만 만든다: 선행 조건은 그대로라 2번 꼬치 화로를 산 판은 2번 판매대를 꼭 갖고 있다.
    // 그래서 가진 것 가운데 아무도 기대지 않는 묶인 해금만 뺀다. 한 판으로는 다 못 빼니 네 때의 판으로 나눠 본다
    const bare = (step) => {
      let have = base.unlocked.filter((id) => DEF[id].step <= step);
      for (let n = -1; n !== have.length; ) {
        n = have.length;
        have = have.filter((id) => !DEF[id].in || have.some((o) => DEF[o].requires.includes(id)));
      }
      return have;
    };
    const covered = new Set();
    const bad = [];
    const errs = [];
    let last = null;
    for (const at of ['expand1', 'pot', 'harbor', 'crane']) {
      const want = base.unlocked.filter((id) => DEF[id].step <= DEF[at].step);
      const have = bare(DEF[at].step);
      const save = old(have);
      const r = await look(save);
      const again = await look(r.saved);
      const missing = want.filter((id) => !have.includes(id));
      for (const id of missing) covered.add(id);
      const n = want.filter((id) => !DEF[id].in).length;
      if (r.fatal || !same(sorted(r.unlocked), sorted(want)) || r.money !== save.money) bad.push({ at, missing, lost: want.filter((id) => !r.unlocked.includes(id)), money: r.money });
      if (!r.resume.startsWith(`해금 ${n}/`)) bad.push({ at, resume: r.resume, n });
      if (!same(sorted(again.unlocked), sorted(r.unlocked)) || again.money !== r.money) bad.push({ at, again: again.unlocked.length, money: [r.money, again.money] });
      errs.push(...r.errors, ...again.errors, ...(r.end.hookErrors || again.end.hookErrors ? ['훅 오류'] : []));
      last = r;
    }
    check(`O3: 옛 저장 넷으로 묶인 해금 ${inBase.length}개가 다 한 번은 host만 있는 채로 열린다(검사가 빠뜨린 것이 없다)`, inBase.length > 10 && same(sorted(covered), sorted(inBase)), JSON.stringify({ not: inBase.filter((id) => !covered.has(id)) }));
    check('O3: host만 가진 옛 저장을 열면 묶인 것이 값 없이 서고, 이어 하기 칸은 패드 수를 말하며, 다시 저장해 열어도 그대로다', bad.length === 0, JSON.stringify(bad));
    check('O3: 같이 온 일꾼들이 일판에 있다(서빙·보조·덮밥·3호·포장)', ['server', 'prep', 'bowl', 'worker3', 'packhand'].every((l) => last.crew.includes(l)), last.crew.join());
    check('O3: 콘솔 에러 없음', errs.length === 0, errs.join(' | '));
  }

  // ───── O4: 묶인 것만 가진 저장(깃발·서빙 일꾼·터보·양념 비법을 그 패드로 산 판) ─────
  {
    const have = ['armA', 'orders', 'worker1', 'sled', 'skewerA', 'laserA', 'boots', 'expand1', 'tableB', 'netA', 'lineB', 'armB', 'flags', 'yard', 'server', 'worker2', 'netB', 'turbo', 'recipe'];
    const alone = have.filter((id) => DEF[id].in && !have.includes(DEF[id].in));
    const save = old(have);
    const r = await look(save, { buy: 'skewerB' });
    check(`O4: host 없이 묶인 것(${alone.join('·')})만 가진 옛 저장도 하나도 잃지 않고, 없던 것이 생기지 않는다`, alone.length === 4 && !r.fatal && same(sorted(r.unlocked), sorted(have)) && r.money === save.money, JSON.stringify(r.unlocked));
    check('O4: 그 판의 host는 제 패드로 남아 있다(지금 마디의 2번 꼬치 화로)', r.visible.join() === 'skewerB', r.visible.join());
    check('O4: host를 사도 이미 가진 깃발이 두 번 서지 않는다', same(r.bought.got, ['skewerB']) && new Set(r.bought.unlocked).size === have.length + 1, JSON.stringify(r.bought));
    // 묶음 둘 가운데 하나만 가진 host: 없는 것만 온다
    const cook = await look(save, { buy: 'cook' });
    check('O4: 묶음 가운데 하나만 가진 판이 host를 사면 없는 것만 온다(요리사 → 대형 썰매, 서빙 일꾼은 그대로 하나)', same(cook.bought.got, ['cook', 'sled2']) && cook.bought.crew.filter((l) => l === 'server').length === 1 && cook.bought.helpers === cook.helpers, JSON.stringify(cook.bought));
    // 선행이 아직 없는 묶음은 그것이 생길 때 온다(강철 작살의 쌍집게 로봇팔은 3번 레이저를 기다린다)
    const wait = await look(old([...base.unlocked.filter((id) => DEF[id].step < DEF.lineC.step), 'chef', 'harpoon2']), { buy: 'lineC' });
    check('O4: 선행이 빠진 묶음은 불러올 때 서지 않고, 선행을 산 순간 같이 온다(강철 작살의 쌍집게 → 3번 레이저 뒤)', !wait.unlocked.includes('twin') && same(sorted(wait.bought.got), sorted(['lineC', ...BUNDLES.lineC, 'twin'])), JSON.stringify(wait.bought));
    const errs = [r, cook, wait].flatMap((x) => [...x.errors, ...(x.end.hookErrors ? ['훅 오류'] : [])]);
    check('O4: 콘솔 에러 없음', errs.length === 0, errs.join(' | '));
  }

  // ───── O5: 묶인 패드에 나눠 낸 돈 ─────
  {
    const have = ['armA', 'orders', 'worker1', 'sled', 'skewerA', 'laserA', 'boots', 'expand1', 'netA', 'lineB', 'armB'];
    // tableB: host(새 마당)를 이미 샀다 · flags·server: host를 아직 안 샀다 · yard: 제 패드가 남아 있다
    const paid = { tableB: 700, flags: 650, server: 1200, yard: 400 };
    const back = paid.tableB + paid.flags + paid.server;
    const save = old(have, paid);
    const r = await look(save, { sec: 0 });
    check(`O5: 묶인 패드 셋에 나눠 낸 돈 $${back}은 지갑으로 돌아오고, 패드가 남은 요리 마당 몫은 그 패드에 그대로다`, !r.fatal && r.money === save.money + back && same(r.paid, { yard: paid.yard }) && r.unlocked.includes('tableB') && !r.unlocked.includes('flags') && !r.unlocked.includes('server'), JSON.stringify({ money: r.money, paid: r.paid }));
    const again = await look(r.saved, { sec: 0 });
    check('O5: 다시 저장해 열어도 두 번 돌려주지 않는다', again.money === r.money && same(again.paid, r.paid) && total(again) === total(save), JSON.stringify({ money: [save.money, r.money, again.money], paid: again.paid }));
    const odd = await look(old(have, { flags: 'x', server: -50, turbo: 1e300, sled2: null }), { sec: 0 });
    check('O5: 엉뚱한 값(글자·음수·끝없는 수)은 돌려주지 않는다', !odd.fatal && odd.money === 5000, String(odd.money));
    const errs = [r, again, odd].flatMap((x) => x.errors);
    check('O5: 콘솔 에러 없음', errs.length === 0, errs.join(' | '));
  }
}
