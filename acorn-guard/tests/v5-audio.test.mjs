// 5.0.0 본편의 소리 (docs/V5-DIRECTION.md F, I): 이벤트마다 소리가 있거나 조용하다고 적혀 있고, 조용할 때 조용하며, 소리 꺼짐과 멈춘 문맥을 지킨다.
// 크기와 결은 여기서 못 잰다: 진짜 렌더는 tools/render-v5-audio.mjs (크로미엄의 OfflineAudioContext).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createAudio } from '../src/audio/index.js';
import { v5effects, ENDINGS, FAMILY_NOTE, TELLS, BLOWS, blowOf } from '../src/audio/v5-effects.js';
import { V5_CUES, V5_SILENT, SET_CUES, leftHome, dangerOf, lookOf, bossTimes } from '../src/audio/v5.js';
import { levelsOf, V5_SONGS } from '../src/audio/v5-music.js';
import { V5_FORMS, V5_TOWERS } from '../src/data/v5/towers.js';
import { SECRET_GROUP } from '../src/art/v5-secrets.js';
import { SECRETS } from '../src/data/v5/secrets.js';
import { BUZZ, buzz } from '../src/ui/haptics.js';

// 가짜 AudioContext: 시작한 음마다 한 줄.
function rig(state = 'running') {
  const notes = [], param = value => ({ value, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, setValueCurveAtTime() {}, cancelScheduledValues() {}, cancelAndHoldAtTime() {} });
  const node = extra => ({ connect() {}, disconnect() {}, ...extra });
  class FakeContext {
    constructor() { FakeContext.last = this; this.currentTime = 0; this.state = state; this.sampleRate = 8000; this.destination = node(); }
    createGain() { return node({ gain: param(1) }); }
    createBiquadFilter() { return node({ frequency: param(350), Q: param(1), type: 'lowpass' }); }
    createStereoPanner() { return node({ pan: param(0) }); }
    createDynamicsCompressor() { return node({ threshold: param(0), knee: param(0), ratio: param(0), attack: param(0), release: param(0) }); }
    createBuffer(_, n) { const d = new Float32Array(n); return { getChannelData: () => d }; }
    source(kind) { const n = node({ kind, frequency: param(0), detune: param(0), start(at) { n.at = at; notes.push(n); }, stop(at) { n.end = at ?? -1; } }); return n; }
    createOscillator() { return this.source('tone'); }
    createBufferSource() { return this.source('noise'); }
    addEventListener() {}
    resume() { this.state = state; return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
  }
  const real = [globalThis.AudioContext, globalThis.setInterval, globalThis.clearInterval], ticks = new Set();
  globalThis.AudioContext = FakeContext; globalThis.setInterval = fn => { ticks.add(fn); return fn; }; globalThis.clearInterval = fn => ticks.delete(fn);
  const audio = createAudio();
  audio.setSettings({ sound: true, music: false }); audio.unlock();
  const ctx = FakeContext.last;
  return { audio, ctx, notes, ticks, go(sec) { ctx.currentTime += sec; for (const fn of ticks) fn(); }, done() { [globalThis.AudioContext, globalThis.setInterval, globalThis.clearInterval] = real; } };
}
const FAMILIES = Object.keys(V5_TOWERS);
const board = (over = {}) => ({ mode: 'story', run: { campaign: 'v5' }, chapter: 1, stage5: 1, phase: 'wave', t: 1, hero: { x: 0, z: -5 }, barn: { hp: 100, maxHp: 100 }, wave: { running: [{}] }, bosses: [], projectiles: [], crates: [],
  towers: [{ id: 7, plotId: 'A', type: 'sling', level: 3, form: 'gale', x: 3, z: -9 }], enemies: [{ id: 1, type: 'boar', boss: true, hp: 900, maxHp: 1000, x: 8, z: -20, d: 10, pathId: 'N' }], ...over });
// 한 이벤트가 새 리그에서 내는 음의 수.
function heard(events, over, wait = 0) {
  const r = rig();
  try { const s = board(over); r.audio.update(s, 0.016); r.go(5); r.notes.length = 0; r.audio.handle([].concat(events), s); if (wait) for (let i = 0; i < wait * 60; i++) { r.go(1 / 60); s.t += 1 / 60; r.audio.update(s, 1 / 60); } return r.notes.length; } finally { r.done(); }
}

// I절과 V5.md 4절의 모든 이벤트. 이름을 바꾸거나 빠뜨리면 여기서 걸린다.
const MOVES = 'charge ram perch swoop burrow tunnel roll thorns quills acid column slam roar sprint'.split(' ');
const CONTRACT = {
  evolve: { towerId: 7, plotId: 'A', family: 'sling', form: 'gale', level: 3 }, resonance: { towerId: 7, on: true }, thief: { id: 1, sack: 4 }, sackBack: { value: 4, spilled: 2, by: 'tower', left: 12, x: 0, z: 0 }, sackLost: { value: 4 },
  riskOffer: { options: [] }, riskTaken: { pick: 1 }, boost: { towerId: 7 }, rollHit: { count: 6, bossId: 1 }, bossTell: { id: 1, enemy: 'boar', move: 'charge', x: 0, z: 0, r: 3, t: 1.5 }, bossPhase: { id: 1, enemy: 'boar', phase: 2, move: 'ram' },
  bossOpen: { id: 1, enemy: 'boar', t: 3 }, bossDown: { id: 1, enemy: 'boar', x: 0, z: 0, byTower: 7, byForm: 'gale' }, lines: { towerId: 7, lines: 2, asleep: false }, breather: { seconds: 10, before: 3 }, lastBell: {}, set: { kind: 'fence', state: 'crack', x: 8, z: -17 },
};
test('every v5 event of V5-DIRECTION I and V5.md 4 has a sound', () => {
  for (const [type, fields] of Object.entries(CONTRACT)) { assert.ok(type in V5_CUES, type); assert.ok(heard({ type, ...fields }) > 0, type + ' is silent'); }
  for (const e of [{ type: 'resonance', towerId: 7, on: false }, { type: 'riskTaken', pick: 0 }, { type: 'lines', towerId: 7, lines: 0, asleep: true }, { type: 'sackBack', value: 4, spilled: 0, by: 'hero', left: 1.2 }, { type: 'sackBack', value: 4 }]) assert.ok(heard(e) > 0, JSON.stringify(e));
  assert.equal(heard({ type: 'boost', towerId: null }), 0, 'letting go of a tower is quiet');
});
// 5.1.0 (docs/V5-GROWTH.md §7.4, §7.7).
const GROWTH = { heroLevel: { level: 3, stage: 1, evolved: true, x: 0, z: 0 }, draftOffer: { n: 1, why: 'hero' }, draftTaken: { id: 'popsack', rank: 2 }, secret: { id: 'popsack', x: 0, z: -6, r: 1.4, hits: 4 }, sweep: { tier: 3, count: 34, x: 0, z: -8 }, streak: { n: 80, step: 2, acorns: 6 },
  rushComing: { path: 'N', enemy: 'ant', count: 80, in: 4 }, debut: { towerId: 7, form: 'gale', count: 12, x: 3, z: -9, r: 4 }, braced: { towerId: 7, step: 2 }, bossCrack: { id: 1, left: 1 }, bossBurst: { x: 0, z: -8, r: 12, count: 20 }, stay: { wave: 8 }, climbOver: { wave: 12 } };
test('5.1.0: what grows is heard, each of the six groups of secrets and each step has its own sound', () => {
  for (const [type, fields] of Object.entries(GROWTH)) { assert.ok(type in V5_CUES, type); assert.ok(heard({ type, ...fields }) > 0, type + ' is silent'); }
  for (const type of ['rushStart', 'notch', 'streakEnd', 'climbTwist']) { assert.ok(V5_SILENT.has(type)); assert.equal(heard({ type }), 0); }
  const shape = (name, a) => { const out = []; v5effects[name]({ tone: (f, d, g, o) => out.push([Math.round(f), d, o?.at ?? 0]), noise: (f, d, g, o) => out.push([-Math.round(f), d, o?.at ?? 0]) }, { key: 0, lv: 1, n: 3, ...a }); return JSON.stringify(out); };
  assert.deepEqual(Object.keys(SECRET_GROUP).sort(), Object.keys(SECRETS).sort());
  const groups = [...new Set(Object.values(SECRET_GROUP))];
  assert.equal(groups.length, 6);
  assert.equal(new Set(groups.map(g => shape('secret' + g[0].toUpperCase() + g.slice(1)))).size, 6);
  assert.equal(new Set(['sweepLow', 'sweepMid', 'sweepBig'].map(n => shape(n))).size, 3);
  assert.equal(new Set([2, 3, 4, 5, 6, 7, 8, 9].map(level => shape('heroLevel', { level }))).size, 8, 'every level is a step higher');
  assert.equal(new Set([1, 2, 3, 4].map(step => shape('streak', { step }))).size, 4);
  const beats = JSON.parse(shape('rushDrums')).filter(([f]) => f === 74); assert.deepEqual(beats.map(b => b[2]), [0, 0.42], 'two beats');
});
test('5.1.0: a horde dying with everything on top of it stays bounded', () => {
  const r = rig();
  try {
    const s = board({ enemies: [] }); r.audio.update(s, 0.016); r.go(1); r.notes.length = 0;
    const kills = Array.from({ length: 30 }, (_, i) => ({ type: 'kill', id: i, enemy: 'ant', x: i % 9, z: -8, by: 'tower' }));
    for (let k = 0; k < 60; k++) { r.audio.handle([...kills, ...(k % 9 ? [] : [{ type: 'secret', ...GROWTH.secret, id: ['popsack', 'steam', 'relay'][k / 9 % 3 | 0] }]), ...(k === 20 ? [{ type: 'sweep', ...GROWTH.sweep }, { type: 'streak', ...GROWTH.streak }] : [])], s); r.go(1 / 60); }
    assert.ok(r.notes.length < 260, 'one second: ' + r.notes.length);
  } finally { r.done(); }
});
test('every state of the five set pieces sounds, but the ones that begin a stage', () => {
  const states = { fence: 'whole crack hit1 hit2 broken held', rock: 'locked ready rolling gone', mound: 'still stir crack open', pines: 'standing choose felled creak cleared', pile: 'locked ready rolling gone' };
  for (const [kind, list] of Object.entries(states)) {
    assert.deepEqual(Object.keys(SET_CUES[kind]), list.split(' '));
    for (const [i, state] of list.split(' ').entries()) assert.equal(heard({ type: 'set', kind, state, x: 0, z: 0 }) > 0, i > 0, kind + ' ' + state);
  }
  // 구르는 동안 이어진다.
  const rolling = heard({ type: 'set', kind: 'rock', state: 'rolling', x: 0, z: 0 }, { set: { kind: 'rock', state: 'rolling', roll: { x: 0, z: -12, t: 0.2 } } }, 1.5);
  assert.ok(rolling > heard({ type: 'set', kind: 'rock', state: 'rolling', x: 0, z: 0 }, {}, 1.5) + 12);
});
test('each of the fourteen boss moves has its own telegraph, and what the sim casts has a blow', () => {
  assert.deepEqual(Object.keys(TELLS).sort(), [...MOVES].sort());
  const shapes = MOVES.map(move => { const out = []; TELLS[move]({ tone: (f, d) => out.push(['t', Math.round(f), d]), noise: (f, d) => out.push(['n', Math.round(f), d]) }); assert.ok(out.length >= 2, move); return JSON.stringify(out); });
  assert.equal(new Set(shapes).size, 14);
  for (const move of [...MOVES, 'summon', 'enrage', 'brace', 'surface']) { assert.ok(blowOf(move) in BLOWS, move); assert.ok(heard({ type: 'bossAbility', id: 1, ability: move }) > 0, move); }
  assert.equal(heard({ type: 'bossAbility', id: 1, ability: 'intro' }), 0);
});
test('every event the sim can emit is either heard or listed as silent', () => {
  const dir = new URL('../src/sim/', import.meta.url), names = new Set();
  for (const file of readdirSync(dir).filter(f => f.endsWith('.js'))) for (const m of readFileSync(new URL(file, dir), 'utf8').matchAll(/emit\('(\w+)'|events\.push\(\{\s*type:\s*'(\w+)'/g)) names.add(m[1] ?? m[2]);
  assert.ok(names.size > 60);
  // 봄숲과 끝없는 숲에만 있는 것들.
  const elsewhere = new Set(['ambush', 'ambushWarn', 'blink', 'bossDarkWarn', 'breach', 'bushRelease', 'bushYum', 'coinSteal', 'digStart', 'eventLost', 'eventSaved', 'eventStart', 'festival', 'forestHold', 'forestRestored', 'forestShift', 'gearGain', 'luckyUpgrade', 'musk',
    'omen', 'phaseBreak', 'retryGift', 'tint', 'toad', 'toadCatch', 'toadEscape', 'wantedKill', 'wantedLost', 'ballBreak', 'ballMelt']);
  const missing = [...names].filter(n => !(n in V5_CUES) && !V5_SILENT.has(n) && !elsewhere.has(n));
  assert.deepEqual(missing, [], 'give each a line in V5_CUES or a place in V5_SILENT');
  for (const n of V5_SILENT) assert.ok(!(n in V5_CUES), n + ' is in both');
});
test('nine families, nine endings, nine notes; a second form and a finale stay within eight voices', () => {
  assert.deepEqual(Object.keys(ENDINGS).sort(), [...FAMILIES].sort()); assert.deepEqual(Object.keys(FAMILY_NOTE).sort(), [...FAMILIES].sort());
  assert.equal(new Set(Object.values(FAMILY_NOTE)).size, 9);
  for (const f of Object.values(V5_FORMS)) assert.ok(!f.partner || FAMILY_NOTE[f.partner] !== FAMILY_NOTE[f.family]);
  const peak = {};
  for (const family of FAMILIES) for (const level of [2, 3]) {
    const spans = [], note = (f, d, g, o = {}) => spans.push([o.at ?? 0, (o.at ?? 0) + d]);
    v5effects.evolveForm({ tone: note, noise: note }, { family, level, key: 0 });
    peak[family + level] = Math.max(...spans.map(([at]) => spans.filter(([a, b]) => a <= at && b > at).length));
    assert.ok(spans.some(([at]) => at >= 0.7), 'the ending comes last');
  }
  assert.ok(Math.max(...Object.values(peak)) <= 8, JSON.stringify(peak));
});
test('the old campaigns\' toys are out: no level-up fanfare, no coin sprinkle, no chain scale', () => {
  for (const e of [{ type: 'levelUp' }, { type: 'coinSpawn', value: 9 }, { type: 'multiKill', count: 9 }, { type: 'combo', count: 60 }, { type: 'jackpot', tier: 'mega' }]) assert.equal(heard(e), 0, e.type);
  assert.equal(heard({ type: 'kill', id: 9, enemy: 'mouse', x: 0, z: 0, sack: 4 }), heard({ type: 'kill', id: 9, enemy: 'mouse', x: 0, z: 0, sack: 0 }), 'a carried sack rings no coins');
  const text = readFileSync(new URL('../src/audio/v5-effects.js', import.meta.url), 'utf8');
  const low = []; v5effects.fall({ tone: f => low.push(f), noise() {} }, { f: 120 }); assert.ok(low[0] >= 90 && low[0] <= 140); assert.ok(!/salute|jackpot|goldDrop/.test(text));
});
test('sixty ants dying at once stay a rattle: voices and starts are bounded', () => {
  const events = Array.from({ length: 60 }, (_, i) => [{ type: 'hit', id: i, x: i % 9, z: -8 }, { type: 'kill', id: i, enemy: 'ant', x: i % 9, z: -8, by: 'tower' }, { type: 'coinPick', value: 1, x: 0, z: 0 }]).flat();
  assert.ok(heard(events) <= 10, 'one tick');
  const r = rig();
  try {
    const s = board({ enemies: [] }); r.audio.update(s, 0.016); r.go(1); r.notes.length = 0;
    for (let k = 0; k < 60; k++) { r.audio.handle(events, s); r.go(1 / 60); }
    assert.ok(r.notes.length < 130, 'one second: ' + r.notes.length);
    // 그 속에서도 도둑과 보스는 들린다.
    r.notes.length = 0; r.audio.handle([...events, { type: 'thief', id: 1, sack: 4, x: 0, z: 0 }, { type: 'bossTell', id: 1, enemy: 'boar', move: 'slam', x: 0, z: 0 }], s);
    assert.ok(r.notes.length >= 6);
  } finally { r.done(); }
});
test('the thief ticks from three a second to seven, only the nearest, and only while the field runs', () => {
  const thief = (id, d) => ({ id, type: 'mouse', hp: 9, maxHp: 9, x: 0, z: 0, home: true, sack: 4, pathId: 'N~', d });
  const length = -(leftHome(board(), thief(1, 0)) * -1);
  assert.ok(length > 60 && length < 90, 'the road of stage 1: ' + length);
  assert.equal(leftHome(board(), thief(1, length - 2)), 2);
  const rate = (left, frozen = false) => {
    const r = rig();
    try { const s = board({ enemies: [thief(1, length - left), thief(2, 1)] }); let n = 0; r.audio.update(s, 0.016); r.notes.length = 0; for (let i = 0; i < 240; i++) { r.go(1 / 60); if (!frozen) s.t += 1 / 60; r.audio.update(s, 1 / 60); n = r.notes.length; } return n / 2 / 4; } finally { r.done(); }
  };
  assert.equal(rate(40), 0);
  assert.ok(Math.abs(rate(19.5) - 3) < 0.6, 'far ' + rate(19.5)); assert.ok(Math.abs(rate(0.5) - 6.9) < 1, 'near ' + rate(0.5));
  assert.equal(rate(1, true), 0, 'a frozen field does not tick');
});
test('a boss falls once, and nothing below it starts in the silence after', () => {
  const r = rig();
  try {
    const s = board(); r.audio.update(s, 0.016); r.go(3); r.notes.length = 0;
    r.audio.handle([{ type: 'kill', id: 1, enemy: 'boar', boss: true, x: 0, z: 0 }, { type: 'bossDown', id: 1, enemy: 'boar', x: 0, z: 0 }], s);
    const first = r.notes.length; assert.ok(first > 0);
    r.audio.handle([{ type: 'bossDown', id: 1, enemy: 'boar', x: 0, z: 0 }], s); assert.equal(r.notes.length, first, 'once');
    const start = r.ctx.currentTime, gap = r.notes.filter(n => n.at - start > 0.1).map(n => n.at - start);
    assert.ok(Math.min(...gap) >= 0.99, 'the brass waits a second');
    for (let i = 0; i < 50; i++) { r.go(1 / 60); r.audio.handle([{ type: 'shot', kind: 'chestnut', owner: 7, x: 0, z: 0 }, { type: 'kill', id: 50 + i, enemy: 'ant', x: 0, z: 0 }, { type: 'thief', id: i, sack: 4, x: 0, z: 0 }], s); }
    assert.equal(r.notes.filter(n => n.at > start + 0.04 && n.at < start + 0.9).length, 0);
    r.go(0.4); r.audio.handle([{ type: 'shot', kind: 'chestnut', owner: 7, x: 0, z: 0 }], s); assert.ok(r.notes.length > first, 'the field is back');
  } finally { r.done(); }
});
test('a pair that locks with the evolution waits for its ending, whichever event came first, and a new run gets its music back', () => {
  const up = { type: 'evolve', towerId: 7, family: 'sling', form: 'gale', level: 3 }, lock = { type: 'resonance', towerId: 7, on: true };
  for (const list of [[up, lock], [lock, up]]) {
    const r = rig();
    try { const s = board(); r.audio.update(s, 0.016); r.go(3); r.notes.length = 0; r.audio.handle([lock], s); const alone = r.notes.length; r.go(5); r.notes.length = 0; const t = r.ctx.currentTime; r.audio.handle(list, s); assert.ok(r.notes.filter(n => n.at - t > 1.55).length >= alone - 1); } finally { r.done(); }
  }
  const r = rig();
  try {
    r.audio.setSettings({ music: true }); const s = board(); r.audio.update(s, 0.016); const run = sec => { for (let i = 0; i < sec * 40; i++) { r.go(0.025); s.t += 0.025; r.audio.update(s, 0.025); } };
    run(2); s.phase = 'lost'; r.audio.handle([{ type: 'lost' }], s); run(4); r.notes.length = 0; run(4); assert.equal(r.notes.length, 0, 'the music has gone');
    s.phase = 'build'; s.t = 0; r.audio.handle([{ type: 'reset' }], s); r.notes.length = 0; run(4); assert.ok(r.notes.length > 8, 'and is back');
  } finally { r.done(); }
});
test('three drums come before a boss, and the last bell rings once', () => {
  assert.deepEqual(bossTimes({ stage5: 1 }, 6).length, 1); assert.equal(bossTimes({ stage5: 5 }, 6).length, 2); assert.deepEqual(bossTimes({ stage5: 1 }, 0), []);
  assert.ok(heard({ type: 'lastBell' }) > 0); assert.ok(heard({ type: 'barnLow', hp: 28 }) > 0, 'until the sim rings it, a low barn does');
  assert.equal(heard([{ type: 'barnLow' }, { type: 'lastBell' }]), heard({ type: 'lastBell' }));
  assert.ok(heard([{ type: 'lastBell' }], { barn: { hp: 8, maxHp: 100 } }, 8) > heard([{ type: 'lastBell' }], { barn: { hp: 90, maxHp: 100 } }, 8), 'the heart beats under it');
});
test('the music follows the danger: thin, fuller, boss drums, then drums only; five songs', () => {
  const thin = levelsOf({ mode: 'rest' }), wave = levelsOf({ mode: 'wave', danger: 0 }), hot = levelsOf({ mode: 'wave', danger: 0.9 }), boss = [1, 2, 3].map(phase => levelsOf({ mode: 'wave', danger: 0.5, phase })), bell = levelsOf({ mode: 'wave', danger: 0.5, stand: 1 }), stand = levelsOf({ mode: 'wave', stand: 2, phase: 3 });
  assert.ok(!thin[1] && !thin[2] && !thin[3] && !thin[4] && thin[5]); assert.ok(hot[2] > wave[2] && hot[3] > wave[3]); assert.ok(boss[0][4] > 0 && boss[2][4] > boss[0][4]); assert.equal(bell[1], 0); assert.deepEqual(stand, [0, 0, 0, 0, 1, 0]);
  assert.deepEqual(V5_SONGS.map(s => [s.key, s.bpm]), [[0, 104], [2, 114], [-5, 94], [-3, 110], [4, 126]]);
  assert.equal(lookOf(board({ phase: 'countdown', enemies: [] })).mode, 'rest'); assert.equal(lookOf(board({ wave: { breather: true, running: [] }, enemies: [] })).mode, 'rest');
  assert.equal(lookOf(board({ barn: { hp: 25 } }), true).stand, 1); assert.equal(lookOf(board({ barn: { hp: 8 } }), true).stand, 2);
  assert.equal(lookOf(board({ enemies: [{ boss: true, hp: 9, maxHp: 10, x: 0, z: -6 }] })).stand, 2, 'a boss at the door leaves the drums'); assert.equal(lookOf(board({ enemies: [{ boss: true, hp: 2, maxHp: 10, x: 0, z: -26 }] })).phase, 3);
  assert.ok(dangerOf(board({ enemies: Array.from({ length: 20 }, () => ({ type: 'ant', hp: 1, x: 0, z: -5 })) })) > dangerOf(board({ enemies: [{ type: 'ant', hp: 1, x: 0, z: -25 }] })));
});
test('sound off, a suspended context and a missing one are quiet and safe', () => {
  const r = rig();
  try {
    const s = board(); r.audio.setSettings({ sound: false, music: true }); r.audio.update(s, 0.016); r.notes.length = 0;
    r.audio.handle([{ type: 'lastBell' }, { type: 'evolve', towerId: 7, family: 'sling', level: 3 }], s); r.audio.ui('click'); assert.equal(r.notes.length, 0);
    r.go(1); r.audio.setSettings({ sound: true, music: false }); r.audio.ui('click'); assert.ok(r.notes.length > 0);
    assert.equal(r.ticks.size, 0, 'the music clock stops with the music');
  } finally { r.done(); }
  const z = rig('suspended');
  try { const s = board(); z.audio.setSettings({ music: true }); z.audio.update(s, 0.016); z.audio.handle([{ type: 'lastBell' }], s); assert.equal(z.notes.length, 0); assert.equal(z.ticks.size, 0); } finally { z.done(); }
  const none = createAudio(); none.unlock(); none.handle([{ type: 'lastBell' }], board()); none.update(board(), 0.016); none.ui('click'); none.hush();
});
test('an older campaign never meets the v5 sounds and the two scores never play together', () => {
  const r = rig();
  try {
    r.audio.setSettings({ music: true }); r.audio.update(board(), 0.016); assert.equal(r.ticks.size, 1);
    const old = board({ run: { campaign: 'winter' }, stats: {}, enemies: [] }); r.audio.update(old, 0.016); assert.equal(r.ticks.size, 1, 'one clock');
    r.audio.update(board(), 0.016); assert.equal(r.ticks.size, 1);
    r.audio.setSettings({ music: false }); assert.equal(r.ticks.size, 0);
    r.audio.update(old, 0.016); r.go(3); r.notes.length = 0; r.audio.handle([{ type: 'evolve', towerId: 7, family: 'sling', level: 3 }, { type: 'lastBell' }], old); assert.equal(r.notes.length, 0);
    r.audio.handle([{ type: 'coinSpawn' }], old); assert.ok(r.notes.length > 0, 'and keeps its own');
  } finally { r.done(); }
});
test('one haptic function: the switch, reduced motion, and a rare beat over a small one', () => {
  const felt = [], kept = ['document', 'navigator'].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  Object.defineProperty(globalThis, 'document', { value: { hidden: false }, configurable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { vibrate: p => felt.push(p) }, configurable: true });
  try {
    assert.equal(buzz(BUZZ.bell, false, false, 1000), false, 'the switch is off');
    assert.ok(buzz(BUZZ.hit, true, false, 2000)); assert.equal(buzz(BUZZ.tap, true, false, 2050), false, 'one in 100 ms');
    assert.ok(buzz(BUZZ.finale, true, false, 2060), 'a rare beat cuts in');
    assert.equal(buzz(BUZZ.tap, true, false, 2170), false, 'and is not cut by a small one');
    assert.ok(buzz(BUZZ.bell, true, true, 4000)); assert.deepEqual(felt.at(-1), BUZZ.bell.map((n, i) => i & 1 ? n : Math.ceil(n / 2)));
    assert.equal(felt.length, 3);
  } finally { for (const [k, d] of kept) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
  assert.deepEqual(readdirSync(new URL('../src/audio/', import.meta.url)).filter(f => /haptic/.test(f)), [], 'the screens have the only one');
});
