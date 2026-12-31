// 5.1.0 한 판 안에서 자란다 (docs/V5-GROWTH.md §1, §4, §7): 점수, 대장 레벨, 비법 고르기, 싹쓸이, 몰아치기, 전적, 덧대기.
// c.rules.v5인 판에서만 불린다. 난수를 뽑지 않는다: 비법 셋은 mix(씨앗, 판, 몇 번째 비법, 다시 뽑은 수)의 셈이다.
// 화면이 읽는 것은 s.grow 하나다. 저장하지 않는 시계는 c.grow에 둔다.
import { DT, HONEY } from '../data/constants.js';
import { mix } from '../data/mix.js';
import { ENEMIES, flies } from '../data/enemies.js';
import { V5_GROW as G } from '../data/v5/grow.js';
import { SECRETS, SECRET_ORDER, FIRST_THREE, matesOf } from '../data/v5/secrets.js';
import { addMoney, bump, dist2, earnMoney, newId, position } from './world.js';
import { towerMemory } from './towers.js';
import { charge, hit, markFor, payload, stopFor, stunFor } from './combat.js';
import { isSmall } from '../data/v5/horde.js';
import { linkedTowers, refreshLinks, roadSpot, v5Wave } from './v5.js';
import { v5Road } from './v5-set.js';
import { openBoss } from './v5-bosses.js';
import { restoreClimb } from './v5-climb.js';
import { CLIMB } from '../data/v5/climb.js';

const ticks = seconds => Math.round(seconds / DT), five = n => Math.round(n / 5) * 5;
const TOP = G.hero.at.length + 1;

// ---- 판을 연다 ----
// first: 처음 하는 사람이면 첫 비법이 늘 같은 셋이다.
export function openGrow(c, { first = false } = {}) {
  c.grow = { score: 0, total: 0, first: !!first, drafts: 0, rerolled: 0, waiting: [], nextAt: 0, told: true, recent: [], burst: null, rush: [], booms: [], boomed: [], said: {}, fuel: [], fuelAt: -1e9, haste: 0, step: null, bigAt: -1e9, lastKill: -1e9, paid: [] };
  for (let i = 1; i <= c.data.WAVES[0].length; i++) for (const g of v5Wave(c, i).groups) c.grow.total += scoreOf(g.enemy, g.elite) * g.count;
  c.s.grow = { xp: 0, worn: [...c.v5.kit.worn], held: [], slots: G.draft.slots, rerolls: G.draft.rerolls + (c.v5.kit.worn.includes('pin') ? 1 : 0), queue: 0, draft: null, streak: { n: 0, left: 0, best: 0 }, sweep: { best: 0 }, kills: 0, bestTower: null, rush: null, spots: [], climb: null };
}
export const savedGrow = c => {
  const { score, first, drafts, rerolled, paid, waiting } = c.grow, g = c.s.grow;
  return structuredClone({ score, first, drafts, rerolled, paid, waiting: waiting.map(w => w.why), level: c.s.hero.level, held: g.held, rerolls: g.rerolls, draft: g.draft, streakBest: g.streak.best, sweepBest: g.sweep.best, kills: g.kills, kit: c.v5.kit, climb: g.climb });
};
// 초소를 다 되돌린 뒤에 부른다. 복원이 대장의 모습을 옛 레벨 표로 다시 세므로 여기서 다시 쓴다.
export function restoreGrow(c, row) {
  const { total } = c.grow, { score = 0, first = false, drafts = 0, rerolled = 0, paid = [], waiting = [], level = 1, held = [], rerolls = G.draft.rerolls, draft = null, streakBest = 0, sweepBest = 0, kills = 0, climb = null } = structuredClone(row ?? {});
  openGrow(c, { first });
  Object.assign(c.grow, { total, score, drafts, rerolled, paid, waiting: waiting.map(why => ({ why, at: why === 'risk' ? null : c.tick })), nextAt: c.tick, told: !draft });
  const g = c.s.grow, h = c.s.hero;
  Object.assign(g, { held, rerolls, draft, kills }); g.streak.best = streakBest; g.sweep.best = sweepBest; g.queue = waiting.length;
  restoreClimb(c, climb);
  h.level = level; h.stage = stageAt(level); g.xp = share(c);
  for (const t of c.s.towers) best(c, t);
}

