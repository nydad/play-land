// 6.0.0 what the HUD of a new run says: the loss tip, whole bites, short first lines, and a band that does not repeat itself (docs/V6.md 8).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lossRows, lossTip, wholeBite, SPARE } from '../src/ui/loss.js';
import { makeNoticeQueue, shortIntro } from '../src/ui/notices.js';
import { ENEMY_INTRO, LEADER6, LOSS_TEXT } from '../src/data/text.js';
import { V6 } from '../src/data/v6/index.js';

const towers = (n, invested = 100) => Array.from({ length: n }, () => ({ invested }));
const state = (more = {}) => ({ mode: 'story', chapter: 2, money: 50, run: { v6: true }, towers: towers(8), ...more });
const leaks = rows => new Map(Object.entries(rows).map(([id, [count, bite, left = null]]) => [id, { count, bite, left }]));

test('a bite reads in whole points, at least one', () => {
  assert.deepEqual([0.5, 1.1, 31.3, 15.5798, 0].map(wholeBite), [1, 1, 31, 16, 1]);
});

test('the rows follow the points, and a leader says how much health it still had', () => {
  const rows = lossRows(leaks({ weasel: [55, 55], otter: [10, 12], boar: [1, 69, 0.83], ant: [3, 1.5] }), state());
  assert.deepEqual(rows.map(r => r.id), ['boar', 'weasel', 'otter']);
  assert.match(rows[0].title, /멧돼지 대장 · 곳간 −69$/);
  assert.match(rows[0].line, /83% 남은/);
  assert.match(LOSS_TEXT.leader(12), /12%만/);
  assert.match(LOSS_TEXT.leader(null), /덜 물어요/);
  assert.deepEqual(lossRows(leaks({ boar: [1, 0] }), state()), [], 'what took nothing is no reason');
});

test('the tip follows from how the run was lost', () => {
  const boss = leaks({ boar: [1, 69, 0.8], weasel: [5, 5] });
  assert.equal(lossTip(boss, state({ money: 3295 })), LOSS_TEXT.spare('3,295'), 'unspent acorns first');
  assert.equal(lossTip(boss, state({ money: SPARE.least - 1, towers: towers(3) })), LOSS_TEXT.few(3));
  assert.equal(lossTip(boss, state({ money: 400, towers: towers(8, 1000) })), LOSS_TEXT.boss, 'a small rest beside a big board is no mistake');
  assert.equal(lossTip(leaks({ crow: [20, 40], ant: [30, 15] }), state()), LOSS_TEXT.air);
  assert.equal(lossTip(leaks({ ant: [90, 45], weasel: [20, 20] }), state()), LOSS_TEXT.horde);
  assert.equal(lossTip(leaks({ weasel: [9, 9], beetle: [9, 40] }), state()), LOSS_TEXT.door);
});

test('an animal\'s first line in a new run is its name and one thing to know', () => {
  assert.equal(shortIntro(ENEMY_INTRO.weasel, 26), '족제비 · 폭발 피해를 거의 받지 않아요');
  for (const id of ['ant', 'weasel', 'mole', 'snail', 'raccoon', 'crow', 'elite', 'beetle', 'hedgehog', 'ladybug', 'butterfly']) {
    const line = shortIntro(ENEMY_INTRO[id], 26), said = line.slice(line.indexOf(' · ') + 3);
    assert.ok(said.length > 4 && said.length <= 32, id + ': ' + line);
    assert.ok(ENEMY_INTRO[id].startsWith(line), 'its own words: ' + line);
  }
});

test('a notice pushed aside near its end does not come back in a new run, and does on the old rules', () => {
  for (const [least, back] of [[0, true], [900, false]]) {
    let t = 0; const shown = [];
    const q = makeNoticeQueue({ allowed: () => true, least: () => least, show: n => shown.push(n.title), hide() {}, now: () => t, schedule: () => 1, cancel() {} });
    q.enqueue('첫 줄', '', null, 'toast', { duration: 2000, ttl: 9000 }); q.update();
    t = 1500; q.enqueue('급한 줄', '', null, 'bite', { tag: 'x' }); q.update();
    assert.deepEqual(shown, ['첫 줄', '급한 줄']);
    assert.equal(q.current.tag, 'x');
    assert.equal(q.waiting.some(n => n.title === '첫 줄'), back);
  }
});

test('the leader\'s rules are short, in 해요체, and each is told once a run', () => {
  const lines = [LEADER6.rule, ...LEADER6.bite, ...LEADER6.roar, ...LEADER6.stagger];
  for (const line of lines) assert.ok([...line].length <= 24 && /요[!.]?$/.test(line), line);
  const ui = readFileSync(new URL('../src/ui/index.js', import.meta.url), 'utf8');
  assert.match(ui, /if\(six && told\(surprisesSaid,'bossBite'\)\) enqueue\(LEADER6\.bite\[0\]/);
  assert.match(ui, /case 'bossStagger':\n\s*bossHud\.daze\(e\.id,live\.t\+e\.time\)/);
  assert.match(ui, /if\(told\(surprisesSaid,'stagger'\)\)/);
});

test('armour is put on and a crown is worn', () => {
  assert.match(V6.cards.find(c => c.id === 'bigFall').desc, /^갑옷을 입었거나 왕관을 쓴 동물이/);
});

test('the loss sheet names a horde by what it was', () => {
  const rows = lossRows(new Map([['crow', { count: 31, bite: 40, left: null, horde: 28 }], ['ant', { count: 20, bite: 10, left: null, horde: 4 }]]), state());
  assert.match(rows[0].title, /까마귀 떼 31마리/); assert.ok(!rows[1].title.includes('떼'));
});
