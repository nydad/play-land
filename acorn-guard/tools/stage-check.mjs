// Stage-wise checks. A full five-chapter run per profile and seed is taken once (--snap), saving the run
// at every chapter start; after that each chapter is played alone from its snapshot, all of them in
// parallel workers, so tuning chapter 4 does not replay chapters 1-3.
//   node tools/stage-check.mjs --snap [--seeds=5] [--profiles=normal,good,lazy,newbie] [--until=2]   (also prints the table;
//     --until=N plays chapters 1..N only and leaves the snapshot for chapter N+1)
//   node tools/stage-check.mjs [--chapters=2-3] [--seeds=5] [--profiles=...] [--json=file]
//   AG_TUNE='{"chapterHpMul":[3,5.7,2.3,2.3,2.3]}' overrides TUNING keys for a check (snapshots keep theirs).
// Profiles: normal, good, lazy (src/sim/bot.js) and newbie (the hint follower of tools/strategy-probe.mjs).
// "normal@lazy" in the table is the normal bot starting a chapter on the lazy bot's leftovers: how much a
// weak foundation costs. Snapshots live in tools/out/snapshots (not committed); retake them after a
// change to an earlier chapter.
import { isMainThread, workerData } from 'node:worker_threads';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createSim } from '../src/sim/index.js';
import { createBot } from '../src/sim/bot.js';
import { TUNING } from '../src/data/tuning.js';
import { MAP } from '../src/data/map.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { WAVES } from '../src/data/waves.js';
import { runJobs, serveJobs } from './fun-metrics.mjs';
import { newPlayer, playChapter } from './strategy-probe.mjs';

const DIR = fileURLToPath(new URL('./out/snapshots/', import.meta.url));
const file = (profile, seed, chapter) => DIR + profile + '-' + seed + '-ch' + chapter + '.json';
const bots = ['normal', 'good', 'lazy'];
const player = (sim, profile, seed) => bots.includes(profile) ? createBot(sim, { skill: profile, seed })
  : newPlayer(sim, 'hint-follower', seed);
