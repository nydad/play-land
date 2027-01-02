// 6.0.0 what the new rules look, read and sound like: the crowd's numbers, the sweep's count, the barn in danger, the cards' pictures, and a HUD that
// stops advising after the second tower. The looks themselves are judged by eye (docs/V6.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Matrix4 } from 'three';
import { Numbers, CROWD, SWEEP_LOOK } from '../src/view/numbers.js';
import { NUMBER_STYLE } from '../src/view/feel.js';
import { PRELOAD } from '../src/view/glyphs.js';
import { CrowdFx } from '../src/view/crowd.js';
import { CROWD_FX } from '../src/view/crowd-look.js';
import { CardFx, LOOKS } from '../src/view/card-fx.js';
import { DANGER, barnDanger, biteSize } from '../src/view/danger.js';
import { effects } from '../src/audio/effects.js';
import { V6 } from '../src/data/v6/index.js';
import { HORDE_TEXT } from '../src/data/text.js';
import { hasIcon } from '../src/ui/icons.js';
import { coverWord } from '../src/ui/cover.js';
import { briefCounter } from '../src/ui/briefing.js';
import { feverSoon } from '../src/ui/luck.js';
import { perkArt } from '../src/ui/screens.js';
import { ownedCards } from '../src/ui/perk-effects.js';
import { createSim } from '../src/sim/index.js';
import { WAVES } from '../src/data/waves.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { TUNING } from '../src/data/tuning.js';

const canvas = () => ({ width: 1, height: 1, getContext: () => new Proxy({}, { get: (_, k) => k === 'measureText' ? t => ({ width: t.length * 12 }) :
  k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {} }) });
function numbers() {
  const n = new Numbers(null, { project: (x, y, z, out) => Object.assign(out, { x: 200 + 20 * x, y: 400 - 20 * y + 20 * z, onScreen: true }) }, true, canvas);
  n.resize(390, 844);
  n.setBudget(false);
  return n;
}
const shown = n => { n.update(0.016); n.draw(); return n.snapshot().map(l => l.text); };

test('6.0.0 a packed crowd prints one crit and one plain number a knot, not one a body; a leader and a far knot keep theirs', () => {
  const n = numbers();
  for (let id = 0; id < 60; id++) { n.add(id, 6, (id % 8) * 0.25, 1, 0, 'crit', false, 10); n.add(id, 2, (id % 8) * 0.25, 1, 0.2, 'normal', false, 10); }
  n.add('boss', 500, 0.5, 1, 0, 'crit', false, 9000, false, false, true);
  n.add(900, 7, CROWD.r + 4, 1, 0, 'crit', false, 10);
  const texts = shown(n);
  assert.equal(texts.length, 4, texts.join(' | '));
  assert.ok(texts.includes('치명! 500') && texts.includes('치명! 7'), texts.join(' | '));
  const sum = texts.filter(t => t !== '치명! 500' && t !== '치명! 7').reduce((a, t) => a + Number(t.replace('치명! ', '')), 0);
  assert.equal(sum, 60 * 8, 'and nothing is lost on the way');
});

test('6.0.0 the sweep\'s count is one label that climbs and lets go; the small words keep quiet under it', () => {
  const n = numbers();
  n.sweepAt(12, 0, 0, 1, 0);
  assert.deepEqual(shown(n), ['×12!']);
  n.sweepAt(44, 2, 1, 1, 0);
  assert.deepEqual(shown(n), ['×44!']);
  assert.equal(n.pong(1, 0, 1, 0), false, 'no white 퐁 beside it');
  n.sweepEnd();
  n.update(SWEEP_LOOK.end + 0.01); n.draw();
  assert.equal(n.snapshot().length, 0);
  for (const ch of SWEEP_LOOK.words.join('') + '각성쿵뻥쭉~') assert.ok(PRELOAD.includes(ch), ch + ' is painted before the first sweep');
  assert.equal(SWEEP_LOOK.size.length, CROWD_FX.tiers.length + 1);
  for (let i = 1; i < 4; i++) assert.ok(SWEEP_LOOK.size[i] > SWEEP_LOOK.size[i - 1], 'bigger with each tier');
});

