// 구역 L3: 4.1.0의 진짜 저장(tests/fixtures/saves-410)을 연다. 여섯 단계이던 판의 4~6단계(파티·나라·페스티벌) 진행은
// 3단계 끝으로 접고 낸 돈을 다 한 번만 돌려준다(game.js foldLate410, 값은 config/oldlate.js OLD_STAGE456).
//   s3-end   3단계를 막 끝낸 판(접을 것이 없다: 지금 판 그대로)      s4-door  4단계 문만 산 판
//   s4-mid   4단계 도중(나눠 낸 돈, 금고 꼴 돈다발에 든 돈)          s5-start 5단계 도중(강화 줄, 옛 단계 돈다발에 놓인 돈, 손님 배가 와 있던 판)
//   s6-mid   마지막 끝 앞(왕의 파티 메뉴의 임금님이 와 있던 판)        s6-done  여섯 단계를 다 끝낸 판
// want: 돌려받을 돈(산 해금 + 나눠 낸 돈 + 강화 + 옛 단계 돈다발). 표로 센 값과 같아야 하고, 표를 고치면 이 숫자가 막는다
import { readFileSync } from 'node:fs';
import { STAGES, UNLOCKS } from '../../src/config.js';
import { OLD_STAGE456 } from '../../src/config/oldlate.js';

export const title = 'L3. 4.1.0 저장 옮기기(옛 4~6단계 접기)';

const FILES = {
  's3-end': { want: 0 },
  's4-door': { want: 650000 },
  's4-mid': { want: 4390000 },
  's5-start': { want: 30561250 },
  's6-mid': { want: 157081000 },
  's6-done': { want: 201074500 },
};
const read = (name) => JSON.parse(readFileSync(new URL(`../fixtures/saves-410/${name}.json`, import.meta.url), 'utf8'));

const sum = (c) => (Array.isArray(c) ? c.reduce((a, v) => a + v, 0) : c ? sum(c.pile) + (c.vault || 0) : 0);

// 표로 센 돌려받을 돈
function refundOf(d) {
  const O = OLD_STAGE456;
  let v = 0;
  for (const id of d.unlocked) v += O.costs[id] || 0;
  for (const [id, p] of Object.entries(d.paid || {})) if (O.costs[id] && !d.unlocked.includes(id)) v += p;
  for (const [id, costs] of Object.entries(O.tracks)) {
    const m = d.mastery[id];
    if (!m) continue;
    for (let k = 0; k < m.lv; k++) v += costs[Math.min(k, costs.length - 1)];
    v += m.paid;
  }
  const { party = {}, nation = {}, fest = {} } = d.mods || {};
  return v + sum(party.cash) + sum(party.M && party.M.cash) + sum(nation.cash) + sum(fest.cash);
}

// 1~3단계 설비의 돈다발에 놓여 있던 돈(접어도 사라지지 않는다)
function pilesOf(d) {
  let v = 0;
  for (const c of d.cash || []) v += sum(c);
  if (d.market) v += sum(d.market.cash) + sum(d.market.stageCash);
  if (d.harbor) v += sum(d.harbor.cash);
  if (d.kingdom && d.kingdom.bar) v += sum(d.kingdom.bar.cash);
  if (d.whale && typeof d.whale.pile === 'number') v += d.whale.pile;
  return v;
}

