// 5.0.0 the v5 screens' own logic, without a browser: one double tap one spend, the medals' save, the recipe table, the tally's lines, the fonts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { makeSpend, GUARD, HOLD } from '../src/ui/v5/spend.js';
import { makeProgress, KEY, TOLD_KEY, RUN_KEY } from '../src/ui/v5/progress.js';
import { FORMS, FAMILIES, resonances, secondForms, finaleOf } from '../src/ui/v5/recipes.js';
import { forecastRows, statRows, linkedPlots, evolveRows, threatsNext } from '../src/ui/v5/model.js';
import { STAGES, REJECT, LESSONS, T, NIGHT, SET, ROLL, MOVE, BOSS_LINE, lossLines, winLines, winStory, recordLine, native } from '../src/ui/v5/text.js';
import { makeTally } from '../src/ui/v5/tally.js';
import { makeQueue } from '../src/ui/v5/banner.js';
import { momentOf } from '../src/ui/v5/moments.js';
import { riskLater, nextWaves } from '../src/ui/v5/model.js';
import { roadMap } from '../src/ui/v5/roadmap.js';
import { FACE_ORDER, faceArt } from '../src/ui/v5/faces.js';
import { V5_STAGES } from '../src/data/v5/stages.js';
import { V5_MAPS } from '../src/data/v5/maps.js';

const root = new URL('../', import.meta.url);

