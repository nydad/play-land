// Stage-wise checks. A campaign run per profile and seed is taken once (--snap), saving the run
// at every chapter start; after that each chapter is played alone from its snapshot, all of them in
// parallel workers, so tuning chapter 4 does not replay chapters 1-3.
//   node tools/stage-check.mjs --snap [--seeds=5] [--profiles=normal,good,lazy,newbie] [--until=2]   (also prints the table;
//     --until=N plays chapters 1..N only and leaves the snapshot for chapter N+1)
//   node tools/stage-check.mjs [--chapters=2-3] [--seeds=5] [--profiles=...] [--json=file] [--tuned-snapshots]
//   AG_TUNE='{"chapterHpMul":[3,5.7,2.3,2.3,2.3]}' overrides TUNING keys during both capture and play.
//   Tuned captures use filenames keyed by that override. Checks start from baseline snapshots by default.
//   Pass --tuned-snapshots and the same AG_TUNE to start from a tuned capture.
//   --difficulty=easy|hard plays that start-screen choice (createSim {difficulty}; a check reads it from the snapshot),
//     --from=N numbers the seeds N…N+seeds-1. Snapshots are per profile, seed and chapter, so an offset run keeps
//     its own files, and a run on another difficulty is keyed by it (newbie-easy-3-ch2.json): it never overwrites
//     the normal snapshots. Off normal, the verdicts are that difficulty's own (the curve below is normal's).
// Profiles: normal, good, lazy (src/sim/bot.js; lazy follows the same build order, late and sloppily),
// newbie (the hint follower of tools/strategy-probe.mjs) and two careless builders from the same probe:
// casual (a random pad and card, or a random tower's next level, until the acorns run out) and mono (the
// same with slings only).
// "normal@lazy" in the table is the normal bot starting a chapter on that profile's leftovers: how much a
// weak foundation costs. Snapshots live in tools/out/snapshots (not committed); retake them after a
// change to an earlier chapter.
import { isMainThread, workerData } from 'node:worker_threads';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { TUNING } from '../src/data/tuning.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { DIFFICULTY } from '../src/data/constants.js';
import { runJobs, serveJobs } from './fun-metrics.mjs';
import { newPlayer, playChapter } from './strategy-probe.mjs';

const DIR = fileURLToPath(new URL('./out/snapshots/', import.meta.url));
const file = (profile, seed, chapter, difficulty = 'normal', tuneKey = '') =>
  DIR + profile + (difficulty === 'normal' ? '' : '-' + difficulty) + '-' + seed +
  (tuneKey ? '-tuned-' + tuneKey : '') + '-ch' + chapter + '.json';
const levelNames = { easy: '쉬움', normal: '보통', hard: '어려움' };
const bots = ['normal', 'good', 'lazy'];
const careless = { casual: 'casual', mono: 'casual-sling' };
// playChapter() treats 'mixed' as a bot that plays itself, 'hint-follower' as a newcomer and the rest as scripts.
const policy = profile => bots.includes(profile) ? 'mixed' : careless[profile] ?? 'hint-follower';
const player = (sim, profile, seed) => bots.includes(profile) ? createBot(sim, { skill: profile, seed })
  : newPlayer(sim, policy(profile), seed);

// One chapter, with what the barn went through: waves that bit it, the most animals on the field at once.
function chapter(sim, who, profile) {
  const s = sim.state, raw = sim.drainEvents.bind(sim), bitten = new Set();
  let peak = 0, bossLeak = false;
  sim.drainEvents = () => {
    const events = raw();
    for (const e of events) {
      if (e.type === 'leak') bitten.add(s.wave.latest);
      if (e.type === 'bossLeak') bossLeak = true;
    }
    if (s.enemies.length > peak) peak = s.enemies.length;
    return events;
  };
  const row = playChapter(sim, who, policy(profile));
  sim.drainEvents = raw;
  return { chapter: row.chapter, cleared: row.result !== 'failed', barn: row.result === 'failed' ? 0 : Math.round(row.hp),
    losses: row.losses, lostAt: row.retries.map(r => r.wave), minutes: Math.round(row.minutes * 10) / 10,
    bitten: bitten.size, peak, bossLeak, wallet: s.money, towers: s.towers.length,
    level: Math.round(10 * s.towers.reduce((n, t) => n + t.level, 0) / Math.max(1, s.towers.length)) / 10 };
}

