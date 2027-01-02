// 6.0.0 the gates of the new rules (docs/V6.md): the scripted people of tools/v6-players.mjs play NEW story runs and the directive's numbers are read off them.
//   node tools/v6-gates.mjs --only=careful --seed0=1            one gate (about a minute on 2 workers)
//   node tools/v6-gates.mjs                                     all of them, one after the other
//   --only=a,b      gates: careless stuck two six mono careful boards cards late load story pairs stand nocannon slack
//   --seed0=N       the first seed of the block (default 1). 1-8999 are for tuning; 9000 and up are the fresh seeds of a final report: never tune on them
//   --runs=N        runs (careless, careful) or runs per row (two, mono, boards, cards, late) instead of the gate's own number
//   --last=N        the careful gate stops after stage N (default 5)
//   --workers=N     worker threads (default 2; AG_WORKERS too). Runs are remembered and take turns with every other gate tool on the machine: tools/sim-pool.mjs
//   --branches=sling:A,hive:B   only these boards in the mono gate
//   --cards=a,b     only these cards in the cards gate (the whole list of 33 takes several minutes)
//   --hoard         the careless player of the first 6.0.0 gates, who shrugs at a full purse one time in three
//   --block         the same people, but they know the 길막 and use it on every horde they can reach (docs/V6.md section 14)
//   --campaign=spring, --v4 (the same people on 4.0.0's rules), --tables=/abs/file.mjs (its default export is laid over the rule set: try a table without
//   editing it), --json=/abs/out.json (every run's row)
// "Clears" counts retries of the lost wave (as the game offers them): 1 a stage for the careless (6 in `stuck`), 2 for everyone else.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { practiceSim } from '../src/game/practice.js';
import { routes } from '../src/sim/world.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { V6 } from '../src/data/v6/index.js';
import { horde } from '../src/data/v6/waves.js';
import { createPlayer } from './v6-players.mjs';
import { everyTurn, memory, turn } from './sim-pool.mjs';

