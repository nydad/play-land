// 3.8.0 봄숲: what 2부 says. Its briefings and results name no 1부 stage, act or winter line; '봄숲 N' takes the particle a digit reads with; a
// 3.8.0 2부 record shows in the record book as the furthest stage cleared, with no time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim } from '../src/sim/index.js';
import { nextChapter } from '../src/sim/waves.js';
import { makeScreens, cardWaitLine } from '../src/ui/screens.js';
import { PERKS } from '../src/data/perks.js';
import { matchup } from '../src/ui/briefing.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { ENEMIES } from '../src/data/enemies.js';
import { TOWER_ORDER } from '../src/data/towers.js';
import { actTitle } from '../src/data/late.js';
import { SPRING_TEXT } from '../src/data/text.js';
import { batchim } from '../src/data/units.js';
import { orderOf, CAMPAIGNS } from '../src/data/campaigns.js';
import { readFileSync } from 'node:fs';
import { createSaveStore, springSlot } from '../src/game/save.js';
const BUILT = CAMPAIGNS.spring.built;

// The plain DOM the screens build (tests/ui.test.mjs's, with the record table's rows).
class Element extends EventTarget {
  constructor(tag) {
    super();
    Object.assign(this, { tag, children: [], hidden: false, dataset: {}, attrs: new Map(), className: '' });
    this.style = { setProperty(name, value) { this[name] = value; } };
    this.classList = {
      contains: name => this.className.split(' ').includes(name),
      add: (...names) => { this.className += ' ' + names.join(' '); },
      toggle: (name, on) => { this.className = this.className.split(' ').filter(c => c && c !== name).concat(on ? [name] : []).join(' '); },
    };
  }
  get firstChild() { return this.children[0]; }
  get lastChild() { return this.children.at(-1); }
  get childElementCount() { return this.children.length; }
  appendChild(child) { this.append(child); return child; }
  append(...children) { for (const child of children) { if (typeof child === 'object') child.parentElement = this; this.children.push(child); } }
  prepend(...children) { this.children.unshift(...children); }
  replaceChildren(...children) { this.children = []; this.append(...children); }
  setAttribute(key, value) { this.attrs.set(key, String(value)); }
  getAttribute(key) { return this.attrs.get(key) ?? null; }
  getBoundingClientRect() { return { left: 0 }; }
  focus() {}
  find(predicate) {
    if (predicate(this)) return this;
    for (const child of this.children) { const match = child.find?.(predicate); if (match) return match; }
  }
  querySelector(selector) { return this.find(n => selector.startsWith('.') ? n.classList.contains(selector.slice(1)) : n.tag === selector); }
  remove() { const siblings = this.parentElement?.children; if (siblings?.includes(this)) siblings.splice(siblings.indexOf(this), 1); }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
  createTHead() { return this.appendChild(new Element('thead')); }
  createTBody() { return this.appendChild(new Element('tbody')); }
  insertRow() { return this.appendChild(new Element('tr')); }
}
const words = node => typeof node === 'string' ? node : [node.textContent, ...node.children.map(words)].filter(Boolean).join(' ');
function setupDom(t, stored = {}) {
  const data = new Map(Object.entries(stored));
  globalThis.__APP_VERSION__ = 'test';
  globalThis.document = { createElement: tag => new Element(tag) };
  globalThis.location = { hash: '' };
  globalThis.localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => { data.set(k, String(v)); }, removeItem: k => { data.delete(k); } };
  t.after(() => { delete globalThis.document; delete globalThis.location; delete globalThis.localStorage; delete globalThis.__APP_VERSION__; });
}
function screensFor(sim) {
  const game = new Element('div'), overlay = new Element('div');
  const screens = makeScreens(overlay, game, { state: () => sim.state, command: cmd => sim.cmd(cmd), settings: {}, clear() {}, menu() {} });
  screens.sync(sim.state);
  return { screens, overlay };
}
function springAt(seed, stage) {
  let c = null;
  const sim = createSim({ seed, campaign: 'spring', practice: true, holdIntro: true }, x => { c = x; });
  for (let st = 2; st <= stage; st++) { c.s.stats.chapterTimes.push(60); nextChapter(c); }
  return sim;
}
// What only 1부 says: its stages' names, intros and clear lines, its acts, and its winter.
const WINTER = [...new Set([...CHAPTERS.flatMap(ch => [ch.name, ch.intro, ch.clear]), ...CHAPTERS.map(ch => actTitle(ch.id))]
  .filter(text => typeof text === 'string' && text))];
