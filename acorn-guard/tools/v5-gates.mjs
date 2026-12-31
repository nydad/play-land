// 5.1.0 자라는 일의 문과 5.2.0 남는 것의 문 (docs/V5-GROWTH.md §8). 옛 문(한 종류, 바뀐 판, 터, 이음)은 v5-balance.mjs에 있다.
//   node tools/v5-gates.mjs --only=casual,careful,wild,good --n=14 --stage=1,2
//   --seed0=7000 씨앗을 7001부터. 숫자를 맞출 때 쓴 씨앗으로만 재면 좋게 나온다: 낼 때는 안 써 본 씨앗으로 한 번 더 잰다 (docs/V5.md §6.1).
//   --only=pair,few,bare 물음마다 다른 답   --only=kit,night 공방과 밤   --only=climb 더 버티기   --only=lift 비법 한 장의 몫 (--n=40쯤)   --only=leak --ids=relay,boil --force=6 한 장만 두 겹
import { runAll, line, mean, mid } from './v5-measure.mjs';
import { SECRETS, SECRET_ORDER } from '../src/data/v5/secrets.js';
import { V5_TOWERS } from '../src/data/v5/towers.js';
import { kitOf, SHOP_ITEMS } from '../src/data/v5/shop.js';

const arg = (name, or) => process.argv.find(a => a.startsWith('--' + name + '='))?.split('=')[1] ?? or, only = arg('only', 'casual,careful,wild').split(','), n = +arg('n', 14), seed0 = +arg('seed0', 0), stages = arg('stage', '1,2,3,4,5').split(',').map(Number), url = new URL('./v5-measure.mjs', import.meta.url).href;
const AIM = [90, 80, 75, 65, 60], NEAR = 12;
const jobs = (count, more) => stages.flatMap(stage => Array.from({ length: count }, (_, i) => ({ stage, seed: seed0 + i + 1, ...more, play: { brace: true, draft: 'random', ...more.play } })));
const split = rows => stages.map(s => rows.filter(r => r.stage === s)), rate = rows => Math.round(100 * rows.filter(r => r.won).length / Math.max(1, rows.length)), barn = rows => Math.round(mean(rows.map(r => r.barn)));
let bad = 0;
const say = (ok, text) => { if (!ok) bad++; console.log((ok ? '통과  ' : '실패  ') + text); }, each = (rows, f) => split(rows).map((r, i) => 'S' + stages[i] + ' ' + f(r)).join(' | ');
let casual = null;
if (only.some(x => x === 'casual' || x === 'good')) casual = await runAll(jobs(n, { who: 'casual' }), url);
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
// ---- 5.2.0 ----
const FAMILIES = Object.keys(V5_TOWERS), FULL = kitOf(Object.keys(SHOP_ITEMS), ['pin', 'boots']), some = stages.filter(s => s >= 3), of = (list, count, more) => list.flatMap(stage => Array.from({ length: count }, (_, i) => ({ stage, seed: seed0 + i + 1, ...more, play: { brace: true, draft: 'random', ...more.play } })));
const err = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2)) / Math.max(1, a.length)); };
// 처음 산 완성형의 첫 발
if (only.includes('casual')) {
  const all = casual.flatMap(r => r.waits), here = all.filter(w => w.here), rest = all.filter(w => !w.here), top = a => Math.round([...a].sort((x, y) => x - y)[Math.floor(a.length * 0.9)] ?? 0);
  say(mid(here.map(w => w.wait)) <= 3, `첫 발, 진화할 때 사거리 안에 놈이 있으면 3초 안: 가운뎃값 ${mid(here.map(w => w.wait)).toFixed(1)}초 (열에 아홉 ${top(here.map(w => w.wait))}초, ${here.length}번). 없으면 처음 들어올 때 ${mid(rest.map(w => w.wait))?.toFixed(1)}초 (${rest.length}번), 멀리 날아간 것 ${all.filter(w => w.far).length}`);
}
// 두 종류, 초소 셋, 완성형 없이
if (only.includes('pair')) {
  const k = +arg('pairs', 1), rows = await runAll(some.flatMap(stage => FAMILIES.flatMap((a, i) => FAMILIES.slice(i + 1).flatMap(b => Array.from({ length: k }, (_, n) => ({ stage, seed: seed0 + n + 1, who: 'careful', opt: { slip: 0, sky: 0, alarm: 0, families: [a, b] }, name: a + '+' + b, play: { draft: 'random' } }))))), url), wins = some.map(s => rows.filter(r => r.stage === s && r.won));
  say(wins.every(w => w.length <= 6 * k), `두 종류만 (서른여섯 가지 × ${k}판) 판마다 여섯까지: ` + wins.map((w, i) => `S${some[i]} ${(w.length / k).toFixed(1)}/36`).join(' | ')); console.log('      ' + wins.map((w, i) => `S${some[i]} ` + w.sort((a, b) => b.barn - a.barn).map(r => r.name + ' ' + r.barn).join(', ')).join('\n      '));
}
if (only.includes('few')) { const r = await runAll(of(stages.filter(s => s > 1), n, { who: 'casual', opt: { slip: 0, max: 3 } }), url), rows = stages.filter(s => s > 1).map(s => rate(r.filter(x => x.stage === s))); say(rows.every(v => v <= 25), `초소 셋만, 덧대기까지 (${n}판씩) 25%까지: ` + rows.join('/') + '%'); }
if (only.includes('bare')) { const r = await runAll(of(some, n, { who: 'casual', opt: { slip: 0, finaleOk: false } }), url), rows = some.map(s => rate(r.filter(x => x.stage === s))); say(rows.every(v => v <= 20), `완성형 없이 (${n}판씩) 20%까지: ` + rows.join('/') + '%'); }
// 밤은 다섯 판을 모아서도, 판마다(15점 봐준다)도 본다. 공방과 밤. 다 채운 대충 봇이 맨손보다 +8~20점.
if (only.includes('kit')) {
  casual ??= await runAll(jobs(n, { who: 'casual' }), url); const r = await runAll(jobs(n, { who: 'casual', play: { kit: FULL } }), url), up = rate(r) - rate(casual);
  say(up >= 8 && up <= 20, `공방 다 채움 (${n}판씩) 맨손보다 +8~20점: ${rate(casual)} → ${rate(r)}% (+${up}), 곳간 ${barn(casual)} → ${barn(r)}  ` + each(r, x => rate(x) + '%'));
}
if (only.includes('night')) {
  const dark = (step, more) => jobs(n, more).map(j => ({ ...j, play: { ...j.play, night: step, vary: 1 + j.seed % 6 } }));
  for (const [step, who, kit, lo, hi, word] of [[1, 'careful', null, 40, 100, '밤 1단, 생각하는 봇, 맨손: 40% 넘게'], [3, 'casual', FULL, 40, 70, '밤 3단, 공방 다 채운 대충 봇: 40~70%'], [5, 'careful', FULL, 20, 80, '밤 5단, 공방 다 채운 생각하는 봇: 20~80%'], [1, 'wild', null, 0, 15, '밤 1단, 아무렇게나: 15%까지']]) {
    const r = await runAll(dark(step, { who, play: { kit } }), url); say(rate(r) >= lo && rate(r) <= hi && split(r).every(x => rate(x) >= lo - 15 && rate(x) <= hi + 15), `${word} (${n}판씩) ${rate(r)}%: ` + each(r, x => rate(x) + '%'));
  }
}
// 더 버티기: 가운뎃값 15~25웨이브, 처음부터 16분 아래.
if (only.includes('climb')) for (const [word, who, kit, draft] of [['대충 봇 맨손', 'casual', null, 'random'], ['생각하는 봇 맨손', 'careful', null, 'good'], ['생각하는 봇 공방', 'careful', FULL, 'good']]) {
  const r = await runAll(jobs(n, { who, play: { stay: true, limit: 2400, draft, kit } }), url), of = split(r).map(x => x.filter(y => y.won)), wave = of.map(x => mid(x.map(y => y.stayed))), time = of.map(x => mid(x.map(y => y.t / 60)));
  say(wave.every(v => v >= 15 && v <= 25) && time.every(v => v < 16), `더 버티기, ${word} (${n}판씩): ` + of.map((x, i) => `S${stages[i]} ${wave[i]}웨이브 ${time[i]?.toFixed(1)}분 (${x.map(y => y.stayed).sort((a, b) => a - b).join(' ')})`).join(' | '));
}
// 비법 한 장의 몫. 대충 봇은 셋 가운데 아무거나 고르므로 '떴을 때 고른 판'과 '떴는데 딴 것을 고른 판'의 차이가 곧 그 장의 힘이다 (판마다의 평균을 뺀다). 예전의 '한 장이 45%를 안 넘는다'는 열셋에서 여섯을 드는 판이라 보통 장도 걸렸다.
if (only.includes('lift')) {
  casual ??= await runAll(jobs(n, { who: 'casual' }), url); const by = {}, avg = {}; for (const s of stages) { const r = casual.filter(x => x.stage === s); avg[s] = [mean(r.map(x => +x.won)), mean(r.map(x => x.barn))]; }
  for (const r of casual) for (const [cards, took] of r.offers) for (const id of cards) if (SECRETS[id]) (by[id] ??= [[], []])[id === took ? 0 : 1].push([r.won - avg[r.stage][0], r.barn - avg[r.stage][1]]);
  const rows = Object.entries(by).map(([id, [a, b]]) => { const f = k => [mean(a.map(x => x[k])) - mean(b.map(x => x[k])), Math.hypot(err(a.map(x => x[k])), err(b.map(x => x[k])))]; return [id, ...f(0), ...f(1), a.length, b.length]; }).sort((a, b) => b[3] - a[3]);
  say(rows.every(([, w, e]) => w * 100 <= 15 + 200 * e && w * 100 >= -5 - 200 * e), `비법 한 장을 고른 몫 (${casual.length}판): 이김 -5~+15점 (오차 두 배까지)`); for (const [id, w, e, k, f, a, b] of rows) console.log(`      ${SECRETS[id].name}(${id}) 이김 ${(100 * w).toFixed(0)}±${(100 * e).toFixed(0)} 곳간 ${k.toFixed(1)}±${f.toFixed(1)} (고름 ${a}, 안 고름 ${b})`);
}
// 한 장만 두 겹, 큰 곳간으로 (v5-bots soak): 새어 나간 곳간이 얼마나 주나. 이기고 지는 것보다 촘촘하다. needs가 있는 장은 그 초소를 꼭 쓰는 봇으로 잰다.
if (only.includes('leak')) {
  const NEED = { steam: ['fountain', 'mirror'], static: ['shroom'], birdfall: ['dandelion', 'sling'], trapjam: ['trap'], spores: ['hive'], markshare: ['scarecrow'], afterglow: ['mirror'] }, k = +arg('force', 6), rows = [], zero = new Map(), ids = arg('ids', SECRET_ORDER.join()).split(',');
  const go = (draft, need) => runAll(of(stages.filter(s => s > 1), k, { who: 'casual', opt: { must: need }, play: { draft, soak: 5000 } }), url);
  for (const id of ids) { const need = NEED[id] ?? null, key = String(need); if (!zero.has(key)) zero.set(key, await go(false, need)); const base = zero.get(key), r = await go('force:' + id, need), d = r.map((x, i) => base[i].leak - x.leak); rows.push([id, mean(d), err(d)]); }
  say(rows.every(([, d]) => d >= 8 && d <= 60), `한 장만 두 겹, 막아 준 곳간 (${k * stages.filter(s => s > 1).length}판씩) 8~60: ` + rows.sort((a, b) => b[1] - a[1]).map(([id, d, e]) => `${SECRETS[id].name} ${d.toFixed(0)}±${e.toFixed(0)}`).join(', '));
}
console.log('실패 ' + bad); process.exit(0);
