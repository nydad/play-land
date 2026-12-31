// 5.1.0 봇 한 판에서 자라는 일을 잰다 (docs/V5-GROWTH.md §8). v5-balance.mjs가 쓰고, 혼자서도 돈다.
//   node tools/v5-measure.mjs --who=casual --n=8 --stage=1 --draft=random --brace --first --no-skills
//   node tools/v5-measure.mjs --bench            제일 큰 웨이브에서 한 틱에 드는 시간 (다른 일이 없을 때 돌린다)
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { play, planner, wild, V5_FORMS } from './v5-bots.mjs';
import { V5_GROW } from '../src/data/v5/grow.js';

const SMALL = new Set(Object.keys(V5_GROW.small.hp));
export const WHO = { casual: { opt: { slip: 0.4 } }, careful: { opt: { slip: 0.1, sky: 1, alarm: 0.2 }, play: { roll: 'late', mound: true, guard: true } }, wild: { wild: true } };
export const mid = a => { const b = a.filter(x => x != null).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
export const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
export function measure({ stage, seed, who = 'casual', opt = {}, play: how = {}, name = null }) {
  const row = WHO[who], hits = Array(8).fill(0), falls = Array(8).fill(0), weight = Array(8).fill(0), ants = Array(8).fill(0), antHits = Array(8).fill(0), raw = Array(8).fill(0), waves = Array(8).fill(0), grow = [0], ups = [], small = new Map(), offers = [], bought = new Map(), waits = [], marks = [], picks = [], at = [];
  let kills = 0, best = 0, peak = 0, hero = 0, boom = 0, secret = 0, all = 0, logs = 0, last = null, cards = null, sweeps = [0, 0, 0], streak = 0, cracks = 0, debut = 0, rush = 0, braces = 0, first = null;
  const o = play({ stage, seed, think: row.wild ? wild() : planner({ ...row.opt, ...opt }), ...row.play, ...how, brace: how.brace && who === 'careful' ? 'wise' : how.brace, watch: (e, s) => {
    const i = Math.max(0, s.wave.latestIndex + 1); peak = Math.max(peak, s.enemies.length); last = s;
    if (e.type === 'spawn') { if (SMALL.has(e.enemy) && !e.elite) small.set(e.id, [i, e.enemy]); waves[i]++; }
    else if (e.type === 'hit' || e.type === 'dot') {
      all += e.dmg; if (e.by === 'secret') secret += e.dmg; else if (['hero', 'log', 'ult', 'fire'].includes(e.by) || e.dtype === 'fire') { hero += e.dmg; if (e.by === 'hero') boom += e.dmg; }
      if (e.type === 'hit' && small.has(e.id)) { const [i, kind] = small.get(e.id), n = e.dtype === 'frost' ? 0 : e.dtype === 'beam' ? 0.25 : 1; raw[i]++; hits[i] += n; if (kind === 'ant') antHits[i] += n; }
    } else if (e.type === 'kill') { kills++; first ??= s.t; if (small.has(e.id)) { const [i, kind] = small.get(e.id); falls[i]++; weight[i] += V5_GROW.small.hp[kind] / 45; if (kind === 'ant') ants[i]++; } at.push(s.t); while (at[0] < s.t - 1) at.shift(); best = Math.max(best, at.length); }
    else if (e.type === 'evolve' || e.type === 'build' || e.type === 'braced') { grow.push(s.t); if (e.type === 'braced') braces++; }
    else if (e.type === 'heroLevel') { grow.push(s.t); ups.push(Math.round(s.t)); }
    else if (e.type === 'logRoll') logs++; else if (e.type === 'sweep') sweeps[e.tier - 1]++; else if (e.type === 'streak') streak = Math.max(streak, e.n);
    else if (e.type === 'bossCrack') cracks++; else if (e.type === 'debut') { debut++; marks.push([e.form, e.count]); } else if (e.type === 'rushStart') rush++;
    else if (e.type === 'draftOffer') cards = s.grow.draft?.options.map(o => o.id ?? o.gift) ?? null;
    else if (e.type === 'draftTaken') { if (e.id) picks.push(e.id); if (cards) offers.push([cards, e.id ?? e.gift]); cards = null; }
    // 첫 발까지의 초. here: 진화할 때 사거리 안에 놈이 있었나.
    if (e.type === 'evolve' && e.level === 3) { const t = s.towers.find(x => x.id === e.towerId); bought.set(e.towerId, [s.t, s.enemies.some(o => (!o.hidden || o.revealed) && Math.hypot(o.x - t.x, o.z - t.z) <= t.range)]); }
    else if (e.type === 'debut' && bought.has(e.towerId)) { const [t, here] = bought.get(e.towerId); waits.push({ wait: s.t - t, here, far: !!e.far, count: e.count }); }
  } });
  grow.sort((a, b) => a - b); let gap = o.t - grow.at(-1); grow.forEach((t, i) => { if (i) gap = Math.max(gap, t - grow[i - 1]); });
  let climb = ups[0] ?? 0; ups.forEach((t, i) => { if (i) climb = Math.max(climb, t - ups[i - 1]); });
  return { stage, seed, won: o.won, barn: o.won ? o.barn : 0, wave: o.wave, t: o.t, kills, best, peak, hero: hero / all, boom: boom / all, secret: secret / all, logs, ups, climb, gap: Math.round(gap), sweeps, streak: last?.grow.streak.best ?? streak, cracks, debut, marks, rush, braces, picks,
    money: o.money, name, held: last?.grow.held ?? [], first: Math.round(first ?? 0), waves: waves.slice(1), shots: hits.slice(1).map((h, i) => falls[i + 1] ? h / falls[i + 1] : null), even: hits.slice(1).map((h, i) => weight[i + 1] ? h / weight[i + 1] : null), raw: raw.slice(1).map((h, i) => falls[i + 1] ? h / falls[i + 1] : null), ant: antHits.slice(1).map((h, i) => ants[i + 1] ? h / ants[i + 1] : null), finales: o.towers.filter(t => t.level === 3).map(t => t.form), life: o.bossLife ?? [], ordinary: o.lostOrdinary, boss: o.lostBoss, rejects: o.rejects, offers, waits, leak: o.leak ?? null, stayed: o.climb, wins: o.won };
}
export async function runAll(jobs, url = import.meta.url, workers = +(process.env.AG_WORKERS ?? 2)) {
  const queue = jobs.map((job, i) => [i, job]), out = [];
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, workers)) }, () => new Promise((done, fail) => {
    const w = new Worker(new URL(url)), next = () => { const job = queue.shift(); w.postMessage(job ?? null); if (!job) done(); };
    w.on('error', fail); w.on('message', ([i, row]) => { out[i] = row; next(); }); next();
  })));
  return out;
}
const f1 = x => x == null ? '-' : (Math.round(x * 10) / 10).toFixed(1);
export function line(rows) {
  const m = key => mid(rows.map(r => r[key])), pct = key => Math.round(100 * mean(rows.map(r => r[key])));
  return [`S${rows[0].stage} 승 ${rows.filter(r => r.won).length}/${rows.length} 곳간 ${Math.round(mean(rows.map(r => r.barn)))} (${rows.map(r => r.won ? r.barn : 'w' + r.wave).join(' ')}) ${m('t')}초`,
    `   킬 ${m('kills')} 1초최고 ${m('best')} 들판 ${m('peak')} 싹쓸이 ${[0, 1, 2].map(i => mid(rows.map(r => r.sweeps[i]))).join('/')} 몰아치기 ${m('streak')} | 대장 ${pct('hero')}% (부메랑 ${pct('boom')}) 비법 ${pct('secret')}% 통나무 ${m('logs')} | 남은 도토리 ${m('money')} 덧대기 ${m('braces')} 첫발 ${m('debut')} 틈 ${m('cracks')} 보스 ${mid(rows.flatMap(r => r.life))}초`,
    `   첫킬 ${m('first')} 레벨 ${Array.from({ length: 8 }, (_, i) => mid(rows.map(r => r.ups[i]))).join(' ')} 레벨틈 ${m('climb')} 자라는틈 ${m('gap')}(최악 ${Math.max(...rows.map(r => r.gap))}) | 마릿수 ${rows[0].waves.map((_, i) => mid(rows.map(r => r.waves[i]))).join(' ')}`,
    ...[['shots', '작은 놈 한 마리에 드는 발'], ['raw', '물줄기와 빛줄기까지 다 세면'], ['even', '체력 45에 드는 발'], ['ant', '개미 한 마리에 드는 발']].map(([key, word]) => { const r = rows[0][key].map((_, i) => mid(rows.map(o => o[key][i]))); return `   ${word} ${r.map(f1).join(' ')}  7/2 = ${Math.round(100 * r[6] / r[1])}%`; })].join('\n');
}
// 발: 작은 놈이 맞은 것만. 분수의 물결은 늦추는 것이라 안 세고, 1초에 네 번 치는 거울은 넷에 하나로 센다. raw는 그것까지 다 센 값이다.
// 봇 한 판을 돌리며 들판에 놈이 많은 틱만 잰다.
export function bench(stage, seed = 1, floor = 120) {
  const rows = []; play({ stage, seed, think: planner({ slip: 0.4 }), brace: true, time: (ms, n) => { rows.push([n, ms]); } });
  const top = Math.max(...rows.map(r => r[0])), big = rows.filter(r => r[0] >= Math.min(floor, top * 0.7)).map(r => r[1]).sort((a, b) => a - b);
  return { stage, most: top, ticks: big.length, mean: mean(big), p95: big[Math.floor(big.length * 0.95)], worst: big.at(-1), whole: mean(rows.map(r => r[1])) };
}
if (!isMainThread) parentPort.on('message', job => { if (!job) process.exit(0); parentPort.postMessage([job[0], measure(job[1])]); });
else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name, or) => process.argv.find(a => a.startsWith('--' + name + '='))?.split('=')[1] ?? or, has = name => process.argv.includes('--' + name), stages = arg('stage') ? arg('stage').split(',').map(Number) : [1, 2, 3, 4, 5];
  if (has('bench')) { for (const s of stages) { const b = bench(s); console.log(`S${s} 제일 많을 때 ${b.most}마리, 많은 틱 ${b.ticks}개 평균 ${b.mean.toFixed(2)}ms, 95% ${b.p95.toFixed(2)}ms, 최악 ${b.worst.toFixed(1)}ms, 판 전체 ${b.whole.toFixed(2)}ms`); } }
  else {
    const n = +arg('n', 6), draft = arg('draft', 'random'), jobs = stages.flatMap(stage => Array.from({ length: n }, (_, i) => ({ stage, seed: i + 1, who: arg('who', 'casual'), play: { draft, brace: has('brace'), first: has('first'), vary: +arg('vary', 0), night: has('night'), risk: +arg('risk', 0) } }))), out = await runAll(jobs);
    for (const s of stages) console.log(line(out.filter(r => r.stage === s)));
    if (has('picks')) console.log(out.map(r => r.picks.join(' ')).join('\n')); if (has('marks')) console.log(out.map(r => 'S' + r.stage + ' ' + r.marks.map(m => (V5_FORMS[m[0]].name) + ' ' + m[1]).join(', ')).join('\n'));
  }
}
