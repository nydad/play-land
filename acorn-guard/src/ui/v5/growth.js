// 5.2.0 판이 끝나도 남는 것 (docs/V5-GROWTH.md §2, §7.5): 솔방울, 공방에서 만든 것, 입은 것, 달의 단, 더 버티기의 기록. 칸 하나(KEY)만 쓴다.
// 옛 칸 acorn-guard-v5-v1(progress.js)은 읽기만 한다: 이미 딴 메달과 달과 깬 판을 한 번 쳐 준다. 저장이 막히면 그 자리에서만 논다. DOM이 없다.
// 남은 솔방울은 안 적는다: 번 것(earned)에서 만든 것의 값을 뺀 것이다. 그래서 어긋날 수 없다.
import { SHELVES, SHOP_ITEMS, WEARS, WEAR_MAX, CONES, kitOf, conesOf, barnStep } from '../../data/v5/shop.js';
import { V5_MOONS } from '../../data/v5/vary.js';

export const GROW_KEY = 'acorn-guard-v5-grow-v1', OLD_KEY = 'acorn-guard-v5-v1';
const STAGES = 5, EVERY = Array.from({ length: STAGES }, (_, i) => i + 1), MOONS = V5_MOONS.length, LAST = 7, RUNS = 8;
const whole = (v, max = 1e7) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
const ids = Object.keys(SHOP_ITEMS), sum = made => made.reduce((n, id) => n + SHOP_ITEMS[id].cost, 0);
const each = (from, max, least = 1) => { const out = {}; for (let n = 1; n <= STAGES; n++) { const v = whole(from?.[n], max); if (v >= least) out[n] = v; } return out; };
export function cleanGrowth(raw) {
  const made = ids.filter(id => Array.isArray(raw?.made) && raw.made.includes(id));
  return { v: 1, paid: raw?.paid === true, earned: whole(raw?.earned), made, worn: WEARS.filter(id => made.includes(id) && Array.isArray(raw?.worn) && raw.worn.includes(id)).slice(0, WEAR_MAX),
    moon: each(raw?.moon, MOONS), climb: each(raw?.climb, 9999, LAST + 1), total: { runs: whole(raw?.total?.runs), kills: whole(raw?.total?.kills, 1e12), sweep: whole(raw?.total?.sweep) },
    runs: (Array.isArray(raw?.runs) ? raw.runs : []).filter(r => typeof r?.run === 'string' && r.run).slice(0, RUNS).map(r => ({ run: r.run.slice(0, 40), waves: whole(r.waves, 9999), won: r.won === true, kills: whole(r.kills, 1e12) })),
    old: Number.isFinite(raw?.old) ? whole(raw.old) : null, firstDone: raw?.firstDone === true };
}
// 5.1.0까지 딴 것의 값: 메달 셋씩, 깬 판마다 10 + 판 번호, 달 다섯씩.
export function oldCones(raw) {
  let n = 0;
  for (let k = 1; k <= STAGES; k++) { const r = raw?.stages?.[k]; if (r?.clear === true) n += CONES.oldStage + k + CONES.medal * (1 + (r.barn === true) + (r.special === true)); if (raw?.night?.[k] === true) n += CONES.moon; }
  return n;
}
export function makeGrowth({ disabled = false, storage = () => globalThis.localStorage, onFail } = {}) {
  let book = cleanGrowth(null);
  const load = key => { if (disabled) return null; try { const raw = storage().getItem(key); return raw === null || raw === undefined ? null : JSON.parse(raw); } catch { return null; } };
  // 쓰기가 막힌 동안에는 칸의 것이 옛 것이다: 다시 써질 때까지 손에 든 책을 믿는다.
  let stale = false;
  const read = () => { if (stale) return; const raw = load(GROW_KEY); if (raw && typeof raw === 'object') book = cleanGrowth(raw); };
  const write = () => { if (disabled) return false; try { storage().setItem(GROW_KEY, JSON.stringify(book)); stale = false; return true; } catch { stale = true; onFail?.(); return false; } };
  // 켤 때마다: 옛 칸에 아직 안 쳐 준 것이 있으면 쳐 준다. 처음에는 그동안 딴 것 모두, 그 뒤로는 옛 판(5.1.0)으로 돌아가 딴 것만큼이다 (old: 옛 칸에서 이미 쳐 준 값).
  // 밤을 지킨 판은 늘 첫 달이 켜져 있다. 옛 칸은 안 건드린다. 받은 값을 돌려준다.
  function settle() {
    read();
    if (disabled) return 0;
    const old = load(OLD_KEY), worth = oldCones(old), got = !book.paid ? worth : Math.max(0, worth - (book.old ?? worth));
    let lit = false;
    for (let n = 1; n <= STAGES; n++) if (old?.night?.[n] === true && !book.moon[n]) { book.moon[n] = 1; lit = true; }
    if (book.paid && !got && !lit && book.old !== null) return 0;
    book.earned += got; book.paid = true; book.old = Math.max(worth, book.old ?? 0); write();
    return got;
  }
  const welcome = settle();
  const shelfOf = id => SHELVES.find(s => s.items.some(i => i.id === id)), left = () => Math.max(0, book.earned - sum(book.made));
  // 왜 못 만드나: null이면 만들 수 있다. 'badArg' 'made' 이미 만들었다, 'order' 앞의 것이 먼저다, 'cones' 솔방울이 모자라다.
  function block(id) {
    if (!SHOP_ITEMS[id]) return 'badArg';
    if (book.made.includes(id)) return 'made';
    const { items } = shelfOf(id);
    if (items.find(i => !book.made.includes(i.id)).id !== id) return 'order';
    return left() < SHOP_ITEMS[id].cost ? 'cones' : null;
  }
  return {
    reload: read, welcome,
    get cones() { return left(); }, get earned() { return book.earned; }, get made() { return [...book.made]; }, get worn() { return [...book.worn]; },
    get total() { return { ...book.total }; }, get firstDone() { return book.firstDone; }, get barn() { return barnStep(book.made.length); },
    has: id => book.made.includes(id), block,
    // createSim({ kit }).
    kit: () => kitOf(book.made, book.worn),
    // 공방 화면이 그리는 것. state: 'made' | 'next'(값이 보이는 다음 하나) | 'later'. short: 모자란 솔방울.
    shelves: () => SHELVES.map(s => { const next = s.items.find(i => !book.made.includes(i.id))?.id; return { id: s.id, name: s.name, items: s.items.map(i => ({ ...i, state: book.made.includes(i.id) ? 'made' : i.id === next ? 'next' : 'later', worn: book.worn.includes(i.id), wearable: WEARS.includes(i.id), ok: block(i.id) === null, short: Math.max(0, i.cost - left()) })) }; }),
    get canBuy() { return ids.some(id => block(id) === null); },
    // 만들면 { ok:true, off }, 아니면 { ok:false, reason }.
    buy(id) {
      read();
      const reason = block(id);
      if (reason) return { ok: false, reason };
      book.made = ids.filter(k => k === id || book.made.includes(k));
      // 새 옷은 바로 입는다. 둘이 찼으면 앞의 것이 자리를 내준다 (off: 벗은 것).
      const off = WEARS.includes(id) ? this.yields : null;
      if (WEARS.includes(id)) book.worn = [...book.worn.filter(k => k !== off), id];
      write(); return { ok: true, off };
    },
    // 자리가 찼을 때 새 옷에게 자리를 내줄 것: 선반의 앞의 것. 자리가 있으면 null.
    get yields() { return book.worn.length < WEAR_MAX ? null : WEARS.find(id => book.worn.includes(id)); },
    // on을 안 주면 뒤집는다. 둘이 찼으면 'full'. 갈아입기는 공짜다.
    wear(id, on = !book.worn.includes(id)) {
      read();
      if (!WEARS.includes(id) || !book.made.includes(id)) return { ok: false, reason: 'badArg' };
      if (on === book.worn.includes(id)) return { ok: true };
      if (on && book.worn.length >= WEAR_MAX) return { ok: false, reason: 'full' };
      book.worn = on ? [...book.worn, id] : book.worn.filter(k => k !== id);
      write(); return { ok: true };
    },
    // 달의 단: 0~5. 앞 달을 따야 다음이 열린다. (밤 자체는 그 판을 깨야 열린다: progress.js.)
    moon: n => book.moon[n] ?? 0,
    moonOpen: (n, step) => step >= 1 && step <= Math.min(MOONS, (book.moon[n] ?? 0) + 1),
    get moons() { return Object.values(book.moon).reduce((a, b) => a + b, 0); },
    // 더 버티기의 기록: 다 막은 웨이브 (8부터), 없으면 0.
    climb: n => book.climb[n] ?? 0,
    // 이 판에서 이미 쳐 준 웨이브.
    paidWaves: run => book.runs.find(r => r.run === run)?.waves ?? 0,
    // 한 판이 끝나거나 그만둘 때, 그리고 더 버티기가 끝날 때 부른다. 같은 판(run)을 여러 번 불러도, 다른 창의 판과 번갈아 불러도 앞에서 준 만큼은 다시 안 준다 (요즘 판 여덟을 기억한다).
    //   run 판 열쇠 (newRunKey), stage, waves 다 막은 웨이브 (버티기까지 이어서 센다: 23), won 이번 판을 깼나, moon 밤이면 그 단(0~5), medals 이번에 새로 딴 메달 수,
    //   resumed 이어서 깬 판(달을 안 딴다), kills·sweep 그 판의 수, practice 연습판(아무것도 안 남긴다).
    // 돌려주는 것: { cones 이번에 준 것, moon 새 달인가, record 새 기록인가, best 그 판의 기록, left 남은 솔방울 }.
    finish({ run, stage, waves = 0, won = false, moon = 0, medals = 0, resumed = false, kills = 0, sweep = 0, practice = false } = {}) {
      if (practice || !run || !EVERY.includes(stage)) return { cones: 0, moon: false, record: false, best: book.climb[stage] ?? 0, left: left() };
      read();
      const same = book.runs.find(r => r.run === run), had = same ?? { waves: 0, won: false, kills: 0 }, reached = Math.max(had.waves, whole(waves, 9999)), step = moon === true ? 1 : whole(moon, MOONS);
      const fresh = won && step > 0 && !resumed && step === (book.moon[stage] ?? 0) + 1, record = reached > Math.max(LAST, book.climb[stage] ?? 0);
      const cones = conesOf({ stage, waves: Math.min(LAST, reached) - Math.min(LAST, had.waves), won: won && !had.won, night: step, medals: whole(medals, 3), moons: fresh ? 1 : 0, climb: Math.max(0, reached - LAST) - Math.max(0, had.waves - LAST) });
      if (fresh) book.moon[stage] = step;
      if (record) book.climb[stage] = reached;
      book.earned = whole(book.earned + cones); book.firstDone = true;
      book.total = { runs: book.total.runs + (same ? 0 : 1), kills: book.total.kills + Math.max(0, whole(kills) - had.kills), sweep: Math.max(book.total.sweep, whole(sweep)) };
      book.runs = [{ run, waves: reached, won: won || had.won, kills: Math.max(whole(kills), had.kills) }, ...book.runs.filter(r => r !== same)].slice(0, RUNS);
      // 이 판이 옛 칸에 막 적은 메달과 달은 여기서 셈이 끝났다.
      if (!disabled) book.old = Math.max(book.old ?? 0, oldCones(load(OLD_KEY)));
      write();
      return { cones, moon: fresh, record, best: book.climb[stage] ?? 0, left: left() };
    },
  };
}
// 판을 새로 시작할 때 만들고 이어하기 칸(progress.js keepRun)에 같이 넣는다: 이어서 하는 판은 같은 열쇠다.
export const newRunKey = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// 다음 목표 하나 (§7.6): 살 수 있는 것 → 10 안쪽으로 모자란 것 → 못 딴 메달 → 다음 달 → 기록 +1.
// medals: 그 판의 메달 셋 [깼다, 곳간, 제 것] 또는 null.  → { kind:'buy'|'near', id, name, short } | { kind:'medal', which } | { kind:'moon', step } | { kind:'climb', wave }
export function nextGoal(growth, stage, medals) {
  const next = growth.shelves().flatMap(s => s.items.filter(i => i.state === 'next')).sort((a, b) => a.cost - b.cost), can = next.find(i => i.ok), near = next.find(i => i.short <= 10);
  if (can ?? near) { const i = can ?? near; return { kind: can ? 'buy' : 'near', id: i.id, name: i.name, short: i.short }; }
  const which = [0, 1, 2].find(i => !medals?.[i]);
  if (which !== undefined) return { kind: 'medal', which };
  if (growth.moon(stage) < MOONS) return { kind: 'moon', step: growth.moon(stage) + 1 };
  return { kind: 'climb', wave: Math.max(LAST, growth.climb(stage)) + 1 };
}