function run(job) {
  const data = job.tune ? { MAP, CHAPTERS, WAVES, TUNING: { ...TUNING, ...job.tune } } : undefined;
  if (job.kind === 'snap') {
    // A whole run: save at every chapter start, measure every chapter on the way.
    const sim = createSim({ seed: job.seed, difficulty: job.difficulty, practice: true, manualUpgrade: true, data }),
      who = player(sim, job.profile, job.seed);
    const rows = [];
    for (let ch = 1; ch <= CHAPTERS.length; ch++) {
      writeFileSync(file(job.profile, job.seed, ch, job.difficulty, job.tuneKey), JSON.stringify(sim.save()));
      const row = chapter(sim, who, job.profile);
      rows.push({ ...row, profile: job.profile, seed: job.seed });
      if (!row.cleared || ch === job.until) {
        // --until=N: stop after chapter N, leaving the snapshot for chapter N+1.
        if (row.cleared && ch < CHAPTERS.length) {
          if (bots.includes(job.profile)) who.tick(0.1); else sim.cmd({ type: 'nextChapter' });
          writeFileSync(file(job.profile, job.seed, ch + 1, job.difficulty, job.tuneKey), JSON.stringify(sim.save()));
        }
        break;
      }
      if (bots.includes(job.profile)) who.tick(0.1); else sim.cmd({ type: 'nextChapter' });
      who.reset?.();
      for (let i = 0; i < 6; i++) sim.step(1 / 60);
    }
    return rows;
  }
  // One chapter from a snapshot; `from` names whose snapshot (a weak foundation test plays normal on lazy's).
  const path = file(job.from ?? job.profile, job.seed, job.chapter, job.difficulty, job.tuneKey);
  if (!existsSync(path)) return [{ profile: job.label, seed: job.seed, chapter: job.chapter, missing: true }];
  const sim = createSim({ save: JSON.parse(readFileSync(path, 'utf8')), practice: true, manualUpgrade: true, ...(data && { data }) });
  if (sim.state.difficulty !== (job.difficulty ?? 'normal')) throw Error('스냅샷 난이도가 달라요. ' + path);
  return [{ ...chapter(sim, player(sim, job.profile, job.seed), job.profile), profile: job.label, seed: job.seed }];
}

