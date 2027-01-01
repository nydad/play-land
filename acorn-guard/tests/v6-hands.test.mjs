// 6.0.0 길막, 꿀범벅, 문 앞 3초 (src/sim/hands.js, src/data/v6/hands.js; owner: HANDS; docs/V6.md section 14).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { routes, sampleRoute } from '../src/sim/world.js';
import { ENEMIES } from '../src/data/enemies.js';
import { V6 } from '../src/data/v6/index.js';
import { HANDS } from '../src/data/v6/hands.js';
import { horde } from '../src/data/v6/waves.js';

const off = { V6: { hands: null, dust: null } };
test('6.0.0 길막·문 앞 3초: with no table (data.V6.hands null) nobody is held and the first bite falls at once', () => {
  const sim = createSim({ seed: 32, data: off }), s = sim.state, road = sim.map.paths.find(p => s.openPaths.includes(p.id) && !p.air);
  sim.cmd({ type: 'skipIntro' });
  let bitten = false;
  for (let i = 0; i < 4000 && !bitten; i++) {
    if (s.phase === 'build' && s.wave.canCall) sim.cmd({ type: 'ready' });
    sim.step(0.05);
    assert.equal(sim.hold, null);
    for (const e of s.enemies) assert.equal(e.gnaw, undefined);
    for (const e of sim.drainEvents()) {
      assert.ok(!['holdStart', 'holdEnd', 'doorStart', 'doorSaved'].includes(e.type), e.type);
      if (e.type === 'leak') bitten = true;
    }
  }
  assert.ok(road && bitten);
});
test('6.0.0 꿀범벅: with no table the screen gets no preview, and a pot at nobody falls on his own feet as it did', () => {
  const sim = practiceSim(3, { seed: 33, skill: 'good', data: off });
  sim.cmd({ type: 'skipIntro' });
  for (let i = 0; i < 900 && sim.state.phase !== 'wave'; i++) sim.step(0.1);
  assert.equal(sim.potAim(), null);
  sim.state.enemies.length = 0; sim.drainEvents();
  assert.equal(sim.cmd({ type: 'honey' }).ok, true);
  const pot = sim.drainEvents().find(e => e.type === 'honey');
  assert.equal(pot.hits, 0);
  assert.ok(!Object.hasOwn(pot, 'refund'));
  assert.deepEqual([pot.x, pot.z], [sim.state.hero.x, sim.state.hero.z]);
});

// ---- the rules (data/v6/hands.js HANDS) ----
const HOLD = HANDS.hold, POT = HANDS.pot, DOOR = HANDS.door;
// A stage 1 run with no tower whose first wave is `groups`; the boomerang is silenced by `quiet` (the bodies get a lot of health).
const field = (groups, more = {}, top = {}) => {
  const sim = createSim({ seed: 7, holdIntro: false, manualUpgrade: true, ...top, data: { V6: { dust: null, overlay: { winter: { 1: { 1: { replace: groups } } }, spring: {} }, ...more } } });
  return Object.assign(sim, { road: routes(sim.map).get('N') });
};
const crowd = (n = 40, kind = 'mouse', more = {}) => field([horde(kind, 'N', n, { span: 3, delay: 1, hpScale: 500, ...more })]);
const at = (sim, d) => sampleRoute(sim.road, d, {});
const put = (sim, d, side = 0) => { const p = at(sim, d), h = sim.state.hero; h.x = p.x - side * Math.cos(p.yaw); h.z = p.z + side * Math.sin(p.yaw); };
// Steps tick by tick and hands every event out with the time; the barn is kept whole. `each` may stop it by answering true.
function run(sim, seconds, each = () => {}) {
  const seen = [];
  for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
    sim.step(1 / 60 + 1e-9); sim.state.barn.hp = sim.state.barn.maxHp;
    const events = sim.drainEvents(); seen.push(...events);
    if (each(sim, events)) return seen;
  }
  return seen;
}
const only = (list, ...types) => list.filter(e => types.includes(e.type));
// The whole wave is out.
const out = (sim, n) => { run(sim, 30, x => x.state.enemies.length >= n); assert.equal(sim.state.enemies.length, n); return sim; };
const front = sim => Math.max(...sim.state.enemies.map(e => e.d));
// He stands at metre 20 of the road and holds what comes until `left` of his strength is gone.
function held(sim, left = 0.5, d = 20) { put(sim, d); const seen = run(sim, 40, x => x.hold?.on && x.hold.n && x.hold.left <= left); assert.ok(sim.hold?.n, 'somebody is held'); return seen; }

