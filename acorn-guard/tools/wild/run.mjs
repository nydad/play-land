// 6.0.0 a fair board and a pair of hands for each of the new things (docs/V6.md section 20): one wave of one stage, the careful player of tools/v6-players.mjs until the thing is there, then the
// script of tools/wild/<thing>.mjs. Use before any rule or number is blessed; it is a minute's work, not a gate.
//   node tools/wild/run.mjs thing=ball stage=4 wave=5 [camp=winter] [hands=ignore,plain,greedy,abuse] [seeds=1,2] [places=1] [set=ball.relay:0.2,tree.eat:4] [most=48] [trace=1] [path=N] [share=] [d=] [n=] ...
//   hands   ignore: the careful player with the thing's trigger out of reach; plain: uses it as soon as it can; greedy: waits for the better moment; abuse: does the dull thing over and over
//   places=1  the wave of data/v6/wild/places.js itself (the thing and everything that wave needs on), instead of the bare pre-set of the hands' file
// A line a run: how it ended, the barn's loss, the largest sweep, acorns, what the thing did (its events with an `n`), and what became of each horde (killed/count, far: how far its first got).
import { V6, tablesOf } from '../../src/data/v6/index.js';
import { THINGS } from '../../src/data/v6/wild/index.js';
import { CAMPAIGNS } from '../../src/data/campaigns.js';
import { practiceSim } from '../../src/game/practice.js';
import { createSim } from '../../src/sim/index.js';
import { createPlayer } from '../v6-players.mjs';
import { kitFor } from './kit.mjs';

