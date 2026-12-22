// U. 캠프 계획(마디 줄)·추천·해금 순서(마디 공개)
// 마디 표(STEPS)에 기대값을 맞춘다: 몇 칸이 어느 줄에 뜨는지는 config.js의 마디에서 그때그때 뽑는다
import { UNLOCKS, STEPS, BUNDLES, LAST_STEP1, STAGES, STAGE_PADS } from '../../src/config.js';

// 계획 화면 머리글의 4단계 줄
const LATER = ',4단계 · 참치랜드 · 대관식을 열면 이어져요';

export const title = 'U. 캠프 계획·추천·해금 순서';

// 이 기기의 최고 기록(규칙 5: 박람회까지의 전체 시간)
const BEST_KEY = 'tuna-camp-best-v5';
// 축제 전 해금 칩의 전체(1단계 패드 수: 묶여 오는 해금은 세지 않는다)
const N1 = STAGE_PADS[1];
// 계획 화면의 칸: 패드가 있는 해금
const PADS = UNLOCKS.filter((u) => !u.in);

// 1단계 n째 마디일 때 계획 화면에 뜰 줄: 지금 차례(그 마디), 다음 차례(바로 다음 마디, 단계 끝이면 없음), 마지막 차례(축제),
// 지은 칸 수(그림 띠), 그 사이 마디 수와 설비 수(남은 수 한 줄)
function expectAt(n) {
  const fin = LAST_STEP1;
  return {
    now: [...STEPS[n - 1]],
    next: n + 1 < fin ? [...STEPS[n]] : [],
    final: n < fin ? [...STEPS[fin - 1]] : [],
    done: STEPS.slice(0, n - 1).reduce((a, s) => a + s.length, 0),
    laterSteps: Math.max(0, fin - n - 2),
    laterItems: STEPS.slice(n + 1, fin - 1).reduce((a, s) => a + s.length, 0),
  };
}

// 계획 화면이 떠 있을 때 줄마다 무엇이 있는지와 바닥에 뜬 패드
function rows(page) {
  return page.evaluate(() => {
    const ids = (sel) => [...document.querySelectorAll(`${sel} .plan-node`)].map((b) => b.dataset.id);
    const txt = (sel) => [...document.querySelectorAll(sel)].map((n) => n.textContent.trim());
    const all = [...document.querySelectorAll('#plan-rows .plan-node')];
    const g = window.tunaDock.game;
    return {
      now: ids('#plan-rows .plan-row.now'),
      nowHead: txt('#plan-rows .plan-row.now h3'),
      next: ids('#plan-rows .plan-row.next'),
      final: ids('#plan-rows .plan-row.final'),
      done: document.querySelectorAll('#plan-rows .plan-row.done .pi').length,
      doneHead: txt('#plan-rows .plan-row.done h3'),
      later: txt('#plan-rows .plan-later'),
      stages: txt('#plan-rows .plan-stage'),
      nodes: all.length,
      locked: all.filter((b) => b.classList.contains('locked')).map((b) => b.dataset.id),
      minSize: Math.min(...all.map((b) => b.getBoundingClientRect()).map((r) => Math.min(r.width, r.height))),
      meta: document.getElementById('plan-meta').textContent,
      recTag: all.filter((b) => b.querySelector('.pt').textContent === '추천').map((b) => b.dataset.id),
      ground: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id).sort(),
      stepNow: g.stepNow(),
    };
  });
}

// 줄이 기대와 같은가: 칸은 지금·다음·마지막 차례만, 잠긴 칸은 다음·마지막 차례, 남은 수 한 줄, 바닥에는 지금 마디만, 칸은 44px 이상
function rowsOk(r, e) {
  const later = e.laterSteps ? r.later.length === 1 && r.later[0].includes(`그 뒤로 ${e.laterSteps}차례`) && r.later[0].includes(`설비 ${e.laterItems}개`) : r.later.length === 0;
  return (
    r.now.join() === e.now.join() &&
    r.next.join() === e.next.join() &&
    r.final.join() === e.final.join() &&
    r.done === e.done &&
    r.nodes === e.now.length + e.next.length + e.final.length &&
    r.locked.join() === [...e.next, ...e.final].join() &&
    later &&
    r.ground.join() === [...e.now].sort().join() &&
    r.minSize >= 44
  );
}