export default async function ({ open, check }) {
  const early = UNLOCKS.filter((u) => u.step < UNLOCKS.find((x) => x.id === 'seagate').step).map((u) => u.id);

  const look = async (save, play) => {
    const b = await open('?nofx&fixed', `window.claude = { hot: { data: { save: ${JSON.stringify(save)} } } };`);
    await b.page.waitForFunction(() => !document.getElementById('btn-start').disabled || !document.getElementById('fatal').hidden, null, { timeout: 240000 });
    const r = await b.page.evaluate((play) => {
      const T = window.tunaDock;
      const g = T.game;
      let piles = 0;
      for (const cp of g.cashPiles()) piles += cp.total + (cp.held || 0);
      const out = {
        fatal: !document.getElementById('fatal').hidden,
        unlocked: [...g.unlocked].sort(),
        money: g.money,
        piles,
        folded: g.folded && { refund: g.folded.refund },
        retired: g.retired,
        legacy: g.run.legacy,
        id: g.run.id,
        done: [1, 2, 3].map((n) => g.stageDone(n)),
        built3: g.stageBuilt(3),
        late: g.isLate() || Object.values(g.lateDone).some(Boolean),
        mods: Object.keys(g.mods),
        paid: g.pads.filter((p) => p.def.step >= g.padById.get('seagate').def.step && p.paid > 0).map((p) => p.def.id),
        lv: Object.fromEntries(g.mastery.pads.map((p) => [p.track.id, p.level])),
        carry: g.player.carry.runs(),
        times: [g.stats.festTime, g.stats.expoTime, g.stats.coroTime],
        oldTimes: ['time4', 'time5', 'time6'].filter((k) => k in g.stats),
        royal: g.kingdom && g.kingdom.royal ? { state: g.kingdom.royal.state, visits: g.kingdom.royal.visits } : null,
      };
      g.ui.headless = true;
      const toasts = [];
      const toast = g.ui.toast.bind(g.ui);
      g.ui.toast = (...a) => (toasts.push([a[0], a[1]]), toast(...a));
      T.start();
      delete g.ui.toast;
      out.toasts = toasts.filter((t) => /새로 바뀌었어요|정리된 시설/.test(t[0]));
      out.cards = [...document.querySelectorAll('.screen[id^="finale"]')].filter((el) => !el.hidden).map((el) => el.id);
      // 바로 다시 저장한 꼴(두 번째로 여는 저장)
      const d2 = JSON.parse(JSON.stringify(g.serialize()));
      out.d2 = d2;
      out.next = { step: g.stepNow(), ids: g.pads.filter((p) => p.visible && !p.done).map((p) => p.def.id), rec: g.recPad() && g.recPad().def.id };
      if (play) {
        // 한참 돌리고, 문을 사고 바다 친구 셋을 사귀어 끝까지 간다
        for (const el of document.querySelectorAll('.screen[id^="finale"]')) el.hidden = true;
        g.paused = false;
        g.simulate(40);
        g.unlock('seagate', true);
        g.simulate(2);
        g.mods.land.befriend(3);
        g.simulate(2);
        g.unlock('grandnight', true);
        g.simulate(6);
        out.end = { done: g.stageDone(4), built: g.allBuilt(), card: !document.getElementById('finale4').hidden, hooks: g.hookErrors || 0 };
      }
      return out;
    }, play);
    r.errors = b.errors.slice(0, 3);
    await b.ctx.close();
    return r;
  };

  for (const [name, { want }] of Object.entries(FILES)) {
    const d = read(name);
    const own = refundOf(d);
    const r = await look(d, true);
    const total = d.money + pilesOf(d) + want;
    const three = early.every((id) => r.unlocked.includes(id)) && r.unlocked.length === early.length;
    check(
      `L3 ${name}: 1~3단계는 다 지은 그대로고(시간도 그대로) 다음 마디는 출항이다`,
      !r.fatal && three && r.done.every(Boolean) && r.built3 && !r.late && r.mods.length === 0 && r.next.ids.join() === 'seagate' && r.next.rec === 'seagate'
        && [d.stats.festTime, d.stats.expoTime, d.stats.coroTime].every((t, i) => t === r.times[i]) && r.oldTimes.length === 0 && r.paid.length === 0,
      JSON.stringify({ n: [r.unlocked.length, early.length], done: r.done, late: r.late, next: r.next, times: r.times, old: r.oldTimes, paid: r.paid }),
    );
    check(
      `L3 ${name}: 옛 4~6단계에 낸 돈을 꼭 그만큼 돌려받는다($${want.toLocaleString('en-US')}), 1~3단계 돈다발의 돈도 그대로`,
      own === want && (want ? r.folded && r.folded.refund === want : r.folded === null) && r.retired === null && Math.abs(r.money + r.piles - total) < 1,
      JSON.stringify({ own, want, folded: r.folded, got: r.money + r.piles, total, money: r.money, piles: r.piles }),
    );
    // 접은 판에는 옛 4~6단계에서 보낸 시간이 들어 있어 기록에 남지 않는다. 3단계까지의 판은 그대로 이어 간다
    check(
      `L3 ${name}: ${want ? '접은 판은 예전 판(기록 제외)이고 알림이 한 번 뜬다' : '접을 것이 없으니 지금 판 그대로고 알림도 없다'}, 판 이름표는 그대로`,
      r.legacy === (want ? true : d.run.legacy) && r.id === d.run.id && r.toasts.length === (want ? 1 : 0) && (!want || (r.toasts[0][0] === '4단계부터 새로 바뀌었어요!' && r.toasts[0][1].includes(`$${want.toLocaleString('en-US')}`))) && r.cards.length === 0,
      JSON.stringify({ legacy: r.legacy, toasts: r.toasts, cards: r.cards }),
    );
    const lv = Object.entries(r.lv).every(([id, n]) => n === ((d.mastery[id] && d.mastery[id].lv) || 0));
    const held = r.carry.reduce((a, [, n]) => a + n, 0);
    check(`L3 ${name}: 1~3단계 강화 단계와 품의 물건 수가 그대로다`, lv && held === d.carry.length, JSON.stringify({ lv: r.lv, held, was: d.carry.length, carry: r.carry }));
    // 다시 저장해 열어도 또 돌려주지 않는다
    const again = await look(r.d2, false);
    const oldIds = [...r.d2.unlocked, ...Object.keys(r.d2.paid || {})].filter((id) => OLD_STAGE456.costs[id]);
    check(
      `L3 ${name}: 다시 저장하면 v5·규칙 8이고, 다시 열어도 돈이 그대로다(두 번 돌려주지 않는다)`,
      r.d2.v === 5 && r.d2.rules === 8 && oldIds.length === 0 && again.folded === null && again.toasts.length === 0 && Math.abs(again.money + again.piles - (r.d2.money + pilesOf(r.d2))) < 1 && again.legacy === r.legacy && again.next.ids.join() === 'seagate',
      JSON.stringify({ v: r.d2.v, rules: r.d2.rules, oldIds, folded: again.folded, got: again.money + again.piles, was: r.d2.money + pilesOf(r.d2) }),
    );
    check(`L3 ${name}: 접은 판으로 ${STAGES.length}단계 끝까지 갈 수 있고 콘솔 에러가 없다`, r.end.done && r.end.built && r.end.card && r.end.hooks === 0 && r.errors.length === 0 && again.errors.length === 0, JSON.stringify({ end: r.end, errors: [...r.errors, ...again.errors] }));
  }

  // ── 손댄 저장: 모양이 어긋난 칸이 있어도 깨지지 않고, 값보다 더 낸 돈은 값까지만 돌려준다 ──
  {
    const d = read('s5-start');
    const O = OLD_STAGE456;
    d.unlocked = [...d.unlocked, 'partygate', 'partygate', null, 7, '__proto__'];
    d.paid = { ...d.paid, banquet: 1e15, tasting: 'x', whalewinch: -5, whalecook: { a: 1 }, __proto__: null };
    d.mastery = { ...d.mastery, course: { lv: 1e9, paid: 1e15 }, whale: 'x' };
    d.mods = { ...d.mods, nation: 'x', fest: { cash: [1e99, -3, 'y', 1000] } };
    d.kingdom = { ...d.kingdom, royal: 5, bar: null };
    const r = await look(d, true);
    const base = refundOf(read('s5-start'));
    const C = O.tracks.course;
    // 강화는 게임 최고 단계까지만 센다
    const maxLv = r.d2 && Number.isFinite(r.folded && r.folded.refund);
    const known = base - sum(read('s5-start').mods.nation && read('s5-start').mods.nation.cash) + O.costs.banquet + 1000;
    check('L3 손댄 저장: 깨지지 않고 3단계 끝으로 접힌다, 돌려주는 돈은 표의 값까지만(같은 해금은 한 번)', !r.fatal && r.done.every(Boolean) && r.next.ids.join() === 'seagate' && maxLv && r.folded.refund >= known + C[0] && r.folded.refund <= known + C.at(-1) * 40 && r.money <= 1e12 && r.errors.length === 0 && r.end.done, JSON.stringify({ folded: r.folded, known, errors: r.errors, next: r.next }));
  }
}