test('a rapid double tap neither buys nor buys twice', () => {
  let at = 1000, site = 'empty', money = 500, sent = 0;
  const spend = makeSpend({ now: () => at, key: () => site, send: () => { sent++; money -= 100; return { ok: true }; } });
  spend.pick('trap'); at += 80;
  assert.equal(spend.confirm({}), null, 'the second half of a double tap on the card does not buy');
  at += GUARD; assert.ok(spend.confirm({}).ok); assert.equal(sent, 1);
  at += 90; assert.equal(spend.confirm({}), null);
  at += GUARD; assert.equal(spend.confirm({}), null, 'the site has not changed yet');
  site = 'tower'; at += 1; assert.ok(spend.confirm({}).ok); assert.equal(sent, 2);
  at += HOLD + 1; assert.ok(spend.confirm({}).ok);
});
test('a refused purchase can be tried again', () => {
  let at = 0; const answers = [{ ok: false, reason: 'money' }, { ok: true }];
  const spend = makeSpend({ now: () => at, key: () => 'a', send: () => answers.shift() });
  spend.pick('x'); at = 400; assert.equal(spend.confirm({}).ok, false); at = 700; assert.equal(spend.confirm({}).ok, true);
});
test('the medal book keeps what was won, opens stages in order and touches only its own keys', () => {
  const box = {}, storage = () => ({ getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } });
  const p = makeProgress({ storage });
  assert.equal(p.next, 1); assert.ok(!p.open(2));
  assert.deepEqual(p.win(1, 83.4, [true, true, false]), [true, true, false]);
  assert.deepEqual(p.win(1, 20, [true, false, true]), [false, false, true]);
  assert.deepEqual(p.stage(1), { best: 83, medals: [true, true, true] });
  assert.equal(p.next, 2); assert.ok(p.open(2)); assert.equal(p.medals, 3);
  assert.equal(p.told('thief'), false); assert.equal(makeProgress({ storage }).told('thief'), true);
  assert.deepEqual(Object.keys(box).sort(), [TOLD_KEY, KEY].sort());
  box[KEY] = '{broken'; assert.equal(makeProgress({ storage }).next, 1);
  assert.equal(makeProgress({ storage: () => { throw new Error('blocked'); } }).next, 1);
});
test('eighteen second forms, eighteen finales, every partner another family', () => {
  for (const family in FAMILIES) {
    const two = secondForms(family); assert.equal(two.length, 2);
    for (const id of two) { const end = FORMS[finaleOf(id)]; assert.equal(end.stage, 3); assert.ok(end.partner in FAMILIES && end.partner !== family); assert.ok(end.reso); }
  }
  assert.deepEqual(resonances('sling', 'shroom').map(r => r.form), ['gale']);
  assert.deepEqual(resonances('sling', 'shroom', 'longbow').map(r => r.form), []);
  assert.deepEqual(resonances('trap', 'trap'), []);
});
// The words here must stay the sim's once data/v5 is in the tree (the core builder's).
test('the recipe table says what data/v5 says', { skip: !existsSync(new URL('src/data/v5/towers.js', root)) }, async () => {
  const { V5_TOWERS, V5_FORMS } = await import('../src/data/v5/towers.js'), { V5_STAGES } = await import('../src/data/v5/stages.js');
  for (const [id, f] of Object.entries(FAMILIES)) assert.equal(V5_TOWERS[id].name, f);
  assert.deepEqual(Object.keys(FORMS).sort(), Object.keys(V5_FORMS).sort());
  for (const [id, f] of Object.entries(FORMS)) { const d = V5_FORMS[id]; assert.deepEqual([f.name, f.stage, f.from, f.partner, f.reso], [d.name, d.stage, d.from, d.partner, d.resoText], id); }
  STAGES.forEach((st, i) => { const d = V5_STAGES[i]; assert.deepEqual([st.name, st.medal.id, [...st.threats], [...st.bosses]], [d.name, d.special.id, [...d.threats], [...d.bosses]]); });
});
test('forecasts read by road, the leader first; links read both ways', () => {
  const [row] = forecastRows([{ pathId: 'N', enemies: ['ant', 'boar'], counts: { ant: 44, boar: 1 } }]);
  assert.equal(row.road, 'N'); assert.equal(row.items[0].enemy, 'boar'); assert.ok(row.items[0].boss); assert.equal(row.items[1].count, 44);
  assert.deepEqual(linkedPlots({ links: [['A', 'B'], ['C', 'A'], ['B', 'C']] }, null, 'A'), ['B', 'C']);
  assert.deepEqual(statRows({ before: { dps: 10, range: 5 }, after: { dps: 20, range: 4 } }).map(r => r.dir), [1, -1]);
  assert.equal(evolveRows({ evolve: [{ id: 'gale', cost: 440, ok: false, reason: 'money' }] }, 300)[0].short, 140);
  assert.deepEqual(evolveRows(null, 0), []);
});
test('the loss card names the thief and the hole', () => {
  const tally = makeTally();
  tally.see({ type: 'spawn', id: 1, enemy: 'crow', pathId: 'W' }); tally.see({ type: 'spawn', id: 2, enemy: 'mouse', pathId: 'E' });
  tally.see({ type: 'thief', id: 1 }); tally.see({ type: 'sackLost', id: 1, value: 30 }); tally.see({ type: 'sackLost', id: 2, value: 4 }); tally.see({ type: 'sackBack', id: 3 });
  const end = tally.end({ towers: [], money: 0, wave: { latestIndex: 2 }, links: [] }, null), lines = lossLines(end);
  assert.match(lines[0], /^까마귀가 곳간을 30 가져갔다$/); assert.equal(lines.length, 2); assert.match(winLines(end)[0], /자루 3개 중 1개/);
});
test('the words are dry: no 요, no exclamation, no emoji', () => {
  const words = [...Object.values(T).filter(v => typeof v === 'string'), ...Object.values(REJECT), ...Object.values(LESSONS).flat(), ...STAGES.flatMap(s => [...s.brief, s.medal.text]), ...Object.values(FORMS).map(f => f.reso), ...NIGHT, ...Object.values(BOSS_LINE),
    ...Object.values(MOVE).flatMap(m => [m.bar, m.line ?? '', m.say?.('곰이') ?? '']), ...Object.values(SET).flatMap(k => Object.values(k)).flatMap(v => (typeof v === 'function' ? v('동') : v).slice(0, 2)), ...Object.values(ROLL).flatMap(Object.values)];
  for (const w of words) { assert.doesNotMatch(w, /요[.\s]*$|!|\p{Extended_Pictographic}/u, w); }
});
test('대장 is the squirrel, never the boss', () => {
  const said = [...Object.values(T).filter(v => typeof v === 'string'), ...Object.values(REJECT), ...STAGES.flatMap(s => s.brief), ...Object.values(BOSS_LINE), ...NIGHT];
  assert.deepEqual(said.filter(w => /대장/.test(w)), []);
});
test('one text at a time: rank first, a queue of one, no echo', () => {
  const q = makeQueue(), say = (title, grade, more = {}) => q.push({ title, grade, ...more });
  say('한 줄', 1); assert.equal(q.now.title, '한 줄');
  say('완성형', 3, { ms: 1000 }); assert.equal(q.now.title, '완성형', 'a higher grade cuts in');
  assert.equal(say('완성형', 3), true); say('우두머리', 3); say('바위', 2);
  assert.equal(q.now.title, '완성형'); q.tick(.5); q.tick(.6);
  assert.equal(q.now.title, '우두머리', 'the higher of two waiting moments is kept'); assert.equal(q.now.grade, 3);
  assert.equal(say('완성형', 3), false, 'the view and the screens may both say it: once');
  say('늦은 것', 3); q.tick(1.3); assert.equal(q.now.grade, 3); q.tick(1); assert.deepEqual([q.now.title, q.now.grade], ['늦은 것', 2], 'after 1.2 s it comes as a grade 2');
  q.clear(); assert.equal(q.push({ title: '굴이 났다', key: 'set/open', grade: 2, from: 'view' }), true);
  assert.equal(say('길 한가운데 굴이 났다', 2, { key: 'setmoundopen' }), false, 'two wordings of one moment: the first is read'); assert.equal(say('바위째 떨어졌다', 2, { key: 'open7' }), true); q.clear();
  say('진다', 4); assert.equal(q.now.title, '진다'); q.tick(2); assert.equal(q.now, null);
  say('굴이 흔들린다', 2); say('머리를 박았다', 2, { cut: true }); assert.equal(q.now.title, '머리를 박았다', 'the answer replaces the warning');
});
test('moments read section I and live without its fields', () => {
  const s = { towers: [{ id: 1, type: 'sling', form: 'gale', level: 3 }], barn: { hp: 50 }, set: { kind: 'rock' } };
  assert.equal(momentOf({ type: 'sackBack', value: 4 }, s), null);
  assert.equal(momentOf({ type: 'sackBack', value: 4, by: 'hero', left: 2 }, s).title, '문턱에서 잡았다');
  assert.equal(momentOf({ type: 'sackBack', value: 4, by: 'tower', left: 2 }, s), null);
  assert.equal(momentOf({ type: 'lines', towerId: 1, lines: 0, asleep: true }, s).title, '이은 줄이 없다');
  assert.equal(momentOf({ type: 'set', kind: 'pines', state: 'felled', side: 'E' }, s).title, '동쪽 길을 막았다');
  assert.equal(momentOf({ type: 'set', kind: 'rock', state: 'rolling' }, s), null);
  assert.equal(momentOf({ type: 'bossDown', id: 3, enemy: 'boar', byForm: 'lance' }, s).line, '꿰뚫는 활이 끝냈다');
  assert.equal(momentOf({ type: 'spawn', enemy: 'ant' }, s), null); assert.equal(momentOf({ type: 'anything' }, s), null);
  for (const enemy in BOSS_LINE) for (const phase of [2, 3]) assert.doesNotThrow(() => momentOf({ type: 'bossPhase', id: 1, enemy, phase }, s));
});
test('crowns and a taken risk stay in the forecast', () => {
  const [row] = forecastRows([{ pathId: 'N', enemies: ['raccoon', 'ant'], counts: { raccoon: 4, ant: 24 }, crowns: { raccoon: 1 }, risk: true }]);
  assert.ok(row.risk); assert.deepEqual(row.items.map(i => [i.enemy, i.count, i.crown]), [['raccoon', 1, true], ['ant', 24, false], ['raccoon', 3, false]]);
  const s = { wave: { next: 3 }, riskDue: [{ wave: 5, enemies: [{ enemy: 'crow', count: 11, path: 'N' }] }] };
  assert.equal(riskLater(s)[0].items[0].count, 11); s.wave.next = 4; assert.deepEqual(riskLater(s), []); assert.deepEqual(nextWaves({}), [[], []]);
});
test('the ends: three lines at most, the unused thing, the record', () => {
  const t = { by: { crow: 30 }, roads: { N: 30 }, wave: 7, boss: 'boar', towers: 3, links: 0, idleMoney: 0, finales: 1, air: true };
  assert.deepEqual(lossLines(t, { top: { enemy: 'crow', sacks: 9 }, line: '바위를 끝까지 안 썼다', bossPct: 11.2 }), ['까마귀가 자루 아홉 개를 가져갔다', '바위를 끝까지 안 썼다', '멧돼지가 12% 남았다']);
  assert.equal(lossLines(t, null, { kind: 'pile', state: 'ready' })[1], '통나무 더미를 끝까지 안 썼다');
  assert.equal(winStory({ rolled: 12 }, { kind: 'rock', state: 'gone' }), '바위로 열두 마리를 쓸었다'); assert.equal(winStory({}, null), null);
  assert.equal(recordLine(86, { risks: 2, early: 64.2 }), '곳간 86 · 위험 둘 · 일찍 부름 64초');
  assert.deepEqual([1, 11, 20, 24, 100].map(native), ['한', '열한', '스무', '스물네', '100']);
  for (const map of V5_MAPS) assert.match(roadMap(map, { at: { x: 0, z: -9 } }), /class="here"/); assert.equal(roadMap(null), '');
});
test('nights and 도감 sit beside the medals, and an older save still reads', () => {
  const box = { [KEY]: JSON.stringify({ v: 1, stages: { 1: { clear: true, best: 70 } } }) }, storage = () => ({ getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; } });
  const p = makeProgress({ storage }); assert.equal(p.moons, 0); assert.equal(p.winNight(1), true); assert.equal(p.winNight(1), false);
  p.meet('gale', 2); p.meet('gale', 1); p.meet('repeater', 2); assert.equal(p.seen('gale'), 2); assert.equal(p.finales, 1);
  const again = makeProgress({ storage }); assert.deepEqual([again.night(1), again.seen('gale'), again.stage(1).best], [true, 2, 70]);
});
test('the fonts ship small, renamed, with their licences', () => {
  for (const f of ['title-700', 'text-500', 'text-700']) assert.ok(statSync(new URL('src/ui/v5/fonts/' + f + '.woff2', root)).size < 90_000, f);
  const css = readFileSync(new URL('src/ui/v5.css', root), 'utf8'), faces = css.match(/@font-face\s*{[^}]*}/g);
  assert.equal(faces.length, 3); for (const f of faces) { assert.match(f, /font-display:\s*swap/); assert.doesNotMatch(f, /font-family:[^;]*(Plex|Hahmlet)/); }
  for (const f of ['Hahmlet-OFL.txt', 'IBMPlexSansKR-OFL.txt']) assert.match(readFileSync(new URL('public/' + f, root), 'utf8'), /SIL OPEN FONT LICENSE/i);
});
test('a card says damage a second, never beside a pace that would be multiplied with it; what only slows shows its pace', () => {
  const e = { before: { dps: 16.8, range: 7.2, rate: 1.7 }, after: { dps: 44.3, range: 12.5, rate: .55 } };
  assert.deepEqual(statRows(e).map(r => r.name), ['초당 피해', '사거리']); assert.deepEqual(statRows(e, true).map(r => r.name), ['빠르기', '사거리']);
  const row = (id, more = {}) => evolveRows({ level: 1, evolve: [{ id, ok: true, cost: 1, ...e, ...more }] }, 9)[0].stats[0].name;
  assert.equal(row('longbow'), '초당 피해'); assert.equal(row('frost'), '빠르기');
});
test('the build sheet lights what answers the next wave, or the one after a wave of plain mice', () => {
  const wave = (...ids) => [{ pathId: 'N', enemies: ids, counts: Object.fromEntries(ids.map(i => [i, 3])) }];
  assert.ok(threatsNext({ stage5: 1, vary: 1, wave: { next: 2, preview: wave('ant'), preview2: wave('crow') } }).has('swarm')); assert.ok(!threatsNext({ stage5: 1, vary: 1, wave: { next: 2, preview: wave('ant'), preview2: wave('crow') } }).has('flying'));
  assert.ok(threatsNext({ stage5: 1, vary: 1, wave: { next: 1, preview: wave('mouse'), preview2: wave('crow') } }).has('flying')); assert.equal(threatsNext({}).size, 0);
});
test('a run left in the middle waits at its last breather, and only for the version that wrote it', () => {
  const box = {}, storage = () => ({ getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = v; }, removeItem: k => { delete box[k]; } }), p = makeProgress({ storage });
  assert.equal(p.run, null); p.keepRun({ stage: 2, vary: 3, night: true, wave: 5, data: { v5: { stage: 2, seed: 7 } } });
  const r = makeProgress({ storage }).run; assert.deepEqual([r.stage, r.wave, r.vary, r.night, r.data.v5.seed], [2, 5, 3, true, 7]); assert.equal(box[KEY], undefined);
  box[RUN_KEY] = JSON.stringify({ ...r, v: 'older' }); assert.equal(p.run, null); box[RUN_KEY] = '{'; assert.equal(p.run, null);
  p.keepRun({ stage: 2, wave: 5, data: { v5: { stage: 1 } } }); assert.equal(p.run, null); p.dropRun(); assert.equal(box[RUN_KEY], undefined);
});
test('a fence nobody touched is not why the barn is empty', () => {
  const loss = { top: { enemy: 'weasel', sacks: 11 }, line: '첫 굽이에 초소가 하나뿐이었다. 울타리는 거기서 지킨다' }, t = { wave: 6, noFast: true, finales: 2, towers: 4 };
  assert.deepEqual(lossLines(t, loss, { kind: 'fence', state: 'crack' }), ['족제비가 자루 열한 개를 가져갔다', '빠른 적을 칠 초소가 없었다']);
  assert.equal(lossLines(t, loss, { kind: 'fence', state: 'broken' })[1], loss.line);
});
test('every animal of the five stages has its portrait on the sheet', () => {
  assert.ok(statSync(new URL('src/ui/v5/faces.webp', root)).size < 80_000);
  for (const s of V5_STAGES) for (const w of s.data.WAVES[0]) for (const g of w.groups) assert.ok(faceArt(g.enemy), g.enemy);
  assert.equal(new Set(FACE_ORDER.map(faceArt)).size, FACE_ORDER.length); assert.equal(faceArt('otter'), null);
});
