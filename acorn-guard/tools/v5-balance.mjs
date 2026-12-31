// 5.0.0 밸런스 문 (docs/V5.md §6). 스크립트 봇으로 다섯 판을 돌려 기준마다 통과/실패를 찍는다. 일꾼 둘(AG_WORKERS), 1분 남짓.
//   node tools/v5-balance.mjs            전부 (네 종류 조합은 36가지 표본)
//   node tools/v5-balance.mjs --all      네 종류 조합 126가지 전부
//   node tools/v5-balance.mjs --only=mono,two,wild,four,forms,links,sites,plain
// 봇은 재미를 재지 못한다. 실패가 있으면 종료 코드 1.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { play, planner, wild, V5_STAGES, V5_TOWERS, V5_FORMS } from './v5-bots.mjs';
import { duel, judge, COLUMNS } from './v5-forms.mjs';

const FAMILIES = Object.keys(V5_TOWERS);
if (!isMainThread) {
  parentPort.on('message', job => {
    if (!job) process.exit(0);
    if (job.duel) { parentPort.postMessage({ job, out: duel(job.duel, [job.col]) }); return; }
    const { stage, seed, who, opt = {}, cut } = job;
    const data = cut ? { MAP: { ...V5_STAGES[stage - 1].data.MAP, links: [] } } : null;
    const r = play({ stage, seed, think: who === 'wild' ? wild(opt) : planner(opt), data });
    parentPort.postMessage({ job, out: { won: r.won, barn: r.barn, wave: r.wave, ordinary: r.lostOrdinary, boss: r.lostBoss, branchAt: r.branchAt, branchCan: r.branchCan, finaleWave: r.finaleWave, finales: r.finales, resos: r.resos, spent: r.spent, t: r.t, waveBarn: r.waveBarn } });
  });
} else {
  const arg = name => process.argv.find(a => a.startsWith('--' + name + '='))?.split('=')[1], only = arg('only')?.split(',') ?? null, want = k => !only || only.includes(k);
  const jobs = [], add = (gate, row) => jobs.push({ gate, ...row });
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  if (want('mono')) for (const f of FAMILIES) for (const stage of [3, 4, 5]) add('mono', { stage, seed: 1, opt: { families: [f] }, name: f });
  if (want('two')) for (const stage of [2, 3, 4, 5]) for (const seed of [1, 2]) add('two', { stage, seed, opt: { max: 2 } });
  if (want('wild')) for (const seed of range(1, 14)) for (const stage of range(1, 5)) add('wild', { stage, seed, who: 'wild' });
  const fours = [];
  for (let a = 0; a < 9; a++) for (let b = a + 1; b < 9; b++) for (let d = b + 1; d < 9; d++) for (let e = d + 1; e < 9; e++) fours.push([a, b, d, e].map(i => FAMILIES[i]));
  if (want('four')) fours.forEach((families, i) => { if (process.argv.includes('--all') || (i * 5) % 126 < 36 * 126 / 126) add('four', { stage: 5, seed: 1, opt: { families }, name: families.join('+') }); });
  if (want('links')) for (const stage of [2, 3, 4, 5]) for (const seed of [1, 2]) for (const cut of [false, true]) add('links', { stage, seed, cut });
  if (want('sites')) for (const stage of [2, 3, 4, 5]) for (const seed of [1, 2]) for (const sites of ['good', 'bad']) add('sites', { stage, seed, opt: { sites }, name: sites });
  if (want('plain')) for (const stage of range(1, 5)) { for (const seed of [1, 2]) add('plain', { stage, seed }); for (const seed of range(1, 14)) add('casual', { stage, seed, opt: { slip: 0.4 } }); }
  if (want('forms')) for (const stage of [2, 3]) for (const col of Object.keys(COLUMNS)) add('forms', { duel: Object.values(V5_FORMS).filter(f => f.stage === stage).map(f => f.id), col, stage });
  const out = [], started = Date.now(), queue = jobs.slice(), n = Math.max(1, Math.min(4, +(process.env.AG_WORKERS ?? 2)));
  await Promise.all(Array.from({ length: n }, () => new Promise((done, fail) => {
    const w = new Worker(new URL(import.meta.url)), next = () => { const job = queue.shift(); w.postMessage(job ?? null); if (!job) done(); };
    w.on('error', fail); w.on('message', row => { out.push(row); next(); }); next();
  })));
  let bad = 0;
  const say = (ok, text) => { if (!ok) bad++; console.log((ok ? '통과  ' : '실패  ') + text); };
  const of = gate => out.filter(r => r.job.gate === gate), mean = (rows, key) => Math.round(rows.reduce((s, r) => s + r.out[key], 0) / Math.max(1, rows.length));
  const byStage = (rows, f) => [...new Set(rows.map(r => r.job.stage))].sort().map(s => 'S' + s + ' ' + f(rows.filter(r => r.job.stage === s))).join(' | ');
  if (want('mono')) { const rows = of('mono'), won = rows.filter(r => r.out.won); say(!won.length, '한 종류만: 스테이지 3-5 승 ' + won.length + '/' + rows.length + (won.length ? ' (' + won.map(r => r.job.name + ' S' + r.job.stage + ' 곳간 ' + r.out.barn).join(', ') + ')' : '')); }
  if (want('two')) { const rows = of('two'), won = rows.filter(r => r.out.won); say(!won.length, '초소 둘만: 스테이지 2-5 승 ' + won.length + '/' + rows.length + '  ' + byStage(rows, x => x.map(r => r.out.won ? '승' + r.out.barn : 'w' + r.out.wave).join(' '))); }
  if (want('wild')) {
    const rows = of('wild'), rate = s => { const x = rows.filter(r => r.job.stage === s); return x.filter(r => r.out.won).length / x.length; }, run = range(1, 5).reduce((p, s) => p * rate(s), 1);
    const seeds = [...new Set(rows.map(r => r.job.seed))], all = seeds.filter(k => rows.filter(r => r.job.seed === k).every(r => r.out.won)).length;
    say(run <= 0.15 && all / seeds.length <= 0.15, '무작위: 1-5 연속 통과 ' + (100 * run).toFixed(1) + '% (판별 승률의 곱), 씨앗 ' + all + '/' + seeds.length + '  ' + range(1, 5).map(s => 'S' + s + ' ' + Math.round(100 * rate(s)) + '%').join(' '));
  }
  if (want('four')) { const rows = of('four'), won = rows.filter(r => r.out.won).sort((a, b) => b.out.barn - a.out.barn); say(won.length >= 6 && won.length < rows.length, '네 종류: 스테이지 5 승 ' + won.length + '/' + rows.length + '  ' + won.slice(0, 8).map(r => r.job.name + ' ' + r.out.barn).join(', ')); }
  if (want('links')) {
    const rows = of('links'), on = rows.filter(r => !r.job.cut), off = rows.filter(r => r.job.cut), wins = x => x.filter(r => r.out.won).length;
    say(mean(on, 'barn') - mean(off, 'barn') >= 25 || wins(on) - wins(off) >= rows.length / 4, '이음: 이은 판 승 ' + wins(on) + '/' + on.length + ' 곳간 ' + mean(on, 'barn') + ', 끊은 판 승 ' + wins(off) + '/' + off.length + ' 곳간 ' + mean(off, 'barn') + '  ' + byStage(rows, x => mean(x.filter(r => !r.job.cut), 'barn') + '>' + mean(x.filter(r => r.job.cut), 'barn')));
  }
  if (want('sites')) { const rows = of('sites'), a = rows.filter(r => r.job.name === 'good'), b = rows.filter(r => r.job.name === 'bad'); say(mean(a, 'barn') - mean(b, 'barn') >= 30, '터: 좋은 터 곳간 ' + mean(a, 'barn') + ', 나쁜 터 ' + mean(b, 'barn') + '  ' + byStage(rows, x => mean(x.filter(r => r.job.name === 'good'), 'barn') + '>' + mean(x.filter(r => r.job.name === 'bad'), 'barn'))); }
  if (want('plain')) {
    const show = x => '승 ' + x.filter(r => r.out.won).length + ' 곳간 ' + mean(x, 'barn') + ' 자루 ' + mean(x, 'ordinary') + ' 대장 ' + mean(x, 'boss') + ' ' + mean(x, 't') + '초';
    const good = of('plain'), rows = [...good, ...of('casual')], casual = of('casual'), won = good.filter(r => r.out.won), kept = casual.filter(r => r.out.won), ordinary = mean(kept, 'ordinary');
    say(kept.length >= casual.length * 0.5, '보통 봇(열에 넷은 딴 선택): 승 ' + kept.length + '/' + casual.length + '  ' + byStage(casual, show));
    say(won.length >= good.length * 0.9, '생각하는 봇: 승 ' + won.length + '/' + good.length + '  ' + byStage(good, show));
    // 판마다 목표 승률과 웨이브 끝 곳간 (docs/V5-DIRECTION.md B). 표본 열넷이라 한 판 승률은 열다섯쯤 흔들린다.
    const aim = [85, 70, 60, 55, 45], got = range(1, 5).map(s => { const x = casual.filter(r => r.job.stage === s); return Math.round(100 * x.filter(r => r.out.won).length / x.length); });
    say(got.every((v, i) => Math.abs(v - aim[i]) <= 20), '보통 봇 판별 승률: ' + got.map((v, i) => 'S' + (i + 1) + ' ' + v + '% (목표 ' + aim[i] + ')').join(' '));
    for (const s of range(1, 5)) for (const [who, x] of [['보통', casual], ['생각', good]]) { const rows = x.filter(r => r.job.stage === s); console.log('      S' + s + ' ' + who + ' 웨이브 끝 곳간 ' + range(0, 6).map(i => Math.round(rows.reduce((n, r) => n + (r.out.waveBarn[i] ?? 0), 0) / rows.length)).join(' ')); }
    const at = (x, key = 'branchAt') => x.map(r => Math.round(r.out[key] ?? 999)).sort((a, b) => a - b);
    // 문은 '살 수 있는가'를 잰다. 언제 사는지는 봇의 마음이라 곁에 적기만 한다.
    say(at(rows, 'branchCan').at(-1) <= 60, '첫 갈래: 살 돈이 늦어도 ' + at(rows, 'branchCan').at(-1) + '초에 있다. 생각하는 봇이 산 때는 늦어도 ' + at(good).at(-1) + '초 (보통 봇 가운데 값 ' + at(casual)[casual.length >> 1] + '초, 늦으면 ' + at(casual).at(-1) + '초)');
    const waves = rows.map(r => r.out.finaleWave ?? 9), on = waves.filter(w => w >= 3 && w <= 5).length;
    say(on >= rows.length * 0.8, '첫 완성형: 3-5웨이브 ' + on + '/' + rows.length + '  ' + byStage(rows, x => x.map(r => r.out.finaleWave).join(' ')));
    say(ordinary >= 10 && ordinary <= 40, '보통 봇이 이긴 판에서 보통 동물이 가져간 곳간 ' + ordinary + '%');
  }
  if (want('forms')) for (const stage of [2, 3]) {
    const table = Object.assign({}, ...of('forms').filter(r => r.job.stage === stage).map(r => r.out)), { best, near } = judge(table), ids = Object.values(V5_FORMS).filter(f => f.stage === stage).map(f => f.id);
    const none = ids.filter(id => !near[id]), many = Object.entries(best).filter(([, v]) => v.length >= 3);
    say(!none.length && !many.length, (stage === 2 ? '갈래' : '완성형') + ' 열여덟: 1등(90%)이 없는 것 ' + (none.join(' ') || '없음') + ', 셋 이상 1등 ' + (many.map(([id, v]) => id + '(' + v.join(' ') + ')').join(' ') || '없음'));
  }
  console.log(jobs.length + '판 ' + Math.round((Date.now() - started) / 1000) + '초, 실패 ' + bad);
  process.exit(bad ? 1 : 0);
}
