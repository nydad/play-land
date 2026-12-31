// 5.1.0 한 판 안에서 자란다 (docs/V5-GROWTH.md §1, §4, §7): 점수, 대장 레벨, 비법 고르기, 싹쓸이, 몰아치기, 전적, 덧대기.
// c.rules.v5인 판에서만 불린다. 난수를 뽑지 않는다: 비법 셋은 mix(씨앗, 판, 몇 번째 비법, 다시 뽑은 수)의 셈이다.
// 화면이 읽는 것은 s.grow 하나다. 저장하지 않는 시계는 c.grow에 둔다.
import { DT } from '../data/constants.js';
import { mix } from '../data/mix.js';
import { V5_GROW as G } from '../data/v5/grow.js';
import { SECRETS, SECRET_ORDER, FIRST_THREE, matesOf } from '../data/v5/secrets.js';
import { addMoney, bump, earnMoney } from './world.js';
import { charge } from './combat.js';
import { linkedTowers, refreshLinks, v5Wave } from './v5.js';

const ticks = seconds => Math.round(seconds / DT), five = n => Math.round(n / 5) * 5;
const TOP = G.hero.at.length + 1;

// ---- 판을 연다 ----
// first: 처음 하는 사람이면 첫 비법이 늘 같은 셋이다.
export function openGrow(c, { first = false } = {}) {
  c.grow = { score: 0, total: 0, first: !!first, drafts: 0, rerolled: 0, waiting: [], nextAt: 0, told: true, recent: [], burst: null, bigAt: -1e9, lastKill: -1e9, paid: [] };
  for (let i = 1; i <= c.data.WAVES[0].length; i++) for (const g of v5Wave(c, i).groups) c.grow.total += scoreOf(g.enemy, g.elite) * g.count;
  c.s.grow = { xp: 0, worn: [], held: [], slots: G.draft.slots, rerolls: G.draft.rerolls, queue: 0, draft: null, streak: { n: 0, left: 0, best: 0 }, sweep: { best: 0 }, kills: 0, bestTower: null, rush: null, climb: null };
}
export const savedGrow = c => {
  const { score, first, drafts, rerolled, paid, waiting } = c.grow, g = c.s.grow;
  return structuredClone({ score, first, drafts, rerolled, paid, waiting: waiting.map(w => w.why), level: c.s.hero.level, held: g.held, rerolls: g.rerolls, draft: g.draft, streakBest: g.streak.best, sweepBest: g.sweep.best, kills: g.kills });
};
// 초소를 다 되돌린 뒤에 부른다. 복원이 대장의 모습을 옛 레벨 표로 다시 세므로 여기서 다시 쓴다.
export function restoreGrow(c, row) {
  const { total } = c.grow, { score = 0, first = false, drafts = 0, rerolled = 0, paid = [], waiting = [], level = 1, held = [], rerolls = G.draft.rerolls, draft = null, streakBest = 0, sweepBest = 0, kills = 0 } = structuredClone(row ?? {});
  openGrow(c, { first });
  Object.assign(c.grow, { total, score, drafts, rerolled, paid, waiting: waiting.map(why => ({ why, at: c.tick })), nextAt: c.tick, told: !draft });
  const g = c.s.grow, h = c.s.hero;
  Object.assign(g, { held, rerolls, draft, kills }); g.streak.best = streakBest; g.sweep.best = sweepBest; g.queue = waiting.length;
  h.level = level; h.stage = stageAt(level); g.xp = share(c);
  for (const t of c.s.towers) best(c, t);
}