const mid = list => { const v = [...list].sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
function table(rows, chapters, labels) {
  const lines = [];
  for (const ch of chapters) {
    lines.push('── ' + ch + '장 ──  통과 · 곳간 중앙[최소–최대] · 패배(씨앗별) · 물린 웨이브 · 분 · 동시 최대 · 평균 Lv');
    for (const label of labels) {
      const set = rows.filter(r => r.chapter === ch && r.profile === label), got = set.filter(r => !r.missing);
      if (!set.length) continue;
      if (!got.length) { lines.push('  ' + label.padEnd(12) + ' 스냅샷 없음(앞 장에서 멈춤)'); continue; }
      const barns = got.map(r => r.barn);
      lines.push('  ' + label.padEnd(12) + ' ' + got.filter(r => r.cleared).length + '/' + set.length + ' · ' + mid(barns) + ' [' + Math.min(...barns) +
        '–' + Math.max(...barns) + '] · ' + set.map(r => r.missing ? '·' : r.losses).join('/') + ' · ' + mid(got.map(r => r.bitten)) +
        ' · ' + mid(got.map(r => r.minutes)) + ' · ' + Math.max(...got.map(r => r.peak)) + ' · ' + mid(got.map(r => r.level)));
    }
  }
  return lines;
}
// The v2.1 curve the owner asked for: chapter 1 forgives careless play; chapters 2-3 punish a weak
// foundation; chapters 4-5 stay tense for a solid player and beatable for a skilled one.
function verdicts(rows, chapters) {
  const of = (ch, label) => rows.filter(r => r.chapter === ch && r.profile === label);
  const cleared = set => set.filter(r => !r.missing && r.cleared).length;
  const barn = set => mid(set.filter(r => !r.missing).map(r => r.barn)) ?? 0;
  const losses = set => set.reduce((n, r) => n + (r.missing ? 0 : r.losses), 0);
  const checks = [];
  const add = (ch, name, ok, detail) => { if (chapters.includes(ch)) checks.push((ok ? 'PASS' : 'FAIL') + ' ' + ch + '장 ' + name + ' (' + detail + ')'); };
  const n = set => set.length || 1;
  const sloppy = Object.keys(careless), names = { casual: '막 짓기', mono: '새총만' };
  const each = ch => sloppy.map(p => [p, of(ch, p)]).filter(([, set]) => set.length);
  const tally = sets => sets.map(([p, set]) => names[p] + ' ' + cleared(set) + '/' + set.length + '(패배 ' + losses(set) + ')').join(', ');
  let a = of(1, 'lazy'); if (a.length) add(1, '대충 해도 깬다(느긋 봇 전원 통과, 다시 하기 합계 ≤1)', cleared(a) === a.length && losses(a) <= 1, cleared(a) + '/' + a.length + ', 패배 ' + losses(a));
  let all = each(1); if (all.length) add(1, '아무렇게나 지어도 깬다(막 짓기·새총만 둘 다 80% 이상 통과)', all.every(([, set]) => cleared(set) >= 0.8 * set.length), tally(all));
  a = of(1, 'newbie'); if (a.length) add(1, '초보도 깬다(힌트만 따라 80% 이상 통과)', cleared(a) >= 0.8 * a.length, cleared(a) + '/' + a.length);
  a = of(1, 'normal'); if (a.length) add(1, '보통 봇 곳간 80 이상', barn(a) >= 80, '중앙 ' + barn(a));
  for (const ch of [2, 3]) {
    a = of(ch, 'normal'); const weak = of(ch, 'normal@lazy');
    if (a.length) add(ch, '잘 지었으면 넘는다(보통 봇 전원 통과, 판마다 패배 ≤2)', cleared(a) === a.length && a.every(r => r.losses <= 2), cleared(a) + '/' + a.length + ', 패배 ' + a.map(r => r.losses).join('/'));
    if (a.length) add(ch, '그래도 긴장(보통 봇 곳간 중앙 35~85, 물린 웨이브 ≥2)', barn(a) >= 35 && barn(a) <= 85 && mid(a.map(r => r.bitten)) >= 2, '곳간 ' + barn(a) + ', 물린 웨이브 ' + mid(a.map(r => r.bitten)));
    if (a.length && weak.length) add(ch, '굼뜨게 지어 온 수비는 손해(느긋 봇의 수비로 시작하면 곳간 −15 이상 또는 패배 +' + n(weak) + ')',
      barn(weak) <= barn(a) - 15 || losses(weak) >= losses(a) + weak.length, '곳간 ' + barn(a) + ' → ' + barn(weak) + ', 패배 ' + losses(a) + ' → ' + losses(weak));
    // Careless building: each of the two loses at least once a run on average, or does not get through.
    all = each(ch); if (all.length) add(ch, '막 지으면 막힌다(막 짓기·새총만 둘 다 판당 패배 1 이상이거나 통과 못 함)',
      all.every(([, set]) => cleared(set) < set.length || losses(set) >= set.length || set.some(r => r.missing)), tally(all));
    // ... and what they leave behind hurts a solid player who takes over, without locking the run.
    const left = sloppy.map(p => [p, of(ch, 'normal@' + p)]).filter(([, set]) => set.length);
    if (a.length && left.length) add(ch, '막 지어 둔 기초는 비싸다(보통 봇이 이어받으면 곳간 −20 이상 또는 판당 패배 1 이상)',
      left.every(([, set]) => barn(set) <= barn(a) - 20 || losses(set) >= set.length),
      left.map(([p, set]) => names[p] + ' 곳간 ' + barn(set) + ' 패배 ' + losses(set) + ' 통과 ' + cleared(set) + '/' + set.length).join(', '));
  }
  for (const ch of [4, 5]) {
    a = of(ch, 'normal'); const g = of(ch, 'good');
    if (a.length) add(ch, '끝까지 긴장(보통 봇 곳간 중앙 20~75, 물린 웨이브 ≥2)', barn(a) >= 20 && barn(a) <= 75 && mid(a.filter(r => !r.missing).map(r => r.bitten)) >= 2, '곳간 ' + barn(a));
    if (a.length) add(ch, '운이 따르면 넘는다(보통 봇 80% 이상 통과, 판마다 패배 ≤4)', cleared(a) >= 0.8 * a.length && a.every(r => r.missing || r.losses <= 4), cleared(a) + '/' + a.length + ', 패배 ' + a.map(r => r.missing ? '·' : r.losses).join('/'));
    if (g.length) add(ch, '실력이면 깬다(잘함 봇 전원 통과, 판마다 패배 ≤2)', cleared(g) === g.length && g.every(r => r.losses <= 2), cleared(g) + '/' + g.length + ', 패배 ' + g.map(r => r.missing ? '·' : r.losses).join('/'));
  }
  return checks;
}
// v2.1 difficulty select: 쉬움 carries the hint follower through chapters 1-3, 어려움 still gives way to skill.
// Every seed of the run counts: one that stopped in an earlier chapter did not get through this one.
function levelVerdicts(rows, chapters, difficulty, seeds) {
  const of = (ch, label) => rows.filter(r => r.chapter === ch && r.profile === label && !r.missing);
  const losses = set => set.map(r => r.losses).join('/') || '—';
  const checks = [], add = (ch, name, ok, detail) => checks.push((ok ? 'PASS' : 'FAIL') + ' ' + ch + '장 ' + name + ' (' + detail + ')');
  for (const ch of chapters) {
    const a = of(ch, 'newbie'), g = of(ch, 'good');
    if (difficulty === 'easy' && ch <= 3 && rows.some(r => r.profile === 'newbie')) {
      const ok = a.filter(r => r.cleared && r.losses <= 2).length;
      add(ch, '쉬움: 힌트만 따라도 깬다(다시 하기 ≤2로 통과, 80% 이상)', ok >= 0.8 * seeds, ok + '/' + seeds + ', 패배 ' + losses(a));
    }
    if (difficulty === 'hard' && rows.some(r => r.profile === 'good')) {
      const ok = g.filter(r => r.cleared).length;
      add(ch, '어려움: 실력이면 깬다(잘함 봇 전원 통과, 다시 하기 허용)', ok === seeds, ok + '/' + seeds + ', 패배 ' + losses(g));
    }
  }
  return checks;
}

if (!isMainThread && workerData?.stage) serveJobs(run);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const flags = process.argv.slice(2), opt = Object.fromEntries(flags.filter(a => a.includes('=')).map(a => a.replace(/^--/, '').split('=')));
  if (flags.includes('--help')) {
    console.log(`node tools/stage-check.mjs --snap [--until=N] [--seeds=N] [--profiles=LIST]
node tools/stage-check.mjs [--chapters=1-${CHAPTERS.length}] [--seeds=N] [--profiles=LIST] [--tuned-snapshots]
Both modes accept --difficulty=LEVEL, --from=SEED and --json=FILE.
AG_TUNE overrides campaign tuning during capture and play. A tuned capture has its own snapshot files.
Checks read baseline snapshots by default. Use --tuned-snapshots with the same AG_TUNE to read a tuned capture.`);
    process.exit(0);
  }
  const snap = flags.includes('--snap'), tuned = flags.includes('--tuned-snapshots');
  const seeds = Number(opt.seeds ?? 5), profiles = (opt.profiles ?? 'normal,good,lazy,newbie,casual,mono').split(',');
  const difficulty = opt.difficulty ?? 'normal', first = Number(opt.from ?? 1);
  if (!Object.hasOwn(DIFFICULTY, difficulty)) throw Error('난이도는 easy, normal, hard 중 하나로 골라 주세요. ' + difficulty);
  if (!Number.isSafeInteger(first) || first < 1) throw Error('시작 씨앗은 양의 정수로 입력해 주세요. ' + opt.from);
  const weak = profiles.filter(p => p === 'lazy' || p === 'newbie' || p in careless);
  const range = /^(\d+)(?:-(\d+))?$/.exec(opt.chapters ?? `1-${CHAPTERS.length}`);
  const startStage = Number(range?.[1]), endStage = Number(range?.[2] ?? range?.[1]);
  if (!(startStage >= 1 && startStage <= endStage && endStage <= CHAPTERS.length))
    throw Error(`--chapters must select stages 1 through ${CHAPTERS.length}.`);
  const chapters = CHAPTERS.map(stage => stage.id).filter(id => id >= startStage && id <= endStage);
  const until = Number(opt.until ?? CHAPTERS.length);
  if (snap && !(Number.isInteger(until) && until >= 1 && until <= CHAPTERS.length))
    throw Error(`--until must select a stage from 1 through ${CHAPTERS.length}.`);
  const tune = process.env.AG_TUNE ? JSON.parse(process.env.AG_TUNE) : null;
  if (tune !== null && (typeof tune !== 'object' || Array.isArray(tune))) throw Error('AG_TUNE must be a JSON object.');
  if (tuned && !tune) throw Error('--tuned-snapshots requires the AG_TUNE used for capture.');
  const tuneKey = tune && (snap || tuned) ? createHash('sha256')
    .update(JSON.stringify(Object.keys(tune).sort().map(key => [key, tune[key]]))).digest('hex').slice(0, 16) : '';
  const seedList = Array.from({ length: seeds }, (_, i) => first + i);
  mkdirSync(DIR, { recursive: true });
  let jobs;
  if (snap) jobs = profiles.flatMap(profile => seedList.map(seed => ({ kind: 'snap', profile, seed, difficulty, tune, tuneKey, until })));
  else {
    jobs = chapters.flatMap(ch => seedList.flatMap(seed => [
      ...profiles.map(profile => ({ kind: 'check', profile, label: profile, seed, chapter: ch, difficulty, tune, tuneKey })),
      // A weak foundation: the normal bot on what a sloppier profile left (chapters 2 and 3).
      ...(profiles.includes('normal') && (ch === 2 || ch === 3) ? weak.filter(from => existsSync(file(from, seed, ch, difficulty, tuneKey)))
        .map(from => ({ kind: 'check', profile: 'normal', from, label: 'normal@' + from, seed, chapter: ch, difficulty, tune, tuneKey })) : []),
    ]));
  }
  const started = performance.now();
  const rows = (await runJobs(new URL(import.meta.url), jobs, { stage: true })).flat();
  const labels = [...profiles, ...weak.map(p => 'normal@' + p)];
  if (tune) {
    console.log('TUNING 덮어쓰기: ' + JSON.stringify(tune));
    console.log('스냅샷 그룹 · ' + (tuneKey ? 'tuned-' + tuneKey : '기본'));
  }
  if (difficulty !== 'normal' || first !== 1) console.log('난이도 ' + levelNames[difficulty] + '(' + difficulty + ') · 씨앗 ' + first + '–' + seedList.at(-1));
  for (const line of table(rows, chapters, labels)) console.log(line);
  // --snap --until=N plays chapters 1..N only.
  const played = snap ? chapters.filter(c => c <= until) : chapters;
  const checks = difficulty === 'normal' ? verdicts(rows, chapters) : levelVerdicts(rows, played, difficulty, seeds);
  for (const line of checks) console.log(line);
  console.log((snap ? '스냅샷 ' + jobs.length + '판' : '장별 ' + jobs.length + '판') + ' · ' + Math.round((performance.now() - started) / 1000) + '초');
  if (opt.json) writeFileSync(opt.json, JSON.stringify({ difficulty, seeds: seedList, rows, checks }, null, 1));
}
