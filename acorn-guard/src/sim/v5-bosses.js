// 5.0.0 우두머리 여섯 (docs/V5-DIRECTION.md C): 예고(bossTell), 국면(bossPhase), 비틀거림(bossOpen). 숫자는 data/v5/bosses.js.
// v5에서만 불리고(enemies.js abilities, moveEnemies) 난수를 뽑지 않는다. 우두머리마다 c.mob의 m.v5에 제 시계를 둔다. 저장하지 않는다: 다시는 늘 웨이브의 처음부터다.
import { DT, FLIGHT } from '../data/constants.js';
import { V5_BOSSES, V5_BEAT, V5_STOPS } from '../data/v5/bosses.js';
import { stageOf } from '../data/v5/stages.js';
import { moonOf } from '../data/v5/vary.js';
import { dec, dist2, earnMoney, sampleRoute } from './world.js';
import { addSlow, bossEvent, queueReinforcements, status } from './enemies.js';
import { groundFlyer } from './combat.js';
import { landMarks, markTargets } from './ward.js';
import { rockStands, tunnel } from './v5-set.js';

const own = m => m.v5 ??= { clock: 0, tell: null, run: 0, brace: 0, pace: 1, wait: 0, perch: null, long: false, next: null };
// ---- 비틀거림과 국면 ----
// t초 서 있고 V5_RULES.open배를 맞는다. 하려던 기술은 없던 일이 된다.
export function openBoss(c, e, t) {
  const m = c.mob.get(e), b = own(m);
  e.openT = Math.max(e.openT ?? 0, t); m.hold = 2 * DT;
  b.tell = b.next = null; b.run = 0; m.curl = b.long = false;
  c.emit('bossOpen', { id: e.id, enemy: e.type, t });
}
export function phaseBoss(c, e, phase, move) { e.phase = Math.max(e.phase, phase); c.mob.get(e).hud.phase = e.phase - 1; c.emit('bossPhase', { id: e.id, enemy: e.type, phase: e.phase, move }); }

// ---- 예고와 박자 ----
export const beat = c => { c.v5.bossBeat = c.tick; };
const free = c => c.tick - c.v5.bossBeat >= Math.round(V5_BEAT / DT);
// 내리칠 때(t초 뒤)까지 멈춰 있을 초소를 세어 꼭대기를 안 넘게 고른다. 허수아비가 가리는 초소는 허수아비가 대신 맞는다 (ward.js). 등불까지 덧댄 초소는 안 고른다.
function marks(c, e, r, want, t) {
  const s = c.s, held = o => o.brace >= 3, cap = stageOf(s.stage5).bosses.length > 1 ? V5_STOPS.two : V5_STOPS.one, now = s.towers.filter(o => Math.max(o.stunned, o.disabled) > t + 1e-6).length;
  return markTargets(c, e, r, Math.max(0, Math.min(want, cap - now)), held);
}
// move를 t초 예고하고 land를 부른다. aim은 marks()가 고른 초소들.
function tell(c, e, b, move, t, land, { aim = null, r = 2, line = null, x = e.x, z = e.z } = {}) {
  b.tell = { t, land }; beat(c);
  c.emit('bossTell', { id: e.id, enemy: e.type, move, x, z, r, ...(line && { line }), ...(aim?.towerIds.length && { towers: [...aim.towerIds] }), t });
}
function stop(c, e, aim, time, how = 'stunned') {
  const hit = landMarks(c, e, aim, t => { t[how] = Math.max(t[how], time); });
  if (how === 'stunned') { if (hit.length) c.emit('stun', { towerIds: hit, dur: time, by: e.id }); }
  else for (const towerId of hit) c.emit('disable', { towerId, dur: time, by: e.id });
}
// 앞으로 갈 길: [[x, z], ...].
function ahead(c, m, d, length) {
  const { points, lengths } = m.route, end = Math.min(m.route.length, d + length), out = {}, at = k => { sampleRoute(m.route, k, out); return [out.x, out.z]; }, line = [at(d)];
  for (let i = 1; i < points.length; i++) if (lengths[i] > d && lengths[i] < end) line.push([points[i][0], points[i][1]]);
  line.push(at(end));
  return line;
}
const call = (c, e, [type, count], path = e.pathId) => queueReinforcements(c, e.wave, type, path, count);
const walk = 1.5;   // 걸음의 어림 (m/s): 예고하는 줄의 길이에만 쓴다.
// 마지막 버티기: 1초 서 있다가 내달린다 (멧돼지, 까마귀 왕).
function sprint(c, e, m, b, a, more) {
  phaseBoss(c, e, 3, 'sprint'); b.brace = a.brace;
  tell(c, e, b, 'sprint', a.brace, () => { b.run = a.sprint; b.pace = a.pace; b.last = true; bossEvent(c, e, 'sprint', 0); more?.(); }, { line: ahead(c, m, e.d, walk * a.pace * 3) });
}

