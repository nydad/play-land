// 5.0.0 밸런스 문 (docs/V5.md §6, docs/V5-DIRECTION.md H). 봇으로 다섯 판을 돌려 기준마다 통과/실패를 찍는다. 일꾼 둘(AG_WORKERS).
//   node tools/v5-balance.mjs                    전부 (5분쯤, 뒤에서 돌린다)
//   node tools/v5-balance.mjs --only=mono,few,pair,ban,bare,sold,risk,early,set,vary,night,wild,four,links,sites,plain,forms
//   --seeds=14 보통 봇의 씨앗 수   --stage=3 한 판만   --json=파일 판마다의 결과를 남긴다   --all 네 종류 조합 126가지 전부
// 봇은 재미를 재지 못한다. 실패가 있으면 종료 코드 1.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import { play, planner, seller, script, wild, V5_STAGES, V5_TOWERS, V5_FORMS } from './v5-bots.mjs';
import { duel, judge, COLUMNS } from './v5-forms.mjs';

const FAMILIES = Object.keys(V5_TOWERS), THINK = { planner, seller, wild, script: o => script(o.steps) };
if (!isMainThread) {
  parentPort.on('message', job => {
    if (!job) process.exit(0);
    if (job.duel) { parentPort.postMessage({ job, out: duel(job.duel, [job.col]) }); return; }
    const { stage, seed, who = 'planner', opt = {}, cut, play: how = {} } = job;
    const data = cut ? { MAP: { ...V5_STAGES[stage - 1].data.MAP, links: [] } } : null;
    const r = play({ stage, seed, think: THINK[who](opt), data, ...how });
    parentPort.postMessage({ job, out: { won: r.won, barn: r.barn, wave: r.wave, ordinary: r.lostOrdinary, boss: r.lostBoss, branchAt: r.branchAt, branchCan: r.branchCan, finaleWave: r.finaleWave, finales: r.finales, resos: r.resos, spent: r.spent, t: r.t,
      waveBarn: r.waveBarn, phase2: !!r.phase2, life: r.bossLife ?? [], open: r.open, sets: r.sets, steps: r.steps, forms: r.towers.filter(t => t.level === 3).map(t => t.form) } });
  });
} else {
  const arg = name => process.argv.find(a => a.startsWith('--' + name + '='))?.split('=')[1], only = arg('only')?.split(',') ?? null, want = k => !only || only.includes(k);
  const seedsN = +(arg('seeds') ?? 14), alone = +(arg('stage') ?? 0), jobs = [], add = (gate, row) => { if (!alone || row.stage === alone) jobs.push({ gate, ...row }); };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), CAREFUL = { roll: 'late', mound: true, guard: true }, casual = { slip: 0.4 }, steady = { slip: 0.1, sky: 1, alarm: 0.2 };   // 꼼꼼한 봇도 열에 하나는 딴 선택이다. 아니면 씨앗마다 같은 판만 잰다.
  if (want('plain')) for (const stage of range(1, 5)) { for (const seed of range(1, 8)) add('plain', { stage, seed, opt: steady, play: CAREFUL }); for (const seed of range(1, seedsN)) add('casual', { stage, seed, opt: casual }); }
  if (want('mono')) for (const f of FAMILIES) for (const stage of [3, 4, 5]) add('mono', { stage, seed: 1, opt: { families: [f] }, name: f });
  if (want('few')) for (const max of [2, 3]) for (const stage of [2, 3, 4, 5]) for (const seed of range(1, 10)) add('few', { stage, seed, opt: { max }, play: { brace: true }, name: max });   // 5.1.0: 덧대기까지 한다. 씨앗 둘로는 안 보였다.
  if (want('bare')) for (const stage of [3, 4, 5]) for (const seed of [1, 2, 3]) add('bare', { stage, seed, opt: { finaleOk: false } });
  if (want('pair')) FAMILIES.forEach((a, i) => FAMILIES.slice(i + 1).forEach(b => add('pair', { stage: 5, seed: 1, opt: { families: [a, b] }, play: CAREFUL, name: a + '+' + b })));
  if (want('ban')) for (const stage of range(1, 5)) for (const f of FAMILIES) add('ban', { stage, seed: 1, opt: { ...steady, slip: 0, families: FAMILIES.filter(x => x !== f) }, play: CAREFUL, name: f });
  if (want('sold')) for (const stage of [2, 3, 4, 5]) for (const seed of [1, 2]) for (const who of ['planner', 'seller']) add('sold', { stage, seed, who, opt: steady, play: CAREFUL });
  if (want('risk') || want('early')) for (const stage of range(1, 5)) for (const seed of [1, 2, 3, 4]) for (const name of ['base', 'risk', 'early']) if (name === 'base' || want(name)) add('bold', { stage, seed, name, opt: steady, play: { ...CAREFUL, risk: name === 'risk' ? 1 : 0, early: name === 'early' } });
  if (want('set')) for (const seed of range(1, seedsN)) for (const [stage, key, a, b] of [[2, 'roll', 'early', 'late'], [5, 'roll', 'early', 'late'], [4, 'fell', 'E', 'W']]) for (const side of [a, b]) add('set', { stage, seed, opt: casual, play: { [key]: side }, name: side });
  if (want('night')) for (const stage of range(1, 5)) { for (const seed of range(1, 8)) add('night', { stage, seed, name: 'careful', opt: steady, play: { ...CAREFUL, brace: 'wise', night: true, vary: 1 + seed % 6 } }); for (const seed of range(1, 4)) add('night', { stage, seed, who: 'wild', name: 'wild', play: { night: true, vary: seed } }); }
  if (want('wild')) for (const seed of range(1, 14)) for (const stage of range(1, 5)) add('wild', { stage, seed, who: 'wild' });
  const fours = [];
  for (let a = 0; a < 9; a++) for (let b = a + 1; b < 9; b++) for (let d = b + 1; d < 9; d++) for (let e = d + 1; e < 9; e++) fours.push([a, b, d, e].map(i => FAMILIES[i]));
  if (want('four')) fours.forEach((families, i) => { if (process.argv.includes('--all') || (i * 5) % 126 < 36) add('four', { stage: 5, seed: 1, opt: { families }, name: families.join('+') }); });
  if (want('links')) for (const stage of [2, 3, 4, 5]) for (const seed of [1, 2]) for (const cut of [false, true]) add('links', { stage, seed, cut });
  if (want('sites')) for (const stage of [2, 3, 4, 5]) for (const seed of [1, 2]) for (const sites of ['good', 'bad']) add('sites', { stage, seed, opt: { sites }, name: sites });
  if (want('forms') && !alone) for (const stage of [2, 3]) for (const col of Object.keys(COLUMNS)) add('forms', { duel: Object.values(V5_FORMS).filter(f => f.stage === stage).map(f => f.id), col, stage });
  const out = [], started = Date.now(), n = Math.max(1, Math.min(4, +(process.env.AG_WORKERS ?? 2)));
  async function drain(queue) {
    await Promise.all(Array.from({ length: n }, () => new Promise((done, fail) => {
      const w = new Worker(new URL(import.meta.url)), next = () => { const job = queue.shift(); w.postMessage(job ?? null); if (!job) done(); };
      w.on('error', fail); w.on('message', row => { out.push(row); next(); }); next();
    })));
  }
  await drain(jobs.slice());
  // 첫 판의 정답: 생각하는 봇이 정해진 판에서 산 차례를 그대로 외워 바뀐 판 여섯에서 되풀이한다.
  if (want('vary')) {
    const first = []; for (const stage of range(1, 5)) if (!alone || stage === alone) first.push({ gate: 'learn', stage, seed: 1, play: CAREFUL });
    await drain(first); const again = [];
    for (const r of out.filter(x => x.job.gate === 'learn')) for (const vary of range(0, 6)) again.push({ gate: 'vary', stage: r.job.stage, seed: 1, who: 'script', opt: { steps: r.out.steps }, play: { ...CAREFUL, vary }, name: vary });
    jobs.push(...first, ...again); await drain(again);
  }
  if (arg('json')) writeFileSync(arg('json'), JSON.stringify(out.map(({ job, out: o }) => ({ ...job, opt: undefined, play: undefined, ...o }))));
  let bad = 0;
  const say = (ok, text) => { if (!ok) bad++; console.log((ok ? '통과  ' : '실패  ') + text); };
  const of = (gate, name) => out.filter(r => r.job.gate === gate && (name === undefined || r.job.name === name)), avg = a => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)), mean = (rows, key) => avg(rows.map(r => r.out[key])), won = rows => rows.filter(r => r.out.won), rate = rows => Math.round(100 * won(rows).length / Math.max(1, rows.length));
  const stages = rows => [...new Set(rows.map(r => r.job.stage))].sort(), byStage = (rows, f) => stages(rows).map(s => 'S' + s + ' ' + f(rows.filter(r => r.job.stage === s))).join(' | '), marks = x => x.map(r => r.out.won ? '승' + r.out.barn : 'w' + r.out.wave).join(' ');
  if (want('plain')) {
    const show = x => '승 ' + won(x).length + ' 곳간 ' + mean(x, 'barn') + ' 자루 ' + mean(x, 'ordinary') + ' 우두머리 ' + mean(x, 'boss') + ' ' + mean(x, 't') + '초 끝 ' + marks(x);
    const good = of('plain'), light = of('casual'), rows = [...good, ...light], ordinary = mean(won(light), 'ordinary');
    // 보통 봇: 열에 넷은 딴 선택이다. 표본이 작아 한 판 승률은 열다섯쯤 흔들린다.
    const aim = [85, 70, 60, 55, 45], got = stages(light).map(s => [s, rate(light.filter(r => r.job.stage === s))]);
    say(got.every(([s, v]) => Math.abs(v - aim[s - 1]) <= 15), '보통 봇 승률: ' + got.map(([s, v]) => 'S' + s + ' ' + v + '% (목표 ' + aim[s - 1] + ')').join(' ')); console.log('      ' + byStage(light, show));
    say(won(good).length >= good.length * 0.9 && stages(good).every(s => mean(good.filter(r => r.job.stage === s), 'barn') >= 65 || s === 1), '꼼꼼한 봇(곳간 65-90): 승 ' + won(good).length + '/' + good.length + '  ' + byStage(good, show));
    const TABLE = [[100, 100, 96, 82, 78, 64, 45], [100, 96, 92, 76, 70, 55, 35], [100, 100, 92, 78, 58, 48, 25], [100, 94, 88, 68, 60, 45, 20], [96, 90, 78, 60, 50, 32, 10]]; let wide = 0;
    for (const s of stages(rows)) for (const [who, x] of [['보통', light], ['꼼꼼', good]]) {
      const mine = x.filter(r => r.job.stage === s), line = range(0, 6).map(i => Math.round(mine.reduce((k, r) => k + (r.out.waveBarn[i] ?? 0), 0) / Math.max(1, mine.length)));
      if (who === '보통') wide = Math.max(wide, ...line.map((v, i) => Math.abs(v - TABLE[s - 1][i]))); console.log('      S' + s + ' ' + who + ' 웨이브 끝 곳간 ' + line.join(' ') + (who === '보통' ? '   목표 ' + TABLE[s - 1].join(' ') : ''));
    }
    say(wide <= 10, '곳간 표: 가장 먼 칸이 ' + wide + ' (문은 10)');
    const second = x => Math.round(100 * x.filter(r => r.out.phase2).length / Math.max(1, x.filter(r => r.out.wave === 7).length));
    say(second(light) >= 90 && second(good) >= 70, '둘째 국면에 닿음: 보통 ' + second(light) + '% ' + byStage(light, second) + ', 꼼꼼 ' + second(good) + '% ' + byStage(good, second));
    const life = x => avg(x.flatMap(r => r.out.life)), lives = stages(rows).map(s => life(rows.filter(r => r.job.stage === s)));
    say(lives.every(v => v >= 40 && v <= 65), '우두머리 수명(잡은 것): ' + byStage(rows, x => life(x) + '초') + '  꼼꼼 ' + byStage(good, x => life(x)));
    const at = (x, key = 'branchAt') => x.map(r => Math.round(r.out[key] ?? 999)).sort((a, b) => a - b);
    say(at(rows, 'branchCan').at(-1) <= 60, '첫 갈래: 살 돈이 늦어도 ' + at(rows, 'branchCan').at(-1) + '초에 있다. 산 때는 꼼꼼 ' + at(good).at(-1) + '초까지, 보통 가운데 값 ' + at(light)[light.length >> 1] + '초');
    const waves = rows.map(r => r.out.finaleWave ?? 9), on = waves.filter(w => w >= 3 && w <= 5).length;
    say(on >= rows.length * 0.8, '첫 완성형: 3-5웨이브 ' + on + '/' + rows.length + '  ' + byStage(rows, x => x.map(r => r.out.finaleWave ?? '-').join('')));
    say(ordinary >= 10 && ordinary <= 40, '보통 봇이 이긴 판에서 보통 동물이 가져간 곳간 ' + ordinary + '%  ' + byStage(won(light), x => mean(x, 'ordinary')));
  }
  const loses = (gate, text) => { const rows = of(gate), w = won(rows); say(!w.length, text + ' 승 ' + w.length + '/' + rows.length + (w.length ? ' (' + w.map(r => (r.job.name ?? '') + ' S' + r.job.stage + ' ' + r.out.barn).join(', ') + ')' : '')); };
  if (want('mono')) loses('mono', '한 종류만: S3-5');
  if (want('few')) { const two = of('few', 2), three = of('few', 3), most = Math.max(...stages(three).map(s => rate(three.filter(r => r.job.stage === s)))); say(!won(two).length && rate(three) <= 25 && most <= 35, '초소 둘은 다 지고, 셋은 넷에 하나 아래 (한 판에서도 35%까지): 둘 ' + won(two).length + '/' + two.length + ', 셋 ' + byStage(three, x => rate(x) + '% 곳간 ' + mean(x, 'barn'))); }
  if (want('bare')) { const rows = of('bare'); say(rate(rows) <= 25, '완성형 없이, S3-5 (넷에 하나까지): 승 ' + won(rows).length + '/' + rows.length); }
  if (want('pair')) { const rows = of('pair'), w = won(rows).sort((a, b) => b.out.barn - a.out.barn); say(w.length <= 6, '두 종류만 (여섯까지): S5 승 ' + w.length + '/' + rows.length + '  ' + w.map(r => r.job.name + ' ' + r.out.barn).join(', ')); }
  if (want('ban')) { const rows = of('ban'), low = rows.filter(r => r.out.barn < 40); say(!low.length, '한 종류를 금지: 곳간 40 아래 ' + low.length + '/' + rows.length + '  ' + low.map(r => 'S' + r.job.stage + ' -' + r.job.name + ' ' + r.out.barn).join(', ')); }
  if (want('sold')) { const a = of('sold').filter(r => r.job.who === 'planner'), b = of('sold').filter(r => r.job.who === 'seller'); say(mean(a, 'barn') - mean(b, 'barn') >= 20, '이웃을 팔고 진화: 곳간 ' + mean(b, 'barn') + ', 안 팔면 ' + mean(a, 'barn') + '  ' + byStage(a, marks) + ' > ' + byStage(b, marks)); }
  if (want('risk')) { const a = of('bold', 'base'), b = of('bold', 'risk'), gap = mean(a, 'barn') - mean(b, 'barn'); say(gap >= 10 && gap <= 25 && rate(b) >= 60, '위험 둘 다: 곳간 ' + mean(b, 'barn') + ', 안 받으면 ' + mean(a, 'barn') + ', 승률 ' + rate(b) + '%  ' + byStage(b, marks) + '  (안 받으면 ' + byStage(a, marks) + ')'); }
  if (want('early')) { const a = of('bold', 'base'), b = of('bold', 'early'); say(mean(b, 'barn') <= mean(a, 'barn') + 5 && rate(b) >= 40, '일찍 부르기: 곳간 ' + mean(b, 'barn') + ' 승률 ' + rate(b) + '% ' + mean(b, 't') + '초, 안 부르면 ' + mean(a, 'barn') + ' ' + rate(a) + '% ' + mean(a, 't') + '초'); }
  if (want('set')) for (const [stage, a, b, text] of [[2, 'early', 'late', '바위'], [5, 'early', 'late', '더미'], [4, 'E', 'W', '소나무']]) {
    const x = of('set', a).filter(r => r.job.stage === stage), y = of('set', b).filter(r => r.job.stage === stage); if (x.length) say(Math.abs(rate(x) - rate(y)) <= 15, text + ': ' + a + ' ' + rate(x) + '% 곳간 ' + mean(x, 'barn') + ', ' + b + ' ' + rate(y) + '% 곳간 ' + mean(y, 'barn'));
  }
  if (want('vary')) for (const stage of stages(of('vary'))) { const x = of('vary').filter(r => r.job.stage === stage).sort((p, q) => p.job.name - q.job.name), base = x[0].out.barn, less = x.slice(1).filter(r => base - r.out.barn >= 15).length; say(less >= 3, 'S' + stage + ' 외운 차례: 첫 판 ' + base + ', 바뀐 판 ' + x.slice(1).map(r => r.out.barn).join(' ') + '  (15 넘게 덜 남긴 판 ' + less + '/6)'); }
  if (want('night')) { const a = of('night', 'careful'), b = of('night', 'wild'); say(rate(a) >= 40 && rate(b) <= 25, '밤 1단 (5.2.0: 사다리의 첫 단이라 전보다 쉽다. 다섯 단의 문은 v5-gates --only=night): 꼼꼼한 봇 ' + rate(a) + '% ' + byStage(a, x => rate(x)) + ', 무작위 ' + won(b).length + '/' + b.length); }
  if (want('wild')) {
    const rows = of('wild'), seeds = [...new Set(rows.map(r => r.job.seed))], run = range(1, 5).reduce((p, s) => p * rate(rows.filter(r => r.job.stage === s)) / 100, 1), all = seeds.filter(k => rows.filter(r => r.job.seed === k).every(r => r.out.won)).length;
    say(run <= 0.15 && all / seeds.length <= 0.15, '무작위: 1-5 연속 통과 ' + (100 * run).toFixed(1) + '% (판별 승률의 곱), 씨앗 ' + all + '/' + seeds.length + '  ' + byStage(rows, x => rate(x) + '%'));
  }
  if (want('four')) { const rows = of('four'), w = won(rows).sort((a, b) => b.out.barn - a.out.barn); say(w.length >= 6 && w.length < rows.length, '네 종류: 스테이지 5 승 ' + w.length + '/' + rows.length + '  ' + w.slice(0, 8).map(r => r.job.name + ' ' + r.out.barn).join(', ')); }
  if (want('links')) {
    const rows = of('links'), on = rows.filter(r => !r.job.cut), off = rows.filter(r => r.job.cut);
    say(mean(on, 'barn') - mean(off, 'barn') >= 25 || won(on).length - won(off).length >= rows.length / 4, '이음: 이은 판 승 ' + won(on).length + '/' + on.length + ' 곳간 ' + mean(on, 'barn') + ', 끊은 판 승 ' + won(off).length + '/' + off.length + ' 곳간 ' + mean(off, 'barn'));
  }
  if (want('sites')) { const a = of('sites', 'good'), b = of('sites', 'bad'); say(mean(a, 'barn') - mean(b, 'barn') >= 30, '터: 좋은 터 곳간 ' + mean(a, 'barn') + ', 나쁜 터 ' + mean(b, 'barn')); }
  if (want('ban') && want('four') && want('plain')) {
    // 판마다 곳간을 가장 많이 남긴 판 여섯에 든 완성형들.
    const top = new Set(); for (const s of range(1, 5)) for (const r of won(out.filter(x => x.job.stage === s && x.job.gate !== 'forms' && !x.job.play?.vary)).sort((a, b) => b.out.barn - a.out.barn || a.out.finales - b.out.finales).slice(0, 6)) for (const f of r.out.forms) top.add(f);
    const none = Object.values(V5_FORMS).filter(f => f.stage === 3 && !top.has(f.id)).map(f => f.name + '(' + f.id + ')'); say(!none.length, '완성형 열여덟 가운데 좋은 판 여섯에 든 것 ' + top.size + (none.length ? ', 빠진 것 ' + none.join(', ') : ''));
  }
  if (want('forms') && !alone) for (const stage of [2, 3]) {
    const table = Object.assign({}, ...of('forms').filter(r => r.job.stage === stage).map(r => r.out)), { best, near } = judge(table), ids = Object.values(V5_FORMS).filter(f => f.stage === stage).map(f => f.id);
    const none = ids.filter(id => !near[id]), many = Object.entries(best).filter(([, v]) => v.length >= 3);
    say(!none.length && !many.length, (stage === 2 ? '갈래' : '완성형') + ' 열여덟: 1등(90%)이 없는 것 ' + (none.join(' ') || '없음') + ', 셋 이상 1등 ' + (many.map(([id, v]) => id + '(' + v.join(' ') + ')').join(' ') || '없음'));
  }
  console.log(jobs.length + '판 ' + Math.round((Date.now() - started) / 1000) + '초, 실패 ' + bad);
  process.exit(bad ? 1 : 0);
}
