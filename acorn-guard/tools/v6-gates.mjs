// 6.0.0 the gates of the new rules (docs/V6.md): the scripted people of tools/v6-players.mjs play NEW story runs and the directive's numbers are read off them.
//   node tools/v6-gates.mjs --only=careful --seed0=1            one gate (about a minute on 2 workers)
//   node tools/v6-gates.mjs                                     all of them, one after the other
//   --only=a,b      gates: careless stuck two six mono careful boards cards late load
//   --seed0=N       the first seed of the block (default 1). 1-8999 are for tuning; 9000 and up are the fresh seeds of a final report: never tune on them
//   --runs=N        runs (careless, careful) or runs per row (two, mono, boards, cards, late) instead of the gate's own number
//   --workers=N     worker threads (default 2; AG_WORKERS too)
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

// Fair boards of 2부 (practiceSim rehearses 1부 only): each stage's opening save of a careful run whose barn never falls. Written by the gate `springboards`.
const BOARDS = new URL('./v6-spring-boards.json.gz', import.meta.url);
const boardSets = new Map();
function springBoard(path, k, stage) {
  if (!boardSets.has(path)) boardSets.set(path, JSON.parse(gunzipSync(readFileSync(path ? pathToFileURL(path) : BOARDS))));
  const sets = boardSets.get(path);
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
  const s = sim.state, who = createPlayer(sim, job), length = routes(sim.map), stages = [];
  const row = { kind: job.kind, seed: job.seed, label: job.label, stages, firstAwaken: null, firstCard: null, cleared: (job.from ?? 1) - 1 };
  let st = null, clock = 0;
  const left = new Map();   // leader id -> the health it was last seen with (0..1)
  const open = () => { st = { stage: s.chapter, lost: 0, lostAt: [], ordinary: 0, boss: 0, reach: {}, sweep: 0, fights: [], t0: clock, minutes: 0 }; stages.push(st); };
  open();
  for (let i = 0; i < 60000; i++) {
    if (s.phase === 'lost') {
      st.lost++; st.lostAt.push(s.wave.latestIndex + 1);
      if (st.lost > job.retries) { st.fail = true; break; }
      sim.cmd({ type: 'retry', from: 'wave' });
    }
    if (s.phase === 'chapterClear' || s.phase === 'victory') {
      st.minutes = +((clock - st.t0) / 60).toFixed(2); st.barn = Math.round(s.barn.hp); st.towers = s.towers.length; st.families = new Set(s.towers.map(t => t.type)).size;
      st.board = s.towers.map(t => t.type + t.level + (t.branch ?? '') + (t.starUps.length ? '*' + t.starUps.length : '')).join(' '); st.money = s.money;
      row.cleared = s.chapter;
      if (s.chapter >= job.last || s.phase === 'victory' || s.run.waitFor) break;
      while (s.phase === 'perk' || s.phase === 'chapterClear') { who.tick(0.1); if (s.phase === 'chapterIntro') break; }
      if (job.keep && s.chapter >= 6) (row.boards ??= {})[s.chapter] = sim.save();
      open(); continue;
    }
    if (job.keep && s.barn.hp > 0) s.barn.hp = s.barn.maxHp;
    who.tick(0.1);
    const steps = sim.step(0.1); clock += steps / 60;
    st.sweep = Math.max(st.sweep, sim.sweepBest);
    for (const b of s.bosses) if (!s.enemies.find(e => e.id === b.id)?.visit) left.set(b.id, b.hp / b.maxHp);
    const wave = s.wave.latestIndex + 1;
    if (i % 3 === 0) for (const e of s.enemies) if (!e.boss && e.type !== 'toad') { const f = e.d / (length.get(e.pathId)?.length ?? 100); if (f > (st.reach[wave] ?? 0)) st.reach[wave] = +f.toFixed(2); }
    for (const e of sim.drainEvents()) {
      // Every leader's end: felled, or at the door with this share of its health. `wave` counts in the run; `go` is the try at that wave (0 the first).
      if ((e.type === 'kill' && e.boss && !e.decoy) || e.type === 'bossLeak') st.fights.push({ enemy: e.enemy, wave: s.wave.latest, last: s.wave.latestIndex + 1, go: st.lost, left: e.type === 'kill' ? 0 : +(left.get(e.id) ?? 1).toFixed(2), bite: e.bite ?? 0, t: Math.round(clock) });
      if (e.type === 'leak') st[ENEMIES[e.enemy].boss ? 'boss' : 'ordinary'] += e.bite;
      else if (e.type === 'starRoll' && e.awaken) row.firstAwaken ??= { stage: s.chapter, wave, t: Math.round(clock) };
      else if (e.type === 'perkOffer') row.firstCard ??= { stage: s.chapter, wave, t: Math.round(clock) };
      else if (e.type === 'bossStagger') st.staggers = (st.staggers ?? 0) + 1;
      else if (e.type === 'build') st.builds = (st.builds ?? 0) + 1;
      // hands: what the player's own hands did (docs/V6.md section 14).
      else if (e.type === 'holdEnd') { (st.holds ??= []).push(e.peak); if (e.over) st.overs = (st.overs ?? 0) + 1; }
      else if (e.type === 'honey') (st.pots ??= []).push(e.hits);
      else if (e.type === 'doorSaved') st.saved = (st.saved ?? 0) + e.points;
      if (e.type === 'kill') { st.income = (st.income ?? 0) + e.value; if (e.paid) st.extra = (st.extra ?? 0) + e.value / 2; }
    }
  }
  if (!st.minutes) st.minutes = +((clock - st.t0) / 60).toFixed(2);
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
  async function batch(jobs, pool = workers) {
    const rows = new Array(jobs.length); let next = 0, left = jobs.length;
    await new Promise((resolve, reject) => {
      for (let w = 0; w < Math.min(pool, jobs.length); w++) {
        const worker = new Worker(new URL(import.meta.url), { workerData });
        const feed = () => next < jobs.length ? worker.postMessage({ ...common, ...jobs[next], i: next++ }) : worker.terminate();
        worker.on('message', m => { if (m.error) { reject(Error(m.error)); return; } rows[m.i] = m.row; feed(); if (!--left) resolve(); });
        worker.on('error', reject); feed();
      }
    });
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
  const GATES = {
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
      const rows = await batch(seeds(N || 20).map(seed => ({ kind: 'careful', seed, last: 5, retries: 2 }))), n = rows.length;
      const won = rows.filter(r => r.cleared >= 5), clears = rows.flatMap(r => r.stages.filter(x => !x.fail)), barn = median(clears.map(x => x.barn));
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
      const mix = read('all nine'), list = pairs.map(read).sort((a, b) => b.clears - a.clears || b.barn - a.barn), line = r => `${r.label}: all ${last} stages ${pct(r.clears, 1)}, stages ${r.stages.toFixed(1)}, median barn ${r.barn}, full barns ${pct(r.full, 1)}`;
      // A pair has `n` runs: one of them more or less is chance, so the clear rate may pass the mix's by that much.
      const over = list.filter(r => r.clears > mix.clears + 1 / n + 1e-9), rich = list.filter(r => r.barn > mix.barn);
      say(null, line(mix));
      say(!over.length, `pairs that clear more than the full mix: ${over.map(r => r.label).join(' ') || 'none'} (want none, one run of chance allowed)`);
      say(!rich.length, `pairs with a higher median barn than the full mix: ${rich.map(r => r.label + ' ' + r.barn).join(' ') || 'none'} (want none)`);
      for (const r of list) say(null, line(r));
      return rows;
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