// ---- 여섯 ----
const MOVES = {
  boar(c, e, m, b, a) {
    const row = stageOf(c.s.stage5).set, fence = row.kind === 'fence' ? row.at : -1;
    if (c.v5.ram?.id === e.id) { beat(c); b.run = 0; return; }
    // 달리다가 꿀을 밟으면 미끄러진다.
    if (b.run > 0 && c.s.pools.some(q => !q.trail && dist2(q, e) <= (q.r + e.size * 0.5) ** 2)) { b.pace = 1; openBoss(c, e, a.slip); return; }
    if (b.tell || b.run > 0 || !free(c)) return;
    if (e.phase < 3 && e.hp <= a.rage * e.maxHp) { sprint(c, e, m, b, a); return; }
    // 울타리 앞에서는 숨을 고른다: 받는 것과 겹치지 않게.
    if (b.clock < a.every || (e.d > fence - 14 && e.d < fence)) return;
    b.clock = 0;
    const aim = marks(c, e, a.r, a.stop, a.warn);
    tell(c, e, b, 'charge', a.warn, () => { b.run = a.run; b.pace = a.pace; bossEvent(c, e, 'charge', a.r); stop(c, e, aim, a.stun); }, { aim, r: a.r, line: ahead(c, m, e.d + walk * a.warn, walk * a.pace * a.run) });
  },
  crowking(c, e, m, b, a) {
    if (b.perch) { perchTick(c, e, m, b, a); return; }
    if (b.tell || b.run > 0 || !free(c)) return;
    if (e.phase < 3 && e.hp <= a.rage * e.maxHp) { sprint(c, e, m, b, a, () => call(c, e, a.call)); return; }
    const place = stageOf(c.s.stage5).set.kind === 'rock';
    if (place && e.phase === 1 && e.d >= a.at) { perch(c, e, b, a); return; }
    if (b.clock < a.every || (place && e.phase === 1 && e.d > a.at - 7)) return;
    b.clock = 0;
    const aim = marks(c, e, a.r, a.stop, a.warn);
    tell(c, e, b, 'swoop', a.warn, () => { bossEvent(c, e, 'swoop', a.r); stop(c, e, aim, a.stun); }, { aim, r: a.r });
  },
  moleking(c, e, m, b, a) {
    const quick = e.phase >= 3, under = quick ? a.under3 : a.under;
    if (tunnel(c, e, m, under)) { b.aim = null; beat(c); return; }
    if (e.phase < 3 && e.hp <= a.rage * e.maxHp) phaseBoss(c, e, 3, 'burrow');
    m.timer = dec(m.timer, DT);
    if (e.hidden && !b.aim && m.timer <= a.warn + 1e-9) {
      const aim = b.aim = marks(c, e, a.r, quick ? a.stop3 : a.stop, m.timer);
      b.tell = null; beat(c);
      c.emit('bossTell', { id: e.id, enemy: e.type, move: 'burrow', x: e.x, z: e.z, r: a.r, ...(aim.towerIds.length && { towers: [...aim.towerIds] }), t: Math.max(DT, m.timer) });
    }
    if (m.timer) return;
    e.hidden = !e.hidden; m.timer = e.hidden ? under : quick ? a.over3 : a.over;
    bossEvent(c, e, e.hidden ? 'burrow' : 'surface', 0); status(c, e, e.hidden ? 'burrow' : 'surface', true);
    if (e.hidden || !b.aim) return;
    bossEvent(c, e, 'dig', a.r); stop(c, e, b.aim, a.bury, 'disabled'); b.aim = null;
  },
  hedgeking(c, e, m, b, a) {
    if (m.curl) {
      // 가시밭을 구르다 꿀, 얼음판, 물줄기에 닿으면 뒤집힌다 (물줄기는 bossHit).
      if (b.long && (c.s.pools.some(q => !q.trail && dist2(q, e) <= (q.r + e.size * 0.5) ** 2) || c.fields.some(f => f.kind === 'ice' && dist2(f, e) <= (f.r + e.size * 0.5) ** 2))) { openBoss(c, e, a.flip); return; }
      if (!b.tell && b.run <= a.prick) prick(c, e, b, a, a.stop, a.prick);
      return;
    }
    if (b.next && !(b.next.t = dec(b.next.t, DT))) { b.next = null; prick(c, e, b, a, a.rain[1], a.prick); return; }
    if (b.tell || b.next || !free(c)) return;
    if (e.phase < 2 && (e.d >= a.at || e.hp <= a.field * e.maxHp)) {
      phaseBoss(c, e, 2, 'thorns');
      tell(c, e, b, 'thorns', a.lineWarn, () => { curl(c, e, m, b, a, a.long); b.long = true; }, { line: ahead(c, m, e.d + walk * a.lineWarn, a.line) }); b.clock = 0; return;
    }
    if (e.phase < 3 && e.hp <= a.rage * e.maxHp) { phaseBoss(c, e, 3, 'quills'); rain(c, e, b, a); b.clock = 0; return; }
    if (b.clock < a.every) return;
    b.clock = 0;
    if (e.phase === 3) { rain(c, e, b, a); return; }
    tell(c, e, b, 'roll', a.warn, () => curl(c, e, m, b, a, a.roll), { line: ahead(c, m, e.d + walk * a.warn, walk * a.pace * a.roll) });
  },
  antking(c, e, m, b, a) {
    // 곁의 개미는 힘이 난다 (enemies.js PHER).
    for (const o of c.grid.near(e.x, e.z, m.species.ability.aura, c.neighbors)) if (o.type === 'ant' || o.type === 'soldierAnt') c.mob.get(o).pher = 0.25;
    if (b.tell || !free(c)) return;
    if (e.phase < 2 && e.hp <= a.rage * e.maxHp) { phaseBoss(c, e, 2, 'column'); tell(c, e, b, 'column', a.warn, () => { bossEvent(c, e, 'call', 0); call(c, e, a.column, a.road); }); return; }
    if (b.clock < a.every) return;
    b.clock = 0;
    const aim = marks(c, e, a.r, a.stop, a.warn);
    tell(c, e, b, 'acid', a.warn, () => { bossEvent(c, e, 'acid', 0); stop(c, e, aim, a.stun); call(c, e, a.call); }, { aim });
  },
  bear(c, e, m, b, a) {
    if (b.tell || !free(c)) return;
    if (e.phase < 2 && e.hp <= a.roar * e.maxHp) { phaseBoss(c, e, 2, 'roar'); tell(c, e, b, 'roar', a.roarWarn, () => { bossEvent(c, e, 'roar', a.r); c.v5.roarTill = c.tick + Math.round(a.roarTime / DT); }, { r: a.r }); return; }
    if (e.phase === 2 && e.hp <= a.rage * e.maxHp) { phaseBoss(c, e, 3, 'column'); beat(c); b.pace = a.pace; b.run = Infinity; status(c, e, 'enrage', true); call(c, e, a.call); return; }
    if (b.clock < a.every) return;
    b.clock = 0;
    const aim = marks(c, e, Infinity, a.stop, a.warn);
    tell(c, e, b, 'slam', a.warn, () => { bossEvent(c, e, 'slam', a.r); c.emit('explode', { x: e.x, z: e.z, r: a.r, kind: 'bossSlam', power: 1 }); stop(c, e, aim, a.bury, 'disabled'); }, { aim, r: a.r });
  },
};
function curl(c, e, m, b, a, time) { m.curl = true; b.run = time; b.pace = a.pace; bossEvent(c, e, 'curl', 0); }
function prick(c, e, b, a, count, t) {
  const aim = marks(c, e, a.r, count, t);
  tell(c, e, b, 'quills', t, () => { bossEvent(c, e, 'thorns', 0); stop(c, e, aim, a.stun); }, { aim });
}
// 가시비: 셋을 찍고, 4초 뒤 둘을 더 찍는다.
function rain(c, e, b, a) { prick(c, e, b, a, a.rain[0], a.prick); b.next = { t: a.rainGap }; }

