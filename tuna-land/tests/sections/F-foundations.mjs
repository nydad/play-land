// 구역 F: 4단계가 쓰는 바탕. 단계 모듈의 할 일 줄 대신 흉내(stub)로 본다.
// 할 일 줄(1~3단계에는 없다 · 최대 3줄 · 첫 줄이 화살표 · 390×844·1280×720에서 다른 HUD와 겹치지 않는다),
// 놀아서 여는 해금(by: 'play': 패드가 안 뜨고 목표 띠가 할 일을 말한다),
// 없앤 해금 값 돌려주기(값만큼, 그 이상은 없다 · 한 번만)
import { RETIRED } from '../../src/config/oldlate.js';

export const title = 'F. 공통 바탕(할 일 줄·놀아서 여는 해금·없앤 해금)';

// 4단계 문 앞(3단계 끝)까지 건너뛴다. 카드는 닫고 왕실 행차·대왕 고래는 오지 않게
const JUMP4 = `(() => {
  const T = window.tunaDock;
  const g = T.game;
  T.start();
  T.jump(4);
  for (const el of document.querySelectorAll('.screen[id^="finale"]')) el.hidden = true;
  g.paused = false;
  if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
  if (g.whale) g.whale.t = 1e9;
  g.simulate(0.5);
})()`;

// 4단계를 개장의 밤만 남기고 다 연 뒤 첫 안내·사건 안내·돈다발·엿보기를 끄고 흉내 할 일 셋(+ 넘치는 넷째)을 단다. 첫 줄은 플레이어 동쪽 3 m
const TODO4 = `(() => {
  const g = window.tunaDock.game;
  for (const p of g.pads) if (!p.def.needs && !g.unlocked.has(p.def.id)) g.unlock(p.def.id, false);
  g.simulate(0.3);
  const L = g.mods.land;
  L.teach = () => null;
  L.eventStep = () => null;
  g.cashPiles = () => [];
  g.money = 0;
  g.peekUntil = 0;
  window.__at = [g.player.x + 3, g.player.z];
  L.todo = () => [
    { kind: 'sushi', text: '초밥 재료 칸 채우기', at: window.__at, ratio: 0.15, state: 'low' },
    { kind: 'boat', text: '배를 타고 바다로', at: [0, 0], ratio: 0.8, state: 'run' },
    { kind: 'gui', text: '그릴 구이 → 창구', state: 'go' },
    { text: '넷째 줄은 안 보여요', state: 'go' },
  ];
  g.simulate(0.6);
})()`;

const rectOf = (sel) => `(() => { const e = document.querySelector('${sel}'); if (!e || e.hidden || !e.offsetHeight) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`;