// Stand-ins: what the crowd asks of the effects, counted.
function stage(rung = {}) {
  const calls = {}, tally = new Proxy({}, { get: (t, k) => k in rung ? rung[k] : k === 'flights' ? { add() { calls.flights = (calls.flights ?? 0) + 1; } } : k === 'pieces' ? new Proxy({}, { get: () => ({ add() { calls.pieces = (calls.pieces ?? 0) + 1; } }) }) :
    (...a) => { (calls[k] ??= []).push(a); return true; } });
  rung = { camera: { matrixWorld: new Matrix4() }, ...rung };
  const counts = [];
  const parts = { fx: tally, terrain: { height: () => 0, map: { barn: { r: 2 } } }, feel: { motion: 1, flash: 1, shake: 1, clock: 10, bump() {}, hitStop(t) { counts.stop = Math.max(counts.stop ?? 0, t); } },
    camera: { kick(x, z, p) { counts.kick = Math.max(counts.kick ?? 0, p); } }, village: { hop() {}, pop() {}, towers: new Map() }, enemies: { find: id => ({ id, x: id, z: 0, y: 0 }), hop() {}, headHeight: () => 1 }, calm: false,
    numbers: { sweepAt: (...a) => counts.push(a), sweepEnd() { counts.ended = (counts.ended ?? 0) + 1; }, add: () => true } };
  return { parts, calls, counts };
}
const hero = { x: 3, z: 3 }, state = (t, more = {}) => ({ t, mode: 'story', phase: 'wave', enemies: [], barn: { x: 0, z: 0 }, hero, ...more });

test('6.0.0 the falls of a sweep: a chain of pops within a third of a second, a count that never steps back, one a sweep, a freeze no longer than 0.2 s', () => {
  const { parts, counts } = stage(), crowd = new CrowdFx(parts);
  let t = 0, clock = 0, late = 0;
  for (let tick = 0; tick < 30; tick++) {
    t += 0.05; clock += 0.05; crowd.t = t;
    for (let i = 0; i < 2; i++) late = Math.max(late, crowd.fell({ x: i * 3, z: 0 }, clock));
    crowd.update(state(t), 0.05, new Map(), clock);
  }
  assert.ok(late > 0 && late <= CROWD_FX.most + 1e-9 && CROWD_FX.most <= 0.35, 'the last of a knot pops ' + late.toFixed(2) + ' s after the first');
  const seen = counts.map(c => c[0]);
  assert.ok(seen.length > 5 && seen[0] >= CROWD_FX.show && seen.at(-1) >= 55, seen.join(' '));
  seen.forEach((v, i) => assert.ok(!i || v > seen[i - 1], 'it only climbs'));
  assert.equal(crowd.says(6), true);
  crowd.sweep({ tier: 3, count: 80, x: 0, z: 0 }, hero);
  crowd.swept({ clean: true, count: 80, killed: 80, x: 0, z: 0 }, hero);
  assert.ok(counts.stop > 0 && counts.stop <= 0.2, 'freeze ' + counts.stop);
  assert.ok(counts.kick > 0 && counts.kick <= 1.1);
  for (let i = 0; i < 60; i++) { t += 0.05; clock += 0.05; crowd.update(state(t), 0.05, new Map(), clock); }
  assert.ok(counts.ended >= 1, 'it lets go');
  assert.equal(crowd.acorns.length, 0, 'every acorn of the shower reached the leader');
  assert.equal(crowd.n, 0);
  assert.equal(crowd.says(5), false);
});

test('6.0.0 the phone\'s rungs draw fewer acorns and less dust', () => {
  const count = rung => { const { parts } = stage(rung), c = new CrowdFx(parts); c.sweep({ tier: 3, x: 0, z: 0 }, hero); return c.acorns.length; };
  const full = count({ economy: false, crowded: false }), cheap = count({ economy: true, crowded: false }), crowded = count({ economy: true, crowded: true });
  assert.ok(full > cheap && cheap > crowded && crowded > 0, [full, cheap, crowded].join(' '));
});