// ---- 까마귀 왕이 앉는다 ----
function perch(c, e, b, a) {
  const rock = rockStands(c), set = c.s.set, t = rock ? null : c.s.towers.filter(o => a.spots.includes(o.plotId) && !(o.brace >= 3)).sort((p, q) => dist2(p, e) - dist2(q, e) || p.id - q.id)[0] ?? null;
  const at = rock ? set : t ?? e;
  b.perch = { x: at.x, z: at.z, y: rock ? 1.5 : t ? 2.6 : 0.35, k: 0, t: a.shade, step: 'down', rock, tower: t?.id ?? null };
  phaseBoss(c, e, 2, 'perch'); beat(c);
  c.emit('bossTell', { id: e.id, enemy: e.type, move: 'perch', x: at.x, z: at.z, r: 2.2, ...(t && { towers: [t.id] }), t: a.shade });
}
function perchTick(c, e, m, b, a) {
  const p = b.perch;
  beat(c); p.t = dec(p.t, DT);
  p.k = p.step === 'down' ? 1 - p.t / a.shade : p.step === 'up' ? p.t / a.back : 1;
  if (p.t) return;
  if (p.step === 'down') {
    p.step = 'sit'; p.t = a.sit; p.rock &&= rockStands(c);
    groundFlyer(c, e, m, a.sit, 0); bossEvent(c, e, 'perch', 2);
    if (p.tower !== null) stop(c, e, { towerIds: [p.tower] }, a.sit);
  } else if (p.step === 'sit') { p.step = 'up'; p.t = a.back; m.grounded = 0; e.grounded = false; e.flying = true; status(c, e, 'grounded', false); }
  else { b.perch = null; b.clock = 0; }
}
// 앉은 바위를 굴리면 떨어진다 (v5-set.js rollSet).
export function dropCrow(c) {
  for (const hud of c.s.bosses) {
    const e = c.enemyById.get(hud.id), m = e && c.mob.get(e), p = m?.v5?.perch;
    const a = V5_BOSSES[e?.type];
    // 거의 다 내려왔으면(late초 안) 앉은 것과 같다.
    if (!p?.rock || !(p.step === 'sit' || (p.step === 'down' && p.t <= a.late + 1e-9))) continue;
    if (p.step === 'down') { p.step = 'sit'; p.k = 1; groundFlyer(c, e, m, a.fall, 0); bossEvent(c, e, 'perch', 2); }
    p.rock = false; p.y = 0.35; p.t = a.fall; m.grounded = Math.max(m.grounded, a.fall);
    openBoss(c, e, a.fall);
  }
}
// moveEnemies가 길 위의 자리를 정한 바로 뒤.
export function bossPlace(e, m) {
  const p = m.v5?.perch;
  if (!p) return;
  e.x += (p.x - e.x) * p.k; e.z += (p.z - e.z) * p.k; e.y = FLIGHT.height + (p.y - FLIGHT.height) * p.k;
}

