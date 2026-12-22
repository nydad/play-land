// 구역 F: 4~6단계가 함께 쓰는 바탕. 단계 모듈의 선언 없이 흉내(stub)로 본다.
// 음식 색·깃발(문 전에는 아무것도 없다 · 그리기 +2 · 칸 그림 · 같은 칸 하나 · 빈 목록이면 숨김),
// 할 일 줄(1~3단계에는 없다 · 최대 3줄 · 첫 줄이 화살표 · 390×844·1280×720에서 다른 HUD와 겹치지 않는다),
// 없앤 해금 값 돌려주기(값만큼, 그 이상은 없다 · 한 번만)
import { FOOD, foodCell, cellUV, FOOD_GOLD } from '../../src/art/foodflags.js';

export const title = 'F. 공통 바탕(음식 깃발·할 일 줄·없앤 해금)';

const C1_KINDS = ['steak', 'gui', 'jeon', 'skewer', 'sushi', 'crate', 'otoro', 'sardine', 'kimbap', 'moduum', 'canbox', 'whalemeat', 'whalesteak', 'roast'];

// 4단계 문 앞(3단계 끝)까지 건너뛴다. 카드는 닫고 왕실 행차·대왕 고래는 오지 않게
const JUMP4 = `(() => {
  const T = window.tunaDock;
  const g = T.game;
  T.start();
  T.jump(4);
  for (const id of ['finale', 'finale2', 'finale3', 'finale4', 'finale5', 'finale6']) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }
  g.paused = false;
  if (g.kingdom && g.kingdom.royal) g.kingdom.royal.t = 1e9;
  if (g.whale) g.whale.t = 1e9;
  g.simulate(0.5);
})()`;

// 4단계 문을 사고 첫 안내·사건 안내·돈다발·엿보기를 끈 뒤 흉내 할 일 셋(+ 넘치는 넷째)을 단다. 첫 줄은 플레이어 동쪽 3 m
const TODO4 = `(() => {
  const g = window.tunaDock.game;
  g.unlock('partygate', false);
  g.simulate(0.3);
  const P = g.mods.party;
  P.teach = () => null;
  P.eventStep = () => null;
  g.cashPiles = () => [];
  g.money = 0;
  g.peekUntil = 0;
  window.__at = [g.player.x + 3, g.player.z];
  P.todo = () => [
    { kind: 'kimbap', text: '김밥 말이대 채우기', at: window.__at, ratio: 0.15, state: 'low' },
    { kind: 'moduum', text: '모둠 접시대', at: [0, 0], ratio: 0.8, state: 'run' },
    { kind: 'gui', text: '그릴 구이 → 접시대', state: 'go' },
    { text: '넷째 줄은 안 보여요', state: 'go' },
  ];
  g.simulate(0.6);
})()`;

const rectOf = (sel) => `(() => { const e = document.querySelector('${sel}'); if (!e || e.hidden || !e.offsetHeight) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`;