test('6.0.0 danger: an ordinary crowd near the door, not a leader, not a few; it eases off', () => {
  const routes = new Map([['N', { length: 60 }]]), body = (d, type = 'mouse', more = {}) => ({ hp: 1, type, pathId: 'N', d, x: 0, z: 0, ...more });
  const at = (list, out) => barnDanger({ phase: 'wave', enemies: list, barn: { x: 0, z: 0 } }, routes, out);
  assert.equal(at([]).on, false);
  assert.equal(at(Array.from({ length: 30 }, () => body(20)), { on: false }).on, false, 'far up the road');
  const near = at(Array.from({ length: 12 }, () => body(52)), { on: false });
  assert.deepEqual([near.on, near.count], [true, 12]);
  assert.equal(at([body(55, 'boar', { boss: true })], { on: false }).on, false, 'a leader has its own warnings');
  const few = Array.from({ length: 5 }, () => body(52, 'ant'));
  assert.equal(at(few, { on: false }).on, false);
  assert.equal(at(few, { on: true }).on, true, 'and stays until it has eased');
  assert.ok(DANGER.every >= 1, 'the alarm is a beat, not a siren');
  assert.deepEqual([1, 8, 25].map(biteSize), [0, 1, 2]);
  assert.ok(NUMBER_STYLE.bite[1] < NUMBER_STYLE.biteBig[1] && NUMBER_STYLE.biteBig[1] < NUMBER_STYLE.biteHuge[1], 'a bigger bite is a bigger number');
});

test('6.0.0 every rule card has a picture of its own and something to see; an unknown one still shows', () => {
  for (const id of Object.keys(LOOKS)) { assert.ok(hasIcon('card-' + id), id + ' has a picture'); assert.equal(perkArt(id), 'card-' + id); }
  for (const c of V6.cards.filter(c => c.rule)) assert.ok(LOOKS[c.id], c.id + ' has a look');
  const { parts, calls } = stage(), cards = new CardFx(parts), s = state(1, { towers: [{ id: 1, x: 0, z: 0 }, { id: 2, x: 4, z: 0 }] });
  const drawn = () => Object.values(calls).reduce((n, v) => n + (v.length ?? v), cards.flying.length);
  for (const card of [...Object.keys(LOOKS), 'someNewCard']) {
    const before = drawn();
    cards.event({ type: 'cardEffect', card, x: 1, z: 1, r: 2, towerId: 1, otherId: 2, ids: [1, 2, 3], tx: 2, tz: 2, pathId: 'N', d0: 5, d1: 0, time: 1 }, s, 1);
    assert.ok(drawn() > before, card + ' draws something at once');
  }
  cards.update({ ...s, cardMarks: { links: [{ a: 1, b: 2, x: 0, z: 0, tx: 4, tz: 0 }], loners: [1], pairs: [[1, 2]] } }, 0.1, new Map(), 1.1, [{ kind: 'puddle', x: 0, z: 0, r: 2, t: 1 }]);
  assert.ok(calls.lightBeam?.length >= 1, 'two linked towers are tied by a line');
  for (let i = 0; i < 40; i++) cards.update(s, 0.1, new Map(), 1.2 + 0.1 * i, []);
  assert.equal(cards.flying.length, 0);
  assert.equal(cards.glows.size, 0);
});

test('6.0.0 my cards: a rule card says its rule, and the second copy\'s sentence', () => {
  const rule = V6.cards.find(c => c.rule);
  if (!rule) return;       // the neutral tables hold none
  assert.equal(ownedCards({ perks: { owned: [{ id: rule.id, stacks: 1 }] } })[0].effect, rule.desc);
  assert.equal(ownedCards({ perks: { owned: [{ id: rule.id, stacks: 2 }] } })[0].effect, rule.more);
});

test('6.0.0 the HUD advises only until the second tower; a site names its roads', () => {
  assert.equal(coverWord(null), null);
  assert.equal(coverWord({ roads: [] }), '');
  assert.equal(coverWord({ roads: [{ pathId: 'E', length: 30 }, { pathId: 'N', length: 20 }, { pathId: 'W', length: 1 }] }), '북·동', 'in compass order, a graze left out');
  const sim = createSim({ seed: 3 }), open = sim.state.plots.filter(p => p.open);
  for (const p of open) assert.equal(typeof coverWord(sim.siteCover(p.id)), 'string', p.id);
  assert.equal(sim.guided, true);
  const brief = { animals: [{ id: 'beetle', name: '풍뎅이', family: 'cannon', isNew: true }], roads: [], boss: null };
  assert.match(briefCounter(brief, ['cannon', 'sling', 'hive']).text, / 추천$/);
  assert.doesNotMatch(briefCounter(brief, ['cannon', 'sling', 'hive'], false).text, /추천/);
  const ui = readFileSync(new URL('../src/ui/index.js', import.meta.url), 'utf8');
  assert.equal(ui.match(/advised\(sim\) \? sim\.recommendPlotId\(\) : null/g).length, 2);
  assert.match(ui, /todoLines=advised\(sim\) \? sim\.todo\(\) : \[\]/);
  assert.match(ui, /const answers=guided && !v6 \? countersFor/);
});