// ---- 레벨 ----
const stageAt = level => G.hero.stages.reduce((n, at) => n + (level >= at ? 1 : 0), 0);
export const scoreOf = (type, crown = false) => (G.score[type] ?? 0) * (crown ? G.crown : 1);
export const growDamage = c => G.hero.dmg * G.hero.power ** (Math.min(c.s.hero.level, G.hero.cap) - 1);
const needAt = (c, level) => level <= 1 ? 0 : c.grow.total * G.hero.at[level - 2];
// 다음 레벨까지 0..1. 다 자라면 1에 머문다.
function share(c) {
  const { level } = c.s.hero;
  if (level >= TOP) return 1;
  const from = needAt(c, level), to = needAt(c, level + 1);
  return to > from ? Math.max(0, Math.min(1, (c.grow.score - from) / (to - from))) : 0;
}
function levelUps(c) {
  const h = c.s.hero;
  while (h.level < TOP && c.grow.total && c.grow.score >= needAt(c, h.level + 1) - 1e-9) {
    h.level++;
    const stage = stageAt(h.level), evolved = stage > h.stage;
    h.stage = stage;
    c.emit('heroLevel', { level: h.level, stage, evolved, x: h.x, z: h.z });
    addDraft(c, 'level');
  }
  c.s.grow.xp = share(c);
}

// ---- 한 마리가 쓰러졌다 (economy.js deaths) ----
// by: m.lastBy. 초소가 잡았으면 t가 그 초소다.
export function growKill(c, e, by, t = null) {
  const g = c.s.grow, v = c.grow, m = c.mob.get(e);
  g.kills++; v.lastKill = c.tick;
  if (!e.boss && !m.called) { v.score += scoreOf(e.type, e.elite); levelUps(c); }
  if (t) { best(c, t); notch(c, t); }
  // 이어 잡기.
  const n = ++g.streak.n, step = G.streak.at.indexOf(n) + 1;
  g.streak.best = Math.max(g.streak.best, n);
  if (step) {
    const fresh = !v.paid.includes(step), acorns = fresh ? G.streak.acorns : 0;
    if (fresh) { v.paid.push(step); earnMoney(c, acorns); charge(c, G.streak.log); }
    c.emit('streak', { n, step, acorns });
  }
  const last = v.recent.at(-1);
  if (last?.tick === c.tick) { last.n++; last.x += e.x; last.z += e.z; } else v.recent.push({ tick: c.tick, n: 1, x: e.x, z: e.z });
}
function best(c, t) {
  const g = c.s.grow;
  if (t.kills > (g.bestTower?.kills ?? 0)) g.bestTower = { id: t.id, kills: t.kills };
}
function notch(c, t) {
  while (t.notch < G.notch.length && t.kills >= G.notch[t.notch]) { t.notch++; c.emit('notch', { towerId: t.id, step: t.notch, kills: t.kills }); }
}
// 싹쓸이: window초 안에 쓰러진 수가 가장 많을 때를 잡아 두었다가, 잠깐 잠잠해지면 한 번에 말한다.
function sweepTick(c) {
  const v = c.grow, g = c.s.grow, R = G.sweep;
  while (v.recent.length && c.tick - v.recent[0].tick >= ticks(R.window)) v.recent.shift();
  const sum = v.recent.reduce((o, r) => ({ n: o.n + r.n, x: o.x + r.x, z: o.z + r.z }), { n: 0, x: 0, z: 0 });
  if (sum.n >= R.at[0] && sum.n > (v.burst?.n ?? 0)) v.burst = { ...sum, from: v.burst?.from ?? c.tick };
  if (!v.burst || (c.tick - v.lastKill < ticks(R.quiet) && c.tick - v.burst.from < ticks(R.window))) return;
  const { n, x, z } = v.burst;
  let tier = R.at.filter(at => n >= at).length;
  if (tier > 1) { if (c.tick - v.bigAt < ticks(R.gap)) tier = 1; else v.bigAt = c.tick; }
  v.burst = null; v.recent.length = 0;
  g.sweep.best = Math.max(g.sweep.best, n);
  c.emit('sweep', { tier, count: n, x: x / n, z: z / n });
}
function streakTick(c) {
  const k = c.s.grow.streak, R = G.streak;
  if (!k.n) return;
  k.left = Math.max(0, (c.s.enemies.length < R.thin ? R.thinTime : R.time) - (c.tick - c.grow.lastKill) * DT);
  if (k.left > 0) return;
  if (k.n >= R.tell) c.emit('streakEnd', { n: k.n });
  k.n = 0;
}