export default async function ({ open, check, base, browser }) {
  // ───── 음식 색(노드에서) ─────
  {
    const miss = C1_KINDS.filter((k) => !FOOD[k] || !/^#[0-9a-f]{6}$/i.test(FOOD[k].color) || !FOOD[k].name);
    check('F1: FOOD가 C1의 열네 음식을 다 가진다(색·이름)', miss.length === 0 && Object.keys(FOOD).length === 14, miss.join(','));
    const cells = new Set([...C1_KINDS.map((k) => foodCell(k)), ...FOOD_GOLD.map((k) => foodCell(k, true))]);
    check('F1: 그림판 칸이 음식마다 따로(보통 14 + 황금 12, 모르는 종류는 mix 칸)', cells.size === 26 && foodCell('nope') === 14 && foodCell('whalemeat', true) === foodCell('whalemeat'), [...cells].join(','));
    const [u, v] = cellUV(foodCell('kimbap'));
    check('F1: 칸 UV(김밥 = 0줄 끝 다음 → 1줄 0칸: u 0, v 0.5)', u === 0 && v === 0.5, `${u},${v}`);
  }

  // ───── 깃발 · 할 일 줄(1~3단계에는 없다 → 4단계 문 뒤) ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.evaluate(JUMP4);
    const pre = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const stub = { zone: { x0: -1.5, x1: -0.5, z0: 1, z1: 2 }, flag: 'kimbap', accepts: () => false, canAccept: () => false, push() {} };
      window.__stub = stub;
      g.sinks.push(stub);
      g.simulate(0.5);
      let named = 0;
      g.scene.traverse((o) => {
        if (/^foodFlag/.test(o.name)) named++;
      });
      return { built: !!g.foodFlags.pole, list: g.foodFlags.list.length, named, todo: !!document.getElementById('todo'), todos: g.todos.length, door: g.unlocked.has('partygate') };
    });
    check('F1: 4단계 문 전에는 깃발을 짓지 않는다(깃발을 단 칸이 있어도: 1~3단계 그대로)', !pre.door && !pre.built && pre.list === 0 && pre.named === 0, JSON.stringify(pre));
    check('F2: 1~3단계에는 할 일 줄이 없다(DOM도 없다)', !pre.todo && pre.todos === 0, JSON.stringify(pre));

    const fl = await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.unlock('partygate', false);
      g.simulate(0.5);
      const F = g.foodFlags;
      const mine = F.list.find((f) => f.src === window.__stub);
      const cellAt = (i) => [F.banner.geometry.getAttribute('aCell').getX(i), F.banner.geometry.getAttribute('aCell').getY(i)];
      let bi = 0;
      for (const f of F.list) {
        if (f === mine) break;
        bi += f.kinds.length;
      }
      // 그리기 수: 깃발 층 둘을 끄고 켠 차이
      g.render(0);
      const on = g.renderer.info.render.calls;
      F.pole.visible = F.banner.visible = false;
      g.render(0);
      const off = g.renderer.info.render.calls;
      F.pole.visible = F.banner.visible = true;
      return { built: !!F.pole, mine: mine ? { kinds: mine.kinds, cells: mine.cells, x: mine.x, z: mine.z, y: mine.y } : null, cell: mine ? cellAt(bi) : null, calls: on - off, layers: [F.pole.castShadow, F.banner.castShadow, F.pole.frustumCulled], poles: F.pole.count, banners: F.banner.count };
    });
    const kc = foodCell('kimbap');
    const [ku, kv] = cellUV(kc);
    check('F1: 문 뒤 깃발 단 칸 위에 장대 + 김밥 천(칸 북쪽 가장자리, 그림판 김밥 칸)', fl.built && fl.mine && fl.mine.kinds.join() === 'kimbap' && fl.mine.cells[0] === kc && Math.abs(fl.mine.x + 1) < 1e-9 && Math.abs(fl.mine.z - 0.92) < 1e-9 && fl.cell && Math.abs(fl.cell[0] - ku) < 1e-6 && Math.abs(fl.cell[1] - kv) < 1e-6, JSON.stringify(fl));
    check('F1: 깃발은 그리기 +2(장대 층·천 층) · 그림자 없음', fl.calls === 2 && fl.layers.join() === 'false,false,false', JSON.stringify({ calls: fl.calls, layers: fl.layers }));

    const dyn = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const F = g.foodFlags;
      const S = window.__stub;
      const n0 = F.list.length;
      // 같은 칸을 쓰는 다른 곳(되돌리는 칸)은 깃발을 더 세우지 않는다(집는 곳 다음 놓는 곳, 배열 차례로 먼저 단 쪽)
      g.sinks.push({ zone: S.zone, flag: 'steak', accepts: () => false, canAccept: () => false, push() {} });
      // 함수 깃발: 빈 목록이면 숨김, 둘이면 천 둘, 황금이면 황금 칸, flagAt이면 그 자리
      window.__k = [];
      const dz = { zone: { x0: -4, x1: -3, z0: 5, z1: 6 }, flag: () => window.__k, flagGold: () => window.__gold === true, flagAt: [-3.5, 4.2], accepts: () => false, canAccept: () => false, push() {} };
      g.sinks.push(dz);
      g.simulate(0.3);
      const hid = { n: F.list.length, dz: !!F.list.find((f) => f.src === dz), same: F.list.filter((f) => f.src.zone === S.zone).length, kinds: (F.list.find((f) => f.src.zone === S.zone) || {}).kinds };
      window.__k = ['gui', 'sushi', 'gui'];
      g.simulate(0.3);
      const two = F.list.find((f) => f.src === dz);
      window.__gold = true;
      g.simulate(0.3);
      const gold = F.list.find((f) => f.src === dz);
      return { n0, hid, two: two ? { kinds: two.kinds, x: two.x, z: two.z } : null, gold: gold ? gold.cells : null, banners: F.banner.count };
    });
    check('F1: 같은 칸(zone)에는 깃발 하나(배열 차례로 먼저 단 쪽)', dyn.hid.same === 1 && dyn.hid.kinds && dyn.hid.kinds.join() === 'kimbap', JSON.stringify(dyn.hid));
    check('F1: 함수 깃발 — 빈 목록이면 숨기고, 둘이면 천 둘(같은 것은 한 번), flagAt 자리', !dyn.hid.dz && dyn.two && dyn.two.kinds.join() === 'gui,sushi' && dyn.two.x === -3.5 && dyn.two.z === 4.2, JSON.stringify(dyn));
    check('F1: flagGold면 황금 칸', dyn.gold && dyn.gold.join() === [foodCell('gui', true), foodCell('sushi', true)].join(), JSON.stringify(dyn.gold));
    // SVG 이미지는 비동기로 뜬다: 남은 수가 0이 될 때까지(최대 20초) 본다
    let atlas = null;
    for (let k = 0; k < 40; k++) {
      atlas = await page.evaluate(() => {
        const A = window.tunaDock.game.foodFlags.atlas;
        if (!A) return { none: true };
        const ctx = A.canvas.getContext('2d');
        // 김밥 칸(1줄 0칸)의 왼쪽 가장자리 안쪽은 음식 색
        const edge = [...ctx.getImageData(14, 128 + 64, 1, 1).data].slice(0, 3);
        return { pending: A.pending, edge, w: A.canvas.width, h: A.canvas.height };
      });
      if (atlas.pending === 0) break;
      await page.waitForTimeout(500);
    }
    const hex = (a) => (a ? `#${a.map((x) => x.toString(16).padStart(2, '0')).join('')}` : '');
    check('F1: 그림판 1024×512, SVG까지 다 그렸고 칸 바탕이 FOOD 색이다', atlas.pending === 0 && atlas.w === 1024 && atlas.h === 512 && hex(atlas.edge) === FOOD.kimbap.color, JSON.stringify(atlas));

    // ───── 할 일 줄 ─────
    await page.evaluate(TODO4);
    const td = await page.evaluate(() => {
      const g = window.tunaDock.game;
      const ol = document.getElementById('todo');
      const rows = ol ? [...ol.querySelectorAll('li')].map((li) => ({ cls: li.className, text: li.querySelector('.todo-t').textContent, ico: !!li.querySelector('.food-ico svg'), gauge: !!li.querySelector('.todo-gauge') })) : null;
      return { n: g.todos.length, rows, hidden: ol ? ol.hidden : null, stage: g.ui.goalStage, arrow: [g.arrow.position.x, g.arrow.position.z], vis: g.arrow.visible, at: window.__at, hint: g.hint };
    });
    check('F2: 할 일 줄은 최대 3줄(넷째는 버린다) · 음식 그림 · 진행 고리 · 꼴(low·run·go)', td.n === 3 && td.hidden === false && td.rows.length === 3 && td.rows.map((r) => r.cls).join() === 'todo-row low,todo-row run,todo-row go' && td.rows[0].ico && td.rows[0].gauge && !td.rows[2].gauge && td.rows[2].text === '그릴 구이 → 접시대', JSON.stringify(td));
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
      g.mods.party.todo = () => [{ kind: 'gui', text: '자리 없는 줄', state: 'go' }];
      g.simulate(0.4);
      g.idleT = 10;
      g.simulate(0.05);
      const p = g.goalPad;
      return { stage: g.ui.goalStage, n: g.todos.length, arrow: [g.arrow.position.x, g.arrow.position.z], pad: p ? [p.x, p.z] : null };
    });
    check('F2: 첫 줄에 at이 없으면 가만히 있을 때 추천 패드를 가리킨다', na.n === 1 && /^next-/.test(na.stage) && na.pad && Math.abs(na.arrow[0] - na.pad[0]) < 1e-6 && Math.abs(na.arrow[1] - na.pad[1]) < 1e-6, JSON.stringify(na));
    const off = await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.mods.party.todo = () => [];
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
    // 4~6단계 상태 딱지(두 줄까지)를 띄워 목표 띠를 밀어 내린다: 할 일 줄도 따라 내려가야 한다
    await page.evaluate(() => {
      const g = window.tunaDock.game;
      g.updateStatus = () => {};
      g.ui.setStatus({ late: true, rate: '1분에 $1,234,567', ev4: '파티 타임 0:42', order: '주문 썰매 김밥 12', gourmet: '미식가 3' });
    });
    // 띠는 딱지가 뜬 다음 프레임부터 0.25초 미끄러진다. 소프트웨어 렌더링은 한 프레임이 0.5초를 넘기도 해서 시간 대신 그려진 프레임을 센다
    await page.evaluate(() => new Promise((done) => {
      let n = 0;
      const t0 = performance.now();
      const step = () => (++n >= 6 && performance.now() - t0 >= 1500 ? done() : requestAnimationFrame(step));
      requestAnimationFrame(step);
    }));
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
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      // 없앤 해금 흉내: 산 것(fakepad, 저장에 두 번 적혀도 한 번), 나눠 낸 것(fakepart: 낸 99999 > 값 500 → 500,
      // fakepart2: 낸 300 < 값 1000 → 300), 지금 표에 있는 armA(돌려주지 않는다)
      T.tune(({ ECON }) => Object.assign(ECON.retired, { fakepad: 12345, fakepart: 500, fakepart2: 1000, armA: 999 }));
      const d = JSON.parse(JSON.stringify(g.serialize()));
      d.money = 1000;
      d.unlocked = [...d.unlocked, 'armA', 'fakepad', 'fakepad'];
      d.paid = { ...(d.paid || {}), fakepart: 99999, fakepart2: 300 };
      const ok = g.restore(d);
      const out = { ok, money: g.money, retired: g.retired, armA: g.unlocked.has('armA'), fake: ['fakepad', 'fakepart', 'fakepart2'].some((id) => g.unlocked.has(id)), legacy: g.run.legacy };
      T.start();
      out.toast = [g.ui.toastCur, ...(g.ui.toastQueue || [])].some((x) => x && (x.title || x[0] || '').includes('정리된 시설'));
      // 한 번만: 다시 저장한 판에는 없앤 id가 없고, 그 판을 다시 읽어도 더 받지 않는다
      const d2 = JSON.parse(JSON.stringify(g.serialize()));
      const fakes = ['fakepad', 'fakepart', 'fakepart2'];
      out.left = fakes.filter((id) => (d2.unlocked || []).includes(id) || (d2.paid && id in d2.paid));
      const m1 = g.money;
      g.restore(d2);
      out.again = { retired: g.retired, same: g.money === m1 };
      return out;
    });
    check('F4: 옛 저장의 없앤 해금은 값만큼(산 것 값 + 나눠 낸 것은 값까지) 돌려받고 그 이상은 없다', r.ok !== false && r.money === 1000 + 12345 + 500 + 300 && r.retired && r.retired.refund === 13145 && r.armA && !r.fake, JSON.stringify(r));
    check('F4: 돌려주기는 한 번만(다시 저장한 판에 없앤 id가 없고, 다시 읽으면 0)', r.left.length === 0 && r.again.retired === null && r.again.same, JSON.stringify({ left: r.left, again: r.again }));
    check('F4: 돌려받아도 옛 판(run.legacy)이 되지 않고 알림이 한 번 뜬다', r.legacy === false && r.toast === true, JSON.stringify(r));
    check('F4: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    const r = await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      T.tune(({ ECON }) => Object.assign(ECON.retired, { fakepad: 5e6 }));
      const d = JSON.parse(JSON.stringify(g.serialize()));
      d.money = 1e12 - 100;
      d.unlocked = [...d.unlocked, 'fakepad'];
      g.restore(d);
      return { money: g.money };
    });
    check('F4: 돌려받은 돈도 MONEY_MAX에서 멈춘다', r.money === 1e12, JSON.stringify(r));
    await ctx.close();
  }
}