test('길막: only a rested hero who stands still in an open road holds anybody', () => {
  // In the grass beside the road, or walking along it, nobody notices him.
  const beside = crowd(); put(beside, 20, HOLD.road + 0.4);
  assert.equal(only(run(beside, 22), 'holdStart').length, 0);
  assert.ok(front(beside) > 25, 'they walked past');
  const walking = crowd(); put(walking, 20);
  assert.equal(only(run(walking, 22, sim => { const h = sim.state.hero; if (sim.state.t % 1 < 0.5) sim.setMove(1, 0); else sim.setMove(-1, 0); if (Math.hypot(h.x - at(sim, 20).x, h.z - at(sim, 20).z) > 1.5) put(sim, 20); }), 'holdStart').length, 0);
  // Near the burrow and right at the door he is in nobody's way either.
  for (const d of [HOLD.mouth - 0.5, beside.road.length - HOLD.door + 0.5]) { const sim = crowd(); put(sim, d); assert.equal(only(run(sim, 40), 'holdStart').length, 0, 'metre ' + d); }
  // He stops, and after a blink the first one bumps into him.
  const sim = crowd(); put(sim, 20);
  const seen = run(sim, 30, x => x.hold?.n > 20);
  assert.equal(only(seen, 'holdStart').length, 1);
  assert.ok(sim.hold.on && sim.hold.held.length === sim.hold.n);
});

test('길막: the queue stands behind him in rows and never gets past; the heavy ones walk on through', () => {
  const sim = field([horde('ant', 'N', 60, { span: 3, delay: 1, hpScale: 500 }), { enemy: 'weasel', path: 'N', count: 3, interval: 1, delay: 4, elite: false, hpScale: 200 }, { enemy: 'snail', path: 'N', count: 2, interval: 1, delay: 2, elite: false, hpScale: 200 }]);
  put(sim, 20);
  let most = 0; const passed = new Set();
  run(sim, 30, x => {
    if (!x.hold?.on) return x.state.t > 15;
    for (const e of x.hold.held) assert.ok(e.d <= 20 - HOLD.gap + 0.05, `${e.type} at ${e.d.toFixed(2)}`);
    for (const e of x.state.enemies) if (!['ant', 'mouse'].includes(e.type)) { assert.ok(!x.hold.held.includes(e)); if (e.d > 21) passed.add(e.type); }
    most = Math.max(most, x.hold.n);
  });
  assert.ok(most >= 40, 'held ' + most);
  assert.ok(passed.has('weasel'), 'a runner does not care');
});

test('길막: stepping away topples the row for as long as he had dared, they pay double, and each body is held only once', () => {
  const times = [0.75, 0.3].map(left => {
    const sim = crowd(40), before = held(sim, left);
    assert.equal(only(before, 'holdEnd').length, 0);
    const ids = sim.hold.held.map(e => e.id), dared = 1 - sim.hold.left;
    put(sim, 20, 3);
    const end = only(run(sim, 1 / 60), 'holdEnd')[0];
    assert.deepEqual([end.over, end.n, end.ids], [false, ids.length, ids]);
    const stuns = sim.state.enemies.filter(e => ids.includes(e.id)).map(e => e.stunned);
    assert.ok(stuns.every(t => Math.abs(t - HOLD.topple * dared) < 0.1), stuns[0] + ' for ' + dared);
    assert.equal(sim.hold, null);
    // Felled in the next moments they pay twice; a body that was never held pays once.
    for (const b of sim.state.enemies) if (ids.includes(b.id)) b.hp = 0.01;
    const kill = only(run(sim, 1.5, (x, events) => only(events, 'kill').length > 0), 'kill')[0];
    assert.equal(kill.paid, HOLD.pay);
    const plain = crowd(40); put(plain, 14, 3); run(plain, 30, x => front(x) > 13); for (const c of plain.state.enemies) c.hp = 0.01;
    const one = only(run(plain, 3, (x, events) => only(events, 'kill').length > 0), 'kill')[0];
    assert.ok(!Object.hasOwn(one, 'paid'));
    assert.ok(Math.abs(kill.value - one.value * HOLD.pay) <= HOLD.pay, kill.value + ' against ' + one.value);
    // Back in the road at once he has to catch his breath, and the same bodies never stop for him again.
    put(sim, front(sim) + 2);
    run(sim, HOLD.rest + 0.6);
    put(sim, front(sim) + 3);
    run(sim, 4, x => { assert.ok(!x.hold?.held?.some(e => ids.includes(e.id))); });
    return stuns[0];
  });
  assert.ok(times[1] > times[0] * 2, 'the longer he dared the longer they lie');
});