export default async function ({ open, check, base, browser }) {
  // ───── 할 일 줄 · 놀아서 여는 해금(1~3단계에는 없다 → 4단계 문 뒤) ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(JUMP4);
    const pre = await page.evaluate(() => {
      const g = window.tunaDock.game;
      return { todo: !!document.getElementById('todo'), todos: g.todos.length, late: g.isLate(), mod: !!g.mods.land };
    });
    check('F2: 1~3단계에는 할 일 줄도 4단계 모듈도 없다(DOM도 없다)', !pre.todo && pre.todos === 0 && !pre.late && !pre.mod, JSON.stringify(pre));

    // 문을 산 뒤: 놀이기구 셋은 패드 없이(by: 'play') 목표 띠와 할 일 줄이 무엇을 할지 말한다. 단계 모듈이 befriend로 하나씩 연다
    const play = await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.unlock('seagate', false);
      // '4단계가 열렸어요' 뒤 몇 초는 화살표가 새 패드를 가리키고 할 일 줄은 숨는다(PEEK_NEW): 그 뒤에 본다
      g.simulate(5);
      g.money = 1e6;
      const rides = ['ridewhale', 'rideocto', 'rideribbon'];
      const look = () => {
        g.simulate(0.4);
        const vis = g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id);
        return { stage: g.ui.goalStage, text: document.getElementById('goal-text').textContent, vis, rec: g.recPad() && g.recPad().def.id, friends: g.stats.friends, open: rides.map((id) => g.unlocked.has(id)), row: [...document.querySelectorAll('#todo .todo-t')].map((e) => e.textContent), hidden: document.getElementById('todo') ? document.getElementById('todo').hidden : null, step: g.stepNow() };
      };
      const door = look();
      // 돈으로는 못 산다: 그 자리에 서 있어도 돈이 안 빠진다
      const P = g.padById.get('ridewhale');
      const m0 = g.money;
      g.payPad = P;
      for (let i = 0; i < 60; i++) P.update(1 / 30);
      const kept = g.money === m0 && !g.unlocked.has('ridewhale');
      const L = g.mods.land;
      L.befriend(1);
      const one = look();
      L.befriend(0);
      const same = look();
      L.befriend(3);
      const three = look();
      return { door, kept, one, same, three };
    });
    check("F1: 문 뒤 첫 마디는 놀아서 여는 해금이라 바닥에 패드가 없고, 목표 띠가 바다 친구 수를, 할 일 줄이 '배를 타고 바다로 나가요'를 말한다", play.door.vis.length === 0 && play.door.rec === null && play.door.stage === 'play-ridewhale' && /바다 친구 0\/3/.test(play.door.text) && play.door.hidden === false && play.door.row.join() === '배를 타고 바다로 나가요', JSON.stringify(play.door));
    check('F1: 그 자리에 서 있어도 돈이 빠지거나 열리지 않는다', play.kept, String(play.kept));
    check('F1: 친구를 사귀면 놀이기구가 차례로 하나씩 열린다(줄지는 않는다)', play.one.open.join() === 'true,false,false' && play.one.friends === 1 && play.one.stage === 'play-rideocto' && play.same.friends === 1 && play.same.open.join() === 'true,false,false', JSON.stringify([play.one, play.same]));
    check('F1: 셋을 다 사귀면 개장의 밤 패드가 뜨고 조건이 찬다, 할 일 줄은 숨는다', play.three.friends === 3 && play.three.open.every(Boolean) && play.three.vis.join() === 'grandnight' && play.three.stage === 'go-grandnight' && play.three.hidden === true, JSON.stringify(play.three));

    // ───── 할 일 줄 ─────
    await page.evaluate(TODO4);
    const td = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const ol = document.getElementById('todo');
      const rows = ol ? [...ol.querySelectorAll('li')].map((li) => ({ cls: li.className, text: li.querySelector('.todo-t').textContent, ico: !!li.querySelector('.food-ico svg'), gauge: !!li.querySelector('.todo-gauge') })) : null;
      return { n: g.todos.length, rows, hidden: ol ? ol.hidden : null, stage: g.ui.goalStage, arrow: [g.arrow.position.x, g.arrow.position.z], vis: g.arrow.visible, at: window.__at, hint: g.hint };
    });
    check('F2: 할 일 줄은 최대 3줄(넷째는 버린다) · 음식 그림 · 진행 고리 · 꼴(low·run·go)', td.n === 3 && td.hidden === false && td.rows.length === 3 && td.rows.map((r) => r.cls).join() === 'todo-row low,todo-row run,todo-row go' && td.rows[0].ico && td.rows[0].gauge && !td.rows[2].gauge && td.rows[2].text === '그릴 구이 → 창구', JSON.stringify(td));
    check('F2: 쉬는 동안(추천 줄) 화살표는 봇 힌트 대신 첫 줄 자리', /^(next-|needs-|post)/.test(td.stage) && td.vis && Math.abs(td.arrow[0] - td.at[0]) < 1e-6 && Math.abs(td.arrow[1] - td.at[1]) < 1e-6 && !td.hint, JSON.stringify(td));
    // 조건이 남은 끝 패드(needs-)는 띠 글이 needsTarget에서 온다: 그 자리가 있으면 화살표도 그쪽(할 일 첫 줄보다 먼저)
    const nd = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const fp = g.pads.find((p) => p.def.needs && !p.done);
      const A = [g.player.x - 4, g.player.z + 2];
      g.recPad = () => fp;
      g.padOpen = () => false;
      g.reqsMet = () => true;
      g.needsTarget = () => ({ text: '흉내 조건', at: A });
      g.simulate(0.3);
      const out = { pad: fp && fp.def.id, stage: g.ui.goalStage, arrow: [g.arrow.position.x, g.arrow.position.z], A };
      for (const k of ['recPad', 'padOpen', 'reqsMet', 'needsTarget']) delete g[k];
      return out;
    });
    check('F2: needs- 띠는 needsTarget 자리를 가리킨다(할 일 첫 줄이 있어도 띠 글과 화살표가 같은 곳)', !!nd.pad && nd.stage === `needs-${nd.pad}` && Math.abs(nd.arrow[0] - nd.A[0]) < 1e-6 && Math.abs(nd.arrow[1] - nd.A[1]) < 1e-6, JSON.stringify(nd));
    // 첫 줄에 자리(at)가 없으면 IDLE_PEEK초 가만히 있을 때 추천 패드를 가리킨다
    const na = await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.mods.land.todo = () => [{ kind: 'gui', text: '자리 없는 줄', state: 'go' }];
      g.simulate(0.4);
      g.idleT = 10;
      g.simulate(0.05);
      const p = g.goalPad;
      return { stage: g.ui.goalStage, n: g.todos.length, arrow: [g.arrow.position.x, g.arrow.position.z], pad: p ? [p.x, p.z] : null };
    });
    check('F2: 첫 줄에 at이 없으면 가만히 있을 때 추천 패드를 가리킨다', na.n === 1 && /^next-/.test(na.stage) && na.pad && Math.abs(na.arrow[0] - na.pad[0]) < 1e-6 && Math.abs(na.arrow[1] - na.pad[1]) < 1e-6, JSON.stringify(na));
    const off = await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.mods.land.todo = () => [];
      g.simulate(0.5);
      return { n: g.todos.length, hidden: document.getElementById('todo').hidden };
    });
    check('F2: todo()가 비면 줄을 숨긴다', off.n === 0 && off.hidden === true, JSON.stringify(off));
    check('F: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 할 일 줄이 390×844 · 1280×720에서 다른 HUD와 겹치지 않고 다 읽힌다 ─────
  for (const [w, h] of [
    [390, 844],
    [1280, 720],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(240000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '?nosave&nofx&fixed', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 240000, polling: 100 });
    await page.evaluate(JUMP4);
    await page.evaluate(TODO4);
    // 4단계 상태 딱지(두 줄까지)를 띄워 목표 띠를 밀어 내린다: 할 일 줄도 따라 내려가야 한다
    await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.updateStatus = () => {};
      g.ui.setStatus({ late: true, rate: '1분에 $1,234,567', ev4: '바다 손님 0:42', order: '주문 썰매 1/4', gourmet: '미식가 3' });
    });
    // 띠와 할 일 줄이 새 자리로 다 미끄러질 때까지(느린 기계에서는 한 프레임이 길다). 끝내 안 내려오면 그대로 재서 아래 검사가 떨어진다
    await page
      .waitForFunction(() => {
        const [goal, todo, status] = ['goal', 'todo', 'status'].map((id) => document.getElementById(id));
        return goal && todo && status && !goal.getAnimations().length && !todo.getAnimations().length && goal.getBoundingClientRect().top >= status.getBoundingClientRect().bottom - 1;
      }, null, { timeout: 20000, polling: 100 })
      .catch(() => {});
    const m = await page.evaluate(`({ todo: ${rectOf('#todo')}, goal: ${rectOf('#goal')}, status: ${rectOf('#status')}, money: ${rectOf('#money')}, buttons: ${rectOf('.hud-buttons')},
      rows: [...document.querySelectorAll('#todo .todo-t')].map((t) => t.scrollWidth <= t.clientWidth + 1), vw: innerWidth })`);
    const hit = (a, b) => !!a && !!b && a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
    const over = ['goal', 'status', 'money', 'buttons'].filter((k) => hit(m.todo, m[k]));
    check(`F2: ${w}×${h} 할 일 줄이 목표 띠 밑에 겹침 없이 뜨고 세 줄이 다 읽힌다`, m.todo && m.goal && m.status && m.todo[1] >= m.goal[3] && over.length === 0 && m.todo[0] >= 0 && m.todo[2] <= m.vw && m.rows.length === 3 && m.rows.every(Boolean), JSON.stringify({ over, ...m }));
    check(`F: ${w}×${h} 콘솔 에러 없음`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 없앤 해금 값 돌려주기 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const ids = ['freezer', 'window7', 'netC'];
    const r = await page.evaluate((ids) => {
      const T = window.tunaDock;
      const g = T.game;
      const [bought, over, part] = ids;
      // 산 것(저장에 두 번 적혀도 한 번), 나눠 낸 것(over: 값보다 많이 적힌 것 → 값까지, part: 낸 300 → 300), 지금 표에 있는 armA(돌려주지 않는다)
      const d = JSON.parse(JSON.stringify(g.serialize()));
      d.money = 1000;
      d.unlocked = [...d.unlocked, 'armA', bought, bought];
      d.paid = { ...(d.paid || {}), [over]: 999999999, [part]: 300 };
      const ok = g.restore(d);
      const out = { ok, money: g.money, retired: g.retired, armA: g.unlocked.has('armA'), fake: ids.some((id) => g.unlocked.has(id)), legacy: g.run.legacy };
      T.start();
      out.toast = [g.ui.toastCur, ...(g.ui.toastQueue || [])].some((x) => x && (x.title || x[0] || '').includes('정리된 시설'));
      // 한 번만: 다시 저장한 판에는 없앤 id가 없고, 그 판을 다시 읽어도 더 받지 않는다
      const d2 = JSON.parse(JSON.stringify(g.serialize()));
      out.left = ids.filter((id) => (d2.unlocked || []).includes(id) || (d2.paid && id in d2.paid));
      const m1 = g.money;
      g.restore(d2);
      out.again = { retired: g.retired, same: g.money === m1 };
      return out;
    }, ids);
    const want = RETIRED.freezer + RETIRED.window7 + 300;
    check('F4: 옛 저장의 없앤 해금은 값만큼(산 것 값 + 나눠 낸 것은 값까지) 돌려받고 그 이상은 없다', r.ok !== false && r.money === 1000 + want && r.retired && r.retired.refund === want && r.armA && !r.fake, JSON.stringify({ ...r, want }));
    check('F4: 돌려주기는 한 번만(다시 저장한 판에 없앤 id가 없고, 다시 읽으면 0)', r.left.length === 0 && r.again.retired === null && r.again.same, JSON.stringify({ left: r.left, again: r.again }));
    check('F4: 돌려받아도 옛 판(run.legacy)이 되지 않고 알림이 한 번 뜬다', r.legacy === false && r.toast === true, JSON.stringify(r));
    check('F4: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const r = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const d = JSON.parse(JSON.stringify(g.serialize()));
      d.money = 1e12 - 100;
      d.unlocked = [...d.unlocked, 'goldbridge'];
      g.restore(d);
      return { money: g.money };
    });
    check('F4: 돌려받은 돈도 MONEY_MAX에서 멈춘다', r.money === 1e12, JSON.stringify(r));
    await ctx.close();
  }
}