const A = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const thing = A.thing ?? 'ball', stage = +(A.stage ?? 4), wave = +(A.wave ?? 5), camp = A.camp ?? 'winter', seeds = (A.seeds ?? '1,2').split(',').map(Number), modes = (A.hands ?? 'ignore,plain,greedy').split(',');
const { hand } = await import(`./${thing}.mjs`);
// Practice starts a stage at its first wave, so the wave under test is laid there with its own ramp; stage 1 has no practice board and plays up to it.
const live = stage === 1 ? wave : 1, local = live - 1;
// ---- the rule set ----
function rulesFor(mode) {
  const W = structuredClone(Object.fromEntries(THINGS.map(k => [k, V6.wild[k]]))), put = kv => { const [key, v] = kv.split(':'), p = key.split('.'); let o = W; while (p.length > 1) o = o[p.shift()]; o[p[0]] = +v; };
  const place = A.places ? V6.wild.places[camp][stage]?.[wave] : null;
  if (A.places && !place) throw new Error('no place at stage ' + stage + ' wave ' + wave);
  for (const k of [thing, ...(place?.needs ?? []), ...(A.on ? A.on.split(',') : [])]) W[k].on = true;
  if (A.set) A.set.split(',').forEach(put);
  if (mode === 'ignore') hand.ignore.split(',').forEach(put);
  const pre = place ? null : hand.pre(A, stage), ramp = V6.threat.ramp[camp];
  const own = tablesOf({ ...V6, wild: undefined, overlay: { winter: {}, spring: {} }, threat: { ...V6.threat, ramp: { winter: null, spring: null } } }, camp, CAMPAIGNS[camp].data).WAVES[stage - 1][wave - 1].groups;
  const level = ramp ? ramp.hp[wave - 1] / ramp.hp[local] : 1, base = own.filter(g => g.enemy !== 'tiger' && !['boar', 'moleking', 'crowking', 'kingbeetle'].includes(g.enemy)).map(g => ({ ...g, hpScale: (g.hpScale ?? 1) * level }));
  const row = { ...(place ?? {}), needs: undefined, replace: place?.replace ?? base, count: +(A.count ?? place?.count ?? 0.6), add: place?.add ?? pre.add, pin: true };
  const spots = place ? (V6.wild.places[camp][stage].spots ?? []).filter(q => q.waves.includes(wave)) : pre.spots ?? [];
  const places = { winter: {}, spring: {}, [camp]: { [stage]: { spots: spots.map(q => ({ ...q, waves: [live] })) } } };
  return { ...V6, wild: { ...W, places }, overlay: { ...V6.overlay, [camp]: { ...V6.overlay[camp], [stage]: { ...V6.overlay[camp][stage], [live]: row } } } };
}
for (const mode of modes) for (const seed of seeds) {
  const data = rulesFor(mode), set = { manualUpgrade: true, nearTowers: true, holdIntro: true, autoBuild: false, skill: 'good', campaign: camp, v6: true, seed, data: { V6: data } };
  const sim = stage > 1 ? practiceSim(stage, set) : createSim(set), s = sim.state, H = s.hero, who = createPlayer(sim, { kind: 'careful', seed }), first = stage === 1 ? 1 : s.wave.next;
  const kit = kitFor(sim, data.wild, A);
  let t0 = null, barn0 = 0, cash = 0, out = null, hordeT = null, end = 'time', sweep = 0; const log = [], WORD = /^(ball|plank|thread|fox|tiger|tree|ice)/;
  for (let i = 0; i < 6000; i++) {
    if (['lost', 'victory', 'chapterClear'].includes(s.phase)) { end = s.phase; break; }
    const on = s.wave.latest >= first + local && !(stage === 1 && s.wave.latestIndex !== local);
    if (on && t0 === null && s.phase === 'wave') { t0 = s.t; barn0 = s.barn.hp; cash = sim.income; }
    let mine = false;
    if (on && s.phase === 'wave' && mode !== 'ignore') mine = (mode === 'abuse' ? hand.abuse(kit) : hand.play(kit, mode === 'greedy')) !== false;
    if (!mine || s.phase === 'perk') who.tick(0.1); else if (i % 4 === 0 && H.logPreview?.count >= 12) sim.cmd({ type: 'ult' });
    sim.step(0.1);
    for (const e of sim.drainEvents()) if (on) {
      const t = (s.t - t0).toFixed(0);
      if (e.type === 'hordeStart') hordeT ??= s.t;
      if (e.type === 'sweep') sweep = Math.max(sweep, e.n ?? e.count ?? 0);
      if (WORD.test(e.type) && !['plankFall', 'foxShot', 'treeSit', 'treeRustle'].includes(e.type)) log.push(t + e.type + (e.n !== undefined ? '=' + e.n : '') + (e.great ? '!' : '') + (e.type === 'ballDrop' ? ':' + e.by : '') + (e.birds !== undefined ? '=' + e.birds + '/' + e.hits : '') + (e.felled ? 'x' + e.felled : '') + (e.flung ? '>' + e.flung : ''));
      if (e.type === 'foxShot') (out ??= { towers: 0, animals: 0 })[e.tower ? 'towers' : 'animals']++;
      if (e.type === 'hordeSwept') log.push('[' + e.enemy + ' ' + e.killed + '/' + e.count + ' far ' + e.far.toFixed(2) + ' burst ' + e.burst + ']');
    }
    if (A.trace && on && i % 5 === 0) console.log((s.t - t0).toFixed(1), 'hero', H.x.toFixed(1), H.z.toFixed(1), 'v' + H.speed.toFixed(1), 'hold', sim.hold?.n ?? '-', JSON.stringify(s.wild ?? {}).slice(0, 260), 'alive', s.enemies.length, 'barn', s.barn.hp.toFixed(0));
    if (t0 !== null && !s.wave.running.some(r => r.globalIndex === first + local) && s.t > t0 + 3) { end = 'wave over'; break; }
    if (t0 !== null && s.t > t0 + +(A.most ?? 48)) break;
  }
  console.log(mode.padEnd(7), 'seed', seed, end.padEnd(9), (s.t - t0).toFixed(0) + ' s', 'barn', (s.barn.hp - barn0).toFixed(0).padStart(4), 'sweep', String(sweep || s.sweep?.best || 0).padStart(3), 'acorns', Math.round(sim.income - cash),
    kit.pots.length ? 'pots ' + kit.pots : '', out ? JSON.stringify(out) : '', '\n   ', log.join(' '), s.hordes?.length ? '\n    hordes ' + s.hordes.map(h => h.enemy + (h.trick ? '(' + h.trick + ')' : '') + ' ' + h.killed + '/' + h.count + (h.leaked ? ' in ' + h.leaked : '')).join(', ') : '');
}
