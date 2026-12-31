// 5.0.0 판의 물건 다섯 (docs/V5-DIRECTION.md B): 울타리, 바위, 흙더미, 소나무, 통나무 더미. 숫자는 data/v5/stages.js set.
// s.set = { kind, x, z, state, plotId?, side?, trees?, roll? }. 바뀔 때마다 'set' 이벤트. v5에서만 불리고 난수를 뽑지 않는다.
import { DT } from '../data/constants.js';
import { stageOf } from '../data/v5/stages.js';
import { V5_BOSSES } from '../data/v5/bosses.js';
import { flies } from '../data/enemies.js';
import { dec, dist2, position } from './world.js';
import { payload, hit } from './combat.js';
import { status } from './enemies.js';
import { preview } from './waves.js';
import { openBoss, phaseBoss, dropCrow } from './v5-bosses.js';

export const ROLL_REACH = 2.6;   // 바위와 더미는 한가운데서 이만큼(m) 안에 서면 굴린다
export const FIRST = { fence: 'whole', rock: 'locked', mound: 'still', pines: 'standing', pile: 'locked' };
const rowOf = c => stageOf(c.s.stage5).set;
const elapsed = c => (c.tick - c.v5.waveTick) * DT;
const latest = c => c.s.wave.latestIndex + 1;
// 저장된 모습(kept)이나 처음 모습으로 세운다. 닫힌 터와 열린 길도 그 모습을 따른다.
export function openSet(c, kept = null) {
  const s = c.s, row = rowOf(c);
  s.set = { kind: row.kind, x: row.x, z: row.z, state: FIRST[row.kind], ...(row.plotId && { plotId: row.plotId }), ...(row.trees && { trees: row.trees }), ...kept };
  if (s.set.state === 'rolling') s.set.state = 'gone';
  c.v5.roll = null; c.v5.ram = null;
  if (s.set.side) Object.assign(s.set, row.trees[s.set.side]);
  shutPlots(c);
}
// 아직 안 고른 소나무는 서 있는 것으로 적는다: 다시 하면 또 묻는다.
export const savedSet = c => { const { state, side } = c.s.set; return { state: state === 'choose' ? 'standing' : state, ...(side && { side }) }; };
// 물건이 깔고 있는 터는 닫혀 있다 (plot.shut). waves.js가 터를 모두 연 뒤에 부른다.
export function shutPlots(c) {
  const set = c.s.set, p = c.plotById.get(set.plotId);
  // 밤에 무너진 터(V5_NIGHTS)와 바뀐 판에서 닫힌 터(V5_SHUTS), data/v5/vary.js.
  for (const id of c.v5.dark?.shut ?? []) { const q = c.plotById.get(id); q.shut = 'night'; q.open = false; }
  for (const id of c.v5.shuts) { const q = c.plotById.get(id); q.shut = 'vary'; q.open = false; }
  if (!p) return;
  if (set.state === 'gone') { delete p.shut; p.open = true; } else { p.shut = set.kind; p.open = false; }
}
function turn(c, state, more = {}) {
  const s = c.s;
  s.set = { ...s.set, state, ...more };
  if (state !== 'rolling') delete s.set.roll;
  c.emit('set', { kind: s.set.kind, state, ...(s.set.side && { side: s.set.side }), ...(s.set.plotId && { plotId: s.set.plotId }), x: s.set.x, z: s.set.z });
}
function openRoad(c, id) {
  if (c.s.openPaths.includes(id)) return;
  c.s.openPaths = [...c.s.openPaths, id]; c.revision++;
}
// 다시 시작한 판에서 이미 열린 길.
export const lateRoad = c => { const row = rowOf(c); return c.s.set.state === 'broken' || c.s.set.state === 'open' ? row.opens : null; };