test('길막: a passer-by who steps off at once is let go without a word and without a rest', () => {
  const sim = crowd(40); put(sim, 20);
  run(sim, 30, x => x.hold?.n >= 3);
  put(sim, 20, 3);
  const seen = run(sim, 0.3);
  assert.equal(only(seen, 'holdEnd').length, 0);
  assert.ok(sim.state.enemies.every(e => !(e.stunned > 0)));
  put(sim, front(sim) + 3);
  assert.ok(only(run(sim, 3), 'holdStart').length === 1, 'they can still be stopped');
});

test('길막: a small wobble of the thumb is still standing', () => {
  const sim = crowd(40); held(sim, 0.9);
  sim.state.hero.x += HOLD.slip * 0.5;
  assert.equal(only(run(sim, 0.2), 'holdEnd').length, 0);
  assert.ok(sim.hold.on);
});

test('길막: held too long they bowl him over: no wound to him or the barn, he walks the same moment, and they run for a while', () => {
  const sim = crowd(60); put(sim, 20);
  let end = null;
  run(sim, 40, (x, events) => { end ??= only(events, 'holdEnd')[0] ?? null; return !!end; });
  assert.deepEqual([end.over, end.late], [true, 1]);
  assert.ok(end.t > 3 && end.t < 8, 'sixty are strong: ' + end.t.toFixed(1) + ' s');
  assert.ok(sim.state.enemies.every(e => !(e.stunned > 0)));
  const h = sim.state.hero, x0 = h.x, z0 = h.z;
  sim.setMove(1, 0); run(sim, 0.3); sim.setMove(0, 0);
  assert.ok(Math.hypot(h.x - x0, h.z - z0) > 0.8, 'nothing holds HIM');
  // The fuller the road the sooner.
  const few = crowd(12); put(few, 20); let long = null;
  run(few, 60, (x, events) => { long ??= only(events, 'holdEnd')[0] ?? null; return !!long; });
  assert.ok(long.t > end.t, `${long.t} against ${end.t}`);
});

test('길막: a lost wave, a retry and a cleared stage leave nothing of it behind', () => {
  const sim = crowd(40); held(sim, 0.6);
  sim.state.barn.hp = 0.01;
  for (const e of sim.state.enemies.slice(0, 1)) { e.d = sim.road.length; }
  for (let i = 0; i < 600 && sim.state.phase !== 'lost'; i++) sim.step(1 / 60);
  assert.equal(sim.state.phase, 'lost');
  assert.ok(sim.cmd({ type: 'retry', from: 'wave' }).ok);
  assert.ok(!sim.hold?.n && sim.potAim() === null);
  assert.ok(sim.state.enemies.every(e => e.gnaw === undefined));
  const again = createSim({ seed: 7, save: sim.save() });
  assert.ok(!again.hold && !JSON.stringify(sim.save()).includes('hold"'));
});

test('꿀범벅: the preview says where the pot falls and on how many, and that is what happens', () => {
  const sim = crowd(60); sim.state.chapter = 1;
  put(sim, 22);
  run(sim, 40, x => x.potAim()?.n >= 30);
  const aim = { ...sim.potAim() };
  sim.drainEvents();
  assert.ok(sim.cmd({ type: 'honey' }).ok);
  const pot = sim.drainEvents().find(e => e.type === 'honey');
  assert.ok(Math.hypot(pot.x - aim.x, pot.z - aim.z) < 1.2 && Math.abs(pot.n - aim.n) <= 6, JSON.stringify([aim, { x: pot.x, z: pot.z, n: pot.n }]));
  const back = POT.refund.find(([n]) => pot.n >= n)[1];
  assert.equal(pot.refund, back);
  assert.ok(Math.abs(sim.state.hero.honeyCd - back) < 0.05, 'the jug is back in ' + back + ' s');
  run(sim, 0.2); assert.equal(sim.potAim(), null, 'no ring while it is empty');
});