// ---- 레벨 ----
const stageAt = level => G.hero.stages.reduce((n, at) => n + (level >= at ? 1 : 0), 0);
export const scoreOf = (type, crown = false) => (G.score[type] ?? 0) * (crown ? G.crown : 1);
export const growDamage = c => G.hero.dmg * G.hero.power ** (Math.min(c.s.hero.level, G.hero.cap) - 1);
// 5.2.0 더 버티기에서는 끝없이 오른다: 10레벨부터 판 점수 합의 (1.1 + .16k(1 + .05k)).
const top = c => c.s.grow.climb ? Infinity : TOP;
const needAt = (c, level) => {
  if (level <= TOP) return level <= 1 ? 0 : c.grow.total * G.hero.at[level - 2];
  const [base, step, bend] = CLIMB.need, k = level - TOP - 1;
  return c.grow.total * (base + step * k * (1 + bend * k));
};
// 다음 레벨까지 0..1. 다 자라면 1에 머문다.
function share(c) {
  const { level } = c.s.hero;
  if (level >= top(c)) return 1;
  const from = needAt(c, level), to = needAt(c, level + 1);
  return to > from ? Math.max(0, Math.min(1, (c.grow.score - from) / (to - from))) : 0;
}
function levelUps(c) {
  const h = c.s.hero;
  while (h.level < top(c) && c.grow.total && c.grow.score >= needAt(c, h.level + 1) - 1e-9) {
    h.level++;
    const stage = stageAt(h.level), evolved = stage > h.stage;
    h.stage = stage;
    c.emit('heroLevel', { level: h.level, stage, evolved, x: h.x, z: h.z });
    stomp(c); addDraft(c, 'level');
  }
  c.s.grow.xp = share(c);
}
// 오르는 순간 발을 구른다: 곁의 작은 놈이 온 길로 밀려나고 잠깐 멈춘다.
function stomp(c) {
  const h = c.s.hero, { r, push, stun } = G.hero.stomp;
  for (const e of c.grid.near(h.x, h.z, r, [])) {
    if (e.hp <= 0 || !isSmall(e)) continue;
    const m = c.mob.get(e), time = stopFor(c, e, m, stun);
    if (time > 0) stunFor(c, e, m, time);
    if (e.flying || !(e.d > 0)) continue;
    const { x, z } = e, dist = Math.min(e.d, push);
    e.d -= dist; position(e, m.route, m); c.grid.moved(e, x, z);
    c.events.push({ type: 'knock', id: e.id, dist });
  }
}

