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
import { makeGate, makeGuard, lackWord, WAIT as DEAL_WAIT, GUARD as DEAL_GUARD, REDEAL } from '../src/ui/v5/draft.js';
import { hasSecretArt, secretArt } from '../src/ui/v5/secret-art.js';
import { braceRow, siteKey } from '../src/ui/v5/model.js';
import { GROW, GIFTS, BRACES, alone, levelLine } from '../src/ui/v5/text.js';
import { SHOP, MOON_WORDS, BARN_GOT, HOLD as CLIMB_WORDS, braceStep } from '../src/ui/v5/text.js';
import { heldWaves, moonRules, moonOf, waryOf } from '../src/ui/v5/model.js';
import { hasItemArt, itemArt, wornArt, barnArt } from '../src/ui/v5/shop-art.js';
import { talkOf } from '../src/ui/v5/workshop.js';
import { makeGrowth } from '../src/ui/v5/growth.js';
import { SHOP_ITEMS, WEARS, BARN_STEPS } from '../src/data/v5/shop.js';
import { UI_CUES } from '../src/audio/v5.js';
import { SECRETS, SECRET_ORDER } from '../src/data/v5/secrets.js';
import { V5_GROW } from '../src/data/v5/grow.js';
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
test('5.2.0: the animals that got used to a tower are named as the wave comes, and stand on its strip', () => {
  const m = momentOf({ type: 'wary', wave: 5, list: [{ family: 'hive', cut: .42 }, { family: 'sling', cut: .12 }] }, {});
  assert.equal(m.title, '큰 놈들이 벌집·새총에 익숙해졌다'); assert.ok(m.line); assert.equal(momentOf({ type: 'wary', wave: 5, list: [] }, {}), null);
  const s = { grow: { wary: [{ family: 'hive', cut: .42 }] } }; assert.deepEqual([waryOf(s, 'hive'), waryOf(s, 'sling'), waryOf({}, 'hive')], [42, 0, 0]);
  assert.equal(NIGHT.length, 5); assert.ok(NIGHT[0].includes('까마귀'), 'the night card says what the sim does');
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
// ---- 5.1.0 비법, 자라는 것 (docs/V5-GROWTH.md §1.3, §7.6)
test('a hand waits for a sheet or a leader at most four seconds, and for a risk card as long as it takes', () => {
  const gate = makeGate(), d = { n: 1, options: [] };
  assert.equal(gate.step(null), false); assert.equal(gate.step(d), true, 'nothing in the way: at once');
  const two = { n: 2 }; let t = 0; while (!gate.step(two, { busy: true }, .1)) t += .1;
  assert.ok(Math.abs(t - DEAL_WAIT) < .11, String(t));
  const three = { n: 3 }; for (let i = 0; i < 20; i++) assert.equal(gate.step(three, { busy: true }, .1), false);
  assert.equal(gate.step(three, { busy: false }, .1), true, 'the sheet closed early');
  const four = { n: 4 }; for (let i = 0; i < 200; i++) assert.equal(gate.step(four, { risk: true, busy: true }, .1), false);
  assert.equal(gate.waited, 0, 'the risk card does not use up the wait'); assert.equal(gate.step(four, {}), true);
  // The next of a queue starts its own wait.
  gate.step({ n: 5 }, { busy: true }, 3.9); assert.equal(gate.step({ n: 6 }, { busy: true }, .2), false); assert.ok(gate.waited < 1);
});
test('the cards answer 600 ms after they came up, and never to a finger that was already down', () => {
  let at = 1000; const g = makeGuard({ now: () => at });
  assert.equal(g.takes(true, 1), false, 'nothing is up');
  g.open(); at += 300; g.down(1); at += 500; assert.equal(g.takes(true, 1), false, 'came down too early, let go late');
  assert.equal(g.takes(true, 7), false, 'lay on the glass before the cards: its down was never seen'); assert.equal(g.takes(true, null), false);
  g.down(1); assert.equal(g.takes(true, 1), true); assert.equal(g.takes(true, null), true, 'a browser that does not name the finger of a click'); assert.equal(g.takes(true, 2), false);
  g.close(); assert.equal(g.takes(true, 1), false, 'one pick a hand'); assert.equal(g.takes(), false);
  g.open(REDEAL); assert.equal(g.takes(), false); at += REDEAL; assert.equal(g.takes(), true, 'the keyboard has only the wait'); assert.equal(DEAL_GUARD, 600);
});
test('every 비법 and gift has its picture, its words and nothing childish', () => {
  for (const id of [...Object.keys(SECRETS), ...Object.keys(GIFTS)]) { assert.ok(hasSecretArt(id), id); assert.doesNotMatch(secretArt(id), /undefined|NaN/, id); }
  assert.equal(new Set(Object.keys(SECRETS).map(secretArt)).size, Object.keys(SECRETS).length);
  const words = [...Object.values(SECRETS).flatMap(c => [c.name, ...c.text]), ...Object.values(GIFTS).flat(), ...BRACES.flat(), ...Object.values(GROW).flatMap(v => typeof v === 'string' ? v : typeof v === 'function' ? v(34, 6) : Object.values(v))];
  for (const w of words) assert.doesNotMatch(String(w), /요[.\s]*$|!|\p{Extended_Pictographic}/u, w);
  assert.equal(GIFTS.acorns[0], '도토리 ' + V5_GROW.gifts.acorns); assert.equal(GIFTS.barn[0], '곳간 +' + V5_GROW.gifts.barn);
  assert.deepEqual([lackWord(null), lackWord('hive'), lackWord('mirror'), lackWord('line')], ['', '벌집이 있어야 한다', '거울이 있어야 한다', '이은 초소 둘이 있어야 한다']);
  for (const id of SECRET_ORDER) for (const need of SECRETS[id].needs ?? []) assert.ok(lackWord(Array.isArray(need) ? need[0] : need).endsWith('있어야 한다'));
});
test('a finished tower shows its next step, and the site counts as changed after each', () => {
  assert.equal(braceRow({}, 500), null); assert.equal(braceRow({ brace: null }, 500), null);
  assert.deepEqual(braceRow({ brace: { step: 0, cost: 150, ok: true, reason: null } }, 500), { step: 0, cost: 150, ok: true, reason: null, short: 0, full: false });
  assert.equal(braceRow({ brace: { step: 1, cost: 270, ok: false, reason: 'money' } }, 200).short, 70); assert.equal(braceRow({ brace: { step: 3, cost: null, ok: false, reason: 'max' } }, 999).full, true);
  assert.equal(BRACES.length, V5_GROW.brace.cost.length); assert.match(BRACES[0][1], new RegExp(100 * V5_GROW.brace.power + '%')); assert.match(BRACES[1][1], new RegExp(100 * V5_GROW.brace.range + '%'));
  const s = brace => ({ plots: [{ id: 'A', towerId: 1 }], towers: [{ id: 1, level: 3, form: 'gale', brace }] }); assert.notEqual(siteKey(s(0), 'A'), siteKey(s(1), 'A'));
});
test('growth has its words: a level, the crowd, a leader laid open', () => {
  const s = { towers: [], barn: { hp: 50 } };
  assert.equal(momentOf({ type: 'heroLevel', level: 2, stage: 0, evolved: false }, s).grade, 1);
  const up = momentOf({ type: 'heroLevel', level: 5, stage: 2, evolved: true }, s); assert.deepEqual([up.grade, up.title, up.line], [2, '대장이 자랐다', '부메랑이 둘이 됐다']);
  // every level says what got better, not only the four that change his looks
  for (let level = 2; level <= 9; level++) { const line = levelLine({ level, stage: Math.floor((level - 1) / 2), evolved: level % 2 === 1 }); assert.ok(line.length > 4 && !/undefined|NaN/.test(line), level + ' ' + line); }
  assert.match(levelLine({ level: 2, stage: 0, evolved: false }), /^부메랑이 세졌다 14 → 1\d$/); assert.equal(levelLine({ level: 7, stage: 3, evolved: true }), '부메랑에 맞은 놈이 움찔한다');
  const rush = momentOf({ type: 'rushComing', path: 'N', enemy: 'ant', count: 110, in: 4 }, s); assert.deepEqual([rush.title, rush.line], ['몰려온다', '개미 110']);
  assert.equal(momentOf({ type: 'bossCrack', id: 3, left: .75 }, s).line, '', 'the boss bar says how much, once'); assert.equal(momentOf({ type: 'bossOpen', id: 3, enemy: 'boar', t: 2 }, s, { cracked: new Set([3]) }), null);
  assert.deepEqual([1, 4, 10, 20, 34, 99, 112].map(alone), ['하나', '넷', '열', '스물', '서른넷', '아흔아홉', '112']);
});
test('the run in numbers comes from the sim, and an older run without them still ends', () => {
  const tally = makeTally(), base = { towers: [{ id: 4, plotId: 'A', type: 'sling', form: 'gale', level: 3, kills: 312 }], money: 0, wave: { latestIndex: 6 }, links: [] };
  const end = tally.end({ ...base, grow: { kills: 885, sweep: { best: 47 }, streak: { best: 231 }, held: [{ id: 'popsack', rank: 2 }], bestTower: { id: 4, kills: 312 } } }, null).grow;
  assert.deepEqual([end.kills, end.sweep, end.streak, end.top.name, end.top.kills], [885, 47, 231, FORMS.gale.name, 312]);
  assert.equal(tally.end(base, null).grow, null); assert.equal(tally.end({ ...base, grow: { kills: 3, bestTower: { id: 99, kills: 2 } } }, null).grow.top, null, 'the best tower was sold');
});
// ---- 5.2.0 공방, 더 버티기, 달 다섯 (docs/V5-GROWTH.md §2, §3)
test('every thing of the workshop, every pair of clothes and every size of the barn has its own picture', () => {
  const ids = Object.keys(SHOP_ITEMS); assert.equal(ids.length, 17); for (const id of [...ids, 'cone']) assert.ok(hasItemArt(id), id);
  assert.equal(new Set([...ids, 'cone'].map(itemArt)).size, 18);
  const pairs = [[], ...WEARS.map(a => [a]), ...WEARS.flatMap((a, i) => WEARS.slice(i + 1).map(b => [a, b]))];
  assert.equal(new Set(pairs.map(wornArt)).size, 16); assert.equal(wornArt([WEARS[1], WEARS[0]]), wornArt([WEARS[0], WEARS[1]]), 'the order he put them on does not matter');
  assert.equal(new Set([0, 1, 2, 3, 4, 5].map(barnArt)).size, BARN_STEPS.length + 1); assert.equal(BARN_GOT.length, BARN_STEPS.length + 1);
  let all = 0; for (const f of ['items', 'hero', 'barn']) all += statSync(new URL('src/ui/v5/shop/' + f + '.webp', root)).size; assert.ok(all < 360_000, String(all));
});
test('the workshop says the next thing to make, and what it says has no 요, no exclamation, no emoji', () => {
  const g = makeGrowth(), shelf = g.shelves()[0];
  assert.equal(talkOf(shelf).state, 'next'); assert.equal(talkOf(shelf, shelf.items[2].id), shelf.items[2]);
  const say = o => Object.values(o).flatMap(v => typeof v === 'function' ? [1, 5].map(n => v(n, n)) : v).map(String);
  for (const w of [...say({ ...SHOP, canMake: SHOP.canMake('도토리 핀') }), ...say(CLIMB_WORDS), ...MOON_WORDS, ...BARN_GOT, ...Object.values(SHOP_ITEMS).flatMap(i => [i.name, i.text])]) assert.doesNotMatch(w, /요[.\s]*$|!|\p{Extended_Pictographic}|undefined/u, w);
});
test('waves held are the ones wholly over, in a run and in the climb', () => {
  const at = (latest, running, more = {}) => ({ phase: 'wave', wave: { latest, total: 7, running: running.map(globalIndex => ({ globalIndex })) }, ...more });
  assert.equal(heldWaves(at(0, [])), 0); assert.equal(heldWaves(at(1, [1])), 0); assert.equal(heldWaves(at(4, [3, 4])), 2, 'two at once: neither is over'); assert.equal(heldWaves(at(4, [])), 4);
  assert.equal(heldWaves({ phase: 'chapterClear', wave: { total: 7 } }), 7); assert.equal(heldWaves(at(12, [12], { grow: { climb: { best: 11 } } })), 11);
});
test('a night lists everything it takes, one line a moon', () => {
  for (let stage = 1; stage <= 5; stage++) for (let step = 0; step <= 5; step++) { const r = moonRules(stage, step); assert.equal(r.length, step); assert.equal(new Set(r).size, step); if (step) assert.equal(r[0], NIGHT[stage - 1]); }
  assert.deepEqual([moonOf(null), moonOf({ night: true }), moonOf({ night: true, moon: 4 }), moonOf({ night: false })], [0, 1, 4, 0]);
});
test('the climb has its words, and a tower can be braced past its three steps', () => {
  const s = { towers: [], barn: { hp: 50 } };
  assert.equal(momentOf({ type: 'stay', wave: 8 }, s).grade, 3); const t = momentOf({ type: 'climbTwist', id: 'sacks', until: 10, acorns: 60 }, s); assert.ok(t.title); assert.match(t.line, /^10웨이브까지. 도토리 \+60$/);
  assert.match(momentOf({ type: 'lastBell', heal: 10 }, s).line, /\+10/); assert.doesNotMatch(momentOf({ type: 'lastBell' }, s).line, /undefined|NaN/);
  assert.equal(braceStep(1), BRACES[1]); for (let n = 3; n < 10; n++) assert.match(braceStep(n)[1], /^힘 \+\d+%$/);
});
test('every sound the screens ask for is one the speaker knows', () => {
  const asked = ['workshop', 'screens'].flatMap(f => [...readFileSync(new URL('src/ui/v5/' + f + '.js', root), 'utf8').matchAll(/\bsound\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1])));
  assert.ok(asked.length > 4); for (const n of asked) assert.ok(UI_CUES[n], n);
});
test('the retry point says what the run set out with: the loss card compares the workshop with it', async () => {
  const { createSim } = await import('../src/sim/index.js'), { kitOf, cleanKit } = await import('../src/data/v5/shop.js'), kit = kitOf(['pin', 'lone'], ['pin']);
  const ant = { enemy: 'ant', count: 1, interval: 1, delay: 0, path: 'N', elite: false, hpScale: .001 }, sim = createSim({ campaign: 'v5', stage: 1, seed: 3, kit, nearTowers: true, manualUpgrade: true, data: { WAVES: [Array.from({ length: 7 }, () => ({ pay: 0, groups: [ant] }))] } }), s = sim.state;
  sim.cmd({ type: 'skipIntro' }); for (let i = 0; i < 200 * 30 && !sim.retryPoint(); i++) { const e = s.enemies[0]; if (e) { s.hero.x = e.x + 1; s.hero.z = e.z; } if (s.wave.canCall) sim.cmd({ type: 'callWave' }); if (s.grow.draft) sim.cmd({ type: 'draft', pick: 0 }); sim.step(1 / 30); }
  assert.deepEqual(cleanKit(sim.retryPoint().data.v5.grow.kit), cleanKit(kit)); assert.notDeepEqual(cleanKit(kitOf(['pin', 'lone', 'boots'], ['pin', 'boots'])), cleanKit(kit));
});