// Fair boards of 2부 (practiceSim rehearses 1부 only): each stage's opening save of a careful run whose barn never falls. Written by the gate `springboards`.
const BOARDS = new URL('./v6-spring-boards.json.gz', import.meta.url);
const boardSets = new Map();
function springBoard(path, k, stage) {
  if (!boardSets.has(path)) boardSets.set(path, JSON.parse(gunzipSync(readFileSync(path ? pathToFileURL(path) : BOARDS))));
  // (a run that never got to this stage has no board of it: the next one's is played)
  const sets = boardSets.get(path).filter(set => set.boards[stage]);
  if (!sets.length) throw Error(`no spring board of stage ${stage}: write them again with --only=springboards`);
  return structuredClone(sets[k % sets.length].boards[stage]);
}
const SETTINGS = { manualUpgrade: true, nearTowers: true, holdIntro: true, autoBuild: false };
// One run: { kind, seed, last, retries, plan?, from? (a practice board), card? (owned from the start), randomCards?, campaign?, v4?, tables? }.
async function play(job) {
  const over = job.tables ? (await import(pathToFileURL(job.tables).href)).default : null;
  const options = { ...SETTINGS, seed: job.seed, campaign: job.campaign ?? 'winter', v6: !job.v4, skill: 'good', data: over && !job.v4 ? { V6: over } : null };
  let sim = job.board !== undefined ? createSim({ ...options, save: springBoard(job.boards, job.board, job.from) })
    : job.from > 1 ? practiceSim(job.from, options) : createSim(options);
  if (job.card) {
    const save = structuredClone(sim.save());
    for (const cp of Object.values(save.checkpoints)) if (cp) cp.perks.owned = [{ id: job.card, stacks: 1 }];
    sim = createSim({ ...options, save });
  }
  const s = sim.state; let who = createPlayer(sim, job), stands = false; const length = routes(sim.map), stages = [];
  const row = { kind: job.kind, seed: job.seed, label: job.label, stages, firstAwaken: null, firstCard: null, cleared: (job.from ?? 1) - 1 };
  const recent = [];
  let st = null, clock = 0;
  const left = new Map();   // leader id -> the health it was last seen with (0..1)
  const open = () => { st = { stage: s.chapter, lost: 0, lostAt: [], ordinary: 0, boss: 0, reach: {}, sweep: 0, fights: [], t0: clock, minutes: 0 }; stages.push(st); };
  open();
  for (let i = 0; i < 60000; i++) {
    if (s.phase === 'lost') {
      st.lost++; st.lostAt.push(s.wave.latestIndex + 1);
      if (st.lost > (stands ? 0 : job.retries)) { st.fail = true; break; }
      sim.cmd({ type: 'retry', from: 'wave' });
    }
    if (s.phase === 'chapterClear' || s.phase === 'victory') {
      if (st.ended) st.mop = Math.round(clock - st.ended);
      st.minutes = +((clock - st.t0) / 60).toFixed(2); st.barn = Math.round(s.barn.hp); st.towers = s.towers.length; st.families = new Set(s.towers.map(t => t.type)).size;
      st.board = s.towers.map(t => t.type + t.level + (t.branch ?? '') + (t.starUps.length ? '*' + t.starUps.length : '')).join(' '); st.money = s.money; st.owed = s.perks.pending ?? 0;
      row.cleared = s.chapter;
      if (s.chapter >= job.last || s.phase === 'victory' || s.run.waitFor) break;
      while (s.phase === 'perk' || s.phase === 'chapterClear') { who.tick(0.1); if (s.phase === 'chapterIntro') break; }
      if (job.keep) s.barn.hp = s.barn.maxHp;
      if (job.keep && s.chapter >= 6) (row.boards ??= {})[s.chapter] = sim.save();
      open(); continue;
    }
    if (job.keep && s.barn.hp > 0) s.barn.hp = 1e6;   // (many at the door bite at once: full health alone is not enough)
    // stand: a good player who builds as ever and puts the phone down when the third wave of this stage has come.
    if (job.stand === s.chapter && !stands && s.wave.latestIndex >= 2) { stands = true; sim.setMove(0, 0); who = createPlayer(sim, { ...job, kind: 'off' }); }
    who.tick(0.1);
    const steps = sim.step(0.1); clock += steps / 60;
    st.sweep = Math.max(st.sweep, sim.sweepBest);
    if (s.stats.picks.length >= 3) row.third ??= Math.round(clock);
    for (const b of s.bosses) if (!s.enemies.find(e => e.id === b.id)?.visit) left.set(b.id, b.hp / b.maxHp);
    const wave = s.wave.latestIndex + 1;
    // The last fight: how long a leader walks with nothing falling around him (20 s with fewer than five kills), and what is left to do once the last one fell.
    if (!s.wave.next && s.bosses.length) { st.duel = (st.duel ?? 0) + steps / 60; st.ended = clock; while (recent.length && recent[0] < clock - 20) recent.shift(); if (st.duel > 20 && recent.length < 5) st.quiet = (st.quiet ?? 0) + steps / 60; }
    if (i % 3 === 0) for (const e of s.enemies) if (!e.boss && e.type !== 'toad') { const f = e.d / (length.get(e.pathId)?.length ?? 100); if (f > (st.reach[wave] ?? 0)) st.reach[wave] = +f.toFixed(2); }
    for (const e of sim.drainEvents()) {
      // Every leader's end: felled, or at the door with this share of its health. `wave` counts in the run; `go` is the try at that wave (0 the first).
      if ((e.type === 'kill' && e.boss && !e.decoy) || e.type === 'bossLeak') st.fights.push({ enemy: e.enemy, wave: s.wave.latest, last: s.wave.latestIndex + 1, go: st.lost, left: e.type === 'kill' ? 0 : +(left.get(e.id) ?? 1).toFixed(2), bite: e.bite ?? 0, t: Math.round(clock) });
      if (e.type === 'leak') st[ENEMIES[e.enemy].boss ? 'boss' : 'ordinary'] += e.bite;
      else if (e.type === 'starRoll' && e.awaken) row.firstAwaken ??= { stage: s.chapter, wave, t: Math.round(clock) };
      else if (e.type === 'perkOffer') row.firstCard ??= { stage: s.chapter, wave, t: Math.round(clock) };
      else if (e.type === 'bossStagger') st.staggers = (st.staggers ?? 0) + 1;
      else if (e.type === 'build') st.builds = (st.builds ?? 0) + 1;
      // story (docs/V6.md section 13): every mass from its first fall to its last, the gifts, the forms, the cards' moments. dur: s from its first body to its end.
      else if (e.type === 'hordeStart') (row.born ??= {})[e.id] = s.t;
      else if (e.type === 'dustOpen') (row.pops ??= []).push(e.by);
      else if (e.type === 'hordeSwept') (st.masses ??= []).push({ wave: (e.wave - 1) % 6 + 1, enemy: e.enemy, count: e.count, leaked: e.leaked, time: +e.time.toFixed(1), dur: +(s.t - (row.born?.[e.id] ?? s.t)).toFixed(1), far: +(e.far ?? 0).toFixed(2), burst: e.burst ?? 0, go: st.lost });
      else if (e.type === 'sweepGift') { row.gifts = (row.gifts ?? 0) + 1; if (s.enemies.some(o => !o.decoy && o.type !== 'toad' && o.hp > 0 && (o.boss || (length.get(o.pathId)?.length ?? 100) - o.d < 14))) row.badGifts = (row.badGifts ?? 0) + 1; }
      else if (e.type === 'formMade') (row.forms ??= []).push({ stage: s.chapter, t: Math.round(clock), card: e.card });
      else if (e.type === 'cardEffect') st.effects = (st.effects ?? 0) + 1;
      // hands: what the player's own hands did (docs/V6.md section 14).
      else if (e.type === 'holdEnd') { (st.holds ??= []).push(e.peak); if (e.over) st.overs = (st.overs ?? 0) + 1; }
      else if (e.type === 'honey') { (st.pots ??= []).push(e.hits); if (e.dazed) st.dazed = (st.dazed ?? 0) + 1; }
      else if (e.type === 'doorSaved') st.saved = (st.saved ?? 0) + e.points;
      if (e.type === 'kill' && !e.decoy) recent.push(clock);
      if (e.type === 'kill') { st.income = (st.income ?? 0) + e.value; if (e.paid) st.extra = (st.extra ?? 0) + e.value / 2; }
    }
  }
  if (!st.minutes) st.minutes = +((clock - st.t0) / 60).toFixed(2);
  row.share = {}; for (const t of s.towers) row.share[t.type] = Math.round((row.share[t.type] ?? 0) + t.dmgDealt);
  row.families = [...new Set(s.towers.map(t => t.type))]; row.picks = [...s.stats.picks];
  return row;
}
// Sim work per tick: a 250-animal horde on a stage 4 board against 4.0.0's own busiest second (stage 8's finale on its practice board).
// Each worker plays both fields once before it measures (the first field of a fresh engine pays for its compiling) and counts CPU time, not the clock.
let warm = false;
async function load(job) {
  if (!warm) { warm = true; await load({ ...job, heavy: false }); await load({ ...job, heavy: true }); }
  const field = job.heavy ? { V6: { ...V6, overlay: { winter: { 4: { 1: { replace: ['N', 'E', 'W', 'S'].map((p, i) => horde(i % 2 ? 'ant' : 'mouse', p, 63, { span: 1.2, delay: 3, hpScale: 400 })) } } }, spring: {} } } } : null;
  const sim = practiceSim(job.heavy ? 4 : 8, { ...SETTINGS, seed: job.seed, skill: 'good', v6: !!job.heavy, data: field }), s = sim.state, who = createPlayer(sim, { seed: job.seed });
  sim.cmd({ type: 'skipIntro' });
  const rows = [];
  for (let i = 0; i < (job.heavy ? 600 : 3000) && s.phase !== 'lost'; i++) {
    who.tick(0.1);
    const t = process.cpuUsage().user; sim.step(0.1); rows.push([s.enemies.length, (process.cpuUsage().user - t) / 6000]); sim.drainEvents();
  }
  const most = Math.max(...rows.slice(50).map(r => r[0])), busy = rows.slice(50).filter(r => r[0] >= most * 0.85).map(r => r[1]).sort((a, b) => a - b);
  return { kind: 'load', heavy: !!job.heavy, seed: job.seed, animals: most, ms: busy.reduce((n, v) => n + v, 0) / busy.length };
}