const winterIn = text => [...WINTER.filter(line => text.includes(line)), ...(/겨울/.test(text) ? ['겨울'] : [])];

// 4.0.0: every built stage (1-16; no teaser, the run never waits) and no '대왕 곰' (1부's bear) in any of them. Stage 16 is track (a)'s (봄곰 and
// the finale): todo until then.
const BEAR = '대왕 곰';
test('3.8.0 a 2부 briefing and result say nothing of 1부: every built stage on both boards (4.0.0: 1-15; 16 below)', t => {
  saysNoWinter(t, 1, BUILT - 1);
});
test('4.0.0 stage 16\'s briefing and result say nothing of 1부 (track (a) writes 봄곰)', { todo: 'track (a): stage 16 still walks the stand-in 대왕 곰' }, t => {
  saysNoWinter(t, BUILT, BUILT);
});
function saysNoWinter(t, from, to) {
  setupDom(t);
  for (const order of ['ew', 'we']) {
    let seed = 1;
    while (orderOf(seed) !== order) seed++;
    for (let st = from; st <= to; st++) {
      const sim = springAt(seed, st), s = sim.state;
      assert.equal(s.phase, 'chapterIntro');
      const brief = screensFor(sim).overlay, said = words(brief);
      assert.ok(said.includes(SPRING_TEXT.head(st, sim.rules.data.CHAPTERS[st - 1].name)), order + ' ' + st + ': the 2부 head');
      assert.deepEqual(winterIn(said), [], order + ' ' + st + ' briefing');
      assert.ok(!said.includes(BEAR), order + ' ' + st + ' briefing names no 대왕 곰');
      s.phase = 'chapterClear';
      const { screens, overlay } = screensFor(sim);
      // 3.9.0: with a card picked, as a played stage has: a stage past 8 once read as 1부's late stage and named its winter supply.
      screens.chapterClear({ chapter: st, time: 200, stats: { kills: 300, leaks: 0, collected: 0, dmgDealt: 1, picks: [PERKS[0].id], mvp: null }, hero: { from: 1, to: 2 } });
      screens.sync(s, .1); screens.sync(s, 4);   // a stage that gives gear celebrates for 3 s
      const result = words(overlay);
      assert.ok(result.includes(sim.rules.data.CHAPTERS[st - 1].clear), order + ' ' + st + ': its own clear line');
      assert.ok(!result.includes(BEAR), order + ' ' + st + ' result names no 대왕 곰');
      const gear = sim.rules.data.CHAPTERS[st - 1].gear;
      if (gear) assert.ok(result.includes(SPRING_TEXT.gear[gear].split(' · ')[1]) && result.includes(SPRING_TEXT.gearNext[gear]), order + ' ' + st + ': its gear');
      assert.deepEqual(winterIn(result), [], order + ' ' + st + ' result');
      if (!gear) assert.equal(overlay.querySelector('.ag-gain'), undefined, order + ' ' + st + ': no 1부 gain line');
    }
  }
}

// 3.9.0 솔숲: stages 5 and 9 open on the forest gift (rules.gifts), the first 2부 card picks a player meets: its sheet and its HUD chip say the
// forest gift, never 1부's winter supply.
test('3.9.0 the forest gift at stages 5 and 9: its card sheet and its waiting chip say 숲 선물, not 겨울 보급', t => {
  setupDom(t);
  for (const st of [5, 9]) {
    const sim = springAt(1, st), s = sim.state;
    assert.ok(s.perks.pending > 0, st + ': the gift is due at the opening');   // springAt skips stage 5's pick, so stage 9 holds two
    assert.deepEqual(cardWaitLine({ ...s, perks: { ...s.perks, offer: null } }), { pickable: false, text: '숲 선물 대기' });
    assert.deepEqual(cardWaitLine({ ...s, phase: 'wave', perks: { ...s.perks, offer: null } }), { pickable: true, text: '숲 선물 고르기' });
    s.phase = 'perk';
    s.perks.offer = { id: 9, cards: PERKS.slice(0, 3).map(p => ({ id: p.id, name: p.name, desc: p.desc, rarity: p.rarity, owned: 0, max: 3 })) };
    const said = screensFor(sim).overlay;
    assert.equal(said.querySelector('.ag-heading').textContent, SPRING_TEXT.forestGift.split(' · ')[0], st + ': the sheet title');
    assert.equal(said.querySelector('.ag-supply').textContent, SPRING_TEXT.forestGift.split(' · ')[1]);
    assert.deepEqual(winterIn(words(said)), [], st + ' sheet');
  }
});