// ---- 1 울타리 ----
// 새로 나오는 놈이 걷는 길: 뚫린 뒤로는 질러가는 길. 무너진 길(dead)에는 덫을 안 깐다.
export const v5Road = (c, path) => c.s.set.kind === 'fence' && c.s.set.state === 'broken' && path === rowOf(c).road ? rowOf(c).opens : path;
export const deadRoad = c => c.s.set.state === 'broken' ? rowOf(c).road : null;
function reroute(c, e, id, d) {
  const m = c.mob.get(e), x = e.x, z = e.z;
  e.pathId = id; e.d = d; m.route = c.paths.get(id); m.segment = 0; m.lateral = 0;
  position(e, m.route, m); c.grid.moved(e, x, z);
}
function breakFence(c, row) {
  openRoad(c, row.opens);
  for (const e of c.s.enemies) if (e.hp > 0 && !e.home && e.pathId === row.road && e.d < row.at) reroute(c, e, row.opens, e.d);
  turn(c, 'broken');
}
function fenceTick(c, row) {
  const s = c.s, v = c.v5;
  if (s.set.state === 'whole' && (latest(c) > row.crack[0] || (latest(c) === row.crack[0] && elapsed(c) >= row.crack[1]))) turn(c, 'crack');
  if (!v.ram && (s.set.state === 'whole' || s.set.state === 'crack')) {
    const e = s.enemies.find(o => o.type === 'boar' && o.hp > 0 && !o.home && o.pathId === row.road && o.d >= row.at - 1 && o.d < row.at);
    if (!e) return;
    v.ram = { id: e.id, t: 0, n: 0, hp: e.hp };
    phaseBoss(c, e, 2, 'ram');
    c.emit('bossTell', { id: e.id, enemy: e.type, move: 'ram', x: row.x, z: row.z, r: 2, t: row.ramTime });
  }
  if (!v.ram) return;
  const ram = v.ram, e = c.enemyById.get(ram.id);
  if (!e || e.hp <= 0) { v.ram = null; return; }
  const m = c.mob.get(e);
  if (ram.hp - e.hp >= row.hold * e.maxHp) { v.ram = null; m.hold = 0; turn(c, 'held'); openBoss(c, e, row.stagger); return; }
  m.hold = 2 * DT; ram.t += DT;
  if (ram.t < (ram.n + 1) * row.ramTime - 1e-9) return;
  if (++ram.n < row.rams) { turn(c, 'hit' + ram.n); return; }
  v.ram = null; m.hold = 0; breakFence(c, row);
}

// ---- 2, 5 굴리는 것 ----
export function rollSet(c) {
  const s = c.s, set = s.set, row = rowOf(c);
  if (!row.way) return 'badArg';
  if (set.state !== 'ready') return set.state === 'locked' ? 'locked' : 'used';
  // 물건이 터보다 크다: 모형 속에 들어서지 않고 둘레에 서도 굴린다.
  if (s.hero.padPlotId !== row.plotId && dist2(s.hero, row) > ROLL_REACH ** 2) return 'notOnPad';
  c.v5.roll = { leg: 0, at: 0, hit: new Set(), boss: null };
  dropCrow(c);
  turn(c, 'rolling', { roll: { x: row.x, z: row.z, t: 0 } });
}
export const rockStands = c => c.s.set.kind === 'rock' && (c.s.set.state === 'locked' || c.s.set.state === 'ready');
const near2 = (e, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz, t = len ? Math.max(0, Math.min(1, ((e.x - a[0]) * dx + (e.z - a[1]) * dz) / len)) : 0; return (e.x - a[0] - t * dx) ** 2 + (e.z - a[1] - t * dz) ** 2; };
function rollTick(c, row) {
  const s = c.s, v = c.v5, r = v.roll, set = s.set, from = [set.roll.x, set.roll.z];
  let step = row.speed * DT, at = from;
  while (step > 1e-9 && r.leg < row.way.length - 1) {
    const [ax, az] = row.way[r.leg], [bx, bz] = row.way[r.leg + 1], len = Math.hypot(bx - ax, bz - az), go = Math.min(step, len - r.at);
    r.at += go; step -= go; at = [ax + (bx - ax) * r.at / len, az + (bz - az) * r.at / len];
    if (r.at >= len - 1e-9) { r.leg++; r.at = 0; }
  }
  set.roll.x = at[0]; set.roll.z = at[1]; set.roll.t += DT;
  for (const e of [...s.enemies]) {
    if (e.hp <= 0 || e.flying || (e.hidden && !e.revealed) || r.hit.has(e.id) || near2(e, from, at) > (row.wide + e.size) ** 2) continue;
    r.hit.add(e.id);
    // 주인이 초소도 대장도 아니라 상성과 통나무 힘을 안 거친다. 자루는 온전히 돌아온다 (v5.js SAFE).
    const p = payload(c, 'set', 'set', null, e.maxHp * (e.boss ? row.boss : row.share), 'crush', false, 'set');
    if (!e.boss && row.push) { p.knock = row.push; c.mob.get(e).knock = 0; }
    hit(c, e, p, at[0], at[1]);
    if (e.boss) { r.boss = e.id; if (row.stagger && e.hp > 0) openBoss(c, e, row.stagger); }
  }
  if (r.leg < row.way.length - 1) return;
  v.roll = null;
  turn(c, 'gone'); shutPlots(c); c.revision++;
  c.emit('rollHit', { count: r.hit.size, ...(r.boss !== null && { bossId: r.boss }) });
}