// 통나무로 잡은 것 (그 불길과 떨어질 때의 터짐까지). 통나무가 통나무를 부르지 않는다.
const LOGGED = new Set(['log', 'ult', 'fire']);
// ---- 한 마리가 쓰러졌다 (economy.js deaths) ----
// by: m.lastBy. 초소가 잡았으면 t가 그 초소다.
export function growKill(c, e, by, t = null) {
  const g = c.s.grow, v = c.grow, m = c.mob.get(e);
  g.kills++; v.lastKill = c.tick;
  if (!e.boss && !m.called) {
    const score = scoreOf(e.type, e.elite);
    // 통나무는 그 판 점수 합의 share면 한 번 찬다. 던져서 구르는 동안은 안 찬다.
    if (!LOGGED.has(by) && !c.s.logs.length && v.total) charge(c, score / (G.log.share * v.total));
    v.score += score; levelUps(c);
  }
  if (t) { best(c, t); notch(c, t); }
  secretKill(c, e, m, by);
  if (e.boss) { burst(c, e); if (g.climb && !m.called) addDraft(c, 'boss'); }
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

// ---- 몰려온다 (§1.1) ----
// 부른 웨이브의 떼 (v5.js v5WaveStart). warn초 앞에 알리고, 쏟아지는 동안 s.grow.rush에 남는다.
export function growRush(c, index) {
  for (const w of c.grow.waiting) w.at ??= c.tick + ticks(G.draft.risk);
  // 5.2.0: 더 버티기에서는 한 웨이브에 둘일 수 있다. s.grow.rush는 앞의 것 하나다.
  c.s.grow.rush = null;
  c.grow.rush = v5Wave(c, index)?.groups.filter(o => o.rush).map(g => ({ path: v5Road(c, g.path), enemy: g.enemy, count: g.count, at: g.delay, from: c.tick, told: 0 })).sort((a, b) => a.at - b.at) ?? [];
}
function rushTick(c) {
  const r = c.grow.rush[0], left = r && r.at - (c.tick - r.from) * DT;
  if (!r || left > G.rush.warn + 1e-9) return;
  const { path, enemy, count } = r, now = Math.max(0, left);
  if (left < -G.rush.time) { c.s.grow.rush = null; c.grow.rush.shift(); return; }
  if (!r.told) { r.told = 1; c.emit('rushComing', { path, enemy, count, in: now }); }
  if (r.told === 1 && left <= 1e-9) { r.told = 2; c.emit('rushStart', { path, enemy, count }); }
  c.s.grow.rush = { path, enemy, count, in: now };
}

// ---- 완성형의 첫 발, 갓 자란 2단 (§1.6) ----
// 진화한 바로 뒤 (v5.js evolve). 2단의 신바람은 초소마다 한 번이다: 무르고 또 진화해도 새로 안 준다.
export function growEvolve(c, t) {
  const m = towerMemory(c, t);
  m.crowd = null; m.waited = 0; load(c, t);
  if (t.level === 2 && !m.spurred) { m.spurred = true; m.fresh = c.tick + ticks(G.debut.second.time); }
}
// t.loaded: 첫 발을 아껴 두고 있다 (그림이 읽는다). 완성되고 .9초 뒤부터 떼를 기다리고, 같은 완성형이 먼저 쏘면 없어진다.
const load = (c, t) => { t.loaded = t.level === 3 && !c.v5.debuted.includes(t.form); return t.loaded; };
const fell = (c, e, by, tower) => { const m = c.mob.get(e); e.hp = 0; m.lastBy = by; m.lastTower = tower; c.deaths.push(e); };
const seen = e => e.hp > 0 && !(e.hidden && !e.revealed);
// 첫 발이 갈 곳 { n: 작은 놈의 수, x, z, r, near } 또는 null(더 기다린다). 진화한 뒤 들판에 놈이 있는 동안만 기다린 것으로 친다 (m.waited).
// wait초까지는 사거리 안에 작은 놈이 crowd마리 모이기를 기다린다. 그 뒤로는 바라는 수가 1초에 ease씩 줄고, 들판에서 제일 뭉친 곳(반지름 far)이 사거리 안보다 많으면 거기로 날아간다: 뒤쪽 터의 완성형도 첫 발은 꼭 쏜다.
function debutAim(c, t, m) {
  const D = G.debut, over = Math.max(0, m.waited - D.wait) * D.ease, need = Math.max(1, D.crowd - over), near = c.grid.near(t.x, t.z, t.range, []).filter(seen), here = { n: near.reduce((n, e) => n + (isSmall(e) ? 1 : 0), 0), x: t.x, z: t.z, r: t.range, near };
  if (here.n >= D.crowd || !over) return here.n >= need ? here : null;
  // 가까운 떼(near m 안)부터 본다: 산 사람이 서 있는 초소 곁이라 눈에 보인다. 가까이에 없으면 2초 뒤에 들판 어디든.
  const close = over < D.crowd / 2 ? D.near ** 2 : Infinity;
  const best = ok => { let at = null, most = ok === seen ? 0 : here.n; for (const e of c.s.enemies) if (ok(e) && dist2(e, t) <= close) { const n = c.grid.count(e.x, e.z, D.far, ok); if (n > most) { most = n; at = e; } } return [at, most]; };
  const land = (at, n) => ({ n, x: at.x, z: at.z, r: D.far, near: c.grid.near(at.x, at.z, D.far, []).filter(seen), far: true });
  const [at, most] = best(e => isSmall(e) && seen(e));
  if (most >= need) return at && !(here.n >= need && here.n * 2 >= most) ? land(at, most) : here;
  if (over < 2 * D.crowd) return null;
  if (near.length) return here;
  const [big] = best(seen);   // 큰 놈뿐이면 그놈들이라도 친다
  return big && land(big, 0);
}
function debutTick(c) {
  const D = G.debut;
  for (const t of c.s.towers) {
    if (!load(c, t) || t.buildT < D.after - 1e-9 || !c.s.enemies.length) continue;
    const m = towerMemory(c, t), k = m.crowd;
    m.waited += DT;
    const at = debutAim(c, t, m);
    if (!at) { m.crowd = null; continue; }
    // 들어오는 중이면 다 들어올 때까지 모은다.
    if (!k || at.n > k.n) { m.crowd = { n: at.n, at: c.tick, from: k?.from ?? c.tick }; continue; }
    if (at.n === k.n && c.tick - k.at < ticks(D.settle) && c.tick - k.from < ticks(D.hold)) continue;
    let count = 0;
    c.v5.debuted.push(t.form); t.loaded = false; t.back = null;   // 첫 발이 나가면 무르기가 닫힌다
    for (const e of at.near) {
      if (e.hp <= 0) continue;
      if (isSmall(e)) { fell(c, e, 'tower', t.id); count++; continue; }
      hit(c, e, payload(c, 'debut', t.type, null, e.maxHp * (e.boss ? D.boss : D.big), towerMemory(c, t).base.dtype, true), at.x, at.z);
      if (!e.hp) { c.mob.get(e).lastTower = t.id; count++; }
    }
    c.emit('debut', { towerId: t.id, form: t.form, count, x: at.x, z: at.z, r: at.r, ...(at.far && { far: true }) });
  }
}

// ---- 보스의 틈과 터짐 (§4) ----
// 체력 75%와 50%에서 한 번씩 드러눕는다. 하던 일이 있으면 끝난 뒤에, 마지막으로 내달리면 안 눕는다.
function crackTick(c) {
  const R = G.boss;
  for (const hud of c.s.bosses) {
    const e = c.enemyById.get(hud.id), m = e && c.mob.get(e);
    if (!m || !(e.hp > 0)) continue;
    m.cracks ??= 0;
    while (m.cracks < R.cracks.length && e.hp <= R.cracks[m.cracks] * e.maxHp) m.crack = R.cracks[m.cracks++];
    if (!m.crack) continue;
    // 재주로 이미 눕혀 놓았으면 그것으로 친다 (더 길다).
    if (m.v5?.last || (e.openT > 0 && c.tick > (m.crackTill ?? 0))) { m.crack = 0; continue; }
    if (c.v5.ram?.id === e.id || m.v5?.perch || m.v5?.tell || m.tunnel > 0 || e.hidden || e.openT > 0) continue;
    const left = m.crack;
    m.crack = 0; m.crackTill = c.tick + ticks(R.open); openBoss(c, e, R.open); c.emit('bossCrack', { id: e.id, left });
  }
}
// 보스가 쓰러지면 둘레의 작은 놈이 다 쓰러진다.
function burst(c, e) {
  const r = G.boss.burst;
  let count = 0;
  for (const o of c.grid.near(e.x, e.z, r, [])) if (o.hp > 0 && isSmall(o)) { fell(c, o, 'set', null); count++; }
  c.emit('bossBurst', { x: e.x, z: e.z, r, count });
}

// ---- 한 틱 (v5.js v5Tick) ----
export function growTick(c) {
  sweepTick(c); streakTick(c); rushTick(c); secretTick(c); spotTick(c); debutTick(c); crackTick(c);
  const s = c.s, g = s.grow, v = c.grow;
  if (s.phase === 'chapterClear') { shelve(c); return; }
  if (s.phase === 'chapterIntro') return;   // 먼저 배운다: 읽는 글이 끝난 뒤에 뜬다
  if (g.draft) { if (!v.told) { v.told = true; c.emit('draftOffer', { n: g.draft.n, why: g.draft.why }); } return; }
  // 위험 카드가 먼저다. 앞 화면과 틈을 둔다. 들판이 비었으면 안 기다린다.
  const at = v.waiting.findIndex(w => w.at !== null);
  if (at < 0 || s.risk || c.tick < v.waiting[at].at) return;
  if (c.tick >= v.nextAt || (!s.enemies.length && !s.wave.running.length)) offer(c, v.waiting.splice(at, 1)[0].why);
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
  // 위험 카드가 준 비법은 바로 안 뜬다: 멈춤이 둘 잇달지 않게 다음 웨이브가 시작하고 risk초 뒤에 (at null: 아직 때가 안 정해졌다).
  if (why === 'risk') v.waiting.push({ why, at: null }); else v.waiting.push({ why, at: c.tick + ticks(G.draft.wait) });
  c.s.grow.queue = v.waiting.length;
}
// 'bird': 남은 웨이브에 나는 놈이 오나 (받은 위험까지). 1판과 3판에는 새가 없다: 거기서 새를 떨어뜨리는 장은 아예 안 나온다.
const birdsLeft = c => { const from = Math.max(1, c.s.wave.latestIndex + 1), to = c.s.grow.climb ? from + CLIMB.loop.length : c.data.WAVES[0].length; for (let i = from; i <= to; i++) if (v5Wave(c, i)?.groups.some(g => flies(g.enemy) && !ENEMIES[g.enemy].boss)) return true; return false; };
// 아직 없는 것들. [] 이면 바로 쓴다. 초소가 하나도 없으면 줄은 둘을 지어야 생긴다.
function lacks(c, id) {
  const out = [], { towers } = c.s;
  for (const need of SECRETS[id].needs ?? []) {
    if (need === 'bird') { if (!birdsLeft(c)) return ['bird', 'bird']; }
    // 물장화를 신으면 꿀이 분수 노릇을, 끓는 꿀이 있으면 그것이 불 노릇을 한다 (뜨거운 김).
    else if (Array.isArray(need)) { if (!towers.some(t => need.includes(t.type)) && !(need[0] === 'fountain' && c.v5.kit.worn.includes('boots')) && !(need[0] === 'mirror' && id === 'steam' && secret(c, 'boil'))) out.push(need[0]); }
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
  const pool = SECRET_ORDER.filter(id => !SECRETS[id].locked || c.v5.kit.secrets.includes(id)).map(id => row(c, id)).filter(o => o.rank <= 2 && (!full || o.rank === 2) && lacks(c, o.id).length <= 1);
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

// ---- 비법의 힘 (§1.3) ----
// 세기 K: 비법을 처음 고르는 레벨 2에서 base. 겹의 숫자는 secrets.js v에 있다.
const power = c => G.secret.base + G.secret.step * Math.max(0, c.s.hero.level - 2);
const valueOf = (c, id) => { const rank = secret(c, id); return rank ? SECRETS[id].v[rank - 1] : null; };
// 비법 하나가 tell초에 한 번만 알린다.
function say(c, id, x, z, r, hits, more = null) {
  const v = c.grow;
  if (c.tick - (v.said[id] ?? -1e9) < ticks(G.secret.tell)) return;
  v.said[id] = c.tick; c.emit('secret', { id, x, z, r, hits, ...more });
}
// 비법이 e에게 주는 피해. 정예는 K의 elite배까지, 보스는 한 번에 체력의 boss까지. 상성도 갑옷도 안 거친다 (초소도 대장도 아니다).
function burn(c, e, k, dtype, x, z) {
  const K = power(c), cap = e.boss ? G.secret.boss * e.maxHp : e.elite ? G.secret.elite * K : Infinity;
  hit(c, e, { ...payload(c, 'secret', 'secret', null, Math.min(K * k, cap), dtype, true, 'secret'), most: cap }, x, z);
}
// 터질 자리를 적어 둔다: 다음 틱에 터진다. gen: 비법이 비법을 부른 수. chain을 넘으면 안 터진다.
function boom(c, id, x, z, r, k, gen, sky = true) { if (gen <= G.secret.chain) c.grow.booms.push({ id, x, z, r, k, gen, sky }); }
function booms(c) {
  const v = c.grow, now = v.booms;
  while (v.boomed.length && c.tick - v.boomed[0] >= ticks(1)) v.boomed.shift();
  if (!now.length) return;
  v.booms = [];
  for (const q of now) {
    if (v.boomed.length >= G.secret.perSecond) return;
    v.boomed.push(c.tick);
    const near = c.grid.near(q.x, q.z, q.r, []).filter(e => e.hp > 0 && !e.high && (q.sky || !e.flying));
    for (const e of near) { burn(c, e, q.k, 'blast', q.x, q.z); if (!e.hp) c.mob.get(e).gen = q.gen; }
    say(c, q.id, q.x, q.z, q.r, near.length);
  }
}
// 한 마리가 쓰러졌을 때 불리는 것들.
function secretKill(c, e, m, by) {
  const v = c.grow, gen = by === 'secret' && m.gen !== undefined ? m.gen + 1 : 0, small = isSmall(e);
  const cloud = valueOf(c, 'spores');
  if (cloud && e.poison > 0 && gen <= G.secret.chain) { spot(c, 'spores', e.x, e.z, cloud, gen); say(c, 'spores', e.x, e.z, cloud.r, 0); }
  const sack = valueOf(c, 'popsack'), glass = valueOf(c, 'shatter'), bird = valueOf(c, 'birdfall'), zeal = valueOf(c, 'momentum');
  if (sack && small && e.id % sack.one === 0) boom(c, 'popsack', e.x, e.z, sack.r, sack.k, gen);
  if (glass && (e.slow > 0 || m.slows.length) && e.id % glass.one === 0) boom(c, 'shatter', e.x, e.z, glass.r, glass.k, gen);
  if (bird && e.flying && !e.boss) boom(c, 'birdfall', e.x, e.z, bird.r, bird.k, gen, false);
  if (zeal && c.s.grow.kills % zeal.kills === 0) { v.haste = c.tick + ticks(zeal.time); say(c, 'momentum', e.x, e.z, 0, 0); }
  if (secret(c, 'fuel') && !LOGGED.has(by)) v.fuel.push(c.tick);
}
function secretTick(c) {
  const v = c.grow, s = c.s, h = s.hero;
  booms(c);
  // 땔감 줍기: 한 번에(싹쓸이와 같은 틈) at 넘게.
  const wood = valueOf(c, 'fuel');
  if (wood) {
    while (v.fuel.length && c.tick - v.fuel[0] >= ticks(G.sweep.window)) v.fuel.shift();
    if (v.fuel.length >= wood.at && c.tick - v.fuelAt >= ticks(wood.gap) && !h.casting && !s.logs.length) { v.fuelAt = c.tick; const hits = v.fuel.length; v.fuel.length = 0; charge(c, wood.charge); say(c, 'fuel', h.x, h.z, 0, hits); }
  }
  // 꿀 발자국: 발자국 하나만큼 뛸 때마다 하나, 한꺼번에 max까지.
  const foot = valueOf(c, 'sticky');
  if (foot && s.phase !== 'chapterClear') {
    v.step ??= { x: h.x, z: h.z };
    if (h.moving && dist2(h, v.step) >= foot.r ** 2) {
      v.step = { x: h.x, z: h.z };
      const old = s.pools.filter(q => q.trail && !q.jam);
      if (old.length >= foot.max) s.pools.splice(s.pools.indexOf(old[0]), 1);
      s.pools.push({ id: newId(c), x: h.x, z: h.z, r: foot.r, t: foot.time, dur: foot.time, trail: true });
      say(c, 'sticky', h.x, h.z, foot.r, 0);
    }
  }
  // 끓는 꿀: 반 초마다 꿀에 든 놈마다 한 번 (꿀이 겹쳐도 한 번).
  const hot = valueOf(c, 'boil');
  if (hot && c.tick % ticks(0.5) === 0 && s.pools.length) {
    const done = new Set();
    for (const q of s.pools) for (const e of c.grid.near(q.x, q.z, q.r, [])) if (e.hp > 0 && !e.flying && !(e.hidden && !e.revealed) && !done.has(e.id)) { done.add(e.id); burn(c, e, hot.k * 0.5, 'fire', q.x, q.z); }
    if (done.size) say(c, 'boil', s.pools[0].x, s.pools[0].z, s.pools[0].r, done.size);
  }
}
// 초소가 쏘는 빠르기의 배수 (combat.js actTower): 대장의 받침, 바쁜 손 둘째 겹, 신바람, 갓 자란 2단.
export function growSpeed(c, t, m) {
  const boost = c.s.hero.boost, held = boost === t.id || boost !== null && SECRETS.throw.v[secret(c, 'throw') - 1]?.lend && linkedTowers(c, t.plotId).some(o => o.id === boost);
  return (held ? 1 + c.rules.v5.boost : 1) * (c.grow.haste > c.tick ? SECRETS.momentum.v[0].haste : 1) * (m.fresh > c.tick ? G.debut.second.haste : 1) * (1 + (loneAt(c, t.plotId)?.rate ?? 0));
}
// 이어쏘기: every번 쏠 때마다 이은 초소가 돌아가며 하나씩 덤으로 쏜다. 한 초소는 gap초에 한 번만 받고, 받은 발은 안 센다.
export function growShot(c, t, m) {
  if (loneAt(c, t.plotId) && c.tick - (m.loneAt ?? -1e9) >= ticks(LONE_TELL)) { m.loneAt = c.tick; say(c, 'lone', t.x, t.z, 0, 0); }
  const v = valueOf(c, 'relay');
  if (!v || (m.shots = (m.shots ?? 0) + 1) < v.every) return;
  const kin = linkedTowers(c, t.plotId).filter(o => !o.stunned && !o.disabled && !(c.tick - (towerMemory(c, o).giftAt ?? -1e9) < ticks(v.gap)));
  if (!kin.length) return;   // 받을 초소가 생기면 바로 준다
  m.shots = 0;
  const o = kin[m.turn = (m.turn ?? -1) + 1 < kin.length ? (m.turn ?? -1) + 1 : 0], om = towerMemory(c, o);
  om.gift = true; om.giftAt = c.tick;
  say(c, 'relay', o.x, o.z, 0, 0, { from: t.id, to: o.id });
}
// 뜨거운 김: 젖은 놈이 불(통나무 불, 불통, 끓는 꿀)이나 거울 빛에 닿으면 터진다. 한 놈은 gap초에 한 번.
export function growSteam(c, e, m, p) {
  if (p.dtype === 'elec' && secret(c, 'static')) m.jar = c.tick + ticks(SECRETS.static.v[0].time);
  if (!e.wet || (p.dtype !== 'fire' && p.dtype !== 'beam')) return;
  const v = valueOf(c, 'steam');
  if (!v || c.tick < (m.steam ?? 0)) return;
  m.steam = c.tick + ticks(v.gap); boom(c, 'steam', e.x, e.z, v.r, v.k, 0);
}
// 정전기: 번개 맞은 놈이 폭발에 더 받는 몫.
export function jarred(c, m, p, e) {
  const v = p.dtype === 'blast' && m.jar > c.tick ? valueOf(c, 'static') : null;
  if (v) say(c, 'static', e.x, e.z, 0.9, 1);
  return v?.more ?? 0;
}
// 바쁜 손: 초소를 받치면서 던졌다 (combat.js act).
export const busyThrow = c => { if (c.s.hero.boost != null) say(c, 'throw', c.s.hero.x, c.s.hero.z, 0, 0); };
// 꿀단지 두 개: 둘째가 떨어질 곳 { x, z, r } 또는 null. 첫 자리에서 apart 밖, 던질 수 있는 거리 안에서 제일 몰린 곳.
export function twoPots(c, x, z, r) {
  const v = valueOf(c, 'twopots'), h = c.s.hero;
  if (!v) return null;
  const wide = r * Math.sqrt(v.area);
  let best = null, most = 0;
  for (const e of c.grid.near(h.x, h.z, HONEY.reach, [])) {
    if (e.hp <= 0) continue;
    const at = roadSpot(c, e.x, e.z);
    if (dist2(at, { x, z }) <= v.apart ** 2) continue;
    const n = c.grid.count(at.x, at.z, wide, o => o.hp > 0);
    if (n > most || (n === most && best && e.id < best.id)) { most = n; best = { id: e.id, x: at.x, z: at.z }; }
  }
  if (!best) return null;
  say(c, 'twopots', best.x, best.z, wide, most);
  return { x: best.x, z: best.z, r: wide };
}
export const stepSlow = e => isSmall(e) ? 1 : SECRETS.sticky.v[0].big;
// 끈끈한 덫: 덫이 터진 자리의 꿀.
export function trapJam(c, q) {
  const v = valueOf(c, 'trapjam');
  if (!v) return;
  const old = c.s.pools.filter(o => o.jam);
  if (old.length >= SECRETS.sticky.v[0].max) c.s.pools.splice(c.s.pools.indexOf(old[0]), 1);
  c.s.pools.push({ id: newId(c), x: q.x, z: q.z, r: v.r, t: v.time, dur: v.time, trail: true, jam: true });
  say(c, 'trapjam', q.x, q.z, v.r, 0);
}

// 외딴 초소: 이은 터가 다 빈 터의 숫자 또는 null. 사거리는 v5.js reachAt에서, 빠르기는 growSpeed에서 붙는다.
const LONE_TELL = 2;
export const loneAt = (c, plotId) => secret(c, 'lone') && !linkedTowers(c, plotId).length ? valueOf(c, 'lone') : null;
// 덤으로 찍기: 막 찍힌 e의 표식이 둘레의 안 찍힌 놈 more마리에게 번진다. 번진 표식은 또 안 번진다.
export function shareMark(c, e, value, time) {
  const v = valueOf(c, 'markshare');
  if (!v) return;
  const near = c.grid.near(e.x, e.z, v.r, []).filter(o => o !== e && o.hp > 0 && !o.high && !(o.hidden && !o.revealed) && !(c.mob.get(o).mark > 0)).sort((a, b) => dist2(a, e) - dist2(b, e) || a.id - b.id).slice(0, v.more);
  for (const o of near) markFor(c.mob.get(o), value, time);
  if (near.length) say(c, 'markshare', e.x, e.z, v.r, near.length);
}
// 되도는 통나무: 끝에 닿은 통나무가 처음 자리로 되굴러온다. 다시 다 친다. 큰 놈은 big만큼만. 불은 새로 안 깐다.
export function rollBack(c, log, mem) {
  const v = valueOf(c, 'backroll');
  if (!v || log.d === mem.start) return false;
  mem.back = { big: v.big }; mem.hit.clear(); log.dir = -log.dir;
  say(c, 'backroll', log.x, log.z, mem.width, 0);
  return true;
}
// ---- 땅에 남는 것: 번지는 독(kind 'spores')과 탄 자국('afterglow') ----
// s.grow.spots = [{ id, kind, x, z, r, t 남은 초, dur }]. 화면이 읽는다. 저장하지 않는다. 겹쳐도 한 놈은 종류마다 반 초에 한 번만 데인다. gen: 비법이 비법을 부른 수 (boom).
const SPOTS = 12;
function spot(c, kind, x, z, v, gen) {
  const list = c.s.grow.spots, same = list.filter(q => q.kind === kind);
  if (same.length >= SPOTS) list.splice(list.indexOf(same[0]), 1);
  list.push({ id: newId(c), kind, x, z, r: v.r, t: v.time, dur: v.time, gen });
}
// 거울이 쏜 자리 (combat.js beams). 가까운 자국은 새로 안 만들고 이어 탄다. 나는 놈 밑은 안 탄다.
export function scorch(c, e) {
  const v = valueOf(c, 'afterglow');
  if (!v || e.flying) return;
  const old = c.s.grow.spots.find(q => q.kind === 'afterglow' && dist2(q, e) <= (v.r * 0.6) ** 2);
  if (old) { old.t = v.time; return; }
  spot(c, 'afterglow', e.x, e.z, v, 0); say(c, 'afterglow', e.x, e.z, v.r, 0);
}
function spotTick(c) {
  const g = c.s.grow;
  if (!g.spots.length) return;
  if (c.tick % ticks(0.5) === 0) for (const [kind, dtype] of [['spores', 'poison'], ['afterglow', 'fire']]) {
    const v = valueOf(c, kind), done = new Set();
    if (v) for (const q of g.spots) if (q.kind === kind) for (const e of c.grid.near(q.x, q.z, q.r, [])) {
      if (!(e.hp > 0) || e.high || done.has(e.id) || (e.hidden && !e.revealed) || (kind === 'afterglow' && e.flying)) continue;
      done.add(e.id); burn(c, e, v.k * 0.5, dtype, q.x, q.z);
      if (!e.hp) c.mob.get(e).gen = q.gen;
    }
  }
  for (const q of g.spots) q.t -= DT;
  if (g.spots.some(q => q.t <= 1e-9)) g.spots = g.spots.filter(q => q.t > 1e-9);
}

// ---- 덧대기 (§1.5) ----
// 다음 단의 값. 완성형이 아니거나 다 댔으면 null. braceBase: 완성형이 될 때까지 든 도토리.
export const braceMax = c => c.s.grow?.climb ? G.brace.climb.max : G.brace.cost.length;
export function priceBrace(c, t) {
  if (t.level !== 3) { t.brace = 0; t.braceBase = t.braceCost = null; return; }
  t.braceBase ??= t.invested;
  // 더 버티기에서는 열 번까지: 넷째부터 앞의 값의 grow배.
  const { cost, climb } = G.brace, share = cost[t.brace] ?? cost.at(-1) * climb.grow ** (t.brace - cost.length + 1);
  t.braceCost = t.brace < braceMax(c) ? five(t.braceBase * share) : null;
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