// playChapter() treats 'mixed' as a bot that plays itself and 'hint-follower' as a newcomer.
const policy = profile => bots.includes(profile) ? 'mixed' : 'hint-follower';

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
    const sim = createSim({ seed: job.seed, practice: true, manualUpgrade: true }), who = player(sim, job.profile, job.seed);
    const rows = [];
    for (let ch = 1; ch <= CHAPTERS.length; ch++) {
      writeFileSync(file(job.profile, job.seed, ch), JSON.stringify(sim.save()));
      const row = chapter(sim, who, job.profile);
      rows.push({ ...row, profile: job.profile, seed: job.seed });
      if (!row.cleared || ch === CHAPTERS.length || ch === (job.until ?? CHAPTERS.length)) {
        // --until=N: stop after chapter N, leaving the snapshot for chapter N+1.
        if (row.cleared && ch < CHAPTERS.length) {
          if (bots.includes(job.profile)) who.tick(0.1); else sim.cmd({ type: 'nextChapter' });
          writeFileSync(file(job.profile, job.seed, ch + 1), JSON.stringify(sim.save()));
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
  const path = file(job.from ?? job.profile, job.seed, job.chapter);
  if (!existsSync(path)) return [{ profile: job.label, seed: job.seed, chapter: job.chapter, missing: true }];
  const sim = createSim({ save: JSON.parse(readFileSync(path, 'utf8')), practice: true, manualUpgrade: true, ...(data && { data }) });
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
  let a = of(1, 'lazy'); if (a.length) add(1, '대충 해도 깬다(느긋 봇 전원 통과, 다시 하기 합계 ≤1)', cleared(a) === a.length && losses(a) <= 1, cleared(a) + '/' + a.length + ', 패배 ' + losses(a));
  a = of(1, 'newbie'); if (a.length) add(1, '초보도 깬다(힌트만 따라 80% 이상 통과)', cleared(a) >= 0.8 * a.length, cleared(a) + '/' + a.length);
  a = of(1, 'normal'); if (a.length) add(1, '보통 봇 곳간 80 이상', barn(a) >= 80, '중앙 ' + barn(a));
  for (const ch of [2, 3]) {
    a = of(ch, 'normal'); const weak = of(ch, 'normal@lazy');
    if (a.length) add(ch, '잘 지었으면 넘는다(보통 봇 전원 통과, 판마다 패배 ≤2)', cleared(a) === a.length && a.every(r => r.losses <= 2), cleared(a) + '/' + a.length + ', 패배 ' + a.map(r => r.losses).join('/'));
    if (a.length) add(ch, '그래도 긴장(보통 봇 곳간 중앙 35~85, 물린 웨이브 ≥2)', barn(a) >= 35 && barn(a) <= 85 && mid(a.map(r => r.bitten)) >= 2, '곳간 ' + barn(a) + ', 물린 웨이브 ' + mid(a.map(r => r.bitten)));
    if (a.length && weak.length) add(ch, '기초가 약하면 힘들다(느긋 봇의 수비로 시작하면 곳간 −20 이상 또는 패배 +' + n(weak) + ')',
      barn(weak) <= barn(a) - 20 || losses(weak) >= losses(a) + weak.length, '곳간 ' + barn(a) + ' → ' + barn(weak) + ', 패배 ' + losses(a) + ' → ' + losses(weak));
    const lazy = of(ch, 'lazy'); if (lazy.length) add(ch, '대충 하면 막힌다(느긋 봇 패배 합계 ≥ 판 수의 절반 또는 통과 못 함)',
      cleared(lazy) < lazy.length || losses(lazy) >= lazy.length / 2 || lazy.some(r => r.missing), cleared(lazy) + '/' + lazy.length + ', 패배 ' + losses(lazy));
  }
  for (const ch of [4, 5]) {
    a = of(ch, 'normal'); const g = of(ch, 'good');
    if (a.length) add(ch, '끝까지 긴장(보통 봇 곳간 중앙 20~75, 물린 웨이브 ≥2)', barn(a) >= 20 && barn(a) <= 75 && mid(a.filter(r => !r.missing).map(r => r.bitten)) >= 2, '곳간 ' + barn(a));
    if (a.length) add(ch, '운이 따르면 넘는다(보통 봇 80% 이상 통과, 판마다 패배 ≤4)', cleared(a) >= 0.8 * a.length && a.every(r => r.missing || r.losses <= 4), cleared(a) + '/' + a.length + ', 패배 ' + a.map(r => r.missing ? '·' : r.losses).join('/'));
    if (g.length) add(ch, '실력이면 깬다(잘함 봇 전원 통과, 판마다 패배 ≤2)', cleared(g) === g.length && g.every(r => r.losses <= 2), cleared(g) + '/' + g.length + ', 패배 ' + g.map(r => r.missing ? '·' : r.losses).join('/'));
  }
  return checks;
}

if (!isMainThread && workerData?.stage) serveJobs(run);
else if (isMainThread && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const flags = process.argv.slice(2), opt = Object.fromEntries(flags.filter(a => a.includes('=')).map(a => a.replace(/^--/, '').split('=')));
  const seeds = Number(opt.seeds ?? 5), profiles = (opt.profiles ?? 'normal,good,lazy,newbie').split(',');
  const range = /^(\d)(?:-(\d))?$/.exec(opt.chapters ?? '1-5'), chapters = [1, 2, 3, 4, 5].filter(c => c >= +range[1] && c <= +(range[2] ?? range[1]));
  const tune = process.env.AG_TUNE ? JSON.parse(process.env.AG_TUNE) : null;
  const seedList = Array.from({ length: seeds }, (_, i) => i + 1);
  mkdirSync(DIR, { recursive: true });
  let jobs;
  if (flags.includes('--snap')) jobs = profiles.flatMap(profile => seedList.map(seed => ({ kind: 'snap', profile, seed, ...(opt.until && { until: +opt.until }) })));
  else {
    jobs = chapters.flatMap(ch => seedList.flatMap(seed => [
      ...profiles.map(profile => ({ kind: 'check', profile, label: profile, seed, chapter: ch, tune })),
      // A weak foundation: the normal bot on what the lazy bot left (chapters 2 and 3).
      ...(profiles.includes('normal') && profiles.includes('lazy') && (ch === 2 || ch === 3)
        ? [{ kind: 'check', profile: 'normal', from: 'lazy', label: 'normal@lazy', seed, chapter: ch, tune }] : []),
    ]));
  }
  const started = performance.now();
  const rows = (await runJobs(new URL(import.meta.url), jobs, { stage: true })).flat();
  const labels = [...profiles, 'normal@lazy'];
  if (tune) console.log('TUNING 덮어쓰기: ' + JSON.stringify(tune));
  for (const line of table(rows, chapters, labels)) console.log(line);
  const checks = verdicts(rows, chapters);
  for (const line of checks) console.log(line);
  console.log((flags.includes('--snap') ? '스냅샷 ' + jobs.length + '판' : '장별 ' + jobs.length + '판') + ' · ' + Math.round((performance.now() - started) / 1000) + '초');
  if (opt.json) writeFileSync(opt.json, JSON.stringify({ rows, checks }, null, 1));
}
