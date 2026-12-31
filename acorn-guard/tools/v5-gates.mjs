// 5.1.0 자라는 일의 문 (docs/V5-GROWTH.md §8). 옛 문(한 종류, 초소 몇 개, 밤, 바뀐 판)은 v5-balance.mjs에 있다.
//   node tools/v5-gates.mjs --only=casual,careful,wild,good,force --n=14 --stage=1,2
//   force는 한 장마다 판마다 --force=4 판이라 오래 걸린다 (--ids=relay,boil 로 나눈다).
import { runAll, line, mean, mid } from './v5-measure.mjs';
import { SECRETS, SECRET_ORDER } from '../src/data/v5/secrets.js';

const arg = (name, or) => process.argv.find(a => a.startsWith('--' + name + '='))?.split('=')[1] ?? or, only = arg('only', 'casual,careful,wild').split(','), n = +arg('n', 14), stages = arg('stage', '1,2,3,4,5').split(',').map(Number), url = new URL('./v5-measure.mjs', import.meta.url).href;
const AIM = [90, 80, 75, 65, 60], NEAR = 12;
const jobs = (count, more) => stages.flatMap(stage => Array.from({ length: count }, (_, i) => ({ stage, seed: i + 1, ...more, play: { brace: true, draft: 'random', ...more.play } })));
const split = rows => stages.map(s => rows.filter(r => r.stage === s)), rate = rows => Math.round(100 * rows.filter(r => r.won).length / Math.max(1, rows.length)), barn = rows => Math.round(mean(rows.map(r => r.barn)));
let bad = 0;
const say = (ok, text) => { if (!ok) bad++; console.log((ok ? '통과  ' : '실패  ') + text); }, each = (rows, f) => split(rows).map((r, i) => 'S' + stages[i] + ' ' + f(r)).join(' | ');
let casual = null;
if (only.some(x => x === 'casual' || x === 'good' || x === 'top')) casual = await runAll(jobs(n, { who: 'casual' }), url);
if (only.includes('casual')) {
  const by = split(casual), all = f => by.every(f), med = (r, f) => mid(r.map(f)), top = r => Math.max(...r);
  say(all((r, i) => Math.abs(rate(r) - AIM[stages[i] - 1]) <= NEAR), `처음 온 사람 (${n}판씩, 목표 ${stages.map(s => AIM[s - 1]).join('/')} ±${NEAR}): ` + each(casual, r => rate(r) + '%'));
  for (const r of by) console.log(line(r).replace(/^/gm, '      '));
  say(all(r => med(r, x => x.ups[0]) <= 45), '첫 레벨 45초 안 (가운뎃값, 가장 늦은 판): ' + each(casual, r => med(r, x => x.ups[0]) + '/' + top(r.map(x => x.ups[0] ?? 999))));
  say(all(r => r.filter(x => x.won).every(x => x.ups.length === 8)), '이긴 판은 레벨이 여덟 번: ' + each(casual, r => mid(r.map(x => x.ups.length))));
  say(all(r => med(r, x => x.climb) <= 75), '레벨 사이 가장 긴 틈 75초 아래: ' + each(casual, r => med(r, x => x.climb)));
  say(all(r => med(r, x => x.gap) <= 45), '자라는 일 없는 틈 45초까지: ' + each(casual, r => med(r, x => x.gap)));
  say(all(r => med(r, x => x.kills) >= 750) && all(r => med(r, x => x.best) >= 30) && all(r => med(r, x => x.sweeps[0]) >= 25), '킬 750, 1초 최고 30, 싹쓸이 1이 25번: ' + each(casual, r => [med(r, x => x.kills), med(r, x => x.best), med(r, x => x.sweeps[0])].join('/')));
  for (const [key, word] of [['shots', '작은 놈 한 마리에 드는 발'], ['raw', '물줄기까지 다 센 발'], ['ant', '개미 한 마리에 드는 발']]) { const f = r => Math.round(100 * med(r, x => x[key][6]) / med(r, x => x[key][1])); const ok = all(r => f(r) <= 60); if (key === 'shots') say(ok, word + ', 7웨이브 ÷ 2웨이브 60% 아래: ' + each(casual, r => f(r) + '%')); else console.log('      ' + word + ': ' + each(casual, r => f(r) + '%')); }
  say(all(r => mean(r.map(x => x.hero)) < 0.3), '대장 몫 (부메랑, 꿀, 통나무) 30% 아래: ' + each(casual, r => Math.round(100 * mean(r.map(x => x.hero))) + '%')); say(all(r => mean(r.map(x => x.secret)) < 0.35), '비법 몫 35% 아래: ' + each(casual, r => Math.round(100 * mean(r.map(x => x.secret))) + '%'));
  const fuel = casual.filter(x => x.held.some(h => h.id === 'fuel')), bare = casual.filter(x => !fuel.includes(x)); say(mid(bare.map(x => x.logs)) >= 4 && mid(bare.map(x => x.logs)) <= 7 && Math.max(0, ...fuel.map(x => x.logs)) <= 10, `통나무 4~7번: 가운뎃값 ${mid(bare.map(x => x.logs))} (${Math.min(...bare.map(x => x.logs))}~${Math.max(...bare.map(x => x.logs))}), 땔감 ${mid(fuel.map(x => x.logs))} (가장 많은 판 ${Math.max(0, ...fuel.map(x => x.logs))}, ${fuel.length}판)`);
  say(all(r => med(r.filter(x => x.won), x => x.money) < 100), '이긴 판 끝에 남은 도토리 100 아래: ' + each(casual, r => med(r.filter(x => x.won), x => x.money)));
}
if (only.includes('careful')) { const r = await runAll(jobs(Math.min(n, 10), { who: 'careful' }), url); say(split(r).every(x => rate(x) > 85), `생각하는 봇 (${Math.min(n, 10)}판씩) 85% 넘게: ` + each(r, x => rate(x) + '% 곳간 ' + barn(x))); }
if (only.includes('wild')) { const r = await runAll(jobs(n, { who: 'wild' }), url); say(split(r).every((x, i) => stages[i] === 1 || rate(x) < 35), `아무렇게나 두는 봇 (${n}판씩) 2~5판 35% 아래: ` + each(r, x => rate(x) + '%')); }
if (only.includes('good')) { const r = await runAll(jobs(n, { who: 'casual', play: { draft: 'good' } }), url); say(barn(r) - barn(casual) >= 12, `잘 고르면 곳간 +12: ${barn(casual)} → ${barn(r)} (이김 ${rate(casual)} → ${rate(r)}%)  ` + each(r, x => rate(x) + '% ' + barn(x))); }
if (only.includes('top') || only.includes('casual')) {
  const share = (rows, id) => Math.round(100 * rows.filter(r => r.held.some(h => h.id === id)).length / Math.max(1, rows.length)), best = [...casual].sort((a, b) => b.barn - a.barn).slice(0, 20), rows = SECRET_ORDER.map(id => [id, share(best, id), share(casual, id)]);
  say(rows.every(r => r[1] <= 45), '잘 이긴 스무 판에서 한 장이 45%를 안 넘는다 (괄호는 모든 판): ' + rows.sort((a, b) => b[1] - a[1]).map(([id, a, b]) => `${SECRETS[id].name} ${a}(${b})`).join(', '));
}
if (only.includes('force')) {
  const k = +arg('force', 4), ids = arg('ids', SECRET_ORDER.join()).split(','), base = await runAll(jobs(k, { who: 'casual', play: { draft: false } }), url), rows = [];
  for (const id of ids) { const r = await runAll(jobs(k, { who: 'casual', play: { draft: 'force:' + id } }), url), dw = rate(r) - rate(base), db = barn(r) - barn(base); rows.push([dw, db]); console.log(`      ${SECRETS[id].name}(${id}) 이김 ${rate(r)}% (${dw >= 0 ? '+' : ''}${dw}) 곳간 ${barn(r)} (${db >= 0 ? '+' : ''}${db}) 비법 몫 ${Math.round(100 * mean(r.map(x => x.secret)))}%  ` + each(r, x => rate(x) + '%')); }
  say(rows.every(([w, b]) => w >= -5 && w <= 15 && b < 25), `한 장만 두 겹 (${k * stages.length}판씩): 없는 것 ${rate(base)}% 곳간 ${barn(base)}. 이김 -5~+15점, 곳간 +25 아래`);
}
console.log('실패 ' + bad); process.exit(0);