test('3.8.0 batchim reads a final digit as it is said aloud; no word the 1부 call sites pass ends in a digit', () => {
  assert.deepEqual([...'0123456789'].map(d => batchim('봄숲 ' + d)), [true, true, false, true, false, false, true, true, true, false]);
  assert.equal(SPRING_TEXT.waiting(5), '봄숲 5는 다음 업데이트에서 열려요');
  assert.equal(SPRING_TEXT.waiting(13), '봄숲 13은 다음 업데이트에서 열려요');
  assert.equal(SPRING_TEXT.waiting(10), '봄숲 10은 다음 업데이트에서 열려요');
  assert.equal(batchim('수달 대장'), true);
  assert.equal(batchim('다람쥐'), false);
  // data/chapters.js pair() names leaders; ui/index.js resistLine names the answering towers (matchup().good).
  const passed = [...Object.values(ENEMIES).map(e => e.name), ...Object.keys(ENEMIES).map(id => matchup(id, TOWER_ORDER).good).filter(Boolean)];
  assert.ok(passed.length > 20);
  for (const word of passed) assert.doesNotMatch(word, /\d$/, word);
});

test('3.8.0 a 2부 record from this build shows as the furthest stage cleared, with no time', t => {
  setupDom(t, { 'acorn-guard-records-spring-v1': JSON.stringify({ fair: { times: [300, 400, 500, 600], best: 4 } }) });
  const sim = createSim({ seed: 1 }), { screens, overlay } = screensFor(sim);
  screens.showTitle({});
  overlay.find(n => n.tag === 'button' && words(n).startsWith('이 기기 기록')).click();
  const rows = [];
  overlay.find(n => { if (n.tag === 'tr') rows.push(n.children.map(words)); return false; });
  const spring = rows.filter(r => r[0]?.startsWith(SPRING_TEXT.record));
  assert.deepEqual(spring, [[SPRING_TEXT.record, SPRING_TEXT.recordBest(4)]]);
  assert.ok(!rows.some(r => r.slice(1).some(cell => /\d+:\d\d/.test(cell))), 'no time in any row');
});

// 3.9.0: the save a player holds when act 3 ends (tools/spring-boards.mjs --wait --seed=1 on the 3.9.0 tree, never re-recorded): stage 12
// cleared, waiting for 13. 3.9.0 loaded it onto the waiting screen; 4.0.0 builds 13, so the title offers to resume it at stage 13 (the continuity
// test plays it: tests/spring-continuity.test.mjs).
test('4.0.0 the stage-13 fixture is no longer waiting: the title resumes it at 봄숲 13', t => {
  const save = JSON.parse(readFileSync(new URL('./_fixtures/spring-s13-from-390.json', import.meta.url), 'utf8'));
  assert.deepEqual([save.run.campaign, save.run.waitFor, save.checkpoints.wave.chapter, save.checkpoints.wave.cleared], ['spring', 13, 12, 12]);
  assert.ok(BUILT >= 13);
  const sim = createSim({ save: structuredClone(save), runId: 'aa00000000000013', manualUpgrade: true, holdIntro: false, nearTowers: true, autoBuild: false });
  assert.deepEqual([sim.state.chapter, sim.state.run.waitFor], [13, undefined]);
  setupDom(t, { 'acorn-guard-spring-v1': JSON.stringify(save) });
  const host = Object.assign(new EventTarget(), { document: new EventTarget(), localStorage: globalThis.localStorage, navigator: {} });
  const slot = springSlot(createSaveStore({ host, toast() {}, titleVisible: () => true, presentNotice: () => true }).readEntry('spring'));
  assert.deepEqual(slot, { stage: 13, waveIndex: 0 });
  const { screens, overlay } = screensFor(sim);
  screens.showTitle({ spring: slot });
  assert.ok(!overlay.querySelector('.ag-spring-wait'), 'no waiting box');
  assert.ok(words(overlay).includes(SPRING_TEXT.resume(13)), 'the resume button names 봄숲 13');
});