test('꿀범벅: a pot at nobody is refused and costs nothing', () => {
  const sim = crowd(20); run(sim, 6);
  const h = sim.state.hero; h.x = 20; h.z = 20; run(sim, 0.3);
  assert.equal(sim.potAim(), null);
  const cd = h.honeyCd;
  assert.deepEqual(sim.cmd({ type: 'honey' }), { ok: false, reason: 'noTarget' });
  assert.equal(h.honeyCd, cd);
  assert.equal(sim.drainEvents().filter(e => e.type === 'honey').length, 0);
});

test('꿀범벅: a dazed leader first, then a circle of 25, then a leader', () => {
  const sim = field([{ enemy: 'boar', path: 'N', count: 1, interval: 0, delay: 0, elite: false }, horde('ant', 'N', 60, { span: 1.5, delay: 2, hpScale: 500 })]), s = sim.state;
  run(sim, 20, () => s.enemies.length > 50);
  const boss = s.enemies.find(e => e.boss), ants = s.enemies.filter(e => e.type === 'ant');
  const gather = n => { ants.forEach((e, i) => { e.d = i < n ? 20 + (i % 8) * 0.15 : 2; }); boss.d = 29; put(sim, 25); run(sim, 7 / 60, () => { boss.d = 29; }); };
  s.hero.honeyCd = 0;
  gather(0); assert.equal(sim.potAim()?.boss, true, 'alone he is the one');
  gather(40); assert.equal(sim.potAim().boss, false); assert.ok(sim.potAim().n >= POT.crowdOverBoss);
  boss.staggerT = 2; gather(40); assert.equal(sim.potAim().boss, true, 'dazed he is worth more than any crowd');
});

// Everybody at the road's end now.
const arrive = (sim, list) => { for (const e of list) e.d = sim.road.length - 0.01; };
test('문 앞 3초: an ordinary animal gnaws two seconds and then bites what it always bit; whoever finds no seat bites at once', () => {
  const sim = out(crowd(12), 12); put(sim, 5);
  const list = sim.state.enemies.slice(0, DOOR.seats + 1), plain = field([horde('mouse', 'N', 12, { span: 3, delay: 1, hpScale: 500 })], { hands: null });
  out(plain, 12); put(plain, 5); arrive(plain, plain.state.enemies.slice(0, 1));
  const usual = only(run(plain, 0.1), 'leak')[0].bite;
  arrive(sim, list);
  const bites = []; let t = 0;
  const seen = run(sim, 3, (x, events) => { t += 1 / 60; for (const e of only(events, 'leak')) bites.push([t, e.bite]); });
  assert.equal(only(seen, 'doorStart').length, DOOR.seats);
  assert.equal(bites.length, DOOR.seats + 1);
  assert.ok(bites[0][0] < 0.1, 'no seat was left for one');
  assert.ok(bites.slice(1).every(([when]) => Math.abs(when - DOOR.time) < 0.15), bites.map(b => b[0].toFixed(2)).join(' '));
  assert.ok(bites.every(([, b]) => b === usual), bites[1][1] + ' against ' + usual);
});

test('문 앞 3초: he slows them by standing there, frozen teeth do not bite, and nobody gnaws for ever', () => {
  const time = (near, frozen) => {
    const sim = out(crowd(1), 1);
    const e = sim.state.enemies[0]; arrive(sim, [e]);
    if (near) { const p = at(sim, sim.road.length); sim.state.hero.x = p.x + 1; sim.state.hero.z = p.z; } else put(sim, 5);
    let t = 0; run(sim, 10, (x, events) => { t += 1 / 60; if (frozen && x.state.enemies.includes(e)) e.frozen = 1; return only(events, 'leak').length > 0; });
    return t;
  };
  const far = time(false), near = time(true), ice = time(false, true);
  assert.ok(Math.abs(far - DOOR.time) < 0.1, 'alone ' + far);
  assert.ok(Math.abs(near - DOOR.time / DOOR.ease) < 0.15, 'beside him ' + near);
  assert.ok(Math.abs(ice - DOOR.most) < 0.15, 'frozen ' + ice);
});