export default async function ({ open, check }) {
  // ───── 1. 계획 화면: 여닫기·멈춤·잠금·Tab·마디 줄·추천 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const ui = () =>
      ev(() => {
        const $ = (id) => document.getElementById(id);
        const g = window.tunaDock.game;
        return {
          plan: !$('plan').hidden,
          menu: !$('menu').hidden,
          paused: g.paused,
          inert: ['hud', 'menu', 'start', 'finale'].filter((id) => $(id).hasAttribute('inert')),
          focusIn: !!document.activeElement && $('plan').contains(document.activeElement),
          focus: document.activeElement ? document.activeElement.id || document.activeElement.className : null,
        };
      });
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await ev(() => {
      const T = window.tunaDock;
      T.start();
      T.game.tut = 4;
    });
    await page.waitForFunction(() => !document.getElementById('btn-plan').hidden);
    const chip = await ev(() => {
      const b = document.getElementById('btn-plan').getBoundingClientRect();
      // n: 축제 전 해금 칩의 전체(1단계 패드 수), all: 해금 수(모든 단계)
      return { w: b.width, h: b.height, step: document.getElementById('goal-step').textContent, clock: document.getElementById('run-clock').textContent, n: window.tunaDock.game.unlockTotal(), all: window.tunaDock.game.pads.length };
    });
    check(`튜토리얼 뒤 해금 칩(n/${N1})이 계획 버튼으로 뜨고 시계가 붙는다(44px 이상)`, chip.w >= 44 && chip.h >= 44 && chip.n === N1 && chip.all === UNLOCKS.length && chip.step === `0/${N1}` && /^\d+:\d\d$/.test(chip.clock), JSON.stringify(chip));

    // 칩으로 열기: 멈춤, 아래 화면 잠금
    await page.click('#btn-plan');
    const t0 = await ev(() => window.tunaDock.game.stats.time);
    await page.waitForTimeout(600);
    const o1 = { ...(await ui()), dt: (await ev(() => window.tunaDock.game.stats.time)) - t0 };
    check('칩을 누르면 계획 화면이 열리고 게임이 멈추며 아래 화면은 잠긴다', o1.plan && o1.paused && o1.dt === 0 && o1.inert.length === 4 && o1.focusIn, JSON.stringify(o1));
    const ts = await ev(() => {
      const g = window.tunaDock.game;
      const st = g.treeState();
      return {
        len: st.length,
        ids: st.map((s) => s.id),
        along: Object.fromEntries(st.filter((s) => s.along.length).map((s) => [s.id, s.along])),
        keys: Object.keys(st[0]).sort().join(),
        when: st.reduce((a, s) => ((a[s.when] = (a[s.when] || 0) + 1), a), {}),
        visible: st.filter((s) => s.visible).map((s) => s.id).sort(),
        final: st.filter((s) => s.final).map((s) => s.id),
      };
    });
    check(
      'treeState는 패드가 있는 해금 한 줄에 한 칸(차례 그대로)이고 마디(step·when)와 단계 끝(final: 축제·박람회)을 안다',
      ts.len === PADS.length && ts.ids.join() === PADS.map((u) => u.id).join() && ts.keys === 'affordable,along,cost,desc,final,hint,icon,id,lock,missing,name,owned,play,rec,remaining,stage,stage2,stage3,step,visible,when' &&
        ts.when.now === STEPS[0].length && ts.when.next === STEPS[1].length && !ts.when.done && ts.visible.join() === [...STEPS[0]].sort().join() && ts.final.join() === STAGES.map((s) => s.finale).join(),
      JSON.stringify(ts),
    );
    const names = Object.fromEntries(Object.entries(BUNDLES).map(([host, ids]) => [host, ids.map((id) => UNLOCKS.find((u) => u.id === id).name)]));
    check('묶여 오는 해금은 제 칸이 없고 같이 오는 칸(host)의 along에 이름으로만 있다', JSON.stringify(Object.entries(ts.along).sort()) === JSON.stringify(Object.entries(names).sort()), JSON.stringify(ts.along));
    const r0 = await rows(page);
    const e0 = expectAt(1);
    check(
      '처음 연 계획 화면: 지금 차례(1칸)·다음 차례(3칸)·마지막 차례(축제)만 칸으로 보이고, 그 사이는 남은 수 한 줄, 2~4단계는 머리글 한 줄씩',
      rowsOk(r0, e0) && r0.nowHead.join() === `지금 차례 · 1/${LAST_STEP1}` && r0.stages.join() === '1단계 · 참치 캠프,2단계 · 부두 시장 · 축제를 열면 이어져요,3단계 · 참치 왕국 · 박람회를 열면 이어져요' + LATER && r0.meta.includes(`해금 0/${N1}`),
      JSON.stringify({ r0, e0 }),
    );
    check('바닥과 같은 패드에 "추천" 띠가 붙는다(처음에는 로봇팔)', r0.recTag.join() === 'armA', JSON.stringify(r0.recTag));
    // Tab은 계획 화면 안에서만 돈다
    const trap = [];
    for (let i = 0; i < 28; i++) {
      await page.keyboard.press(i < 3 ? 'Shift+Tab' : 'Tab');
      trap.push((await ui()).focusIn);
    }
    check('계획 화면이 떠 있는 동안 Tab은 그 안에서만 돈다', trap.every(Boolean), trap.join());
    // Esc로 닫으면 게임으로(메뉴는 안 열린다), 키보드가 다시 먹는다
    await page.keyboard.press('Escape');
    const c1 = await ui();
    check('Esc로 닫으면 잠금이 풀리고 게임으로 돌아간다', !c1.plan && !c1.paused && !c1.menu && c1.inert.length === 0, JSON.stringify(c1));
    const z0 = await ev(() => window.tunaDock.game.player.z);
    // 게임 시간으로 0.5초를 누른다(CPU로 그리는 화면은 프레임이 느려서 벽시계 1.2초 동안 게임이 0.1초도 안 돌 때가 있다)
    const gt0 = await ev(() => window.tunaDock.game.stats.time);
    await page.keyboard.down('KeyW');
    await page.waitForFunction((t) => window.tunaDock.game.stats.time >= t, gt0 + 0.5, { polling: 'raf', timeout: 120000 });
    await page.keyboard.up('KeyW');
    const z1 = await ev(() => window.tunaDock.game.player.z);
    check('닫은 뒤 키보드로 다시 움직인다', Math.abs(z1 - z0) > 0.2, `z ${z0.toFixed(2)} → ${z1.toFixed(2)}`);
    // 닫기 버튼
    await page.click('#btn-plan');
    await page.click('#btn-plan-close');
    const c2 = await ui();
    check('닫기 버튼으로 닫으면 게임으로 돌아간다', !c2.plan && !c2.paused && !c2.focusIn && c2.inert.length === 0, JSON.stringify(c2));

    // 메뉴에서 열기: 메뉴는 접히고(둘이 함께 뜨지 않는다), 닫으면 메뉴로 돌아온다
    await page.click('#btn-menu');
    await page.click('#btn-plan-menu');
    const m1 = await ui();
    check('메뉴의 캠프 계획으로 열면 메뉴는 접히고 게임은 멈춰 있다', m1.plan && !m1.menu && m1.paused && m1.inert.length === 4, JSON.stringify(m1));
    await page.keyboard.press('Escape');
    const m2 = await ui();
    check('메뉴에서 연 계획 화면을 닫으면 메뉴로 돌아온다(멈춘 채)', !m2.plan && m2.menu && m2.paused && m2.focus === 'btn-plan-menu' && m2.inert.length === 0, JSON.stringify(m2));
    await page.click('#btn-resume');

    await page.click('#btn-plan');

    // 칸을 고르면 설명 칸: 지금 차례는 값(모자라면 더 모을 돈), 다음 차례는 언제 바닥에 뜨는지, 단계 끝(축제)도 언제 뜨는지.
    // 목표 정하기 버튼은 없다(마디 공개와 함께 없앴다: 바닥에 뜬 2~3개 가운데서 고르면 된다)
    const pick = async (id) => {
      await page.click(`#plan-rows [data-id="${id}"]`);
      return ev(() => {
        const q = (s) => document.querySelector(`#plan-detail ${s}`);
        return { hint: !q('.pd-hint').hidden, name: q('.pd-name').textContent, state: q('.pd-state').textContent, need: q('.pd-need').hidden ? '' : q('.pd-need').textContent, pin: !!q('.pd-pin') };
      });
    };
    const def = (id) => UNLOCKS.find((u) => u.id === id);
    const dA = await pick('armA');
    const dN = await pick(e0.next[0]);
    const dF = await pick('festival');
    check(
      '칸을 고르면 이름·값·언제 바닥에 뜨는지가 보이고, 목표 정하기 버튼은 없다',
      !dA.hint && dA.name === def('armA').name && dA.state.includes(`$${def('armA').cost}`) && dA.need === '' &&
        dN.name === def(e0.next[0]).name && dN.state.startsWith('다음 차례 · $') && dN.need === '지금 차례 설비를 다 지으면 바닥에 떠요' &&
        dF.name === def('festival').name && dF.state.startsWith('잠김 · $') && dF.need === '이 단계의 다른 설비를 다 지으면 바닥에 떠요' &&
        !dA.pin && !dN.pin && !dF.pin,
      JSON.stringify({ dA, dN, dF }),
    );
    await page.click('#btn-plan-close');

    // 지금 차례(로봇팔)를 사면: 바닥에는 다음 마디 셋이 뜨고, 계획 화면은 한 칸씩 당겨지고, 안내 줄은 그 셋 가운데 하나를 추천한다
    const bought = await ev(() => {
      const T = window.tunaDock;
      const g = T.game;
      T.give(150);
      const p = g.pads.find((x) => x.def.id === 'armA');
      T.teleport(p.x, p.z);
      g.simulate(4);
      // 가만히 있으면 뜨는 힌트가 끼어들지 않게
      g.idleT = -999;
      g.hint = null;
      g.updateGoal(g.t, 0);
      return { owned: g.unlocked.has('armA'), log: g.unlockLog.map((u) => u.id), goal: document.getElementById('goal-text').textContent, step: g.stepNow(), chip: document.getElementById('goal-step').textContent };
    });
    const recName = STEPS[1].map((id) => def(id).name).find((n) => bought.goal.includes(n));
    check(
      '로봇팔을 사면 다음 마디가 지금 마디가 되고, 안내 줄은 "추천 · (그 마디의 패드) $값"',
      bought.owned && bought.step === 2 && bought.log.includes('armA') && bought.chip === `1/${N1}` && bought.goal.startsWith('추천 · ') && !!recName,
      JSON.stringify(bought),
    );
    await page.click('#btn-plan');
    const rb = await rows(page);
    const eb = expectAt(2);
    check(
      '산 뒤 계획 화면: 지은 칸은 그림 띠로 접히고, 지금 차례가 다음 마디로 당겨진다',
      rowsOk(rb, eb) && rb.doneHead.join() === `지었어요 ${eb.done}` && rb.nowHead.join() === `지금 차례 · 2/${LAST_STEP1}` && rb.meta.includes(`해금 1/${N1}`) && rb.recTag.length === 1 && STEPS[1].includes(rb.recTag[0]),
      JSON.stringify({ rb, eb }),
    );
    await page.click('#btn-plan-close');
    const save = await ev(() => JSON.parse(JSON.stringify(window.tunaDock.game.serialize())));
    // 지금 저장 꼴은 v5·규칙 번호 8(game.js SAVE_V·RULES)
    check('v5 저장에 규칙 번호(8: 네 단계 판)가 들어가고, 해금 순서(log)·목표(pin) 칸은 없다', save.v === 5 && save.rules === 8 && !('pin' in save) && !('log' in save) && save.unlocked.includes('armA'), JSON.stringify({ v: save.v, rules: save.rules, pin: save.pin, log: save.log }));
    check('U1: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();

    // 저장 → 다시 열기: 같은 마디가 바닥과 계획 화면에 그대로 뜬다
    const again = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`);
    await again.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 60000 });
    await again.page.evaluate(() => window.tunaDock.start());
    await again.page.waitForFunction(() => !document.getElementById('btn-plan').hidden);
    await again.page.click('#btn-plan');
    const ra = await rows(again.page);
    check('저장 → 다시 열기 뒤에도 같은 마디가 바닥과 계획 화면에 뜬다', rowsOk(ra, eb) && ra.stepNow === 2, JSON.stringify(ra));
    check('U2: 콘솔 에러 없음', again.errors.length === 0, again.errors.slice(0, 3).join(' | '));
    await again.ctx.close();
  }

  // ───── 2. 옛 저장의 목표(pin)와 해금 순서(log, 손댄 값 포함)는 읽지 않는다 ─────
  {
    const bads = [
      { v: 3, unlocked: ['armA'], tut: 4, pin: 'armA', log: 'x' },
      { v: 3, unlocked: ['armA'], tut: 4, pin: 'nope', log: [null, 7, { id: 'nope', time: 3 }, { id: 'armA', time: 'x' }, { id: 'armA', time: 5 }] },
      { v: 3, unlocked: ['armA'], tut: 4, pin: { toString: null }, log: { id: 'armA' } },
      { v: 2, unlocked: ['armA'], tut: 4, pin: 'sled' },
    ];
    // 첫째는 실제 부팅 길(저장을 불러와 여는 것)로, 나머지는 같은 화면의 새 판에 restore를 다시 불러 본다(브라우저를 여럿 띄우지 않게)
    const p = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(bads[0])} } } };`);
    await p.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 60000 });
    const got = await p.page.evaluate((rest) => {
      const g = window.tunaDock.game;
      const ok = () => !document.getElementById('btn-start').disabled && document.getElementById('fatal').hidden;
      const out = [{ pin: g.pin, saved: 'pin' in g.serialize(), log: g.unlockLog.map((u) => ({ ...u })), ok: ok() }];
      for (const d of rest) {
        let threw = null;
        try {
          g.restore(d);
        } catch (e) {
          threw = String(e);
        }
        out.push({ pin: g.pin, saved: 'pin' in g.serialize(), log: g.unlockLog.map((u) => ({ ...u })), ok: ok() && !threw, threw });
      }
      return out;
    }, bads.slice(1));
    const errs = p.errors;
    await p.ctx.close();
    const logOk = got.every((x) => x.log.length === 1 && x.log[0].id === 'armA' && (x.log[0].time === null || Number.isFinite(x.log[0].time)));
    check('예전 저장의 목표(pin: 산 것·모르는 이름·글자가 아닌 값·v2)와 해금 순서(log)는 읽지 않고 다시 쓰지도 않으며, 예외 없이 열린다', got.every((x) => x.ok && x.pin === undefined && !x.saved) && logOk && errs.length === 0, JSON.stringify({ got, errs: errs.slice(0, 3) }));
  }

  // ───── 3. 완성 카드 두 장: 1단계(축제)는 구간, 2단계(박람회)가 기록(규칙 5). 해금 순서 목록은 없다 ─────
  {
    // 실제 저장소를 쓴다(?nosave 없음): 최고 기록이 박람회 때만, 더 빠를 때만 남는지 본다.
    const { ctx, page, errors } = await open('?nofx&fixed');
    const ev = (fn, arg) => page.evaluate(fn, arg);
    const ready = () => page.waitForFunction(() => window.tunaDock && !document.getElementById('btn-start').disabled, null, { timeout: 180000 });
    // 카드가 320×568 화면 안에 스크롤 없이 들어가는지. 튀어나오는 움직임(0.85배에서 시작)은 프레임이 느려 덜 끝났을 수 있다: 끝낸 크기로 잰다
    const fits = (sel) =>
      ev((sel) => {
        const cardEl = document.querySelector(`${sel} .card`);
        for (const a of cardEl.getAnimations()) a.finish();
        const c = cardEl.getBoundingClientRect();
        return c.top >= 0 && c.bottom <= innerHeight + 0.5 && cardEl.scrollHeight <= cardEl.clientHeight + 1;
      }, sel);
    // 한 판: 1단계 해금마다 step초씩 지나 축제를 열고(1단계 카드), 2단계 해금마다 step초씩 지나 박람회를 연다(2단계 카드)
    const run = async (step) => {
      await ready();
      await ev((s) => {
        const T = window.tunaDock;
        const g = T.game;
        g.ui.headless = true;
        T.start();
        g.tut = 4;
        let t = 0;
        // 1단계 해금만(UNLOCKS 순서에서 축제 뒤는 2단계다)
        for (const p of g.pads) {
          if (p.def.id === 'festival') break;
          t += s;
          g.stats.time = t;
          g.unlock(p.def.id, false);
        }
        g.ui.headless = false;
        g.stats.time = t + s;
        g.unlock('festival', true);
      }, step);
      await page.waitForSelector('#finale:not([hidden])', { timeout: 60000 });
      const one = await ev((key) => {
        const g = window.tunaDock.game;
        const q = (k) => document.querySelector(`#finale [data-k="${k}"]`).textContent;
        return {
          title: document.getElementById('finale-title').textContent,
          kicker: q('kicker'),
          time: q('time'),
          best: q('best'),
          lines: [...document.querySelectorAll('#finale .best-line')].map((n) => n.textContent).join(' / '),
          note: q('note'),
          share: !!document.querySelector('#finale .share-btn'),
          route: !!document.getElementById('finale-route') || !!document.getElementById('route-list'),
          stored: JSON.parse(localStorage.getItem(key) || 'null'),
          fest: g.stats.festTime,
          kitchenRows: ['dishes', 'gourmets', 'orders'].map((k) => !document.querySelector(`#finale [data-k="${k}"]`).parentElement.hidden),
        };
      }, BEST_KEY);
      one.fits = await fits('#finale');
      await page.click('#btn-continue');
      await ev((s) => {
        const g = window.tunaDock.game;
        g.ui.headless = true;
        const defs = g.pads.map((p) => p.def);
        const s1 = defs.find((d) => d.id === 'festival').step;
        const s2 = defs.find((d) => d.id === 'expo').step;
        let t = g.stats.festTime;
        // 2단계 해금(박람회 마디 앞까지)
        for (const d of defs) {
          if (d.step <= s1 || d.step >= s2) continue;
          t += s;
          g.stats.time = t;
          g.unlock(d.id, false);
        }
        g.ui.headless = false;
        g.stats.time = t + s;
        g.unlock('expo', true);
      }, step);
      await page.waitForSelector('#finale2:not([hidden])', { timeout: 60000 });
      const two = await ev((key) => {
        const g = window.tunaDock.game;
        const q = (k) => document.querySelector(`#finale2 [data-k="${k}"]`).textContent;
        const d = JSON.parse(localStorage.getItem('tuna-camp-save-v1') || 'null');
        return {
          kicker: q('kicker'),
          total: q('total'),
          time1: q('time1'),
          time2: q('time2'),
          best: q('best'),
          share: !!document.querySelector('#finale2 .share-btn'),
          stored: JSON.parse(localStorage.getItem(key) || 'null'),
          expo: g.stats.expoTime,
          fest: g.stats.festTime,
          save: d && { rules: d.rules, log: 'log' in d },
        };
      }, BEST_KEY);
      two.fits = await fits('#finale2');
      return { one, two };
    };
    // 새 캠프: 지우고 다시 연다(떠나는 순간의 저장이 지운 판을 되살리지 않게 저장을 먼저 끈다. 메뉴의 '처음부터'와 같다)
    const nextRun = async () => {
      await ev(() => {
        const g = window.tunaDock.game;
        g.opts.noSave = true;
        g.constructor.clearSave();
      });
      await page.reload();
    };
    const r1 = await run(30);
    check(
      '1단계 카드: "1단계 완성!"과 1단계 시간, 다음 기록은 박람회라는 줄, 기록 자랑하기 단추가 보인다. 해금 순서 목록은 없고 최고 기록도 아직 안 남는다(320×568에서 스크롤 없이 들어간다)',
      r1.one.title === '1단계 완성!' && !r1.one.kicker.includes('새 기록') && r1.one.note === '시계는 계속 가요 · 다음 기록은 2단계 참치 박람회예요' &&
        r1.one.best === '' && r1.one.share && !r1.one.route && r1.one.stored === null && r1.one.fits && r1.one.kitchenRows.every(Boolean),
      JSON.stringify(r1.one),
    );
    check(
      '2단계 카드: 전체 시간·1단계·2단계 시간과 기록 자랑하기 단추가 보인다. 첫 완주가 기록으로 남는다(1단계 시간과 함께, 머리글은 이야기 줄). 320×568에서 스크롤 없이 들어간다',
      r1.two.kicker === '부두 시장에 박람회가 열렸어요' && r1.two.share && r1.two.fits && !!r1.two.stored && r1.two.stored.time === r1.two.expo && r1.two.stored.fest === r1.two.fest && r1.two.best.includes(r1.two.total) && r1.two.time1 !== '-' && r1.two.time2 !== '-',
      JSON.stringify(r1.two),
    );
    check('저장에는 규칙 8이 적히고 해금 순서(log) 칸은 없다', !!r1.two.save && r1.two.save.rules === 8 && r1.two.save.log === false, JSON.stringify(r1.two.save));
    await nextRun();
    const r2 = await run(40);
    check(
      '느린 판은 최고 기록을 덮어쓰지 않고, 1단계 카드는 최고 기록 판의 1단계 시간을 보여 준다',
      !!r2.one.stored && r2.one.stored.time === r1.two.expo && r2.one.best.startsWith('최고 기록 판은 1단계를') && r2.two.kicker === '부두 시장에 박람회가 열렸어요' && r2.two.stored.time === r1.two.expo,
      JSON.stringify({ one: r2.one.best, stored: r2.two.stored, kicker: r2.two.kicker }),
    );
    // 옛 열쇠(규칙 4의 축제 기록·해금 순서)는 읽지 않는다: 아주 빠른 옛 기록이 있어도 더 빠른 판은 새 기록이다
    await ev(() => {
      localStorage.setItem('tuna-camp-best-v4', '{"time":1,"at":0}');
      localStorage.setItem('tuna-camp-route-v4', 'not json');
    });
    await nextRun();
    const r3 = await run(20);
    check(
      '더 빠른 판은 새 기록이 되고 머리글이 알린다(깬 앞 기록이 남는다, 예전 축제 기록 열쇠는 보지 않는다)',
      r3.two.kicker === '새 기록이에요!' && !!r3.two.stored && r3.two.stored.time === r3.two.expo && r3.two.stored.prev === r1.two.expo && r3.two.expo < r1.two.expo && r3.two.best.includes(r3.two.total),
      JSON.stringify({ stored: r3.two.stored, kicker: r3.two.kicker, expo: r3.two.expo }),
    );

    // 손댄 최고 기록 값: 예외 없이 버리고, 1단계 시간만 틀리면 그 칸만 버린다
    const junk = await ev((key) => {
      const G = window.tunaDock.game.constructor;
      const tryOne = (raw) => {
        localStorage.setItem(key, raw);
        return G.loadBest();
      };
      return [
        tryOne('not json'),
        tryOne('[1,2]'),
        tryOne('{"time":"900"}'),
        tryOne('{"time":-5}'),
        tryOne('{"time":900,"fest":"x"}'),
        tryOne('{"time":900,"fest":1200}'),
        tryOne('{"time":900,"fest":300}'),
      ];
    }, BEST_KEY);
    check(
      '손댄 최고 기록 값은 버리고, 1단계 시간만 틀리면 그 칸만 버린다',
      junk.slice(0, 4).every((x) => x === null) && junk[4] && junk[4].time === 900 && junk[4].fest === null && junk[5] && junk[5].fest === null && junk[6] && junk[6].fest === 300,
      JSON.stringify(junk),
    );
    check('U3: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 4. 요리 마당도 주문 썰매도 없이 끝낸 판은 요리·미식가·주문 칸을 접는다 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled);
    await page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      g.ui.headless = true;
      T.start();
      g.tut = 4;
      const skip = new Set(['yard', 'cook', 'pot', 'server', 'recipe', 'orders', 'festival']);
      // 1단계 해금만(UNLOCKS 순서에서 축제 뒤는 2단계다)
      for (const p of g.pads) {
        if (p.def.id === 'festival') break;
        if (!skip.has(p.def.id)) g.unlock(p.def.id, false);
      }
      g.ui.headless = false;
      g.stats.time = 900;
      g.unlock('festival', true);
    });
    await page.waitForSelector('#finale:not([hidden])', { timeout: 60000 });
    const hidden = await page.evaluate(() => ['dishes', 'gourmets', 'orders'].map((k) => document.querySelector(`#finale [data-k="${k}"]`).parentElement.hidden));
    check('요리 마당·주문 썰매 없이 끝낸 판은 요리·미식가·주문 칸을 접는다', hidden.every(Boolean), JSON.stringify(hidden));
    check('U4: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ───── 5. 옛 규칙(자유 테크트리)으로 듬성듬성 산 저장: 축제는 열었는데 1단계에 빈 곳이 남은 판 ─────
  // 계획 화면은 지은 칸을 띠로 접고, 다음 차례는 안 산 칸이 남은 첫 마디, 그 뒤 숫자는 안 산 칸이 남은 마디만 센다.
  // 2단계는 아직 오지 않았지만 축제는 열었으니 '1단계 남은 설비를 지으면'이라고 하고, 그 판에서 이미 지은 2단계 설비는 띠로 보인다.
  // 시장 패드가 아직 없으면 '시장을 열어요' 알림 대신 남은 1단계부터라고 알린다
  {
    const STAGE1 = UNLOCKS.filter((u) => u.step <= LAST_STEP1).map((u) => u.id);
    const MISSING = ['skewerA', 'skewerB', 'sled3'];
    const owned1 = STAGE1.filter((id) => !MISSING.includes(id));
    const legacy = (extra) => ({ v: 3, money: 0, unlocked: [...owned1, ...extra], paid: {}, tut: 4, stats: { time: 900, festTime: 800 }, finale: true, finaleSeen: true, run: { id: 'b1c2d3e4f5a6b7c8d9e0f1a2', taint: false, sent: false, legacy: true }, player: [0.4, 0.1] });
    const stepOf = (id) => UNLOCKS.find((u) => u.id === id).step;
    const firstGap = Math.min(...MISSING.map(stepOf));
    // 지금 차례(빈 곳이 남은 첫 마디), 다음 차례(그 뒤 빈 곳이 남은 첫 마디, 축제 빼고), 그 뒤 마디들
    const gapSteps = [...new Set(MISSING.map(stepOf))].sort((a, b) => a - b);
    const nextStep = gapSteps.find((n) => n > firstGap && n < LAST_STEP1);
    const laterSteps = gapSteps.filter((n) => n > nextStep && n < LAST_STEP1);
    const drawnOwned = [...STEPS[firstGap - 1], ...STEPS[nextStep - 1], ...STEPS[LAST_STEP1 - 1]].filter((id) => !MISSING.includes(id));
    const doneOwned = owned1.filter((id) => PADS.some((u) => u.id === id)).length - drawnOwned.length;

    const a = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(legacy(['market']))} } } };`);
    await a.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    await a.page.evaluate(() => window.tunaDock.start());
    await a.page.waitForFunction(() => !document.getElementById('btn-plan').hidden);
    await a.page.click('#btn-plan');
    const r = await rows(a.page);
    check(
      'U5: 듬성듬성한 예전 저장의 계획 화면: 지금 차례는 빈 곳이 남은 첫 마디, 다음 차례는 그 뒤 빈 곳이 남은 마디, 숫자는 남은 마디만',
      r.stepNow === firstGap && r.now.join() === STEPS[firstGap - 1].join() && r.next.join() === STEPS[nextStep - 1].join() && r.final.join() === 'festival' &&
        r.later.length === (laterSteps.length ? 1 : 0) && (!laterSteps.length || r.later[0].includes(`그 뒤로 ${laterSteps.length}차례`)) && r.ground.join() === STEPS[firstGap - 1].filter((id) => MISSING.includes(id)).sort().join(),
      JSON.stringify({ r, firstGap, nextStep, laterSteps }),
    );
    check(
      'U5: 지은 칸은 칸으로 그리지 않은 것 전부가 띠로 접히고, 2단계는 축제를 연 판이라 "1단계 남은 설비를 지으면"과 그 판에서 지은 2단계 설비 띠',
      r.doneHead.join() === `지었어요 ${doneOwned},지었어요 1` && r.done === doneOwned + 1 && r.stages.join() === '1단계 · 참치 캠프,2단계 · 부두 시장 · 1단계 남은 설비를 지으면 이어져요,3단계 · 참치 왕국 · 박람회를 열면 이어져요' + LATER,
      JSON.stringify({ doneHead: r.doneHead, done: r.done, stages: r.stages, want: doneOwned }),
    );
    check('U5: 콘솔 에러 없음(지은 2단계 설비가 있는 판)', a.errors.length === 0, a.errors.slice(0, 3).join(' | '));
    await a.ctx.close();

    const b = await open('?nosave&nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(legacy([]))} } } };`);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 120000 });
    const w = await b.page.evaluate(() => {
      const T = window.tunaDock;
      const g = T.game;
      T.start();
      g.simulate(1);
      const t = document.getElementById('toast');
      const shown = [[t.querySelector('b') ? t.querySelector('b').textContent : '', t.querySelector('span') ? t.querySelector('span').textContent : ''], ...g.ui.toastQueue.map((x) => [x[0], x[1]])];
      return { wait: g.firsts.has('stage2wait'), stage2: g.firsts.has('stage2'), toast: shown.find((x) => x[0] === '2단계: 부두 시장') || null, market: g.pads.find((p) => p.def.id === 'market').visible };
    });
    check('U5: 시장 패드가 아직 없는 판은 "시장을 열어요" 대신 1단계에 남은 설비부터라고 한 번 알린다', w.wait && !w.stage2 && !w.market && !!w.toast && w.toast[1] === '1단계에 남은 설비를 다 지으면 시장 패드가 떠요', JSON.stringify(w));
    check('U5: 콘솔 에러 없음(2단계 설비가 없는 판)', b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
    await b.ctx.close();
  }

  // ───── 6. 계획 단추·계획 화면: 시계에 '시간' 이름표, 넓은 화면은 바닥의 '추천' 칸을 골라 둔 채 열고 설명 칸은 글만큼
  //       (오른쪽에 빈 상자가 크게 남지 않는다). 좁은 폰은 안내만 ─────
  {
    const { ctx, page, errors } = await open('?nosave&nofx&fixed');
    await page.waitForFunction(() => !document.getElementById('btn-start').disabled, null, { timeout: 240000 });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.evaluate(() => {
      const T = window.tunaDock;
      T.start();
      T.game.tut = 4;
      T.game.simulate(0.3);
    });
    await page.waitForFunction(() => !document.getElementById('btn-plan').hidden);
    const label = await page.evaluate(() => getComputedStyle(document.getElementById('run-clock'), '::before').content);
    await page.click('#btn-plan');
    await page.waitForTimeout(400);
    const wide = await page.evaluate(() => {
      const sel = document.querySelector('#plan-rows .plan-node.sel');
      const d = document.getElementById('plan-detail').getBoundingClientRect();
      const rows = document.getElementById('plan-rows').getBoundingClientRect();
      const q = (s) => document.querySelector(`#plan-detail ${s}`);
      return { sel: sel ? sel.dataset.id : null, rec: sel ? sel.classList.contains('rec') : false, body: !q('.pd-body').hidden, hint: !q('.pd-hint').hidden, name: q('.pd-name').textContent, dh: Math.round(d.height), rh: Math.round(rows.height) };
    });
    await page.click('#btn-plan-close');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('#btn-plan');
    await page.waitForTimeout(400);
    const narrow = await page.evaluate(() => ({ sel: !!document.querySelector('#plan-rows .plan-node.sel'), hint: !document.querySelector('#plan-detail .pd-hint').hidden, body: !document.querySelector('#plan-detail .pd-body').hidden }));
    await page.click('#btn-plan-close');
    check('X8: 계획 단추의 시계에 "시간" 이름표가 붙는다(시계 글은 숫자만 그대로)', label === '"시간"', label);
    check('X8: 넓은 화면의 계획 화면은 바닥의 "추천" 칸(로봇팔)을 골라 둔 채 열리고, 설명 칸은 글만큼(줄 묶음 높이로 늘어나지 않는다), 안내 한 줄은 그 밑에', wide.sel === 'armA' && wide.rec && wide.body && wide.hint && wide.name.length > 0 && wide.dh < wide.rh * 0.75, JSON.stringify(wide));
    check('X8: 좁은 폰의 계획 화면은 예전처럼 아무 칸도 고르지 않고 안내만', !narrow.sel && narrow.hint && !narrow.body, JSON.stringify(narrow));
    check('X8: 콘솔 에러 없음', errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
}