if (!isMainThread) {
  parentPort.on('message', async job => { try { parentPort.postMessage({ i: job.i, row: await (job.load ? load(job) : play(job)) }); } catch (error) { parentPort.postMessage({ i: job.i, error: error.stack }); } });
} else {
  const opts = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : true]; }));
  const workers = Math.max(1, Number(opts.workers ?? process.env.AG_WORKERS ?? 2)), seed0 = Number(opts.seed0 ?? 1), N = Number(opts.runs) || 0;
  const common = { campaign: opts.campaign ?? 'winter', ...(opts.hoard && { hoard: true }), ...(opts.block && { block: true }), ...(opts.v4 && { v4: true }), ...(opts.tables && { tables: opts.tables }) };
  // What was played before on these very rules is not played again, and a run waits for its turn on the machine (tools/sim-pool.mjs).
  const seen = memory(play.toString(), opts.tables ? [opts.tables] : []);
  async function batch(jobs, pool = workers) {
    const rows = new Array(jobs.length), todo = [];
    jobs.forEach((job, i) => { const full = { ...common, ...job, i }, row = job.load || job.keep || job.boards ? null : seen.get(full); if (row) rows[i] = row; else todo.push(full); });
    if (todo.length < jobs.length) console.log(`  (${jobs.length - todo.length} of ${jobs.length} runs remembered)`);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(pool, todo.length) }, async () => {
      const worker = new Worker(new URL(import.meta.url), { workerData });
      try {
        while (next < todo.length) {
          const give = await (todo[next]?.load ? everyTurn : turn)(), job = todo[next++];
          try {
            if (!job) break;
            const m = await new Promise((resolve, reject) => { worker.once('message', resolve); worker.once('error', reject); worker.postMessage(job); });
            if (m.error) throw Error(m.error);
            rows[job.i] = m.row; if (!job.load && !job.keep && !job.boards) seen.set(job, m.row);
          } finally { give(); }
        }
      } finally { worker.terminate(); }
    }));
    return rows;
  }
  const seeds = n => Array.from({ length: n }, (_, i) => seed0 + i), median = list => { const v = [...list].sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : NaN; };
  const pct = (n, of) => of ? Math.round(100 * n / of) + '%' : '-', say = (ok, text) => { console.log((ok === null ? '  info  ' : ok ? '  PASS  ' : '  FAIL  ') + text); if (ok === false) process.exitCode = 1; };
  const failed = rows => rows.filter(r => r.stages.at(-1).fail).map(r => r.stages.at(-1).stage + '-' + r.stages.at(-1).lostAt.at(-1)).join(' ');
  const everything = {};
  // A fixed sample of boards for a block of seeds (an lcg of its own, so a block always means the same boards).
  const picker = seed => { let r = (Math.imul(seed, 2654435761) ^ 0x6a09) >>> 0; const f = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < 6; i++) f(); return f; };
  function perStage(rows) {
    for (let st = 1; st <= 20; st++) {
      const all = rows.flatMap(r => r.stages.filter(x => x.stage === st)), won = all.filter(x => !x.fail);
      if (!all.length) continue;
      const loss = all.reduce((n, x) => n + x.ordinary, 0), boss = all.reduce((n, x) => n + x.boss, 0), reach = all.map(x => median([3, 4, 5, 6].filter(w => x.reach[w]).map(w => x.reach[w]))).filter(Number.isFinite);
      say(null, `stage ${st}: ${won.length}/${all.length} clear, lost waves ${all.reduce((n, x) => n + x.lost, 0)}, barn median ${median(won.map(x => x.barn))}, ordinary share of loss ${pct(loss, loss + boss)}`+
        ` (${(loss / all.length).toFixed(1)} a run), furthest animal w3-6 ${Math.round(100 * median(reach))}%, sweep ${median(all.map(x => x.sweep))} (max ${Math.max(...all.map(x => x.sweep))}), `+
        `${median(all.map(x => x.minutes))} min, towers ${median(won.map(x => x.towers))}, families ${median(won.map(x => x.families))}, purse left ${median(won.map(x => x.money))}`);
      const holds = all.flatMap(x => x.holds ?? []), pots = all.flatMap(x => x.pots ?? []), sum = k => all.reduce((n, x) => n + (x[k] ?? 0), 0);
      say(null, `stage ${st} hands: ${(holds.length / all.length).toFixed(1)} holds a run (peak median ${median(holds)}, best of a run ${median(all.map(x => Math.max(0, ...(x.holds ?? []))))}, bowled over ${sum('overs')}), pots ${(pots.length / all.length).toFixed(1)}`+
        ` (on nobody ${pots.filter(n => !n).length}, on 20 and more ${pct(pots.filter(n => n >= 20).length, pots.length)}), saved at the door ${(sum('saved') / all.length).toFixed(1)}, held bodies' extra acorns ${pct(sum('extra'), sum('income') - sum('extra'))}`);
    }
  }
  // The last fight of a stage: the leaders of its last wave, at the first try. Felled only if every one of them fell.
  const finalOf = st => common.campaign === 'spring' && st === 1 ? 5 : 6;
  const lastFights = (rows, st) => rows.flatMap(r => r.stages.filter(x => x.stage === st).map(x => { const f = x.fights.filter(y => y.last === finalOf(st)), go = Math.min(...f.map(y => y.go)); return f.filter(y => y.go === go); })).filter(f => f.length);
  function bosses(rows, stages, low, high) {
    const fights = stages.flatMap(st => lastFights(rows, st)), felled = fights.filter(f => f.every(y => !y.left)).length, k = felled / Math.max(1, fights.length);
    say(k >= low && k <= high, `bosses felled at the first try, stages ${stages[0]}-${stages.at(-1)}: ${pct(felled, fights.length)} of ${fights.length} last fights (want ${low ? Math.round(100 * low) + '-' : 'at most '}${Math.round(100 * high)}%)`);
    for (let st = 1; st <= 20; st++) {
      const mine = lastFights(rows, st), reached = mine.filter(f => f.some(y => y.left)).map(f => Math.max(...f.map(y => y.left)));
      if (mine.length) say(null, `stage ${st} boss: felled ${mine.length - reached.length}/${mine.length}, health left at the door ${reached.length ? Math.round(100 * median(reached)) + '% (median)' : '-'}, bite ${reached.length ? median(mine.filter(f => f.some(y => y.left)).map(f => f.reduce((n, y) => n + y.bite, 0))).toFixed(0) : '-'}`);
    }
  }
  // How much of what the towers did each family did, over these runs (the towers that stood at the end), and the last fights' empty minutes.
  const shares = rows => { const list = rows.map(r => { const all = Object.values(r.share).reduce((a, b) => a + b, 0) || 1; return Object.entries(r.share).map(([f, v]) => [f, v / all]).sort((a, b) => b[1] - a[1]); });
    return TOWER_ORDER.map(f => f + ' ' + pct(median(list.map(l => l.find(x => x[0] === f)?.[1] ?? 0)), 1)).join(', ') + ' · the first family of a run, median ' + pct(median(list.map(l => l[0]?.[1] ?? 0)), 1); };
  const finales = rows => { const x = rows.flatMap(r => r.stages.filter(s => s.duel)); return `last fights: ${median(x.map(s => Math.round(s.duel)))} s with a leader out (longest ${Math.max(...x.map(s => Math.round(s.duel)))}), of them empty ${median(x.map(s => Math.round(s.quiet ?? 0)))} s (most ${Math.max(...x.map(s => Math.round(s.quiet ?? 0)))}), after the last leader ${median(x.filter(s => s.mop !== undefined).map(s => s.mop))} s (most ${Math.max(...x.filter(s => s.mop !== undefined).map(s => s.mop))})`; };
  const GATES = {
    async stand() {
      // A good player who stops in the third wave of stage 2, 3, 4 or 5: what stands must not be enough.
      const from = opts.stages ? String(opts.stages).split(',').map(Number) : [2, 3, 4, 5];
      const rows = await batch(from.flatMap(st => seeds(N || 5).map(seed => ({ kind: 'careful', seed, last: st, stand: st, retries: 4, label: 'stands in ' + st })))), fell = [];
      for (const st of from) { const mine = rows.filter(r => r.label === 'stands in ' + st && r.stages.at(-1).stage === st), lost = mine.filter(r => r.stages.at(-1).fail); fell.push([lost.length, mine.length]);
        say(null, `stands still from wave 3 of stage ${st}: loses ${lost.length}/${mine.length}, at wave ${lost.map(r => r.stages.at(-1).lostAt.at(-1)).join(' ') || '-'}, barn of the others ${mine.filter(r => !lost.includes(r)).map(r => r.stages.at(-1).barn).join(' ') || '-'}`); }
      const a = fell.reduce((n, x) => n + x[0], 0), b = fell.reduce((n, x) => n + x[1], 0);
      say(a / b >= 0.7, `a good board without hands from wave 3 loses: ${pct(a, b)} (want at least 70%)`); return rows;
    },
    async nocannon() {
      const last = Number(opts.last ?? 12), rows = await batch(seeds(N || 4).map(seed => ({ kind: 'careful', seed, last, retries: 2, plan: { families: TOWER_ORDER.filter(f => f !== 'cannon') } })));
      say(median(rows.map(r => r.cleared)) >= last, `careful without one cannon reaches, median: stage ${median(rows.map(r => r.cleared))} (want ${last}), ${rows.map(r => r.cleared).join(' ')}`);
      say(null, shares(rows)); say(null, 'fell at: ' + failed(rows)); return rows;
    },
    async slack() {
      // The careless player in the late stages, from the fair boards, two retries: about half must fall.
      const spring = common.campaign === 'spring', stages = opts.stages ? String(opts.stages).split(',').map(Number) : spring ? [8, 10, 12, 14, 16] : [10, 12, 14, 16, 18, 20];
      const rows = await batch(stages.flatMap(st => seeds(N || 4).map((seed, k) => ({ kind: 'careless', seed, label: '' + st, from: st, last: st, retries: 2, ...(spring && { board: k, boards: opts.boards ?? '' }) }))));
      const fell = rows.filter(r => r.cleared < r.stages[0].stage);
      say(fell.length / rows.length >= 0.35 && fell.length / rows.length <= 0.7, `careless falls in the late stages: ${pct(fell.length, rows.length)} (want 35-70%), lost waves a stage ${(rows.reduce((n, r) => n + r.stages[0].lost, 0) / rows.length).toFixed(2)}`);
      for (const st of stages) say(null, `stage ${st}: falls ${fell.filter(r => r.label === '' + st).length}/${N || 4}, lost waves ${rows.filter(r => r.label === '' + st).map(r => r.stages[0].lost).join(' ')}`);
      return rows;
    },
    async careless() {
      const rows = await batch(seeds(N || 30).map(seed => ({ kind: 'careless', seed, last: 3, retries: 1 })));
      const one = rows.filter(r => r.cleared >= 1).length, clean = rows.filter(r => r.stages[0].lost === 0).length, three = rows.filter(r => r.cleared >= 3).length, n = rows.length;
      say(one / n >= 0.6 && one / n <= 0.85, `careless clears stage 1: ${pct(one, n)} (want 60-85%; ${pct(clean, n)} without a retry)`);
      say(three / n <= 0.25, `careless clears stages 1-3: ${pct(three, n)} (want at most 25%)`);
      const two = rows.filter(r => r.cleared >= 2).length;
      say(two / Math.max(1, one) >= 0.15 && two / Math.max(1, one) <= 0.45, `careless clears stage 2 after stage 1: ${pct(two, one)} (want 15-45%: a step, not a wall)`);
      bosses(rows, [1, 2, 3], 0, 0.25);
      say(null, 'fell at: ' + failed(rows)); perStage(rows); return rows;
    },
    async stuck() {
      // The same lazy player who does not give up: six retries a stage, with the supply each of them brings.
      const rows = await batch(seeds(N || 12).map(seed => ({ kind: 'careless', seed, last: 2, retries: 6 }))), n = rows.length, held = rows.filter(r => r.cleared >= 2);
      say(held.length / n >= 0.6, `careless clears stage 2 within six retries a stage: ${pct(held.length, n)} (want at least 60%), lost waves of stage 2 ${rows.filter(r => r.stages[1]).map(r => r.stages[1].lost).join(' ')}`);
      perStage(rows); return rows;
    },
    async two() {
      const pairs = ['sling:B+cannon:A', 'sling:B+cannon:B', 'mirror:B+cannon:A', 'hive:A+cannon:A', 'dandelion:A+trap:B', 'hive:B+mirror:B'], jobs = [];
      for (const label of pairs) for (const seed of seeds(N || 4)) jobs.push({ kind: 'careful', seed, label, last: 3, retries: 2, plan: { families: label.split('+'), maxTowers: 2, once: true } });
      const rows = await batch(jobs), n = rows.length, by2 = rows.filter(r => r.cleared < 2).length, by3 = rows.filter(r => r.cleared < 3).length;
      say(by3 / n >= 0.9, `two towers for ever fall by stage 3: ${pct(by3, n)} (want at least 90%), by stage 2: ${pct(by2, n)}`);
      for (const label of pairs) say(null, `${label}: cleared ${rows.filter(r => r.label === label).map(r => r.cleared).join(' ')}`);
      return rows;
    },
    async six() {
      // Six good towers and never a seventh (any families): fine through stage 3, short of stage 5 more often than not (G1: 8-10 towers by stage 4).
      const rows = await batch(seeds(N || 10).map(seed => ({ kind: 'careful', seed, last: 5, retries: 2, plan: { maxTowers: 6 } }))), n = rows.length, held = rows.filter(r => r.cleared >= 5).length;
      say(held / n <= 0.5, `six towers for ever clear stages 1-5: ${pct(held, n)} (want at most 50%), cleared ${rows.map(r => r.cleared).join(' ')}`);
      return rows;
    },
    async mono() {
      const jobs = [];
      for (const f of TOWER_ORDER) for (const b of ['A', 'B']) if (!opts.branches || opts.branches.split(',').includes(f + ':' + b)) for (const seed of seeds(N || 2)) jobs.push({ kind: 'careful', seed, label: f + ':' + b, last: 3, retries: 2, plan: { families: [f + ':' + b] } });
      const rows = await batch(jobs), held = rows.filter(r => r.cleared >= 3);
      say(held.length === 0, `single families that clear stage 3: ${held.length}/${rows.length} (want none) ${[...new Set(held.map(r => r.label))].join(' ')}`);
      for (const label of new Set(rows.map(r => r.label))) say(null, `${label}: cleared ${rows.filter(r => r.label === label).map(r => r.cleared).join(' ')}`);
      return rows;
    },
    async careful() {
      const rows = await batch(seeds(N || 20).map(seed => ({ kind: 'careful', seed, last: Number(opts.last ?? 5), retries: 2 }))), n = rows.length;
      const won = rows.filter(r => r.cleared >= Number(opts.last ?? 5)), clears = rows.flatMap(r => r.stages.filter(x => !x.fail)), barn = median(clears.map(x => x.barn));
      say(won.length / n >= 0.8, `careful clears stages 1-5: ${pct(won.length, n)} (want at least 80%)`);
      say(barn >= 35 && barn <= 85, `careful median barn at a clear: ${barn} (want 35-85)`);
      const late = rows.flatMap(r => r.stages.filter(x => x.stage >= 2)), loss = late.reduce((a, x) => a + x.ordinary, 0), all = loss + late.reduce((a, x) => a + x.boss, 0);
      const cost = loss / Math.max(1, late.length);
      say(cost >= 10 && cost <= 30, `ordinary animals cost ${cost.toFixed(1)} barn a stage over stages 2-5 (want 10-30), ${pct(loss, all)} of all loss`);
      const reach = median(rows.flatMap(r => r.stages.flatMap(x => [3, 4, 5, 6].filter(w => x.reach[w]).map(w => x.reach[w]))));
      say(reach >= 0.65 && reach <= 0.85, `front animal of waves 3-6, median: ${Math.round(100 * reach)}% of the road (want 65-85%)`);
      const sweep = st => median(rows.flatMap(r => r.stages.filter(x => x.stage === st).map(x => x.sweep)));
      say(sweep(1) >= 20, `largest sweep in stage 1, median: ${sweep(1)} (want 20)`); say(sweep(4) >= 40, `largest sweep in stage 4, median: ${sweep(4)} (want 40)`);
      const woke = median(rows.map(r => r.firstAwaken ? (r.firstAwaken.stage - 1) * 6 + r.firstAwaken.wave : 999)), at = median(rows.map(r => r.firstAwaken?.t ?? 99999));
      say(woke <= 6, `first awakening, median: wave ${woke} of the run at ${at === 99999 ? '-' : (at / 60).toFixed(1) + ' min'} (want by stage 1 wave 6)`);
      const card = median(rows.map(r => r.firstCard ? (r.firstCard.stage - 1) * 6 + r.firstCard.wave : 999));
      say(card < 3, `first card offer, median: after wave ${card} (want before wave 3)`);
      const minutes = median(clears.map(x => x.minutes)); say(minutes >= 3 && minutes <= 5, `minutes a stage, median: ${minutes} (want 3-5)`);
      bosses(rows, [1, 2, 3], 0.55, 0.75);
      say(null, shares(rows)); say(null, finales(rows));
      say(null, 'fell at: ' + failed(rows)); perStage(rows); return rows;
    },
    async boards() {
      const jobs = [], f = picker(seed0), boards = new Map();
      while (boards.size < 24) {
        const pool = [...TOWER_ORDER], fams = [];
        while (fams.length < 4) fams.push(pool.splice(Math.floor(f() * pool.length), 1)[0]);
        const key = fams.sort((a, b) => TOWER_ORDER.indexOf(a) - TOWER_ORDER.indexOf(b)).join('+');
        if (!boards.has(key)) boards.set(key, fams);
      }
      // No branch letters: the player grows each family the way the board asks for.
      for (const [label, families] of boards) for (const seed of seeds(N || 1)) jobs.push({ kind: 'careful', seed, label, last: 4, retries: 2, plan: { families } });
      const rows = await batch(jobs), wins = [...boards.keys()].filter(b => { const r = rows.filter(x => x.label === b); return r.filter(x => x.cleared >= 4).length * 2 >= r.length; });
      const inAll = wins.length ? TOWER_ORDER.filter(t => wins.every(b => b.split('+').includes(t))) : [];
      say(wins.length >= 8, `4-family boards that clear stage 4: ${wins.length} of ${boards.size} (want at least 8)`); say(inAll.length === 0, `families in every winner: ${inAll.join(' ') || 'none'} (want none)`);
      for (const t of TOWER_ORDER) { const mine = [...boards.keys()].filter(b => b.split('+').includes(t)); say(null, `${t}: ${mine.filter(b => wins.includes(b)).length}/${mine.length} of its boards win`); }
      say(null, 'winners: ' + wins.join('  ')); return rows;
    },
    async cards() {
      // Every card alone, owned from the first second, on the same seeds; the run then picks at random, so the card is the only steady difference.
      const list = (opts.v4 ? createSim({ v6: false }) : createSim()).cards, jobs = [], ids = [...list.values()].filter(c => !c.keystone && !c.fallback && c.id !== 'acornBag' && (!opts.cards || opts.cards.split(',').includes(c.id))).map(c => c.id);
      for (const card of ids) for (const seed of seeds(N || 3)) jobs.push({ kind: 'careful', randomCards: true, seed, card, label: card, last: 4, retries: 1 });
      const rows = await batch(jobs), score = r => r.stages.filter(x => !x.fail).length * 25, total = new Map(ids.map(id => [id, rows.filter(r => r.label === id).reduce((n, r, _, l) => n + score(r) / l.length, 0)]));
      const order = [...total].sort((a, b) => b[1] - a[1]), lift = order[0][1] - order.at(-1)[1];
      say(lift < 15, `best card over the worst: ${lift.toFixed(0)} points of stages 1-4 cleared (want under 15; ${N || 3} seeds a card, one seed-stage is ${(25 / (N || 3)).toFixed(0)} points: confirm a fail with --runs=10)`);
      say(null, order.map(([id, v]) => id + ' ' + v.toFixed(0)).join('  ')); return rows;
    },
    async late() {
      // Every stage from 6 on, from a fair board (1부: its practice board; 2부: tools/v6-spring-boards.json.gz or --boards=/abs/file), one stage at a time: a careful
      // player with two retries, and nobody at all (kind 'off', no retry). --stages=6,8 only these.
      const spring = common.campaign === 'spring', stages = opts.stages ? String(opts.stages).split(',').map(Number) : Array.from({ length: spring ? 11 : 15 }, (_, i) => i + 6), jobs = [];
      for (const st of stages) for (const [kind, n, retries] of [['off', N || 2, 0], ['careful', N || 3, 2]]) seeds(n).forEach((seed, k) =>
        jobs.push({ kind, seed, label: kind + ' ' + st, from: st, last: st, retries, ...(spring && { board: k, boards: opts.boards ?? '' }) }));
      const rows = await batch(jobs), off = rows.filter(r => r.kind === 'off'), played = rows.filter(r => r.kind === 'careful'), won = r => r.cleared >= r.stages[0].stage;
      const fell = off.filter(r => !won(r)).length, clears = played.filter(won), barn = median(clears.map(r => r.stages[0].barn));
      say(fell / off.length >= 0.9, `hands off fails stages ${stages[0]}-${stages.at(-1)}: ${pct(fell, off.length)} of ${off.length} (want at least 90%)`);
      say(clears.length / played.length >= 0.75, `careful clears them: ${pct(clears.length, played.length)} of ${played.length} (want 75-90%; above is fine only with lost waves on the way)`);
      say(barn >= 35 && barn <= 85, `careful median barn at a clear: ${barn} (want 35-85)`);
      say(null, shares(played)); say(null, finales(played)); say(null, `careful lost waves a stage: ${(played.reduce((n, r) => n + r.stages[0].lost, 0) / played.length).toFixed(2)}`);
      for (const st of stages) {
        const mine = played.filter(r => r.label === 'careful ' + st), ok = mine.filter(won), idle = off.filter(r => r.label === 'off ' + st);
        say(ok.length > 0 ? null : false, `stage ${st}: careful ${ok.length}/${mine.length}, barn ${ok.map(r => r.stages[0].barn).join(' ') || '-'}, lost waves ${mine.map(r => r.stages[0].lost).join(' ')}, ordinary bites ${mine.map(r => Math.round(r.stages[0].ordinary)).join(' ')}, `+
          `boss ${mine.map(r => Math.round(r.stages[0].boss)).join(' ')}, purse left ${ok.map(r => r.stages[0].money).join(' ')} · hands off falls at wave ${idle.map(r => won(r) ? 'none' : r.stages[0].lostAt.at(-1)).join(' ')}`);
      }
      return rows;
    },
    async springboards() {
      // Not a gate: --only=springboards --campaign=spring --runs=3 [--out=/abs/file.json.gz] writes the boards `late` starts 2부's stages from. Do it again after a change of prices or income.
      if (common.campaign !== 'spring' || !opts.only) return [];
      const rows = await batch(seeds(N || 3).map(seed => ({ kind: 'careful', seed, last: 16, retries: 9, keep: true })));
      writeFileSync(opts.out ? pathToFileURL(opts.out) : BOARDS, gzipSync(JSON.stringify(rows.map(r => ({ seed: r.seed, boards: r.boards }))), { level: 9 }));
      say(null, `boards of seeds ${rows.map(r => r.seed).join(' ')} written, stages ${rows.map(r => Object.keys(r.boards).length).join(' ')}`);
      return rows.map(({ boards, ...r }) => r);
    },
    async pairs() {
      // The same careful player held to two families, all 36 pairs, against the same player with all nine: stages 1-5, two retries a stage. No pair may be the better
      // answer. The barn is read over ALL stages (one not reached counts 0), or a pair that only survives an easy stage 1 would look rich.
      const last = 5, n = N || 4, jobs = [], pairs = TOWER_ORDER.flatMap((a, i) => TOWER_ORDER.slice(i + 1).map(b => a + '+' + b)).filter(p => !opts.pairs || String(opts.pairs).split(',').includes(p));
      for (const seed of seeds(n * 3)) jobs.push({ kind: 'careful', seed, label: 'all nine', last, retries: 2 });
      for (const label of pairs) for (const seed of seeds(n)) jobs.push({ kind: 'careful', seed, label, last, retries: 2, plan: { families: label.split('+') } });
      const rows = await batch(jobs), read = label => { const mine = rows.filter(r => r.label === label), at = mine.flatMap(r => Array.from({ length: last }, (_, i) => r.stages[i] && !r.stages[i].fail ? r.stages[i].barn ?? 0 : 0));
        return { label, clears: mine.filter(r => r.cleared >= last).length / mine.length, stages: mine.reduce((a, r) => a + r.cleared, 0) / mine.length, barn: median(at), full: at.filter(x => x === 100).length / at.length }; };
      const half = pairs.map(label => [label, rows.filter(r => r.label === label && r.cleared >= last).length]).filter(([, k]) => k * 2 > n);
      say(!half.length, `pairs that clear stages 1-${last} in more than half their runs: ${half.map(([l, k]) => l + ' ' + k + '/' + n).join(' ') || 'none'} (want none)`);
      const mix = read('all nine'), list = pairs.map(read).sort((a, b) => b.clears - a.clears || b.barn - a.barn), line = r => `${r.label}: all ${last} stages ${pct(r.clears, 1)}, stages ${r.stages.toFixed(1)}, median barn ${r.barn}, full barns ${pct(r.full, 1)}`;
      // A pair has `n` runs: one of them more or less is chance, so the clear rate may pass the mix's by that much.
      const over = list.filter(r => r.clears > mix.clears + 1 / n + 1e-9), rich = list.filter(r => r.barn > mix.barn);
      say(null, line(mix));
      say(!over.length, `pairs that clear more than the full mix: ${over.map(r => r.label).join(' ') || 'none'} (want none, one run of chance allowed)`);
      say(!rich.length, `pairs with a higher median barn than the full mix: ${rich.map(r => r.label + ' ' + r.barn).join(' ') || 'none'} (want none)`);
      for (const r of list) say(null, line(r));
      return rows;
    },
    async story() {
      // The fourth bundle in one table (docs/V6.md section 13): the masses, the hands, the forms. The careful player plays as he is, then once more on the
      // same seeds as one who knows the 길막 (`block`); rows of a feature whose table is null are left out. --base=/abs/file.json: the --json of this gate
      // without features 3 and 4 (--tables=/abs/file.mjs with `export default { hands: null, combine: null }`), for rows 12 and 14.
      const n = N || 12, rows = await batch(seeds(n).map(seed => ({ kind: 'careful', seed, last: 5, retries: 2 }))), on = key => V6[key] != null, skip = (i, what) => say(null, `${i} ${what}: not on this branch`);
      const stagesOf = list => list.flatMap(r => r.stages), masses = stagesOf(rows).flatMap(x => x.masses ?? []), small = masses.filter(h => h.enemy === 'ant' || h.enemy === 'mouse'), heavy = masses.filter(h => h.enemy !== 'ant' && h.enemy !== 'mouse');
      const far = median(small.map(h => h.far)), share = median(small.map(h => h.burst / h.count)), life = median(small.map(h => h.dur)), span = median(heavy.map(h => h.time)), reach = median(heavy.map(h => h.far));
      say(far >= 0.38 && far <= 0.6, `1 small masses reached, median: ${far} of the road (want .38-.60), from the burrow to the last fall ${life} s (want 8-15)`);
      say(share >= 0.5, `2 small masses: felled within one 1.5 s, median: ${pct(share, 1)} (want at least 50%)`);
      say(span >= 6 && span <= 15 && reach >= 0.3 && reach <= 0.9, `3 heavy masses: first fall to last ${span} s (want 6-15), reached ${reach} (want .30-.90)`);
      for (const body of new Set(masses.map(h => h.enemy))) { const m = masses.filter(h => h.enemy === body); say(null, `   ${body}: ${m.length} masses, life ${median(m.map(h => h.dur))} s, falls ${median(m.map(h => h.time))} s, reached ${median(m.map(h => h.far))}, one burst ${pct(median(m.map(h => h.burst / h.count)), 1)}, leaked ${pct(m.reduce((a, h) => a + h.leaked, 0), m.reduce((a, h) => a + h.count, 0))}`); }
      const pops = rows.flatMap(r => r.pops ?? []); say(null, `   balls opened by: ${[...new Set(pops)].map(by => by + ' ' + pct(pops.filter(p => p === by).length, pops.length)).join(', ')}`);
      say(null, '4 the wave-5 bodies against 24 boards: the gate `boards` with --tables of one body each');
      const third = median(rows.map(r => r.third ?? 9999)), owed = median(stagesOf(rows).filter(x => !x.fail).map(x => x.owed ?? 0));
      say(third <= 120 && owed <= 2, `5 third card at ${third} s (want by 120), picks owed at a clear ${owed} (want at most 2)`);
      if (on('combine')) say(!rows.some(r => r.badGifts), `6 gifts at a bad time: ${rows.reduce((a, r) => a + (r.badGifts ?? 0), 0)} of ${rows.reduce((a, r) => a + (r.gifts ?? 0), 0)} (want 0)`); else skip(6, 'the gift');
      if (on('hands')) {
        const pots = stagesOf(rows).flatMap(x => x.pots ?? []), empty = pots.filter(k => !k).length, twenty = pots.filter(k => k >= 20).length;
        say(!empty && twenty / Math.max(1, pots.length) >= 0.25, `7 pots on nobody: ${empty} of ${pots.length} (want 0), on twenty and more: ${pct(twenty, pots.length)} (want at least 25%)`);
        const block = await batch(seeds(n).map(seed => ({ kind: 'careful', seed, last: 5, retries: 2, block: true }))), best = st => median(block.flatMap(r => r.stages.filter(x => x.stage === st).map(x => Math.max(0, ...(x.holds ?? [])))));
        say(best(1) >= 30 && [3, 4, 5].every(st => !(best(st) < 60)), `8 best hold of a stage, median: ${[1, 2, 3, 4, 5].map(best).join(' ')} (want 30 in stage 1, 60 from stage 3)`);
        const clears = list => 100 * list.filter(r => r.cleared >= 5).length / n, gap = clears(block) - clears(rows);
        say(Math.abs(gap) <= 15, `9 clears stages 1-5 with the hold ${clears(block).toFixed(0)}%, without ${clears(rows).toFixed(0)}% (want within 15 points)`);
        const late = stagesOf(rows).filter(x => x.stage >= 2), saved = late.reduce((a, x) => a + (x.saved ?? 0), 0) / Math.max(1, late.length);
        say(saved >= 4 && saved <= 30, `10 points saved at the door: ${saved.toFixed(1)} a stage over stages 2-5 (want 4-30)`);
        everything.storyBlock = block;
      } else { skip(7, 'the pot'); skip(8, 'the hold'); skip(9, 'the hold against none'); skip(10, 'the door'); }
      if (on('combine')) {
        const first = median(rows.map(r => r.forms?.[0]?.t ?? 9999)), many = median(rows.map(r => r.forms?.length ?? 0));
        say(first <= 240 && many >= 3 && many <= 6, `11 first form at ${first} s (want by 240), forms by stage 5: ${many} (want 3-6)`);
      } else skip(11, 'the forms');
      const perMinute = list => { const x = stagesOf(list); return x.reduce((a, y) => a + (y.effects ?? 0), 0) / x.reduce((a, y) => a + y.minutes, 0); }, perStage5 = list => { const x = stagesOf(list); return x.reduce((a, y) => a + (y.income ?? 0), 0) / x.length; };
      const base = opts.base ? JSON.parse(readFileSync(opts.base)).story : null;
      if (base && on('combine')) say(perMinute(rows) <= 1.15 * perMinute(base), `12 card moments a minute: ${perMinute(rows).toFixed(0)} against ${perMinute(base).toFixed(0)} (want at most x1.15)`); else say(null, `12 card moments a minute: ${perMinute(rows).toFixed(0)}`);
      const off = await batch([2, 3, 4, 5].flatMap(from => seeds(2).map(seed => ({ kind: 'off', seed, from, last: from, retries: 0, label: 'off ' + from })))), idle = off.filter(r => r.cleared >= r.stages[0].stage);
      say(common.campaign === 'spring' ? null : !idle.length, `13 hands off clears a stage of 2-5: ${idle.map(r => r.label).join(' ') || 'none'} (want none)`);
      if (base && perStage5(base)) say(perStage5(rows) <= 1.12 * perStage5(base), `14 acorns a stage: ${perStage5(rows).toFixed(0)} against ${perStage5(base).toFixed(0)} (want at most +12%)`); else say(null, `14 acorns a stage from the fallen: ${perStage5(rows) ? perStage5(rows).toFixed(0) : 'not counted on this branch'}`);
      say(null, 'fell at: ' + failed(rows)); perStage(rows); return rows;
    },
    async load() {
      const rows = await batch([1, 2].flatMap(seed => [{ load: true, seed }, { load: true, heavy: true, seed }]), 1), ms = heavy => median(rows.filter(r => r.heavy === heavy).map(r => r.ms)), animals = heavy => Math.max(...rows.filter(r => r.heavy === heavy).map(r => r.animals));
      say(ms(true) <= ms(false) * 1.3, `sim work per tick: ${ms(true).toFixed(3)} ms with ${animals(true)} animals against ${ms(false).toFixed(3)} ms in 4.0.0's stage 8 (${animals(false)} animals): x${(ms(true) / ms(false)).toFixed(2)} (want at most 1.3)`);
      return rows;
    },
  };
  const names = opts.only ? String(opts.only).split(',') : Object.keys(GATES);
  for (const name of names) if (!GATES[name]) throw Error('gates: ' + Object.keys(GATES).join(' '));
  for (const name of names) {
    const t = Date.now();
    console.log(`${name} (${common.campaign}, ${opts.v4 ? "4.0.0's rules" : '6.0.0 rules'}${opts.tables ? ' + ' + opts.tables : ''}, seeds from ${seed0})`);
    everything[name] = await GATES[name]();
    console.log(`  ${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
  if (opts.json) writeFileSync(opts.json, JSON.stringify(everything));
}