test('문 앞 3초: one felled at the door is a save; the wave is not over while somebody gnaws', () => {
  const sim = out(crowd(1), 1);
  const e = sim.state.enemies[0]; arrive(sim, [e]); put(sim, 5);
  run(sim, 1);
  assert.ok(e.gnaw > 0.4 && e.gnaw < 0.6, 'half the way ' + e.gnaw);
  assert.equal(sim.state.phase, 'wave');
  e.hp = 0.01; put(sim, sim.road.length - 1.5, 2);
  const seen = run(sim, 1.5, (x, events) => only(events, 'doorSaved').length > 0), saved = only(seen, 'doorSaved')[0];
  assert.equal(only(seen, 'leak').length, 0);
  assert.ok(saved.id === e.id && saved.points > 0 && saved.boss === false);
});

test('문 앞 3초: a leader gnaws three seconds and bites by the health it has left; thrown back it keeps its time', () => {
  const bite = share => {
    const sim = field([{ enemy: 'boar', path: 'N', count: 1, interval: 0, delay: 0, elite: false }], { stagger: null }); run(sim, 20, x => x.state.enemies.some(e => e.boss));
    const boss = sim.state.enemies.find(e => e.boss); boss.hp = boss.maxHp * share; put(sim, 5); arrive(sim, [boss]);
    let t = 0; const seen = run(sim, 8, (x, events) => { t = only(events, 'doorStart').length ? 0 : t + 1 / 60; return only(events, 'leak').length > 0; });
    return [only(seen, 'leak')[0].bite, t];
  };
  const [whole, t1] = bite(1), [tired, t2] = bite(0.2);
  assert.ok(Math.abs(t1 - DOOR.boss) < 0.15 && Math.abs(t2 - DOOR.boss) < 0.15, t1 + ' ' + t2);
  assert.ok(tired < whole, `${tired} against ${whole}`);
  const sim = out(crowd(1), 1);
  const e = sim.state.enemies[0]; put(sim, 5); arrive(sim, [e]); run(sim, 1);
  e.d = sim.road.length - 2; run(sim, 0.05);
  assert.equal(e.gnaw, undefined);
  arrive(sim, [e]); run(sim, 0.05);
  assert.ok(e.gnaw < 0.55 && e.gnaw > 0.35, 'it goes on where it was: ' + e.gnaw);
});

test('손: the same hands give the same run, twice; old runs and the endless forest never meet any of it', () => {
  const once = () => { const sim = practiceSim(2, { seed: 44, skill: 'good' }), list = []; sim.cmd({ type: 'skipIntro' });
    for (let i = 0; i < 2400; i++) { if (i % 200 === 0) { const e = sim.state.enemies[0]; if (e) { sim.state.hero.x = e.x; sim.state.hero.z = e.z; } } if (i % 90 === 0) sim.cmd({ type: 'honey' }); sim.step(1 / 30); for (const e of sim.drainEvents()) list.push(e.type); }
    return JSON.stringify([sim.state.barn.hp, sim.state.money, sim.state.enemies.map(e => [e.id, e.d, e.hp]), list.length]); };
  assert.equal(once(), once());
  for (const top of [{ v6: false }, { mode: 'endless' }]) {
    const sim = createSim({ seed: 9, ...top }); sim.cmd({ type: 'skipIntro' });
    const road = routes(sim.map).get('N'), p = sampleRoute(road, 20, {}); sim.state.hero.x = p.x; sim.state.hero.z = p.z;
    for (let i = 0; i < 1500; i++) { sim.step(0.05); assert.equal(sim.hold, null); assert.equal(sim.potAim(), null); for (const e of sim.drainEvents()) assert.ok(!/^hold|^door/.test(e.type), e.type); for (const e of sim.state.enemies) assert.equal(e.gnaw, undefined); }
  }
});
