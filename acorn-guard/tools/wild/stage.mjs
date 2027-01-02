// 6.0.0 one whole stage by the careful player from a fair board, with the new things of data/v6/wild/places.js on or off (docs/V6.md section 20): is a stage still a stage with them.
//   node tools/wild/stage.mjs stage=9 [camp=winter] [seeds=1,2] [on=all|none|tiger,tree] [kind=careful] [set=tiger.hide:0.3]
// A line a run: how it ended and when, the barn, the worst wave, the leader's seconds on the field and how near it came, and every event of theirs with its number.
import { V6 } from '../../src/data/v6/index.js';
import { ENEMIES } from '../../src/data/enemies.js';
import { THINGS } from '../../src/data/v6/wild/index.js';
import { practiceSim } from '../../src/game/practice.js';
import { createSim } from '../../src/sim/index.js';
import { createPlayer } from '../v6-players.mjs';

const A = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const stage = +(A.stage ?? 4), campaign = A.camp ?? 'winter', on = A.on === 'none' ? [] : !A.on || A.on === 'all' ? THINGS : A.on.split(',');
const W = structuredClone(Object.fromEntries(THINGS.map(k => [k, V6.wild[k]])));
for (const k of THINGS) W[k].on = on.includes(k);
for (const kv of A.set?.split(',') ?? []) { const [key, v] = kv.split(':'), p = key.split('.'); let o = W; while (p.length > 1) o = o[p.shift()]; o[p[0]] = +v; }
for (const seed of (A.seeds ?? '1,2').split(',').map(Number)) {
  const set = { seed, v6: true, holdIntro: false, manualUpgrade: true, campaign, data: { V6: { ...V6, wild: { ...V6.wild, ...W } } } };
  const sim = stage > 1 ? practiceSim(stage, set) : createSim(set), s = sim.state, who = createPlayer(sim, { kind: A.kind ?? 'careful', seed });
  const seen = {}, boss = {}, lost = {}; let hp = s.barn.hp, end = 'time', t = 0;
  for (; t < 420; t += 0.1) {
    who.tick(0.1); sim.step(0.1);
    for (const e of sim.drainEvents()) if (/^(ball|plank|thread|fox|tiger|tree|ice)/.test(e.type) && !/^(plankFall|treeSit|foxShot)$/.test(e.type)) (seen[e.type] ??= []).push((e.n ?? e.birds ?? '') + (e.great ? '!' : ''));
    for (const e of s.enemies) if (ENEMIES[e.type].boss) { const b = boss[e.type] ??= { s: 0, far: 0 }; b.s += 0.1; b.far = Math.max(b.far, e.d); }
    if (s.barn.hp < hp) lost[s.wave.latestIndex + 1] = (lost[s.wave.latestIndex + 1] ?? 0) + hp - s.barn.hp;
    hp = s.barn.hp;
    if (s.phase === 'gameOver' || s.phase === 'over' || hp <= 0) { end = 'LOST'; break; }
    if (s.chapter !== stage || s.phase === 'chapterClear' || s.phase === 'victory') { end = 'kept'; break; }
  }
  console.log(`${campaign} ${stage} seed ${seed} on=${on.length === THINGS.length ? 'all' : on.join('+') || 'none'} ${end} ${t.toFixed(0)} s barn ${hp.toFixed(0)}  lost by wave ${JSON.stringify(lost, (k, v) => typeof v === 'number' ? Math.round(v) : v)}  leaders ${Object.entries(boss).map(([k, b]) => `${k} ${b.s.toFixed(0)}s/${b.far.toFixed(0)}m`).join(' ')}\n    ${Object.entries(seen).map(([k, l]) => k + (l.some(Boolean) ? '=' + l.join(',') : '×' + l.length)).join('  ')}`);
}