// ---- 한 틱 (v5.js v5Tick) ----
export function growTick(c) {
  sweepTick(c); streakTick(c);
  const s = c.s, g = s.grow, v = c.grow;
  if (s.phase === 'chapterClear') { shelve(c); return; }
  if (g.draft) { if (!v.told) { v.told = true; c.emit('draftOffer', { n: g.draft.n, why: g.draft.why }); } return; }
  // 위험 카드가 먼저다. 위험이 준 비법은 바로, 나머지는 앞 화면과 틈을 둔다. 들판이 비었으면 안 기다린다.
  const next = v.waiting[0];
  if (!next || s.risk || c.tick < next.at) return;
  if (next.why === 'risk' || c.tick >= v.nextAt || (!s.enemies.length && !s.wave.running.length)) offer(c, v.waiting.shift().why);
}
// 판이 끝나면 못 고른 비법은 줄로 돌아간다.
export function shelve(c) {
  const g = c.s.grow, v = c.grow;
  if (!g.draft) return;
  v.waiting.unshift({ why: g.draft.why, at: 0 }); v.drafts--; v.rerolled = 0;
  g.draft = null; g.queue = v.waiting.length;
}

// ---- 비법 ----
// 든 겹: 0, 1, 2.
export const secret = (c, id) => c.s.grow.held.find(h => h.id === id)?.rank ?? 0;
export function addDraft(c, why) {
  const v = c.grow;
  if (why === 'risk') v.waiting.unshift({ why, at: c.tick }); else v.waiting.push({ why, at: c.tick + ticks(G.draft.wait) });
  c.s.grow.queue = v.waiting.length;
}
// 아직 없는 것들. [] 이면 바로 쓴다. 초소가 하나도 없으면 줄은 둘을 지어야 생긴다.
function lacks(c, id) {
  const out = [], { towers } = c.s;
  for (const need of SECRETS[id].needs ?? []) {
    if (Array.isArray(need)) { if (!towers.some(t => need.includes(t.type))) out.push(need[0]); }
    else if (need === 'line') { if (!towers.some(t => linkedTowers(c, t.plotId).length)) out.push(...(towers.length ? ['line'] : ['line', 'line'])); }
    else if (!towers.some(t => !linkedTowers(c, t.plotId).length)) out.push(need);
  }
  return out;
}
// 어울리는 것: 이미 든 비법의 id, 없으면 줄로 이어진 초소의 종류, 둘 다 없으면 null.
function mateOf(c, id) {
  const held = matesOf(id).find(o => secret(c, o));
  return held ?? SECRETS[id].fits.find(f => c.s.towers.some(t => t.type === f && linkedTowers(c, t.plotId).length)) ?? null;
}
// 셋을 뽑는다: 지금 쓸 수 있는 것, 어울리는 것, 아무거나 (초소 하나만 더 지으면 되는 것까지). skip은 방금 본 장들: 다른 것이 있으면 피한다.
function hand(c, n, again, skip = []) {
  const g = c.s.grow, full = g.held.length >= g.slots, out = [];
  if (n === 1 && !again && c.grow.first) out.push(...FIRST_THREE.map(id => row(c, id)));
  const pool = SECRET_ORDER.map(id => row(c, id)).filter(o => o.rank <= 2 && (!full || o.rank === 2) && lacks(c, o.id).length <= 1);
  const usable = o => !o.lack, seats = [
    [o => usable(o) && o.rank === 1, usable],
    [o => usable(o) && o.rank === 1 && o.mate && secret(c, o.mate), o => usable(o) && o.rank === 1 && o.mate, o => usable(o) && o.rank === 1, usable],
    [() => true],
  ];
  while (out.length < G.draft.cards) {
    const left = pool.filter(o => !out.some(p => p.id === o.id)), clean = left.filter(o => !skip.includes(o.id)), seat = seats[out.length];
    // 못 쓰는 장은 셋째 자리에서 하나만. 앞 자리를 채울 것이 없으면 선물이 대신한다.
    const list = [clean, left].flatMap(from => seat.map(ok => from.filter(ok))).find(rows => rows.length);
    if (!list) break;
    out.push(list[Math.floor(mix(c.v5.seed, c.s.stage5 * 256 + n, again * 8 + out.length + 0x5ec0) * list.length)]);
  }
  for (const gift of ['acorns', 'barn', 'log']) if (out.length < G.draft.cards) out.push({ gift });
  return out;
}
const row = (c, id) => ({ id, rank: secret(c, id) + 1, mate: mateOf(c, id), lack: lacks(c, id)[0] ?? null });
function offer(c, why) {
  const g = c.s.grow, v = c.grow, n = ++v.drafts;
  v.rerolled = 0; g.queue = v.waiting.length;
  g.draft = { n, why, options: hand(c, n, 0) };
  c.emit('draftOffer', { n, why });
}
export function draft(c, cmd) {
  const g = c.s.grow, d = g.draft, o = Number.isInteger(cmd.pick) ? d?.options[cmd.pick] : null;
  if (!o) return 'badArg';
  g.draft = null; c.grow.nextAt = c.tick + ticks(G.draft.gap);
  if (o.gift) { gift(c, o.gift); c.emit('draftTaken', { id: null, rank: 0, gift: o.gift }); return; }
  const held = g.held.find(h => h.id === o.id);
  if (held) held.rank = o.rank; else g.held.push({ id: o.id, rank: o.rank });
  c.revision++;
  c.emit('draftTaken', { id: o.id, rank: o.rank });
}
function gift(c, what) {
  const { barn, hero } = c.s;
  if (what === 'acorns') earnMoney(c, G.gifts.acorns);
  else if (what === 'barn') barn.hp = Math.min(barn.maxHp, barn.hp + G.gifts.barn);
  else if (hero.casting) c.cast.crateCharge = 1;
  else charge(c, G.gifts.log);
}
export function reroll(c) {
  const g = c.s.grow, d = g.draft;
  if (!d || !(g.rerolls > 0)) return 'badArg';
  g.rerolls--;
  g.draft = { n: d.n, why: d.why, options: hand(c, d.n, ++c.grow.rerolled, d.options.map(o => o.id)) };
  c.emit('draftOffer', { n: d.n, why: d.why, again: true });
}

// ---- 덧대기 (§1.5) ----
// 다음 단의 값. 완성형이 아니거나 다 댔으면 null. braceBase: 완성형이 될 때까지 든 도토리.
export function priceBrace(t) {
  if (t.level !== 3) { t.brace = 0; t.braceBase = t.braceCost = null; return; }
  t.braceBase ??= t.invested;
  t.braceCost = t.brace < G.brace.cost.length ? five(t.braceBase * G.brace.cost[t.brace]) : null;
}
export const braceBlock = (c, t) => t.braceCost === null ? 'max' : c.s.money < t.braceCost ? 'money' : null;
export function brace(c, cmd) {
  const p = c.plotById.get(cmd.plotId), t = p && c.towerById.get(p.towerId);
  if (!t || t.level !== 3) return 'badArg';
  if (c.s.hero.padPlotId !== p.id) return 'notOnPad';
  const reason = braceBlock(c, t);
  if (reason) return reason;
  addMoney(c.s, -t.braceCost); bump(t, 'invested', t.braceCost);
  t.brace++; t.back = null;
  c.emit('braced', { towerId: t.id, step: t.brace });
  refreshLinks(c);
}