// ---- 한 틱 (enemies.js abilities) ----
// 5.2.0 달 5단: 셋째 국면이 더 일찍 켜진다.
const RAGED = new Map();
function raged(c, a) {
  const more = a && moonOf(c.s.moon, 'rage');
  if (!more) return a;
  if (!RAGED.has(a)) RAGED.set(a, { ...a, rage: a.rage + more });
  return RAGED.get(a);
}
export function bossTick(c, e, m) {
  const a = raged(c, V5_BOSSES[e.type]), b = own(m);
  if (!a) return;
  b.walk = a.walk ?? 1;
  const open = e.openT > 0;
  if (!open) {
    b.clock += DT; b.brace = dec(b.brace, DT); b.wait = dec(b.wait, DT);
    if (b.run > 0 && !(b.run = dec(b.run, DT))) { b.pace = 1; m.curl = b.long = false; }
    if (b.tell && !(b.tell.t = dec(b.tell.t, DT))) { const { land } = b.tell; b.tell = null; land(); }
  }
  if (!open || b.perch) MOVES[e.type](c, e, m, b, a);
  m.hold = e.openT > 0 || b.brace > 0 || b.wait > 0 || b.perch || c.v5.ram?.id === e.id || m.tunnel > 0 ? 2 * DT : 0;
}
// 걸음의 배수 (moveEnemies, 옛 lastStand의 자리).
export const bossPace = m => (m.v5?.walk ?? 1) * (m.v5?.run > 0 ? m.v5.pace : 1);
export const roarPace = c => c.tick < c.v5.roarTill ? V5_BOSSES.bear.roarPace : 1;
// 우두머리가 맞은 바로 뒤 (combat.js hit): 물줄기는 가시밭을 구르는 고슴도치 대왕을 뒤집고, 홀씨 그물은 마지막에 내달리는 까마귀 왕을 한 번 떨어뜨린다.
export function bossHit(c, e, m, p) {
  const b = m.v5, a = V5_BOSSES[e.type];
  if (!b || !(e.hp > 0)) return;
  if (b.long && p.family === 'fountain' && p.knock) openBoss(c, e, a.flip);
  else if (p.ground && a.net && e.phase === 3 && b.last && !b.netted && e.flying) { b.netted = true; b.wait = a.net; groundFlyer(c, e, m, a.net, 0); }
}
// 우두머리가 쓰러졌다 (v5.js v5Down): 개미왕이 곰보다 먼저면 행렬이 흩어진다. 돌려주는 것은 도토리.
export function bossFell(c, e) {
  const a = V5_BOSSES[e.type], first = !c.v5.felled.includes(a?.before);
  c.v5.felled.push(e.type);
  if (!a?.lull || !first) return 0;
  const row = c.waveById.get(e.wave), book = row && c.schedules.get(row), now = (book?.ticks ?? 0) * DT;
  row?.reinforcements?.delete(a.road);
  for (const mouth of book?.mouths.values() ?? []) if (mouth.path === a.road && mouth.next < mouth.slots.length) {
    const late = now + a.lull - mouth.slots[mouth.next].at;
    if (late > 0) mouth.slots = mouth.slots.map((g, i) => i < mouth.next ? g : { ...g, at: g.at + late });
  }
  for (const o of c.s.enemies) if (o.type === 'ant' || o.type === 'soldierAnt') { const m = c.mob.get(o); m.pher = 0; addSlow(m, a.weary, a.lull); }
  earnMoney(c, a.reward);
  return a.reward;
}
export const freshBosses = () => ({ bossBeat: -1e9, roarTill: 0, felled: [] });