// ---- 3 흙더미 ----
// 열린 뒤로 도둑은 이 굴로 달아난다. 다른 판에서는 온 길 그대로다.
export const homeRoad = (c, path) => c.s.set.kind === 'mound' && c.s.set.state === 'open' ? rowOf(c).opens : path;
// 두더지 왕의 건너뛰기. 참이면 이번 틱은 늘 하던 파묻기를 쉰다.
// under: 지금 국면에서 한 번 파묻혀 있는 초.
export function tunnel(c, e, m, under) {
  const row = rowOf(c);
  if (row.kind !== 'mound') return false;
  if (m.tunnel === undefined) {
    if (c.s.set.state !== 'open' || !e.hidden || e.pathId === row.opens || e.d < row.deep || m.timer < under - 1.5 * DT) return false;
    m.tunnel = row.shake;
    phaseBoss(c, e, 2, 'tunnel');
    c.emit('bossTell', { id: e.id, enemy: e.type, move: 'tunnel', x: row.x, z: row.z, r: row.trapR, t: row.shake });
  }
  if (!(m.tunnel > 0)) return false;
  m.hold = 2 * DT;
  if ((m.tunnel = dec(m.tunnel, DT))) return true;
  const h = c.s.hero, caught = dist2(h, row) <= row.standR ** 2 || c.s.traps.some(q => !(q.armT > 0) && dist2(q, row) <= row.trapR ** 2);
  m.hold = 0; e.hidden = false; m.timer = V5_BOSSES.moleking.over;
  if (caught) reroute(c, e, e.pathId, row.deep); else reroute(c, e, row.opens, 0);
  status(c, e, 'surface', true);
  if (caught) openBoss(c, e, row.stagger);
  return true;
}

// ---- 4 소나무 ----
// 막힌 길 side의 땅 동물이 북쪽으로 온다. until 웨이브는 clear초 앞에 나올 놈만 돌아온다 (그 뒤는 제 길).
export function moved(c, index, groups, side) {
  const row = rowOf(c);
  if (!side || row.kind !== 'pines' || index < row.before || index > row.until) return groups;
  return groups.flatMap(g => {
    if (g.path !== side || flies(g.enemy)) return [g];
    if (index < row.until) return [{ ...g, path: row.via }];
    const n = Math.max(0, Math.min(g.count, Math.ceil((row.clear - g.delay) / g.interval - 1e-9)));
    return [...(n ? [{ ...g, path: row.via, count: n }] : []), ...(n < g.count ? [{ ...g, count: g.count - n, delay: g.delay + n * g.interval }] : [])];
  });
}
// 쉬는 틈의 카드: 두 나무 가운데 하나. enemies는 두 웨이브 동안 북쪽으로 옮겨 올 놈들이다.
export function offerPines(c, waveOf) {
  const s = c.s, row = rowOf(c), w = s.wave;
  if (row.kind !== 'pines' || s.set.state !== 'standing' || w.next !== row.before) return false;
  const options = Object.keys(row.trees).map(side => {
    const sum = {};
    for (let i = row.before; i < row.until; i++) for (const g of waveOf(i)) if (g.path === side && !flies(g.enemy)) sum[g.enemy] = (sum[g.enemy] ?? 0) + g.count;
    return { id: side, side, name: (side === 'E' ? '동' : '서') + '쪽을 막는다', desc: '두 웨이브 동안 막힌다. 그 길의 짐승은 북쪽으로 온다', enemies: Object.entries(sum).map(([enemy, count]) => ({ enemy, count, path: row.via })), dueWave: row.before, reward: {} };
  });
  s.risk = { kind: 'pines', wave: w.next, options };
  turn(c, 'choose');
  c.emit('riskOffer', { kind: 'pines', options, wave: w.next });
  return true;
}
export function fell(c, side) {
  const s = c.s, row = rowOf(c);
  if (row.kind !== 'pines' || !Object.hasOwn(row.trees, side ?? '')) return 'badArg';
  if (s.set.state !== 'choose' || !s.risk) return s.set.side ? 'used' : 'locked';
  s.risk = null;
  turn(c, 'felled', { side, ...row.trees[side] });
  preview(c); c.damageForecast = null;
}

// ---- 한 틱, 그리고 웨이브의 시작 ----
export function setWave(c) {
  // 안 고르고 지나간 나무는 그대로 서 있다.
  if (c.s.set.state === 'choose') turn(c, 'standing');
}
export function setTick(c) {
  const s = c.s, row = rowOf(c), n = latest(c);
  if (row.kind === 'fence') fenceTick(c, row);
  else if (row.way) {
    if (s.set.state === 'locked' && n >= row.from) turn(c, 'ready');
    if (c.v5.roll) rollTick(c, row);
  } else if (row.kind === 'mound') {
    for (let at; (at = row.steps.findIndex(([wave, state]) => n >= wave && order(row, s.set.state) < order(row, state))) >= 0;) {
      const state = row.steps[at][1];
      if (state === 'open') openRoad(c, row.opens);
      turn(c, state);
    }
  } else if (s.set.side && s.set.state !== 'cleared' && n >= row.until) {
    if (s.set.state === 'felled' && (n > row.until || elapsed(c) >= row.creak)) turn(c, 'creak');
    if (n > row.until || elapsed(c) >= row.clear) turn(c, 'cleared');
  }
}
const order = (row, state) => row.steps.findIndex(([, name]) => name === state);
