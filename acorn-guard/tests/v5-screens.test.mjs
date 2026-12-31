// 5.0.0 the v5 screens' own logic, without a browser: one double tap one spend, the medals' save, the recipe table, the tally's lines, the fonts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { makeSpend, GUARD, HOLD } from '../src/ui/v5/spend.js';
import { makeProgress, KEY, TOLD_KEY } from '../src/ui/v5/progress.js';
import { FORMS, FAMILIES, resonances, secondForms, finaleOf } from '../src/ui/v5/recipes.js';
import { forecastRows, statRows, linkedPlots, evolveRows } from '../src/ui/v5/model.js';
import { STAGES, REJECT, LESSONS, T, lossLines, winLines } from '../src/ui/v5/text.js';
import { makeTally } from '../src/ui/v5/tally.js';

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
  const words = [...Object.values(T).filter(v => typeof v === 'string'), ...Object.values(REJECT), ...Object.values(LESSONS).flat(), ...STAGES.flatMap(s => [...s.brief, s.medal.text]), ...Object.values(FORMS).map(f => f.reso)];
  for (const w of words) { assert.doesNotMatch(w, /요[.\s]*$|!|\p{Extended_Pictographic}/u, w); }
});
test('the fonts ship small, renamed, with their licences', () => {
  for (const f of ['title-700', 'text-500', 'text-700']) assert.ok(statSync(new URL('src/ui/v5/fonts/' + f + '.woff2', root)).size < 90_000, f);
  const css = readFileSync(new URL('src/ui/v5.css', root), 'utf8'), faces = css.match(/@font-face\s*{[^}]*}/g);
  assert.equal(faces.length, 3); for (const f of faces) { assert.match(f, /font-display:\s*swap/); assert.doesNotMatch(f, /font-family:[^;]*(Plex|Hahmlet)/); }
  for (const f of ['Hahmlet-OFL.txt', 'IBMPlexSansKR-OFL.txt']) assert.match(readFileSync(new URL('public/' + f, root), 'utf8'), /SIL OPEN FONT LICENSE/i);
});