test('6.0.0 the forecast\'s own count of a road is for show: the state does not carry it', () => {
  const sim = createSim({ seed: 3 });
  const row = sim.state.wave.preview[0];
  assert.ok(row.count > 0);
  assert.ok(!Object.keys(row).includes('count'));
});

test('6.0.0 the new lines are short, in the game\'s voice, and in the HUD\'s font', () => {
  const [title, desc] = HORDE_TEXT.warn('북쪽 길', '붉은 들쥐', 110, 4);
  const lines = [title, desc, HORDE_TEXT.line('북쪽 길', '붉은 들쥐', 110), HORDE_TEXT.near(120), ...HORDE_TEXT.bite.map(b => b + '25'), HORDE_TEXT.awakening('솔방울 소나기'), feverSoon(10), HORDE_TEXT.cover('북·동·서'), HORDE_TEXT.noRoad, HORDE_TEXT.twin];
  for (const line of lines) assert.ok([...line].length <= 24, line + ' is one short row');
  assert.ok([...HORDE_TEXT.near(120)].length <= 10, 'it takes the stage\'s place on the barn panel');
});

test('6.0.0 the sounds: a scale that climbs with the count, every new voice plays and none shouts', () => {
  const play = (name, ...args) => { const v = []; effects[name]({ tone: (f, d, g, o = {}) => v.push({ f, g, at: o.at ?? 0 }), noise: (f, d, g, o = {}) => v.push({ f, g, at: o.at ?? 0, n: true }) }, ...args); return v; };
  const top = n => Math.max(...play('sweepStep', n).filter(v => !v.n).map(v => v.f));
  for (let n = 1; n < 6; n++) assert.ok(top(n) > top(n - 1), 'step ' + n);
  for (const [name, ...args] of [['hordeRumble', 3], ['hordeStart'], ['sweepStep', 15], ['sweepTier', 3], ['sweptClean'], ['awakening', 2], ['barnNear', 1], ['barnBite', 2], ['card', 1], ['cardThump'], ['cardKick']]) {
    const v = play(name, ...args);
    assert.ok(v.length, name);
    for (const s of v) assert.ok(s.g <= 0.5 && s.g > 0 && Number.isFinite(s.f), name + ' gain ' + s.g);
  }
});

test('6.0.0 the screens read the rows a new run really plays: the briefing, the wave line, the bear, the flyers', async () => {
  const { chapterBrief, counterLine } = await import('../src/ui/briefing.js');
  const { bearRule } = await import('../src/data/text.js');
  const { tablesFor, waveTipOf, V6 } = await import('../src/data/v6/index.js');
  const fresh = createSim({ seed: 3, holdIntro: true }).state, old = createSim({ seed: 3, holdIntro: true, v6: false }).state;
  assert.equal(tablesFor(old, WAVES), WAVES, 'an old run reads its own tables');
  const at = (s, chapter) => ({ ...s, chapter });
  const kinds = s => new Set(chapterBrief(at(s, 2)).animals.map(a => a.id));
  const played = new Set(tablesFor(fresh, { WAVES, CHAPTERS, TUNING }).WAVES[1].flatMap(w => w.groups.map(g => g.enemy)));
  for (const id of kinds(fresh)) assert.ok(played.has(id), id);
  assert.equal(waveTipOf(fresh, 2, 2), V6.overlay.winter[2][2].tip); assert.equal(waveTipOf(old, 2, 2), '');
  assert.match(bearRule('story', fresh), /왕창 털려요/); assert.match(bearRule('story', old), /져요/);
  assert.match(counterLine('crow', fresh), /는 잘 못 맞혀요/); assert.doesNotMatch(counterLine('crow', old), /잘 못/);
});
